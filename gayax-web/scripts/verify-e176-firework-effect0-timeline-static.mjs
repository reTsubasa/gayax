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
  createKeyStream,
  decodeGrsEntry,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';
import { parseKeyframe } from '../src/keyframe-format.js';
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

export const WORK_ITEM = 'E176';
export const ISSUE = 169;
export const ROUND_INDEX = 156;
export const ROUND_DATE = '2026-12-20';
export const FIXED_TIMESTAMP = '2026-12-20T00:00:00.000Z';
export const STATUS = 'B-partial';

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e176-firework-effect0-timeline-static';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e176-firework-effect0-timeline-static.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e176-firework-effect0-timeline-static.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-156-RR-11-E176-effect0烟花动画时间轴与事件目标取证.md';

export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e176-firework-effect0-timeline-static',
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
  'gayax-e176-firework-effect0-timeline-static-schema-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e176-firework-effect0-timeline-static-contract-v1';
export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e176-firework-effect0-timeline-static-evidence-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e176-firework-effect0-timeline-static-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e176-firework-effect0-timeline-static-manifest-v1';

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
const CHARACTER_GRS_DIRECTORY = path.join(
  repoRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'Resource',
  'Character',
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
    id: 'art_dat_client',
    role: 'canonical-client-art-dat',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/dats/art.dat',
    bytes: 11_416_272,
    lines: 2_645,
    sha256:
      '76209c55725cf465e5ffd7dd699c678c656d4c236a2eb7cd6b71e0bb068e015a',
  }),
  Object.freeze({
    id: 'art_dat_spell',
    role: 'canonical-spell-evidence-art-dat',
    logicalPath: 'gayax-web/imports/gayax-spell-evidence/source/art.dat',
    bytes: 11_416_272,
    lines: 2_645,
    sha256:
      '76209c55725cf465e5ffd7dd699c678c656d4c236a2eb7cd6b71e0bb068e015a',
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
    id: 'grs_helper',
    role: 'readonly-frozen-grs-reader',
    logicalPath: 'gayax-web/scripts/grs.js',
    bytes: 5_958,
    lines: 203,
    sha256:
      '03c8118674e26c1b8c05fe548f9579f627c12fa7504143b44b7256fe29069c73',
  }),
  Object.freeze({
    id: 'keyframe_parser',
    role: 'readonly-frozen-keyframe-parser',
    logicalPath: 'gayax-web/src/keyframe-format.js',
    bytes: 15_506,
    lines: 526,
    sha256:
      '44fb95d07261843adf0c12203579374c3e66b31d959ca8bc6f4c37126d53ac0a',
  }),
  Object.freeze({
    id: 'e151_script',
    role: 'frozen-e151-client-pe-decoder',
    logicalPath:
      'gayax-web/scripts/verify-e151-client-combat-feedback.mjs',
    bytes: 210_878,
    lines: 6_806,
    sha256:
      '901da555857b25f23b542d2d09a0ca4fbd54db9a84de660c8c8b705e0b30b768',
  }),
  Object.freeze({
    id: 'e161_script',
    role: 'frozen-e161-elf-plus-json-helpers',
    logicalPath:
      'gayax-web/scripts/verify-e161-mob-rail-path-patrol-residuals.mjs',
    bytes: 176_885,
    lines: 5_085,
    sha256:
      '9d41ef692e334f98067fbd781320c4e57eca2a17c86244d7611b560cc5395b03',
  }),
  Object.freeze({
    id: 'e164_script',
    role: 'frozen-e164-combat-cast-contract',
    logicalPath:
      'gayax-web/scripts/verify-e164-combat-growth-chain-static.mjs',
    bytes: 167_705,
    lines: 4_167,
    sha256:
      '095ee24bbc3188a25948c5142e37e4066edf1085779a13ea01e520b211fed57a',
  }),
  Object.freeze({
    id: 'e164_evidence',
    role: 'frozen-e164-evidence',
    logicalPath:
      'gayax-web/output/reverse-e164-combat-growth-chain-static/evidence.json',
    bytes: 1_896_337,
    lines: 65_216,
    sha256:
      'bfc8ac53618d935fe7c4c39e000691a87a561751b1553b512b94f3aa2aa5d5cc',
  }),
  Object.freeze({
    id: 'e164_contract',
    role: 'frozen-e164-contract',
    logicalPath:
      'gayax-web/output/reverse-e164-combat-growth-chain-static/contract.json',
    bytes: 20_452,
    lines: 450,
    sha256:
      'c9144d8693b89c5abef1eb0b5bd14ac7a46b9bfe92d4262c9cce28584e6a9ba6',
  }),
  Object.freeze({
    id: 'e170_script',
    role: 'frozen-e170-item-art-row-baseline',
    logicalPath:
      'gayax-web/scripts/verify-e170-inventory-effects-static.mjs',
    bytes: 179_307,
    lines: 5_391,
    sha256:
      '765c44ae70117c22282c9b9f43968a4c3ae8f9cd499cae149bc85f08cd6f6024',
  }),
  Object.freeze({
    id: 'e170_evidence',
    role: 'frozen-e170-evidence',
    logicalPath:
      'gayax-web/output/reverse-e170-inventory-effects-static/evidence.json',
    bytes: 1_368_121,
    lines: 48_631,
    sha256:
      '8ed8b3e5d6ddc44b9f390bbfe36a01a3f3eb38a70f531c847d3cb715364de6fa',
  }),
  Object.freeze({
    id: 'e170_contract',
    role: 'frozen-e170-contract',
    logicalPath:
      'gayax-web/output/reverse-e170-inventory-effects-static/contract.json',
    bytes: 21_709,
    lines: 634,
    sha256:
      '03d5dfeb503e0c58533445ff2909f41c6dd4ef47e2a2fb057bb1409ae39c50fe',
  }),
  Object.freeze({
    id: 'e170_report',
    role: 'frozen-e170-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-152-RR-11-E170-背包物品效果施放与区门消耗状态机静态闭环.md',
    bytes: 18_272,
    lines: 229,
    sha256:
      '87afb7cd9e21c9b36f6476d46113262be0d7beecd93cdff8f731b2f8a0065090',
  }),
]);

export const E176_ERROR_CODES = Object.freeze({
  INPUT_DRIFT: 'E176_INPUT_DRIFT',
  INVALID_MODEL_INPUT: 'E176_INVALID_MODEL_INPUT',
  OUTPUT_DIRECTORY_UNSAFE: 'E176_OUTPUT_DIRECTORY_UNSAFE',
  BUNDLE_INVARIANT: 'E176_BUNDLE_INVARIANT',
});

export class E176ContractError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E176ContractError';
    this.code = code;
  }
}

export const TARGET_PAIRS = Object.freeze([
  Object.freeze({
    itemId: 1756,
    artId: 10051,
    package: 'p0000.grs',
    hitVisuals: Object.freeze([154, 155]),
    startTicks: Object.freeze([5, 21]),
    endTicks: Object.freeze([21, 100]),
  }),
  Object.freeze({
    itemId: 1757,
    artId: 10052,
    package: 'p0001.grs',
    hitVisuals: Object.freeze([161, 156]),
    startTicks: Object.freeze([5, 21]),
    endTicks: Object.freeze([21, 200]),
  }),
  Object.freeze({
    itemId: 1758,
    artId: 10053,
    package: 'p0004.grs',
    hitVisuals: Object.freeze([154, 157]),
    startTicks: Object.freeze([5, 21]),
    endTicks: Object.freeze([21, 200]),
  }),
  Object.freeze({
    itemId: 1759,
    artId: 10054,
    package: 'p0007.grs',
    hitVisuals: Object.freeze([154, 158]),
    startTicks: Object.freeze([5, 21]),
    endTicks: Object.freeze([21, 100]),
  }),
  Object.freeze({
    itemId: 1760,
    artId: 10055,
    package: 'p0010.grs',
    hitVisuals: Object.freeze([161, 159]),
    startTicks: Object.freeze([5, 21]),
    endTicks: Object.freeze([21, 200]),
  }),
  Object.freeze({
    itemId: 1761,
    artId: 10056,
    package: 'p0016.grs',
    hitVisuals: Object.freeze([154, 160]),
    startTicks: Object.freeze([5, 21]),
    endTicks: Object.freeze([21, 200]),
  }),
  Object.freeze({
    itemId: 1957,
    artId: 10057,
    package: 'p0019.grs',
    hitVisuals: Object.freeze([161, 162]),
    startTicks: Object.freeze([5, 22]),
    endTicks: Object.freeze([21, 100]),
  }),
]);

const ITEM_METADATA = Object.freeze({
  1756: Object.freeze({
    nameKo: '감사의 보답 [불꽃]',
    nameEn: 'Recompense of Gratitude [Firework]',
  }),
  1757: Object.freeze({
    nameKo: '화해의 미덕 [불꽃]',
    nameEn: 'Virtue of Compromise [Firework]',
  }),
  1758: Object.freeze({
    nameKo: '행복한 순간 [불꽃]',
    nameEn: 'Happy Day [Firework]',
  }),
  1759: Object.freeze({
    nameKo: '이해의 마음 [불꽃]',
    nameEn: 'Mind of Interest [Firework]',
  }),
  1760: Object.freeze({
    nameKo: '추억의 날들 [불꽃]',
    nameEn: 'Day of Remembrance [Firework]',
  }),
  1761: Object.freeze({
    nameKo: '영원한 시간 [불꽃]',
    nameEn: 'Eternal Time [Firework]',
  }),
  1957: Object.freeze({
    nameKo: '새로운 시작 [불꽃]',
    nameEn: 'New Start [Firework]',
  }),
});

export const TARGET_ITEM_SPECS = Object.freeze(
  TARGET_PAIRS.map((target) =>
    Object.freeze({
      itemId: target.itemId,
      artId: target.artId,
      state: 0xff,
      ...ITEM_METADATA[target.itemId],
      category: 9,
      icon: 65_832,
      artId1: 0,
      artId2: 0,
      artId3: 0,
      procId: target.artId,
      procCategory: 4,
      chargeMaxCounter: 1,
      procSkill: 0,
    }),
  ),
);

export const TARGET_ART_SPECS = Object.freeze(
  TARGET_PAIRS.map((target) =>
    Object.freeze({
      artId: target.artId,
      state: 0xff,
      minSkillValue: 0,
      maxSkillValue: 31,
      castingTime: 10,
      range: 0,
      aimType: 2,
      selection: 1,
      hostile: 2,
      target: 1,
      effects: Object.freeze(
        [1, 2, 3, 4].map(() =>
          Object.freeze({
            effect: 0,
            min: 0,
            max: 0,
            radius: 0,
          }),
        ),
      ),
      vsResist: 3,
      buffId: 0,
      components: Object.freeze([
        Object.freeze({ component: 0, consume: 0 }),
        Object.freeze({ component: 0, consume: 0 }),
        Object.freeze({ component: 0, consume: 0 }),
        Object.freeze({ component: 0, consume: 0 }),
      ]),
      animations: Object.freeze({
        start: 176,
        charge: 0,
        cast: 0,
        end: 0,
      }),
      visuals: Object.freeze({
        start: Object.freeze([0, 0, 0, 0]),
        charge: Object.freeze([0, 0, 0, 0]),
        cast: Object.freeze([0, 0, 0, 0]),
        bullet: Object.freeze([0, 0, 0, 0]),
        hit: Object.freeze([
          target.hitVisuals[0],
          target.hitVisuals[1],
          0,
          0,
        ]),
        end: Object.freeze([0, 0, 0, 0]),
      }),
      timing: Object.freeze({
        startvisualstart: Object.freeze([0, 0, 0, 0]),
        startvisualend: Object.freeze([0, 0, 0, 0]),
        chargevisualstart: Object.freeze([0, 0, 0, 0]),
        chargevisualend: Object.freeze([0, 0, 0, 0]),
        castvisualstart: Object.freeze([0, 0, 0, 0]),
        castvisualend: Object.freeze([0, 0, 0, 0]),
        bulletvisualstart: Object.freeze([0, 0, 0, 0]),
        bulletvisualend: Object.freeze([0, 0, 0, 0]),
        hitvisualstart: Object.freeze([
          target.startTicks[0],
          target.startTicks[1],
          0,
          0,
        ]),
        hitvisualend: Object.freeze([
          target.endTicks[0],
          target.endTicks[1],
          0,
          0,
        ]),
        endvisualstart: Object.freeze([0, 0, 0, 0]),
        endvisualend: Object.freeze([0, 0, 0, 0]),
      }),
      sounds: Object.freeze({
        start: 0,
        charge: 0,
        cast: 0,
        hit: 463,
        end: 0,
      }),
      iconId: 263_032,
      style: 1,
      zoneType: 3,
    }),
  ),
);

export const ENUM_LABEL_EXPECTATIONS = Object.freeze({
  item: Object.freeze({
    category: 'scroll',
    procCategory: 'inventory',
  }),
  art: Object.freeze({
    aimType: 'spawn',
    selection: 'self',
    hostile: 'FALSE',
    target: 'Mobile',
    vsResist: 'wind',
    style: 'magic',
    zoneType: 'outdoor',
  }),
});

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
      startanimation: 144,
      chargeanimation: 146,
      castanimation: 148,
      endanimation: 150,
      startvisual1: 152,
      hitvisual1: 184,
      hitvisual2: 186,
      hitvisualstart1: 264,
      hitvisualstart2: 266,
      hitvisualend1: 272,
      hitvisualend2: 274,
      endsound: 302,
      hitsound: 304,
      iconid: 579,
      style: 603,
      zonetype: 615,
    }),
  }),
});

export const GRS_CENSUS_SPEC = Object.freeze({
  totalFiles: 102,
  classCounts: Object.freeze({
    numberedPlayer: 12,
    numberedMob: 83,
    mob: 1,
    extraPlayer: 4,
    extraMob: 2,
  }),
  numberedPlayerFiles: Object.freeze([
    'p0000.grs',
    'p0001.grs',
    'p0002.grs',
    'p0004.grs',
    'p0005.grs',
    'p0007.grs',
    'p0008.grs',
    'p0010.grs',
    'p0014.grs',
    'p0016.grs',
    'p0019.grs',
    'p0023.grs',
  ]),
  ap176Files: Object.freeze([
    'p0000.grs',
    'p0001.grs',
    'p0004.grs',
    'p0007.grs',
    'p0010.grs',
    'p0016.grs',
    'p0019.grs',
  ]),
  noAp176PlayerControl: 'p0023.grs',
  noAp176FallbackFoundInScannedDirectory: true,
});

export const TARGET_GRS_SPECS = Object.freeze([
  Object.freeze({
    file: 'p0000.grs',
    fileBytes: 5_852_954,
    fileSha256:
      '51c450716b992a651f031a1e8c960a503ec231580f3e3a0a4ebc9511fdff6ac1',
    entry: '/AP176.KF',
    index: 155,
    timestamp: 1_057_234_158,
    offset: 5_232_364,
    storedSize: 31_293,
    size: 31_284,
    rawEntrySha256:
      '6da7a274975008c0efccb0e43e6895794759e48fd50a8a204ff45e67c52309da',
    decodedSha256:
      'fbfcc1a66a899fbcfe08fe55c55e18c7d584cca918ba163cc1079d46213e0d34',
    duration: 2,
    tracks: 43,
    blocks: 87,
    typeCounts: Object.freeze({
      NiSequence: 1,
      NiKeyframeController: 43,
      NiKeyframeData: 43,
    }),
    stopTimes: Object.freeze([0.03333333507180214, 2]),
    textKeys: Object.freeze([]),
  }),
  Object.freeze({
    file: 'p0001.grs',
    fileBytes: 5_539_204,
    fileSha256:
      'b6da5c3c62ac432060be895c6414c51343350f31ff124766e982c17331ede739',
    entry: '/AP176.KF',
    index: 157,
    timestamp: 1_058_337_512,
    offset: 4_975_833,
    storedSize: 23_745,
    size: 23_752,
    rawEntrySha256:
      '0ad6cb8601fe1b83c185c3786bce1e182527ecf985ca7fec9ef89af573849e68',
    decodedSha256:
      '8e2a83148fa290036c6f4ec916e7bf0259b4cd104152c6e55887e30c9392556b',
    duration: 1.9666666984558105,
    tracks: 41,
    blocks: 83,
    typeCounts: Object.freeze({
      NiSequence: 1,
      NiKeyframeController: 41,
      NiKeyframeData: 41,
    }),
    stopTimes: Object.freeze([0.03333333507180214, 1.9666666984558105]),
    textKeys: Object.freeze([]),
  }),
  Object.freeze({
    file: 'p0004.grs',
    fileBytes: 5_352_435,
    fileSha256:
      '7c1fe42a4a7982341a95dc9debab2fd8066a60ea9c6011f6864896a703c742ce',
    entry: '/ap176.KF',
    index: 154,
    timestamp: 1_058_337_644,
    offset: 4_782_744,
    storedSize: 23_833,
    size: 23_824,
    rawEntrySha256:
      'fb8b4b98e2411d8b5a792a923af47e9b440093fde9788b4620d1fa70d1954afc',
    decodedSha256:
      'b00ed0baf1d7947fdbf7df981863eb00d277b50029713fee59d461c48a22a312',
    duration: 2,
    tracks: 41,
    blocks: 83,
    typeCounts: Object.freeze({
      NiSequence: 1,
      NiKeyframeController: 41,
      NiKeyframeData: 41,
    }),
    stopTimes: Object.freeze([0.03333333507180214, 2]),
    textKeys: Object.freeze([]),
  }),
  Object.freeze({
    file: 'p0007.grs',
    fileBytes: 5_177_710,
    fileSha256:
      '86fb44a82ff119ef45f0c76e67cda85762742736d6a8c2224365d30ef7bd1ce4',
    entry: '/AP176.KF',
    index: 151,
    timestamp: 1_069_905_462,
    offset: 4_608_499,
    storedSize: 23_833,
    size: 23_824,
    rawEntrySha256:
      'fb8b4b98e2411d8b5a792a923af47e9b440093fde9788b4620d1fa70d1954afc',
    decodedSha256:
      'b00ed0baf1d7947fdbf7df981863eb00d277b50029713fee59d461c48a22a312',
    duration: 2,
    tracks: 41,
    blocks: 83,
    typeCounts: Object.freeze({
      NiSequence: 1,
      NiKeyframeController: 41,
      NiKeyframeData: 41,
    }),
    stopTimes: Object.freeze([0.03333333507180214, 2]),
    textKeys: Object.freeze([]),
  }),
  Object.freeze({
    file: 'p0010.grs',
    fileBytes: 5_545_194,
    fileSha256:
      'b40510a16315bc09bfef237476156f841bcafce05f1bfd3e87322bbf02d0d571',
    entry: '/ap176.KF',
    index: 157,
    timestamp: 1_058_337_668,
    offset: 4_966_843,
    storedSize: 29_505,
    size: 29_512,
    rawEntrySha256:
      '51b94c4718bb491320bcce97e7315d32a8bd968d898d293b2d8fe0ad2b9e7b1c',
    decodedSha256:
      'a60cb1f773f521636d3bd5309ab576cfee24c2694dfc0dab64f6ff1145902d72',
    duration: 2,
    tracks: 41,
    blocks: 83,
    typeCounts: Object.freeze({
      NiSequence: 1,
      NiKeyframeController: 41,
      NiKeyframeData: 41,
    }),
    stopTimes: Object.freeze([0.03333333507180214, 2]),
    textKeys: Object.freeze([]),
  }),
  Object.freeze({
    file: 'p0016.grs',
    fileBytes: 5_613_428,
    fileSha256:
      '79e19f5eefb5402a58614c338b98169bd6029bad633c7a20beee130a488a42eb',
    entry: '/AP176.KF',
    index: 153,
    timestamp: 1_066_811_334,
    offset: 5_045_406,
    storedSize: 30_642,
    size: 30_651,
    rawEntrySha256:
      '5f8df7ca0a91a4940dfcc109820e5c406f1a38c248632d5f322f9525bd6717b7',
    decodedSha256:
      '9215f72d79d3922c8a5e2370b76450d91d0a5c241e77eef392c77178cb48c4c9',
    duration: 1.8333333730697632,
    tracks: 41,
    blocks: 84,
    typeCounts: Object.freeze({
      NiSequence: 1,
      NiTextKeyExtraData: 1,
      NiKeyframeController: 41,
      NiKeyframeData: 41,
    }),
    stopTimes: Object.freeze([1.8333333730697632]),
    textKeys: Object.freeze([
      Object.freeze({ time: 0, text: 'start' }),
      Object.freeze({ time: 1.8333333730697632, text: 'end' }),
    ]),
  }),
  Object.freeze({
    file: 'p0019.grs',
    fileBytes: 5_397_221,
    fileSha256:
      '72708bae03b88b2c6144b1c34a307eb941a2d9f4a5a2bfe26ff4df8186105a4c',
    entry: '/AP176.KF',
    index: 148,
    timestamp: 1_058_337_708,
    offset: 4_777_995,
    storedSize: 30_495,
    size: 30_486,
    rawEntrySha256:
      'df4b6c9f16f10fd4b96d42e4824b62cb2fe9d052930789d737856c12f2234c09',
    decodedSha256:
      'ad725f22cad986169d76ff000bb658f1d5ce60f11b4c2e820b0fab6e1bf3d90c',
    duration: 1.8333333730697632,
    tracks: 46,
    blocks: 91,
    typeCounts: Object.freeze({
      NiSequence: 1,
      NiKeyframeController: 46,
      NiKeyframeData: 44,
    }),
    stopTimes: Object.freeze([0.03333333507180214, 1.8333333730697632]),
    textKeys: Object.freeze([]),
  }),
]);

export const FUNCTION_SPECS = Object.freeze(
  [
    ['DoUpItemCast', '0x080a3f1c', 2360, 'afc62646b5dfad4672e402d0048a15428e8c014f65f5878cd30ca8e1faef45d2'],
    ['get_effect_max_radius', '0x0809e698', 111, 'b49e599e47573b2d40d18d59aaf40dcae8b9d205768d353e293f5798384afc9d'],
    ['area_cast_art', '0x0809f710', 515, 'a7803ef415f5830b8e346ffbbf8046f8b6815d8475f66a86717407388e7c21cb'],
    ['cast_art', '0x0809fc54', 1665, '98e243d39bac5144e7c93b6e69d82c0772948d992ef1e1c9381d390d71cf4906'],
    ['spawn_art_hit', '0x080a543c', 490, '2ec29d40ae1f9aa176b12aaf46c486cf16f5c778f42cbdec41dddf399b86054c'],
    ['DoCasterHit', '0x080a5bf4', 141, '3cdbb299886ecb60ad0fd25f342190330af6d0259678a02a5ebd647476b83987'],
    ['DoCastHit', '0x080a5b64', 141, '1805d38e50854f84bbed3da6eb2c9e0a5b450ae1478ba0625c5dc1b6caa944ae'],
    ['DoStartCastMsg', '0x080a5ad4', 141, '6717effe3362583950ced6755bf4d82c432c08fa0853c8b2f95ec48df6d7982f'],
    ['spawn_cast_msg', '0x080a5308', 306, 'f532293dd74bacc49209c7d46e51f8a6985c2ba921b7923dfa18829c0b6efa4f'],
    ['send_player_end_cast', '0x080a3a14', 94, '3b753654e821fb982488d03bc221a746fc6aea7c5aeff21103aadd2e66d6ed65'],
    ['DoCastEnd', '0x080a5da4', 141, '562f01aa9ae2b008c16eed6c1b8cdfdfbff34d87847f9076d4e8116c6f968f75'],
    ['heartbeat', '0x080632b0', 419, 'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa'],
    ['perform_cast', '0x080a3a74', 23, 'd39abcdef4038fe615988b6390ee95eee86212c3101b97e2ffd9ce906976c943'],
    ['cast_body', '0x080a3004', 2574, '5dd3a0012d0cc6301e85648fc3ee8eea3debefc6d507c98637810f5c3b0a5dd6'],
    ['clean_cast_list', '0x080a5e34', 70, 'f3d9e09cc9a383335f0768c642dad62e00eccc644ec8dd6557c572aed07bffba'],
    ['make_cast', '0x080a16c8', 399, '3b2ded9a570b2cdbd8dbabf67a9774071ab1f5b8e9338e63e5080c219762fa53'],
    ['add_cast', '0x080a1858', 64, 'd076f387c603d9c77115e39fcad3dd6f9415cdb19563de796bbffa1e66bfa23d'],
    ['spawn_cast_instance_art', '0x080a0e10', 626, '3af0d0a57823e282caddc73e11cf3e2568fc61c08ca0afa764c55365b6f8b58d'],
    ['spawn_mana_update', '0x080a5a04', 208, '3aa20f563d0c7b333cd1eec9c01846cc9160c18e027a0c7f98470f565b1d5081'],
    ['spawn_stamina_update', '0x080a5934', 208, 'f6f6c49cd450bdf2db7023b6f71b99a792588c3a1f1510b72f8db2adb4cbc12b'],
    ['player_item_cast_success_ended', '0x080a27ec', 462, 'c982162bd4468cb38e65266c661e21b80afc5d2a01074eee5ae163c2b7097147'],
    ['spawn_badart_hit', '0x080a5628', 388, '80beb82ede233ca885cc123b7706be06cd55c2cb75c9020850e768f43ca8ffad'],
    ['group_cast_art', '0x0809f104', 523, '1574e60c5be876990ed01fd6b90f3a30911592723e3cf0bbaacf681e5aa1ffde'],
    ['area_cast_art_except_me', '0x0809f310', 1023, '180d7d38cb64abbc73534103ca106f1ca84af6be22eb71fb3895f24be2e8e3b2'],
    ['groupselect_cast_art', '0x0809f914', 523, '238a78e086467d9f848bae9160fbd5bc27b619db5ed1cc31b2bfc8d6d10e87e8'],
  ].map(([name, addressHex, spanSize, spanSha256]) =>
    Object.freeze({ name, addressHex, spanSize, spanSha256 }),
  ),
);

export const BYTE_ANCHOR_SPECS = Object.freeze(
  [
    ['DoUpItemCast.zeroComponent.cmp', '0x080a457b', '80b87801000000'],
    ['DoUpItemCast.zeroComponent.je', '0x080a4582', '0f8460010000'],
    ['DoUpItemCast.badart0c.push', '0x080a42f2', '6a0c'],
    ['cast_body.advanceFive', '0x080a3495', '83c005'],
    ['cast_body.compareTotal', '0x080a34a4', '3b4228'],
    ['make_cast.castClockZero', '0x080a175c', 'c7401000000000'],
    ['cast_body.selectionLoad', '0x080a372b', '8b4020'],
    ['cast_body.selectionCmp3', '0x080a3731', '837dd403'],
    ['cast_body.selectionCmp2', '0x080a373d', '837dd402'],
    ['cast_body.selectionCmp5', '0x080a3748', '837dd405'],
    ['cast_body.defaultAreaCall', '0x080a37bd', 'e84ebfffff'],
  ].map(([id, addressHex, bytes]) =>
    Object.freeze({ id, addressHex, bytes }),
  ),
);

export const CALL_EDGE_SPECS = Object.freeze(
  [
    ['DoUpItemCast', '0x080a42fc', 'spawn_badart_hit'],
    ['DoUpItemCast', '0x080a4608', 'spawn_cast_instance_art'],
    ['DoUpItemCast', '0x080a462c', 'spawn_mana_update'],
    ['DoUpItemCast', '0x080a4648', 'spawn_stamina_update'],
    ['DoUpItemCast', '0x080a4678', 'player_item_cast_success_ended'],
    ['DoUpItemCast', '0x080a4716', 'make_cast'],
    ['DoUpItemCast', '0x080a472d', 'add_cast'],
    ['DoUpItemCast', '0x080a475b', 'spawn_cast_msg'],
    ['heartbeat', '0x0806333f', 'perform_cast'],
    ['heartbeat', '0x08063358', 'perform_bullet'],
    ['heartbeat', '0x08063371', 'perform_recast'],
    ['perform_cast', '0x080a3a7f', 'cast_body'],
    ['perform_cast', '0x080a3a84', 'clean_cast_list'],
    ['cast_body', '0x080a375f', 'group_cast_art'],
    ['cast_body', '0x080a377b', 'area_cast_art_except_me'],
    ['cast_body', '0x080a379d', 'groupselect_cast_art'],
    ['cast_body', '0x080a37bd', 'area_cast_art'],
    ['cast_body', '0x080a39c7', 'send_player_end_cast'],
    ['area_cast_art', '0x0809f750', 'get_effect_max_radius'],
    ['area_cast_art', '0x0809f899', 'cast_art'],
    ['area_cast_art', '0x0809f8e1', 'cast_art'],
    ['area_cast_art', '0x0809f904', 'spawn_art_hit'],
    ['cast_art', '0x0809fdc6', 'spawn_art_hit'],
    ['spawn_art_hit', '0x080a5512', 'DoCasterHit'],
    ['spawn_art_hit', '0x080a560c', 'DoCastHit'],
    ['DoCasterHit', '0x080a5c3f', 'lmemcpy'],
    ['DoCasterHit', '0x080a5c77', 'commit_addto_queue'],
    ['DoCastHit', '0x080a5baf', 'lmemcpy'],
    ['DoCastHit', '0x080a5be7', 'commit_addto_queue'],
    ['DoStartCastMsg', '0x080a5b1f', 'lmemcpy'],
    ['DoStartCastMsg', '0x080a5b57', 'commit_addto_queue'],
    ['spawn_cast_msg', '0x080a5420', 'DoStartCastMsg'],
    ['send_player_end_cast', '0x080a3a68', 'DoCastEnd'],
    ['DoCastEnd', '0x080a5def', 'lmemcpy'],
    ['DoCastEnd', '0x080a5e27', 'commit_addto_queue'],
  ].map(([caller, siteHex, targetName]) =>
    Object.freeze({ caller, siteHex, targetName }),
  ),
);

export const CLIENT_FUNCTION_SPECS = Object.freeze(
  [
    ['dispatch_entry_45c340', 0x45c340, 64, '3024d8cfa6d3b21ce2753abeb49c49a88fe12f426047e8166bc0999095299e4f', 0],
    ['dispatch_45c380', 0x45c380, 15_600, 'fa827ff92d7844de7d94a263f03c7b3710c2e23bdd3f6191870ac9aa245b48dc', 25],
    ['visual_selector_4a1690', 0x4a1690, 2_998, '070605e834bd3f4dcc610796edf9355c0d6e5165a5fb9ad855b80cb176fc0290', 0],
    ['visual_slot_dispatch_42feb0', 0x42feb0, 267, 'c104ad20a51d14dd32b020cd161cf2f765d065cadb24b711ce34297a53bc809d', 0],
    ['visual_timeline_4a06e0', 0x4a06e0, 939, '0069ed748150faa3203386b2d553ddb3713dc288ce16623545c8f125737696d4', 0],
    ['visual_instance_49f470', 0x49f470, 985, '4b4cd75ceba8a118c6e5c7af180ad0390dd9939c7312623bb178e827393372ad', 0],
    ['visual_lifecycle_49fb80', 0x49fb80, 393, 'baae3f7313ee656a58ac30daeed243399b8af8c1ba642259134f55977ef01fb7', 0],
  ].map(([id, address, size, sha256, expectedInvalidCount]) =>
    Object.freeze({ id, address, size, sha256, expectedInvalidCount }),
  ),
);

export const CLIENT_DATA_SPECS = Object.freeze(
  [
    ['early_targets', 0x45fa40, 56, 14, '0263188b2a7a90f99d4399739f67901c93d4ea4141a99e5eed7fbc46a3f2061a'],
    ['early_tags', 0x45fa78, 27, 27, '6b32178a4ae4c5d2be65095eb38e0860d8bccda088451731a860180a9d583633'],
    ['low_targets', 0x45fa94, 508, 127, '83786775cd7df5ba88d09d569cf56487853d2d644e99c419d5987b975a42ce6b'],
    ['low_tags', 0x45fc90, 197, 197, 'bb709764d4a6f0bf3bd83e84372fb66bb2ba28fe364b889a4e67887f2a294be4'],
    ['high_targets', 0x45fd7c, 532, 133, 'f8507c7a1187827bb7f0ca6865d859c3fcd2bdd8f8512c9dd5f4ee11e0739f93'],
    ['high_tags', 0x45ff90, 211, 211, '0ca393f01c8de479b53b181bf066c188bb6e0e1bea911b0e1d203d4c47a4521f'],
    ['stage_selector_table', 0x4a2248, 36, 9, '59092d513ef8ad3c1cee56970eb7885da95f2ddc2aff3658aca730d1a85aeffc'],
    ['stage_apply_table', 0x4a226c, 24, 6, 'c265752b996b1f3fd9a365decad8698088b94fd5a96fa3f5796a73630cc7822e'],
  ].map(([id, address, size, entries, sha256]) =>
    Object.freeze({ id, address, size, entries, sha256 }),
  ),
);

export const CLIENT_CONSTANT_SPECS = Object.freeze([
  Object.freeze({
    id: 'f32_raw_tick_scale',
    address: 0x66e9bc,
    rawHex: 'cdcccc3d',
    value: 0.10000000149011612,
  }),
  Object.freeze({
    id: 'f32_zero',
    address: 0x66e904,
    rawHex: '00000000',
    value: 0,
  }),
]);

export const CLIENT_DISPATCH_SPECS = Object.freeze([
  Object.freeze({
    opcode: 0x000b,
    name: 'DoStartCastMsg',
    range: 'early',
    firstOpcode: 0x0004,
    index: 7,
    tag: 4,
    wrapperAddress: 0x45c40c,
    handlerCallSite: 0x45c416,
    handlerAddress: 0x46bef0,
  }),
  Object.freeze({
    opcode: 0x000c,
    name: 'DoCastHit',
    range: 'early',
    firstOpcode: 0x0004,
    index: 8,
    tag: 5,
    wrapperAddress: 0x45c428,
    handlerCallSite: 0x45c456,
    handlerAddress: 0x46c4a0,
  }),
  Object.freeze({
    opcode: 0x0050,
    name: 'DoCasterHit',
    range: 'low',
    firstOpcode: 0x002c,
    index: 36,
    tag: 18,
    wrapperAddress: 0x45c5d6,
    handlerCallSite: 0x45c603,
    handlerAddress: 0x46c4a0,
  }),
  Object.freeze({
    opcode: 0x0116,
    name: 'DoCastEnd',
    range: 'high',
    firstOpcode: 0x00f2,
    index: 36,
    tag: 22,
    wrapperAddress: 0x45f35b,
    handlerCallSite: 0x45f365,
    handlerAddress: 0x46dba0,
  }),
]);

export const CLIENT_BYTE_ANCHOR_SPECS = Object.freeze(
  [
    ['slot_dispatch.callA', 0x42fee0, 'e8fb070700', 0x4a06e0],
    ['slot_dispatch.callB', 0x42ff5b, 'e880070700', 0x4a06e0],
    ['slot_dispatch.tenSlots', 0x42ff1b, '83f90a', null],
    ['timeline.callSelector', 0x4a0713, 'e8780f0000', 0x4a1690],
    ['timeline.visualMaxCompare', 0x4a07a3, '663d2c01', null],
    ['timeline.visualMaxReject', 0x4a07a7, '0f830e010000', null],
    ['timeline.callInstance', 0x4a085f, 'e80cecffff', 0x49f470],
    ['instance.startTimeStore', 0x49f483, '89462c', null],
    ['selector.dispatchTableA', 0x4a16cf, 'ff248548224a00', null],
    ['selector.dispatchTableB', 0x4a1b82, 'ff24856c224a00', null],
  ].map(([id, address, bytes, directTarget]) =>
    Object.freeze({ id, address, bytes, directTarget }),
  ),
);

export const MODEL_CONSTANTS = Object.freeze({
  heartbeatPulseTicks: 5,
  fireworkCastingTimeTicks: 10,
  requiredCastPulses: 2,
  castCompletionWindowMs: Object.freeze([500, 1000]),
  rawTickScaleF32: Math.fround(0.1),
  minValidClientVisualId: 1,
  maxValidClientVisualId: 0x12b,
  clientVisualSlotLimit: 10,
});

export const STAGE_SELECTOR_TARGETS = Object.freeze([
  0x4a16d6,
  0x4a223d,
  0x4a223d,
  0x4a223d,
  0x4a223d,
  0x4a223d,
  0x4a17ec,
  0x4a1914,
  0x4a1a2a,
]);

export const STAGE_APPLY_TARGETS = Object.freeze([
  0x4a1b89,
  0x4a1cb1,
  0x4a1dc7,
  0x4a1eef,
  0x4a1ff5,
  0x4a211d,
]);

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E176-R01',
    grade: 'A/B',
    status: 'open',
    area: 'runtime-cast-phase-and-speed-modifiers',
    question:
      'What exact live heartbeat phase and buff/movement-derived casting adjustment move castingtime=10 across the 500–1000 ms completion window?',
    blocker:
      'Static cast+0x28 and +5 tick progression are pinned, but runtime phase, get_casting_adj inputs, packet timing, and concurrent casts were not observed.',
  }),
  Object.freeze({
    id: 'E176-R02',
    grade: 'B',
    status: 'open',
    area: 'runtime-target-and-neighbor-resolution',
    question:
      'Which live caster/party/neighbor objects are returned by area_cast_art when all seven rows have zero effect radius?',
    blocker:
      'E164 static baseline places selection=1 into area_cast_art and models max radius 0 as caster-self single target; live object identity, LOS, faction, death and session state remain unobserved.',
  }),
  Object.freeze({
    id: 'E176-R03',
    grade: 'A/B',
    status: 'open',
    area: 'network-queue-consumption-and-frame',
    question:
      'When do DoStartCastMsg, DoCastHit, DoCasterHit and DoCastEnd frames actually reach clients and in what concurrency order?',
    blocker:
      'The producer paths end at lmemcpy and commit_addto_queue, and client dispatch tables are pinned, but encoder bridge, socket scheduling, queue consumer and captured packets remain open.',
  }),
  Object.freeze({
    id: 'E176-R04',
    grade: 'A/B',
    status: 'open',
    area: 'visual-object-lifecycle',
    question:
      'How does the client create, deduplicate, update, remove or pool visual instances, especially when p0019 uses visual 161 in both AP176 and the two hit stages?',
    blocker:
      'The 0x49fb80 routine is pinned by span/hash and elapsed/removal branches are visible, but stateful object ownership, overlap, removal ordering, frame delta and shutdown cleanup are not runtime-closed.',
  }),
  Object.freeze({
    id: 'E176-R05',
    grade: 'B',
    status: 'open',
    area: 'ap176-package-resolution-and-animation-binding',
    question:
      'Is AP176 bound only through a player-resource/skeleton resolver, and how do the seven AP176 poses map to Art IDs or actual character models?',
    blocker:
      'Only seven player GRS files contain AP176 and their caster-pose timing/visual sets correlate with the seven rows; no runtime resolver, fallback path, model compatibility or NPC mapping was observed.',
  }),
  Object.freeze({
    id: 'E176-R06',
    grade: 'B',
    status: 'open',
    area: 'art-dat-semantics',
    question:
      'Do either identical art.dat copies participate in visual-id 154–162 resolution?',
    blocker:
      'Both 11,416,272-byte art.dat files are byte-identical and pinned, but no literal AP176/Cast_SE_1 token is present and their runtime table semantics are not decoded in this round.',
  }),
  Object.freeze({
    id: 'E176-R07',
    grade: 'A/B',
    status: 'open',
    area: 'timeline-math-and-end-boundary',
    question:
      'Are hitvisualend values exclusive, a lifetime, or only a scheduler comparison boundary, and how does rounding behave in live frames?',
    blocker:
      'Raw ticks and 0.1f conversion are deterministic, but start/end semantics, frame quantization, layering, blending, fade, repeat and endpoint inclusion remain open.',
  }),
  Object.freeze({
    id: 'E176-R08',
    grade: 'B',
    status: 'open',
    area: 'audio-and-other-side-effects',
    question:
      'How are hit sound 463, target feedback and any additional game-state effects emitted?',
    blocker:
      'Raw hitsound=463 is pinned on all seven rows and the event producer call graph is mapped, but audio asset resolution, client mixer behavior and server side-effect ordering are unobserved.',
  }),
  Object.freeze({
    id: 'E176-R09',
    grade: 'A/B',
    status: 'open',
    area: 'runtime-playback-and-web-consumption',
    question:
      'Does actual client playback match the static timeline and is any E176 contract consumed by Web?',
    blocker:
      'No client/server execution, DB/SSH, network or GUI run occurred; no product code was changed and no runtime-equivalence claim is made.',
  }),
]);

export const READONLY_BOUNDARY = Object.freeze({
  mode: 'strict-readonly-static-forensics',
  networkUsed: false,
  servicesStarted: false,
  databaseConnected: false,
  sshConnected: false,
  guiUsed: false,
  originalBinaryExecuted: false,
  productCodeModified: false,
  existingEvidenceModified: false,
  ledgerModified: false,
  gitModified: false,
  runtimeClaimed: false,
});

export function rawVisualTickToF32Seconds(rawTick) {
  if (!Number.isInteger(rawTick) || rawTick < 0 || rawTick > 0xffff) {
    throw new E176ContractError(
      E176_ERROR_CODES.INVALID_MODEL_INPUT,
      `rawTick must be an unsigned 16-bit integer, got ${rawTick}`,
    );
  }
  return Math.fround(rawTick * Math.fround(0.1));
}

export function modelVisualIdGate(visualId) {
  if (!Number.isInteger(visualId)) {
    throw new E176ContractError(
      E176_ERROR_CODES.INVALID_MODEL_INPUT,
      'visualId must be an integer',
    );
  }
  const admitted =
    visualId >= MODEL_CONSTANTS.minValidClientVisualId
    && visualId <= MODEL_CONSTANTS.maxValidClientVisualId;
  return {
    visualId,
    admitted,
    zeroBypassed: visualId === 0,
    range: [
      MODEL_CONSTANTS.minValidClientVisualId,
      MODEL_CONSTANTS.maxValidClientVisualId,
    ],
  };
}

export function modelTargetDispatch({ bulletVisual, selection }) {
  if (
    !Number.isInteger(bulletVisual)
    || bulletVisual < 0
    || !Number.isInteger(selection)
  ) {
    throw new E176ContractError(
      E176_ERROR_CODES.INVALID_MODEL_INPUT,
      'bulletVisual and selection must be integers',
    );
  }
  if (bulletVisual !== 0) {
    return {
      path: 'bullet',
      callee: null,
      selectionEvaluated: false,
      runtimeTargetStatus: 'open',
    };
  }
  const table = Object.freeze({
    2: Object.freeze({ path: 'area-group', callee: 'group_cast_art' }),
    3: Object.freeze({
      path: 'area-except-self',
      callee: 'area_cast_art_except_me',
    }),
    5: Object.freeze({
      path: 'group-select',
      callee: 'groupselect_cast_art',
    }),
  });
  const selected = table[selection] ?? Object.freeze({
    path: 'area-default',
    callee: 'area_cast_art',
  });
  return {
    ...selected,
    selectionEvaluated: true,
    runtimeTargetStatus: 'open',
  };
}

export function modelEffectRadius(effects) {
  if (!Array.isArray(effects) || effects.length !== 4) {
    throw new E176ContractError(
      E176_ERROR_CODES.INVALID_MODEL_INPUT,
      'effects must contain four slots',
    );
  }
  const radii = effects.map((entry) => {
    if (!Number.isInteger(entry?.radius)) {
      throw new E176ContractError(
        E176_ERROR_CODES.INVALID_MODEL_INPUT,
        'effect radius must be an integer',
      );
    }
    return entry.radius;
  });
  return {
    radii,
    maxRadius: Math.max(...radii),
    zeroRadius: Math.max(...radii) <= 0,
  };
}

export function modelAreaCastZeroRadiusBaseline(maxRadius) {
  if (!Number.isFinite(maxRadius)) {
    throw new E176ContractError(
      E176_ERROR_CODES.INVALID_MODEL_INPUT,
      'maxRadius must be finite',
    );
  }
  return {
    maxRadius,
    staticBaseline:
      maxRadius <= 0
        ? 'area_cast_art-uses-caster-self-single-target-and-returns-1'
        : 'open-radius-branch',
    staticReturnWhenZero: maxRadius <= 0 ? 1 : null,
    runtimeObjectSelection: 'open',
  };
}

export function modelCastClockWindow({
  castingTime = MODEL_CONSTANTS.fireworkCastingTimeTicks,
  pulseTicks = MODEL_CONSTANTS.heartbeatPulseTicks,
} = {}) {
  if (
    !Number.isInteger(castingTime)
    || castingTime < 0
    || !Number.isInteger(pulseTicks)
    || pulseTicks <= 0
  ) {
    throw new E176ContractError(
      E176_ERROR_CODES.INVALID_MODEL_INPUT,
      'castingTime must be non-negative and pulseTicks positive integers',
    );
  }
  const requiredPulses =
    castingTime === 0 ? 0 : Math.ceil(castingTime / pulseTicks);
  const pulseTimesMs = Array.from(
    { length: requiredPulses },
    (_, index) => (index + 1) * pulseTicks * 100,
  );
  const earliest =
    requiredPulses === 0
      ? 0
      : (requiredPulses - 1) * pulseTicks * 100;
  const nominal = pulseTimesMs.at(-1) ?? 0;
  const latest =
    requiredPulses === 0 ? 0 : requiredPulses * pulseTicks * 100;
  return {
    castingTimeTicks: castingTime,
    pulseTicks,
    requiredPulses,
    pulseTimesMs,
    nominalPulseCompletionMs: nominal,
    completionWindowMs: [earliest, latest],
    fixedCompletionClaim: false,
    runtimePhaseStatus: 'open',
  };
}

export function modelFireworkTimelineRow(spec) {
  const stages = [0, 1].map((index) => {
    const visualId = spec.visuals.hit[index];
    const rawStartTick = spec.timing.hitvisualstart[index];
    const rawEndTick = spec.timing.hitvisualend[index];
    const startSecondsF32 = rawVisualTickToF32Seconds(rawStartTick);
    const endSecondsF32 = rawVisualTickToF32Seconds(rawEndTick);
    return {
      index,
      visualId,
      visualGate: modelVisualIdGate(visualId),
      rawStartTick,
      rawEndTick,
      rawDurationTicksIfClosed: rawEndTick - rawStartTick,
      startSecondsF32,
      endSecondsF32,
      startDisplaySeconds: Number(startSecondsF32.toFixed(1)),
      endDisplaySeconds: Number(endSecondsF32.toFixed(1)),
      durationClaimed: false,
      endBoundaryExclusive: null,
      lifecycleStatus: 'open',
    };
  });
  const dispatch = modelTargetDispatch({
    bulletVisual: spec.visuals.bullet[0],
    selection: spec.selection,
  });
  const radius = modelEffectRadius(spec.effects);
  return {
    artId: spec.artId,
    stages,
    dispatch,
    radiusModel: radius,
    areaZeroRadiusBaseline: modelAreaCastZeroRadiusBaseline(
      radius.maxRadius,
    ),
    castClock: modelCastClockWindow(),
    mappingClaim: 'raw-timing-only-runtime-playback-open',
  };
}

export function runE176Models() {
  const rows = TARGET_ART_SPECS.map((spec) => modelFireworkTimelineRow(spec));
  return {
    constants: MODEL_CONSTANTS,
    rows,
    stageGateFixtures: Object.freeze([
      Object.freeze({ input: 0, expected: false }),
      Object.freeze({ input: 1, expected: true }),
      Object.freeze({ input: 299, expected: true }),
      Object.freeze({ input: 300, expected: false }),
    ]).map(({ input, expected }) => ({
      input,
      expected,
      actual: modelVisualIdGate(input).admitted,
    })),
    castClockFixtures: [
      modelCastClockWindow({ castingTime: 0, pulseTicks: 5 }),
      modelCastClockWindow({ castingTime: 10, pulseTicks: 5 }),
      modelCastClockWindow({ castingTime: 11, pulseTicks: 5 }),
    ],
  };
}

export function modelExpectations(models) {
  const expectedRows = TARGET_PAIRS.map((target) => ({
    artId: target.artId,
    stages: target.hitVisuals.map((visualId, index) => {
      const start = target.startTicks[index];
      const end = target.endTicks[index];
      const startF32 = rawVisualTickToF32Seconds(start);
      const endF32 = rawVisualTickToF32Seconds(end);
      return {
        index,
        visualId,
        visualGate: {
          visualId,
          admitted: true,
          zeroBypassed: false,
          range: [1, 299],
        },
        rawStartTick: start,
        rawEndTick: end,
        rawDurationTicksIfClosed: end - start,
        startSecondsF32: startF32,
        endSecondsF32: endF32,
        startDisplaySeconds: Number(startF32.toFixed(1)),
        endDisplaySeconds: Number(endF32.toFixed(1)),
        durationClaimed: false,
        endBoundaryExclusive: null,
        lifecycleStatus: 'open',
      };
    }),
    dispatch: {
      path: 'area-default',
      callee: 'area_cast_art',
      selectionEvaluated: true,
      runtimeTargetStatus: 'open',
    },
    radiusModel: {
      radii: [0, 0, 0, 0],
      maxRadius: 0,
      zeroRadius: true,
    },
    areaZeroRadiusBaseline: {
      maxRadius: 0,
      staticBaseline:
        'area_cast_art-uses-caster-self-single-target-and-returns-1',
      staticReturnWhenZero: 1,
      runtimeObjectSelection: 'open',
    },
    castClock: {
      castingTimeTicks: 10,
      pulseTicks: 5,
      requiredPulses: 2,
      pulseTimesMs: [500, 1000],
      nominalPulseCompletionMs: 1000,
      completionWindowMs: [500, 1000],
      fixedCompletionClaim: false,
      runtimePhaseStatus: 'open',
    },
    mappingClaim: 'raw-timing-only-runtime-playback-open',
  }));
  return models.rows.map((actual, index) => ({
    area: 'model.timeline',
    id: `model.timeline.${expectedRows[index].artId}`,
    expected: expectedRows[index],
    actual,
  }));
}

function readInput(spec) {
  const absolute = spec.absolutePath
    ?? path.resolve(repoRoot, ...spec.logicalPath.split('/'));
  if (!fs.existsSync(absolute)) {
    return { exists: false, absolute, buffer: null };
  }
  const stat = fs.lstatSync(absolute);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(
      `frozen input is not a regular non-link file: ${spec.logicalPath}`,
    );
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
  let rowIndex = 0;
  for (let index = 0; index < raw.physicalRowCount; index += 1) {
    const state = mydBuffer[index * raw.recordLength];
    stateCounts[state] = (stateCounts[state] ?? 0) + 1;
    if (!active.has(state)) continue;
    records.push({ state, row: raw.rows[rowIndex], rowIndex });
    rowIndex += 1;
  }
  return { frm, table: raw, records, stateCounts };
}

function itemSnapshot(record, itemFrm) {
  const row = record.row;
  const columns = new Map(itemFrm.columns.map((column) => [column.name, column]));
  return {
    itemId: row.ItemID,
    artId: row.item_proc_id,
    state: record.state,
    nameKo: row.nativename,
    nameEn: row.engname,
    category: row.category,
    icon: row.icon,
    artId1: row.art_id_1,
    artId2: row.art_id_2,
    artId3: row.art_id_3,
    procId: row.item_proc_id,
    procCategory: row.proc_category,
    chargeMaxCounter: row.charge_maxcounter,
    procSkill: row.proc_skill,
    labels: {
      category: enumLabel(columns.get('category'), row.category),
      procCategory: enumLabel(
        columns.get('proc_category'),
        row.proc_category,
      ),
    },
  };
}

function artSnapshot(record, artFrm) {
  const row = record.row;
  const columns = new Map(artFrm.columns.map((column) => [column.name, column]));
  return {
    artId: row.ArtID,
    state: record.state,
    minSkillValue: row.minskillvalue,
    maxSkillValue: row.maxskillvalue,
    castingTime: row.castingtime,
    range: row.range,
    aimType: row.aimtype,
    selection: row.selection,
    hostile: row.hostile,
    target: row.target,
    effects: [1, 2, 3, 4].map((index) => ({
      effect: row[`effect${index}`],
      min: row[`effect${index}_min`],
      max: row[`effect${index}_max`],
      radius: row[`effect${index}_radius`],
    })),
    vsResist: row.vs_resist,
    buffId: row.buff_id,
    components: [1, 2, 3, 4].map((index) => ({
      component: row[`component${index}`],
      consume: row[`consume${index}`],
    })),
    animations: {
      start: row.startanimation,
      charge: row.chargeanimation,
      cast: row.castanimation,
      end: row.endanimation,
    },
    visuals: {
      start: [1, 2, 3, 4].map((index) => row[`startvisual${index}`]),
      charge: [1, 2, 3, 4].map((index) => row[`chargevisual${index}`]),
      cast: [1, 2, 3, 4].map((index) => row[`castvisual${index}`]),
      bullet: [1, 2, 3, 4].map((index) => row[`bulletvisual${index}`]),
      hit: [1, 2, 3, 4].map((index) => row[`hitvisual${index}`]),
      end: [1, 2, 3, 4].map((index) => row[`endvisual${index}`]),
    },
    timing: {
      startvisualstart: [1, 2, 3, 4].map(
        (index) => row[`startvisualstart${index}`],
      ),
      startvisualend: [1, 2, 3, 4].map(
        (index) => row[`startvisualend${index}`],
      ),
      chargevisualstart: [1, 2, 3, 4].map(
        (index) => row[`chargevisualstart${index}`],
      ),
      chargevisualend: [1, 2, 3, 4].map(
        (index) => row[`chargevisualend${index}`],
      ),
      castvisualstart: [1, 2, 3, 4].map(
        (index) => row[`castvisualstart${index}`],
      ),
      castvisualend: [1, 2, 3, 4].map(
        (index) => row[`castvisualend${index}`],
      ),
      bulletvisualstart: [1, 2, 3, 4].map(
        (index) => row[`bulletvisualstart${index}`],
      ),
      bulletvisualend: [1, 2, 3, 4].map(
        (index) => row[`bulletvisualend${index}`],
      ),
      hitvisualstart: [1, 2, 3, 4].map(
        (index) => row[`hitvisualstart${index}`],
      ),
      hitvisualend: [1, 2, 3, 4].map(
        (index) => row[`hitvisualend${index}`],
      ),
      endvisualstart: [1, 2, 3, 4].map(
        (index) => row[`endvisualstart${index}`],
      ),
      endvisualend: [1, 2, 3, 4].map(
        (index) => row[`endvisualend${index}`],
      ),
    },
    sounds: {
      start: row.startsound,
      charge: row.chargesound,
      cast: row.castsound,
      hit: row.hitsound,
      end: row.endsound,
    },
    iconId: row.iconid,
    style: row.style,
    zoneType: row.zonetype,
    labels: {
      aimType: enumLabel(columns.get('aimtype'), row.aimtype),
      selection: enumLabel(columns.get('selection'), row.selection),
      hostile: enumLabel(columns.get('hostile'), row.hostile),
      target: enumLabel(columns.get('target'), row.target),
      vsResist: enumLabel(columns.get('vs_resist'), row.vs_resist),
      style: enumLabel(columns.get('style'), row.style),
      zoneType: enumLabel(columns.get('zonetype'), row.zonetype),
    },
  };
}

function classifyGrs(fileName) {
  if (/^p\d{4}\.grs$/i.test(fileName)) return 'numberedPlayer';
  if (/^m\d{4}\.grs$/i.test(fileName)) return 'numberedMob';
  if (fileName.toLowerCase() === 'mob.grs') return 'mob';
  if (/^player_.*\.grs$/i.test(fileName)) return 'extraPlayer';
  return 'extraMob';
}

function kfSummary(parsed) {
  const sequence = parsed.blocks.find(
    (block) => block.type === 'NiSequence',
  );
  const controllers = parsed.blocks.filter(
    (block) => block.type === 'NiKeyframeController',
  );
  const startTimes = [
    ...new Set(controllers.map((controller) => controller.startTime)),
  ].sort((left, right) => left - right);
  const stopTimes = [
    ...new Set(controllers.map((controller) => controller.stopTime)),
  ].sort((left, right) => left - right);
  const textKeys = parsed.blocks
    .filter((block) => block.type === 'NiTextKeyExtraData')
    .flatMap((block) =>
      block.keys.map((key) => ({ time: key.time, text: key.text })),
    );
  return {
    version: parsed.format.version,
    sequenceName: sequence?.name ?? null,
    duration: Math.max(...stopTimes),
    tracks: sequence?.controlledBlocks?.length ?? 0,
    controllers: controllers.length,
    blocks: parsed.blockCount,
    typeCounts: sortedNumericObject(Object.entries(parsed.typeCounts)),
    startTimes,
    stopTimes,
    textKeys,
    parsedBytes: parsed.parsedBytes,
    footer: parsed.footer,
  };
}

function inspectNativeCharacterGrs(collector) {
  const directoryStat = fs.lstatSync(CHARACTER_GRS_DIRECTORY);
  const directorySafe =
    !directoryStat.isSymbolicLink() && directoryStat.isDirectory();
  if (!directorySafe) {
    throw new Error('canonical Character GRS directory is not a real directory');
  }
  const allNames = fs
    .readdirSync(CHARACTER_GRS_DIRECTORY, { withFileTypes: true })
    .filter((entry) => entry.name.toLowerCase().endsWith('.grs'))
    .map((entry) => entry.name)
    .sort();
  const classLists = {
    numberedPlayer: [],
    numberedMob: [],
    mob: [],
    extraPlayer: [],
    extraMob: [],
  };
  const apHits = [];
  const keyStream = createKeyStream();
  const targetSpecByFile = new Map(
    TARGET_GRS_SPECS.map((spec) => [spec.file, spec]),
  );
  const targetEvidence = [];

  for (const fileName of allNames) {
    const absolute = path.join(CHARACTER_GRS_DIRECTORY, fileName);
    const stat = fs.lstatSync(absolute);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(`GRS census entry is not a regular file: ${fileName}`);
    }
    classLists[classifyGrs(fileName)].push(fileName);
    const buffer = fs.readFileSync(absolute);
    const index = readGrsFile(absolute).index;
    const apEntries = index.entries.filter((entry) =>
      /^\/?ap176\.kf$/i.test(entry.name),
    );
    if (apEntries.length > 1) {
      throw new Error(`multiple AP176 entries in ${fileName}`);
    }
    if (apEntries.length === 1) {
      const entry = apEntries[0];
      const raw = decodeGrsEntry(
        buffer,
        index.entries.indexOf(entry),
        entry,
        keyStream,
      );
      const decoded = decodeGrsResource(
        buffer,
        index.entries.indexOf(entry),
        entry,
        keyStream,
      );
      const parsed = parseKeyframe(decoded);
      const summary = kfSummary(parsed);
      apHits.push(fileName);
      if (!targetSpecByFile.has(fileName)) {
        throw new Error(`unexpected AP176 package: ${fileName}`);
      }
      const spec = targetSpecByFile.get(fileName);
      const observed = {
        file: fileName,
        fileBytes: buffer.length,
        fileSha256: sha256(buffer),
        entry: entry.name,
        index: index.entries.indexOf(entry),
        timestamp: entry.timestamp,
        offset: entry.offset,
        storedSize: entry.storedSize,
        size: entry.size,
        rawEntrySha256: sha256(raw),
        decodedSha256: sha256(decoded),
        duration: summary.duration,
        tracks: summary.tracks,
        blocks: summary.blocks,
        typeCounts: summary.typeCounts,
        stopTimes: summary.stopTimes,
        textKeys: summary.textKeys,
        version: summary.version,
        sequenceName: summary.sequenceName,
        controllers: summary.controllers,
        startTimes: summary.startTimes,
        parsedBytes: summary.parsedBytes,
        footer: summary.footer,
      };
      const expected = {
        file: spec.file,
        fileBytes: spec.fileBytes,
        fileSha256: spec.fileSha256,
        entry: spec.entry,
        index: spec.index,
        timestamp: spec.timestamp,
        offset: spec.offset,
        storedSize: spec.storedSize,
        size: spec.size,
        rawEntrySha256: spec.rawEntrySha256,
        decodedSha256: spec.decodedSha256,
        duration: spec.duration,
        tracks: spec.tracks,
        blocks: spec.blocks,
        typeCounts: spec.typeCounts,
        stopTimes: spec.stopTimes,
        textKeys: spec.textKeys,
        version: '4.2.1.0',
        sequenceName: 'Cast_SE_1',
        controllers: spec.tracks,
        startTimes: [0],
        parsedBytes: spec.size,
        footer: {
          offset: spec.size - 8,
          bytes: 8,
          rootCount: 1,
          rootRefs: [0],
        },
      };
      collector.add(
        'grs.ap176',
        `grs.ap176.${fileName}`,
        `${fileName} ${spec.entry} entry, raw/decoded hashes, complete KF parse and timeline census match the frozen spec`,
        isDeepStrictEqual(observed, expected),
        { expected, actual: observed },
      );
      targetEvidence.push({ spec, observed, pass: isDeepStrictEqual(observed, expected) });
    }
  }

  const classCounts = Object.fromEntries(
    Object.entries(classLists).map(([name, files]) => [name, files.length]),
  );
  const censusPass =
    allNames.length === GRS_CENSUS_SPEC.totalFiles
    && isDeepStrictEqual(classCounts, GRS_CENSUS_SPEC.classCounts)
    && isDeepStrictEqual(
      classLists.numberedPlayer,
      [...GRS_CENSUS_SPEC.numberedPlayerFiles].sort(),
    )
    && isDeepStrictEqual(apHits, [...GRS_CENSUS_SPEC.ap176Files].sort())
    && !apHits.includes(GRS_CENSUS_SPEC.noAp176PlayerControl);
  collector.add(
    'grs.census',
    'grs.census.character-directory',
    'Resource/Character contains exactly 102 GRS files with frozen class census and AP176 only in seven numbered player packages',
    censusPass,
    {
      directory: CHARACTER_GRS_DIRECTORY,
      totalFiles: allNames.length,
      classCounts,
      numberedPlayerFiles: classLists.numberedPlayer,
      ap176Files: apHits,
      p0023HasAp176: apHits.includes('p0023.grs'),
      mobClassAp176Count: [
        ...classLists.numberedMob,
        ...classLists.mob,
        ...classLists.extraMob,
      ].filter((fileName) => apHits.includes(fileName)).length,
    },
  );
  collector.add(
    'grs.census',
    'grs.ap176.exact-seven',
    'AP176 appears exactly once in each of the seven expected player packages and nowhere in p0023 or mob/non-numbered packages',
    targetEvidence.length === 7
      && targetEvidence.every((entry) => entry.pass)
      && [...targetSpecByFile.keys()].sort().every((file) => apHits.includes(file)),
    {
      matched: targetEvidence.filter((entry) => entry.pass).length,
      files: apHits,
    },
  );
  collector.add(
    'grs.binding',
    'grs.binding.correlation-only',
    'the seven AP176 packages correlate to the seven firework rows by matching hit visual IDs and raw tick sets; this is not claimed as a runtime resolver mapping',
    TARGET_PAIRS.every((target) => targetSpecByFile.has(target.package)),
    {
      mappingClaim: 'correlation-only',
      runtimeResolverStatus: 'open',
      pairs: TARGET_PAIRS.map((target) => ({
        artId: target.artId,
        package: target.package,
        hitVisuals: target.hitVisuals,
        startTicks: target.startTicks,
        endTicks: target.endTicks,
      })),
    },
  );

  return {
    directory: CHARACTER_GRS_DIRECTORY,
    totalFiles: allNames.length,
    classLists,
    classCounts,
    apHits,
    targets: targetEvidence.map((entry) => entry.observed),
    correlationOnly: true,
    runtimeResolverStatus: 'open',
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
    const keyOffsets = Object.fromEntries(
      Object.keys(spec.keyOffsets).map((columnName) => [
        columnName,
        data.frm.columns.find((column) => column.name === columnName)
          ?.dataOffset ?? null,
      ]),
    );
    const geometryPass =
      data.frm.recordLength === spec.recordLength
      && data.frm.columns.length === spec.columnCount
      && data.table.physicalRowCount === spec.physicalRows
      && data.table.rows.length === spec.activeRows
      && isDeepStrictEqual(
        sortedNumericObject(Object.entries(data.stateCounts)),
        sortedNumericObject(Object.entries(spec.stateCounts)),
      )
      && isDeepStrictEqual(keyOffsets, spec.keyOffsets);
    collector.add(
      'table.schema',
      `table.${name}.geometry-and-offsets`,
      `${name} FRM/MYD geometry, physical state census, active row count and all E176 key offsets match`,
      geometryPass,
      {
        recordLength: data.frm.recordLength,
        columnCount: data.frm.columns.length,
        physicalRows: data.table.physicalRowCount,
        activeRows: data.table.rows.length,
        stateCounts: sortedNumericObject(Object.entries(data.stateCounts)),
        keyOffsets,
      },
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
    const { labels = null, ...actual } = snapshot ?? {};
    const actualRow = snapshot ? actual : null;
    const expected = { ...spec };
    const pass =
      isDeepStrictEqual(actualRow, expected)
      && isDeepStrictEqual(labels, ENUM_LABEL_EXPECTATIONS.item);
    collector.add(
      'table.item',
      `table.item.row.${spec.itemId}`,
      `Item ${spec.itemId} matches all frozen firework fields and enum labels`,
      pass,
      { expected, actual: actualRow, labels },
    );
    targetItems.push({ spec, actual: actualRow, labels, pass });
  }

  for (const spec of TARGET_ART_SPECS) {
    const record = artById.get(spec.artId);
    const snapshot = record ? artSnapshot(record, art.frm) : null;
    const { labels = null, ...actualRow } = snapshot ?? {};
    const actual = snapshot ? actualRow : null;
    const pass =
      isDeepStrictEqual(actual, spec)
      && isDeepStrictEqual(labels, ENUM_LABEL_EXPECTATIONS.art);
    collector.add(
      'table.art',
      `table.art.row.${spec.artId}`,
      `Art ${spec.artId} matches full firework fields, visual/timing vectors, enum labels and zero effect/component state`,
      pass,
      { expected: spec, actual, labels },
    );
    targetArts.push({ spec, actual, labels, pass });
  }

  const allZeroEffects = targetArts.every(({ actual }) =>
    actual?.effects.every(
      (effect) =>
        effect.effect === 0
        && effect.min === 0
        && effect.max === 0
        && effect.radius === 0,
    ),
  );
  const allZeroComponents = targetArts.every(({ actual }) =>
    actual?.components.every(
      (entry) => entry.component === 0 && entry.consume === 0,
    ),
  );
  collector.add(
    'table.art',
    'table.art.firework-zero-effect-and-component-matrix',
    'all seven Art rows have four zero effect slots and four zero component/consume slots',
    allZeroEffects && allZeroComponents,
    {
      allZeroEffects,
      allZeroComponents,
      rows: targetArts.map(({ actual }) => ({
        artId: actual?.artId ?? null,
        effects: actual?.effects ?? null,
        components: actual?.components ?? null,
      })),
    },
  );

  return {
    item: {
      recordLength: item.frm.recordLength,
      columnCount: item.frm.columns.length,
      physicalRows: item.table.physicalRowCount,
      activeRows: item.table.rows.length,
      stateCounts: sortedNumericObject(Object.entries(item.stateCounts)),
      keyOffsets: Object.fromEntries(
        Object.entries(TABLE_SPECS.item.keyOffsets),
      ),
      targetRows: targetItems.map(({ spec, actual, labels, pass }) => ({
        id: spec.itemId,
        pass,
        expected: spec,
        actual,
        labels,
      })),
    },
    art: {
      recordLength: art.frm.recordLength,
      columnCount: art.frm.columns.length,
      physicalRows: art.table.physicalRowCount,
      activeRows: art.table.rows.length,
      stateCounts: sortedNumericObject(Object.entries(art.stateCounts)),
      keyOffsets: Object.fromEntries(
        Object.entries(TABLE_SPECS.art.keyOffsets),
      ),
      targetRows: targetArts.map(({ spec, actual, labels, pass }) => ({
        id: spec.artId,
        pass,
        expected: spec,
        actual,
        labels,
      })),
    },
  };
}

function inspectElf(elf, collector) {
  collector.add(
    'elf.header',
    'elf.header.identity',
    'zoned is a 32-bit x86 ELF executable at 0x08048000',
    elf.type === 2
      && elf.machine === 3
      && elf.entry === 0x0804a250
      && elf.programHeaderCount === 6
      && elf.sectionHeaderCount === 29,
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
      `${spec.name} symbol address/st_size/span SHA-256 and byte-exact decode match`,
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
  };
}

function readUint32Array(pe, address, size) {
  const bytes = pe.readVirtual(address, size);
  const values = [];
  for (let offset = 0; offset < bytes.length; offset += 4) {
    values.push(bytes.readUInt32LE(offset));
  }
  return values;
}

function inspectClient(pe, collector) {
  const sectionNames = pe.sections.map((section) => ({
    name: section.name,
    virtualAddress: section.virtualAddress,
    virtualSize: section.virtualSize,
    rawOffset: section.rawOffset,
    rawSize: section.rawSize,
  }));
  const text = pe.sections.find((section) => section.name === '.text');
  const rdata = pe.sections.find((section) => section.name === '.rdata');
  collector.add(
    'client.header',
    'client.header.sections',
    'client PE32 is x86, image base 0x00400000, with frozen .text and .rdata geometry',
    pe.machine === 0x014c
      && pe.optionalMagic === 0x10b
      && pe.imageBase === 0x00400000
      && text?.virtualAddress === 0x1000
      && text?.virtualSize === 0x26c962
      && rdata?.rawOffset === 0x26e000,
    {
      imageBase: hex(pe.imageBase),
      machine: pe.machine,
      optionalMagic: pe.optionalMagic,
      entryPoint: hex(pe.entryPoint),
      sections: sectionNames,
    },
  );

  const spans = CLIENT_FUNCTION_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.address, spec.size);
    const decoded = decodeBinarySpan(pe, spec.address, spec.size);
    const observedSha256 = sha256(bytes);
    const pass =
      observedSha256 === spec.sha256
      && decoded.exactBoundary
      && decoded.invalidCount === spec.expectedInvalidCount;
    collector.add(
      'client.span',
      `client.span.${spec.id}`,
      `${spec.id} span SHA-256, exact x86 decode boundary and frozen decoder invalid-count match`,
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
      pass,
    };
  });

  const data = CLIENT_DATA_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.address, spec.size);
    const observedSha256 = sha256(bytes);
    const pass = observedSha256 === spec.sha256;
    collector.add(
      'client.data',
      `client.data.${spec.id}`,
      `${spec.id} byte length, entry count and SHA-256 match`,
      pass && bytes.length === spec.entries * (spec.id.endsWith('_tags') ? 1 : 4),
      {
        address: hex(spec.address),
        size: spec.size,
        entries: spec.entries,
        sha256: observedSha256,
      },
    );
    const values = spec.id.endsWith('_tags')
      ? [...bytes]
      : readUint32Array(pe, spec.address, spec.size);
    return {
      id: spec.id,
      address: hex(spec.address),
      size: spec.size,
      entries: spec.entries,
      sha256: observedSha256,
      values,
      pass,
    };
  });

  const constants = CLIENT_CONSTANT_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.address, 4);
    const rawHex = bytes.toString('hex');
    const value = bytes.readFloatLE(0);
    const pass = rawHex === spec.rawHex && Object.is(value, spec.value);
    collector.add(
      'client.constant',
      `client.constant.${spec.id}`,
      `${spec.id} raw bytes and IEEE-754 f32 value match`,
      pass,
      { address: hex(spec.address), rawHex, value },
    );
    return {
      id: spec.id,
      address: hex(spec.address),
      rawHex,
      value,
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
      && (
        spec.directTarget === null
        || directTarget === spec.directTarget
      );
    collector.add(
      'client.anchor',
      `client.anchor.${spec.id}`,
      `${spec.id} exact bytes${spec.directTarget === null ? '' : ` and call target ${hex(spec.directTarget)}`} match`,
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

  const dataById = new Map(data.map((entry) => [entry.id, entry]));
  const resolvedDispatch = CLIENT_DISPATCH_SPECS.map((spec) => {
    const prefix = spec.range;
    const targets = dataById.get(`${prefix}_targets`);
    const tags = dataById.get(`${prefix}_tags`);
    const tag = tags?.values[spec.index] ?? null;
    const wrapper = targets?.values[tag] ?? null;
    const callBytes = pe.readVirtual(spec.handlerCallSite, 5);
    const call = decodeX86Instruction(
      pe.buffer,
      pe.virtualToFileOffset(spec.handlerCallSite),
    );
    const resolvedHandler =
      call.directTarget === null
        ? null
        : (pe.imageBase + call.directTarget) >>> 0;
    const pass =
      tag === spec.tag
      && wrapper === spec.wrapperAddress
      && call.controlFlow === 'direct-call'
      && resolvedHandler === spec.handlerAddress
      && spec.index * (prefix === 'early' ? 1 : 1) >= 0;
    collector.add(
      'client.dispatch',
      `client.dispatch.${spec.opcode.toString(16).padStart(4, '0')}.${spec.name}`,
      `opcode ${hex(spec.opcode, 4)} resolves via ${prefix} tag ${tag} to wrapper ${hex(wrapper)} and handler ${hex(resolvedHandler)}`,
      pass,
      {
        opcode: hex(spec.opcode, 4),
        firstOpcode: hex(spec.firstOpcode, 4),
        index: spec.index,
        tag,
        wrapper: wrapper === null ? null : hex(wrapper),
        handlerCallSite: hex(spec.handlerCallSite),
        callBytes: callBytes.toString('hex'),
        handler: resolvedHandler === null ? null : hex(resolvedHandler),
      },
    );
    return {
      ...spec,
      opcode: hex(spec.opcode, 4),
      observedTag: tag,
      observedWrapper: wrapper === null ? null : hex(wrapper),
      observedHandler:
        resolvedHandler === null ? null : hex(resolvedHandler),
      handlerCallSite: hex(spec.handlerCallSite),
      pass,
    };
  });

  const selectorTargets = dataById.get('stage_selector_table').values;
  const stageTargets = dataById.get('stage_apply_table').values;
  collector.add(
    'client.selector',
    'client.selector.tables',
    'the two selector jump tables decode to the frozen nine-entry and six-entry target vectors',
    isDeepStrictEqual(selectorTargets, STAGE_SELECTOR_TARGETS)
      && isDeepStrictEqual(stageTargets, STAGE_APPLY_TARGETS),
    {
      firstTable: selectorTargets.map((value) => hex(value)),
      stageTable: stageTargets.map((value) => hex(value)),
    },
  );

  return {
    imageBase: hex(pe.imageBase),
    entryPoint: hex(pe.entryPoint),
    sections: sectionNames,
    spans,
    data: data.map(({ values, ...entry }) => ({
      ...entry,
      targets: entry.id.endsWith('_targets')
        ? values.map((value) => hex(value))
        : entry.id.endsWith('_table')
          ? values.map((value) => hex(value))
          : undefined,
    })),
    constants,
    anchors,
    dispatch: resolvedDispatch,
    selector: {
      firstTableTargets: selectorTargets.map((value) => hex(value)),
      stageTableTargets: stageTargets.map((value) => hex(value)),
      stageCount: stageTargets.length,
      rawTimingScaleF32: constants.find(
        (entry) => entry.id === 'f32_raw_tick_scale',
      ).value,
      lifecycleStatus: 'open',
    },
  };
}

export function verifyFireworkTimelineEvidence() {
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
    'all frozen input ids and logical paths are unique',
    new Set(INPUT_SPECS.map((spec) => spec.id)).size === INPUT_SPECS.length
      && new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size
        === INPUT_SPECS.length,
    {
      count: INPUT_SPECS.length,
      ids: INPUT_SPECS.map((spec) => spec.id),
    },
  );

  const clientArtDat = loaded.get('art_dat_client');
  const spellArtDat = loaded.get('art_dat_spell');
  collector.add(
    'art.dat',
    'art.dat.byte-identity',
    'both art.dat inputs are byte-identical, contain no literal AP176/Cast_SE_1 token, and are not claimed as a runtime visual resolver',
    clientArtDat.equals(spellArtDat)
      && clientArtDat.indexOf(Buffer.from('AP176')) < 0
      && clientArtDat.indexOf(Buffer.from('Cast_SE_1')) < 0,
    {
      bytes: clientArtDat.length,
      equal: clientArtDat.equals(spellArtDat),
      literalAp176Index: clientArtDat.indexOf(Buffer.from('AP176')),
      literalCastSequenceIndex: clientArtDat.indexOf(
        Buffer.from('Cast_SE_1'),
      ),
      resolverStatus: 'open',
    },
  );

  const tables = inspectTables(loaded, collector);
  const grs = inspectNativeCharacterGrs(collector);
  const elf = new Elf32Image(loaded.get('zoned'), 'zoned');
  const elfEvidence = inspectElf(elf, collector);
  const pe = parseClientPe(loaded.get('client'), (condition, label) => {
    if (!condition) throw new Error(`client PE assertion failed: ${label}`);
  });
  const clientEvidence = inspectClient(pe, collector);

  const models = runE176Models();
  const expectations = modelExpectations(models);
  for (const expectation of expectations) {
    const pass = isDeepStrictEqual(expectation.actual, expectation.expected);
    collector.add(
      expectation.area,
      expectation.id,
      `${expectation.id} matches the deterministic raw-tick/cast-window/target-dispatch expectation`,
      pass,
      {
        expected: expectation.expected,
        actual: expectation.actual,
      },
    );
  }
  collector.add(
    'model.gate',
    'model.gate.visual-id',
    'client visual gate admits 1..0x12b and rejects 0/0x12c fixtures',
    isDeepStrictEqual(
      models.stageGateFixtures.map(({ expected, actual }) => actual),
      models.stageGateFixtures.map(({ expected }) => expected),
    ),
    models.stageGateFixtures,
  );
  collector.add(
    'model.cast-clock',
    'model.cast-clock.boundaries',
    'cast clock fixtures compute 0, 500–1000 ms and 1000–1500 ms open-phase windows without a fixed live completion claim',
    isDeepStrictEqual(
      models.castClockFixtures.map((entry) => ({
        castingTimeTicks: entry.castingTimeTicks,
        requiredPulses: entry.requiredPulses,
        completionWindowMs: entry.completionWindowMs,
        fixedCompletionClaim: entry.fixedCompletionClaim,
      })),
      [
        {
          castingTimeTicks: 0,
          requiredPulses: 0,
          completionWindowMs: [0, 0],
          fixedCompletionClaim: false,
        },
        {
          castingTimeTicks: 10,
          requiredPulses: 2,
          completionWindowMs: [500, 1000],
          fixedCompletionClaim: false,
        },
        {
          castingTimeTicks: 11,
          requiredPulses: 3,
          completionWindowMs: [1000, 1500],
          fixedCompletionClaim: false,
        },
      ],
    ),
    models.castClockFixtures,
  );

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
    status: 'static-table-elf-pe-grs-and-model-verified',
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
      grs,
      elf: elfEvidence,
      client: clientEvidence,
      artDat: {
        inputs: ['art_dat_client', 'art_dat_spell'],
        bytes: clientArtDat.length,
        sha256: sha256(clientArtDat),
        byteIdentical: clientArtDat.equals(spellArtDat),
        literalAp176Present: clientArtDat.indexOf(Buffer.from('AP176')) >= 0,
        literalCastSequencePresent:
          clientArtDat.indexOf(Buffer.from('Cast_SE_1')) >= 0,
        runtimeResolverStatus: 'open',
      },
    },
    modelEvidence: {
      constants: MODEL_CONSTANTS,
      models,
      expectations,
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
      targetPairs: TARGET_PAIRS.length,
      targetItemRows: TARGET_ITEM_SPECS.length,
      targetArtRows: TARGET_ART_SPECS.length,
      serverFunctionSpans: FUNCTION_SPECS.length,
      serverByteAnchors: BYTE_ANCHOR_SPECS.length,
      serverDirectCalls: CALL_EDGE_SPECS.length,
      clientFunctionSpans: CLIENT_FUNCTION_SPECS.length,
      clientDataTables: CLIENT_DATA_SPECS.length,
      clientConstants: CLIENT_CONSTANT_SPECS.length,
      clientAnchors: CLIENT_BYTE_ANCHOR_SPECS.length,
      clientDispatchEntries: CLIENT_DISPATCH_SPECS.length,
      characterGrsFiles: GRS_CENSUS_SPEC.totalFiles,
      ap176Packages: TARGET_GRS_SPECS.length,
      modelExpectations: evidence.modelEvidence.expectations.length,
      residuals: RESIDUALS.length,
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
    timingContract: {
      castPulseTicks: 5,
      castingTimeTicks: 10,
      requiredPulses: 2,
      completionWindowMs: [500, 1000],
      fixedCompletionClaim: false,
      rawTickScaleF32: Math.fround(0.1),
      rawTickToMilliseconds: 100,
      endBoundaryExclusive: null,
      visualObjectLifecycle: 'open',
      playbackClaimed: false,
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
  const models = evidence.modelEvidence.models.rows;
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
      sourceKinds: [
        'Item.frm/Item.MYD',
        'Art.frm/Art.MYD',
        'zoned ELF32',
        'Gayax client PE32',
        'Resource/Character/*.grs',
        'two byte-identical art.dat inputs',
      ],
      conclusion: 'B-partial static timeline and event-dispatch evidence; runtime playback remains open.',
    },
    itemToArtMatrix: TARGET_PAIRS.map((pair) => ({
      itemId: pair.itemId,
      artId: pair.artId,
      correlatedAp176Package: pair.package,
      packageBindingClaim: 'correlation-only-runtime-resolver-open',
      itemCategory: { raw: 9, label: 'scroll' },
      procCategory: { raw: 4, label: 'inventory' },
      chargeMaxCounter: 1,
      procSkill: 0,
    })),
    serverCastContract: {
      zeroEffectAndComponentPath: {
        componentGate:
          'DoUpItemCast compares art+0x178 to zero and jumps to the zero-component path; all seven rows are zero.',
        orderedCalls: [
          'make_cast',
          'add_cast',
          'spawn_cast_msg',
        ],
        badTargetRoute:
          'failed target validation pushes 0x0c and reaches spawn_badart_hit',
      },
      castClock: {
        initialCastClock: 0,
        pulseAdvanceTicks: 5,
        castingTimeTicks: 10,
        requiredPulses: 2,
        completionWindowMs: [500, 1000],
        fixedCompletionClaim: false,
        runtimePhaseStatus: 'open',
      },
      targetDispatch: {
        bulletVisual: 0,
        selection: { raw: 1, label: 'self' },
        selectedCallee: 'area_cast_art',
        otherMappings: {
          2: 'group_cast_art',
          3: 'area_cast_art_except_me',
          5: 'groupselect_cast_art',
        },
        effectRadii: [0, 0, 0, 0],
        maxEffectRadius: 0,
        zeroRadiusStaticBaseline:
          'area_cast_art uses caster-self single target and returns 1 in the E164 baseline; live object resolution remains open.',
      },
      eventFrames: {
        producerTargets: [
          'DoStartCastMsg',
          'DoCasterHit',
          'DoCastHit',
          'DoCastEnd',
        ],
        queueCommit:
          'DoStartCastMsg/DoCasterHit/DoCastHit/DoCastEnd all copy a packet and call commit_addto_queue',
        queueConsumptionStatus: 'open',
      },
    },
    clientPresentationContract: {
      rawTickScaleConstant: {
        address: '0x0066e9bc',
        rawHex: 'cdcccc3d',
        f32: 0.10000000149011612,
      },
      visualIdGate: {
        rule: 'zero bypasses; otherwise 1..0x12b',
        fixtures: [0, 1, 299, 300],
      },
      slotDispatch: {
        maxSlots: 10,
        callsTimelineBuilderAt: ['0x0042fee0', '0x0042ff5b'],
      },
      stageSelector: {
        stageApplyTargets: STAGE_APPLY_TARGETS.map((value) => hex(value)),
        stageCount: STAGE_APPLY_TARGETS.length,
        operatesOnRawVisualIdsAndTicks: true,
      },
      visualTimelineRows: models,
      multiplicationRounding:
        'Keep raw 16-bit ticks and Math.fround(rawTick * Math.fround(0.1)); display tenths are rounded for readers only.',
      lifecycleStatus: 'open',
    },
    timelineRows: TARGET_PAIRS.map((pair, index) => ({
      artId: pair.artId,
      hitVisuals: pair.hitVisuals,
      stages: models[index].stages.map((stage) => ({
        visualId: stage.visualId,
        rawStartTick: stage.rawStartTick,
        rawEndTick: stage.rawEndTick,
        startSecondsF32: stage.startSecondsF32,
        endSecondsF32: stage.endSecondsF32,
        startDisplaySeconds: stage.startDisplaySeconds,
        endDisplaySeconds: stage.endDisplaySeconds,
        durationClaimed: false,
        endBoundaryExclusive: null,
      })),
      castClockWindowMs: [500, 1000],
      dispatchCallee: 'area_cast_art',
      maxEffectRadius: 0,
      runtimeLifecycle: 'open',
    })),
    ap176AssetContract: {
      characterGrsCensus: {
        totalFiles: GRS_CENSUS_SPEC.totalFiles,
        classCounts: GRS_CENSUS_SPEC.classCounts,
        ap176PackageCount: 7,
        noAp176InP0023OrMobPackages: true,
      },
      packages: evidence.staticEvidence.grs.targets.map((entry) => ({
        file: entry.file,
        fileBytes: entry.fileBytes,
        fileSha256: entry.fileSha256,
        entry: entry.entry,
        rawEntrySha256: entry.rawEntrySha256,
        decodedSha256: entry.decodedSha256,
        version: entry.version,
        sequenceName: entry.sequenceName,
        duration: entry.duration,
        tracks: entry.tracks,
        blocks: entry.blocks,
        startTimes: entry.startTimes,
        stopTimes: entry.stopTimes,
        textKeys: entry.textKeys,
        mappingClaim: 'correlation-only-runtime-resolver-open',
      })),
      artDat: {
        byteIdentical: true,
        literalAp176Present: false,
        literalCastSequencePresent: false,
        runtimeResolverStatus: 'open',
      },
    },
    eventDispatchContract: {
      clientOpcodeEntries: evidence.staticEvidence.client.dispatch,
      queueConsumptionStatus: 'open',
      runtimePlaybackStatus: 'open',
      clientAssetBindingStatus: 'open',
    },
    explicitNonClaims: [
      'No claim that casting finishes at exactly 1000 ms in a live tick stream.',
      'No claim that hitvisualend is exclusive, inclusive, a lifetime, or a close event.',
      'No claim that AP176 package correlation is a runtime resolver mapping.',
      'No claim that visual objects are non-overlapping or complete after the second stage.',
      'No claim that DoStartCastMsg/DoCasterHit/DoCastHit/DoCastEnd reach a client in any observed order.',
      'No claim of runtime 1:1, client playback, audio playback, or Web consumption.',
    ],
    residuals: RESIDUALS.map((entry) => ({
      id: entry.id,
      status: entry.status,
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
      e151: 'client PE parser and x86 instruction decoder retained as frozen helper',
      e161: 'ELF32 decoder, hashing, line counting and canonical JSON helpers retained as frozen helper',
      e164: 'combat cast/target-dispatch zero-radius baseline retained as frozen input',
      e170: 'seven firework Item/Art rows and startanimation=176 baseline retained as frozen input',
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
      'E176-R01..E176-R09 remain open; raw ticks, cast clock window, AP176 GRS census and packet-dispatch evidence do not close live phase, target resolution, queue delivery, object lifecycle, resolver mapping, audio or playback.',
  };
}

function buildManifest(evidence, files) {
  const roles = {
    'schema.json': 'canonical E176 schema, counts, assertion and open boundary',
    'contract.json':
      'frozen firework table, server cast/target, client raw-tick timeline and AP176 evidence contract',
    'evidence.json':
      'canonical input, table, GRS, ELF, PE, model and assertion evidence',
    'residuals.json': 'canonical E176-R01..E176-R09 all-open residual register',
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
      serverFunctionSpans: evidence.staticEvidence.elf.spans.length,
      serverAnchors: evidence.staticEvidence.elf.anchors.length,
      serverCalls: evidence.staticEvidence.elf.calls.length,
      clientSpans: evidence.staticEvidence.client.spans.length,
      clientDataTables: evidence.staticEvidence.client.data.length,
      clientAnchors: evidence.staticEvidence.client.anchors.length,
      targetItems: evidence.staticEvidence.tables.item.targetRows.length,
      targetArts: evidence.staticEvidence.tables.art.targetRows.length,
      grsFiles: evidence.staticEvidence.grs.totalFiles,
      ap176Packages: evidence.staticEvidence.grs.targets.length,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter((entry) => entry.status === 'open').length,
    },
    timelineSummary: {
      rawTickScaleF32: Math.fround(0.1),
      castWindowMs: [500, 1000],
      fixedCompletionClaim: false,
      visualLifecycle: 'open',
      runtimePlaybackClaimed: false,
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

function createBundle(evidence = verifyFireworkTimelineEvidence()) {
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
      if (!buffer) throw new Error(`E176 bundle missing ${name}`);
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
    throw new Error('E176 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E176 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E176 manifest self-exclusion mismatch');
  }
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E176 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`E176 bundle invalid buffer ${name}`);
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
      throw new Error(`E176 manifest pin mismatch for ${name}`);
    }
  }
  const scriptPin = filePin(fs.readFileSync(scriptPath));
  if (
    manifest.script?.bytes !== scriptPin.bytes
    || manifest.script?.lines !== scriptPin.lines
    || manifest.script?.sha256 !== scriptPin.sha256
  ) {
    throw new Error('E176 manifest script pin mismatch');
  }
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions
      !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds
      !== evidence.verification.assertionsCount
  ) {
    throw new Error('E176 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E176 residuals must all stay open');
  }
  if (
    bundle.contractDocument.scope?.conclusion
      !== 'B-partial static timeline and event-dispatch evidence; runtime playback remains open.'
    || bundle.contractDocument.clientPresentationContract
      ?.lifecycleStatus !== 'open'
    || bundle.contractDocument.eventDispatchContract
      ?.runtimePlaybackStatus !== 'open'
    || bundle.schemaDocument.timingContract?.fixedCompletionClaim !== false
    || bundle.schemaDocument.timingContract?.playbackClaimed !== false
  ) {
    throw new Error('E176 public/static boundary mismatch');
  }
  if (
    evidence.staticEvidence.tables.item.targetRows.length !== 7
    || evidence.staticEvidence.tables.art.targetRows.length !== 7
    || evidence.staticEvidence.grs.totalFiles !== 102
    || evidence.staticEvidence.grs.targets.length !== 7
    || evidence.staticEvidence.elf.spans.length !== FUNCTION_SPECS.length
    || evidence.staticEvidence.client.dispatch.length !== 4
  ) {
    throw new Error('E176 evidence census mismatch');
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
    evidenceSummary: {
      targetPairs: TARGET_PAIRS.length,
      grsFiles: evidence.staticEvidence.grs.totalFiles,
      ap176Packages: evidence.staticEvidence.grs.targets.length,
      serverFunctionSpans: evidence.staticEvidence.elf.spans.length,
      serverDirectCalls: evidence.staticEvidence.elf.calls.length,
      clientFunctionSpans: evidence.staticEvidence.client.spans.length,
      clientDispatchEntries: evidence.staticEvidence.client.dispatch.length,
    },
    timingBoundary: {
      castCompletionWindowMs: [500, 1000],
      fixedCompletionClaim: false,
      rawTickScaleF32: Math.fround(0.1),
      visualLifecycle: 'open',
      playbackClaimed: false,
    },
    residualSummary: {
      count: RESIDUALS.length,
      allOpen: true,
      ids: RESIDUALS.map((entry) => entry.id),
    },
  };
}

export function verifyFireworkTimelineOutputArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const evidence = verifyFireworkTimelineEvidence();
  const bundle = createBundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeFireworkTimelineArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const firstEvidence = verifyFireworkTimelineEvidence();
  const firstBundle = createBundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyFireworkTimelineEvidence();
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
    '  --verify       verify frozen inputs, tables, GRS/AP176, ELF/PE evidence, models, and exact five-file output',
    '  --write        double-write the exact five-file E176 set and byte-read back both passes',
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
      ? writeFireworkTimelineArtifacts({ outputDirectory })
      : verifyFireworkTimelineOutputArtifacts({ outputDirectory });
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
