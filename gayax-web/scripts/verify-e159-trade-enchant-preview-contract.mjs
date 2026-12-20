#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');

export const WORK_ITEM = 'E159';
export const ISSUE = '#149';
export const ROUND_INDEX = 137;
export const ROUND_DATE = '2026-12-19';
export const GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const STATUS = 'B-partial';
export const ROUTE_KEY = 'RR-16-U02/U05';
export const RELATED_ROUTES = Object.freeze(['RR-14-U07', 'RR-12-U07']);

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e159-trade-enchant-preview-contract';
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e159-trade-enchant-preview-contract',
);
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e159-trade-enchant-preview-contract.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/e159-trade-enchant-preview-contract.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-137-RR-16-E159-交易附魔预览与AddTradeItem状态机静态闭环.md';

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

export const ARTIFACT_SCHEMAS = Object.freeze({
  'schema.json': 'gayax.e159.trade-enchant-preview-schema.v1',
  'contract.json': 'gayax.e159.trade-enchant-preview-contract.v1',
  'evidence.json': 'gayax.e159.trade-enchant-preview-evidence.v1',
  'residuals.json': 'gayax.e159.trade-enchant-preview-residuals.v1',
  'manifest.json': 'gayax.e159.trade-enchant-preview-manifest.v1',
});

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveRuntimeObserved: false,
  productionEquivalentClaimed: false,
  productCodeModified: false,
  sharedIndexesModified: false,
  issueModified: false,
  databaseModified: false,
  gitModifiedByScript: false,
  networkUsed: false,
  servicesStarted: false,
  sourceBinaryExecuted: false,
  note:
    '仅新增 E159 verifier、测试、五份确定性 JSON 与本轮报告；只读分析 canonical zoned ELF、client PE 哈希与冻结前序证据，不修改产品代码、共享索引、版本、Issue 或 Git。',
});

const SERVER_ROOT_DEFAULT = path.join(
  os.tmpdir(),
  'gayax-re',
  'server',
  'home',
  'game',
  'newworld',
  'zoned',
);

export const INPUT_SPECS = Object.freeze([
  Object.freeze({
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    defaultAbsolutePath: path.join(SERVER_ROOT_DEFAULT, 'zoned'),
    bytes: 3_380_823,
    lines: 10_243,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  }),
  Object.freeze({
    id: 'client',
    role: 'canonical-client-pe-hash-only',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    lines: 19_324,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'e157_schema',
    role: 'frozen-e157-schema',
    logicalPath:
      'gayax-web/output/reverse-e157-social-contract/schema.json',
    bytes: 2_640,
    lines: 94,
    sha256:
      'f5f7da46d76d7a13c52687f0a1a79f4d73d7fc70a5d991706f4095f76804592a',
  }),
  Object.freeze({
    id: 'e157_contract',
    role: 'frozen-e157-contract',
    logicalPath:
      'gayax-web/output/reverse-e157-social-contract/contract.json',
    bytes: 74_011,
    lines: 2_569,
    sha256:
      '722c9435fc67cfd19016183749984d220b6e3f74895ca2f2e0ff2da9a1804bd3',
  }),
  Object.freeze({
    id: 'e157_evidence',
    role: 'frozen-e157-evidence',
    logicalPath:
      'gayax-web/output/reverse-e157-social-contract/evidence.json',
    bytes: 555_766,
    lines: 17_302,
    sha256:
      'c380c2aee7add4d0849d00c5f415c224e35a62ce6d5b2c53be123a7b6fe90fd8',
  }),
  Object.freeze({
    id: 'e157_residuals',
    role: 'frozen-e157-residuals',
    logicalPath:
      'gayax-web/output/reverse-e157-social-contract/residuals.json',
    bytes: 4_474,
    lines: 111,
    sha256:
      '794b182c988a7e956fb25a63ba775d8626e883a56e2d3ddb5b4296d36d87479e',
  }),
  Object.freeze({
    id: 'e157_manifest',
    role: 'frozen-e157-manifest',
    logicalPath:
      'gayax-web/output/reverse-e157-social-contract/manifest.json',
    bytes: 5_530,
    lines: 173,
    sha256:
      'a10770851132ec83683faca8428a137cdc5088f6f4f2444cd51a619096f79a9a',
  }),
  Object.freeze({
    id: 'e118_contract',
    role: 'frozen-e118-contract',
    logicalPath:
      'gayax-web/output/reverse-e118-protocol-handlers/contract.json',
    bytes: 48_171,
    lines: 1_482,
    sha256:
      '28795ba4453909edfb5ecd5d5d96e416c99ec20d368b26f7173991b52263c752',
  }),
  Object.freeze({
    id: 'e118_residuals',
    role: 'frozen-e118-residuals',
    logicalPath:
      'gayax-web/output/reverse-e118-protocol-handlers/residuals.json',
    bytes: 5_623,
    lines: 134,
    sha256:
      '3feb45eb425edc77b4229e4c7a292b1d5f0a35f3a32506a9278b8b97bee1c1df',
  }),
  Object.freeze({
    id: 'e118_manifest',
    role: 'frozen-e118-manifest',
    logicalPath:
      'gayax-web/output/reverse-e118-protocol-handlers/manifest.json',
    bytes: 2_413,
    lines: 69,
    sha256:
      '5e282459332dceb188f490565f8fc907c419f04309f8073b8a9ec3eca82abd63',
  }),
  Object.freeze({
    id: 'e95_dowlink',
    role: 'frozen-e95-downlink-registry',
    logicalPath:
      'gayax-web/output/reverse-e95-protocol-downlink/downlink-registry.json',
    bytes: 1_433_288,
    lines: 50_802,
    sha256:
      '2c7401090afc39d2526dfe16b6bf8584bdb8a67004e0860fbbcb4ef963f4d313',
  }),
  Object.freeze({
    id: 'e85_registry',
    role: 'frozen-e85-opcode-registry',
    logicalPath:
      'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    bytes: 150_222,
    lines: 4_564,
    sha256:
      '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
  }),
]);

export const ELF_SECTION_PINS = Object.freeze([
  Object.freeze({
    name: '.text',
    type: 1,
    address: 0x0804_a250,
    offset: 8_784,
    size: 1_004_384,
    sha256:
      '37b1797a06fb8c1fb2583896cbb94b30ad6b8efe806d1dd0d3130111e38b2e2f',
  }),
  Object.freeze({
    name: '.rodata',
    type: 1,
    address: 0x0813_f5e0,
    offset: 1_013_216,
    size: 159_490,
    sha256:
      'b8f1acfe535d605288380728e2659b4a8d6f2af6f8fd902b2f855a0db03c1ca7',
  }),
  Object.freeze({
    name: '.data',
    type: 1,
    address: 0x0816_7000,
    offset: 1_175_552,
    size: 77_472,
    sha256:
      '76137eb6ffe1dd7b13c6788040d32239533cfbf4eeecbde71139010e674f80cd',
  }),
  Object.freeze({
    name: '.bss',
    type: 8,
    address: 0x0817_a1c0,
    offset: 1_253_824,
    size: 398_805_760,
    sha256: null,
  }),
  Object.freeze({
    name: '.stab',
    type: 1,
    address: 0,
    offset: 1_253_824,
    size: 1_134_036,
    sha256:
      'c1cea722f73997031991c550c023a2d4d37e9d8bb8f5e781ae4bcd33a7110d39',
  }),
  Object.freeze({
    name: '.stabstr',
    type: 3,
    address: 0,
    offset: 2_387_860,
    size: 849_598,
    sha256:
      '01ed33db1b79614200c46aa8a356bc38fc56a1491f59455ba9121e16b4b98c0e',
  }),
  Object.freeze({
    name: '.symtab',
    type: 2,
    address: 0,
    offset: 3_247_312,
    size: 61_792,
    sha256:
      '069571b229df377700c34335316db2f0cf966cd39041be04a120c5d79600f66c',
  }),
  Object.freeze({
    name: '.strtab',
    type: 3,
    address: 0,
    offset: 3_309_104,
    size: 71_719,
    sha256:
      'd4834d9f393994565710adbd71d179bd62a9825a17e6e6bf192f7ee006119891',
  }),
]);

export const BINARY_CONSTANT_PINS = Object.freeze([
  Object.freeze({
    id: 'number.random-denominator',
    address: 0x0814_62c8,
    kind: 'double-le',
    bytes: '000000000000e041',
    value: 2_147_483_648,
    role: 'GLIBC random() product denominator 2^31 before truncation',
  }),
  Object.freeze({
    id: 'process.rate-multiplier',
    address: 0x0814_df14,
    kind: 'float-le',
    bytes: '00002041',
    value: 10,
    role: 'float32 multiplier applied after log2 is narrowed to float32',
  }),
]);

export const FUNCTION_PINS = Object.freeze([
  ['take_helditem_tslot', 0x080cea0c, 992, 312, 'e8468ce90cb54e868bb18920d34dd5b29da554305908e202b2e56b04e22b7a2a', 'inbound-take-held-state-machine'],
  ['is_items_enchantable', 0x08099894, 515, 159, '49f57f929b1f524c9c7f3059f4bda3489a0d7a03aef9c5b43fa24ebff5fc7f58', 'enchant-pair-validation'],
  ['process_enchant_preview_rate', 0x08099a98, 936, 290, '16c224c8e032ca837c14609d045c311ec26e4e76838400d5bb8cd2a9d2ac2668', 'enchant-cost-rate-orchestrator'],
  ['preview_item_enchanting', 0x08099370, 1315, 409, '335d1e6851fd86f28ed14a599caf6a2139d611dfaed4dd9b4d40230e0e69f3ec', 'enchant-preview-random-slot-model'],
  ['calc_enchant_gem_value', 0x080992b8, 182, 58, '882e09804affcfa7e5fb9c392a76b2e3ed10e472ddb8f4909db175ba74a42f31', 'enchant-gem-value'],
  ['get_item_enchant_cost_table_value', 0x08121810, 102, 31, '95e3816b18bfc3edfbbf194fd786d076311af162f2b046315c632cefe37bc85d', 'enchant-cost-table-normal'],
  ['get_item_enchant_cost_crafted_table_value', 0x08121a24, 102, 31, '0bd145ff977bf4ef0742175c6266f6ff17fc9d398edf66b34f7ceabe7a67fe10', 'enchant-cost-table-crafted'],
  ['get_item_enchant_value1_table_value', 0x08121878, 203, 65, 'a1b7cf651696357aa61e62ab8c11d28041cc467ec34fa48729b13f93862dea6a', 'enchant-value1-table-normal'],
  ['get_item_enchant_value1_crafted_table_value', 0x08121a8c, 203, 65, 'a05b417c02abe4c622b99181582a7ddc7d4cc63d79cf2177d7782d14dbff933e', 'enchant-value1-table-crafted'],
  ['get_item_enchant_value2_table_value', 0x08121944, 223, 72, '6adf3eeae0c5e0d5758a9db2dc1b9ea24ed01cacb24ad60ceec8be366dc5f6d7', 'enchant-value2-table-crafted'],
  ['send_ItemEnchantRate', 0x08099168, 79, 26, '19923c4a3e7e927b5bdffcc828ba918c2c24feec034f52274077c22a600fe9d5', 'enchant-rate-sender'],
  ['DoItemEnchantRate', 0x080990d8, 141, 41, '7e40a5d9d0e3e423f19a330f7d327ef42b7211ed67c5740f2641953e7522a4cd', 'enchant-rate-wire'],
  ['send_PreviewItemEnchant', 0x08099248, 109, 39, '30dc630926e4468ac51f896a81e1c74bbb04d2ae05ff8e0ed02673f9d7101fda', 'enchant-preview-sender'],
  ['DoPreviewItemEnchant', 0x080991b8, 141, 41, 'ced57020c894aa9bbd46e057bd5fb00e6181a4e16cc93b31e17d478152136cc3', 'enchant-preview-wire'],
  ['send_AddTradeItem', 0x080f1554, 369, 115, 'd1ae2e98ab27d8c8937e09e99873afbbff66f86eb9bfd7f28bec5c46c695185f', 'trade-add-item-frame'],
  ['DoAddTradeItem', 0x080f1c20, 141, 41, '10499bdb3d868ccedbab3af9fa03b2ef671cd819476ec4344ed572d846866ba7', 'trade-add-item-wire'],
  ['DoPopUpWindow', 0x08074134, 141, 41, '671d075abc80cb1daa2224bdb149f4adc5fa3bf678d8649740973ec4cb71e051', 'popup-window-wire'],
  ['GDoPopUpWindow', 0x080741c4, 115, 40, 'b96f2208f3d0c2ef3295562ca2c474c2adb4331f73dda73ed82c82cee34d44d7', 'popup-context-dispatch'],
  ['send_FixTrade', 0x080ef608, 206, 63, '179848b6583326bf37419eae4c118d452e49a2fe703d983483a97ec31fa26b4d', 'trade-fix-dual-fanout'],
  ['DoFixTrade', 0x080f1e78, 141, 41, 'd2f14f3a841d7ee29ab9eb54bd140a7fb440b725142add3f6c1229ebf88737d0', 'trade-fix-wire'],
  ['send_TakeHeld', 0x080cedec, 117, 40, '6329960be9ea05f526a22e50fe1ea1e776afa3b1e16df0e5102046498458207c', 'take-held-wire'],
  ['number', 0x08064f94, 105, 40, '3f1a36636f47eeea45c0d55d675273cd197e2186fa83388b0a6c7a02f0292f50', 'bounded-random'],
  ['get_items_idx', 0x081159cc, 408, 122, 'c0247d9306252bfff65ed5f5f06cd3de17c2e7a2e9b7bb676301108c21cdf3ce', 'held-slot-index-decode'],
  ['get_itemins_by_items_idx', 0x08115e48, 54, 19, '754c28d6409b60a6c6ba44287250abce7301cb20e5ed7f441458589969dcb7ee', 'item-instance-index-addressing'],
  ['get_itemins_by_slottypeno', 0x08115e80, 130, 47, 'ab6760774d09d3213f68b73ce25b0db93ab1462921114892e0f0b8727ea86332', 'slot-type-instance-resolver'],
  ['move_item_internal', 0x08116058, 364, 120, '813d764899f9bf7447eba6cb25921328508079b08d7c2b338605271832b66b5b', 'held-move-side-effects'],
  ['swap_item_internal', 0x081161c4, 462, 154, '7e70a3e3eb1a8618f5ad32af1030e5b7a3d3d73923ac45d6e9a7fd8675429216', 'held-swap-side-effects'],
  ['find_itembase', 0x08096550, 183, 62, '90fe3c95ed7ebf6884b5c91b007157f6498d99559fdef5b61ca2607ba091a8ba', 'itembase-binary-search'],
  ['find_session_spawnpointer', 0x08077668, 114, 37, '11000c6cfaa69e9824467fcba3153df7a37d626175b54d0199dd4347bef23ad1', 'session-spawn-context-resolver'],
  ['copper_playermoney', 0x081022a0, 509, 139, '3efbefbe3080458b8d9dda2f3d3aa536fb3c14a88220b8f1c02c597a7225ba5e', 'player-currency-read'],
  ['lmemcpy', 0x08065150, 135, 53, '761275a9290df69c380e944de0defb5f5997a23409242939d0fb024b7218294e', 'bounded-frame-copy'],
  ['is_trading', 0x080f1390, 83, 27, '11d400b4fd56484c86b364c1f2c6c0e3e64fd171138eccc215ad7c0c334ca94a', 'trade-state-nonzero-test'],
].map(([name, address, size, instructionCount, sha256, role]) =>
  Object.freeze({ name, address, size, instructionCount, sha256, role }),
));

export const BINARY_ANCHORS = Object.freeze([
  {
    id: 'takeheld.is-trading-call',
    function: 'take_helditem_tslot',
    address: 0x080cead6,
    bytes: '83ec0cff7508e8af28020083',
    meaning: 'slotType==9 invokes is_trading(session) and returns immediately on false',
  },
  {
    id: 'takeheld.state3-marker34',
    function: 'take_helditem_tslot',
    address: 0x080ceb1c,
    bytes: '6a006a006a34ff7508e8c202000083c4',
    meaning: 'either holder +0x95==3 sends TakeHeld marker 0x34/0/0 and returns',
  },
  {
    id: 'takeheld.state2-own-write',
    function: 'take_helditem_tslot',
    address: 0x080ceb50,
    bytes: '8b45f0c680950000000183ec',
    meaning: 'state2 path writes own holder +0x95=1 before first send_FixTrade',
  },
  {
    id: 'takeheld.fix1',
    function: 'take_helditem_tslot',
    address: 0x080ceb5a,
    bytes: '83ec086a00ff7508e8a10a020083',
    meaning: 'first send_FixTrade(session,0) follows own state reset',
  },
  {
    id: 'takeheld.state2-partner-write',
    function: 'take_helditem_tslot',
    address: 0x080ceb6a,
    bytes: '8b45ecc680950000000183ec',
    meaning: 'partner holder +0x95=1 write occurs between the two send_FixTrade calls',
  },
  {
    id: 'takeheld.fix2',
    function: 'take_helditem_tslot',
    address: 0x080ceb74,
    bytes: '83ec086a00ff75e8e8870a020083',
    meaning: 'second send_FixTrade(partner,0) follows partner state reset',
  },
  {
    id: 'takeheld.popup-zero24',
    function: 'take_helditem_tslot',
    address: 0x080ceb84,
    bytes: '83ec046a186a008d45a850e8',
    meaning: 'popup stack frame is zero-filled for 24 bytes before field writes',
  },
  {
    id: 'takeheld.popup-winid4',
    function: 'take_helditem_tslot',
    address: 0x080ceb97,
    bytes: '66c745b0040083',
    meaning: 'popup frame+8 WinID is 4; WinType and 12-byte Arg remain zero',
  },
  {
    id: 'takeheld.trade-flag',
    function: 'take_helditem_tslot',
    address: 0x080cebb4,
    bytes: 'c745e001000000',
    meaning: 'successful type9 non-state3 path sets tail flag [ebp-0x20]=1',
  },
  {
    id: 'takeheld.mode8',
    function: 'take_helditem_tslot',
    address: 0x080cebc1,
    bytes: '8b450883b88401000002750f8b450883b888010000057503eb1d',
    meaning: 'type8 gate requires spawn+0x184==2 and spawn+0x188==5',
  },
  {
    id: 'takeheld.mode13',
    function: 'take_helditem_tslot',
    address: 0x080cebf8,
    bytes: '807df70d75368b450883b88401000002750e8b450883b88801000009',
    meaning: 'type13 gate requires (2,9)',
  },
  {
    id: 'takeheld.mode14',
    function: 'take_helditem_tslot',
    address: 0x080cec34,
    bytes: '807df70e75368b450883b88401000002750e8b450883b8880100000d',
    meaning: 'type14 gate requires (2,13)',
  },
  {
    id: 'takeheld.temp-slot',
    function: 'take_helditem_tslot',
    address: 0x080cec70,
    bytes: '8b4df00fb645f66bc0028d90700600008d410a89',
    meaning: 'temp slot word address is holder+0x0a+0x670+2*slotIndex',
  },
  {
    id: 'takeheld.empty-move-minus1',
    function: 'take_helditem_tslot',
    address: 0x080cec8c,
    bytes:
      '83ec0c0fb645f6506a0a6a086a06ff7508e8b673040083c4206aff0fb645f6500fb645f750',
    meaning: 'empty target moves (6,8)->(10,slotIndex) and sends TakeHeld flag=-1',
  },
  {
    id: 'takeheld.merge-threshold99',
    function: 'take_helditem_tslot',
    address: 0x080ced33,
    bytes: '837de4637f',
    meaning: 'merge sum comparison uses signed >99 branch',
  },
  {
    id: 'takeheld.overflow-4a',
    function: 'take_helditem_tslot',
    address: 0x080ced6c,
    bytes: '6a006a006a4aff7508e872000000',
    meaning: 'stackable same-base sum>99 sends TakeHeld marker 0x4a/0/0 and still reaches tail',
  },
  {
    id: 'takeheld.swap-minus2',
    function: 'take_helditem_tslot',
    address: 0x080ced80,
    bytes:
      '83ec0c0fb645f6506a0a6a086a06ff7508e82e74040083c4206afe0fb645f6500fb645f750ff7508e83f00',
    meaning: 'non-merge occupied target swaps (6,8)<->(10,slotIndex) and sends flag=-2',
  },
  {
    id: 'takeheld.tail-preview',
    function: 'take_helditem_tslot',
    address: 0x080cedb0,
    bytes: '807df70d751583ec046a01ff75f08b45d0ff30e8d0acfcff83c410837de0',
    meaning: 'only slotType13 invokes process_enchant_preview_rate(sessionContext,holder,1)',
  },
  {
    id: 'takeheld.tail-addtrade',
    function: 'take_helditem_tslot',
    address: 0x080cedcb,
    bytes: '837de000741983ec040fb645f650ff75088b4508ff7028e86d27020083c410c9c3',
    meaning: 'tail flag invokes send_AddTradeItem(partnerSession,session,slotIndex) after optional preview',
  },
  {
    id: 'enchant.slot-ids',
    function: 'is_items_enchantable',
    address: 0x0809989f,
    bytes: '8b45080fb7807a0600008945fc8b45080fb7807c06000089',
    meaning: 'reads raw u16 enchant slot indices from holder+0x67a/+0x67c',
  },
  {
    id: 'enchant.equipment-types',
    function: 'is_items_enchantable',
    address: 0x08099950,
    bytes: '8b45ec8078260174178b45ec80782604740e8b45ec80',
    meaning: 'equipment candidate types are exactly 1, 4 and 5',
  },
  {
    id: 'enchant.bit2000-reject',
    function: 'is_items_enchantable',
    address: 0x08099970,
    bytes: '8b45ec8b4044250020000085c00f8505010000',
    meaning: 'equipment base flags &0x2000 rejects with result 0',
  },
  {
    id: 'enchant.crafted-minus2',
    function: 'is_items_enchantable',
    address: 0x08099990,
    bytes: '8b45e88a402a258000000084c074198b45ec8a402a258000000084c0750ab8feffffffe9dd0000',
    meaning: 'material crafted and equipment non-crafted returns signed -2 (0xfffffffe)',
  },
  {
    id: 'enchant.level-compare',
    function: 'is_items_enchantable',
    address: 0x080999b8,
    bytes: '8b45ec8b55e8668b80a4000000663b4228721d',
    meaning: 'u16(equipment+0xa4) must be >= u16(material+0x28)',
  },
  {
    id: 'enchant.return2',
    function: 'is_items_enchantable',
    address: 0x08099a67,
    bytes: '8b550c8b45f089028b55108b45f48902b802000000eb',
    meaning: 'symmetric second direction writes out1=B,out2=A and returns 2',
  },
  {
    id: 'enchant.missing-minus1',
    function: 'is_items_enchantable',
    address: 0x08099a90,
    bytes: 'b8ffffffffc9',
    meaning: 'a zero raw slot index returns signed -1',
  },
  {
    id: 'cost.type-clamp',
    function: 'get_item_enchant_cost_table_value',
    address: 0x0812183d,
    bytes: '837d08007909c7450800000000eb0d837d08107e07c74508100000008b450c89',
    meaning: 'cost table type arg clamps signed32 values below 0 to 0 and above 16 to 16',
  },
  {
    id: 'cost.level-normalize-start',
    function: 'get_item_enchant_cost_table_value',
    address: 0x08121818,
    bytes: '837d0c007f0ac7450c01000000eb0690',
    meaning: 'cost table level arg at or below 0 is replaced with 1',
  },
  {
    id: 'cost.level-increment-clamp',
    function: 'get_item_enchant_cost_table_value',
    address: 0x08121825,
    bytes: 'eb06908d450cff00817d0c000100007e07c7450c00010000837d08007909c74508000000',
    meaning: 'positive cost table level is incremented in place and clamped above 256',
  },
  {
    id: 'calc.gem-minus1',
    function: 'calc_enchant_gem_value',
    address: 0x080992c3,
    bytes: '837d0cff750bb8ffffffff',
    meaning: 'signed32 gemId == -1 is the sentinel returning -1; 0xff is not a sentinel',
  },
  {
    id: 'calc.gem-div10000',
    function: 'calc_enchant_gem_value',
    address: 0x0809932f,
    bytes:
      '8b450c0faf45fc89c10faf4df8c745f0ad8bdb688b45f0f7e9c1fa0c89c8c1f81f29c2',
    meaning:
      'gemId*value1*value2 wraps through 32-bit imul, then 0x68db8bad/sar12 implements signed trunc division by 10000',
  },
  {
    id: 'calc.gem-clamp255',
    function: 'calc_enchant_gem_value',
    address: 0x08099357,
    bytes: '817df4ff0000007e07c745f4ff0000008b45f489',
    meaning: 'gem result clamps only values greater than 255; there is no lower clamp to zero',
  },
  {
    id: 'process.result5-push',
    function: 'process_enchant_preview_rate',
    address: 0x08099af2,
    bytes: '6a006a006a05ff75',
    meaning: 'reachable -2 branch sends ItemEnchantRate result 5',
  },
  {
    id: 'process.minus2-reachable',
    function: 'process_enchant_preview_rate',
    address: 0x08099aec,
    bytes: '837de4fe7511',
    meaning: '83 /7 imm8 sign-extends: cmp dword [ebp-0x1c],-2, so the result-5 path is reachable',
  },
  {
    id: 'process.result2-push',
    function: 'process_enchant_preview_rate',
    address: 0x08099adb,
    bytes: '6a006a006a02ff75',
    meaning: 'eligibility result 0 sends ItemEnchantRate result 2',
  },
  {
    id: 'process.result3-push',
    function: 'process_enchant_preview_rate',
    address: 0x08099b3b,
    bytes: '6a006a006a03ff75',
    meaning: 'preview_item_enchanting return 0 sends ItemEnchantRate result 3',
  },
  {
    id: 'process.selection1-index',
    function: 'process_enchant_preview_rate',
    address: 0x08099ba9,
    bytes: '8b450c80b8c4f300000074648b450c0fb680c4f300006bc0028d50fe8d45980fbf0402',
    meaning: 'player+0xf3c4 is a 1-based signed-i16 index into preview value array',
  },
  {
    id: 'process.cost1-crafted-call',
    function: 'process_enchant_preview_rate',
    address: 0x08099bd5,
    bytes: '83ec08ff75d88b45c40fb7809c0000002d61ea000050e8347e0800',
    meaning: 'crafted cost lookup passes (u16(material+0x9c)-0xea61, selectedValue)',
  },
  {
    id: 'process.level-base-equipment',
    function: 'process_enchant_preview_rate',
    address: 0x08099c98,
    bytes:
      '8b45c8668b40280fb7c889c8c1e00201c88d14850000000001d0d1e001c889c2c1e20801d0c1e00201c8c1e81066c1e8030fb7c040',
    meaning:
      'equipment base at [ebp-0x38] supplies u16(+0x28); magic multiply/shifts compute floor(level/10)+1',
  },
  {
    id: 'process.pow-args',
    function: 'process_enchant_preview_rate',
    address: 0x08099c91,
    bytes: '680000f83f6a008b45c8668b',
    meaning: 'first push forms the rightmost pow argument, double 1.5 (00 00 00 00 00 00 f8 3f)',
  },
  {
    id: 'process.pow-fstp-exponent',
    function: 'process_enchant_preview_rate',
    address: 0x08099cce,
    bytes: 'db0424588d6424f8dd1c24e862fffaff83c4',
    meaning: 'FILD exponent, then DD /3 FSTP qword stores it in the lower-address first pow argument slot; call target 0x08049c40 resolves to pow',
  },
  {
    id: 'process.cw-trunc',
    function: 'process_enchant_preview_rate',
    address: 0x08099ce1,
    bytes: 'd97d908b4d90c645910cd96d90894d90df7d88d96d908b45',
    meaning: 'x87 CW is temporarily 0x0c7f (RC=truncate) around FISTP qword, then restored',
  },
  {
    id: 'process.money-zero',
    function: 'process_enchant_preview_rate',
    address: 0x08099d0a,
    bytes: '837dec00750cc745dc00000000e9a800000083',
    meaning: 'money==0 skips log2 and sets Rate=0',
  },
  {
    id: 'process.ratio-log',
    function: 'process_enchant_preview_rate',
    address: 0x08099d1c,
    bytes:
      '83ec088b45ecba000000005250df2c24585a8b45f0ba000000005250df2c24585adef98d6424f8dd1c24e8b504fbff83',
    meaning: 'FILD money/totalCost, x87 FDIVP gives money/totalCost, stores double, calls libc log',
  },
  {
    id: 'process.log-two',
    function: 'process_enchant_preview_rate',
    address: 0x08099d64,
    bytes: '83ec0868000000406a00e88d04fbff83c410899d',
    meaning: 'loads double 2.0, calls libc log, producing denominator ln(2)',
  },
  {
    id: 'process.log2-float',
    function: 'process_enchant_preview_rate',
    address: 0x08099d88,
    bytes: 'def1d95dd4d945d4d90514df1408dec9d97d908b5590c645910cd9',
    meaning: 'FDIVRP yields log2(ratio), narrows to float, reloads and multiplies by float 10.0 at 0x0814df14',
  },
  {
    id: 'process.fistp-add80',
    function: 'process_enchant_preview_rate',
    address: 0x08099da8,
    bytes: 'db5d80d96d908b458083c0508945dc837ddc007907c745dc00000000837d10017524',
    meaning: 'FISTP truncates 10*log2 first, then adds 80 and clamps negative Rate to 0',
  },
  {
    id: 'process.mode1-preview',
    function: 'process_enchant_preview_rate',
    address: 0x08099dc4,
    bytes: '837d1001752483ec0c8b450c05c4f30000500fb745dc508d4598508d45',
    meaning: 'only mode==1 sends PreviewItemEnchant(session, artId, artValue, rate, &f3c4)',
  },
  {
    id: 'process.result4',
    function: 'process_enchant_preview_rate',
    address: 0x08099dee,
    bytes: 'ff75f00fb745dc506a04ff7508e868f3',
    meaning: 'successful path always sends ItemEnchantRate result 4 with computed rate and cost',
  },
  {
    id: 'process.return1',
    function: 'process_enchant_preview_rate',
    address: 0x08099e34,
    bytes: 'b801000000',
    meaning: 'successful path returns 1',
  },
  {
    id: 'rate.zero-keeps-cost',
    function: 'send_ItemEnchantRate',
    address: 0x0809918d,
    bytes:
      '66837df40075088b45148945e4eb07c745e40000000083ec088d45d850ff7508e826ffffff83',
    meaning: 'u16 Rate==0 carries BaseCost; any nonzero wire Rate forces BaseCost=0',
  },
  {
    id: 'rate.do-copy16-magic-len-opcode',
    function: 'DoItemEnchantRate',
    address: 0x08099114,
    bytes:
      '83ec046a10ff750c8b45fc83c00450e828c0fcff83c4108b45fc66c740048cb38b45fc66c740060c008b45fc66c7400807018b',
    meaning: 'copies 16 B, overwrites header with magic 0xb38c/declared 12/opcode 0x0107',
  },
  {
    id: 'preview.send-rate-addid',
    function: 'send_PreviewItemEnchant',
    address: 0x08099290,
    bytes:
      '8b45188a008845da8b4518408a008845db83ec088d45b850ff7508',
    meaning: 'AddID1/AddID2 are bytes [player+f3c4], [player+f3c5]',
  },
  {
    id: 'preview.do-copy36-magic-len-opcode',
    function: 'DoPreviewItemEnchant',
    address: 0x080991f4,
    bytes:
      '83ec046a24ff750c8b45fc83c00450e848bffcff83c4108b45fc66c740048cb38b45fc66c7400620008b45fc66c7400806018b',
    meaning: 'copies 36 B, overwrites header with magic 0xb38c/declared 32/opcode 0x0106',
  },
  {
    id: 'add.guard-both-sessions',
    function: 'send_AddTradeItem',
    address: 0x080f1569,
    bytes: '8b4508668b400425feff00006683f8020f85',
    meaning: 'partner session family check is (u16(+4)&0xfffe)==2 before send',
  },
  {
    id: 'add.stride84',
    function: 'send_AddTradeItem',
    address: 0x080f15de,
    bytes: '89d0c1e00201d0c1e00201d0c1e0020345ac05d40c000089',
    meaning: 'raw temp-slot id resolves to holder+0xcd4+rawId*0x54 (equiv +0xd28+(rawId-1)*84)',
  },
  {
    id: 'add.host-fields',
    function: 'send_AddTradeItem',
    address: 0x080f160e,
    bytes: '8b450c668b00668945c08b4508668b00668945c28b45',
    meaning: 'F+8 HostId=u16(ownSession), F+10 HosteeId=u16(partnerSession)',
  },
  {
    id: 'add.item-icon',
    function: 'send_AddTradeItem',
    address: 0x080f1622,
    bytes: '8b45b08b008945c48b45b08b80900000008945c8',
    meaning: 'F+12 ItemId=base[0] u32, F+16 IconId=base[0x90] u32',
  },
  {
    id: 'add.slotno',
    function: 'send_AddTradeItem',
    address: 0x080f1636,
    bytes: '8a45108845cc83ec046a108b',
    meaning: 'F+20 SlotNo=low byte slotIndex; 16-byte art copies follow',
  },
  {
    id: 'add.copy-two-art16',
    function: 'send_AddTradeItem',
    address: 0x080f163c,
    bytes:
      '83ec046a108b45a883c01a508d45b883c01a50e8fc3af7ff83c41083ec046a108b45a883c02a508d45b883c02a50e8e13af7ff83c4108b',
    meaning: 'copies 16 B instance+0x1a..0x29 to F+26 and 16 B instance+0x2a..0x39 to F+42',
  },
  {
    id: 'add.numstack-conditional',
    function: 'send_AddTradeItem',
    address: 0x080f1672,
    bytes: '8b45b08a402a83e00884c0740d8b45a8668b4018668945ceeb',
    meaning: 'F+22 NumStack=u16(instance+0x18) only when base byte +0x2a bit 3 is set',
  },
  {
    id: 'add.pad-charge-dye',
    function: 'send_AddTradeItem',
    address: 0x080f1692,
    bytes: '8b45a8668b400c668945f28b45a88a40178845d08b45a88a40168845f483',
    meaning: 'F+58 Charge=u16(instance+0xc), F+24=byte(instance+0x17), F+60 dye=byte(instance+0x16)',
  },
  {
    id: 'add.do-copy64-magic-len-opcode',
    function: 'DoAddTradeItem',
    address: 0x080f1c5c,
    bytes:
      '83ec046a40ff750c8b45fc83c00450e8e034f7ff83c4108b45fc66c740048cb38b45fc66c740063c008b45fc66c740087600',
    meaning: 'copies 64 B, overwrites header with magic 0xb38c/declared 60/opcode 0x0076',
  },
  {
    id: 'popup.do-copy24-magic-len-opcode',
    function: 'DoPopUpWindow',
    address: 0x08074170,
    bytes:
      '83ec046a18ff750c8b45fc83c00450e8cc0fffff83c4108b45fc66c740048cb38b45fc66c7400614008b45fc66c740083901',
    meaning: 'copies 24 B, overwrites header with magic 0xb38c/declared 20/opcode 0x0139',
  },
  {
    id: 'fix.partner-context-lookup',
    function: 'send_FixTrade',
    address: 0x080ef658,
    bytes: '83ec0cff75e0e80580f8ff83c41089c08945e4837de400',
    meaning: 'send_FixTrade resolves partner context and emits one DoFixTrade frame to it',
  },
  {
    id: 'fix.own-context-lookup',
    function: 'send_FixTrade',
    address: 0x080ef696,
    bytes: '83ec0cff7508e8c77ff8ff83c41089c08945e4837de400',
    meaning: 'send_FixTrade then resolves own context and emits a second DoFixTrade frame',
  },
  {
    id: 'fix.do-opcode',
    function: 'DoFixTrade',
    address: 0x080f1ece,
    bytes: '66c740048cb38b45fc66c7400608008b45fc66c74008a100',
    meaning: 'DoFixTrade copies 12 B with declared 8 and opcode 0x00a1',
  },
  {
    id: 'takeheld.type6-index-increment',
    function: 'send_TakeHeld',
    address: 0x080cee33,
    bytes: '807df70675058d45f6fe',
    meaning: 'send_TakeHeld increments u8 SlotNo when SlotType==6',
  },
  {
    id: 'takeheld.do-opcode',
    function: 'DoTakeHeld',
    address: 0x080d018e,
    bytes: '66c740048cb38b45fc66c740060a008b45fc66c740084b00',
    meaning: 'DoTakeHeld copies 14 B with declared 10 and opcode 0x004b',
  },
  {
    id: 'number.swap-bounds',
    function: 'number',
    address: 0x08064f9f,
    bytes: '8b45083b450c7e128b45088945fc8b450c8945088b45fc',
    meaning: 'number(min,max) swaps the two signed bounds when min>max',
  },
  {
    id: 'number.trunc-denom2pow31',
    function: 'number',
    address: 0x08064fc0,
    bytes: 'db45088b55088b450c29d04050db04245851db042459dec9dd05c8621408def9dec1',
    meaning:
      'FILD lower, span=(max-min+1), FILD signed random, multiply, divide by double 2^31 at 0x081462c8, add lower, truncate',
  },
].map((entry) => Object.freeze(entry)));

export const RTTI_PINS = Object.freeze([
  {
    name: 't_PopUpWindow',
    size: 24,
    normalizedSha256:
      '478267db3294d3372d61587520874147eea700231a6da847c2cdc6cdd2e1dc9b',
    anchors: Object.freeze([
      'WinID:(T),64,16',
      'WinType:(T),80,16',
      'Arg:(T),96,96',
    ]),
  },
  {
    name: 't_ItemEnchantRate',
    size: 16,
    normalizedSha256:
      '8a37c6f64777d2aa822b4c7e0139aa0afe54dd3066d6cc8c79cf53e0a255ab21',
    anchors: Object.freeze([
      'Result:(T),64,8',
      'pad:(T),72,8',
      'Rate:(T),80,16',
      'BaseCost:(T),96,32',
    ]),
  },
  {
    name: 't_PreviewItemEnchant',
    size: 36,
    normalizedSha256:
      '65d0a5a0a06afdea60172a13102a83e77f9bea911d9fdd64daa09c5be6b664bb',
    anchors: Object.freeze([
      'ArtID:(T)=ar(T);0;5;(T),64,96',
      'ArtValue:(T)=ar(T);0;5;(T),160,96',
      'Rate:(T),256,16',
      'AddID1:(T),272,8',
      'AddID2:(T),280,8',
    ]),
  },
  {
    name: 't_AddTradeItem',
    size: 28,
    normalizedSha256:
      '29b41acb6a5d4d06e22125681039542deebea9114bb3c5e0d5f83cbc0f68f6dd',
    anchors: Object.freeze([
      'HostId:(T),64,16',
      'HosteeId:(T),80,16',
      'SlotNo:(T),96,8',
      'ItemId:(T),128,32',
      'IconId:(T),160,32',
      'NumStack:(T),192,16',
    ]),
  },
  {
    name: 't_AddTradeItem2',
    size: 64,
    normalizedSha256:
      'fa074509a6b06a25591d9d1b3b83a89100c9ed66e59ee50defc0e4b918f0b7f0',
    anchors: Object.freeze([
      'HostId:(T),64,16',
      'HosteeId:(T),80,16',
      'ItemId:(T),96,32',
      'IconId:(T),128,32',
      'SlotNo:(T),160,8',
      'NumStack:(T),176,16',
      'pad:(T),192,8',
      'art_id:(T),208,128',
      'art_value:(T),336,128',
      'charge:(T),464,16',
      'dye_color:(T),480,8',
    ]),
  },
  {
    name: 't_AddTradeItem2',
    size: 60,
    normalizedSha256:
      'e38946d5ad1dad8c13b9fc1c8f7ecf25a3ada6b1ff4afb103f86c112335d2106',
    anchors: Object.freeze([
      'ItemId:(T),96,32',
      'IconId:(T),128,32',
      'SlotNo:(T),160,8',
      'NumStack:(T),176,16',
      'art_id:(T),208,128',
      'art_value:(T),336,128',
      'charge:(T),464,16',
    ]),
  },
  {
    name: 't_FixTrade',
    size: 12,
    normalizedSha256:
      '9dce7115b6d433e5111d01ab91038ded812226f06e3b556468708a8a3a415318',
    anchors: Object.freeze([
      'SpawnId:(T),64,16',
      'FixStatus:(T),80,16',
    ]),
  },
  {
    name: 't_TakeHeld',
    size: 14,
    normalizedSha256:
      '78045cb8dd71ab30a0272d079babd9265dc61ac47219ecdc5f0f79edf7dc417c',
    anchors: Object.freeze([
      'SpawnId:(T),64,16',
      'SlotType:(T),80,8',
      'SlotNo:(T),88,8',
      'Flag:(T),96,16',
    ]),
  },
].map((entry) => Object.freeze(entry)));

export const E85_ROUTE_PINS = Object.freeze([
  {
    opcode: 0x8030,
    handler: 'DoUpTakeHeld',
    address: 0x080cdb8c,
    size: 1032,
    sha256:
      'f381f01a42e07ea244ad96646bb855f35505f03a83d1c57f76deeaa1ae3ab5d0',
  },
  {
    opcode: 0x8035,
    handler: 'DoUpFixTrade',
    address: 0x080efe08,
    size: 130,
    sha256:
      'b4eb372fce32630f65a2b5db7776a7b0d5546df4ea61b7a7e75811c86df843fd',
  },
  {
    opcode: 0xa066,
    handler: 'GDoPopUpWindow',
    address: 0x080741c4,
    size: 115,
    sha256:
      'b96f2208f3d0c2ef3295562ca2c474c2adb4331f73dda73ed82c82cee34d44d7',
  },
].map((entry) => Object.freeze(entry)));

export const E95_ROUTE_PINS = Object.freeze([
  {
    process: 'gamed',
    symbol: 'DoPopUpWindow',
    address: 0x0805b070,
    size: 141,
    sha256:
      '0b7dd437a702483a04703ca82e313b9154d773156e2705f107a8a0277d53e542',
    opcode: 0xa066,
    declaredLength: 24,
    wireBytes: 28,
    payloadBytes: 20,
    copyCapacity: 28,
  },
  {
    process: 'zoned',
    symbol: 'DoPopUpWindow',
    address: 0x08074134,
    size: 141,
    sha256:
      '671d075abc80cb1daa2224bdb149f4adc5fa3bf678d8649740973ec4cb71e051',
    opcode: 0x0139,
    declaredLength: 20,
    wireBytes: 24,
    payloadBytes: 16,
    copyCapacity: 24,
  },
  {
    process: 'zoned',
    symbol: 'DoItemEnchantRate',
    address: 0x080990d8,
    size: 141,
    sha256:
      '7e40a5d9d0e3e423f19a330f7d327ef42b7211ed67c5740f2641953e7522a4cd',
    opcode: 0x0107,
    declaredLength: 12,
    wireBytes: 16,
    payloadBytes: 8,
    copyCapacity: 16,
  },
  {
    process: 'zoned',
    symbol: 'DoPreviewItemEnchant',
    address: 0x080991b8,
    size: 141,
    sha256:
      'ced57020c894aa9bbd46e057bd5fb00e6181a4e16cc93b31e17d478152136cc3',
    opcode: 0x0106,
    declaredLength: 32,
    wireBytes: 36,
    payloadBytes: 28,
    copyCapacity: 36,
  },
  {
    process: 'zoned',
    symbol: 'DoAddTradeItem',
    address: 0x080f1c20,
    size: 141,
    sha256:
      '10499bdb3d868ccedbab3af9fa03b2ef671cd819476ec4344ed572d846866ba7',
    opcode: 0x0076,
    declaredLength: 60,
    wireBytes: 64,
    payloadBytes: 56,
    copyCapacity: 64,
  },
  {
    process: 'zoned',
    symbol: 'DoFixTrade',
    address: 0x080f1e78,
    size: 141,
    sha256:
      'd2f14f3a841d7ee29ab9eb54bd140a7fb440b725142add3f6c1229ebf88737d0',
    opcode: 0x00a1,
    declaredLength: 8,
    wireBytes: 12,
    payloadBytes: 4,
    copyCapacity: 12,
  },
  {
    process: 'zoned',
    symbol: 'DoTakeHeld',
    address: 0x080d0138,
    size: 141,
    sha256:
      '7c1875f3edbec2e4e8aca849e208e539f7940303d214af18cacd475a36f81075',
    opcode: 0x004b,
    declaredLength: 10,
    wireBytes: 14,
    payloadBytes: 6,
    copyCapacity: 14,
  },
].map((entry) => Object.freeze(entry)));

export const FRAME_SPECS = Object.freeze({
  PopUpWindow: Object.freeze({
    opcode: 0x0139,
    declaredLength: 20,
    wireBytes: 24,
    payloadBytes: 16,
    unknownPayloadOffsets: Object.freeze([]),
  }),
  ItemEnchantRate: Object.freeze({
    opcode: 0x0107,
    declaredLength: 12,
    wireBytes: 16,
    payloadBytes: 8,
    unknownPayloadOffsets: Object.freeze([9]),
  }),
  PreviewItemEnchant: Object.freeze({
    opcode: 0x0106,
    declaredLength: 32,
    wireBytes: 36,
    payloadBytes: 28,
    unknownPayloadOffsets: Object.freeze([]),
  }),
  AddTradeItem2: Object.freeze({
    opcode: 0x0076,
    declaredLength: 60,
    wireBytes: 64,
    payloadBytes: 56,
    unknownPayloadOffsets: Object.freeze([21, 25, 61, 62, 63]),
  }),
  FixTrade: Object.freeze({
    opcode: 0x00a1,
    declaredLength: 8,
    wireBytes: 12,
    payloadBytes: 4,
    unknownPayloadOffsets: Object.freeze([]),
  }),
  TakeHeld: Object.freeze({
    opcode: 0x004b,
    declaredLength: 10,
    wireBytes: 14,
    payloadBytes: 6,
    unknownPayloadOffsets: Object.freeze([]),
  }),
});

export const CONTRACT_CORRECTIONS = Object.freeze([
  Object.freeze({
    id: 'E159-COR-01',
    topic: '83 /7 imm8 符号扩展',
    detail:
      '0x08099aec 的 83 7d e4 fe 是 cmp dword [ebp-0x1c],-2；Result=5 分支可达，不能把立即数解释为 +254 或死分支。',
  }),
  Object.freeze({
    id: 'E159-COR-02',
    topic: 'pow 参数顺序',
    detail:
      'cdecl 先压入最右实参 double 1.5，随后 FILD exponent 并由 DD /3 FSTP qword 写回较低地址的首实参槽；0x08049c40 解析为 libc pow，因此公式是 trunc(pow(exponent, 1.5))，不是 pow(1.5, exponent)。',
  }),
  Object.freeze({
    id: 'E159-COR-03',
    topic: '附魔成功率截断顺序',
    detail:
      '实际为 max(0, trunc(float(log2(money/totalCost))*10)+80)；FISTP 先截断再加 80，且 log2 结果在 0x08099d8a 被压到 float，并非 trunc(log2*10+80)。money==0 时直接 Rate=0。',
  }),
  Object.freeze({
    id: 'E159-COR-04',
    topic: 'preview 与 AddTradeItem 互斥',
    detail:
      'tail 仅在 slotType==13 调用附魔预览，仅在 flag!=0 调用 AddTradeItem；一次调用不可能同时满足。type9 只要 is_trading 且双方状态均非3即置 flag（含 state2 与非2非3状态），不只 state2。',
  }),
  Object.freeze({
    id: 'E159-COR-05',
    topic: 'ItemEnchantRate BaseCost 清零',
    detail:
      'send_ItemEnchantRate 在低16位 Rate!=0 时强制 BaseCost=0，只有 wire Rate==0 才携带调用方成本；这是原版行为。',
  }),
  Object.freeze({
    id: 'E159-COR-06',
    topic: '非零交易状态与 FixTrade fanout',
    detail:
      'is_trading 仅要求 holder+0x95!=0；state2 路径执行两次 send_FixTrade，而每次 send_FixTrade 会向 partner 与 own 各发一个 DoFixTrade，因此最多落地四个 FixTrade 帧。',
  }),
  Object.freeze({
    id: 'E159-COR-07',
    topic: '未初始化线上字节',
    detail:
      't_ItemEnchantRate 的 pad@9 未写；t_AddTradeItem2 的 payload 偏移 21、25、61..63 未写（0..7 被 Do 头覆盖；ItemId@12..15 全写）。实现不得把这些字节默认为协议零值。',
  }),
  Object.freeze({
    id: 'E159-COR-08',
    topic: '装备附魔资格位检查对象',
    detail:
      'is_items_enchantable 的 +0x44&0x2000 拒绝只在候选装备侧（type 1/4/5）执行；材料侧 type10 不做同位检查。crafted mismatch 返回 -2 可达。',
  }),
  Object.freeze({
    id: 'E159-COR-09',
    topic: 'gem value 哨兵、除数与钳制',
    detail:
      'calc_enchant_gem_value 以 signed32(gemId)==-1 为哨兵，0xff 不是哨兵；gemId*value1*value2 经 32-bit imul 后乘 0x68db8bad/sar12 等价有符号 trunc(/10000)，仅把 >255 上钳到 255，不做 0 下钳。',
  }),
]);

export const RESIDUALS = Object.freeze([
  {
    id: 'E159-R01',
    status: 'open',
    title: '.bss 附魔表内容、初始化与热更新',
    scope:
      'cost normal 0x083c7c80、crafted 0x083e3e20；value1 normal 0x083e3be0、crafted 0x083e7de0；value2 crafted 0x083e3cc0 均为运行态表，静态文件不能证明装载后的元素、越界匹配、初始化时机与热更新。',
  },
  {
    id: 'E159-R02',
    status: 'open',
    title: 'preview_item_enchanting 随机与 6 槽合并完整轨迹',
    scope:
      '已静态锚定 6 槽复制、calc_enchant_gem_value、number 随机选择及槽结果写回框架，但运行态随机序列、0..5 合并优先级、重复值/边界值以及具体客户端表现尚未动态对拍。',
  },
  {
    id: 'E159-R03',
    status: 'open',
    title: 'x87 80-bit 中间精度、异常掩码与整数溢出',
    scope:
      'pow/log/FDIVR 的 80-bit 舍入、NaN/Inf、totalCost==0、pow 超出 int64、32-bit imul 与 Rate 低16位截断在真实 FPU 环境下的边界值需运行态测试。',
  },
  {
    id: 'E159-R04',
    status: 'open',
    title: '交易并发、队列背压与失败回滚',
    scope:
      'state2 两次 FixTrade 与四次 DoFixTrade、popup、AddTradeItem、预览与 Result4 的发送队列原子性、断线/超时/重复包/并发 take-held、数据库持久化与事务回滚未运行态验证。',
  },
  {
    id: 'E159-R05',
    status: 'open',
    title: 'client UI 消费与弹窗/附魔窗口表现',
    scope:
      '本轮没有 client builder 或 UI handler 的可执行轨迹；t_PopUpWindow WinID=4、Result 2/3/4/5、ArtID/ArtValue 与 BaseCost=0 的客户端显示、本地化与按钮状态仍需 GUI/抓包证据。',
  },
  {
    id: 'E159-R06',
    status: 'open',
    title: '畸形包、未初始化字节与越界索引接受域',
    scope:
      'pad@9、AddTradeItem 的 21/25/61..63 栈残留、f3c4/f3c5>6 的栈越界读、temp slot rawId 越界、空 base 解引用与缺少 partner session 的生命周期竞态均需恶意包/故障注入。',
  },
  {
    id: 'E159-R07',
    status: 'open',
    title: '运行态抓包与版本差异',
    scope:
      '静态推导来自当前哈希固定的 zoned ELF；真实服务端版本的 opcode/结构差异、线上抓包字节（尤其未初始化 pad）、GM/配置开关影响未做比对。',
  },
  {
    id: 'E159-R08',
    status: 'open',
    title: 'Web 正向接线与端到端 1:1 对拍',
    scope:
      '本轮不修改产品代码；后续需把模型接入 Web 交易/附魔 UI 与服务端，并对比 1:1 的线帧、成功率、成本、交易状态和客户端表现。',
  },
].map((entry) => Object.freeze(entry)));

export class E159Error extends Error {
  constructor(message) {
    super(message);
    this.name = 'E159Error';
  }
}

export const sha256 = (value) =>
  createHash('sha256').update(value).digest('hex');

export function countLines(value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8');
  if (buffer.length === 0) return 0;
  let lines = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return lines + (buffer[buffer.length - 1] === 0x0a ? 0 : 1);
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

export function stableJson(value, spacing = 2) {
  return `${JSON.stringify(canonicalize(value), null, spacing)}\n`;
}

function jsonValue(value) {
  return JSON.parse(JSON.stringify(value));
}

export function filePin(buffer) {
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function intHex(value, width = 8) {
  return value < 0
    ? `-${hex(-value, width).slice(2)}`
    : `0x${value.toString(16).padStart(width, '0')}`;
}

function readCString(buffer, offset) {
  const end = buffer.indexOf(0, offset);
  if (end < 0) throw new E159Error(`unterminated string at ${hex(offset)}`);
  return buffer.subarray(offset, end).toString('latin1');
}

function assertSameValue(left, right, label) {
  if (!isDeepStrictEqual(left, right)) {
    throw new E159Error(`${label} mismatch`);
  }
}

function signed16(value) {
  return (value << 16) >> 16;
}

function signed32(value) {
  return value | 0;
}

function u16(value) {
  return Number(value) & 0xffff;
}

function u32(value) {
  return Number(value) >>> 0;
}

const ELF_BASE = 0x0804_8000;

export class Elf32Image {
  constructor(buffer, label = 'elf32') {
    this.buffer = buffer;
    this.label = label;
    if (buffer.length < 52 || buffer.readUInt32BE(0) !== 0x7f454c46) {
      throw new E159Error(`${label}: invalid ELF magic`);
    }
    if (buffer[4] !== 1 || buffer[5] !== 1) {
      throw new E159Error(`${label}: expected ELF32 little-endian`);
    }
    this.type = buffer.readUInt16LE(16);
    this.machine = buffer.readUInt16LE(18);
    this.entry = buffer.readUInt32LE(24);
    this.programHeaderOffset = buffer.readUInt32LE(28);
    this.sectionHeaderOffset = buffer.readUInt32LE(32);
    this.programHeaderEntrySize = buffer.readUInt16LE(42);
    this.programHeaderCount = buffer.readUInt16LE(44);
    this.sectionHeaderEntrySize = buffer.readUInt16LE(46);
    this.sectionHeaderCount = buffer.readUInt16LE(48);
    this.sectionHeaderStringIndex = buffer.readUInt16LE(50);
    this.programHeaders = [];
    for (let index = 0; index < this.programHeaderCount; index += 1) {
      const base =
        this.programHeaderOffset + index * this.programHeaderEntrySize;
      this.programHeaders.push(
        Object.freeze({
          type: buffer.readUInt32LE(base),
          offset: buffer.readUInt32LE(base + 4),
          virtualAddress: buffer.readUInt32LE(base + 8),
          fileSize: buffer.readUInt32LE(base + 16),
          memorySize: buffer.readUInt32LE(base + 20),
          flags: buffer.readUInt32LE(base + 24),
          alignment: buffer.readUInt32LE(base + 28),
        }),
      );
    }
    this.sections = [];
    for (let index = 0; index < this.sectionHeaderCount; index += 1) {
      const base = this.sectionHeaderOffset + index * this.sectionHeaderEntrySize;
      this.sections.push({
        index,
        nameOffset: buffer.readUInt32LE(base),
        type: buffer.readUInt32LE(base + 4),
        flags: buffer.readUInt32LE(base + 8),
        address: buffer.readUInt32LE(base + 12),
        offset: buffer.readUInt32LE(base + 16),
        size: buffer.readUInt32LE(base + 20),
        link: buffer.readUInt32LE(base + 24),
        info: buffer.readUInt32LE(base + 28),
        alignment: buffer.readUInt32LE(base + 32),
        entrySize: buffer.readUInt32LE(base + 36),
      });
    }
    const sectionNameTable = this.sections[this.sectionHeaderStringIndex];
    for (const section of this.sections) {
      section.name =
        section.nameOffset === 0
          ? ''
          : readCString(buffer, sectionNameTable.offset + section.nameOffset);
    }
    this.sectionByName = new Map(
      this.sections.map((section) => [section.name, section]),
    );
    this.symbols = [];
    this.symbolByName = new Map();
    this.symbolByAddress = new Map();
    const symbolTable = this.sectionByName.get('.symtab');
    if (symbolTable && symbolTable.entrySize > 0) {
      const stringTable = this.sections[symbolTable.link];
      if (!stringTable) throw new E159Error(`${label}: missing linked .strtab`);
      const count = symbolTable.size / symbolTable.entrySize;
      for (let index = 0; index < count; index += 1) {
        const base = symbolTable.offset + index * symbolTable.entrySize;
        const nameOffset = buffer.readUInt32LE(base);
        const name =
          nameOffset === 0
            ? ''
            : readCString(buffer, stringTable.offset + nameOffset);
        const symbol = Object.freeze({
          index,
          name,
          value: buffer.readUInt32LE(base + 4),
          size: buffer.readUInt32LE(base + 8),
          info: buffer.readUInt8(base + 12),
          other: buffer.readUInt8(base + 13),
          sectionIndex: buffer.readUInt16LE(base + 14),
          type: buffer.readUInt8(base + 12) & 0x0f,
          binding: buffer.readUInt8(base + 12) >> 4,
        });
        this.symbols.push(symbol);
        if (symbol.name) {
          const list = this.symbolByName.get(symbol.name) ?? [];
          list.push(symbol);
          this.symbolByName.set(symbol.name, list);
        }
        if (symbol.type === 2 && symbol.size > 0 && symbol.value !== 0) {
          this.symbolByAddress.set(symbol.value, symbol);
        }
      }
    }
  }

  mapVirtual(address, byteLength = 1) {
    for (const segment of this.programHeaders) {
      if (
        segment.type === 1
        && address >= segment.virtualAddress
        && address + byteLength <= segment.virtualAddress + segment.fileSize
      ) {
        return segment.offset + address - segment.virtualAddress;
      }
    }
    for (const section of this.sections) {
      if (
        section.type !== 8
        && section.address !== 0
        && address >= section.address
        && address + byteLength <= section.address + section.size
      ) {
        return section.offset + address - section.address;
      }
    }
    throw new E159Error(`${this.label}: unmapped VA ${hex(address)}`);
  }

  readVirtual(address, byteLength, label = 'virtual-read') {
    const offset = this.mapVirtual(address, byteLength);
    const result = this.buffer.subarray(offset, offset + byteLength);
    if (result.length !== byteLength) {
      throw new E159Error(
        `${this.label}: short ${label} at ${hex(address)} (${result.length}/${byteLength})`,
      );
    }
    return result;
  }

  readUInt32(address, label) {
    return this.readVirtual(address, 4, label).readUInt32LE(0);
  }

  functionBody(name) {
    const matches = this.symbolByName.get(name) ?? [];
    if (matches.length !== 1) {
      throw new E159Error(
        `${this.label}: expected one symbol ${name}, got ${matches.length}`,
      );
    }
    const symbol = matches[0];
    const offset = this.mapVirtual(symbol.value, symbol.size);
    return {
      symbol,
      bytes: this.buffer.subarray(offset, offset + symbol.size),
    };
  }

  sectionSummary(name) {
    const section = this.sectionByName.get(name);
    if (!section) throw new E159Error(`${this.label}: missing section ${name}`);
    return {
      name,
      type: section.type,
      address: section.address,
      addressHex: hex(section.address),
      offset: section.offset,
      offsetHex: hex(section.offset),
      size: section.size,
      sha256:
        section.type === 8
          ? null
          : sha256(
            this.buffer.subarray(section.offset, section.offset + section.size),
          ),
    };
  }
}

export function parseElf32(buffer) {
  const image = new Elf32Image(buffer, 'zoned');
  return {
    header: {
      magic: buffer.subarray(0, 4).toString('hex'),
      class: buffer.readUInt8(4),
      data: buffer.readUInt8(5),
      type: image.type,
      machine: image.machine,
      entry: image.entry,
      programHeaderCount: image.programHeaderCount,
      sectionHeaderCount: image.sectionHeaderCount,
    },
    programHeaders: image.programHeaders,
    sections: image.sections.map((section) => ({
      index: section.index,
      name: section.name,
      type: section.type,
      address: section.address,
      offset: section.offset,
      size: section.size,
      link: section.link,
      entrySize: section.entrySize,
      sha256:
        section.type === 8 || section.size === 0
          ? null
          : sha256(buffer.subarray(section.offset, section.offset + section.size)),
    })),
    functionSymbolCount: image.symbols.filter(
      (symbol) => symbol.type === 2 && symbol.size > 0,
    ).length,
    symbolCount: image.symbols.length,
  };
}

export function normalizeStabTypeDescription(value) {
  return String(value).replace(/\(\d+,\d+\)/g, '(T)');
}

export function parseStabTypes(buffer, image) {
  const section = image.sectionByName.get('.stabstr');
  if (!section) throw new E159Error('ELF .stabstr section missing');
  const rawEntries = buffer
    .subarray(section.offset, section.offset + section.size)
    .toString('latin1')
    .split('\0')
    .filter((entry) => entry.length > 0);
  const byName = new Map();
  let typedEntryCount = 0;
  for (const raw of rawEntries) {
    const colon = raw.indexOf(':');
    if (colon <= 0) continue;
    const name = raw.slice(0, colon);
    if (!name.startsWith('t_')) continue;
    const sizeMatch = raw.match(/=s(\d+)m/);
    if (!sizeMatch) continue;
    typedEntryCount += 1;
    const normalized = normalizeStabTypeDescription(raw);
    const entry = Object.freeze({
      name,
      size: Number(sizeMatch[1]),
      raw,
      normalized,
      normalizedSha256: sha256(normalized),
    });
    const list = byName.get(name) ?? [];
    list.push(entry);
    byName.set(name, list);
  }
  return {
    section: {
      offset: section.offset,
      size: section.size,
      sha256: sha256(
        buffer.subarray(section.offset, section.offset + section.size),
      ),
    },
    rawEntryCount: rawEntries.length,
    typedEntryCount,
    candidatesByName: byName,
    find(name, size) {
      return (byName.get(name) ?? []).filter((entry) => entry.size === size);
    },
  };
}

const PREFIX_BYTES = new Set([
  0x26, 0x2e, 0x36, 0x3e, 0x64, 0x65, 0x66, 0x67, 0xf0, 0xf2, 0xf3,
]);

const REGISTERS = Object.freeze([
  'eax', 'ecx', 'edx', 'ebx', 'esp', 'ebp', 'esi', 'edi',
]);

const SIMPLE_OPCODES = new Set([
  0x90, 0x98, 0x99, 0x9b, 0x9c, 0x9d, 0x9e, 0x9f,
  0xa4, 0xa5, 0xa6, 0xa7, 0xaa, 0xab, 0xac, 0xad, 0xae, 0xaf,
  0xc3, 0xc9, 0xcb, 0xcc, 0xce, 0xcf,
  0xf4, 0xf5, 0xf8, 0xf9, 0xfa, 0xfb, 0xfc, 0xfd,
]);

const GROUP1_NAMES = Object.freeze([
  'add', 'or', 'adc', 'sbb', 'and', 'sub', 'xor', 'cmp',
]);

const MODRM_ARITH_OPCODES = new Set([
  0x00, 0x01, 0x02, 0x03,
  0x08, 0x09, 0x0a, 0x0b,
  0x10, 0x11, 0x12, 0x13,
  0x18, 0x19, 0x1a, 0x1b,
  0x20, 0x21, 0x22, 0x23,
  0x28, 0x29, 0x2a, 0x2b,
  0x30, 0x31, 0x32, 0x33,
  0x38, 0x39, 0x3a, 0x3b,
  0x62, 0x63, 0x69, 0x6b,
  0x80, 0x81, 0x82, 0x83,
  0x84, 0x85, 0x86, 0x87,
  0x88, 0x89, 0x8a, 0x8b, 0x8c, 0x8d, 0x8e, 0x8f,
  0xc0, 0xc1, 0xc6, 0xc7,
  0xd0, 0xd1, 0xd2, 0xd3,
  0xf6, 0xf7, 0xfe, 0xff,
]);

const ACC_IMM8_OPCODES = new Set([
  0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c,
  0xa8,
]);
const ACC_IMM32_OPCODES = new Set([
  0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d,
  0xa9,
]);

const JCC_NAMES = Object.freeze([
  'jo', 'jno', 'jb', 'jae', 'je', 'jne', 'jbe', 'ja',
  'js', 'jns', 'jp', 'jnp', 'jl', 'jge', 'jle', 'jg',
]);

function parseModRm(decoder, operandSize) {
  const modRmOffset = decoder.offset;
  const modRm = decoder.readUInt8();
  const mod = modRm >> 6;
  const reg = (modRm >> 3) & 0x07;
  const rm = modRm & 0x07;
  let memory = null;
  let register = null;
  if (mod === 3) {
    register = `${REGISTERS[rm]}${operandSize === 1 ? '' : `:${operandSize * 8}`}`;
  } else {
    let base = rm;
    let index = null;
    if (rm === 4) {
      const sib = decoder.readUInt8();
      index = (sib >> 3) & 0x07;
      base = sib & 0x07;
      if (index === 4) index = null;
      if (mod === 0 && base === 5) {
        decoder.readInt32();
        base = null;
      }
    } else if (mod === 0 && rm === 5) {
      decoder.readInt32();
      base = null;
    }
    if (base !== null) base = REGISTERS[base];
    if (index !== null) index = REGISTERS[index];
    let displacement = 0;
    if (mod === 1) displacement = decoder.readInt8();
    if (mod === 2) displacement = decoder.readInt32();
    memory = { base, index, displacement };
  }
  return {
    offset: modRmOffset,
    modRm,
    mod,
    reg,
    rm,
    memory,
    register,
  };
}

function x87Operation(opcode, parsed) {
  if (opcode === 0xd9 && parsed.mod !== 3) {
    return {
      0: 'FLD m32real',
      2: 'FST m32real',
      3: 'FSTP m32real',
      5: 'FLDCW m16int',
      7: 'FNSTCW m16int',
    }[parsed.reg] ?? 'x87-d9-other';
  }
  if (opcode === 0xdd && parsed.mod !== 3) {
    return {
      0: 'FLD m64real',
      2: 'FST m64real',
      3: 'FSTP m64real',
    }[parsed.reg] ?? 'x87-dd-other';
  }
  if (opcode === 0xdb && parsed.mod !== 3) {
    return {
      0: 'FILD m32int',
      3: 'FISTP m32int',
      5: 'FILD m64int',
      7: 'FISTP m64int',
    }[parsed.reg] ?? 'x87-db-other';
  }
  if (opcode === 0xdf && parsed.mod !== 3) {
    return {
      0: 'FILD m16int',
      3: 'FISTP m16int',
      5: 'FILD m64int',
      6: 'FBSTP',
      7: 'FISTP m64int',
    }[parsed.reg] ?? 'x87-df-other';
  }
  if (opcode === 0xde && parsed.mod === 3) {
    if (parsed.modRm === 0xf9) return 'FDIVP ST(1),ST(0)';
    if (parsed.modRm === 0xf1) return 'FDIVRP ST(1),ST(0)';
    if (parsed.modRm === 0xc9) return 'FMULP ST(1),ST(0)';
  }
  return null;
}

export function decodeInstruction(buffer, virtualAddress) {
  const offset = virtualAddress - ELF_BASE;
  if (!Number.isInteger(offset) || offset < 0 || offset >= buffer.length) {
    throw new E159Error(`decode address out of range: ${hex(virtualAddress)}`);
  }
  const decoder = {
    offset,
    readUInt8() {
      if (this.offset >= buffer.length) throw new E159Error('decode overrun');
      return buffer.readUInt8(this.offset++);
    },
    readInt8() {
      if (this.offset >= buffer.length) throw new E159Error('decode overrun');
      return buffer.readInt8(this.offset++);
    },
    readUInt16() {
      if (this.offset + 2 > buffer.length) throw new E159Error('decode overrun');
      const value = buffer.readUInt16LE(this.offset);
      this.offset += 2;
      return value;
    },
    readUInt32() {
      if (this.offset + 4 > buffer.length) throw new E159Error('decode overrun');
      const value = buffer.readUInt32LE(this.offset);
      this.offset += 4;
      return value;
    },
    readInt32() {
      if (this.offset + 4 > buffer.length) throw new E159Error('decode overrun');
      const value = buffer.readInt32LE(this.offset);
      this.offset += 4;
      return value;
    },
  };
  const prefixes = [];
  while (PREFIX_BYTES.has(buffer[decoder.offset])) {
    prefixes.push(decoder.readUInt8());
  }
  const opcode = decoder.readUInt8();
  const operandSize = prefixes.includes(0x66) ? 2 : 4;
  const instruction = {
    va: virtualAddress,
    address: virtualAddress,
    prefixes,
    opcode,
    opcode2: null,
    kind: 'unknown',
    mnemonic: 'unknown',
    rawImmediate: null,
    immediate: null,
    relativeTarget: null,
    modRm: null,
    x87Operation: null,
  };
  const finish = (kind, mnemonic) => {
    instruction.kind = kind;
    instruction.mnemonic = mnemonic;
    instruction.size = decoder.offset - offset;
    instruction.bytes = buffer
      .subarray(offset, decoder.offset)
      .toString('hex');
    return instruction;
  };
  if (opcode >= 0x40 && opcode <= 0x4f) {
    return finish('arith', opcode < 0x48 ? 'inc' : 'dec');
  }
  if (opcode >= 0x50 && opcode <= 0x57) return finish('stack', 'push');
  if (opcode >= 0x58 && opcode <= 0x5f) return finish('stack', 'pop');
  if (opcode === 0x68) {
    instruction.rawImmediate = decoder.readUInt32();
    instruction.immediate = instruction.rawImmediate;
    return finish('stack', 'push');
  }
  if (opcode === 0x6a) {
    instruction.rawImmediate = decoder.readUInt8();
    instruction.immediate = (instruction.rawImmediate << 24) >> 24;
    return finish('stack', 'push');
  }
  if (SIMPLE_OPCODES.has(opcode)) {
    return finish('simple', opcode === 0x90 ? 'nop' : `op_${opcode.toString(16)}`);
  }
  if (opcode >= 0x70 && opcode <= 0x7f) {
    instruction.rawImmediate = decoder.readUInt8();
    instruction.relativeTarget =
      (virtualAddress + 2 + ((instruction.rawImmediate << 24) >> 24)) >>> 0;
    return finish('jcc', JCC_NAMES[opcode - 0x70]);
  }
  if (opcode >= 0xe0 && opcode <= 0xe3) {
    instruction.rawImmediate = decoder.readUInt8();
    instruction.relativeTarget =
      (virtualAddress + 2 + ((instruction.rawImmediate << 24) >> 24)) >>> 0;
    return finish('jcc', `loop_${opcode.toString(16)}`);
  }
  if (opcode === 0xeb) {
    instruction.rawImmediate = decoder.readUInt8();
    instruction.relativeTarget =
      (virtualAddress + 2 + ((instruction.rawImmediate << 24) >> 24)) >>> 0;
    return finish('jmp', 'jmp');
  }
  if (opcode === 0xe8 || opcode === 0xe9) {
    instruction.rawImmediate = decoder.readUInt32();
    instruction.immediate = instruction.rawImmediate;
    instruction.relativeTarget = (
      virtualAddress + (decoder.offset - offset) + instruction.immediate
    ) >>> 0;
    return finish(opcode === 0xe8 ? 'call' : 'jmp', opcode === 0xe8 ? 'call' : 'jmp');
  }
  if (opcode === 0x0f) {
    const opcode2 = decoder.readUInt8();
    instruction.opcode2 = opcode2;
    if (opcode2 >= 0x80 && opcode2 <= 0x8f) {
      instruction.rawImmediate = decoder.readUInt32();
      instruction.immediate = instruction.rawImmediate;
      instruction.relativeTarget =
        (virtualAddress + 6 + instruction.immediate) >>> 0;
      return finish('jcc', JCC_NAMES[opcode2 - 0x80]);
    }
    if ([0xaf, 0xb6, 0xb7, 0xbf].includes(opcode2)) {
      instruction.modRm = parseModRm(decoder, operandSize);
      return finish('0f-modrm', `0f_${opcode2.toString(16)}`);
    }
    if ([0x31, 0xa2].includes(opcode2)) {
      return finish('simple', `0f_${opcode2.toString(16)}`);
    }
    throw new E159Error(
      `unsupported 0f ${hex(opcode2, 2)} at ${hex(virtualAddress)}`,
    );
  }
  if (ACC_IMM8_OPCODES.has(opcode)) {
    instruction.rawImmediate = decoder.readUInt8();
    instruction.immediate = instruction.rawImmediate;
    return finish('immediate', 'acc-imm8');
  }
  if (ACC_IMM32_OPCODES.has(opcode)) {
    instruction.rawImmediate = decoder.readUInt32();
    instruction.immediate = instruction.rawImmediate;
    return finish('immediate', 'acc-imm32');
  }
  if (opcode >= 0xb0 && opcode <= 0xb7) {
    instruction.rawImmediate = decoder.readUInt8();
    instruction.immediate = instruction.rawImmediate;
    return finish('mov-imm', 'mov');
  }
  if (opcode >= 0xb8 && opcode <= 0xbf) {
    instruction.rawImmediate =
      operandSize === 2 ? decoder.readUInt16() : decoder.readUInt32();
    instruction.immediate = instruction.rawImmediate;
    return finish('mov-imm', 'mov');
  }
  if (opcode === 0xa0 || opcode === 0xa1 || opcode === 0xa2 || opcode === 0xa3) {
    instruction.rawImmediate = decoder.readUInt32();
    instruction.immediate = instruction.rawImmediate;
    return finish('memory', 'mov-moffs');
  }
  if (opcode === 0xc2 || opcode === 0xca) {
    instruction.rawImmediate = decoder.readUInt16();
    instruction.immediate = instruction.rawImmediate;
    return finish('ret', 'ret');
  }
  if (opcode === 0xc8) {
    instruction.rawImmediate = decoder.readUInt16();
    instruction.immediate = instruction.rawImmediate;
    decoder.readUInt8();
    return finish('enter', 'enter');
  }
  if (opcode >= 0xd8 && opcode <= 0xdf) {
    const parsed = parseModRm(
      decoder,
      opcode === 0xd8 || opcode === 0xd9 || opcode === 0xda || opcode === 0xdb
        ? 4
        : 8,
    );
    instruction.modRm = parsed;
    instruction.x87Operation = x87Operation(opcode, parsed);
    return finish('x87', instruction.x87Operation ?? `x87_${opcode.toString(16)}`);
  }
  if (MODRM_ARITH_OPCODES.has(opcode)) {
    const effectiveSize = [
      0x00, 0x02, 0x08, 0x0a, 0x10, 0x12, 0x18, 0x1a,
      0x20, 0x22, 0x28, 0x2a, 0x30, 0x32, 0x38, 0x3a,
      0x80, 0x82, 0x84, 0x86, 0x88, 0x8a, 0x8c, 0x8e,
      0xc0, 0xc6, 0xd0, 0xd2, 0xf6, 0xfe,
    ].includes(opcode)
      ? 1
      : operandSize;
    const parsed = parseModRm(decoder, effectiveSize);
    instruction.modRm = parsed;
    let mnemonic = 'modrm';
    if (opcode >= 0x80 && opcode <= 0x83) {
      mnemonic = GROUP1_NAMES[parsed.reg];
    } else if (opcode === 0x84 || opcode === 0x85) {
      mnemonic = 'test';
    } else if ([0x88, 0x89, 0x8a, 0x8b, 0x8c, 0x8e].includes(opcode)) {
      mnemonic = 'mov';
    } else if (opcode === 0x8d) {
      mnemonic = 'lea';
    } else if (opcode === 0x69 || opcode === 0x6b) {
      mnemonic = 'imul';
    } else if (opcode === 0xc0 || opcode === 0xc1
      || (opcode >= 0xd0 && opcode <= 0xd3)) {
      mnemonic = 'shift';
    } else if (opcode === 0xf6 || opcode === 0xf7) {
      mnemonic = parsed.reg <= 1 ? 'test' : 'div-group';
    } else if (opcode === 0xfe || opcode === 0xff) {
      mnemonic = parsed.reg < 2 ? 'incdec' : 'grp5';
    } else if (opcode === 0x8f) {
      mnemonic = 'pop';
    }
    let immediateWidth = 0;
    if (opcode === 0x69 || opcode === 0x81) immediateWidth = operandSize;
    if (opcode === 0xc7) immediateWidth = operandSize;
    if (opcode === 0xf7 && parsed.reg <= 1) immediateWidth = operandSize;
    if ([0x6b, 0x80, 0x82, 0x83, 0xc0, 0xc1, 0xc6].includes(opcode)) {
      immediateWidth = 1;
    }
    if (opcode === 0xf6 && parsed.reg <= 1) immediateWidth = 1;
    if (immediateWidth === 1) {
      instruction.rawImmediate = decoder.readUInt8();
      instruction.immediate =
        opcode === 0x83 || opcode === 0x6b || opcode === 0x6a
          ? (instruction.rawImmediate << 24) >> 24
          : instruction.rawImmediate;
    } else if (immediateWidth === 2) {
      instruction.rawImmediate = decoder.readUInt16();
      instruction.immediate = instruction.rawImmediate;
    } else if (immediateWidth === 4) {
      instruction.rawImmediate = decoder.readUInt32();
      instruction.immediate = instruction.rawImmediate;
    }
    return finish(opcode === 0x8d ? 'lea' : 'modrm', mnemonic);
  }
  throw new E159Error(
    `unsupported opcode ${hex(opcode, 2)} at ${hex(virtualAddress)}`,
  );
}

export function decodeFunction(image, symbol, endAddress = symbol.value + symbol.size) {
  const instructions = [];
  let address = symbol.value;
  while (address < endAddress) {
    const instruction = decodeInstruction(image.buffer, address);
    if (!instruction.size) {
      throw new E159Error(`zero-length decode at ${hex(address)}`);
    }
    instructions.push(instruction);
    address += instruction.size;
  }
  if (address !== endAddress) {
    throw new E159Error(
      `decode overrun ${symbol.name}: ${hex(address)} != ${hex(endAddress)}`,
    );
  }
  return instructions;
}

function requireUint(value, bits, label) {
  if (!Number.isInteger(value) || value < 0 || value >= 2 ** bits) {
    throw new E159Error(`${label} must be a ${bits}-bit unsigned integer`);
  }
  return value;
}

function encodeArray12(value, label) {
  if (Buffer.isBuffer(value)) {
    if (value.length !== 12) {
      throw new E159Error(`${label} buffer must be exactly 12 bytes`);
    }
    return Buffer.from(value);
  }
  if (!Array.isArray(value) || value.length !== 6) {
    throw new E159Error(`${label} must be 12 bytes or six 16-bit values`);
  }
  const output = Buffer.alloc(12);
  for (const [index, entry] of value.entries()) {
    if (!Number.isInteger(entry) || entry < -32768 || entry > 32767) {
      throw new E159Error(`${label}[${index}] must be a signed 16-bit integer`);
    }
    output.writeInt16LE(entry, index * 2);
  }
  return output;
}

function encodeArray16(value, label) {
  if (Buffer.isBuffer(value)) {
    if (value.length !== 16) {
      throw new E159Error(`${label} buffer must be exactly 16 bytes`);
    }
    return Buffer.from(value);
  }
  if (!Array.isArray(value) || value.length !== 16) {
    throw new E159Error(`${label} must be 16 bytes or sixteen byte values`);
  }
  const output = Buffer.alloc(16);
  for (const [index, entry] of value.entries()) {
    output[index] = requireUint(entry, 8, `${label}[${index}]`);
  }
  return output;
}

function writeWireHeader(record, { declaredLength, opcode, timecode }) {
  record.writeUInt16LE(0xb38c, 0);
  record.writeUInt16LE(declaredLength, 2);
  record.writeUInt16LE(opcode, 4);
  record.writeUInt16LE(u16(timecode), 6);
  return record;
}

export function wirePayload(record) {
  if (!Buffer.isBuffer(record) || record.length < 8) {
    throw new E159Error('wire record must be a Buffer of at least 8 bytes');
  }
  return record.subarray(8);
}

export function buildItemEnchantRateFrame({
  result = 0,
  rate = 0,
  baseCost = 0,
  timecode = 0,
  unknownPadByte,
} = {}) {
  if (!Number.isInteger(unknownPadByte)) {
    throw new E159Error('unknownPadByte must be supplied explicitly');
  }
  const record = Buffer.alloc(FRAME_SPECS.ItemEnchantRate.wireBytes);
  writeWireHeader(record, {
    declaredLength: FRAME_SPECS.ItemEnchantRate.declaredLength,
    opcode: FRAME_SPECS.ItemEnchantRate.opcode,
    timecode,
  });
  record.writeUInt8(requireUint(result, 8, 'result'), 8);
  record.writeUInt8(requireUint(unknownPadByte, 8, 'unknownPadByte'), 9);
  const wireRate = u16(rate);
  record.writeUInt16LE(wireRate, 10);
  record.writeUInt32LE(wireRate === 0 ? u32(baseCost) : 0, 12);
  return record;
}

export function buildPreviewItemEnchantFrame({
  artId,
  artValue,
  rate = 0,
  addId1 = 0,
  addId2 = 0,
  timecode = 0,
} = {}) {
  const record = Buffer.alloc(FRAME_SPECS.PreviewItemEnchant.wireBytes);
  writeWireHeader(record, {
    declaredLength: FRAME_SPECS.PreviewItemEnchant.declaredLength,
    opcode: FRAME_SPECS.PreviewItemEnchant.opcode,
    timecode,
  });
  encodeArray12(artId, 'artId').copy(record, 8);
  encodeArray12(artValue, 'artValue').copy(record, 20);
  record.writeUInt16LE(u16(rate), 32);
  record.writeUInt8(requireUint(addId1, 8, 'addId1'), 34);
  record.writeUInt8(requireUint(addId2, 8, 'addId2'), 35);
  return record;
}

export function buildPopUpWindowFrame({
  winId = 4,
  winType = 0,
  arg = Buffer.alloc(12),
  timecode = 0,
} = {}) {
  const record = Buffer.alloc(FRAME_SPECS.PopUpWindow.wireBytes);
  writeWireHeader(record, {
    declaredLength: FRAME_SPECS.PopUpWindow.declaredLength,
    opcode: FRAME_SPECS.PopUpWindow.opcode,
    timecode,
  });
  record.writeUInt16LE(u16(winId), 8);
  record.writeUInt16LE(u16(winType), 10);
  const argBuffer = Buffer.from(arg);
  if (argBuffer.length !== 12) {
    throw new E159Error('popup Arg must be exactly 12 bytes');
  }
  argBuffer.copy(record, 12);
  return record;
}

export function buildFixTradeFrame({
  spawnId,
  fixStatus,
  timecode = 0,
} = {}) {
  const record = Buffer.alloc(FRAME_SPECS.FixTrade.wireBytes);
  writeWireHeader(record, {
    declaredLength: FRAME_SPECS.FixTrade.declaredLength,
    opcode: FRAME_SPECS.FixTrade.opcode,
    timecode,
  });
  record.writeUInt16LE(u16(spawnId), 8);
  record.writeUInt16LE(u16(fixStatus), 10);
  return record;
}

export function buildTakeHeldFrame({
  spawnId,
  slotType,
  slotNo,
  flag,
  timecode = 0,
} = {}) {
  const record = Buffer.alloc(FRAME_SPECS.TakeHeld.wireBytes);
  writeWireHeader(record, {
    declaredLength: FRAME_SPECS.TakeHeld.declaredLength,
    opcode: FRAME_SPECS.TakeHeld.opcode,
    timecode,
  });
  const normalizedSlotType = requireUint(slotType, 8, 'slotType');
  const normalizedSlotNo = requireUint(slotNo, 8, 'slotNo');
  const wireSlotNo = normalizedSlotType === 6
    ? (normalizedSlotNo + 1) & 0xff
    : normalizedSlotNo;
  record.writeUInt16LE(u16(spawnId), 8);
  record.writeUInt8(normalizedSlotType, 10);
  record.writeUInt8(wireSlotNo, 11);
  record.writeUInt16LE(u16(flag), 12);
  return record;
}

export function buildAddTradeItemFrame({
  ownSessionId,
  partnerSessionId,
  slotIndex,
  itemInstance,
  itemBase,
  timecode = 0,
  unknownBytes = {},
} = {}) {
  if (!itemInstance || typeof itemInstance !== 'object') {
    throw new E159Error('itemInstance is required');
  }
  if (!itemBase || typeof itemBase !== 'object') {
    throw new E159Error('itemBase is required');
  }
  const record = Buffer.alloc(FRAME_SPECS.AddTradeItem2.wireBytes);
  writeWireHeader(record, {
    declaredLength: FRAME_SPECS.AddTradeItem2.declaredLength,
    opcode: FRAME_SPECS.AddTradeItem2.opcode,
    timecode,
  });
  record.writeUInt16LE(u16(ownSessionId), 8);
  record.writeUInt16LE(u16(partnerSessionId), 10);
  record.writeUInt32LE(u32(itemBase.id), 12);
  record.writeUInt32LE(u32(itemBase.iconId), 16);
  record.writeUInt8(requireUint(slotIndex, 8, 'slotIndex'), 20);
  const stackable = (u32(itemBase.byte0x2a ?? 0) & 0x08) !== 0;
  record.writeUInt16LE(
    stackable ? u16(itemInstance.count ?? 0) : 0,
    22,
  );
  record.writeUInt8(u16(itemInstance.byte0x17 ?? 0) & 0xff, 24);
  encodeArray16(itemInstance.artId ?? Buffer.alloc(16), 'itemInstance.artId')
    .copy(record, 26);
  encodeArray16(itemInstance.artValue ?? Buffer.alloc(16), 'itemInstance.artValue')
    .copy(record, 42);
  record.writeUInt16LE(u16(itemInstance.charge ?? 0), 58);
  record.writeUInt8(requireUint(itemInstance.dyeColor ?? 0, 8, 'dyeColor'), 60);
  const missingUnknownBytes = FRAME_SPECS.AddTradeItem2.unknownPayloadOffsets
    .filter((offset) => !Object.hasOwn(unknownBytes, offset));
  if (missingUnknownBytes.length > 0) {
    throw new E159Error(
      `unknownBytes missing required payload offsets: ${missingUnknownBytes.join(', ')}`,
    );
  }
  for (const offset of FRAME_SPECS.AddTradeItem2.unknownPayloadOffsets) {
    const value = unknownBytes[offset];
    record.writeUInt8(requireUint(value, 8, `unknownBytes[${offset}]`), offset);
  }
  return record;
}

export function evaluateItemsEnchantable({
  firstIndex,
  secondIndex,
  resolveInstance,
  resolveBase,
} = {}) {
  if (typeof resolveInstance !== 'function' || typeof resolveBase !== 'function') {
    throw new E159Error('resolveInstance and resolveBase callbacks are required');
  }
  const slotA = u16(firstIndex);
  const slotB = u16(secondIndex);
  if (slotA === 0 || slotB === 0) {
    return {
      result: -1,
      reason: 'missing-slot-index',
      out1: null,
      out2: null,
    };
  }
  const itemA = resolveInstance(slotA - 1);
  const itemB = resolveInstance(slotB - 1);
  if (!itemA || !itemB) {
    return {
      result: 0,
      reason: 'null-item-instance',
      out1: null,
      out2: null,
    };
  }
  const baseA = resolveBase(itemA);
  const baseB = resolveBase(itemB);
  if (!baseA || !baseB) {
    return {
      result: 0,
      reason: 'null-base-deref-risk',
      unsafe: true,
      out1: null,
      out2: null,
    };
  }
  const equipmentTypes = new Set([1, 4, 5]);
  const checkDirection = (equipmentItem, equipmentBase, materialItem, materialBase) => {
    if ((u32(equipmentBase.word0x44 ?? 0) & 0x2000) !== 0) {
      return { result: 0, reason: 'equipment-flag-0x2000' };
    }
    if (u8Type(materialBase) !== 10) {
      return { result: 0, reason: 'material-type-not-10' };
    }
    const equipmentCrafted = (u8TypeByte(equipmentBase, 0x2a) & 0x80) !== 0;
    const materialCrafted = (u8TypeByte(materialBase, 0x2a) & 0x80) !== 0;
    if (materialCrafted && !equipmentCrafted) {
      return { result: -2, reason: 'material-crafted-equipment-normal' };
    }
    if (u16(equipmentBase.word0xa4 ?? 0) < u16(materialBase.word0x28 ?? 0)) {
      return { result: 0, reason: 'enchant-level-insufficient' };
    }
    return {
      result: null,
      out1: equipmentItem,
      out2: materialItem,
    };
  };
  if (equipmentTypes.has(u8Type(baseA))) {
    const checked = checkDirection(itemA, baseA, itemB, baseB);
    return checked.result === null
      ? { ...checked, result: 1, reason: 'a-equipment-b-material' }
      : checked;
  }
  if (equipmentTypes.has(u8Type(baseB))) {
    const checked = checkDirection(itemB, baseB, itemA, baseA);
    return checked.result === null
      ? { ...checked, result: 2, reason: 'b-equipment-a-material' }
      : checked;
  }
  return {
    result: 0,
    reason: 'no-equipment-candidate',
    out1: null,
    out2: null,
  };
}

function u8Type(base) {
  return u16(base.byte0x26 ?? 0) & 0xff;
}

function u8TypeByte(base, offset) {
  if (Number(offset) === 0x2a) return u16(base.byte0x2a ?? 0) & 0xff;
  return 0;
}

export function normalizeEnchantCostIndex({ type, value } = {}) {
  const rawType = signed32(type);
  const normalizedType = rawType < 0 ? 0 : rawType > 16 ? 16 : rawType;
  const rawValue = signed32(value);
  const normalizedValue = rawValue <= 0 ? 1 : rawValue + 1;
  const normalizedLevel = normalizedValue > 256 ? 256 : normalizedValue;
  return {
    rawType,
    normalizedType,
    rawValue,
    normalizedValue,
    normalizedLevel,
    index: (normalizedLevel - 1) * 16 + normalizedType,
  };
}

export function lookupEnchantCostTableValue({
  type,
  value,
  costTableReader,
} = {}) {
  if (typeof costTableReader !== 'function') {
    throw new E159Error('costTableReader callback is required');
  }
  const normalized = normalizeEnchantCostIndex({ type, value });
  return {
    ...normalized,
    value: u32(costTableReader(normalized.index, normalized)),
  };
}

export function computeEnchantCostMultiplier(equipmentBase = {}) {
  const raw = u16(equipmentBase.word0x28 ?? 0);
  const exponent = Math.floor(raw / 10) + 1;
  const powValue = Math.pow(exponent, 1.5);
  let converted;
  let overflow = false;
  if (!Number.isFinite(powValue) || powValue >= 2 ** 63) {
    converted = 0x8000000000000000n;
    overflow = true;
  } else {
    converted = BigInt(Math.trunc(powValue));
  }
  const low32 = Number(converted & 0xffffffffn) >>> 0;
  return {
    rawLevelField: raw,
    exponent,
    powValue,
    convertedInt64: `0x${converted.toString(16).padStart(16, '0')}`,
    low32,
    multiplier: signed32(low32),
    overflow,
  };
}

function selectedArtifactValue(selection, valueSlots) {
  const wireSelection = requireUint(selection, 8, 'selection');
  if (wireSelection === 0) return { selection: 0, value: 0, read: false };
  if (wireSelection > 6) {
    throw new E159Error(
      `atlas selection ${wireSelection} exceeds six-slot stack window (OOB residual)`,
    );
  }
  if (!Array.isArray(valueSlots) || valueSlots.length !== 6) {
    throw new E159Error('artValue/valueSlots must contain exactly six entries');
  }
  return {
    selection: wireSelection,
    value: signed16(valueSlots[wireSelection - 1]),
    read: true,
  };
}

export function computeEnchantCost({
  equipmentBase,
  materialBase,
  valueSlots,
  selection1 = 0,
  selection2 = 0,
  crafted = false,
  costTableReader,
} = {}) {
  if (!equipmentBase || !materialBase) {
    throw new E159Error('equipmentBase and materialBase are required');
  }
  const first = selectedArtifactValue(selection1, valueSlots);
  const second = selectedArtifactValue(selection2, valueSlots);
  const type1 = signed32(u16(materialBase.word0x9c ?? 0) - 0xea61);
  const type2 = signed32(u16(materialBase.word0x9e ?? 0) - 0xea61);
  const firstLookup = first.read
    ? lookupEnchantCostTableValue({
        type: type1,
        value: first.value,
        costTableReader,
      })
    : { index: null, normalizedType: null, normalizedLevel: null, value: 0 };
  const secondLookup = second.read
    ? lookupEnchantCostTableValue({
        type: type2,
        value: second.value,
        costTableReader,
      })
    : { index: null, normalizedType: null, normalizedLevel: null, value: 0 };
  const costSum = u32(firstLookup.value + secondLookup.value);
  const multiplier = computeEnchantCostMultiplier(equipmentBase);
  const totalCost = u32(Math.imul(signed32(costSum), multiplier.multiplier));
  return {
    crafted,
    type1,
    type2,
    first,
    second,
    firstLookup,
    secondLookup,
    costSum,
    multiplier,
    totalCost,
  };
}

export function computeEnchantRate({ money, totalCost } = {}) {
  const moneyU32 = u32(money);
  const totalCostU32 = u32(totalCost);
  if (moneyU32 === 0) {
    return {
      money: 0,
      totalCost: totalCostU32,
      ratio: null,
      log2: null,
      floatLog2: null,
      scaled: null,
      truncated: null,
      rawRate: 0,
      rate: 0,
      special: 'money-zero',
    };
  }
  if (totalCostU32 === 0) {
    return {
      money: moneyU32,
      totalCost: 0,
      ratio: Number.POSITIVE_INFINITY,
      log2: Number.POSITIVE_INFINITY,
      floatLog2: Number.POSITIVE_INFINITY,
      scaled: Number.POSITIVE_INFINITY,
      truncated: null,
      rawRate: null,
      rate: 0,
      special: 'zero-total-cost-fpu-boundary',
    };
  }
  const ratio = moneyU32 / totalCostU32;
  const log2 = Math.log(ratio) / Math.log(2);
  const floatLog2 = Math.fround(log2);
  const scaled = floatLog2 * 10;
  const truncated = Math.trunc(scaled);
  const rawRate = truncated + 80;
  const rate = rawRate < 0 ? 0 : rawRate;
  return {
    money: moneyU32,
    totalCost: totalCostU32,
    ratio,
    log2,
    floatLog2,
    scaled,
    truncated,
    rawRate,
    rate,
    special: null,
  };
}

export function calcEnchantGemValue({
  gemId,
  itemType,
  tableKey = 0,
  value2Seed,
  crafted = false,
  getValue1Normal,
  getValue1Crafted,
  getValue2,
} = {}) {
  const normalizedGemId = signed32(gemId);
  if (normalizedGemId === -1) return -1;
  const getter = crafted ? getValue1Crafted : getValue1Normal;
  if (typeof getter !== 'function') {
    throw new E159Error('required value1 getter callback is missing');
  }
  const value1 = u32(getter(itemType, tableKey));
  let value2 = 100;
  if (crafted) {
    if (typeof getValue2 !== 'function') {
      throw new E159Error('crafted getValue2 callback is missing');
    }
    value2 = u32(getValue2(value2Seed, tableKey));
  }
  const product = Math.imul(Math.imul(signed32(normalizedGemId), signed32(value1)), signed32(value2));
  const divided = Math.trunc(product / 10000);
  const clamped = divided > 255 ? 255 : divided;
  return Object.is(clamped, -0) ? 0 : clamped;
}

export function modelNumber({
  first,
  second,
  randomValue = 0,
} = {}) {
  const a = signed32(first);
  const b = signed32(second);
  const lower = Math.min(a, b);
  const upper = Math.max(a, b);
  const span = signed32(upper - lower + 1);
  const randomSigned = signed32(randomValue);
  const scaled = (randomSigned * span) / 2_147_483_648;
  const truncated = Math.trunc(scaled);
  const result = truncated + lower;
  return {
    first: a,
    second: b,
    lower,
    upper,
    span,
    randomSigned,
    scaled,
    truncated,
    result: Object.is(result, -0) ? 0 : result,
  };
}

function buildEnchantResultFrame(result, { rate = 0, baseCost = 0, unknownPadByte = 0 } = {}) {
  return buildItemEnchantRateFrame({
    result,
    rate,
    baseCost,
    unknownPadByte,
  });
}

export function evaluateEnchantPreview({
  firstIndex,
  secondIndex,
  resolveInstance,
  resolveBase,
  previewRun,
  money = 0,
  mode = 0,
  costTableReader,
} = {}) {
  const eligibility = evaluateItemsEnchantable({
    firstIndex,
    secondIndex,
    resolveInstance,
    resolveBase,
  });
  if (eligibility.result <= 0) {
    if (eligibility.result === -1) {
      return {
        returnValue: 0,
        outcome: 'eligibility-minus-one',
        resultCode: null,
        eligibility,
        frames: [],
      };
    }
    if (eligibility.result === -2) {
      return {
        returnValue: 0,
        outcome: 'eligibility-minus-two',
        resultCode: 5,
        eligibility,
        frames: [buildEnchantResultFrame(5)],
      };
    }
    return {
      returnValue: 0,
      outcome: 'eligibility-zero',
      resultCode: 2,
      eligibility,
      frames: [buildEnchantResultFrame(2)],
    };
  }
  if (typeof previewRun !== 'function') {
    throw new E159Error('previewRun callback is required');
  }
  const artifactOut = eligibility.out1;
  const enchantOut = eligibility.out2;
  const preview = previewRun({
    equipmentInstance: artifactOut,
    materialInstance: enchantOut,
    equipmentBase: resolveBase(artifactOut),
    materialBase: resolveBase(enchantOut),
  });
  if (!preview || preview.returnValue === 0 || preview.ok === false) {
    return {
      returnValue: 0,
      outcome: 'preview-zero',
      resultCode: 3,
      eligibility,
      frames: [buildEnchantResultFrame(3)],
    };
  }
  const equipmentBase = preview.equipmentBase ?? resolveBase(artifactOut);
  const materialBase = preview.materialBase ?? resolveBase(enchantOut);
  if (!equipmentBase || !materialBase) {
    throw new E159Error('preview returned without resolvable bases');
  }
  const artValues = preview.artValues ?? preview.valueSlots;
  if (!Array.isArray(artValues) || artValues.length !== 6) {
    throw new E159Error('preview must return six artValues/valueSlots');
  }
  if (!Array.isArray(preview.artIds) || preview.artIds.length !== 6) {
    throw new E159Error('preview must return six artIds');
  }
  const crafted = (u8TypeByte(materialBase, 0x2a) & 0x80) !== 0;
  const selection1 = u16(preview.selection1 ?? 0) & 0xff;
  const selection2 = u16(preview.selection2 ?? 0) & 0xff;
  const cost = computeEnchantCost({
    equipmentBase,
    materialBase,
    valueSlots: artValues,
    selection1,
    selection2,
    crafted,
    costTableReader,
  });
  const rateInfo = computeEnchantRate({
    money,
    totalCost: cost.totalCost,
  });
  const frames = [];
  if (mode === 1) {
    frames.push(
      buildPreviewItemEnchantFrame({
        artId: preview.artIds,
        artValue: artValues,
        rate: rateInfo.rate,
        addId1: selection1,
        addId2: selection2,
      }),
    );
  }
  frames.push(
    buildEnchantResultFrame(4, {
      rate: rateInfo.rate,
      baseCost: cost.totalCost,
    }),
  );
  return {
    returnValue: 1,
    outcome: 'success',
    resultCode: 4,
    previewSent: mode === 1,
    eligibility,
    cost,
    rateInfo,
    frames,
  };
}

export function evaluateTakeHeldItemTSlot({
  slotType,
  slotIndex,
  contextReady = true,
  prep = {},
  trading = {},
  mode = {},
  tempSlotEmpty = true,
  target = {},
} = {}) {
  const normalizedSlotType = requireUint(slotType, 8, 'slotType');
  const normalizedSlotIndex = requireUint(slotIndex, 8, 'slotIndex');
  const actions = [];
  let flag = 0;
  const result = (fields = {}) => ({
    returned: false,
    flag,
    actions,
    previewCalled: false,
    addTradeItemCalled: false,
    ...fields,
  });
  if (!contextReady) {
    return result({ returned: true, reason: 'context-missing' });
  }
  const prepView = {
    present: prep.present ?? true,
    count: u16(prep.count ?? 0),
    baseType: u16(prep.baseType ?? 0),
    baseId: u16(prep.baseId ?? 0),
    stackable: Boolean(prep.stackable),
  };
  if (normalizedSlotType === 13) {
    if (!prepView.present) {
      return result({
        returned: true,
        unsafe: true,
        reason: 'prep-null-deref-risk',
      });
    }
    if (prepView.count > 1) {
      actions.push({
        kind: 'send_msg_no_arg',
        code: 0x130,
        arg: 0x10,
      });
      return result({ returned: true, reason: 'type13-count-greater-than-one' });
    }
    if (prepView.baseType !== 2) {
      actions.push({
        kind: 'send_msg_no_arg',
        code: 0x131,
        arg: 0x10,
      });
      return result({ returned: true, reason: 'type13-prep-base-not-2' });
    }
  }
  const trade = {
    isTrading: trading.isTrading ?? ((u8(trading.ownState ?? 0) !== 0)),
    partnerReady: trading.partnerReady ?? true,
    partnerContextReady: trading.partnerContextReady ?? true,
    ownContextReady: trading.ownContextReady ?? true,
    ownState: u8(trading.ownState ?? 0),
    partnerState: u8(trading.partnerState ?? 0),
  };
  if (normalizedSlotType === 9) {
    if (!trade.isTrading) {
      return result({ returned: true, reason: 'not-trading' });
    }
    if (!trade.partnerReady) {
      return result({
        returned: true,
        unsafe: true,
        reason: 'partner-session-null-deref-risk',
      });
    }
    if (trade.ownState === 3 || trade.partnerState === 3) {
      actions.push({
        kind: 'send_take_held',
        slotType: 0x34,
        slotNo: 0,
        flag: 0,
      });
      return result({
        returned: true,
        tradeTerminal: true,
        reason: 'trade-state-3-terminal',
      });
    }
    if (trade.ownState === 2 || trade.partnerState === 2) {
      actions.push({
        kind: 'write_trade_state',
        holder: 'own',
        value: 1,
      });
      actions.push({
        kind: 'send_fix_trade',
        initiator: 'own',
        fixStatus: 0,
        deliveries: [
          ...(trade.partnerContextReady ? ['partner'] : []),
          ...(trade.ownContextReady ? ['own'] : []),
        ],
        spawnIdSource: 'ownSession',
      });
      actions.push({
        kind: 'write_trade_state',
        holder: 'partner',
        value: 1,
      });
      actions.push({
        kind: 'send_fix_trade',
        initiator: 'partner',
        fixStatus: 0,
        deliveries: [
          ...(trade.ownContextReady ? ['own'] : []),
          ...(trade.partnerContextReady ? ['partner'] : []),
        ],
        spawnIdSource: 'partnerSession',
      });
      actions.push({
        kind: 'send_popup_window',
        recipient: 'partner',
        frame: {
          winId: 4,
          winType: 0,
          argZeroBytes: 12,
          wireBytes: 24,
        },
      });
    }
    flag = 1;
  }
  const modeGates = {
    8: { state: 2, substate: 5 },
    13: { state: 2, substate: 9 },
    14: { state: 2, substate: 13 },
  };
  const expectedMode = modeGates[normalizedSlotType];
  if (expectedMode) {
    if (
      u32(mode.state ?? 0) !== expectedMode.state
      || u32(mode.substate ?? 0) !== expectedMode.substate
    ) {
      return result({ returned: true, reason: 'mode-gate-mismatch' });
    }
  }
  if (tempSlotEmpty) {
    actions.push({
      kind: 'move_item_internal',
      from: { slotType: 6, slotNo: 8 },
      to: { slotType: 10, slotNo: normalizedSlotIndex },
    });
    actions.push({
      kind: 'send_take_held',
      slotType: normalizedSlotType,
      slotNo: normalizedSlotIndex,
      flag: -1,
    });
  } else {
    const targetView = {
      present: target.present ?? true,
      baseId: u16(target.baseId ?? 0),
      count: u16(target.count ?? 0),
    };
    if (!targetView.present) {
      return result({ returned: true, reason: 'null-target-instance' });
    }
    const sameBase = targetView.baseId === prepView.baseId;
    const sum = prepView.count + targetView.count;
    if (sameBase && prepView.stackable && sum <= 99) {
      actions.push({
        kind: 'stack_merge_from_held',
        totalCount: sum,
      });
      actions.push({
        kind: 'send_take_held',
        slotType: normalizedSlotType,
        slotNo: normalizedSlotIndex,
        flag: sum,
      });
    } else if (sameBase && prepView.stackable && sum > 99) {
      actions.push({
        kind: 'send_take_held',
        slotType: 0x4a,
        slotNo: 0,
        flag: 0,
      });
    } else {
      actions.push({
        kind: 'swap_item_internal',
        from: { slotType: 6, slotNo: 8 },
        to: { slotType: 10, slotNo: normalizedSlotIndex },
      });
      actions.push({
        kind: 'send_take_held',
        slotType: normalizedSlotType,
        slotNo: normalizedSlotIndex,
        flag: -2,
      });
    }
  }
  let previewCalled = false;
  let addTradeItemCalled = false;
  if (normalizedSlotType === 13) {
    previewCalled = true;
    actions.push({
      kind: 'process_enchant_preview_rate',
      holder: 'sessionHolder',
      mode: 1,
    });
  }
  if (flag !== 0) {
    addTradeItemCalled = true;
    actions.push({
      kind: 'send_add_trade_item',
      partnerSessionOffset: 0x28,
      slotIndex: normalizedSlotIndex,
    });
  }
  return result({
    returned: false,
    previewCalled,
    addTradeItemCalled,
    tempSlotEmpty,
  });
}

function u8(value) {
  return Number(value) & 0xff;
}

function captureError(callback) {
  try {
    callback();
    return null;
  } catch (error) {
    return {
      name: error?.name ?? null,
      message: error?.message ?? String(error),
    };
  }
}

export function buildModelEvidence() {
  const makeBase = (overrides = {}) => ({
    byte0x26: 10,
    byte0x2a: 0,
    word0x28: 10,
    word0x44: 0,
    word0xa4: 10,
    word0x9c: 0xea61,
    word0x9e: 0xea62,
    ...overrides,
  });
  const runEnchantable = (
    firstBase,
    secondBase,
    {
      firstIndex = 1,
      secondIndex = 2,
      firstPresent = true,
      secondPresent = true,
      basePresent = true,
    } = {},
  ) => {
    const firstItem = firstPresent ? { kind: 'first' } : null;
    const secondItem = secondPresent ? { kind: 'second' } : null;
    const items = [firstItem, secondItem];
    const baseByItem = new Map([
      [firstItem, firstBase],
      [secondItem, secondBase],
    ]);
    return evaluateItemsEnchantable({
      firstIndex,
      secondIndex,
      resolveInstance: (index) => items[index] ?? null,
      resolveBase: (item) => (basePresent ? baseByItem.get(item) ?? null : null),
    });
  };

  const equipmentA = makeBase({byte0x26: 1, word0xa4: 10});
  const materialB = makeBase({byte0x26: 10, word0x28: 10});
  const equipmentB = makeBase({byte0x26: 4, word0xa4: 10});
  const materialA = makeBase({byte0x26: 10, word0x28: 10});
  const itemsEnchantable = {
    missingFirst: runEnchantable(equipmentA, materialB, {firstIndex: 0}),
    missingSecond: runEnchantable(equipmentA, materialB, {secondIndex: 0}),
    nullInstance: runEnchantable(equipmentA, materialB, {secondPresent: false}),
    nullBase: runEnchantable(equipmentA, materialB, {basePresent: false}),
    noEquipment: runEnchantable(
      makeBase({byte0x26: 10}),
      makeBase({byte0x26: 10}),
    ),
    successA: runEnchantable(equipmentA, materialB),
    successB: runEnchantable(materialA, equipmentB),
    successType5: runEnchantable(
      makeBase({byte0x26: 5, word0xa4: 10}),
      materialB,
    ),
    equipmentFlag: runEnchantable(
      makeBase({byte0x26: 1, word0x44: 0x2000}),
      materialB,
    ),
    materialWrongType: runEnchantable(
      equipmentA,
      makeBase({byte0x26: 2}),
    ),
    craftedMismatch: runEnchantable(
      makeBase({byte0x26: 1, byte0x2a: 0}),
      makeBase({byte0x26: 10, byte0x2a: 0x80}),
    ),
    bothCrafted: runEnchantable(
      makeBase({byte0x26: 1, byte0x2a: 0x80}),
      makeBase({byte0x26: 10, byte0x2a: 0x80}),
    ),
    levelInsufficient: runEnchantable(
      makeBase({byte0x26: 1, word0xa4: 9}),
      makeBase({byte0x26: 10, word0x28: 10}),
    ),
  };

  const costIndex = {
    low: normalizeEnchantCostIndex({type: -5, value: -3}),
    middle: normalizeEnchantCostIndex({type: 16, value: 10}),
    high: normalizeEnchantCostIndex({type: 17, value: 300}),
    valueOverI16: normalizeEnchantCostIndex({type: 1, value: 32_768}),
  };
  let lookupSeen = null;
  const costLookup = lookupEnchantCostTableValue({
    type: 1,
    value: 10,
    costTableReader: (index, normalized) => {
      lookupSeen = {index, normalized};
      return 0x1234_5678;
    },
  });
  const costMultipliers = {
    level0: computeEnchantCostMultiplier({word0x28: 0}),
    level10: computeEnchantCostMultiplier({word0x28: 10}),
    level20: computeEnchantCostMultiplier({word0x28: 20}),
    level40: computeEnchantCostMultiplier({word0x28: 40}),
    level100: computeEnchantCostMultiplier({word0x28: 100}),
  };
  const costEquipment = makeBase({byte0x26: 1, word0x28: 20});
  const costMaterial = makeBase({
    byte0x26: 10,
    word0x9c: 0xea61,
    word0x9e: 0xea62,
  });
  const costTableForPreview = (index) => {
    if (index === 112) return 5_000;
    if (index === 145) return 5_000;
    return 0;
  };
  const costOne = computeEnchantCost({
    equipmentBase: costEquipment,
    materialBase: costMaterial,
    valueSlots: [7, 9, 11, 13, 15, 17],
    selection1: 1,
    selection2: 2,
    crafted: true,
    costTableReader: costTableForPreview,
  });
  const costZeroSelection = computeEnchantCost({
    equipmentBase: costEquipment,
    materialBase: costMaterial,
    valueSlots: [7, 9, 11, 13, 15, 17],
    selection1: 0,
    selection2: 0,
    costTableReader: () => {
      throw new E159Error('selection zero must not read cost table');
    },
  });
  const costWrap = computeEnchantCost({
    equipmentBase: makeBase({byte0x26: 1, word0x28: 100}),
    materialBase: costMaterial,
    valueSlots: [7, 9, 11, 13, 15, 17],
    selection1: 1,
    selection2: 0,
    costTableReader: (index) => (index === 112 ? 0x4000_0000 : 0),
  });

  const rates = {
    zeroMoney: computeEnchantRate({money: 0, totalCost: 100}),
    equal: computeEnchantRate({money: 100, totalCost: 100}),
    half: computeEnchantRate({money: 50, totalCost: 100}),
    quarter: computeEnchantRate({money: 25, totalCost: 100}),
    threeHalves: computeEnchantRate({money: 3, totalCost: 2}),
    quadruple: computeEnchantRate({money: 400, totalCost: 100}),
    clampedZero: computeEnchantRate({money: 1, totalCost: 1_000_000_000}),
    zeroCost: computeEnchantRate({money: 100, totalCost: 0}),
  };

  const gemCalls = [];
  const normalValue1 = (itemType, tableKey) => {
    gemCalls.push(['v1-normal', itemType, tableKey]);
    return 100;
  };
  const craftedValue1 = (itemType, tableKey) => {
    gemCalls.push(['v1-crafted', itemType, tableKey]);
    return 200;
  };
  const craftedValue2 = (value2Seed, tableKey) => {
    gemCalls.push(['v2-crafted', value2Seed, tableKey]);
    return 150;
  };
  const sentinelGetter = () => {
    throw new E159Error('sentinel must bypass table getter');
  };
  const gem = {
    sentinelMinusOne: calcEnchantGemValue({
      gemId: -1,
      itemType: 1,
      tableKey: 60_001,
      getValue1Normal: sentinelGetter,
    }),
    sentinelAllOnes: calcEnchantGemValue({
      gemId: 0xffff_ffff,
      itemType: 1,
      tableKey: 60_001,
      getValue1Normal: sentinelGetter,
    }),
    numeric255: calcEnchantGemValue({
      gemId: 255,
      itemType: 1,
      tableKey: 60_001,
      getValue1Normal: normalValue1,
    }),
    baseline: calcEnchantGemValue({
      gemId: 1,
      itemType: 1,
      tableKey: 60_001,
      getValue1Normal: () => {
        gemCalls.push(['v1-normal', 1, 60_001]);
        return 1000;
      },
    }),
    crafted: calcEnchantGemValue({
      gemId: 20,
      itemType: 4,
      tableKey: 60_002,
      value2Seed: 77,
      crafted: true,
      getValue1Crafted: craftedValue1,
      getValue2: craftedValue2,
    }),
    negativeUnclamped: calcEnchantGemValue({
      gemId: -2,
      itemType: 1,
      tableKey: 60_001,
      getValue1Normal: () => 10_000,
    }),
    clampedHigh: calcEnchantGemValue({
      gemId: 10,
      itemType: 1,
      tableKey: 60_001,
      getValue1Normal: () => 10_000,
    }),
    imulWrap: calcEnchantGemValue({
      gemId: 65_536,
      itemType: 1,
      tableKey: 60_001,
      getValue1Normal: () => 65_536,
    }),
    missingNormalGetter: captureError(() => {
      calcEnchantGemValue({gemId: 1});
    }),
    missingCraftedValue2: captureError(() => {
      calcEnchantGemValue({
        gemId: 1,
        crafted: true,
        getValue1Crafted: () => 100,
      });
    }),
    calls: gemCalls,
  };

  const number = {
    minimum: modelNumber({first: 0, second: 9, randomValue: 0}),
    maximum: modelNumber({
      first: 0,
      second: 9,
      randomValue: 2_147_483_647,
    }),
    swapped: modelNumber({
      first: 9,
      second: 0,
      randomValue: 2_147_483_647,
    }),
    midpointTrunc: modelNumber({
      first: 5,
      second: 9,
      randomValue: 1_073_741_824,
    }),
    negativeRandom: modelNumber({
      first: 5,
      second: 9,
      randomValue: -1,
    }),
    negativeBounds: modelNumber({
      first: -5,
      second: 5,
      randomValue: 2_147_483_647,
    }),
  };

  const previewBase = ({equipment = {}, material = {}} = {}) => {
    const equipmentItem = {kind: 'equipment'};
    const materialItem = {kind: 'material'};
    const items = [equipmentItem, materialItem];
    const bases = new Map([
      [
        equipmentItem,
        makeBase({
          byte0x26: 1,
          word0x28: 0,
          word0x44: 0,
          word0xa4: 10,
          ...equipment,
        }),
      ],
      [
        materialItem,
        makeBase({
          byte0x26: 10,
          word0x28: 10,
          byte0x2a: 0,
          word0x9c: 0xea61,
          word0x9e: 0xea62,
          ...material,
        }),
      ],
    ]);
    return {
      resolveInstance: (index) => items[index] ?? null,
      resolveBase: (item) => bases.get(item) ?? null,
    };
  };
  const previewSuccess = {
    returnValue: 1,
    artIds: [-1, 2, 3, 4, 5, 6],
    artValues: [7, 9, 11, 13, 15, -17],
    selection1: 1,
    selection2: 2,
  };
  const previewInputs = previewBase();
  const previewEligibilityZero = previewBase({equipment: {word0x44: 0x2000}});
  const previewEligibilityMinusTwo = previewBase({material: {byte0x2a: 0x80}});
  const preview = {
    eligibilityMinusOne: evaluateEnchantPreview({
      firstIndex: 0,
      secondIndex: 2,
      ...previewInputs,
      previewRun: () => previewSuccess,
      mode: 1,
    }),
    eligibilityZero: evaluateEnchantPreview({
      firstIndex: 1,
      secondIndex: 2,
      ...previewEligibilityZero,
      previewRun: () => previewSuccess,
      mode: 1,
    }),
    eligibilityMinusTwo: evaluateEnchantPreview({
      firstIndex: 1,
      secondIndex: 2,
      ...previewEligibilityMinusTwo,
      previewRun: () => previewSuccess,
      mode: 1,
    }),
    previewZero: evaluateEnchantPreview({
      firstIndex: 1,
      secondIndex: 2,
      ...previewInputs,
      previewRun: () => ({ok: false, returnValue: 0}),
      mode: 1,
    }),
    successModeZero: evaluateEnchantPreview({
      firstIndex: 1,
      secondIndex: 2,
      ...previewInputs,
      previewRun: () => previewSuccess,
      money: 10_000,
      mode: 0,
      costTableReader: costTableForPreview,
    }),
    successModeOne: evaluateEnchantPreview({
      firstIndex: 1,
      secondIndex: 2,
      ...previewInputs,
      previewRun: () => previewSuccess,
      money: 10_000,
      mode: 1,
      costTableReader: costTableForPreview,
    }),
    modeOther: evaluateEnchantPreview({
      firstIndex: 1,
      secondIndex: 2,
      ...previewInputs,
      previewRun: () => previewSuccess,
      money: 10_000,
      mode: 2,
      costTableReader: costTableForPreview,
    }),
    zeroRateCarriesCost: evaluateEnchantPreview({
      firstIndex: 1,
      secondIndex: 2,
      ...previewInputs,
      previewRun: () => ({
        returnValue: 1,
        artIds: [1, 2, 3, 4, 5, 6],
        artValues: [7, 9, 11, 13, 15, -17],
        selection1: 1,
        selection2: 0,
      }),
      money: 1,
      mode: 0,
      costTableReader: (index) => (index === 112 ? 100_000 : 0),
    }),
  };

  const takeHeld = {
    contextMissing: evaluateTakeHeldItemTSlot({
      contextReady: false,
      slotType: 1,
      slotIndex: 0,
    }),
    type13NullPrep: evaluateTakeHeldItemTSlot({
      slotType: 13,
      slotIndex: 2,
      prep: {present: false},
      mode: {state: 2, substate: 9},
    }),
    type13Count: evaluateTakeHeldItemTSlot({
      slotType: 13,
      slotIndex: 2,
      prep: {baseType: 2, count: 2},
      mode: {state: 2, substate: 9},
    }),
    type13BadBase: evaluateTakeHeldItemTSlot({
      slotType: 13,
      slotIndex: 2,
      prep: {baseType: 1, count: 1},
      mode: {state: 2, substate: 9},
    }),
    type13Valid: evaluateTakeHeldItemTSlot({
      slotType: 13,
      slotIndex: 2,
      prep: {baseType: 2, count: 1},
      mode: {state: 2, substate: 9},
      tempSlotEmpty: true,
    }),
    type8ModeMismatch: evaluateTakeHeldItemTSlot({
      slotType: 8,
      slotIndex: 1,
      mode: {state: 2, substate: 4},
    }),
    type14Valid: evaluateTakeHeldItemTSlot({
      slotType: 14,
      slotIndex: 3,
      mode: {state: 2, substate: 13},
      tempSlotEmpty: true,
    }),
    type9NotTrading: evaluateTakeHeldItemTSlot({
      slotType: 9,
      slotIndex: 4,
      trading: {isTrading: false},
    }),
    type9NoPartner: evaluateTakeHeldItemTSlot({
      slotType: 9,
      slotIndex: 4,
      trading: {
        isTrading: true,
        ownState: 1,
        partnerState: 1,
        partnerReady: false,
      },
    }),
    type9State3: evaluateTakeHeldItemTSlot({
      slotType: 9,
      slotIndex: 4,
      trading: {isTrading: true, ownState: 3, partnerState: 1},
    }),
    type9PartnerState3: evaluateTakeHeldItemTSlot({
      slotType: 9,
      slotIndex: 4,
      trading: {isTrading: true, ownState: 1, partnerState: 3},
    }),
    type9State2: evaluateTakeHeldItemTSlot({
      slotType: 9,
      slotIndex: 4,
      trading: {isTrading: true, ownState: 2, partnerState: 1},
      tempSlotEmpty: true,
    }),
    type9State2Symmetric: evaluateTakeHeldItemTSlot({
      slotType: 9,
      slotIndex: 4,
      trading: {isTrading: true, ownState: 1, partnerState: 2},
      tempSlotEmpty: true,
    }),
    type9State1: evaluateTakeHeldItemTSlot({
      slotType: 9,
      slotIndex: 4,
      trading: {isTrading: true, ownState: 1, partnerState: 1},
      tempSlotEmpty: true,
    }),
    type9State2PartialContext: evaluateTakeHeldItemTSlot({
      slotType: 9,
      slotIndex: 4,
      trading: {
        isTrading: true,
        ownState: 2,
        partnerState: 1,
        ownContextReady: true,
        partnerContextReady: false,
      },
      tempSlotEmpty: true,
    }),
    merge: evaluateTakeHeldItemTSlot({
      slotType: 1,
      slotIndex: 4,
      tempSlotEmpty: false,
      prep: {baseType: 2, count: 5, baseId: 100, stackable: true},
      target: {present: true, baseId: 100, count: 7},
    }),
    merge99: evaluateTakeHeldItemTSlot({
      slotType: 1,
      slotIndex: 4,
      tempSlotEmpty: false,
      prep: {baseType: 2, count: 50, baseId: 100, stackable: true},
      target: {present: true, baseId: 100, count: 49},
    }),
    overflow: evaluateTakeHeldItemTSlot({
      slotType: 1,
      slotIndex: 4,
      tempSlotEmpty: false,
      prep: {baseType: 2, count: 50, baseId: 100, stackable: true},
      target: {present: true, baseId: 100, count: 50},
    }),
    swapNonStackable: evaluateTakeHeldItemTSlot({
      slotType: 1,
      slotIndex: 4,
      tempSlotEmpty: false,
      prep: {baseType: 2, count: 5, baseId: 100, stackable: false},
      target: {present: true, baseId: 100, count: 7},
    }),
    swapDifferentBase: evaluateTakeHeldItemTSlot({
      slotType: 1,
      slotIndex: 4,
      tempSlotEmpty: false,
      prep: {baseType: 2, count: 5, baseId: 100, stackable: true},
      target: {present: true, baseId: 101, count: 7},
    }),
    targetMissing: evaluateTakeHeldItemTSlot({
      slotType: 1,
      slotIndex: 4,
      tempSlotEmpty: false,
      prep: {baseType: 2, count: 5, baseId: 100, stackable: true},
      target: {present: false},
    }),
    type9Merge: evaluateTakeHeldItemTSlot({
      slotType: 9,
      slotIndex: 4,
      trading: {isTrading: true, ownState: 1, partnerState: 1},
      tempSlotEmpty: false,
      prep: {baseType: 2, count: 5, baseId: 100, stackable: true},
      target: {present: true, baseId: 100, count: 7},
    }),
  };

  return {
    itemsEnchantable,
    costIndex,
    costLookup: {...costLookup, lookupSeen},
    costMultipliers,
    cost: {one: costOne, zeroSelection: costZeroSelection, wrap: costWrap},
    rates,
    gem,
    number,
    preview,
    takeHeld,
  };
}

export function evaluateModelEvidence(models) {
  const checks = [
    ['items.missingFirst', models.itemsEnchantable.missingFirst.result === -1, models.itemsEnchantable.missingFirst],
    ['items.missingSecond', models.itemsEnchantable.missingSecond.result === -1, models.itemsEnchantable.missingSecond],
    ['items.nullInstance', models.itemsEnchantable.nullInstance.result === 0 && models.itemsEnchantable.nullInstance.reason === 'null-item-instance', models.itemsEnchantable.nullInstance],
    ['items.nullBase', models.itemsEnchantable.nullBase.result === 0 && models.itemsEnchantable.nullBase.unsafe === true, models.itemsEnchantable.nullBase],
    ['items.noEquipment', models.itemsEnchantable.noEquipment.result === 0 && models.itemsEnchantable.noEquipment.reason === 'no-equipment-candidate', models.itemsEnchantable.noEquipment],
    ['items.successA', models.itemsEnchantable.successA.result === 1 && models.itemsEnchantable.successA.out1.kind === 'first' && models.itemsEnchantable.successA.out2.kind === 'second', models.itemsEnchantable.successA],
    ['items.successB', models.itemsEnchantable.successB.result === 2 && models.itemsEnchantable.successB.out1.kind === 'second' && models.itemsEnchantable.successB.out2.kind === 'first', models.itemsEnchantable.successB],
    ['items.successType5', models.itemsEnchantable.successType5.result === 1, models.itemsEnchantable.successType5],
    ['items.equipmentFlag', models.itemsEnchantable.equipmentFlag.result === 0 && models.itemsEnchantable.equipmentFlag.reason === 'equipment-flag-0x2000', models.itemsEnchantable.equipmentFlag],
    ['items.materialWrongType', models.itemsEnchantable.materialWrongType.result === 0 && models.itemsEnchantable.materialWrongType.reason === 'material-type-not-10', models.itemsEnchantable.materialWrongType],
    ['items.craftedMismatch', models.itemsEnchantable.craftedMismatch.result === -2 && models.itemsEnchantable.craftedMismatch.reason === 'material-crafted-equipment-normal', models.itemsEnchantable.craftedMismatch],
    ['items.bothCrafted', models.itemsEnchantable.bothCrafted.result === 1, models.itemsEnchantable.bothCrafted],
    ['items.levelInsufficient', models.itemsEnchantable.levelInsufficient.result === 0 && models.itemsEnchantable.levelInsufficient.reason === 'enchant-level-insufficient', models.itemsEnchantable.levelInsufficient],
    ['cost.indexLow', models.costIndex.low.normalizedType === 0 && models.costIndex.low.normalizedLevel === 1 && models.costIndex.low.index === 0, models.costIndex.low],
    ['cost.indexMiddle', models.costIndex.middle.normalizedType === 16 && models.costIndex.middle.normalizedLevel === 11 && models.costIndex.middle.index === 176, models.costIndex.middle],
    ['cost.indexHigh', models.costIndex.high.normalizedType === 16 && models.costIndex.high.normalizedLevel === 256 && models.costIndex.high.index === 4096, models.costIndex.high],
    ['cost.indexI32', models.costIndex.valueOverI16.rawValue === 32_768 && models.costIndex.valueOverI16.normalizedLevel === 256, models.costIndex.valueOverI16],
    ['cost.lookupFloor', models.costLookup.index === 161 && models.costLookup.lookupSeen.index === 161 && models.costLookup.value === 0x1234_5678, models.costLookup],
    ['cost.multiplierLevel0', models.costMultipliers.level0.exponent === 1 && models.costMultipliers.level0.multiplier === 1, models.costMultipliers.level0],
    ['cost.multiplierLevel10', models.costMultipliers.level10.exponent === 2 && models.costMultipliers.level10.multiplier === 2, models.costMultipliers.level10],
    ['cost.multiplierLevel20', models.costMultipliers.level20.exponent === 3 && models.costMultipliers.level20.multiplier === 5, models.costMultipliers.level20],
    ['cost.multiplierLevel40', models.costMultipliers.level40.exponent === 5 && models.costMultipliers.level40.multiplier === 11, models.costMultipliers.level40],
    ['cost.multiplierPowOrder', models.costMultipliers.level20.powValue === Math.pow(3, 1.5), models.costMultipliers.level20],
    ['cost.one', models.cost.one.firstLookup.index === 112 && models.cost.one.secondLookup.index === 145 && models.cost.one.costSum === 10_000 && models.cost.one.totalCost === 50_000 && models.cost.one.crafted === true, models.cost.one],
    ['cost.zeroSelection', models.cost.zeroSelection.costSum === 0 && models.cost.zeroSelection.totalCost === 0, models.cost.zeroSelection],
    ['cost.imulWrap', models.cost.wrap.costSum === 0x4000_0000 && models.cost.wrap.totalCost === 0, models.cost.wrap],
    ['rate.zeroMoney', models.rates.zeroMoney.rate === 0 && models.rates.zeroMoney.special === 'money-zero', models.rates.zeroMoney],
    ['rate.equal', models.rates.equal.rate === 80 && models.rates.equal.truncated === 0, models.rates.equal],
    ['rate.half', models.rates.half.rate === 70 && models.rates.half.truncated === -10, models.rates.half],
    ['rate.quarter', models.rates.quarter.rate === 60 && models.rates.quarter.truncated === -20, models.rates.quarter],
    ['rate.threeHalves', models.rates.threeHalves.rate === 85 && models.rates.threeHalves.truncated === 5, models.rates.threeHalves],
    ['rate.quadruple', models.rates.quadruple.rate === 100, models.rates.quadruple],
    ['rate.clampedZero', models.rates.clampedZero.rawRate < 0 && models.rates.clampedZero.rate === 0, models.rates.clampedZero],
    ['rate.zeroCost', models.rates.zeroCost.special === 'zero-total-cost-fpu-boundary' && models.rates.zeroCost.rate === 0, models.rates.zeroCost],
    ['gem.sentinelMinusOne', models.gem.sentinelMinusOne === -1, models.gem.sentinelMinusOne],
    ['gem.sentinelAllOnes', models.gem.sentinelAllOnes === -1, models.gem.sentinelAllOnes],
    ['gem.numeric255', models.gem.numeric255 === 255, models.gem.numeric255],
    ['gem.baselineDiv10000', models.gem.baseline === 10, models.gem.baseline],
    ['gem.crafted', models.gem.crafted === 60 && isDeepStrictEqual(models.gem.calls.slice(-2), [['v1-crafted', 4, 60_002], ['v2-crafted', 77, 60_002]]), {value: models.gem.crafted, calls: models.gem.calls.slice(-2)}],
    ['gem.negativeUnclamped', models.gem.negativeUnclamped === -200, models.gem.negativeUnclamped],
    ['gem.clampedHigh', models.gem.clampedHigh === 255, models.gem.clampedHigh],
    ['gem.imulWrap', models.gem.imulWrap === 0, models.gem.imulWrap],
    ['gem.missingNormalGetter', models.gem.missingNormalGetter?.name === 'E159Error', models.gem.missingNormalGetter],
    ['gem.missingCraftedValue2', models.gem.missingCraftedValue2?.name === 'E159Error', models.gem.missingCraftedValue2],
    ['number.minimum', models.number.minimum.result === 0, models.number.minimum],
    ['number.maximum', models.number.maximum.result === 9, models.number.maximum],
    ['number.swapped', models.number.swapped.result === 9 && models.number.swapped.lower === 0, models.number.swapped],
    ['number.midpointTrunc', models.number.midpointTrunc.result === 7 && models.number.midpointTrunc.truncated === 2, models.number.midpointTrunc],
    ['number.negativeRandom', models.number.negativeRandom.result === 5, models.number.negativeRandom],
    ['number.negativeBounds', models.number.negativeBounds.result === 5, models.number.negativeBounds],
    ['preview.minusOne', models.preview.eligibilityMinusOne.returnValue === 0 && models.preview.eligibilityMinusOne.frames.length === 0 && models.preview.eligibilityMinusOne.resultCode === null, models.preview.eligibilityMinusOne],
    ['preview.result2', models.preview.eligibilityZero.resultCode === 2 && models.preview.eligibilityZero.frames.length === 1 && models.preview.eligibilityZero.frames[0].readUInt8(8) === 2, models.preview.eligibilityZero],
    ['preview.result5', models.preview.eligibilityMinusTwo.resultCode === 5 && models.preview.eligibilityMinusTwo.frames[0].readUInt8(8) === 5, models.preview.eligibilityMinusTwo],
    ['preview.result3', models.preview.previewZero.resultCode === 3 && models.preview.previewZero.frames[0].readUInt8(8) === 3, models.preview.previewZero],
    ['preview.mode0', models.preview.successModeZero.returnValue === 1 && models.preview.successModeZero.frames.length === 1 && models.preview.successModeZero.previewSent === false && models.preview.successModeZero.resultCode === 4, models.preview.successModeZero],
    ['preview.mode1Order', models.preview.successModeOne.frames.length === 2 && models.preview.successModeOne.frames[0].readUInt16LE(4) === 0x0106 && models.preview.successModeOne.frames[1].readUInt16LE(4) === 0x0107 && models.preview.successModeOne.frames[0].readUInt16LE(32) === 80 && models.preview.successModeOne.frames[0].readUInt8(34) === 1 && models.preview.successModeOne.frames[0].readUInt8(35) === 2, models.preview.successModeOne],
    ['preview.modeOther', models.preview.modeOther.frames.length === 1 && models.preview.modeOther.previewSent === false, models.preview.modeOther],
    ['preview.nonzeroRateClearsCost', models.preview.successModeOne.cost.totalCost === 10_000 && models.preview.successModeOne.rateInfo.rate === 80 && models.preview.successModeOne.frames[1].readUInt32LE(12) === 0, models.preview.successModeOne],
    ['preview.zeroRateCarriesCost', models.preview.zeroRateCarriesCost.rateInfo.rate === 0 && models.preview.zeroRateCarriesCost.frames[0].readUInt16LE(10) === 0 && models.preview.zeroRateCarriesCost.frames[0].readUInt32LE(12) === 100_000, models.preview.zeroRateCarriesCost],
    ['takeHeld.contextMissing', models.takeHeld.contextMissing.returned === true && models.takeHeld.contextMissing.reason === 'context-missing', models.takeHeld.contextMissing],
    ['takeHeld.type13NullPrep', models.takeHeld.type13NullPrep.unsafe === true && models.takeHeld.type13NullPrep.reason === 'prep-null-deref-risk', models.takeHeld.type13NullPrep],
    ['takeHeld.type13Count', models.takeHeld.type13Count.actions[0]?.code === 0x130 && models.takeHeld.type13Count.actions[0]?.arg === 0x10, models.takeHeld.type13Count],
    ['takeHeld.type13BadBase', models.takeHeld.type13BadBase.actions[0]?.code === 0x131 && models.takeHeld.type13BadBase.actions[0]?.arg === 0x10, models.takeHeld.type13BadBase],
    ['takeHeld.type13Valid', models.takeHeld.type13Valid.previewCalled === true && models.takeHeld.type13Valid.addTradeItemCalled === false && models.takeHeld.type13Valid.flag === 0 && models.takeHeld.type13Valid.actions.some((entry) => entry.kind === 'send_take_held' && entry.flag === -1), models.takeHeld.type13Valid],
    ['takeHeld.type8Gate', models.takeHeld.type8ModeMismatch.returned === true && models.takeHeld.type8ModeMismatch.reason === 'mode-gate-mismatch' && models.takeHeld.type8ModeMismatch.actions.length === 0, models.takeHeld.type8ModeMismatch],
    ['takeHeld.type14Gate', models.takeHeld.type14Valid.returned === false && models.takeHeld.type14Valid.actions[0]?.kind === 'move_item_internal', models.takeHeld.type14Valid],
    ['takeHeld.type9NotTrading', models.takeHeld.type9NotTrading.returned === true && models.takeHeld.type9NotTrading.reason === 'not-trading', models.takeHeld.type9NotTrading],
    ['takeHeld.type9NoPartner', models.takeHeld.type9NoPartner.unsafe === true && models.takeHeld.type9NoPartner.reason === 'partner-session-null-deref-risk', models.takeHeld.type9NoPartner],
    ['takeHeld.type9State3', models.takeHeld.type9State3.tradeTerminal === true && models.takeHeld.type9State3.actions[0]?.slotType === 0x34, models.takeHeld.type9State3],
    ['takeHeld.type9PartnerState3', models.takeHeld.type9PartnerState3.tradeTerminal === true, models.takeHeld.type9PartnerState3],
    ['takeHeld.type9State2', models.takeHeld.type9State2.flag === 1 && models.takeHeld.type9State2.addTradeItemCalled === true && models.takeHeld.type9State2.previewCalled === false && isDeepStrictEqual(models.takeHeld.type9State2.actions.map((entry) => entry.kind), ['write_trade_state', 'send_fix_trade', 'write_trade_state', 'send_fix_trade', 'send_popup_window', 'move_item_internal', 'send_take_held', 'send_add_trade_item']), models.takeHeld.type9State2],
    ['takeHeld.type9State2Fanout', models.takeHeld.type9State2.actions.find((entry) => entry.kind === 'send_fix_trade')?.deliveries.length === 2 && models.takeHeld.type9State2.actions.at(-2)?.flag === -1 && models.takeHeld.type9State2.actions.find((entry) => entry.kind === 'send_popup_window')?.frame.winId === 4, models.takeHeld.type9State2],
    ['takeHeld.type9State2Symmetric', models.takeHeld.type9State2Symmetric.flag === 1 && models.takeHeld.type9State2Symmetric.addTradeItemCalled === true, models.takeHeld.type9State2Symmetric],
    ['takeHeld.type9State1StillFlag', models.takeHeld.type9State1.flag === 1 && models.takeHeld.type9State1.addTradeItemCalled === true && !models.takeHeld.type9State1.actions.some((entry) => entry.kind === 'send_fix_trade'), models.takeHeld.type9State1],
    ['takeHeld.partialContextFanout', models.takeHeld.type9State2PartialContext.actions.filter((entry) => entry.kind === 'send_fix_trade').every((entry) => isDeepStrictEqual(entry.deliveries, ['own'])), models.takeHeld.type9State2PartialContext],
    ['takeHeld.merge', models.takeHeld.merge.actions[0]?.kind === 'stack_merge_from_held' && models.takeHeld.merge.actions[0]?.totalCount === 12 && models.takeHeld.merge.actions[1]?.flag === 12, models.takeHeld.merge],
    ['takeHeld.merge99', models.takeHeld.merge99.actions[0]?.kind === 'stack_merge_from_held' && models.takeHeld.merge99.actions[0]?.totalCount === 99, models.takeHeld.merge99],
    ['takeHeld.overflow100', models.takeHeld.overflow.actions.length === 1 && models.takeHeld.overflow.actions[0]?.slotType === 0x4a && models.takeHeld.overflow.actions[0]?.flag === 0, models.takeHeld.overflow],
    ['takeHeld.swapNonStackable', models.takeHeld.swapNonStackable.actions[0]?.kind === 'swap_item_internal' && models.takeHeld.swapNonStackable.actions[1]?.flag === -2, models.takeHeld.swapNonStackable],
    ['takeHeld.swapDifferentBase', models.takeHeld.swapDifferentBase.actions[0]?.kind === 'swap_item_internal', models.takeHeld.swapDifferentBase],
    ['takeHeld.targetMissing', models.takeHeld.targetMissing.returned === true && models.takeHeld.targetMissing.reason === 'null-target-instance', models.takeHeld.targetMissing],
    ['takeHeld.type9MergeTail', models.takeHeld.type9Merge.actions.some((entry) => entry.kind === 'stack_merge_from_held') && models.takeHeld.type9Merge.addTradeItemCalled === true && models.takeHeld.type9Merge.actions.at(-1)?.kind === 'send_add_trade_item', models.takeHeld.type9Merge],
  ];
  return checks.map(([id, pass, observed]) => ({
    id,
    pass: Boolean(pass),
    observed,
  }));
}

function createAssertionCollector() {
  const assertions = [];
  const ids = new Set();
  return {
    add(area, id, statement, pass, observed) {
      if (ids.has(id)) throw new E159Error(`duplicate assertion id: ${id}`);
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

function resolveInputPath(spec, {serverRoot, inputPaths = {}} = {}) {
  if (Object.hasOwn(inputPaths, spec.id)) {
    return path.resolve(inputPaths[spec.id]);
  }
  if (spec.id === 'zoned' && serverRoot) {
    return path.join(path.resolve(serverRoot), 'zoned', 'zoned');
  }
  return spec.defaultAbsolutePath
    ?? path.resolve(REPO_ROOT, ...spec.logicalPath.split('/'));
}

function readFrozenInput(spec, options) {
  const absolutePath = resolveInputPath(spec, options);
  if (!fs.existsSync(absolutePath)) {
    return {
      exists: false,
      regular: false,
      absolutePath,
      buffer: null,
    };
  }
  const stat = fs.lstatSync(absolutePath);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    return {
      exists: true,
      regular: false,
      absolutePath,
      buffer: null,
    };
  }
  return {
    exists: true,
    regular: true,
    absolutePath,
    buffer: fs.readFileSync(absolutePath),
  };
}

function parseJsonBuffer(buffer, label) {
  if (!buffer) throw new E159Error(`${label} buffer missing`);
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw new E159Error(
      `${label} JSON parse failed: ${error?.message ?? String(error)}`,
    );
  }
}

function decodeAt(buffer, virtualAddress) {
  try {
    return {
      instruction: decodeInstruction(buffer, virtualAddress),
      error: null,
    };
  } catch (error) {
    return {
      instruction: null,
      error: error?.message ?? String(error),
    };
  }
}

function readConstantFromPin(image, pin) {
  const bytes = image.readVirtual(pin.address, pin.bytes.length / 2, pin.id);
  const actualBytes = bytes.toString('hex');
  const value = pin.kind === 'double-le'
    ? bytes.readDoubleLE(0)
    : bytes.readFloatLE(0);
  return {
    address: hex(pin.address),
    kind: pin.kind,
    expectedBytes: pin.bytes,
    actualBytes,
    expectedValue: pin.value,
    actualValue: value,
    role: pin.role,
    matched: actualBytes === pin.bytes && value === pin.value,
  };
}

export function verifyE159Evidence(options = {}) {
  const collector = createAssertionCollector();
  const loaded = new Map();
  const inputRecords = [];
  for (const spec of INPUT_SPECS) {
    const read = readFrozenInput(spec, options);
    const bytes = read.buffer?.length ?? null;
    const lines = read.buffer ? countLines(read.buffer) : null;
    const digest = read.buffer ? sha256(read.buffer) : null;
    const pass = Boolean(
      read.exists
      && read.regular
      && bytes === spec.bytes
      && lines === spec.lines
      && digest === spec.sha256,
    );
    collector.add(
      'dependency',
      `input.${spec.id}`,
      `${spec.logicalPath} is a regular non-link file with exact bytes, lines and SHA-256`,
      pass,
      {
        exists: read.exists,
        regular: read.regular,
        actualBytes: bytes,
        actualLines: lines,
        actualSha256: digest,
        expectedBytes: spec.bytes,
        expectedLines: spec.lines,
        expectedSha256: spec.sha256,
        role: spec.role,
      },
    );
    inputRecords.push({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      expectedBytes: spec.bytes,
      expectedLines: spec.lines,
      expectedSha256: spec.sha256,
      actualBytes: bytes,
      actualLines: lines,
      actualSha256: digest,
      pass,
    });
    if (read.buffer) loaded.set(spec.id, read.buffer);
  }
  collector.add(
    'dependency',
    'input.census',
    `all ${INPUT_SPECS.length} frozen inputs match their exact identities`,
    inputRecords.every((entry) => entry.pass),
    {count: inputRecords.length},
  );
  collector.add(
    'dependency',
    'client.hash-only-boundary',
    'client PE input is hash/geometry-bound only; no client PE parsing or execution is claimed',
    Boolean(
      inputRecords.find((entry) => entry.id === 'client')?.pass
      && INPUT_SPECS.find((entry) => entry.id === 'client')?.role
        === 'canonical-client-pe-hash-only'
    ),
    {
      peParsed: false,
      executed: false,
      source: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    },
  );

  const frozenJson = {};
  for (const inputId of [
    'e157_schema',
    'e157_contract',
    'e157_evidence',
    'e157_residuals',
    'e157_manifest',
    'e118_contract',
    'e118_residuals',
    'e118_manifest',
  ]) {
    try {
      frozenJson[inputId] = {
        document: parseJsonBuffer(loaded.get(inputId), inputId),
        error: null,
      };
    } catch (error) {
      frozenJson[inputId] = {
        document: null,
        error: error?.message ?? String(error),
      };
    }
  }
  const e157Parsed = [
    'e157_schema',
    'e157_contract',
    'e157_evidence',
    'e157_residuals',
    'e157_manifest',
  ];
  const e118Parsed = ['e118_contract', 'e118_residuals', 'e118_manifest'];
  collector.add(
    'dependency',
    'frozen.e157-parse',
    'all five frozen E157 JSON artifacts parse',
    e157Parsed.every((id) => frozenJson[id].document !== null),
    {
      errors: Object.fromEntries(
        e157Parsed
          .filter((id) => frozenJson[id].error)
          .map((id) => [id, frozenJson[id].error]),
      ),
    },
  );
  const e157Manifest = frozenJson.e157_manifest.document;
  const e157InputSpecs = INPUT_SPECS.filter(
    (spec) => spec.id.startsWith('e157_') && spec.id !== 'e157_manifest',
  );
  const e157OutputsMatch = e157InputSpecs.every((spec) => {
    const output = e157Manifest?.outputs?.[
      spec.id === 'e157_schema'
        ? 'schema.json'
        : spec.id === 'e157_contract'
          ? 'contract.json'
          : spec.id === 'e157_evidence'
            ? 'evidence.json'
            : 'residuals.json'
    ];
    return Boolean(
      output
      && output.bytes === spec.bytes
      && output.lines === spec.lines
      && output.sha256 === spec.sha256
    );
  });
  collector.add(
    'dependency',
    'frozen.e157-identity',
    'frozen E157 manifest preserves E157 round 135, 664/664 assertions, B-partial and all content pins',
    Boolean(
      e157Manifest?.schema === 'gayax.e157.social-manifest.v1'
      && e157Manifest?.workItem === 'E157'
      && e157Manifest?.round === 135
      && e157Manifest?.status === 'B-partial'
      && e157Manifest?.routeKey === 'RR-14-U07'
      && e157Manifest?.evidenceSummary?.assertionsTotal === 664
      && e157Manifest?.evidenceSummary?.assertionsPassed === 664
      && e157Manifest?.evidenceSummary?.assertionsFailed === 0
      && e157OutputsMatch
    ),
    {
      workItem: e157Manifest?.workItem ?? null,
      round: e157Manifest?.round ?? null,
      status: e157Manifest?.status ?? null,
      routeKey: e157Manifest?.routeKey ?? null,
      evidenceSummary: e157Manifest?.evidenceSummary ?? null,
      outputsMatch: e157OutputsMatch,
    },
  );
  collector.add(
    'dependency',
    'frozen.e118-parse',
    'all three frozen E118 JSON artifacts parse',
    e118Parsed.every((id) => frozenJson[id].document !== null),
    {
      errors: Object.fromEntries(
        e118Parsed
          .filter((id) => frozenJson[id].error)
          .map((id) => [id, frozenJson[id].error]),
      ),
    },
  );
  const e118Manifest = frozenJson.e118_manifest.document;
  const e118ContractSpec = INPUT_SPECS.find((spec) => spec.id === 'e118_contract');
  const e118ResidualSpec = INPUT_SPECS.find((spec) => spec.id === 'e118_residuals');
  collector.add(
    'dependency',
    'frozen.e118-identity',
    'frozen E118 manifest identifies E118 round 70 and pins contract/residual artifacts',
    Boolean(
      e118Manifest?.evidenceId === 'E118'
      && e118Manifest?.round === 70
      && e118Manifest?.contract?.bytes === e118ContractSpec.bytes
      && e118Manifest?.contract?.lines === e118ContractSpec.lines
      && e118Manifest?.contract?.sha256 === e118ContractSpec.sha256
      && e118Manifest?.residuals?.bytes === e118ResidualSpec.bytes
      && e118Manifest?.residuals?.lines === e118ResidualSpec.lines
      && e118Manifest?.residuals?.sha256 === e118ResidualSpec.sha256
    ),
    {
      evidenceId: e118Manifest?.evidenceId ?? null,
      round: e118Manifest?.round ?? null,
      contract: e118Manifest?.contract ?? null,
      residuals: e118Manifest?.residuals ?? null,
    },
  );

  const zonedBuffer = loaded.get('zoned') ?? null;
  let image = null;
  let elfParseError = null;
  let parsedElf = null;
  try {
    if (!zonedBuffer) throw new E159Error('zoned buffer missing');
    image = new Elf32Image(zonedBuffer, 'zoned');
    parsedElf = parseElf32(zonedBuffer);
  } catch (error) {
    elfParseError = error?.message ?? String(error);
  }
  collector.add(
    'elf.parse',
    'elf.parse.zoned',
    'canonical zoned ELF32 parses with section/symbol tables',
    Boolean(image && parsedElf),
    {
      error: elfParseError,
      sectionCount: parsedElf?.header?.sectionHeaderCount ?? null,
      programHeaderCount: parsedElf?.header?.programHeaderCount ?? null,
      symbolCount: parsedElf?.symbolCount ?? null,
      functionSymbolCount: parsedElf?.functionSymbolCount ?? null,
    },
  );
  collector.add(
    'elf.header',
    'elf.header.zoned',
    'zoned ELF32/i386 header geometry and entry point match pinned values',
    Boolean(
      parsedElf
      && parsedElf.header.magic === '7f454c46'
      && parsedElf.header.class === 1
      && parsedElf.header.data === 1
      && parsedElf.header.type === 2
      && parsedElf.header.machine === 3
      && parsedElf.header.entry === 0x0804_a250
      && parsedElf.header.programHeaderCount === 6
      && parsedElf.header.sectionHeaderCount === 29
    ),
    parsedElf?.header ?? null,
  );
  const sectionRecords = [];
  for (const pin of ELF_SECTION_PINS) {
    let actual = null;
    let error = null;
    try {
      if (!image) throw new E159Error('zoned ELF unavailable');
      actual = image.sectionSummary(pin.name);
    } catch (caught) {
      error = caught?.message ?? String(caught);
    }
    const matched = Boolean(
      actual
      && actual.type === pin.type
      && actual.address === pin.address
      && actual.offset === pin.offset
      && actual.size === pin.size
      && actual.sha256 === pin.sha256
    );
    collector.add(
      'elf.section',
      `elf.section.${pin.name.replace(/^\./u, '')}`,
      `zoned ${pin.name} type/address/offset/size/SHA-256 match`,
      matched,
      {expected: pin, actual, error},
    );
    sectionRecords.push({expected: pin, actual, error, matched});
  }
  collector.add(
    'elf.section',
    'elf.sections.census',
    `all ${ELF_SECTION_PINS.length} pinned zoned ELF sections match`,
    sectionRecords.every((entry) => entry.matched),
    {count: sectionRecords.length},
  );

  const constantRecords = [];
  for (const pin of BINARY_CONSTANT_PINS) {
    let record;
    try {
      if (!image) throw new E159Error('zoned ELF unavailable');
      record = readConstantFromPin(image, pin);
    } catch (error) {
      record = {
        address: hex(pin.address),
        kind: pin.kind,
        expectedBytes: pin.bytes,
        actualBytes: null,
        expectedValue: pin.value,
        actualValue: null,
        role: pin.role,
        error: error?.message ?? String(error),
        matched: false,
      };
    }
    collector.add(
      'elf.constant',
      `constant.${pin.id}`,
      `binary constant ${pin.id} at ${hex(pin.address)} equals ${pin.value}`,
      record.matched,
      record,
    );
    constantRecords.push({id: pin.id, ...record});
  }

  const functionRecords = [];
  for (const pin of FUNCTION_PINS) {
    let symbol = null;
    let actualSha256 = null;
    let decodedInstructionCount = null;
    let decodedBytes = null;
    let decodeError = null;
    try {
      if (!image) throw new E159Error('zoned ELF unavailable');
      const matches = image.symbolByName.get(pin.name) ?? [];
      symbol = matches.length === 1 ? matches[0] : null;
      if (!symbol) {
        throw new E159Error(
          `expected one symbol ${pin.name}, got ${matches.length}`,
        );
      }
      const body = image.functionBody(pin.name);
      actualSha256 = sha256(body.bytes);
      const instructions = decodeFunction(image, body.symbol);
      decodedInstructionCount = instructions.length;
      decodedBytes = instructions.reduce(
        (total, instruction) => total + instruction.size,
        0,
      );
    } catch (error) {
      decodeError = error?.message ?? String(error);
    }
    const matched = Boolean(
      symbol
      && symbol.value === pin.address
      && symbol.size === pin.size
      && actualSha256 === pin.sha256
      && decodedInstructionCount === pin.instructionCount
      && decodedBytes === pin.size
    );
    collector.add(
      'elf.function',
      `function.${pin.name}`,
      `zoned ${pin.name} @${hex(pin.address)}/${pin.size}B matches SHA-256 and ${pin.instructionCount}-instruction decode`,
      matched,
      {
        address: hex(pin.address),
        expectedSize: pin.size,
        stSize: symbol?.size ?? null,
        expectedSha256: pin.sha256,
        actualSha256,
        expectedInstructionCount: pin.instructionCount,
        decodedInstructionCount,
        decodedBytes,
        error: decodeError,
        role: pin.role,
      },
    );
    functionRecords.push({
      name: pin.name,
      address: hex(pin.address),
      expectedSize: pin.size,
      stSize: symbol?.size ?? null,
      expectedSha256: pin.sha256,
      actualSha256,
      expectedInstructionCount: pin.instructionCount,
      decodedInstructionCount,
      decodedBytes,
      error: decodeError,
      role: pin.role,
      matched,
    });
  }
  collector.add(
    'elf.function',
    'function.census',
    `all ${FUNCTION_PINS.length} pinned functions match bytes, SHA-256 and instruction counts`,
    functionRecords.every((entry) => entry.matched),
    {count: functionRecords.length},
  );

  const anchorRecords = [];
  for (const pin of BINARY_ANCHORS) {
    const expected = Buffer.from(pin.bytes, 'hex');
    let actualBytes = null;
    let relativeOffset = null;
    let error = null;
    try {
      if (!image) throw new E159Error('zoned ELF unavailable');
      const matches = image.symbolByName.get(pin.function) ?? [];
      const symbol = matches.length === 1 ? matches[0] : null;
      if (!symbol) {
        throw new E159Error(
          `expected one symbol ${pin.function}, got ${matches.length}`,
        );
      }
      relativeOffset = pin.address - symbol.value;
      if (relativeOffset < 0 || relativeOffset + expected.length > symbol.size) {
        throw new E159Error('anchor outside pinned function span');
      }
      actualBytes = image
        .readVirtual(pin.address, expected.length, pin.id)
        .toString('hex');
    } catch (caught) {
      error = caught?.message ?? String(caught);
    }
    const matched = actualBytes === pin.bytes;
    collector.add(
      'elf.anchor',
      `anchor.${pin.id}`,
      `${pin.function} contains exact anchor ${pin.id} at ${hex(pin.address)}`,
      matched,
      {
        function: pin.function,
        address: hex(pin.address),
        relativeOffset,
        expectedBytes: pin.bytes,
        actualBytes,
        meaning: pin.meaning,
        error,
      },
    );
    anchorRecords.push({
      ...pin,
      address: hex(pin.address),
      relativeOffset,
      actualBytes,
      error,
      matched,
    });
  }
  collector.add(
    'elf.anchor',
    'anchor.census',
    `all ${BINARY_ANCHORS.length} binary anchors match inside their pinned functions`,
    anchorRecords.every((entry) => entry.matched),
    {count: anchorRecords.length},
  );

  const semanticRecords = [];
  const addSemantic = (id, statement, pass, observed) => {
    collector.add('decode', `decode.${id}`, statement, pass, observed);
    semanticRecords.push({id, pass: Boolean(pass), observed});
  };
  const dCmpMinus2 = zonedBuffer ? decodeAt(zonedBuffer, 0x08099aec) : {instruction: null, error: 'no buffer'};
  addSemantic(
    'cmp-minus2',
    '0x08099aec decodes 83 /7 as cmp dword [ebp-0x1c], -2 not +254',
    Boolean(
      dCmpMinus2.instruction
      && dCmpMinus2.instruction.bytes === '837de4fe'
      && dCmpMinus2.instruction.mnemonic === 'cmp'
      && dCmpMinus2.instruction.rawImmediate === 0xfe
      && dCmpMinus2.instruction.immediate === -2
      && dCmpMinus2.instruction.modRm?.memory?.displacement === -28
    ),
    dCmpMinus2,
  );
  const dPowHigh = zonedBuffer ? decodeAt(zonedBuffer, 0x08099c91) : {instruction: null, error: 'no buffer'};
  const dPowLow = zonedBuffer ? decodeAt(zonedBuffer, 0x08099c96) : {instruction: null, error: 'no buffer'};
  const pushedDoubleBytes = Buffer.alloc(8);
  pushedDoubleBytes.writeUInt32LE(0, 0);
  pushedDoubleBytes.writeUInt32LE(0x3ff8_0000, 4);
  addSemantic(
    'pow-argument-double',
    'pushes at 0x08099c91/0x08099c96 form the rightmost double argument 1.5',
    Boolean(
      dPowHigh.instruction?.immediate === 0x3ff8_0000
      && dPowLow.instruction?.immediate === 0
      && pushedDoubleBytes.readDoubleLE(0) === 1.5
    ),
    {
      high: dPowHigh.instruction?.immediate ?? null,
      low: dPowLow.instruction?.immediate ?? null,
      double: pushedDoubleBytes.readDoubleLE(0),
    },
  );
  const dPowFild = zonedBuffer ? decodeAt(zonedBuffer, 0x08099cce) : {instruction: null, error: 'no buffer'};
  const dPowLea = zonedBuffer ? decodeAt(zonedBuffer, 0x08099cd2) : {instruction: null, error: 'no buffer'};
  const dPowFstp = zonedBuffer ? decodeAt(zonedBuffer, 0x08099cd6) : {instruction: null, error: 'no buffer'};
  const dPowCall = zonedBuffer ? decodeAt(zonedBuffer, 0x08099cd9) : {instruction: null, error: 'no buffer'};
  const powSymbol = image?.symbolByAddress.get(0x08049c40) ?? null;
  addSemantic(
    'pow-exponent-first-arg',
    'FILD exponent then LEA/FSTP writes it at lower address; call target is libc pow and exponent is first cdecl argument',
    Boolean(
      dPowFild.instruction?.x87Operation === 'FILD m32int'
      && dPowLea.instruction?.bytes === '8d6424f8'
      && dPowFstp.instruction?.x87Operation === 'FSTP m64real'
      && dPowCall.instruction?.kind === 'call'
      && dPowCall.instruction?.relativeTarget === 0x08049c40
      && powSymbol?.name === 'pow@@GLIBC_2.0'
    ),
    {
      fild: dPowFild.instruction,
      lea: dPowLea.instruction,
      fstp: dPowFstp.instruction,
      call: dPowCall.instruction,
      symbol: powSymbol?.name ?? null,
    },
  );
  const dLogRatio = zonedBuffer ? decodeAt(zonedBuffer, 0x08099d46) : {instruction: null, error: 'no buffer'};
  const dLogTwo = zonedBuffer ? decodeAt(zonedBuffer, 0x08099d6e) : {instruction: null, error: 'no buffer'};
  const dFloatLog2 = zonedBuffer ? decodeAt(zonedBuffer, 0x08099d8a) : {instruction: null, error: 'no buffer'};
  const dFistpRate = zonedBuffer ? decodeAt(zonedBuffer, 0x08099da8) : {instruction: null, error: 'no buffer'};
  const dAdd80 = zonedBuffer ? decodeAt(zonedBuffer, 0x08099db1) : {instruction: null, error: 'no buffer'};
  const logSymbol = image?.symbolByAddress.get(0x0804a200) ?? null;
  addSemantic(
    'rate-float-trunc-add80',
    'ratio log is divided by log(2), narrowed to float32, multiplied by 10.0, FISTP-truncated, then +80',
    Boolean(
      dLogRatio.instruction?.relativeTarget === 0x0804a200
      && dLogTwo.instruction?.relativeTarget === 0x0804a200
      && logSymbol?.name === 'log@@GLIBC_2.0'
      && dFloatLog2.instruction?.x87Operation === 'FSTP m32real'
      && dFistpRate.instruction?.x87Operation === 'FISTP m32int'
      && dAdd80.instruction?.rawImmediate === 80
    ),
    {
      logRatio: dLogRatio.instruction,
      logTwo: dLogTwo.instruction,
      logSymbol: logSymbol?.name ?? null,
      floatNarrow: dFloatLog2.instruction,
      truncate: dFistpRate.instruction,
      add80: dAdd80.instruction,
    },
  );
  const dModeGate = zonedBuffer ? decodeAt(zonedBuffer, 0x08099dc4) : {instruction: null, error: 'no buffer'};
  addSemantic(
    'preview-mode-gate',
    'mode==1 at [ebp+0x10] gates PreviewItemEnchant before unconditional Result4',
    Boolean(
      dModeGate.instruction?.bytes === '837d1001'
      && dModeGate.instruction?.immediate === 1
      && dModeGate.instruction?.modRm?.memory?.displacement === 16
    ),
    dModeGate,
  );
  const dGemSentinel = zonedBuffer ? decodeAt(zonedBuffer, 0x080992c3) : {instruction: null, error: 'no buffer'};
  addSemantic(
    'gem-sentinel-minus1',
    '0x080992c3 compares signed dword gemId against -1',
    Boolean(
      dGemSentinel.instruction?.bytes === '837d0cff'
      && dGemSentinel.instruction?.immediate === -1
      && dGemSentinel.instruction?.modRm?.memory?.displacement === 12
    ),
    dGemSentinel,
  );
  const dGemMagic = zonedBuffer ? decodeAt(zonedBuffer, 0x0809933c) : {instruction: null, error: 'no buffer'};
  const dGemShift = zonedBuffer ? decodeAt(zonedBuffer, 0x08099348) : {instruction: null, error: 'no buffer'};
  addSemantic(
    'gem-div10000-magic',
    '0x68db8bad and sar 12 implement signed trunc division by 10000',
    Boolean(
      dGemMagic.instruction?.rawImmediate === 0x68db_8bad
      && dGemShift.instruction?.rawImmediate === 12
    ),
    {
      magic: dGemMagic,
      shift: dGemShift,
    },
  );
  const dTailPreview = zonedBuffer ? decodeAt(zonedBuffer, 0x080cedb0) : {instruction: null, error: 'no buffer'};
  const dTailAdd = zonedBuffer ? decodeAt(zonedBuffer, 0x080cedcb) : {instruction: null, error: 'no buffer'};
  addSemantic(
    'takeheld-tail-mutual-exclusion',
    'tail preview is gated only by slotType==13; AddTradeItem is gated only by flag!=0, and type13 does not set trade flag',
    Boolean(
      dTailPreview.instruction?.bytes === '807df70d'
      && dTailPreview.instruction?.immediate === 13
      && dTailAdd.instruction?.bytes === '837de000'
      && dTailAdd.instruction?.immediate === 0
    ),
    {
      previewGate: dTailPreview,
      addTradeGate: dTailAdd,
    },
  );
  const dFlagSet = zonedBuffer ? decodeAt(zonedBuffer, 0x080cebb4) : {instruction: null, error: 'no buffer'};
  addSemantic(
    'takeheld-trade-flag-set',
    'non-state3 type9 path stores flag=1 at [ebp-0x20]',
    Boolean(
      dFlagSet.instruction?.bytes === 'c745e001000000'
      && dFlagSet.instruction?.immediate === 1
      && dFlagSet.instruction?.modRm?.memory?.displacement === -32
    ),
    dFlagSet,
  );

  let rtti = null;
  let rttiError = null;
  try {
    if (!image || !zonedBuffer) throw new E159Error('zoned ELF unavailable');
    rtti = parseStabTypes(zonedBuffer, image);
  } catch (error) {
    rttiError = error?.message ?? String(error);
  }
  collector.add(
    'rtti.parse',
    'rtti.parse.zoned',
    'zoned .stabstr parses into normalized RTTI candidates',
    Boolean(
      rtti
      && rtti.section.sha256
        === ELF_SECTION_PINS.find((pin) => pin.name === '.stabstr').sha256
      && rtti.rawEntryCount === 11_740
      && rtti.typedEntryCount === 1_926
      && rtti.candidatesByName.size === 642
    ),
    {
      error: rttiError,
      section: rtti?.section ?? null,
      rawEntryCount: rtti?.rawEntryCount ?? null,
      typedEntryCount: rtti?.typedEntryCount ?? null,
      candidateNameCount: rtti?.candidatesByName.size ?? null,
    },
  );
  const rttiRecords = [];
  for (const pin of RTTI_PINS) {
    const candidates = rtti ? rtti.find(pin.name, pin.size) : [];
    const normalizedAnchors = pin.anchors.map(normalizeStabTypeDescription);
    const candidateChecks = candidates.map((candidate) => ({
      normalizedSha256: candidate.normalizedSha256,
      shaMatched: candidate.normalizedSha256 === pin.normalizedSha256,
      missingAnchors: normalizedAnchors.filter(
        (anchor) => !candidate.normalized.includes(anchor),
      ),
      matched:
        candidate.normalizedSha256 === pin.normalizedSha256
        && normalizedAnchors.every((anchor) =>
          candidate.normalized.includes(anchor)),
    }));
    const matched = candidates.length > 0
      && candidateChecks.every((entry) => entry.matched);
    collector.add(
      'rtti.pin',
      `rtti.${pin.name}.${pin.size}`,
      `zoned ${pin.name} @${pin.size}B matches normalized SHA-256 and all field anchors`,
      matched,
      {
        candidateCount: candidates.length,
        candidates: candidateChecks,
        expectedSha256: pin.normalizedSha256,
      },
    );
    const variants = rtti
      ? [...new Set(
        (rtti.candidatesByName.get(pin.name) ?? []).map((entry) => entry.size),
      )].sort((left, right) => left - right)
      : [];
    rttiRecords.push({
      name: pin.name,
      size: pin.size,
      expectedSha256: pin.normalizedSha256,
      anchors: [...pin.anchors],
      candidates: candidateChecks,
      sizeVariants: variants,
      matched,
    });
  }
  const addTradeVariants = rtti
    ? [...new Set(
      (rtti.candidatesByName.get('t_AddTradeItem2') ?? []).map((entry) => entry.size),
    )].sort((left, right) => left - right)
    : [];
  collector.add(
    'rtti.variant',
    'rtti.variant.t_AddTradeItem2',
    'zoned preserves both legacy 60B and current 64B t_AddTradeItem2 descriptors',
    isDeepStrictEqual(addTradeVariants, [60, 64]),
    {sizeVariants: addTradeVariants},
  );
  collector.add(
    'rtti',
    'rtti.census',
    `all ${RTTI_PINS.length} RTTI descriptor pins match`,
    rttiRecords.every((entry) => entry.matched),
    {count: rttiRecords.length},
  );

  let e85Registry = null;
  let e85Error = null;
  try {
    e85Registry = parseJsonBuffer(loaded.get('e85_registry'), 'E85 registry');
  } catch (error) {
    e85Error = error?.message ?? String(error);
  }
  collector.add(
    'route.e85',
    'route.e85.fixture',
    'E85 registry pins zoned ELF, packet header and 231-registered-opcode baseline',
    Boolean(
      e85Registry?.schema === 'gayax-e85-opcode-registry-v1'
      && e85Registry?.round === 33
      && e85Registry?.packetHeader?.headerBytes === 8
      && e85Registry?.packetHeader?.magic === '0xB38C'
      && e85Registry?.packetHeader?.lengthEncoding?.includes('2..506')
      && e85Registry?.processes?.zoned?.binary?.bytes === 3_380_823
      && e85Registry?.processes?.zoned?.binary?.sha256
        === INPUT_SPECS.find((spec) => spec.id === 'zoned').sha256
      && e85Registry?.processes?.zoned?.registered?.length === 231
      && e85Registry?.processes?.zoned?.coverage?.registeredOpcodes === 231
      && e85Registry?.processes?.zoned?.coverage?.handlerRefs === 233
      && e85Registry?.processes?.zoned?.coverage?.uniqueHandlerSymbols === 231
      && e85Registry?.processes?.zoned?.coverage?.multiHandlerChains === 2
    ),
    {
      error: e85Error,
      schema: e85Registry?.schema ?? null,
      round: e85Registry?.round ?? null,
      packetHeader: e85Registry?.packetHeader ?? null,
      registered: e85Registry?.processes?.zoned?.registered?.length ?? null,
      coverage: e85Registry?.processes?.zoned?.coverage ?? null,
    },
  );
  const e85Routes = [];
  for (const pin of E85_ROUTE_PINS) {
    const rows = e85Registry?.processes?.zoned?.registered?.filter(
      (row) => row.opcodeValue === pin.opcode,
    ) ?? [];
    const row = rows.length === 1 ? rows[0] : null;
    const handlers = row?.handlers?.filter((entry) => entry.name === pin.handler) ?? [];
    const handler = handlers.length === 1 ? handlers[0] : null;
    let actualBytes = null;
    let actualSha256 = null;
    let actualEntryFirst16Hex = null;
    let symbolName = null;
    try {
      if (!image) throw new E159Error('zoned ELF unavailable');
      actualBytes = image.readVirtual(pin.address, pin.size, pin.handler);
      actualSha256 = sha256(actualBytes);
      actualEntryFirst16Hex = actualBytes.subarray(0, 16).toString('hex');
      symbolName = image.symbolByAddress.get(pin.address)?.name ?? null;
    } catch {
      // Missing binary evidence is reflected by a failed assertion.
    }
    const matched = Boolean(
      row
      && handler
      && handler.address === pin.address
      && handler.symbolSize === pin.size
      && handler.symbolSpanSha256 === pin.sha256
      && handler.entryFirst16Hex === actualEntryFirst16Hex
      && actualSha256 === pin.sha256
      && symbolName === pin.handler
    );
    collector.add(
      'route.e85',
      `route.e85.${pin.handler}`,
      `E85 zoned opcode ${hex(pin.opcode, 4)} maps to ${pin.handler} and its exact binary slice`,
      matched,
      {
        opcode: hex(pin.opcode, 4),
        handler: pin.handler,
        rows: rows.length,
        matchingHandlers: handlers.length,
        address: hex(pin.address),
        expectedSize: pin.size,
        expectedSha256: pin.sha256,
        actualSha256,
        actualEntryFirst16Hex,
        symbolName,
      },
    );
    e85Routes.push({
      opcode: hex(pin.opcode, 4),
      handler: pin.handler,
      address: hex(pin.address),
      size: pin.size,
      expectedSha256: pin.sha256,
      actualSha256,
      actualEntryFirst16Hex,
      symbolName,
      matched,
    });
  }
  collector.add(
    'route.e85',
    'route.e85.census',
    `all ${E85_ROUTE_PINS.length} E85 routes join registry metadata to zoned binary bytes`,
    e85Routes.every((entry) => entry.matched),
    {count: e85Routes.length},
  );

  let e95Registry = null;
  let e95Error = null;
  try {
    e95Registry = parseJsonBuffer(loaded.get('e95_dowlink'), 'E95 registry');
  } catch (error) {
    e95Error = error?.message ?? String(error);
  }
  collector.add(
    'route.e95',
    'route.e95.fixture',
    'E95 frozen registry preserves 423 constructors, 399 referenced and exact per-process baselines',
    Boolean(
      e95Registry?.schemaVersion === 1
      && e95Registry?.round?.index === 43
      && e95Registry?.summary?.totalConstructors === 423
      && e95Registry?.summary?.globallyUniqueOpcodes === 423
      && e95Registry?.summary?.fixedConstructors === 385
      && e95Registry?.summary?.computedConstructors === 38
      && e95Registry?.summary?.referencedConstructors === 399
      && e95Registry?.summary?.unreferencedConstructors === 24
      && e95Registry?.summary?.perProcess?.zoned?.constructors === 350
      && e95Registry?.summary?.perProcess?.gamed?.constructors === 67
      && e95Registry?.summary?.perProcess?.accountd?.constructors === 6
    ),
    {
      error: e95Error,
      schemaVersion: e95Registry?.schemaVersion ?? null,
      round: e95Registry?.round ?? null,
      summary: e95Registry?.summary ?? null,
    },
  );
  const e95Routes = [];
  for (const pin of E95_ROUTE_PINS) {
    const matches = e95Registry?.constructors?.filter(
      (entry) =>
        entry.process === pin.process
        && entry.symbol === pin.symbol
        && entry.addressValue === pin.address,
    ) ?? [];
    const entry = matches.length === 1 ? matches[0] : null;
    let binaryMatched = null;
    let binaryEvidence = 'not-checked-no-gamed-input';
    let actualSha256 = null;
    let actualEntryFirst16Hex = null;
    if (pin.process === 'zoned' && image) {
      binaryEvidence = 'checked-against-pinned-zoned-elf';
      try {
        const bytes = image.readVirtual(pin.address, pin.size, `${pin.symbol}-e95`);
        actualSha256 = sha256(bytes);
        actualEntryFirst16Hex = bytes.subarray(0, 16).toString('hex');
        binaryMatched = actualSha256 === pin.sha256
          && actualEntryFirst16Hex === entry?.entryFirst16Hex;
      } catch {
        binaryMatched = false;
      }
    } else if (pin.process === 'zoned') {
      binaryEvidence = 'zoned-elf-unavailable';
      binaryMatched = false;
    }
    const metadataMatched = Boolean(
      entry
      && entry.opcodeValue === pin.opcode
      && entry.symbolSize === pin.size
      && entry.spanSha256 === pin.sha256
      && entry.headerMode === 'fixed'
      && entry.headerLength === pin.declaredLength
      && entry.wireTotalBytes === pin.wireBytes
      && entry.payloadBytes === pin.payloadBytes
      && entry.copyCapacityBytes === pin.copyCapacity
    );
    const matched = metadataMatched && (pin.process === 'zoned' ? binaryMatched === true : true);
    collector.add(
      'route.e95',
      `route.e95.${pin.process}.${pin.symbol}`,
      `E95 ${pin.process} ${pin.symbol} matches opcode/length/geometry${pin.process === 'zoned' ? ' and zoned binary bytes' : ' within frozen registry only'}`,
      matched,
      {
        process: pin.process,
        symbol: pin.symbol,
        matches: matches.length,
        opcode: hex(pin.opcode, 4),
        declaredLength: pin.declaredLength,
        wireBytes: pin.wireBytes,
        payloadBytes: pin.payloadBytes,
        copyCapacity: pin.copyCapacity,
        expectedSha256: pin.sha256,
        actualSha256,
        actualEntryFirst16Hex,
        entryFirst16Hex: entry?.entryFirst16Hex ?? null,
        metadataMatched,
        binaryMatched,
        binaryEvidence,
      },
    );
    e95Routes.push({
      ...pin,
      opcode: hex(pin.opcode, 4),
      matches: matches.length,
      metadataMatched,
      binaryMatched,
      binaryEvidence,
      actualSha256,
      actualEntryFirst16Hex,
      matched,
    });
  }
  collector.add(
    'route.e95',
    'route.e95.census',
    `all ${E95_ROUTE_PINS.length} E95 constructor pins match${E95_ROUTE_PINS.some((pin) => pin.process === 'gamed') ? '; gamed entries remain registry-only because no gamed binary is an E159 input' : ''}`,
    e95Routes.every((entry) => entry.matched),
    {
      count: e95Routes.length,
      zonedBinaryBacked: e95Routes
        .filter((entry) => entry.process === 'zoned')
        .every((entry) => entry.binaryMatched === true),
      gamedRegistryOnly: e95Routes
        .filter((entry) => entry.process === 'gamed')
        .every((entry) => entry.binaryEvidence === 'not-checked-no-gamed-input'),
    },
  );

  const models = buildModelEvidence();
  const modelExpectations = evaluateModelEvidence(models);
  for (const expectation of modelExpectations) {
    collector.add(
      `model.${expectation.id.split('.')[0]}`,
      expectation.id,
      `${expectation.id} deterministic model fixture matches decoded branch semantics`,
      expectation.pass,
      expectation.observed,
    );
  }

  const areas = {};
  for (const assertion of collector.assertions) {
    areas[assertion.area] = (areas[assertion.area] ?? 0) + 1;
  }
  const sortedAreas = Object.fromEntries(
    Object.entries(areas).sort(([left], [right]) => left.localeCompare(right)),
  );
  const failedAssertionIds = collector.assertions
    .filter((entry) => !entry.pass)
    .map((entry) => entry.id);
  const staticAssertions = collector.assertions.filter(
    (entry) => !entry.area.startsWith('model.'),
  ).length;
  const modelAssertions = collector.assertions.length - staticAssertions;

  return {
    schema: ARTIFACT_SCHEMAS['evidence.json'],
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: GENERATED_AT,
    status: failedAssertionIds.length === 0
      ? 'static-and-model-verified'
      : 'failed',
    evidenceLevel: STATUS,
    routeKey: ROUTE_KEY,
    staticOnly: true,
    runtimeClaim: false,
    inputs: inputRecords,
    frozenSummaries: {
      client: {
        hashOnly: true,
        peParsed: false,
        bytes: inputRecords.find((entry) => entry.id === 'client')?.actualBytes ?? null,
        lines: inputRecords.find((entry) => entry.id === 'client')?.actualLines ?? null,
        sha256: inputRecords.find((entry) => entry.id === 'client')?.actualSha256 ?? null,
      },
      e157: {
        manifestWorkItem: e157Manifest?.workItem ?? null,
        round: e157Manifest?.round ?? null,
        status: e157Manifest?.status ?? null,
        routeKey: e157Manifest?.routeKey ?? null,
        assertions: e157Manifest?.evidenceSummary?.assertionsTotal ?? null,
        assertionsPassed: e157Manifest?.evidenceSummary?.assertionsPassed ?? null,
        outputsMatch: e157OutputsMatch,
      },
      e118: {
        evidenceId: e118Manifest?.evidenceId ?? null,
        round: e118Manifest?.round ?? null,
        contract: e118Manifest?.contract ?? null,
        residuals: e118Manifest?.residuals ?? null,
      },
      e85: {
        schema: e85Registry?.schema ?? null,
        round: e85Registry?.round ?? null,
        packetHeader: e85Registry?.packetHeader ?? null,
        zonedRegistered: e85Registry?.processes?.zoned?.registered?.length ?? null,
        routesPinned: E85_ROUTE_PINS.length,
      },
      e95: {
        schemaVersion: e95Registry?.schemaVersion ?? null,
        round: e95Registry?.round ?? null,
        summary: e95Registry?.summary ?? null,
        routesPinned: E95_ROUTE_PINS.length,
        zonedBinaryBacked: e95Routes
          .filter((entry) => entry.process === 'zoned')
          .every((entry) => entry.binaryMatched === true),
        gamedRegistryOnly: e95Routes
          .filter((entry) => entry.process === 'gamed')
          .every((entry) => entry.binaryEvidence === 'not-checked-no-gamed-input'),
      },
      pins: {
        inputs: INPUT_SPECS.length,
        functions: FUNCTION_PINS.length,
        binaryAnchors: BINARY_ANCHORS.length,
        binaryConstants: BINARY_CONSTANT_PINS.length,
        rtti: RTTI_PINS.length,
        e85Routes: E85_ROUTE_PINS.length,
        e95Routes: E95_ROUTE_PINS.length,
        frames: Object.keys(FRAME_SPECS).length,
      },
    },
    staticEvidence: {
      client: {
        hashOnly: true,
        peParsed: false,
        executed: false,
        note: 'client binary is verified by exact bytes/lines/SHA-256 only; this round makes no PE analysis claim',
      },
      elf: {
        parseError: elfParseError,
        header: parsedElf?.header ?? null,
        programHeaders: parsedElf?.programHeaders ?? [],
        sectionCount: parsedElf?.sections?.length ?? null,
        symbolCount: parsedElf?.symbolCount ?? null,
        functionSymbolCount: parsedElf?.functionSymbolCount ?? null,
        pinnedSections: sectionRecords,
      },
      constants: constantRecords,
      functions: functionRecords,
      anchors: anchorRecords,
      semanticDecodes: semanticRecords,
      rtti: {
        parseError: rttiError,
        parsed: rtti
          ? {
              section: rtti.section,
              rawEntryCount: rtti.rawEntryCount,
              typedEntryCount: rtti.typedEntryCount,
              candidateNameCount: rtti.candidatesByName.size,
            }
          : null,
        descriptors: rttiRecords,
      },
      routes: {
        e85: e85Routes,
        e95: e95Routes,
      },
    },
    modelEvidence: jsonValue(models),
    verification: {
      assertionsCount: collector.assertions.length,
      passedAssertions: collector.assertions.length - failedAssertionIds.length,
      failedAssertions: failedAssertionIds.length,
      failedAssertionIds,
      uniqueAssertionIds: collector.ids.size,
      staticAssertions,
      modelAssertions,
      areas: sortedAreas,
      assertions: collector.assertions,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

export function assertAllAssertionsPassed(assertions) {
  if (!Array.isArray(assertions)) {
    throw new TypeError('assertions must be an array');
  }
  const failed = assertions.filter((entry) => entry.pass !== true);
  if (failed.length > 0) {
    throw new E159Error(
      `assertion gate failed: ${failed.map((entry) => entry.id).join(', ')}`,
    );
  }
  return true;
}

const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  '附魔资格必须直接使用 holder+0x67a/+0x67c 的 raw u16 slot id 减 1 取实例；任一 raw id 为 0 返回 -1，空实例返回 0，候选装备 type 严格为 1/4/5，材料 type 严格为 10。',
  '候选装备 base+0x44 位 0x2000 必须拒绝；仅材料 crafted（base+0x2a&0x80）而装备非 crafted 时返回可达的 -2；装备 u16(+0xa4) 必须 >= 材料 u16(+0x28)。A 为装备返回 1 并输出 (A,B)，B 为装备返回 2 并输出 (B,A)。',
  '附魔预览查询的 1-based 索引位于 player+0xf3c4/+0xf3c5，0 表示不查表；每段查表类型为 signed32(u16(material+0x9c/+0x9e)-0xea61)，类型钳制 0..16，值 <=0 归一为 1、否则 +1 并钳制 256，表索引为 (level-1)*16+type。',
  '成本倍率必须为 trunc(pow(floor(u16(equipmentBase+0x28)/10)+1, 1.5)) 的 low32，两段成本先做 u32 加法，再以 32-bit imul 乘以倍率；不得写成 pow(1.5, exponent)。',
  '成功率在 money==0 时直接为 0；否则先算 libc log(money/totalCost)/log(2)，收窄到 float32 后乘 10.0，FISTP 截断再加 80，最后低于 0 钳为 0；费用为 0 的 FPU 边界仍属运行态残余。',
  'ItemEnchantRate 的 Result=2/3/4/5 与返回 0/1 必须原样保留；mode==1 先发 PreviewItemEnchant 再始终发 Result=4，mode!=1 不发 Preview；发送器在 wire Rate!=0 时强制 BaseCost=0，Rate==0 才携带总成本。',
  'calc_enchant_gem_value 以 signed32(gemId)==-1 为哨兵；0xff 是普通数值。value1 为普通/秘制表，普通 value2=100，秘制 value2 走五槽表；gemId*value1*value2 按 32-bit imul 回绕，再按有符号 trunc(/10000) 计算，仅把 >255 上钳到 255，不做 0 下钳。',
  'take_helditem_tslot 的 type13 前置为 prep count<=1 且 base type==2，否则分别发送 MsgNoArg(0x130,0x10)/(0x131,0x10)；type9 仅 is_trading 时进入，任一 state==3 发送 TakeHeld(0x34,0,0) 并终止。',
  'type9 任一 state==2 时依次写 own/partner state=1、各发一次 FixTrade（每次向 partner+own 最多两帧），随后向 partner 发送 WinID=4 的全零 Arg popup；非 state3 的 type9 一律置 tail flag=1，不能只在 state2 置位。',
  'type8/13/14 必须按 (state,substate)=(2,5)/(2,9)/(2,13) 门控；普通槽处理保持空槽 move+TakeHeld(-1)、同 base 可堆叠 sum<=99 合并、sum>99 发 marker 0x4a、否则 swap+TakeHeld(-2)。',
  'tail 仅在 slotType==13 调 process_enchant_preview_rate，仅在 flag!=0 调 send_AddTradeItem；type13 不置 trade flag，因此二者互斥。send_TakeHeld 仅在 SlotType==6 时把 wire SlotNo 加 1。',
  '六类下行帧必须按 E95 geometry 落地：declared/wire/payload 分别为 ItemEnchantRate 12/16/8、PreviewItemEnchant 32/36/28、AddTradeItem2 60/64/56、FixTrade 8/12/4、TakeHeld 10/14/6、PopUpWindow 20/24/16；未初始化字节 9 与 21/25/61..63 必须由调用方显式处理，不得伪装成已证实协议零值。',
  '保留 E85 路由、E95 constructor、.stabstr RTTI 的 t_AddTradeItem2 60B/64B 并存边界；不得把静态模型标记为 A-closed、运行态 1:1 或产品已接线。',
]);

function buildSchemaDocument(evidence) {
  return {
    schema: ARTIFACT_SCHEMAS['schema.json'],
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: GENERATED_AT,
    status: STATUS,
    routeKey: ROUTE_KEY,
    relatedRoutes: [...RELATED_ROUTES],
    staticOnly: true,
    runtimeClaim: false,
    documentSchemas: jsonValue(ARTIFACT_SCHEMAS),
    artifactRoles: {
      'schema.json': 'E159 schema, artifact census and static-only boundary',
      'contract.json': 'E159 enchant preview/cost/rate, trade state machine and frame contract',
      'evidence.json': 'deterministic ELF/RTTI/route/decode/model assertions and observed values',
      'residuals.json': 'E159-R01..R08 all-open runtime/client/product residual register',
      'manifest.json': 'self-excluded exact-five-file manifest with SHA-256 pins',
    },
    expectedFiles: [...ARTIFACT_NAMES],
    contentFiles: [...CONTENT_ARTIFACT_NAMES],
    verification: {
      assertionsCount: evidence.verification.assertionsCount,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      areas: evidence.verification.areas,
    },
    census: {
      inputs: INPUT_SPECS.length,
      functions: FUNCTION_PINS.length,
      binaryAnchors: BINARY_ANCHORS.length,
      binaryConstants: BINARY_CONSTANT_PINS.length,
      rttiDescriptors: RTTI_PINS.length,
      e85Routes: E85_ROUTE_PINS.length,
      e95Routes: E95_ROUTE_PINS.length,
      frameSpecs: Object.keys(FRAME_SPECS).length,
      residuals: RESIDUALS.length,
      corrections: CONTRACT_CORRECTIONS.length,
      implementationRequirements: IMPLEMENTATION_REQUIREMENTS.length,
    },
    boundary: {
      staticOnly: true,
      runtimeClaim: false,
      liveRuntimeObserved: false,
      productionEquivalentClaimed: false,
      clientHashOnly: true,
      gamedBinaryNotAnInput: true,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function buildContractDocument(evidence) {
  return {
    schema: ARTIFACT_SCHEMAS['contract.json'],
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: GENERATED_AT,
    status: STATUS,
    evidenceLevel: STATUS,
    routeKey: ROUTE_KEY,
    relatedRoutes: [...RELATED_ROUTES],
    staticOnly: true,
    runtimeClaim: false,
    protocol: {
      packetHeader: {
        bytes: 8,
        magic: '0xB38C',
        lengthField: 'u16le declared length; E85 accepted range 2..506; total bytes = length + 8',
        opcodeField: 'u16le at byte offset 4',
        timecodeField: 'u16le at byte offset 6',
        source: 'frozen E85 packetHeader and pinned Do* constructors',
      },
      e85Routes: E85_ROUTE_PINS.map((pin) => ({
        ...pin,
        opcode: hex(pin.opcode, 4),
        address: hex(pin.address),
      })),
      e95Constructors: evidence.staticEvidence.routes.e95,
      frameSpecs: jsonValue(FRAME_SPECS),
      frameLayouts: {
        PopUpWindow: {
          wire: '+8 WinID u16; +10 WinType u16; +12..23 Arg[12]',
          e95Geometry: {declared: 20, wire: 24, payload: 16},
        },
        ItemEnchantRate: {
          wire: '+8 Result u8; +9 uninitialized pad u8; +10 Rate u16; +12 BaseCost u32',
          e95Geometry: {declared: 12, wire: 16, payload: 8},
        },
        PreviewItemEnchant: {
          wire: '+8..19 ArtID[12 raw]; +20..31 ArtValue[12 raw]; +32 Rate u16; +34 AddID1 u8; +35 AddID2 u8',
          e95Geometry: {declared: 32, wire: 36, payload: 28},
        },
        AddTradeItem2: {
          wire:
            '+8 HostId u16; +10 HosteeId u16; +12 ItemId u32; +16 IconId u32; +20 SlotNo u8; +21 uninitialized; +22 NumStack u16; +24 instance+0x17; +25 uninitialized; +26..41 raw art_id[16]; +42..57 raw art_value[16]; +58 Charge u16; +60 dye u8; +61..63 uninitialized',
          e95Geometry: {declared: 60, wire: 64, payload: 56},
        },
        FixTrade: {
          wire: '+8 SpawnId u16; +10 FixStatus u16',
          e95Geometry: {declared: 8, wire: 12, payload: 4},
        },
        TakeHeld: {
          wire:
            '+8 SpawnId u16; +10 SlotType u8; +11 SlotNo u8 (increment before wire when input SlotType==6); +12 Flag u16',
          e95Geometry: {declared: 10, wire: 14, payload: 6},
        },
      },
      rttiBoundary: {
        descriptors: jsonValue(RTTI_PINS),
        currentAddTradeDescriptorBytes: 64,
        legacyAddTradeDescriptorBytes: [60, 28],
        variantRule:
          'DoAddTradeItem emits 64B wire frame; RTTI retains t_AddTradeItem2 64B/60B and t_AddTradeItem 28B descriptors.',
      },
    },
    staticPins: {
      inputs: INPUT_SPECS.map((spec) => ({
        id: spec.id,
        role: spec.role,
        logicalPath: spec.logicalPath,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      })),
      elfSections: jsonValue(ELF_SECTION_PINS),
      binaryConstants: jsonValue(BINARY_CONSTANT_PINS),
      functions: jsonValue(FUNCTION_PINS),
      binaryAnchors: jsonValue(BINARY_ANCHORS),
      e85Routes: jsonValue(E85_ROUTE_PINS),
      e95Routes: jsonValue(E95_ROUTE_PINS),
      client: {
        hashOnly: true,
        peParsed: false,
        source: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
      },
    },
    modelContract: {
      itemsEnchantable: {
        slotSources: ['holder+0x67a', 'holder+0x67c'],
        rawSlotZeroResult: -1,
        nullInstanceResult: 0,
        equipmentTypes: [1, 4, 5],
        materialType: 10,
        equipmentRejectFlag: 'base+0x44 & 0x2000',
        craftedFlag: 'base+0x2a & 0x80',
        craftedMismatchResult: -2,
        levelRequirement: 'u16(equipmentBase+0xa4) >= u16(materialBase+0x28)',
        directionResults: {
          aEquipment: {result: 1, out1: 'A', out2: 'B'},
          bEquipment: {result: 2, out1: 'B', out2: 'A'},
        },
      },
      costTables: {
        staticAddresses: {
          normalCost: '0x083c7c80',
          craftedCost: '0x083e3e20',
          normalValue1: '0x083e3be0',
          craftedValue1: '0x083e7de0',
          craftedValue2: '0x083e3cc0',
        },
        tableContentsResidual: 'E159-R01',
        selectionIndices: {
          selection1: 'player+0xf3c4 (1-based, 0 skips lookup)',
          selection2: 'player+0xf3c5 (1-based, 0 skips lookup)',
          selectedArtifactValues: 'signed16 entries in preview ArtValue array',
        },
        lookupType: {
          first: 'signed32(u16(materialBase+0x9c) - 0xea61)',
          second: 'signed32(u16(materialBase+0x9e) - 0xea61)',
          clamp: 'type -> [0,16]',
        },
        lookupLevel: {
          rawInput: 'signed32 table argument; caller sign-extends signed16 artifact value',
          normalization: 'value <= 0 ? 1 : value + 1; then clamp to 256',
          index: '(normalizedLevel - 1) * 16 + normalizedType',
        },
        multiplier: {
          sourceField: 'u16(equipmentBase+0x28)',
          exponent: 'floor(levelField / 10) + 1',
          arity: 'pow(exponent, 1.5)',
          conversion: 'trunc toward zero to signed 64-bit, then low32',
        },
        totalCost: 'u32(signed32(cost1 + cost2) * signed32(multiplier))',
      },
      previewAndRate: {
        returnContract: {
          eligibilityMinusOne: {returnValue: 0, resultFrame: null},
          eligibilityZero: {returnValue: 0, resultFrame: 2},
          eligibilityMinusTwo: {returnValue: 0, resultFrame: 5},
          previewZero: {returnValue: 0, resultFrame: 3},
          success: {returnValue: 1, resultFrame: 4},
        },
        money: 'copper_playermoney(player, 5)',
        rateFormula: {
          zeroMoney: 'Rate=0',
          otherwise:
            'max(0, trunc(float32(log(money/totalCost) / log(2)) * 10.0) + 80)',
        },
        senderCostRule:
          'u16(Rate) != 0 forces wire BaseCost=0; Rate==0 carries totalCost',
        modeRule:
          'mode==1 sends PreviewItemEnchant(ArtID,ArtValue,Rate,AddID1=f3c4,AddID2=f3c5) then Result=4; other modes send only Result=4',
      },
      calcEnchantGemValue: {
        argumentOrder: {
          secondTableKey: 'dword [ebp+0x8]',
          gemId: 'dword [ebp+0xc]',
          itemType: 'dword [ebp+0x10]',
          value2Seed: 'dword [ebp+0x14]',
          crafted: 'dword [ebp+0x18]',
        },
        sentinel: 'signed32(gemId) == -1',
        value1: 'crafted ? value1Crafted(itemType, tableKey) : value1Normal(itemType, tableKey)',
        value2: 'crafted ? value2Table(value2Seed, tableKey) : 100',
        arithmetic:
          'product = signed32 imul(gemId, value1, value2); trunc(product / 10000); clamp only >255 to 255',
        boundary: '0xff is numeric 255, not -1; negative quotients are not lower-clamped',
      },
      number: {
        swapRule: 'if first > second swap bounds',
        formula: 'trunc(signed32(random) * signed32(second-first+1) / 2^31) + first',
        randomSource: 'GLIBC random@@GLIBC_2.0',
      },
      takeHeldItemTSlot: {
        arguments: ['sessionContext', 'slotType', 'slotIndex'],
        type13Prechecks: [
          'prep count > 1 -> MsgNoArg(0x130,0x10) and return',
          'prep base type != 2 -> MsgNoArg(0x131,0x10) and return',
        ],
        type9: {
          entry: 'is_trading(session) must be true',
          state3: 'either trader state==3 -> TakeHeld(marker=0x34,slotNo=0,flag=0), return',
          state2: [
            'own state=1; send_FixTrade(initiator=own,fixStatus=0)',
            'partner state=1; send_FixTrade(initiator=partner,fixStatus=0)',
            'each send_FixTrade fans out DoFixTrade to partner then own context',
            'send PopUpWindow WinID=4/WinType=0/Arg=12 zero bytes to partner',
          ],
          tailFlag: 'any non-state3 trading type9 sets flag=1 and proceeds to AddTradeItem',
        },
        modeGates: {
          8: [2, 5],
          13: [2, 9],
          14: [2, 13],
        },
        itemBranch: {
          emptyTarget: 'move (6,8)->(10,slotIndex); TakeHeld flag=-1',
          merge: 'same base && stackable && sum<=99; TakeHeld flag=sum',
          overflow: 'same base && stackable && sum>99; TakeHeld(marker=0x4a,slotNo=0,flag=0)',
          swap: 'otherwise swap (6,8)<->(10,slotIndex); TakeHeld flag=-2',
        },
        tail: {
          slotType13: 'process_enchant_preview_rate(context,holder,1)',
          tradeFlag: 'send_AddTradeItem(partnerSession,session,slotIndex)',
          mutualExclusion: 'type13 never sets type9 flag; state3 returns before tail',
        },
      },
      frameRules: {
        addTradeItemHostFields:
          'HostId=u16(ownSession), HosteeId=u16(partnerSession)',
        addTradeItemStack:
          'NumStack is u16(instance+0x18) only when base+0x2a bit 3 is set, otherwise 0',
        addTradeItemRawFields:
          'ItemId=base.u32@0; IconId=base.u32@0x90; art fields are raw 16B copies from instance+0x1a and +0x2a; Charge=instance+0xc; dye=instance+0x16',
        unknownBytes: {
          ItemEnchantRate: [9],
          AddTradeItem2: [21, 25, 61, 62, 63],
        },
      },
    },
    frozenDependencies: evidence.frozenSummaries,
    contractCorrections: jsonValue(CONTRACT_CORRECTIONS),
    implementationRequirements: [...IMPLEMENTATION_REQUIREMENTS],
    residuals: {
      count: RESIDUALS.length,
      openIds: RESIDUALS.map((entry) => entry.id),
      policy:
        'Static bytes, routes, RTTI and deterministic models do not close runtime tables, FPU precision, concurrency, client UI or Web wiring.',
    },
    evidenceCensus: {
      assertions: evidence.verification.assertionsCount,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function buildResidualsDocument() {
  const residuals = jsonValue(RESIDUALS);
  return {
    schema: ARTIFACT_SCHEMAS['residuals.json'],
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: GENERATED_AT,
    status: 'all-open',
    staticOnly: true,
    runtimeClaim: false,
    counts: {
      total: residuals.length,
      open: residuals.filter((entry) => entry.status === 'open').length,
      closed: residuals.filter((entry) => entry.status !== 'open').length,
    },
    allOpen: residuals.every((entry) => entry.status === 'open'),
    openIds: residuals.map((entry) => entry.id),
    residuals,
    boundary:
      'E159-R01..R08 全部保持 open；静态字节、路由、RTTI 与确定性模型不关闭运行态表、FPU/x87、并发回滚、client UI、畸形包或 Web 端到端 1:1 残余。',
  };
}

function buildEvidenceDocument(evidence) {
  return {
    schema: ARTIFACT_SCHEMAS['evidence.json'],
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: GENERATED_AT,
    status: evidence.status,
    evidenceLevel: evidence.evidenceLevel,
    routeKey: evidence.routeKey,
    staticOnly: true,
    runtimeClaim: false,
    inputs: evidence.inputs,
    frozenSummaries: evidence.frozenSummaries,
    staticEvidence: evidence.staticEvidence,
    modelEvidence: evidence.modelEvidence,
    verification: evidence.verification,
    readonlyBoundary: evidence.readonlyBoundary,
  };
}

function buildManifest(evidence, files) {
  const roles = {
    'schema.json': 'canonical E159 schema, census and static-only boundary',
    'contract.json': 'canonical E159 enchant/trade contract, corrections and implementation rules',
    'evidence.json': 'canonical ELF/RTTI/route/decode/model evidence and assertion proof',
    'residuals.json': 'canonical E159-R01..R08 all-open residual register',
  };
  return {
    schema: ARTIFACT_SCHEMAS['manifest.json'],
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: GENERATED_AT,
    status: STATUS,
    routeKey: ROUTE_KEY,
    relatedRoutes: [...RELATED_ROUTES],
    staticOnly: true,
    runtimeClaim: false,
    generatedBy: SCRIPT_RELATIVE_PATH,
    script: filePin(fs.readFileSync(SCRIPT_PATH)),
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
      functions: FUNCTION_PINS.length,
      binaryAnchors: BINARY_ANCHORS.length,
      binaryConstants: BINARY_CONSTANT_PINS.length,
      rttiDescriptors: RTTI_PINS.length,
      e85Routes: E85_ROUTE_PINS.length,
      e95Routes: E95_ROUTE_PINS.length,
      frameSpecs: Object.keys(FRAME_SPECS).length,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter((entry) => entry.status === 'open').length,
      corrections: CONTRACT_CORRECTIONS.length,
      implementationRequirements: IMPLEMENTATION_REQUIREMENTS.length,
      clientHashOnly: true,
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
      script: {
        logicalPath: SCRIPT_RELATIVE_PATH,
        outputSetMember: false,
      },
      test: {
        logicalPath: TEST_RELATIVE_PATH,
        outputSetMember: false,
      },
      report: {
        logicalPath: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: GENERATED_AT,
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

export function createE159Bundle(evidence = verifyE159Evidence()) {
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
      if (!buffer) throw new E159Error(`E159 bundle missing ${name}`);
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
  assertE159BundleInvariants(bundle);
  return bundle;
}

export function assertE159BundleInvariants(bundle) {
  const {manifest, files, evidence} = bundle;
  if (
    manifest?.schema !== ARTIFACT_SCHEMAS['manifest.json']
    || manifest?.schemaVersion !== 1
    || manifest?.workItem !== WORK_ITEM
    || manifest?.issue !== ISSUE
    || manifest?.round !== ROUND_INDEX
    || manifest?.date !== ROUND_DATE
    || manifest?.generatedAt !== GENERATED_AT
    || manifest?.status !== STATUS
    || manifest?.routeKey !== ROUTE_KEY
    || manifest?.staticOnly !== true
    || manifest?.runtimeClaim !== false
  ) {
    throw new E159Error('E159 manifest root declaration mismatch');
  }
  assertSameValue(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E159 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new E159Error('E159 manifest self-exclusion mismatch');
  }
  assertSameValue(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E159 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) throw new E159Error(`invalid buffer ${name}`);
    const raw = buffer.toString('utf8');
    const parsed = JSON.parse(raw);
    if (stableJson(parsed) !== raw) {
      throw new E159Error(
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
      throw new E159Error(`E159 manifest pin mismatch for ${name}`);
    }
  }
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions
      !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds
      !== evidence.verification.assertionsCount
  ) {
    throw new E159Error('E159 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new E159Error('E159 residuals must all stay open');
  }
}

function inspectDirectory(directory, expectedFiles, {label}) {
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
  const entries = fs.readdirSync(directory, {withFileTypes: true})
    .sort((left, right) => left.name.localeCompare(right.name));
  const files = [];
  const unexpectedEntries = [];
  const nonRegularEntries = [];
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink()) {
      nonRegularEntries.push({name: entry.name, kind: 'symlink-or-junction'});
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
  return {
    exists: true,
    directoryError: null,
    files: files.sort(),
    unexpectedEntries: unexpectedEntries.sort(),
    missingExpectedEntries: expectedFiles
      .filter((name) => !files.includes(name))
      .sort(),
    nonRegularEntries,
  };
}

function assertExactDirectory(shape, {label}) {
  if (shape.directoryError) throw new E159Error(shape.directoryError);
  if (shape.nonRegularEntries.length > 0) {
    throw new E159Error(
      `non-regular ${label} entries: ${shape.nonRegularEntries.map((entry) => entry.name).join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new E159Error(
      `unexpected ${label} entries: ${shape.unexpectedEntries.join(', ')}`,
    );
  }
  if (shape.missingExpectedEntries.length > 0) {
    throw new E159Error(
      `missing ${label} entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  assertSameValue(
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
    throw new E159Error(before.directoryError);
  }
  if (before.nonRegularEntries.length > 0) {
    throw new E159Error(
      `non-regular output entries: ${before.nonRegularEntries.map((entry) => entry.name).join(', ')}`,
    );
  }
  if (before.unexpectedEntries.length > 0) {
    throw new E159Error(
      `unexpected output entries: ${before.unexpectedEntries.join(', ')}`,
    );
  }
  if (!before.exists) fs.mkdirSync(outputDirectory, {recursive: true});
  for (const name of ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, name), bundle.files.get(name));
  }
}

function readback(outputDirectory, bundle) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, {label: 'output'});
  const pins = {};
  for (const name of ARTIFACT_NAMES) {
    const actual = fs.readFileSync(path.join(outputDirectory, name));
    const expected = bundle.files.get(name);
    if (!actual.equals(expected)) {
      throw new E159Error(
        `${name} byte mismatch: disk=${sha256(actual)}/${actual.length}B expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    pins[name] = filePin(actual);
  }
  return {shape, pins};
}

function publicResult(readbackResult, evidence) {
  return {
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    routeKey: ROUTE_KEY,
    status: 'verified',
    evidenceStatus: evidence.status,
    evidenceLevel: evidence.evidenceLevel,
    exactFileCount: ARTIFACT_NAMES.length,
    exactFiles: [...ARTIFACT_NAMES],
    filePins: readbackResult.pins,
    manifest: {
      schema: ARTIFACT_SCHEMAS['manifest.json'],
      round: ROUND_INDEX,
      generatedAt: GENERATED_AT,
      outputs: CONTENT_ARTIFACT_NAMES.length,
      selfExcluded: 'manifest.json',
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
    clientHashOnly: true,
    gamedBinaryNotAnInput: true,
  };
}

export function verifyE159OutputArtifacts({
  outputDirectory = DEFAULT_OUTPUT_DIRECTORY,
  ...inputOptions
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, {label: 'output'});
  const evidence = verifyE159Evidence(inputOptions);
  const bundle = createE159Bundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeE159Artifacts({
  outputDirectory = DEFAULT_OUTPUT_DIRECTORY,
  ...inputOptions
} = {}) {
  const firstEvidence = verifyE159Evidence(inputOptions);
  const firstBundle = createE159Bundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyE159Evidence(inputOptions);
  const secondBundle = createE159Bundle(secondEvidence);
  for (const name of ARTIFACT_NAMES) {
    if (!firstBundle.files.get(name).equals(secondBundle.files.get(name))) {
      throw new E159Error(`double-write drift before second write: ${name}`);
    }
  }
  writeBundle(outputDirectory, secondBundle);
  const secondReadback = readback(outputDirectory, secondBundle);
  if (!isDeepStrictEqual(firstReadback.pins, secondReadback.pins)) {
    throw new E159Error('double-write readback pins changed');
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
    return {mode: 'help', noArg: false, verify: false, write: false, help: true};
  }
  if (seen.has('--write')) {
    return {mode: 'write', noArg: false, verify: false, write: true, help: false};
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
    `Usage: node ${SCRIPT_RELATIVE_PATH} [--verify|--write|--help]`,
    '',
    '  --verify       verify frozen inputs, static/model assertions, and exact five-file output',
    '  --write        double-write the exact five-file E159 set and byte-read back both passes',
    '  --help         show this help without reading project inputs',
    '',
    'No arguments: identical to --verify.',
    'Environment: GAYAX_E159_OUTPUT_DIR, GAYAX_E159_SERVER_ROOT.',
    '  GAYAX_E159_SERVER_ROOT is the directory containing zoned/zoned.',
    '',
  ].join('\n');
}

export async function runCli(
  argv = [],
  {
    outputDirectory,
    serverRoot = process.env.GAYAX_E159_SERVER_ROOT || undefined,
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
    return {mode: 'error', exitCode: 1, error: message};
  }
  if (options.help) {
    stdout(helpText());
    return {mode: 'help', exitCode: 0};
  }
  const resolvedOutputDirectory = outputDirectory
    ?? (process.env.GAYAX_E159_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E159_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY);
  try {
    const result = options.write
      ? writeE159Artifacts({
          outputDirectory: resolvedOutputDirectory,
          serverRoot,
        })
      : verifyE159OutputArtifacts({
          outputDirectory: resolvedOutputDirectory,
          serverRoot,
        });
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
    return {mode: 'error', exitCode: 1, error: message};
  }
}

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(SCRIPT_PATH);
    const resolvedEntryPath = fs.realpathSync.native(path.resolve(entryPath));
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  const result = await runCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}



