#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

import {
  parseLegacyFrm,
  readLegacyTableBuffers,
} from './legacy-mysql.js';
import {
  Elf32Image,
  assertAllAssertionsPassed,
  decodeFunction,
  decodeInstruction,
  filePin,
  sha256,
  stableJson,
} from './verify-e161-mob-rail-path-patrol-residuals.mjs';

export {
  Elf32Image,
  assertAllAssertionsPassed,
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

export const WORK_ITEM = 'E191';
export const ISSUE = 201;
export const ROUND_INDEX = 178;
export const ROUND_DATE = '2026-12-20';
export const FIXED_TIMESTAMP = '2026-12-20T00:00:00.000Z';
export const STATUS = 'B-partial';
export const ROUTES = Object.freeze(['RR-11']);

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e191-inventory-direct-speed';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e191-inventory-direct-speed-static.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e191-inventory-direct-speed-static.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-178-RR-11-E191-背包直接效果与移速Buff最小可执行合同.md';

export const OUTPUT_DIRECTORY = path.resolve(
  repoRoot,
  ...OUTPUT_DIRECTORY_RELATIVE.split('/'),
);

export const ARTIFACT_NAMES = Object.freeze([
  'evidence.json',
  'item-art-routing.json',
  'direct-speed-models.json',
  'implementation-contract.json',
  'residuals.json',
  'manifest.json',
]);
export const CONTENT_ARTIFACT_NAMES = Object.freeze(
  ARTIFACT_NAMES.filter((name) => name !== 'manifest.json'),
);

export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e191-inventory-direct-speed-evidence-v1';
export const ROUTING_DOCUMENT_SCHEMA =
  'gayax-e191-inventory-direct-speed-routing-v1';
export const MODELS_DOCUMENT_SCHEMA =
  'gayax-e191-inventory-direct-speed-models-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e191-inventory-direct-speed-contract-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e191-inventory-direct-speed-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e191-inventory-direct-speed-manifest-v1';

export const INPUT_SPECS = Object.freeze([
  Object.freeze({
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
    id: 'client',
    role: 'canonical-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    lines: 19_324,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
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
    id: 'e161_script',
    role: 'frozen-e161-elf-and-json-helpers',
    logicalPath:
      'gayax-web/scripts/verify-e161-mob-rail-path-patrol-residuals.mjs',
    bytes: 176_885,
    lines: 5_085,
    sha256:
      '9d41ef692e334f98067fbd781320c4e57eca2a17c86244d7611b560cc5395b03',
  }),
  Object.freeze({
    id: 'e170_script',
    role: 'frozen-e170-inventory-effect-baseline',
    logicalPath:
      'gayax-web/scripts/verify-e170-inventory-effects-static.mjs',
    bytes: 179_307,
    lines: 5_391,
    sha256:
      '765c44ae70117c22282c9b9f43968a4c3ae8f9cd499cae149bc85f08cd6f6024',
  }),
  Object.freeze({
    id: 'e170_contract',
    role: 'frozen-e170-inventory-contract',
    logicalPath:
      'gayax-web/output/reverse-e170-inventory-effects-static/contract.json',
    bytes: 21_709,
    lines: 634,
    sha256:
      '03d5dfeb503e0c58533445ff2909f41c6dd4ef47e2a2fb057bb1409ae39c50fe',
  }),
  Object.freeze({
    id: 'e170_evidence',
    role: 'frozen-e170-inventory-evidence',
    logicalPath:
      'gayax-web/output/reverse-e170-inventory-effects-static/evidence.json',
    bytes: 1_368_121,
    lines: 48_631,
    sha256:
      '8ed8b3e5d6ddc44b9f390bbfe36a01a3f3eb38a70f531c847d3cb715364de6fa',
  }),
  Object.freeze({
    id: 'e170_residuals',
    role: 'frozen-e170-inventory-residuals',
    logicalPath:
      'gayax-web/output/reverse-e170-inventory-effects-static/residuals.json',
    bytes: 4_949,
    lines: 107,
    sha256:
      'ba0cdf36283632a93be3964a18df5f369eea257977ebb33d08cfbcda4faf0d03',
  }),
  Object.freeze({
    id: 'e178_script',
    role: 'frozen-e178-inventory-family-baseline',
    logicalPath:
      'gayax-web/scripts/verify-e178-inventory-effect-families.mjs',
    bytes: 149_501,
    lines: 4_289,
    sha256:
      'e9795a08120aa9cf0830212dda5fa97f5a55b77587f0fd1f9551bc13a1420cd2',
  }),
  Object.freeze({
    id: 'e178_contract',
    role: 'frozen-e178-inventory-family-contract',
    logicalPath:
      'gayax-web/output/reverse-e178-inventory-effect-families/contract.json',
    bytes: 117_555,
    lines: 5_318,
    sha256:
      'f31d62422947a9fda0b17ac5367ddfb945f91805a8b40c0ffd62e4078737a357',
  }),
  Object.freeze({
    id: 'e178_evidence',
    role: 'frozen-e178-inventory-family-evidence',
    logicalPath:
      'gayax-web/output/reverse-e178-inventory-effect-families/evidence.json',
    bytes: 627_535,
    lines: 21_878,
    sha256:
      '50e8ad8c3ac4a0d0460cfb55ff5859ce551fdf1ac7754b78092e19008a781d2e',
  }),
  Object.freeze({
    id: 'e178_residuals',
    role: 'frozen-e178-inventory-family-residuals',
    logicalPath:
      'gayax-web/output/reverse-e178-inventory-effect-families/residuals.json',
    bytes: 5_181,
    lines: 104,
    sha256:
      '5c9164656eab30ab863a47e959388f4f4ede73671028d2b56fb99d52676e61d5',
  }),
  Object.freeze({
    id: 'e188_script',
    role: 'frozen-e188-inventory-protocol-closure',
    logicalPath:
      'gayax-web/scripts/verify-e188-inventory-action-protocol-closure.mjs',
    bytes: 212_941,
    lines: 5_609,
    sha256:
      'f705d85c93acc7c76cf34b41ada781e9f1bd4efcbc873fd50eb03df76187edbc',
  }),
  Object.freeze({
    id: 'e188_w067_gap_audit',
    role: 'frozen-e188-current-web-gap-audit',
    logicalPath:
      'gayax-web/output/reverse-e188-inventory-action-protocol-closure/w067-current-web-gap-audit.json',
    bytes: 45_119,
    lines: 1_271,
    sha256:
      'e17231de57ec96dd250c1ae09cb0ae41110d079ff9a3058755c93d89bedff670',
  }),
]);

export const TARGET_ITEM_SPECS = Object.freeze([
  Object.freeze({
    itemId: 1958,
    artId: 10061,
    family: 'effect17-changespeed',
    category: 9,
    categoryLabel: 'scroll',
    chargeMaxCounter: 1,
    icon: 65_832,
    state: 255,
    procCategory: 4,
    procCategoryLabel: 'inventory',
    procSkill: 0,
    artId1: 0,
    artId2: 0,
    artId3: 0,
    names: Object.freeze({
      ko: '[쥐불놀이용] 깡통',
      en: '[Levee Burn] Can',
    }),
  }),
  Object.freeze({
    itemId: 41048,
    artId: 832,
    family: 'direct-effect1-24',
    category: 9,
    categoryLabel: 'scroll',
    chargeMaxCounter: 1,
    icon: 65_858,
    state: 255,
    procCategory: 4,
    procCategoryLabel: 'inventory',
    procSkill: 0,
    artId1: 0,
    artId2: 0,
    artId3: 0,
    names: Object.freeze({
      ko: '손상된 파이어 주문서',
      en: 'Damaged Fire Scroll',
    }),
  }),
  Object.freeze({
    itemId: 41049,
    artId: 832,
    family: 'direct-effect1-24',
    category: 13,
    categoryLabel: 'other',
    chargeMaxCounter: 10,
    icon: 65_858,
    state: 255,
    procCategory: 4,
    procCategoryLabel: 'inventory',
    procSkill: 0,
    artId1: 0,
    artId2: 0,
    artId3: 0,
    names: Object.freeze({
      ko: '파이어 주문서',
      en: 'Fire Scroll',
    }),
  }),
  Object.freeze({
    itemId: 41050,
    artId: 4672,
    family: 'direct-effect1-24',
    category: 9,
    categoryLabel: 'scroll',
    chargeMaxCounter: 1,
    icon: 65_858,
    state: 255,
    procCategory: 4,
    procCategoryLabel: 'inventory',
    procSkill: 0,
    artId1: 0,
    artId2: 0,
    artId3: 0,
    names: Object.freeze({
      ko: '손상된 쇼크 주문서',
      en: 'Damaged Shock Scroll',
    }),
  }),
  Object.freeze({
    itemId: 41051,
    artId: 4672,
    family: 'direct-effect1-24',
    category: 13,
    categoryLabel: 'other',
    chargeMaxCounter: 10,
    icon: 65_858,
    state: 255,
    procCategory: 4,
    procCategoryLabel: 'inventory',
    procSkill: 0,
    artId1: 0,
    artId2: 0,
    artId3: 0,
    names: Object.freeze({
      ko: '쇼크 주문서',
      en: 'Shock Scroll',
    }),
  }),
  Object.freeze({
    itemId: 41052,
    artId: 1512,
    family: 'direct-effect1-24',
    category: 9,
    categoryLabel: 'scroll',
    chargeMaxCounter: 1,
    icon: 65_858,
    state: 255,
    procCategory: 4,
    procCategoryLabel: 'inventory',
    procSkill: 0,
    artId1: 0,
    artId2: 0,
    artId3: 0,
    names: Object.freeze({
      ko: '손상된 큐어 주문서',
      en: 'Damaged Cure Scroll',
    }),
  }),
  Object.freeze({
    itemId: 41053,
    artId: 1512,
    family: 'direct-effect1-24',
    category: 13,
    categoryLabel: 'other',
    chargeMaxCounter: 10,
    icon: 65_858,
    state: 255,
    procCategory: 4,
    procCategoryLabel: 'inventory',
    procSkill: 0,
    artId1: 0,
    artId2: 0,
    artId3: 0,
    names: Object.freeze({
      ko: '큐어 주문서',
      en: 'Cure Scroll',
    }),
  }),
]);

function effects(effectRows) {
  return effectRows.map(([effect, min, max, radius = 0, time = 0]) => ({
    effect,
    min,
    max,
    radius,
    time,
  }));
}

export const TARGET_ART_SPECS = Object.freeze([
  Object.freeze({
    artId: 832,
    state: 255,
    minTime: 0,
    maxTime: 0,
    castingTime: 35,
    recastingTime: 0,
    downtime: 0,
    range: 4_500,
    aimType: 2,
    selection: 4,
    hostile: 1,
    target: 1,
    vsResist: 1,
    buffId: 0,
    zoneType: 1,
    bulletSpeed: 5_000,
    effectedNum: 0,
    minskillValue: 0,
    maxskillValue: 0,
    saved: 0,
    naturalProb: 0,
    effects: Object.freeze(effects([
      [1, -2_100, -2_300],
      [0, -1_700, -1_900],
      [0, 124, 0],
      [0, 0, 0],
    ])),
    bulletVisuals: Object.freeze([2, 0, 0, 0]),
    animations: Object.freeze({
      start: 194,
      charge: 195,
      cast: 196,
      end: 0,
    }),
    visuals: Object.freeze({
      start: Object.freeze([65, 0, 0, 0]),
      charge: Object.freeze([26, 0, 0, 0]),
      bullet: Object.freeze([2, 0, 0, 0]),
      hit: Object.freeze([3, 0, 0, 0]),
    }),
    windows: Object.freeze({
      start: Object.freeze([4, 20]),
      charge: Object.freeze([4, 58]),
      bullet: Object.freeze([1, 48]),
      hit: Object.freeze([4, 36]),
    }),
    sounds: Object.freeze({
      start: 0,
      charge: 404,
      cast: 0,
      end: 432,
      hit: 444,
    }),
  }),
  Object.freeze({
    artId: 1512,
    state: 253,
    minTime: 0,
    maxTime: 0,
    castingTime: 20,
    recastingTime: 0,
    downtime: 10,
    range: 1_500,
    aimType: 2,
    selection: 4,
    hostile: 2,
    target: 1,
    vsResist: 2,
    buffId: 0,
    zoneType: 1,
    bulletSpeed: 0,
    effectedNum: 8,
    minskillValue: 0,
    maxskillValue: 0,
    saved: 0,
    naturalProb: 0,
    effects: Object.freeze(effects([
      [1, 546, 571],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])),
    bulletVisuals: Object.freeze([0, 0, 0, 0]),
    animations: Object.freeze({
      start: 113,
      charge: 114,
      cast: 115,
      end: 0,
    }),
    visuals: Object.freeze({
      start: Object.freeze([0, 0, 0, 0]),
      charge: Object.freeze([24, 0, 0, 0]),
      bullet: Object.freeze([0, 0, 0, 0]),
      hit: Object.freeze([9, 0, 0, 0]),
    }),
    windows: Object.freeze({
      start: Object.freeze([0, 0]),
      charge: Object.freeze([4, 58]),
      bullet: Object.freeze([0, 0]),
      hit: Object.freeze([4, 40]),
    }),
    sounds: Object.freeze({
      start: 0,
      charge: 441,
      cast: 0,
      end: 0,
      hit: 447,
    }),
  }),
  Object.freeze({
    artId: 4672,
    state: 255,
    minTime: 0,
    maxTime: 0,
    castingTime: 25,
    recastingTime: 0,
    downtime: 0,
    range: 3_000,
    aimType: 2,
    selection: 4,
    hostile: 1,
    target: 1,
    vsResist: 5,
    buffId: 0,
    zoneType: 1,
    bulletSpeed: 0,
    effectedNum: 0,
    minskillValue: 0,
    maxskillValue: 0,
    saved: 0,
    naturalProb: 0,
    effects: Object.freeze(effects([
      [1, -1_416, -1_578],
      [24, -39, -42],
      [0, -1_067, -1_183],
      [0, 148, 0],
    ])),
    bulletVisuals: Object.freeze([0, 0, 0, 0]),
    animations: Object.freeze({
      start: 113,
      charge: 114,
      cast: 189,
      end: 0,
    }),
    visuals: Object.freeze({
      start: Object.freeze([71, 0, 0, 0]),
      charge: Object.freeze([73, 0, 0, 0]),
      bullet: Object.freeze([0, 0, 0, 0]),
      hit: Object.freeze([84, 0, 0, 0]),
    }),
    windows: Object.freeze({
      start: Object.freeze([4, 20]),
      charge: Object.freeze([6, 55]),
      bullet: Object.freeze([0, 0]),
      hit: Object.freeze([2, 30]),
    }),
    sounds: Object.freeze({
      start: 0,
      charge: 403,
      cast: 0,
      end: 0,
      hit: 460,
    }),
  }),
  Object.freeze({
    artId: 10061,
    state: 255,
    minTime: 6_000,
    maxTime: 6_000,
    castingTime: 30,
    recastingTime: 30,
    downtime: 30,
    range: 0,
    aimType: 2,
    selection: 1,
    hostile: 2,
    target: 1,
    vsResist: 3,
    buffId: 255,
    zoneType: 3,
    bulletSpeed: 0,
    effectedNum: 8,
    minskillValue: 0,
    maxskillValue: 31,
    saved: 1,
    naturalProb: 10,
    effects: Object.freeze(effects([
      [17, 10, 10],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])),
    bulletVisuals: Object.freeze([0, 0, 0, 0]),
    animations: Object.freeze({
      start: 127,
      charge: 128,
      cast: 129,
      end: 0,
    }),
    visuals: Object.freeze({
      start: Object.freeze([165, 0, 0, 0]),
      charge: Object.freeze([0, 0, 0, 0]),
      bullet: Object.freeze([0, 0, 0, 0]),
      hit: Object.freeze([166, 0, 0, 0]),
    }),
    windows: Object.freeze({
      start: Object.freeze([6, 24]),
      charge: Object.freeze([0, 0]),
      bullet: Object.freeze([0, 0]),
      hit: Object.freeze([0, 50]),
    }),
    sounds: Object.freeze({
      start: 416,
      charge: 0,
      cast: 0,
      end: 0,
      hit: 451,
    }),
  }),
]);

export const TABLE_SPECS = Object.freeze({
  item: Object.freeze({
    recordLength: 882,
    columnCount: 97,
    physicalRows: 11_761,
    activeRows: 11_761,
    stateCounts: Object.freeze({ 255: 11_761 }),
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
  art: Object.freeze({
    recordLength: 624,
    columnCount: 162,
    physicalRows: 3_889,
    activeRows: 3_889,
    stateCounts: Object.freeze({ 253: 2_155, 255: 1_734 }),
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
      startanimation: 144,
      chargeanimation: 146,
      castanimation: 148,
      endanimation: 150,
      startvisual1: 152,
      chargevisual1: 160,
      bulletvisual1: 176,
      hitvisual1: 184,
      startvisualstart1: 200,
      startvisualend1: 208,
      chargevisualstart1: 216,
      chargevisualend1: 224,
      bulletvisualstart1: 248,
      bulletvisualend1: 256,
      hitvisualstart1: 264,
      hitvisualend1: 272,
      startsound: 296,
      chargesound: 298,
      castsound: 300,
      endsound: 302,
      hitsound: 304,
      bulletspeed: 583,
      effect1_time: 585,
      effect2_time: 589,
      effect3_time: 593,
      effect4_time: 597,
      downtime: 601,
      saved: 604,
      natural_prob: 607,
      zonetype: 615,
      effected_num: 620,
    }),
  }),
});

export const FUNCTION_SPECS = Object.freeze([
  Object.freeze({ name: 'cast_art', address: 0x0809fc54, size: 1_665, sha256: '98e243d39bac5144e7c93b6e69d82c0772948d992ef1e1c9381d390d71cf4906', instructions: 498 }),
  Object.freeze({ name: 'cast_body', address: 0x080a3004, size: 2_574, sha256: '5dd3a0012d0cc6301e85648fc3ee8eea3debefc6d507c98637810f5c3b0a5dd6', instructions: 771 }),
  Object.freeze({ name: 'do_direct_effect_healdmg', address: 0x080e9220, size: 1_207, sha256: '76bf59794d4e4fa657f8f13571d8e4c0421e69586a6dc1be895008bc5b964e5f', instructions: 361 }),
  Object.freeze({ name: 'do_direct_effect_manaburn', address: 0x080e96d8, size: 401, sha256: '079cc024fdbf2fb3612e8e40edd0470653b624048bc28f5d1cafc36a0c079683', instructions: 124 }),
  Object.freeze({ name: 'do_buff_effect_changespeed', address: 0x0810627c, size: 472, sha256: 'bc86506d325e2800a1e900bd226eed70b21cba871531fe20cdafd45551a4d4f6', instructions: 141 }),
  Object.freeze({ name: 'spawn_save_buff_result', address: 0x08103738, size: 458, sha256: '705e28d0b60041f27fa9a56d3058a16185f636d3d29383bbff6047fe6762e68c', instructions: 140 }),
  Object.freeze({ name: 'spawn_change_modspeed', address: 0x080c20b8, size: 731, sha256: 'd75629b20b0f69d14d980c029eb1357e47eb9f88f88d530b1ffc7316d16e5e24', instructions: 214 }),
  Object.freeze({ name: 'spawn_mana_update', address: 0x080a5a04, size: 208, sha256: '3aa20f563d0c7b333cd1eec9c01846cc9160c18e027a0c7f98470f565b1d5081', instructions: 58 }),
  Object.freeze({ name: 'calc_general_nonrandom', address: 0x080e8c0c, size: 251, sha256: 'c7c9dea39c429af4e541a737c225b4cbb0a9194f3ad9783151c10b8d3143752b', instructions: 85 }),
  Object.freeze({ name: 'calc_general_random', address: 0x080e8ac8, size: 323, sha256: 'ee343ccb0a7d5b78edf5518f3c311f10c62d6efafff8c4ef405070abc5c72a86', instructions: 106 }),
  Object.freeze({ name: 'calc_general_hitpoint', address: 0x080e896c, size: 347, sha256: '53613ef1f26c52f4deb12e2134409b2d33ff4ae2c06d7cc6ad06affa247f8da6', instructions: 117 }),
  Object.freeze({ name: 'read_art_table', address: 0x0805a4fc, size: 4_702, sha256: 'eb19b1881e89e604e0666beadf2008a62187b24fed114d02404e7cf728b0f367', instructions: 1_484 }),
  Object.freeze({ name: 'area_cast_art', address: 0x0809f710, size: 515, sha256: 'a7803ef415f5830b8e346ffbbf8046f8b6815d8475f66a86717407388e7c21cb', instructions: 160 }),
  Object.freeze({ name: 'perform_bullet', address: 0x08100d00, size: 410, sha256: 'b5f397560db005dd430b334b351f95de5321eca987c6f797b5e1b8a532c6104f', instructions: 134 }),
  Object.freeze({ name: 'make_bullet', address: 0x08100a94, size: 273, sha256: 'fa1f2061e1c1337104e208e570c44a32b7255cfbe9f40042bb20c1d75daef403', instructions: 83 }),
  Object.freeze({ name: 'add_bullet', address: 0x08100ba8, size: 51, sha256: 'ab85d183077fe9a33bfb917369c6a90cd475c38ee1552ce4f515b5f6a827cfe7', instructions: 16 }),
  Object.freeze({ name: 'spawn_bullet_msg', address: 0x08100e9c, size: 282, sha256: '9f38f9d484a83d0777409e6dc0241983262ece8f2b17b94f2f75e62722502112', instructions: 90 }),
  Object.freeze({ name: 'DoStartBulletMsg', address: 0x08100fb8, size: 141, sha256: 'ca4fb4c1b1be76c34b44635523f722500c68e96862d9ee2262293e8d6b3b9a22', instructions: 41 }),
  Object.freeze({ name: 'get_bullet_distance', address: 0x08100c70, size: 143, sha256: 'aedd81b7829676401d4ef8e9028536c1e1e15cac82bc3e0f477e795029bbcffe', instructions: 44 }),
  Object.freeze({ name: 'delete_bullet', address: 0x08100bdc, size: 147, sha256: '6d28a2c13a97e15e58aed409b07f3ae36238e4fa5aca01a013216047e4010047', instructions: 50 }),
  Object.freeze({ name: 'get_effect_max_radius', address: 0x0809e698, size: 111, sha256: 'b49e599e47573b2d40d18d59aaf40dcae8b9d205768d353e293f5798384afc9d', instructions: 37 }),
  Object.freeze({ name: 'get_standard_hate_value', address: 0x08094034, size: 75, sha256: 'd98262e0f3d2983a10a06169347c847690ce144de952997b6c447f4b23180348', instructions: 26 }),
  Object.freeze({ name: 'get_spawn_skill', address: 0x0808afac, size: 239, sha256: '13806b556bd321f21006573bb6bee19da4b99cf52409cbf30341d9019f9e2d8d', instructions: 76 }),
  Object.freeze({ name: 'get_resist_dice', address: 0x080e8448, size: 231, sha256: '26699580f92827d6d83f749a8c4c1af4267521652493301f22e40d00aef6a03e', instructions: 82 }),
  Object.freeze({ name: 'get_spawn_distance', address: 0x080a6084, size: 131, sha256: '1ec4eb6fa48280baad2347dc4679c1dc8cfc558a1cc3e3b04c3e6eed2c6ca355', instructions: 34 }),
  Object.freeze({ name: 'get_stats_bonus_table_value', address: 0x08120d34, size: 69, sha256: 'ea8bf447ba7ff706533c91b92c89e419122b4dff42c221f1173b3a081b68c293', instructions: 22 }),
]);

export const BYTE_ANCHOR_SPECS = Object.freeze([
  Object.freeze({ id: 'readArt.effectIds.destination', address: 0x0805afb4, bytes: '8d9000010000' }),
  Object.freeze({ id: 'readArt.effectIds.store', address: 0x0805afc2, bytes: '893402' }),
  Object.freeze({ id: 'readArt.radius.destination', address: 0x0805b008, bytes: '8d9010010000' }),
  Object.freeze({ id: 'readArt.radius.plusFour', address: 0x0805b011, bytes: '83c004' }),
  Object.freeze({ id: 'readArt.radius.store', address: 0x0805b016, bytes: '66893402' }),
  Object.freeze({ id: 'readArt.min.destination', address: 0x0805b05e, bytes: '8d9010010000' }),
  Object.freeze({ id: 'readArt.min.plusTwelve', address: 0x0805b067, bytes: '83c00c' }),
  Object.freeze({ id: 'readArt.min.store', address: 0x0805b06c, bytes: '893402' }),
  Object.freeze({ id: 'readArt.max.destination', address: 0x0805b0b3, bytes: '8d9020010000' }),
  Object.freeze({ id: 'readArt.max.plusTwelve', address: 0x0805b0bc, bytes: '83c00c' }),
  Object.freeze({ id: 'readArt.max.store', address: 0x0805b0c1, bytes: '893402' }),
  Object.freeze({ id: 'getRadius.radiusArray', address: 0x0809e6c6, bytes: '8d9010010000' }),
  Object.freeze({ id: 'getRadius.artPointerPlusFour', address: 0x0809e6cc, bytes: '8d4104' }),
  Object.freeze({ id: 'getRadius.readUnsignedWord', address: 0x0809e6d1, bytes: '0fb70402' }),
  Object.freeze({ id: 'castArt.effectIdRead', address: 0x0809fef4, bytes: '8b4d14' }),
  Object.freeze({ id: 'castArt.radiusRead', address: 0x0809ff1c, bytes: '8d9010010000' }),
  Object.freeze({ id: 'castArt.minRead', address: 0x0809ff44, bytes: '8d9010010000' }),
  Object.freeze({ id: 'castArt.styleOneGate', address: 0x0809ff54, bytes: '8b4514' }),
  Object.freeze({ id: 'castArt.distanceScale', address: 0x0809ff7a, bytes: 'd90558e91408' }),
  Object.freeze({ id: 'castArt.distanceCall', address: 0x0809ff8e, bytes: 'e8f1600000' }),
  Object.freeze({ id: 'castArt.distanceSkip', address: 0x0809ffa3, bytes: '0f84ad020000' }),
  Object.freeze({ id: 'castArt.buffCall', address: 0x080a01bd, bytes: 'e826ac0600' }),
  Object.freeze({ id: 'castArt.directCall', address: 0x080a024e, bytes: 'e85de80400' }),
  Object.freeze({ id: 'castBody.bulletVisualGate', address: 0x080a3667, bytes: '6683b86001000000' }),
  Object.freeze({ id: 'castBody.bulletMessageCall', address: 0x080a371b, bytes: 'e87cd70500' }),
  Object.freeze({ id: 'castBody.bypassImmediateDispatch', address: 0x080a3723, bytes: 'e99d000000' }),
  Object.freeze({ id: 'castBody.selectionLoad', address: 0x080a372b, bytes: '8b4020' }),
  Object.freeze({ id: 'castBody.selectionCompareTwo', address: 0x080a3741, bytes: '740d' }),
  Object.freeze({ id: 'castBody.selectionCompareFive', address: 0x080a3748, bytes: '837dd405' }),
  Object.freeze({ id: 'castBody.defaultAreaCall', address: 0x080a37bd, bytes: 'e84ebfffff' }),
  Object.freeze({ id: 'area.radiusCall', address: 0x0809f750, bytes: 'e843efffff' }),
  Object.freeze({ id: 'area.radiusScale', address: 0x0809f75d, bytes: 'd9055ce81408' }),
  Object.freeze({ id: 'area.zeroRadiusJump', address: 0x0809f77b, bytes: 'e94c010000' }),
  Object.freeze({ id: 'area.selfVictimPush', address: 0x0809f8db, bytes: 'ff750c' }),
  Object.freeze({ id: 'area.casterPush', address: 0x0809f8de, bytes: 'ff7508' }),
  Object.freeze({ id: 'area.fallbackCastCall', address: 0x0809f8e1, bytes: 'e86e030000' }),
  Object.freeze({ id: 'bullet.defaultAreaCall', address: 0x08100e5b, bytes: 'e8b0e8f9ff' }),
  Object.freeze({ id: 'bullet.packetMagic', address: 0x0810100e, bytes: '66c740048cb3' }),
  Object.freeze({ id: 'bullet.packetLength', address: 0x08101017, bytes: '66c740061000' }),
  Object.freeze({ id: 'bullet.packetOpcode', address: 0x08101020, bytes: '66c740089900' }),
  Object.freeze({ id: 'speed.amountCall', address: 0x08106364, bytes: 'e8a328feff' }),
  Object.freeze({ id: 'speed.amountZeroJump', address: 0x08106375, bytes: 'e9d8000000' }),
  Object.freeze({ id: 'speed.addWriteField', address: 0x08106385, bytes: '0382980b0000' }),
  Object.freeze({ id: 'speed.storeWriteField', address: 0x0810638b, bytes: '8981980b0000' }),
  Object.freeze({ id: 'speed.saveCall', address: 0x081063b5, bytes: 'e87ed3ffff' }),
  Object.freeze({ id: 'speed.saveFailureJump', address: 0x081063c1, bytes: 'e98c000000' }),
  Object.freeze({ id: 'speed.modSpeedCall', address: 0x081063d0, bytes: 'e8e3bcfbff' }),
  Object.freeze({ id: 'speed.memoryCall', address: 0x0810644a, bytes: 'e835e7f8ff' }),
  Object.freeze({ id: 'mana.deltaCheck', address: 0x080a5a1c, bytes: '837d0c00' }),
  Object.freeze({ id: 'mana.deltaZeroJump', address: 0x080a5a22, bytes: 'e9ab000000' }),
  Object.freeze({ id: 'mana.lowerClamp', address: 0x080a5a58, bytes: 'c780b000000000000000' }),
  Object.freeze({ id: 'mana.upperCompare', address: 0x080a5a6e, bytes: '3b82a0000000' }),
  Object.freeze({ id: 'mana.playerKind', address: 0x080a5a94, bytes: '6683f802' }),
  Object.freeze({ id: 'mana.notifyCall', address: 0x080a5aca, bytes: 'e87509feff' }),
  Object.freeze({ id: 'manaburn.calcCall', address: 0x080e979e, bytes: 'e825f3ffff' }),
  Object.freeze({ id: 'manaburn.manaCall', address: 0x080e97b4, bytes: 'e84bc2fbff' }),
  Object.freeze({ id: 'manaburn.hateCall', address: 0x080e97c2, bytes: 'e86da8faff' }),
  Object.freeze({ id: 'manaburn.memoryCall', address: 0x080e984b, bytes: 'e834b3faff' }),
  Object.freeze({ id: 'save.playerU16Store', address: 0x08103833, bytes: '66890411' }),
  Object.freeze({ id: 'save.playerU32Store', address: 0x08103856, bytes: '890411' }),
  Object.freeze({ id: 'save.npcU16Store', address: 0x081038d8, bytes: '66890411' }),
  Object.freeze({ id: 'save.npcU32Store', address: 0x081038f8, bytes: '890411' }),
  Object.freeze({ id: 'save.returnOne', address: 0x081038fb, bytes: 'b801000000' }),
  Object.freeze({ id: 'nonrandom.scaleConstant', address: 0x080e8cde, bytes: 'd905546d1508' }),
  Object.freeze({ id: 'random.scaleConstant', address: 0x080e8bb3, bytes: 'd9054c6d1508' }),
  Object.freeze({ id: 'random.resistDiceCall', address: 0x080e8b40, bytes: 'e803f9ffff' }),
  Object.freeze({ id: 'random.secondScaleConstant', address: 0x080e8bc0, bytes: 'd905506d1508' }),
  Object.freeze({ id: 'random.victimMultiplier', address: 0x080e8be4, bytes: 'd888f80b0000' }),
  Object.freeze({ id: 'skill.slotZeroReturn', address: 0x0808afbd, bytes: 'b8feffffff' }),
  Object.freeze({ id: 'skill.nullSpawnReturn', address: 0x0808afce, bytes: 'b8feffffff' }),
  Object.freeze({ id: 'skill.playerKind', address: 0x0808afe4, bytes: '6683f802' }),
  Object.freeze({ id: 'skill.npcKind', address: 0x0808b038, bytes: '6683f804' }),
  Object.freeze({ id: 'skill.bonusOffset', address: 0x0808b018, bytes: 'd1e0' }),
  Object.freeze({ id: 'makeBullet.allocationSize', address: 0x08100aa2, bytes: '6a38' }),
  Object.freeze({ id: 'addBullet.listHead', address: 0x08100bc3, bytes: '8b159c5bda1f' }),
]);

export const CALL_EDGE_SPECS = Object.freeze([
  Object.freeze({ id: 'castArt.distance', caller: 'cast_art', site: 0x0809ff8e, target: 'get_spawn_distance' }),
  Object.freeze({ id: 'castArt.isBuff', caller: 'cast_art', site: 0x080a0196, target: 'is_buff_effect' }),
  Object.freeze({ id: 'castArt.buff', caller: 'cast_art', site: 0x080a01bd, target: 'do_buff_effect' }),
  Object.freeze({ id: 'castArt.delayed', caller: 'cast_art', site: 0x080a0230, target: 'do_direct_effect_delayed' }),
  Object.freeze({ id: 'castArt.direct', caller: 'cast_art', site: 0x080a024e, target: 'do_direct_effect' }),
  Object.freeze({ id: 'castBody.makeBullet', caller: 'cast_body', site: 0x080a368a, target: 'make_bullet' }),
  Object.freeze({ id: 'castBody.addBullet', caller: 'cast_body', site: 0x080a369d, target: 'add_bullet' }),
  Object.freeze({ id: 'castBody.bulletMessage', caller: 'cast_body', site: 0x080a371b, target: 'spawn_bullet_msg' }),
  Object.freeze({ id: 'castBody.group', caller: 'cast_body', site: 0x080a375f, target: 'group_cast_art' }),
  Object.freeze({ id: 'castBody.areaExceptSelf', caller: 'cast_body', site: 0x080a377b, target: 'area_cast_art_except_me' }),
  Object.freeze({ id: 'castBody.groupSelect', caller: 'cast_body', site: 0x080a379d, target: 'groupselect_cast_art' }),
  Object.freeze({ id: 'castBody.areaDefault', caller: 'cast_body', site: 0x080a37bd, target: 'area_cast_art' }),
  Object.freeze({ id: 'area.radius', caller: 'area_cast_art', site: 0x0809f750, target: 'get_effect_max_radius' }),
  Object.freeze({ id: 'area.candidateCast', caller: 'area_cast_art', site: 0x0809f899, target: 'cast_art' }),
  Object.freeze({ id: 'area.selfFallbackCast', caller: 'area_cast_art', site: 0x0809f8e1, target: 'cast_art' }),
  Object.freeze({ id: 'bullet.deleteStart', caller: 'perform_bullet', site: 0x08100d9b, target: 'delete_bullet' }),
  Object.freeze({ id: 'bullet.distance', caller: 'perform_bullet', site: 0x08100db9, target: 'get_bullet_distance' }),
  Object.freeze({ id: 'bullet.group', caller: 'perform_bullet', site: 0x08100e11, target: 'group_cast_art' }),
  Object.freeze({ id: 'bullet.areaExceptSelf', caller: 'perform_bullet', site: 0x08100e39, target: 'area_cast_art_except_me' }),
  Object.freeze({ id: 'bullet.areaDefault', caller: 'perform_bullet', site: 0x08100e5b, target: 'area_cast_art' }),
  Object.freeze({ id: 'bullet.deleteEnd', caller: 'perform_bullet', site: 0x08100e72, target: 'delete_bullet' }),
  Object.freeze({ id: 'bullet.makeDistance', caller: 'make_bullet', site: 0x08100b5c, target: 'get_spawn_distance' }),
  Object.freeze({ id: 'bullet.messageStart', caller: 'spawn_bullet_msg', site: 0x08100f9c, target: 'DoStartBulletMsg' }),
  Object.freeze({ id: 'manaburn.random', caller: 'do_direct_effect_manaburn', site: 0x080e979e, target: 'calc_general_random' }),
  Object.freeze({ id: 'manaburn.manaUpdate', caller: 'do_direct_effect_manaburn', site: 0x080e97b4, target: 'spawn_mana_update' }),
  Object.freeze({ id: 'manaburn.hate', caller: 'do_direct_effect_manaburn', site: 0x080e97c2, target: 'get_standard_hate_value' }),
  Object.freeze({ id: 'manaburn.memory', caller: 'do_direct_effect_manaburn', site: 0x080e984b, target: 'npc_memory_spawn_hostile_action' }),
  Object.freeze({ id: 'speed.nonrandom', caller: 'do_buff_effect_changespeed', site: 0x08106364, target: 'calc_general_nonrandom' }),
  Object.freeze({ id: 'speed.save', caller: 'do_buff_effect_changespeed', site: 0x081063b5, target: 'spawn_save_buff_result' }),
  Object.freeze({ id: 'speed.modspeed', caller: 'do_buff_effect_changespeed', site: 0x081063d0, target: 'spawn_change_modspeed' }),
  Object.freeze({ id: 'speed.hate', caller: 'do_buff_effect_changespeed', site: 0x0810640e, target: 'get_standard_hate_value' }),
  Object.freeze({ id: 'speed.memory', caller: 'do_buff_effect_changespeed', site: 0x0810644a, target: 'npc_memory_spawn_hostile_action' }),
  Object.freeze({ id: 'mana.notify', caller: 'spawn_mana_update', site: 0x080a5aca, target: 'player_mana_update' }),
  Object.freeze({ id: 'nonrandom.skill', caller: 'calc_general_nonrandom', site: 0x080e8c3c, target: 'get_spawn_skill' }),
  Object.freeze({ id: 'nonrandom.bonus', caller: 'calc_general_nonrandom', site: 0x080e8c6b, target: 'get_stats_bonus_table_value' }),
  Object.freeze({ id: 'random.skill', caller: 'calc_general_random', site: 0x080e8af8, target: 'get_spawn_skill' }),
  Object.freeze({ id: 'random.bonus', caller: 'calc_general_random', site: 0x080e8b27, target: 'get_stats_bonus_table_value' }),
  Object.freeze({ id: 'random.resistDice', caller: 'calc_general_random', site: 0x080e8b40, target: 'get_resist_dice' }),
  Object.freeze({ id: 'spawnSkill.player', caller: 'get_spawn_skill', site: 0x0808b006, target: 'get_player_skill' }),
  Object.freeze({ id: 'spawnSkill.npc', caller: 'get_spawn_skill', site: 0x0808b070, target: 'get_npc_skill' }),
  Object.freeze({ id: 'healdmg.hitpoint', caller: 'do_direct_effect_healdmg', site: 0x080e9320, target: 'calc_general_hitpoint' }),
  Object.freeze({ id: 'healdmg.resistance', caller: 'do_direct_effect_healdmg', site: 0x080e93ab, target: 'calc_general_resistance' }),
].map(Object.freeze));

export const CONSTANT_SPECS = Object.freeze([
  Object.freeze({ id: 'f32.half', address: 0x08156d44, width: 4, kind: 'f32', bytes: '0000003f', value: 0.5 }),
  Object.freeze({ id: 'f32.oneHundredthA', address: 0x08156d48, width: 4, kind: 'f32', bytes: '0ad7233c', value: Math.fround(0.01) }),
  Object.freeze({ id: 'f32.oneHundredthB', address: 0x08156d4c, width: 4, kind: 'f32', bytes: '0ad7233c', value: Math.fround(0.01) }),
  Object.freeze({ id: 'f32.twoHundredths', address: 0x08156d50, width: 4, kind: 'f32', bytes: '0ad7a33c', value: Math.fround(0.02) }),
  Object.freeze({ id: 'f32.oneHundredthC', address: 0x08156d54, width: 4, kind: 'f32', bytes: '0ad7233c', value: Math.fround(0.01) }),
  Object.freeze({ id: 'f32.areaScale', address: 0x0814e958, width: 4, kind: 'f32', bytes: 'cdcc4c3d', value: Math.fround(0.05) }),
  Object.freeze({ id: 'f32.hundred', address: 0x0814e95c, width: 4, kind: 'f32', bytes: '0000c842', value: 100 }),
  Object.freeze({ id: 'f32.areaScaleB', address: 0x0814e844, width: 4, kind: 'f32', bytes: 'cdcc4c3d', value: Math.fround(0.05) }),
  Object.freeze({ id: 'f32.areaScaleC', address: 0x0814e85c, width: 4, kind: 'f32', bytes: 'cdcc4c3d', value: Math.fround(0.05) }),
  Object.freeze({ id: 'f32.areaScaleD', address: 0x0814e888, width: 4, kind: 'f32', bytes: 'cdcc4c3d', value: Math.fround(0.05) }),
  Object.freeze({ id: 'f32.burnScale', address: 0x08156ed0, width: 4, kind: 'f32', bytes: '0ad7233c', value: Math.fround(0.01) }),
  Object.freeze({ id: 'f64.half', address: 0x08156fd0, width: 8, kind: 'f64', bytes: '000000000000e03f', value: 0.5 }),
  Object.freeze({ id: 'f64.hateFactor', address: 0x0814d3f0, width: 8, kind: 'f64', bytes: '9a9999999999d93f', value: 0.4 }),
]);

export const MODEL_CONSTANTS = Object.freeze({
  f32: Object.freeze({
    oneHundredth: Math.fround(0.01),
    twoHundredths: Math.fround(0.02),
    fiveHundredths: Math.fround(0.05),
  }),
  f64: Object.freeze({
    half: 0.5,
    hateFactor: 0.4,
    hateExponent: 1.5,
  }),
  statusSlotDomain: Object.freeze([0, 0x10]),
  effectIndexDomain: Object.freeze([0, 3]),
  activeGateMask: 0x200,
  kindMask: 0xfffe,
  playerKinds: Object.freeze([2, 0x16]),
  npcKinds: Object.freeze([4, 0x18]),
  runtimeArtOffsets: Object.freeze({
    selection: 0x20,
    effectIds: 0x104,
    effectRadius: 0x114,
    effectMin: 0x11c,
    effectMax: 0x12c,
    bulletVisual1: 0x160,
  }),
  spawnOffsets: Object.freeze({
    rawKind: 0x04,
    manager: 0x14,
    maxMana: 0xa0,
    mana: 0xb0,
    speedDelta: 0xb98,
    victimDamageMultiplier: 0xbf8,
    skillBase: 0xc1e,
    activeGateFlags: 0x170,
  }),
  saveDestinationOffsets: Object.freeze({
    playerU16Base: 0x10,
    playerU32Base: 0x18,
    playerSlotBlock: 0xc0,
    npcU16Base: 0x04,
    npcU32Base: 0x0c,
    npcSlotBlock: 0x70,
  }),
  bullet: Object.freeze({
    allocationBytes: 0x38,
    listHeadAddress: 0x1fda5b9c,
    packetMagic: 0xb38c,
    packetPayloadLength: 0x10,
    packetOpcode: 0x99,
  }),
});

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E191-R01',
    area: 'art832-bullet-flight-hit',
    status: 'open',
    grade: 'A/B',
    question:
      'What are the live Art 832 bullet flight distance, arrival time, neighbor visibility, target mutation, and exact perform_bullet hit re-dispatch behavior?',
    blocker:
      'cast_body, make_bullet, add_bullet, perform_bullet, spawn_bullet_msg and DoStartBulletMsg are statically pinned; live projectile progression and hit outcomes are unobserved.',
  }),
  Object.freeze({
    id: 'E191-R02',
    area: 'art4672-dual-slot-runtime',
    status: 'open',
    grade: 'A/B',
    question:
      'How do Art 4672 slot 0 effect1 and slot 1 effect24 interact with live HP, MP, death, resistance, interruption, and concurrent targets?',
    blocker:
      'Fixed slot order effect1 then effect24 is statically pinned; numeric and state-machine outcomes require runtime capture.',
  }),
  Object.freeze({
    id: 'E191-R03',
    area: 'client-inventory-producer-and-downlink',
    status: 'open',
    grade: 'A/B',
    question:
      'Which inventory UI gestures emit item use/cast, and how do the client and zone server exchange success, failure, resource, animation, and projectile packets?',
    blocker:
      'E178/E188 pin the 0x8335 producer boundary and protocol contract; live inventory input and downlink consumption remain open.',
  }),
  Object.freeze({
    id: 'E191-R04',
    area: 'style1-distance-gate-boundary',
    status: 'open',
    grade: 'A/B',
    question:
      'For nonzero effect radius, what are the exact style1 distance comparison, target direction, spawn-distance inputs, NaN handling, and radius-zero target choice?',
    blocker:
      'The radius-times-0.05 and get_spawn_distance call are pinned, while exact x87 comparison boundaries and candidate target selection are not executed.',
  }),
  Object.freeze({
    id: 'E191-R05',
    area: 'x87-rounding-and-overflow',
    status: 'open',
    grade: 'B',
    question:
      'Do calc_general_nonrandom and calc_general_random match native outputs for signed extremes, interpolation overflows, NaN/Inf inputs, and x87 control-word transitions?',
    blocker:
      'Ordered integer multiplications, f32 constants and truncating conversions are modeled deterministically; full x87 edge behavior is not runtime-observed.',
  }),
  Object.freeze({
    id: 'E191-R06',
    area: 'resist-dice-rng-stream',
    status: 'open',
    grade: 'A/B',
    question:
      'Which RNG seed, draw order, and state changes feed get_resist_dice during real casts?',
    blocker:
      'The resist table formula and get_resist_dice call are pinned in E170/E191; RNG state is not reproduced.',
  }),
  Object.freeze({
    id: 'E191-R07',
    area: 'mana-update-notification-order',
    status: 'open',
    grade: 'A/B',
    question:
      'How do player_mana_update packets, concurrent MP changes, dirty state, and persistence order relative to combat-hit and memory packets?',
    blocker:
      'Entry gates, clamping, player-only notification and call order are pinned; network ordering and runtime concurrency are open.',
  }),
  Object.freeze({
    id: 'E191-R08',
    area: 'effect17-buff-lifecycle',
    status: 'open',
    grade: 'A/B',
    question:
      'How is the effect17 status slot selected, overwritten, ticked, saved, restored after reconnect, expired, or removed?',
    blocker:
      'Art 10061 has buff_id=255, saved=1, natural_prob=10, mintime=maxtime=6000 and changespeed gates are pinned; lifecycle code is not executed.',
  }),
  Object.freeze({
    id: 'E191-R09',
    area: 'speed-field-to-motion',
    status: 'open',
    grade: 'A/B',
    question:
      'How do +0xb98 changes combine with other speed modifiers, cap rules, spawn_change_modspeed, and client/server movement speed?',
    blocker:
      'The +0xb98 write and modspeed callback are pinned; field consumers, base-speed units, and path playback are unobserved.',
  }),
  Object.freeze({
    id: 'E191-R10',
    area: 'save-failure-and-persistence',
    status: 'open',
    grade: 'A/B',
    question:
      'What do native logs, database writes, reconnect restoration, and rollback behavior do when spawn_save_buff_result returns zero or a later persistence step fails?',
    blocker:
      'No rollback at the handler level is statically proven; database and live save behavior are not observed.',
  }),
  Object.freeze({
    id: 'E191-R11',
    area: 'effect1-secondary-combat-effects',
    status: 'open',
    grade: 'A/B',
    question:
      'How do live effect1 hostile damage, friendly healing, death, reflect, dirty status, cast interruption, hate memory, and siege scaling behave together?',
    blocker:
      'E170 freezes the effect1 healdmg model and E191 pins its call order; live state transitions remain open.',
  }),
  Object.freeze({
    id: 'E191-R12',
    area: 'visual-timing-sound-resource-binding',
    status: 'open',
    grade: 'B',
    question:
      'How do the frozen Art animation, visual, window, sound, bullet and effect timing ids resolve into GRS/art.dat resources and client playback?',
    blocker:
      'All raw Art 832/1512/4672/10061 presentation fields are pinned; resource lookup and playback are not traced.',
  }),
  Object.freeze({
    id: 'E191-R13',
    area: 'secondary-services-and-indirect-routes',
    status: 'open',
    grade: 'B',
    question:
      'Can gamed, accountd, shared libraries or indirect/data-only dispatch reach these direct/speed handlers through another route?',
    blocker:
      'E178/E188 secondary-service census is retained; absence of direct symbols does not prove absence of indirect routes.',
  }),
  Object.freeze({
    id: 'E191-R14',
    area: 'web-product-integration',
    status: 'open',
    grade: 'integration',
    question:
      'Which current Web use-item, buff tick, MP/HP, motion-speed and UI feedback paths should consume the E191 models, and in what release?',
    blocker:
      'E191 is strict static forensics and intentionally does not modify product code or the frozen E188 Web gap audit.',
  }),
  Object.freeze({
    id: 'E191-R15',
    area: 'live-table-and-caller-state',
    status: 'open',
    grade: 'runtime',
    question:
      'What live database rows, out-of-range caller fields, entity flags, and concurrent mutations exist at runtime?',
    blocker:
      'FRM/MYD files and static handlers are pinned; no database or original binary was executed.',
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

export const E191_ERROR_CODES = Object.freeze({
  INVALID_MODEL_INPUT: 'invalid-model-input',
  OUTPUT_INVALID: 'output-invalid',
  ARTIFACT_INVARIANT_FAILED: 'artifact-invariant-failed',
  CLI_ARGUMENT_INVALID: 'cli-argument-invalid',
});

export class E191Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E191Error';
    this.code = code;
  }
}

function requireInteger(value, label) {
  if (!Number.isInteger(value)) {
    throw new E191Error(
      E191_ERROR_CODES.INVALID_MODEL_INPUT,
      `${label} must be an integer`,
    );
  }
  return value;
}

function requireInt32(value, label) {
  const integer = requireInteger(value, label);
  if (integer < -0x80000000 || integer > 0x7fffffff) {
    throw new E191Error(
      E191_ERROR_CODES.INVALID_MODEL_INPUT,
      `${label} must fit signed int32`,
    );
  }
  return integer;
}

function requireFinite(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new E191Error(
      E191_ERROR_CODES.INVALID_MODEL_INPUT,
      `${label} must be a finite number`,
    );
  }
  return value;
}

function toInt16(value) {
  const word = Number(value) & 0xffff;
  return word >= 0x8000 ? word - 0x10000 : word;
}

function toUint16(value) {
  return Number(value) & 0xffff;
}

function normalizeSpawnKind(rawKind) {
  return requireInteger(rawKind, 'rawKind') & 0xfffe;
}

export function modelGetSpawnSkill({
  spawnPresent = true,
  spawnRawKind = 0,
  managerPresent = true,
  skillSlot,
  baseSkill = 0,
  skillBonus = 0,
} = {}) {
  const slot = requireInteger(skillSlot, 'skillSlot');
  const bonusWord = toUint16(requireInteger(skillBonus, 'skillBonus'));
  if (slot === 0 || spawnPresent !== true) {
    return { value: -2, kind: null, source: null, bonusWord };
  }
  const kind = normalizeSpawnKind(spawnRawKind);
  const player = MODEL_CONSTANTS.playerKinds.includes(kind);
  const npc = MODEL_CONSTANTS.npcKinds.includes(kind);
  if (!player && !npc) {
    return { value: -2, kind: null, source: null, bonusWord };
  }
  if (managerPresent !== true) {
    return {
      value: -2,
      kind: player ? 'player' : 'npc',
      source: null,
      bonusWord,
    };
  }
  const value = (requireInt32(baseSkill, 'baseSkill') + toInt16(bonusWord)) | 0;
  return {
    value,
    kind: player ? 'player' : 'npc',
    source: player ? 'get_player_skill+spawn.c1e' : 'get_npc_skill+spawn.c1e',
    bonusWord,
  };
}

export function modelGeneralNonrandom({
  skillValue,
  minSkillValue,
  minValue,
  maxValue,
  stat,
} = {}) {
  const rawSkill = requireInt32(skillValue, 'skillValue');
  const artMinSkill = requireInt32(minSkillValue, 'minSkillValue');
  const minimum = requireInt32(minValue, 'minValue');
  const maximum = requireInt32(maxValue, 'maxValue');
  const bonus = requireInt32(stat, 'stat');
  const amount = rawSkill < 0 ? 0 : rawSkill;
  const interpolated = (
    Math.imul(maximum - minimum, amount - artMinSkill) + minimum
  ) | 0;
  const product = Math.imul(interpolated, bonus);
  return {
    amount,
    interpolated,
    product,
    result: Math.trunc(product * MODEL_CONSTANTS.f32.oneHundredth),
  };
}

export function modelGeneralRandomE191({
  skillValue,
  minSkillValue,
  minValue,
  maxValue,
  stat,
  resistDice,
  victimMultiplier = 1,
} = {}) {
  const base = modelGeneralNonrandom({
    skillValue,
    minSkillValue,
    minValue,
    maxValue,
    stat,
  });
  const dice = requireInteger(resistDice, 'resistDice');
  const multiplier = requireFinite(victimMultiplier, 'victimMultiplier');
  const resistScaled = Math.trunc(
    base.product
      * MODEL_CONSTANTS.f32.oneHundredth
      * dice
      * MODEL_CONSTANTS.f32.twoHundredths,
  );
  return {
    amount: base.amount,
    interpolated: base.interpolated,
    product: base.product,
    resistScaled,
    result: Math.trunc(resistScaled * Math.fround(multiplier)),
  };
}

export function modelSpawnManaUpdate({
  victimPresent = true,
  victimMana,
  victimMaxMana,
  victimRawKind = 0,
  delta,
  notifyArg = true,
} = {}) {
  const before = requireInt32(victimMana, 'victimMana');
  const maxMana = requireInt32(victimMaxMana, 'victimMaxMana');
  const amount = requireInt32(delta, 'delta');
  if (victimPresent !== true) {
    return {
      entered: false,
      applied: false,
      reason: 'victim-missing',
      manaBefore: before,
      manaAfter: before,
      changed: false,
      notified: false,
      notification: null,
    };
  }
  if (amount === 0) {
    return {
      entered: false,
      applied: false,
      reason: 'delta-zero',
      manaBefore: before,
      manaAfter: before,
      changed: false,
      notified: false,
      notification: null,
    };
  }
  let after = (before + amount) | 0;
  if (after < 0) after = 0;
  if (after > maxMana) after = maxMana;
  const kind = normalizeSpawnKind(victimRawKind);
  const player = MODEL_CONSTANTS.playerKinds.includes(kind);
  const notified = player && Boolean(notifyArg) && after !== before;
  return {
    entered: true,
    applied: true,
    reason: null,
    manaBefore: before,
    manaAfter: after,
    changed: after !== before,
    notified,
    notification: notified ? 'player_mana_update' : null,
  };
}

export function modelSaveBuffDestination({
  victimPresent = true,
  managerPresent = true,
  victimRawKind = 0,
  statusSlot,
  effectIndex,
} = {}) {
  const slot = requireInteger(statusSlot, 'statusSlot');
  const index = requireInteger(effectIndex, 'effectIndex');
  if (victimPresent !== true) {
    return { success: false, reason: 'victim-missing', kind: null, u16Offset: null, u32Offset: null };
  }
  if (index < 0 || index > 3) {
    return { success: false, reason: 'effect-index-out-of-range', kind: null, u16Offset: null, u32Offset: null };
  }
  if (slot < 0 || slot > 0x10) {
    return { success: false, reason: 'status-slot-out-of-range', kind: null, u16Offset: null, u32Offset: null };
  }
  const kind = normalizeSpawnKind(victimRawKind);
  const player = MODEL_CONSTANTS.playerKinds.includes(kind);
  const npc = MODEL_CONSTANTS.npcKinds.includes(kind);
  if (!player && !npc) {
    return { success: false, reason: 'unsupported-victim-kind', kind: null, u16Offset: null, u32Offset: null };
  }
  if (managerPresent !== true) {
    return {
      success: false,
      reason: 'manager-missing',
      kind: player ? 'player' : 'npc',
      u16Offset: null,
      u32Offset: null,
    };
  }
  const offsets = MODEL_CONSTANTS.saveDestinationOffsets;
  if (player) {
    return {
      success: true,
      reason: null,
      kind: 'player',
      u16Offset:
        offsets.playerU16Base
        + offsets.playerSlotBlock
        + (slot * 32 + index) * 2,
      u32Offset:
        offsets.playerU32Base
        + offsets.playerSlotBlock
        + (slot * 16 + index) * 4,
    };
  }
  return {
    success: true,
    reason: null,
    kind: 'npc',
    u16Offset:
      offsets.npcU16Base
      + offsets.npcSlotBlock
      + (slot * 32 + index) * 2,
    u32Offset:
      offsets.npcU32Base
      + offsets.npcSlotBlock
      + (slot * 16 + index) * 4,
  };
}

function standardHate(casterLevel) {
  return Math.pow(
    requireFinite(casterLevel, 'casterLevel'),
    MODEL_CONSTANTS.f64.hateExponent,
  ) * MODEL_CONSTANTS.f64.hateFactor;
}

export function modelChangespeed({
  casterPresent = true,
  victimPresent = true,
  artPresent = true,
  casterFlags = 0,
  victimFlags = 0,
  effectIndex = 0,
  statusSlot = 0,
  artEffectId = 17,
  artHostile,
  amount,
  skillValue,
  minSkillValue,
  minValue,
  maxValue,
  stat,
  speedBefore = 0,
  managerPresent = true,
  victimRawKind = 0,
  saveReturn = 1,
  casterLevel = 1,
} = {}) {
  const index = requireInteger(effectIndex, 'effectIndex');
  const slot = requireInteger(statusSlot, 'statusSlot');
  const effectId = requireInteger(artEffectId, 'artEffectId');
  const hostile = requireInteger(artHostile, 'artHostile');
  const casterBits = requireInt32(casterFlags, 'casterFlags');
  const victimBits = requireInt32(victimFlags, 'victimFlags');
  const priorSpeed = requireInt32(speedBefore, 'speedBefore');
  const rawKind = requireInteger(victimRawKind, 'victimRawKind');
  const empty = (reason) => ({
    gatePassed: false,
    reason,
    trace: [],
    amount: null,
    speedBefore: priorSpeed,
    speedAfter: priorSpeed,
    wroteSpeed: false,
    saveAttempted: false,
    saveReturned: null,
    saveDestination: null,
    modspeedCalled: false,
    modspeedArg: null,
    standardHate: null,
    hate: null,
    memoryCall: null,
    stoppedAt: reason,
  });
  if (casterPresent !== true) return empty('caster-missing');
  if (victimPresent !== true) return empty('victim-missing');
  if (artPresent !== true) return empty('art-missing');
  if (index < 0 || index > 3) return empty('effect-index-out-of-range');
  if (slot < 0 || slot > 0x10) return empty('status-slot-out-of-range');
  if ((casterBits & MODEL_CONSTANTS.activeGateMask) !== 0) {
    return empty('caster-active-gate-set');
  }
  if ((victimBits & MODEL_CONSTANTS.activeGateMask) !== 0) {
    return empty('victim-active-gate-set');
  }
  const resolvedAmount = amount !== undefined
    ? requireInt32(amount, 'amount')
    : modelGeneralNonrandom({
      skillValue,
      minSkillValue,
      minValue,
      maxValue,
      stat,
    }).result;
  const trace = ['calc_general_nonrandom'];
  if (resolvedAmount === 0) {
    return {
      gatePassed: true,
      reason: null,
      trace,
      amount: 0,
      speedBefore: priorSpeed,
      speedAfter: priorSpeed,
      wroteSpeed: false,
      saveAttempted: false,
      saveReturned: null,
      saveDestination: null,
      modspeedCalled: false,
      modspeedArg: null,
      standardHate: null,
      hate: null,
      memoryCall: null,
      stoppedAt: 'amount-zero',
    };
  }
  const speedAfter = (priorSpeed + resolvedAmount) | 0;
  trace.push('write-victim+0xb98');
  const destination = modelSaveBuffDestination({
    victimPresent,
    managerPresent,
    victimRawKind: rawKind,
    statusSlot: slot,
    effectIndex: index,
  });
  const requestedSave = saveReturn === true ? 1 : saveReturn === false ? 0 : saveReturn;
  let resolvedSave = requireInteger(requestedSave, 'saveReturn');
  if (resolvedSave !== 0 && resolvedSave !== 1) {
    throw new E191Error(
      E191_ERROR_CODES.INVALID_MODEL_INPUT,
      'saveReturn must be 0 or 1',
    );
  }
  if (!destination.success) resolvedSave = 0;
  trace.push('spawn_save_buff_result');
  const baseResult = {
    gatePassed: true,
    reason: null,
    trace,
    amount: resolvedAmount,
    speedBefore: priorSpeed,
    speedAfter,
    wroteSpeed: true,
    saveAttempted: true,
    saveReturned: resolvedSave,
    saveDestination: destination,
    saveArgs: {
      victim: 'victim',
      statusSlot: slot,
      effectIndex: index,
      artEffectId: effectId,
      amount: resolvedAmount,
    },
    modspeedCalled: false,
    modspeedArg: null,
    standardHate: null,
    hate: null,
    memoryCall: null,
    stoppedAt: 'save-failed',
  };
  if (resolvedSave === 0) return baseResult;
  trace.push('spawn_change_modspeed');
  baseResult.modspeedCalled = true;
  baseResult.modspeedArg = 1;
  baseResult.stoppedAt = 'completed';
  const maskedKind = normalizeSpawnKind(rawKind);
  if (
    hostile === 1
    && MODEL_CONSTANTS.npcKinds.includes(maskedKind)
  ) {
    const hateValue = standardHate(casterLevel);
    const resolvedHate = Math.abs(
      Math.trunc(hateValue * MODEL_CONSTANTS.f64.half),
    );
    trace.push('get_standard_hate_value', 'npc_memory_spawn_hostile_action');
    baseResult.standardHate = hateValue;
    baseResult.hate = resolvedHate;
    baseResult.memoryCall = {
      call: 'npc_memory_spawn_hostile_action',
      target: 'caster',
      hate: resolvedHate,
      fourthArg: 0,
    };
  }
  return baseResult;
}

export function modelManaburn({
  casterPresent = true,
  victimPresent = true,
  artPresent = true,
  casterFlags = 0,
  victimFlags = 0,
  effectIndex = 0,
  artHostile,
  amount,
  skillValue,
  minSkillValue,
  minValue,
  maxValue,
  stat,
  resistDice = 0,
  victimMultiplier = 1,
  victimMana = 0,
  victimMaxMana = 0,
  victimRawKind = 0,
  notifyArg = true,
  casterLevel = 1,
} = {}) {
  const index = requireInteger(effectIndex, 'effectIndex');
  const hostile = requireInteger(artHostile, 'artHostile');
  const casterBits = requireInt32(casterFlags, 'casterFlags');
  const victimBits = requireInt32(victimFlags, 'victimFlags');
  const rawKind = requireInteger(victimRawKind, 'victimRawKind');
  const failure = (reason) => ({
    gatePassed: false,
    reason,
    trace: [],
    amount: null,
    manaUpdateCalled: false,
    manaUpdate: null,
    standardHate: null,
    hate: null,
    memoryCall: null,
  });
  if (casterPresent !== true) return failure('caster-missing');
  if (victimPresent !== true) return failure('victim-missing');
  if (artPresent !== true) return failure('art-missing');
  if (index < 0 || index > 3) return failure('effect-index-out-of-range');
  if ((casterBits & MODEL_CONSTANTS.activeGateMask) !== 0) {
    return failure('caster-active-gate-set');
  }
  if ((victimBits & MODEL_CONSTANTS.activeGateMask) !== 0) {
    return failure('victim-active-gate-set');
  }
  const resolvedAmount = amount !== undefined
    ? requireInt32(amount, 'amount')
    : modelGeneralRandomE191({
      skillValue,
      minSkillValue,
      minValue,
      maxValue,
      stat,
      resistDice,
      victimMultiplier,
    }).result;
  const trace = ['calc_general_random', 'spawn_mana_update'];
  const manaUpdate = modelSpawnManaUpdate({
    victimPresent,
    victimMana,
    victimMaxMana,
    victimRawKind: rawKind,
    delta: resolvedAmount,
    notifyArg,
  });
  const hateValue = standardHate(casterLevel);
  const resolvedHate = Math.abs(
    Math.trunc(hateValue * MODEL_CONSTANTS.f64.half),
  );
  trace.push('get_standard_hate_value');
  let memoryCall = null;
  const maskedKind = normalizeSpawnKind(rawKind);
  if (
    hostile === 1
    && MODEL_CONSTANTS.npcKinds.includes(maskedKind)
  ) {
    trace.push('npc_memory_spawn_hostile_action');
    memoryCall = {
      call: 'npc_memory_spawn_hostile_action',
      target: 'caster',
      hate: resolvedHate,
      fourthArg: 0,
    };
  }
  return {
    gatePassed: true,
    reason: null,
    trace,
    amount: resolvedAmount,
    manaUpdateCalled: true,
    manaUpdate,
    standardHate: hateValue,
    hate: resolvedHate,
    memoryCall,
  };
}

const EFFECT_HANDLERS = Object.freeze({
  1: Object.freeze({
    kind: 'direct',
    dispatcher: 'do_direct_effect',
    handler: 'do_direct_effect_healdmg',
  }),
  17: Object.freeze({
    kind: 'buff',
    dispatcher: 'do_buff_effect',
    handler: 'do_buff_effect_changespeed',
  }),
  24: Object.freeze({
    kind: 'direct',
    dispatcher: 'do_direct_effect',
    handler: 'do_direct_effect_manaburn',
  }),
});

export function modelCastArtEffectLoop({
  casterId = 'caster',
  victimId = 'caster',
  targetId = 'target',
  slots = [],
} = {}) {
  if (!Array.isArray(slots)) {
    throw new E191Error(
      E191_ERROR_CODES.INVALID_MODEL_INPUT,
      'slots must be an array',
    );
  }
  const ordered = slots.map((slot, index) => ({
    slot: Number.isInteger(slot?.slot) ? slot.slot : index,
    effect: requireInteger(slot?.effect ?? 0, `slots[${index}].effect`),
    min: requireInt32(slot?.min ?? 0, `slots[${index}].min`),
    max: requireInt32(slot?.max ?? 0, `slots[${index}].max`),
    radius: requireInteger(slot?.radius ?? 0, `slots[${index}].radius`),
    time: requireInteger(slot?.time ?? 0, `slots[${index}].time`),
  })).sort((left, right) => left.slot - right.slot);
  const executed = [];
  const skipped = [];
  const delayed = [];
  for (const slot of ordered) {
    if (slot.effect === 0) {
      skipped.push({ slot: slot.slot, effect: slot.effect, reason: 'zero-effect' });
      continue;
    }
    if (slot.min === 0 && victimId !== targetId) {
      skipped.push({
        slot: slot.slot,
        effect: slot.effect,
        reason: 'zero-min-non-target-victim',
      });
      continue;
    }
    if (slot.time !== 0) {
      delayed.push({
        slot: slot.slot,
        effect: slot.effect,
        delayField: slot.time,
        targetId,
      });
      continue;
    }
    const handler = EFFECT_HANDLERS[slot.effect] ?? null;
    executed.push({
      slot: slot.slot,
      effect: slot.effect,
      min: slot.min,
      max: slot.max,
      radius: slot.radius,
      time: slot.time,
      kind: handler?.kind ?? 'unmodeled',
      dispatcher: handler?.dispatcher ?? null,
      handler: handler?.handler ?? null,
    });
  }
  return {
    casterId,
    victimId,
    targetId,
    executed,
    skipped,
    delayed,
  };
}

export function modelAreaRadiusZeroFallback({
  radius,
  selection = 4,
} = {}) {
  const value = requireInteger(radius, 'radius');
  if (value < 0 || value > 0xffff) {
    throw new E191Error(
      E191_ERROR_CODES.INVALID_MODEL_INPUT,
      'radius must fit uint16',
    );
  }
  const resolvedSelection = requireInteger(selection, 'selection');
  return {
    radius: value,
    selection: resolvedSelection,
    scaledRadius: value * MODEL_CONSTANTS.f32.fiveHundredths,
    fallbackToCasterSelf: value === 0,
    castArtVictim: value === 0 ? 'caster' : null,
    candidateIterationBoundary: value === 0 ? 'not-entered' : 'runtime-open',
  };
}

export function modelArt832BulletBoundary({
  bulletVisual = 2,
  selection = 4,
} = {}) {
  const visual = requireInteger(bulletVisual, 'bulletVisual');
  const selected = requireInteger(selection, 'selection');
  if (visual !== 0) {
    return {
      bulletVisual: visual,
      selection: selected,
      route: 'bullet',
      calls: ['make_bullet', 'add_bullet', 'spawn_bullet_msg'],
      immediateAreaCast: false,
      effect1AtCastMoment: false,
      hitRedispatchBoundary:
        'perform_bullet default branch calls area_cast_art; live flight/hit remains open',
    };
  }
  const selectionTarget = selected === 2
    ? 'group_cast_art'
    : selected === 3
      ? 'area_cast_art_except_me'
      : selected === 5
        ? 'groupselect_cast_art'
        : 'area_cast_art';
  return {
    bulletVisual: 0,
    selection: selected,
    route: 'selection-dispatch',
    calls: [selectionTarget],
    immediateAreaCast: selectionTarget === 'area_cast_art',
    effect1AtCastMoment: null,
    selectionTarget,
    hitRedispatchBoundary: null,
  };
}

export function modelResistDiceFormula(rawVsResist) {
  const raw = requireInteger(rawVsResist, 'rawVsResist');
  const table = {
    1: { element: 'fire', count: 17, sides: 5 },
    2: { element: 'water', count: 25, sides: 3 },
    3: { element: 'wind', count: 14, sides: 6 },
    4: { element: 'earth', count: 20, sides: 4 },
    5: { element: 'spirit', count: 33, sides: 2 },
    6: { element: 'physical', count: 25, sides: 3 },
    7: { element: 'irresistible', count: 33, sides: 2 },
  };
  return table[raw]
    ? { rawVsResist: raw, mapped: true, ...table[raw] }
    : {
      rawVsResist: raw,
      mapped: false,
      element: null,
      count: 0,
      sides: 0,
    };
}

function artRuntimeFixtures(artById) {
  const rows = {};
  for (const art of TARGET_ART_SPECS) {
    const radius = Math.max(...art.effects.map((slot) => slot.radius));
    const loop = modelCastArtEffectLoop({
      casterId: 'caster',
      victimId: 'caster',
      targetId: 'chosen-target',
      slots: art.effects.map((slot, slotIndex) => ({
        slot: slotIndex,
        ...slot,
      })),
    });
    const route = modelArt832BulletBoundary({
      bulletVisual: art.bulletVisuals[0],
      selection: art.selection,
    });
    rows[String(art.artId)] = {
      artId: art.artId,
      hostile: art.hostile,
      selection: art.selection,
      bulletVisual1: art.bulletVisuals[0],
      maxEffectRadius: radius,
      route,
      areaRadiusFallback: modelAreaRadiusZeroFallback({
        radius,
        selection: art.selection,
      }),
      castArtLoopDiagnostic: loop,
      castMomentEffectExecution:
        route.route === 'bullet' ? 'bypassed-by-bullet-route' : 'cast-art-loop',
      runtimeObservation: artById.has(art.artId),
    };
  }
  return rows;
}

export function runE191Models(artById = new Map()) {
  const nonrandomFixtures = [
    {
      id: 'nonrandom.standard',
      input: {
        skillValue: 5,
        minSkillValue: 2,
        minValue: 10,
        maxValue: 30,
        stat: 40,
      },
      expected: {
        amount: 5,
        interpolated: 70,
        product: 2_800,
        result: 27,
      },
    },
    {
      id: 'nonrandom.negative-skill-clamp',
      input: {
        skillValue: -5,
        minSkillValue: 2,
        minValue: 10,
        maxValue: 30,
        stat: 40,
      },
      expected: {
        amount: 0,
        interpolated: -30,
        product: -1_200,
        result: -11,
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelGeneralNonrandom(fixture.input),
  }));

  const randomFixtures = [
    {
      id: 'random.standard',
      input: {
        skillValue: 10,
        minSkillValue: 0,
        minValue: 100,
        maxValue: 200,
        stat: 50,
        resistDice: 3,
        victimMultiplier: 1.5,
      },
      expected: {
        amount: 10,
        interpolated: 1_100,
        product: 55_000,
        resistScaled: 32,
        result: 48,
      },
    },
    {
      id: 'random.zero-dice',
      input: {
        skillValue: 10,
        minSkillValue: 0,
        minValue: 100,
        maxValue: 200,
        stat: 50,
        resistDice: 0,
        victimMultiplier: 1.5,
      },
      expected: {
        amount: 10,
        interpolated: 1_100,
        product: 55_000,
        resistScaled: 0,
        result: 0,
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelGeneralRandomE191(fixture.input),
  }));

  const spawnSkillFixtures = [
    {
      id: 'spawnSkill.player',
      input: {
        spawnRawKind: 2,
        managerPresent: true,
        skillSlot: 3,
        baseSkill: 120,
        skillBonus: 0xfff6,
      },
      expected: {
        value: 110,
        kind: 'player',
        source: 'get_player_skill+spawn.c1e',
        bonusWord: 0xfff6,
      },
    },
    {
      id: 'spawnSkill.npc',
      input: {
        spawnRawKind: 0x19,
        managerPresent: true,
        skillSlot: 2,
        baseSkill: 300,
        skillBonus: 7,
      },
      expected: {
        value: 307,
        kind: 'npc',
        source: 'get_npc_skill+spawn.c1e',
        bonusWord: 7,
      },
    },
    {
      id: 'spawnSkill.slot-zero',
      input: {
        spawnRawKind: 2,
        managerPresent: true,
        skillSlot: 0,
        baseSkill: 999,
        skillBonus: 1,
      },
      expected: {
        value: -2,
        kind: null,
        source: null,
        bonusWord: 1,
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelGetSpawnSkill(fixture.input),
  }));

  const manaFixtures = [
    {
      id: 'mana.delta-zero',
      input: {
        victimRawKind: 2,
        victimMana: 50,
        victimMaxMana: 100,
        delta: 0,
      },
      expected: {
        entered: false,
        applied: false,
        reason: 'delta-zero',
        manaBefore: 50,
        manaAfter: 50,
        changed: false,
        notified: false,
        notification: null,
      },
    },
    {
      id: 'mana.player-notify',
      input: {
        victimRawKind: 0x17,
        victimMana: 50,
        victimMaxMana: 100,
        delta: -30,
      },
      expected: {
        entered: true,
        applied: true,
        reason: null,
        manaBefore: 50,
        manaAfter: 20,
        changed: true,
        notified: true,
        notification: 'player_mana_update',
      },
    },
    {
      id: 'mana.npc-no-notify',
      input: {
        victimRawKind: 4,
        victimMana: 50,
        victimMaxMana: 100,
        delta: 70,
      },
      expected: {
        entered: true,
        applied: true,
        reason: null,
        manaBefore: 50,
        manaAfter: 100,
        changed: true,
        notified: false,
        notification: null,
      },
    },
    {
      id: 'mana.lower-clamp',
      input: {
        victimRawKind: 2,
        victimMana: 10,
        victimMaxMana: 100,
        delta: -50,
      },
      expected: {
        entered: true,
        applied: true,
        reason: null,
        manaBefore: 10,
        manaAfter: 0,
        changed: true,
        notified: true,
        notification: 'player_mana_update',
      },
    },
    {
      id: 'mana.notify-suppressed',
      input: {
        victimRawKind: 2,
        victimMana: 10,
        victimMaxMana: 100,
        delta: 1,
        notifyArg: false,
      },
      expected: {
        entered: true,
        applied: true,
        reason: null,
        manaBefore: 10,
        manaAfter: 11,
        changed: true,
        notified: false,
        notification: null,
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelSpawnManaUpdate(fixture.input),
  }));

  const saveDestinationFixtures = [
    {
      id: 'save.player.slot3.effect1',
      input: {
        victimRawKind: 2,
        managerPresent: true,
        statusSlot: 3,
        effectIndex: 1,
      },
      expected: {
        success: true,
        reason: null,
        kind: 'player',
        u16Offset: 0x10 + 0xc0 + (3 * 32 + 1) * 2,
        u32Offset: 0x18 + 0xc0 + (3 * 16 + 1) * 4,
      },
    },
    {
      id: 'save.npc.slot2.effect0',
      input: {
        victimRawKind: 0x19,
        managerPresent: true,
        statusSlot: 2,
        effectIndex: 0,
      },
      expected: {
        success: true,
        reason: null,
        kind: 'npc',
        u16Offset: 0x04 + 0x70 + (2 * 32 + 0) * 2,
        u32Offset: 0x0c + 0x70 + (2 * 16 + 0) * 4,
      },
    },
    {
      id: 'save.slot-out-of-range',
      input: {
        victimRawKind: 2,
        managerPresent: true,
        statusSlot: 17,
        effectIndex: 0,
      },
      expected: {
        success: false,
        reason: 'status-slot-out-of-range',
        kind: null,
        u16Offset: null,
        u32Offset: null,
      },
    },
    {
      id: 'save.manager-missing',
      input: {
        victimRawKind: 2,
        managerPresent: false,
        statusSlot: 0,
        effectIndex: 0,
      },
      expected: {
        success: false,
        reason: 'manager-missing',
        kind: 'player',
        u16Offset: null,
        u32Offset: null,
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelSaveBuffDestination(fixture.input),
  }));

  const changespeedFixtures = [
    {
      id: 'changespeed.amount-zero',
      input: {
        artHostile: 1,
        amount: 0,
        victimRawKind: 4,
        victimFlags: 0,
      },
      expected: {
        gatePassed: true,
        reason: null,
        trace: ['calc_general_nonrandom'],
        amount: 0,
        speedBefore: 0,
        speedAfter: 0,
        wroteSpeed: false,
        saveAttempted: false,
        saveReturned: null,
        saveDestination: null,
        modspeedCalled: false,
        modspeedArg: null,
        standardHate: null,
        hate: null,
        memoryCall: null,
        stoppedAt: 'amount-zero',
      },
    },
    {
      id: 'changespeed.save-failure',
      input: {
        artHostile: 1,
        amount: 27,
        speedBefore: 10,
        victimRawKind: 4,
        saveReturn: 0,
        casterLevel: 10,
      },
      expected: {
        gatePassed: true,
        reason: null,
        trace: ['calc_general_nonrandom', 'write-victim+0xb98', 'spawn_save_buff_result'],
        amount: 27,
        speedBefore: 10,
        speedAfter: 37,
        wroteSpeed: true,
        saveAttempted: true,
        saveReturned: 0,
        saveDestination: {
          success: true,
          reason: null,
          kind: 'npc',
          u16Offset: 116,
          u32Offset: 124,
        },
        saveArgs: {
          victim: 'victim',
          statusSlot: 0,
          effectIndex: 0,
          artEffectId: 17,
          amount: 27,
        },
        modspeedCalled: false,
        modspeedArg: null,
        standardHate: null,
        hate: null,
        memoryCall: null,
        stoppedAt: 'save-failed',
      },
    },
    {
      id: 'changespeed.hostile-npc-memory',
      input: {
        artHostile: 1,
        amount: 27,
        speedBefore: 10,
        victimRawKind: 4,
        saveReturn: 1,
        casterLevel: 10,
      },
      expected: {
        gatePassed: true,
        reason: null,
        trace: [
          'calc_general_nonrandom',
          'write-victim+0xb98',
          'spawn_save_buff_result',
          'spawn_change_modspeed',
          'get_standard_hate_value',
          'npc_memory_spawn_hostile_action',
        ],
        amount: 27,
        speedBefore: 10,
        speedAfter: 37,
        wroteSpeed: true,
        saveAttempted: true,
        saveReturned: 1,
        saveDestination: {
          success: true,
          reason: null,
          kind: 'npc',
          u16Offset: 116,
          u32Offset: 124,
        },
        saveArgs: {
          victim: 'victim',
          statusSlot: 0,
          effectIndex: 0,
          artEffectId: 17,
          amount: 27,
        },
        modspeedCalled: true,
        modspeedArg: 1,
        standardHate: Math.pow(10, 1.5) * 0.4,
        hate: 6,
        memoryCall: {
          call: 'npc_memory_spawn_hostile_action',
          target: 'caster',
          hate: 6,
          fourthArg: 0,
        },
        stoppedAt: 'completed',
      },
    },
    {
      id: 'changespeed.friendly-npc-no-memory',
      input: {
        artHostile: 2,
        amount: 27,
        speedBefore: 10,
        victimRawKind: 4,
        saveReturn: 1,
        casterLevel: 10,
      },
      expected: {
        gatePassed: true,
        reason: null,
        trace: [
          'calc_general_nonrandom',
          'write-victim+0xb98',
          'spawn_save_buff_result',
          'spawn_change_modspeed',
        ],
        amount: 27,
        speedBefore: 10,
        speedAfter: 37,
        wroteSpeed: true,
        saveAttempted: true,
        saveReturned: 1,
        saveDestination: {
          success: true,
          reason: null,
          kind: 'npc',
          u16Offset: 116,
          u32Offset: 124,
        },
        saveArgs: {
          victim: 'victim',
          statusSlot: 0,
          effectIndex: 0,
          artEffectId: 17,
          amount: 27,
        },
        modspeedCalled: true,
        modspeedArg: 1,
        standardHate: null,
        hate: null,
        memoryCall: null,
        stoppedAt: 'completed',
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelChangespeed(fixture.input),
  }));

  const manaburnFixtures = [
    {
      id: 'manaburn.delta-zero-still-hates',
      input: {
        artHostile: 1,
        amount: 0,
        victimMana: 80,
        victimMaxMana: 100,
        victimRawKind: 4,
        casterLevel: 10,
      },
      expected: {
        gatePassed: true,
        reason: null,
        trace: [
          'calc_general_random',
          'spawn_mana_update',
          'get_standard_hate_value',
          'npc_memory_spawn_hostile_action',
        ],
        amount: 0,
        manaUpdateCalled: true,
        manaUpdate: {
          entered: false,
          applied: false,
          reason: 'delta-zero',
          manaBefore: 80,
          manaAfter: 80,
          changed: false,
          notified: false,
          notification: null,
        },
        standardHate: Math.pow(10, 1.5) * 0.4,
        hate: 6,
        memoryCall: {
          call: 'npc_memory_spawn_hostile_action',
          target: 'caster',
          hate: 6,
          fourthArg: 0,
        },
      },
    },
    {
      id: 'manaburn.player-mp-update',
      input: {
        artHostile: 1,
        amount: -40,
        victimMana: 80,
        victimMaxMana: 100,
        victimRawKind: 2,
        casterLevel: 10,
      },
      expected: {
        gatePassed: true,
        reason: null,
        trace: ['calc_general_random', 'spawn_mana_update', 'get_standard_hate_value'],
        amount: -40,
        manaUpdateCalled: true,
        manaUpdate: {
          entered: true,
          applied: true,
          reason: null,
          manaBefore: 80,
          manaAfter: 40,
          changed: true,
          notified: true,
          notification: 'player_mana_update',
        },
        standardHate: Math.pow(10, 1.5) * 0.4,
        hate: 6,
        memoryCall: null,
      },
    },
    {
      id: 'manaburn.hostile2-empty-branch',
      input: {
        artHostile: 2,
        amount: 25,
        victimMana: 80,
        victimMaxMana: 100,
        victimRawKind: 4,
        casterLevel: 10,
      },
      expected: {
        gatePassed: true,
        reason: null,
        trace: ['calc_general_random', 'spawn_mana_update', 'get_standard_hate_value'],
        amount: 25,
        manaUpdateCalled: true,
        manaUpdate: {
          entered: true,
          applied: true,
          reason: null,
          manaBefore: 80,
          manaAfter: 100,
          changed: true,
          notified: false,
          notification: null,
        },
        standardHate: Math.pow(10, 1.5) * 0.4,
        hate: 6,
        memoryCall: null,
      },
    },
    {
      id: 'manaburn.active-gate',
      input: {
        artHostile: 1,
        amount: 25,
        victimMana: 80,
        victimMaxMana: 100,
        victimRawKind: 4,
        victimFlags: 0x200,
        casterLevel: 10,
      },
      expected: {
        gatePassed: false,
        reason: 'victim-active-gate-set',
        trace: [],
        amount: null,
        manaUpdateCalled: false,
        manaUpdate: null,
        standardHate: null,
        hate: null,
        memoryCall: null,
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelManaburn(fixture.input),
  }));

  const art4672 = TARGET_ART_SPECS.find((art) => art.artId === 4672);
  const art1512 = TARGET_ART_SPECS.find((art) => art.artId === 1512);
  const art10061 = TARGET_ART_SPECS.find((art) => art.artId === 10061);
  const loopFixtures = [
    {
      id: 'loop.art4672.effect1-then-effect24',
      input: {
        slots: art4672.effects.map((slot, slotIndex) => ({ slot: slotIndex, ...slot })),
      },
      expected: {
        casterId: 'caster',
        victimId: 'caster',
        targetId: 'target',
        executed: [
          {
            slot: 0,
            effect: 1,
            min: -1_416,
            max: -1_578,
            radius: 0,
            time: 0,
            kind: 'direct',
            dispatcher: 'do_direct_effect',
            handler: 'do_direct_effect_healdmg',
          },
          {
            slot: 1,
            effect: 24,
            min: -39,
            max: -42,
            radius: 0,
            time: 0,
            kind: 'direct',
            dispatcher: 'do_direct_effect',
            handler: 'do_direct_effect_manaburn',
          },
        ],
        skipped: [
          { slot: 2, effect: 0, reason: 'zero-effect' },
          { slot: 3, effect: 0, reason: 'zero-effect' },
        ],
        delayed: [],
      },
    },
    {
      id: 'loop.art1512.effect1-only',
      input: {
        slots: art1512.effects.map((slot, slotIndex) => ({ slot: slotIndex, ...slot })),
      },
      expected: {
        casterId: 'caster',
        victimId: 'caster',
        targetId: 'target',
        executed: [
          {
            slot: 0,
            effect: 1,
            min: 546,
            max: 571,
            radius: 0,
            time: 0,
            kind: 'direct',
            dispatcher: 'do_direct_effect',
            handler: 'do_direct_effect_healdmg',
          },
        ],
        skipped: [
          { slot: 1, effect: 0, reason: 'zero-effect' },
          { slot: 2, effect: 0, reason: 'zero-effect' },
          { slot: 3, effect: 0, reason: 'zero-effect' },
        ],
        delayed: [],
      },
    },
    {
      id: 'loop.art10061.effect17-only',
      input: {
        slots: art10061.effects.map((slot, slotIndex) => ({ slot: slotIndex, ...slot })),
      },
      expected: {
        casterId: 'caster',
        victimId: 'caster',
        targetId: 'target',
        executed: [
          {
            slot: 0,
            effect: 17,
            min: 10,
            max: 10,
            radius: 0,
            time: 0,
            kind: 'buff',
            dispatcher: 'do_buff_effect',
            handler: 'do_buff_effect_changespeed',
          },
        ],
        skipped: [
          { slot: 1, effect: 0, reason: 'zero-effect' },
          { slot: 2, effect: 0, reason: 'zero-effect' },
          { slot: 3, effect: 0, reason: 'zero-effect' },
        ],
        delayed: [],
      },
    },
  ].map((fixture) => ({
    ...fixture,
    actual: modelCastArtEffectLoop(fixture.input),
  }));

  const radiusFixtures = [
    {
      id: 'radius.zero-self-fallback',
      actual: modelAreaRadiusZeroFallback({ radius: 0, selection: 4 }),
      expected: {
        radius: 0,
        selection: 4,
        scaledRadius: 0,
        fallbackToCasterSelf: true,
        castArtVictim: 'caster',
        candidateIterationBoundary: 'not-entered',
      },
    },
    {
      id: 'radius.positive-candidate-boundary',
      actual: modelAreaRadiusZeroFallback({ radius: 100, selection: 4 }),
      expected: {
        radius: 100,
        selection: 4,
        scaledRadius: 100 * Math.fround(0.05),
        fallbackToCasterSelf: false,
        castArtVictim: null,
        candidateIterationBoundary: 'runtime-open',
      },
    },
  ];

  const bulletFixtures = [
    {
      id: 'bullet.art832',
      actual: modelArt832BulletBoundary({ bulletVisual: 2, selection: 4 }),
      expected: {
        bulletVisual: 2,
        selection: 4,
        route: 'bullet',
        calls: ['make_bullet', 'add_bullet', 'spawn_bullet_msg'],
        immediateAreaCast: false,
        effect1AtCastMoment: false,
        hitRedispatchBoundary:
          'perform_bullet default branch calls area_cast_art; live flight/hit remains open',
      },
    },
    {
      id: 'bullet.no-visual-default-area',
      actual: modelArt832BulletBoundary({ bulletVisual: 0, selection: 4 }),
      expected: {
        bulletVisual: 0,
        selection: 4,
        route: 'selection-dispatch',
        calls: ['area_cast_art'],
        immediateAreaCast: true,
        effect1AtCastMoment: null,
        selectionTarget: 'area_cast_art',
        hitRedispatchBoundary: null,
      },
    },
  ];

  const resistFixtures = [
    {
      id: 'resist.fire',
      actual: modelResistDiceFormula(1),
      expected: {
        rawVsResist: 1,
        mapped: true,
        element: 'fire',
        count: 17,
        sides: 5,
      },
    },
    {
      id: 'resist.spirit',
      actual: modelResistDiceFormula(5),
      expected: {
        rawVsResist: 5,
        mapped: true,
        element: 'spirit',
        count: 33,
        sides: 2,
      },
    },
    {
      id: 'resist.unmapped',
      actual: modelResistDiceFormula(0),
      expected: {
        rawVsResist: 0,
        mapped: false,
        element: null,
        count: 0,
        sides: 0,
      },
    },
  ];

  return {
    constants: MODEL_CONSTANTS,
    nonrandomFixtures,
    randomFixtures,
    spawnSkillFixtures,
    manaFixtures,
    saveDestinationFixtures,
    changespeedFixtures,
    manaburnFixtures,
    loopFixtures,
    radiusFixtures,
    bulletFixtures,
    resistFixtures,
    artRuntimeFixtures: artRuntimeFixtures(artById),
  };
}

export function modelExpectations(models) {
  const groups = [
    ['model.nonrandom', models.nonrandomFixtures],
    ['model.random', models.randomFixtures],
    ['model.spawn-skill', models.spawnSkillFixtures],
    ['model.mana', models.manaFixtures],
    ['model.save-destination', models.saveDestinationFixtures],
    ['model.changespeed', models.changespeedFixtures],
    ['model.manaburn', models.manaburnFixtures],
    ['model.effect-loop', models.loopFixtures],
    ['model.radius', models.radiusFixtures],
    ['model.bullet', models.bulletFixtures],
    ['model.resist', models.resistFixtures],
  ];
  return groups.flatMap(([area, fixtures]) =>
    fixtures.map((fixture) => ({
      area,
      id: fixture.id,
      expected: fixture.expected,
      actual: fixture.actual,
    })),
  );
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

function jsonValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function sortedNumericObject(entries) {
  return Object.fromEntries(
    [...entries].sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function enumLabel(column, value) {
  if (value === 0 || !column) return null;
  return column.intervalLabels[value - 1] ?? null;
}

function inspectRegularFile(filePath) {
  try {
    const stat = fs.lstatSync(filePath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      return { exists: false, reason: 'not-regular-file' };
    }
    return {
      exists: true,
      absolute: path.resolve(filePath),
      buffer: fs.readFileSync(filePath),
    };
  } catch (error) {
    return {
      exists: false,
      reason: error?.code ?? 'read-error',
      absolute: path.resolve(filePath),
      buffer: null,
    };
  }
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
  for (
    let physicalIndex = 0;
    physicalIndex < raw.physicalRowCount;
    physicalIndex += 1
  ) {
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
    artId: Number(row.item_proc_id) & 0xffff,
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

function artSnapshot(record) {
  const row = record.row;
  return {
    artId: row.ArtID,
    state: record.state,
    minTime: row.mintime,
    maxTime: row.maxtime,
    castingTime: row.castingtime,
    recastingTime: row.recastingtime,
    downtime: row.downtime,
    range: row.range,
    aimType: row.aimtype,
    selection: row.selection,
    hostile: row.hostile,
    target: row.target,
    vsResist: row.vs_resist,
    buffId: row.buff_id,
    zoneType: row.zonetype,
    bulletSpeed: row.bulletspeed,
    effectedNum: row.effected_num,
    minskillValue: row.minskillvalue,
    maxskillValue: row.maxskillvalue,
    saved: row.saved,
    naturalProb: row.natural_prob,
    effects: [1, 2, 3, 4].map((index) => ({
      effect: row[`effect${index}`],
      min: row[`effect${index}_min`],
      max: row[`effect${index}_max`],
      radius: row[`effect${index}_radius`],
      time: row[`effect${index}_time`],
    })),
    bulletVisuals: [1, 2, 3, 4].map((index) => row[`bulletvisual${index}`]),
    animations: {
      start: row.startanimation,
      charge: row.chargeanimation,
      cast: row.castanimation,
      end: row.endanimation,
    },
    visuals: {
      start: [1, 2, 3, 4].map((index) => row[`startvisual${index}`]),
      charge: [1, 2, 3, 4].map((index) => row[`chargevisual${index}`]),
      bullet: [1, 2, 3, 4].map((index) => row[`bulletvisual${index}`]),
      hit: [1, 2, 3, 4].map((index) => row[`hitvisual${index}`]),
    },
    windows: {
      start: [row.startvisualstart1, row.startvisualend1],
      charge: [row.chargevisualstart1, row.chargevisualend1],
      bullet: [row.bulletvisualstart1, row.bulletvisualend1],
      hit: [row.hitvisualstart1, row.hitvisualend1],
    },
    sounds: {
      start: row.startsound,
      charge: row.chargesound,
      cast: row.castsound,
      end: row.endsound,
      hit: row.hitsound,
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
    statement:
      `${name} FRM/MYD geometry, state census, active rows and E191 key offsets match`,
  };
}

function inspectTables(loaded, collector) {
  const item = readTable(loaded.get('item_frm'), loaded.get('item_myd'), [0xff]);
  const art = readTable(
    loaded.get('art_frm'),
    loaded.get('art_myd'),
    [0xfd, 0xff],
  );
  for (const [name, data, spec] of [
    ['item', item, TABLE_SPECS.item],
    ['art', art, TABLE_SPECS.art],
  ]) {
    const evidence = tableGeometryEvidence(name, data, spec);
    collector.add(
      'table.schema',
      evidence.label,
      evidence.statement,
      evidence.pass,
      evidence.geometry,
    );
  }
  const itemById = new Map(item.records.map((record) => [record.row.ItemID, record]));
  const artById = new Map(art.records.map((record) => [record.row.ArtID, record]));

  const targetItems = TARGET_ITEM_SPECS.map((spec) => {
    const record = itemById.get(spec.itemId);
    const actual = record ? itemSnapshot(record, item.frm) : null;
    const expected = {
      itemId: spec.itemId,
      artId: spec.artId,
      category: spec.category,
      categoryLabel: spec.categoryLabel,
      chargeMaxCounter: spec.chargeMaxCounter,
      icon: spec.icon,
      state: spec.state,
      procCategory: spec.procCategory,
      procCategoryLabel: spec.procCategoryLabel,
      procSkill: spec.procSkill,
      artId1: spec.artId1,
      artId2: spec.artId2,
      artId3: spec.artId3,
      names: spec.names,
    };
    const pass = isDeepStrictEqual(actual, expected);
    collector.add(
      'table.item',
      `table.item.row.${spec.itemId}`,
      `Item ${spec.itemId} matches the frozen E191 row`,
      pass,
      { expected, actual },
    );
    return {
      itemId: spec.itemId,
      family: spec.family,
      pass,
      actual,
    };
  });

  const targetArts = TARGET_ART_SPECS.map((spec) => {
    const record = artById.get(spec.artId);
    const actual = record ? artSnapshot(record) : null;
    const expected = jsonValue(spec);
    const pass = isDeepStrictEqual(actual, expected);
    collector.add(
      'table.art',
      `table.art.row.${spec.artId}`,
      `Art ${spec.artId} matches all frozen E191 combat and presentation fields`,
      pass,
      { expected, actual },
    );
    return {
      artId: spec.artId,
      pass,
      actual,
    };
  });

  return {
    item: {
      geometry: tableGeometryEvidence('item', item, TABLE_SPECS.item).geometry,
      targetRows: targetItems,
    },
    art: {
      geometry: tableGeometryEvidence('art', art, TABLE_SPECS.art).geometry,
      targetRows: targetArts,
    },
    records: { itemById, artById },
  };
}

function inspectElf(elf, collector) {
  const header = {
    type: elf.type,
    machine: elf.machine,
    entry: hex(elf.entry),
    programHeaderCount: elf.programHeaderCount,
    sectionHeaderCount: elf.sectionHeaderCount,
    symbolCount: elf.symbols.length,
  };
  const expectedHeader = {
    type: 2,
    machine: 3,
    entry: '0x0804a250',
    programHeaderCount: 6,
    sectionHeaderCount: 29,
    symbolCount: 3_862,
  };
  collector.add(
    'elf.header',
    'elf.header.identity',
    'zoned ELF32 identity matches the frozen E191 baseline',
    isDeepStrictEqual(header, expectedHeader),
    { expected: expectedHeader, actual: header },
  );

  const spans = FUNCTION_SPECS.map((spec) => {
    const symbol = elf.symbolByName.get(spec.name)?.[0] ?? null;
    let observed = null;
    let pass = false;
    if (symbol) {
      const bytes = elf.readVirtual(symbol.value, symbol.size);
      const instructions = decodeFunction(elf, symbol);
      const last = instructions.at(-1);
      const exactBoundary =
        last.address + last.size === symbol.value + symbol.size;
      observed = {
        name: spec.name,
        address: hex(symbol.value),
        size: symbol.size,
        sha256: sha256(bytes),
        instructions: instructions.length,
        exactBoundary,
      };
      pass =
        symbol.value === spec.address
        && symbol.size === spec.size
        && observed.sha256 === spec.sha256
        && observed.instructions === spec.instructions
        && exactBoundary;
    }
    collector.add(
      'elf.span',
      `elf.span.${spec.name}`,
      `${spec.name} address, size, SHA-256, instruction count and exact boundary match`,
      pass,
      {
        expected: {
          address: hex(spec.address),
          size: spec.size,
          sha256: spec.sha256,
          instructions: spec.instructions,
          exactBoundary: true,
        },
        actual: observed,
      },
    );
    return { ...spec, observed, pass };
  });

  const anchors = BYTE_ANCHOR_SPECS.map((spec) => {
    const actualBytes = elf
      .readVirtual(spec.address, spec.bytes.length / 2)
      .toString('hex');
    const pass = actualBytes === spec.bytes;
    collector.add(
      'elf.anchor',
      `elf.anchor.${spec.id}`,
      `${spec.id} exact bytes at ${hex(spec.address)} match`,
      pass,
      {
        address: hex(spec.address),
        expected: spec.bytes,
        actual: actualBytes,
      },
    );
    return {
      ...spec,
      addressHex: hex(spec.address),
      actualBytes,
      pass,
    };
  });

  const calls = CALL_EDGE_SPECS.map((spec) => {
    const caller = elf.symbolByName.get(spec.caller)?.[0] ?? null;
    const target = elf.symbolByName.get(spec.target)?.[0] ?? null;
    const decoded = decodeInstruction(elf.buffer, spec.site);
    const actualBytes = elf.readVirtual(spec.site, 5).toString('hex');
    const pass =
      caller !== null
      && target !== null
      && spec.site >= caller.value
      && spec.site + 5 <= caller.value + caller.size
      && decoded.kind === 'call'
      && decoded.relativeTarget === target.value;
    collector.add(
      'elf.call',
      `elf.call.${spec.id}`,
      `${spec.caller} directly calls ${spec.target} at ${hex(spec.site)}`,
      pass,
      {
        caller: spec.caller,
        target: spec.target,
        site: hex(spec.site),
        targetAddress: target ? hex(target.value) : null,
        actualBytes,
        decodedKind: decoded.kind,
        decodedTarget:
          decoded.relativeTarget === null
            ? null
            : hex(decoded.relativeTarget),
      },
    );
    return {
      ...spec,
      siteHex: hex(spec.site),
      targetAddress: target ? hex(target.value) : null,
      actualBytes,
      pass,
    };
  });

  const constants = CONSTANT_SPECS.map((spec) => {
    const buffer = elf.readVirtual(spec.address, spec.width);
    const actualBytes = buffer.toString('hex');
    const actualValue =
      spec.kind === 'f32'
        ? buffer.readFloatLE(0)
        : buffer.readDoubleLE(0);
    const pass =
      actualBytes === spec.bytes
      && (spec.kind === 'f32'
        ? isDeepStrictEqual(actualValue, spec.value)
        : actualValue === spec.value);
    collector.add(
      'elf.constant',
      `elf.constant.${spec.id}`,
      `${spec.id} at ${hex(spec.address)} is exact ${spec.bytes} (${spec.kind} ${spec.value})`,
      pass,
      {
        address: hex(spec.address),
        expectedBytes: spec.bytes,
        actualBytes,
        expectedValue: spec.value,
        actualValue,
      },
    );
    return {
      ...spec,
      addressHex: hex(spec.address),
      actualBytes,
      actualValue,
      pass,
    };
  });

  return {
    header,
    spans,
    anchors,
    calls,
    constants,
  };
}

export function verifyE191Evidence() {
  const collector = createAssertionCollector();
  const loaded = new Map();
  for (const spec of INPUT_SPECS) {
    const filePath = spec.absolutePath
      ?? path.resolve(repoRoot, ...spec.logicalPath.split('/'));
    const result = inspectRegularFile(filePath);
    const actualPin = result.buffer ? filePin(result.buffer) : null;
    const pass =
      result.exists
      && actualPin.bytes === spec.bytes
      && actualPin.lines === spec.lines
      && actualPin.sha256 === spec.sha256;
    collector.add(
      'dependency',
      `dependency.${spec.id}`,
      `${spec.logicalPath} exists as a regular file and matches frozen bytes/lines/SHA-256`,
      pass,
      {
        exists: result.exists,
        reason: result.reason ?? null,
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
    'all E191 input ids and logical paths are unique',
    new Set(INPUT_SPECS.map((spec) => spec.id)).size === INPUT_SPECS.length
      && new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size
        === INPUT_SPECS.length,
    {
      count: INPUT_SPECS.length,
      ids: INPUT_SPECS.map((spec) => spec.id),
    },
  );

  const tables = inspectTables(loaded, collector);
  const elf = new Elf32Image(loaded.get('zoned'), 'zoned');
  const elfEvidence = inspectElf(elf, collector);
  const models = runE191Models(tables.records.artById);
  const expectations = modelExpectations(models);
  for (const expectation of expectations) {
    const pass = isDeepStrictEqual(expectation.actual, expectation.expected);
    collector.add(
      expectation.area,
      expectation.id,
      `${expectation.id} matches its deterministic E191 expected object`,
      pass,
      {
        expected: expectation.expected,
        actual: expectation.actual,
      },
    );
  }

  const targetItemById = new Map(
    tables.item.targetRows.map((row) => [row.itemId, row]),
  );
  const targetArtById = new Map(
    tables.art.targetRows.map((row) => [row.artId, row]),
  );

  for (const item of TARGET_ITEM_SPECS) {
    const art = targetArtById.get(item.artId)?.actual ?? null;
    const itemRow = targetItemById.get(item.itemId)?.actual ?? null;
    const pass =
      itemRow !== null
      && art !== null
      && itemRow.artId === art.artId
      && itemRow.itemId === item.itemId;
    collector.add(
      'cross.item-art',
      `cross.item-art.${item.itemId}-${item.artId}`,
      `Item ${item.itemId} resolves to the frozen Art ${item.artId} row`,
      pass,
      {
        itemId: item.itemId,
        artId: item.artId,
        family: item.family,
      },
    );
  }

  const artRouteAssertions = Object.entries(models.artRuntimeFixtures).map(
    ([artId, fixture]) => {
      const is832 = Number(artId) === 832;
      const pass = is832
        ? fixture.route.route === 'bullet'
          && fixture.route.immediateAreaCast === false
          && fixture.castMomentEffectExecution === 'bypassed-by-bullet-route'
        : fixture.route.route === 'selection-dispatch'
          && fixture.route.selectionTarget === 'area_cast_art'
          && fixture.areaRadiusFallback.fallbackToCasterSelf === true
          && fixture.castMomentEffectExecution === 'cast-art-loop';
      collector.add(
        'elf.route',
        `elf.route.art-${artId}`,
        is832
          ? 'Art 832 takes bullet creation/message path and bypasses immediate cast-body area dispatch'
          : `Art ${artId} selection ${fixture.selection} reaches area_cast_art; radius 0 selects caster-self fallback`,
        pass,
        fixture,
      );
      return { artId: Number(artId), pass, ...fixture };
    },
  );

  const assertions = collector.assertions;
  const failedAssertionIds = assertions
    .filter((entry) => entry.pass !== true)
    .map((entry) => entry.id);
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
  assertAllAssertionsPassed(assertions);

  return {
    status: 'static-item-art-elf-and-models-verified',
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
      tables: {
        item: tables.item,
        art: tables.art,
      },
      elf: elfEvidence,
      artRoutes: artRouteAssertions,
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

function schemaPayload(evidence) {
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
    targetTables: {
      item: {
        geometry: evidence.staticEvidence.tables.item.geometry,
        rows: evidence.staticEvidence.tables.item.targetRows.map((row) => ({
          itemId: row.itemId,
          family: row.family,
          pass: row.pass,
        })),
      },
      art: {
        geometry: evidence.staticEvidence.tables.art.geometry,
        rows: evidence.staticEvidence.tables.art.targetRows.map((row) => ({
          artId: row.artId,
          pass: row.pass,
        })),
      },
    },
    elfEvidence: {
      header: evidence.staticEvidence.elf.header,
      spans: evidence.staticEvidence.elf.spans.map((span) => ({
        name: span.name,
        address: span.observed?.address ?? hex(span.address),
        size: span.size,
        sha256: span.sha256,
        pass: span.pass,
      })),
      anchors: evidence.staticEvidence.elf.anchors.map((anchor) => ({
        id: anchor.id,
        address: anchor.addressHex,
        bytes: anchor.actualBytes,
        pass: anchor.pass,
      })),
      calls: evidence.staticEvidence.elf.calls.map((call) => ({
        id: call.id,
        site: call.siteHex,
        target: call.target,
        targetAddress: call.targetAddress,
        pass: call.pass,
      })),
      constants: evidence.staticEvidence.elf.constants.map((constant) => ({
        id: constant.id,
        address: constant.addressHex,
        kind: constant.kind,
        value: constant.actualValue,
        bytes: constant.actualBytes,
        pass: constant.pass,
      })),
    },
    artRoutes: evidence.staticEvidence.artRoutes,
    modelFixtures: {
      nonrandom: evidence.modelEvidence.models.nonrandomFixtures,
      random: evidence.modelEvidence.models.randomFixtures,
      spawnSkill: evidence.modelEvidence.models.spawnSkillFixtures,
      mana: evidence.modelEvidence.models.manaFixtures,
      saveDestination: evidence.modelEvidence.models.saveDestinationFixtures,
      changespeed: evidence.modelEvidence.models.changespeedFixtures,
      manaburn: evidence.modelEvidence.models.manaburnFixtures,
      effectLoop: evidence.modelEvidence.models.loopFixtures,
      radius: evidence.modelEvidence.models.radiusFixtures,
      bullet: evidence.modelEvidence.models.bulletFixtures,
      resist: evidence.modelEvidence.models.resistFixtures,
    },
    verification: evidence.verification,
    readonlyBoundary: evidence.readonlyBoundary,
  };
}

function itemArtRow(evidence, itemId) {
  const spec = TARGET_ITEM_SPECS.find((row) => row.itemId === itemId);
  const itemRow = evidence.staticEvidence.tables.item.targetRows.find(
    (row) => row.itemId === itemId,
  )?.actual;
  const artRow = evidence.staticEvidence.tables.art.targetRows.find(
    (row) => row.artId === spec.artId,
  )?.actual;
  return {
    itemId,
    family: spec.family,
    item: itemRow,
    art: artRow,
  };
}

function buildRoutingDocument(evidence) {
  const models = evidence.modelEvidence.models;
  const routes = evidence.staticEvidence.artRoutes;
  const byArt = Object.fromEntries(routes.map((row) => [String(row.artId), row]));
  return {
    schema: ROUTING_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    staticOnly: true,
    runtimeClaim: false,
    runtimeArtLayout: {
      offsets: jsonValue(MODEL_CONSTANTS.runtimeArtOffsets),
      sizes: {
        effectIds: 4,
        effectRadius: 2,
        effectMin: 4,
        effectMax: 4,
        bulletVisual1: 2,
      },
      correction: {
        field: 'effectRadius',
        offset: '0x114',
        priorRisk:
          '0x114 must be treated as radius, not min; get_effect_max_radius and style1 distance gating both read this u16 array.',
        observed:
          'get_effect_max_radius reads [art+4+0x110+i*2]; cast_art reads the same array; read_art_table writes the radius block separately from min at 0x11c.',
      },
    },
    targetItems: TARGET_ITEM_SPECS.map((spec) => ({
      itemId: spec.itemId,
      artId: spec.artId,
      family: spec.family,
      names: spec.names,
      chargeMaxCounter: spec.chargeMaxCounter,
      category: spec.category,
    })),
    itemArtMatrix: TARGET_ITEM_SPECS.map((spec) =>
      itemArtRow(evidence, spec.itemId),
    ),
    routingByArt: {
      832: {
        route: byArt['832'].route,
        castBody: 'bullet visual 1 is nonzero; make_bullet/add_bullet/spawn_bullet_msg run and cast_body bypasses immediate group/area dispatch',
        effect1Boundary:
          'effect1 (-2100,-2300, radius 0, time 0) remains in the Art table but is not executed at cast-body dispatch time',
        hitBoundary:
          'perform_bullet can call area_cast_art on its default branch; live flight, hit timing and re-dispatch target remain open',
        areaDiagnostic: byArt['832'].areaRadiusFallback,
      },
      1512: {
        route: byArt['1512'].route,
        castBody: 'selection 4 falls through to area_cast_art',
        radius: 0,
        target: 'area_cast_art calls cast_art with victim=caster',
        effectOrder: byArt['1512'].castArtLoopDiagnostic.executed,
      },
      4672: {
        route: byArt['4672'].route,
        castBody: 'selection 4 falls through to area_cast_art',
        radius: 0,
        target: 'area_cast_art calls cast_art with victim=caster',
        effectOrder: byArt['4672'].castArtLoopDiagnostic.executed,
      },
      10061: {
        route: byArt['10061'].route,
        castBody: 'selection 1 falls through to area_cast_art',
        radius: 0,
        target: 'area_cast_art calls cast_art with victim=caster',
        effectOrder: byArt['10061'].castArtLoopDiagnostic.executed,
      },
    },
    bulletMessageContract: {
      builder: 'DoStartBulletMsg',
      magic: MODEL_CONSTANTS.bullet.packetMagic,
      payloadLength: MODEL_CONSTANTS.bullet.packetPayloadLength,
      opcode: MODEL_CONSTANTS.bullet.packetOpcode,
      allocationBytes: MODEL_CONSTANTS.bullet.allocationBytes,
      listHead: hex(MODEL_CONSTANTS.bullet.listHeadAddress),
      networkDeliveryStatus: 'open',
    },
    models: {
      bullet: models.bulletFixtures,
      radius: models.radiusFixtures,
      effectLoop: models.loopFixtures,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function buildModelsDocument(evidence) {
  const models = evidence.modelEvidence.models;
  return {
    schema: MODELS_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    staticOnly: true,
    runtimeClaim: false,
    exportedModels: [
      'modelGetSpawnSkill',
      'modelGeneralNonrandom',
      'modelGeneralRandomE191',
      'modelSpawnManaUpdate',
      'modelSaveBuffDestination',
      'modelChangespeed',
      'modelManaburn',
      'modelCastArtEffectLoop',
      'modelAreaRadiusZeroFallback',
      'modelArt832BulletBoundary',
      'modelResistDiceFormula',
    ],
    constants: jsonValue(MODEL_CONSTANTS),
    formulas: {
      getSpawnSkill: {
        gate: 'skillSlot==0, spawn null, manager null or unsupported kind -> -2',
        player:
          'get_player_skill(manager, slot) + int16(spawn + slot*2 + 0xc1e)',
        npc:
          'get_npc_skill(manager, slot) + int16(spawn + slot*2 + 0xc1e)',
      },
      calcGeneralNonrandom: {
        amount: 'max(0, signed32(skillValue))',
        interpolated:
          'signed32(imul32(max-min, amount-minskill) + min)',
        product: 'signed32(imul32(interpolated, stat_bonus_0x13))',
        result: 'trunc(product * f32(0.01))',
      },
      calcGeneralRandom: {
        sharedInterpolation: 'same amount, interpolation, stat bonus as nonrandom',
        resistDice: 'get_resist_dice(u16(art+0xe0))',
        resistScaled:
          'trunc(product * f32(0.01) * resistDice * f32(0.02))',
        result: 'trunc(resistScaled * f32(victim+0xbf8))',
      },
      spawnManaUpdate: {
        earlyReturn: 'victim null or delta==0 returns without update or notification',
        writeOrder: [
          'old=spawn+0xb0',
          'new=signed32(old+delta); store spawn+0xb0',
          'if new<0 store 0',
          'if new>spawn+0xa0 store max',
        ],
        notification:
          'only kind mask 2/0x16, notifyArg nonzero, and new!=old -> player_mana_update',
        npcBehavior: 'clamp/write only; no packet',
      },
      changespeed: {
        gates: [
          'caster/victim/art present',
          'effectIndex 0..3',
          'statusSlot 0..16',
          'caster+0x170 & 0x200 == 0',
          'victim+0x170 & 0x200 == 0',
        ],
        order: [
          'calc_general_nonrandom',
          'amount==0 -> return',
          'victim+0xb98 += amount',
          'spawn_save_buff_result(victim,statusSlot,effectIndex,artEffect,amount)',
          'save==0 -> return; +0xb98 stays modified',
          'spawn_change_modspeed(victim,1)',
          'hostile==1 and NPC kind mask 4/0x18 -> |trunc(standardHate*0.5)| memory',
        ],
      },
      manaburn: {
        gates: [
          'caster/victim/art present',
          'effectIndex 0..3',
          'both +0x170 & 0x200 == 0',
        ],
        order: [
          'calc_general_random',
          'spawn_mana_update(victim,result,1) unconditionally',
          'always compute standard hate',
          'hostile==1 and NPC kind mask 4/0x18 -> memory',
        ],
        deltaZero:
          'spawn_mana_update still receives delta 0 and returns immediately; standard hate is still computed and hostile NPC memory still runs',
      },
      standardHate: {
        value: 'pow(casterLevel, 1.5) * f64(0.4)',
        memoryMagnitude: 'abs(trunc(standardHate * f64(0.5)))',
      },
      saveDestination: {
        player:
          'u16 manager+0x10+0xc0+(slot*32+index)*2; u32 manager+0x18+0xc0+(slot*16+index)*4',
        npc:
          'u16 manager+0x04+0x70+(slot*32+index)*2; u32 manager+0x0c+0x70+(slot*16+index)*4',
        return: '1 when supported kind and manager present; otherwise 0',
      },
    },
    fixtures: {
      nonrandom: models.nonrandomFixtures,
      random: models.randomFixtures,
      spawnSkill: models.spawnSkillFixtures,
      mana: models.manaFixtures,
      saveDestination: models.saveDestinationFixtures,
      changespeed: models.changespeedFixtures,
      manaburn: models.manaburnFixtures,
      effectLoop: models.loopFixtures,
      radius: models.radiusFixtures,
      bullet: models.bulletFixtures,
      resist: models.resistFixtures,
      artRuntime: models.artRuntimeFixtures,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function buildContractDocument(evidence) {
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
      families: ['direct-effect1-24', 'effect17-changespeed'],
      targetItems: TARGET_ITEM_SPECS.map((item) => item.itemId),
      targetArts: TARGET_ART_SPECS.map((art) => art.artId),
      routes: [...ROUTES],
      status:
        'Minimum executable contract for static routing, numeric formulas, mana/speed writes, save gates and open runtime boundaries.',
    },
    corrections: [
      {
        id: 'C1',
        topic: 'Art effect-radius offset',
        conclusion:
          'art+0x114+i*2 is the effect-radius array; art+0x11c+i*4 is effect-min and art+0x12c+i*4 is effect-max.',
        evidence:
          'get_effect_max_radius and cast_art both read [art+4+0x110+i*2]; read_art_table writes the separate blocks.',
      },
      {
        id: 'C2',
        topic: 'spawn_mana_update delta zero',
        conclusion:
          'delta==0 returns at function entry with no write and no notification.',
        consequence:
          'manaburn with a zero result still calls spawn_mana_update and still computes hate, but player_mana_update is not emitted.',
      },
      {
        id: 'C3',
        topic: 'changespeed save failure',
        conclusion:
          'victim+0xb98 is updated before spawn_save_buff_result; save return 0 exits without modspeed or memory and does not roll back the field.',
      },
      {
        id: 'C4',
        topic: 'Art routing',
        conclusion:
          'Art 832 takes the bullet branch and bypasses immediate area dispatch. Art 1512/4672/10061 fall through to area_cast_art; each has max radius 0 and therefore invokes cast_art with victim=caster.',
      },
    ],
    implementationRequirements: [
      {
        id: 'IREQ-01',
        requirement:
          'Read Art effect slots in the proven order effectIds, radius, min, max and execute only effect slots with nonzero effect id after the zero-min/non-target gate.',
        acceptance:
          'Art 4672 dispatches effect1 at slot 0 then effect24 at slot 1; slots 2 and 3 are skipped even when their min/max fields are nonzero.',
      },
      {
        id: 'IREQ-02',
        requirement:
          'Route Art 832 through projectile lifecycle rather than executing its effect1 at cast-body dispatch time.',
        acceptance:
          'Static route model selects make_bullet/add_bullet/spawn_bullet_msg and marks hit re-dispatch as runtime-open.',
      },
      {
        id: 'IREQ-03',
        requirement:
          'Use the exact signed/int32 and f32 constant order for nonrandom/random general calculations.',
        acceptance:
          'Exported golden fixtures match and malformed/non-integer inputs fail closed.',
      },
      {
        id: 'IREQ-04',
        requirement:
          'Apply changespeed in native order: calc amount, zero gate, write +0xb98, save, modspeed, hostile NPC memory.',
        acceptance:
          'amount0 has no side effects; save0 preserves speed write and suppresses modspeed/memory; save1 calls modspeed(1).',
      },
      {
        id: 'IREQ-05',
        requirement:
          'Model manaburn delta0 as an actual spawn_mana_update call that no-ops inside the callee while still computing standard hate.',
        acceptance:
          'delta0 returns mana unchanged and no notification, with hostile NPC memory hate=|trunc(level^1.5*0.4*0.5)|.',
      },
      {
        id: 'IREQ-06',
        requirement:
          'Keep effect slot allocation, tick/save/reconnect/expiry, projectile flight, client UI, packets and Web integration behind explicit open residuals.',
        acceptance:
          'All 15 E191 residuals remain open and no runtime claim is emitted.',
      },
    ],
    effect1Composition: {
      handler: 'do_direct_effect_healdmg',
      frozenNumericBaseline: 'E170 modelGeneralHitpoint/modelHealdmg',
      boundary:
        'E191 pins slot order, self-target radius fallback and invocation; effect1 damage/heal/death/interrupt side effects remain delegated to E170 and runtime residuals.',
      targetCases: {
        1512: { slot: 0, effect: 1, hostile: 2, min: 546, max: 571 },
        4672: { slot: 0, effect: 1, hostile: 1, min: -1_416, max: -1_578 },
        832: {
          slot: 0,
          effect: 1,
          hostile: 1,
          min: -2_100,
          max: -2_300,
          execution: 'deferred behind bullet route; hit behavior open',
        },
      },
    },
    runtimeContracts: {
      spawnMana: {
        offsets: {
          rawKind: 0x04,
          manager: 0x14,
          maxMana: 0xa0,
          mana: 0xb0,
        },
        kindMask: 0xfffe,
        playerKinds: [0x02, 0x16],
        earlyReturnDeltaZero: true,
        notification: 'player_mana_update',
      },
      changespeed: {
        writeOffset: 0xb98,
        effectId: 17,
        effectIndexDomain: [0, 3],
        statusSlotDomain: [0, 16],
        saveOffsets: jsonValue(MODEL_CONSTANTS.saveDestinationOffsets),
        modspeedArg: 1,
        noRollbackOnSaveFailure: true,
      },
      manaburn: {
        effectId: 24,
        effectIndexDomain: [0, 3],
        alwaysCallsManaUpdate: true,
        zeroDeltaIsCalleeNoop: true,
        alwaysComputesStandardHate: true,
        memoryGate: 'art.hostile==1 && victim kind mask in {4,0x18}',
      },
      bullet: jsonValue(MODEL_CONSTANTS.bullet),
    },
    forwardIntegrationPoints: [
      {
        surface: 'item use / scroll consumption',
        safeInputs: ['Item.item_proc_id', 'Art row', 'caster skill slot bonus'],
        models: [
          'modelGetSpawnSkill',
          'modelGeneralNonrandom',
          'modelGeneralRandomE191',
          'modelCastArtEffectLoop',
        ],
      },
      {
        surface: 'HP/MP resources',
        models: ['modelManaburn', 'modelSpawnManaUpdate'],
        note:
          'E170 remains the effect1 HP baseline; E191 supplies effect24 and the corrected zero-delta behavior.',
      },
      {
        surface: 'movement speed buff',
        models: ['modelChangespeed', 'modelSaveBuffDestination'],
        note:
          'Persist +0xb98 delta, save result and modspeed invocation as separate observable events.',
      },
      {
        surface: 'projectile and animation presentation',
        models: ['modelArt832BulletBoundary', 'modelAreaRadiusZeroFallback'],
        note:
          'Do not fabricate a 3D timeline from raw counters until E191-R01/R08/R12 are closed.',
      },
    ],
    residualSummary: {
      total: RESIDUALS.length,
      open: RESIDUALS.length,
      ids: RESIDUALS.map((residual) => residual.id),
    },
    explicitNonClaims: [
      'No live client/server, database, network, GUI, service or original binary execution was performed.',
      'No claim that static bullet routing closes live flight, timing, hit target selection or presentation.',
      'No claim that raw Art timers, animation/visual/sound ids or packet fields close client playback.',
      'No claim that x87 edge behavior, RNG streams, overflow extremes or NaN/Inf paths exactly match live outputs.',
      'No claim that buff slot allocation, expiry, reconnect restore or persistence rollback is closed.',
      'No claim that current Web code consumes these models; product code and E188 Web audit remain unchanged.',
    ],
    residuals: RESIDUALS.map((residual) => ({
      id: residual.id,
      area: residual.area,
      status: residual.status,
    })),
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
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
      open: residuals.filter((row) => row.status === 'open').length,
      closed: residuals.filter((row) => row.status !== 'open').length,
    },
    allOpen: residuals.every((row) => row.status === 'open'),
    openIds: residuals.map((row) => row.id),
    residuals,
    boundary:
      'E191-R01..E191-R15 remain open; deterministic static models do not close live UI, packet order, projectile, RNG/x87 edges, buff lifecycle, speed field consumption, persistence or Web integration.',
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
      e170: 'effect1, mana burn baseline and numeric-resource evidence retained as frozen input',
      e178: 'inventory effect-family dispatch, handler gates and save-address baseline retained as frozen input',
      e188: 'inventory use/drop/equip protocol closure and W067 Web gap audit retained as frozen input',
    },
    staticEvidence: evidence.staticEvidence,
    modelEvidence: evidence.modelEvidence,
    verification: evidence.verification,
    readonlyBoundary: evidence.readonlyBoundary,
  };
}

function buildManifest(evidence, files) {
  const roles = {
    'evidence.json':
      'canonical input, Item/Art, ELF span/anchor/call/constant, model and assertion evidence',
    'item-art-routing.json':
      'target item-to-Art rows, corrected Art runtime layout and route models',
    'direct-speed-models.json':
      'pure model contract, formulas, constants and deterministic fixtures for effect1/17/24',
    'implementation-contract.json':
      'minimum implementable contract, corrections, forward integration points and unresolved boundaries',
    'residuals.json': 'canonical E191-R01..E191-R15 all-open residual register',
  };
  const openCount = RESIDUALS.filter((row) => row.status === 'open').length;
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
      targetItemRows: TARGET_ITEM_SPECS.length,
      targetArtRows: TARGET_ART_SPECS.length,
      serverFunctionSpans: FUNCTION_SPECS.length,
      serverByteAnchors: BYTE_ANCHOR_SPECS.length,
      serverDirectCalls: CALL_EDGE_SPECS.length,
      serverConstants: CONSTANT_SPECS.length,
      modelExpectations: evidence.modelEvidence.expectations.length,
      residualsTotal: RESIDUALS.length,
      residualsOpen: openCount,
    },
    modelSummary: {
      effectFamilies: ['direct-effect1-24', 'effect17-changespeed'],
      itemIds: TARGET_ITEM_SPECS.map((item) => item.itemId),
      artIds: TARGET_ART_SPECS.map((art) => art.artId),
      routes: [...ROUTES],
      bulletPacket: jsonValue(MODEL_CONSTANTS.bullet),
      effectRadiusOffset: hex(MODEL_CONSTANTS.runtimeArtOffsets.effectRadius),
      changespeedWriteOffset: hex(MODEL_CONSTANTS.spawnOffsets.speedDelta),
      deltaZeroManaNoop: true,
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
      sameRunDoubleBuild: true,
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

export function createBundle(evidence = verifyE191Evidence()) {
  assertAllAssertionsPassed(evidence.verification.assertions);
  const documents = {
    'evidence.json': buildEvidenceDocument(evidence),
    'item-art-routing.json': buildRoutingDocument(evidence),
    'direct-speed-models.json': buildModelsDocument(evidence),
    'implementation-contract.json': buildContractDocument(evidence),
    'residuals.json': buildResidualsDocument(),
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
      if (!buffer) throw new Error(`E191 bundle missing ${name}`);
      return [name, buffer];
    }),
  );
  const bundle = {
    evidence,
    documents,
    manifest,
    files: ordered,
  };
  assertBundleInvariants(bundle);
  return bundle;
}

function invariant(condition, id, message) {
  if (!condition) {
    throw new E191Error(
      E191_ERROR_CODES.ARTIFACT_INVARIANT_FAILED,
      `${id}: ${message}`,
    );
  }
}

export function assertBundleInvariants(bundle) {
  const { manifest, files, evidence, documents } = bundle;
  invariant(
    manifest?.schema === MANIFEST_DOCUMENT_SCHEMA,
    'manifest-root',
    'manifest schema mismatch',
  );
  invariant(
    manifest?.schemaVersion === 1
      && manifest?.workItem === WORK_ITEM
      && manifest?.issue === ISSUE
      && manifest?.round === ROUND_INDEX
      && manifest?.date === ROUND_DATE
      && manifest?.generatedAt === FIXED_TIMESTAMP
      && manifest?.status === STATUS
      && manifest?.staticOnly === true
      && manifest?.runtimeClaim === false,
    'manifest-metadata',
    'manifest metadata mismatch',
  );
  invariant(
    isDeepStrictEqual([...files.keys()].sort(), [...ARTIFACT_NAMES].sort()),
    'exact-files',
    'bundle file set mismatch',
  );
  invariant(
    manifest.selfExcluded === 'manifest.json'
      && manifest.readbackContract?.manifestIncludesSelfHash === false
      && !Object.hasOwn(manifest.outputs ?? {}, 'manifest.json'),
    'manifest-self',
    'manifest self-exclusion mismatch',
  );
  invariant(
    isDeepStrictEqual(
      Object.keys(manifest.outputs ?? {}).sort(),
      [...CONTENT_ARTIFACT_NAMES].sort(),
    ),
    'manifest-content-outputs',
    'manifest content output set mismatch',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    invariant(Buffer.isBuffer(buffer), `file-buffer-${name}`, 'not a buffer');
    const raw = buffer.toString('utf8');
    const parsed = JSON.parse(raw);
    invariant(
      stableJson(parsed) === raw && raw.endsWith('\n'),
      `canonical-${name}`,
      'not canonical stable JSON with trailing LF',
    );
    if (name !== 'manifest.json') {
      invariant(
        isDeepStrictEqual(parsed, documents[name]),
        `document-${name}`,
        'document differs from parsed bytes',
      );
    }
  }
  invariant(
    isDeepStrictEqual(manifest, JSON.parse(files.get('manifest.json'))),
    'manifest-roundtrip',
    'manifest roundtrip mismatch',
  );
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const outputPin = manifest.outputs[name];
    const actualPin = filePin(files.get(name));
    invariant(
      outputPin.bytes === actualPin.bytes
        && outputPin.lines === actualPin.lines
        && outputPin.sha256 === actualPin.sha256
        && outputPin.path === `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
      `output-pin-${name}`,
      'manifest output pin mismatch',
    );
  }
  invariant(
    evidence.verification.failedAssertions === 0
      && evidence.verification.assertionsCount
        === evidence.verification.passedAssertions
      && evidence.verification.uniqueAssertionIds
        === evidence.verification.assertionsCount,
    'assertion-census',
    'assertion census mismatch',
  );
  invariant(
    isDeepStrictEqual(manifest.evidenceSummary.assertionsTotal, evidence.verification.assertionsCount)
      && manifest.evidenceSummary.targetItemRows === TARGET_ITEM_SPECS.length
      && manifest.evidenceSummary.targetArtRows === TARGET_ART_SPECS.length
      && manifest.evidenceSummary.serverFunctionSpans === FUNCTION_SPECS.length
      && manifest.evidenceSummary.serverByteAnchors === BYTE_ANCHOR_SPECS.length
      && manifest.evidenceSummary.serverDirectCalls === CALL_EDGE_SPECS.length
      && manifest.evidenceSummary.serverConstants === CONSTANT_SPECS.length
      && manifest.evidenceSummary.residualsTotal === RESIDUALS.length
      && manifest.evidenceSummary.residualsOpen === RESIDUALS.length,
    'manifest-counts',
    'manifest evidence summary mismatch',
  );
  invariant(
    documents['residuals.json'].allOpen === true
      && documents['residuals.json'].counts.open === RESIDUALS.length
      && documents['residuals.json'].counts.closed === 0,
    'residuals-open',
    'residual register must remain all open',
  );
  invariant(
    Object.values(READONLY_BOUNDARY).every((value) =>
      typeof value === 'boolean' ? value === false : value === 'strict-readonly-static-forensics'
    ),
    'readonly-boundary',
    'readonly boundary mismatch',
  );
  return true;
}

export function inspectOutputDirectory(directory, { allowMissing = false } = {}) {
  const resolved = path.resolve(directory);
  let stat;
  try {
    stat = fs.lstatSync(resolved);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        directory: resolved,
        exists: false,
        exact: true,
        entries: [],
        extra: [],
        missing: [...ARTIFACT_NAMES],
        invalid: [],
      };
    }
    throw new E191Error(
      E191_ERROR_CODES.OUTPUT_INVALID,
      `output directory unavailable: ${resolved}`,
    );
  }
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    throw new E191Error(
      E191_ERROR_CODES.OUTPUT_INVALID,
      `output path is not a real directory: ${resolved}`,
    );
  }
  const entries = fs.readdirSync(resolved).sort();
  const expected = new Set(ARTIFACT_NAMES);
  const invalid = [];
  for (const entry of entries) {
    const entryPath = path.join(resolved, entry);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      invalid.push({
        name: entry,
        reason: entryStat.isSymbolicLink()
          ? 'symlink-or-junction'
          : entryStat.isDirectory()
            ? 'directory'
            : 'non-regular-entry',
      });
    }
  }
  const extra = entries.filter((entry) => !expected.has(entry));
  const missing = ARTIFACT_NAMES.filter((name) => !entries.includes(name));
  return {
    directory: resolved,
    exists: true,
    exact: extra.length === 0 && missing.length === 0 && invalid.length === 0,
    entries,
    extra,
    missing,
    invalid,
  };
}

export function verifyExpectedOutputs(directory, bundle = createBundle()) {
  const shape = inspectOutputDirectory(directory);
  if (!shape.exact) {
    throw new E191Error(
      E191_ERROR_CODES.OUTPUT_INVALID,
      `output exact-set mismatch: ${JSON.stringify(shape)}`,
    );
  }
  const checked = [];
  for (const name of ARTIFACT_NAMES) {
    const filePath = path.join(shape.directory, name);
    const stat = fs.lstatSync(filePath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new E191Error(
        E191_ERROR_CODES.OUTPUT_INVALID,
        `output entry is not a regular file: ${name}`,
      );
    }
    const actual = fs.readFileSync(filePath);
    const expected = bundle.files.get(name);
    if (!actual.equals(expected)) {
      throw new E191Error(
        E191_ERROR_CODES.OUTPUT_INVALID,
        `output bytes differ: ${name}`,
      );
    }
    checked.push({
      name,
      bytes: actual.length,
      sha256: sha256(actual),
    });
  }
  return {
    checked: checked.length,
    matched: checked.length,
    entries: checked,
  };
}

function writeFileTwice(filePath, buffer) {
  fs.writeFileSync(filePath, buffer);
  const first = fs.readFileSync(filePath);
  if (!first.equals(buffer)) throw new Error(`first write readback failed: ${filePath}`);
  fs.writeFileSync(filePath, buffer);
  const second = fs.readFileSync(filePath);
  if (!second.equals(buffer)) throw new Error(`second write readback failed: ${filePath}`);
  return sha256(second);
}

export function writeE191Artifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const target = path.resolve(outputDirectory);
  const parent = path.dirname(target);
  const baseName = path.basename(target);
  if (!baseName || baseName === '.' || baseName === path.sep) {
    throw new E191Error(
      E191_ERROR_CODES.OUTPUT_INVALID,
      `refusing unsafe output directory: ${target}`,
    );
  }
  const priorShape = inspectOutputDirectory(target, { allowMissing: true });
  if (priorShape.exists && !priorShape.exact) {
    throw new E191Error(
      E191_ERROR_CODES.OUTPUT_INVALID,
      `existing output is not the exact E191 set: ${JSON.stringify(priorShape)}`,
    );
  }
  const bundle = createBundle();
  const replay = createBundle();
  for (const name of ARTIFACT_NAMES) {
    if (!bundle.files.get(name).equals(replay.files.get(name))) {
      throw new E191Error(
        E191_ERROR_CODES.ARTIFACT_INVARIANT_FAILED,
        `same-run double build differs: ${name}`,
      );
    }
  }
  fs.mkdirSync(parent, { recursive: true });
  const stage = path.join(
    parent,
    `.gayax-e191-stage-${process.pid}-${randomUUID()}`,
  );
  const backup = path.join(
    parent,
    `${baseName}.gayax-e191-backup-${process.pid}-${randomUUID()}`,
  );
  fs.mkdirSync(stage);
  let movedPrior = false;
  try {
    for (const name of ARTIFACT_NAMES) {
      writeFileTwice(path.join(stage, name), bundle.files.get(name));
    }
    const stageReadback = verifyExpectedOutputs(stage, bundle);
    if (priorShape.exists) {
      fs.renameSync(target, backup);
      movedPrior = true;
    }
    fs.renameSync(stage, target);
    const readback = verifyExpectedOutputs(target, bundle);
    fs.rmSync(backup, { recursive: true, force: true });
    return {
      mode: 'write',
      outputDirectory: target,
      buildPasses: 2,
      writePasses: 2,
      stageReadback,
      readback,
    };
  } catch (error) {
    if (fs.existsSync(stage)) {
      fs.rmSync(stage, { recursive: true, force: true });
    }
    if (movedPrior && fs.existsSync(backup) && !fs.existsSync(target)) {
      fs.renameSync(backup, target);
    }
    throw error;
  }
}

export function verifyE191Artifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const bundle = createBundle();
  const readback = verifyExpectedOutputs(outputDirectory, bundle);
  return {
    mode: 'readback',
    outputDirectory: path.resolve(outputDirectory),
    readback,
  };
}

export function parseCliArguments(argv = [], environment = process.env) {
  if (argv.length > 1) {
    throw new E191Error(
      E191_ERROR_CODES.CLI_ARGUMENT_INVALID,
      `expected at most one mode argument; got ${argv.length}`,
    );
  }
  const modeArgument = argv[0] ?? '--verify';
  if (!['--verify', '--write', '--help'].includes(modeArgument)) {
    throw new E191Error(
      E191_ERROR_CODES.CLI_ARGUMENT_INVALID,
      `expected --verify, --write or --help; got ${modeArgument}`,
    );
  }
  const override = environment.GAYAX_E191_OUTPUT_DIR;
  return {
    mode: modeArgument === '--write'
      ? 'write'
      : modeArgument === '--help'
        ? 'help'
        : 'readback',
    outputDirectory: override
      ? path.resolve(override)
      : OUTPUT_DIRECTORY,
    noArg: argv.length === 0,
  };
}

function helpText() {
  return [
    `Usage: node ${SCRIPT_RELATIVE} [--verify|--write|--help]`,
    '',
    '  --verify       verify frozen inputs, FRM/MYD rows, deterministic models, and exact six-file output',
    '  --write        double-build and double-write the exact six-file E191 set, then byte-read back',
    '  --help         show this help without loading project inputs',
    '',
    'No arguments: identical to --verify.',
    'GAYAX_E191_OUTPUT_DIR overrides the output directory for isolated tests.',
    '',
  ].join('\n');
}

export function runCli(argv = [], {
  outputDirectory,
  environment = process.env,
  stdout = (text) => process.stdout.write(text),
  stderr = (text) => process.stderr.write(text),
} = {}) {
  const formatError = (code, error) => {
    const raw = error instanceof Error ? error.message : String(error);
    const prefix = error instanceof E191Error ? `${error.code}: ` : '';
    const detail = prefix && raw.startsWith(prefix)
      ? raw.slice(prefix.length)
      : raw;
    return `E191Error: ${code}: ${detail}`;
  };
  let options;
  try {
    options = parseCliArguments(argv, environment);
  } catch (error) {
    const code = error instanceof E191Error
      ? error.code
      : E191_ERROR_CODES.CLI_ARGUMENT_INVALID;
    const message = formatError(code, error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, code, error: message };
  }
  if (options.mode === 'help') {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const directory = outputDirectory ?? options.outputDirectory;
    const result = options.mode === 'write'
      ? writeE191Artifacts({ outputDirectory: directory })
      : verifyE191Artifacts({ outputDirectory: directory });
    const output = {
      ...result,
      mode: options.mode,
      noArg: options.noArg,
      exitCode: 0,
    };
    stdout(stableJson(output));
    return output;
  } catch (error) {
    const code = error instanceof E191Error
      ? error.code
      : E191_ERROR_CODES.OUTPUT_INVALID;
    const message = formatError(code, error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, code, error: message };
  }
}

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(scriptPath);
    const resolvedEntry = fs.realpathSync.native(path.resolve(entryPath));
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntry.toLowerCase()
      : modulePath === resolvedEntry;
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
