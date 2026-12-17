import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { extractVmdkFiles } from './import-gayax-patrol-nodes.js';
import { readLegacyTableBuffers } from './legacy-mysql.js';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e94-dynamic-scene-doors';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const writeMode = process.argv.includes('--write');

const tempServerRoot =
  process.env.GAYAX_E94_SERVER_ROOT ||
  path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const zonedPath =
  process.env.GAYAX_E94_ZONED_PATH ||
  path.join(tempServerRoot, 'game', 'newworld', 'zoned', 'zoned');
const tinfoDirectory =
  process.env.GAYAX_E94_TINFO_DIR || path.dirname(zonedPath);
const vmdkDirectory =
  process.env.GAYAX_E94_VMDK_DIR ||
  path.join(
    projectRoot,
    'Gayax辉煌服务端',
    'Gayax辉煌服务端',
    'Red Hat Linux',
    'Red Hat Linux',
  );

const ROUND = 42;
const EVIDENCE_ID = 'E94';
const TARGET_ID = 'RR-07-U09';
const EVIDENCE_DATE = '2026-12-18';
const SUSPECTED_READINESS = 'C-lead';
const EVIDENCE_SCHEMA = 'gayax-e94-dynamic-scene-doors-evidence-v1';
const EVENT_SCHEMA = 'gayax-e94-event-contract-v1';
const OBJECT_SCHEMA = 'gayax-e94-object-catalog-census-v1';
const LINKMOB_SCHEMA = 'gayax-e94-linkmob-census-v1';
const PATROL_WATER_SCHEMA = 'gayax-e94-patrol-water-census-v1';

const INPUT_SPECS = Object.freeze({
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
  contentJson: {
    logicalPath: 'gayax-web/imports/gayax-content.json',
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  patrolNodesJson: {
    logicalPath: 'gayax-web/imports/gayax-patrol-nodes.json',
    bytes: 340_605,
    sha256: '5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc',
  },
  waterAssetsJson: {
    logicalPath: 'gayax-web/imports/gayax-water-assets.json',
    bytes: 521_273,
    sha256: '06778b75bac027b3abc39881716bd01bbb8bbadc9ffef8c3732f8998f6b787f6',
  },
});

const EVENT_FILE_SPECS = Object.freeze({
  frm: {
    path: '/lib/mysql/NewWorld/Event.frm',
    bytes: 9_042,
    sha256: '169a030cd7aa42af3b973666f4c1981c929e7cc3945c5ae770f3cc7e096c712a',
    inode: 5_488_669,
  },
  myd: {
    path: '/lib/mysql/NewWorld/Event.MYD',
    bytes: 0,
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    inode: 5_488_671,
  },
  myi: {
    path: '/lib/mysql/NewWorld/Event.MYI',
    bytes: 1_024,
    sha256: '7675fd6dfdc4244ba947d78d40885a47c8e6f09af14e2c5b75f5c1f07f418165',
    inode: 5_488_670,
  },
});

const VMDK_DESCRIPTOR_EXPECTATION = Object.freeze({
  name: 'Red Hat Linux.vmdk',
  bytes: 1_887,
  sha256: '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
});

const FUNCTION_SPECS = Object.freeze([
  {
    name: 'count_eventdef_table',
    address: 0x08059bd8,
    size: 258,
    sha256: 'cb151de4d9540676087a06d40168409d4456ec904344cfffa879868900fc92ad',
    calls: {},
  },
  {
    name: 'read_eventdef_table',
    address: 0x08059cdc,
    size: 925,
    sha256: 'e9c18a20b20b67d965c28a132cb0aa8bb829e8f8bfd239428ac08194c31ec061',
    calls: {},
  },
  {
    name: 'tick_object_door_manage',
    address: 0x080620f8,
    size: 446,
    sha256: '1fb98295ab0e812f7f4b5979d7be661fbf63be553076cfa2d90fcbc4118478f9',
    calls: {
      find_spawn_object: 2,
      spawn_set_dirty_status: 1,
      perform_hint_and_syncs: 1,
      find_castle: 1,
      save_castle: 1,
      despawn_object_announce: 1,
    },
  },
  {
    name: 'tick_object_barrier_manage',
    address: 0x080622b8,
    size: 338,
    sha256: 'bf8258bb628135358153376faf3bace274fae04a38b9e725747e3a8a8986c98e',
    calls: {
      find_spawn_object: 1,
      despawn_object_announce: 1,
      spawn_set_dirty_status: 1,
      perform_hint_and_syncs: 1,
    },
  },
  {
    name: 'tick_update',
    address: 0x08062868,
    size: 1_350,
    sha256: '7c562bbdb374ec479b24c0c98ecda49aaecd24698f52420a0fabbefc9c31d701',
    calls: {
      process_deleted_guild_char: 1,
      tick_spawngroup_repop_check: 1,
      tick_object_door_manage: 1,
      tick_object_barrier_manage: 1,
      tick_castle_manage: 1,
      process_event_cause_trigger_effect: 1,
      interpret_and_execute_eventeffect: 1,
    },
  },
  {
    name: 'heartbeat',
    address: 0x080632b0,
    size: 419,
    sha256: 'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa',
    calls: {
      perform_get_neighbor: 1,
      perform_cast: 1,
      perform_hint_and_syncs: 1,
      perform_eventcheck: 1,
      tick_update: 1,
      perform_on_zoning_state: 1,
      check_and_process_closing_zone: 1,
    },
  },
  {
    name: 'is_valid_eventeffect_type',
    address: 0x08063954,
    size: 151,
    sha256: 'b7ba6381c397981bb093af5cdbb5c9161aaf7d62e0b1fac05b08b62bb0fe71c5',
    calls: {},
  },
  {
    name: 'interpret_and_execute_eventeffect',
    address: 0x080639ec,
    size: 1_147,
    sha256: '1563eeb97a3fee01ef7c606a44dc987fec6bc448cee6cf58cbcc72d3122a707b',
    calls: {
      is_valid_eventeffect_type: 1,
      spawn_npc_in_group: 1,
      spawngroup_id2idx: 1,
      despawn_npc_spawngroupid: 1,
      find_spawn_with_spawngroup_id: 1,
      despawn_object_announce: 1,
      report_zonestatus: 1,
      find_spawn_object_spgid: 2,
    },
  },
  {
    name: 'add_to_eventeffect_que',
    address: 0x08063e68,
    size: 235,
    sha256: '292f2963ea4106ff1c82d68fac8d5a334ce30d96aaf556d5b8bb08e15f357c94',
    calls: {},
  },
  {
    name: 'make_eventeffect_and_add_it',
    address: 0x08063f54,
    size: 199,
    sha256: '5aa30221e1d172645cf0b417967e73cb57884d477d66e8d4080dd00727bc4136',
    calls: {
      is_valid_eventeffect_type: 1,
      add_to_eventeffect_que: 1,
    },
  },
  {
    name: 'process_event_cause_trigger_effect',
    address: 0x0806401c,
    size: 687,
    sha256: 'a9a3e0417cdecf10e0a50db65944cece73122be011a0d5c74b346227b7a3516d',
    calls: {
      make_eventeffect_and_add_it: 1,
    },
  },
  {
    name: 'read_spawngroup_table',
    address: 0x08056d4c,
    size: 1_502,
    sha256: '18e8d0abf8e440b32ab3a9813114aa3e6c218b8451f69a968b1186f682f814bc',
    calls: {
      count_patrol_path: 1,
      read_patrol_path: 1,
    },
  },
  {
    name: 'make_spawn_object',
    address: 0x0808aa4c,
    size: 575,
    sha256: '095c85ebb9e78421699bc619e04c0027147ef0b5991263167e8e003eb7483281',
    calls: {},
  },
  {
    name: 'spawn_object_in_group',
    address: 0x0808bc9c,
    size: 579,
    sha256: '7b06889d427df242b87b4b1514c0f0a663efe80449ec8a659ac67294fc299a0b',
    calls: {
      object_id2idx: 1,
      make_object: 1,
      add_object: 1,
      make_spawn_object: 1,
      add_spawn: 1,
      delete_object: 2,
      spawn_set_dirty_zonespawn: 1,
      find_castle: 1,
      spawn_object_hook: 1,
      process_event_cause_trigger_effect: 1,
    },
  },
  {
    name: 'despawn_object_announce',
    address: 0x0808c774,
    size: 114,
    sha256: 'a5e7a765b656a7cdde39119bd28f1d807bb353964c8f81b8f3703b0d48504d0f',
    calls: {
      send_zone_despawn_to_visible: 1,
      spawn_gone_away_from_list: 1,
      session_clear_vis_dirty: 1,
      delete_spawn: 1,
      delete_object: 1,
    },
  },
  {
    name: 'find_spawn_object',
    address: 0x0808c844,
    size: 91,
    sha256: '33cb2da0d50a1deccbeb091e7b6943f8aec6d75c5a5ea3215bf8721ae2ae2bae',
    calls: {},
  },
  {
    name: 'find_spawn_object_spgid',
    address: 0x0808f550,
    size: 99,
    sha256: '9fdf118b4b5b2870e2ebe1c5cc4126de065b9405957aeaaab05d761d9fbd2f65',
    calls: {},
  },
  {
    name: 'get_zPos_on_path',
    address: 0x080a81b0,
    size: 1_663,
    sha256: 'e8e65ca55dc65b6054cd6eafe5711303fa3fe7000a16a80540512e773e05f619',
    calls: {
      get_zPos_on_map: 1,
      is_spawn_in_water: 7,
    },
  },
  {
    name: 'spawn_generate_randomwalk_goal',
    address: 0x080a8830,
    size: 994,
    sha256: '817dc294ff3cc318421b496ded34063043c85dd1def159099153f4a2416f5afb',
    calls: {
      find_spawn: 1,
      number: 4,
      is_forbid_position: 1,
      get_closest_edge: 1,
      is_point_in_water: 1,
      get_zPos_on_map_position: 1,
    },
  },
  {
    name: 'status_killed_spawn',
    address: 0x080ba8b0,
    size: 805,
    sha256: 'e2c79b270613a805aec89373c5776f797a620b807eda76c6379cf01de08a00b4',
    calls: {
      spawn_set_dirty_status: 4,
      process_event_cause_trigger_effect: 4,
      check_out_linkmob: 1,
      is_attackable_object: 1,
      spawngroup_id2idx: 1,
    },
  },
  {
    name: 'is_attackable_object',
    address: 0x080bae60,
    size: 243,
    sha256: 'be2c98d2065b0d3c21e014a9f03de9c80d7e4a6d96d8845c6022585504899e9c',
    calls: {
      find_castle: 1,
    },
  },
  {
    name: 'generate_flee_goal',
    address: 0x080c0f28,
    size: 1_013,
    sha256: 'a8847d5b6f8442814fdbd2a85488c3cd67fbd4896f20ffce7ab99239b05a833d',
    calls: {
      has_patrol_path: 1,
      is_point_in_water: 1,
      get_zPos_on_map_position: 1,
      is_forbid_position: 1,
    },
  },
  {
    name: 'make_object',
    address: 0x080f9bb0,
    size: 696,
    sha256: '1477ec6729601442b760656e52a1cfb4f38de961c806d913951a93720678742a',
    calls: {
      alloc_new_objectid: 1,
      find_castle: 1,
      get_castle_object_stat_table_value: 1,
    },
  },
  {
    name: 'read_zone_tinfo',
    address: 0x080fa9f4,
    size: 1_048,
    sha256: 'a6b8cf8a07783370970c3c981c22f539bbcf5a013238c1618c5a59edd316608a',
    calls: {},
  },
  {
    name: 'relocate_spawn_on_tinfo',
    address: 0x080fafe0,
    size: 284,
    sha256: 'f2c193f1cf99e4ca971e353bb0f5244768332ca7d43b217bb290082af611f8dc',
    calls: {
      is_blocking_spawn: 1,
    },
  },
  {
    name: 'is_spawn_in_water',
    address: 0x080fb400,
    size: 254,
    sha256: 'bc6da1ce6632871a54e151ba18dcac42005301b8f362b018f3f1d2a551be38c4',
    calls: {},
  },
  {
    name: 'is_point_in_water',
    address: 0x080fb500,
    size: 250,
    sha256: 'd2a10e430cca26c608706643c3e0fc777a100e5997af811342f7c842d2c057b0',
    calls: {},
  },
  {
    name: 'perform_eventcheck',
    address: 0x08115394,
    size: 98,
    sha256: '8fd64d00d692c1f6398952b3fe7247104525d46c48ae21b8857411bf2849ed38',
    calls: {
      get_current_pulse: 1,
      do_event_process: 1,
      delete_eventmsg: 1,
    },
  },
  {
    name: 'spawn_linkmob_in_group',
    address: 0x08116f28,
    size: 438,
    sha256: '102d2ac5577dcd4fa03caf543a066e1f502caeaec7dfa8af03fd3bceb9f77375',
    calls: {
      mob_id2idx: 1,
      make_npc: 1,
      relocate_linkmob: 1,
      add_npc: 1,
      make_spawn_npc_announce: 1,
      check_in_linkmob: 1,
    },
  },
  {
    name: 'relocate_linkmob',
    address: 0x081170e0,
    size: 219,
    sha256: '0a5df6680bdc63a3b9916d632316d06299bff7d139881bd709960adfc754460b',
    calls: {
      number: 2,
    },
  },
  {
    name: 'relocate_linkmob_randomwalk_goal',
    address: 0x081171bc,
    size: 309,
    sha256: '2aea84f7c41c2aa060520e947f6031ffc02551833d500eb44953280086270ccf',
    calls: {
      number: 2,
      is_point_in_water: 1,
      get_zPos_on_map_position: 1,
    },
  },
  {
    name: 'init_linkmob_spawn',
    address: 0x081172f4,
    size: 83,
    sha256: 'b25b8b73ec96f2e20056ef371a34620762b27eabd1ff6ec8a66e2471368e5393',
    calls: {},
  },
  {
    name: 'check_in_linkmob',
    address: 0x08117348,
    size: 154,
    sha256: '92eef843f157e40aa8b64d4cf29ae11ae416bc3178c50941e1ba91421af68fe0',
    calls: {
      find_linkmob_sp_idx: 1,
    },
  },
  {
    name: 'check_out_linkmob',
    address: 0x081173e4,
    size: 157,
    sha256: 'e16f9e57ed5e5b47b9ac4c0f442dd9389d51353f6bfd801ac06df9d5cfab0464',
    calls: {
      find_linkmob_sp_idx: 1,
    },
  },
  {
    name: 'find_linkmob_sp_idx',
    address: 0x08117484,
    size: 79,
    sha256: '7aa701f2f4eda4657dd511b0178d4e476e99f861b8843be74515b4ae202bc82f',
    calls: {},
  },
  {
    name: 'get_linkmob_idx',
    address: 0x081174d4,
    size: 52,
    sha256: '63d604649cb1fc746d93d73ebf1ccd24187c0cd953d6f4ef54cb52fffe24f9a4',
    calls: {},
  },
  {
    name: 'is_chief_linkmob',
    address: 0x08117508,
    size: 139,
    sha256: 'd13d427176ea2cf8dcb861ff638a4f66fb669b70d9ead58453d620ebaab5076c',
    calls: {
      get_linkmob_idx: 1,
    },
  },
  {
    name: 'get_soldier_linkmob_spawnid',
    address: 0x08117594,
    size: 214,
    sha256: '4f22cabcc2d6c23b4cf3f495e6b99ce600f37e0669eedc534d588a406c960b0f',
    calls: {},
  },
  {
    name: 'ask_help_linkmob_fellow',
    address: 0x0811766c,
    size: 339,
    sha256: '08a05daba033e70d9de730a0944369799e2e3c706f799089b6046c2356a2c7be',
    calls: {
      find_spawn: 1,
      npc_memory_spawn_hostile_action: 1,
      npc_change_target: 1,
      idlenpc_participate_in_battle: 1,
      npc_do_something_as_professional: 1,
    },
  },
  {
    name: 'begin_walk_to_goal_linkmob',
    address: 0x08117884,
    size: 203,
    sha256: '64c2135e4f250fcf5d254d8fe856557ef7c1e234716e0c81a1cad307b3b18c32',
    calls: {
      begin_walk_to_goal: 2,
      get_soldier_linkmob_spawnid: 1,
      find_spawn: 1,
      spawn_set_dirty_vector: 1,
      perform_hint_and_syncs: 1,
    },
  },
  {
    name: 'tick_spawngroup_repop_check',
    address: 0x08061db4,
    size: 302,
    sha256: '977d43ad8c27dd13cb1f6e0f73e73a03844646783e8f3bff6c829d4d488febc5',
    calls: {
      isEvent: 1,
      spawn_npc_in_group: 1,
      spawn_object_in_group: 1,
      spawn_linkmob_in_group: 1,
    },
  },
  {
    name: 'read_npcspawn_table',
    address: 0x08057430,
    size: 1_221,
    sha256: 'c15ed37c797a0aa3783de49673d1acb28c7ddfa633b99656dc5a12a9a6f2f7ae',
    calls: {
      is_valid_castleid: 1,
    },
  },
  {
    name: 'npc_request_action',
    address: 0x08112a34,
    size: 175,
    sha256: '087ce731ec683d381581acc8034957cff62f6e8137cc97b859fba0ff994f61d4',
    calls: {
      get_linkmob_idx: 1,
      ask_help_linkmob_fellow: 1,
    },
  },
  {
    name: 'progress_path_traversal',
    address: 0x080a7fb8,
    size: 503,
    sha256: '018162fedc815ba8d124d2a20ab1bec5e61e507588911de479d00e08bf17459e',
    calls: {
      get_spawn_point_2D_distance: 1,
      get_zPos_on_path: 1,
      get_spawn_direction_pos: 2,
      spawn_set_dirty_vector: 1,
    },
  },
  {
    name: 'propagate_goal_to_soldiers',
    address: 0x081177c0,
    size: 195,
    sha256: 'aa1077feb8c26f4299d8574947b48b7f37c9b479b911b8aff1ee2c1c22ac4523',
    calls: {
      get_soldier_linkmob_spawnid: 1,
      find_spawn: 1,
      relocate_linkmob_randomwalk_goal: 1,
    },
  },
]);

const CALLER_SPECS = Object.freeze({
  is_chief_linkmob: [],
  propagate_goal_to_soldiers: [],
  begin_walk_to_goal_linkmob: [],
  spawn_linkmob_in_group: [
    { caller: 'tick_spawngroup_repop_check', site: 0x08061ec5 },
  ],
  relocate_linkmob_randomwalk_goal: [
    { caller: 'propagate_goal_to_soldiers', site: 0x0811786b },
  ],
  ask_help_linkmob_fellow: [
    { caller: 'npc_request_action', site: 0x08112ac5 },
  ],
  tick_update: [
    { caller: 'heartbeat', site: 0x080633ba },
  ],
});

const STRING_ANCHORS = Object.freeze([
  ['order by SpawnGroupID', 0x08142ab6, 1],
  ['order by NPCSpawnID', 0x08142dfd, 1],
  ['from Event where ZoneID=', 0x081438f0, 2],
  ['select EventID, CauseType+0', 0x08143940, 1],
  ['order by EventID', 0x081439ed, 1],
]);

const CONSTANT_ANCHORS = Object.freeze([
  ['dynamic_block_regen_divisor', 0x08145a68, 'double', 100],
  ['path_turn_distance', 0x0814ee84, 'float', 5.5242719650268555],
  ['path_height_bias', 0x0814eec8, 'double', 4.5],
  ['path_average_divisor', 0x0814eed0, 'double', 2],
  ['path_terminal_distance', 0x0814eed8, 'double', 18],
  ['path_branch_bias', 0x0814eee0, 'double', 4.5],
  ['pi', 0x0814eee8, 'double', Math.PI],
  ['angle_degrees', 0x0814eef0, 'double', 180],
  ['water_half_cell', 0x08159c9c, 'float', 3.90625],
  ['water_half_rounding', 0x08159ca0, 'float', 0.5],
]);

const VALID_EFFECT_TYPES = Object.freeze([1, 2, 8, 9, 10, 11, 12, 13]);

const checks = [];

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function bytesStat(buffer) {
  return { bytes: buffer.length, sha256: sha256(buffer) };
}

function textStat(buffer) {
  const text = buffer.toString('utf8');
  return {
    bytes: buffer.length,
    lines: text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length,
    sha256: sha256(buffer),
  };
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function sortedObject(value) {
  return Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => left.localeCompare(right)),
  );
}

function countBy(items, selector) {
  const result = {};
  for (const item of items) {
    const key = String(selector(item));
    result[key] = (result[key] ?? 0) + 1;
  }
  return sortedObject(result);
}

function sortedNumericKeys(value) {
  return Object.fromEntries(
    Object.entries(value)
      .map(([key, count]) => [Number(key), count])
      .sort(([left], [right]) => left - right),
  );
}

function deepEqual(left, right) {
  return stableJson(left) === stableJson(right);
}

function recordCheck(id, actual, expected, passed, detail = null) {
  const entry = {
    id,
    expected,
    actual,
    passed: Boolean(passed),
  };
  if (detail) entry.detail = detail;
  checks.push(entry);
  if (!passed) {
    throw new Error(
      `${id} failed: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}`,
    );
  }
  return actual;
}

function checkEqual(id, actual, expected, detail = null) {
  return recordCheck(id, actual, expected, deepEqual(actual, expected), detail);
}

function checkTrue(id, actual, expected, detail = null) {
  return recordCheck(id, actual, expected, actual === expected, detail);
}

function readInputFile(spec, filePath, id) {
  const exists = fs.existsSync(filePath);
  checkTrue(`${id}.exists`, exists, true, filePath);
  const buffer = fs.readFileSync(filePath);
  const actual = {
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  checkEqual(
    `${id}.identity`,
    actual,
    {
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      sha256: spec.sha256,
    },
  );
  return buffer;
}

class BinaryReader {
  constructor(buffer) {
    this.buffer = buffer;
  }

  u8(offset) {
    return this.buffer.readUInt8(offset);
  }

  u16(offset) {
    return this.buffer.readUInt16LE(offset);
  }

  u32(offset) {
    return this.buffer.readUInt32LE(offset);
  }

  i32(offset) {
    return this.buffer.readInt32LE(offset);
  }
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
  const reader = new BinaryReader(buffer);
  const elfClass = reader.u8(4);
  const dataEncoding = reader.u8(5);
  const type = reader.u16(16);
  const machine = reader.u16(18);
  const programHeaderOffset = reader.u32(28);
  const sectionHeaderOffset = reader.u32(32);
  const programHeaderEntrySize = reader.u16(42);
  const programHeaderCount = reader.u16(44);
  const sectionHeaderEntrySize = reader.u16(46);
  const sectionHeaderCount = reader.u16(48);
  const sectionNameIndex = reader.u16(50);
  const segments = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    segments.push({
      type: reader.u32(offset),
      fileOffset: reader.u32(offset + 4),
      virtualAddress: reader.u32(offset + 8),
      physicalAddress: reader.u32(offset + 12),
      fileSize: reader.u32(offset + 16),
      memorySize: reader.u32(offset + 20),
      flags: reader.u32(offset + 24),
      alignment: reader.u32(offset + 28),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      nameOffset: reader.u32(offset),
      type: reader.u32(offset + 4),
      flags: reader.u32(offset + 8),
      address: reader.u32(offset + 12),
      fileOffset: reader.u32(offset + 16),
      size: reader.u32(offset + 20),
      link: reader.u32(offset + 24),
      info: reader.u32(offset + 28),
      alignment: reader.u32(offset + 32),
      entrySize: reader.u32(offset + 36),
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNameTable.fileOffset + section.nameOffset;
    section.name = buffer
      .subarray(start, buffer.indexOf(0, start))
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
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    const info = buffer.readUInt8(offset + 12);
    if ((info & 15) === 2) {
      symbols.push({ name, value, size });
    }
  }
  const loadSegments = segments.filter((segment) => segment.type === 1);
  const mapVirtual = (virtualAddress, length = 1) => {
    const segment = loadSegments.find(
      (candidate) =>
        virtualAddress >= candidate.virtualAddress &&
        virtualAddress + length <=
          candidate.virtualAddress + candidate.fileSize,
    );
    if (!segment) {
      throw new Error(`ELF VA ${hex(virtualAddress)} 不在 LOAD 区`);
    }
    return segment.fileOffset + (virtualAddress - segment.virtualAddress);
  };
  const mapFileOffset = (fileOffset) => {
    const segment = loadSegments.find(
      (candidate) =>
        fileOffset >= candidate.fileOffset &&
        fileOffset < candidate.fileOffset + candidate.fileSize,
    );
    return segment
      ? segment.virtualAddress + (fileOffset - segment.fileOffset)
      : null;
  };
  const symbolByName = new Map();
  const symbolsByValue = new Map();
  for (const symbol of symbols) {
    if (symbol.name && !symbolByName.has(symbol.name)) {
      symbolByName.set(symbol.name, symbol);
    }
    if (symbol.value && !symbolsByValue.has(symbol.value)) {
      symbolsByValue.set(symbol.value, symbol);
    }
  }
  return {
    buffer,
    elfClass,
    dataEncoding,
    type,
    machine,
    segments,
    loadSegments,
    sections,
    symbols,
    symbolByName,
    symbolsByValue,
    mapVirtual,
    mapFileOffset,
  };
}

function codeSlice(elf, symbol) {
  const offset = elf.mapVirtual(symbol.value, symbol.size || 1);
  return elf.buffer.subarray(offset, offset + symbol.size);
}

function scanDirectCalls(elf, symbol) {
  const code = codeSlice(elf, symbol);
  const calls = [];
  for (let index = 0; index + 5 <= code.length; index += 1) {
    if (code[index] !== 0xe8) continue;
    const relative = code.readInt32LE(index + 1);
    const target = (symbol.value + index + 5 + relative) >>> 0;
    const targetSymbol = elf.symbolsByValue.get(target);
    if (!targetSymbol) continue;
    calls.push({
      site: (symbol.value + index) >>> 0,
      target,
      targetName: targetSymbol.name,
    });
  }
  return calls;
}

function callCountsFromList(calls) {
  return sortedObject(countBy(calls, (entry) => entry.targetName));
}

function scanDirectCallers(elf, targetName) {
  const target = elf.symbolByName.get(targetName);
  if (!target) throw new Error(`缺少符号 ${targetName}`);
  const text = elf.sections.find((section) => section.name === '.text');
  const functions = elf.symbols
    .filter(
      (symbol) =>
        symbol.size > 0 &&
        symbol.value >= text.address &&
        symbol.value < text.address + text.size,
    )
    .sort((left, right) => left.value - right.value);
  const buffer = elf.buffer.subarray(text.fileOffset, text.fileOffset + text.size);
  const callers = [];
  for (let index = 0; index + 5 <= buffer.length; index += 1) {
    if (buffer[index] !== 0xe8) continue;
    const relative = buffer.readInt32LE(index + 1);
    const address = (text.address + index) >>> 0;
    const destination = (address + 5 + relative) >>> 0;
    if (destination !== target.value) continue;
    let caller = null;
    for (const candidate of functions) {
      if (candidate.value <= address && address < candidate.value + candidate.size) {
        caller = candidate;
      }
      if (candidate.value > address) break;
    }
    callers.push({
      caller: caller?.name ?? null,
      site: address,
      siteHex: hex(address),
    });
  }
  return callers;
}

function readAnchoredNumber(elf, address, kind) {
  const width = kind === 'double' ? 8 : 4;
  const offset = elf.mapVirtual(address, width);
  const slice = elf.buffer.subarray(offset, offset + width);
  return {
    rawHex: slice.toString('hex'),
    value: kind === 'double' ? slice.readDoubleLE(0) : slice.readFloatLE(0),
  };
}

function findAllAscii(buffer, needle) {
  const encoded = Buffer.from(needle, 'ascii');
  const found = [];
  let cursor = 0;
  while (cursor <= buffer.length - encoded.length) {
    const index = buffer.indexOf(encoded, cursor);
    if (index === -1) break;
    found.push(index);
    cursor = index + encoded.length;
  }
  return found;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function signed16(value) {
  const masked = Number(value) & 0xffff;
  return masked >= 0x8000 ? masked - 0x10000 : masked;
}

function normalizeRawEventRows(rows, nowTimestamp) {
  return rows.map((raw) => {
    const causeType = Number(raw.CauseType);
    const row = {
      eventId: Number(raw.EventID),
      causeType,
      causeArg1: Number(raw.CauseArg1),
      causeArg2: Number(raw.CauseArg2),
      effectType: Number(raw.EffectType),
      effectDelay: Number(raw.EffectDelay),
      effectArg1: Number(raw.EffectArg1),
      effectArg2: Number(raw.EffectArg2),
      effectArg3: Number(raw.EffectArg3),
      zoneId: Number(raw.ZoneID),
      causeArgTime: Number(raw.CauseArgTime),
    };
    if (causeType === 3) {
      if (row.causeArgTime < nowTimestamp) {
        return {
          eventId: 0,
          causeType: 0,
          causeArg1: 0,
          causeArg2: 0,
          effectType: 0,
          effectDelay: 0,
          effectArg1: 0,
          effectArg2: 0,
          effectArg3: 0,
          zoneId: 0,
          causeArgTime: 0,
        };
      }
      row.causeArg1 = row.causeArgTime;
    }
    return row;
  });
}

function processEventCauses(
  definitions,
  causeType,
  arg1,
  arg2,
  spawnGroups,
  runtimeField2cByGroupId,
) {
  const effects = [];
  for (const definition of definitions) {
    if (causeType !== definition.causeType) continue;
    let triggered = false;
    if (causeType === 1 && arg1 === definition.causeArg1) {
      triggered = true;
    } else if (causeType === 2 && definition.causeArg1 <= arg1) {
      triggered = true;
      definition.causeType = 0;
    } else if (causeType === 3 && definition.causeArg1 <= arg1) {
      triggered = true;
      definition.causeType = 0;
    } else if (
      causeType === 4 &&
      arg1 === definition.causeArg1 &&
      arg2 === definition.causeArg2
    ) {
      triggered = true;
    } else if (causeType === 5 && arg1 === definition.causeArg1) {
      triggered = true;
    } else if (
      causeType === 6 &&
      definition.causeArg1 <= arg1 &&
      arg1 <= definition.causeArg2
    ) {
      const ids = [];
      for (let id = definition.causeArg1; id <= definition.causeArg2; id += 1) {
        ids.push(id);
      }
      const idsWithSpawn = new Set(
        spawnGroups
          .filter((group) => ids.includes(group.id))
          .map((group) => group.id),
      );
      const healthy = spawnGroups
        .filter((group) => ids.includes(group.id))
        .every((group) => (runtimeField2cByGroupId.get(group.id) ?? 0) === 0);
      triggered =
        ids.length > 0 &&
        idsWithSpawn.size === ids.length &&
        healthy;
    }
    if (triggered) {
      effects.push({
        type: definition.effectType,
        delay: definition.effectDelay,
        arg1: definition.effectArg1,
        arg2: definition.effectArg2,
        arg3: definition.effectArg3,
      });
    }
  }
  return effects;
}

class EventEffectQueue {
  constructor(world) {
    this.world = world;
    this.slots = Array.from({ length: 32 }, () => null);
    this.activeCount = 0;
  }

  add(effect) {
    if (this.activeCount >= 32) return 0;
    const index = this.slots.findIndex((slot) => slot === null);
    if (index === -1) return 0;
    this.slots[index] = { ...effect };
    this.activeCount += 1;
    return 1;
  }

  make(type, delay, arg1 = 0, arg2 = 0, arg3 = 0) {
    if (!VALID_EFFECT_TYPES.includes(type)) return 0;
    const normalizedDelay = delay < 0 ? 0 : delay;
    const result = this.add({
      type,
      delay: normalizedDelay,
      arg1,
      arg2,
      arg3,
    });
    return result === 1 ? 1 : -1;
  }

  execute(effect) {
    const world = this.world;
    world.executed.push({ ...effect });
    if (effect.type === 1) {
      for (const group of world.spawnGroups) {
        if (group.id === effect.arg1) {
          world.spawnNpcCalls.push(group.id);
          group.npcSpawned = true;
        }
      }
    } else if (effect.type === 2) {
      const group = world.spawnGroups.find((entry) => entry.id === effect.arg1);
      if (!group) {
        world.despawnCalls.push({ groupId: effect.arg1, outcome: 'missing' });
      } else if (group.type === 2) {
        world.despawnCalls.push({
          groupId: effect.arg1,
          outcome: 'npc-despawn',
        });
      } else if (group.type === 8 && world.objectBySpgId.has(effect.arg1)) {
        world.despawnCalls.push({
          groupId: effect.arg1,
          outcome: 'object-despawn',
        });
      } else {
        world.despawnCalls.push({
          groupId: effect.arg1,
          outcome: 'unsupported-type',
        });
      }
    } else if (effect.type === 8) {
      if (
        world.leftTimeToCloseZone < 0 ||
        Number.isNaN(world.leftTimeToCloseZone) ||
        world.leftTimeToCloseZone === 0
      ) {
        world.leftTimeToCloseZone = effect.arg1 * 60;
      }
    } else if (effect.type === 9) {
      world.leftTimeToCloseZone = -1;
      world.reportZoneStatusCalls.push({ zoneId: world.zoneId, status: 1 });
      world.visualEffects = {
        swayingWeight: 0,
        darknessWeight: 0,
        msgDefId: 0,
      };
    } else if (effect.type === 10 || effect.type === 11) {
      const runtime = world.objectBySpgId.get(effect.arg1);
      if (runtime) {
        if (effect.type === 10) runtime.flags4e |= 1;
        else runtime.flags4e &= 0xfffe;
      }
    } else if (effect.type === 12 || effect.type === 13) {
      for (const group of world.spawnGroups) {
        if (effect.arg1 <= group.id && group.id <= effect.arg2) {
          group.flags3c = effect.type === 12 ? 1 : 0;
        }
      }
    }
    return 1;
  }

  tick() {
    if (this.activeCount <= 0) return [];
    const executed = [];
    for (let index = 0; index < 32; index += 1) {
      const slot = this.slots[index];
      if (!slot) continue;
      slot.delay -= 6;
      if (slot.delay < 1) {
        const valid = VALID_EFFECT_TYPES.includes(slot.type);
        if (valid) {
          this.execute(slot);
          this.slots[index] = null;
          this.activeCount -= 1;
        } else {
          this.slots[index] = null;
        }
        executed.push({ index, valid, snapshot: { ...slot } });
      }
    }
    return executed;
  }
}

function makeEventWorld(overrides = {}) {
  return {
    zoneId: 199,
    spawnGroups: [],
    objectBySpgId: new Map(),
    leftTimeToCloseZone: 0,
    visualEffects: {
      swayingWeight: 5,
      darknessWeight: 7,
      msgDefId: 9,
    },
    reportZoneStatusCalls: [],
    spawnNpcCalls: [],
    despawnCalls: [],
    executed: [],
    ...overrides,
  };
}

function scheduleDelayTicks(delay) {
  const world = makeEventWorld();
  const queue = new EventEffectQueue(world);
  queue.make(9, delay);
  let ticks = 0;
  while (queue.activeCount > 0 && ticks < 20) {
    queue.tick();
    ticks += 1;
  }
  return { ticks, executed: world.executed.length, effect: world.executed[0] ?? null };
}

function runDoorTick({ objects, spawns, castles, now }) {
  const actions = [];
  for (const object of objects) {
    if (object.category === 11) {
      const spawn = spawns.get(object.id);
      if (
        spawn &&
        spawn.state170 === 0x200 &&
        now - object.lastStateTime > 9
      ) {
        spawn.state170 = 0x100;
        actions.push({
          action: 'door-reset',
          objectId: object.id,
          dirty: true,
          sync: true,
        });
      }
    } else if (
      [5, 6, 10].includes(object.category) &&
      now - object.lastStateTime > 5
    ) {
      const spawn = spawns.get(object.id);
      if (!spawn || (spawn.state170 & 0x200) === 0) continue;
      if (object.category === 5 && signed16(object.castleId) !== 0) {
        const castle = castles.get(signed16(object.castleId));
        if (castle) {
          const index = object.id - castle.id * 100 - 0x23;
          if (index >= 0 && index < 6) {
            castle.gateSlotBytes[0x14 + index] = 0;
            actions.push({
              action: 'clear-castle-gate-slot',
              objectId: object.id,
              slot: index,
              saveCastle: true,
            });
          }
        }
      }
      actions.push({ action: 'despawn', objectId: object.id });
    }
  }
  return actions;
}

function runBarrierTick({ objects, spawns }) {
  const actions = [];
  for (const object of objects) {
    if (object.category !== 12) continue;
    const spawn = spawns.get(object.id);
    if (!spawn) continue;
    if ((spawn.state170 & 0x200) !== 0) {
      actions.push({ action: 'despawn', objectId: object.id });
      continue;
    }
    if (
      spawn.hpCurrentA8 !== spawn.hpMax40 &&
      spawn.regenRate4c !== 0
    ) {
      const increment = Math.round(
        (spawn.regenRate4c / 100) * spawn.hpMax40,
      );
      if (spawn.hpMax40 - spawn.hpCurrentA8 < increment) {
        spawn.hpCurrentA8 = spawn.hpMax40;
      } else {
        spawn.hpCurrentA8 += increment;
      }
      actions.push({
        action: 'regen',
        objectId: object.id,
        increment,
        hpCurrentA8: spawn.hpCurrentA8,
        dirty: true,
        sync: true,
      });
    }
  }
  return actions;
}

function makeObjectRuntime(object, castle = null) {
  const runtime = {
    hp24: Math.max(1, Number(object.hp) || 0),
    field20: 0,
    regenRate4c: Number(object.RegenRate) || 0,
    category16: Number(object.category),
  };
  if (castle && runtime.category16 === 2) {
    runtime.field20 = Number(castle.fieldUsize2 ?? 0);
  }
  return runtime;
}

function makeSpawnObjectRuntime(runtime, groupObject) {
  return {
    id: Number(groupObject.id),
    category: runtime.category16,
    hpMax40: runtime.hp24,
    hpInitial9c: runtime.hp24,
    hpCurrentA8: runtime.hp24,
    state170: runtime.field20,
    regenRate4c: runtime.regenRate4c,
  };
}

function createLinkMobStore(groupCount) {
  return Array.from({ length: groupCount }, () => Array(8).fill(0));
}

function getLinkMobGroupIndex(runtimeLinkMobOrdinal) {
  return Number(runtimeLinkMobOrdinal) - 1;
}

function findLinkMobSlot(slots, groupIndex, spawnId) {
  for (let index = 0; index < 8; index += 1) {
    if (slots[groupIndex][index] === spawnId) return index;
  }
  return -1;
}

function checkInLinkMob(slots, groupIndex, spawnId) {
  const slot = slots[groupIndex].findIndex((entry) => entry === 0);
  if (slot === -1) {
    return { ok: false, reason: 'assert-sp_idx-=-1', slot: -1 };
  }
  slots[groupIndex][slot] = spawnId;
  return { ok: true, slot };
}

function checkOutLinkMob(slots, groupIndex, spawnId) {
  const slot = findLinkMobSlot(slots, groupIndex, spawnId);
  if (slot === -1) {
    return { ok: false, reason: 'assert-sp_idx-=-1', slot: -1 };
  }
  slots[groupIndex][slot] = 0;
  return { ok: true, slot };
}

function isChiefLinkMob(slots, groupIndex, spawnId) {
  const slot = slots[groupIndex].findIndex((entry) => entry !== 0);
  if (slot === -1) return -2;
  return slots[groupIndex][slot] === spawnId ? 1 : 0;
}

function getSoldierLinkMobIds(slots, groupIndex, leaderSpawnId) {
  const output = [];
  for (const spawnId of slots[groupIndex]) {
    if (spawnId !== 0 && spawnId !== leaderSpawnId) {
      output.push(spawnId);
    }
  }
  return output;
}

function askHelpLinkMob(slots, groupIndex, selfId, victimId, spawns) {
  const calls = [];
  let validMembers = 0;
  for (const spawnId of slots[groupIndex]) {
    if (spawnId === 0 || spawnId === selfId) continue;
    const follower = spawns.get(spawnId);
    if (!follower || spawnId === victimId) continue;
    const call = {
      spawnId,
      hostileAdded: true,
      targetChanged: false,
      participated: false,
      professionalAction2: false,
      flagC14: follower.flagC14,
    };
    if ((follower.flags170 & 0x10) === 0) {
      follower.targetId = victimId;
      call.targetChanged = true;
      if (follower.canParticipateInBattle) {
        follower.flagC14 = 1;
        call.flagC14 = 1;
        call.participated = true;
        if (follower.professionalId !== 0) {
          call.professionalAction2 = true;
        }
      }
    }
    validMembers += 1;
    calls.push(call);
  }
  return { validMembers, calls };
}

function numberInclusive(random, minimum, maximum) {
  let low = minimum;
  let high = maximum;
  if (high < low) [low, high] = [high, low];
  const value = random.next();
  return Math.round(value * (high - low + 1) + low);
}

function makeSequenceRandom(values) {
  let index = 0;
  return {
    next() {
      const value = values[index % values.length];
      index += 1;
      return value;
    },
    get draws() {
      return index;
    },
  };
}

function relocateLinkMob(spawn, chiefX, chiefY, radius, random) {
  const integerRadius = Math.round(radius);
  let offsetX = 0;
  let offsetY = 0;
  let attempts = 0;
  if (integerRadius !== 0) {
    do {
      const x = numberInclusive(random, 0, integerRadius << 1);
      const y = numberInclusive(random, 0, integerRadius << 1);
      offsetX = x;
      offsetY = y;
      attempts += 1;
    } while (
      integerRadius * integerRadius <
      (offsetX - integerRadius) * (offsetX - integerRadius) +
        (offsetY - integerRadius) * (offsetY - integerRadius)
    );
  } else {
    attempts = 1;
  }
  spawn.x = offsetX + chiefX - integerRadius;
  spawn.y = offsetY + chiefY - integerRadius;
  return {
    attempts,
    x: spawn.x,
    y: spawn.y,
    untouchedZ: Object.hasOwn(spawn, 'z') ? spawn.z : null,
  };
}

function relocateLinkMobRandomwalkGoal({
  spawn,
  x,
  y,
  baseZ,
  radius,
  random,
  hasHeightmap,
  isWater,
  sampleHeight,
}) {
  const integerRadius = Math.round(radius);
  let offsetX = 0;
  let offsetY = 0;
  let attempts = 0;
  if (integerRadius !== 0) {
    do {
      const drawX = numberInclusive(random, 0, integerRadius << 1);
      const drawY = numberInclusive(random, 0, integerRadius << 1);
      offsetX = drawX;
      offsetY = drawY;
      attempts += 1;
    } while (
      integerRadius * integerRadius <
      (offsetY - integerRadius) * (offsetY - integerRadius) +
        (offsetX - integerRadius) * (offsetX - integerRadius)
    );
  } else {
    attempts = 1;
  }
  const goal = {
    x: offsetX + x - integerRadius,
    y: offsetY + y - integerRadius,
  };
  if (!hasHeightmap || isWater(goal.x, goal.y)) {
    goal.z = baseZ;
    return { goal, attempts, sampledHeightmap: false };
  }
  goal.z = sampleHeight(goal.x, goal.y);
  return { goal, attempts, sampledHeightmap: true };
}

function spawnLinkMobFixture({ group, npcSpawns, spawns }) {
  const spawned = [];
  let chief = null;
  for (const link of npcSpawns.filter((entry) => entry.groupId === group.id)) {
    if (!spawns.has(link.npcSpawnId) || link.makeFails) continue;
    const entity = spawns.get(link.npcSpawnId);
    if (chief === null) {
      chief = entity;
    } else {
      relocateLinkMob(
        entity,
        chief.x,
        chief.y,
        group.radius,
        makeSequenceRandom(link.offsetRandom ?? [0.5, 0.5]),
      );
    }
    spawned.push({
      npcSpawnId: link.npcSpawnId,
      weight: link.weight,
      x: entity.x,
      y: entity.y,
    });
  }
  return spawned;
}

function roundHalfEven(value) {
  const lower = Math.floor(value);
  const fraction = value - lower;
  if (fraction < 0.5) return lower;
  if (fraction > 0.5) return lower + 1;
  return lower % 2 === 0 ? lower : lower + 1;
}

function serviceGridIndex(zone, x, y) {
  const bounds = zone.bounds;
  const xRes = Math.round((bounds.width / 1.5625) / 5);
  const yRes = Math.round((bounds.height / 1.5625) / 5);
  const ix = Math.trunc(
    0.5 + ((x - 3.90625 - bounds.minX) * xRes) / bounds.width,
  );
  const iy = Math.trunc(
    0.5 + ((y - 3.90625 - bounds.minY) * yRes) / bounds.height,
  );
  return { ix, iy, xRes, yRes };
}

function servicePointInWater({ zone, grid, x, y, hasTinfo = true }) {
  if (!hasTinfo) return { water: false, sampled: false, outOfBounds: false };
  const { ix, iy, xRes, yRes } = serviceGridIndex(zone, x, y);
  if (ix < 0 || ix >= xRes || iy < 0 || iy >= yRes) {
    return { water: true, sampled: false, outOfBounds: true, ix, iy };
  }
  const byte = grid[iy * xRes + ix];
  return {
    water: (byte & 7) === 5,
    sampled: true,
    outOfBounds: false,
    ix,
    iy,
    byte,
  };
}

function webPointInWater({ zone, grid, x, y, hasTinfo = true }) {
  if (!hasTinfo) return { water: false, sampled: false, outOfBounds: false };
  const bounds = zone.bounds;
  const xRes = Math.round((bounds.width / 1.5625) / 5);
  const yRes = Math.round((bounds.height / 1.5625) / 5);
  const localX = x - bounds.minX;
  const localY = y - bounds.minY;
  if (
    localX < 0 ||
    localY < 0 ||
    localX > bounds.width ||
    localY > bounds.height
  ) {
    return { water: true, sampled: false, outOfBounds: true };
  }
  const tileX = roundHalfEven((localX * xRes) / bounds.width);
  const tileY = roundHalfEven((localY * yRes) / bounds.height);
  if (tileX < 0 || tileY < 0 || tileX >= xRes || tileY >= yRes) {
    return { water: true, sampled: false, outOfBounds: true };
  }
  const fileRow = yRes - 1 - tileY;
  const byte = grid[fileRow * xRes + tileX];
  return {
    water: (byte & 7) === 5,
    sampled: true,
    outOfBounds: false,
    ix: tileX,
    iy: fileRow,
    byte,
  };
}

function getZPosOnPathFixture(input) {
  const {
    spawnTypeMask = 4,
    hasHeightmap = true,
    water = false,
    sampleSpawnHeight = () => 900,
    pathCount = 0,
    pathIndex = 0,
    spawnZ = 100,
    goalZ = 140,
    firstPathOffsetX = 0,
    nodeOffsets = [],
    otherSpawn = null,
  } = input;
  let sampledSpawnHeightmap = false;
  const spawnMapZ = (() => {
    if (hasHeightmap === 0) return 0;
    sampledSpawnHeightmap = true;
    return sampleSpawnHeight(spawnZ);
  })();
  const noTerrain = hasHeightmap === 0 || water;
  if (![4, 24, 22].includes(spawnTypeMask)) {
    return { z: spawnZ, sampledSpawnHeightmap, branch: 'invalid-spawn-type' };
  }
  if (pathCount === 0) {
    if (!otherSpawn) {
      if (noTerrain) {
        return {
          z: (spawnZ + goalZ) / 2.0,
          sampledSpawnHeightmap,
          branch: 'zero-node-fallback-average',
        };
      }
      return {
        z: spawnMapZ,
        sampledSpawnHeightmap,
        branch: 'zero-node-heightmap',
      };
    }
    if (noTerrain) {
      return {
        z: (4.5 + otherSpawn.z + spawnZ) / 2.0,
        sampledSpawnHeightmap,
        branch: 'zero-node-other-average',
      };
    }
    if (otherSpawn.typeMask === 2) {
      const blended = (4.5 + otherSpawn.z + spawnZ) / 2.0;
      return {
        z: Math.max(spawnMapZ, blended),
        sampledSpawnHeightmap,
        branch: 'zero-node-other-max',
      };
    }
    return {
      z: spawnMapZ,
      sampledSpawnHeightmap,
      branch: 'zero-node-other-heightmap',
    };
  }
  if (pathCount === 1) {
    if (!otherSpawn) {
      if (noTerrain) {
        return {
          z: (spawnZ + goalZ) / 2.0,
          sampledSpawnHeightmap,
          branch: 'one-node-fallback-average',
        };
      }
      return {
        z: spawnMapZ,
        sampledSpawnHeightmap,
        branch: 'one-node-heightmap',
      };
    }
    if (noTerrain) {
      return {
        z: (4.5 + otherSpawn.z + spawnZ) / 2.0,
        sampledSpawnHeightmap,
        branch: 'one-node-other-average',
      };
    }
    if (otherSpawn.typeMask === 2) {
      const blended = (4.5 + otherSpawn.z + spawnZ) / 2.0;
      return {
        z: Math.max(spawnMapZ, blended),
        sampledSpawnHeightmap,
        branch: 'one-node-other-max',
      };
    }
    return {
      z: spawnMapZ,
      sampledSpawnHeightmap,
      branch: 'one-node-other-heightmap',
    };
  }
  if (pathIndex === 0) {
    if (noTerrain) {
      return {
        z: Math.max(spawnZ, 4.5 + firstPathOffsetX),
        sampledSpawnHeightmap,
        branch: 'multi-first-fallback-max',
      };
    }
    return {
      z: spawnMapZ,
      sampledSpawnHeightmap,
      branch: 'multi-first-heightmap',
    };
  }
  if (pathIndex < pathCount - 1) {
    const node = nodeOffsets[pathIndex] ?? { x: 0, y: 0 };
    if (noTerrain) {
      return {
        z: 4.5 + Math.max(node.x, node.y),
        sampledSpawnHeightmap,
        branch: 'multi-middle-fallback-max',
      };
    }
    return {
      z: spawnMapZ,
      sampledSpawnHeightmap,
      branch: 'multi-middle-heightmap',
    };
  }
  const finalNode = nodeOffsets[pathCount] ?? { x: 0, y: 0 };
  if (otherSpawn && Math.abs(spawnZ - otherSpawn.z) <= 18) {
    if (noTerrain) {
      return {
        z: (4.5 + otherSpawn.z + finalNode.x) / 2.0,
        sampledSpawnHeightmap,
        branch: 'multi-terminal-near-other-fallback-average',
      };
    }
    if (otherSpawn.typeMask === 2) {
      const blended = (4.5 + otherSpawn.z + finalNode.x) / 2.0;
      return {
        z: Math.max(spawnMapZ, blended),
        sampledSpawnHeightmap,
        branch: 'multi-terminal-near-other-max',
      };
    }
    return {
      z: spawnMapZ,
      sampledSpawnHeightmap,
      branch: 'multi-terminal-near-other-heightmap',
    };
  }
  if (hasHeightmap === 0) {
    return {
      z: 4.5 + finalNode.x,
      sampledSpawnHeightmap,
      branch: 'multi-terminal-no-heightmap',
    };
  }
  return {
    z: finalNode.x,
    sampledSpawnHeightmap,
    branch: 'multi-terminal-final-coordinate',
  };
}

function randomWalkGoalWaterFallback({
  hasHeightmap,
  candidateWater,
  tableZ,
  sampleHeight,
}) {
  if (!hasHeightmap || candidateWater) {
    return { z: tableZ, sampledHeightmap: false };
  }
  return { z: sampleHeight(), sampledHeightmap: true };
}

function blockingSpawnMask(typeMask) {
  const shifted = signed16(typeMask) >> 1;
  return shifted > 0 && shifted < 3;
}

function isForbiddenTinfoPoint({
  zone,
  grid,
  blockers,
  x,
  y,
  hasTinfo = true,
}) {
  if (!hasTinfo) {
    return {
      forbidden: false,
      sampled: false,
      outOfBounds: false,
      ix: null,
      iy: null,
      byte: null,
      blockerCount: null,
    };
  }
  const { ix, iy, xRes, yRes } = serviceGridIndex(zone, x, y);
  if (ix < 0 || ix >= xRes || iy < 0 || iy >= yRes) {
    return {
      forbidden: true,
      sampled: false,
      outOfBounds: true,
      ix,
      iy,
      byte: 0x80,
      blockerCount: null,
    };
  }
  const index = iy * xRes + ix;
  const byte = grid[index];
  const blockerCount = blockers[index];
  return {
    forbidden: (byte & 0x80) !== 0 || blockerCount >= 2,
    sampled: true,
    outOfBounds: false,
    ix,
    iy,
    byte,
    blockerCount,
  };
}

function canAdvancePathNode({
  spawnTypeB4d,
  timer,
  pathNodeCount,
  distance,
}) {
  return (
    spawnTypeB4d === 2
    && pathNodeCount > 0
    && timer <= 0
    && distance < 5.5242719650268555
  );
}

function updateTinfoDynamicCount({
  zone,
  counts,
  coordinates,
  typeMask,
  delta,
}) {
  if (!blockingSpawnMask(typeMask)) {
    return { applied: false, index: null, value: null };
  }
  const bounds = zone.bounds;
  const xRes = Math.round((bounds.width / 1.5625) / 5);
  const yRes = Math.round((bounds.height / 1.5625) / 5);
  let ix = Math.round(
    0.5 +
      ((coordinates.x - 3.90625 - bounds.minX) * xRes) /
        bounds.width,
  );
  let iy = Math.round(
    0.5 +
      ((coordinates.y - 3.90625 - bounds.minY) * yRes) /
        bounds.height,
  );
  if (ix < 0) ix = 0;
  if (iy < 0) iy = 0;
  if (xRes <= ix) ix = xRes - 1;
  if (yRes <= iy) iy = yRes - 1;
  const index = iy * xRes + ix;
  counts[index] = (counts[index] + delta) & 0xff;
  return { applied: true, index, ix, iy, value: counts[index] };
}

function scaleSummary(summary, factor) {
  const result = {};
  for (const [key, value] of Object.entries(summary)) {
    if (Number.isInteger(value) && Number.isFinite(value)) {
      result[key] = Math.round(value * factor);
    } else {
      result[key] = value;
    }
  }
  return result;
}

const rawInputs = {
  zoned: readInputFile(
    INPUT_SPECS.zoned,
    zonedPath,
    'input.zoned',
  ),
  objectsJson: readInputFile(
    INPUT_SPECS.objectsJson,
    path.join(projectRoot, INPUT_SPECS.objectsJson.logicalPath),
    'input.objectsJson',
  ),
  contentJson: readInputFile(
    INPUT_SPECS.contentJson,
    path.join(projectRoot, INPUT_SPECS.contentJson.logicalPath),
    'input.contentJson',
  ),
  patrolNodesJson: readInputFile(
    INPUT_SPECS.patrolNodesJson,
    path.join(projectRoot, INPUT_SPECS.patrolNodesJson.logicalPath),
    'input.patrolNodesJson',
  ),
  waterAssetsJson: readInputFile(
    INPUT_SPECS.waterAssetsJson,
    path.join(projectRoot, INPUT_SPECS.waterAssetsJson.logicalPath),
    'input.waterAssetsJson',
  ),
};

const objectsArchive = JSON.parse(rawInputs.objectsJson.toString('utf8'));
const contentArchive = JSON.parse(rawInputs.contentJson.toString('utf8'));
const patrolArchive = JSON.parse(rawInputs.patrolNodesJson.toString('utf8'));
const waterAssets = JSON.parse(rawInputs.waterAssetsJson.toString('utf8'));

const elf = parseElf32(rawInputs.zoned);
checkEqual(
  'binary.elf-header',
  {
    class: elf.elfClass,
    endian: elf.dataEncoding,
    type: elf.type,
    machine: elf.machine,
  },
  {
    class: 1,
    endian: 1,
    type: 2,
    machine: 3,
  },
  'ELF32 little-endian i386',
);

const functionEvidence = [];
const textSection = elf.sections.find((section) => section.name === '.text');
for (const spec of FUNCTION_SPECS) {
  const symbol = elf.symbolByName.get(spec.name);
  if (!symbol) {
    checkEqual(`binary.function.${spec.name}.symbol`, null, spec.name);
    continue;
  }
  const code = codeSlice(elf, symbol);
  const calls = scanDirectCalls(elf, symbol);
  const internalCalls = calls.filter((entry) => (
    textSection
    && entry.target >= textSection.address
    && entry.target < textSection.address + textSection.size
  ));
  const callCounts = callCountsFromList(internalCalls);
  const externalCallCounts = callCountsFromList(
    calls.filter((entry) => !internalCalls.includes(entry)),
  );
  const trackedCallCounts = sortedObject(
    Object.fromEntries(
      Object.keys(spec.calls).map((name) => [name, callCounts[name] ?? 0]),
    ),
  );
  const actual = {
    address: hex(symbol.value),
    size: symbol.size,
    sha256: sha256(code),
    calls: trackedCallCounts,
  };
  const expected = {
    address: hex(spec.address),
    size: spec.size,
    sha256: spec.sha256,
    calls: sortedObject(spec.calls),
  };
  checkEqual(`binary.function.${spec.name}`, actual, expected);
  functionEvidence.push({
    name: spec.name,
    ...actual,
    callSites: internalCalls
      .filter((entry) => Object.hasOwn(spec.calls, entry.targetName))
      .map((entry) => ({
        site: hex(entry.site),
        target: hex(entry.target),
        targetName: entry.targetName,
      })),
    observedCalls: callCounts,
    externalCalls: externalCallCounts,
  });
}

const callerEvidence = [];
for (const [targetName, expectedCallers] of Object.entries(CALLER_SPECS)) {
  const actual = scanDirectCallers(elf, targetName).map((entry) => ({
    caller: entry.caller,
    site: entry.siteHex,
  }));
  checkEqual(
    `binary.callers.${targetName}`,
    actual,
    expectedCallers.map((entry) => ({
      caller: entry.caller,
      site: hex(entry.site),
    })),
  );
  callerEvidence.push({ targetName, callers: actual });
}

const stringEvidence = STRING_ANCHORS.map(
  ([text, expectedVa, expectedOccurrenceCount]) => {
    const occurrences = findAllAscii(rawInputs.zoned, text).map((fileOffset) => ({
      fileOffset,
      virtualAddress: elf.mapFileOffset(fileOffset),
    }));
    const actual = {
      text,
      occurrenceCount: occurrences.length,
      firstVirtualAddress: occurrences[0]?.virtualAddress
        ? hex(occurrences[0].virtualAddress)
        : null,
    };
    checkEqual(
      `binary.string.${text}`,
      actual,
      {
        text,
        occurrenceCount: expectedOccurrenceCount,
        firstVirtualAddress: hex(expectedVa),
      },
    );
    return {
      ...actual,
      firstFileOffset: occurrences[0]?.fileOffset ?? null,
      occurrences: occurrences.map((occurrence) => ({
        fileOffset: occurrence.fileOffset,
        virtualAddress: hex(occurrence.virtualAddress),
      })),
    };
  },
);

const constantEvidence = CONSTANT_ANCHORS.map(
  ([name, address, kind, expectedValue]) => {
    const actual = readAnchoredNumber(elf, address, kind);
    const passed =
      actual.value === expectedValue ||
      Math.abs(actual.value - expectedValue) <= 1e-6;
    recordCheck(
      `binary.constant.${name}`,
      actual,
      { kind, expectedValue },
      passed,
      `${hex(address)} ${kind}`,
    );
    return {
      name,
      address: hex(address),
      kind,
      expectedValue,
      ...actual,
    };
  },
);

const eventSpecs = Object.entries(EVENT_FILE_SPECS).map(([key, spec]) => ({
  key,
  ...spec,
}));
const eventExtraction = extractVmdkFiles(vmdkDirectory, eventSpecs);

checkEqual(
  'event.vmdk.descriptor',
  {
    name: eventExtraction.source.descriptor,
    bytes: eventExtraction.source.descriptorFile.bytes,
    sha256: eventExtraction.source.descriptorFile.sha256,
  },
  VMDK_DESCRIPTOR_EXPECTATION,
);

const eventFileEvidence = {};
for (const key of ['frm', 'myd', 'myi']) {
  const file = eventExtraction.files[key];
  const expected = EVENT_FILE_SPECS[key];
  const actual = {
    path: expected.path,
    bytes: file.buffer.length,
    sha256: sha256(file.buffer),
    inode: file.inode,
    inodeSize: file.inodeSize,
  };
  checkEqual(`event.vmdk.${key}`, actual, {
    ...expected,
    inodeSize: expected.bytes,
  });
  eventFileEvidence[key] = {
    ...actual,
    blockPointers: file.blockPointers.slice(0, 8),
  };
}

const eventTable = readLegacyTableBuffers(
  eventExtraction.files.frm.buffer,
  eventExtraction.files.myd.buffer,
);
const normalizedEventColumns = eventTable.columns.map((column) => ({
  name: column.name,
  type: column.type,
  recordWidth: column.recordWidth,
  dataOffset: column.dataOffset,
  intervalLabels: column.intervalLabels,
}));
checkEqual(
  'event.table.schema',
  {
    columns: normalizedEventColumns,
    recordLength: eventTable.recordLength,
    physicalRowCount: eventTable.physicalRowCount,
    activeRowCount: eventTable.rows.length,
  },
  {
    columns: [
      {
        name: 'EventID',
        type: 'int',
        recordWidth: 4,
        dataOffset: 1,
        intervalLabels: [],
      },
      {
        name: 'CauseType',
        type: 'enum',
        recordWidth: 1,
        dataOffset: 5,
        intervalLabels: [
          'spawngroup_die',
          'game_time',
          'real_time',
          'quest_step',
        ],
      },
      {
        name: 'CauseArg1',
        type: 'int',
        recordWidth: 4,
        dataOffset: 6,
        intervalLabels: [],
      },
      {
        name: 'CauseArg2',
        type: 'int',
        recordWidth: 4,
        dataOffset: 10,
        intervalLabels: [],
      },
      {
        name: 'EffectType',
        type: 'enum',
        recordWidth: 1,
        dataOffset: 14,
        intervalLabels: ['spawn', 'despawn'],
      },
      {
        name: 'EffectDelay',
        type: 'smallint',
        recordWidth: 2,
        dataOffset: 15,
        intervalLabels: [],
      },
      {
        name: 'EffectArg1',
        type: 'int',
        recordWidth: 4,
        dataOffset: 17,
        intervalLabels: [],
      },
      {
        name: 'EffectArg2',
        type: 'int',
        recordWidth: 4,
        dataOffset: 21,
        intervalLabels: [],
      },
      {
        name: 'EffectArg3',
        type: 'int',
        recordWidth: 4,
        dataOffset: 25,
        intervalLabels: [],
      },
      {
        name: 'ZoneID',
        type: 'smallint',
        recordWidth: 2,
        dataOffset: 29,
        intervalLabels: [],
      },
      {
        name: 'CauseArgTime',
        type: 'datetime',
        recordWidth: 8,
        dataOffset: 31,
        intervalLabels: [],
      },
    ],
    recordLength: 39,
    physicalRowCount: 0,
    activeRowCount: 0,
  },
);

const objectsEventIdZero = objectsArchive.spawnGroups.filter(
  (group) => Number(group.EventID) === 0,
).length;
const contentEventIdZero = contentArchive.spawnGroups.filter(
  (group) => Number(group.eventId) === 0,
).length;
checkEqual(
  'event.data.all-spawn-group-event-id-zero',
  {
    objectsRows: objectsArchive.spawnGroups.length,
    objectsZeroRows: objectsEventIdZero,
    contentRows: contentArchive.spawnGroups.length,
    contentZeroRows: contentEventIdZero,
  },
  {
    objectsRows: 32_069,
    objectsZeroRows: 32_069,
    contentRows: 16_629,
    contentZeroRows: 16_629,
  },
);

function assertEventCauseFixtures() {
  const definitions = [
    {
      eventId: 101,
      causeType: 1,
      causeArg1: 1001,
      causeArg2: 0,
      effectType: 10,
      effectDelay: 0,
      effectArg1: 10,
      effectArg2: 0,
      effectArg3: 0,
      zoneId: 199,
      causeArgTime: 0,
    },
    {
      eventId: 102,
      causeType: 2,
      causeArg1: 2000,
      causeArg2: 0,
      effectType: 11,
      effectDelay: 6,
      effectArg1: 20,
      effectArg2: 0,
      effectArg3: 0,
      zoneId: 199,
      causeArgTime: 0,
    },
    {
      eventId: 103,
      causeType: 4,
      causeArg1: 3000,
      causeArg2: 4000,
      effectType: 1,
      effectDelay: 7,
      effectArg1: 30,
      effectArg2: 0,
      effectArg3: 0,
      zoneId: 199,
      causeArgTime: 0,
    },
    {
      eventId: 104,
      causeType: 5,
      causeArg1: 5000,
      causeArg2: 0,
      effectType: 2,
      effectDelay: 12,
      effectArg1: 40,
      effectArg2: 0,
      effectArg3: 0,
      zoneId: 199,
      causeArgTime: 0,
    },
    {
      eventId: 105,
      causeType: 6,
      causeArg1: 6000,
      causeArg2: 6002,
      effectType: 12,
      effectDelay: 13,
      effectArg1: 70,
      effectArg2: 72,
      effectArg3: 0,
      zoneId: 199,
      causeArgTime: 0,
    },
  ];

  checkEqual(
    'sim.event.cause1.repeatable',
    processEventCauses(definitions, 1, 1001, 0, [], new Map()).map(
      (entry) => entry.type,
    ),
    [10],
  );
  checkEqual(
    'sim.event.cause1.mismatch',
    processEventCauses(definitions, 1, 1000, 0, [], new Map()),
    [],
  );

  const oneShot = structuredClone(definitions);
  const first = processEventCauses(oneShot, 2, 2000, 0, [], new Map());
  const second = processEventCauses(oneShot, 2, 2001, 0, [], new Map());
  checkEqual(
    'sim.event.cause2.threshold-one-shot',
    {
      firstTypes: first.map((entry) => entry.type),
      secondCount: second.length,
      causeTypeAfter: oneShot[1].causeType,
    },
    { firstTypes: [11], secondCount: 0, causeTypeAfter: 0 },
  );

  const loadedFuture = normalizeRawEventRows(
    [
      {
        EventID: 201,
        CauseType: 3,
        CauseArg1: 999,
        CauseArg2: 5,
        EffectType: 8,
        EffectDelay: 3,
        EffectArg1: 10,
        EffectArg2: 0,
        EffectArg3: 0,
        ZoneID: 199,
        CauseArgTime: 1_900_000_000,
      },
    ],
    1_800_000_000,
  );
  const loadedExpired = normalizeRawEventRows(
    [
      {
        EventID: 202,
        CauseType: 3,
        CauseArg1: 999,
        CauseArg2: 5,
        EffectType: 8,
        EffectDelay: 3,
        EffectArg1: 10,
        EffectArg2: 0,
        EffectArg3: 0,
        ZoneID: 199,
        CauseArgTime: 1_700_000_000,
      },
    ],
    1_800_000_000,
  );
  checkEqual(
    'sim.event.cause3.loader-timestamp-rewrite',
    {
      futureCauseArg1: loadedFuture[0].causeArg1,
      futureCauseType: loadedFuture[0].causeType,
      expiredRow: loadedExpired[0],
    },
    {
      futureCauseArg1: 1_900_000_000,
      futureCauseType: 3,
      expiredRow: {
        eventId: 0,
        causeType: 0,
        causeArg1: 0,
        causeArg2: 0,
        effectType: 0,
        effectDelay: 0,
        effectArg1: 0,
        effectArg2: 0,
        effectArg3: 0,
        zoneId: 0,
        causeArgTime: 0,
      },
    },
  );
  const timeDefs = structuredClone(loadedFuture);
  checkEqual(
    'sim.event.cause3.one-shot',
    {
      first: processEventCauses(
        timeDefs,
        3,
        1_900_000_000,
        0,
        [],
        new Map(),
      ).length,
      second: processEventCauses(
        timeDefs,
        3,
        1_900_000_001,
        0,
        [],
        new Map(),
      ).length,
    },
    { first: 1, second: 0 },
  );

  checkEqual(
    'sim.event.cause4.exact-pair',
    {
      hit: processEventCauses(definitions, 4, 3000, 4000, [], new Map()).length,
      wrongArg2: processEventCauses(definitions, 4, 3000, 4001, [], new Map())
        .length,
      repeat: processEventCauses(definitions, 4, 3000, 4000, [], new Map())
        .length,
    },
    { hit: 1, wrongArg2: 0, repeat: 1 },
  );
  checkEqual(
    'sim.event.cause5.exact-arg',
    {
      hit: processEventCauses(definitions, 5, 5000, 0, [], new Map()).length,
      mismatch: processEventCauses(definitions, 5, 4999, 0, [], new Map())
        .length,
    },
    { hit: 1, mismatch: 0 },
  );

  const spawnGroups = [6000, 6001, 6002].map((id) => ({ id }));
  checkEqual(
    'sim.event.cause6.all-ids-healthy',
    {
      hit: processEventCauses(
        definitions,
        6,
        6001,
        0,
        spawnGroups,
        new Map([
          [6000, 0],
          [6001, 0],
          [6002, 0],
        ]),
      ).length,
      repeat: processEventCauses(
        definitions,
        6,
        6001,
        0,
        spawnGroups,
        new Map([
          [6000, 0],
          [6001, 0],
          [6002, 0],
        ]),
      ).length,
    },
    { hit: 1, repeat: 1 },
  );
  checkEqual(
    'sim.event.cause6.unhealthy-or-missing',
    {
      unhealthy: processEventCauses(
        definitions,
        6,
        6001,
        0,
        spawnGroups,
        new Map([[6000, 1]]),
      ).length,
      missingId: processEventCauses(
        definitions,
        6,
        6001,
        0,
        spawnGroups.slice(0, 2),
        new Map(),
      ).length,
      outside: processEventCauses(
        definitions,
        6,
        5999,
        0,
        spawnGroups,
        new Map(),
      ).length,
    },
    { unhealthy: 0, missingId: 0, outside: 0 },
  );
}

assertEventCauseFixtures();

function assertEventQueueFixtures() {
  checkEqual(
    'sim.event.effect.valid-type-set',
    VALID_EFFECT_TYPES.filter((type) =>
      [1, 2, 8, 9, 10, 11, 12, 13].includes(type),
    ),
    [1, 2, 8, 9, 10, 11, 12, 13],
  );

  const delayCases = [0, 1, 6, 7, 12, 13].map((delay) => ({
    delay,
    ...scheduleDelayTicks(delay),
  }));
  checkEqual(
    'sim.event.queue.delay-pump',
    delayCases.map(({ delay, ticks }) => ({ delay, ticks })),
    [
      { delay: 0, ticks: 1 },
      { delay: 1, ticks: 1 },
      { delay: 6, ticks: 1 },
      { delay: 7, ticks: 2 },
      { delay: 12, ticks: 2 },
      { delay: 13, ticks: 3 },
    ],
  );

  const clampWorld = makeEventWorld();
  const clampQueue = new EventEffectQueue(clampWorld);
  clampQueue.make(9, -5);
  checkEqual(
    'sim.event.queue.negative-delay-clamp',
    clampQueue.slots[0].delay,
    0,
  );

  const invalidWorld = makeEventWorld();
  const invalidQueue = new EventEffectQueue(invalidWorld);
  checkEqual(
    'sim.event.queue.invalid-type',
    {
      result: invalidQueue.make(99, 0),
      activeCount: invalidQueue.activeCount,
      slot0: invalidQueue.slots[0],
    },
    { result: 0, activeCount: 0, slot0: null },
  );

  const capacityWorld = makeEventWorld();
  const capacityQueue = new EventEffectQueue(capacityWorld);
  const accepted = [];
  for (let index = 0; index < 33; index += 1) {
    accepted.push(capacityQueue.make(9, 60));
  }
  checkEqual(
    'sim.event.queue.capacity-32',
    {
      accepted,
      activeCount: capacityQueue.activeCount,
    },
    {
      accepted: [...Array(32).fill(1), -1],
      activeCount: 32,
    },
  );

  const holeWorld = makeEventWorld();
  const holeQueue = new EventEffectQueue(holeWorld);
  holeQueue.make(9, 6, 1);
  holeQueue.make(9, 6, 2);
  holeQueue.slots[0] = null;
  holeQueue.activeCount = 1;
  holeQueue.make(9, 6, 3);
  checkEqual(
    'sim.event.queue.first-hole-reuse',
    {
      slot0Arg1: holeQueue.slots[0].arg1,
      slot1Arg1: holeQueue.slots[1].arg1,
      activeCount: holeQueue.activeCount,
    },
    { slot0Arg1: 3, slot1Arg1: 2, activeCount: 2 },
  );

  const invalidSlotWorld = makeEventWorld();
  const invalidSlotQueue = new EventEffectQueue(invalidSlotWorld);
  invalidSlotQueue.slots[0] = {
    type: 99,
    delay: 0,
    arg1: 0,
    arg2: 0,
    arg3: 0,
  };
  invalidSlotQueue.activeCount = 1;
  const invalidTick = invalidSlotQueue.tick();
  checkEqual(
    'sim.event.queue.invalid-slot-does-not-decrement',
    {
      tick: invalidTick.map((entry) => ({
        valid: entry.valid,
        type: entry.snapshot.type,
      })),
      slot0: invalidSlotQueue.slots[0],
      activeCount: invalidSlotQueue.activeCount,
    },
    {
      tick: [{ valid: false, type: 99 }],
      slot0: null,
      activeCount: 1,
    },
  );

  const effectWorld = makeEventWorld({
    spawnGroups: [
      { id: 100, type: 2, flags3c: 0 },
      { id: 101, type: 8, flags3c: 0 },
      { id: 102, type: 8, flags3c: 0 },
      { id: 103, type: 8, flags3c: 0 },
    ],
    objectBySpgId: new Map([
      [101, { flags4e: 0 }],
      [103, { flags4e: 2 }],
    ]),
    leftTimeToCloseZone: 0,
  });
  const effectQueue = new EventEffectQueue(effectWorld);
  effectQueue.make(1, 0, 100);
  effectQueue.make(2, 0, 100);
  effectQueue.make(2, 0, 101);
  effectQueue.make(2, 0, 102);
  effectQueue.make(10, 0, 101);
  effectQueue.make(11, 0, 103);
  effectQueue.make(8, 0, 4);
  effectQueue.make(12, 0, 100, 101);
  effectQueue.tick();
  checkEqual(
    'sim.event.effect.batch-1-2-8-10-11-12',
    {
      spawnNpcCalls: effectWorld.spawnNpcCalls,
      despawnCalls: effectWorld.despawnCalls,
      leftTimeToCloseZone: effectWorld.leftTimeToCloseZone,
      object101Flags: effectWorld.objectBySpgId.get(101).flags4e,
      object103Flags: effectWorld.objectBySpgId.get(103).flags4e,
      flags3c: effectWorld.spawnGroups.map((group) => [
        group.id,
        group.flags3c,
      ]),
      activeCount: effectQueue.activeCount,
    },
    {
      spawnNpcCalls: [100],
      despawnCalls: [
        { groupId: 100, outcome: 'npc-despawn' },
        { groupId: 101, outcome: 'object-despawn' },
        { groupId: 102, outcome: 'unsupported-type' },
      ],
      leftTimeToCloseZone: 240,
      object101Flags: 1,
      object103Flags: 2,
      flags3c: [
        [100, 1],
        [101, 1],
        [102, 0],
        [103, 0],
      ],
      activeCount: 0,
    },
  );

  const effect8World = makeEventWorld({ leftTimeToCloseZone: 5 });
  const effect8Queue = new EventEffectQueue(effect8World);
  effect8Queue.make(8, 0, 4);
  effect8Queue.tick();
  checkEqual(
    'sim.event.effect8-existing-timer-unchanged',
    effect8World.leftTimeToCloseZone,
    5,
  );

  const effect9World = makeEventWorld();
  const effect9Queue = new EventEffectQueue(effect9World);
  effect9Queue.make(9, 0);
  effect9Queue.tick();
  checkEqual(
    'sim.event.effect9-zone-close-state',
    {
      leftTimeToCloseZone: effect9World.leftTimeToCloseZone,
      reportZoneStatusCalls: effect9World.reportZoneStatusCalls,
      visualEffects: effect9World.visualEffects,
    },
    {
      leftTimeToCloseZone: -1,
      reportZoneStatusCalls: [{ zoneId: 199, status: 1 }],
      visualEffects: {
        swayingWeight: 0,
        darknessWeight: 0,
        msgDefId: 0,
      },
    },
  );

  const effect13World = makeEventWorld({
    spawnGroups: [
      { id: 200, type: 2, flags3c: 2 },
      { id: 201, type: 2, flags3c: 2 },
      { id: 202, type: 2, flags3c: 2 },
    ],
  });
  const effect13Queue = new EventEffectQueue(effect13World);
  effect13Queue.make(13, 0, 200, 201);
  effect13Queue.tick();
  checkEqual(
    'sim.event.effect13-inclusive-clear',
    effect13World.spawnGroups.map((group) => [group.id, group.flags3c]),
    [
      [200, 0],
      [201, 0],
      [202, 2],
    ],
  );
}

assertEventQueueFixtures();

function assertDoorAndBarrierFixtures() {
  checkEqual(
    'sim.object.category-one-based-labels',
    {
      doorIndex11: objectsArchive.enums.objectCategory[10],
      barrierIndex12: objectsArchive.enums.objectCategory[11],
      hookIndex5: objectsArchive.enums.objectCategory[4],
      ladIndex6: objectsArchive.enums.objectCategory[5],
      ramIndex10: objectsArchive.enums.objectCategory[9],
    },
    {
      doorIndex11: 'door',
      barrierIndex12: 'barrier',
      hookIndex5: 'hook',
      ladIndex6: 'lad',
      ramIndex10: 'ram',
    },
  );

  const doorObjects = [
    { id: 100000, category: 11, castleId: 0, lastStateTime: 10 },
    { id: 100003, category: 11, castleId: 0, lastStateTime: 10 },
  ];
  const doorSpawns = new Map([
    [100000, { state170: 0x200 }],
    [100003, { state170: 0x300 }],
  ]);
  const doorBoundarySpawns = new Map(
    [...doorSpawns.entries()].map(([id, spawn]) => [
      id,
      { ...spawn },
    ]),
  );
  const doorBoundaryNow = runDoorTick({
    objects: doorObjects,
    spawns: doorBoundarySpawns,
    castles: new Map(),
    now: 19,
  });
  const doorAfterNow = runDoorTick({
    objects: doorObjects,
    spawns: doorSpawns,
    castles: new Map(),
    now: 20,
  });
  checkEqual(
    'sim.door.state-and-strict-nine-second-boundary',
    {
      atElapsed9: {
        actions: doorBoundaryNow,
        state100000: doorBoundarySpawns.get(100000).state170,
      },
      afterElapsed9: {
        actions: doorAfterNow,
        state100000: doorSpawns.get(100000).state170,
        state100003: doorSpawns.get(100003).state170,
      },
    },
    {
      atElapsed9: { actions: [], state100000: 0x200 },
      afterElapsed9: {
        actions: [
          {
            action: 'door-reset',
            objectId: 100000,
            dirty: true,
            sync: true,
          },
        ],
        state100000: 0x100,
        state100003: 0x300,
      },
    },
  );

  const castle = {
    id: 5200,
    gateSlotBytes: Array(40).fill(1),
  };
  const hookObject = {
    id: 520035,
    category: 5,
    castleId: 5200,
    lastStateTime: 10,
  };
  const hookSpawn = { state170: 0x200 };
  const castleBoundary = runDoorTick({
    objects: [hookObject],
    spawns: new Map([[520035, hookSpawn]]),
    castles: new Map([[5200, castle]]),
    now: 15,
  });
  const castleAfter = runDoorTick({
    objects: [hookObject],
    spawns: new Map([[520035, { state170: 0x200 }]]),
    castles: new Map([[5200, castle]]),
    now: 16,
  });
  checkEqual(
    'sim.hook-castle-slot-strict-five-second-boundary',
    {
      boundaryActions: castleBoundary,
      afterActions: castleAfter,
      slotCleared: castle.gateSlotBytes[0x14],
      otherSlotUntouched: castle.gateSlotBytes[0x15],
    },
    {
      boundaryActions: [],
      afterActions: [
        {
          action: 'clear-castle-gate-slot',
          objectId: 520035,
          slot: 0,
          saveCastle: true,
        },
        { action: 'despawn', objectId: 520035 },
      ],
      slotCleared: 0,
      otherSlotUntouched: 1,
    },
  );

  const gateObject = {
    id: 520035,
    category: 1,
    castleId: 5200,
    lastStateTime: 0,
  };
  checkEqual(
    'sim.door-gate-category-excluded',
    runDoorTick({
      objects: [gateObject],
      spawns: new Map([[520035, { state170: 0x200 }]]),
      castles: new Map([[5200, castle]]),
      now: 100,
    }),
    [],
  );
  checkEqual(
    'sim.door-hook-invalid-slot-still-despawns',
    runDoorTick({
      objects: [
        {
          id: 520041,
          category: 5,
          castleId: 5200,
          lastStateTime: 0,
        },
      ],
      spawns: new Map([[520041, { state170: 0x200 }]]),
      castles: new Map([[5200, castle]]),
      now: 100,
    }),
    [{ action: 'despawn', objectId: 520041 }],
  );
  checkEqual(
    'sim.door-missing-spawn-noop',
    runDoorTick({
      objects: [doorObjects[0]],
      spawns: new Map(),
      castles: new Map(),
      now: 100,
    }),
    [],
  );

  const regenSpawns = new Map([
    [520000, { state170: 0, hpMax40: 100_000, hpCurrentA8: 99_500, regenRate4c: 1 }],
    [520001, { state170: 0, hpMax40: 100_000, hpCurrentA8: 0, regenRate4c: 1 }],
    [520003, { state170: 0, hpMax40: 10_000, hpCurrentA8: 5_000, regenRate4c: 0 }],
  ]);
  const regenObjects = [
    { id: 520000, category: 12 },
    { id: 520001, category: 12 },
    { id: 520003, category: 12 },
    { id: 520099, category: 12 },
  ];
  const regenActions = runBarrierTick({
    objects: regenObjects,
    spawns: regenSpawns,
  });
  checkEqual(
    'sim.barrier-regen-clamp-zero-regen-and-missing',
    {
      actions: regenActions,
      hp520000: regenSpawns.get(520000).hpCurrentA8,
      hp520001: regenSpawns.get(520001).hpCurrentA8,
      hp520003: regenSpawns.get(520003).hpCurrentA8,
    },
    {
      actions: [
        {
          action: 'regen',
          objectId: 520000,
          increment: 1000,
          hpCurrentA8: 100_000,
          dirty: true,
          sync: true,
        },
        {
          action: 'regen',
          objectId: 520001,
          increment: 1000,
          hpCurrentA8: 1000,
          dirty: true,
          sync: true,
        },
      ],
      hp520000: 100_000,
      hp520001: 1000,
      hp520003: 5000,
    },
  );

  const despawnSpawns = new Map([
    [520000, { state170: 0x200, hpMax40: 100, hpCurrentA8: 0, regenRate4c: 100 }],
  ]);
  checkEqual(
    'sim.barrier-0x200-despawns-without-regen',
    {
      actions: runBarrierTick({
        objects: [{ id: 520000, category: 12 }],
        spawns: despawnSpawns,
      }),
      hp: despawnSpawns.get(520000).hpCurrentA8,
    },
    {
      actions: [{ action: 'despawn', objectId: 520000 }],
      hp: 0,
    },
  );

  const ordinaryRuntime = makeObjectRuntime(
    { category: 12, hp: 0, RegenRate: 1 },
    { fieldUsize2: 777 },
  );
  const category2Runtime = makeObjectRuntime(
    { category: 2, hp: 0, RegenRate: 2 },
    { fieldUsize2: 777 },
  );
  const ordinarySpawn = makeSpawnObjectRuntime(ordinaryRuntime, {
    id: 10,
  });
  const category2Spawn = makeSpawnObjectRuntime(category2Runtime, {
    id: 11,
  });
  checkEqual(
    'sim.object.runtime-offset-mapping',
    {
      ordinaryRuntime,
      category2Runtime,
      ordinarySpawn,
      category2Spawn,
    },
    {
      ordinaryRuntime: {
        hp24: 1,
        field20: 0,
        regenRate4c: 1,
        category16: 12,
      },
      category2Runtime: {
        hp24: 1,
        field20: 777,
        regenRate4c: 2,
        category16: 2,
      },
      ordinarySpawn: {
        id: 10,
        category: 12,
        hpMax40: 1,
        hpInitial9c: 1,
        hpCurrentA8: 1,
        state170: 0,
        regenRate4c: 1,
      },
      category2Spawn: {
        id: 11,
        category: 2,
        hpMax40: 1,
        hpInitial9c: 1,
        hpCurrentA8: 1,
        state170: 777,
        regenRate4c: 2,
      },
    },
  );
}

assertDoorAndBarrierFixtures();

const objectCategoryCounts = countBy(
  objectsArchive.objects,
  (object) => object.categoryLabel,
);
const objectSpawnCategoryCounts = countBy(
  objectsArchive.objects,
  (object) => object.category,
);
const spawnGroupTypeCounts = countBy(
  objectsArchive.spawnGroups,
  (group) => group.typeLabel,
);
const type8ObjectSpawns = objectsArchive.objectSpawns.filter(
  (row) => row.spawnGroup?.type === 8,
);
const type8CategoryCounts = countBy(
  type8ObjectSpawns,
  (row) => row.object.categoryLabel,
);
const doors = objectsArchive.objects.filter((object) => object.category === 11);
const barriers = objectsArchive.objects.filter(
  (object) => object.category === 12,
);
const joinedDoorsType8 = type8ObjectSpawns.filter(
  (row) => row.object.category === 11,
);
const joinedBarriersType8 = type8ObjectSpawns.filter(
  (row) => row.object.category === 12,
);
const orphanBarrier = objectsArchive.objectSpawns.find(
  (row) => row.ObjectId === 520002 && row.spawnGroup === null,
);
const type2DoorRows = objectsArchive.objectSpawns.filter(
  (row) => row.object?.category === 11 && row.spawnGroup?.type === 2,
);

checkEqual(
  'data.object.census',
  {
    objects: objectsArchive.objects.length,
    objectSpawns: objectsArchive.objectSpawns.length,
    spawnGroups: objectsArchive.spawnGroups.length,
    categories: objectCategoryCounts,
    spawnGroupTypes: spawnGroupTypeCounts,
  },
  {
    objects: 1204,
    objectSpawns: 2378,
    spawnGroups: 32_069,
    categories: {
      barrier: 6,
      collect: 161,
      door: 5,
      gate: 1,
      hook: 1,
      hookpnt: 2,
      ladpnt: 2,
      mine: 56,
      null: 1,
      timber: 969,
    },
    spawnGroupTypes: {
      SPAWN_ITEM: 46,
      SPAWN_NPC: 29_653,
      SPAWN_OBJECT: 2370,
    },
  },
);

checkEqual(
  'data.object.type8-join-and-orphans',
  {
    type8Rows: type8ObjectSpawns.length,
    type8Categories: type8CategoryCounts,
    fullyMatchedRows: objectsArchive.summary.objectSpawnFullyMatchedRows,
    missingObjectRows: objectsArchive.summary.objectSpawnMissingObjectRows,
    missingSpawnGroupRows: objectsArchive.summary.objectSpawnMissingSpawnGroupRows,
    orphanBarrierId: orphanBarrier?.ObjectId ?? null,
  },
  {
    type8Rows: 2370,
    type8Categories: {
      barrier: 5,
      collect: 319,
      door: 2,
      gate: 1,
      hook: 1,
      hookpnt: 2,
      ladpnt: 2,
      mine: 106,
      timber: 1932,
    },
    fullyMatchedRows: 2376,
    missingObjectRows: 1,
    missingSpawnGroupRows: 2,
    orphanBarrierId: 520002,
  },
);

checkEqual(
  'data.object.doors-and-barriers',
  {
    doors: doors.map((object) => ({
      id: object.ObjectId,
      model: object.model,
      hp: object.hp,
      regenRate: object.RegenRate,
    })),
    type8Doors: joinedDoorsType8.map((row) => ({
      objectId: row.ObjectId,
      spawnGroupId: row.SpawnGroupId,
    })),
    type2DoorRows: type2DoorRows.map((row) => ({
      objectId: row.ObjectId,
      spawnGroupId: row.SpawnGroupId,
    })),
    barriers: barriers.map((object) => ({
      id: object.ObjectId,
      hp: object.hp,
      regenRate: object.RegenRate,
    })),
    type8Barriers: joinedBarriersType8.map((row) => ({
      objectId: row.ObjectId,
      spawnGroupId: row.SpawnGroupId,
    })),
  },
  {
    doors: [
      { id: 100000, model: 2001, hp: 500, regenRate: 0 },
      { id: 100003, model: 2001, hp: 0, regenRate: 0 },
      { id: 204000, model: 2001, hp: 100, regenRate: 0 },
      { id: 204001, model: 2001, hp: 200, regenRate: 0 },
      { id: 204002, model: 2001, hp: 300, regenRate: 0 },
    ],
    type8Doors: [
      { objectId: 100000, spawnGroupId: 1000294 },
      { objectId: 100003, spawnGroupId: 1000661 },
    ],
    type2DoorRows: [
      { objectId: 204000, spawnGroupId: 2040513 },
      { objectId: 204001, spawnGroupId: 2040552 },
      { objectId: 204002, spawnGroupId: 2040553 },
      { objectId: 204000, spawnGroupId: 2993318 },
      { objectId: 204001, spawnGroupId: 2993357 },
      { objectId: 204002, spawnGroupId: 2993358 },
    ],
    barriers: [
      { id: 100020, hp: 0, regenRate: 0 },
      { id: 100021, hp: 0, regenRate: 0 },
      { id: 520000, hp: 100_000, regenRate: 1 },
      { id: 520001, hp: 100_000, regenRate: 1 },
      { id: 520002, hp: 0, regenRate: 0 },
      { id: 520003, hp: 10_000, regenRate: 1 },
    ],
    type8Barriers: [
      { objectId: 100020, spawnGroupId: 1000502 },
      { objectId: 100021, spawnGroupId: 1000301 },
      { objectId: 520000, spawnGroupId: 5200002 },
      { objectId: 520001, spawnGroupId: 5200003 },
      { objectId: 520003, spawnGroupId: 5200027 },
    ],
  },
);

function classifySpawnOrder(mobs) {
  const ids = mobs.map((member) => Number(member.npcSpawnId));
  let ascending = true;
  let descending = true;
  for (let index = 1; index < ids.length; index += 1) {
    ascending &&= ids[index - 1] < ids[index];
    descending &&= ids[index - 1] > ids[index];
  }
  if (ascending) return 'ascending';
  if (descending) return 'descending';
  return 'mixed';
}

function deriveRuntimeLinkMobOrdinals(groups) {
  const byZone = new Map();
  for (const group of groups) {
    const zoneId = Number(group.ZoneID ?? group.zoneId);
    if (!byZone.has(zoneId)) byZone.set(zoneId, []);
    byZone.get(zoneId).push(group);
  }
  const result = {};
  for (const zoneId of [...byZone.keys()].sort((left, right) => left - right)) {
    const sorted = [...byZone.get(zoneId)].sort(
      (left, right) =>
        Number(left.SpawnGroupID ?? left.id) -
        Number(right.SpawnGroupID ?? right.id),
    );
    const rawFlags = sorted.map((group) =>
      Number(group.LinkMobFlag ?? group.linkMobFlag),
    );
    const derived = sorted.map((group, index) => ({
      groupId: Number(group.SpawnGroupID ?? group.id),
      rawFlag: rawFlags[index],
      runtimeOrdinal: index + 1,
    }));
    result[zoneId] = {
      count: sorted.length,
      rawFlagsDense: rawFlags.every((flag, index) => flag === index + 1),
      runtimeOrdinalsDense: derived.every(
        (entry, index) => entry.runtimeOrdinal === index + 1,
      ),
      rawFlagUniqueCount: new Set(rawFlags).size,
      rawFirst: rawFlags[0] ?? null,
      rawLast: rawFlags.at(-1) ?? null,
      derived,
    };
  }
  return result;
}

const playableLinkMobGroups = contentArchive.spawnGroups.filter(
  (group) => Number(group.linkMobFlag) !== 0,
);
const allLinkMobGroups = objectsArchive.spawnGroups.filter(
  (group) => Number(group.LinkMobFlag) !== 0,
);
const playableLinkMobMembers = playableLinkMobGroups.flatMap(
  (group) => group.mobs,
);
const playableOrderCounts = countBy(playableLinkMobGroups, (group) =>
  classifySpawnOrder(group.mobs),
);
const playableSizeCounts = sortedNumericKeys(
  countBy(playableLinkMobGroups, (group) => group.mobs.length),
);
const playableRadiusCounts = sortedNumericKeys(
  countBy(playableLinkMobGroups, (group) => group.linkMobRadius),
);
const playableTerritoryCounts = sortedNumericKeys(
  countBy(playableLinkMobGroups, (group) => group.territoryRadius),
);
const playableZoneSummary = {};
for (const zoneId of [199, 499]) {
  const groups = playableLinkMobGroups.filter(
    (group) => Number(group.zoneId) === zoneId,
  );
  playableZoneSummary[zoneId] = {
    groups: groups.length,
    members: groups.reduce((sum, group) => sum + group.mobs.length, 0),
    radii: [
      ...new Set(groups.map((group) => Number(group.linkMobRadius))),
    ].sort((left, right) => left - right),
  };
}
const targetLinkMobGroup = contentArchive.spawnGroups.find(
  (group) => Number(group.id) === 1992492,
);
const playableDerivedOrdinals =
  deriveRuntimeLinkMobOrdinals(playableLinkMobGroups);
const allDerivedOrdinals = deriveRuntimeLinkMobOrdinals(allLinkMobGroups);

checkEqual(
  'data.linkmob.playable-census',
  {
    groups: playableLinkMobGroups.length,
    members: playableLinkMobMembers.length,
    zones: playableZoneSummary,
    memberCounts: playableSizeCounts,
    orderCounts: playableOrderCounts,
    radiusCounts: playableRadiusCounts,
    territoryCounts: playableTerritoryCounts,
    nonzeroPatrolPathGroups: playableLinkMobGroups.filter(
      (group) => Number(group.patrolPathId) !== 0,
    ).length,
    uniqueWeights: [
      ...new Set(
        playableLinkMobMembers.map((member) => Number(member.weight)),
      ),
    ].sort((left, right) => left - right),
  },
  {
    groups: 98,
    members: 313,
    zones: {
      199: { groups: 58, members: 153, radii: [30] },
      499: { groups: 40, members: 160, radii: [40] },
    },
    memberCounts: { 1: 3, 2: 23, 3: 26, 4: 44, 5: 2 },
    orderCounts: { ascending: 5, descending: 51, mixed: 42 },
    radiusCounts: { 30: 58, 40: 40 },
    territoryCounts: { 330: 20, 360: 31, 430: 10, 630: 37 },
    nonzeroPatrolPathGroups: 0,
    uniqueWeights: [100],
  },
);

checkEqual(
  'data.linkmob.ordinal-derivation',
  {
    playableZones: Object.fromEntries(
      Object.entries(playableDerivedOrdinals).map(([zoneId, entry]) => [
        zoneId,
        {
          count: entry.count,
          rawFlagsDense: entry.rawFlagsDense,
          runtimeOrdinalsDense: entry.runtimeOrdinalsDense,
        },
      ]),
    ),
    allGroupCount: allLinkMobGroups.length,
    allZoneCount: Object.keys(allDerivedOrdinals).length,
    allRuntimeOrdinalsDense: Object.values(allDerivedOrdinals).every(
      (entry) => entry.runtimeOrdinalsDense,
    ),
    allZones: Object.fromEntries(
      Object.entries(allDerivedOrdinals).map(([zoneId, entry]) => [
        zoneId,
        {
          count: entry.count,
          rawFlagsDense: entry.rawFlagsDense,
          rawFlagUniqueCount: entry.rawFlagUniqueCount,
          runtimeOrdinalsDense: entry.runtimeOrdinalsDense,
        },
      ]),
    ),
  },
  {
    playableZones: {
      199: { count: 58, rawFlagsDense: true, runtimeOrdinalsDense: true },
      499: { count: 40, rawFlagsDense: true, runtimeOrdinalsDense: true },
    },
    allGroupCount: 196,
    allZoneCount: 10,
    allRuntimeOrdinalsDense: true,
    allZones: {
      102: {
        count: 10,
        rawFlagsDense: true,
        rawFlagUniqueCount: 10,
        runtimeOrdinalsDense: true,
      },
      103: {
        count: 20,
        rawFlagsDense: false,
        rawFlagUniqueCount: 20,
        runtimeOrdinalsDense: true,
      },
      104: {
        count: 28,
        rawFlagsDense: true,
        rawFlagUniqueCount: 28,
        runtimeOrdinalsDense: true,
      },
      199: {
        count: 58,
        rawFlagsDense: true,
        rawFlagUniqueCount: 58,
        runtimeOrdinalsDense: true,
      },
      401: {
        count: 6,
        rawFlagsDense: true,
        rawFlagUniqueCount: 6,
        runtimeOrdinalsDense: true,
      },
      402: {
        count: 7,
        rawFlagsDense: true,
        rawFlagUniqueCount: 7,
        runtimeOrdinalsDense: true,
      },
      405: {
        count: 7,
        rawFlagsDense: true,
        rawFlagUniqueCount: 7,
        runtimeOrdinalsDense: true,
      },
      406: {
        count: 5,
        rawFlagsDense: true,
        rawFlagUniqueCount: 5,
        runtimeOrdinalsDense: true,
      },
      408: {
        count: 15,
        rawFlagsDense: false,
        rawFlagUniqueCount: 8,
        runtimeOrdinalsDense: true,
      },
      499: {
        count: 40,
        rawFlagsDense: true,
        rawFlagUniqueCount: 40,
        runtimeOrdinalsDense: true,
      },
    },
  },
);

checkEqual(
  'data.linkmob.archive-order-mismatch-example',
  {
    groupId: Number(targetLinkMobGroup.id),
    rawFlag: Number(targetLinkMobGroup.linkMobFlag),
    archiveOrder: targetLinkMobGroup.mobs.map((member) =>
      Number(member.npcSpawnId),
    ),
    runtimeOrder: [...targetLinkMobGroup.mobs]
      .sort(
        (left, right) =>
          Number(left.npcSpawnId) - Number(right.npcSpawnId),
      )
      .map((member) => Number(member.npcSpawnId)),
    archiveMobIds: targetLinkMobGroup.mobs.map((member) =>
      Number(member.mobId),
    ),
  },
  {
    groupId: 1992492,
    rawFlag: 55,
    archiveOrder: [19924924, 19924923, 19924922, 19924921, 19924920],
    runtimeOrder: [19924920, 19924921, 19924922, 19924923, 19924924],
    archiveMobIds: [10562, 10559, 10560, 10630, 10561],
  },
);

function assertLinkMobFixtures() {
  const slots = createLinkMobStore(2);
  const filled = [];
  for (let spawnId = 101; spawnId <= 108; spawnId += 1) {
    filled.push(checkInLinkMob(slots, 0, spawnId));
  }
  const overflow = checkInLinkMob(slots, 0, 109);
  const out = checkOutLinkMob(slots, 0, 103);
  const reuse = checkInLinkMob(slots, 0, 109);
  checkEqual(
    'sim.linkmob.fixed-eight-slots-and-hole-reuse',
    {
      filledSlots: filled.map((entry) => entry.slot),
      overflow,
      out,
      reuse,
      finalSlots: slots[0],
    },
    {
      filledSlots: [0, 1, 2, 3, 4, 5, 6, 7],
      overflow: { ok: false, reason: 'assert-sp_idx-=-1', slot: -1 },
      out: { ok: true, slot: 2 },
      reuse: { ok: true, slot: 2 },
      finalSlots: [101, 102, 109, 104, 105, 106, 107, 108],
    },
  );

  const chiefSlots = createLinkMobStore(1);
  for (const id of [201, 202, 203]) checkInLinkMob(chiefSlots, 0, id);
  const chiefBefore = isChiefLinkMob(chiefSlots, 0, 201);
  const followerBefore = isChiefLinkMob(chiefSlots, 0, 202);
  checkOutLinkMob(chiefSlots, 0, 201);
  const successor = isChiefLinkMob(chiefSlots, 0, 202);
  const removed = isChiefLinkMob(chiefSlots, 0, 201);
  checkOutLinkMob(chiefSlots, 0, 202);
  checkOutLinkMob(chiefSlots, 0, 203);
  const empty = isChiefLinkMob(chiefSlots, 0, 201);
  checkEqual(
    'sim.linkmob.dynamic-chief-first-nonzero-slot',
    {
      chiefBefore,
      followerBefore,
      successor,
      removed,
      empty,
      slotsAfterChiefRemoval: [
        chiefSlots[0][0],
        chiefSlots[0][1],
        chiefSlots[0][2],
      ],
    },
    {
      chiefBefore: 1,
      followerBefore: 0,
      successor: 1,
      removed: 0,
      empty: -2,
      slotsAfterChiefRemoval: [0, 0, 0],
    },
  );
  checkEqual(
    'sim.linkmob.non-link-group-index',
    {
      ordinaryGroupRuntimeField4: getLinkMobGroupIndex(0),
      linkMobOrdinal1: getLinkMobGroupIndex(1),
      linkMobOrdinal55: getLinkMobGroupIndex(55),
    },
    {
      ordinaryGroupRuntimeField4: -1,
      linkMobOrdinal1: 0,
      linkMobOrdinal55: 54,
    },
  );

  const soldierSlots = createLinkMobStore(1);
  for (const id of [301, 302, 303, 304, 305, 306, 307, 308]) {
    checkInLinkMob(soldierSlots, 0, id);
  }
  checkEqual(
    'sim.linkmob.get-seven-soldiers-excludes-self',
    getSoldierLinkMobIds(soldierSlots, 0, 301),
    [302, 303, 304, 305, 306, 307, 308],
  );

  const helpSpawns = new Map([
    [1, { flags170: 0, flagC14: 0, canParticipateInBattle: true, professionalId: 0 }],
    [2, { flags170: 0, flagC14: 0, canParticipateInBattle: true, professionalId: 0 }],
    [3, { flags170: 0x10, flagC14: 0, canParticipateInBattle: true, professionalId: 0 }],
    [4, { flags170: 0, flagC14: 0, canParticipateInBattle: true, professionalId: 0 }],
    [5, { flags170: 0, flagC14: 0, canParticipateInBattle: true, professionalId: 7 }],
    [6, { flags170: 0, flagC14: 0, canParticipateInBattle: false, professionalId: 0 }],
  ]);
  const helpSlots = [1, 2, 3, 4, 5, 6, 7, 0];
  const helpResult = askHelpLinkMob([helpSlots], 0, 2, 99, helpSpawns);
  checkEqual(
    'sim.linkmob.ask-help-no-distance-and-status-gates',
    {
      validMembers: helpResult.validMembers,
      calls: helpResult.calls,
      spawn1Target: helpSpawns.get(1).targetId ?? null,
      spawn3Target: helpSpawns.get(3).targetId ?? null,
      spawn3FlagC14: helpSpawns.get(3).flagC14,
      spawn4Target: helpSpawns.get(4).targetId,
      spawn4FlagC14: helpSpawns.get(4).flagC14,
      spawn5Target: helpSpawns.get(5).targetId,
      spawn5FlagC14: helpSpawns.get(5).flagC14,
      spawn6Target: helpSpawns.get(6).targetId,
      spawn6FlagC14: helpSpawns.get(6).flagC14,
    },
    {
      validMembers: 5,
      calls: [
        {
          spawnId: 1,
          hostileAdded: true,
          targetChanged: true,
          participated: true,
          professionalAction2: false,
          flagC14: 1,
        },
        {
          spawnId: 3,
          hostileAdded: true,
          targetChanged: false,
          participated: false,
          professionalAction2: false,
          flagC14: 0,
        },
        {
          spawnId: 4,
          hostileAdded: true,
          targetChanged: true,
          participated: true,
          professionalAction2: false,
          flagC14: 1,
        },
        {
          spawnId: 5,
          hostileAdded: true,
          targetChanged: true,
          participated: true,
          professionalAction2: true,
          flagC14: 1,
        },
        {
          spawnId: 6,
          hostileAdded: true,
          targetChanged: true,
          participated: false,
          professionalAction2: false,
          flagC14: 0,
        },
      ],
      spawn1Target: 99,
      spawn3Target: null,
      spawn3FlagC14: 0,
      spawn4Target: 99,
      spawn4FlagC14: 1,
      spawn5Target: 99,
      spawn5FlagC14: 1,
      spawn6Target: 99,
      spawn6FlagC14: 0,
    },
  );

  const zeroRadiusSpawn = { x: 0, y: 0, z: 77 };
  const zeroRandom = makeSequenceRandom([0.9, 0.9]);
  const zeroResult = relocateLinkMob(
    zeroRadiusSpawn,
    12,
    34,
    0,
    zeroRandom,
  );
  const circleSpawn = { x: 0, y: 0, z: 55 };
  const circleRandom = makeSequenceRandom([0, 0, 0.5, 0.5]);
  const circleResult = relocateLinkMob(
    circleSpawn,
    100,
    200,
    2,
    circleRandom,
  );
  checkEqual(
    'sim.linkmob.relocate-rejection-sampling-and-z-untouched',
    {
      zero: {
        ...zeroResult,
        randomDraws: zeroRandom.draws,
      },
      circle: {
        ...circleResult,
        randomDraws: circleRandom.draws,
      },
    },
    {
      zero: {
        attempts: 1,
        x: 12,
        y: 34,
        untouchedZ: 77,
        randomDraws: 0,
      },
      circle: {
        attempts: 2,
        x: 101,
        y: 201,
        untouchedZ: 55,
        randomDraws: 4,
      },
    },
  );

  let waterSamplerCalls = 0;
  const waterGoal = relocateLinkMobRandomwalkGoal({
    spawn: { x: 0, y: 0, z: 0 },
    x: 10,
    y: 20,
    baseZ: 77,
    radius: 2,
    random: makeSequenceRandom([0.5, 0.5]),
    hasHeightmap: true,
    isWater: () => true,
    sampleHeight: () => {
      waterSamplerCalls += 1;
      return 444;
    },
  });
  let landSamplerCalls = 0;
  const landGoal = relocateLinkMobRandomwalkGoal({
    spawn: { x: 0, y: 0, z: 0 },
    x: 10,
    y: 20,
    baseZ: 77,
    radius: 2,
    random: makeSequenceRandom([0.5, 0.5]),
    hasHeightmap: true,
    isWater: () => false,
    sampleHeight: () => {
      landSamplerCalls += 1;
      return 444;
    },
  });
  checkEqual(
    'sim.linkmob.randomwalk-goal-water-fallback',
    {
      waterGoal,
      waterSamplerCalls,
      landGoal,
      landSamplerCalls,
    },
    {
      waterGoal: {
        goal: { x: 11, y: 21, z: 77 },
        attempts: 1,
        sampledHeightmap: false,
      },
      waterSamplerCalls: 0,
      landGoal: {
        goal: { x: 11, y: 21, z: 444 },
        attempts: 1,
        sampledHeightmap: true,
      },
      landSamplerCalls: 1,
    },
  );

  const fixtureSpawns = new Map([
    [9001, { x: 1, y: 1, z: 1 }],
    [9002, { x: 100, y: 200, z: 50 }],
    [9003, { x: 0, y: 0, z: 60 }],
  ]);
  const spawnResult = spawnLinkMobFixture({
    group: { id: 800, radius: 2 },
    npcSpawns: [
      { groupId: 800, npcSpawnId: 9001, weight: 0, makeFails: true },
      { groupId: 800, npcSpawnId: 9002, weight: 0 },
      {
        groupId: 800,
        npcSpawnId: 9003,
        weight: 100,
        offsetRandom: [0, 0, 0.5, 0.5],
      },
    ],
    spawns: fixtureSpawns,
  });
  checkEqual(
    'sim.linkmob.spawn-ignores-weight-sets-first-success-and-relocates-followers',
    spawnResult,
    [
      { npcSpawnId: 9002, weight: 0, x: 100, y: 200 },
      { npcSpawnId: 9003, weight: 100, x: 101, y: 201 },
    ],
  );
}

assertLinkMobFixtures();

function assertPatrolWaterFixtures() {
  const syntheticZone = {
    bounds: {
      minX: 100,
      minY: 200,
      maxX: 123.4375,
      maxY: 223.4375,
      width: 23.4375,
      height: 23.4375,
    },
  };
  const syntheticGrid = Buffer.from([
    0x00, 0x05, 0x85,
    0x80, 0x02, 0x07,
    0x00, 0x05, 0x00,
  ]);
  const syntheticBlockers = Array(9).fill(0);
  const cellPoint = (ix, iy) => ({
    x: syntheticZone.bounds.minX + ix * 7.8125,
    y: syntheticZone.bounds.minY + iy * 7.8125,
  });

  const waterCases = {
    noTinfoOutOfBounds: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      x: 0,
      y: 0,
      hasTinfo: false,
    }),
    land: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      ...cellPoint(0, 0),
    }),
    low3Water: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      ...cellPoint(1, 0),
    }),
    bit7Only: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      ...cellPoint(0, 1),
    }),
    low3WaterAndBit7: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      ...cellPoint(2, 0),
    }),
    low3Other: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      ...cellPoint(2, 1),
    }),
    rightInner: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      ...cellPoint(2, 2),
    }),
    topInnerWater: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      ...cellPoint(1, 2),
    }),
    justBelowLower: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      x: 99,
      y: 199,
    }),
    outsideLower: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      x: syntheticZone.bounds.minX - 7.8125,
      y: syntheticZone.bounds.minY - 7.8125,
    }),
    atMaxX: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      x: syntheticZone.bounds.maxX,
      y: 200,
    }),
    atMaxY: servicePointInWater({
      zone: syntheticZone,
      grid: syntheticGrid,
      x: 100,
      y: syntheticZone.bounds.maxY,
    }),
  };
  checkEqual(
    'sim.tinfo.water-boundaries-and-bit-independence',
    {
      noTinfoOutOfBounds: waterCases.noTinfoOutOfBounds.water,
      land: waterCases.land.water,
      low3Water: waterCases.low3Water.water,
      bit7Only: waterCases.bit7Only.water,
      low3WaterAndBit7: waterCases.low3WaterAndBit7.water,
      low3Other: waterCases.low3Other.water,
      topInnerWater: waterCases.topInnerWater.water,
      justBelowLower: waterCases.justBelowLower.water,
      outsideLower: waterCases.outsideLower.water,
      atMaxX: waterCases.atMaxX.water,
      atMaxY: waterCases.atMaxY.water,
      edgeIndices: {
        leftBottom: [waterCases.land.ix, waterCases.land.iy],
        justBelowLower: [
          waterCases.justBelowLower.ix,
          waterCases.justBelowLower.iy,
        ],
        rightTop: [
          waterCases.rightInner.ix,
          waterCases.rightInner.iy,
        ],
      },
    },
    {
      noTinfoOutOfBounds: false,
      land: false,
      low3Water: true,
      bit7Only: false,
      low3WaterAndBit7: true,
      low3Other: false,
      topInnerWater: true,
      justBelowLower: false,
      outsideLower: true,
      atMaxX: true,
      atMaxY: true,
      edgeIndices: {
        leftBottom: [0, 0],
        justBelowLower: [0, 0],
        rightTop: [2, 2],
      },
    },
  );

  const forbidCases = {
    noTinfoOutOfBounds: isForbiddenTinfoPoint({
      zone: syntheticZone,
      grid: syntheticGrid,
      blockers: syntheticBlockers,
      x: 0,
      y: 0,
      hasTinfo: false,
    }),
    landCountZero: isForbiddenTinfoPoint({
      zone: syntheticZone,
      grid: syntheticGrid,
      blockers: syntheticBlockers,
      ...cellPoint(0, 0),
    }),
    waterOnly: isForbiddenTinfoPoint({
      zone: syntheticZone,
      grid: syntheticGrid,
      blockers: syntheticBlockers,
      ...cellPoint(1, 0),
    }),
    bit7Only: isForbiddenTinfoPoint({
      zone: syntheticZone,
      grid: syntheticGrid,
      blockers: syntheticBlockers,
      ...cellPoint(0, 1),
    }),
    waterAndBit7: isForbiddenTinfoPoint({
      zone: syntheticZone,
      grid: syntheticGrid,
      blockers: syntheticBlockers,
      ...cellPoint(2, 0),
    }),
    countOne: isForbiddenTinfoPoint({
      zone: syntheticZone,
      grid: syntheticGrid,
      blockers: [1, ...Array(8).fill(0)],
      ...cellPoint(0, 0),
    }),
    countTwo: isForbiddenTinfoPoint({
      zone: syntheticZone,
      grid: syntheticGrid,
      blockers: [2, ...Array(8).fill(0)],
      ...cellPoint(0, 0),
    }),
    outOfBounds: isForbiddenTinfoPoint({
      zone: syntheticZone,
      grid: syntheticGrid,
      blockers: syntheticBlockers,
      x: syntheticZone.bounds.maxX,
      y: 200,
    }),
  };
  checkEqual(
    'sim.tinfo.forbid-bit7-and-blocker-count-independent',
    {
      noTinfoOutOfBounds: forbidCases.noTinfoOutOfBounds.forbidden,
      landCountZero: forbidCases.landCountZero.forbidden,
      waterOnly: forbidCases.waterOnly.forbidden,
      bit7Only: forbidCases.bit7Only.forbidden,
      waterAndBit7: forbidCases.waterAndBit7.forbidden,
      countOne: forbidCases.countOne.forbidden,
      countTwo: forbidCases.countTwo.forbidden,
      outOfBounds: forbidCases.outOfBounds.forbidden,
      outOfBoundsByte: forbidCases.outOfBounds.byte,
    },
    {
      noTinfoOutOfBounds: false,
      landCountZero: false,
      waterOnly: false,
      bit7Only: true,
      waterAndBit7: true,
      countOne: false,
      countTwo: true,
      outOfBounds: true,
      outOfBoundsByte: 0x80,
    },
  );

  checkEqual(
    'sim.tinfo.blocking-spawn-mask-signed-shift',
    [0, 1, 2, 3, 4, 5, 6, 7, -1, -2, 0x7fff, -0x8000].map(
      (mask) => blockingSpawnMask(mask),
    ),
    [
      false,
      false,
      true,
      true,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
    ],
  );

  const counts = Array(9).fill(0);
  const nonBlocking = updateTinfoDynamicCount({
    zone: syntheticZone,
    counts,
    coordinates: cellPoint(1, 1),
    typeMask: 6,
    delta: 1,
  });
  const addFirst = updateTinfoDynamicCount({
    zone: syntheticZone,
    counts,
    coordinates: cellPoint(1, 1),
    typeMask: 4,
    delta: 1,
  });
  const addSecond = updateTinfoDynamicCount({
    zone: syntheticZone,
    counts,
    coordinates: cellPoint(1, 1),
    typeMask: 4,
    delta: 1,
  });
  const deleteFirst = updateTinfoDynamicCount({
    zone: syntheticZone,
    counts,
    coordinates: cellPoint(1, 1),
    typeMask: 4,
    delta: -1,
  });
  const clampNegative = updateTinfoDynamicCount({
    zone: syntheticZone,
    counts,
    coordinates: { x: -1000, y: -1000 },
    typeMask: 4,
    delta: 1,
  });
  const clampPositive = updateTinfoDynamicCount({
    zone: syntheticZone,
    counts,
    coordinates: { x: 1000, y: 1000 },
    typeMask: 4,
    delta: 1,
  });
  const clampPositiveSecond = updateTinfoDynamicCount({
    zone: syntheticZone,
    counts,
    coordinates: { x: 1000, y: 1000 },
    typeMask: 4,
    delta: 1,
  });
  checkEqual(
    'sim.tinfo.dynamic-count-add-delete-and-two-axis-clamp',
    {
      nonBlocking,
      addFirst,
      addSecond,
      deleteFirst,
      clampNegative,
      clampPositive,
      clampPositiveSecond,
      counts,
    },
    {
      nonBlocking: { applied: false, index: null, value: null },
      addFirst: { applied: true, index: 4, ix: 1, iy: 1, value: 1 },
      addSecond: { applied: true, index: 4, ix: 1, iy: 1, value: 2 },
      deleteFirst: { applied: true, index: 4, ix: 1, iy: 1, value: 1 },
      clampNegative: { applied: true, index: 0, ix: 0, iy: 0, value: 1 },
      clampPositive: { applied: true, index: 8, ix: 2, iy: 2, value: 1 },
      clampPositiveSecond: {
        applied: true,
        index: 8,
        ix: 2,
        iy: 2,
        value: 2,
      },
      counts: [1, 0, 0, 0, 1, 0, 0, 0, 2],
    },
  );

  let noMapSamplerCalls = 0;
  let waterSamplerCalls = 0;
  let landSamplerCalls = 0;
  checkEqual(
    'sim.water.randomwalk-goal-fallback',
    {
      noMap: randomWalkGoalWaterFallback({
        hasHeightmap: false,
        candidateWater: false,
        tableZ: 55,
        sampleHeight: () => {
          noMapSamplerCalls += 1;
          return 444;
        },
      }),
      noMapSamplerCalls,
      water: randomWalkGoalWaterFallback({
        hasHeightmap: true,
        candidateWater: true,
        tableZ: 55,
        sampleHeight: () => {
          waterSamplerCalls += 1;
          return 444;
        },
      }),
      waterSamplerCalls,
      land: randomWalkGoalWaterFallback({
        hasHeightmap: true,
        candidateWater: false,
        tableZ: 55,
        sampleHeight: () => {
          landSamplerCalls += 1;
          return 444;
        },
      }),
      landSamplerCalls,
    },
    {
      noMap: { z: 55, sampledHeightmap: false },
      noMapSamplerCalls: 0,
      water: { z: 55, sampledHeightmap: false },
      waterSamplerCalls: 0,
      land: { z: 444, sampledHeightmap: true },
      landSamplerCalls: 1,
    },
  );

  checkEqual(
    'sim.path.z-zero-and-one-node-branches',
    {
      zeroNoMap: getZPosOnPathFixture({
        hasHeightmap: 0,
        pathCount: 0,
        spawnZ: 100,
        goalZ: 140,
      }),
      zeroLand: getZPosOnPathFixture({
        hasHeightmap: 1,
        pathCount: 0,
        spawnZ: 100,
        goalZ: 140,
        sampleSpawnHeight: () => 123.5,
      }),
      zeroWater: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: true,
        pathCount: 0,
        spawnZ: 100,
        goalZ: 140,
        sampleSpawnHeight: () => 123.5,
      }),
      zeroOtherWater: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: true,
        pathCount: 0,
        spawnZ: 100,
        goalZ: 140,
        otherSpawn: { typeMask: 4, z: 130 },
        sampleSpawnHeight: () => 900,
      }),
      oneWater: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: true,
        pathCount: 1,
        spawnZ: 100,
        goalZ: 140,
        sampleSpawnHeight: () => 900,
      }),
      oneOtherMax: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: false,
        pathCount: 1,
        spawnZ: 100,
        goalZ: 140,
        otherSpawn: { typeMask: 2, z: 110 },
        sampleSpawnHeight: () => 50,
      }),
      oneOtherHeight: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: false,
        pathCount: 1,
        spawnZ: 100,
        goalZ: 140,
        otherSpawn: { typeMask: 4, z: 110 },
        sampleSpawnHeight: () => 50,
      }),
    },
    {
      zeroNoMap: {
        z: 120,
        sampledSpawnHeightmap: false,
        branch: 'zero-node-fallback-average',
      },
      zeroLand: {
        z: 123.5,
        sampledSpawnHeightmap: true,
        branch: 'zero-node-heightmap',
      },
      zeroWater: {
        z: 120,
        sampledSpawnHeightmap: true,
        branch: 'zero-node-fallback-average',
      },
      zeroOtherWater: {
        z: 117.25,
        sampledSpawnHeightmap: true,
        branch: 'zero-node-other-average',
      },
      oneWater: {
        z: 120,
        sampledSpawnHeightmap: true,
        branch: 'one-node-fallback-average',
      },
      oneOtherMax: {
        z: 107.25,
        sampledSpawnHeightmap: true,
        branch: 'one-node-other-max',
      },
      oneOtherHeight: {
        z: 50,
        sampledSpawnHeightmap: true,
        branch: 'one-node-other-heightmap',
      },
    },
  );

  checkEqual(
    'sim.path.z-multi-head-and-middle-branches',
    {
      firstWater: getZPosOnPathFixture({
        spawnTypeMask: 22,
        hasHeightmap: 1,
        water: true,
        pathCount: 3,
        pathIndex: 0,
        spawnZ: 100,
        firstPathOffsetX: 120,
        sampleSpawnHeight: () => 900,
      }),
      firstLand: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: false,
        pathCount: 3,
        pathIndex: 0,
        spawnZ: 100,
        firstPathOffsetX: 120,
        sampleSpawnHeight: () => 88,
      }),
      middleWater: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: true,
        pathCount: 3,
        pathIndex: 1,
        spawnZ: 100,
        nodeOffsets: [null, { x: 10, y: 5 }, null],
        sampleSpawnHeight: () => 900,
      }),
      middleLand: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: false,
        pathCount: 3,
        pathIndex: 1,
        spawnZ: 100,
        nodeOffsets: [null, { x: 10, y: 5 }, null],
        sampleSpawnHeight: () => 77.25,
      }),
    },
    {
      firstWater: {
        z: 124.5,
        sampledSpawnHeightmap: true,
        branch: 'multi-first-fallback-max',
      },
      firstLand: {
        z: 88,
        sampledSpawnHeightmap: true,
        branch: 'multi-first-heightmap',
      },
      middleWater: {
        z: 14.5,
        sampledSpawnHeightmap: true,
        branch: 'multi-middle-fallback-max',
      },
      middleLand: {
        z: 77.25,
        sampledSpawnHeightmap: true,
        branch: 'multi-middle-heightmap',
      },
    },
  );

  checkEqual(
    'sim.path.z-terminal-near-other-and-boundary-branches',
    {
      terminalLand: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: false,
        pathCount: 2,
        pathIndex: 1,
        spawnZ: 100,
        nodeOffsets: [null, null, { x: 12, y: 99 }],
        sampleSpawnHeight: () => 88,
      }),
      terminalWaterStillFinalCoordinate: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: true,
        pathCount: 2,
        pathIndex: 1,
        spawnZ: 100,
        nodeOffsets: [null, null, { x: 12, y: 99 }],
        sampleSpawnHeight: () => 88,
      }),
      terminalNoMap: getZPosOnPathFixture({
        hasHeightmap: 0,
        water: true,
        pathCount: 2,
        pathIndex: 1,
        spawnZ: 100,
        nodeOffsets: [null, null, { x: 12, y: 99 }],
      }),
      nearOtherWater: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: true,
        pathCount: 2,
        pathIndex: 1,
        spawnZ: 100,
        otherSpawn: { typeMask: 4, z: 110 },
        nodeOffsets: [null, null, { x: 12, y: 99 }],
        sampleSpawnHeight: () => 50,
      }),
      nearOtherType2Land: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: false,
        pathCount: 2,
        pathIndex: 1,
        spawnZ: 100,
        otherSpawn: { typeMask: 2, z: 110 },
        nodeOffsets: [null, null, { x: 12, y: 99 }],
        sampleSpawnHeight: () => 50,
      }),
      nearOtherNonType2Land: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: false,
        pathCount: 2,
        pathIndex: 1,
        spawnZ: 100,
        otherSpawn: { typeMask: 4, z: 110 },
        nodeOffsets: [null, null, { x: 12, y: 99 }],
        sampleSpawnHeight: () => 50,
      }),
      diffExactly18: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: false,
        pathCount: 2,
        pathIndex: 1,
        spawnZ: 100,
        otherSpawn: { typeMask: 2, z: 118 },
        nodeOffsets: [null, null, { x: 12, y: 99 }],
        sampleSpawnHeight: () => 50,
      }),
      diffOver18: getZPosOnPathFixture({
        hasHeightmap: 1,
        water: false,
        pathCount: 2,
        pathIndex: 1,
        spawnZ: 100,
        otherSpawn: { typeMask: 2, z: 119 },
        nodeOffsets: [null, null, { x: 12, y: 99 }],
        sampleSpawnHeight: () => 50,
      }),
    },
    {
      terminalLand: {
        z: 12,
        sampledSpawnHeightmap: true,
        branch: 'multi-terminal-final-coordinate',
      },
      terminalWaterStillFinalCoordinate: {
        z: 12,
        sampledSpawnHeightmap: true,
        branch: 'multi-terminal-final-coordinate',
      },
      terminalNoMap: {
        z: 16.5,
        sampledSpawnHeightmap: false,
        branch: 'multi-terminal-no-heightmap',
      },
      nearOtherWater: {
        z: 63.25,
        sampledSpawnHeightmap: true,
        branch: 'multi-terminal-near-other-fallback-average',
      },
      nearOtherType2Land: {
        z: 63.25,
        sampledSpawnHeightmap: true,
        branch: 'multi-terminal-near-other-max',
      },
      nearOtherNonType2Land: {
        z: 50,
        sampledSpawnHeightmap: true,
        branch: 'multi-terminal-near-other-heightmap',
      },
      diffExactly18: {
        z: 67.25,
        sampledSpawnHeightmap: true,
        branch: 'multi-terminal-near-other-max',
      },
      diffOver18: {
        z: 12,
        sampledSpawnHeightmap: true,
        branch: 'multi-terminal-final-coordinate',
      },
    },
  );

  checkEqual(
    'sim.path.z-invalid-spawn-type-and-progress-gate',
    {
      invalidType: getZPosOnPathFixture({
        spawnTypeMask: 0,
        hasHeightmap: 1,
        spawnZ: 100,
        sampleSpawnHeight: () => 50,
      }),
      invalidTypeNoMap: getZPosOnPathFixture({
        spawnTypeMask: 0,
        hasHeightmap: 0,
        spawnZ: 100,
        sampleSpawnHeight: () => 50,
      }),
      progression: {
        insideThreshold: canAdvancePathNode({
          spawnTypeB4d: 2,
          timer: 0,
          pathNodeCount: 1,
          distance: 5.524271,
        }),
        atThreshold: canAdvancePathNode({
          spawnTypeB4d: 2,
          timer: 0,
          pathNodeCount: 1,
          distance: 5.524272,
        }),
        timerBlocked: canAdvancePathNode({
          spawnTypeB4d: 2,
          timer: 1,
          pathNodeCount: 1,
          distance: 0,
        }),
        typeBlocked: canAdvancePathNode({
          spawnTypeB4d: 1,
          timer: 0,
          pathNodeCount: 1,
          distance: 0,
        }),
        noPathBlocked: canAdvancePathNode({
          spawnTypeB4d: 2,
          timer: 0,
          pathNodeCount: 0,
          distance: 0,
        }),
      },
    },
    {
      invalidType: {
        z: 100,
        sampledSpawnHeightmap: true,
        branch: 'invalid-spawn-type',
      },
      invalidTypeNoMap: {
        z: 100,
        sampledSpawnHeightmap: false,
        branch: 'invalid-spawn-type',
      },
      progression: {
        insideThreshold: true,
        atThreshold: false,
        timerBlocked: false,
        typeBlocked: false,
        noPathBlocked: false,
      },
    },
  );
}

assertPatrolWaterFixtures();

const zoneDataById = new Map(
  contentArchive.zoneData.map((zone) => [Number(zone.zoneId), zone]),
);
const tinfoFileNames = fs.existsSync(tinfoDirectory)
  ? fs
    .readdirSync(tinfoDirectory)
    .filter((name) => /^tinfo\d{3}\.raw$/.test(name))
    .sort()
  : [];
const tinfoAggregateHash = createHash('sha256');
const tinfoRawEntries = [];
for (const fileName of tinfoFileNames) {
  const filePath = path.join(tinfoDirectory, fileName);
  const buffer = fs.readFileSync(filePath);
  tinfoAggregateHash.update(fileName);
  tinfoAggregateHash.update(Buffer.from([0]));
  tinfoAggregateHash.update(buffer);
  const zoneId = Number(fileName.slice(5, 8));
  const zone = zoneDataById.get(zoneId) ?? null;
  const xRes = zone
    ? Math.round((zone.bounds.width / 1.5625) / 5)
    : null;
  const yRes = zone
    ? Math.round((zone.bounds.height / 1.5625) / 5)
    : null;
  let waterCells = 0;
  let forbiddenBit7Cells = 0;
  for (const byte of buffer) {
    if ((byte & 7) === 5) waterCells += 1;
    if ((byte & 0x80) !== 0) forbiddenBit7Cells += 1;
  }
  tinfoRawEntries.push({
    zoneId,
    fileName,
    logicalPath: `server/home/game/newworld/zoned/${fileName}`,
    bytes: buffer.length,
    sha256: sha256(buffer),
    zoneWidth: zone?.bounds.width ?? null,
    zoneHeight: zone?.bounds.height ?? null,
    tiXRes: xRes,
    tiYRes: yRes,
    sizeFormulaMatched:
      zone !== null && buffer.length === xRes * yRes,
    waterCells,
    forbiddenBit7Cells,
    buffer,
  });
}
const tinfoByZoneId = new Map(
  tinfoRawEntries.map((entry) => [entry.zoneId, entry]),
);
const tinfoZoneIds = new Set(tinfoByZoneId.keys());
const tinfoMissingZoneIds = contentArchive.zoneData
  .map((zone) => Number(zone.zoneId))
  .filter((zoneId) => !tinfoZoneIds.has(zoneId))
  .sort((left, right) => left - right);
const tinfoUnexpectedZoneIds = tinfoRawEntries
  .map((entry) => entry.zoneId)
  .filter((zoneId) => !zoneDataById.has(zoneId))
  .sort((left, right) => left - right);
const tinfoAggregateSha256 = tinfoAggregateHash.digest('hex');
const tinfoEntryProjection = tinfoRawEntries.map((entry) => ({
  zoneId: entry.zoneId,
  fileName: entry.fileName,
  bytes: entry.bytes,
  sha256: entry.sha256,
  tiXRes: entry.tiXRes,
  tiYRes: entry.tiYRes,
  sizeFormulaMatched: entry.sizeFormulaMatched,
  waterCells: entry.waterCells,
  forbiddenBit7Cells: entry.forbiddenBit7Cells,
}));

checkEqual(
  'data.tinfo.file-set-and-size-formula',
  {
    zoneDataRows: contentArchive.zoneData.length,
    rawFiles: tinfoRawEntries.length,
    missingZoneIds: tinfoMissingZoneIds,
    unexpectedZoneIds: tinfoUnexpectedZoneIds,
    allSizeFormulaMatched: tinfoRawEntries.every(
      (entry) => entry.sizeFormulaMatched,
    ),
    aggregateSha256: tinfoAggregateSha256,
  },
  {
    zoneDataRows: 55,
    rawFiles: 51,
    missingZoneIds: [120, 220, 320, 520],
    unexpectedZoneIds: [],
    allSizeFormulaMatched: true,
    aggregateSha256:
      '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
  },
);

const expectedTinfoHashes = {
  121: '686b5d1a86bc8b38c248e6194bd58791dddd1e1533c5447ae4ea6c1c32943424',
  131: 'd0c2ac2405088c1d465aeca42a40e6fd9431de6e81ce4a0cca1b6494bfdb9ae7',
  199: '74e7c4dcc51f05266e25b1e662464366095e174dd94db6fb062dd50455495d08',
  221: '76cee2a67c5384e512cb01331b3dd9810333f5629d42be24b02309711abed243',
  299: '670fe17232af8aecba5f92ef839de11b41b0908c51c4e00857ef1455c4a33c71',
  321: '9cbec66c953f7e6d7a08acd7cbdc9cd928b6d1b676054fa350fd21ca1e246093',
  399: '85dacb853a677c93bd3d9e4a30c7880bf10d8ba523144136dde48b23c79d7d11',
  499: 'eadac16d76de87d8dc64564e27425bc0bf7920cffd14a29a1d1bc5e01f3ea887',
  599: '657219bc1ae21b952b42314dcf1e77764dea1b439e1be2d34ba8c91c34c0b53d',
};
checkEqual(
  'data.tinfo.referenced-zone-raw-identities',
  Object.fromEntries(
    Object.keys(expectedTinfoHashes)
      .map(Number)
      .map((zoneId) => [zoneId, tinfoByZoneId.get(zoneId)?.sha256 ?? null]),
  ),
  expectedTinfoHashes,
);

const expectedTinfoCellStats = {
  199: { waterCells: 344_346, forbiddenBit7Cells: 1_483_506 },
  299: { waterCells: 222_684, forbiddenBit7Cells: 2_413_760 },
  399: { waterCells: 416_656, forbiddenBit7Cells: 1_673_855 },
  499: { waterCells: 176_202, forbiddenBit7Cells: 5_765_452 },
  599: { waterCells: 160_518, forbiddenBit7Cells: 483_456 },
};
checkEqual(
  'data.tinfo.composite-zone-cell-census',
  Object.fromEntries(
    Object.keys(expectedTinfoCellStats).map((zoneId) => {
      const entry = tinfoByZoneId.get(Number(zoneId));
      return [
        zoneId,
        {
          waterCells: entry.waterCells,
          forbiddenBit7Cells: entry.forbiddenBit7Cells,
        },
      ];
    }),
  ),
  expectedTinfoCellStats,
);

const allPatrolPathKeys = new Set();
let allPatrolNodeCount = 0;
const allPatrolZoneIds = new Set();
for (const patrolPath of patrolArchive.paths) {
  const key = `${patrolPath.zoneId}:${patrolPath.patrolPathId}`;
  allPatrolPathKeys.add(key);
  allPatrolNodeCount += patrolPath.nodes.length;
  allPatrolZoneIds.add(Number(patrolPath.zoneId));
}
checkEqual(
  'data.patrol.all-archive-census',
  {
    rows: allPatrolNodeCount,
    paths: allPatrolPathKeys.size,
    zones: allPatrolZoneIds.size,
    archiveCounts: patrolArchive.counts,
  },
  {
    rows: 1_829,
    paths: 229,
    zones: 20,
    archiveCounts: { rows: 1_829, paths: 229, zones: 20 },
  },
);

const patrolPathByKey = new Map(
  patrolArchive.paths.map((patrolPath) => [
    `${patrolPath.zoneId}:${patrolPath.patrolPathId}`,
    patrolPath,
  ]),
);
const patrolReferenceCounts = new Map();
let patrolSpawnGroupReferences = 0;
for (const group of contentArchive.spawnGroups) {
  const patrolPathId = Number(group.patrolPathId);
  if (patrolPathId === 0) continue;
  const key = `${Number(group.zoneId)}:${patrolPathId}`;
  patrolReferenceCounts.set(
    key,
    (patrolReferenceCounts.get(key) ?? 0) + 1,
  );
  patrolSpawnGroupReferences += 1;
}
const referencedPatrolPathKeys = [...patrolReferenceCounts.keys()];
const unmatchedPatrolPathKeys = referencedPatrolPathKeys.filter(
  (key) => !patrolPathByKey.has(key),
);
const unusedPatrolPathKeys = [...allPatrolPathKeys]
  .filter((key) => !patrolReferenceCounts.has(key))
  .sort();
const referencedPatrolPaths = referencedPatrolPathKeys
  .filter((key) => patrolPathByKey.has(key))
  .map((key) => ({
    key,
    referenceCount: patrolReferenceCounts.get(key),
    patrolPath: patrolPathByKey.get(key),
  }))
  .sort((left, right) => (
    Number(left.patrolPath.zoneId) - Number(right.patrolPath.zoneId)
    || Number(left.patrolPath.patrolPathId)
      - Number(right.patrolPath.patrolPathId)
  ));
const referencedPatrolNodeCount = referencedPatrolPaths.reduce(
  (sum, entry) => sum + entry.patrolPath.nodes.length,
  0,
);

checkEqual(
  'data.patrol.spawn-group-reference-join',
  {
    spawnGroupReferences: patrolSpawnGroupReferences,
    uniquePathKeys: referencedPatrolPathKeys.length,
    matchedPathKeys: referencedPatrolPaths.length,
    unmatchedPathKeys: unmatchedPatrolPathKeys,
    unusedPaths: unusedPatrolPathKeys.length,
    referencedNodes: referencedPatrolNodeCount,
    archiveReferenceSummary: patrolArchive.references,
  },
  {
    spawnGroupReferences: 190,
    uniquePathKeys: 184,
    matchedPathKeys: 184,
    unmatchedPathKeys: [],
    unusedPaths: 45,
    referencedNodes: 1_609,
    archiveReferenceSummary: {
      source: 'imports/gayax-content.json',
      sourceSha256:
        'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
      spawnGroupReferences: 190,
      uniquePathKeys: 184,
      matchedSpawnGroups: 190,
      matchedPathKeys: 184,
      unmatchedPathKeys: [],
      unusedPaths: 45,
    },
  },
);

const referencedPatrolZoneCensus = {};
for (const entry of referencedPatrolPaths) {
  const zoneId = Number(entry.patrolPath.zoneId);
  const current = referencedPatrolZoneCensus[zoneId] ?? {
    paths: 0,
    nodes: 0,
  };
  current.paths += 1;
  current.nodes += entry.patrolPath.nodes.length;
  referencedPatrolZoneCensus[zoneId] = current;
}
checkEqual(
  'data.patrol.referenced-paths-by-zone',
  {
    zones: sortedNumericKeys(referencedPatrolZoneCensus),
    allReferencedZonesHaveTinfo: referencedPatrolPaths.every(
      (entry) => tinfoByZoneId.has(Number(entry.patrolPath.zoneId)),
    ),
    allReferencedZonesPlayable: referencedPatrolPaths.every(
      (entry) => contentArchive.playableZoneIds.includes(
        String(entry.patrolPath.zoneId),
      ),
    ),
  },
  {
    zones: {
      121: { paths: 14, nodes: 77 },
      131: { paths: 20, nodes: 69 },
      199: { paths: 4, nodes: 38 },
      221: { paths: 19, nodes: 136 },
      299: { paths: 2, nodes: 18 },
      321: { paths: 5, nodes: 17 },
      399: { paths: 2, nodes: 28 },
      499: { paths: 91, nodes: 1143 },
      599: { paths: 27, nodes: 83 },
    },
    allReferencedZonesHaveTinfo: true,
    allReferencedZonesPlayable: true,
  },
);

const serviceWaterNodes = [];
const webWaterNodes = [];
const serviceWaterPaths = [];
const webWaterPaths = [];
const referencedPatrolWaterRows = [];
for (const entry of referencedPatrolPaths) {
  const { patrolPath, referenceCount } = entry;
  const zoneId = Number(patrolPath.zoneId);
  const patrolPathId = Number(patrolPath.patrolPathId);
  const zone = zoneDataById.get(zoneId);
  const tinfo = tinfoByZoneId.get(zoneId);
  const serviceWater = [];
  const webWater = [];
  for (const node of patrolPath.nodes) {
    const serviceResult = servicePointInWater({
      zone,
      grid: tinfo.buffer,
      x: node.x,
      y: node.y,
    });
    const webResult = webPointInWater({
      zone,
      grid: tinfo.buffer,
      x: node.x,
      y: node.y,
    });
    if (serviceResult.water) {
      const waterNode = {
        zoneId,
        patrolPathId,
        serial: node.serial,
        x: node.x,
        y: node.y,
        z: node.z,
      };
      serviceWater.push(waterNode);
      serviceWaterNodes.push(waterNode);
    }
    if (webResult.water) {
      const waterNode = {
        zoneId,
        patrolPathId,
        serial: node.serial,
        x: node.x,
        y: node.y,
        z: node.z,
      };
      webWater.push(waterNode);
      webWaterNodes.push(waterNode);
    }
  }
  referencedPatrolWaterRows.push({
    zoneId,
    patrolPathId,
    referenceCount,
    nodeCount: patrolPath.nodes.length,
    serviceWaterNodeCount: serviceWater.length,
    webWaterNodeCount: webWater.length,
  });
  if (serviceWater.length > 0) {
    serviceWaterPaths.push({
      zoneId,
      patrolPathId,
      referenceCount,
      nodeCount: patrolPath.nodes.length,
      waterNodeCount: serviceWater.length,
      waterNodes: serviceWater,
      waterSerials: serviceWater.map((node) => node.serial),
      waterZRange: [
        Math.min(...serviceWater.map((node) => node.z)),
        Math.max(...serviceWater.map((node) => node.z)),
      ],
    });
  }
  if (webWater.length > 0) {
    webWaterPaths.push({
      zoneId,
      patrolPathId,
      referenceCount,
      nodeCount: patrolPath.nodes.length,
      waterNodeCount: webWater.length,
      waterNodes: webWater,
      waterSerials: webWater.map((node) => node.serial),
    });
  }
}
const serviceWaterNodeKey = (node) =>
  `${node.zoneId}:${node.patrolPathId}:${node.serial}`;
const serviceWaterNodeKeys = new Set(serviceWaterNodes.map(serviceWaterNodeKey));
const webWaterNodeKeys = new Set(webWaterNodes.map(serviceWaterNodeKey));
const sharedWaterNodeCount = [...serviceWaterNodeKeys].filter((key) =>
  webWaterNodeKeys.has(key)
).length;
const serviceOnlyWaterNodeCount =
  serviceWaterNodeKeys.size - sharedWaterNodeCount;
const webOnlyWaterNodeCount =
  webWaterNodeKeys.size - sharedWaterNodeCount;
const serviceWaterPathProjection = serviceWaterPaths.map((entry) => ({
  zoneId: entry.zoneId,
  patrolPathId: entry.patrolPathId,
  referenceCount: entry.referenceCount,
  nodeCount: entry.nodeCount,
  waterNodeCount: entry.waterNodeCount,
  waterSerials: entry.waterSerials,
  waterZRange: entry.waterZRange,
}));
const webWaterPathProjection = webWaterPaths.map((entry) => ({
  zoneId: entry.zoneId,
  patrolPathId: entry.patrolPathId,
  referenceCount: entry.referenceCount,
  nodeCount: entry.nodeCount,
  waterNodeCount: entry.waterNodeCount,
  waterSerials: entry.waterSerials,
}));

checkEqual(
  'data.patrol.service-water-census',
  {
    nodes: serviceWaterNodes.length,
    paths: serviceWaterPaths.length,
    zones: [
      ...new Set(serviceWaterNodes.map((node) => node.zoneId)),
    ].sort((left, right) => left - right),
    pathDetails: serviceWaterPathProjection,
  },
  {
    nodes: 43,
    paths: 8,
    zones: [399, 599],
    pathDetails: [
      {
        zoneId: 399,
        patrolPathId: 3990826,
        referenceCount: 1,
        nodeCount: 14,
        waterNodeCount: 9,
        waterSerials: [5, 6, 7, 8, 9, 10, 11, 13, 14],
        waterZRange: [274.575, 312.5],
      },
      {
        zoneId: 399,
        patrolPathId: 3990827,
        referenceCount: 1,
        nodeCount: 14,
        waterNodeCount: 9,
        waterSerials: [5, 6, 7, 8, 9, 10, 11, 13, 14],
        waterZRange: [274.575, 312.5],
      },
      {
        zoneId: 599,
        patrolPathId: 5990296,
        referenceCount: 1,
        nodeCount: 10,
        waterNodeCount: 7,
        waterSerials: [1, 2, 3, 4, 5, 6, 10],
        waterZRange: [169.52, 216.425],
      },
      {
        zoneId: 599,
        patrolPathId: 5990297,
        referenceCount: 1,
        nodeCount: 10,
        waterNodeCount: 7,
        waterSerials: [1, 5, 6, 7, 8, 9, 10],
        waterZRange: [171.367, 217.06],
      },
      {
        zoneId: 599,
        patrolPathId: 5990310,
        referenceCount: 1,
        nodeCount: 5,
        waterNodeCount: 5,
        waterSerials: [1, 2, 3, 4, 5],
        waterZRange: [218.067, 263.005],
      },
      {
        zoneId: 599,
        patrolPathId: 5990312,
        referenceCount: 1,
        nodeCount: 1,
        waterNodeCount: 1,
        waterSerials: [1],
        waterZRange: [251.257, 251.257],
      },
      {
        zoneId: 599,
        patrolPathId: 5990317,
        referenceCount: 1,
        nodeCount: 2,
        waterNodeCount: 2,
        waterSerials: [1, 2],
        waterZRange: [274.655, 300.453],
      },
      {
        zoneId: 599,
        patrolPathId: 5990318,
        referenceCount: 1,
        nodeCount: 3,
        waterNodeCount: 3,
        waterSerials: [1, 2, 3],
        waterZRange: [306.497, 339.409],
      },
    ],
  },
);

checkEqual(
  'data.patrol.current-web-water-gap',
  {
    webNodes: webWaterNodes.length,
    webPaths: webWaterPaths.length,
    webZones: [
      ...new Set(webWaterNodes.map((node) => node.zoneId)),
    ].sort((left, right) => left - right),
    webPathDetails: webWaterPathProjection,
    sharedNodes: sharedWaterNodeCount,
    serviceOnlyNodes: serviceOnlyWaterNodeCount,
    webOnlyNodes: webOnlyWaterNodeCount,
  },
  {
    webNodes: 22,
    webPaths: 4,
    webZones: [199, 399],
    webPathDetails: [
      {
        zoneId: 199,
        patrolPathId: 1992586,
        referenceCount: 1,
        nodeCount: 15,
        waterNodeCount: 9,
        waterSerials: [4, 5, 6, 7, 8, 9, 10, 14, 15],
      },
      {
        zoneId: 199,
        patrolPathId: 1992628,
        referenceCount: 1,
        nodeCount: 15,
        waterNodeCount: 9,
        waterSerials: [4, 5, 6, 7, 8, 9, 10, 14, 15],
      },
      {
        zoneId: 399,
        patrolPathId: 3990826,
        referenceCount: 1,
        nodeCount: 14,
        waterNodeCount: 2,
        waterSerials: [2, 12],
      },
      {
        zoneId: 399,
        patrolPathId: 3990827,
        referenceCount: 1,
        nodeCount: 14,
        waterNodeCount: 2,
        waterSerials: [2, 12],
      },
    ],
    sharedNodes: 0,
    serviceOnlyNodes: 43,
    webOnlyNodes: 22,
  },
);

const waterSceneEvidence = waterAssets.scenes
  .map((entry) => {
    const filePath = path.join(projectRoot, 'gayax-web', entry.output);
    const buffer = fs.readFileSync(filePath);
    const actualIdentity = {
      id: entry.id,
      fileName: entry.fileName,
      bytes: buffer.length,
      sha256: sha256(buffer),
    };
    checkEqual(
      `baseline.water.scene.${entry.id}.identity`,
      actualIdentity,
      {
        id: entry.id,
        fileName: entry.fileName,
        bytes: entry.bytes,
        sha256: entry.sha256,
      },
    );
    return {
      ...actualIdentity,
      logicalPath: `gayax-web/${entry.output}`,
      scene: JSON.parse(buffer.toString('utf8')),
    };
  })
  .sort((left, right) => left.id.localeCompare(right.id));

const waterScenes = waterSceneEvidence.map((entry) => entry.scene);
const waterParticleShapes = waterSceneEvidence.flatMap((entry) =>
  entry.scene.shapes
    .filter((shape) => shape.primitiveKind === 'rotating-particles')
    .map((shape) => ({
      sceneId: entry.id,
      blockIndex: shape.blockIndex,
      name: shape.name,
      sourceVertexCount: shape.sourceVertexCount,
    })),
);
const waterNoAlphaShapes = waterSceneEvidence.flatMap((entry) =>
  entry.scene.shapes
    .filter((shape) => shape.alpha === null)
    .map((shape) => ({
      sceneId: entry.id,
      blockIndex: shape.blockIndex,
    })),
);
waterNoAlphaShapes.sort(
  (left, right) =>
    left.sceneId.localeCompare(right.sceneId)
    || left.blockIndex - right.blockIndex,
);
const waterUnresolvedBlockTypeCounts = countBy(
  waterScenes.flatMap((scene) => scene.unresolved?.blocks ?? []),
  (block) => block.type,
);
const waterMorphControllers = waterSceneEvidence.flatMap((entry) =>
  entry.scene.morphControllers.map((controller) => ({
    sceneId: entry.id,
    blockIndex: controller.blockIndex,
    targetName: controller.targetName,
    runtimeStatus: controller.runtimeStatus,
  })),
);
const waterParticleSystemRows = waterSceneEvidence.flatMap((entry) =>
  entry.scene.particleSystems.map((system) => ({
    sceneId: entry.id,
    shapeBlockIndex: system.shapeBlockIndex,
    dataBlockIndex: system.dataBlockIndex,
    dataVertexCount: system.dataVertexCount,
    controllerBlockIndex: system.controllerBlockIndex,
    controllerParsed: system.controllerParsed,
    adjacentBlockType: system.adjacentBlockType,
    adjacentLinkEvidence: system.adjacentLinkEvidence,
  })),
);

checkEqual(
  'baseline.water.manifest-summary',
  {
    packages: waterAssets.summary.packages,
    nifs: waterAssets.summary.nifs,
    scenes: waterAssets.summary.scenes,
    sourcePngs: waterAssets.summary.sourcePngs,
    sourceDds: waterAssets.summary.sourceDds,
    runtimeTextures: waterAssets.summary.runtimeTextures,
    shapes: waterAssets.summary.shapes,
    particleShapes: waterAssets.summary.particleShapes,
    particleVertices: waterAssets.summary.particleVertices,
    uvControllers: waterAssets.summary.uvControllers,
    morphControllers: waterAssets.summary.morphControllers,
    keyframeDataBlocks: waterAssets.summary.keyframeDataBlocks,
    keyframeDataStatic: waterAssets.summary.keyframeDataStatic,
    keyframeDataAnimated: waterAssets.summary.keyframeDataAnimated,
    particleSystemControllers:
      waterAssets.summary.particleSystemControllers,
    alphaPropertyBlocks: waterAssets.summary.alphaPropertyBlocks,
  },
  {
    packages: 3,
    nifs: 27,
    scenes: 27,
    sourcePngs: 38,
    sourceDds: 38,
    runtimeTextures: 38,
    shapes: 229,
    particleShapes: 10,
    particleVertices: 58_097,
    uvControllers: 407,
    morphControllers: 1,
    keyframeDataBlocks: 52,
    keyframeDataStatic: 52,
    keyframeDataAnimated: 0,
    particleSystemControllers: 10,
    alphaPropertyBlocks: 30,
  },
);

checkEqual(
  'baseline.water.scene-static-aggregate',
  {
    scenes: waterScenes.length,
    shapes: waterScenes.reduce(
      (sum, scene) => sum + scene.shapes.length,
      0,
    ),
    shapesWithAlphaFlags4333: waterScenes.reduce(
      (sum, scene) => sum
        + scene.shapes.filter((shape) => shape.alpha?.flags === 4333).length,
      0,
    ),
    shapesWithoutAlpha: waterNoAlphaShapes.length,
    uvControllers: waterScenes.reduce(
      (sum, scene) => sum + scene.uvControllers.length,
      0,
    ),
    keyframeControllers: waterScenes.reduce(
      (sum, scene) => sum + scene.keyframeControllers.length,
      0,
    ),
    keyframeDataBlocks: waterScenes.reduce(
      (sum, scene) => sum + scene.keyframeData.length,
      0,
    ),
    keyframeStaticBlocks: waterScenes.reduce(
      (sum, scene) => sum + scene.summary.keyframeDataStaticCount,
      0,
    ),
    keyframeAnimatedBlocks: waterScenes.reduce(
      (sum, scene) => sum + scene.summary.keyframeDataAnimatedCount,
      0,
    ),
    morphControllers: waterMorphControllers.length,
    morphRuntimeStatus: waterMorphControllers.map(
      (controller) => controller.runtimeStatus,
    ),
    particleSystems: waterParticleSystemRows.length,
    particleVertices: waterParticleSystemRows.reduce(
      (sum, system) => sum + system.dataVertexCount,
      0,
    ),
    unresolvedBlockTypeCounts: waterUnresolvedBlockTypeCounts,
  },
  {
    scenes: 27,
    shapes: 229,
    shapesWithAlphaFlags4333: 223,
    shapesWithoutAlpha: 6,
    uvControllers: 407,
    keyframeControllers: 52,
    keyframeDataBlocks: 52,
    keyframeStaticBlocks: 52,
    keyframeAnimatedBlocks: 0,
    morphControllers: 1,
    morphRuntimeStatus: ['evidence-only-unimplemented'],
    particleSystems: 10,
    particleVertices: 58_097,
    unresolvedBlockTypeCounts: {
      NiKeyframeData: 52,
      NiParticleGrowFade: 10,
      NiParticleSystemController: 10,
    },
  },
);

checkEqual(
  'baseline.water.particle-system-rows',
  waterParticleSystemRows.map((system) => ({
    sceneId: system.sceneId,
    shapeBlockIndex: system.shapeBlockIndex,
    dataBlockIndex: system.dataBlockIndex,
    dataVertexCount: system.dataVertexCount,
    controllerBlockIndex: system.controllerBlockIndex,
    controllerParsed: system.controllerParsed,
    adjacentBlockType: system.adjacentBlockType,
    adjacentLinkEvidence: system.adjacentLinkEvidence,
  })),
  [
    {
      sceneId: 'w102',
      shapeBlockIndex: 274,
      dataBlockIndex: 281,
      dataVertexCount: 5600,
      controllerBlockIndex: 275,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
    {
      sceneId: 'w102',
      shapeBlockIndex: 286,
      dataBlockIndex: 289,
      dataVertexCount: 10_000,
      controllerBlockIndex: 287,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
    {
      sceneId: 'w102',
      shapeBlockIndex: 294,
      dataBlockIndex: 297,
      dataVertexCount: 8000,
      controllerBlockIndex: 295,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
    {
      sceneId: 'w103',
      shapeBlockIndex: 301,
      dataBlockIndex: 308,
      dataVertexCount: 10_000,
      controllerBlockIndex: 302,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
    {
      sceneId: 'w103',
      shapeBlockIndex: 313,
      dataBlockIndex: 316,
      dataVertexCount: 5999,
      controllerBlockIndex: 314,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
    {
      sceneId: 'w201',
      shapeBlockIndex: 162,
      dataBlockIndex: 169,
      dataVertexCount: 5000,
      controllerBlockIndex: 163,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
    {
      sceneId: 'w301',
      shapeBlockIndex: 113,
      dataBlockIndex: 120,
      dataVertexCount: 4000,
      controllerBlockIndex: 114,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
    {
      sceneId: 'w301',
      shapeBlockIndex: 125,
      dataBlockIndex: 128,
      dataVertexCount: 3500,
      controllerBlockIndex: 126,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
    {
      sceneId: 'w302',
      shapeBlockIndex: 93,
      dataBlockIndex: 100,
      dataVertexCount: 2999,
      controllerBlockIndex: 94,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
    {
      sceneId: 'w302',
      shapeBlockIndex: 105,
      dataBlockIndex: 108,
      dataVertexCount: 2999,
      controllerBlockIndex: 106,
      controllerParsed: false,
      adjacentBlockType: 'NiParticleGrowFade',
      adjacentLinkEvidence: 'block-order-adjacent-unverified-ref',
    },
  ],
);

checkEqual(
  'baseline.water.particle-shapes-and-null-alpha',
  {
    particleShapes: waterParticleShapes,
    shapesWithoutAlpha: waterNoAlphaShapes,
  },
  {
    particleShapes: [
      { sceneId: 'w102', blockIndex: 274, name: 'Blizzard', sourceVertexCount: 5600 },
      { sceneId: 'w102', blockIndex: 286, name: 'Blizzard', sourceVertexCount: 10_000 },
      { sceneId: 'w102', blockIndex: 294, name: 'Blizzard', sourceVertexCount: 8000 },
      { sceneId: 'w103', blockIndex: 301, name: 'Blizzard', sourceVertexCount: 10_000 },
      { sceneId: 'w103', blockIndex: 313, name: 'Blizzard', sourceVertexCount: 5999 },
      { sceneId: 'w201', blockIndex: 162, name: 'Blizzard', sourceVertexCount: 5000 },
      { sceneId: 'w301', blockIndex: 113, name: 'Blizzard', sourceVertexCount: 4000 },
      { sceneId: 'w301', blockIndex: 125, name: 'Blizzard', sourceVertexCount: 3500 },
      { sceneId: 'w302', blockIndex: 93, name: 'Blizzard', sourceVertexCount: 2999 },
      { sceneId: 'w302', blockIndex: 105, name: 'Blizzard', sourceVertexCount: 2999 },
    ],
    shapesWithoutAlpha: [
      { sceneId: 'w400', blockIndex: 7 },
      { sceneId: 'w403', blockIndex: 7 },
      { sceneId: 'w403', blockIndex: 16 },
      { sceneId: 'w403', blockIndex: 22 },
      { sceneId: 'w403', blockIndex: 28 },
      { sceneId: 'w404', blockIndex: 20 },
    ],
  },
);

function sourceLineOf(sourceText, needle) {
  const index = sourceText.indexOf(needle);
  if (index < 0) return null;
  return sourceText.slice(0, index).split('\n').length;
}

const BASELINE_SOURCE_SPECS = Object.freeze([
  {
    id: 'mob-runtime',
    logicalPath: 'gayax-web/src/mob-runtime.js',
    bytes: 62_453,
    sha256:
      '92959c76ec01e4baab7d7fa71a2bcf0f3f54f0fa3491226e79b73446b66b9f49',
    present: [
      'if ((group.eventId ?? 0) !== 0) {',
      'this.stats.skippedEvent += 1;',
      'for (const link of group.mobs) {',
      'const origin = memberIndex === 0',
      'isChief: memberIndex === 0',
      'const zResolution = resolveSpawnZ(',
      'const members = Array.from(state.activeIds, (memberId) => (',
      'passive: !hasTarget && isLowLevelPassiveMob(member),',
      "slotOrder: 'web-active-entity-order',",
      'const fileRow = terrain.height - 1 - tile.y;',
      'terrainTileIndex(terrain, x, y)',
    ],
    absent: [
      'relocateSpawnOnTinfo',
      'isForbiddenTinfoPoint',
      'is_blocking_spawn',
    ],
  },
  {
    id: 'mob-ai',
    logicalPath: 'gayax-web/src/mob-ai.js',
    bytes: 21_264,
    sha256:
      '81732b540759440090e77d09c859ca21a6d261003dae0b44423c5dc735585ae9',
    present: [
      'lowLevelPassiveThreshold: 20,',
      'export function isLowLevelPassiveMob(entity, rules = MOB_AI_RULES) {',
    ],
    absent: [],
  },
  {
    id: 'mob-ai-exact',
    logicalPath: 'gayax-web/src/mob-ai-exact.js',
    bytes: 31_649,
    sha256:
      '0ea562b61f39a7686192d02c0b0b0fa19bd7ea5c0f19a4bda28ccb9dab8bfcf6',
    present: [
      'export const LINK_MOB_HELP_SLOT_LIMIT = 8;',
      'const slotMembers = members.slice(0, LINK_MOB_HELP_SLOT_LIMIT);',
      'distanceCheckApplied: false,',
      "action: 'skip-passive',",
    ],
    absent: [],
  },
  {
    id: 'nif-controller-runtime',
    logicalPath: 'gayax-web/public/nif-controller-runtime.js',
    bytes: 23_814,
    sha256:
      '5517b5f0bc958f14129876417585c83d2dfc98d708704d9a509490dd67b61028',
    present: [
      'pathControllers',
      'uvControllers',
      'alphaControllers',
      'billboards',
      'export function evaluateNifPrimitiveRuntime(',
    ],
    absent: ['particle', 'morph', 'emitter'],
  },
  {
    id: 'world-renderer',
    logicalPath: 'gayax-web/public/world-renderer.js',
    bytes: 451_253,
    sha256:
      '42f8e12833a4c333348a3841da36d70060b7d785c50487a39fd72c117d3cdd0c',
    present: [
      'export function resolveEntryCameraFraming(',
      "fidelity: 'web-replica-temporary',",
      '() => buildInteriorSceneCameraBvh({',
      'const collision = resolveCameraOrbitCollision({',
      'const occlusion = resolveInteriorSceneCameraOrbit({',
      '? evaluateNifPrimitiveRuntime(',
    ],
    absent: [
      'NiParticleSystemController',
      'NiParticleGrowFade',
      'NiGeomMorpherController',
      'particleSystem',
    ],
  },
  {
    id: 'camera-math',
    logicalPath: 'gayax-web/public/camera-math.js',
    bytes: 9_570,
    sha256:
      'a003ed323e80cd796ce1b9866641d7aa36b64add19ed4e22327d097b79556127',
    present: [
      'export function resolveCameraOrbitCollision({',
      'const ground = sampleHeight(x, z);',
      'hitDistance - Math.max(0, safetyMargin),',
    ],
    absent: ['buildInteriorSceneCameraBvh', 'triangle', 'bvh'],
  },
  {
    id: 'interior-scene-camera',
    logicalPath: 'gayax-web/public/interior-scene-camera.js',
    bytes: 28_499,
    sha256:
      'f4a412317f37893c5f7ec5392c61de09ed7f3e504074d8817f0626f440ca0841',
    present: [
      'includeTransparent = false,',
      '!includeTransparent && alpha.blend === true',
      'export function buildInteriorSceneCameraBvh({',
      'export function resolveInteriorSceneCameraOrbit({',
    ],
    absent: ['NiParticleSystemController'],
  },
  {
    id: 'terrain-collision',
    logicalPath: 'gayax-web/public/terrain-collision.js',
    bytes: 6_075,
    sha256:
      'b612839449051b1991ff3f60a4f4e43557525e7d0655f876e887e4da63052314',
    present: [
      'export function terrainTileIndex(terrain, localX, localY) {',
      'roundHalfEven((localX * terrain.width) / terrain.mapWidth)',
      'roundHalfEven((localY * terrain.height) / terrain.mapHeight)',
      'export function isTerrainCollisionForbidden',
    ],
    absent: [],
  },
  {
    id: 'terrain-format',
    logicalPath: 'gayax-web/src/terrain-format.js',
    bytes: 2_527,
    sha256:
      '3b2486cc2fa185ad0863e3d4c0e7c8629aa8b38d5327825c7423048f73caa45c',
    present: [
      "import { terrainTileIndex } from '../public/terrain-collision.js';",
      'TERRAIN_TILE_WORLD_SIZE = 7.8125',
      'const sourceRow = rawHeight - 1 - y;',
    ],
    absent: [],
  },
]);

const baselineSourceEvidence = [];
for (const spec of BASELINE_SOURCE_SPECS) {
  const filePath = path.join(projectRoot, spec.logicalPath);
  const exists = fs.existsSync(filePath);
  checkTrue(`baseline.source.${spec.id}.exists`, exists, true, spec.logicalPath);
  const buffer = fs.readFileSync(filePath);
  const sourceText = buffer.toString('utf8');
  const actualIdentity = {
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  checkEqual(
    `baseline.source.${spec.id}.identity`,
    actualIdentity,
    {
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      sha256: spec.sha256,
    },
  );
  const presentMarkers = spec.present.map((text) => ({
    text,
    found: sourceText.includes(text),
    line: sourceLineOf(sourceText, text),
  }));
  const absentMarkers = spec.absent.map((text) => ({
    text,
    found: sourceText.includes(text),
    line: sourceLineOf(sourceText, text),
  }));
  checkEqual(
    `baseline.source.${spec.id}.markers`,
    {
      present: Object.fromEntries(
        presentMarkers.map((marker) => [marker.text, marker.found]),
      ),
      absent: Object.fromEntries(
        absentMarkers.map((marker) => [marker.text, marker.found]),
      ),
    },
    {
      present: Object.fromEntries(spec.present.map((text) => [text, true])),
      absent: Object.fromEntries(spec.absent.map((text) => [text, false])),
    },
  );
  baselineSourceEvidence.push({
    id: spec.id,
    ...actualIdentity,
    lines: sourceText.endsWith('\n')
      ? sourceText.split('\n').length - 1
      : sourceText.split('\n').length,
    presentMarkers,
    absentMarkers,
  });
}

const noDirectCallerFunctions = callerEvidence
  .filter((entry) => entry.callers.length === 0)
  .map((entry) => entry.targetName);
checkEqual(
  'binary.callers.no-direct-callers-set',
  noDirectCallerFunctions,
  [
    'is_chief_linkmob',
    'propagate_goal_to_soldiers',
    'begin_walk_to_goal_linkmob',
  ],
);

const baselineGaps = [
  {
    id: 'E94-BL-01',
    area: 'event-runtime',
    status: 'open',
    original:
      'Load Event definitions, evaluate CauseType 1..6, enqueue EffectType 1/2/8..13, and pump the 32-slot queue on the 6-second tick.',
    current:
      'mob-runtime registerGroup skips eventId != 0; archived Event table has 0 rows and all archived SpawnGroup EventID values are 0.',
    evidence: [
      'E94-F02',
      'E94-F03',
      'E94-F04',
      'sim.event.*',
      'mob-runtime.js present markers',
    ],
  },
  {
    id: 'E94-BL-02',
    area: 'linkmob-runtime',
    status: 'open',
    original:
      'read_npcspawn_table orders by NPCSpawnID; LinkMob uses 8 fixed slots, first non-zero slot as dynamic chief, first successful member as chief, and follower relocation changes only X/Y.',
    current:
      'Web materialization follows archive order, treats memberIndex 0 as permanent chief, resolves spawn Z independently for each member, and builds help lists from active entity order with a passive-level skip.',
    evidence: [
      'E94-F07',
      'E94-F08',
      'data.linkmob.archive-order-mismatch-example',
      'baseline.source.mob-runtime.markers',
    ],
  },
  {
    id: 'E94-BL-03',
    area: 'tinfo-water-and-blockers',
    status: 'open',
    original:
      'Service 2D water uses has_tinfo, out-of-bounds=true, truncated +0.5 grid mapping and direct row indexing; forbid uses separate bit7 plus mutable byte+2 blocker count; relocate_spawn_on_tinfo only updates that count.',
    current:
      'Web terrainTileIndex uses roundHalfEven and mob-runtime flips the file row; dynamic byte+2 blocker counts and relocate_spawn_on_tinfo are absent. Referenced patrol nodes yield 43/8 water nodes/paths in service semantics versus 22/4 in current Web semantics with zero overlap.',
    evidence: [
      'E94-F09',
      'E94-F10',
      'data.patrol.service-water-census',
      'data.patrol.current-web-water-gap',
      'sim.tinfo.*',
    ],
  },
  {
    id: 'E94-BL-04',
    area: 'water-particles-and-morph',
    status: 'open',
    original:
      'Water NIF archive contains 10 NiRotatingParticles shapes, 10 unresolved NiParticleSystemController blocks, 10 adjacent NiParticleGrowFade blocks, and 1 un-evaluated NiGeomMorpherController.',
    current:
      'nif-controller-runtime and world-renderer implement path, UV, alpha and billboard runtime only; no particle emission/lifecycle/grow-fade or morph evaluation exists.',
    evidence: [
      'E94-F11',
      'baseline.water.scene-static-aggregate',
      'baseline.water.particle-system-rows',
      'baseline.source.nif-controller-runtime.markers',
    ],
  },
  {
    id: 'E94-BL-05',
    area: 'camera-occlusion',
    status: 'open',
    original:
      'Original camera occlusion chain, transparent ordering key/direction, and final depth/blend state remain unresolved.',
    current:
      'Entry framing is marked web-replica-temporary; camera-math performs a terrain-height orbit ray plus safety margin; world-renderer adds an interior BVH, whose default excludes alpha-blended transparent primitives.',
    evidence: [
      'E94-F12',
      'baseline.source.world-renderer.markers',
      'baseline.source.camera-math.markers',
      'baseline.source.interior-scene-camera.markers',
    ],
  },
];

const findings = [
  {
    id: 'E94-F01',
    grade: 'A',
    subject: 'heartbeat-and-tick',
    statement:
      'heartbeat directly calls tick_update; tick_update directly calls door/barrier/castle management and event cause/effect processing.',
    evidence: [
      'heartbeat',
      'tick_update',
      'binary.callers.tick_update',
      'binary.function.tick_update',
    ],
  },
  {
    id: 'E94-F02',
    grade: 'A',
    subject: 'event-table-and-zero-rows',
    statement:
      'Legacy Event.frm defines 11 columns with recordLength 39; Event.MYD contains 0 rows, and both object/content SpawnGroup archives have EventID=0 on every row.',
    evidence: [
      'event.table.schema',
      'event.vmdk.frm',
      'event.vmdk.myd',
      'event.data.all-spawn-group-event-id-zero',
    ],
  },
  {
    id: 'E94-F03',
    grade: 'A-static',
    subject: 'event-cause-contract',
    statement:
      'CauseType 1..6 exact/threshold/timestamp/pair/range semantics are recovered; type 2/3 are one-shot and type 3 loader rewrites CauseArg1 from CauseArgTime.',
    evidence: [
      'read_eventdef_table',
      'process_event_cause_trigger_effect',
      'sim.event.cause*',
    ],
  },
  {
    id: 'E94-F04',
    grade: 'A-static-with-data-defect',
    subject: 'event-effect-queue',
    statement:
      'Valid EffectTypes are {1,2,8,9,10,11,12,13}; the queue is 32x16 bytes, subtracts 6 per tick and executes at delay<1; clearing an invalid slot leaves active count undecremented.',
    evidence: [
      'is_valid_eventeffect_type',
      'interpret_and_execute_eventeffect',
      'add_to_eventeffect_que',
      'make_eventeffect_and_add_it',
      'sim.event.queue*',
    ],
  },
  {
    id: 'E94-F05',
    grade: 'A-static',
    subject: 'door-barrier-state',
    statement:
      'Object categories are 1-based; category 11 door resets 0x200 to 0x100 after >9s, hook/lad/ram despawn after >5s, hook clears castle slot, and barrier 12 despawns on 0x200 or regens to max.',
    evidence: [
      'tick_object_door_manage',
      'tick_object_barrier_manage',
      'sim.door*',
      'sim.barrier*',
      'sim.hook*',
      'sim.object.runtime-offset-mapping',
    ],
  },
  {
    id: 'E94-F06',
    grade: 'A-data',
    subject: 'object-catalog-census',
    statement:
      'Archive contains 1,204 objects, 2,378 object spawns, 32,069 SpawnGroups, 5 doors and 6 barriers; 2,370 type-8 object spawn rows join 1 object-missing and 2 SpawnGroup-missing rows.',
    evidence: [
      'data.object.census',
      'data.object.type8-join-and-orphans',
      'data.object.doors-and-barriers',
    ],
  },
  {
    id: 'E94-F07',
    grade: 'A-data',
    subject: 'linkmob-census-and-ordering',
    statement:
      'Playable content has 98 LinkMob groups / 313 members; read_npcspawn_table orders by NPCSpawnID, while archive order is ascending 5, descending 51 and mixed 42. Runtime ordinals are dense after per-zone SpawnGroupID sorting.',
    evidence: [
      'data.linkmob.playable-census',
      'data.linkmob.ordinal-derivation',
      'data.linkmob.archive-order-mismatch-example',
      'read_npcspawn_table',
    ],
  },
  {
    id: 'E94-F08',
    grade: 'A-static',
    subject: 'linkmob-runtime-contract',
    statement:
      'LinkMob manager uses 8 slots, dynamic first-nonzero chief, XY-only follower relocation, no-distance help with hostility for every valid other member; three chief/propagation helpers have no direct caller in current .text.',
    evidence: [
      'check_in_linkmob',
      'check_out_linkmob',
      'is_chief_linkmob',
      'ask_help_linkmob_fellow',
      'relocate_linkmob',
      'binary.callers.no-direct-callers-set',
      'sim.linkmob*',
    ],
  },
  {
    id: 'E94-F09',
    grade: 'A-data',
    subject: 'patrol-and-tinfo-water-census',
    statement:
      '51/51 zoneData tinfo files match the resolution formula and 4 zones lack raw files; 190 SpawnGroup refs join 184 patrol paths / 1,609 nodes. Service semantics classify 43 water nodes / 8 paths, current Web semantics classify 22 / 4 with zero shared nodes.',
    evidence: [
      'data.tinfo.file-set-and-size-formula',
      'data.tinfo.referenced-zone-raw-identities',
      'data.patrol.all-archive-census',
      'data.patrol.spawn-group-reference-join',
      'data.patrol.referenced-paths-by-zone',
      'data.patrol.service-water-census',
      'data.patrol.current-web-water-gap',
    ],
  },
  {
    id: 'E94-F10',
    grade: 'A-static-boundary',
    subject: 'water-z-and-gameplay-boundary',
    statement:
      'Water is a pure 2D tinfo classification (low3==5) with multiple stored-Z fallback branches in get_zPos_on_path; no server evidence establishes water level, depth, swimming, drowning or movement/combat penalties.',
    evidence: [
      'get_zPos_on_path',
      'is_spawn_in_water',
      'is_point_in_water',
      'spawn_generate_randomwalk_goal',
      'relocate_linkmob_randomwalk_goal',
      'sim.path*',
    ],
  },
  {
    id: 'E94-F11',
    grade: 'A-archive / C-runtime',
    subject: 'water-particle-and-morph-runtime',
    statement:
      'Water asset archive holds 27 NIFs, 38 PNG/DDS textures, 229 shapes, 10 particle shapes / 58,097 particle vertices, 52 static keyframe-data blocks, 1 morph controller and 223 alpha flags=4333 shapes; controllers remain parser/runtime-unclosed.',
    evidence: [
      'baseline.water.manifest-summary',
      'baseline.water.scene-static-aggregate',
      'baseline.water.particle-system-rows',
      'baseline.water.particle-shapes-and-null-alpha',
    ],
  },
  {
    id: 'E94-F12',
    grade: 'C-lead',
    subject: 'baseline-and-readiness',
    statement:
      'Current Web code still carries event skip, LinkMob ordering/chief/Z differences, tinfo water row mismatch, static-only particles/morph, and camera occlusion approximation; dynamic Event/door/linkmob/particle/camera recordings are absent.',
    evidence: [
      'baseline.source.*',
      'baselineGaps[]',
      'residuals[]',
    ],
  },
];

const implementationRequirements = [
  {
    id: 'E94-REQ-01',
    status: 'implementation-open',
    requirement:
      'Implement the Event loader, CauseType 1..6 evaluators, EffectType execution, 32-slot queue and delay=pump-6 tick semantics without silently normalizing the invalid-slot counter defect.',
    evidence: ['E94-F02', 'E94-F03', 'E94-F04'],
    technicalPath:
      'Load Event rows into typed definitions; normalize CauseType 3 at load; expose deterministic cause triggers; pump fixed 32-slot queue on tick_update cadence; preserve explicit telemetry for invalid queue entries.',
  },
  {
    id: 'E94-REQ-02',
    status: 'evidence-closed-static / implementation-open',
    requirement:
      'Reproduce door category 11, hook/lad/ram 5/6/10 and barrier category 12 thresholds/state transitions, then trace the unclosed writer that enters door 0x200.',
    evidence: ['E94-F05'],
    technicalPath:
      'Keep state/time fields from SpawnObject; implement strict >9 / >5 second boundaries, hook castle slot clear/save, barrier regen round(regen/100*max), and add telemetry until the 0x200 writer is proven.',
  },
  {
    id: 'E94-REQ-03',
    status: 'implementation-open',
    requirement:
      'Use one-based object categories and exact runtime offset mapping: spawn+0x170 comes from runtime+0x20 (only category 2 copies castle ushort+2), RegenRate stays runtime+0x4c, and local_8[0xb] points to object+0x2c.',
    evidence: ['E94-F05', 'E94-F06'],
    technicalPath:
      'Normalize object runtime construction once, retain raw category indices, and add offset-mapping fixture tests before extending door/barrier logic.',
  },
  {
    id: 'E94-REQ-04',
    status: 'implementation-open',
    requirement:
      'Materialize LinkMob members by NPCSpawnID, manage eight fixed slots with a dynamic first-nonzero chief, relocate followers in X/Y only, and implement no-distance help semantics for every valid other member.',
    evidence: ['E94-F07', 'E94-F08'],
    technicalPath:
      'Replace archive-order/materialization-index assumptions; keep slots un-compacted; derive chief by slot scan; preserve selected Z during relocation; move help targeting to roster slots and hostility-before-status gates; instrument online callers.',
  },
  {
    id: 'E94-REQ-05',
    status: 'implementation-open',
    requirement:
      'Implement RRW007B service water-grid semantics, separate bit7/dynamic byte+2 forbid logic, and all stored-Z fallback branches of get_zPos_on_path before altering Web row orientation.',
    evidence: ['E94-F09', 'E94-F10'],
    technicalPath:
      'Build canonical 2D service grid + mutable blocker counts; verify mixed/composite zone orientation; reconcile the current 43/22 zero-overlap discrepancy; encode path branch formulas and random-walk/flee fallback; do not add unproven water gameplay.',
  },
  {
    id: 'E94-REQ-06',
    status: 'implementation-open',
    requirement:
      'Parse and execute NiParticleSystemController, NiParticleGrowFade and morph runtime for water scenes instead of rendering static initial particle geometry only.',
    evidence: ['E94-F11'],
    technicalPath:
      'Recover binary controller fields for emission, velocity, lifetime, grow/fade and spawn/update timing; evaluate morph weights and skin/morph target blending; keep current static evidence as archive-only until matched.',
  },
  {
    id: 'E94-REQ-07',
    status: 'implementation-open',
    requirement:
      'Recover the original camera occlusion/transparent ordering/depth chain and replace web-replica-temporary framing and terrain-only fallback with evidence-matched occlusion policy.',
    evidence: ['E94-F12'],
    technicalPath:
      'Continue original occlusion sorter and final depth/blend state trace; define transparent inclusion policy; compare corridor/bridge/indoor scenarios against client runtime before changing BVH defaults.',
  },
  {
    id: 'E94-REQ-08',
    status: 'qa-ready',
    requirement:
      'Keep E94 evidence reproducible: pinned binary/JSON/VMDK/scene hashes, synthetic contract fixtures, current-baseline marker assertions, and deterministic JSON write/verify mode.',
    evidence: ['E94-F01', 'E94-F02', 'E94-F05', 'E94-F09', 'E94-F12'],
    technicalPath:
      'Run node gayax-web/scripts/verify-dynamic-scene-doors.mjs --write twice, verify stable hashes, then run without --write to fail on any artifact drift.',
  },
];

const residuals = [
  {
    id: 'E94-R01',
    grade: 'C',
    question:
      'No archived Event rows exist and no live event recording proves cause scheduling, effect timing, or server runtime use.',
    nextStep:
      'Locate a populated Event database or capture live GM/server-triggered events and door/barrier state transitions.',
  },
  {
    id: 'E94-R02',
    grade: 'C',
    question:
      'The write path that puts category-11 door state into 0x200 is not found; is_attackable_object excludes door 11.',
    nextStep:
      'Trace door-hit/script/protocol state mutations to 0x200 and record the actor/source before implementing trigger logic.',
  },
  {
    id: 'E94-R03',
    grade: 'C',
    question:
      'is_chief_linkmob, propagate_goal_to_soldiers and begin_walk_to_goal_linkmob have no direct callers in the current .text scan.',
    nextStep:
      'Check indirect function pointers, initialization tables and live traces to establish whether online AI invokes them.',
  },
  {
    id: 'E94-R04',
    grade: 'C',
    question:
      'Current Web tinfo mapping differs from service semantics (22/4 versus 43/8 water nodes/paths, zero overlap); missing tinfo zones 120/220/320/520 also lack proven fallback.',
    nextStep:
      'Validate orientation with client terrain/height anchors and live movement, then port service grid indexing, forbid bit7 and dynamic byte+2 count semantics.',
  },
  {
    id: 'E94-R05',
    grade: 'C',
    question:
      'NiParticleSystemController and NiParticleGrowFade binary layouts, emission/lifecycle timing, and morph weight evaluation are not parsed or executed.',
    nextStep:
      'Decode the large controller blocks from water NIFs and compare emitted counts/alpha over time with original client.',
  },
  {
    id: 'E94-R06',
    grade: 'C',
    question:
      'Original camera occlusion chain, transparent sorting key/direction and depth/blend final state remain unclosed.',
    nextStep:
      'Continue static trace of transparent collection/sorter/commit and add controlled bridge/indoor camera scenarios.',
  },
  {
    id: 'E94-R07',
    grade: 'D-open',
    question:
      'No dynamic recordings validate Event, door/barrier, LinkMob, water Z fallback, particle or camera behavior end-to-end.',
    nextStep:
      'Keep readiness at C-lead; collect live client/server captures before proposing B-grade closure.',
  },
];

function summarizeChecks(prefixes) {
  const selected = checks.filter((check) =>
    prefixes.some((prefix) => check.id.startsWith(prefix))
  );
  return {
    total: selected.length,
    passed: selected.filter((check) => check.passed).length,
    failed: selected.filter((check) => !check.passed).length,
    ids: selected.map((check) => check.id),
  };
}

const eventContract = {
  schema: EVENT_SCHEMA,
  round: ROUND,
  evidenceId: EVIDENCE_ID,
  targetId: TARGET_ID,
  date: EVIDENCE_DATE,
  inputs: {
    zoned: INPUT_SPECS.zoned,
    eventFiles: EVENT_FILE_SPECS,
    descriptor: VMDK_DESCRIPTOR_EXPECTATION,
  },
  vmdk: {
    descriptor: eventExtraction.source.descriptorFile,
    partitions: eventExtraction.source.partitions,
    selectedPartition: eventExtraction.source.partition,
    filesystem: eventExtraction.source.filesystem,
    extents: eventExtraction.source.extents,
    files: eventFileEvidence,
  },
  heartbeat: {
    heartbeatAddress: '0x080632b0',
    tickUpdateAddress: '0x08062868',
    tickUpdateCaller: 'heartbeat',
    queuePumpDeltaSeconds: 6,
    decodedEventRowCount: eventTable.rows.length,
  },
  table: {
    columns: normalizedEventColumns,
    recordLength: eventTable.recordLength,
    physicalRowCount: eventTable.physicalRowCount,
    activeRowCount: eventTable.rows.length,
    objectEventIdZeroRows: objectsEventIdZero,
    objectSpawnGroupRows: objectsArchive.spawnGroups.length,
    contentEventIdZeroRows: contentEventIdZero,
    contentSpawnGroupRows: contentArchive.spawnGroups.length,
  },
  causes: [
    {
      type: 1,
      trigger: 'arg1 === CauseArg1',
      repeatable: true,
      clearsCauseType: false,
    },
    {
      type: 2,
      trigger: 'arg1 >= CauseArg1',
      repeatable: false,
      clearsCauseType: true,
    },
    {
      type: 3,
      trigger:
        'arg1 >= CauseArg1; loader maps CauseArg1 from CauseArgTime and zeroes expired rows',
      repeatable: false,
      clearsCauseType: true,
    },
    {
      type: 4,
      trigger: 'arg1 === CauseArg1 && arg2 === CauseArg2',
      repeatable: true,
      clearsCauseType: false,
    },
    {
      type: 5,
      trigger: 'arg1 === CauseArg1',
      repeatable: true,
      clearsCauseType: false,
    },
    {
      type: 6,
      trigger:
        'CauseArg1 <= arg1 <= CauseArg2 and every spanned SpawnGroup exists with runtime+0x2c == 0',
      repeatable: true,
      clearsCauseType: false,
    },
  ],
  queue: {
    slotCount: 32,
    slotBytes: 16,
    validEffectTypes: VALID_EFFECT_TYPES,
    delayPumpSeconds: 6,
    executeWhenDelayLessThan: 1,
    negativeDelayClampsToZero: true,
    fullQueueReturn: -1,
    invalidTypeReturn: 0,
    invalidSlotDefect:
      'An invalid effect slot is cleared without decrementing nEventEffect.',
  },
  effects: {
    1: 'Spawn NPC in SpawnGroup EffectArg1 when that group exists.',
    2: 'Despawn SpawnGroup EffectArg1: type 2 NPC, type 8 object when runtime exists, otherwise unsupported.',
    8: 'Set leftTimeToCloseZone = EffectArg1 * 60 only when existing timer is <0, NaN or 0.',
    9: 'Set leftTimeToCloseZone = -1, report zone status 1 and clear swaying/darkness/message weights.',
    10: 'Set object flags4e bit 0 for runtime resolved by EffectArg1.',
    11: 'Clear object flags4e bit 0 for runtime resolved by EffectArg1.',
    12: 'Set SpawnGroup flags3c = 1 for inclusive range EffectArg1..EffectArg2.',
    13: 'Clear SpawnGroup flags3c = 0 for inclusive range EffectArg1..EffectArg2.',
  },
  doorsAndBarriers: {
    oneBasedCategories: objectsArchive.enums.objectCategory,
    doorCategory: 11,
    barrierCategory: 12,
    doorRule:
      'state170 === 0x200 and now - object.lastStateTime > 9 => state170 = 0x100, dirty + sync.',
    hookLadRamRule:
      'category in {5,6,10}, state170 bit 0x200 set and elapsed > 5; category 5 castle clears slot objectId - castleId*100 - 0x23 in 0..5 and saves castle; then despawn.',
    barrierRule:
      'state170 bit 0x200 => despawn; else current != max and regen != 0 => increment round(regen/100*max) and clamp to max.',
    attackableObjectCategories: [1, 5, 6, 10, 12],
    runtimeOffsets: {
      'runtime+0x20': 'field20; ordinary objects 0, category 2 copies castle ushort+2',
      'runtime+0x4c': 'RegenRate',
      'spawn+0x170': 'state170 initialized from runtime+0x20, not RegenRate',
      'object+0x2c': 'int* indexed by local_8[0xb]',
    },
  },
  verification: {
    checks: summarizeChecks([
      'binary.',
      'event.',
      'sim.event.',
      'sim.door.',
      'sim.hook.',
      'sim.barrier.',
      'sim.object.',
      'data.object.',
    ]),
  },
  residuals: residuals.filter((residual) =>
    ['E94-R01', 'E94-R02'].includes(residual.id)
  ),
};

const objectCatalogCensus = {
  schema: OBJECT_SCHEMA,
  round: ROUND,
  evidenceId: EVIDENCE_ID,
  targetId: TARGET_ID,
  date: EVIDENCE_DATE,
  input: INPUT_SPECS.objectsJson,
  summary: objectsArchive.summary,
  categoryEnumOneBased: objectsArchive.enums.objectCategory,
  categoryCounts: objectCategoryCounts,
  spawnCategoryCounts: objectSpawnCategoryCounts,
  spawnGroupTypeCounts,
  type8Join: {
    rows: type8ObjectSpawns.length,
    categoryCounts: type8CategoryCounts,
    fullyMatchedRows: objectsArchive.summary.objectSpawnFullyMatchedRows,
    missingObjectRows: objectsArchive.summary.objectSpawnMissingObjectRows,
    missingSpawnGroupRows:
      objectsArchive.summary.objectSpawnMissingSpawnGroupRows,
    orphanBarrierId: orphanBarrier?.ObjectId ?? null,
  },
  doors: {
    count: doors.length,
    objects: doors.map((object) => ({
      id: object.ObjectId,
      model: object.model,
      hp: object.hp,
      regenRate: object.RegenRate,
    })),
    type8Spawns: joinedDoorsType8.map((row) => ({
      objectId: row.ObjectId,
      spawnGroupId: row.SpawnGroupId,
    })),
    type2Spawns: type2DoorRows.map((row) => ({
      objectId: row.ObjectId,
      spawnGroupId: row.SpawnGroupId,
    })),
  },
  barriers: {
    count: barriers.length,
    objects: barriers.map((object) => ({
      id: object.ObjectId,
      hp: object.hp,
      regenRate: object.RegenRate,
    })),
    type8Spawns: joinedBarriersType8.map((row) => ({
      objectId: row.ObjectId,
      spawnGroupId: row.SpawnGroupId,
    })),
  },
  runtimeContract: eventContract.doorsAndBarriers,
  verification: {
    checks: summarizeChecks([
      'data.object.',
      'sim.object.',
      'sim.door.',
      'sim.hook.',
      'sim.barrier.',
    ]),
  },
  residuals: residuals.filter((residual) => residual.id === 'E94-R02'),
};

const linkMobGroupRows = [...playableLinkMobGroups]
  .sort((left, right) => Number(left.id) - Number(right.id))
  .map((group) => {
    const zoneId = Number(group.zoneId);
    const derived = playableDerivedOrdinals[zoneId]?.derived.find(
      (entry) => entry.groupId === Number(group.id),
    );
    return {
      id: Number(group.id),
      zoneId,
      linkMobFlag: Number(group.linkMobFlag),
      runtimeOrdinal: derived?.runtimeOrdinal ?? null,
      linkMobRadius: Number(group.linkMobRadius),
      territoryRadius: Number(group.territoryRadius),
      respawnSeconds: Number(group.respawnSeconds),
      memberCount: group.mobs.length,
      archiveOrder: group.mobs.map((member) => Number(member.npcSpawnId)),
      runtimeOrder: [...group.mobs]
        .sort(
          (left, right) =>
            Number(left.npcSpawnId) - Number(right.npcSpawnId),
        )
        .map((member) => Number(member.npcSpawnId)),
    };
  });
const nonDenseOrdinalZones = Object.fromEntries(
  Object.entries(allDerivedOrdinals)
    .filter(([, entry]) => !entry.rawFlagsDense)
    .map(([zoneId, entry]) => [
      zoneId,
      {
        count: entry.count,
        rawFlagUniqueCount: entry.rawFlagUniqueCount,
        runtimeOrdinalsDense: entry.runtimeOrdinalsDense,
        derived: entry.derived,
      },
    ]),
);

const linkMobCensus = {
  schema: LINKMOB_SCHEMA,
  round: ROUND,
  evidenceId: EVIDENCE_ID,
  targetId: TARGET_ID,
  date: EVIDENCE_DATE,
  inputs: {
    content: INPUT_SPECS.contentJson,
    objects: INPUT_SPECS.objectsJson,
  },
  playable: {
    groups: playableLinkMobGroups.length,
    members: playableLinkMobMembers.length,
    zones: playableZoneSummary,
    memberCounts: playableSizeCounts,
    orderCounts: playableOrderCounts,
    radiusCounts: playableRadiusCounts,
    territoryCounts: playableTerritoryCounts,
    nonzeroPatrolPathGroups: playableLinkMobGroups.filter(
      (group) => Number(group.patrolPathId) !== 0,
    ).length,
    uniqueWeights: [
      ...new Set(
        playableLinkMobMembers.map((member) => Number(member.weight)),
      ),
    ].sort((left, right) => left - right),
  },
  allArchive: {
    groups: allLinkMobGroups.length,
    zones: Object.keys(allDerivedOrdinals).length,
    runtimeOrdinalsDense: Object.values(allDerivedOrdinals).every(
      (entry) => entry.runtimeOrdinalsDense,
    ),
    nonDenseRawFlagZones: nonDenseOrdinalZones,
  },
  archiveOrderMismatchExample: {
    groupId: Number(targetLinkMobGroup.id),
    rawFlag: Number(targetLinkMobGroup.linkMobFlag),
    archiveOrder: targetLinkMobGroup.mobs.map((member) =>
      Number(member.npcSpawnId),
    ),
    runtimeOrder: [...targetLinkMobGroup.mobs]
      .sort(
        (left, right) =>
          Number(left.npcSpawnId) - Number(right.npcSpawnId),
      )
      .map((member) => Number(member.npcSpawnId)),
    archiveMobIds: targetLinkMobGroup.mobs.map((member) =>
      Number(member.mobId),
    ),
  },
  groups: linkMobGroupRows,
  runtimeContract: {
    archiveLoaderOrder: 'order by NPCSpawnID',
    groupSortOrder: 'ZoneID, then ascending SpawnGroupID; runtime ordinal is 1-based',
    slotCount: 8,
    slotCompactionOnCheckout: false,
    chiefRule: 'first non-zero slot, dynamic after removal',
    spawnChiefRule: 'first successfully materialized member; remaining members relocate X/Y only',
    helpSlotOrder: 'LinkMob slot order',
    helpDistanceCheck: false,
    helpAllValidOthersGetHostility: true,
    helpTargetChangeGate: '(flags170 & 0x10) == 0',
    helpParticipateFlag: '+0xc14 = 1; professionalId != 0 also runs action 2',
    noDirectCallerFunctions,
  },
  verification: {
    checks: summarizeChecks(['data.linkmob.', 'sim.linkmob.']),
  },
  residuals: residuals.filter((residual) => residual.id === 'E94-R03'),
};

const patrolWaterCensus = {
  schema: PATROL_WATER_SCHEMA,
  round: ROUND,
  evidenceId: EVIDENCE_ID,
  targetId: TARGET_ID,
  date: EVIDENCE_DATE,
  inputs: {
    patrolNodes: INPUT_SPECS.patrolNodesJson,
    content: INPUT_SPECS.contentJson,
  },
  tinfo: {
    filePattern: 'tinfo%03d.raw',
    resolutionFormula:
      'round((zone_width / 1.5625) / 5) x round((zone_height / 1.5625) / 5)',
    zoneDataRows: contentArchive.zoneData.length,
    rawFiles: tinfoRawEntries.length,
    missingZoneIds: tinfoMissingZoneIds,
    unexpectedZoneIds: tinfoUnexpectedZoneIds,
    allSizeFormulaMatched: tinfoRawEntries.every(
      (entry) => entry.sizeFormulaMatched,
    ),
    aggregateSha256: tinfoAggregateSha256,
    files: tinfoRawEntries.map(({ buffer: ignoredBuffer, ...entry }) => entry),
  },
  patrol: {
    counts: patrolArchive.counts,
    spawnGroupReferences: patrolSpawnGroupReferences,
    uniquePathKeys: referencedPatrolPathKeys.length,
    matchedPathKeys: referencedPatrolPaths.length,
    unmatchedPathKeys: unmatchedPatrolPathKeys,
    unusedPaths: unusedPatrolPathKeys.length,
    referencedNodes: referencedPatrolNodeCount,
    referencedByZone: sortedNumericKeys(referencedPatrolZoneCensus),
    referencedPathRows: referencedPatrolWaterRows,
  },
  waterPredicate: {
    inputDimensions: '2D x/y only; Z is not read',
    hasTinfoFalse: 'returns water=false',
    outOfBounds: 'returns water=true',
    inBounds: '(cell.byte3 & 7) === 5',
    coordinateFormula:
      'trunc(0.5 + ((coord - 3.90625 - zone_min) * ti_res) / zone_size)',
    forbidIsSeparate:
      'bit7 and dynamic byte+2 blocker count are independent from low3 water classification',
  },
  serviceWaterCensus: {
    semantics:
      'RRW007B service direct row indexing: tm[iy][ix].byte3 with truncated +0.5 mapping',
    nodeCount: serviceWaterNodes.length,
    pathCount: serviceWaterPaths.length,
    zones: [
      ...new Set(serviceWaterNodes.map((node) => node.zoneId)),
    ].sort((left, right) => left - right),
    paths: serviceWaterPaths,
  },
  currentWebWaterBaseline: {
    semantics:
      'terrainTileIndex uses roundHalfEven((local * res) / mapSize); mob-runtime applies fileRow = terrain.height - 1 - tile.y and does not wire dynamic byte+2 blocker counts',
    nodeCount: webWaterNodes.length,
    pathCount: webWaterPaths.length,
    zones: [
      ...new Set(webWaterNodes.map((node) => node.zoneId)),
    ].sort((left, right) => left - right),
    paths: webWaterPaths,
  },
  comparison: {
    sharedNodes: sharedWaterNodeCount,
    serviceOnlyNodes: serviceOnlyWaterNodeCount,
    webOnlyNodes: webOnlyWaterNodeCount,
    status: 'open-static-gap',
    warning:
      'Do not infer global map orientation from this census alone; confirm axis/row orientation against client terrain and runtime movement before changing Web mapping.',
  },
  pathZRules: {
    entrySampling:
      'If has_heightmap != 0, get_zPos_on_path samples spawn terrain Z once before branch selection, including when spawn is in water.',
    branchSummary: [
      '0/1 node, no other spawn: water/no-heightmap => (spawnZ + goalZ) / 2; land => entry spawn heightmap Z.',
      '0/1 node with other spawn: water/no-heightmap => (4.5 + other.z + spawnZ) / 2; land typeMask 2 => max(spawnMapZ, blended); otherwise spawnMapZ.',
      'multi-node first path index: water/no-heightmap => max(spawnZ, 4.5 + firstNodeX); land => entry spawn heightmap Z.',
      'multi-node middle index: water/no-heightmap => 4.5 + max(node.x, node.y); land => entry spawn heightmap Z.',
      'multi-node terminal with other spawn within |spawnZ-other.z| <= 18: water/no-heightmap => (4.5 + other.z + final.x) / 2; land typeMask 2 => max(spawnMapZ, blended); otherwise spawnMapZ.',
      'multi-node terminal otherwise: no-heightmap => 4.5 + final.x; otherwise final.x; this branch does not query water.',
    ],
    progressGate:
      'spawn+0xb4d == 2, path count > 0, timer <= 0, current-node 2D distance < 5.5242719650268555.',
    constants: Object.fromEntries(
      constantEvidence
        .filter((entry) =>
          [
            'path_turn_distance',
            'path_height_bias',
            'path_average_divisor',
            'path_terminal_distance',
            'path_branch_bias',
            'water_half_cell',
            'water_half_rounding',
          ].includes(entry.name)
        )
        .map((entry) => [entry.name, entry.value]),
    ),
  },
  verification: {
    checks: summarizeChecks([
      'data.tinfo.',
      'data.patrol.',
      'sim.tinfo.',
      'sim.water.',
      'sim.path.',
    ]),
  },
  residuals: residuals.filter((residual) => residual.id === 'E94-R04'),
};

const artifactPayloads = {
  'event-contract.json': eventContract,
  'object-catalog-census.json': objectCatalogCensus,
  'linkmob-census.json': linkMobCensus,
  'patrol-water-census.json': patrolWaterCensus,
};
const artifactTexts = Object.fromEntries(
  Object.entries(artifactPayloads).map(([name, payload]) => [
    name,
    stableJson(payload),
  ]),
);
const artifactStats = Object.fromEntries(
  Object.entries(artifactTexts)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, text]) => [
      name,
      textStat(Buffer.from(text, 'utf8')),
    ]),
);

const scriptText = fs.readFileSync(scriptPath, 'utf8');
const scriptStat = {
  logicalPath: 'gayax-web/scripts/verify-dynamic-scene-doors.mjs',
  ...textStat(Buffer.from(scriptText, 'utf8')),
};
const summary = {
  total: checks.length,
  passed: checks.filter((check) => check.passed).length,
  failed: checks.filter((check) => !check.passed).length,
  failedChecks: checks
    .filter((check) => !check.passed)
    .map((check) => check.id),
};

const evidence = {
  schema: EVIDENCE_SCHEMA,
  schemaVersion: 1,
  round: ROUND,
  evidenceId: EVIDENCE_ID,
  targetId: TARGET_ID,
  date: EVIDENCE_DATE,
  readiness: {
    previous: 'D-open',
    recommended: SUSPECTED_READINESS,
    canPromoteToB: false,
    rationale:
      'Static call chains and archive censuses are reproducible, but Event table rows are empty and no live Event/door/LinkMob/particle/camera recordings close dynamic behavior.',
  },
  scope: {
    reverseSubjects: [
      'dynamic scene objects',
      'doors and barriers',
      'event causes and effect queue',
      'LinkMob roster and help behavior',
      'patrol paths and 2D tinfo water Z fallback',
      'water particle/morph static assets',
      'camera occlusion baseline',
    ],
    evidenceBoundary:
      'Static ELF/ELF data/VMDK/JSON/NIF-scene analysis plus deterministic synthetic fixtures; no online event trigger, runtime screenshot or packet recording is claimed.',
  },
  inputs: Object.fromEntries(
    Object.entries(INPUT_SPECS).map(([key, spec]) => [key, { ...spec }]),
  ),
  vmdk: {
    descriptor: VMDK_DESCRIPTOR_EXPECTATION,
    partitions: eventExtraction.source.partitions,
    selectedPartition: eventExtraction.source.partition,
    filesystem: eventExtraction.source.filesystem,
    extents: eventExtraction.source.extents,
  },
  eventFiles: eventFileEvidence,
  eventTable: {
    columns: normalizedEventColumns,
    recordLength: eventTable.recordLength,
    physicalRowCount: eventTable.physicalRowCount,
    activeRowCount: eventTable.rows.length,
    objectSpawnGroupRows: objectsArchive.spawnGroups.length,
    objectEventIdZeroRows: objectsEventIdZero,
    contentSpawnGroupRows: contentArchive.spawnGroups.length,
    contentEventIdZeroRows: contentEventIdZero,
  },
  binary: {
    elf: {
      class: elf.elfClass,
      endian: elf.dataEncoding,
      type: elf.type,
      machine: elf.machine,
    },
    functions: functionEvidence,
    callers: callerEvidence,
    strings: stringEvidence,
    constants: constantEvidence,
  },
  dataCensus: {
    objects: {
      objects: objectsArchive.objects.length,
      objectSpawns: objectsArchive.objectSpawns.length,
      spawnGroups: objectsArchive.spawnGroups.length,
      categories: objectCategoryCounts,
      spawnCategories: objectSpawnCategoryCounts,
      spawnGroupTypes: spawnGroupTypeCounts,
      type8Join: objectCatalogCensus.type8Join,
      doors: objectCatalogCensus.doors,
      barriers: objectCatalogCensus.barriers,
    },
    linkMob: {
      playable: linkMobCensus.playable,
      allArchive: linkMobCensus.allArchive,
      archiveOrderMismatchExample:
        linkMobCensus.archiveOrderMismatchExample,
    },
    patrolWater: {
      tinfo: {
        zoneDataRows: patrolWaterCensus.tinfo.zoneDataRows,
        rawFiles: patrolWaterCensus.tinfo.rawFiles,
        missingZoneIds: patrolWaterCensus.tinfo.missingZoneIds,
        allSizeFormulaMatched:
          patrolWaterCensus.tinfo.allSizeFormulaMatched,
        aggregateSha256: patrolWaterCensus.tinfo.aggregateSha256,
      },
      patrol: {
        counts: patrolWaterCensus.patrol.counts,
        spawnGroupReferences:
          patrolWaterCensus.patrol.spawnGroupReferences,
        uniquePathKeys: patrolWaterCensus.patrol.uniquePathKeys,
        matchedPathKeys: patrolWaterCensus.patrol.matchedPathKeys,
        unusedPaths: patrolWaterCensus.patrol.unusedPaths,
        referencedNodes: patrolWaterCensus.patrol.referencedNodes,
        referencedByZone: patrolWaterCensus.patrol.referencedByZone,
      },
      serviceWater: {
        nodes: patrolWaterCensus.serviceWaterCensus.nodeCount,
        paths: patrolWaterCensus.serviceWaterCensus.pathCount,
        zones: patrolWaterCensus.serviceWaterCensus.zones,
      },
      currentWebWater: {
        nodes: patrolWaterCensus.currentWebWaterBaseline.nodeCount,
        paths: patrolWaterCensus.currentWebWaterBaseline.pathCount,
        zones: patrolWaterCensus.currentWebWaterBaseline.zones,
      },
      comparison: patrolWaterCensus.comparison,
    },
  },
  waterAssets: {
    manifestSummary: waterAssets.summary,
    sceneFiles: waterSceneEvidence.map(({ scene: ignoredScene, ...entry }) =>
      entry
    ),
    sceneAggregate: {
      scenes: waterScenes.length,
      shapes: waterScenes.reduce(
        (sum, scene) => sum + scene.shapes.length,
        0,
      ),
      shapesWithAlphaFlags4333: waterScenes.reduce(
        (sum, scene) => sum
          + scene.shapes.filter((shape) => shape.alpha?.flags === 4333).length,
        0,
      ),
      shapesWithoutAlpha: waterNoAlphaShapes.length,
      keyframeDataBlocks: waterScenes.reduce(
        (sum, scene) => sum + scene.keyframeData.length,
        0,
      ),
      keyframeDataStatic: waterScenes.reduce(
        (sum, scene) => sum + scene.summary.keyframeDataStaticCount,
        0,
      ),
      keyframeDataAnimated: waterScenes.reduce(
        (sum, scene) => sum + scene.summary.keyframeDataAnimatedCount,
        0,
      ),
      morphControllers: waterMorphControllers,
      particleSystems: waterParticleSystemRows,
      particleShapes: waterParticleShapes,
      shapesWithoutAlphaList: waterNoAlphaShapes,
      unresolvedBlockTypeCounts: waterUnresolvedBlockTypeCounts,
    },
    limitations: waterAssets.limitations,
  },
  baselineSources: baselineSourceEvidence,
  baselineGaps,
  findings,
  implementationRequirements,
  residuals,
  checks,
  summary,
  artifacts: artifactStats,
  script: scriptStat,
  reproduction: {
    writeCommand:
      'node gayax-web/scripts/verify-dynamic-scene-doors.mjs --write',
    verifyCommand:
      'node gayax-web/scripts/verify-dynamic-scene-doors.mjs',
    repeatWriteCommand:
      'node gayax-web/scripts/verify-dynamic-scene-doors.mjs --write',
    expected:
      'Both write runs produce identical artifact SHA-256 values; verify run compares every byte and fails on any mismatch.',
  },
};

const outputTexts = {
  ...artifactTexts,
  'evidence.json': stableJson(evidence),
};
if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const [name, text] of Object.entries(outputTexts)) {
    fs.writeFileSync(path.join(outputDirectory, name), text, 'utf8');
  }
}
if (!fs.existsSync(outputDirectory)) {
  throw new Error(
    `输出目录不存在: ${outputDirectoryRelative}; 请先运行 --write`,
  );
}
const persistedStats = {};
for (const [name, expectedText] of Object.entries(outputTexts)) {
  const filePath = path.join(outputDirectory, name);
  const actualBuffer = fs.readFileSync(filePath);
  const expectedBuffer = Buffer.from(expectedText, 'utf8');
  if (!actualBuffer.equals(expectedBuffer)) {
    throw new Error(
      `${name} 与确定性生成结果不一致: expected=${sha256(expectedBuffer)}, `
        + `actual=${sha256(actualBuffer)}`,
    );
  }
  persistedStats[name] = {
    ...textStat(actualBuffer),
    logicalPath: `${outputDirectoryRelative}/${name}`,
  };
}

console.log(
  JSON.stringify(
    {
      mode: writeMode ? 'write' : 'verify',
      evidenceId: EVIDENCE_ID,
      targetId: TARGET_ID,
      readiness: SUSPECTED_READINESS,
      checks: summary,
      outputs: Object.fromEntries(
        Object.entries(persistedStats).sort(([left], [right]) =>
          left.localeCompare(right)
        ),
      ),
      script: scriptStat,
    },
    null,
    2,
  ),
);
