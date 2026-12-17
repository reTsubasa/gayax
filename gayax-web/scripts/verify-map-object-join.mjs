import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e88-map-object-join';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const evidenceRelativePath = `${outputDirectoryRelative}/evidence.json`;
const objectJoinRelativePath = `${outputDirectoryRelative}/object-spawn-join.json`;
const tobJoinRelativePath = `${outputDirectoryRelative}/tob-type4-join.json`;
const schemaRelativePath = `${outputDirectoryRelative}/schema.json`;

const clientRoot =
  process.env.GAYAX_E88_CLIENT_ROOT ||
  path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const clientBinaryPath =
  process.env.GAYAX_E88_CLIENT_BIN || path.join(clientRoot, 'gayax.bin');
const zonedPath =
  process.env.GAYAX_E88_ZONED_PATH ||
  path.join(
    os.tmpdir(),
    'gayax-re',
    'server',
    'home',
    'game',
    'newworld',
    'zoned',
    'zoned',
  );

const ROUND = 36;
const EVIDENCE_ID = 'E88';
const CHAIN = 'RR-07-U06 / C72';
const PRIORITY = 'P0';
const EVIDENCE_DATE = '2026-12-18';
const EVIDENCE_SCHEMA_ID = 'gayax-e88-map-object-join-evidence-v1';
const OBJECT_JOIN_SCHEMA_ID = 'gayax-e88-object-spawn-join-v1';
const TOB_JOIN_SCHEMA_ID = 'gayax-e88-tob-type4-join-v1';

const EXPECTED_TOB_AGGREGATE_SHA256 =
  'b64b6b42af72d857a8d8d8b3afe6d7ed2df0e54d1ea0a075837f5c5deff26ffa';

const INPUT_SPECS = Object.freeze({
  clientBinary: {
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  zoned: {
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  objectsJson: {
    logicalPath: 'gayax-web/imports/gayax-objects.json',
    bytes: 15_076_639,
    sha256: '1824ec66563bd57c6f783f5472a30922107ba42a85ec934b141d2b03be9369ca',
  },
  tobjectsJson: {
    logicalPath: 'gayax-web/imports/gayax-tobjects.json',
    bytes: 4_380_850,
    sha256: 'f7b6f3cd0d019fc69ddae9dce384cf9c586544f148bc77084286361a06f5560a',
  },
  environmentJson: {
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    bytes: 61_480_786,
    sha256: 'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  },
  sobjectGrs: {
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/sobject.grs',
    bytes: 1_981_568,
    sha256: '93048347b3ace4bbbb224bfa252860aeafed526587804f2f68d904225e7243ad',
  },
  sobjectDdsGrs: {
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/sobject_dds.grs',
    bytes: 2_691_463,
    sha256: 'bdb905fcbe9aabaa46f3338a66577f9cb7fe32f3f00c65f52a7137579989c360',
  },
  specialsGrs: {
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials.grs',
    bytes: 25_584_414,
    sha256: '2569d3d698ae8107ab9c2ea38aaf8c60a4a6e3d8caab65130a2de22cbfbf12f2',
  },
  specialsDdsGrs: {
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials_dds.grs',
    bytes: 16_400_597,
    sha256: 'cdf3abff6b319522380a5c0f59d261509473ac0b7be958f65ae0ed1df0ea580b',
  },
  specialsText: {
    logicalPath: 'gayax-web/imports/gayax-tobjects/text/specials/specials.txt',
    bytes: 2_706,
    sha256: 'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236',
  },
});

const SERVER_FUNCTION_SPECS = Object.freeze([
  ['read_objectbase_table', 0x08051ed8, 873, '3805cf2a344d85da9eea30a051f1dc43d8cdd5ad4bd7209cee612c20c2ba7a94'],
  ['read_objectspawn_table', 0x08058a58, 537, 'f8d8b148f21cb3100885867b68ede6790a8f732fba3eccfa19e4d0ead2b025a0'],
  ['tick_spawngroup_repop_check', 0x08061db4, 302, '977d43ad8c27dd13cb1f6e0f73e73a03844646783e8f3bff6c829d4d488febc5'],
  ['spawn_object_in_group', 0x0808bc9c, 579, '7b06889d427df242b87b4b1514c0f0a663efe80449ec8a659ac67294fc299a0b'],
  ['spawn_object_hook', 0x0808bee0, 457, '39ec399dfba6a8c67c281bac1339412a0b40c523f418f429f5e300a9fd9ce39a'],
  ['make_object', 0x080f9bb0, 696, '1477ec6729601442b760656e52a1cfb4f38de961c806d913951a93720678742a'],
  ['make_spawn_object', 0x0808aa4c, 575, '095c85ebb9e78421699bc619e04c0027147ef0b5991263167e8e003eb7483281'],
  ['add_object', 0x080f9810, 51, 'd507c41a90dd60512f920ed07c51f10d7c35ff3622cfa579011de4fa108a85bb'],
  ['add_spawn', 0x08088868, 130, '3bc85d5ed8cd8440a83d97a4f031aef6edd09b1f72e55a9a85a1b6b2fbc80c8b'],
  ['delete_spawn', 0x0808adc0, 217, '78bda09f674e1612edd209fc4c84b5771654b1086e7a391a093db86a22b4d016'],
  ['delete_object', 0x080f9844, 171, '9acb7987de0ca5838b896595b9aadf4153b5cf02c8df8e07dd1a87e5e0f793cd'],
  ['send_zone_spawn_single', 0x0808cda4, 2449, 'd2b944b24061a618db5a27fdb218e984b527726da0fa1fd4c0b0bb24300d3fbf'],
  ['DoZoneSpawn98', 0x0808de1c, 144, 'a2e060452fd2863f856b9102fecc1f91da075767b33575ceacee2b67e9b860d4'],
  ['despawn_object_announce', 0x0808c774, 114, 'a5e7a765b656a7cdde39119bd28f1d807bb353964c8f81b8f3703b0d48504d0f'],
  ['spawn_set_dirty_zonespawn', 0x080b4a50, 89, '3441470bd0d091799e5257082fc39f26f385ce866ed6e3b8e1e1322fdca27c2d'],
  ['process_event_cause_trigger_effect', 0x0806401c, 687, 'a9a3e0417cdecf10e0a50db65944cece73122be011a0d5c74b346227b7a3516d'],
  ['send_zone_despawn_to_visible', 0x0808dfcc, 265, 'd5e47c8ab068f4135f11f91d4fe692e77f8b05fd9d4d370511258f46ee857837'],
  ['spawn_gone_away_from_list', 0x0808feb4, 706, '4e0a464ee31b4ffde0aa48cd133d68d2145f4fb7ead72520def26313d570f907'],
]);

const SERVER_CALL_ANCHORS = Object.freeze([
  [0x0804c0f8, 0x08058a58, 'read_zone_data -> read_objectspawn_table'],
  [0x08062896, 0x08061db4, 'tick_update -> tick_spawngroup_repop_check'],
  [0x08061e8b, 0x0808bc9c, 'tick_spawngroup_repop_check -> spawn_object_in_group'],
  [0x0808bd38, 0x080f9bb0, 'spawn_object_in_group -> make_object'],
  [0x0808bd56, 0x080f9810, 'spawn_object_in_group -> add_object'],
  [0x0808bd6b, 0x0808aa4c, 'spawn_object_in_group -> make_spawn_object'],
  [0x0808bd84, 0x08088868, 'spawn_object_in_group -> add_spawn'],
  [0x0808bdde, 0x080b4a50, 'spawn_object_in_group -> spawn_set_dirty_zonespawn'],
  [0x0808be7a, 0x0808bee0, 'spawn_object_in_group -> spawn_object_hook'],
  [0x0808bed2, 0x0806401c, 'spawn_object_in_group -> process_event_cause_trigger_effect'],
  [0x0808bfab, 0x080f9e68, 'spawn_object_hook -> make_object_hook'],
  [0x0808c010, 0x080f9810, 'spawn_object_hook -> add_object'],
  [0x0808c025, 0x0808aa4c, 'spawn_object_hook -> make_spawn_object'],
  [0x0808c03e, 0x08088868, 'spawn_object_hook -> add_spawn'],
  [0x0808c09a, 0x080b4a50, 'spawn_object_hook -> spawn_set_dirty_zonespawn'],
  [0x0808d509, 0x08057c60, 'send_zone_spawn_single -> load_string_object'],
  [0x0808d72b, 0x0808de1c, 'send_zone_spawn_single -> DoZoneSpawn98'],
  [0x0808c79b, 0x0808dfcc, 'despawn_object_announce -> send_zone_despawn_to_visible'],
  [0x0808c7a9, 0x0808feb4, 'despawn_object_announce -> spawn_gone_away_from_list'],
  [0x0808c7bb, 0x08077888, 'despawn_object_announce -> session_clear_vis_dirty'],
  [0x0808c7c9, 0x0808adc0, 'despawn_object_announce -> delete_spawn'],
  [0x0808c7d7, 0x080f9844, 'despawn_object_announce -> delete_object'],
  [0x080b524f, 0x0808cda4, 'perform_sync_spawn -> send_zone_spawn_single'],
  [0x0808da0c, 0x0808cda4, 'send_zone_spawn_all -> send_zone_spawn_single'],
  [0x0808d7de, 0x0808cda4, 'send_all_spawn_in_zone -> send_zone_spawn_single'],
  [0x0808d925, 0x0808cda4, 'send_zone_spawn -> send_zone_spawn_single'],
]);

const CLIENT_FUNCTION_SPECS = Object.freeze([
  ['FUN_0045c380', 0x0045c380, 15_600, 'fa827ff92d7844de7d94a263f03c7b3710c2e23bdd3f6191870ac9aa245b48dc'],
  ['FUN_00446ec0', 0x00446ec0, 2_512, '1b12baa20ca5eba21fe0f900b900515c71a520f6be530c1e1e55daae34230723'],
  ['FUN_00408ed0', 0x00408ed0, 2_608, '4a4f810d7cd1f2c693603ada92e1320ff06c773bb9c29527588bd375fa910972'],
  ['FUN_0040b530', 0x0040b530, 336, '24f1870ece4c53d64d00f8faddb13cea4de3bd850b6e072ec227536fe4b7a713'],
  ['FUN_00432220', 0x00432220, 48, '5ae3fc6f876a95b8ae5e6417d78c2ad771b671a3450e7da04fc4326c2fcffb6a'],
  ['FUN_00422ba0', 0x00422ba0, 80, 'c4fa92466ea9bc8c105c0c9fcbc1498da6b4dc591c9198e5178706062e462ed7'],
  ['FUN_00422ac0', 0x00422ac0, 224, 'b8e77e3796b12b47e9b054c18d5cf8bcf16a8e7311eb84eb41233c6e44cbb557'],
  ['FUN_00422750', 0x00422750, 880, 'a19141ba049a842a9f2a207882d78bdaca77f9f2207b21adda6bd3310fdb2e9e'],
  ['FUN_0041cf10', 0x0041cf10, 816, '0711a1468acc45b464ac9fd2fec3e2bdfc6575516e23518a4ed0ddc28d819162'],
  ['FUN_0041bef0', 0x0041bef0, 992, '007498b36c4f31de0230d567aab914450058059e51ec7e176e91a1bf8c645c0d'],
  ['FUN_0040bef0', 0x0040bef0, 2_560, '3179f0a50aa9717aba56ca2fc528f457f1c03fdeeb82ce895955543dadf9d4f4'],
  ['FUN_00578720', 0x00578720, 3_184, 'b02704028db6c3f1ce7e741d9b37d12769fbb3fb90dade941fe6428329434453'],
  ['FUN_00578440', 0x00578440, 368, '1832bdc43c23e0d78e315bde482024912b740e7e949e8ab05713de03cf7f870d'],
  ['FUN_005834d0', 0x005834d0, 1_936, '3a9256b5dd7127a59992e3fe2228d9fd30d4d3df2338f080c7a47cd09793cbf8'],
  ['FUN_005843f0', 0x005843f0, 640, 'e78227625c1d054be7b8de16a9c658fb13c6334a0de1778c52b624d26763d05d'],
  ['FUN_005823b0', 0x005823b0, 480, 'acb26b7e7c8b372a5043e52d048586633a43dc39df27f7a60d0abb82efb6d428'],
  ['FUN_00584fd0', 0x00584fd0, 2_032, 'a40f871051ba4569262629c49e7820f8e6c0bbc7d42c200f62d9f08ab616d463'],
  ['FUN_0057cc70', 0x0057cc70, 832, '1ee133e0a93b04c4f59a3b591a3b9223ab1e8a654e76b05166a011e0ac61bb2a'],
  ['FUN_0057bd70', 0x0057bd70, 1_888, '102c8507c4934fd075c636b396b57a77f511ec41eb593aafb25bd5e6738ec4af'],
  ['FUN_0057bbe0', 0x0057bbe0, 400, '34d0f567cbf0e44fda7c41a34546816ce0cc2db8b3dae45f15908e958eee3136'],
  ['FUN_00424720', 0x00424720, 48, 'c948422c11a3991f0bee70b1333f2e04ce49810dca9a6791eb218497e96aa6da'],
  ['FUN_0057ac10', 0x0057ac10, 1_024, '63a8b56d4cab50acb785f965caf41952017fb4c9299af385ba0f5d705e620728'],
  ['FUN_00585f80', 0x00585f80, 160, '31217f92a6e06ac892fa1f590fc1704adf2d14af73c0ab2a6e0524406f998c5f'],
  ['FUN_00582f90', 0x00582f90, 656, '91b4bef0b1aa27de09214fc8cec83447cd39e8e2287a16ffa0da6ddf2c3f93a8'],
]);

const CLIENT_CALL_ANCHORS = Object.freeze([
  [0x0045f206, 0x00446ec0, 'FUN_0045c380 case 0x1b1 -> FUN_00446ec0'],
  [0x00446fa7, 0x00408ed0, 'FUN_00446ec0 -> FUN_00408ed0'],
  [0x0040b563, 0x00432220, 'FUN_0040b530 -> FUN_00432220'],
  [0x00432229, 0x00422ba0, 'FUN_00432220 -> FUN_00422ba0'],
  [0x0043223a, 0x00422ac0, 'FUN_00432220 -> FUN_00422ac0'],
  [0x00422b7e, 0x00422750, 'FUN_00422ac0 -> FUN_00422750'],
  [0x00422827, 0x0041cf10, 'FUN_00422750 -> FUN_0041cf10'],
  [0x00422944, 0x0041cf10, 'FUN_00422750 -> FUN_0041cf10'],
  [0x0040c602, 0x0040b530, 'FUN_0040bef0 visible path -> FUN_0040b530'],
  [0x005838e2, 0x005843f0, 'FUN_005834d0 case 4 -> FUN_005843f0'],
  [0x0058454a, 0x0041cf10, 'FUN_005843f0 -> FUN_0041cf10'],
  [0x0058246e, 0x0041cf10, 'FUN_005823b0 -> FUN_0041cf10'],
  [0x00585457, 0x005823b0, 'FUN_00584fd0 case 4 -> FUN_005823b0'],
  [0x0057cdb8, 0x00424720, 'FUN_0057cc70 -> FUN_00424720'],
  [0x0057ce87, 0x00424720, 'FUN_0057cc70 -> FUN_00424720'],
  [0x0057c19d, 0x0057bbe0, 'FUN_0057bd70 -> FUN_0057bbe0'],
  [0x0057c314, 0x0057bbe0, 'FUN_0057bd70 -> FUN_0057bbe0'],
  [0x0057bd54, 0x0057cc70, 'FUN_0057bbe0 -> FUN_0057cc70'],
  [0x0057adf3, 0x0057bd70, 'FUN_0057ac10 state 4 -> FUN_0057bd70'],
  [0x0057aeeb, 0x00582f90, 'FUN_0057ac10 -> FUN_00582f90'],
  [0x00585fa7, 0x00584fd0, 'FUN_00585f80 -> FUN_00584fd0'],
  [0x00583009, 0x00584fd0, 'FUN_00582f90 -> FUN_00584fd0'],
  [0x00578f51, 0x00578440, 'FUN_00578720 text loader call 1'],
  [0x00578f66, 0x00578440, 'FUN_00578720 text loader call 2'],
  [0x00578f7e, 0x00578440, 'FUN_00578720 text loader call 3'],
  [0x00578f96, 0x00578440, 'FUN_00578720 text loader call 4'],
  [0x00578fae, 0x00578440, 'FUN_00578720 text loader call 5'],
  [0x00578fc7, 0x00578440, 'FUN_00578720 text loader call 6'],
  [0x00578eca, 0x005785b0, 'FUN_00578720 resource loader call 1'],
  [0x00578edf, 0x005785b0, 'FUN_00578720 resource loader call 2'],
  [0x00578ef7, 0x005785b0, 'FUN_00578720 resource loader call 3'],
  [0x00578f0f, 0x005785b0, 'FUN_00578720 resource loader call 4'],
  [0x00578f27, 0x005785b0, 'FUN_00578720 resource loader call 5'],
  [0x00578f40, 0x005785b0, 'FUN_00578720 resource loader call 6'],
]);

const SERVER_STRING_ANCHORS = Object.freeze([
  {
    id: 'objectspawn_sql',
    virtualAddress: 0x08143240,
    value:
      'select distinct ObjectSpawnID, ObjectSpawn.SpawnGroupID, ObjectID, CastleId \t    from SpawnGroup left join ObjectSpawn on SpawnGroup.SpawnGroupID=ObjectSpawn.SpawnGroupID \t    where SpawnGroup.type=%d and ZoneID=%hu \t    order by ObjectSpawnID limit %d',
    sha256: '4ada0c9d90460177d47d54ae2b87482ab47896b8997f4a0a55ea2e1d5cb64042',
    referencedBy: ['read_objectspawn_table'],
  },
  {
    id: 'objectspawn_sql_error',
    virtualAddress: 0x0814333d,
    value: 'read_objectspawn_table() %s',
    sha256: 'd0bd2131e05947aa530f65ad8c93dbf140bdf19ab416f5c70c3ba9ac149d79ac',
    referencedBy: ['read_objectspawn_table'],
  },
  {
    id: 'objectspawn_invalid_castle',
    virtualAddress: 0x08143360,
    value: '<DBERR>read_objectspawn_table: invalid castle_id. set to 0.',
    sha256: 'e3651266ee4b702bbd379a04de91478b1ac00d7228ca41ae4a27553bcbe56466',
    referencedBy: ['read_objectspawn_table'],
  },
  {
    id: 'spawn_object_casl_success',
    virtualAddress: 0x0814caa0,
    value:
      'spawn_object_in_group: casl id %hu, hookpnt #%d, hook spawned successfully.',
    sha256: '82dc5f364e62fac9be91f45ec9e296a7c4cea26cb9d2a4736f1e7617c0288b2a',
    referencedBy: ['spawn_object_in_group'],
  },
  {
    id: 'spawn_object_casl_failed',
    virtualAddress: 0x0814cb00,
    value:
      '<CASTLE>spawn_object_in_group: casl id %hu, hookpnt #%d, spawning hook failed .',
    sha256: '4b3c5db4e8961bb463085d2db716f82ee7fa348de6939110876c6c86a63a1d82',
    referencedBy: ['spawn_object_in_group'],
  },
  {
    id: 'spawn_object_hook_not_found',
    virtualAddress: 0x0814cb60,
    value:
      '<CASTLE>spawn_object_hook: castle %d, serial %d, type_%d, point obj not found.',
    sha256: 'e8a9cff7ce59e68833550a08008a0a387924988d9b96f94ddd5a21d839494aff',
    referencedBy: ['spawn_object_hook'],
  },
  {
    id: 'make_spawn_object_malloc_error',
    virtualAddress: 0x0814c9e0,
    value: 'SYSERR: make_spawn_object: malloc error',
    sha256: '25112d1d21470c2c7e0fbd139db1f41c8334a5b7168dc80084fb6da64c61064c',
    referencedBy: ['make_spawn_object'],
  },
  {
    id: 'send_zone_spawn_session_missing',
    virtualAddress: 0x0814cc60,
    value: 'send_zone_spawn_single() session(0x%x) not found',
    sha256: 'e3932f44106aa5e01c064792a3f3a20017f8657ebbd4191cd3ba82b60a3c16d1',
    referencedBy: ['send_zone_spawn_single'],
  },
  {
    id: 'process_trigger_effect',
    virtualAddress: 0x08146040,
    value:
      'process_event_cause_trigger_effect( cause_type=%hu, arg=%lu,%lu triggers effect_id %hu.',
    sha256: '833127a886a24ecb4cd3a9252057de36f251959914b4354cfbdc83a25ece922d',
    referencedBy: ['process_event_cause_trigger_effect'],
  },
]);

const CLIENT_STRING_ANCHORS = Object.freeze([
  {
    id: 'sobject_grs',
    virtualAddress: 0x007fde80,
    value: '.\\resource\\sobject.grs',
    sha256: '5b1286113db3e97945a8b04fc1439582109ecaa9540750fff3d2dea8b4bdc7c7',
    referencedBy: ['FUN_0041bef0'],
  },
  {
    id: 'sobject_dds_grs',
    virtualAddress: 0x007fde64,
    value: '.\\resource\\sobject_dds.grs',
    sha256: '239c1ff4b7ad5cfc6c49f94f833e0112771a7683ed4318069f6b2ac56913fd49',
    referencedBy: ['FUN_0041bef0'],
  },
  {
    id: 'sobject_png_grs',
    virtualAddress: 0x007fde48,
    value: '.\\resource\\sobject_png.grs',
    sha256: '0413ce33a43058d1dfff029c13625aaecfdfae95b33c76c60915f3b05a90a997',
    referencedBy: ['FUN_0041bef0'],
  },
  {
    id: 'sobject_data_format',
    virtualAddress: 0x007fe428,
    value: 'data/sobject/%04d',
    sha256: 'cb7b2a43e18de242f507429dfeab76ac344f865c6fda214ccc44caf658bea910',
    referencedBy: ['FUN_00422ac0'],
  },
  {
    id: 'sobject_model_format',
    virtualAddress: 0x007fe43c,
    value: '/model/sobject/%04d',
    sha256: 'c9041321beed2f18622ea4839ad7a075460633f0a0d59bdc50461c5baf5b88f2',
    referencedBy: ['FUN_00422ac0'],
  },
  {
    id: 'sobject_texture_prefix',
    virtualAddress: 0x007fe22c,
    value: '/textures/sobject',
    sha256: '4f775f5351bc8b0d682012006a3983ea65822b9e99e02474d210052f05ab6d22',
    referencedBy: ['FUN_0041cf10'],
  },
  {
    id: 'nif_extension_format',
    virtualAddress: 0x007fe420,
    value: '%s.nif',
    sha256: 'd3cba9d7df689e94f51adb73305d985416ae234d4753225d12593b512181d815',
    referencedBy: ['FUN_00422750'],
  },
  {
    id: 'specials_text_disk_path',
    virtualAddress: 0x0080844c,
    value: 'Data/TObjects/specials/specials.txt',
    sha256: '7418926c613b1591c86a84a65cd33c713ea1721041368b64a8f52b4554eebe52',
    referencedBy: ['FUN_00578720'],
  },
  {
    id: 'specials_text_archive_path',
    virtualAddress: 0x0080851c,
    value: '/TObjects/specials/specials.txt',
    sha256: '0080504f284016cbd8698f20f3fe0de3d8a1a5ea96dd6fb5fc2e1d48f3805acc',
    referencedBy: ['FUN_00578720'],
  },
  {
    id: 'specials_model_format',
    virtualAddress: 0x00808e4c,
    value: 'data/tobjects/specials/%s',
    sha256: 'b8af410214d79cb2ac3dd6ee4bcc5cc8c49494b64e5720e2268adb8ecf8a5968',
    referencedBy: ['FUN_005843f0', 'FUN_005823b0'],
  },
  {
    id: 'specials_model_archive_format',
    virtualAddress: 0x00808e68,
    value: '/tobjects/specials/%s',
    sha256: '5c93aae207473938a74b1cce638906d149d607b1b76ac5361ba7462553fdf256',
    referencedBy: ['FUN_005843f0', 'FUN_005823b0'],
  },
  {
    id: 'tobjects_line_format',
    virtualAddress: 0x00808328,
    value: '%d %s %s %s',
    sha256: 'fc1d6e7dbc0b1fd792c149cc1e401733726585dfba1d1aa77f247923df4c91bf',
    referencedBy: ['FUN_00578440'],
  },
  {
    id: 'tobjects_ani_token',
    virtualAddress: 0x00808324,
    value: 'ani',
    sha256: '33dcc1a09b951976fcb010636d531d9fc7689968321123729bde92d05548fb4d',
    referencedBy: ['FUN_00578440'],
  },
  {
    id: 'tobjects_lang_token',
    virtualAddress: 0x0080831c,
    value: 'lang',
    sha256: '5cf7d7ec1cb5c221981f277051f7f82a82e155b53c76ab9b6f75fde9641f6fa0',
    referencedBy: ['FUN_00578440'],
  },
  {
    id: 'grass_detail_path',
    virtualAddress: 0x00808bc4,
    value: 'Data/zone/%03d/grass%04d%04d.raw',
    sha256: 'bb4a3c449a62b376b3fe01cc1e2c7f4d61f06c9b6b5812f11341e488d1d60544',
    referencedBy: ['FUN_0057bd70'],
  },
]);

const SERVER_INSTRUCTION_ANCHORS = Object.freeze([
  {
    id: 'make_object_size_0x54',
    virtualAddress: 0x080f9bd4,
    hex: '6a54',
    note: 'runtime object allocation size 0x54',
  },
  {
    id: 'runtime_object_model_0x1c',
    virtualAddress: 0x080f9c7a,
    hex: '668b40146689421c',
    note: 'objectbase model at +0x14 copied to runtime object +0x1c',
  },
  {
    id: 'runtime_object_height_0x1a',
    virtualAddress: 0x080f9c88,
    hex: '668b40166689421a',
    note: 'objectbase height at +0x16 copied to runtime object +0x1a',
  },
  {
    id: 'runtime_object_category_0x16',
    virtualAddress: 0x080f9c62,
    hex: '8a4018884216',
    note: 'objectbase category at +0x18 copied to runtime object +0x16',
  },
  {
    id: 'runtime_object_level_0x18',
    virtualAddress: 0x080f9cae,
    hex: '8a401a884218',
    note: 'objectbase level at +0x1a copied to runtime object +0x18',
  },
  {
    id: 'spawn_object_size_0x14d0',
    virtualAddress: 0x0808aaa3,
    hex: '68d0140000',
    note: 'spawn object allocation size 0x14d0',
  },
  {
    id: 'spawn_object_backref_0x14',
    virtualAddress: 0x0808aabb,
    hex: '894214',
    note: 'runtime object pointer stored at spawn +0x14',
  },
  {
    id: 'spawn_object_type_bits_0x10',
    virtualAddress: 0x0808aac1,
    hex: '668b420483e00183c81066894204',
    note: 'spawn type bitfield preserves bit0 and sets 0x10; sar 1 gives wire type 8',
  },
  {
    id: 'spawn_object_model_0x34',
    virtualAddress: 0x0808aaeb,
    hex: '8b45080fb7401c894234',
    note: 'runtime object model +0x1c copied to spawn +0x34',
  },
  {
    id: 'spawn_object_level_0x3c',
    virtualAddress: 0x0808aaf5,
    hex: '8b55fc8b45080fb6401889423c',
    note: 'runtime object level +0x18 copied to spawn +0x3c',
  },
  {
    id: 'spawn_group_record_stride_0x10',
    virtualAddress: 0x0808bcd2,
    hex: 'c1e1048b15b0993e088b033b440a04',
    note: 'objectspawn_table stride 0x10 and comparison against +4 SpawnGroupID',
  },
  {
    id: 'send_spawn_buffer_size_0x12c',
    virtualAddress: 0x0808ce0b,
    hex: '682c010000',
    note: 'local 300-byte spawn record cleared before fill',
  },
  {
    id: 'send_spawn_type_to_record_0x98',
    virtualAddress: 0x0808cec8,
    hex: '8b450c668b400466d1f89866898550ffffff',
    note: 'raw spawn type shifted right; [ebp-0xb0] is record +0x98 from base [ebp-0x148]',
  },
  {
    id: 'send_spawn_model_to_record_0x8e',
    virtualAddress: 0x0808d65f,
    hex: '8b450c668b403466898546ffffff',
    note: 'spawn +0x34 model copied to [ebp-0xba], record +0x8e from base [ebp-0x148]',
  },
  {
    id: 'zone_spawn_98_header_magic',
    virtualAddress: 0x0808de75,
    hex: '66c740048cb3',
    note: 'wire magic 0xb38c',
  },
  {
    id: 'zone_spawn_98_header_length',
    virtualAddress: 0x0808de7e,
    hex: '66c740062801',
    note: 'wire declared length 0x128',
  },
  {
    id: 'zone_spawn_98_header_opcode',
    virtualAddress: 0x0808de87,
    hex: '66c74008b101',
    note: 'wire opcode 0x01b1',
  },
]);

const CLIENT_INSTRUCTION_ANCHORS = Object.freeze([
  {
    id: 'wire_model_offset_0x8e',
    virtualAddress: 0x00446f2e,
    hex: '8bae8e0000006685ed',
    note: 'packet model at +0x8e zero guard',
  },
  {
    id: 'slot_model_offset_0xea',
    virtualAddress: 0x0044719d,
    hex: '66899408ea000000',
    note: 'wire model copied into state slot +0xea',
  },
  {
    id: 'visible_type_gate_8',
    virtualAddress: 0x0040b548,
    hex: '66837e0808',
    note: 'visible-object builder requires state slot +0x08 == 8',
  },
  {
    id: 'visible_slot_model_0xea',
    virtualAddress: 0x0040b55b,
    hex: '668bbeea000000',
    note: 'visible-object builder loads state slot model at +0xea',
  },
  {
    id: 'grass_family_write_0x8c',
    virtualAddress: 0x0057bd4e,
    hex: '88908c000000',
    note: 'loaded grass-family byte stored at object +0x8c',
  },
  {
    id: 'grass_family_guard_0x8d',
    virtualAddress: 0x0057cc7e,
    hex: '8a838d000000',
    note: 'separate object +0x8d initialized guard',
  },
  {
    id: 'grass_family_load_0x8c_a',
    virtualAddress: 0x0057cc95,
    hex: '0fbebb8c000000',
    note: 'signed family byte loaded from object +0x8c',
  },
  {
    id: 'grass_family_load_0x8c_b',
    virtualAddress: 0x0057cdb0,
    hex: '0fbe838c000000',
    note: 'second signed family byte load from object +0x8c',
  },
]);

const SPECIALS_TABLE_LAYOUT = Object.freeze([
  ['trees', 0x5e1c, 64],
  ['grass', 0x611c, 64],
  ['building', 0x641c, 150],
  ['objects', 0x6b24, 400],
  ['specials', 0x7de4, 150],
  ['noconvert', 0x84ec, 30],
]);

const CLIENT_TABLE_BASE_ANCHORS = Object.freeze([
  ['trees', 0x5e1c, [0x00578eb8]],
  ['grass', 0x611c, [0x00578ed3, 0x00578f5a]],
  ['building', 0x641c, [0x00578eeb, 0x00578f72]],
  ['objects', 0x6b24, [0x00578f03, 0x00578f8a]],
  ['specials', 0x7de4, [0x00578f1b, 0x00578fa2]],
  ['noconvert', 0x84ec, [0x00578f34, 0x00578fbb]],
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function sha256Text(text) {
  return sha256(Buffer.from(text, 'utf8'));
}

function byteLength(value) {
  return Buffer.byteLength(value);
}

function lineCount(value) {
  return value.length === 0 ? 0 : value.split('\n').length - 1;
}

function hex(address, width = 8) {
  return `0x${address.toString(16).padStart(width, '0')}`;
}

function keySortObject(object) {
  return Object.fromEntries(
    Object.entries(object).sort(([left], [right]) => {
      const leftNumber = Number(left);
      const rightNumber = Number(right);
      if (Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) {
        return leftNumber - rightNumber;
      }
      return left.localeCompare(right);
    }),
  );
}

function countBy(values) {
  const counts = {};
  for (const value of values) {
    const key = String(value);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return keySortObject(counts);
}

function uniqueSorted(values) {
  return [...new Set(values)].sort((left, right) => {
    if (typeof left === 'number' && typeof right === 'number') return left - right;
    return String(left).localeCompare(String(right));
  });
}

function readExpectedInput(spec, actualPath = path.join(projectRoot, spec.logicalPath)) {
  const buffer = fs.readFileSync(actualPath);
  return {
    buffer,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function parseElf32(buffer) {
  if (
    buffer.length < 52 ||
    buffer[0] !== 0x7f ||
    buffer[1] !== 0x45 ||
    buffer[2] !== 0x4c ||
    buffer[3] !== 0x46
  ) {
    throw new Error('zoned 不是 ELF 文件');
  }
  if (buffer[4] !== 1 || buffer[5] !== 1) {
    throw new Error('zoned 不是 ELF32 little-endian');
  }
  const machine = buffer.readUInt16LE(18);
  const type = buffer.readUInt16LE(16);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const segments = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    segments.push({
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      physicalAddress: buffer.readUInt32LE(offset + 12),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
      alignment: buffer.readUInt32LE(offset + 28),
    });
  }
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
      info: buffer.readUInt32LE(offset + 28),
      alignment: buffer.readUInt32LE(offset + 32),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNames = sections[sectionNameIndex];
  for (const section of sections) {
    const nameStart = sectionNames.fileOffset + section.nameOffset;
    section.name = buffer
      .subarray(nameStart, buffer.indexOf(0, nameStart))
      .toString('latin1');
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  for (
    let index = 0;
    index < Math.floor(symbolSection.size / symbolSection.entrySize);
    index += 1
  ) {
    const offset = symbolSection.fileOffset + index * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    if (!nameOffset) continue;
    const nameStart = stringSection.fileOffset + nameOffset;
    const name = buffer
      .subarray(nameStart, buffer.indexOf(0, nameStart))
      .toString('latin1');
    const info = buffer.readUInt8(offset + 12);
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    if ((info & 15) === 2 && value) {
      symbols.push({ name, value, size });
    }
  }
  const loadSegments = segments.filter((segment) => segment.type === 1);
  const imageBase = Math.min(...loadSegments.map((segment) => segment.virtualAddress));
  const mapVirtual = (virtualAddress, length = 1) => {
    const segment = loadSegments.find(
      (candidate) =>
        virtualAddress >= candidate.virtualAddress &&
        virtualAddress + length <= candidate.virtualAddress + candidate.fileSize,
    );
    if (!segment) {
      throw new Error(`ELF VA 0x${virtualAddress.toString(16)} 不在可映射 LOAD 区`);
    }
    return segment.fileOffset + (virtualAddress - segment.virtualAddress);
  };
  return {
    type,
    machine,
    imageBase,
    segments,
    loadSegments,
    sections,
    symbolSection,
    symbols,
    symbolByName: new Map(symbols.map((symbol) => [symbol.name, symbol])),
    mapVirtual,
  };
}

function parsePe32(buffer) {
  if (buffer[0] !== 0x4d || buffer[1] !== 0x5a) {
    throw new Error('gayax.bin 缺少 MZ 头');
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.subarray(peOffset, peOffset + 4).toString('latin1') !== 'PE\0\0') {
    throw new Error('gayax.bin 缺少 PE 签名');
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeaderOffset = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalHeaderOffset);
  const imageBase = buffer.readUInt32LE(optionalHeaderOffset + 28);
  const sectionTableOffset = peOffset + 24 + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    sections.push({
      name: buffer.subarray(offset, offset + 8).toString('latin1').replace(/\0.*$/, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  const mapVirtual = (virtualAddress, length = 1) => {
    const rva = virtualAddress - imageBase;
    const section = sections.find(
      (candidate) =>
        rva >= candidate.virtualAddress &&
        rva + length <= candidate.virtualAddress + candidate.rawSize,
    );
    if (!section) {
      throw new Error(`PE VA 0x${virtualAddress.toString(16)} 不在原始节区`);
    }
    return section.rawOffset + (rva - section.virtualAddress);
  };
  return {
    peOffset,
    machine,
    optionalHeaderSize,
    magic,
    imageBase,
    sections,
    mapVirtual,
  };
}

function readCStringAt(buffer, mapVirtual, virtualAddress) {
  const start = mapVirtual(virtualAddress, 1);
  const end = buffer.indexOf(0, start);
  if (end < 0) {
    throw new Error(`VA 0x${virtualAddress.toString(16)} 字符串未终止`);
  }
  return buffer.subarray(start, end);
}

function verifyDirectCall(buffer, mapVirtual, fromAddress, expectedTarget) {
  const offset = mapVirtual(fromAddress, 5);
  const opcode = buffer.readUInt8(offset);
  const displacement = buffer.readInt32LE(offset + 1);
  const actualTarget = (fromAddress + 5 + displacement) >>> 0;
  return {
    fromAddress: hex(fromAddress),
    expectedTargetAddress: hex(expectedTarget),
    actualTargetAddress: hex(actualTarget),
    opcode: hex(opcode, 2),
    passed: opcode === 0xe8 && actualTarget === expectedTarget,
  };
}

function verifyInstructionHex(buffer, mapVirtual, spec) {
  const expected = Buffer.from(spec.hex, 'hex');
  const offset = mapVirtual(spec.virtualAddress, expected.length);
  const actual = buffer.subarray(offset, offset + expected.length);
  return {
    id: spec.id,
    virtualAddress: hex(spec.virtualAddress),
    expectedHex: spec.hex,
    actualHex: actual.toString('hex'),
    note: spec.note,
    passed: actual.equals(expected),
  };
}

function verifyStringAnchor(buffer, mapVirtual, spec) {
  const bytes = readCStringAt(buffer, mapVirtual, spec.virtualAddress);
  const actualSha256 = sha256(bytes);
  const value = bytes.toString('latin1');
  return {
    id: spec.id,
    virtualAddress: hex(spec.virtualAddress),
    value,
    bytes: bytes.length,
    sha256: actualSha256,
    passed:
      value === spec.value &&
      actualSha256 === spec.sha256 &&
      bytes.length === Buffer.byteLength(spec.value, 'latin1'),
  };
}

function findAddressReference(buffer, mapVirtual, fromAddress, size, targetAddress) {
  const expected = Buffer.alloc(4);
  expected.writeUInt32LE(targetAddress);
  const start = mapVirtual(fromAddress, size);
  const page = buffer.subarray(start, start + size);
  const occurrences = [];
  let cursor = 0;
  while (true) {
    const found = page.indexOf(expected, cursor);
    if (found < 0) break;
    occurrences.push(hex(fromAddress + found));
    cursor = found + 1;
  }
  return occurrences;
}

function parseGrsPackage(filePath, expectedRoot, expectedVersion, expectedCount) {
  const buffer = fs.readFileSync(filePath);
  const { index } = readGrsFile(filePath);
  const keyStream = createKeyStream();
  const entries = [];
  let doubleXorIdentity = true;
  for (const entry of index.entries) {
    const stored = buffer.subarray(entry.offset, entry.offset + entry.size);
    const decoded = decodeGrsResource(buffer, index, entry, keyStream);
    if (!decoded.equals(stored)) doubleXorIdentity = false;
    entries.push({
      name: entry.name,
      storedSize: entry.storedSize,
      size: entry.size,
      offset: entry.offset,
      timestamp: entry.timestamp,
      sha256: sha256(decoded),
      data: decoded,
    });
  }
  return {
    buffer,
    bytes: buffer.length,
    sha256: sha256(buffer),
    version: index.version,
    root: index.root,
    entryCount: index.entries.length,
    entries,
    doubleXorIdentity,
    structuralPassed:
      index.version === expectedVersion &&
      index.root === expectedRoot &&
      index.entries.length === expectedCount &&
      doubleXorIdentity,
  };
}

function extensionOf(name) {
  const match = /\.([^.]+)$/.exec(name);
  return match ? match[1].toLowerCase() : '';
}

function parseNifHeader(data) {
  const header = data.subarray(0, 128).toString('latin1');
  const signature =
    header.match(/^(NetImmerse File Format|Gamebryo File Format)/)?.[1] ?? null;
  const version = header.match(/Version\s+([0-9.]+)/)?.[1] ?? null;
  return { signature, version };
}

function extractDdsReferences(data) {
  const latin1 = data.toString('latin1');
  return [...latin1.matchAll(/[A-Za-z0-9_./\\()\-]+\.dds/gi)].map(
    (match) => match[0],
  );
}

function parseObjectsArchive(archive) {
  const objects = [...archive.objects];
  const objectSpawns = [...archive.objectSpawns].sort(
    (left, right) => left.ObjectSpawnId - right.ObjectSpawnId,
  );
  const spawnGroups = [...archive.spawnGroups];
  const objectsById = new Map();
  for (const object of objects) objectsById.set(object.ObjectId, object);
  const spawnGroupsById = new Map();
  for (const group of spawnGroups) spawnGroupsById.set(group.SpawnGroupID, group);
  return {
    objects,
    objectsById,
    objectSpawns,
    spawnGroups,
    spawnGroupsById,
  };
}

function buildObjectJoin(archive, context) {
  const { objects, objectsById, objectSpawns, spawnGroups, spawnGroupsById } =
    parseObjectsArchive(archive);
  const categoryLabels = archive.enums.objectCategory;
  const spawnGroupTypeLabels = archive.enums.spawnGroupType;
  const categoryLabel = (category) =>
    Number.isInteger(category) && category >= 1
      ? categoryLabels[category - 1] ?? null
      : null;
  const spawnGroupTypeLabel = (type) =>
    Number.isInteger(type) && type >= 1
      ? spawnGroupTypeLabels[type - 1] ?? null
      : null;

  const objectSpawnIdCounts = countBy(objectSpawns.map((row) => row.ObjectSpawnId));
  const spawnGroupReferenceCounts = countBy(
    objectSpawns.map((row) => row.SpawnGroupId),
  );
  const duplicateObjectSpawnIds = Object.entries(objectSpawnIdCounts)
    .filter(([, count]) => count > 1)
    .map(([id, count]) => ({ ObjectSpawnId: Number(id), count }));
  const duplicateReferencedSpawnGroups = Object.entries(spawnGroupReferenceCounts)
    .filter(([, count]) => count > 1)
    .map(([id, count]) => ({ SpawnGroupId: Number(id), count }));

  const rows = objectSpawns.map((row) => {
    const object =
      row.objectLookupStatus === 'matched'
        ? row.object ?? objectsById.get(row.ObjectId) ?? null
        : objectsById.get(row.ObjectId) ?? null;
    const spawnGroup =
      row.spawnGroupLookupStatus === 'matched'
        ? row.spawnGroup ?? spawnGroupsById.get(row.SpawnGroupId) ?? null
        : spawnGroupsById.get(row.SpawnGroupId) ?? null;
    const objectLookupStatus = object ? 'matched' : 'missing';
    const spawnGroupLookupStatus = spawnGroup ? 'matched' : 'missing';
    const fullyMatched =
      objectLookupStatus === 'matched' && spawnGroupLookupStatus === 'matched';
    const spawnGroupType = spawnGroup?.type ?? null;
    const inSpawnGroupType8Join =
      fullyMatched && spawnGroupType === 8;
    const objectCategory =
      object && Number.isInteger(object.category) ? object.category : null;
    const objectCategoryLabel =
      object?.categoryLabel ?? categoryLabel(objectCategory);
    const modelId =
      object && Number.isInteger(object.model) ? object.model : null;
    const castleHookCandidate =
      inSpawnGroupType8Join &&
      row.CastleId !== 0 &&
      objectCategory === 3;
    let notConsumedReason = null;
    if (objectLookupStatus !== 'matched') {
      notConsumedReason = 'missing_object';
    } else if (spawnGroupLookupStatus !== 'matched') {
      notConsumedReason = 'missing_spawn_group';
    } else if (spawnGroupType !== 8) {
      notConsumedReason = 'spawn_group_type_not_8';
    }
    return {
      ObjectSpawnId: row.ObjectSpawnId,
      SpawnGroupId: row.SpawnGroupId,
      ObjectId: row.ObjectId,
      CastleId: row.CastleId,
      objectLookupStatus,
      spawnGroupLookupStatus,
      fullyMatched,
      inSpawnGroupType8Join,
      notConsumedReason,
      zoneId: spawnGroup?.ZoneID ?? null,
      spawnGroupType,
      spawnGroupTypeLabel:
        spawnGroup?.typeLabel ?? spawnGroupTypeLabel(spawnGroupType),
      objectModelId: modelId,
      spawnObjectModelId: inSpawnGroupType8Join ? modelId : null,
      sobjectNif: inSpawnGroupType8Join && modelId !== null
        ? `${String(modelId).padStart(4, '0')}.NIF`
        : null,
      objectCategory,
      objectCategoryLabel,
      objectNameText: object?.nameText ?? null,
      castleHookCandidate,
      spawnGroup: spawnGroup
        ? {
            x: spawnGroup.x,
            y: spawnGroup.y,
            z: spawnGroup.z,
            radius: spawnGroup.radius,
            respawnsec: spawnGroup.respawnsec,
            heading: spawnGroup.heading,
          }
        : null,
    };
  });

  const type8Rows = rows.filter((row) => row.inSpawnGroupType8Join);
  const type2Rows = rows.filter(
    (row) =>
      row.fullyMatched &&
      row.spawnGroupType !== undefined &&
      row.spawnGroupType !== 8,
  );
  const missingObjectRows = rows.filter(
    (row) => row.objectLookupStatus === 'missing',
  );
  const missingSpawnGroupRows = rows.filter(
    (row) => row.spawnGroupLookupStatus === 'missing',
  );
  const nonzeroCastleRows = rows.filter((row) => row.CastleId !== 0);
  const castleHookCandidateRows = rows.filter((row) => row.castleHookCandidate);
  const type8SpawnGroupIds = new Set(type8Rows.map((row) => row.SpawnGroupId));
  const spawnGroupsWithType8 = spawnGroups.filter((group) => group.type === 8);
  const spawnGroupType8WithoutObjectSpawn = spawnGroupsWithType8
    .filter((group) => !type8SpawnGroupIds.has(group.SpawnGroupID))
    .map((group) => group.SpawnGroupID);
  const type8RowsWithMissingModelAsset = type8Rows.filter(
    (row) =>
      row.spawnObjectModelId === null ||
      !context.sobjectNifNames.has(row.sobjectNif.toUpperCase()),
  );
  const objectModelCounts = countBy(objects.map((object) => object.model));
  const objectSpawnModelCounts = countBy(
    type8Rows.map((row) => row.spawnObjectModelId),
  );
  const objectBaseModels = uniqueSorted(objects.map((object) => object.model));
  const type8Models = uniqueSorted(type8Rows.map((row) => row.spawnObjectModelId));
  const objectBaseModelsWithoutSobjectNif = objectBaseModels.filter(
    (model) =>
      !context.sobjectNifNames.has(`${String(model).padStart(4, '0')}.NIF`),
  );
  const unreferencedSobjectNifs = [...context.sobjectNifNames]
    .map((upperName) =>
      context.sobjectNifEntriesByUpperName.get(upperName)?.name.replace(/^\//, ''),
    )
    .filter((name) => {
      const model = Number.parseInt(name, 10);
      return !type8Models.includes(model);
    })
    .sort();

  const summary = {
    objectRows: objects.length,
    uniqueObjectIds: uniqueSorted(objects.map((object) => object.ObjectId)).length,
    objectModelCounts,
    objectSpawnRows: objectSpawns.length,
    uniqueObjectSpawnIds: Object.keys(objectSpawnIdCounts).length,
    duplicateObjectSpawnIds,
    objectSpawnMatchedObjectRows: rows.filter(
      (row) => row.objectLookupStatus === 'matched',
    ).length,
    objectSpawnMissingObjectRows: missingObjectRows.length,
    objectSpawnMatchedSpawnGroupRows: rows.filter(
      (row) => row.spawnGroupLookupStatus === 'matched',
    ).length,
    objectSpawnMissingSpawnGroupRows: missingSpawnGroupRows.length,
    objectSpawnFullyMatchedRows: rows.filter((row) => row.fullyMatched).length,
    duplicateReferencedSpawnGroups,
    spawnGroupRows: spawnGroups.length,
    uniqueSpawnGroupIds: spawnGroupsById.size,
    spawnGroupTypeCounts: countBy(spawnGroups.map((group) => group.type)),
    spawnGroupTypeLabelCounts: countBy(
      spawnGroups.map((group) => group.typeLabel),
    ),
    referencedSpawnGroupRows: Object.keys(spawnGroupReferenceCounts).length,
    spawnObjectJoinRows: type8Rows.length,
    spawnObjectJoinUniqueSpawnGroups: type8SpawnGroupIds.size,
    spawnObjectJoinMatchedRows: type8Rows.length,
    spawnObjectJoinMissingModelAssets: type8RowsWithMissingModelAsset.length,
    spawnGroupType8Rows: spawnGroupsWithType8.length,
    spawnGroupType8WithoutObjectSpawn,
    otherMatchedGroupTypeRows: type2Rows.length,
    nonzeroCastleRows: nonzeroCastleRows.length,
    castleHookCandidateRows: castleHookCandidateRows.length,
    objectBaseModels,
    type8UsedModels: type8Models,
    objectSpawnModelCounts,
    objectBaseModelsWithoutSobjectNif,
    unreferencedSobjectNifs,
  };

  const contract = {
    serverQuery: {
      function: 'read_objectspawn_table',
      address: hex(0x08058a58),
      sql: SERVER_STRING_ANCHORS.find((entry) => entry.id === 'objectspawn_sql').value,
      literalSpawnGroupType: 8,
      rowStride: 0x10,
      rowLayout: [
        { offset: 0x00, size: 4, type: 'u32le', field: 'ObjectSpawnID' },
        { offset: 0x04, size: 4, type: 'u32le', field: 'SpawnGroupID' },
        { offset: 0x08, size: 4, type: 'u32le', field: 'ObjectID' },
        { offset: 0x0c, size: 2, type: 'u16le', field: 'CastleId' },
      ],
      castleIdNormalization:
        'nonzero CastleId -> is_valid_castleid(); invalid value logged and replaced by 0 before row store',
      runtimeConsumer: 'tick_spawngroup_repop_check -> spawn_object_in_group scans the loaded type-8 table by SpawnGroupID',
    },
    joinRules: [
      {
        from: 'SpawnGroup.SpawnGroupID',
        to: 'ObjectSpawn.SpawnGroupID',
        kind: 'numeric-exact',
        consumerGate: 'SpawnGroup.type == 8',
      },
      {
        from: 'ObjectSpawn.ObjectID',
        to: 'Object.ObjectId',
        kind: 'numeric-exact',
        loadedTable: 'read_objectbase_table / objectbase_table',
      },
      {
        from: 'Object.model',
        to: 'Resource/sobject.grs:/%04d.NIF',
        kind: 'numeric-zero-padded-model-id',
        transport:
          'runtime object +0x1c -> spawn object +0x34 -> wire record +0x8e -> client state slot +0xea',
      },
    ],
    objectSpawnToTobType4: {
      established: false,
      joinKey: null,
    },
    objectSpawnToTobType4Boundary:
      'ObjectSpawn/Object.model is a server SPAWN_OBJECT binding to sobject.grs; .tob type4.id is a client static specials.txt index to specials.grs. No numeric, name, or asset join is established.',
    clientSobjectResolution: {
      opcode: '0x01b1',
      dispatch:
        'FUN_0045c380 case 0x1b1 -> FUN_00446ec0 -> FUN_00408ed0; wire model +0x8e -> state slot +0xea -> FUN_0040b530 (type==8) -> FUN_00432220',
      modelIdGate: {
        normalizer: 'FUN_00422ba0',
        caller: 'FUN_00432220',
        acceptanceRule: 'normalizedModelId < 300',
        resourceLookupRule:
          'FUN_00432220 passes the original model id to FUN_00422ac0; FUN_00422ac0 builds /model/sobject/%04d from the original id and appends .nif',
      },
      fixture1012: {
        rawModelId: 1012,
        normalizedModelId: 112,
        acceptedBy300Gate: true,
        expectedResourceBase: '/model/sobject/1012',
        expectedArchiveEntry: '/1012.NIF',
        archiveContainsEntry: false,
        correction:
          '1012 is not rejected by normalization (112 < 300); it fails because the original-id lookup /1012.NIF is absent from sobject.grs.',
      },
    },
    lifecycle: {
      selectedSpawnGroupType: 8,
      createOrder: [
        'tick_update 0x08062868',
        'tick_spawngroup_repop_check 0x08061db4',
        'spawn_object_in_group 0x0808bc9c',
        'object_id2idx 0x08088338',
        'make_object 0x080f9bb0',
        'add_object 0x080f9810',
        'make_spawn_object 0x0808aa4c',
        'add_spawn 0x08088868',
        'spawn_set_dirty_zonespawn 0x080b4a50',
        'process_event_cause_trigger_effect 0x0806401c',
      ],
      failureCleanup: {
        makeSpawnObjectNull: ['delete_object(runtimeObject)'],
        addSpawnNotOne: ['free(spawnObject)', 'delete_object(runtimeObject)'],
      },
      castleHookBranch: {
        predicate:
          'runtime object CastleId != 0 && category (runtime +0x16, database value) == 3 (hookpnt) && find_castle(CastleId) != null && matching point entry',
        call: 'spawn_object_hook(5, castleId, hookPointIndex, byteFromCastle+8, 0)',
        innerOrder: [
          'object_id2idx(0x186a4)',
          'find_object(castleId*100 + hookPointIndex + 0x14)',
          'make_object_hook',
          'copy coordinates from found point object +0x30..+0x3f',
          'add_object',
          'make_spawn_object',
          'add_spawn',
          'spawn_set_dirty_zonespawn',
        ],
      },
      despawn: {
        entry: 'despawn_object_announce 0x0808c774',
        order: [
          'send_zone_despawn_to_visible 0x0808dfcc',
          'spawn_gone_away_from_list 0x0808feb4',
          'session_clear_vis_dirty 0x08077888',
          'delete_spawn 0x0808adc0',
          'delete_object 0x080f9844',
        ],
        observedAdditionalCallers: [
          'tick_object_door_manage',
          'tick_object_barrier_manage',
          'process_gathering_result',
          'interpret_and_execute_eventeffect',
          'change_castle_nation',
        ],
      },
      visibleSend: {
        entry: 'send_zone_spawn_single 0x0808cda4',
        callers: [
          ['perform_sync_spawn', 0x080b524f],
          ['send_zone_spawn_all', 0x0808da0c],
          ['send_all_spawn_in_zone', 0x0808d7de],
          ['send_zone_spawn', 0x0808d925],
        ],
        builder:
          'clears 0x12c-byte local record; writes runtime model to record +0x8e and normalized type to +0x98; calls DoZoneSpawn98',
        frame: 'DoZoneSpawn98 copies 0x12c bytes to output+4 then overwrites wire header magic/length/opcode/timecode',
      },
      runtimeObjectLayout: {
        allocationBytes: 0x54,
        fields: [
          { offset: 0x00, size: 4, type: 'u32', field: 'runtimeObjectId' },
          { offset: 0x04, size: 4, type: 'u32', field: 'objectbaseIndex' },
          { offset: 0x08, size: 4, type: 'u32', field: 'ObjectId' },
          { offset: 0x0c, size: 4, type: 'u32', field: 'SpawnGroupID' },
          { offset: 0x10, size: 4, type: 'u32', field: 'nameStringId' },
          { offset: 0x14, size: 2, type: 'u16', field: 'CastleId' },
          { offset: 0x16, size: 1, type: 'u8', field: 'category' },
          { offset: 0x17, size: 1, type: 'u8', field: 'attribute' },
          { offset: 0x18, size: 1, type: 'u8', field: 'level' },
          { offset: 0x1a, size: 2, type: 'u16', field: 'height' },
          { offset: 0x1c, size: 2, type: 'u16', field: 'model' },
          { offset: 0x24, size: 4, type: 'u32', field: 'hp' },
          { offset: 0x28, size: 4, type: 'u32', field: 'count' },
          { offset: 0x30, size: 4, type: 'f32', field: 'x' },
          { offset: 0x34, size: 4, type: 'f32', field: 'y' },
          { offset: 0x38, size: 4, type: 'f32', field: 'z' },
          { offset: 0x3c, size: 4, type: 'f32', field: 'orientation' },
          { offset: 0x48, size: 4, type: 'u32', field: 'need_artid' },
          { offset: 0x4c, size: 1, type: 'u8', field: 'RegenRate' },
        ],
        correction:
          'model is at +0x1c (from Object.model +0x14); +0x1a is height. Previous summary text that placed model at +0x1a was incorrect.',
      },
      spawnObjectLayout: {
        allocationBytes: 0x14d0,
        knownFields: [
          { offset: 0x04, size: 2, type: 'u16', field: 'typeBits', valueRule: '(old & 1) | 0x10' },
          { offset: 0x06, size: 2, type: 'u16', field: 'runtimeCategory' },
          { offset: 0x10, size: 4, type: 'u32', field: 'runtimeObjectId' },
          { offset: 0x14, size: 4, type: 'ptr', field: 'runtimeObject' },
          { offset: 0x2c, size: 4, type: 'u32', field: 'category' },
          { offset: 0x34, size: 4, type: 'u32', field: 'model' },
          { offset: 0x3c, size: 4, type: 'u32', field: 'level' },
          { offset: 0x40, size: 4, type: 'u32', field: 'hp' },
          { offset: 0x9c, size: 4, type: 'u32', field: 'hp' },
          { offset: 0xa8, size: 4, type: 'u32', field: 'hp' },
          { offset: 0x154, size: 4, type: 'f32', field: 'x' },
          { offset: 0x158, size: 4, type: 'f32', field: 'y' },
          { offset: 0x15c, size: 4, type: 'f32', field: 'z' },
          { offset: 0x160, size: 4, type: 'u32', field: 'orientationAsCopied' },
        ],
      },
      wireSpawnRecord: {
        declaredLength: 0x128,
        totalWireBytes: 0x12c,
        header: [
          { offset: 0x00, size: 2, type: 'u16le', field: 'magic', value: '0xb38c' },
          { offset: 0x02, size: 2, type: 'u16le', field: 'length', value: '0x128' },
          { offset: 0x04, size: 2, type: 'u16le', field: 'opcode', value: '0x01b1' },
          { offset: 0x06, size: 2, type: 'u16le', field: 'timecode' },
        ],
        knownPayloadFields: [
          { offset: 0x8e, size: 2, type: 'u16le', field: 'model', source: 'spawn+0x34' },
          { offset: 0x98, size: 2, type: 'u16le', field: 'type', source: 'spawn type bits >> 1 for 0x10 -> 8' },
        ],
        typeNormalization: [
          { rawTypeBits: 0x16, wireType: 1 },
          { rawTypeBits: 0x18, wireType: 2 },
          { rawTypeBits: 0x10, wireType: 8 },
        ],
      },
    },
  };

  const anomalies = {
    missingObjectRows,
    missingSpawnGroupRows,
    nonSpawnGroupType8Rows: type2Rows,
    nonzeroCastleRows,
    castleHookCandidateRows,
    objectBaseModelsWithoutSobjectNif,
    spawnGroupType8WithoutObjectSpawn,
    sobjectTextureReferences: context.sobjectAudit?.anomalies ?? null,
  };

  return {
    schema: OBJECT_JOIN_SCHEMA_ID,
    round: ROUND,
    evidence: EVIDENCE_ID,
    source: {
      input: INPUT_SPECS.objectsJson.logicalPath,
      inputSha256: context.inputHashes.objectsJson,
      originalSource: archive.source,
      boundary: archive.evidence?.joinBoundary ?? null,
    },
    resources: context.sobjectAudit,
    contract,
    summary,
    anomalies,
    rows,
  };
}

function grsPackageMetadata(pkg) {
  return {
    bytes: pkg.bytes,
    sha256: pkg.sha256,
    version: pkg.version,
    root: pkg.root,
    entryCount: pkg.entryCount,
    decodedBytes: pkg.entries.reduce((total, entry) => total + entry.size, 0),
    extensionCounts: countBy(pkg.entries.map((entry) => extensionOf(entry.name))),
    doubleXorIdentity: pkg.doubleXorIdentity,
    structuralPassed: pkg.structuralPassed,
  };
}

function basenameUpper(value) {
  return value
    .replace(/\\/g, '/')
    .replace(/^.*\//, '')
    .toUpperCase();
}

function buildSobjectAudit(parsedSobject, parsedDds) {
  const nifEntries = parsedSobject.entries.filter(
    (entry) => extensionOf(entry.name) === 'nif',
  );
  const ddsEntries = parsedDds.entries.filter(
    (entry) => extensionOf(entry.name) === 'dds',
  );
  const ddsByUpperName = new Map(
    ddsEntries.map((entry) => [basenameUpper(entry.name), entry]),
  );
  const referencesByNif = [];
  const allOccurrences = [];
  const versionCounts = {};

  for (const entry of nifEntries) {
    const header = parseNifHeader(entry.data);
    const versionKey = `${header.signature ?? 'invalid'} / ${header.version ?? 'invalid'}`;
    versionCounts[versionKey] = (versionCounts[versionKey] ?? 0) + 1;
    const modelBase = entry.name
      .replace(/^\/+/, '')
      .replace(/\.[^.]+$/, '')
      .toUpperCase();
    const rawReferences = extractDdsReferences(entry.data);
    const occurrences = rawReferences.map((reference) => {
      const normalizedReference = basenameUpper(reference);
      const target = ddsByUpperName.get(normalizedReference) ?? null;
      const row = {
        nif: entry.name,
        reference,
        normalizedReference,
        resolved: target !== null,
        targetEntry: target?.name ?? null,
        targetSha256: target?.sha256 ?? null,
        sameModelPrefix: normalizedReference.startsWith(`${modelBase}_`),
      };
      allOccurrences.push(row);
      return row;
    });
    referencesByNif.push({
      nif: entry.name,
      sha256: entry.sha256,
      header,
      references: occurrences,
      uniqueReferences: uniqueSorted(
        occurrences.map((occurrence) => occurrence.normalizedReference),
      ),
    });
  }

  const referenceCounts = new Map();
  for (const occurrence of allOccurrences) {
    const key = `${occurrence.nif.toUpperCase()}|${occurrence.normalizedReference}`;
    const existing = referenceCounts.get(key) ?? {
      nif: occurrence.nif,
      reference: occurrence.normalizedReference,
      occurrences: 0,
    };
    existing.occurrences += 1;
    referenceCounts.set(key, existing);
  }

  const duplicateReferences = [...referenceCounts.values()]
    .filter((entry) => entry.occurrences > 1)
    .sort(
      (left, right) =>
        left.nif.localeCompare(right.nif) ||
        left.reference.localeCompare(right.reference),
    );
  const crossModelReferences = uniqueSorted(
    allOccurrences
      .filter((occurrence) => !occurrence.sameModelPrefix)
      .map((occurrence) => `${occurrence.nif}=>${occurrence.normalizedReference}`),
  ).map((value) => {
    const [nif, reference] = value.split('=>');
    const modelBase = nif
      .replace(/^\/+/, '')
      .replace(/\.[^.]+$/, '')
      .toUpperCase();
    return {
      nif,
      reference,
      expectedPrefix: `${modelBase}_`,
    };
  });
  const missingDdsReferences = uniqueSorted(
    allOccurrences
      .filter((occurrence) => !occurrence.resolved)
      .map((occurrence) => `${occurrence.nif}=>${occurrence.normalizedReference}`),
  );
  const referencedDdsNames = new Set(
    allOccurrences.map((occurrence) => occurrence.normalizedReference),
  );
  const unreferencedDds = ddsEntries
    .filter((entry) => !referencedDdsNames.has(basenameUpper(entry.name)))
    .map((entry) => entry.name)
    .sort();
  const nifsWithoutDdsReferences = referencesByNif
    .filter((entry) => entry.references.length === 0)
    .map((entry) => entry.nif);
  const allNifHeadersValid = nifEntries.every((entry) => {
    const header = parseNifHeader(entry.data);
    return (
      (header.signature === 'NetImmerse File Format' ||
        header.signature === 'Gamebryo File Format') &&
      header.version === '4.2.1.0'
    );
  });

  const anomalies = {
    crossModelReferences,
    duplicateReferences,
    nifsWithoutDdsReferences,
    unreferencedDds,
    missingDdsReferences,
  };

  return {
    package: grsPackageMetadata(parsedSobject),
    texturesPackage: grsPackageMetadata(parsedDds),
    nifCount: nifEntries.length,
    ddsCount: ddsEntries.length,
    nifVersionCounts: keySortObject(versionCounts),
    allNifHeadersValid,
    referenceOccurrences: allOccurrences.length,
    uniqueReferenceCount: referencedDdsNames.size,
    referencesByNif,
    anomalies,
    anomaliesPassed:
      allOccurrences.length === 62 &&
      referencedDdsNames.size === 60 &&
      crossModelReferences.length === 1 &&
      crossModelReferences[0]?.nif === '/1002.NIF' &&
      crossModelReferences[0]?.reference === '1001_02.DDS' &&
      duplicateReferences.length === 1 &&
      duplicateReferences[0]?.nif === '/1004.NIF' &&
      duplicateReferences[0]?.reference === '1004_01.DDS' &&
      duplicateReferences[0]?.occurrences === 2 &&
      nifsWithoutDdsReferences.length === 1 &&
      nifsWithoutDdsReferences[0] === '/1007.NIF' &&
      unreferencedDds.length === 2 &&
      unreferencedDds[0] === '/1004_02.dds' &&
      unreferencedDds[1] === '/1007_00.dds' &&
      missingDdsReferences.length === 0,
  };
}

function buildSpecialsResourceAudit(
  parsedSpecials,
  parsedSpecialsDds,
  specialsTextBuffer,
) {
  const nifEntries = parsedSpecials.entries.filter(
    (entry) => extensionOf(entry.name) === 'nif',
  );
  const ddsEntries = parsedSpecialsDds.entries.filter(
    (entry) => extensionOf(entry.name) === 'dds',
  );
  const ddsNames = new Set(ddsEntries.map((entry) => basenameUpper(entry.name)));
  const textEntry = parsedSpecials.entries.find(
    (entry) =>
      extensionOf(entry.name) === 'txt' &&
      entry.name.replace(/^\/+/, '').toLowerCase() === 'specials.txt',
  );
  const nifReferences = [];
  const unresolvedReferences = [];
  const referencedDdsNames = new Set();
  const versionCounts = {};

  for (const entry of nifEntries) {
    const header = parseNifHeader(entry.data);
    const versionKey = `${header.signature ?? 'invalid'} / ${header.version ?? 'invalid'}`;
    versionCounts[versionKey] = (versionCounts[versionKey] ?? 0) + 1;
    for (const reference of extractDdsReferences(entry.data)) {
      const normalized = basenameUpper(reference);
      const resolved = ddsNames.has(normalized);
      referencedDdsNames.add(normalized);
      const row = {
        nif: entry.name,
        reference,
        normalizedReference: normalized,
        resolved,
      };
      nifReferences.push(row);
      if (!resolved) unresolvedReferences.push(row);
    }
  }

  const allNifHeadersValid = nifEntries.every((entry) => {
    const header = parseNifHeader(entry.data);
    return (
      (header.signature === 'NetImmerse File Format' ||
        header.signature === 'Gamebryo File Format') &&
      header.version === '4.2.1.0'
    );
  });

  return {
    package: grsPackageMetadata(parsedSpecials),
    texturesPackage: grsPackageMetadata(parsedSpecialsDds),
    nifCount: nifEntries.length,
    ddsCount: ddsEntries.length,
    nifVersionCounts: keySortObject(versionCounts),
    allNifHeadersValid,
    embeddedSpecialsText: {
      entryName: textEntry?.name ?? null,
      bytes: textEntry?.size ?? null,
      sha256: textEntry?.sha256 ?? null,
      matchesExternalSpecialTxt:
        textEntry !== undefined &&
        textEntry.data.equals(specialsTextBuffer),
    },
    nifDdsReferenceOccurrences: nifReferences.length,
    nifDdsUniqueReferenceCount: referencedDdsNames.size,
    unresolvedNifDdsReferences: unresolvedReferences,
    unreferencedDdsCount: ddsEntries.filter(
      (entry) => !referencedDdsNames.has(basenameUpper(entry.name)),
    ).length,
    structuralPassed:
      parsedSpecials.bytes === INPUT_SPECS.specialsGrs.bytes &&
      parsedSpecials.sha256 === INPUT_SPECS.specialsGrs.sha256 &&
      parsedSpecials.version === 0 &&
      parsedSpecials.root === '/tobjects/specials' &&
      parsedSpecials.entryCount === 191 &&
      nifEntries.length === 190 &&
      parsedSpecialsDds.bytes === INPUT_SPECS.specialsDdsGrs.bytes &&
      parsedSpecialsDds.sha256 === INPUT_SPECS.specialsDdsGrs.sha256 &&
      parsedSpecialsDds.version === 0 &&
      parsedSpecialsDds.root === '/textures/specials' &&
      parsedSpecialsDds.entryCount === 618 &&
      ddsEntries.length === 618 &&
      parsedSpecials.doubleXorIdentity &&
      parsedSpecialsDds.doubleXorIdentity,
  };
}

function parseSpecialsTable(textBuffer, specialsEntries) {
  const text = textBuffer.toString('latin1');
  const lines = text.split(/\r?\n/);
  const nifEntries = specialsEntries.filter(
    (entry) => extensionOf(entry.name) === 'nif',
  );
  const nifByUpperName = new Map(
    nifEntries.map((entry) => [
      entry.name.replace(/^\/+/, '').toUpperCase(),
      entry,
    ]),
  );
  const nifExactNames = new Set(
    nifEntries.map((entry) => entry.name.replace(/^\/+/, '')),
  );
  const records = [];
  const commentLines = [];
  const blankLines = [];
  const invalidLines = [];

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const rawLine = lines[index];
    const trimmed = rawLine.trim();
    if (trimmed.length === 0) {
      blankLines.push(lineNumber);
      continue;
    }
    if (trimmed.startsWith('#')) {
      commentLines.push({ line: lineNumber, text: trimmed });
      continue;
    }
    const tokens = trimmed.split(/\s+/);
    if (tokens.length < 2 || !/^\d+$/.test(tokens[0])) {
      invalidLines.push({ line: lineNumber, text: trimmed });
      continue;
    }
    const id = Number.parseInt(tokens[0], 10);
    const name = tokens[1];
    const trailingTokens = tokens.slice(2);
    const archiveEntry = nifByUpperName.get(name.toUpperCase()) ?? null;
    const fourthToken = trailingTokens[1] ?? null;
    records.push({
      line: lineNumber,
      id,
      name,
      animationFlag: trailingTokens[0] ?? null,
      trailingTokens,
      exactLanguageToken: fourthToken === 'lang',
      nonMatchingFourthToken: fourthToken !== null && fourthToken !== 'lang',
      missingFourthToken: fourthToken === null,
      languageFlag:
        fourthToken === null ? null : fourthToken === 'lang',
      languageFlagStatus:
        fourthToken === null
          ? 'c-residual-stack-not-determined'
          : fourthToken === 'lang'
            ? 'exact-lang-token'
            : 'explicit-non-lang-token',
      archiveEntryName: archiveEntry?.name ?? null,
      archiveEntrySha256: archiveEntry?.sha256 ?? null,
      archiveMatchCaseInsensitive: archiveEntry !== null,
      archiveMatchExactCase: nifExactNames.has(name),
      archiveNifHeader:
        archiveEntry === null ? null : parseNifHeader(archiveEntry.data),
    });
  }

  const firstFourthTokenId =
    records.find((record) => !record.missingFourthToken)?.id ?? null;
  const usedArchiveNames = new Set(
    records.map((record) => record.archiveEntryName).filter(Boolean),
  );
  const earlyMissingFourthTokenIds = records
    .filter(
      (record) =>
        record.missingFourthToken &&
        firstFourthTokenId !== null &&
        record.id < firstFourthTokenId,
    )
    .map((record) => record.id);
  const laterMissingFourthTokenIds = records
    .filter(
      (record) =>
        record.missingFourthToken &&
        firstFourthTokenId !== null &&
        record.id > firstFourthTokenId,
    )
    .map((record) => record.id);

  return {
    rawBytes: textBuffer.length,
    rawSha256: sha256(textBuffer),
    logicalLineCount: lines.length,
    recordCount: records.length,
    commentLines,
    blankLines,
    invalidLines,
    ids: records.map((record) => record.id),
    idsContiguousFromZero: records.every((record, index) => record.id === index),
    duplicateIds: Object.entries(countBy(records.map((record) => record.id)))
      .filter(([, count]) => count > 1)
      .map(([id]) => Number(id)),
    duplicateNames: Object.entries(countBy(records.map((record) => record.name)))
      .filter(([, count]) => count > 1)
      .map(([name]) => name),
    animationFlagCounts: countBy(
      records.map((record) => record.animationFlag ?? 'missing'),
    ),
    exactLanguageTokenIds: records
      .filter((record) => record.exactLanguageToken)
      .map((record) => record.id),
    nonMatchingFourthTokenRecords: records
      .filter((record) => record.nonMatchingFourthToken)
      .map((record) => ({ id: record.id, token: record.trailingTokens[1] })),
    missingFourthTokenIds: records
      .filter((record) => record.missingFourthToken)
      .map((record) => record.id),
    firstFourthTokenId,
    earlyMissingFourthTokenIds,
    laterMissingFourthTokenIds,
    caseInsensitiveMatchCount: records.filter(
      (record) => record.archiveMatchCaseInsensitive,
    ).length,
    exactCaseMatchCount: records.filter(
      (record) => record.archiveMatchExactCase,
    ).length,
    caseOnlyMismatchIds: records
      .filter(
        (record) =>
          record.archiveMatchCaseInsensitive &&
          !record.archiveMatchExactCase,
      )
      .map((record) => record.id),
    unreferencedArchiveNifs: nifEntries
      .filter((entry) => !usedArchiveNames.has(entry.name))
      .map((entry) => entry.name)
      .sort(),
    records,
  };
}

function compareRawTobRecord(expected, actual) {
  if (
    expected.recordIndex !== actual.recordIndex ||
    expected.type !== actual.type ||
    (expected.raw !== undefined &&
      (expected.id !== actual.id || expected.flags !== actual.flags))
  ) {
    return false;
  }
  if (expected.rawHex !== undefined && actual.rawHex !== undefined) {
    return expected.rawHex === actual.rawHex;
  }
  if (expected.raw === undefined || actual.raw === undefined) return false;
  for (const key of [
    'clientWorldX',
    'clientWorldY',
    'elevation',
    'transformA',
    'transformB',
    'boundExtent',
  ]) {
    if (expected.raw[key] !== actual.raw[key]) return false;
  }
  return true;
}

function parseTobSource(environment) {
  const directoryPath = path.join(
    projectRoot,
    'gayax-web',
    'imports',
    'gayax-client',
    'map',
    'tob',
  );
  const directoryNames = fs
    .readdirSync(directoryPath)
    .filter((name) => name.toLowerCase().endsWith('.tob'))
    .sort();
  const environmentFiles = [...environment.inputs.tobFiles].sort(
    (left, right) => left.sourceZoneId - right.sourceZoneId,
  );
  const expectedNames = environmentFiles
    .map((entry) => path.posix.basename(entry.path))
    .sort();
  const files = [];
  const allRecords = [];
  const aggregateLines = [];
  const zoneDataBySourceZone = new Map();

  for (const expected of environmentFiles) {
    const basename = path.posix.basename(expected.path);
    const actualPath = path.join(directoryPath, basename);
    const buffer = fs.readFileSync(actualPath);
    const actualSha256 = sha256(buffer);
    if (buffer.length % 32 !== 0) {
      throw new Error(`${expected.path} 字节数不是 32 的整数倍`);
    }
    const recordCount = buffer.length / 32;
    const records = [];
    for (let index = 0; index < recordCount; index += 1) {
      const offset = index * 32;
      const record = {
        sourceZoneId: expected.sourceZoneId,
        sourceFile: expected.path,
        recordIndex: index,
        type: buffer.readUInt32LE(offset),
        id: buffer.readUInt16LE(offset + 4),
        flags: buffer.readUInt16LE(offset + 6),
        rawHex: buffer.subarray(offset, offset + 32).toString('hex'),
        raw: {
          clientWorldX: buffer.readFloatLE(offset + 8),
          clientWorldY: buffer.readFloatLE(offset + 12),
          elevation: buffer.readFloatLE(offset + 16),
          transformA: buffer.readFloatLE(offset + 20),
          transformB: buffer.readFloatLE(offset + 24),
          boundExtent: buffer.readFloatLE(offset + 28),
        },
      };
      records.push(record);
      allRecords.push(record);
    }
    const typeCounts = countBy(records.map((record) => record.type));
    const meta = {
      sourceZoneId: expected.sourceZoneId,
      path: expected.path,
      basename,
      bytes: buffer.length,
      sha256: actualSha256,
      recordCount,
      typeCounts,
      expected: {
        bytes: expected.bytes,
        sha256: expected.sha256,
        recordCount: expected.recordCount,
        typeCounts: expected.typeCounts,
      },
      passed:
        buffer.length === expected.bytes &&
        actualSha256 === expected.sha256 &&
        recordCount === expected.recordCount &&
        JSON.stringify(typeCounts) === JSON.stringify(expected.typeCounts),
    };
    files.push(meta);
    aggregateLines.push(`${expected.path}\t${buffer.length}\t${actualSha256}\n`);
    zoneDataBySourceZone.set(expected.sourceZoneId, { meta, records, buffer });
  }

  const aggregateText = aggregateLines.join('');
  const aggregateSha256 = sha256(Buffer.from(aggregateText, 'utf8'));
  const rawLayoutMismatches = [];
  const rawLayoutZoneKeys = Object.keys(
    environment.rawLayoutsBySourceZone ?? {},
  ).sort((left, right) => Number(left) - Number(right));
  const parsedZoneKeys = files.map((entry) => String(entry.sourceZoneId)).sort(
    (left, right) => Number(left) - Number(right),
  );
  if (JSON.stringify(rawLayoutZoneKeys) !== JSON.stringify(parsedZoneKeys)) {
    rawLayoutMismatches.push({
      field: 'rawLayoutsBySourceZone.keys',
      expected: parsedZoneKeys,
      actual: rawLayoutZoneKeys,
    });
  }
  let comparedRecordCount = 0;
  for (const meta of files) {
    const rawZone = environment.rawLayoutsBySourceZone[String(meta.sourceZoneId)];
    const parsedZone = zoneDataBySourceZone.get(meta.sourceZoneId);
    if (!rawZone) continue;
    if (
      rawZone.sourceFile !== meta.path ||
      rawZone.bytes !== meta.bytes ||
      rawZone.sha256 !== meta.sha256 ||
      rawZone.recordCount !== meta.recordCount ||
      JSON.stringify(rawZone.typeCounts) !== JSON.stringify(meta.typeCounts)
    ) {
      rawLayoutMismatches.push({
        sourceZoneId: meta.sourceZoneId,
        field: 'zone-metadata',
      });
    }
    if (rawZone.records.length !== parsedZone.records.length) {
      rawLayoutMismatches.push({
        sourceZoneId: meta.sourceZoneId,
        field: 'record-count',
      });
      continue;
    }
    for (let index = 0; index < parsedZone.records.length; index += 1) {
      comparedRecordCount += 1;
      const expected = rawZone.records[index];
      const actual = parsedZone.records[index];
      if (!compareRawTobRecord(expected, actual)) {
        rawLayoutMismatches.push({
          sourceZoneId: meta.sourceZoneId,
          recordIndex: index,
          field: 'record',
        });
      }
    }
  }

  const typeCounts = countBy(allRecords.map((record) => record.type));
  const type4Records = allRecords.filter((record) => record.type === 4);
  const type4SourceZoneIds = uniqueSorted(
    type4Records.map((record) => record.sourceZoneId),
  );

  return {
    files,
    records: allRecords,
    recordsByKey: new Map(
      allRecords.map((record) => [
        `${record.sourceZoneId}:${record.recordIndex}`,
        record,
      ]),
    ),
    summary: {
      fileCount: files.length,
      bytes: files.reduce((total, file) => total + file.bytes, 0),
      recordCount: allRecords.length,
      recordBytes: 32,
      typeCounts,
      type4RecordCount: type4Records.length,
      type4SourceZoneCount: type4SourceZoneIds.length,
      type4SourceZoneIds,
    },
    directory: {
      relativePath: 'gayax-web/imports/gayax-client/map/tob',
      directoryFileNames: directoryNames,
      environmentFileNames: expectedNames,
      exactFileSetMatch:
        JSON.stringify(directoryNames) === JSON.stringify(expectedNames),
    },
    aggregateIdentity: {
      format: 'path\\tbytes\\tsha256\\n (UTF-8, sorted by sourceZoneId)',
      bytes: Buffer.byteLength(aggregateText, 'utf8'),
      sha256: aggregateSha256,
      expectedSha256: EXPECTED_TOB_AGGREGATE_SHA256,
      passed: aggregateSha256 === EXPECTED_TOB_AGGREGATE_SHA256,
    },
    environmentCrossCheck: {
      comparedRecordCount,
      mismatchCount: rawLayoutMismatches.length,
      mismatches: rawLayoutMismatches,
      passed:
        rawLayoutMismatches.length === 0 &&
        comparedRecordCount === allRecords.length,
    },
    recordLayout: [
      { offset: 0x00, size: 4, type: 'u32le', field: 'type' },
      { offset: 0x04, size: 2, type: 'u16le', field: 'id' },
      { offset: 0x06, size: 2, type: 'u16le', field: 'flags' },
      { offset: 0x08, size: 4, type: 'f32le', field: 'clientWorldX' },
      { offset: 0x0c, size: 4, type: 'f32le', field: 'clientWorldY' },
      { offset: 0x10, size: 4, type: 'f32le', field: 'elevation' },
      { offset: 0x14, size: 4, type: 'f32le', field: 'transformA' },
      { offset: 0x18, size: 4, type: 'f32le', field: 'transformB' },
      { offset: 0x1c, size: 4, type: 'f32le', field: 'boundExtent' },
    ],
  };
}

function analyzeModernScatter(environment, rawRecordsByKey) {
  const layouts = environment.scatter.layoutsByZone;
  const zoneLayouts = Object.keys(layouts)
    .map((key) => layouts[key])
    .sort((left, right) => left.zoneId - right.zoneId);
  const coverageByKey = new Map();
  const perZone = [];
  const crossCheckMismatches = [];

  for (const layout of zoneLayouts) {
    const categoryCounts = {
      mapped: countBy(layout.records.map((record) => record.type)),
      unresolved: countBy(
        layout.unresolvedRecords.map((record) => record.type),
      ),
      outOfBounds: countBy(
        layout.outOfBoundsRecords.map((record) => record.type),
      ),
    };
    const rawTypeCounts = {};
    for (const counts of Object.values(categoryCounts)) {
      for (const [type, count] of Object.entries(counts)) {
        rawTypeCounts[type] = (rawTypeCounts[type] ?? 0) + count;
      }
    }
    if (
      JSON.stringify(keySortObject(rawTypeCounts)) !==
      JSON.stringify(layout.rawTypeCounts)
    ) {
      crossCheckMismatches.push({
        zoneId: layout.zoneId,
        field: 'rawTypeCounts',
        expected: layout.rawTypeCounts,
        actual: keySortObject(rawTypeCounts),
      });
    }

    const categories = [
      ['mapped', layout.records],
      ['unresolved-model', layout.unresolvedRecords],
      ['out-of-bounds', layout.outOfBoundsRecords],
    ];
    for (const [category, records] of categories) {
      for (const record of records) {
        const key = `${record.sourceZoneId}:${record.recordIndex}`;
        const rawRecord = rawRecordsByKey.get(key) ?? null;
        if (coverageByKey.has(key)) {
          crossCheckMismatches.push({
            zoneId: layout.zoneId,
            key,
            field: 'duplicate-coverage',
          });
        }
        if (!layout.sourceZoneIds.includes(record.sourceZoneId)) {
          crossCheckMismatches.push({
            zoneId: layout.zoneId,
            key,
            field: 'source-zone-not-in-layout',
          });
        }
        if (!rawRecord) {
          crossCheckMismatches.push({
            zoneId: layout.zoneId,
            key,
            field: 'raw-record-missing',
          });
        } else if (!compareRawTobRecord(rawRecord, record)) {
          crossCheckMismatches.push({
            zoneId: layout.zoneId,
            key,
            field: 'raw-record-mismatch',
          });
        }
        coverageByKey.set(key, {
          modernZoneId: layout.zoneId,
          category,
          record,
          rawRecord,
        });
      }
    }

    perZone.push({
      zoneId: layout.zoneId,
      sourceZoneIds: layout.sourceZoneIds,
      rawTypeCounts: keySortObject(rawTypeCounts),
      rawType4Count: rawTypeCounts['4'] ?? 0,
      mappedType4Count: categoryCounts.mapped['4'] ?? 0,
      unresolvedType4Count: categoryCounts.unresolved['4'] ?? 0,
      outOfBoundsType4Count: categoryCounts.outOfBounds['4'] ?? 0,
      mappedRecordCount: layout.records.length,
      unresolvedRecordCount: layout.unresolvedRecords.length,
      outOfBoundsRecordCount: layout.outOfBoundsRecords.length,
    });
  }

  const type4Coverage = [...coverageByKey.entries()]
    .filter(([, coverage]) => coverage.record.type === 4)
    .map(([key, coverage]) => ({ key, ...coverage }));
  const mappedType4 = type4Coverage.filter(
    (coverage) => coverage.category === 'mapped',
  );
  const unresolvedType4 = type4Coverage.filter(
    (coverage) => coverage.category === 'unresolved-model',
  );
  const outOfBoundsType4 = type4Coverage.filter(
    (coverage) => coverage.category === 'out-of-bounds',
  );
  const unresolvedType4Rows = unresolvedType4
    .map((coverage) => ({
      modernZoneId: coverage.modernZoneId,
      sourceZoneId: coverage.record.sourceZoneId,
      sourceFile: coverage.record.sourceFile,
      recordIndex: coverage.record.recordIndex,
      id: coverage.record.id,
      flags: coverage.record.flags,
      status: coverage.record.status,
      referenceStatus: coverage.record.referenceStatus,
      raw: coverage.record.raw,
    }))
    .sort(
      (left, right) =>
        left.modernZoneId - right.modernZoneId ||
        left.sourceZoneId - right.sourceZoneId ||
        left.recordIndex - right.recordIndex,
    );
  const expectedType3Count = environment.scatter.summary.rawType3Count;
  const expectedType4Count = environment.scatter.summary.rawType4Count;
  const actualType3Count = [...coverageByKey.values()].filter(
    (coverage) => coverage.record.type === 3,
  ).length;
  const actualType4Count = type4Coverage.length;
  const summaryMatchesEnvironment =
    actualType3Count === expectedType3Count &&
    actualType4Count === expectedType4Count &&
    mappedType4.length === environment.scatter.summary.mappedType4Count &&
    unresolvedType4.length ===
      environment.scatter.summary.unresolvedType4ReferenceCount &&
    outOfBoundsType4.length ===
      environment.scatter.summary.outOfBoundsType4Count &&
    resolvedScatterUnresolvedCount(environment) === unresolvedType4.length;

  return {
    layoutZoneCount: zoneLayouts.length,
    modernZoneIds: zoneLayouts.map((layout) => layout.zoneId),
    coverageKeyCount: coverageByKey.size,
    type3Count: actualType3Count,
    type4Count: actualType4Count,
    mappedType4Count: mappedType4.length,
    unresolvedType4Count: unresolvedType4.length,
    outOfBoundsType4Count: outOfBoundsType4.length,
    resolvedScatterUnresolvedCount: resolvedScatterUnresolvedCount(environment),
    unresolvedType4ModelIds: uniqueSorted(
      unresolvedType4.map((coverage) => coverage.record.id),
    ),
    unresolvedType4Rows,
    perZone,
    coverageByKey,
    crossCheck: {
      mismatchCount: crossCheckMismatches.length,
      mismatches: crossCheckMismatches,
      coverageCountMatchesSourceRecordCount:
        coverageByKey.size === environment.scatter.summary.sourceRecordCount,
      passed:
        crossCheckMismatches.length === 0 &&
        coverageByKey.size === environment.scatter.summary.sourceRecordCount &&
        summaryMatchesEnvironment,
    },
    summaryMatchesEnvironment,
  };
}

function resolvedScatterUnresolvedCount(environment) {
  return Object.values(environment.scatter.layoutsByZone).reduce(
    (total, layout) =>
      total +
      layout.unresolvedRecords.filter((record) => record.type === 4).length,
    0,
  );
}

function normalizeClientSobjectModelId(modelId) {
  if (modelId >= 2000 && modelId < 3000) {
    const adjusted = modelId - 2000;
    const normalized = adjusted + 200;
    return adjusted <= 100 ? normalized : 0;
  }
  if (modelId >= 1000 && modelId < 2000) {
    const adjusted = modelId - 1000;
    const normalized = adjusted + 100;
    return adjusted <= 100 ? normalized : 0;
  }
  if (modelId >= 0 && modelId < 1000) {
    return modelId <= 100 ? modelId : 0;
  }
  return 0;
}

const MODEL_NORMALIZATION_FIXTURES = Object.freeze([
  { input: 1, normalized: 1, acceptedBy300Gate: true },
  { input: 100, normalized: 100, acceptedBy300Gate: true },
  { input: 101, normalized: 0, acceptedBy300Gate: true },
  { input: 999, normalized: 0, acceptedBy300Gate: true },
  { input: 1000, normalized: 100, acceptedBy300Gate: true },
  { input: 1007, normalized: 107, acceptedBy300Gate: true },
  { input: 1012, normalized: 112, acceptedBy300Gate: true },
  { input: 1100, normalized: 200, acceptedBy300Gate: true },
  { input: 1101, normalized: 0, acceptedBy300Gate: true },
  { input: 2000, normalized: 200, acceptedBy300Gate: true },
  { input: 2007, normalized: 207, acceptedBy300Gate: true },
  { input: 2099, normalized: 299, acceptedBy300Gate: true },
  { input: 2100, normalized: 300, acceptedBy300Gate: false },
  { input: 3000, normalized: 0, acceptedBy300Gate: true },
]);

function buildModelNormalizationEvidence() {
  const fixtures = MODEL_NORMALIZATION_FIXTURES.map((fixture) => {
    const normalized = normalizeClientSobjectModelId(fixture.input);
    return {
      input: fixture.input,
      normalized,
      acceptedBy300Gate: normalized < 300,
      expectedNormalized: fixture.normalized,
      expectedAccepted: fixture.acceptedBy300Gate,
      passed:
        normalized === fixture.normalized &&
        normalized < 300 === fixture.acceptedBy300Gate,
    };
  });
  return {
    function: 'FUN_00422ba0',
    gateFunction: 'FUN_00432220',
    gateConstant: 300,
    pathBuilderFunction: 'FUN_00422ac0',
    pathFormatString: 'data/sobject/%04d',
    lookupUsesOriginalModelId: true,
    fixture1012: {
      rawModelId: 1012,
      normalizedModelId: 112,
      acceptedBy300Gate: true,
      originalLookupEntry: '/1012.NIF',
      correctedConclusion:
        '1012 passes the normalization-to-112 gate; the loader still looks up original /1012.NIF, which is absent from sobject.grs.',
    },
    fixtures,
    passed: fixtures.every((fixture) => fixture.passed),
  };
}

function verifyFunctionFingerprints(
  buffer,
  mapVirtual,
  specs,
  symbolByName = null,
  requireSymbols = false,
) {
  return specs.map(([name, address, size, expectedSha256]) => {
    const start = mapVirtual(address, size);
    const bytes = buffer.subarray(start, start + size);
    const actualSha256 = sha256(bytes);
    const symbol = symbolByName?.get(name) ?? null;
    const passed =
      bytes.length === size &&
      actualSha256 === expectedSha256 &&
      (!requireSymbols ||
        (symbol !== null &&
          symbol.value === address &&
          symbol.size === size));
    return {
      name,
      address: hex(address),
      size,
      expectedSha256,
      actualSha256,
      symbol: symbol
        ? {
            name: symbol.name,
            address: hex(symbol.value),
            size: symbol.size,
          }
        : null,
      passed,
    };
  });
}

function verifyClientTableBaseOffsets(buffer, mapVirtual) {
  const rows = CLIENT_TABLE_BASE_ANCHORS.map(([tableName, offset, sites]) => {
    const locations = sites.map((siteAddress) => {
      const fileOffset = mapVirtual(siteAddress, 4);
      const actualOffset = buffer.readUInt32LE(fileOffset);
      return {
        virtualAddress: hex(siteAddress),
        expectedOffset: hex(offset),
        actualOffset: hex(actualOffset),
        passed: actualOffset === offset,
      };
    });
    return {
      table: tableName,
      objectRelativeOffset: hex(offset),
      capacity: SPECIALS_TABLE_LAYOUT.find(
        ([name]) => name === tableName,
      )?.[2],
      locations,
      passed: locations.every((location) => location.passed),
    };
  });
  return {
    layout: SPECIALS_TABLE_LAYOUT.map(([table, offset, capacity]) => ({
      table,
      objectRelativeOffset: hex(offset),
      capacity,
    })),
    tables: rows,
    passed: rows.every((row) => row.passed),
  };
}

function buildTobType4Join(
  tobSource,
  environment,
  specialsTable,
  specialsAudit,
  context,
) {
  const modernScatter = analyzeModernScatter(
    environment,
    tobSource.recordsByKey,
  );
  const rawType4Records = tobSource.records
    .filter((record) => record.type === 4)
    .sort(
      (left, right) =>
        left.sourceZoneId - right.sourceZoneId ||
        left.recordIndex - right.recordIndex,
    );
  const specialsById = new Map(
    specialsTable.records.map((record) => [record.id, record]),
  );
  const rows = rawType4Records.map((record) => {
    const key = `${record.sourceZoneId}:${record.recordIndex}`;
    const coverage = modernScatter.coverageByKey.get(key) ?? null;
    const tableRecord = specialsById.get(record.id) ?? null;
    const modernStatus = coverage?.category ?? null;
    return {
      sourceZoneId: record.sourceZoneId,
      sourceFile: record.sourceFile,
      recordIndex: record.recordIndex,
      type: record.type,
      id: record.id,
      flags: record.flags,
      raw: record.raw,
      coverage:
        modernStatus === null ? 'outside-modern-scatter' : 'modern-scatter',
      modernZoneId: coverage?.modernZoneId ?? null,
      modernStatus,
      specialsTableStatus:
        tableRecord === null ? 'outside-specials-table' : 'matched-index-0..99',
      specialsName: tableRecord?.name ?? null,
      specialsArchiveEntryName: tableRecord?.archiveEntryName ?? null,
      specialsArchiveMatchCaseInsensitive:
        tableRecord?.archiveMatchCaseInsensitive ?? false,
      specialsArchiveMatchExactCase:
        tableRecord?.archiveMatchExactCase ?? false,
      specialsArchiveNifVersion:
        tableRecord?.archiveNifHeader?.version ?? null,
    };
  });

  const nonModernRecords = rows
    .filter((row) => row.coverage === 'outside-modern-scatter')
    .map((row) => ({
      sourceZoneId: row.sourceZoneId,
      sourceFile: row.sourceFile,
      recordIndex: row.recordIndex,
      id: row.id,
      flags: row.flags,
      raw: row.raw,
      specialsTableStatus: row.specialsTableStatus,
      specialsName: row.specialsName,
    }));
  const uniqueIds = uniqueSorted(rows.map((row) => row.id));
  const tableIdsUsed = uniqueIds.filter((id) => id >= 0 && id <= 99);
  const outsideTableIds = uniqueIds.filter((id) => id < 0 || id > 99);
  const unusedTableIds = specialsTable.records
    .map((record) => record.id)
    .filter((id) => !tableIdsUsed.includes(id));
  const outsideTableRows = rows.filter(
    (row) => row.specialsTableStatus === 'outside-specials-table',
  );
  const byId = {};
  for (const id of uniqueIds) {
    const matchingRows = rows.filter((row) => row.id === id);
    byId[id] = {
      total: matchingRows.length,
      modernScatter: matchingRows.filter(
        (row) => row.coverage === 'modern-scatter',
      ).length,
      mapped: matchingRows.filter(
        (row) => row.modernStatus === 'mapped',
      ).length,
      unresolved: matchingRows.filter(
        (row) => row.modernStatus === 'unresolved-model',
      ).length,
      outsideModernScatter: matchingRows.filter(
        (row) => row.coverage === 'outside-modern-scatter',
      ).length,
      specialsTableMatched:
        matchingRows[0]?.specialsTableStatus === 'matched-index-0..99',
    };
  }

  const sourceZonesWithType4 = Object.keys(
    countBy(rows.map((row) => row.sourceZoneId)),
  ).map(Number);
  const nonModernSourceZones = uniqueSorted(
    nonModernRecords.map((record) => record.sourceZoneId),
  );
  const nonModernSourceZoneCounts = countBy(
    nonModernRecords.map((record) => record.sourceZoneId),
  );
  const modernScatterMetadata = {
    layoutZoneCount: modernScatter.layoutZoneCount,
    modernZoneIds: modernScatter.modernZoneIds,
    coverageKeyCount: modernScatter.coverageKeyCount,
    type3Count: modernScatter.type3Count,
    type4Count: modernScatter.type4Count,
    mappedType4Count: modernScatter.mappedType4Count,
    unresolvedType4Count: modernScatter.unresolvedType4Count,
    outOfBoundsType4Count: modernScatter.outOfBoundsType4Count,
    unresolvedType4ModelIds: modernScatter.unresolvedType4ModelIds,
    unresolvedType4Rows: modernScatter.unresolvedType4Rows,
    perZone: modernScatter.perZone,
    crossCheck: modernScatter.crossCheck,
    summaryMatchesEnvironment: modernScatter.summaryMatchesEnvironment,
  };

  const rawType4BySourceZone = countBy(rows.map((row) => row.sourceZoneId));
  const rawType4Flags = countBy(rows.map((row) => row.flags));

  const languageBoundary = {
    function: 'FUN_00578440',
    exactLangTokenIds: specialsTable.exactLanguageTokenIds,
    nonMatchingFourthTokenRecords:
      specialsTable.nonMatchingFourthTokenRecords,
    missingFourthTokenIds: specialsTable.missingFourthTokenIds,
    firstFourthTokenId: specialsTable.firstFourthTokenId,
    earlyMissingFourthTokenIds: specialsTable.earlyMissingFourthTokenIds,
    laterMissingFourthTokenIds: specialsTable.laterMissingFourthTokenIds,
    boundary:
      'local_468/local_434 are not cleared between parse iterations. Rows without a fourth token may compare residual stack state; their language flag is C-level undetermined. The explicit fourth token lnag on id 49 does not match lang.',
  };

  const contract = {
    objectSpawnToTobType4: {
      established: false,
      joinKey: null,
    },
    objectSpawnToTobType4Boundary:
      'ObjectSpawn/Object.model resolves through server SPAWN_OBJECT to Resource/sobject.grs. .tob type4.id resolves through the client static specials.txt table (0..99) to Resource/TObjects/specials.grs. No numeric, name, or archive-entry join between those chains is established.',
    rawTobLayout: {
      recordBytes: 32,
      fields: tobSource.recordLayout,
      coordinateUnitRule: 'clientWorld / 20 -> server world; elevation / 20 -> world elevation',
      sourceCount: tobSource.files.length,
    },
    tableBootstrap: {
      loader: 'FUN_00578720',
      textParser: 'FUN_00578440',
      resourceLoader: 'FUN_005785b0',
      tables: CLIENT_TABLE_BASE_ANCHORS.map(([table, offset, sites]) => ({
        table,
        objectRelativeOffset: hex(offset),
        capacity: SPECIALS_TABLE_LAYOUT.find(([name]) => name === table)?.[2],
        loadSites: sites.map((address) => hex(address)),
      })),
      textFormat: '%d %s %s %s',
      tokens: {
        id: 'token 1',
        archiveName: 'token 2',
        animationFlag: 'token 3 (ani/noani)',
        languageToken: 'token 4 (exact lang only)',
      },
      languageBoundary,
    },
    specialsResolution: {
      tableRule:
        'client static .tob type4.id -> specials.txt[id] for ids 0..99',
      archiveRule:
        'specials.txt[name] matched case-insensitively against specials.grs NIF basenames; 100/100 match, 94 exact-case',
      archiveRoot: specialsAudit.package.root,
      textureArchiveRoot: specialsAudit.texturesPackage.root,
      loaderCalls: [
        'FUN_005834d0 case 4 -> FUN_005843f0 -> FUN_0041cf10',
        'FUN_00584fd0 case 4 -> FUN_005823b0 -> FUN_0041cf10',
        'FUN_00585f80 -> FUN_00584fd0',
        'FUN_00582f90 -> FUN_00584fd0',
      ],
      loaderFormatStrings: {
        disk: 'data/tobjects/specials/%s',
        archive: '/tobjects/specials/%s',
        texturePrefix: '/textures/specials',
      },
    },
    modernScatterBoundary: {
      source: environment.scatter.source,
      selectionRule:
        'modern scatter contains source zones mapped to modern server zones 199/299/399/410/499/599; raw type4 records outside those source-zone mappings remain outside modern scatter',
      modernZones: modernScatter.modernZoneIds,
      nonModernSourceZones,
    },
    grassFamilyCorrection: {
      priorEvidence: 'E70 / RR-W003D',
      withdrawnClaim:
        'FUN_0057cc70 was previously read as the .tob type4 / building high-elevation branch.',
      correctedFinding:
        'FUN_0057cc70 is the grass/terrain family metadata path reached from FUN_0057bbe0 and FUN_0057bd70; FUN_00424720(family)==4 is a terrain-family metadata branch, not .tob type4.',
      objectFieldWrite:
        'FUN_0057bbe0 writes loaded family byte to object +0x8c; FUN_0057cc70 reads signed byte +0x8c twice',
      detailPath:
        CLIENT_STRING_ANCHORS.find((entry) => entry.id === 'grass_detail_path')
          ?.value ?? 'Data/zone/%03d/grass%04d%04d.raw',
      evidenceAddresses: {
        familyWrite: '0x0057bd4e',
        familyLoadA: '0x0057cc95',
        familyLoadB: '0x0057cdb0',
        familyGateCallA: '0x0057cdb8',
        familyGateCallB: '0x0057ce87',
        grassLoaderCaller: '0x0057bd54',
      },
    },
  };

  const anomalies = {
    unresolvedType4Rows: modernScatter.unresolvedType4Rows,
    outsideSpecialsTableRows: outsideTableRows.map((row) => ({
      sourceZoneId: row.sourceZoneId,
      recordIndex: row.recordIndex,
      id: row.id,
      flags: row.flags,
    })),
    nonModernType4: {
      recordCount: nonModernRecords.length,
      sourceZoneIds: nonModernSourceZones,
      sourceZoneCounts: nonModernSourceZoneCounts,
      records: nonModernRecords,
    },
    languageFlagResidualStackBoundary: {
      missingFourthTokenCount: specialsTable.missingFourthTokenIds.length,
      status: 'C-residual-stack-not-determined',
    },
  };

  const summary = {
    rawType4RecordCount: rows.length,
    rawType4SourceZoneCount: sourceZonesWithType4.length,
    rawType4SourceZoneIds: sourceZonesWithType4,
    rawType4UniqueIdCount: uniqueIds.length,
    rawType4Ids: uniqueIds,
    rawType4BySourceZone,
    rawType4Flags,
    tableIdsUsedCount: tableIdsUsed.length,
    tableIdsUsed,
    outsideTableIdsCount: outsideTableIds.length,
    outsideTableIds,
    outsideTableRecordCount: outsideTableRows.length,
    unusedTableIds,
    modernScatterRawRecordCount: modernScatter.coverageKeyCount,
    modernScatterType4Count: modernScatter.type4Count,
    modernScatterMappedType4Count: modernScatter.mappedType4Count,
    modernScatterUnresolvedType4Count: modernScatter.unresolvedType4Count,
    modernScatterOutOfBoundsType4Count: modernScatter.outOfBoundsType4Count,
    nonModernType4Count: nonModernRecords.length,
    nonModernType4SourceZoneIds: nonModernSourceZones,
    nonModernType4SourceZoneCounts: nonModernSourceZoneCounts,
    specialsTableRecordCount: specialsTable.recordCount,
    specialsTableIdsContiguousFromZero: specialsTable.idsContiguousFromZero,
    specialsTableCaseInsensitiveMatchCount:
      specialsTable.caseInsensitiveMatchCount,
    specialsTableExactCaseMatchCount: specialsTable.exactCaseMatchCount,
    specialsTableCaseOnlyMismatchIds: specialsTable.caseOnlyMismatchIds,
    specialsArchiveNifCount: specialsAudit.nifCount,
    specialsArchiveUnusedNifCount:
      specialsTable.unreferencedArchiveNifs.length,
    specialsArchiveAllNifHeadersValid: specialsAudit.allNifHeadersValid,
    specialsDdsEntryCount: specialsAudit.ddsCount,
    specialsNifDdsReferenceOccurrences:
      specialsAudit.nifDdsReferenceOccurrences,
    specialsNifDdsUniqueReferenceCount:
      specialsAudit.nifDdsUniqueReferenceCount,
    specialsNifDdsUnresolvedReferenceCount:
      specialsAudit.unresolvedNifDdsReferences.length,
    objectSpawnToTobType4Established: false,
  };

  return {
    schema: TOB_JOIN_SCHEMA_ID,
    round: ROUND,
    evidence: EVIDENCE_ID,
    objectSpawnToTobType4: {
      established: false,
      joinKey: null,
    },
    source: {
      rawTob: {
        directory: tobSource.directory,
        aggregateIdentity: tobSource.aggregateIdentity,
        environmentCrossCheck: tobSource.environmentCrossCheck,
        recordLayout: tobSource.recordLayout,
        files: tobSource.files,
        summary: tobSource.summary,
      },
      specialsText: {
        input: INPUT_SPECS.specialsText,
        actualBytes: specialsTable.rawBytes,
        actualSha256: specialsTable.rawSha256,
        logicalLineCount: specialsTable.logicalLineCount,
        commentLines: specialsTable.commentLines,
        blankLines: specialsTable.blankLines,
        invalidLines: specialsTable.invalidLines,
      },
      resources: specialsAudit,
      environmentInput: {
        path: INPUT_SPECS.environmentJson.logicalPath,
        sha256: context.inputHashes.environmentJson,
        rawLayoutsBySourceZoneCount: Object.keys(
          environment.rawLayoutsBySourceZone,
        ).length,
      },
    },
    modernScatter: modernScatterMetadata,
    nonModernType4: {
      recordCount: nonModernRecords.length,
      sourceZoneIds: nonModernSourceZones,
      sourceZoneCounts: nonModernSourceZoneCounts,
      records: nonModernRecords,
    },
    specialsTable,
    contract,
    summary,
    anomalies,
    rows,
  };
}

const EVIDENCE_TOP_LEVEL_KEYS = Object.freeze([
  'schema',
  'round',
  'evidence',
  'chain',
  'priority',
  'date',
  'scope',
  'evidenceBoundaries',
  'script',
  'inputs',
  'binaryEvidence',
  'resourceEvidence',
  'objectSpawnJoin',
  'tobType4Join',
  'corrections',
  'findings',
  'residuals',
  'implementationRequirements',
  'notChangedInThisRound',
  'output',
  'checks',
  'summary',
]);

const SCHEMA_DOCUMENT_ID =
  'https://gayax.local/schemas/reverse-e88-map-object-join-v1.schema.json';

function serializeJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function artifactMetadata(relativePath, serialized) {
  return {
    path: relativePath,
    bytes: byteLength(serialized),
    lines: lineCount(serialized),
    sha256: sha256(Buffer.from(serialized, 'utf8')),
  };
}

function buildSchema() {
  const requiredInputKeys = Object.keys(INPUT_SPECS);
  const objectSpawnJoinRequired = [
    'schema',
    'round',
    'evidence',
    'source',
    'resources',
    'contract',
    'summary',
    'anomalies',
    'rows',
  ];
  const tobType4JoinRequired = [
    'schema',
    'round',
    'evidence',
    'objectSpawnToTobType4',
    'source',
    'modernScatter',
    'nonModernType4',
    'specialsTable',
    'contract',
    'summary',
    'anomalies',
    'rows',
  ];
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: SCHEMA_DOCUMENT_ID,
    title: 'Gayax E88 map-object join reverse-engineering evidence',
    description:
      'Deterministic evidence and artifact schema for RR-07-U06 / C72 ObjectSpawn join, runtime object transport, TOB type4 and specials resource boundaries.',
    'x-contractInvariants': {
      summaryTotals:
        'summary.total == checks.length && summary.passed + summary.failed == summary.total',
      failedChecks:
        'summary.failedChecks is the ordered id list of checks where passed == false',
      identityContinuity:
        'round == 36 && evidence == "E88" && chain == "RR-07-U06 / C72"',
      evidenceDigest:
        'output.schemaSha256 equals SHA-256 of the serialized schema.json bytes',
      artifactSchemas:
        'objectSpawnJoin and tobType4Join artifacts conform to #/$defs/objectSpawnJoinArtifact and #/$defs/tobType4JoinArtifact',
    },
    type: 'object',
    additionalProperties: false,
    required: [...EVIDENCE_TOP_LEVEL_KEYS],
    properties: {
      schema: { const: EVIDENCE_SCHEMA_ID },
      round: { const: ROUND },
      evidence: { const: EVIDENCE_ID },
      chain: { const: CHAIN },
      priority: { const: PRIORITY },
      date: { const: EVIDENCE_DATE },
      scope: { $ref: '#/$defs/scope' },
      evidenceBoundaries: { $ref: '#/$defs/evidenceBoundaries' },
      script: {
        const: 'gayax-web/scripts/verify-map-object-join.mjs',
      },
      inputs: { $ref: '#/$defs/inputs' },
      binaryEvidence: { type: 'object' },
      resourceEvidence: { type: 'object' },
      objectSpawnJoin: { $ref: '#/$defs/objectSpawnJoinEvidence' },
      tobType4Join: { $ref: '#/$defs/tobType4JoinEvidence' },
      corrections: {
        type: 'array',
        minItems: 1,
        items: { $ref: '#/$defs/correction' },
      },
      findings: {
        type: 'array',
        minItems: 1,
        items: { $ref: '#/$defs/finding' },
      },
      residuals: {
        type: 'array',
        minItems: 1,
        items: { $ref: '#/$defs/residual' },
      },
      implementationRequirements: {
        type: 'array',
        minItems: 1,
        uniqueItems: true,
        items: { type: 'string', minLength: 1 },
      },
      notChangedInThisRound: {
        type: 'array',
        minItems: 1,
        uniqueItems: true,
        items: { type: 'string', minLength: 1 },
      },
      output: { $ref: '#/$defs/output' },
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
        required: ['included', 'excluded', 'readOnlyBoundary'],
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
          readOnlyBoundary: { type: 'string', minLength: 1 },
        },
      },
      evidenceBoundaries: {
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
      inputArtifact: {
        type: 'object',
        additionalProperties: false,
        required: [
          'logicalPath',
          'bytes',
          'sha256',
          'expectedBytes',
          'expectedSha256',
          'passed',
        ],
        properties: {
          logicalPath: { type: 'string', minLength: 1 },
          bytes: { type: 'integer', minimum: 1 },
          sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
          expectedBytes: { type: 'integer', minimum: 1 },
          expectedSha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
          passed: { type: 'boolean' },
        },
      },
      inputs: {
        type: 'object',
        additionalProperties: false,
        required: requiredInputKeys,
        properties: Object.fromEntries(
          requiredInputKeys.map((key) => [
            key,
            { $ref: '#/$defs/inputArtifact' },
          ]),
        ),
      },
      artifactFile: {
        type: 'object',
        additionalProperties: false,
        required: ['path', 'bytes', 'lines', 'sha256'],
        properties: {
          path: { type: 'string', minLength: 1 },
          bytes: { type: 'integer', minimum: 1 },
          lines: { type: 'integer', minimum: 1 },
          sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
        },
      },
      output: {
        type: 'object',
        additionalProperties: false,
        required: [
          'evidence',
          'schema',
          'schemaSha256',
          'objectSpawnJoin',
          'tobType4Join',
        ],
        properties: {
          evidence: { const: evidenceRelativePath },
          schema: { const: schemaRelativePath },
          schemaSha256: {
            type: 'string',
            pattern: '^[0-9a-f]{64}$',
          },
          objectSpawnJoin: { $ref: '#/$defs/artifactFile' },
          tobType4Join: { $ref: '#/$defs/artifactFile' },
        },
      },
      correction: {
        type: 'object',
        additionalProperties: false,
        required: [
          'id',
          'subject',
          'previousReading',
          'correctedReading',
          'evidence',
        ],
        properties: {
          id: { type: 'string', minLength: 1 },
          subject: { type: 'string', minLength: 1 },
          previousReading: { type: 'string', minLength: 1 },
          correctedReading: { type: 'string', minLength: 1 },
          evidence: { type: 'string', minLength: 1 },
        },
      },
      finding: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'grade', 'statement'],
        properties: {
          id: { type: 'string', pattern: '^RR07U06-E88-[0-9]{2}$' },
          grade: { enum: ['A', 'A/B', 'B', 'C', 'D'] },
          statement: { type: 'string', minLength: 1 },
        },
      },
      residual: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'grade', 'item', 'impact', 'nextEvidence'],
        properties: {
          id: { type: 'string', pattern: '^RR07U06-E88-R[0-9]{2}$' },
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
      objectSpawnJoinEvidence: {
        type: 'object',
        additionalProperties: false,
        required: ['artifact', 'schema', 'summary', 'contract', 'anomalies'],
        properties: {
          artifact: { $ref: '#/$defs/artifactFile' },
          schema: { const: OBJECT_JOIN_SCHEMA_ID },
          summary: { type: 'object' },
          contract: { type: 'object' },
          anomalies: { type: 'object' },
        },
      },
      tobType4JoinEvidence: {
        type: 'object',
        additionalProperties: false,
        required: ['artifact', 'schema', 'summary', 'contract', 'anomalies'],
        properties: {
          artifact: { $ref: '#/$defs/artifactFile' },
          schema: { const: TOB_JOIN_SCHEMA_ID },
          summary: { type: 'object' },
          contract: { type: 'object' },
          anomalies: { type: 'object' },
        },
      },
      objectSpawnJoinArtifact: {
        type: 'object',
        additionalProperties: false,
        required: objectSpawnJoinRequired,
        properties: {
          schema: { const: OBJECT_JOIN_SCHEMA_ID },
          round: { const: ROUND },
          evidence: { const: EVIDENCE_ID },
          source: { type: 'object' },
          resources: { type: 'object' },
          contract: { type: 'object' },
          summary: { type: 'object' },
          anomalies: { type: 'object' },
          rows: { type: 'array', minItems: 1 },
        },
      },
      tobType4JoinArtifact: {
        type: 'object',
        additionalProperties: false,
        required: tobType4JoinRequired,
        properties: {
          schema: { const: TOB_JOIN_SCHEMA_ID },
          round: { const: ROUND },
          evidence: { const: EVIDENCE_ID },
          objectSpawnToTobType4: {
            type: 'object',
            additionalProperties: false,
            required: ['established', 'joinKey'],
            properties: {
              established: { const: false },
              joinKey: { type: 'null' },
            },
          },
          source: { type: 'object' },
          modernScatter: { type: 'object' },
          nonModernType4: { type: 'object' },
          specialsTable: { type: 'object' },
          contract: { type: 'object' },
          summary: { type: 'object' },
          anomalies: { type: 'object' },
          rows: { type: 'array', minItems: 1 },
        },
      },
    },
    'x-artifactSchemas': {
      objectSpawnJoin: {
        file: objectJoinRelativePath,
        schemaId: OBJECT_JOIN_SCHEMA_ID,
        definitionRef: '#/$defs/objectSpawnJoinArtifact',
        topLevelRequired: objectSpawnJoinRequired,
      },
      tobType4Join: {
        file: tobJoinRelativePath,
        schemaId: TOB_JOIN_SCHEMA_ID,
        definitionRef: '#/$defs/tobType4JoinArtifact',
        topLevelRequired: tobType4JoinRequired,
      },
    },
  };
}

function verifyCallAnchors(buffer, mapVirtual, specs) {
  return specs.map(([fromAddress, expectedTarget, note]) => ({
    ...verifyDirectCall(buffer, mapVirtual, fromAddress, expectedTarget),
    note,
  }));
}

function main() {
  const checks = [];
  const check = (id, passed, expected, actual) => {
    checks.push({
      id,
      passed: passed === true,
      expected,
      actual: actual ?? null,
    });
  };

  const inputPaths = Object.fromEntries(
    Object.keys(INPUT_SPECS).map((key) => [
      key,
      path.join(projectRoot, INPUT_SPECS[key].logicalPath),
    ]),
  );
  inputPaths.clientBinary = clientBinaryPath;
  inputPaths.zoned = zonedPath;

  const rawBuffers = {};
  const inputs = {};
  for (const [id, spec] of Object.entries(INPUT_SPECS)) {
    const actual = readExpectedInput(spec, inputPaths[id]);
    const passed =
      actual.bytes === spec.bytes && actual.sha256 === spec.sha256;
    inputs[id] = {
      logicalPath: spec.logicalPath,
      bytes: actual.bytes,
      sha256: actual.sha256,
      expectedBytes: spec.bytes,
      expectedSha256: spec.sha256,
      passed,
    };
    rawBuffers[id] = actual.buffer;
  }
  check(
    'input_identity',
    Object.values(inputs).every((entry) => entry.passed),
    {
      count: Object.keys(INPUT_SPECS).length,
      allPassed: true,
    },
    {
      count: Object.keys(inputs).length,
      allPassed: Object.values(inputs).every((entry) => entry.passed),
      failed: Object.entries(inputs)
        .filter(([, entry]) => !entry.passed)
        .map(([key]) => key),
    },
  );

  const serverElf = parseElf32(rawBuffers.zoned);
  const clientPe = parsePe32(rawBuffers.clientBinary);
  const serverIdentity = {
    format: 'ELF32 little-endian',
    type: serverElf.type,
    machine: serverElf.machine,
    imageBase: hex(serverElf.imageBase),
    loadSegmentCount: serverElf.loadSegments.length,
    symbolCount: serverElf.symbols.length,
    hasSymbolTable: serverElf.symbolByName.size > 0,
  };
  check(
    'server_elf_identity',
    serverIdentity.type === 2 &&
      serverIdentity.machine === 3 &&
      serverIdentity.hasSymbolTable,
    {
      format: 'ELF32 little-endian',
      type: 2,
      machine: 3,
      hasSymbolTable: true,
    },
    serverIdentity,
  );
  const clientIdentity = {
    format: 'PE32',
    machine: clientPe.machine,
    optionalHeaderMagic: hex(clientPe.magic, 4),
    imageBase: hex(clientPe.imageBase),
    sectionCount: clientPe.sections.length,
    sections: clientPe.sections.map((section) => section.name),
  };
  check(
    'client_pe_identity',
    clientIdentity.machine === 0x14c &&
      clientIdentity.optionalHeaderMagic === '0x010b' &&
      clientIdentity.imageBase === '0x00400000' &&
      clientIdentity.sectionCount > 0,
    {
      format: 'PE32',
      machine: 0x14c,
      optionalHeaderMagic: '0x010b',
      imageBase: '0x00400000',
      sectionCountAtLeast: 1,
    },
    clientIdentity,
  );

  const serverFunctions = verifyFunctionFingerprints(
    rawBuffers.zoned,
    serverElf.mapVirtual,
    SERVER_FUNCTION_SPECS,
    serverElf.symbolByName,
    true,
  );
  const serverCalls = verifyCallAnchors(
    rawBuffers.zoned,
    serverElf.mapVirtual,
    SERVER_CALL_ANCHORS,
  );
  const serverStrings = SERVER_STRING_ANCHORS.map((spec) => ({
    ...verifyStringAnchor(
      rawBuffers.zoned,
      serverElf.mapVirtual,
      spec,
    ),
    expectedValue: spec.value,
    expectedSha256: spec.sha256,
    referencedBy: spec.referencedBy,
  }));
  const serverInstructions = SERVER_INSTRUCTION_ANCHORS.map((spec) =>
    verifyInstructionHex(rawBuffers.zoned, serverElf.mapVirtual, spec),
  );
  check(
    'server_function_fingerprints',
    serverFunctions.length === SERVER_FUNCTION_SPECS.length &&
      serverFunctions.every((entry) => entry.passed),
    {
      count: SERVER_FUNCTION_SPECS.length,
      allPassed: true,
    },
    {
      count: serverFunctions.length,
      allPassed: serverFunctions.every((entry) => entry.passed),
      failed: serverFunctions
        .filter((entry) => !entry.passed)
        .map((entry) => entry.name),
    },
  );
  check(
    'server_call_anchors',
    serverCalls.length === SERVER_CALL_ANCHORS.length &&
      serverCalls.every((entry) => entry.passed),
    { count: SERVER_CALL_ANCHORS.length, allPassed: true },
    {
      count: serverCalls.length,
      allPassed: serverCalls.every((entry) => entry.passed),
      failed: serverCalls
        .filter((entry) => !entry.passed)
        .map((entry) => entry.note),
    },
  );
  check(
    'server_string_anchors',
    serverStrings.length === SERVER_STRING_ANCHORS.length &&
      serverStrings.every((entry) => entry.passed),
    { count: SERVER_STRING_ANCHORS.length, allPassed: true },
    {
      count: serverStrings.length,
      allPassed: serverStrings.every((entry) => entry.passed),
      failed: serverStrings
        .filter((entry) => !entry.passed)
        .map((entry) => entry.id),
    },
  );
  check(
    'server_instruction_anchors',
    serverInstructions.length === SERVER_INSTRUCTION_ANCHORS.length &&
      serverInstructions.every((entry) => entry.passed),
    { count: SERVER_INSTRUCTION_ANCHORS.length, allPassed: true },
    {
      count: serverInstructions.length,
      allPassed: serverInstructions.every((entry) => entry.passed),
      failed: serverInstructions
        .filter((entry) => !entry.passed)
        .map((entry) => entry.id),
    },
  );

  const clientFunctions = verifyFunctionFingerprints(
    rawBuffers.clientBinary,
    clientPe.mapVirtual,
    CLIENT_FUNCTION_SPECS,
    null,
    false,
  );
  const clientCalls = verifyCallAnchors(
    rawBuffers.clientBinary,
    clientPe.mapVirtual,
    CLIENT_CALL_ANCHORS,
  );
  const clientStrings = CLIENT_STRING_ANCHORS.map((spec) => ({
    ...verifyStringAnchor(
      rawBuffers.clientBinary,
      clientPe.mapVirtual,
      spec,
    ),
    expectedValue: spec.value,
    expectedSha256: spec.sha256,
    referencedBy: spec.referencedBy,
  }));
  const clientInstructions = CLIENT_INSTRUCTION_ANCHORS.map((spec) =>
    verifyInstructionHex(rawBuffers.clientBinary, clientPe.mapVirtual, spec),
  );
  const clientTableBaseOffsets = verifyClientTableBaseOffsets(
    rawBuffers.clientBinary,
    clientPe.mapVirtual,
  );
  const modelNormalization = buildModelNormalizationEvidence();

  check(
    'client_function_fingerprints',
    clientFunctions.length === CLIENT_FUNCTION_SPECS.length &&
      clientFunctions.every((entry) => entry.passed),
    { count: CLIENT_FUNCTION_SPECS.length, allPassed: true },
    {
      count: clientFunctions.length,
      allPassed: clientFunctions.every((entry) => entry.passed),
      failed: clientFunctions
        .filter((entry) => !entry.passed)
        .map((entry) => entry.name),
    },
  );
  check(
    'client_call_anchors',
    clientCalls.length === CLIENT_CALL_ANCHORS.length &&
      clientCalls.every((entry) => entry.passed),
    { count: CLIENT_CALL_ANCHORS.length, allPassed: true },
    {
      count: clientCalls.length,
      allPassed: clientCalls.every((entry) => entry.passed),
      failed: clientCalls
        .filter((entry) => !entry.passed)
        .map((entry) => entry.note),
    },
  );
  check(
    'client_string_anchors',
    clientStrings.length === CLIENT_STRING_ANCHORS.length &&
      clientStrings.every((entry) => entry.passed),
    { count: CLIENT_STRING_ANCHORS.length, allPassed: true },
    {
      count: clientStrings.length,
      allPassed: clientStrings.every((entry) => entry.passed),
      failed: clientStrings
        .filter((entry) => !entry.passed)
        .map((entry) => entry.id),
    },
  );
  check(
    'client_instruction_anchors',
    clientInstructions.length === CLIENT_INSTRUCTION_ANCHORS.length &&
      clientInstructions.every((entry) => entry.passed),
    { count: CLIENT_INSTRUCTION_ANCHORS.length, allPassed: true },
    {
      count: clientInstructions.length,
      allPassed: clientInstructions.every((entry) => entry.passed),
      failed: clientInstructions
        .filter((entry) => !entry.passed)
        .map((entry) => entry.id),
    },
  );
  check(
    'client_table_base_offsets',
    clientTableBaseOffsets.passed &&
      JSON.stringify(clientTableBaseOffsets.layout) ===
        JSON.stringify(
          SPECIALS_TABLE_LAYOUT.map(([table, offset, capacity]) => ({
            table,
            objectRelativeOffset: hex(offset),
            capacity,
          })),
        ),
    {
      tableCount: SPECIALS_TABLE_LAYOUT.length,
      capacities: { trees: 64, grass: 64, building: 150, objects: 400, specials: 150, noconvert: 30 },
      allReferenceSitesPassed: true,
    },
    {
      tableCount: clientTableBaseOffsets.tables.length,
      allReferenceSitesPassed: clientTableBaseOffsets.passed,
      tables: clientTableBaseOffsets.tables.map((table) => ({
        table: table.table,
        offset: table.objectRelativeOffset,
        capacity: table.capacity,
        siteCount: table.locations.length,
        passed: table.passed,
      })),
    },
  );
  check(
    'client_model_normalization',
    modelNormalization.passed &&
      modelNormalization.fixture1012.normalizedModelId === 112 &&
      modelNormalization.fixture1012.acceptedBy300Gate === true &&
      modelNormalization.fixture1012.originalLookupEntry === '/1012.NIF',
    {
      fixturesCount: MODEL_NORMALIZATION_FIXTURES.length,
      fixture1012: {
        normalized: 112,
        accepted: true,
        lookup: '/1012.NIF',
      },
      allFixturesPassed: true,
    },
    {
      fixturesCount: modelNormalization.fixtures.length,
      fixture1012: {
        normalized: modelNormalization.fixture1012.normalizedModelId,
        accepted: modelNormalization.fixture1012.acceptedBy300Gate,
        lookup: modelNormalization.fixture1012.originalLookupEntry,
      },
      allFixturesPassed: modelNormalization.passed,
    },
  );

  const parsedSobject = parseGrsPackage(
    inputPaths.sobjectGrs,
    '/model/sobject',
    0,
    30,
  );
  const parsedSobjectDds = parseGrsPackage(
    inputPaths.sobjectDdsGrs,
    '/textures/sobject',
    0,
    62,
  );
  const parsedSpecials = parseGrsPackage(
    inputPaths.specialsGrs,
    '/tobjects/specials',
    0,
    191,
  );
  const parsedSpecialsDds = parseGrsPackage(
    inputPaths.specialsDdsGrs,
    '/textures/specials',
    0,
    618,
  );
  const sobjectAudit = buildSobjectAudit(parsedSobject, parsedSobjectDds);
  const specialsAudit = buildSpecialsResourceAudit(
    parsedSpecials,
    parsedSpecialsDds,
    rawBuffers.specialsText,
  );

  check(
    'sobject_grs_structure',
    parsedSobject.structuralPassed &&
      parsedSobject.bytes === INPUT_SPECS.sobjectGrs.bytes &&
      parsedSobject.sha256 === INPUT_SPECS.sobjectGrs.sha256,
    {
      bytes: INPUT_SPECS.sobjectGrs.bytes,
      sha256: INPUT_SPECS.sobjectGrs.sha256,
      version: 0,
      root: '/model/sobject',
      entryCount: 30,
      doubleXorIdentity: true,
    },
    {
      bytes: parsedSobject.bytes,
      sha256: parsedSobject.sha256,
      version: parsedSobject.version,
      root: parsedSobject.root,
      entryCount: parsedSobject.entryCount,
      doubleXorIdentity: parsedSobject.doubleXorIdentity,
      structuralPassed: parsedSobject.structuralPassed,
    },
  );
  check(
    'sobject_dds_grs_structure',
    parsedSobjectDds.structuralPassed &&
      parsedSobjectDds.bytes === INPUT_SPECS.sobjectDdsGrs.bytes &&
      parsedSobjectDds.sha256 === INPUT_SPECS.sobjectDdsGrs.sha256,
    {
      bytes: INPUT_SPECS.sobjectDdsGrs.bytes,
      sha256: INPUT_SPECS.sobjectDdsGrs.sha256,
      version: 0,
      root: '/textures/sobject',
      entryCount: 62,
      doubleXorIdentity: true,
    },
    {
      bytes: parsedSobjectDds.bytes,
      sha256: parsedSobjectDds.sha256,
      version: parsedSobjectDds.version,
      root: parsedSobjectDds.root,
      entryCount: parsedSobjectDds.entryCount,
      doubleXorIdentity: parsedSobjectDds.doubleXorIdentity,
      structuralPassed: parsedSobjectDds.structuralPassed,
    },
  );
  check(
    'sobject_nif_headers',
    sobjectAudit.nifCount === 30 &&
      sobjectAudit.ddsCount === 62 &&
      sobjectAudit.allNifHeadersValid,
    { nifCount: 30, ddsCount: 62, allNifHeadersValid: true },
    {
      nifCount: sobjectAudit.nifCount,
      ddsCount: sobjectAudit.ddsCount,
      allNifHeadersValid: sobjectAudit.allNifHeadersValid,
      nifVersionCounts: sobjectAudit.nifVersionCounts,
    },
  );
  check(
    'sobject_texture_reference_counts',
    sobjectAudit.referenceOccurrences === 62 &&
      sobjectAudit.uniqueReferenceCount === 60,
    { referenceOccurrences: 62, uniqueReferenceCount: 60 },
    {
      referenceOccurrences: sobjectAudit.referenceOccurrences,
      uniqueReferenceCount: sobjectAudit.uniqueReferenceCount,
    },
  );
  const sobjectAnomaliesActual = {
    crossModelReferences: sobjectAudit.anomalies.crossModelReferences,
    duplicateReferences: sobjectAudit.anomalies.duplicateReferences,
    nifsWithoutDdsReferences:
      sobjectAudit.anomalies.nifsWithoutDdsReferences,
    unreferencedDds: sobjectAudit.anomalies.unreferencedDds,
    missingDdsReferences: sobjectAudit.anomalies.missingDdsReferences,
  };
  const sobjectAnomaliesExpected = {
    crossModelReferences: [
      {
        nif: '/1002.NIF',
        reference: '1001_02.DDS',
        expectedPrefix: '1002_',
      },
    ],
    duplicateReferences: [
      {
        nif: '/1004.NIF',
        reference: '1004_01.DDS',
        occurrences: 2,
      },
    ],
    nifsWithoutDdsReferences: ['/1007.NIF'],
    unreferencedDds: ['/1004_02.dds', '/1007_00.dds'],
    missingDdsReferences: [],
  };
  check(
    'sobject_texture_reference_anomalies',
    sobjectAudit.anomaliesPassed &&
      JSON.stringify(sobjectAnomaliesActual) ===
        JSON.stringify(sobjectAnomaliesExpected),
    sobjectAnomaliesExpected,
    sobjectAnomaliesActual,
  );
  check(
    'specials_grs_structure',
    specialsAudit.structuralPassed,
    {
      specials: {
        bytes: INPUT_SPECS.specialsGrs.bytes,
        sha256: INPUT_SPECS.specialsGrs.sha256,
        version: 0,
        root: '/tobjects/specials',
        entryCount: 191,
        nifCount: 190,
      },
      specialsDds: {
        bytes: INPUT_SPECS.specialsDdsGrs.bytes,
        sha256: INPUT_SPECS.specialsDdsGrs.sha256,
        version: 0,
        root: '/textures/specials',
        entryCount: 618,
        ddsCount: 618,
      },
      doubleXorIdentity: true,
    },
    {
      specials: specialsAudit.package,
      specialsDds: specialsAudit.texturesPackage,
      nifCount: specialsAudit.nifCount,
      ddsCount: specialsAudit.ddsCount,
      structuralPassed: specialsAudit.structuralPassed,
    },
  );
  check(
    'specials_dds_grs_structure',
    parsedSpecialsDds.structuralPassed &&
      specialsAudit.ddsCount === 618,
    {
      bytes: INPUT_SPECS.specialsDdsGrs.bytes,
      sha256: INPUT_SPECS.specialsDdsGrs.sha256,
      version: 0,
      root: '/textures/specials',
      entryCount: 618,
      ddsCount: 618,
    },
    {
      ...specialsAudit.texturesPackage,
      ddsCount: specialsAudit.ddsCount,
    },
  );
  check(
    'specials_nif_headers',
    specialsAudit.nifCount === 190 && specialsAudit.allNifHeadersValid,
    { nifCount: 190, allNifHeadersValid: true },
    {
      nifCount: specialsAudit.nifCount,
      allNifHeadersValid: specialsAudit.allNifHeadersValid,
      nifVersionCounts: specialsAudit.nifVersionCounts,
    },
  );
  check(
    'specials_embedded_text_identity',
    specialsAudit.embeddedSpecialsText.entryName === '/specials.txt' &&
      specialsAudit.embeddedSpecialsText.bytes ===
        INPUT_SPECS.specialsText.bytes &&
      specialsAudit.embeddedSpecialsText.sha256 ===
        INPUT_SPECS.specialsText.sha256 &&
      specialsAudit.embeddedSpecialsText.matchesExternalSpecialTxt,
    {
      entryName: '/specials.txt',
      bytes: INPUT_SPECS.specialsText.bytes,
      sha256: INPUT_SPECS.specialsText.sha256,
      matchesExternalSpecialTxt: true,
    },
    specialsAudit.embeddedSpecialsText,
  );
  check(
    'specials_nif_dds_references',
    specialsAudit.nifDdsReferenceOccurrences === 608 &&
      specialsAudit.unresolvedNifDdsReferences.length === 0,
    {
      nifDdsReferenceOccurrences: 608,
      unresolvedNifDdsReferenceCount: 0,
    },
    {
      nifDdsReferenceOccurrences:
        specialsAudit.nifDdsReferenceOccurrences,
      uniqueReferenceCount: specialsAudit.nifDdsUniqueReferenceCount,
      unresolvedNifDdsReferenceCount:
        specialsAudit.unresolvedNifDdsReferences.length,
      unreferencedDdsCount: specialsAudit.unreferencedDdsCount,
    },
  );

  const objectsArchive = JSON.parse(
    rawBuffers.objectsJson.toString('utf8'),
  );
  const environmentArchive = JSON.parse(
    rawBuffers.environmentJson.toString('utf8'),
  );
  const sobjectNifNames = new Set(
    parsedSobject.entries
      .filter((entry) => extensionOf(entry.name) === 'nif')
      .map((entry) => basenameUpper(entry.name)),
  );
  const sobjectNifEntriesByUpperName = new Map(
    parsedSobject.entries
      .filter((entry) => extensionOf(entry.name) === 'nif')
      .map((entry) => [basenameUpper(entry.name), entry]),
  );
  const inputHashes = Object.fromEntries(
    Object.entries(inputs).map(([key, value]) => [key, value.sha256]),
  );
  const objectJoin = buildObjectJoin(objectsArchive, {
    inputHashes,
    sobjectAudit,
    sobjectNifNames,
    sobjectNifEntriesByUpperName,
  });
  const tobSource = parseTobSource(environmentArchive);
  const specialsTable = parseSpecialsTable(
    rawBuffers.specialsText,
    parsedSpecials.entries,
  );
  const tobJoin = buildTobType4Join(
    tobSource,
    environmentArchive,
    specialsTable,
    specialsAudit,
    { inputHashes },
  );

  const objectJoinText = serializeJson(objectJoin);
  const tobJoinText = serializeJson(tobJoin);
  const objectJoinMeta = artifactMetadata(
    objectJoinRelativePath,
    objectJoinText,
  );
  const tobJoinMeta = artifactMetadata(tobJoinRelativePath, tobJoinText);

  const objectJoinSummary = objectJoin.summary;
  const rowsTuple = (row) => [
    row.ObjectSpawnId,
    row.SpawnGroupId,
    row.ObjectId,
    row.CastleId,
  ];
  const sortTuples = (rows) =>
    rows.map(rowsTuple).sort((left, right) => left[0] - right[0]);
  const objectInventoryActual = {
    objectRows: objectJoinSummary.objectRows,
    uniqueObjectIds: objectJoinSummary.uniqueObjectIds,
    objectBaseModelCount: objectJoinSummary.objectBaseModels.length,
    objectBaseModels: objectJoinSummary.objectBaseModels,
    objectSpawnRows: objectJoinSummary.objectSpawnRows,
    uniqueObjectSpawnIds: objectJoinSummary.uniqueObjectSpawnIds,
    spawnGroupRows: objectJoinSummary.spawnGroupRows,
    uniqueSpawnGroupIds: objectJoinSummary.uniqueSpawnGroupIds,
  };
  check(
    'object_source_inventory',
    objectJoinSummary.objectRows === 1204 &&
      objectJoinSummary.uniqueObjectIds === 1204 &&
      objectJoinSummary.objectBaseModels.length === 20 &&
      objectJoinSummary.objectSpawnRows === 2378 &&
      objectJoinSummary.uniqueObjectSpawnIds === 2378 &&
      objectJoinSummary.spawnGroupRows === 32069 &&
      objectJoinSummary.uniqueSpawnGroupIds === 32069,
    {
      objectRows: 1204,
      uniqueObjectIds: 1204,
      objectBaseModelCount: 20,
      objectSpawnRows: 2378,
      uniqueObjectSpawnIds: 2378,
      spawnGroupRows: 32069,
      uniqueSpawnGroupIds: 32069,
    },
    objectInventoryActual,
  );
  const expectedObjectModels = [
    1, 3, 4, 5, 6, 7, 8, 9, 1000, 1001, 1002, 1003, 1004, 1005, 1006,
    1007, 1012, 2000, 2001, 2007,
  ];
  check(
    'object_model_asset_coverage',
    JSON.stringify(objectJoinSummary.objectBaseModels) ===
      JSON.stringify(expectedObjectModels) &&
      JSON.stringify(objectJoinSummary.objectBaseModelsWithoutSobjectNif) ===
        JSON.stringify([1012]) &&
      objectJoinSummary.spawnObjectJoinMissingModelAssets === 0 &&
      objectJoinSummary.type8UsedModels.length === 19 &&
      objectJoinSummary.unreferencedSobjectNifs.length === 11,
    {
      objectBaseModels: expectedObjectModels,
      objectBaseModelsWithoutSobjectNif: [1012],
      spawnObjectJoinMissingModelAssets: 0,
      type8UsedModelCount: 19,
      unreferencedSobjectNifCount: 11,
    },
    {
      objectBaseModels: objectJoinSummary.objectBaseModels,
      objectBaseModelsWithoutSobjectNif:
        objectJoinSummary.objectBaseModelsWithoutSobjectNif,
      spawnObjectJoinMissingModelAssets:
        objectJoinSummary.spawnObjectJoinMissingModelAssets,
      type8UsedModelCount: objectJoinSummary.type8UsedModels.length,
      unreferencedSobjectNifCount:
        objectJoinSummary.unreferencedSobjectNifs.length,
      unreferencedSobjectNifs: objectJoinSummary.unreferencedSobjectNifs,
    },
  );
  const objectJoinCountsActual = {
    objectSpawnMatchedObjectRows:
      objectJoinSummary.objectSpawnMatchedObjectRows,
    objectSpawnMissingObjectRows:
      objectJoinSummary.objectSpawnMissingObjectRows,
    objectSpawnMatchedSpawnGroupRows:
      objectJoinSummary.objectSpawnMatchedSpawnGroupRows,
    objectSpawnMissingSpawnGroupRows:
      objectJoinSummary.objectSpawnMissingSpawnGroupRows,
    objectSpawnFullyMatchedRows:
      objectJoinSummary.objectSpawnFullyMatchedRows,
    spawnObjectJoinRows: objectJoinSummary.spawnObjectJoinRows,
    spawnObjectJoinUniqueSpawnGroups:
      objectJoinSummary.spawnObjectJoinUniqueSpawnGroups,
    spawnGroupType8Rows: objectJoinSummary.spawnGroupType8Rows,
    spawnGroupType8WithoutObjectSpawn:
      objectJoinSummary.spawnGroupType8WithoutObjectSpawn,
  };
  const objectJoinCountsExpected = {
    objectSpawnMatchedObjectRows: 2377,
    objectSpawnMissingObjectRows: 1,
    objectSpawnMatchedSpawnGroupRows: 2376,
    objectSpawnMissingSpawnGroupRows: 2,
    objectSpawnFullyMatchedRows: 2376,
    spawnObjectJoinRows: 2370,
    spawnObjectJoinUniqueSpawnGroups: 2370,
    spawnGroupType8Rows: 2370,
    spawnGroupType8WithoutObjectSpawn: [],
  };
  check(
    'object_spawn_join_counts',
    JSON.stringify(objectJoinCountsActual) ===
      JSON.stringify(objectJoinCountsExpected),
    objectJoinCountsExpected,
    objectJoinCountsActual,
  );
  check(
    'object_spawn_missing_rows',
    JSON.stringify(sortTuples(objectJoin.anomalies.missingObjectRows)) ===
      JSON.stringify([[9900000, 990000, 101, 0]]) &&
      JSON.stringify(
        sortTuples(objectJoin.anomalies.missingSpawnGroupRows),
      ) ===
        JSON.stringify([
          [520002, 5200809, 520002, 0],
          [9900000, 990000, 101, 0],
        ]),
    {
      missingObjectRows: [[9900000, 990000, 101, 0]],
      missingSpawnGroupRows: [
        [520002, 5200809, 520002, 0],
        [9900000, 990000, 101, 0],
      ],
    },
    {
      missingObjectRows: sortTuples(
        objectJoin.anomalies.missingObjectRows,
      ),
      missingSpawnGroupRows: sortTuples(
        objectJoin.anomalies.missingSpawnGroupRows,
      ),
    },
  );
  check(
    'object_spawn_type8_rows',
    objectJoinSummary.spawnObjectJoinRows === 2370 &&
      objectJoinSummary.spawnObjectJoinUniqueSpawnGroups === 2370 &&
      objectJoinSummary.spawnObjectJoinMatchedRows === 2370 &&
      objectJoinSummary.spawnObjectJoinMissingModelAssets === 0,
    {
      rows: 2370,
      uniqueSpawnGroups: 2370,
      matchedRows: 2370,
      missingModelAssets: 0,
    },
    {
      rows: objectJoinSummary.spawnObjectJoinRows,
      uniqueSpawnGroups:
        objectJoinSummary.spawnObjectJoinUniqueSpawnGroups,
      matchedRows: objectJoinSummary.spawnObjectJoinMatchedRows,
      missingModelAssets:
        objectJoinSummary.spawnObjectJoinMissingModelAssets,
    },
  );
  const nonType8Actual = objectJoin.anomalies.nonSpawnGroupType8Rows
    .map((row) => [
      row.ObjectSpawnId,
      row.SpawnGroupId,
      row.ObjectId,
      row.spawnGroupType,
    ])
    .sort((left, right) => left[0] - right[0]);
  const nonType8Expected = [
    [204000, 2040513, 204000, 2],
    [204001, 2040552, 204001, 2],
    [204002, 2040553, 204002, 2],
    [29933180, 2993318, 204000, 2],
    [29933570, 2993357, 204001, 2],
    [29933580, 2993358, 204002, 2],
  ];
  check(
    'object_spawn_non_type8_rows',
    objectJoinSummary.otherMatchedGroupTypeRows === 6 &&
      JSON.stringify(nonType8Actual) === JSON.stringify(nonType8Expected),
    { count: 6, rows: nonType8Expected },
    {
      count: objectJoinSummary.otherMatchedGroupTypeRows,
      rows: nonType8Actual,
    },
  );
  const castleRowsActual = objectJoin.anomalies.nonzeroCastleRows
    .map((row) => [row.ObjectSpawnId, row.CastleId])
    .sort((left, right) => left[0] - right[0]);
  const castleRowsExpected = [
    [100007, 100],
    [100010, 100],
    [100014, 100],
    [100015, 100],
    [100017, 100],
  ];
  const hookIdsActual = objectJoin.anomalies.castleHookCandidateRows
    .map((row) => row.ObjectSpawnId)
    .sort((left, right) => left - right);
  check(
    'object_spawn_castle_rows',
    objectJoinSummary.nonzeroCastleRows === 5 &&
      objectJoinSummary.castleHookCandidateRows === 2 &&
      JSON.stringify(castleRowsActual) === JSON.stringify(castleRowsExpected) &&
      JSON.stringify(hookIdsActual) === JSON.stringify([100007, 100014]),
    {
      nonzeroCastleRows: castleRowsExpected,
      castleHookCandidateIds: [100007, 100014],
    },
    {
      nonzeroCastleRows: castleRowsActual,
      castleHookCandidateIds: hookIdsActual,
    },
  );
  check(
    'object_spawn_duplicate_ids',
    objectJoinSummary.duplicateObjectSpawnIds.length === 0 &&
      objectJoinSummary.duplicateReferencedSpawnGroups.length === 0,
    {
      duplicateObjectSpawnIds: [],
      duplicateReferencedSpawnGroups: [],
    },
    {
      duplicateObjectSpawnIds: objectJoinSummary.duplicateObjectSpawnIds,
      duplicateReferencedSpawnGroups:
        objectJoinSummary.duplicateReferencedSpawnGroups,
    },
  );
  const expectedSpawnModelCounts = {
    1: 2,
    3: 2,
    4: 730,
    5: 669,
    6: 531,
    7: 159,
    8: 159,
    9: 1,
    1000: 29,
    1001: 35,
    1002: 21,
    1003: 2,
    1004: 2,
    1005: 1,
    1006: 19,
    1007: 4,
    2000: 1,
    2001: 2,
    2007: 1,
  };
  check(
    'object_spawn_model_distribution',
    JSON.stringify(objectJoinSummary.objectSpawnModelCounts) ===
      JSON.stringify(expectedSpawnModelCounts),
    expectedSpawnModelCounts,
    objectJoinSummary.objectSpawnModelCounts,
  );
  const objectsWith1012 = objectsArchive.objects.filter(
    (object) => object.model === 1012,
  );
  const type8Uses1012 = objectJoin.rows.some(
    (row) => row.spawnObjectModelId === 1012,
  );
  check(
    'object_spawn_1012_boundary',
    objectsWith1012.length === 1 &&
      objectsWith1012[0]?.ObjectId === 7308544 &&
      type8Uses1012 === false &&
      sobjectNifNames.has('1012.NIF') === false &&
      modelNormalization.fixture1012.normalizedModelId === 112 &&
      modelNormalization.fixture1012.acceptedBy300Gate === true,
    {
      objectsWithModel1012: [{ ObjectId: 7308544, model: 1012 }],
      type8Uses1012: false,
      sobjectArchiveHas1012Nif: false,
      normalizedModelId: 112,
      acceptedBy300Gate: true,
      actualLookup: '/1012.NIF',
    },
    {
      objectsWithModel1012: objectsWith1012.map((object) => ({
        ObjectId: object.ObjectId,
        model: object.model,
      })),
      type8Uses1012,
      sobjectArchiveHas1012Nif: sobjectNifNames.has('1012.NIF'),
      normalizedModelId: modelNormalization.fixture1012.normalizedModelId,
      acceptedBy300Gate: modelNormalization.fixture1012.acceptedBy300Gate,
      actualLookup: modelNormalization.fixture1012.originalLookupEntry,
    },
  );
  check(
    'object_spawn_to_tob_no_join',
    JSON.stringify(objectJoin.contract.objectSpawnToTobType4) ===
      JSON.stringify({ established: false, joinKey: null }) &&
      JSON.stringify(tobJoin.contract.objectSpawnToTobType4) ===
        JSON.stringify({ established: false, joinKey: null }) &&
      JSON.stringify(tobJoin.objectSpawnToTobType4) ===
        JSON.stringify({ established: false, joinKey: null }),
    {
      objectSpawnJoinArtifact: { established: false, joinKey: null },
      tobType4JoinArtifact: { established: false, joinKey: null },
      summaryFlag: false,
    },
    {
      objectSpawnJoinArtifact:
        objectJoin.contract.objectSpawnToTobType4,
      tobType4JoinArtifact: tobJoin.contract.objectSpawnToTobType4,
      tobType4JoinTopLevel: tobJoin.objectSpawnToTobType4,
      summaryFlag:
        tobJoin.summary.objectSpawnToTobType4Established,
    },
  );

  check(
    'tob_file_inventory',
    tobSource.directory.exactFileSetMatch &&
      tobSource.files.length === 39 &&
      tobSource.files.every((file) => file.passed) &&
      tobSource.summary.recordCount === 14455 &&
      tobSource.summary.bytes === 462560,
    {
      fileCount: 39,
      exactFileSetMatch: true,
      allFilesPassed: true,
      recordCount: 14455,
      totalBytes: 462560,
    },
    {
      fileCount: tobSource.files.length,
      exactFileSetMatch: tobSource.directory.exactFileSetMatch,
      allFilesPassed: tobSource.files.every((file) => file.passed),
      recordCount: tobSource.summary.recordCount,
      totalBytes: tobSource.summary.bytes,
      typeCounts: tobSource.summary.typeCounts,
    },
  );
  check(
    'tob_aggregate_identity',
    tobSource.aggregateIdentity.passed &&
      tobSource.aggregateIdentity.sha256 ===
        EXPECTED_TOB_AGGREGATE_SHA256,
    {
      sha256: EXPECTED_TOB_AGGREGATE_SHA256,
      passed: true,
    },
    tobSource.aggregateIdentity,
  );
  check(
    'tob_raw_layout_crosscheck',
    tobSource.environmentCrossCheck.passed &&
      tobSource.environmentCrossCheck.comparedRecordCount === 14455 &&
      tobSource.environmentCrossCheck.mismatchCount === 0,
    {
      comparedRecordCount: 14455,
      mismatchCount: 0,
      passed: true,
    },
    {
      comparedRecordCount:
        tobSource.environmentCrossCheck.comparedRecordCount,
      mismatchCount: tobSource.environmentCrossCheck.mismatchCount,
      passed: tobSource.environmentCrossCheck.passed,
    },
  );
  const expectedType4ByZone = {
    100: 12,
    101: 11,
    102: 92,
    103: 30,
    104: 39,
    120: 17,
    121: 24,
    200: 11,
    201: 180,
    202: 123,
    203: 94,
    204: 234,
    221: 13,
    300: 5,
    301: 137,
    302: 7,
    303: 10,
    321: 10,
    400: 45,
    401: 2,
    402: 3,
    403: 4,
    404: 13,
    405: 15,
    407: 1,
    410: 7,
    500: 4,
    501: 2,
    503: 2,
  };
  const expectedType4Flags = {
    0: 1095,
    1: 6,
    2: 13,
    3: 3,
    32769: 5,
    32770: 15,
    32771: 10,
  };
  check(
    'tob_type4_raw_counts',
    tobJoin.summary.rawType4RecordCount === 1147 &&
      tobJoin.summary.rawType4SourceZoneCount === 29 &&
      tobJoin.summary.rawType4UniqueIdCount === 98 &&
      JSON.stringify(tobJoin.summary.rawType4BySourceZone) ===
        JSON.stringify(expectedType4ByZone) &&
      JSON.stringify(tobJoin.summary.rawType4Flags) ===
        JSON.stringify(expectedType4Flags),
    {
      rawType4RecordCount: 1147,
      rawType4SourceZoneCount: 29,
      rawType4UniqueIdCount: 98,
      rawType4BySourceZone: expectedType4ByZone,
      rawType4Flags: expectedType4Flags,
    },
    {
      rawType4RecordCount: tobJoin.summary.rawType4RecordCount,
      rawType4SourceZoneCount:
        tobJoin.summary.rawType4SourceZoneCount,
      rawType4UniqueIdCount: tobJoin.summary.rawType4UniqueIdCount,
      rawType4BySourceZone: tobJoin.summary.rawType4BySourceZone,
      rawType4Flags: tobJoin.summary.rawType4Flags,
    },
  );
  check(
    'tob_type4_id_coverage',
    tobJoin.summary.tableIdsUsedCount === 90 &&
      JSON.stringify(tobJoin.summary.unusedTableIds) ===
        JSON.stringify([7, 19, 31, 67, 71, 94, 95, 96, 97, 98]) &&
      tobJoin.summary.outsideTableIdsCount === 8 &&
      JSON.stringify(tobJoin.summary.outsideTableIds) ===
        JSON.stringify([100, 101, 102, 103, 104, 105, 106, 107]) &&
      tobJoin.summary.outsideTableRecordCount === 8,
    {
      tableIdsUsedCount: 90,
      unusedTableIds: [7, 19, 31, 67, 71, 94, 95, 96, 97, 98],
      outsideTableIds: [100, 101, 102, 103, 104, 105, 106, 107],
      outsideTableRecordCount: 8,
    },
    {
      tableIdsUsedCount: tobJoin.summary.tableIdsUsedCount,
      unusedTableIds: tobJoin.summary.unusedTableIds,
      outsideTableIds: tobJoin.summary.outsideTableIds,
      outsideTableRecordCount:
        tobJoin.summary.outsideTableRecordCount,
    },
  );
  const modernPerZoneActual = tobJoin.modernScatter.perZone.map((zone) => ({
    zoneId: zone.zoneId,
    rawType4Count: zone.rawType4Count,
    mappedType4Count: zone.mappedType4Count,
    unresolvedType4Count: zone.unresolvedType4Count,
    outOfBoundsType4Count: zone.outOfBoundsType4Count,
  }));
  const modernPerZoneExpected = [
    {
      zoneId: 199,
      rawType4Count: 184,
      mappedType4Count: 176,
      unresolvedType4Count: 8,
      outOfBoundsType4Count: 0,
    },
    {
      zoneId: 299,
      rawType4Count: 642,
      mappedType4Count: 642,
      unresolvedType4Count: 0,
      outOfBoundsType4Count: 0,
    },
    {
      zoneId: 399,
      rawType4Count: 159,
      mappedType4Count: 159,
      unresolvedType4Count: 0,
      outOfBoundsType4Count: 0,
    },
    {
      zoneId: 410,
      rawType4Count: 7,
      mappedType4Count: 7,
      unresolvedType4Count: 0,
      outOfBoundsType4Count: 0,
    },
    {
      zoneId: 499,
      rawType4Count: 83,
      mappedType4Count: 83,
      unresolvedType4Count: 0,
      outOfBoundsType4Count: 0,
    },
    {
      zoneId: 599,
      rawType4Count: 8,
      mappedType4Count: 8,
      unresolvedType4Count: 0,
      outOfBoundsType4Count: 0,
    },
  ];
  check(
    'tob_modern_scatter_counts',
    JSON.stringify(tobJoin.modernScatter.modernZoneIds) ===
      JSON.stringify([199, 299, 399, 410, 499, 599]) &&
      tobJoin.modernScatter.coverageKeyCount === 6136 &&
      tobJoin.modernScatter.type3Count === 5053 &&
      tobJoin.modernScatter.type4Count === 1083 &&
      tobJoin.modernScatter.mappedType4Count === 1075 &&
      tobJoin.modernScatter.unresolvedType4Count === 8 &&
      tobJoin.modernScatter.outOfBoundsType4Count === 0 &&
      JSON.stringify(modernPerZoneActual) ===
        JSON.stringify(modernPerZoneExpected),
    {
      modernZoneIds: [199, 299, 399, 410, 499, 599],
      coverageKeyCount: 6136,
      type3Count: 5053,
      type4Count: 1083,
      mappedType4Count: 1075,
      unresolvedType4Count: 8,
      outOfBoundsType4Count: 0,
      perZone: modernPerZoneExpected,
    },
    {
      modernZoneIds: tobJoin.modernScatter.modernZoneIds,
      coverageKeyCount: tobJoin.modernScatter.coverageKeyCount,
      type3Count: tobJoin.modernScatter.type3Count,
      type4Count: tobJoin.modernScatter.type4Count,
      mappedType4Count: tobJoin.modernScatter.mappedType4Count,
      unresolvedType4Count: tobJoin.modernScatter.unresolvedType4Count,
      outOfBoundsType4Count: tobJoin.modernScatter.outOfBoundsType4Count,
      perZone: modernPerZoneActual,
    },
  );
  check(
    'tob_modern_scatter_crosscheck',
    tobJoin.modernScatter.crossCheck.passed &&
      tobJoin.modernScatter.summaryMatchesEnvironment &&
      tobJoin.modernScatter.crossCheck.coverageCountMatchesSourceRecordCount,
    {
      crossCheckPassed: true,
      summaryMatchesEnvironment: true,
      coverageCountMatchesSourceRecordCount: true,
      mismatchCount: 0,
    },
    {
      crossCheckPassed: tobJoin.modernScatter.crossCheck.passed,
      summaryMatchesEnvironment:
        tobJoin.modernScatter.summaryMatchesEnvironment,
      coverageCountMatchesSourceRecordCount:
        tobJoin.modernScatter.crossCheck.coverageCountMatchesSourceRecordCount,
      mismatchCount: tobJoin.modernScatter.crossCheck.mismatchCount,
    },
  );
  const unresolvedRowsActual = tobJoin.modernScatter.unresolvedType4Rows;
  check(
    'tob_modern_scatter_unresolved',
    JSON.stringify(tobJoin.modernScatter.unresolvedType4ModelIds) ===
      JSON.stringify([100, 101, 102, 103, 104, 105, 106, 107]) &&
      unresolvedRowsActual.length === 8 &&
      unresolvedRowsActual.every(
        (row) =>
          row.sourceZoneId === 100 &&
          row.modernZoneId === 199 &&
          row.flags === 0 &&
          row.status === 'UNRESOLVED_MODEL_REFERENCE' &&
          row.referenceStatus === 'unresolved-model',
      ) &&
      JSON.stringify(unresolvedRowsActual.map((row) => row.recordIndex)) ===
        JSON.stringify([7, 8, 9, 10, 11, 12, 13, 14]) &&
      JSON.stringify(unresolvedRowsActual.map((row) => row.id)) ===
        JSON.stringify([107, 106, 105, 104, 103, 102, 101, 100]),
    {
      idsSorted: [100, 101, 102, 103, 104, 105, 106, 107],
      sourceZoneIds: [100],
      modernZoneIds: [199],
      recordIndexes: [7, 8, 9, 10, 11, 12, 13, 14],
      idsByRecordIndex: [107, 106, 105, 104, 103, 102, 101, 100],
      flags: [0],
      referenceStatus: 'unresolved-model',
    },
    {
      idsSorted: tobJoin.modernScatter.unresolvedType4ModelIds,
      sourceZoneIds: uniqueSorted(
        unresolvedRowsActual.map((row) => row.sourceZoneId),
      ),
      modernZoneIds: uniqueSorted(
        unresolvedRowsActual.map((row) => row.modernZoneId),
      ),
      recordIndexes: unresolvedRowsActual.map((row) => row.recordIndex),
      idsByRecordIndex: unresolvedRowsActual.map((row) => row.id),
      flags: uniqueSorted(unresolvedRowsActual.map((row) => row.flags)),
      referenceStatus: uniqueSorted(
        unresolvedRowsActual.map((row) => row.referenceStatus),
      ),
    },
  );
  check(
    'tob_non_modern_type4',
    tobJoin.nonModernType4.recordCount === 64 &&
      JSON.stringify(tobJoin.nonModernType4.sourceZoneIds) ===
        JSON.stringify([120, 121, 221, 321]) &&
      JSON.stringify(tobJoin.nonModernType4.sourceZoneCounts) ===
        JSON.stringify({ 120: 17, 121: 24, 221: 13, 321: 10 }) &&
      tobJoin.nonModernType4.records.every(
        (record) => record.specialsTableStatus === 'matched-index-0..99',
      ),
    {
      recordCount: 64,
      sourceZoneIds: [120, 121, 221, 321],
      sourceZoneCounts: { 120: 17, 121: 24, 221: 13, 321: 10 },
      allTableIdsWithinZeroToNinetyNine: true,
    },
    {
      recordCount: tobJoin.nonModernType4.recordCount,
      sourceZoneIds: tobJoin.nonModernType4.sourceZoneIds,
      sourceZoneCounts: tobJoin.nonModernType4.sourceZoneCounts,
      allTableIdsWithinZeroToNinetyNine:
        tobJoin.nonModernType4.records.every(
          (record) => record.specialsTableStatus === 'matched-index-0..99',
        ),
    },
  );

  check(
    'specials_table_parse',
    specialsTable.recordCount === 100 &&
      specialsTable.idsContiguousFromZero &&
      specialsTable.invalidLines.length === 0 &&
      JSON.stringify(specialsTable.commentLines) ===
        JSON.stringify([{ line: 101, text: '#' }]) &&
      JSON.stringify(specialsTable.animationFlagCounts) ===
        JSON.stringify({ ani: 8, noani: 92 }),
    {
      recordCount: 100,
      idsContiguousFromZero: true,
      invalidLines: [],
      commentLines: [{ line: 101, text: '#' }],
      animationFlagCounts: { ani: 8, noani: 92 },
    },
    {
      recordCount: specialsTable.recordCount,
      idsContiguousFromZero: specialsTable.idsContiguousFromZero,
      invalidLines: specialsTable.invalidLines,
      commentLines: specialsTable.commentLines,
      animationFlagCounts: specialsTable.animationFlagCounts,
    },
  );
  check(
    'specials_table_archive_matches',
    specialsTable.caseInsensitiveMatchCount === 100 &&
      specialsTable.exactCaseMatchCount === 94 &&
      JSON.stringify(specialsTable.caseOnlyMismatchIds) ===
        JSON.stringify([0, 1, 2, 3, 50, 85]) &&
      specialsTable.unreferencedArchiveNifs.length === 90,
    {
      caseInsensitiveMatchCount: 100,
      exactCaseMatchCount: 94,
      caseOnlyMismatchIds: [0, 1, 2, 3, 50, 85],
      unreferencedArchiveNifCount: 90,
    },
    {
      caseInsensitiveMatchCount:
        specialsTable.caseInsensitiveMatchCount,
      exactCaseMatchCount: specialsTable.exactCaseMatchCount,
      caseOnlyMismatchIds: specialsTable.caseOnlyMismatchIds,
      unreferencedArchiveNifCount:
        specialsTable.unreferencedArchiveNifs.length,
    },
  );
  const exactLangExpected = [
    45, 46, 47, 48, 51, 53, 54, 55, 56, 57, 59, 60, 61, 62, 63, 76, 77,
    78, 79, 81, 82, 83,
  ];
  const missingFlagRows = specialsTable.records.filter(
    (record) => record.missingFourthToken,
  );
  check(
    'specials_table_flag_boundary',
    JSON.stringify(specialsTable.exactLanguageTokenIds) ===
      JSON.stringify(exactLangExpected) &&
      JSON.stringify(specialsTable.nonMatchingFourthTokenRecords) ===
        JSON.stringify([{ id: 49, token: 'lnag' }]) &&
      specialsTable.missingFourthTokenIds.length === 77 &&
      specialsTable.firstFourthTokenId === 45 &&
      JSON.stringify(specialsTable.earlyMissingFourthTokenIds) ===
        JSON.stringify(Array.from({ length: 45 }, (_, index) => index)) &&
      specialsTable.laterMissingFourthTokenIds.length === 32 &&
      missingFlagRows.every(
        (record) =>
          record.languageFlag === null &&
          record.languageFlagStatus ===
            'c-residual-stack-not-determined',
      ) &&
      specialsTable.records.find((record) => record.id === 49)?.languageFlag ===
        false,
    {
      exactLangTokenIds: exactLangExpected,
      nonMatchingFourthTokenRecords: [{ id: 49, token: 'lnag' }],
      missingFourthTokenCount: 77,
      firstFourthTokenId: 45,
      earlyMissingFourthTokenCount: 45,
      laterMissingFourthTokenCount: 32,
      missingFlagStatus: 'c-residual-stack-not-determined',
      id49LanguageFlag: false,
    },
    {
      exactLangTokenIds: specialsTable.exactLanguageTokenIds,
      nonMatchingFourthTokenRecords:
        specialsTable.nonMatchingFourthTokenRecords,
      missingFourthTokenCount:
        specialsTable.missingFourthTokenIds.length,
      firstFourthTokenId: specialsTable.firstFourthTokenId,
      earlyMissingFourthTokenCount:
        specialsTable.earlyMissingFourthTokenIds.length,
      laterMissingFourthTokenCount:
        specialsTable.laterMissingFourthTokenIds.length,
      missingFlagStatus: uniqueSorted(
        missingFlagRows.map((record) => record.languageFlagStatus),
      ),
      id49LanguageFlag: specialsTable.records.find(
        (record) => record.id === 49,
      )?.languageFlag,
    },
  );
  check(
    'tob_type4_table_lookup',
    JSON.stringify(tobJoin.anomalies.outsideSpecialsTableRows) ===
      JSON.stringify([
        { sourceZoneId: 100, recordIndex: 7, id: 107, flags: 0 },
        { sourceZoneId: 100, recordIndex: 8, id: 106, flags: 0 },
        { sourceZoneId: 100, recordIndex: 9, id: 105, flags: 0 },
        { sourceZoneId: 100, recordIndex: 10, id: 104, flags: 0 },
        { sourceZoneId: 100, recordIndex: 11, id: 103, flags: 0 },
        { sourceZoneId: 100, recordIndex: 12, id: 102, flags: 0 },
        { sourceZoneId: 100, recordIndex: 13, id: 101, flags: 0 },
        { sourceZoneId: 100, recordIndex: 14, id: 100, flags: 0 },
      ]) &&
      tobJoin.summary.rawType4RecordCount === 1147 &&
      tobJoin.summary.outsideTableRecordCount === 8,
    {
      outsideRows: [
        { sourceZoneId: 100, recordIndex: 7, id: 107, flags: 0 },
        { sourceZoneId: 100, recordIndex: 8, id: 106, flags: 0 },
        { sourceZoneId: 100, recordIndex: 9, id: 105, flags: 0 },
        { sourceZoneId: 100, recordIndex: 10, id: 104, flags: 0 },
        { sourceZoneId: 100, recordIndex: 11, id: 103, flags: 0 },
        { sourceZoneId: 100, recordIndex: 12, id: 102, flags: 0 },
        { sourceZoneId: 100, recordIndex: 13, id: 101, flags: 0 },
        { sourceZoneId: 100, recordIndex: 14, id: 100, flags: 0 },
      ],
      rawType4RecordCount: 1147,
      outsideTableRecordCount: 8,
    },
    {
      outsideRows: tobJoin.anomalies.outsideSpecialsTableRows,
      rawType4RecordCount: tobJoin.summary.rawType4RecordCount,
      outsideTableRecordCount: tobJoin.summary.outsideTableRecordCount,
    },
  );
  check(
    'tob_type4_artifact_rows',
    tobJoin.rows.length === 1147 &&
      tobJoin.rows.filter(
        (row) => row.specialsTableStatus === 'matched-index-0..99',
      ).length === 1139 &&
      tobJoin.rows.filter(
        (row) => row.specialsTableStatus === 'outside-specials-table',
      ).length === 8 &&
      tobJoin.rows.filter((row) => row.coverage === 'modern-scatter')
        .length === 1083 &&
      tobJoin.rows.filter((row) => row.modernStatus === 'mapped').length ===
        1075 &&
      tobJoin.rows.filter(
        (row) => row.modernStatus === 'unresolved-model',
      ).length === 8 &&
      tobJoin.rows.filter(
        (row) => row.coverage === 'outside-modern-scatter',
      ).length === 64,
    {
      rows: 1147,
      specialsTableMatched: 1139,
      specialsTableOutside: 8,
      modernScatterCovered: 1083,
      modernScatterMapped: 1075,
      modernScatterUnresolved: 8,
      outsideModernScatter: 64,
    },
    {
      rows: tobJoin.rows.length,
      specialsTableMatched: tobJoin.rows.filter(
        (row) => row.specialsTableStatus === 'matched-index-0..99',
      ).length,
      specialsTableOutside: tobJoin.rows.filter(
        (row) => row.specialsTableStatus === 'outside-specials-table',
      ).length,
      modernScatterCovered: tobJoin.rows.filter(
        (row) => row.coverage === 'modern-scatter',
      ).length,
      modernScatterMapped: tobJoin.rows.filter(
        (row) => row.modernStatus === 'mapped',
      ).length,
      modernScatterUnresolved: tobJoin.rows.filter(
        (row) => row.modernStatus === 'unresolved-model',
      ).length,
      outsideModernScatter: tobJoin.rows.filter(
        (row) => row.coverage === 'outside-modern-scatter',
      ).length,
    },
  );
  const grassInstructionIds = clientInstructions
    .filter((entry) => entry.id.startsWith('grass_family_'))
    .map((entry) => entry.id);
  const grassStringAnchor = clientStrings.find(
    (entry) => entry.id === 'grass_detail_path',
  );
  check(
    'tob_grass_family_correction',
    grassInstructionIds.length === 4 &&
      clientInstructions
        .filter((entry) => entry.id.startsWith('grass_family_'))
        .every((entry) => entry.passed) &&
      grassStringAnchor?.passed === true &&
      grassStringAnchor.value === 'Data/zone/%03d/grass%04d%04d.raw' &&
      tobJoin.contract.grassFamilyCorrection.detailPath ===
        grassStringAnchor.value &&
      tobJoin.contract.grassFamilyCorrection.evidenceAddresses.familyWrite ===
        '0x0057bd4e' &&
      tobJoin.contract.grassFamilyCorrection.evidenceAddresses.familyLoadA ===
        '0x0057cc95' &&
      tobJoin.contract.grassFamilyCorrection.evidenceAddresses.familyLoadB ===
        '0x0057cdb0' &&
      tobJoin.contract.grassFamilyCorrection.priorEvidence === 'E70 / RR-W003D',
    {
      grassInstructionIds: [
        'grass_family_write_0x8c',
        'grass_family_guard_0x8d',
        'grass_family_load_0x8c_a',
        'grass_family_load_0x8c_b',
      ],
      grassDetailPath: 'Data/zone/%03d/grass%04d%04d.raw',
      priorEvidenceRetracted: 'E70 / RR-W003D',
      correctedRole: 'grass/terrain family metadata path',
    },
    {
      grassInstructionIds,
      grassInstructionsPassed: clientInstructions
        .filter((entry) => entry.id.startsWith('grass_family_'))
        .every((entry) => entry.passed),
      grassDetailPath: grassStringAnchor?.value ?? null,
      priorEvidenceRetracted:
        tobJoin.contract.grassFamilyCorrection.priorEvidence,
      correctedRole: 'grass/terrain family metadata path',
    },
  );

  const objectJoinTopLevelKeys = [
    'schema',
    'round',
    'evidence',
    'source',
    'resources',
    'contract',
    'summary',
    'anomalies',
    'rows',
  ];
  check(
    'artifact_object_spawn_join',
    JSON.stringify(Object.keys(objectJoin).sort()) ===
      JSON.stringify([...objectJoinTopLevelKeys].sort()) &&
      objectJoin.schema === OBJECT_JOIN_SCHEMA_ID &&
      objectJoin.round === ROUND &&
      objectJoin.evidence === EVIDENCE_ID &&
      objectJoin.rows.length === 2378 &&
      objectJoinMeta.bytes === byteLength(objectJoinText) &&
      objectJoinMeta.lines === lineCount(objectJoinText) &&
      objectJoinMeta.sha256 ===
        sha256(Buffer.from(objectJoinText, 'utf8')) &&
      serializeJson(JSON.parse(objectJoinText)) === objectJoinText,
    {
      topLevelKeys: objectJoinTopLevelKeys,
      schema: OBJECT_JOIN_SCHEMA_ID,
      round: ROUND,
      evidence: EVIDENCE_ID,
      rows: 2378,
      deterministicRoundTrip: true,
    },
    {
      topLevelKeys: Object.keys(objectJoin),
      schema: objectJoin.schema,
      round: objectJoin.round,
      evidence: objectJoin.evidence,
      rows: objectJoin.rows.length,
      deterministicRoundTrip:
        serializeJson(JSON.parse(objectJoinText)) === objectJoinText,
    },
  );
  const tobJoinTopLevelKeys = [
    'schema',
    'round',
    'evidence',
    'objectSpawnToTobType4',
    'source',
    'modernScatter',
    'nonModernType4',
    'specialsTable',
    'contract',
    'summary',
    'anomalies',
    'rows',
  ];
  check(
    'artifact_tob_type4_join',
    JSON.stringify(Object.keys(tobJoin).sort()) ===
      JSON.stringify([...tobJoinTopLevelKeys].sort()) &&
      tobJoin.schema === TOB_JOIN_SCHEMA_ID &&
      tobJoin.round === ROUND &&
      tobJoin.evidence === EVIDENCE_ID &&
      JSON.stringify(tobJoin.objectSpawnToTobType4) ===
        JSON.stringify({ established: false, joinKey: null }) &&
      tobJoin.rows.length === 1147 &&
      tobJoin.specialsTable.records.length === 100 &&
      tobJoinMeta.bytes === byteLength(tobJoinText) &&
      tobJoinMeta.lines === lineCount(tobJoinText) &&
      tobJoinMeta.sha256 === sha256(Buffer.from(tobJoinText, 'utf8')) &&
      serializeJson(JSON.parse(tobJoinText)) === tobJoinText,
    {
      topLevelKeys: tobJoinTopLevelKeys,
      schema: TOB_JOIN_SCHEMA_ID,
      round: ROUND,
      evidence: EVIDENCE_ID,
      objectSpawnToTobType4: { established: false, joinKey: null },
      rows: 1147,
      specialsTableRecords: 100,
      deterministicRoundTrip: true,
    },
    {
      topLevelKeys: Object.keys(tobJoin),
      schema: tobJoin.schema,
      round: tobJoin.round,
      evidence: tobJoin.evidence,
      objectSpawnToTobType4: tobJoin.objectSpawnToTobType4,
      rows: tobJoin.rows.length,
      specialsTableRecords: tobJoin.specialsTable.records.length,
      deterministicRoundTrip:
        serializeJson(JSON.parse(tobJoinText)) === tobJoinText,
    },
  );

  const schema = buildSchema();
  const schemaText = serializeJson(schema);
  const schemaDigest = sha256(Buffer.from(schemaText, 'utf8'));

  const binaryEvidence = {
    server: {
      identity: serverIdentity,
      functionCount: serverFunctions.length,
      functions: serverFunctions,
      callAnchors: serverCalls,
      stringAnchors: serverStrings,
      instructionAnchors: serverInstructions,
      allFingerprintsPassed: serverFunctions.every((entry) => entry.passed),
      allCallAnchorsPassed: serverCalls.every((entry) => entry.passed),
      allStringAnchorsPassed: serverStrings.every((entry) => entry.passed),
      allInstructionAnchorsPassed: serverInstructions.every(
        (entry) => entry.passed,
      ),
    },
    client: {
      identity: clientIdentity,
      functionCount: clientFunctions.length,
      functions: clientFunctions,
      callAnchors: clientCalls,
      stringAnchors: clientStrings,
      instructionAnchors: clientInstructions,
      tableBaseOffsets: clientTableBaseOffsets,
      modelNormalization,
      allFingerprintsPassed: clientFunctions.every((entry) => entry.passed),
      allCallAnchorsPassed: clientCalls.every((entry) => entry.passed),
      allStringAnchorsPassed: clientStrings.every((entry) => entry.passed),
      allInstructionAnchorsPassed: clientInstructions.every(
        (entry) => entry.passed,
      ),
    },
  };

  const corrections = [
    {
      id: 'E88-COR-01',
      subject: 'Runtime Object.model offset',
      previousReading:
        'An earlier note placed model at runtime object +0x1a.',
      correctedReading:
        'Runtime object +0x1c is model (copied from Object.model +0x14); +0x1a is height (copied from Object.height +0x16). Transport is runtime +0x1c -> spawn +0x34 -> wire +0x8e -> client state +0xea.',
      evidence:
        '0x080f9c7a model copy, 0x080f9c88 height copy, 0x0808aaeb spawn copy, 0x0808d65f wire copy, 0x00446f2e/0x0044719d client transport.',
    },
    {
      id: 'E88-COR-02',
      subject: 'Client TOB/specials table base offsets',
      previousReading:
        'Client trees table base was read as object-relative +0x601c.',
      correctedReading:
        'FUN_00578720 uses object-relative bases trees +0x5e1c, grass +0x611c, building +0x641c, objects +0x6b24, specials +0x7de4, noconvert +0x84ec with capacities 64/64/150/400/150/30.',
      evidence:
        'Immediate displacements at 0x00578eb8, 0x00578ed3, 0x00578eeb, 0x00578f03, 0x00578f1b, 0x00578f34 and paired second-path sites.',
    },
    {
      id: 'E88-COR-03',
      subject: 'Model 1012 normalization and lookup',
      previousReading:
        'Model 1012 was described as rejected by normalization.',
      correctedReading:
        'FUN_00422ba0 normalizes 1012 to 112; FUN_00432220 accepts normalized ids below 300, then FUN_00422ac0 loads the original /model/sobject/1012 path. Failure is the absent /1012.NIF entry in sobject.grs, not normalization rejection.',
      evidence:
        'FUN_00422ba0 bytes 0x00422ba0..0x00422be8, FUN_00432220 threshold 0x12c at 0x00432231, deterministic fixtures, and sobject.grs 30-entry inventory.',
    },
    {
      id: 'E88-COR-04',
      subject: 'FUN_0057cc70 attribution',
      previousReading:
        'E70 attributed FUN_0057cc70 to the .tob type4 / building high-elevation branch.',
      correctedReading:
        'FUN_0057cc70 is the grass/terrain family metadata path reached from FUN_0057bbe0/FUN_0057bd70. FUN_00424720(family)==4 is a terrain-family metadata branch, not .tob type4.',
      evidence:
        'Signed byte reads of object +0x8c at 0x0057cc95 and 0x0057cdb0, write at 0x0057bd4e, grass detail path at 0x00808bc4, and the grass loader call chain.',
    },
    {
      id: 'E88-COR-05',
      subject: 'FUN_00578440 language-token boundary',
      previousReading:
        'The language flag was treated as a deterministic per-line boolean based only on the current line tokens.',
      correctedReading:
        'Only an explicit fourth token lang sets the exact-token case; id 49 lnag does not match. For rows lacking a fourth token, local_468/local_434 are not cleared between loop iterations and may compare residual stack state, so the flag is a C boundary and is recorded as null.',
      evidence:
        'FUN_00578440 function fingerprint and byte anchors tolang/lang plus specials.txt 100-row token census (22 exact lang, 1 lnag, 77 missing fourth tokens).',
    },
  ];

  const findings = [
    {
      id: 'RR07U06-E88-01',
      grade: 'A',
      statement:
        'read_objectspawn_table selects distinct ObjectSpawnID, SpawnGroupID, ObjectID and CastleId from SpawnGroup LEFT JOIN ObjectSpawn for SpawnGroup.type=8 and ZoneID; rows are 0x10 bytes and invalid nonzero CastleId values are logged then normalized to 0.',
    },
    {
      id: 'RR07U06-E88-02',
      grade: 'A',
      statement:
        'Of 2,378 ObjectSpawn rows, 2,376 fully join to Object and SpawnGroup, 2,370 satisfy SpawnGroup.type=8, one ObjectID is missing, two SpawnGroupIDs are missing, and six rows reference non-type-8 groups.',
    },
    {
      id: 'RR07U06-E88-03',
      grade: 'A',
      statement:
        'The authoritative SPAWN_OBJECT chain is SpawnGroup.SpawnGroupID -> ObjectSpawn.SpawnGroupID -> ObjectSpawn.ObjectID -> Object.ObjectId -> Object.model -> Resource/sobject.grs:/%04d.NIF.',
    },
    {
      id: 'RR07U06-E88-04',
      grade: 'A',
      statement:
        'The model id travels runtime object +0x1c -> spawn object +0x34 -> 0x01b1 wire record +0x8e -> client state slot +0xea; runtime +0x1a is height.',
    },
    {
      id: 'RR07U06-E88-05',
      grade: 'A/B',
      statement:
        'The type-8 create lifecycle, failure cleanup, castle hook branch, visible send path and despawn order are closed by direct-call and instruction anchors; 0x01b1 uses a 0x12c-byte record with header magic 0xb38c, length 0x128, opcode 0x01b1 and timecode.',
    },
    {
      id: 'RR07U06-E88-06',
      grade: 'A/B',
      statement:
        '1012 normalizes to 112 and passes the <300 gate, but the loader resolves the original /1012.NIF path; sobject.grs has no such entry, so the failure is a missing resource, not a normalization rejection.',
    },
    {
      id: 'RR07U06-E88-07',
      grade: 'A',
      statement:
        'sobject.grs contains 30 valid NIF 4.2.1.0 models and sobject_dds.grs contains 62 DDS assets; 62 texture references produce 60 unique names with cross-model 1001_02.DDS in 1002.NIF, duplicated 1004_01.DDS in 1004.NIF, no DDS references in 1007.NIF and two unreferenced DDS files.',
    },
    {
      id: 'RR07U06-E88-08',
      grade: 'A',
      statement:
        'The 39 raw TOB files total 462,560 bytes and 14,455 32-byte records; raw layouts match environment JSON exactly, including 1,147 type4 records across 29 source zones with 98 unique ids.',
    },
    {
      id: 'RR07U06-E88-09',
      grade: 'A',
      statement:
        'Modern scatter covers 1,083 of the 1,147 raw type4 records: 1,075 map to model assets and 8 are unresolved model ids 100..107 in z100 records 7..14; the remaining 64 raw type4 records lie in source zones 120/121/221/321 outside modern scatter.',
    },
    {
      id: 'RR07U06-E88-10',
      grade: 'A/B',
      statement:
        'specials.txt has 100 contiguous ids 0..99; ids 0..99 are used by 1,139 raw type4 rows and match 100/100 specials.grs NIF basenames case-insensitively (94 exact-case), while ids 100..107 have no table row and correspond to the eight unresolved modern records.',
    },
    {
      id: 'RR07U06-E88-11',
      grade: 'C',
      statement:
        'FUN_00578440 language-flag behavior is a C boundary for rows without a fourth token because loop-local stack slots 468/434 are not reset; id 49 has explicit lnag and does not set lang.',
    },
    {
      id: 'RR07U06-E88-12',
      grade: 'A/B',
      statement:
        'No ObjectSpawn/Object.model to .tob type4 join exists: the former resolves server SPAWN_OBJECT to sobject.grs and the latter resolves client static type4.id through specials.txt to specials.grs.',
    },
    {
      id: 'RR07U06-E88-13',
      grade: 'A',
      statement:
        'FUN_0057cc70 belongs to the grass/terrain family metadata path, and the six FUN_00578720 client tables use offsets trees 0x5e1c, grass 0x611c, building 0x641c, objects 0x6b24, specials 0x7de4 and noconvert 0x84ec.',
    },
  ];

  const residuals = [
    {
      id: 'RR07U06-E88-R01',
      grade: 'C',
      item:
        'FUN_00578440 language flag for rows lacking a fourth token',
      impact:
        'Cannot claim a deterministic per-row lang boolean without establishing initialization/residual-stack behavior in the original runtime.',
      nextEvidence:
        'Run the original client on a controlled specials.txt fixture and observe the parsed row flags, or trace stack-slot initialization in a dynamic debugger.',
    },
    {
      id: 'RR07U06-E88-R02',
      grade: 'C',
      item: 'Castle hook runtime branch for the two candidate hook rows',
      impact:
        'Static join and address predicates close the hook branch, but live castle state and point-object lookup outcomes are not executed.',
      nextEvidence:
        'Run zoned against a minimal castle fixture containing valid/invalid CastleId and matching/missing point objects, and capture the resulting spawn lifecycle.',
    },
    {
      id: 'RR07U06-E88-R03',
      grade: 'C',
      item: '64 raw type4 records outside modern scatter',
      impact:
        'Their raw TOB placement and specials.txt names are known, but no modern-zone scatter mapping exists for source zones 120/121/221/321.',
      nextEvidence:
        'Decide from original client map/zone loading whether these non-modern source zones remain archived or are remapped in a later modern composition pass.',
    },
    {
      id: 'RR07U06-E88-R04',
      grade: 'C',
      item: 'Eight raw type4 ids 100..107 with no specials.txt rows',
      impact:
        'Modern scatter exposes them as unresolved model references; their intended models cannot be inferred from table ids.',
      nextEvidence:
        'Inspect original map-specific overrides or runtime logs for ids 100..107, or quarantine them explicitly in the asset pipeline.',
    },
    {
      id: 'RR07U06-E88-R05',
      grade: 'C',
      item: 'Three ObjectSpawn rows with missing Object/SpawnGroup links',
      impact:
        'Legacy DB contains one missing ObjectID and two missing SpawnGroupIDs; a strict join will drop or quarantine them.',
      nextEvidence:
        'Confirm whether these rows are retired fixtures, orphan data, or require explicit missing-link policy in the importer.',
    },
    {
      id: 'RR07U06-E88-R06',
      grade: 'C',
      item: 'Sobject material-binding anomalies',
      impact:
        'Cross-model, duplicate and missing DDS references must be preserved verbatim; heuristic texture substitution would diverge from the original archive.',
      nextEvidence:
        'Capture original client render logs/material bindings for 1002.NIF, 1004.NIF and 1007.NIF under controlled assets.',
    },
    {
      id: 'RR07U06-E88-R07',
      grade: 'C',
      item: 'End-to-end spawn/despawn wire playback',
      impact:
        'The 0x01b1 record and lifecycle order are statically closed, but no live-session capture has confirmed timing and visibility interactions.',
      nextEvidence:
        'Capture 0x01b1 and despawn opcodes from an original client/server session while moving across spawn visibility boundaries.',
    },
    {
      id: 'RR07U06-E88-R08',
      grade: 'C',
      item: 'Final grass-family slope/mesh mapping inside FUN_0057cc70',
      impact:
        'E88 corrects the attribution and anchors the metadata family reads, but the complete downstream rendering matrix remains outside this round.',
      nextEvidence:
        'Continue FUN_0057cc70 and FUN_00581850 with a single grass-family fixture and verify against original rendered terrain detail.',
    },
    {
      id: 'RR07U06-E88-R09',
      grade: 'C',
      item:
        'Client specials.grs case-folding semantics and texture material resolver',
      impact:
        'All 100 table names match case-insensitively and all 608 NIF DDS references resolve by basename, but the exact runtime case-fold and material-slot implementation is not executed.',
      nextEvidence:
        'Trace FUN_005843f0/FUN_005823b0 and FUN_0041cf10 on a mixed-case specials fixture and record loaded resource names.',
    },
  ];

  const implementationRequirements = [
    'Use SpawnGroup.SpawnGroupID -> ObjectSpawn.SpawnGroupID only when SpawnGroup.type == 8; do not attach type2 or orphan rows to the SPAWN_OBJECT path.',
    'Join ObjectSpawn.ObjectID to Object.ObjectId, then Object.model to sobject.grs:/%04d.NIF; preserve missing Object/ObjectSpawn links as explicit quarantine diagnostics.',
    'Carry the model id with offsets runtime object +0x1c -> spawn +0x34 -> wire +0x8e -> client state +0xea and never confuse +0x1a height with model.',
    'Parse 0x01b1 as a 0x12c-byte record with magic 0xb38c, declared length 0x128, opcode 0x01b1, source type bits shifted to wire type, model at +0x8e and type at +0x98.',
    'Implement the create order make_object -> add_object -> make_spawn_object -> add_spawn -> dirty zone -> trigger effect, and cleanup on make_spawn_object/add_spawn failure.',
    'Implement despawn order visible despawn -> gone-away list -> visibility dirty clear -> delete_spawn -> delete_object.',
    'Resolve .tob type4 independently: type4.id 0..99 -> specials.txt[id] -> case-insensitive specials.grs basename; leave ids 100..107 and the 64 non-modern records explicitly unresolved/unmapped.',
    'Normalize sobject model ids with FUN_00422ba0 (1012 -> 112) but perform the resource lookup with the original id; do not substitute 112.NIF for 1012.NIF.',
    'Preserve sobject.grs texture reference anomalies exactly, including 1002.NIF -> 1001_02.DDS, duplicate 1004_01.DDS in 1004.NIF, 1007.NIF with no DDS reference, and the two unreferenced DDS entries.',
    'Keep the six client table offsets and capacities synchronized with FUN_00578720, and treat FUN_0057cc70 as grass/terrain family metadata rather than .tob type4.',
  ];

  const notChangedInThisRound = [
    'No runtime game server, web client, importer or map renderer code was modified.',
    'No shared knowledge-base index, CSV, resource archive or extracted asset was modified.',
    'No git commit, branch, pull request, issue, project or GitHub Actions state was changed.',
    'Only the E88 verification script, four deterministic JSON artifacts and the E88 Obsidian analysis note are in scope for this round.',
  ];

  const evidence = {
    schema: EVIDENCE_SCHEMA_ID,
    round: ROUND,
    evidence: EVIDENCE_ID,
    chain: CHAIN,
    priority: PRIORITY,
    date: EVIDENCE_DATE,
    scope: {
      included: [
        'Read-only ELF32/PE32 fingerprint and anchor verification for server spawn/despawn/object paths and client 0x01b1/toobjects dispatch.',
        'Exhaustive recomputation of ObjectSpawn/Object/SpawnGroup joins and sobject.grs texture references.',
        'Independent parsing of 39 raw TOB files, specials.txt, specials.grs, specials_dds.grs and modern scatter coverage.',
        'Deterministic artifacts plus a JSON Schema 2020-12 contract for evidence and both join artifacts.',
      ],
      excluded: [
        'Live server/client execution, packet capture and dynamic castle-hook or stack-residue observation.',
        'New three-dimensional rendering, collision, terrain, NPC AI or gameplay implementation.',
        'Inference of a join where the original implementation establishes none.',
      ],
      readOnlyBoundary:
        'Inputs were read without modifying binaries, archives, imports, runtime code, shared indices or external services.',
    },
    evidenceBoundaries: {
      A: 'Exact identities, hashes, headers, bytes, raw record fields and deterministic table joins recomputed from inputs.',
      B: 'Control-flow order and predicates proved by direct-call/instruction/string anchors and deterministic model fixtures, without live execution.',
      C: 'Residual stack behavior, runtime material binding, live castle hooks and missing-link policy require dynamic or explicit product policy.',
      D: 'Original-client live packet/resource capture remains required for timing, visibility and end-to-end replay equivalence.',
    },
    script: 'gayax-web/scripts/verify-map-object-join.mjs',
    inputs,
    binaryEvidence,
    resourceEvidence: {
      sobject: sobjectAudit,
      specials: specialsAudit,
    },
    objectSpawnJoin: {
      artifact: objectJoinMeta,
      schema: objectJoin.schema,
      summary: objectJoin.summary,
      contract: objectJoin.contract,
      anomalies: objectJoin.anomalies,
    },
    tobType4Join: {
      artifact: tobJoinMeta,
      schema: tobJoin.schema,
      summary: tobJoin.summary,
      contract: tobJoin.contract,
      anomalies: tobJoin.anomalies,
    },
    corrections,
    findings,
    residuals,
    implementationRequirements,
    notChangedInThisRound,
    output: {
      evidence: evidenceRelativePath,
      schema: schemaRelativePath,
      schemaSha256: schemaDigest,
      objectSpawnJoin: objectJoinMeta,
      tobType4Join: tobJoinMeta,
    },
    checks,
    summary: {
      total: 0,
      passed: 0,
      failed: 0,
      failedChecks: [],
      status: 'failed',
    },
  };

  const actualTopLevelKeys = Object.keys(evidence)
    .slice()
    .sort();
  const scheduleExpectedTopLevelKeys = Object.keys(schema.properties)
    .slice()
    .sort();
  const requiredTopLevelKeys = schema.required.slice().sort();
  const schemaRoundTrip = serializeJson(JSON.parse(schemaText)) === schemaText;
  const evidenceScaffoldRoundTrip =
    serializeJson(JSON.parse(serializeJson(evidence))) === serializeJson(evidence);
  check(
    'schema_contract',
    schema.$schema === 'https://json-schema.org/draft/2020-12/schema' &&
      schema.type === 'object' &&
      schema.additionalProperties === false &&
      JSON.stringify(requiredTopLevelKeys) ===
        JSON.stringify(scheduleExpectedTopLevelKeys) &&
      JSON.stringify(requiredTopLevelKeys) ===
        JSON.stringify(actualTopLevelKeys) &&
      schema.$defs.objectSpawnJoinArtifact !== undefined &&
      schema.$defs.tobType4JoinArtifact !== undefined &&
      schema['x-artifactSchemas'].objectSpawnJoin.schemaId ===
        OBJECT_JOIN_SCHEMA_ID &&
      schema['x-artifactSchemas'].tobType4Join.schemaId ===
        TOB_JOIN_SCHEMA_ID &&
      schemaDigest ===
        sha256(Buffer.from(serializeJson(buildSchema()), 'utf8')) &&
      evidence.output.schemaSha256 === schemaDigest &&
      schemaRoundTrip,
    {
      draft: 'https://json-schema.org/draft/2020-12/schema',
      topLevelRequired: EVIDENCE_TOP_LEVEL_KEYS,
      propertyCount: Object.keys(schema.properties).length,
      artifactDefinitions: [
        OBJECT_JOIN_SCHEMA_ID,
        TOB_JOIN_SCHEMA_ID,
      ],
      deterministicRoundTrip: true,
    },
    {
      draft: schema.$schema,
      topLevelRequired: schema.required,
      propertyCount: Object.keys(schema.properties).length,
      actualTopLevelKeys,
      requiredEqualsProperties:
        JSON.stringify(requiredTopLevelKeys) ===
        JSON.stringify(scheduleExpectedTopLevelKeys),
      artifactDefinitionsPresent:
        schema.$defs.objectSpawnJoinArtifact !== undefined &&
        schema.$defs.tobType4JoinArtifact !== undefined,
      schemaShaMatchesBuild:
        schemaDigest ===
        sha256(Buffer.from(serializeJson(buildSchema()), 'utf8')),
      evidenceOutputSchemaShaMatches: evidence.output.schemaSha256 === schemaDigest,
      deterministicRoundTrip: schemaRoundTrip,
    },
  );
  check(
    'evidence_structure',
    JSON.stringify(actualTopLevelKeys) ===
      JSON.stringify(requiredTopLevelKeys) &&
      evidence.schema === EVIDENCE_SCHEMA_ID &&
      evidence.round === ROUND &&
      evidence.evidence === EVIDENCE_ID &&
      evidence.chain === CHAIN &&
      evidence.priority === PRIORITY &&
      evidence.date === EVIDENCE_DATE &&
      evidence.checks.every(
        (entry) =>
          typeof entry.id === 'string' &&
          typeof entry.passed === 'boolean' &&
          'expected' in entry &&
          'actual' in entry,
      ),
    {
      topLevelKeys: requiredTopLevelKeys,
      identity: {
        schema: EVIDENCE_SCHEMA_ID,
        round: ROUND,
        evidence: EVIDENCE_ID,
        chain: CHAIN,
        priority: PRIORITY,
        date: EVIDENCE_DATE,
      },
      checksWellFormed: true,
    },
    {
      topLevelKeys: actualTopLevelKeys,
      identity: {
        schema: evidence.schema,
        round: evidence.round,
        evidence: evidence.evidence,
        chain: evidence.chain,
        priority: evidence.priority,
        date: evidence.date,
      },
      checksWellFormed: evidence.checks.every(
        (entry) =>
          typeof entry.id === 'string' &&
          typeof entry.passed === 'boolean' &&
          'expected' in entry &&
          'actual' in entry,
      ),
    },
  );
  check(
    'serialization_roundtrip',
    schemaRoundTrip &&
      evidenceScaffoldRoundTrip &&
      serializeJson(JSON.parse(objectJoinText)) === objectJoinText &&
      serializeJson(JSON.parse(tobJoinText)) === tobJoinText &&
      objectJoinText.endsWith('\n') &&
      tobJoinText.endsWith('\n') &&
      schemaText.endsWith('\n'),
    {
      schemaRoundTrip: true,
      evidenceRoundTrip: true,
      objectSpawnJoinRoundTrip: true,
      tobType4JoinRoundTrip: true,
      allEndWithLf: true,
    },
    {
      schemaRoundTrip,
      evidenceRoundTrip: evidenceScaffoldRoundTrip,
      objectSpawnJoinRoundTrip:
        serializeJson(JSON.parse(objectJoinText)) === objectJoinText,
      tobType4JoinRoundTrip:
        serializeJson(JSON.parse(tobJoinText)) === tobJoinText,
      allEndWithLf:
        objectJoinText.endsWith('\n') &&
        tobJoinText.endsWith('\n') &&
        schemaText.endsWith('\n'),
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
  const evidenceText = serializeJson(evidence);
  const evidenceDigest = sha256(Buffer.from(evidenceText, 'utf8'));

  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(projectRoot, objectJoinRelativePath),
    objectJoinText,
    'utf8',
  );
  fs.writeFileSync(
    path.join(projectRoot, tobJoinRelativePath),
    tobJoinText,
    'utf8',
  );
  fs.writeFileSync(path.join(projectRoot, schemaRelativePath), schemaText, 'utf8');
  fs.writeFileSync(path.join(projectRoot, evidenceRelativePath), evidenceText, 'utf8');

  process.stdout.write(
    `${JSON.stringify(
      {
        evidence: evidenceRelativePath,
        evidenceBytes: byteLength(evidenceText),
        evidenceLines: lineCount(evidenceText),
        evidenceSha256: evidenceDigest,
        schema: schemaRelativePath,
        schemaBytes: byteLength(schemaText),
        schemaLines: lineCount(schemaText),
        schemaSha256: schemaDigest,
        objectSpawnJoin: objectJoinMeta,
        tobType4Join: tobJoinMeta,
        checks: evidence.summary,
      },
      null,
      2,
    )}\n`,
  );
  if (evidence.summary.failed > 0) process.exitCode = 1;
}

main();
