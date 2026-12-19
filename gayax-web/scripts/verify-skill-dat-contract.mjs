#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseArtDat } from '../src/spell-evidence-format.js';
import { parseLegacyFrm, readLegacyTableBuffers } from './legacy-mysql.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 48,
  evidenceId: 'E99',
  issue: '#46',
  routes: Object.freeze(['RR-10-U04', 'RR-10-U05', 'RR-10-U06', 'RR-02-U06']),
  status: 'B-partial',
});

const CLASS_NAMES = Object.freeze([
  'knight',
  'warlock',
  'slaughter',
  'mystic',
  'templar',
  'wizard',
  'rogue',
  'bard',
]);

const SKILL_DAT = Object.freeze({
  headerBytes: 8,
  recordBytes: 0x944,
  recordCount: 65,
  nameBytes: 256,
  minLevelsOffset: 260,
  maxLevelsOffset: 292,
  descriptionsOffset: 324,
  descriptionBytes: 255,
  iconIdOffset: 2364,
  nameIdOffset: 2368,
});

const ART_STYLE_LABELS = Object.freeze({
  0: 'invalid-or-unset',
  1: 'magic',
  2: 'melee',
  3: 'song',
  4: 'meleerange',
  5: 'passive',
});

const ART_SCRIBE_TYPE_LABELS = Object.freeze({
  0: 'invalid-or-unset',
  1: 'unknown',
  2: 'new',
  3: 'upgrade',
  4: 'end',
  5: 'scribe',
});

const ART_TARGET_ROWS = Object.freeze(new Set([13, 16, 17, 19, 33, 41, 55, 57, 58, 61, 62, 63, 80]));

const PASSIVE_EFFECT_HANDLERS = Object.freeze([
  Object.freeze({
    effect: 0x81,
    symbol: 'do_passive_effect_strength',
    entry: 0x0810f544,
    size: 574,
    sha256: '953eed8cc032cbd82ba4aa964a6c70be83382afe9417d5392d9447bc8b05acf1',
    actorOffset: 0x74,
    semantic: 'strength accumulator',
  }),
  Object.freeze({
    effect: 0x82,
    symbol: 'do_passive_effect_dexterity',
    entry: 0x0810fe48,
    size: 578,
    sha256: 'ed5330cff291f6a262e20c9bfca9878489f6669ee96eaa91b25a78dc8b54566b',
    actorOffset: 0x80,
    semantic: 'dexterity accumulator',
  }),
  Object.freeze({
    effect: 0x83,
    symbol: 'do_passive_effect_vitality',
    entry: 0x0810f784,
    size: 614,
    sha256: '5f3c4e2e297ebfb8ea55267a2d1eb8a7fc694551aca8d36b28d29910c29d0b2a',
    actorOffset: 0x78,
    semantic: 'vitality accumulator',
  }),
  Object.freeze({
    effect: 0x84,
    symbol: 'do_passive_effect_mental',
    entry: 0x0810f9ec,
    size: 588,
    sha256: '4d88b13d5dc91f4853fba6b225b500da5e7747bdc85eb598ce2b5ae055fd761e',
    actorOffset: 0x84,
    semantic: 'mental accumulator',
  }),
  Object.freeze({
    effect: 0x85,
    symbol: 'do_passive_effect_charisma',
    entry: 0x0810fc38,
    size: 528,
    sha256: '6b65fd4132e6abba74f90e89b00dc35a08cf583dc915640ff906ca13aaa086d6',
    actorOffset: 0x7c,
    semantic: 'charisma accumulator',
  }),
  Object.freeze({
    effect: 0x86,
    symbol: 'do_passive_effect_fire',
    entry: 0x0811008c,
    size: 544,
    sha256: 'a122f134c33fc500102196f1d146a49daacda0a2475a411714d43e7695bdf2c8',
    actorOffset: 0x88,
    semantic: 'fire resistance accumulator',
  }),
  Object.freeze({
    effect: 0x87,
    symbol: 'do_passive_effect_water',
    entry: 0x081106ec,
    size: 544,
    sha256: 'bdbe6b18d3372e06c1219c4736e4e557c8b667490ec0ea67bd8bff81d914450d',
    actorOffset: 0x8c,
    semantic: 'water resistance accumulator',
  }),
  Object.freeze({
    effect: 0x88,
    symbol: 'do_passive_effect_wind',
    entry: 0x0811090c,
    size: 544,
    sha256: '1c72629c9b612e0d2420263b1d68efa17d9c468565f40e2e0f6f3e638d01884d',
    actorOffset: 0x90,
    semantic: 'wind resistance accumulator',
  }),
  Object.freeze({
    effect: 0x89,
    symbol: 'do_passive_effect_earth',
    entry: 0x081102ac,
    size: 544,
    sha256: '85b12da3006c8e68b84d1293d387f92b62d644546e172aed79acc39c7f80f88f',
    actorOffset: 0x94,
    semantic: 'earth resistance accumulator',
  }),
  Object.freeze({
    effect: 0x8a,
    symbol: 'do_passive_effect_spirit',
    entry: 0x081104cc,
    size: 544,
    sha256: '26cab1e6606d356489957284bccfcf8c8d16c83dd15ccce22c62440c6e36392f',
    actorOffset: 0x98,
    semantic: 'spirit resistance accumulator',
  }),
  Object.freeze({
    effect: 0x8b,
    symbol: 'do_passive_effect_hp',
    entry: 0x08110b2c,
    size: 384,
    sha256: 'e5c516e62784bca44305add2f6af14d22738a5ea04cda924a74676b8b6f5e3f4',
    actorOffset: 0xb7c,
    semantic: 'max HP accumulator',
  }),
  Object.freeze({
    effect: 0x8c,
    symbol: 'do_passive_effect_mana',
    entry: 0x08110cac,
    size: 332,
    sha256: '5974d1c5c918056df858098ca8452e5bce351d8d5874c8b6f310f22c769386a4',
    actorOffset: 0xb80,
    semantic: 'max mana accumulator',
  }),
  Object.freeze({
    effect: 0x8d,
    symbol: 'do_passive_effect_stamina',
    entry: 0x08110df8,
    size: 332,
    sha256: '9690c6c639ac7e57f487bf999a6afe99776613fe14a1e598c62f74f90a00851a',
    actorOffset: 0xb84,
    semantic: 'max stamina accumulator',
  }),
  Object.freeze({
    effect: 0x8e,
    symbol: 'do_passive_effect_regen_hp',
    entry: 0x08110f44,
    size: 235,
    sha256: '032cf372736b15aa88fca105f8e2931e94a4ee0b148edf647c48952622a24b97',
    actorOffset: 0xb88,
    semantic: 'HP regeneration accumulator',
  }),
  Object.freeze({
    effect: 0x8f,
    symbol: 'do_passive_effect_regen_mp',
    entry: 0x08111030,
    size: 235,
    sha256: '0352be9e9897a9aae3c019acfa8d039cf61e7ed88da56fbb149807892e8472f2',
    actorOffset: 0xb8c,
    semantic: 'MP regeneration accumulator',
  }),
  Object.freeze({
    effect: 0x90,
    symbol: 'do_passive_effect_regen_sp',
    entry: 0x0811111c,
    size: 235,
    sha256: '16a918b133b28aa055957b5a57f1ed900097b949d77c05b76928b0cf4b74a149',
    actorOffset: 0xb90,
    semantic: 'SP regeneration accumulator',
  }),
  Object.freeze({
    effect: 0x92,
    symbol: 'do_passive_effect_adjusthate',
    entry: 0x08111208,
    size: 235,
    sha256: '128314afe87928fdf245729845b99c5d598552e35682f0015913244659723271',
    actorOffset: 0xe78,
    semantic: 'hate adjustment accumulator',
  }),
  Object.freeze({
    effect: 0x93,
    symbol: 'do_passive_effect_physicalabsorb',
    entry: 0x081112f4,
    size: 235,
    sha256: 'a2e6266bc14d3c00578a347ccc4f8e5e59ede856b9266b54e36b27e28f287a22',
    actorOffset: 0xbf4,
    semantic: 'physical absorption accumulator',
  }),
  Object.freeze({
    effect: 0x94,
    symbol: 'do_passive_effect_adjustattackrate',
    entry: 0x081113e0,
    size: 235,
    sha256: '887cf84a541c56bbfec084d1c55855fdaa82d242f64d67b0d119e8ef1f1ade90',
    actorOffset: 0xbdc,
    semantic: 'attack-rate adjustment accumulator',
  }),
  Object.freeze({
    effect: 0x98,
    symbol: 'do_passive_effect_melee_critical_prob',
    entry: 0x081114cc,
    size: 235,
    sha256: 'b4bdc91066e859b19674dbd01a8ff8a6c797f33fc67e0e26ee40b3c25c1b29b1',
    actorOffset: 0xe80,
    semantic: 'melee critical probability accumulator',
  }),
  Object.freeze({
    effect: 0x9b,
    symbol: 'do_passive_effect_art_critical_prob',
    entry: 0x081115b8,
    size: 235,
    sha256: '26572d5ca238713190eb1f1bab7f37ab1e801cc94823ea31da9c6d839ebfba85',
    actorOffset: 0xe88,
    semantic: 'art critical probability accumulator',
  }),
]);

const SERVER_FUNCTION_SPECS = Object.freeze([
  ['read_art_table', 0x0805a4fc, 4702, 'eb19b1881e89e604e0666beadf2008a62187b24fed114d02404e7cf728b0f367'],
  ['find_art_table', 0x0809dd58, 195, '8882c23dad2301ad65cd431f2ec209c8ca30564a1e1d27e6b5ab63d28428d562'],
  ['spawn_buff_status', 0x0809e814, 1384, '643b8a38a08c2045e780c85649ca93ec6033fed89c57464664185965d5dc5ac0'],
  ['is_passive_effect', 0x0809dd20, 55, '8d80ecbfbe0bea7c696955bd6a6b10eb0be8715399cbc17b7dba48139adae2e9'],
  ['do_passive_effect', 0x081116a4, 806, '3485e8971a2b7af059f85d3774011e23d172da9c117deb5b606c2fc6b28b2983'],
  ['spawn_passive_status', 0x080a0420, 311, '4013b5c1033e417ff8a4b81d543141cd6f3f0553a49877f050689e46cc8cbbbc'],
  ['spawn_depassive', 0x080a0644, 265, 'fa364d35b356fbd2e439ae64c1025ff288464fa89dd5915a197ffacb7379749a'],
  ['passive_cast_art', 0x080a02d8, 327, '684283de844fa32f399e4755c35b1ffee84f059f25149ce4db7bca4cb0859cab'],
  ['find_passive_instance_artid', 0x0809d404, 95, '2776b5207da8784a6bb7454ea6cf03ae07f72cd57f4ad09706b58dc59efe1cb9'],
  ['spawn_scribe_new_art', 0x0809d464, 462, '42c4463696d7eaefe4119122cfc66f192212f219f6175ef097fb84f4ec1eaf87'],
  ['spawn_scribe_upgrade_art', 0x0809d634, 825, '873d674fc92ecb9bdac5a182dbb4344bad85df7b2c4a75e2ec99ee2bcaefebc4'],
  ['enterzone_player_passive_effect', 0x08089190, 306, 'ab1c51ed0bdbc0eefd0652867e826d52decf33145335cc45a828a322534ea1c0'],
  ['DoUpStartCast', 0x080a4854, 2740, '8763e9e256ac67d8748890c00bcf82bd616e9a99e683356632d3f5c3821942f2'],
  ['get_cast_cost', 0x080a1a18, 128, 'ae483c06468fe40b634718d52c254867cb89f915f7db41b56fcaebd289b16dc9'],
  ['get_casting_adj', 0x080a164c, 124, 'b8fbb0c7ddefe103d59195cb3291058aca2c868a0738d6ef529d14e155c28809'],
  ['make_cast', 0x080a16c8, 399, '3b2ded9a570b2cdbd8dbabf67a9774071ab1f5b8e9338e63e5080c219762fa53'],
  ['add_cast', 0x080a1858, 64, 'd076f387c603d9c77115e39fcad3dd6f9415cdb19563de796bbffa1e66bfa23d'],
  ['cast_body', 0x080a3004, 2574, '5dd3a0012d0cc6301e85648fc3ee8eea3debefc6d507c98637810f5c3b0a5dd6'],
  ['perform_cast', 0x080a3a74, 23, 'd39abcdef4038fe615988b6390ee95eee86212c3101b97e2ffd9ce906976c943'],
  ['cast_art', 0x0809fc54, 1665, '98e243d39bac5144e7c93b6e69d82c0772948d992ef1e1c9381d390d71cf4906'],
  ['spawn_get_art_downtime', 0x080a2dec, 268, 'f129d6989aa85c984aa4bb8e19a1d2b9e2f4020916fef2577e4d8ec907336c61'],
  ['spawn_get_art_recastingtime', 0x080a2ef8, 268, 'fef903421893a69d97cb54fd6e6c28c13bb1d0fb9685941e9c02b1dea3513912'],
  ['make_bullet', 0x08100a94, 273, 'fa1f2061e1c1337104e208e570c44a32b7255cfbe9f40042bb20c1d75daef403'],
  ['perform_bullet', 0x08100d00, 410, 'b5f397560db005dd430b334b351f95de5321eca987c6f797b5e1b8a532c6104f'],
  ['spawn_bullet_msg', 0x08100e9c, 282, '9f38f9d484a83d0777409e6dc0241983262ece8f2b17b94f2f75e62722502112'],
  ['spawn_art_hit', 0x080a543c, 490, '2ec29d40ae1f9aa176b12aaf46c486cf16f5c778f42cbdec41dddf399b86054c'],
  ['spawn_cast_instance_art', 0x080a0e10, 626, '3af0d0a57823e282caddc73e11cf3e2568fc61c08ca0afa764c55365b6f8b58d'],
  ['spawn_cast_msg', 0x080a5308, 306, 'f532293dd74bacc49209c7d46e51f8a6985c2ba921b7923dfa18829c0b6efa4f'],
  ['clean_cast_list', 0x080a5e34, 70, 'f3d9e09cc9a383335f0768c642dad62e00eccc644ec8dd6557c572aed07bffba'],
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e99-skill-dat-contract';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e99-skill-dat-contract');
const writeMode = process.argv.includes('--write');

const serverRoot = process.env.GAYAX_E99_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E99_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const clientPath = process.env.GAYAX_E99_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E99_CLIENT_BIN)
  : path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');

const assertionList = [];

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

function hexBytes(buffer) {
  return Buffer.from(buffer).toString('hex');
}

function sortedUnique(values) {
  return [...new Set(values)].sort((left, right) => left - right);
}

function countBy(values, keyOrder = null) {
  const counts = new Map();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  if (keyOrder) {
    return Object.fromEntries(
      keyOrder
        .filter((key) => counts.has(key))
        .map((key) => [String(key), counts.get(key)]),
    );
  }
  return Object.fromEntries(
    [...counts.entries()]
      .sort(([left], [right]) => String(left).localeCompare(String(right)))
      .map(([key, count]) => [String(key), count]),
  );
}

function assert(category, id, condition, detail) {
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

function assertContains(category, id, haystack, needle) {
  assert(category, id, haystack.includes(needle), `contains ${JSON.stringify(needle)}`);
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
  assert('inputs', `input_exists_${spec.id}`, fs.existsSync(filePath), spec.logicalPath);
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

function readCString(buffer, start, maxBytes = buffer.length - start) {
  const end = Math.min(buffer.length, start + maxBytes);
  const terminator = buffer.indexOf(0, start);
  const sliceEnd = terminator >= 0 && terminator < end ? terminator : end;
  return buffer.subarray(start, sliceEnd).toString('latin1');
}

const REPO_INPUT_SPECS = Object.freeze([
  {
    id: 'skill_dat',
    role: 'localized-client-skill-table',
    relativePath: 'gayax-web/imports/gayax-client/lang/936/dats/skill.dat',
    bytes: 177_900,
    sha256: '0d92aed79d0f50e1350f82805035892db849cbac714d895463c906b311d74fe7',
  },
  {
    id: 'skill_frm',
    role: 'canonical-mysql-skill-schema',
    relativePath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Skill.frm',
    bytes: 10_274,
    sha256: '34eeccb25fd3025aa43585ec9526d1e57b44a0125b313c790dc49c605c261da8',
  },
  {
    id: 'skill_myd',
    role: 'canonical-mysql-skill-rows',
    relativePath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Skill.MYD',
    bytes: 135_655,
    sha256: '9f914c90ac2d42ab9492143c8155dd9f27581fd79f352301597b6837a2c94e0b',
  },
  {
    id: 'string_skill',
    role: 'localized-client-string-table',
    relativePath: 'gayax-web/imports/gayax-server/lang/936/string_skill.txt',
    bytes: 11_805,
    sha256: '440f765eb498d3bd4483e1d3b2b297ebcde57b13d4ea4626681fa415b61ca6d2',
  },
  {
    id: 'content_json',
    role: 'imported-content-catalog',
    relativePath: 'gayax-web/imports/gayax-content.json',
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  {
    id: 'art_frm',
    role: 'canonical-mysql-art-schema',
    relativePath: 'gayax-web/imports/gayax-combat-art/source/Art.frm',
    bytes: 16_831,
    sha256: '98887c74727ef9526a6cda4c12d61d8d99ffc1d13cc5c334646eccc983b663b9',
  },
  {
    id: 'art_myd',
    role: 'canonical-mysql-art-physical-rows',
    relativePath: 'gayax-web/imports/gayax-combat-art/source/Art.MYD',
    bytes: 2_426_736,
    sha256: 'a024ac84d5bb547806aba9368d9deedbcddc72ced355be71ae9dadf4052c6389',
  },
  {
    id: 'client_art_dat',
    role: 'localized-client-art-slots',
    relativePath: 'gayax-web/imports/gayax-client/lang/936/dats/art.dat',
    bytes: 11_416_272,
    sha256: '76209c55725cf465e5ffd7dd699c678c656d4c236a2eb7cd6b71e0bb068e015a',
  },
  {
    id: 'gameplay_engine',
    role: 'current-web-skill-classification-reference',
    relativePath: 'gayax-web/src/gameplay-engine.js',
    bytes: 95_557,
    sha256: '34d45caa241d6094ced3d89ac7f4851a13ba108ecadf59813f03582ee9ca1c23',
  },
]);

const SERVER_INPUT_SPEC = Object.freeze({
  id: 'zoned',
  role: 'canonical-server-elf32',
  relativePath: 'game/newworld/zoned/zoned',
  logicalPath: 'server/home/game/newworld/zoned/zoned',
  bytes: 3_380_823,
  sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
});

const CLIENT_INPUT_SPEC = Object.freeze({
  id: 'client_bin',
  role: 'canonical-client-pe32',
  logicalPath: 'client/Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  bytes: 4_337_664,
  sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
});

const repoBuffers = {};
const inputIdentities = {};
for (const spec of REPO_INPUT_SPECS) {
  const result = readIdentity(path.join(repoRoot, spec.relativePath), {
    ...spec,
    logicalPath: spec.relativePath,
  });
  repoBuffers[spec.id] = result.bytes;
  inputIdentities[spec.id] = result.identity;
}
const serverResult = readIdentity(
  path.join(serverRoot, SERVER_INPUT_SPEC.relativePath),
  SERVER_INPUT_SPEC,
);
const clientResult = readIdentity(clientPath, CLIENT_INPUT_SPEC);
repoBuffers.zoned = serverResult.bytes;
repoBuffers.client_bin = clientResult.bytes;
inputIdentities.zoned = serverResult.identity;
inputIdentities.client_bin = clientResult.identity;

const gbk = new TextDecoder('gbk');
const eucKr = new TextDecoder('euc-kr');

function parseSkillDat(buffer) {
  assertEqual('skill-dat', 'skill_header_count', buffer.readUInt32LE(0), SKILL_DAT.recordCount);
  assertEqual('skill-dat', 'skill_header_reserved', buffer.readUInt32LE(4), 0);
  const recordArrayEnd = SKILL_DAT.headerBytes + SKILL_DAT.recordCount * SKILL_DAT.recordBytes;
  assertEqual('skill-dat', 'skill_record_array_end', recordArrayEnd, 154_188);
  assertEqual('skill-dat', 'skill_trailing_bytes', buffer.length - recordArrayEnd, 23_712);
  assert(
    'skill-dat',
    'skill_trailing_all_zero',
    buffer.subarray(recordArrayEnd).every((byte) => byte === 0),
    'all bytes after 65 fixed records are zero',
  );

  let lastNonzero = buffer.length - 1;
  while (lastNonzero >= 0 && buffer[lastNonzero] === 0) lastNonzero -= 1;
  assertEqual('skill-dat', 'skill_last_nonzero_offset', lastNonzero, 154_185);
  assertEqual('skill-dat', 'skill_consecutive_zero_start', lastNonzero + 1, 154_186);
  assertEqual('skill-dat', 'skill_zero_tail_before_array_end', recordArrayEnd - (lastNonzero + 1), 2);

  let nonzeroPaddingBytes = 0;
  let fieldsWithoutTerminator = 0;
  function readGbField(start, bytes) {
    const field = buffer.subarray(start, start + bytes);
    const terminator = field.indexOf(0);
    if (terminator < 0) {
      fieldsWithoutTerminator += 1;
    } else {
      for (let index = terminator + 1; index < field.length; index += 1) {
        if (field[index] !== 0) nonzeroPaddingBytes += 1;
      }
    }
    return gbk.decode(field.subarray(0, terminator < 0 ? field.length : terminator));
  }

  const records = [];
  for (let index = 0; index < SKILL_DAT.recordCount; index += 1) {
    const offset = SKILL_DAT.headerBytes + index * SKILL_DAT.recordBytes;
    const skillId = buffer.readUInt32LE(offset);
    const name = readGbField(offset + 4, SKILL_DAT.nameBytes);
    const minLevels = [];
    const maxLevels = [];
    for (let classIndex = 0; classIndex < CLASS_NAMES.length; classIndex += 1) {
      minLevels.push(buffer.readInt32LE(offset + SKILL_DAT.minLevelsOffset + classIndex * 4));
      maxLevels.push(buffer.readInt32LE(offset + SKILL_DAT.maxLevelsOffset + classIndex * 4));
    }
    const descriptions = {};
    for (let classIndex = 0; classIndex < CLASS_NAMES.length; classIndex += 1) {
      descriptions[CLASS_NAMES[classIndex]] = readGbField(
        offset + SKILL_DAT.descriptionsOffset + classIndex * SKILL_DAT.descriptionBytes,
        SKILL_DAT.descriptionBytes,
      );
    }
    records.push({
      sourceOffset: offset,
      skillId,
      name,
      iconId: buffer.readUInt32LE(offset + SKILL_DAT.iconIdOffset),
      nameId: buffer.readUInt32LE(offset + SKILL_DAT.nameIdOffset),
      minLearnLevels: Object.fromEntries(
        CLASS_NAMES.map((className, classIndex) => [className, minLevels[classIndex]]),
      ),
      maxSkillLevels: Object.fromEntries(
        CLASS_NAMES.map((className, classIndex) => [className, maxLevels[classIndex]]),
      ),
      descriptions,
    });
  }

  assertEqual('skill-dat', 'skill_padding_fields_without_nul', fieldsWithoutTerminator, 0);
  assertEqual('skill-dat', 'skill_padding_nonzero_bytes', nonzeroPaddingBytes, 0);
  assertEqual('skill-dat', 'skill_records_parsed', records.length, 65);
  const ids = records.map((record) => record.skillId);
  assertDeepEqual(
    'skill-dat',
    'skill_ids_exact',
    ids,
    [...Array.from({ length: 63 }, (_, index) => index + 1), 79, 80],
  );
  assert(
    'skill-dat',
    'skill_names_nonempty',
    records.every((record) => record.name.length > 0),
    '65 nonempty GBK names',
  );
  assert(
    'skill-dat',
    'skill_ids_nonzero',
    records.every((record) => record.iconId > 0 && record.nameId > 0),
    'all iconId/nameId > 0',
  );
  assert(
    'skill-dat',
    'skill_levels_nonnegative',
    records.every(
      (record) => Object.values(record.minLearnLevels).every((value) => value >= 0)
        && Object.values(record.maxSkillLevels).every((value) => value >= 0),
    ),
    'all min/max levels >= 0',
  );

  const fieldLayout = [
    { key: 'SkillID', offset: 0, bytes: 4, type: 'uint32-le' },
    { key: 'name', offset: 4, bytes: 256, type: 'gbk-cstring-padded-zero' },
    { key: 'minLearnLevels', offset: 260, bytes: 32, type: 'int32-le[8]' },
    { key: 'maxSkillLevels', offset: 292, bytes: 32, type: 'int32-le[8]' },
    { key: 'descriptions', offset: 324, bytes: 2040, type: 'gbk-cstring-padded-zero[8][255]' },
    { key: 'iconId', offset: 2364, bytes: 4, type: 'uint32-le' },
    { key: 'nameId', offset: 2368, bytes: 4, type: 'uint32-le' },
  ];
  assertEqual(
    'skill-dat',
    'skill_layout_total_bytes',
    fieldLayout.reduce((total, field) => total + field.bytes, 0),
    SKILL_DAT.recordBytes,
  );

  return {
    header: {
      recordCount: buffer.readUInt32LE(0),
      reserved: buffer.readUInt32LE(4),
      bytes: 8,
    },
    recordLayout: {
      recordBytes: SKILL_DAT.recordBytes,
      arrayStartOffset: 8,
      arrayEndOffset: recordArrayEnd,
      payloadBytes: SKILL_DAT.recordCount * SKILL_DAT.recordBytes,
      classOrder: CLASS_NAMES,
      fields: fieldLayout,
    },
    trailingRegion: {
      startOffset: recordArrayEnd,
      bytes: buffer.length - recordArrayEnd,
      allZero: true,
      lastNonzeroOffset: lastNonzero,
      consecutiveZeroStartOffset: lastNonzero + 1,
      note: 'The final nameId contributes the two consecutive zero bytes at 154186..154187; the post-array zero region starts at 154188.',
    },
    paddingAudit: {
      fieldsChecked: SKILL_DAT.recordCount * 9,
      fieldsWithoutTerminator,
      nonzeroPaddingBytes,
    },
    records,
  };
}

function decodeLegacyCharField(record, column) {
  const field = record.subarray(column.dataOffset, column.dataOffset + column.recordWidth);
  const terminator = field.indexOf(0);
  const content = terminator >= 0 ? field.subarray(0, terminator) : field;
  return eucKr.decode(content).trimEnd();
}

function mysqlSkillColumnNames() {
  const expected = [
    'SkillID',
    'name',
    'knight_description',
    'class',
  ];
  for (const className of CLASS_NAMES) {
    expected.push(`${className}_min_learnlevel`, `${className}_max_skilllevel`);
  }
  expected.push('iconid');
  for (const className of CLASS_NAMES.slice(1)) {
    expected.push(`${className}_description`);
  }
  return expected;
}

function parseSkillMysql(skillDat) {
  const definition = parseLegacyFrm(repoBuffers.skill_frm);
  assertEqual('skill-mysql', 'skill_frm_column_count', definition.columns.length, 28);
  assertEqual('skill-mysql', 'skill_frm_record_bytes', definition.recordLength, 2087);
  assertDeepEqual(
    'skill-mysql',
    'skill_frm_column_names',
    definition.columns.map((column) => column.name),
    mysqlSkillColumnNames(),
  );
  assert(
    'skill-mysql',
    'skill_frm_columns_cover_record',
    definition.columns[0].dataOffset === 1
      && definition.columns.every(
        (column, index) => (
          index === 0
          || definition.columns[index - 1].dataOffset
            + definition.columns[index - 1].recordWidth === column.dataOffset
        ),
      )
      && definition.columns.at(-1).dataOffset + definition.columns.at(-1).recordWidth
        === definition.recordLength,
    'state byte + contiguous fixed columns cover 2087 B',
  );

  const table = readLegacyTableBuffers(
    repoBuffers.skill_frm,
    repoBuffers.skill_myd,
    { activeStates: [0xff] },
  );
  assertEqual('skill-mysql', 'skill_myd_physical_rows', table.physicalRowCount, 65);
  assertEqual('skill-mysql', 'skill_myd_active_rows', table.rows.length, 65);
  assert(
    'skill-mysql',
    'skill_myd_all_rows_state_ff',
    Array.from(
      { length: table.physicalRowCount },
      (_, index) => repoBuffers.skill_myd[index * definition.recordLength],
    ).every((state) => state === 0xff),
    'all 65 physical Skill rows have state 0xff',
  );

  let descriptionCells = 0;
  let nonzeroNonSpacePadding = 0;
  const rows = [];
  for (let rowIndex = 0; rowIndex < table.physicalRowCount; rowIndex += 1) {
    const raw = repoBuffers.skill_myd.subarray(
      rowIndex * definition.recordLength,
      (rowIndex + 1) * definition.recordLength,
    );
    const row = table.rows[rowIndex];
    for (const column of definition.columns.filter((entry) => entry.type === 'char')) {
      descriptionCells += 1;
      const field = raw.subarray(column.dataOffset, column.dataOffset + column.recordWidth);
      let index = field.length - 1;
      while (index >= 0 && field[index] === 0x20) index -= 1;
      for (let padding = index + 1; padding < field.length; padding += 1) {
        if (field[padding] !== 0x20) nonzeroNonSpacePadding += 1;
      }
    }
    rows.push({
      sourceOrder: rowIndex,
      skillId: row.SkillID,
      nameId: row.name,
      classMask: row.class,
      iconId: row.iconid,
      classes: Object.fromEntries(
        CLASS_NAMES.map((className) => [
          className,
          {
            minLearnLevel: row[`${className}_min_learnlevel`],
            maxSkillLevel: row[`${className}_max_skilllevel`],
            sourceDescription: row[`${className}_description`],
          },
        ]),
      ),
    });
  }
  assertEqual('skill-mysql', 'skill_mysql_description_cells', descriptionCells, 520);
  assertEqual('skill-mysql', 'skill_mysql_description_padding_nonspace', nonzeroNonSpacePadding, 0);
  assertEqual('skill-mysql', 'skill_mysql_unique_skill_ids', new Set(rows.map((row) => row.skillId)).size, 65);
  assert(
    'skill-mysql',
    'skill_mysql_class_all',
    rows.every((row) => row.classMask === 256),
    'all 65 rows have class set mask 256 (all)',
  );
  rows.sort((left, right) => left.skillId - right.skillId);

  const datById = new Map(skillDat.records.map((record) => [record.skillId, record]));
  let identityIds = 0;
  let identityNameIds = 0;
  let identityIcons = 0;
  let identityMinLevels = 0;
  let identityMaxLevels = 0;
  let identityDescriptions = 0;
  for (const row of rows) {
    const record = datById.get(row.skillId);
    assert(`skill-mysql`, `skill_mysql_id_present_${row.skillId}`, Boolean(record), `skill ${row.skillId}`);
    identityIds += row.skillId === record.skillId ? 1 : 0;
    identityNameIds += row.nameId === record.nameId ? 1 : 0;
    identityIcons += row.iconId === record.iconId ? 1 : 0;
    for (const className of CLASS_NAMES) {
      identityMinLevels += (
        row.classes[className].minLearnLevel === record.minLearnLevels[className] ? 1 : 0
      );
      identityMaxLevels += (
        row.classes[className].maxSkillLevel === record.maxSkillLevels[className] ? 1 : 0
      );
    }
  }
  assertEqual('skill-mysql', 'skill_mysql_identity_ids', identityIds, 65);
  assertEqual('skill-mysql', 'skill_mysql_identity_name_ids', identityNameIds, 65);
  assertEqual('skill-mysql', 'skill_mysql_identity_icons', identityIcons, 65);
  assertEqual('skill-mysql', 'skill_mysql_identity_min_levels', identityMinLevels, 520);
  assertEqual('skill-mysql', 'skill_mysql_identity_max_levels', identityMaxLevels, 520);

  return {
    frm: {
      columnCount: definition.columns.length,
      recordBytes: definition.recordLength,
      ioSize: definition.ioSize,
      columns: definition.columns.map((column) => ({
        name: column.name,
        type: column.type,
        typeCode: column.typeCode,
        dataOffset: column.dataOffset,
        recordWidth: column.recordWidth,
        declaredLength: column.declaredLength,
        storedLength: column.storedLength,
        intervalNumber: column.intervalNumber,
        intervalLabels: column.intervalLabels,
      })),
    },
    physicalRowCount: table.physicalRowCount,
    activeRowCount: table.rows.length,
    classMask: 256,
    classLabels: ['all'],
    identityMatchCounts: {
      skillIds: identityIds,
      nameIds: identityNameIds,
      iconIds: identityIcons,
      minLearnLevels: identityMinLevels,
      maxSkillLevels: identityMaxLevels,
    },
    rows,
  };
}

function parseStringSkill() {
  const buffer = repoBuffers.string_skill;
  const latin = buffer.toString('latin1');
  const crrlfCount = (latin.match(/\r\r\n/g) ?? []).length;
  const text = gbk.decode(buffer);
  const records = [];
  for (const line of text.split(/\r*\n/)) {
    if (!line) continue;
    const match = /^(\d+)\t(.*)$/.exec(line);
    assert('skill-cross', `string_skill_line_format_${records.length}`, Boolean(match), line.slice(0, 32));
    records.push({ id: Number(match[1]), value: match[2] });
  }
  assertEqual('skill-cross', 'string_skill_record_count', records.length, 594);
  assertEqual(
    'skill-cross',
    'string_skill_unique_ids',
    new Set(records.map((record) => record.id)).size,
    594,
  );
  const ids = records.map((record) => record.id).sort((left, right) => left - right);
  const expectedIds = [
    ...Array.from({ length: 576 }, (_, index) => 2000 + index),
    ...Array.from({ length: 18 }, (_, index) => 2702 + index),
  ];
  assertDeepEqual('skill-cross', 'string_skill_id_ranges', ids, expectedIds);
  assertEqual('skill-cross', 'string_skill_crrlf_lines', crrlfCount, 566);
  return {
    crrlfLines: crrlfCount,
    recordCount: records.length,
    idRanges: [{ start: 2000, end: 2575, count: 576 }, { start: 2702, end: 2719, count: 18 }],
    map: new Map(records.map((record) => [record.id, record.value])),
  };
}

function parseContent() {
  const content = JSON.parse(repoBuffers.content_json.toString('utf8'));
  assert('skill-cross', 'content_skill_definitions_array', Array.isArray(content.skillDefinitions), 'skillDefinitions[]');
  assertEqual('skill-cross', 'content_skill_definition_count', content.skillDefinitions.length, 65);
  const byId = new Map();
  for (const skill of content.skillDefinitions) {
    const id = Number(skill.id);
    assert('skill-cross', `content_skill_unique_${id}`, !byId.has(id), `skill ${id}`);
    byId.set(id, skill);
  }
  assertEqual('skill-cross', 'content_unique_skill_count', byId.size, 65);
  return {
    schemaVersion: content.schemaVersion ?? null,
    byId,
  };
}

function crossValidateSkills(skillDat, skillMysql, stringSkill, content) {
  const datById = new Map(skillDat.records.map((record) => [record.skillId, record]));
  let nameMatchesDat = 0;
  let metadataMatchesDat = 0;
  let minLevelMatchesDat = 0;
  let maxLevelMatchesDat = 0;
  let sourceDescriptionsMatchMysql = 0;
  let nameComparisons = 0;
  let descriptionComparisons = 0;
  let exactComparisons = 0;
  let trimEndComparisons = 0;
  const differences = [];
  const mismatches = [];

  for (const mysqlRow of skillMysql.rows) {
    const dat = datById.get(mysqlRow.skillId);
    const contentSkill = content.byId.get(mysqlRow.skillId);
    assert('skill-cross', `content_skill_present_${mysqlRow.skillId}`, Boolean(contentSkill), `skill ${mysqlRow.skillId}`);
    if (dat.name === contentSkill.name) nameMatchesDat += 1;
    if (
      dat.nameId === contentSkill.nameId
      && dat.iconId === contentSkill.iconId
      && mysqlRow.classMask === contentSkill.classMask
    ) {
      metadataMatchesDat += 1;
    }
    const nameRef = stringSkill.map.get(dat.nameId);
    nameComparisons += 1;
    if (dat.name === nameRef) exactComparisons += 1;
    else {
      mismatches.push({
        kind: 'name',
        skillId: dat.skillId,
        index: dat.nameId,
        skillDat: dat.name,
        stringSkill: nameRef ?? null,
      });
    }

    for (let classIndex = 0; classIndex < CLASS_NAMES.length; classIndex += 1) {
      const className = CLASS_NAMES[classIndex];
      const contentClass = contentSkill.classes[className];
      const mysqlClass = mysqlRow.classes[className];
      const datClass = dat.descriptions[className];
      if (mysqlClass.minLearnLevel === dat.minLearnLevels[className]) minLevelMatchesDat += 1;
      if (mysqlClass.maxSkillLevel === dat.maxSkillLevels[className]) maxLevelMatchesDat += 1;
      if (
        mysqlClass.minLearnLevel === contentClass.minLearnLevel
        && mysqlClass.maxSkillLevel === contentClass.maxSkillLevel
      ) {
        metadataMatchesDat += 0;
      }
      if (mysqlClass.sourceDescription === contentClass.sourceDescription) {
        sourceDescriptionsMatchMysql += 1;
      }
      const stringIndex = dat.nameId + 1 + classIndex;
      const stringRef = stringSkill.map.get(stringIndex);
      descriptionComparisons += 1;
      if (datClass === stringRef) {
        exactComparisons += 1;
      } else if (datClass.trimEnd() === (stringRef ?? '').trimEnd()) {
        trimEndComparisons += 1;
        differences.push({
          skillId: dat.skillId,
          className,
          stringIndex,
          skillDat: datClass,
          stringSkill: stringRef ?? null,
        });
      } else {
        mismatches.push({
          kind: 'description',
          skillId: dat.skillId,
          className,
          index: stringIndex,
          skillDat: datClass,
          stringSkill: stringRef ?? null,
        });
      }

      if (
        mysqlClass.minLearnLevel !== contentClass.minLearnLevel
        || mysqlClass.maxSkillLevel !== contentClass.maxSkillLevel
      ) {
        mismatches.push({
          kind: 'levels',
          skillId: dat.skillId,
          className,
        });
      }
    }
  }

  assertEqual('skill-cross', 'skill_names_matching_content', nameMatchesDat, 65);
  assertEqual('skill-cross', 'skill_identity_matching_content', metadataMatchesDat, 65);
  assertEqual('skill-cross', 'skill_min_levels_matching_mysql', minLevelMatchesDat, 520);
  assertEqual('skill-cross', 'skill_max_levels_matching_mysql', maxLevelMatchesDat, 520);
  assertEqual(
    'skill-cross',
    'skill_source_descriptions_matching_mysql',
    sourceDescriptionsMatchMysql,
    520,
  );
  assertEqual('skill-cross', 'skill_string_comparison_total', nameComparisons + descriptionComparisons, 585);
  assertEqual('skill-cross', 'skill_string_exact_matches', exactComparisons, 565);
  assertEqual('skill-cross', 'skill_string_trim_end_matches', trimEndComparisons, 20);
  assertEqual('skill-cross', 'skill_string_unexplained_mismatches', mismatches.length, 0);
  assertDeepEqual('skill-cross', 'skill_string_difference_counts', countBy(differences.map((entry) => entry.skillId)), {
    60: 6,
    61: 7,
    62: 7,
  });

  return {
    mysqlVsContent: {
      skillIdsMatched: 65,
      namesMatchedToContent: nameMatchesDat,
      identityMetadataMatchedToContent: metadataMatchesDat,
      minLearnLevelsMatchedToSkillDat: minLevelMatchesDat,
      maxSkillLevelsMatchedToSkillDat: maxLevelMatchesDat,
      sourceDescriptionsExactMatches: sourceDescriptionsMatchMysql,
      sourceDescriptionsCompared: 520,
      sourceDescriptionLanguage: 'Korean (EUC-KR)',
    },
    skillDatVsStringSkill: {
      totalComparisons: 585,
      nameComparisons,
      descriptionComparisons,
      exactMatches: exactComparisons,
      trimEndEquivalent: trimEndComparisons,
      unexplainedMismatches: mismatches.length,
      differenceValue: { skillDat: '0\\t\\t', stringSkill: '0\\t\\t\\t' },
      differenceCountsBySkill: { 60: 6, 61: 7, 62: 7 },
      differences,
    },
    localizationBoundary: {
      skillDat: 'Chinese (GBK)',
      stringSkill: 'Chinese (GBK)',
      mysqlAndContentDescriptions: 'Korean (EUC-KR)',
      directCrossLanguageDescriptionEqualityRequired: false,
      note: 'Do not compare Chinese skill.dat descriptions directly with Korean Skill.MYD/sourceDescription text.',
    },
  };
}

function parseArt(skillDat, skillMysql) {
  const definition = parseLegacyFrm(repoBuffers.art_frm);
  assertEqual('art-table', 'art_frm_column_count', definition.columns.length, 162);
  assertEqual('art-table', 'art_frm_record_bytes', definition.recordLength, 624);
  assertEqual('art-table', 'art_frm_last_column', definition.columns.at(-1).name, 'effected_deg');
  assert(
    'art-table',
    'art_frm_columns_cover_record',
    definition.columns[0].dataOffset === 1
      && definition.columns.every(
        (column, index) => (
          index === 0
          || definition.columns[index - 1].dataOffset
            + definition.columns[index - 1].recordWidth === column.dataOffset
        ),
      )
      && definition.columns.at(-1).dataOffset + definition.columns.at(-1).recordWidth
        === definition.recordLength,
    'state byte + 162 contiguous fixed columns cover 624 B',
  );

  const table = readLegacyTableBuffers(
    repoBuffers.art_frm,
    repoBuffers.art_myd,
    { activeStates: [0xff, 0xfd] },
  );
  assertEqual('art-table', 'art_myd_physical_rows', table.physicalRowCount, 3889);
  assertEqual('art-table', 'art_myd_rows_loaded', table.rows.length, 3889);
  const rows = table.rows.map((row, rowIndex) => ({
    ...row,
    sourceRow: rowIndex,
    rawState: repoBuffers.art_myd[rowIndex * definition.recordLength],
  }));
  const stateHistogram = countBy(rows.map((row) => row.rawState), [0xff, 0xfd]);
  assertDeepEqual('art-table', 'art_state_histogram', stateHistogram, { 255: 1734, 253: 2155 });
  const styleHistogram = countBy(rows.map((row) => row.style), [0, 1, 2, 3, 4, 5]);
  assertDeepEqual('art-table', 'art_style_histogram', styleHistogram, {
    0: 99,
    1: 3055,
    2: 595,
    4: 10,
    5: 130,
  });
  const activeRows = rows.filter((row) => row.rawState === 0xff);
  const deletedRows = rows.filter((row) => row.rawState === 0xfd);
  const activeStyleHistogram = countBy(activeRows.map((row) => row.style), [0, 1, 2, 3, 4, 5]);
  assertDeepEqual('art-table', 'art_active_style_histogram', activeStyleHistogram, {
    0: 12,
    1: 1393,
    2: 203,
    5: 126,
  });

  const placeholderRows = rows.filter((row) => row.ArtID === 0);
  assertEqual('art-table', 'art_placeholder_count', placeholderRows.length, 1);
  assertEqual('art-table', 'art_placeholder_state', placeholderRows[0].rawState, 0xfd);
  const nonzeroRows = rows.filter((row) => row.ArtID !== 0);
  assertEqual('art-table', 'art_nonzero_row_count', nonzeroRows.length, 3888);
  assertEqual(
    'art-table',
    'art_nonzero_id_unique_count',
    new Set(nonzeroRows.map((row) => row.ArtID)).size,
    3888,
  );

  const clientArt = parseArtDat(repoBuffers.client_art_dat);
  assertEqual('art-table', 'art_dat_declared_records', clientArt.layout.declaredRecordCount, 3889);
  assertEqual('art-table', 'art_dat_total_slots', clientArt.layout.totalSlotCount, 3899);
  assertEqual('art-table', 'art_dat_trailing_empty_slots', clientArt.layout.trailingEmptySlotCount, 10);
  assertEqual('art-table', 'art_dat_nonplaceholder_records', clientArt.summary.nonPlaceholderRecords, 3888);
  assertEqual('art-table', 'art_dat_placeholder_records', clientArt.summary.placeholderRecords, 1);
  assert(
    'art-table',
    'art_dat_nonplaceholder_ids_strictly_increasing',
    clientArt.summary.nonPlaceholderArtIdsStrictlyIncreasing,
    'strictly increasing nonzero ArtID sequence',
  );
  const artTableIdSet = new Set(rows.map((row) => row.ArtID));
  const clientArtIdSet = new Set(clientArt.records.map((record) => record.artId));
  assertDeepEqual(
    'art-table',
    'art_ids_exact_crossmob',
    sortedUnique([...artTableIdSet]),
    sortedUnique([...clientArtIdSet]),
  );

  const knownSkillIds = new Set(skillMysql.rows.map((row) => row.skillId));
  const linkedRows = nonzeroRows.filter((row) => knownSkillIds.has(row.SkillID));
  const zeroSkillRows = nonzeroRows.filter((row) => row.SkillID === 0);
  const unknownSkillRows = nonzeroRows.filter(
    (row) => row.SkillID !== 0 && !knownSkillIds.has(row.SkillID),
  );
  assertEqual('art-coverage', 'art_rows_linked_to_known_skills', linkedRows.length, 3233);
  assertEqual('art-coverage', 'art_nonzero_rows_skill_zero', zeroSkillRows.length, 655);
  assertEqual('art-coverage', 'art_nonzero_rows_unknown_skill', unknownSkillRows.length, 0);
  assertEqual(
    'art-coverage',
    'art_skill_zero_class_zero_name_zero',
    zeroSkillRows.filter((row) => row.class === 0 && row.name === 0).length,
    111,
  );
  assertEqual(
    'art-coverage',
    'art_skill_zero_class_all',
    zeroSkillRows.filter((row) => row.class === 256).length,
    544,
  );

  const physicallyLinked = sortedUnique(linkedRows.map((row) => row.SkillID));
  const physicalMissing = [...knownSkillIds].filter((skillId) => !physicallyLinked.includes(skillId));
  const activeLinked = sortedUnique(
    activeRows
      .filter((row) => row.ArtID !== 0 && knownSkillIds.has(row.SkillID))
      .map((row) => row.SkillID),
  );
  const activeMissing = [...knownSkillIds].filter((skillId) => !activeLinked.includes(skillId));
  const deletedOnly = physicalMissing.length
    ? activeMissing.filter((skillId) => physicallyLinked.includes(skillId))
    : [];
  assertDeepEqual('art-coverage', 'art_physically_linked_skills', physicallyLinked, [
    13, 16, 17, 18, 19, 20, 22, 23, 24, 26, 27, 32, 33, 34, 35, 36, 39, 41,
    47, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 79, 80,
  ]);
  assertDeepEqual('art-coverage', 'art_physically_missing_skills', physicalMissing, [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 21, 25, 28, 29, 30, 31,
    37, 38, 40, 42, 43, 44, 45, 46, 48, 49, 50, 51, 52,
  ]);
  assertDeepEqual('art-coverage', 'art_active_state_linked_skills', activeLinked, [
    13, 18, 19, 20, 22, 23, 24, 26, 27, 32, 34, 35, 36, 39, 41, 53, 54, 55,
    56, 57, 58, 59, 60, 61, 62, 63, 79, 80,
  ]);
  assertEqual('art-coverage', 'art_active_state_linked_skill_count', activeLinked.length, 28);
  assertEqual('art-coverage', 'art_active_state_missing_skill_count', activeMissing.length, 37);
  assertDeepEqual('art-coverage', 'art_deleted_only_skills', deletedOnly, [16, 17, 33, 47]);

  const skillDatById = new Map(skillDat.records.map((record) => [record.skillId, record]));
  const skillSummaries = [];
  for (const skillId of knownSkillIds) {
    const matching = rows
      .filter((row) => row.ArtID !== 0 && row.SkillID === skillId)
      .sort((left, right) => left.ArtID - right.ArtID);
    const activeMatching = matching.filter((row) => row.rawState === 0xff);
    const effectIds = sortedUnique(
      matching.flatMap((row) => [1, 2, 3, 4].map((slot) => row[`effect${slot}`]).filter(Boolean)),
    );
    skillSummaries.push({
      skillId,
      skillName: skillDatById.get(skillId).name,
      physicalRows: matching.length,
      activeCandidateRows: activeMatching.length,
      deletedCandidateRows: matching.length - activeMatching.length,
      artIdRange: matching.length
        ? { min: matching[0].ArtID, max: matching.at(-1).ArtID }
        : null,
      stylesPhysical: countBy(matching.map((row) => row.style), [0, 1, 2, 3, 4, 5]),
      stylesActiveCandidate: countBy(activeMatching.map((row) => row.style), [0, 1, 2, 3, 4, 5]),
      hostilePhysical: countBy(matching.map((row) => row.hostile), [1, 2]),
      effectIdsPhysical: effectIds,
    });
  }

  const passiveRows = rows
    .filter((row) => row.style === 5)
    .sort((left, right) => left.ArtID - right.ArtID);
  assertEqual('art-coverage', 'art_style5_physical_rows', passiveRows.length, 130);
  assertEqual(
    'art-coverage',
    'art_style5_active_candidate_rows',
    passiveRows.filter((row) => row.rawState === 0xff).length,
    126,
  );
  assertDeepEqual(
    'art-coverage',
    'art_style5_deleted_candidate_art_ids',
    passiveRows.filter((row) => row.rawState !== 0xff).map((row) => row.ArtID),
    [5081, 5082, 5083, 5084],
  );
  assertDeepEqual(
    'art-coverage',
    'art_style5_skill_ids',
    sortedUnique(passiveRows.map((row) => row.SkillID)),
    [20, 22, 23, 24, 36, 53, 55, 62, 63, 80],
  );
  assert(
    'art-coverage',
    'art_style5_all_hostile_false',
    passiveRows.every((row) => row.hostile === 2),
    'all 130 style=5 rows have raw hostile=2 (FALSE)',
  );
  assert(
    'art-coverage',
    'art_style5_all_class_all',
    passiveRows.every((row) => row.class === 256),
    'all 130 style=5 rows have class mask 256',
  );

  const recognizedEffects = new Set(PASSIVE_EFFECT_HANDLERS.map((handler) => handler.effect));
  const passiveSkillSummaries = [];
  const unrecognizedPassiveEffects = [];
  const zeroEffectPassiveRows = [];
  for (const skillId of sortedUnique(passiveRows.map((row) => row.SkillID))) {
    const matching = passiveRows.filter((row) => row.SkillID === skillId);
    const effectTotals = new Map();
    for (const row of matching) {
      for (let slot = 1; slot <= 4; slot += 1) {
        const effect = row[`effect${slot}`];
        if (!effect) continue;
        effectTotals.set(effect, (effectTotals.get(effect) ?? 0) + 1);
        if (!recognizedEffects.has(effect)) {
          unrecognizedPassiveEffects.push({
            skillId,
            artId: row.ArtID,
            rawState: row.rawState,
            effect,
          });
        }
      }
      if ([1, 2, 3, 4].every((slot) => row[`effect${slot}`] === 0)) {
        zeroEffectPassiveRows.push({
          skillId,
          artId: row.ArtID,
          rawState: row.rawState,
          effect1Min: row.effect1_min,
          effect1Max: row.effect1_max,
        });
      }
    }
    passiveSkillSummaries.push({
      skillId,
      rows: matching.length,
      activeCandidateRows: matching.filter((row) => row.rawState === 0xff).length,
      deletedCandidateRows: matching.filter((row) => row.rawState !== 0xff).length,
      artIds: matching.map((row) => row.ArtID),
      effectIdCounts: Object.fromEntries(
        [...effectTotals.entries()]
          .sort(([left], [right]) => left - right)
          .map(([effect, count]) => [String(effect), count]),
      ),
    });
  }
  assertDeepEqual(
    'art-coverage',
    'art_style5_skill_row_counts',
    Object.fromEntries(passiveSkillSummaries.map((entry) => [entry.skillId, entry.rows])),
    { 20: 5, 22: 5, 23: 5, 24: 5, 36: 10, 53: 10, 55: 10, 62: 20, 63: 40, 80: 20 },
  );
  assertDeepEqual(
    'art-coverage',
    'art_style5_unrecognized_effect_summary',
    countBy(unrecognizedPassiveEffects.map((entry) => `${entry.skillId}:${entry.effect}:v${entry.effect}`)),
    { '55:36:v36': 10, '80:149:v149': 1 },
  );
  assertEqual('art-coverage', 'art_style5_unrecognized_effect_rows', unrecognizedPassiveEffects.length, 11);
  assertEqual('art-coverage', 'art_style5_zero_effect_rows', zeroEffectPassiveRows.length, 10);
  assert(
    'art-coverage',
    'art_style5_zero_effect_rows_all_skill62',
    zeroEffectPassiveRows.every((entry) => entry.skillId === 62),
    '10 zero-effect passive rows belong to skill 62',
  );
  assertDeepEqual(
    'art-coverage',
    'art_style5_zero_effect_rows_nonzero_amounts',
    zeroEffectPassiveRows.filter((entry) => entry.effect1Min !== 0).map((entry) => [entry.artId, entry.effect1Min]),
    [[6261, -25], [6262, -20], [6263, -25]],
  );

  const style0Rows = rows.filter((row) => row.style === 0);
  assertEqual('art-coverage', 'art_style0_rows', style0Rows.length, 99);
  assertDeepEqual(
    'art-coverage',
    'art_style0_breakdown',
    {
      placeholder: style0Rows.filter((row) => row.ArtID === 0).length,
      nonzeroSkillZero: style0Rows.filter((row) => row.ArtID !== 0 && row.SkillID === 0).length,
      skill19: style0Rows.filter((row) => row.SkillID === 19).length,
      skill41: style0Rows.filter((row) => row.SkillID === 41).length,
      activeCandidateSkillZero: style0Rows.filter(
        (row) => row.rawState === 0xff && row.SkillID === 0,
      ).length,
    },
    {
      placeholder: 1,
      nonzeroSkillZero: 86,
      skill19: 10,
      skill41: 2,
      activeCandidateSkillZero: 0,
    },
  );
  assert(
    'art-coverage',
    'art_style0_never_has_skill_zero_active',
    style0Rows.filter((row) => row.rawState === 0xff).every((row) => row.SkillID === 19 || row.SkillID === 41),
    'active-candidate style=0 rows only belong to skills 19 and 41',
  );

  const style4Rows = rows.filter((row) => row.style === 4).sort((left, right) => left.ArtID - right.ArtID);
  assertEqual('art-coverage', 'art_style4_rows', style4Rows.length, 10);
  assert(
    'art-coverage',
    'art_style4_all_skill80_deleted',
    style4Rows.every((row) => row.SkillID === 80 && row.rawState === 0xfd),
    '10 raw style=4 rows are Skill80 deleted-candidate rows',
  );

  const passiveRowsDetailed = passiveRows.map((row) => ({
    artId: row.ArtID,
    skillId: row.SkillID,
    rawState: row.rawState,
    hostile: row.hostile,
    classMask: row.class,
    nameId: row.name,
    mintime: row.mintime,
    maxtime: row.maxtime,
    recastingtime: row.recastingtime,
    effects: [1, 2, 3, 4].map((slot) => ({
      slot,
      effectId: row[`effect${slot}`],
      min: row[`effect${slot}_min`],
      max: row[`effect${slot}_max`],
      radius: row[`effect${slot}_radius`],
      time: row[`effect${slot}_time`],
    })),
  }));

  return {
    definition,
    rows,
    nonzeroRows,
    activeRows,
    deletedRows,
    stateHistogram,
    styleHistogram,
    activeStyleHistogram,
    placeholderRows,
    clientArt,
    linkedRows,
    zeroSkillRows,
    physicallyLinked,
    physicalMissing,
    activeLinked,
    activeMissing,
    deletedOnly,
    skillSummaries,
    passiveRows,
    passiveSkillSummaries,
    passiveRowsDetailed,
    unrecognizedPassiveEffects,
    zeroEffectPassiveRows,
    style0Rows,
    style4Rows,
  };
}

function hasCmpDwordImmediate(buffer, start, size, displacement, immediate) {
  const region = buffer.subarray(start, start + size);
  for (let index = 0; index + 10 <= region.length; index += 1) {
    if (region[index] !== 0x83) continue;
    const modrm = region[index + 1];
    if (modrm < 0xb8 || modrm > 0xbf) continue;
    if (region.readUInt32LE(index + 2) !== displacement) continue;
    if (region[index + 6] === immediate) return true;
  }
  return false;
}

function parseServerBinary() {
  const buffer = repoBuffers.zoned;
  assert(
    'server',
    'zoned_elf_identity',
    buffer.subarray(0, 4).toString('hex') === '7f454c46'
      && buffer.readUInt8(4) === 1
      && buffer.readUInt8(5) === 1
      && buffer.readUInt16LE(18) === 3,
    'ELF32 LE EM_386',
  );

  const programHeaderOffset = buffer.readUInt32LE(28);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);

  const segments = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    if (buffer.readUInt32LE(offset) !== 1) continue;
    segments.push({
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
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
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    section.name = readCString(
      buffer,
      sectionNameTable.fileOffset + section.nameOffset,
    );
  }

  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) => address >= candidate.virtualAddress
        && address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + (address - segment.virtualAddress) : -1;
  }

  function readVirtual(address, size, id) {
    const offset = virtualToFileOffset(address);
    assert(
      'server',
      id,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }

  const symbolSection = sections.find((section) => section.name === '.symtab');
  assert('server', 'zoned_symtab_present', Boolean(symbolSection), '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  for (
    let offset = symbolSection.fileOffset;
    offset < symbolSection.fileOffset + symbolSection.size;
    offset += symbolSection.entrySize
  ) {
    const name = readCString(buffer, stringSection.fileOffset + buffer.readUInt32LE(offset));
    const address = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    const info = buffer.readUInt8(offset + 12);
    if ((info & 0x0f) === 2 && name && address > 0 && size > 0) {
      symbols.push({ name, address, size });
    }
  }
  const symbolByAddress = new Map();
  const symbolByName = new Map();
  for (const symbol of symbols) {
    if (!symbolByAddress.has(symbol.address)) symbolByAddress.set(symbol.address, symbol);
    if (!symbolByName.has(symbol.name)) symbolByName.set(symbol.name, symbol);
  }

  function functionSpec(name) {
    const symbol = symbolByName.get(name);
    assert('server', `zoned_symbol_${name}`, Boolean(symbol), name);
    return symbol;
  }

  function directCalls(address, size) {
    const bytes = readVirtual(address, size, `server_direct_calls_${hex(address)}`);
    const calls = [];
    for (let index = 0; index + 5 <= bytes.length; index += 1) {
      if (bytes[index] !== 0xe8) continue;
      const targetAddress = (address + index + 5 + bytes.readInt32LE(index + 1)) >>> 0;
      const target = symbolByAddress.get(targetAddress);
      calls.push({
        at: hex(address + index),
        targetAddress: hex(targetAddress),
        targetSymbol: target?.name ?? null,
      });
    }
    return calls;
  }

  const functionEntries = [];
  for (const [name, address, size, expectedHash] of SERVER_FUNCTION_SPECS) {
    const symbol = functionSpec(name);
    const body = readVirtual(address, size, `server_function_body_${name}`);
    const digest = sha256(body);
    assertEqual('server', `server_fn_address_${name}`, symbol.address, address);
    assertEqual('server', `server_fn_size_${name}`, symbol.size, size);
    assertEqual('server', `server_fn_sha256_${name}`, digest, expectedHash);
    functionEntries.push({
      symbol: name,
      address: hex(address),
      size,
      sha256: digest,
      directCalls: [
        'DoUpStartCast',
        'make_cast',
        'cast_body',
        'perform_cast',
        'cast_art',
        'spawn_scribe_new_art',
        'spawn_scribe_upgrade_art',
        'passive_cast_art',
        'make_bullet',
        'perform_bullet',
      ].includes(name)
        ? directCalls(address, size).filter((call) => call.targetSymbol !== 'mcount@@GLIBC_2.0')
        : undefined,
    });
  }
  const functions = Object.fromEntries(functionEntries.map((entry) => [entry.symbol, entry]));

  const handlerEntries = [];
  for (const handler of PASSIVE_EFFECT_HANDLERS) {
    const symbol = functionSpec(handler.symbol);
    assertEqual('server', `passive_handler_address_${handler.symbol}`, symbol.address, handler.entry);
    const body = readVirtual(handler.entry, handler.size, `passive_handler_body_${handler.symbol}`);
    const digest = sha256(body);
    assertEqual('server', `passive_handler_size_${handler.symbol}`, symbol.size, handler.size);
    assertEqual('server', `passive_handler_sha256_${handler.symbol}`, digest, handler.sha256);
    handlerEntries.push({
      effect: handler.effect,
      effectHex: hex(handler.effect, 2),
      symbol: handler.symbol,
      entry: hex(handler.entry),
      size: handler.size,
      sha256: digest,
      actorOffset: hex(handler.actorOffset),
      semantic: handler.semantic,
    });
  }

  const passiveJumpTableAddress = 0x081600f0;
  const passiveJumpTable = Array.from(
    { length: 27 },
    (_, index) => readVirtual(
      passiveJumpTableAddress + index * 4,
      4,
      `passive_jump_entry_${index}`,
    ).readUInt32LE(0),
  );
  const passiveDefaultCounts = countBy(
    passiveJumpTable.map((targetAddress) => hex(targetAddress)),
  );
  const passiveDefaultAddress = Number(
    Object.entries(passiveDefaultCounts)
      .sort((left, right) => right[1] - left[1])[0][0],
  );
  assertEqual('server', 'passive_jump_table_default_address', passiveDefaultAddress, 0x081119c8);
  assertEqual(
    'server',
    'passive_jump_table_default_count',
    passiveDefaultCounts[hex(passiveDefaultAddress)],
    6,
  );
  assert(
    'server',
    'do_passive_effect_references_jump_table',
    readVirtual(0x081116a4, 806, 'do_passive_effect_body_for_table')
      .indexOf(Buffer.from([0xf0, 0x00, 0x16, 0x08])) >= 0,
    'immediate 0x081600f0 present',
  );

  const blockStarts = sortedUnique([...passiveJumpTable, passiveDefaultAddress]);
  const resolvedHandlers = [];
  for (let index = 0; index < passiveJumpTable.length; index += 1) {
    const effect = 0x81 + index;
    const blockStart = passiveJumpTable[index];
    if (blockStart === passiveDefaultAddress) {
      assert(
        'server',
        `passive_gap_effect_${hex(effect, 2)}`,
        !PASSIVE_EFFECT_HANDLERS.some((handler) => handler.effect === effect),
        `${hex(effect, 2)} has no passive handler`,
      );
      continue;
    }
    const next = blockStarts.find((candidate) => candidate > blockStart);
    assert('server', `passive_block_extent_${hex(effect, 2)}`, Boolean(next), hex(blockStart));
    const blockBytes = readVirtual(
      blockStart,
      next - blockStart,
      `passive_dispatch_block_${hex(effect, 2)}`,
    );
    const calls = [];
    for (let offset = 0; offset + 5 <= blockBytes.length; offset += 1) {
      if (blockBytes[offset] !== 0xe8) continue;
      calls.push((blockStart + offset + 5 + blockBytes.readInt32LE(offset + 1)) >>> 0);
    }
    const expected = PASSIVE_EFFECT_HANDLERS.find((handler) => handler.effect === effect);
    assert('server', `passive_dispatch_expected_${hex(effect, 2)}`, Boolean(expected), hex(effect));
    const expectedCallCount = calls.filter((target) => target === expected.entry).length;
    assertEqual(
      'server',
      `passive_dispatch_expected_call_count_${hex(effect, 2)}`,
      expectedCallCount,
      1,
    );
    resolvedHandlers.push({
      effect,
      effectHex: hex(effect, 2),
      dispatchBlock: hex(blockStart),
      handlerSymbol: expected.symbol,
      handlerEntry: hex(expected.entry),
      rawE8CallTargets: calls.map((target) => hex(target)),
    });
  }
  assertEqual('server', 'passive_resolved_handler_count', resolvedHandlers.length, 21);
  assertEqual('server', 'passive_gap_effect_count', 27 - resolvedHandlers.length, 6);

  const isPassiveTrueAddress = 0x0809dd48;
  const isPassiveFalseAddress = 0x0809dd50;
  const isPassiveJumpTableAddress = 0x0814e6b0;
  const isPassiveJumpTable = Array.from(
    { length: 27 },
    (_, index) => readVirtual(
      isPassiveJumpTableAddress + index * 4,
      4,
      `is_passive_jump_entry_${index}`,
    ).readUInt32LE(0),
  );
  const isPassiveRecognized = [];
  for (let index = 0; index < isPassiveJumpTable.length; index += 1) {
    if (isPassiveJumpTable[index] === isPassiveTrueAddress) {
      isPassiveRecognized.push(0x81 + index);
    } else {
      assertEqual(
        'server',
        `is_passive_false_target_${index}`,
        isPassiveJumpTable[index],
        isPassiveFalseAddress,
      );
    }
  }
  assertDeepEqual(
    'server',
    'is_passive_recognized_effects',
    isPassiveRecognized,
    PASSIVE_EFFECT_HANDLERS.map((handler) => handler.effect).sort((left, right) => left - right),
  );
  assertEqual('server', 'is_passive_recognized_count', isPassiveRecognized.length, 21);
  assertEqual(
    'server',
    'is_passive_rejected_count',
    isPassiveJumpTable.length - isPassiveRecognized.length,
    6,
  );

  const passiveCastSymbol = functionSpec('passive_cast_art');
  const textSection = sections.find((section) => section.name === '.text');
  const passiveCastXrefs = [];
  for (let index = 0; index + 5 <= textSection.size; index += 1) {
    const fileOffset = textSection.fileOffset + index;
    if (buffer[fileOffset] !== 0xe8) continue;
    const address = (textSection.address + index) >>> 0;
    const targetAddress = (address + 5 + buffer.readInt32LE(fileOffset + 1)) >>> 0;
    if (targetAddress !== passiveCastSymbol.address) continue;
    const caller = [...symbols]
      .filter((symbol) => address >= symbol.address && address < symbol.address + symbol.size)
      .sort((left, right) => left.size - right.size)[0];
    const prefixStart = Math.max(textSection.address, address - 64);
    const prefix = readVirtual(
      prefixStart,
      address - prefixStart,
      `passive_cast_prefix_${hex(address)}`,
    );
    passiveCastXrefs.push({
      at: hex(address),
      callerSymbol: caller?.name ?? null,
      callerEntry: caller ? hex(caller.address) : null,
      precedingStyleFiveCompare: hasCmpDwordImmediate(prefix, 0, prefix.length, 0x16c, 5),
    });
  }
  passiveCastXrefs.sort((left, right) => Number(left.at) - Number(right.at));
  assertDeepEqual(
    'server',
    'passive_cast_art_direct_xrefs',
    passiveCastXrefs.map((entry) => entry.at),
    ['0x08088d84', '0x080892ac', '0x080981f0', '0x0809d5fc', '0x0809d85c', '0x080d1743'],
  );
  assertDeepEqual(
    'server',
    'passive_cast_art_caller_symbols',
    passiveCastXrefs.map((entry) => entry.callerSymbol),
    [
      'enterzone_player_items',
      'enterzone_player_passive_effect',
      'process_artbook_scribe',
      'spawn_scribe_new_art',
      'spawn_scribe_upgrade_art',
      'spawn_wear_single_item',
    ],
  );
  assert(
    'server',
    'passive_cast_art_callers_gate_style_five',
    passiveCastXrefs.every((entry) => entry.precedingStyleFiveCompare),
    'all six direct callers compare Art+0x16c with 5 immediately before the call',
  );
  assert(
    'server',
    'passive_cast_art_local_style_gate_absent',
    !hasCmpDwordImmediate(
      readVirtual(passiveCastSymbol.address, passiveCastSymbol.size, 'passive_cast_art_body_for_style_check'),
      0,
      passiveCastSymbol.size,
      0x16c,
      5,
    ),
    'passive_cast_art body contains no local Art+0x16c == 5 comparison',
  );
  assert(
    'server',
    'active_do_up_start_cast_rejects_style_five',
    hasCmpDwordImmediate(
      readVirtual(0x080a4854, 2740, 'do_up_start_cast_body_for_style_check'),
      0,
      2740,
      0x16c,
      5,
    ),
    'DoUpStartCast compares Art+0x16c with 5',
  );

  const functionCalls = (name) => (
    functions[name].directCalls?.map((entry) => entry.targetSymbol).filter(Boolean) ?? []
  );
  const containTarget = (name, target) => assert(
    'server',
    `server_call_${name}_${target}`,
    functionCalls(name).includes(target),
    `${name} directly calls ${target}`,
  );
  for (const target of [
    'find_art_table',
    'is_usable_art',
    'is_scribed_art',
    'get_spawn_skill',
    'spawn_has_required_equip',
    'check_correct_art_target',
    'get_cast_cost',
    'spawn_attack_range',
    'spawn_struck_range',
    'check_direction_my_dir_art',
    'check_direction_tar_dir_art',
    'check_component_art',
    'check_meleerange_component_art',
    'make_cast',
    'add_cast',
    'spawn_cast_msg',
  ]) {
    containTarget('DoUpStartCast', target);
  }
  assertDeepEqual(
    'server',
    'perform_cast_call_sequence',
    functionCalls('perform_cast'),
    ['cast_body', 'clean_cast_list'],
  );
  for (const target of [
    'make_bullet',
    'add_bullet',
    'spawn_bullet_msg',
    'group_cast_art',
    'area_cast_art_except_me',
    'groupselect_cast_art',
    'area_cast_art',
    'spawn_get_art_downtime',
    'spawn_get_art_recastingtime',
    'make_recast',
    'add_recast',
    'spawn_badart_hit',
  ]) {
    containTarget('cast_body', target);
  }
  containTarget('spawn_scribe_new_art', 'passive_cast_art');
  containTarget('spawn_scribe_upgrade_art', 'passive_cast_art');
  containTarget('spawn_scribe_upgrade_art', 'spawn_depassive');
  containTarget('passive_cast_art', 'spawn_passive_status');
  containTarget('passive_cast_art', 'is_passive_effect');
  containTarget('passive_cast_art', 'do_passive_effect');
  containTarget('make_bullet', 'get_spawn_distance');

  const constantSpecs = [
    [0x0814ec04, 0.01, 'cost_scale'],
    [0x0814ebb8, 100, 'casting_adjust_base'],
    [0x0814ec14, 100, 'downtime_melee_scale'],
    [0x0814ec18, 100, 'recast_melee_scale'],
    [0x0815a15c, 200, 'bullet_travel_scale'],
    [0x0815a160, 50, 'bullet_fail_distance'],
    [0x0815a164, 160000, 'bullet_neighbor_scan_bound'],
  ];
  const floats = constantSpecs.map(([address, expectedApprox, key]) => {
    const bytes = readVirtual(address, 4, `server_float_${key}`);
    const value = bytes.readFloatLE(0);
    const matches = key === 'cost_scale'
      ? bytes.toString('hex') === '0ad7233c'
      : value === expectedApprox;
    assert('server', `server_float_${key}`, matches, `${hex(address)} = ${value}`);
    return {
      key,
      address: hex(address),
      rawHex: bytes.toString('hex'),
      value,
    };
  });
  const floatByKey = Object.fromEntries(floats.map((entry) => [entry.key, entry]));

  function containsU32Immediate(start, size, immediate, id) {
    const needle = Buffer.alloc(4);
    needle.writeUInt32LE(immediate);
    const body = readVirtual(start, size, id);
    const offset = body.indexOf(needle);
    return offset < 0 ? null : hex(start + offset);
  }
  const constantReferences = {
    costScaleInGetCastCost: containsU32Immediate(0x080a1a18, 128, 0x0814ec04, 'ref_cost_scale'),
    castingBaseInGetCastingAdj: containsU32Immediate(0x080a164c, 124, 0x0814ebb8, 'ref_casting_base'),
    downtimeScale: containsU32Immediate(0x080a2dec, 268, 0x0814ec14, 'ref_downtime_scale'),
    recastScale: containsU32Immediate(0x080a2ef8, 268, 0x0814ec18, 'ref_recast_scale'),
    bulletTravelScale: containsU32Immediate(0x08100a94, 273, 0x0815a15c, 'ref_bullet_travel'),
    bulletFailDistance: containsU32Immediate(0x08100d00, 410, 0x0815a160, 'ref_bullet_fail'),
    neighborScanBound: containsU32Immediate(0x08100e9c, 282, 0x0815a164, 'ref_neighbor_scan'),
    bullet160000InPerform: containsU32Immediate(0x08100d00, 410, 0x0815a164, 'ref_bad_160000'),
  };
  assert('server', 'constant_ref_cost_scale', Boolean(constantReferences.costScaleInGetCastCost), 'get_cast_cost loads 0.01f');
  assert('server', 'constant_ref_casting_base', Boolean(constantReferences.castingBaseInGetCastingAdj), 'get_casting_adj loads 100f');
  assert('server', 'constant_ref_downtime_scale', Boolean(constantReferences.downtimeScale), 'downtime loads 100f');
  assert('server', 'constant_ref_recast_scale', Boolean(constantReferences.recastScale), 'recast loads 100f');
  assert('server', 'constant_ref_bullet_travel', Boolean(constantReferences.bulletTravelScale), 'make_bullet loads 200f');
  assert('server', 'constant_ref_bullet_fail_distance', Boolean(constantReferences.bulletFailDistance), 'perform_bullet loads 50f');
  assert('server', 'constant_ref_neighbor_scan', Boolean(constantReferences.neighborScanBound), 'spawn_bullet_msg loads 160000f');
  assertEqual('server', 'constant_ref_bullet_160000_absent_from_perform', constantReferences.bullet160000InPerform, null);

  const performBulletBytes = readVirtual(0x08100d00, 410, 'perform_bullet_tick_bytes');
  assert(
    'server',
    'perform_bullet_initial_tick_five',
    performBulletBytes.indexOf(Buffer.from([0xc7, 0x40, 0x30, 0x05, 0x00, 0x00, 0x00])) >= 0,
    'sets bullet+0x30 to 5 when zero',
  );
  assert(
    'server',
    'perform_bullet_increment_five',
    performBulletBytes.indexOf(Buffer.from([0x83, 0xc2, 0x05])) >= 0,
    'adds 5 to bullet+0x30',
  );

  const sqlStringAddress = 0x08143cc0;
  const sqlFileOffset = virtualToFileOffset(sqlStringAddress);
  const sqlTerminator = buffer.indexOf(0, sqlFileOffset);
  const sqlBytes = buffer.subarray(sqlFileOffset, sqlTerminator);
  assertEqual('server', 'art_loader_sql_file_offset', sqlFileOffset, 1_031_360);
  assertEqual('server', 'art_loader_sql_bytes', sqlBytes.length, 1273);
  assertEqual(
    'server',
    'art_loader_sql_sha256',
    sha256(sqlBytes),
    'c28ae11c1684bf8e369eacef548c1038702b5a6d3856f3201ff368dac012efdc',
  );
  const sqlText = sqlBytes.toString('latin1');
  for (const needle of [
    'select ArtID',
    'SkillID',
    'style+0',
    'scribe_type-1',
    'zonetype-1',
    'from Art',
    'order by ArtID limit %d',
  ]) {
    assertContains('server', `art_loader_sql_${needle.replaceAll(/[^a-z0-9]+/gi, '_')}`, sqlText, needle);
  }

  const script = fs.readFileSync(scriptPath);
  return {
    elf: {
      class: 'ELF32',
      data: 'little-endian',
      machine: 'EM_386',
      programHeaderCount,
      sectionHeaderCount,
      textSection: {
        address: hex(textSection.address),
        fileOffset: hex(textSection.fileOffset),
        bytes: textSection.size,
      },
      symtabBytes: symbolSection.size,
      symbolCount: symbols.length,
    },
    functions: Object.fromEntries(
      functionEntries.map((entry) => [
        entry.symbol,
        {
          address: entry.address,
          size: entry.size,
          sha256: entry.sha256,
          ...(entry.directCalls ? { directCalls: entry.directCalls } : {}),
        },
      ]),
    ),
    artLoaderSql: {
      address: hex(sqlStringAddress),
      fileOffset: sqlFileOffset,
      bytes: sqlBytes.length,
      sha256: sha256(sqlBytes),
      orderBy: 'ArtID',
      limitPlaceholder: '%d',
      serverEnumConversions: {
        style: 'style+0',
        scribeType: 'scribe_type-1',
        zoneType: 'zonetype-1',
      },
    },
    activeCastContract: {
      entry: 'DoUpStartCast',
      rejectsStyleRaw: 5,
      validationAnchors: [
        'ArtID is nonzero and <=60000 (decompiled boundary)',
        'style != 5',
        'not already casting',
        'zone type, recasting lock, class usability, scribed state and national usability',
        'minimum skill and required equipment',
        'selection-target validity, MP/SP sufficiency, range for selection 4/5 and direction',
        'component checks and cast-instance creation',
      ],
      cost: {
        formula: 'round(0.01 * (100 - clamp(modifier, -400, 75)) * baseCost)',
        modifierClamp: [-400, 75],
        spModifierOffset: 'actor+0xba0',
        mpModifierOffset: 'actor+0xb9c',
        scaleFloat: floatByKey.cost_scale,
      },
      castingAdjust: {
        formula: 'round(100 * castingtime / (100 + modifier))',
        modifierOffsets: ['actor+0xbac', 'actor+0xbb0'],
        modifierClamp: [-90, 100],
        baseFloat: floatByKey.casting_adjust_base,
      },
      flow: [
        'DoUpStartCast validation and cost calculation',
        'make_cast stores cast timing and resources',
        'add_cast schedules cast instance',
        'perform_cast -> cast_body -> clean_cast_list',
        'cast_body revalidates and deducts resources, dispatches cast_art/group/area or bullet/hit',
        'cast_body schedules downtime/recast through spawn_get_art_downtime and spawn_get_art_recastingtime',
      ],
      timing: {
        inheritedEvidence: ['E56', 'E59'],
        tickUnitMs: 100,
        heartbeatTickProgression: 5,
        styleBranches: {
          magicOrSongRaw: [1, 3],
          meleeOrMeleeRangeRaw: [2, 4],
          speedScaleDivisor: 100,
          actorSpeedOffset: 'actor+0x19c',
        },
      },
      bullet: {
        travelTicksFormula: 'round(200.0 * distance / bulletspeed)',
        travelScaleFloat: floatByKey.bullet_travel_scale,
        tickIncrement: 5,
        failureDistanceThreshold: 50,
        failureDistanceFloat: floatByKey.bullet_fail_distance,
        spawnBulletMsgNeighborBound: 160000,
        neighborBoundFloat: floatByKey.bullet_neighbor_scan_bound,
        correction: 'perform_bullet compares computed distance against 50.0; 160000.0 belongs to spawn_bullet_msg neighbor scanning.',
      },
      constantReferences,
    },
    passiveContract: {
      styleRaw: 5,
      recognizedEffectCount: 21,
      recognizedEffects: isPassiveRecognized,
      jumpTable: {
        address: hex(passiveJumpTableAddress),
        entries: 27,
        defaultAddress: hex(passiveDefaultAddress),
        defaultCount: 6,
        targets: passiveJumpTable.map((entry) => hex(entry)),
      },
      isPassiveJumpTable: {
        address: hex(isPassiveJumpTableAddress),
        trueAddress: hex(isPassiveTrueAddress),
        falseAddress: hex(isPassiveFalseAddress),
        targets: isPassiveJumpTable.map((entry) => hex(entry)),
      },
      dispatch: resolvedHandlers,
      handlers: handlerEntries,
      cast: {
        entry: 'passive_cast_art',
        gates: [
          'actor != null',
          'art != null',
          '(actor+0x170 & 0x200) == 0',
          'art.hostile != 1',
        ],
        localStyleFiveCheck: false,
        knownCallerStyleFiveGateCount: passiveCastXrefs.length,
        callers: passiveCastXrefs,
        slots: {
          maximum: 30,
          artIdBaseOffset: 'actor+0xe90',
          artIdStrideBytes: 0x20,
          effectIdBaseOffset: 'actor+0xe94',
          effectIdStrideBytes: 0x20,
          effectSlotStrideBytes: 2,
          amountBaseOffset: 'actor+0xe9c',
          amountStrideBytes: 0x20,
          amountSlotStrideBytes: 4,
          effectSlotsPerArt: 4,
          duplicateArtId: 'increments existing slot stack count',
        },
        handlerInput: {
          effectIdBaseOffset: 'Art+0x104',
          amountBaseOffset: 'Art+0x11c',
        },
      },
    },
  };
}

function parseClientBinary() {
  const buffer = repoBuffers.client_bin;
  assert('client', 'client_mz_header', buffer.readUInt16LE(0) === 0x5a4d, 'MZ');
  const peOffset = buffer.readUInt32LE(0x3c);
  assert(
    'client',
    'client_pe_header',
    buffer.subarray(peOffset, peOffset + 4).toString('latin1') === 'PE\0\0',
    'PE signature',
  );
  const coffOffset = peOffset + 4;
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const optionalOffset = coffOffset + 20;
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  assertEqual('client', 'client_pe32_magic', buffer.readUInt16LE(optionalOffset), 0x10b);
  assertEqual('client', 'client_image_base', imageBase, 0x00400000);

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
  assertDeepEqual(
    'client',
    'client_section_table',
    sections,
    [
      { name: '.text', virtualSize: 2_541_922, virtualAddress: 0x1000, rawSize: 2_543_616, rawOffset: 0x1000 },
      { name: '.rdata', virtualSize: 1_576_578, virtualAddress: 0x26e000, rawSize: 1_576_960, rawOffset: 0x26e000 },
      { name: '.data', virtualSize: 870_676, virtualAddress: 0x3ef000, rawSize: 155_648, rawOffset: 0x3ef000 },
      { name: '.data1', virtualSize: 2_336, virtualAddress: 0x4c4000, rawSize: 4_096, rawOffset: 0x415000 },
      { name: '.rsrc', virtualSize: 53_112, virtualAddress: 0x4c5000, rawSize: 53_248, rawOffset: 0x416000 },
    ],
  );

  function virtualToFileOffset(address) {
    const rva = address - imageBase;
    const section = sections.find(
      (candidate) => rva >= candidate.virtualAddress
        && rva < candidate.virtualAddress + Math.max(candidate.virtualSize, candidate.rawSize),
    );
    return section ? section.rawOffset + rva - section.virtualAddress : -1;
  }

  function readVirtual(address, size, id) {
    const offset = virtualToFileOffset(address);
    assert(
      'client',
      id,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }

  const pointerSkillDatName = readVirtual(0x008027a0, 4, 'client_skill_name_pointer').readUInt32LE(0);
  assertEqual('client', 'client_skill_name_pointer_value', pointerSkillDatName, 0x00802810);
  const skillDatName = readVirtual(0x00802810, 10, 'client_skill_name_string').toString('latin1');
  assertEqual('client', 'client_skill_dat_string', skillDatName, 'skill.dat\0');
  const langFormat = readCString(
    buffer,
    virtualToFileOffset(0x00802854),
    16,
  );
  assertEqual('client', 'client_lang_path_format', langFormat, 'lang\\%d\\%s');
  const grsSkillDatPath = readCString(
    buffer,
    virtualToFileOffset(0x00802870),
    32,
  );
  assertEqual('client', 'client_grs_skill_dat_path', grsSkillDatPath, '/dats/skill.dat');

  const spans = [
    ['loader_wrapper_span', 0x004f66b0, 200, 'e6f820649d0fdaff69ee89f64e005c6bcdada496cfb18e5c1289a3dcd2359304'],
    ['teardown_span', 0x004f6860, 80, '11cc9b29c62188866cd776da34217d5eceb878e2ac37474ce2f86c61d3052488'],
    ['base_plus_offset_full', 0x004f68c0, 13, '413848ab722fe233f916f52dceaf1564b905b7f142eaa7a41b3c257d7b371955'],
    ['initialize_span', 0x004fadc0, 80, '857ad7176751a17913668082270fa1690bb4853a01eeae2fc522a3e5ccf5fd58'],
    ['teardown_accessor_span', 0x004fae20, 32, 'a91b9608cb26a76a8a2535d216589c818ce7c587fed20c6f7f07b6de37b97dbe'],
    ['query_and_class_span', 0x004fae40, 144, '557b15c795fde7b1a9688633c990d9cfe1283153bf12c24cfcf82594c93e238e'],
    ['copy_api_span', 0x004faed0, 100, '79a3c6d649b7761a6b9f31a779d9b76561ff92d1861550c6326ab5b1deb09b59'],
    ['copy_loop', 0x004faea4, 14, '73626116650368b3982319a933350084f714a6f0ef463bfad06b722bbef65d9f'],
    ['class_pointer_formula', 0x004faeb2, 22, '6b29912a27c774cb881728bd04883a4821ad2cad8a8f95adcdc9bbf22376d35e'],
    ['copy_api_rep_movsd', 0x004faf28, 8, 'a3ef6bb19eccdbc9f6a49a0e6b12dfa28e64c00d2fd5023333e5d8261e1fa06b'],
  ];
  const anchors = spans.map(([id, address, size, expectedHash]) => {
    const bytes = readVirtual(address, size, `client_anchor_${id}`);
    const digest = sha256(bytes);
    assertEqual('client', `client_anchor_${id}_sha256`, digest, expectedHash);
    return {
      id,
      address: hex(address),
      bytes: size,
      sha256: digest,
      rawHex: hexBytes(bytes),
    };
  });
  const anchorById = Object.fromEntries(anchors.map((entry) => [entry.id, entry]));

  const textSection = sections.find((section) => section.name === '.text');
  const textStart = imageBase + textSection.virtualAddress;
  const textBytes = buffer.subarray(textSection.rawOffset, textSection.rawOffset + textSection.rawSize);
  function xrefsTo(targetAddress) {
    const hits = [];
    for (let index = 0; index + 5 <= textBytes.length; index += 1) {
      if (textBytes[index] !== 0xe8) continue;
      const address = (textStart + index) >>> 0;
      const target = (address + 5 + textBytes.readInt32LE(index + 1)) >>> 0;
      if (target === targetAddress) hits.push(hex(address));
    }
    return hits;
  }
  const xrefs = {
    loader_wrapper: xrefsTo(0x004f66b0),
    teardown_impl: xrefsTo(0x004f6860),
    add_to_base: xrefsTo(0x004f68c0),
    initialize: xrefsTo(0x004fadc0),
    teardown_accessor: xrefsTo(0x004fae20),
    query_with_class_description: xrefsTo(0x004fae40),
    copy_record: xrefsTo(0x004faed0),
  };
  assertDeepEqual('client', 'client_xrefs_loader', xrefs.loader_wrapper, ['0x004fade6']);
  assertDeepEqual('client', 'client_xrefs_teardown_impl', xrefs.teardown_impl, ['0x004fae2c']);
  assertDeepEqual('client', 'client_xrefs_add_to_base', xrefs.add_to_base, ['0x004faded', '0x004fadf6']);
  assertDeepEqual('client', 'client_xrefs_initialize', xrefs.initialize, ['0x0041722e']);
  assertDeepEqual('client', 'client_xrefs_teardown_accessor', xrefs.teardown_accessor, ['0x0041706f']);
  assertDeepEqual(
    'client',
    'client_xrefs_query_with_class_description',
    xrefs.query_with_class_description,
    ['0x0053b4ec', '0x00556e08', '0x00556fbd'],
  );
  assertDeepEqual(
    'client',
    'client_xrefs_copy_record',
    xrefs.copy_record,
    ['0x0052196c', '0x00521d2a', '0x00521f03', '0x00556d93', '0x00556f4a'],
  );

  const initializeBytes = readVirtual(0x004fadc0, 80, 'client_initialize_contract');
  assert(
    'client',
    'client_initialize_pushes_stride',
    initializeBytes.indexOf(Buffer.from([0x68, 0x44, 0x09, 0x00, 0x00])) >= 0,
    'push 0x944',
  );
  assert(
    'client',
    'client_initialize_calls_loader_at_anchor',
    hexBytes(initializeBytes.subarray(0x4fade6 - 0x4fadc0, 0x4fade6 - 0x4fadc0 + 5)) === 'e8c5b8ffff',
    'call 0x004f66b0 at 0x004fade6',
  );

  const loaderRequestedBytes = SKILL_DAT.recordCount * SKILL_DAT.recordBytes;
  const recordArrayEndInView = SKILL_DAT.headerBytes + loaderRequestedBytes;
  assertEqual('client', 'client_loader_requested_bytes', loaderRequestedBytes, 154_180);
  assertEqual('client', 'client_record_array_end_in_view', recordArrayEndInView, 154_188);
  assertEqual('client', 'client_loader_extent_shortfall', recordArrayEndInView - loaderRequestedBytes, 8);

  return {
    pe: {
      imageBase: hex(imageBase),
      optionalHeaderMagic: hex(buffer.readUInt16LE(optionalOffset), 4),
      sectionCount,
      sectionTable: sections,
    },
    strings: {
      skillDatNamePointerAddress: '0x008027a0',
      skillDatNameAddress: '0x00802810',
      skillDatName: 'skill.dat',
      diskPathFormatAddress: '0x00802854',
      diskPathFormat: langFormat,
      grsPathAddress: '0x00802870',
      grsPath: grsSkillDatPath,
    },
    anchors: Object.fromEntries(anchors.map((entry) => [entry.id, entry])),
    accessorContract: {
      basePlusOffset: {
        symbol: 'FUN_004f68c0',
        entry: '0x004f68c0',
        bodyBytes: 13,
        operation: 'return *(uint32_t*)0x0083a086 + offset',
      },
      loaderWrapper: {
        symbol: 'FUN_004f66b0',
        entry: '0x004f66b0',
        diskBranch: 'format lang\\<acp>\\skill.dat and CreateFile/MapViewOfFile',
        grsBranch: 'use /dats/skill.dat through FUN_0041b890 / FUN_005918b0',
        mapLengthRule: 'if header count is zero, count=1000; otherwise mapped bytes = count * stride, floored to 0x400',
      },
      initialize: {
        symbol: 'FUN_004fadc0',
        entry: '0x004fadc0',
        strideArgument: '0x944',
        globalRecordBase: '0x00839eec = mappedBase + 8',
        globalRecordCount: '0x00839ef0 = *(uint32_t*)mappedBase',
      },
      queryWithClassDescription: {
        symbol: 'FUN_004fae40',
        entry: '0x004fae40',
        binarySearchStride: '0x944',
        copyDwordCount: 0x251,
        copyBytes: 2372,
        classPointerFormula: '0x0083917d + classIndex * 0xff',
        classIndexDomain: '1..8 maps to record+324+(classIndex-1)*255; class 0 points at record+69 and is not a description slot',
        anchor: '0x004faeb2',
      },
      copyRecord: {
        symbol: 'FUN_004faed0',
        entry: '0x004faed0',
        binarySearchStride: '0x944',
        copyDwordCount: 0x251,
        copyBytes: 2372,
        returnSemantics: 'Boolean found/not-found while copying the full fixed record',
        anchor: '0x004faf28',
      },
      callerXrefs: {
        initializeFrom: '0x0041722e',
        teardownFrom: '0x0041706f',
        copyRecordCallers: xrefs.copy_record,
        queryWithClassDescriptionCallers: xrefs.query_with_class_description,
      },
    },
    loaderExtentResidual: {
      recordCount: SKILL_DAT.recordCount,
      recordBytes: SKILL_DAT.recordBytes,
      mappedBytesRequested: loaderRequestedBytes,
      recordArrayStartInView: 8,
      recordArrayEndExclusiveInView: recordArrayEndInView,
      shortfallBytes: recordArrayEndInView - loaderRequestedBytes,
      fileBytes: repoBuffers.skill_dat.length,
    },
    xrefs,
    anchorById,
  };
}

function parseWebClassification() {
  const source = repoBuffers.gameplay_engine.toString('utf8');
  const activeBlockMatch = /const SKILL_EFFECT_OVERRIDES = Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(source);
  const classBlockMatch = /const SKILL_RUNTIME_CLASSIFICATIONS = Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(source);
  assert('web-classification', 'web_active_block_present', Boolean(activeBlockMatch), 'SKILL_EFFECT_OVERRIDES');
  assert('web-classification', 'web_classification_block_present', Boolean(classBlockMatch), 'SKILL_RUNTIME_CLASSIFICATIONS');

  const activeIds = sortedUnique(
    [...activeBlockMatch[1].matchAll(/^\s*(\d+):/gm)].map((match) => Number(match[1])),
  );
  assertDeepEqual('web-classification', 'web_active_override_ids', activeIds, [
    18, 19, 20, 22, 23, 24, 26, 27, 32, 34, 35, 39, 41, 42, 43, 45, 46,
    54, 55, 56, 59, 60, 63,
  ]);
  assertEqual('web-classification', 'web_active_override_count', activeIds.length, 23);

  const classificationBlock = classBlockMatch[1];
  const starts = [...classificationBlock.matchAll(/^\s{2}(\d+): Object\.freeze\(\{/gm)];
  const explicitClassifications = new Map();
  for (let index = 0; index < starts.length; index += 1) {
    const chunk = classificationBlock.slice(
      starts[index].index,
      index + 1 < starts.length ? starts[index + 1].index : undefined,
    );
    const id = Number(starts[index][1]);
    const category = /category: '([^']+)'/.exec(chunk)?.[1];
    const effectStatus = /effectStatus: '([^']+)'/.exec(chunk)?.[1] ?? null;
    const evidenceLevel = /evidenceLevel: '([^']+)'/.exec(chunk)?.[1] ?? null;
    explicitClassifications.set(id, { id, category, effectStatus, evidenceLevel });
  }
  const categoryIds = {};
  for (const [id, entry] of explicitClassifications) {
    categoryIds[entry.category] ??= [];
    categoryIds[entry.category].push(id);
  }
  for (const key of Object.keys(categoryIds)) {
    categoryIds[key].sort((left, right) => left - right);
  }
  assertDeepEqual('web-classification', 'web_passive_ids', categoryIds.passive, [
    6, 7, 8, 9, 13, 16, 17, 33, 36, 44, 48, 49, 53,
  ]);
  assertDeepEqual('web-classification', 'web_skill_family_ids', categoryIds['skill-family'], [
    57, 58, 61,
  ]);
  assertDeepEqual('web-classification', 'web_unresolved_active_ids', categoryIds['unresolved-active'], [62]);
  assertDeepEqual('web-classification', 'web_system_only_ids', categoryIds['system-only'], [79, 80]);

  const allSkillIds = [...Array.from({ length: 63 }, (_, index) => index + 1), 79, 80];
  const activeSet = new Set(activeIds);
  const rows = allSkillIds.map((skillId) => {
    const explicit = explicitClassifications.get(skillId) ?? null;
    const webCategory = activeSet.has(skillId)
      ? 'active'
      : (explicit?.category ?? 'unresolved');
    return {
      skillId,
      webCategory,
      source: activeSet.has(skillId)
        ? 'SKILL_EFFECT_OVERRIDES'
        : (explicit ? 'SKILL_RUNTIME_CLASSIFICATIONS' : 'default-unresolved'),
      effectStatus: activeSet.has(skillId)
        ? 'MAPPED_TEMPORARY'
        : (explicit?.effectStatus ?? 'UNRESOLVED'),
      evidenceLevel: activeSet.has(skillId)
        ? 'web-replica-temporary'
        : (explicit?.evidenceLevel ?? 'B-inferred'),
    };
  });
  assertDeepEqual(
    'web-classification',
    'web_category_counts',
    countBy(rows.map((row) => row.webCategory), [
      'active',
      'passive',
      'skill-family',
      'unresolved-active',
      'system-only',
      'unresolved',
    ]),
    {
    active: 23,
    passive: 13,
    'skill-family': 3,
    'unresolved-active': 1,
    'system-only': 2,
    unresolved: 23,
    },
  );

  return {
    sourceFile: 'gayax-web/src/gameplay-engine.js',
    activeIds,
    categoryIds,
    explicitClassificationCount: explicitClassifications.size,
    rows,
  };
}

function buildSkillMatrix(skillDat, art, web) {
  const artRowsBySkill = new Map();
  for (const row of art.rows) {
    if (row.ArtID === 0 || row.SkillID === 0) continue;
    if (!artRowsBySkill.has(row.SkillID)) artRowsBySkill.set(row.SkillID, []);
    artRowsBySkill.get(row.SkillID).push(row);
  }
  const webBySkill = new Map(web.rows.map((row) => [row.skillId, row]));
  const matrix = [];
  for (const skill of skillDat.records) {
    const rows = (artRowsBySkill.get(skill.skillId) ?? [])
      .slice()
      .sort((left, right) => left.ArtID - right.ArtID);
    const activeRows = rows.filter((row) => row.rawState === 0xff);
    const style5Rows = rows.filter((row) => row.style === 5);
    const nonStyle5Rows = rows.filter((row) => row.style !== 5);
    const webEntry = webBySkill.get(skill.skillId);
    const physicalShape = rows.length === 0
      ? 'none'
      : activeRows.length === 0
        ? 'deleted-only'
        : style5Rows.length === rows.length
          ? 'passive-only'
          : style5Rows.length > 0
            ? 'mixed-passive-and-nonpassive'
            : 'nonpassive-only';
    const conflictFlags = [];
    if (webEntry.webCategory === 'active' && rows.length === 0) {
      conflictFlags.push('web-active-without-physical-art');
    }
    if (webEntry.webCategory === 'active' && style5Rows.length > 0) {
      conflictFlags.push('web-active-also-has-style5-art');
    }
    if (webEntry.webCategory === 'passive' && rows.length === 0) {
      conflictFlags.push('web-passive-without-physical-art');
    }
    if (webEntry.webCategory === 'passive' && rows.length > 0 && style5Rows.length === 0) {
      conflictFlags.push('web-passive-without-style5-art');
    }
    if (
      webEntry.webCategory === 'passive'
      && rows.some((row) => row.style === 2 && row.hostile === 1)
    ) {
      conflictFlags.push('web-passive-has-hostile-melee-art');
    }
    if (
      webEntry.webCategory === 'skill-family'
      && rows.length > 0
      && rows.every((row) => row.style === 1)
    ) {
      conflictFlags.push('web-skill-family-has-magic-art-rows');
    }
    if (
      webEntry.webCategory === 'unresolved-active'
      && style5Rows.length > 0
    ) {
      conflictFlags.push('web-unresolved-active-also-has-style5-art');
    }
    if (style5Rows.length > 0 && nonStyle5Rows.length > 0) {
      conflictFlags.push('physical-art-mixes-style5-and-nonstyle5');
    }
    matrix.push({
      skillId: skill.skillId,
      name: skill.name,
      nameId: skill.nameId,
      webCategory: webEntry.webCategory,
      webSource: webEntry.source,
      physicalRows: rows.length,
      activeCandidateRows: activeRows.length,
      deletedCandidateRows: rows.length - activeRows.length,
      hasStyle5Physical: style5Rows.length > 0,
      hasStyle5ActiveCandidate: style5Rows.some((row) => row.rawState === 0xff),
      hasNonStyle5Physical: nonStyle5Rows.length > 0,
      physicalShape,
      conflictFlags,
    });
  }

  const withRows = matrix.filter((entry) => entry.physicalRows > 0);
  const group = (predicate) => matrix.filter(predicate).map((entry) => entry.skillId);
  const groups = {
    activeMappingWithoutPhysicalArt: group(
      (entry) => entry.webCategory === 'active' && entry.physicalRows === 0,
    ),
    passiveMappingWithoutPhysicalArt: group(
      (entry) => entry.webCategory === 'passive' && entry.physicalRows === 0,
    ),
    passiveMappingWithPhysicalArtButNoStyle5: group(
      (entry) => (
        entry.webCategory === 'passive'
        && entry.physicalRows > 0
        && !entry.hasStyle5Physical
      ),
    ),
    passiveMappingWithStyle5: group(
      (entry) => entry.webCategory === 'passive' && entry.hasStyle5Physical,
    ),
    passiveMappingWithHostileMeleeArt: group(
      (entry) => entry.conflictFlags.includes('web-passive-has-hostile-melee-art'),
    ),
    activeMappingWithStyle5: group(
      (entry) => entry.webCategory === 'active' && entry.hasStyle5Physical,
    ),
    skillFamilyWithMagicArtRows: group(
      (entry) => entry.conflictFlags.includes('web-skill-family-has-magic-art-rows'),
    ),
    unresolvedActiveWithStyle5: group(
      (entry) => entry.conflictFlags.includes('web-unresolved-active-also-has-style5-art'),
    ),
    hybridStyle5AndNonStyle5Skills: group(
      (entry) => entry.conflictFlags.includes('physical-art-mixes-style5-and-nonstyle5'),
    ),
    deletedOnlySkills: group((entry) => entry.physicalShape === 'deleted-only'),
    systemOnlyWithMultipleStyles: group(
      (entry) => entry.webCategory === 'system-only' && entry.hasStyle5Physical,
    ),
    unresolvedWebWithPhysicalArt: group(
      (entry) => entry.webCategory === 'unresolved' && entry.physicalRows > 0,
    ),
  };
  assertDeepEqual(
    'web-classification',
    'web_conflict_active_without_art',
    groups.activeMappingWithoutPhysicalArt,
    [42, 43, 45, 46],
  );
  assertDeepEqual(
    'web-classification',
    'web_conflict_passive_without_art',
    groups.passiveMappingWithoutPhysicalArt,
    [6, 7, 8, 9, 44, 48, 49],
  );
  assertDeepEqual(
    'web-classification',
    'web_conflict_passive_without_style5',
    groups.passiveMappingWithPhysicalArtButNoStyle5,
    [13, 16, 17, 33],
  );
  assertDeepEqual(
    'web-classification',
    'web_conflict_passive_with_hostile_melee',
    groups.passiveMappingWithHostileMeleeArt,
    [13, 16, 17],
  );
  assertDeepEqual(
    'web-classification',
    'web_conflict_active_with_style5',
    groups.activeMappingWithStyle5,
    [20, 22, 23, 24, 55, 63],
  );
  assertDeepEqual(
    'web-classification',
    'web_conflict_skill_family_with_magic',
    groups.skillFamilyWithMagicArtRows,
    [57, 58, 61],
  );
  assertDeepEqual(
    'web-classification',
    'web_conflict_unresolved_active_with_style5',
    groups.unresolvedActiveWithStyle5,
    [62],
  );
  assertDeepEqual(
    'web-classification',
    'art_hybrid_style5_skills',
    groups.hybridStyle5AndNonStyle5Skills,
    [20, 22, 23, 24, 36, 53, 55, 62, 63, 80],
  );
  assertDeepEqual('web-classification', 'art_deleted_only_skills', groups.deletedOnlySkills, [
    16, 17, 33, 47,
  ]);
  assertDeepEqual('web-classification', 'web_system_only_multi_style', groups.systemOnlyWithMultipleStyles, [80]);
  assertDeepEqual('web-classification', 'web_unresolved_with_art', groups.unresolvedWebWithPhysicalArt, [47]);
  assertEqual('web-classification', 'art_skills_with_rows', withRows.length, 32);

  return { rows: matrix, groups };
}

function buildTargetSkillEvidence(art) {
  const result = [];
  for (const skillId of [...ART_TARGET_ROWS].sort((left, right) => left - right)) {
    const rows = art.rows
      .filter((row) => row.ArtID !== 0 && row.SkillID === skillId)
      .sort((left, right) => left.ArtID - right.ArtID);
    const effectIds = sortedUnique(
      rows.flatMap((row) => [1, 2, 3, 4].map((slot) => row[`effect${slot}`]).filter(Boolean)),
    );
    result.push({
      skillId,
      rows: rows.length,
      activeCandidateRows: rows.filter((row) => row.rawState === 0xff).length,
      deletedCandidateRows: rows.filter((row) => row.rawState === 0xfd).length,
      artIds: rows.length
        ? { min: rows[0].ArtID, max: rows.at(-1).ArtID, all: rows.length <= 40 ? rows.map((row) => row.ArtID) : undefined }
        : null,
      stylesPhysical: countBy(rows.map((row) => row.style), [0, 1, 2, 3, 4, 5]),
      hostilePhysical: countBy(rows.map((row) => row.hostile), [1, 2]),
      selectionPhysical: countBy(rows.map((row) => row.selection)),
      effectIdsPhysical: effectIds,
      rangesPhysical: countBy(rows.map((row) => row.range)),
      castingTimesPhysical: countBy(rows.map((row) => row.castingtime)),
      mpCostsPhysical: countBy(rows.map((row) => row.mpcost)),
      spCostsPhysical: countBy(rows.map((row) => row.spcost)),
      recastingTimesPhysical: countBy(rows.map((row) => row.recastingtime)),
      minTimesPhysical: countBy(rows.map((row) => row.mintime)),
      maxTimesPhysical: countBy(rows.map((row) => row.maxtime)),
      downtimesPhysical: countBy(rows.map((row) => row.downtime)),
    });
  }
  return result;
}

function assertDerivedContracts({
  skillDat,
  art,
  webClassification,
  skillMatrix,
  targetSkillEvidence,
  serverEvidence,
  clientEvidence,
}) {
  const rowsForSkill = (skillId) => art.rows
    .filter((row) => row.ArtID !== 0 && row.SkillID === skillId)
    .sort((left, right) => left.ArtID - right.ArtID);
  const range = (start, count) => Array.from({ length: count }, (_, index) => start + index);

  assertDeepEqual('art-enums', 'art_style_enum_labels', ART_STYLE_LABELS, {
    0: 'invalid-or-unset',
    1: 'magic',
    2: 'melee',
    3: 'song',
    4: 'meleerange',
    5: 'passive',
  });
  assertDeepEqual('art-enums', 'art_scribe_type_enum_labels', ART_SCRIBE_TYPE_LABELS, {
    0: 'invalid-or-unset',
    1: 'unknown',
    2: 'new',
    3: 'upgrade',
    4: 'end',
    5: 'scribe',
  });
  assert(
    'art-enums',
    'art_style_values_labeled',
    art.rows.every((row) => Object.hasOwn(ART_STYLE_LABELS, String(row.style))),
    'all 3889 physical rows use a documented raw style value',
  );
  assert(
    'art-enums',
    'art_scribe_type_values_labeled',
    art.rows.every((row) => Object.hasOwn(ART_SCRIBE_TYPE_LABELS, String(row.scribe_type))),
    'all 3889 physical rows use a documented raw scribe_type value',
  );
  const scribeTypeHistogram = countBy(art.rows.map((row) => row.scribe_type), [0, 1, 2, 3, 4, 5]);
  assertDeepEqual('art-enums', 'art_scribe_type_histogram', scribeTypeHistogram, {
    0: 28,
    1: 1486,
    2: 380,
    3: 1721,
    4: 224,
    5: 50,
  });

  assertEqual('target-anomalies', 'server_function_count', Object.keys(serverEvidence.functions).length, 29);
  assertEqual(
    'target-anomalies',
    'server_passive_caller_count',
    serverEvidence.passiveContract.cast.knownCallerStyleFiveGateCount,
    6,
  );
  assertEqual(
    'target-anomalies',
    'server_passive_slot_maximum',
    serverEvidence.passiveContract.cast.slots.maximum,
    30,
  );
  assertEqual(
    'target-anomalies',
    'client_anchor_count',
    Object.keys(clientEvidence.anchorById).length,
    10,
  );

  assertDeepEqual(
    'target-anomalies',
    'target_skill_row_counts',
    Object.fromEntries(targetSkillEvidence.map((entry) => [entry.skillId, entry.rows])),
    {
      13: 20,
      16: 10,
      17: 10,
      19: 130,
      33: 20,
      41: 63,
      55: 110,
      57: 60,
      58: 83,
      61: 80,
      62: 60,
      63: 70,
      80: 86,
    },
  );

  const skill13 = rowsForSkill(13);
  const skill13Ids = [...range(2221, 10), ...range(2451, 10)];
  assertDeepEqual('target-anomalies', 'skill13_art_ids', skill13.map((row) => row.ArtID), skill13Ids);
  assertEqual('target-anomalies', 'skill13_active_rows', skill13.filter((row) => row.rawState === 0xff).length, 10);
  assertEqual('target-anomalies', 'skill13_deleted_rows', skill13.filter((row) => row.rawState === 0xfd).length, 10);
  assert(
    'target-anomalies',
    'skill13_melee_hostile_contract',
    skill13.every((row) => row.style === 2 && row.hostile === 1 && row.selection === 4),
    'all Skill 13 rows are raw style=2 melee, hostile=1, selection=4',
  );
  assertDeepEqual(
    'target-anomalies',
    'skill13_effect_ids',
    sortedUnique(skill13.flatMap((row) => [row.effect1, row.effect2, row.effect3, row.effect4]).filter(Boolean)),
    [31, 41, 42],
  );
  assertDeepEqual(
    'target-anomalies',
    'skill13_recasting_histogram',
    countBy(skill13.map((row) => row.recastingtime)),
    { 150: 10, 600: 9, 800: 1 },
  );

  const skill16 = rowsForSkill(16);
  const skill17 = rowsForSkill(17);
  assertDeepEqual('target-anomalies', 'skill16_art_ids', skill16.map((row) => row.ArtID), range(5011, 10));
  assertDeepEqual('target-anomalies', 'skill17_art_ids', skill17.map((row) => row.ArtID), range(5021, 10));
  assert(
    'target-anomalies',
    'skill16_and_17_deleted_stub_shape',
    [skill16, skill17].every(
      (rows) => rows.every(
        (row) => (
          row.rawState === 0xfd
          && row.style === 2
          && row.hostile === 1
          && row.selection === 4
          && row.recastingtime === 0
          && row.spcost === 40
          && row.downtime === 90
        ),
      ),
    ),
    '20 deleted hostile melee rows with SP=40, recast=0, downtime=90',
  );
  assertDeepEqual(
    'target-anomalies',
    'skill16_and_17_effect_ids',
    [
      sortedUnique(skill16.flatMap((row) => [row.effect1, row.effect2]).filter(Boolean)),
      sortedUnique(skill17.flatMap((row) => [row.effect1, row.effect2]).filter(Boolean)),
    ],
    [[31, 42], [31, 42]],
  );

  const skill33 = rowsForSkill(33);
  assertDeepEqual('target-anomalies', 'skill33_art_ids', skill33.map((row) => row.ArtID), range(5061, 20));
  assert(
    'target-anomalies',
    'skill33_deleted_raw_shape',
    skill33.every(
      (row) => (
        row.rawState === 0xfd
        && row.style === 1
        && row.hostile === 2
        && row.selection === 1
        && row.mintime === 120
        && row.maxtime === 120
        && row.downtime === 0
      ),
    ),
    '20 deleted-candidate rows: style=1, hostile=2, min=max=120',
  );
  assertDeepEqual(
    'target-anomalies',
    'skill33_effect81_zero_amounts',
    skill33.slice(0, 10).map((row) => [row.effect1, row.effect1_min, row.effect1_max]),
    Array.from({ length: 10 }, () => [81, 0, 0]),
  );
  const skill33Effect82Amounts = [56, 66, 77, 87, 98, 108, 119, 129, 140, 150];
  assertDeepEqual(
    'target-anomalies',
    'skill33_effect82_amounts',
    skill33.slice(10).map((row) => [row.effect1, row.effect1_min, row.effect1_max]),
    skill33Effect82Amounts.map((amount) => [82, amount, amount + 1]),
  );
  assert(
    'target-anomalies',
    'skill33_secondary_effect2_minus50',
    skill33.every((row, index) => (
      row.effect2 === 0
      && row.effect2_min === (index < 10 ? 0 : -50)
      && row.effect2_max === (index < 10 ? 0 : -50)
    )),
    'second 10 rows carry an unbound effect2 payload with min=max=-50; first 10 are zero',
  );
  assertDeepEqual(
    'target-anomalies',
    'skill33_recasting_histogram',
    countBy(skill33.map((row) => row.recastingtime)),
    { 12000: 18, 18000: 2 },
  );
  assertDeepEqual(
    'target-anomalies',
    'skill33_recasting_18000_art_ids',
    skill33.filter((row) => row.recastingtime === 18000).map((row) => row.ArtID),
    [5061, 5071],
  );
  assertDeepEqual(
    'target-anomalies',
    'skill33_spcost_histogram',
    countBy(skill33.map((row) => row.spcost)),
    { 20: 10, 30: 10 },
  );

  const skill55Style5 = rowsForSkill(55).filter((row) => row.style === 5);
  const skill55Amounts = Array.from({ length: 10 }, (_, index) => (index + 1) * 2);
  assertDeepEqual(
    'target-anomalies',
    'skill55_style5_art_ids',
    skill55Style5.map((row) => row.ArtID),
    range(2701, 10),
  );
  assert(
    'target-anomalies',
    'skill55_style5_unrecognized_effect36_shape',
    skill55Style5.every(
      (row, index) => (
        row.rawState === 0xff
        && row.style === 5
        && row.hostile === 2
        && row.selection === 2
        && row.effect1 === 36
        && row.effect1_min === skill55Amounts[index]
        && row.effect1_max === skill55Amounts[index]
        && row.description === ''
        && row.mintime === 600
        && row.maxtime === 600
        && row.recastingtime === 300
      ),
    ),
    '10 active style=5 rows use unrecognized effect 36 with min=max 2..20 and empty descriptions',
  );
  assert(
    'target-anomalies',
    'skill55_style5_unrecognized_effect36',
    !serverEvidence.passiveContract.recognizedEffects.includes(36),
    'effect 36 is outside the passive 0x81..0x9b handler set',
  );

  const skill57 = rowsForSkill(57);
  assert(
    'target-anomalies',
    'skill57_magic_skill_family_shape',
    skill57.length === 60
      && skill57[0].ArtID === 5611
      && skill57.at(-1).ArtID === 5670
      && skill57.every((row) => row.style === 1)
      && skill57.filter((row) => row.rawState === 0xff).length === 30
      && skill57.filter((row) => row.rawState === 0xfd).length === 30,
    '60 magic rows, 30 active-candidate / 30 deleted-candidate, Art 5611..5670',
  );
  const skill58 = rowsForSkill(58);
  assert(
    'target-anomalies',
    'skill58_magic_all_friendly_shape',
    skill58.length === 83
      && skill58[0].ArtID === 5711
      && skill58.at(-1).ArtID === 5800
      && skill58.every((row) => row.style === 1 && row.hostile === 2)
      && skill58.filter((row) => row.rawState === 0xff).length === 23
      && skill58.filter((row) => row.rawState === 0xfd).length === 60,
    '83 magic non-hostile rows, 23 active-candidate / 60 deleted-candidate, Art 5711..5800',
  );
  assertDeepEqual(
    'target-anomalies',
    'skill58_recasting_histogram',
    countBy(skill58.map((row) => row.recastingtime)),
    { 0: 63, 12000: 18, 18000: 2 },
  );
  const skill61 = rowsForSkill(61);
  assert(
    'target-anomalies',
    'skill61_magic_skill_family_shape',
    skill61.length === 80
      && skill61[0].ArtID === 6111
      && skill61.at(-1).ArtID === 6190
      && skill61.every((row) => row.style === 1 && row.rawState === 0xff),
    '80 active-candidate magic rows, Art 6111..6190',
  );

  const skill62Style5 = rowsForSkill(62).filter((row) => row.style === 5);
  const skill62EffectGroup = skill62Style5.filter((row) => row.ArtID >= 6231 && row.ArtID <= 6240);
  const skill62ZeroGroup = skill62Style5.filter((row) => row.ArtID >= 6261 && row.ArtID <= 6270);
  assertDeepEqual(
    'target-anomalies',
    'skill62_style5_art_ids',
    skill62Style5.map((row) => row.ArtID),
    [...range(6231, 10), ...range(6261, 10)],
  );
  assert(
    'target-anomalies',
    'skill62_style5_all_active_shared_shape',
    skill62Style5.every(
      (row) => (
        row.rawState === 0xff
        && row.style === 5
        && row.hostile === 2
        && row.selection === 1
        && row.description === ''
        && row.mintime === 864000
        && row.maxtime === 864000
        && row.recastingtime === 30
      ),
    ),
    '20 active style=5 rows, empty descriptions, min=max=864000, recast=30',
  );
  assertDeepEqual(
    'target-anomalies',
    'skill62_effect_group_ids',
    skill62EffectGroup.flatMap((row) => [row.effect1, row.effect2, row.effect3]),
    range(6231, 10).flatMap(() => [146, 152, 155]),
  );
  assertDeepEqual(
    'target-anomalies',
    'skill62_zero_effect_group_min_values',
    skill62ZeroGroup.map((row) => [
      [1, 2, 3, 4].map((slot) => row[`effect${slot}`]),
      row.effect1_min,
    ]),
    [
      [[0, 0, 0, 0], -25],
      [[0, 0, 0, 0], -20],
      [[0, 0, 0, 0], -25],
      ...Array.from({ length: 7 }, () => [[0, 0, 0, 0], 0]),
    ],
  );

  const skill80Style5 = rowsForSkill(80).filter((row) => row.style === 5);
  const skill80ExpectedEffects = [...range(129, 16), 146, 147, 148, 149];
  assertDeepEqual(
    'target-anomalies',
    'skill80_style5_art_ids',
    skill80Style5.map((row) => row.ArtID),
    range(3251, 20),
  );
  assertDeepEqual(
    'target-anomalies',
    'skill80_style5_effect_sequence',
    skill80Style5.map((row) => row.effect1),
    skill80ExpectedEffects,
  );
  assert(
    'target-anomalies',
    'skill80_style5_constant_test_shape',
    skill80Style5.every(
      (row) => (
        row.rawState === 0xff
        && row.style === 5
        && row.hostile === 2
        && row.selection === 1
        && row.effect1_min === 50
        && row.effect1_max === 0
        && row.description === ''
        && row.mintime === 0
        && row.maxtime === 0
        && row.recastingtime === 0
        && row.downtime === 0
      ),
    ),
    '20 active style=5 test rows: min=50, max=0, empty descriptions, all timers zero',
  );
  const skill80RecognizedEffects = skill80ExpectedEffects.filter(
    (effect) => serverEvidence.passiveContract.recognizedEffects.includes(effect),
  );
  const skill80RejectedEffects = skill80ExpectedEffects.filter(
    (effect) => !serverEvidence.passiveContract.recognizedEffects.includes(effect),
  );
  assertEqual('target-anomalies', 'skill80_recognized_effect_count', skill80RecognizedEffects.length, 19);
  assertDeepEqual('target-anomalies', 'skill80_rejected_effects', skill80RejectedEffects, [149]);

  const skill80Style4 = rowsForSkill(80).filter((row) => row.style === 4);
  assertDeepEqual(
    'target-anomalies',
    'skill80_style4_art_ids',
    skill80Style4.map((row) => row.ArtID),
    range(3511, 10),
  );
  assert(
    'target-anomalies',
    'skill80_style4_deleted_meleerange_shape',
    skill80Style4.every(
      (row) => (
        row.rawState === 0xfd
        && row.style === 4
        && row.effect1 === 31
        && row.effect1_min === 0
        && row.effect1_max === 0
        && row.recastingtime === 2
        && row.downtime === 2
      ),
    ),
    '10 deleted raw style=4 rows with effect 31, recast=2, downtime=2',
  );

  assertDeepEqual(
    'target-anomalies',
    'hybrid_style5_skills',
    skillMatrix.groups.hybridStyle5AndNonStyle5Skills,
    [20, 22, 23, 24, 36, 53, 55, 62, 63, 80],
  );
  assertDeepEqual(
    'target-anomalies',
    'web_active_with_style5',
    webClassification.activeIds.filter((skillId) => art.passiveSkillSummaries.some((entry) => entry.skillId === skillId)),
    [20, 22, 23, 24, 55, 63],
  );
  assertEqual('target-anomalies', 'skill_dat_record_count', skillDat.records.length, 65);

  return {
    styleEnums: ART_STYLE_LABELS,
    scribeTypeEnums: ART_SCRIBE_TYPE_LABELS,
    scribeTypeHistogram,
    targetAnomalies: {
      skill13: {
        artIds: skill13.map((row) => row.ArtID),
        activeCandidateRows: skill13.filter((row) => row.rawState === 0xff).length,
        deletedCandidateRows: skill13.filter((row) => row.rawState === 0xfd).length,
        effectIds: sortedUnique(skill13.flatMap((row) => [row.effect1, row.effect2, row.effect3, row.effect4]).filter(Boolean)),
        recastingHistogram: countBy(skill13.map((row) => row.recastingtime)),
      },
      skill16: {
        artIds: skill16.map((row) => row.ArtID),
        removedCandidateShape: 'deleted style=2 hostile=1 selection=4 SP=40 recast=0 downtime=90',
      },
      skill17: {
        artIds: skill17.map((row) => row.ArtID),
        removedCandidateShape: 'deleted style=2 hostile=1 selection=4 SP=40 recast=0 downtime=90',
      },
      skill33: {
        artIds: skill33.map((row) => row.ArtID),
        rawState: '0xfd',
        style: 1,
        hostile: 2,
        minTime: 120,
        maxTime: 120,
        effect81Rows: skill33.slice(0, 10).map((row) => ({
          artId: row.ArtID,
          effect: row.effect1,
          min: row.effect1_min,
          max: row.effect1_max,
        })),
        effect82Rows: skill33.slice(10).map((row) => ({
          artId: row.ArtID,
          effect: row.effect1,
          min: row.effect1_min,
          max: row.effect1_max,
          unboundEffect2Min: row.effect2_min,
        })),
        recastingHistogram: countBy(skill33.map((row) => row.recastingtime)),
        recasting18000ArtIds: skill33.filter((row) => row.recastingtime === 18000).map((row) => row.ArtID),
      },
      skill55: {
        style5ArtIds: skill55Style5.map((row) => row.ArtID),
        effect: 36,
        effectRecognizedByPassiveDispatch: false,
        effect1MinSequence: skill55Style5.map((row) => row.effect1_min),
        emptyDescriptions: true,
        minTime: 600,
        maxTime: 600,
        recastingTime: 300,
      },
      skill57: {
        artIdRange: [skill57[0].ArtID, skill57.at(-1).ArtID],
        physicalRows: skill57.length,
        rawStyle: 1,
        activeCandidateRows: skill57.filter((row) => row.rawState === 0xff).length,
        deletedCandidateRows: skill57.filter((row) => row.rawState === 0xfd).length,
      },
      skill58: {
        artIdRange: [skill58[0].ArtID, skill58.at(-1).ArtID],
        physicalRows: skill58.length,
        rawStyle: 1,
        hostile: 2,
        activeCandidateRows: skill58.filter((row) => row.rawState === 0xff).length,
        deletedCandidateRows: skill58.filter((row) => row.rawState === 0xfd).length,
        recastingHistogram: countBy(skill58.map((row) => row.recastingtime)),
      },
      skill61: {
        artIdRange: [skill61[0].ArtID, skill61.at(-1).ArtID],
        physicalRows: skill61.length,
        rawStyle: 1,
        activeCandidateRows: skill61.filter((row) => row.rawState === 0xff).length,
        deletedCandidateRows: skill61.filter((row) => row.rawState === 0xfd).length,
      },
      skill62: {
        style5ArtIds: skill62Style5.map((row) => row.ArtID),
        effectGroupArtIds: skill62EffectGroup.map((row) => row.ArtID),
        effectGroupEffects: [146, 152, 155],
        zeroEffectGroupArtIds: skill62ZeroGroup.map((row) => row.ArtID),
        zeroEffectGroupEffect1Min: skill62ZeroGroup.map((row) => row.effect1_min),
        minTime: 864000,
        maxTime: 864000,
        recastingTime: 30,
      },
      skill80: {
        style5ArtIds: skill80Style5.map((row) => row.ArtID),
        style5Effects: skill80ExpectedEffects,
        recognizedEffects: skill80RecognizedEffects,
        rejectedEffects: skill80RejectedEffects,
        effect1Min: 50,
        effect1Max: 0,
        style4ArtIds: skill80Style4.map((row) => row.ArtID),
        style4RawState: '0xfd',
      },
    },
  };
}

const skillDat = parseSkillDat(repoBuffers.skill_dat);
const skillMysql = parseSkillMysql(skillDat);
const stringSkill = parseStringSkill();
const content = parseContent();
const skillCrossValidation = crossValidateSkills(skillDat, skillMysql, stringSkill, content);
const art = parseArt(skillDat, skillMysql);
const webClassification = parseWebClassification();
const skillMatrix = buildSkillMatrix(skillDat, art, webClassification);
const targetSkillEvidence = buildTargetSkillEvidence(art);
const serverEvidence = parseServerBinary();
const clientEvidence = parseClientBinary();
const derived = assertDerivedContracts({
  skillDat,
  art,
  webClassification,
  skillMatrix,
  targetSkillEvidence,
  serverEvidence,
  clientEvidence,
});

const evidenceLayers = {
  A: {
    label: 'A-confirmed-static',
    definition: '直接来自 canonical 文件的字节、哈希、表结构、行内容、符号跨度、跳转表、调用点与显式源码分类，可用脚本逐字节复算。',
  },
  B: {
    label: 'B-inferred-control-flow',
    definition: '由反汇编/反编译控制流、常量引用和静态调用图推出的语义、公式与门控；有锚点但未在线执行或逐项采样。',
  },
  C: {
    label: 'C-open-runtime',
    definition: '未由本轮静态证据闭合的运行态效果、时序取整、网络/客户端执行、视觉音频、Web 消费与玩家可观察结果；保留为 residuals。',
  },
};

const routes = {
  primary: ['RR-10-U04', 'RR-10-U05', 'RR-10-U06'],
  related: ['RR-02-U06'],
};

const findings = [
  {
    id: 'E99-F01',
    title: 'skill.dat 固定记录布局与数组边界',
    evidenceGrade: 'A',
    claim: 'skill.dat 头为 {recordCount=65, reserved=0}；记录数组从 +8 开始，步长 0x944=2372 B，共 65 条（154180 B），数组止于 154188；文件余下 23712 B 全零，最后非零字节在 154185，连续零尾从 154186 开始。',
    evidence: ['skill-dat/skill_header_count', 'skill-dat/skill_record_array_end', 'skill-dat/skill_last_nonzero_offset', 'skill-dat/skill_layout_total_bytes'],
    boundary: '客户端 loader 以 count*stride=154180 B 作为映射请求，较数组末尾短 8 B；仅记为 E99-R01，不推断运行态越界。',
  },
  {
    id: 'E99-F02',
    title: 'Skill.dat、MySQL、string_skill 与 content 跨表身份闭合',
    evidenceGrade: 'A',
    claim: '65 个技能 ID、nameId、iconId、520 组职业最小学习等级与 520 组最大技能等级全部一致；content 65 条名称与身份元数据一致；string_skill 594 条（2000..2575、2702..2719），585 次名称/描述比较为 565 精确 + 20 仅尾空白等价、0 无法解释差异（Skill 60/61/62 分别 6/7/7 条差异）。',
    evidence: ['skill-mysql/skill_mysql_identity_*', 'skill-cross/skill_string_exact_matches', 'skill-cross/skill_string_trim_end_matches', 'skill-cross/skill_string_unexplained_mismatches'],
    boundary: 'skill.dat/string_skill 为 GBK 中文，Skill.MYD 与 content sourceDescription 为 EUC-KR 韩文；不要求跨语言描述逐字相等。',
  },
  {
    id: 'E99-F03',
    title: 'Art 固定表结构、物理行状态与 art.dat 客户端互证',
    evidenceGrade: 'A',
    claim: 'Art.frm 为状态字节 + 162 个连续固定列、每行 624 B；Art.MYD 3889 物理行中 0xff 为 1734 行、0xfd 为 2155 行；唯一占位 ArtID=0 为 0xfd；3888 个非零 ArtID 唯一且与 art.dat 声明 3889 槽（10 个尾部空槽）的 ArtID 集合完全一致。',
    evidence: ['art-table/art_frm_column_count', 'art-table/art_state_histogram', 'art-table/art_ids_exact_crossmob', 'art-table/art_dat_trailing_empty_slots'],
    boundary: '0xff/0xfd 仅按 Legacy 表读取器的活动/删除候选分层，不等同于玩家运行态可见性证明。',
  },
  {
    id: 'E99-F04',
    title: 'Art 到技能的覆盖、删除候选与零归属行',
    evidenceGrade: 'A',
    claim: '非零 Art 行中 3233 行链接规范技能、655 行 SkillID=0、0 行未知非零 SkillID；655 行零归属为 544 行 class=256 与 111 行 class=0/name=0。物理覆盖 32/65 技能，0xff 覆盖 28/65；仅 deleted-candidate 的技能为 16、17、33、47。style=0 共 99 行（占位 1、非零零归属 86、Skill19 10、Skill41 2），其 0xff 行只属 Skill19/41。',
    evidence: ['art-coverage/art_rows_linked_to_known_skills', 'art-coverage/art_active_state_linked_skills', 'art-coverage/art_deleted_only_skills', 'art-coverage/art_style0_breakdown'],
    boundary: '零归属 Art 行是否由系统脚本/遗留数据引用未做动态追踪。',
  },
  {
    id: 'E99-F05',
    title: 'style=5 被动候选数据画像与混合技能',
    evidenceGrade: 'A',
    claim: 'style=5 共 130 行：126 行 0xff、4 行 0xfd（Art 5081..5084，Skill36）；涉及 10 个技能且全部同时含非 style=5 行：20/22/23/24/36/53/55/62/63/80；其中 Web 当前标为 active 的 20/22/23/24/55/63 也含 style=5 行。所有 130 行 hostile=2、class=256。',
    evidence: ['art-coverage/art_style5_physical_rows', 'art-coverage/art_style5_skill_ids', 'art-coverage/art_style5_deleted_candidate_art_ids', 'target-anomalies/hybrid_style5_skills'],
    boundary: '同一技能的混合行可能是等级/阶段/废弃候选，不能只按 Web 单一分类覆盖全部 Art 行。',
  },
  {
    id: 'E99-F06',
    title: '服务端被动效果分发表、21 个 handler 与 30×4 槽位合同',
    evidenceGrade: 'A',
    claim: 'do_passive_effect 的 27 项跳转表将 0x81..0x9b 中 21 个效果派发到唯一命名 handler；缺省目标计数 6 对应 0x91、0x95、0x96、0x97、0x99、0x9a；is_passive_effect 跳转表认可同一 21 项。passive_cast_art 最多维护 30 槽，每槽 4 个效果，重复 ArtID 叠层计数。',
    evidence: ['server/passive_resolved_handler_count', 'server/passive_gap_effect_count', 'server/is_passive_recognized_count', 'server/passive_jump_table_default_count'],
    boundary: 'handler 内具体累加器公式与运行态数值反馈属于 B/C 层；Art 中未登记效果 36/149 与 10 条零效果行保留于 E99-R06。',
  },
  {
    id: 'E99-F07',
    title: 'passive_cast_art 六个已知调用点均先检查 style=5',
    evidenceGrade: 'A/B',
    claim: 'passive_cast_art 自身没有 Art+0x16c==5 本地比较，但六个直接调用点（0x08088d84, 0x080892ac, 0x080981f0, 0x0809d5fc, 0x0809d85c, 0x080d1743）在调用前均有 style=5 比较；调用者分别为 enterzone_player_items、enterzone_player_passive_effect、process_artbook_scribe、spawn_scribe_new_art、spawn_scribe_upgrade_art、spawn_wear_single_item。',
    evidence: ['server/passive_cast_art_direct_xrefs', 'server/passive_cast_art_callers_gate_style_five', 'server/passive_cast_art_local_style_gate_absent'],
    boundary: 'API 只证明六个已知调用者受门控；“非 style=5 是否可能经未发现调用路径到达”不上升为运行态结论，列为 E99-R04。',
  },
  {
    id: 'E99-F08',
    title: '主动施放验证、调用图与资源/目标时序合同',
    evidenceGrade: 'A/B',
    claim: '29 个服务端函数跨度与哈希锁定；DoUpStartCast 拒绝 style=5 并串联 Art 查找、可用性、抄写/装备/目标/距离/方向/组件检查及 MP/SP/施法费用计算，再调用 make_cast/add_cast/spawn_cast_msg。perform_cast 直接调用 cast_body 与 clean_cast_list；cast_body 覆盖 bullet/group/area、downtime/recast 与失败命中分支。',
    evidence: ['server/server_fn_sha256_DoUpStartCast', 'server/active_do_up_start_cast_rejects_style_five', 'server/perform_cast_call_sequence', 'server/server_call_cast_body_make_bullet'],
    boundary: '静态调用图不证明每个分支在线可达或完整状态机；运行态采样与结果列为 E99-R02。',
  },
  {
    id: 'E99-F09',
    title: '施法费用、施法速度与时间单位静态公式',
    evidenceGrade: 'B',
    claim: '反编译锚定：费用 round(0.01*(100-clamp(modifier,-400,75))*baseCost)；施法调整 round(100*castingtime/(100+modifier))，modifier clamp -90..100；基础时间 tick 单位为 100 ms、heartbeat 每次推进 5，style 1/3 与 2/4 走不同速度分支。',
    evidence: ['server/server_float_cost_scale', 'server/server_float_casting_adjust_base', 'server/constant_ref_cost_scale', 'server/constant_ref_downtime_scale'],
    boundary: '这些是 B 层控制流公式；实际浮点/整数舍入、x87 中间精度、客户端显示与慢帧行为未实测，列为 E99-R02。',
  },
  {
    id: 'E99-F10',
    title: '子弹常量纠正：50.0 与 160000.0 属于不同函数',
    evidenceGrade: 'A/B',
    claim: 'perform_bullet 使用 50.0f（0x0815a160）作失败距离阈值；160000.0f（0x0815a164）仅由 spawn_bullet_msg（282 B，sha256 9f38f9d4…2512）读取，用于邻域扫描；perform_bullet 体内不存在 160000 常量引用。make_bullet 使用 200.0f 与距离/速度生成子弹飞行 tick，perform_bullet 初始化/递增 tick 为 5。',
    evidence: ['server/constant_ref_bullet_fail_distance', 'server/constant_ref_neighbor_scan', 'server/constant_ref_bullet_160000_absent_from_perform', 'server/server_fn_size_spawn_bullet_msg'],
    boundary: '飞行轨迹、碰撞扫描边界与在线命中时刻仍需动态采样，列为 E99-R03。',
  },
  {
    id: 'E99-F11',
    title: '服务端 Art SQL 加载、枚举转换与读取入口',
    evidenceGrade: 'A',
    claim: '只读 ELF 中 Art 加载 SQL 位于文件偏移 1,031,360、VA 0x08143cc0，共 1273 B；SQL 明确 style+0、scribe_type-1、zonetype-1、from Art、order by ArtID limit %d。read_art_table、find_art_table 等 29 个入口的跨度与哈希均已锁定。',
    evidence: ['server/art_loader_sql_file_offset', 'server/art_loader_sql_bytes', 'server/art_loader_sql_sha256', 'server/server_fn_sha256_read_art_table'],
    boundary: '数据库服务器如何处理负枚举/越界值未执行验证。',
  },
  {
    id: 'E99-F12',
    title: '客户端 skill.dat 装载、二分查找与职业描述偏移合同',
    evidenceGrade: 'A',
    claim: 'gayax.bin 为 PE32（imageBase 0x00400000，5 节）；字符串命名为 skill.dat、lang\\%d\\%s 与 /dats/skill.dat。初始化压栈步长 0x944、在 0x004fade6 调用 loader，并设记录基址=mapped+8、count=头 u32。查询/copy 路径按 0x944 二分并拷贝 0x251 dword=2372 B；职业指向公式 0x0083917d+classIndex*0xff，1..8 精确映射 record+324+(class-1)*255，class 0 指向 record+69。',
    evidence: ['client/client_skill_dat_string', 'client/client_xrefs_initialize', 'client/client_initialize_pushes_stride', 'client/client_anchor_class_pointer_formula_sha256'],
    boundary: 'loader 映射长度短少 8 B 与页对齐/读取策略留在 E99-R01；UI 是否传入 class 0 列为 E99-R09。',
  },
  {
    id: 'E99-F13',
    title: 'Web 当前技能分类与 Art 证据的冲突矩阵',
    evidenceGrade: 'A/B',
    claim: 'gameplay-engine 显式分类为 23 active、13 passive、3 skill-family、1 unresolved-active、2 system-only、23 unresolved。冲突组被逐项锁定：active 无 Art 42/43/45/46；passive 无 Art 6/7/8/9/44/48/49；passive 有 Art 但无 style=5 13/16/17/33；passive 含 hostile melee 13/16/17；active 含 style=5 20/22/23/24/55/63；skill-family 仅 magic Art 57/58/61；unresolved-active 含 style=5 62。',
    evidence: ['web-classification/web_category_counts', 'web-classification/web_conflict_active_without_art', 'web-classification/web_conflict_passive_without_art', 'web-classification/web_conflict_active_with_style5'],
    boundary: 'Web 分类是当前实现输入，不改产品代码；Art 冲突说明现有临时分类不能当原版最终语义。',
  },
  {
    id: 'E99-F14',
    title: '目标异常技能 13/16/17 与 33 的精确 Art 行合同',
    evidenceGrade: 'A',
    claim: 'Skill13 为 Art 2221..2230/2451..2460 共 20 行（10 active/10 deleted），全为 style=2 hostile=1 selection=4、效果 31/41/42。Skill16/17 各 10 行且全为 deleted，Art 分别 5011..5020 与 5021..5030，均为 style=2 hostile=1 selection=4、效果 31/42、SP=40、recast=0、downtime=90。Skill33 的 20 行 Art 5061..5080 全为 0xfd、style=1、hostile=2、min=max=120；前 10 行效果 81 且数值 0，后 10 行效果 82 且 min=[56,66,77,87,98,108,119,129,140,150]、max=min+1；18 行 recast=12000，仅 Art 5061/5071 为 18000。',
    evidence: ['target-anomalies/skill13_art_ids', 'target-anomalies/skill16_and_17_deleted_stub_shape', 'target-anomalies/skill33_effect82_amounts', 'target-anomalies/skill33_recasting_18000_art_ids'],
    boundary: 'Skill33 全为删除候选且 10 行效果数值为 0；其历史用途/启用条件保留于 E99-R05。',
  },
  {
    id: 'E99-F15',
    title: '目标异常技能 55/57/58/61/62/80 的被动与系谱行取证',
    evidenceGrade: 'A',
    claim: 'Skill55 的 10 行 style=5 为 Art 2701..2710、effect 36、min=max 2..20、空描述、min=max=600/recast=300，而 effect36 不在 21 个被动 handler 中。Skill57/58/61 共 60/83/80 行且全为 magic；58 全 hostile=2、23 active/60 deleted、recast 0/12000/18000=63/18/2。Skill62 的 20 行 style=5 全 active：Art 6231..6240 为 effect 146/152/155，Art 6261..6270 四个 effect 全 0 但 effect1_min=-25/-20/-25/零；min=max=864000/recast=30。Skill80 的 20 行 active style=5（3251..3270）effect 为 129..144、146..149，19 个被 is_passive_effect 识别，唯一拒绝为 149；另有 10 行 deleted style=4（3511..3520、effect31、recast=2/downtime=2）。',
    evidence: ['target-anomalies/skill55_style5_unrecognized_effect36_shape', 'target-anomalies/skill58_magic_all_friendly_shape', 'target-anomalies/skill62_zero_effect_group_min_values', 'target-anomalies/skill80_rejected_effects'],
    boundary: '未登记效果/零效果行的业务语义与客户端呈现列入 E99-R06 与 E99-R08。',
  },
];

const residuals = [
  {
    id: 'E99-R01',
    grade: 'C',
    title: 'skill.dat 映射请求 8 B 短少',
    detail: '客户端按 65*2372=154180 B 请求映射，记录数组在视图内需要到 154188 B（+8 头）止。',
    impact: '不据此宣称越界或崩溃；需验证 MapView/GRS 分支页对齐与后续读取是否实际触达末 8 B 或依赖文件长度。',
    nextValidation: 'Windows 动态映射/GRS 分支采样，核对末条 nameId 与相邻内存。',
  },
  {
    id: 'E99-R02',
    grade: 'C',
    title: '施放费用、时间、冷却与舍入的运行态公式',
    detail: '费用/施法调整公式、modifier 偏移与 100 ms tick/5 步仅来自静态控制流；x87 精度、正负舍入、速度分支、downtime/recast 与慢帧尚未采样。',
    impact: '精确复刻 CD/耗蓝/读条时序与浮点边界仍不能定性为 A-closed。',
    nextValidation: '对 23 主动技能与多职业 modifier 做服务端断点/日志或受控运行态截图矩阵。',
  },
  {
    id: 'E99-R03',
    grade: 'C',
    title: '子弹飞行的运行态轨迹与邻域扫描',
    detail: '已纠正 50/160000 归属，但 200*distance/speed 的舍入、tick+5 驱动、命中与 spawn_bullet_msg 160000 扫描的真实边界未实测。',
    impact: '弹道延迟、碰撞、命中窗口和广播范围需运行态验证。',
    nextValidation: '多距离/速度/目标移动样本与抓包时间戳互证。',
  },
  {
    id: 'E99-R04',
    grade: 'C',
    title: '非 style=5 Art 经 passive_cast_art API 的可达性',
    detail: '六个已知调用者均前置 style=5 检查，函数体自身无本地检查；其他间接/未来入口未穷尽。',
    impact: '不能把 API 参数可能性写成“非被动技能实际被动生效”。',
    nextValidation: '完整控制流/虚表/函数指针交叉分析或运行时调用栈采样。',
  },
  {
    id: 'E99-R05',
    grade: 'C',
    title: 'Skill33 删除候选被动行的历史语义',
    detail: '20 行全 0xfd；效果 81 数值为 0，效果 82 min/max 差 1 且后 10 行伴随未绑定 effect2_min=-50；recast 仅 5061/5071 为 18000。',
    impact: '不能直接按现役技能实现数值，也不能把删除候选视为 Web 应启用能力。',
    nextValidation: '版本差异/旧表迁移记录与效果 81/82 handler 输入域动态验证。',
  },
  {
    id: 'E99-R06',
    grade: 'C',
    title: '未登记与零效果 style=5 异常行',
    detail: 'Skill55 effect36（10 行）、Skill62 零 effect ID 组（10 行，部分 effect1_min 非零）、Skill80 effect149（1 行）均不在 21 个已确认 handler。',
    impact: '静态表不提供其业务语义，不能臆造被动效果或默认忽略。',
    nextValidation: '追踪其他表/脚本引用、客户端提示与旧服务器版本 handler。',
  },
  {
    id: 'E99-R07',
    grade: 'C',
    title: '技能学习、技能经验、法术书与升阶持久化',
    detail: '本轮闭合 Skill/Art 静态表与施放主链，但技能经验曲线、升阶/抄写/重复学习、技能点奖励扣除与 DB 最终写回未闭合。',
    impact: 'RR-10-U03 及 RR-10 完整成长/持久化链路仍不能闭环。',
    nextValidation: '沿 zoned/DB 写入与客户端学习/升阶 UI 做静态+运行态事务采样。',
  },
  {
    id: 'E99-R08',
    grade: 'C',
    title: '3D/2D 视觉、音频与逐阶段事件呈现',
    detail: 'Art 的 visual/sound 字段和 cast 调用图已盘点，但 start/charge/cast/bullet/hit/end 阶段与资源播放时序、粒子/透明度、精确命中帧和声音起播未闭合。',
    impact: 'RR-10-U06/U07 的逐技能画面与听觉 1:1 尚不能验收。',
    nextValidation: '录制代表性主动/被动技能，并与 Art/Magic/WAV/NIF 资源做逐帧对照。',
  },
  {
    id: 'E99-R09',
    grade: 'C',
    title: 'art.dat 未解释区、class=0 调用与运行态消费',
    detail: 'art.dat 固定槽未知区已哈希但未命名字段语义；客户端 class 指针公式对 class 0 指向 record+69；0xff/0xfd 为 Legacy 候选状态，实际 UI 过滤与拷贝字段用途未全采样。',
    impact: '不能将数据结构闭合等同于所有客户端消费路径闭合。',
    nextValidation: '追踪 UI 调用者传入职业索引与未知槽段写入/读取点。',
  },
  {
    id: 'E99-R10',
    grade: 'C',
    title: '真实运行、在线抓包与 Web 消费验收',
    detail: '本轮为纯只读静态复算，未启动客户端/服务端、未在线施放、未截帧、未验证 Web 当前实现与证据一致，也未修改共享索引或产品代码。',
    impact: 'E99 仅支持静态/B-partial 结论，不支持“技能系统已 1:1”或“Web 已完成”。',
    nextValidation: '后续正向任务按 E99 合同接入 Web，并用在线样本与用户可观察验收回填。',
  },
];

const statusProposals = [
  {
    routeId: 'RR-10-U04',
    moduleId: 'RR-10',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale: '主动技能 Art 覆盖、DoUpStartCast 验证/调用图、费用与施法时间公式已有静态锚点；运行态舍入、冷却/技能经验/Web 消费仍开放。',
    residualIds: ['E99-R02', 'E99-R07', 'E99-R09', 'E99-R10'],
  },
  {
    routeId: 'RR-10-U05',
    moduleId: 'RR-10',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale: '21 个被动 handler、6 个缺省效果、caller style=5 门控、30×4 槽位及 style=5 混合/异常行已锁定；未知效果语义与非 style=5 可达性仍开放。',
    residualIds: ['E99-R04', 'E99-R05', 'E99-R06', 'E99-R10'],
  },
  {
    routeId: 'RR-10-U06',
    moduleId: 'RR-10',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale: 'Skill→Art→cast/bullet/hit 静态主链与 50/160000 常量纠正已闭合，但逐阶段视觉/音频/命中帧与在线轨迹尚未闭合。',
    residualIds: ['E99-R03', 'E99-R07', 'E99-R08', 'E99-R10'],
  },
  {
    routeId: 'RR-02-U06',
    moduleId: 'RR-02',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale: 'skill.dat 布局、MySQL/string/content 身份、客户端 loader/accessor 与 Art/Web 分类矩阵已闭合；8 B 映射边界及 SPT/音频/字体/动画其余子域仍未完成。',
    residualIds: ['E99-R01', 'E99-R08', 'E99-R09', 'E99-R10'],
  },
];

const style0Breakdown = {
  placeholder: art.style0Rows.filter((row) => row.ArtID === 0).length,
  nonzeroSkillZero: art.style0Rows.filter((row) => row.ArtID !== 0 && row.SkillID === 0).length,
  skill19: art.style0Rows.filter((row) => row.SkillID === 19).length,
  skill41: art.style0Rows.filter((row) => row.SkillID === 41).length,
  activeCandidateSkillZero: art.style0Rows.filter(
    (row) => row.rawState === 0xff && row.SkillID === 0,
  ).length,
};

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  syntheticFixtures: false,
  productRuntimeModified: false,
  sharedIndexesModified: false,
  gitMutated: false,
  githubMutated: false,
  note: '只读解析 canonical Skill/Art/客户端/服务端文件并写入 E99 专属输出；Issue #46 仅为跟踪引用，未执行 GitHub 操作。',
};

const scriptBytes = fs.readFileSync(scriptPath);
const scriptText = scriptBytes.toString('utf8');
const scriptManifest = {
  path: 'gayax-web/scripts/verify-skill-dat-contract.mjs',
  bytes: scriptBytes.length,
  lines: lineCount(scriptText),
  sha256: sha256(scriptBytes),
};

const inputArtifacts = Object.values(inputIdentities);

const skillDatContract = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e99-skill-dat-contract-v1',
  evidenceId: ROUND.evidenceId,
  issue: '#46',
  routes,
  scope: 'skill.dat、Skill.frm/MYD、string_skill.txt 与 content.json 的布局、身份和本地化边界。',
  evidenceGrades: {
    layoutAndIdentity: 'A',
    localizationLanguageBoundary: 'A',
    runtimeConsumption: 'C',
  },
  inputs: [
    inputIdentities.skill_dat,
    inputIdentities.skill_frm,
    inputIdentities.skill_myd,
    inputIdentities.string_skill,
    inputIdentities.content_json,
  ],
  header: skillDat.header,
  recordLayout: skillDat.recordLayout,
  trailingRegion: skillDat.trailingRegion,
  paddingAudit: skillDat.paddingAudit,
  summary: {
    skillCount: skillDat.records.length,
    mysqlPhysicalRows: skillMysql.physicalRowCount,
    mysqlActiveRows: skillMysql.activeRowCount,
    contentSkillDefinitions: content.byId.size,
    stringSkillRecords: stringSkill.recordCount,
    stringSkillCrrlfLines: stringSkill.crrlfLines,
    stringComparisons: skillCrossValidation.skillDatVsStringSkill.totalComparisons,
    exactMatches: skillCrossValidation.skillDatVsStringSkill.exactMatches,
    trimEndEquivalent: skillCrossValidation.skillDatVsStringSkill.trimEndEquivalent,
    unexplainedMismatches: skillCrossValidation.skillDatVsStringSkill.unexplainedMismatches,
  },
  skills: skillDat.records,
  mysql: {
    frm: skillMysql.frm,
    physicalRowCount: skillMysql.physicalRowCount,
    activeRowCount: skillMysql.activeRowCount,
    classMask: skillMysql.classMask,
    classLabels: skillMysql.classLabels,
    identityMatchCounts: skillMysql.identityMatchCounts,
    rows: skillMysql.rows,
  },
  stringSkill: {
    crrlfLines: stringSkill.crrlfLines,
    recordCount: stringSkill.recordCount,
    idRanges: stringSkill.idRanges,
  },
  content: {
    schemaVersion: content.schemaVersion,
    skillDefinitionCount: content.byId.size,
  },
  crossValidation: skillCrossValidation,
  evidenceLayers,
  residuals: residuals.filter((entry) => ['E99-R01', 'E99-R07', 'E99-R10'].includes(entry.id)),
};

const skillArtContract = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e99-skill-art-contract-v1',
  evidenceId: ROUND.evidenceId,
  issue: '#46',
  routes,
  scope: 'Art.frm/MYD、art.dat 与 Skill.dat/Web 分类的 3889 行物理合同、异常技能与被动矩阵。',
  evidenceGrades: {
    physicalRowsAndIds: 'A',
    linkageAndStateSplit: 'A',
    passiveControlFlow: 'A/B',
    runtimeEffectsAndVisuals: 'C',
  },
  inputs: [
    inputIdentities.art_frm,
    inputIdentities.art_myd,
    inputIdentities.client_art_dat,
    inputIdentities.skill_dat,
    inputIdentities.gameplay_engine,
    inputIdentities.zoned,
    inputIdentities.client_bin,
  ],
  definition: art.definition,
  summary: {
    physicalRows: art.rows.length,
    nonzeroRows: art.nonzeroRows.length,
    placeholderRows: art.placeholderRows.length,
    stateHistogram: art.stateHistogram,
    styleHistogram: art.styleHistogram,
    activeStyleHistogram: art.activeStyleHistogram,
    styleEnums: derived.styleEnums,
    scribeTypeEnums: derived.scribeTypeEnums,
    scribeTypeHistogram: derived.scribeTypeHistogram,
    linkedRows: art.linkedRows.length,
    zeroSkillRows: art.zeroSkillRows.length,
    unknownSkillRows: art.rows.filter(
      (row) => row.ArtID !== 0 && row.SkillID !== 0 && !skillMysql.rows.some((skill) => skill.skillId === row.SkillID),
    ).length,
    physicallyLinkedSkills: art.physicallyLinked,
    physicallyMissingSkills: art.physicalMissing,
    activeLinkedSkills: art.activeLinked,
    activeMissingSkills: art.activeMissing,
    deletedOnlySkills: art.deletedOnly,
    style0Breakdown,
    style5Profile: {
      physicalRows: art.passiveRows.length,
      activeCandidateRows: art.passiveRows.filter((row) => row.rawState === 0xff).length,
      deletedCandidateRows: art.passiveRows.filter((row) => row.rawState === 0xfd).length,
      deletedCandidateArtIds: art.passiveRows
        .filter((row) => row.rawState === 0xfd)
        .map((row) => row.ArtID),
      skillIds: sortedUnique(art.passiveRows.map((row) => row.SkillID)),
      skillsWithNonStyle5Rows: skillMatrix.groups.hybridStyle5AndNonStyle5Skills,
      webActiveOverridesWithStyle5: skillMatrix.groups.activeMappingWithStyle5,
    },
  },
  clientArtDat: {
    source: art.clientArt.source,
    layout: art.clientArt.layout,
    unknownFields: art.clientArt.unknownFields,
    summary: art.clientArt.summary,
    artIdCrossmatch: {
      artMydPhysicalRows: 3889,
      artMydNonzeroRows: 3888,
      artDatNonPlaceholderRecords: 3888,
      exactIdSetMatch: true,
    },
  },
  linkage: {
    physicalLinkedSkills: art.physicallyLinked,
    physicalMissingSkills: art.physicalMissing,
    activeLinkedSkills: art.activeLinked,
    activeMissingSkills: art.activeMissing,
    deletedOnlySkills: art.deletedOnly,
    zeroSkillBreakdown: {
      nonzeroRows: art.zeroSkillRows.length,
      classAll: art.zeroSkillRows.filter((row) => row.class === 256).length,
      classAndNameZero: art.zeroSkillRows.filter((row) => row.class === 0 && row.name === 0).length,
    },
    style4Rows: art.style4Rows.map((row) => ({
      artId: row.ArtID,
      skillId: row.SkillID,
      rawState: row.rawState,
      effect1: row.effect1,
      effect1Min: row.effect1_min,
      effect1Max: row.effect1_max,
      recastingTime: row.recastingtime,
      downtime: row.downtime,
    })),
  },
  skillSummaries: art.skillSummaries,
  passiveSkillSummaries: art.passiveSkillSummaries,
  passiveRows: art.passiveRowsDetailed,
  unrecognizedPassiveEffects: art.unrecognizedPassiveEffects,
  zeroEffectPassiveRows: art.zeroEffectPassiveRows,
  targetSkills: targetSkillEvidence,
  targetAnomalies: derived.targetAnomalies,
  webClassification: {
    sourceFile: webClassification.sourceFile,
    activeIds: webClassification.activeIds,
    categoryIds: webClassification.categoryIds,
    explicitClassificationCount: webClassification.explicitClassificationCount,
    categoryCounts: countBy(
      webClassification.rows.map((row) => row.webCategory),
      ['active', 'passive', 'skill-family', 'unresolved-active', 'system-only', 'unresolved'],
    ),
    conflictGroups: skillMatrix.groups,
  },
  skillMatrix: skillMatrix.rows,
  evidenceLayers,
  residuals: residuals.filter((entry) => ['E99-R04', 'E99-R05', 'E99-R06', 'E99-R09'].includes(entry.id)),
};

const evidenceSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/reverse-e99-skill-dat-contract-evidence-v1.schema.json',
  title: 'Gayax E99 skill.dat / Art and active-passive contract evidence',
  description: 'Deterministic read-only evidence for GitHub Issue #46 / E99 covering RR-10-U04/U05/U06 and related RR-02-U06.',
  'x-contractInvariants': {
    identity: 'evidenceId == "E99" && issue == "#46" && primary routes == RR-10-U04/U05/U06 and related == RR-02-U06',
    summary: 'summary.total == checks.length && summary.passed + summary.failed == summary.total && summary.failed == 0',
    findings: 'findings.length == 15 and objects are ordered E99-F01..E99-F15',
    residuals: 'residuals.length == 10 and objects are ordered E99-R01..E99-R10',
    scorecard: 'statusProposals.length == 4 and every proposalOnly == true; no shared scorecard was modified',
    readonly: 'staticOnly == true, runtimeClaim == false, liveCapture == false, sharedIndexesModified == false',
    readback: 'all five output JSON files, including manifest.json, must match generated bytes exactly and no extra output entries may exist',
  },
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
    'scope',
    'evidenceLayers',
    'scriptManifest',
    'schemaManifest',
    'contractManifests',
    'inputArtifacts',
    'binaryEvidence',
    'skillDatSummary',
    'skillArtSummary',
    'webSummary',
    'findings',
    'residuals',
    'statusProposals',
    'readonlyBoundary',
    'checks',
    'summary',
  ],
  properties: {
    schema: { const: 'gayax-e99-skill-dat-contract-evidence-v1' },
    schemaVersion: { const: SCHEMA_VERSION },
    evidenceId: { const: 'E99' },
    issue: { const: '#46' },
    round: {
      type: 'object',
      additionalProperties: false,
      required: ['date', 'index', 'evidenceId', 'issue', 'routes', 'status'],
      properties: {
        date: { const: '2026-12-18' },
        index: { const: 48 },
        evidenceId: { const: 'E99' },
        issue: { const: '#46' },
        routes: { const: routes },
        status: { const: ROUND.status },
      },
    },
    routes: { const: routes },
    status: { const: ROUND.status },
    scope: { type: 'object' },
    evidenceLayers: { type: 'object' },
    scriptManifest: { $ref: '#/$defs/manifest' },
    schemaManifest: { $ref: '#/$defs/manifest' },
    contractManifests: {
      type: 'object',
      additionalProperties: false,
      required: ['skillDat', 'skillArt'],
      properties: {
        skillDat: { $ref: '#/$defs/manifest' },
        skillArt: { $ref: '#/$defs/manifest' },
      },
    },
    inputArtifacts: {
      type: 'array',
      minItems: 10,
      items: { $ref: '#/$defs/inputIdentity' },
    },
    binaryEvidence: { type: 'object' },
    skillDatSummary: { type: 'object' },
    skillArtSummary: { type: 'object' },
    webSummary: { type: 'object' },
    findings: {
      type: 'array',
      minItems: 15,
      maxItems: 15,
      items: { $ref: '#/$defs/finding' },
    },
    residuals: {
      type: 'array',
      minItems: 10,
      maxItems: 10,
      items: { $ref: '#/$defs/residual' },
    },
    statusProposals: {
      type: 'array',
      minItems: 4,
      maxItems: 4,
      items: { $ref: '#/$defs/statusProposal' },
    },
    readonlyBoundary: {
      type: 'object',
      additionalProperties: false,
      required: [
        'staticOnly',
        'runtimeClaim',
        'liveCapture',
        'syntheticFixtures',
        'productRuntimeModified',
        'sharedIndexesModified',
        'gitMutated',
        'githubMutated',
        'note',
      ],
      properties: {
        staticOnly: { const: true },
        runtimeClaim: { const: false },
        liveCapture: { const: false },
        syntheticFixtures: { const: false },
        productRuntimeModified: { const: false },
        sharedIndexesModified: { const: false },
        gitMutated: { const: false },
        githubMutated: { const: false },
        note: { type: 'string', minLength: 1 },
      },
    },
    checks: {
      type: 'array',
      minItems: 1,
      items: { $ref: '#/$defs/check' },
    },
    summary: { $ref: '#/$defs/assertionSummary' },
  },
  $defs: {
    manifest: {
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
    inputIdentity: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'role', 'path', 'bytes', 'sha256'],
      properties: {
        id: { type: 'string', minLength: 1 },
        role: { type: 'string', minLength: 1 },
        path: { type: 'string', minLength: 1 },
        bytes: { type: 'integer', minimum: 1 },
        sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
      },
    },
    finding: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'title', 'evidenceGrade', 'claim', 'evidence', 'boundary'],
      properties: {
        id: { type: 'string', pattern: '^E99-F(0[1-9]|1[0-5])$' },
        title: { type: 'string', minLength: 1 },
        evidenceGrade: { type: 'string', pattern: '^[ABC](/[ABC])?$' },
        claim: { type: 'string', minLength: 1 },
        evidence: {
          type: 'array',
          minItems: 1,
          items: { type: 'string', minLength: 1 },
        },
        boundary: { type: 'string', minLength: 1 },
      },
    },
    residual: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'grade', 'title', 'detail', 'impact', 'nextValidation'],
      properties: {
        id: { type: 'string', pattern: '^E99-R(0[1-9]|10)$' },
        grade: { type: 'string', pattern: '^[ABC]$' },
        title: { type: 'string', minLength: 1 },
        detail: { type: 'string', minLength: 1 },
        impact: { type: 'string', minLength: 1 },
        nextValidation: { type: 'string', minLength: 1 },
      },
    },
    statusProposal: {
      type: 'object',
      additionalProperties: false,
      required: [
        'routeId',
        'moduleId',
        'currentStatus',
        'proposedStatus',
        'proposalOnly',
        'rationale',
        'residualIds',
      ],
      properties: {
        routeId: { type: 'string', pattern: '^RR-(10-U0[456]|02-U06)$' },
        moduleId: { enum: ['RR-10', 'RR-02'] },
        currentStatus: { const: 'C-lead' },
        proposedStatus: { const: 'B-partial' },
        proposalOnly: { const: true },
        rationale: { type: 'string', minLength: 1 },
        residualIds: {
          type: 'array',
          minItems: 1,
          items: { type: 'string', pattern: '^E99-R(0[1-9]|10)$' },
        },
      },
    },
    check: {
      type: 'object',
      additionalProperties: false,
      required: ['category', 'id', 'passed', 'detail'],
      properties: {
        category: { type: 'string', minLength: 1 },
        id: { type: 'string', minLength: 1 },
        passed: { type: 'boolean' },
        detail: { type: 'string' },
      },
    },
    assertionSummary: {
      type: 'object',
      additionalProperties: false,
      required: ['total', 'passed', 'failed', 'failedChecks', 'byCategory'],
      properties: {
        total: { type: 'integer', minimum: 1 },
        passed: { type: 'integer', minimum: 1 },
        failed: { const: 0 },
        failedChecks: {
          type: 'array',
          maxItems: 0,
          items: { type: 'string' },
        },
        byCategory: { type: 'object' },
      },
    },
  },
};

const schemaText = stableJson(evidenceSchema);
const schemaManifest = manifestFor(`${outputDirectoryRelative}/schema.json`, schemaText);
const skillDatText = stableJson(skillDatContract);
const skillDatManifest = manifestFor(
  `${outputDirectoryRelative}/skill-dat-contract.json`,
  skillDatText,
);
const skillArtText = stableJson(skillArtContract);
const skillArtManifest = manifestFor(
  `${outputDirectoryRelative}/skill-art-contract.json`,
  skillArtText,
);

const assertionCategories = countBy(assertionList.map((entry) => entry.category));
const failedChecks = assertionList.filter((entry) => !entry.passed).map((entry) => entry.id);
const assertionSummary = {
  total: assertionList.length,
  passed: assertionList.length - failedChecks.length,
  failed: failedChecks.length,
  failedChecks,
  byCategory: assertionCategories,
};

const evidence = {
  schema: 'gayax-e99-skill-dat-contract-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: '#46',
  round: {
    ...ROUND,
    issue: '#46',
    routes,
  },
  routes,
  status: ROUND.status,
  scope: {
    issues: ['#46'],
    primaryRoutes: routes.primary,
    relatedRoutes: routes.related,
    evidenceMode: 'read-only static byte/hash/control-flow/data analysis',
    canonicalInputs: [
      'skill.dat',
      'Skill.frm/Skill.MYD',
      'string_skill.txt',
      'gayax-content.json',
      'Art.frm/Art.MYD',
      'art.dat',
      'gameplay-engine.js',
      'canonical zoned ELF32',
      'canonical gayax.bin PE32',
    ],
    claimBoundary: 'E99 闭合静态表/调用图/伪码公式与冲突矩阵；不声称运行态执行、在线抓包、逐帧视觉音频或 Web 已消费。',
  },
  evidenceLayers,
  scriptManifest,
  schemaManifest,
  contractManifests: {
    skillDat: skillDatManifest,
    skillArt: skillArtManifest,
  },
  inputArtifacts,
  binaryEvidence: {
    server: serverEvidence,
    client: clientEvidence,
  },
  skillDatSummary: {
    header: skillDat.header,
    recordLayout: skillDat.recordLayout,
    trailingRegion: skillDat.trailingRegion,
    paddingAudit: skillDat.paddingAudit,
    mysql: {
      frmColumnCount: skillMysql.frm.columnCount,
      frmRecordBytes: skillMysql.frm.recordBytes,
      physicalRowCount: skillMysql.physicalRowCount,
      activeRowCount: skillMysql.activeRowCount,
      identityMatchCounts: skillMysql.identityMatchCounts,
    },
    stringSkill: {
      crrlfLines: stringSkill.crrlfLines,
      recordCount: stringSkill.recordCount,
      idRanges: stringSkill.idRanges,
    },
    content: {
      schemaVersion: content.schemaVersion,
      skillDefinitionCount: content.byId.size,
    },
    crossValidation: skillCrossValidation,
  },
  skillArtSummary: {
    definition: {
      columnCount: art.definition.columns.length,
      recordBytes: art.definition.recordLength,
      ioSize: art.definition.ioSize,
      lastColumn: art.definition.columns.at(-1).name,
    },
    physicalRows: art.rows.length,
    stateHistogram: art.stateHistogram,
    styleHistogram: art.styleHistogram,
    activeStyleHistogram: art.activeStyleHistogram,
    styleEnums: derived.styleEnums,
    scribeTypeEnums: derived.scribeTypeEnums,
    scribeTypeHistogram: derived.scribeTypeHistogram,
    clientArtDat: {
      layout: art.clientArt.layout,
      summary: art.clientArt.summary,
      unknownFields: art.clientArt.unknownFields,
    },
    coverage: {
      linkedRows: art.linkedRows.length,
      zeroSkillRows: art.zeroSkillRows.length,
      unknownSkillRows: 0,
      physicallyLinkedSkills: art.physicallyLinked,
      physicallyMissingSkills: art.physicalMissing,
      activeLinkedSkills: art.activeLinked,
      activeMissingSkills: art.activeMissing,
      deletedOnlySkills: art.deletedOnly,
      style0Breakdown,
    },
    style5Profile: skillArtContract.summary.style5Profile,
    passiveSkillSummaries: art.passiveSkillSummaries,
    unrecognizedPassiveEffects: art.unrecognizedPassiveEffects,
    zeroEffectPassiveRows: art.zeroEffectPassiveRows,
    targetSkills: targetSkillEvidence,
    targetAnomalies: derived.targetAnomalies,
  },
  webSummary: {
    sourceFile: webClassification.sourceFile,
    activeIds: webClassification.activeIds,
    categoryIds: webClassification.categoryIds,
    explicitClassificationCount: webClassification.explicitClassificationCount,
    categoryCounts: countBy(
      webClassification.rows.map((row) => row.webCategory),
      ['active', 'passive', 'skill-family', 'unresolved-active', 'system-only', 'unresolved'],
    ),
    conflictGroups: skillMatrix.groups,
  },
  findings,
  residuals,
  statusProposals,
  readonlyBoundary,
  checks: assertionList,
  summary: assertionSummary,
};

const evidenceText = stableJson(evidence);
const evidenceManifest = manifestFor(
  `${outputDirectoryRelative}/evidence.json`,
  evidenceText,
);

const manifest = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e99-skill-dat-contract-manifest-v1',
  evidenceId: ROUND.evidenceId,
  issue: '#46',
  routes,
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  schema: schemaManifest,
  contracts: {
    skillDat: skillDatManifest,
    skillArt: skillArtManifest,
  },
  evidence: evidenceManifest,
  expectedFiles: [
    'evidence.json',
    'manifest.json',
    'schema.json',
    'skill-art-contract.json',
    'skill-dat-contract.json',
  ],
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    unexpectedTopLevelEntriesForbidden: true,
    manifestIncludesSelf: false,
  },
  readonlyBoundary,
};
const manifestText = stableJson(manifest);

const outputTexts = {
  'schema.json': schemaText,
  'skill-dat-contract.json': skillDatText,
  'skill-art-contract.json': skillArtText,
  'evidence.json': evidenceText,
  'manifest.json': manifestText,
};
const outputNames = Object.keys(outputTexts).sort();
const serializedOutputs = Object.fromEntries(
  outputNames.map((fileName) => {
    const buffer = Buffer.from(outputTexts[fileName], 'utf8');
    return [fileName, {
      buffer,
      bytes: buffer.length,
      sha256: sha256(buffer),
    }];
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
  ? fs.readdirSync(outputDirectory, { withFileTypes: true })
    .filter((entry) => !outputNames.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      kind: entry.isDirectory() ? 'directory' : 'file-or-other',
    }))
    .sort((left, right) => left.name.localeCompare(right.name))
  : [];

const categoryEntries = Object.entries(assertionCategories)
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([category, count]) => ({ category, count }));
const outputSummary = Object.fromEntries(
  outputNames.map((fileName) => [
    fileName,
    {
      bytes: serializedOutputs[fileName].bytes,
      sha256: serializedOutputs[fileName].sha256,
    },
  ]),
);

const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  issue: '#46',
  routes,
  status: ROUND.status,
  assertions: {
    total: assertionSummary.total,
    passed: assertionSummary.passed,
    failed: assertionSummary.failed,
    failedChecks: assertionSummary.failedChecks,
    byCategory: categoryEntries,
  },
  readback: {
    checked: outputNames.length,
    matched: outputNames.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    ...outputSummary,
  },
  findings: findings.length,
  residuals: residuals.length,
  statusProposals: statusProposals.length,
};
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

if (failedChecks.length > 0 || readbackMismatches.length > 0 || unexpectedEntries.length > 0) {
  process.exitCode = 1;
}
