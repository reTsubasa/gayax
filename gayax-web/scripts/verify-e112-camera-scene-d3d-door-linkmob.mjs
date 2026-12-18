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
  index: 62,
  evidenceId: 'E112',
  issue: '#59',
  routeKey: 'R62E112',
  primaryRoutes: Object.freeze(['RR-07-U09', 'RR-07-U06', 'RR-07-U03']),
  relatedRoutes: Object.freeze(['RR-06']),
  status: 'mixed',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e112-camera-door-linkmob';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e112-camera-door-linkmob');
const writeMode = process.argv.includes('--write');

const serverRoot = process.env.GAYAX_E112_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E112_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const zonedPath = process.env.GAYAX_E112_ZONED_PATH
  ? path.resolve(process.env.GAYAX_E112_ZONED_PATH)
  : path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned');
const zonedDirectory = path.dirname(zonedPath);
const gamedPath = process.env.GAYAX_E112_GAMED_PATH
  ? path.resolve(process.env.GAYAX_E112_GAMED_PATH)
  : path.join(zonedDirectory, 'gamed');
const accountdPath = process.env.GAYAX_E112_ACCOUNTD_PATH
  ? path.resolve(process.env.GAYAX_E112_ACCOUNTD_PATH)
  : path.join(zonedDirectory, 'accountd');
const muxPath = process.env.GAYAX_E112_MUX_PATH
  ? path.resolve(process.env.GAYAX_E112_MUX_PATH)
  : path.join(serverRoot, 'game', 'newworld', 'mux', 'mux');
const clientPath = process.env.GAYAX_E112_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E112_CLIENT_BIN)
  : path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
const importsDirectory = process.env.GAYAX_E112_IMPORTS_DIR
  ? path.resolve(process.env.GAYAX_E112_IMPORTS_DIR)
  : path.join(projectRoot, 'imports');
const specialsTextPath = process.env.GAYAX_E112_SPECIALS_TEXT
  ? path.resolve(process.env.GAYAX_E112_SPECIALS_TEXT)
  : path.join(importsDirectory, 'gayax-tobjects', 'text', 'specials', 'specials.txt');
const vmdkDirectory = process.env.GAYAX_E112_VMDK_DIR
  ? path.resolve(process.env.GAYAX_E112_VMDK_DIR)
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
    expected: [
      { caller: 'propagate_goal_to_soldiers', site: 0x081177f5 },
      { caller: 'begin_walk_to_goal_linkmob', site: 0x081178c7 },
    ],
  },
  {
    target: 'begin_walk_to_goal',
    expected: [
      { caller: 'begin_walk_to_goal_linkmob', site: 0x081178b2 },
      { caller: 'begin_walk_to_goal_linkmob', site: 0x0811791a },
    ],
  },
  {
    target: 'npc_request_action',
    expected: [
      { caller: 'idle_npc_hate_aggro', site: 0x08091247 },
      { caller: 'idle_npc_visible_aggro', site: 0x0809158e },
    ],
  },
  {
    target: 'tick_spawngroup_repop_check',
    expected: [{ caller: 'tick_update', site: 0x08062896 }],
  },
  {
    target: 'spawn_linkmob_in_group',
    expected: [{ caller: 'tick_spawngroup_repop_check', site: 0x08061ec5 }],
  },
  {
    target: 'relocate_linkmob_randomwalk_goal',
    expected: [{ caller: 'propagate_goal_to_soldiers', site: 0x0811786b }],
  },
  {
    target: 'ask_help_linkmob_fellow',
    expected: [{ caller: 'npc_request_action', site: 0x08112ac5 }],
  },
  {
    target: 'idle_npc_hate_aggro',
    expected: [{ caller: 'perform_idlenpc', site: 0x08092393 }],
  },
  {
    target: 'idle_npc_visible_aggro',
    expected: [{ caller: 'perform_idlenpc', site: 0x080923b3 }],
  },
  {
    target: 'tick_update',
    expected: [{ caller: 'heartbeat', site: 0x080633ba }],
  },
]);

const CAMERA_FUNCTION_SPECS = Object.freeze([
  { id: 'registrar', address: 0x00401260, bytes: 24, sha256: 'b2f6df9d506d0f169aa7326d3e61aee484317183f36c2ce874d0d0270558f0e9' },
  { id: 'accumulator_ctor', address: 0x005aa510, bytes: 44, sha256: 'e8f6288ffe2b1b331b05226d8366d42e759a3ec2bc7689d158b1aab0bcff605a' },
  { id: 'accumulator_base_ctor', address: 0x005a9e30, bytes: 97, sha256: 'c9b18f0413793e098baf7edc6b5ce9828f6df30f75356768fc07de317aa65381' },
  { id: 'sorter_ctor', address: 0x005ccac0, bytes: 58, sha256: '8d2c50439ced4e102102ac43cd266dc74716ae441a328ee1ef8b579690be9cf8' },
  { id: 'collect', address: 0x0043bb40, bytes: 276, sha256: 'c3426762b66839b09416ddf4ac2032609a75505623ac699442219b8ef29e7ff1' },
  { id: 'commit', address: 0x005aa050, bytes: 297, sha256: 'cc92367ca63c24958871c7faed283ffedd653751904edddcaeac384c96a710e6' },
  { id: 'handoff', address: 0x005cb3c0, bytes: 271, sha256: 'b8c94d0474159cb0c1f1279c37be005205132ea64ac8069998ef89c6fe84f665' },
  { id: 'sorter_sort', address: 0x005ccba0, bytes: 510, sha256: '3c1a25f6b6bb228c8e09cde2d0c2fcb6682ebc2e92568cbe979e47db0cc0e06c' },
  { id: 'project_aabb', address: 0x005a7be0, bytes: 1_831, sha256: 'f15346b34db97b1c4aeb5d1f365746f7d49edc23788212d658c091ba3077589a' },
  { id: 'final_comparator', address: 0x005cd110, bytes: 327, sha256: '09dd70bfb0563d07f4809bc9034155ea02532ce09d96b3d318426f46b4baa3c0' },
  { id: 'final_group_sort', address: 0x005cd080, bytes: 141, sha256: '6cde206504bf33b814c626bdf788df30add195c58b97a5bbf7e07d5bc0f329eb' },
  { id: 'sorter_reset', address: 0x005ccda0, bytes: 8, sha256: '36acd39b732ce6c7bb5fb1585047e27f97f5fb040dec3e2dd6156638bf9166ac' },
  { id: 'sorter_next', address: 0x005ccdb0, bytes: 23, sha256: '7ff1e3de7c39acc6b7722d2822700ce4c3a4150a7eebf1f560eb009ef72a5451' },
  { id: 'sorter_release', address: 0x005ccdd0, bytes: 49, sha256: '3757c341fdf9f9aa52b71cd4fa688c74f2e5d7e9536ff1051fddd0d069fc6707' },
  { id: 'z_sort', address: 0x005cd040, bytes: 59, sha256: 'a9f5a4d035dcfe49a5c8c0687598a611d2cb674542a986dd5afdb7081d9be38e' },
  { id: 'z_group', address: 0x005ccf30, bytes: 131, sha256: '111ff58dac08f3cb646665f76913ad06428f09e6cbaef972ed287e481cbabf15' },
  { id: 'y_sort', address: 0x005cd000, bytes: 59, sha256: '374d6d00b3cc61840b8012e304f8cf99ba2e3878eeca38327b17888aa69320ab' },
  { id: 'y_group', address: 0x005ccea0, bytes: 131, sha256: '9c2dde3672526b3f3a3b9a2091f679050d57d75d10b056c107e436f92254a947' },
  { id: 'x_sort', address: 0x005ccfc0, bytes: 59, sha256: '577ce683f78ee7bd4110630e0a0260a17fefcbad1f27c821ed0fae7b1e609136' },
  { id: 'x_group', address: 0x005cce10, bytes: 131, sha256: '7d5da4e77e0a8f72c9a386600fc1719608b42b8c87d4f145c721d3977f2d02e7' },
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

function assert(category, id, condition, detail) {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  const passed = Boolean(condition);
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
    section.name = readCString(
      buffer,
      sectionNameTable.fileOffset + section.nameOffset,
    );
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
      const info = buffer.readUInt8(offset + 12);
      entries.push({
        index: Math.floor((offset - section.fileOffset) / section.entrySize),
        name: readCString(
          buffer,
          stringTable.fileOffset + buffer.readUInt32LE(offset),
        ),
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
  assert('elf-structure', `${id}_has_symtab`, symtab.section !== null, `${symtab.entries.length}`);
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
    assert('elf-structure', `${id}_unique_symbol_${name}`, matches.length === 1, `${matches.length}`);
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
assertEqual('elf-structure', 'zoned_program_header_count', zonedElf.programHeaderCount, 6);
assertEqual('elf-structure', 'zoned_section_header_count', zonedElf.sectionHeaderCount, 29);
for (const id of ['zoned', 'gamed', 'accountd']) {
  const elf = elfResults[id];
  assert(
    'elf-structure',
    `${id}_has_dynsym_and_relocs`,
    ['.dynsym', '.rel.dyn', '.rel.plt'].every((name) =>
      elf.sections.some((section) => section.name === name),
    ),
    id,
  );
}
assert(
  'elf-structure',
  'mux_without_dynsym_and_relocs',
  ['.dynsym', '.rel.dyn', '.rel.plt'].every(
    (name) => !elfResults.mux.sections.some((section) => section.name === name),
  ),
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
    { name: '.text', virtualSize: 2_541_922, virtualAddress: 0x1000, rawSize: 2_543_616, rawOffset: 0x1000 },
    { name: '.rdata', virtualSize: 1_576_578, virtualAddress: 0x26e000, rawSize: 1_576_960, rawOffset: 0x26e000 },
    { name: '.data', virtualSize: 870_676, virtualAddress: 0x3ef000, rawSize: 155_648, rawOffset: 0x3ef000 },
    { name: '.data1', virtualSize: 2_336, virtualAddress: 0x4c4000, rawSize: 4_096, rawOffset: 0x415000 },
    { name: '.rsrc', virtualSize: 53_112, virtualAddress: 0x4c5000, rawSize: 53_248, rawOffset: 0x416000 },
  ]);
  function virtualToFileOffset(address, size = 1) {
    const relativeAddress = address - imageBase;
    const section = sections.find(
      (candidate) =>
        relativeAddress >= candidate.virtualAddress &&
        relativeAddress + size <= candidate.virtualAddress + candidate.rawSize,
    );
    return section ? section.rawOffset + relativeAddress - section.virtualAddress : -1;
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
  return { sectionCount, imageBase, sections, virtualToFileOffset, readVirtual };
}

const clientPe = parseClientPe(clientResult.bytes);

function assertBytesAt(category, id, reader, address, expectedHex) {
  const expected = Buffer.from(expectedHex, 'hex');
  const bytes = reader.readVirtual(address, expected.length, `${id}_span`);
  assert(category, id, bytes.equals(expected), `${hex(address)}: ${bytes.toString('hex')} == ${expectedHex}`);
  return { address: hex(address), bytes: bytes.toString('hex') };
}

function assertDirectCall(category, id, reader, site, target, opcode = 0xe8) {
  const bytes = reader.readVirtual(site, 5, `direct_call_${id}`);
  const actualTarget = (site + 5 + bytes.readInt32LE(1)) >>> 0;
  assert(category, `${id}_opcode`, bytes[0] === opcode, bytes.toString('hex'));
  assertEqual(category, `${id}_target`, actualTarget, target);
  return { site: hex(site), target: hex(target), bytes: bytes.toString('hex') };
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

function findDirectCallSitesInSpan(bytes, baseAddress, targetAddress) {
  const sites = [];
  for (let index = 0; index + 5 <= bytes.length; index += 1) {
    if (bytes[index] !== 0xe8) continue;
    const site = (baseAddress + index) >>> 0;
    const target = (site + 5 + bytes.readInt32LE(index + 1)) >>> 0;
    if (target === targetAddress) {
      sites.push({
        site: hex(site),
        target: hex(target),
        bytes: bytes.subarray(index, index + 5).toString('hex'),
      });
    }
  }
  return sites;
}

function resolveFunctionAt(elf, address) {
  let match = null;
  for (const symbol of elf.functions) {
    if (symbol.value <= address && address < symbol.value + symbol.size) match = symbol;
    if (symbol.value > address) break;
  }
  return match;
}

function findDirectCallers(elf, targetAddress) {
  const callers = [];
  for (const section of elf.execSections) {
    const bytes = elf.buffer.subarray(section.fileOffset, section.fileOffset + section.size);
    for (let index = 0; index + 5 <= bytes.length; index += 1) {
      if (bytes[index] !== 0xe8) continue;
      const site = (section.address + index) >>> 0;
      if (((site + 5 + bytes.readInt32LE(index + 1)) >>> 0) !== targetAddress) continue;
      callers.push({
        caller: resolveFunctionAt(elf, site)?.name ?? null,
        site: hex(site),
        target: hex(targetAddress),
        bytes: bytes.subarray(index, index + 5).toString('hex'),
      });
    }
  }
  return callers.sort((left, right) => left.site.localeCompare(right.site));
}

function scanExecRel32Targets(elf, targetAddress) {
  const matches = [];
  for (const section of elf.execSections) {
    const bytes = elf.buffer.subarray(section.fileOffset, section.fileOffset + section.size);
    for (let index = 0; index + 5 <= bytes.length; index += 1) {
      if (bytes[index] !== 0xe8 && bytes[index] !== 0xe9) continue;
      const site = (section.address + index) >>> 0;
      if (((site + 5 + bytes.readInt32LE(index + 1)) >>> 0) !== targetAddress) continue;
      matches.push({
        section: section.name,
        opcode: bytes[index] === 0xe8 ? 'call' : 'jmp',
        site: hex(site),
        target: hex(targetAddress),
        bytes: bytes.subarray(index, index + 5).toString('hex'),
      });
    }
  }
  return matches;
}

function scanAbsoluteVaBySection(elf, targetAddress) {
  const bySection = {};
  for (const section of elf.nonNobitsSections) {
    const bytes = elf.buffer.subarray(section.fileOffset, section.fileOffset + section.size);
    const occurrences = countLittleEndianVa(bytes, targetAddress);
    if (occurrences.length > 0) {
      bySection[section.name] = {
        count: occurrences.length,
        addresses: occurrences.map((offset) => hex((section.address + offset) >>> 0)),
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
    for (let offset = section.fileOffset; offset + 8 <= section.fileOffset + section.size; offset += section.entrySize || 8) {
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
    Object.entries(elfResults).map(([id, elf]) => [
      id,
      {
        bytes: elf.buffer.length,
        sha256: sha256(elf.buffer),
        logicalPath:
          id === 'zoned'
            ? INPUT_SPECS.zoned.logicalPath
            : id === 'gamed'
              ? INPUT_SPECS.gamed.logicalPath
              : id === 'accountd'
                ? INPUT_SPECS.accountd.logicalPath
                : INPUT_SPECS.mux.logicalPath,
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
    ]),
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
  assertEqual('zoned-functions', `symbol_address_${spec.name}`, symbol.value, spec.address);
  assertEqual('zoned-functions', `symbol_bytes_${spec.name}`, symbol.size, spec.bytes);
  assertEqual('zoned-functions', `symbol_bind_${spec.name}`, symbol.bind, 1);
  assertEqual('zoned-functions', `symbol_type_${spec.name}`, symbol.type, 2);
  assertEqual('zoned-functions', `symbol_section_${spec.name}`, symbol.sectionIndex, 12);
  const bytes = zonedElf.readVirtual(symbol.value, symbol.size, `span_${spec.name}`);
  const digest = sha256(bytes);
  assertEqual('zoned-functions', `symbol_sha256_${spec.name}`, digest, spec.sha256);
  zonedFunctionVectors.set(spec.name, { address: symbol.value, bytes, sha256: digest });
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
  interpretSingleToDoUpChangeTarget: findDirectCallSitesInSpan(
    zonedFunctionVectors.get('interpret_single').bytes,
    0x08068820,
    0x0806aea8,
  ),
  doUpChangeTargetToChangeStatus: findDirectCallSitesInSpan(
    zonedFunctionVectors.get('DoUpChangeTarget').bytes,
    0x0806aea8,
    0x080f9f88,
  ),
};
assertDeepEqual('door-callgraph', 'interpret_single_call', doorCalls.interpretSingleToDoUpChangeTarget, [
  { site: '0x08069971', target: '0x0806aea8', bytes: 'e832150000' },
]);
assertDeepEqual('door-callgraph', 'DoUpChangeTarget_call', doorCalls.doUpChangeTargetToChangeStatus, [
  { site: '0x0806b03f', target: '0x080f9f88', bytes: 'e844ef0800' },
]);

const doorCallEvidence = [
  assertDirectCall('door-callgraph', 'interpret_single_call_DoUpChangeTarget', zonedElf, 0x08069971, 0x0806aea8),
  assertDirectCall('door-callgraph', 'DoUpChangeTarget_call_change_status', zonedElf, 0x0806b03f, 0x080f9f88),
  assertDirectCall('door-callgraph', 'change_status_call_time', zonedElf, 0x080f9fc7, 0x08049dc0),
  assertDirectCall('door-callgraph', 'change_status_call_dirty', zonedElf, 0x080fa01f, 0x080b4660),
  assertDirectCall('door-callgraph', 'change_status_call_hint', zonedElf, 0x080fa02d, 0x080b5680),
  assertDirectCall('door-callgraph', 'tick_door_call_dirty', zonedElf, 0x0806217a, 0x080b4660),
  assertDirectCall('door-callgraph', 'tick_door_call_hint', zonedElf, 0x08062188, 0x080b5680),
];

const doorAnchors = {
  doUpChangeTargetState200Read: assertBytesAt('door-anchors', 'doUpChangeTarget_state200_and', zonedElf, 0x0806af07, '8b80700100002500020000'),
  doUpChangeTargetTypeGuard: assertBytesAt('door-anchors', 'doUpChangeTarget_target_type_guard', zonedElf, 0x0806b027, '8b45f0668b400425feff00006683f810750e'),
  changeStatusCategory11: assertBytesAt('door-anchors', 'change_status_category11', zonedElf, 0x080f9fd2, '668378060b'),
  changeStatusCmp100: assertBytesAt('door-anchors', 'change_status_cmp100', zonedElf, 0x080f9fdc, '81b87001000000010000'),
  changeStatusWrite200: assertBytesAt('door-anchors', 'change_status_write200', zonedElf, 0x080f9feb, 'c7807001000000020000'),
  changeStatusTimestampCopy: assertBytesAt('door-anchors', 'change_status_timestamp_copy', zonedElf, 0x080fa004, '89422c'),
  changeStatusWrite100: assertBytesAt('door-anchors', 'change_status_write100', zonedElf, 0x080fa00f, 'c7807001000000010000'),
  tickDoorCategory11: assertBytesAt('door-anchors', 'tick_door_category11', zonedElf, 0x0806211b, '8078160b'),
  tickDoorCmp200: assertBytesAt('door-anchors', 'tick_door_cmp200', zonedElf, 0x08062143, '81b87001000000020000'),
  tickDoorTimestamp: assertBytesAt('door-anchors', 'tick_door_timestamp', zonedElf, 0x08062153, '8b45fc8b502c8b450829d0'),
  tickDoorStrictNineSeconds: assertBytesAt('door-anchors', 'tick_door_gt9', zonedElf, 0x0806215e, '83f8090f8e3f010000'),
  tickDoorWrite100: assertBytesAt('door-anchors', 'tick_door_write100', zonedElf, 0x0806216a, 'c7807001000000010000'),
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
  for (const [opcode, kind, reg] of [[0x81, 'cmp', 7], [0xc7, 'mov', 0]]) {
    for (const value of [0x100, 0x200]) {
      for (const base of baseRegisters) {
        patterns.push({
          kind,
          value: `0x${value.toString(16)}`,
          base: base.name,
          bytes: Buffer.from([
            opcode,
            0x80 | (reg << 3) | base.modrmOffset,
            ...(base.sib ? [0x24] : []),
            0x70, 0x01, 0x00, 0x00,
            value & 0xff, (value >>> 8) & 0xff, 0x00, 0x00,
          ]),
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
      const bytes = elf.buffer.subarray(section.fileOffset, section.fileOffset + section.size);
      for (const pattern of patterns) {
        let from = 0;
        while ((from = bytes.indexOf(pattern.bytes, from)) !== -1) {
          matches.push({
            elf: elfId,
            section: section.name,
            address: (section.address + from) >>> 0,
            kind: pattern.kind,
            value: pattern.value,
            base: pattern.base,
            bytes: pattern.bytes.toString('hex'),
          });
          from += 1;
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
    [0, 'eax', 0x80], [1, 'ecx', 0x81], [2, 'edx', 0x82], [3, 'ebx', 0x83],
    [5, 'ebp', 0x85], [6, 'esi', 0x86], [7, 'edi', 0x87],
  ];
  for (const [elfId, elf] of Object.entries(elves)) {
    for (const section of elf.execSections) {
      const bytes = elf.buffer.subarray(section.fileOffset, section.fileOffset + section.size);
      for (let index = 0; index + 11 <= bytes.length; index += 1) {
        if (bytes[index] !== 0x8b) continue;
        const modrm = bytes[index + 1];
        const base = modrmBases.find((entry) => entry[2] === modrm);
        if (
          base &&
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
assertDeepEqual('door-census', 'state170_cmp200', state170Groups.cmp200, [
  { address: '0x08062143', elf: 'zoned', section: '.text' },
]);
assertDeepEqual('door-census', 'state170_cmp100', state170Groups.cmp100, [
  { address: '0x080f9fdc', elf: 'zoned', section: '.text' },
]);
assertDeepEqual('door-census', 'state170_mov200', state170Groups.mov200, [
  { address: '0x080f9feb', elf: 'zoned', section: '.text' },
]);
assertDeepEqual('door-census', 'state170_mov100', state170Groups.mov100, [
  { address: '0x0806216a', elf: 'zoned', section: '.text' },
  { address: '0x080fa00f', elf: 'zoned', section: '.text' },
]);

const state170Mask200Matches = scanState170Mask200(elfResults);
assertEqual('door-census', 'state170_mask200_total', state170Mask200Matches.length, 462);
assertEqual('door-census', 'state170_mask200_zoned_only', state170Mask200Matches.every((m) => m.elf === 'zoned'), true);
assertDeepEqual(
  'door-census',
  'state170_mask200_modrm_counts',
  {
    '0x80': state170Mask200Matches.filter((m) => m.modrm === '0x80').length,
    '0x82': state170Mask200Matches.filter((m) => m.modrm === '0x82').length,
    other: state170Mask200Matches.filter((m) => !['0x80', '0x82'].includes(m.modrm)).length,
  },
  { '0x80': 460, '0x82': 2, other: 0 },
);

const attackableCategoryAnchors = {};
for (const [category, expected] of Object.entries({ 1: 1, 5: 1, 6: 1, 10: 1, 12: 2 })) {
  const pattern = `66837806${Number(category).toString(16).padStart(2, '0')}`;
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
  assertEqual('door-attackable', `attackable_category_${category}`, addresses.length, expected);
}
assertEqual(
  'door-attackable',
  'attackable_category_11_absent',
  zonedFunctionVectors.get('is_attackable_object').bytes.includes(Buffer.from('668378060b', 'hex')),
  false,
);
assertBytesAt(
  'door-attackable',
  'attackable_category12_world_gate',
  zonedElf,
  0x080baec4,
  '837d0800750ab800000000e97d0000008b450c668378060c750ab801000000eb6c',
);
assertBytesAt('door-attackable', 'attackable_category12_branch', zonedElf, 0x080baeb3, '668378060c740a');

const e95HandlerMatches = e95HandlerMatrix.handlers.filter(
  (handler) => handler.process === 'zoned' && handler.handler === 'DoUpChangeTarget',
);
assertEqual('e95-link', 'e95_DoUpChangeTarget_count', e95HandlerMatches.length, 1);
const e95DoorHandler = e95HandlerMatches[0];
assertEqual('e95-link', 'e95_DoUpChangeTarget_address', e95DoorHandler.address, '0x0806aea8');
assertEqual('e95-link', 'e95_DoUpChangeTarget_size', e95DoorHandler.symbolSize, 811);
assertEqual(
  'e95-link',
  'e95_DoUpChangeTarget_sha256',
  e95DoorHandler.spanSha256,
  ZONED_FUNCTION_SPECS.find((spec) => spec.name === 'DoUpChangeTarget').sha256,
);
assertDeepEqual('e95-link', 'e95_DoUpChangeTarget_opcodes', e95DoorHandler.opcodes, ['0x8002']);

const state170Census = {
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
    total: state170Mask200Matches.length,
    byModrm: {
      '0x80': state170Mask200Matches.filter((m) => m.modrm === '0x80').length,
      '0x82': state170Mask200Matches.filter((m) => m.modrm === '0x82').length,
    },
    allZoned: state170Mask200Matches.every((m) => m.elf === 'zoned'),
    firstSites: state170Mask200Matches.slice(0, 8).map((m) => ({
      address: hex(m.address),
      modrm: m.modrm,
      base: m.base,
    })),
    knownDoUpChangeTargetSite: '0x0806af07',
  },
};

const doorContract = {
  functions: Object.fromEntries(
    ['interpret_single', 'DoUpChangeTarget', 'change_object_status_announce', 'tick_object_door_manage', 'is_attackable_object']
      .map((name) => [name, zonedFunctionEvidence[name]]),
  ),
  e95OpcodeBinding: {
    dependency: E95_HANDLER_MATRIX_SPEC.logicalPath,
    process: e95DoorHandler.process,
    handler: e95DoorHandler.handler,
    address: e95DoorHandler.address,
    symbolSize: e95DoorHandler.symbolSize,
    spanSha256: e95DoorHandler.spanSha256,
    opcode: '0x8002',
  },
  callGraph: {
    interpret_single: { toDoUpChangeTarget: doorCalls.interpretSingleToDoUpChangeTarget },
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
      directCallEvidence: doorCallEvidence,
    },
    change_object_status_announce: {
      stateMachine: [
        'assert spawn raw type bits (spawn+4 & 0xfffe) == 0x10',
        'time(&stackNow)',
        'if category (spawn+6) != 11 => return',
        'if state170 == 0x100: write 0x200 and write now to (spawn+0x14)+0x2c',
        'else: write state170 = 0x100',
        'spawn_set_dirty_status(spawn); perform_hint_and_syncs(spawn)',
      ],
      anchors: doorAnchors,
    },
    tick_object_door_manage: {
      stateMachine: [
        'walk object list from global 0x083e89dc',
        'object category (object+0x16) == 11',
        'require spawn+0x170 == 0x200',
        'require (now - spawn+0x2c) > 9 seconds (cmp eax,9; jle returns)',
        'write spawn+0x170 = 0x100; spawn_set_dirty_status; perform_hint_and_syncs',
      ],
      anchors: doorAnchors,
    },
  },
  state170Census,
  attackableObjectCategories: {
    function: 'is_attackable_object',
    acceptedCategories: [1, 5, 6, 10, 12],
    doorCategory11Included: false,
    category12ShortCircuit: 'returns 1 when world argument is nonnull before object/castle/faction guards',
    anchors: attackableCategoryAnchors,
  },
  boundary: {
    closed: [
      'interpret_single -> DoUpChangeTarget -> change_object_status_announce static call chain',
      'category/state/timestamp transitions across all four deployed ELF images',
      '0x8002 handler binding, exact 0x200 writer census and category-11 attack exclusion',
    ],
    open: [
      'runtime actor path entering DoUpChangeTarget is not observed',
      'Event table is empty, so no live door-event payload is available',
    ],
  },
};

const helperReferenceCensus = {};
for (const helperName of LINKMOB_UNREFERENCED_HELPERS) {
  const spec = ZONED_FUNCTION_SPECS.find((entry) => entry.name === helperName);
  const perElf = {};
  let combinedVaSections = {};
  for (const [elfId, elf] of Object.entries(elfResults)) {
    const symtabMatches = elf.symtab.entries.filter((symbol) => symbol.name === helperName);
    const dynsymMatches = elf.dynsym.entries.filter(
      (symbol) => symbol.name === helperName || symbol.value === spec.address,
    );
    const relocations = scanRelocations(elf, helperName, spec.address);
    const execRel32 = scanExecRel32Targets(elf, spec.address);
    const absoluteVa = scanAbsoluteVaBySection(elf, spec.address);
    for (const [sectionName, entry] of Object.entries(absoluteVa)) {
      combinedVaSections[sectionName] = (combinedVaSections[sectionName] ?? 0) + entry.count;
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
  assertEqual('linkmob-references', `${helperName}_zoned_symtab`, perElf.zoned.symtabMatches.length, 1);
  for (const elfId of ['gamed', 'accountd', 'mux']) {
    assertEqual('linkmob-references', `${helperName}_${elfId}_symtab_absent`, perElf[elfId].symtabMatches.length, 0);
  }
  for (const [elfId, evidence] of Object.entries(perElf)) {
    assertEqual('linkmob-references', `${helperName}_${elfId}_dynsym_absent`, evidence.dynsymMatches.length, 0);
    assertEqual('linkmob-references', `${helperName}_${elfId}_relocs_absent`, evidence.relocations.length, 0);
    assertEqual('linkmob-references', `${helperName}_${elfId}_rel32_absent`, evidence.execRel32Targets.length, 0);
  }
  assertDeepEqual('linkmob-references', `${helperName}_absolute_va_sections`, combinedVaSections, {
    '.stab': 1,
    '.symtab': 1,
  });
  helperReferenceCensus[helperName] = {
    function: zonedFunctionEvidence[helperName],
    perElf,
    combinedAbsoluteVaSectionCounts: combinedVaSections,
    directOrLiteralReferenceCount: 0,
  };
}

const linkmobCallerCensus = [];
for (const expectation of LINKMOB_CALLER_EXPECTATIONS) {
  const spec = ZONED_FUNCTION_SPECS.find((entry) => entry.name === expectation.target);
  const actual = findDirectCallers(zonedElf, spec.address);
  assertDeepEqual(
    'linkmob-callers',
    `${expectation.target}_direct_callers`,
    actual.map((entry) => ({ caller: entry.caller, site: entry.site })),
    expectation.expected.map((entry) => ({ caller: entry.caller, site: hex(entry.site) })),
  );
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
  assertEqual('linkmob-callers', `${helperName}_direct_callers_zero`, callers.length, 0);
  linkmobCallerCensus.push({
    target: helperName,
    directCallers: callers,
    expectedReachability: [],
  });
}

const linkmobCallgraphContract = {
  functions: Object.fromEntries(
    [
      'heartbeat', 'tick_update', 'tick_spawngroup_repop_check', 'spawn_linkmob_in_group',
      'relocate_linkmob_randomwalk_goal', 'is_chief_linkmob', 'get_soldier_linkmob_spawnid',
      'ask_help_linkmob_fellow', 'propagate_goal_to_soldiers', 'begin_walk_to_goal_linkmob',
      'begin_walk_to_goal', 'npc_request_action', 'perform_idlenpc', 'idle_npc_hate_aggro',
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
  boundary:
    'No direct or literal reference exists in the four deployed images; runtime-indirect invocation cannot be excluded without live instrumentation.',
};

const eventSpecs = Object.entries(EVENT_FILE_SPECS).map(([key, spec]) => ({ key, path: spec.path }));
const eventExtraction = extractVmdkFiles(vmdkDirectory, eventSpecs);
assertEqual('event-table', 'vmdk_descriptor_name', eventExtraction.source.descriptorFile.name, VMDK_SPEC.name);
assertEqual('event-table', 'vmdk_descriptor_bytes', eventExtraction.source.descriptorFile.bytes, VMDK_SPEC.bytes);
assertEqual('event-table', 'vmdk_descriptor_sha256', eventExtraction.source.descriptorFile.sha256, VMDK_SPEC.sha256);
const eventFileEvidence = {};
for (const [key, expected] of Object.entries(EVENT_FILE_SPECS)) {
  const file = eventExtraction.files[key];
  assertEqual('event-table', `event_${key}_bytes`, file.buffer.length, expected.bytes);
  assertEqual('event-table', `event_${key}_sha256`, sha256(file.buffer), expected.sha256);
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
  'EventID', 'CauseType', 'CauseArg1', 'CauseArg2', 'EffectType', 'EffectDelay',
  'EffectArg1', 'EffectArg2', 'EffectArg3', 'ZoneID', 'CauseArgTime',
];
assertDeepEqual('event-table', 'event_columns', eventTable.columns.map((column) => column.name), expectedEventColumns);
assertEqual('event-table', 'event_frm_version', eventTable.frmVersion, 9);
assertEqual('event-table', 'event_mysql_version_id', eventTable.mysqlVersionId, 50015);
assertEqual('event-table', 'event_io_size', eventTable.ioSize, 4096);
assertEqual('event-table', 'event_record_length', eventTable.recordLength, 39);
assertEqual('event-table', 'event_physical_row_count', eventTable.physicalRowCount, 0);
assertEqual('event-table', 'event_active_row_count', eventTable.rows.length, 0);

const spawnGroupEventIdCensus = {
  objectsArchive: {
    rows: objectsArchive.spawnGroups.length,
    nonZeroEventIds: objectsArchive.spawnGroups.filter((row) => Number(row.EventID) !== 0).length,
  },
  contentArchive: {
    rows: contentArchive.spawnGroups.length,
    nonZeroEventIds: contentArchive.spawnGroups.filter((row) => Number(row.eventId) !== 0).length,
  },
};
assertDeepEqual('event-table', 'spawngroup_eventid_census', spawnGroupEventIdCensus, {
  objectsArchive: { rows: 32_069, nonZeroEventIds: 0 },
  contentArchive: { rows: 16_629, nonZeroEventIds: 0 },
});

const failedJoinRows = objectsArchive.objectSpawns
  .filter((row) => row.objectLookupStatus !== 'matched' || row.spawnGroupLookupStatus !== 'matched')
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
assertEqual('event-table', 'failed_join_missing_object_edges', failedJoinRows.filter((r) => r.objectLookupStatus === 'missing').length, 1);
assertEqual('event-table', 'failed_join_missing_spawngroup_edges', failedJoinRows.filter((r) => r.spawnGroupLookupStatus === 'missing').length, 2);

const rawType4BySourceZone = {};
let rawType4Total = 0;
for (const [sourceZoneKey, layout] of Object.entries(environmentArchive.rawLayoutsBySourceZone)) {
  const fromRecords = layout.records.filter((record) => record.type === 4).length;
  const declared = layout.typeCounts['4'] ?? 0;
  assertEqual('type4-census', `raw_type4_count_matches_${sourceZoneKey}`, fromRecords, declared);
  if (fromRecords > 0) rawType4BySourceZone[sourceZoneKey] = fromRecords;
  rawType4Total += fromRecords;
}
assertEqual('type4-census', 'raw_type4_total', rawType4Total, 1_147);

const modernLayoutKeys = Object.keys(environmentArchive.scatter.layoutsByZone)
  .map(Number)
  .sort((left, right) => left - right);
assertDeepEqual('type4-census', 'modern_zone_ids', modernLayoutKeys, [199, 299, 399, 410, 499, 599]);
assertDeepEqual(
  'type4-census',
  'client_map_world_base_ids',
  clientMapArchive.summary.worldBaseMapIds,
  ['199', '299', '399', '410', '499', '599'],
);
const modernSourceZoneIds = new Set(
  modernLayoutKeys.flatMap((zoneId) => environmentArchive.scatter.layoutsByZone[String(zoneId)].sourceZoneIds),
);
const modernRawType4BySourceZone = Object.fromEntries(
  Object.entries(rawType4BySourceZone).filter(([sourceZoneKey]) => modernSourceZoneIds.has(Number(sourceZoneKey))),
);
const nonModernRawType4BySourceZone = Object.fromEntries(
  Object.entries(rawType4BySourceZone).filter(([sourceZoneKey]) => !modernSourceZoneIds.has(Number(sourceZoneKey))),
);
const modernRawType4 = Object.values(modernRawType4BySourceZone).reduce((sum, count) => sum + count, 0);
const nonModernRawType4 = Object.values(nonModernRawType4BySourceZone).reduce((sum, count) => sum + count, 0);
assertEqual('type4-census', 'modern_raw_type4_total', modernRawType4, 1_083);
assertEqual('type4-census', 'non_modern_raw_type4_total', nonModernRawType4, 64);
assertDeepEqual('type4-census', 'non_modern_raw_type4_by_source_zone', nonModernRawType4BySourceZone, {
  120: 17,
  121: 24,
  221: 13,
  321: 10,
});

const rawRecordMap = new Map();
for (const [sourceZoneKey, layout] of Object.entries(environmentArchive.rawLayoutsBySourceZone)) {
  for (const record of layout.records) rawRecordMap.set(`${sourceZoneKey}:${record.recordIndex}`, record);
}
const seenCoverageKeys = new Set();
const coverageViolations = [];
const modernLayouts = [];
const unresolvedType4Rows = [];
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
      const key = `${record.sourceZoneId}:${record.recordIndex}`;
      if (seenCoverageKeys.has(key)) coverageViolations.push(`duplicate:${key}`);
      seenCoverageKeys.add(key);
      if (!layout.sourceZoneIds.includes(record.sourceZoneId)) coverageViolations.push(`source:${key}`);
      const rawRecord = rawRecordMap.get(key);
      if (!rawRecord) coverageViolations.push(`raw:${key}`);
      else if (rawRecord.type !== record.type) coverageViolations.push(`type:${key}`);
      else if (rawRecord.id !== record.id) coverageViolations.push(`id:${key}`);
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
  if (layoutType4 !== declaredType4) coverageViolations.push(`declared:${zoneId}:${layoutType4}:${declaredType4}`);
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
assertDeepEqual('modern-scatter', 'coverage_violations', coverageViolations, []);
assertEqual('modern-scatter', 'coverage_record_count', seenCoverageKeys.size, 6_136);
assertDeepEqual('modern-scatter', 'layouts', modernLayouts, [
  { modernZoneId: 199, sourceZoneIds: [100, 101, 102, 103, 104], rawType4Count: 184, mappedType4Count: 176, unresolvedType4Count: 8, outOfBoundsType4Count: 0, mappedRecordCount: 2561, unresolvedRecordCount: 8, outOfBoundsRecordCount: 0 },
  { modernZoneId: 299, sourceZoneIds: [200, 201, 202, 203, 204], rawType4Count: 642, mappedType4Count: 642, unresolvedType4Count: 0, outOfBoundsType4Count: 0, mappedRecordCount: 2198, unresolvedRecordCount: 0, outOfBoundsRecordCount: 0 },
  { modernZoneId: 399, sourceZoneIds: [300, 301, 302, 303, 304], rawType4Count: 159, mappedType4Count: 159, unresolvedType4Count: 0, outOfBoundsType4Count: 0, mappedRecordCount: 539, unresolvedRecordCount: 0, outOfBoundsRecordCount: 2 },
  { modernZoneId: 410, sourceZoneIds: [410], rawType4Count: 7, mappedType4Count: 7, unresolvedType4Count: 0, outOfBoundsType4Count: 0, mappedRecordCount: 13, unresolvedRecordCount: 0, outOfBoundsRecordCount: 0 },
  { modernZoneId: 499, sourceZoneIds: [400, 401, 402, 403, 404, 405, 406, 407, 408, 409], rawType4Count: 83, mappedType4Count: 83, unresolvedType4Count: 0, outOfBoundsType4Count: 0, mappedRecordCount: 499, unresolvedRecordCount: 0, outOfBoundsRecordCount: 0 },
  { modernZoneId: 599, sourceZoneIds: [500, 501, 502, 503], rawType4Count: 8, mappedType4Count: 8, unresolvedType4Count: 0, outOfBoundsType4Count: 0, mappedRecordCount: 316, unresolvedRecordCount: 0, outOfBoundsRecordCount: 0 },
]);
const modernMappedType4Count = modernLayouts.reduce((sum, row) => sum + row.mappedType4Count, 0);
const modernUnresolvedType4Count = modernLayouts.reduce((sum, row) => sum + row.unresolvedType4Count, 0);
const modernOutOfBoundsType4Count = modernLayouts.reduce((sum, row) => sum + row.outOfBoundsType4Count, 0);
assertEqual('modern-scatter', 'mapped_type4_total', modernMappedType4Count, 1_075);
assertEqual('modern-scatter', 'unresolved_type4_total', modernUnresolvedType4Count, 8);
assertEqual('modern-scatter', 'out_of_bounds_type4_total', modernOutOfBoundsType4Count, 0);
assertDeepEqual(
  'modern-scatter',
  'environment_scatter_summary_type4',
  {
    rawType4Count: environmentArchive.scatter.summary.rawType4Count,
    mappedType4Count: environmentArchive.scatter.summary.mappedType4Count,
    unresolvedType4ReferenceCount: environmentArchive.scatter.summary.unresolvedType4ReferenceCount,
    outOfBoundsType4Count: environmentArchive.scatter.summary.outOfBoundsType4Count,
  },
  { rawType4Count: 1_083, mappedType4Count: 1_075, unresolvedType4ReferenceCount: 8, outOfBoundsType4Count: 0 },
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
  const lines = buffer.toString('latin1').split(/\r?\n/);
  const records = [];
  const invalidLines = [];
  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const trimmed = lines[index].trim();
    if (trimmed.length === 0 || trimmed.startsWith('#')) continue;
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
  return { logicalLineCount: lines.length, invalidLines, records };
}
const specialsTable = parseSpecialsText(specialsTextResult.bytes);
assertEqual('specials-table', 'record_count', specialsTable.records.length, 100);
assertEqual('specials-table', 'logical_line_count', specialsTable.logicalLineCount, 101);
assertEqual('specials-table', 'ids_contiguous', specialsTable.records.every((record, index) => record.id === index), true);
assertDeepEqual('specials-table', 'invalid_lines', specialsTable.invalidLines, []);
const exactLanguageIds = specialsTable.records.filter((record) => record.fourthToken === 'lang').map((record) => record.id);
const nonMatchingFourthTokens = specialsTable.records
  .filter((record) => record.fourthToken !== null && record.fourthToken !== 'lang')
  .map((record) => ({ id: record.id, token: record.fourthToken }));
const missingFourthTokenIds = specialsTable.records.filter((record) => record.fourthToken === null).map((record) => record.id);
assertEqual('specials-table', 'fourth_token_lang_count', exactLanguageIds.length, 22);
assertDeepEqual('specials-table', 'fourth_token_non_lang', nonMatchingFourthTokens, [{ id: 49, token: 'lnag' }]);
assertEqual('specials-table', 'fourth_token_missing_count', missingFourthTokenIds.length, 77);
const tobjectsSpecialsArtifacts = tobjectsArchive.textArtifacts.filter(
  (entry) => entry.path?.replaceAll('\\', '/').toLowerCase() === 'imports/gayax-tobjects/text/specials/specials.txt',
);
assertEqual('specials-table', 'tobjects_specials_artifact_count', tobjectsSpecialsArtifacts.length, 1);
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

const eventTableContract = {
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
  spawnGroupEventIdCensus,
  boundary:
    'Event.MYD is zero bytes and both SpawnGroup imports contain EventID=0 only; no live event row can be reconstructed from these inputs.',
};

const type4ScatterContract = {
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
    idsContiguousFromZero: specialsTable.records.every((record, index) => record.id === index),
    fourthTokenLangCount: exactLanguageIds.length,
    fourthTokenNonLang: nonMatchingFourthTokens,
    fourthTokenMissingCount: missingFourthTokenIds.length,
    fourthTokenMissingIds: missingFourthTokenIds,
  },
  boundary:
    'Modern scatter uses environment.scatter.layoutsByZone[zone].records/unresolvedRecords; top-level environment.layoutsByZone[zone].records is not a substitute.',
};

const cameraFunctionEvidence = {};
const cameraFunctionVectors = new Map();
for (const spec of CAMERA_FUNCTION_SPECS) {
  const bytes = clientPe.readVirtual(spec.address, spec.bytes, `camera_span_${spec.id}`);
  const digest = sha256(bytes);
  assertEqual('camera-functions', `camera_sha256_${spec.id}`, digest, spec.sha256);
  cameraFunctionVectors.set(spec.id, { address: spec.address, bytes, sha256: digest });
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
    '0x0043bad0', '0x0043bac0', '0x005aa4c0', '0x005aa540', '0x005aa550',
    '0x005af4f0', '0x005aa560', '0x005aa570', '0x005b9e60', '0x006091a0',
    '0x006091a0', '0x005aa000', '0x005aa050', '0x0043bb40',
  ],
);
const sorterVtable = readU32Table(clientPe, 0x0067e0a8, 6, 'sorter_vtable');
assertDeepEqual(
  'camera-vtable',
  'sorter_vtable_entries',
  sorterVtable.map((entry) => hex(entry)),
  ['0x005ccb00', '0x005ccba0', '0x005ccda0', '0x005ccdb0', '0x005ccdd0', '0x00000000'],
);
assertEqual('camera-vtable', 'accumulator_vtable_collect_entry', accumulatorVtable[13], 0x0043bb40);
assertEqual('camera-vtable', 'accumulator_vtable_commit_entry', accumulatorVtable[12], 0x005aa050);
assertEqual('camera-vtable', 'sorter_vtable_sort_entry', sorterVtable[1], 0x005ccba0);

const registrarString = readCString(
  clientResult.bytes,
  clientPe.virtualToFileOffset(0x007fce58, 1),
);
assertEqual('camera-registrar', 'accumulator_class_name', registrarString, 'NiAlphaAccumulator');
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
  accumulatorAllocSize: assertBytesAt('camera-constructors', 'accumulator_ctor_push_4c', clientPe, 0x005aa511, '6a4c'),
  accumulatorBaseCall: assertDirectCall('camera-constructors', 'accumulator_ctor_base_call', clientPe, 0x005aa525, 0x005a9e30),
  accumulatorVptr: assertBytesAt('camera-constructors', 'accumulator_ctor_vptr', clientPe, 0x005aa52a, 'c706b0ec6600'),
  accumulatorDefaultFlag: assertBytesAt('camera-constructors', 'accumulator_ctor_flag48', clientPe, 0x005aa530, 'c6464801'),
  baseCtorSorterCall: assertDirectCall('camera-constructors', 'accumulator_base_ctor_sorter_call', clientPe, 0x005a9e3f, 0x005ccac0),
  baseCtorVptr: assertBytesAt('camera-constructors', 'accumulator_base_ctor_vptr', clientPe, 0x005a9e46, 'c70640cb6700'),
  sorterCtorVptr: assertBytesAt('camera-constructors', 'sorter_ctor_vptr', clientPe, 0x005ccade, 'c706a8e06700'),
  sorterCtorFlag34: assertBytesAt('camera-constructors', 'sorter_ctor_flag34', clientPe, 0x005ccaf0, '885e34'),
};

function anchorTable(category, entries) {
  return Object.fromEntries(
    entries.map(([id, address, expectedHex]) => [
      id,
      assertBytesAt(category, `${category}_${id}`, clientPe, address, expectedHex),
    ]),
  );
}

const cameraBehaviorAnchors = {
  collect: anchorTable('camera-collect', [
    ['collect_this8', 0x0043bb40, '8b5108'],
    ['collect_render_1a0', 0x0043bb43, '8b82a0010000'],
    ['collect_alpha_bit0', 0x0043bb58, 'f6401401'],
    ['collect_flag48', 0x0043bb62, '8a5948'],
    ['collect_flag2000', 0x0043bb69, '668b4014c1e80da801'],
    ['collect_source_220', 0x0043bb7c, '81c220020000'],
    ['collect_leaf_c4', 0x0043bb85, '05c4000000'],
    ['collect_return_one', 0x0043bc39, 'b001'],
    ['collect_return_zero', 0x0043bc4e, '32c0'],
  ]),
  commit: {
    ...anchorTable('camera-commit', [
      ['commit_vcall_sorter_sort', 0x005aa073, 'ff5004'],
      ['commit_vcall_sorter_reset', 0x005aa07a, 'ff5208'],
      ['commit_vcall_sorter_next', 0x005aa081, 'ff500c'],
      ['commit_copy_original_transform', 0x005aa092, '8db120020000'],
      ['commit_restore_leaf_transform', 0x005aa0bd, '8d90c4000000'],
      ['commit_vcall_sorter_next_loop', 0x005aa101, 'ff520c'],
      ['commit_vcall_sorter_release', 0x005aa117, 'ff5010'],
    ]),
    handoffCall: assertDirectCall('camera-commit', 'commit_call_handoff', clientPe, 0x005aa0dd, 0x005cb3c0),
    directCallsInBody: findDirectCallSitesInSpan(
      cameraFunctionVectors.get('commit').bytes,
      0x005aa050,
      0x005cb3c0,
    ),
  },
  handoff: {
    ...anchorTable('camera-handoff', [
      ['handoff_vcall_7c', 0x005cb3fe, 'ff507c'],
      ['handoff_vcall_78', 0x005cb427, 'ff5078'],
      ['handoff_vcall_80', 0x005cb455, 'ff9280000000'],
    ]),
    releaseBefore: assertDirectCall('camera-handoff', 'handoff_call_release_before', clientPe, 0x005cb3d6, 0x00408700),
    releaseAfter: assertDirectCall('camera-handoff', 'handoff_call_release_after', clientPe, 0x005cb40e, 0x00408700),
    directCalls: findDirectCallSitesInSpan(
      cameraFunctionVectors.get('handoff').bytes,
      0x005cb3c0,
      0x00408700,
    ),
  },
  sorter: {
    ...anchorTable('camera-sorter', [
      ['sorter_record_size_28', 0x005ccc24, '6a28'],
      ['sorter_record_flag20_zero', 0x005ccc35, 'c6472000'],
      ['sorter_z_comparator_address', 0x005cccc3, '6840d05c00'],
      ['sorter_y_comparator_address', 0x005ccd11, '6800d05c00'],
      ['sorter_x_comparator_address', 0x005ccd5f, '68c0cf5c00'],
      ['sorter_reset_cursor', 0x005ccda0, '8b4108894118c3'],
      ['sorter_next_tail', 0x005ccdb0, '8b411885c0740d488941188b49108b1481'],
    ]),
    projectCall: assertDirectCall('camera-sorter', 'sorter_call_project', clientPe, 0x005ccc74, 0x005a7be0),
    zGroupCall: assertDirectCall('camera-sorter', 'sorter_call_z_group', clientPe, 0x005cccee, 0x005ccf30),
    yGroupCall: assertDirectCall('camera-sorter', 'sorter_call_y_group', clientPe, 0x005ccd3c, 0x005ccea0),
    xGroupCall: assertDirectCall('camera-sorter', 'sorter_call_x_group', clientPe, 0x005ccd8a, 0x005cce10),
    finalGroupSortCall: assertDirectCall('camera-sorter', 'sorter_call_final_group_sort', clientPe, 0x005ccd91, 0x005cd080),
  },
  groups: anchorTable('camera-groups', [
    ['z_group_first_max_18', 0x005ccf49, '8b5218'],
    ['z_group_next_min_0c', 0x005ccf5c, 'd9450c'],
    ['z_group_next_max_18', 0x005ccf6a, 'd94518'],
    ['y_group_first_max_14', 0x005cceb9, '8b5214'],
    ['y_group_next_min_08', 0x005ccecc, 'd94508'],
    ['y_group_next_max_14', 0x005cceda, 'd94514'],
    ['x_group_first_max_10', 0x005cce29, '8b5210'],
    ['x_group_next_min_04', 0x005cce3c, 'd94504'],
    ['x_group_next_max_10', 0x005cce4a, 'd94510'],
  ]),
  finalComparator: anchorTable('camera-comparator', [
    ['comparator_x_separation_start', 0x005cd117, 'd94110568b742424d85e04'],
    ['comparator_y_separation_start', 0x005cd12d, 'd94610d85904'],
    ['comparator_z_a_before_b', 0x005cd160, 'd94118d85e0c'],
    ['comparator_z_b_before_a', 0x005cd175, 'd94618d8590c'],
    ['comparator_return_minus_one', 0x005cd16d, '83c8ff'],
    ['comparator_return_plus_one', 0x005cd182, 'b801000000'],
    ['comparator_object28_radius', 0x005cd196, 'd9420cd81dd8c76700'],
    ['comparator_zero_radius_fallback', 0x005cd1b6, 'd9056cc66700'],
    ['comparator_camera_vector_read', 0x005cd1ed, 'd900d8e2d95c2410'],
    ['comparator_return_zero', 0x005cd250, '33c0'],
  ]),
  project: anchorTable('camera-project', [
    ['project_camera_x84', 0x005a7bfc, 'd8a184000000'],
    ['project_camera_y88', 0x005a7c15, 'd8a188000000'],
    ['project_camera_z8c', 0x005a7c2e, 'd8a18c000000'],
    ['project_near_154', 0x005a7c3e, 'd8a154010000'],
    ['project_far_158', 0x005a7c38, 'd98158010000'],
    ['project_matrix_104', 0x005a7d73, 'd88904010000'],
    ['project_matrix_10c', 0x005a7d7b, 'd8890c010000'],
    ['project_matrix_110', 0x005a7d8d, 'd88110010000'],
    ['project_epsilon_1e6', 0x005a7cec, 'd81528ca6700'],
    ['project_epsilon_1e5', 0x005a7d93, 'd8158cca6700'],
    ['project_clamp_minus_one', 0x005a800c, 'd81d20ca6700'],
    ['project_clamp_one', 0x005a8030, 'd81d6cc66700'],
    ['project_clamp_zero', 0x005a80f0, 'd81dd8c76700'],
  ]),
};
assertEqual('camera-commit', 'commit_handoff_call_count', cameraBehaviorAnchors.commit.directCallsInBody.length, 1);
assertEqual('camera-handoff', 'handoff_direct_call_count', cameraBehaviorAnchors.handoff.directCalls.length, 2);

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
  return {
    address: hex(address),
    bytes: bytes.toString('hex'),
    floatValue: value,
    expectedFloat,
    projectReferences: countLittleEndianVa(cameraFunctionVectors.get('project_aabb').bytes, address).length,
    globalReferences: countLittleEndianVa(clientResult.bytes, address).length,
  };
}
const cameraConstants = {
  zero: readCameraConstant('zero', 0x0067c7d8, '00000000', 0),
  one: readCameraConstant('one', 0x0067c66c, '0000803f', 1),
  minusOne: readCameraConstant('minus_one', 0x0067ca20, '000080bf', -1),
  epsilon1e6: readCameraConstant('epsilon_1e6', 0x0067ca28, 'bd378635', 9.999999974752427e-7),
  epsilon1e5: readCameraConstant('epsilon_1e5', 0x0067ca8c, 'acc52737', 9.999999747378752e-6),
  unused1e10: readCameraConstant('unused_1e10', 0x0067cb3c, 'ffe6db2e', 1.000000013351432e-10),
};
assertEqual('camera-constants', 'epsilon_1e6_project_ref_count', cameraConstants.epsilon1e6.projectReferences, 2);
assertEqual('camera-constants', 'epsilon_1e5_project_ref_count', cameraConstants.epsilon1e5.projectReferences, 5);
assertEqual('camera-constants', 'unused_1e10_project_ref_count', cameraConstants.unused1e10.projectReferences, 0);
assertEqual('camera-constants', 'minus_one_project_ref_count', cameraConstants.minusOne.projectReferences, 6);
assertEqual('camera-constants', 'zero_project_ref_count', cameraConstants.zero.projectReferences, 6);

const cameraBaselineContract = {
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
    accumulator: { address: '0x0066ecb0', entries: accumulatorVtable.map((entry) => hex(entry)) },
    sorter: { address: '0x0067e0a8', entries: sorterVtable.map((entry) => hex(entry)) },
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
      'call embedded sorter vtable +4 with this+0x0c list',
      'call sorter vtable +8 (reset)',
      'walk sorter vtable +0x0c (next) until null',
      'save render object +0x220 transform, install leaf +0xc4 transform, call handoff, restore',
      'call sorter vtable +0x10 (release)',
    ],
    anchors: cameraBehaviorAnchors.commit,
  },
  handoff: {
    interpretation:
      'Reference/state swap helper with two direct calls to 0x00408700 and virtual calls +0x7c/+0x78/+0x80; no direct D3D device-state call is present.',
    anchors: cameraBehaviorAnchors.handoff,
  },
  sorter: {
    sortOrder: [
      'Z sort using 0x005cd040 and overlapping-Z grouping using 0x005ccf30',
      'Y sort using 0x005cd000 and overlapping-Y grouping using 0x005ccea0',
      'X sort using 0x005ccfc0 and overlapping-X grouping using 0x005cce10',
      'final per-group comparator 0x005cd110 (size-2 swap or 0x005d83b0)',
    ],
    replayOrder:
      'sorter_reset copies count into cursor +0x18; sorter_next decrements cursor and returns array[index], so commit replays tail-to-head.',
    anchors: cameraBehaviorAnchors.sorter,
    groups: cameraBehaviorAnchors.groups,
    finalComparator: {
      semantics: [
        'if A.maxX < B.minX return 0',
        'if A.maxY < B.minY return 0',
        'if A.maxZ < B.minZ return -1; if B.maxZ < A.minZ return +1',
        'overlap weight = radiusB / (radiusB + radiusA), or 1.0 when both radii are zero',
        'camera vector at sorter+4 +0x84; dot(weighted A-B delta, camera vector) > 0 returns -1, otherwise +1',
      ],
      anchors: cameraBehaviorAnchors.finalComparator,
    },
  },
  projectAabb: {
    semanticSummary: [
      'reads camera position +0x84/+0x88/+0x8c',
      'uses transform rows +0x104/+0x10c/+0x110',
      'uses near/far at +0x154/+0x158',
      'clamps screen X/Y to [-1,1] and normalized depth to [0,1]',
    ],
    anchors: cameraBehaviorAnchors.project,
    constants: cameraConstants,
  },
  corrections: [
    'sorter constructor begins at 0x005ccac0; 0x005ccac6 is an interior prologue instruction.',
    '0x005cb3c0 is a reference/virtual handoff, not a direct draw call or D3D state setter.',
    'Grouping order is Z -> Y -> X -> final comparator; replay is reverse array order.',
    '0x0067ca28 is 1e-6f (0x358637bd), not 1e-7f.',
  ],
  boundary: {
    closed: [
      'registration, vtables, constructors, collect gating, sorter chain, projection constants and comparator ordering',
      'handoff virtual-call slots and absence of a direct D3D state call in that helper',
    ],
    open: [
      'transparent leaf membership, sorter+0x34 runtime values/writers and sorter+0x04 camera binding',
      'final D3D ZEnable/ZWrite/ZFunc/Blend/AlphaTest state and actual draw submission',
      'live camera traversal timing and pixel comparison on bridge/interior cases',
    ],
  },
};

const CLIENT_FUNCTION_SPECS = Object.freeze([
  { id: 'ni_sort_copy_factory', address: 0x005b1590, bytes: 175, sha256: '27463386fcd6a5a69721288fd2362d08a475899a0fb7abdf710e0be68578de80' },
  { id: 'ni_sort_factory', address: 0x005b1640, bytes: 92, sha256: '9499bf8d468501b8c80fc184cf97d222d39796fa8bbc4a9bb6da575daad4c281' },
  { id: 'ni_sort_traverse_override', address: 0x005b1480, bytes: 268, sha256: '5658bd0fb1db57875beddcecdb96d529b4cbd8140dd67014b3cc48cb40e6fc96' },
  { id: 'ni_sort_bind_mode', address: 0x005b16a0, bytes: 51, sha256: '97b12c56f9d42a1ded01fa8aa437d9aef253a048d04198cd61ef80e3ed6e2b45' },
  { id: 'ni_sort_bind_accumulator', address: 0x005b16e0, bytes: 70, sha256: 'bb1c42c6ad926be5af086d9619c8359876d41289ee952e5917d1c0c42ec34275' },
  { id: 'ni_sort_serialize_accumulator', address: 0x005b1730, bytes: 46, sha256: '39225d22bc4963b0f8b3908783e522e68b8ed8f230a2c4187a32cb67a89eafcb' },
  { id: 'ni_sort_serialize_binding', address: 0x005b1760, bytes: 69, sha256: '0a20365a96e39ba827dbec610baf2f0e4ac59d916ac903273a7165ba256f5e82' },
  { id: 'ni_sort_compare_binding', address: 0x005b17b0, bytes: 101, sha256: 'd2cbea54b276cba50a6107bc5fd9dba15420394eac7c04f08d948d45f8843287' },
  { id: 'ni_sort_ctor', address: 0x00491460, bytes: 308, sha256: '15852223f69c0d5339547554b6e6231aa8c92108a25709845be20a1e9d6d8e5f' },
  { id: 'bplay_setup', address: 0x00476d70, bytes: 1675, sha256: 'd491bb2d596486edfebe60b6492ba0fb0988f83de6a414cc2042a4828762d152' },
  { id: 'bplay_scene_setup', address: 0x0057dcf0, bytes: 74, sha256: '7b7f09139e891e0d8f6eea23595562307882ea6cc493e6de8da630ada7db82a6' },
  { id: 'bplay_render', address: 0x0047fde0, bytes: 793, sha256: '988c1a47bae2cff147a98fedcf9a85bf29cc72fbd7742e5d0d050797f1459f3e' },
  { id: 'bplay_scene_camera_getter', address: 0x005869d0, bytes: 10, sha256: '769ca907549a96ec6f286597be330a5bd997e3797736103c40f15e2f7d346181' },
  { id: 'bplay_scene_property_getter', address: 0x005869e0, bytes: 12, sha256: 'e0f582527e7194ba0f6e8f04d200a2a8ff18fe67e2b4d1541fadb7f6d9482028' },
  { id: 'scene_traverse', address: 0x005b8880, bytes: 253, sha256: '6a0349d231cc90b9f99735d9873792121443fbdcc50bce741bc93b4195a9f6f1' },
  { id: 'character_scene_root_ctor', address: 0x004341d0, bytes: 1626, sha256: '45df60e7cc2b0458f7b1421375f2a2cf259fd25979eedca6c7317b30db28df37' },
  { id: 'bplay_scene_root_ctor', address: 0x00476870, bytes: 956, sha256: 'fd8ae01bb9945e06fdb900a61fe026183b14a04e2aefb6e70aa35462b0e2f5e0' },
  { id: 'scene_render', address: 0x0043d8c0, bytes: 376, sha256: 'fa169ba1f5b7bf7fe1840f7fec9c3b459813fef0a39c8ea974dcd37867b964a5' },
  { id: 'renderer_ctor', address: 0x00603330, bytes: 359, sha256: '8b85462623e87647ee1b401803b15e7a60edb063bb3761accbf996e06f9577ae' },
  { id: 'renderer_init', address: 0x00603010, bytes: 797, sha256: '6fa7a35c6e6fd81c5206998fe0e570805a63e5a733364c6c30c7d62c822436c5' },
  { id: 'd3d8_wrapper_factory', address: 0x0060ac10, bytes: 110, sha256: '4db483e35d294647a7f3e5626501a7cdd2244e8966471dbb80f1591a4290791b' },
  { id: 'd3d8_wrapper_ctor', address: 0x0060bf00, bytes: 301, sha256: 'fd1c3a79f8309056ef3dca33241b079c40dc25cd499f47afce78c5988252c119' },
  { id: 'render_enqueue', address: 0x006087d0, bytes: 297, sha256: '925d600a74dbc0ccc43c4d95789835c53320d68b99f08d5b0ea019184f1fd73a' },
  { id: 'render_drain', address: 0x00608240, bytes: 1407, sha256: '781381648dba59013f51596d085aac3f20187ee5a596edd8e597451430e4abd3' },
  { id: 'render_enqueue_thunk', address: 0x006087c0, bytes: 5, sha256: 'ec7d2aa54ab353ae3e298f2752ca2bce4eae1ebdb8c1ddeefde03cd044576859' },
  { id: 'render_flush', address: 0x00606100, bytes: 97, sha256: '5d2a43384b2d34021e77ad3346411d1879e1f0602f3de8cda8852b17a438172c' },
  { id: 'resource_drain', address: 0x00613f10, bytes: 84, sha256: '43eaba1f8579a9704836bd3daf73488abaec3a50e765c62ffa66308e4b92ad13' },
  { id: 'numeric_dispatch', address: 0x00613f70, bytes: 677, sha256: '6af58c17fd7857670bd23035c45fcccbb6bdd6d4ecbe9fbf1f543b6d412ccbb0' },
  { id: 'client_0x8002_builder', address: 0x004502c0, bytes: 113, sha256: '052305063f8757fccbf3cedc1297c45c8f19b851c47f112e968d29d6d61f808a' },
]);

const clientFunctionEvidence = {};
const clientFunctionVectors = new Map();
for (const spec of CLIENT_FUNCTION_SPECS) {
  const bytes = clientPe.readVirtual(spec.address, spec.bytes, `client_span_${spec.id}`);
  const digest = sha256(bytes);
  assertEqual('client-functions', `client_sha256_${spec.id}`, digest, spec.sha256);
  clientFunctionVectors.set(spec.id, { address: spec.address, bytes, sha256: digest });
  clientFunctionEvidence[spec.id] = {
    address: hex(spec.address),
    bytes: spec.bytes,
    entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    spanSha256: digest,
  };
}

const niSortString = readCString(clientResult.bytes, clientPe.virtualToFileOffset(0x007fd000, 1));
assertEqual('ni-sort', 'class_name', niSortString, 'NiSortAdjustNode');
const niSortRegistrationMatches = [];
{
  const prefix = Buffer.from('6840165b006800d07f00e8', 'hex');
  const textSection = clientPe.sections.find((section) => section.name === '.text');
  const textBytes = clientResult.bytes.subarray(textSection.rawOffset, textSection.rawOffset + textSection.virtualSize);
  let from = 0;
  while ((from = textBytes.indexOf(prefix, from)) !== -1) {
    const pushAddress = clientPe.imageBase + textSection.virtualAddress + from;
    const callSite = pushAddress + 10;
    const callTarget = (callSite + 5 + textBytes.readInt32LE(from + 11)) >>> 0;
    assertEqual('ni-sort', `registration_call_target_${hex(pushAddress)}`, callTarget, 0x005974a0);
    assertEqual(
      'ni-sort',
      `registration_tail_${hex(pushAddress)}`,
      textBytes.subarray(from + 15, from + 19).toString('hex'),
      '83c408a3',
    );
    const globalAddress = textBytes.readUInt32LE(from + 19);
    const prologue = textBytes.subarray(from - 3, from).toString('hex') === '558bec';
    niSortRegistrationMatches.push({
      pushAddress: hex(pushAddress),
      functionEntry: hex(prologue ? pushAddress - 3 : pushAddress),
      callSite: hex(callSite),
      globalAddress: hex(globalAddress),
    });
    from += 1;
  }
}
assertEqual('ni-sort', 'registration_count', niSortRegistrationMatches.length, 202);
assertEqual(
  'ni-sort',
  'registration_globals_unique',
  new Set(niSortRegistrationMatches.map((row) => row.globalAddress)).size,
  202,
);
const registrationGlobalsBytes = Buffer.alloc(202 * 4);
[...niSortRegistrationMatches]
  .sort((left, right) => left.globalAddress.localeCompare(right.globalAddress))
  .forEach((row, index) => registrationGlobalsBytes.writeUInt32LE(Number.parseInt(row.globalAddress, 16), index * 4));
assertEqual(
  'ni-sort',
  'registration_global_digest',
  sha256(registrationGlobalsBytes),
  'a5765f8a170cc5b96d94c4b5dcea1704f8e886ea66b19185ddd1f3e26ec250b1',
);
for (const address of [
  0x00495ee0, 0x004804e0, 0x0048e400, 0x00421920, 0x0041b1c0, 0x00413240,
  0x00414a90, 0x00412aa0, 0x00419b90, 0x00415380, 0x00422430,
]) {
  assert(
    'ni-sort',
    `known_registration_${hex(address)}`,
    niSortRegistrationMatches.some(
      (row) => Number.parseInt(row.functionEntry, 16) === address || Number.parseInt(row.pushAddress, 16) === address,
    ),
    hex(address),
  );
}

const niSortVtableAddress = 0x0066f324;
const niSortVtable = readU32Table(clientPe, niSortVtableAddress, 44, 'ni_sort_vtable');
const niSortVtableExpected = {
  0x00: 0x00495f00,
  0x04: 0x00495ed0,
  0x08: 0x005b1590,
  0x0c: 0x005b16a0,
  0x10: 0x005b16e0,
  0x14: 0x005b1730,
  0x18: 0x005b1760,
  0x1c: 0x005b17b0,
  0x78: 0x005b8690,
  0x7c: 0x005b8690,
  0x80: 0x005b1480,
  0x94: 0x00599930,
  0x98: 0x005b7c90,
  0x9c: 0x00598e60,
  0xa0: 0x005990b0,
  0xa4: 0x00598f80,
  0xa8: 0x00599200,
  0xac: 0x00599910,
};
for (const [offset, expected] of Object.entries(niSortVtableExpected)) {
  assertEqual(
    'ni-sort-vtable',
    `ni_sort_vtable_slot_${offset}`,
    niSortVtable[Number(offset) / 4],
    expected,
  );
}

const niSortRegistrationAnchors = {
  primary: assertBytesAt(
    'ni-sort',
    'primary_registration',
    clientPe,
    0x00495ee0,
    '6840165b006800d07f00e8b115100083c408a33c838200c3',
  ),
  prologueA: assertBytesAt(
    'ni-sort',
    'registration_with_prologue_a',
    clientPe,
    0x004804e0,
    '558bec6840165b006800d07f00e8ae6f110083c408a3f4f981005dc3',
  ),
  prologueB: assertBytesAt(
    'ni-sort',
    'registration_with_prologue_b',
    clientPe,
    0x0048e400,
    '558bec6840165b006800d07f00e88e90100083c408a360fe81005dc3',
  ),
};
const niSortCtorAnchors = {
  ...anchorTable('ni-sort-ctor', [
    ['alloc_10c', 0x00491463, '680c010000'],
    ['field_108_zero_lea', 0x0049147f, '8d8f08010000c70100000000'],
    ['push_zero', 0x0049148b, '6a00'],
    ['vptr', 0x0049148d, 'c70724f36600'],
    ['field_104_zero', 0x00491493, 'c7870401000000000000'],
    ['store_camera_node38', 0x004914a6, '897e38'],
    ['field_104_one', 0x004914a9, 'c7870401000001000000'],
    ['load_node38', 0x004914b3, '8b4e38'],
    ['load_context34', 0x004914b6, '8b5634'],
    ['vcall_9c', 0x004914be, 'ff909c000000'],
  ]),
  allocCall: assertDirectCall('ni-sort-ctor', 'ctor_call_alloc', clientPe, 0x0049146a, 0x00595970),
  baseCtorCall: assertDirectCall('ni-sort-ctor', 'ctor_call_base', clientPe, 0x0049147a, 0x00598bb0),
  clearActiveCall: assertDirectCall('ni-sort-ctor', 'ctor_call_clear_active', clientPe, 0x0049149d, 0x004ae640),
  parentCallA: assertDirectCall('ni-sort-ctor', 'ctor_call_parent_a', clientPe, 0x00491549, 0x005b82a0),
  parentCallB: assertDirectCall('ni-sort-ctor', 'ctor_call_parent_b', clientPe, 0x00491550, 0x005b84a0),
  parentCallC: assertDirectCall('ni-sort-ctor', 'ctor_call_parent_c', clientPe, 0x00491557, 0x005b87c0),
};

const niSortTraversalAnchors = {
  ...anchorTable('ni-sort-traversal', [
    ['camera_1a0_read', 0x005b1487, '8b83a0010000'],
    ['active_accumulator_read', 0x005b1490, '8b6808'],
    ['active_slot_lea', 0x005b1493, '8d7808'],
    ['mode_read', 0x005b149d, '8b8604010000'],
    ['mode2_bound_read', 0x005b14b1, '8b9e08010000'],
    ['active_old_read', 0x005b14b7, '8b0f'],
    ['active_swap_store', 0x005b14c8, '891f'],
    ['bound_accumulator_read', 0x005b14cf, '8b8e08010000'],
    ['accumulator_vcall_2c', 0x005b14e0, 'ff502c'],
    ['reload_bound_accumulator', 0x005b14f3, '8bb608010000'],
    ['accumulator_vcall_30', 0x005b14fd, 'ff5230'],
    ['mode1_push_zero', 0x005b1533, '6a00'],
    ['mode1_clear_active_arg', 0x005b1535, '8bcf'],
    ['restore_camera_1a0', 0x005b1544, '8bb3a0010000'],
    ['final_release_vcall', 0x005b1583, 'ff10'],
    ['final_epilogue', 0x005b1585, '5f5e5d5bc20400'],
  ]),
  releaseOldActiveCall: assertDirectCall('ni-sort-traversal', 'traverse_call_release_active', clientPe, 0x005b14c1, 0x00408700),
  baseTraverseMode2Call: assertDirectCall('ni-sort-traversal', 'traverse_call_base_mode2', clientPe, 0x005b14ee, 0x00599e40),
  baseTraverseDefaultCall: assertDirectCall('ni-sort-traversal', 'traverse_call_base_default', clientPe, 0x005b1528, 0x00599e40),
  clearActiveCall: assertDirectCall('ni-sort-traversal', 'traverse_call_clear_active', clientPe, 0x005b1537, 0x004ae640),
  baseTraverseMode1Call: assertDirectCall('ni-sort-traversal', 'traverse_call_base_mode1', clientPe, 0x005b153f, 0x00599e40),
};

const niSortBindingAnchors = {
  bindMode: {
    ...anchorTable('ni-sort-bind-mode', [
      ['arg48_read', 0x005b16ae, '8b4f48'],
      ['stack_buffer', 0x005b16b1, '8d54240c'],
      ['length_four', 0x005b16b5, '6a04'],
      ['push_buffer', 0x005b16b7, '52'],
      ['vcall_08', 0x005b16ba, 'ff5008'],
      ['store_mode104', 0x005b16c3, '898604010000'],
    ]),
    baseCall: assertDirectCall('ni-sort-bind-mode', 'bind_mode_call_base', clientPe, 0x005b16a9, 0x0059a870),
    reloadCall: assertDirectCall('ni-sort-bind-mode', 'bind_mode_call_reload', clientPe, 0x005b16c9, 0x00596ca0),
  },
  bindAccumulator: {
    ...anchorTable('ni-sort-bind-acc', [
      ['field108_read', 0x005b16f5, '8b8f08010000'],
      ['field108_store', 0x005b1716, '89b708010000'],
      ['addref_bound', 0x005b171e, 'ff4604'],
    ]),
    baseCall: assertDirectCall('ni-sort-bind-acc', 'bind_acc_call_base', clientPe, 0x005b16e9, 0x0059a890),
    getAccumulatorCall: assertDirectCall('ni-sort-bind-acc', 'bind_acc_get_active', clientPe, 0x005b16f0, 0x00596d30),
  },
  serializeAccumulator: {
    vcall14: assertBytesAt('ni-sort-serialize-acc', 'serialize_acc_vcall14', clientPe, 0x005b1751, '8b0157ff5014'),
    baseCall: assertDirectCall('ni-sort-serialize-acc', 'serialize_acc_call_base', clientPe, 0x005b1739, 0x0059aae0),
  },
  serializeBinding: {
    ...anchorTable('ni-sort-serialize-binding', [
      ['arg4c_read', 0x005b176e, '8b4f4c'],
      ['mode104_lea', 0x005b1771, '8d9604010000'],
      ['vcall_0c_mode', 0x005b177c, 'ff500c'],
      ['vcall_0c_accumulator', 0x005b179d, 'ff500c'],
    ]),
    baseCall: assertDirectCall('ni-sort-serialize-binding', 'serialize_binding_call_base', clientPe, 0x005b1769, 0x0059ab50),
    getBoundAccumulatorCall: assertDirectCall('ni-sort-serialize-binding', 'serialize_binding_get_acc', clientPe, 0x005b1788, 0x00596f60),
  },
  compareBinding: {
    ...anchorTable('ni-sort-compare-binding', [
      ['mode104_read', 0x005b17c7, '8b8604010000'],
      ['arg104_read', 0x005b17cd, '8b8f04010000'],
      ['mode_compare', 0x005b17d3, '3bc17407'],
      ['field108_read', 0x005b17de, '8b8e08010000'],
      ['vcall_1c', 0x005b17f0, '57ff521c'],
    ]),
    baseCall: assertDirectCall('ni-sort-compare-binding', 'compare_binding_call_base', clientPe, 0x005b17b9, 0x0059ac60),
  },
};

const niSortContract = {
  className: niSortString,
  classStringAddress: '0x007fd000',
  registration: {
    registerFactoryCallTarget: '0x005974a0',
    occurrenceCount: niSortRegistrationMatches.length,
    uniqueGlobalCount: 202,
    globalDigest: sha256(registrationGlobalsBytes),
    knownAnchorWrappers: [
      '0x00495ee0', '0x004804e0', '0x0048e400', '0x00421920',
      '0x0041b1c0', '0x00413240', '0x00414a90', '0x00412aa0',
      '0x00419b90', '0x00415380', '0x00422430',
    ],
    entries: niSortRegistrationMatches,
    anchors: niSortRegistrationAnchors,
  },
  factory: {
    address: '0x005b1640',
    copyAddress: '0x005b1590',
    allocBytes: '0x10c',
    vtableAddress: hex(niSortVtableAddress),
    vtableEntries: niSortVtable.map((entry) => hex(entry)),
    keySlots: Object.fromEntries(
      Object.entries(niSortVtableExpected).map(([offset, target]) => [
        `+${offset}`,
        hex(target),
      ]),
    ),
    constructor: clientFunctionEvidence.ni_sort_ctor,
    constructorAnchors: niSortCtorAnchors,
  },
  methods: {
    traverseOverride: {
      vtableSlot: '+0x80',
      span: clientFunctionEvidence.ni_sort_traverse_override,
      behavior: [
        'saves active accumulator from [[camera+0x1a0]+0x8] with refcounting',
        'mode 1 clears active accumulator through 0x004ae640(0), then calls base traversal 0x00599e40',
        'mode 2 swaps node+0x108 into the active slot, invokes accumulator vcall +0x2c, calls base traversal 0x00599e40, invokes vcall +0x30, then restores',
        'failure/default path restores prior active accumulator before base traversal',
        'final block always restores the originally saved active accumulator',
      ],
      anchors: niSortTraversalAnchors,
    },
    bindingAndSerialization: {
      bindMode: clientFunctionEvidence.ni_sort_bind_mode,
      bindAccumulator: clientFunctionEvidence.ni_sort_bind_accumulator,
      serializeAccumulator: clientFunctionEvidence.ni_sort_serialize_accumulator,
      serializeBinding: clientFunctionEvidence.ni_sort_serialize_binding,
      compareBinding: clientFunctionEvidence.ni_sort_compare_binding,
      semantics: [
        '+0x0c method reads [arg+0x48] vcall +0x08 length 4 into node+0x104',
        '+0x10 method obtains accumulator via 0x00596d30 and refcount-stores node+0x108',
        '+0x14 method requires base success and bound accumulator, then calls accumulator vcall +0x14',
        '+0x18 method serializes node+0x104 via [arg+0x4c] vcall +0x0c and node+0x108 accumulator',
        '+0x1c method compares mode+0x104 and accumulator binding; equality invokes vcall +0x1c',
      ],
      anchors: niSortBindingAnchors,
      boundary:
        'These methods have vtable references only; no direct BPlay store proving live mode 1->2 is asserted.',
    },
  },
};

const sceneAnchors = {
  setupCalls: [
    assertDirectCall('scene-setup', 'bplay_setup_call_40a070', clientPe, 0x004770d9, 0x0040a070),
    assertDirectCall('scene-setup', 'bplay_setup_call_57dcf0', clientPe, 0x004770e5, 0x0057dcf0),
    assertDirectCall('scene-setup', 'bplay_setup_call_57dd80', clientPe, 0x004770ed, 0x0057dd80),
  ],
  bplaySceneSetup: {
    ctorCall: assertDirectCall('scene-setup', 'bplay_scene_setup_ctor', clientPe, 0x0057dcff, 0x00491460),
    cameraCall: assertDirectCall('scene-setup', 'bplay_scene_setup_camera_call', clientPe, 0x0057dd08, 0x0056ae10),
    nodeVcall9c: assertBytesAt('scene-setup', 'bplay_scene_setup_node_vcall9c', clientPe, 0x0057dd16, 'ff909c000000'),
    helpers: [
      assertDirectCall('scene-setup', 'bplay_scene_setup_call_5b82a0', clientPe, 0x0057dd22, 0x005b82a0),
      assertDirectCall('scene-setup', 'bplay_scene_setup_call_5b84a0', clientPe, 0x0057dd29, 0x005b84a0),
      assertDirectCall('scene-setup', 'bplay_scene_setup_call_5b87c0', clientPe, 0x0057dd30, 0x005b87c0),
    ],
  },
  bplayRender: {
    helpers: [
      ...findDirectCallSitesInSpan(clientFunctionVectors.get('bplay_render').bytes, 0x0047fde0, 0x005869d0),
      ...findDirectCallSitesInSpan(clientFunctionVectors.get('bplay_render').bytes, 0x0047fde0, 0x005869e0),
    ],
    traverseCalls: findDirectCallSitesInSpan(
      clientFunctionVectors.get('bplay_render').bytes,
      0x0047fde0,
      0x005b8880,
    ),
    getterCamera: assertBytesAt('scene-render', 'scene_camera_getter', clientPe, 0x005869d0, '8b811cff00008b4034c3'),
    getterProperty: assertBytesAt('scene-render', 'scene_property_getter', clientPe, 0x005869e0, '8b811cff00008b48048b01c3'),
  },
  characterSceneRoot: anchorTable('scene-root', [
    ['char_root_14', 0x004341f6, '895e14'],
    ['char_root_18', 0x004341f9, '895e18'],
    ['char_root_1c', 0x004341fc, '895e1c'],
    ['char_root_44', 0x00434202, '899e64050000'],
    ['char_root_66c', 0x00434629, '899e6c060000'],
  ]),
  bplaySceneRoot: {
    ...anchorTable('bplay-root', [
      ['root_20_zero', 0x00476886, '895e20'],
      ['root_28_zero', 0x0047688c, '895e28'],
      ['root_20_assign', 0x0047693f, '897e20'],
      ['root_camera_1a0_read', 0x0047698f, '8b8fa0010000'],
      ['root_camera_1a0_add', 0x00476995, '81c7a0010000'],
      ['root_28_assign', 0x00476a02, '897e28'],
    ]),
    cameraRelation:
      'BPlaySceneRoot stores +0x20 camera/context and +0x28 accumulator; renderer camera is referenced at +0x1a0.',
  },
  traverseToCameraVfunc: {
    ...anchorTable('scene-traverse', [
      ['context_14_flag', 0x005b8883, '8a4114'],
      ['context_flag_bit0', 0x005b8887, 'a801'],
      ['camera_238_read', 0x005b8897, '8b8638020000'],
      ['zero_branch_vcall80', 0x005b88a8, 'ff9080000000'],
      ['other_branch_vcall80', 0x005b8947, 'ff9280000000'],
    ]),
    edge:
      'camera vtable slot +0x80 resolves to NiSortAdjustNode::traverse override 0x005b1480',
  },
  sceneRender: {
    bindRendererAccumulator: assertBytesAt('scene-render', 'scene_render_store_renderer8', clientPe, 0x0043d9a6, '896e08'),
    sceneAccumulatorRead: assertBytesAt('scene-render', 'scene_render_read_scene18', clientPe, 0x0043d9ae, '8b4718'),
    sceneAccumulatorMemberRead: assertBytesAt('scene-render', 'scene_render_read_scene44', clientPe, 0x0043d9b1, '8b4f44'),
    accumulatorVcall2c: assertBytesAt('scene-render', 'scene_render_vcall2c', clientPe, 0x0043d9b7, 'ff522c'),
    releasePreviousCall: assertDirectCall('scene-render', 'scene_render_release_previous', clientPe, 0x0043d9c6, 0x00408700),
    clearRendererAccumulator: assertBytesAt('scene-render', 'scene_render_clear_renderer8', clientPe, 0x0043d9cb, 'c7460800000000'),
    traverseCall: assertDirectCall('scene-render', 'scene_render_traverse', clientPe, 0x0043d9dc, 0x005b8880),
    accumulatorVcall30: assertBytesAt('scene-render', 'scene_render_vcall30', clientPe, 0x0043d9ea, 'ff5030'),
  },
};
assertEqual('scene-setup', 'bplay_render_getter_count', sceneAnchors.bplayRender.helpers.length, 4);
assertEqual('scene-setup', 'bplay_render_traverse_count', sceneAnchors.bplayRender.traverseCalls.length, 19);
assertDeepEqual(
  'scene-setup',
  'bplay_render_traverse_first',
  sceneAnchors.bplayRender.traverseCalls[0],
  { site: '0x0047fe96', target: '0x005b8880', bytes: 'e8e5891300' },
);

const d3dRendererVtable = readU32Table(clientPe, 0x0067f138, 48, 'renderer_vtable');
const rendererVtableExpected = {
  0xa4: 0x00608220,
  0xa8: 0x00608240,
  0xac: 0x006087c0,
  0xb0: 0x006087c0,
  0xb4: 0x00606100,
};
for (const [offset, expected] of Object.entries(rendererVtableExpected)) {
  assertEqual('d3d-renderer', `renderer_vtable_slot_${offset}`, d3dRendererVtable[Number(offset) / 4], expected);
}

const d3dRendererIdentity = readCString(
  clientResult.bytes,
  clientPe.virtualToFileOffset(0x0080bae8, 1),
);
assertEqual(
  'd3d-renderer',
  'renderer_identity_string',
  d3dRendererIdentity,
  'NiDX8Renderer::Create> No matching framebuffer format available\n',
);
const d3dBoundaryStrings = {
  dll: readCString(clientResult.bytes, clientPe.virtualToFileOffset(0x0080b26c, 1)),
  createSymbol: readCString(clientResult.bytes, clientPe.virtualToFileOffset(0x0080b25c, 1)),
  mDestBlend: readCString(clientResult.bytes, clientPe.virtualToFileOffset(0x0080a0e8, 1)),
  mBAlpha: readCString(clientResult.bytes, clientPe.virtualToFileOffset(0x0080a0f4, 1)),
  mBZWrite: readCString(clientResult.bytes, clientPe.virtualToFileOffset(0x0080a920, 1)),
  mBZTest: readCString(clientResult.bytes, clientPe.virtualToFileOffset(0x0080a92c, 1)),
  renderStateError: readCString(clientResult.bytes, clientPe.virtualToFileOffset(0x0080c994, 1)),
};
assertDeepEqual('d3d-renderer', 'boundary_strings', d3dBoundaryStrings, {
  dll: 'D3D8.DLL',
  createSymbol: 'Direct3DCreate8',
  mDestBlend: 'm_destBlend',
  mBAlpha: 'm_bAlpha',
  mBZWrite: 'm_bZWrite',
  mBZTest: 'm_bZTest',
  renderStateError: 'D3DERR_CONFLICTINGRENDERSTATE',
});
const canonicalStateStringCounts = Object.fromEntries(
  ['ZEnable', 'ZFunc', 'AlphaBlendEnable', 'AlphaTestEnable', 'SrcBlend', 'DestBlend'].map(
    (needle) => {
      const token = Buffer.from(needle, 'latin1');
      let count = 0;
      let from = 0;
      while ((from = clientResult.bytes.indexOf(token, from)) !== -1) {
        count += 1;
        from += 1;
      }
      return [needle, count];
    },
  ),
);
assertDeepEqual('d3d-renderer', 'canonical_state_names_absent', canonicalStateStringCounts, {
  ZEnable: 0,
  ZFunc: 0,
  AlphaBlendEnable: 0,
  AlphaTestEnable: 0,
  SrcBlend: 0,
  DestBlend: 0,
});

const d3dRendererAnchors = {
  ctor: {
    ...anchorTable('d3d-renderer', [
      ['renderer_ctor_subobject_29c', 0x00603341, 'c7869c02000080f26700'],
      ['renderer_ctor_subobject_580', 0x006033fc, 'c786800500006cf26700'],
      ['renderer_ctor_subobject_590', 0x00603441, 'c7869005000058f26700'],
      ['renderer_ctor_main_vptr', 0x00603486, 'c70638f16700'],
    ]),
    baseCall: assertDirectCall('d3d-renderer', 'renderer_ctor_base', clientPe, 0x00603335, 0x005caf60),
    initCall: assertDirectCall('d3d-renderer', 'renderer_ctor_init', clientPe, 0x0060348c, 0x00603010),
  },
  wrapperFactory: {
    ...anchorTable('d3d-wrapper', [
      ['factory_push_dll', 0x0060ac1d, '686cb28000'],
      ['factory_call_loadlibrary', 0x0060ac22, 'ff152ce16600'],
      ['factory_push_proc', 0x0060ac2c, '685cb28000'],
      ['factory_call_getproc', 0x0060ac32, 'ff1568e16600'],
      ['factory_push_dc', 0x0060ac41, '68dc000000'],
      ['factory_call_direct3d', 0x0060ac46, 'ffd0'],
      ['factory_push_wrapper_size', 0x0060ac4e, '6a1c'],
    ]),
    allocateCall: assertDirectCall('d3d-wrapper', 'wrapper_factory_alloc', clientPe, 0x0060ac50, 0x00595970),
    wrapperCall: assertDirectCall('d3d-wrapper', 'wrapper_factory_wrapper_ctor', clientPe, 0x0060ac5f, 0x0060bf00),
  },
  mainCreatePath: {
    ...anchorTable('d3d-create', [
      ['create_loadlibrary_site', 0x00603abe, 'ff152ce16600'],
      ['create_getproc_site', 0x00603ace, 'ff1568e16600'],
      ['create_direct3d_call', 0x00603ae2, 'ffd0'],
      ['create_push_dc', 0x00603add, '68dc000000'],
      ['create_push_renderer_size', 0x00603afa, '6860060000'],
    ]),
    rendererAllocCall: assertDirectCall('d3d-create', 'create_alloc_renderer', clientPe, 0x00603aff, 0x00595970),
    rendererCtorCall: assertDirectCall('d3d-create', 'create_renderer_ctor', clientPe, 0x00603b0d, 0x00603330),
    wrapperCtorCall: assertDirectCall('d3d-create', 'create_wrapper_ctor', clientPe, 0x00603b68, 0x0060bf00),
  },
  queue: {
    ...anchorTable('d3d-queue', [
      ['enqueue_gate_3ec', 0x006087d6, '8a87ec030000'],
      ['enqueue_list_55c', 0x006087f8, '8b8f5c050000'],
      ['enqueue_list_560', 0x00608802, '8b8760050000'],
      ['enqueue_alloc_1c', 0x00608846, '6a1ce8'],
      ['enqueue_link_2ac', 0x00608882, '8987ac020000'],
      ['enqueue_link_2b0', 0x00608888, '8987b0020000'],
      ['drain_read_2ac', 0x0060824b, '8b86ac020000'],
    ]),
    thunkJump: assertDirectCall('d3d-queue', 'enqueue_thunk_jump', clientPe, 0x006087c0, 0x006087d0, 0xe9),
    drainCalls: [
      assertDirectCall('d3d-queue', 'drain_call_611e00', clientPe, 0x0060832c, 0x00611e00),
      assertDirectCall('d3d-queue', 'drain_call_610620', clientPe, 0x0060833e, 0x00610620),
      assertDirectCall('d3d-queue', 'drain_call_611de0', clientPe, 0x00608369, 0x00611de0),
      assertDirectCall('d3d-queue', 'drain_call_613f70', clientPe, 0x00608393, 0x00613f70),
      assertDirectCall('d3d-queue', 'drain_call_611df0', clientPe, 0x006083d5, 0x00611df0),
      assertDirectCall('d3d-queue', 'drain_call_611ee0', clientPe, 0x0060877c, 0x00611ee0),
    ],
    flushCallResourceDrain: assertDirectCall('d3d-queue', 'flush_call_resource_drain', clientPe, 0x00606134, 0x00613f10),
    resourceDrainVcallB8: assertBytesAt('d3d-queue', 'resource_drain_vcall_b8', clientPe, 0x00613f50, '5150ff92b8000000'),
  },
};

function findByteOccurrences(buffer, hexPattern) {
  const needle = Buffer.from(hexPattern, 'hex');
  const addresses = [];
  let from = 0;
  while ((from = buffer.indexOf(needle, from)) !== -1) {
    addresses.push(from);
    from += 1;
  }
  return addresses;
}
const numericDispatchBytes = clientFunctionVectors.get('numeric_dispatch').bytes;
const numericDispatchBase = 0x00613f70;
const numericConstantCensus = {
  '0x89': findByteOccurrences(numericDispatchBytes, '6889000000').map((off) => hex(numericDispatchBase + off)),
  '0x91': findByteOccurrences(numericDispatchBytes, '6891000000').map((off) => hex(numericDispatchBase + off)),
  '0x93': findByteOccurrences(numericDispatchBytes, '6893000000').map((off) => hex(numericDispatchBase + off)),
  '0x94': findByteOccurrences(numericDispatchBytes, '6894000000').map((off) => hex(numericDispatchBase + off)),
};
assertDeepEqual(
  'd3d-state-boundary',
  'numeric_constant_counts',
  Object.fromEntries(Object.entries(numericConstantCensus).map(([key, values]) => [key, values.length])),
  { '0x89': 3, '0x91': 3, '0x93': 3, '0x94': 4 },
);
const numericVcallSites = [
  ...findByteOccurrences(numericDispatchBytes, 'ff92c8000000'),
  ...findByteOccurrences(numericDispatchBytes, 'ff91c8000000'),
].map((off) => hex(numericDispatchBase + off)).sort();
assertEqual('d3d-state-boundary', 'numeric_vcall_c8_count', numericVcallSites.length, 10);

const d3dContract = {
  rendererIdentity: d3dRendererIdentity,
  wrapper: clientFunctionEvidence.d3d8_wrapper_ctor,
  renderer: {
    functions: {
      ctor: clientFunctionEvidence.renderer_ctor,
      init: clientFunctionEvidence.renderer_init,
    },
    vtable: {
      address: '0x0067f138',
      keySlots: Object.fromEntries(
        Object.entries(rendererVtableExpected).map(([offset, target]) => [`+${offset}`, hex(target)]),
      ),
    },
    anchors: d3dRendererAnchors.ctor,
    mainCreatePath: d3dRendererAnchors.mainCreatePath,
    boundaryStrings: d3dBoundaryStrings,
  },
  d3d8DynamicBoundary: {
    factory: {
      function: clientFunctionEvidence.d3d8_wrapper_factory,
      anchors: d3dRendererAnchors.wrapperFactory,
      loadLibraryAddress: '0x0060ac22',
      getProcAddressAddress: '0x0060ac32',
      direct3DCreate8CallAddress: '0x0060ac46',
      wrapperConstructorCallAddress: '0x0060ac5f',
      boundary:
        'D3D8.DLL and Direct3DCreate8 are resolved through IAT pointers 0x0066e12c/0x0066e168; raw IDirect3D8 is wrapped in a 0x1c object.',
    },
    rendererCreatePath: {
      duplicatedLoadSites: ['0x00603abe', '0x00603ace', '0x00603ae2'],
      rendererAllocationBytes: '0x660',
      rendererConstructorCall: '0x00603b0d',
      wrapperConstructorCall: '0x00603b68',
    },
  },
  queueAndResourceBoundary: {
    functions: {
      enqueue: clientFunctionEvidence.render_enqueue,
      enqueueThunk: clientFunctionEvidence.render_enqueue_thunk,
      drain: clientFunctionEvidence.render_drain,
      flush: clientFunctionEvidence.render_flush,
      resourceDrain: clientFunctionEvidence.resource_drain,
      numericDispatch: clientFunctionEvidence.numeric_dispatch,
    },
    anchors: d3dRendererAnchors.queue,
    numericConstantCensus,
    numericVcallSites,
    canonicalStateStrings: {
      checkedNames: canonicalStateStringCounts,
      fieldNameCandidates: ['m_destBlend', 'm_bAlpha', 'm_bZWrite', 'm_bZTest'],
      renderStateError: d3dBoundaryStrings.renderStateError,
    },
    conclusion:
      'The inspected NiDX8/D3D8 backend proves batching, draining and resource virtual dispatch, but does not map ZEnable/ZWrite/ZFunc/SrcBlend/DestBlend/AlphaBlendEnable/AlphaTestEnable to a canonical setter or submission order.',
  },
};

const clientTextSection = clientPe.sections.find((section) => section.name === '.text');
const clientTextBytes = clientResult.bytes.subarray(
  clientTextSection.rawOffset,
  clientTextSection.rawOffset + clientTextSection.virtualSize,
);
const u16le8002Offsets = findByteOccurrences(clientTextBytes, '0280');
const u16le8002Addresses = u16le8002Offsets.map((offset) => clientPe.imageBase + clientTextSection.virtualAddress + offset);
assertEqual('door-client-0x8002', 'u16le_0x8002_count', u16le8002Addresses.length, 23);
assert(
  'door-client-0x8002',
  'u16le_0x8002_all_text',
  u16le8002Addresses.every(
    (address) =>
      address >= clientPe.imageBase + clientTextSection.virtualAddress &&
      address < clientPe.imageBase + clientTextSection.virtualAddress + clientTextSection.virtualSize,
  ),
  'all hits are in .text',
);
assertEqual('door-client-0x8002', 'u32le_0x8002_count', findByteOccurrences(clientResult.bytes, '02800000').length, 0);
const u32be8002Offsets = findByteOccurrences(clientResult.bytes, '00008002');
assertEqual('door-client-0x8002', 'u32be_0x8002_count', u32be8002Offsets.length, 9);
assertDeepEqual(
  'door-client-0x8002',
  'u32be_0x8002_locations',
  u32be8002Offsets.map((offset) => ({
    fileOffset: hex(offset),
    virtualAddress: hex(offset + clientPe.imageBase),
  })),
  [
    { fileOffset: '0x00034f37', virtualAddress: '0x00434f37' },
    { fileOffset: '0x0026e615', virtualAddress: '0x0066e615' },
    { fileOffset: '0x0027bd4f', virtualAddress: '0x0067bd4f' },
    { fileOffset: '0x0027bec7', virtualAddress: '0x0067bec7' },
    { fileOffset: '0x0027bfbb', virtualAddress: '0x0067bfbb' },
    { fileOffset: '0x0027c113', virtualAddress: '0x0067c113' },
    { fileOffset: '0x003ec46d', virtualAddress: '0x007ec46d' },
    { fileOffset: '0x00416dca', virtualAddress: '0x00816dca' },
    { fileOffset: '0x0041cb52', virtualAddress: '0x0081cb52' },
  ],
);
const protocolInstructionHits = u16le8002Addresses
  .filter(
    (address) =>
      clientPe
        .readVirtual(address - 5, 7, `protocol_0x8002_${hex(address)}`)
        .toString('hex') === '66c74424080280',
  )
  .map((address) => address - 5);
assertDeepEqual(
  'door-client-0x8002',
  'unique_protocol_buffer_instruction',
  protocolInstructionHits.map((address) => hex(address)),
  ['0x00450301'],
);

const nonBuilder0x8002Expectations = [
  [0x00469f23, '4780e10183c70280f9010f853c010000', 'cross-instruction add imm16 followed by cmp'],
  [0x0049b6ae, '75096a006844028000eb076a00682802', 'resource pointer 0x00800244'],
  [0x0049b6b7, 'eb076a0068280280008b4e04680000e1', 'resource pointer 0x00800228'],
  [0x0049b73c, '75096a00680c028000eb076a0068f001', 'resource pointer 0x0080020c'],
  [0x0049bb2a, 'eb526a0068f4028000e86e0ff8ff6a00', 'resource pointer 0x008002f4'],
  [0x0049bb36, 'f8ff6a0068d40280008bd8e8600ff8ff', 'resource pointer 0x008002d4'],
  [0x0049bb44, 'f8ff6a0068b40280008bf8e8520ff8ff', 'resource pointer 0x008002b4'],
  [0x0049bb54, 'eb286a006898028000e864c90c006a00', 'resource pointer 0x00800298'],
  [0x0049bb60, '0c006a00687c0280008bd8e856c90c00', 'resource pointer 0x0080027c'],
  [0x0049bb6e, '0c006a0068600280008bf8e848c90c00', 'resource pointer 0x00800260'],
  [0x0050a41b, 'f92074138a0c0280f909740b88088a4c', 'indexed byte load followed by compare'],
  [0x0050a558, 'f92074138a0c0280f909740b88088a4c', 'indexed byte load followed by compare'],
  [0x0055506a, '065c416700e80280fbfff64424080174', 'rel32 interior bytes of call to 0x0050d070'],
  [0x00593346, '838560fbffff0280bd5afbffff0075ae', 'add imm16 followed by byte compare'],
  [0x00593af0, '838548fbffff0280bd42fbffff0075ae', 'add imm16 followed by byte compare'],
  [0x005b85d7, 'da8b5424148802806714ef806714df84', 'byte store followed by memory compare'],
  [0x005bcb3a, '108a4e0183c60280e1fc02c988088a56', 'untyped aligned block add imm16 plus mask'],
  [0x005bcb4b, '8a4eff40c0ea0280e238c0e10602d133', 'untyped aligned block shift plus mask'],
  [0x005c8f24, '33c98acc83c60280e1f8897708884c24', 'add imm16 plus mask'],
  [0x005e910a, '0857558bf9e80280fdff84c075055f5d', 'rel32 interior bytes of call to 0x005c1110'],
  [0x005e91da, '240c8bf157e80280fdff84c074388b46', 'rel32 interior bytes of call to 0x005c11e0'],
  [0x0064b551, 'c1f80266894602803900754533db6685', 'store u16 then byte compare'],
];
const nonBuilder0x8002Evidence = nonBuilder0x8002Expectations.map(([address, expectedWindow, classification]) => {
  const windowAddress = address - 6;
  const actualWindow = clientPe.readVirtual(windowAddress, 16, `non_builder_${hex(address)}`).toString('hex');
  return { address: hex(address), windowAddress: hex(windowAddress), expectedWindow, actualWindow, classification };
});
const nonBuilderWindowErrors = nonBuilder0x8002Evidence.filter((entry) => entry.actualWindow !== entry.expectedWindow);
assertDeepEqual(
  'door-client-0x8002',
  'non_builder_classification_errors',
  nonBuilderWindowErrors,
  [],
);
assertDeepEqual(
  'door-client-0x8002',
  'non_builder_hit_addresses',
  nonBuilder0x8002Evidence.map((entry) => entry.address),
  u16le8002Addresses.filter((address) => address !== 0x00450306).map((address) => hex(address)),
);

const clientProducerCallers = [];
for (const [callerFunction, switchCase, expectedSites] of [
  [0x0047c410, '0x1044', [0x0047c7b7]],
  [0x00480c60, '0x2037', [0x00480da1, 0x00480dcc]],
  [0x00480c60, '0x209a', [0x00482632]],
]) {
  for (const site of expectedSites) {
    const call = assertDirectCall(
      'door-client-0x8002',
      `producer_caller_${hex(site)}`,
      clientPe,
      site,
      0x004502c0,
    );
    clientProducerCallers.push({
      callerFunction: hex(callerFunction),
      switchCase,
      ...call,
    });
  }
}
clientProducerCallers.sort((left, right) => left.site.localeCompare(right.site));
assertDeepEqual(
  'door-client-0x8002',
  'producer_call_sites',
  clientProducerCallers.map((entry) => entry.site),
  ['0x0047c7b7', '0x00480da1', '0x00480dcc', '0x00482632'],
);

const client0x8002Anchors = {
  ...anchorTable('door-client-0x8002', [
    ['producer_guard_gt100', 0x004502c6, '837e34647e5e'],
    ['producer_context14_read', 0x004502cc, '8b4614'],
    ['producer_context14_test', 0x004502cf, '85c0'],
    ['producer_frame_prefix', 0x004502d1, '66c74424048cb3'],
    ['producer_null_jump', 0x004502d8, '7415'],
    ['producer_length_write', 0x004502fa, '66c74424060800'],
    ['producer_opcode_write', 0x00450301, '66c74424080280'],
    ['producer_source_read', 0x004502ef, '8b86e4000000'],
    ['producer_target_arg_read', 0x004502f5, '668b542414'],
    ['producer_source_id_read', 0x00450308, '668b08'],
    ['producer_source_store8', 0x0045030e, '66894c240c'],
    ['producer_target_store10', 0x00450313, '668954240e'],
    ['producer_sender_read', 0x00450318, '8b88b0370000'],
  ]),
  optionalHelperA: assertDirectCall('door-client-0x8002', 'producer_optional_helper_a', clientPe, 0x004502e0, 0x00495570),
  optionalHelperB: assertDirectCall('door-client-0x8002', 'producer_optional_helper_b', clientPe, 0x004502e5, 0x0059598c),
  optionalFieldStore: assertBytesAt('door-client-0x8002', 'producer_optional_store6', clientPe, 0x004502ea, '668944240a'),
  sendInvocation: assertBytesAt('door-client-0x8002', 'producer_send_vcall4', clientPe, 0x00450320, '6a0c8d44240850ff5204'),
};

const clientDoorRequestContract = {
  opcode: '0x8002',
  census: {
    u16leTextHits: u16le8002Addresses.map((address) => hex(address)),
    u16leTextHitCount: u16le8002Addresses.length,
    u32leHitCount: 0,
    u32beHits: u32be8002Offsets.map((offset) => ({
      fileOffset: hex(offset),
      virtualAddress: hex(offset + clientPe.imageBase),
    })),
    protocolInstructionHits: protocolInstructionHits.map((address) => hex(address)),
    builderHitAddress: '0x00450306',
    nonBuilderHits: nonBuilder0x8002Evidence,
  },
  producer: {
    function: clientFunctionEvidence.client_0x8002_builder,
    guard: 'signed dword [this+0x34] > 100',
    frameBytes: 12,
    frameLayout: [
      { offset: '0x00', bytes: 'b38c', meaning: 'constant prefix 0xb38c' },
      { offset: '0x02', bytes: '0800', meaning: 'u16 length 8' },
      { offset: '0x04', bytes: '0280', meaning: 'u16 opcode 0x8002' },
      { offset: '0x06', bytes: 'optional-u16', meaning: 'computed through 0x00495570 then 0x0059598c only when [this+0x14] != 0; otherwise left uninitialized on that path' },
      { offset: '0x08', meaning: 'u16 source spawn id from ***(u16**)[this+0xe4]' },
      { offset: '0x0a', meaning: 'caller-supplied target u16' },
    ],
    sender: '[[this+0x04]+0x37b0] vcall +0x04(frame, 12)',
    optionalFieldDefect:
      '[this+0x14] == 0 skips the only write to frame+0x06 while the 12-byte frame is still sent.',
    anchors: client0x8002Anchors,
    callers: clientProducerCallers,
  },
  serverBinding: {
    handler: 'DoUpChangeTarget',
    address: '0x0806aea8',
    sourceOffset: '0x08',
    targetOffset: '0x0a',
    relationship:
      'The client writer lays out source at +8 and target at +10; the server DoUpChangeTarget handler consumes those same u16 fields.',
  },
  boundary: {
    closed: [
      'unique 0x8002 frame-builder instruction and exact four client producer call sites',
      '2-byte census classification across client .text',
      'client +8/+10 field layout and server handler match',
    ],
    open: [
      'runtime state and actor path that reaches each of the four client callers',
      'semantic meaning of the optional +6 u16 field and behavior when [this+0x14] is null',
      'end-to-end capture of a live door request/response',
    ],
  },
};

const cameraSceneD3dContract = {
  schema: 'gayax-e112-camera-scene-d3d-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ['RR-07-U09', 'RR-06'],
  camera: cameraBaselineContract,
  niSortAdjustNode: niSortContract,
  sceneOwnership: {
    functions: {
      bplaySetup: clientFunctionEvidence.bplay_setup,
      bplaySceneSetup: clientFunctionEvidence.bplay_scene_setup,
      bplayRender: clientFunctionEvidence.bplay_render,
      sceneTraverse: clientFunctionEvidence.scene_traverse,
      characterSceneRootCtor: clientFunctionEvidence.character_scene_root_ctor,
      bplaySceneRootCtor: clientFunctionEvidence.bplay_scene_root_ctor,
      sceneRender: clientFunctionEvidence.scene_render,
    },
    anchors: sceneAnchors,
    chain: [
      'BPlay setup 0x00476d70 -> 0x004770e5 -> 0x0057dcf0 -> NiSortAdjustNode ctor 0x00491460',
      'BPlay render 0x0047fde0 -> 0x005869d0/0x005869e0 and scene traversal 0x005b8880',
      '0x005b8880 camera vtable +0x80 -> NiSortAdjustNode override 0x005b1480',
      'scene render 0x0043d8c0 binds scene accumulator into [renderer+0x8], invokes +0x2c, traverses 0x005b8880, invokes +0x30',
    ],
  },
  d3d: d3dContract,
  boundary: {
    closed: [
      'baseline NiAlphaAccumulator and embedded sorter static chain',
      'NiSortAdjustNode class registration, vtable, mode/binding methods and traversal override',
      'BPlay/CharacterSceneRoot/BPlaySceneRoot ownership anchors and scene-to-camera-vfunc edge',
      'NiDX8Renderer/D3D8 wrapper creation, queue drain and resource virtual-dispatch boundary',
    ],
    open: [
      'transparent occlusion membership and runtime sorter+0x34 / sorter+0x04 values',
      'direct proof of live NiSort mode 1->2 transition and dynamic scene/accumulator lifetime',
      'canonical D3D ZEnable/ZWrite/ZFunc/Blend/AlphaTest state and numeric dispatch constants',
      'actual GPU draw order and pixel equivalence',
    ],
  },
};

const doorLinkmobDataContract = {
  schema: 'gayax-e112-door-linkmob-data-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ['RR-07-U09', 'RR-07-U06', 'RR-07-U03', 'RR-06'],
  doorState: doorContract,
  clientDoorRequest: clientDoorRequestContract,
  linkmobCallgraph: linkmobCallgraphContract,
  eventTable: eventTableContract,
  objectJoin: {
    missingObjectEdges: failedJoinRows.filter((row) => row.objectLookupStatus === 'missing').length,
    missingSpawnGroupEdges: failedJoinRows.filter((row) => row.spawnGroupLookupStatus === 'missing').length,
    failedEdges:
      failedJoinRows.filter((row) => row.objectLookupStatus === 'missing').length +
      failedJoinRows.filter((row) => row.spawnGroupLookupStatus === 'missing').length,
    failedRows: failedJoinRows,
  },
  type4Scatter: type4ScatterContract,
  boundary: {
    closed: [
      'server door state machine, unique 0x200 writer and attackability exclusion',
      'client 0x8002 producer census and client/server source+8/target+10 field alignment',
      'LinkMob direct/literal reference census across all four deployed ELFs',
      'Event table/SpawnGroup EventID census, type4 scatter totals and specials anomalies',
    ],
    open: [
      'runtime door request ingress and live Event/type4 execution',
      'runtime-indirect LinkMob callers',
      '8 unresolved type4 rows, 64 non-modern rows, failed joins and specials anomalies',
    ],
  },
};

const findings = [
  {
    id: 'E112-F01',
    title: 'Door state machine has one static 0x200 writer and strict >9s reset',
    claim:
      'change_object_status_announce is the sole static writer of state170=0x200, and tick_object_door_manage resets 0x200 to 0x100 only when elapsed time is strictly greater than 9 seconds.',
    evidence: ['doorContract', 'state170Census', 'E112-F02'],
  },
  {
    id: 'E112-F02',
    title: 'DoUpChangeTarget is statically bound to opcode 0x8002 and type 0x10',
    claim:
      'interpret_single calls DoUpChangeTarget once; the handler resolves source/target spawns and invokes change_object_status_announce only after target raw type bits equal 0x10.',
    evidence: ['doorCalls', 'E95 handler matrix', '0x0806b03f'],
  },
  {
    id: 'E112-F03',
    title: 'Category-11 doors are excluded from attackability',
    claim:
      'is_attackable_object contains category branches for {1,5,6,10,12}, has no category-11 branch, and category 12 short-circuits on nonnull world.',
    evidence: ['doorContract.attackableObjectCategories', '0x080baec4'],
  },
  {
    id: 'E112-F04',
    title: 'Client 0x8002 frame builder is unique at 0x004502c0',
    claim:
      'The exact 66 c7 44 24 08 02 80 instruction occurs once in .text; 22 other u16le 0x8002 hits are data or cross-instruction matches, and little-endian u32le 0x8002 has zero hits.',
    evidence: ['clientDoorRequestContract.census', 'clientFunctionEvidence.client_0x8002_builder'],
  },
  {
    id: 'E112-F05',
    title: 'Client 0x8002 producer has exactly four static callers',
    claim:
      'Direct-call scanning finds four calls to 0x004502c0: 0x0047c7b7 in 0x0047c410 (case 0x1044), 0x00480da1/0x00480dcc in 0x00480c60 (case 0x2037), and 0x00482632 in 0x00480c60 (case 0x209a).',
    evidence: ['clientProducerCallers'],
  },
  {
    id: 'E112-F06',
    title: 'Client and server agree on 0x8002 source/target offsets',
    claim:
      'The client writes source spawn id at frame+0x08 and target at frame+0x0a; the server DoUpChangeTarget binding consumes those same u16 offsets.',
    evidence: ['client0x8002Anchors', 'doorContract'],
  },
  {
    id: 'E112-F07',
    title: 'Client 0x8002 frame can be sent with uninitialized byte range',
    claim:
      'When [this+0x14] is null, the 0x004502c0 producer skips the only write to frame+0x06 yet still sends a 12-byte frame.',
    evidence: ['0x004502d8', '0x004502ea', '0x00450320'],
  },
  {
    id: 'E112-F08',
    title: 'Supplied Event table and SpawnGroup EventIDs are empty',
    claim:
      'Event.frm parses as 11 columns and 39-byte records; Event.MYD is zero bytes, Event.MYI is 1,024 bytes, and all 32,069 + 16,629 SpawnGroup EventID values are zero.',
    evidence: ['eventTableContract', 'spawnGroupEventIdCensus'],
  },
  {
    id: 'E112-F09',
    title: 'Modern scatter accounts for 1,083 raw type4 records',
    claim:
      'Six modern layouts resolve 1,075 mapped + 8 unresolved + 0 out-of-bounds type4 rows, while 64 raw type4 rows remain non-modern under source zones 120/121/221/321.',
    evidence: ['type4ScatterContract', 'modernLayouts'],
  },
  {
    id: 'E112-F10',
    title: 'Eight unresolved modern type4 records are a contiguous z100 block',
    claim:
      'Modern zone 199 maps source zone 100 recordIndex 7..14 to ids 107..100 with flags 0 and status UNRESOLVED_MODEL_REFERENCE.',
    evidence: ['unresolvedType4Rows'],
  },
  {
    id: 'E112-F11',
    title: 'Object joins expose three missing edges across two rows',
    claim:
      '520002/5200809 matches category 12 barrier model 1007 but lacks SpawnGroup; 9900000/990000 lacks both object 101 and SpawnGroup.',
    evidence: ['failedJoinRows'],
  },
  {
    id: 'E112-F12',
    title: 'Specials table preserves fourth-token anomalies',
    claim:
      'The 100 contiguous IDs have 22 exact lang tokens, one lnag at id 49, and 77 missing fourth tokens; the table is not normalized silently.',
    evidence: ['specialsTable', 'type4ScatterContract.specialsTable'],
  },
  {
    id: 'E112-F13',
    title: 'Three LinkMob helpers have zero direct or literal deployed-image references',
    claim:
      'is_chief_linkmob, propagate_goal_to_soldiers and begin_walk_to_goal_linkmob each occur once in zoned symtab and zero times in dynsym, relocations, executable rel32 targets or non-debug VA literals across all four ELFs.',
    evidence: ['helperReferenceCensus', 'linkmobCallerCensus'],
  },
  {
    id: 'E112-F14',
    title: 'NiSortAdjustNode is registered exhaustively and overrides traversal at +0x80',
    claim:
      'NiSortAdjustNode has 202 exact factory/string registration wrappers and a vtable whose +0x80 slot is 0x005b1480; the override binds node+0x104 mode and node+0x108 accumulator into traversal.',
    evidence: ['niSortContract.registration', 'niSortContract.methods.traverseOverride'],
  },
  {
    id: 'E112-F15',
    title: 'BPlay scene render bridges to NiSort traversal and active accumulator slots',
    claim:
      'BPlay render calls scene traversal 0x005b8880 repeatedly; that traversal calls camera vtable +0x80, while scene render binds the accumulator into [renderer+0x8] around +0x2c and +0x30 calls.',
    evidence: ['sceneAnchors', 'niSortContract.factory.keySlots'],
  },
  {
    id: 'E112-F16',
    title: 'D3D renderer boundary is proven but canonical state mapping is not',
    claim:
      'NiDX8Renderer and D3D8.DLL/Direct3DCreate8 paths, queue drain, flush and resource vcall +0xb8 are byte-anchored; no inspected path maps ZEnable/ZWrite/ZFunc/SrcBlend/DestBlend/AlphaBlendEnable/AlphaTestEnable to a canonical state setter.',
    evidence: ['d3dContract', 'canonicalStateStringCounts', 'numericConstantCensus'],
  },
];

const corrections = [
  'E107-era closure remains valid, but E112 recomputes all door/LinkMob/Event/type4/specials facts from original inputs rather than reading E107 outputs.',
  'state170=0x200 has exactly one static writer at 0x080f9feb; state170=0x100 has exactly two at 0x0806216a and 0x080fa00f.',
  'The 0x8002 client-producing instruction is unique at 0x00450301; only 0x00450306 is the matching u16le data hit, and the other 22 u16le hits are not frame builders.',
  '0x004502c0 is the complete 113-byte producer span; frame+0x06 is conditionally written and can remain uninitialized when [this+0x14] is null.',
  'The client source spawn id is at frame+0x08 and target is at frame+0x0a, matching DoUpChangeTarget rather than a reversed layout.',
  'Event.MYD is empty and all imported SpawnGroup EventID values are zero; E112 does not reconstruct absent Event rows.',
  'Modern raw type4 is 1,083 = 1,075 mapped + 8 unresolved + 0 out-of-bounds; 64 additional raw rows are non-modern.',
  'The unresolved modern rows are zone 199/source zone 100 recordIndex 7..14 with ids 107..100, flags 0, and UNRESOLVED_MODEL_REFERENCE status.',
  'The three join failures are 520002/5200809 (missing SpawnGroup only) and 9900000/990000 (missing object and SpawnGroup).',
  'Specials has 22 lang, one lnag at id 49, and 77 missing fourth tokens across 100 contiguous ids.',
  'NiSortAdjustNode registration occurs 202 times for the exact factory/string pair; fixing only the three first-seen wrappers would be incomplete.',
  'NiSortAdjustNode copy/create allocation helper is 0x005b1590 and factory is 0x005b1640; vtable +0x80 is the traversal override 0x005b1480.',
  'Traversal mode mapping is 1 => clear active accumulator, 2 => swap/bind accumulator and invoke +0x2c/+0x30, then restore; actual byte offsets are anchored rather than inferred from mnemonics.',
  'BPlay scene render writes the scene accumulator to [renderer+0x8] at 0x0043d9a6, calls +0x2c at 0x0043d9b7, traverses at 0x0043d9dc, and calls +0x30 at 0x0043d9ea.',
  '0x0060ac10 is the standalone 0x1c D3D8 wrapper factory; the renderer-create path at 0x00603aa0 duplicates dynamic loading and creates the 0x660 renderer before the wrapper.',
  '0x00613f70 issues numeric 0x89/0x91/0x93/0x94 pushes and ten +0xc8 virtual calls; numeric ordinals alone do not prove canonical D3D Z/blend/alpha state semantics.',
  'The D3D string addresses are m_destBlend at 0x0080a0e8, m_bZWrite at 0x0080a920, m_bZTest at 0x0080a92c, and D3DERR_CONFLICTINGRENDERSTATE at 0x0080c994; they are symbols without a proven setter mapping.',
];

const residuals = [
  { id: 'E112-R01', title: 'Live door request ingress', detail: 'Static client producers and server DoUpChangeTarget are linked, but the live actor/input path reaching each caller is not observed.', severity: 'C' },
  { id: 'E112-R02', title: 'Client caller switch semantics', detail: 'Four static callers are exact; runtime conditions and state transitions selecting cases 0x1044/0x2037/0x209a remain unobserved.', severity: 'C' },
  { id: 'E112-R03', title: 'Optional 0x8002 field +0x06', detail: 'The semantic meaning of frame+0x06 and server tolerance of the [this+0x14]==0 uninitialized path are not established.', severity: 'C' },
  { id: 'E112-R04', title: 'Transparent occlusion membership', detail: 'Whether transparent leaves enter the occlusion set and runtime values/writers of sorter+0x34 remain open.', severity: 'C' },
  { id: 'E112-R05', title: 'Sorter camera binding', detail: 'sorter+0x04 is initialized from a constructor argument or zero, but the live camera assignment and lifetime are not proven.', severity: 'C' },
  { id: 'E112-R06', title: 'NiSort live mode transition', detail: 'Binding/serialization methods and mode 1/2 behavior are static; no direct BPlay store proving a live mode 1->2 transition was found.', severity: 'C' },
  { id: 'E112-R07', title: 'Global accumulator bindings', detail: 'Renderer+0x8 and camera+0x1a0 paths are anchored, but all runtime global render-object/camera/accumulator pairings remain unobserved.', severity: 'C' },
  { id: 'E112-R08', title: 'Scene lifetime and traversal timing', detail: 'BPlay/CharacterSceneRoot/BPlaySceneRoot anchors identify ownership links but not actual construction order, camera transitions or frame timing.', severity: 'C' },
  { id: 'E112-R09', title: 'Canonical D3D state mapping', detail: 'No static mapping closes ZEnable/ZWrite/ZFunc/Blend/AlphaTest or actual D3D render-state setter invocation.', severity: 'C' },
  { id: 'E112-R10', title: 'Numeric resource/material ordinals', detail: 'The 0x89/0x91/0x93/0x94 values passed to virtual +0xc8 are known numerically but their semantic enum and GPU state effect are unknown.', severity: 'C' },
  { id: 'E112-R11', title: 'D3D adapter/device behavior', detail: 'Dynamic D3D8 device creation, capabilities, format fallback and draw submission order cannot be verified without executing or capturing the client.', severity: 'C' },
  { id: 'E112-R12', title: 'LinkMob indirect callers', detail: 'Zero direct/literal references in all four ELFs does not mathematically exclude runtime-computed indirect invocation.', severity: 'C' },
  { id: 'E112-R13', title: 'Live Event execution', detail: 'Event.MYD is empty and all exported SpawnGroup EventIDs are zero; no live event row or trigger timeline is available.', severity: 'C' },
  { id: 'E112-R14', title: 'Eight unresolved modern type4 models', detail: 'Zone 199/source 100 ids 107..100 remain unresolved model references and cannot be rendered or simulated from this dataset.', severity: 'C' },
  { id: 'E112-R15', title: '64 non-modern type4 records', detail: 'Raw source zones 120/121/221/321 remain outside the six modern scatter layouts.', severity: 'C' },
  { id: 'E112-R16', title: 'Failed joins and specials anomalies', detail: 'Two ObjectSpawn rows still miss joins and the specials fourth-token anomalies have no static runtime fallback proof.', severity: 'C' },
  { id: 'E112-R17', title: 'Cross-process frame capture', detail: 'No client/server was launched and no packet capture or database session was performed for this static verifier.', severity: 'D' },
  { id: 'E112-R18', title: 'Web consumption and pixel parity', detail: 'The Web product does not consume E112 contracts, and bridge/interior transparency has no pixel-level replay comparison.', severity: 'D' },
];

const statusProposals = [
  {
    routeId: 'RR-07-U09',
    currentStatus: 'C-lead',
    proposedStatus: 'C-lead',
    rationale:
      'E112 closes the unique client 0x8002 producer, NiSortAdjustNode traversal contract and BPlay-to-camera-vfunc static bridge, but runtime ingress, live mode transitions, transparent occlusion and canonical D3D state remain open.',
    acceptedEvidenceIds: ['E112-F01', 'E112-F02', 'E112-F04', 'E112-F05', 'E112-F06', 'E112-F14', 'E112-F15', 'E112-F16'],
    residuals: ['E112-R01', 'E112-R04', 'E112-R05', 'E112-R06', 'E112-R07', 'E112-R09', 'E112-R17'],
  },
  {
    routeId: 'RR-07-U06',
    currentStatus: 'B-partial',
    proposedStatus: 'B-partial',
    rationale:
      'Modern/non-modern type4 boundaries, unresolved block, joins and scene ownership anchors are deterministic, but live object lifecycle and unresolved model mappings remain open.',
    acceptedEvidenceIds: ['E112-F09', 'E112-F10', 'E112-F11', 'E112-F15'],
    residuals: ['E112-R08', 'E112-R14', 'E112-R15', 'E112-R16', 'E112-R18'],
  },
  {
    routeId: 'RR-07-U03',
    currentStatus: 'B-partial',
    proposedStatus: 'B-partial',
    rationale:
      'Event/SpawnGroup emptiness and type4/specials anomalies are independently recomputed, but no live Event path or Web consumer exists.',
    acceptedEvidenceIds: ['E112-F08', 'E112-F09', 'E112-F10', 'E112-F11', 'E112-F12'],
    residuals: ['E112-R13', 'E112-R14', 'E112-R15', 'E112-R16', 'E112-R17', 'E112-R18'],
  },
];

const targetAcceptance = [
  { id: 'E112-TA01', requirement: 'Recompute door writer, state and attackability static contract', status: 'passed-static', evidence: ['doorContract', 'state170Census'] },
  { id: 'E112-TA02', requirement: 'Exhaustively census client 0x8002 frame builders and non-builder hits', status: 'passed-static', evidence: ['clientDoorRequestContract.census'] },
  { id: 'E112-TA03', requirement: 'Resolve direct client callers and link 0x8002 fields to DoUpChangeTarget', status: 'passed-static', evidence: ['clientProducerCallers', 'client0x8002Anchors'] },
  { id: 'E112-TA04', requirement: 'Re-extract Event table and SpawnGroup EventID census', status: 'passed-static', evidence: ['eventTableContract'] },
  { id: 'E112-TA05', requirement: 'Recompute modern/non-modern type4, unresolved rows and specials anomalies', status: 'passed-static', evidence: ['type4ScatterContract'] },
  { id: 'E112-TA06', requirement: 'Recompute failed join diagnostics', status: 'passed-static', evidence: ['objectJoin'] },
  { id: 'E112-TA07', requirement: 'Prove LinkMob four-ELF direct/literal reference census', status: 'passed-static', evidence: ['linkmobCallgraphContract'] },
  { id: 'E112-TA08', requirement: 'Anchor NiSortAdjustNode factory, 202 registrations, vtable and traversal override', status: 'passed-static', evidence: ['niSortContract'] },
  { id: 'E112-TA09', requirement: 'Anchor BPlay/scene root ownership and renderer accumulator bridge', status: 'passed-static', evidence: ['sceneAnchors', 'cameraSceneD3dContract.sceneOwnership'] },
  { id: 'E112-TA10', requirement: 'Anchor NiDX8Renderer/D3D8 creation, queue drain and resource boundary', status: 'passed-static', evidence: ['d3dContract'] },
  { id: 'E112-TA11', requirement: 'Prove live transparent occlusion, sorter+0x34 and mode 1->2 transitions', status: 'open', evidence: ['E112-R04', 'E112-R05', 'E112-R06'] },
  { id: 'E112-TA12', requirement: 'Map numeric dispatch and canonical D3D render state', status: 'open', evidence: ['E112-R09', 'E112-R10', 'E112-R11'] },
  { id: 'E112-TA13', requirement: 'Observe live capture, runtime indirect LinkMob calls and Web consumption', status: 'open', evidence: ['E112-R12', 'E112-R17', 'E112-R18'] },
];

const implementationRequirements = [
  { id: 'E112-REQ-01', area: 'Door state', requirement: 'Implement category-11 0x100/0x200 transitions with the timestamp write and strict >9s reset; do not introduce another 0x200 writer.', source: ['E112-F01', 'E112-F02'] },
  { id: 'E112-REQ-02', area: 'Client 0x8002', requirement: 'Represent 0x8002 as exactly 12 bytes with prefix 0xb38c, length 8, opcode 0x8002, source+8 and target+10; expose field+6 as conditional and unresolved.', source: ['E112-F04', 'E112-F06', 'E112-F07', 'E112-R03'] },
  { id: 'E112-REQ-03', area: 'Client callers', requirement: 'Keep caller mapping at 0x0047c7b7, 0x00480da1, 0x00480dcc and 0x00482632; require live traces before claiming state conditions for switch cases 0x1044/0x2037/0x209a.', source: ['E112-F05', 'E112-R02'] },
  { id: 'E112-REQ-04', area: 'Door attackability', requirement: 'Keep category 11 outside attackability and preserve category-12 world short-circuit behavior.', source: ['E112-F03'] },
  { id: 'E112-REQ-05', area: 'Event data', requirement: 'Treat supplied Event rows as empty and do not invent live event rows from SpawnGroup zero EventIDs.', source: ['E112-F08', 'E112-R13'] },
  { id: 'E112-REQ-06', area: 'Modern type4', requirement: 'Consume scatter.layoutsByZone records/unresolvedRecords and preserve 1,075 mapped + 8 unresolved + 0 out-of-bounds totals.', source: ['E112-F09', 'E112-F10'] },
  { id: 'E112-REQ-07', area: 'Unresolved models', requirement: 'Surface zone 199/source 100 recordIndex 7..14 ids 107..100 as unresolved-model diagnostics instead of silently dropping them.', source: ['E112-F10', 'E112-R14'] },
  { id: 'E112-REQ-08', area: 'Non-modern type4', requirement: 'Keep 64 raw records for source zones 120/121/221/321 outside modern scatter.', source: ['E112-F09', 'E112-R15'] },
  { id: 'E112-REQ-09', area: 'Join/specials diagnostics', requirement: 'Expose both failed ObjectSpawn rows and the lang/lnag/missing fourth-token counts without normalization.', source: ['E112-F11', 'E112-F12'] },
  { id: 'E112-REQ-10', area: 'LinkMob', requirement: 'Claim zero static direct/literal references only; do not claim runtime unreachability or synthesize indirect call edges.', source: ['E112-F13', 'E112-R12'] },
  { id: 'E112-REQ-11', area: 'NiSort lifecycle', requirement: 'Model mode 1 clear and mode 2 bind/vcall+0x2c/traverse/vcall+0x30/restore semantics, with active accumulator saved from [[camera+0x1a0]+0x08].', source: ['E112-F14'] },
  { id: 'E112-REQ-12', area: 'NiSort registrations', requirement: 'Account for all 202 factory/string registration wrappers instead of hard-coding the first three or eleven anchors.', source: ['E112-F14'] },
  { id: 'E112-REQ-13', area: 'Scene binding', requirement: 'Preserve BPlay render to scene traversal to camera vtable +0x80 edge, and bind active accumulator to [renderer+0x8] around +0x2c/+0x30.', source: ['E112-F15'] },
  { id: 'E112-REQ-14', area: 'Alpha sort', requirement: 'Preserve Z -> Y -> X -> final comparator ordering and tail-to-head replay; keep sorter+0x34/transparent membership open until runtime proof.', source: ['cameraBaselineContract.sorter', 'E112-R04'] },
  { id: 'E112-REQ-15', area: 'D3D boundary', requirement: 'Separate verified NiDX8Renderer/D3D8 wrapper and resource dispatch facts from unproven canonical Z/blend/alpha state.', source: ['E112-F16', 'E112-R09', 'E112-R10'] },
  { id: 'E112-REQ-16', area: 'Dynamic validation', requirement: 'Before claiming 1:1 rendering or live door behavior, capture runtime mode transitions, indirect LinkMob calls, GPU state/draw order and pixel comparisons.', source: ['E112-R06', 'E112-R11', 'E112-R17', 'E112-R18'] },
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
    'gayax-web/scripts/verify-e112-camera-scene-d3d-door-linkmob.mjs',
    `${outputDirectoryRelative}/camera-scene-d3d-contract.json`,
    `${outputDirectoryRelative}/door-linkmob-data-contract.json`,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/schema.json`,
  ],
};

assertEqual('metadata', 'assertion_ids_unique', assertionIds.size, assertionList.length);
assert(
  'metadata',
  'assertion_count_within_preferred_cap',
  assertionList.length <= 24_998,
  `${assertionList.length} <= 24998`,
);
assert(
  'metadata',
  'assertion_count_within_hard_cap',
  assertionList.length <= 31_516,
  `${assertionList.length} <= 31516`,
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
  $id: 'https://gayax.local/schemas/reverse-e112-camera-door-linkmob-evidence-v1.schema.json',
  title: 'Gayax E112 camera, scene, D3D, door request, LinkMob and data evidence',
  description: 'Deterministic static evidence for issue #59 covering RR-07-U09/U06/U03 and RR-06.',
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
    'clientFunctionEvidence',
    'cameraSceneD3dContract',
    'doorLinkmobDataContract',
    'scriptManifest',
    'schemaManifest',
    'cameraSceneD3dContractManifest',
    'doorLinkmobDataContractManifest',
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
    schema: { const: 'gayax-e112-camera-scene-d3d-door-linkmob-evidence-v1' },
    schemaVersion: { const: SCHEMA_VERSION },
    evidenceId: { const: 'E112' },
    issue: { const: '#59' },
    round: { type: 'object' },
    routes: { type: 'object' },
    status: { const: 'mixed' },
    evidenceLayers: { type: 'object' },
    inputs: { type: 'array', minItems: 11, maxItems: 11 },
    dependencies: { type: 'array', minItems: 3, maxItems: 3 },
    binaryStructure: { type: 'object' },
    zonedFunctionEvidence: { type: 'object', minProperties: ZONED_FUNCTION_SPECS.length },
    clientFunctionEvidence: { type: 'object', minProperties: CLIENT_FUNCTION_SPECS.length },
    cameraSceneD3dContract: { type: 'object' },
    doorLinkmobDataContract: { type: 'object' },
    scriptManifest: { $ref: '#/$defs/manifest' },
    schemaManifest: { $ref: '#/$defs/manifest' },
    cameraSceneD3dContractManifest: { $ref: '#/$defs/manifest' },
    doorLinkmobDataContractManifest: { $ref: '#/$defs/manifest' },
    findings: { type: 'array', minItems: findings.length, maxItems: findings.length },
    corrections: { type: 'array', minItems: corrections.length, maxItems: corrections.length },
    residuals: { type: 'array', minItems: residuals.length, maxItems: residuals.length },
    statusProposals: { type: 'array', minItems: statusProposals.length, maxItems: statusProposals.length },
    targetAcceptance: { type: 'array', minItems: targetAcceptance.length, maxItems: targetAcceptance.length },
    implementationRequirements: {
      type: 'array',
      minItems: implementationRequirements.length,
      maxItems: implementationRequirements.length,
    },
    readonlyBoundary: { type: 'object' },
    assertions: { type: 'array', minItems: 1 },
    summary: {
      type: 'object',
      required: ['total', 'passed', 'failed', 'uniqueIds'],
      additionalProperties: false,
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
const cameraSceneD3dText = stableJson(cameraSceneD3dContract);
const doorLinkmobDataText = stableJson(doorLinkmobDataContract);
const schemaManifest = manifestFor(`${outputDirectoryRelative}/schema.json`, schemaText);
const cameraSceneD3dManifest = manifestFor(
  `${outputDirectoryRelative}/camera-scene-d3d-contract.json`,
  cameraSceneD3dText,
);
const doorLinkmobDataManifest = manifestFor(
  `${outputDirectoryRelative}/door-linkmob-data-contract.json`,
  doorLinkmobDataText,
);
const scriptManifest = manifestFor(
  'gayax-web/scripts/verify-e112-camera-scene-d3d-door-linkmob.mjs',
  fs.readFileSync(scriptPath, 'utf8'),
);

const evidence = {
  schema: 'gayax-e112-camera-scene-d3d-door-linkmob-evidence-v1',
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
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
  status: ROUND.status,
  evidenceLayers: {
    staticBinaryInstructions: true,
    deterministicDataCensus: true,
    memoryOnlyRuntimeFixtures: false,
    liveCapture: false,
    webConsumption: false,
    interpretation:
      'All claims come from pinned static binaries/tables/imports and deterministic byte/census checks; no live process, database, network or GPU observation was performed.',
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
  clientFunctionEvidence,
  cameraSceneD3dContract,
  doorLinkmobDataContract,
  scriptManifest,
  schemaManifest,
  cameraSceneD3dContractManifest: cameraSceneD3dManifest,
  doorLinkmobDataContractManifest: doorLinkmobDataManifest,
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
  artifact: 'gayax-e112-camera-scene-d3d-door-linkmob-manifest-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  schema: schemaManifest,
  cameraSceneD3dContract: cameraSceneD3dManifest,
  doorLinkmobDataContract: doorLinkmobDataManifest,
  evidence: evidenceManifest,
  expectedFiles: [
    'camera-scene-d3d-contract.json',
    'door-linkmob-data-contract.json',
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
    evidenceExcludesSelfAndManifestHashes: true,
  },
  readonlyBoundary,
};
const manifestText = stableJson(manifest);

const outputTexts = {
  'camera-scene-d3d-contract.json': cameraSceneD3dText,
  'door-linkmob-data-contract.json': doorLinkmobDataText,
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
if (outputNames.length !== 5) throw new Error(`expected 5 output files, got ${outputNames.length}`);
if (readbackMismatches.length !== 0) throw new Error(`readback mismatches: ${stableJson(readbackMismatches)}`);
if (unexpectedEntries.length !== 0) throw new Error(`unexpected output entries: ${stableJson(unexpectedEntries)}`);

const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: { primary: ROUND.primaryRoutes, related: ROUND.relatedRoutes },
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
    clientFunctions: Object.keys(clientFunctionEvidence).length,
    cameraFunctions: Object.keys(cameraFunctionEvidence).length,
    niSortRegistrations: niSortRegistrationMatches.length,
    state170Instances: state170PatternMatches.length,
    state170Mask200Instances: state170Mask200Matches.length,
    failedJoinRows: failedJoinRows.length,
    unresolvedType4Rows: unresolvedType4Rows.length,
  },
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
