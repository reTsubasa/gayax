#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  Elf32Image,
  SECTION_SPECS,
  assertAllAssertionsPassed,
  canonicalize,
  countLines,
  decodeFunction,
  decodeInstruction,
  filePin,
  sha256,
  stableJson,
} from './verify-e161-mob-rail-path-patrol-residuals.mjs';

export {
  Elf32Image,
  SECTION_SPECS,
  assertAllAssertionsPassed,
  canonicalize,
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

export const WORK_ITEM = 'E164';
export const ISSUE = null;
export const ROUND_INDEX = 141;
export const ROUND_DATE = '2026-12-19';
export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const STATUS = 'B-partial';

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e164-combat-growth-chain-static';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e164-combat-growth-chain-static.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e164-combat-growth-chain-static.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-141-RR-11-E164-战斗施法伤害经验技能成长全链静态闭环.md';

export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e164-combat-growth-chain-static',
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
  'gayax-e164-combat-growth-chain-static-schema-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e164-combat-growth-chain-static-contract-v1';
export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e164-combat-growth-chain-static-evidence-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e164-combat-growth-chain-static-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e164-combat-growth-chain-static-manifest-v1';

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
    id: 'e102_script',
    role: 'frozen-e102-verifier',
    logicalPath: 'gayax-web/scripts/verify-input-shortcuts-contract.mjs',
    bytes: 114_083,
    lines: 2_560,
    sha256:
      '3fc6991b5624ab4570da83ccd1c218c7af8f08f26c898bc78c1574d05932536b',
  }),
  Object.freeze({
    id: 'e102_evidence',
    role: 'frozen-e102-input-shortcut-evidence',
    logicalPath:
      'gayax-web/output/reverse-e102-input-shortcuts/evidence.json',
    bytes: 198_695,
    lines: 6_890,
    sha256:
      '0025e678acde5665d4056d4956726c86d635e4d6d07ea7b7ca558864514c92dd',
  }),
  Object.freeze({
    id: 'e102_contract',
    role: 'frozen-e102-input-shortcut-contract',
    logicalPath:
      'gayax-web/output/reverse-e102-input-shortcuts/input-shortcuts-contract.json',
    bytes: 70_469,
    lines: 3_334,
    sha256:
      'acff5abe09a3191fa036cb15dc4c5abec1a382bf75dcb3a714f0184a4c042107',
  }),
  Object.freeze({
    id: 'e102_event_contract',
    role: 'frozen-e102-input-event-focus-contract',
    logicalPath:
      'gayax-web/output/reverse-e102-input-shortcuts/input-event-focus-contract.json',
    bytes: 23_510,
    lines: 882,
    sha256:
      '98c077016c5e76b05464b6d8e6938910684796282a88b2644eec299ec5aba26b',
  }),
  Object.freeze({
    id: 'e102_report',
    role: 'frozen-e102-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-53-RR-03-E102-输入系统快捷键与Space生产者合同逆向.md',
    bytes: 29_729,
    lines: 470,
    sha256:
      'ea1a1f445940eca92aad656934b3d7b84b30ded54f7692b27da56897dcbb0b52',
  }),
  Object.freeze({
    id: 'e83_script',
    role: 'frozen-e83-verifier',
    logicalPath: 'gayax-web/scripts/verify-experience-growth-contract.mjs',
    bytes: 53_935,
    lines: 952,
    sha256:
      '06fbcfee3c7b0ce626aac94eb6bef8a7eb182200bf03ebbeb7f7c815a9ab4f77',
  }),
  Object.freeze({
    id: 'e83_evidence',
    role: 'frozen-e83-growth-evidence',
    logicalPath: 'gayax-web/output/reverse-e83-growth/evidence.json',
    bytes: 74_032,
    lines: 3_231,
    sha256:
      '539f4fe5749eb36b5b719c44be9184038ffca45442d87067fa77126574e27757',
  }),
  Object.freeze({
    id: 'e83_report',
    role: 'frozen-e83-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-31-RR-W005B-E83-人物经验技能经验升级公式逆向.md',
    bytes: 23_469,
    lines: 414,
    sha256:
      '0a4e50854ebb7f108749efce18433757e2149b07558153b51647ad25fb8319ae',
  }),
  Object.freeze({
    id: 'e128_script',
    role: 'frozen-e128-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e128-damage-hp-death-resource-static.mjs',
    bytes: 213_994,
    lines: 6_269,
    sha256:
      'e43adf7b8116c0826d9b4363a167021759a9f3bd8b8da97983c4c3b270d5e4f7',
  }),
  Object.freeze({
    id: 'e128_contract',
    role: 'frozen-e128-damage-hp-death-contract',
    logicalPath:
      'gayax-web/output/reverse-e128-damage-hp-death-resource-static/contract.json',
    bytes: 130_463,
    lines: 4_233,
    sha256:
      '9ccad14f84c27012c8b74fc6cc0798d55d6df4b4c72127175bcb553d8c422cb5',
  }),
  Object.freeze({
    id: 'e128_evidence',
    role: 'frozen-e128-damage-hp-death-evidence',
    logicalPath:
      'gayax-web/output/reverse-e128-damage-hp-death-resource-static/evidence.json',
    bytes: 338_828,
    lines: 10_518,
    sha256:
      'a45064c870c9f2d693d45b5e5b9445c69fab2857198b49b2ea34b53cf92ae58e',
  }),
  Object.freeze({
    id: 'e128_residuals',
    role: 'frozen-e128-damage-hp-death-residuals',
    logicalPath:
      'gayax-web/output/reverse-e128-damage-hp-death-resource-static/residuals.json',
    bytes: 7_135,
    lines: 131,
    sha256:
      'ad12970d01ec2f30de2a504a80b031bfeeab32f0a467b8dd4466fdde107f29c9',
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
    id: 'e158_script',
    role: 'frozen-e158-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e158-shortcut-layout-boundary.mjs',
    bytes: 169_024,
    lines: 4_807,
    sha256:
      '6d64dd92b999decb24963ae9080ad5f1299f0b242843cec382a15bc52b8cd948',
  }),
  Object.freeze({
    id: 'e158_contract',
    role: 'frozen-e158-shortcut-layout-contract',
    logicalPath:
      'gayax-web/output/reverse-e158-shortcut-layout-boundary/contract.json',
    bytes: 199_449,
    lines: 7_542,
    sha256:
      'b4eca267d9c75289a472a904e87dfcf9d039b486f12bde3be2ac51f33eca4dd0',
  }),
  Object.freeze({
    id: 'e158_evidence',
    role: 'frozen-e158-shortcut-layout-evidence',
    logicalPath:
      'gayax-web/output/reverse-e158-shortcut-layout-boundary/evidence.json',
    bytes: 220_912,
    lines: 6_937,
    sha256:
      '8b26517efb2799259a50508f12c25c1c5ba5fc6b100d660862d270ff12e6b5a6',
  }),
  Object.freeze({
    id: 'e158_residuals',
    role: 'frozen-e158-shortcut-layout-residuals',
    logicalPath:
      'gayax-web/output/reverse-e158-shortcut-layout-boundary/residuals.json',
    bytes: 6_492,
    lines: 136,
    sha256:
      'd3409e4417640faf7ba4cc3568132b56b9d31f3316d495256e8529716a0431c2',
  }),
  Object.freeze({
    id: 'e158_report',
    role: 'frozen-e158-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-136-RR-16-E158-快捷栏独立结构边界与跨槽别名纠偏静态闭环.md',
    bytes: 12_809,
    lines: 172,
    sha256:
      'd2680c76eddc5f4eb87d54b7e721d3ee2e9c5bb1fe219720a36e251d267fa296',
  }),
  Object.freeze({
    id: 'e161_script',
    role: 'frozen-e161-verifier-and-decoder',
    logicalPath:
      'gayax-web/scripts/verify-e161-mob-rail-path-patrol-residuals.mjs',
    bytes: 176_885,
    lines: 5_085,
    sha256:
      '9d41ef692e334f98067fbd781320c4e57eca2a17c86244d7611b560cc5395b03',
  }),
]);

export const FUNCTION_SPECS = Object.freeze([
  ['heartbeat', 0x080632b0, 419, 420, '9890d98523ecbc27c76997b7914bafc0c1fea168b8ab9e687d5fdd461d16a481'],
  ['perform_cast', 0x080a3a74, 23, 24, '2412b331329264ad485ace2433849d5967cf232541f1d1faeef10ea954ea27bb'],
  ['perform_bullet', 0x08100d00, 410, 412, '3da26f42d412eceff944c81a4f9a94cb4deb0cd2a7599c72ac7d654db489d20c'],
  ['perform_recast', 0x08117f14, 370, 372, 'b57f256b398d1c7020f985622076d441d5825f29b99e08be4b0db4d7cbd6610d'],
  ['cast_body', 0x080a3004, 2574, 2576, '0cbc6adef2ebc53388bbabf888762bbe55b686a7e7d2f395bbab778039f72e7a'],
  ['DoUpItemCast', 0x080a3f1c, 2360, 2360, 'afc62646b5dfad4672e402d0048a15428e8c014f65f5878cd30ca8e1faef45d2'],
  ['DoUpStartCast', 0x080a4854, 2740, 2740, '8763e9e256ac67d8748890c00bcf82bd616e9a99e683356632d3f5c3821942f2'],
  ['DoUpStartCraft', 0x0812983c, 482, 484, '118dd24c8c6f1ff89c3ca8ef1ad3578312aeea5aa29e01966caa753f40d180ce'],
  ['interpret_single', 0x08068820, 9544, 9544, '25d6e7bc02cb7a855fa7511e8b914d71239b462057404c7e93bec75e93e60198'],
  ['is_valid_slotno', 0x080cda58, 307, 308, '1dc2f83d9d723289e7e5efaaa96d822ef81dd39b53bfba056af5f9210bdd65ac'],
  ['get_items_idx', 0x081159cc, 408, 408, 'c0247d9306252bfff65ed5f5f06cd3de17c2e7a2e9b7bb676301108c21cdf3ce'],
  ['get_itemins_by_items_idx', 0x08115e48, 54, 56, '1e4203d88b0c4e30722950b3fc93d9f46e842e660031d569bc13c2dc7696275e'],
  ['spawn_cast_instance_art', 0x080a0e10, 626, 628, '8b93c6e075729010b10e63f1db30acfa5e15dc285a4e9cd9964ef18a2436607c'],
  ['spawn_mana_update', 0x080a5a04, 208, 208, '3aa20f563d0c7b333cd1eec9c01846cc9160c18e027a0c7f98470f565b1d5081'],
  ['spawn_stamina_update', 0x080a5934, 208, 208, 'f6f6c49cd450bdf2db7023b6f71b99a792588c3a1f1510b72f8db2adb4cbc12b'],
  ['player_item_cast_success_ended', 0x080a27ec, 462, 464, 'f92689335d2de14991467abcf19fbc055897141d2a3e631b5a8f9094db1018f5'],
  ['spawn_badart_hit', 0x080a5628, 388, 388, '80beb82ede233ca885cc123b7706be06cd55c2cb75c9020850e768f43ca8ffad'],
  ['make_bullet', 0x08100a94, 273, 276, 'a169f8ac5594f36012ecfc323417de02cdd507ae73ac748c18ebcbaf7f360a12'],
  ['add_bullet', 0x08100ba8, 51, 52, 'd6409c26b71514572ce6d849f78d01d48af961437e4c4ceafbeb48d94f0918d9'],
  ['spawn_bullet_msg', 0x08100e9c, 282, 284, '3659d2b0c5fd30fb0ef898c98d25ab44f7ee1fc1e6169acc3242b1a8aca59a92'],
  ['clean_cast_list', 0x080a5e34, 70, 72, '3ef14e60b1e3b6d56321c23afaedf19382fd4d2e3d9eb66a771539a427a0b29f'],
  ['group_cast_art', 0x0809f104, 523, 524, '91b989de38183182b987ac0a6c776562268bcf5d31f399f3921a54bd2a544a2b'],
  ['area_cast_art_except_me', 0x0809f310, 1023, 1024, '3eaeecb3bbf48b8bb7382d2176f3a91a662ba1be5d24d6b2d39cf41b21b1aa03'],
  ['area_cast_art', 0x0809f710, 515, 516, '7676e671484847eee382b7b2b3fb1b8b6def637ab59c886595afc03e5b1bf582'],
  ['groupselect_cast_art', 0x0809f914, 523, 524, 'ad47ef3db348e7e03a99c4c1140cd26153111092b7fde19e12acf851e955cf57'],
  ['DoCastHit', 0x080a5b64, 141, 144, '3eceec92d78c8ba6cf3d84495cdf69c21fe88b3d6f5e6fe4ddb5995e65cfade3'],
  ['DoCasterHit', 0x080a5bf4, 141, 144, '12c9be7ad6f9f9bfe91c4c4ac5a2d148b3b3327fa9510e6bab35fc8ac08dcb96'],
  ['do_direct_effect_healdmg', 0x080e9220, 1207, 1208, '8e4bb9b3f5b49da5fafb1bfc0afc7da9c773896009ce6bbe4315777f4f921124'],
  ['general_hp_damage', 0x080c29c8, 387, 388, 'b01c97ef88f9755e73615b8cf18feb1eb19ad317d28fa62138d52cf7dc45d80f'],
  ['spawn_killed_spawn', 0x080bc22c, 1146, 1148, '9e6a2ba65d29c15024a66b212ef84d298979cdcd421929e6093c2294cc3e2784'],
  ['calc_general_hitpoint', 0x080e896c, 347, 348, 'c33f6f5da5e85c875f9723fc0d1ebd6ee44946c3bd25efb00ac1dceb1e73618f'],
  ['calc_general_resistance', 0x080e85ac, 609, 612, '80676890bdde462d3cffe014060214fd290280dbceb5c1b992b079cd204ff598'],
  ['adjust_pvx_balance', 0x080c1de0, 279, 280, 'ec89ee670858abc2d0b6975e79572a5f4b59b05ad8f8021b7b232bcb61f2aac6'],
  ['get_exp_from_singlekill', 0x080c7da0, 600, 600, '14675628506fe596f30826c532ace205fa38a667e2e8763d5136de61761239ce'],
  ['get_exp_from_partykill', 0x080c70cc, 1206, 1208, 'c9f0cd69eb098e31b8c062d871b937f06c11030c11f7b2fe95259b673efb7b7d'],
  ['spawn_get_level_skill_experience_single', 0x080c7958, 415, 416, 'cd6b0e8fa7a4c29e2b3910c8accae06dbbec1fb1f71450f9a140975ef8673dfa'],
  ['calc_exp_in_condition_single', 0x080c7af8, 678, 680, '45508a023388acd0f776dd637f20d38b883c115da5d69cbfc64402a0ca6e5ee0'],
  ['calc_exp_in_condition_party', 0x080c7584, 979, 980, '9ca6b3f2625ae9265a0d49cc32d192891e60a2020f606be738088fe6cae02bab'],
  ['spawn_get_level_experience', 0x080c6454, 358, 360, 'f962eb5ae74c8b46cd303c085662b79fe2d338d26051425e3079602da0e2d5b5'],
  ['spawn_get_skill_experience', 0x080c6300, 337, 340, 'c8dac572d1483fbb775ac447d42380fa4690f3236726d45a614302f8a4326299'],
  ['send_battle_action_body', 0x08094318, 230, 232, '66a2c436f55ce19e7916ab7e002808d0e51e4d838f904e824445170c82235201'],
  ['DoNotifyLevelSkillWarExp', 0x080c5ff4, 141, 144, 'b8833f9f868fce1f9edf3f776dc9a7c9dee5ed77a749c79fe9b6bfc12cbf2007'],
  ['give_player_exp', 0x080b1e90, 100, 100, '8b4381d3f230feb827d512b3f5c155027a8ae0448565ba755aad403c7a333234'],
  ['take_skillexp_from_exp', 0x080fef14, 416, 416, 'a8f7eaa45bc2a664a9ca226c2b2484c872514ba7d7b34320b2a14fdc2a1345bc'],
  ['handle_queststep_reward', 0x080b24d0, 180, 180, 'd72b0b2539957d6f2bbd63b86dd512488855b984d17f329f9397d2a7813840c7'],
  ['increase_player_exp', 0x080c6114, 492, 492, '63b7aa43d25e6d07d9b055dc0e6928ba24774901b1c1425af63f3be438ce1bd9'],
  ['get_cast_cost', 0x080a1a18, 128, 128, 'ae483c06468fe40b634718d52c254867cb89f915f7db41b56fcaebd289b16dc9'],
].map(([name, address, size, spanSize, spanSha256]) =>
  Object.freeze({ name, address, size, spanSize, spanSha256 }),
));

export const CONSTANT_SPECS = Object.freeze([
  ['cost_percent_f32', 0x0814ec04, 'f32', '0ad7233c', Math.fround(0.01)],
  ['group_radius_scale_f32', 0x0814e844, 'f32', 'cdcc4c3d', Math.fround(0.05)],
  ['area_except_me_scale_f32', 0x0814e854, 'f32', 'cdcc4c3d', Math.fround(0.05)],
  ['direction_angle_100_f32', 0x0814e858, 'f32', '0000c842', 100],
  ['area_radius_scale_f32', 0x0814e85c, 'f32', 'cdcc4c3d', Math.fround(0.05)],
  ['groupselect_radius_scale_f32', 0x0814e888, 'f32', 'cdcc4c3d', Math.fround(0.05)],
  ['single_skill_percent_f32', 0x08151a9c, 'f32', '0ad7233c', Math.fround(0.01)],
  ['single_skill_round_f32', 0x08151aa0, 'f32', '0000003f', 0.5],
  ['party_skill_percent_f32', 0x08151a5c, 'f32', '0ad7233c', Math.fround(0.01)],
  ['party_skill_round_f32', 0x08151a60, 'f32', '0000003f', 0.5],
  ['party_share_bias_f64', 0x08151a68, 'f64', '000000c0ccccec3f', 0.8999999761581421],
  ['kill_distance_f32', 0x08151ab8, 'f32', '0000fa43', 500],
  ['pvx_percent_f32', 0x08156ed0, 'f32', '0ad7233c', Math.fround(0.01)],
  ['pvx_aggression_scale_f64', 0x08156ed8, 'f64', '666666666666e63f', 0.7],
].map(([id, address, type, bytesHex, value]) =>
  Object.freeze({ id, address, type, bytesHex, value }),
));

export const BYTE_ANCHORS = Object.freeze([
  ['dispatch.8007.cmp', '080689ab', '817df007800000'],
  ['dispatch.8007.je', '080689b2', '0f84800f0000'],
  ['dispatch.8335.cmp', '08068edc', '817df035830000'],
  ['dispatch.8335.je', '08068ee3', '0f84670a0000'],
  ['dispatch.8355.cmp', '08069190', '817df055830000'],
  ['dispatch.8355.je', '08069197', '0f84b30d0000'],
  ['dispatch.startcast.call', '08069941', 'e80eaf0300'],
  ['dispatch.itemcast.call', '08069959', 'e8bea50300'],
  ['dispatch.startcraft.call', '08069f59', 'e8def80b00'],
  ['dispatch.closecrafter.call', '08069f29', 'e872e60b00'],
  ['dispatch.autopickcraft.call', '08069f41', 'e8daf00b00'],
  ['dispatch.stopcraft.call', '08069f71', 'e8c61f0c00'],
  ['slot.cat5.cmp31', '080cda72', '80381f'],
  ['slot.cat6.dec', '080cdab3', 'fe08'],
  ['slot.cat3', '080cdae4', '807dff03'],
  ['slot.cat13', '080cdb54', '807dff0d'],
  ['slot.cat2', '080cdb74', '807dff02'],
  ['slot.get_items_idx.dec', '08115b5f', '48'],
  ['badart.sentinel.ff.cmp', '08115b3c', '837dfcff'],
  ['badart.sentinel.ff.minus3', '08115b42', 'b8fdffffff'],
  ['badart.sentinel.zero.cmp', '08115b4c', '837dfc00'],
  ['badart.sentinel.zero.minus1', '08115b52', 'b8ffffffff'],
  ['itemins.uppermost_130', '08115e50', '817d0c82000000'],
  ['itemins.base_d28', '08115e75', '05280d0000'],
  ['itemcast.instance.call', '080a4608', 'e803c8ffff'],
  ['itemcast.instance.test', '080a4610', '85c0'],
  ['itemcast.instance.zero_return', '080a4612', '0f843a020000'],
  ['itemcast.mana.call', '080a462c', 'e8d3130000'],
  ['itemcast.stamina.call', '080a4648', 'e8e7120000'],
  ['itemcast.success.call', '080a4678', 'e86fe1ffff'],
  ['startcast.component.call', '080a5083', 'e888bdffff'],
  ['startcast.component.test', '080a508b', '85c0'],
  ['startcast.component.zero_return', '080a508d', '0f8473020000'],
  ['startcast.mana.call', '080a50a7', 'e858090000'],
  ['startcast.stamina.call', '080a50c3', 'e86c080000'],
  ['startcast.make_cast.call', '080a51d0', 'e8f3c4ffff'],
  ['startcast.make_cast.test', '080a51db', '837de000'],
  ['startcast.add_cast.call', '080a51e7', 'e86cc6ffff'],
  ['startcast.add_cast.test', '080a51f1', '7429'],
  ['startcast.pending_clear_18', '080a51f6', '66c740180000'],
  ['startcast.pending_clear_1a', '080a51ff', '66c7401a0000'],
  ['startcast.cast_msg.call', '080a5211', 'e8f2000000'],
  ['startcast.add_fail.free', '080a5222', 'e8b94efaff'],
  ['startcast.add_fail.badart13', '080a5243', 'e8e0030000'],
  ['startcast.make_fail.badart13', '080a525c', 'e8c7030000'],
  ['castbody.item_consume.gate', '080a362e', '837de000'],
  ['castbody.item_consume.spawn_type_gate', '080a3640', '6683f802'],
  ['castbody.item_consume.call', '080a365c', 'e88bf1ffff'],
  ['castbody.bullet_art.cmp', '080a3667', '6683b86001000000'],
  ['castbody.bullet.make.call', '080a368a', 'e805d40500'],
  ['castbody.bullet.add.call', '080a369d', 'e806d50500'],
  ['castbody.bullet.add_success.branch', '080a36a9', '755d'],
  ['castbody.bullet.failure.free', '080a36b7', 'e8246afaff'],
  ['castbody.bullet.failure.badart13', '080a36cf', 'e8541f0000'],
  ['castbody.bullet.failure.status0', '080a36da', 'c7402400000000'],
  ['castbody.bullet.failure.clear_e60', '080a36ee', 'c780600e000000000000'],
  ['castbody.art_type.load', '080a372e', '8945d4'],
  ['castbody.art_type.group_cmp', '080a3731', '837dd403'],
  ['castbody.art_type.area_cmp', '080a373d', '837dd402'],
  ['castbody.art_type.groupselect_cmp', '080a3748', '837dd405'],
  ['castbody.group.call', '080a375f', 'e8a0b9ffff'],
  ['castbody.area_except_me.call', '080a377b', 'e890bbffff'],
  ['castbody.groupselect.call', '080a379d', 'e872c1ffff'],
  ['castbody.area.call', '080a37bd', 'e84ebfffff'],
  ['castbody.downtime.call', '080a3800', 'e8e7f5ffff'],
  ['castbody.recastingtime.call', '080a3816', 'e8ddf6ffff'],
  ['castbody.event.make.call', '080a3854', 'e8fbee0600'],
  ['castbody.event.send.call', '080a386d', 'e8a6ef0600'],
  ['castbody.recast.make.call', '080a3935', 'e86e400700'],
  ['castbody.recast.add.call', '080a3943', 'e8d8400700'],
  ['group.team_gate.cmp', '0809f133', '83b8940b000000'],
  ['group.team_gate.zero', '0809f13a', '0f8488010000'],
  ['group.member_cap7.cmp', '0809f1a4', '837dfc07'],
  ['group.member_cap7.branch', '0809f1a8', '7e06'],
  ['group.art_hostility.push', '0809f1f6', 'ff7028'],
  ['group.radius_scale.load', '0809f264', 'd90544e81408'],
  ['group.distance.call', '0809f278', 'e8076e0000'],
  ['group.zero_hit_branch', '0809f28a', '7404'],
  ['group.zero_hit.spawn_art_hit', '0809f300', 'e837610000'],
  ['group.return_zero', '0809f308', 'b800000000'],
  ['groupselect.caster_check', '0809f943', '83b8940b000000'],
  ['groupselect.radius_scale.load', '0809fa74', 'd90588e81408'],
  ['groupselect.return_one', '0809fb18', 'b801000000'],
  ['area.kind3_gate', '0809f733', '83b86c01000003'],
  ['area.radius_scale.load', '0809f75d', 'd9055ce81408'],
  ['area.neighbor.first.call', '0809f789', 'e88a8f0500'],
  ['area.correct_target.call', '0809f7ac', 'e847f7ffff'],
  ['area.distance.call', '0809f7c9', 'e8b6680000'],
  ['area.distance_adjust_gate', '0809f7f7', '80b88e01000063'],
  ['area.neighbor_cap.load', '0809f8a9', '0fb7808c010000'],
  ['area.stop_neighbor_scan.call', '0809f8b5', 'e8ca920500'],
  ['area.zero_hit.spawn_art_hit', '0809f904', 'e8335b0000'],
  ['damage.mode_low_gate', '080e9294', '837d1800'],
  ['damage.flag200_mask', '080e92c5', '2500020000'],
  ['damage.target_hp_gate', '080e92eb', '83b8a800000000'],
  ['damage.indestructible.call', '080e9302', 'e8a90e0100'],
  ['damage.indestructible.cmp1', '080e930a', '83f801'],
  ['damage.hitpoint.call', '080e9320', 'e847f6ffff'],
  ['damage.pvx_art_cmp', '080e932e', '83782401'],
  ['damage.pvx_balance.call', '080e933f', 'e89c8afdff'],
  ['damage.resistance.call', '080e93ab', 'e8fcf1ffff'],
  ['damage.pvx_scale.load', '080e9356', 'd905d06e1508'],
  ['damage.nonpvx_maxhp_load', '080e93f0', '8b819c000000'],
  ['damage.nonpvx_cap', '080e93f6', '29d0'],
  ['damage.siege.call', '080e9433', 'e8f494fdff'],
  ['damage.hp_damage.call', '080e952d', 'e89694fdff'],
  ['damage.aggression_scale', '080e953b', 'dd05d86e1508'],
  ['damage.killed_cmp1', '080e96ae', '837df001'],
  ['damage.killed_spawn.call', '080e96bf', 'e8682bfdff'],
  ['damage.kill_event.call', '080e96cd', 'e8a69a0200'],
  ['hp.add_delta', '080c29fd', '0382a8000000'],
  ['hp.store_delta', '080c2a03', '8981a8000000'],
  ['hp.clamp_zero', '080c2a18', 'c780a800000000000000'],
  ['hp.injury_break.call', '080c2a3a', 'e855f9ffff'],
  ['hp.type_mask', '080c2a55', '25feff0000'],
  ['hp.wimpy_type4', '080c2a5a', '6683f804'],
  ['hp.wimpy.call', '080c2a7a', 'e879f4ffff'],
  ['hp.modspeed.call', '080c2a96', 'e81df6ffff'],
  ['hp.mode5.cmp', '080c2aa7', '83b88401000005'],
  ['hp.mode6.cmp', '080c2ac9', '83b88401000006'],
  ['hp.dirty.call', '080c2ae8', 'e8c71dffff'],
  ['hp.clear_c14', '080c2b27', '66c780140c00000000'],
  ['hp.return_lethal', '080c2b3c', 'b801000000'],
  ['kill.party_xp.call', '080bc3cb', 'e8fcac0000'],
  ['kill.single_xp.call', '080bc3e1', 'e8bab90000'],
  ['xp.single.portion_u8', '080c79f0', '0fb68094000000'],
  ['xp.single.imul', '080c79f7', '0faf45f4'],
  ['xp.single.percent', '080c7a07', 'd9059c1a1508'],
  ['xp.single.round', '080c7a0f', 'd905a01a1508'],
  ['xp.single.level_exp.call', '080c7a3e', 'e811eaffff'],
  ['xp.single.char_delta_store', '080c7a50', '894208'],
  ['xp.single.base_store', '080c7a59', '89420c'],
  ['xp.single.npc_store', '080c7a62', '894210'],
  ['xp.single.zone_store', '080c7a6b', '894214'],
  ['xp.single.current_exp_store', '080c7a77', '894218'],
  ['xp.single.skill_exp.call', '080c7a9e', 'e85de8ffff'],
  ['xp.single.skill_deduct_store', '080c7ab0', '894220'],
  ['xp.single.available_points_store', '080c7ac0', '66894224'],
  ['xp.single.current_skill_store', '080c7acd', '894228'],
  ['xp.single.required_skill_store', '080c7adc', '89422c'],
  ['xp.single.total_skill_store', '080c7aec', '66894230'],
  ['xp.party.portion_u8', '080c734e', '0fb68094000000'],
  ['xp.party.imul', '080c7355', '0faf45d4'],
  ['xp.party.percent', '080c7365', 'd9055c1a1508'],
  ['xp.party.round', '080c736d', 'd905601a1508'],
  ['xp.party.level_exp.call', '080c73b4', 'e89bf0ffff'],
  ['xp.party.skill_exp.call', '080c7412', 'e8e9eeffff'],
  ['xp.party.notify.call', '080c754a', 'e8a5eaffff'],
  ['xp.party.save.call', '080c7558', 'e8b360fbff'],
  ['xp.single_kill.level_skill.call', '080c7eea', 'e869faffff'],
  ['xp.single_kill.notify.call', '080c7fe0', 'e80fe0ffff'],
  ['xp.single_kill.save.call', '080c7fee', 'e81d56fbff'],
  ['notify133.copy48', '080c6033', '6a48'],
  ['notify133.magic', '080c604a', '66c740048cb3'],
  ['notify133.length', '080c6053', '66c740064400'],
  ['notify133.opcode', '080c605c', '66c740083301'],
  ['notify133.timecode', '080c6065', '66a12c983e08'],
  ['notify133.timecode_store', '080c606b', '6689420a'],
  ['notify133.queue_root', '080c6072', '68c0d63f08'],
  ['quest.give_exp.call_skill_transfer', '080b1ed2', 'e83dd00400'],
  ['quest.give_exp.call_increase', '080b1ee5', 'e82a420100'],
  ['quest.reward.give_exp', '080b2524', 'e867f9ffff'],
].map(([id, address, bytesHex]) =>
  Object.freeze({ id, address, bytesHex }),
));

function callEdge(source, site, target, targetName) {
  return Object.freeze({ source, site, target, targetName });
}

export const DIRECT_CALL_EDGES = Object.freeze([
  callEdge('heartbeat', '0806333f', '080a3a74', 'perform_cast'),
  callEdge('heartbeat', '08063358', '08100d00', 'perform_bullet'),
  callEdge('heartbeat', '08063371', '08117f14', 'perform_recast'),
  callEdge('perform_cast', '080a3a7f', '080a3004', 'cast_body'),
  callEdge('perform_cast', '080a3a84', '080a5e34', 'clean_cast_list'),
  callEdge('interpret_single', '08069941', '080a4854', 'DoUpStartCast'),
  callEdge('interpret_single', '08069959', '080a3f1c', 'DoUpItemCast'),
  callEdge('interpret_single', '08069f29', '081285a0', 'DoUpCloseCrafter'),
  callEdge('interpret_single', '08069f41', '08129020', 'DoUpAutoPickCraftItem'),
  callEdge('interpret_single', '08069f59', '0812983c', 'DoUpStartCraft'),
  callEdge('interpret_single', '08069f71', '0812bf3c', 'DoUpStopCraft'),
  callEdge('DoUpItemCast', '080a403d', '080cda58', 'is_valid_slotno'),
  callEdge('DoUpItemCast', '080a4060', '081159cc', 'get_items_idx'),
  callEdge('DoUpItemCast', '080a4081', '08115e48', 'get_itemins_by_items_idx'),
  callEdge('DoUpItemCast', '080a4142', '0809dd58', 'find_art_table'),
  callEdge('DoUpItemCast', '080a42bf', '0809eef8', 'check_correct_art_target'),
  callEdge('DoUpItemCast', '080a4326', '080a1a18', 'get_cast_cost'),
  callEdge('DoUpItemCast', '080a4372', '080a1a18', 'get_cast_cost'),
  callEdge('DoUpItemCast', '080a44b1', '080a6084', 'get_spawn_distance'),
  callEdge('DoUpItemCast', '080a4591', '080a2170', 'check_component_art'),
  callEdge('DoUpItemCast', '080a45d5', '080a2740', 'check_meleerange_component_art'),
  callEdge('DoUpItemCast', '080a4608', '080a0e10', 'spawn_cast_instance_art'),
  callEdge('DoUpItemCast', '080a462c', '080a5a04', 'spawn_mana_update'),
  callEdge('DoUpItemCast', '080a4648', '080a5934', 'spawn_stamina_update'),
  callEdge('DoUpItemCast', '080a4678', '080a27ec', 'player_item_cast_success_ended'),
  callEdge('DoUpItemCast', '080a4716', '080a16c8', 'make_cast'),
  callEdge('DoUpItemCast', '080a472d', '080a1858', 'add_cast'),
  callEdge('DoUpItemCast', '080a475b', '080a5308', 'spawn_cast_msg'),
  callEdge('DoUpStartCast', '080a4ae5', '08117954', 'find_recast'),
  callEdge('DoUpStartCast', '080a4b23', '0809e574', 'is_usable_art'),
  callEdge('DoUpStartCast', '080a4b57', '0809e638', 'is_scribed_art'),
  callEdge('DoUpStartCast', '080a4b91', '080a3e60', 'is_usable_national'),
  callEdge('DoUpStartCast', '080a4bc8', '0808afac', 'get_spawn_skill'),
  callEdge('DoUpStartCast', '080a4c51', '080a3d30', 'spawn_has_required_equip'),
  callEdge('DoUpStartCast', '080a4ca7', '0809eef8', 'check_correct_art_target'),
  callEdge('DoUpStartCast', '080a4d0e', '080a1a18', 'get_cast_cost'),
  callEdge('DoUpStartCast', '080a4d5e', '080a1a18', 'get_cast_cost'),
  callEdge('DoUpStartCast', '080a4f2d', '080a6084', 'get_spawn_distance'),
  callEdge('DoUpStartCast', '080a500d', '080a2170', 'check_component_art'),
  callEdge('DoUpStartCast', '080a5051', '080a2740', 'check_meleerange_component_art'),
  callEdge('DoUpStartCast', '080a5083', '080a0e10', 'spawn_cast_instance_art'),
  callEdge('DoUpStartCast', '080a50a7', '080a5a04', 'spawn_mana_update'),
  callEdge('DoUpStartCast', '080a50c3', '080a5934', 'spawn_stamina_update'),
  callEdge('DoUpStartCast', '080a51d0', '080a16c8', 'make_cast'),
  callEdge('DoUpStartCast', '080a51e7', '080a1858', 'add_cast'),
  callEdge('DoUpStartCast', '080a5211', '080a5308', 'spawn_cast_msg'),
  callEdge('DoUpStartCast', '080a5222', '0804a0e0', 'free@@GLIBC_2.0'),
  callEdge('cast_body', '080a3603', '080a5a04', 'spawn_mana_update'),
  callEdge('cast_body', '080a3626', '080a5934', 'spawn_stamina_update'),
  callEdge('cast_body', '080a365c', '080a27ec', 'player_item_cast_success_ended'),
  callEdge('cast_body', '080a368a', '08100a94', 'make_bullet'),
  callEdge('cast_body', '080a369d', '08100ba8', 'add_bullet'),
  callEdge('cast_body', '080a36b7', '0804a0e0', 'free@@GLIBC_2.0'),
  callEdge('cast_body', '080a36cf', '080a5628', 'spawn_badart_hit'),
  callEdge('cast_body', '080a371b', '08100e9c', 'spawn_bullet_msg'),
  callEdge('cast_body', '080a375f', '0809f104', 'group_cast_art'),
  callEdge('cast_body', '080a377b', '0809f310', 'area_cast_art_except_me'),
  callEdge('cast_body', '080a379d', '0809f914', 'groupselect_cast_art'),
  callEdge('cast_body', '080a37bd', '0809f710', 'area_cast_art'),
  callEdge('cast_body', '080a3800', '080a2dec', 'spawn_get_art_downtime'),
  callEdge('cast_body', '080a3816', '080a2ef8', 'spawn_get_art_recastingtime'),
  callEdge('cast_body', '080a3854', '08112754', 'make_eventmsg'),
  callEdge('cast_body', '080a386d', '08112818', 'send_eventmsg'),
  callEdge('cast_body', '080a3935', '081179a8', 'make_recast'),
  callEdge('cast_body', '080a3943', '08117a20', 'add_recast'),
  callEdge('perform_bullet', '08100de7', '080a5628', 'spawn_badart_hit'),
  callEdge('perform_bullet', '08100e11', '0809f104', 'group_cast_art'),
  callEdge('perform_bullet', '08100e39', '0809f310', 'area_cast_art_except_me'),
  callEdge('perform_bullet', '08100e5b', '0809f710', 'area_cast_art'),
  callEdge('spawn_cast_instance_art', '080a0edf', '0809f104', 'group_cast_art'),
  callEdge('spawn_cast_instance_art', '080a0ef7', '0809f310', 'area_cast_art_except_me'),
  callEdge('spawn_cast_instance_art', '080a0f15', '0809f914', 'groupselect_cast_art'),
  callEdge('spawn_cast_instance_art', '080a0f31', '0809f710', 'area_cast_art'),
  callEdge('group_cast_art', '0809f14c', '080f220c', 'find_group'),
  callEdge('group_cast_art', '0809f16e', '0809e698', 'get_effect_max_radius'),
  callEdge('group_cast_art', '0809f1da', '08088454', 'find_spawn'),
  callEdge('group_cast_art', '0809f1fc', '0809eef8', 'check_correct_art_target'),
  callEdge('group_cast_art', '0809f222', '080c55d0', 'do_spawn_vs_spawn_hostile'),
  callEdge('group_cast_art', '0809f246', '080c57b8', 'do_spawn_vs_spawn_friendly'),
  callEdge('group_cast_art', '0809f278', '080a6084', 'get_spawn_distance'),
  callEdge('group_cast_art', '0809f2a5', '0809fc54', 'cast_art'),
  callEdge('group_cast_art', '0809f2dd', '0809fc54', 'cast_art'),
  callEdge('group_cast_art', '0809f300', '080a543c', 'spawn_art_hit'),
  callEdge('groupselect_cast_art', '0809f956', '0809e698', 'get_effect_max_radius'),
  callEdge('groupselect_cast_art', '0809f990', '080f220c', 'find_group'),
  callEdge('groupselect_cast_art', '0809fa88', '080a6084', 'get_spawn_distance'),
  callEdge('groupselect_cast_art', '0809fab5', '0809fc54', 'cast_art'),
  callEdge('groupselect_cast_art', '0809faed', '0809fc54', 'cast_art'),
  callEdge('groupselect_cast_art', '0809fb10', '080a543c', 'spawn_art_hit'),
  callEdge('area_cast_art', '0809f750', '0809e698', 'get_effect_max_radius'),
  callEdge('area_cast_art', '0809f789', '080f8718', 'get_neighbor_spawn'),
  callEdge('area_cast_art', '0809f7ac', '0809eef8', 'check_correct_art_target'),
  callEdge('area_cast_art', '0809f7c9', '080a6084', 'get_spawn_distance'),
  callEdge('area_cast_art', '0809f814', '0809fb20', 'calc_distance_adj_value'),
  callEdge('area_cast_art', '0809f83f', '080c55d0', 'do_spawn_vs_spawn_hostile'),
  callEdge('area_cast_art', '0809f862', '080c57b8', 'do_spawn_vs_spawn_friendly'),
  callEdge('area_cast_art', '0809f899', '0809fc54', 'cast_art'),
  callEdge('area_cast_art', '0809f8b5', '080f8b84', 'stop_neighbor_scan'),
  callEdge('area_cast_art', '0809f8bc', '080f88a4', 'get_next_neighbor'),
  callEdge('area_cast_art', '0809f8e1', '0809fc54', 'cast_art'),
  callEdge('area_cast_art', '0809f904', '080a543c', 'spawn_art_hit'),
  callEdge('area_cast_art_except_me', '0809f3ae', '0808f9e0', 'spawn_attack_range'),
  callEdge('area_cast_art_except_me', '0809f41f', '080f8718', 'get_neighbor_spawn'),
  callEdge('area_cast_art_except_me', '0809f458', '0809eef8', 'check_correct_art_target'),
  callEdge('area_cast_art_except_me', '0809f4bd', '080a6084', 'get_spawn_distance'),
  callEdge('area_cast_art_except_me', '0809f4e8', '0809fb20', 'calc_distance_adj_value'),
  callEdge('area_cast_art_except_me', '0809f528', '080a62cc', 'get_spawn_direction'),
  callEdge('area_cast_art_except_me', '0809f61d', '0809fc54', 'cast_art'),
  callEdge('area_cast_art_except_me', '0809f642', '0808fa44', 'spawn_struck_range'),
  callEdge('area_cast_art_except_me', '0809f675', '0809fc54', 'cast_art'),
  callEdge('area_cast_art_except_me', '0809f6b9', '0809fc54', 'cast_art'),
  callEdge('area_cast_art_except_me', '0809f6d5', '080f8b84', 'stop_neighbor_scan'),
  callEdge('area_cast_art_except_me', '0809f6dc', '080f88a4', 'get_next_neighbor'),
  callEdge('area_cast_art_except_me', '0809f702', '080a543c', 'spawn_art_hit'),
  callEdge('DoCastHit', '080a5baf', '08065150', 'lmemcpy'),
  callEdge('DoCastHit', '080a5be7', '08067a68', 'commit_addto_queue'),
  callEdge('DoCasterHit', '080a5c3f', '08065150', 'lmemcpy'),
  callEdge('DoCasterHit', '080a5c77', '08067a68', 'commit_addto_queue'),
  callEdge('do_direct_effect_healdmg', '080e9302', '080fa1b0', 'is_indestructible_object_spawn'),
  callEdge('do_direct_effect_healdmg', '080e9320', '080e896c', 'calc_general_hitpoint'),
  callEdge('do_direct_effect_healdmg', '080e933f', '080c1de0', 'adjust_pvx_balance'),
  callEdge('do_direct_effect_healdmg', '080e93ab', '080e85ac', 'calc_general_resistance'),
  callEdge('do_direct_effect_healdmg', '080e9433', '080c292c', 'get_adjust_dmg_by_siege_attack'),
  callEdge('do_direct_effect_healdmg', '080e9519', '08094318', 'send_battle_action_body'),
  callEdge('do_direct_effect_healdmg', '080e952d', '080c29c8', 'general_hp_damage'),
  callEdge('do_direct_effect_healdmg', '080e95ac', '08094b84', 'npc_memory_spawn_hostile_action'),
  callEdge('do_direct_effect_healdmg', '080e95f3', '08094a44', 'player_memory_spawn_hostile_action'),
  callEdge('do_direct_effect_healdmg', '080e9615', '08094e4c', 'npc_memory_spawn_friendly_action'),
  callEdge('do_direct_effect_healdmg', '080e96bf', '080bc22c', 'spawn_killed_spawn'),
  callEdge('do_direct_effect_healdmg', '080e96cd', '08113178', 'spawn_kill_event'),
  callEdge('general_hp_damage', '080c2a3a', '080c2394', 'spawn_injury_break_buffing'),
  callEdge('general_hp_damage', '080c2a7a', '080c1ef8', 'is_hp_wimpy'),
  callEdge('general_hp_damage', '080c2a96', '080c20b8', 'spawn_change_modspeed'),
  callEdge('general_hp_damage', '080c2ab8', '0812b8dc', 'close_craft'),
  callEdge('general_hp_damage', '080c2ada', '081305dc', 'close_gathering'),
  callEdge('general_hp_damage', '080c2ae8', '080b48b4', 'spawn_set_dirty_hp'),
  callEdge('spawn_killed_spawn', '080bc3cb', '080c70cc', 'get_exp_from_partykill'),
  callEdge('spawn_killed_spawn', '080bc3e1', '080c7da0', 'get_exp_from_singlekill'),
  callEdge('get_exp_from_singlekill', '080c7eea', '080c7958', 'spawn_get_level_skill_experience_single'),
  callEdge('get_exp_from_singlekill', '080c7fe0', '080c5ff4', 'DoNotifyLevelSkillWarExp'),
  callEdge('get_exp_from_singlekill', '080c7fee', '0807d610', 'request_save_player_level_exp'),
  callEdge('get_exp_from_partykill', '080c7343', '080c7584', 'calc_exp_in_condition_party'),
  callEdge('get_exp_from_partykill', '080c73b4', '080c6454', 'spawn_get_level_experience'),
  callEdge('get_exp_from_partykill', '080c7412', '080c6300', 'spawn_get_skill_experience'),
  callEdge('get_exp_from_partykill', '080c754a', '080c5ff4', 'DoNotifyLevelSkillWarExp'),
  callEdge('get_exp_from_partykill', '080c7558', '0807d610', 'request_save_player_level_exp'),
  callEdge('spawn_get_level_skill_experience_single', '080c79e5', '080c7af8', 'calc_exp_in_condition_single'),
  callEdge('spawn_get_level_skill_experience_single', '080c7a3e', '080c6454', 'spawn_get_level_experience'),
  callEdge('spawn_get_level_skill_experience_single', '080c7a9e', '080c6300', 'spawn_get_skill_experience'),
  callEdge('DoNotifyLevelSkillWarExp', '080c603f', '08065150', 'lmemcpy'),
  callEdge('DoNotifyLevelSkillWarExp', '080c6077', '08067a68', 'commit_addto_queue'),
  callEdge('give_player_exp', '080b1ed2', '080fef14', 'take_skillexp_from_exp'),
  callEdge('give_player_exp', '080b1ee5', '080c6114', 'increase_player_exp'),
  callEdge('take_skillexp_from_exp', '080fefe1', '080fe4c8', 'send_UpdateSkillPointExp'),
  callEdge('take_skillexp_from_exp', '080ff04e', '080feeec', 'calc_req_skillexp'),
  callEdge('take_skillexp_from_exp', '080ff0a5', '080fe4c8', 'send_UpdateSkillPointExp'),
  callEdge('handle_queststep_reward', '080b2524', '080b1e90', 'give_player_exp'),
  callEdge('increase_player_exp', '080c61f8', '08085f04', 'player_level_up'),
  callEdge('increase_player_exp', '080c6214', '080b1ef4', 'process_stepinput_runningquest'),
  callEdge('increase_player_exp', '080c62ee', '080c5f64', 'DoNotifyLevelExp'),
]);

const inboundSite = (source, site) => Object.freeze({ source, site });

export const INBOUND_CALL_SPECS = Object.freeze([
  ['heartbeat', [
    inboundSite('game_loop', '0805f8f4'),
    inboundSite('old_game_loop', '0805fc77'),
    inboundSite('old_game_loop', '0806038c'),
  ]],
  ['perform_cast', [inboundSite('heartbeat', '0806333f')]],
  ['perform_bullet', [inboundSite('heartbeat', '08063358')]],
  ['perform_recast', [inboundSite('heartbeat', '08063371')]],
  ['cast_body', [inboundSite('perform_cast', '080a3a7f')]],
  ['DoUpStartCast', [inboundSite('interpret_single', '08069941')]],
  ['DoUpItemCast', [inboundSite('interpret_single', '08069959')]],
  ['DoUpStartCraft', [inboundSite('interpret_single', '08069f59')]],
  ['do_direct_effect_healdmg', [inboundSite('do_direct_effect', '080eeb06')]],
  ['get_exp_from_singlekill', [inboundSite('spawn_killed_spawn', '080bc3e1')]],
  ['get_exp_from_partykill', [inboundSite('spawn_killed_spawn', '080bc3cb')]],
  ['spawn_get_level_skill_experience_single', [
    inboundSite('get_exp_from_singlekill', '080c7eea'),
  ]],
  ['DoNotifyLevelSkillWarExp', [
    inboundSite('get_exp_from_partykill', '080c754a'),
    inboundSite('get_exp_from_singlekill', '080c7fe0'),
  ]],
  ['give_player_exp', [inboundSite('handle_queststep_reward', '080b2524')]],
  ['take_skillexp_from_exp', [inboundSite('give_player_exp', '080b1ed2')]],
].map(([targetName, sites]) =>
  Object.freeze({ targetName, sites: Object.freeze(sites) }),
));

export const OPCODE_DISPATCH_SPECS = Object.freeze([
  Object.freeze({
    opcode: 0x8007,
    cmpSite: 0x080689ab,
    branchSite: 0x080689b2,
    handler: 0x08069938,
    callSite: 0x08069941,
    callTarget: 0x080a4854,
    callName: 'DoUpStartCast',
  }),
  Object.freeze({
    opcode: 0x8335,
    cmpSite: 0x08068edc,
    branchSite: 0x08068ee3,
    handler: 0x08069950,
    callSite: 0x08069959,
    callTarget: 0x080a3f1c,
    callName: 'DoUpItemCast',
  }),
  Object.freeze({
    opcode: 0x8355,
    cmpSite: 0x08069190,
    branchSite: 0x08069197,
    handler: 0x08069f50,
    callSite: 0x08069f59,
    callTarget: 0x0812983c,
    callName: 'DoUpStartCraft',
  }),
]);

export const BADART_SPECS = Object.freeze([
  Object.freeze({
    function: 'DoUpItemCast',
    sites: Object.freeze([
      '080a4191', '080a41be', '080a41f5', '080a4228', '080a425c', '080a428c',
      '080a42fc', '080a434b', '080a4397', '080a43dc', '080a4498', '080a44d8',
      '080a4520', '080a4568', '080a45a9', '080a45ed', '080a478f', '080a47a8',
    ]),
    codes: Object.freeze([24, 8, 25, 23, 23, 20, 12, 10, 11, 12, 5, 5, 17, 17, 22, 22, 13, 13]),
  }),
  Object.freeze({
    function: 'DoUpStartCast',
    sites: Object.freeze([
      '080a494f', '080a4987', '080a49bc', '080a49fe', '080a4a33', '080a4a67',
      '080a4a97', '080a4b05', '080a4b3e', '080a4b73', '080a4bac', '080a4bee',
      '080a4c6c', '080a4ce7', '080a4d36', '080a4d86', '080a4ddf', '080a4f17',
      '080a4f57', '080a4f9c', '080a4fe4', '080a5025', '080a5069', '080a5243',
      '080a525c',
    ]),
    codes: Object.freeze([9, 9, 24, 8, 23, 23, 20, 19, 14, 15, 25, 16, 18, 12, 10, 11, 12, 5, 5, 17, 17, 22, 22, 13, 13]),
  }),
  Object.freeze({
    function: 'cast_body',
    sites: Object.freeze([
      '080a31a2', '080a31fe', '080a3258', '080a3324', '080a3393', '080a33f3',
      '080a3453', '080a34dd', '080a353b', '080a35af', '080a36cf',
    ]),
    codes: Object.freeze([4, 4, 4, 4, 12, 10, 11, null, 22, 22, 13]),
  }),
]);

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E164-R01',
    status: 'open',
    title: '0x8007/0x8335/0x8355 运行态客户端生产者与链路时序',
    scope:
      '静态分派已固定，但客户端实际按键、包顺序、重复输入、队列竞争、0x8355 旧文档纠偏后的运行行为尚未采集。',
  }),
  Object.freeze({
    id: 'E164-R02',
    status: 'open',
    title: 'do_direct_effect_healdmg 真实随机表值与战斗上下文',
    scope:
      'art 表值、技能/属性系数、PVX 声望平衡、抵抗骰与攻城调整的完整运行态输入未由本轮提供。',
  }),
  Object.freeze({
    id: 'E164-R03',
    status: 'open',
    title: 'x87 扩展精度、NaN/无序与控制字边界',
    scope:
      '半径、费用、PVX 缩放与技能分账在 x87 栈上的 80-bit 精度、旗标与异常状态未做原版 CPU 级差分。',
  }),
  Object.freeze({
    id: 'E164-R04',
    status: 'open',
    title: '真实目标集合、分组邻居顺序、距离单位与方向几何',
    scope:
      '团队 8 槽、neighborhood 遍历顺序、半径缩放 0.05、方向角和 stop_neighbor_scan 的实际场景结果尚未采集。',
  }),
  Object.freeze({
    id: 'E164-R05',
    status: 'open',
    title: 'cast/bullet/recast 队列时序与 pending 字段并发',
    scope:
      '心跳 5-tick 调度、make/add_cast 失败清理、bullet 入队和 recast 副作用仅静态闭合，未验证运行态竞态。',
  }),
  Object.freeze({
    id: 'E164-R06',
    status: 'open',
    title: '死亡后 corpse/drop/faction/quest 完整副作用',
    scope:
      'spawn_killed_spawn 的 XP 直接调用已固定，其外侧尸体、掉落、阵营、任务与日志分支仍由 E128 和运行态约束。',
  }),
  Object.freeze({
    id: 'E164-R07',
    status: 'open',
    title: '队伍加成、PvP/阵营/战争经验与 0x133 消费时序',
    scope:
      'calc_exp_in_condition_party 的完整成员加成、战争经验来源、保存事务和客户端 0x133 实际显示尚未运行态验证。',
  }),
  Object.freeze({
    id: 'E164-R08',
    status: 'open',
    title: '任务技能经验转移、满级溢出与持久化/UI',
    scope:
      'take_skillexp_from_exp 的 1000 级边界、技能点发送、保存事务与 Web 行为未做运行态或产品等价验证。',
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
  subagentsSpawned: false,
});

const ELF_BASE = 0x0804_8000;
const TEXT_START = 0x0804_a250;
const BADART_TARGET = 0x080a_5628;
const HANDLER_PROLOGUE_HEX = '83ec08ff75f4ff75fc';

export const TEXT_CENSUS_SPEC = Object.freeze({
  type: 2,
  machine: 3,
  entry: TEXT_START,
  programHeaderCount: 6,
  sectionHeaderCount: 29,
  sectionHeaderStringIndex: 26,
  symbolCount: 3862,
  textFunctionCount: 2982,
  instructionCount: 301_102,
  directCallCount: 19_014,
  decodeErrorCount: 0,
  loadSegments: Object.freeze([
    Object.freeze({
      type: 1,
      offset: 0,
      virtualAddress: ELF_BASE,
      fileSize: 1_172_706,
      memorySize: 1_172_706,
      flags: 5,
      alignment: 4096,
    }),
    Object.freeze({
      type: 1,
      offset: 1_175_552,
      virtualAddress: 0x0816_7000,
      fileSize: 78_272,
      memorySize: 398_884_032,
      flags: 6,
      alignment: 4096,
    }),
  ]),
});

export const BADART_CENSUS_SPEC = Object.freeze({
  targetAddress: BADART_TARGET,
  targetName: 'spawn_badart_hit',
  totalHits: 64,
  totalFunctionCount: 11,
  specHits: 54,
  specFunctionCount: 3,
  chainOnlyHits: 2,
  chainOnlyFunctionCount: 2,
  otherHits: 8,
  otherFunctionCount: 6,
  codeBearingHits: 53,
  nonImmediateCodeHits: 1,
  allHash:
    'ff3e5f3b57a3d90e754b00deb8416793f5c53ec12e9037df8fdd18487a0a9e20',
  specHash:
    'c7d00f964e2c08dc8c53cfabaedcab7eec18561d6b48ccf40b23a5b1943976cc',
  chainOnlyHash:
    'cfb1f534054d95a85d6c9dcee12f261eb90c8ba8cbc3971ad4e3615cc3f8c407',
  otherHash:
    '89d35b6e57ffd6bf087f4093cda0d4a75bc2477d04cc18990ca56fca3be39cca',
});

export const COMBAT_GROWTH_MODEL_CONSTANTS = Object.freeze({
  slotCategorySet: Object.freeze([3, 4, 5, 6, 7, 8, 9, 13, 14]),
  slotMaxByCategory: Object.freeze({
    3: 11,
    4: 119,
    5: 31,
    6: 8,
    7: 79,
    8: 7,
    9: 7,
    13: 1,
    14: 7,
  }),
  itemInstanceBaseOffset: 0xd28,
  itemInstanceStride: 84,
  itemInstanceMaxIndex: 130,
  itemCostMpOffset: 0xb9c,
  itemCostSpOffset: 0xba0,
  castCostModifierMin: -400,
  castCostModifierMax: 75,
  castCostPercentF32: Math.fround(0.01),
  targetRadiusScaleF32: Math.fround(0.05),
  areaDistanceAdjustMaxByte: 99,
  groupMemberCapacity: 8,
  hpOffset: 0xa8,
  maxHpOffset: 0x9c,
  flagMask: 0x200,
  pvxPercentF32: Math.fround(0.01),
  killDistanceF32: 500,
  xpPercentF32: Math.fround(0.01),
  xpRoundF32: 0.5,
  skillPortionDivisorF32: Math.fround(100),
  packet133CopyBytes: 0x48,
  packet133PayloadBytes: 0x44,
  packet133Magic: 0xb38c,
  packet133Opcode: 0x133,
  packet133QueueRoot: '0x083fd6c0',
  packet133FieldOffsets: Object.freeze({
    charDelta: 0x08,
    baseExp: 0x0c,
    npcBonus: 0x10,
    zoneBonus: 0x14,
    currentExp: 0x18,
    requiredExp: 0x1c,
    skillDeduct: 0x20,
    availableSkillPoints: 0x24,
    currentSkillExp: 0x28,
    requiredSkillExp: 0x2c,
    totalSkillLevel: 0x30,
    warDelta: 0x34,
    warPoints: 0x38,
    warExp: 0x3c,
    warRequiredExp: 0x40,
    warLevel: 0x44,
  }),
});

const SLOT_MAX_BY_CATEGORY = COMBAT_GROWTH_MODEL_CONSTANTS.slotMaxByCategory;
const PACKET133_FIELD_NAMES = Object.freeze(
  Object.keys(COMBAT_GROWTH_MODEL_CONSTANTS.packet133FieldOffsets),
);

function requireInteger(value, label) {
  if (!Number.isInteger(value)) throw new TypeError(`${label} must be an integer`);
  return value;
}

function requireFinite(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number`);
  }
  return value;
}

function requireNonNegative(value, label) {
  requireFinite(value, label);
  if (value < 0) throw new RangeError(`${label} must be non-negative`);
  return value;
}

function normalizeRequirementFunction(requirementForLevel) {
  if (typeof requirementForLevel !== 'function') {
    throw new TypeError('requirementForLevel must be a function');
  }
  return requirementForLevel;
}

export function modelIsValidSlotno(category, slot) {
  requireInteger(category, 'category');
  requireInteger(slot, 'slot');
  if (category < 0 || category > 0xff) {
    throw new RangeError('category must fit uint8');
  }
  if (slot < 0 || slot > 0xffff) {
    throw new RangeError('slot must fit uint16');
  }
  if (category === 2) return { accepted: true, slotAfter: slot };
  const maximum = SLOT_MAX_BY_CATEGORY[category];
  if (maximum === undefined || slot > maximum) {
    return { accepted: false, slotAfter: slot };
  }
  if (category === 6 && slot !== 0) {
    return { accepted: true, slotAfter: slot - 1 };
  }
  return { accepted: true, slotAfter: slot };
}

export function modelGetItemsIdxSentinel(rawIndex) {
  requireInteger(rawIndex, 'rawIndex');
  if (rawIndex < 0 || rawIndex > 0xffff) {
    throw new RangeError('rawIndex must fit uint16');
  }
  if (rawIndex === 0x00ff) return -3;
  if (rawIndex === 0) return -1;
  return rawIndex - 1;
}

export function modelGetItemsIdx(category, rawIndex) {
  requireInteger(category, 'category');
  requireInteger(rawIndex, 'rawIndex');
  if (category < 0 || category > 0xff) {
    throw new RangeError('category must fit uint8');
  }
  if (rawIndex < 0 || rawIndex > 0xffff) {
    throw new RangeError('rawIndex must fit uint16');
  }
  const maximum = SLOT_MAX_BY_CATEGORY[category];
  if (maximum === undefined || rawIndex > maximum) return -2;
  return modelGetItemsIdxSentinel(rawIndex);
}

export function modelResolveItemSlot(category, slot) {
  const slotResult = modelIsValidSlotno(category, slot);
  if (!slotResult.accepted) {
    return {
      accepted: false,
      stage: 'is_valid_slotno',
      mutatedSlot: null,
      itemIndex: null,
    };
  }
  const itemIndex = modelGetItemsIdx(category, slotResult.slotAfter);
  return {
    accepted: itemIndex >= 0,
    stage: itemIndex >= 0 ? 'ready' : 'get_items_idx',
    mutatedSlot: slotResult.slotAfter,
    itemIndex,
  };
}

export function modelItemInstanceAddress(spawnBase, itemIndex) {
  requireInteger(spawnBase, 'spawnBase');
  requireInteger(itemIndex, 'itemIndex');
  if (spawnBase < 0 || spawnBase > 0xffffffff) {
    throw new RangeError('spawnBase must fit uint32');
  }
  if (itemIndex > COMBAT_GROWTH_MODEL_CONSTANTS.itemInstanceMaxIndex) return null;
  return (
    spawnBase
    + COMBAT_GROWTH_MODEL_CONSTANTS.itemInstanceBaseOffset
    + itemIndex * COMBAT_GROWTH_MODEL_CONSTANTS.itemInstanceStride
  ) >>> 0;
}

export function modelCastCost({ baseCost, modifier, isMp }) {
  requireInteger(baseCost, 'baseCost');
  requireInteger(modifier, 'modifier');
  if (typeof isMp !== 'boolean') throw new TypeError('isMp must be boolean');
  const clampedModifier = Math.max(
    COMBAT_GROWTH_MODEL_CONSTANTS.castCostModifierMin,
    Math.min(COMBAT_GROWTH_MODEL_CONSTANTS.castCostModifierMax, modifier),
  );
  const scaledInteger = (100 - clampedModifier) * baseCost;
  const cost = Math.trunc(
    scaledInteger * COMBAT_GROWTH_MODEL_CONSTANTS.castCostPercentF32,
  );
  return {
    modifierOffset: isMp
      ? COMBAT_GROWTH_MODEL_CONSTANTS.itemCostMpOffset
      : COMBAT_GROWTH_MODEL_CONSTANTS.itemCostSpOffset,
    clampedModifier,
    scaledInteger,
    cost,
  };
}

export function modelStartCast({
  resourceType,
  current,
  cost,
  makeCastOk = true,
  addCastOk = true,
}) {
  if (!['mp', 'sp'].includes(resourceType)) {
    throw new RangeError('resourceType must be mp or sp');
  }
  requireInteger(current, 'current');
  requireInteger(cost, 'cost');
  const badArtForResource = resourceType === 'mp' ? 10 : 11;
  if (cost > current) {
    return {
      ok: false,
      stage: 'sufficiency-gate',
      badArt: badArtForResource,
      deducted: 0,
      castStored: false,
    };
  }
  if (!makeCastOk) {
    return {
      ok: false,
      stage: 'make-cast-failure',
      badArt: 13,
      deducted: 0,
      castStored: false,
      castFreed: false,
    };
  }
  if (!addCastOk) {
    return {
      ok: false,
      stage: 'add-cast-failure',
      badArt: 13,
      deducted: 0,
      castStored: false,
      castFreed: true,
      casterCastPointerCleared: true,
      pendingCleared: false,
    };
  }
  return {
    ok: true,
    stage: 'pending',
    badArt: null,
    deducted: 0,
    castStored: true,
    pendingCast: { statusAt24: 1 },
  };
}

export function modelComponentStartCast({
  resourceType,
  current,
  cost,
  instanceResult,
}) {
  if (!['mp', 'sp'].includes(resourceType)) {
    throw new RangeError('resourceType must be mp or sp');
  }
  requireInteger(current, 'current');
  requireInteger(cost, 'cost');
  requireInteger(instanceResult, 'instanceResult');
  if (instanceResult === 0) {
    return {
      ok: false,
      badArt: null,
      deducted: 0,
      currentAfter: current,
      helperCalled: true,
      helperReturnedZero: true,
    };
  }
  return {
    ok: true,
    badArt: null,
    deducted: cost,
    currentAfter: Math.max(0, current - cost),
    helperCalled: true,
      helperReturnedZero: false,
    helperReturnIgnored: true,
  };
}

export function modelCastBody({
  elapsed,
  totalTime,
  artMpFieldAt2c,
  artSpFieldAt2e,
  castMpCostAt1c,
  castSpCostAt20,
  currentMp,
  currentSp,
  dispatchOutcome,
  itemInstanceAtCast0c = 0,
  casterSpawnTypeAt4 = 0,
}) {
  for (const [value, label] of [
    [elapsed, 'elapsed'],
    [totalTime, 'totalTime'],
    [castMpCostAt1c, 'castMpCostAt1c'],
    [castSpCostAt20, 'castSpCostAt20'],
    [currentMp, 'currentMp'],
    [currentSp, 'currentSp'],
    [itemInstanceAtCast0c, 'itemInstanceAtCast0c'],
    [casterSpawnTypeAt4, 'casterSpawnTypeAt4'],
  ]) {
    requireInteger(value, label);
  }
  if (itemInstanceAtCast0c < 0 || itemInstanceAtCast0c > 0xffff_ffff) {
    throw new RangeError('itemInstanceAtCast0c must fit uint32');
  }
  if (casterSpawnTypeAt4 < 0 || casterSpawnTypeAt4 > 0xffff) {
    throw new RangeError('casterSpawnTypeAt4 must fit uint16');
  }
  if (elapsed < totalTime) {
    return {
      completed: false,
      mpAfter: currentMp,
      spAfter: currentSp,
      itemConsumed: false,
      status: 1,
      trace: ['waiting-for-cast-time'],
    };
  }
  let mpAfter = currentMp;
  let spAfter = currentSp;
  let itemConsumed = false;
  const trace = [];
  if (artMpFieldAt2c !== 0) {
    mpAfter = Math.max(0, mpAfter - castMpCostAt1c);
    trace.push(`deduct-mp:${castMpCostAt1c}`, 'update-mana');
  }
  if (artSpFieldAt2e !== 0) {
    spAfter = Math.max(0, spAfter - castSpCostAt20);
    trace.push(`deduct-sp:${castSpCostAt20}`, 'update-stamina');
  }
  if (itemInstanceAtCast0c !== 0 && (casterSpawnTypeAt4 & 0xfffe) === 2) {
    itemConsumed = true;
    trace.push(`consume-item:${itemInstanceAtCast0c}`);
  }
  trace.push(`dispatch:${dispatchOutcome}`);
  let status = 1;
  let casterCastPointer = 'still-set';
  let badArt = null;
  let refunded = 0;
  if (dispatchOutcome === 'bullet-add-failure') {
    status = 0;
    casterCastPointer = 'cleared';
    badArt = 13;
    trace.push('free-bullet', 'badart:13', 'status:0', 'clear-caster', 'no-refund');
    if (itemConsumed) trace.push('no-item-rollback');
  } else if (
    dispatchOutcome === 'schedule-failure'
    || dispatchOutcome === 'event-failure'
  ) {
    trace.push(`${dispatchOutcome}:no-refund`);
    if (itemConsumed) trace.push('no-item-rollback');
  }
  return {
    completed: true,
    mpAfter,
    spAfter,
    itemConsumed,
    status,
    casterCastPointer,
    badArt,
    refunded,
    trace,
  };
}

export function modelCastTargetDispatch({ bulletArt, artType }) {
  requireInteger(bulletArt, 'bulletArt');
  requireInteger(artType, 'artType');
  if (bulletArt !== 0) {
    return {
      path: 'bullet',
      call: 'spawn_bullet_msg',
      fallbackCall: 'spawn_bullet_msg',
    };
  }
  if (artType === 2) {
    return { path: 'group', call: 'group_cast_art' };
  }
  if (artType === 3) {
    return { path: 'area-except-me', call: 'area_cast_art_except_me' };
  }
  if (artType === 5) {
    return { path: 'group-select', call: 'groupselect_cast_art' };
  }
  return { path: 'area', call: 'area_cast_art' };
}

function candidatePassesTargetGate(
  candidate,
  effectMaxRadius,
  {
    distanceAdjustment = 1,
    distanceAdjustmentEligible = false,
  } = {},
) {
  requireFinite(effectMaxRadius, 'effectMaxRadius');
  if (!candidate || candidate.present !== true || candidate.exists !== true) {
    return false;
  }
  if (candidate.correctArtTarget !== true) return false;
  if (candidate.artHostility === 1 && candidate.hostileOk !== true) return false;
  if (candidate.artHostility === 2 && candidate.friendlyOk !== true) return false;
  requireNonNegative(candidate.distance, 'candidate.distance');
  const baseRadius = Math.fround(
    Math.fround(effectMaxRadius)
    * COMBAT_GROWTH_MODEL_CONSTANTS.targetRadiusScaleF32,
  );
  const radius = distanceAdjustmentEligible
    ? Math.fround(baseRadius * distanceAdjustment)
    : baseRadius;
  return candidate.distance <= radius;
}

export function modelGroupCastOutcome({
  mode = 'group',
  casterPartyHandle,
  groupFound = true,
  effectMaxRadius = 200,
  members = [],
}) {
  if (!['group', 'groupselect'].includes(mode)) {
    throw new RangeError('mode must be group or groupselect');
  }
  requireInteger(casterPartyHandle, 'casterPartyHandle');
  requireFinite(effectMaxRadius, 'effectMaxRadius');
  if (!Array.isArray(members)) throw new TypeError('members must be an array');
  const returnValue = mode === 'groupselect' ? 1 : 0;
  if (casterPartyHandle === 0) {
    return { hits: 1, fallback: 'single-cast_art', spawnArtHit: false, returnValue };
  }
  if (mode === 'group') {
    if (!groupFound) {
      return { hits: 0, fallback: 'missing-group', spawnArtHit: false, returnValue: 0 };
    }
    if (effectMaxRadius === 0) {
      return { hits: 0, fallback: 'early-zero-radius', spawnArtHit: false, returnValue: 0 };
    }
  } else {
    if (effectMaxRadius === 0) {
      return { hits: 0, fallback: 'early-zero-radius', spawnArtHit: false, returnValue: 0 };
    }
    if (!groupFound) {
      return { hits: 0, fallback: 'missing-group', spawnArtHit: false, returnValue: 0 };
    }
  }
  let hits = 0;
  for (
    let index = 0;
    index <= 7 && index < members.length;
    index += 1
  ) {
    if (candidatePassesTargetGate(members[index], effectMaxRadius)) hits += 1;
  }
  return {
    hits,
    fallback: hits === 0 ? 'spawn_art_hit' : null,
    spawnArtHit: hits === 0,
    returnValue,
  };
}

export function modelAreaCastOutcome({
  exceptMe = false,
  casterSpawnId,
  effectMaxRadius = 200,
  distanceAdjustment = 1,
  neighborCap = 255,
  candidates = [],
}) {
  requireInteger(casterSpawnId, 'casterSpawnId');
  requireFinite(effectMaxRadius, 'effectMaxRadius');
  requireFinite(distanceAdjustment, 'distanceAdjustment');
  requireInteger(neighborCap, 'neighborCap');
  if (neighborCap < 0 || neighborCap > 0xffff) {
    throw new RangeError('neighborCap must fit uint16');
  }
  if (!Array.isArray(candidates)) throw new TypeError('candidates must be an array');
  if (exceptMe && effectMaxRadius <= 0) {
    return {
      hits: 0,
      visited: [],
      scanStopped: false,
      spawnArtHit: true,
      returnValue: 0,
    };
  }
  if (!exceptMe && effectMaxRadius === 0) {
    return {
      hits: 1,
      visited: [casterSpawnId],
      scanStopped: false,
      fallback: 'caster-self-cast-art',
      spawnArtHit: false,
      returnValue: 1,
    };
  }
  let hits = 0;
  let scanStopped = false;
  const visited = [];
  for (const candidate of candidates) {
    if (!candidate) break;
    visited.push(candidate.spawnId ?? null);
    if (exceptMe && candidate.spawnId === casterSpawnId) continue;
    let passes = candidatePassesTargetGate(candidate, effectMaxRadius, {
      distanceAdjustment,
      distanceAdjustmentEligible:
        candidate.distanceAdjustmentEligible === true,
    });
    if (exceptMe && candidate.directionAllowed === false) passes = false;
    if (!passes) continue;
    hits += 1;
    if (hits >= neighborCap) {
      scanStopped = true;
      break;
    }
  }
  return {
    hits,
    visited,
    scanStopped,
    spawnArtHit: hits === 0,
    returnValue: exceptMe ? hits : 1,
  };
}

export function modelDirectDamageGate({
  casterPresent,
  targetPresent,
  artPresent,
  mode,
  casterFlagMasked,
  targetFlagMasked,
  targetHp,
  indestructibleResult,
}) {
  requireInteger(mode, 'mode');
  if (!casterPresent) return { allowed: false, reason: 'caster-null' };
  if (!targetPresent) return { allowed: false, reason: 'target-null' };
  if (!artPresent) return { allowed: false, reason: 'art-null' };
  if (mode < 0 || mode > 3) return { allowed: false, reason: 'mode-out-of-range' };
  if ((casterFlagMasked & COMBAT_GROWTH_MODEL_CONSTANTS.flagMask) !== 0) {
    return { allowed: false, reason: 'caster-flag' };
  }
  if ((targetFlagMasked & COMBAT_GROWTH_MODEL_CONSTANTS.flagMask) !== 0) {
    return { allowed: false, reason: 'target-flag' };
  }
  requireInteger(targetHp, 'targetHp');
  if (targetHp <= 0) return { allowed: false, reason: 'target-dead-or-zero' };
  if (indestructibleResult === 1) {
    return { allowed: false, reason: 'indestructible' };
  }
  return { allowed: true, reason: null };
}

export function modelDirectDamageCap({
  pvx,
  hitpoint,
  pvxBalance = 1,
  targetHp,
  maxHp,
  currentHp,
  resistedDamage,
  siegeAdjustment = 0,
}) {
  if (typeof pvx !== 'boolean') throw new TypeError('pvx must be boolean');
  requireNonNegative(hitpoint, 'hitpoint');
  requireInteger(pvxBalance, 'pvxBalance');
  requireNonNegative(targetHp, 'targetHp');
  requireNonNegative(maxHp, 'maxHp');
  requireNonNegative(currentHp, 'currentHp');
  requireNonNegative(resistedDamage, 'resistedDamage');
  requireFinite(siegeAdjustment, 'siegeAdjustment');
  if (pvx) {
    const postCapDamage = Math.min(Math.trunc(resistedDamage), targetHp);
    const balancedHitpoint = Math.imul(hitpoint, pvxBalance);
    return {
      branch: 'pvx',
      postCapDamage,
      damage: Math.trunc(postCapDamage + siegeAdjustment),
      outFlag: null,
      balancedHitpoint,
      pvxScaledHitpoint: Math.trunc(
        balancedHitpoint * COMBAT_GROWTH_MODEL_CONSTANTS.pvxPercentF32,
      ),
    };
  }
  const missingHp = Math.max(0, maxHp - currentHp);
  const postCapDamage = Math.min(Math.trunc(hitpoint), missingHp);
  return {
    branch: 'non-pvx',
    postCapDamage,
    damage: Math.trunc(postCapDamage + siegeAdjustment),
    outFlag: 0,
  };
}

export function modelGeneralHpDamage({
  victimPresent,
  hp,
  delta,
  rawKind,
  mode,
  wimpyDamageCleared,
}) {
  requireInteger(hp, 'hp');
  requireInteger(delta, 'delta');
  requireInteger(rawKind, 'rawKind');
  requireInteger(mode, 'mode');
  const trace = [];
  if (!victimPresent) {
    trace.push('log-null-victim', 'return-0');
    return { returnValue: 0, state: null, trace };
  }
  let nextHp = hp + delta;
  if (nextHp < 1) nextHp = 0;
  const baseKind = rawKind & 0xfffe;
  const state = {
    hp: nextHp,
    delta,
    rawKind,
    baseKind,
    mode,
    wimpyDamageCleared: Boolean(wimpyDamageCleared),
  };
  trace.push(`add-clamp:${nextHp}`);
  if (delta < 0 && nextHp > 0) trace.push('injury-break');
  if (nextHp !== 0 && (baseKind === 4 || baseKind === 0x18)) {
    trace.push('wimpy');
  }
  if (nextHp !== 0) trace.push('modspeed:1');
  if (delta < 0 && mode === 5) trace.push('close-craft:8');
  if (delta < 0 && mode === 6) trace.push('close-gathering:8');
  trace.push('dirty-hp');
  if (nextHp > 0 && (baseKind === 4 || baseKind === 0x18)) {
    state.wimpyDamageCleared = true;
    trace.push('clear-wimpy-damage');
  }
  const returnValue = nextHp === 0 ? 1 : 0;
  trace.push(`return-${returnValue}`);
  return { returnValue, state, trace };
}

export function modelKillXpSplit({ totalExp, skillPortion }) {
  requireInteger(totalExp, 'totalExp');
  requireInteger(skillPortion, 'skillPortion');
  if (skillPortion < 0 || skillPortion > 0xff) {
    throw new RangeError('skillPortion must fit uint8');
  }
  const product32 = Math.imul(skillPortion, totalExp);
  const skillDeduct = Math.trunc(
    product32 * COMBAT_GROWTH_MODEL_CONSTANTS.xpPercentF32
    + COMBAT_GROWTH_MODEL_CONSTANTS.xpRoundF32,
  );
  return {
    totalExp,
    skillPortion,
    product32,
    skillDeduct,
    characterDelta: totalExp - skillDeduct,
  };
}

export function modelApplySkillExperience(
  state,
  amount,
  requirementForLevel,
) {
  requireInteger(state.totalSkillLevel, 'totalSkillLevel');
  requireInteger(state.availableSkillPoints, 'availableSkillPoints');
  requireInteger(state.skillExp, 'skillExp');
  requireInteger(state.reqSkillExp, 'reqSkillExp');
  requireInteger(amount, 'amount');
  const req = normalizeRequirementFunction(requirementForLevel);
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
    reqSkillExp = requireNonNegative(
      req(totalSkillLevel),
      `requirement(${totalSkillLevel})`,
    );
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
    };
  }
  return {
    ...state,
    totalSkillLevel,
    availableSkillPoints,
    skillExp: exp,
    reqSkillExp,
  };
}

export function modelQuestSkillTransfer({
  character,
  characterExp,
  portion,
  requirementForLevel,
}) {
  requireInteger(characterExp, 'characterExp');
  requireInteger(portion, 'portion');
  if (portion < 0 || portion > 0xff) throw new RangeError('portion must fit uint8');
  if (characterExp < 0) throw new RangeError('characterExp must be non-negative');
  const req = normalizeRequirementFunction(requirementForLevel);
  if (character.totalSkillLevel > 999) {
    return { returnValue: 0, character, characterExp };
  }
  const portionProduct = Math.fround(portion * characterExp);
  const deduct = Math.trunc(
    portionProduct / COMBAT_GROWTH_MODEL_CONSTANTS.skillPortionDivisorF32
    + 0.5,
  );
  if (deduct === 0) return { returnValue: 0, character, characterExp };
  let remainingDeduct = deduct;
  let nextCharacterExp = characterExp - deduct;
  let newSkillExp = character.skillExp + deduct;
  let totalSkillLevel = character.totalSkillLevel;
  let availableSkillPoints = character.availableSkillPoints;
  let reqSkillExp = character.reqSkillExp;
  if (newSkillExp < reqSkillExp) {
    return {
      returnValue: 1,
      characterExp: nextCharacterExp,
      character: { ...character, skillExp: newSkillExp },
      notifiedDeduct: deduct,
    };
  }
  while (totalSkillLevel <= 999 && newSkillExp >= reqSkillExp) {
    totalSkillLevel += 1;
    availableSkillPoints += 1;
    newSkillExp -= reqSkillExp;
    reqSkillExp = requireNonNegative(
      req(totalSkillLevel),
      `requirement(${totalSkillLevel})`,
    );
  }
  let skillExp = newSkillExp;
  let refundedOverflow = 0;
  if (totalSkillLevel === 1000 && newSkillExp !== 0) {
    skillExp = 0;
    refundedOverflow = newSkillExp;
    nextCharacterExp += newSkillExp;
    remainingDeduct -= newSkillExp;
  }
  return {
    returnValue: 1,
    characterExp: nextCharacterExp,
    character: {
      ...character,
      totalSkillLevel,
      availableSkillPoints,
      skillExp,
      reqSkillExp,
    },
    notifiedDeduct: remainingDeduct,
    refundedOverflow,
  };
}

export function modelPacket133Fields(fields) {
  if (!fields || typeof fields !== 'object') {
    throw new TypeError('fields must be an object');
  }
  const extra = Object.keys(fields).filter(
    (key) => !PACKET133_FIELD_NAMES.includes(key),
  );
  if (extra.length > 0) throw new Error(`unknown 0x133 fields: ${extra.join(', ')}`);
  const payload = {};
  for (const name of PACKET133_FIELD_NAMES) {
    const value = fields[name] ?? 0;
    requireInteger(value, name);
    payload[name] = {
      offset: COMBAT_GROWTH_MODEL_CONSTANTS.packet133FieldOffsets[name],
      value,
    };
  }
  return {
    magic: COMBAT_GROWTH_MODEL_CONSTANTS.packet133Magic,
    length: COMBAT_GROWTH_MODEL_CONSTANTS.packet133PayloadBytes,
    copyBytes: COMBAT_GROWTH_MODEL_CONSTANTS.packet133CopyBytes,
    opcode: COMBAT_GROWTH_MODEL_CONSTANTS.packet133Opcode,
    payload,
  };
}

export function modelKillExperienceRoute({ partyHandle }) {
  requireInteger(partyHandle, 'partyHandle');
  return {
    calls:
      partyHandle !== 0
        ? ['get_exp_from_partykill']
        : ['get_exp_from_singlekill'],
    partyPath: partyHandle !== 0,
  };
}

const SIMPLE_SKILL_REQUIREMENTS = Object.freeze({
  0: 21,
  1: 31,
  2: 48,
  3: 0,
  999: 0,
  1000: 0,
});

function simpleSkillRequirement(level) {
  return SIMPLE_SKILL_REQUIREMENTS[level] ?? 0;
}

export function runE164Models() {
  const slotCases = {
    category2ValidButIndexRejected: modelResolveItemSlot(2, 0),
    category6ZeroRejectedByIndex: modelResolveItemSlot(6, 0),
    category6Slot1DecrementRejected: modelResolveItemSlot(6, 1),
    category6Slot2DecrementAccepted: modelResolveItemSlot(6, 2),
    category6Slot8Accepted: modelResolveItemSlot(6, 8),
    category8Slot7Accepted: modelResolveItemSlot(8, 7),
    category13Slot1Accepted: modelResolveItemSlot(13, 1),
    category4OutOfBounds: modelResolveItemSlot(4, 120),
    category4Slot255Rejected: modelResolveItemSlot(4, 255),
    category4Index255Rejected: modelGetItemsIdx(4, 255),
    rawSentinel255: modelGetItemsIdxSentinel(0xff),
    rawZero: modelGetItemsIdxSentinel(0),
    raw0xffff: modelGetItemsIdxSentinel(0xffff),
    negativeInstance: modelItemInstanceAddress(0x1000, -1),
    maxInstance: modelItemInstanceAddress(0x1000, 130),
    overMaxInstance: modelItemInstanceAddress(0x1000, 131),
  };

  const costCases = {
    mp150: modelCastCost({ baseCost: 150, modifier: 0, isMp: true }),
    sp150: modelCastCost({ baseCost: 150, modifier: 0, isMp: false }),
    negative50: modelCastCost({ baseCost: 1, modifier: -50, isMp: true }),
    clampHigh: modelCastCost({ baseCost: 10, modifier: 80, isMp: true }),
    clampLow: modelCastCost({ baseCost: 10, modifier: -500, isMp: false }),
    f32Boundary: modelCastCost({ baseCost: 100, modifier: 50, isMp: true }),
  };

  const startCastCases = {
    exactMp: modelStartCast({ resourceType: 'mp', current: 30, cost: 30 }),
    mpFail: modelStartCast({ resourceType: 'mp', current: 29, cost: 30 }),
    spFail: modelStartCast({ resourceType: 'sp', current: 29, cost: 30 }),
    makeFail: modelStartCast({
      resourceType: 'mp',
      current: 100,
      cost: 30,
      makeCastOk: false,
    }),
    addFail: modelStartCast({
      resourceType: 'mp',
      current: 100,
      cost: 30,
      addCastOk: false,
    }),
    componentSuccess: modelComponentStartCast({
      resourceType: 'mp',
      current: 100,
      cost: 30,
      instanceResult: 1,
    }),
    componentFail: modelComponentStartCast({
      resourceType: 'mp',
      current: 100,
      cost: 30,
      instanceResult: 0,
    }),
  };

  const castBodyCases = {
    waiting: modelCastBody({
      elapsed: 99,
      totalTime: 100,
      artMpFieldAt2c: 1,
      artSpFieldAt2e: 1,
      castMpCostAt1c: 30,
      castSpCostAt20: 20,
      currentMp: 100,
      currentSp: 80,
      dispatchOutcome: 'success',
      itemInstanceAtCast0c: 0x2001,
      casterSpawnTypeAt4: 2,
    }),
    success: modelCastBody({
      elapsed: 100,
      totalTime: 100,
      artMpFieldAt2c: 1,
      artSpFieldAt2e: 1,
      castMpCostAt1c: 30,
      castSpCostAt20: 20,
      currentMp: 100,
      currentSp: 80,
      dispatchOutcome: 'success',
      itemInstanceAtCast0c: 0x2001,
      casterSpawnTypeAt4: 2,
    }),
    bulletFailure: modelCastBody({
      elapsed: 120,
      totalTime: 100,
      artMpFieldAt2c: 1,
      artSpFieldAt2e: 1,
      castMpCostAt1c: 30,
      castSpCostAt20: 20,
      currentMp: 100,
      currentSp: 80,
      dispatchOutcome: 'bullet-add-failure',
      itemInstanceAtCast0c: 0x2001,
      casterSpawnTypeAt4: 2,
    }),
    scheduleFailure: modelCastBody({
      elapsed: 120,
      totalTime: 100,
      artMpFieldAt2c: 1,
      artSpFieldAt2e: 1,
      castMpCostAt1c: 30,
      castSpCostAt20: 20,
      currentMp: 100,
      currentSp: 80,
      dispatchOutcome: 'schedule-failure',
      itemInstanceAtCast0c: 0x2001,
      casterSpawnTypeAt4: 2,
    }),
    nonItemSuccess: modelCastBody({
      elapsed: 100,
      totalTime: 100,
      artMpFieldAt2c: 1,
      artSpFieldAt2e: 1,
      castMpCostAt1c: 30,
      castSpCostAt20: 20,
      currentMp: 100,
      currentSp: 80,
      dispatchOutcome: 'success',
      itemInstanceAtCast0c: 0,
      casterSpawnTypeAt4: 2,
    }),
  };

  const dispatchCases = {
    bullet: modelCastTargetDispatch({ bulletArt: 7, artType: 2 }),
    group: modelCastTargetDispatch({ bulletArt: 0, artType: 2 }),
    areaExceptMe: modelCastTargetDispatch({ bulletArt: 0, artType: 3 }),
    groupSelect: modelCastTargetDispatch({ bulletArt: 0, artType: 5 }),
    areaDefault: modelCastTargetDispatch({ bulletArt: 0, artType: 99 }),
  };

  const candidateBase = {
    present: true,
    exists: true,
    correctArtTarget: true,
    artHostility: 1,
    hostileOk: true,
    friendlyOk: false,
  };
  const groupCases = {
    singleFallback: modelGroupCastOutcome({
      casterPartyHandle: 0,
      effectMaxRadius: 200,
    }),
    teamHitAtBoundary: modelGroupCastOutcome({
      casterPartyHandle: 7,
      effectMaxRadius: 200,
      members: [{
        ...candidateBase,
        distance: Math.fround(10),
      }],
    }),
    teamMiss: modelGroupCastOutcome({
      casterPartyHandle: 7,
      effectMaxRadius: 200,
      members: [{
        ...candidateBase,
        distance: 10.0001,
      }],
    }),
    wrongHostility: modelGroupCastOutcome({
      casterPartyHandle: 7,
      effectMaxRadius: 200,
      members: [{
        ...candidateBase,
        hostileOk: false,
        distance: 1,
      }],
    }),
    missingGroup: modelGroupCastOutcome({
      casterPartyHandle: 7,
      groupFound: false,
      effectMaxRadius: 200,
    }),
    groupSelectHit: modelGroupCastOutcome({
      mode: 'groupselect',
      casterPartyHandle: 7,
      effectMaxRadius: 200,
      members: [{ ...candidateBase, distance: 9 }],
    }),
    groupSelectZeroRadius: modelGroupCastOutcome({
      mode: 'groupselect',
      casterPartyHandle: 7,
      effectMaxRadius: 0,
      members: [{ ...candidateBase, distance: 0 }],
    }),
    groupZeroRadius: modelGroupCastOutcome({
      casterPartyHandle: 7,
      effectMaxRadius: 0,
      members: [{ ...candidateBase, distance: 0 }],
    }),
    groupSelectZeroRadiusSingleFallback: modelGroupCastOutcome({
      mode: 'groupselect',
      casterPartyHandle: 0,
      effectMaxRadius: 0,
      members: [{ ...candidateBase, distance: 0 }],
    }),
    groupMissingBeforeRadius: modelGroupCastOutcome({
      casterPartyHandle: 7,
      groupFound: false,
      effectMaxRadius: 0,
      members: [{ ...candidateBase, distance: 0 }],
    }),
    groupSelectRadiusBeforeMissing: modelGroupCastOutcome({
      mode: 'groupselect',
      casterPartyHandle: 7,
      groupFound: false,
      effectMaxRadius: 0,
      members: [{ ...candidateBase, distance: 0 }],
    }),
  };

  const areaCases = {
    hitAtBoundary: modelAreaCastOutcome({
      casterSpawnId: 1,
      effectMaxRadius: 200,
      neighborCap: 2,
      candidates: [
        { ...candidateBase, spawnId: 2, distance: Math.fround(10) },
      ],
    }),
    capStops: modelAreaCastOutcome({
      casterSpawnId: 1,
      effectMaxRadius: 200,
      neighborCap: 1,
      candidates: [
        { ...candidateBase, spawnId: 2, distance: 5 },
        { ...candidateBase, spawnId: 3, distance: 5 },
      ],
    }),
    fallback: modelAreaCastOutcome({
      casterSpawnId: 1,
      effectMaxRadius: 200,
      candidates: [{ ...candidateBase, spawnId: 2, distance: 11 }],
    }),
    exceptMeSkips: modelAreaCastOutcome({
      exceptMe: true,
      casterSpawnId: 1,
      effectMaxRadius: 200,
      neighborCap: 2,
      candidates: [
        { ...candidateBase, spawnId: 1, distance: 0 },
        { ...candidateBase, spawnId: 2, distance: 5, directionAllowed: true },
      ],
    }),
    exceptMeDirection: modelAreaCastOutcome({
      exceptMe: true,
      casterSpawnId: 1,
      effectMaxRadius: 200,
      candidates: [{
        ...candidateBase,
        spawnId: 2,
        distance: 5,
        directionAllowed: false,
      }],
    }),
    adjustExpands: modelAreaCastOutcome({
      casterSpawnId: 1,
      effectMaxRadius: 200,
      distanceAdjustment: 2,
      neighborCap: 2,
      candidates: [{
        ...candidateBase,
        spawnId: 2,
        distance: 15,
        distanceAdjustmentEligible: true,
      }],
    }),
    exceptMeCountsHits: modelAreaCastOutcome({
      exceptMe: true,
      casterSpawnId: 1,
      effectMaxRadius: 200,
      neighborCap: 5,
      candidates: [
        { ...candidateBase, spawnId: 2, distance: 5, directionAllowed: true },
        { ...candidateBase, spawnId: 3, distance: 6, directionAllowed: true },
      ],
    }),
    exceptMeZeroRadius: modelAreaCastOutcome({
      exceptMe: true,
      casterSpawnId: 1,
      effectMaxRadius: 0,
      candidates: [{ ...candidateBase, spawnId: 2, distance: 0 }],
    }),
    zeroRadiusSelfOnly: modelAreaCastOutcome({
      casterSpawnId: 1,
      effectMaxRadius: 0,
      candidates: [],
    }),
  };

  const damageGateBase = {
    casterPresent: true,
    targetPresent: true,
    artPresent: true,
    mode: 0,
    casterFlagMasked: 0,
    targetFlagMasked: 0,
    targetHp: 100,
    indestructibleResult: 0,
  };
  const damageCases = {
    allowed: modelDirectDamageGate(damageGateBase),
    casterNull: modelDirectDamageGate({ ...damageGateBase, casterPresent: false }),
    targetNull: modelDirectDamageGate({ ...damageGateBase, targetPresent: false }),
    artNull: modelDirectDamageGate({ ...damageGateBase, artPresent: false }),
    badMode: modelDirectDamageGate({ ...damageGateBase, mode: 4 }),
    casterFlag: modelDirectDamageGate({ ...damageGateBase, casterFlagMasked: 0x200 }),
    targetFlag: modelDirectDamageGate({ ...damageGateBase, targetFlagMasked: 0x200 }),
    deadTarget: modelDirectDamageGate({ ...damageGateBase, targetHp: 0 }),
    indestructible: modelDirectDamageGate({
      ...damageGateBase,
      indestructibleResult: 1,
    }),
    nonPvxCap: modelDirectDamageCap({
      pvx: false,
      hitpoint: 100,
      targetHp: 50,
      maxHp: 100,
      currentHp: 80,
      resistedDamage: 0,
    }),
    nonPvxSiege: modelDirectDamageCap({
      pvx: false,
      hitpoint: 100,
      targetHp: 50,
      maxHp: 100,
      currentHp: 80,
      resistedDamage: 0,
      siegeAdjustment: -2.5,
    }),
    pvxCap: modelDirectDamageCap({
      pvx: true,
      hitpoint: 6000,
      pvxBalance: 2,
      targetHp: 12,
      maxHp: 100,
      currentHp: 80,
      resistedDamage: 50,
    }),
  };

  const hpCases = {
    nullVictim: modelGeneralHpDamage({
      victimPresent: false,
      hp: 100,
      delta: -100,
      rawKind: 2,
      mode: 0,
      wimpyDamageCleared: false,
    }),
    nonlethalMode5: modelGeneralHpDamage({
      victimPresent: true,
      hp: 50,
      delta: -10,
      rawKind: 5,
      mode: 5,
      wimpyDamageCleared: false,
    }),
    exactLethalMode6: modelGeneralHpDamage({
      victimPresent: true,
      hp: 50,
      delta: -50,
      rawKind: 5,
      mode: 6,
      wimpyDamageCleared: false,
    }),
    overkill: modelGeneralHpDamage({
      victimPresent: true,
      hp: 4,
      delta: -50,
      rawKind: 2,
      mode: 6,
      wimpyDamageCleared: true,
    }),
  };

  const xpCases = {
    half: modelKillXpSplit({ totalExp: 100, skillPortion: 50 }),
    f32Under: modelKillXpSplit({ totalExp: 53, skillPortion: 50 }),
    lowOne: modelKillXpSplit({ totalExp: 1, skillPortion: 100 }),
    zeroPortion: modelKillXpSplit({ totalExp: 19170, skillPortion: 0 }),
    skillSingle: modelApplySkillExperience(
      { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 21 },
      21,
      simpleSkillRequirement,
    ),
    skillTwo: modelApplySkillExperience(
      { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 21 },
      52,
      simpleSkillRequirement,
    ),
    skillRemainder: modelApplySkillExperience(
      { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 21 },
      53,
      simpleSkillRequirement,
    ),
    skillCapDiscard: modelApplySkillExperience(
      { totalSkillLevel: 999, availableSkillPoints: 10, skillExp: 0, reqSkillExp: 0 },
      1,
      simpleSkillRequirement,
    ),
    questNormal: modelQuestSkillTransfer({
      character: {
        totalSkillLevel: 0,
        availableSkillPoints: 0,
        skillExp: 0,
        reqSkillExp: 21,
      },
      characterExp: 100,
      portion: 50,
      requirementForLevel: simpleSkillRequirement,
    }),
    questCapRefund: modelQuestSkillTransfer({
      character: {
        totalSkillLevel: 999,
        availableSkillPoints: 10,
        skillExp: 0,
        reqSkillExp: 0,
      },
      characterExp: 1,
      portion: 100,
      requirementForLevel: simpleSkillRequirement,
    }),
    questAlreadyCap: modelQuestSkillTransfer({
      character: {
        totalSkillLevel: 1000,
        availableSkillPoints: 10,
        skillExp: 0,
        reqSkillExp: 0,
      },
      characterExp: 100,
      portion: 50,
      requirementForLevel: simpleSkillRequirement,
    }),
  };

  const packetCases = {
    full: modelPacket133Fields({
      charDelta: 50,
      baseExp: 30,
      npcBonus: 10,
      zoneBonus: 10,
      currentExp: 70,
      requiredExp: 100,
      skillDeduct: 50,
      availableSkillPoints: 3,
      currentSkillExp: 29,
      requiredSkillExp: 31,
      totalSkillLevel: 1,
      warDelta: 5,
      warPoints: 2,
      warExp: 120,
      warRequiredExp: 500,
      warLevel: 3,
    }),
  };

  const killRoutes = {
    party: modelKillExperienceRoute({ partyHandle: 7 }),
    single: modelKillExperienceRoute({ partyHandle: 0 }),
  };

  return {
    slotCases,
    costCases,
    startCastCases,
    castBodyCases,
    dispatchCases,
    groupCases,
    areaCases,
    damageCases,
    hpCases,
    xpCases,
    packetCases,
    killRoutes,
  };
}

export function modelExpectations(models) {
  const same = (left, right) => isDeepStrictEqual(left, right);
  return [
    ['model.slot.category2-rejected-by-index', models.slotCases.category2ValidButIndexRejected.accepted === false && models.slotCases.category2ValidButIndexRejected.stage === 'get_items_idx', 'is_valid_slotno 接受 category2，但 get_items_idx 返回 -2，完整链拒绝'],
    ['model.slot.category6-zero-rejected', models.slotCases.category6ZeroRejectedByIndex.accepted === false && models.slotCases.category6ZeroRejectedByIndex.itemIndex === -1, 'category6 slot0 不原地递减，最终 raw0 被判为 -1'],
    ['model.slot.category6-decrement-sentinel', models.slotCases.category6Slot1DecrementRejected.accepted === false && models.slotCases.category6Slot1DecrementRejected.mutatedSlot === 0, 'category6 slot1 原地减为 0 后触发 raw0 sentinel'],
    ['model.slot.category6-slot2-index0', models.slotCases.category6Slot2DecrementAccepted.accepted === true && models.slotCases.category6Slot2DecrementAccepted.itemIndex === 0, 'category6 slot2 减为 1 再得到 itemIndex 0'],
    ['model.slot.category6-slot8-index6', models.slotCases.category6Slot8Accepted.accepted === true && models.slotCases.category6Slot8Accepted.itemIndex === 6, 'category6 最大允许 slot8，映射到 itemIndex 6'],
    ['model.slot.category8-slot7', models.slotCases.category8Slot7Accepted.itemIndex === 6, 'category8 slot7 映射到 itemIndex 6'],
    ['model.slot.category13-slot1', models.slotCases.category13Slot1Accepted.itemIndex === 0, 'category13 slot1 映射到 itemIndex 0'],
    ['model.slot.category4-out-of-bounds', models.slotCases.category4OutOfBounds.stage === 'is_valid_slotno' && models.slotCases.category4OutOfBounds.accepted === false, 'category4 slot120 在 is_valid_slotno 拒绝'],
    ['model.slot.category4-slot255-gated', models.slotCases.category4Slot255Rejected.stage === 'is_valid_slotno' && models.slotCases.category4Slot255Rejected.itemIndex === null, 'category4 最大允许 slot119，slot255 在 is_valid_slotno 先行拒绝'],
    ['model.slot.category4-direct-index-255-gated', models.slotCases.category4Index255Rejected === -2, '即便直接调用 get_items_idx(4,255)，类别范围门也先返回 -2'],
    ['model.slot.raw-0xff-correction', models.slotCases.rawSentinel255 === -3, 'get_items_idx 机器码比较 0xff，而非旧文档 0xffff，raw0x00ff -> -3'],
    ['model.slot.raw-zero', models.slotCases.rawZero === -1, 'raw0 -> -1'],
    ['model.slot.raw-0xffff-correction', models.slotCases.raw0xffff === 0xfffe, 'raw0xffff -> 0xfffe，不触发 -3 sentinel'],
    ['model.itemins.negative-no-lower-bound', models.slotCases.negativeInstance === ((0x1000 + 0xd28 - 84) >>> 0), 'get_itemins_by_items_idx 无负下界，负索引仍形成地址'],
    ['model.itemins.max-130', models.slotCases.maxInstance === ((0x1000 + 0xd28 + 130 * 84) >>> 0), 'idx=130 返回 spawn+0xd28+130*84'],
    ['model.itemins.over-130', models.slotCases.overMaxInstance === null, 'idx>130 返回空指针'],

    ['model.cost.mp150', models.costCases.mp150.modifierOffset === 0xb9c && models.costCases.mp150.cost === 149, 'MP 读取 +0xb9c，150 基数按 f32 0.01 截断为 149'],
    ['model.cost.sp150', models.costCases.sp150.modifierOffset === 0xba0 && models.costCases.sp150.cost === 149, 'SP 读取 +0xba0，150 基数截断为 149'],
    ['model.cost.negative50', models.costCases.negative50.scaledInteger === 150 && models.costCases.negative50.cost === 1, 'modifier=-50 时 (100+50)*1 截断为 1'],
    ['model.cost.clamp-high', models.costCases.clampHigh.clampedModifier === 75 && models.costCases.clampHigh.cost === 2, 'modifier>75 先夹到 75'],
    ['model.cost.clamp-low', models.costCases.clampLow.clampedModifier === -400 && models.costCases.clampLow.cost === 49, 'modifier<-400 先夹到 -400'],
    ['model.cost.f32-boundary', models.costCases.f32Boundary.cost === 49, '5000*f32(0.01) 严格截断为 49'],

    ['model.startcast.exact-equality', models.startCastCases.exactMp.ok === true && models.startCastCases.exactMp.deducted === 0, 'cost==current 通过，pending 阶段尚未扣费'],
    ['model.startcast.mp-shortfall', models.startCastCases.mpFail.badArt === 10, 'MP 不足返回 BadArt10'],
    ['model.startcast.sp-shortfall', models.startCastCases.spFail.badArt === 11, 'SP 不足返回 BadArt11'],
    ['model.startcast.make-fail', models.startCastCases.makeFail.badArt === 13 && models.startCastCases.makeFail.deducted === 0 && models.startCastCases.makeFail.castFreed === false, 'make_cast 返回 0 时直接 BadArt13，不扣资源且无 cast 可释放'],
    ['model.startcast.add-fail', models.startCastCases.addFail.badArt === 13 && models.startCastCases.addFail.castFreed === true && models.startCastCases.addFail.casterCastPointerCleared === true, 'add_cast 失败释放 cast、清 caster+e60 并 BadArt13，不扣资源'],
    ['model.startcast.component-success', models.startCastCases.componentSuccess.ok === true && models.startCastCases.componentSuccess.deducted === 30 && models.startCastCases.componentSuccess.currentAfter === 70, 'component 路径仅 spawn_cast_instance_art 成功后扣资源'],
    ['model.startcast.component-fail', models.startCastCases.componentFail.badArt === null && models.startCastCases.componentFail.helperCalled === true && models.startCastCases.componentFail.deducted === 0, 'component 路径调用 instance 后返回 0 时静默结束，不扣资源也不发 BadArt'],

    ['model.castbody.waiting', models.castBodyCases.waiting.completed === false && models.castBodyCases.waiting.mpAfter === 100 && models.castBodyCases.waiting.spAfter === 80 && models.castBodyCases.waiting.itemConsumed === false, 'elapsed<totalTime 不扣资源也不消费物品'],
    ['model.castbody.success-order', same(models.castBodyCases.success.trace, ['deduct-mp:30', 'update-mana', 'deduct-sp:20', 'update-stamina', 'consume-item:8193', 'dispatch:success']) && models.castBodyCases.success.mpAfter === 70 && models.castBodyCases.success.spAfter === 60 && models.castBodyCases.success.itemConsumed === true, 'cast_body 完成时依次扣 MP、扣 SP、条件消费物品，再分派目标'],
    ['model.castbody.non-item-no-consume', models.castBodyCases.nonItemSuccess.itemConsumed === false && !models.castBodyCases.nonItemSuccess.trace.some((entry) => entry.startsWith('consume-item:')), 'cast+0x0c 为空时不消费物品'],
    ['model.castbody.bullet-failure-no-refund', models.castBodyCases.bulletFailure.badArt === 13 && models.castBodyCases.bulletFailure.status === 0 && models.castBodyCases.bulletFailure.mpAfter === 70 && models.castBodyCases.bulletFailure.itemConsumed === true && models.castBodyCases.bulletFailure.refunded === 0 && models.castBodyCases.bulletFailure.trace.includes('no-item-rollback'), 'bullet 入列失败发生在已扣资源/消费物品之后，BadArt13、清 cast 状态且不退款、不回滚物品'],
    ['model.castbody.schedule-failure', models.castBodyCases.scheduleFailure.refunded === 0 && models.castBodyCases.scheduleFailure.itemConsumed === true && models.castBodyCases.scheduleFailure.trace.includes('schedule-failure:no-refund') && models.castBodyCases.scheduleFailure.trace.includes('no-item-rollback'), '调度/事件失败路径不退款且不回滚已消费物品'],
    ['model.castbody.dispatch-bullet', models.dispatchCases.bullet.path === 'bullet', 'art+0x160 非零优先走 bullet'],
    ['model.castbody.dispatch-group', models.dispatchCases.group.call === 'group_cast_art', 'art+0x20=2 走 group_cast_art'],
    ['model.castbody.dispatch-area-except', models.dispatchCases.areaExceptMe.call === 'area_cast_art_except_me', 'art+0x20=3 走 area_cast_art_except_me'],
    ['model.castbody.dispatch-groupselect', models.dispatchCases.groupSelect.call === 'groupselect_cast_art', 'art+0x20=5 走 groupselect_cast_art'],
    ['model.castbody.dispatch-area-default', models.dispatchCases.areaDefault.call === 'area_cast_art', '其余 art+0x20 值走 area_cast_art'],

    ['model.target.group-single-fallback', models.groupCases.singleFallback.fallback === 'single-cast_art' && models.groupCases.singleFallback.spawnArtHit === false, 'caster+b94=0 时走单个 cast_art，不触发零命中 spawn_art_hit'],
    ['model.target.group-boundary', models.groupCases.teamHitAtBoundary.hits === 1 && models.groupCases.teamHitAtBoundary.spawnArtHit === false, 'distance 等于 effectMaxRadius*0.05 时命中'],
    ['model.target.group-miss', models.groupCases.teamMiss.hits === 0 && models.groupCases.teamMiss.spawnArtHit === true, '团队路径零命中后调用 spawn_art_hit'],
    ['model.target.group-hostility', models.groupCases.wrongHostility.hits === 0, 'art hostility=1 时 hostile 检查失败过滤'],
    ['model.target.group-missing-group', models.groupCases.missingGroup.fallback === 'missing-group' && models.groupCases.missingGroup.returnValue === 0, '团队句柄非零但 find_group 失败立即返回'],
    ['model.target.groupselect-return-one', models.groupCases.groupSelectHit.returnValue === 1 && models.groupCases.groupSelectHit.hits === 1, 'groupselect_cast_art 路径返回 1'],
    ['model.target.groupselect-zero-radius', models.groupCases.groupSelectZeroRadius.returnValue === 0 && models.groupCases.groupSelectZeroRadius.spawnArtHit === false, 'groupselect effectMaxRadius=0 早期返回 0'],
    ['model.target.group-zero-radius', models.groupCases.groupZeroRadius.returnValue === 0 && models.groupCases.groupZeroRadius.fallback === 'early-zero-radius', 'group 在 find_group 成功后检测 effectMaxRadius=0 并返回 0'],
    ['model.target.groupselect-single-before-radius', models.groupCases.groupSelectZeroRadiusSingleFallback.fallback === 'single-cast_art' && models.groupCases.groupSelectZeroRadiusSingleFallback.returnValue === 1, 'party handle 为 0 时先走单目标 cast_art，不进入零半径早退'],
    ['model.target.group-find-before-radius', models.groupCases.groupMissingBeforeRadius.fallback === 'missing-group' && models.groupCases.groupMissingBeforeRadius.returnValue === 0, 'group_cast_art 先 find_group；缺失时早退先于半径零检查'],
    ['model.target.groupselect-radius-before-find', models.groupCases.groupSelectRadiusBeforeMissing.fallback === 'early-zero-radius' && models.groupCases.groupSelectRadiusBeforeMissing.returnValue === 0, 'groupselect_cast_art 先检查 effectMaxRadius=0，再调用 find_group'],
    ['model.target.area-boundary', models.areaCases.hitAtBoundary.hits === 1 && models.areaCases.hitAtBoundary.spawnArtHit === false, 'area 邻居 distance 等于缩放半径时命中'],
    ['model.target.area-cap-stop', models.areaCases.capStops.hits === 1 && models.areaCases.capStops.scanStopped === true && models.areaCases.capStops.visited.length === 1, '命中数达到 art+0x18c cap 时停止邻居扫描'],
    ['model.target.area-fallback', models.areaCases.fallback.hits === 0 && models.areaCases.fallback.spawnArtHit === true, 'area 零命中后调用 spawn_art_hit'],
    ['model.target.area-except-me', models.areaCases.exceptMeSkips.hits === 1 && same(models.areaCases.exceptMeSkips.visited, [1, 2]), 'area_cast_art_except_me 跳过 caster 自身后命中其他目标'],
    ['model.target.area-direction', models.areaCases.exceptMeDirection.hits === 0 && models.areaCases.exceptMeDirection.spawnArtHit === true, 'except-me 方向门失败不命中'],
    ['model.target.area-adjust', models.areaCases.adjustExpands.hits === 1, 'art+0x18e 可触发距离调整扩大命中半径'],
    ['model.target.area-except-me-return-count', models.areaCases.exceptMeCountsHits.hits === 2 && models.areaCases.exceptMeCountsHits.returnValue === 2, 'area_cast_art_except_me 返回实际命中数'],
    ['model.target.area-except-me-zero-radius', models.areaCases.exceptMeZeroRadius.returnValue === 0 && models.areaCases.exceptMeZeroRadius.hits === 0, 'area_cast_art_except_me 半径非正时直接返回 0'],
    ['model.target.area-zero-radius-self', models.areaCases.zeroRadiusSelfOnly.hits === 1 && models.areaCases.zeroRadiusSelfOnly.returnValue === 1 && models.areaCases.zeroRadiusSelfOnly.fallback === 'caster-self-cast-art', 'area_cast_art 零半径走 caster 单目标 cast_art 并返回 1'],

    ['model.damage.gate-pass', models.damageCases.allowed.allowed === true, '全部伤害门通过'],
    ['model.damage.gate-caster-null', models.damageCases.casterNull.reason === 'caster-null', 'caster 为空拒绝'],
    ['model.damage.gate-target-null', models.damageCases.targetNull.reason === 'target-null', 'target 为空拒绝'],
    ['model.damage.gate-art-null', models.damageCases.artNull.reason === 'art-null', 'art 为空拒绝'],
    ['model.damage.gate-mode', models.damageCases.badMode.reason === 'mode-out-of-range', 'mode 不在 0..3 拒绝'],
    ['model.damage.gate-caster-flag', models.damageCases.casterFlag.reason === 'caster-flag', 'caster+0x170 & 0x200 拒绝'],
    ['model.damage.gate-target-flag', models.damageCases.targetFlag.reason === 'target-flag', 'target+0x170 & 0x200 拒绝'],
    ['model.damage.gate-dead', models.damageCases.deadTarget.reason === 'target-dead-or-zero', 'target HP<=0 拒绝'],
    ['model.damage.gate-indestructible', models.damageCases.indestructible.reason === 'indestructible', 'is_indestructible_object_spawn==1 拒绝'],
    ['model.damage.nonpvx-cap', models.damageCases.nonPvxCap.damage === 20 && models.damageCases.nonPvxCap.outFlag === 0, '非 PVX 伤害按 maxHp-hp 上限截断并强制 outFlag=0'],
    ['model.damage.nonpvx-siege-adjust', models.damageCases.nonPvxSiege.postCapDamage === 20 && models.damageCases.nonPvxSiege.damage === 17, '非 PVX 上限后叠加 siege 调整并向零截断为 17'],
    ['model.damage.pvx-cap', models.damageCases.pvxCap.branch === 'pvx' && models.damageCases.pvxCap.damage === 12 && models.damageCases.pvxCap.balancedHitpoint === 12000 && models.damageCases.pvxCap.pvxScaledHitpoint === 119, 'PVX 路径先乘 balance 得 12000，再按 f32 0.01 截断为 119，之后受抵抗/目标 HP 约束'],
    ['model.hp.null-victim', models.hpCases.nullVictim.returnValue === 0 && models.hpCases.nullVictim.state === null, '空 victim 返回 0'],
    ['model.hp.nonlethal-mode5', models.hpCases.nonlethalMode5.state.hp === 40 && models.hpCases.nonlethalMode5.trace.includes('injury-break') && models.hpCases.nonlethalMode5.trace.includes('close-craft:8'), '负 delta 且余 HP>0 触发受伤折断/速度，mode5 关闭制作'],
    ['model.hp.exact-lethal', models.hpCases.exactLethalMode6.returnValue === 1 && models.hpCases.exactLethalMode6.state.hp === 0 && models.hpCases.exactLethalMode6.trace.includes('close-gathering:8'), 'exact lethal 返回 1，mode6 关闭采集且不清 injury 标记'],
    ['model.hp.overkill', models.hpCases.overkill.state.hp === 0 && models.hpCases.overkill.returnValue === 1, 'overkill 将 HP 夹到 0'],

    ['model.xp.half', models.xpCases.half.skillDeduct === 50 && models.xpCases.half.characterDelta === 50, '100 经验按 50% 分账为角色 50/技能 50'],
    ['model.xp.f32-under', models.xpCases.f32Under.skillDeduct === 26 && models.xpCases.f32Under.characterDelta === 27, 'f32(0.01)*2650 截断体现 26.4999 -> 26 而非四舍五入 27'],
    ['model.xp.low-one', models.xpCases.lowOne.skillDeduct === 1 && models.xpCases.lowOne.characterDelta === 0, '1 经验且 100% 分账时技能扣除 1'],
    ['model.xp.zero-portion', models.xpCases.zeroPortion.skillDeduct === 0 && models.xpCases.zeroPortion.characterDelta === 19170, '0% 技能占比全部归角色'],
    ['model.skill.single-level', models.xpCases.skillSingle.totalSkillLevel === 1 && models.xpCases.skillSingle.skillExp === 0 && models.xpCases.skillSingle.availableSkillPoints === 1, '21 技能经验升至 1 级并增加 1 可用点'],
    ['model.skill.two-levels', models.xpCases.skillTwo.totalSkillLevel === 2 && models.xpCases.skillTwo.skillExp === 0 && models.xpCases.skillTwo.availableSkillPoints === 2, '52 技能经验连续升至 2 级'],
    ['model.skill.remainder', models.xpCases.skillRemainder.totalSkillLevel === 2 && models.xpCases.skillRemainder.skillExp === 1, '53 技能经验升至 2 级后余 1'],
    ['model.skill.cap-discard', models.xpCases.skillCapDiscard.totalSkillLevel === 1000 && models.xpCases.skillCapDiscard.skillExp === 0 && models.xpCases.skillCapDiscard.reqSkillExp === 0, '直接奖励在 999->1000 时丢弃溢出经验'],
    ['model.quest.normal', models.xpCases.questNormal.characterExp === 50 && models.xpCases.questNormal.character.totalSkillLevel === 1 && models.xpCases.questNormal.character.skillExp === 29, '任务 50% 转移 50 经验后角色余 50、技能升 1 级余 29'],
    ['model.quest.cap-refund', models.xpCases.questCapRefund.characterExp === 1 && models.xpCases.questCapRefund.refundedOverflow === 1 && models.xpCases.questCapRefund.character.totalSkillLevel === 1000, '999 级转移溢出经验退回角色经验'],
    ['model.quest.already-cap', models.xpCases.questAlreadyCap.returnValue === 0 && models.xpCases.questAlreadyCap.characterExp === 100, '1000 级时 take_skillexp_from_exp 直接返回 0'],

    ['model.notify133.offset-map', models.packetCases.full.payload.charDelta.offset === 0x08 && models.packetCases.full.payload.skillDeduct.offset === 0x20 && models.packetCases.full.payload.warLevel.offset === 0x44, '0x133 payload 偏移 +08..+44 与字段映射一致'],
    ['model.notify133.header', models.packetCases.full.magic === 0xb38c && models.packetCases.full.length === 0x44 && models.packetCases.full.opcode === 0x133 && models.packetCases.full.copyBytes === 0x48, '0x133 magic/len/opcode 与 0x48 B 复制长度一致'],
    ['model.kill.party-route', same(models.killRoutes.party.calls, ['get_exp_from_partykill']), 'party handle 非零走 get_exp_from_partykill'],
    ['model.kill.single-route', same(models.killRoutes.single.calls, ['get_exp_from_singlekill']), 'party handle 为 0 走 get_exp_from_singlekill'],
  ];
}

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
  return `0x${(value >>> 0).toString(16).padStart(width, '0')}`;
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

function uniqueFunctionSymbol(elf, name) {
  const matches = elf.symbolByName.get(name) ?? [];
  if (matches.length !== 1) {
    throw new Error(`expected one symbol for ${name}, got ${matches.length}`);
  }
  return matches[0];
}

function callTranscript(calls, { includeFunction = true } = {}) {
  return calls
    .map((call) =>
      includeFunction
        ? `${call.function ?? call.source}:${call.site ?? call.siteHex}:${call.bytes}\n`
        : `${call.site ?? call.siteHex}:${call.bytes}\n`)
    .join('');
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
  const badArtCalls = [];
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
      const call = {
        source: symbol.name,
        site: instruction.va,
        siteHex: hex(instruction.va),
        target: instruction.relativeTarget,
        targetHex: hex(instruction.relativeTarget),
        targetName: targetSymbol?.name ?? null,
        bytes: instruction.bytes,
      };
      allCalls.push(call);
      if (instruction.relativeTarget === BADART_TARGET) {
        badArtCalls.push(call);
      }
    }
  }
  badArtCalls.sort((left, right) => left.site - right.site);
  return {
    functions,
    instructionCount,
    decodeErrors,
    allCalls,
    badArtCalls,
  };
}

export function verifyCombatGrowthChainEvidence() {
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
  if (!zoned) {
    throw new Error('canonical zoned ELF input is unavailable');
  }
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
    elf.sectionHeaderStringIndex === TEXT_CENSUS_SPEC.sectionHeaderStringIndex,
    elf.sectionHeaderStringIndex,
  );

  const loadSegments = elf.programHeaders.filter((segment) => segment.type === 1);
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
    isDeepStrictEqual(loadSegments[0], TEXT_CENSUS_SPEC.loadSegments[0]),
    loadSegments[0] ?? null,
  );
  collector.add(
    'elf.program-header',
    'elf.program-header.second-load',
    'second PT_LOAD maps 0x08167000 data/bss and imports the frozen 398,884,032-byte memory image',
    isDeepStrictEqual(loadSegments[1], TEXT_CENSUS_SPEC.loadSegments[1]),
    loadSegments[1] ?? null,
  );

  const sectionEvidence = SECTION_SPECS.map((spec) => {
    const summary = elf.sectionSummary(spec.name);
    const pass =
      summary.type === spec.type
      && summary.address === spec.address
      && summary.offset === spec.offset
      && summary.size === spec.size
      && summary.sha256 === spec.sha256;
    collector.add(
      'elf.section',
      `elf.section.${spec.id}`,
      `${spec.name} metadata and bytes match frozen address/offset/size/SHA-256`,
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
    '47 frozen function symbols are declared for the combat-growth chain',
    FUNCTION_SPECS.length === 47,
    FUNCTION_SPECS.length,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.function-spec-unique',
    'frozen function names and addresses are unique',
    new Set(FUNCTION_SPECS.map((spec) => spec.name)).size === FUNCTION_SPECS.length
      && new Set(FUNCTION_SPECS.map((spec) => spec.address)).size
        === FUNCTION_SPECS.length,
    {
      count: FUNCTION_SPECS.length,
      names: FUNCTION_SPECS.map((spec) => spec.name),
    },
  );

  const decodedByName = new Map();
  const spanEvidence = FUNCTION_SPECS.map((spec) => {
    const matches = elf.symbolByName.get(spec.name) ?? [];
    const symbol = matches.length === 1 ? matches[0] : null;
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
    const paddingBytes = symbol && spanBytes
      ? spanBytes.subarray(symbol.size)
      : Buffer.alloc(0);
    const spanPass =
      symbol !== null
      && symbol.value === spec.address
      && symbol.size === spec.size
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
      && decodedBytes === spec.size
      && instructions[instructions.length - 1].va
        + instructions[instructions.length - 1].size
        === spec.address + spec.size;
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
    decodedByName.set(spec.name, instructions);
    const transcript = instructions
      .map((instruction) =>
        `${hex(instruction.va)}:${instruction.bytes}:${instruction.text}\n`,
      )
      .join('');
    return {
      name: spec.name,
      address: hex(spec.address),
      stSize: spec.size,
      spanSize: spec.spanSize,
      spanSha256: spanHash,
      expectedSpanSha256: spec.spanSha256,
      paddingBytes: paddingBytes.toString('hex'),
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
    const width = spec.type === 'f32' ? 4 : 8;
    const bytes = elf.readVirtual(spec.address, width);
    const bytesHex = bytes.toString('hex');
    const observedValue =
      spec.type === 'f32' ? bytes.readFloatLE(0) : bytes.readDoubleLE(0);
    const pass =
      bytesHex === spec.bytesHex
      && Object.is(observedValue, spec.value);
    collector.add(
      'elf.constant',
      `elf.constant.${spec.id}`,
      `${spec.id} bytes and ${spec.type} value match frozen constant`,
      pass,
      {
        address: hex(spec.address),
        bytesHex,
        observedValue,
        expectedValue: spec.value,
      },
    );
    return {
      id: spec.id,
      address: hex(spec.address),
      type: spec.type,
      bytesHex,
      value: observedValue,
    };
  });

  const anchorEvidence = BYTE_ANCHORS.map((spec) => {
    const address = hexToInt(spec.address);
    const bytesHex = elf
      .readVirtual(address, spec.bytesHex.length / 2)
      .toString('hex');
    collector.add(
      'elf.anchor',
      `elf.anchor.${spec.id}`,
      `${spec.id} exact instruction bytes at ${hex(address)}`,
      bytesHex === spec.bytesHex,
      {
        address: hex(address),
        bytesHex,
        expectedBytesHex: spec.bytesHex,
      },
    );
    return {
      id: spec.id,
      address: hex(address),
      bytesHex,
      expectedBytesHex: spec.bytesHex,
    };
  });

  const callEvidence = DIRECT_CALL_EDGES.map((spec, index) => {
    const site = hexToInt(spec.site);
    const target = hexToInt(spec.target);
    const sourceMatches = elf.symbolByName.get(spec.source) ?? [];
    const source = sourceMatches.length === 1 ? sourceMatches[0] : null;
    const targetSymbol = elf.symbolByAddress.get(target);
    const actualBytes = elf.readVirtual(site, 5);
    const expectedBytes = expectedCallBytes(site, target);
    const decoded = decodeInstruction(elf.buffer, site);
    const pass =
      source !== null
      && site >= source.value
      && site + 5 <= source.value + source.size
      && actualBytes.equals(expectedBytes)
      && decoded.kind === 'call'
      && decoded.relativeTarget === target
      && targetSymbol?.name === spec.targetName;
    collector.add(
      'elf.call',
      `elf.call.${String(index).padStart(3, '0')}.${spec.source}->${spec.targetName}`,
      `${spec.source} calls ${spec.targetName} at ${hex(site)}`,
      pass,
      {
        source: spec.source,
        sourceAddress: source ? hex(source.value) : null,
        site: hex(site),
        target: hex(target),
        targetName: targetSymbol?.name ?? null,
        bytes: actualBytes.toString('hex'),
        expectedBytes: expectedBytes.toString('hex'),
      },
    );
    return {
      source: spec.source,
      site: hex(site),
      target: hex(target),
      targetName: targetSymbol?.name ?? null,
      bytes: actualBytes.toString('hex'),
      decodedTarget: hex(decoded.relativeTarget ?? 0),
      pass,
    };
  });

  const inboundEvidence = INBOUND_CALL_SPECS.map((spec) => {
    const targetFunction = uniqueFunctionSymbol(elf, spec.targetName);
    const targetName = elf.symbolByAddress.get(targetFunction.value)?.name;
    const actual = decodedText.allCalls
      .filter(
        (call) =>
          call.target === targetFunction.value
          && call.targetName === targetName,
      )
      .map((call) => ({
        source: call.source,
        site: call.siteHex,
      }))
      .sort((left, right) => hexToInt(left.site) - hexToInt(right.site));
    const expected = spec.sites
      .map((site) => ({ source: site.source, site: `0x${site.site}` }))
      .sort((left, right) => hexToInt(left.site) - hexToInt(right.site));
    collector.add(
      'elf.inbound',
      `elf.inbound.${spec.targetName}`,
      `${spec.targetName} has the exact frozen direct-call inbound set`,
      isDeepStrictEqual(actual, expected),
      {
        target: spec.targetName,
        actual,
        expected,
      },
    );
    return {
      target: spec.targetName,
      targetAddress: hex(targetFunction.value),
      actual,
      expected,
      count: actual.length,
    };
  });

  collector.add(
    'elf.dispatch',
    'elf.dispatch.spec-count',
    'exactly three dispatch specifications are frozen',
    OPCODE_DISPATCH_SPECS.length === 3,
    OPCODE_DISPATCH_SPECS.length,
  );
  collector.add(
    'elf.dispatch',
    'elf.dispatch.unique-sites',
    'dispatch opcodes, compare sites, handlers, and call sites are unique',
    new Set(OPCODE_DISPATCH_SPECS.map((spec) => spec.opcode)).size === 3
      && new Set(OPCODE_DISPATCH_SPECS.map((spec) => spec.cmpSite)).size === 3
      && new Set(OPCODE_DISPATCH_SPECS.map((spec) => spec.handler)).size === 3
      && new Set(OPCODE_DISPATCH_SPECS.map((spec) => spec.callSite)).size === 3,
    OPCODE_DISPATCH_SPECS,
  );
  const dispatchEvidence = OPCODE_DISPATCH_SPECS.map((spec) => {
    const label = `0x${spec.opcode.toString(16).padStart(4, '0')}`;
    const compare = decodeInstruction(elf.buffer, spec.cmpSite);
    const comparePass =
      compare.va === spec.cmpSite
      && compare.mnemonic === 'cmp'
      && compare.immediate === spec.opcode;
    collector.add(
      'elf.dispatch',
      `elf.dispatch.${label}.cmp`,
      `interpret_single compares packet opcode ${label} at ${hex(spec.cmpSite)}`,
      comparePass,
      {
        opcode: spec.opcode,
        immediate: compare.immediate ?? null,
        bytes: compare.bytes,
      },
    );

    const branch = decodeInstruction(elf.buffer, spec.branchSite);
    const branchPass =
      branch.kind === 'jcc'
      && branch.mnemonic === 'je'
      && branch.relativeTarget === spec.handler;
    collector.add(
      'elf.dispatch',
      `elf.dispatch.${label}.branch`,
      `${label} equal branch lands on handler ${hex(spec.handler)}`,
      branchPass,
      {
        branchTarget: hex(branch.relativeTarget ?? 0),
        expectedHandler: hex(spec.handler),
        bytes: branch.bytes,
      },
    );

    const handlerBytes = elf.readVirtual(spec.handler, 9);
    const handlerBytesHex = handlerBytes.toString('hex');
    collector.add(
      'elf.dispatch',
      `elf.dispatch.${label}.handler`,
      `${label} handler prologue is exact and immediately precedes call site`,
      handlerBytesHex === HANDLER_PROLOGUE_HEX
        && spec.handler + handlerBytes.length === spec.callSite,
      {
        handler: hex(spec.handler),
        handlerBytesHex,
        expectedHandlerBytesHex: HANDLER_PROLOGUE_HEX,
        callSite: hex(spec.callSite),
      },
    );

    const targetSymbol = elf.symbolByAddress.get(spec.callTarget);
    const actualCallBytes = elf.readVirtual(spec.callSite, 5);
    const expectedBytes = expectedCallBytes(spec.callSite, spec.callTarget);
    const call = decodeInstruction(elf.buffer, spec.callSite);
    const callPass =
      actualCallBytes.equals(expectedBytes)
      && call.kind === 'call'
      && call.relativeTarget === spec.callTarget
      && targetSymbol?.name === spec.callName;
    collector.add(
      'elf.dispatch',
      `elf.dispatch.${label}.call`,
      `${label} handler calls ${spec.callName} at ${hex(spec.callSite)}`,
      callPass,
      {
        callTarget: hex(call.relativeTarget ?? 0),
        targetName: targetSymbol?.name ?? null,
        expectedName: spec.callName,
        bytes: actualCallBytes.toString('hex'),
        expectedBytes: expectedBytes.toString('hex'),
      },
    );

    return {
      opcode: spec.opcode,
      cmpSite: hex(spec.cmpSite),
      compareBytes: compare.bytes,
      branchSite: hex(spec.branchSite),
      branchBytes: branch.bytes,
      handler: hex(spec.handler),
      handlerPrologueHex: handlerBytesHex,
      callSite: hex(spec.callSite),
      callBytes: actualCallBytes.toString('hex'),
      callTarget: hex(spec.callTarget),
      callName: targetSymbol?.name ?? null,
      pass: comparePass && branchPass && callPass,
    };
  });

  const badArtOwnerNames = new Set(BADART_SPECS.map((spec) => spec.function));
  const functionSpecNames = new Set(FUNCTION_SPECS.map((spec) => spec.name));
  const badArtSpecCalls = decodedText.badArtCalls.filter((call) =>
    badArtOwnerNames.has(call.source));
  const badArtChainOnlyCalls = decodedText.badArtCalls.filter((call) =>
    functionSpecNames.has(call.source) && !badArtOwnerNames.has(call.source));
  const badArtOtherCalls = decodedText.badArtCalls.filter((call) =>
    !functionSpecNames.has(call.source));
  const badArtAllCalls = decodedText.badArtCalls.map((call) => ({
    function: call.source,
    site: call.siteHex,
    bytes: call.bytes,
  }));
  const badArtSpecCallEvidence = badArtSpecCalls.map((call) => ({
    function: call.source,
    site: call.siteHex,
    bytes: call.bytes,
  }));
  const badArtChainOnlyEvidence = badArtChainOnlyCalls.map((call) => ({
    function: call.source,
    site: call.siteHex,
    bytes: call.bytes,
  }));
  const badArtOtherEvidence = badArtOtherCalls.map((call) => ({
    function: call.source,
    site: call.siteHex,
    bytes: call.bytes,
  }));
  const badArtHashes = {
    all: sha256(callTranscript(badArtAllCalls)),
    spec: sha256(callTranscript(badArtSpecCallEvidence)),
    chainOnly: sha256(callTranscript(badArtChainOnlyEvidence)),
    other: sha256(callTranscript(badArtOtherEvidence)),
  };
  const badArtTotalFunctionCount = new Set(
    badArtAllCalls.map((call) => call.function),
  ).size;
  const badArtSpecFunctionCount = new Set(
    badArtSpecCallEvidence.map((call) => call.function),
  ).size;
  const badArtChainOnlyFunctionCount = new Set(
    badArtChainOnlyEvidence.map((call) => call.function),
  ).size;
  const badArtOtherFunctionCount = new Set(
    badArtOtherEvidence.map((call) => call.function),
  ).size;

  const badArtCensusAssertions = [
    ['total-hits', '64 full-.text calls target spawn_badart_hit', badArtAllCalls.length === BADART_CENSUS_SPEC.totalHits, badArtAllCalls.length],
    ['total-functions', 'the 64 spawn_badart_hit calls span 11 .text functions', badArtTotalFunctionCount === BADART_CENSUS_SPEC.totalFunctionCount, badArtTotalFunctionCount],
    ['spec-hits', '54 specified start/item/cast-body calls match exact source sites', badArtSpecCalls.length === BADART_CENSUS_SPEC.specHits, badArtSpecCalls.length],
    ['spec-functions', 'specified BadArt calls belong to exactly three functions', badArtSpecFunctionCount === BADART_CENSUS_SPEC.specFunctionCount, badArtSpecFunctionCount],
    ['chain-only-hits', 'two additional E164 chain functions call spawn_badart_hit', badArtChainOnlyCalls.length === BADART_CENSUS_SPEC.chainOnlyHits, badArtChainOnlyCalls.length],
    ['chain-only-functions', 'the two additional chain calls occupy two functions', badArtChainOnlyFunctionCount === BADART_CENSUS_SPEC.chainOnlyFunctionCount, badArtChainOnlyFunctionCount],
    ['other-hits', 'eight spawn_badart_hit calls lie outside the E164 function set', badArtOtherCalls.length === BADART_CENSUS_SPEC.otherHits, badArtOtherCalls.length],
    ['other-functions', 'the eight outside calls span six functions', badArtOtherFunctionCount === BADART_CENSUS_SPEC.otherFunctionCount, badArtOtherFunctionCount],
    ['all-hash', 'ordered full BadArt call transcript hash matches frozen census', badArtHashes.all === BADART_CENSUS_SPEC.allHash, badArtHashes.all],
    ['spec-hash', 'ordered specified BadArt call transcript hash matches frozen census', badArtHashes.spec === BADART_CENSUS_SPEC.specHash, badArtHashes.spec],
    ['chain-only-hash', 'ordered E164-chain-only BadArt transcript hash matches frozen census', badArtHashes.chainOnly === BADART_CENSUS_SPEC.chainOnlyHash, badArtHashes.chainOnly],
    ['other-hash', 'ordered outside BadArt transcript hash matches frozen census', badArtHashes.other === BADART_CENSUS_SPEC.otherHash, badArtHashes.other],
  ];
  for (const [suffix, statement, pass, observed] of badArtCensusAssertions) {
    collector.add(
      'elf.badart-census',
      `elf.badart-census.${suffix}`,
      statement,
      pass,
      observed,
    );
  }

  let badArtImmediateCodeCount = 0;
  let badArtNonImmediateCodeCount = 0;
  const badArtSiteEvidence = [];
  for (const spec of BADART_SPECS) {
    const expectedSites = spec.sites.map((site) => `0x${site}`);
    const actualSites = badArtSpecCalls
      .filter((call) => call.source === spec.function)
      .map((call) => call.siteHex);
    collector.add(
      'elf.badart',
      `elf.badart.function.${spec.function}`,
      `${spec.function} has the exact frozen spawn_badart_hit call-site set`,
      isDeepStrictEqual(actualSites, expectedSites),
      {
        function: spec.function,
        actual: actualSites,
        expected: expectedSites,
      },
    );
    const instructions = decodedByName.get(spec.function) ?? [];
    for (const [index, siteHex] of spec.sites.entries()) {
      const site = hexToInt(siteHex);
      const call = badArtSpecCalls.find(
        (entry) => entry.source === spec.function && entry.site === site,
      );
      const instructionIndex = instructions.findIndex(
        (instruction) => instruction.va === site,
      );
      const preceding = instructionIndex < 0
        ? []
        : instructions.slice(Math.max(0, instructionIndex - 8), instructionIndex);
      const immediatePush = [...preceding]
        .reverse()
        .find(
          (instruction) =>
            instruction.mnemonic === 'push'
            && Number.isInteger(instruction.immediate),
        );
      const observedCode = immediatePush?.immediate ?? null;
      const expectedCode = spec.codes[index];
      const expectedBytes = expectedCallBytes(site, BADART_TARGET);
      const bytesPass =
        call !== undefined
        && call.bytes === expectedBytes.toString('hex');
      const codePass = observedCode === expectedCode;
      const pass = instructionIndex >= 0 && bytesPass && codePass;
      if (expectedCode === null) {
        badArtNonImmediateCodeCount += 1;
      } else {
        badArtImmediateCodeCount += 1;
      }
      collector.add(
        'elf.badart',
        `elf.badart.${spec.function}.${siteHex}`,
        expectedCode === null
          ? `${spec.function} BadArt call at ${hex(site)} carries a non-immediate code argument`
          : `${spec.function} BadArt call at ${hex(site)} pushes code ${expectedCode}`,
        pass,
        {
          function: spec.function,
          site: hex(site),
          bytes: call?.bytes ?? null,
          expectedBytes: expectedBytes.toString('hex'),
          expectedCode,
          observedCode,
          pass,
        },
      );
      badArtSiteEvidence.push({
        function: spec.function,
        site: hex(site),
        bytes: call?.bytes ?? null,
        expectedTarget: hex(BADART_TARGET),
        expectedCode,
        observedCode,
        codeSource: expectedCode === null ? 'memory-or-register' : 'immediate-push',
        pass,
      });
    }
  }
  collector.add(
    'elf.badart-census',
    'elf.badart-census.code-bearing-hits',
    '53 specified BadArt calls carry immediate push codes and one carries a runtime memory code',
    badArtImmediateCodeCount === BADART_CENSUS_SPEC.codeBearingHits
      && badArtNonImmediateCodeCount === BADART_CENSUS_SPEC.nonImmediateCodeHits,
    {
      immediatePush: badArtImmediateCodeCount,
      nonImmediate: badArtNonImmediateCodeCount,
    },
  );

  const models = runE164Models();
  for (const [id, pass, statement] of modelExpectations(models)) {
    collector.add(
      modelAreaFor(id),
      id,
      statement,
      pass,
      { pass },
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
    status: 'static-and-model-verified',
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
      anchors: anchorEvidence,
      calls: callEvidence,
      inboundCalls: inboundEvidence,
      opcodeDispatch: dispatchEvidence,
      badArtCensus: {
        target: {
          address: hex(BADART_TARGET),
          name: 'spawn_badart_hit',
        },
        totalHits: badArtAllCalls.length,
        totalFunctionCount: badArtTotalFunctionCount,
        specHits: badArtSpecCalls.length,
        specFunctionCount: badArtSpecFunctionCount,
        chainOnlyHits: badArtChainOnlyCalls.length,
        chainOnlyFunctionCount: badArtChainOnlyFunctionCount,
        otherHits: badArtOtherCalls.length,
        otherFunctionCount: badArtOtherFunctionCount,
        immediateCodeHits: badArtImmediateCodeCount,
        nonImmediateCodeHits: badArtNonImmediateCodeCount,
        hashes: badArtHashes,
        specCalls: badArtSiteEvidence,
        chainOnlyCalls: badArtChainOnlyEvidence,
        otherCalls: badArtOtherEvidence,
        allCalls: badArtAllCalls,
      },
    },
    modelEvidence: {
      constants: COMBAT_GROWTH_MODEL_CONSTANTS,
      models,
    },
    verification,
    readonlyBoundary: READONLY_BOUNDARY,
  };
}

function modelAreaFor(id) {
  const mappings = [
    ['model.slot.', 'model.slot'],
    ['model.itemins.', 'model.itemInstance'],
    ['model.cost.', 'model.cost'],
    ['model.startcast.', 'model.startCast'],
    ['model.castbody.', 'model.castLifecycle'],
    ['model.target.', 'model.targeting'],
    ['model.damage.', 'model.damage'],
    ['model.hp.', 'model.hpDamage'],
    ['model.xp.', 'model.xp'],
    ['model.skill.', 'model.skillGrowth'],
    ['model.quest.', 'model.questTransfer'],
    ['model.notify133.', 'model.packet'],
    ['model.kill.', 'model.killRoute'],
  ];
  const match = mappings.find(([prefix]) => id.startsWith(prefix));
  if (!match) throw new Error(`unmapped model assertion area: ${id}`);
  return match[1];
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
  const entries = fs.readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const files = [];
  const unexpectedEntries = [];
  const nonRegularEntries = [];
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink()) {
      nonRegularEntries.push({ name: entry.name, kind: 'symlink-or-junction' });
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

function assertSame(left, right, label) {
  if (!isDeepStrictEqual(left, right)) {
    throw new Error(`${label} mismatch`);
  }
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
  assertSame(shape.files, [...ARTIFACT_NAMES].sort(), `${label} exact file set`);
}

function jsonValue(value) {
  return JSON.parse(JSON.stringify(value));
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
      sections: SECTION_SPECS.length,
      functionSpans: FUNCTION_SPECS.length,
      constants: CONSTANT_SPECS.length,
      byteAnchors: BYTE_ANCHORS.length,
      directCallEdges: DIRECT_CALL_EDGES.length,
      inboundCallTargets: INBOUND_CALL_SPECS.length,
      opcodeDispatches: OPCODE_DISPATCH_SPECS.length,
      badArtSpecifiedCalls: BADART_SPECS.reduce(
        (total, spec) => total + spec.sites.length,
        0,
      ),
      badArtCensusTotalHits: BADART_CENSUS_SPEC.totalHits,
      badArtCensusChainOnlyHits: BADART_CENSUS_SPEC.chainOnlyHits,
      badArtCensusOtherHits: BADART_CENSUS_SPEC.otherHits,
      modelFixtures: evidence.verification.modelAssertions,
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

function buildContractDocument() {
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
        'interpret_single 的 0x8007/0x8335/0x8355 分派，以及 DoUpStartCast / DoUpItemCast / DoUpStartCraft 入口',
        '槽位类别门、category6 原地递减、get_items_idx 的 0xff/0 sentinel、84 B item-instance 步长与施法费用',
        'pending cast、component helper、cast_body 计时、MP/SP 扣除、条件物品消费、bullet/group/area/groupselect 分派与失败清理',
        '团队 8 槽与邻居扫描、effectMaxRadius*0.05、敌对/友方门、方向/距离调整、命中 cap 与零命中 spawn_art_hit',
        'do_direct_effect_healdmg 的伤害门、PVX/非 PVX 上限、siege 调整、general_hp_damage 与死亡返回值',
        'spawn_killed_spawn 的单杀/组杀经验路由、技能经验分账、升级/满级边界、任务转移与 0x133 包字段',
      ],
      reusedPriorClosures: {
        E102: 'input/opcode dispatch provenance and client packet production baseline',
        E83: 'character/skill experience and level-growth formula baseline',
        E128: 'damage, HP/death and resource lifecycle baseline',
        E153: 'skill effect dispatch and numeric/resource baseline',
        E158: 'shortcut slot/layout boundary baseline',
        E161: 'canonical ELF decoder, section census and artifact verifier primitives',
      },
      notClaimed: [
        'live client or server trace, packet capture, timing, concurrency, or database transactions',
        'complete art-table/attribute/random-roll inputs or runtime skill rotation/selection UI',
        'x87 80-bit NaN/unordered, rounding-mode and exception-flag equivalence',
        'full corpse/drop/faction/quest side effects outside the pinned direct XP calls',
        'Web product integration, full runtime equivalence or 1:1 completion',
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
      exactByteAnchors: BYTE_ANCHORS.length,
    },
    opcodeDispatch: {
      '0x8007': {
        compare: '0x080689ab cmp [ebp-0x10],0x8007',
        branch: '0x080689b2 je 0x08069938',
        handlerPrologue: HANDLER_PROLOGUE_HEX,
        call: '0x08069941 -> DoUpStartCast @0x080a4854',
      },
      '0x8335': {
        compare: '0x08068edc cmp [ebp-0x10],0x8335',
        branch: '0x08068ee3 je 0x08069950',
        handlerPrologue: HANDLER_PROLOGUE_HEX,
        call: '0x08069959 -> DoUpItemCast @0x080a3f1c',
      },
      '0x8355': {
        compare: '0x08069190 cmp [ebp-0x10],0x8355',
        branch: '0x08069197 je 0x08069f50',
        handlerPrologue: HANDLER_PROLOGUE_HEX,
        call: '0x08069f59 -> DoUpStartCraft @0x0812983c',
        correction:
          '0x8355 的静态目标是 DoUpStartCraft @0x0812983c；不得沿用旧文档把它归为 0x8007 或省略 handler。',
      },
    },
    slotAndItemCast: {
      slotCategories: 'is_valid_slotno 先截 category 为 u8；已知上限 {3:11,4:119,5:31,6:8,7:79,8:7,9:7,13:1,14:7}',
      category6:
        'slot<=8 通过后，slot!=0 时对 uint16 槽位原地 dec；slot1 变 0，随后 get_items_idx 将 raw0 判为 -1。',
      category2:
        'is_valid_slotno 对 category2 无条件返回1，但 get_items_idx 跳转表没有有效 category2 表项而返回 -2，完整链拒绝。',
      slotSentinels:
        'get_items_idx 每个有效类别先验上限（均<255）；收尾 sentinel 对 raw0x00ff 返回 -3、raw0 返回 -1，其余返回 raw-1；直接 sentinel helper 的 raw0xffff 得到 0xfffe。',
      itemInstance:
        'get_itemins_by_items_idx 仅检查 idx>130 返回空；否则计算 spawnBase+0xd28+idx*84（32-bit 无符号截断），负数无下界检查。',
      castCost:
        'get_cast_cost 从 caster+0xb9c(MP) 或 +0xba0(SP) 读取 mod；夹到 [-400,75] 后计算 trunc((100-mod)*base*f32(0.01))，机器码临时设 RC=向零截断。',
    },
    castLifecycle: {
      startCast:
        'DoUpStartCast 先检查资源、清理 caster+0xc10、调用 make_cast/add_cast；add_cast 返回0时 free(cast)、清 caster+0xe60 并 BadArt13。make_cast 返回0直接 BadArt13；不扣资源。',
      pending:
        'add_cast 成功后 DoUpStartCast 清零 cast+0x18/+0x1a 再发 spawn_cast_msg；资源与物品仍在 cast_body 完成阶段扣除/消费。',
      itemCast:
        'DoUpItemCast 组件路径先调用 spawn_cast_instance_art，零返回静默结束；非0后才扣 MP/SP，随后在物品实例参数非空且 caster 类型掩码为2时调用 player_item_cast_success_ended 消费物品并进入后续清理。非组件路径在 make_cast/add_cast 前不扣 MP/SP、不消费物品；make_cast/add_cast 失败走 BadArt13 清理且无资源/物品副作用，成功仅挂起 pending cast。',
      component:
        'DoUpStartCast 组件路径只在 spawn_cast_instance_art 非0后扣除费用；helper 零返回静默返回。',
      castBody:
        'cast_body 在 elapsed<totalTime 时不扣资源也不消费物品；完成时按 art+0x2c/0x2e 是否非0依次扣 cast+0x1c/+0x20、更新 mana/stamina；随后仅当 cast+0x0c 非空且 (caster+4 & 0xfffe)==2 时调用 player_item_cast_success_ended 消费物品，再分派目标。',
      bulletFailure:
        'art+0x160 非0优先 bullet：make_bullet/add_bullet 失败释放 bullet、BadArt13、cast+0x24=0、清 caster+0xe60；已扣资源不退款，已消费物品也不回滚。',
    },
    targetDispatch: {
      artType:
        'art+0x160!=0 -> spawn_bullet_msg；否则 art+0x20：2 -> group_cast_art，3 -> area_cast_art_except_me，5 -> groupselect_cast_art，其余 -> area_cast_art。',
      group:
        'group_cast_art：party handle=0 先直接单目标 cast_art；否则 find_group，missing 返回0，effectMaxRadius=0 返回0；扫描 group+0x70 的0..7共8槽，过滤存在/目标/敌对友方，distance<=f32(effectMaxRadius*f32(0.05))，零命中调用 spawn_art_hit，返回0。',
      groupselect:
        'groupselect_cast_art：party handle=0 先单目标并返回1；否则先查 effectMaxRadius=0 返回0，再 find_group missing 返回0，0..7同半径门，零命中 spawn_art_hit，正常返回1。',
      area:
        'area_cast_art 扫描 neighbor，过滤目标/敌对友方与距离，命中计数达到 art+0x18c uint16 cap 后 stop_neighbor_scan；零命中 spawn_art_hit；正常返回1。零半径走 caster 单目标分支。',
      areaExceptMe:
        'area_cast_art_except_me 跳过 caster，按 art+0x16c 的1/2/3分支调整半径或方向；半径非正返回0，方向门由 art+0x18f 与 caster+0x160 约束，命中数作为返回值。',
      radiusAndAdjust:
        '半径在 x87 栈上乘冻结 f32 0.05 后以 f32 存回；art+0x18e<=99 时调用 calc_distance_adj_value 调整有效距离，具体几何结果保留为运行态残余。',
    },
    damageHpDeath: {
      gate:
        'do_direct_effect_healdmg 依次拒绝空 caster/target/art、mode 不在0..3、caster/target +0x170 的 0x200 位、target+0xa8<=0、is_indestructible_object_spawn==1。',
      pvx:
        'art+0x24==1 调 adjust_pvx_balance(caster,target,2)，hitpoint乘返回值后乘 f32(0.01) 并向零截断，再调 calc_general_resistance；之后受 targetHp 上限约束。',
      nonPvx:
        '非 PVX 路径把伤害截到 target+0x9c - target+0xa8（模型遇到异常负缺口按0夹住），并强制 outFlag=0。',
      siegeAndHp:
        '两条路径汇合后叠加 get_adjust_dmg_by_siege_attack 浮点调整，发 battle action，再调 general_hp_damage；HP 夹到 >=0，delta<0且余 HP>0触发 injury，mode5/6关闭制作/采集，dirty 后返回 HP==0 的致死标志。',
    },
    growthAndNotify: {
      killRoute:
        'spawn_killed_spawn 在 victim 类型2且 attacker+b94!=0 时调 get_exp_from_partykill，否则调 get_exp_from_singlekill。',
      percentSplit:
        '单杀/组杀均从 spawn+0x94 读取 u8 skillPortion，计算 imul(skillPortion,totalExp)，乘 f32(0.01)+0.5 后向零截断为 skillDeduct，charDelta=totalExp-skillDeduct。',
      skillLevel:
        'spawn_get_skill_experience 在等级999晋升1000时丢弃溢出；take_skillexp_from_exp 对999级转移溢出经验退回 characterExp，1000级直接返回0。',
      notify133:
        'DoNotifyLevelSkillWarExp 复制0x48 B，写 magic=0xb38c、length=0x44、opcode=0x133、timecode，字段从 charDelta@+0x08 排至 warLevel@+0x44。',
      badArtCensus:
        '全 .text 共64处 spawn_badart_hit 调用，横跨11函数；三个受控施法函数精确拥有54处（53处紧邻立即数 push 代码，1处从内存取值），E164链另含 spawn_cast_instance_art/perform_bullet 两处，剩余8处属于6个链外函数。',
    },
    functionInventory: FUNCTION_SPECS.map((spec) => ({
      name: spec.name,
      address: hex(spec.address),
      stSize: spec.size,
      spanSize: spec.spanSize,
      spanSha256: spec.spanSha256,
    })),
    implementationRequirements: [
      'Do not merge the three opcode entries, category2 slot gate, category6 decrement, or raw0xff/raw0 sentinel behavior into simplified slot heuristics.',
      'Do not move pending MP/SP deduction or item consumption to start-cast submission: DoUpItemCast component success deducts MP/SP and consumes the item only after spawn_cast_instance_art returns non-zero, while non-component pending casts defer to cast_body completion in strict MP -> SP -> conditional player_item_cast_success_ended -> dispatch order; downstream failure neither refunds resources nor rolls back the consumed item.',
      'Preserve group vs groupselect ordering: single fallback first; group checks find_group before zero radius, groupselect checks zero radius before find_group.',
      'Keep non-PVX missing-HP cap, PVX balance/f32 truncation, resistance, siege adjustment, and lethal return ordering explicit and covered by tests.',
      'Any Web integration must cite this contract plus E83/E128/E153/E158, retain x87/runtime residuals, and add live differential fixtures before claiming equivalence.',
    ],
    acceptance: {
      staticEvidence: 'all spans, sections, constants, 162 anchors, 160 direct calls, 15 exact inbound sets, 3 dispatch handlers and 64-call BadArt census pass',
      modelEvidence: 'all deterministic slot/cost/cast/target/damage/HP/XP/skill/quest/packet fixtures pass',
      artifactEvidence: 'five exact canonical JSON files double-write and byte-read back',
      residuals: 'E164-R01..R08 remain open',
    },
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
      'E164-R01..R08 全部保持 open；静态字节、调用边、BadArt census 与确定性模型不关闭任何运行态、动态几何、x87、并发、任务持久化或 Web 差分残余。',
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
      e102: 'input/opcode dispatch provenance baseline retained as frozen inputs',
      e83: 'character and skill growth baseline retained as frozen inputs',
      e128: 'damage, HP/death and resource baseline retained as frozen inputs',
      e153: 'skill effect/numeric/resource baseline retained as frozen inputs',
      e158: 'shortcut layout boundary retained as frozen inputs',
      e161: 'ELF decoder and artifact verification primitives retained as frozen input',
    },
    staticEvidence: evidence.staticEvidence,
    modelEvidence: evidence.modelEvidence,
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

function buildManifest(evidence, files) {
  const roles = {
    'schema.json': 'canonical E164 artifact, assertion and residual schema',
    'contract.json': 'frozen E164 combat, cast, targeting, damage, growth and notify contract',
    'evidence.json': 'canonical ELF, call, BadArt census, model and assertion evidence',
    'residuals.json': 'canonical E164-R01..R08 all-open residual register',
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
      byteAnchors: evidence.staticEvidence.anchors.length,
      directCalls: evidence.staticEvidence.calls.length,
      inboundTargets: evidence.staticEvidence.inboundCalls.length,
      opcodeDispatches: evidence.staticEvidence.opcodeDispatch.length,
      badArtTotalHits: evidence.staticEvidence.badArtCensus.totalHits,
      badArtSpecifiedHits: evidence.staticEvidence.badArtCensus.specHits,
      badArtChainOnlyHits: evidence.staticEvidence.badArtCensus.chainOnlyHits,
      badArtOtherHits: evidence.staticEvidence.badArtCensus.otherHits,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter((entry) => entry.status === 'open').length,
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

function createBundle(evidence = verifyCombatGrowthChainEvidence()) {
  assertAllAssertionsPassed(evidence.verification.assertions);
  const schemaDocument = buildSchemaDocument(evidence);
  const contractDocument = buildContractDocument();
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
      if (!buffer) throw new Error(`E164 bundle missing ${name}`);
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
    throw new Error('E164 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E164 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E164 manifest self-exclusion mismatch');
  }
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E164 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`E164 bundle invalid buffer ${name}`);
    }
    const raw = buffer.toString('utf8');
    const parsed = JSON.parse(raw);
    if (stableJson(parsed) !== raw) {
      throw new Error(`${name} is not recursive canonical JSON with trailing LF`);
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
      throw new Error(`E164 manifest pin mismatch for ${name}`);
    }
  }
  const scriptPin = filePin(fs.readFileSync(scriptPath));
  if (
    manifest.script?.bytes !== scriptPin.bytes
    || manifest.script?.lines !== scriptPin.lines
    || manifest.script?.sha256 !== scriptPin.sha256
  ) {
    throw new Error('E164 manifest script pin mismatch');
  }
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds !== evidence.verification.assertionsCount
  ) {
    throw new Error('E164 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E164 residuals must all stay open');
  }
  if (
    bundle.schemaDocument.assertionContract.assertionsCount
      !== evidence.verification.assertionsCount
    || bundle.schemaDocument.inventoryContract.functionSpans !== FUNCTION_SPECS.length
    || bundle.schemaDocument.inventoryContract.byteAnchors !== BYTE_ANCHORS.length
  ) {
    throw new Error('E164 schema/evidence inventory mismatch');
  }
}

function writeBundle(outputDirectory, bundle) {
  const before = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  if (before.directoryError && before.exists) throw new Error(before.directoryError);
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
  };
}

export function verifyCombatGrowthChainOutputArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const evidence = verifyCombatGrowthChainEvidence();
  const bundle = createBundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeCombatGrowthChainArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const firstEvidence = verifyCombatGrowthChainEvidence();
  const firstBundle = createBundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyCombatGrowthChainEvidence();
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
    return { mode: 'help', noArg: false, verify: false, write: false, help: true };
  }
  if (seen.has('--write')) {
    return { mode: 'write', noArg: false, verify: false, write: true, help: false };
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
    '  --verify       verify frozen inputs, deterministic models, and exact five-file output',
    '  --write        double-write the exact five-file E164 set and byte-read back both passes',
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
      ? writeCombatGrowthChainArtifacts({ outputDirectory })
      : verifyCombatGrowthChainOutputArtifacts({ outputDirectory });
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
    const resolvedEntryPath = fs.realpathSync.native(path.resolve(entryPath));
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


