#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  parseLegacyFrm,
  readLegacyTableBuffers,
} from './legacy-mysql.js';
import {
  assertAllAssertionsPassed,
  canonicalize,
  countLines,
  filePin,
  sha256,
  stableJson,
} from './verify-e161-mob-rail-path-patrol-residuals.mjs';
import {
  MODEL_RANGE_SOURCE,
  MODEL_RANGE_TABLE,
  describeAttackableDistance,
} from '../src/model-ranges.js';
import { scaleMobRange } from '../src/mob-ai-exact.js';
import {
  MOB_AI_RULES,
  MOB_AI_SOURCE,
  isLowLevelPassiveMob,
} from '../src/mob-ai.js';
import {
  GAMEPLAY_RULES,
  GAMEPLAY_RULES_SOURCE,
  getMobCombatStats,
  resolveKillRewards,
  skillExperienceProgress,
  splitExperienceReward,
} from '../src/gameplay-engine.js';
import {
  GAYAX_LEGACY_PROGRESSION_TABLES,
  getMob,
} from '../src/game-data.js';

export {
  assertAllAssertionsPassed,
  canonicalize,
  countLines,
  filePin,
  sha256,
  stableJson,
};

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

export const WORK_ITEM = 'E180';
export const ISSUE = 176;
export const ROUND_INDEX = 166;
export const ROUND_DATE = '2026-12-20';
export const FIXED_TIMESTAMP = '2026-12-20T00:00:00.000Z';
export const STATUS = 'B-partial';
export const ROUTES = Object.freeze(['RR-09', 'RR-11']);

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e180-combat-numeric-conformance-oracle';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e180-combat-numeric-conformance-oracle.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e180-combat-numeric-conformance-oracle.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-166-RR-09-RR-11-E180-实表战斗数值端到端Oracle与Web对齐审计.md';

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
  'gayax-e180-combat-numeric-conformance-oracle-schema-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e180-combat-numeric-conformance-oracle-contract-v1';
export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e180-combat-numeric-conformance-oracle-evidence-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e180-combat-numeric-conformance-oracle-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e180-combat-numeric-conformance-oracle-manifest-v1';

const INPUT_DEFINITIONS = Object.freeze([
  {
    id: 'mob_frm',
    role: 'canonical-mob-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Mob.frm',
    bytes: 14_502,
    lines: 103,
    sha256:
      '8eb8e634750c62835097e49b10701c555ce577f6a2aaabc508002536adaf0200',
  },
  {
    id: 'mob_myd',
    role: 'canonical-mob-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Mob.MYD',
    bytes: 8_656_500,
    lines: 2_463,
    sha256:
      '1a56f6968f7c5a697c75244e1a8540e6748015ff53467918017759dd9e871493',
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
    id: 'model_dat',
    role: 'canonical-client-model-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/dats/model.dat',
    bytes: 1_692,
    lines: 4,
    sha256:
      'aaee4315d9408cf1cd31d27dfbdbaabff9210340033abf2d4ebd5682b65be7eb',
  },
  {
    id: 'exp_guideline',
    role: 'canonical-exp-guideline-table',
    logicalPath: 'gayax-web/imports/gayax-server/exp_guideline.txt',
    bytes: 2_027,
    lines: 201,
    sha256:
      '431aa51f8e00a4d55168ce7709f4104b97662689d34c6d57d7c6898ee69bcd89',
  },
  {
    id: 'skill_exp',
    role: 'canonical-skill-exp-table',
    logicalPath: 'gayax-web/imports/gayax-server/skill_exp.txt',
    bytes: 14_242,
    lines: 1_001,
    sha256:
      '8e48b25e49631e4c9705d3ce2d96dff5d5824a985c8e2ef0eafdbde97f84a6ed',
  },
  {
    id: 'hp_table',
    role: 'canonical-hp-table',
    logicalPath: 'gayax-web/imports/gayax-server/hp.txt',
    bytes: 8_729,
    lines: 201,
    sha256:
      '28c7918fc0ea6144eb6c68b2136112a2915a08f24c6f7d28efe520dba8fce2df',
  },
  {
    id: 'stat_bonus_table',
    role: 'canonical-stat-bonus-table',
    logicalPath: 'gayax-web/imports/gayax-server/stat_bonus.txt',
    bytes: 31_735,
    lines: 256,
    sha256:
      '3d00b8585e1957294c7e43aa823ee2eeb86bc3a78d6cb935cb9774aadb3aac5b',
  },
  {
    id: 'skill_bonus_table',
    role: 'canonical-skill-bonus-table',
    logicalPath: 'gayax-web/imports/gayax-server/skill_bonus.txt',
    bytes: 1_565,
    lines: 34,
    sha256:
      '45cedf0f5c0631353cfa1b191bed1fa1a0ea2f6761cc866af8cc7deb71f58e42',
  },
  {
    id: 'attack_vs_miss_table',
    role: 'canonical-attack-vs-miss-table',
    logicalPath: 'gayax-web/imports/gayax-server/attack_vs_miss.txt',
    bytes: 24_925,
    lines: 201,
    sha256:
      '3a90f5e052c31e409164496b4c320a2ee4c2a2b98abcaede938abe08706767a5',
  },
  {
    id: 'attack_vs_evade_table',
    role: 'canonical-attack-vs-evade-table',
    logicalPath: 'gayax-web/imports/gayax-server/attack_vs_evade.txt',
    bytes: 27_186,
    lines: 201,
    sha256:
      '8aa1fd53975e0808834bb57dcea2b68c48d3e947b7da43b8a939f58d57cb42af',
  },
  {
    id: 'attack_vs_parry_table',
    role: 'canonical-attack-vs-parry-table',
    logicalPath: 'gayax-web/imports/gayax-server/attack_vs_parry.txt',
    bytes: 27_187,
    lines: 201,
    sha256:
      '037b35f36341a0f085cfbe97dc2d4811bc805d0e9c5dedfd5ebbc073ad932acb',
  },
  {
    id: 'attack_vs_block_table',
    role: 'canonical-attack-vs-block-table',
    logicalPath: 'gayax-web/imports/gayax-server/attack_vs_block.txt',
    bytes: 27_186,
    lines: 201,
    sha256:
      '8aa1fd53975e0808834bb57dcea2b68c48d3e947b7da43b8a939f58d57cb42af',
  },
  {
    id: 'miss_prob_table',
    role: 'canonical-miss-prob-table',
    logicalPath: 'gayax-web/imports/gayax-server/miss_prob.txt',
    bytes: 7_156,
    lines: 201,
    sha256:
      '630e406c0a83f61b3e2cfb4f03a6cfad0422193b8739670032931c73bc95dbf2',
  },
  {
    id: 'evade_prob_table',
    role: 'canonical-evade-prob-table',
    logicalPath: 'gayax-web/imports/gayax-server/evade_prob.txt',
    bytes: 5_155,
    lines: 201,
    sha256:
      'b1cf3f92eb8cf209d625f41dcc59dea3e9f5d29cd8082c682ef257e10f4fa0ac',
  },
  {
    id: 'parry_prob_table',
    role: 'canonical-parry-prob-table',
    logicalPath: 'gayax-web/imports/gayax-server/parry_prob.txt',
    bytes: 7_155,
    lines: 201,
    sha256:
      '7ee273f10777378eb9ce206ca18609d4cb8bd2ca689002013ef63b5c6a66134d',
  },
  {
    id: 'block_prob_table',
    role: 'canonical-block-prob-table',
    logicalPath: 'gayax-web/imports/gayax-server/block_prob.txt',
    bytes: 7_155,
    lines: 201,
    sha256:
      '3ae888534cbceb5ee2d2d265b88d509a043b6e69b6161b289b2b43a93c29b9df',
  },
  {
    id: 'e83_script',
    role: 'frozen-e83-verifier',
    logicalPath: 'gayax-web/scripts/verify-experience-growth-contract.mjs',
    bytes: 53_935,
    lines: 952,
    sha256:
      '06fbcfee3c7b0ce626aac94eb6bef8a7eb182200bf03ebbeb7f7c815a9ab4f77',
  },
  {
    id: 'e83_evidence',
    role: 'frozen-e83-evidence',
    logicalPath: 'gayax-web/output/reverse-e83-growth/evidence.json',
    bytes: 74_032,
    lines: 3_231,
    sha256:
      '539f4fe5749eb36b5b719c44be9184038ffca45442d87067fa77126574e27757',
  },
  {
    id: 'e83_report',
    role: 'frozen-e83-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-31-RR-W005B-E83-人物经验技能经验升级公式逆向.md',
    bytes: 23_469,
    lines: 414,
    sha256:
      '0a4e50854ebb7f108749efce18433757e2149b07558153b51647ad25fb8319ae',
  },
  {
    id: 'e84_script',
    role: 'frozen-e84-verifier',
    logicalPath: 'gayax-web/scripts/verify-combat-mob-contract.mjs',
    bytes: 99_472,
    lines: 2_814,
    sha256:
      '743c65f229b523f15db6b6c333980819dfe7a6beaa3fb4294e51b38174847b0a',
  },
  {
    id: 'e84_evidence',
    role: 'frozen-e84-evidence',
    logicalPath: 'gayax-web/output/reverse-e84-combat-mob/evidence.json',
    bytes: 93_432,
    lines: 3_436,
    sha256:
      '230bd27249db2e13f8f8618ab7e1c5b9e6540d84b5a340e7848d9bcf4d564901',
  },
  {
    id: 'e84_report',
    role: 'frozen-e84-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-32-RR-W009W011-E84-战斗公式与怪物AI精确实现逆向.md',
    bytes: 27_027,
    lines: 445,
    sha256:
      'e9137ffc7aed3358004cb4023cc8329aa783ba3e951c706eb17c26e2682ea42c',
  },
  {
    id: 'e104_script',
    role: 'frozen-e104-verifier',
    logicalPath: 'gayax-web/scripts/verify-mob-ranges-navigation-contract.mjs',
    bytes: 86_256,
    lines: 1_783,
    sha256:
      '4f4d7e28f44fd3d1b5abb2c83cf1a019f4fff5a47408063ee2bf4946b3692f1f',
  },
  {
    id: 'e104_contract',
    role: 'frozen-e104-contract',
    logicalPath:
      'gayax-web/output/reverse-e104-mob-ranges-navigation/contract.json',
    bytes: 11_382,
    lines: 284,
    sha256:
      'c916d221456d1946e7f3719e1f088e70bc9a1764ca6ee7f62f515cacac3cdae0',
  },
  {
    id: 'e104_evidence',
    role: 'frozen-e104-evidence',
    logicalPath:
      'gayax-web/output/reverse-e104-mob-ranges-navigation/evidence.json',
    bytes: 172_523,
    lines: 7_055,
    sha256:
      '4029bb3fdff0fbcfaf2d511fc2ad12352fb982fddffe3dbeb44b2bb6d4a114ee',
  },
  {
    id: 'e104_report',
    role: 'frozen-e104-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-54-RR-11-U07-U05-E104-怪物索敌攻击范围寻路与水域合同逆向.md',
    bytes: 25_630,
    lines: 295,
    sha256:
      'cb335e5b9b06f55766f66a672c7c0cea16a5fe131c16cfe90d857c375b03e870',
  },
  {
    id: 'e109_contract',
    role: 'frozen-e109-contract',
    logicalPath:
      'gayax-web/output/reverse-e109-state-refresh-handlers/contract.json',
    bytes: 32_652,
    lines: 1_121,
    sha256:
      '07669f6e37aea85d8d5b526344cb5f783a54a3f7a0ad3b686397845dfc1f36e2',
  },
  {
    id: 'e109_evidence',
    role: 'frozen-e109-evidence',
    logicalPath:
      'gayax-web/output/reverse-e109-state-refresh-handlers/evidence.json',
    bytes: 290_770,
    lines: 9_967,
    sha256:
      'fd4274fb32b90fe483a5631093ec0b4ea3bcdd0040c0f0f8b70b31ce7b52b63f',
  },
  {
    id: 'e109_report',
    role: 'frozen-e109-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-57-RR-16-U04-U02-U05-E109-状态刷新与拾取handler静态合同逆向.md',
    bytes: 32_379,
    lines: 465,
    sha256:
      '9a460794d294c93f90a11dc4785b2b2cb6a00fdcfc7c7865588f461907d124f2',
  },
  {
    id: 'e120_script',
    role: 'frozen-e120-verifier',
    logicalPath: 'gayax-web/scripts/verify-e120-weapon-skill-damage-static.mjs',
    bytes: 172_940,
    lines: 4_700,
    sha256:
      '56352b89c6a44eeca763d47d16610538bdf98a7e0474d0ce8b1379bcbdd83615',
  },
  {
    id: 'e120_contract',
    role: 'frozen-e120-contract',
    logicalPath:
      'gayax-web/output/reverse-e120-weapon-skill-damage-static/contract.json',
    bytes: 72_281,
    lines: 2_403,
    sha256:
      '0ddcdd593e7c21862411a829853fc8a9f223a3fdc47b76de690a2a6a6bfae695',
  },
  {
    id: 'e120_evidence',
    role: 'frozen-e120-evidence',
    logicalPath:
      'gayax-web/output/reverse-e120-weapon-skill-damage-static/evidence.json',
    bytes: 275_887,
    lines: 9_427,
    sha256:
      'c4fa5a56c0f663b31a59af6e2d73087b3966da4af814f63783881e2f8425f8bb',
  },
  {
    id: 'e120_report',
    role: 'frozen-e120-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-72-RR-09-RR-11-E120-武器伤害造数武器技能与非零craft双持编排静态闭环.md',
    bytes: 18_202,
    lines: 206,
    sha256:
      '249b5096e335660b6ff8c86991a1a039c37f78aed15d5ea8a42ee36c8e2c6dde',
  },
  {
    id: 'e128_script',
    role: 'frozen-e128-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e128-damage-hp-death-resource-static.mjs',
    bytes: 213_994,
    lines: 6_269,
    sha256:
      'e43adf7b8116c0826d9b4363a167021759a9f3bd8b8da97983c4c3b270d5e4f7',
  },
  {
    id: 'e128_contract',
    role: 'frozen-e128-contract',
    logicalPath:
      'gayax-web/output/reverse-e128-damage-hp-death-resource-static/contract.json',
    bytes: 130_463,
    lines: 4_233,
    sha256:
      '9ccad14f84c27012c8b74fc6cc0798d55d6df4b4c72127175bcb553d8c422cb5',
  },
  {
    id: 'e128_evidence',
    role: 'frozen-e128-evidence',
    logicalPath:
      'gayax-web/output/reverse-e128-damage-hp-death-resource-static/evidence.json',
    bytes: 338_828,
    lines: 10_518,
    sha256:
      'a45064c870c9f2d693d45b5e5b9445c69fab2857198b49b2ea34b53cf92ae58e',
  },
  {
    id: 'e128_report',
    role: 'frozen-e128-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-82-RR-11-E128-伤害回写HP死亡尸体重生与技能资源扣除静态闭环.md',
    bytes: 28_404,
    lines: 248,
    sha256:
      '70f6fe76cd58556682721c6598346d824c355c7e95c8b9f58979f76d7b42e1d6',
  },
  {
    id: 'e153_script',
    role: 'frozen-e153-verifier',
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
    id: 'e154_script',
    role: 'frozen-e154-verifier',
    logicalPath: 'gayax-web/scripts/verify-e154-mob-ai-state-machine.mjs',
    bytes: 146_761,
    lines: 3_649,
    sha256:
      'dd865c3da344f65d666f4986b7dfc34b8269b79a6c1b153e61b7c33a097c9641',
  },
  {
    id: 'e154_contract',
    role: 'frozen-e154-contract',
    logicalPath:
      'gayax-web/output/reverse-e154-mob-ai-state-machine/contract.json',
    bytes: 18_684,
    lines: 321,
    sha256:
      'ee91e46061103731803ee9aff28657fa7fce81f6508cf00a50c0b15fc6245130',
  },
  {
    id: 'e154_evidence',
    role: 'frozen-e154-evidence',
    logicalPath:
      'gayax-web/output/reverse-e154-mob-ai-state-machine/evidence.json',
    bytes: 337_764,
    lines: 10_494,
    sha256:
      '4c3b9e2b151b580fed9f3cb5c11162b4a49a55a166b00abbedf1605201bdc5ac',
  },
  {
    id: 'e154_report',
    role: 'frozen-e154-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-127-RR-11-E154-怪物索敌仇恨LinkMob逃跑与施法模式状态机残余静态闭环.md',
    bytes: 22_604,
    lines: 230,
    sha256:
      'bffd2e72c0781c4e48e73f54f1e05ebe054610053d0a3a7fad7085c1cd091daf',
  },
  {
    id: 'e164_script',
    role: 'frozen-e164-verifier',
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
    id: 'web_model_ranges',
    role: 'audited-web-model-ranges',
    logicalPath: 'gayax-web/src/model-ranges.js',
    bytes: 9_152,
    lines: 297,
    sha256:
      '79d5537167f38a67750e0e1b5376c32aa45176063d9360065d2947eee3705e71',
  },
  {
    id: 'web_mob_ai',
    role: 'audited-web-mob-ai',
    logicalPath: 'gayax-web/src/mob-ai.js',
    bytes: 21_264,
    lines: 722,
    sha256:
      '81732b540759440090e77d09c859ca21a6d261003dae0b44423c5dc735585ae9',
  },
  {
    id: 'web_mob_ai_exact',
    role: 'audited-web-mob-ai-exact',
    logicalPath: 'gayax-web/src/mob-ai-exact.js',
    bytes: 31_649,
    lines: 1_043,
    sha256:
      '0ea562b61f39a7686192d02c0b0b0fa19bd7ea5c0f19a4bda28ccb9dab8bfcf6',
  },
  {
    id: 'web_mob_runtime',
    role: 'audited-web-mob-runtime',
    logicalPath: 'gayax-web/src/mob-runtime.js',
    bytes: 62_453,
    lines: 2_060,
    sha256:
      '92959c76ec01e4baab7d7fa71a2bcf0f3f54f0fa3491226e79b73446b66b9f49',
  },
  {
    id: 'web_gameplay_engine',
    role: 'audited-web-gameplay-engine',
    logicalPath: 'gayax-web/src/gameplay-engine.js',
    bytes: 190_518,
    lines: 6_288,
    sha256:
      '97b4072240720e0e51c07cf1ca421a7b5bf40996c6210bf98968389df74fecc1',
  },
  {
    id: 'web_game_data',
    role: 'audited-web-game-data',
    logicalPath: 'gayax-web/src/game-data.js',
    bytes: 8_304,
    lines: 245,
    sha256:
      '0cfddc1eb390684d70ea68fca0e86fbe159738067743c47b58a70c659f650101',
  },
  {
    id: 'web_model_range_data',
    role: 'audited-web-model-range-data',
    logicalPath: 'gayax-web/src/model-range-data.js',
    bytes: 2_647,
    lines: 44,
    sha256:
      'f310521c7695a513dd5109d3aed20022ebbc83899f722a0265d874e479316fdd',
  },
  {
    id: 'web_content',
    role: 'audited-web-imported-content',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    bytes: 31_018_491,
    lines: 1,
    sha256:
      'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
]);

export const INPUT_SPECS = Object.freeze(
  INPUT_DEFINITIONS.map((spec) =>
    Object.freeze({
      ...spec,
      absolutePath: path.resolve(repoRoot, ...spec.logicalPath.split('/')),
    })),
);

export const E180_ERROR_CODES = Object.freeze({
  INPUT_DRIFT: 'E180_INPUT_DRIFT',
  TABLE_DRIFT: 'E180_TABLE_DRIFT',
});

export class E180ContractError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'E180ContractError';
    this.code = code;
  }
}

export const SELECTED_MOB_IDS = Object.freeze([10567, 10288, 10387]);
export const SELECTED_ITEM_IDS = Object.freeze([10799, 10741, 11130]);
export const SELECTED_MODEL_IDS = Object.freeze([1005, 1036, 1038, 1099]);
export const SELECTED_STAT_VALUES = Object.freeze([100, 110, 120]);

export const SAMPLE_SPECS = Object.freeze([
  Object.freeze({
    mobId: 10567,
    selectedLevel: 1,
    physicalIndex: 1941,
    recordOffset: 3_862_590,
    weaponSlot: 1,
    weaponItemId: 10799,
    selectionRationale:
      'Lv<20 case: unique level 1, type=etc, HP=100, valid model 1005 and Height=35; HP 100 is bracketed by original damage 94..105, yielding both nonlethal and lethal boundaries.',
  }),
  Object.freeze({
    mobId: 10288,
    selectedLevel: 20,
    physicalIndex: 2220,
    recordOffset: 4_417_800,
    weaponSlot: 7,
    weaponItemId: 10741,
    selectionRationale:
      'Lv=20 case: humanoid satyr with legal row range 20..24; deterministic oracle selects min level 20 to pin the exact Lv20 boundary, model 1036 and drop-slot-7 weapon row 10741.',
  }),
  Object.freeze({
    mobId: 10387,
    selectedLevel: 50,
    physicalIndex: 2121,
    recordOffset: 4_220_790,
    weaponSlot: 7,
    weaponItemId: 11130,
    selectionRationale:
      'Lv>20 case: undead ghost knight with legal row range 50..54; deterministic oracle selects min level 50, model 1038, Height=240 and drop-slot-7 weapon row 11130.',
  }),
]);

export const SAMPLE_ITEM_SPECS = Object.freeze({
  10799: Object.freeze({
    physicalIndex: 1045,
    recordOffset: 921_690,
    selectionRationale:
      'Selected from Mob 10567 drop slot 1; zero weapon term at level 1 guards f32 truncation and preserves 94..105.',
  }),
  10741: Object.freeze({
    physicalIndex: 1103,
    recordOffset: 972_846,
    selectionRationale:
      'Selected from Mob 10288 drop slot 7; weapon term 6..8 binds nonzero actual-row damage.',
  }),
  11130: Object.freeze({
    physicalIndex: 2669,
    recordOffset: 2_354_058,
    selectionRationale:
      'Selected from Mob 10387 drop slot 7; weapon term 22..27 binds f32 truncation under larger level and damage.',
  }),
});

export const MODEL_ROW_SPECS = Object.freeze({
  1005: Object.freeze({
    index: 28,
    offset: 344,
    rationale: 'Mob 10567 model row; raw attack/struck 180/140.',
  }),
  1036: Object.freeze({
    index: 59,
    offset: 716,
    rationale: 'Mob 10288 model row; raw attack/struck 180/80.',
  }),
  1038: Object.freeze({
    index: 61,
    offset: 740,
    rationale: 'Mob 10387 model row; raw attack/struck 180/80.',
  }),
  1099: Object.freeze({
    index: 116,
    offset: 1_400,
    rationale:
      'Non-sample high-range guard row; raw attack/struck 2600/2200 proves truncation at /20.',
  }),
});

export const MODEL_CONSTANTS = Object.freeze({
  f32: Object.freeze({
    zero: Math.fround(0),
    half: Math.fround(0.5),
    one: Math.fround(1),
    percent01: Math.fround(0.01),
    percent02: Math.fround(0.02),
    oneAndHalf: Math.fround(1.5),
    hundred: Math.fround(100),
    highSingleCap: Math.fround(1.2),
    halfSingleExcess: Math.fround(0.5),
    singleCutoff: Math.fround(1.4),
    penalty: Math.fround(0.9),
  }),
  attackableDistanceMinimum: 5.5242719650268555,
  attackableDistanceTargetMinimum: 3,
  attackableDistanceEmptyFallback: 15,
  modelRangeDivisor: 20,
  modelRangeMissingFallback: 7,
  activeWeaponRangeFactor: 20,
  expCurveSlope: 0.06,
  expCurveWeight: 5,
  expCurveScale: 0.01,
  defaultExpMultiply: 100,
  defaultSkillPortion: 40,
  lowLevelExpBonusCap: 10,
  lowLevelExpBonusMultiplier: 2,
  maxPlayerLevel: 100,
  maxSkillLevel: 1000,
});

export const DELTA_MATRIX = Object.freeze([
  Object.freeze({
    prior: 'E83',
    alreadyClosed: [
      'exp_guideline and skill_exp table loader geometry',
      'npc_give_experience and player_proper_experience formulas',
      'single-kill correction, low-level x2, rate and bonus truncations',
      'calc_req_skillexp, skill level-up loop, portion split and totalSkillLevel 1000 clear',
    ],
    e180Increment:
      'Bind actual Mob and EXP rows to end-to-end reward vectors, audit Web resolveKillRewards/splitExperienceReward/skillDef parity.',
    rederived: false,
  }),
  Object.freeze({
    prior: 'E84',
    alreadyClosed: [
      'PC mainhand combat math',
      'random stream and attack table boundaries',
      'hit/miss/evade/parry/block ordering',
    ],
    e180Increment:
      'No PC formula rederivation; isolate actual NPC row arithmetic and expose temporary Web NPC scaling.',
    rederived: false,
  }),
  Object.freeze({
    prior: 'E104',
    alreadyClosed: [
      'raw aggro/chase radii and MET scaling',
      'visible and chase inclusive <= squared-distance boundaries',
      'attackable distance model/weapon/target/floor formula',
      'absence of a canonical Lv<20 passive gate',
    ],
    e180Increment:
      'Bind selected actual Mob/model rows, compare exact f32 vs Web double, and census all 4,350 actual scaling rows.',
    rederived: false,
  }),
  Object.freeze({
    prior: 'E109',
    alreadyClosed: [
      'get_active_weapon_attack_range = u16(Item+0x42) * 20.0',
      'active weapon range lookup ownership',
    ],
    e180Increment:
      'Keep slot/group runtime ambiguity open and document the 100*20=2000 sensitivity instead of folding it into base vectors.',
    rederived: false,
  }),
  Object.freeze({
    prior: 'E120',
    alreadyClosed: [
      'PC weapon skill and craft damage',
      'get_npc_damage weapon/base terms and f32 constants',
      'origin/player/NPC/spawn delay formulas',
    ],
    e180Increment:
      'Apply get_npc_damage to actual Mob stats and actual Item weapon rows; audit Web 0.08/round/ignored-item divergence.',
    rederived: false,
  }),
  Object.freeze({
    prior: 'E128',
    alreadyClosed: [
      'damage writeback ordering',
      'HP clamp to zero, lethal return value and corpse/death path',
      'skill resource deductions',
    ],
    e180Increment:
      'Instantiate Mob 10567 HP=100 against actual damage 94/100/105 to pin nonlethal, exact-zero and overkill boundaries.',
    rederived: false,
  }),
  Object.freeze({
    prior: 'E153',
    alreadyClosed: [
      'skill effect dispatch tables',
      'damage/healing numeric paths',
      'MP/SP resource deduction',
    ],
    e180Increment:
      'No effect-table rederivation; use the frozen chain only as an exclusion baseline for E180 growth/split scope.',
    rederived: false,
  }),
  Object.freeze({
    prior: 'E154',
    alreadyClosed: [
      'mob heartbeat, hate, linkmob, flee and casting state machine',
      'aggro selection orchestration around E104 range gates',
    ],
    e180Increment:
      'Bind actual Mob aggro/chase rows and audit Web low-level passive and f32 scaling discrepancies; state machine stays excluded.',
    rederived: false,
  }),
  Object.freeze({
    prior: 'E164',
    alreadyClosed: [
      'full cast/damage/hitpoint chain',
      'skill experience direct/split/overflow behavior',
      '53-total/50-portion f32 under-rounding proof',
    ],
    e180Increment:
      'Use actual combat/growth rows and reproduce the 53/50 split regression against current Web.',
    rederived: false,
  }),
]);

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E180-R01',
    status: 'open',
    grade: 'A',
    area: 'runtime-x87',
    question:
      'Do live x87 80-bit intermediates and CPU control word behavior match the explicit f32 constants on all boundary inputs?',
    boundary:
      'Static-only table oracle models exact binary f32 constants and documented truncations; no live x87 trace was captured.',
    nextStep:
      'Capture original runtime register/control-word samples on selected tables before claiming dynamic bit-exact equivalence.',
  }),
  Object.freeze({
    id: 'E180-R02',
    status: 'open',
    grade: 'A',
    area: 'active-weapon-binding',
    question:
      'Which actual Mob drop/equipment slot is selected into the active NPC damage slot at runtime?',
    boundary:
      'All selected Mob rows have active_weapon=0; actual Item rows are used only as explicit arithmetic sensitivity candidates.',
    nextStep:
      'Trace NPC spawn equipment materialization and active group selection for slots 1..16 in runtime evidence.',
  }),
  Object.freeze({
    id: 'E180-R03',
    status: 'open',
    grade: 'A',
    area: 'active-weapon-range',
    question:
      'How is Item.attack_range*20 propagated into get_attackable_distance for each active-weapon mode and group?',
    boundary:
      'E109 fixes the getter; E180 excludes the 2000-unit value from base vectors and records sensitivity only.',
    nextStep:
      'Bind active weapon mode/group to the E104 weaponRange input with runtime fixtures.',
  }),
  Object.freeze({
    id: 'E180-R04',
    status: 'open',
    grade: 'B',
    area: 'delay-scheduling',
    question:
      'What runtime pulse/centisecond conversion consumes raw NPC delay bytes and Item attack_delay?',
    boundary:
      'Original get_npc_delay return is statically closed; Web clamp(round(delay*20),1000,4000) is temporary and unverified.',
    nextStep:
      'Trace attack scheduler timestamps and server ticks for selected Mob 10567/10288/10387.',
  }),
  Object.freeze({
    id: 'E180-R05',
    status: 'open',
    grade: 'B',
    area: 'armor-defense',
    question:
      'Which defense skill/equipment/instance fields produce NPC base AC at runtime?',
    boundary:
      'Raw Mob AC 100/90/120 is pinned; Web 0.05 scaling is explicitly temporary and E180 does not rederive armor.',
    nextStep:
      'Apply E84/E128 armor contract to actual instance fixtures with defense-skill state.',
  }),
  Object.freeze({
    id: 'E180-R06',
    status: 'open',
    grade: 'B',
    area: 'level-selection-rng',
    question:
      'How does runtime choose a level inside Mob level_min..level_max for multi-level rows?',
    boundary:
      'Mob 10288 selects level_min=20 and Mob 10387 selects level_min=50 as deterministic table vectors; runtime RNG is not observed.',
    nextStep:
      'Trace spawn level roll bounds/inclusivity for rows 10288 and 10387.',
  }),
  Object.freeze({
    id: 'E180-R07',
    status: 'open',
    grade: 'B',
    area: 'craft-instance',
    question:
      'Do nonzero craft grade/feature rows alter the selected weapon base damage before get_npc_damage?',
    boundary:
      'Weapon vectors assume Item weapon_damage_min/max with zero craft adjustment; no craft instance record was sampled.',
    nextStep:
      'Add actual crafted NPC weapon slot-record fixtures and replay calc_weapon_damage_max/min.',
  }),
  Object.freeze({
    id: 'E180-R08',
    status: 'open',
    grade: 'B',
    area: 'exp-runtime-modifiers',
    question:
      'How do live zone/camp/party/war/penalty modifiers combine with the selected solo single-kill vectors?',
    boundary:
      'Vectors use default exp rate 100, solo kill, camp/zone bonus 0 and no penalty; E180 audits only those concrete table rows.',
    nextStep:
      'Bind zone/camp state and party/war runtime records to the E83 formulas in a separate replay.',
  }),
  Object.freeze({
    id: 'E180-R09',
    status: 'open',
    grade: 'A',
    area: 'skill-state-mapping',
    question:
      'How do internal totalSkillLevel=0 and per-level skillExp fields map to Web mastery display and 32-bit storage?',
    boundary:
      'Raw rows 701..1000 load to uint32 zero while Web preserves 4294967296; internal-to-display mapping remains open.',
    nextStep:
      'Trace client/server skill-state read-write and UI label mapping after the Web table is corrected.',
  }),
  Object.freeze({
    id: 'E180-R10',
    status: 'open',
    grade: 'A',
    area: 'runtime-replay',
    question:
      'Do live damage rolls, HP/death notifications, drop selection and EXP packets reproduce these static oracle vectors?',
    boundary:
      'No service, database, network capture or client replay was run; RNG streams and packet ordering remain open.',
    nextStep:
      'Run controlled account/server/client replay on the three selected Mob rows and compare emitted HP/EXP/skill packets.',
  }),
]);

export const READONLY_BOUNDARY = Object.freeze({
  liveRuntimeObserved: false,
  runtimeClaimed: false,
  staticOnly: true,
  productCodeModified: false,
  canonicalResourcesModified: false,
  databaseModified: false,
  sharedIndexModified: false,
  versionModified: false,
  gitOrGitHubModified: false,
  networkOrSshUsed: false,
});

function requireInteger(value, label) {
  if (!Number.isInteger(value)) {
    throw new TypeError(`${label} must be an integer`);
  }
  return value;
}

function requireFinite(value, label) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new TypeError(`${label} must be finite`);
  }
  return numeric;
}

function requireNonNegativeInteger(value, label) {
  requireInteger(value, label);
  if (value < 0) throw new RangeError(`${label} must be non-negative`);
  return value;
}

function jsonValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function assertSame(left, right, label) {
  if (!isDeepStrictEqual(left, right)) {
    throw new Error(`${label} mismatch`);
  }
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

export function modelNpcDamage({
  level,
  handDamageMin,
  handDamageMax,
  dexterity,
  strength,
  weaponDamageMin = 0,
  weaponDamageMax = 0,
  statBonusRows,
}) {
  requireInteger(level, 'level');
  requireNonNegativeInteger(handDamageMin, 'handDamageMin');
  requireNonNegativeInteger(handDamageMax, 'handDamageMax');
  requireNonNegativeInteger(weaponDamageMin, 'weaponDamageMin');
  requireNonNegativeInteger(weaponDamageMax, 'weaponDamageMax');
  requireInteger(dexterity, 'dexterity');
  requireInteger(strength, 'strength');
  const byStat = statBonusRows instanceof Map
    ? statBonusRows
    : new Map(
        (Array.isArray(statBonusRows) ? statBonusRows : [])
          .map((row) => [row.stat, row]),
      );
  const dexRow = byStat.get(dexterity);
  const strRow = byStat.get(strength);
  if (!dexRow || !strRow) {
    throw new RangeError('statBonusRows must contain selected STR and DEX rows');
  }
  const dexRangeMinDamage = requireNonNegativeInteger(
    dexRow.dex_range_min_dam,
    'dex_range_min_dam',
  );
  const strRangeMaxDamage = requireNonNegativeInteger(
    strRow.str_range_max_dam,
    'str_range_max_dam',
  );
  const weaponTermMin = Math.trunc(
    MODEL_CONSTANTS.f32.percent02 * weaponDamageMin * level,
  );
  const weaponTermMax = Math.trunc(
    MODEL_CONSTANTS.f32.percent02 * weaponDamageMax * level,
  );
  const baseTermMin = Math.trunc(
    MODEL_CONSTANTS.f32.percent01 * handDamageMin * dexRangeMinDamage,
  );
  const baseTermMax = Math.trunc(
    MODEL_CONSTANTS.f32.percent01 * handDamageMax * strRangeMaxDamage,
  );
  return {
    level,
    weaponDamage: { min: weaponDamageMin, max: weaponDamageMax },
    handDamage: { min: handDamageMin, max: handDamageMax },
    stats: { STR: strength, DEX: dexterity },
    statBonus: {
      strRangeMaxDamage,
      dexRangeMinDamage,
    },
    weaponTerm: { min: weaponTermMin, max: weaponTermMax },
    baseTerm: { min: baseTermMin, max: baseTermMax },
    total: {
      min: weaponTermMin + baseTermMin,
      max: weaponTermMax + baseTermMax,
    },
  };
}

function modelRangeLookup(modelRows, model) {
  const rows = modelRows instanceof Map
    ? modelRows
    : new Map(
        (Array.isArray(modelRows) ? modelRows : [])
          .map((row) => [row.model, row]),
      );
  const row = rows.get(Number(model));
  if (!row) {
    return {
      found: false,
      attackRange: MODEL_CONSTANTS.modelRangeMissingFallback,
      struckRange: MODEL_CONSTANTS.modelRangeMissingFallback,
    };
  }
  return {
    found: true,
    attackRange: row.attackRange,
    struckRange: row.struckRange,
  };
}

export function modelAttackableDistance({
  attacker,
  target,
  modelRows,
  activeWeaponRange = 0,
}) {
  requireFinite(attacker?.height, 'attacker.height');
  requireFinite(target?.height, 'target.height');
  requireFinite(activeWeaponRange, 'activeWeaponRange');
  const attackerModelRange = modelRangeLookup(modelRows, attacker.model);
  const targetModelRange = modelRangeLookup(modelRows, target.model);
  const attackerPart = Math.fround(
    Math.fround(activeWeaponRange + attackerModelRange.attackRange)
      * attacker.height
      / 100,
  );
  const targetRawPart = Math.fround(
    target.height * targetModelRange.struckRange / 100,
  );
  const targetPart = Math.fround(Math.max(
    MODEL_CONSTANTS.attackableDistanceTargetMinimum,
    targetRawPart,
  ));
  const rawTotal = Math.fround(attackerPart + targetPart);
  const value = Math.max(
    MODEL_CONSTANTS.attackableDistanceMinimum,
    rawTotal,
  );
  return {
    value,
    attacker: {
      model: Number(attacker.model),
      height: attacker.height,
      modelAttackRange: attackerModelRange.attackRange,
      modelFound: attackerModelRange.found,
    },
    target: {
      model: Number(target.model),
      height: target.height,
      modelStruckRange: targetModelRange.struckRange,
      modelFound: targetModelRange.found,
    },
    activeWeaponRange,
    attackerPart,
    targetRawPart,
    targetPart,
    rawTotal,
    minimumApplied:
      rawTotal < MODEL_CONSTANTS.attackableDistanceMinimum,
  };
}

export function modelScaleMobRange({ rawRange, met }) {
  requireNonNegativeInteger(rawRange, 'rawRange');
  requireFinite(met, 'met');
  const scaledPercent = Math.fround(100 + 1.5 * met);
  const value = Math.fround(scaledPercent * rawRange / 100);
  return {
    rawRange,
    met,
    scaledPercent,
    value,
  };
}

export function modelRangeBoundary({ distanceSquared, scaledRange }) {
  requireFinite(distanceSquared, 'distanceSquared');
  requireFinite(scaledRange, 'scaledRange');
  const rangeSquared = scaledRange * scaledRange;
  return {
    inclusive: true,
    distanceSquared,
    scaledRange,
    rangeSquared,
    inside: distanceSquared <= rangeSquared,
  };
}

function npcGiveExperience(level, expMod) {
  const base =
    MODEL_CONSTANTS.expCurveSlope * (level - 1) + 1;
  return Math.max(
    0,
    Math.trunc(
      Math.pow(base, 6)
        * MODEL_CONSTANTS.expCurveWeight
        * expMod
        * MODEL_CONSTANTS.expCurveScale,
    ),
  );
}

function playerProperExperience(level) {
  const base =
    MODEL_CONSTANTS.expCurveSlope * (level - 1) + 1;
  return Math.max(
    0,
    Math.trunc(
      Math.pow(base, 6) * MODEL_CONSTANTS.expCurveWeight,
    ),
  );
}

export function modelKillXpSplit({
  totalExp,
  skillPortion = MODEL_CONSTANTS.defaultSkillPortion,
}) {
  requireNonNegativeInteger(totalExp, 'totalExp');
  requireInteger(skillPortion, 'skillPortion');
  if (skillPortion < 0 || skillPortion > 0xff) {
    throw new RangeError('skillPortion must fit uint8');
  }
  const product32 = Math.imul(skillPortion, totalExp);
  const skillDeduct = Math.trunc(
    product32 * MODEL_CONSTANTS.f32.percent01
      + MODEL_CONSTANTS.f32.half,
  );
  const characterDelta = totalExp - skillDeduct;
  return {
    totalExp,
    skillPortion,
    product32,
    skillDeduct,
    characterDelta: totalExp - skillDeduct,
    xp: characterDelta,
    levelXp: characterDelta,
    skillXp: skillDeduct,
  };
}

export function modelApplySkillExperience(
  state,
  amount,
  requirementForLevel,
) {
  requireInteger(state.totalSkillLevel, 'state.totalSkillLevel');
  requireInteger(state.availableSkillPoints, 'state.availableSkillPoints');
  requireInteger(state.skillExp, 'state.skillExp');
  requireInteger(state.reqSkillExp, 'state.reqSkillExp');
  requireInteger(amount, 'amount');
  const req = (level) => requireNonNegativeInteger(
    requirementForLevel(level),
    `requirement(${level})`,
  );
  if (state.totalSkillLevel > 999) {
    return { ...state, skillExp: 0, reqSkillExp: 0 };
  }
  if (state.skillExp + amount < state.reqSkillExp) {
    return { ...state, skillExp: state.skillExp + amount };
  }
  let remaining = amount;
  let currentSkillExp = state.skillExp;
  let totalSkillLevel = state.totalSkillLevel;
  let availableSkillPoints = state.availableSkillPoints;
  let reqSkillExp = state.reqSkillExp;
  let exp = 0;
  while (totalSkillLevel <= 999) {
    const needed = reqSkillExp - currentSkillExp;
    remaining -= needed;
    totalSkillLevel += 1;
    availableSkillPoints += 1;
    currentSkillExp = 0;
    exp = 0;
    reqSkillExp = req(totalSkillLevel);
    if (remaining < reqSkillExp) {
      exp = remaining;
      remaining = 0;
      break;
    }
  }
  if (totalSkillLevel > 999) {
    return {
      ...state,
      totalSkillLevel: 1000,
      availableSkillPoints,
      skillExp: 0,
      reqSkillExp: 0,
      overflowDiscarded: remaining + exp,
    };
  }
  return {
    ...state,
    totalSkillLevel,
    availableSkillPoints,
    skillExp: exp,
    reqSkillExp,
    overflowDiscarded: 0,
  };
}

export function modelKillExperience({
  mobLevel,
  expMod,
  killerLevel,
  expRate = 100,
  penalty = false,
  npcBonusPercent = 0,
  zoneBonusPercent = 0,
  skillPortion = MODEL_CONSTANTS.defaultSkillPortion,
}) {
  requireInteger(mobLevel, 'mobLevel');
  requireNonNegativeInteger(expMod, 'expMod');
  requireInteger(killerLevel, 'killerLevel');
  requireNonNegativeInteger(expRate, 'expRate');
  requireNonNegativeInteger(npcBonusPercent, 'npcBonusPercent');
  requireNonNegativeInteger(zoneBonusPercent, 'zoneBonusPercent');
  const rawXp = npcGiveExperience(mobLevel, expMod);
  const properXp = playerProperExperience(killerLevel);
  let correctedXp = rawXp;
  let correction = 'none';
  if (rawXp > properXp) {
    const highXp = Math.trunc(
      MODEL_CONSTANTS.f32.highSingleCap * properXp,
    );
    const midXp = properXp + Math.trunc(
      MODEL_CONSTANTS.f32.halfSingleExcess * (rawXp - properXp),
    );
    const cutoffXp = Math.trunc(
      MODEL_CONSTANTS.f32.singleCutoff * properXp,
    );
    if (rawXp >= cutoffXp) {
      correctedXp = highXp;
      correction = 'capped-1.2x-proper';
    } else {
      correctedXp = midXp;
      correction = 'half-excess-over-proper';
    }
  } else if (rawXp < properXp) {
    correction = 'raw-below-proper';
  }
  const penaltyBase = penalty
    ? Math.trunc(MODEL_CONSTANTS.f32.penalty * correctedXp)
    : correctedXp;
  const rateBase = Math.trunc(
    penaltyBase
      * expRate
      * MODEL_CONSTANTS.f32.percent01,
  );
  const baseXp = killerLevel <= MODEL_CONSTANTS.lowLevelExpBonusCap
    ? rateBase * MODEL_CONSTANTS.lowLevelExpBonusMultiplier
    : rateBase;
  const npcBonusXp = npcBonusPercent > 0
    ? Math.trunc(
        npcBonusPercent
          * baseXp
          * MODEL_CONSTANTS.f32.percent01,
      )
    : 0;
  const zoneBonusXp = zoneBonusPercent > 0
    ? Math.trunc(
        zoneBonusPercent
          * baseXp
          * MODEL_CONSTANTS.f32.percent01,
      )
    : 0;
  const totalXp = baseXp + npcBonusXp + zoneBonusXp;
  const split = modelKillXpSplit({
    totalExp: totalXp,
    skillPortion,
  });
  return {
    mobLevel,
    expMod,
    killerLevel,
    expRate,
    penalty,
    rawXp,
    properXp,
    correctedXp,
    correction,
    penaltyBase,
    rateBase,
    lowLevelBonusApplied:
      killerLevel <= MODEL_CONSTANTS.lowLevelExpBonusCap,
    baseXp,
    npcBonusXp,
    zoneBonusXp,
    totalXp,
    xp: split.xp,
    levelXp: split.levelXp,
    skillXp: split.skillXp,
    product32: split.product32,
  };
}

export function modelSkillRequirement({ totalSkillLevel, loadedRequirements }) {
  requireInteger(totalSkillLevel, 'totalSkillLevel');
  if (!Array.isArray(loadedRequirements) || loadedRequirements.length !== 1000) {
    throw new RangeError('loadedRequirements must contain 1000 rows');
  }
  const rowNumber = Math.min(
    MODEL_CONSTANTS.maxSkillLevel,
    Math.max(1, totalSkillLevel + 1),
  );
  return {
    totalSkillLevel,
    rowNumber,
    requirement: loadedRequirements[rowNumber - 1],
  };
}

export function modelHpDamageBoundary({
  hp,
  damage,
  rawKind = 4,
  mode = 0,
}) {
  requireNonNegativeInteger(hp, 'hp');
  requireNonNegativeInteger(damage, 'damage');
  requireInteger(rawKind, 'rawKind');
  requireInteger(mode, 'mode');
  const delta = -damage;
  const rawAfter = hp + delta;
  const hpAfter = rawAfter < 1 ? 0 : rawAfter;
  const clamped = hpAfter === 0 && rawAfter < 0;
  const baseKind = rawKind & 0xfffe;
  return {
    hpBefore: hp,
    damageRequested: damage,
    delta,
    hpAfter,
    damageApplied: hp - hpAfter,
    overkill: Math.max(0, hpAfter - rawAfter),
    lethal: hpAfter === 0,
    returnValue: hpAfter === 0 ? 1 : 0,
    injuryBreak: delta < 0 && hpAfter > 0,
    wimpyPath:
      hpAfter !== 0 && (baseKind === 4 || baseKind === 0x18),
    closeCraft: delta < 0 && mode === 5,
    closeGathering: delta < 0 && mode === 6,
    rawAfter,
    clampedToZero: rawAfter < 0,
  };
}

export function modelActiveWeaponRangeSensitivity(attackRange) {
  requireNonNegativeInteger(attackRange, 'attackRange');
  return {
    itemAttackRange: attackRange,
    declaredFactor: MODEL_CONSTANTS.activeWeaponRangeFactor,
    activeWeaponRange: attackRange * MODEL_CONSTANTS.activeWeaponRangeFactor,
    semantics: 'open-active-weapon-group-and-mode',
  };
}

function readInput(spec) {
  if (!fs.existsSync(spec.absolutePath)) {
    return { exists: false, absolute: spec.absolutePath, buffer: null };
  }
  const stat = fs.lstatSync(spec.absolutePath);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new E180ContractError(
      E180_ERROR_CODES.INPUT_DRIFT,
      `frozen input is not a regular non-link file: ${spec.logicalPath}`,
    );
  }
  return {
    exists: true,
    absolute: spec.absolutePath,
    buffer: fs.readFileSync(spec.absolutePath),
  };
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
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

function readLegacyTable(frmBuffer, mydBuffer, activeStates = [0xff]) {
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
    const recordOffset = physicalIndex * raw.recordLength;
    const state = mydBuffer[recordOffset];
    stateCounts[state] = (stateCounts[state] ?? 0) + 1;
    if (!active.has(state)) continue;
    records.push({
      state,
      physicalIndex,
      recordOffset,
      row: raw.rows[activeRowIndex],
      record: mydBuffer.subarray(
        recordOffset,
        recordOffset + raw.recordLength,
      ),
    });
    activeRowIndex += 1;
  }
  return {
    frm,
    table: raw,
    records,
    stateCounts: sortedNumericObject(Object.entries(stateCounts)),
    columns: new Map(
      frm.columns.map((column) => [column.name, column]),
    ),
  };
}

function columnHex(record, columns, fieldName) {
  const column = columns.get(fieldName);
  if (!column) throw new Error(`unknown table column: ${fieldName}`);
  return record
    .subarray(column.dataOffset, column.dataOffset + column.recordWidth)
    .toString('hex');
}

function tableGeometry(name, data, spec) {
  const keyOffsets = Object.fromEntries(
    Object.keys(spec.keyOffsets).map((columnName) => [
      columnName,
      data.columns.get(columnName)?.dataOffset ?? null,
    ]),
  );
  const geometry = {
    recordLength: data.frm.recordLength,
    columnCount: data.frm.columns.length,
    physicalRows: data.table.physicalRowCount,
    activeRows: data.table.rows.length,
    stateCounts: data.stateCounts,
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
  };
}

const MOB_KEY_OFFSETS = Object.freeze({
  MobID: 1,
  level_min: 133,
  level_max: 135,
  exp_mod: 137,
  type: 139,
  STR: 143,
  MET: 145,
  DEX: 147,
  VIT: 149,
  HP: 163,
  AC: 169,
  run_speed: 172,
  hand_damage_min: 174,
  hand_damage_max: 176,
  delay: 178,
  aggro_range: 179,
  item_id_1: 181,
  item_id_7: 229,
  item_id_8: 237,
  model: 1431,
  position_type: 1822,
  chase_range: 1823,
  Height: 1825,
  active_weapon: 1834,
  art_id_1: 1835,
  camp_exp_mod: 1920,
});

const ITEM_KEY_OFFSETS = Object.freeze({
  ItemID: 1,
  category: 5,
  compatible_level: 6,
  nativename: 8,
  engname: 72,
  weapon_type: 668,
  attack_type: 669,
  weapon_damage_min: 670,
  weapon_damage_max: 674,
  attack_delay: 678,
  attack_range: 682,
  slot: 686,
  armor_ac: 689,
  model: 826,
  icon: 828,
  level: 866,
  item_proc_id: 868,
  proc_category: 870,
});

export const TABLE_SPECS = Object.freeze({
  mob: Object.freeze({
    recordLength: 1_990,
    columnCount: 124,
    physicalRows: 4_350,
    activeRows: 4_350,
    stateCounts: Object.freeze({ 255: 4_350 }),
    keyOffsets: MOB_KEY_OFFSETS,
  }),
  item: Object.freeze({
    recordLength: 882,
    columnCount: 97,
    physicalRows: 11_761,
    activeRows: 11_761,
    stateCounts: Object.freeze({ 255: 11_761 }),
    keyOffsets: ITEM_KEY_OFFSETS,
  }),
});

const MOB_RAW_FIELDS = Object.freeze([
  'MobID',
  'nativename',
  'engname',
  'level_min',
  'level_max',
  'exp_mod',
  'type',
  'race',
  'class',
  'gender',
  'STR',
  'MET',
  'DEX',
  'VIT',
  'HP',
  'MP',
  'VP',
  'AC',
  'wimpy_rate',
  'run_speed',
  'hand_damage_min',
  'hand_damage_max',
  'delay',
  'aggro_range',
  'model',
  'animation_type',
  'position_type',
  'chase_range',
  'Height',
  'Face',
  'HairStyle',
  'HairColor',
  'money',
  'active_weapon',
  'art_id_1',
  'help_range',
  'camp_exp_mod',
  'subclass',
  'SayID',
]);

const MOB_RAW_HEX_FIELDS = Object.freeze([
  'MobID',
  'level_min',
  'level_max',
  'exp_mod',
  'type',
  'STR',
  'MET',
  'DEX',
  'VIT',
  'HP',
  'AC',
  'run_speed',
  'hand_damage_min',
  'hand_damage_max',
  'delay',
  'aggro_range',
  'model',
  'position_type',
  'chase_range',
  'Height',
  'active_weapon',
  'camp_exp_mod',
]);

function snapshotMob(record, columns, spec) {
  const row = record.row;
  const drops = [];
  for (let slot = 1; slot <= 16; slot += 1) {
    const itemId = row[`item_id_${slot}`];
    if (!itemId) continue;
    const rawProbability = row[`item_pro_${slot}`];
    drops.push({
      slot,
      itemId,
      probabilityF32: rawProbability,
      probabilityRounded2: Number(Number(rawProbability).toFixed(2)),
      itemProbabilityOffset: columns.get(`item_id_${slot}`).dataOffset,
      probabilityOffset: columns.get(`item_pro_${slot}`).dataOffset,
    });
  }
  const raw = Object.fromEntries(
    MOB_RAW_FIELDS.map((field) => [field, row[field]]),
  );
  const rawBytesHex = Object.fromEntries(
    MOB_RAW_HEX_FIELDS.map((field) => [
      field,
      columnHex(record.record, columns, field),
    ]),
  );
  const minLevel = row.level_min;
  const maxLevel = row.level_max;
  if (spec.selectedLevel < minLevel || spec.selectedLevel > maxLevel) {
    throw new E180ContractError(
      E180_ERROR_CODES.TABLE_DRIFT,
      `Mob ${spec.mobId} selected level outside row range`,
    );
  }
  return {
    mobId: row.MobID,
    physicalIndex: record.physicalIndex,
    recordOffset: record.recordOffset,
    state: record.state,
    recordSha256: sha256(record.record),
    raw,
    rawBytesHex,
    normalized: {
      mobId: row.MobID,
      sourceName: row.nativename,
      englishName: row.engname,
      level: {
        min: minLevel,
        max: maxLevel,
        selected: spec.selectedLevel,
        selectionRule:
          minLevel === maxLevel
            ? 'unique-legal-level'
            : 'deterministic-min-level-with-runtime-rng-open',
      },
      expMod: row.exp_mod,
      type: {
        raw: row.type,
        label: enumLabel(columns.get('type'), row.type),
      },
      race: {
        raw: row.race,
        label: enumLabel(columns.get('race'), row.race),
      },
      class: {
        raw: row.class,
        label: enumLabel(columns.get('class'), row.class),
      },
      gender: {
        raw: row.gender,
        label: enumLabel(columns.get('gender'), row.gender),
      },
      positionType: {
        raw: row.position_type,
        label: enumLabel(
          columns.get('position_type'),
          row.position_type,
        ),
      },
      hp: row.HP,
      ac: row.AC,
      stats: {
        STR: row.STR,
        MET: row.MET,
        DEX: row.DEX,
        VIT: row.VIT,
      },
      runSpeed: row.run_speed,
      handDamage: {
        min: row.hand_damage_min,
        max: row.hand_damage_max,
      },
      delayByte: row.delay,
      rawAggroRange: row.aggro_range,
      rawChaseRange: row.chase_range,
      model: row.model,
      height: row.Height,
      activeWeapon: row.active_weapon,
      campExpMod: row.camp_exp_mod,
      drops,
    },
    selection: {
      weaponSlot: spec.weaponSlot,
      weaponItemId: spec.weaponItemId,
      rationale: spec.selectionRationale,
    },
  };
}

const ITEM_RAW_FIELDS = Object.freeze([
  'ItemID',
  'category',
  'compatible_level',
  'nativename',
  'engname',
  'weapon_type',
  'attack_type',
  'weapon_damage_min',
  'weapon_damage_max',
  'attack_delay',
  'attack_range',
  'slot',
  'armor_ac',
  'level',
  'model',
  'icon',
  'item_proc_id',
  'proc_category',
]);

const ITEM_RAW_HEX_FIELDS = Object.freeze([
  'ItemID',
  'category',
  'compatible_level',
  'weapon_type',
  'attack_type',
  'weapon_damage_min',
  'weapon_damage_max',
  'attack_delay',
  'attack_range',
  'slot',
  'armor_ac',
  'level',
  'model',
  'icon',
  'item_proc_id',
  'proc_category',
]);

function snapshotItem(record, columns, spec) {
  const row = record.row;
  return {
    itemId: row.ItemID,
    physicalIndex: record.physicalIndex,
    recordOffset: record.recordOffset,
    state: record.state,
    recordSha256: sha256(record.record),
    raw: Object.fromEntries(
      ITEM_RAW_FIELDS.map((field) => [field, row[field]]),
    ),
    rawBytesHex: Object.fromEntries(
      ITEM_RAW_HEX_FIELDS.map((field) => [
        field,
        columnHex(record.record, columns, field),
      ]),
    ),
    normalized: {
      itemId: row.ItemID,
      sourceName: row.nativename,
      englishName: row.engname,
      category: {
        raw: row.category,
        label: enumLabel(columns.get('category'), row.category),
      },
      weaponType: {
        raw: row.weapon_type,
        label: enumLabel(columns.get('weapon_type'), row.weapon_type),
      },
      attackType: {
        raw: row.attack_type,
        label: enumLabel(columns.get('attack_type'), row.attack_type),
      },
      compatibleLevel: row.compatible_level,
      weaponDamage: {
        min: row.weapon_damage_min,
        max: row.weapon_damage_max,
      },
      attackDelay: row.attack_delay,
      attackRange: row.attack_range,
      equipmentSlotMask: row.slot,
      armorAc: row.armor_ac,
      level: row.level,
      model: row.model,
      icon: row.icon,
      procId: row.item_proc_id,
      procCategory: {
        raw: row.proc_category,
        label: enumLabel(
          columns.get('proc_category'),
          row.proc_category,
        ),
      },
    },
    selection: {
      rationale: spec.selectionRationale,
    },
  };
}

export function parseModelDatBuffer(buffer) {
  if (buffer.length < 8) throw new Error('model.dat header shorter than 8 bytes');
  const count = buffer.readUInt32LE(0);
  const reserved = buffer.readUInt32LE(4);
  const requiredBytes = 8 + count * 12;
  if (requiredBytes > buffer.length) {
    throw new Error('model.dat records exceed file length');
  }
  const rows = [];
  for (let index = 0; index < count; index += 1) {
    const offset = 8 + index * 12;
    const model = buffer.readUInt32LE(offset);
    const attackRaw = buffer.readUInt32LE(offset + 4);
    const struckRaw = buffer.readUInt32LE(offset + 8);
    rows.push({
      index,
      offset,
      model,
      attackRaw,
      struckRaw,
      attackRange: Math.trunc(
        attackRaw / MODEL_CONSTANTS.modelRangeDivisor,
      ),
      struckRange: Math.trunc(
        struckRaw / MODEL_CONSTANTS.modelRangeDivisor,
      ),
    });
  }
  return {
    byteLength: buffer.length,
    count,
    reserved,
    requiredBytes,
    trailingBytes: buffer.length - requiredBytes,
    rows,
  };
}

function parseTabbedText(buffer) {
  const text = buffer.toString('utf8');
  const lines = text.split(/\r?\n/u);
  const headers = lines[0].split('\t').map((value) => value.trim());
  const rows = lines.slice(1).map((line, index) => {
    const rawFields = line.split('\t');
    const fields = rawFields.map((value) => value.trim());
    return {
      physicalLine: index + 2,
      fields,
      values: Object.fromEntries(
        headers.map((header, column) => [header, fields[column] ?? '']),
      ),
    };
  });
  return {
    text,
    lines,
    headers,
    rows,
  };
}

function uint32Cell(value) {
  const text = String(value ?? '').trim();
  if (!text) return 0;
  const integer = BigInt(text);
  return Number(BigInt.asUintN(32, integer));
}

function parseExpGuidelineTable(buffer) {
  const parsed = parseTabbedText(buffer);
  return {
    headers: parsed.headers,
    physicalLines: parsed.lines.length,
    rows: parsed.rows.map((entry) => ({
      line: entry.physicalLine,
      levelRaw: entry.fields[0],
      level: Number(entry.values.level),
      loseExpRaw: entry.fields[1] ?? '',
      levelUpExpRaw: entry.fields[2] ?? '',
      loseExpLoadedUint32: uint32Cell(entry.fields[1]),
      levelUpExpLoadedUint32: uint32Cell(entry.fields[2]),
    })),
  };
}

function parseSkillExpTable(buffer) {
  const parsed = parseTabbedText(buffer);
  return {
    headers: parsed.headers,
    physicalLines: parsed.lines.length,
    rows: parsed.rows.map((entry, index) => ({
      line: entry.physicalLine,
      levelRaw: entry.fields[0],
      level: Number(entry.values.skill_lvl),
      requirementRaw: entry.fields[1] ?? '',
      requirementLoadedUint32: uint32Cell(entry.fields[1]),
    })),
    loadedRequirements: parsed.rows.map(
      (entry) => uint32Cell(entry.fields[1]),
    ),
  };
}

function parseHpTable(buffer) {
  const parsed = parseTabbedText(buffer);
  return {
    headers: parsed.headers,
    physicalLines: parsed.lines.length,
    rows: parsed.rows.map((entry) => ({
      line: entry.physicalLine,
      level: Number(entry.fields[0]),
      fields: entry.fields,
    })),
  };
}

function parseStatBonusTable(buffer) {
  const parsed = parseTabbedText(buffer);
  return {
    headers: parsed.headers,
    physicalLines: parsed.lines.length,
    rows: parsed.rows.map((entry) => ({
      line: entry.physicalLine,
      stat: Number(entry.fields[0]),
      values: Object.fromEntries(
        parsed.headers.map((header, column) => [
          header,
          column === 0
            ? Number(entry.fields[0])
            : Number(entry.fields[column]),
        ]),
      ),
    })),
  };
}

function growthRowByLevel(rows, level) {
  return rows.find((row) => row.level === level) ?? null;
}

function inspectValueTables(loaded, collector) {
  const model = parseModelDatBuffer(loaded.get('model_dat'));
  const expGuideline = parseExpGuidelineTable(loaded.get('exp_guideline'));
  const skillExp = parseSkillExpTable(loaded.get('skill_exp'));
  const hp = parseHpTable(loaded.get('hp_table'));
  const statBonus = parseStatBonusTable(loaded.get('stat_bonus_table'));

  const modelSpecPass =
    model.byteLength === 1_692
    && model.count === 131
    && model.reserved === 0
    && model.trailingBytes === 112;
  collector.add(
    'table.model',
    'table.model.header',
    'model.dat is 1692 bytes with count=131, reserved=0 and 112 trailing bytes',
    modelSpecPass,
    {
      byteLength: model.byteLength,
      count: model.count,
      reserved: model.reserved,
      requiredBytes: model.requiredBytes,
      trailingBytes: model.trailingBytes,
    },
  );
  const selectedModelRows = SELECTED_MODEL_IDS.map((modelId) => {
    const spec = MODEL_ROW_SPECS[modelId];
    const row = model.rows.find((entry) => entry.model === modelId);
    const actualOffset = row?.index === undefined
      ? null
      : 8 + row.index * 12;
    const pass =
      row?.index === spec.index
      && actualOffset === spec.offset
      && row.attackRaw === (modelId === 1099 ? 2600 : 180)
      && row.struckRaw === (
        modelId === 1005 ? 140 : modelId === 1099 ? 2200 : 80
      );
    collector.add(
      'table.model',
      `table.model.${modelId}`,
      `model ${modelId} matches pinned index/offset/raw attack/struck and normalized /20 ranges`,
      pass,
      {
        expectedIndex: spec.index,
        expectedOffset: spec.offset,
        actual: row ? {
          ...row,
          offset: actualOffset,
          rationale: spec.rationale,
        } : null,
      },
    );
    return row
      ? {
          ...row,
          offset: actualOffset,
          rationale: spec.rationale,
        }
      : null;
  }).filter(Boolean);

  const expExpected = [
    [1, 0, 12],
    [11, 22, 550],
    [50, 38677, 897760],
    [99, 99700103, 3181640000],
    [100, 0, 0],
    [200, 0, 0],
  ];
  const expSelected = expExpected.map(([level]) =>
    growthRowByLevel(expGuideline.rows, level));
  const expPass =
    expGuideline.headers.join('|') === 'level|lose_exp|levelup_exp'
    && expGuideline.physicalLines === 201
    && expGuideline.rows.length === 200
    && expExpected.every(([level, lose, up], index) => {
      const row = expSelected[index];
      return row
        && row.loseExpLoadedUint32 === lose
        && row.levelUpExpLoadedUint32 === up;
    });
  collector.add(
    'table.exp',
    'table.exp.geometry-and-rows',
    'exp_guideline has header+200 rows and pinned Lv1/11/50/99/100/200 loaded uint32 values',
    expPass,
    {
      headers: expGuideline.headers,
      physicalLines: expGuideline.physicalLines,
      dataRows: expGuideline.rows.length,
      selectedRows: expSelected,
    },
  );

  const skillSelected = [1, 699, 700, 701, 1000].map((level) =>
    growthRowByLevel(skillExp.rows, level));
  const skillPass =
    skillExp.headers.join('|') === 'skill_lvl|skill_exp'
    && skillExp.physicalLines === 1001
    && skillExp.rows.length === 1000
    && skillSelected[0]?.requirementLoadedUint32 === 21
    && skillSelected[1]?.requirementLoadedUint32 === 3874123236
    && skillSelected[2]?.requirementLoadedUint32 === 3900278946
    && skillSelected[3]?.requirementRaw.trim() === '4294967296'
    && skillSelected[3]?.requirementLoadedUint32 === 0
    && skillSelected[4]?.requirementRaw.trim() === '4294967296'
    && skillSelected[4]?.requirementLoadedUint32 === 0
    && skillExp.rows.slice(700).every(
      (row) => row.requirementLoadedUint32 === 0,
    );
  collector.add(
    'table.skill-exp',
    'table.skill-exp.geometry-and-uint32-wrap',
    'skill_exp has header+1000 rows; rows 701..1000 raw 4294967296 load to uint32 zero',
    skillPass,
    {
      headers: skillExp.headers,
      physicalLines: skillExp.physicalLines,
      dataRows: skillExp.rows.length,
      selectedRows: skillSelected,
      wrappedRows701To1000: skillExp.rows
        .slice(700)
        .filter((row) => row.requirementLoadedUint32 === 0).length,
    },
  );

  const statSelected = SELECTED_STAT_VALUES.map((stat) =>
    statBonus.rows.find((row) => row.stat === stat));
  const statPass =
    statBonus.physicalLines === 256
    && statBonus.rows.length === 255
    && statSelected[0]?.values.str_range_max_dam === 104
    && statSelected[0]?.values.dex_range_min_dam === 104
    && statSelected[1]?.values.str_range_max_dam === 106
    && statSelected[1]?.values.dex_range_min_dam === 107
    && statSelected[2]?.values.str_range_max_dam === 108
    && statSelected[2]?.values.dex_range_min_dam === 109;
  collector.add(
    'table.stat-bonus',
    'table.stat-bonus.geometry-and-rows',
    'stat_bonus has header+255 rows and pinned STR/DEX range bonus columns for stats 100/110/120',
    statPass,
    {
      headers: statBonus.headers,
      physicalLines: statBonus.physicalLines,
      dataRows: statBonus.rows.length,
      selectedRows: statSelected.map((row) => row ? {
        line: row.line,
        stat: row.stat,
        str_range_max_dam: row.values.str_range_max_dam,
        dex_range_min_dam: row.values.dex_range_min_dam,
      } : null),
    },
  );

  const hpPass =
    hp.physicalLines === 201
    && hp.rows.length === 200
    && hp.headers.length === 9
    && hp.headers[0] === 'level';
  collector.add(
    'table.hp',
    'table.hp.geometry',
    'hp has header+200 rows and 9 columns',
    hpPass,
    {
      headers: hp.headers,
      physicalLines: hp.physicalLines,
      dataRows: hp.rows.length,
    },
  );

  return {
    model: {
      file: {
        bytes: 1_692,
        count: model.count,
        reserved: model.reserved,
        trailingBytes: model.trailingBytes,
      },
      selectedRows: selectedModelRows,
    },
    expGuideline: {
      headers: expGuideline.headers,
      physicalLines: expGuideline.physicalLines,
      dataRows: expGuideline.rows.length,
      selectedRows: expSelected,
    },
    skillExp: {
      headers: skillExp.headers,
      physicalLines: skillExp.physicalLines,
      dataRows: skillExp.rows.length,
      selectedRows: skillSelected,
      rows701To1000Raw4294967296: skillExp.rows
        .slice(700)
        .filter((row) => row.requirementRaw.trim() === '4294967296').length,
      rows701To1000LoadedZero: skillExp.rows
        .slice(700)
        .filter((row) => row.requirementLoadedUint32 === 0).length,
      rows701To1000LoadedZeroCount: 300,
      loadedRequirements: skillExp.loadedRequirements,
    },
    statBonus: {
      headers: statBonus.headers,
      physicalLines: statBonus.physicalLines,
      dataRows: statBonus.rows.length,
      selectedRows: statSelected,
    },
    hp: {
      headers: hp.headers,
      physicalLines: hp.physicalLines,
      dataRows: hp.rows.length,
    },
  };
}

function inspectLegacyTables(loaded, collector) {
  const mob = readLegacyTable(loaded.get('mob_frm'), loaded.get('mob_myd'));
  const item = readLegacyTable(loaded.get('item_frm'), loaded.get('item_myd'));
  const mobGeometry = tableGeometry('mob', mob, TABLE_SPECS.mob);
  const itemGeometry = tableGeometry('item', item, TABLE_SPECS.item);
  collector.add(
    'table.mob',
    'table.mob.geometry-and-offsets',
    'Mob FRM/MYD geometry, all-active state census and pinned key offsets match',
    mobGeometry.pass,
    mobGeometry.geometry,
  );
  collector.add(
    'table.item',
    'table.item.geometry-and-offsets',
    'Item FRM/MYD geometry, all-active state census and pinned key offsets match',
    itemGeometry.pass,
    itemGeometry.geometry,
  );

  const mobBySpec = SAMPLE_SPECS.map((spec) => {
    const record = mob.records.find(
      (entry) => entry.row.MobID === spec.mobId,
    );
    if (!record) {
      throw new E180ContractError(
        E180_ERROR_CODES.TABLE_DRIFT,
        `Mob ${spec.mobId} not found`,
      );
    }
    const snapshot = snapshotMob(record, mob.columns, spec);
    const pass =
      snapshot.physicalIndex === spec.physicalIndex
      && snapshot.recordOffset === spec.recordOffset
      && snapshot.state === 0xff;
    collector.add(
      'table.mob',
      `table.mob.sample.${spec.mobId}`,
      `Mob ${spec.mobId} matches pinned physical index/offset/state and normalized row`,
      pass,
      {
        expectedPhysicalIndex: spec.physicalIndex,
        expectedRecordOffset: spec.recordOffset,
        actualPhysicalIndex: snapshot.physicalIndex,
        actualRecordOffset: snapshot.recordOffset,
        state: snapshot.state,
        recordSha256: snapshot.recordSha256,
      },
    );
    return snapshot;
  });

  const itemBySpec = SELECTED_ITEM_IDS.map((itemId) => {
    const spec = SAMPLE_ITEM_SPECS[itemId];
    const record = item.records.find(
      (entry) => entry.row.ItemID === itemId,
    );
    if (!record) {
      throw new E180ContractError(
        E180_ERROR_CODES.TABLE_DRIFT,
        `Item ${itemId} not found`,
      );
    }
    const snapshot = snapshotItem(record, item.columns, spec);
    const pass =
      snapshot.physicalIndex === spec.physicalIndex
      && snapshot.recordOffset === spec.recordOffset
      && snapshot.state === 0xff;
    collector.add(
      'table.item',
      `table.item.sample.${itemId}`,
      `Item ${itemId} matches pinned physical index/offset/state and normalized weapon row`,
      pass,
      {
        expectedPhysicalIndex: spec.physicalIndex,
        expectedRecordOffset: spec.recordOffset,
        actualPhysicalIndex: snapshot.physicalIndex,
        actualRecordOffset: snapshot.recordOffset,
        state: snapshot.state,
        recordSha256: snapshot.recordSha256,
      },
    );
    return snapshot;
  });

  const scalingSentinelIds = [90204, 90205];
  const scalingSentinels = scalingSentinelIds.map((mobId) => {
    const record = mob.records.find(
      (entry) => entry.row.MobID === mobId,
    );
    if (!record) {
      throw new E180ContractError(
        E180_ERROR_CODES.TABLE_DRIFT,
        `scaling sentinel Mob ${mobId} not found`,
      );
    }
    return {
      mobId,
      physicalIndex: record.physicalIndex,
      recordOffset: record.recordOffset,
      recordSha256: sha256(record.record),
      sourceName: record.row.nativename,
      englishName: record.row.engname,
      level: {
        min: record.row.level_min,
        max: record.row.level_max,
      },
      met: record.row.MET,
      rawAggroRange: record.row.aggro_range,
      rawChaseRange: record.row.chase_range,
      model: record.row.model,
      height: record.row.Height,
    };
  });
  const sentinelPass =
    scalingSentinels[0]?.physicalIndex === 4321
    && scalingSentinels[0]?.recordOffset === 8_598_790
    && scalingSentinels[0]?.met === 120
    && scalingSentinels[0]?.rawChaseRange === 51
    && scalingSentinels[1]?.physicalIndex === 4349
    && scalingSentinels[1]?.recordOffset === 8_654_510
    && scalingSentinels[1]?.met === 120
    && scalingSentinels[1]?.rawChaseRange === 52;
  collector.add(
    'table.mob',
    'table.mob.scaling-sentinels',
    'Mob 90204/90205 record pins expose the two f32-vs-double chase scaling mismatches',
    sentinelPass,
    scalingSentinels,
  );

  return {
    geometry: {
      mob: mobGeometry.geometry,
      item: itemGeometry.geometry,
    },
    mobSamples: mobBySpec,
    itemSamples: itemBySpec,
    scalingSentinels,
    rawMobRows: mob.records.map((record) => record.row),
  };
}

const RANGE_PAIR_SPECS = Object.freeze([
  Object.freeze({
    id: '10567->10567',
    attackerMobId: 10567,
    targetMobId: 10567,
    expectedValue: 6.150000095367432,
  }),
  Object.freeze({
    id: '10567->10288',
    attackerMobId: 10567,
    targetMobId: 10288,
    expectedValue: 7.950000286102295,
  }),
  Object.freeze({
    id: '10288->10567',
    attackerMobId: 10288,
    targetMobId: 10567,
    expectedValue: 13.800000190734863,
  }),
  Object.freeze({
    id: '10387->10567',
    attackerMobId: 10387,
    targetMobId: 10567,
    expectedValue: 24.600000381469727,
  }),
]);

const EXPERIENCE_SPECS = Object.freeze([
  Object.freeze({
    id: '10567-lv1-killer1',
    mobId: 10567,
    mobLevel: 1,
    killerLevel: 1,
    expected: Object.freeze({
      rawXp: 5,
      properXp: 5,
      correctedXp: 5,
      correction: 'none',
      baseXp: 8,
      totalXp: 8,
      xp: 5,
      skillXp: 3,
    }),
  }),
  Object.freeze({
    id: '10288-lv20-killer20',
    mobId: 10288,
    mobLevel: 20,
    killerLevel: 20,
    expected: Object.freeze({
      rawXp: 480,
      properXp: 480,
      correctedXp: 480,
      correction: 'none',
      baseXp: 479,
      totalXp: 479,
      xp: 287,
      skillXp: 192,
    }),
  }),
  Object.freeze({
    id: '10288-lv20-killer19-mid',
    mobId: 10288,
    mobLevel: 20,
    killerLevel: 19,
    expected: Object.freeze({
      rawXp: 480,
      properXp: 404,
      correctedXp: 442,
      correction: 'half-excess-over-proper',
      baseXp: 441,
      totalXp: 441,
      xp: 265,
      skillXp: 176,
    }),
  }),
  Object.freeze({
    id: '10288-lv20-killer1-cap',
    mobId: 10288,
    mobLevel: 20,
    killerLevel: 1,
    expected: Object.freeze({
      rawXp: 480,
      properXp: 5,
      correctedXp: 6,
      correction: 'capped-1.2x-proper',
      baseXp: 10,
      totalXp: 10,
      xp: 6,
      skillXp: 4,
    }),
  }),
  Object.freeze({
    id: '10387-lv50-killer50',
    mobId: 10387,
    mobLevel: 50,
    killerLevel: 50,
    expected: Object.freeze({
      rawXp: 18704,
      properXp: 18704,
      correctedXp: 18704,
      correction: 'none',
      baseXp: 18703,
      totalXp: 18703,
      xp: 11222,
      skillXp: 7481,
    }),
  }),
]);

export function runE180Models({
  mobSamples,
  itemSamples,
  modelRows,
  statBonusRows,
  skillLoadedRequirements,
  rawMobRows = [],
}) {
  const mobs = new Map(mobSamples.map((entry) => [entry.mobId, entry]));
  const items = new Map(itemSamples.map((entry) => [entry.itemId, entry]));
  const statRows = statBonusRows instanceof Map
    ? statBonusRows
    : new Map(statBonusRows.map((row) => [row.stat, row.values ?? row]));
  const modelRowMap = new Map(modelRows.map((row) => [row.model, row]));

  const damageCases = SELECTED_MOB_IDS.map((mobId) => {
    const mob = mobs.get(mobId);
    const itemId = mob.selection.weaponItemId;
    const item = items.get(itemId);
    const common = {
      level: mob.normalized.level.selected,
      handDamageMin: mob.normalized.handDamage.min,
      handDamageMax: mob.normalized.handDamage.max,
      strength: mob.normalized.stats.STR,
      dexterity: mob.normalized.stats.DEX,
      statBonusRows: statRows,
    };
    return {
      mobId,
      weaponItemId: itemId,
      weaponItemSelectionBoundary:
        'drop-row arithmetic sensitivity; active weapon slot/group runtime remains open',
      unarmed: modelNpcDamage(common),
      withDropRowWeapon: modelNpcDamage({
        ...common,
        weaponDamageMin: item.normalized.weaponDamage.min,
        weaponDamageMax: item.normalized.weaponDamage.max,
      }),
    };
  });

  const rangePairs = RANGE_PAIR_SPECS.map((spec) => {
    const attacker = mobs.get(spec.attackerMobId).normalized;
    const target = mobs.get(spec.targetMobId).normalized;
    const model = modelAttackableDistance({
      attacker: {
        model: attacker.model,
        height: attacker.height,
      },
      target: {
        model: target.model,
        height: target.height,
      },
      modelRows: modelRowMap,
      activeWeaponRange: 0,
    });
    return {
      ...spec,
      attacker: {
        mobId: attacker.mobId,
        model: attacker.model,
        height: attacker.height,
      },
      target: {
        mobId: target.mobId,
        model: target.model,
        height: target.height,
      },
      model,
    };
  });

  const scalingCases = SELECTED_MOB_IDS.flatMap((mobId) => {
    const mob = mobs.get(mobId).normalized;
    return [
      {
        mobId,
        kind: 'aggro',
        rawRange: mob.rawAggroRange,
        met: mob.stats.MET,
        model: modelScaleMobRange({
          rawRange: mob.rawAggroRange,
          met: mob.stats.MET,
        }),
      },
      {
        mobId,
        kind: 'chase',
        rawRange: mob.rawChaseRange,
        met: mob.stats.MET,
        model: modelScaleMobRange({
          rawRange: mob.rawChaseRange,
          met: mob.stats.MET,
        }),
      },
    ];
  });

  const boundaryCases = scalingCases.map((entry) => {
    const range = entry.model.value;
    const rangeSquared = range * range;
    return {
      id: `${entry.mobId}-${entry.kind}`,
      scaledRange: range,
      equalBoundary: modelRangeBoundary({
        distanceSquared: rangeSquared,
        scaledRange: range,
      }),
      epsilonOutside: modelRangeBoundary({
        distanceSquared: rangeSquared + 0.0001,
        scaledRange: range,
      }),
    };
  });

  const weaponRangeSensitivity = {
    itemAttackRange: 100,
    model: modelActiveWeaponRangeSensitivity(100),
    attackableIfAppliedTo10567To10288: modelAttackableDistance({
      attacker: { model: 1005, height: 35 },
      target: { model: 1036, height: 120 },
      modelRows: modelRowMap,
      activeWeaponRange: 2000,
    }),
    excludedFromBaseOracle: true,
  };

  const hpCases = [
    { id: 'damage-94-nonlethal', damage: 94 },
    { id: 'damage-100-exact-zero', damage: 100 },
    { id: 'damage-105-overkill', damage: 105 },
  ].map((entry) => ({
    ...entry,
    model: modelHpDamageBoundary({
      hp: 100,
      damage: entry.damage,
      rawKind: 4,
      mode: 0,
    }),
  }));

  const experienceCases = EXPERIENCE_SPECS.map((spec) => {
    const mob = mobs.get(spec.mobId);
    const model = modelKillExperience({
      mobLevel: spec.mobLevel,
      expMod: mob.normalized.expMod,
      killerLevel: spec.killerLevel,
      skillPortion: MODEL_CONSTANTS.defaultSkillPortion,
    });
    return {
      ...spec,
      expMod: mob.normalized.expMod,
      model,
      matchesExpected: Object.entries(spec.expected).every(
        ([key, value]) => model[key] === value,
      ),
    };
  });
  const splitUnderflowBoundary = {
    id: 'e164-53-total-50-portion-f32-underflow',
    input: { totalExp: 53, skillPortion: 50 },
    model: modelKillXpSplit({ totalExp: 53, skillPortion: 50 }),
    expected: {
      product32: 2650,
      skillDeduct: 26,
      characterDelta: 27,
    },
  };

  const requirementForLevel = (level) =>
    modelSkillRequirement({
      totalSkillLevel: level,
      loadedRequirements: skillLoadedRequirements,
    }).requirement;
  const skillRequirementCases = [0, 1, 699, 700, 999, 1000].map(
    (totalSkillLevel) => ({
      totalSkillLevel,
      model: modelSkillRequirement({
        totalSkillLevel,
        loadedRequirements: skillLoadedRequirements,
      }),
    }),
  );
  const skillApplyCases = [
    {
      id: 'level0-exp20-under-requirement',
      state: {
        totalSkillLevel: 0,
        availableSkillPoints: 0,
        skillExp: 0,
        reqSkillExp: requirementForLevel(0),
      },
      amount: 20,
    },
    {
      id: 'level0-exp21-one-level',
      state: {
        totalSkillLevel: 0,
        availableSkillPoints: 0,
        skillExp: 0,
        reqSkillExp: requirementForLevel(0),
      },
      amount: 21,
    },
    {
      id: 'level999-reaches-1000-overflow-drops',
      state: {
        totalSkillLevel: 999,
        availableSkillPoints: 999,
        skillExp: 0,
        reqSkillExp: requirementForLevel(999),
      },
      amount: 100,
    },
  ].map((entry) => ({
    ...entry,
    output: modelApplySkillExperience(
      entry.state,
      entry.amount,
      requirementForLevel,
    ),
  }));

  const rawScalingMismatchCandidates = rawMobRows.map((row) => {
    const original = modelScaleMobRange({
      rawRange: row.chase_range,
      met: row.MET,
    }).value;
    const webDouble = (100 + 1.5 * row.MET) * row.chase_range / 100;
    return {
      mobId: row.MobID,
      met: row.MET,
      rawChaseRange: row.chase_range,
      originalF32: original,
      webDouble,
      exactMatch: Object.is(original, webDouble),
    };
  }).filter((entry) => !entry.exactMatch);

  return {
    damageCases,
    rangePairs,
    scalingCases,
    boundaryCases,
    weaponRangeSensitivity,
    hpCases,
    experienceCases,
    splitUnderflowBoundary,
    skillRequirementCases,
    skillApplyCases,
    rawScalingMismatchCandidates,
  };
}

function addModelAssertions(models, collector) {
  for (const pair of models.rangePairs) {
    collector.add(
      'model.attackable',
      `model.attackable.${pair.id}`,
      `${pair.id} exact f32 attackable distance matches pinned oracle`,
      Object.is(pair.model.value, pair.expectedValue),
      {
        expected: pair.expectedValue,
        actual: pair.model.value,
        attackerPart: pair.model.attackerPart,
        targetPart: pair.model.targetPart,
      },
    );
  }
  collector.add(
    'model.attackable',
    'model.attackable.weapon-range-sensitivity',
    'Item.attack_range=100 yields 2000 only as open sensitivity and is excluded from base vectors',
    models.weaponRangeSensitivity.model.activeWeaponRange === 2000
      && models.weaponRangeSensitivity.attackableIfAppliedTo10567To10288.value
        === 707.9500122070312
      && models.weaponRangeSensitivity.excludedFromBaseOracle === true,
    {
      sensitivity:
        models.weaponRangeSensitivity.model.activeWeaponRange,
      attackable:
        models.weaponRangeSensitivity.attackableIfAppliedTo10567To10288.value,
      excluded: models.weaponRangeSensitivity.excludedFromBaseOracle,
    },
  );

  const expectedScale = {
    '10567-aggro': 110,
    '10567-chase': 352,
    '10288-aggro': 110,
    '10288-chase': 440,
    '10387-aggro': 110,
    '10387-chase': 506,
  };
  for (const entry of models.scalingCases) {
    const id = `${entry.mobId}-${entry.kind}`;
    collector.add(
      'model.range',
      `model.range.scale.${id}`,
      `${id} actual-row MET scaling matches ${expectedScale[id]}`,
      entry.model.value === expectedScale[id],
      entry.model,
    );
  }
  for (const boundary of models.boundaryCases) {
    collector.add(
      'model.range',
      `model.range.boundary.${boundary.id}`,
      `${boundary.id} equality is inside and positive epsilon is outside`,
      boundary.equalBoundary.inside === true
        && boundary.epsilonOutside.inside === false,
      {
        equal: boundary.equalBoundary,
        outside: boundary.epsilonOutside,
      },
    );
  }
  collector.add(
    'model.range',
    'model.range.raw-scaling-mismatch-census',
    'exactly two actual Mob chase rows differ between f32 oracle and Web double formula',
    models.rawScalingMismatchCandidates.length === 2
      && models.rawScalingMismatchCandidates[0].mobId === 90204
      && models.rawScalingMismatchCandidates[0].originalF32
        === 142.8000030517578
      && models.rawScalingMismatchCandidates[1].mobId === 90205
      && models.rawScalingMismatchCandidates[1].originalF32
        === 145.60000610351562,
    models.rawScalingMismatchCandidates,
  );

  const expectedDamage = {
    10567: { unarmed: [94, 105], weapon: [94, 105] },
    10288: { unarmed: [103, 111], weapon: [109, 119] },
    10387: { unarmed: [103, 116], weapon: [125, 143] },
  };
  for (const entry of models.damageCases) {
    const expected = expectedDamage[entry.mobId];
    collector.add(
      'model.damage',
      `model.damage.${entry.mobId}.unarmed`,
      `Mob ${entry.mobId} unarmed damage matches ${expected.unarmed.join('/')}`,
      entry.unarmed.total.min === expected.unarmed[0]
        && entry.unarmed.total.max === expected.unarmed[1],
      entry.unarmed,
    );
    collector.add(
      'model.damage',
      `model.damage.${entry.mobId}.drop-row-weapon`,
      `Mob ${entry.mobId} + Item ${entry.weaponItemId} damage matches ${expected.weapon.join('/')}`,
      entry.withDropRowWeapon.total.min === expected.weapon[0]
        && entry.withDropRowWeapon.total.max === expected.weapon[1],
      entry.withDropRowWeapon,
    );
  }

  const expectedHp = {
    'damage-94-nonlethal': {
      hpAfter: 6,
      lethal: false,
      returnValue: 0,
      damageApplied: 94,
      overkill: 0,
    },
    'damage-100-exact-zero': {
      hpAfter: 0,
      lethal: true,
      returnValue: 1,
      damageApplied: 100,
      overkill: 0,
    },
    'damage-105-overkill': {
      hpAfter: 0,
      lethal: true,
      returnValue: 1,
      damageApplied: 100,
      overkill: 5,
    },
  };
  for (const entry of models.hpCases) {
    const expected = expectedHp[entry.id];
    collector.add(
      'model.hp',
      `model.hp.${entry.id}`,
      `${entry.id} pins HP clamp, lethal return and overkill`,
      Object.entries(expected).every(
        ([key, value]) => entry.model[key] === value,
      ),
      entry.model,
    );
  }

  for (const entry of models.experienceCases) {
    collector.add(
      'model.exp',
      `model.exp.${entry.id}`,
      `${entry.id} actual-row kill reward and default 40% split match oracle`,
      entry.matchesExpected,
      {
        expected: entry.expected,
        actual: {
          rawXp: entry.model.rawXp,
          properXp: entry.model.properXp,
          correctedXp: entry.model.correctedXp,
          correction: entry.model.correction,
          baseXp: entry.model.baseXp,
          totalXp: entry.model.totalXp,
          xp: entry.model.xp,
          skillXp: entry.model.skillXp,
        },
      },
    );
  }
  collector.add(
    'model.exp',
    'model.exp.split-53-50',
    '53 total EXP with 50% portion yields skill 26 and character 27',
    models.splitUnderflowBoundary.model.skillDeduct === 26
      && models.splitUnderflowBoundary.model.characterDelta === 27,
    models.splitUnderflowBoundary.model,
  );

  const expectedRequirements = {
    0: 21,
    1: 31,
    699: 3900278946,
    700: 0,
    999: 0,
    1000: 0,
  };
  for (const entry of models.skillRequirementCases) {
    collector.add(
      'model.skill',
      `model.skill.requirement.${entry.totalSkillLevel}`,
      `calc_req_skillexp(${entry.totalSkillLevel}) loads uint32 ${expectedRequirements[entry.totalSkillLevel]}`,
      entry.model.requirement
        === expectedRequirements[entry.totalSkillLevel],
      entry.model,
    );
  }
  const skillApplyById = new Map(
    models.skillApplyCases.map((entry) => [entry.id, entry.output]),
  );
  collector.add(
    'model.skill',
    'model.skill.apply.under-requirement',
    'level 0 plus 20 skill EXP accumulates without level-up',
    skillApplyById.get('level0-exp20-under-requirement').totalSkillLevel === 0
      && skillApplyById.get('level0-exp20-under-requirement').skillExp === 20,
    skillApplyById.get('level0-exp20-under-requirement'),
  );
  collector.add(
    'model.skill',
    'model.skill.apply.one-level',
    'level 0 plus 21 skill EXP reaches level 1 and requirement 31',
    skillApplyById.get('level0-exp21-one-level').totalSkillLevel === 1
      && skillApplyById.get('level0-exp21-one-level').availableSkillPoints === 1
      && skillApplyById.get('level0-exp21-one-level').skillExp === 0
      && skillApplyById.get('level0-exp21-one-level').reqSkillExp === 31,
    skillApplyById.get('level0-exp21-one-level'),
  );
  collector.add(
    'model.skill',
    'model.skill.apply.cap-overflow',
    'level 999 reaches 1000 with requirement/current zero and discards overflow',
    skillApplyById.get('level999-reaches-1000-overflow-drops')
        .totalSkillLevel === 1000
      && skillApplyById.get('level999-reaches-1000-overflow-drops')
        .skillExp === 0
      && skillApplyById.get('level999-reaches-1000-overflow-drops')
        .reqSkillExp === 0
      && skillApplyById.get('level999-reaches-1000-overflow-drops')
        .overflowDiscarded === 100,
    skillApplyById.get('level999-reaches-1000-overflow-drops'),
  );
}

function minimalWebReward(result) {
  return {
    mobId: result.mobId,
    playerLevel: result.playerLevel,
    xp: result.xp,
    levelXp: result.levelXp,
    skillXp: result.skillXp,
    totalXp: result.totalXp,
    baseXp: result.baseXp,
    rawXp: result.rawXp,
    properXp: result.properXp,
    correctedXp: result.correctedXp,
    source: result.source,
    experienceCorrection:
      result.diagnostics?.experienceCorrection ?? null,
    mobLevel: result.diagnostics?.mobLevel ?? null,
    lowLevelBonusApplied:
      result.diagnostics?.lowLevelBonusApplied ?? null,
    skillExpPortion:
      result.diagnostics?.skillExpPortion ?? null,
  };
}

function minimalWebCombatStats(result) {
  return {
    source: result.source,
    mobId: result.mobId,
    selectedLevel: result.selectedLevel,
    maxHp: result.maxHp,
    attackMin: result.attackMin,
    attackMax: result.attackMax,
    armor: result.armor,
    baseAC: result.baseAC,
    attackDelayMs: result.attackDelayMs,
    range: result.range,
    raw: result.raw,
    damageFormula: result.diagnostics?.damageFormula ?? null,
    combatScaling: result.diagnostics?.combatScaling ?? null,
    statBonus: result.diagnostics?.statBonus ?? null,
    attackableDistance: result.diagnostics?.attackableDistance ?? null,
    delayMsScale: result.diagnostics?.delayMsScale ?? null,
  };
}

function runWebParityAudit({
  loaded,
  mobSamples,
  itemSamples,
  selectedModelRows,
  rawMobRows,
  oracleModels,
}) {
  const mobById = new Map(
    mobSamples.map((entry) => [entry.mobId, entry]),
  );
  const itemById = new Map(
    itemSamples.map((entry) => [entry.itemId, entry]),
  );
  const selectedModelRowMap = new Map(
    selectedModelRows.map((row) => [row.model, row]),
  );
  const sourceTexts = {
    mobAi: loaded.get('web_mob_ai').toString('utf8'),
    mobAiExact: loaded.get('web_mob_ai_exact').toString('utf8'),
    gameplayEngine: loaded.get('web_gameplay_engine').toString('utf8'),
    modelRanges: loaded.get('web_model_ranges').toString('utf8'),
  };
  const sourceAnchors = {
    mobAiTemporarySource:
      sourceTexts.mobAi.includes(
        "export const MOB_AI_SOURCE = 'web-replica-temporary'",
      ),
    gameplayTemporarySource:
      sourceTexts.gameplayEngine.includes(
        "export const GAMEPLAY_RULES_SOURCE = 'web-replica-temporary'",
      ),
    lowLevelPassiveThreshold:
      /lowLevelPassiveThreshold:\s*20/u.test(sourceTexts.mobAi),
    exactMetScalingFlag:
      /exactMetScaling:\s*true/u.test(sourceTexts.mobAi),
    mobAttackScale:
      /const MOB_ATTACK_SCALE = 0\.08;/u.test(
        sourceTexts.gameplayEngine,
      ),
    mobArmorScale:
      /const MOB_ARMOR_SCALE = 0\.05;/u.test(
        sourceTexts.gameplayEngine,
      ),
    mobDelayScale:
      /const MOB_DELAY_MS_SCALE = 20;/u.test(
        sourceTexts.gameplayEngine,
      ),
    splitDivisorF32:
      /const E83_SKILL_PORTION_PERCENT_F32 = Math\.fround\(100\);/u.test(
        sourceTexts.gameplayEngine,
      ),
    rangeDoubleArithmetic:
      /const attackerPart =\s*attackerHeightInfo\.value \* \(attackerModelRange \+ weaponAttackRange\) \/ 100;/u.test(
        sourceTexts.modelRanges,
      ),
    scaledRangeDoubleArithmetic:
      /return \(100 \+ 1\.5 \* metValue\) \* range \/ 100;/u.test(
        sourceTexts.mobAiExact,
      ),
  };

  const modelTableAudit = SELECTED_MODEL_IDS.map((modelId) =>
    MODEL_ROW_SPECS[modelId] && (() => {
      const webRow = MODEL_RANGE_TABLE.byModel.get(modelId) ?? null;
      const original = selectedModelRowMap.get(modelId) ?? null;
      return {
        modelId,
        webRow: webRow ? {
          model: webRow.model,
          attackRaw: webRow.attackRaw,
          struckRaw: webRow.struckRaw,
          attackRange: webRow.attackRange,
          struckRange: webRow.struckRange,
        } : null,
        original,
        matchesOriginal: Boolean(
          original
          && webRow
          && webRow.attackRaw === original.attackRaw
          && webRow.struckRaw === original.struckRaw
          && webRow.attackRange === original.attackRange
          && webRow.struckRange === original.struckRange
          && webRow.model === original.model,
        ),
      };
    })());

  const attackablePairs = oracleModels.rangePairs.map((pair) => {
    const attacker = mobById.get(pair.attackerMobId).normalized;
    const target = mobById.get(pair.targetMobId).normalized;
    const actual = describeAttackableDistance(
      {
        model: attacker.model,
        height: attacker.height,
      },
      {
        model: target.model,
        height: target.height,
      },
    );
    return {
      id: pair.id,
      original: {
        value: pair.model.value,
        attackerPart: pair.model.attackerPart,
        targetPart: pair.model.targetPart,
      },
      web: {
        value: actual.value,
        attackerPart: actual.attackerPart,
        targetPart: actual.targetPart,
        rawTotal: actual.rawTotal,
        modelAttackRange: actual.modelAttackRange,
        targetStruckRange: actual.targetStruckRange,
      },
      bitExact: Object.is(actual.value, pair.model.value),
      float32ValueMatches: Object.is(
        Math.fround(actual.value),
        pair.model.value,
      ),
      attackerPartBitExact: Object.is(
        actual.attackerPart,
        pair.model.attackerPart,
      ),
      targetPartBitExact: Object.is(
        actual.targetPart,
        pair.model.targetPart,
      ),
    };
  });

  const combatSamples = oracleModels.damageCases.map((oracle) => {
    const mob = mobById.get(oracle.mobId);
    const item = itemById.get(oracle.weaponItemId);
    const webMob = getMob(oracle.mobId);
    const current = getMobCombatStats(oracle.mobId, () => 0);
    const injected = getMobCombatStats(
      {
        ...webMob,
        weaponDamage: {
          min: item.normalized.weaponDamage.min,
          max: item.normalized.weaponDamage.max,
        },
      },
      () => 0,
    );
    const currentMinimal = minimalWebCombatStats(current);
    const injectedMinimal = minimalWebCombatStats(injected);
    return {
      mobId: oracle.mobId,
      weaponItemId: oracle.weaponItemId,
      actualRaw: {
        hp: mob.normalized.hp,
        ac: mob.normalized.ac,
        delayByte: mob.normalized.delayByte,
        handDamage: mob.normalized.handDamage,
        weaponDamage: item.normalized.weaponDamage,
        model: mob.normalized.model,
        height: mob.normalized.height,
        activeWeapon: mob.normalized.activeWeapon,
      },
      originalUnarmed: oracle.unarmed.total,
      originalWithDropRowWeapon:
        oracle.withDropRowWeapon.total,
      currentWeb: currentMinimal,
      injectedWeaponWeb: injectedMinimal,
      currentMatchesUnarmed:
        current.attackMin === oracle.unarmed.total.min
        && current.attackMax === oracle.unarmed.total.max,
      currentMatchesWeapon:
        current.attackMin
          === oracle.withDropRowWeapon.total.min
        && current.attackMax
          === oracle.withDropRowWeapon.total.max,
      injectedWeaponMatchesOriginal:
        injected.attackMin
          === oracle.withDropRowWeapon.total.min
        && injected.attackMax
          === oracle.withDropRowWeapon.total.max,
    };
  });

  const selectedScaling = oracleModels.scalingCases.map((entry) => {
    const webValue = scaleMobRange({
      rawRange: entry.rawRange,
      met: entry.met,
    });
    return {
      id: `${entry.mobId}-${entry.kind}`,
      rawRange: entry.rawRange,
      met: entry.met,
      originalF32: entry.model.value,
      webDouble: webValue,
      exactMatch: Object.is(entry.model.value, webValue),
    };
  });
  const scalingMismatches = [];
  for (const row of rawMobRows) {
    for (const [kind, rawRange] of [
      ['aggro', row.aggro_range],
      ['chase', row.chase_range],
    ]) {
      const originalF32 = modelScaleMobRange({
        rawRange,
        met: row.MET,
      }).value;
      const webDouble = scaleMobRange({
        rawRange,
        met: row.MET,
      });
      if (!Object.is(originalF32, webDouble)) {
        scalingMismatches.push({
          mobId: row.MobID,
          kind,
          met: row.MET,
          rawRange,
          originalF32,
          webDouble,
        });
      }
    }
  }
  const scalingCensus = {
    mobRows: rawMobRows.length,
    rangeComparisons: rawMobRows.length * 2,
    mismatchCount: scalingMismatches.length,
    aggroMismatchCount:
      scalingMismatches.filter((entry) => entry.kind === 'aggro').length,
    chaseMismatchCount:
      scalingMismatches.filter((entry) => entry.kind === 'chase').length,
    mismatches: scalingMismatches,
  };

  const passiveGate = mobSamples.map((mob) => {
    const webMob = getMob(mob.mobId);
    const entityWithSelectedLevel = {
      ...webMob,
      selectedLevel: mob.normalized.level.selected,
    };
    return {
      mobId: mob.mobId,
      selectedLevel: mob.normalized.level.selected,
      webThreshold: MOB_AI_RULES.lowLevelPassiveThreshold,
      webPassiveWithSelectedLevel: isLowLevelPassiveMob(
        entityWithSelectedLevel,
      ),
      webPassiveWithImportedMob: isLowLevelPassiveMob(webMob),
      canonicalE104LowLevelGatePresent: false,
    };
  });

  const rewardVectors = oracleModels.experienceCases.map((oracle) => {
    const webMob = getMob(oracle.mobId);
    const web = resolveKillRewards({
      mob: webMob,
      playerLevel: oracle.killerLevel,
      mobLevel: oracle.mobLevel,
      random: () => 0.5,
      skillExpPortion: MODEL_CONSTANTS.defaultSkillPortion,
    });
    const expected = {
      rawXp: oracle.model.rawXp,
      properXp: oracle.model.properXp,
      correctedXp: oracle.model.correctedXp,
      baseXp: oracle.model.baseXp,
      totalXp: oracle.model.totalXp,
      xp: oracle.model.xp,
      skillXp: oracle.model.skillXp,
    };
    const actual = {
      rawXp: web.rawXp,
      properXp: web.properXp,
      correctedXp: web.correctedXp,
      baseXp: web.baseXp,
      totalXp: web.totalXp,
      xp: web.xp,
      skillXp: web.skillXp,
    };
    return {
      id: oracle.id,
      mobId: oracle.mobId,
      killerLevel: oracle.killerLevel,
      mobLevel: oracle.mobLevel,
      expected,
      web: minimalWebReward(web),
      theCoreSevenFieldsMatch:
        Object.keys(expected).every(
          (key) => expected[key] === actual[key],
        ),
    };
  });

  const splitUnderflowBoundary = {
    input: { totalExp: 53, skillPortion: 50 },
    original: oracleModels.splitUnderflowBoundary.model,
    web: splitExperienceReward({
      totalXp: 53,
      skillExpPortion: 50,
    }),
  };

  const webSkillRows701To1000 =
    GAYAX_LEGACY_PROGRESSION_TABLES.skillDef
      .filter((row) => row.level >= 701 && row.level <= 1000);
  const skillTableAudit = {
    rowCount: webSkillRows701To1000.length,
    rowsRetaining4294967296:
      webSkillRows701To1000.filter((row) => row.point === 4294967296)
        .length,
    sampleRows: [701, 702, 1000].map((level) =>
      webSkillRows701To1000.find((row) => row.level === level) ?? null),
    masteryAtZero: skillExperienceProgress({ skillXp: 0 }),
    displayMappingBoundary:
      'Web reports skillLevel=1 at cumulative 0 while original internal totalSkillLevel starts at 0; UI label mapping remains open.',
  };

  return {
    sourceDeclarations: {
      modelRangeSource: MODEL_RANGE_SOURCE,
      mobAiSource: MOB_AI_SOURCE,
      gameplayRulesSource: GAMEPLAY_RULES_SOURCE,
      exactMetScaling: MOB_AI_RULES.exactMetScaling,
      lowLevelPassiveThreshold:
        MOB_AI_RULES.lowLevelPassiveThreshold,
      gameplayRuleMobAttackScale:
        GAMEPLAY_RULES?.mobCombat?.attackScale
        ?? GAMEPLAY_RULES?.mobAttackScale
        ?? null,
    },
    sourceAnchors,
    modelTableAudit,
    attackablePairs,
    combatSamples,
    selectedScaling,
    scalingCensus,
    passiveGate,
    rewardVectors,
    splitUnderflowBoundary,
    skillTableAudit,
  };
}

function addWebAssertions(webParity, collector) {
  for (const [key, pass] of Object.entries(webParity.sourceAnchors)) {
    collector.add(
      'web.source',
      `web.source.${key}`,
      `audited Web source anchor ${key} is present`,
      pass,
      { pass },
    );
  }
  collector.add(
    'web.source',
    'web.source.declarations',
    'current Web labels model-range/Mob-AI/gameplay rules as temporary or current sources as declared',
    webParity.sourceDeclarations.modelRangeSource
        === 'zoned-model-dat-x86'
      && webParity.sourceDeclarations.mobAiSource
        === 'web-replica-temporary'
      && webParity.sourceDeclarations.gameplayRulesSource
        === 'web-replica-temporary'
      && webParity.sourceDeclarations.exactMetScaling === true
      && webParity.sourceDeclarations.lowLevelPassiveThreshold === 20,
    webParity.sourceDeclarations,
  );
  for (const entry of webParity.modelTableAudit) {
    collector.add(
      'web.model-table',
      `web.model-table.${entry.modelId}`,
      `Web embedded model row ${entry.modelId} matches original model.dat`,
      entry.matchesOriginal,
      entry,
    );
  }
  for (const entry of webParity.attackablePairs) {
    collector.add(
      'web.attackable',
      `web.attackable.${entry.id}`,
      `${entry.id} Web value is not bit-identical; 10567->10288 also rounds to the adjacent f32`,
      entry.float32ValueMatches
          === (entry.id !== '10567->10288')
        && entry.bitExact === false,
      entry,
    );
  }

  const expectedWebCombat = {
    10567: [8, 8, 5, 1760, 10.15],
    10288: [8, 9, 5, 1760, 17.8],
    10387: [8, 9, 6, 2000, 28.6],
  };
  const expectedInjected = {
    10567: [8, 9],
    10288: [15, 17],
    10387: [31, 37],
  };
  for (const entry of webParity.combatSamples) {
    const expected = expectedWebCombat[entry.mobId];
    const actual = entry.currentWeb;
    const pass =
      actual.attackMin === expected[0]
      && actual.attackMax === expected[1]
      && actual.armor === expected[2]
      && actual.attackDelayMs === expected[3]
      && actual.range === expected[4]
      && actual.raw.weaponDamage.min === 0
      && actual.raw.weaponDamage.max === 0
      && entry.currentMatchesUnarmed === false
      && entry.injectedWeaponWeb.attackMin
        === expectedInjected[entry.mobId][0]
      && entry.injectedWeaponWeb.attackMax
        === expectedInjected[entry.mobId][1]
      && entry.injectedWeaponMatchesOriginal === false;
    collector.add(
      'web.combat',
      `web.combat.${entry.mobId}`,
      `Web combat stats for Mob ${entry.mobId} reproduce the temporary 0.08/round/no-item divergence census`,
      pass,
      {
        actualCurrent:
          actual && {
            selectedLevel: actual.selectedLevel,
            attackMin: actual.attackMin,
            attackMax: actual.attackMax,
            armor: actual.armor,
            attackDelayMs: actual.attackDelayMs,
            range: actual.range,
            raw: actual.raw,
          },
        actualInjected: {
          attackMin: entry.injectedWeaponWeb.attackMin,
          attackMax: entry.injectedWeaponWeb.attackMax,
        },
        originalUnarmed: entry.originalUnarmed,
        originalWithDropRowWeapon:
          entry.originalWithDropRowWeapon,
      },
    );
  }

  collector.add(
    'web.range',
    'web.range.selected-scaling',
    'selected integer MET scaling vectors numerically match Web double output',
    webParity.selectedScaling.every((entry) => entry.exactMatch),
    webParity.selectedScaling,
  );
  collector.add(
    'web.range',
    'web.range.full-table-scaling-census',
    'all 4,350 actual Mob rows yield 0 aggro and 2 chase f32-vs-Web-double mismatches',
    webParity.scalingCensus.mobRows === 4350
      && webParity.scalingCensus.aggroMismatchCount === 0
      && webParity.scalingCensus.chaseMismatchCount === 2
      && webParity.scalingCensus.mismatchCount === 2,
    {
      mobRows: webParity.scalingCensus.mobRows,
      rangeComparisons:
        webParity.scalingCensus.rangeComparisons,
      aggroMismatchCount:
        webParity.scalingCensus.aggroMismatchCount,
      chaseMismatchCount:
        webParity.scalingCensus.chaseMismatchCount,
      mismatches: webParity.scalingCensus.mismatches,
    },
  );
  const passive10567 = webParity.passiveGate.find(
    (entry) => entry.mobId === 10567,
  );
  collector.add(
    'web.ai',
    'web.ai.low-level-passive-gate',
    'Web suppresses Lv1 Mob 10567 via temporary threshold 20 although E104 has no such canonical gate',
    passive10567?.webPassiveWithSelectedLevel === true
      && passive10567?.canonicalE104LowLevelGatePresent === false
      && webParity.passiveGate
        .filter((entry) => entry.mobId !== 10567)
        .every((entry) => entry.webPassiveWithSelectedLevel === false),
    webParity.passiveGate,
  );

  collector.add(
    'web.reward',
    'web.reward.selected-and-correction-vectors',
    'Web resolveKillRewards matches selected no-correction, mid-excess and capped-1.2x actual-row vectors',
    webParity.rewardVectors.every(
      (entry) => entry.theCoreSevenFieldsMatch,
    ),
    webParity.rewardVectors,
  );
  collector.add(
    'web.reward',
    'web.reward.split-53-50-mismatch',
    'Web splitExperienceReward reverses the E164 53/50 f32 boundary: Web skill27/char26 vs original skill26/char27',
    webParity.splitUnderflowBoundary.original.skillDeduct === 26
      && webParity.splitUnderflowBoundary.original.characterDelta === 27
      && webParity.splitUnderflowBoundary.web.skillXp === 27
      && webParity.splitUnderflowBoundary.web.xp === 26,
    webParity.splitUnderflowBoundary,
  );
  collector.add(
    'web.skill',
    'web.skill.rows-701-to-1000-unwrapped',
    'Web progression table preserves 4294967296 on all 300 rows 701..1000 instead of uint32 zero',
    webParity.skillTableAudit.rowCount === 300
      && webParity.skillTableAudit.rowsRetaining4294967296 === 300
      && webParity.skillTableAudit.masteryAtZero.skillLevel === 1
      && webParity.skillTableAudit.masteryAtZero.skillXpRequired === 21,
    webParity.skillTableAudit,
  );
}

export function verifyE180Evidence() {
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
    'all 59 frozen input ids and logical paths are unique',
    INPUT_SPECS.length === 59
      && new Set(INPUT_SPECS.map((spec) => spec.id)).size
        === INPUT_SPECS.length
      && new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size
        === INPUT_SPECS.length,
    {
      count: INPUT_SPECS.length,
      ids: INPUT_SPECS.map((spec) => spec.id),
    },
  );
  if (loaded.size !== INPUT_SPECS.length) {
    const failed = collector.assertions
      .filter((entry) => !entry.pass)
      .map((entry) => entry.id);
    throw new E180ContractError(
      E180_ERROR_CODES.INPUT_DRIFT,
      `frozen input gate failed: ${failed.join(', ')}`,
    );
  }

  const legacyTables = inspectLegacyTables(loaded, collector);
  const valueTables = inspectValueTables(loaded, collector);
  const models = runE180Models({
    mobSamples: legacyTables.mobSamples,
    itemSamples: legacyTables.itemSamples,
    modelRows: valueTables.model.selectedRows,
    statBonusRows: valueTables.statBonus.selectedRows,
    skillLoadedRequirements: valueTables.skillExp.loadedRequirements,
    rawMobRows: legacyTables.rawMobRows,
  });
  addModelAssertions(models, collector);
  const webParity = runWebParityAudit({
    loaded,
    mobSamples: legacyTables.mobSamples,
    itemSamples: legacyTables.itemSamples,
    selectedModelRows: valueTables.model.selectedRows,
    rawMobRows: legacyTables.rawMobRows,
    oracleModels: models,
  });
  addWebAssertions(webParity, collector);

  const assertions = collector.assertions;
  const areas = Object.fromEntries(
    [...new Set(assertions.map((entry) => entry.area))]
      .sort()
      .map((area) => [
        area,
        assertions.filter((entry) => entry.area === area).length,
      ]),
  );
  const modelAssertions = assertions.filter(
    (entry) => entry.area.startsWith('model.'),
  ).length;
  const failedAssertionIds = assertions
    .filter((entry) => entry.pass !== true)
    .map((entry) => entry.id);
  const verification = {
    assertionsCount: assertions.length,
    passedAssertions: assertions.length - failedAssertionIds.length,
    failedAssertions: failedAssertionIds.length,
    failedAssertionIds,
    uniqueAssertionIds: new Set(
      assertions.map((entry) => entry.id),
    ).size,
    staticAssertions: assertions.length - modelAssertions,
    modelAssertions,
    areas,
    assertions,
  };

  return {
    status: 'static-actual-table-oracle-and-web-parity-verified',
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
      selectedSamples: {
        mobs: legacyTables.mobSamples,
        items: legacyTables.itemSamples,
      },
      tableGeometry: {
        legacy: legacyTables.geometry,
        model: valueTables.model.file,
        expGuideline: {
          headers: valueTables.expGuideline.headers,
          physicalLines: valueTables.expGuideline.physicalLines,
          dataRows: valueTables.expGuideline.dataRows,
          selectedRows: valueTables.expGuideline.selectedRows,
        },
        skillExp: {
          headers: valueTables.skillExp.headers,
          physicalLines: valueTables.skillExp.physicalLines,
          dataRows: valueTables.skillExp.dataRows,
          selectedRows: valueTables.skillExp.selectedRows,
          rows701To1000Raw4294967296:
            valueTables.skillExp.rows701To1000Raw4294967296,
          rows701To1000LoadedZero:
            valueTables.skillExp.rows701To1000LoadedZero,
        },
        statBonus: {
          headers: valueTables.statBonus.headers,
          physicalLines: valueTables.statBonus.physicalLines,
          dataRows: valueTables.statBonus.dataRows,
          selectedRows: valueTables.statBonus.selectedRows.map(
            (row) => row && {
              line: row.line,
              stat: row.stat,
              str_range_max_dam: row.values.str_range_max_dam,
              dex_range_min_dam: row.values.dex_range_min_dam,
            },
          ),
        },
        hp: valueTables.hp,
      },
      scalingSentinels: legacyTables.scalingSentinels,
      selectedModelRows: valueTables.model.selectedRows,
    },
    modelEvidence: {
      constants: jsonValue(MODEL_CONSTANTS),
      models,
      deltaMatrix: jsonValue(DELTA_MATRIX),
    },
    webParity,
    verification,
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

export const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E180-I01',
    priority: 'P0',
    requirement:
      'Use E120 get_npc_damage as the NPC damage authority: trunc(f32(0.02)*weaponDamage*level) + trunc(f32(0.01)*handDamage*statBonus); do not substitute Web 0.08 scaling or Math.round.',
    acceptance:
      'Actual-row unarmed vectors 94/105, 103/111, 103/116 and drop-row weapon vectors 94/105, 109/119, 125/143 pass.',
  }),
  Object.freeze({
    id: 'E180-I02',
    priority: 'P0',
    requirement:
      'Keep NPC weapon binding explicitly staged: do not treat a drop row as equipped until active_weapon/group materialization is evidenced; inject the Item row only behind the closed runtime adapter.',
    acceptance:
      'Mob rows remain active_weapon=0 in evidence while weapon-term arithmetic is tested through explicit candidate input.',
  }),
  Object.freeze({
    id: 'E180-I03',
    priority: 'P0',
    requirement:
      'Apply f32 stores at attackable attackerPart, target part and total; preserve 3 and 5.5242719650268555 floors and keep empty-entity 15 separate.',
    acceptance:
      'Selected pair values are 6.150000095367432, 7.950000286102295, 13.800000190734863 and 24.600000381469727.',
  }),
  Object.freeze({
    id: 'E180-I04',
    priority: 'P0',
    requirement:
      'Apply f32 to MET scaling and retain the inclusive <= squared-distance boundary; compare all actual Mob rows, not just samples.',
    acceptance:
      'Selected ranges 110/352/440/506 pass and Mob 90204/90205 chase values become 142.8000030517578 and 145.60000610351562.',
  }),
  Object.freeze({
    id: 'E180-I05',
    priority: 'P0',
    requirement:
      'Remove or isolate the Web lowLevelPassiveThreshold=20 rule: the audited E104 aggro chain has no level-based passive gate.',
    acceptance:
      'Mob 10567 Lv1 is not suppressed by the canonical aggro range gate unless a new original-runtime proof closes E104-R02.',
  }),
  Object.freeze({
    id: 'E180-I06',
    priority: 'P0',
    requirement:
      'Evaluate skill split with f32(0.01) multiplication and truncation, not division by exact 100; retain uint32 imul input semantics.',
    acceptance:
      'totalExp=53, skillPortion=50 yields skillDeduct=26 and characterDelta=27.',
  }),
  Object.freeze({
    id: 'E180-I07',
    priority: 'P1',
    requirement:
      'Store skill_exp rows 701..1000 as uint32 zero after loading 4294967296; expose internal totalSkillLevel and per-level skillExp separately from UI display labels.',
    acceptance:
      'Requirements at levels 0/1/699/700/999/1000 are 21/31/3900278946/0/0/0 and reaching 1000 clears requirement/current.',
  }),
  Object.freeze({
    id: 'E180-I08',
    priority: 'P1',
    requirement:
      'Do not promote Web armor=round(rawAC*0.05), delay=clamp(round(rawByte*20),1000,4000), or default-target attackable ranges into original truth.',
    acceptance:
      'Parity tests continue to report armor 5/5/6, delay 1760/1760/2000 and fallback ranges 10.15/17.8/28.6 as temporary divergences.',
  }),
  Object.freeze({
    id: 'E180-I09',
    priority: 'P1',
    requirement:
      'Keep Item.attack_range*20 sensitivity separate from base attackable vectors until active weapon mode/group wiring is evidenced.',
    acceptance:
      'The 2000 sensitivity vector 707.9500122070312 is present and marked excludedFromBaseOracle=true.',
  }),
  Object.freeze({
    id: 'E180-I10',
    priority: 'P1',
    requirement:
      'Treat all E180 residuals as open runtime/static boundaries until replay/x87 evidence closes them; no product or scorecard change may claim runtime bit-exactness.',
    acceptance:
      'All ten residual entries retain status=open and staticOnly/runtimeClaim=false hold.',
  }),
]);

function selectedSampleEvidence(evidence) {
  return {
    mobs: evidence.staticEvidence.selectedSamples.mobs.map((mob) => ({
      mobId: mob.mobId,
      physicalIndex: mob.physicalIndex,
      recordOffset: mob.recordOffset,
      state: mob.state,
      recordSha256: mob.recordSha256,
      normalized: mob.normalized,
      raw: mob.raw,
      rawBytesHex: mob.rawBytesHex,
      selection: mob.selection,
    })),
    items: evidence.staticEvidence.selectedSamples.items.map((item) => ({
      itemId: item.itemId,
      physicalIndex: item.physicalIndex,
      recordOffset: item.recordOffset,
      state: item.state,
      recordSha256: item.recordSha256,
      normalized: item.normalized,
      raw: item.raw,
      rawBytesHex: item.rawBytesHex,
      selection: item.selection,
    })),
  };
}

function buildSchemaDocument(evidence) {
  const models = evidence.modelEvidence.models;
  const web = evidence.webParity;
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
    oracleContract: {
      frozenInputs: INPUT_SPECS.length,
      mobRows: evidence.staticEvidence.tableGeometry.legacy.mob.activeRows,
      itemRows: evidence.staticEvidence.tableGeometry.legacy.item.activeRows,
      selectedMobs: SELECTED_MOB_IDS.length,
      selectedItems: SELECTED_ITEM_IDS.length,
      selectedModels: SELECTED_MODEL_IDS.length,
      selectedStats: SELECTED_STAT_VALUES.length,
      deltaMatrixRows: DELTA_MATRIX.length,
      modelAssertions: evidence.verification.modelAssertions,
      implementationRequirements: IMPLEMENTATION_REQUIREMENTS.length,
      residualCount: RESIDUALS.length,
    },
    objectiveEvidence: {
      attackablePairs: models.rangePairs.length,
      damageCases: models.damageCases.length,
      hpBoundaryCases: models.hpCases.length,
      killRewardVectors: models.experienceCases.length,
      skillRequirementVectors: models.skillRequirementCases.length,
      skillApplyVectors: models.skillApplyCases.length,
      splitBoundary: {
        totalExp: 53,
        skillPortion: 50,
        originalSkillDeduct:
          models.splitUnderflowBoundary.model.skillDeduct,
        originalCharacterDelta:
          models.splitUnderflowBoundary.model.characterDelta,
      },
    },
    webParityContract: {
      currentWebDamageVectors: web.combatSamples.map((entry) => ({
        mobId: entry.mobId,
        attackMin: entry.currentWeb.attackMin,
        attackMax: entry.currentWeb.attackMax,
        originalUnarmed: entry.originalUnarmed,
        originalWithDropRowWeapon:
          entry.originalWithDropRowWeapon,
      })),
      attackableBitExactCount:
        web.attackablePairs.filter((entry) => entry.bitExact).length,
      attackableFloat32MatchCount:
        web.attackablePairs.filter(
          (entry) => entry.float32ValueMatches,
        ).length,
      scalingMismatchCount: web.scalingCensus.mismatchCount,
      lowLevelPassiveTemporaryThreshold:
        MOB_AI_RULES.lowLevelPassiveThreshold,
      split53Portion50Web: {
        skillXp: web.splitUnderflowBoundary.web.skillXp,
        xp: web.splitUnderflowBoundary.web.xp,
      },
      skillRows701To1000Retaining4294967296:
        web.skillTableAudit.rowsRetaining4294967296,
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
  const models = evidence.modelEvidence.models;
  const selected = selectedSampleEvidence(evidence);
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
      routes: [...ROUTES],
      conclusion:
        'B-partial actual-table combat numeric oracle and current Web parity audit; static table geometry, exact binary-f32 vectors and Web source regressions are pinned, while runtime/x87, active weapon selection, scheduling, armor and replay remain open.',
      included: [
        'Mob.frm/Mob.MYD selected rows and all-row scaling census',
        'Item.frm/Item.MYD selected weapon rows',
        'model.dat selected rows and attackable distance',
        'stat_bonus, exp_guideline and skill_exp loaded rows',
        'E104/E109/E120/E128/E153/E154/E164/E83/E84 delta exclusions',
        'current Web model-ranges, mob-ai and gameplay-engine parity',
      ],
      excluded: [
        'product code or canonical data modification',
        'live service, database, network, SSH or client replay',
        'x87 bit-exact runtime claim',
        'active weapon runtime binding',
        'PC combat/random stream rederivation',
        'skill effect table rederivation',
        'scorecard, shared index, version, Git and GitHub updates',
      ],
    },
    deltaMatrix: jsonValue(DELTA_MATRIX),
    sourcePins: {
      files: evidence.inputs,
      tableGeometry: evidence.staticEvidence.tableGeometry,
      selectedModelRows: evidence.staticEvidence.selectedModelRows,
      selectedSamples: selected,
      scalingSentinels: evidence.staticEvidence.scalingSentinels,
    },
    formulas: {
      npcDamage:
        'weaponTerm=trunc(f32(0.02)*(weaponDamage*level)); baseTerm=trunc(f32(0.01)*(handDamage*statBonus)); total=weaponTerm+baseTerm',
      attackableDistance:
        'attackerPart=f32(f32(activeWeaponRange+modelAttack)*attackerHeight/100); targetPart=max(3,f32(targetHeight*modelStruck/100)); total=max(5.5242719650268555,f32(attackerPart+targetPart))',
      metScaling:
        'f32(f32(100+1.5*MET)*rawRange/100); boundary distanceSquared<=scaledRange^2',
      hpDamage:
        'hpAfter=max(0,hp+delta); returnValue=(hpAfter===0); overkill=max(0,hpAfter-(hp+delta))',
      expReward:
        'E83 f64 npc/proper curves; f32(1.2/0.5/1.4) correction; truncate rate/bonus; low-level<=10 x2',
      skillSplit:
        'imul(skillPortion,totalExp)*f32(0.01)+0.5 trunc; character=total-skill',
      skillRequirement:
        'loaded uint32 skill_exp row clamp(totalSkillLevel+1,1,1000); rows 701..1000 raw 4294967296 load as 0',
    },
    actualTableOracle: {
      attackableDistance: models.rangePairs,
      weaponRangeSensitivity: models.weaponRangeSensitivity,
      scaling: models.scalingCases,
      inclusiveBoundaries: models.boundaryCases,
      damage: models.damageCases,
      hpAndDeath: models.hpCases,
      experienceAndCorrection: models.experienceCases,
      skillSplitBoundary: models.splitUnderflowBoundary,
      skillRequirements: models.skillRequirementCases,
      skillApply: models.skillApplyCases,
    },
    webParityAudit: {
      sourceDeclarations: evidence.webParity.sourceDeclarations,
      sourceAnchors: evidence.webParity.sourceAnchors,
      modelTableAudit: evidence.webParity.modelTableAudit,
      attackablePairs: evidence.webParity.attackablePairs,
      combatSamples: evidence.webParity.combatSamples,
      selectedScaling: evidence.webParity.selectedScaling,
      scalingCensus: evidence.webParity.scalingCensus,
      passiveGate: evidence.webParity.passiveGate,
      rewardVectors: evidence.webParity.rewardVectors,
      splitUnderflowBoundary:
        evidence.webParity.splitUnderflowBoundary,
      skillTableAudit: evidence.webParity.skillTableAudit,
    },
    findings: [
      {
        id: 'E180-F01',
        severity: 'P0',
        summary:
          'Current Web NPC damage is materially wrong: selected unarmed rows return 8/8, 8/9, 8/9 versus actual-table 94/105, 103/111, 103/116; even injected actual weapons return 8/9, 15/17, 31/37 versus 94/105, 109/119, 125/143.',
        evidence: [
          'model.damage.*',
          'web.combat.10567',
          'web.combat.10288',
          'web.combat.10387',
        ],
      },
      {
        id: 'E180-F02',
        severity: 'P0',
        summary:
          'Attackable distance returns double values and temporary default-target ranges; all four actual pairs fail bit-identical equality and 10567->10288 even rounds to the adjacent f32 (7.949999809265137 vs 7.950000286102295).',
        evidence: [
          'model.attackable.*',
          'web.attackable.*',
        ],
      },
      {
        id: 'E180-F03',
        severity: 'P0',
        summary:
          'Selected integer scaling vectors match, but a full 4,350-row audit finds two actual chase mismatches: Mob 90204 51@MET120 and Mob 90205 52@MET120.',
        evidence: [
          'model.range.raw-scaling-mismatch-census',
          'web.range.full-table-scaling-census',
        ],
      },
      {
        id: 'E180-F04',
        severity: 'P0',
        summary:
          'Web lowLevelPassiveThreshold=20 suppresses Lv1 Mob 10567; E104 canonical aggro chain has no such level gate.',
        evidence: [
          'web.source.lowLevelPassiveThreshold',
          'web.ai.low-level-passive-gate',
        ],
      },
      {
        id: 'E180-F05',
        severity: 'P0',
        summary:
          'Mob 10567 HP100 actual damage 94/100/105 pins remaining HP 6/0/0, lethal return 0/1/1 and overkill 0/0/5.',
        evidence: ['model.hp.*'],
      },
      {
        id: 'E180-F06',
        severity: 'P0',
        summary:
          'Selected matching-level and correction reward vectors match Web, but the E164 53/50 f32 split is reversed in Web: Web skill27/char26 versus original skill26/char27.',
        evidence: [
          'web.reward.selected-and-correction-vectors',
          'web.reward.split-53-50-mismatch',
        ],
      },
      {
        id: 'E180-F07',
        severity: 'P1',
        summary:
          'Web preserves 4294967296 in skill_exp-derived rows 701..1000 instead of wrapping to uint32 zero; internal total level 0 vs UI mastery level 1 naming stays open.',
        evidence: ['web.skill.rows-701-to-1000-unwrapped'],
      },
      {
        id: 'E180-F08',
        severity: 'P1',
        summary:
          'Web armor 5/5/6, attack delays 1760/1760/2000ms and default-target attackable ranges are temporary heuristics and must not be attributed to the original.',
        evidence: [
          'web.combat.*',
          'web.source.mobArmorScale',
          'web.source.mobDelayScale',
        ],
      },
    ],
    implementationRequirements: jsonValue(IMPLEMENTATION_REQUIREMENTS),
    acceptanceVectors: {
      unarmedDamage: [
        { mobId: 10567, min: 94, max: 105 },
        { mobId: 10288, min: 103, max: 111 },
        { mobId: 10387, min: 103, max: 116 },
      ],
      dropRowWeaponDamage: [
        { mobId: 10567, itemId: 10799, min: 94, max: 105 },
        { mobId: 10288, itemId: 10741, min: 109, max: 119 },
        { mobId: 10387, itemId: 11130, min: 125, max: 143 },
      ],
      attackableDistance: models.rangePairs.map((entry) => ({
        id: entry.id,
        value: entry.model.value,
      })),
      aggroChase: {
        '10567': { aggro: 110, chase: 352 },
        '10288': { aggro: 110, chase: 440 },
        '10387': { aggro: 110, chase: 506 },
        '90204-chase-f32': 142.8000030517578,
        '90205-chase-f32': 145.60000610351562,
      },
      hp100: {
        damage94: { hpAfter: 6, lethal: false, overkill: 0 },
        damage100: { hpAfter: 0, lethal: true, overkill: 0 },
        damage105: { hpAfter: 0, lethal: true, overkill: 5 },
      },
      rewardTotals: models.experienceCases.map((entry) => ({
        id: entry.id,
        rawXp: entry.model.rawXp,
        properXp: entry.model.properXp,
        correctedXp: entry.model.correctedXp,
        totalXp: entry.model.totalXp,
        xp: entry.model.xp,
        skillXp: entry.model.skillXp,
      })),
      split53Portion50: {
        original: { skillXp: 26, xp: 27 },
        currentWeb: { skillXp: 27, xp: 26 },
      },
      skillRequirements: {
        '0': 21,
        '1': 31,
        '699': 3900278946,
        '700': 0,
        '999': 0,
        '1000': 0,
      },
    },
    explicitNonClaims: [
      'No claim that live x87 80-bit intermediates or control-word behavior match this static f32 oracle.',
      'No claim that selected drop-row weapons are the NPC runtime active weapon; active_weapon=0 for all selected Mob rows.',
      'No claim that Item.attack_range*20 is the base attackable range for the selected NPCs.',
      'No claim that Web armor, delay or fallback-target formulas are original rules.',
      'No claim that Web mastery labels represent original internal totalSkillLevel.',
      'No claim that runtime level roll, craft state, zone/camp modifiers, party/war EXP, RNG streams or packet replay have been observed.',
      'No claim that E104/E109/E120/E128/E153/E154/E164/E83/E84 formulas were rederived or superseded.',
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
    staticEvidence: evidence.staticEvidence,
    modelEvidence: evidence.modelEvidence,
    webParity: evidence.webParity,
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
      'E180-R01..E180-R10 remain open; actual-table static vectors and Web source parity do not close live x87, weapon binding/range semantics, scheduler, armor, level RNG, craft, modifier or replay behavior.',
  };
}

function buildManifest(evidence, files) {
  const roles = {
    'schema.json':
      'canonical E180 schema, oracle counts, Web parity summary and open boundaries',
    'contract.json':
      'frozen delta matrix, actual-row oracle, Web divergence findings, requirements and acceptance vectors',
    'evidence.json':
      'canonical input/table/record pins, pure models, Web parity probes and assertion evidence',
    'residuals.json': 'canonical E180-R01..E180-R10 all-open residual register',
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
      frozenInputs: INPUT_SPECS.length,
      mobRows: evidence.staticEvidence.tableGeometry.legacy.mob.activeRows,
      itemRows: evidence.staticEvidence.tableGeometry.legacy.item.activeRows,
      selectedMobs: SELECTED_MOB_IDS.length,
      selectedItems: SELECTED_ITEM_IDS.length,
      selectedModels: SELECTED_MODEL_IDS.length,
      attackablePairs: evidence.modelEvidence.models.rangePairs.length,
      damageCases: evidence.modelEvidence.models.damageCases.length,
      hpCases: evidence.modelEvidence.models.hpCases.length,
      rewardVectors:
        evidence.modelEvidence.models.experienceCases.length,
      scalingMismatches:
        evidence.webParity.scalingCensus.mismatchCount,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter(
        (entry) => entry.status === 'open',
      ).length,
    },
    oracleSummary: {
      unarmedDamage: {
        '10567': { min: 94, max: 105 },
        '10288': { min: 103, max: 111 },
        '10387': { min: 103, max: 116 },
      },
      weaponDamage: {
        '10567+10799': { min: 94, max: 105 },
        '10288+10741': { min: 109, max: 119 },
        '10387+11130': { min: 125, max: 143 },
      },
      attackableDistance: {
        '10567->10567': 6.150000095367432,
        '10567->10288': 7.950000286102295,
        '10288->10567': 13.800000190734863,
        '10387->10567': 24.600000381469727,
      },
      split53Portion50: {
        original: { skillXp: 26, xp: 27 },
        currentWeb: { skillXp: 27, xp: 26 },
      },
      runtimeClaim: false,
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

export function createBundle(evidence = verifyE180Evidence()) {
  assertAllAssertionsPassed(evidence.verification.assertions);
  const documents = {
    'schema.json': buildSchemaDocument(evidence),
    'contract.json': buildContractDocument(evidence),
    'evidence.json': buildEvidenceDocument(evidence),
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
      if (!buffer) throw new Error(`E180 bundle missing ${name}`);
      return [name, buffer];
    }),
  );
  const bundle = {
    evidence,
    schemaDocument: documents['schema.json'],
    contractDocument: documents['contract.json'],
    evidenceDocument: documents['evidence.json'],
    residualsDocument: documents['residuals.json'],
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
    throw new Error('E180 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E180 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E180 manifest self-exclusion mismatch');
  }
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E180 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`E180 bundle invalid buffer ${name}`);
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
      throw new Error(`E180 manifest pin mismatch for ${name}`);
    }
  }
  const scriptPin = filePin(fs.readFileSync(scriptPath));
  if (
    manifest.script?.bytes !== scriptPin.bytes
    || manifest.script?.lines !== scriptPin.lines
    || manifest.script?.sha256 !== scriptPin.sha256
  ) {
    throw new Error('E180 manifest script pin mismatch');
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
    'E180 manifest input pins',
  );
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions
      !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds
      !== evidence.verification.assertionsCount
  ) {
    throw new Error('E180 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E180 residuals must all stay open');
  }
  if (
    evidence.staticOnly !== true
    || evidence.runtimeClaim !== false
    || evidence.readonlyBoundary?.runtimeClaimed !== false
    || bundle.contractDocument.scope?.conclusion
      !== 'B-partial actual-table combat numeric oracle and current Web parity audit; static table geometry, exact binary-f32 vectors and Web source regressions are pinned, while runtime/x87, active weapon selection, scheduling, armor and replay remain open.'
    || bundle.schemaDocument.boundary?.runtimeClaim !== false
    || bundle.schemaDocument.boundary?.staticOnly !== true
  ) {
    throw new Error('E180 public/static boundary mismatch');
  }
  const geometry = evidence.staticEvidence.tableGeometry;
  const models = evidence.modelEvidence.models;
  const web = evidence.webParity;
  if (
    INPUT_SPECS.length !== 59
    || geometry.legacy.mob.recordLength !== 1990
    || geometry.legacy.mob.columnCount !== 124
    || geometry.legacy.mob.physicalRows !== 4350
    || geometry.legacy.mob.activeRows !== 4350
    || geometry.legacy.item.recordLength !== 882
    || geometry.legacy.item.columnCount !== 97
    || geometry.legacy.item.physicalRows !== 11761
    || geometry.legacy.item.activeRows !== 11761
    || geometry.model.count !== 131
    || models.rangePairs.length !== 4
    || models.damageCases.length !== 3
    || models.hpCases.length !== 3
    || models.experienceCases.length !== 5
    || models.skillRequirementCases.length !== 6
    || models.skillApplyCases.length !== 3
    || models.rawScalingMismatchCandidates.length !== 2
    || web.attackablePairs.length !== 4
    || web.attackablePairs.some(
      (entry) => entry.bitExact !== false
        || entry.float32ValueMatches
          !== (entry.id !== '10567->10288'),
    )
    || web.combatSamples.length !== 3
    || web.combatSamples.some(
      (entry) => entry.currentMatchesUnarmed !== false
        || entry.injectedWeaponMatchesOriginal !== false,
    )
    || web.scalingCensus.mobRows !== 4350
    || web.scalingCensus.mismatchCount !== 2
    || web.rewardVectors.some(
      (entry) => entry.theCoreSevenFieldsMatch !== true,
    )
    || web.splitUnderflowBoundary.original.skillDeduct !== 26
    || web.splitUnderflowBoundary.web.skillXp !== 27
    || web.skillTableAudit.rowsRetaining4294967296 !== 300
    || DELTA_MATRIX.length !== 9
    || IMPLEMENTATION_REQUIREMENTS.length !== 10
    || RESIDUALS.length !== 10
  ) {
    throw new Error('E180 evidence census mismatch');
  }
  if (
    bundle.schemaDocument.oracleContract?.frozenInputs !== 59
    || bundle.schemaDocument.oracleContract?.selectedMobs !== 3
    || bundle.schemaDocument.oracleContract?.selectedItems !== 3
    || bundle.schemaDocument.oracleContract?.deltaMatrixRows !== 9
    || bundle.schemaDocument.objectiveEvidence?.attackablePairs !== 4
    || bundle.schemaDocument.objectiveEvidence?.damageCases !== 3
    || bundle.schemaDocument.objectiveEvidence?.hpBoundaryCases !== 3
    || bundle.schemaDocument.objectiveEvidence?.killRewardVectors !== 5
    || bundle.schemaDocument.webParityContract
      ?.scalingMismatchCount !== 2
    || bundle.schemaDocument.webParityContract
      ?.attackableBitExactCount !== 0
    || bundle.schemaDocument.webParityContract
      ?.attackableFloat32MatchCount !== 3
  ) {
    throw new Error('E180 schema summary mismatch');
  }
  if (
    !Array.isArray(bundle.contractDocument.deltaMatrix)
    || bundle.contractDocument.deltaMatrix.some(
      (entry) => entry.rederived !== false,
    )
    || blobContainsRuntimeClaim(bundle.contractDocument) === true
  ) {
    throw new Error('E180 delta or non-claim boundary mismatch');
  }
}

function blobContainsRuntimeClaim(value) {
  if (Array.isArray(value)) {
    return value.some(blobContainsRuntimeClaim);
  }
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, entry]) => {
    if (
      (key === 'runtimeClaim' || key === 'runtimeClaimed')
      && entry === true
    ) {
      return true;
    }
    return blobContainsRuntimeClaim(entry);
  });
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
  const models = evidence.modelEvidence.models;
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
      frozenInputs: INPUT_SPECS.length,
      mobRows: evidence.staticEvidence.tableGeometry.legacy.mob.activeRows,
      itemRows: evidence.staticEvidence.tableGeometry.legacy.item.activeRows,
      selectedMobs: SELECTED_MOB_IDS.length,
      selectedItems: SELECTED_ITEM_IDS.length,
      selectedModels: SELECTED_MODEL_IDS.length,
      attackablePairs: models.rangePairs.length,
      damageCases: models.damageCases.length,
      hpCases: models.hpCases.length,
      rewardVectors: models.experienceCases.length,
      scalingMismatches:
        evidence.webParity.scalingCensus.mismatchCount,
    },
    oracleSummary: {
      unarmedDamage: {
        '10567': [94, 105],
        '10288': [103, 111],
        '10387': [103, 116],
      },
      weaponDamage: {
        '10567+10799': [94, 105],
        '10288+10741': [109, 119],
        '10387+11130': [125, 143],
      },
      attackableDistance: Object.fromEntries(
        models.rangePairs.map((entry) => [
          entry.id,
          entry.model.value,
        ]),
      ),
      split53Portion50: {
        original: { skillXp: 26, xp: 27 },
        currentWeb: { skillXp: 27, xp: 26 },
      },
      scalingMismatchMobs: evidence.webParity.scalingCensus.mismatches.map(
        (entry) => entry.mobId,
      ),
    },
    boundary: {
      runtimeClaimed: false,
      activeWeaponBinding: 'open',
      activeWeaponRange: 'open',
      x87Runtime: 'open',
      delayScheduling: 'open',
      armorRuntime: 'open',
      levelSelectionRng: 'open',
      craftInstance: 'open',
      runtimeReplay: 'open',
    },
    residualSummary: {
      count: RESIDUALS.length,
      allOpen: true,
      ids: RESIDUALS.map((entry) => entry.id),
    },
  };
}

export function verifyE180OutputArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const evidence = verifyE180Evidence();
  const bundle = createBundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeE180Artifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const firstEvidence = verifyE180Evidence();
  const firstBundle = createBundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyE180Evidence();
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
    '  --verify       verify frozen inputs, actual Mob/Item/model/growth rows, oracle models, Web parity and exact five-file output',
    '  --write        double-write the exact five-file E180 set and byte-read back both passes',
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
      ? writeE180Artifacts({ outputDirectory })
      : verifyE180OutputArtifacts({ outputDirectory });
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

