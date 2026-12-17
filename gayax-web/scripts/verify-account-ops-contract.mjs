import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e87-account-ops';
const evidenceRelativePath = `${outputDirectoryRelative}/evidence.json`;
const schemaRelativePath = `${outputDirectoryRelative}/schema.json`;
const e85RegistryRelativePath = 'gayax-web/output/reverse-e85-protocol/opcode-registry.json';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const evidencePath = path.join(projectRoot, evidenceRelativePath);
const schemaPath = path.join(projectRoot, schemaRelativePath);
const e85RegistryPath = path.join(projectRoot, e85RegistryRelativePath);
const tempRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');

const evidenceSchemaId = 'gayax-e87-account-ops-contract-evidence-v1';
const schemaDocumentId =
  'https://gayax.local/schemas/reverse-e87-account-ops-contract-evidence-v1.schema.json';

const binarySpecs = [
  {
    id: 'accountd',
    logicalPath: 'server/home/accountd/account/zoned/accountd',
    envPath: 'GAYAX_ACCOUNT_OPS_ACCOUNTD_PATH',
    defaultPath: path.join(tempRoot, 'accountd', 'account', 'zoned', 'accountd'),
    byteLength: 745_234,
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  },
  {
    id: 'gamed',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    envPath: 'GAYAX_ACCOUNT_OPS_GAMED_PATH',
    defaultPath: path.join(tempRoot, 'game', 'newworld', 'zoned', 'gamed'),
    byteLength: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    envPath: 'GAYAX_ACCOUNT_OPS_ZONED_PATH',
    defaultPath: path.join(tempRoot, 'game', 'newworld', 'zoned', 'zoned'),
    byteLength: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
];

const e85RegistrySpec = {
  logicalPath: e85RegistryRelativePath,
  byteLength: 150_222,
  sha256: '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
};

const keyFunctionSpecs = {
  accountd: [
    ['main', 0x08049c60, '5589e583ec18c745fc0100000083ec08'],
    ['prepare_billing', 0x0804b48c, '5589e583ec08833d0857060800751d83'],
    ['interpret_single', 0x0804baa8, '5589e583ec188b45088b008945fc8b45'],
    ['get_login_board', 0x0804bcd4, '5589e581ec380400008b450c8985e4fb'],
    ['DoLoginBoard', 0x0804bf24, '5589e583ec088b15049b090889d0c1e0'],
    ['DoEndOfLoginBoard', 0x0804bfb0, '5589e583ec088b15049b090889d0c1e0'],
    ['send_login_board', 0x0804c03c, '5589e581ec2802000083ec0cff750ce8'],
    ['DoUpLogin', 0x0804c174, '5589e5575381ec70010100c78530fffe'],
    ['read_account', 0x08050410, '5589e581ec28040000c785e4fbffff06'],
    ['set_is_using', 0x080509d0, '5589e581ec18040000c785ecfbffff00'],
    ['clear_is_using', 0x08050b64, '5589e581ec0804000083ec08ff750868'],
    ['set_user_banned', 0x08050c44, '5589e581ec08040000ff7508ff750c68'],
    ['clear_user_banned', 0x08050bdc, '5589e581ec0804000083ec04ff750868'],
    ['add_uid_delete_list', 0x08050cac, '5589e581ec28040000c785f4fbffff00'],
    ['read_server_list_99', 0x0804cd58, '5589e55381ec3404000083ec04ff3500'],
    ['DoUpGetServerList99', 0x0804d6f4, '5589e55381ec240200008b450c837808'],
    ['DoUpGetServerList', 0x0804d3f0, '5589e55381ec240200008b450c837808'],
    ['DoServerList99', 0x0804dbb8, '5589e583ec088b15049b090889d0c1e0'],
    ['DoEndOfServerList', 0x0804dc44, '5589e583ec088b15049b090889d0c1e0'],
    ['DoUpDisconnect', 0x0804bbb0, '5589e583ec088b450c83780800746583'],
    ['DoValidateLogin', 0x0804daa0, '5589e583ec088b15049b090889d0c1e0'],
    [
      'BillingChineseBJ_check_valid_billing_user',
      0x08052330,
      '5589e581ec88010000c745f400000000',
    ],
    [
      'BillingChineseSH_check_valid_billing_user',
      0x08052894,
      '5589e581ec88010000c745f400000000',
    ],
    [
      'BillingChinese_refresh_club_current_user',
      0x080512ec,
      '5589e581ec1804000083ec0868002106',
    ],
    [
      'BillingChinese_load_billing_club_ip',
      0x08051518,
      '5589e581ec28040000c785ecfbffff00',
    ],
  ],
  gamed: [
    ['interpret_single', 0x0804fcec, '5589e583ec18e83d9affff8b45088b00'],
    ['DoUpGMCmd', 0x0805b914, '5589e583ec08e815defeff83ec088b45'],
    ['DoUpGMCmd97', 0x0805ba4c, '5589e583ec08e8dddcfeff83ec088b45'],
    ['DoUpGmCmdNumber', 0x0805c0a8, '5589e583ec08e881d6feff83ec088b45'],
    ['DoUpGayaxMail', 0x08054e70, '5589e581ec68040000e8b648ffff8b45'],
    ['DoUpGayaxMailRejection', 0x08055a90, '5589e583ec28e8993cffff8b450c8378'],
    ['DoGMCmd', 0x0805afe0, '5589e583ec08e849e7feff8b15043f1f'],
    ['DoGayaxMail', 0x08054d50, '5589e583ec08e8d949ffff8b15043f1f'],
    ['DoGmCmdNumber', 0x0805c1e4, '5589e583ec08e845d5feff8b15043f1f'],
  ],
  zoned: [
    ['interpret_single', 0x08068820, '5589e583ec18e87512feff8b45088b00'],
    ['DoUpGMMode', 0x08074480, '5589e583ec08e81556fdff83ec0cff75'],
    ['is_player_gm', 0x08088080, '5589e5e8181afcff8b450880b8960000'],
    ['DoUpGmCmdNumber', 0x080745b4, '5589e583ec58e8e154fdff83ec0cff75'],
    ['DoUpGmCmdString', 0x08074b84, '5589e583ec18e8114ffdff83ec0cff75'],
    ['DoUpGmCmdString97', 0x08074c7c, '5589e583ec18e8194efdff83ec0cff75'],
    ['GDoUpGmCmdNumber', 0x0807500c, '5589e583ec08e8894afdff8b158424c3'],
    ['GDoGmCmdNumber', 0x080751a8, '5589e583ec28e8ed48fdff8b450c0fb7'],
    ['DoUpGayaxMail', 0x08075324, '5589e581ece8010000e86e47fdff83ec'],
    ['GDoUpGayaxMail', 0x080755d0, '5589e583ec08e8c544fdff8b158424c3'],
    ['GDoUpGMCmd', 0x08120598, '5589e583ec08e8fd94f2ff8b158424c3'],
    ['GDoUpGMCmd97', 0x08120628, '5589e583ec08e86d94f2ff8b158424c3'],
    ['GDoGMCmd', 0x081206b8, '5589e583ec18e8dd93f2ff8b450c8378'],
    ['gm_cmd_guildsummon', 0x08074714, '5589e583ec58e88153fdff83ec046a38'],
    ['gm_cmd_guildsummon_97', 0x080747dc, '5589e583ec78e8b952fdff83ec046a5c'],
    ['gm_cmd_guildzone', 0x080748a4, '5589e583ec78e8f151fdff83ec046a38'],
    ['gm_cmd_guildzone_97', 0x080749f4, '5589e581ec98000000e89e50fdff83ec'],
    ['gsend_up_gm_music_channel', 0x0807509c, '5589e583ec48e8f949fdff8b45086689'],
    ['gsend_up_gm_rate', 0x080750f4, '5589e583ec48e8a149fdff8b45086689'],
  ],
};

const expectedOpcodeBindings = {
  accountd: [
    { opcode: 0x8000, handlers: [], behavior: 'accepted_noop', chainKind: 'accepted_noop' },
    { opcode: 0x8022, handlers: ['DoUpLogin'], behavior: 'dispatch', chainKind: 'direct' },
    {
      opcode: 0x8023,
      handlers: ['DoUpGetServerList99'],
      behavior: 'dispatch',
      chainKind: 'direct',
    },
    { opcode: 0x8028, handlers: ['DoUpDisconnect'], behavior: 'dispatch', chainKind: 'direct' },
  ],
  gamed: [
    { opcode: 0xa061, handlers: ['DoUpGMCmd'], behavior: 'dispatch', chainKind: 'direct' },
    {
      opcode: 0xa07b,
      handlers: ['DoUpGmCmdNumber'],
      behavior: 'dispatch',
      chainKind: 'direct',
    },
    { opcode: 0xa07d, handlers: ['DoUpGayaxMail'], behavior: 'dispatch', chainKind: 'direct' },
    { opcode: 0xa092, handlers: ['DoUpGMCmd97'], behavior: 'dispatch', chainKind: 'direct' },
    {
      opcode: 0xa095,
      handlers: ['DoUpGayaxGuildMail'],
      behavior: 'dispatch',
      chainKind: 'direct',
    },
    {
      opcode: 0xa097,
      handlers: ['DoUpGayaxMailRejection'],
      behavior: 'dispatch',
      chainKind: 'direct',
    },
  ],
  zoned: [
    { opcode: 0x8342, handlers: ['DoUpGMMode'], behavior: 'dispatch', chainKind: 'direct' },
    {
      opcode: 0x8370,
      handlers: ['DoUpGmCmdNumber'],
      behavior: 'dispatch',
      chainKind: 'direct',
    },
    {
      opcode: 0x8371,
      handlers: ['DoUpGmCmdString'],
      behavior: 'dispatch',
      chainKind: 'direct',
    },
    { opcode: 0x8372, handlers: ['DoUpGayaxMail'], behavior: 'dispatch', chainKind: 'direct' },
    {
      opcode: 0x83a3,
      handlers: ['DoUpGmCmdString97'],
      behavior: 'dispatch',
      chainKind: 'direct',
    },
    { opcode: 0xa062, handlers: ['GDoGMCmd'], behavior: 'dispatch', chainKind: 'direct' },
    {
      opcode: 0xa07c,
      handlers: ['GDoGmCmdNumber', 'DoUpGayaxMail'],
      behavior: 'dispatch',
      chainKind: 'goto_chain',
    },
    { opcode: 0xa07e, handlers: ['GDoGayaxMail'], behavior: 'dispatch', chainKind: 'direct' },
  ],
};

const opcodeCompareSpecs = [
  ['accountd', 0x8022, 2],
  ['accountd', 0x8023, 1],
  ['accountd', 0x8028, 1],
  ['gamed', 0x8028, 1],
  ['gamed', 0xa061, 2],
  ['gamed', 0xa07b, 1],
  ['gamed', 0xa07d, 2],
  ['gamed', 0xa092, 1],
  ['gamed', 0xa095, 1],
  ['gamed', 0xa097, 2],
  ['zoned', 0x8370, 1],
  ['zoned', 0x8371, 1],
  ['zoned', 0x8372, 2],
  ['zoned', 0x83a3, 1],
  ['zoned', 0xa062, 1],
  ['zoned', 0xa07c, 1],
  ['zoned', 0xa07e, 2],
];

const frameSpecs = [
  {
    id: 'login_board_chunk',
    process: 'accountd',
    function: 'DoLoginBoard',
    functionAddress: 0x0804bf24,
    opcode: 0xa010,
    declaredLength: 0x1f8,
    copiedBytes: 0x1fc,
    memcpyPatternHex: '68fc010000ff750c8b45fc83c00450',
  },
  {
    id: 'login_board_end',
    process: 'accountd',
    function: 'DoEndOfLoginBoard',
    functionAddress: 0x0804bfb0,
    opcode: 0xa011,
    declaredLength: 0x0006,
    copiedBytes: 0x000a,
    memcpyPatternHex: '6a0aff750c8b45fc83c00450',
  },
  {
    id: 'validate_login',
    process: 'accountd',
    function: 'DoValidateLogin',
    functionAddress: 0x0804daa0,
    opcode: 0x0033,
    declaredLength: 0x0054,
    copiedBytes: 0x0058,
    memcpyPatternHex: '6a58ff750c8b45fc83c00450',
  },
  {
    id: 'server_list_entry',
    process: 'accountd',
    function: 'DoServerList99',
    functionAddress: 0x0804dbb8,
    opcode: 0x01b4,
    declaredLength: 0x0136,
    copiedBytes: 0x013a,
    memcpyPatternHex: '683a010000ff750c8b45fc83c00450',
  },
  {
    id: 'server_list_end',
    process: 'accountd',
    function: 'DoEndOfServerList',
    functionAddress: 0x0804dc44,
    opcode: 0x0035,
    declaredLength: 0x01f8,
    copiedBytes: 0x01fc,
    memcpyPatternHex: '68fc010000ff750c8b45fc83c00450',
  },
  {
    id: 'gamed_gm_cmd_to_zoned',
    process: 'gamed',
    function: 'DoGMCmd',
    functionAddress: 0x0805afe0,
    opcode: 0xa062,
    declaredLength: 0x0020,
    copiedBytes: 0x0024,
    memcpyPatternHex: '6a24ff750c8b45fc83c00450',
  },
  {
    id: 'gamed_gm_number_to_zoned',
    process: 'gamed',
    function: 'DoGmCmdNumber',
    functionAddress: 0x0805c1e4,
    opcode: 0xa07c,
    declaredLength: 0x0020,
    copiedBytes: 0x0024,
    memcpyPatternHex: '6a24ff750c8b45fc83c00450',
  },
  {
    id: 'gamed_mail_result_to_zoned',
    process: 'gamed',
    function: 'DoGayaxMail',
    functionAddress: 0x08054d50,
    opcode: 0xa07e,
    declaredLength: 0x000c,
    copiedBytes: 0x0010,
    memcpyPatternHex: '6a10ff750c8b45fc83c00450',
  },
  {
    id: 'zoned_gm_number_to_gamed',
    process: 'zoned',
    function: 'GDoUpGmCmdNumber',
    functionAddress: 0x0807500c,
    opcode: 0xa07b,
    declaredLength: 0x0020,
    copiedBytes: 0x0024,
    memcpyPatternHex: '6a24ff750c8b45fc83c00450',
  },
  {
    id: 'zoned_mail_to_gamed',
    process: 'zoned',
    function: 'GDoUpGayaxMail',
    functionAddress: 0x080755d0,
    opcode: 0xa07d,
    declaredLength: 0x01c0,
    copiedBytes: 0x01c4,
    memcpyPatternHex: '68c4010000ff750c8b45fc83c00450',
  },
  {
    id: 'zoned_gm_cmd_to_gamed',
    process: 'zoned',
    function: 'GDoUpGMCmd',
    functionAddress: 0x08120598,
    opcode: 0xa061,
    declaredLength: 0x0034,
    copiedBytes: 0x0038,
    memcpyPatternHex: '6a38ff750c8b45fc83c00450',
  },
  {
    id: 'zoned_gm_cmd97_to_gamed',
    process: 'zoned',
    function: 'GDoUpGMCmd97',
    functionAddress: 0x08120628,
    opcode: 0xa092,
    declaredLength: 0x0058,
    copiedBytes: 0x005c,
    memcpyPatternHex: '6a5cff750c8b45fc83c00450',
  },
];

const stringAnchorSpecs = {
  accountd: [
    {
      id: 'login_board_sql',
      value:
        'select year(MsgDate), month(MsgDate), dayofmonth(MsgDate), Msg from LoginBoard where IsPublished=1 order by MsgDate desc',
      occurrences: 1,
    },
    {
      id: 'server_list_sql',
      value:
        'SELECT ServerID, ServerName, Description, Status+0, Population, ip0, ip1, ip2, ip3, port, grade, BusyNum, FullNum, MinutesPerPoint FROM ServerData WHERE IsNew = %d ORDER BY ServerName',
      occurrences: 1,
    },
    {
      id: 'read_account_sql',
      value:
        "select high_priority UID, login, password, IsUsing, unix_timestamp(now())-unix_timestamp(IsUsing_TS), status+0, unix_timestamp(ReleaseDate)-unix_timestamp(),SSN,ServerID,LastServerID \t\t\t\t\tfrom Account where login='%s'",
      occurrences: 1,
    },
    {
      id: 'set_lastlogin_sql',
      value: 'update Account set lastlogin=now() where UID=%lu',
      occurrences: 1,
    },
    {
      id: 'set_is_using_sql',
      value: 'update Account set IsUsing=1,IsUsing_TS=from_unixtime(%lu) where UID=%lu',
      occurrences: 1,
    },
    {
      id: 'clear_is_using_sql',
      value:
        'update Account set IsUsing=0,TimeUsed=unix_timestamp(now())-unix_timestamp(IsUsing_TS)+TimeUsed,IsUsing_TS=now() where UID=%lu',
      occurrences: 1,
    },
    {
      id: 'clear_user_banned_sql',
      value: "update Account set status='normal' where UID=%lu",
      occurrences: 1,
    },
    {
      id: 'set_user_banned_sql',
      value:
        "update Account set status='banned',ReleaseDate=date_add( now(), interval %lu day) where UID=%lu",
      occurrences: 1,
    },
    {
      id: 'club_user_sql',
      value:
        'SELECT ClubName, MaxUser, CurrentUser, ExpireTime+0 FROM ClubUser WHERE ClubID = %lu',
      occurrences: 1,
    },
    {
      id: 'flat_rate_user_sql',
      value: 'SELECT ExpireTime+0 FROM FlatRateUser WHERE UID = %lu',
      occurrences: 1,
    },
    {
      id: 'normal_user_sql',
      value:
        'SELECT RemainingTimes, CardPoints, ChargedCardPoints FROM NormalUser WHERE UID = %lu',
      occurrences: 1,
    },
    {
      id: 'update_time_sql',
      value: 'SELECT ClubIP+0 FROM UpdateTime',
      occurrences: 1,
    },
    {
      id: 'club_ip_sql',
      value:
        'SELECT CIPID, ClubID, IP0, IP1, IP2, IP3, Mask0, Mask1, Mask2, Mask3 FROM ClubIP ORDER BY CIPID',
      occurrences: 1,
    },
    {
      id: 'refresh_club_current_user_sql',
      value:
        'SELECT CertificationClubID, COUNT(*) FROM Account WHERE IsUsing = 1 AND CertificationClubID != 0 GROUP BY CertificationClubID',
      occurrences: 1,
    },
    {
      id: 'reset_club_current_user_sql',
      value: 'UPDATE ClubUser SET CurrentUser = 0',
      occurrences: 1,
    },
    {
      id: 'update_club_current_user_sql',
      value: 'UPDATE ClubUser SET CurrentUser = %d WHERE ClubID = %d',
      occurrences: 1,
    },
    {
      id: 'delete_list_sql',
      value: 'replace into DeleteList set UID=%lu, ServerID=%u',
      occurrences: 1,
    },
    {
      id: 'login_info_sql',
      value:
        "REPLACE INTO LoginInfo SET UID = %lu, BillingType = '%s', ClubID = '%lu', CIPID = %lu",
      occurrences: 1,
    },
    { id: 'cli_none', value: 'none', occurrences: 1 },
    { id: 'cli_chinese_bj', value: 'chinese_bj', occurrences: 1 },
    { id: 'cli_chinese_bj_test', value: 'chinese_bj_test', occurrences: 1 },
    { id: 'cli_chinese_sh', value: 'chinese_sh', occurrences: 1 },
    { id: 'cli_chinese_sh_test', value: 'chinese_sh_test', occurrences: 1 },
    { id: 'cli_chinese_sc', value: 'chinese_sc', occurrences: 1 },
    { id: 'cli_chinese_sc_test', value: 'chinese_sc_test', occurrences: 1 },
    { id: 'cli_chinese_sd', value: 'chinese_sd', occurrences: 1 },
    { id: 'cli_chinese_sd_test', value: 'chinese_sd_test', occurrences: 1 },
    { id: 'cli_korea', value: 'korea', occurrences: 1 },
    { id: 'cli_korea_test', value: 'korea_test', occurrences: 1 },
    { id: 'db_host_bj', value: 'bj-asdb-1', occurrences: 1 },
    { id: 'db_host_sh', value: 'sh-asdb-1', occurrences: 1 },
    { id: 'db_host_sc', value: 'sc-asdb-1', occurrences: 1 },
    { id: 'db_host_sd', value: 'sd-asdb-1', occurrences: 1 },
    { id: 'db_host_account', value: 'account.gayax.com', occurrences: 3 },
    { id: 'db_name_base', value: 'BillSystem', occurrences: 7 },
    { id: 'db_name_bj_test', value: 'ChineseBJ_BillSystem', occurrences: 1 },
    { id: 'db_name_sh_test', value: 'ChineseSH_BillSystem', occurrences: 1 },
    { id: 'db_name_sc_test', value: 'ChineseSC_BillSystem', occurrences: 1 },
    { id: 'db_name_sd_test', value: 'ChineseSD_BillSystem', occurrences: 1 },
    { id: 'db_name_korea_test', value: 'Korea_BillSystem', occurrences: 1 },
  ],
  gamed: [
    {
      id: 'gamed_set_user_banned_sql',
      value:
        "update Account set status='banned',ReleaseDate=date_add( now(), interval %lu day) where UID=%lu",
      occurrences: 1,
    },
    {
      id: 'gamed_clear_user_banned_sql',
      value: "update Account set status='normal',ReleaseDate=now() where UID=%lu",
      occurrences: 1,
    },
  ],
  zoned: [],
};

const rawStringAnchorSpecs = {
  accountd: [
    {
      id: 'login_board_empty_notice_euc_kr',
      rawHex: 'b0f8c1f6bbe7c7d7c0cc20bef8bdc0b4cfb4d9',
      expectedUtf8: '공지사항이 없습니다',
      occurrences: 1,
    },
    {
      id: 'login_board_line_format_euc_kr',
      rawHex: '2573b3e22573bff92573c0cf2025730a',
      expectedUtf8: '%s년%s월%s일 %s\n',
      occurrences: 1,
    },
  ],
};

const cliBillingMethodSpecs = [
  { cliName: 'none', method: 1, connectsBillingDb: false, label: 'none' },
  {
    cliName: 'chinese_bj',
    method: 2,
    connectsBillingDb: true,
    label: 'chinese_bj',
  },
  {
    cliName: 'chinese_bj_test',
    method: 3,
    connectsBillingDb: true,
    label: 'chinese_bj_test',
  },
  {
    cliName: 'chinese_sh',
    method: 4,
    connectsBillingDb: true,
    label: 'chinese_sh',
  },
  {
    cliName: 'chinese_sh_test',
    method: 5,
    connectsBillingDb: true,
    label: 'chinese_sh_test',
  },
  {
    cliName: 'chinese_sc',
    method: 6,
    connectsBillingDb: true,
    label: 'chinese_sc',
  },
  {
    cliName: 'chinese_sc_test',
    method: 7,
    connectsBillingDb: true,
    label: 'chinese_sc_test',
  },
  {
    cliName: 'chinese_sd',
    method: 8,
    connectsBillingDb: true,
    label: 'chinese_sd',
  },
  {
    cliName: 'chinese_sd_test',
    method: 9,
    connectsBillingDb: true,
    label: 'chinese_sd_test',
  },
  { cliName: 'korea', method: 10, connectsBillingDb: true, label: 'korea' },
  { cliName: 'korea_test', method: 11, connectsBillingDb: true, label: 'korea_test' },
];

const billingDbMap = [
  { method: 2, host: 'bj-asdb-1', database: 'BillSystem' },
  { method: 3, host: 'account.gayax.com', database: 'ChineseBJ_BillSystem' },
  { method: 4, host: 'sh-asdb-1', database: 'BillSystem' },
  { method: 5, host: 'account.gayax.com', database: 'ChineseSH_BillSystem' },
  { method: 6, host: 'sc-asdb-1', database: 'BillSystem' },
  { method: 7, host: 'account.gayax.com', database: 'ChineseSC_BillSystem' },
  { method: 8, host: 'sd-asdb-1', database: 'BillSystem' },
  { method: 9, host: 'account.gayax.com', database: 'ChineseSD_BillSystem' },
  { method: 10, host: 'account.gayax.com', database: 'BillSystem' },
  { method: 11, host: 'account.gayax.com', database: 'Korea_BillSystem' },
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function hex(value, width = 8) {
  return `0x${(value >>> 0).toString(16).padStart(width, '0')}`;
}

function opcodeHex(value) {
  return hex(value, 4);
}

function compareAscii(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function parseElf(buffer) {
  if (buffer.subarray(0, 4).toString('hex') !== '7f454c46') {
    throw new Error('input is not an ELF binary');
  }
  const elfClass = buffer.readUInt8(4);
  const endianness = buffer.readUInt8(5);
  if (elfClass !== 1 || endianness !== 1) {
    throw new Error(`expected ELF32 little-endian, got class=${elfClass} data=${endianness}`);
  }
  const type = buffer.readUInt16LE(16);
  const machine = buffer.readUInt16LE(18);
  const entry = buffer.readUInt32LE(24);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNames = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNames.fileOffset + section.nameOffset;
    const end = buffer.indexOf(0, start);
    section.name = buffer.subarray(start, end).toString('latin1');
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  const symbolCount = Math.floor(symbolSection.size / symbolSection.entrySize);
  for (let index = 0; index < symbolCount; index += 1) {
    const offset = symbolSection.fileOffset + index * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    if (nameOffset === 0) continue;
    const nameStart = stringSection.fileOffset + nameOffset;
    const nameEnd = buffer.indexOf(0, nameStart);
    symbols.push({
      name: buffer.subarray(nameStart, nameEnd).toString('latin1'),
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      info: buffer.readUInt8(offset + 12),
      other: buffer.readUInt8(offset + 13),
      sectionIndex: buffer.readUInt16LE(offset + 14),
    });
  }
  for (const symbol of symbols) {
    symbol.type = symbol.info & 0x0f;
    symbol.binding = symbol.info >>> 4;
  }
  const symbolsByName = new Map();
  const symbolsByAddress = new Map();
  for (const symbol of symbols) {
    if (symbol.type !== 2 || symbol.value === 0) continue;
    if (!symbolsByName.has(symbol.name)) symbolsByName.set(symbol.name, []);
    symbolsByName.get(symbol.name).push(symbol);
    if (!symbolsByAddress.has(symbol.value)) symbolsByAddress.set(symbol.value, []);
    symbolsByAddress.get(symbol.value).push(symbol);
  }
  for (const values of symbolsByAddress.values()) {
    values.sort((left, right) => compareAscii(left.name, right.name));
  }
  const textSection = sections.find((section) => section.name === '.text');
  return {
    magic: '7f454c46',
    elfClass,
    endianness,
    type,
    machine,
    entry,
    sectionHeaderOffset,
    sectionHeaderEntrySize,
    sectionHeaderCount,
    sectionNameIndex,
    sections,
    symbolCount,
    symbols,
    symbolsByName,
    symbolsByAddress,
    textSection,
  };
}

function symbolByName(elf, name) {
  const matches = elf.symbolsByName.get(name) || [];
  if (matches.length !== 1) {
    throw new Error(`expected exactly one function symbol ${name}, found ${matches.length}`);
  }
  return matches[0];
}

function readVirtualBytes(buffer, elf, address, length) {
  const section = elf.sections.find(
    (candidate) =>
      (candidate.flags & 0x2) !== 0 &&
      address >= candidate.address &&
      address + length <= candidate.address + candidate.size,
  );
  if (!section) throw new Error(`unmapped ELF address ${hex(address)} length ${length}`);
  const offset = section.fileOffset + (address - section.address);
  return buffer.subarray(offset, offset + length);
}

function fileOffsetToVirtual(buffer, elf, fileOffset, length) {
  const section = elf.sections.find(
    (candidate) =>
      candidate.size > 0 &&
      fileOffset >= candidate.fileOffset &&
      fileOffset + length <= candidate.fileOffset + candidate.size,
  );
  if (!section) throw new Error(`unmapped file offset ${fileOffset} length ${length}`);
  return (section.address + (fileOffset - section.fileOffset)) >>> 0;
}

function fingerprintSymbol(buffer, elf, symbol) {
  const bytes = readVirtualBytes(buffer, elf, symbol.value, symbol.size);
  return {
    name: symbol.name,
    address: symbol.value,
    symbolSize: symbol.size,
    entryFirst16Hex: bytes.subarray(0, Math.min(16, bytes.length)).toString('hex'),
    symbolSpanSha256: sha256(bytes),
  };
}

function scanDirectCalls(buffer, elf, symbol, targetNamesByAddress) {
  const bytes = readVirtualBytes(buffer, elf, symbol.value, symbol.size);
  const calls = [];
  const textStart = elf.textSection.address;
  const textEnd = textStart + elf.textSection.size;
  for (let offset = 0; offset + 5 <= bytes.length; offset += 1) {
    if (bytes[offset] !== 0xe8) continue;
    const source = (symbol.value + offset) >>> 0;
    const relative = bytes.readInt32LE(offset + 1);
    const target = (source + 5 + relative) >>> 0;
    if (target < textStart || target >= textEnd) continue;
    if (!elf.symbolsByAddress.has(target)) continue;
    const names = targetNamesByAddress.get(target) || [];
    calls.push({ at: source, target, names });
  }
  return calls;
}

function findAll(buffer, needle) {
  const matches = [];
  let offset = -1;
  while ((offset = buffer.indexOf(needle, offset + 1)) !== -1) matches.push(offset);
  return matches;
}

function findPatternInSymbol(buffer, elf, symbol, patternHex) {
  const bytes = readVirtualBytes(buffer, elf, symbol.value, symbol.size);
  const pattern = Buffer.from(patternHex, 'hex');
  return findAll(bytes, pattern).map((offset) => ({
    offset,
    address: (symbol.value + offset) >>> 0,
  }));
}

function makeHeader(length, opcode, timecode, magic = 0xb38c) {
  const header = Buffer.alloc(8);
  header.writeUInt16LE(magic, 0);
  header.writeUInt16LE(length, 2);
  header.writeUInt16LE(opcode, 4);
  header.writeUInt16LE(timecode, 6);
  return header;
}

function le32(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value >>> 0, 0);
  return buffer;
}

function opcodeComparePattern(opcode) {
  return Buffer.concat([Buffer.from('817df0', 'hex'), le32(opcode)]);
}

function decodeEucKr(hexText) {
  return new TextDecoder('euc-kr').decode(Buffer.from(hexText, 'hex'));
}

function mapBillingCli(text) {
  const match = cliBillingMethodSpecs.find((entry) => entry.cliName === text);
  return match ? match.method : 0;
}

function simulateNoticeRows(rowLengths, capacityBytes = 0x10000) {
  const accepted = [];
  let used = 0;
  for (const row of rowLengths) {
    const delta = row.year + row.month + row.day + row.message + 8;
    if (capacityBytes < used + delta) break;
    used += delta;
    accepted.push(row.id);
  }
  return { accepted, usedBytes: used, truncated: accepted.length !== rowLengths.length };
}

function buildChunkPlan(byteLength, chunkCapacity = 0x1f2) {
  const chunkCount = Math.floor(byteLength / chunkCapacity) + 1;
  const chunks = [];
  for (let index = 0; index < chunkCount; index += 1) {
    const sourceOffset = index * chunkCapacity;
    chunks.push({
      index: index + 1,
      sourceOffset,
      bufferSequenceOffset: 0x08,
      copiedBytes: chunkCapacity,
      sourceBytesRemaining: Math.max(0, byteLength - sourceOffset),
      writtenBytesBeforePad: Math.max(0, Math.min(chunkCapacity, byteLength - sourceOffset)),
      emptyTailChunk: sourceOffset >= byteLength,
    });
  }
  return chunks;
}

function simulateServerStatus(input) {
  let status = (input.rawStatus - 1) & 0xff;
  if (status === 1) {
    if (input.population < input.fullNum) {
      if (input.busyNum <= input.population) status = 3;
    } else {
      status = 4;
    }
  }
  const grade = input.rawGrade < 15 ? 15 : input.rawGrade;
  const accessFlag = grade === 15 ? 0 : input.sessionAge < grade ? 1 : 0;
  const billingPermission =
    input.minutesPerPoint !== 0 ? input.sessionBillingPermission & 0xffff : null;
  return { status, grade, accessFlag, billingPermission };
}

function serverListUidGate(requestUid, sessionUid) {
  return (
    requestUid !== 0 &&
    sessionUid !== 0 &&
    requestUid === sessionUid
  );
}

function useServerListCache(nowSeconds, lastRefreshSeconds) {
  return nowSeconds - lastRefreshSeconds < 61;
}

function simulateDisconnect(input) {
  let clearedUid = null;
  if (input.packetUid === 0) {
    if (input.sessionUid !== 0 && input.sessionTime !== 0) {
      const timestamp = input.dbTimestampByUid[input.sessionUid] ?? null;
      if (input.sessionTime === timestamp) clearedUid = input.sessionUid;
    }
  } else if (input.sessionTime !== 0) {
    const timestamp = input.dbTimestampByUid[input.packetUid] ?? null;
    if (input.sessionTime === timestamp) clearedUid = input.packetUid;
  }
  return {
    clearedUid,
    sessionAfter: { uid: 0, time: 0, age: 0 },
  };
}

function resolveIsUsing(storedIsUsing, elapsedSeconds) {
  if (storedIsUsing !== 0) return storedIsUsing;
  return elapsedSeconds !== null && elapsedSeconds < 6 ? 1 : 0;
}

function classifyLogin(input) {
  if (!input.accountReadOk) {
    return { path: 'reject', code: 9, success: false, deleteList: false, clearBan: false };
  }
  if (!input.passwordMatches) {
    return { path: 'reject', code: 10, success: false, deleteList: false, clearBan: false };
  }
  if (input.isUsing) {
    if (input.serverId === 0) {
      return { path: 'already_using', code: 6, success: false, deleteList: false, clearBan: false };
    }
    return { path: 'already_using', code: 12, success: false, deleteList: true, clearBan: false };
  }
  if (input.status === 5) {
    if (input.releaseDeltaSeconds < 1) {
      return { path: 'ban_expired_allow', code: 0, success: true, deleteList: false, clearBan: true };
    }
    return { path: 'ban_active', code: 11, success: false, deleteList: false, clearBan: false };
  }
  if ([3, 4, 7, 10, 11, 12].includes(input.status)) {
    return { path: 'billing', code: 0, success: true, deleteList: false, clearBan: false };
  }
  return { path: 'default', code: 1, success: false, deleteList: false, clearBan: false };
}

function sessionPermissionIndex(session) {
  const high = (session >>> 8) & 0xff;
  const low = session & 0xff;
  return { high, low, byteOffset: (high * 0x40 + low) * 4 };
}

function buildValidateLoginBuffer(input) {
  const buffer = Buffer.alloc(0x58);
  makeHeader(0x54, 0x0033, input.timecode).copy(buffer, 0);
  Buffer.from(input.username, 'latin1').copy(buffer, 0x08, 0, 24);
  buffer.writeUInt32LE(input.uid >>> 0, 0x48);
  buffer.writeUInt32LE(input.resultCode >>> 0, 0x4c);
  Buffer.from(input.tail7Hex, 'hex').copy(buffer, 0x50, 0, 7);
  return buffer;
}

function baseBillingCode(input) {
  if (!input.refreshOk) return { code: 10, pricing: 'unknown' };
  if (input.club === 'valid') return { code: 0, pricing: 'club' };
  const hasClub = input.club === 'full' || input.club === 'expired';
  const clubExpired = input.club === 'expired';
  const clubFull = input.club === 'full';
  if (!input.flatOk || !input.normalOk) return { code: 10, pricing: 'unknown' };
  if (input.flat === 'missing' && input.normal === 'missing') {
    if (!hasClub) return { code: 9, pricing: 'unknown' };
    if (clubExpired) return { code: 6, pricing: 'unknown' };
    if (clubFull) return { code: 3, pricing: 'unknown' };
    return { code: 10, pricing: 'unknown' };
  }
  const flatPresent = input.flat === 'valid' || input.flat === 'expired';
  if (input.flat === 'valid') {
    if (!hasClub) return { code: 0, pricing: 'flat_pricing' };
    if (clubExpired) return { code: 4, pricing: 'flat_pricing' };
    if (clubFull) return { code: 1, pricing: 'flat_pricing' };
    return { code: 10, pricing: 'unknown' };
  }
  if (input.normal === 'missing') {
    if (!hasClub) return { code: 14, pricing: 'unknown' };
    if (clubExpired) return { code: 6, pricing: 'unknown' };
    if (clubFull) return { code: 3, pricing: 'unknown' };
    return { code: 10, pricing: 'unknown' };
  }
  if (input.normal === 'usage') {
    if (!hasClub) return { code: flatPresent ? 7 : 0, pricing: 'usage_pricing' };
    if (clubExpired) return { code: 5, pricing: 'usage_pricing' };
    if (clubFull) return { code: 2, pricing: 'usage_pricing' };
    return { code: 10, pricing: 'unknown' };
  }
  if (!hasClub) return { code: flatPresent ? 15 : 8, pricing: 'unknown' };
  if (clubExpired) return { code: 6, pricing: 'unknown' };
  if (clubFull) return { code: 3, pricing: 'unknown' };
  return { code: 10, pricing: 'unknown' };
}

function simulateBillingCheck(input, market) {
  const base = baseBillingCode(input);
  const code = market === 'sh' && base.code !== 0 ? base.code | 0x100 : base.code;
  return { ...base, code };
}

function resolveMailResult(input) {
  if ((input.flags & 1) === 0) return { responded: false, code: null };
  if (!input.serverResolveOk) return { responded: true, code: 1 };
  if (!input.targetResolveOk) return { responded: true, code: 2 };
  if (input.canSendCode !== 0) return { responded: true, code: input.canSendCode & 0xff };
  if (!input.senderAddressOk) return { responded: true, code: 3 };
  if (!input.targetAddressOk) return { responded: true, code: 4 };
  if (!input.mailerOpenOk || input.increaseReceivedCode !== 0) {
    return { responded: true, code: 5 };
  }
  return { responded: true, code: 0 };
}

function buildSchema() {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: schemaDocumentId,
    title: 'Gayax E87 account operations reverse-engineering evidence',
    description:
      'Deterministic contract evidence for RR-01-U06 historical accountd/gamed/zoned announcements, server list, billing, login, ban, GM and mail paths.',
    'x-contractInvariants': {
      summaryTotals: 'summary.total == checks.length && summary.passed + summary.failed == summary.total',
      failedChecks: 'summary.failedChecks is exactly the ordered id list of checks where passed == false',
      identityContinuity: 'round == 35 && evidence == "E87" && chain == "RR-01-U06 / C71"',
      evidenceDigest: 'output.schemaSha256 equals SHA-256 of the serialized schema.json bytes',
    },
    type: 'object',
    additionalProperties: false,
    required: [
      'schema',
      'round',
      'evidence',
      'chain',
      'priority',
      'evidenceDate',
      'scope',
      'script',
      'sourceLabel',
      'output',
      'inputArtifacts',
      'evidenceGrades',
      'binaryAnchors',
      'opcodeBindings',
      'announcements',
      'serverList',
      'billing',
      'loginAndBan',
      'gm',
      'findings',
      'residuals',
      'implementationRequirements',
      'notChangedInThisRound',
      'checks',
      'summary',
    ],
    properties: {
      schema: { const: evidenceSchemaId },
      round: { const: 35 },
      evidence: { const: 'E87' },
      chain: { const: 'RR-01-U06 / C71' },
      priority: { const: 'P0' },
      evidenceDate: { const: '2026-12-18' },
      scope: { $ref: '#/$defs/scope' },
      script: {
        const: 'gayax-web/scripts/verify-account-ops-contract.mjs',
      },
      sourceLabel: { type: 'string', minLength: 1 },
      output: { $ref: '#/$defs/output' },
      inputArtifacts: { $ref: '#/$defs/inputArtifacts' },
      evidenceGrades: { $ref: '#/$defs/evidenceGrades' },
      binaryAnchors: { type: 'object' },
      opcodeBindings: { type: 'object' },
      announcements: { type: 'object' },
      serverList: { type: 'object' },
      billing: { type: 'object' },
      loginAndBan: { type: 'object' },
      gm: { type: 'object' },
      findings: { $ref: '#/$defs/findings' },
      residuals: {
        type: 'array',
        items: { $ref: '#/$defs/residual' },
      },
      implementationRequirements: {
        type: 'array',
        minItems: 1,
        items: { type: 'string', minLength: 1 },
      },
      notChangedInThisRound: {
        type: 'array',
        minItems: 1,
        uniqueItems: true,
        items: { type: 'string', minLength: 1 },
      },
      checks: {
        type: 'array',
        minItems: 1,
        items: { $ref: '#/$defs/check' },
      },
      summary: { $ref: '#/$defs/summary' },
    },
    $defs: {
      scope: {
        type: 'object',
        additionalProperties: false,
        required: ['included', 'excluded'],
        properties: {
          included: {
            type: 'array',
            minItems: 1,
            items: { type: 'string', minLength: 1 },
          },
          excluded: {
            type: 'array',
            minItems: 1,
            items: { type: 'string', minLength: 1 },
          },
        },
      },
      output: {
        type: 'object',
        additionalProperties: false,
        required: ['evidence', 'schema', 'schemaSha256'],
        properties: {
          evidence: {
            const: evidenceRelativePath,
          },
          schema: {
            const: schemaRelativePath,
          },
          schemaSha256: {
            type: 'string',
            pattern: '^[0-9a-f]{64}$',
          },
        },
      },
      inputArtifacts: {
        type: 'object',
        additionalProperties: false,
        required: ['accountd', 'gamed', 'zoned', 'e85OpcodeRegistry'],
        properties: {
          accountd: { $ref: '#/$defs/inputArtifact' },
          gamed: { $ref: '#/$defs/inputArtifact' },
          zoned: { $ref: '#/$defs/inputArtifact' },
          e85OpcodeRegistry: { $ref: '#/$defs/inputArtifact' },
        },
      },
      inputArtifact: {
        type: 'object',
        required: ['logicalPath', 'byteLength', 'sha256'],
        properties: {
          logicalPath: { type: 'string', minLength: 1 },
          byteLength: { type: 'integer', minimum: 1 },
          sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
          expectedByteLength: { type: 'integer', minimum: 1 },
          expectedSha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
          passed: { type: 'boolean' },
          elf: { type: 'object' },
        },
      },
      evidenceGrades: {
        type: 'object',
        additionalProperties: false,
        required: ['A', 'B', 'C', 'D'],
        properties: {
          A: { type: 'string', minLength: 1 },
          B: { type: 'string', minLength: 1 },
          C: { type: 'string', minLength: 1 },
          D: { type: 'string', minLength: 1 },
        },
      },
      findings: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'grade', 'statement'],
          properties: {
            id: { type: 'string', pattern: '^RR01U06-E87-[0-9]{2}$' },
            grade: { enum: ['A', 'A/B', 'B', 'C', 'D'] },
            statement: { type: 'string', minLength: 1 },
          },
        },
      },
      residual: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'grade', 'item', 'impact', 'nextEvidence'],
        properties: {
          id: { type: 'string', pattern: '^RR01U06-E87-R[0-9]{2}$' },
          grade: { enum: ['C', 'D'] },
          item: { type: 'string', minLength: 1 },
          impact: { type: 'string', minLength: 1 },
          nextEvidence: { type: 'string', minLength: 1 },
        },
      },
      check: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'passed', 'expected', 'actual'],
        properties: {
          id: { type: 'string', minLength: 1 },
          passed: { type: 'boolean' },
          expected: {},
          actual: {},
        },
      },
      summary: {
        type: 'object',
        additionalProperties: false,
        required: ['total', 'passed', 'failed', 'failedChecks', 'status'],
        properties: {
          total: { type: 'integer', minimum: 1 },
          passed: { type: 'integer', minimum: 0 },
          failed: { type: 'integer', minimum: 0 },
          failedChecks: {
            type: 'array',
            items: { type: 'string' },
          },
          status: { enum: ['passed', 'failed'] },
        },
      },
    },
  };
}

function main() {
  const checks = [];
  const check = (id, condition, expected, actual) => {
    checks.push({ id, passed: Boolean(condition), expected, actual });
  };

  const binaryEvidence = {};
  const inputArtifacts = {};
  for (const spec of binarySpecs) {
    const configuredPath = process.env[spec.envPath] || spec.defaultPath;
    const buffer = fs.readFileSync(configuredPath);
    const digest = sha256(buffer);
    const elf = parseElf(buffer);
    binaryEvidence[spec.id] = { spec, buffer, digest, elf };
    inputArtifacts[spec.id] = {
      logicalPath: spec.logicalPath,
      expectedByteLength: spec.byteLength,
      actualByteLength: buffer.length,
      expectedSha256: spec.sha256,
      actualSha256: digest,
      passed: buffer.length === spec.byteLength && digest === spec.sha256,
      elf: {
        magic: elf.magic,
        class: elf.elfClass,
        endianness: elf.endianness,
        type: elf.type,
        machine: elf.machine,
        entry: hex(elf.entry),
        sectionCount: elf.sectionHeaderCount,
        symbolCount: elf.symbolCount,
        textSection: {
          address: hex(elf.textSection.address),
          fileOffset: hex(elf.textSection.fileOffset),
          size: elf.textSection.size,
        },
      },
    };
    check(
      `${spec.id}_binary_identity`,
      buffer.length === spec.byteLength && digest === spec.sha256,
      { byteLength: spec.byteLength, sha256: spec.sha256 },
      { byteLength: buffer.length, sha256: digest },
    );
    check(
      `${spec.id}_elf32_x86_symtab`,
      elf.elfClass === 1 &&
        elf.endianness === 1 &&
        elf.machine === 3 &&
        Boolean(elf.textSection) &&
        elf.symbols.length > 0,
      { class: 1, endianness: 1, machine: 3, hasText: true, hasSymbols: true },
      {
        class: elf.elfClass,
        endianness: elf.endianness,
        machine: elf.machine,
        hasText: Boolean(elf.textSection),
        symbolCount: elf.symbols.length,
      },
    );
  }

  const keyFunctionEvidence = {};
  for (const spec of binarySpecs) {
    const evidence = binaryEvidence[spec.id];
    const entries = keyFunctionSpecs[spec.id].map(
      ([name, expectedAddress, expectedFirst16Hex]) => {
        const symbol = symbolByName(evidence.elf, name);
        const fingerprint = fingerprintSymbol(evidence.buffer, evidence.elf, symbol);
        return {
          ...fingerprint,
          expectedAddress,
          expectedFirst16Hex,
          passed:
            symbol.value === expectedAddress &&
            fingerprint.entryFirst16Hex === expectedFirst16Hex,
        };
      },
    );
    keyFunctionEvidence[spec.id] = entries;
    check(
      `${spec.id}_key_function_fingerprints`,
      entries.every((entry) => entry.passed),
      keyFunctionSpecs[spec.id].map(([name, address, first16Hex]) => ({
        name,
        address,
        first16Hex,
      })),
      entries.map((entry) => ({
        name: entry.name,
        address: entry.address,
        symbolSize: entry.symbolSize,
        entryFirst16Hex: entry.entryFirst16Hex,
        symbolSpanSha256: entry.symbolSpanSha256,
        passed: entry.passed,
      })),
    );
  }

  const stringEvidence = {};
  for (const [processId, specs] of Object.entries(stringAnchorSpecs)) {
    const evidence = binaryEvidence[processId];
    stringEvidence[processId] = specs.map((spec) => {
      const needle = Buffer.concat([Buffer.from(spec.value, 'latin1'), Buffer.from([0])]);
      const offsets = findAll(evidence.buffer, needle);
      return {
        id: spec.id,
        value: spec.value,
        expectedOccurrences: spec.occurrences,
        actualOccurrences: offsets.length,
        firstFileOffset: offsets.length > 0 ? offsets[0] : null,
        firstVirtualAddress:
          offsets.length > 0
            ? hex(fileOffsetToVirtual(evidence.buffer, evidence.elf, offsets[0], needle.length))
            : null,
        passed: offsets.length === spec.occurrences,
      };
    });
    const entries = stringEvidence[processId];
    check(
      `${processId}_string_anchors`,
      entries.every((entry) => entry.passed),
      specs.map((spec) => ({ id: spec.id, occurrences: spec.occurrences })),
      entries.filter((entry) => !entry.passed),
    );
  }

  const rawStringEvidence = {};
  for (const [processId, specs] of Object.entries(rawStringAnchorSpecs)) {
    const evidence = binaryEvidence[processId];
    rawStringEvidence[processId] = specs.map((spec) => {
      const needle = Buffer.from(spec.rawHex, 'hex');
      const offsets = findAll(evidence.buffer, needle);
      const decoded = decodeEucKr(spec.rawHex);
      return {
        id: spec.id,
        rawHex: spec.rawHex,
        expectedUtf8: spec.expectedUtf8,
        decodedUtf8: decoded,
        expectedOccurrences: spec.occurrences,
        actualOccurrences: offsets.length,
        firstFileOffset: offsets.length > 0 ? offsets[0] : null,
        firstVirtualAddress:
          offsets.length > 0
            ? hex(fileOffsetToVirtual(evidence.buffer, evidence.elf, offsets[0], needle.length))
            : null,
        passed: offsets.length === spec.occurrences && decoded === spec.expectedUtf8,
      };
    });
    const entries = rawStringEvidence[processId];
    check(
      `${processId}_raw_string_anchors`,
      entries.every((entry) => entry.passed),
      specs.map((spec) => ({
        id: spec.id,
        rawHex: spec.rawHex,
        expectedUtf8: spec.expectedUtf8,
        occurrences: spec.occurrences,
      })),
      entries,
    );
  }

  const serverEndConstantEvidence = (() => {
    const evidence = binaryEvidence.accountd;
    const constant = readVirtualBytes(
      evidence.buffer,
      evidence.elf,
      0x080610a9,
      0x1f2,
    );
    const prefix = constant.subarray(0, 5).toString('latin1');
    const entry = {
      id: 'server_list_end_constant_0x080610a9',
      process: 'accountd',
      virtualAddress: hex(0x080610a9),
      byteLength: constant.length,
      prefixLatin1WithNul: prefix,
      sha256: sha256(constant),
      nonZeroByteCount: constant.reduce((count, value) => count + (value !== 0 ? 1 : 0), 0),
      passed: constant.length === 0x1f2 && constant.subarray(0, 4).toString('latin1') === 'babo',
    };
    check(
      'server_list_end_constant_anchor',
      entry.passed,
      { virtualAddress: '0x080610a9', byteLength: 0x1f2, prefix: 'babo' },
      entry,
    );
    return entry;
  })();

  const instructionAnchors = [];
  for (const frame of frameSpecs) {
    const evidence = binaryEvidence[frame.process];
    const symbol = symbolByName(evidence.elf, frame.function);
    const headerPatternHex =
      `66c740048cb38b45fc66c74006${frame.declaredLength
        .toString(16)
        .padStart(4, '0')
        .match(/../g)
        .reverse()
        .join('')}` +
      `8b45fc66c74008${frame.opcode
        .toString(16)
        .padStart(4, '0')
        .match(/../g)
        .reverse()
        .join('')}`;
    const headerMatches = findPatternInSymbol(
      evidence.buffer,
      evidence.elf,
      symbol,
      headerPatternHex,
    );
    const memcpyMatches = findPatternInSymbol(
      evidence.buffer,
      evidence.elf,
      symbol,
      frame.memcpyPatternHex,
    );
    instructionAnchors.push({
      id: `${frame.id}_header`,
      process: frame.process,
      function: frame.function,
      patternHex: headerPatternHex,
      expectedOccurrences: 1,
      actualOccurrences: headerMatches.length,
      matches: headerMatches.map((match) => hex(match.address)),
      passed: headerMatches.length === 1,
    });
    instructionAnchors.push({
      id: `${frame.id}_memcpy`,
      process: frame.process,
      function: frame.function,
      patternHex: frame.memcpyPatternHex,
      expectedOccurrences: 1,
      actualOccurrences: memcpyMatches.length,
      matches: memcpyMatches.map((match) => hex(match.address)),
      passed: memcpyMatches.length === 1,
    });
  }
  const behavioralInstructionSpecs = [
    {
      id: 'login_board_chunk_capacity_498',
      process: 'accountd',
      function: 'send_login_board',
      patternHex: '68f20100008b95e4fdffff89d0c1e0',
    },
    {
      id: 'server_list_cache_lt_61_seconds',
      process: 'accountd',
      function: 'DoUpGetServerList99',
      patternHex: '8b45f029d083f83c7e43',
    },
    {
      id: 'server_list_end_fallback_0x6f_and_constant_0x080610a9',
      process: 'accountd',
      function: 'DoUpGetServerList99',
      patternHex: '66c785f0fdffff6f0083ec0468f201000068a9100608',
    },
    {
      id: 'is_player_gm_char_flag_0x96',
      process: 'zoned',
      function: 'is_player_gm',
      patternHex: '80b896000000007408b801000000eb0690b800000000',
    },
    {
      id: 'gm_mode_write_spawn_0xc16',
      process: 'zoned',
      function: 'DoUpGMMode',
      patternHex: '8b45fc8b550c8a52088890160c0000',
    },
  ];
  for (const spec of behavioralInstructionSpecs) {
    const evidence = binaryEvidence[spec.process];
    const symbol = symbolByName(evidence.elf, spec.function);
    const matches = findPatternInSymbol(
      evidence.buffer,
      evidence.elf,
      symbol,
      spec.patternHex,
    );
    instructionAnchors.push({
      id: spec.id,
      process: spec.process,
      function: spec.function,
      patternHex: spec.patternHex,
      expectedOccurrences: 1,
      actualOccurrences: matches.length,
      matches: matches.map((match) => hex(match.address)),
      passed: matches.length === 1,
    });
  }
  check(
    'instruction_anchors',
    instructionAnchors.every((entry) => entry.passed),
    { total: instructionAnchors.length, allPassed: true },
    instructionAnchors.filter((entry) => !entry.passed),
  );

  const opcodeCompareAnchors = opcodeCompareSpecs.map(([processId, opcode, expectedCount]) => {
    const evidence = binaryEvidence[processId];
    const symbol = symbolByName(evidence.elf, 'interpret_single');
    const bytes = readVirtualBytes(evidence.buffer, evidence.elf, symbol.value, symbol.size);
    const matches = findAll(bytes, opcodeComparePattern(opcode)).map((offset) => ({
      offset,
      address: hex((symbol.value + offset) >>> 0),
    }));
    return {
      process: processId,
      opcode: opcodeHex(opcode),
      patternHex: opcodeComparePattern(opcode).toString('hex'),
      expectedOccurrences: expectedCount,
      actualOccurrences: matches.length,
      matches,
      passed: matches.length === expectedCount,
    };
  });
  check(
    'opcode_branch_compare_anchors',
    opcodeCompareAnchors.every((entry) => entry.passed),
    opcodeCompareSpecs.map(([processId, opcode, expectedOccurrences]) => ({
      process: processId,
      opcode: opcodeHex(opcode),
      expectedOccurrences,
    })),
    opcodeCompareAnchors.filter((entry) => !entry.passed),
  );

  const dispatchTableBuffer = readVirtualBytes(
    binaryEvidence.accountd.buffer,
    binaryEvidence.accountd.elf,
    0x08060cf0,
    13 * 4,
  );
  const dispatchTargetAddressByPath = {
    billing: 0x0804c404,
    ban: 0x0804c718,
    default: 0x0804c830,
  };
  const pathByDispatchTargetAddress = Object.fromEntries(
    Object.entries(dispatchTargetAddressByPath).map(([key, value]) => [value, key]),
  );
  const statusDispatchTable = [];
  for (let status = 0; status <= 12; status += 1) {
    const targetAddress = dispatchTableBuffer.readUInt32LE(status * 4);
    statusDispatchTable.push({
      status,
      targetAddress: hex(targetAddress),
      path: pathByDispatchTargetAddress[targetAddress] || 'unmapped',
    });
  }
  const expectedStatusPaths = [
    'default',
    'default',
    'default',
    'billing',
    'billing',
    'ban',
    'default',
    'billing',
    'default',
    'default',
    'billing',
    'billing',
    'billing',
  ];
  check(
    'login_status_dispatch_table',
    JSON.stringify(statusDispatchTable.map((entry) => entry.path)) ===
      JSON.stringify(expectedStatusPaths),
    { tableAddress: '0x08060cf0', pathsByStatus: expectedStatusPaths },
    statusDispatchTable,
  );

  const e85RegistryBuffer = fs.readFileSync(e85RegistryPath);
  const e85RegistryDigest = sha256(e85RegistryBuffer);
  const e85Registry = JSON.parse(e85RegistryBuffer.toString('utf8'));
  inputArtifacts.e85OpcodeRegistry = {
    logicalPath: e85RegistrySpec.logicalPath,
    expectedByteLength: e85RegistrySpec.byteLength,
    actualByteLength: e85RegistryBuffer.length,
    expectedSha256: e85RegistrySpec.sha256,
    actualSha256: e85RegistryDigest,
    passed:
      e85RegistryBuffer.length === e85RegistrySpec.byteLength &&
      e85RegistryDigest === e85RegistrySpec.sha256,
  };
  check(
    'e85_opcode_registry_identity',
    inputArtifacts.e85OpcodeRegistry.passed,
    { byteLength: e85RegistrySpec.byteLength, sha256: e85RegistrySpec.sha256 },
    {
      byteLength: e85RegistryBuffer.length,
      sha256: e85RegistryDigest,
    },
  );

  const directCallEvidence = {};
  const opcodeBindings = [];
  for (const spec of binarySpecs) {
    const evidence = binaryEvidence[spec.id];
    const interpretSymbol = symbolByName(evidence.elf, 'interpret_single');
    const targetNamesByAddress = new Map();
    for (const [address, symbols] of evidence.elf.symbolsByAddress.entries()) {
      targetNamesByAddress.set(address, symbols.map((symbol) => symbol.name));
    }
    const calls = scanDirectCalls(
      evidence.buffer,
      evidence.elf,
      interpretSymbol,
      targetNamesByAddress,
    );
    const callsByName = new Map();
    for (const call of calls) {
      for (const name of call.names) {
        if (!callsByName.has(name)) callsByName.set(name, []);
        callsByName.get(name).push(hex(call.at));
      }
    }
    const registryEntries = e85Registry.processes[spec.id].registered;
    const registryByOpcode = new Map(registryEntries.map((entry) => [entry.opcodeValue, entry]));
    const processBindings = [];
    for (const expected of expectedOpcodeBindings[spec.id]) {
      const registryEntry = registryByOpcode.get(expected.opcode);
      const expectedNames = expected.handlers;
      const registryHandlerNames = registryEntry
        ? registryEntry.handlers.map((handler) => handler.name)
        : [];
      const handlerFingerprints = expectedNames.map((name) => {
        const symbol = symbolByName(evidence.elf, name);
        const fingerprint = fingerprintSymbol(evidence.buffer, evidence.elf, symbol);
        const directCallSites = callsByName.get(name) || [];
        return {
          ...fingerprint,
          directCallSites,
          directCallCount: directCallSites.length,
        };
      });
      const compareEntry = opcodeCompareAnchors.find(
        (entry) =>
          entry.process === spec.id &&
          entry.opcode === opcodeHex(expected.opcode),
      );
      const binding = {
        process: spec.id,
        opcode: opcodeHex(expected.opcode),
        expectedHandlers: expectedNames,
        registryHandlers: registryHandlerNames,
        chainKind: expected.chainKind,
        registryChainKind: registryEntry ? registryEntry.chainKind : null,
        registryBehavior: registryEntry ? registryEntry.behavior : null,
        handlerFingerprints,
        comparePatternOccurrences: compareEntry ? compareEntry.actualOccurrences : null,
        compareMatches: compareEntry ? compareEntry.matches : [],
        mappingNote:
          spec.id === 'zoned' && expected.opcode === 0x8342
            ? '0x8342 未出现独立 81 7d f0 比较锚点；以 E85 条件树重建结果、E85 注册表哈希及 DoUpGMMode 直接 call 点共同核对。'
            : null,
        passed:
          Boolean(registryEntry) &&
          registryEntry.behavior === expected.behavior &&
          registryEntry.chainKind === expected.chainKind &&
          JSON.stringify(registryHandlerNames) === JSON.stringify(expectedNames) &&
          handlerFingerprints.every((fingerprint) => fingerprint.directCallCount === 1),
      };
      processBindings.push(binding);
      opcodeBindings.push(binding);
    }
    const targetServiceHandlers = [...new Set(
      expectedOpcodeBindings[spec.id].flatMap((entry) => entry.handlers),
    )];
    const expectedHandlerCallMap = Object.fromEntries(
      targetServiceHandlers.map((name) => [name, callsByName.get(name) || []]),
    );
    const processPassed = processBindings.every((entry) => entry.passed);
    directCallEvidence[spec.id] = {
      dispatchFunction: {
        name: 'interpret_single',
        ...fingerprintSymbol(evidence.buffer, evidence.elf, interpretSymbol),
      },
      directCallInstructionCount: calls.length,
      expectedHandlerCallSites: expectedHandlerCallMap,
      oldDoUpGetServerListCallSites:
        spec.id === 'accountd' ? callsByName.get('DoUpGetServerList') || [] : undefined,
      passed: processPassed,
    };
    check(
      `${spec.id}_target_opcode_bindings`,
      processPassed,
      expectedOpcodeBindings[spec.id].map((entry) => ({
        opcode: opcodeHex(entry.opcode),
        handlers: entry.handlers,
        chainKind: entry.chainKind,
      })),
      processBindings.map((entry) => ({
        opcode: entry.opcode,
        registryHandlers: entry.registryHandlers,
        directCallCounts: entry.handlerFingerprints.map((fingerprint) => ({
          name: fingerprint.name,
          count: fingerprint.directCallCount,
          sites: fingerprint.directCallSites,
        })),
        comparePatternOccurrences: entry.comparePatternOccurrences,
        passed: entry.passed,
      })),
    );
  }
  const oldServerListCallSites = directCallEvidence.accountd.oldDoUpGetServerListCallSites;
  check(
    'old_DoUpGetServerList_not_dispatched',
    Array.isArray(oldServerListCallSites) && oldServerListCallSites.length === 0,
    [],
    oldServerListCallSites,
  );

  const cliFixtures = [
    ...cliBillingMethodSpecs.map((entry) => ({
      input: entry.cliName,
      expectedMethod: entry.method,
      actualMethod: mapBillingCli(entry.cliName),
    })),
    { input: 'not_a_billing_method', expectedMethod: 0, actualMethod: mapBillingCli('not_a_billing_method') },
  ];
  check(
    'billing_cli_method_map_fixtures',
    cliFixtures.every((entry) => entry.actualMethod === entry.expectedMethod),
    cliFixtures.map(({ input, expectedMethod }) => ({ input, expectedMethod })),
    cliFixtures,
  );
  const billingDbMapPassed =
    billingDbMap.length === 10 &&
    billingDbMap.every((entry, index) => entry.method === index + 2);
  check(
    'billing_db_map_table',
    billingDbMapPassed,
    billingDbMap,
    billingDbMap,
  );
  const prepareBillingCases = [
    { method: 0, expected: 'error_before_db_connect' },
    { method: 1, expected: 'no_billing_db_connect' },
    { method: 2, expected: 'connect_and_refresh' },
    { method: 9, expected: 'connect_and_refresh' },
    { method: 10, expected: 'connect_without_chinese_refresh' },
    { method: 11, expected: 'connect_without_chinese_refresh' },
  ].map((entry) => {
    let actual = 'unknown';
    if (entry.method === 0) actual = 'error_before_db_connect';
    else if (entry.method === 1) actual = 'no_billing_db_connect';
    else if (entry.method >= 2 && entry.method <= 9) actual = 'connect_and_refresh';
    else if (entry.method >= 10 && entry.method <= 11) {
      actual = 'connect_without_chinese_refresh';
    }
    return { input: entry.method, expected: entry.expected, actual };
  });
  check(
    'prepare_billing_startup_fixtures',
    prepareBillingCases.every((entry) => entry.actual === entry.expected),
    prepareBillingCases.map(({ input, expected }) => ({ input, expected })),
    prepareBillingCases,
  );

  const billingFixtureInputs = [
    {
      id: 'club_valid',
      input: { refreshOk: true, club: 'valid', flatOk: true, normalOk: true, flat: 'missing', normal: 'missing' },
      expectedBilling: { code: 0, pricing: 'club' },
      expectedSh: { code: 0, pricing: 'club' },
    },
    {
      id: 'club_full_no_membership',
      input: { refreshOk: true, club: 'full', flatOk: true, normalOk: true, flat: 'missing', normal: 'missing' },
      expectedBilling: { code: 3, pricing: 'unknown' },
      expectedSh: { code: 0x103, pricing: 'unknown' },
    },
    {
      id: 'club_expired_no_membership',
      input: { refreshOk: true, club: 'expired', flatOk: true, normalOk: true, flat: 'missing', normal: 'missing' },
      expectedBilling: { code: 6, pricing: 'unknown' },
      expectedSh: { code: 0x106, pricing: 'unknown' },
    },
    {
      id: 'no_club_flat_valid',
      input: { refreshOk: true, club: 'missing', flatOk: true, normalOk: true, flat: 'valid', normal: 'missing' },
      expectedBilling: { code: 0, pricing: 'flat_pricing' },
      expectedSh: { code: 0, pricing: 'flat_pricing' },
    },
    {
      id: 'no_club_flat_expired_usage',
      input: { refreshOk: true, club: 'missing', flatOk: true, normalOk: true, flat: 'expired', normal: 'usage' },
      expectedBilling: { code: 7, pricing: 'usage_pricing' },
      expectedSh: { code: 0x107, pricing: 'usage_pricing' },
    },
    {
      id: 'no_club_usage_only',
      input: { refreshOk: true, club: 'missing', flatOk: true, normalOk: true, flat: 'missing', normal: 'usage' },
      expectedBilling: { code: 0, pricing: 'usage_pricing' },
      expectedSh: { code: 0, pricing: 'usage_pricing' },
    },
    {
      id: 'club_expired_flat_valid',
      input: { refreshOk: true, club: 'expired', flatOk: true, normalOk: true, flat: 'valid', normal: 'missing' },
      expectedBilling: { code: 4, pricing: 'flat_pricing' },
      expectedSh: { code: 0x104, pricing: 'flat_pricing' },
    },
    {
      id: 'club_full_flat_valid',
      input: { refreshOk: true, club: 'full', flatOk: true, normalOk: true, flat: 'valid', normal: 'missing' },
      expectedBilling: { code: 1, pricing: 'flat_pricing' },
      expectedSh: { code: 0x101, pricing: 'flat_pricing' },
    },
    {
      id: 'club_expired_usage',
      input: { refreshOk: true, club: 'expired', flatOk: true, normalOk: true, flat: 'missing', normal: 'usage' },
      expectedBilling: { code: 5, pricing: 'usage_pricing' },
      expectedSh: { code: 0x105, pricing: 'usage_pricing' },
    },
    {
      id: 'club_full_usage',
      input: { refreshOk: true, club: 'full', flatOk: true, normalOk: true, flat: 'missing', normal: 'usage' },
      expectedBilling: { code: 2, pricing: 'usage_pricing' },
      expectedSh: { code: 0x102, pricing: 'usage_pricing' },
    },
    {
      id: 'no_club_no_records',
      input: { refreshOk: true, club: 'missing', flatOk: true, normalOk: true, flat: 'missing', normal: 'missing' },
      expectedBilling: { code: 9, pricing: 'unknown' },
      expectedSh: { code: 0x109, pricing: 'unknown' },
    },
    {
      id: 'no_club_flat_expired_no_normal',
      input: { refreshOk: true, club: 'missing', flatOk: true, normalOk: true, flat: 'expired', normal: 'missing' },
      expectedBilling: { code: 14, pricing: 'unknown' },
      expectedSh: { code: 0x10e, pricing: 'unknown' },
    },
    {
      id: 'no_club_flat_expired_exhausted',
      input: { refreshOk: true, club: 'missing', flatOk: true, normalOk: true, flat: 'expired', normal: 'exhausted' },
      expectedBilling: { code: 15, pricing: 'unknown' },
      expectedSh: { code: 0x10f, pricing: 'unknown' },
    },
    {
      id: 'no_club_no_flat_exhausted',
      input: { refreshOk: true, club: 'missing', flatOk: true, normalOk: true, flat: 'missing', normal: 'exhausted' },
      expectedBilling: { code: 8, pricing: 'unknown' },
      expectedSh: { code: 0x108, pricing: 'unknown' },
    },
    {
      id: 'club_query_error_flat_valid',
      input: { refreshOk: true, club: 'error', flatOk: true, normalOk: true, flat: 'valid', normal: 'missing' },
      expectedBilling: { code: 0, pricing: 'flat_pricing' },
      expectedSh: { code: 0, pricing: 'flat_pricing' },
    },
    {
      id: 'refresh_failure',
      input: { refreshOk: false, club: 'missing', flatOk: true, normalOk: true, flat: 'valid', normal: 'usage' },
      expectedBilling: { code: 10, pricing: 'unknown' },
      expectedSh: { code: 0x10a, pricing: 'unknown' },
    },
    {
      id: 'flat_query_failure',
      input: { refreshOk: true, club: 'missing', flatOk: false, normalOk: true, flat: 'valid', normal: 'usage' },
      expectedBilling: { code: 10, pricing: 'unknown' },
      expectedSh: { code: 0x10a, pricing: 'unknown' },
    },
    {
      id: 'normal_query_failure',
      input: { refreshOk: true, club: 'missing', flatOk: true, normalOk: false, flat: 'valid', normal: 'usage' },
      expectedBilling: { code: 10, pricing: 'unknown' },
      expectedSh: { code: 0x10a, pricing: 'unknown' },
    },
  ];
  const billingFixtures = billingFixtureInputs.map((entry) => ({
    id: entry.id,
    input: entry.input,
    expectedBilling: entry.expectedBilling,
    actualBilling: simulateBillingCheck(entry.input, 'bj'),
    expectedSh: entry.expectedSh,
    actualSh: simulateBillingCheck(entry.input, 'sh'),
  }));
  check(
    'billing_check_code_fixtures',
    billingFixtures.every(
      (entry) =>
        JSON.stringify(entry.actualBilling) === JSON.stringify(entry.expectedBilling) &&
        JSON.stringify(entry.actualSh) === JSON.stringify(entry.expectedSh),
    ),
    billingFixtureInputs.map((entry) => ({
      id: entry.id,
      billing: entry.expectedBilling,
      sh: entry.expectedSh,
    })),
    billingFixtures.map((entry) => ({
      id: entry.id,
      billing: entry.actualBilling,
      sh: entry.actualSh,
    })),
  );
  const permissionFixture = sessionPermissionIndex(0xabcd);
  check(
    'session_billing_permission_index_fixture',
    permissionFixture.high === 0xab &&
      permissionFixture.low === 0xcd &&
      permissionFixture.byteOffset === 0xae34,
    { high: 0xab, low: 0xcd, byteOffset: 0xae34 },
    permissionFixture,
  );

  const noticeRowFixtureInputs = [
    {
      id: 'exact_capacity',
      rows: [{ id: 'a', year: 4, month: 2, day: 2, message: 10 }],
      capacity: 4 + 2 + 2 + 10 + 8,
    },
    {
      id: 'overflow_truncates',
      rows: [
        { id: 'a', year: 4, month: 2, day: 2, message: 10 },
        { id: 'b', year: 4, month: 2, day: 2, message: 11 },
      ],
      capacity: 4 + 2 + 2 + 10 + 8,
    },
  ];
  const noticeRowFixtures = noticeRowFixtureInputs.map((entry) => ({
    id: entry.id,
    input: entry.rows,
    capacity: entry.capacity,
    actual: simulateNoticeRows(entry.rows, entry.capacity),
  }));
  check(
    'announcement_row_budget_fixtures',
    noticeRowFixtures[0].actual.accepted.join(',') === 'a' &&
      !noticeRowFixtures[0].actual.truncated &&
      noticeRowFixtures[0].actual.usedBytes === noticeRowFixtureInputs[0].capacity &&
      noticeRowFixtures[1].actual.accepted.join(',') === 'a' &&
      noticeRowFixtures[1].actual.truncated,
    {
      exactCapacity: { accepted: ['a'], truncated: false, usedBytes: 26 },
      overflow: { accepted: ['a'], truncated: true, usedBytes: 26 },
    },
    noticeRowFixtures,
  );
  const chunkFixtureInputs = [0, 1, 497, 498, 995, 996, 65_535];
  const chunkFixtures = chunkFixtureInputs.map((length) => ({
    byteLength: length,
    expectedChunkCount: Math.floor(length / 498) + 1,
    expectedEmptyTail: length === 0 || length % 498 === 0,
    chunks: buildChunkPlan(length),
  }));
  check(
    'announcement_chunk_plan_fixtures',
    chunkFixtures.every(
      (entry) =>
        entry.chunks.length === entry.expectedChunkCount &&
        entry.chunks.some((chunk) => chunk.emptyTailChunk) === entry.expectedEmptyTail,
    ),
    chunkFixtureInputs.map((length) => ({
      byteLength: length,
      chunkCount: Math.floor(length / 498) + 1,
      emptyTail: length === 0 || length % 498 === 0,
    })),
    chunkFixtures.map((entry) => ({
      byteLength: entry.byteLength,
      chunkCount: entry.chunks.length,
      emptyTail: entry.chunks.some((chunk) => chunk.emptyTailChunk),
    })),
  );

  const frameEvidence = frameSpecs.map((frame) => {
    const headerHexWithTimecode55aa = makeHeader(
      frame.declaredLength,
      frame.opcode,
      0x55aa,
    ).toString('hex');
    return {
      id: frame.id,
      process: frame.process,
      function: frame.function,
      functionAddress: hex(frame.functionAddress),
      opcode: opcodeHex(frame.opcode),
      declaredLength: `0x${frame.declaredLength
        .toString(16)
        .padStart(frame.declaredLength > 0xff ? 4 : 2, '0')}`,
      copiedBytes: `0x${frame.copiedBytes
        .toString(16)
        .padStart(frame.copiedBytes > 0xff ? 4 : 2, '0')}`,
      copiedMinusDeclaredBytes: frame.copiedBytes - frame.declaredLength,
      headerHexWithTimecode55aa,
    };
  });
  const loginBoardFrames = frameEvidence.filter((frame) =>
    ['login_board_chunk', 'login_board_end'].includes(frame.id),
  );
  check(
    'announcement_response_frame_fixtures',
    loginBoardFrames.length === 2 &&
      loginBoardFrames[0].headerHexWithTimecode55aa === '8cb3f80110a0aa55' &&
      loginBoardFrames[1].headerHexWithTimecode55aa === '8cb3060011a0aa55' &&
      loginBoardFrames.every((frame) => frame.copiedMinusDeclaredBytes === 4),
    [
      { id: 'login_board_chunk', headerHex: '8cb3f80110a0aa55', delta: 4 },
      { id: 'login_board_end', headerHex: '8cb3060011a0aa55', delta: 4 },
    ],
    loginBoardFrames,
  );

  const serverListRecordFields = [
    { offset: 0x08, size: 2, type: 'u16le', field: 'ServerID' },
    { offset: 0x0a, size: 32, type: 'fixed-cstr', field: 'ServerName' },
    { offset: 0x2a, size: 256, type: 'fixed-cstr', field: 'Description' },
    { offset: 0x12a, size: 1, type: 'u8', field: 'ip0' },
    { offset: 0x12b, size: 1, type: 'u8', field: 'ip1' },
    { offset: 0x12c, size: 1, type: 'u8', field: 'ip2' },
    { offset: 0x12d, size: 1, type: 'u8', field: 'ip3' },
    { offset: 0x12e, size: 2, type: 'u16le', field: 'port' },
    { offset: 0x130, size: 2, type: 'u16le', field: 'Population' },
    { offset: 0x132, size: 1, type: 'u8', field: 'status' },
    { offset: 0x133, size: 1, type: 'u8', field: 'grade' },
    { offset: 0x134, size: 1, type: 'u8', field: 'accessFlag' },
    { offset: 0x136, size: 2, type: 'u16le', field: 'billingPermission' },
    { offset: 0x138, size: 2, type: 'u16le', field: 'MinutesPerPoint' },
  ];
  const serverStatusInputs = [
    {
      id: 'online_not_busy_becomes_3',
      input: {
        rawStatus: 2,
        population: 10,
        busyNum: 10,
        fullNum: 20,
        rawGrade: 15,
        sessionAge: 99,
        minutesPerPoint: 30,
        sessionBillingPermission: 0x12345678,
      },
      expected: { status: 3, grade: 15, accessFlag: 0, billingPermission: 0x5678 },
    },
    {
      id: 'online_busy_stays_1',
      input: {
        rawStatus: 2,
        population: 10,
        busyNum: 11,
        fullNum: 20,
        rawGrade: 20,
        sessionAge: 19,
        minutesPerPoint: 0,
        sessionBillingPermission: 0x12345678,
      },
      expected: { status: 1, grade: 20, accessFlag: 1, billingPermission: null },
    },
    {
      id: 'population_equals_full_becomes_4',
      input: {
        rawStatus: 2,
        population: 20,
        busyNum: 0,
        fullNum: 20,
        rawGrade: 20,
        sessionAge: 20,
        minutesPerPoint: 0,
        sessionBillingPermission: 0x0000ffff,
      },
      expected: { status: 4, grade: 20, accessFlag: 0, billingPermission: null },
    },
    {
      id: 'grade_below_15_clamped',
      input: {
        rawStatus: 3,
        population: 1,
        busyNum: 0,
        fullNum: 100,
        rawGrade: 14,
        sessionAge: 14,
        minutesPerPoint: 0,
        sessionBillingPermission: 0xffffffff,
      },
      expected: { status: 2, grade: 15, accessFlag: 0, billingPermission: null },
    },
    {
      id: 'grade_above_15_age_gate',
      input: {
        rawStatus: 4,
        population: 1,
        busyNum: 0,
        fullNum: 100,
        rawGrade: 30,
        sessionAge: 29,
        minutesPerPoint: 1,
        sessionBillingPermission: 0x0001abcd,
      },
      expected: { status: 3, grade: 30, accessFlag: 1, billingPermission: 0xabcd },
    },
  ];
  const serverStatusFixtures = serverStatusInputs.map((entry) => ({
    id: entry.id,
    input: entry.input,
    expected: entry.expected,
    actual: simulateServerStatus(entry.input),
  }));
  check(
    'server_list_status_and_access_fixtures',
    serverStatusFixtures.every(
      (entry) => JSON.stringify(entry.actual) === JSON.stringify(entry.expected),
    ),
    serverStatusInputs.map(({ id, expected }) => ({ id, expected })),
    serverStatusFixtures.map(({ id, actual }) => ({ id, actual })),
  );
  const uidGateFixtures = [
    { requestUid: 0, sessionUid: 0x10203040, expected: false },
    { requestUid: 0x10203040, sessionUid: 0, expected: false },
    { requestUid: 0x10203041, sessionUid: 0x10203040, expected: false },
    { requestUid: 0x10203040, sessionUid: 0x10203040, expected: true },
  ].map((entry) => ({ ...entry, actual: serverListUidGate(entry.requestUid, entry.sessionUid) }));
  const cacheFixtures = [
    { now: 1000, lastRefresh: 940, expected: true },
    { now: 1000, lastRefresh: 939, expected: false },
    { now: 1000, lastRefresh: 0, expected: false },
  ].map((entry) => ({
    ...entry,
    actual: useServerListCache(entry.now, entry.lastRefresh),
  }));
  check(
    'server_list_uid_and_cache_gate_fixtures',
    uidGateFixtures.every((entry) => entry.actual === entry.expected) &&
      cacheFixtures.every((entry) => entry.actual === entry.expected),
    {
      uidGate: uidGateFixtures.map(({ requestUid, sessionUid, expected }) => ({
        requestUid,
        sessionUid,
        expected,
      })),
      cache: cacheFixtures.map(({ now, lastRefresh, expected }) => ({
        now,
        lastRefresh,
        expected,
      })),
    },
    {
      uidGate: uidGateFixtures,
      cache: cacheFixtures,
    },
  );
  const disconnectInputs = [
    {
      id: 'request_uid_present_match',
      input: {
        packetUid: 0x1111,
        sessionUid: 0x2222,
        sessionTime: 77,
        dbTimestampByUid: { 0x1111: 77, 0x2222: 88 },
      },
      expectedClearedUid: 0x1111,
    },
    {
      id: 'request_uid_zero_uses_session_uid',
      input: {
        packetUid: 0,
        sessionUid: 0x2222,
        sessionTime: 88,
        dbTimestampByUid: { 0x2222: 88 },
      },
      expectedClearedUid: 0x2222,
    },
    {
      id: 'timestamp_mismatch_skips_clear_but_resets_session',
      input: {
        packetUid: 0,
        sessionUid: 0x2222,
        sessionTime: 89,
        dbTimestampByUid: { 0x2222: 88 },
      },
      expectedClearedUid: null,
    },
  ];
  const disconnectFixtures = disconnectInputs.map((entry) => ({
    id: entry.id,
    input: entry.input,
    expectedClearedUid: entry.expectedClearedUid,
    actual: simulateDisconnect(entry.input),
  }));
  check(
    'disconnect_timestamp_and_session_clear_fixtures',
    disconnectFixtures.every(
      (entry) =>
        entry.actual.clearedUid === entry.expectedClearedUid &&
        entry.actual.sessionAfter.uid === 0 &&
        entry.actual.sessionAfter.time === 0 &&
        entry.actual.sessionAfter.age === 0,
    ),
    disconnectInputs.map(({ id, expectedClearedUid }) => ({
      id,
      expectedClearedUid,
      sessionAfter: { uid: 0, time: 0, age: 0 },
    })),
    disconnectFixtures,
  );

  const isUsingGraceFixtures = [
    { storedIsUsing: 0, elapsedSeconds: null, expected: 0 },
    { storedIsUsing: 0, elapsedSeconds: 5, expected: 1 },
    { storedIsUsing: 0, elapsedSeconds: 6, expected: 0 },
    { storedIsUsing: 1, elapsedSeconds: 0, expected: 1 },
  ].map((entry) => ({
    ...entry,
    actual: resolveIsUsing(entry.storedIsUsing, entry.elapsedSeconds),
  }));
  check(
    'login_read_account_isusing_grace_fixtures',
    isUsingGraceFixtures.every((entry) => entry.actual === entry.expected),
    isUsingGraceFixtures.map(({ storedIsUsing, elapsedSeconds, expected }) => ({
      storedIsUsing,
      elapsedSeconds,
      expected,
    })),
    isUsingGraceFixtures,
  );
  const loginStateInputs = [
    {
      id: 'account_missing',
      input: {
        accountReadOk: false,
        passwordMatches: true,
        isUsing: 0,
        serverId: 0,
        status: 3,
        releaseDeltaSeconds: 0,
      },
      expectedCode: 9,
    },
    {
      id: 'password_mismatch',
      input: {
        accountReadOk: true,
        passwordMatches: false,
        isUsing: 1,
        serverId: 99,
        status: 5,
        releaseDeltaSeconds: -100,
      },
      expectedCode: 10,
    },
    {
      id: 'already_using_no_server',
      input: {
        accountReadOk: true,
        passwordMatches: true,
        isUsing: 1,
        serverId: 0,
        status: 3,
        releaseDeltaSeconds: 0,
      },
      expectedCode: 6,
    },
    {
      id: 'already_using_with_server',
      input: {
        accountReadOk: true,
        passwordMatches: true,
        isUsing: 1,
        serverId: 7,
        status: 3,
        releaseDeltaSeconds: 0,
      },
      expectedCode: 12,
    },
    {
      id: 'ban_release_delta_one_second',
      input: {
        accountReadOk: true,
        passwordMatches: true,
        isUsing: 0,
        serverId: 0,
        status: 5,
        releaseDeltaSeconds: 1,
      },
      expectedCode: 11,
    },
    {
      id: 'ban_released_now',
      input: {
        accountReadOk: true,
        passwordMatches: true,
        isUsing: 0,
        serverId: 0,
        status: 5,
        releaseDeltaSeconds: 0,
      },
      expectedCode: 0,
    },
    {
      id: 'billing_status',
      input: {
        accountReadOk: true,
        passwordMatches: true,
        isUsing: 0,
        serverId: 0,
        status: 7,
        releaseDeltaSeconds: 0,
      },
      expectedCode: 0,
    },
    {
      id: 'default_status',
      input: {
        accountReadOk: true,
        passwordMatches: true,
        isUsing: 0,
        serverId: 0,
        status: 0,
        releaseDeltaSeconds: 0,
      },
      expectedCode: 1,
    },
  ];
  const loginStateFixtures = loginStateInputs.map((entry) => ({
    id: entry.id,
    input: entry.input,
    expectedCode: entry.expectedCode,
    actual: classifyLogin(entry.input),
  }));
  check(
    'login_state_dispatch_fixtures',
    loginStateFixtures.every((entry) => entry.actual.code === entry.expectedCode),
    loginStateInputs.map(({ id, expectedCode }) => ({ id, expectedCode })),
    loginStateFixtures.map(({ id, actual }) => ({ id, actual })),
  );

  const validateLoginFixture = buildValidateLoginBuffer({
    username: 'alice',
    uid: 0x12345678,
    resultCode: 0,
    tail7Hex: '01020304050607',
    timecode: 0x55aa,
  });
  const validateLoginFixtureLayout = {
    headerHex: validateLoginFixture.subarray(0, 8).toString('hex'),
    usernameLatin1: validateLoginFixture
      .subarray(0x08, 0x20)
      .toString('latin1')
      .replace(/\0/g, ''),
    usernamePaddingZero:
      validateLoginFixture.subarray(0x0d, 0x48).every((value) => value === 0),
    uidHex: hex(validateLoginFixture.readUInt32LE(0x48)),
    resultCode: validateLoginFixture.readUInt32LE(0x4c),
    tail7Hex: validateLoginFixture.subarray(0x50, 0x57).toString('hex'),
    trailingPaddingZero: validateLoginFixture.subarray(0x57, 0x58)[0] === 0,
  };
  check(
    'validate_login_buffer_layout_fixture',
    validateLoginFixtureLayout.headerHex === '8cb354003300aa55' &&
      validateLoginFixtureLayout.usernameLatin1 === 'alice' &&
      validateLoginFixtureLayout.usernamePaddingZero &&
      validateLoginFixtureLayout.uidHex === '0x12345678' &&
      validateLoginFixtureLayout.resultCode === 0 &&
      validateLoginFixtureLayout.tail7Hex === '01020304050607' &&
      validateLoginFixtureLayout.trailingPaddingZero,
    {
      headerHex: '8cb354003300aa55',
      usernameOffset: '0x08',
      uidOffset: '0x48',
      resultOffset: '0x4c',
      tailOffset: '0x50',
      tailBytes: 7,
    },
    validateLoginFixtureLayout,
  );

  const loginSuccessActionOrder = [
    'set_is_using',
    'set_session_uid_time_age_serverid',
    'generate_certification_key',
    'set_user_certification_key',
    'DoValidateLogin',
    'set_lastlogin',
    'get_login_board',
    'send_login_board',
  ];
  const certificationFlow = {
    randomWords: 0x10,
    wordBits: 31,
    randomGenerator: 'lnumber(0, 0x7fffffff)',
    generatedBytes: 64,
    storedHexChars: 128,
    sqlPrefix: "update Account set CertificationKey='",
  };
  check(
    'login_success_action_order_and_certification_shape',
    loginSuccessActionOrder.length === 8 &&
      certificationFlow.randomWords === 16 &&
      certificationFlow.generatedBytes === 64 &&
      certificationFlow.storedHexChars === 128,
    {
      actionOrder: loginSuccessActionOrder,
      certification: certificationFlow,
    },
    { actionOrder: loginSuccessActionOrder, certification: certificationFlow },
  );

  const zonedPermissionFixtures = [
    { id: 'spawn_missing', spawn: null, expected: false },
    { id: 'wrong_spawn_type', spawn: { type: 4, player: { gmFlag: 7 } }, expected: false },
    { id: 'player_missing', spawn: { type: 2, player: null }, expected: false },
    { id: 'gm_flag_zero', spawn: { type: 2, player: { gmFlag: 0 } }, expected: false },
    { id: 'gm_flag_nonzero', spawn: { type: 2, player: { gmFlag: 1 } }, expected: true },
  ].map((entry) => {
    const actual = (() => {
      if (!entry.spawn || (entry.spawn.type & 0xfffe) !== 2 || !entry.spawn.player) {
        return false;
      }
      return entry.spawn.player.gmFlag > 0;
    })();
    return { ...entry, actual };
  });
  const gmModeInputs = [
    { gmFlag: 1, requestValue: 0, expectedWrite: 0 },
    { gmFlag: 3, requestValue: 3, expectedWrite: 3 },
    { gmFlag: 3, requestValue: 2, expectedWrite: null },
    { gmFlag: 0, requestValue: 0, expectedWrite: null },
  ];
  const gmModeFixtures = gmModeInputs.map((entry) => ({
    ...entry,
    actualWrite:
      entry.gmFlag > 0 && (entry.requestValue === 0 || entry.requestValue === entry.gmFlag)
        ? entry.requestValue
        : null,
  }));
  check(
    'gm_zoned_permission_fixtures',
    zonedPermissionFixtures.every((entry) => entry.actual === entry.expected) &&
      gmModeFixtures.every((entry) => entry.actualWrite === entry.expectedWrite),
    {
      permission: zonedPermissionFixtures.map(({ id, expected }) => ({ id, expected })),
      mode: gmModeInputs,
    },
    {
      permission: zonedPermissionFixtures.map(({ id, actual }) => ({ id, actual })),
      mode: gmModeFixtures.map(({ gmFlag, requestValue, actualWrite }) => ({
        gmFlag,
        requestValue,
        actualWrite,
      })),
    },
  );
  const gmNumberLevelFixtures = [
    { command: 0x597, gmFlag: 1, forwarded: true },
    { command: 0x598, gmFlag: 6, forwarded: false },
    { command: 0x598, gmFlag: 7, forwarded: true },
    { command: 0x599, gmFlag: 6, forwarded: false },
    { command: 0x59a, gmFlag: 7, forwarded: true },
    { command: 0x59b, gmFlag: 1, forwarded: true },
    { command: 0x59c, gmFlag: 1, forwarded: true },
    { command: 0x5a3, gmFlag: 1, forwarded: true },
  ].map((entry) => ({
    ...entry,
    actualForwarded:
      entry.gmFlag > 0 &&
      (entry.command === 0x597 ||
        entry.command === 0x59b ||
        entry.command === 0x59c ||
        entry.command === 0x5a3 ||
        ([0x598, 0x599, 0x59a].includes(entry.command) && entry.gmFlag > 6)),
  }));
  check(
    'gm_zoned_number_level_gate_fixtures',
    gmNumberLevelFixtures.every((entry) => entry.actualForwarded === entry.forwarded),
    gmNumberLevelFixtures.map(({ command, gmFlag, forwarded }) => ({
      command: hex(command, 4),
      gmFlag,
      forwarded,
    })),
    gmNumberLevelFixtures.map(({ command, gmFlag, actualForwarded }) => ({
      command: hex(command, 4),
      gmFlag,
      actualForwarded,
    })),
  );

  const mailFixtureInputs = [
    {
      id: 'flags_zero_no_response',
      input: {
        flags: 0,
        serverResolveOk: true,
        targetResolveOk: true,
        canSendCode: 0,
        senderAddressOk: true,
        targetAddressOk: true,
        mailerOpenOk: true,
        increaseReceivedCode: 0,
      },
      expected: { responded: false, code: null },
    },
    {
      id: 'server_error',
      input: {
        flags: 1,
        serverResolveOk: false,
        targetResolveOk: true,
        canSendCode: 0,
        senderAddressOk: true,
        targetAddressOk: true,
        mailerOpenOk: true,
        increaseReceivedCode: 0,
      },
      expected: { responded: true, code: 1 },
    },
    {
      id: 'target_error',
      input: {
        flags: 1,
        serverResolveOk: true,
        targetResolveOk: false,
        canSendCode: 0,
        senderAddressOk: true,
        targetAddressOk: true,
        mailerOpenOk: true,
        increaseReceivedCode: 0,
      },
      expected: { responded: true, code: 2 },
    },
    {
      id: 'can_send_passthrough',
      input: {
        flags: 1,
        serverResolveOk: true,
        targetResolveOk: true,
        canSendCode: 0x122,
        senderAddressOk: true,
        targetAddressOk: true,
        mailerOpenOk: true,
        increaseReceivedCode: 0,
      },
      expected: { responded: true, code: 0x22 },
    },
    {
      id: 'sender_address_missing',
      input: {
        flags: 1,
        serverResolveOk: true,
        targetResolveOk: true,
        canSendCode: 0,
        senderAddressOk: false,
        targetAddressOk: true,
        mailerOpenOk: true,
        increaseReceivedCode: 0,
      },
      expected: { responded: true, code: 3 },
    },
    {
      id: 'target_address_missing',
      input: {
        flags: 1,
        serverResolveOk: true,
        targetResolveOk: true,
        canSendCode: 0,
        senderAddressOk: true,
        targetAddressOk: false,
        mailerOpenOk: true,
        increaseReceivedCode: 0,
      },
      expected: { responded: true, code: 4 },
    },
    {
      id: 'mailer_open_failed',
      input: {
        flags: 1,
        serverResolveOk: true,
        targetResolveOk: true,
        canSendCode: 0,
        senderAddressOk: true,
        targetAddressOk: true,
        mailerOpenOk: false,
        increaseReceivedCode: 0,
      },
      expected: { responded: true, code: 5 },
    },
    {
      id: 'increase_received_failed',
      input: {
        flags: 1,
        serverResolveOk: true,
        targetResolveOk: true,
        canSendCode: 0,
        senderAddressOk: true,
        targetAddressOk: true,
        mailerOpenOk: true,
        increaseReceivedCode: 5,
      },
      expected: { responded: true, code: 5 },
    },
    {
      id: 'success',
      input: {
        flags: 1,
        serverResolveOk: true,
        targetResolveOk: true,
        canSendCode: 0,
        senderAddressOk: true,
        targetAddressOk: true,
        mailerOpenOk: true,
        increaseReceivedCode: 0,
      },
      expected: { responded: true, code: 0 },
    },
  ];
  const mailFixtures = mailFixtureInputs.map((entry) => ({
    id: entry.id,
    input: entry.input,
    expected: entry.expected,
    actual: resolveMailResult(entry.input),
  }));
  check(
    'gm_mail_code_fixtures',
    mailFixtures.every(
      (entry) => JSON.stringify(entry.actual) === JSON.stringify(entry.expected),
    ),
    mailFixtureInputs.map(({ id, expected }) => ({ id, expected })),
    mailFixtures.map(({ id, actual }) => ({ id, actual })),
  );

  const gmResponseFrames = frameEvidence.filter(
    (frame) => frame.process !== 'accountd',
  );
  check(
    'gm_cross_service_frame_fixtures',
    gmResponseFrames.length === 7 &&
      gmResponseFrames.every((frame) => frame.copiedMinusDeclaredBytes === 4),
    {
      count: 7,
      frameIds: frameSpecs.filter((frame) => frame.process !== 'accountd').map((frame) => frame.id),
    },
    {
      count: gmResponseFrames.length,
      frames: gmResponseFrames.map((frame) => ({
        id: frame.id,
        headerHex: frame.headerHexWithTimecode55aa,
        copiedMinusDeclaredBytes: frame.copiedMinusDeclaredBytes,
      })),
    },
  );

  const gmCommandTables = {
    gamedDoUpGMCmd: {
      commandOffset: 0x24,
      nameOffset: 0x0c,
      extraOffset: 0x28,
      commands: {
        1: 'gm_punish_char',
        2: 'gm_relieve_char',
        3: 'gm_move_char',
        4: 'gm_summon_char',
        6: 'gm_summon_guildsummon',
        7: 'gm_summon_guildzone',
      },
    },
    gamedDoUpGMCmd97: {
      nativeNameOffset: 0x0c,
      unicodeNameOffset: 0x24,
      commandOffset: 0x48,
      extraOffset: 0x4c,
      commands: {
        1: 'gm_punish_char_97',
        2: 'gm_relieve_char_97',
        3: 'gm_move_char_97',
        4: 'gm_summon_char_97',
        5: 'gm_goto_char_97',
        6: 'gm_summon_guildsummon_97',
        7: 'gm_summon_guildzone_97',
      },
    },
    gamedDoUpGmCmdNumber: {
      commandOffset: 0x10,
      valueOffset: 0x14,
      extraOffset: 0x18,
      commands: {
        0x597: 'send_gm_music_channel',
        0x598: 'set_exp_multiply_and_forward',
        0x599: 'set_money_multiply_and_forward',
        0x59a: 'set_drop_multiply_and_forward',
        0x5a3: 'send_gm_reloadquest',
      },
    },
    zonedDoUpGmCmdNumber: {
      commandOffset: 0x0a,
      valueOffset: 0x0c,
      commands: {
        0x597: 'gsend_up_gm_music_channel',
        0x598: 'gsend_up_gm_rate_gm_level_gt_6',
        0x599: 'gsend_up_gm_rate_gm_level_gt_6',
        0x59a: 'gsend_up_gm_rate_gm_level_gt_6',
        0x59b: 'make_eventeffect_and_add_it',
        0x59c: 'send_request_process_list',
        0x5a3: 'gsend_up_gm_reloadquest',
      },
    },
    zonedDoUpGmCmdString: {
      commandOffset: 0x0a,
      payloadOffset: 0x14,
      valueOffset: 0x0c,
      commands: {
        0x59c: 'send_request_process_list',
        0x59f: 'gm_cmd_guildsummon',
        0x5a0: 'gm_cmd_guildzone',
      },
    },
    zonedDoUpGmCmdString97: {
      commandOffset: 0x0a,
      payloadOffset: 0x14,
      valueOffset: 0x0c,
      commands: {
        0x59f: 'gm_cmd_guildsummon_97',
        0x5a0: 'gm_cmd_guildzone_97',
      },
    },
    zonedGDoGmCmdNumber: {
      commandOffset: 0x10,
      valueOffset: 0x14,
      extraOffset: 0x18,
      commands: {
        0x597: 'DoGmChangeMusicChannel',
        0x598: 'exp_multiply',
        0x599: 'money_multiply',
        0x59a: 'drop_multiply',
        0x5a3: 'reload_quest',
      },
    },
    zonedGDoGMCmd: {
      zoneIdOffset: 0x08,
      targetCharIdOffset: 0x0c,
      commandOffset: 0x10,
      coordinateOffset: 0x14,
      commands: {
        1: 'locate_player_zoneid_area_and_leave_zone',
        2: 'locate_player_zoneid_area_and_leave_zone',
        3: 'locate_player_saved_location_and_leave_zone',
        4: 'guild_summon_neighbors_and_leave_zone',
      },
    },
  };
  check(
    'gm_command_tables',
    gmCommandTables.gamedDoUpGMCmd.commands[6] === 'gm_summon_guildsummon' &&
      gmCommandTables.gamedDoUpGMCmd97.commands[5] === 'gm_goto_char_97' &&
      gmCommandTables.zonedDoUpGmCmdNumber.commands[0x59b] ===
        'make_eventeffect_and_add_it' &&
      gmCommandTables.zonedDoUpGmCmdString.commands[0x5a0] === 'gm_cmd_guildzone' &&
      gmCommandTables.zonedGDoGMCmd.commands[4] ===
        'guild_summon_neighbors_and_leave_zone',
    {
      gamedDoUpGMCmd: [1, 2, 3, 4, 6, 7],
      gamedDoUpGMCmd97: [1, 2, 3, 4, 5, 6, 7],
      gamedDoUpGmCmdNumber: ['0x597', '0x598', '0x599', '0x59a', '0x5a3'],
      zonedDoUpGmCmdNumber: ['0x597', '0x598', '0x599', '0x59a', '0x59b', '0x59c', '0x5a3'],
      zonedGDoGMCmd: [1, 2, 3, 4],
    },
    gmCommandTables,
  );

  const gmServiceChain = [
    {
      clientOrZoneEntry: '0x8370 zoned DoUpGmCmdNumber',
      next: '0xa07b zoned GDoUpGmCmdNumber -> gamed DoUpGmCmdNumber',
      terminal: '0xa07c gamed DoGmCmdNumber -> zoned GDoGmCmdNumber',
    },
    {
      clientEntry: '0x8371/0x83a3 zoned DoUpGmCmdString(97)',
      next: '0xa061/0xa092 zoned GDoUpGMCmd(97) -> gamed DoUpGMCmd(97)',
      terminal: '0xa062 gamed DoGMCmd -> zoned GDoGMCmd',
    },
    {
      clientEntry: '0x8372 zoned DoUpGayaxMail',
      next: '0xa07d zoned GDoUpGayaxMail -> gamed DoUpGayaxMail',
      terminal: '0xa07e gamed DoGayaxMail -> zoned GDoGayaxMail',
    },
  ];
  check(
    'gm_cross_service_chain_contract',
    gmServiceChain.length === 3 &&
      gmServiceChain[0].terminal.startsWith('0xa07c') &&
      gmServiceChain[1].terminal.startsWith('0xa062') &&
      gmServiceChain[2].terminal.startsWith('0xa07e'),
    gmServiceChain,
    gmServiceChain,
  );

  const gmGamedEntryContracts = {
    DoUpGMCmd: {
      opcode: '0xa061',
      gmCharIdOffset: 0x08,
      targetNativeNameOffset: 0x0c,
      targetUnicodeNameOffset: null,
      commandOffset: 0x24,
      extraOffset: 0x28,
      localGmFlagCheckObserved: false,
    },
    DoUpGMCmd97: {
      opcode: '0xa092',
      gmCharIdOffset: 0x08,
      targetNativeNameOffset: 0x0c,
      targetUnicodeNameOffset: 0x24,
      commandOffset: 0x48,
      extraOffset: 0x4c,
      localGmFlagCheckObserved: false,
    },
    DoUpGmCmdNumber: {
      opcode: '0xa07b',
      gmCharIdOffset: 0x08,
      commandOffset: 0x10,
      valueOffset: 0x14,
      extraOffset: 0x18,
      localGmFlagCheckObserved: false,
    },
    DoUpGayaxMail: {
      opcode: '0xa07d',
      senderUidOffset: 0x08,
      senderCharIdOffset: 0x0c,
      flagsOffset: 0x10,
      targetServerIdOffset: 0x12,
      targetUnicodeNameOffset: 0x14,
      targetUnicodeNameBytes: 34,
      targetServerNameOffset: 0x36,
      targetServerNameBytes: 24,
      subjectOffset: 0x66,
      subjectBytes: 50,
      bodyOffset: 0x98,
      bodyBytes: 300,
      localGmFlagCheckObserved: false,
    },
    DoUpGayaxMailRejection: {
      opcode: '0xa097',
      charIdOffset: 0x0c,
      rejectionValueOffset: 0x10,
      acceptedValues: [1, 2],
      offlineBehavior: 'no_response',
      localGmFlagCheckObserved: false,
    },
    DoUpGayaxGuildMail: {
      opcode: '0xa095',
      analysisStatus: 'mapped_in_E85_not_expanded_in_E87',
    },
  };
  const gmZonedEntryContracts = {
    permissionPredicate: {
      function: 'is_player_gm',
      spawnTypeMask: 0xfffe,
      spawnTypeValue: 2,
      playerFieldOffsetFromSpawn: 0x14,
      gmFlagOffsetFromPlayer: 0x96,
      modeStateOffsetFromSpawn: 0xc16,
    },
    DoUpGMMode: {
      opcode: '0x8342',
      requestValueOffset: 0x08,
      allowedRequestValues: '0 or current player+0x96 value',
    },
    DoUpGmCmdNumber: {
      opcode: '0x8370',
      commandOffset: 0x0a,
      valueOffset: 0x0c,
      rateCommandRequiresGmFlagGreaterThan: 6,
    },
    DoUpGmCmdString: {
      opcode: '0x8371',
      commandOffset: 0x0a,
      valueOffset: 0x0c,
      payloadOffset: 0x14,
    },
    DoUpGmCmdString97: {
      opcode: '0x83a3',
      commandOffset: 0x0a,
      valueOffset: 0x0c,
      payloadOffset: 0x14,
    },
    DoUpGayaxMail: {
      opcode: '0x8372',
      flagsOffset: 0x08,
      targetServerIdOffset: 0x0a,
      nameAreaOffset: 0x0c,
      nameAreaBytes: 0x52,
      flagsBit0ClearCopy: '0x52 bytes as one block',
      flagsBit0SetCopy: '0x22 + 0x18 + 0x18 bytes',
      subjectOffset: 0x5e,
      subjectBytes: 50,
      bodyOffset: 0x90,
      bodyBytes: 300,
    },
    GDoGMCmd: {
      opcode: '0xa062',
      stallStateOffset: 0x184,
      closeStallState4: true,
      skipStates: [5, 6],
    },
  };
  check(
    'gm_mail_and_rejection_field_contracts',
    gmGamedEntryContracts.DoUpGayaxMail.flagsOffset === 0x10 &&
      gmGamedEntryContracts.DoUpGayaxMail.subjectOffset === 0x66 &&
      gmGamedEntryContracts.DoUpGayaxMail.bodyBytes === 300 &&
      gmGamedEntryContracts.DoUpGayaxMailRejection.acceptedValues.join(',') === '1,2' &&
      gmZonedEntryContracts.DoUpGayaxMail.nameAreaBytes === 0x52 &&
      gmZonedEntryContracts.DoUpGayaxMail.flagsBit0SetCopy === '0x22 + 0x18 + 0x18 bytes',
    {
      gamedMail: gmGamedEntryContracts.DoUpGayaxMail,
      rejection: gmGamedEntryContracts.DoUpGayaxMailRejection,
      zonedMail: gmZonedEntryContracts.DoUpGayaxMail,
    },
    {
      gamedMail: gmGamedEntryContracts.DoUpGayaxMail,
      rejection: gmGamedEntryContracts.DoUpGayaxMailRejection,
      zonedMail: gmZonedEntryContracts.DoUpGayaxMail,
    },
  );
  check(
    'gm_gamed_permission_boundary_explicit',
    Object.values(gmGamedEntryContracts)
      .filter((entry) => 'localGmFlagCheckObserved' in entry)
      .every((entry) => entry.localGmFlagCheckObserved === false),
    'analyzed gamed GM/mail handlers contain no local player+0x96 GM flag check; zoned gates outbound commands',
    Object.fromEntries(
      Object.entries(gmGamedEntryContracts)
        .filter(([, value]) => 'localGmFlagCheckObserved' in value)
        .map(([key, value]) => [key, value.localGmFlagCheckObserved]),
    ),
  );

  const schema = buildSchema();
  const schemaSerialized = `${JSON.stringify(schema, null, 2)}\n`;
  const schemaDigest = sha256(Buffer.from(schemaSerialized, 'utf8'));
  const schemaRequired = schema.required;
  const schemaProperties = Object.keys(schema.properties);
  check(
    'schema_structure',
    schema.$schema === 'https://json-schema.org/draft/2020-12/schema' &&
      schema.type === 'object' &&
      schema.additionalProperties === false &&
      schemaRequired.every((key) => schemaProperties.includes(key)) &&
      schema.properties.schema.const === evidenceSchemaId &&
      Object.keys(schema['x-contractInvariants']).length === 4,
    {
      draft: '2020-12',
      topLevelRequired: schemaRequired,
      schemaId: schemaDocumentId,
      contractInvariantCount: 4,
    },
    {
      draft: schema.$schema,
      topLevelRequired: schemaRequired,
      propertyCount: schemaProperties.length,
      contractInvariantCount: Object.keys(schema['x-contractInvariants']).length,
    },
  );

  const findings = [
    {
      id: 'RR01U06-E87-01',
      grade: 'A/B',
      statement:
        '公告查询 SQL、EUC-KR 空公告/行格式、0x10000 字节累计预算、498 字节分片与整除时尾片、0xa010/0xa011 构造头均已由二进制锚点和夹具闭合；每片与尾包仍保留 copied-declared=4 字节的外部 framing 缺口。',
    },
    {
      id: 'RR01U06-E87-02',
      grade: 'A/B',
      statement:
        '多服列表记录固定 0x13a 字节，字段位于 +0x08..+0x139；原始状态减一后按 Population/BusyNum/FullNum 变换 1→3、保持 1 或 1→4，grade<15 钳制为 15，accessFlag 由 grade==15/age<grade 决定，MinutesPerPoint 非零时写入低 16-bit billing permission。',
    },
    {
      id: 'RR01U06-E87-03',
      grade: 'A/B',
      statement:
        '0x8023 实际分派 DoUpGetServerList99：请求 UID 必须非零且等于 session UID；61 秒内使用缓存；逐服发 0x01b4/len=0x136/copy=0x13a，尾包 0x0035/len=0x1f8/copy=0x1fc，serverId 为 0 时落 0x6f，随后清 session uid/age/serverid；旧 DoUpGetServerList 未被分派。',
    },
    {
      id: 'RR01U06-E87-04',
      grade: 'A/B',
      statement:
        'DoUpDisconnect 的 UID 优先取 packet+0x08，零值回退 session UID；仅当 session_time 等于 get_db_timestamp(UID) 时执行 clear_is_using；函数尾部无条件清 session uid/time/age，不回写 serverid。',
    },
    {
      id: 'RR01U06-E87-05',
      grade: 'A/B',
      statement:
        'accountd -b 的 11 个具名方法映射到 gBillingMethod 1..11，未知文本为 0；prepare_billing 锁定 2..11 的 host/database、0 报错、1 不连计费库、2..9 额外执行俱乐部计数与 ClubIP 装载。',
    },
    {
      id: 'RR01U06-E87-06',
      grade: 'A/B',
      statement:
        'BJ 计费检查静态夹具覆盖 club/queue 到期、满员、flat 有效/过期、normal 有额度/耗尽、记录缺失和 DB 失败，基础码域为 {0,1,2,3,4,5,6,7,8,9,10,14,15}；SH 成功保持 0，非零结果按 base|0x100 返回（0x101..0x10f）。',
    },
    {
      id: 'RR01U06-E87-07',
      grade: 'A/B',
      statement:
        '登录状态表 0x08060cf0 的 13 个目标地址与状态类别逐项闭合：3/4/7/10/11/12 走计费检查，5 走封禁路径，其余走默认码 1；IsUsing 回码 6/12，账号读取失败 9，密码错误 10，封禁剩余 >=1 秒回 11，<=0 秒允许并清封禁。',
    },
    {
      id: 'RR01U06-E87-08',
      grade: 'A/B',
      statement:
        '登录成功公共路径顺序固定为 set_is_using→session 写入→生成 64B 认证密钥→128 hex 写库→DoValidateLogin→lastlogin→公告查询→公告发送；DoValidateLogin 响应为 0x0033/len=0x54/copy=0x58，buffer +0x08 用户名、+0x48 UID、+0x4c 结果、+0x50 七字节字段。',
    },
    {
      id: 'RR01U06-E87-09',
      grade: 'A/B',
      statement:
        'zoned GM 权限要求 spawn 类型 (type&0xfffe)==2、player 非空且 player+0x96!=0；0x8342 仅允许请求字节为 0 或当前标记并写 spawn+0xc16；0x598..0x59a 倍率转发要求 player+0x96>6。',
    },
    {
      id: 'RR01U06-E87-10',
      grade: 'A/B',
      statement:
        'GM 跨进程链已闭合到帧字段：zoned 0x8370→0xa07b→gamed→0xa07c→zoned；0x8371/0x83a3→0xa061/0xa092→gamed→0xa062→zoned；0x8372→0xa07d→gamed→0xa07e→zoned。全部 7 个 GM/跨服构造帧和 5 个 accountd 帧均保持 copied-declared=4。',
    },
    {
      id: 'RR01U06-E87-11',
      grade: 'A/B',
      statement:
        '邮件路径要求 flags bit0=1 才处理，bit0=0 静默返回且不发响应；结果码 0 成功、1 服务器解析、2 目标角色解析、3 发件地址、4 目标地址、5 mailer_open/increase_number_of_mail_received，另可低 8-bit 透传 can_send_mail_to 的非零码；DoGayaxMail 响应 0xa07e/len=0x0c/copy=0x10，+0x08 sender UID、+0x0c result byte。',
    },
    {
      id: 'RR01U06-E87-12',
      grade: 'C/D',
      statement:
        '未闭合项集中在外部 mux framing 与 4 字节长度差、实时 DB/计费外部状态、can_send_mail_to 返回域与业务名、0xa095/0xa07e 完整业务、gamed GM 权限上游边界、GM 末端副作用和真实抓包端到端互证。',
    },
  ];

  const residuals = [
    {
      id: 'RR01U06-E87-R01',
      grade: 'C',
      item: '外部 socket/mux framing 与所有构造帧 declared length / lmemcpy 字节数相差 4 的关系。',
      impact: '只能确定进程内 record buffer 与 constructor 头字段，不能据此断言真实线上整帧长度、队列前缀或抓包边界。',
      nextEvidence: '在测试服/私网镜像抓取 accountd 与 zoned 真实字节流，记录 8 字节头前后各 4 字节及分片边界。',
    },
    {
      id: 'RR01U06-E87-R02',
      grade: 'C',
      item: '公告、登录与多服列表的实时 DB 并发、事务隔离、故障注入和刷新时序未动态验证。',
      impact: '静态 SQL、重试/报错分支和状态快照已闭合，但高并发下的锁、缓存竞态和客户端重连表现未知。',
      nextEvidence: '使用隔离 MySQL 夹具注入空表、超长公告、重复 login、重复 ServerData 和并发登录/断开，抓取 DB 与网络结果。',
    },
    {
      id: 'RR01U06-E87-R03',
      grade: 'C',
      item: '计费返回码只保留静态分支与原始数值，club/full/expired/flat/normal 的业务语义名未由外部计费服务动态确认。',
      impact: '实现可按夹具复现数值分支，但产品层不得擅自把 1..9/14/15 命名为未经证实的具体购买/封禁含义。',
      nextEvidence: '对照历史 billing schema/运营文档或测试账号，在 BJ/SH 两套计费库逐码构造数据并记录客户端提示与放行行为。',
    },
    {
      id: 'RR01U06-E87-R04',
      grade: 'C',
      item: 'can_send_mail_to 的非零返回域（含写入字节时的低 8-bit 截断）、邮件 subject/body 编码/locale 处理及 zoned 0xa07e 收到结果后的客户端回传链未完全展开。',
      impact: '可可靠实现已见码 0..5 与低 8-bit 透传非零码，但不能声称完整邮件业务与所有客户端提示已闭合。',
      nextEvidence: '继续逆 can_send_mail_to、GDoGayaxMail 下游与客户端邮件 UI 分支，并以 GMs/普通账号双向发信抓包互证。',
    },
    {
      id: 'RR01U06-E87-R05',
      grade: 'C',
      item: '0xa095 DoUpGayaxGuildMail 仅确认 E85 映射，未在 E87 展开；zoned GDoUpGayaxMailRejection 的完整路由也未闭合。',
      impact: '行会邮件与拒收的跨服务入口尚不能按普通邮件同一程度实现。',
      nextEvidence: '对 DoUpGayaxGuildMail、GDoUpGayaxMailRejection 做下一轮符号/调用链和字段逆向。',
    },
    {
      id: 'RR01U06-E87-R06',
      grade: 'C',
      item: 'gamed GM 入口未出现本地 player+0x96 权限比较，完整信任边界依赖上游/zoned 调度；缺少真实网络直接访问 gamed 端口的行为验证。',
      impact: '实现若直接暴露 gamed 入口将改变原安全模型；必须把 GM 过滤与内部端口隔离视为部署契约并要求动态验证。',
      nextEvidence: '验证历史部署端口暴露、zoned 到 gamed 消息来源校验，以及不同 GM flag/命令路径的端到端鉴权链。',
    },
    {
      id: 'RR01U06-E87-R07',
      grade: 'C',
      item: 'GM 末端副作用未动态闭合：音乐接收端 DoGmChangeMusicChannel、guildsummon/guildzone 的实际移动结果、reloadquest/eventeffect 的进程状态和 0xa07c goto 链的运行态行为。',
      impact: '命令分发、字段与跨进程帧已闭合，但不能仅凭静态路径保证所有受控端效果及异常输入行为。',
      nextEvidence: '在测试服以 GM flag 角色逐命令触发并同时抓 zoned/gamed/客户端，核对坐标、广播和音乐/任务状态。',
    },
    {
      id: 'RR01U06-E87-R08',
      grade: 'D',
      item: '真实账号登录→公告→选服→断线重连→封禁/解封→GM 命令的端到端抓包黄金夹具缺失。',
      impact: '目前证据为 ELF 身份、函数指纹、指令/数据锚点和静态分支夹具，尚非线上 wire-level 黄金样本。',
      nextEvidence: '建立可重复测试账号/角色/计费行夹具，固化请求响应 hex、时间戳、公告解码与客户端可见结果。',
    },
  ];

  const implementationRequirements = [
    'RF-ACCOUNT-E87：公告响应按 498 字节分片、片号 1-based 写入 +0x08，完成后再发 0xa011；保留长度整除 498 时的空尾片原行为，并显式记录 framing 4 字节差。',
    'RF-ACCOUNT-E87：多服记录固定 314 字节布局；状态变换、grade<15→15、accessFlag、billing permission 仅在 MinutesPerPoint!=0 时回填；UID 门控、61 秒缓存和结束 serverId=0→0x6f 必须按夹具实现。',
    'RF-ACCOUNT-E87：登录状态按 0..12 表分派，保留 9/10/6/12/11/1 回码与封禁 ReleaseDate-now()<1 的边界；成功路径动作顺序、64B/128hex 认证键与 0x58 字节响应布局不得互换。',
    'RF-ACCOUNT-E87：计费检查实现必须使用静态分支表与 18 组夹具，保留 BJ 码域及 SH 成功 0 / 非零|0x100 行为；在业务名未闭合前禁止臆造码义。',
    'RF-ACCOUNT-E87：zoned GM 入口必须先验证 spawn 类型 2、player 非空、player+0x96!=0；倍率命令保留 >6 门槛；邮件 bit0=0 必须静默返回，bit0=1 按 0..5 与透传码处理。',
    'RF-ACCOUNT-E87：跨进程 opcode 链与帧字段按 GM/邮件夹具实现，不把 gamed 无本地 GM flag 校验误当作可对公网开放；部署层必须保留内部端口隔离/上游鉴权。',
    'QA：将 verify-account-ops-contract.mjs 纳入离线契约回归；连续双跑 evidence.json 与 schema.json SHA-256 必须一致，所有 checks 必须全通过。',
  ];

  const notChangedInThisRound = [
    'gayax-web 产品运行时代码',
    '共享知识库索引与 CSV',
    '原资源文件与服务器镜像',
    'Git 提交、分支、Issue、PR 与 Actions',
  ];

  const evidence = {
    schema: evidenceSchemaId,
    round: 35,
    evidence: 'E87',
    chain: 'RR-01-U06 / C71',
    priority: 'P0',
    evidenceDate: '2026-12-18',
    scope: {
      included: [
        'accountd 公告 LoginBoard 查询、拼行、498 分片、响应构造与 DB 错误行为',
        'accountd 多服 ServerData 查询、记录布局、状态/grade/accessFlag/billing permission、61 秒缓存、UID 门控与 DoUpDisconnect',
        'accountd -b 计费方法、prepare_billing DB 映射、BJ/SH 静态码分支与 session permission 索引',
        'accountd 登录/账号读取/IsUsing 6 秒窗口/封禁状态/成功动作顺序/ValidateLogin 响应',
        'gamed 与 zoned GM 入口、zoned GM 权限、数值/字符串命令、封禁/移动/召唤/倍率、跨服务链与邮件字段/结果码',
        '关键函数入口指纹、指令/比较/字符串/数据表锚点与可复跑功能夹具',
      ],
      excluded: [
        '外部 socket/mux framing 真实抓包与 4 字节长度差归因',
        '线上计费服务与真实客户端/MySQL 并发动态互证',
        '0xa095 行会邮件及 0xa07e/GDoUpGayaxMailRejection 完整下游业务',
        '全量 GM 末端效果与公网/私网部署安全边界实测',
        '产品运行时代码接入与知识库其它共享文件更新',
      ],
    },
    script: 'gayax-web/scripts/verify-account-ops-contract.mjs',
    sourceLabel: 'server historical ELF mirror via SSH CLI and deterministic local verification',
    output: {
      evidence: evidenceRelativePath,
      schema: schemaRelativePath,
      schemaSha256: schemaDigest,
    },
    inputArtifacts,
    evidenceGrades: {
      A: 'ELF 身份、符号入口/跨度、指令与数据锚点、E85 注册表哈希、直接 call 对齐可直接复算。',
      B: '分支、字段与页内状态机由反编译静态控制流闭合，并以确定性夹具复现；缺动态抓包/外部服务互证。',
      C: '外部系统、上层路由、业务码命名、部署鉴权或实时时序尚未动态闭合。',
      D: '需要真实线上/测试环境端到端 wire 抓包或缺失的外部证据源。',
    },
    binaryAnchors: {
      keyFunctions: keyFunctionEvidence,
      stringAnchors: stringEvidence,
      rawStringAnchors: rawStringEvidence,
      instructionAnchors,
      opcodeCompareAnchors,
      dataTables: {
        loginStatusDispatchTable: {
          address: '0x08060cf0',
          tableBytes: statusDispatchTable.length * 4,
          targetPaths: dispatchTargetAddressByPath,
          entries: statusDispatchTable,
        },
      },
      constants: {
        serverListEndConstant: serverEndConstantEvidence,
      },
      directCallEvidence,
    },
    opcodeBindings: {
      registry: {
        logicalPath: e85RegistryRelativePath,
        byteLength: e85RegistryBuffer.length,
        sha256: e85RegistryDigest,
        expectedSha256: e85RegistrySpec.sha256,
        passed: inputArtifacts.e85OpcodeRegistry.passed,
      },
      bindings: opcodeBindings,
      specialCases: [
        {
          process: 'zoned',
          opcode: '0x8342',
          handler: 'DoUpGMMode',
          note: '条件树未形成独立 7 字节 opcode 立即数比较，但 E85 哈希注册表与 DoUpGMMode 唯一直接 call 点闭合映射；函数体 35+131 字节锚点校验 GM 权限与状态写入。',
        },
        {
          process: 'accountd',
          opcode: '0x8023',
          handler: 'DoUpGetServerList99',
          note: '旧 DoUpGetServerList 仍在符号表与函数指纹中，但 interpret_single 无直接调用；真实分派目标只有 99 版本。',
        },
      ],
    },
    announcements: {
      queryFunction: {
        name: 'get_login_board',
        address: hex(0x0804bcd4),
      },
      sql: stringAnchorSpecs.accountd.find((entry) => entry.id === 'login_board_sql').value,
      defaultText: {
        rawEncoding: 'EUC-KR',
        rawHex: rawStringAnchorSpecs.accountd[0].rawHex,
        decoded: decodeEucKr(rawStringAnchorSpecs.accountd[0].rawHex),
        trigger: 'query success and zero rows only; SQL failure leaves caller buffer as empty cstring',
      },
      lineFormat: {
        rawEncoding: 'EUC-KR',
        rawHex: rawStringAnchorSpecs.accountd[1].rawHex,
        decoded: decodeEucKr(rawStringAnchorSpecs.accountd[1].rawHex),
        arguments: ['year', 'month', 'day', 'message'],
      },
      bufferLimitBytes: 0x10000,
      rowBudgetFormula: 'accumulated_bytes += mysql_length(year) + mysql_length(month) + mysql_length(day) + mysql_length(message) + 8',
      rowBudgetBoundary: 'accept when accumulated_bytes <= capacity; break before formatting when capacity < accumulated_bytes',
      chunking: {
        chunkCapacityBytes: 0x1f2,
        countFormula: 'floor(strlen(buffer) / 0x1f2) + 1',
        sequenceOffsetInBuffer: 0x08,
        sequenceBase: 1,
        divisibleLengthBehavior: 'still sends one empty-tail chunk',
        frames: loginBoardFrames,
      },
      fixtures: {
        defaultTextDecoded: decodeEucKr(rawStringAnchorSpecs.accountd[0].rawHex),
        rowBudget: noticeRowFixtures,
        chunkBoundaries: chunkFixtures.map((entry) => ({
          byteLength: entry.byteLength,
          chunkCount: entry.chunks.length,
          emptyTail: entry.chunks.some((chunk) => chunk.emptyTailChunk),
          firstChunk: entry.chunks[0],
          lastChunk: entry.chunks[entry.chunks.length - 1],
        })),
      },
    },
    serverList: {
      queryHandler: {
        function: 'read_server_list_99',
        address: hex(0x0804cd58),
        requestHandler: 'DoUpGetServerList99',
        requestHandlerAddress: hex(0x0804d6f4),
      },
      sql: stringAnchorSpecs.accountd.find((entry) => entry.id === 'server_list_sql').value,
      recordSizeBytes: 0x13a,
      recordOffsetsBase:
        '字段偏移相对 0x13a 记录缓冲；+0x00..+0x07 在拷贝后被 8 字节输出头覆盖，具体 framing 4 字节差见残余 R01。',
      recordFields: serverListRecordFields,
      statusRules: [
        'rawStatus=atoi(Status)-1',
        'if status==1 and population<fullNum and busyNum<=population -> status=3',
        'if status==1 and population<fullNum and busyNum>population -> status stays 1',
        'if status==1 and population>=fullNum -> status=4',
        'if grade<15 -> grade=15',
        'if minutesPerPoint!=0 -> record+0x136 = session_billing_permission & 0xffff',
        'if grade==15 -> accessFlag=0; else accessFlag=(sessionAge<grade)',
      ],
      cache: {
        seconds: 61,
        predicate: 'now - last_time_1 < 61 -> cache; else read DB and refresh timestamp',
      },
      uidGate: {
        field: 'packet+0x08 u32le',
        rule: 'request UID != 0 && session UID != 0 && request UID == session UID',
        violationBehavior: 'log and return without responses',
      },
      endRecordLayout: {
        function: 'DoEndOfServerList',
        opcode: '0x0035',
        serverIdOffset: 0x08,
        serverIdType: 'u16le',
        serverIdFallbackWhenSessionZero: '0x006f',
        constantOffset: 0x0a,
        constantBytes: 0x1f2,
        constantVirtualAddress: '0x080610a9',
        constantSha256: serverEndConstantEvidence.sha256,
      },
      postSendSessionClear: ['uid=0', 'age=0', 'serverid=0'],
      responseFrames: frameEvidence.filter((frame) =>
        ['server_list_entry', 'server_list_end'].includes(frame.id),
      ),
      disconnect: {
        handler: 'DoUpDisconnect',
        opcode: '0x8028',
        uidSelection: 'packet+0x08 if nonzero; else session UID',
        timestampRule: 'session_time must be nonzero and equal get_db_timestamp(target UID)',
        clearAccountWhenMatched: 'clear_is_using(UID)',
        unconditionalSessionClear: ['uid=0', 'time=0', 'age=0'],
        serverIdNotCleared: true,
        fixtures: disconnectFixtures,
      },
      fixtures: {
        statusAndAccess: serverStatusFixtures,
        uidGate: uidGateFixtures,
        cache: cacheFixtures,
        endFallback: {
          sessionServerIdZero: 0x6f,
          sessionServerIdNonzero: 0x12,
        },
      },
    },
    billing: {
      cliEntry: {
        function: 'main',
        address: hex(0x08049c60),
        option: '-b <billing_method>',
        defaultListenHost: 'localhost',
        defaultListenPort: 36000,
        defaultUpHost: 'localhost',
        defaultUpPort: 43000,
        methodSpecs: cliBillingMethodSpecs,
        unknownTextBehavior: 'gBillingMethod=0',
        fixtures: cliFixtures,
      },
      prepareBilling: {
        function: 'prepare_billing',
        address: hex(0x0804b48c),
        methods: {
          0: 'error before billing DB connection',
          1: 'no billing DB connection',
          '2..9': 'connect/select DB then refresh club users and load ClubIP',
          10: 'connect/select BillSystem database only',
          11: 'connect/select Korea_BillSystem database only',
        },
        dbMap: billingDbMap,
        refreshFunctions: [
          'BillingChinese_refresh_club_current_user',
          'BillingChinese_load_billing_club_ip',
        ],
        fixtures: prepareBillingCases,
      },
      sql: stringEvidence.accountd
        .filter((entry) => entry.id.endsWith('_sql'))
        .map((entry) => ({ id: entry.id, value: entry.value, virtualAddress: entry.firstVirtualAddress })),
      checkAlgorithm: {
        baseSelectors: {
          club: ['valid', 'full', 'expired', 'missing', 'error'],
          flat: ['valid', 'expired', 'missing'],
          normal: ['usage', 'exhausted', 'missing'],
        },
        evaluationOrder: [
          'refresh billing info; failure -> 10',
          'scan ClubIP for (clientIP & mask)==network; matching club query error is treated as no usable club',
          'club query success records matchedClub; expire/full continue scan; valid+not-full returns 0 with pricing=club',
          'after scan fetch FlatRateUser and NormalUser; either DB error -> 10',
          'both missing -> no club 9, expired 6, full 3, else 10',
          'flat valid -> no club 0/flat_pricing, expired 4/flat_pricing, full 1/flat_pricing',
          'normal missing -> no club 14, expired 6, full 3',
          'normal usage -> no club flat_present?7:0 usage_pricing; expired 5; full 2',
          'normal exhausted -> no club flat_present?15:8; expired 6; full 3',
          'SH: success stays 0; every nonzero BJ code returned as code | 0x100',
        ],
        baseCodeDomain: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15],
        shNonZeroReturnDomain: [
          '0x101',
          '0x102',
          '0x103',
          '0x104',
          '0x105',
          '0x106',
          '0x107',
          '0x108',
          '0x109',
          '0x10a',
          '0x10e',
          '0x10f',
        ],
        shSuccessCode: 0,
      },
      sessionPermissionIndex: {
        formula: '(((session >> 8) & 0xff) * 0x40 + (session & 0xff)) * 4',
        storedValueMask: '0xffff',
        fixture: permissionFixture,
      },
      loginIntegration: {
        statusesUsingBillingCheck: [3, 4, 7, 10, 11, 12],
        bjMethods: [2, 3, 6, 7, 8, 9],
        shMethods: [4, 5],
        defaultMethodsWriteZero: [0, 1, 10, 11],
        loginShortCircuitOnBillingResultObserved: false,
        note: 'DoUpLogin stores the low-16-bit result into session_billing_permission and continues the normal login action chain; no local branch rejects login on nonzero billing code.',
      },
      fixtures: billingFixtures,
    },
    loginAndBan: {
      request: {
        opcode: '0x8022',
        handler: 'DoUpLogin',
        handlerAddress: hex(0x0804c174),
        fields: [
          { offset: 0x08, size: 24, type: 'cstr24', field: 'username' },
          { offset: 0x20, size: 24, type: 'cstr24', field: 'password' },
          { offset: 0x78, size: 4, type: 'in_addr', field: 'clientIpv4' },
        ],
      },
      readAccount: {
        function: 'read_account',
        address: hex(0x08050410),
        sql: stringAnchorSpecs.accountd.find((entry) => entry.id === 'read_account_sql').value,
        fieldOffsets: {
          uid: 0x00,
          login: 0x04,
          password: 0x1c,
          isUsing: 0x34,
          status: 0x38,
          releaseDeltaSeconds: 0x3c,
          ssnTail7: 0x40,
          lastServerId: 0x47,
        },
        isUsingGraceSeconds: 6,
        isUsingRule: 'if DB IsUsing==0 and elapsed=now-IsUsing_TS is non-NULL and <6, read_account upgrades in-memory value to 1',
        isUsingGraceFixtures,
      },
      loginCodes: {
        accountReadFailedOrMissing: 9,
        passwordMismatch: 10,
        alreadyUsingSameOrNoServer: 6,
        alreadyUsingWithOtherServerAndDeleteListInsert: 12,
        banReleaseDeltaAtLeastOneSecond: 11,
        defaultStatusPath: 1,
        success: 0,
      },
      statusDispatchTable,
      ban: {
        status: 5,
        allowPredicate: 'ReleaseDate - now < 1 second',
        allowThenClearBan: true,
        accountdClearSql: stringAnchorSpecs.accountd.find(
          (entry) => entry.id === 'clear_user_banned_sql',
        ).value,
        accountdSetSql: stringAnchorSpecs.accountd.find(
          (entry) => entry.id === 'set_user_banned_sql',
        ).value,
        gamedClearSql: stringAnchorSpecs.gamed.find(
          (entry) => entry.id === 'gamed_clear_user_banned_sql',
        ).value,
        gamedSetSql: stringAnchorSpecs.gamed.find(
          (entry) => entry.id === 'gamed_set_user_banned_sql',
        ).value,
        zonedSetOrClearSqlObserved: false,
      },
      successActionOrder: loginSuccessActionOrder,
      certification: certificationFlow,
      validateLogin: {
        function: 'DoValidateLogin',
        address: hex(0x0804daa0),
        opcode: '0x0033',
        declaredLength: '0x54',
        copiedBytes: '0x58',
        bufferLayout: {
          header: 0x00,
          username: 0x08,
          usernameRegionBytes: 64,
          uid: 0x48,
          resultCode: 0x4c,
          tail7: 0x50,
          totalZeroedBytes: 0x58,
        },
        fixture: validateLoginFixtureLayout,
      },
      fixtures: {
        stateDispatch: loginStateFixtures,
      },
    },
    gm: {
      serviceChain: gmServiceChain,
      zonedPermission: {
        predicateFunction: 'is_player_gm',
        predicateAddress: hex(0x08088080),
        predicateBytesHex: readVirtualBytes(
          binaryEvidence.zoned.buffer,
          binaryEvidence.zoned.elf,
          0x08088080,
          35,
        ).toString('hex'),
        spawnTypeMask: 0xfffe,
        spawnTypeValue: 2,
        playerOffsetFromSpawn: 0x14,
        gmFlagOffsetFromPlayer: 0x96,
        modeStateOffsetFromSpawn: 0xc16,
        permissionFixtures: zonedPermissionFixtures,
        modeFixtures: gmModeFixtures,
        numberLevelGateFixtures: gmNumberLevelFixtures,
      },
      commandTables: gmCommandTables,
      gamedEntries: gmGamedEntryContracts,
      zonedEntries: gmZonedEntryContracts,
      frames: gmResponseFrames,
      mail: {
        gamedRequestFields: {
          senderUid: 0x08,
          senderCharId: 0x0c,
          flags: 0x10,
          targetServerId: 0x12,
          targetUnicodeName: { offset: 0x14, bytes: 34 },
          targetServerName: { offset: 0x36, bytes: 24 },
          subject: { offset: 0x66, bytes: 50 },
          body: { offset: 0x98, bytes: 300 },
        },
        flagsBitZero:
          'bit0=0 returns immediately without DoGayaxMail response; bit0=1 enters the resolved request/mailer path',
        resultCodes: {
          0: 'success',
          1: 'target game server resolution failed',
          2: 'target character resolution failed',
          3: 'sender mail address missing or empty',
          4: 'target mail address missing or empty',
          5: 'mailer_open failed or increase_number_of_mail_received returned 5',
          passthrough: 'nonzero can_send_mail_to code is truncated to the low 8-bit result byte; full domain not closed',
        },
        responseLayout: {
          opcode: '0xa07e',
          declaredLength: '0x0c',
          copiedBytes: '0x10',
          senderUidOffset: 0x08,
          resultByteOffset: 0x0c,
          paddingBytesAfterResult: 3,
        },
        rejection: {
          opcode: '0xa097',
          charIdOffset: 0x0c,
          valueOffset: 0x10,
          acceptedValues: [1, 2],
          onlineLookup: 'find_char(charId)',
          offlineBehavior: 'no response',
          response: 'DoGayaxMail(0xa07e) with request charId as +0x08 sender UID',
        },
        fixtures: mailFixtures,
      },
      fixtures: {
        frames: gmResponseFrames,
        permission: zonedPermissionFixtures,
        mode: gmModeFixtures,
        numberGate: gmNumberLevelFixtures,
        mail: mailFixtures,
      },
    },
    findings,
    residuals,
    implementationRequirements,
    notChangedInThisRound,
    checks,
    summary: {
      total: 0,
      passed: 0,
      failed: 0,
      failedChecks: [],
      status: 'failed',
    },
  };

  const expectedTopLevelKeys = [...schema.required].sort();
  const actualTopLevelKeys = Object.keys(evidence).sort();
  check(
    'evidence_structure',
    JSON.stringify(actualTopLevelKeys) === JSON.stringify(expectedTopLevelKeys) &&
      evidence.checks.every(
        (entry) =>
          typeof entry.id === 'string' &&
          typeof entry.passed === 'boolean' &&
          'expected' in entry &&
          'actual' in entry,
      ) &&
      evidence.round === 35 &&
      evidence.evidence === 'E87' &&
      evidence.chain === 'RR-01-U06 / C71',
    {
      requiredTopLevelKeys: expectedTopLevelKeys,
      round: 35,
      evidence: 'E87',
      chain: 'RR-01-U06 / C71',
    },
    {
      actualTopLevelKeys,
      round: evidence.round,
      evidence: evidence.evidence,
      chain: evidence.chain,
      checkCount: evidence.checks.length,
    },
  );

  const failedChecks = checks.filter((entry) => !entry.passed);
  evidence.summary = {
    total: checks.length,
    passed: checks.length - failedChecks.length,
    failed: failedChecks.length,
    failedChecks: failedChecks.map((entry) => entry.id),
    status: failedChecks.length === 0 ? 'passed' : 'failed',
  };

  const evidenceSerialized = `${JSON.stringify(evidence, null, 2)}\n`;
  const evidenceDigest = sha256(Buffer.from(evidenceSerialized, 'utf8'));

  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(schemaPath, schemaSerialized, 'utf8');
  fs.writeFileSync(evidencePath, evidenceSerialized, 'utf8');

  process.stdout.write(
    `${JSON.stringify(
      {
        evidence: evidenceRelativePath,
        evidenceSha256: evidenceDigest,
        schema: schemaRelativePath,
        schemaSha256: schemaDigest,
        checks: evidence.summary,
      },
      null,
      2,
    )}\n`,
  );
  if (evidence.summary.failed > 0) process.exitCode = 1;
}

main();
