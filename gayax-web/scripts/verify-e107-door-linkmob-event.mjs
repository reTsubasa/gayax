#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { extractVmdkFiles } from './import-gayax-patrol-nodes.js';
import { readLegacyTableBuffers } from './legacy-mysql.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 59,
  evidenceId: 'E107',
  issue: '#54',
  routeKey: 'R1E107',
  primaryRoutes: Object.freeze(['RR-07-U09', 'RR-07-U06', 'RR-07-U03']),
  relatedRoutes: Object.freeze(['RR-06']),
  status: 'mixed',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e107-door-linkmob-event';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e107-door-linkmob-event');
const writeMode = process.argv.includes('--write');

const serverRoot = process.env.GAYAX_E107_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E107_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const zonedPath = process.env.GAYAX_E107_ZONED_PATH
  ? path.resolve(process.env.GAYAX_E107_ZONED_PATH)
  : path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned');
const zonedDirectory = path.dirname(zonedPath);
const gamedPath = process.env.GAYAX_E107_GAMED_PATH
  ? path.resolve(process.env.GAYAX_E107_GAMED_PATH)
  : path.join(zonedDirectory, 'gamed');
const accountdPath = process.env.GAYAX_E107_ACCOUNTD_PATH
  ? path.resolve(process.env.GAYAX_E107_ACCOUNTD_PATH)
  : path.join(zonedDirectory, 'accountd');
const muxPath = process.env.GAYAX_E107_MUX_PATH
  ? path.resolve(process.env.GAYAX_E107_MUX_PATH)
  : path.join(serverRoot, 'game', 'newworld', 'mux', 'mux');
const clientPath = process.env.GAYAX_E107_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E107_CLIENT_BIN)
  : path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
const importsDirectory = process.env.GAYAX_E107_IMPORTS_DIR
  ? path.resolve(process.env.GAYAX_E107_IMPORTS_DIR)
  : path.join(projectRoot, 'imports');
const specialsTextPath = process.env.GAYAX_E107_SPECIALS_TEXT
  ? path.resolve(process.env.GAYAX_E107_SPECIALS_TEXT)
  : path.join(importsDirectory, 'gayax-tobjects', 'text', 'specials', 'specials.txt');
const vmdkDirectory = process.env.GAYAX_E107_VMDK_DIR
  ? path.resolve(process.env.GAYAX_E107_VMDK_DIR)
  : path.join(
      repoRoot,
      'Gayax辉煌服务端',
      'Gayax辉煌服务端',
      'Red Hat Linux',
      'Red Hat Linux',
    );

const INPUT_SPECS = Object.freeze({
  zoned: {
    id: 'zoned',
    role: 'server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  gamed: {
    id: 'gamed',
    role: 'server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  accountd: {
    id: 'accountd',
    role: 'server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/accountd',
    bytes: 895_056,
    sha256: 'f890f2884c4395e1d498c1b568cae556bb23432e97347e650411634c348a914e',
  },
  mux: {
    id: 'mux',
    role: 'server-elf32',
    logicalPath: 'server/home/game/newworld/mux/mux',
    bytes: 523_543,
    sha256: 'e2d6f9e622822825d6a6d02a59e5e3891a9fdac7d54b6a2fb8116899d52a5e66',
  },
  client: {
    id: 'client_bin',
    role: 'client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  environment: {
    id: 'gayax_environment',
    role: 'environment-scatter-import',
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    bytes: 61_480_786,
    sha256: 'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  },
  objects: {
    id: 'gayax_objects',
    role: 'object-spawngroup-import',
    logicalPath: 'gayax-web/imports/gayax-objects.json',
    bytes: 15_076_639,
    sha256: '1824ec66563bd57c6f783f5472a30922107ba42a85ec934b141d2b03be9369ca',
  },
  content: {
    id: 'gayax_content',
    role: 'content-spawngroup-import',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  clientMap: {
    id: 'gayax_client_map',
    role: 'client-map-import',
    logicalPath: 'gayax-web/imports/gayax-client-map.json',
    bytes: 251_819,
    sha256: 'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
  },
  tobjects: {
    id: 'gayax_tobjects',
    role: 'tobjects-text-artifact-import',
    logicalPath: 'gayax-web/imports/gayax-tobjects.json',
    bytes: 4_380_850,
    sha256: 'f7b6f3cd0d019fc69ddae9dce384cf9c586544f148bc77084286361a06f5560a',
  },
  specialsText: {
    id: 'specials_text',
    role: 'client-static-specials-table',
    logicalPath: 'gayax-web/imports/gayax-tobjects/text/specials/specials.txt',
    bytes: 2_706,
    sha256: 'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236',
  },
});

const E95_HANDLER_MATRIX_SPEC = Object.freeze({
  id: 'e95_handler_matrix',
  logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/handler-matrix.json',
  bytes: 1_813_556,
  sha256: '8843bb0f563b56052c60c71f51d04261b59642870276c0bd81876de090196bd5',
});

const VMDK_SPEC = Object.freeze({
  id: 'red_hat_linux_vmdk_descriptor',
  logicalPath:
    'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/Red Hat Linux.vmdk',
  name: 'Red Hat Linux.vmdk',
  bytes: 1_887,
  sha256: '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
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

const ZONED_FUNCTION_SPECS = Object.freeze([
  {
    name: 'interpret_single',
    address: 0x08068820,
    bytes: 9_544,
    sha256: '25d6e7bc02cb7a855fa7511e8b914d71239b462057404c7e93bec75e93e60198',
  },
  {
    name: 'DoUpChangeTarget',
    address: 0x0806aea8,
    bytes: 811,
    sha256: '06ab0f40bc330429f1541d5ef76eb1a38f4a1f6e8e4dd2ed35a463ce65e11142',
  },
  {
    name: 'change_object_status_announce',
    address: 0x080f9f88,
    bytes: 175,
    sha256: '3d63460a22030529bc3dce455c720a940f15652bf0131cbaf44205b3bf8a93fa',
  },
  {
    name: 'tick_object_door_manage',
    address: 0x080620f8,
    bytes: 446,
    sha256: '1fb98295ab0e812f7f4b5979d7be661fbf63be553076cfa2d90fcbc4118478f9',
  },
  {
    name: 'is_attackable_object',
    address: 0x080bae60,
    bytes: 243,
    sha256: 'be2c98d2065b0d3c21e014a9f03de9c80d7e4a6d96d8845c6022585504899e9c',
  },
  {
    name: 'heartbeat',
    address: 0x080632b0,
    bytes: 419,
    sha256: 'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa',
  },
  {
    name: 'tick_update',
    address: 0x08062868,
    bytes: 1_350,
    sha256: '7c562bbdb374ec479b24c0c98ecda49aaecd24698f52420a0fabbefc9c31d701',
  },
  {
    name: 'tick_spawngroup_repop_check',
    address: 0x08061db4,
    bytes: 302,
    sha256: '977d43ad8c27dd13cb1f6e0f73e73a03844646783e8f3bff6c829d4d488febc5',
  },
  {
    name: 'spawn_linkmob_in_group',
    address: 0x08116f28,
    bytes: 438,
    sha256: '102d2ac5577dcd4fa03caf543a066e1f502caeaec7dfa8af03fd3bceb9f77375',
  },
  {
    name: 'relocate_linkmob_randomwalk_goal',
    address: 0x081171bc,
    bytes: 309,
    sha256: '2aea84f7c41c2aa060520e947f6031ffc02551833d500eb44953280086270ccf',
  },
  {
    name: 'is_chief_linkmob',
    address: 0x08117508,
    bytes: 139,
    sha256: 'd13d427176ea2cf8dcb861ff638a4f66fb669b70d9ead58453d620ebaab5076c',
  },
  {
    name: 'get_soldier_linkmob_spawnid',
    address: 0x08117594,
    bytes: 214,
    sha256: '4f22cabcc2d6c23b4cf3f495e6b99ce600f37e0669eedc534d588a406c960b0f',
  },
  {
    name: 'ask_help_linkmob_fellow',
    address: 0x0811766c,
    bytes: 339,
    sha256: '08a05daba033e70d9de730a0944369799e2e3c706f799089b6046c2356a2c7be',
  },
  {
    name: 'propagate_goal_to_soldiers',
    address: 0x081177c0,
    bytes: 195,
    sha256: 'aa1077feb8c26f4299d8574947b48b7f37c9b479b911b8aff1ee2c1c22ac4523',
  },
  {
    name: 'begin_walk_to_goal_linkmob',
    address: 0x08117884,
    bytes: 203,
    sha256: '64c2135e4f250fcf5d254d8fe856557ef7c1e234716e0c81a1cad307b3b18c32',
  },
  {
    name: 'begin_walk_to_goal',
    address: 0x080a7b64,
    bytes: 323,
    sha256: 'e9926a9ed01433cfd9ad6cd9a7c24e902d785493046d71529a9363dde69b4d86',
  },
  {
    name: 'npc_request_action',
    address: 0x08112a34,
    bytes: 175,
    sha256: '087ce731ec683d381581acc8034957cff62f6e8137cc97b859fba0ff994f61d4',
  },
  {
    name: 'perform_idlenpc',
    address: 0x0809218c,
    bytes: 978,
    sha256: '547147d3c6a3636282ccabb56a018bfd8ced200e987d8dd76264b71fa0458039',
  },
  {
    name: 'idle_npc_hate_aggro',
    address: 0x08091018,
    bytes: 583,
    sha256: 'e40732086381a765244fc10147d049b523e4f34eec8e9b8988aa0743b37f7907',
  },
  {
    name: 'idle_npc_visible_aggro',
    address: 0x08091260,
    bytes: 875,
    sha256: '0a4ca8f7a7c639490924b5eaa83ae815d8978d43b80849cf190fa4e5b0832d4f',
  },
]);

const LINKMOB_UNREFERENCED_HELPERS = Object.freeze([
  'is_chief_linkmob',
  'propagate_goal_to_soldiers',
  'begin_walk_to_goal_linkmob',
]);

const LINKMOB_CALLER_EXPECTATIONS = Object.freeze([
  {
    target: 'get_soldier_linkmob_spawnid',
    maxDirectCallers: 0,
    expected: [
      { caller: 'propagate_goal_to_soldiers', site: 0x081177f5 },
      { caller: 'begin_walk_to_goal_linkmob', site: 0x081178c7 },
    ],
  },
  {
    target: 'begin_walk_to_goal',
    maxDirectCallers: 0,
    expected: [
      { caller: 'begin_walk_to_goal_linkmob', site: 0x081178b2 },
      { caller: 'begin_walk_to_goal_linkmob', site: 0x0811791a },
    ],
  },
  {
    target: 'npc_request_action',
    maxDirectCallers: 0,
    expected: [
      { caller: 'idle_npc_hate_aggro', site: 0x08091247 },
      { caller: 'idle_npc_visible_aggro', site: 0x0809158e },
    ],
  },
  {
    target: 'tick_spawngroup_repop_check',
    maxDirectCallers: 0,
    expected: [{ caller: 'tick_update', site: 0x08062896 }],
  },
  {
    target: 'spawn_linkmob_in_group',
    maxDirectCallers: 0,
    expected: [{ caller: 'tick_spawngroup_repop_check', site: 0x08061ec5 }],
  },
  {
    target: 'relocate_linkmob_randomwalk_goal',
    maxDirectCallers: 0,
    expected: [{ caller: 'propagate_goal_to_soldiers', site: 0x0811786b }],
  },
  {
    target: 'ask_help_linkmob_fellow',
    maxDirectCallers: 0,
    expected: [{ caller: 'npc_request_action', site: 0x08112ac5 }],
  },
  {
    target: 'idle_npc_hate_aggro',
    maxDirectCallers: 0,
    expected: [{ caller: 'perform_idlenpc', site: 0x08092393 }],
  },
  {
    target: 'idle_npc_visible_aggro',
    maxDirectCallers: 0,
    expected: [{ caller: 'perform_idlenpc', site: 0x080923b3 }],
  },
  {
    target: 'tick_update',
    maxDirectCallers: 0,
    expected: [{ caller: 'heartbeat', site: 0x080633ba }],
  },
]);

const CAMERA_FUNCTION_SPECS = Object.freeze([
  {
    id: 'registrar',
    address: 0x00401260,
    bytes: 24,
    sha256: 'b2f6df9d506d0f169aa7326d3e61aee484317183f36c2ce874d0d0270558f0e9',
  },
  {
    id: 'accumulator_ctor',
    address: 0x005aa510,
    bytes: 44,
    sha256: 'e8f6288ffe2b1b331b05226d8366d42e759a3ec2bc7689d158b1aab0bcff605a',
  },
  {
    id: 'accumulator_base_ctor',
    address: 0x005a9e30,
    bytes: 97,
    sha256: 'c9b18f0413793e098baf7edc6b5ce9828f6df30f75356768fc07de317aa65381',
  },
  {
    id: 'sorter_ctor',
    address: 0x005ccac0,
    bytes: 58,
    sha256: '8d2c50439ced4e102102ac43cd266dc74716ae441a328ee1ef8b579690be9cf8',
  },
  {
    id: 'collect',
    address: 0x0043bb40,
    bytes: 276,
    sha256: 'c3426762b66839b09416ddf4ac2032609a75505623ac699442219b8ef29e7ff1',
  },
  {
    id: 'commit',
    address: 0x005aa050,
    bytes: 297,
    sha256: 'cc92367ca63c24958871c7faed283ffedd653751904edddcaeac384c96a710e6',
  },
  {
    id: 'handoff',
    address: 0x005cb3c0,
    bytes: 271,
    sha256: 'b8c94d0474159cb0c1f1279c37be005205132ea64ac8069998ef89c6fe84f665',
  },
  {
    id: 'sorter_sort',
    address: 0x005ccba0,
    bytes: 510,
    sha256: '3c1a25f6b6bb228c8e09cde2d0c2fcb6682ebc2e92568cbe979e47db0cc0e06c',
  },
  {
    id: 'project_aabb',
    address: 0x005a7be0,
    bytes: 1_831,
    sha256: 'f15346b34db97b1c4aeb5d1f365746f7d49edc23788212d658c091ba3077589a',
  },
  {
    id: 'final_comparator',
    address: 0x005cd110,
    bytes: 327,
    sha256: '09dd70bfb0563d07f4809bc9034155ea02532ce09d96b3d318426f46b4baa3c0',
  },
  {
    id: 'final_group_sort',
    address: 0x005cd080,
    bytes: 141,
    sha256: '6cde206504bf33b814c626bdf788df30add195c58b97a5bbf7e07d5bc0f329eb',
  },
  {
    id: 'sorter_reset',
    address: 0x005ccda0,
    bytes: 8,
    sha256: '36acd39b732ce6c7bb5fb1585047e27f97f5fb040dec3e2dd6156638bf9166ac',
  },
  {
    id: 'sorter_next',
    address: 0x005ccdb0,
    bytes: 23,
    sha256: '7ff1e3de7c39acc6b7722d2822700ce4c3a4150a7eebf1f560eb009ef72a5451',
  },
  {
    id: 'sorter_release',
    address: 0x005ccdd0,
    bytes: 49,
    sha256: '3757c341fdf9f9aa52b71cd4fa688c74f2e5d7e9536ff1051fddd0d069fc6707',
  },
  {
    id: 'z_sort',
    address: 0x005cd040,
    bytes: 59,
    sha256: 'a9f5a4d035dcfe49a5c8c0687598a611d2cb674542a986dd5afdb7081d9be38e',
  },
  {
    id: 'z_group',
    address: 0x005ccf30,
    bytes: 131,
    sha256: '111ff58dac08f3cb646665f76913ad06428f09e6cbaef972ed287e481cbabf15',
  },
  {
    id: 'y_sort',
    address: 0x005cd000,
    bytes: 59,
    sha256: '374d6d00b3cc61840b8012e304f8cf99ba2e3878eeca38327b17888aa69320ab',
  },
  {
    id: 'y_group',
    address: 0x005ccea0,
    bytes: 131,
    sha256: '9c2dde3672526b3f3a3b9a2091f679050d57d75d10b056c107e436f92254a947',
  },
  {
    id: 'x_sort',
    address: 0x005ccfc0,
    bytes: 59,
    sha256: '577ce683f78ee7bd4110630e0a0260a17fefcbad1f27c821ed0fae7b1e609136',
  },
  {
    id: 'x_group',
    address: 0x005cce10,
    bytes: 131,
    sha256: '7d5da4e77e0a8f72c9a386600fc1719608b42b8c87d4f145c721d3977f2d02e7',
  },
]);

const assertionList = [];
const assertionIds = new Set();

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function byteLength(value) {
  return Buffer.byteLength(value, 'utf8');
}

function lineCount(value) {
  return value.split('\n').length - 1;
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function opcodeHex(value) {
  return `0x${(value & 0xffff).toString(16).padStart(4, '0')}`;
}

function assert(category, id, condition, detail) {
  const passed = Boolean(condition);
  if (assertionIds.has(id)) {
    throw new Error(`duplicate assertion id: ${id}`);
  }
  assertionIds.add(id);
  assertionList.push({ category, id, passed, detail });
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function assertEqual(category, id, actual, expected) {
  assert(
    category,
    id,
    actual === expected,
    `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}

function assertDeepEqual(category, id, actual, expected) {
  assertEqual(category, id, stableJson(actual), stableJson(expected));
}

function manifestFor(relativePath, text) {
  return {
    path: relativePath,
    bytes: byteLength(text),
    lines: lineCount(text),
    sha256: sha256(text),
  };
}

function readIdentity(filePath, spec) {
  assert('inputs', `input_exists_${spec.id}`, fs.existsSync(filePath), filePath);
  const bytes = fs.readFileSync(filePath);
  const digest = sha256(bytes);
  assertEqual('inputs', `input_bytes_${spec.id}`, bytes.length, spec.bytes);
  assertEqual('inputs', `input_sha256_${spec.id}`, digest, spec.sha256);
  return {
    identity: {
      id: spec.id,
      role: spec.role,
      path: spec.logicalPath,
      bytes: bytes.length,
      sha256: digest,
    },
    bytes,
  };
}

function readDependency(relativePath, spec, parseJson = true) {
  const dependencyPath = path.join(repoRoot, relativePath);
  assert(
    'inputs',
    `dependency_exists_${spec.id}`,
    fs.existsSync(dependencyPath),
    dependencyPath,
  );
  const bytes = fs.readFileSync(dependencyPath);
  const digest = sha256(bytes);
  if (spec.bytes !== undefined) {
    assertEqual('inputs', `dependency_bytes_${spec.id}`, bytes.length, spec.bytes);
  }
  if (spec.sha256 !== undefined) {
    assertEqual('inputs', `dependency_sha256_${spec.id}`, digest, spec.sha256);
  }
  if (parseJson) JSON.parse(bytes.toString('utf8'));
  return {
    identity: {
      id: spec.id,
      path: relativePath,
      bytes: bytes.length,
      sha256: digest,
      pinned: spec.sha256 !== undefined,
    },
    bytes,
  };
}

function readCString(buffer, start) {
  const end = buffer.indexOf(0, start);
  return buffer.subarray(start, end === -1 ? buffer.length : end).toString('latin1');
}

const zonedResult = readIdentity(zonedPath, INPUT_SPECS.zoned);
const gamedResult = readIdentity(gamedPath, INPUT_SPECS.gamed);
const accountdResult = readIdentity(accountdPath, INPUT_SPECS.accountd);
const muxResult = readIdentity(muxPath, INPUT_SPECS.mux);
const clientResult = readIdentity(clientPath, INPUT_SPECS.client);
const environmentResult = readIdentity(
  path.join(importsDirectory, 'gayax-environment.json'),
  INPUT_SPECS.environment,
);
const objectsResult = readIdentity(
  path.join(importsDirectory, 'gayax-objects.json'),
  INPUT_SPECS.objects,
);
const contentResult = readIdentity(
  path.join(importsDirectory, 'gayax-content.json'),
  INPUT_SPECS.content,
);
const clientMapResult = readIdentity(
  path.join(importsDirectory, 'gayax-client-map.json'),
  INPUT_SPECS.clientMap,
);
const tobjectsResult = readIdentity(
  path.join(importsDirectory, 'gayax-tobjects.json'),
  INPUT_SPECS.tobjects,
);
const specialsTextResult = readIdentity(specialsTextPath, INPUT_SPECS.specialsText);

const e95Result = readDependency(
  E95_HANDLER_MATRIX_SPEC.logicalPath,
  E95_HANDLER_MATRIX_SPEC,
);
const patrolNodesExtractorResult = readDependency(
  'gayax-web/scripts/import-gayax-patrol-nodes.js',
  { id: 'patrol_nodes_extractor_module' },
  false,
);
const legacyMysqlParserResult = readDependency(
  'gayax-web/scripts/legacy-mysql.js',
  { id: 'legacy_mysql_parser_module' },
  false,
);

const environmentArchive = JSON.parse(environmentResult.bytes.toString('utf8'));
const objectsArchive = JSON.parse(objectsResult.bytes.toString('utf8'));
const contentArchive = JSON.parse(contentResult.bytes.toString('utf8'));
const clientMapArchive = JSON.parse(clientMapResult.bytes.toString('utf8'));
const tobjectsArchive = JSON.parse(tobjectsResult.bytes.toString('utf8'));
const e95HandlerMatrix = JSON.parse(e95Result.bytes.toString('utf8'));

function parseElf32(buffer, id) {
  assert(
    'elf-structure',
    `${id}_elf32_header`,
    buffer.length >= 52 &&
      buffer.subarray(0, 4).toString('hex') === '7f454c46' &&
      buffer.readUInt8(4) === 1 &&
      buffer.readUInt8(5) === 1 &&
      buffer.readUInt16LE(18) === 3,
    'ELF32 LE EM_386',
  );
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
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      index,
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
      name: '',
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNameTable.fileOffset + section.nameOffset;
    section.name = readCString(buffer, start);
  }
  function sectionByName(name) {
    return sections.find((section) => section.name === name) ?? null;
  }
  function parseSymbolTable(section) {
    if (!section) return { section: null, entries: [] };
    const stringTable = sections[section.link];
    const entries = [];
    for (
      let offset = section.fileOffset;
      offset + 16 <= section.fileOffset + section.size;
      offset += section.entrySize
    ) {
      const nameOffset = buffer.readUInt32LE(offset);
      const nameStart = stringTable.fileOffset + nameOffset;
      const name = readCString(buffer, nameStart);
      const info = buffer.readUInt8(offset + 12);
      entries.push({
        index: Math.floor((offset - section.fileOffset) / section.entrySize),
        name,
        value: buffer.readUInt32LE(offset + 4),
        size: buffer.readUInt32LE(offset + 8),
        bind: info >>> 4,
        type: info & 0x0f,
        other: buffer.readUInt8(offset + 13),
        sectionIndex: buffer.readUInt16LE(offset + 14),
      });
    }
    return { section, entries };
  }
  const symtab = parseSymbolTable(sectionByName('.symtab'));
  const dynsym = parseSymbolTable(sectionByName('.dynsym'));
  const functions = symtab.entries
    .filter(
      (symbol) =>
        symbol.type === 2 &&
        symbol.value !== 0 &&
        symbol.size > 0 &&
        symbol.sectionIndex !== 0,
    )
    .sort((left, right) => left.value - right.value);
  const textSection = sectionByName('.text');
  assert('elf-structure', `${id}_has_text_section`, textSection !== null, id);
  assert(
    'elf-structure',
    `${id}_has_symtab`,
    symtab.section !== null,
    `${symtab.entries.length} entries`,
  );
  const execSections = sections.filter(
    (section) => (section.flags & 0x4) !== 0 && section.type !== 8 && section.size > 0,
  );
  const nonNobitsSections = sections.filter(
    (section) => section.type !== 8 && section.size > 0 && section.name.length > 0,
  );
  for (const section of nonNobitsSections) {
    assert(
      'elf-structure',
      `${id}_section_bounds_${section.index}`,
      section.fileOffset + section.size <= buffer.length,
      `${section.name} ${section.fileOffset}+${section.size}`,
    );
  }
  function virtualToFileOffset(address, size = 1) {
    const segment = segments.find(
      (candidate) =>
        candidate.type === 1 &&
        address >= candidate.virtualAddress &&
        address + size <= candidate.virtualAddress + candidate.fileSize,
    );
    return segment
      ? segment.fileOffset + (address - segment.virtualAddress)
      : -1;
  }
  function readVirtual(address, size, assertionId) {
    const offset = virtualToFileOffset(address, size);
    assert(
      'elf-structure',
      assertionId,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }
  function uniqueSymbol(name) {
    const matches = symtab.entries.filter((symbol) => symbol.name === name);
    assert(
      'elf-structure',
      `${id}_unique_symbol_${name}`,
      matches.length === 1,
      `${matches.length}`,
    );
    return matches[0];
  }
  return {
    id,
    buffer,
    programHeaderCount,
    sectionHeaderCount,
    segments,
    sections,
    symtab,
    dynsym,
    functions,
    textSection,
    execSections,
    nonNobitsSections,
    virtualToFileOffset,
    readVirtual,
    uniqueSymbol,
  };
}

const elfResults = {
  zoned: parseElf32(zonedResult.bytes, 'zoned'),
  gamed: parseElf32(gamedResult.bytes, 'gamed'),
  accountd: parseElf32(accountdResult.bytes, 'accountd'),
  mux: parseElf32(muxResult.bytes, 'mux'),
};
const zonedElf = elfResults.zoned;
assertEqual('elf-structure', 'zoned_text_address', zonedElf.textSection.address, 0x0804a250);
assertEqual('elf-structure', 'zoned_text_file_offset', zonedElf.textSection.fileOffset, 0x2250);
assertEqual('elf-structure', 'zoned_text_size', zonedElf.textSection.size, 1_004_384);
assertEqual(
  'elf-structure',
  'zoned_program_header_count',
  zonedElf.programHeaderCount,
  6,
);
assertEqual(
  'elf-structure',
  'zoned_section_header_count',
  zonedElf.sectionHeaderCount,
  29,
);
for (const id of ['zoned', 'gamed', 'accountd']) {
  const elf = elfResults[id];
  assert(
    'elf-structure',
    `${id}_has_dynsym_and_relocs`,
    elf.sections.some((section) => section.name === '.dynsym') &&
      elf.sections.some((section) => section.name === '.rel.dyn') &&
      elf.sections.some((section) => section.name === '.rel.plt'),
    id,
  );
}
const muxElf = elfResults.mux;
assert(
  'elf-structure',
  'mux_without_dynsym_and_relocs',
  !muxElf.sections.some((section) => section.name === '.dynsym') &&
    !muxElf.sections.some((section) => section.name === '.rel.dyn') &&
    !muxElf.sections.some((section) => section.name === '.rel.plt'),
  'mux ELF has only .symtab and no dynamic relocation tables',
);

function parseClientPe(buffer) {
  assert('client-pe', 'client_mz', buffer.readUInt16LE(0) === 0x5a4d, 'MZ');
  const peOffset = buffer.readUInt32LE(0x3c);
  assertEqual(
    'client-pe',
    'client_pe_signature',
    buffer.subarray(peOffset, peOffset + 4).toString('latin1'),
    'PE\0\0',
  );
  const coffOffset = peOffset + 4;
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const optionalOffset = coffOffset + 20;
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  assertEqual('client-pe', 'client_machine_i386', buffer.readUInt16LE(coffOffset), 0x014c);
  assertEqual('client-pe', 'client_pe32_magic', buffer.readUInt16LE(optionalOffset), 0x10b);
  assertEqual('client-pe', 'client_image_base', imageBase, 0x00400000);
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = optionalOffset + optionalHeaderSize + index * 40;
    sections.push({
      name: buffer.subarray(offset, offset + 8).toString('latin1').replace(/\0+$/, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  assertDeepEqual('client-pe', 'client_sections', sections, [
    {
      name: '.text',
      virtualSize: 2_541_922,
      virtualAddress: 0x1000,
      rawSize: 2_543_616,
      rawOffset: 0x1000,
    },
    {
      name: '.rdata',
      virtualSize: 1_576_578,
      virtualAddress: 0x26e000,
      rawSize: 1_576_960,
      rawOffset: 0x26e000,
    },
    {
      name: '.data',
      virtualSize: 870_676,
      virtualAddress: 0x3ef000,
      rawSize: 155_648,
      rawOffset: 0x3ef000,
    },
    {
      name: '.data1',
      virtualSize: 2_336,
      virtualAddress: 0x4c4000,
      rawSize: 4_096,
      rawOffset: 0x415000,
    },
    {
      name: '.rsrc',
      virtualSize: 53_112,
      virtualAddress: 0x4c5000,
      rawSize: 53_248,
      rawOffset: 0x416000,
    },
  ]);
  function virtualToFileOffset(address, size = 1) {
    const relativeAddress = address - imageBase;
    const section = sections.find(
      (candidate) =>
        relativeAddress >= candidate.virtualAddress &&
        relativeAddress + size <= candidate.virtualAddress + candidate.rawSize,
    );
    return section
      ? section.rawOffset + relativeAddress - section.virtualAddress
      : -1;
  }
  function readVirtual(address, size, assertionId) {
    const offset = virtualToFileOffset(address, size);
    assert(
      'client-pe',
      assertionId,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }
  return {
    sectionCount,
    imageBase,
    sections,
    virtualToFileOffset,
    readVirtual,
  };
}

const clientPe = parseClientPe(clientResult.bytes);

function assertBytesAt(category, id, reader, address, expectedHex) {
  const expected = Buffer.from(expectedHex, 'hex');
  const bytes = reader.readVirtual(address, expected.length, `${id}_span`);
  assert(
    category,
    id,
    bytes.equals(expected),
    `${hex(address)}: ${bytes.toString('hex')} == ${expectedHex}`,
  );
  return { address: hex(address), bytes: bytes.toString('hex') };
}

function assertDirectCall(category, id, elf, site, target, opcode = 0xe8) {
  const bytes = elf.readVirtual(site, 5, `direct_call_${id}`);
  const actualTarget = (site + 5 + bytes.readInt32LE(1)) >>> 0;
  assert(
    category,
    `${id}_opcode`,
    bytes[0] === opcode,
    `${bytes.toString('hex')}`,
  );
  assertEqual(category, `${id}_target`, actualTarget, target);
  return {
    site: hex(site),
    target: hex(target),
    bytes: bytes.toString('hex'),
  };
}

function findDirectCallSitesInSpan(bytes, baseAddress, targetAddress) {
  const sites = [];
  for (let index = 0; index + 5 <= bytes.length; index += 1) {
    if (bytes[index] !== 0xe8) continue;
    const site = (baseAddress + index) >>> 0;
    const target = (site + 5 + bytes.readInt32LE(index + 1)) >>> 0;
    if (target !== targetAddress) continue;
    sites.push({
      site: hex(site),
      target: hex(target),
      bytes: bytes.subarray(index, index + 5).toString('hex'),
    });
  }
  return sites;
}

function resolveFunctionAt(elf, address) {
  let match = null;
  for (const symbol of elf.functions) {
    if (symbol.value <= address && address < symbol.value + symbol.size) {
      match = symbol;
    }
    if (symbol.value > address) break;
  }
  return match;
}

function findDirectCallers(elf, targetAddress) {
  const callers = [];
  for (const section of elf.execSections) {
    const bytes = elf.buffer.subarray(
      section.fileOffset,
      section.fileOffset + section.size,
    );
    for (let index = 0; index + 5 <= bytes.length; index += 1) {
      if (bytes[index] !== 0xe8) continue;
      const site = (section.address + index) >>> 0;
      const target = (site + 5 + bytes.readInt32LE(index + 1)) >>> 0;
      if (target !== targetAddress) continue;
      const caller = resolveFunctionAt(elf, site);
      callers.push({
        caller: caller?.name ?? null,
        site: hex(site),
        target: hex(target),
        bytes: bytes.subarray(index, index + 5).toString('hex'),
      });
    }
  }
  return callers.sort((left, right) => left.site.localeCompare(right.site));
}

function countLittleEndianVa(bytes, address) {
  const needle = Buffer.alloc(4);
  needle.writeUInt32LE(address >>> 0, 0);
  const occurrences = [];
  let from = 0;
  while ((from = bytes.indexOf(needle, from)) !== -1) {
    occurrences.push(from);
    from += 1;
  }
  return occurrences;
}

function scanExecRel32Targets(elf, targetAddress) {
  const matches = [];
  for (const section of elf.execSections) {
    const bytes = elf.buffer.subarray(
      section.fileOffset,
      section.fileOffset + section.size,
    );
    for (let index = 0; index + 5 <= bytes.length; index += 1) {
      if (bytes[index] !== 0xe8 && bytes[index] !== 0xe9) continue;
      const site = (section.address + index) >>> 0;
      const target = (site + 5 + bytes.readInt32LE(index + 1)) >>> 0;
      if (target !== targetAddress) continue;
      matches.push({
        section: section.name,
        opcode: bytes[index] === 0xe8 ? 'call' : 'jmp',
        site: hex(site),
        target: hex(target),
        bytes: bytes.subarray(index, index + 5).toString('hex'),
      });
    }
  }
  return matches;
}

function scanAbsoluteVaBySection(elf, targetAddress) {
  const bySection = {};
  for (const section of elf.nonNobitsSections) {
    const bytes = elf.buffer.subarray(
      section.fileOffset,
      section.fileOffset + section.size,
    );
    const occurrences = countLittleEndianVa(bytes, targetAddress);
    if (occurrences.length > 0) {
      bySection[section.name] = {
        count: occurrences.length,
        addresses: occurrences.map((offset) =>
          hex((section.address + offset) >>> 0),
        ),
      };
    }
  }
  return bySection;
}

function scanRelocations(elf, targetName, targetAddress) {
  const matches = [];
  for (const name of ['.rel.dyn', '.rel.plt']) {
    const section = elf.sections.find((candidate) => candidate.name === name);
    if (!section) continue;
    for (
      let offset = section.fileOffset;
      offset + 8 <= section.fileOffset + section.size;
      offset += section.entrySize || 8
    ) {
      const relocationOffset = elf.buffer.readUInt32LE(offset);
      const relocationInfo = elf.buffer.readUInt32LE(offset + 4);
      const symbolIndex = relocationInfo >>> 8;
      const symbol = elf.dynsym.entries[symbolIndex] ?? null;
      const slotOffset = elf.virtualToFileOffset(relocationOffset, 4);
      const slotValue =
        slotOffset >= 0 && slotOffset + 4 <= elf.buffer.length
          ? elf.buffer.readUInt32LE(slotOffset)
          : null;
      if (
        symbol?.name === targetName ||
        symbol?.value === targetAddress ||
        slotValue === targetAddress
      ) {
        matches.push({
          section: name,
          relocationOffset: hex(relocationOffset),
          symbolIndex,
          symbolName: symbol?.name ?? null,
          slotValue: slotValue === null ? null : hex(slotValue),
        });
      }
    }
  }
  return matches;
}

const binaryStructure = {
  serverElves: Object.fromEntries(
    Object.entries(elfResults).map(([id, elf]) => {
      const identity =
        id === 'zoned'
          ? INPUT_SPECS.zoned
          : id === 'gamed'
            ? INPUT_SPECS.gamed
            : id === 'accountd'
              ? INPUT_SPECS.accountd
              : INPUT_SPECS.mux;
      return [
        id,
        {
          bytes: elf.buffer.length,
          sha256: sha256(elf.buffer),
          logicalPath: identity.logicalPath,
          programHeaders: elf.programHeaderCount,
          sectionHeaders: elf.sectionHeaderCount,
          symtabEntries: elf.symtab.entries.length,
          dynsymEntries: elf.dynsym.entries.length,
          text: {
            address: hex(elf.textSection.address),
            fileOffset: hex(elf.textSection.fileOffset, 6),
            bytes: elf.textSection.size,
            sha256: sha256(
              elf.buffer.subarray(
                elf.textSection.fileOffset,
                elf.textSection.fileOffset + elf.textSection.size,
              ),
            ),
          },
          executableSections: elf.execSections.map((section) => section.name),
          missingDynamicSections: ['.dynsym', '.rel.dyn', '.rel.plt'].filter(
            (name) => !elf.sections.some((section) => section.name === name),
          ),
        },
      ];
    }),
  ),
  clientPe: {
    bytes: clientResult.bytes.length,
    sha256: sha256(clientResult.bytes),
    logicalPath: INPUT_SPECS.client.logicalPath,
    machine: 'i386',
    imageBase: hex(clientPe.imageBase),
    sections: clientPe.sections,
  },
};

const zonedFunctionEvidence = {};
const zonedFunctionVectors = new Map();
for (const spec of ZONED_FUNCTION_SPECS) {
  const symbol = zonedElf.uniqueSymbol(spec.name);
  assertEqual(
    'zoned-functions',
    `symbol_address_${spec.name}`,
    symbol.value,
    spec.address,
  );
  assertEqual(
    'zoned-functions',
    `symbol_bytes_${spec.name}`,
    symbol.size,
    spec.bytes,
  );
  assertEqual('zoned-functions', `symbol_bind_${spec.name}`, symbol.bind, 1);
  assertEqual('zoned-functions', `symbol_type_${spec.name}`, symbol.type, 2);
  assertEqual(
    'zoned-functions',
    `symbol_section_${spec.name}`,
    symbol.sectionIndex,
    12,
  );
  const bytes = zonedElf.readVirtual(symbol.value, symbol.size, `span_${spec.name}`);
  const digest = sha256(bytes);
  assertEqual('zoned-functions', `symbol_sha256_${spec.name}`, digest, spec.sha256);
  zonedFunctionVectors.set(spec.name, {
    address: symbol.value,
    bytes,
    sha256: digest,
  });
  zonedFunctionEvidence[spec.name] = {
    symbol: spec.name,
    address: hex(symbol.value),
    bytes: symbol.size,
    entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    spanSha256: digest,
    symbolBinding: symbol.bind,
    symbolType: symbol.type,
    symbolSectionIndex: symbol.sectionIndex,
  };
}

const doorCalls = {
  interpretSingleToDoUpChangeTarget: [
    ...findDirectCallSitesInSpan(
      zonedFunctionVectors.get('interpret_single').bytes,
      0x08068820,
      0x0806aea8,
    ),
  ],
  doUpChangeTargetToChangeStatus: [
    ...findDirectCallSitesInSpan(
      zonedFunctionVectors.get('DoUpChangeTarget').bytes,
      0x0806aea8,
      0x080f9f88,
    ),
  ],
};
assertEqual(
  'door-callgraph',
  'interpret_single_DoUpChangeTarget_call_count',
  doorCalls.interpretSingleToDoUpChangeTarget.length,
  1,
);
assertDeepEqual(
  'door-callgraph',
  'interpret_single_DoUpChangeTarget_call',
  doorCalls.interpretSingleToDoUpChangeTarget[0],
  {
    site: '0x08069971',
    target: '0x0806aea8',
    bytes: 'e832150000',
  },
);
assertEqual(
  'door-callgraph',
  'DoUpChangeTarget_change_status_call_count',
  doorCalls.doUpChangeTargetToChangeStatus.length,
  1,
);
assertDeepEqual(
  'door-callgraph',
  'DoUpChangeTarget_change_status_call',
  doorCalls.doUpChangeTargetToChangeStatus[0],
  {
    site: '0x0806b03f',
    target: '0x080f9f88',
    bytes: 'e844ef0800',
  },
);

const doorCallEvidence = [
  assertDirectCall(
    'door-callgraph',
    'interpret_single_call_DoUpChangeTarget',
    zonedElf,
    0x08069971,
    0x0806aea8,
  ),
  assertDirectCall(
    'door-callgraph',
    'DoUpChangeTarget_call_change_status',
    zonedElf,
    0x0806b03f,
    0x080f9f88,
  ),
  assertDirectCall(
    'door-callgraph',
    'change_status_call_time',
    zonedElf,
    0x080f9fc7,
    0x08049dc0,
  ),
  assertDirectCall(
    'door-callgraph',
    'change_status_call_dirty',
    zonedElf,
    0x080fa01f,
    0x080b4660,
  ),
  assertDirectCall(
    'door-callgraph',
    'change_status_call_hint',
    zonedElf,
    0x080fa02d,
    0x080b5680,
  ),
  assertDirectCall(
    'door-callgraph',
    'tick_door_call_dirty',
    zonedElf,
    0x0806217a,
    0x080b4660,
  ),
  assertDirectCall(
    'door-callgraph',
    'tick_door_call_hint',
    zonedElf,
    0x08062188,
    0x080b5680,
  ),
];

const doorAnchors = {
  doUpChangeTargetState200Read: assertBytesAt(
    'door-anchors',
    'doUpChangeTarget_state200_and',
    zonedElf,
    0x0806af07,
    '8b80700100002500020000',
  ),
  doUpChangeTargetTypeGuard: assertBytesAt(
    'door-anchors',
    'doUpChangeTarget_target_type_guard',
    zonedElf,
    0x0806b027,
    '8b45f0668b400425feff00006683f810750e',
  ),
  changeStatusCategory11: assertBytesAt(
    'door-anchors',
    'change_status_category11',
    zonedElf,
    0x080f9fd2,
    '668378060b',
  ),
  changeStatusCmp100: assertBytesAt(
    'door-anchors',
    'change_status_cmp100',
    zonedElf,
    0x080f9fdc,
    '81b87001000000010000',
  ),
  changeStatusWrite200: assertBytesAt(
    'door-anchors',
    'change_status_write200',
    zonedElf,
    0x080f9feb,
    'c7807001000000020000',
  ),
  changeStatusTimestampCopy: assertBytesAt(
    'door-anchors',
    'change_status_timestamp_copy',
    zonedElf,
    0x080fa004,
    '89422c',
  ),
  changeStatusWrite100: assertBytesAt(
    'door-anchors',
    'change_status_write100',
    zonedElf,
    0x080fa00f,
    'c7807001000000010000',
  ),
  tickDoorCategory11: assertBytesAt(
    'door-anchors',
    'tick_door_category11',
    zonedElf,
    0x0806211b,
    '8078160b',
  ),
  tickDoorCmp200: assertBytesAt(
    'door-anchors',
    'tick_door_cmp200',
    zonedElf,
    0x08062143,
    '81b87001000000020000',
  ),
  tickDoorTimestamp: assertBytesAt(
    'door-anchors',
    'tick_door_timestamp',
    zonedElf,
    0x08062153,
    '8b45fc8b502c8b450829d0',
  ),
  tickDoorStrictNineSeconds: assertBytesAt(
    'door-anchors',
    'tick_door_gt9',
    zonedElf,
    0x0806215e,
    '83f8090f8e3f010000',
  ),
  tickDoorWrite100: assertBytesAt(
    'door-anchors',
    'tick_door_write100',
    zonedElf,
    0x0806216a,
    'c7807001000000010000',
  ),
};

function buildState170Patterns() {
  const patterns = [];
  const baseRegisters = [
    { name: 'eax', modrmOffset: 0, sib: false },
    { name: 'ecx', modrmOffset: 1, sib: false },
    { name: 'edx', modrmOffset: 2, sib: false },
    { name: 'ebx', modrmOffset: 3, sib: false },
    { name: 'esp', modrmOffset: 4, sib: true },
    { name: 'ebp', modrmOffset: 5, sib: false },
    { name: 'esi', modrmOffset: 6, sib: false },
    { name: 'edi', modrmOffset: 7, sib: false },
  ];
  for (const [opcode, kind, reg] of [
    [0x81, 'cmp', 7],
    [0xc7, 'mov', 0],
  ]) {
    for (const value of [0x100, 0x200]) {
      for (const base of baseRegisters) {
        const bytes = [
          opcode,
          0x80 | (reg << 3) | base.modrmOffset,
          ...(base.sib ? [0x24] : []),
          0x70,
          0x01,
          0x00,
          0x00,
          value & 0xff,
          (value >>> 8) & 0xff,
          0x00,
          0x00,
        ];
        patterns.push({
          kind,
          value: `0x${value.toString(16)}`,
          base: base.name,
          bytes: Buffer.from(bytes),
        });
      }
    }
  }
  return patterns;
}

function scanState170Patterns(elves, patterns) {
  const matches = [];
  for (const [elfId, elf] of Object.entries(elves)) {
    for (const section of elf.execSections) {
      const bytes = elf.buffer.subarray(
        section.fileOffset,
        section.fileOffset + section.size,
      );
      for (let index = 0; index < bytes.length; index += 1) {
        for (const pattern of patterns) {
          if (
            index + pattern.bytes.length <= bytes.length &&
            bytes.subarray(index, index + pattern.bytes.length).equals(pattern.bytes)
          ) {
            matches.push({
              elf: elfId,
              section: section.name,
              address: (section.address + index) >>> 0,
              kind: pattern.kind,
              value: pattern.value,
              base: pattern.base,
              bytes: pattern.bytes.toString('hex'),
            });
          }
        }
      }
    }
  }
  return matches.sort(
    (left, right) =>
      left.kind.localeCompare(right.kind) ||
      left.value.localeCompare(right.value) ||
      left.address - right.address,
  );
}

function scanState170Mask200(elves) {
  const matches = [];
  const modrmBases = [
    [0, 'eax', 0x80],
    [1, 'ecx', 0x81],
    [2, 'edx', 0x82],
    [3, 'ebx', 0x83],
    [5, 'ebp', 0x85],
    [6, 'esi', 0x86],
    [7, 'edi', 0x87],
  ];
  for (const [elfId, elf] of Object.entries(elves)) {
    for (const section of elf.execSections) {
      const bytes = elf.buffer.subarray(
        section.fileOffset,
        section.fileOffset + section.size,
      );
      for (let index = 0; index + 11 <= bytes.length; index += 1) {
        if (bytes[index] !== 0x8b) continue;
        const modrm = bytes[index + 1];
        const base = modrmBases.find((entry) => entry[2] === modrm);
        if (!base) continue;
        if (
          bytes.readUInt32LE(index + 2) === 0x170 &&
          bytes[index + 6] === 0x25 &&
          bytes.readUInt32LE(index + 7) === 0x200
        ) {
          matches.push({
            elf: elfId,
            section: section.name,
            address: (section.address + index) >>> 0,
            modrm: `0x${modrm.toString(16)}`,
            base: base[1],
            bytes: bytes.subarray(index, index + 11).toString('hex'),
          });
        }
      }
    }
  }
  return matches.sort((left, right) => left.address - right.address);
}

const state170PatternMatches = scanState170Patterns(elfResults, buildState170Patterns());
const state170Groups = {
  cmp200: state170PatternMatches
    .filter((match) => match.kind === 'cmp' && match.value === '0x200')
    .map((match) => ({ address: hex(match.address), elf: match.elf, section: match.section })),
  cmp100: state170PatternMatches
    .filter((match) => match.kind === 'cmp' && match.value === '0x100')
    .map((match) => ({ address: hex(match.address), elf: match.elf, section: match.section })),
  mov200: state170PatternMatches
    .filter((match) => match.kind === 'mov' && match.value === '0x200')
    .map((match) => ({ address: hex(match.address), elf: match.elf, section: match.section })),
  mov100: state170PatternMatches
    .filter((match) => match.kind === 'mov' && match.value === '0x100')
    .map((match) => ({ address: hex(match.address), elf: match.elf, section: match.section })),
};
assertDeepEqual('door-census', 'state170_cmp200_instances', state170Groups.cmp200, [
  { address: '0x08062143', elf: 'zoned', section: '.text' },
]);
assertDeepEqual('door-census', 'state170_cmp100_instances', state170Groups.cmp100, [
  { address: '0x080f9fdc', elf: 'zoned', section: '.text' },
]);
assertDeepEqual('door-census', 'state170_mov200_instances', state170Groups.mov200, [
  { address: '0x080f9feb', elf: 'zoned', section: '.text' },
]);
assertDeepEqual('door-census', 'state170_mov100_instances', state170Groups.mov100, [
  { address: '0x0806216a', elf: 'zoned', section: '.text' },
  { address: '0x080fa00f', elf: 'zoned', section: '.text' },
]);

const state170Mask200Matches = scanState170Mask200(elfResults);
assertEqual(
  'door-census',
  'state170_mask200_total',
  state170Mask200Matches.length,
  462,
);
assertEqual(
  'door-census',
  'state170_mask200_zoned_only',
  state170Mask200Matches.every((match) => match.elf === 'zoned'),
  true,
);
assertDeepEqual(
  'door-census',
  'state170_mask200_modrm_counts',
  {
    '0x80': state170Mask200Matches.filter((match) => match.modrm === '0x80').length,
    '0x82': state170Mask200Matches.filter((match) => match.modrm === '0x82').length,
    other: state170Mask200Matches.filter(
      (match) => !['0x80', '0x82'].includes(match.modrm),
    ).length,
  },
  { '0x80': 460, '0x82': 2, other: 0 },
);

const attackableCategoryAnchors = {};
const attackableCategoryExpectedOccurrences = {
  1: 1,
  5: 1,
  6: 1,
  10: 1,
  12: 2,
};
for (const category of [1, 5, 6, 10, 12]) {
  const pattern = `66837806${category.toString(16).padStart(2, '0')}`;
  const bytes = zonedFunctionVectors.get('is_attackable_object').bytes;
  const needle = Buffer.from(pattern, 'hex');
  const addresses = [];
  let from = 0;
  while ((from = bytes.indexOf(needle, from)) !== -1) {
    addresses.push(hex(0x080bae60 + from));
    from += 1;
  }
  attackableCategoryAnchors[category] = {
    pattern,
    occurrences: addresses.length,
    addresses,
  };
  assertEqual(
    'door-attackable',
    `attackable_category_${category}`,
    addresses.length,
    attackableCategoryExpectedOccurrences[category],
  );
}
assertEqual(
  'door-attackable',
  'attackable_category_11_absent',
  zonedFunctionVectors
    .get('is_attackable_object')
    .bytes.includes(Buffer.from('668378060b', 'hex')),
  false,
);
assertBytesAt(
  'door-attackable',
  'attackable_category12_world_gate_and_direct_return',
  zonedElf,
  0x080baec4,
  '837d0800750ab800000000e97d0000008b450c668378060c750ab801000000eb6c',
);
assertBytesAt(
  'door-attackable',
  'attackable_category12_selection_branch',
  zonedElf,
  0x080baeb3,
  '668378060c740a',
);

const e95HandlerMatches = e95HandlerMatrix.handlers.filter(
  (handler) => handler.process === 'zoned' && handler.handler === 'DoUpChangeTarget',
);
assertEqual(
  'e95-link',
  'e95_DoUpChangeTarget_handler_count',
  e95HandlerMatches.length,
  1,
);
const e95DoorHandler = e95HandlerMatches[0];
assertEqual(
  'e95-link',
  'e95_DoUpChangeTarget_address',
  e95DoorHandler.address,
  '0x0806aea8',
);
assertEqual(
  'e95-link',
  'e95_DoUpChangeTarget_size',
  e95DoorHandler.symbolSize,
  811,
);
assertEqual(
  'e95-link',
  'e95_DoUpChangeTarget_sha256',
  e95DoorHandler.spanSha256,
  ZONED_FUNCTION_SPECS.find((spec) => spec.name === 'DoUpChangeTarget').sha256,
);
assertDeepEqual(
  'e95-link',
  'e95_DoUpChangeTarget_opcodes',
  e95DoorHandler.opcodes,
  ['0x8002'],
);

const state170Census = {
  patternMethod:
    'scan all executable sections of zoned/gamed/accountd/mux for cmp/mov dword [base+0x170], 0x100|0x200 across eax..edi addressing forms',
  matches: state170PatternMatches.map((match) => ({
    elf: match.elf,
    section: match.section,
    address: hex(match.address),
    kind: match.kind,
    value: match.value,
    base: match.base,
    bytes: match.bytes,
  })),
  groups: state170Groups,
  mask200PatternCensus: {
    method:
      'scan all executable sections for 8b ModRM 70 01 00 00 25 00 02 00 00 with ModRM in {0x80..0x87}',
    total: state170Mask200Matches.length,
    byModrm: {
      '0x80': state170Mask200Matches.filter((match) => match.modrm === '0x80').length,
      '0x82': state170Mask200Matches.filter((match) => match.modrm === '0x82').length,
    },
    allZoned: state170Mask200Matches.every((match) => match.elf === 'zoned'),
    firstSites: state170Mask200Matches.slice(0, 8).map((match) => ({
      address: hex(match.address),
      modrm: match.modrm,
      base: match.base,
    })),
    knownDoUpChangeTargetSite: '0x0806af07',
  },
};

const doorContract = {
  schema: 'gayax-e107-door-state-chain-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ['RR-07-U09'],
  functions: Object.fromEntries(
    [
      'interpret_single',
      'DoUpChangeTarget',
      'change_object_status_announce',
      'tick_object_door_manage',
      'is_attackable_object',
    ].map((name) => [name, zonedFunctionEvidence[name]]),
  ),
  e95OpcodeBinding: {
    dependency: E95_HANDLER_MATRIX_SPEC.logicalPath,
    process: e95DoorHandler.process,
    handler: e95DoorHandler.handler,
    address: e95DoorHandler.address,
    symbolSize: e95DoorHandler.symbolSize,
    entryFirst16Hex: e95DoorHandler.entryFirst16Hex,
    spanSha256: e95DoorHandler.spanSha256,
    opcode: '0x8002',
  },
  callGraph: {
    interpret_single: {
      toDoUpChangeTarget: doorCalls.interpretSingleToDoUpChangeTarget,
    },
    DoUpChangeTarget: {
      preconditions: [
        'source = find_spawn(u16 packet+8); null => log and return',
        '(source+0x170 & 0x200) != 0 => return',
        'source+0x184 in {4,5,6} => return',
        'packet+10 != 0 => target = find_spawn(u16 packet+10); null => log and return',
        'target raw type bits (target+4 & 0xfffe) == 0x08 => inform_corpse_time',
        'target raw type bits (target+4 & 0xfffe) == 0x10 => call change_object_status_announce(target)',
      ],
      toChangeObjectStatusAnnounce: doorCalls.doUpChangeTargetToChangeStatus,
      directCallEvidence: doorCallEvidence.slice(0, 7),
    },
    change_object_status_announce: {
      stateMachine: [
        'assert spawn raw type bits (spawn+4 & 0xfffe) == 0x10',
        'time(&stackNow)',
        'if category (spawn+6) != 11 => return',
        'if state170 (spawn+0x170) == 0x100: write 0x200; write now to (spawn+0x14)+0x2c',
        'else: write state170 = 0x100',
        'spawn_set_dirty_status(spawn); perform_hint_and_syncs(spawn)',
      ],
      category11Guard: doorAnchors.changeStatusCategory11,
      state100Compare: doorAnchors.changeStatusCmp100,
      uniqueState200Writer: doorAnchors.changeStatusWrite200,
      timestampCopy: doorAnchors.changeStatusTimestampCopy,
      state100Writer: doorAnchors.changeStatusWrite100,
      categoryNon11Exit: '0x080fa035',
    },
    tick_object_door_manage: {
      stateMachine: [
        'walk object list from global 0x083e89dc',
        'object category (object+0x16) == 11 => find_spawn_object and continue only when present',
        'require spawn+0x170 == 0x200',
        'require (now - spawn+0x2c) > 9 seconds (cmp eax,9; jle returns)',
        'write spawn+0x170 = 0x100; spawn_set_dirty_status; perform_hint_and_syncs',
      ],
      category11Guard: doorAnchors.tickDoorCategory11,
      state200Compare: doorAnchors.tickDoorCmp200,
      timestampDifference: doorAnchors.tickDoorTimestamp,
      strictGreaterThanNine: doorAnchors.tickDoorStrictNineSeconds,
      state100Writer: doorAnchors.tickDoorWrite100,
    },
  },
  state170Census,
  attackableObjectCategories: {
    function: 'is_attackable_object',
    acceptedCategories: [1, 5, 6, 10, 12],
    doorCategory11Included: false,
    category12ShortCircuit: 'returns 1 when world argument is nonnull before object/castle/faction guards',
    anchors: attackableCategoryAnchors,
    directWorldGate: {
      address: '0x080baec4',
      bytes: '837d0800750ab800000000e97d0000008b450c668378060c750ab801000000eb6c',
    },
  },
  corrections: [
    'state170=0x200 has exactly one static writer: 0x080f9feb inside change_object_status_announce.',
    'state170=0x100 has exactly two static writers: 0x0806216a and 0x080fa00f.',
    'DoUpChangeTarget reaches change_object_status_announce only after target raw type bits (target+4 & 0xfffe) equal 0x10.',
    'is_attackable_object excludes category 11 doors; its static category set is {1,5,6,10,12}.',
  ],
  boundary: {
    closed: [
      'interpret_single -> DoUpChangeTarget -> change_object_status_announce static calls',
      'category/state/timestamp transitions across all four deployed ELF images',
      '0x8002 handler binding and exact 0x200 writer instance census',
      'door category exclusion in is_attackable_object',
    ],
    open: [
      'runtime actor/request path entering DoUpChangeTarget cannot be derived from the four images alone',
      'Event table is empty, so no live door-event payload was available',
    ],
  },
};

const helperReferenceCensus = {};
for (const helperName of LINKMOB_UNREFERENCED_HELPERS) {
  const spec = ZONED_FUNCTION_SPECS.find((entry) => entry.name === helperName);
  const perElf = {};
  let combinedVaSections = {};
  for (const [elfId, elf] of Object.entries(elfResults)) {
    const symtabMatches = elf.symtab.entries.filter(
      (symbol) => symbol.name === helperName,
    );
    const dynsymMatches = elf.dynsym.entries.filter(
      (symbol) => symbol.name === helperName || symbol.value === spec.address,
    );
    const relocations = scanRelocations(elf, helperName, spec.address);
    const execRel32 = scanExecRel32Targets(elf, spec.address);
    const absoluteVa = scanAbsoluteVaBySection(elf, spec.address);
    for (const [sectionName, entry] of Object.entries(absoluteVa)) {
      combinedVaSections[sectionName] =
        (combinedVaSections[sectionName] ?? 0) + entry.count;
    }
    perElf[elfId] = {
      symtabMatches: symtabMatches.map((symbol) => ({
        bind: symbol.bind,
        type: symbol.type,
        sectionIndex: symbol.sectionIndex,
        address: hex(symbol.value),
        bytes: symbol.size,
      })),
      dynsymMatches,
      relocations,
      execRel32Targets: execRel32,
      absoluteVaBySection: absoluteVa,
    };
  }
  assertEqual(
    'linkmob-references',
    `${helperName}_zoned_symtab_count`,
    perElf.zoned.symtabMatches.length,
    1,
  );
  assertDeepEqual(
    'linkmob-references',
    `${helperName}_zoned_symtab_identity`,
    perElf.zoned.symtabMatches[0],
    {
      bind: 1,
      type: 2,
      sectionIndex: 12,
      address: hex(spec.address),
      bytes: spec.bytes,
    },
  );
  for (const elfId of ['gamed', 'accountd', 'mux']) {
    assertEqual(
      'linkmob-references',
      `${helperName}_${elfId}_symtab_absent`,
      perElf[elfId].symtabMatches.length,
      0,
    );
  }
  for (const [elfId, evidence] of Object.entries(perElf)) {
    assertEqual(
      'linkmob-references',
      `${helperName}_${elfId}_dynsym_absent`,
      evidence.dynsymMatches.length,
      0,
    );
    assertEqual(
      'linkmob-references',
      `${helperName}_${elfId}_relocations_absent`,
      evidence.relocations.length,
      0,
    );
    assertEqual(
      'linkmob-references',
      `${helperName}_${elfId}_exec_rel32_absent`,
      evidence.execRel32Targets.length,
      0,
    );
  }
  assertDeepEqual(
    'linkmob-references',
    `${helperName}_combined_absolute_va_sections`,
    combinedVaSections,
    {
      '.stab': 1,
      '.symtab': 1,
    },
  );
  helperReferenceCensus[helperName] = {
    function: zonedFunctionEvidence[helperName],
    perElf,
    combinedAbsoluteVaSectionCounts: combinedVaSections,
    directOrLiteralReferenceCount: 0,
  };
}

const linkmobCallerCensus = [];
for (const expectation of LINKMOB_CALLER_EXPECTATIONS) {
  const spec = ZONED_FUNCTION_SPECS.find(
    (entry) => entry.name === expectation.target,
  );
  const actual = findDirectCallers(zonedElf, spec.address);
  assertEqual(
    'linkmob-callers',
    `${expectation.target}_direct_caller_count`,
    actual.length,
    expectation.expected.length,
  );
  assertDeepEqual(
    'linkmob-callers',
    `${expectation.target}_direct_callers`,
    actual.map((entry) => ({ caller: entry.caller, site: entry.site })),
    expectation.expected.map((entry) => ({
      caller: entry.caller,
      site: hex(entry.site),
    })),
  );
  for (const [index, entry] of expectation.expected.entries()) {
    const bytes = zonedElf.readVirtual(entry.site, 5, `caller_${expectation.target}_${index}`);
    const target = (entry.site + 5 + bytes.readInt32LE(1)) >>> 0;
    assertEqual(
      'linkmob-callers',
      `${expectation.target}_site_${index}_target`,
      target,
      spec.address,
    );
  }
  linkmobCallerCensus.push({
    target: expectation.target,
    directCallers: actual,
    expectedReachability: expectation.expected.map((entry) => ({
      caller: entry.caller,
      site: hex(entry.site),
    })),
  });
}

for (const helperName of LINKMOB_UNREFERENCED_HELPERS) {
  const spec = ZONED_FUNCTION_SPECS.find((entry) => entry.name === helperName);
  const callers = findDirectCallers(zonedElf, spec.address);
  assertEqual(
    'linkmob-callers',
    `${helperName}_direct_caller_count`,
    callers.length,
    0,
  );
  linkmobCallerCensus.push({
    target: helperName,
    directCallers: callers,
    expectedReachability: [],
  });
}

const linkmobCallgraphContract = {
  schema: 'gayax-e107-linkmob-callgraph-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ['RR-07-U09'],
  functions: Object.fromEntries(
    [
      'heartbeat',
      'tick_update',
      'tick_spawngroup_repop_check',
      'spawn_linkmob_in_group',
      'relocate_linkmob_randomwalk_goal',
      'is_chief_linkmob',
      'get_soldier_linkmob_spawnid',
      'ask_help_linkmob_fellow',
      'propagate_goal_to_soldiers',
      'begin_walk_to_goal_linkmob',
      'begin_walk_to_goal',
      'npc_request_action',
      'perform_idlenpc',
      'idle_npc_hate_aggro',
      'idle_npc_visible_aggro',
    ].map((name) => [name, zonedFunctionEvidence[name]]),
  ),
  exhaustiveReferenceCensus: helperReferenceCensus,
  callerCensus: linkmobCallerCensus,
  provenStaticChains: [
    'heartbeat -> tick_update -> tick_spawngroup_repop_check -> spawn_linkmob_in_group',
    'perform_idlenpc -> idle_npc_hate_aggro -> npc_request_action -> ask_help_linkmob_fellow',
    'perform_idlenpc -> idle_npc_visible_aggro -> npc_request_action -> ask_help_linkmob_fellow',
    'propagate_goal_to_soldiers -> get_soldier_linkmob_spawnid / relocate_linkmob_randomwalk_goal',
    'begin_walk_to_goal_linkmob -> get_soldier_linkmob_spawnid / begin_walk_to_goal',
  ],
  unresolvedHelpers: LINKMOB_UNREFERENCED_HELPERS,
  conclusion: {
    directCallersOfUnresolvedHelpers: 0,
    deployedImageReferenceScope: [
      'all four ELFs: zoned, gamed, accountd, mux',
      '.symtab/.dynsym names and addresses',
      '.rel.dyn/.rel.plt relocation entries and target slots',
      '.init/.plt/.text/.fini E8 rel32 and E9 rel32 targets',
      'all non-NOBITS section 4-byte absolute VA literals',
    ],
    boundary:
      'No direct or literal reference exists in the four deployed images; runtime-indirect invocation cannot be excluded without live instrumentation.',
  },
};

const eventSpecs = Object.entries(EVENT_FILE_SPECS).map(([key, spec]) => ({
  key,
  path: spec.path,
}));
const eventExtraction = extractVmdkFiles(vmdkDirectory, eventSpecs);
assertEqual(
  'event-table',
  'vmdk_descriptor_name',
  eventExtraction.source.descriptorFile.name,
  VMDK_SPEC.name,
);
assertEqual(
  'event-table',
  'vmdk_descriptor_bytes',
  eventExtraction.source.descriptorFile.bytes,
  VMDK_SPEC.bytes,
);
assertEqual(
  'event-table',
  'vmdk_descriptor_sha256',
  eventExtraction.source.descriptorFile.sha256,
  VMDK_SPEC.sha256,
);
const eventFileEvidence = {};
for (const [key, expected] of Object.entries(EVENT_FILE_SPECS)) {
  const file = eventExtraction.files[key];
  assertEqual('event-table', `event_${key}_bytes`, file.buffer.length, expected.bytes);
  assertEqual(
    'event-table',
    `event_${key}_sha256`,
    sha256(file.buffer),
    expected.sha256,
  );
  assertEqual('event-table', `event_${key}_inode`, file.inode, expected.inode);
  eventFileEvidence[key] = {
    path: expected.path,
    inode: file.inode,
    bytes: file.buffer.length,
    sha256: sha256(file.buffer),
  };
}
const eventTable = readLegacyTableBuffers(
  eventExtraction.files.frm.buffer,
  eventExtraction.files.myd.buffer,
);
const expectedEventColumns = [
  'EventID',
  'CauseType',
  'CauseArg1',
  'CauseArg2',
  'EffectType',
  'EffectDelay',
  'EffectArg1',
  'EffectArg2',
  'EffectArg3',
  'ZoneID',
  'CauseArgTime',
];
assertDeepEqual(
  'event-table',
  'event_columns',
  eventTable.columns.map((column) => column.name),
  expectedEventColumns,
);
assertEqual('event-table', 'event_frm_version', eventTable.frmVersion, 9);
assertEqual(
  'event-table',
  'event_mysql_version_id',
  eventTable.mysqlVersionId,
  50015,
);
assertEqual('event-table', 'event_io_size', eventTable.ioSize, 4096);
assertEqual('event-table', 'event_record_length', eventTable.recordLength, 39);
assertEqual(
  'event-table',
  'event_physical_row_count',
  eventTable.physicalRowCount,
  0,
);
assertEqual('event-table', 'event_active_row_count', eventTable.rows.length, 0);

assertEqual(
  'event-table',
  'objects_spawngroup_count',
  objectsArchive.spawnGroups.length,
  32_069,
);
assertEqual(
  'event-table',
  'objects_spawngroup_eventid_zero_count',
  objectsArchive.spawnGroups.filter((row) => Number(row.EventID) !== 0).length,
  0,
);
assertEqual(
  'event-table',
  'content_spawngroup_count',
  contentArchive.spawnGroups.length,
  16_629,
);
assertEqual(
  'event-table',
  'content_spawngroup_eventid_zero_count',
  contentArchive.spawnGroups.filter((row) => Number(row.eventId) !== 0).length,
  0,
);

const failedJoinRows = objectsArchive.objectSpawns
  .filter(
    (row) =>
      row.objectLookupStatus !== 'matched' ||
      row.spawnGroupLookupStatus !== 'matched',
  )
  .map((row) => ({
    ObjectSpawnId: row.ObjectSpawnId,
    SpawnGroupId: row.SpawnGroupId,
    ObjectId: row.ObjectId,
    CastleId: row.CastleId,
    objectLookupStatus: row.objectLookupStatus,
    spawnGroupLookupStatus: row.spawnGroupLookupStatus,
    objectCategory: row.object?.category ?? null,
    objectCategoryLabel: row.object?.categoryLabel ?? null,
    objectModel: row.object?.model ?? null,
  }))
  .sort((left, right) => left.ObjectSpawnId - right.ObjectSpawnId);
assertDeepEqual('event-table', 'failed_join_rows', failedJoinRows, [
  {
    ObjectSpawnId: 520002,
    SpawnGroupId: 5200809,
    ObjectId: 520002,
    CastleId: 0,
    objectLookupStatus: 'matched',
    spawnGroupLookupStatus: 'missing',
    objectCategory: 12,
    objectCategoryLabel: 'barrier',
    objectModel: 1007,
  },
  {
    ObjectSpawnId: 9900000,
    SpawnGroupId: 990000,
    ObjectId: 101,
    CastleId: 0,
    objectLookupStatus: 'missing',
    spawnGroupLookupStatus: 'missing',
    objectCategory: null,
    objectCategoryLabel: null,
    objectModel: null,
  },
]);
assertEqual(
  'event-table',
  'failed_join_missing_object_edges',
  failedJoinRows.filter((row) => row.objectLookupStatus === 'missing').length,
  1,
);
assertEqual(
  'event-table',
  'failed_join_missing_spawngroup_edges',
  failedJoinRows.filter((row) => row.spawnGroupLookupStatus === 'missing').length,
  2,
);

const rawType4BySourceZone = {};
let rawType4Total = 0;
for (const [sourceZoneKey, layout] of Object.entries(
  environmentArchive.rawLayoutsBySourceZone,
)) {
  const fromRecords = layout.records.filter((record) => record.type === 4).length;
  const declared = layout.typeCounts['4'] ?? 0;
  assertEqual(
    'type4-census',
    `raw_type4_count_matches_${sourceZoneKey}`,
    fromRecords,
    declared,
  );
  if (fromRecords > 0) rawType4BySourceZone[sourceZoneKey] = fromRecords;
  rawType4Total += fromRecords;
}
assertEqual('type4-census', 'raw_type4_total', rawType4Total, 1_147);

const modernLayoutKeys = Object.keys(environmentArchive.scatter.layoutsByZone)
  .map(Number)
  .sort((left, right) => left - right);
assertDeepEqual('type4-census', 'modern_zone_ids', modernLayoutKeys, [
  199, 299, 399, 410, 499, 599,
]);
assertDeepEqual(
  'type4-census',
  'client_map_world_base_ids',
  clientMapArchive.summary.worldBaseMapIds,
  ['199', '299', '399', '410', '499', '599'],
);
const modernSourceZoneIds = new Set(
  modernLayoutKeys.flatMap(
    (zoneId) => environmentArchive.scatter.layoutsByZone[String(zoneId)].sourceZoneIds,
  ),
);
const modernRawType4BySourceZone = Object.fromEntries(
  Object.entries(rawType4BySourceZone).filter(([sourceZoneKey]) =>
    modernSourceZoneIds.has(Number(sourceZoneKey)),
  ),
);
const nonModernRawType4BySourceZone = Object.fromEntries(
  Object.entries(rawType4BySourceZone).filter(
    ([sourceZoneKey]) => !modernSourceZoneIds.has(Number(sourceZoneKey)),
  ),
);
const modernRawType4 = Object.values(modernRawType4BySourceZone).reduce(
  (total, count) => total + count,
  0,
);
const nonModernRawType4 = Object.values(nonModernRawType4BySourceZone).reduce(
  (total, count) => total + count,
  0,
);
assertEqual('type4-census', 'modern_raw_type4_total', modernRawType4, 1_083);
assertEqual('type4-census', 'non_modern_raw_type4_total', nonModernRawType4, 64);
assertDeepEqual(
  'type4-census',
  'non_modern_raw_type4_by_source_zone',
  nonModernRawType4BySourceZone,
  {
    '120': 17,
    '121': 24,
    '221': 13,
    '321': 10,
  },
);

const rawRecordMap = new Map();
for (const [sourceZoneKey, layout] of Object.entries(
  environmentArchive.rawLayoutsBySourceZone,
)) {
  for (const record of layout.records) {
    rawRecordMap.set(`${sourceZoneKey}:${record.recordIndex}`, record);
  }
}
const seenCoverageKeys = new Set();
const modernLayouts = [];
const unresolvedType4Rows = [];
let coverageRecordCount = 0;
let modernMappedType4Count = 0;
let modernUnresolvedType4Count = 0;
let modernOutOfBoundsType4Count = 0;
let rawType4FromModernLayouts = 0;

for (const zoneId of modernLayoutKeys) {
  const layout = environmentArchive.scatter.layoutsByZone[String(zoneId)];
  const categories = [
    ['mapped', layout.records],
    ['unresolved-model', layout.unresolvedRecords],
    ['out-of-bounds', layout.outOfBoundsRecords],
  ];
  let mappedType4 = 0;
  let unresolvedType4 = 0;
  let outOfBoundsType4 = 0;
  let layoutType4 = 0;
  for (const [category, records] of categories) {
    for (const record of records) {
      coverageRecordCount += 1;
      const key = `${record.sourceZoneId}:${record.recordIndex}`;
      assert(
        'modern-scatter',
        `coverage_unique_${key}`,
        !seenCoverageKeys.has(key),
        key,
      );
      seenCoverageKeys.add(key);
      assert(
        'modern-scatter',
        `layout_source_contains_${key}`,
        layout.sourceZoneIds.includes(record.sourceZoneId),
        `${record.sourceZoneId} in ${layout.sourceZoneIds.join(',')}`,
      );
      const rawRecord = rawRecordMap.get(key);
      assert(
        'modern-scatter',
        `raw_record_present_${key}`,
        rawRecord !== undefined,
        key,
      );
      assertEqual(
        'modern-scatter',
        `raw_record_type_${key}`,
        rawRecord.type,
        record.type,
      );
      assertEqual(
        'modern-scatter',
        `raw_record_id_${key}`,
        rawRecord.id,
        record.id,
      );
      if (record.type !== 4) continue;
      layoutType4 += 1;
      if (category === 'mapped') mappedType4 += 1;
      if (category === 'unresolved-model') {
        unresolvedType4 += 1;
        unresolvedType4Rows.push({
          modernZoneId: zoneId,
          sourceZoneId: record.sourceZoneId,
          recordIndex: record.recordIndex,
          id: record.id,
          flags: record.flags,
          status: record.status,
        });
      }
      if (category === 'out-of-bounds') outOfBoundsType4 += 1;
    }
  }
  const declaredType4 = layout.rawTypeCounts['4'] ?? 0;
  assertEqual(
    'modern-scatter',
    `layout_raw_type4_${zoneId}`,
    layoutType4,
    declaredType4,
  );
  modernMappedType4Count += mappedType4;
  modernUnresolvedType4Count += unresolvedType4;
  modernOutOfBoundsType4Count += outOfBoundsType4;
  rawType4FromModernLayouts += declaredType4;
  modernLayouts.push({
    modernZoneId: zoneId,
    sourceZoneIds: layout.sourceZoneIds,
    rawType4Count: layoutType4,
    mappedType4Count: mappedType4,
    unresolvedType4Count: unresolvedType4,
    outOfBoundsType4Count: outOfBoundsType4,
    mappedRecordCount: layout.records.length,
    unresolvedRecordCount: layout.unresolvedRecords.length,
    outOfBoundsRecordCount: layout.outOfBoundsRecords.length,
  });
}
assertEqual(
  'modern-scatter',
  'coverage_record_count',
  coverageRecordCount,
  environmentArchive.scatter.summary.sourceRecordCount,
);
assertEqual('modern-scatter', 'coverage_record_count_value', coverageRecordCount, 6_136);
assertEqual(
  'modern-scatter',
  'modern_layout_type4_total',
  rawType4FromModernLayouts,
  1_083,
);
assertEqual(
  'modern-scatter',
  'mapped_type4_total',
  modernMappedType4Count,
  1_075,
);
assertEqual(
  'modern-scatter',
  'unresolved_type4_total',
  modernUnresolvedType4Count,
  8,
);
assertEqual(
  'modern-scatter',
  'out_of_bounds_type4_total',
  modernOutOfBoundsType4Count,
  0,
);
assertDeepEqual(
  'modern-scatter',
  'environment_scatter_summary_type4',
  {
    rawType4Count: environmentArchive.scatter.summary.rawType4Count,
    mappedType4Count: environmentArchive.scatter.summary.mappedType4Count,
    unresolvedType4ReferenceCount:
      environmentArchive.scatter.summary.unresolvedType4ReferenceCount,
    outOfBoundsType4Count: environmentArchive.scatter.summary.outOfBoundsType4Count,
  },
  {
    rawType4Count: 1_083,
    mappedType4Count: 1_075,
    unresolvedType4ReferenceCount: 8,
    outOfBoundsType4Count: 0,
  },
);
unresolvedType4Rows.sort(
  (left, right) =>
    left.modernZoneId - right.modernZoneId ||
    left.sourceZoneId - right.sourceZoneId ||
    left.recordIndex - right.recordIndex,
);
assertDeepEqual(
  'modern-scatter',
  'unresolved_type4_rows',
  unresolvedType4Rows,
  Array.from({ length: 8 }, (_, offset) => ({
    modernZoneId: 199,
    sourceZoneId: 100,
    recordIndex: 7 + offset,
    id: 107 - offset,
    flags: 0,
    status: 'UNRESOLVED_MODEL_REFERENCE',
  })),
);

function parseSpecialsText(buffer) {
  const text = buffer.toString('latin1');
  const lines = text.split(/\r?\n/);
  const records = [];
  const commentLines = [];
  const blankLines = [];
  const invalidLines = [];
  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const trimmed = lines[index].trim();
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
    const trailingTokens = tokens.slice(2);
    records.push({
      line: lineNumber,
      id: Number.parseInt(tokens[0], 10),
      name: tokens[1],
      trailingTokens,
      fourthToken: trailingTokens[1] ?? null,
    });
  }
  return {
    rawBytes: buffer.length,
    rawSha256: sha256(buffer),
    logicalLineCount: lines.length,
    commentLines,
    blankLines,
    invalidLines,
    records,
  };
}

const specialsTable = parseSpecialsText(specialsTextResult.bytes);
assertEqual('specials-table', 'specials_record_count', specialsTable.records.length, 100);
assertEqual('specials-table', 'specials_logical_line_count', specialsTable.logicalLineCount, 101);
assertDeepEqual(
  'specials-table',
  'specials_ids_contiguous',
  specialsTable.records.every((record, index) => record.id === index),
  true,
);
assertDeepEqual(
  'specials-table',
  'specials_invalid_lines',
  specialsTable.invalidLines,
  [],
);
const exactLanguageIds = specialsTable.records
  .filter((record) => record.fourthToken === 'lang')
  .map((record) => record.id);
const nonMatchingFourthTokens = specialsTable.records
  .filter(
    (record) =>
      record.fourthToken !== null && record.fourthToken !== 'lang',
  )
  .map((record) => ({ id: record.id, token: record.fourthToken }));
const missingFourthTokenIds = specialsTable.records
  .filter((record) => record.fourthToken === null)
  .map((record) => record.id);
assertEqual(
  'specials-table',
  'specials_fourth_token_lang_count',
  exactLanguageIds.length,
  22,
);
assertDeepEqual(
  'specials-table',
  'specials_fourth_token_non_lang',
  nonMatchingFourthTokens,
  [{ id: 49, token: 'lnag' }],
);
assertEqual(
  'specials-table',
  'specials_fourth_token_missing_count',
  missingFourthTokenIds.length,
  77,
);
const tobjectsSpecialsArtifacts = tobjectsArchive.textArtifacts.filter(
  (entry) =>
    entry.path?.replaceAll('\\', '/').toLowerCase() ===
    'imports/gayax-tobjects/text/specials/specials.txt',
);
assertEqual(
  'specials-table',
  'tobjects_specials_artifact_count',
  tobjectsSpecialsArtifacts.length,
  1,
);
assertDeepEqual(
  'specials-table',
  'tobjects_specials_artifact_identity',
  {
    bytes: tobjectsSpecialsArtifacts[0].bytes,
    sha256: tobjectsSpecialsArtifacts[0].sha256,
    recordCount: tobjectsSpecialsArtifacts[0].parsed.recordCount,
  },
  {
    bytes: specialsTextResult.bytes.length,
    sha256: sha256(specialsTextResult.bytes),
    recordCount: 100,
  },
);

const cameraFunctionEvidence = {};
const cameraFunctionVectors = new Map();
for (const spec of CAMERA_FUNCTION_SPECS) {
  const bytes = clientPe.readVirtual(spec.address, spec.bytes, `camera_span_${spec.id}`);
  const digest = sha256(bytes);
  assertEqual(
    'camera-functions',
    `camera_sha256_${spec.id}`,
    digest,
    spec.sha256,
  );
  cameraFunctionVectors.set(spec.id, {
    address: spec.address,
    bytes,
    sha256: digest,
  });
  cameraFunctionEvidence[spec.id] = {
    address: hex(spec.address),
    bytes: spec.bytes,
    entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    spanSha256: digest,
  };
}

function readU32Table(reader, address, count, id) {
  const bytes = reader.readVirtual(address, count * 4, id);
  return Array.from({ length: count }, (_, index) => bytes.readUInt32LE(index * 4));
}

const accumulatorVtable = readU32Table(clientPe, 0x0066ecb0, 14, 'acc_vtable');
assertDeepEqual(
  'camera-vtable',
  'accumulator_vtable_entries',
  accumulatorVtable.map((entry) => hex(entry)),
  [
    '0x0043bad0',
    '0x0043bac0',
    '0x005aa4c0',
    '0x005aa540',
    '0x005aa550',
    '0x005af4f0',
    '0x005aa560',
    '0x005aa570',
    '0x005b9e60',
    '0x006091a0',
    '0x006091a0',
    '0x005aa000',
    '0x005aa050',
    '0x0043bb40',
  ],
);
const sorterVtable = readU32Table(clientPe, 0x0067e0a8, 6, 'sorter_vtable');
assertDeepEqual(
  'camera-vtable',
  'sorter_vtable_entries',
  sorterVtable.map((entry) => hex(entry)),
  [
    '0x005ccb00',
    '0x005ccba0',
    '0x005ccda0',
    '0x005ccdb0',
    '0x005ccdd0',
    '0x00000000',
  ],
);
assertEqual(
  'camera-vtable',
  'sorter_vtable_sort_entry',
  sorterVtable[1],
  0x005ccba0,
);
assertEqual(
  'camera-vtable',
  'sorter_vtable_reset_entry',
  sorterVtable[2],
  0x005ccda0,
);
assertEqual(
  'camera-vtable',
  'sorter_vtable_next_entry',
  sorterVtable[3],
  0x005ccdb0,
);
assertEqual(
  'camera-vtable',
  'sorter_vtable_release_entry',
  sorterVtable[4],
  0x005ccdd0,
);
assertEqual(
  'camera-vtable',
  'accumulator_vtable_collect_entry',
  accumulatorVtable[13],
  0x0043bb40,
);
assertEqual(
  'camera-vtable',
  'accumulator_vtable_commit_entry',
  accumulatorVtable[12],
  0x005aa050,
);

const registrarString = readCString(
  clientResult.bytes,
  clientPe.virtualToFileOffset(0x007fce58, 1),
);
assertEqual(
  'camera-registrar',
  'accumulator_class_name',
  registrarString,
  'NiAlphaAccumulator',
);
const registrarBytes = assertBytesAt(
  'camera-registrar',
  'registrar_full_entry',
  clientPe,
  0x00401260,
  '6810a55a006858ce7f00e83162190083c408a384438100c3',
);
const registrarCall = assertDirectCall(
  'camera-registrar',
  'registrar_call_register_factory',
  clientPe,
  0x0040126a,
  0x005974a0,
);

const cameraConstructorAnchors = {
  accumulatorAllocSize: assertBytesAt(
    'camera-constructors',
    'accumulator_ctor_push_4c',
    clientPe,
    0x005aa511,
    '6a4c',
  ),
  accumulatorBaseCall: assertDirectCall(
    'camera-constructors',
    'accumulator_ctor_base_call',
    clientPe,
    0x005aa525,
    0x005a9e30,
  ),
  accumulatorVptr: assertBytesAt(
    'camera-constructors',
    'accumulator_ctor_vptr',
    clientPe,
    0x005aa52a,
    'c706b0ec6600',
  ),
  accumulatorDefaultFlag: assertBytesAt(
    'camera-constructors',
    'accumulator_ctor_flag48',
    clientPe,
    0x005aa530,
    'c6464801',
  ),
  baseCtorSorterCall: assertDirectCall(
    'camera-constructors',
    'accumulator_base_ctor_sorter_call',
    clientPe,
    0x005a9e3f,
    0x005ccac0,
  ),
  baseCtorVptr: assertBytesAt(
    'camera-constructors',
    'accumulator_base_ctor_vptr',
    clientPe,
    0x005a9e46,
    'c70640cb6700',
  ),
  sorterCtorVptr: assertBytesAt(
    'camera-constructors',
    'sorter_ctor_vptr',
    clientPe,
    0x005ccade,
    'c706a8e06700',
  ),
  sorterCtorFlag34: assertBytesAt(
    'camera-constructors',
    'sorter_ctor_flag34',
    clientPe,
    0x005ccaf0,
    '885e34',
  ),
};
assertEqual(
  'camera-constructors',
  'sorter_ctor_starts_at_5ccac0',
  cameraFunctionVectors.get('sorter_ctor').address,
  0x005ccac0,
);

const cameraBehaviorAnchors = {
  collect: {
    renderObjectRead: assertBytesAt(
      'camera-collect',
      'collect_this8',
      clientPe,
      0x0043bb40,
      '8b5108',
    ),
    propertyRoot: assertBytesAt(
      'camera-collect',
      'collect_render_1a0',
      clientPe,
      0x0043bb43,
      '8b82a0010000',
    ),
    alphaFlagTest: assertBytesAt(
      'camera-collect',
      'collect_alpha_bit0',
      clientPe,
      0x0043bb58,
      'f6401401',
    ),
    skipFlag48: assertBytesAt(
      'camera-collect',
      'collect_flag48',
      clientPe,
      0x0043bb62,
      '8a5948',
    ),
    skipFlag2000: assertBytesAt(
      'camera-collect',
      'collect_flag2000',
      clientPe,
      0x0043bb69,
      '668b4014c1e80da801',
    ),
    sourceTransform220: assertBytesAt(
      'camera-collect',
      'collect_source_220',
      clientPe,
      0x0043bb7c,
      '81c220020000',
    ),
    leafTransformC4: assertBytesAt(
      'camera-collect',
      'collect_leaf_c4',
      clientPe,
      0x0043bb85,
      '05c4000000',
    ),
    returnsOne: assertBytesAt(
      'camera-collect',
      'collect_return_one',
      clientPe,
      0x0043bc39,
      'b001',
    ),
    returnsZero: assertBytesAt(
      'camera-collect',
      'collect_return_zero',
      clientPe,
      0x0043bc4e,
      '32c0',
    ),
  },
  commit: {
    sorterSortVcall: assertBytesAt(
      'camera-commit',
      'commit_vcall_sorter_sort',
      clientPe,
      0x005aa073,
      'ff5004',
    ),
    sorterResetVcall: assertBytesAt(
      'camera-commit',
      'commit_vcall_sorter_reset',
      clientPe,
      0x005aa07a,
      'ff5208',
    ),
    sorterNextVcall: assertBytesAt(
      'camera-commit',
      'commit_vcall_sorter_next',
      clientPe,
      0x005aa081,
      'ff500c',
    ),
    handoffCall: assertDirectCall(
      'camera-commit',
      'commit_call_handoff',
      clientPe,
      0x005aa0dd,
      0x005cb3c0,
    ),
    copyOriginalTransform: assertBytesAt(
      'camera-commit',
      'commit_copy_original_transform',
      clientPe,
      0x005aa092,
      '8db120020000',
    ),
    restoreLeafTransform: assertBytesAt(
      'camera-commit',
      'commit_restore_leaf_transform',
      clientPe,
      0x005aa0bd,
      '8d90c4000000',
    ),
    secondNextVcall: assertBytesAt(
      'camera-commit',
      'commit_vcall_sorter_next_loop',
      clientPe,
      0x005aa101,
      'ff520c',
    ),
    sorterReleaseVcall: assertBytesAt(
      'camera-commit',
      'commit_vcall_sorter_release',
      clientPe,
      0x005aa117,
      'ff5010',
    ),
    directCallsInBody: findDirectCallSitesInSpan(
      cameraFunctionVectors.get('commit').bytes,
      0x005aa050,
      0x005cb3c0,
    ),
  },
  handoff: {
    releaseBefore: assertDirectCall(
      'camera-handoff',
      'handoff_call_release_before',
      clientPe,
      0x005cb3d6,
      0x00408700,
    ),
    releaseAfter: assertDirectCall(
      'camera-handoff',
      'handoff_call_release_after',
      clientPe,
      0x005cb40e,
      0x00408700,
    ),
    virtual7c: assertBytesAt(
      'camera-handoff',
      'handoff_vcall_7c',
      clientPe,
      0x005cb3fe,
      'ff507c',
    ),
    virtual78: assertBytesAt(
      'camera-handoff',
      'handoff_vcall_78',
      clientPe,
      0x005cb427,
      'ff5078',
    ),
    virtual80: assertBytesAt(
      'camera-handoff',
      'handoff_vcall_80',
      clientPe,
      0x005cb455,
      'ff9280000000',
    ),
    directCalls: findDirectCallSitesInSpan(
      cameraFunctionVectors.get('handoff').bytes,
      0x005cb3c0,
      0x00408700,
    ),
  },
  sorter: {
    recordAllocation40: assertBytesAt(
      'camera-sorter',
      'sorter_record_size_28',
      clientPe,
      0x005ccc24,
      '6a28',
    ),
    recordFlagZero: assertBytesAt(
      'camera-sorter',
      'sorter_record_flag20_zero',
      clientPe,
      0x005ccc35,
      'c6472000',
    ),
    projectCall: assertDirectCall(
      'camera-sorter',
      'sorter_call_project',
      clientPe,
      0x005ccc74,
      0x005a7be0,
    ),
    zComparatorAddress: assertBytesAt(
      'camera-sorter',
      'sorter_z_comparator_address',
      clientPe,
      0x005cccc3,
      '6840d05c00',
    ),
    zGroupCall: assertDirectCall(
      'camera-sorter',
      'sorter_call_z_group',
      clientPe,
      0x005cccee,
      0x005ccf30,
    ),
    yComparatorAddress: assertBytesAt(
      'camera-sorter',
      'sorter_y_comparator_address',
      clientPe,
      0x005ccd11,
      '6800d05c00',
    ),
    yGroupCall: assertDirectCall(
      'camera-sorter',
      'sorter_call_y_group',
      clientPe,
      0x005ccd3c,
      0x005ccea0,
    ),
    xComparatorAddress: assertBytesAt(
      'camera-sorter',
      'sorter_x_comparator_address',
      clientPe,
      0x005ccd5f,
      '68c0cf5c00',
    ),
    xGroupCall: assertDirectCall(
      'camera-sorter',
      'sorter_call_x_group',
      clientPe,
      0x005ccd8a,
      0x005cce10,
    ),
    finalGroupSortCall: assertDirectCall(
      'camera-sorter',
      'sorter_call_final_group_sort',
      clientPe,
      0x005ccd91,
      0x005cd080,
    ),
    resetWritesCountToCursor: assertBytesAt(
      'camera-sorter',
      'sorter_reset_cursor',
      clientPe,
      0x005ccda0,
      '8b4108894118c3',
    ),
    nextDecrementsAndReadsTail: assertBytesAt(
      'camera-sorter',
      'sorter_next_tail',
      clientPe,
      0x005ccdb0,
      '8b411885c0740d488941188b49108b1481',
    ),
  },
  groups: {
    zMaxOffset: assertBytesAt(
      'camera-groups',
      'z_group_first_max_18',
      clientPe,
      0x005ccf49,
      '8b5218',
    ),
    zNextMinOffset: assertBytesAt(
      'camera-groups',
      'z_group_next_min_0c',
      clientPe,
      0x005ccf5c,
      'd9450c',
    ),
    zNextMaxOffset: assertBytesAt(
      'camera-groups',
      'z_group_next_max_18',
      clientPe,
      0x005ccf6a,
      'd94518',
    ),
    yMaxOffset: assertBytesAt(
      'camera-groups',
      'y_group_first_max_14',
      clientPe,
      0x005cceb9,
      '8b5214',
    ),
    yNextMinOffset: assertBytesAt(
      'camera-groups',
      'y_group_next_min_08',
      clientPe,
      0x005ccecc,
      'd94508',
    ),
    yNextMaxOffset: assertBytesAt(
      'camera-groups',
      'y_group_next_max_14',
      clientPe,
      0x005cceda,
      'd94514',
    ),
    xMaxOffset: assertBytesAt(
      'camera-groups',
      'x_group_first_max_10',
      clientPe,
      0x005cce29,
      '8b5210',
    ),
    xNextMinOffset: assertBytesAt(
      'camera-groups',
      'x_group_next_min_04',
      clientPe,
      0x005cce3c,
      'd94504',
    ),
    xNextMaxOffset: assertBytesAt(
      'camera-groups',
      'x_group_next_max_10',
      clientPe,
      0x005cce4a,
      'd94510',
    ),
  },
  finalComparator: {
    xSeparation: assertBytesAt(
      'camera-comparator',
      'comparator_x_separation_start',
      clientPe,
      0x005cd117,
      'd94110568b742424d85e04',
    ),
    ySeparation: assertBytesAt(
      'camera-comparator',
      'comparator_y_separation_start',
      clientPe,
      0x005cd12d,
      'd94610d85904',
    ),
    zAMaxBeforeBMin: assertBytesAt(
      'camera-comparator',
      'comparator_z_a_before_b',
      clientPe,
      0x005cd160,
      'd94118d85e0c',
    ),
    zBMFBeforeAMin: assertBytesAt(
      'camera-comparator',
      'comparator_z_b_before_a',
      clientPe,
      0x005cd175,
      'd94618d8590c',
    ),
    returnMinusOne: assertBytesAt(
      'camera-comparator',
      'comparator_return_minus_one',
      clientPe,
      0x005cd16d,
      '83c8ff',
    ),
    returnPlusOne: assertBytesAt(
      'camera-comparator',
      'comparator_return_plus_one',
      clientPe,
      0x005cd182,
      'b801000000',
    ),
    radiusAtObject28: assertBytesAt(
      'camera-comparator',
      'comparator_object28_radius',
      clientPe,
      0x005cd196,
      'd9420cd81dd8c76700',
    ),
    zeroRadiusFallbackOne: assertBytesAt(
      'camera-comparator',
      'comparator_zero_radius_fallback',
      clientPe,
      0x005cd1b6,
      'd9056cc66700',
    ),
    cameraVectorReads: assertBytesAt(
      'camera-comparator',
      'comparator_camera_vector_read',
      clientPe,
      0x005cd1ed,
      'd900d8e2d95c2410',
    ),
    returnZeroOrderedExit: assertBytesAt(
      'camera-comparator',
      'comparator_return_zero',
      clientPe,
      0x005cd250,
      '33c0',
    ),
  },
  project: {
    cameraPositionX: assertBytesAt(
      'camera-project',
      'project_camera_x84',
      clientPe,
      0x005a7bfc,
      'd8a184000000',
    ),
    cameraPositionY: assertBytesAt(
      'camera-project',
      'project_camera_y88',
      clientPe,
      0x005a7c15,
      'd8a188000000',
    ),
    cameraPositionZ: assertBytesAt(
      'camera-project',
      'project_camera_z8c',
      clientPe,
      0x005a7c2e,
      'd8a18c000000',
    ),
    nearPlane: assertBytesAt(
      'camera-project',
      'project_near_154',
      clientPe,
      0x005a7c3e,
      'd8a154010000',
    ),
    farPlane: assertBytesAt(
      'camera-project',
      'project_far_158',
      clientPe,
      0x005a7c38,
      'd98158010000',
    ),
    matrixX: assertBytesAt(
      'camera-project',
      'project_matrix_104',
      clientPe,
      0x005a7d73,
      'd88904010000',
    ),
    matrixY: assertBytesAt(
      'camera-project',
      'project_matrix_10c',
      clientPe,
      0x005a7d7b,
      'd8890c010000',
    ),
    matrixZ: assertBytesAt(
      'camera-project',
      'project_matrix_110',
      clientPe,
      0x005a7d8d,
      'd88110010000',
    ),
    epsilon1e6: assertBytesAt(
      'camera-project',
      'project_epsilon_1e6',
      clientPe,
      0x005a7cec,
      'd81528ca6700',
    ),
    epsilon1e5: assertBytesAt(
      'camera-project',
      'project_epsilon_1e5',
      clientPe,
      0x005a7d93,
      'd8158cca6700',
    ),
    clampMinusOne: assertBytesAt(
      'camera-project',
      'project_clamp_minus_one',
      clientPe,
      0x005a800c,
      'd81d20ca6700',
    ),
    clampOne: assertBytesAt(
      'camera-project',
      'project_clamp_one',
      clientPe,
      0x005a8030,
      'd81d6cc66700',
    ),
    clampZero: assertBytesAt(
      'camera-project',
      'project_clamp_zero',
      clientPe,
      0x005a80f0,
      'd81dd8c76700',
    ),
  },
};
assertEqual(
  'camera-commit',
  'commit_only_direct_handoff_call',
  cameraBehaviorAnchors.commit.directCallsInBody.length,
  1,
);
assertEqual(
  'camera-commit',
  'commit_direct_call_target_count',
  cameraBehaviorAnchors.commit.directCallsInBody.filter(
    (entry) => entry.target === '0x005cb3c0',
  ).length,
  1,
);
assertEqual(
  'camera-handoff',
  'handoff_direct_call_count',
  cameraBehaviorAnchors.handoff.directCalls.length,
  2,
);
assertDeepEqual(
  'camera-handoff',
  'handoff_direct_call_targets',
  cameraBehaviorAnchors.handoff.directCalls.map((entry) => entry.target),
  ['0x00408700', '0x00408700'],
);

function readCameraConstant(id, address, expectedBytesHex, expectedFloat) {
  const bytes = clientPe.readVirtual(address, 4, `camera_const_${id}`);
  assertEqual('camera-constants', `${id}_bytes`, bytes.toString('hex'), expectedBytesHex);
  const value = bytes.readFloatLE(0);
  assert(
    'camera-constants',
    `${id}_float`,
    Math.abs(value - expectedFloat) <= Math.max(1e-12, Math.abs(expectedFloat) * 1e-6),
    `${value} ~= ${expectedFloat}`,
  );
  const projectReferences = countLittleEndianVa(
    cameraFunctionVectors.get('project_aabb').bytes,
    address,
  );
  const globalReferences = countLittleEndianVa(clientResult.bytes, address);
  return {
    address: hex(address),
    bytes: bytes.toString('hex'),
    floatValue: value,
    expectedFloat,
    projectReferences: projectReferences.length,
    globalReferences: globalReferences.length,
  };
}

const cameraConstants = {
  zero: readCameraConstant('zero', 0x0067c7d8, '00000000', 0),
  one: readCameraConstant('one', 0x0067c66c, '0000803f', 1),
  minusOne: readCameraConstant('minus_one', 0x0067ca20, '000080bf', -1),
  epsilon1e6: readCameraConstant(
    'epsilon_1e6',
    0x0067ca28,
    'bd378635',
    9.999999974752427e-7,
  ),
  epsilon1e5: readCameraConstant(
    'epsilon_1e5',
    0x0067ca8c,
    'acc52737',
    9.999999747378752e-6,
  ),
  unused1e10: readCameraConstant(
    'unused_1e10',
    0x0067cb3c,
    'ffe6db2e',
    1.000000013351432e-10,
  ),
};
assertEqual(
  'camera-constants',
  'epsilon_1e6_project_ref_count',
  cameraConstants.epsilon1e6.projectReferences,
  2,
);
assertEqual(
  'camera-constants',
  'epsilon_1e5_project_ref_count',
  cameraConstants.epsilon1e5.projectReferences,
  5,
);
assertEqual(
  'camera-constants',
  'unused_1e10_project_ref_count',
  cameraConstants.unused1e10.projectReferences,
  0,
);
assertEqual(
  'camera-constants',
  'plus_minus_one_project_refs',
  cameraConstants.minusOne.projectReferences,
  6,
);
assertEqual(
  'camera-constants',
  'zero_project_refs',
  cameraConstants.zero.projectReferences,
  6,
);

const eventObjectCameraContract = {
  schema: 'gayax-e107-event-object-camera-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ['RR-07-U06', 'RR-07-U03', 'RR-06'],
  eventTable: {
    vmdkDescriptor: {
      name: eventExtraction.source.descriptorFile.name,
      bytes: eventExtraction.source.descriptorFile.bytes,
      sha256: eventExtraction.source.descriptorFile.sha256,
    },
    files: eventFileEvidence,
    table: {
      frmVersion: eventTable.frmVersion,
      mysqlVersionId: eventTable.mysqlVersionId,
      ioSize: eventTable.ioSize,
      recordLength: eventTable.recordLength,
      columnCount: eventTable.columns.length,
      columns: eventTable.columns.map((column) => ({
        name: column.name,
        type: column.type,
        recordPosition: column.recordPosition,
        dataOffset: column.dataOffset,
        recordWidth: column.recordWidth,
      })),
      physicalRowCount: eventTable.physicalRowCount,
      activeRowCount: eventTable.rows.length,
    },
    spawnGroupEventIdCensus: {
      objectsArchive: {
        rows: objectsArchive.spawnGroups.length,
        nonZeroEventIds: objectsArchive.spawnGroups.filter(
          (row) => Number(row.EventID) !== 0,
        ).length,
      },
      contentArchive: {
        rows: contentArchive.spawnGroups.length,
        nonZeroEventIds: contentArchive.spawnGroups.filter(
          (row) => Number(row.eventId) !== 0,
        ).length,
      },
    },
    boundary:
      'Event.MYD is zero bytes and both SpawnGroup imports contain EventID=0 only; no live event row can be reconstructed from these inputs.',
  },
  objectJoin: {
    missingObjectEdges: 1,
    missingSpawnGroupEdges: 2,
    failedEdges: 3,
    failedRows: failedJoinRows,
    labels: [
      '520002/5200809 Object520002: object matched (category 12 barrier, model 1007), spawn group missing',
      '9900000/990000 Object101: object and spawn group both missing',
    ],
  },
  type4Scatter: {
    modernZoneIds: modernLayoutKeys,
    modernSourceZoneIds: [...modernSourceZoneIds].sort((left, right) => left - right),
    clientMapWorldBaseMapIds: clientMapArchive.summary.worldBaseMapIds,
    rawType4Total,
    modernRawType4,
    mappedType4: modernMappedType4Count,
    unresolvedType4: modernUnresolvedType4Count,
    outOfBoundsType4: modernOutOfBoundsType4Count,
    nonModernRawType4,
    modernRawType4BySourceZone,
    nonModernRawType4BySourceZone,
    layouts: modernLayouts,
    unresolvedType4Rows,
    specialsTable: {
      bytes: specialsTextResult.bytes.length,
      sha256: sha256(specialsTextResult.bytes),
      logicalLineCount: specialsTable.logicalLineCount,
      recordCount: specialsTable.records.length,
      idsContiguousFromZero: specialsTable.records.every(
        (record, index) => record.id === index,
      ),
      fourthTokenLangCount: exactLanguageIds.length,
      fourthTokenNonLang: nonMatchingFourthTokens,
      fourthTokenMissingCount: missingFourthTokenIds.length,
      fourthTokenMissingIds: missingFourthTokenIds,
    },
    boundary:
      'Modern scatter uses environment.scatter.layoutsByZone[zone].records/unresolvedRecords; top-level environment.layoutsByZone[zone].records is not a substitute.',
  },
  camera: {
    registrar: {
      className: registrarString,
      cstringAddress: '0x007fce58',
      factoryAddress: '0x005aa510',
      registerCall: registrarCall,
      storedGlobal: '0x00814384',
      entry: registrarBytes,
    },
    functions: cameraFunctionEvidence,
    vtables: {
      accumulator: {
        address: '0x0066ecb0',
        entries: accumulatorVtable.map((entry) => hex(entry)),
      },
      sorter: {
        address: '0x0067e0a8',
        entries: sorterVtable.map((entry) => hex(entry)),
      },
    },
    objectLayouts: {
      accumulator: {
        allocationBytes: 0x4c,
        fields: [
          { offset: '0x00', meaning: 'vptr 0x0066ecb0' },
          { offset: '0x08', meaning: 'render object pointer read by collect' },
          { offset: '0x0c', meaning: 'collection list/pool handed to embedded sorter' },
          { offset: '0x10', meaning: 'embedded sorter object, vptr 0x0067e0a8' },
          { offset: '0x44', meaning: 'constructor arg byte copied by base ctor' },
          { offset: '0x48', meaning: 'default byte 1; gates bit13 skip in collect' },
        ],
      },
      sorter: {
        allocationBytes: 0x44,
        fields: [
          { offset: '0x00', meaning: 'vptr 0x0067e0a8' },
          { offset: '0x04', meaning: 'camera/context pointer; ctor arg initializes, base ctor passes 0' },
          { offset: '0x08', meaning: 'record count' },
          { offset: '0x0c', meaning: 'record capacity' },
          { offset: '0x10', meaning: 'sorted record pointer array' },
          { offset: '0x14', meaning: 'group length array' },
          { offset: '0x18', meaning: 'sorter_next reverse cursor' },
          { offset: '0x34', meaning: 'byte flag initialized to 0; runtime setter unresolved' },
        ],
      },
      sorterRecord: {
        allocationBytes: 0x28,
        fields: [
          { offset: '0x00', size: 4, field: 'item pointer' },
          { offset: '0x04', size: 12, field: 'projected AABB min XYZ (f32[3])' },
          { offset: '0x10', size: 12, field: 'projected AABB max XYZ (f32[3])' },
          { offset: '0x20', size: 1, field: 'byte flag initialized 0' },
        ],
      },
    },
    constructorsAndRegistrar: cameraConstructorAnchors,
    collect: {
      gating: [
        'render object at this+0x08; alpha root through +0x1a0 -> +0x0c -> +0x08',
        'alpha property must be nonnull and (property+0x14 & 0x01) != 0',
        'when this+0x48 != 0, property bit 13 (0x2000) causes collect to skip',
        'copy render object transform +0x220..+0x22c to argument leaf +0xc4..+0xd0 and append to sorter list',
      ],
      anchors: cameraBehaviorAnchors.collect,
    },
    commit: {
      orderedSteps: [
        'call embedded sorter vtable +4 (sort) with this+0x0c list',
        'call sorter vtable +8 (reset)',
        'walk sorter vtable +0x0c (next) until null',
        'for each leaf: save render object +0x220 transform, install leaf +0xc4 transform, call handoff(renderObj, leaf), restore render object transform',
        'call sorter vtable +0x10 (release)',
      ],
      anchors: cameraBehaviorAnchors.commit,
    },
    handoff: {
      interpretation:
        'Reference/state swap helper with two direct calls to 0x00408700 and virtual calls +0x7c/+0x78/+0x80 on render object; no direct D3D device-state call is present in the handoff span.',
      anchors: cameraBehaviorAnchors.handoff,
    },
    sorter: {
      sortOrder: [
        'stable/record qsort by zmin (+0x0c) using 0x005cd040',
        'group overlapping Z intervals using 0x005ccf30 (current max +0x18, next min +0x0c)',
        'within each Z group qsort by ymin (+0x08) using 0x005cd000',
        'group overlapping Y intervals using 0x005ccea0 (current max +0x14, next min +0x08)',
        'within each Y group qsort by xmin (+0x04) using 0x005ccfc0',
        'group overlapping X intervals using 0x005cce10 (current max +0x10, next min +0x04)',
        'sort each final group using 0x005cd110 via size-2 swap or 0x005d83b0 for larger groups',
      ],
      replayOrder:
        'sorter_reset copies count into cursor +0x18; sorter_next decrements cursor and returns array[index], so commit replay traverses the final sorted array from last to first.',
      anchors: cameraBehaviorAnchors.sorter,
      groups: cameraBehaviorAnchors.groups,
      finalComparator: {
        semantics: [
          'if A.maxX < B.minX return 0',
          'if A.maxY < B.minY return 0',
          'if A.maxZ < B.minZ return -1; if B.maxZ < A.minZ return +1',
          'overlap continuation: weight = radiusB / (radiusB + radiusA), or 1.0 when both radii are zero',
          'camera vector at sorter+4 +0x84; dot(weighted A-B delta, camera vector) > 0 returns -1, otherwise +1',
        ],
        objectRadiusOffset: 'object+0x28 from record item pointer +0x1c',
        anchors: cameraBehaviorAnchors.finalComparator,
      },
    },
    projectAabb: {
      semanticSummary: [
        'input transform is four f32 values; outputs two 3-f32 AABB vectors',
        'reads camera position +0x84/+0x88/+0x8c',
        'uses transform rows +0x104/+0x10c/+0x110',
        'uses near/far at +0x154/+0x158',
        'clamps screen X/Y to [-1,1] and normalized depth to [0,1]',
      ],
      anchors: cameraBehaviorAnchors.project,
      constants: cameraConstants,
      constantCorrections: [
        '0x0067ca28 contains 0xbd378635 = 9.999999974752427e-7 (1e-6f), not 1e-7f.',
        '0x0067cb3c contains 0x2edbe6ff = 1.000000013351432e-10 (1e-10f) and has 0 references inside 0x005a7be0.',
      ],
    },
    corrections: [
      'sorter constructor begins at 0x005ccac0; 0x005ccac6 is an interior prologue instruction.',
      '0x005cb3c0 is a reference/virtual handoff, not a direct draw call and not a D3D state setter.',
      'Exact grouping order is Z sort/group -> Y sort/group -> X sort/group -> final per-group comparator; replay is reverse array order.',
      '0x0067ca28 is 1e-6f; previous 1e-7f shorthand was incorrect.',
    ],
    boundary: {
      closed: [
        'class registration, vtables, constructors, collect gating, embedded sorter chain, record layout, projection constants and comparator ordering',
        'handoff virtual call slots and absence of direct D3D state calls in the inspected helper',
      ],
      open: [
        'whether transparent leaves enter the occlusion set, plus runtime values/writers of sorter+0x34',
        'final D3D ZEnable/ZWrite/ZFunc/Blend/AlphaTest state and actual draw submission',
        'global accumulator/render-object/camera/sorter bindings and runtime traversal timing',
        'live frame capture and pixel comparison on bridge/interior cases',
      ],
    },
  },
};

const findings = [
  {
    id: 'E107-F01',
    title: 'door 0x200 state transition is statically closed around 0x080f9f88',
    claim:
      'change_object_status_announce requires category 11, writes state170=0x200 and timestamp only from 0x100, otherwise restores 0x100, then marks dirty and syncs.',
    evidence: [
      'zoned:change_object_status_announce',
      '0x080f9fdc',
      '0x080f9feb',
      '0x080fa00f',
      'state170 census',
    ],
  },
  {
    id: 'E107-F02',
    title: 'door state resets after strictly more than 9 seconds',
    claim:
      'tick_object_door_manage scans category 11 objects, requires state170=0x200, compares now-timestamp with 9 using jle, and resets to 0x100 only when strictly greater.',
    evidence: ['tick_object_door_manage', '0x08062143', '0x0806215e', '0x0806216a'],
  },
  {
    id: 'E107-F03',
    title: 'DoUpChangeTarget is the 0x8002 handler and has a type-gated status call',
    claim:
      'interpret_single calls DoUpChangeTarget once; DoUpChangeTarget fetches source/target spawns and calls change_object_status_announce only when target raw type bits equal 0x10.',
    evidence: ['E95 handler matrix', '0x08069971', '0x0806b03f'],
  },
  {
    id: 'E107-F04',
    title: 'attackability excludes door category 11',
    claim:
      'is_attackable_object accepts categories {1,5,6,10,12}; category 12 returns 1 directly when world is nonnull, while category 11 has no branch.',
    evidence: ['is_attackable_object', '0x080baec4'],
  },
  {
    id: 'E107-F05',
    title: 'LinkMob helper entry points have no direct or literal reference in four ELFs',
    claim:
      'is_chief_linkmob, propagate_goal_to_soldiers and begin_walk_to_goal_linkmob each have exactly one zoned symtab definition and zero dynsym/relocation/exec rel32/absolute-VA references outside .stab/.symtab literals.',
    evidence: helperReferenceCensus,
  },
  {
    id: 'E107-F06',
    title: 'LinkMob repop and aggro chains remain statically reachable',
    claim:
      'heartbeat -> tick_update -> tick_spawngroup_repop_check -> spawn_linkmob_in_group and perform_idlenpc -> idle aggro -> npc_request_action -> ask_help_linkmob_fellow are exact E8 call chains.',
    evidence: linkmobCallgraphContract.provenStaticChains,
  },
  {
    id: 'E107-F07',
    title: 'Event table contains zero rows',
    claim:
      'Event.frm parses as 11 columns/39-byte records, Event.MYD is 0 bytes, Event.MYI is 1,024 bytes, and all exported SpawnGroup EventID fields are zero.',
    evidence: eventObjectCameraContract.eventTable,
  },
  {
    id: 'E107-F08',
    title: 'Modern scatter owns 1,083 of 1,147 raw type4 records',
    claim:
      'Six modern zones resolve 1,075 mapped + 8 unresolved type4 rows; 64 raw type4 rows belong to non-modern source zones 120/121/221/321.',
    evidence: eventObjectCameraContract.type4Scatter,
  },
  {
    id: 'E107-F09',
    title: 'Eight unresolved modern type4 rows are a contiguous z100 block',
    claim:
      'Zone 199 maps source zone 100 recordIndex 7..14 with ids 107..100, all flags=0 and unresolved-model.',
    evidence: unresolvedType4Rows,
  },
  {
    id: 'E107-F10',
    title: 'Three object join edges fail across two ObjectSpawn rows',
    claim:
      '520002/5200809 resolves the object but misses its SpawnGroup; 9900000/990000 misses both object and SpawnGroup.',
    evidence: failedJoinRows,
  },
  {
    id: 'E107-F11',
    title: 'NiAlphaAccumulator sort pipeline is statically ordered',
    claim:
      'Embedded sorter runs Z sort/group, Y sort/group, X sort/group, then radius/camera-vector per-group comparator; commit consumes results in reverse array order.',
    evidence: cameraFunctionEvidence,
  },
  {
    id: 'E107-F12',
    title: 'Camera handoff is not a direct D3D draw or state call',
    claim:
      '0x005cb3c0 performs refcount/pointer swaps and three virtual calls (+0x7c/+0x78/+0x80); direct D3D state remains outside this span.',
    evidence: cameraBehaviorAnchors.handoff,
  },
];

const residuals = [
  {
    id: 'E107-R01',
    title: 'Runtime entry into DoUpChangeTarget',
    detail:
      'All static state writers and the 0x8002 handler binding are known, but the live actor/request path that reaches DoUpChangeTarget is not proven by the four images.',
    severity: 'C',
  },
  {
    id: 'E107-R02',
    title: 'No live Event rows',
    detail:
      'Event.MYD has zero bytes and every exported SpawnGroup EventID is zero; no live Event/cause/effect payload is available.',
    severity: 'C',
  },
  {
    id: 'E107-R03',
    title: 'Runtime-indirect LinkMob callers',
    detail:
      'The three helper entry points have no direct or literal reference in the four deployed images, but runtime-computed indirect invocation cannot be excluded.',
    severity: 'C',
  },
  {
    id: 'E107-R04',
    title: 'Unresolved special and non-modern type4 mappings',
    detail:
      'Eight modern type4 ids 100..107 and 64 non-modern type4 rows remain unmapped; three join edges still fail.',
    severity: 'C',
  },
  {
    id: 'E107-R05',
    title: 'Transparent occlusion membership and sorter flag',
    detail:
      'Whether transparent leaves enter the occlusion set, plus runtime values and writers for sorter+0x34, remain unresolved.',
    severity: 'C',
  },
  {
    id: 'E107-R06',
    title: 'Final D3D state and draw order',
    detail:
      'The inspected accumulator/handoff spans do not establish ZEnable/ZWrite/ZFunc/Blend/AlphaTest or actual GPU submission order.',
    severity: 'C',
  },
  {
    id: 'E107-R07',
    title: 'Global accumulator/camera/sorter bindings',
    detail:
      'The class registrar stores an object at 0x00814384, but global render-object binding, sorter+0x04 camera binding and traversal timing are not closed; base ctor passes 0 for sorter+0x04.',
    severity: 'C',
  },
  {
    id: 'E107-R08',
    title: 'No live capture or Web consumption',
    detail:
      'No client/server was launched, no network or DB capture was taken, and the Web product does not consume E107 outputs.',
    severity: 'D',
  },
];

const statusProposals = [
  {
    routeId: 'RR-07-U09',
    currentStatus: 'C-lead',
    proposedStatus: 'C-lead',
    rationale:
      'Static door writer/state and camera sort chain newly close, but runtime actor path, occlusion membership, D3D state and dynamic traces remain open.',
    acceptedEvidenceIds: ['E107-F01', 'E107-F02', 'E107-F03', 'E107-F04', 'E107-F11', 'E107-F12'],
    residuals: ['E107-R01', 'E107-R05', 'E107-R06', 'E107-R07', 'E107-R08'],
  },
  {
    routeId: 'RR-07-U06',
    currentStatus: 'B-partial',
    proposedStatus: 'B-partial',
    rationale:
      'E88 join counts are independently re-computed and the non-modern boundary is exact, but unresolved rows/joins and runtime object lifecycle remain open.',
    acceptedEvidenceIds: ['E107-F08', 'E107-F09', 'E107-F10'],
    residuals: ['E107-R04', 'E107-R08'],
  },
  {
    routeId: 'RR-07-U03',
    currentStatus: 'B-partial',
    proposedStatus: 'B-partial',
    rationale:
      'Static data/table anomalies are deterministic, but no live Event/type4 execution or Web consumption was observed.',
    acceptedEvidenceIds: ['E107-F07', 'E107-F08', 'E107-F09'],
    residuals: ['E107-R02', 'E107-R04', 'E107-R08'],
  },
];

const targetAcceptance = [
  {
    id: 'E107-TA01',
    requirement: 'Close door 0x200/0x100 static writer chain across all deployed ELFs',
    status: 'passed',
    evidence: ['state170Census', 'doorContract'],
  },
  {
    id: 'E107-TA02',
    requirement: 'Demonstrate LinkMob caller coverage across zoned/gamed/accountd/mux',
    status: 'passed-static',
    evidence: ['helperReferenceCensus', 'linkmobCallerCensus'],
  },
  {
    id: 'E107-TA03',
    requirement: 'Re-extract Event table and cross-check SpawnGroup EventID',
    status: 'passed',
    evidence: ['eventTable', 'spawnGroupEventIdCensus'],
  },
  {
    id: 'E107-TA04',
    requirement: 'Recalculate modern vs non-modern type4 and specials table boundaries',
    status: 'passed',
    evidence: ['eventObjectCameraContract.type4Scatter'],
  },
  {
    id: 'E107-TA05',
    requirement: 'Resolve all eight modern unresolved ids and three failed join edges',
    status: 'open',
    evidence: ['E107-R04'],
  },
  {
    id: 'E107-TA06',
    requirement: 'Close NiAlphaAccumulator collect/sort/replay static chain',
    status: 'passed-static',
    evidence: ['cameraFunctionEvidence', 'cameraBehaviorAnchors'],
  },
  {
    id: 'E107-TA07',
    requirement: 'Determine transparent occlusion membership and final D3D state',
    status: 'open',
    evidence: ['E107-R05', 'E107-R06', 'E107-R07'],
  },
  {
    id: 'E107-TA08',
    requirement: 'Provide live client/server capture and Web consumption',
    status: 'open',
    evidence: ['E107-R08'],
  },
];

const implementationRequirements = [
  {
    id: 'E107-REQ-01',
    area: 'Door state machine',
    requirement:
      'Implement category 11 states 0x100/0x200 with timestamp semantics and strict >9s reset; do not add another 0x200 writer.',
    source: ['E107-F01', 'E107-F02'],
  },
  {
    id: 'E107-REQ-02',
    area: 'Door online ingress',
    requirement:
      'Before claiming end-to-end door reproduction, capture the live client 0x8002 request and server actor path that enters DoUpChangeTarget.',
    source: ['E107-R01'],
  },
  {
    id: 'E107-REQ-03',
    area: 'Door combatability',
    requirement:
      'Keep category 11 outside is_attackable_object; use the category set {1,5,6,10,12} and category-12 world short-circuit.',
    source: ['E107-F04'],
  },
  {
    id: 'E107-REQ-04',
    area: 'LinkMob callgraph',
    requirement:
      'Represent the proven heartbeat/repop and idlenpc/aggro chains as static evidence while leaving direct callers of the three unbound helpers unclaimed.',
    source: ['E107-F05', 'E107-F06', 'E107-R03'],
  },
  {
    id: 'E107-REQ-05',
    area: 'Event table',
    requirement:
      'Treat Event definitions as empty for the supplied image and do not synthesize live event rows.',
    source: ['E107-F07', 'E107-R02'],
  },
  {
    id: 'E107-REQ-06',
    area: 'Modern type4',
    requirement:
      'Use scatter.layoutsByZone per-zone records/unresolvedRecords; preserve exactly 1,075 mapped + 8 unresolved modern rows.',
    source: ['E107-F08', 'E107-F09'],
  },
  {
    id: 'E107-REQ-07',
    area: 'Non-modern type4',
    requirement:
      'Keep 64 raw type4 rows outside modern scatter for source zones 120/121/221/321; do not merge them into playable modern zones.',
    source: ['E107-F08'],
  },
  {
    id: 'E107-REQ-08',
    area: 'Specials text',
    requirement:
      'Preserve the fourth-token anomalies: 22 lang, one lnag at id 49, and 77 missing fourth tokens; do not normalize silently.',
    source: ['eventObjectCameraContract.type4Scatter.specialsTable'],
  },
  {
    id: 'E107-REQ-09',
    area: 'Object join failures',
    requirement:
      'Expose 520002/5200809 and 9900000/990000 as explicit missing-edge diagnostics instead of dropping them.',
    source: ['E107-F10'],
  },
  {
    id: 'E107-REQ-10',
    area: 'Alpha accumulator order',
    requirement:
      'When implementing the camera transparent order, follow Z sort/group -> Y sort/group -> X sort/group -> final radius/camera comparator and reverse replay.',
    source: ['E107-F11'],
  },
  {
    id: 'E107-REQ-11',
    area: 'Camera depth boundary',
    requirement:
      'Do not infer D3D Z/Blend state from the handoff helper; profile final render-state submission before changing Web depth/blend.',
    source: ['E107-F12', 'E107-R05', 'E107-R06'],
  },
  {
    id: 'E107-REQ-12',
    area: 'Runtime validation',
    requirement:
      'Obtain frame captures for bridge/interior transparency and bind sorter+0x04/camera plus sorter+0x34 before claiming 1:1 rendering.',
    source: ['E107-R07', 'E107-R08'],
  },
];

const corrections = [
  'state170=0x200 has one static writer at 0x080f9feb; state170=0x100 has two at 0x0806216a and 0x080fa00f.',
  'sorter constructor begins at 0x005ccac0; 0x005ccac6 is not the function entry.',
  '0x005cb3c0 is a reference/virtual handoff, not a draw call or D3D state setter.',
  'Sorter order is Z sort/group -> Y sort/group -> X sort/group -> final comparator; sorter_next replays from array tail to head.',
  '0x0067ca28 is 1e-6f (0x358637bd), not 1e-7f; 0x0067cb3c is 1e-10f and has no direct reference inside 0x005a7be0.',
  'Modern raw type4 is 1,083 = 1,075 mapped + 8 unresolved; 64 raw type4 rows are outside modern source zones; join failures are 3 edges across 2 rows.',
];

const readonlyBoundary = {
  staticOnly: true,
  liveClientStarted: false,
  liveServerStarted: false,
  networkCapture: false,
  databaseConnected: false,
  sshUsed: false,
  webModified: false,
  gitModified: false,
  githubModified: false,
  sharedIndexesModified: false,
  allowedOutputs: [
    'gayax-web/scripts/verify-e107-door-linkmob-event.mjs',
    `${outputDirectoryRelative}/schema.json`,
    `${outputDirectoryRelative}/door-linkmob-callgraph-contract.json`,
    `${outputDirectoryRelative}/event-object-camera-contract.json`,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/manifest.json`,
  ],
};

assertEqual(
  'metadata',
  'assertion_ids_unique',
  assertionIds.size,
  assertionList.length,
);
const assertionSummary = {
  total: assertionList.length,
  passed: assertionList.filter((entry) => entry.passed).length,
  failed: assertionList.filter((entry) => !entry.passed).length,
  failedIds: assertionList.filter((entry) => !entry.passed).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/reverse-e107-door-linkmob-event-evidence-v1.schema.json',
  title: 'Gayax E107 door, LinkMob, Event, type4 and camera evidence',
  description: 'Deterministic read-only evidence for issue #54 covering RR-07-U09/U06/U03 and RR-06.',
  type: 'object',
  additionalProperties: false,
  required: [
    'schema',
    'schemaVersion',
    'evidenceId',
    'issue',
    'round',
    'routes',
    'status',
    'evidenceLayers',
    'inputs',
    'dependencies',
    'binaryStructure',
    'zonedFunctionEvidence',
    'cameraFunctionEvidence',
    'doorContract',
    'linkmobCallgraphContract',
    'eventObjectCameraContract',
    'scriptManifest',
    'schemaManifest',
    'doorContractManifest',
    'eventObjectCameraManifest',
    'findings',
    'corrections',
    'residuals',
    'statusProposals',
    'targetAcceptance',
    'implementationRequirements',
    'readonlyBoundary',
    'assertions',
    'summary',
  ],
  properties: {
    schema: { const: 'gayax-e107-door-linkmob-event-evidence-v1' },
    schemaVersion: { const: SCHEMA_VERSION },
    evidenceId: { const: 'E107' },
    issue: { const: '#54' },
    round: { type: 'object' },
    routes: { type: 'object' },
    status: { const: 'mixed' },
    evidenceLayers: { type: 'object' },
    inputs: { type: 'array', minItems: 11, maxItems: 11 },
    dependencies: { type: 'array', minItems: 3, maxItems: 3 },
    binaryStructure: { type: 'object' },
    zonedFunctionEvidence: {
      type: 'object',
      minProperties: ZONED_FUNCTION_SPECS.length,
    },
    cameraFunctionEvidence: {
      type: 'object',
      minProperties: CAMERA_FUNCTION_SPECS.length,
    },
    doorContract: { type: 'object' },
    linkmobCallgraphContract: { type: 'object' },
    eventObjectCameraContract: { type: 'object' },
    scriptManifest: { $ref: '#/$defs/manifest' },
    schemaManifest: { $ref: '#/$defs/manifest' },
    doorContractManifest: { $ref: '#/$defs/manifest' },
    eventObjectCameraManifest: { $ref: '#/$defs/manifest' },
    findings: { type: 'array', minItems: findings.length, maxItems: findings.length },
    corrections: {
      type: 'array',
      minItems: corrections.length,
      maxItems: corrections.length,
    },
    residuals: { type: 'array', minItems: 8, maxItems: 8 },
    statusProposals: { type: 'array', minItems: 3, maxItems: 3 },
    targetAcceptance: { type: 'array', minItems: 8, maxItems: 8 },
    implementationRequirements: { type: 'array', minItems: 12, maxItems: 12 },
    readonlyBoundary: { type: 'object' },
    assertions: { type: 'array', minItems: 1 },
    summary: {
      type: 'object',
      required: ['total', 'passed', 'failed', 'uniqueIds'],
      properties: {
        total: { type: 'integer', minimum: 1 },
        passed: { type: 'integer', minimum: 1 },
        failed: { const: 0 },
        uniqueIds: { type: 'integer', minimum: 1 },
      },
    },
  },
  $defs: {
    manifest: {
      type: 'object',
      required: ['path', 'bytes', 'lines', 'sha256'],
      additionalProperties: false,
      properties: {
        path: { type: 'string', minLength: 1 },
        bytes: { type: 'integer', minimum: 1 },
        lines: { type: 'integer', minimum: 1 },
        sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
      },
    },
  },
};

const schemaText = stableJson(schema);
const doorContractText = stableJson(doorContract);
const eventObjectCameraText = stableJson(eventObjectCameraContract);
const schemaManifest = manifestFor(`${outputDirectoryRelative}/schema.json`, schemaText);
const doorContractManifest = manifestFor(
  `${outputDirectoryRelative}/door-linkmob-callgraph-contract.json`,
  doorContractText,
);
const eventObjectCameraManifest = manifestFor(
  `${outputDirectoryRelative}/event-object-camera-contract.json`,
  eventObjectCameraText,
);
const scriptManifest = manifestFor(
  'gayax-web/scripts/verify-e107-door-linkmob-event.mjs',
  fs.readFileSync(scriptPath, 'utf8'),
);

const evidence = {
  schema: 'gayax-e107-door-linkmob-event-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: {
    date: ROUND.date,
    index: ROUND.index,
    evidenceId: ROUND.evidenceId,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
  },
  routes: {
    primary: ROUND.primaryRoutes,
    related: ROUND.relatedRoutes,
  },
  status: ROUND.status,
  evidenceLayers: {
    staticBinaryInstructions: true,
    deterministicDataCensus: true,
    memoryOnlyRuntimeFixtures: false,
    liveCapture: false,
    webConsumption: false,
    interpretation:
      'All claims are static instruction calls, byte-anchored state machines, deterministic archive/table census or schema contracts; no live process or network observation.',
  },
  inputs: [
    zonedResult.identity,
    gamedResult.identity,
    accountdResult.identity,
    muxResult.identity,
    clientResult.identity,
    environmentResult.identity,
    objectsResult.identity,
    contentResult.identity,
    clientMapResult.identity,
    tobjectsResult.identity,
    specialsTextResult.identity,
  ],
  dependencies: [
    e95Result.identity,
    patrolNodesExtractorResult.identity,
    legacyMysqlParserResult.identity,
  ],
  binaryStructure,
  zonedFunctionEvidence,
  cameraFunctionEvidence,
  doorContract,
  linkmobCallgraphContract,
  eventObjectCameraContract,
  scriptManifest,
  schemaManifest,
  doorContractManifest,
  eventObjectCameraManifest,
  findings,
  corrections,
  residuals,
  statusProposals,
  targetAcceptance,
  implementationRequirements,
  readonlyBoundary,
  assertions: assertionList,
  summary: assertionSummary,
};
const evidenceText = stableJson(evidence);
const evidenceManifest = manifestFor(`${outputDirectoryRelative}/evidence.json`, evidenceText);

const manifest = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e107-door-linkmob-event-manifest-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: {
    primary: ROUND.primaryRoutes,
    related: ROUND.relatedRoutes,
  },
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  schema: schemaManifest,
  doorLinkmobCallgraphContract: doorContractManifest,
  eventObjectCameraContract: eventObjectCameraManifest,
  evidence: evidenceManifest,
  expectedFiles: [
    'door-linkmob-callgraph-contract.json',
    'event-object-camera-contract.json',
    'evidence.json',
    'manifest.json',
    'schema.json',
  ],
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    unexpectedTopLevelEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary,
};
const manifestText = stableJson(manifest);

const outputTexts = {
  'door-linkmob-callgraph-contract.json': doorContractText,
  'event-object-camera-contract.json': eventObjectCameraText,
  'evidence.json': evidenceText,
  'manifest.json': manifestText,
  'schema.json': schemaText,
};
const outputNames = Object.keys(outputTexts).sort();
const serializedOutputs = Object.fromEntries(
  outputNames.map((fileName) => {
    const buffer = Buffer.from(outputTexts[fileName], 'utf8');
    return [fileName, { buffer, bytes: buffer.length, sha256: sha256(buffer) }];
  }),
);

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of outputNames) {
    fs.writeFileSync(path.join(outputDirectory, fileName), serializedOutputs[fileName].buffer);
  }
}

const readbackMismatches = [];
for (const fileName of outputNames) {
  const targetPath = path.join(outputDirectory, fileName);
  if (!fs.existsSync(targetPath)) {
    readbackMismatches.push({ fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = serializedOutputs[fileName].buffer;
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      fileName,
      reason: onDisk.length !== expected.length ? 'length-mismatch' : 'byte-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
    });
  }
}
const unexpectedEntries = fs.existsSync(outputDirectory)
  ? fs
      .readdirSync(outputDirectory, { withFileTypes: true })
      .filter((entry) => !outputNames.includes(entry.name))
      .map((entry) => ({
        name: entry.name,
        kind: entry.isDirectory() ? 'directory' : 'file-or-other',
      }))
      .sort((left, right) => left.name.localeCompare(right.name))
  : [];

if (assertionSummary.failed !== 0 || assertionSummary.uniqueIds !== assertionSummary.total) {
  throw new Error(`assertion summary failed: ${stableJson(assertionSummary)}`);
}
if (outputNames.length !== 5) {
  throw new Error(`expected 5 output files, got ${outputNames.length}`);
}
if (readbackMismatches.length !== 0) {
  throw new Error(`readback mismatches: ${stableJson(readbackMismatches)}`);
}
if (unexpectedEntries.length !== 0) {
  throw new Error(`unexpected output entries: ${stableJson(unexpectedEntries)}`);
}

const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: {
    primary: ROUND.primaryRoutes,
    related: ROUND.relatedRoutes,
  },
  status: ROUND.status,
  assertions: {
    total: assertionSummary.total,
    passed: assertionSummary.passed,
    failed: assertionSummary.failed,
    uniqueIds: assertionSummary.uniqueIds,
  },
  readback: {
    checked: outputNames.length,
    matched: outputNames.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    ...Object.fromEntries(
      outputNames.map((fileName) => [
        fileName,
        {
          bytes: serializedOutputs[fileName].bytes,
          sha256: serializedOutputs[fileName].sha256,
        },
      ]),
    ),
  },
  counts: {
    findings: findings.length,
    corrections: corrections.length,
    residuals: residuals.length,
    statusProposals: statusProposals.length,
    targetAcceptance: targetAcceptance.length,
    implementationRequirements: implementationRequirements.length,
    zonedFunctions: Object.keys(zonedFunctionEvidence).length,
    cameraFunctions: Object.keys(cameraFunctionEvidence).length,
    state170Instances: state170PatternMatches.length,
    state170Mask200Instances: state170Mask200Matches.length,
    failedJoinRows: failedJoinRows.length,
    unresolvedType4Rows: unresolvedType4Rows.length,
  },
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
