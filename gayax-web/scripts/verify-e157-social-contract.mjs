#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');

export const WORK_ITEM = 'E157';
export const ISSUE = 62;
export const ROUND_INDEX = 135;
export const ROUND_DATE = '2026-12-19';
export const GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const STATUS = 'B-partial';
export const ROUTE_KEY = 'RR-14-U07';

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e157-social-contract';
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e157-social-contract',
);
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e157-social-contract.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/e157-social-contract.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-135-RR-14-U07-E157-社交聊天公会邮件与摊位交易静态闭环.md';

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
  'schema.json': 'gayax.e157.social-contract-schema.v1',
  'contract.json': 'gayax.e157.social-contract.v1',
  'evidence.json': 'gayax.e157.social-evidence.v1',
  'residuals.json': 'gayax.e157.social-residuals.v1',
  'manifest.json': 'gayax.e157.social-manifest.v1',
});

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveRuntimeObserved: false,
  productionEquivalentClaimed: false,
  productCodeModified: false,
  sharedIndexesModified: false,
  databaseModified: false,
  gitModifiedByScript: false,
  networkUsed: false,
  servicesStarted: false,
  sourceBinaryExecuted: false,
  externalMailExecuted: false,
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
    id: 'gamed',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    defaultAbsolutePath: path.join(SERVER_ROOT_DEFAULT, 'gamed'),
    bytes: 1_425_108,
    lines: 4_237,
    sha256:
      'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  }),
  Object.freeze({
    id: 'zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    defaultAbsolutePath: path.join(SERVER_ROOT_DEFAULT, 'zoned'),
    bytes: 3_380_823,
    lines: 10_243,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  }),
  Object.freeze({
    id: 'client',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    lines: 19_324,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'chardevSql',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql',
    bytes: 73_761,
    lines: 1_823,
    sha256:
      '2f8dfb4dd0c5a23b019288c0dabeda9a252ebe338b4bfd2ea6727a6945962776',
  }),
  Object.freeze({
    id: 'e85Registry',
    logicalPath:
      'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    bytes: 150_222,
    lines: 4_564,
    sha256:
      '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
  }),
  Object.freeze({
    id: 'e95Matrix',
    logicalPath:
      'gayax-web/output/reverse-e95-protocol-downlink/handler-matrix.json',
    bytes: 1_813_556,
    lines: 70_275,
    sha256:
      '8843bb0f563b56052c60c71f51d04261b59642870276c0bd81876de090196bd5',
  }),
]);

export const FUNCTION_PINS = Object.freeze([
  ['gamed', 'find_empty_friend_idx', 0x08059a98, 75, '243645d51870bc67d5c65d6fae85ed1d302ce544c566c2d0a372d8dd7b2a6e8a', 'friend-capacity-scan'],
  ['gamed', 'find_empty_ignore_idx', 0x0805a118, 79, 'c719d3fdd54de0a571340df78f2e3fa4fa55bac48483a6903674d3388eb7dda1', 'ignore-capacity-scan'],
  ['gamed', 'process_save_friendlist', 0x080595d4, 126, '3be04fd5bb58de95f1277524ddc96d612fc15196311bb6eb3682164e11ef4bdf', 'friend-persist-trigger'],
  ['gamed', 'read_friendlist', 0x0805e438, 671, '1d9d3cc93050a7283e5f68df80ed1bab0b89e267b5fb6b49fad835448e91fb22', 'friend-sql-read'],
  ['gamed', 'save_friendlist', 0x0805f264, 631, 'adf8d2c299d29677233efa879e1319ca4fb8638956ad58b83e8fb789663438fb', 'friend-sql-write'],
  ['gamed', 'read_ignorelist', 0x0805e6d8, 686, '7a1c57277e874c94388a9d7f784ab98eeb888e0e4b33d6076240a4730e8168b0', 'ignore-sql-read'],
  ['gamed', 'save_ignorelist', 0x0805f4dc, 651, 'e66cfb5373252f97ce0f93bd8995ee5b468d7e5762c644a1bdba9d9580126623', 'ignore-sql-write'],
  ['gamed', 'DoUpGetFriendList2', 0x080598d0, 454, 'f4928db1fcce973d4d7ee794bee248b9d04deb6cde74be76fa876dc42534981a', 'friend-list-handler'],
  ['gamed', 'DoUpAddToFriend', 0x08059ae4, 418, '9d1dca7d5b6b00358434d82b2f44e71a72984148d6308e918e207b0f65dd000e', 'friend-add-handler'],
  ['gamed', 'DoUpAddToFriend2', 0x08059c88, 454, 'ac2216c775a646d1f13992bb4f1a70531d3b9de94a3fd531114530606d5fac0e', 'friend-add-unicode-handler'],
  ['gamed', 'DoUpDelFromFriend', 0x08059e50, 337, 'cbcec4928b3f07a763dce66299a87785fd2806f7509a9f7c6a868b72f1c5b0e0', 'friend-delete-handler'],
  ['gamed', 'DoUpDelFromFriend2', 0x08059fa4, 369, '8aef3c44ceb0cb7d6d3b2ffc8c6a2abcfb303c1ab691f8fb7fa5ed95156f37ba', 'friend-delete-unicode-handler'],
  ['gamed', 'DoUpAddDelIgnore', 0x0805a168, 504, '571f671e6093086978be523fcd047e7ef4795bc2e08fb36c8bd3d78eb34c69c9', 'ignore-toggle-handler'],
  ['gamed', 'DoUpAddDelIgnore2', 0x0805a360, 504, '7f540509f3095c09df0217df2e06368ec6fbf2cb86e27576f8df8147ba8743d9', 'ignore-toggle-unicode-handler'],
  ['gamed', 'DoUpChannelMsg', 0x080523a4, 1559, 'a3d9ecba40672bf96a13957c691eed2a9a3fe022849e1a80453739168b742d25', 'channel-legacy-handler'],
  ['gamed', 'DoUpChannelMsg2', 0x080529bc, 1611, '038c58888af67282123112ccd7f478073647c4cfcdccb16c007a2d677781576b', 'channel-unicode-handler'],
  ['gamed', 'DoUpChannelFilterConfig', 0x0805bdcc, 242, '808ff2b54f71fdbfe7698e13fac91db09b53e42cd51ac93c6812a282ae181677', 'channel-filter-gamed-apply'],
  ['gamed', 'DoUpGayaxMail', 0x08054e70, 1904, '4c6503e6fecb77056fe63d6500eaa229e6d1cdb134ceb58172d8939e2eaa5991', 'mail-request-handler'],
  ['gamed', 'DoUpGayaxGuildMail', 0x080555e0, 1200, '4fe8c1d7a2b9948e55305aa73e93d9dca7ad2f4dcd1ed12ab2b4b997bc2f209a', 'guild-mail-handler'],
  ['gamed', 'DoUpGayaxMailRejection', 0x08055a90, 127, '54e742883899fb43d71113ab94d028e64112fd024934f7b2fbb65889bd36dc55', 'mail-rejection-handler'],
  ['gamed', 'can_send_mail_to', 0x08064b84, 564, '8c4da6c66bf5f753552c0d7997aabc73badc61490e38807ec60f441ba41012d8', 'mail-recipient-query'],
  ['gamed', 'set_mail_rejection', 0x08064db8, 527, '19903cecf0075bb2b2f4db2df3734643f14465c6f1724a1a49b3a1a2723879a0', 'mail-rejection-persist'],
  ['gamed', 'increase_number_of_mail_received', 0x08064fc8, 415, '718c1fb5c0cc5830a8a2cf2af0f81dd9a6465f06db5f3a7e78f595340c5f9ce9', 'mail-counter-increment'],
  ['gamed', 'get_number_of_received_mail', 0x08065168, 392, '9a5d0ad658f72250bde69da4e18399e93b9f2618c7e3a629e57985d18561553c', 'mail-counter-read'],
  ['gamed', 'reset_number_of_mail_received', 0x080652f0, 394, 'f9e325433235bf0db0f9575c39152df03f071d41319327ea2d0bec43526e9d5b', 'mail-counter-reset'],
  ['gamed', 'mailer_open', 0x0806f50c, 80, 'c2b6c6158ec5d4cf9893d547841b5752fca2e0348e1e3425c0a6aa2382743a14', 'mailer-sendmail-open'],
  ['gamed', 'mailer_close', 0x0806f55c, 32, '70edc23b746c79ff2162d2d1e0252ded868e05bad9c6c956789157c20e01b200', 'mailer-sendmail-close'],
  ['gamed', 'DoUpMakeGuild', 0x080681a8, 151, '5ba99a45cbdbf274ed313c1dcc8662aaa363931288f6878f770b2cac8d89fd81', 'guild-create-legacy-handler'],
  ['gamed', 'DoUpMakeGuild97', 0x08068240, 155, '63ae4b5b4a284f3c5fd4e48b9bfe85a47faacba23e480bf02c0c1d83eb44cdf4', 'guild-create-unicode-handler'],
  ['gamed', 'process_make_guild', 0x08067cc4, 624, '9f8b4597391bb1fa91f31306a67fdcb3c84d0989f33a493e96c0b217a6179a85', 'guild-create-process'],
  ['gamed', 'process_make_guild_97', 0x08067f34, 628, '1f3b1830321f656bf742d87845c570b241e54a6d62454b22d003a0d73444ec87', 'guild-create-unicode-process'],
  ['gamed', 'DoUpInviteGuildMember', 0x0806dc58, 536, '1366454119bf3ed5f5b0d3e7504e230ec9ab57858a6ca6d1aab17ffe295e9720', 'guild-invite-legacy-handler'],
  ['gamed', 'DoUpInviteGuildMember97', 0x0806de70, 536, 'f4d7b12d486b0f67f50fed3ad26c48bfabee813c6719e00360515e159f83badf', 'guild-invite-unicode-handler'],
  ['gamed', 'DoUpAcceptGuildMember97', 0x0806e36c, 802, '574eecc1ae4628b5e0fce5460059982ba0be8740a37fb1504036de37d6c41d82', 'guild-accept-handler'],
  ['gamed', 'DoUpGuildMemberTitle', 0x0806d260, 645, '1846585939553050aa0f3dac1d84091d7f979e11dbd443c7cc3af1cb8126bef2', 'guild-title-handler'],
  ['gamed', 'DoUpGuildBoard', 0x0806db50, 263, '246ef29c84471c6f16e6c455c7393363e9e6e6bb60eeff998a8ca2178af1fbeb', 'guild-board-handler'],
  ['gamed', 'DoUpDisbandGuildMember', 0x0806e7d4, 770, '6b77ef5080f848696c3b9957c5f223512a8ac389522c7d7563272b84f0a11a31', 'guild-disband-handler'],
  ['gamed', 'DoUpDeleteCharGuildMember', 0x0806ec88, 694, '3f049e75dc92284df12e7b35b03e5c2a6e1987285b3b6e743789fd661e8799d3', 'guild-offline-delete-handler'],
  ['gamed', 'alloc_new_memberid', 0x080677a0, 369, 'a6e62c6f882dede31d4e38b967b924ac72cefe4ecbc69570277d3d4a15565a6e', 'guild-member-id-capacity'],
  ['gamed', 'DoUpCreateGroup2', 0x0805368c, 341, '3a2115c782904e71cc6b9120a7c53b876c9dd58156ae1600e759ebd700c6172e', 'party-create-handler'],
  ['gamed', 'DoUpJoinGroup2', 0x08053b74, 214, 'ce8ecc7d11e583b018bdc3828c34f5bb43a74101c5a9d64b4f62827ecd46ed3d', 'party-join-handler'],
  ['gamed', 'DoUpDisbandGroup2', 0x080539b8, 226, '35e91e80f27e763996f4638f010fceacacd2b39d403b6df137fe850bbca8f961', 'party-disband-handler'],
  ['gamed', 'DoUpGroupPartyFlag', 0x080537e4, 104, '64b3db8f2bf01680d66fb6d3e83fe7e205780d4173a080868f691d892c7e43dd', 'party-flag-handler'],
  ['gamed', 'DoUpGroupLootFlag', 0x0805384c, 136, '1349dcba4cd63a89c969b3756b1a439a861b40d94139c7310944dd88626dffb9', 'party-loot-flag-handler'],
  ['gamed', 'add_group_member', 0x08056a88, 123, '8e21a65c6aa753439bb7f83e2bb20663fd3052984e6fce54bbd661f074430f7b', 'party-member-capacity'],
  ['gamed', 'make_group', 0x080569d4, 179, 'c057b03d834fd38b9c59ee8847836dfba3879211b723910a002aed7637025761', 'party-make-group'],
  ['gamed', 'count_group_member', 0x080564dc, 83, 'f0dbb55bb943df2620ee1668ca53518772a0ce031b30d3603369126af3f23c10', 'party-count-members'],
  ['zoned', 'DoUpChannelMsg', 0x080d9b2c, 3326, '0ad0fa34da368c0217ca798a8209f5ebe416aca529f1c82c79fac47cffce1d5d', 'channel-legacy-entry'],
  ['zoned', 'DoUpChannelMsg2', 0x080da82c, 3461, 'b5b77e47da2ae9597fd3547679fea55eac0b8101bb8e9737d659eecbe1867134', 'channel-unicode-entry'],
  ['zoned', 'DoUpChannelFilterConfig', 0x080d98d4, 424, '6942a76c9040d2a2c617cd5c149e40979323d08358428df5a8444f6bfbaf2828', 'channel-filter-zoned-apply'],
  ['zoned', 'up_channel_tell_process', 0x080dca0c, 640, '2e8ea7e500146cd3862a3e09dc304eb82230c4afbcefad0432e16c6dc37cd9ba', 'channel-tell-processor'],
  ['zoned', 'up_channel_group_say_process', 0x080dcf14, 616, '1aaa70a6be3316ec3ed01a92bc319af5f80d40269a827063c9ed2df24ea06c51', 'channel-party-processor'],
  ['zoned', 'up_channel_guild_say_process', 0x080dd3ec, 157, 'b135643bcd08c643bf1cb194eb54307e8f2d91797fc240acbe36f4c61040ff48', 'channel-guild-processor'],
  ['zoned', 'DoUpGetFriendList', 0x080e3470, 86, 'dcf65903df37cfde26308a6cd80ded9687f3d15de00739b6a8dba3df0a8764cf', 'friend-forward-handler'],
  ['zoned', 'DoUpAddToFriend', 0x080e34c8, 113, '27621964bf4fc17d24a65270040480abdb58bf4c2b3793cb5ffd3828a7f50d83', 'friend-add-forward'],
  ['zoned', 'DoUpDelFromFriend', 0x080e35b0, 113, '8534ad34c41aacc2599df7bdda20d872dc6ccf2066026e3bb17c7c1ad5e10d9c', 'friend-delete-forward'],
  ['zoned', 'DoUpAddDelIgnore', 0x080e414c, 131, '6bfbd0bcec6c695d663ad5e84ff370035273ba5938c6c7699c91df396c38c7a7', 'ignore-forward-legacy'],
  ['zoned', 'DoUpAddDelIgnore2', 0x080e41d0, 131, '5257e1e68c36f9f0141039b7ee5f5feb1babec5306c8e6068ad85c5e23abac21', 'ignore-forward-unicode'],
  ['zoned', 'DoUpMakeGuild', 0x0811ce48, 547, 'f7f2f558407517fbd4004ea6f88b0746e80757e84808952d983d5e58a356084b', 'guild-create-zoned-legacy'],
  ['zoned', 'DoUpMakeGuild97', 0x0811d06c, 610, 'd99bdb113a2bd9c5aeadd270b3f6592391e065e32323c222d76e8e438e5cb87a', 'guild-create-zoned-unicode'],
  ['zoned', 'DoUpGuildMemberTitle', 0x0811d2d0, 187, '6d528f85cbe30f97dfd901cbe00412e5270631e9a47c24508f6c0fb9ee621f8f', 'guild-title-forward'],
  ['zoned', 'DoUpGuildBoard', 0x0811d38c, 222, '427256e682cb21e762d5bc870400069aea9d687dd79a18950b89cc36c7cba5ed', 'guild-board-forward'],
  ['zoned', 'DoUpInviteGuildMember', 0x0811d46c, 251, '0afed0029b853cb2b2e4638aee7f3372c4cf78eaa917ec418de5d71ff65d9dd5', 'guild-invite-forward'],
  ['zoned', 'DoUpAcceptGuildMember', 0x0811d67c, 155, '77342430a4c22291e5730a6ffb799b4b2fdb347fec9c34894132d0ba16a5e67c', 'guild-accept-forward'],
  ['zoned', 'DoUpDisbandGuildMember', 0x0811d718, 292, '48ca4c4e5edfb52af0a296521c01eddeeea8667d444930dd53b44a39b570355c', 'guild-disband-forward'],
  ['zoned', 'DoUpInvite2', 0x0806cf54, 786, 'a058e551126d266dd7ecbf2564d239f8b33441312576227080fe60a2fda8ce96', 'party-invite-entry'],
  ['zoned', 'DoUpAccept2', 0x0806d4f4, 649, '69da4616d29b6875cb93200be47861e30972effa63d74ea24dd74e5861e7ff7b', 'party-accept-entry'],
  ['zoned', 'DoUpDisband', 0x0806d780, 446, '96ce60833a31807785c7b6c67fe4388d9dedbd81e7eb960a54b96f1460b7183b', 'party-disband-entry'],
  ['zoned', 'DoUpRejectInvite', 0x0806cb98, 138, 'f2b63fa05db5a2334fd11ae70cfc3351b1b940dac7ffdd6b4241fc7e6c1cc8a7', 'party-reject-entry'],
  ['zoned', 'DoUpAutoParty', 0x080f33bc, 447, '55e3cbfb421c5297d70c7295c37a45765af99f6950564dc787ffeb6f66bc705d', 'party-auto-entry'],
  ['zoned', 'DoUpFindParty2', 0x080f390c, 152, '64490869810680260aabd2acb3311e1b4d77063b608b153d91a4065ea1f86684', 'party-find-entry'],
  ['zoned', 'DoUpOpenStall', 0x080d77d0, 1084, '215087f7d06413bcc86b055c9c7aadaf09a7bf0b1bda672ade891c09e76614c3', 'stall-open-legacy'],
  ['zoned', 'DoUpOpenStall2', 0x080d7c0c, 1072, 'f7e1ef50a311d8380cecdb9d8fcb750f987b81bb59b4f32f05836b8f212a7b21', 'stall-open-unicode'],
  ['zoned', 'DoUpConfigStall', 0x080d76a8, 293, 'f49ce4d181ffcee6bbd49423eaa0933e8c9ec7614cfb7639bbe0fec641ea78e3', 'stall-config-handler'],
  ['zoned', 'DoUpCancelStall', 0x080d803c, 167, '4b8b098ad9820078b4810855a6e34ee3425b3917f31215f7da33229704d556c7', 'stall-cancel-handler'],
  ['zoned', 'DoUpCloseStall', 0x080d8f50, 67, '02a98eab31e9c96a5440b21b37539bf0cdac0ce812b0e2afb03a3e9b3d139045', 'stall-close-handler'],
  ['zoned', 'config_stall', 0x080d7540, 326, 'e1a043b5fe7168dd39be9a85aa9c1c84b372925f21205d9dc22a34ce0e7a9b2a', 'stall-config-core'],
  ['zoned', 'close_stall', 0x080d8ca8, 679, '24980f0759a0207fd5a456e25e7e15495addf0ea2609a8b89f86d87010b7b8a3', 'stall-close-core'],
  ['zoned', 'process_buy_item_stall', 0x080d94b8, 818, '9ab2bd5a500796a6c95cb31b718d3cff2e6b4b3b41f5f6a03fdb2bf0918dfade', 'stall-buy-core'],
  ['zoned', 'process_select_shopitem_stall', 0x080d83a8, 505, '2be5cbadf0fbee47ae960419ab27ddc7ea75487f3a5573ab17547984443245c5', 'stall-select-core'],
  ['zoned', 'adjust_buy_num_get_itemins_stall', 0x080d85a4, 387, '2447ff837df5e98d2821363966c38c843fbd045ef5dbf7370c75e9e0ba6dd66a', 'stall-quantity-core'],
  ['zoned', 'decrease_stall_stock_stackable', 0x080d8728, 250, 'af617fe70fff6ff288f81ab1d9fc8c63583e9978017edeb544a8ee3f67ee6b54', 'stall-stack-decrement'],
  ['zoned', 'delete_stall_stock', 0x080d8920, 387, 'a7aa41874c25a0d94581c95de424be5baf3a01e477e6bf74f5881bd2aca806b3', 'stall-stock-delete'],
  ['zoned', 'check_stall_sold_out', 0x080d8c28, 127, '814195959c0cc1c839a71846cd042bdac453fcd550b2f7ed5887780e9267c018', 'stall-sold-out-check'],
  ['zoned', 'DoUpOpenTrade', 0x080efbd4, 562, 'a5f357f82775359b9bb84b5dd547d38711c8c1f61899214fbad12145ce79dbef', 'trade-open-handler'],
  ['zoned', 'DoUpFixTrade', 0x080efe08, 130, 'b4eb372fce32630f65a2b5db7776a7b0d5546df4ea61b7a7e75811c86df843fd', 'trade-fix-handler'],
  ['zoned', 'DoUpCloseTrade', 0x080efe8c, 981, '586ce85c49ddbb989149e2362693201ae954affe05a3967f98435263aebdcbfe', 'trade-confirm-cancel-handler'],
  ['zoned', 'DoUpOpenGive', 0x080ef7a4, 485, 'e1ff5243149baca096704eca3811bc6366ac7b256246245ebff9a7e8744d7286', 'give-open-handler'],
  ['zoned', 'DoUpGiveItem', 0x080ef9bc, 536, 'af1ea0494403cbb8fa75544df25a8af76589bd18d938c7fc09e942e437ae6468', 'give-commit-handler'],
  ['zoned', 'DoUpCancelGive', 0x080ef6d8, 202, '2b6c5f3b66779c5a0f3a3e875b784995a4e0111829971aba680e63eae288a30b', 'give-cancel-handler'],
  ['zoned', 'start_trade', 0x080f1274, 284, '2e62c6bce62566dba2bf7601b537dd8b1859d40f4ed0cb928b1b21919155aee0', 'trade-start-state-write'],
  ['zoned', 'can_trade_with', 0x080f141c, 115, '1752c7386395853aa0e862539781f9031bc0ae746a706accbff5af90110c1f40', 'trade-precondition'],
  ['zoned', 'send_OpenTrade_both', 0x080f1490, 195, '32970db23bdf5955f75fd384e3fda873e7b91634179cb1c2f237d86000539e0a', 'trade-open-broadcast'],
  ['zoned', 'send_FixTrade', 0x080ef608, 206, '179848b6583326bf37419eae4c118d452e49a2fe703d983483a97ec31fa26b4d', 'trade-fix-broadcast'],
  ['zoned', 'is_trading', 0x080f1390, 83, '11d400b4fd56484c86b364c1f2c6c0e3e64fd171138eccc215ad7c0c334ca94a', 'trade-active-test'],
  ['zoned', 'reset_tradestatus', 0x080f13e4, 56, 'c49142c252e1a04f4418521e5ecfdc1d03cc98105bddc64daa524b0acc3188c8', 'trade-reset-state'],
  ['zoned', 'check_both_slots_for_trade', 0x080f0264, 103, 'ee366db9ccca606024e70b3e0059173b9cff47a9f4a54a25f006a42907c80a4e', 'trade-slot-capacity'],
  ['zoned', 'do_trade', 0x080f0fd0, 478, '3dafc3c573ae2ed8161fb53060bd495dda57d160a84fa97cae5a767f0329790f', 'trade-commit'],
  ['zoned', 'cancel_trade', 0x080f11b0, 194, '24dfd3b2662dcf6996cd172dba3d35816ad1faad0b53816758d2d6bee4263e66', 'trade-cancel'],
  ['zoned', 'terminate_both_player_trading', 0x080f174c, 481, '832520d2a4e48ef42d19f66364f4197c8214043a38589051a8d37cca2dbb691e', 'trade-force-termination'],
  ['zoned', 'cancel_trade_etc', 0x080f1930, 605, '2c07ea1e6847735eb6901aaf749e6a55f5ac96e1d9ef8563e136348f970e6753', 'trade-cross-mode-cancel'],
  ['zoned', 'send_AddTradeItem', 0x080f1554, 369, 'd1ae2e98ab27d8c8937e09e99873afbbff66f86eb9bfd7f28bec5c46c695185f', 'trade-add-item-frame'],
  ['zoned', 'send_DeleteTradeItem', 0x080f16c8, 132, 'f3f3d1cf0c2d205d14316a4945672d37f4c59bcabda164cbca3308c8da03f8ea', 'trade-delete-item-frame'],
  ['zoned', 'DoUpGayaxMail', 0x08075324, 403, '8e2fbbd59df9e64265284f927ff8f503bef9f70e3350cfd282acda0c3ac15330', 'mail-zoned-forward'],
  ['zoned', 'DoUpGayaxGuildMail', 0x080754b8, 279, '48c1b2f669c2bac76715f400fe60ad0f477bfdb72adeaa54cda3538e72f7976a', 'guild-mail-zoned-forward'],
  ['zoned', 'GDoUpGayaxMailRejection', 0x080756f0, 141, '8d418f3cc3da7203b3b80d5e4f4743de38f146fdd0721810988c388b58e2446d', 'mail-rejection-downlink'],
].map(([process, symbol, address, size, sha256, role]) =>
  Object.freeze({ process, symbol, address, size, sha256, role }),
));

export const ROUTE_PINS = Object.freeze([
  ['gamed', '0xa007', 'DoUpChannelMsg'],
  ['gamed', '0xa009', 'DoUpCreateGroup2'],
  ['gamed', '0xa00a', 'DoUpJoinGroup2'],
  ['gamed', '0xa00b', 'DoUpDisbandGroup2'],
  ['gamed', '0xa00f', 'DoUpGroupPartyFlag'],
  ['gamed', '0xa01c', 'DoUpGetFriendList2'],
  ['gamed', '0xa020', 'DoUpAddToFriend'],
  ['gamed', '0xa022', 'DoUpDelFromFriend'],
  ['gamed', '0xa025', 'DoUpGroupLootFlag'],
  ['gamed', '0xa030', 'DoUpMakeGuild'],
  ['gamed', '0xa032', 'DoUpGuildMemberTitle'],
  ['gamed', '0xa035', 'DoUpGuildBoard'],
  ['gamed', '0xa037', 'DoUpInviteGuildMember'],
  ['gamed', '0xa039', 'DoUpAcceptGuildMember97'],
  ['gamed', '0xa03e', 'DoUpDisbandGuildMember'],
  ['gamed', '0xa045', 'DoUpDeleteCharGuildMember'],
  ['gamed', '0xa046', 'DoUpInputEmblem'],
  ['gamed', '0xa064', 'DoUpAddDelIgnore'],
  ['gamed', '0xa068', 'DoUpDelFromFriend2'],
  ['gamed', '0xa06e', 'DoUpAddToFriend2'],
  ['gamed', '0xa072', 'DoUpAddDelIgnore2'],
  ['gamed', '0xa079', 'DoUpChannelFilterConfig'],
  ['gamed', '0xa07d', 'DoUpGayaxMail'],
  ['gamed', '0xa07f', 'DoUpChannelMsg2'],
  ['gamed', '0xa082', 'DoUpMakeGuild97'],
  ['gamed', '0xa087', 'DoUpInviteGuildMember97'],
  ['gamed', '0xa095', 'DoUpGayaxGuildMail'],
  ['gamed', '0xa097', 'DoUpGayaxMailRejection'],
  ['zoned', '0x8004', 'DoUpChannelMsg'],
  ['zoned', '0x8010', 'DoUpInvite2'],
  ['zoned', '0x8034', 'DoUpGiveItem'],
  ['zoned', '0x8035', 'DoUpFixTrade'],
  ['zoned', '0x8036', 'DoUpCloseTrade'],
  ['zoned', '0x8037', 'DoUpOpenTrade'],
  ['zoned', '0x8041', 'DoUpCancelGive'],
  ['zoned', '0x8100', 'DoUpAccept2'],
  ['zoned', '0x8101', 'DoUpDisband'],
  ['zoned', '0x8106', 'DoUpRejectInvite'],
  ['zoned', '0x810e', 'DoUpOpenGive'],
  ['zoned', '0x8300', 'DoUpAutoParty'],
  ['zoned', '0x8301', 'DoUpFindParty2'],
  ['zoned', '0x8304', 'DoUpGetFriendList'],
  ['zoned', '0x8305', 'DoUpAddToFriend'],
  ['zoned', '0x8306', 'DoUpDelFromFriend'],
  ['zoned', '0x830f', 'DoUpMakeGuild'],
  ['zoned', '0x8310', 'DoUpGuildMemberTitle'],
  ['zoned', '0x8312', 'DoUpGuildBoard'],
  ['zoned', '0x8313', 'DoUpInviteGuildMember'],
  ['zoned', '0x8314', 'DoUpAcceptGuildMember'],
  ['zoned', '0x8315', 'DoUpDisbandGuildMember'],
  ['zoned', '0x8317', 'DoUpInputEmblem'],
  ['zoned', '0x8339', 'DoUpOpenStall'],
  ['zoned', '0x833a', 'DoUpCancelStall'],
  ['zoned', '0x833b', 'DoUpConfigStall'],
  ['zoned', '0x833c', 'DoUpCloseStall'],
  ['zoned', '0x833d', 'DoUpOpenStall2'],
  ['zoned', '0x833e', 'DoUpAddToFriend2'],
  ['zoned', '0x833f', 'DoUpDelFromFriend2'],
  ['zoned', '0x8340', 'DoUpAddDelIgnore'],
  ['zoned', '0x8347', 'DoUpAddDelIgnore2'],
  ['zoned', '0x8349', 'DoUpChannelFilterConfig'],
  ['zoned', '0x8350', 'DoUpCheckI18NStall'],
  ['zoned', '0x8351', 'DoUpCheckI18NParty'],
  ['zoned', '0x8372', 'DoUpGayaxMail'],
  ['zoned', '0x8373', 'DoUpChannelMsg2'],
  ['zoned', '0x8374', 'DoUpCheckI18NChannelMsg'],
  ['zoned', '0x8377', 'DoUpCheckI18NGuild'],
  ['zoned', '0x8378', 'DoUpMakeGuild97'],
  ['zoned', '0x8379', 'DoUpInviteGuildMember97'],
  ['zoned', '0x8383', 'DoUpGayaxGuildMail'],
].map(([process, opcode, handler]) =>
  Object.freeze({ process, opcode, handler }),
));

export const RTTI_PINS = Object.freeze([
  ['t_FriendList', 458, [
    'FriendName:(86,587)=ar(9,33);0;17;(80,45),64,3456',
    'Flag:(86,588)=ar(9,33);0;17;(82,4),3520,144',
  ]],
  ['t_FriendList2', 360, [
    'Order:(82,4),64,8',
    'FriendName:(86,591)=ar(9,33);0;9;(80,151),72,2720',
    'Flag:(86,5),2792,80',
  ]],
  ['t_IgnoreList', 490, [
    'IgnoreName:(86,610)=ar(9,33);0;19;(80,45),64,3840',
    'Config:(82,4),3904,8',
  ]],
  ['t_IgnoreList2', 350, [
    'Order:(82,4),64,8',
    'IgnoreName:(86,591),72,2720',
    'Config:(82,4),2792,8',
  ]],
  ['t_UpAddToFriend', 34, ['FriendName:(80,45),64,192', 'FriendSpawnId:(82,1),256,16']],
  ['t_UpAddToFriend2', 44, ['FriendName:(80,151),64,272', 'FriendSpawnId:(82,1),336,16']],
  ['t_UpAddDelIgnore', 34, ['IgnoreName:(80,45),64,192', 'bAdd:(82,4),256,8', 'Config:(82,4),264,8']],
  ['t_UpAddDelIgnore2', 44, ['IgnoreName:(80,151),64,272', 'bAdd:(82,4),336,8', 'Config:(82,4),344,8']],
  ['t_AddDelIgnore', 34, ['IgnoreName:(80,45),64,192', 'bSuccess:(82,4),256,8', 'bAdd:(82,4),264,8']],
  ['t_ChannelMsg', 462, ['Len:(82,1),112,16', 'Msg:(86,38)=ar(9,33);0;421;(82,4),320,3376']],
  ['t_ChannelMsg2', 464, ['IsSourceNameUnicode:(82,4),400,8', 'Msg:(86,41)=ar(9,33);0;411;(82,4),408,3296']],
  ['t_UpChannelMsg', 464, ['Len:(82,1),128,16', 'TargetName:(80,45),144,192', 'Msg:(86,38),336,3376']],
  ['t_UpChannelMsg2', 464, ['Len:(82,1),128,16', 'TargetName:(80,151),144,272', 'Msg:(86,41),416,3296']],
  ['t_ChannelFilterConfig', 14, ['General:(82,4),80,8', 'Party:(82,4),88,8', 'Guild:(82,4),96,8', 'Nation:(82,4),104,8']],
  ['t_GUpChannelFilterConfig', 16, ['CharID:(82,2),64,32', 'Party:(82,4),96,8', 'Guild:(82,4),104,8', 'Nation:(82,4),112,8']],
  ['t_UpGayaxMail', 444, ['EMailAddress:(86,1100)=ar(9,33);0;81;(82,4),0,656', 'Subject:(86,1101)=ar(9,33);0;49;(82,4),752,400', 'Body:(86,1102)=ar(9,33);0;299;(82,4),1152,2400']],
  ['t_UpGayaxGuildMail', 394, ['ReceiverGuildName:(80,151),80,272', 'Subject:(86,1101),352,400', 'Body:(86,1102),752,2400']],
  ['t_GUpGayaxMailRejection', 20, ['UID:(82,2),64,32', 'CharID:(82,2),96,32', 'OnOff:(0,1),128,32']],
  ['t_UpMakeGuild', 40, ['Flag:(82,2),64,32', 'GuildName:(80,45),96,192', 'codepage:(82,2),288,32']],
  ['t_UpMakeGuild97', 76, ['NativeGuildName:(80,45),96,192', 'UnicodeGuildName:(80,151),288,272', 'codepage:(82,2),576,32']],
  ['t_MakeGuild', 272, ['GuildName:(80,45),64,192', 'MasterCharID:(82,2),256,32', 'MemberName:(86,443),352,1536']],
  ['t_MakeGuild97', 364, ['GuildName:(80,151),64,272', 'MasterCharID:(82,2),352,32', 'MemberName:(86,446),448,2176']],
  ['t_UpGuildMemberTitle', 10, ['MemberID:(82,4),64,8', 'Title:(82,4),72,8']],
  ['t_UpGuildBoard', 136, ['Board:(80,63),64,1024']],
  ['t_UpAcceptGuildMember', 16, ['InviterCharID:(82,2),64,32', 'YesNo:(82,1),96,16']],
  ['t_UpDisbandGuildMember', 10, ['MemberID:(82,4),64,8', 'SelfDisband:(82,4),72,8']],
  ['t_UpInputEmblem', 138, ['Data:(80,63),64,1024', 'Code:(82,1),1088,16']],
  ['t_UpInvite', 10, ['SpawnId:(82,1),64,16']],
  ['t_UpAccept', 12, ['SpawnId:(82,1),64,16', 'Status:(82,4),80,8']],
  ['t_UpDisband', 12, ['MemberId:(0,1),64,32']],
  ['t_Invite', 58, ['TargetName:(80,45),80,192', 'InviterName:(80,45),272,192']],
  ['t_Invite2', 78, ['TargetName:(80,151),80,272', 'InviterName:(80,151),352,272']],
  ['t_FoundPartyList2', 456, ['PartyName:(86,551)=ar(9,33);0;7;(86,552)=ar(9,33);0;47;(82,4),64,3072', 'NrMember:(86,175),3456,64']],
  ['t_PlayerGroup2', 248, ['GroupId:(82,2),64,32', 'GroupMemberId:(80,96),224,224', 'GroupMemberName:(86,149),448,1344', 'GroupMemberPerHp:(80,99),1792,112']],
  ['t_GUpCreateGroup', 20, ['CharID:(80,22),64,64', 'PartyFlag:(82,1),128,16']],
  ['t_GUpJoinGroup', 16, ['GroupID:(82,2),64,32', 'CharID:(82,2),96,32']],
  ['t_GUpDisbandGroup', 16, ['GroupID:(82,2),64,32', 'CharID:(82,2),96,32']],
  ['t_GUpGroupPartyFlag', 16, ['GroupID:(82,2),64,32', 'PartyFlag:(82,1),96,16']],
  ['t_GUpGroupLootFlag', 20, ['GroupID:(82,2),64,32', 'CharID:(82,2),96,32', 'Random:(82,4),128,8']],
  ['t_UpOpenStall', 72, ['StallName:(80,45),64,192', 'UnitPrice:(80,208),256,320']],
  ['t_UpOpenStall2', 88, ['StallName:(86,27),64,320', 'UnitPrice:(80,208),384,320']],
  ['t_OpenStall', 52, ['Code:(82,4),64,8', 'pad:(86,98),72,24', 'UnitPrice:(80,208),96,320']],
  ['t_ConfigStall', 10, ['CarrySlotNo:(82,4),64,8', 'Retry:(82,4),72,8']],
  ['t_CloseStall', 10, ['Code:(82,4),64,8']],
  ['t_UpOpenTrade', 12, ['HostId:(82,1),64,16', 'HosteeId:(82,1),80,16']],
  ['t_OpenTrade', 14, ['ResultCode:(82,4),64,8', 'HostId:(82,1),80,16', 'HosteeId:(82,1),96,16']],
  ['t_UpFixTrade', 10, ['SpawnId:(82,1),64,16']],
  ['t_FixTrade', 12, ['SpawnId:(82,1),64,16', 'FixStatus:(82,1),80,16']],
  ['t_UpCloseTrade', 12, ['SpawnId:(82,1),64,16', 'Code:(82,1),80,16']],
  ['t_CloseTrade', 14, ['HostId:(82,1),64,16', 'HosteeId:(82,1),80,16', 'Code:(82,4),96,8']],
  ['t_AddTradeItem', 28, ['HostId:(82,1),64,16', 'HosteeId:(82,1),80,16', 'SlotNo:(82,4),96,8', 'ItemId:(82,2),128,32', 'NumStack:(82,1),192,16']],
  ['t_AddTradeItem2', 64, ['HostId:(82,1),64,16', 'HosteeId:(82,1),80,16', 'ItemId:(82,2),96,32', 'SlotNo:(82,4),160,8', 'art_id:(80,39),208,128']],
  ['t_DeleteTradeItem', 14, ['HostId:(82,1),64,16', 'HosteeId:(82,1),80,16', 'SlotNo:(82,4),96,8']],
  ['t_TradeOtherMoney', 24, ['Plat:(82,2),64,32', 'Gold:(82,2),96,32', 'Silv:(82,2),128,32', 'Copp:(82,2),160,32']],
].map(([name, size, anchors]) => Object.freeze({ name, size, anchors })));

export const SQL_EXPECTATIONS = Object.freeze({
  required: [
    'from ICharFriends where ServerID=%u and CharID=%lu',
    'replace into ICharFriends set ServerID=%u,CharID=%lu',
    'replace into ICharIgnore set ServerID=%u,CharID=%lu,Config=%d',
    'update ICharIgnore set Config=%d where ServerID=%u and CharID=%lu',
    'select count(*) from Guild where ServerID=%u',
    'insert into Guild set ServerID=%u,GuildID=%hu,nativename="%s",engname=binary(%s),EmblemID=%lu,MasterCharID=%lu',
    'update Guild set EmblemID=%lu,MasterCharID=%lu',
    'delete from Guild where ServerID=%u and GuildID=%hu',
    "update IChar set GuildID=%d,GuildMemberID=%d,GuildTitle=%d",
    "update IChar set GuildMemo='%s'",
    'update IChar set GuildID=0,GuildMemberID=0,GuildTitle=0',
    'replace into GuildEmblem set ServerID=%u, GuildID=%hu, EmblemID=%hu, data=0x',
    'delete from GuildEmblem where ServerID=%u and GuildID=%hu',
    'SELECT RejectMail FROM PlayerMail WHERE UID = %lu',
    "INSERT INTO PlayerMail VALUES(%lu, 0, 'accept')",
    "INSERT INTO PlayerMail VALUES(%lu, 0, 'reject')",
    "UPDATE PlayerMail set RejectMail = 'reject' WHERE UID = %lu",
    "UPDATE PlayerMail set RejectMail = 'accept' WHERE UID = %lu",
    'SELECT NumOfMails FROM PlayerMail WHERE UID = %lu',
    "INSERT INTO PlayerMail VALUES(%lu, 1, 'accept')",
    'UPDATE PlayerMail set NumOfMails = (NumOfMails + 1) WHERE UID = %lu',
    'UPDATE PlayerMail set NumOfMails = 0 WHERE UID = %lu',
  ],
  forbiddenSqlPatterns: [
    /from\s+FriendList\b/iu,
    /from\s+IgnoreList\b/iu,
    /from\s+(?:Auction|Merchant)\b/iu,
  ],
  expectedTables: [
    'FriendList',
    'Guild',
    'GuildEmblem',
    'IChar',
    'ICharFriends',
    'ICharIgnore',
    'IgnoreList',
    'PlayerCorpse',
  ],
  absentTables: ['PlayerMail', 'Account', 'Auction', 'Merchant'],
  tableCount: 47,
  allTables: [
    'Appeal',
    'CertifiedUID',
    'FriendList',
    'Guild',
    'GuildEmblem',
    'IChar',
    'ICharBuff',
    'ICharEquipCarryBank',
    'ICharFaction',
    'ICharFriends',
    'ICharHeldItem',
    'ICharIgnore',
    'ICharItem',
    'ICharLog',
    'ICharQuest',
    'ICharRecast',
    'ICharShortcut',
    'ICharSkill',
    'ICharSpellBook',
    'IgnoreList',
    'LastChar',
    'PlayerCorpse',
    'PlayerCorpseEquipCarry',
    'PlayerCorpseItem',
    'Realm',
    'UIConfig',
    'UIConfigOthers',
    'ak_guild_rank',
    'ak_rank',
    'char_list',
    'level_def',
    'money_ak_rank',
    'money_te_rank',
    'money_un_rank',
    'money_yo_rank',
    'skill_def',
    'te_guild_rank',
    'te_rank',
    'un_guild_rank',
    'un_rank',
    'warlevel_def',
    'warpoint_ak_rank',
    'warpoint_te_rank',
    'warpoint_un_rank',
    'warpoint_yo_rank',
    'yo_guild_rank',
    'yo_rank',
  ],
});

export const BINARY_ANCHORS = Object.freeze([
  ['gamed', 'find_empty_friend_idx', 0, '837dfc117e02', 'friend-loop-allows-0-through-17'],
  ['gamed', 'find_empty_ignore_idx', 0, '837dfc137e02', 'ignore-loop-allows-0-through-19'],
  ['gamed', 'DoUpAddDelIgnore', 0, '80782401', 'ignore-add-compares-bAdd-to-one'],
  ['gamed', 'DoUpAddDelIgnore', 0, '837db0137e22', 'ignore-delete-scan-allows-0-through-19'],
  ['gamed', 'DoUpAddDelIgnore', 0, '837db01475', 'ignore-delete-success-sentinel-is-20'],
  ['gamed', 'DoUpGayaxMailRejection', 0, '83781001740c8b450c83781002', 'mail-rejection-only-accepts-one-or-two'],
  ['gamed', 'add_group_member', 0, 'c745fc0200000090837dfc077e02', 'party-slots-2-through-7-observed'],
  ['gamed', 'add_group_member', 0, '837dfc08750a', 'party-full-at-index-8'],
  ['gamed', 'DoUpDisbandGroup2', 0, '83f8017f23', 'party-disband-destroys-at-one-or-fewer'],
  ['gamed', 'DoUpGroupLootFlag', 0, '8a4010884266', 'party-loot-random-writes-group-plus-0x66'],
  ['gamed', 'DoUpChannelFilterConfig', 0, '83ca2088', 'gamed-channel-filter-party-bit-0x20'],
  ['gamed', 'DoUpChannelFilterConfig', 0, '83ca1088', 'gamed-channel-filter-guild-bit-0x10'],
  ['gamed', 'DoUpChannelFilterConfig', 0, '83ca0888', 'gamed-channel-filter-nation-bit-0x08'],
  ['gamed', 'alloc_new_memberid', 0, '807860f9760d', 'guild-allocation-rejects-above-249-members'],
  ['gamed', 'alloc_new_memberid', 0, '817df4f90000007e03', 'guild-member-id-loop-0-through-249'],
  ['gamed', 'DoUpGuildBoard', 0, '837df47f7e07', 'guild-board-clamps-to-127-bytes'],
  ['zoned', 'DoUpChannelMsg', 0, '66817810a6017608', 'legacy-channel-length-rejects-above-422'],
  ['zoned', 'DoUpChannelMsg2', 0, '668178109c017608', 'unicode-channel-length-rejects-above-412'],
  ['zoned', 'DoUpChannelFilterConfig', 0, '8b520e81ca008000006689500e', 'zoned-channel-filter-general-branch-writes-spawn-plus-0x0e'],
  ['zoned', 'DoUpChannelFilterConfig', 0, '008000006689500e', 'zoned-channel-filter-general-bit-0x8000'],
  ['zoned', 'DoUpChannelFilterConfig', 0, '004000006689500e', 'zoned-channel-filter-party-bit-0x4000'],
  ['zoned', 'DoUpChannelFilterConfig', 0, '002000006689500e', 'zoned-channel-filter-guild-bit-0x2000'],
  ['zoned', 'DoUpChannelFilterConfig', 0, '001000006689500e', 'zoned-channel-filter-nation-bit-0x1000'],
  ['zoned', 'start_trade', 0, 'c6809500000001', 'trade-start-writes-state-one'],
  ['zoned', 'DoUpFixTrade', 0, 'c6809500000002', 'trade-fix-writes-state-two'],
  ['zoned', 'DoUpCloseTrade', 0, 'c6809500000003', 'trade-confirm-writes-state-three'],
  ['zoned', 'can_trade_with', 0, '83e01085c07408b801000000', 'trade-precondition-target-flag-returns-one'],
  ['zoned', 'can_trade_with', 0, '83e01085c07408b802000000', 'trade-precondition-self-flag-returns-two'],
  ['zoned', 'can_trade_with', 0, '83b8840100000275288b450883b888010000017514', 'trade-precondition-state-pair-two-one'],
  ['zoned', 'can_trade_with', 0, 'b803000000eb0f', 'trade-precondition-valid-returns-three'],
  ['zoned', 'DoUpFixTrade', 0, 'c6809500000002', 'trade-fix-state-write-independent-of-prior-two-three'],
  ['zoned', 'process_buy_item_stall', 0, '6a086a03ffb570ffffff6a02', 'stall-success-db-log-action-3-cause-8'],
  ['zoned', 'process_buy_item_stall', 0, '6a096a04ffb570ffffff6a02', 'stall-failure-db-log-action-4-cause-9'],
].map(([process, symbol, offset, hex, label]) =>
  Object.freeze({ process, symbol, offset, hex, label }),
));

export const RESIDUALS = Object.freeze([
  {
    id: 'E157-R01',
    status: 'open',
    level: 'C',
    item: '实时 MySQL 事务、并发、缓存竞态与失败注入',
    boundary:
      '仅静态闭合 SQL 文本、调用顺序和返回码；未执行真实数据库、行锁或并发交易。',
  },
  {
    id: 'E157-R02',
    status: 'open',
    level: 'C',
    item: '外部 sendmail、真实收件箱与跨服投递',
    boundary:
      'mailer_open/mailer_close 仅确认 popen("/usr/lib/sendmail -t -oi","w")/pclose；未运行外部 MTA 或真实邮件链路。',
  },
  {
    id: 'E157-R03',
    status: 'open',
    level: 'B',
    item: 'Character/Account/PlayerMail 运行库 DDL 闭包',
    boundary:
      'CharDev.sql 仅含 47 表且不含 Account/PlayerMail；SQL 文本已由二进制闭合，但对应库的真实 DDL/索引仍需从生产库导出。',
  },
  {
    id: 'E157-R04',
    status: 'open',
    level: 'B',
    item: '好友/黑名单 RTTI、循环与 DDL 槽位 ABI 不一致',
    boundary:
      '好友扫描/持久化只覆盖 0..17（18 槽），RTTI 同时含 18 槽 t_FriendList 与 10 槽 t_FriendList2，而 ICharFriends DDL 提供 Fr01..Fr20；黑名单扫描覆盖 0..19（20 槽），DDL 提供 Ig01..Ig20，RTTI 同时含 20 槽 t_IgnoreList 与 10 槽 t_IgnoreList2。保留原版差异，不归一化为新协议。',
  },
  {
    id: 'E157-R05',
    status: 'open',
    level: 'B',
    item: '聊天频道类别名和客户端本地显示语义',
    boundary:
      '已闭合长度上限、过滤位和服务端处理器路由；频道数值到 UI 文案/颜色/音效的完整映射仍需客户端运行态互证。',
  },
  {
    id: 'E157-R06',
    status: 'open',
    level: 'C',
    item: 'Guild 跨服广播、离线成员、重连竞态与长时一致性修复',
    boundary:
      '已闭合会员上限、标题/公告门槛、邀请/接受/解散/离线删除与一致性检查函数；未验证多 gamed/zoned 在线并发和故障恢复。',
  },
  {
    id: 'E157-R07',
    status: 'open',
    level: 'B',
    item: '组队邀请超时、自动组队搜索和跨区组队',
    boundary:
      '已闭合创建/加入/退出/flags/8 人容量；邀请请求衰减、自动组队匹配全条件与跨 zone 组队仍是一项专门追踪面。',
  },
  {
    id: 'E157-R08',
    status: 'open',
    level: 'C',
    item: '摊位并发买卖、库存数据库事务、物品实例与防复制',
    boundary:
      '已闭合 10 价槽、选择/数量/扣库存/售罄/购买成功失败日志锚点；未运行多买家竞拍、崩溃恢复或库存复制测试。',
  },
  {
    id: 'E157-R09',
    status: 'open',
    level: 'B',
    item: '交易/赠予双端网络时序与断线回滚',
    boundary:
      '已闭合 0/1/2/3 交易状态、确认双三握手、双槽校验、提交/取消与重量刷新；未抓真实双客户端帧并注入丢包/断线。',
  },
  {
    id: 'E157-R10',
    status: 'open',
    level: 'B',
    item: '客户端社交菜单、快捷键、分页与错误提示映射',
    boundary:
      '服务端/协议字段和下行构造已定位；客户端 UI 菜单、翻页、右键/快捷键与错误文本成品映射未在本轮动态验证。',
  },
  {
    id: 'E157-R11',
    status: 'open',
    level: 'D',
    item: 'Web 正向实现与端到端运行态 1:1 对拍',
    boundary:
      '本轮只读契约证据，不修改 Web 产品代码；必须由正向 worker 按本契约接线后再做浏览器/双端黄金回放。',
  },
]);

export const ELF_BASE = 0x08048000;

export const ELF_BINARY_PINS = Object.freeze({
  gamed: Object.freeze({
    header: Object.freeze({
      entry: 0x08049e00,
      programHeaderOffset: 52,
      sectionHeaderOffset: 1_376_536,
      programHeaderEntrySize: 32,
      programHeaderCount: 6,
      sectionHeaderEntrySize: 40,
      sectionHeaderCount: 29,
      sectionNameIndex: 26,
    }),
    sections: Object.freeze([
      Object.freeze({ name: '.text', type: 1, address: 0x08049e00, offset: 0x1e00, size: 231_456, entrySize: 0, sha256: '4d420c67f45a28b0fc95a18b85913b47d45a38c66279e6c5f2bd4b98c157ce28' }),
      Object.freeze({ name: '.rodata', type: 1, address: 0x08082640, offset: 0x3a640, size: 57_442, entrySize: 0, sha256: '28f3dd26d3d0f7f5916ede75865f40629eced9f9b862ebae776e538f83923102' }),
      Object.freeze({ name: '.data', type: 1, address: 0x08091000, offset: 0x49000, size: 93_024, entrySize: 0, sha256: '8e23a23da6731c91c1d92c3b360c7fdf9e5e1db2cded81a2209d4666e5ff884e' }),
      Object.freeze({ name: '.stab', type: 1, address: 0, offset: 0x5fe40, size: 258_576, entrySize: 12, sha256: '58e67eaadf1542485c5c7504e4419ac27a82dd15f8f71a36e8f0d540ec857d3b' }),
      Object.freeze({ name: '.stabstr', type: 3, address: 0, offset: 0x9f050, size: 720_324, entrySize: 0, sha256: 'd12a14ef590fb014b5c07cfb8586fb10b9c8fead657f55e24b6d9f2504cc002c' }),
      Object.freeze({ name: '.shstrtab', type: 3, address: 0, offset: 0x150039, size: 222, entrySize: 0, sha256: '3f8b42fc4278e523215145b23be7a29d3f67d45049f28c60fd78b43d37dccd53' }),
      Object.freeze({ name: '.symtab', type: 2, address: 0, offset: 0x1505a0, size: 23_600, entrySize: 16, sha256: '387aa4c46fe04bc8afc6ad4b5795df41ee2fa05a674b4065356d28a6e807ac51' }),
      Object.freeze({ name: '.strtab', type: 3, address: 0, offset: 0x1561d0, size: 23_812, entrySize: 0, sha256: 'ce466c73bc26ef6ea5e8ec91fc8e7aeb9e0bd1ee8c2b0e205b984ada22c29e22' }),
    ]),
  }),
  zoned: Object.freeze({
    header: Object.freeze({
      entry: 0x0804a250,
      programHeaderOffset: 52,
      sectionHeaderOffset: 3_246_152,
      programHeaderEntrySize: 32,
      programHeaderCount: 6,
      sectionHeaderEntrySize: 40,
      sectionHeaderCount: 29,
      sectionNameIndex: 26,
    }),
    sections: Object.freeze([
      Object.freeze({ name: '.text', type: 1, address: 0x0804a250, offset: 0x2250, size: 1_004_384, entrySize: 0, sha256: '37b1797a06fb8c1fb2583896cbb94b30ad6b8efe806d1dd0d3130111e38b2e2f' }),
      Object.freeze({ name: '.rodata', type: 1, address: 0x0813f5e0, offset: 0xf75e0, size: 159_490, entrySize: 0, sha256: 'b8f1acfe535d605288380728e2659b4a8d6f2af6f8fd902b2f855a0db03c1ca7' }),
      Object.freeze({ name: '.data', type: 1, address: 0x08167000, offset: 0x11f000, size: 77_472, entrySize: 0, sha256: '76137eb6ffe1dd7b13c6788040d32239533cfbf4eeecbde71139010e674f80cd' }),
      Object.freeze({ name: '.stab', type: 1, address: 0, offset: 0x1321c0, size: 1_134_036, entrySize: 12, sha256: 'c1cea722f73997031991c550c023a2d4d37e9d8bb8f5e781ae4bcd33a7110d39' }),
      Object.freeze({ name: '.stabstr', type: 3, address: 0, offset: 0x246f94, size: 849_598, entrySize: 0, sha256: '01ed33db1b79614200c46aa8a356bc38fc56a1491f59455ba9121e16b4b98c0e' }),
      Object.freeze({ name: '.shstrtab', type: 3, address: 0, offset: 0x318768, size: 222, entrySize: 0, sha256: '3f8b42fc4278e523215145b23be7a29d3f67d45049f28c60fd78b43d37dccd53' }),
      Object.freeze({ name: '.symtab', type: 2, address: 0, offset: 0x318cd0, size: 61_792, entrySize: 16, sha256: '069571b229df377700c34335316db2f0cf966cd39041be04a120c5d79600f66c' }),
      Object.freeze({ name: '.strtab', type: 3, address: 0, offset: 0x327e30, size: 71_719, entrySize: 0, sha256: 'd4834d9f393994565710adbd71d179bd62a9825a17e6e6bf192f7ee006119891' }),
    ]),
  }),
});

export const CLIENT_PE_PINS = Object.freeze({
  peOffset: 0x148,
  machine: 0x014c,
  sectionCount: 5,
  optionalMagic: 0x10b,
  imageBase: 0x00400000,
  entryRva: 0x00195bd0,
  sections: Object.freeze([
    Object.freeze({ name: '.text', virtualSize: 0x26c962, virtualAddress: 0x1000, rawSize: 0x26d000, rawOffset: 0x1000, sha256: '20329a5dc5f17011d95a4ad85d8aebcc904eedc89989a193f3b009a6d3b16826' }),
    Object.freeze({ name: '.rdata', virtualSize: 0x180e82, virtualAddress: 0x26e000, rawSize: 0x181000, rawOffset: 0x26e000, sha256: '0631f9fb9d752e781997bcb2fac2f956b12116c6f9be485134cf585d959ead73' }),
    Object.freeze({ name: '.data', virtualSize: 0xd4914, virtualAddress: 0x3ef000, rawSize: 0x26000, rawOffset: 0x3ef000, sha256: '9792b183f6f7832a2a751033a5c081750f51cf0cc1fa8664887981bd90dee0cd' }),
    Object.freeze({ name: '.data1', virtualSize: 0x920, virtualAddress: 0x4c4000, rawSize: 0x1000, rawOffset: 0x415000, sha256: '2f7b968454b20b9ed084a3116562c086fc9c6c784950558f345a1fd84d68ced6' }),
    Object.freeze({ name: '.rsrc', virtualSize: 0xcf78, virtualAddress: 0x4c5000, rawSize: 0xd000, rawOffset: 0x416000, sha256: '960a1e7517e024b16179ad8ce49fa8f59e72ad080f2df13919a2d6be94ba9ac2' }),
  ]),
});

export const DDL_COLUMN_PINS = Object.freeze([
  Object.freeze({
    table: 'Guild',
    exact: true,
    columns: Object.freeze([
      'GuildID', 'AllianceID', 'nativename', 'engname', 'EmblemID',
      'MasterCharID', 'Point', 'Ranking', 'NumMember', 'NumAccount',
      'Board', 'Assets', 'TaxRate', 'codepage', 'ServerID',
    ]),
  }),
  Object.freeze({
    table: 'GuildEmblem',
    exact: true,
    columns: Object.freeze(['GuildID', 'EmblemID', 'data', 'ServerID']),
  }),
  Object.freeze({
    table: 'IChar',
    exact: false,
    columns: Object.freeze(['GuildID', 'GuildMemberID', 'GuildTitle', 'GuildMemo']),
  }),
  Object.freeze({
    table: 'ICharFriends',
    exact: true,
    columns: Object.freeze([
      'CharID',
      ...Array.from({ length: 20 }, (_, index) =>
        `Fr${String(index + 1).padStart(2, '0')}`),
      'ServerID',
    ]),
  }),
  Object.freeze({
    table: 'ICharIgnore',
    exact: true,
    columns: Object.freeze([
      'CharID',
      ...Array.from({ length: 20 }, (_, index) =>
        `Ig${String(index + 1).padStart(2, '0')}`),
      'ServerID',
      'Config',
    ]),
  }),
  Object.freeze({
    table: 'PlayerCorpse',
    exact: true,
    columns: Object.freeze([
      'PlayerCorpseId', 'CharID', 'ZoneID', 'x', 'y', 'z', 'time', 'exp',
      'plat', 'gold', 'silver', 'copper', 'race', 'model', 'hHeading',
      'vHeading', 'duration', 'ServerID',
    ]),
  }),
]);

export const CONTRACT_CORRECTIONS = Object.freeze([
  Object.freeze({
    id: 'E157-C01',
    topic: '聊天长度边界',
    detail:
      'zoned DoUpChannelMsg 以 cmp word [packet+0x10],0x1a6 / jbe 保留 <=422；DoUpChannelMsg2 为 <=412。超限直接走错误/返回，不是钳制后继续复制。RTTI 数组长度仍为 421/411，二者不强行归一化。',
  }),
  Object.freeze({
    id: 'E157-C02',
    topic: '频道过滤位与服务端扇出不对称',
    detail:
      'zoned 读 General/Party/Guild/Nation 并写 spawn+0x0e 的 0x8000/0x4000/0x2000/0x1000，随后仅把 Party/Guild/Nation 转发给 gamed；gamed 只写 +0x51f 的 0x20/0x10/0x08，没有 General setter。',
  }),
  Object.freeze({
    id: 'E157-C03',
    topic: '好友与黑名单槽位 ABI',
    detail:
      'find_empty_friend_idx 扫描 0..17，read/save_friendlist 与 process_save_friendlist 使用 18 槽；find_empty_ignore_idx/DoUpAddDelIgnore 扫描 0..19，read/save_ignorelist 使用 20 槽。ICharFriends 与 ICharIgnore DDL 均提供 20 列，t_FriendList2/t_IgnoreList2 却只有 10 槽；保留差异为兼容约束。',
  }),
  Object.freeze({
    id: 'E157-C04',
    topic: '邮件拒收语义',
    detail:
      'DoUpGayaxMailRejection 仅在 packet+0x10 的 OnOff 为 1 或 2 时响应；1=accept 返回码 8，2=reject 返回码 9。无 PlayerMail 行时 can_send_mail_to 插入 accept 并接受发送，不能把缺行当作拒收。',
  }),
  Object.freeze({
    id: 'E157-C05',
    topic: '公会成员上限与标题门槛',
    detail:
      'alloc_new_memberid 在 guild+0x60 为 249 时仍可分配 249，250 直接失败；DoUpGuildBoard 与邀请仅允许 title 1/2，公告复制最多 127 字节。',
  }),
  Object.freeze({
    id: 'E157-C06',
    topic: '组队 8 人容量与销毁条件',
    detail:
      'add_group_member 从索引 2..7 扫描，首二人在 make_group 写入，因此总容量 8；DoUpDisbandGroup2 删除成员后 count_group_member<=1 时发送销毁并删除 group。',
  }),
  Object.freeze({
    id: 'E157-C07',
    topic: '摊位与交易不是拍卖行',
    detail:
      '本轮只发现 P2P 摊位与直接交易协议；Merchant 是 NPC 商店表，未发现 Auction opcode/DDL，不能臆造拍卖系统。t_UpOpenStall2 的 StallName 为 320B；t_AddTradeItem2 同时存在 60B 旧描述与 64B 现行描述，现行字段槽偏移以 64B 结构为准。',
  }),
  Object.freeze({
    id: 'E157-C08',
    topic: '交易状态握手',
    detail:
      '交易状态字节 spawn+0x95 为 0=idle/1=open/2=fixed/3=confirmed；双方各 2 后任一方 confirm 进入 3，只有对方也为 3 时才核对双侧槽并提交；提交/取消/强制终止均回 0。',
  }),
  Object.freeze({
    id: 'E157-C09',
    topic: '外部邮件与数据库 DDL 边界',
    detail:
      'mailer_open/close 确认为 popen("/usr/lib/sendmail -t -oi","w") 与 pclose；CharDev.sql 的 47 表不含 PlayerMail/Account，SQL 文本可静态闭合但不能据此宣称真实邮件或运行时 DDL 已闭合。',
  }),
]);

export class E157Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E157Error';
    this.code = code;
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

function hex32(value) {
  return `0x${(value >>> 0).toString(16).padStart(8, '0')}`;
}

function requireBoolean(value, label) {
  if (typeof value !== 'boolean') {
    throw new TypeError(`${label} must be a boolean`);
  }
  return value;
}

function requireInteger(value, label, minimum = Number.MIN_SAFE_INTEGER, maximum = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`${label} must be an integer in ${minimum}..${maximum}`);
  }
  return value;
}

function requireString(value, label) {
  if (typeof value !== 'string') throw new TypeError(`${label} must be a string`);
  return value;
}

export function resolveFriendSlot(occupied, { capacity = 18 } = {}) {
  if (!Array.isArray(occupied) || occupied.length > capacity) {
    throw new RangeError('occupied must be an array no longer than capacity');
  }
  for (let index = 0; index < capacity; index += 1) {
    if (!occupied[index]) return index;
  }
  return -1;
}

export function evaluateFriendAdd({
  selfName,
  targetName,
  occupied = [],
} = {}) {
  requireString(selfName, 'selfName');
  requireString(targetName, 'targetName');
  if (targetName.length === 0) {
    return { accepted: false, slot: -1, reason: 'empty-target-name' };
  }
  if (selfName === targetName) {
    return { accepted: false, slot: -1, reason: 'self-add-forbidden' };
  }
  if (occupied.includes(targetName)) {
    return { accepted: false, slot: -1, reason: 'duplicate' };
  }
  const slot = resolveFriendSlot(occupied, { capacity: 18 });
  if (slot < 0) return { accepted: false, slot: -1, reason: 'capacity-full' };
  return {
    accepted: true,
    slot,
    reason: slot >= 17 ? 'accepted-abi-tail-slot' : 'accepted',
  };
}

export function evaluateIgnoreToggle({
  mode,
  targetName,
  occupied = [],
} = {}) {
  if (mode !== 'add' && mode !== 'delete') {
    throw new RangeError('mode must be add or delete');
  }
  requireString(targetName, 'targetName');
  if (mode === 'delete') {
    const index = occupied.indexOf(targetName);
    return index >= 0
      ? { accepted: true, slot: index, reason: 'deleted' }
      : { accepted: false, slot: -1, reason: 'not-present' };
  }
  if (targetName.length === 0) {
    return { accepted: false, slot: -1, reason: 'empty-target-name' };
  }
  if (occupied.includes(targetName)) {
    return { accepted: false, slot: -1, reason: 'duplicate' };
  }
  const slot = resolveFriendSlot(occupied, { capacity: 20 });
  if (slot < 0) return { accepted: false, slot: -1, reason: 'capacity-full' };
  return {
    accepted: true,
    slot,
    reason: slot >= 19 ? 'accepted-abi-tail-slot' : 'accepted',
  };
}

export function evaluateChannelLength(kind, length) {
  if (kind !== 'legacy' && kind !== 'unicode') {
    throw new RangeError('channel kind must be legacy or unicode');
  }
  requireInteger(length, 'length', 0, 0xffff);
  const maxAccepted = kind === 'legacy' ? 422 : 412;
  const rttiArrayLength = kind === 'legacy' ? 421 : 411;
  if (length > maxAccepted) {
    return {
      accepted: false,
      reason: 'length-over-maximum',
      maxAccepted,
      rttiArrayLength,
      bytesCopied: 0,
      terminatorBytes: 0,
    };
  }
  return {
    accepted: true,
    reason: 'accepted',
    maxAccepted,
    rttiArrayLength,
    bytesCopied: length,
    terminatorBytes: kind === 'legacy' ? 1 : 2,
  };
}

export function evaluateChannelFilter({
  side,
  existingMask,
  general,
  party,
  guild,
  nation,
} = {}) {
  if (side !== 'zoned' && side !== 'gamed') {
    throw new RangeError('side must be zoned or gamed');
  }
  const values = { party, guild, nation };
  for (const [key, value] of Object.entries(values)) {
    requireBoolean(value, key);
  }
  if (side === 'zoned') {
    requireBoolean(general, 'general');
    requireInteger(existingMask, 'existingMask', 0, 0xffff);
    const operations = [
      [general, 0x8000, 0x7fff],
      [party, 0x4000, 0xbfff],
      [guild, 0x2000, 0xdfff],
      [nation, 0x1000, 0xefff],
    ];
    let mask = existingMask;
    for (const [enabled, setBit, clearMask] of operations) {
      mask = enabled ? mask | setBit : mask & clearMask;
    }
    return { mask: mask & 0xffff, forwarded: { party, guild, nation } };
  }
  requireInteger(existingMask, 'existingMask', 0, 0xff);
  let mask = existingMask;
  const operations = [
    [party, 0x20, 0xdf],
    [guild, 0x10, 0xef],
    [nation, 0x08, 0xf7],
  ];
  for (const [enabled, setBit, clearMask] of operations) {
    mask = enabled ? mask | setBit : mask & clearMask;
  }
  return {
    mask: mask & 0xff,
    ignoredGeneral: general ?? null,
    forwarded: { party, guild, nation },
  };
}

export function evaluateMailRecipient({
  dbError = false,
  rowExists = false,
  rejectMail = 'accept',
} = {}) {
  if (dbError) return { resultCode: 5, accepted: false, insertedDefault: false };
  if (!rowExists) {
    return { resultCode: 0, accepted: true, insertedDefault: true };
  }
  if (rejectMail === 'accept') {
    return { resultCode: 0, accepted: true, insertedDefault: false };
  }
  return { resultCode: 6, accepted: false, insertedDefault: false };
}

export function evaluateMailRejection({
  onOff,
  characterOnline,
  dbError = false,
} = {}) {
  requireBoolean(characterOnline, 'characterOnline');
  if ((onOff !== 1 && onOff !== 2) || !characterOnline) {
    return { responds: false, resultCode: null, rejectMail: null };
  }
  if (dbError) return { responds: true, resultCode: 5, rejectMail: null };
  return {
    responds: true,
    resultCode: onOff === 1 ? 8 : 9,
    rejectMail: onOff === 1 ? 'accept' : 'reject',
  };
}

export function evaluateMailCounter({
  operation,
  exists,
  count = 0,
  dbError = false,
} = {}) {
  if (!['get', 'increase', 'reset'].includes(operation)) {
    throw new RangeError('mail counter operation must be get, increase, or reset');
  }
  requireBoolean(exists, 'exists');
  if (operation === 'get') {
    if (dbError) return { resultCode: 0, count: 0, inserted: false };
    return { resultCode: 0, count: exists ? count : 0, inserted: false };
  }
  if (dbError) {
    return {
      resultCode: 5,
      count: exists ? count : 0,
      inserted: false,
    };
  }
  if (operation === 'increase') {
    return {
      resultCode: 0,
      count: exists ? count + 1 : 1,
      inserted: !exists,
    };
  }
  return { resultCode: 0, count: 0, inserted: !exists };
}

export function createParty({
  firstOnline,
  secondOnline,
  firstAlreadyGrouped,
  secondAlreadyGrouped,
  partyFlag = 0,
  firstCharId,
  secondCharId,
} = {}) {
  for (const [value, label] of [
    [firstOnline, 'firstOnline'],
    [secondOnline, 'secondOnline'],
    [firstAlreadyGrouped, 'firstAlreadyGrouped'],
    [secondAlreadyGrouped, 'secondAlreadyGrouped'],
  ]) {
    requireBoolean(value, label);
  }
  if (!firstOnline || !secondOnline) {
    return { created: false, reason: 'character-not-found', group: null };
  }
  if (firstAlreadyGrouped || secondAlreadyGrouped) {
    return { created: false, reason: 'already-grouped', group: null };
  }
  return {
    created: true,
    reason: 'created',
    group: {
      partyFlag: partyFlag ? 1 : 0,
      lootRandom: 0,
      members: [firstCharId, secondCharId],
    },
  };
}

export function addPartyMember(group, charId) {
  if (!group || !Array.isArray(group.members)) {
    throw new TypeError('group with members array is required');
  }
  if (group.members.includes(charId)) {
    return { added: false, reason: 'already-member', members: [...group.members] };
  }
  if (group.members.length >= 8) {
    return { added: false, reason: 'group-full', members: [...group.members] };
  }
  return {
    added: true,
    reason: 'added',
    members: [...group.members, charId],
  };
}

export function disbandPartyMember(group, charId) {
  if (!group || !Array.isArray(group.members)) {
    throw new TypeError('group with members array is required');
  }
  if (!group.members.includes(charId)) {
    return { removed: false, destroyed: false, reason: 'not-member', members: [...group.members] };
  }
  const remaining = group.members.filter((member) => member !== charId);
  return {
    removed: true,
    destroyed: remaining.length <= 1,
    reason: remaining.length <= 1 ? 'destroyed-at-one-or-fewer' : 'member-removed',
    members: remaining,
  };
}

export function allocateGuildMemberId({
  memberCount,
  usedIds = [],
} = {}) {
  requireInteger(memberCount, 'memberCount', 0, 255);
  if (memberCount > 249) {
    return { allocated: false, memberId: -1, reason: 'guild-member-count-above-249' };
  }
  const used = new Set();
  for (const id of usedIds) {
    requireInteger(id, 'usedId', 0, 249);
    used.add(id);
  }
  for (let id = 0; id <= 249; id += 1) {
    if (!used.has(id)) {
      return { allocated: true, memberId: id, reason: 'allocated' };
    }
  }
  return { allocated: false, memberId: -1, reason: 'no-free-member-id' };
}

export function evaluateGuildAccept({
  inviterOnline,
  inviterTitle,
  targetOnline,
  targetGuildId,
  targetMemberCount,
  yesNo,
  usedMemberIds = [],
} = {}) {
  requireBoolean(inviterOnline, 'inviterOnline');
  requireBoolean(targetOnline, 'targetOnline');
  requireInteger(targetGuildId, 'targetGuildId', 0, 0xffffffff);
  requireInteger(targetMemberCount, 'targetMemberCount', 0, 255);
  requireInteger(yesNo, 'yesNo', 0, 1);
  if (!inviterOnline) return { accepted: false, reason: 'inviter-not-found', memberId: -1 };
  if (![1, 2].includes(inviterTitle)) {
    return { accepted: false, reason: 'inviter-not-master-or-officer', memberId: -1 };
  }
  if (!targetOnline) return { accepted: false, reason: 'target-not-found', memberId: -1 };
  if (targetGuildId !== 0) {
    return { accepted: false, reason: 'target-already-in-guild', memberId: -1 };
  }
  if (yesNo === 0) return { accepted: false, reason: 'declined', memberId: -1 };
  const allocation = allocateGuildMemberId({
    memberCount: targetMemberCount,
    usedIds: usedMemberIds,
  });
  if (!allocation.allocated) {
    return { accepted: false, reason: allocation.reason, memberId: -1 };
  }
  return { accepted: true, reason: 'accepted', memberId: allocation.memberId };
}

export function evaluateGuildBoard({ guildTitle, boardBytes }) {
  requireInteger(guildTitle, 'guildTitle', 0, 255);
  if (!Buffer.isBuffer(boardBytes) && !(boardBytes instanceof Uint8Array)) {
    throw new TypeError('boardBytes must be a Buffer or Uint8Array');
  }
  if (![1, 2].includes(guildTitle)) {
    return { accepted: false, reason: 'not-master-or-officer', copiedBytes: 0 };
  }
  const input = Buffer.from(boardBytes);
  const copiedBytes = Math.min(input.length, 127);
  return {
    accepted: true,
    reason: 'updated',
    copiedBytes,
    board: input.subarray(0, copiedBytes),
  };
}

export function updateStallStock({ stock, buy } = {}) {
  requireInteger(stock, 'stock', 0, 0xffff);
  requireInteger(buy, 'buy', 1, 0xffff);
  if (buy > stock) {
    return {
      accepted: false,
      reason: 'insufficient-stock',
      remaining: stock,
      soldOut: false,
      deleteStockEntry: false,
    };
  }
  const remaining = stock - buy;
  return {
    accepted: true,
    reason: remaining === 0 ? 'sold-out' : 'stock-updated',
    remaining,
    soldOut: remaining === 0,
    deleteStockEntry: remaining === 0,
  };
}

export function evaluateTradePrecondition({
  targetFlags = 0,
  selfFlags = 0,
  selfField184 = 0,
  selfField188 = 0,
  selfPartnerMatches = false,
} = {}) {
  for (const [value, label] of [
    [targetFlags, 'targetFlags'],
    [selfFlags, 'selfFlags'],
    [selfField184, 'selfField184'],
    [selfField188, 'selfField188'],
  ]) {
    requireInteger(value, label, 0, 0xffffffff);
  }
  requireBoolean(selfPartnerMatches, 'selfPartnerMatches');
  if ((targetFlags & 0x10) !== 0) return { code: 1, reason: 'target-busy' };
  if ((selfFlags & 0x10) !== 0) return { code: 2, reason: 'self-busy' };
  if (selfField184 === 2 && selfField188 === 1 && selfPartnerMatches) {
    return { code: 3, reason: 'tradeable' };
  }
  return { code: 0, reason: 'precondition-failed' };
}

export function transitionTradeState(
  state,
  event,
) {
  const current = {
    self: requireInteger(state?.self ?? 0, 'state.self', 0, 3),
    partner: requireInteger(state?.partner ?? 0, 'state.partner', 0, 3),
    slotsValid: requireBoolean(state?.slotsValid ?? true, 'state.slotsValid'),
  };
  if (event === 'open') {
    if (current.self !== 0 || current.partner !== 0) {
      return { ...current, changed: false, reason: 'already-trading' };
    }
    return { self: 1, partner: 1, slotsValid: true, changed: true, reason: 'opened' };
  }
  if (event === 'fix') {
    if (current.self === 0) {
      return { ...current, changed: false, reason: 'not-trading' };
    }
    return { ...current, self: 2, changed: true, reason: 'fixed' };
  }
  if (event === 'confirm') {
    if (current.self === 0 || current.partner === 0) {
      return { ...current, changed: false, reason: 'not-trading' };
    }
    if (current.self !== 2) {
      return { ...current, changed: false, reason: 'self-not-fixed' };
    }
    if (current.partner !== 3) {
      return {
        ...current,
        self: 3,
        changed: true,
        reason: 'awaiting-partner-confirm',
      };
    }
    if (!current.slotsValid) {
      return {
        self: 0,
        partner: 0,
        slotsValid: false,
        changed: true,
        reason: 'slot-check-failed-cancelled',
      };
    }
    return {
      self: 0,
      partner: 0,
      slotsValid: true,
      changed: true,
      reason: 'committed',
    };
  }
  if (event === 'cancel') {
    const changed = current.self !== 0 || current.partner !== 0;
    return {
      self: 0,
      partner: 0,
      slotsValid: true,
      changed,
      reason: 'cancelled',
    };
  }
  throw new RangeError(`unsupported trade event: ${event}`);
}

export function buildModelEvidence() {
  const occupiedFriends = Array.from({ length: 17 }, (_, index) => `friend-${index}`);
  const occupiedIgnores = Array.from({ length: 19 }, (_, index) => `ignore-${index}`);
  const openedParty = createParty({
    firstOnline: true,
    secondOnline: true,
    firstAlreadyGrouped: false,
    secondAlreadyGrouped: false,
    partyFlag: 2,
    firstCharId: 101,
    secondCharId: 202,
  }).group;
  let eightPersonParty = openedParty;
  for (let charId = 303; charId <= 808; charId += 101) {
    const addition = addPartyMember(eightPersonParty, charId);
    eightPersonParty = { ...eightPersonParty, members: addition.members };
  }
  const clampedBoard = evaluateGuildBoard({
    guildTitle: 2,
    boardBytes: Buffer.alloc(200, 0x41),
  });
  const deniedBoard = evaluateGuildBoard({
    guildTitle: 3,
    boardBytes: Buffer.from('x'),
  });
  return {
    friendSlotAtAbiTail: resolveFriendSlot(occupiedFriends, { capacity: 18 }),
    friendFull: evaluateFriendAdd({
      selfName: 'self',
      targetName: 'tail',
      occupied: [...occupiedFriends, 'friend-17'],
    }),
    friendSelfAdd: evaluateFriendAdd({
      selfName: 'self',
      targetName: 'self',
      occupied: [],
    }),
    friendDuplicate: evaluateFriendAdd({
      selfName: 'self',
      targetName: 'friend-0',
      occupied: occupiedFriends,
    }),
    friendEmptyTarget: evaluateFriendAdd({
      selfName: 'self',
      targetName: '',
      occupied: [],
    }),
    ignoreSlotAtAbiTail: resolveFriendSlot(occupiedIgnores, { capacity: 20 }),
    ignoreFull: evaluateIgnoreToggle({
      mode: 'add',
      targetName: 'tail',
      occupied: [...occupiedIgnores, 'ignore-19'],
    }),
    ignoreDuplicate: evaluateIgnoreToggle({
      mode: 'add',
      targetName: 'ignore-0',
      occupied: occupiedIgnores,
    }),
    ignoreDeleteMissing: evaluateIgnoreToggle({
      mode: 'delete',
      targetName: 'absent',
      occupied: occupiedIgnores,
    }),
    ignoreDeletePresent: evaluateIgnoreToggle({
      mode: 'delete',
      targetName: 'ignore-3',
      occupied: occupiedIgnores,
    }),
    channelLegacyBoundary: evaluateChannelLength('legacy', 422),
    channelLegacyOverflow: evaluateChannelLength('legacy', 423),
    channelUnicodeBoundary: evaluateChannelLength('unicode', 412),
    channelUnicodeOverflow: evaluateChannelLength('unicode', 413),
    channelFilterZoned: evaluateChannelFilter({
      side: 'zoned',
      existingMask: 0x0001,
      general: true,
      party: false,
      guild: true,
      nation: false,
    }),
    channelFilterGamed: evaluateChannelFilter({
      side: 'gamed',
      existingMask: 0x01,
      general: true,
      party: true,
      guild: false,
      nation: true,
    }),
    mailRecipientDefault: evaluateMailRecipient({
      dbError: false,
      rowExists: false,
      rejectMail: 'reject',
    }),
    mailRecipientAccept: evaluateMailRecipient({
      dbError: false,
      rowExists: true,
      rejectMail: 'accept',
    }),
    mailRecipientReject: evaluateMailRecipient({
      dbError: false,
      rowExists: true,
      rejectMail: 'reject',
    }),
    mailRecipientDbError: evaluateMailRecipient({
      dbError: true,
      rowExists: true,
      rejectMail: 'accept',
    }),
    mailRejectionInvalid: evaluateMailRejection({
      onOff: 0,
      characterOnline: true,
    }),
    mailRejectionAccept: evaluateMailRejection({
      onOff: 1,
      characterOnline: true,
    }),
    mailRejectionReject: evaluateMailRejection({
      onOff: 2,
      characterOnline: true,
    }),
    mailRejectionDbError: evaluateMailRejection({
      onOff: 2,
      characterOnline: true,
      dbError: true,
    }),
    mailCounterIncreaseNew: evaluateMailCounter({
      operation: 'increase',
      exists: false,
    }),
    mailCounterIncreaseExisting: evaluateMailCounter({
      operation: 'increase',
      exists: true,
      count: 4,
    }),
    mailCounterReset: evaluateMailCounter({
      operation: 'reset',
      exists: true,
      count: 4,
    }),
    mailCounterGetMissing: evaluateMailCounter({
      operation: 'get',
      exists: false,
    }),
    mailCounterDbError: evaluateMailCounter({
      operation: 'increase',
      exists: true,
      count: 4,
      dbError: true,
    }),
    partyCreated: openedParty,
    partyAlreadyGrouped: createParty({
      firstOnline: true,
      secondOnline: true,
      firstAlreadyGrouped: true,
      secondAlreadyGrouped: false,
      partyFlag: 1,
      firstCharId: 101,
      secondCharId: 202,
    }),
    partyEightMembers: eightPersonParty.members,
    partyFull: addPartyMember(eightPersonParty, 909),
    partyDuplicate: addPartyMember(openedParty, 101),
    partyDisbandTwoToZero: disbandPartyMember(openedParty, 101),
    partyDisbandTwoToOneDestroyed: disbandPartyMember(
      { members: [1, 2] },
      2,
    ),
    partyDisbandThreeToTwoNotDestroyed: disbandPartyMember(
      { members: [1, 2, 3] },
      3,
    ),
    partyDisbandNotMember: disbandPartyMember(openedParty, 999),
    guildIdTail: allocateGuildMemberId({
      memberCount: 249,
      usedIds: Array.from({ length: 249 }, (_, index) => index),
    }),
    guildIdNoFree: allocateGuildMemberId({
      memberCount: 249,
      usedIds: Array.from({ length: 250 }, (_, index) => index),
    }),
    guildCount250: allocateGuildMemberId({
      memberCount: 250,
      usedIds: [],
    }),
    guildAccept: evaluateGuildAccept({
      inviterOnline: true,
      inviterTitle: 1,
      targetOnline: true,
      targetGuildId: 0,
      targetMemberCount: 2,
      yesNo: 1,
      usedMemberIds: [0, 1],
    }),
    guildAcceptDeclined: evaluateGuildAccept({
      inviterOnline: true,
      inviterTitle: 1,
      targetOnline: true,
      targetGuildId: 0,
      targetMemberCount: 2,
      yesNo: 0,
    }),
    guildAcceptFull: evaluateGuildAccept({
      inviterOnline: true,
      inviterTitle: 2,
      targetOnline: true,
      targetGuildId: 0,
      targetMemberCount: 250,
      yesNo: 1,
      usedMemberIds: [],
    }),
    guildBoardClamp: {
      accepted: clampedBoard.accepted,
      reason: clampedBoard.reason,
      copiedBytes: clampedBoard.copiedBytes,
      boardHex: clampedBoard.board.toString('hex'),
    },
    guildBoardDenied: {
      accepted: deniedBoard.accepted,
      reason: deniedBoard.reason,
      copiedBytes: deniedBoard.copiedBytes,
      boardHex: '',
    },
    stallStockPartial: updateStallStock({ stock: 5, buy: 2 }),
    stallStockSoldOut: updateStallStock({ stock: 5, buy: 5 }),
    stallStockInsufficient: updateStallStock({ stock: 5, buy: 6 }),
    tradePreconditionTargetBusy: evaluateTradePrecondition({ targetFlags: 0x10 }),
    tradePreconditionSelfBusy: evaluateTradePrecondition({ selfFlags: 0x10 }),
    tradePreconditionValid: evaluateTradePrecondition({
      selfField184: 2,
      selfField188: 1,
      selfPartnerMatches: true,
    }),
    tradePreconditionFailed: evaluateTradePrecondition({}),
    tradeFlow: [
      transitionTradeState({ self: 0, partner: 0 }, 'open'),
      transitionTradeState({ self: 1, partner: 1 }, 'fix'),
      transitionTradeState({ self: 2, partner: 2 }, 'confirm'),
      transitionTradeState({ self: 3, partner: 2 }, 'fix'),
      transitionTradeState({ self: 2, partner: 3 }, 'confirm'),
    ],
    tradeFlowCancel: transitionTradeState({ self: 2, partner: 3 }, 'cancel'),
    tradeFlowSlotFailure: transitionTradeState(
      { self: 2, partner: 3, slotsValid: false },
      'confirm',
    ),
  };
}

function jsonValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function filePin(buffer) {
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function hexToInt(value) {
  if (!/^(?:0x)?[0-9a-fA-F]+$/.test(String(value))) {
    throw new Error(`invalid hexadecimal integer: ${value}`);
  }
  return Number.parseInt(String(value).replace(/^0x/, ''), 16);
}

function assertSameValue(left, right, label) {
  if (!isDeepStrictEqual(left, right)) {
    throw new Error(`${label} mismatch`);
  }
}

export function parseElf32(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 52) {
    throw new Error('ELF buffer too small');
  }
  if (!buffer.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]))) {
    throw new Error('ELF magic mismatch');
  }
  const header = {
    magic: buffer.subarray(0, 4).toString('hex'),
    class: buffer.readUInt8(4),
    data: buffer.readUInt8(5),
    version: buffer.readUInt8(6),
    osabi: buffer.readUInt8(7),
    type: buffer.readUInt16LE(16),
    machine: buffer.readUInt16LE(18),
    elfVersion: buffer.readUInt32LE(20),
    entry: buffer.readUInt32LE(24),
    programHeaderOffset: buffer.readUInt32LE(28),
    sectionHeaderOffset: buffer.readUInt32LE(32),
    programHeaderEntrySize: buffer.readUInt16LE(42),
    programHeaderCount: buffer.readUInt16LE(44),
    sectionHeaderEntrySize: buffer.readUInt16LE(46),
    sectionHeaderCount: buffer.readUInt16LE(48),
    sectionNameIndex: buffer.readUInt16LE(50),
  };
  if (header.class !== 1 || header.data !== 1 || header.type !== 2 || header.machine !== 3) {
    throw new Error('ELF is not ELF32/i386 executable');
  }
  if (header.sectionHeaderEntrySize !== 40 || header.sectionHeaderCount === 0) {
    throw new Error('ELF section header geometry invalid');
  }
  const programTableEnd =
    header.programHeaderOffset
    + header.programHeaderCount * header.programHeaderEntrySize;
  if (programTableEnd > buffer.length) {
    throw new Error('ELF program header table out of bounds');
  }
  const sectionTableEnd =
    header.sectionHeaderOffset
    + header.sectionHeaderCount * header.sectionHeaderEntrySize;
  if (sectionTableEnd > buffer.length) {
    throw new Error('ELF section header table out of bounds');
  }
  const programHeaders = [];
  for (let index = 0; index < header.programHeaderCount; index += 1) {
    const offset =
      header.programHeaderOffset + index * header.programHeaderEntrySize;
    programHeaders.push({
      index,
      type: buffer.readUInt32LE(offset),
      offset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      physicalAddress: buffer.readUInt32LE(offset + 12),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
      alignment: buffer.readUInt32LE(offset + 28),
    });
  }
  const sectionHeaders = [];
  for (let index = 0; index < header.sectionHeaderCount; index += 1) {
    const offset =
      header.sectionHeaderOffset + index * header.sectionHeaderEntrySize;
    sectionHeaders.push({
      index,
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      offset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      info: buffer.readUInt32LE(offset + 28),
      alignment: buffer.readUInt32LE(offset + 32),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const stringTable = sectionHeaders[header.sectionNameIndex];
  if (
    !stringTable
    || stringTable.offset + stringTable.size > buffer.length
  ) {
    throw new Error('ELF section-name table out of bounds');
  }
  const readString = (stringOffset, table) => {
    const start = table.offset + stringOffset;
    if (start < table.offset || start >= table.offset + table.size) {
      throw new Error('ELF string offset out of bounds');
    }
    let end = start;
    while (end < table.offset + table.size && buffer[end] !== 0) end += 1;
    return buffer.subarray(start, end).toString('latin1');
  };
  const sections = sectionHeaders.map((section) => {
    if (section.type !== 8 && section.size > 0) {
      if (section.offset + section.size > buffer.length) {
        throw new Error(`ELF section ${section.index} out of bounds`);
      }
    }
    return {
      ...section,
      name: readString(section.nameOffset, stringTable),
      sha256:
        section.type === 8 || section.size === 0
          ? null
          : sha256(buffer.subarray(section.offset, section.offset + section.size)),
    };
  });
  const symbolTable = sections.find((section) => section.name === '.symtab');
  if (!symbolTable || !symbolTable.entrySize || !sectionHeaders[symbolTable.link]) {
    throw new Error('ELF .symtab geometry invalid');
  }
  const symbolStrings = sections[symbolTable.link];
  if (
    symbolStrings.offset + symbolStrings.size > buffer.length
    || symbolTable.offset + symbolTable.size > buffer.length
  ) {
    throw new Error('ELF symbol tables out of bounds');
  }
  const functionSymbols = [];
  let symbolCount = 0;
  for (
    let offset = symbolTable.offset;
    offset < symbolTable.offset + symbolTable.size;
    offset += symbolTable.entrySize
  ) {
    symbolCount += 1;
    const nameOffset = buffer.readUInt32LE(offset);
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    const info = buffer.readUInt8(offset + 12);
    if (
      (info & 0x0f) === 2
      && value >= ELF_BASE
      && value < ELF_BASE + buffer.length
      && size > 0
    ) {
      functionSymbols.push({
        name: readString(nameOffset, symbolStrings),
        address: value,
        stSize: size,
      });
    }
  }
  functionSymbols.sort((left, right) =>
    left.address - right.address || left.name.localeCompare(right.name),
  );
  return {
    header,
    programHeaders,
    sectionHeaders,
    sections,
    functionSymbols,
    symbolCount,
  };
}

export function parsePe32(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 0x40) {
    throw new Error('PE buffer too small');
  }
  if (buffer.readUInt16LE(0) !== 0x5a4d) {
    throw new Error('PE MZ magic mismatch');
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (peOffset + 24 > buffer.length) {
    throw new Error('PE COFF header out of bounds');
  }
  if (!buffer.subarray(peOffset, peOffset + 4).equals(Buffer.from([0x50, 0x45, 0, 0]))) {
    throw new Error('PE signature mismatch');
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  if (optionalOffset + optionalHeaderSize > buffer.length || optionalHeaderSize < 32) {
    throw new Error('PE optional header out of bounds');
  }
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const entryRva = buffer.readUInt32LE(optionalOffset + 16);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sectionTableOffset = optionalOffset + optionalHeaderSize;
  if (sectionTableOffset + sectionCount * 40 > buffer.length) {
    throw new Error('PE section table out of bounds');
  }
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    const rawName = buffer.subarray(offset, offset + 8);
    const firstZero = rawName.indexOf(0);
    const name = rawName
      .subarray(0, firstZero < 0 ? rawName.length : firstZero)
      .toString('latin1');
    const section = {
      name,
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    };
    if (section.rawOffset + section.rawSize > buffer.length) {
      throw new Error(`PE section ${name} raw range out of bounds`);
    }
    sections.push({
      ...section,
      sha256: sha256(
        buffer.subarray(section.rawOffset, section.rawOffset + section.rawSize),
      ),
    });
  }
  return {
    mz: 0x5a4d,
    peOffset,
    machine,
    sectionCount,
    optionalMagic,
    imageBase,
    entryRva,
    sections,
  };
}

export function normalizeStabTypeDescription(value) {
  return String(value).replace(/\(\d+,\d+\)/g, '(T)');
}

export function parseStabTypes(buffer, elf) {
  const stabStringSection = elf.sections.find((section) => section.name === '.stabstr');
  if (!stabStringSection) throw new Error('ELF .stabstr section missing');
  const rawEntries = buffer
    .subarray(
      stabStringSection.offset,
      stabStringSection.offset + stabStringSection.size,
    )
    .toString('latin1')
    .split('\0')
    .filter((entry) => entry.length > 0);
  const candidatesByName = new Map();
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
    const candidate = Object.freeze({
      name,
      size: Number(sizeMatch[1]),
      raw,
      normalized,
      normalizedSha256: sha256(normalized),
    });
    const list = candidatesByName.get(name) ?? [];
    list.push(candidate);
    candidatesByName.set(name, list);
  }
  const sizeVariants = (name) =>
    [...new Set((candidatesByName.get(name) ?? []).map((entry) => entry.size))]
      .sort((left, right) => left - right);
  return {
    section: {
      offset: stabStringSection.offset,
      size: stabStringSection.size,
      sha256: stabStringSection.sha256,
    },
    rawEntryCount: rawEntries.length,
    typedEntryCount,
    candidateNameCount: candidatesByName.size,
    candidatesByName,
    find(name, size) {
      return (candidatesByName.get(name) ?? []).filter(
        (entry) => entry.size === size,
      );
    },
    sizeVariants,
  };
}

export function parseDdlSchema(sqlBuffer) {
  const text = (Buffer.isBuffer(sqlBuffer) ? sqlBuffer : Buffer.from(sqlBuffer, 'utf8'))
    .toString('utf8')
    .replace(/--[^\r\n]*/gu, '');
  const tablesByName = {};
  const tableNames = [];
  const duplicateTables = [];
  const tablePattern =
    /CREATE\s+TABLE\s+`?([A-Za-z0-9_]+)`?\s*\(([\s\S]*?)\)\s*(?:TYPE|ENGINE)\s*=/giu;
  for (const match of text.matchAll(tablePattern)) {
    const tableName = match[1];
    if (Object.hasOwn(tablesByName, tableName)) duplicateTables.push(tableName);
    tableNames.push(tableName);
    const columns = [];
    for (const rawLine of match[2].split(/\r?\n/u)) {
      const line = rawLine.trim();
      if (
        line.length === 0
        || /^(?:PRIMARY\s+KEY|UNIQUE(?:\s+KEY)?|KEY|CONSTRAINT|INDEX)\b/iu.test(line)
      ) {
        continue;
      }
      const columnMatch = line.match(/^`?([A-Za-z0-9_]+)`?\s+([A-Za-z0-9_]+)/u);
      if (columnMatch) {
        columns.push({ name: columnMatch[1], type: columnMatch[2] });
      }
    }
    tablesByName[tableName] = columns;
  }
  return {
    tableNames,
    duplicateTables,
    tablesByName,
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

function resolveInputPath(spec, { serverRoot, inputPaths = {} } = {}) {
  if (Object.hasOwn(inputPaths, spec.id)) {
    return path.resolve(inputPaths[spec.id]);
  }
  if ((spec.id === 'gamed' || spec.id === 'zoned') && serverRoot) {
    return path.join(path.resolve(serverRoot), spec.id);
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

export function evaluateModelEvidence(models) {
  const checks = [
    ['friend.abiTail', models.friendSlotAtAbiTail === 17, models.friendSlotAtAbiTail],
    ['friend.full', !models.friendFull.accepted && models.friendFull.reason === 'capacity-full', models.friendFull],
    ['friend.selfAdd', !models.friendSelfAdd.accepted && models.friendSelfAdd.reason === 'self-add-forbidden', models.friendSelfAdd],
    ['friend.duplicate', !models.friendDuplicate.accepted && models.friendDuplicate.reason === 'duplicate', models.friendDuplicate],
    ['friend.emptyTarget', !models.friendEmptyTarget.accepted && models.friendEmptyTarget.reason === 'empty-target-name', models.friendEmptyTarget],
    ['ignore.abiTail', models.ignoreSlotAtAbiTail === 19, models.ignoreSlotAtAbiTail],
    ['ignore.full', !models.ignoreFull.accepted && models.ignoreFull.reason === 'capacity-full', models.ignoreFull],
    ['ignore.duplicate', !models.ignoreDuplicate.accepted && models.ignoreDuplicate.reason === 'duplicate', models.ignoreDuplicate],
    ['ignore.deleteMissing', !models.ignoreDeleteMissing.accepted && models.ignoreDeleteMissing.reason === 'not-present', models.ignoreDeleteMissing],
    ['ignore.deletePresent', models.ignoreDeletePresent.accepted && models.ignoreDeletePresent.slot === 3, models.ignoreDeletePresent],
    ['channel.legacyBoundary', models.channelLegacyBoundary.accepted && models.channelLegacyBoundary.maxAccepted === 422 && models.channelLegacyBoundary.rttiArrayLength === 421 && models.channelLegacyBoundary.bytesCopied === 422 && models.channelLegacyBoundary.terminatorBytes === 1, models.channelLegacyBoundary],
    ['channel.legacyOverflow', !models.channelLegacyOverflow.accepted && models.channelLegacyOverflow.bytesCopied === 0, models.channelLegacyOverflow],
    ['channel.unicodeBoundary', models.channelUnicodeBoundary.accepted && models.channelUnicodeBoundary.maxAccepted === 412 && models.channelUnicodeBoundary.rttiArrayLength === 411 && models.channelUnicodeBoundary.bytesCopied === 412 && models.channelUnicodeBoundary.terminatorBytes === 2, models.channelUnicodeBoundary],
    ['channel.unicodeOverflow', !models.channelUnicodeOverflow.accepted && models.channelUnicodeOverflow.bytesCopied === 0, models.channelUnicodeOverflow],
    ['channel.filterZoned', isDeepStrictEqual(models.channelFilterZoned, { mask: 0xa001, forwarded: { party: false, guild: true, nation: false } }), models.channelFilterZoned],
    ['channel.filterGamed', isDeepStrictEqual(models.channelFilterGamed, { mask: 0x29, ignoredGeneral: true, forwarded: { party: true, guild: false, nation: true } }), models.channelFilterGamed],
    ['mail.recipientDefault', models.mailRecipientDefault.resultCode === 0 && models.mailRecipientDefault.accepted && models.mailRecipientDefault.insertedDefault, models.mailRecipientDefault],
    ['mail.recipientAccept', models.mailRecipientAccept.resultCode === 0 && models.mailRecipientAccept.accepted && !models.mailRecipientAccept.insertedDefault, models.mailRecipientAccept],
    ['mail.recipientReject', models.mailRecipientReject.resultCode === 6 && !models.mailRecipientReject.accepted, models.mailRecipientReject],
    ['mail.recipientDbError', models.mailRecipientDbError.resultCode === 5 && !models.mailRecipientDbError.accepted, models.mailRecipientDbError],
    ['mail.rejectionInvalid', models.mailRejectionInvalid.responds === false && models.mailRejectionInvalid.resultCode === null, models.mailRejectionInvalid],
    ['mail.rejectionAccept', models.mailRejectionAccept.responds && models.mailRejectionAccept.resultCode === 8 && models.mailRejectionAccept.rejectMail === 'accept', models.mailRejectionAccept],
    ['mail.rejectionReject', models.mailRejectionReject.responds && models.mailRejectionReject.resultCode === 9 && models.mailRejectionReject.rejectMail === 'reject', models.mailRejectionReject],
    ['mail.rejectionDbError', models.mailRejectionDbError.responds && models.mailRejectionDbError.resultCode === 5 && models.mailRejectionDbError.rejectMail === null, models.mailRejectionDbError],
    ['mail.counterIncreaseNew', models.mailCounterIncreaseNew.resultCode === 0 && models.mailCounterIncreaseNew.count === 1 && models.mailCounterIncreaseNew.inserted, models.mailCounterIncreaseNew],
    ['mail.counterIncreaseExisting', models.mailCounterIncreaseExisting.resultCode === 0 && models.mailCounterIncreaseExisting.count === 5 && !models.mailCounterIncreaseExisting.inserted, models.mailCounterIncreaseExisting],
    ['mail.counterReset', models.mailCounterReset.resultCode === 0 && models.mailCounterReset.count === 0 && !models.mailCounterReset.inserted, models.mailCounterReset],
    ['mail.counterGetMissing', models.mailCounterGetMissing.resultCode === 0 && models.mailCounterGetMissing.count === 0, models.mailCounterGetMissing],
    ['mail.counterDbError', models.mailCounterDbError.resultCode === 5 && models.mailCounterDbError.count === 4 && !models.mailCounterDbError.inserted, models.mailCounterDbError],
    ['party.created', models.partyCreated.partyFlag === 1 && models.partyCreated.lootRandom === 0 && isDeepStrictEqual(models.partyCreated.members, [101, 202]), models.partyCreated],
    ['party.alreadyGrouped', !models.partyAlreadyGrouped.created && models.partyAlreadyGrouped.reason === 'already-grouped', models.partyAlreadyGrouped],
    ['party.eight', isDeepStrictEqual(models.partyEightMembers, [101, 202, 303, 404, 505, 606, 707, 808]), models.partyEightMembers],
    ['party.full', !models.partyFull.added && models.partyFull.reason === 'group-full' && models.partyFull.members.length === 8, models.partyFull],
    ['party.duplicate', !models.partyDuplicate.added && models.partyDuplicate.reason === 'already-member', models.partyDuplicate],
    ['party.disbandTwo', models.partyDisbandTwoToZero.removed && models.partyDisbandTwoToZero.destroyed && models.partyDisbandTwoToZero.members.length === 1, models.partyDisbandTwoToZero],
    ['party.disbandTwoToOne', models.partyDisbandTwoToOneDestroyed.removed && models.partyDisbandTwoToOneDestroyed.destroyed && isDeepStrictEqual(models.partyDisbandTwoToOneDestroyed.members, [1]), models.partyDisbandTwoToOneDestroyed],
    ['party.disbandThreeToTwo', models.partyDisbandThreeToTwoNotDestroyed.removed && !models.partyDisbandThreeToTwoNotDestroyed.destroyed && isDeepStrictEqual(models.partyDisbandThreeToTwoNotDestroyed.members, [1, 2]), models.partyDisbandThreeToTwoNotDestroyed],
    ['party.disbandNotMember', !models.partyDisbandNotMember.removed && !models.partyDisbandNotMember.destroyed && models.partyDisbandNotMember.reason === 'not-member', models.partyDisbandNotMember],
    ['guild.idTail', models.guildIdTail.allocated && models.guildIdTail.memberId === 249, models.guildIdTail],
    ['guild.idNoFree', !models.guildIdNoFree.allocated && models.guildIdNoFree.reason === 'no-free-member-id', models.guildIdNoFree],
    ['guild.count250', !models.guildCount250.allocated && models.guildCount250.reason === 'guild-member-count-above-249', models.guildCount250],
    ['guild.accept', models.guildAccept.accepted && models.guildAccept.memberId === 2 && models.guildAccept.reason === 'accepted', models.guildAccept],
    ['guild.acceptDeclined', !models.guildAcceptDeclined.accepted && models.guildAcceptDeclined.reason === 'declined', models.guildAcceptDeclined],
    ['guild.acceptFull', !models.guildAcceptFull.accepted && models.guildAcceptFull.reason === 'guild-member-count-above-249', models.guildAcceptFull],
    ['guild.boardClamp', models.guildBoardClamp.accepted && models.guildBoardClamp.copiedBytes === 127 && models.guildBoardClamp.boardHex === '41'.repeat(127), models.guildBoardClamp],
    ['guild.boardDenied', !models.guildBoardDenied.accepted && models.guildBoardDenied.reason === 'not-master-or-officer', models.guildBoardDenied],
    ['stall.partial', models.stallStockPartial.accepted && models.stallStockPartial.remaining === 3 && !models.stallStockPartial.soldOut && !models.stallStockPartial.deleteStockEntry, models.stallStockPartial],
    ['stall.soldOut', models.stallStockSoldOut.accepted && models.stallStockSoldOut.remaining === 0 && models.stallStockSoldOut.soldOut && models.stallStockSoldOut.deleteStockEntry, models.stallStockSoldOut],
    ['stall.insufficient', !models.stallStockInsufficient.accepted && models.stallStockInsufficient.remaining === 5, models.stallStockInsufficient],
    ['trade.targetBusy', models.tradePreconditionTargetBusy.code === 1, models.tradePreconditionTargetBusy],
    ['trade.selfBusy', models.tradePreconditionSelfBusy.code === 2, models.tradePreconditionSelfBusy],
    ['trade.valid', models.tradePreconditionValid.code === 3, models.tradePreconditionValid],
    ['trade.failed', models.tradePreconditionFailed.code === 0, models.tradePreconditionFailed],
    ['trade.flow', isDeepStrictEqual(models.tradeFlow.map((entry) => [entry.self, entry.partner, entry.changed, entry.reason]), [
      [1, 1, true, 'opened'],
      [2, 1, true, 'fixed'],
      [3, 2, true, 'awaiting-partner-confirm'],
      [2, 2, true, 'fixed'],
      [0, 0, true, 'committed'],
    ]), models.tradeFlow],
    ['trade.cancel', models.tradeFlowCancel.self === 0 && models.tradeFlowCancel.partner === 0 && models.tradeFlowCancel.changed && models.tradeFlowCancel.reason === 'cancelled', models.tradeFlowCancel],
    ['trade.slotFailure', models.tradeFlowSlotFailure.self === 0 && models.tradeFlowSlotFailure.partner === 0 && !models.tradeFlowSlotFailure.slotsValid && models.tradeFlowSlotFailure.reason === 'slot-check-failed-cancelled', models.tradeFlowSlotFailure],
  ];
  return checks.map(([id, pass, observed]) => ({ id, pass, observed }));
}

function sliceAtAddress(buffer, address, size) {
  if (
    !Buffer.isBuffer(buffer)
    || !Number.isSafeInteger(address)
    || !Number.isSafeInteger(size)
    || size <= 0
  ) {
    return null;
  }
  const offset = address - ELF_BASE;
  if (offset < 0 || offset + size > buffer.length) return null;
  return buffer.subarray(offset, offset + size);
}

function parseJsonBuffer(buffer, label) {
  if (!buffer) throw new Error(`${label} buffer missing`);
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw new Error(`${label} JSON parse failed: ${error?.message ?? String(error)}`);
  }
}

export function verifyE157SocialEvidence(options = {}) {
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
      `${spec.logicalPath} exists as a regular non-link file with exact bytes, line count and SHA-256`,
      pass,
      { exists: read.exists, regular: read.regular, bytes, lines, sha256: digest },
    );
    const record = {
      id: spec.id,
      logicalPath: spec.logicalPath,
      expectedBytes: spec.bytes,
      expectedLines: spec.lines,
      expectedSha256: spec.sha256,
      actualBytes: bytes,
      actualLines: lines,
      actualSha256: digest,
      pass,
    };
    inputRecords.push(record);
    if (read.buffer) loaded.set(spec.id, read.buffer);
  }
  collector.add(
    'dependency',
    'input.census',
    `all ${INPUT_SPECS.length} frozen inputs match exact identities`,
    inputRecords.every((entry) => entry.pass),
    { count: inputRecords.length },
  );

  let clientPe = null;
  let clientPeError = null;
  try {
    clientPe = parsePe32(loaded.get('client'));
  } catch (error) {
    clientPeError = error?.message ?? String(error);
  }
  collector.add(
    'client.pe',
    'client.parse',
    'client PE32 parses within pinned raw bounds',
    clientPe !== null,
    { error: clientPeError },
  );
  collector.add(
    'client.pe',
    'client.header',
    'client PE32/i386 header matches pinned geometry and entry point',
    Boolean(
      clientPe
      && clientPe.mz === 0x5a4d
      && clientPe.peOffset === CLIENT_PE_PINS.peOffset
      && clientPe.machine === CLIENT_PE_PINS.machine
      && clientPe.sectionCount === CLIENT_PE_PINS.sectionCount
      && clientPe.optionalMagic === CLIENT_PE_PINS.optionalMagic
      && clientPe.imageBase === CLIENT_PE_PINS.imageBase
      && clientPe.entryRva === CLIENT_PE_PINS.entryRva,
    ),
    clientPe
      ? {
          peOffset: clientPe.peOffset,
          machine: clientPe.machine,
          sectionCount: clientPe.sectionCount,
          optionalMagic: clientPe.optionalMagic,
          imageBase: clientPe.imageBase,
          entryRva: clientPe.entryRva,
        }
      : null,
  );
  const clientSections = [];
  for (const pin of CLIENT_PE_PINS.sections) {
    const actual = clientPe?.sections.find((section) => section.name === pin.name) ?? null;
    const pass = Boolean(
      actual
      && actual.virtualSize === pin.virtualSize
      && actual.virtualAddress === pin.virtualAddress
      && actual.rawSize === pin.rawSize
      && actual.rawOffset === pin.rawOffset
      && actual.sha256 === pin.sha256,
    );
    collector.add(
      'client.pe',
      `client.section.${pin.name.slice(1)}`,
      `client ${pin.name} virtual/raw geometry and SHA-256 match`,
      pass,
      actual,
    );
    clientSections.push({ pin, actual, matched: pass });
  }
  collector.add(
    'client.pe',
    'client.sections.census',
    `all ${CLIENT_PE_PINS.sections.length} client PE sections match`,
    clientSections.every((entry) => entry.matched),
    { count: clientSections.length },
  );

  const elfByProcess = {};
  const rttiByProcess = {};
  const elfEvidence = {};
  for (const process of ['gamed', 'zoned']) {
    const buffer = loaded.get(process);
    let elf = null;
    let parseError = null;
    try {
      elf = parseElf32(buffer);
    } catch (error) {
      parseError = error?.message ?? String(error);
    }
    elfByProcess[process] = elf;
    collector.add(
      'elf.parse',
      `elf.parse.${process}`,
      `${process} canonical ELF32 parses for all pinned sections and symbols`,
      elf !== null,
      { error: parseError },
    );
    const pin = ELF_BINARY_PINS[process];
    const headerPass = Boolean(
      elf
      && elf.header.magic === '7f454c46'
      && elf.header.class === 1
      && elf.header.data === 1
      && elf.header.version === 1
      && elf.header.osabi === 0
      && elf.header.type === 2
      && elf.header.machine === 3
      && elf.header.elfVersion === 1
      && elf.header.entry === pin.header.entry
      && elf.header.programHeaderOffset === pin.header.programHeaderOffset
      && elf.header.sectionHeaderOffset === pin.header.sectionHeaderOffset
      && elf.header.programHeaderEntrySize === pin.header.programHeaderEntrySize
      && elf.header.programHeaderCount === pin.header.programHeaderCount
      && elf.header.sectionHeaderEntrySize === pin.header.sectionHeaderEntrySize
      && elf.header.sectionHeaderCount === pin.header.sectionHeaderCount
      && elf.header.sectionNameIndex === pin.header.sectionNameIndex,
    );
    collector.add(
      'elf.header',
      `elf.header.${process}`,
      `${process} ELF32/i386 header and table geometry match`,
      headerPass,
      elf?.header ?? null,
    );
    const pinnedSections = [];
    for (const sectionPin of pin.sections) {
      const actual = elf?.sections.find((section) => section.name === sectionPin.name) ?? null;
      const pass = Boolean(
        actual
        && actual.type === sectionPin.type
        && actual.address === sectionPin.address
        && actual.offset === sectionPin.offset
        && actual.size === sectionPin.size
        && actual.entrySize === sectionPin.entrySize
        && actual.sha256 === sectionPin.sha256,
      );
      collector.add(
        'elf.section',
        `elf.section.${process}.${sectionPin.name.slice(1)}`,
        `${process} ${sectionPin.name} geometry and SHA-256 match`,
        pass,
        actual
          ? {
              type: actual.type,
              address: actual.address,
              offset: actual.offset,
              size: actual.size,
              entrySize: actual.entrySize,
              sha256: actual.sha256,
            }
          : null,
      );
      pinnedSections.push({ pin: sectionPin, actual, matched: pass });
    }
    collector.add(
      'elf.section',
      `elf.sections.${process}.census`,
      `all ${pin.sections.length} pinned ${process} ELF sections match`,
      pinnedSections.every((entry) => entry.matched),
      { count: pinnedSections.length },
    );
    elfEvidence[process] = {
      parseError,
      header: elf?.header ?? null,
      programHeaders: elf?.programHeaders ?? [],
      sectionCount: elf?.sections.length ?? null,
      symbolCount: elf?.symbolCount ?? null,
      functionSymbolCount: elf?.functionSymbols.length ?? null,
      pinnedSections: pinnedSections.map(({ pin: sectionPin, actual, matched }) => ({
        name: sectionPin.name,
        expectedSha256: sectionPin.sha256,
        actual: actual
          ? {
              type: actual.type,
              address: actual.address,
              offset: actual.offset,
              size: actual.size,
              entrySize: actual.entrySize,
              sha256: actual.sha256,
            }
          : null,
        matched,
      })),
    };
    if (elf) {
      try {
        const rtti = parseStabTypes(buffer, elf);
        rttiByProcess[process] = rtti;
        collector.add(
          'rtti.parse',
          `rtti.parse.${process}`,
          `${process} .stabstr RTTI table parses with pinned section identity`,
          rtti.section.sha256
            === pin.sections.find((section) => section.name === '.stabstr').sha256,
          {
            rawEntryCount: rtti.rawEntryCount,
            typedEntryCount: rtti.typedEntryCount,
            candidateNameCount: rtti.candidateNameCount,
          },
        );
      } catch (error) {
        rttiByProcess[process] = null;
        collector.add(
          'rtti.parse',
          `rtti.parse.${process}`,
          `${process} .stabstr RTTI table parses`,
          false,
          { error: error?.message ?? String(error) },
        );
      }
    }
  }

  const functions = [];
  for (const pin of FUNCTION_PINS) {
    const elf = elfByProcess[pin.process];
    const buffer = loaded.get(pin.process);
    const matches = elf
      ? elf.functionSymbols.filter(
          (symbol) =>
            symbol.name === pin.symbol && symbol.address === pin.address,
        )
      : [];
    const symbol = matches.length === 1 ? matches[0] : null;
    const bytes = sliceAtAddress(buffer, pin.address, pin.size);
    const actualSha256 = bytes ? sha256(bytes) : null;
    const pass = Boolean(
      symbol
      && symbol.stSize === pin.size
      && actualSha256 === pin.sha256,
    );
    collector.add(
      'elf.function',
      `function.${pin.process}.${pin.symbol}`,
      `${pin.process} ${pin.symbol} @${hex32(pin.address)}/${pin.size}B exact symbol bytes and SHA-256 match`,
      pass,
      {
        address: hex32(pin.address),
        stSize: symbol?.stSize ?? null,
        actualSha256,
        expectedSha256: pin.sha256,
        role: pin.role,
      },
    );
    functions.push({
      process: pin.process,
      symbol: pin.symbol,
      address: hex32(pin.address),
      size: pin.size,
      expectedSha256: pin.sha256,
      actualSha256,
      stSize: symbol?.stSize ?? null,
      role: pin.role,
      matched: pass,
    });
  }
  collector.add(
    'elf.function',
    'function.census',
    `all ${FUNCTION_PINS.length} pinned function symbol slices match`,
    functions.every((entry) => entry.matched),
    { count: functions.length },
  );

  const anchors = [];
  for (const pin of BINARY_ANCHORS) {
    const functionPin = FUNCTION_PINS.find(
      (entry) => entry.process === pin.process && entry.symbol === pin.symbol,
    );
    const bytes = functionPin
      ? sliceAtAddress(
          loaded.get(pin.process),
          functionPin.address,
          functionPin.size,
        )
      : null;
    const expected = Buffer.from(pin.hex, 'hex');
    const occurrences = [];
    if (bytes) {
      if (pin.offset > 0) {
        if (
          pin.offset + expected.length <= bytes.length
          && bytes.subarray(pin.offset, pin.offset + expected.length).equals(expected)
        ) {
          occurrences.push(pin.offset);
        }
      } else {
        let cursor = 0;
        while (cursor <= bytes.length - expected.length) {
          const index = bytes.indexOf(expected, cursor);
          if (index < 0) break;
          occurrences.push(index);
          cursor = index + 1;
        }
      }
    }
    const pass = Boolean(functionPin && occurrences.length > 0);
    collector.add(
      'elf.anchor',
      `anchor.${pin.process}.${pin.label}`,
      `${pin.process} ${pin.symbol} contains exact anchor ${pin.hex}`,
      pass,
      {
        relativeOffsets: occurrences,
        occurrences: occurrences.length,
        label: pin.label,
      },
    );
    anchors.push({
      ...pin,
      relativeOffsets: occurrences,
      occurrences: occurrences.length,
      matched: pass,
    });
  }
  collector.add(
    'elf.anchor',
    'anchor.census',
    `all ${BINARY_ANCHORS.length} binary instruction anchors match inside their pinned functions`,
    anchors.every((entry) => entry.matched),
    { count: anchors.length },
  );

  let e85Registry = null;
  let e85ParseError = null;
  try {
    e85Registry = parseJsonBuffer(loaded.get('e85Registry'), 'E85 opcode registry');
  } catch (error) {
    e85ParseError = error?.message ?? String(error);
  }
  let e95Matrix = null;
  let e95ParseError = null;
  try {
    e95Matrix = parseJsonBuffer(loaded.get('e95Matrix'), 'E95 handler matrix');
  } catch (error) {
    e95ParseError = error?.message ?? String(error);
  }
  collector.add(
    'route.fixture',
    'route.e85-shape',
    'E85 registry parses with exact gamed/zoned registration baselines',
    Boolean(
      e85Registry
      && e85Registry.processes?.gamed?.registered?.length === 60
      && e85Registry.processes?.zoned?.registered?.length === 231
      && e85Registry.processes?.gamed?.binary?.sha256
        === INPUT_SPECS.find((spec) => spec.id === 'gamed').sha256
      && e85Registry.processes?.zoned?.binary?.sha256
        === INPUT_SPECS.find((spec) => spec.id === 'zoned').sha256,
    ),
    {
      error: e85ParseError,
      gamedRegistered: e85Registry?.processes?.gamed?.registered?.length ?? null,
      zonedRegistered: e85Registry?.processes?.zoned?.registered?.length ?? null,
    },
  );
  collector.add(
    'route.fixture',
    'route.e95-shape',
    'E95 handler matrix parses with exact handler/reference/decode baselines',
    Boolean(
      e95Matrix
      && e95Matrix.handlers?.length === 294
      && e95Matrix.summary?.totalUniqueHandlers === 294
      && e95Matrix.summary?.totalHandlerReferences === 296
      && e95Matrix.summary?.unresolved === 0
      && e95Matrix.summary?.decodeFailures === 0
      && e95Matrix.registryBaseline?.gamed?.registeredOpcodes === 60
      && e95Matrix.registryBaseline?.zoned?.registeredOpcodes === 231,
    ),
    {
      error: e95ParseError,
      handlers: e95Matrix?.handlers?.length ?? null,
      summary: e95Matrix?.summary ?? null,
    },
  );

  const routes = [];
  for (const pin of ROUTE_PINS) {
    const buffer = loaded.get(pin.process);
    const registryRows =
      e85Registry?.processes?.[pin.process]?.registered?.filter(
        (row) => row.opcode === pin.opcode,
      ) ?? [];
    const registryRow = registryRows.length === 1 ? registryRows[0] : null;
    const e85Handlers =
      registryRow?.handlers?.filter((handler) => handler.name === pin.handler) ?? [];
    const e85Handler = e85Handlers.length === 1 ? e85Handlers[0] : null;
    const e95Handlers =
      e95Matrix?.handlers?.filter(
        (handler) =>
          handler.process === pin.process
          && handler.handler === pin.handler
          && Array.isArray(handler.opcodes)
          && handler.opcodes.includes(pin.opcode),
      ) ?? [];
    const e95Handler = e95Handlers.length === 1 ? e95Handlers[0] : null;
    const address = Number.isSafeInteger(e85Handler?.address)
      ? e85Handler.address
      : null;
    const size = Number.isSafeInteger(e85Handler?.symbolSize)
      ? e85Handler.symbolSize
      : null;
    const bytes = address && size
      ? sliceAtAddress(buffer, address, size)
      : null;
    const actualSha256 = bytes ? sha256(bytes) : null;
    const actualEntryFirst16Hex = bytes
      ? bytes.subarray(0, Math.min(16, bytes.length)).toString('hex')
      : null;
    const e85Pass = Boolean(
      registryRow
      && e85Handler
      && bytes
      && e85Handler.entryFirst16Hex === actualEntryFirst16Hex
      && e85Handler.symbolSpanSha256 === actualSha256,
    );
    collector.add(
      'route.e85',
      `route.e85.${pin.process}.${pin.opcode}.${pin.handler}`,
      `${pin.process} ${pin.opcode} maps to ${pin.handler} in E85 and matches the binary`,
      e85Pass,
      {
        registryRows: registryRows.length,
        matchingHandlers: e85Handlers.length,
        address: address === null ? null : hex32(address),
        size,
        actualEntryFirst16Hex,
        actualSha256,
      },
    );
    const e95Pass = Boolean(
      e95Handler
      && e85Handler
      && e95Handler.address === hex32(e85Handler.address)
      && e95Handler.symbolSize === e85Handler.symbolSize
      && e95Handler.entryFirst16Hex === actualEntryFirst16Hex
      && e95Handler.spanSha256 === actualSha256,
    );
    collector.add(
      'route.e95',
      `route.e95.${pin.process}.${pin.opcode}.${pin.handler}`,
      `${pin.process} ${pin.opcode}/${pin.handler} joins E95 downlink metadata to E85 and the binary`,
      e95Pass,
      {
        matchingHandlers: e95Handlers.length,
        address: e95Handler?.address ?? null,
        size: e95Handler?.symbolSize ?? null,
        opcodes: e95Handler?.opcodes ?? [],
      },
    );
    const binaryPass = Boolean(
      bytes
      && actualSha256 === e85Handler?.symbolSpanSha256
      && actualSha256 === e95Handler?.spanSha256
      && actualEntryFirst16Hex === e85Handler?.entryFirst16Hex
      && actualEntryFirst16Hex === e95Handler?.entryFirst16Hex,
    );
    collector.add(
      'route.binary',
      `route.binary.${pin.process}.${pin.opcode}.${pin.handler}`,
      `${pin.process} ${pin.handler} binary slice agrees with both E85 and E95 pins`,
      binaryPass,
      {
        address: address === null ? null : hex32(address),
        size,
        actualEntryFirst16Hex,
        actualSha256,
      },
    );
    routes.push({
      ...pin,
      e85Matched: e85Pass,
      e95Matched: e95Pass,
      binaryMatched: binaryPass,
      address: address === null ? null : hex32(address),
      size,
      actualEntryFirst16Hex,
      actualSha256,
    });
  }
  collector.add(
    'route',
    'route.census',
    `all ${ROUTE_PINS.length} social up/down routes join E85, E95 and exact binary slices`,
    routes.every(
      (entry) => entry.e85Matched && entry.e95Matched && entry.binaryMatched,
    ),
    { count: routes.length },
  );

  const rttiRecords = [];
  for (const pin of RTTI_PINS) {
    const perProcess = {};
    for (const process of ['gamed', 'zoned']) {
      const index = rttiByProcess[process];
      const candidates = index ? index.find(pin.name, pin.size) : [];
      const normalizedAnchors = pin.anchors.map(normalizeStabTypeDescription);
      const candidateChecks = candidates.map((candidate) => ({
        normalizedSha256: candidate.normalizedSha256,
        missingAnchors: normalizedAnchors.filter(
          (anchor) => !candidate.normalized.includes(anchor),
        ),
        matched: normalizedAnchors.every((anchor) =>
          candidate.normalized.includes(anchor),
        ),
      }));
      const pass = Boolean(
        candidates.length > 0
        && candidateChecks.every((entry) => entry.matched),
      );
      collector.add(
        'rtti.pin',
        `rtti.${process}.${pin.name}`,
        `${process} ${pin.name} exists at size ${pin.size} with all pinned field anchors`,
        pass,
        {
          candidateCount: candidates.length,
          candidates: candidateChecks,
          sizeVariants: index?.sizeVariants(pin.name) ?? [],
        },
      );
      perProcess[process] = {
        candidates: candidates.length,
        normalizedShas: [
          ...new Set(candidateChecks.map((entry) => entry.normalizedSha256)),
        ].sort(),
        sizeVariants: index?.sizeVariants(pin.name) ?? [],
        matched: pass,
      };
    }
    const crossProcessPass = Boolean(
      perProcess.gamed.normalizedShas.length > 0
      && perProcess.zoned.normalizedShas.length > 0
      && isDeepStrictEqual(
        perProcess.gamed.normalizedShas,
        perProcess.zoned.normalizedShas,
      ),
    );
    collector.add(
      'rtti.cross',
      `rtti.cross.${pin.name}`,
      `${pin.name} normalized RTTI shape agrees between gamed and zoned`,
      crossProcessPass,
      perProcess,
    );
    if (pin.name === 't_AddTradeItem2') {
      for (const process of ['gamed', 'zoned']) {
        collector.add(
          'rtti.variant',
          `rtti.variant.${process}.t_AddTradeItem2`,
          `${process} preserves the legacy 60B and current 64B t_AddTradeItem2 descriptors`,
          isDeepStrictEqual(perProcess[process].sizeVariants, [60, 64]),
          { sizeVariants: perProcess[process].sizeVariants },
        );
      }
    }
    rttiRecords.push({
      name: pin.name,
      size: pin.size,
      anchors: pin.anchors,
      gamed: perProcess.gamed,
      zoned: perProcess.zoned,
      crossProcessMatched: crossProcessPass,
    });
  }
  collector.add(
    'rtti',
    'rtti.census',
    `all ${RTTI_PINS.length} RTTI descriptors match both server binaries`,
    rttiRecords.every(
      (entry) =>
        entry.gamed.matched
        && entry.zoned.matched
        && entry.crossProcessMatched,
    ),
    { count: rttiRecords.length },
  );

  const binaryLatin1 = {
    gamed: loaded.get('gamed')?.toString('latin1') ?? '',
    zoned: loaded.get('zoned')?.toString('latin1') ?? '',
  };
  const requiredSql = [];
  for (let index = 0; index < SQL_EXPECTATIONS.required.length; index += 1) {
    const text = SQL_EXPECTATIONS.required[index];
    const hits = [];
    for (const process of ['gamed', 'zoned']) {
      const buffer = loaded.get(process);
      if (!buffer) continue;
      const offset = buffer.indexOf(Buffer.from(text, 'latin1'));
      if (offset >= 0) hits.push({ process, offset });
    }
    const pass = hits.length > 0;
    const id = `sql.required.${String(index + 1).padStart(2, '0')}`;
    collector.add(
      'sql.text',
      id,
      `canonical SQL literal is present in gamed or zoned: ${text}`,
      pass,
      { text, hits },
    );
    requiredSql.push({ id, text, hits, matched: pass });
  }
  const forbiddenSql = [];
  for (const process of ['gamed', 'zoned']) {
    for (let index = 0; index < SQL_EXPECTATIONS.forbiddenSqlPatterns.length; index += 1) {
      const pattern = SQL_EXPECTATIONS.forbiddenSqlPatterns[index];
      pattern.lastIndex = 0;
      const match = binaryLatin1[process].match(pattern);
      const pass = match === null;
      const id = `sql.forbidden.${process}.${String(index + 1).padStart(2, '0')}`;
      collector.add(
        'sql.text',
        id,
        `${process} does not contain forbidden SQL pattern ${pattern}`,
        pass,
        { pattern: String(pattern), match: match?.slice(0, 120) ?? null },
      );
      forbiddenSql.push({
        process,
        pattern: String(pattern),
        matched: pass,
        match: match?.slice(0, 120) ?? null,
      });
    }
  }
  const sendmailNeedle = '/usr/lib/sendmail -t -oi';
  const sendmailOffset = loaded.get('gamed')?.indexOf(Buffer.from(sendmailNeedle, 'latin1')) ?? -1;
  collector.add(
    'sql.text',
    'mail.sendmail.command',
    'gamed .rodata embeds exact /usr/lib/sendmail -t -oi command',
    sendmailOffset >= 0,
    { needle: sendmailNeedle, offset: sendmailOffset },
  );

  let ddl = null;
  let ddlParseError = null;
  try {
    ddl = parseDdlSchema(loaded.get('chardevSql'));
  } catch (error) {
    ddlParseError = error?.message ?? String(error);
  }
  collector.add(
    'sql.ddl',
    'sql.ddl.parse',
    'CharDev.sql parses into CREATE TABLE definitions',
    Boolean(ddl && ddl.tableNames.length > 0),
    {
      error: ddlParseError,
      tableCount: ddl?.tableNames.length ?? null,
      duplicateTables: ddl?.duplicateTables ?? [],
    },
  );
  const ddlTableNames = ddl?.tableNames ?? [];
  collector.add(
    'sql.ddl',
    'sql.ddl.table-set',
    `CharDev.sql contains exactly ${SQL_EXPECTATIONS.tableCount} unique pinned tables`,
    Boolean(
      ddl
      && ddlTableNames.length === SQL_EXPECTATIONS.tableCount
      && ddl.duplicateTables.length === 0
      && isDeepStrictEqual([...ddlTableNames].sort(), [...SQL_EXPECTATIONS.allTables].sort()),
    ),
    {
      tableCount: ddlTableNames.length,
      duplicateTables: ddl?.duplicateTables ?? [],
      tableNames: ddlTableNames,
    },
  );
  for (const table of SQL_EXPECTATIONS.expectedTables) {
    const present = Object.hasOwn(ddl?.tablesByName ?? {}, table);
    collector.add(
      'sql.ddl',
      `sql.ddl.required.${table}`,
      `CharDev.sql contains required table ${table}`,
      present,
      { columns: Object.keys(ddl?.tablesByName?.[table] ?? {}).length },
    );
  }
  for (const table of SQL_EXPECTATIONS.absentTables) {
    const absent = Boolean(ddl) && !Object.hasOwn(ddl.tablesByName, table);
    collector.add(
      'sql.ddl',
      `sql.ddl.absent.${table}`,
      `CharDev.sql does not invent table ${table}`,
      absent,
      { absent },
    );
  }
  const ddlColumns = [];
  for (const pin of DDL_COLUMN_PINS) {
    const rawColumns = ddl?.tablesByName?.[pin.table] ?? [];
    const actualColumns = rawColumns.map((column) => column.name);
    const duplicates = actualColumns.filter(
      (name, index) => actualColumns.indexOf(name) !== index,
    );
    const missing = pin.columns.filter((name) => !actualColumns.includes(name));
    const pass = Boolean(
      rawColumns.length > 0
      && duplicates.length === 0
      && missing.length === 0
      && (!pin.exact || isDeepStrictEqual(actualColumns, [...pin.columns])),
    );
    collector.add(
      'sql.ddl',
      `sql.ddl.columns.${pin.table}`,
      `CharDev.sql ${pin.table} ${pin.exact ? 'exact' : 'required'} columns match (${pin.columns.length})`,
      pass,
      {
        expectedColumns: pin.columns,
        actualColumns,
        missing,
        duplicateColumns: duplicates,
        exact: pin.exact,
      },
    );
    ddlColumns.push({
      table: pin.table,
      exact: pin.exact,
      expectedColumns: [...pin.columns],
      actualColumns,
      missing,
      duplicateColumns: duplicates,
      matched: pass,
    });
  }
  const friendColumns = ddl?.tablesByName?.ICharFriends?.map((column) => column.name) ?? [];
  collector.add(
    'sql.ddl',
    'sql.ddl.friend-slot-abi',
    'ICharFriends exposes Fr01..Fr20 while friend logic scans only slots 0..17',
    Boolean(
      friendColumns.includes('Fr18')
      && friendColumns.includes('Fr19')
      && friendColumns.includes('Fr20')
      && !friendColumns.includes('Fr21'),
    ),
    {
      logicCapacity: 18,
      ddlSlots: friendColumns.filter((name) => /^Fr\d\d$/u.test(name)),
      unusedByLogic: ['Fr19', 'Fr20'],
    },
  );

  const models = buildModelEvidence();
  const modelExpectations = evaluateModelEvidence(models);
  for (const expectation of modelExpectations) {
    const area = `model.${expectation.id.split('.')[0]}`;
    collector.add(
      area,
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
    status:
      failedAssertionIds.length === 0
        ? 'static-and-model-verified'
        : 'failed',
    evidenceLevel: STATUS,
    routeKey: ROUTE_KEY,
    staticOnly: true,
    runtimeClaim: false,
    inputs: inputRecords,
    frozenSummaries: {
      e85: {
        gamedRegistered: e85Registry?.processes?.gamed?.registered?.length ?? null,
        zonedRegistered: e85Registry?.processes?.zoned?.registered?.length ?? null,
        routesPinned: ROUTE_PINS.length,
      },
      e95: {
        handlers: e95Matrix?.handlers?.length ?? null,
        uniqueHandlers: e95Matrix?.summary?.totalUniqueHandlers ?? null,
        handlerReferences: e95Matrix?.summary?.totalHandlerReferences ?? null,
        unresolved: e95Matrix?.summary?.unresolved ?? null,
        decodeFailures: e95Matrix?.summary?.decodeFailures ?? null,
      },
      sql: {
        requiredLiterals: SQL_EXPECTATIONS.required.length,
        forbiddenPatterns: SQL_EXPECTATIONS.forbiddenSqlPatterns.length,
        ddlTables: SQL_EXPECTATIONS.tableCount,
      },
      pins: {
        functions: FUNCTION_PINS.length,
        routes: ROUTE_PINS.length,
        rtti: RTTI_PINS.length,
        anchors: BINARY_ANCHORS.length,
        ddlTablesChecked: DDL_COLUMN_PINS.length,
      },
    },
    staticEvidence: {
      clientPe: {
        parseError: clientPeError,
        header: clientPe
          ? {
              mz: clientPe.mz,
              peOffset: clientPe.peOffset,
              machine: clientPe.machine,
              sectionCount: clientPe.sectionCount,
              optionalMagic: clientPe.optionalMagic,
              imageBase: clientPe.imageBase,
              entryRva: clientPe.entryRva,
            }
          : null,
        sections: clientSections.map(({ pin, actual, matched }) => ({
          name: pin.name,
          expected: pin,
          actual,
          matched,
        })),
      },
      elf: elfEvidence,
      functions,
      anchors,
      rtti: {
        descriptors: rttiRecords,
        parsed: Object.fromEntries(
          Object.entries(rttiByProcess).map(([process, index]) => [
            process,
            index
              ? {
                  rawEntryCount: index.rawEntryCount,
                  typedEntryCount: index.typedEntryCount,
                  candidateNameCount: index.candidateNameCount,
                }
              : null,
          ]),
        ),
      },
      routes,
      sql: {
        requiredSql,
        forbiddenSql,
        sendmailCommand: { needle: sendmailNeedle, offset: sendmailOffset },
        ddl: {
          parseError: ddlParseError,
          tables: ddlTableNames,
          columns: ddlColumns,
        },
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
  if (!Array.isArray(assertions)) throw new TypeError('assertions must be an array');
  const failed = assertions.filter((entry) => entry.pass !== true);
  if (failed.length > 0) {
    throw new Error(
      `assertion gate failed: ${failed.map((entry) => entry.id).join(', ')}`,
    );
  }
  return true;
}

const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  '好友容量按原版 18 槽（索引 0..17）落地并显式保留 ICharFriends Fr19/Fr20 未使用列；不得按 20 槽静默扩权。',
  '黑名单按原版 20 槽（索引 0..19）落地；删除成功哨兵为 20，添加比较 packet+0x24 与 1。',
  '聊天 legacy/unicode 分别对 payload Len 上限 422/412 fail-closed，超限不得截断后继续发送；终止符分别为 1/2 字节。',
  'zoned 过滤保存 General/Party/Guild/Nation 四位 0x8000/0x4000/0x2000/0x1000，但向 gamed 仅转发 Party/Guild/Nation；gamed 使用 0x20/0x10/0x08 且无 General 位。',
  '邮件拒收仅接受 OnOff=1/2；成功返回 8/9，DB 错误返回 5。无 PlayerMail 行时默认 accept 并插入 (UID,0,\'accept\')，缺行不得视为拒收。',
  '邮件计数 increase 缺行插入 (UID,1,\'accept\')，有行 NumOfMails+1；reset 写 0；读取失败返回 0，increase/reset DB 错误返回 5。',
  '公会 member ID 仅分配 0..249，成员数 249 仍可分配 249、250 直接失败；公告与邀请/接受门槛严格按 title 1/2，公告最多 127 字节。',
  '组队创建写入首二人并把非零 PartyFlag 归一为 1；add_group_member 接续到 8 人；删除后成员数 <=1 时销毁 group。',
  '摊位按 10 个 UnitPrice 槽与 StallName 24B/320B 两版解析，库存不足拒绝，扣到 0 时售罄并删除库存项；ICharLog 成功 (action=3,cause=8)、失败 (action=4,cause=9)。',
  '交易状态机按 0/1/2/3 与双端确认握手实现；只有双方都进入 3 才执行双向槽检查与提交，取消、拒绝槽检查或强制终止必须回滚临时槽和金钱。',
  '不实现臆造的 Auction/Merchant 拍卖协议；Merchant 仅是 NPC 商店数据表，社交交易闭环使用 P2P stall/trade 协议。',
  't_AddTradeItem2 新旧 60B/64B RTTI 并存，实现按现行 64B 结构并保留旧帧兼容边界测试。',
  '正向接线必须保留房间/公会/队伍/交易运行态与数据库事务测试边界；静态模型不得被标成 A-closed 或运行态 1:1。',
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
    staticOnly: true,
    runtimeClaim: false,
    documentSchemas: jsonValue(ARTIFACT_SCHEMAS),
    artifactRoles: {
      'schema.json': 'E157 artifact/schema census and static-only declaration',
      'contract.json': 'E157 social protocol/RTTI/SQL/function/anchor contract and implementation requirements',
      'evidence.json': 'deterministic ELF/PE/RTTI/route/SQL/model assertions and observed values',
      'residuals.json': 'E157-R01..R11 all-open runtime/DB/product residual register',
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
    boundary: {
      staticOnly: true,
      runtimeClaim: false,
      liveRuntimeObserved: false,
      productionEquivalentClaimed: false,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function buildContractDocument(evidence) {
  const gamedRoutes = ROUTE_PINS.filter((pin) => pin.process === 'gamed').length;
  const zonedRoutes = ROUTE_PINS.filter((pin) => pin.process === 'zoned').length;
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
    staticOnly: true,
    runtimeClaim: false,
    protocol: {
      packetHeader: {
        bytes: 8,
        magic: '0xB38C',
        lengthField: 'u16le payload length accepted 2..506',
        payloadOffset: 8,
        source: 'E85/E95 frozen registries',
      },
      routePinCounts: {
        total: ROUTE_PINS.length,
        gamed: gamedRoutes,
        zoned: zonedRoutes,
      },
      routes: jsonValue(ROUTE_PINS),
    },
    staticPins: {
      functions: jsonValue(FUNCTION_PINS),
      rtti: jsonValue(RTTI_PINS),
      sql: {
        required: [...SQL_EXPECTATIONS.required],
        forbiddenPatterns: SQL_EXPECTATIONS.forbiddenSqlPatterns.map((pattern) => String(pattern)),
        expectedTables: [...SQL_EXPECTATIONS.expectedTables],
        absentTables: [...SQL_EXPECTATIONS.absentTables],
        tableCount: SQL_EXPECTATIONS.tableCount,
        allTables: [...SQL_EXPECTATIONS.allTables],
        ddlColumns: jsonValue(DDL_COLUMN_PINS),
      },
      binaryAnchors: jsonValue(BINARY_ANCHORS),
      elfSections: jsonValue(ELF_BINARY_PINS),
      clientPe: jsonValue(CLIENT_PE_PINS),
    },
    modelContract: {
      friend: {
        capacity: 18,
        abiTailSlot: 17,
        ddlColumnsFr01ThroughFr20: true,
        guardRules: ['empty-target-name', 'self-add-forbidden', 'duplicate', 'capacity-full'],
      },
      ignore: {
        capacity: 20,
        abiTailSlot: 19,
        deleteSuccessSentinel: 20,
        addFlagAbsoluteOffset: '0x24',
        guardRules: ['empty-target-name', 'duplicate', 'capacity-full', 'not-present'],
      },
      channel: {
        legacy: { maxAccepted: 422, rttiArrayLength: 421, terminatorBytes: 1 },
        unicode: { maxAccepted: 412, rttiArrayLength: 411, terminatorBytes: 2 },
        overhaul: 'over-limit rejects; no clamp-and-continue',
      },
      mail: {
        rejectionAcceptedOnOff: [1, 2],
        responseCodes: { successAccept: 8, successReject: 9, dbError: 5, recipientRejected: 6 },
        recipientMissingRowDefault: 'accept',
        externalCommand: '/usr/lib/sendmail -t -oi',
      },
      party: {
        capacity: 8,
        initialMembers: 2,
        partyFlagNormalization: 'nonzero -> 1',
        disbandDestroyAtOrBelow: 1,
      },
      guild: {
        memberIdRange: [0, 249],
        memberCountRejectAbove: 249,
        titleWriteBands: [1, 2],
        boardMaxCopiedBytes: 127,
      },
      stall: {
        priceSlots: 10,
        legacyStallNameBytes: 24,
        unicodeStallNameBytes: 320,
        logSuccess: { action: 3, cause: 8 },
        logFailure: { action: 4, cause: 9 },
      },
      trade: {
        stateByteOffset: 'spawn+0x95',
        states: { 0: 'idle', 1: 'open', 2: 'fixed', 3: 'confirmed' },
        preconditions: {
          1: 'target busy flag 0x10',
          2: 'self busy flag 0x10',
          3: 'self fields 0x184=2,0x188=1 and partner pointer matches',
          0: 'otherwise failed',
        },
        commitRequires: 'self=2, partner=3 then both slot checks pass',
      },
      tAddTradeItem2Layouts: [60, 64],
    },
    corrections: jsonValue(CONTRACT_CORRECTIONS),
    implementationRequirements: [...IMPLEMENTATION_REQUIREMENTS],
    residualIds: RESIDUALS.map((entry) => entry.id),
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
    openIds: residuals
      .filter((entry) => entry.status === 'open')
      .map((entry) => entry.id),
    residuals,
    boundary:
      'E157-R01..R11 全部保持 open；静态字节、路由、SQL、DDL 与确定性模型不关闭实时 DB/事务、sendmail、跨服并发、客户端 UI、Web 接线或运行态 1:1 残余。',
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
    'schema.json': 'canonical E157 schema, artifact census and static-only boundary',
    'contract.json': 'canonical E157 social protocol, RTTI, SQL, implementation rules and residuals',
    'evidence.json': 'canonical ELF/PE/RTTI/route/SQL/model evidence and 664-assertion proof',
    'residuals.json': 'canonical E157-R01..R11 all-open residual register',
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
      routes: ROUTE_PINS.length,
      rttiDescriptors: RTTI_PINS.length,
      binaryAnchors: BINARY_ANCHORS.length,
      sqlRequired: SQL_EXPECTATIONS.required.length,
      ddlTables: SQL_EXPECTATIONS.tableCount,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter((entry) => entry.status === 'open').length,
      corrections: CONTRACT_CORRECTIONS.length,
      implementationRequirements: IMPLEMENTATION_REQUIREMENTS.length,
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
      script: { logicalPath: SCRIPT_RELATIVE_PATH, outputSetMember: false },
      test: { logicalPath: TEST_RELATIVE_PATH, outputSetMember: false },
      report: { logicalPath: REPORT_RELATIVE_PATH, outputSetMember: false },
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

function createE157Bundle(evidence = verifyE157SocialEvidence()) {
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
      if (!buffer) throw new Error(`E157 bundle missing ${name}`);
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
  assertE157BundleInvariants(bundle);
  return bundle;
}

export function assertE157BundleInvariants(bundle) {
  const { manifest, files, evidence } = bundle;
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
    throw new Error('E157 manifest root declaration mismatch');
  }
  assertSameValue(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E157 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E157 manifest self-exclusion mismatch');
  }
  assertSameValue(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E157 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) throw new Error(`E157 invalid buffer ${name}`);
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
      throw new Error(`E157 manifest pin mismatch for ${name}`);
    }
  }
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds !== evidence.verification.assertionsCount
  ) {
    throw new Error('E157 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E157 residuals must all stay open');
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
  assertSameValue(shape.files, [...ARTIFACT_NAMES].sort(), `${label} exact file set`);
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
  };
}

export function verifyE157SocialOutputArtifacts({
  outputDirectory = DEFAULT_OUTPUT_DIRECTORY,
  ...inputOptions
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const evidence = verifyE157SocialEvidence(inputOptions);
  const bundle = createE157Bundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeE157SocialArtifacts({
  outputDirectory = DEFAULT_OUTPUT_DIRECTORY,
  ...inputOptions
} = {}) {
  const firstEvidence = verifyE157SocialEvidence(inputOptions);
  const firstBundle = createE157Bundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyE157SocialEvidence(inputOptions);
  const secondBundle = createE157Bundle(secondEvidence);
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
    `Usage: node ${SCRIPT_RELATIVE_PATH} [--verify|--write|--help]`,
    '',
    '  --verify       verify frozen inputs, static/model assertions, and exact five-file output',
    '  --write        double-write the exact five-file E157 set and byte-read back both passes',
    '  --help         show this help without reading project inputs',
    '',
    'No arguments: identical to --verify.',
    'Environment: GAYAX_E157_OUTPUT_DIR, GAYAX_E157_SERVER_ROOT.',
    '',
  ].join('\n');
}

export async function runCli(
  argv = [],
  {
    outputDirectory,
    serverRoot = process.env.GAYAX_E157_SERVER_ROOT || undefined,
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
  const resolvedOutputDirectory = outputDirectory
    ?? (process.env.GAYAX_E157_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E157_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY);
  try {
    const result = options.write
      ? writeE157SocialArtifacts({
          outputDirectory: resolvedOutputDirectory,
          serverRoot,
        })
      : verifyE157SocialOutputArtifacts({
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
    return { mode: 'error', exitCode: 1, error: message };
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
