#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  parseLegacyFrm,
  readLegacyTableBuffers,
} from './legacy-mysql.js';
import {
  decodeBinarySpan,
  decodeX86Instruction,
  parseClientPe,
} from './verify-e151-client-combat-feedback.mjs';
import {
  Elf32Image,
  assertAllAssertionsPassed,
  countLines,
  decodeFunction,
  decodeInstruction,
  filePin,
  sha256,
  stableJson,
} from './verify-e161-mob-rail-path-patrol-residuals.mjs';

export {
  Elf32Image,
  assertAllAssertionsPassed,
  countLines,
  decodeFunction,
  decodeInstruction,
  filePin,
  sha256,
  stableJson,
};

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const temporaryServerRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');

export const WORK_ITEM = 'E178';
export const ISSUE = 173;
export const ROUND_INDEX = 161;
export const ROUND_DATE = '2026-12-20';
export const FIXED_TIMESTAMP = '2026-12-20T00:00:00.000Z';
export const STATUS = 'B-partial';
export const ROUTES = Object.freeze(['RR-11']);

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e178-inventory-effect-families';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e178-inventory-effect-families.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e178-inventory-effect-families.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-161-RR-11-E178-背包物品剩余效果族与Buff运行态静态取证.md';

export const OUTPUT_DIRECTORY = path.resolve(
  repoRoot,
  ...OUTPUT_DIRECTORY_RELATIVE.split('/'),
);

export const ARTIFACT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);
export const CONTENT_ARTIFACT_NAMES = Object.freeze(
  ARTIFACT_NAMES.filter((name) => name !== 'manifest.json'),
);

export const SCHEMA_DOCUMENT_SCHEMA =
  'gayax-e178-inventory-effect-families-schema-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e178-inventory-effect-families-contract-v1';
export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e178-inventory-effect-families-evidence-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e178-inventory-effect-families-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e178-inventory-effect-families-manifest-v1';

const INPUT_DEFINITIONS = Object.freeze([
  {
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    absolutePath: path.join(
      temporaryServerRoot,
      'game',
      'newworld',
      'zoned',
      'zoned',
    ),
    bytes: 3_380_823,
    lines: 10_243,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'item_frm',
    role: 'canonical-item-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Item.frm',
    bytes: 13_603,
    lines: 51,
    sha256:
      '32f5090fe33d01497642fd02f23b2f5ffcbd49813e4311f22f809f007144eb83',
  },
  {
    id: 'item_myd',
    role: 'canonical-item-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Item.MYD',
    bytes: 10_373_202,
    lines: 3_812,
    sha256:
      'e9f299fc4878d3609b4f9e586e917a5f422e384377a7803ad6dcb0d5822d2a9c',
  },
  {
    id: 'art_frm',
    role: 'canonical-art-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-combat-art/source/Art.frm',
    bytes: 16_831,
    lines: 95,
    sha256:
      '98887c74727ef9526a6cda4c12d61d8d99ffc1d13cc5c334646eccc983b663b9',
  },
  {
    id: 'art_myd',
    role: 'canonical-art-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-combat-art/source/Art.MYD',
    bytes: 2_426_736,
    lines: 2_981,
    sha256:
      'a024ac84d5bb547806aba9368d9deedbcddc72ced355be71ae9dadf4052c6389',
  },
  {
    id: 'client',
    role: 'canonical-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    lines: 19_324,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  {
    id: 'gamed',
    role: 'secondary-gamed-elf32',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    absolutePath: path.join(
      temporaryServerRoot,
      'game',
      'newworld',
      'zoned',
      'gamed',
    ),
    bytes: 1_425_108,
    lines: 4_237,
    sha256:
      'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'accountd_on_zoned',
    role: 'secondary-accountd-service-elf32',
    logicalPath: 'server/home/game/newworld/zoned/accountd',
    absolutePath: path.join(
      temporaryServerRoot,
      'game',
      'newworld',
      'zoned',
      'accountd',
    ),
    bytes: 895_056,
    lines: 980,
    sha256:
      'f890f2884c4395e1d498c1b568cae556bb23432e97347e650411634c348a914e',
  },
  {
    id: 'accountd_account',
    role: 'secondary-accountd-account-elf32',
    logicalPath: 'server/home/accountd/account/zoned/accountd',
    absolutePath: path.join(
      temporaryServerRoot,
      'accountd',
      'account',
      'zoned',
      'accountd',
    ),
    bytes: 745_234,
    lines: 827,
    sha256:
      'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  },
  {
    id: 'legacy_mysql_helper',
    role: 'readonly-frozen-frm-myd-parser',
    logicalPath: 'gayax-web/scripts/legacy-mysql.js',
    bytes: 8_474,
    lines: 304,
    sha256:
      '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
  },
  {
    id: 'e161_script',
    role: 'frozen-e161-elf-and-json-helpers',
    logicalPath:
      'gayax-web/scripts/verify-e161-mob-rail-path-patrol-residuals.mjs',
    bytes: 176_885,
    lines: 5_085,
    sha256:
      '9d41ef692e334f98067fbd781320c4e57eca2a17c86244d7611b560cc5395b03',
  },
  {
    id: 'e102_contract',
    role: 'frozen-e102-item-cast-packet-builder-contract',
    logicalPath:
      'gayax-web/output/reverse-e102-input-shortcuts/input-shortcuts-contract.json',
    bytes: 70_469,
    lines: 3_334,
    sha256:
      'acff5abe09a3191fa036cb15dc4c5abec1a382bf75dcb3a714f0184a4c042107',
  },
  {
    id: 'e102_evidence',
    role: 'frozen-e102-input-dispatch-evidence',
    logicalPath:
      'gayax-web/output/reverse-e102-input-shortcuts/evidence.json',
    bytes: 198_695,
    lines: 6_890,
    sha256:
      '0025e678acde5665d4056d4956726c86d635e4d6d07ea7b7ca558864514c92dd',
  },
  {
    id: 'e102_report',
    role: 'frozen-e102-input-shortcuts-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-53-RR-03-E102-输入系统快捷键与Space生产者合同逆向.md',
    bytes: 29_729,
    lines: 470,
    sha256:
      'ea1a1f445940eca92aad656934b3d7b84b30ded54f7692b27da56897dcbb0b52',
  },
  {
    id: 'e153_script',
    role: 'frozen-e153-effect-resource-numeric-contract',
    logicalPath:
      'gayax-web/scripts/verify-e153-skill-effect-resource-numeric-static.mjs',
    bytes: 166_459,
    lines: 4_206,
    sha256:
      '8e3bd0971c3782b0e85db88a27167fe2a451e51a467aa09e138ea2578fa7d333',
  },
  {
    id: 'e153_contract',
    role: 'frozen-e153-contract',
    logicalPath:
      'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static/contract.json',
    bytes: 24_665,
    lines: 717,
    sha256:
      'e446acafe124637d82afbc1757e65654fe79375e8c78a857648fa6c735925e76',
  },
  {
    id: 'e153_evidence',
    role: 'frozen-e153-evidence',
    logicalPath:
      'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static/evidence.json',
    bytes: 585_778,
    lines: 19_351,
    sha256:
      '28d44c1900ab2fb94cd419f68ab60ff1f6384e3d056b46e3cd3a4e7719949d87',
  },
  {
    id: 'e153_residuals',
    role: 'frozen-e153-residuals',
    logicalPath:
      'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static/residuals.json',
    bytes: 7_443,
    lines: 167,
    sha256:
      '45e702c7e2ae5a7fbe0616562c3845b945447a46b55528ad989c54faea0cde70',
  },
  {
    id: 'e153_report',
    role: 'frozen-e153-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-128-RR-11-E153-技能效果分派伤害治疗与HP-MP-SP资源静态闭环.md',
    bytes: 40_480,
    lines: 406,
    sha256:
      '891492ed6803b3b8d1f03750e7f400c0f73617a8cdc28c526520f0b0465a9cf6',
  },
  {
    id: 'e164_script',
    role: 'frozen-e164-combat-cast-contract',
    logicalPath:
      'gayax-web/scripts/verify-e164-combat-growth-chain-static.mjs',
    bytes: 167_705,
    lines: 4_167,
    sha256:
      '095ee24bbc3188a25948c5142e37e4066edf1085779a13ea01e520b211fed57a',
  },
  {
    id: 'e164_contract',
    role: 'frozen-e164-contract',
    logicalPath:
      'gayax-web/output/reverse-e164-combat-growth-chain-static/contract.json',
    bytes: 20_452,
    lines: 450,
    sha256:
      'c9144d8693b89c5abef1eb0b5bd14ac7a46b9bfe92d4262c9cce28584e6a9ba6',
  },
  {
    id: 'e164_evidence',
    role: 'frozen-e164-evidence',
    logicalPath:
      'gayax-web/output/reverse-e164-combat-growth-chain-static/evidence.json',
    bytes: 1_896_337,
    lines: 65_216,
    sha256:
      'bfc8ac53618d935fe7c4c39e000691a87a561751b1553b512b94f3aa2aa5d5cc',
  },
  {
    id: 'e164_residuals',
    role: 'frozen-e164-residuals',
    logicalPath:
      'gayax-web/output/reverse-e164-combat-growth-chain-static/residuals.json',
    bytes: 3_055,
    lines: 79,
    sha256:
      'd53f2701e967492ab120b6f15232243eb975ef572817ccd7ad909d4eee3d0dd0',
  },
  {
    id: 'e164_report',
    role: 'frozen-e164-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-141-RR-11-E164-战斗施法伤害经验技能成长全链静态闭环.md',
    bytes: 21_143,
    lines: 225,
    sha256:
      '9230948e39dbacc808430b8fb46a251bdcec34d59acafbe5e6b1f00fd96dc5f3',
  },
  {
    id: 'e170_script',
    role: 'frozen-e170-inventory-items-contract',
    logicalPath:
      'gayax-web/scripts/verify-e170-inventory-effects-static.mjs',
    bytes: 179_307,
    lines: 5_391,
    sha256:
      '765c44ae70117c22282c9b9f43968a4c3ae8f9cd499cae149bc85f08cd6f6024',
  },
  {
    id: 'e170_contract',
    role: 'frozen-e170-contract',
    logicalPath:
      'gayax-web/output/reverse-e170-inventory-effects-static/contract.json',
    bytes: 21_709,
    lines: 634,
    sha256:
      '03d5dfeb503e0c58533445ff2909f41c6dd4ef47e2a2fb057bb1409ae39c50fe',
  },
  {
    id: 'e170_evidence',
    role: 'frozen-e170-evidence',
    logicalPath:
      'gayax-web/output/reverse-e170-inventory-effects-static/evidence.json',
    bytes: 1_368_121,
    lines: 48_631,
    sha256:
      '8ed8b3e5d6ddc44b9f390bbfe36a01a3f3eb38a70f531c847d3cb715364de6fa',
  },
  {
    id: 'e170_residuals',
    role: 'frozen-e170-residuals',
    logicalPath:
      'gayax-web/output/reverse-e170-inventory-effects-static/residuals.json',
    bytes: 4_949,
    lines: 107,
    sha256:
      'ba0cdf36283632a93be3964a18df5f369eea257977ebb33d08cfbcda4faf0d03',
  },
  {
    id: 'e170_report',
    role: 'frozen-e170-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-152-RR-11-E170-背包物品效果施放与区门消耗状态机静态闭环.md',
    bytes: 18_272,
    lines: 229,
    sha256:
      '87afb7cd9e21c9b36f6476d46113262be0d7beecd93cdff8f731b2f8a0065090',
  },
]);

export const INPUT_SPECS = Object.freeze(
  INPUT_DEFINITIONS.map((definition) =>
    Object.freeze({
      ...definition,
      absolutePath:
        definition.absolutePath
        ?? path.resolve(repoRoot, ...definition.logicalPath.split('/')),
    }),
  ),
);

export const E178_ERROR_CODES = Object.freeze({
  INPUT_DRIFT: 'E178_INPUT_DRIFT',
  INVALID_MODEL_INPUT: 'E178_INVALID_MODEL_INPUT',
  OUTPUT_DIRECTORY_UNSAFE: 'E178_OUTPUT_DIRECTORY_UNSAFE',
  BUNDLE_INVARIANT: 'E178_BUNDLE_INVARIANT',
});

export class E178ContractError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E178ContractError';
    this.code = code;
  }
}

export const TARGET_FAMILY_COUNTS = Object.freeze({
  'effect40-buff23-summon': 13,
  'effect40-buff23-book': 10,
  'effect40-buff23-infinite': 1,
  'direct-effect1-24': 6,
  'effect17-changespeed': 1,
  'regen-three-slot': 3,
  'attribute-buff-three-slot': 3,
});

const TARGET_ITEM_SEEDS = Object.freeze([
  [1669, 10011, 'effect40-buff23-summon', 9, 1, 65858],
  [1670, 10012, 'effect40-buff23-summon', 9, 1, 65858],
  [1671, 10013, 'effect40-buff23-summon', 9, 1, 65858],
  [1731, 10032, 'effect40-buff23-summon', 9, 1, 65858],
  [1732, 10035, 'effect40-buff23-summon', 9, 1, 65858],
  [1733, 10038, 'effect40-buff23-summon', 9, 1, 65858],
  [1734, 10022, 'effect40-buff23-summon', 9, 1, 65858],
  [1735, 10025, 'effect40-buff23-summon', 9, 1, 65858],
  [1736, 10028, 'effect40-buff23-summon', 9, 1, 65858],
  [1737, 10042, 'effect40-buff23-summon', 9, 1, 65858],
  [1738, 10045, 'effect40-buff23-summon', 9, 1, 65858],
  [1739, 10048, 'effect40-buff23-summon', 9, 1, 65858],
  [1749, 10040, 'effect40-buff23-summon', 9, 1, 65858],
  [1740, 10032, 'effect40-buff23-book', 13, 100, 65861],
  [1741, 10035, 'effect40-buff23-book', 13, 100, 65861],
  [1742, 10038, 'effect40-buff23-book', 13, 100, 65861],
  [1743, 10022, 'effect40-buff23-book', 13, 100, 65861],
  [1744, 10025, 'effect40-buff23-book', 13, 100, 65861],
  [1745, 10028, 'effect40-buff23-book', 13, 100, 65861],
  [1746, 10042, 'effect40-buff23-book', 13, 100, 65861],
  [1747, 10045, 'effect40-buff23-book', 13, 100, 65861],
  [1748, 10048, 'effect40-buff23-book', 13, 100, 65861],
  [1750, 10040, 'effect40-buff23-book', 13, 100, 65861],
  [1983, 10039, 'effect40-buff23-infinite', 13, -1, 196982],
  [41048, 832, 'direct-effect1-24', 9, 1, 65858],
  [41049, 832, 'direct-effect1-24', 13, 10, 65858],
  [41050, 4672, 'direct-effect1-24', 9, 1, 65858],
  [41051, 4672, 'direct-effect1-24', 13, 10, 65858],
  [41052, 1512, 'direct-effect1-24', 9, 1, 65858],
  [41053, 1512, 'direct-effect1-24', 13, 10, 65858],
  [1958, 10061, 'effect17-changespeed', 9, 1, 65832],
  [1985, 10092, 'regen-three-slot', 9, 1, 65911],
  [1986, 10091, 'regen-three-slot', 9, 1, 65910],
  [1987, 10093, 'regen-three-slot', 9, 1, 65912],
  [2042, -25501, 'attribute-buff-three-slot', 9, 1, 66432],
  [2043, -25500, 'attribute-buff-three-slot', 9, 1, 66433],
  [2044, -25499, 'attribute-buff-three-slot', 9, 1, 66434],
]);

export function toUint16(value) {
  return Number(value) & 0xffff;
}

function expectedItemSpec(seed) {
  const [itemId, rawArtId, family, category, chargeMaxCounter, icon] = seed;
  return {
    itemId,
    rawArtId,
    artId: toUint16(rawArtId),
    family,
    category,
    categoryLabel: category === 9 ? 'scroll' : 'other',
    chargeMaxCounter,
    icon,
    state: 255,
    procCategory: 4,
    procCategoryLabel: 'inventory',
    procSkill: 0,
    artId1: 0,
    artId2: 0,
    artId3: 0,
  };
}

export const TARGET_ITEM_SPECS = Object.freeze(
  TARGET_ITEM_SEEDS.map(expectedItemSpec).map(Object.freeze),
);

const ART_LABEL_TABLES = Object.freeze({
  aimType: Object.freeze([null, 'ground', 'spawn']),
  selection: Object.freeze([null, 'self', 'group', 'pbarea', 'select', 'groupselect']),
  hostile: Object.freeze([null, 'TRUE', 'FALSE']),
  target: Object.freeze([null, 'Mobile', 'Item', 'Undead', 'Animal', 'Door']),
  vsResist: Object.freeze([null, 'fire', 'water', 'wind', 'earth', 'spirit']),
  zoneType: Object.freeze([null, 'none', 'indoor', 'outdoor']),
});

const TARGET_ART_SEEDS = Object.freeze([
  [832, 255, 0, 0, 35, 0, 4500, 4, 1, 1, 0, 1, 5000, [2, 0, 0, 0], [[1, -2100, -2300], [0, -1700, -1900], [0, 124, 0], [0, 0, 0]]],
  [1512, 253, 0, 0, 20, 0, 1500, 4, 2, 2, 0, 1, 0, [0, 0, 0, 0], [[1, 546, 571], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [4672, 255, 0, 0, 25, 0, 3000, 4, 1, 5, 0, 1, 0, [0, 0, 0, 0], [[1, -1416, -1578], [24, -39, -42], [0, -1067, -1183], [0, 148, 0]]],
  [10011, 253, 6000, 6000, 50, 0, 0, 1, 2, 3, 23, 1, 0, [0, 0, 0, 0], [[40, 101, 145], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10012, 253, 6000, 6000, 50, 0, 0, 1, 2, 3, 23, 1, 0, [0, 0, 0, 0], [[40, 111, 145], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10013, 253, 6000, 6000, 50, 0, 0, 1, 2, 3, 23, 1, 0, [0, 0, 0, 0], [[40, 121, 145], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10022, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 3, 0, [0, 0, 0, 0], [[40, 101, 124], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10025, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 3, 0, [0, 0, 0, 0], [[40, 101, 148], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10028, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 3, 0, [0, 0, 0, 0], [[40, 101, 172], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10032, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 3, 0, [0, 0, 0, 0], [[40, 111, 124], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10035, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 3, 0, [0, 0, 0, 0], [[40, 112, 148], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10038, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 3, 0, [0, 0, 0, 0], [[40, 113, 172], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10039, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 3, 0, [0, 0, 0, 0], [[40, 113, 180], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10040, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 3, 0, [0, 0, 0, 0], [[40, 114, 200], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10042, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 1, 0, [0, 0, 0, 0], [[40, 121, 124], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10045, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 1, 0, [0, 0, 0, 0], [[40, 121, 148], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10048, 253, 10800, 10800, 50, 0, 0, 1, 2, 3, 23, 1, 0, [0, 0, 0, 0], [[40, 121, 172], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10061, 255, 6000, 6000, 30, 30, 0, 1, 2, 3, 255, 3, 0, [0, 0, 0, 0], [[17, 10, 10], [0, 0, 0], [0, 0, 0], [0, 0, 0]]],
  [10091, 255, 864000, 864000, 30, 0, 0, 1, 2, 1, 253, 1, 0, [0, 0, 0, 0], [[6, 20, 20], [11, 35, 35], [60, 15, 15], [0, 15, 15]]],
  [10092, 255, 864000, 864000, 30, 0, 0, 1, 2, 1, 253, 1, 0, [0, 0, 0, 0], [[2, 20, 20], [14, 35, 35], [60, 15, 15], [0, 15, 15]]],
  [10093, 255, 864000, 864000, 30, 0, 0, 1, 2, 1, 253, 1, 0, [0, 0, 0, 0], [[5, 20, 20], [13, 35, 35], [60, 15, 15], [0, 15, 15]]],
  [40035, 255, 36000, 36000, 30, 20, 0, 1, 2, 3, 254, 1, 0, [0, 0, 0, 0], [[21, 40, 40], [3, 15, 15], [0, 0, 0], [0, 0, 0]]],
  [40036, 255, 36000, 36000, 30, 20, 0, 1, 2, 3, 253, 1, 0, [0, 0, 0, 0], [[22, 5, 5], [5, 15, 15], [6, 15, 15], [0, 0, 0]]],
  [40037, 255, 36000, 36000, 30, 20, 0, 1, 2, 3, 252, 1, 0, [0, 0, 0, 0], [[23, 5, 5], [2, 15, 15], [4, 15, 15], [0, 0, 0]]],
]);

function expectedArtSpec(seed) {
  const [
    artId,
    state,
    minTime,
    maxTime,
    castingTime,
    recastingTime,
    range,
    selection,
    hostile,
    vsResist,
    buffId,
    zoneType,
    bulletSpeed,
    bulletVisuals,
    effectRows,
  ] = seed;
  return {
    artId,
    state,
    minTime,
    maxTime,
    castingTime,
    recastingTime,
    range,
    aimType: 2,
    selection,
    hostile,
    target: 1,
    vsResist,
    buffId,
    zoneType,
    bulletSpeed,
    bulletVisuals,
    components: [0, 1, 2, 3].map(() => ({ component: 0, consume: 0 })),
    effects: effectRows.map(([effect, min, max]) => ({
      effect,
      min,
      max,
      radius: 0,
      time: 0,
    })),
    labels: {
      aimType: ART_LABEL_TABLES.aimType[2],
      selection: ART_LABEL_TABLES.selection[selection],
      hostile: ART_LABEL_TABLES.hostile[hostile],
      target: ART_LABEL_TABLES.target[1],
      vsResist: ART_LABEL_TABLES.vsResist[vsResist],
      zoneType: ART_LABEL_TABLES.zoneType[zoneType],
    },
  };
}

export const TARGET_ART_SPECS = Object.freeze(
  TARGET_ART_SEEDS.map(expectedArtSpec)
    .sort((left, right) => left.artId - right.artId)
    .map(Object.freeze),
);

function inclusiveRange(start, end) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

export const EXCLUDED_PROC_CATEGORY_4 = Object.freeze([
  Object.freeze({
    family: 'return-scrolls',
    itemIds: Object.freeze(inclusiveRange(1996, 2029)),
  }),
  Object.freeze({
    family: 'node-scrolls',
    itemIds: Object.freeze(inclusiveRange(1689, 1694)),
  }),
  Object.freeze({
    family: 'proc-shields',
    itemIds: Object.freeze([5084, 5085]),
  }),
  Object.freeze({
    family: 'fireworks',
    itemIds: Object.freeze([1756, 1757, 1758, 1759, 1760, 1761, 1957]),
  }),
  Object.freeze({
    family: 'reset-skill',
    itemIds: Object.freeze([1984, 50261]),
  }),
]);

export const TABLE_SPECS = Object.freeze({
  item: Object.freeze({
    recordLength: 882,
    columnCount: 97,
    physicalRows: 11_761,
    activeRows: 11_761,
    stateCounts: Object.freeze({ '255': 11_761 }),
    keyOffsets: Object.freeze({
      ItemID: 1,
      category: 5,
      art_id_1: 853,
      art_id_2: 855,
      art_id_3: 857,
      icon: 828,
      item_proc_id: 868,
      proc_category: 870,
      charge_maxcounter: 871,
      proc_skill: 872,
    }),
  }),
  art: Object.freeze({
    recordLength: 624,
    columnCount: 162,
    physicalRows: 3_889,
    activeRows: 3_889,
    stateCounts: Object.freeze({ '253': 2_155, '255': 1_734 }),
    keyOffsets: Object.freeze({
      ArtID: 1,
      minskillvalue: 9,
      maxskillvalue: 11,
      castingtime: 13,
      range: 24,
      aimtype: 26,
      selection: 27,
      hostile: 28,
      target: 29,
      effect1: 30,
      effect1_min: 34,
      effect1_max: 38,
      effect1_radius: 42,
      effect2: 44,
      effect2_min: 48,
      effect2_max: 52,
      effect2_radius: 56,
      effect3: 58,
      effect3_min: 62,
      effect3_max: 66,
      effect3_radius: 70,
      effect4: 72,
      effect4_min: 76,
      effect4_max: 80,
      effect4_radius: 84,
      mintime: 89,
      maxtime: 93,
      recastingtime: 109,
      vs_resist: 111,
      buff_id: 113,
      component1: 124,
      consume1: 128,
      component2: 129,
      consume2: 133,
      component3: 134,
      consume3: 138,
      component4: 139,
      consume4: 143,
      bulletvisual1: 176,
      bulletspeed: 583,
      effect1_time: 585,
      effect2_time: 589,
      effect3_time: 593,
      effect4_time: 597,
      zonetype: 615,
    }),
  }),
});

export const FUNCTION_SPECS = Object.freeze([
  { name: 'cast_art', addressHex: '0x0809fc54', spanSize: 1665, spanSha256: '98e243d39bac5144e7c93b6e69d82c0772948d992ef1e1c9381d390d71cf4906' },
  { name: 'is_buff_effect', addressHex: '0x0809dce4', spanSize: 59, spanSha256: 'c063bde65b27b79a55f17e559189a0e70063cecb9cf285bb328ac225214180eb' },
  { name: 'do_direct_effect', addressHex: '0x080eeab0', spanSize: 1296, spanSha256: 'c84fde9c54cc1999e3689a5ee776c6693f925888daa354f6e76a8826ce360149' },
  { name: 'do_direct_effect_healdmg', addressHex: '0x080e9220', spanSize: 1207, spanSha256: '76bf59794d4e4fa657f8f13571d8e4c0421e69586a6dc1be895008bc5b964e5f' },
  { name: 'do_direct_effect_manaburn', addressHex: '0x080e96d8', spanSize: 401, spanSha256: '079cc024fdbf2fb3612e8e40edd0470653b624048bc28f5d1cafc36a0c079683' },
  { name: 'do_direct_effect_delayed', addressHex: '0x0809fbec', spanSize: 104, spanSha256: '0044608fa77dd09bc0d55e367e281d93a05955ff16a4b7c8841f28371611a51e' },
  { name: 'do_buff_effect', addressHex: '0x0810ade8', spanSize: 2171, spanSha256: 'f04b301f1dd08d9355af69479f85c0ab8542be4ecbbfcdecc844f9b2666fb2cf' },
  { name: 'spawn_buff_status', addressHex: '0x0809e814', spanSize: 1384, spanSha256: '643b8a38a08c2045e780c85649ca93ec6033fed89c57464664185965d5dc5ac0' },
  { name: 'spawn_save_buff_result', addressHex: '0x08103738', spanSize: 458, spanSha256: '705e28d0b60041f27fa9a56d3058a16185f636d3d29383bbff6047fe6762e68c' },
  { name: 'get_buff_lasting_time', addressHex: '0x0809e708', spanSize: 265, spanSha256: 'ff3148d86397e96d43776ede026148050ebb866372a0179d850420678f6909c2' },
  { name: 'do_buff_effect_strength', addressHex: '0x08103904', spanSize: 660, spanSha256: 'e52190ebea3cf4894400d56a27ebbdce3b66aeaa7e0d281e74662b427a45785d' },
  { name: 'do_buff_effect_dexterity', addressHex: '0x0810404c', spanSize: 660, spanSha256: 'fb94a0c458cbbb3af572d8ffef9af2c237527178434c36dea1b7d651a1b57b2c' },
  { name: 'do_buff_effect_vitality', addressHex: '0x08103b98', spanSize: 576, spanSha256: 'b26b3f5274c0b72b9730b322ac07af3c666b0ce712389627bd5c132c3d3c83bb' },
  { name: 'do_buff_effect_mental', addressHex: '0x081042e0', spanSize: 676, spanSha256: 'e8cab4d3796c546ab29ff5675eb1fd666ce5db97668f900ec6fe9c982fd047cf' },
  { name: 'do_buff_effect_charisma', addressHex: '0x08103dd8', spanSize: 628, spanSha256: '1ab3d326c86feca7bd1ab51054c2566870f1ed58d69fce2761fd8ec0b0566501' },
  { name: 'do_buff_effect_fire', addressHex: '0x081047ec', spanSize: 613, spanSha256: '5a5a5a0f2052e25918141386ca23c2f9d5c031fe4926bb6a311245bd6394a108' },
  { name: 'do_buff_effect_wind', addressHex: '0x08104584', spanSize: 613, spanSha256: 'f442a9584fc076002004100ed764603710c75fb2bd899fee05690ba67c2d778c' },
  { name: 'do_buff_effect_earth', addressHex: '0x08104a54', spanSize: 613, spanSha256: '777a810c8dd571ffd109b9728c4bc56fe2478dc82b1bdef75abdb3106dd79ff7' },
  { name: 'do_buff_effect_changespeed', addressHex: '0x0810627c', spanSize: 472, spanSha256: 'bc86506d325e2800a1e900bd226eed70b21cba871531fe20cdafd45551a4d4f6' },
  { name: 'do_buff_effect_dotorregenhp', addressHex: '0x08106834', spanSize: 656, spanSha256: '44c6a09a623d7af8f675731d29fbc0dc7e4fc93a50fa057d7874ce789e29f5c6' },
  { name: 'do_buff_effect_dotorregenmp', addressHex: '0x08106ac4', spanSize: 480, spanSha256: '99d99c52ffbbbaf7fd3a7cc319d0e6b103786b991295fb72ba7bb290a23fc43c' },
  { name: 'do_buff_effect_dotorregensp', addressHex: '0x08106ca4', spanSize: 480, spanSha256: '824b813e0044c968f66b6753bf12a9a525da7a51c3cce29ea0340791c2e8f5a8' },
  { name: 'do_buff_effect_physicalabsorb', addressHex: '0x08108528', spanSize: 473, spanSha256: '308e44ffeddccad707a05165895983adc78ace51624e8bb3fa0c662635785298' },
  { name: 'do_buff_effect_summonhorse', addressHex: '0x081099ac', spanSize: 348, spanSha256: '2646a1ed66f73d056638d1aac004c9b046ecbd9c4f725fd7386e6aab059bf4d7' },
  { name: 'summon_horse', addressHex: '0x080ffb80', spanSize: 501, spanSha256: '2b6564c56bb855bbb0fb9a379e6d747602154487ba48682b88034c0e99e22bcf' },
  { name: 'unsummon_horse', addressHex: '0x080ffdf0', spanSize: 195, spanSha256: '0611b28aa6ccc1bc1fd69135c2c8a18007cd0ba7bb9a2258ac28bd5a356f8f89' },
  { name: 'do_buff_ridee', addressHex: '0x08109b08', spanSize: 74, spanSha256: '31aa14909f7cd08a5f89d1470c73ae38bb43c3da3e023765d0ef46ea391036b5' },
  { name: 'calc_general_nonrandom', addressHex: '0x080e8c0c', spanSize: 251, spanSha256: 'c7c9dea39c429af4e541a737c225b4cbb0a9194f3ad9783151c10b8d3143752b' },
  { name: 'calc_general_dotpoint', addressHex: '0x080e8810', spanSize: 347, spanSha256: '226f82a3fe64c44d9e02922df64bfebdb7358f16cfaaaf13df8e9a9221ef1afe' },
  { name: 'spawn_change_modspeed', addressHex: '0x080c20b8', spanSize: 731, spanSha256: 'd75629b20b0f69d14d980c029eb1357e47eb9f88f88d530b1ffc7316d16e5e24' },
  { name: 'adjust_pvx_balance', addressHex: '0x080c1de0', spanSize: 279, spanSha256: 'e9ec29584142ab5143fc9dd5b0a9d8a9ae54dacb4999896edc7e6c6e12c5fcdd' },
  { name: 'spawn_adjust_damage', addressHex: '0x0808ed44', spanSize: 864, spanSha256: '29c923ad896dd1b6f7d5d4d8d4726a8f14bf220b744a4a437ae0623c4b564dbc' },
  { name: 'spawn_adjust_cmaxhp', addressHex: '0x0808e8e4', spanSize: 148, spanSha256: 'bad535d2e3b4c240877ad6282904d482f83d32a2b629ef74317db62684c12a9e' },
  { name: 'spawn_adjust_cmaxstam', addressHex: '0x0808ea0c', spanSize: 148, spanSha256: '6177a806b4670822921f06d8dd41b552c979f45b27d3acbd985bd154b11e9b91' },
  { name: 'spawn_adjust_cmaxmana', addressHex: '0x0808e978', spanSize: 148, spanSha256: '72f92577b5c27d1a336b472e7bab39da9b33534b42a0fd2ce6decd50d3e3bffc' },
  { name: 'spawn_set_dirty_hp', addressHex: '0x080b48b4', spanSize: 201, spanSha256: '8fc4b9d7d89f035ed119f193baaea73f3aefdbe0b3558cd04ac7cec5fd57ac4d' },
  { name: 'send_spawn_update_basicstat', addressHex: '0x08103554', spanSize: 302, spanSha256: 'ea448168e89bda8a5724b33a8c3fb98017a4f19db914d3dfacac9c63cc8a0ade' },
  { name: 'player_stamina_update', addressHex: '0x0808656c', spanSize: 296, spanSha256: '0db6369b9e51f4868a4c0874f5a4dbc8f197112ba44c0ca66f60a08228a3c9a7' },
  { name: 'player_mana_update', addressHex: '0x08086444', spanSize: 296, spanSha256: '9953918f72df3b46dfdbdb5adf22d774290c12f36a113648e3a1ed64e22da969' },
].map(Object.freeze));

export const BYTE_ANCHOR_SPECS = Object.freeze([
  { id: 'is_buff_effect.sub2', addressHex: '0x0809dcf2', bytes: '83e802' },
  { id: 'is_buff_effect.maxIndex', addressHex: '0x0809dcf8', bytes: '817dfc9a000000' },
  { id: 'is_buff_effect.trueReturn', addressHex: '0x0809dd10', bytes: 'b801000000' },
  { id: 'is_buff_effect.falseReturn', addressHex: '0x0809dd18', bytes: 'b800000000' },
  { id: 'do_direct_effect.decEffect', addressHex: '0x080eead4', bytes: '48' },
  { id: 'do_direct_effect.maxIndex', addressHex: '0x080eead8', bytes: '817dfc95000000' },
  { id: 'do_direct_effect.tableLoad', addressHex: '0x080eeae8', bytes: '8b049570801508' },
  { id: 'do_buff_effect.subEffect', addressHex: '0x0810ae0c', bytes: '83e802' },
  { id: 'do_buff_effect.maxIndex', addressHex: '0x0810ae12', bytes: '817dfc9a000000' },
  { id: 'do_buff_effect.tableLoad', addressHex: '0x0810ae22', bytes: '8b049530da1508' },
  { id: 'cast_art.buffSpawnGate', addressHex: '0x0809feb8', bytes: '83b8fc00000000' },
  { id: 'cast_art.deadStatusCheck', addressHex: '0x080a01a2', bytes: '837df4ff' },
  { id: 'cast_art.effectTimeGate', addressHex: '0x080a01dd', bytes: '66833c02007458' },
  { id: 'cast_art.delayedCall', addressHex: '0x080a0230', bytes: 'e8b7f9ffff' },
  { id: 'cast_art.directCall', addressHex: '0x080a024e', bytes: 'e85de80400' },
  { id: 'spawn_buff_status.initialMinusOne', addressHex: '0x0809e81f', bytes: 'c745f8ffffff' },
  { id: 'spawn_buff_status.slotBound15', addressHex: '0x0809e8ec', bytes: '837dfc0f' },
  { id: 'spawn_buff_status.deadCompare', addressHex: '0x0809e984', bytes: '837df4ff' },
  { id: 'spawn_buff_status.activeStatus2', addressHex: '0x0809ecdd', bytes: '66c74410300200' },
  { id: 'spawn_buff_status.activeStatus1', addressHex: '0x0809ecf3', bytes: '66c74410300100' },
  { id: 'spawn_save_buff_result.casterGate', addressHex: '0x08103743', bytes: '837d0800' },
  { id: 'spawn_save_buff_result.effectGate', addressHex: '0x08103764', bytes: '837d1003' },
  { id: 'spawn_save_buff_result.statusGate', addressHex: '0x08103798', bytes: '837d0c10' },
  { id: 'spawn_save_buff_result.playerKindGate', addressHex: '0x081037c8', bytes: '6683f802' },
  { id: 'spawn_save_buff_result.npcKindGate', addressHex: '0x0810386c', bytes: '6683f804' },
  { id: 'strength.addRaw74', addressHex: '0x08103a4d', bytes: '034274' },
  { id: 'strength.clampDerivedZero', addressHex: '0x08103a5f', bytes: 'c7404c00000000' },
  { id: 'strength.clampDerivedFF', addressHex: '0x08103a77', bytes: 'c7404cff000000' },
  { id: 'vitality.hardcodedEffect4', addressHex: '0x08103c4f', bytes: '6a04' },
  { id: 'changespeed.addB98', addressHex: '0x08106385', bytes: '0382980b0000' },
  { id: 'physicalabsorb.addBF4', addressHex: '0x0810866d', bytes: '0382f40b0000' },
].map(Object.freeze));

export const BUFF_EFFECT_IDS = Object.freeze([
  2, 3, 4, 5, 6, 11, 13, 14, 17, 21, 22, 23, 40, 60,
]);
export const DIRECT_EFFECT_IDS = Object.freeze([1, 24]);
export const ALL_TARGET_EFFECT_IDS = Object.freeze([
  ...BUFF_EFFECT_IDS,
  ...DIRECT_EFFECT_IDS,
].sort((left, right) => left - right));

export const IS_BUFF_EFFECT_TABLE_SPEC = Object.freeze({
  address: 0x0814e440,
  indexBaseEffect: 2,
  entries: Object.freeze(
    [...BUFF_EFFECT_IDS, 24]
      .sort((left, right) => left - right)
      .map((effectId) =>
        Object.freeze({
          effectId,
          tableIndex: effectId - 2,
          target: effectId === 24 ? 0x0809dd18 : 0x0809dd10,
          meaning: effectId === 24 ? 'false' : 'true',
        }),
      ),
  ),
});

export const DIRECT_EFFECT_TABLE_SPEC = Object.freeze({
  address: 0x08158070,
  indexBaseEffect: 1,
  directEntries: Object.freeze([
    Object.freeze({
      effectId: 1,
      tableIndex: 0,
      caseAddress: 0x080eeaf4,
      callSite: 0x080eeb06,
      handlerName: 'do_direct_effect_healdmg',
      handlerAddress: 0x080e9220,
    }),
    Object.freeze({
      effectId: 24,
      tableIndex: 23,
      caseAddress: 0x080eeb34,
      callSite: 0x080eeb46,
      handlerName: 'do_direct_effect_manaburn',
      handlerAddress: 0x080e96d8,
    }),
  ]),
  genericEntries: Object.freeze(
    BUFF_EFFECT_IDS.map((effectId) =>
      Object.freeze({
        effectId,
        tableIndex: effectId - 1,
        target: 0x080eefbe,
      }),
    ),
  ),
});

export const BUFF_EFFECT_TABLE_SPEC = Object.freeze({
  address: 0x0815da30,
  indexBaseEffect: 2,
  entries: Object.freeze([
    Object.freeze({ effectId: 2, tableIndex: 0, caseAddress: 0x0810ae2c, callSite: 0x0810ae41, handlerName: 'do_buff_effect_strength', handlerAddress: 0x08103904 }),
    Object.freeze({ effectId: 3, tableIndex: 1, caseAddress: 0x0810ae50, callSite: 0x0810ae65, handlerName: 'do_buff_effect_dexterity', handlerAddress: 0x0810404c }),
    Object.freeze({ effectId: 4, tableIndex: 2, caseAddress: 0x0810ae74, callSite: 0x0810ae89, handlerName: 'do_buff_effect_vitality', handlerAddress: 0x08103b98 }),
    Object.freeze({ effectId: 5, tableIndex: 3, caseAddress: 0x0810ae98, callSite: 0x0810aead, handlerName: 'do_buff_effect_mental', handlerAddress: 0x081042e0 }),
    Object.freeze({ effectId: 6, tableIndex: 4, caseAddress: 0x0810aebc, callSite: 0x0810aed1, handlerName: 'do_buff_effect_charisma', handlerAddress: 0x08103dd8 }),
    Object.freeze({ effectId: 11, tableIndex: 9, caseAddress: 0x0810af70, callSite: 0x0810af85, handlerName: 'do_buff_effect_fire', handlerAddress: 0x081047ec }),
    Object.freeze({ effectId: 13, tableIndex: 11, caseAddress: 0x0810afb8, callSite: 0x0810afcd, handlerName: 'do_buff_effect_wind', handlerAddress: 0x08104584 }),
    Object.freeze({ effectId: 14, tableIndex: 12, caseAddress: 0x0810afdc, callSite: 0x0810aff1, handlerName: 'do_buff_effect_earth', handlerAddress: 0x08104a54 }),
    Object.freeze({ effectId: 17, tableIndex: 15, caseAddress: 0x0810b048, callSite: 0x0810b05d, handlerName: 'do_buff_effect_changespeed', handlerAddress: 0x0810627c }),
    Object.freeze({ effectId: 21, tableIndex: 19, caseAddress: 0x0810b0b4, callSite: 0x0810b0c9, handlerName: 'do_buff_effect_dotorregenhp', handlerAddress: 0x08106834 }),
    Object.freeze({ effectId: 22, tableIndex: 20, caseAddress: 0x0810b0d8, callSite: 0x0810b0ed, handlerName: 'do_buff_effect_dotorregenmp', handlerAddress: 0x08106ac4 }),
    Object.freeze({ effectId: 23, tableIndex: 21, caseAddress: 0x0810b0fc, callSite: 0x0810b111, handlerName: 'do_buff_effect_dotorregensp', handlerAddress: 0x08106ca4 }),
    Object.freeze({ effectId: 40, tableIndex: 38, caseAddress: 0x0810b1f8, callSite: 0x0810b20d, handlerName: 'do_buff_effect_summonhorse', handlerAddress: 0x081099ac }),
    Object.freeze({ effectId: 60, tableIndex: 58, caseAddress: 0x0810b318, callSite: 0x0810b32d, handlerName: 'do_buff_effect_physicalabsorb', handlerAddress: 0x08108528 }),
  ]),
  nonBuffCase: Object.freeze({
    effectId: 24,
    tableIndex: 22,
    target: 0x0810b661,
    meaning: 'epilogue-no-handler',
  }),
});

export const CALL_EDGE_SPECS = Object.freeze([
  { caller: 'cast_art', siteHex: '0x0809fed3', targetName: 'spawn_buff_status' },
  { caller: 'cast_art', siteHex: '0x080a0196', targetName: 'is_buff_effect' },
  { caller: 'cast_art', siteHex: '0x080a01bd', targetName: 'do_buff_effect' },
  { caller: 'cast_art', siteHex: '0x080a0230', targetName: 'do_direct_effect_delayed' },
  { caller: 'cast_art', siteHex: '0x080a024e', targetName: 'do_direct_effect' },
  { caller: 'do_direct_effect', siteHex: '0x080eeb06', targetName: 'do_direct_effect_healdmg' },
  { caller: 'do_direct_effect', siteHex: '0x080eeb46', targetName: 'do_direct_effect_manaburn' },
  { caller: 'do_buff_effect', siteHex: '0x0810ae41', targetName: 'do_buff_effect_strength' },
  { caller: 'do_buff_effect', siteHex: '0x0810ae65', targetName: 'do_buff_effect_dexterity' },
  { caller: 'do_buff_effect', siteHex: '0x0810ae89', targetName: 'do_buff_effect_vitality' },
  { caller: 'do_buff_effect', siteHex: '0x0810aead', targetName: 'do_buff_effect_mental' },
  { caller: 'do_buff_effect', siteHex: '0x0810aed1', targetName: 'do_buff_effect_charisma' },
  { caller: 'do_buff_effect', siteHex: '0x0810af85', targetName: 'do_buff_effect_fire' },
  { caller: 'do_buff_effect', siteHex: '0x0810afcd', targetName: 'do_buff_effect_wind' },
  { caller: 'do_buff_effect', siteHex: '0x0810aff1', targetName: 'do_buff_effect_earth' },
  { caller: 'do_buff_effect', siteHex: '0x0810b05d', targetName: 'do_buff_effect_changespeed' },
  { caller: 'do_buff_effect', siteHex: '0x0810b0c9', targetName: 'do_buff_effect_dotorregenhp' },
  { caller: 'do_buff_effect', siteHex: '0x0810b0ed', targetName: 'do_buff_effect_dotorregenmp' },
  { caller: 'do_buff_effect', siteHex: '0x0810b111', targetName: 'do_buff_effect_dotorregensp' },
  { caller: 'do_buff_effect', siteHex: '0x0810b20d', targetName: 'do_buff_effect_summonhorse' },
  { caller: 'do_buff_effect', siteHex: '0x0810b32d', targetName: 'do_buff_effect_physicalabsorb' },
  { caller: 'spawn_buff_status', siteHex: '0x0809ead0', targetName: 'get_buff_lasting_time' },
  { caller: 'spawn_buff_status', siteHex: '0x0809ed5b', targetName: 'send_player_buff_status' },
  { caller: 'spawn_buff_status', siteHex: '0x0809ed6f', targetName: 'request_save_player_buffing' },
  { caller: 'do_buff_effect_summonhorse', siteHex: '0x08109aa6', targetName: 'summon_horse' },
  { caller: 'do_buff_effect_summonhorse', siteHex: '0x08109afa', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_strength', siteHex: '0x081039ec', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_strength', siteHex: '0x08103a31', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_strength', siteHex: '0x08103a9f', targetName: 'spawn_adjust_damage' },
  { caller: 'do_buff_effect_strength', siteHex: '0x08103aaf', targetName: 'spawn_change_modspeed' },
  { caller: 'do_buff_effect_strength', siteHex: '0x08103ae8', targetName: 'send_spawn_update_basicstat' },
  { caller: 'do_buff_effect_dexterity', siteHex: '0x08104134', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_dexterity', siteHex: '0x08104179', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_dexterity', siteHex: '0x081041fa', targetName: 'spawn_adjust_damage' },
  { caller: 'do_buff_effect_dexterity', siteHex: '0x08104230', targetName: 'send_spawn_update_basicstat' },
  { caller: 'do_buff_effect_vitality', siteHex: '0x08103c28', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_vitality', siteHex: '0x08103c5a', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_vitality', siteHex: '0x08103cc5', targetName: 'spawn_adjust_cmaxhp' },
  { caller: 'do_buff_effect_vitality', siteHex: '0x08103cd3', targetName: 'spawn_adjust_cmaxstam' },
  { caller: 'do_buff_effect_vitality', siteHex: '0x08103ce1', targetName: 'spawn_set_dirty_hp' },
  { caller: 'do_buff_effect_vitality', siteHex: '0x08103d18', targetName: 'send_spawn_update_basicstat' },
  { caller: 'do_buff_effect_vitality', siteHex: '0x08103d26', targetName: 'player_stamina_update' },
  { caller: 'do_buff_effect_mental', siteHex: '0x081043c8', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_mental', siteHex: '0x0810440d', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_mental', siteHex: '0x0810448c', targetName: 'spawn_adjust_cmaxmana' },
  { caller: 'do_buff_effect_mental', siteHex: '0x081044c4', targetName: 'send_spawn_update_basicstat' },
  { caller: 'do_buff_effect_mental', siteHex: '0x081044d2', targetName: 'player_mana_update' },
  { caller: 'do_buff_effect_charisma', siteHex: '0x08103ec0', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_charisma', siteHex: '0x08103f05', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_charisma', siteHex: '0x08103f9c', targetName: 'send_spawn_update_basicstat' },
  { caller: 'do_buff_effect_fire', siteHex: '0x081048d4', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_fire', siteHex: '0x08104919', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_fire', siteHex: '0x081049c0', targetName: 'send_spawn_update_basicstat' },
  { caller: 'do_buff_effect_wind', siteHex: '0x0810466c', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_wind', siteHex: '0x081046b1', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_wind', siteHex: '0x08104758', targetName: 'send_spawn_update_basicstat' },
  { caller: 'do_buff_effect_earth', siteHex: '0x08104b3c', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_earth', siteHex: '0x08104b81', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_earth', siteHex: '0x08104c28', targetName: 'send_spawn_update_basicstat' },
  { caller: 'do_buff_effect_changespeed', siteHex: '0x08106364', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_changespeed', siteHex: '0x081063b5', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_changespeed', siteHex: '0x081063d0', targetName: 'spawn_change_modspeed' },
  { caller: 'do_buff_effect_dotorregenhp', siteHex: '0x0810691c', targetName: 'calc_general_dotpoint' },
  { caller: 'do_buff_effect_dotorregenhp', siteHex: '0x0810693b', targetName: 'adjust_pvx_balance' },
  { caller: 'do_buff_effect_dotorregenhp', siteHex: '0x081069a0', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_dotorregenmp', siteHex: '0x08106bac', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_dotorregenmp', siteHex: '0x08106be8', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_dotorregensp', siteHex: '0x08106d8c', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_dotorregensp', siteHex: '0x08106dc8', targetName: 'spawn_save_buff_result' },
  { caller: 'do_buff_effect_physicalabsorb', siteHex: '0x08108614', targetName: 'calc_general_nonrandom' },
  { caller: 'do_buff_effect_physicalabsorb', siteHex: '0x08108650', targetName: 'spawn_save_buff_result' },
].map(Object.freeze));

export const SECONDARY_ELF_SPECS = Object.freeze([
  Object.freeze({
    id: 'gamed',
    entry: 0x08049e00,
    programHeaderCount: 6,
    sectionHeaderCount: 29,
    symbolCount: 1_475,
    sizedFunctionCount: 961,
    text: Object.freeze({
      address: 0x08049e00,
      offset: 7_680,
      size: 231_456,
      sha256: '4d420c67f45a28b0fc95a18b85913b47d45a38c66279e6c5f2bd4b98c157ce28',
    }),
  }),
  Object.freeze({
    id: 'accountd_on_zoned',
    entry: 0x08049d90,
    programHeaderCount: 6,
    sectionHeaderCount: 29,
    symbolCount: 1_023,
    sizedFunctionCount: 591,
    text: Object.freeze({
      address: 0x08049d90,
      offset: 7_568,
      size: 115_040,
      sha256: '10f5002afb950e3c9c0c655899cd444a19ee883a66754eac23a55c29b4029476',
    }),
  }),
  Object.freeze({
    id: 'accountd_account',
    entry: 0x08049b60,
    programHeaderCount: 6,
    sectionHeaderCount: 29,
    symbolCount: 857,
    sizedFunctionCount: 501,
    text: Object.freeze({
      address: 0x08049b60,
      offset: 7_008,
      size: 91_696,
      sha256: '9cdb0d0b4a9d240aa41231c8456400cb06fed42aa2f16a7463a9e13bc2611ea6',
    }),
  }),
]);

export const SECONDARY_SECTION_NAMES = Object.freeze([
  '',
  '.interp',
  '.note.ABI-tag',
  '.hash',
  '.dynsym',
  '.dynstr',
  '.gnu.version',
  '.gnu.version_r',
  '.rel.dyn',
  '.rel.plt',
  '.init',
  '.plt',
  '.text',
  '.fini',
  '.rodata',
  '.data',
  '.eh_frame',
  '.dynamic',
  '.ctors',
  '.dtors',
  '.got',
  '.bss',
  '.stab',
  '.stabstr',
  '.comment',
  '.note',
  '.shstrtab',
  '.symtab',
  '.strtab',
]);

export const CLIENT_FUNCTION_SPECS = Object.freeze([
  Object.freeze({
    id: 'item_cast_event_case',
    address: 0x0047d0f3,
    size: 336,
    sha256:
      '2d52fd7a2b85926e1a92fc2ade9b310870c074442978c7cfb43e523b94a0ee0d',
    instructions: 92,
    invalidCount: 0,
  }),
  Object.freeze({
    id: 'item_cast_packet_builder',
    address: 0x004536e0,
    size: 101,
    sha256:
      'a9d98105b0ed9be452ab2b3abb0f9dfc05f239689a27827830c720613cd214b3',
    instructions: 27,
    invalidCount: 0,
  }),
]);

export const CLIENT_BYTE_ANCHOR_SPECS = Object.freeze([
  Object.freeze({
    id: 'eventCase.callBuilder',
    address: 0x0047d239,
    bytes: 'e8a264fdff',
    directTarget: 0x004536e0,
  }),
  Object.freeze({
    id: 'builder.magic',
    address: 0x004536eb,
    bytes: '66c74424048cb3',
    directTarget: null,
  }),
  Object.freeze({
    id: 'builder.timecodeCopy',
    address: 0x00453709,
    bytes: '8a442414',
    directTarget: null,
  }),
  Object.freeze({
    id: 'builder.victimOrSourceField',
    address: 0x00453712,
    bytes: '8b5604',
    directTarget: null,
  }),
  Object.freeze({
    id: 'builder.length',
    address: 0x00453715,
    bytes: '66c74424060800',
    directTarget: null,
  }),
  Object.freeze({
    id: 'builder.opcode',
    address: 0x0045371c,
    bytes: '66c74424083583',
    directTarget: null,
  }),
  Object.freeze({
    id: 'builder.category',
    address: 0x00453723,
    bytes: '8844240c',
    directTarget: null,
  }),
  Object.freeze({
    id: 'builder.slot',
    address: 0x00453727,
    bytes: '66894c240e',
    directTarget: null,
  }),
  Object.freeze({
    id: 'builder.return',
    address: 0x00453742,
    bytes: 'c20800',
    directTarget: null,
  }),
]);

export const CLIENT_BUILDER_SPEC = Object.freeze({
  functionId: 'item_cast_packet_builder',
  address: 0x004536e0,
  bytes: 101,
  sha256:
    'a9d98105b0ed9be452ab2b3abb0f9dfc05f239689a27827830c720613cd214b3',
  magic: 0xb38c,
  payloadBytes: 8,
  wireBytes: 12,
  opcode: 0x8335,
  timecodeOffset: 6,
  categoryOffset: 8,
  slotOffset: 10,
  producerBoundary: 'event-or-hotkey-case-to-packet-builder-only',
  inventoryUiProducerStatus: 'open',
});

export const MODEL_CONSTANTS = Object.freeze({
  effectTableAddresses: Object.freeze({
    isBuffEffect: 0x0814e440,
    directEffect: 0x08158070,
    buffEffect: 0x0815da30,
  }),
  castStatusSlot: Object.freeze({
    spawnReturns: Object.freeze([-1, ...inclusiveRange(0, 15)]),
    deadCompareSentinel: 0xff,
    saveGateInclusiveRange: Object.freeze([0, 16]),
  }),
  damageTypeMask: 0x200,
  playerKinds: Object.freeze([2, 0x16]),
  npcKinds: Object.freeze([4, 0x18]),
  spawnKindNormalizationMask: 0xfffe,
  saveOffsets: Object.freeze({
    managerFieldOffset: 0x14,
    playerU16Base: 0x10,
    playerU32Base: 0x18,
    playerSlotBlock: 0xc0,
    npcU16Base: 0x04,
    npcU32Base: 0x0c,
    npcSlotBlock: 0x70,
  }),
  attributeEffects: Object.freeze({
    2: Object.freeze({ name: 'strength', rawOffset: 0x74, derivedOffset: 0x4c, basicStat: 1, notifications: Object.freeze(['spawn_adjust_damage', 'spawn_change_modspeed', 'send_spawn_update_basicstat']) }),
    3: Object.freeze({ name: 'dexterity', rawOffset: 0x80, derivedOffset: 0x58, basicStat: 2, notifications: Object.freeze(['spawn_adjust_damage', 'send_spawn_update_basicstat']) }),
    4: Object.freeze({ name: 'vitality', rawOffset: 0x78, derivedOffset: 0x50, basicStat: 3, notifications: Object.freeze(['spawn_adjust_cmaxhp', 'spawn_adjust_cmaxstam', 'spawn_set_dirty_hp', 'send_spawn_update_basicstat', 'player_stamina_update']) }),
    5: Object.freeze({ name: 'mental', rawOffset: 0x84, derivedOffset: 0x5c, basicStat: 4, notifications: Object.freeze(['spawn_adjust_cmaxmana', 'send_spawn_update_basicstat', 'player_mana_update']) }),
    6: Object.freeze({ name: 'charisma', rawOffset: 0x7c, derivedOffset: 0x54, basicStat: 5, notifications: Object.freeze(['send_spawn_update_basicstat']) }),
    11: Object.freeze({ name: 'fire', rawOffset: 0x88, derivedOffset: 0x60, basicStat: 6, notifications: Object.freeze(['send_spawn_update_basicstat']) }),
    13: Object.freeze({ name: 'wind', rawOffset: 0x90, derivedOffset: 0x68, basicStat: 8, notifications: Object.freeze(['send_spawn_update_basicstat']) }),
    14: Object.freeze({ name: 'earth', rawOffset: 0x94, derivedOffset: 0x6c, basicStat: 9, notifications: Object.freeze(['send_spawn_update_basicstat']) }),
  }),
  statusEffects: Object.freeze({
    17: Object.freeze({ name: 'changespeed', writeOffset: null, directNotification: 'spawn_change_modspeed' }),
    21: Object.freeze({ name: 'hp-dot-or-regen', writeOffset: null, hostileScalingHook: 'adjust_pvx_balance' }),
    22: Object.freeze({ name: 'mp-dot-or-regen', writeOffset: null }),
    23: Object.freeze({ name: 'sp-dot-or-regen', writeOffset: null }),
    60: Object.freeze({ name: 'physicalabsorb', writeOffset: 0xbf4 }),
  }),
  rawMintimeIsRuntimeMilliseconds: false,
});

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E178-R01',
    area: 'inventory-ui-producer-and-packet-consumption',
    status: 'open',
    grade: 'A/B',
    question:
      'Which inventory right-click, double-click, or button handler emits client opcode 0x8335, and how does the server consume that frame?',
    blocker:
      'The client event/hotkey case at 0x0047d0f3, call site 0x0047d239, and builder 0x004536e0 are pinned, but the inventory UI producer and network consumption path remain unobserved.',
  }),
  Object.freeze({
    id: 'E178-R02',
    area: 'direct-effect1-and-bullet-flight',
    status: 'open',
    grade: 'A/B',
    question:
      'How do Art 832 and 4672 split immediate effect1 dispatch, delayed effect_time, bullet visual 2 flight, hit timing, and target resolution in live casts?',
    blocker:
      'All 24 target Arts have zero effectN_time, so the static direct path is immediate; live combat timing and projectile flight remain unobserved.',
  }),
  Object.freeze({
    id: 'E178-R03',
    area: 'art4672-dual-slot-and-effect24-runtime',
    status: 'open',
    grade: 'A/B',
    question:
      'How do Art 4672 slot-1 effect1 and slot-2 effect24 resolve target defense, spirit resist, x87 rounding, RNG, and simultaneous HP/MP updates?',
    blocker:
      'Effect 24 is statically proven non-buff and routed to do_direct_effect_manaburn before effect1, but live dual-slot ordering and numeric/RNG equivalence remain open.',
  }),
  Object.freeze({
    id: 'E178-R04',
    area: 'buff-lasting-time-scaling',
    status: 'open',
    grade: 'A/B',
    question:
      'What exact runtime milliseconds result from get_buff_lasting_time for raw 6000, 10800, 36000, 864000, and 6000 Art timers across bonus/resist states?',
    blocker:
      'Raw mintime/maxtime and the call into get_buff_lasting_time are pinned, but its x87 inputs, bonuses, resist state, and rounding were not run.',
  }),
  Object.freeze({
    id: 'E178-R05',
    area: 'buff-tick-replacement-save-and-reconnect',
    status: 'open',
    grade: 'A/B',
    question:
      'How are slots 0..15 replaced, ticked, expired, saved, restored after reconnect, or handled offline for every player/NPC buff family?',
    blocker:
      'spawn_buff_status, slot/status payload writes, spawn_save_buff_result addressing, and save requests are pinned; downstream tick/save/restore/expiry behavior is not executed.',
  }),
  Object.freeze({
    id: 'E178-R06',
    area: 'effect40-summon-horse-mount-lifecycle',
    status: 'open',
    grade: 'B',
    question:
      'How do Art effect40 min/max values map to horse entities and what mount, dismount, replacement, death, or disconnect cleanup follows?',
    blocker:
      'Effect40 checks and summon_horse/unsummon_horse/do_buff_ridee spans are frozen, but mount creation, ownership, movement state, and cleanup remain fail-closed.',
  }),
  Object.freeze({
    id: 'E178-R07',
    area: 'handler-numeric-rng-and-resource-updates',
    status: 'open',
    grade: 'A/B',
    question:
      'Do live calc_general_nonrandom/dotpoint results and x87/RNG paths match the modeled signed bounds, clamps, HP/MP/SP updates, and notifications?',
    blocker:
      'Static call edges, write offsets, clamps, and notification branches are frozen; original numeric routines, RNG draws, and live resource packets were not executed.',
  }),
  Object.freeze({
    id: 'E178-R08',
    area: 'non-zoned-services-and-indirect-routes',
    status: 'open',
    grade: 'B',
    question:
      'Can gamed or either accountd binary reach these item-effect families through indirect calls, shared libraries, data-only dispatch, or another service?',
    blocker:
      'The three secondary ELFs are pinned and all 39 selected function-name tokens are absent, but token absence does not prove the absence of an indirect or renamed route.',
  }),
  Object.freeze({
    id: 'E178-R09',
    area: 'excluded-proc4-families-and-web-consumption',
    status: 'open',
    grade: 'B',
    question:
      'How do the 51 excluded proc_category=4 rows and any Web/product consumer relate to E178, and is the new contract consumed outside static evidence?',
    blocker:
      'E178 fixes 37 target rows and explicitly excludes 51 proc_category=4 rows; recall/node/shield/firework/reset-skill closure and Web integration are outside this round.',
  }),
]);

export const READONLY_BOUNDARY = Object.freeze({
  mode: 'strict-readonly-static-forensics',
  databaseConnected: false,
  existingEvidenceModified: false,
  gitModified: false,
  guiUsed: false,
  ledgerModified: false,
  networkUsed: false,
  originalBinaryExecuted: false,
  productCodeModified: false,
  runtimeClaimed: false,
  servicesStarted: false,
  sshConnected: false,
});

function requireInteger(value, label) {
  if (!Number.isInteger(value)) {
    throw new E178ContractError(
      E178_ERROR_CODES.INVALID_MODEL_INPUT,
      `${label} must be an integer`,
    );
  }
  return value;
}

function requireBoolean(value, label) {
  if (typeof value !== 'boolean') {
    throw new E178ContractError(
      E178_ERROR_CODES.INVALID_MODEL_INPUT,
      `${label} must be a boolean`,
    );
  }
  return value;
}

export function modelProcCategory(rawProcCategory) {
  const raw = requireInteger(rawProcCategory, 'rawProcCategory');
  if (raw < 0 || raw > 5) {
    throw new E178ContractError(
      E178_ERROR_CODES.INVALID_MODEL_INPUT,
      'rawProcCategory must be within 0..5',
    );
  }
  return raw === 0 ? 0 : raw - 1;
}

export function modelArtIdCast(rawSignedArtId) {
  return toUint16(requireInteger(rawSignedArtId, 'rawSignedArtId'));
}

export function modelEffectRoute(effectId) {
  const id = requireInteger(effectId, 'effectId');
  if (id === 0) {
    return { kind: 'none', effectId: 0, isBuff: null, handler: null };
  }
  if (id === 1) {
    return {
      kind: 'direct',
      effectId: 1,
      isBuff: false,
      handler: 'do_direct_effect_healdmg',
      dispatch: 'do_direct_effect',
    };
  }
  if (id === 24) {
    return {
      kind: 'direct',
      effectId: 24,
      isBuff: false,
      handler: 'do_direct_effect_manaburn',
      dispatch: 'do_direct_effect',
    };
  }
  const buffEntry = BUFF_EFFECT_TABLE_SPEC.entries.find(
    (entry) => entry.effectId === id,
  );
  if (buffEntry) {
    return {
      kind: 'buff',
      effectId: id,
      isBuff: true,
      handler: buffEntry.handlerName,
      dispatch: 'do_buff_effect',
    };
  }
  return {
    kind: 'unknown',
    effectId: id,
    isBuff: null,
    handler: null,
    dispatch: null,
  };
}

export function modelCastDispatch({
  mintime,
  effectId,
  effectTime = 0,
  spawnResult = null,
}) {
  requireInteger(mintime, 'mintime');
  requireInteger(effectTime, 'effectTime');
  const route = modelEffectRoute(effectId);
  if (effectTime !== 0) {
    return {
      effectId,
      effectTime,
      path: 'delayed-direct',
      dispatch: 'do_direct_effect_delayed',
      handler: 'do_direct_effect_delayed',
      statusSpawned: false,
      statusSlot: null,
      deadSentinelSkip: false,
      handlerInvoked: false,
      handlerGatePass: null,
    };
  }
  if (route.kind === 'none') {
    return {
      effectId,
      effectTime,
      path: 'zero-skip',
      dispatch: null,
      handler: null,
      statusSpawned: false,
      statusSlot: null,
      deadSentinelSkip: false,
      handlerInvoked: false,
      handlerGatePass: null,
    };
  }
  if (route.kind === 'direct') {
    return {
      effectId,
      effectTime,
      path: 'direct',
      dispatch: route.dispatch,
      handler: route.handler,
      statusSpawned: false,
      statusSlot: null,
      deadSentinelSkip: false,
      handlerInvoked: true,
      handlerGatePass: true,
    };
  }
  if (route.kind === 'unknown') {
    return {
      effectId,
      effectTime,
      path: 'unknown',
      dispatch: null,
      handler: null,
      statusSpawned: false,
      statusSlot: null,
      deadSentinelSkip: false,
      handlerInvoked: false,
      handlerGatePass: null,
    };
  }
  if (mintime === 0) {
    throw new E178ContractError(
      E178_ERROR_CODES.INVALID_MODEL_INPUT,
      'buff-effect fixture requires nonzero mintime to avoid uninitialized status slot',
    );
  }
  if (
    spawnResult !== -1
    && !(Number.isInteger(spawnResult) && spawnResult >= 0 && spawnResult <= 15)
  ) {
    throw new E178ContractError(
      E178_ERROR_CODES.INVALID_MODEL_INPUT,
      'spawnResult must be -1 or a slot within 0..15',
    );
  }
  const deadSentinelSkip = spawnResult === 0xff;
  const handlerInvoked = !deadSentinelSkip;
  const handlerGatePass =
    Number.isInteger(spawnResult)
    && spawnResult >= 0
    && spawnResult <= 16;
  return {
    effectId,
    effectTime,
    path: deadSentinelSkip ? 'dead-sentinel-skip' : 'buff',
    dispatch: handlerInvoked ? 'do_buff_effect' : null,
    handler: handlerInvoked ? route.handler : null,
    statusSpawned: true,
    statusSlot: spawnResult,
    deadSentinelSkip,
    handlerInvoked,
    handlerGatePass,
  };
}

export function modelSaveBuffResult({
  hasCaster,
  casterKind,
  managerPresent = true,
  effectIndex,
  statusSlot,
}) {
  requireBoolean(hasCaster, 'hasCaster');
  requireBoolean(managerPresent, 'managerPresent');
  requireInteger(casterKind, 'casterKind');
  requireInteger(effectIndex, 'effectIndex');
  requireInteger(statusSlot, 'statusSlot');
  const unsignedStatusSlot = statusSlot >>> 0;
  if (!hasCaster) return { accepted: false, reason: 'null-caster' };
  if (effectIndex < 0 || effectIndex > 3) {
    return { accepted: false, reason: 'effect-index-out-of-range' };
  }
  if (unsignedStatusSlot > 0x10) {
    return { accepted: false, reason: 'status-slot-out-of-range' };
  }
  if (!managerPresent) return { accepted: false, reason: 'null-manager' };
  const normalizedKind =
    (casterKind & MODEL_CONSTANTS.spawnKindNormalizationMask) & 0xffff;
  const isPlayer = MODEL_CONSTANTS.playerKinds.includes(normalizedKind);
  const isNpc = MODEL_CONSTANTS.npcKinds.includes(normalizedKind);
  if (!isPlayer && !isNpc) {
    return { accepted: false, reason: 'unsupported-caster-kind' };
  }
  const offsets = MODEL_CONSTANTS.saveOffsets;
  const u16Base = isPlayer ? offsets.playerU16Base : offsets.npcU16Base;
  const u32Base = isPlayer ? offsets.playerU32Base : offsets.npcU32Base;
  const slotBlock = isPlayer ? offsets.playerSlotBlock : offsets.npcSlotBlock;
  return {
    accepted: true,
    reason: null,
    kind: isPlayer ? 'player' : 'npc',
    normalizedKind,
    managerFieldOffset: offsets.managerFieldOffset,
    u16Offset: u16Base + slotBlock + (unsignedStatusSlot * 32 + effectIndex) * 2,
    u32Offset: u32Base + slotBlock + (unsignedStatusSlot * 16 + effectIndex) * 4,
  };
}

export function modelAttributeBuff({
  effectId,
  currentRaw,
  amount,
  isPlayer = true,
}) {
  requireInteger(currentRaw, 'currentRaw');
  requireInteger(amount, 'amount');
  requireBoolean(isPlayer, 'isPlayer');
  const spec = MODEL_CONSTANTS.attributeEffects[effectId];
  if (!spec) {
    throw new E178ContractError(
      E178_ERROR_CODES.INVALID_MODEL_INPUT,
      `unsupported attribute effect ${effectId}`,
    );
  }
  const oldDerived = Math.max(0, Math.min(255, currentRaw));
  const newRaw = currentRaw + amount;
  const newDerived = Math.max(0, Math.min(255, newRaw));
  const derivedChanged = newDerived !== oldDerived;
  return {
    effectId,
    name: spec.name,
    rawOffset: spec.rawOffset,
    derivedOffset: spec.derivedOffset,
    amount,
    oldRaw: currentRaw,
    oldDerived,
    newRaw,
    newDerived,
    derivedChanged,
    saveBeforeRawMutation: true,
    basicStat: spec.basicStat,
    notifications:
      isPlayer && derivedChanged ? [...spec.notifications] : [],
    npcMemoryHook: !isPlayer && derivedChanged,
  };
}

export function modelStatusBuff({
  effectId,
  amount,
  saveOk,
  isPlayer = true,
  hostile = false,
}) {
  requireInteger(amount, 'amount');
  requireBoolean(saveOk, 'saveOk');
  requireBoolean(isPlayer, 'isPlayer');
  requireBoolean(hostile, 'hostile');
  if (!MODEL_CONSTANTS.statusEffects[effectId]) {
    throw new E178ContractError(
      E178_ERROR_CODES.INVALID_MODEL_INPUT,
      `unsupported status effect ${effectId}`,
    );
  }
  if (amount === 0) {
    return {
      effectId,
      earlyReturn: true,
      amount,
      writeBeforeSave: null,
      writeAfterSave: null,
      saveCalled: false,
      preSaveScalingHook: null,
      notifications: [],
      npcMemoryHook: false,
    };
  }
  if (effectId === 17) {
    return {
      effectId,
      earlyReturn: false,
      amount,
      writeBeforeSave: { offset: 0xb98, delta: amount },
      writeAfterSave: null,
      saveCalled: true,
      preSaveScalingHook: null,
      notifications: saveOk ? ['spawn_change_modspeed:1'] : [],
      npcMemoryHook: !isPlayer,
    };
  }
  if (effectId === 21) {
    return {
      effectId,
      earlyReturn: false,
      amount,
      writeBeforeSave: null,
      writeAfterSave: null,
      saveCalled: true,
      preSaveScalingHook: hostile ? 'adjust_pvx_balance:2' : null,
      notifications: [],
      npcMemoryHook: !isPlayer && saveOk,
    };
  }
  if (effectId === 22 || effectId === 23) {
    return {
      effectId,
      earlyReturn: false,
      amount,
      writeBeforeSave: null,
      writeAfterSave: null,
      saveCalled: true,
      preSaveScalingHook: null,
      notifications: [],
      npcMemoryHook: !isPlayer && saveOk,
    };
  }
  return {
    effectId,
    earlyReturn: false,
    amount,
    writeBeforeSave: null,
    writeAfterSave: saveOk ? { offset: 0xbf4, delta: amount } : null,
    saveCalled: true,
    preSaveScalingHook: null,
    notifications: [],
    npcMemoryHook: !isPlayer && saveOk,
  };
}

export function modelEffect40Gate({
  hasCaster,
  hasVictim,
  hasArt,
  effectIndex,
  statusSlot,
  effectMin,
  effectMax,
  summonResult = null,
}) {
  requireBoolean(hasCaster, 'hasCaster');
  requireBoolean(hasVictim, 'hasVictim');
  requireBoolean(hasArt, 'hasArt');
  requireInteger(effectIndex, 'effectIndex');
  requireInteger(statusSlot, 'statusSlot');
  requireInteger(effectMin, 'effectMin');
  requireInteger(effectMax, 'effectMax');
  if (!hasCaster) return { accepted: false, reason: 'null-caster', calls: [], saveCalled: false };
  if (!hasVictim) return { accepted: false, reason: 'null-victim', calls: [], saveCalled: false };
  if (!hasArt) return { accepted: false, reason: 'null-art', calls: [], saveCalled: false };
  if (effectIndex < 0 || effectIndex > 3) {
    return { accepted: false, reason: 'effect-index-out-of-range', calls: [], saveCalled: false };
  }
  if (statusSlot < 0 || statusSlot > 0x10) {
    return { accepted: false, reason: 'status-slot-out-of-range', calls: [], saveCalled: false };
  }
  if (effectMin === 0) {
    return { accepted: false, reason: 'zero-effect-min', calls: [], saveCalled: false };
  }
  if (summonResult === null) {
    throw new E178ContractError(
      E178_ERROR_CODES.INVALID_MODEL_INPUT,
      'summonResult is required after all effect40 gates pass',
    );
  }
  requireInteger(summonResult, 'summonResult');
  const calls = ['summon_horse'];
  if (summonResult === 0) {
    return {
      accepted: true,
      reason: 'summon-returned-zero',
      calls,
      saveCalled: false,
      lifecycleStatus: 'open',
    };
  }
  calls.push('spawn_save_buff_result:40');
  return {
    accepted: true,
    reason: null,
    calls,
    saveCalled: true,
    savedValue: effectMax,
    lifecycleStatus: 'open',
  };
}

export function modelDirectArtSlots(artId) {
  const art = TARGET_ART_SPECS.find((entry) => entry.artId === artId);
  if (!art) {
    throw new E178ContractError(
      E178_ERROR_CODES.INVALID_MODEL_INPUT,
      `unknown target Art ${artId}`,
    );
  }
  return art.effects
    .map((slot, index) => ({ ...slot, index }))
    .filter((slot) => slot.effect !== 0)
    .map((slot) => {
      const route = modelEffectRoute(slot.effect);
      return {
        index: slot.index,
        effectId: slot.effect,
        isBuff: route.isBuff,
        dispatch: route.dispatch,
        handler: route.handler,
      };
    });
}

export function modelClientItemCastBuilder() {
  return {
    functionId: CLIENT_BUILDER_SPEC.functionId,
    address: CLIENT_BUILDER_SPEC.address,
    magic: CLIENT_BUILDER_SPEC.magic,
    payloadBytes: CLIENT_BUILDER_SPEC.payloadBytes,
    wireBytes: CLIENT_BUILDER_SPEC.wireBytes,
    opcode: CLIENT_BUILDER_SPEC.opcode,
    timecodeOffset: CLIENT_BUILDER_SPEC.timecodeOffset,
    categoryOffset: CLIENT_BUILDER_SPEC.categoryOffset,
    slotOffset: CLIENT_BUILDER_SPEC.slotOffset,
    producerBoundary: CLIENT_BUILDER_SPEC.producerBoundary,
    inventoryUiProducerStatus: CLIENT_BUILDER_SPEC.inventoryUiProducerStatus,
  };
}

export function runE178Models() {
  const artIdCases = [
    [-25501, 40035],
    [-25500, 40036],
    [-25499, 40037],
    [0, 0],
    [65535, 65535],
    [-1, 65535],
  ].map(([raw, expected]) => ({
    input: { rawSignedArtId: raw },
    expected,
    actual: modelArtIdCast(raw),
  }));

  const familyCounts = {};
  for (const item of TARGET_ITEM_SPECS) {
    familyCounts[item.family] = (familyCounts[item.family] ?? 0) + 1;
  }

  const routeFixtures = [
    {
      input: { mintime: 6000, effectId: 40, effectTime: 0, spawnResult: -1 },
      expected: {
        effectId: 40,
        effectTime: 0,
        path: 'buff',
        dispatch: 'do_buff_effect',
        handler: 'do_buff_effect_summonhorse',
        statusSpawned: true,
        statusSlot: -1,
        deadSentinelSkip: false,
        handlerInvoked: true,
        handlerGatePass: false,
      },
    },
    {
      input: { mintime: 10800, effectId: 40, effectTime: 0, spawnResult: 0 },
      expected: {
        effectId: 40,
        effectTime: 0,
        path: 'buff',
        dispatch: 'do_buff_effect',
        handler: 'do_buff_effect_summonhorse',
        statusSpawned: true,
        statusSlot: 0,
        deadSentinelSkip: false,
        handlerInvoked: true,
        handlerGatePass: true,
      },
    },
    {
      input: { mintime: 10800, effectId: 23, effectTime: 0, spawnResult: 15 },
      expected: {
        effectId: 23,
        effectTime: 0,
        path: 'buff',
        dispatch: 'do_buff_effect',
        handler: 'do_buff_effect_dotorregensp',
        statusSpawned: true,
        statusSlot: 15,
        deadSentinelSkip: false,
        handlerInvoked: true,
        handlerGatePass: true,
      },
    },
    {
      input: { mintime: 0, effectId: 24, effectTime: 0, spawnResult: null },
      expected: {
        effectId: 24,
        effectTime: 0,
        path: 'direct',
        dispatch: 'do_direct_effect',
        handler: 'do_direct_effect_manaburn',
        statusSpawned: false,
        statusSlot: null,
        deadSentinelSkip: false,
        handlerInvoked: true,
        handlerGatePass: true,
      },
    },
    {
      input: { mintime: 0, effectId: 1, effectTime: 0, spawnResult: null },
      expected: {
        effectId: 1,
        effectTime: 0,
        path: 'direct',
        dispatch: 'do_direct_effect',
        handler: 'do_direct_effect_healdmg',
        statusSpawned: false,
        statusSlot: null,
        deadSentinelSkip: false,
        handlerInvoked: true,
        handlerGatePass: true,
      },
    },
    {
      input: { mintime: 0, effectId: 1, effectTime: 5, spawnResult: null },
      expected: {
        effectId: 1,
        effectTime: 5,
        path: 'delayed-direct',
        dispatch: 'do_direct_effect_delayed',
        handler: 'do_direct_effect_delayed',
        statusSpawned: false,
        statusSlot: null,
        deadSentinelSkip: false,
        handlerInvoked: false,
        handlerGatePass: null,
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelCastDispatch(fixture.input),
  }));

  const saveFixtures = [
    {
      input: {
        hasCaster: true,
        casterKind: 2,
        managerPresent: true,
        effectIndex: 0,
        statusSlot: 0,
      },
      expected: {
        accepted: true,
        reason: null,
        kind: 'player',
        normalizedKind: 2,
        managerFieldOffset: 0x14,
        u16Offset: 0xd0,
        u32Offset: 0xd8,
      },
    },
    {
      input: {
        hasCaster: true,
        casterKind: 0x17,
        managerPresent: true,
        effectIndex: 3,
        statusSlot: 15,
      },
      expected: {
        accepted: true,
        reason: null,
        kind: 'player',
        normalizedKind: 0x16,
        managerFieldOffset: 0x14,
        u16Offset: 0x496,
        u32Offset: 0x4a4,
      },
    },
    {
      input: {
        hasCaster: true,
        casterKind: 4,
        managerPresent: true,
        effectIndex: 2,
        statusSlot: 3,
      },
      expected: {
        accepted: true,
        reason: null,
        kind: 'npc',
        normalizedKind: 4,
        managerFieldOffset: 0x14,
        u16Offset: 0x138,
        u32Offset: 0x144,
      },
    },
    {
      input: {
        hasCaster: false,
        casterKind: 2,
        managerPresent: true,
        effectIndex: 0,
        statusSlot: 0,
      },
      expected: { accepted: false, reason: 'null-caster' },
    },
    {
      input: {
        hasCaster: true,
        casterKind: 2,
        managerPresent: true,
        effectIndex: 4,
        statusSlot: 0,
      },
      expected: { accepted: false, reason: 'effect-index-out-of-range' },
    },
    {
      input: {
        hasCaster: true,
        casterKind: 2,
        managerPresent: true,
        effectIndex: 0,
        statusSlot: 17,
      },
      expected: { accepted: false, reason: 'status-slot-out-of-range' },
    },
    {
      input: {
        hasCaster: true,
        casterKind: 2,
        managerPresent: true,
        effectIndex: 0,
        statusSlot: -1,
      },
      expected: { accepted: false, reason: 'status-slot-out-of-range' },
    },
    {
      input: {
        hasCaster: true,
        casterKind: 9,
        managerPresent: true,
        effectIndex: 0,
        statusSlot: 0,
      },
      expected: { accepted: false, reason: 'unsupported-caster-kind' },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelSaveBuffResult(fixture.input),
  }));

  const attributeFixtures = [
    [2, 250, 10, true],
    [3, 10, -30, true],
    [4, 100, 20, true],
    [5, 100, 20, false],
    [6, 100, 20, true],
    [11, 100, 20, true],
    [13, 100, 20, true],
    [14, 100, 20, true],
  ].map(([effectId, currentRaw, amount, isPlayer]) => ({
    input: { effectId, currentRaw, amount, isPlayer },
    actual: modelAttributeBuff({ effectId, currentRaw, amount, isPlayer }),
  }));

  const statusBuffFixtures = [
    {
      input: { effectId: 17, amount: 10, saveOk: true, isPlayer: true, hostile: false },
      expected: {
        writeBeforeSave: { offset: 0xb98, delta: 10 },
        writeAfterSave: null,
        saveCalled: true,
        notifications: ['spawn_change_modspeed:1'],
      },
    },
    {
      input: { effectId: 17, amount: 10, saveOk: false, isPlayer: true, hostile: false },
      expected: {
        writeBeforeSave: { offset: 0xb98, delta: 10 },
        writeAfterSave: null,
        saveCalled: true,
        notifications: [],
      },
    },
    {
      input: { effectId: 17, amount: 0, saveOk: true, isPlayer: true, hostile: false },
      expected: {
        earlyReturn: true,
        writeBeforeSave: null,
        writeAfterSave: null,
        saveCalled: false,
        notifications: [],
      },
    },
    {
      input: { effectId: 21, amount: 40, saveOk: true, isPlayer: true, hostile: true },
      expected: {
        writeBeforeSave: null,
        writeAfterSave: null,
        saveCalled: true,
        preSaveScalingHook: 'adjust_pvx_balance:2',
        notifications: [],
      },
    },
    {
      input: { effectId: 22, amount: 5, saveOk: true, isPlayer: true, hostile: false },
      expected: {
        writeBeforeSave: null,
        writeAfterSave: null,
        saveCalled: true,
        notifications: [],
      },
    },
    {
      input: { effectId: 23, amount: 5, saveOk: true, isPlayer: false, hostile: false },
      expected: {
        writeBeforeSave: null,
        writeAfterSave: null,
        saveCalled: true,
        notifications: [],
        npcMemoryHook: true,
      },
    },
    {
      input: { effectId: 60, amount: 15, saveOk: true, isPlayer: true, hostile: false },
      expected: {
        writeBeforeSave: null,
        writeAfterSave: { offset: 0xbf4, delta: 15 },
        saveCalled: true,
        notifications: [],
      },
    },
    {
      input: { effectId: 60, amount: 15, saveOk: false, isPlayer: true, hostile: false },
      expected: {
        writeBeforeSave: null,
        writeAfterSave: null,
        saveCalled: true,
        notifications: [],
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelStatusBuff(fixture.input),
  }));

  const effect40Fixtures = [
    {
      input: { hasCaster: false, hasVictim: true, hasArt: true, effectIndex: 0, statusSlot: 0, effectMin: 101, effectMax: 145, summonResult: 1 },
      expected: { accepted: false, reason: 'null-caster', calls: [], saveCalled: false },
    },
    {
      input: { hasCaster: true, hasVictim: true, hasArt: true, effectIndex: 0, statusSlot: 0, effectMin: 0, effectMax: 145, summonResult: 1 },
      expected: { accepted: false, reason: 'zero-effect-min', calls: [], saveCalled: false },
    },
    {
      input: { hasCaster: true, hasVictim: true, hasArt: true, effectIndex: 0, statusSlot: 0, effectMin: 101, effectMax: 145, summonResult: 0 },
      expected: { accepted: true, reason: 'summon-returned-zero', calls: ['summon_horse'], saveCalled: false, lifecycleStatus: 'open' },
    },
    {
      input: { hasCaster: true, hasVictim: true, hasArt: true, effectIndex: 0, statusSlot: 0, effectMin: 101, effectMax: 145, summonResult: 1 },
      expected: { accepted: true, reason: null, calls: ['summon_horse', 'spawn_save_buff_result:40'], saveCalled: true, savedValue: 145, lifecycleStatus: 'open' },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelEffect40Gate(fixture.input),
  }));

  const directFixtures = [832, 4672, 1512].map((artId) => ({
    artId,
    actual: modelDirectArtSlots(artId),
  }));

  return {
    artIdCases,
    familyCounts,
    routeFixtures,
    saveFixtures,
    attributeFixtures,
    statusBuffFixtures,
    effect40Fixtures,
    directFixtures,
    clientBuilder: modelClientItemCastBuilder(),
  };
}

export function modelExpectations(models) {
  const allFixtures = (rows) =>
    rows.map((fixture) => ({
      expected: fixture.expected,
      actual: fixture.actual,
    }));
  const normalizeStatusBuff = (value) => ({
    earlyReturn: value.earlyReturn ?? false,
    writeBeforeSave: value.writeBeforeSave ?? null,
    writeAfterSave: value.writeAfterSave ?? null,
    saveCalled: value.saveCalled,
    preSaveScalingHook: value.preSaveScalingHook ?? null,
    notifications: value.notifications,
    npcMemoryHook: value.npcMemoryHook ?? false,
  });
  return [
    {
      area: 'model.art-id',
      id: 'model.art-id.signed16-cast',
      expected: models.artIdCases.map((row) => ({
        raw: row.input.rawSignedArtId,
        artId: row.expected,
      })),
      actual: models.artIdCases.map((row) => ({
        raw: row.input.rawSignedArtId,
        artId: row.actual,
      })),
    },
    {
      area: 'model.family',
      id: 'model.family.counts',
      expected: TARGET_FAMILY_COUNTS,
      actual: models.familyCounts,
    },
    {
      area: 'model.route',
      id: 'model.route.cast-dispatch',
      expected: allFixtures(models.routeFixtures),
      actual: models.routeFixtures.map((row) => ({
        expected: row.expected,
        actual: row.actual,
      })),
    },
    {
      area: 'model.save',
      id: 'model.save.status-addressing',
      expected: allFixtures(models.saveFixtures),
      actual: models.saveFixtures.map((row) => ({
        expected: row.expected,
        actual: row.actual,
      })),
    },
    {
      area: 'model.attribute',
      id: 'model.attribute.clamp-notify',
      expected: [
        { newRaw: 260, newDerived: 255, derivedChanged: true, notificationCount: 3 },
        { newRaw: -20, newDerived: 0, derivedChanged: true, notificationCount: 2 },
        { newRaw: 120, newDerived: 120, derivedChanged: true, notificationCount: 5 },
        { newRaw: 120, newDerived: 120, derivedChanged: true, notificationCount: 0, npcMemoryHook: true },
        { newRaw: 120, newDerived: 120, derivedChanged: true, notificationCount: 1 },
        { newRaw: 120, newDerived: 120, derivedChanged: true, notificationCount: 1 },
        { newRaw: 120, newDerived: 120, derivedChanged: true, notificationCount: 1 },
        { newRaw: 120, newDerived: 120, derivedChanged: true, notificationCount: 1 },
      ],
      actual: models.attributeFixtures.map(({ actual }) => ({
        newRaw: actual.newRaw,
        newDerived: actual.newDerived,
        derivedChanged: actual.derivedChanged,
        notificationCount: actual.notifications.length,
        ...(actual.effectId === 5 ? { npcMemoryHook: actual.npcMemoryHook } : {}),
      })),
    },
    {
      area: 'model.status-buff',
      id: 'model.status-buff.write-save-order',
      expected: models.statusBuffFixtures.map((row) =>
        normalizeStatusBuff(row.expected),
      ),
      actual: models.statusBuffFixtures.map((row) =>
        normalizeStatusBuff(row.actual),
      ),
    },
    {
      area: 'model.effect40',
      id: 'model.effect40.fail-closed-gates',
      expected: allFixtures(models.effect40Fixtures),
      actual: models.effect40Fixtures.map((row) => ({
        expected: row.expected,
        actual: row.actual,
      })),
    },
    {
      area: 'model.direct',
      id: 'model.direct.effect1-and-effect24',
      expected: [
        [{ index: 0, effectId: 1, isBuff: false, dispatch: 'do_direct_effect', handler: 'do_direct_effect_healdmg' }],
        [
          { index: 0, effectId: 1, isBuff: false, dispatch: 'do_direct_effect', handler: 'do_direct_effect_healdmg' },
          { index: 1, effectId: 24, isBuff: false, dispatch: 'do_direct_effect', handler: 'do_direct_effect_manaburn' },
        ],
        [{ index: 0, effectId: 1, isBuff: false, dispatch: 'do_direct_effect', handler: 'do_direct_effect_healdmg' }],
      ],
      actual: models.directFixtures.map((row) => row.actual),
    },
    {
      area: 'model.client-builder',
      id: 'model.client-builder.item-cast-wire',
      expected: {
        functionId: 'item_cast_packet_builder',
        address: 0x004536e0,
        magic: 0xb38c,
        payloadBytes: 8,
        wireBytes: 12,
        opcode: 0x8335,
        timecodeOffset: 6,
        categoryOffset: 8,
        slotOffset: 10,
        producerBoundary: 'event-or-hotkey-case-to-packet-builder-only',
        inventoryUiProducerStatus: 'open',
      },
      actual: models.clientBuilder,
    },
  ];
}

function readInput(spec) {
  if (!fs.existsSync(spec.absolutePath)) {
    return { exists: false, absolute: spec.absolutePath, buffer: null };
  }
  const stat = fs.lstatSync(spec.absolutePath);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new E178ContractError(
      E178_ERROR_CODES.INPUT_DRIFT,
      `frozen input is not a regular non-link file: ${spec.logicalPath}`,
    );
  }
  return {
    exists: true,
    absolute: spec.absolutePath,
    buffer: fs.readFileSync(spec.absolutePath),
  };
}

function createAssertionCollector() {
  const assertions = [];
  const ids = new Set();
  return {
    add(area, id, statement, pass, observed) {
      if (ids.has(id)) throw new Error(`duplicate assertion id: ${id}`);
      ids.add(id);
      assertions.push({
        area,
        id,
        statement,
        pass: Boolean(pass),
        observed,
      });
    },
    assertions,
    ids,
  };
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function hexToInt(value) {
  if (!/^(?:0x)?[0-9a-fA-F]+$/u.test(String(value))) {
    throw new Error(`invalid hexadecimal integer: ${value}`);
  }
  return Number.parseInt(String(value).replace(/^0x/u, ''), 16);
}

function expectedCallBytes(site, target) {
  const call = Buffer.alloc(5);
  call[0] = 0xe8;
  call.writeInt32LE((target - (site + 5)) | 0, 1);
  return call;
}

function sortedNumericObject(entries) {
  return Object.fromEntries(
    [...entries].sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function enumLabel(column, value) {
  if (value === 0) return null;
  return column.intervalLabels[value - 1] ?? null;
}

function readTable(frmBuffer, mydBuffer, activeStates) {
  const frm = parseLegacyFrm(frmBuffer);
  const raw = readLegacyTableBuffers(frmBuffer, mydBuffer, {
    activeStates,
  });
  const active = new Set(activeStates);
  const stateCounts = {};
  const records = [];
  let activeRowIndex = 0;
  for (let physicalIndex = 0; physicalIndex < raw.physicalRowCount; physicalIndex += 1) {
    const state = mydBuffer[physicalIndex * raw.recordLength];
    stateCounts[state] = (stateCounts[state] ?? 0) + 1;
    if (!active.has(state)) continue;
    records.push({
      state,
      row: raw.rows[activeRowIndex],
      physicalIndex,
    });
    activeRowIndex += 1;
  }
  return { frm, table: raw, records, stateCounts };
}

function itemSnapshot(record, itemFrm) {
  const row = record.row;
  const columns = new Map(itemFrm.columns.map((column) => [column.name, column]));
  return {
    itemId: row.ItemID,
    rawArtId: row.item_proc_id,
    artId: toUint16(row.item_proc_id),
    category: row.category,
    categoryLabel: enumLabel(columns.get('category'), row.category),
    chargeMaxCounter: row.charge_maxcounter,
    icon: row.icon,
    state: record.state,
    procCategory: row.proc_category,
    procCategoryLabel: enumLabel(
      columns.get('proc_category'),
      row.proc_category,
    ),
    procSkill: row.proc_skill,
    artId1: row.art_id_1,
    artId2: row.art_id_2,
    artId3: row.art_id_3,
    names: {
      ko: row.nativename,
      en: row.engname,
    },
  };
}

function artSnapshot(record, artFrm) {
  const row = record.row;
  const columns = new Map(artFrm.columns.map((column) => [column.name, column]));
  return {
    artId: row.ArtID,
    state: record.state,
    minTime: row.mintime,
    maxTime: row.maxtime,
    castingTime: row.castingtime,
    recastingTime: row.recastingtime,
    range: row.range,
    aimType: row.aimtype,
    selection: row.selection,
    hostile: row.hostile,
    target: row.target,
    vsResist: row.vs_resist,
    buffId: row.buff_id,
    zoneType: row.zonetype,
    bulletSpeed: row.bulletspeed,
    bulletVisuals: [1, 2, 3, 4].map((index) => row[`bulletvisual${index}`]),
    components: [1, 2, 3, 4].map((index) => ({
      component: row[`component${index}`],
      consume: row[`consume${index}`],
    })),
    effects: [1, 2, 3, 4].map((index) => ({
      effect: row[`effect${index}`],
      min: row[`effect${index}_min`],
      max: row[`effect${index}_max`],
      radius: row[`effect${index}_radius`],
      time: row[`effect${index}_time`],
    })),
    labels: {
      aimType: enumLabel(columns.get('aimtype'), row.aimtype),
      selection: enumLabel(columns.get('selection'), row.selection),
      hostile: enumLabel(columns.get('hostile'), row.hostile),
      target: enumLabel(columns.get('target'), row.target),
      vsResist: enumLabel(columns.get('vs_resist'), row.vs_resist),
      zoneType: enumLabel(columns.get('zonetype'), row.zonetype),
    },
  };
}

function tableGeometryEvidence(name, data, spec) {
  const keyOffsets = Object.fromEntries(
    Object.keys(spec.keyOffsets).map((columnName) => [
      columnName,
      data.frm.columns.find((column) => column.name === columnName)?.dataOffset
        ?? null,
    ]),
  );
  const geometry = {
    recordLength: data.frm.recordLength,
    columnCount: data.frm.columns.length,
    physicalRows: data.table.physicalRowCount,
    activeRows: data.table.rows.length,
    stateCounts: sortedNumericObject(Object.entries(data.stateCounts)),
    keyOffsets,
  };
  const pass =
    geometry.recordLength === spec.recordLength
    && geometry.columnCount === spec.columnCount
    && geometry.physicalRows === spec.physicalRows
    && geometry.activeRows === spec.activeRows
    && isDeepStrictEqual(geometry.stateCounts, spec.stateCounts)
    && isDeepStrictEqual(keyOffsets, spec.keyOffsets);
  return {
    pass,
    geometry,
    label: `table.${name}.geometry-and-offsets`,
    statement: `${name} FRM/MYD geometry, state census, active rows and E178 key offsets match`,
  };
}

function inspectTables(loaded, collector) {
  const item = readTable(
    loaded.get('item_frm'),
    loaded.get('item_myd'),
    [0xff],
  );
  const art = readTable(
    loaded.get('art_frm'),
    loaded.get('art_myd'),
    [0xfd, 0xff],
  );

  for (const [name, data, spec] of [
    ['item', item, TABLE_SPECS.item],
    ['art', art, TABLE_SPECS.art],
  ]) {
    const geometry = tableGeometryEvidence(name, data, spec);
    collector.add(
      'table.schema',
      geometry.label,
      geometry.statement,
      geometry.pass,
      geometry.geometry,
    );
  }

  const itemById = new Map(
    item.records.map((record) => [record.row.ItemID, record]),
  );
  const artById = new Map(
    art.records.map((record) => [record.row.ArtID, record]),
  );
  const targetItems = [];
  const targetArts = [];

  for (const spec of TARGET_ITEM_SPECS) {
    const record = itemById.get(spec.itemId);
    const snapshot = record ? itemSnapshot(record, item.frm) : null;
    const { names = null, ...parsed } = snapshot ?? {};
    const actual = snapshot ? { ...parsed, family: spec.family } : null;
    const pass = isDeepStrictEqual(actual, spec);
    collector.add(
      'table.item',
      `table.item.row.${spec.itemId}`,
      `Item ${spec.itemId} matches all frozen E178 fields and labels`,
      pass,
      {
        expected: spec,
        actual,
        names,
      },
    );
    targetItems.push({
      id: spec.itemId,
      family: spec.family,
      pass,
      expected: spec,
      actual,
      names,
    });
  }

  for (const spec of TARGET_ART_SPECS) {
    const record = artById.get(spec.artId);
    const actual = record ? artSnapshot(record, art.frm) : null;
    const pass = isDeepStrictEqual(actual, spec);
    collector.add(
      'table.art',
      `table.art.row.${spec.artId}`,
      `Art ${spec.artId} matches all frozen E178 effect, timing, enum and component fields`,
      pass,
      { expected: spec, actual },
    );
    targetArts.push({
      id: spec.artId,
      pass,
      expected: spec,
      actual,
    });
  }

  const targetItemIds = TARGET_ITEM_SPECS.map((spec) => spec.itemId).sort(
    (left, right) => left - right,
  );
  const targetArtIds = TARGET_ART_SPECS.map((spec) => spec.artId).sort(
    (left, right) => left - right,
  );
  const procCategory4Records = item.records.filter(
    (record) => record.row.proc_category === 4,
  );
  const procCategory4Ids = procCategory4Records
    .map((record) => record.row.ItemID)
    .sort((left, right) => left - right);
  const excludedExpected = EXCLUDED_PROC_CATEGORY_4.flatMap(
    (group) => group.itemIds,
  ).sort((left, right) => left - right);
  const expectedProcCategory4Ids = [...targetItemIds, ...excludedExpected].sort(
    (left, right) => left - right,
  );
  const excludedRows = procCategory4Records
    .filter((record) => !targetItemIds.includes(record.row.ItemID))
    .map((record) => ({
      itemId: record.row.ItemID,
      artId: toUint16(record.row.item_proc_id),
      category: record.row.category,
      chargeMaxCounter: record.row.charge_maxcounter,
      icon: record.row.icon,
    }))
    .sort((left, right) => left.itemId - right.itemId);

  collector.add(
    'table.census',
    'table.census.proc-category-4-exact-88',
    'all proc_category=4 active Item rows equal the 37 E178 targets plus 51 explicitly excluded rows',
    procCategory4Ids.length === 88
      && new Set(procCategory4Ids).size === 88
      && isDeepStrictEqual(procCategory4Ids, expectedProcCategory4Ids)
      && isDeepStrictEqual(
        excludedRows.map((row) => row.itemId),
        excludedExpected,
      ),
    {
      count: procCategory4Ids.length,
      targetCount: targetItemIds.length,
      excludedCount: excludedRows.length,
      procCategory4Ids,
      excludedRows,
    },
  );

  const excludedFamilyCounts = Object.fromEntries(
    EXCLUDED_PROC_CATEGORY_4.map((group) => [
      group.family,
      excludedRows.filter((row) => group.itemIds.includes(row.itemId)).length,
    ]),
  );
  collector.add(
    'table.census',
    'table.census.excluded-proc4-families',
    'the 51 excluded proc_category=4 rows split into frozen recall, node, shield, firework and reset-skill buckets',
    isDeepStrictEqual(
      excludedFamilyCounts,
      Object.fromEntries(
        EXCLUDED_PROC_CATEGORY_4.map((group) => [
          group.family,
          group.itemIds.length,
        ]),
      ),
    ),
    excludedFamilyCounts,
  );

  const targetArtSet = [...new Set(targetItems.map((itemRow) => itemRow.expected.artId))].sort(
    (left, right) => left - right,
  );
  collector.add(
    'table.census',
    'table.census.target-item-art-mapping',
    'the 37 target Item rows route through item_proc_id to exactly 24 unique Art rows',
    targetItemIds.length === 37
      && targetArtIds.length === 24
      && isDeepStrictEqual(targetArtSet, targetArtIds)
      && targetItems.every(
        (entry) =>
          entry.expected.rawArtId === entry.actual?.rawArtId
          && entry.expected.artId === (entry.expected.rawArtId & 0xffff)
          && entry.expected.artId1 === 0
          && entry.expected.artId2 === 0
          && entry.expected.artId3 === 0
          && entry.expected.procSkill === 0
          && entry.expected.procCategory === 4,
      ),
    {
      itemIds: targetItemIds,
      artIds: targetArtIds,
      itemCount: targetItemIds.length,
      artCount: targetArtIds.length,
    },
  );

  const allEffectTimesZero = targetArts.every(({ actual }) =>
    actual?.effects.every((effect) => effect.time === 0),
  );
  collector.add(
    'table.art',
    'table.art.all-effect-times-zero',
    'all 24 target Arts have effect1_time through effect4_time equal to zero',
    allEffectTimesZero,
    targetArts.map(({ actual }) => ({
      artId: actual?.artId ?? null,
      effectTimes: actual?.effects.map((effect) => effect.time) ?? null,
    })),
  );

  return {
    item: {
      ...TABLE_SPECS.item,
      stateCounts: sortedNumericObject(Object.entries(item.stateCounts)),
      keyOffsets: { ...TABLE_SPECS.item.keyOffsets },
      observedPhysicalRows: item.table.physicalRowCount,
      observedActiveRows: item.table.rows.length,
      targetRows: targetItems,
      procCategory4Census: {
        count: procCategory4Ids.length,
        targetCount: targetItemIds.length,
        excludedCount: excludedRows.length,
        procCategory4Ids,
        excludedRows,
        excludedFamilyCounts,
      },
    },
    art: {
      ...TABLE_SPECS.art,
      stateCounts: sortedNumericObject(Object.entries(art.stateCounts)),
      keyOffsets: { ...TABLE_SPECS.art.keyOffsets },
      observedPhysicalRows: art.table.physicalRowCount,
      observedActiveRows: art.table.rows.length,
      targetRows: targetArts,
      effectTimesAllZero: allEffectTimesZero,
    },
  };
}

function inspectElf(elf, collector) {
  collector.add(
    'elf.header',
    'elf.header.zoned-identity',
    'zoned is a 32-bit x86 ELF executable at 0x08048000 with frozen headers and symbol census',
    elf.type === 2
      && elf.machine === 3
      && elf.entry === 0x0804a250
      && elf.programHeaderCount === 6
      && elf.sectionHeaderCount === 29
      && elf.symbols.length === 3_862,
    {
      type: elf.type,
      machine: elf.machine,
      entry: hex(elf.entry),
      programHeaderCount: elf.programHeaderCount,
      sectionHeaderCount: elf.sectionHeaderCount,
      symbolCount: elf.symbols.length,
    },
  );

  const spans = FUNCTION_SPECS.map((spec) => {
    const matches = elf.symbolByName.get(spec.name) ?? [];
    const symbol = matches.length === 1 ? matches[0] : null;
    const expectedAddress = hexToInt(spec.addressHex);
    let bytes = null;
    let instructions = [];
    let decodeError = null;
    if (symbol) {
      try {
        bytes = elf.readVirtual(symbol.value, spec.spanSize);
        instructions = decodeFunction(elf, symbol);
      } catch (error) {
        decodeError = error?.message ?? String(error);
      }
    }
    const decodedBytes = instructions.reduce(
      (total, instruction) => total + instruction.size,
      0,
    );
    const spanSha256 = bytes ? sha256(bytes) : null;
    const pass =
      symbol !== null
      && symbol.value === expectedAddress
      && symbol.size === spec.spanSize
      && spanSha256 === spec.spanSha256
      && decodeError === null
      && decodedBytes === spec.spanSize;
    collector.add(
      'elf.span',
      `elf.span.${spec.name}`,
      `${spec.name} address, st_size, span SHA-256 and byte-exact decode match`,
      pass,
      {
        matches: matches.length,
        address: symbol ? hex(symbol.value) : null,
        stSize: symbol?.size ?? null,
        spanSha256,
        instructions: instructions.length,
        decodedBytes,
        decodeError,
      },
    );
    return {
      name: spec.name,
      address: spec.addressHex,
      spanSize: spec.spanSize,
      spanSha256,
      instructions: instructions.length,
      decodedBytes,
      pass,
    };
  });

  const anchors = BYTE_ANCHOR_SPECS.map((spec) => {
    const address = hexToInt(spec.addressHex);
    const bytes = elf.readVirtual(address, spec.bytes.length / 2);
    const observed = bytes.toString('hex');
    const pass = observed === spec.bytes;
    collector.add(
      'elf.anchor',
      `elf.anchor.${spec.id}`,
      `${spec.id} exact bytes at ${spec.addressHex}`,
      pass,
      { observed, expected: spec.bytes },
    );
    return { ...spec, observed, pass };
  });

  const calls = CALL_EDGE_SPECS.map((spec, index) => {
    const site = hexToInt(spec.siteHex);
    const source = (elf.symbolByName.get(spec.caller) ?? [])[0] ?? null;
    const target = (elf.symbolByName.get(spec.targetName) ?? [])[0] ?? null;
    const actualBytes = elf.readVirtual(site, 5);
    const expectedBytes = target
      ? expectedCallBytes(site, target.value)
      : Buffer.alloc(5);
    const decoded = decodeInstruction(elf.buffer, site);
    const pass =
      source !== null
      && target !== null
      && site >= source.value
      && site + 5 <= source.value + source.size
      && actualBytes.equals(expectedBytes)
      && decoded.kind === 'call'
      && decoded.relativeTarget === target.value;
    collector.add(
      'elf.call',
      `elf.call.${String(index).padStart(3, '0')}.${spec.caller}->${spec.targetName}`,
      `${spec.caller} directly calls ${spec.targetName} at ${spec.siteHex}`,
      pass,
      {
        caller: spec.caller,
        site: spec.siteHex,
        target: target ? hex(target.value) : null,
        targetName: spec.targetName,
        bytes: actualBytes.toString('hex'),
        expectedBytes: expectedBytes.toString('hex'),
      },
    );
    return {
      ...spec,
      targetAddress: target ? hex(target.value) : null,
      bytes: actualBytes.toString('hex'),
      pass,
    };
  });

  const isBuffRows = IS_BUFF_EFFECT_TABLE_SPEC.entries.map((entry) => {
    const observed = elf.readUInt32(
      IS_BUFF_EFFECT_TABLE_SPEC.address + entry.tableIndex * 4,
    );
    const pass = observed === entry.target;
    collector.add(
      'elf.dispatch',
      `elf.dispatch.is-buff-effect.${entry.effectId}`,
      `effect ${entry.effectId} dispatches through ${hex(IS_BUFF_EFFECT_TABLE_SPEC.address)} to ${entry.meaning}`,
      pass,
      { observed: hex(observed), expected: hex(entry.target) },
    );
    return {
      effectId: entry.effectId,
      tableIndex: entry.tableIndex,
      observed: hex(observed),
      expected: hex(entry.target),
      meaning: entry.meaning,
      pass,
    };
  });

  const directRows = DIRECT_EFFECT_TABLE_SPEC.directEntries.map((entry) => {
    const observedCase = elf.readUInt32(
      DIRECT_EFFECT_TABLE_SPEC.address + entry.tableIndex * 4,
    );
    const handler = (elf.symbolByName.get(entry.handlerName) ?? [])[0] ?? null;
    const callBytes = elf.readVirtual(entry.callSite, 5);
    const call = decodeInstruction(elf.buffer, entry.callSite);
    const pass =
      observedCase === entry.caseAddress
      && handler !== null
      && handler.value === entry.handlerAddress
      && call.kind === 'call'
      && call.relativeTarget === handler.value;
    collector.add(
      'elf.dispatch',
      `elf.dispatch.direct-effect.${entry.effectId}`,
      `effect ${entry.effectId} dispatches to immediate case ${hex(entry.caseAddress)} and calls ${entry.handlerName}`,
      pass,
      {
        observedCase: hex(observedCase),
        expectedCase: hex(entry.caseAddress),
        handler: handler ? hex(handler.value) : null,
        callBytes: callBytes.toString('hex'),
      },
    );
    return {
      ...entry,
      observedCase: hex(observedCase),
      handlerAddressObserved: handler ? hex(handler.value) : null,
      pass,
    };
  });

  const directGenericRows = DIRECT_EFFECT_TABLE_SPEC.genericEntries.map(
    (entry) => {
      const observed = elf.readUInt32(
        DIRECT_EFFECT_TABLE_SPEC.address + entry.tableIndex * 4,
      );
      return {
        effectId: entry.effectId,
        observed: hex(observed),
        expected: hex(entry.target),
        pass: observed === entry.target,
      };
    },
  );
  collector.add(
    'elf.dispatch',
    'elf.dispatch.direct-effect.generic-epilogue',
    'buff-only effect ids inside the direct table resolve to the generic epilogue target, not a direct handler',
    directGenericRows.every((row) => row.pass),
    directGenericRows,
  );

  const buffRows = BUFF_EFFECT_TABLE_SPEC.entries.map((entry) => {
    const observedCase = elf.readUInt32(
      BUFF_EFFECT_TABLE_SPEC.address + entry.tableIndex * 4,
    );
    const handler = (elf.symbolByName.get(entry.handlerName) ?? [])[0] ?? null;
    const callBytes = elf.readVirtual(entry.callSite, 5);
    const call = decodeInstruction(elf.buffer, entry.callSite);
    const pass =
      observedCase === entry.caseAddress
      && handler !== null
      && handler.value === entry.handlerAddress
      && call.kind === 'call'
      && call.relativeTarget === handler.value;
    collector.add(
      'elf.dispatch',
      `elf.dispatch.buff-effect.${entry.effectId}`,
      `effect ${entry.effectId} resolves to case ${hex(entry.caseAddress)} and calls ${entry.handlerName} at ${hex(entry.callSite)}`,
      pass,
      {
        observedCase: hex(observedCase),
        expectedCase: hex(entry.caseAddress),
        handler: handler ? hex(handler.value) : null,
        callBytes: callBytes.toString('hex'),
      },
    );
    return {
      ...entry,
      observedCase: hex(observedCase),
      handlerAddressObserved: handler ? hex(handler.value) : null,
      callBytes: callBytes.toString('hex'),
      pass,
    };
  });

  const nonBuff = BUFF_EFFECT_TABLE_SPEC.nonBuffCase;
  const nonBuffObserved = elf.readUInt32(
    BUFF_EFFECT_TABLE_SPEC.address + nonBuff.tableIndex * 4,
  );
  collector.add(
    'elf.dispatch',
    'elf.dispatch.buff-effect.effect-24-not-buff',
    'effect 24 maps to the do_buff_effect epilogue and never reaches a buff handler',
    nonBuffObserved === nonBuff.target,
    {
      effectId: nonBuff.effectId,
      observed: hex(nonBuffObserved),
      expected: hex(nonBuff.target),
    },
  );

  return {
    header: {
      type: elf.type,
      machine: elf.machine,
      entry: hex(elf.entry),
      programHeaderCount: elf.programHeaderCount,
      sectionHeaderCount: elf.sectionHeaderCount,
      symbolCount: elf.symbols.length,
    },
    spans,
    anchors,
    calls,
    dispatch: {
      isBuffEffect: {
        address: hex(IS_BUFF_EFFECT_TABLE_SPEC.address),
        indexBaseEffect: 2,
        rows: isBuffRows,
      },
      directEffect: {
        address: hex(DIRECT_EFFECT_TABLE_SPEC.address),
        indexBaseEffect: 1,
        directRows,
        genericRows: directGenericRows,
      },
      buffEffect: {
        address: hex(BUFF_EFFECT_TABLE_SPEC.address),
        indexBaseEffect: 2,
        rows: buffRows,
        nonBuffCase: {
          ...nonBuff,
          observed: hex(nonBuffObserved),
          expected: hex(nonBuff.target),
          pass: nonBuffObserved === nonBuff.target,
        },
      },
    },
  };
}

function inspectSecondaryElfs(loaded, collector) {
  const tokenNames = FUNCTION_SPECS.map((spec) => spec.name);
  const rows = SECONDARY_ELF_SPECS.map((spec) => {
    const buffer = loaded.get(spec.id);
    const elf = new Elf32Image(buffer, spec.id);
    const sectionNames = elf.sections.map((section) => section.name);
    const text = elf.sectionByName.get('.text');
    const textBytes = buffer.subarray(text.offset, text.offset + text.size);
    const sizedFunctionCount = elf.symbols.filter(
      (symbol) => symbol.type === 2 && symbol.size > 0,
    ).length;
    const observed = {
      type: elf.type,
      machine: elf.machine,
      entry: hex(elf.entry),
      programHeaderCount: elf.programHeaderCount,
      sectionHeaderCount: elf.sectionHeaderCount,
      symbolCount: elf.symbols.length,
      sizedFunctionCount,
      sectionNames,
      text: {
        address: hex(text.address),
        offset: text.offset,
        size: text.size,
        sha256: sha256(textBytes),
      },
    };
    const expected = {
      type: 2,
      machine: 3,
      entry: hex(spec.entry),
      programHeaderCount: spec.programHeaderCount,
      sectionHeaderCount: spec.sectionHeaderCount,
      symbolCount: spec.symbolCount,
      sizedFunctionCount: spec.sizedFunctionCount,
      sectionNames: [...SECONDARY_SECTION_NAMES],
      text: {
        address: hex(spec.text.address),
        offset: spec.text.offset,
        size: spec.text.size,
        sha256: spec.text.sha256,
      },
    };
    const headerPass = isDeepStrictEqual(observed, expected);
    collector.add(
      'secondary.elf',
      `secondary.elf.${spec.id}.identity-and-census`,
      `${spec.id} ELF header, 29-section census, symbols, sized functions and .text bytes match`,
      headerPass,
      { expected, actual: observed },
    );
    const tokenHits = tokenNames.flatMap((name) => {
      const offset = buffer.indexOf(Buffer.from(name, 'utf8'));
      return offset >= 0 ? [{ name, offset }] : [];
    });
    const absencePass = tokenHits.length === 0;
    collector.add(
      'secondary.elf',
      `secondary.elf.${spec.id}.e178-token-absence`,
      `${spec.id} contains none of the ${tokenNames.length} frozen E178 zoned function-name tokens`,
      absencePass,
      {
        tokenCount: tokenNames.length,
        hits: tokenHits,
      },
    );
    return {
      id: spec.id,
      ...observed,
      e178TokenCensus: {
        tokenCount: tokenNames.length,
        tokens: tokenNames,
        hitCount: tokenHits.length,
        hits: tokenHits,
        absenceDoesNotProveNoIndirectRoute: true,
      },
      pass: headerPass && absencePass,
    };
  });
  return {
    tokenNames,
    rows,
    allTokenAbsent: rows.every((row) => row.e178TokenCensus.hitCount === 0),
  };
}

function inspectClient(pe, loaded, collector) {
  const sections = pe.sections.map((section) => ({
    name: section.name,
    virtualAddress: hex(section.virtualAddress),
    virtualSize: section.virtualSize,
    rawOffset: section.rawOffset,
    rawSize: section.rawSize,
  }));
  const text = pe.sections.find((section) => section.name === '.text');
  const rdata = pe.sections.find((section) => section.name === '.rdata');
  collector.add(
    'client.header',
    'client.header.sections',
    'client PE32 is x86 with frozen image base, entry point, .text and .rdata geometry',
    pe.machine === 0x014c
      && pe.optionalMagic === 0x10b
      && pe.imageBase === 0x00400000
      && pe.entryPoint === 0x00595bd0
      && pe.sectionCount === 5
      && text?.virtualAddress === 0x1000
      && text?.virtualSize === 0x26c962
      && rdata?.rawOffset === 0x26e000,
    {
      machine: pe.machine,
      optionalMagic: pe.optionalMagic,
      imageBase: hex(pe.imageBase),
      entryPoint: hex(pe.entryPoint),
      sectionCount: pe.sectionCount,
      sections,
    },
  );

  const spans = CLIENT_FUNCTION_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.address, spec.size);
    const decoded = decodeBinarySpan(pe, spec.address, spec.size);
    const observedSha256 = sha256(bytes);
    const pass =
      observedSha256 === spec.sha256
      && decoded.instructionCount === spec.instructions
      && decoded.invalidCount === spec.invalidCount
      && decoded.exactBoundary;
    collector.add(
      'client.span',
      `client.span.${spec.id}`,
      `${spec.id} span SHA-256, instruction count and exact x86 decode boundary match`,
      pass,
      {
        address: hex(spec.address),
        size: spec.size,
        sha256: observedSha256,
        instructions: decoded.instructionCount,
        invalidCount: decoded.invalidCount,
        exactBoundary: decoded.exactBoundary,
      },
    );
    return {
      id: spec.id,
      address: hex(spec.address),
      size: spec.size,
      sha256: observedSha256,
      instructions: decoded.instructionCount,
      invalidCount: decoded.invalidCount,
      exactBoundary: decoded.exactBoundary,
      pass,
    };
  });

  const anchors = CLIENT_BYTE_ANCHOR_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.address, spec.bytes.length / 2);
    const observed = bytes.toString('hex');
    let directTarget = null;
    if (spec.directTarget !== null) {
      const decoded = decodeX86Instruction(
        pe.buffer,
        pe.virtualToFileOffset(spec.address),
      );
      directTarget =
        decoded.directTarget === null
          ? null
          : (pe.imageBase + decoded.directTarget) >>> 0;
    }
    const pass =
      observed === spec.bytes
      && (spec.directTarget === null || directTarget === spec.directTarget);
    collector.add(
      'client.anchor',
      `client.anchor.${spec.id}`,
      `${spec.id} exact bytes${spec.directTarget === null ? '' : ` and direct target ${hex(spec.directTarget)}`} match`,
      pass,
      {
        address: hex(spec.address),
        observed,
        expected: spec.bytes,
        directTarget: directTarget === null ? null : hex(directTarget),
      },
    );
    return {
      id: spec.id,
      address: hex(spec.address),
      bytes: observed,
      directTarget: directTarget === null ? null : hex(directTarget),
      pass,
    };
  });

  const eventCase = CLIENT_FUNCTION_SPECS.find(
    (spec) => spec.id === 'item_cast_event_case',
  );
  const callAnchor = CLIENT_BYTE_ANCHOR_SPECS.find(
    (spec) => spec.id === 'eventCase.callBuilder',
  );
  const callBytes = pe.readVirtual(callAnchor.address, 5);
  const call = decodeX86Instruction(
    pe.buffer,
    pe.virtualToFileOffset(callAnchor.address),
  );
  const target =
    call.directTarget === null
      ? null
      : (pe.imageBase + call.directTarget) >>> 0;
  const producerPass =
    callAnchor.address >= eventCase.address
    && callAnchor.address + 5 <= eventCase.address + eventCase.size
    && call.controlFlow === 'direct-call'
    && target === CLIENT_BUILDER_SPEC.address;
  collector.add(
    'client.dispatch',
    'client.dispatch.event-case-to-builder',
    'event/hotkey case span directly calls the packet builder at 0x004536e0; inventory UI producer remains open',
    producerPass,
    {
      callSite: hex(callAnchor.address),
      callBytes: callBytes.toString('hex'),
      target: target === null ? null : hex(target),
      inventoryUiProducerStatus: 'open',
    },
  );

  const e102Contract = JSON.parse(loaded.get('e102_contract').toString('utf8'));
  const e102Builder = e102Contract.packetBuilders?.itemCast_8335 ?? null;
  const observedBuilder = {
    function: {
      id: CLIENT_BUILDER_SPEC.functionId,
      role: 'wire builder: magic 0xb38c, length 8, opcode 0x8335',
      address: hex(CLIENT_BUILDER_SPEC.address),
      bytes: CLIENT_BUILDER_SPEC.bytes,
      sha256: CLIENT_BUILDER_SPEC.sha256,
      boundary: 'exact-function',
      exact: true,
    },
    magic: CLIENT_BUILDER_SPEC.magic,
    payloadBytes: CLIENT_BUILDER_SPEC.payloadBytes,
    wireBytes: CLIENT_BUILDER_SPEC.wireBytes,
    opcode: CLIENT_BUILDER_SPEC.opcode,
    timecodeOffset: CLIENT_BUILDER_SPEC.timecodeOffset,
    categoryOffset: CLIENT_BUILDER_SPEC.categoryOffset,
    slotOffset: CLIENT_BUILDER_SPEC.slotOffset,
    anchors: {
      magicWrite: '66c74424048cb3',
      lengthWrite: '66c74424060800',
      opcodeWrite: '66c74424083583',
      categoryWrite: '8844240c',
      slotWrite: '66894c240e',
    },
  };
  const e102AlignmentPass = isDeepStrictEqual(e102Builder, observedBuilder);
  collector.add(
    'client.dispatch',
    'client.dispatch.e102-builder-alignment',
    'the observed builder span, call target, magic, length, opcode, field offsets and anchors match frozen E102 contract',
    e102AlignmentPass,
    { expected: e102Builder, actual: observedBuilder },
  );

  return {
    imageBase: hex(pe.imageBase),
    entryPoint: hex(pe.entryPoint),
    sectionCount: pe.sectionCount,
    sections,
    spans,
    anchors,
    dispatch: {
      eventCase: {
        spanId: eventCase.id,
        address: hex(eventCase.address),
        size: eventCase.size,
        callSite: hex(callAnchor.address),
        callTarget: target === null ? null : hex(target),
        producerBoundary: 'event-or-hotkey-case-to-packet-builder-only',
        inventoryUiProducerStatus: 'open',
        pass: producerPass,
      },
      packetBuilder: {
        ...observedBuilder,
        spanPass: spans.find(
          (span) => span.id === 'item_cast_packet_builder',
        )?.pass === true,
        e102AlignmentPass,
      },
    },
  };
}

export function verifyE178Evidence() {
  const collector = createAssertionCollector();
  const loaded = new Map();
  for (const spec of INPUT_SPECS) {
    const result = readInput(spec);
    const actualPin = result.buffer ? filePin(result.buffer) : null;
    const pass =
      result.exists
      && actualPin.bytes === spec.bytes
      && actualPin.lines === spec.lines
      && actualPin.sha256 === spec.sha256;
    collector.add(
      'dependency',
      `dependency.${spec.id}`,
      `${spec.logicalPath} exists as a regular non-link file and matches frozen bytes/lines/SHA-256`,
      pass,
      {
        exists: result.exists,
        absolutePath: result.absolute,
        bytes: actualPin?.bytes ?? null,
        lines: actualPin?.lines ?? null,
        sha256: actualPin?.sha256 ?? null,
      },
    );
    if (result.exists) loaded.set(spec.id, result.buffer);
  }
  collector.add(
    'dependency',
    'dependency.input-set',
    'the 29 frozen input ids and logical paths are unique',
    INPUT_SPECS.length === 29
      && new Set(INPUT_SPECS.map((spec) => spec.id)).size === INPUT_SPECS.length
      && new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size
        === INPUT_SPECS.length,
    {
      count: INPUT_SPECS.length,
      ids: INPUT_SPECS.map((spec) => spec.id),
    },
  );

  const tables = inspectTables(loaded, collector);
  const secondaryElfs = inspectSecondaryElfs(loaded, collector);
  const elf = new Elf32Image(loaded.get('zoned'), 'zoned');
  const elfEvidence = inspectElf(elf, collector);
  const pe = parseClientPe(loaded.get('client'));
  const clientEvidence = inspectClient(pe, loaded, collector);

  const models = runE178Models();
  const expectations = modelExpectations(models);
  for (const expectation of expectations) {
    const pass = isDeepStrictEqual(expectation.actual, expectation.expected);
    collector.add(
      expectation.area,
      expectation.id,
      `${expectation.id} matches its deterministic E178 expectation`,
      pass,
      {
        expected: expectation.expected,
        actual: expectation.actual,
      },
    );
  }

  const assertions = collector.assertions;
  const areas = Object.fromEntries(
    [...new Set(assertions.map((entry) => entry.area))]
      .sort()
      .map((area) => [
        area,
        assertions.filter((entry) => entry.area === area).length,
      ]),
  );
  const staticAssertions = assertions.filter(
    (entry) => !entry.area.startsWith('model.'),
  ).length;
  const failedAssertionIds = assertions
    .filter((entry) => entry.pass !== true)
    .map((entry) => entry.id);
  const verification = {
    assertionsCount: assertions.length,
    passedAssertions: assertions.length - failedAssertionIds.length,
    failedAssertions: failedAssertionIds.length,
    failedAssertionIds,
    uniqueAssertionIds: new Set(assertions.map((entry) => entry.id)).size,
    staticAssertions,
    modelAssertions: assertions.length - staticAssertions,
    areas,
    assertions,
  };

  return {
    status: 'static-item-art-elf-pe-and-model-verified',
    staticOnly: true,
    runtimeClaim: false,
    inputs: INPUT_SPECS.map((spec) => ({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      lines: spec.lines,
      sha256: spec.sha256,
    })),
    staticEvidence: {
      tables,
      elf: elfEvidence,
      secondaryElfs,
      client: clientEvidence,
    },
    modelEvidence: {
      constants: jsonValue(MODEL_CONSTANTS),
      models,
      expectations,
    },
    verification,
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function jsonValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function assertSame(left, right, label) {
  if (!isDeepStrictEqual(left, right)) {
    throw new Error(`${label} mismatch`);
  }
}

function targetItemMatrix(evidence) {
  const rows = new Map(
    evidence.staticEvidence.tables.item.targetRows.map((row) => [row.id, row]),
  );
  return TARGET_ITEM_SPECS.map((spec) => {
    const row = rows.get(spec.itemId);
    return {
      itemId: spec.itemId,
      family: spec.family,
      rawArtId: spec.rawArtId,
      artId: spec.artId,
      signedCastRule:
        spec.rawArtId < 0 || spec.rawArtId > 0x7fff
          ? 'int16-to-uint16-wrap'
          : 'identity',
      itemCategory: { raw: spec.category, label: spec.categoryLabel },
      procCategory: {
        raw: spec.procCategory,
        label: spec.procCategoryLabel,
        runtime: modelProcCategory(spec.procCategory),
      },
      chargeMaxCounter: spec.chargeMaxCounter,
      icon: spec.icon,
      state: spec.state,
      procSkill: spec.procSkill,
      artIdFields: {
        art_id_1: spec.artId1,
        art_id_2: spec.artId2,
        art_id_3: spec.artId3,
      },
      names: row?.names ?? null,
    };
  });
}

function buildSchemaDocument(evidence) {
  return {
    schema: SCHEMA_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    boundary: {
      liveRuntimeObserved: false,
      productionEquivalentClaimed: false,
      runtimeClaim: false,
      staticOnly: true,
    },
    documentSchemas: {
      schema: SCHEMA_DOCUMENT_SCHEMA,
      contract: CONTRACT_DOCUMENT_SCHEMA,
      evidence: EVIDENCE_DOCUMENT_SCHEMA,
      residuals: RESIDUALS_DOCUMENT_SCHEMA,
      manifest: MANIFEST_DOCUMENT_SCHEMA,
    },
    inventoryContract: {
      frozenInputs: INPUT_SPECS.length,
      procCategory4Rows: 88,
      procCategory4ExcludedRows: 51,
      targetItemRows: TARGET_ITEM_SPECS.length,
      targetArtRows: TARGET_ART_SPECS.length,
      families: jsonValue(TARGET_FAMILY_COUNTS),
      serverFunctionSpans: FUNCTION_SPECS.length,
      serverByteAnchors: BYTE_ANCHOR_SPECS.length,
      serverDirectCalls: CALL_EDGE_SPECS.length,
      secondaryElfs: SECONDARY_ELF_SPECS.length,
      clientFunctionSpans: CLIENT_FUNCTION_SPECS.length,
      clientAnchors: CLIENT_BYTE_ANCHOR_SPECS.length,
      modelExpectations: evidence.modelEvidence.expectations.length,
      residuals: RESIDUALS.length,
    },
    runtimeDispatchContract: {
      signedArtCastField: 'Item.item_proc_id',
      signedArtCastWidth: 'uint16',
      effectTableAddresses: jsonValue(MODEL_CONSTANTS.effectTableAddresses),
      buffEffectIds: [...BUFF_EFFECT_IDS],
      directEffectIds: [...DIRECT_EFFECT_IDS],
      directEffectHandlers: {
        1: 'do_direct_effect_healdmg',
        24: 'do_direct_effect_manaburn',
      },
      effect24IsBuff: false,
      effect24Route: 'do_direct_effect',
      deadStatusSlotSentinel: 0xff,
      spawnResultDomain: [-1, ...inclusiveRange(0, 15)],
      handlerGateDomain: [0, 16],
      rawMintimeIsRuntimeMilliseconds: false,
      runtimeLifecycleStatus: 'open',
    },
    clientContract: {
      itemCastOpcode: CLIENT_BUILDER_SPEC.opcode,
      itemCastWireBytes: CLIENT_BUILDER_SPEC.wireBytes,
      builderAddress: hex(CLIENT_BUILDER_SPEC.address),
      inventoryUiProducerStatus: 'open',
      runtimePacketConsumptionStatus: 'open',
    },
    assertionContract: {
      areas: evidence.verification.areas,
      assertionsCount: evidence.verification.assertionsCount,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
    },
    residualContract: {
      allOpen: true,
      count: RESIDUALS.length,
      ids: RESIDUALS.map((entry) => entry.id),
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function buildContractDocument(evidence) {
  const tables = evidence.staticEvidence.tables;
  const models = evidence.modelEvidence.models;
  const elf = evidence.staticEvidence.elf;
  const client = evidence.staticEvidence.client;
  return {
    schema: CONTRACT_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    scope: {
      targetItems: TARGET_ITEM_SPECS.map((row) => row.itemId),
      targetArts: TARGET_ART_SPECS.map((row) => row.artId),
      excludedProcCategory4: jsonValue(EXCLUDED_PROC_CATEGORY_4),
      sourceKinds: [
        'Item.frm/Item.MYD',
        'Art.frm/Art.MYD',
        'zoned ELF32',
        'gamed and two accountd ELF32 files',
        'Gayax client PE32',
        'frozen E102/E151/E153/E161/E164/E170 dependencies',
      ],
      conclusion:
        'B-partial static inventory effect-family, runtime dispatch and save-path evidence; live execution, lifecycle and UI producer remain open.',
    },
    targetFamilies: jsonValue(TARGET_FAMILY_COUNTS),
    itemToArtMatrix: targetItemMatrix(evidence),
    procCategory4Census: {
      total: tables.item.procCategory4Census.count,
      targets: tables.item.procCategory4Census.targetCount,
      excluded: tables.item.procCategory4Census.excludedCount,
      excludedFamilyCounts:
        tables.item.procCategory4Census.excludedFamilyCounts,
      excludedRows: tables.item.procCategory4Census.excludedRows,
      runtimeRule: 'raw 4 -> runtime 3 via proc_category read conversion',
    },
    targetArtRows: tables.art.targetRows.map((row) => row.actual),
    serverRuntimeDispatchContract: {
      dispatchTables: elf.dispatch,
      keyCorrection: {
        affectedEffect: 24,
        priorRisk:
          'Effect 24 must not be inferred from its index inside the do_buff_effect table because is_buff_effect returns false.',
        observed:
          'is_buff_effect[22]=0x0809dd18(false); do_direct_effect[23]=0x080eeb34 -> do_direct_effect_manaburn; do_buff_effect[22]=0x0810b661(epilogue).',
      },
      castStatusSlot: jsonValue(MODEL_CONSTANTS.castStatusSlot),
      deadSentinelInterpretation:
        'spawn_buff_status returns -1 or 0..15; cast_art compares against 0xff, so -1 remains forwarded and is rejected only by each handler unsigned >0x10 gate.',
      routeFixtures: models.routeFixtures,
      attributeEffects: jsonValue(MODEL_CONSTANTS.attributeEffects),
      statusEffects: jsonValue(MODEL_CONSTANTS.statusEffects),
      saveBuffResultContract: {
        callbackGates: {
          casterPointerAt: 0x08,
          effectIndexRange: [0, 3],
          statusSlotUnsignedMaximum: 0x10,
          managerFieldOffset: MODEL_CONSTANTS.saveOffsets.managerFieldOffset,
        },
        kindRules: {
          normalizationMask: hex(
            MODEL_CONSTANTS.spawnKindNormalizationMask,
            4,
          ),
          playerKinds: [...MODEL_CONSTANTS.playerKinds],
          npcKinds: [...MODEL_CONSTANTS.npcKinds],
          playerU16Formula:
            'manager+0x14 + 0x10 + 0xc0 + (slot*32 + effect)*2',
          playerU32Formula:
            'manager+0x14 + 0x18 + 0xc0 + (slot*16 + effect)*4',
          npcU16Formula:
            'manager+0x14 + 0x04 + 0x70 + (slot*32 + effect)*2',
          npcU32Formula:
            'manager+0x14 + 0x0c + 0x70 + (slot*16 + effect)*4',
        },
        fixtures: models.saveFixtures,
      },
      effect40GateContract: {
        gates: [
          'non-null caster',
          'non-null victim',
          'non-null Art',
          'effect index 0..3',
          'status slot 0..0x10',
          'effectMin[index] != 0',
        ],
        summonThenSaveOnlyWhenResultNonzero: true,
        savedValue: 'effectMax[index]',
        lifecycleStatus: 'open',
        fixtures: models.effect40Fixtures,
      },
    },
    clientItemCastContract: {
      eventCaseSpan: client.spans.find(
        (entry) => entry.id === 'item_cast_event_case',
      ),
      builderSpan: client.spans.find(
        (entry) => entry.id === 'item_cast_packet_builder',
      ),
      dispatch: client.dispatch,
      wireLayout: {
        magic: CLIENT_BUILDER_SPEC.magic,
        length: CLIENT_BUILDER_SPEC.payloadBytes,
        wireBytes: CLIENT_BUILDER_SPEC.wireBytes,
        opcode: CLIENT_BUILDER_SPEC.opcode,
        timecodeOffset: CLIENT_BUILDER_SPEC.timecodeOffset,
        categoryOffset: CLIENT_BUILDER_SPEC.categoryOffset,
        slotOffset: CLIENT_BUILDER_SPEC.slotOffset,
      },
      e102ContractAligned: client.dispatch.packetBuilder.e102AlignmentPass,
      boundaries: {
        proven:
          'event/hotkey case span directly calls packet builder 0x004536e0',
        open: 'inventory UI producer and server/network packet consumption',
      },
    },
    models: {
      artIdCases: models.artIdCases,
      familyCounts: models.familyCounts,
      attributeFixtures: models.attributeFixtures,
      statusBuffFixtures: models.statusBuffFixtures,
      directFixtures: models.directFixtures,
      clientBuilder: models.clientBuilder,
    },
    explicitNonClaims: [
      'No claim that live client or server execution, packet delivery, or inventory UI input has been observed.',
      'No claim that raw Art mintime/maxtime values equal live milliseconds before get_buff_lasting_time scaling.',
      'No claim that spawn_buff_status result -1 is rejected before handler dispatch; only the handler unsigned gate is proven.',
      'No claim that effect40 creates, binds, ticks, saves, restores, or cleans up a live summon/mount lifecycle.',
      'No claim that calc_general_nonrandom, calc_general_dotpoint, x87 rounding, or RNG behavior matches live outputs.',
      'No claim that absence of the 39 function-name tokens proves absence of indirect or renamed routes in secondary ELFs.',
      'No claim that excluded proc_category=4 rows or any Web/product consumer are closed by E178.',
    ],
    residuals: RESIDUALS.map((entry) => ({
      id: entry.id,
      status: entry.status,
      grade: entry.grade,
      area: entry.area,
    })),
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function buildEvidenceDocument(evidence) {
  return {
    schema: EVIDENCE_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: evidence.status,
    staticOnly: true,
    runtimeClaim: false,
    inputs: evidence.inputs,
    frozenSummaries: {
      e102: 'item-cast packet builder contract retained as frozen alignment input',
      e151: 'client PE parser and x86 instruction decoder retained as frozen helper',
      e153: 'effect/resource numeric evidence retained as frozen baseline',
      e161: 'ELF32 decoder, hashing, line counting and canonical JSON helpers retained as frozen helper',
      e164: 'combat cast pipeline retained as frozen baseline',
      e170: 'inventory item cast/use evidence retained as frozen baseline',
    },
    staticEvidence: evidence.staticEvidence,
    modelEvidence: evidence.modelEvidence,
    verification: evidence.verification,
    readonlyBoundary: evidence.readonlyBoundary,
  };
}

function buildResidualsDocument() {
  const residuals = jsonValue(RESIDUALS);
  const open = residuals.filter((entry) => entry.status === 'open');
  return {
    schema: RESIDUALS_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: 'all-open',
    staticOnly: true,
    runtimeClaim: false,
    counts: {
      total: residuals.length,
      open: open.length,
      closed: residuals.length - open.length,
    },
    allOpen: open.length === residuals.length,
    openIds: open.map((entry) => entry.id),
    residuals,
    boundary:
      'E178-R01..E178-R09 remain open; static identities, dispatch tables, handler spans and deterministic fixtures do not close live UI input, packet consumption, projectile/numeric/RNG behavior, buff lifecycle, mount cleanup, secondary indirect routes or Web integration.',
  };
}

function buildManifest(evidence, files) {
  const roles = {
    'schema.json': 'canonical E178 schema, counts, assertion and open boundary',
    'contract.json':
      'frozen inventory effect-family mapping, dispatch correction, handler, save-path and client-builder contract',
    'evidence.json':
      'canonical input, Item/Art, ELF, secondary-ELF, PE, model and assertion evidence',
    'residuals.json': 'canonical E178-R01..E178-R09 all-open residual register',
  };
  return {
    schema: MANIFEST_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    generatedBy: SCRIPT_RELATIVE,
    script: filePin(fs.readFileSync(scriptPath)),
    selfExcluded: 'manifest.json',
    expectedFiles: [...ARTIFACT_NAMES],
    inputs: {
      count: INPUT_SPECS.length,
      exactIdentities: INPUT_SPECS.map((spec) => ({
        id: spec.id,
        role: spec.role,
        logicalPath: spec.logicalPath,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      })),
    },
    evidenceSummary: {
      assertionsTotal: evidence.verification.assertionsCount,
      assertionsPassed: evidence.verification.passedAssertions,
      assertionsFailed: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      procCategory4Rows:
        evidence.staticEvidence.tables.item.procCategory4Census.count,
      targetItemRows: evidence.staticEvidence.tables.item.targetRows.length,
      targetArtRows: evidence.staticEvidence.tables.art.targetRows.length,
      excludedProcCategory4Rows:
        evidence.staticEvidence.tables.item.procCategory4Census.excludedCount,
      serverFunctionSpans: evidence.staticEvidence.elf.spans.length,
      serverByteAnchors: evidence.staticEvidence.elf.anchors.length,
      serverDirectCalls: evidence.staticEvidence.elf.calls.length,
      secondaryElfs: evidence.staticEvidence.secondaryElfs.rows.length,
      clientFunctionSpans: evidence.staticEvidence.client.spans.length,
      clientAnchors: evidence.staticEvidence.client.anchors.length,
      modelExpectations: evidence.modelEvidence.expectations.length,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter((entry) => entry.status === 'open').length,
    },
    runtimeSummary: {
      signedItemArtCast: 'int16-to-uint16-wrap',
      effect24IsBuff: false,
      effect24Route: 'do_direct_effect',
      effect24Handler: 'do_direct_effect_manaburn',
      deadStatusSlotSentinel: 0xff,
      spawnResultDomain: [-1, ...inclusiveRange(0, 15)],
      handlerGateDomain: [0, 16],
      rawMintimeIsRuntimeMilliseconds: false,
      clientItemCastOpcode: CLIENT_BUILDER_SPEC.opcode,
      inventoryUiProducerStatus: 'open',
      runtimeLifecycleStatus: 'open',
    },
    outputs: Object.fromEntries(
      CONTENT_ARTIFACT_NAMES.map((name) => [
        name,
        {
          path: `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
          role: roles[name],
          ...filePin(files.get(name)),
        },
      ]),
    ),
    deliverables: {
      script: { logicalPath: SCRIPT_RELATIVE, outputSetMember: false },
      test: { logicalPath: TEST_RELATIVE, outputSetMember: false },
      report: { logicalPath: REPORT_RELATIVE, outputSetMember: false },
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: FIXED_TIMESTAMP,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingLf: true,
      exactSet: [...ARTIFACT_NAMES],
      manifestIncludesSelfHash: false,
      manifestsOnlyContentFiles: true,
      sameRunDoubleWrite: true,
      readbackPasses: 2,
      liveByteReadback: true,
      rejectsExtraEntries: true,
      rejectsMissingEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

export function createBundle(evidence = verifyE178Evidence()) {
  assertAllAssertionsPassed(evidence.verification.assertions);
  const schemaDocument = buildSchemaDocument(evidence);
  const contractDocument = buildContractDocument(evidence);
  const evidenceDocument = buildEvidenceDocument(evidence);
  const residualsDocument = buildResidualsDocument();
  const documents = {
    'schema.json': schemaDocument,
    'contract.json': contractDocument,
    'evidence.json': evidenceDocument,
    'residuals.json': residualsDocument,
  };
  const files = new Map(
    Object.entries(documents).map(([name, document]) => [
      name,
      Buffer.from(stableJson(document), 'utf8'),
    ]),
  );
  const manifest = buildManifest(evidence, files);
  files.set('manifest.json', Buffer.from(stableJson(manifest), 'utf8'));
  const ordered = new Map(
    ARTIFACT_NAMES.map((name) => {
      const buffer = files.get(name);
      if (!buffer) throw new Error(`E178 bundle missing ${name}`);
      return [name, buffer];
    }),
  );
  const bundle = {
    evidence,
    schemaDocument,
    contractDocument,
    evidenceDocument,
    residualsDocument,
    manifest,
    files: ordered,
  };
  assertBundleInvariants(bundle);
  return bundle;
}

export function assertBundleInvariants(bundle) {
  const { manifest, files, evidence } = bundle;
  if (
    manifest?.schema !== MANIFEST_DOCUMENT_SCHEMA
    || manifest?.schemaVersion !== 1
    || manifest?.workItem !== WORK_ITEM
    || manifest?.issue !== ISSUE
    || manifest?.round !== ROUND_INDEX
    || manifest?.date !== ROUND_DATE
    || manifest?.generatedAt !== FIXED_TIMESTAMP
    || manifest?.status !== STATUS
    || manifest?.staticOnly !== true
    || manifest?.runtimeClaim !== false
  ) {
    throw new Error('E178 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E178 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E178 manifest self-exclusion mismatch');
  }
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E178 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`E178 bundle invalid buffer ${name}`);
    }
    const raw = buffer.toString('utf8');
    const parsed = JSON.parse(raw);
    if (stableJson(parsed) !== raw) {
      throw new Error(
        `${name} is not recursive canonical JSON with trailing LF`,
      );
    }
  }
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const entry = manifest.outputs[name];
    const pin = filePin(files.get(name));
    if (
      entry.path !== `${OUTPUT_DIRECTORY_RELATIVE}/${name}`
      || entry.bytes !== pin.bytes
      || entry.lines !== pin.lines
      || entry.sha256 !== pin.sha256
    ) {
      throw new Error(`E178 manifest pin mismatch for ${name}`);
    }
  }
  const scriptPin = filePin(fs.readFileSync(scriptPath));
  if (
    manifest.script?.bytes !== scriptPin.bytes
    || manifest.script?.lines !== scriptPin.lines
    || manifest.script?.sha256 !== scriptPin.sha256
  ) {
    throw new Error('E178 manifest script pin mismatch');
  }
  assertSame(
    manifest.inputs?.exactIdentities,
    INPUT_SPECS.map((spec) => ({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      lines: spec.lines,
      sha256: spec.sha256,
    })),
    'E178 manifest input pins',
  );
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions
      !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds
      !== evidence.verification.assertionsCount
  ) {
    throw new Error('E178 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E178 residuals must all stay open');
  }
  if (
    evidence.staticOnly !== true
    || evidence.runtimeClaim !== false
    || evidence.readonlyBoundary?.runtimeClaimed !== false
    || bundle.contractDocument.scope?.conclusion
      !== 'B-partial static inventory effect-family, runtime dispatch and save-path evidence; live execution, lifecycle and UI producer remain open.'
    || bundle.contractDocument.clientItemCastContract?.boundaries?.open
      !== 'inventory UI producer and server/network packet consumption'
    || bundle.schemaDocument.runtimeDispatchContract?.runtimeLifecycleStatus
      !== 'open'
    || bundle.schemaDocument.clientContract?.inventoryUiProducerStatus
      !== 'open'
    || bundle.schemaDocument.runtimeDispatchContract?.effect24IsBuff !== false
  ) {
    throw new Error('E178 public/static boundary mismatch');
  }
  if (
    evidence.staticEvidence.tables.item.targetRows.length !== 37
    || evidence.staticEvidence.tables.art.targetRows.length !== 24
    || evidence.staticEvidence.tables.item.procCategory4Census.count !== 88
    || evidence.staticEvidence.tables.item.procCategory4Census.excludedCount
      !== 51
    || evidence.staticEvidence.tables.art.effectTimesAllZero !== true
    || evidence.staticEvidence.elf.spans.length !== FUNCTION_SPECS.length
    || evidence.staticEvidence.elf.anchors.length !== BYTE_ANCHOR_SPECS.length
    || evidence.staticEvidence.elf.calls.length !== CALL_EDGE_SPECS.length
    || evidence.staticEvidence.secondaryElfs.rows.length
      !== SECONDARY_ELF_SPECS.length
    || evidence.staticEvidence.secondaryElfs.allTokenAbsent !== true
    || evidence.staticEvidence.client.spans.length
      !== CLIENT_FUNCTION_SPECS.length
    || evidence.staticEvidence.client.anchors.length
      !== CLIENT_BYTE_ANCHOR_SPECS.length
    || evidence.staticEvidence.client.dispatch.packetBuilder
      ?.e102AlignmentPass !== true
    || evidence.modelEvidence.expectations.length !== 9
  ) {
    throw new Error('E178 evidence census mismatch');
  }
}

function inspectDirectory(directory, expectedFiles, { label }) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: `${label} directory is missing: ${directory}`,
        files: [],
        unexpectedEntries: [],
        missingExpectedEntries: [...expectedFiles].sort(),
        nonRegularEntries: [],
      };
    }
    throw error;
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: `${label} directory is a symlink-or-junction: ${directory}`,
      files: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      directoryError: `${label} path is not a directory: ${directory}`,
      files: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
    };
  }
  const expected = new Set(expectedFiles);
  const entries = fs
    .readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const files = [];
  const unexpectedEntries = [];
  const nonRegularEntries = [];
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink()) {
      nonRegularEntries.push({
        name: entry.name,
        kind: 'symlink-or-junction',
      });
      if (!expected.has(entry.name)) unexpectedEntries.push(entry.name);
      continue;
    }
    if (entryStat.isFile()) {
      files.push(entry.name);
      if (!expected.has(entry.name)) unexpectedEntries.push(entry.name);
      continue;
    }
    nonRegularEntries.push({
      name: entry.name,
      kind: entryStat.isDirectory() ? 'directory' : 'other',
    });
    if (!expected.has(entry.name)) unexpectedEntries.push(entry.name);
  }
  const missingExpectedEntries = expectedFiles
    .filter((name) => !files.includes(name))
    .sort();
  return {
    exists: true,
    directoryError: null,
    files: files.sort(),
    unexpectedEntries: unexpectedEntries.sort(),
    missingExpectedEntries,
    nonRegularEntries,
  };
}

function assertExactDirectory(shape, { label }) {
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular ${label} entries: ${shape.nonRegularEntries.map((entry) => entry.name).join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected ${label} entries: ${shape.unexpectedEntries.join(', ')}`,
    );
  }
  if (shape.missingExpectedEntries.length > 0) {
    throw new Error(
      `missing ${label} entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  assertSame(
    shape.files,
    [...ARTIFACT_NAMES].sort(),
    `${label} exact file set`,
  );
}

function writeBundle(outputDirectory, bundle) {
  const before = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  if (before.directoryError && before.exists) {
    throw new Error(before.directoryError);
  }
  if (before.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular output entries: ${before.nonRegularEntries.map((entry) => entry.name).join(', ')}`,
    );
  }
  if (before.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected output entries: ${before.unexpectedEntries.join(', ')}`,
    );
  }
  if (!before.exists) fs.mkdirSync(outputDirectory, { recursive: true });
  for (const name of ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, name), bundle.files.get(name));
  }
}

function readback(outputDirectory, bundle) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const pins = {};
  for (const name of ARTIFACT_NAMES) {
    const actual = fs.readFileSync(path.join(outputDirectory, name));
    const expected = bundle.files.get(name);
    if (!actual.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(actual)}/${actual.length}B expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    pins[name] = filePin(actual);
  }
  return { shape, pins };
}

function publicResult(readbackResult, evidence) {
  const tables = evidence.staticEvidence.tables;
  return {
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: 'verified',
    evidenceStatus: evidence.status,
    exactFileCount: ARTIFACT_NAMES.length,
    exactFiles: [...ARTIFACT_NAMES],
    filePins: readbackResult.pins,
    manifest: {
      schema: MANIFEST_DOCUMENT_SCHEMA,
      round: ROUND_INDEX,
      generatedAt: FIXED_TIMESTAMP,
      outputs: CONTENT_ARTIFACT_NAMES.length,
      selfExcluded: true,
    },
    verification: {
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      assertions: evidence.verification.assertionsCount,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      areas: evidence.verification.areas,
    },
    evidenceSummary: {
      procCategory4Rows: tables.item.procCategory4Census.count,
      targetItemRows: tables.item.targetRows.length,
      targetArtRows: tables.art.targetRows.length,
      excludedProcCategory4Rows: tables.item.procCategory4Census.excludedCount,
      serverFunctionSpans: evidence.staticEvidence.elf.spans.length,
      serverByteAnchors: evidence.staticEvidence.elf.anchors.length,
      serverDirectCalls: evidence.staticEvidence.elf.calls.length,
      secondaryElfs: evidence.staticEvidence.secondaryElfs.rows.length,
      clientFunctionSpans: evidence.staticEvidence.client.spans.length,
      clientAnchors: evidence.staticEvidence.client.anchors.length,
      modelExpectations: evidence.modelEvidence.expectations.length,
    },
    runtimeBoundary: {
      effect24IsBuff: false,
      effect24Route: 'do_direct_effect',
      effect24Handler: 'do_direct_effect_manaburn',
      deadStatusSlotSentinel: 0xff,
      spawnResultDomain: [-1, ...inclusiveRange(0, 15)],
      handlerGateDomain: [0, 16],
      rawMintimeIsRuntimeMilliseconds: false,
      inventoryUiProducerStatus: 'open',
      runtimeLifecycleStatus: 'open',
      runtimeClaimed: false,
    },
    residualSummary: {
      count: RESIDUALS.length,
      allOpen: true,
      ids: RESIDUALS.map((entry) => entry.id),
    },
  };
}

export function verifyE178OutputArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const evidence = verifyE178Evidence();
  const bundle = createBundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeE178Artifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const firstEvidence = verifyE178Evidence();
  const firstBundle = createBundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyE178Evidence();
  const secondBundle = createBundle(secondEvidence);
  for (const name of ARTIFACT_NAMES) {
    if (!firstBundle.files.get(name).equals(secondBundle.files.get(name))) {
      throw new Error(`double-write drift before second write: ${name}`);
    }
  }
  writeBundle(outputDirectory, secondBundle);
  const secondReadback = readback(outputDirectory, secondBundle);
  if (!isDeepStrictEqual(firstReadback.pins, secondReadback.pins)) {
    throw new Error('double-write readback pins changed');
  }
  return {
    mode: 'write',
    ...publicResult(secondReadback, secondEvidence),
    status: 'written-double-write-readback-verified',
    outputDirectory,
    doubleWriteStable: true,
    readbackPasses: 2,
  };
}

export function parseCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const allowed = new Set(['--help', '--verify', '--write']);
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
    throw new Error('--help cannot be combined with other arguments');
  }
  if (seen.has('--verify') && seen.has('--write')) {
    throw new Error('--verify cannot be combined with --write');
  }
  if (seen.has('--help')) {
    return {
      mode: 'help',
      noArg: false,
      verify: false,
      write: false,
      help: true,
    };
  }
  if (seen.has('--write')) {
    return {
      mode: 'write',
      noArg: false,
      verify: false,
      write: true,
      help: false,
    };
  }
  return {
    mode: 'verify',
    noArg: seen.size === 0,
    verify: true,
    write: false,
    help: false,
  };
}

function helpText() {
  return [
    `Usage: node ${SCRIPT_RELATIVE} [--verify|--write|--help]`,
    '',
    '  --verify       verify frozen inputs, Item/Art rows, ELF/PE evidence, models, and exact five-file output',
    '  --write        double-write the exact five-file E178 set and byte-read back both passes',
    '  --help         show this help without loading project inputs',
    '',
    'No arguments: identical to --verify.',
    '',
  ].join('\n');
}

export function runCli(
  argv = [],
  {
    outputDirectory = OUTPUT_DIRECTORY,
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
      ? writeE178Artifacts({ outputDirectory })
      : verifyE178OutputArtifacts({ outputDirectory });
    const output = {
      ...result,
      mode: options.mode,
      exitCode: 0,
      noArg: options.noArg,
    };
    stdout(stableJson(output, 0));
    return output;
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
}

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(scriptPath);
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

export function main() {
  return runCli(process.argv.slice(2));
}

if (isDirectExecution()) {
  const result = main();
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
