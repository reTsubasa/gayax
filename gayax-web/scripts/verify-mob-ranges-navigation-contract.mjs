#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-mob-ranges-navigation-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e104-mob-ranges-navigation';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const writeMode = process.argv.includes('--write');
const serverRoot = process.env.GAYAX_E104_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E104_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');

const ROUND = Object.freeze({
  index: 54,
  date: '2026-12-18',
  evidenceId: 'E104',
  issue: '#51',
  routes: Object.freeze({
    primary: Object.freeze(['RR-11-U07', 'RR-11-U05']),
    associated: Object.freeze(['RR-05']),
  }),
  status: 'B-partial',
});

const SCHEMA_ID = 'gayax-e104-mob-ranges-navigation-contract-v1';
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);

const canonicalInputSpecs = Object.freeze([
  {
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'content_json',
    role: 'canonical-content-and-spawn-table-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'gayax-web', 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  {
    id: 'objects_json',
    role: 'canonical-object-spawn-archive',
    logicalPath: 'gayax-web/imports/gayax-objects.json',
    filePath: path.join(projectRoot, 'gayax-web', 'imports', 'gayax-objects.json'),
    bytes: 15_076_639,
    sha256: '1824ec66563bd57c6f783f5472a30922107ba42a85ec934b141d2b03be9369ca',
  },
  {
    id: 'patrol_nodes_json',
    role: 'canonical-patrol-node-archive',
    logicalPath: 'gayax-web/imports/gayax-patrol-nodes.json',
    filePath: path.join(projectRoot, 'gayax-web', 'imports', 'gayax-patrol-nodes.json'),
    bytes: 340_605,
    sha256: '5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc',
  },
  {
    id: 'water_assets_json',
    role: 'canonical-water-asset-manifest',
    logicalPath: 'gayax-web/imports/gayax-water-assets.json',
    filePath: path.join(projectRoot, 'gayax-web', 'imports', 'gayax-water-assets.json'),
    bytes: 521_273,
    sha256: '06778b75bac027b3abc39881716bd01bbb8bbadc9ffef8c3732f8998f6b787f6',
  },
  {
    id: 'hp_run_speed_txt',
    role: 'canonical-hp-run-speed-table',
    logicalPath: 'server/home/game/newworld/zoned/hp_run_speed.txt',
    filePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'hp_run_speed.txt'),
    bytes: 1_052,
    sha256: '6aa1208e5ff81d5863f1e8daf26f3da02105b690350dc1907178b78596336b03',
  },
]);

const webBaselineRelativePaths = Object.freeze([
  'gayax-web/src/config.js',
  'gayax-web/src/mob-ai.js',
  'gayax-web/src/mob-ai-exact.js',
  'gayax-web/src/mob-runtime.js',
  'gayax-web/src/movement.js',
  'gayax-web/src/terrain.js',
  'gayax-web/src/terrain-format.js',
  'gayax-web/src/patrol-nodes.js',
  'gayax-web/docs/M7-MOB-AI.md',
]);

const functionSpecs = Object.freeze([
  ['heartbeat', 0x080632b0, 420, '9890d98523ecbc27c76997b7914bafc0c1fea168b8ab9e687d5fdd461d16a481'],
  ['perform_idlenpc', 0x0809218c, 980, '797b819621c4e3ea49a9a7064b9fb362627f608e08e418c5895048129d92286f'],
  ['perform_pathfinding', 0x08127790, 100, '2db594f0d66c89af30c4ce86983574d65ac881897eb0e9dfc8c5602bb2f77126'],
  ['perform_chase', 0x080c08e4, 648, '6735f25dc26bd47fdd951e534ba15333af493a35ec5b0ae17bef414438a36c43'],
  ['get_attackable_distance', 0x0808f8f4, 236, '01f0f13e8caf6e63598ef3f9807aa914660b5ceca735a0d0b57b59f8e0bd8f14'],
  ['get_active_weapon_attack_range', 0x0808f640, 692, '4ce3634044f4e34e0156967788f51370a8a04e79de2c4020704a6c6bd773abe4'],
  ['get_model_attack_range', 0x0811868c, 92, '716b1fe80bdae0550197682960c5946b673171169bda8ff5b15fb0c772fb9637'],
  ['get_model_struck_range', 0x081186e8, 92, '9cb4b1e96d8c3e818f9b58f09b5ca6e2a7648b032df5a5665ab4cc9e62d0c853'],
  ['check_npc_aggro2', 0x08090e58, 448, '712aeb324119ac276a2e43054bd627b17045476ced87ea732810abcd80b3a339'],
  ['get_consider', 0x080c5d74, 208, 'c2fc8b7ff59a7c5df43f2ae316188b96d8eab3dea10d9831f4d1a2e171a7ec8a'],
  ['get_consider_table_value', 0x08121668, 72, 'a38b6267fd65dee0ac34c6d6d9cb515f338c5ab7286063f4405f5cce38202a97'],
  ['idle_npc_hate_aggro', 0x08091018, 584, '6b68e2049e6cd26989a3dffd3c9f24b9bfdb7e55132d768a1efefc42e3e4de30'],
  ['idle_npc_visible_aggro', 0x08091260, 876, '0e5bb331679de6c9d9136784c391c34e7b730f9bbfc61f0ca2deb268bfd2a1aa'],
  ['chase_npc_aggro', 0x080915cc, 556, '2294f8116d0547b760686d4fa37b31119a9b41775ac85cd11fedd3add645ecfb'],
  ['find_max_hate_hv', 0x0809477c, 584, 'a7b4e45e33e4206cbdb4c5a280bbe0f90c8e62dfbed2e149f0a07b63c672085f'],
  ['npc_select_vs_battle_target', 0x080949c4, 128, '8b6ab57ab53719cfb18f4f3372222c0a2e043d6e8c069ed472ced4344727bfe5'],
  ['npc_memory_spawn_hostile_action', 0x08094b84, 712, 'e4bbbda1dd249da263df04caaa62760eaf55304c57729b44ca64a0ec0eda28ab'],
  ['find_hate', 0x080937c4, 84, 'a76d92b29aec10c335008bcd931161150d48a433a56ea254083e37fe84b1fc62'],
  ['make_hate', 0x08093854, 184, 'fe773e39b5df8276e815536a908bbcbc1817b3bb211e5babc6041ea242fd4ccc'],
  ['get_spawn_distance', 0x080a6084, 132, '26f6fecb3f7d56178c9bf0f58d33ccc20bf0b7bd2f3e66928c9fb333a03e8803'],
  ['get_spawn_distance2', 0x080a6108, 88, 'f93cc585753b5f1acc1625b3427a7ef2e8c6948cac6aef9c70bec579948715ec'],
  ['get_spawn_2D_distance', 0x080a6160, 104, '6e02a7b860c01884492eede5eafc8e07fd95d5e5ea64313f3a48ab4116ac4e01'],
  ['get_spawn_2D_distance2', 0x080a61c8, 64, '393967361eb31fdd676370604fafbe677eca92f94e276947861099fcf5d81634'],
  ['get_spawn_point_3D_distance', 0x080a6208, 108, 'bf42eb8ac4876c34cc0bd4b86414e3756025e49d50685403ad60600d52192b11'],
  ['get_spawn_point_2D_distance', 0x080a6274, 88, '3f39aa4258cee1edc6c5a4b370d7dae1b30bc86240d9893fc9e0fa985439ba1d'],
  ['get_spawn_direction', 0x080a62cc, 196, '01fde39e7f0b2ed0ec0e822440f88fdbd69dcd253ed9b0c1ce1d54622fb645f6'],
  ['get_spawn_direction_pos', 0x080a73a4, 184, 'a4af76a558ad3075abe9e77da60bc51d712cbacbed4a2b066fd4cd82340d635b'],
  ['get_path', 0x08126e08, 876, '4594baa6410d3622c020a0ff3bf67cc2e8b2caaffe5a187c053398340dea3b01'],
  ['get_path_on_tmap', 0x080fc08c, 1252, '75b9edebd6be5200e13c31cd4906038bae1b60585e0eeb17edd6e0924a9da848'],
  ['get_path_on_rail', 0x080a8e74, 852, 'bfaafc3ed04a19d0d63331b408a0b873cdbc00a2bd73f74f1fd181d73b1b77aa'],
  ['path_singlequeue_function', 0x08127174, 484, '828685e7cd7389e24478240269afdb89a85b79c241a869bfc91b3211231c89b3'],
  ['begin_walk_to_goal_new', 0x080a74f0, 388, 'b63b33e558ea2cccd57130460b998eba7c66b64e32121d3b6d60a01e965da807'],
  ['update_spawn_position_idle', 0x080a77b8, 940, '28b62547991fea55a45e1463a67b1ea6cf2fcaa2c1c7dbb93bf942e4dcdfd49d'],
  ['update_spawn_position_chase', 0x080bf948, 264, 'a4065cfa8688809d749ec6c26e8c00a7bf51092ba2e9017a7ac32870db17910b'],
  ['update_local_spawn_position', 0x080a6550, 872, '27424fc52805f4154c4a77a69b1a7129891c8a67f35b5841de39a87735a77850'],
  ['update_remote_spawn_position', 0x080a68b8, 1668, 'ad110221df721cd3f1fbc4647973f6471d96902e4b1e33c843ef09d575ad6da6'],
  ['calculateMove', 0x080abeb0, 2432, 'cda46d88df9e3ecd299a847c4b209bf680e81e3f7057ef624e12756f52951c44'],
  ['get_climb_speed', 0x080acd80, 204, '6ebf55bf74b7176a672042eb193a78aba65ad0ce66bac0460f6fee4bca562239'],
  ['get_zPos_on_path', 0x080a81b0, 1664, '5ea3f70787b59e0a7be019894b220fe918fa71dcfe68087ce08f3280378ef04e'],
  ['get_zPos_on_map', 0x080fa5fc, 492, '0cbfdb231fea189923f2d56f49a25e82d76da564e0181d304524510294c285f9'],
  ['get_zPos_on_map_position', 0x080fa7e8, 524, 'd0a569b026d0204121be1b2e81f39d8e5aa1ee63e9b9080383fb7afc35543d4f'],
  ['spawn_npc_goal', 0x08089a60, 964, '8bec10bffa1f9402a402d02a20565ce3426e113710de769e1ec2ad2af7bff9c3'],
  ['spawn_get_new_goal_point', 0x080a7674, 152, 'f59ec09473ffd9f9be8114c84d43e42de9090e967a6336426b5b680ce433bd3b'],
  ['get_next_patrol_node', 0x080afd50, 252, '0511d89c29660546ac6a176db5d71edb590b2ff67278f1463075fc6873bcd814'],
  ['get_prev_patrol_node', 0x080afc54, 252, 'b880a8772a52d413aa0bb2524ae6409748b4a30c75a7f9edcaa8d46fd4eb018c'],
  ['get_prev_patrol_wait', 0x080af8e0, 236, '16d72a767a6222e7fb080543a9a03a0b5da4542b417a9515bd9abf3dcf977399'],
  ['get_patrol_path_len', 0x080af9cc, 56, '4a40003674569f655a96eff106c6200fcf00b2541085ced8e1a69161d4090ad8'],
  ['spawn_generate_randomwalk_goal', 0x080a8830, 1000, '4496b5b2a8bf5f48cc075408f90dc4f46ddb5b83c54e11558bfeed429894feca'],
  ['stop_path_traversal', 0x080a7ca8, 392, '397b1ec5f3bb9e55335c91904cc2a1a9c9d401a5c240056db0c2010c5c19ae3c'],
  ['path_clean', 0x08126ddc, 44, 'cdb8d0dd8c0d40f9b3965334b5e3e2eb45e71784b776e5dea93a2b29787cb5b5'],
  ['is_spawn_in_water', 0x080fb400, 256, '8308e2786bc815844eaef35618ceb0dde310a4a01d6e78f12638aba4dd58855c'],
  ['is_point_in_water', 0x080fb500, 252, '70d69edbf516bf748b4ab35925346bebfd74b45337317ca690069b88d209878a'],
  ['is_forbid_position', 0x080fb698, 284, 'c521ec6bf46c8434e589f26425129d9232955efbe18c7513685ce480cf06d6f9'],
  ['is_forbid_map_position', 0x080fb7b4, 52, '1ac6d857c8e695179a19d40c0a078e9c79345a5398d768bfc330b89ca1e76bb0'],
  ['get_tinfo', 0x080fb7e8, 88, '9b86bea4f14cf67807f178e81bb9bd258250421d361a264cd9916a56829c6b54'],
  ['get_tinfo_position', 0x080fb840, 176, 'cda8f20c04bcae2d5b388ad43618469292d0df6743579e76edf807b1914b8781'],
  ['spawnfaction_vs_spawnfaction', 0x080c3bfc, 636, '2bf0907e4450eb77d166d1aa4e3afd21e81b68dfcbd17c39783697b4b5952271'],
  ['do_spawn_vs_spawn_hostile', 0x080c55d0, 136, 'dde9d1a3dde8127a469cd5d9ac7ccbca7d788f18ba5ec82b482d3dc80288307c'],
  ['check_is_invisibility_state', 0x08093134, 832, 'e6fd11785efd4dcdc4835761e0d624714aba7bd7758fb73ae98e5662bd69ad6e'],
  ['is_spawn_gm', 0x08088044, 60, '52bc4508b673eeee0c283d700fa5aca5e197d60430e6fc4f8f35482cd90e1cd8'],
  ['spawn_killed_spawn', 0x080bc22c, 1148, '9e6a2ba65d29c15024a66b212ef84d298979cdcd421929e6093c2294cc3e2784'],
  ['status_killed_spawn', 0x080ba8b0, 808, '01c475758a3c08f5a1b7edb189fd44ab0d27418f1c45416cf3bd22ea6f1d599d'],
  ['make_npc_corpse_announce', 0x0808c234, 1116, '29f1f5a2ee482d0a6577679d54674baaf8b66463d9672f5b3ed834f23bc2c46f'],
  ['tick_npc_corpse_decay', 0x08061ee4, 260, '6fa726d21f64741cb81c4113358b6e263ebe72835f8ee223d1351dcafb0071b2'],
  ['clean_battle_list', 0x080bbaa8, 244, '8df311948c75fd4171fd66d3aca5cec81628aa27dfab5387b6a5c541b9b2227f'],
  ['delete_battle', 0x08093660, 260, '58594f13d4a7d4009bf956acb2fbf915240e784fafb2ec7b2b81e1c899be5d86'],
  ['make_spawngroup_respawn', 0x0808dbb8, 164, '7e3b5ccd6b96fae8344ebb466c3ae52c88786a922414ae7a845a2f7d9f6b9337'],
  ['tick_spawngroup_repop_check', 0x08061db4, 304, 'e9a5776c1cc66929b31a928089d5a38d6e10520d79bcea35e337d06fe8f5c3b9'],
  ['tick_update', 0x08062868, 1352, 'ba298e285166ce3a0975123ad7af21952e37b440cceb7fcc0d04190e4773e02c'],
]);

const floatConstants = Object.freeze([
  ['attack_null_fallback', 0x0814ce7c, 15],
  ['attack_height_divisor', 0x0814ce80, 100],
  ['struck_range_minimum', 0x0814ce84, 3],
  ['attackable_distance_minimum', 0x0814ce88, 5.5242719650268555],
  ['consider_hp_factor', 0x0814d01c, 250],
  ['consider_level_divisor', 0x0814d020, 3],
  ['consider_zero_threshold', 0x0814d028, 0],
  ['met_scale', 0x0814d030, 1.5],
  ['met_base', 0x0814d034, 100],
  ['hate_met_scale', 0x0814d404, 1.5],
  ['hate_met_base', 0x0814d408, 100],
  ['hate_elite_base', 0x0814d40c, 100],
  ['hate_pet_mirror_scale', 0x0814d410, 0.6000000238418579],
  ['local_speed_divisor', 0x0814edf0, 100],
  ['position_precision_divisor', 0x0814edf4, 20],
  ['angle_scale', 0x0814edf8, 128],
  ['patrol_arrival_distance', 0x0814ee7c, 30.517578125],
  ['path_step_distance', 0x0814ee84, 5.5242719650268555],
  ['patrol_wait_distance', 0x0814fc80, 30.517578125],
  ['path_speed_base', 0x08151000, 100],
  ['path_speed_ceiling', 0x08151004, 500],
  ['path_near_goal_3d', 0x08151050, 15],
  ['path_near_goal_2d', 0x08151054, 5.5242719650268555],
  ['height_scale_a', 0x08159af8, 10000],
  ['height_divisor_a', 0x08159afc, 20],
  ['height_scale_b', 0x08159b00, 10000],
  ['height_divisor_b', 0x08159b04, 20],
  ['grid_cell_center', 0x08159d30, 3.90625],
  ['grid_round_bias', 0x08159d34, 0.5],
  ['move_base', 0x0814f660, 100],
  ['move_friction', 0x0814f664, 0.4000000059604645],
  ['move_turn_radius', 0x0814f670, 2500],
  ['move_backward_factor', 0x0814f674, 500],
  ['move_accel_factor', 0x0814f678, 50],
  ['move_quarter_pi', 0x0814f67c, 1.570796012878418],
  ['move_neg_quarter_pi', 0x0814f680, -1.570796012878418],
  ['move_forward_factor', 0x0814f684, 200],
  ['move_turn_tenth', 0x0814f694, 10],
  ['move_half', 0x0814f698, 0.5],
  ['climb_plane_distance_min', 0x0814f6c8, 0.0010000000474974513],
  ['climb_cosine_min', 0x0814f6cc, 0.3162280023097992],
  ['cached_node_distance_squared', 0x08162fa4, 225],
]);

const doubleConstants = Object.freeze([
  ['local_angle_pi', 0x0814ede0, 3.14159265],
  ['local_angle_scale', 0x0814ede8, 128],
  ['remote_angle_pi', 0x0814ee08, 3.14159265],
  ['remote_angle_scale', 0x0814ee10, 128],
  ['path_height_bias', 0x0814eec8, 4.5],
  ['path_average_divisor', 0x0814eed0, 2],
  ['path_terminal_distance', 0x0814eed8, 18],
  ['randomwalk_height_bias', 0x0814eee0, 4.5],
  ['move_quarter_pi', 0x0814f688, 1.5707963267948966],
]);

const instructionAnchors = Object.freeze([
  {
    id: 'idle.visible.distance_le_range_squared',
    va: 0x0809145b,
    bytesHex: 'd945e0d945dcd9c9dae9dfe080e445',
    semantics: 'load range^2 and distance^2, FUCOMPP + (AH&0x45)==1 skip => distance^2 <= range^2',
  },
  {
    id: 'aggro.chase.distance_le_range_squared',
    va: 0x08091770,
    bytesHex: 'd945e4dae9dfe080e44580fc01744e',
    semantics: 'same masked unordered-aware gate with <= boundary',
  },
  {
    id: 'hate.selection.chase_gate',
    va: 0x080948ee,
    bytesHex: 'd945e4d9eed9c9dae9dfe080e44580f4407503eb1690d945',
    semantics: 'raw chase active check, distance vs scaled chase FUCOMPP <= gate',
  },
  {
    id: 'hate.selection.aggro_or_node_hate_gate',
    va: 0x08094919,
    bytesHex: 'd945e0d9eed9c9dae9dfe080e44580f4407504eb2289f6d945e8d945',
    semantics: 'scaled aggro gate followed by hate-node +0x08 nonzero fallback',
  },
  {
    id: 'hate.selection.distance_baseline_bug',
    va: 0x08094981,
    bytesHex: 'db45ecd945e8d9c9dae9dfe0',
    semantics: 'compare distance against rounded first distance; replacement does not refresh baseline',
  },
  {
    id: 'walk.speed_conversion',
    va: 0x080a7620,
    bytesHex: 'db45e0d90578ee1408dec9d90578ee',
    semantics: 'speed = constant_100 * clamped_speed / constant_100',
  },
  {
    id: 'climb.cosine_clamp',
    va: 0x080ace1a,
    bytesHex: 'd945f8d905ccf61408d9c9dae9dfe080',
    semantics: 'clamp slope cosine at 0.316228 before squaring',
  },
]);

const assertions = [];
const findings = [];
const residuals = [];
const implementationRequirements = [];

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function lineCount(text) {
  return text.split('\n').length - 1;
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function assert(id, condition, detail) {
  const passed = Boolean(condition);
  assertions.push({ id, passed, detail });
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function assertEqual(id, actual, expected) {
  assert(id, actual === expected, `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`);
}

function assertDeepEqual(id, actual, expected) {
  assertEqual(id, stableJson(actual), stableJson(expected));
}

function assertClose(id, actual, expected, epsilon = 1e-9) {
  assert(id, Math.abs(actual - expected) <= epsilon, `${actual} ~= ${expected} (eps ${epsilon})`);
}

function loadCanonicalInput(spec) {
  assert(`input.exists.${spec.id}`, fs.existsSync(spec.filePath), spec.logicalPath);
  const bytes = fs.readFileSync(spec.filePath);
  assertEqual(`input.bytes.${spec.id}`, bytes.length, spec.bytes);
  assertEqual(`input.sha256.${spec.id}`, sha256(bytes), spec.sha256);
  return {
    bytes,
    meta: {
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: bytes.length,
      sha256: spec.sha256,
    },
  };
}

function readWebBaseline(relativePath) {
  const absolute = path.join(projectRoot, ...relativePath.split('/'));
  assert(`web.exists.${relativePath}`, fs.existsSync(absolute), relativePath);
  const bytes = fs.readFileSync(absolute);
  return {
    meta: {
      logicalPath: relativePath,
      bytes: bytes.length,
      sha256: sha256(bytes),
    },
    text: bytes.toString('utf8'),
  };
}

function findElfSegmentOffset(buffer, virtualAddress) {
  assert('elf.magic', buffer.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46])), 'ELF magic');
  assertEqual('elf.class32', buffer[4], 1);
  assertEqual('elf.littleEndian', buffer[5], 1);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const entrySize = buffer.readUInt16LE(42);
  const entryCount = buffer.readUInt16LE(44);
  for (let index = 0; index < entryCount; index += 1) {
    const base = programHeaderOffset + index * entrySize;
    const type = buffer.readUInt32LE(base);
    const fileOffset = buffer.readUInt32LE(base + 4);
    const virtualStart = buffer.readUInt32LE(base + 8);
    const fileSize = buffer.readUInt32LE(base + 16);
    if (type === 1 && virtualAddress >= virtualStart && virtualAddress < virtualStart + fileSize) {
      return fileOffset + virtualAddress - virtualStart;
    }
  }
  throw new Error(`No ELF segment maps ${hex(virtualAddress)}`);
}

function verifyBinaryEvidence(elfBytes) {
  const functions = functionSpecs.map(([name, entry, size, expectedDigest]) => {
    const fileOffset = findElfSegmentOffset(elfBytes, entry);
    const bytes = elfBytes.subarray(fileOffset, fileOffset + size);
    const digest = sha256(bytes);
    assertEqual(`elf.function.${name}.bytes`, bytes.length, size);
    assertEqual(`elf.function.${name}.sha256`, digest, expectedDigest);
    return {
      name,
      entry: hex(entry),
      endExclusive: hex(entry + size),
      bytes: size,
      fileOffset: hex(fileOffset),
      sha256: digest,
    };
  });
  const constants = [
    ...floatConstants.map(([id, va, expected]) => ({
      id,
      address: hex(va),
      kind: 'ieee754-f32-le',
      value: expected,
      rawHex: elfBytes.subarray(findElfSegmentOffset(elfBytes, va), findElfSegmentOffset(elfBytes, va) + 4).toString('hex'),
    })),
    ...doubleConstants.map(([id, va, expected]) => ({
      id,
      address: hex(va),
      kind: 'ieee754-f64-le',
      value: expected,
      rawHex: elfBytes.subarray(findElfSegmentOffset(elfBytes, va), findElfSegmentOffset(elfBytes, va) + 8).toString('hex'),
    })),
  ];
  for (const entry of constants) {
    const va = Number.parseInt(entry.address, 16);
    const offset = findElfSegmentOffset(elfBytes, va);
    const actual = entry.kind === 'ieee754-f32-le'
      ? elfBytes.readFloatLE(offset)
      : elfBytes.readDoubleLE(offset);
    const tolerance = entry.kind === 'ieee754-f32-le' ? 1e-6 : 1e-12;
    assertClose(`elf.constant.${entry.id}`, actual, entry.value, tolerance);
  }
  const anchors = instructionAnchors.map((anchor) => {
    const offset = findElfSegmentOffset(elfBytes, anchor.va);
    const expected = Buffer.from(anchor.bytesHex, 'hex');
    const actual = elfBytes.subarray(offset, offset + expected.length);
    assert(`elf.anchor.${anchor.id}`, actual.equals(expected), `${hex(anchor.va)} + ${anchor.bytesHex}`);
    return {
      ...anchor,
      address: hex(anchor.va),
      bytes: expected.length,
    };
  });
  return { functions, constants, anchors };
}

function parseHpRunSpeed(text) {
  const rows = text.trim().split(/\r?\n/).slice(1).map((line) => line.trim().split(/\s+/).map(Number));
  assertEqual('hp_table.rows', rows.length, 100);
  assertDeepEqual('hp_table.firstRow', rows[0], [1, 50, 30]);
  assertDeepEqual('hp_table.lastRow', rows[99], [100, 100, 100]);
  return {
    rows: rows.length,
    pc: rows.map((row) => row[1]),
    npc: rows.map((row) => row[2]),
    bands: {
      pc: [
        { hpPercent: '1..10', speed: 50 },
        { hpPercent: '11..20', speed: 70 },
        { hpPercent: '21..30', speed: 84 },
        { hpPercent: '31..100', speed: 100 },
      ],
      npc: [
        { hpPercent: '1..10', speed: 30 },
        { hpPercent: '11..20', speed: 50 },
        { hpPercent: '21..30', speed: 70 },
        { hpPercent: '31..40', speed: 83 },
        { hpPercent: '41..100', speed: 100 },
      ],
    },
  };
}

function histogram(values) {
  const output = {};
  for (const value of values) output[String(value)] = (output[String(value)] ?? 0) + 1;
  return Object.fromEntries(
    Object.entries(output)
      .map(([key, count]) => [Number(key), count])
      .sort((left, right) => left[0] - right[0])
      .map(([key, count]) => [String(key), count]),
  );
}

function summarizeNumbers(values) {
  const finite = values.filter(Number.isFinite).sort((left, right) => left - right);
  return {
    count: finite.length,
    min: finite[0],
    max: finite[finite.length - 1],
    histogram: histogram(finite),
  };
}

function buildDataCensus(content, objects, patrol, waterAssets) {
  const definitions = content.mobDefinitions;
  const ids = new Set(definitions.map((entry) => entry.id));
  const levels = definitions.map((entry) => entry.level?.min).filter(Number.isFinite);
  const typeHistogram = {};
  const positionHistogram = {};
  const subclassHistogram = {};
  for (const entry of definitions) {
    typeHistogram[entry.type] = (typeHistogram[entry.type] ?? 0) + 1;
    positionHistogram[entry.positionType] = (positionHistogram[entry.positionType] ?? 0) + 1;
    subclassHistogram[String(entry.subclass)] = (subclassHistogram[String(entry.subclass)] ?? 0) + 1;
  }
  const patrolPaths = patrol.paths;
  const nodes = patrolPaths.flatMap((entry) => entry.nodes);
  const pathByKey = new Map(patrolPaths.map((entry) => [`${entry.zoneId}:${entry.patrolPathId}`, entry]));
  const patrolGroups = content.spawnGroups.filter((group) => Number(group.patrolPathId) > 0);
  const matchedGroups = patrolGroups.filter((group) => pathByKey.has(`${group.zoneId}:${group.patrolPathId}`));
  const referencedPathKeys = new Set(matchedGroups.map((group) => `${group.zoneId}:${group.patrolPathId}`));
  const declaredReferenced = patrolPaths.filter((entry) => entry.spawnGroupReferenceCount > 0);
  const groupTypes = {};
  for (const group of content.spawnGroups) groupTypes[group.type] = (groupTypes[group.type] ?? 0) + 1;
  const nodeCounts = patrolPaths.map((entry) => entry.nodes.length);
  const positions = {
    definitions: definitions.length,
    uniqueIds: ids.size,
    curatedMobs: content.mobs.length,
    levels: {
      min: Math.min(...levels),
      max: Math.max(...levels),
      below20: levels.filter((level) => level < 20).length,
      atLeast20: levels.filter((level) => level >= 20).length,
    },
    types: typeHistogram,
    positionTypes: positionHistogram,
    subclasses: subclassHistogram,
    aggroRange: summarizeNumbers(definitions.map((entry) => Number(entry.aggroRange))),
    chaseRange: summarizeNumbers(definitions.map((entry) => Number(entry.chaseRange))),
    runSpeed: summarizeNumbers(definitions.map((entry) => Number(entry.runSpeed))),
    helpRange: summarizeNumbers(definitions.map((entry) => Number(entry.helpRange))),
    wimpyRate: summarizeNumbers(definitions.map((entry) => Number(entry.wimpyRate))),
    noPatrolPathLength: patrolPaths.filter((entry) => entry.nodes.length === 0).length,
    missingCoreFields: {
      aggroRange: definitions.filter((entry) => entry.aggroRange === null || entry.aggroRange === undefined || entry.aggroRange === '').length,
      chaseRange: definitions.filter((entry) => entry.chaseRange === null || entry.chaseRange === undefined || entry.chaseRange === '').length,
      runSpeed: definitions.filter((entry) => entry.runSpeed === null || entry.runSpeed === undefined || entry.runSpeed === '').length,
      positionType: definitions.filter((entry) => entry.positionType === null || entry.positionType === undefined || entry.positionType === '').length,
    },
    sentinelRunSpeeds: {
      minus10000: definitions.filter((entry) => Number(entry.runSpeed) === -10000).length,
      minus1000: definitions.filter((entry) => Number(entry.runSpeed) === -1000).length,
      fixedOrStatue: definitions.filter((entry) => entry.positionType === 'fixed' || entry.positionType === 'statue').length,
    },
  };
  const groups = {
    total: content.spawnGroups.length,
    types: groupTypes,
    patrolReferenced: patrolGroups.length,
    patrolJoinMatched: matchedGroups.length,
    patrolJoinUnmatched: patrolGroups.length - matchedGroups.length,
  };
  const patrolCensus = {
    archiveCounts: patrol.counts,
    paths: patrolPaths.length,
    zones: patrol.zones.length,
    nodes: nodes.length,
    minNodesPerPath: Math.min(...nodeCounts),
    maxNodesPerPath: Math.max(...nodeCounts),
    waitTime: summarizeNumbers(nodes.map((node) => Number(node.waitTime))),
    nodeStrideBytes: 20,
    nodeFields: Object.keys(nodes[0] ?? {}),
    declaredReferencedPaths: declaredReferenced.length,
    matchedReferencedPaths: referencedPathKeys.size,
    referenceMismatch: declaredReferenced.length - referencedPathKeys.size,
    waterReferencedPathsByE94: 8,
    waterReferencedNodesByE94: 43,
    webWaterNodesByE94: 22,
    webWaterPathsByE94: 4,
  };
  const objectCensus = {
    objects: objects.objects.length,
    objectSpawns: objects.objectSpawns.length,
    spawnGroups: objects.spawnGroups.length,
    missingObjectSpawns: objects.missingObjectSpawns.length,
    missingSpawnGroups: objects.missingSpawnGroups.length,
  };
  const waterCensus = {
    packages: waterAssets.summary.packages,
    nifs: waterAssets.summary.nifs,
    scenes: waterAssets.summary.scenes,
    textures: waterAssets.summary.runtimeTextures,
    placementFamilies: waterAssets.summary.placementFamilies,
    placementModernZones: waterAssets.summary.placementModernZones,
    unresolvedBlockCount: waterAssets.summary.unresolvedBlockCount,
  };
  return { positions, groups, patrol: patrolCensus, objects: objectCensus, waterAssets: waterCensus };
}

// Pure models of the canonical control flow. These are fixtures, not a runtime port.

function roundHalfAwayFromZero(value) {
  if (value === 0) return 0;
  return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
}

function scaledMobRange(rawRange, met) {
  return Math.fround(Math.fround(100 + 1.5 * met) * rawRange / 100);
}

function considerFromThresholds(thresholds, selfLevel, targetLevel) {
  const clamped = Math.max(1, Math.min(200, Math.trunc(selfLevel)));
  const [first, second, third, fourth] = thresholds[clamped - 1];
  if (first >= targetLevel) return -3;
  if (targetLevel <= second) return -2;
  if (targetLevel <= third) return 0;
  if (targetLevel <= fourth) return 2;
  return 3;
}

function checkNpcAggro2Model({
  selfLevel,
  targetLevel,
  selfHp,
  selfMaxHp,
  targetHp,
  targetMaxHp,
  targetFlags = 0,
  faction = -4000,
  consider = 0,
}) {
  if (faction >= -2999) return 0;
  if (consider >= 3 && (targetFlags & 1) === 0) return 0;
  if (selfLevel >= targetLevel) return faction;
  const targetRatio = targetMaxHp > 0 && targetHp / targetMaxHp >= 0
    ? Math.fround(250 * (targetHp / targetMaxHp))
    : 0;
  const selfRatio = selfMaxHp > 0 && selfHp / selfMaxHp >= 0
    ? Math.fround(250 * (selfHp / selfMaxHp))
    : 0;
  const denominator = Math.trunc(selfLevel / 10) + 2;
  const raw = ((250 * ((selfLevel - targetLevel) / denominator) / 3 - 250)
    + targetRatio - selfRatio) * 10;
  const counter = roundHalfAwayFromZero(raw);
  return counter <= faction ? 0 : counter;
}

function modelAttackableDistance({
  selfHeight,
  targetHeight,
  activeWeaponRange,
  modelAttackRange,
  modelStruckRange,
}) {
  const attack = Math.fround(Math.fround(activeWeaponRange + modelAttackRange) * selfHeight / 100);
  let struck = Math.fround(targetHeight * modelStruckRange / 100);
  if (struck < 3) struck = 3;
  let total = Math.fround(attack + struck);
  if (total < 5.5242719650268555) total = 5.5242719650268555;
  return total;
}

function modelActiveWeaponRange({ mode, primary, offhand, third }) {
  if (mode === 0) return Math.max(primary, offhand);
  if (mode === 1) return offhand;
  if (mode === 2) return third;
  return 0;
}

function modelVisibleAggroCandidate({
  selfId,
  selfRange,
  target,
  persistentPass = false,
}) {
  const normalizedType = target.type & 0xfffe;
  if (![2, 4, 0x18].includes(normalizedType)) return false;
  if ((target.flags & 0x200) !== 0 || (target.flags & 0x2000) !== 0 || target.flags < 0) return false;
  if (target.gm === 7 || target.gm === 8) return false;
  if (target.id === selfId) return false;
  if (persistentPass && normalizedType === 2 && !((target.npcVisibilityBits & 1) === 1)) return false;
  return target.distanceSquared <= selfRange * selfRange;
}

function modelFindMaxHate({
  candidates,
  b50,
  rawAggro,
  rawChase,
  met,
}) {
  const scaledAggro = scaledMobRange(rawAggro, met);
  const scaledChase = scaledMobRange(rawChase, met);
  let selected = null;
  let selectedIndex = -1;
  let distanceBaseline = null;
  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    if (!candidate.hostile) continue;
    if (rawChase > 0 && candidate.distance > scaledChase) continue;
    if (rawAggro > 0 && candidate.distance > scaledAggro && candidate.nodeHateIncrement === 0) continue;
    if (selected === null) {
      selected = candidate;
      selectedIndex = index;
      distanceBaseline = Math.round(candidate.distance);
    }
    if (b50 < 1) {
      if (candidate.distance < distanceBaseline) {
        selected = candidate;
        selectedIndex = index;
      }
    } else if (candidate.nodeFinalHate > selected.nodeFinalHate) {
      selected = candidate;
      selectedIndex = index;
    }
  }
  return {
    selectedIndex,
    selectedId: selected?.id ?? null,
    distanceBaseline,
    scaledAggro,
    scaledChase,
    baselineNotUpdated: b50 < 1 && selectedIndex >= 0,
  };
}

function pathThrottleDecision({ lastRequestPulse, pulse, pathCount, pathIndex, target, cachedTarget, currentPosition, queueLength }) {
  let elapsed = pulse - lastRequestPulse;
  if (elapsed < 0) elapsed += 60000;
  if (elapsed < 20) return { result: 0, throttled: true, requestPulse: lastRequestPulse };
  const sameTarget = pathCount !== 0
    && cachedTarget[0] === target[0]
    && cachedTarget[1] === target[1]
    && cachedTarget[2] === target[2];
  if (sameTarget) {
    if (pathCount === 1) return { result: 1, throttled: false, cached: 'single-node', requestPulse: pulse };
    const dx = currentPosition[0] - target[0];
    const dy = currentPosition[1] - target[1];
    if (pathIndex < pathCount && dx * dx + dy * dy <= 225) {
      return { result: 1, throttled: false, cached: 'near-current-node', requestPulse: pulse };
    }
  }
  if (queueLength < 5000) {
    return { result: 0, throttled: false, queued: true, state: 1, requestPulse: pulse };
  }
  return { result: 1, throttled: false, queued: false, state: 2, immediateRail: true, requestPulse: pulse };
}

function toSigned16(value) {
  const masked = value & 0xffff;
  return masked >= 0x8000 ? masked - 0x10000 : masked;
}

function patrolStepModel(state, pathLength) {
  let index = state.b4a;
  if (state.direction === 0) {
    index = toSigned16(index + 1);
    if ((index >>> 0) < pathLength) return { b4a: index, direction: 0, loaded: index };
    state.direction = 1;
  }
  index = toSigned16(index - 1);
  if ((index >>> 0) < pathLength) return { b4a: index, direction: 1, loaded: index };
  state.direction = 0;
  index = toSigned16(index + 1);
  return { b4a: index, direction: 0, loaded: index };
}

function prevPatrolWaitModel({ index, pathLength, distanceToPrevious, previousNodeWait }) {
  if (pathLength === 0) return { source: 'random-0..15', value: null };
  const previous = index - 1 < 0 ? pathLength - 1 : index - 1;
  if (distanceToPrevious < 30.517578125) {
    return { source: 'previous-node', value: previousNodeWait, previousIndex: previous };
  }
  return { source: 'default-5', value: 5, previousIndex: previous };
}

function tinfoPredicates({ hasTinfo, inBounds, byte0 = 0, byte2 = 0 }) {
  if (!hasTinfo) {
    return { water: false, forbid: false, forbidMap: false };
  }
  if (!inBounds) {
    return { water: true, forbid: true, forbidMap: false };
  }
  return {
    water: (byte0 & 7) === 5,
    forbid: (byte0 & 0x80) !== 0 || byte2 >= 2,
    forbidMap: (byte0 & 0x80) !== 0,
  };
}

function zPosOnPathModel({
  validType = true,
  hasHeightmap,
  spawnInWater = false,
  spawnZ,
  goalZ = 0,
  mapZ = 0,
  pathCount,
  pathIndex,
  nodeZ = [],
  otherSpawn = null,
}) {
  if (!validType) return spawnZ;
  const entryZ = hasHeightmap ? mapZ : null;
  const waterOrNoHeight = !hasHeightmap || spawnInWater;
  if (pathCount === 0 || pathCount === 1) {
    const terminus = pathCount === 0 ? goalZ : nodeZ[0];
    if (!otherSpawn) return waterOrNoHeight ? (spawnZ + terminus) / 2 : entryZ;
    if (waterOrNoHeight) return (4.5 + otherSpawn.z + spawnZ) / 2;
    if (otherSpawn.typeMask === 2) return Math.max(entryZ, (4.5 + otherSpawn.z + spawnZ) / 2);
    return entryZ;
  }
  if (pathIndex === 0) {
    if (waterOrNoHeight) return Math.max(spawnZ, nodeZ[pathCount - 1] + 4.5);
    return entryZ;
  }
  if (pathIndex < pathCount - 1) {
    if (waterOrNoHeight) return Math.max(nodeZ[pathIndex], nodeZ[pathIndex - 1]) + 4.5;
    return entryZ;
  }
  const terminalZ = nodeZ[pathCount - 1];
  if (otherSpawn && Math.abs(spawnZ - otherSpawn.z) <= 18) {
    if (waterOrNoHeight) return (4.5 + otherSpawn.z + terminalZ) / 2;
    if (otherSpawn.typeMask === 2) return Math.max(entryZ, (4.5 + otherSpawn.z + terminalZ) / 2);
    return entryZ;
  }
  return hasHeightmap ? terminalZ : terminalZ + 4.5;
}

function basicForwardMove({ b50, moveFlags, elapsedCentiseconds, yaw = 0 }) {
  const normalized = Math.max(0, Math.min(255, Math.trunc(b50))) / 100;
  const cap = (moveFlags >>> 24) / 100;
  let speed = Math.min(normalized, cap);
  if ((moveFlags & 0x10000) !== 0) speed *= 0.4;
  const seconds = elapsedCentiseconds / 100;
  return {
    normalizedSpeed: speed,
    rawX: Math.sin(yaw) * 200 * speed * seconds,
    rawY: Math.cos(yaw) * 200 * speed * seconds,
    worldDeltaX: Math.sin(yaw) * 200 * speed * seconds / 20,
    worldDeltaY: Math.cos(yaw) * 200 * speed * seconds / 20,
    worldUnitsPerSecond: 200 * speed / 20,
  };
}

function climbSpeedModel(speed, dz, dx, dy) {
  if (dz <= 0) return speed;
  const plane = Math.hypot(dx, dy);
  if (plane < 0.0010000000474974513) return speed;
  let cosine = Math.cos(Math.atan(dz / plane));
  if (cosine < 0.3162280023097992) cosine = 0.3162280023097992;
  return speed * cosine * cosine;
}

function corpseDecayDecision({ now, createdTime, branch2, branch5 }) {
  if (branch2 === 0) return now - createdTime >= 10 ? 'decay' : 'retain';
  if (branch5 !== 0) return 'createdTime+6';
  return now - createdTime >= 180 ? 'decay' : 'retain';
}

function repopEligible({ aliveCount, eventActive, respawnSeconds, now, lastDeath, guard3c }) {
  return aliveCount === 0
    && eventActive
    && respawnSeconds <= now - lastDeath
    && guard3c === 0;
}

function runModelFixtures() {
  const fixtures = {};

  fixtures.scaledRanges = {
    met100Raw50: scaledMobRange(50, 100),
    met20Raw50: scaledMobRange(50, 20),
    zeroRaw: scaledMobRange(0, 200),
  };
  assertEqual('fixture.range.met100Raw50', fixtures.scaledRanges.met100Raw50, 125);
  assertEqual('fixture.range.met20Raw50', fixtures.scaledRanges.met20Raw50, 65);
  assertEqual('fixture.range.zeroRaw', fixtures.scaledRanges.zeroRaw, 0);

  const thresholds = Array.from({ length: 200 }, (_, index) => [index + 1, index + 10, index + 20, index + 40]);
  fixtures.consider = {
    low: considerFromThresholds(thresholds, 5, 5),
    second: considerFromThresholds(thresholds, 5, 6),
    third: considerFromThresholds(thresholds, 5, 15),
    fourth: considerFromThresholds(thresholds, 5, 25),
    high: considerFromThresholds(thresholds, 5, 45),
  };
  assertDeepEqual('fixture.consider.bands', fixtures.consider, {
    low: -3, second: -2, third: 0, fourth: 2, high: 3,
  });

  fixtures.aggro2 = {
    friendlyFaction: checkNpcAggro2Model({ faction: -2999, selfLevel: 10, targetLevel: 10 }),
    hostileFaction: checkNpcAggro2Model({ faction: -3000, selfLevel: 10, targetLevel: 10 }),
    consider3NoAlpha: checkNpcAggro2Model({ faction: -4000, selfLevel: 10, targetLevel: 10, consider: 3 }),
    consider3WithAlpha: checkNpcAggro2Model({ faction: -4000, selfLevel: 10, targetLevel: 10, consider: 3, targetFlags: 1 }),
    lowerLevelZero: checkNpcAggro2Model({
      faction: -4000, selfLevel: 10, targetLevel: 20, selfHp: 50, selfMaxHp: 100, targetHp: 100, targetMaxHp: 100,
    }),
    lowerLevelValue: checkNpcAggro2Model({
      faction: -7000, selfLevel: 10, targetLevel: 20, selfHp: 50, selfMaxHp: 100, targetHp: 100, targetMaxHp: 100,
    }),
  };
  assertEqual('fixture.aggro2.friendlyFaction', fixtures.aggro2.friendlyFaction, 0);
  assertEqual('fixture.aggro2.hostileFaction', fixtures.aggro2.hostileFaction, -3000);
  assertEqual('fixture.aggro2.consider3NoAlpha', fixtures.aggro2.consider3NoAlpha, 0);
  assertEqual('fixture.aggro2.consider3WithAlpha', fixtures.aggro2.consider3WithAlpha, -4000);
  assertEqual('fixture.aggro2.lowerLevelZero', fixtures.aggro2.lowerLevelZero, 0);
  assertEqual('fixture.aggro2.lowerLevelValue', fixtures.aggro2.lowerLevelValue, -4028);

  fixtures.attackableDistance = {
    nominal: modelAttackableDistance({
      selfHeight: 100, targetHeight: 100, activeWeaponRange: 10, modelAttackRange: 20, modelStruckRange: 20,
    }),
    struckFloor: modelAttackableDistance({
      selfHeight: 100, targetHeight: 100, activeWeaponRange: 10, modelAttackRange: 20, modelStruckRange: 1,
    }),
    totalFloor: modelAttackableDistance({
      selfHeight: 1, targetHeight: 1, activeWeaponRange: 0, modelAttackRange: 7, modelStruckRange: 1,
    }),
    nullFallback: 15,
    modelMissing: 7,
  };
  assertEqual('fixture.attack.nominal', fixtures.attackableDistance.nominal, 50);
  assertEqual('fixture.attack.struckFloor', fixtures.attackableDistance.struckFloor, 33);
  assertEqual('fixture.attack.totalFloor', fixtures.attackableDistance.totalFloor, 5.5242719650268555);
  assertDeepEqual('fixture.weapon.modes', {
    primaryVsOffhand: modelActiveWeaponRange({ mode: 0, primary: 12, offhand: 18, third: 30 }),
    shieldOffhand: modelActiveWeaponRange({ mode: 1, primary: 12, offhand: 18, third: 30 }),
    third: modelActiveWeaponRange({ mode: 2, primary: 12, offhand: 18, third: 30 }),
  }, { primaryVsOffhand: 18, shieldOffhand: 18, third: 30 });

  const baseCandidate = { id: 2, type: 2, flags: 0, gm: 0, distanceSquared: 2500, npcVisibilityBits: 1 };
  fixtures.visibleAggro = {
    equalityAccepted: modelVisibleAggroCandidate({ selfId: 1, selfRange: 50, target: baseCandidate }),
    outsideRejected: modelVisibleAggroCandidate({
      selfId: 1, selfRange: 50, target: { ...baseCandidate, distanceSquared: 2500.1001 },
    }),
    maskedFlagRejected: modelVisibleAggroCandidate({
      selfId: 1, selfRange: 50, target: { ...baseCandidate, flags: 0x200 },
    }),
    gm7Rejected: modelVisibleAggroCandidate({
      selfId: 1, selfRange: 50, target: { ...baseCandidate, gm: 7 },
    }),
    persistentInvisibleRejected: modelVisibleAggroCandidate({
      selfId: 1, selfRange: 50, target: { ...baseCandidate, npcVisibilityBits: 0 }, persistentPass: true,
    }),
    persistentVisibleAccepted: modelVisibleAggroCandidate({
      selfId: 1, selfRange: 50, target: baseCandidate, persistentPass: true,
    }),
  };
  assertEqual('fixture.visible.equalityAccepted', fixtures.visibleAggro.equalityAccepted, true);
  assertEqual('fixture.visible.outsideRejected', fixtures.visibleAggro.outsideRejected, false);
  for (const key of ['maskedFlagRejected', 'gm7Rejected', 'persistentInvisibleRejected']) {
    assertEqual(`fixture.visible.${key}`, fixtures.visibleAggro[key], false);
  }
  assertEqual('fixture.visible.persistentVisibleAccepted', fixtures.visibleAggro.persistentVisibleAccepted, true);

  fixtures.findMaxHate = {
    nearestBaselineBug: modelFindMaxHate({
      b50: 0, rawAggro: 100, rawChase: 100, met: 0,
      candidates: [
        { id: 1, hostile: true, distance: 100, nodeHateIncrement: 0, nodeFinalHate: 10 },
        { id: 2, hostile: true, distance: 80, nodeHateIncrement: 0, nodeFinalHate: 10 },
        { id: 3, hostile: true, distance: 90, nodeHateIncrement: 0, nodeFinalHate: 10 },
      ],
    }),
    hateMode: modelFindMaxHate({
      b50: 100, rawAggro: 100, rawChase: 100, met: 0,
      candidates: [
        { id: 1, hostile: true, distance: 55, nodeHateIncrement: 0, nodeFinalHate: 10 },
        { id: 2, hostile: true, distance: 90, nodeHateIncrement: 0, nodeFinalHate: 20 },
        { id: 3, hostile: true, distance: 95, nodeHateIncrement: 1, nodeFinalHate: 20 },
      ],
    }),
    chaseReject: modelFindMaxHate({
      b50: 100, rawAggro: 100, rawChase: 100, met: 0,
      candidates: [
        { id: 1, hostile: true, distance: 101, nodeHateIncrement: 5, nodeFinalHate: 99 },
        { id: 2, hostile: true, distance: 100, nodeHateIncrement: 0, nodeFinalHate: 10 },
      ],
    }),
  };
  assertEqual('fixture.hate.bugSelected', fixtures.findMaxHate.nearestBaselineBug.selectedIndex, 2);
  assertEqual('fixture.hate.bugBaseline', fixtures.findMaxHate.nearestBaselineBug.distanceBaseline, 100);
  assertEqual('fixture.hate.bugSticky', fixtures.findMaxHate.nearestBaselineBug.baselineNotUpdated, true);
  assertEqual('fixture.hate.modeSelected', fixtures.findMaxHate.hateMode.selectedIndex, 1);
  assertEqual('fixture.hate.chaseReject', fixtures.findMaxHate.chaseReject.selectedIndex, 1);

  fixtures.pathThrottle = {
    throttled: pathThrottleDecision({
      lastRequestPulse: 10, pulse: 29, pathCount: 0, pathIndex: 0,
      target: [10, 20, 30], cachedTarget: [0, 0, 0], currentPosition: [0, 0, 0], queueLength: 0,
    }),
    wrapAllowed: pathThrottleDecision({
      lastRequestPulse: 59990, pulse: 30, pathCount: 0, pathIndex: 0,
      target: [10, 20, 30], cachedTarget: [0, 0, 0], currentPosition: [0, 0, 0], queueLength: 0,
    }),
    queued: pathThrottleDecision({
      lastRequestPulse: 0, pulse: 20, pathCount: 0, pathIndex: 0,
      target: [10, 20, 30], cachedTarget: [0, 0, 0], currentPosition: [0, 0, 0], queueLength: 4999,
    }),
    queueFullImmediate: pathThrottleDecision({
      lastRequestPulse: 0, pulse: 20, pathCount: 0, pathIndex: 0,
      target: [10, 20, 30], cachedTarget: [0, 0, 0], currentPosition: [0, 0, 0], queueLength: 5000,
    }),
    cachedSingle: pathThrottleDecision({
      lastRequestPulse: 0, pulse: 20, pathCount: 1, pathIndex: 0,
      target: [10, 20, 30], cachedTarget: [10, 20, 30], currentPosition: [0, 0, 0], queueLength: 0,
    }),
    cachedBoundary: pathThrottleDecision({
      lastRequestPulse: 0, pulse: 20, pathCount: 3, pathIndex: 1,
      target: [10, 20, 30], cachedTarget: [10, 20, 30], currentPosition: [10, 5, 0], queueLength: 0,
    }),
  };
  assertEqual('fixture.path.throttled', fixtures.pathThrottle.throttled.result, 0);
  assertEqual('fixture.path.throttled.flag', fixtures.pathThrottle.throttled.throttled, true);
  assertEqual('fixture.path.wrapAllowed.result', fixtures.pathThrottle.wrapAllowed.result, 0);
  assertEqual('fixture.path.wrapAllowed.queue', fixtures.pathThrottle.wrapAllowed.queued, true);
  assertEqual('fixture.path.queued', fixtures.pathThrottle.queued.queued, true);
  assertEqual('fixture.path.queueFullImmediate', fixtures.pathThrottle.queueFullImmediate.immediateRail, true);
  assertEqual('fixture.path.cachedSingle', fixtures.pathThrottle.cachedSingle.cached, 'single-node');
  assertEqual('fixture.path.cachedBoundary', fixtures.pathThrottle.cachedBoundary.cached, 'near-current-node');

  fixtures.patrol = {
    prevAtZero: patrolStepModel({ b4a: 0, direction: 1 }, 4),
    nextAtLast: patrolStepModel({ b4a: 3, direction: 0 }, 4),
    waitBelow: prevPatrolWaitModel({ index: 0, pathLength: 4, distanceToPrevious: 30, previousNodeWait: 12 }),
    waitBoundary: prevPatrolWaitModel({ index: 0, pathLength: 4, distanceToPrevious: 30.517578125, previousNodeWait: 12 }),
    waitNoPath: prevPatrolWaitModel({ index: 0, pathLength: 0, distanceToPrevious: 0, previousNodeWait: 0 }),
  };
  assertDeepEqual('fixture.patrol.prevAtZero', fixtures.patrol.prevAtZero, { b4a: 0, direction: 0, loaded: 0 });
  assertDeepEqual('fixture.patrol.nextAtLast', fixtures.patrol.nextAtLast, { b4a: 3, direction: 1, loaded: 3 });
  assertEqual('fixture.patrol.waitBelow', fixtures.patrol.waitBelow.value, 12);
  assertEqual('fixture.patrol.waitBoundary', fixtures.patrol.waitBoundary.value, 5);
  assertEqual('fixture.patrol.waitNoPath.source', fixtures.patrol.waitNoPath.source, 'random-0..15');

  fixtures.tinfo = {
    noTinfo: tinfoPredicates({ hasTinfo: false, inBounds: false }),
    outOfBounds: tinfoPredicates({ hasTinfo: true, inBounds: false }),
    waterOnly: tinfoPredicates({ hasTinfo: true, inBounds: true, byte0: 0x05, byte2: 0 }),
    blockedByte3: tinfoPredicates({ hasTinfo: true, inBounds: true, byte0: 0x80, byte2: 0 }),
    blockerCountTwo: tinfoPredicates({ hasTinfo: true, inBounds: true, byte0: 0, byte2: 2 }),
  };
  assertDeepEqual('fixture.tinfo.noTinfo', fixtures.tinfo.noTinfo, { water: false, forbid: false, forbidMap: false });
  assertDeepEqual('fixture.tinfo.outOfBounds', fixtures.tinfo.outOfBounds, { water: true, forbid: true, forbidMap: false });
  assertDeepEqual('fixture.tinfo.waterOnly', fixtures.tinfo.waterOnly, { water: true, forbid: false, forbidMap: false });
  assertDeepEqual('fixture.tinfo.blockedByte3', fixtures.tinfo.blockedByte3, { water: false, forbid: true, forbidMap: true });
  assertDeepEqual('fixture.tinfo.blockerCountTwo', fixtures.tinfo.blockerCountTwo, { water: false, forbid: true, forbidMap: false });

  fixtures.pathZ = {
    waterSingle: zPosOnPathModel({ hasHeightmap: true, spawnInWater: true, spawnZ: 100, goalZ: 140, pathCount: 0 }),
    landSingle: zPosOnPathModel({ hasHeightmap: true, spawnInWater: false, spawnZ: 100, goalZ: 140, mapZ: 123, pathCount: 0 }),
    waterFirst: zPosOnPathModel({
      hasHeightmap: true, spawnInWater: true, spawnZ: 100, nodeZ: [110, 120, 130], pathCount: 3, pathIndex: 0,
    }),
    waterMiddle: zPosOnPathModel({
      hasHeightmap: true, spawnInWater: true, spawnZ: 100, nodeZ: [110, 120, 130], pathCount: 3, pathIndex: 1,
    }),
    terminalNearOther: zPosOnPathModel({
      hasHeightmap: true, spawnInWater: true, spawnZ: 100, nodeZ: [110, 120, 130], pathCount: 3, pathIndex: 2,
      otherSpawn: { z: 110, typeMask: 2 },
    }),
    terminalLandKeepsNode: zPosOnPathModel({
      hasHeightmap: true, spawnInWater: false, spawnZ: 100, mapZ: 123, nodeZ: [110, 120, 130], pathCount: 3, pathIndex: 2,
      otherSpawn: { z: 200, typeMask: 2 },
    }),
    invalidType: zPosOnPathModel({
      validType: false, hasHeightmap: false, spawnZ: 99, pathCount: 0,
    }),
  };
  assertDeepEqual('fixture.z.waterSingle', fixtures.pathZ.waterSingle, 120);
  assertDeepEqual('fixture.z.landSingle', fixtures.pathZ.landSingle, 123);
  assertDeepEqual('fixture.z.waterFirst', fixtures.pathZ.waterFirst, 134.5);
  assertDeepEqual('fixture.z.waterMiddle', fixtures.pathZ.waterMiddle, 124.5);
  assertDeepEqual('fixture.z.terminalNearOther', fixtures.pathZ.terminalNearOther, 122.25);
  assertDeepEqual('fixture.z.terminalLandKeepsNode', fixtures.pathZ.terminalLandKeepsNode, 130);
  assertDeepEqual('fixture.z.invalidType', fixtures.pathZ.invalidType, 99);

  fixtures.movement = {
    forward: basicForwardMove({ b50: 100, moveFlags: 0x65000001, elapsedCentiseconds: 5 }),
    capped: basicForwardMove({ b50: 150, moveFlags: 0x32000001, elapsedCentiseconds: 10 }),
    friction: basicForwardMove({ b50: 100, moveFlags: 0x65010001, elapsedCentiseconds: 5 }),
    climbFlat: climbSpeedModel(100, 0, 10, 0),
    climbHalf: climbSpeedModel(100, 1, 1, 0),
    climbSteepClamp: climbSpeedModel(100, 100, 1, 0),
  };
  assertEqual('fixture.move.forward.worldDeltaY', fixtures.movement.forward.worldDeltaY, 0.5);
  assertEqual('fixture.move.forward.worldUnitsPerSecond', fixtures.movement.forward.worldUnitsPerSecond, 10);
  assertEqual('fixture.move.capped.normalizedSpeed', fixtures.movement.capped.normalizedSpeed, 0.5);
  assertEqual('fixture.move.friction.normalizedSpeed', fixtures.movement.friction.normalizedSpeed, 0.4);
  assertEqual('fixture.move.climbFlat', fixtures.movement.climbFlat, 100);
  assertClose('fixture.move.climbHalf', fixtures.movement.climbHalf, 50, 1e-6);
  assertClose('fixture.move.climbSteepClamp', fixtures.movement.climbSteepClamp, 10.000014944484636, 1e-9);

  fixtures.lifecycle = {
    belowZeroClamp: corpseDecayDecision({ now: 100, createdTime: 0, branch2: 0, branch5: 0 }),
    nineSeconds: corpseDecayDecision({ now: 9, createdTime: 0, branch2: 0, branch5: 0 }),
    ownerAccelerate: corpseDecayDecision({ now: 100, createdTime: 0, branch2: 1, branch5: 1 }),
    other180: corpseDecayDecision({ now: 179, createdTime: 0, branch2: 1, branch5: 0 }),
    repopBoundary: repopEligible({
      aliveCount: 0, eventActive: true, respawnSeconds: 10, now: 110, lastDeath: 100, guard3c: 0,
    }),
    repopGuarded: repopEligible({
      aliveCount: 0, eventActive: true, respawnSeconds: 10, now: 110, lastDeath: 100, guard3c: 1,
    }),
    repopEarly: repopEligible({
      aliveCount: 0, eventActive: true, respawnSeconds: 10, now: 109, lastDeath: 100, guard3c: 0,
    }),
  };
  assertEqual('fixture.lifecycle.belowZeroClamp', fixtures.lifecycle.belowZeroClamp, 'decay');
  assertEqual('fixture.lifecycle.nineSeconds', fixtures.lifecycle.nineSeconds, 'retain');
  assertEqual('fixture.lifecycle.ownerAccelerate', fixtures.lifecycle.ownerAccelerate, 'createdTime+6');
  assertEqual('fixture.lifecycle.other180', fixtures.lifecycle.other180, 'retain');
  assertEqual('fixture.lifecycle.repopBoundary', fixtures.lifecycle.repopBoundary, true);
  assertEqual('fixture.lifecycle.repopGuarded', fixtures.lifecycle.repopGuarded, false);
  assertEqual('fixture.lifecycle.repopEarly', fixtures.lifecycle.repopEarly, false);

  return fixtures;
}

function analyzeWebBaseline(files) {
  const text = Object.fromEntries(Object.entries(files).map(([key, value]) => [key, value.text]));
  const checks = [
    ['config-interest-800', /mobInterestRadius:\s*800/.test(text.config), 'config.js'],
    ['config-candidate-1000', /mobAiCandidateRadius:\s*1000/.test(text.config), 'config.js'],
    ['config-safe-150', /mobAiSafeRadius:\s*150/.test(text.config), 'config.js'],
    ['mob-low-level-20', /lowLevelPassiveThreshold:\s*20/.test(text.mobAi), 'mob-ai.js'],
    ['mob-low-level-passive-return', /if\s*\(isLowLevelPassiveMob\(entity, context\.rules\)\)\s*return null;/.test(text.mobAi), 'mob-ai.js'],
    ['mob-patrol-arrival-6', /patrolArrivalRadius:\s*6/.test(text.mobAi), 'mob-ai.js'],
    ['mob-direct-2d-move', /Math\.hypot\(x - self\.x, y - self\.y, z - self\.z\)/.test(text.mobAiExact), 'mob-ai-exact.js'],
    ['hate-bug-marker', /DISTANCE_BASELINE_NOT_UPDATED/.test(text.mobAiExact), 'mob-ai-exact.js'],
    ['runtime-water-spawn-fallback', /sampled-water-table-z/.test(text.mobRuntime), 'mob-runtime.js'],
    ['terrain-forbidden-bit7', /TERRAIN_FORBIDDEN_MASK/.test(text.terrain), 'terrain.js'],
    ['movement-0.1-scale', /WORLD_UNITS_PER_SPEED_POINT_PER_SECOND\s*=\s*0\.1/.test(text.movement), 'movement.js'],
    ['docs-temporary-admission', /lowLevelPassiveThreshold=20/.test(text.m7Doc) && /不是从 `zoned` 恢复出的原版条件/.test(text.m7Doc), 'M7-MOB-AI.md'],
  ];
  for (const [id, passed, file] of checks) {
    assert(`web.pattern.${id}`, passed, file);
  }
  const absent = [
    ['mob-ai-no-terrain-path-queue', 'mobAi', ['getTerrain(', 'progress_path_traversal', 'get_path_on_tmap']],
    ['mob-runtime-no-path-solver', 'mobRuntime', ['progress_path_traversal', 'get_path_on_tmap', 'ti_find_path']],
  ];
  for (const [id, fileKey, tokens] of absent) {
    for (const token of tokens) {
      assert(`web.absent.${id}.${token}`, !text[fileKey].includes(token), `${fileKey} omits ${token}`);
    }
  }
  return {
    checks: checks.map(([id, passed, file]) => ({ id, passed, file })),
    staticGaps: {
      movement: 'Web uses direct 2D moveTowards and patrolIndex bounce; canonical uses 3D chase/path queue/A*/tinfo forbids/zPos.',
      passiveLevel: 'Web lowLevelPassiveThreshold=20 is documented as web-replica-temporary; audited canonical aggro/consider chain has no level<20 gate.',
      candidateRadius: 'Web candidate radius is fixed 1000 and interest radius 800; canonical visible/chase aggro calls neighbor search with raw npcbase+0x38 radius.',
      obstacleWater: 'Web terrain forbids only tinfo bit7 and samples water only for spawn Z; canonical separates forbid (bit7 or byte2>=2), map forbid (bit7 only), water low3==5, and path Z.',
      patrol: 'Web uses integer patrol index/direction and 6-unit arrival with no endpoint -1/uint wrap replication; canonical uses short b4a, 30.517578 arrival, and endpoint bounce defect.',
      safeZoneAndLeash: 'Web adds starter-zone radius 150 and territory/leash caps not present in audited idle/visible/chase aggro path.',
    },
  };
}

const loaded = Object.fromEntries(canonicalInputSpecs.map((spec) => [spec.id, loadCanonicalInput(spec)]));
const inputArtifacts = Object.fromEntries(canonicalInputSpecs.map((spec) => [spec.id, loaded[spec.id].meta]));
const webBaselineFilesRaw = Object.fromEntries(
  webBaselineRelativePaths.map((relativePath) => [relativePath, readWebBaseline(relativePath)]),
);
const webBaselineArtifacts = Object.fromEntries(
  Object.entries(webBaselineFilesRaw).map(([relativePath, entry]) => [relativePath, entry.meta]),
);

const content = JSON.parse(loaded.content_json.bytes.toString('utf8'));
const objects = JSON.parse(loaded.objects_json.bytes.toString('utf8'));
const patrol = JSON.parse(loaded.patrol_nodes_json.bytes.toString('utf8'));
const waterAssets = JSON.parse(loaded.water_assets_json.bytes.toString('utf8'));
const hpTable = parseHpRunSpeed(loaded.hp_run_speed_txt.bytes.toString('utf8'));
const dataCensus = buildDataCensus(content, objects, patrol, waterAssets);

assertEqual('census.mobDefinitions', dataCensus.positions.definitions, 4350);
assertEqual('census.mobDefinitions.uniqueIds', dataCensus.positions.uniqueIds, 4350);
assertEqual('census.mobDefinitions.curatedMobs', dataCensus.positions.curatedMobs, 4348);
assertEqual('census.levels.below20', dataCensus.positions.levels.below20, 476);
assertEqual('census.levels.atLeast20', dataCensus.positions.levels.atLeast20, 3874);
assertEqual('census.aggro.zero', dataCensus.positions.aggroRange.histogram['0'], 91);
assertEqual('census.runSpeed.minus10000', dataCensus.positions.sentinelRunSpeeds.minus10000, 22);
assertEqual('census.runSpeed.minus1000', dataCensus.positions.sentinelRunSpeeds.minus1000, 7);
assertEqual('census.fixedOrStatue', dataCensus.positions.sentinelRunSpeeds.fixedOrStatue, 38);
assertEqual('census.spawnGroups.total', dataCensus.groups.total, 16629);
assertEqual('census.spawnGroups.patrolReferenced', dataCensus.groups.patrolReferenced, 190);
assertEqual('census.spawnGroups.patrolJoinUnmatched', dataCensus.groups.patrolJoinUnmatched, 0);
assertEqual('census.patrol.paths', dataCensus.patrol.paths, 229);
assertEqual('census.patrol.nodes', dataCensus.patrol.nodes, 1829);
assertEqual('census.patrol.zones', dataCensus.patrol.zones, 20);
assertEqual('census.patrol.referenceMismatch', dataCensus.patrol.referenceMismatch, 0);
assertEqual('census.objects.objects', dataCensus.objects.objects, 1204);
assertEqual('census.objects.objectSpawns', dataCensus.objects.objectSpawns, 2378);
assertEqual('census.objects.spawnGroups', dataCensus.objects.spawnGroups, 32069);
assertEqual('census.water.nifs', dataCensus.waterAssets.nifs, 27);

const binaryEvidence = verifyBinaryEvidence(loaded.zoned.bytes);
const webBaselineAnalysis = analyzeWebBaseline({
  config: webBaselineFilesRaw['gayax-web/src/config.js'],
  mobAi: webBaselineFilesRaw['gayax-web/src/mob-ai.js'],
  mobAiExact: webBaselineFilesRaw['gayax-web/src/mob-ai-exact.js'],
  mobRuntime: webBaselineFilesRaw['gayax-web/src/mob-runtime.js'],
  movement: webBaselineFilesRaw['gayax-web/src/movement.js'],
  terrain: webBaselineFilesRaw['gayax-web/src/terrain.js'],
  terrainFormat: webBaselineFilesRaw['gayax-web/src/terrain-format.js'],
  patrolNodes: webBaselineFilesRaw['gayax-web/src/patrol-nodes.js'],
  m7Doc: webBaselineFilesRaw['gayax-web/docs/M7-MOB-AI.md'],
});
const fixtures = runModelFixtures();

const constantsById = Object.fromEntries(binaryEvidence.constants.map((entry) => [entry.id, entry.value]));
const canonicalContract = {
  schema: `${SCHEMA_ID}-contract`,
  schemaVersion: 1,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ROUND.routes,
  status: ROUND.status,
  schedule: {
    heartbeat: {
      entry: '0x080632b0',
      eachTick: ['perform_pathfinding', 'perform_idlenpc', 'perform_flee', 'perform_chase', 'perform_localspawn', 'perform_managing_turning_spawn', 'perform_violence'],
      modulo: [
        { expression: '(tick+2)%20==0', action: 'perform_get_neighbor' },
        { expression: 'tick%5==0', action: 'perform_cast/perform_bullet/perform_recast' },
        { expression: 'tick%10==0', action: 'perform_hint_and_syncs/perform_on_zoning_state' },
        { expression: 'tick%60==0', action: 'tick_update/record_nr_user' },
        { expression: 'tick%600==0', action: 'verify_tinfo_nr_spawn' },
      ],
    },
    idleNpc: {
      entry: '0x0809218c',
      types: ['4', '0x18', '0x16'],
      perTickTypes: ['0x16', '0x18'],
      everyTenTicksTypes: ['4'],
      tickMod10Order: ['idle_npc_hate_aggro', 'idle_npc_visible_aggro(spawn, tick%30==0)', 'professional idle pattern'],
      movementGate: 'not casting && target && b58==0 && type1c8==1 && status!=2 && speed>0',
    },
  },
  aggro: {
    checkNpcAggro2: {
      entry: '0x08090e58',
      hostileFaction: 'spawnfaction_vs_spawnfaction(self,target) < -2999',
      considerGate: 'consider >= 3 requires target.flags@0x170 bit 0',
      lowerSelfLevelFormula: 'ROUND((((250*((selfLevel-targetLevel)/(selfLevel/10+2))/3)-250)+250*targetHP/MAXHP-250*selfHP/MAXHP)*10); result <= faction => 0',
    },
    visible: {
      entry: '0x08091260',
      rawRange: 'ushort(npcbase+0x38)',
      neighborCapacity: 150,
      boundary: 'distance_squared <= rawRange^2 (assembly FUCOMPP confirms equality accepted)',
      filters: ['type mask in {2,4,0x18}', 'flags 0x200/0x2000/0x80000000 clear', 'GM not 7 or 8', 'not self'],
      persistentPass: 'tick%30==0; player target requires vector 0x1f4f[npcIndex]&1',
      success: 'npc_memory_spawn_hostile_action(0,0), npc_change_target, idlenpc_participate_in_battle, professional pattern 2, npc_request_action',
    },
    chase: {
      entry: '0x080915cc',
      prerequisite: 'find_battle(self)!=0',
      boundary: 'same raw range; distance_squared <= rawRange^2',
      filterTypes: ['2', '4'],
      behavior: 'writes hate only when find_hate absent and check_npc_aggro2 succeeds; does not replace current target',
    },
    initialHate: {
      makeHateBase: 10,
      hostileAction: 'existing node +4 += param4; +8 += ROUND(((target.eliteValue+100)/100)*param3)',
      petMirror: 'type 0x18 target mirrors scaled 0.6 increments to owner when owner type is PC/NPC and alive',
      zeroIncrementCreatesNode: true,
    },
    selection: {
      entry: '0x0809477c',
      scaledAggro: '(100+1.5*MET)*rawAggro/100',
      scaledChase: '(100+1.5*MET)*rawChase@0xf0/100',
      eligibility: 'distance<=scaledChase && (distance<=scaledAggro || hateNode+8!=0)',
      mode: {
        b50LessThan1: 'nearest using ROUND(firstDistance) baseline, strict later comparison, baseline never refreshed',
        b50AtLeast1: 'maximum hateNode+0x0c, strict tie keeps earlier node',
      },
      defect: 'nearest baseline local_18 not updated when candidate replaces selected',
    },
  },
  attackableDistance: {
    entry: '0x0808f8f4',
    nullFallback: 15,
    selfPart: 'ushort(self+2)*(activeWeaponRange+modelAttackRange(self.model))/100',
    targetPart: 'ushort(target+2)*modelStruckRange(target.model)/100; <3 => 3',
    total: 'selfPart+targetPart; <5.5242719650268555 => 5.5242719650268555',
    modelRange: 'missing model => 7; else model_table entry /20 truncated',
    activeWeaponModes: {
      0: 'max(primary, offhand)',
      1: 'shield/offhand slot',
      2: 'third weapon slot',
    },
    chase: {
      entry: '0x080c08e4',
      trigger: 'get_spawn_distance >= get_attackable_distance while not casting',
      stopOrAdvance: 'update_spawn_position_chase stops traversal when distance<=attackable distance, otherwise advances path',
    },
  },
  pathfinding: {
    request: {
      entry: '0x08126e08',
      throttle: 'pulse-spawn.b44 wrapped at 60000; <20 returns 0 without refreshing b44',
      cached: 'same target: b46==1 => 1; else b46>0 && b48<b46 && 2D distance^2 to node <=225 => 1',
      queue: 'status=1; count<5000 enqueue and return 0; full => immediate get_path_on_rail, status=2',
    },
    drain: {
      entry: '0x08127174',
      budget: 'drain at least 50 centiseconds or while queue>4000',
      validation: 'spawn id + request pulse + b4d==1 + type in {4,0x18,0x16}',
    },
    grid: {
      mapping: 'ROUND(0.5+((coord-3.90625)-zoneMin)*res/zoneSize)',
      outOfBounds: 'copy current position as one node, set b46=1, invoke path_kill_spawn, return 1 (high-risk anomaly)',
      direct: 'has_direct_path success => target-only one node',
      astar: {
        maxNodeConsider: 'clamp(3*ManhattanGridDistance,300,10000)',
        goalWindow: '|dx|<2 && |dy|<2',
        timeout: '0.8 seconds checked every 100 iterations after 2000',
        output: 'reverse linked chain into <=200 nodes, each Z from get_zPos_on_map_position',
        noPath: 'clear moving, counts/index=0, current position node0, speed=0, flags|=0x20000, dirty vector',
      },
      rail: 'get_path_on_rail remains separately fingerprinted; detailed rail edge semantics not closed in this round',
    },
  },
  patrol: {
    arrivalDistance: constantsById.patrol_arrival_distance,
    waitDistance: constantsById.patrol_wait_distance,
    initialIndex: 'b4a=0, direction b4c=0 (next)',
    endpointDefect: 'b4a is signed short but compared as uint16; prev at 0 goes -1/65535, fails <len, then next returns to 0 and flips direction; next at last repeats last and flips direction',
    prevWait: 'previous=(index-1<0?len-1:index-1); 2D distance <30.517578 => previous node wait, else 5',
    randomWalk: 'type 4 and no patrol; up to 20 attempts; reject full forbid; water or missing heightmap preserves anchor Z; otherwise heightmap Z',
  },
  movement: {
    local: {
      entry: '0x080a6550',
      guards: 'type 2/4/0x1a, b54&1, flags 0x20000 clear, flags&0x4f!=0, b50>=1',
      formula: 'calculateMove normalized=clamp(b50,0,255)/100, elapsedSec=(pulse-b140 wrapped 60000)/100; post-position divides raw displacement by 20',
      forbid: 'only is_forbid_map_position; on block clear low7, set 0x20000, update time, dirty vector',
    },
    remote: {
      entry: '0x080a68b8',
      guards: 'type 2/4/0x18/0x16/0x1a, b54&2, path state 2, 0x20000 clear, flags&0x4f!=0',
      sequence: 'calculateMove(param5=0), map-forbid; then zPos_on_path, climb slowdown when dz>1; predicted point checked with full is_forbid_position and path cleaned on block',
    },
    calculateMove: {
      speedCap: 'high flag byte /100',
      frictionFlag: '0x10000 multiplies speed by 0.4',
      direction: 'radians; +0x4/+0x8 strafe, +0x10/+0x20 turn, +0x1000/+0x2000 force turn, +0x40 backward, +0x2/+0x1 speed blend',
      forwardDisplacement: '200*speed*elapsedSec for turn-free forward branch; /20 on position update => 10 raw world units/sec at b50=100',
    },
    climb: {
      entry: '0x080acd80',
      behavior: 'dz<=0 or plane<0.001 => speed; else cos(slope), clamp at 0.316228, multiply speed*cos^2',
    },
    hpRunSpeed: {
      file: 'hp_run_speed.txt',
      sha256: inputArtifacts.hp_run_speed_txt.sha256,
      rows: 100,
      pcBands: hpTable.bands.pc,
      npcBands: hpTable.bands.npc,
      worldUnitsPerSpeedPoint: 0.1,
    },
  },
  terrainWaterForbid: {
    tinfoWater: 'no tinfo => false; out-of-bounds => true; else (cell[0]&7)==5',
    fullForbid: 'no tinfo => false; out-of-bounds => true; else (cell[0]&0x80)!=0 || cell[2]>=2',
    mapForbid: 'get_tinfo_position out-of-bounds => 0; else cell[0]&0x80',
    height: 'bilinear 4-corner sample then (raw-10000)/20; get_zPos_on_map_position clamps out-of-bounds to edge grid',
    zPosOnPath: {
      types: ['4', '0x18', '0x16'],
      entry: 'sample spawn heightmap once before branches when has_heightmap!=0',
      rules: [
        '0/1 node no other spawn: water/no-heightmap => (spawnZ+goalZ)/2; land => entry map Z',
        '0/1 node with other spawn: water/no-heightmap => (4.5+otherZ+spawnZ)/2; land PC type2 => max(entry,blend), else entry',
        'multi first: water/no-heightmap => max(spawnZ,lastNodeZ+4.5), else entry',
        'multi middle: water/no-heightmap => max(nodeZ[i],nodeZ[i-1])+4.5, else entry',
        'multi terminal near other (|dz|<=18): water/no-heightmap => (4.5+otherZ+terminalZ)/2; land PC => max(entry,blend); otherwise terminal node Z (or +4.5 without heightmap)',
      ],
    },
  },
  lifecycle: {
    death: 'dead flag 0x200; group alive count decremented floor0 and lastDeath updated; events cause 1 and 6; LinkMob checkout',
    corpse: 'hate list freed, copy to corpse type8, delete from tinfo, sync, delete NPC runtime',
    decay: '[2]==0 => >=10 seconds; [2]!=0 && [5]!=0 => createdTime +=6 each tick; [2]!=0 && [5]==0 => >=180 seconds',
    battleCleanup: 'dead or battle flag 0x10 clear => delete_battle; living with no hate/target => stop_move_npc + delete_battle',
    respawn: 'group alive==0 && event active && respawnSeconds<=now-lastDeath && group+0x3c==0; boundary accepted',
    makeSpawngroupRespawn: 'sets alive=0 and lastDeath=time; does not clear group+0x3c',
  },
  lowLevelPassiveFinding: {
    canonicalLevel20BranchFound: false,
    auditedFunctions: [
      'perform_idlenpc', 'idle_npc_hate_aggro', 'idle_npc_visible_aggro',
      'check_npc_aggro2', 'get_consider', 'chase_npc_aggro',
    ],
    conclusion: 'No level<20 passive gate appears in the audited canonical aggro/consider chain; consider is table-driven by level. Web lowLevelPassiveThreshold=20 is explicitly documented as web-replica-temporary and must not be attributed to zoned.',
  },
};
const contractText = stableJson(canonicalContract);
const contractManifest = {
  path: `${outputDirectoryRelative}/contract.json`,
  bytes: Buffer.byteLength(contractText, 'utf8'),
  lines: lineCount(contractText),
  sha256: sha256(contractText),
};

residuals.push(
  {
    id: 'E104-R01',
    grade: 'C',
    question: 'No live original-client/server trace was captured for aggro boundary equality, path queue latency, corpse respawn, or patrol endpoint reversal.',
    nextStep: 'Record a controlled original server trace around aggro entry/exit, 20-tick path throttle, queue-full fallback, death/respawn, and a patrol reversal.',
  },
  {
    id: 'E104-R02',
    grade: 'C',
    question: 'The Web Lv.<20 passive threshold is a web-replica-temporary rule; the audited canonical aggro chain has no level<20 gate.',
    nextStep: 'Keep the Web rule explicitly temporary unless a live/server call site proves a level gate; do not backfill it into canonical contracts.',
  },
  {
    id: 'E104-R03',
    grade: 'C',
    question: 'get_path_on_rail internals, optimize_spawn_path callers, and the out-of-bounds path_kill_spawn branch require raw call-site/parameter confirmation.',
    nextStep: 'Disassemble and trace get_path_on_rail and the path_kill_spawn caller under an out-of-bounds goal to distinguish rail geometry from an abnormal despawn path.',
  },
  {
    id: 'E104-R04',
    grade: 'C',
    question: 'Dynamic scene doors/objects and byte2 blocker-count updates are consumed by full is_forbid_position but not wired into local-map or Web movement checks.',
    nextStep: 'Capture dynamic tinfo increments/decrements near doors and verify update_local map-forbid versus remote full-forbid behavior at the exact tick.',
  },
  {
    id: 'E104-R05',
    grade: 'C',
    question: 'Water cell orientation, zPos_on_path runtime height, swimming, and the 43/8 service versus 22/4 Web water-node gap are not runtime-validated.',
    nextStep: 'Anchor tinfo row orientation on known terrain landmarks, then compare original and Web movement traces across water edges and multi-node paths.',
  },
  {
    id: 'E104-R06',
    grade: 'C',
    question: 'The purpose/reset owner of spawn-group +0x3c and the runtime consequence of signed-short patrol endpoint bounce remain unobserved.',
    nextStep: 'Trace spawn-group +0x3c writes during event activation and capture two full patrol reversals from the original server.',
  },
  {
    id: 'E104-R07',
    grade: 'C',
    question: 'Cast/flee/wimpy patterns, 16-slot art reordering, movement flags emitted by casters, and full heartbeat coupling remain outside this range/navigation slice.',
    nextStep: 'Continue RR-11-U05 completion by tracing perform_flee/perform_cast and NPC pattern emitters against live movement flags.',
  },
  {
    id: 'E104-R08',
    grade: 'C',
    question: 'Web still uses straight-line 2D movement, fixed candidate/interest radii, bit7-only terrain forbid, spawn-time water sampling, and its own Lv.<20/safe-zone/leash orchestration.',
    nextStep: 'Port only the verified canonical stages behind tests: scaled range boundaries, 3D distance/attack range, full/map forbid split, path queue/A*, zPos interpolation, and patrol short-index semantics.',
  },
);

const residualsObject = {
  schema: `${SCHEMA_ID}-residuals`,
  schemaVersion: 1,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ROUND.routes,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  residuals,
  formalStatusStillOpen: [
    'RR-11-U07: canonical static contract is closed for aggro boundary, attackable distance, path queue/A*, terrain/water and movement formulas, but rail path and runtime obstacle/water behavior remain open.',
    'RR-11-U05: heartbeat ordering and hate selection/corpse cleanup are statically mapped, but flee/cast coupling, group +0x3c lifecycle and live 16-slot orchestration remain open.',
  ],
};
const residualsText = stableJson(residualsObject);
const residualsManifest = {
  path: `${outputDirectoryRelative}/residuals.json`,
  bytes: Buffer.byteLength(residualsText, 'utf8'),
  lines: lineCount(residualsText),
  sha256: sha256(residualsText),
};

findings.push(
  {
    id: 'E104-F01',
    grade: 'A',
    summary: 'Canonical input identities and data census close: 4,350 mob definitions, 16,629 spawn groups, 229 patrol paths, 1,829 nodes across 20 zones, and 1,204 objects.',
    evidence: ['input.sha256.*', 'census.mobDefinitions', 'census.patrol.nodes'],
  },
  {
    id: 'E104-F02',
    grade: 'B',
    summary: 'Visible and chase aggro boundaries are inclusive at distance^2 == rawRange^2, confirmed by masked FUCOMPP branches; checks use 3D squared distance and npcbase+0x38 raw radius.',
    evidence: ['elf.anchor.idle.visible.distance_le_range_squared', 'elf.anchor.aggro.chase.distance_le_range_squared', 'fixture.visible.equalityAccepted'],
  },
  {
    id: 'E104-F03',
    grade: 'B',
    summary: 'The audited canonical aggro/consider chain contains no level<20 passive threshold; consider is a level-indexed table, and Web lowLevelPassiveThreshold=20 is explicitly temporary.',
    evidence: ['elf.function.check_npc_aggro2', 'elf.function.get_consider', 'web.pattern.docs-temporary-admission'],
  },
  {
    id: 'E104-F04',
    grade: 'B',
    summary: 'Attackable distance combines height-scaled weapon/model attack range and target struck range with 3-unit struck and 5.524272 total floors; missing model uses 7 and null pointers use 15.',
    evidence: ['elf.function.get_attackable_distance', 'fixture.attack.nominal', 'fixture.attack.totalFloor'],
  },
  {
    id: 'E104-F05',
    grade: 'B',
    summary: 'Hate selection requires scaled chase and scaled aggro (or nonzero hate-node +8), and b50<1 preserves the canonical baseline-not-updated nearest-target defect.',
    evidence: ['elf.anchor.hate.selection.aggro_or_node_hate_gate', 'elf.anchor.hate.selection.distance_baseline_bug', 'fixture.hate.bugSelected'],
  },
  {
    id: 'E104-F06',
    grade: 'B',
    summary: 'get_path throttles 20 ticks, reuses single-node/current-node cached paths, queues below 5,000, and falls back to synchronous rail pathing when full; drain consumes 50 ticks or runs above 4,000.',
    evidence: ['elf.function.get_path', 'fixture.path.throttled', 'fixture.path.queueFullImmediate'],
  },
  {
    id: 'E104-F07',
    grade: 'B',
    summary: 'Grid pathing maps with 3.90625 center and 0.5 bias, prefers direct paths, otherwise A* clamps 300..10000 nodes, accepts |dx|,|dy|<2, times out at 0.8s, and emits at most 200 terrain-Z nodes.',
    evidence: ['elf.function.get_path_on_tmap', 'elf.function.ti_find_path', 'elf.constant.grid_cell_center'],
  },
  {
    id: 'E104-F08',
    grade: 'B',
    summary: 'Patrol index b4a is signed short but compared as uint16, so endpoints repeat and reverse instead of wrapping normally; previous wait uses <30.517578 distance or default 5.',
    evidence: ['elf.function.get_next_patrol_node', 'elf.function.get_prev_patrol_node', 'fixture.patrol.prevAtZero'],
  },
  {
    id: 'E104-F09',
    grade: 'B',
    summary: 'Canonical predicates separate water (low three bits ==5), full forbiddance (bit7 or byte2>=2), and map forbiddance (bit7 only); out-of-bounds differs among all three.',
    evidence: ['elf.function.is_spawn_in_water', 'elf.function.is_forbid_position', 'fixture.tinfo.outOfBounds'],
  },
  {
    id: 'E104-F10',
    grade: 'B',
    summary: 'Path Z sampling blends water trajectories, raises bends by 4.5, averages terminal near-spawn height, and clamps slopes by squaring cosine clamped at 0.316228 after climb slowdown.',
    evidence: ['elf.function.get_zPos_on_path', 'elf.function.get_climb_speed', 'fixture.z.waterMiddle'],
  },
  {
    id: 'E104-F11',
    grade: 'A',
    summary: 'The 100-row HP run-speed table hashes as canonical input and matches PC 50/70/84/100 and NPC 30/50/70/83/100 bands; Web uses 0.1 world units per speed point.',
    evidence: ['input.sha256.hp_run_speed_txt', 'hp_table.rows', 'web.pattern.movement-0.1-scale'],
  },
  {
    id: 'E104-F12',
    grade: 'B',
    summary: 'Death clears status to dead 0x200, decrements group alive count, creates corpse type8, frees hate, and respawns only when elapsed time, event, alive count, and group+0x3c permit.',
    evidence: ['elf.function.status_killed_spawn', 'elf.function.tick_spawngroup_repop_check', 'fixture.lifecycle.repopBoundary'],
  },
);

implementationRequirements.push(
  'Keep Web lowLevelPassiveThreshold=20 explicitly web-replica-temporary; do not claim it is recovered from zoned without new evidence.',
  'Use 3D squared distance with inclusive <= boundaries for idle visible/chase aggro and scaled chase/aggro gates.',
  'Implement get_attackable_distance from height, active weapon slots, model attack/struck ranges, and the 3 / 5.524271965 minimum floors.',
  'Preserve find_max_hate_hv nearest-mode baseline defect behind a named compatibility flag instead of silently correcting it.',
  'Port path requests as a 20-tick throttled, cached, 5,000-entry queue with 50-tick/4,000-work drain and explicit direct/A*/no-path states.',
  'Keep water, full forbid and map forbid predicates distinct, especially out-of-bounds and byte2>=2 semantics.',
  'Port zPos_on_path water blending, 4.5 bend bias and climb cosine-squared slowdown with deterministic fixtures.',
  'Replace Web fixed 1000/800 radii, bit7-only forbid, spawn-only water Z and straight-line 2D movement incrementally; do not flip product behavior in this reverse-only round.',
);

const statusProposals = [
  {
    routeId: 'RR-11-U07',
    previousStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    acceptedInRound: false,
    basis: 'Aggro radius boundary, attackable distance, full/map forbid split, A* queue, zPos/water formulas, movement math and data census are now statically anchored; rail internals and live obstacle/water behavior remain open.',
    residualIds: ['E104-R01', 'E104-R03', 'E104-R04', 'E104-R05', 'E104-R08'],
  },
  {
    routeId: 'RR-11-U05',
    previousStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    acceptedInRound: false,
    basis: 'Heartbeat order, consider/faction gating, initial hate, target selection defect, patrol endpoint defect, death/corpse cleanup and respawn gates are mapped; flee/cast coupling, group +0x3c lifecycle and full runtime scheduling remain open.',
    residualIds: ['E104-R01', 'E104-R02', 'E104-R03', 'E104-R06', 'E104-R07'],
  },
];

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  productCodeModified: false,
  sharedIndexesModified: false,
  gitModifiedByScript: false,
  githubModifiedByScript: false,
  networkUsed: false,
  servicesStarted: false,
  note: 'Reads local canonical client/server/data sources and writes only the five deterministic E104 output JSON artifacts; no Web product code, shared scorecard/index, Git, GitHub, service, or database is changed.',
};

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/gayax-e104-mob-ranges-navigation-contract-v1.schema.json',
  title: 'Gayax E104 mob ranges, navigation, terrain water and lifecycle static evidence',
  description: 'Deterministic static contract evidence for GitHub Issue #51 / E104 covering RR-11-U07 and RR-11-U05.',
  type: 'object',
  required: [
    'schema', 'schemaVersion', 'evidenceId', 'issue', 'round', 'routes', 'status',
    'scope', 'inputArtifacts', 'webBaselineArtifacts', 'binaryEvidence', 'dataCensus',
    'models', 'webBaselineGap', 'findings', 'residuals', 'implementationRequirements',
    'statusProposals', 'readonlyBoundary', 'assertions', 'summary',
  ],
  properties: {
    schema: { const: SCHEMA_ID },
    schemaVersion: { const: 1 },
    evidenceId: { const: 'E104' },
    issue: { const: '#51' },
    status: { const: 'B-partial' },
    routes: {
      type: 'object',
      required: ['primary', 'associated'],
      properties: {
        primary: { const: ['RR-11-U07', 'RR-11-U05'] },
        associated: { type: 'array', items: { type: 'string' } },
      },
    },
    assertions: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['id', 'passed', 'detail'],
        properties: {
          id: { type: 'string' },
          passed: { type: 'boolean' },
          detail: { type: 'string' },
        },
      },
    },
    summary: {
      type: 'object',
      required: ['total', 'passed', 'failed', 'findings', 'residuals'],
      properties: {
        total: { type: 'integer', minimum: 1 },
        passed: { type: 'integer', minimum: 1 },
        failed: { const: 0 },
      },
    },
  },
  additionalProperties: true,
};

const schemaText = stableJson(schema);
const schemaManifest = {
  path: `${outputDirectoryRelative}/schema.json`,
  bytes: Buffer.byteLength(schemaText, 'utf8'),
  lines: lineCount(schemaText),
  sha256: sha256(schemaText),
};
const scriptBytes = fs.readFileSync(scriptPath);
const scriptManifest = {
  path: scriptRelativePath,
  bytes: scriptBytes.length,
  lines: lineCount(scriptBytes.toString('utf8')),
  sha256: sha256(scriptBytes),
};
const assertionsObject = assertions.map(({ id, passed, detail }) => ({ id, passed, detail }));
const assertionSummary = {
  total: assertionsObject.length,
  passed: assertionsObject.filter((entry) => entry.passed).length,
  failed: assertionsObject.filter((entry) => !entry.passed).length,
  failedAssertions: assertionsObject.filter((entry) => !entry.passed).map((entry) => entry.id),
  findings: findings.length,
  residuals: residuals.length,
  implementationRequirements: implementationRequirements.length,
  statusProposals: statusProposals.length,
};
assertEqual('summary.failedZero', assertionSummary.failed, 0);

const evidence = {
  schema: SCHEMA_ID,
  schemaVersion: 1,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND,
  routes: ROUND.routes,
  status: ROUND.status,
  scope: {
    issue: ROUND.issue,
    routes: ROUND.routes,
    claimBoundary:
      'Closes static data census, aggro boundary/consider/hate selection, attackable distance, path request/queue/A*/no-path control flow, patrol endpoint behavior, movement/climb formulas, terrain water/forbid predicates, zPos interpolation and death/respawn cleanup. Does not claim live runtime trace, rail geometry, dynamic obstacle timing, Web integration, or full heartbeat/cast orchestration.',
  },
  evidenceGrades: {
    A: 'Canonical file identities, hashes, binary constants/spans, deterministic data census and table rows.',
    B: 'Disassembly/decompiled control flow, masked x87 comparisons, state machines, and deterministic synthetic branch fixtures.',
    C: 'Runtime-only behavior not captured this round: live aggro boundary, dynamic tinfo updates, rail geometry, corpse/patrol timing, water orientation and full cast/flee coupling.',
  },
  scriptManifest,
  schemaManifest,
  contractManifest,
  residualManifest: residualsManifest,
  inputArtifacts,
  webBaselineArtifacts,
  binaryEvidence,
  dataCensus,
  models: fixtures,
  webBaselineGap: webBaselineAnalysis,
  findings,
  residuals,
  implementationRequirements,
  statusProposals,
  readonlyBoundary,
  assertions: assertionsObject,
  summary: assertionSummary,
};
const evidenceText = stableJson(evidence);
const evidenceManifest = {
  path: `${outputDirectoryRelative}/evidence.json`,
  bytes: Buffer.byteLength(evidenceText, 'utf8'),
  lines: lineCount(evidenceText),
  sha256: sha256(evidenceText),
};
const manifestObject = {
  schema: `${SCHEMA_ID}-manifest`,
  schemaVersion: 1,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  generatedBy: scriptRelativePath,
  files: [schemaManifest, contractManifest, evidenceManifest, residualsManifest]
    .sort((left, right) => left.path.localeCompare(right.path)),
};
const manifestText = stableJson(manifestObject);

const serializedOutputs = {
  'schema.json': Buffer.from(schemaText, 'utf8'),
  'contract.json': Buffer.from(contractText, 'utf8'),
  'evidence.json': Buffer.from(evidenceText, 'utf8'),
  'residuals.json': Buffer.from(residualsText, 'utf8'),
  'manifest.json': Buffer.from(manifestText, 'utf8'),
};

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, fileName), serializedOutputs[fileName]);
  }
}

const readbackMismatches = [];
if (!fs.existsSync(outputDirectory)) {
  for (const fileName of OUTPUT_NAMES) {
    readbackMismatches.push({ fileName, reason: 'output-directory-missing' });
  }
} else {
  for (const fileName of OUTPUT_NAMES) {
    const targetPath = path.join(outputDirectory, fileName);
    if (!fs.existsSync(targetPath)) {
      readbackMismatches.push({ fileName, reason: 'missing' });
      continue;
    }
    const diskBytes = fs.readFileSync(targetPath);
    const expectedBytes = serializedOutputs[fileName];
    if (!diskBytes.equals(expectedBytes)) {
      readbackMismatches.push({
        fileName,
        reason: diskBytes.length !== expectedBytes.length ? 'length-mismatch' : 'byte-mismatch',
        diskBytes: diskBytes.length,
        expectedBytes: expectedBytes.length,
        diskSha256: sha256(diskBytes),
        expectedSha256: sha256(expectedBytes),
      });
    }
  }
}
const unexpectedEntries = fs.existsSync(outputDirectory)
  ? fs.readdirSync(outputDirectory, { withFileTypes: true })
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => ({ name: entry.name, kind: entry.isDirectory() ? 'directory' : 'file-or-other' }))
      .sort((left, right) => left.name.localeCompare(right.name))
  : [];
const outputManifests = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => {
    const bytes = serializedOutputs[fileName];
    return [
      fileName,
      {
        path: `${outputDirectoryRelative}/${fileName}`,
        bytes: bytes.length,
        lines: lineCount(bytes.toString('utf8')),
        sha256: sha256(bytes),
      },
    ];
  }),
);
const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ROUND.routes,
  status: ROUND.status,
  assertions: assertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    ...outputManifests,
  },
};
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (readbackMismatches.length > 0 || unexpectedEntries.length > 0) process.exitCode = 1;
