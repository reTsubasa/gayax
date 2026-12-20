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

export const WORK_ITEM = 'E170';
export const ISSUE = null;
export const ROUND_INDEX = 152;
export const ROUND_DATE = '2026-12-19';
export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const STATUS = 'B-partial';

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e170-inventory-effects-static';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e170-inventory-effects-static.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e170-inventory-effects-static.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-152-RR-11-E170-背包物品效果施放与区门消耗状态机静态闭环.md';

export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e170-inventory-effects-static',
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
  'gayax-e170-inventory-effects-static-schema-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e170-inventory-effects-static-contract-v1';
export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e170-inventory-effects-static-evidence-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e170-inventory-effects-static-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e170-inventory-effects-static-manifest-v1';

const ZONED_PATH = path.join(
  os.tmpdir(),
  'gayax-re',
  'server',
  'home',
  'game',
  'newworld',
  'zoned',
  'zoned',
);

export const INPUT_SPECS = Object.freeze([
  Object.freeze({
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    absolutePath: ZONED_PATH,
    bytes: 3_380_823,
    lines: 10_243,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  }),
  Object.freeze({
    id: 'item_frm',
    role: 'canonical-item-mysql-frm',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/Item.frm',
    bytes: 13_603,
    lines: 51,
    sha256:
      '32f5090fe33d01497642fd02f23b2f5ffcbd49813e4311f22f809f007144eb83',
  }),
  Object.freeze({
    id: 'item_myd',
    role: 'canonical-item-mysql-myd',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/Item.MYD',
    bytes: 10_373_202,
    lines: 3_812,
    sha256:
      'e9f299fc4878d3609b4f9e586e917a5f422e384377a7803ad6dcb0d5822d2a9c',
  }),
  Object.freeze({
    id: 'zonedata_frm',
    role: 'canonical-zonedata-mysql-frm',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    bytes: 9_409,
    lines: 30,
    sha256:
      '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  }),
  Object.freeze({
    id: 'zonedata_myd',
    role: 'canonical-zonedata-mysql-myd',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    bytes: 18_755,
    lines: 20,
    sha256:
      '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  }),
  Object.freeze({
    id: 'art_frm',
    role: 'canonical-art-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-combat-art/source/Art.frm',
    bytes: 16_831,
    lines: 95,
    sha256:
      '98887c74727ef9526a6cda4c12d61d8d99ffc1d13cc5c334646eccc983b663b9',
  }),
  Object.freeze({
    id: 'art_myd',
    role: 'canonical-art-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-combat-art/source/Art.MYD',
    bytes: 2_426_736,
    lines: 2_981,
    sha256:
      'a024ac84d5bb547806aba9368d9deedbcddc72ced355be71ae9dadf4052c6389',
  }),
  Object.freeze({
    id: 'legacy_mysql_helper',
    role: 'readonly-frozen-frm-myd-parser',
    logicalPath: 'gayax-web/scripts/legacy-mysql.js',
    bytes: 8_474,
    lines: 304,
    sha256:
      '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
  }),
  Object.freeze({
    id: 'e153_script',
    role: 'frozen-e153-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e153-skill-effect-resource-numeric-static.mjs',
    bytes: 166_459,
    lines: 4_206,
    sha256:
      '8e3bd0971c3782b0e85db88a27167fe2a451e51a467aa09e138ea2578fa7d333',
  }),
  Object.freeze({
    id: 'e153_contract',
    role: 'frozen-e153-skill-effect-contract',
    logicalPath:
      'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static/contract.json',
    bytes: 24_665,
    lines: 717,
    sha256:
      'e446acafe124637d82afbc1757e65654fe79375e8c78a857648fa6c735925e76',
  }),
  Object.freeze({
    id: 'e153_evidence',
    role: 'frozen-e153-skill-effect-evidence',
    logicalPath:
      'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static/evidence.json',
    bytes: 585_778,
    lines: 19_351,
    sha256:
      '28d44c1900ab2fb94cd419f68ab60ff1f6384e3d056b46e3cd3a4e7719949d87',
  }),
  Object.freeze({
    id: 'e153_residuals',
    role: 'frozen-e153-skill-effect-residuals',
    logicalPath:
      'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static/residuals.json',
    bytes: 7_443,
    lines: 167,
    sha256:
      '45e702c7e2ae5a7fbe0616562c3845b945447a46b55528ad989c54faea0cde70',
  }),
  Object.freeze({
    id: 'e153_report',
    role: 'frozen-e153-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-128-RR-11-E153-技能效果分派伤害治疗与HP-MP-SP资源静态闭环.md',
    bytes: 40_480,
    lines: 406,
    sha256:
      '891492ed6803b3b8d1f03750e7f400c0f73617a8cdc28c526520f0b0465a9cf6',
  }),
  Object.freeze({
    id: 'e164_script',
    role: 'frozen-e164-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e164-combat-growth-chain-static.mjs',
    bytes: 167_705,
    lines: 4_167,
    sha256:
      '095ee24bbc3188a25948c5142e37e4066edf1085779a13ea01e520b211fed57a',
  }),
  Object.freeze({
    id: 'e164_contract',
    role: 'frozen-e164-combat-growth-contract',
    logicalPath:
      'gayax-web/output/reverse-e164-combat-growth-chain-static/contract.json',
    bytes: 20_452,
    lines: 450,
    sha256:
      'c9144d8693b89c5abef1eb0b5bd14ac7a46b9bfe92d4262c9cce28584e6a9ba6',
  }),
  Object.freeze({
    id: 'e164_evidence',
    role: 'frozen-e164-combat-growth-evidence',
    logicalPath:
      'gayax-web/output/reverse-e164-combat-growth-chain-static/evidence.json',
    bytes: 1_896_337,
    lines: 65_216,
    sha256:
      'bfc8ac53618d935fe7c4c39e000691a87a561751b1553b512b94f3aa2aa5d5cc',
  }),
  Object.freeze({
    id: 'e164_residuals',
    role: 'frozen-e164-combat-growth-residuals',
    logicalPath:
      'gayax-web/output/reverse-e164-combat-growth-chain-static/residuals.json',
    bytes: 3_055,
    lines: 79,
    sha256:
      'd53f2701e967492ab120b6f15232243eb975ef572817ccd7ad909d4eee3d0dd0',
  }),
  Object.freeze({
    id: 'e164_report',
    role: 'frozen-e164-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-141-RR-11-E164-战斗施法伤害经验技能成长全链静态闭环.md',
    bytes: 21_143,
    lines: 225,
    sha256:
      '9230948e39dbacc808430b8fb46a251bdcec34d59acafbe5e6b1f00fd96dc5f3',
  }),
  Object.freeze({
    id: 'e161_script',
    role: 'frozen-e161-decoder-and-hash-helpers',
    logicalPath:
      'gayax-web/scripts/verify-e161-mob-rail-path-patrol-residuals.mjs',
    bytes: 176_885,
    lines: 5_085,
    sha256:
      '9d41ef692e334f98067fbd781320c4e57eca2a17c86244d7611b560cc5395b03',
  }),
]);

export const E170_ERROR_CODES = Object.freeze({
  INPUT_DRIFT: 'E170_INPUT_DRIFT',
  INVALID_MODEL_INPUT: 'E170_INVALID_MODEL_INPUT',
  OUTPUT_DIRECTORY_UNSAFE: 'E170_OUTPUT_DIRECTORY_UNSAFE',
  ART_ZONE_TYPE_INVALID: 'E170_ART_ZONE_TYPE_INVALID',
  ITEM_MISSING: 'E170_ITEM_MISSING',
  ITEM_OUTSIDE_TARGET: 'E170_ITEM_OUTSIDE_TARGET_SET',
  HITPOINT_INTERPOLATED_REQUIRED: 'E170_HITPOINT_INTERPOLATED_REQUIRED',
  DICE_ROLLS_REQUIRED: 'E170_DICE_ROLLS_REQUIRED',
  SCROLL_PACKET_CATEGORY_UNMAPPED:
    'E170_SCROLL_PACKET_CATEGORY_UNMAPPED',
  EFFECT40_BUFF23_UNCLOSED: 'E170_EFFECT40_BUFF23_UNCLOSED',
  BUNDLE_INVARIANT: 'E170_BUNDLE_INVARIANT',
});

export class E170ContractError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E170ContractError';
    this.code = code;
  }
}

const TARGET_ROW_DEFINITIONS = Object.freeze([
  Object.freeze({ itemId: 1756, artId: 10051, group: 'effect0-firework' }),
  Object.freeze({ itemId: 1757, artId: 10052, group: 'effect0-firework' }),
  Object.freeze({ itemId: 1758, artId: 10053, group: 'effect0-firework' }),
  Object.freeze({ itemId: 1759, artId: 10054, group: 'effect0-firework' }),
  Object.freeze({ itemId: 1760, artId: 10055, group: 'effect0-firework' }),
  Object.freeze({ itemId: 1761, artId: 10056, group: 'effect0-firework' }),
  Object.freeze({ itemId: 1957, artId: 10057, group: 'effect0-firework' }),
  Object.freeze({ itemId: 41048, artId: 832, group: 'elemental-heal' }),
  Object.freeze({ itemId: 41049, artId: 832, group: 'elemental-heal' }),
  Object.freeze({ itemId: 41050, artId: 4672, group: 'elemental-heal' }),
  Object.freeze({ itemId: 41051, artId: 4672, group: 'elemental-heal' }),
  Object.freeze({ itemId: 41052, artId: 1512, group: 'elemental-heal' }),
  Object.freeze({ itemId: 41053, artId: 1512, group: 'elemental-heal' }),
  Object.freeze({ itemId: 1984, artId: 10101, group: 'reset-skill' }),
  Object.freeze({ itemId: 50261, artId: 10102, group: 'reset-skill' }),
  Object.freeze({ itemId: 1740, artId: 10032, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1741, artId: 10035, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1742, artId: 10038, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1743, artId: 10022, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1744, artId: 10025, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1745, artId: 10028, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1746, artId: 10042, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1747, artId: 10045, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1748, artId: 10048, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1750, artId: 10040, group: 'effect40-buff23' }),
  Object.freeze({ itemId: 1983, artId: 10039, group: 'effect40-buff23' }),
]);

export const EFFECT0_ITEMS = Object.freeze(
  TARGET_ROW_DEFINITIONS.filter((row) => row.group === 'effect0-firework'),
);
export const ELEMENTAL_HEAL_ITEMS = Object.freeze(
  TARGET_ROW_DEFINITIONS.filter((row) => row.group === 'elemental-heal'),
);
export const RESET_SKILL_ITEMS = Object.freeze(
  TARGET_ROW_DEFINITIONS.filter((row) => row.group === 'reset-skill'),
);
export const EFFECT40_ITEMS = Object.freeze(
  TARGET_ROW_DEFINITIONS.filter((row) => row.group === 'effect40-buff23'),
);
export const TARGET_INVENTORY_ITEMS = Object.freeze(
  TARGET_ROW_DEFINITIONS.map((row) => Object.freeze({ ...row })),
);
export const TARGET_ITEM_IDS = Object.freeze(
  TARGET_INVENTORY_ITEMS.map((row) => row.itemId),
);
export const TARGET_ART_IDS = Object.freeze(
  [...new Set(TARGET_INVENTORY_ITEMS.map((row) => row.artId))].sort(
    (left, right) => left - right,
  ),
);

const TARGET_ITEM_METADATA = Object.freeze({
  1740: Object.freeze({
    nameKo: '말 소환책 [켈레스]',
    nameEn: 'Book of Horse [Kelres]',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1741: Object.freeze({
    nameKo: '말 소환책 [메게르]',
    nameEn: 'Book of Horse [Megere]',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1742: Object.freeze({
    nameKo: '말 소환책 [렌페르트]',
    nameEn: 'Book of Horse [Rennpferd]',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1743: Object.freeze({
    nameKo: '소 소환책 [옥스]',
    nameEn: 'Book of Bull [Ox]',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1744: Object.freeze({
    nameKo: '소 소환책 [비션]',
    nameEn: 'Book of Bull [Beasion]',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1745: Object.freeze({
    nameKo: '소 소환책 [바이슨]',
    nameEn: 'Book of Bull [Bison]',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1746: Object.freeze({
    nameKo: '맷돼지 소환책 [수스]',
    nameEn: 'Book of Boar [Sus]',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1747: Object.freeze({
    nameKo: '맷돼지 소환책 [카반]',
    nameEn: 'Book of Boar [Kavan]',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1748: Object.freeze({
    nameKo: '맷돼지 소환책 [하발리]',
    nameEn: 'Book of Boar [Haballi]',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1750: Object.freeze({
    nameKo: '유니콘 소환책',
    nameEn: 'Book of Unicorn',
    category: 13,
    chargeMaxCounter: 100,
    icon: 65861,
  }),
  1756: Object.freeze({
    nameKo: '감사의 보답 [불꽃]',
    nameEn: 'Recompense of Gratitude [Firework]',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65832,
  }),
  1757: Object.freeze({
    nameKo: '화해의 미덕 [불꽃]',
    nameEn: 'Virtue of Compromise [Firework]',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65832,
  }),
  1758: Object.freeze({
    nameKo: '행복한 순간 [불꽃]',
    nameEn: 'Happy Day [Firework]',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65832,
  }),
  1759: Object.freeze({
    nameKo: '이해의 마음 [불꽃]',
    nameEn: 'Mind of Interest [Firework]',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65832,
  }),
  1760: Object.freeze({
    nameKo: '추억의 날들 [불꽃]',
    nameEn: 'Day of Remembrance [Firework]',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65832,
  }),
  1761: Object.freeze({
    nameKo: '영원한 시간 [불꽃]',
    nameEn: 'Eternal Time [Firework]',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65832,
  }),
  1957: Object.freeze({
    nameKo: '새로운 시작 [불꽃]',
    nameEn: 'New Start [Firework]',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65832,
  }),
  1983: Object.freeze({
    nameKo: '전장의 함성',
    nameEn: 'War Cry of Battlefield',
    category: 13,
    chargeMaxCounter: -1,
    icon: 196982,
  }),
  1984: Object.freeze({
    nameKo: '가약스의 눈물',
    nameEn: 'Tears of Gayax',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65913,
  }),
  41048: Object.freeze({
    nameKo: '손상된 파이어 주문서',
    nameEn: 'Damaged Fire Scroll',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65858,
  }),
  41049: Object.freeze({
    nameKo: '파이어 주문서',
    nameEn: 'Fire Scroll',
    category: 13,
    chargeMaxCounter: 10,
    icon: 65858,
  }),
  41050: Object.freeze({
    nameKo: '손상된 쇼크 주문서',
    nameEn: 'Damaged Shock Scroll',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65858,
  }),
  41051: Object.freeze({
    nameKo: '쇼크 주문서',
    nameEn: 'Shock Scroll',
    category: 13,
    chargeMaxCounter: 10,
    icon: 65858,
  }),
  41052: Object.freeze({
    nameKo: '손상된 큐어 주문서',
    nameEn: 'Damaged Cure Scroll',
    category: 9,
    chargeMaxCounter: 1,
    icon: 65858,
  }),
  41053: Object.freeze({
    nameKo: '큐어 주문서',
    nameEn: 'Cure Scroll',
    category: 13,
    chargeMaxCounter: 10,
    icon: 65858,
  }),
  50261: Object.freeze({
    nameKo: '에카드의 마법잔',
    nameEn: 'Ekarde Magic Bottle',
    category: 9,
    chargeMaxCounter: 1,
    icon: 66313,
  }),
});

export const TARGET_ITEM_SPECS = Object.freeze(
  TARGET_INVENTORY_ITEMS.map((row) => {
    const metadata = TARGET_ITEM_METADATA[row.itemId];
    if (!metadata) {
      throw new Error(`missing E170 target item metadata: ${row.itemId}`);
    }
    return Object.freeze({
      itemId: row.itemId,
      artId: row.artId,
      procId: row.artId,
      group: row.group,
      state: 0xff,
      nameKo: metadata.nameKo,
      nameEn: metadata.nameEn,
      category: metadata.category,
      icon: metadata.icon,
      artId1: 0,
      artId2: 0,
      artId3: 0,
      procCategory: 4,
      chargeMaxCounter: metadata.chargeMaxCounter,
      procSkill: 0,
    });
  }),
);

function freezeArtEffects(rows) {
  return Object.freeze(
    rows.map(([effect, min, max]) =>
      Object.freeze({ effect, min, max })),
  );
}

function makeArtTarget({
  artId,
  state,
  group,
  minSkillValue = 0,
  maxSkillValue,
  hostile,
  effects,
  vsResist,
  buffId,
  castingTime,
  range,
  iconId,
  style = 1,
  startAnimation,
  chargeAnimation,
  castAnimation,
  endAnimation = 0,
  startVisual1 = 0,
  hitVisual1,
  hitSound,
  endSound = 0,
  zoneType,
}) {
  return Object.freeze({
    artId,
    state,
    group,
    minSkillValue,
    maxSkillValue,
    hostile,
    effects: freezeArtEffects(effects),
    vsResist,
    buffId,
    castingTime,
    range,
    iconId,
    style,
    animations: Object.freeze({
      start: startAnimation,
      charge: chargeAnimation,
      cast: castAnimation,
      end: endAnimation,
    }),
    visuals: Object.freeze({
      startVisual1,
      hitVisual1,
    }),
    sounds: Object.freeze({
      hit: hitSound,
      end: endSound,
    }),
    zoneType,
  });
}

const EFFECT0_ART_DEFINITIONS = Object.freeze([
  [10051, 154],
  [10052, 161],
  [10053, 154],
  [10054, 154],
  [10055, 161],
  [10056, 154],
  [10057, 161],
]);

const EFFECT40_ART_DEFINITIONS = Object.freeze([
  [10032, 111, 124, 3],
  [10035, 112, 148, 3],
  [10038, 113, 172, 3],
  [10022, 101, 124, 3],
  [10025, 101, 148, 3],
  [10028, 101, 172, 3],
  [10042, 121, 124, 1],
  [10045, 121, 148, 1],
  [10048, 121, 172, 1],
  [10040, 114, 200, 3],
  [10039, 113, 180, 3],
]);

export const TARGET_ART_SPECS = Object.freeze([
  makeArtTarget({
    artId: 832,
    state: 0xff,
    group: 'elemental-heal',
    maxSkillValue: 0,
    hostile: 1,
    effects: [
      [1, -2100, -2300],
      [0, -1700, -1900],
      [0, 124, 0],
      [0, 0, 0],
    ],
    vsResist: 1,
    buffId: 0,
    castingTime: 35,
    range: 4500,
    iconId: 262658,
    startAnimation: 194,
    chargeAnimation: 195,
    castAnimation: 196,
    startVisual1: 65,
    hitVisual1: 3,
    hitSound: 444,
    endSound: 432,
    zoneType: 1,
  }),
  makeArtTarget({
    artId: 1512,
    state: 0xfd,
    group: 'elemental-heal',
    maxSkillValue: 0,
    hostile: 2,
    effects: [
      [1, 546, 571],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
    vsResist: 2,
    buffId: 0,
    castingTime: 20,
    range: 1500,
    iconId: 262736,
    startAnimation: 113,
    chargeAnimation: 114,
    castAnimation: 115,
    hitVisual1: 9,
    hitSound: 447,
    zoneType: 1,
  }),
  makeArtTarget({
    artId: 4672,
    state: 0xff,
    group: 'elemental-heal',
    maxSkillValue: 0,
    hostile: 1,
    effects: [
      [1, -1416, -1578],
      [24, -39, -42],
      [0, -1067, -1183],
      [0, 148, 0],
    ],
    vsResist: 5,
    buffId: 0,
    castingTime: 25,
    range: 3000,
    iconId: 263184,
    startAnimation: 113,
    chargeAnimation: 114,
    castAnimation: 189,
    startVisual1: 71,
    hitVisual1: 84,
    hitSound: 460,
    zoneType: 1,
  }),
  makeArtTarget({
    artId: 10101,
    state: 0xff,
    group: 'reset-skill',
    maxSkillValue: 0,
    hostile: 2,
    effects: [
      [109, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
    vsResist: 1,
    buffId: 0,
    castingTime: 30,
    range: 0,
    iconId: 262657,
    startAnimation: 128,
    chargeAnimation: 0,
    castAnimation: 0,
    hitVisual1: 0,
    hitSound: 0,
    zoneType: 1,
  }),
  makeArtTarget({
    artId: 10102,
    state: 0xff,
    group: 'reset-skill',
    maxSkillValue: 0,
    hostile: 2,
    effects: [
      [109, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
    vsResist: 1,
    buffId: 0,
    castingTime: 30,
    range: 0,
    iconId: 262657,
    startAnimation: 0,
    chargeAnimation: 0,
    castAnimation: 0,
    hitVisual1: 0,
    hitSound: 0,
    zoneType: 1,
  }),
  ...EFFECT40_ART_DEFINITIONS.map(([artId, min, max, zoneType]) =>
    makeArtTarget({
      artId,
      state: 0xfd,
      group: 'effect40-buff23',
      maxSkillValue: 31,
      hostile: 2,
      effects: [
        [40, min, max],
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ],
      vsResist: 3,
      buffId: 23,
      castingTime: 50,
      range: 0,
      iconId: 263032,
      startAnimation: 113,
      chargeAnimation: 114,
      castAnimation: 176,
      hitVisual1: 78,
      hitSound: 0,
      zoneType,
    })),
  ...EFFECT0_ART_DEFINITIONS.map(([artId, hitVisual1]) =>
    makeArtTarget({
      artId,
      state: 0xff,
      group: 'effect0-firework',
      maxSkillValue: 31,
      hostile: 2,
      effects: [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ],
      vsResist: 3,
      buffId: 0,
      castingTime: 10,
      range: 0,
      iconId: 263032,
      startAnimation: 176,
      chargeAnimation: 0,
      castAnimation: 0,
      hitVisual1,
      hitSound: 463,
      zoneType: 3,
    })),
]);

export const ZONE_TARGET_SPEC = Object.freeze({
  totalRows: 55,
  activeState: 0xff,
  typeCounts: Object.freeze({
    0: 43,
    1: 2,
    5: 10,
  }),
  oddRowsSorted: Object.freeze([
    120,
    121,
    122,
    131,
    220,
    221,
    222,
    320,
    321,
    322,
    420,
    520,
  ]),
  typeOneIdsPhysical: Object.freeze([120, 520]),
  typeFiveIdsPhysical: Object.freeze([
    420,
    121,
    220,
    122,
    221,
    321,
    320,
    222,
    322,
    131,
  ]),
  idsHash:
    '916a0e5bd1e0a919eb87c06b3073e1b1d7efbb74cb1c53f6ab817768019691ce',
  typedHash:
    '3311b30473961a7085f6882a05016b18e045572b44a98c734324785746cad778',
});

export const TABLE_SPECS = Object.freeze({
  item: Object.freeze({
    id: 'item',
    frmInputId: 'item_frm',
    mydInputId: 'item_myd',
    idColumn: 'ItemID',
    recordLength: 882,
    columnCount: 97,
    physicalRows: 11_761,
    activeRows: 11_761,
    activeStates: Object.freeze([0xff]),
    stateCounts: Object.freeze({ 255: 11_761 }),
    uniqueIds: 11_761,
    keyOffsets: Object.freeze({
      ItemID: 1,
      category: 5,
      icon: 828,
      art_id_1: 853,
      art_id_2: 855,
      art_id_3: 857,
      item_proc_id: 868,
      proc_category: 870,
      charge_maxcounter: 871,
      proc_skill: 872,
    }),
  }),
  zoneData: Object.freeze({
    id: 'zoneData',
    frmInputId: 'zonedata_frm',
    mydInputId: 'zonedata_myd',
    idColumn: 'ZoneID',
    recordLength: 341,
    columnCount: 23,
    physicalRows: 55,
    activeRows: 55,
    activeStates: Object.freeze([0xff]),
    stateCounts: Object.freeze({ 255: 55 }),
    uniqueIds: 55,
    keyOffsets: Object.freeze({
      ZoneID: 1,
      Type: 71,
    }),
  }),
  art: Object.freeze({
    id: 'art',
    frmInputId: 'art_frm',
    mydInputId: 'art_myd',
    idColumn: 'ArtID',
    recordLength: 624,
    columnCount: 162,
    physicalRows: 3_889,
    activeRows: 3_889,
    activeStates: Object.freeze([0xfd, 0xff]),
    stateCounts: Object.freeze({ 253: 2_155, 255: 1_734 }),
    uniqueIds: 3_889,
    keyOffsets: Object.freeze({
      ArtID: 1,
      minskillvalue: 9,
      maxskillvalue: 11,
      castingtime: 13,
      range: 24,
      hostile: 28,
      effect1: 30,
      effect1_min: 34,
      effect1_max: 38,
      effect2: 44,
      effect2_min: 48,
      effect2_max: 52,
      effect3: 58,
      effect3_min: 62,
      effect3_max: 66,
      effect4: 72,
      effect4_min: 76,
      effect4_max: 80,
      vs_resist: 111,
      buff_id: 113,
      startanimation: 144,
      chargeanimation: 146,
      castanimation: 148,
      endanimation: 150,
      startvisual1: 152,
      hitvisual1: 184,
      endsound: 302,
      hitsound: 304,
      iconid: 579,
      style: 603,
      zonetype: 615,
    }),
  }),
});

export const TEXT_CENSUS_SPEC = Object.freeze({
  type: 2,
  machine: 3,
  entry: 0x0804a250,
  programHeaderCount: 6,
  sectionHeaderCount: 29,
  sectionHeaderStringIndex: 26,
  symbolCount: 3_862,
  textFunctionCount: 2_982,
  instructionCount: 301_102,
  directCallCount: 19_014,
  decodeErrorCount: 0,
  loadSegments: Object.freeze([
    Object.freeze({
      type: 1,
      offset: 0,
      virtualAddress: 0x08048000,
      fileSize: 1_172_706,
      memorySize: 1_172_706,
      flags: 5,
      alignment: 4096,
    }),
    Object.freeze({
      type: 1,
      offset: 1_175_552,
      virtualAddress: 0x08167000,
      fileSize: 78_272,
      memorySize: 398_884_032,
      flags: 6,
      alignment: 4096,
    }),
  ]),
});

export const F32_ONE_HUNDREDTH = Math.fround(0.01);
export const F32_HALF = Math.fround(0.5);
export const F32_TWO_HUNDREDTHS = Math.fround(0.02);
export const F64_TWO_POW_31 = 2_147_483_648;
export const F64_HATE_FACTOR = 0.7;
export const F64_HALF = 0.5;

export const E153_HITPOINT_CORRECTION = Object.freeze({
  functionName: 'calc_general_hitpoint',
  address: '0x080e896c',
  e153FrozenFormula: 'Math.trunc(tableValue * F32_001 * stat * F32_001)',
  correctedFormula:
    'Math.trunc(tableValue * F32_001 * interpolated * F32_001 * stat * F32_001)',
  missingInput: 'interpolated = imul32(artMax - artMin, amount - minskillvalue) + artMin',
  amountGate:
    'amount = clamp(override ? override(spawn+0xac) : spawnSkill, >= 0)',
  tableValueInput:
    'expected = trunc(f32(0.5) * (10 * amount + casterLevel + 1)); T = get_art_value_table_value(0, clamp(expected, 1, 255))',
  statInput: 'S = get_stats_bonus_table_value(0x11, caster+0x5c)',
  fixture: Object.freeze({
    tableValue: 100,
    interpolated: 500,
    stat: 40,
    legacyE153Result: 0,
    correctedResult: 1,
  }),
  disposition:
    'E153 remains frozen and is not rewritten; E170 records and corrects the omitted interpolated term.',
});

export const DATA_ANOMALIES = Object.freeze([
  Object.freeze({
    id: 'E170-A01',
    subject: 'Item 1983 charge_maxcounter=-1',
    raw: -1,
    runtimeWordHex: '0xffff',
    runtimeSigned16: -1,
    resolution:
      'Unlimited-use sentinel: non-scroll branch skips decrement when signed16 <= 0 and skips save when word == sign-extended imm8 0xff (0xffff).',
  }),
  Object.freeze({
    id: 'E170-A02',
    subject: 'Item.proc_category raw vs runtime',
    rawValue: 4,
    rawLabel: 'inventory',
    runtimeValue: 3,
    resolution:
      'read_itembase_table selects proc_category-1; target items therefore reach DoUpItemCast with runtime category 3 and require packet category 5..7.',
  }),
  Object.freeze({
    id: 'E170-A03',
    subject: 'Art.zonetype raw vs runtime',
    mapping: Object.freeze({ 1: 0, 2: 1, 3: 2 }),
    resolution:
      'read_art_table selects zonetype-1; raw 1 is unrestricted, raw 2 requires ZoneData.Type bit0=1, raw 3 requires ZoneData.Type bit0=0.',
  }),
  Object.freeze({
    id: 'E170-A04',
    subject: 'Hostile Art damage interpolation values are negative',
    examples: Object.freeze([
      Object.freeze({ artId: 832, effect1: 1, min: -2100, max: -2300 }),
      Object.freeze({ artId: 4672, effect1: 1, min: -1416, max: -1578 }),
    ]),
    resolution:
      'Canonical Art rows intentionally store negative hostile values; E170 preserves them and never normalizes signs during table extraction.',
  }),
  Object.freeze({
    id: 'E170-A05',
    subject: 'Zero-effect Art slots retain nonzero min/max payloads',
    examples: Object.freeze([
      Object.freeze({ artId: 832, slot: 2, effect: 0, min: -1700, max: -1900 }),
      Object.freeze({ artId: 832, slot: 3, effect: 0, min: 124, max: 0 }),
      Object.freeze({ artId: 4672, slot: 3, effect: 0, min: -1067, max: -1183 }),
      Object.freeze({ artId: 4672, slot: 4, effect: 0, min: 148, max: 0 }),
    ]),
    resolution:
      'Dispatch is keyed by the effect ID; min/max values in zero-effect slots are inert raw data and must not be interpreted.',
  }),
  Object.freeze({
    id: 'E170-A06',
    subject: 'DoUpItemCast byte-range branch at packet+8',
    site: '0x080a3fd7..0x080a3fe6',
    resolution:
      'The literal ja/jbe pair is tautological; E170 retains the public 0..7 packet-category contract requested for inventory use and separately requires 5..7 for every target runtime proc_category=3 item.',
  }),
  Object.freeze({
    id: 'E170-A07',
    subject: 'Item 1983 naming',
    nativeName: '전장의 함성',
    englishName: 'War Cry of Battlefield',
    resolution:
      'Item 1983 is an effect40/buff23 item with unlimited charge; it must not be described as a horse-summon book.',
  }),
]);

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E170-R01',
    grade: 'runtime-blocker',
    status: 'open',
    area: 'runtime-tables',
    question:
      'Live server MySQL loading, caller-supplied out-of-range categories, and runtime mutations are not observable from static files.',
    blocker:
      'Static evidence cannot prove live database contents or external caller state without execution.',
    staticClosure:
      'Canonical file geometry, row pins, SQL field arithmetic, and deterministic gate models are frozen.',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E170-R02',
    grade: 'runtime-blocker',
    status: 'open',
    area: 'effect0-presentation',
    question:
      'Effect0 firework client runtime presentation, Art.startanimation=176 asset resolution, character/item event dispatch, 500/1000/2100 ms stage timeline, and playback are not reproduced by the static contract.',
    blocker:
      'The seven Art rows pin startanimation=176, hitvisual1, hitsound, style, and iconid as raw IDs only; no evidence-backed mapping from animation id 176 to a client animation resource, skeletal/particle event, 500/1000/2100 ms stage schedule, or playback path is closed in this round.',
    staticClosure:
      'All seven firework Art rows and raw presentation metadata, including startanimation=176, are pinned; runtime playback remains open.',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E170-R03',
    grade: 'runtime-blocker',
    status: 'open',
    area: 'effect40-buff23',
    question:
      'Summon-horse/buff23 duration, save, reconnect, replacement, and dismount lifecycle is not fully closed.',
    blocker:
      'do_buff_effect_summonhorse reaches summon_horse and spawn_save_buff_result, but downstream lifecycle evidence is incomplete.',
    staticClosure:
      'Entry gates, slot address arithmetic, min=0 early return, call sites, and target rows are pinned; runtime use remains fail-closed.',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E170-R04',
    grade: 'runtime-blocker',
    status: 'open',
    area: 'balance-and-resistance',
    question:
      'adjust_pvx_balance, calc_general_resistance, siege multiplier, and live RNG streams are modeled only through explicit inputs.',
    blocker:
      'Balance tables and runtime combat state are not executed or captured.',
    staticClosure:
      'Invocation sites, ordering, caps, hate formula, and action/event codes are frozen.',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E170-R05',
    grade: 'runtime-blocker',
    status: 'open',
    area: 'x87-rounding',
    question:
      'Exact x87 control-word transitions for every floating conversion are not runtime-observed.',
    blocker:
      'The formulas and f32/f64 constants are fixed, but compiler scratch rounding idioms cannot be proven for all edge inputs without execution.',
    staticClosure:
      'Ordered f32 product, truncation, f64 dice denominator, nearest-even dice rounding, and selected goldens are frozen.',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E170-R06',
    grade: 'integration-boundary',
    status: 'open',
    area: 'web-product',
    question:
      'Web item-use, inventory discard/delete, and UI consumption wiring are intentionally not modified in E170.',
    blocker:
      'This round is a static contract and model closure under a read-only product boundary.',
    staticClosure:
      'Exported models and error codes are ready for a separate forward implementation round.',
    staticOnly: true,
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E170-R07',
    grade: 'integration-boundary',
    status: 'open',
    area: 'inventory-scope',
    question:
      'Inventory items outside the 26-item target set are not individually enumerated.',
    blocker:
      'The table-wide gates and macros are static, but exhaustive item-by-item audit is outside this round.',
    staticClosure:
      'The exact 26 target rows and their 23 Art rows are frozen.',
    staticOnly: true,
    runtimeClaim: false,
  }),
]);

export const READONLY_BOUNDARY = Object.freeze({
  sourceBinaryExecuted: false,
  networkUsed: false,
  sshUsed: false,
  databaseAccessed: false,
  serviceStartedOrStopped: false,
  guiUsed: false,
  productCodeModified: false,
  existingEvidenceModified: false,
  sharedIndexesModified: false,
  gitHistoryModified: false,
  issueModified: false,
  subagentsSpawned: true,
});

const FUNCTION_SPEC_ROWS = Object.freeze([
  ['read_itembase_table', '0x08050ae4', 4857, '67827c0f2499c0af06a587af1335f0d94d7233cce5df697cdfc9c905dbe3446a'],
  ['make_iteminstance', '0x0808b09c', 305, 'e53759233db9ffa22604cb5f7a649aee05921c9878a96c8dd697dee4a1db2da3'],
  ['DoUpItemCast', '0x080a3f1c', 2360, 'afc62646b5dfad4672e402d0048a15428e8c014f65f5878cd30ca8e1faef45d2'],
  ['get_slot_pointer', '0x08096608', 683, '6cbd06e6430c86fb68a1e4bfa78d55b995b82a1b465638044d54778968dcfd86'],
  ['player_item_cast_success_ended', '0x080a27ec', 462, 'c982162bd4468cb38e65266c661e21b80afc5d2a01074eee5ae163c2b7097147'],
  ['DoDeletePlayerItem', '0x080d08f8', 141, 'e9260a2773f54ee31d329b1ec722f6169a792e7f74c4bc5c0d19e53f0443e89a'],
  ['set_and_send_change_shortcutlist_item', '0x08084474', 437, '25d06d7138bcc99bb0db64821554dfb3c422923090c4be054e17e207e9dd7950'],
  ['DoChangeItemCharge', '0x080a5d14', 141, '29a3ec8b9395bfcf8efa03b4249e93b6f339386688500c1bd18874ddd36233a5'],
  ['request_save_player_item', '0x0807d4d0', 62, '2343787bafae57e361d2218c64e0b8eb714be3c1d1ea0ff86606ccb3f50db1e3'],
  ['calc_general_hitpoint', '0x080e896c', 347, '53613ef1f26c52f4deb12e2134409b2d33ff4ae2c06d7cc6ad06affa247f8da6'],
  ['dice', '0x0806506c', 117, '4b6fb116558974f58e1a9e8a469e0ec6942a2c9709c22f3a6a89307152cebd2a'],
  ['get_resist_dice', '0x080e8448', 231, '26699580f92827d6d83f749a8c4c1af4267521652493301f22e40d00aef6a03e'],
  ['calc_general_random', '0x080e8ac8', 323, 'ee343ccb0a7d5b78edf5518f3c311f10c62d6efafff8c4ef405070abc5c72a86'],
  ['calc_general_resistance', '0x080e85ac', 609, '6fd8cfff3ee7289c3683d33c26ff338c6b0d78c590c3c55b41b4953b0d3c07ff'],
  ['adjust_pvx_balance', '0x080c1de0', 279, 'e9ec29584142ab5143fc9dd5b0a9d8a9ae54dacb4999896edc7e6c6e12c5fcdd'],
  ['do_direct_effect_healdmg', '0x080e9220', 1207, '76bf59794d4e4fa657f8f13571d8e4c0421e69586a6dc1be895008bc5b964e5f'],
  ['do_direct_effect_manaburn', '0x080e96d8', 401, '079cc024fdbf2fb3612e8e40edd0470653b624048bc28f5d1cafc36a0c079683'],
  ['do_direct_effect_resetskill', '0x080ecb30', 158, '89d462d8b0f70e9ae12c289f9cf4d14924c6d6ae1bce7b6b81c623b78d2fe9a8'],
  ['reset_skill', '0x080ff364', 309, '8d03b8b86fa959fa87dcb926f69e693de3bfedef87c2118e000467fa0eb3fe6a'],
  ['do_buff_effect_summonhorse', '0x081099ac', 348, '2646a1ed66f73d056638d1aac004c9b046ecbd9c4f725fd7386e6aab059bf4d7'],
  ['summon_horse', '0x080ffb80', 501, '2b6564c56bb855bbb0fb9a379e6d747602154487ba48682b88034c0e99e22bcf'],
  ['spawn_save_buff_result', '0x08103738', 458, '705e28d0b60041f27fa9a56d3058a16185f636d3d29383bbff6047fe6762e68c'],
  ['read_art_table', '0x0805a4fc', 4702, 'eb19b1881e89e604e0666beadf2008a62187b24fed114d02404e7cf728b0f367'],
  ['get_standard_hate_value', '0x08094034', 75, 'd98262e0f3d2983a10a06169347c847690ce144de952997b6c447f4b23180348'],
  ['get_adjust_dmg_by_siege_attack', '0x080c292c', 154, 'a7aa04a4d14a326199ebcc6848c8e8c33d45a4953d46f9882d3eec4de3226612'],
  ['is_indestructible_object_spawn', '0x080fa1b0', 107, '10b217a9543533aeccca6690a4b91568d676592072e31033049dd0abf6884fe5'],
  ['spawn_set_dirty_status', '0x080b4660', 201, '7ec00c3734cc2abc19b72344eaf2c10ad2bebcd955b036037a58ada68e2e3a2f'],
]);

export const FUNCTION_SPECS = Object.freeze(
  FUNCTION_SPEC_ROWS.map(([name, addressHex, spanSize, spanSha256]) =>
    Object.freeze({ name, addressHex, spanSize, spanSha256 })),
);

export const CONSTANT_SPECS = Object.freeze([
  Object.freeze({
    id: 'f32_half_hitpoint',
    addressHex: '0x08156d44',
    kind: 'f32',
    rawHex: '0000003f',
    value: F32_HALF,
  }),
  Object.freeze({
    id: 'f32_one_hundredth_hitpoint',
    addressHex: '0x08156d48',
    kind: 'f32',
    rawHex: '0ad7233c',
    value: F32_ONE_HUNDREDTH,
  }),
  Object.freeze({
    id: 'f32_one_hundredth_random',
    addressHex: '0x08156d4c',
    kind: 'f32',
    rawHex: '0ad7233c',
    value: F32_ONE_HUNDREDTH,
  }),
  Object.freeze({
    id: 'f32_two_hundredths_random',
    addressHex: '0x08156d50',
    kind: 'f32',
    rawHex: '0ad7a33c',
    value: F32_TWO_HUNDREDTHS,
  }),
  Object.freeze({
    id: 'f32_one_hundredth_healdmg',
    addressHex: '0x08156ed0',
    kind: 'f32',
    rawHex: '0ad7233c',
    value: F32_ONE_HUNDREDTH,
  }),
  Object.freeze({
    id: 'f64_hate_factor',
    addressHex: '0x08156ed8',
    kind: 'f64',
    rawHex: '666666666666e63f',
    value: F64_HATE_FACTOR,
  }),
  Object.freeze({
    id: 'f64_half_hate',
    addressHex: '0x08156fd0',
    kind: 'f64',
    rawHex: '000000000000e03f',
    value: F64_HALF,
  }),
  Object.freeze({
    id: 'f64_dice_denominator',
    addressHex: '0x081462d8',
    kind: 'f64',
    rawHex: '000000000000e041',
    value: F64_TWO_POW_31,
  }),
  Object.freeze({
    id: 'resist_dice_jump_table',
    addressHex: '0x08156ca0',
    kind: 'u32[7]',
    rawHex:
      '70840e088c840e08a8840e08c0840e08d8840e08f0840e0808850e08',
    value: Object.freeze([
      '0x080e8470',
      '0x080e848c',
      '0x080e84a8',
      '0x080e84c0',
      '0x080e84d8',
      '0x080e84f0',
      '0x080e8508',
    ]),
  }),
]);

export const STRING_SPECS = Object.freeze([
  Object.freeze({
    id: 'read_itembase_sql',
    addressHex: '0x081413a0',
    bytes: 977,
    sha256:
      '7bcd855273a2eabe2da38a8ee0028840b47e14dd6dda4809fbf94ffab0c6eca0',
    requiredTokens: Object.freeze([
      'item_proc_id',
      'proc_category-1',
      'charge_maxcounter',
      'proc_skill',
    ]),
  }),
  Object.freeze({
    id: 'read_art_sql',
    addressHex: '0x08143cc0',
    bytes: 1273,
    sha256:
      'c28ae11c1684bf8e369eacef548c1038702b5a6d3856f3201ff368dac012efdc',
    requiredTokens: Object.freeze([
      'effect1',
      'effect4_max',
      'buff_id',
      'scribe_type-1',
      'zonetype-1',
    ]),
  }),
]);

export const SECTION_SPECS = Object.freeze([
  [
    'text',
    '.text',
    1,
    0x0804a250,
    8_784,
    1_004_384,
    '37b1797a06fb8c1fb2583896cbb94b30ad6b8efe806d1dd0d3130111e38b2e2f',
  ],
  [
    'rodata',
    '.rodata',
    1,
    0x0813f5e0,
    1_013_216,
    159_490,
    'b8f1acfe535d605288380728e2659b4a8d6f2af6f8fd902b2f855a0db03c1ca7',
  ],
  [
    'data',
    '.data',
    1,
    0x08167000,
    1_175_552,
    77_472,
    '76137eb6ffe1dd7b13c6788040d32239533cfbf4eeecbde71139010e674f80cd',
  ],
  [
    'bss',
    '.bss',
    8,
    0x0817a1c0,
    1_253_824,
    398_805_760,
    null,
  ],
  [
    'symtab',
    '.symtab',
    2,
    0,
    3_247_312,
    61_792,
    '069571b229df377700c34335316db2f0cf966cd39041be04a120c5d79600f66c',
  ],
  [
    'strtab',
    '.strtab',
    3,
    0,
    3_309_104,
    71_719,
    'd4834d9f393994565710adbd71d179bd62a9825a17e6e6bf192f7ee006119891',
  ],
].map(([id, name, type, address, offset, size, expectedSha256]) =>
  Object.freeze({ id, name, type, address, offset, size, expectedSha256 })));

export const BYTE_ANCHOR_SPECS = Object.freeze([
  Object.freeze({ id: 'hitpoint-interpolate-imul', addressHex: '0x080e8a72', bytes: '0fafc7' }),
  Object.freeze({ id: 'hitpoint-half', addressHex: '0x080e89d8', bytes: 'd905446d1508' }),
  Object.freeze({ id: 'hitpoint-factor-1', addressHex: '0x080e8a84', bytes: 'd905486d1508' }),
  Object.freeze({ id: 'hitpoint-factor-2', addressHex: '0x080e8a91', bytes: 'd905486d1508' }),
  Object.freeze({ id: 'hitpoint-factor-3', addressHex: '0x080e8a9e', bytes: 'd905486d1508' }),
  Object.freeze({ id: 'dice-denominator', addressHex: '0x080650af', bytes: 'dd05d8621408' }),
  Object.freeze({ id: 'dice-add-one', addressHex: '0x080650b9', bytes: 'dec1' }),
  Object.freeze({ id: 'dice-accumulate', addressHex: '0x080650d7', bytes: '0110' }),
  Object.freeze({ id: 'item-charge-store', addressHex: '0x08051a84', bytes: '66898c10aa000000' }),
  Object.freeze({ id: 'item-proc-category-store', addressHex: '0x08051a4b', bytes: '66898c10a8000000' }),
  Object.freeze({ id: 'instance-itemid-copy', addressHex: '0x0808b174', bytes: '8b00' }),
  Object.freeze({ id: 'instance-charge-copy', addressHex: '0x0808b188', bytes: '668b80aa000000' }),
  Object.freeze({ id: 'instance-charge-word-copy', addressHex: '0x0808b18f', bytes: '6689420c' }),
  Object.freeze({ id: 'instance-stack-initial-one', addressHex: '0x0808b17c', bytes: '66c740180100' }),
  Object.freeze({ id: 'success-scroll-category-compare', addressHex: '0x080a2882', bytes: '80782609' }),
  Object.freeze({ id: 'success-scroll-stack-compare', addressHex: '0x080a28bc', bytes: '6683781801' }),
  Object.freeze({ id: 'success-scroll-clear-record', addressHex: '0x080a28f3', bytes: '66c7000000' }),
  Object.freeze({ id: 'success-scroll-stack-dec', addressHex: '0x080a2903', bytes: '66ff4818' }),
  Object.freeze({ id: 'success-charge-positive', addressHex: '0x080a295b', bytes: '6683780c00' }),
  Object.freeze({ id: 'success-charge-jle', addressHex: '0x080a2960', bytes: '7e39' }),
  Object.freeze({ id: 'success-unlimited-save-skip-cmp', addressHex: '0x080a299e', bytes: '6683780cff' }),
  Object.freeze({ id: 'success-unlimited-save-skip-jump', addressHex: '0x080a29a3', bytes: '740e' }),
  Object.freeze({ id: 'up-mode-four-reject', addressHex: '0x080a3f7f', bytes: '83b88401000004' }),
  Object.freeze({ id: 'up-mode-five-reject', addressHex: '0x080a3f8f', bytes: '83b88401000005' }),
  Object.freeze({ id: 'up-mode-six-reject', addressHex: '0x080a3f9f', bytes: '83b88401000006' }),
  Object.freeze({ id: 'up-flag-bit1', addressHex: '0x080a3fb5', bytes: '83e001' }),
  Object.freeze({ id: 'up-flag-bit4', addressHex: '0x080a3fc9', bytes: '83e004' }),
  Object.freeze({ id: 'up-runtime-proc2', addressHex: '0x080a40f3', bytes: '6683b8a800000002' }),
  Object.freeze({ id: 'up-runtime-proc2-packet5', addressHex: '0x080a40fd', bytes: '66837df005' }),
  Object.freeze({ id: 'up-runtime-proc3', addressHex: '0x080a410f', bytes: '6683b8a800000003' }),
  Object.freeze({ id: 'up-runtime-proc3-max7', addressHex: '0x080a4120', bytes: '837dc807' }),
  Object.freeze({ id: 'up-runtime-proc3-min5', addressHex: '0x080a412a', bytes: '837dc805' }),
  Object.freeze({ id: 'up-art-style-five-reject', addressHex: '0x080a415b', bytes: '83b86c01000005' }),
  Object.freeze({ id: 'up-zonetype-runtime1', addressHex: '0x080a4207', bytes: '83b88401000001' }),
  Object.freeze({ id: 'up-zonetype-global1', addressHex: '0x080a4210', bytes: 'a174d63f08' }),
  Object.freeze({ id: 'up-zonetype-bit1-a', addressHex: '0x080a4215', bytes: '83e001' }),
  Object.freeze({ id: 'up-badart-17-a', addressHex: '0x080a421e', bytes: '6a17' }),
  Object.freeze({ id: 'up-zonetype-runtime2', addressHex: '0x080a423b', bytes: '83b88401000002' }),
  Object.freeze({ id: 'up-zonetype-global2', addressHex: '0x080a4244', bytes: 'a174d63f08' }),
  Object.freeze({ id: 'up-zonetype-bit1-b', addressHex: '0x080a4249', bytes: '83e001' }),
  Object.freeze({ id: 'up-badart-17-b', addressHex: '0x080a4252', bytes: '6a17' }),
  Object.freeze({ id: 'healdmg-art-hostile-a', addressHex: '0x080e932e', bytes: '83782401' }),
  Object.freeze({ id: 'healdmg-art-hostile-b', addressHex: '0x080e9383', bytes: '83782401' }),
  Object.freeze({ id: 'healdmg-event-outflag', addressHex: '0x080e9460', bytes: 'c745e010000000' }),
  Object.freeze({ id: 'healdmg-event-default', addressHex: '0x080e946c', bytes: 'c745e007000000' }),
  Object.freeze({ id: 'healdmg-action-positive', addressHex: '0x080e94a0', bytes: '66c7459e1400' }),
  Object.freeze({ id: 'healdmg-action-nonpositive', addressHex: '0x080e94a8', bytes: '66c7459e1300' }),
  Object.freeze({ id: 'healdmg-hate-factor', addressHex: '0x080e953b', bytes: 'dd05d86e1508' }),
  Object.freeze({ id: 'healdmg-hostile-memory', addressHex: '0x080e9571', bytes: '83782401' }),
  Object.freeze({ id: 'healdmg-kind-npc-a', addressHex: '0x080e9583', bytes: '6683f804' }),
  Object.freeze({ id: 'healdmg-kind-npc-b', addressHex: '0x080e9595', bytes: '6683f818' }),
  Object.freeze({ id: 'healdmg-kind-player-a', addressHex: '0x080e95cd', bytes: '6683f802' }),
  Object.freeze({ id: 'healdmg-kind-player-b', addressHex: '0x080e95df', bytes: '6683f816' }),
  Object.freeze({ id: 'healdmg-friendly-memory', addressHex: '0x080e9603', bytes: '83782402' }),
  Object.freeze({ id: 'healdmg-dirty-bit', addressHex: '0x080e962f', bytes: '83e001' }),
  Object.freeze({ id: 'healdmg-dirty-clear', addressHex: '0x080e9642', bytes: '83e2fe' }),
  Object.freeze({ id: 'healdmg-interrupt-lock', addressHex: '0x080e965c', bytes: '83b8fc0b000000' }),
  Object.freeze({ id: 'healdmg-killed-check', addressHex: '0x080e96ae', bytes: '837df001' }),
  Object.freeze({ id: 'reset-skill-points-source', addressHex: '0x080ff37e', bytes: '668b80cc040000' }),
  Object.freeze({ id: 'reset-skill-points-target', addressHex: '0x080ff385', bytes: '668982ce040000' }),
  Object.freeze({ id: 'reset-skill-memset-a0', addressHex: '0x080ff38f', bytes: '68a0000000' }),
  Object.freeze({ id: 'reset-skill-loop-limit', addressHex: '0x080ff3cc', bytes: '837df84f' }),
  Object.freeze({ id: 'effect40-index-low', addressHex: '0x08109a0c', bytes: '837d1800' }),
  Object.freeze({ id: 'effect40-index-high', addressHex: '0x08109a12', bytes: '837d1803' }),
  Object.freeze({ id: 'effect40-extra-high', addressHex: '0x08109a3a', bytes: '837d1c10' }),
  Object.freeze({ id: 'effect40-min-zero', addressHex: '0x08109a78', bytes: '837dfc00' }),
]);

export const CALL_EDGE_SPECS = Object.freeze([
  ['calc_general_hitpoint', '0x080e89fe', 'get_art_value_table_value'],
  ['calc_general_hitpoint', '0x080e8a14', 'get_stats_bonus_table_value'],
  ['get_resist_dice', '0x080e8477', 'dice'],
  ['get_resist_dice', '0x080e8493', 'dice'],
  ['get_resist_dice', '0x080e84af', 'dice'],
  ['get_resist_dice', '0x080e84c7', 'dice'],
  ['get_resist_dice', '0x080e84df', 'dice'],
  ['get_resist_dice', '0x080e84f7', 'dice'],
  ['get_resist_dice', '0x080e850f', 'dice'],
  ['DoUpItemCast', '0x080a403d', 'is_valid_slotno'],
  ['DoUpItemCast', '0x080a4060', 'get_items_idx'],
  ['DoUpItemCast', '0x080a4081', 'get_itemins_by_items_idx'],
  ['DoUpItemCast', '0x080a4142', 'find_art_table'],
  ['DoUpItemCast', '0x080a4608', 'spawn_cast_instance_art'],
  ['DoUpItemCast', '0x080a462c', 'spawn_mana_update'],
  ['DoUpItemCast', '0x080a4648', 'spawn_stamina_update'],
  ['DoUpItemCast', '0x080a4678', 'player_item_cast_success_ended'],
  ['DoUpItemCast', '0x080a4716', 'make_cast'],
  ['DoUpItemCast', '0x080a472d', 'add_cast'],
  ['DoUpItemCast', '0x080a475b', 'spawn_cast_msg'],
  ['player_item_cast_success_ended', '0x080a2831', 'get_slot_pointer'],
  ['player_item_cast_success_ended', '0x080a2923', 'DoDeletePlayerItem'],
  ['player_item_cast_success_ended', '0x080a294b', 'set_and_send_change_shortcutlist_item'],
  ['player_item_cast_success_ended', '0x080a2993', 'DoChangeItemCharge'],
  ['player_item_cast_success_ended', '0x080a29ab', 'request_save_player_item'],
  ['do_direct_effect_healdmg', '0x080e9302', 'is_indestructible_object_spawn'],
  ['do_direct_effect_healdmg', '0x080e9320', 'calc_general_hitpoint'],
  ['do_direct_effect_healdmg', '0x080e933f', 'adjust_pvx_balance'],
  ['do_direct_effect_healdmg', '0x080e93ab', 'calc_general_resistance'],
  ['do_direct_effect_healdmg', '0x080e9433', 'get_adjust_dmg_by_siege_attack'],
  ['do_direct_effect_healdmg', '0x080e9519', 'send_battle_action_body'],
  ['do_direct_effect_healdmg', '0x080e952d', 'general_hp_damage'],
  ['do_direct_effect_healdmg', '0x080e95ac', 'npc_memory_spawn_hostile_action'],
  ['do_direct_effect_healdmg', '0x080e95f3', 'player_memory_spawn_hostile_action'],
  ['do_direct_effect_healdmg', '0x080e9615', 'npc_memory_spawn_friendly_action'],
  ['do_direct_effect_healdmg', '0x080e9651', 'spawn_set_dirty_status'],
  ['do_direct_effect_healdmg', '0x080e966b', 'is_spawn_casting'],
  ['do_direct_effect_healdmg', '0x080e968f', 'get_spawn_skill'],
  ['do_direct_effect_healdmg', '0x080e96a6', 'spawn_battle_cast'],
  ['do_direct_effect_healdmg', '0x080e96bf', 'spawn_killed_spawn'],
  ['do_direct_effect_healdmg', '0x080e96cd', 'spawn_kill_event'],
  ['do_direct_effect_manaburn', '0x080e979e', 'calc_general_random'],
  ['do_direct_effect_manaburn', '0x080e97b4', 'spawn_mana_update'],
  ['do_direct_effect_manaburn', '0x080e97c2', 'get_standard_hate_value'],
  ['do_direct_effect_manaburn', '0x080e984b', 'npc_memory_spawn_hostile_action'],
  ['do_direct_effect_resetskill', '0x080ecba6', 'find_session_spawnpointer'],
  ['do_direct_effect_resetskill', '0x080ecbc4', 'reset_skill'],
  ['reset_skill', '0x080ff3ad', 'adjust_player_characteristic'],
  ['reset_skill', '0x080ff3bb', 'set_default_skill'],
  ['reset_skill', '0x080ff3dd', 'player_skillup_result'],
  ['reset_skill', '0x080ff3f2', 'adjust_player_spellbook'],
  ['reset_skill', '0x080ff400', 'request_save_player_basic'],
  ['reset_skill', '0x080ff40e', 'request_save_player_skill'],
  ['reset_skill', '0x080ff41c', 'request_save_player_spellbook'],
  ['reset_skill', '0x080ff42a', 'request_save_player_shortcut'],
  ['reset_skill', '0x080ff438', 'request_save_player_item'],
  ['reset_skill', '0x080ff446', 'save_player'],
  ['reset_skill', '0x080ff457', 'send_player_profile'],
  ['reset_skill', '0x080ff468', 'send_player_spellbook'],
  ['reset_skill', '0x080ff479', 'send_player_shortcut97'],
  ['reset_skill', '0x080ff48a', 'send_player_item'],
  ['do_buff_effect_summonhorse', '0x08109aa6', 'summon_horse'],
  ['do_buff_effect_summonhorse', '0x08109afa', 'spawn_save_buff_result'],
].map(([caller, siteHex, targetName]) =>
  Object.freeze({ caller, siteHex, targetName })));

function fail(code, message) {
  throw new E170ContractError(code, message);
}

function requireInteger(value, label) {
  if (!Number.isInteger(value)) {
    fail(
      E170_ERROR_CODES.INVALID_MODEL_INPUT,
      `${label} must be an integer`,
    );
  }
  return value;
}

function requireInt32(value, label) {
  const integer = requireInteger(value, label);
  if (integer < -2_147_483_648 || integer > 2_147_483_647) {
    fail(
      E170_ERROR_CODES.INVALID_MODEL_INPUT,
      `${label} must fit signed int32`,
    );
  }
  return integer;
}

function requireFinite(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fail(
      E170_ERROR_CODES.INVALID_MODEL_INPUT,
      `${label} must be finite`,
    );
  }
  return value;
}

function requireBoolean(value, label) {
  if (typeof value !== 'boolean') {
    fail(
      E170_ERROR_CODES.INVALID_MODEL_INPUT,
      `${label} must be boolean`,
    );
  }
  return value;
}

function toUint16(value) {
  return Number(value) & 0xffff;
}

function toInt16(value) {
  const word = toUint16(value);
  return word >= 0x8000 ? word - 0x10000 : word;
}

function toUint8(value) {
  return Number(value) & 0xff;
}

export function roundToNearestEven(value) {
  const finite = requireFinite(value, 'value');
  const floor = Math.floor(finite);
  const fraction = finite - floor;
  if (fraction < 0.5) return floor;
  if (fraction > 0.5) return floor + 1;
  return Math.abs(floor) % 2 === 0 ? floor : floor + 1;
}

export function modelGeneralHitpoint({
  tableValue,
  interpolated,
  stat,
  amount,
  minSkillValue,
  min,
  max,
} = {}) {
  let resolvedInterpolated = interpolated;
  if (resolvedInterpolated === undefined || resolvedInterpolated === null) {
    if (
      amount !== undefined
      && minSkillValue !== undefined
      && min !== undefined
      && max !== undefined
    ) {
      const amountInt = Math.max(0, requireInt32(amount, 'amount'));
      const artLevel = requireInteger(minSkillValue, 'minSkillValue');
      const minimum = requireInt32(min, 'min');
      const maximum = requireInt32(max, 'max');
      resolvedInterpolated = (
        Math.imul(maximum - minimum, amountInt - artLevel) + minimum
      ) | 0;
    } else {
      fail(
        E170_ERROR_CODES.HITPOINT_INTERPOLATED_REQUIRED,
        'interpolated is required by calc_general_hitpoint',
      );
    }
  }
  const table = requireInt32(tableValue, 'tableValue');
  const interpolatedValue = requireInt32(
    resolvedInterpolated,
    'interpolated',
  );
  const bonus = requireInt32(stat, 'stat');
  return Math.trunc(
    table
    * F32_ONE_HUNDREDTH
    * interpolatedValue
    * F32_ONE_HUNDREDTH
    * bonus
    * F32_ONE_HUNDREDTH,
  );
}

export function modelGeneralRandom({
  interpolated,
  stat,
  resistDice,
  victimMultiplier,
}) {
  const product32 = Math.imul(
    requireInt32(interpolated, 'interpolated'),
    requireInt32(stat, 'stat'),
  );
  const temp = Math.trunc(
    product32
    * F32_ONE_HUNDREDTH
    * requireInteger(resistDice, 'resistDice')
    * F32_TWO_HUNDREDTHS,
  );
  return Math.trunc(
    temp * Math.fround(requireFinite(victimMultiplier, 'victimMultiplier')),
  );
}

export function modelResistDiceFormula(rawVsResist) {
  const raw = requireInteger(rawVsResist, 'rawVsResist');
  const table = {
    1: ['fire', 17, 5],
    2: ['water', 25, 3],
    3: ['wind', 14, 6],
    4: ['earth', 20, 4],
    5: ['spirit', 33, 2],
    6: ['physical', 25, 3],
    7: ['irresistible', 33, 2],
  };
  const entry = table[raw];
  if (!entry) {
    return {
      rawVsResist: raw,
      mapped: false,
      element: null,
      dice: { count: 0, sides: 0 },
      formula: '0',
      defaultZero: true,
    };
  }
  const [element, count, sides] = entry;
  return {
    rawVsResist: raw,
    mapped: true,
    element,
    dice: { count, sides },
    formula: `dice(${count}, ${sides})`,
    defaultZero: false,
  };
}

export function modelDiceRoll({
  n,
  sides,
  rolls,
  roll,
} = {}) {
  const count = requireInteger(n, 'n');
  const sideCount = requireInteger(sides, 'sides');
  if (count <= 0 || sideCount <= 0) return 0;
  if (rolls !== undefined && roll !== undefined) {
    fail(
      E170_ERROR_CODES.INVALID_MODEL_INPUT,
      'provide either rolls or roll, not both',
    );
  }
  if (rolls === undefined && roll === undefined) {
    fail(
      E170_ERROR_CODES.DICE_ROLLS_REQUIRED,
      'dice requires deterministic rolls or roll callback',
    );
  }
  if (rolls !== undefined && !Array.isArray(rolls)) {
    fail(E170_ERROR_CODES.INVALID_MODEL_INPUT, 'rolls must be an array');
  }
  if (roll !== undefined && typeof roll !== 'function') {
    fail(E170_ERROR_CODES.INVALID_MODEL_INPUT, 'roll must be a function');
  }
  let total = 0;
  for (let index = 0; index < count; index += 1) {
    const rawValue = roll ? roll(index) : rolls[index];
    const raw = requireInteger(rawValue, `roll[${index}]`);
    if (raw < 0 || raw > 0x7fffffff) {
      fail(
        E170_ERROR_CODES.INVALID_MODEL_INPUT,
        `roll[${index}] must be in 0..2147483647`,
      );
    }
    const term = roundToNearestEven(
      ((raw * sideCount) / F64_TWO_POW_31) + 1,
    );
    total += term;
  }
  return total;
}

export function modelResistDiceRoll(rawVsResist, rollOptions = {}) {
  const formula = modelResistDiceFormula(rawVsResist);
  if (!formula.mapped) return 0;
  return modelDiceRoll({
    n: formula.dice.count,
    sides: formula.dice.sides,
    ...rollOptions,
  });
}

export function modelPacketCategoryGate(packetCategory) {
  const category = requireInteger(packetCategory, 'packetCategory');
  return {
    packetCategory: category,
    minimum: 0,
    maximum: 7,
    allowed: category >= 0 && category <= 7,
  };
}

export function modelItemProcCategoryGate({
  itemProcCategoryRaw,
  packetCategory,
}) {
  const raw = requireInteger(itemProcCategoryRaw, 'itemProcCategoryRaw');
  const packetGate = modelPacketCategoryGate(packetCategory);
  const runtime = raw - 1;
  let runtimeGate = true;
  let rule = 'none';
  if (runtime === 2) {
    runtimeGate = packetGate.packetCategory === 5;
    rule = 'runtime-2-requires-packet-5';
  } else if (runtime === 3) {
    runtimeGate = (
      packetGate.packetCategory >= 5 && packetGate.packetCategory <= 7
    );
    rule = 'runtime-3-requires-packet-5..7';
  }
  return {
    raw: raw,
    runtime: runtime,
    packetCategory: packetGate.packetCategory,
    packetGatePassed: packetGate.allowed,
    runtimeGatePassed: runtimeGate,
    allowed: packetGate.allowed && runtimeGate,
    rule: rule,
  };
}

export function artZoneTypeFromDatabase(rawZonetype) {
  const raw = requireInteger(rawZonetype, 'rawZonetype');
  if (![1, 2, 3].includes(raw)) {
    fail(
      E170_ERROR_CODES.ART_ZONE_TYPE_INVALID,
      `raw Art.zonetype must be 1, 2, or 3 (got ${raw})`,
    );
  }
  return raw - 1;
}

export function modelArtZoneGate({
  artZonetypeRaw,
  zoneType,
}) {
  const raw = requireInteger(artZonetypeRaw, 'artZonetypeRaw');
  const runtime = artZoneTypeFromDatabase(raw);
  const zone = requireInteger(zoneType, 'zoneType');
  const indoorOrOddBit = zone & 1;
  let allowed = true;
  let rule = 'all-zones';
  if (runtime === 1) {
    allowed = indoorOrOddBit !== 0;
    rule = 'indoor-runtime-1-requires-odd-zone-type';
  } else if (runtime === 2) {
    allowed = indoorOrOddBit === 0;
    rule = 'outdoor-runtime-2-requires-even-zone-type';
  }
  return {
    rawZonetype: raw,
    runtimeZonetype: runtime,
    zoneType: zone,
    zoneTypeBit0: indoorOrOddBit,
    allowed: allowed,
    badArt: allowed ? null : 0x17,
    rule: rule,
  };
}

export function modelItemConsumption({
  playerPresent = true,
  slotPresent = true,
  itemIdPresent = true,
  itemCategory,
  chargeRaw,
  stackCount = 1,
  packetCategory,
  slot = 0,
  shortcutIdentity = 0,
  hasSession = true,
} = {}) {
  const player = requireBoolean(playerPresent, 'playerPresent');
  const slotExists = requireBoolean(slotPresent, 'slotPresent');
  const itemExists = requireBoolean(itemIdPresent, 'itemIdPresent');
  const category = requireInteger(itemCategory, 'itemCategory');
  const chargeWordBefore = toUint16(
    requireInteger(chargeRaw, 'chargeRaw'),
  );
  const chargeSignedBefore = toInt16(chargeWordBefore);
  const stackBefore = toUint16(
    requireInteger(stackCount, 'stackCount'),
  );
  const packet = requireInteger(packetCategory, 'packetCategory');
  const slotNumber = toUint8(requireInteger(slot, 'slot'));
  const shortcut = toUint16(
    requireInteger(shortcutIdentity, 'shortcutIdentity'),
  );
  const session = requireBoolean(hasSession, 'hasSession');
  if (!player || !slotExists || !itemExists) {
    return {
      returnValue: 0,
      handled: false,
      path: null,
      chargeBeforeWord: chargeWordBefore,
      chargeBeforeSigned: chargeSignedBefore,
      chargeAfterWord: chargeWordBefore,
      chargeAfterSigned: chargeSignedBefore,
      stackBefore: stackBefore,
      stackAfter: stackBefore,
      recordCleared: false,
      shortcutIdentityBefore: shortcut,
      shortcutIdentityAfter: shortcut,
      notificationCategory: null,
      slotAfter: slotNumber,
      slotForNotification: null,
      saved: false,
      saveRequested: false,
      notifications: [],
      effects: [],
    };
  }

  let path;
  let notificationCategory = null;
  let slotForNotification = null;
  let recordCleared = false;
  let stackAfter = stackBefore;
  let chargeWordAfter = chargeWordBefore;
  let chargeChanged = false;
  const notifications = [];

  if (category === 9) {
    path = 'scroll';
    const mapping = { 5: 3, 6: 4, 7: 5 };
    if (!Object.hasOwn(mapping, packet)) {
      fail(
        E170_ERROR_CODES.SCROLL_PACKET_CATEGORY_UNMAPPED,
        `scroll packet category ${packet} is outside 5..7`,
      );
    }
    notificationCategory = mapping[packet];
    slotForNotification = packet === 6 ? toUint8(slotNumber + 1) : slotNumber;
    if (stackBefore === 1) {
      recordCleared = true;
      stackAfter = 0;
    } else {
      stackAfter = toUint16(stackBefore - 1);
    }
    if (session) {
      notifications.push({
        call: 'DoDeletePlayerItem',
        args: ['session', 'itemDescriptor'],
      });
      if (shortcut !== 0) {
        notifications.push({
          call: 'set_and_send_change_shortcutlist_item',
          args: ['spawn', shortcut - 1, 0, 0, 0, 0, 0xfffe],
        });
      }
    }
  } else {
    path = 'non-scroll';
    if (chargeSignedBefore > 0) {
      chargeWordAfter = toUint16(chargeWordBefore - 1);
      chargeChanged = true;
      if (session) {
        notifications.push({
          call: 'DoChangeItemCharge',
          args: ['session', {
            packetCategory: packet,
            slot: slotNumber,
            charge: chargeWordAfter,
          }],
        });
      }
    }
  }

  const chargeSignedAfter = toInt16(chargeWordAfter);
  const saveRequested = chargeSignedAfter !== -1;
  if (saveRequested) {
    notifications.push({
      call: 'request_save_player_item',
      args: ['player'],
    });
  }

  return {
    returnValue: 1,
    handled: true,
    path: path,
    chargeBeforeWord: chargeWordBefore,
    chargeBeforeSigned: chargeSignedBefore,
    chargeAfterWord: chargeWordAfter,
    chargeAfterSigned: chargeSignedAfter,
    chargeChanged: chargeChanged,
    stackBefore: stackBefore,
    stackAfter: stackAfter,
    recordCleared: recordCleared,
    shortcutIdentityBefore: shortcut,
    shortcutIdentityAfter: recordCleared ? 0 : shortcut,
    notificationCategory: notificationCategory,
    notificationState: recordCleared ? 0 : 1,
    slotAfter: recordCleared ? 0 : slotNumber,
    slotForNotification: slotForNotification,
    saved: saveRequested,
    saveRequested: saveRequested,
    notifications: notifications,
    effects: notifications.map((entry) => entry.call),
  };
}

export function modelStandardHate(casterLevel) {
  return Math.pow(requireFinite(casterLevel, 'casterLevel'), 1.5)
    * 0.4;
}

export function modelHealdmg({
  mode = 0,
  casterPresent = true,
  victimPresent = true,
  artPresent = true,
  casterFlags = 0,
  victimFlags = 0,
  victimCurrentHp,
  victimMaxHp,
  victimIndestructible = false,
  victimRawKind = 0,
  victimInterruptLock = 0,
  victimCasting = false,
  artHostile,
  tableValue,
  interpolated,
  stat,
  baseDamage,
  pvxMultiplier = 1,
  resistedDamage,
  resistedOutFlag = 0,
  siegeMultiplier = 1,
  generalHpDamageResult,
  casterSkillId = null,
} = {}) {
  const normalizedMode = requireInteger(mode, 'mode');
  const casterExists = requireBoolean(casterPresent, 'casterPresent');
  const victimExists = requireBoolean(victimPresent, 'victimPresent');
  const artExists = requireBoolean(artPresent, 'artPresent');
  const casterBits = requireInt32(casterFlags, 'casterFlags');
  const victimBits = requireInt32(victimFlags, 'victimFlags');
  const currentHp = requireInt32(victimCurrentHp, 'victimCurrentHp');
  const maxHp = requireInt32(victimMaxHp, 'victimMaxHp');
  const indestructible = requireBoolean(
    victimIndestructible,
    'victimIndestructible',
  );
  const rawKind = requireInteger(victimRawKind, 'victimRawKind');
  const interruptLock = requireInt32(
    victimInterruptLock,
    'victimInterruptLock',
  );
  const casting = requireBoolean(victimCasting, 'victimCasting');
  const hostile = requireInteger(artHostile, 'artHostile');

  const gateFailure = (reason) => ({
    applied: false,
    gatePassed: false,
    chainEntered: false,
    reason: reason,
    trace: [],
    calls: [],
  });
  if (!casterExists) return gateFailure('caster-missing');
  if (!victimExists) return gateFailure('victim-missing');
  if (!artExists) return gateFailure('art-missing');
  if (normalizedMode < 0 || normalizedMode > 3) {
    return gateFailure('mode-out-of-range');
  }
  if ((casterBits & 0x200) !== 0) {
    return gateFailure('caster-active-gate-set');
  }
  if ((victimBits & 0x200) !== 0) {
    return gateFailure('victim-active-gate-set');
  }
  if (currentHp <= 0) return gateFailure('victim-hp-not-positive');
  if (indestructible) return gateFailure('victim-indestructible');

  const trace = ['calc_general_hitpoint'];
  const calls = [];
  let initialDamage;
  if (baseDamage !== undefined) {
    initialDamage = requireInt32(baseDamage, 'baseDamage');
  } else {
    initialDamage = modelGeneralHitpoint({
      tableValue,
      interpolated,
      stat,
    });
  }
  let pvxAdjustedDamage = initialDamage;
  if (hostile === 1) {
    const pvx = requireInt32(pvxMultiplier, 'pvxMultiplier');
    trace.push('adjust_pvx_balance');
    calls.push('adjust_pvx_balance');
    pvxAdjustedDamage = Math.trunc(
      Math.imul(initialDamage, pvx) * F32_ONE_HUNDREDTH,
    );
    if (pvxAdjustedDamage === 0) {
      return {
        applied: false,
        gatePassed: true,
        chainEntered: false,
        reason: 'zero-after-pvx-adjustment',
        trace: trace,
        calls: calls,
        initialDamage: initialDamage,
        pvxAdjustedDamage: pvxAdjustedDamage,
      };
    }
  } else if (initialDamage === 0) {
    return {
      applied: false,
      gatePassed: true,
      chainEntered: false,
      reason: 'zero-initial-damage',
      trace: trace,
      calls: calls,
      initialDamage: initialDamage,
      pvxAdjustedDamage: pvxAdjustedDamage,
    };
  }

  let resolvedDamage = pvxAdjustedDamage;
  let outFlag = 0;
  let cappedAbsDamage = 0;
  if (hostile === 1) {
    const priorHp = currentHp;
    if (resistedDamage !== undefined) {
      resolvedDamage = requireInt32(resistedDamage, 'resistedDamage');
    }
    outFlag = requireInt32(resistedOutFlag, 'resistedOutFlag');
    trace.push('calc_general_resistance');
    calls.push('calc_general_resistance');
    cappedAbsDamage = Math.min(Math.abs(resolvedDamage), priorHp);
  } else {
    const missingHp = maxHp - currentHp;
    if (missingHp < resolvedDamage) {
      resolvedDamage = missingHp;
    }
    outFlag = 0;
    cappedAbsDamage = 0;
  }
  if (resolvedDamage === 0) {
    return {
      applied: false,
      gatePassed: true,
      chainEntered: false,
      reason: 'zero-resolved-damage',
      trace: trace,
      calls: calls,
      initialDamage: initialDamage,
      pvxAdjustedDamage: pvxAdjustedDamage,
      resolvedDamage: resolvedDamage,
      outFlag: outFlag,
      cappedAbsDamage: cappedAbsDamage,
    };
  }

  const siege = Math.fround(
    requireFinite(siegeMultiplier, 'siegeMultiplier'),
  );
  trace.push('get_adjust_dmg_by_siege_attack');
  calls.push('get_adjust_dmg_by_siege_attack');
  const damageBeforeSiege = resolvedDamage;
  const damageAfterSiege = Math.trunc(
    Math.fround(damageBeforeSiege) * siege,
  );
  const eventCode = outFlag === 0 ? 0x07 : 0x10;
  const actionCode = damageAfterSiege > 0 ? 0x14 : 0x13;
  const magnitude = toInt16(Math.abs(damageAfterSiege));
  const hate = Math.abs(
    Math.trunc(damageAfterSiege * F64_HATE_FACTOR),
  );

  trace.push('send_battle_action_body');
  calls.push('send_battle_action_body');
  trace.push('general_hp_damage');
  calls.push('general_hp_damage');

  let hpResult;
  if (generalHpDamageResult !== undefined) {
    hpResult = requireInteger(generalHpDamageResult, 'generalHpDamageResult');
    if (![0, 1].includes(hpResult)) {
      fail(
        E170_ERROR_CODES.INVALID_MODEL_INPUT,
        'generalHpDamageResult must be 0 or 1',
      );
    }
  } else {
    hpResult = currentHp + damageAfterSiege <= 0 ? 1 : 0;
  }
  const hpAfter = Math.min(
    maxHp,
    Math.max(0, currentHp + damageAfterSiege),
  );

  let memoryCall = null;
  const maskedKind = rawKind & 0xfffe;
  if (hostile === 1 && (maskedKind === 4 || maskedKind === 0x18)) {
    memoryCall = {
      target: 'npc',
      call: 'npc_memory_spawn_hostile_action',
      hate: hate,
      cappedAbsDamage: cappedAbsDamage,
    };
  } else if (hostile === 1 && (maskedKind === 2 || maskedKind === 0x16)) {
    memoryCall = {
      target: 'player',
      call: 'player_memory_spawn_hostile_action',
      hate: 0,
      cappedAbsDamage: cappedAbsDamage,
    };
  } else if (hostile === 2) {
    memoryCall = {
      target: 'friendly',
      call: 'npc_memory_spawn_friendly_action',
      hate: hate,
      cappedAbsDamage: 0,
    };
  }
  if (memoryCall) {
    trace.push(memoryCall.call);
    calls.push(memoryCall.call);
  }

  let victimFlagsAfter = victimBits;
  let dirtyStatusRequested = false;
  if (hostile === 1 && (victimBits & 1) !== 0) {
    victimFlagsAfter = victimBits & ~1;
    dirtyStatusRequested = true;
    trace.push('spawn_set_dirty_status');
    calls.push('spawn_set_dirty_status');
  }

  let interruptCast = null;
  if (interruptLock === 0 && casting && hpResult !== 1 && damageAfterSiege < 0) {
    interruptCast = {
      call: 'spawn_battle_cast',
      casterSkillId: casterSkillId,
    };
    trace.push('spawn_battle_cast');
    calls.push('spawn_battle_cast');
  }

  if (hpResult === 1) {
    trace.push('spawn_killed_spawn', 'spawn_kill_event');
    calls.push('spawn_killed_spawn', 'spawn_kill_event');
  }

  return {
    applied: true,
    gatePassed: true,
    chainEntered: true,
    reason: null,
    trace: trace,
    calls: calls,
    hostile: hostile,
    initialDamage: initialDamage,
    pvxAdjustedDamage: pvxAdjustedDamage,
    resolvedDamage: resolvedDamage,
    damageBeforeSiege: damageBeforeSiege,
    damageAfterSiege: damageAfterSiege,
    outFlag: outFlag,
    eventCode: eventCode,
    actionCode: actionCode,
    magnitude: magnitude,
    hate: hate,
    cappedAbsDamage: cappedAbsDamage,
    memoryCall: memoryCall,
    victimFlagsAfter: victimFlagsAfter,
    dirtyStatusRequested: dirtyStatusRequested,
    interruptCast: interruptCast,
    generalHpDamageResult: hpResult,
    killed: hpResult === 1,
    hpAfter: hpAfter,
  };
}

export function modelManaburn({
  mode = 0,
  casterPresent = true,
  victimPresent = true,
  artPresent = true,
  casterFlags = 0,
  victimFlags = 0,
  amount,
  interpolated,
  stat,
  resistDice,
  victimMultiplier = 1,
  standardHate,
  casterLevel,
  victimMana,
  victimMaxMana,
  artHostile,
  victimRawKind = 0,
} = {}) {
  const normalizedMode = requireInteger(mode, 'mode');
  const casterExists = requireBoolean(casterPresent, 'casterPresent');
  const victimExists = requireBoolean(victimPresent, 'victimPresent');
  const artExists = requireBoolean(artPresent, 'artPresent');
  const casterBits = requireInt32(casterFlags, 'casterFlags');
  const victimBits = requireInt32(victimFlags, 'victimFlags');
  const hostile = requireInteger(artHostile, 'artHostile');
  const manaBefore = requireInt32(victimMana, 'victimMana');
  const manaMax = requireInt32(victimMaxMana, 'victimMaxMana');
  const rawKind = requireInteger(victimRawKind, 'victimRawKind');

  const gateFailure = (reason) => ({
    applied: false,
    gatePassed: false,
    reason: reason,
    trace: [],
    calls: [],
  });
  if (!casterExists) return gateFailure('caster-missing');
  if (!victimExists) return gateFailure('victim-missing');
  if (!artExists) return gateFailure('art-missing');
  if (normalizedMode < 0 || normalizedMode > 3) {
    return gateFailure('mode-out-of-range');
  }
  if ((casterBits & 0x200) !== 0) {
    return gateFailure('caster-active-gate-set');
  }
  if ((victimBits & 0x200) !== 0) {
    return gateFailure('victim-active-gate-set');
  }

  let resolvedAmount;
  if (amount !== undefined) {
    resolvedAmount = requireInt32(amount, 'amount');
  } else {
    resolvedAmount = modelGeneralRandom({
      interpolated,
      stat,
      resistDice,
      victimMultiplier,
    });
  }
  const manaAfter = Math.min(manaMax, Math.max(0, manaBefore + resolvedAmount));
  const resolvedStandardHate = standardHate !== undefined
    ? requireFinite(standardHate, 'standardHate')
    : modelStandardHate(requireFinite(casterLevel, 'casterLevel'));
  const hate = Math.abs(
    Math.trunc(resolvedStandardHate * F64_HALF),
  );

  const trace = ['calc_general_random', 'spawn_mana_update'];
  const calls = ['calc_general_random', 'spawn_mana_update'];
  let memoryCall = null;
  const maskedKind = rawKind & 0xfffe;
  if (hostile === 1 && (maskedKind === 4 || maskedKind === 0x18)) {
    memoryCall = {
      target: 'npc',
      call: 'npc_memory_spawn_hostile_action',
      hate: hate,
      cappedAbsDamage: 0,
    };
    trace.push('get_standard_hate_value', memoryCall.call);
    calls.push('get_standard_hate_value', memoryCall.call);
  } else {
    trace.push('get_standard_hate_value');
    calls.push('get_standard_hate_value');
  }

  return {
    applied: true,
    gatePassed: true,
    reason: null,
    trace: trace,
    calls: calls,
    amount: resolvedAmount,
    manaBefore: manaBefore,
    manaMax: manaMax,
    manaAfter: manaAfter,
    standardHate: resolvedStandardHate,
    hate: hate,
    memoryCall: memoryCall,
  };
}

export function modelResetskill({
  mode = 0,
  casterPresent = true,
  victimPresent = true,
  artPresent = true,
  casterFlags = 0,
  victimFlags = 0,
  victimRawKind = 2,
  sessionExists = true,
  skillPointsBase = 0,
  skillCount = 80,
  preserved = {},
} = {}) {
  const normalizedMode = requireInteger(mode, 'mode');
  const casterExists = requireBoolean(casterPresent, 'casterPresent');
  const victimExists = requireBoolean(victimPresent, 'victimPresent');
  const artExists = requireBoolean(artPresent, 'artPresent');
  const casterBits = requireInt32(casterFlags, 'casterFlags');
  const victimBits = requireInt32(victimFlags, 'victimFlags');
  const rawKind = requireInteger(victimRawKind, 'victimRawKind');
  const session = requireBoolean(sessionExists, 'sessionExists');
  const points = requireInteger(skillPointsBase, 'skillPointsBase');
  const skills = requireInteger(skillCount, 'skillCount');

  const gateFailure = (reason) => ({
    applied: false,
    gatePassed: false,
    reason: reason,
    calls: [],
    preserved: null,
  });
  if (!casterExists) return gateFailure('caster-missing');
  if (!victimExists) return gateFailure('victim-missing');
  if (!artExists) return gateFailure('art-missing');
  if (normalizedMode < 0 || normalizedMode > 3) {
    return gateFailure('mode-out-of-range');
  }
  if ((casterBits & 0x200) !== 0) {
    return gateFailure('caster-active-gate-set');
  }
  if ((victimBits & 0x200) !== 0) {
    return gateFailure('victim-active-gate-set');
  }
  if ((rawKind & 0xfffe) !== 2) {
    return gateFailure('victim-kind-is-not-player');
  }
  if (!session) return gateFailure('session-not-found');

  const calls = [
    'adjust_player_characteristic',
    'set_default_skill',
  ];
  for (let index = 0; index < skills; index += 1) {
    calls.push(`player_skillup_result:${index}`);
  }
  calls.push(
    'adjust_player_spellbook',
    'request_save_player_basic',
    'request_save_player_skill',
    'request_save_player_spellbook',
    'request_save_player_shortcut',
    'request_save_player_item',
    'save_player',
    'send_player_profile',
    'send_player_spellbook',
    'send_player_shortcut97',
    'send_player_item',
  );
  const preservedCopy = {};
  for (const key of ['level', 'exp', 'hp', 'mp', 'sp', 'gold']) {
    preservedCopy[key] = preserved[key] ?? null;
  }
  return {
    applied: true,
    gatePassed: true,
    reason: null,
    calls: calls,
    skillPointsBefore: points,
    skillPointsAfter: points,
    skillsBefore: skills,
    skillsAfter: Array.from({ length: skills }, () => 0),
    changedSkillEntries: skills * 2,
    goldCost: 0,
    preserved: preservedCopy,
  };
}

export const EFFECT40_STATIC_CONTRACT = Object.freeze({
  functionName: 'do_buff_effect_summonhorse',
  address: '0x081099ac',
  arguments: Object.freeze({
    caster: 'arg0 spawn pointer',
    victim: 'arg1 spawn pointer',
    art: 'arg2 Art row pointer',
    index: 'arg3 effect slot 0..3',
    extra: 'arg4 0..0x10',
  }),
  gates: Object.freeze([
    'arg0 != null',
    'arg1 != null',
    'arg2 != null',
    'arg3 in 0..3',
    'arg4 in 0..0x10',
    'art.effectMin[index] (art+0x11c+index*4) != 0',
  ]),
  calls: Object.freeze([
    'summon_horse(arg0, min, max)',
    'on non-zero result: spawn_save_buff_result(arg0, arg4, index, effectId, max)',
  ]),
  runtimeStatus: 'blocked',
  errorCode: E170_ERROR_CODES.EFFECT40_BUFF23_UNCLOSED,
  closed: false,
  reason:
    'Duration, save, reconnect, replacement, dismount, and full summon_horse lifecycle remain open.',
});

export function modelEffect40SummonHorse({
  casterPresent = true,
  victimPresent = true,
  artPresent = true,
  index = 0,
  extra = 0,
  min = 1,
} = {}) {
  const caster = requireBoolean(casterPresent, 'casterPresent');
  const victim = requireBoolean(victimPresent, 'victimPresent');
  const art = requireBoolean(artPresent, 'artPresent');
  const effectIndex = requireInteger(index, 'index');
  const extraValue = requireInteger(extra, 'extra');
  const minimum = requireInt32(min, 'min');
  if (!caster || !victim || !art) {
    return {
      applied: false,
      gatePassed: false,
      reason: 'missing-pointer',
      errorCode: null,
    };
  }
  if (effectIndex < 0 || effectIndex > 3) {
    return {
      applied: false,
      gatePassed: false,
      reason: 'index-out-of-range',
      errorCode: null,
    };
  }
  if (extraValue < 0 || extraValue > 0x10) {
    return {
      applied: false,
      gatePassed: false,
      reason: 'extra-out-of-range',
      errorCode: null,
    };
  }
  if (minimum === 0) {
    return {
      applied: false,
      gatePassed: true,
      reason: 'minimum-zero-early-return',
      errorCode: null,
    };
  }
  fail(
    E170_ERROR_CODES.EFFECT40_BUFF23_UNCLOSED,
    'effect40/buff23 runtime lifecycle is intentionally fail-closed',
  );
}

function normalizeChargeWord(value) {
  return toUint16(requireInteger(value, 'chargeRaw'));
}

export function runE170Models() {
  const oldHitpoint = (tableValue, stat) => Math.trunc(
    tableValue * F32_ONE_HUNDREDTH * stat * F32_ONE_HUNDREDTH,
  );
  const hitpointCases = {
    correctionFixture: {
      legacy: oldHitpoint(100, 40),
      corrected: modelGeneralHitpoint({
        tableValue: 100,
        interpolated: 500,
        stat: 40,
      }),
    },
    orderedF32High: modelGeneralHitpoint({
      tableValue: 255,
      interpolated: 10000,
      stat: 100,
    }),
    orderedF32Middle: modelGeneralHitpoint({
      tableValue: 200,
      interpolated: 1000,
      stat: 20,
    }),
    derivedInterpolation: modelGeneralHitpoint({
      tableValue: 100,
      amount: 15,
      minSkillValue: 2,
      min: -25,
      max: 10,
      stat: 40,
    }),
  };
  let missingInterpolatedError = null;
  try {
    modelGeneralHitpoint({ tableValue: 100, stat: 40 });
  } catch (error) {
    missingInterpolatedError = {
      name: error.name,
      code: error.code,
    };
  }

  const resistCases = Object.fromEntries(
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((raw) => [
      String(raw),
      modelResistDiceFormula(raw),
    ]),
  );
  const diceCases = {
    minimum: modelDiceRoll({ n: 1, sides: 6, rolls: [0] }),
    maximum: modelDiceRoll({
      n: 1,
      sides: 6,
      rolls: [0x7fffffff],
    }),
    nearestEvenHalfToTwo: modelDiceRoll({
      n: 1,
      sides: 2,
      rolls: [0x20000000],
    }),
    nearestEvenTwoPointFiveToOneEven: modelDiceRoll({
      n: 1,
      sides: 2,
      rolls: [0x60000000],
    }),
    callbackSum: modelDiceRoll({
      n: 2,
      sides: 4,
      roll: (index) => [0, 0x40000000][index],
    }),
    invalidCount: modelDiceRoll({ n: 0, sides: 6 }),
    invalidSides: modelDiceRoll({ n: 2, sides: 0 }),
  };
  let missingRollsError = null;
  try {
    modelDiceRoll({ n: 1, sides: 6 });
  } catch (error) {
    missingRollsError = {
      name: error.name,
      code: error.code,
    };
  }

  const consumptionCases = {
    scrollLastStack: modelItemConsumption({
      itemCategory: 9,
      chargeRaw: 1,
      stackCount: 1,
      packetCategory: 5,
      slot: 2,
      shortcutIdentity: 3,
      hasSession: true,
    }),
    scrollStackDecrement: modelItemConsumption({
      itemCategory: 9,
      chargeRaw: 1,
      stackCount: 3,
      packetCategory: 6,
      slot: 2,
      shortcutIdentity: 0,
      hasSession: true,
    }),
    scrollNoSession: modelItemConsumption({
      itemCategory: 9,
      chargeRaw: 1,
      stackCount: 1,
      packetCategory: 7,
      slot: 4,
      shortcutIdentity: 0,
      hasSession: false,
    }),
    nonScrollChargeTen: modelItemConsumption({
      itemCategory: 13,
      chargeRaw: 10,
      stackCount: 1,
      packetCategory: 5,
      slot: 1,
      shortcutIdentity: 0,
      hasSession: true,
    }),
    nonScrollChargeOne: modelItemConsumption({
      itemCategory: 13,
      chargeRaw: 1,
      stackCount: 1,
      packetCategory: 7,
      slot: 1,
      shortcutIdentity: 0,
      hasSession: true,
    }),
    unlimited1983: modelItemConsumption({
      itemCategory: 13,
      chargeRaw: -1,
      stackCount: 1,
      packetCategory: 5,
      slot: 0,
      shortcutIdentity: 0,
      hasSession: true,
    }),
    byte255IsNotSentinel: modelItemConsumption({
      itemCategory: 13,
      chargeRaw: 0x00ff,
      stackCount: 1,
      packetCategory: 5,
      slot: 0,
      shortcutIdentity: 0,
      hasSession: true,
    }),
    zeroCharge: modelItemConsumption({
      itemCategory: 13,
      chargeRaw: 0,
      stackCount: 1,
      packetCategory: 5,
      slot: 0,
      shortcutIdentity: 0,
      hasSession: true,
    }),
    emptySlot: modelItemConsumption({
      slotPresent: false,
      itemCategory: 13,
      chargeRaw: 10,
      stackCount: 1,
      packetCategory: 5,
      slot: 0,
      hasSession: true,
    }),
  };

  const gateCases = {
    packetZero: modelPacketCategoryGate(0),
    packetFour: modelPacketCategoryGate(4),
    packetFive: modelPacketCategoryGate(5),
    packetSeven: modelPacketCategoryGate(7),
    packetEight: modelPacketCategoryGate(8),
    packetNegative: modelPacketCategoryGate(-1),
    runtimeTwoPacketFive: modelItemProcCategoryGate({
      itemProcCategoryRaw: 3,
      packetCategory: 5,
    }),
    runtimeTwoPacketSix: modelItemProcCategoryGate({
      itemProcCategoryRaw: 3,
      packetCategory: 6,
    }),
    runtimeThreePacketFour: modelItemProcCategoryGate({
      itemProcCategoryRaw: 4,
      packetCategory: 4,
    }),
    runtimeThreePacketSeven: modelItemProcCategoryGate({
      itemProcCategoryRaw: 4,
      packetCategory: 7,
    }),
    rawOneAnyZone: modelArtZoneGate({
      artZonetypeRaw: 1,
      zoneType: 5,
    }),
    rawTwoOddZone: modelArtZoneGate({
      artZonetypeRaw: 2,
      zoneType: 5,
    }),
    rawTwoEvenZone: modelArtZoneGate({
      artZonetypeRaw: 2,
      zoneType: 0,
    }),
    rawThreeOddZone: modelArtZoneGate({
      artZonetypeRaw: 3,
      zoneType: 1,
    }),
    rawThreeEvenZone: modelArtZoneGate({
      artZonetypeRaw: 3,
      zoneType: 0,
    }),
  };

  const healdmgCases = {
    hostileKill: modelHealdmg({
      mode: 0,
      victimCurrentHp: 100,
      victimMaxHp: 120,
      victimRawKind: 4,
      victimFlags: 1,
      victimCasting: true,
      artHostile: 1,
      baseDamage: -10000,
      pvxMultiplier: 1,
      resistedDamage: -150,
      resistedOutFlag: 1,
      siegeMultiplier: 1.5,
      generalHpDamageResult: 1,
      casterSkillId: 54,
    }),
    hostilePlayerInterrupt: modelHealdmg({
      mode: 1,
      victimCurrentHp: 500,
      victimMaxHp: 500,
      victimRawKind: 2,
      victimFlags: 0,
      victimCasting: true,
      artHostile: 1,
      baseDamage: -10000,
      pvxMultiplier: 1,
      resistedDamage: -150,
      resistedOutFlag: 0,
      siegeMultiplier: 1.25,
      generalHpDamageResult: 0,
      casterSkillId: 20,
    }),
    hostileZeroPvx: modelHealdmg({
      victimCurrentHp: 100,
      victimMaxHp: 100,
      artHostile: 1,
      baseDamage: 100,
      pvxMultiplier: 1,
    }),
    healingCap: modelHealdmg({
      mode: 2,
      victimCurrentHp: 118,
      victimMaxHp: 120,
      victimRawKind: 4,
      artHostile: 2,
      tableValue: 200,
      interpolated: 1000,
      stat: 20,
      siegeMultiplier: 1,
      generalHpDamageResult: 0,
    }),
    gateHpZero: modelHealdmg({
      victimCurrentHp: 0,
      victimMaxHp: 100,
      artHostile: 2,
      baseDamage: 10,
    }),
    gateModeFour: modelHealdmg({
      mode: 4,
      victimCurrentHp: 100,
      victimMaxHp: 100,
      artHostile: 1,
      baseDamage: -10,
    }),
  };

  const manaburnCases = {
    drainNpc: modelManaburn({
      victimMana: 80,
      victimMaxMana: 100,
      amount: -100,
      casterLevel: 100,
      artHostile: 1,
      victimRawKind: 4,
    }),
    cappedRestoreNpc: modelManaburn({
      victimMana: 80,
      victimMaxMana: 100,
      amount: 30,
      casterLevel: 25,
      artHostile: 1,
      victimRawKind: 0x18,
    }),
    playerNoMemory: modelManaburn({
      victimMana: 80,
      victimMaxMana: 100,
      amount: -10,
      casterLevel: 100,
      artHostile: 1,
      victimRawKind: 2,
    }),
    friendlyNoMemory: modelManaburn({
      victimMana: 80,
      victimMaxMana: 100,
      amount: -10,
      casterLevel: 100,
      artHostile: 2,
      victimRawKind: 4,
    }),
    gateModeFour: modelManaburn({
      mode: 4,
      victimMana: 80,
      victimMaxMana: 100,
      amount: -10,
      casterLevel: 100,
      artHostile: 1,
    }),
  };

  const resetskillCases = {
    success: modelResetskill({
      mode: 0,
      victimRawKind: 2,
      sessionExists: true,
      skillPointsBase: 37,
      preserved: {
        level: 100,
        exp: 123456,
        hp: 200,
        mp: 150,
        sp: 80,
        gold: 10000000,
      },
    }),
    maskedKindThree: modelResetskill({
      victimRawKind: 3,
      sessionExists: true,
      skillPointsBase: 5,
    }),
    failedKind: modelResetskill({
      victimRawKind: 4,
      sessionExists: true,
      skillPointsBase: 5,
    }),
    failedSession: modelResetskill({
      victimRawKind: 2,
      sessionExists: false,
      skillPointsBase: 5,
    }),
  };

  let effect40Error = null;
  try {
    modelEffect40SummonHorse({
      casterPresent: true,
      victimPresent: true,
      artPresent: true,
      index: 0,
      extra: 2,
      min: 113,
    });
  } catch (error) {
    effect40Error = {
      name: error.name,
      code: error.code,
    };
  }
  const effect40EarlyReturn = modelEffect40SummonHorse({
    casterPresent: true,
    victimPresent: true,
    artPresent: true,
    index: 0,
    extra: 2,
    min: 0,
  });

  return {
    hitpointCases: hitpointCases,
    missingInterpolatedError: missingInterpolatedError,
    resistCases: resistCases,
    diceCases: diceCases,
    missingRollsError: missingRollsError,
    consumptionCases: consumptionCases,
    gateCases: gateCases,
    healdmgCases: healdmgCases,
    manaburnCases: manaburnCases,
    resetskillCases: resetskillCases,
    effect40Error: effect40Error,
    effect40EarlyReturn: effect40EarlyReturn,
  };
}

export function modelExpectations(models) {
  return [
    ['model.hitpoint.legacy-zero', 'model.hitpoint', 0, models.hitpointCases.correctionFixture.legacy],
    ['model.hitpoint.corrected-one', 'model.hitpoint', 1, models.hitpointCases.correctionFixture.corrected],
    ['model.hitpoint.ordered-f32-high', 'model.hitpoint', 254, models.hitpointCases.orderedF32High],
    ['model.hitpoint.ordered-f32-middle', 'model.hitpoint', 3, models.hitpointCases.orderedF32Middle],
    ['model.hitpoint.derived-interpolation', 'model.hitpoint', 1, models.hitpointCases.derivedInterpolation],
    ['model.hitpoint.missing-interpolated-code', 'model.hitpoint', E170_ERROR_CODES.HITPOINT_INTERPOLATED_REQUIRED, models.missingInterpolatedError?.code],

    ['model.resist.default-zero', 'model.resist', true, models.resistCases[0].defaultZero],
    ['model.resist.fire', 'model.resist', 'dice(17, 5)', models.resistCases[1].formula],
    ['model.resist.water', 'model.resist', 'dice(25, 3)', models.resistCases[2].formula],
    ['model.resist.wind', 'model.resist', 'dice(14, 6)', models.resistCases[3].formula],
    ['model.resist.earth', 'model.resist', 'dice(20, 4)', models.resistCases[4].formula],
    ['model.resist.spirit', 'model.resist', 'dice(33, 2)', models.resistCases[5].formula],
    ['model.resist.physical', 'model.resist', 'dice(25, 3)', models.resistCases[6].formula],
    ['model.resist.irresistible', 'model.resist', 'dice(33, 2)', models.resistCases[7].formula],
    ['model.resist.out-of-range', 'model.resist', true, models.resistCases[8].defaultZero],

    ['model.dice.minimum', 'model.dice', 1, models.diceCases.minimum],
    ['model.dice.maximum', 'model.dice', 7, models.diceCases.maximum],
    ['model.dice.tie-even-low', 'model.dice', 2, models.diceCases.nearestEvenHalfToTwo],
    ['model.dice.tie-even-high', 'model.dice', 2, models.diceCases.nearestEvenTwoPointFiveToOneEven],
    ['model.dice.callback', 'model.dice', 4, models.diceCases.callbackSum],
    ['model.dice.invalid-count', 'model.dice', 0, models.diceCases.invalidCount],
    ['model.dice.invalid-sides', 'model.dice', 0, models.diceCases.invalidSides],
    ['model.dice.missing-rolls-code', 'model.dice', E170_ERROR_CODES.DICE_ROLLS_REQUIRED, models.missingRollsError?.code],

    ['model.consumption.scroll-last-path', 'model.consumption', 'scroll', models.consumptionCases.scrollLastStack.path],
    ['model.consumption.scroll-last-cleared', 'model.consumption', true, models.consumptionCases.scrollLastStack.recordCleared],
    ['model.consumption.scroll-last-slot', 'model.consumption', 0, models.consumptionCases.scrollLastStack.slotAfter],
    ['model.consumption.scroll-last-category', 'model.consumption', 3, models.consumptionCases.scrollLastStack.notificationCategory],
    ['model.consumption.scroll-last-save', 'model.consumption', true, models.consumptionCases.scrollLastStack.saved],
    ['model.consumption.scroll-last-effects', 'model.consumption', ['DoDeletePlayerItem', 'set_and_send_change_shortcutlist_item', 'request_save_player_item'], models.consumptionCases.scrollLastStack.effects],
    ['model.consumption.scroll-stack-decrement', 'model.consumption', 2, models.consumptionCases.scrollStackDecrement.stackAfter],
    ['model.consumption.scroll-stack-slot-shift', 'model.consumption', 3, models.consumptionCases.scrollStackDecrement.slotForNotification],
    ['model.consumption.scroll-stack-category', 'model.consumption', 4, models.consumptionCases.scrollStackDecrement.notificationCategory],
    ['model.consumption.scroll-no-session-effects', 'model.consumption', ['request_save_player_item'], models.consumptionCases.scrollNoSession.effects],
    ['model.consumption.non-scroll-ten-to-nine', 'model.consumption', 9, models.consumptionCases.nonScrollChargeTen.chargeAfterWord],
    ['model.consumption.non-scroll-ten-effects', 'model.consumption', ['DoChangeItemCharge', 'request_save_player_item'], models.consumptionCases.nonScrollChargeTen.effects],
    ['model.consumption.non-scroll-one-to-zero', 'model.consumption', 0, models.consumptionCases.nonScrollChargeOne.chargeAfterWord],
    ['model.consumption.1983-unchanged', 'model.consumption', true, models.consumptionCases.unlimited1983.chargeAfterWord === 0xffff],
    ['model.consumption.1983-no-effects', 'model.consumption', [], models.consumptionCases.unlimited1983.effects],
    ['model.consumption.1983-not-saved', 'model.consumption', false, models.consumptionCases.unlimited1983.saved],
    ['model.consumption.byte255-is-not-sentinel', 'model.consumption', 254, models.consumptionCases.byte255IsNotSentinel.chargeAfterWord],
    ['model.consumption.byte255-saved', 'model.consumption', true, models.consumptionCases.byte255IsNotSentinel.saved],
    ['model.consumption.zero-charge-unchanged', 'model.consumption', 0, models.consumptionCases.zeroCharge.chargeAfterWord],
    ['model.consumption.zero-charge-saved', 'model.consumption', true, models.consumptionCases.zeroCharge.saved],
    ['model.consumption.empty-slot-return', 'model.consumption', 0, models.consumptionCases.emptySlot.returnValue],

    ['model.gate.packet-zero', 'model.gate', true, models.gateCases.packetZero.allowed],
    ['model.gate.packet-four', 'model.gate', true, models.gateCases.packetFour.allowed],
    ['model.gate.packet-five', 'model.gate', true, models.gateCases.packetFive.allowed],
    ['model.gate.packet-seven', 'model.gate', true, models.gateCases.packetSeven.allowed],
    ['model.gate.packet-eight', 'model.gate', false, models.gateCases.packetEight.allowed],
    ['model.gate.packet-negative', 'model.gate', false, models.gateCases.packetNegative.allowed],
    ['model.gate.proc2-packet5', 'model.gate', true, models.gateCases.runtimeTwoPacketFive.allowed],
    ['model.gate.proc2-packet6', 'model.gate', false, models.gateCases.runtimeTwoPacketSix.allowed],
    ['model.gate.proc3-packet4', 'model.gate', false, models.gateCases.runtimeThreePacketFour.allowed],
    ['model.gate.proc3-packet7', 'model.gate', true, models.gateCases.runtimeThreePacketSeven.allowed],
    ['model.gate.raw1-all', 'model.gate', true, models.gateCases.rawOneAnyZone.allowed],
    ['model.gate.raw2-odd', 'model.gate', true, models.gateCases.rawTwoOddZone.allowed],
    ['model.gate.raw2-even', 'model.gate', false, models.gateCases.rawTwoEvenZone.allowed],
    ['model.gate.raw2-badart17', 'model.gate', 0x17, models.gateCases.rawTwoEvenZone.badArt],
    ['model.gate.raw3-odd', 'model.gate', false, models.gateCases.rawThreeOddZone.allowed],
    ['model.gate.raw3-even', 'model.gate', true, models.gateCases.rawThreeEvenZone.allowed],

    ['model.healdmg.kill-applied', 'model.healdmg', true, models.healdmgCases.hostileKill.applied],
    ['model.healdmg.kill-initial', 'model.healdmg', -10000, models.healdmgCases.hostileKill.initialDamage],
    ['model.healdmg.kill-pvx', 'model.healdmg', -99, models.healdmgCases.hostileKill.pvxAdjustedDamage],
    ['model.healdmg.kill-siege', 'model.healdmg', -225, models.healdmgCases.hostileKill.damageAfterSiege],
    ['model.healdmg.kill-event', 'model.healdmg', 0x10, models.healdmgCases.hostileKill.eventCode],
    ['model.healdmg.kill-action', 'model.healdmg', 0x13, models.healdmgCases.hostileKill.actionCode],
    ['model.healdmg.kill-magnitude', 'model.healdmg', 225, models.healdmgCases.hostileKill.magnitude],
    ['model.healdmg.kill-hate', 'model.healdmg', 157, models.healdmgCases.hostileKill.hate],
    ['model.healdmg.kill-cap', 'model.healdmg', 100, models.healdmgCases.hostileKill.cappedAbsDamage],
    ['model.healdmg.kill-memory-npc', 'model.healdmg', 'npc_memory_spawn_hostile_action', models.healdmgCases.hostileKill.memoryCall?.call],
    ['model.healdmg.kill-dirty', 'model.healdmg', 0, models.healdmgCases.hostileKill.victimFlagsAfter],
    ['model.healdmg.kill-interrupt-suppressed', 'model.healdmg', null, models.healdmgCases.hostileKill.interruptCast],
    ['model.healdmg.kill-chain', 'model.healdmg', true, models.healdmgCases.hostileKill.calls.includes('spawn_killed_spawn') && models.healdmgCases.hostileKill.calls.includes('spawn_kill_event')],
    ['model.healdmg.player-interrupt-applied', 'model.healdmg', true, Boolean(models.healdmgCases.hostilePlayerInterrupt.interruptCast)],
    ['model.healdmg.player-interrupt-damage', 'model.healdmg', -187, models.healdmgCases.hostilePlayerInterrupt.damageAfterSiege],
    ['model.healdmg.player-hate', 'model.healdmg', 130, models.healdmgCases.hostilePlayerInterrupt.hate],
    ['model.healdmg.player-memory', 'model.healdmg', 'player_memory_spawn_hostile_action', models.healdmgCases.hostilePlayerInterrupt.memoryCall?.call],
    ['model.healdmg.player-memory-hate', 'model.healdmg', 0, models.healdmgCases.hostilePlayerInterrupt.memoryCall?.hate],
    ['model.healdmg.player-hp-after', 'model.healdmg', 313, models.healdmgCases.hostilePlayerInterrupt.hpAfter],
    ['model.healdmg.zero-pvx-stops', 'model.healdmg', false, models.healdmgCases.hostileZeroPvx.chainEntered],
    ['model.healdmg.zero-pvx-reason', 'model.healdmg', 'zero-after-pvx-adjustment', models.healdmgCases.hostileZeroPvx.reason],
    ['model.healdmg.heal-cap', 'model.healdmg', 2, models.healdmgCases.healingCap.damageAfterSiege],
    ['model.healdmg.heal-event', 'model.healdmg', 0x07, models.healdmgCases.healingCap.eventCode],
    ['model.healdmg.heal-action', 'model.healdmg', 0x14, models.healdmgCases.healingCap.actionCode],
    ['model.healdmg.heal-hp', 'model.healdmg', 120, models.healdmgCases.healingCap.hpAfter],
    ['model.healdmg.heal-memory', 'model.healdmg', 'npc_memory_spawn_friendly_action', models.healdmgCases.healingCap.memoryCall?.call],
    ['model.healdmg.gate-hp-zero', 'model.healdmg', false, models.healdmgCases.gateHpZero.gatePassed],
    ['model.healdmg.gate-mode-four', 'model.healdmg', false, models.healdmgCases.gateModeFour.gatePassed],

    ['model.manaburn.drain-mana', 'model.manaburn', 0, models.manaburnCases.drainNpc.manaAfter],
    ['model.manaburn.drain-hate', 'model.manaburn', 200, models.manaburnCases.drainNpc.hate],
    ['model.manaburn.drain-memory', 'model.manaburn', 'npc_memory_spawn_hostile_action', models.manaburnCases.drainNpc.memoryCall?.call],
    ['model.manaburn.restore-cap', 'model.manaburn', 100, models.manaburnCases.cappedRestoreNpc.manaAfter],
    ['model.manaburn.restore-hate', 'model.manaburn', 25, models.manaburnCases.cappedRestoreNpc.hate],
    ['model.manaburn.player-no-memory', 'model.manaburn', null, models.manaburnCases.playerNoMemory.memoryCall],
    ['model.manaburn.friendly-no-memory', 'model.manaburn', null, models.manaburnCases.friendlyNoMemory.memoryCall],
    ['model.manaburn.gate-mode-four', 'model.manaburn', false, models.manaburnCases.gateModeFour.gatePassed],

    ['model.resetskill.skills-zeroed', 'model.resetskill', true, models.resetskillCases.success.skillsAfter.every((value) => value === 0)],
    ['model.resetskill.skill-count', 'model.resetskill', 80, models.resetskillCases.success.skillsAfter.length],
    ['model.resetskill.points-copied', 'model.resetskill', 37, models.resetskillCases.success.skillPointsAfter],
    ['model.resetskill.gold-cost-zero', 'model.resetskill', 0, models.resetskillCases.success.goldCost],
    ['model.resetskill.level-preserved', 'model.resetskill', 100, models.resetskillCases.success.preserved.level],
    ['model.resetskill.exp-preserved', 'model.resetskill', 123456, models.resetskillCases.success.preserved.exp],
    ['model.resetskill.gold-preserved', 'model.resetskill', 10000000, models.resetskillCases.success.preserved.gold],
    ['model.resetskill.call-count', 'model.resetskill', 93, models.resetskillCases.success.calls.length],
    ['model.resetskill.first-call', 'model.resetskill', 'adjust_player_characteristic', models.resetskillCases.success.calls[0]],
    ['model.resetskill.last-skillup', 'model.resetskill', 'player_skillup_result:79', models.resetskillCases.success.calls[81]],
    ['model.resetskill.last-call', 'model.resetskill', 'send_player_item', models.resetskillCases.success.calls.at(-1)],
    ['model.resetskill.kind-three-pass', 'model.resetskill', true, models.resetskillCases.maskedKindThree.applied],
    ['model.resetskill.kind-four-fail', 'model.resetskill', false, models.resetskillCases.failedKind.gatePassed],
    ['model.resetskill.session-fail', 'model.resetskill', false, models.resetskillCases.failedSession.gatePassed],

    ['model.effect40.fail-closed-code', 'model.effect40', E170_ERROR_CODES.EFFECT40_BUFF23_UNCLOSED, models.effect40Error?.code],
    ['model.effect40.min-zero-early', 'model.effect40', 'minimum-zero-early-return', models.effect40EarlyReturn.reason],
  ].map(([id, area, expected, actual]) => ({
    id,
    area,
    expected,
    actual,
  }));
}

export const MODEL_CONSTANTS = Object.freeze({
  f32OneHundredth: F32_ONE_HUNDREDTH,
  f32Half: F32_HALF,
  f32TwoHundredths: F32_TWO_HUNDREDTHS,
  f64TwoPow31: F64_TWO_POW_31,
  f64HateFactor: F64_HATE_FACTOR,
  f64Half: F64_HALF,
});

function readInput(spec) {
  const absolute = spec.absolutePath
    ?? path.resolve(repoRoot, ...spec.logicalPath.split('/'));
  if (!fs.existsSync(absolute)) {
    return { exists: false, absolute, buffer: null };
  }
  const stat = fs.lstatSync(absolute);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`frozen input is not a regular non-link file: ${spec.logicalPath}`);
  }
  return { exists: true, absolute, buffer: fs.readFileSync(absolute) };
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
  if (!/^(?:0x)?[0-9a-fA-F]+$/.test(String(value))) {
    throw new Error(`invalid hexadecimal integer: ${value}`);
  }
  return Number.parseInt(String(value).replace(/^0x/, ''), 16);
}

function expectedCallBytes(site, target) {
  const call = Buffer.alloc(5);
  call[0] = 0xe8;
  call.writeInt32LE((target - (site + 5)) | 0, 1);
  return call;
}

function inspectDecodedText(elf) {
  const text = elf.sectionByName.get('.text');
  const functions = elf.symbols.filter(
    (symbol) =>
      symbol.type === 2
      && symbol.size > 0
      && symbol.sectionIndex === text.index,
  );
  const allCalls = [];
  const decodeErrors = [];
  let instructionCount = 0;
  for (const symbol of functions) {
    let instructions;
    try {
      instructions = decodeFunction(elf, symbol);
    } catch (error) {
      decodeErrors.push({
        name: symbol.name,
        address: hex(symbol.value),
        error: error?.message ?? String(error),
      });
      continue;
    }
    instructionCount += instructions.length;
    for (const instruction of instructions) {
      if (instruction.kind !== 'call') continue;
      const targetSymbol = elf.symbolByAddress.get(instruction.relativeTarget);
      allCalls.push({
        source: symbol.name,
        site: instruction.va,
        siteHex: hex(instruction.va),
        target: instruction.relativeTarget,
        targetHex: hex(instruction.relativeTarget),
        targetName: targetSymbol?.name ?? null,
        bytes: instruction.bytes,
      });
    }
  }
  return {
    functions,
    instructionCount,
    decodeErrors,
    allCalls,
  };
}

function readTableWithState(frmBuffer, mydBuffer, spec) {
  const table = readLegacyTableBuffers(frmBuffer, mydBuffer, {
    activeStates: spec.activeStates,
  });
  const active = new Set(spec.activeStates);
  const stateCounts = {};
  const records = [];
  let rowIndex = 0;
  for (let index = 0; index < table.physicalRowCount; index += 1) {
    const offset = index * table.recordLength;
    const state = mydBuffer[offset];
    stateCounts[state] = (stateCounts[state] ?? 0) + 1;
    if (!active.has(state)) continue;
    records.push({
      state,
      row: table.rows[rowIndex],
      rowIndex,
    });
    rowIndex += 1;
  }
  return {
    table,
    records,
    stateCounts,
  };
}

function observedKeyOffsets(table, expectedOffsets) {
  return Object.fromEntries(
    Object.keys(expectedOffsets).map((name) => [
      name,
      table.columns.find((column) => column.name === name)?.dataOffset ?? null,
    ]),
  );
}

function itemSnapshot(record, spec) {
  const row = record.row;
  return {
    itemId: row.ItemID,
    artId: row.item_proc_id,
    procId: row.item_proc_id,
    group: spec.group,
    state: record.state,
    nameKo: row.nativename,
    nameEn: row.engname,
    category: row.category,
    icon: row.icon,
    artId1: row.art_id_1,
    artId2: row.art_id_2,
    artId3: row.art_id_3,
    procCategory: row.proc_category,
    chargeMaxCounter: row.charge_maxcounter,
    procSkill: row.proc_skill,
  };
}

function artSnapshot(record) {
  const row = record.row;
  return {
    artId: row.ArtID,
    state: record.state,
    group: TARGET_ART_SPECS.find((spec) => spec.artId === row.ArtID)?.group,
    minSkillValue: row.minskillvalue,
    maxSkillValue: row.maxskillvalue,
    hostile: row.hostile,
    effects: [1, 2, 3, 4].map((index) => ({
      effect: row[`effect${index}`],
      min: row[`effect${index}_min`],
      max: row[`effect${index}_max`],
    })),
    vsResist: row.vs_resist,
    buffId: row.buff_id,
    castingTime: row.castingtime,
    range: row.range,
    iconId: row.iconid,
    style: row.style,
    animations: {
      start: row.startanimation,
      charge: row.chargeanimation,
      cast: row.castanimation,
      end: row.endanimation,
    },
    visuals: {
      startVisual1: row.startvisual1,
      hitVisual1: row.hitvisual1,
    },
    sounds: {
      hit: row.hitsound,
      end: row.endsound,
    },
    zoneType: row.zonetype,
  };
}

function sortedNumericObject(entries) {
  return Object.fromEntries(
    [...entries].sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function addTableGeometryAssertions(collector, spec, evidence) {
  const { table, stateCounts, records } = evidence;
  const geometryPass =
    table.recordLength === spec.recordLength
    && table.columns.length === spec.columnCount
    && table.physicalRowCount === spec.physicalRows
    && table.rows.length === spec.activeRows
    && records.length === spec.activeRows;
  collector.add(
    'table.geometry',
    `table.${spec.id}.geometry`,
    `${spec.id} FRM/MYD geometry matches frozen recordLength, column count, physical rows, and active rows`,
    geometryPass,
    {
      recordLength: table.recordLength,
      columnCount: table.columns.length,
      physicalRows: table.physicalRowCount,
      activeRows: table.rows.length,
    },
  );
  collector.add(
    'table.geometry',
    `table.${spec.id}.state-census`,
    `${spec.id} physical state byte census matches frozen active/deleted distribution`,
    isDeepStrictEqual(
      sortedNumericObject(Object.entries(stateCounts)),
      sortedNumericObject(Object.entries(spec.stateCounts)),
    ),
    sortedNumericObject(Object.entries(stateCounts)),
  );
  const idColumnOffset = table.columns.find(
    (column) => column.name === spec.idColumn,
  )?.dataOffset;
  const uniqueIds = new Set(
    records.map((record) => record.row[spec.idColumn]),
  ).size;
  collector.add(
    'table.identity',
    `table.${spec.id}.unique-ids`,
    `${spec.id} has ${spec.uniqueIds} unique ${spec.idColumn} values`,
    idColumnOffset === spec.keyOffsets[spec.idColumn]
      && uniqueIds === spec.uniqueIds,
    {
      idColumn: spec.idColumn,
      idColumnOffset,
      uniqueIds,
    },
  );
  const keyOffsets = observedKeyOffsets(table, spec.keyOffsets);
  collector.add(
    'table.schema',
    `table.${spec.id}.key-offsets`,
    `${spec.id} key column offsets match frozen FRM metadata`,
    isDeepStrictEqual(keyOffsets, spec.keyOffsets),
    keyOffsets,
  );
  return keyOffsets;
}

function addDataTableEvidence(loaded, collector) {
  const itemLoaded = readTableWithState(
    loaded.get(TABLE_SPECS.item.frmInputId),
    loaded.get(TABLE_SPECS.item.mydInputId),
    TABLE_SPECS.item,
  );
  const zoneLoaded = readTableWithState(
    loaded.get(TABLE_SPECS.zoneData.frmInputId),
    loaded.get(TABLE_SPECS.zoneData.mydInputId),
    TABLE_SPECS.zoneData,
  );
  const artLoaded = readTableWithState(
    loaded.get(TABLE_SPECS.art.frmInputId),
    loaded.get(TABLE_SPECS.art.mydInputId),
    TABLE_SPECS.art,
  );

  const itemOffsets = addTableGeometryAssertions(
    collector,
    TABLE_SPECS.item,
    itemLoaded,
  );
  const zoneOffsets = addTableGeometryAssertions(
    collector,
    TABLE_SPECS.zoneData,
    zoneLoaded,
  );
  const artOffsets = addTableGeometryAssertions(
    collector,
    TABLE_SPECS.art,
    artLoaded,
  );

  collector.add(
    'table.item',
    'table.item.target-specs',
    'exactly 26 unique Item target rows are frozen with group coverage',
    TARGET_ITEM_SPECS.length === 26
      && new Set(TARGET_ITEM_SPECS.map((row) => row.itemId)).size === 26
      && EFFECT0_ITEMS.length === 7
      && ELEMENTAL_HEAL_ITEMS.length === 6
      && RESET_SKILL_ITEMS.length === 2
      && EFFECT40_ITEMS.length === 11,
    {
      total: TARGET_ITEM_SPECS.length,
      effect0: EFFECT0_ITEMS.length,
      elementalHeal: ELEMENTAL_HEAL_ITEMS.length,
      resetSkill: RESET_SKILL_ITEMS.length,
      effect40: EFFECT40_ITEMS.length,
    },
  );

  const itemById = new Map(
    itemLoaded.records.map((record) => [record.row.ItemID, record]),
  );
  const itemTargetEvidence = TARGET_ITEM_SPECS.map((spec) => {
    const record = itemById.get(spec.itemId) ?? null;
    const actual = record ? itemSnapshot(record, spec) : null;
    const pass = isDeepStrictEqual(actual, spec);
    collector.add(
      'table.item',
      `table.item.row.${spec.itemId}`,
      `Item ${spec.itemId} matches name/category/icon/item_proc_id/charge/proc fields/state`,
      pass,
      {
        expected: spec,
        actual,
      },
    );
    return {
      spec,
      actual,
      pass,
    };
  });
  collector.add(
    'table.item',
    'table.item.runtime-layout',
    'all 26 target Item rows have proc_category=4, proc_skill=0, and art_id_1/2/3=0',
    itemTargetEvidence.every(({ actual }) =>
      actual
      && actual.procCategory === 4
      && actual.procSkill === 0
      && actual.artId1 === 0
      && actual.artId2 === 0
      && actual.artId3 === 0),
    itemTargetEvidence.map(({ actual }) => ({
      itemId: actual?.itemId ?? null,
      procCategory: actual?.procCategory ?? null,
      procSkill: actual?.procSkill ?? null,
      artId1: actual?.artId1 ?? null,
      artId2: actual?.artId2 ?? null,
      artId3: actual?.artId3 ?? null,
    })),
  );
  const item1983 = itemTargetEvidence.find(
    ({ spec }) => spec.itemId === 1983,
  )?.actual;
  collector.add(
    'table.item',
    'table.item.unlimited-1983',
    'Item 1983 is War Cry of Battlefield with raw charge_maxcounter=-1, not a horse-summon book or 255',
    item1983?.nameKo === '전장의 함성'
      && item1983?.nameEn === 'War Cry of Battlefield'
      && item1983?.chargeMaxCounter === -1,
    item1983,
  );

  const zoneRows = zoneLoaded.records.map((record) => ({
    zoneId: record.row.ZoneID,
    type: record.row.Type,
    state: record.state,
  }));
  const typeCounts = sortedNumericObject(
    Object.entries(
      zoneRows.reduce((counts, row) => {
        counts[row.type] = (counts[row.type] ?? 0) + 1;
        return counts;
      }, {}),
    ),
  );
  const oddRowsSorted = zoneRows
    .filter((row) => (row.type & 1) !== 0)
    .map((row) => row.zoneId)
    .sort((left, right) => left - right);
  const typeOneIdsPhysical = zoneRows
    .filter((row) => row.type === 1)
    .map((row) => row.zoneId);
  const typeFiveIdsPhysical = zoneRows
    .filter((row) => row.type === 5)
    .map((row) => row.zoneId);
  const idsHash = sha256(zoneRows.map((row) => row.zoneId).join(','));
  const typedHash = sha256(
    zoneRows.map((row) => `${row.zoneId}:${row.type}`).join(','),
  );
  collector.add(
    'table.zoneData',
    'table.zoneData.type-census',
    'ZoneData has 43 type0, 2 type1, and 10 type5 rows, with 12 bit0=1 rows',
    zoneRows.length === ZONE_TARGET_SPEC.totalRows
      && isDeepStrictEqual(typeCounts, ZONE_TARGET_SPEC.typeCounts)
      && isDeepStrictEqual(oddRowsSorted, ZONE_TARGET_SPEC.oddRowsSorted),
    {
      typeCounts,
      oddRowsSorted,
    },
  );
  collector.add(
    'table.zoneData',
    'table.zoneData.type1-physical-order',
    'ZoneData type1 rows are exactly [120, 520] in physical order',
    isDeepStrictEqual(
      typeOneIdsPhysical,
      ZONE_TARGET_SPEC.typeOneIdsPhysical,
    ),
    typeOneIdsPhysical,
  );
  collector.add(
    'table.zoneData',
    'table.zoneData.type5-physical-order',
    'ZoneData type5 rows preserve the frozen ten-entry physical order',
    isDeepStrictEqual(
      typeFiveIdsPhysical,
      ZONE_TARGET_SPEC.typeFiveIdsPhysical,
    ),
    typeFiveIdsPhysical,
  );
  collector.add(
    'table.zoneData',
    'table.zoneData.hash.ids',
    'physical comma-joined ZoneID transcript hashes to the frozen digest',
    idsHash === ZONE_TARGET_SPEC.idsHash,
    idsHash,
  );
  collector.add(
    'table.zoneData',
    'table.zoneData.hash.typed',
    'physical comma-joined ZoneID:Type transcript hashes to the frozen digest',
    typedHash === ZONE_TARGET_SPEC.typedHash,
    typedHash,
  );

  collector.add(
    'table.art',
    'table.art.target-specs',
    'exactly 23 unique Art target rows cover all 26 Item item_proc_id values',
    TARGET_ART_SPECS.length === 23
      && new Set(TARGET_ART_SPECS.map((row) => row.artId)).size === 23
      && isDeepStrictEqual(
        TARGET_ART_SPECS.map((row) => row.artId).sort((a, b) => a - b),
        [...TARGET_ART_IDS],
      ),
    {
      count: TARGET_ART_SPECS.length,
      ids: TARGET_ART_SPECS.map((row) => row.artId),
    },
  );

  const artById = new Map(
    artLoaded.records.map((record) => [record.row.ArtID, record]),
  );
  const artTargetEvidence = TARGET_ART_SPECS.map((spec) => {
    const record = artById.get(spec.artId) ?? null;
    const actual = record ? artSnapshot(record) : null;
    const pass = isDeepStrictEqual(actual, spec);
    collector.add(
      'table.art',
      `table.art.row.${spec.artId}`,
      `Art ${spec.artId} matches frozen state, effect slots, hostile/zone/buff, timing, visual/sound, icon, style, and animation IDs`,
      pass,
      {
        expected: spec,
        actual,
      },
    );
    return {
      spec,
      actual,
      pass,
    };
  });

  const fireworkRows = artTargetEvidence
    .filter(({ spec }) => spec.group === 'effect0-firework')
    .map(({ actual }) => actual);
  collector.add(
    'table.art',
    'table.art.firework-startanimation-176',
    'all seven effect0 firework rows pin raw Art.startanimation=176 and zero charge/cast/end animation IDs; client playback remains open',
    fireworkRows.length === 7
      && fireworkRows.every(
        (row) =>
          row
          && row.animations.start === 176
          && row.animations.charge === 0
          && row.animations.cast === 0
          && row.animations.end === 0,
      ),
    {
      count: fireworkRows.length,
      startAnimation: fireworkRows.map((row) => row?.animations.start ?? null),
      chargeAnimation: fireworkRows.map(
        (row) => row?.animations.charge ?? null,
      ),
      castAnimation: fireworkRows.map((row) => row?.animations.cast ?? null),
      endAnimation: fireworkRows.map((row) => row?.animations.end ?? null),
      mappingStatus: 'open',
      playbackClaimed: false,
    },
  );

  const effect40Rows = artTargetEvidence
    .filter(({ spec }) => spec.group === 'effect40-buff23')
    .map(({ actual }) => actual);
  collector.add(
    'table.art',
    'table.art.effect40-castanimation-176',
    'all eleven effect40/buff23 rows pin startanimation=113, chargeanimation=114, castanimation=176; effect40 buff23 remains fail-closed',
    effect40Rows.length === 11
      && effect40Rows.every(
        (row) =>
          row
          && row.animations.start === 113
          && row.animations.charge === 114
          && row.animations.cast === 176
          && row.buffId === 23,
      ),
    {
      count: effect40Rows.length,
      startAnimation: effect40Rows.map((row) => row?.animations.start ?? null),
      chargeAnimation: effect40Rows.map(
        (row) => row?.animations.charge ?? null,
      ),
      castAnimation: effect40Rows.map((row) => row?.animations.cast ?? null),
      buffId: effect40Rows.map((row) => row?.buffId ?? null),
      runtimeStatus: 'fail-closed',
    },
  );

  const resetSkillAnimation = artTargetEvidence
    .filter(({ spec }) => spec.group === 'reset-skill')
    .map(({ actual }) => ({
      artId: actual?.artId ?? null,
      startAnimation: actual?.animations.start ?? null,
      chargeAnimation: actual?.animations.charge ?? null,
      castAnimation: actual?.animations.cast ?? null,
    }));
  collector.add(
    'table.art',
    'table.art.resetskill-animation-layout',
    'effect109 reset-skill rows preserve raw startanimation 128 for Art 10101 and 0 for Art 10102',
    isDeepStrictEqual(resetSkillAnimation, [
      {
        artId: 10101,
        startAnimation: 128,
        chargeAnimation: 0,
        castAnimation: 0,
      },
      {
        artId: 10102,
        startAnimation: 0,
        chargeAnimation: 0,
        castAnimation: 0,
      },
    ]),
    resetSkillAnimation,
  );

  collector.add(
    'table.art',
    'table.art.zone-gate-source',
    'all 23 target Art rows carry raw zonetype 1 or 3, producing runtime 0 or 2 without BadArt 0x17 for odd/even ZoneData.Type',
    TARGET_ART_SPECS.every(
      (spec) =>
        [1, 3].includes(spec.zoneType)
        && artZoneTypeFromDatabase(spec.zoneType) === spec.zoneType - 1,
    ),
    TARGET_ART_SPECS.map((spec) => ({
      artId: spec.artId,
      rawZoneType: spec.zoneType,
      runtimeZoneType:
        [1, 3].includes(spec.zoneType)
          ? spec.zoneType - 1
          : null,
    })),
  );

  return {
    tables: {
      item: {
        inputIds: [
          TABLE_SPECS.item.frmInputId,
          TABLE_SPECS.item.mydInputId,
        ],
        recordLength: itemLoaded.table.recordLength,
        columnCount: itemLoaded.table.columns.length,
        physicalRows: itemLoaded.table.physicalRowCount,
        activeRows: itemLoaded.table.rows.length,
        stateCounts: sortedNumericObject(
          Object.entries(itemLoaded.stateCounts),
        ),
        uniqueIds: new Set(
          itemLoaded.records.map((record) => record.row.ItemID),
        ).size,
        keyOffsets: itemOffsets,
        targetItems: TARGET_ITEM_SPECS.map((spec) => ({
          ...spec,
        })),
      },
      zoneData: {
        inputIds: [
          TABLE_SPECS.zoneData.frmInputId,
          TABLE_SPECS.zoneData.mydInputId,
        ],
        recordLength: zoneLoaded.table.recordLength,
        columnCount: zoneLoaded.table.columns.length,
        physicalRows: zoneLoaded.table.physicalRowCount,
        activeRows: zoneLoaded.table.rows.length,
        stateCounts: sortedNumericObject(
          Object.entries(zoneLoaded.stateCounts),
        ),
        uniqueIds: new Set(
          zoneLoaded.records.map((record) => record.row.ZoneID),
        ).size,
        keyOffsets: zoneOffsets,
        typeCounts,
        oddRowsSorted,
        typeOneIdsPhysical,
        typeFiveIdsPhysical,
        idsHash,
        typedHash,
        rowsPhysical: zoneRows,
      },
      art: {
        inputIds: [
          TABLE_SPECS.art.frmInputId,
          TABLE_SPECS.art.mydInputId,
        ],
        recordLength: artLoaded.table.recordLength,
        columnCount: artLoaded.table.columns.length,
        physicalRows: artLoaded.table.physicalRowCount,
        activeRows: artLoaded.table.rows.length,
        stateCounts: sortedNumericObject(
          Object.entries(artLoaded.stateCounts),
        ),
        uniqueIds: new Set(
          artLoaded.records.map((record) => record.row.ArtID),
        ).size,
        keyOffsets: artOffsets,
        targetArts: TARGET_ART_SPECS,
      },
    },
    targetRows: {
      items: itemTargetEvidence.map(({ spec, actual, pass }) => ({
        id: spec.itemId,
        pass,
        expected: spec,
        actual,
      })),
      arts: artTargetEvidence.map(({ spec, actual, pass }) => ({
        id: spec.artId,
        pass,
        expected: spec,
        actual,
      })),
      animations: {
        effect0StartAnimation176: {
          artIds: EFFECT0_ART_DEFINITIONS.map(([artId]) => artId),
          rawId: 176,
          status: 'raw-id-pinned-runtime-mapping-open',
          playbackClaimed: false,
        },
        effect40CastAnimation176: {
          artIds: EFFECT40_ART_DEFINITIONS.map(([artId]) => artId),
          rawStartAnimation: 113,
          rawChargeAnimation: 114,
          rawCastAnimation: 176,
          status: 'raw-id-pinned-runtime-mapping-open',
          runtimeLifecycle: 'fail-closed',
        },
      },
    },
  };
}

export function verifyInventoryEffectsEvidence() {
  const collector = createAssertionCollector();
  const loaded = new Map();
  for (const spec of INPUT_SPECS) {
    const result = readInput(spec);
    const pass =
      result.exists
      && result.buffer.length === spec.bytes
      && countLines(result.buffer) === spec.lines
      && sha256(result.buffer) === spec.sha256;
    collector.add(
      'dependency',
      `dependency.${spec.id}`,
      `${spec.logicalPath} exists as regular file and matches frozen bytes/lines/SHA-256`,
      pass,
      {
        exists: result.exists,
        bytes: result.buffer?.length ?? null,
        lines: result.buffer ? countLines(result.buffer) : null,
        sha256: result.buffer ? sha256(result.buffer) : null,
      },
    );
    if (result.exists) loaded.set(spec.id, result.buffer);
  }
  collector.add(
    'dependency',
    'dependency.input-set',
    'frozen input ids and logical paths are unique',
    new Set(INPUT_SPECS.map((spec) => spec.id)).size === INPUT_SPECS.length
      && new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size
        === INPUT_SPECS.length,
    {
      count: INPUT_SPECS.length,
      ids: INPUT_SPECS.map((spec) => spec.id),
    },
  );

  const zoned = loaded.get('zoned');
  if (!zoned) throw new Error('canonical zoned ELF input is unavailable');
  const elf = new Elf32Image(zoned, 'zoned');
  const decodedText = inspectDecodedText(elf);

  collector.add(
    'elf.header',
    'elf.header.type',
    'ELF type is ET_EXEC (2)',
    elf.type === TEXT_CENSUS_SPEC.type,
    elf.type,
  );
  collector.add(
    'elf.header',
    'elf.header.machine',
    'ELF machine is EM_386 (3)',
    elf.machine === TEXT_CENSUS_SPEC.machine,
    elf.machine,
  );
  collector.add(
    'elf.header',
    'elf.header.entry',
    'entry point is 0x0804a250',
    elf.entry === TEXT_CENSUS_SPEC.entry,
    hex(elf.entry),
  );
  collector.add(
    'elf.header',
    'elf.header.program-headers',
    'ELF has 6 program headers',
    elf.programHeaderCount === TEXT_CENSUS_SPEC.programHeaderCount,
    elf.programHeaderCount,
  );
  collector.add(
    'elf.header',
    'elf.header.section-headers',
    'ELF has 29 section headers',
    elf.sectionHeaderCount === TEXT_CENSUS_SPEC.sectionHeaderCount,
    elf.sectionHeaderCount,
  );
  collector.add(
    'elf.header',
    'elf.header.section-name-index',
    'section header string table index is 26',
    elf.sectionHeaderStringIndex
      === TEXT_CENSUS_SPEC.sectionHeaderStringIndex,
    elf.sectionHeaderStringIndex,
  );

  const loadSegments = elf.programHeaders.filter(
    (segment) => segment.type === 1,
  );
  collector.add(
    'elf.program-header',
    'elf.program-header.load-count',
    'exactly two PT_LOAD segments are present',
    loadSegments.length === 2,
    loadSegments.length,
  );
  collector.add(
    'elf.program-header',
    'elf.program-header.first-load',
    'first PT_LOAD maps file offset 0 to 0x08048000 with 1,172,706 executable bytes',
    isDeepStrictEqual(
      loadSegments[0],
      TEXT_CENSUS_SPEC.loadSegments[0],
    ),
    loadSegments[0] ?? null,
  );
  collector.add(
    'elf.program-header',
    'elf.program-header.second-load',
    'second PT_LOAD maps 0x08167000 data/bss and imports the frozen 398,884,032-byte memory image',
    isDeepStrictEqual(
      loadSegments[1],
      TEXT_CENSUS_SPEC.loadSegments[1],
    ),
    loadSegments[1] ?? null,
  );

  const sectionEvidence = SECTION_SPECS.map((spec) => {
    const summary = elf.sectionSummary(spec.name);
    const pass =
      summary.type === spec.type
      && summary.address === spec.address
      && summary.offset === spec.offset
      && summary.size === spec.size
      && summary.sha256 === spec.expectedSha256;
    collector.add(
      'elf.section',
      `elf.section.${spec.id}`,
      `${spec.name} type/address/offset/size/SHA-256 match frozen metadata`,
      pass,
      summary,
    );
    return {
      ...spec,
      addressHex: hex(spec.address),
      offsetHex: hex(spec.offset),
      observed: summary,
    };
  });

  collector.add(
    'elf.symbol',
    'elf.symbol.total-count',
    'symtab contains 3862 symbols including the null entry',
    elf.symbols.length === TEXT_CENSUS_SPEC.symbolCount,
    elf.symbols.length,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.text-function-count',
    '.text contains 2982 local function symbols with positive st_size',
    decodedText.functions.length === TEXT_CENSUS_SPEC.textFunctionCount,
    decodedText.functions.length,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.text-decode-count',
    'all 2982 .text functions decode without error',
    decodedText.decodeErrors.length === TEXT_CENSUS_SPEC.decodeErrorCount,
    {
      decoded: decodedText.functions.length - decodedText.decodeErrors.length,
      errors: decodedText.decodeErrors,
    },
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.instruction-count',
    '.text symbols decode to 301102 instructions',
    decodedText.instructionCount === TEXT_CENSUS_SPEC.instructionCount,
    decodedText.instructionCount,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.direct-call-count',
    '.text contains 19014 direct call instructions',
    decodedText.allCalls.length === TEXT_CENSUS_SPEC.directCallCount,
    decodedText.allCalls.length,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.function-spec-count',
    '27 frozen function symbols are declared for E170 inventory/effect closure',
    FUNCTION_SPECS.length === 27,
    FUNCTION_SPECS.length,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.function-spec-unique',
    'frozen function names and addresses are unique',
    new Set(FUNCTION_SPECS.map((spec) => spec.name)).size
      === FUNCTION_SPECS.length
      && new Set(FUNCTION_SPECS.map((spec) => spec.addressHex)).size
        === FUNCTION_SPECS.length,
    {
      count: FUNCTION_SPECS.length,
      names: FUNCTION_SPECS.map((spec) => spec.name),
    },
  );

  const spanEvidence = FUNCTION_SPECS.map((spec) => {
    const matches = elf.symbolByName.get(spec.name) ?? [];
    const symbol = matches.length === 1 ? matches[0] : null;
    const expectedAddress = hexToInt(spec.addressHex);
    let spanBytes = null;
    let decodeError = null;
    let instructions = [];
    if (symbol) {
      try {
        spanBytes = elf.readVirtual(symbol.value, spec.spanSize);
        instructions = decodeFunction(elf, symbol);
      } catch (error) {
        decodeError = error?.message ?? String(error);
      }
    }
    const spanHash = spanBytes ? sha256(spanBytes) : null;
    const decodedBytes = instructions.reduce(
      (total, instruction) => total + instruction.size,
      0,
    );
    const spanPass =
      symbol !== null
      && symbol.value === expectedAddress
      && symbol.size === spec.spanSize
      && spanBytes?.length === spec.spanSize
      && spanHash === spec.spanSha256;
    collector.add(
      'elf.span',
      `elf.span.${spec.name}`,
      `${spec.name} symbol address/st_size/spanSize/span SHA-256 match frozen spec`,
      spanPass,
      {
        symbolMatches: matches.length,
        addressHex: symbol ? hex(symbol.value) : null,
        stSize: symbol?.size ?? null,
        spanSize: spanBytes?.length ?? null,
        spanSha256: spanHash,
      },
    );
    const decodePass =
      decodeError === null
      && instructions.length > 0
      && decodedBytes === spec.spanSize
      && instructions[instructions.length - 1].va
        + instructions[instructions.length - 1].size
        === expectedAddress + spec.spanSize;
    collector.add(
      'elf.decode',
      `elf.decode.${spec.name}`,
      `${spec.name} decodes byte-exactly across st_size`,
      decodePass,
      {
        instructions: instructions.length,
        decodedBytes,
        decodeError,
      },
    );
    const transcript = instructions
      .map(
        (instruction) =>
          `${hex(instruction.va)}:${instruction.bytes}:${instruction.text}\n`,
      )
      .join('');
    return {
      name: spec.name,
      address: spec.addressHex,
      stSize: spec.spanSize,
      spanSize: spec.spanSize,
      spanSha256: spanHash,
      expectedSpanSha256: spec.spanSha256,
      instructionCount: instructions.length,
      decodedBytes,
      transcriptSha256: sha256(transcript),
      decodeError,
      instructions: instructions.map((instruction) => ({
        va: hex(instruction.va),
        bytes: instruction.bytes,
        text: instruction.text,
      })),
    };
  });

  const constantEvidence = CONSTANT_SPECS.map((spec) => {
    const address = hexToInt(spec.addressHex);
    const width = spec.rawHex.length / 2;
    const bytes = elf.readVirtual(address, width);
    const rawHex = bytes.toString('hex');
    let observedValue;
    if (spec.kind === 'f32') {
      observedValue = bytes.readFloatLE(0);
    } else if (spec.kind === 'f64') {
      observedValue = bytes.readDoubleLE(0);
    } else if (spec.kind === 'u32[7]') {
      observedValue = Array.from({ length: 7 }, (_, index) =>
        hex(bytes.readUInt32LE(index * 4)));
    } else {
      throw new Error(`unsupported E170 constant kind: ${spec.kind}`);
    }
    const valuePass = Array.isArray(spec.value)
      ? isDeepStrictEqual(observedValue, spec.value)
      : Object.is(observedValue, spec.value);
    const pass = rawHex === spec.rawHex && valuePass;
    collector.add(
      'elf.constant',
      `elf.constant.${spec.id}`,
      `${spec.id} raw bytes and ${spec.kind} value match the frozen constant`,
      pass,
      {
        address: hex(address),
        rawHex,
        observedValue,
        expectedValue: spec.value,
      },
    );
    return {
      id: spec.id,
      address: hex(address),
      kind: spec.kind,
      width,
      rawHex,
      value: observedValue,
    };
  });

  const stringEvidence = STRING_SPECS.map((spec) => {
    const address = hexToInt(spec.addressHex);
    const bytes = elf.readVirtual(address, spec.bytes);
    const rawSha256 = sha256(bytes);
    const text = bytes.toString('latin1');
    const tokenMatches = Object.fromEntries(
      spec.requiredTokens.map((token) => [token, text.includes(token)]),
    );
    const pass =
      bytes.length === spec.bytes
      && rawSha256 === spec.sha256
      && Object.values(tokenMatches).every(Boolean);
    collector.add(
      'elf.string',
      `elf.string.${spec.id}`,
      `${spec.id} length/SHA-256 and SQL tokens (${spec.requiredTokens.join(', ')}) match`,
      pass,
      {
        address: hex(address),
        bytes: bytes.length,
        sha256: rawSha256,
        tokenMatches,
      },
    );
    return {
      id: spec.id,
      address: hex(address),
      bytes: bytes.length,
      sha256: rawSha256,
      requiredTokens: [...spec.requiredTokens],
      tokenMatches,
      sqlSha256: sha256(text.replace(/\0+$/u, '')),
      prefix: text.slice(0, 120),
    };
  });

  const anchorEvidence = BYTE_ANCHOR_SPECS.map((spec) => {
    const address = hexToInt(spec.addressHex);
    const bytesHex = elf
      .readVirtual(address, spec.bytes.length / 2)
      .toString('hex');
    collector.add(
      'elf.anchor',
      `elf.anchor.${spec.id}`,
      `${spec.id} exact instruction bytes at ${hex(address)}`,
      bytesHex === spec.bytes,
      {
        address: hex(address),
        bytesHex,
        expectedBytesHex: spec.bytes,
      },
    );
    return {
      id: spec.id,
      address: hex(address),
      bytesHex,
      expectedBytesHex: spec.bytes,
      pass: bytesHex === spec.bytes,
    };
  });

  const callEvidence = CALL_EDGE_SPECS.map((spec, index) => {
    const site = hexToInt(spec.siteHex);
    const sourceMatches = elf.symbolByName.get(spec.caller) ?? [];
    const source = sourceMatches.length === 1 ? sourceMatches[0] : null;
    const targetMatches = elf.symbolByName.get(spec.targetName) ?? [];
    const target = targetMatches.length === 1 ? targetMatches[0] : null;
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
      && decoded.relativeTarget === target.value
      && elf.symbolByAddress.get(target.value)?.name === spec.targetName;
    collector.add(
      'elf.call',
      `elf.call.${String(index).padStart(3, '0')}.${spec.caller}->${spec.targetName}`,
      `${spec.caller} calls ${spec.targetName} at ${hex(site)}`,
      pass,
      {
        caller: spec.caller,
        callerAddress: source ? hex(source.value) : null,
        site: hex(site),
        target: target ? hex(target.value) : null,
        targetName: spec.targetName,
        bytes: actualBytes.toString('hex'),
        expectedBytes: expectedBytes.toString('hex'),
      },
    );
    return {
      caller: spec.caller,
      site: hex(site),
      target: target ? hex(target.value) : null,
      targetName: spec.targetName,
      bytes: actualBytes.toString('hex'),
      decodedTarget: hex(decoded.relativeTarget ?? 0),
      pass,
    };
  });

  collector.add(
    'elf.call',
    'elf.call.spec-set',
    '63 direct call edges have unique caller/site pairs and resolve to live .text targets',
    CALL_EDGE_SPECS.length === 63
      && new Set(
        CALL_EDGE_SPECS.map((spec) => `${spec.caller}:${spec.siteHex}`),
      ).size === CALL_EDGE_SPECS.length
      && callEvidence.every((entry) => entry.pass),
    {
      count: CALL_EDGE_SPECS.length,
      unique: new Set(
        CALL_EDGE_SPECS.map((spec) => `${spec.caller}:${spec.siteHex}`),
      ).size,
      passing: callEvidence.filter((entry) => entry.pass).length,
    },
  );

  const dataEvidence = addDataTableEvidence(loaded, collector);

  const models = runE170Models();
  const modelExpectationRows = modelExpectations(models);
  for (const expectation of modelExpectationRows) {
    const pass = isDeepStrictEqual(
      expectation.actual,
      expectation.expected,
    );
    collector.add(
      expectation.area,
      expectation.id,
      `${expectation.id} equals frozen expectation ${JSON.stringify(expectation.expected)}`,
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
  const modelAssertions = assertions.length - staticAssertions;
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
    modelAssertions,
    areas,
    assertions,
  };

  return {
    status: 'static-table-and-model-verified',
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
      elfHeader: {
        type: elf.type,
        machine: elf.machine,
        entry: hex(elf.entry),
        programHeaderCount: elf.programHeaderCount,
        sectionHeaderCount: elf.sectionHeaderCount,
        sectionHeaderStringIndex: elf.sectionHeaderStringIndex,
        symbolCount: elf.symbols.length,
      },
      programHeaders: elf.programHeaders,
      sections: sectionEvidence,
      symbols: {
        total: elf.symbols.length,
        textFunctions: decodedText.functions.length,
        decodedTextFunctions:
          decodedText.functions.length - decodedText.decodeErrors.length,
        instructions: decodedText.instructionCount,
        directCalls: decodedText.allCalls.length,
        decodeErrors: decodedText.decodeErrors,
      },
      spans: spanEvidence,
      constants: constantEvidence,
      strings: stringEvidence,
      anchors: anchorEvidence,
      calls: callEvidence,
      tables: dataEvidence.tables,
      targetRows: dataEvidence.targetRows,
    },
    modelEvidence: {
      constants: MODEL_CONSTANTS,
      models,
      expectationCount: modelExpectationRows.length,
      effect40StaticContract: EFFECT40_STATIC_CONTRACT,
      e153HitpointCorrection: E153_HITPOINT_CORRECTION,
      dataAnomalies: DATA_ANOMALIES,
    },
    verification,
    readonlyBoundary: READONLY_BOUNDARY,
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

function buildSchemaDocument(evidence) {
  const tables = evidence.staticEvidence.tables;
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
      sections: SECTION_SPECS.length,
      functionSpans: FUNCTION_SPECS.length,
      constants: CONSTANT_SPECS.length,
      sqlStrings: STRING_SPECS.length,
      byteAnchors: BYTE_ANCHOR_SPECS.length,
      directCallEdges: CALL_EDGE_SPECS.length,
      dataTables: 3,
      tableRows: {
        item: tables.item.activeRows,
        zoneData: tables.zoneData.activeRows,
        art: tables.art.activeRows,
      },
      targetItemRows: TARGET_ITEM_SPECS.length,
      targetArtRows: TARGET_ART_SPECS.length,
      zoneRows: ZONE_TARGET_SPEC.totalRows,
      modelFixtures: evidence.modelEvidence.expectationCount,
      residuals: RESIDUALS.length,
    },
    assertionContract: {
      areas: evidence.verification.areas,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      assertionsCount: evidence.verification.assertionsCount,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
    },
    animationContract: {
      effect0StartAnimationRawId: 176,
      effect0RowCount: EFFECT0_ITEMS.length,
      effect40CastAnimationRawId: 176,
      effect40RowCount: EFFECT40_ITEMS.length,
      rawTableIdsPinned: true,
      clientResolverClosed: false,
      playbackClosed: false,
      timelinePhases500_1000_2100Closed: false,
    },
    residualContract: {
      ids: RESIDUALS.map((entry) => entry.id),
      expectedCount: RESIDUALS.length,
      allStatus: 'open',
      closingResidualsAllowed: false,
    },
    artifactContract: {
      exactFiles: [...ARTIFACT_NAMES],
      contentFiles: [...CONTENT_ARTIFACT_NAMES],
      manifestFile: 'manifest.json',
      manifestSelfExcluded: true,
      manifestPinsContentFilesOnly: true,
      canonicalJson: {
        keyOrder: 'recursive-ascending',
        indent: 2,
        trailingLf: true,
      },
      directoryPolicy: {
        exactSet: true,
        rejectsMissingEntries: true,
        rejectsExtraEntries: true,
        rejectsDirectoriesAndNonRegularEntries: true,
        rejectsSymlinksAndJunctions: true,
      },
    },
  };
}

function buildContractDocument(evidence) {
  const tables = evidence.staticEvidence.tables;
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
      included: [
        'Item/ZoneData/Art canonical FRM+MYD geometry, state census, key offsets, and exact 26 Item + 23 Art target rows',
        'Item-to-proc Art routing and runtime proc_category/zonetype subtraction plus packet/zone gates',
        'DoUpItemCast, player_item_cast_success_ended, scroll/non-scroll stack/charge mutation, save suppression, and shortcut notification ordering',
        'calc_general_hitpoint E153 interpolation correction, dice/resistance, heal/damage/mana-burn/reset-skill models',
        'effect40/buff23 fail-closed boundary and effect0 firework presentation ID freeze',
      ],
      reusedPriorClosures: {
        E153:
          'skill effect dispatch, damage/healing numeric primitives, and HP/MP/SP resource baseline retained as frozen input',
        E164:
          'combat cast lifecycle, target dispatch, direct HP/damage and growth closures retained as frozen input',
        E161:
          'canonical ELF32 decoder, section census, deterministic JSON, and exact-set verifier primitives',
      },
      notClaimed: [
        'live server MySQL contents, concurrent mutations, caller-supplied out-of-range packet categories, or RNG execution',
        'client animation resource resolution for Art.startanimation=176, skeletal/particle playback, or 500/1000/2100 ms stage scheduling',
        'complete event/target runtime playback beyond the frozen E153/E164 static dispatch contract',
        'effect40/buff23 duration, save, reconnect, replacement, dismount, or summon_horse runtime lifecycle',
        'x87 NaN/unordered/rounding-mode equivalence for every edge input',
        'Web product integration, inventory discard/delete UI wiring, or 1:1 completion',
      ],
    },
    sourceModel: {
      canonicalBinary: 'server/home/game/newworld/zoned/zoned',
      format: 'ELF32 little-endian ET_EXEC EM_386',
      entry: '0x0804a250',
      symbolCount: TEXT_CENSUS_SPEC.symbolCount,
      textFunctionCount: TEXT_CENSUS_SPEC.textFunctionCount,
      decodedInstructions: TEXT_CENSUS_SPEC.instructionCount,
      directCalls: TEXT_CENSUS_SPEC.directCallCount,
      selectedFunctionSpans: FUNCTION_SPECS.length,
      exactByteAnchors: BYTE_ANCHOR_SPECS.length,
      directCallEdges: CALL_EDGE_SPECS.length,
      sqlStrings: STRING_SPECS.length,
    },
    dataTables: {
      item: {
        inputs: ['Item.frm', 'Item.MYD'],
        recordLength: TABLE_SPECS.item.recordLength,
        columns: TABLE_SPECS.item.columnCount,
        physicalRows: TABLE_SPECS.item.physicalRows,
        activeRows: TABLE_SPECS.item.activeRows,
        stateCounts: TABLE_SPECS.item.stateCounts,
        uniqueIds: TABLE_SPECS.item.uniqueIds,
        keyOffsets: TABLE_SPECS.item.keyOffsets,
        observedTargetRows: tables.item.targetItems.length,
      },
      zoneData: {
        inputs: ['ZoneData.frm', 'ZoneData.MYD'],
        recordLength: TABLE_SPECS.zoneData.recordLength,
        columns: TABLE_SPECS.zoneData.columnCount,
        physicalRows: TABLE_SPECS.zoneData.physicalRows,
        activeRows: TABLE_SPECS.zoneData.activeRows,
        stateCounts: TABLE_SPECS.zoneData.stateCounts,
        uniqueIds: TABLE_SPECS.zoneData.uniqueIds,
        keyOffsets: TABLE_SPECS.zoneData.keyOffsets,
        typeCounts: ZONE_TARGET_SPEC.typeCounts,
        oddRowsSorted: ZONE_TARGET_SPEC.oddRowsSorted,
        typeOneIdsPhysical: ZONE_TARGET_SPEC.typeOneIdsPhysical,
        typeFiveIdsPhysical: ZONE_TARGET_SPEC.typeFiveIdsPhysical,
        idsHash: ZONE_TARGET_SPEC.idsHash,
        typedHash: ZONE_TARGET_SPEC.typedHash,
      },
      art: {
        inputs: ['Art.frm', 'Art.MYD'],
        recordLength: TABLE_SPECS.art.recordLength,
        columns: TABLE_SPECS.art.columnCount,
        physicalRows: TABLE_SPECS.art.physicalRows,
        activeRows: TABLE_SPECS.art.activeRows,
        stateCounts: TABLE_SPECS.art.stateCounts,
        uniqueIds: TABLE_SPECS.art.uniqueIds,
        keyOffsets: TABLE_SPECS.art.keyOffsets,
        observedTargetRows: tables.art.targetArts.length,
      },
    },
    tableNormalization: {
      procCategory:
        'read_itembase_table selects proc_category-1; all 26 target Item rows store raw 4 and therefore reach DoUpItemCast with runtime category 3.',
      artZoneType:
        'read_art_table selects zonetype-1; raw 1/2/3 become runtime 0/1/2. Runtime 1 requires ZoneData.Type bit0=1, runtime 2 requires bit0=0, failure is BadArt 0x17.',
      itemProcRouting:
        'The target items store their Art ID in Item.item_proc_id; Item.art_id_1/2/3 are zero for all 26 rows and must not be treated as the active routing field.',
      chargeWord:
        'Item.charge_maxcounter is signed in the FRM row and copied to a runtime int16; Item 1983 raw -1 becomes word 0xffff.',
    },
    effectDispatchAndGates: {
      itemCastPacketGate:
        'DoUpItemCast accepts public packet categories 0..7; every target item has runtime proc_category 3, so the strict target gate is packet category 5..7.',
      runtimeProcTwo:
        'Runtime item_proc_category 2 requires packet category 5 only.',
      runtimeProcThree:
        'Runtime item_proc_category 3 requires packet category 5, 6, or 7; category 4 or 8 is rejected.',
      artZoneGate:
        'Art runtime zonetype 0 is unrestricted; runtime 1 requires odd ZoneData.Type bit0; runtime 2 requires even bit0; rejection calls BadArt 0x17.',
      targetGroups: {
        effect0Firework: {
          items: EFFECT0_ITEMS.map((row) => row.itemId),
          arts: EFFECT0_ITEMS.map((row) => row.artId),
          effectSlots: [0, 0, 0, 0],
          note:
            'All four effect slots are zero; raw min/max payload on zero-effect slots is inert.',
        },
        effect1AndEffect24: {
          rows: [
            { itemIds: [41048, 41049], artId: 832 },
            { itemIds: [41050, 41051], artId: 4672 },
            { itemIds: [41052, 41053], artId: 1512 },
          ],
          note:
            'Hostile Art 832 and 4672 preserve negative interpolation bounds; zero-effect slots retain nonzero raw bounds but are not dispatched.',
        },
        effect109ResetSkill: {
          rows: [
            { itemId: 1984, artId: 10101 },
            { itemId: 50261, artId: 10102 },
          ],
          runtimeLifecycle: 'static-model-only',
        },
        effect40Buff23: {
          itemCount: EFFECT40_ITEMS.length,
          artIds: EFFECT40_ITEMS.map((row) => row.artId),
          entry:
            'do_buff_effect_summonhorse requires non-null caster/victim/art, effect index 0..3, extra 0..0x10, and nonzero effectMin[index]; min=0 early-returns.',
          runtimeLifecycle: 'fail-closed',
          errorCode: E170_ERROR_CODES.EFFECT40_BUFF23_UNCLOSED,
          blockers: [
            'buff duration and replacement',
            'save and reconnect restore',
            'dismount/removal lifecycle',
            'complete summon_horse downstream behavior',
          ],
        },
      },
    },
    consumptionStateMachine: {
      scrollCategory9:
        'Runtime path is scroll: packet 5/6/7 maps notification category 3/4/5; last stack count=1 clears the slot and identity, otherwise stack decrements by one; packet 6 notifies slot+1 while other packets notify the original slot.',
      scrollSessionEffects:
        'With session: DoDeletePlayerItem -> optional set_and_send_change_shortcutlist_item when shortcut identity != 0 -> request_save_player_item. Without session: only request_save_player_item is emitted.',
      nonScrollCategory13:
        'Signed int16 charge > 0 decrements by one and emits DoChangeItemCharge only with session; charge <= 0 is unchanged.',
      unlimitedSentinel:
        'Save is suppressed only when the int16 charge equals -1 (word 0xffff), matching sign-extended imm8 0xff. Raw u16 0x00ff is 255, decrements to 254, and is saved.',
      emptySlot:
        'Missing player/slot/item returns 0 with no mutation, notification, or save.',
      downstreamOrder:
        'Consumption executes only from player_item_cast_success_ended after component cast success in DoUpItemCast, or at cast_body completion when the caster kind mask is 2; subsequent failures do not refund cast resources or roll back item consumption.',
    },
    numericModels: {
      hitpointCorrection: E153_HITPOINT_CORRECTION,
      resistDiceTable: {
        1: 'dice(17, 5)',
        2: 'dice(25, 3)',
        3: 'dice(14, 6)',
        4: 'dice(20, 4)',
        5: 'dice(33, 2)',
        6: 'dice(25, 3)',
        7: 'dice(33, 2)',
      },
      dice:
        'Each term is nearest-even(((raw * sides) / 2^31) + 1), with raw in 0..2147483647; zero n or sides returns 0.',
      healdmg:
        'Hostile path applies PVX truncation, optional resistance, target HP cap, siege multiplier in x87/f64 order, battle action/event codes, then general_hp_damage; friendly path caps healing to missing HP.',
      manaburn:
        'Mana delta is clamped to [0,maxMana]; NPC hostile memory hate uses trunc(get_standard_hate_value(level) * 0.5), where standard hate is level^1.5 * 0.4.',
      resetskill:
        'Successful player reset zeroes 80 skill entries, copies skill points, preserves level/exp/HP/MP/SP/gold, costs zero gold, and emits the frozen save/send call order.',
      effect40:
        'Entry gates and call sites are frozen, but modelEffect40SummonHorse intentionally throws E170_EFFECT40_BUFF23_UNCLOSED beyond min=0 early return.',
    },
    animationBoundary: {
      effect0FireworkStartAnimation: {
        rawField: 'Art.startanimation',
        rawColumnOffset: 144,
        rawId: 176,
        artIds: EFFECT0_ITEMS.map((row) => row.artId),
        chargeAnimationIds: EFFECT0_ITEMS.map(() => 0),
        castAnimationIds: EFFECT0_ITEMS.map(() => 0),
        endAnimationIds: EFFECT0_ITEMS.map(() => 0),
        clientMappingStatus: 'open',
        clientAssetResolver: null,
        clientEventMapping: null,
        playbackStatus: 'open',
        statement:
          'startanimation=176 is pinned only as a raw 16-bit Art table value on the seven effect0 fireworks. E170 does not map the numeric ID to a character/item animation, resource, event, or timeline by analogy.',
      },
      effect40CastAnimation: {
        rawField: 'Art.castanimation',
        rawColumnOffset: 148,
        rawId: 176,
        artIds: EFFECT40_ITEMS.map((row) => row.artId),
        startAnimationIds: EFFECT40_ITEMS.map(() => 113),
        chargeAnimationIds: EFFECT40_ITEMS.map(() => 114),
        note:
          'The eleven effect40/buff23 rows use castanimation=176, not startanimation=176; keep the two fields separate.',
      },
      timelineStages: {
        mentionedDurationsMs: [500, 1000, 2100],
        status: 'open',
        evidence:
          'No evidence-backed 500/1000/2100 ms stage schedule is frozen in E170; no phase mapping or playback order is claimed.',
      },
      eventAndTargetModel: {
        staticTargetDispatchBaseline: 'E164',
        runtimeEventPlaybackStatus: 'open',
        targetSelectionRuntimeStatus: 'open',
        statement:
          'E153/E164 static dispatch remains the implementation baseline; live event emission, target selection, and client playback are not closed by E170.',
      },
    },
    implementationRequirements: [
      'Use item_proc_id (not Item.art_id_1/2/3) to route the 26 target items, then apply raw proc_category-1 before packet gating.',
      'Keep scroll category9 and non-scroll category13 consumption branches separate, including raw 0x00ff != int16 0xffff and session-dependent notifications.',
      'Preserve Art negative interpolation bounds and ignore min/max payloads in zero-effect slots.',
      'Apply Art raw zonetype-1 and ZoneData.Type bit0; return BadArt 0x17 on mismatch.',
      'Keep effect40/buff23 fail-closed until lifecycle evidence closes; do not ship a guessed summon-horse implementation.',
      'Do not treat Art.startanimation=176 as playback evidence. Wire no client animation/timeline until the resolver, asset, event, and 500/1000/2100 ms stage evidence is located.',
      'Any Web integration must cite E170 plus E153/E164/E161 and add runtime differential fixtures before claiming equivalence.',
    ],
    acceptance: {
      staticEvidence:
        `${evidence.verification.staticAssertions} static assertions cover dependencies, ELF census, ${FUNCTION_SPECS.length} spans, ${CONSTANT_SPECS.length} constants, ${STRING_SPECS.length} SQL strings, ${BYTE_ANCHOR_SPECS.length} anchors, ${CALL_EDGE_SPECS.length} calls, and Item/ZoneData/Art row evidence`,
      modelEvidence:
        `${evidence.verification.modelAssertions} deterministic model assertions pass with failed=0`,
      artifactEvidence:
        'five exact canonical JSON files double-write and byte-read back',
      residuals: 'E170-R01..E170-R07 remain open; presentation/timeline/event/target runtime is not claimed',
    },
    reviewBlockers: [
      {
        id: 'RB-01',
        topic: 'Art.startanimation=176 client mapping',
        status: 'open',
        conclusion:
          'Only raw ID 176 is proven; original resolver contract, character/item event, resource asset, and playback remain unlocated.',
      },
      {
        id: 'RB-02',
        topic: 'Art 500/1000/2100 ms stage timeline',
        status: 'open',
        conclusion:
          'No static E170 evidence closes these stage boundaries or their event ordering.',
      },
      {
        id: 'RB-03',
        topic: 'Event/target runtime model',
        status: 'open',
        conclusion:
          'E164 static dispatch is retained, but event playback and live target selection are not runtime-closed.',
      },
    ],
    functionInventory: FUNCTION_SPECS.map((spec) => ({
      name: spec.name,
      address: spec.addressHex,
      spanSize: spec.spanSize,
      spanSha256: spec.spanSha256,
    })),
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
      e153:
        'skill effect dispatch and numeric/resource baseline retained as frozen inputs; hitpoint interpolation omission corrected by E170 model',
      e164:
        'combat cast lifecycle, damage/HP, target dispatch, and growth baseline retained as frozen inputs',
      e161: 'canonical ELF decoder, section census, and artifact primitives retained as frozen input',
    },
    staticEvidence: evidence.staticEvidence,
    modelEvidence: evidence.modelEvidence,
    animationBoundary: {
      effect0StartAnimation176: {
        rawId: 176,
        artIds: EFFECT0_ITEMS.map((row) => row.artId),
        clientResolverClosed: false,
        playbackClosed: false,
      },
      effect40CastAnimation176: {
        rawId: 176,
        artIds: EFFECT40_ITEMS.map((row) => row.artId),
        startAnimationIds: EFFECT40_ITEMS.map(() => 113),
        chargeAnimationIds: EFFECT40_ITEMS.map(() => 114),
        runtimeLifecycle: 'fail-closed',
      },
      timeline500_1000_2100Ms: {
        closed: false,
        evidence: [],
      },
      eventAndTargetRuntime: {
        staticBaseline: 'E164',
        runtimeClosed: false,
      },
    },
    verification: {
      assertionsCount: evidence.verification.assertionsCount,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      failedAssertionIds: evidence.verification.failedAssertionIds,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      areas: evidence.verification.areas,
      assertions: evidence.verification.assertions,
    },
    readonlyBoundary: evidence.readonlyBoundary,
  };
}

function buildResidualsDocument() {
  const residuals = jsonValue(RESIDUALS);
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
      open: residuals.filter((entry) => entry.status === 'open').length,
      closed: residuals.filter((entry) => entry.status !== 'open').length,
    },
    allOpen: residuals.every((entry) => entry.status === 'open'),
    openIds: residuals
      .filter((entry) => entry.status === 'open')
      .map((entry) => entry.id),
    residuals,
    boundary:
      'E170-R01..E170-R07 全部保持 open；静态表格、ELF、消耗状态机与确定性模型不关闭运行态、动画映射/播放、effect40 生命周期、x87、Web 接入或全量物品枚举残余。',
  };
}

function buildManifest(evidence, files) {
  const roles = {
    'schema.json': 'canonical E170 schema, counts, assertion and animation boundary',
    'contract.json':
      'frozen E170 inventory table, effect dispatch, consumption state machine and numeric contract',
    'evidence.json':
      'canonical ELF, SQL, FRM/MYD row, model and assertion evidence',
    'residuals.json': 'canonical E170-R01..R07 all-open residual register',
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
      sections: evidence.staticEvidence.sections.length,
      functionSpans: evidence.staticEvidence.spans.length,
      constants: evidence.staticEvidence.constants.length,
      sqlStrings: evidence.staticEvidence.strings.length,
      byteAnchors: evidence.staticEvidence.anchors.length,
      directCalls: evidence.staticEvidence.calls.length,
      itemRows: evidence.staticEvidence.tables.item.activeRows,
      zoneDataRows: evidence.staticEvidence.tables.zoneData.activeRows,
      artRows: evidence.staticEvidence.tables.art.activeRows,
      targetItems: evidence.staticEvidence.tables.item.targetItems.length,
      targetArts: evidence.staticEvidence.tables.art.targetArts.length,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter((entry) => entry.status === 'open').length,
    },
    animationSummary: {
      effect0StartAnimationRawId: 176,
      effect0Count: EFFECT0_ITEMS.length,
      effect40CastAnimationRawId: 176,
      effect40Count: EFFECT40_ITEMS.length,
      clientMapping: 'open',
      timeline500_1000_2100Ms: 'open',
      eventTargetRuntime: 'open',
      playbackClaimed: false,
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

function createBundle(evidence = verifyInventoryEffectsEvidence()) {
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
      if (!buffer) throw new Error(`E170 bundle missing ${name}`);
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
    throw new Error('E170 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E170 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E170 manifest self-exclusion mismatch');
  }
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E170 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`E170 bundle invalid buffer ${name}`);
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
      throw new Error(`E170 manifest pin mismatch for ${name}`);
    }
  }
  const scriptPin = filePin(fs.readFileSync(scriptPath));
  if (
    manifest.script?.bytes !== scriptPin.bytes
    || manifest.script?.lines !== scriptPin.lines
    || manifest.script?.sha256 !== scriptPin.sha256
  ) {
    throw new Error('E170 manifest script pin mismatch');
  }
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions
      !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds
      !== evidence.verification.assertionsCount
  ) {
    throw new Error('E170 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E170 residuals must all stay open');
  }
  const r02 = bundle.residualsDocument.residuals.find(
    (entry) => entry.id === 'E170-R02',
  );
  if (
    !r02
    || !String(r02.question).includes('startanimation=176')
    || !String(r02.blocker).includes('raw IDs only')
  ) {
    throw new Error('E170-R02 animation mapping boundary missing');
  }
  if (
    bundle.schemaDocument.assertionContract.assertionsCount
      !== evidence.verification.assertionsCount
    || bundle.schemaDocument.inventoryContract.functionSpans
      !== FUNCTION_SPECS.length
    || bundle.schemaDocument.inventoryContract.byteAnchors
      !== BYTE_ANCHOR_SPECS.length
    || bundle.schemaDocument.inventoryContract.targetItemRows
      !== TARGET_ITEM_SPECS.length
    || bundle.schemaDocument.inventoryContract.targetArtRows
      !== TARGET_ART_SPECS.length
  ) {
    throw new Error('E170 schema/evidence inventory mismatch');
  }
  if (
    bundle.contractDocument.animationBoundary
      ?.effect0FireworkStartAnimation?.clientMappingStatus !== 'open'
    || bundle.contractDocument.animationBoundary
      ?.effect0FireworkStartAnimation?.playbackStatus !== 'open'
    || bundle.contractDocument.animationBoundary
      ?.timelineStages?.status !== 'open'
    || bundle.contractDocument.animationBoundary
      ?.eventAndTargetModel?.runtimeEventPlaybackStatus !== 'open'
  ) {
    throw new Error('E170 animation/timeline/event boundary mismatch');
  }
  if (
    evidence.staticEvidence.targetRows.items.length !== 26
    || evidence.staticEvidence.targetRows.arts.length !== 23
    || evidence.staticEvidence.tables.zoneData.activeRows !== 55
    || evidence.staticEvidence.tables.art.targetArts.length !== 23
  ) {
    throw new Error('E170 table evidence census mismatch');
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
    animationBoundary: {
      effect0StartAnimationRawId: 176,
      effect0Count: EFFECT0_ITEMS.length,
      clientMapping: 'open',
      timeline500_1000_2100Ms: 'open',
      eventTargetRuntime: 'open',
      playbackClaimed: false,
    },
  };
}

export function verifyInventoryEffectsOutputArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const evidence = verifyInventoryEffectsEvidence();
  const bundle = createBundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeInventoryEffectsArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const firstEvidence = verifyInventoryEffectsEvidence();
  const firstBundle = createBundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyInventoryEffectsEvidence();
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
    '  --verify       verify frozen inputs, FRM/MYD rows, deterministic models, and exact five-file output',
    '  --write        double-write the exact five-file E170 set and byte-read back both passes',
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
      ? writeInventoryEffectsArtifacts({ outputDirectory })
      : verifyInventoryEffectsOutputArtifacts({ outputDirectory });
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

