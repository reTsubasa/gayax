import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e96-persistence-gm';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const tempServerRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const serverRoot = process.env.GAYAX_E96_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E96_SERVER_ROOT)
  : tempServerRoot;
const writeMode = process.argv.includes('--write');

const round = {
  date: '2026-12-18',
  index: 44,
  evidenceId: 'E96',
  routeId: 'RR-15-U03/U04/U06',
  linkId: 'C79',
  issue: '#41',
};

const assertions = [];

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function byteLength(value) {
  return Buffer.byteLength(value);
}

function lineCount(value) {
  return value.split('\n').length - 1;
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function recordAssertion(id, passed, detail) {
  assertions.push({ id, passed: Boolean(passed), detail });
}

function assert(id, condition, detail) {
  const passed = Boolean(condition);
  recordAssertion(id, passed, detail);
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function readCString(buffer, start) {
  const end = buffer.indexOf(0, start);
  return buffer.subarray(start, end === -1 ? buffer.length : end).toString('latin1');
}

function resolveServerPath(relativePath) {
  const inputPath = path.join(serverRoot, relativePath);
  assert(`input_exists_${relativePath.replaceAll('/', '_')}`, fs.existsSync(inputPath), relativePath);
  return inputPath;
}

const binarySpecs = [
  {
    id: 'zoned',
    role: 'canonical',
    relativePath: 'game/newworld/zoned/zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'gamed',
    role: 'canonical',
    relativePath: 'game/newworld/zoned/gamed',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'accountd',
    role: 'canonical',
    relativePath: 'accountd/account/zoned/accountd',
    logicalPath: 'server/home/accountd/account/zoned/accountd',
    bytes: 745_234,
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  },
  {
    id: 'accountd_alternate_game_build',
    role: 'excluded-alternate-build',
    relativePath: 'game/newworld/zoned/accountd',
    logicalPath: 'server/home/game/newworld/zoned/accountd',
    bytes: 895_056,
    sha256: 'f890f2884c4395e1d498c1b568cae556bb23432e97347e650411634c348a914e',
  },
];

const scriptSpecs = [
  {
    id: 'game_start',
    relativePath: 'game/newworld/zoned/start',
    logicalPath: 'server/home/game/newworld/zoned/start',
    bytes: 803,
    sha256: '7fabf0d033acd2b81ea3c5796ace6166b7482af9b282a340a808ac76696595bf',
    expectedCredentialLikeLineNumbers: [2, 37],
  },
  {
    id: 'game_stop_start',
    relativePath: 'game/newworld/zoned/stop_start',
    logicalPath: 'server/home/game/newworld/zoned/stop_start',
    bytes: 895,
    sha256: 'f3e2e2eec93b28747e5adb9ea0a7be434a21b506863fd3682b0790577221ed97',
    expectedCredentialLikeLineNumbers: [24, 41],
  },
  {
    id: 'accountd_start',
    relativePath: 'accountd/account/zoned/start',
    logicalPath: 'server/home/accountd/account/zoned/start',
    bytes: 511,
    sha256: '221a3b0857e8fc999e64bff1d2ee22c19007525b1ed1fe110d94742e1143cad9',
    expectedCredentialLikeLineNumbers: [2],
  },
];

const dependencySpecs = [
  {
    id: 'e85_registry',
    relativePath: 'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    bytes: 150_222,
    sha256: '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
  },
];

const functionSpecs = {
  zoned: [
    ['request_save_player', 0x0807d358, 54, '6d586052077c70803a878b3b29fc917c9097462f86535b49f1c95d3e4a133d9c'],
    ['request_save_player_basic', 0x0807d390, 62, '32b229dc6b8c61966a96ee47d2718666f757733c3d683744d94e139ff6414616'],
    ['request_save_player_skill', 0x0807d3d0, 62, 'dd2a810a9f3d978c5e7b58bf34e29f94671a094edea1ade81f882825c9187879'],
    ['request_save_player_faction', 0x0807d410, 62, '540b07cb23c7763575ac8ed61b75f28c71a549bf9ec03bd310ce8a0c33600dce'],
    ['request_save_player_spellbook', 0x0807d450, 62, 'e77bed3ecfd3f319c4b7ce38bfa332169caf6e340941f2e3da0113ebcfcd8f46'],
    ['request_save_player_buffing', 0x0807d490, 62, '8c290954675f7218c3b8f4b5a042a4a09e9244da1ff0718f32dfb91320fb31ab'],
    ['request_save_player_item', 0x0807d4d0, 62, '2343787bafae57e361d2218c64e0b8eb714be3c1d1ea0ff86606ccb3f50db1e3'],
    ['request_save_player_shortcut', 0x0807d510, 62, 'e8282fc174c7b0e3a95c2b2b4d410a7e31fd9d8386cd220a32bb08b3ee0507e9'],
    ['request_save_player_recast', 0x0807d550, 64, '38269ebd9f341d09717504f94a325f2082901b2ced502021f14ebdbed7f13243'],
    ['request_save_player_quest', 0x0807d590, 64, '9e6f73ce7e46fa0f33d499b7b26ec8751b1d8d232417f20d16212a6bc4f47e2c'],
    ['request_save_player_money', 0x0807d5d0, 64, '995e7d5d99ad72cc318d73558c5ef6eb683a5fc2e6d4198498c94f50f4b2114a'],
    ['request_save_player_level_exp', 0x0807d610, 64, 'bae2965c475e4495f2440040509f0140e701d1d69420db70654e6989fcc86d8e'],
    ['request_save_player_craftskill', 0x0807d650, 64, '3527ae489509c92c4037c9fa70086938066ed0a67ee08a6644e1e411629b2e84'],
    ['request_save_player_craftart', 0x0807d690, 64, 'ae543f6fb873652fdc7f59e908f7c4397214a42d02d375c76860e7c9ad27e531'],
    ['request_save_player_name', 0x0807d6d0, 64, 'bd5eaec43b65a1f072c539f06fb0901538ff3290a83264006be5e696f9f3a7ba'],
    ['save_player', 0x0807d710, 937, 'b5600e515a2b3303a1df7c30542ef53f2e5c03759b720219567bfd0a1e400b41'],
    ['save_both_players', 0x0807dabc, 960, '82d1c6a145f365d751993cb7313ce5cb518eff456e9fe3133e30038a5902d338'],
    ['read_player', 0x080789e8, 270, '27c3af028007eb22a0f8b57193dafdf56bbf618c91475965f49f701c02ca61c1'],
    ['ready_save_player', 0x0808624c, 501, '2b23f1e2dd0e0f81989c98757d9ef5330fbd91045aef20a2292a8d3b4d5fea28'],
    ['spawn_goto_zone', 0x080e60c0, 612, 'b469d881538c34c6b725d5983978baab6546f94fe391a8df1f1ad3477058e065'],
    ['real_disconnect', 0x0806c8d4, 451, 'ec3dd728b54acd1d48e435d24ec685d95418e20789b31dbd2a16e6a1acbe5185'],
    ['save_all_player', 0x0807d1c8, 399, 'd9b57e52fec53734ad5b5b910d5c4d73f5142b49e903301641269dc01bff94db'],
    ['perform_autosave', 0x08062db0, 449, '4fedafbe4852cf4865dedf2f95bcb088116ce97fb67cb24375ecdce5b770777f'],
    ['tick_update', 0x08062868, 1350, '7c562bbdb374ec479b24c0c98ecda49aaecd24698f52420a0fabbefc9c31d701'],
    ['begin_transaction', 0x0804d70c, 87, 'aec1a96613b3e58826de8f307b2dd0fa3150f85bf28b1d75715579c96c02cbee'],
    ['rollback_transaction', 0x0804d764, 103, '47916791951fed203ba8e4df32074cf81cb6d29dc7cc53068709fe69e2b0c768'],
    ['commit_transaction', 0x0804d7cc, 103, 'c734707603332885ddb61d8f0a07c9ca854bfe7bc5b64fe84a7c9af42ac98c25'],
    ['create_newchar', 0x0804ebb0, 2150, 'fdacdd6d98b2811f9e942907701a84c1dced988186c8748962b8ac1337b31398'],
    ['delete_char', 0x0805045c, 1424, '65fedb9a507a26278158fe7a2f4fbb75409ace4841d394d3fbd73b225ec87fa8'],
    ['save_player_corpse', 0x08082394, 108, 'fd3396f165b253624dd06bb23a044565a3958474b38b2949f42cb49f86900aba'],
    ['DoUpGMMode', 0x08074480, 131, '18d1251b15a4a1eb5b930efbed8ad325235f1fb5c5455a6ab7f0a18c9d62d85a'],
    ['DoUpGmCmdNumber', 0x080745b4, 351, '2a600f2bb19f98da1b40917f94e43fa51a08fd176bf68b76b10604d3d131eece'],
    ['DoUpGmCmdString', 0x08074b84, 245, 'bd1470e68ae0a9d93fc12669ca56a7b504e229e14c0e3fba7f02f949da59bfdf'],
    ['DoUpGmCmdString97', 0x08074c7c, 193, '3a48bd85c1c6dc6f74a2ecd1fd052c4adeec62a61b4a6aeafd18e1d5bbdca81d'],
    ['DoUpReportProcess', 0x08075c6c, 736, '9e592079db64b87de04f3be297756a253c430e76b16feae7ea88ffe720ae9fe7'],
    ['DoUpChangeVector', 0x080b743c, 1428, '377ec9dd067cd88e89d0c7eb6c4300b7016ad7b026b984b5c2bd9aa9675c4933'],
    ['check_hackmoduel_in_table', 0x0805587c, 267, '18fd874841bb1492efa67a56217c3007be494ed652dffad583bc01ebaf79c412'],
    ['count_hackmodule_table', 0x08055988, 246, '4a109892d8a85278c5c009c58315d29ccab9793cc2c47479c18f027a44786c63'],
    ['read_hackmodule_table', 0x08055a80, 457, '456726f7b1df3b85480a9c403158abdd136088f19c7d72e2ddd2df78bd14e0ae'],
    ['DoUpDisconnect', 0x0806ca98, 158, 'a09d2f5b206626c6bbaf9dfd02e64dca19891d0230c648fa518b0cc4bda74195'],
    ['send_hackuser_info', 0x08075bec, 67, 'ca710b2147db08f7d27cca73188915666a397877f77a27b705f0a68167361c7d'],
    ['send_hackuser_info_by_disconnect', 0x08075c30, 59, '48124082dd7bc1fe14ced8081039162ef6018e0d1feb7eb8af38145849fb8d5c'],
    ['GDoUpReportProcessList', 0x080760ac, 152, 'c6124e851a7fcbea6f65d166266ef38c5b74575fcb43b52c16ce3849956519e7'],
    ['GDoReportProcess', 0x0807623c, 245, '517d04fc077f3634247240c8cf5da871ebeca9ec8592865059e2a648efdb3ed9'],
    ['GDoUpRequestInfo', 0x08075a48, 141, 'acc9ec9569d691fa1da3537d89bbcc4b7853aabba8c38a9c616995afbb69b901'],
    ['db_log', 0x08119a9c, 195, 'a2cc03e8484a3e9f85d0680ad2f1595dbc338524c4ec101294a2ccb67b7e64a4'],
  ],
  gamed: [
    ['DoUpEnterZone', 0x08051134, 3097, '619c4ef627e6b6386b780c8dbe5a5ad6ebb23868173dcbeacd5b1460fc77f524'],
    ['DoUpLeaveZone', 0x08051d50, 338, '3aed2da8b94345b40e84a4546cb23e11895385d556940b694030f2a7d346941c'],
    ['move_uid_to_zone', 0x080573f8, 351, '6d221ce0f9cbfe2f93039b84ea10235e8d3759f1f379acb321368f3b8181a4dd'],
    ['move_char_to_zone', 0x08057558, 351, '108b44a74994e1fe6e75e5abfe7c4d76feaf665d25b2bb8531c354eb46164b17'],
    ['del_expired_char', 0x080576b8, 743, 'bc3c3434b82f5f12a1e8e2ec4663e5e91673237c236ff5141b746a51cbfc6532'],
    ['DoUpDisconnect', 0x08050c34, 250, 'd5d00bdf84e840868dd490aa65c1e6968e0d5941e8e516fcd666a9ab928a609d'],
    ['begin_transaction', 0x0805f7b8, 91, '941f0572b796044b96a482250abd0f0d3585e4bfd6a6c0ea1544252e6f5e2327'],
    ['rollback_transaction', 0x0805f814, 107, '106046046ef34cf0cd1bf57762341891c3968db8c90d23d53b61b3929d861a70'],
    ['commit_transaction', 0x0805f880, 107, '083fc2a4423dae00c20f8373863f0259cf786f19c4377c0c78ac1cd03b392069'],
    ['gm_punish_char', 0x0805a650, 417, '5f5da8f6125fb53950fda3252ce0d2c6a12ad2bcca5e49f941f20e0dc600cac7'],
    ['gm_relieve_char', 0x0805a974, 453, '962691b42df123587915a858b693bb6fa575f1c02b646a9bf12026514fd032a9'],
    ['gm_move_char', 0x0805acc0, 429, '52c5433bb36db87df2389edcff6338599a25d39de74afe83bd62f3c62569425e'],
    ['DoUpGMCmd', 0x0805b914, 311, 'd260f2a2107def503f56ba41a1022b9dac92a3a681fc74cd6bdc84c49dad8ac0'],
    ['DoUpGMCmd97', 0x0805ba4c, 383, '96d8d22c07ae5792bed576003fb3762820bb3dcfa19f16414bcde1824fe2c432'],
    ['set_user_banned', 0x08061684, 144, 'f9ec20e849bcd1d61e14636db35c43c27e35beed4d3135422a0222a018336b41'],
    ['clear_user_banned', 0x08061714, 141, '9f8f2a49e68f68259e26f8b1116bef183984a4553e971ccf699dac268d6f21c6'],
    ['db_log', 0x08066468, 203, '09bd422ae97cf0fbb3e3546438051824932c1e711641e4697abadb8193bb12eb'],
    ['DoUpRequestInfo', 0x08050ec8, 620, '6ce0e9e9322d92b7c73d0848e142b8cda9151976085e1d1d4523c4e2c75f7537'],
    ['DoUpReportProcess', 0x08055edc, 237, 'bfb1566ecb976946ab79274bdb5c811c3d223fc7e727ca9659a3034c4aa75c38'],
  ],
  accountd: [
    ['DoUpLogin', 0x0804c174, 1791, '409be132ee5f3990788cfe82819bc66f5deea7734fec30af276069a45f216893'],
    ['read_account', 0x08050410, 878, '53debf4171654ab6418893112ed0fa4c77f40403769875169ca80ad1bb9a0ce2'],
    ['set_is_using', 0x080509d0, 402, '768a7c0caeb376aef8ebc8ad905c97a6d4c00034ac9532b562236f2753b945f9'],
    ['clear_is_using', 0x08050b64, 120, '6d210a1861ae676dcf08cb8d50f69d04c95628eef2399f6cf00cd243a3e7b49f'],
    ['DoUpDisconnect', 0x0804bbb0, 259, '18dc4d3d9b9dc0fdb7c206c7f918e9f1e431c8cf42987efcfcdf48cc88a19774'],
    ['set_user_banned', 0x08050c44, 101, '47a2ad4f4280a194b1c7d75024257d50c17927da582cb0f66405a15fa22a44a6'],
    ['clear_user_banned', 0x08050bdc, 101, 'eae8138b6efcddef598adfc504e96467478a9c9e5f7f764d02f70df0f04fdc13'],
    ['nwlog', 0x0804e120, 268, 'c8e43dcee54b7a10c653a79f261f0a5b9517509a444ebea67beb793f750ea691'],
  ],
};

function parseElf(buffer, id) {
  assert(`${id}_elf_magic`, buffer.subarray(0, 4).toString('hex') === '7f454c46', 'ELF magic');
  assert(
    `${id}_elf32_le_x86`,
    buffer.readUInt8(4) === 1 && buffer.readUInt8(5) === 1 && buffer.readUInt16LE(18) === 3,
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
      name: '',
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    section.name = readCString(buffer, sectionNameTable.fileOffset + section.nameOffset);
  }

  const symbolTable = sections.find((section) => section.name === '.symtab');
  assert(`${id}_symtab_present`, Boolean(symbolTable), '.symtab');
  const symbolStringTable = sections[symbolTable.link];
  const allSymbols = [];
  for (
    let offset = symbolTable.fileOffset;
    offset < symbolTable.fileOffset + symbolTable.size;
    offset += symbolTable.entrySize
  ) {
    const nameOffset = buffer.readUInt32LE(offset);
    const name = readCString(buffer, symbolStringTable.fileOffset + nameOffset);
    const address = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    const info = buffer.readUInt8(offset + 12);
    const sectionIndex = buffer.readUInt16LE(offset + 14);
    if ((info & 0x0f) === 2 && name && address > 0) {
      allSymbols.push({ name, address, size, sectionIndex });
    }
  }

  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) =>
        address >= candidate.virtualAddress &&
        address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + (address - segment.virtualAddress) : -1;
  }

  function fileOffsetToVirtualAddress(offset) {
    const segment = segments.find(
      (candidate) =>
        offset >= candidate.fileOffset && offset < candidate.fileOffset + candidate.fileSize,
    );
    return segment ? segment.virtualAddress + (offset - segment.fileOffset) : -1;
  }

  function readVirtual(address, size) {
    const offset = virtualToFileOffset(address);
    assert(
      `${id}_virtual_read_${hex(address)}`,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }

  const definedSymbols = allSymbols.filter((symbol) => symbol.sectionIndex !== 0 && symbol.size > 0);
  const callableByAddress = new Map();
  for (const symbol of allSymbols) {
    callableByAddress.set(symbol.address, [
      ...(callableByAddress.get(symbol.address) || []),
      symbol.name,
    ]);
  }
  for (const [address, names] of callableByAddress) {
    callableByAddress.set(address, [...new Set(names)].sort());
  }

  const textSection = sections.find((section) => section.name === '.text');
  assert(`${id}_text_present`, Boolean(textSection), '.text');

  function definedSymbolsByName(name) {
    return definedSymbols.filter((symbol) => symbol.name === name);
  }

  function symbolByName(name) {
    const matches = definedSymbolsByName(name);
    assert(`${id}_symbol_${name}_unique`, matches.length === 1, `${matches.length} matches`);
    return matches[0];
  }

  function symbolExists(name) {
    return allSymbols.some((symbol) => symbol.name === name);
  }

  function stringInstances(needle) {
    const encoded = Buffer.from(needle, 'latin1');
    const instances = [];
    let offset = 0;
    while ((offset = buffer.indexOf(encoded, offset)) !== -1) {
      const after = offset + encoded.length;
      if (after < buffer.length && buffer[after] === 0) {
        instances.push({
          address: fileOffsetToVirtualAddress(offset),
          offset,
          value: readCString(buffer, offset),
        });
      }
      offset += 1;
    }
    return instances;
  }

  function requireString(needle) {
    const instances = stringInstances(needle).filter((instance) => instance.address > 0);
    assert(`${id}_string_exists_${sha256(needle).slice(0, 10)}`, instances.length > 0, needle);
    return instances;
  }

  return {
    id,
    buffer,
    segments,
    sections,
    textSection,
    allSymbols,
    definedSymbols,
    callableByAddress,
    virtualToFileOffset,
    fileOffsetToVirtualAddress,
    readVirtual,
    definedSymbolsByName,
    symbolByName,
    symbolExists,
    stringInstances,
    requireString,
  };
}

function scanDirectCalls(elf, span) {
  const calls = [];
  for (let offset = 0; offset + 5 <= span.bytes.length; offset += 1) {
    if (span.bytes[offset] !== 0xe8) continue;
    const site = span.address + offset;
    const target = (site + 5 + span.bytes.readInt32LE(offset + 1)) >>> 0;
    const names = elf.callableByAddress.get(target);
    if (!names) continue;
    calls.push({ offset, site: hex(site), target: hex(target), names });
  }
  return calls;
}

function countCallTargetsInText(elf, targetAddress) {
  const { buffer } = elf;
  const text = elf.textSection;
  const sites = [];
  for (let index = 0; index + 5 <= text.size; index += 1) {
    const fileOffset = text.fileOffset + index;
    if (buffer[fileOffset] !== 0xe8) continue;
    const site = text.address + index;
    const target = (site + 5 + buffer.readInt32LE(fileOffset + 1)) >>> 0;
    if (target === targetAddress) sites.push(site);
  }
  return sites;
}

function callTargetName(call, wantedName) {
  return call.names.includes(wantedName) ? wantedName : null;
}

function findCallName(call, allowedNames) {
  return allowedNames.find((name) => call.names.includes(name)) || null;
}

function directCallers(elf, targetAddress) {
  const byFunction = new Map();
  for (const symbol of elf.definedSymbols) {
    if (
      symbol.address < elf.textSection.address ||
      symbol.address + symbol.size > elf.textSection.address + elf.textSection.size
    ) {
      continue;
    }
    const offset = elf.virtualToFileOffset(symbol.address);
    if (offset < 0) continue;
    const bytes = elf.buffer.subarray(offset, offset + symbol.size);
    const sites = [];
    for (let index = 0; index + 5 <= bytes.length; index += 1) {
      if (bytes[index] !== 0xe8) continue;
      const site = symbol.address + index;
      const target = (site + 5 + bytes.readInt32LE(index + 1)) >>> 0;
      if (target === targetAddress) sites.push(site);
    }
    if (sites.length > 0) {
      const current = byFunction.get(symbol.name) || [];
      byFunction.set(symbol.name, [...current, ...sites]);
    }
  }
  return [...byFunction.entries()]
    .map(([name, sites]) => ({ name, sites: sites.sort((a, b) => a - b) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function findPatternOffsets(span, hexPattern) {
  const pattern = Buffer.from(hexPattern.replaceAll(' ', ''), 'hex');
  const offsets = [];
  for (let index = 0; index + pattern.length <= span.bytes.length; index += 1) {
    if (span.bytes.subarray(index, index + pattern.length).equals(pattern)) offsets.push(index);
  }
  return offsets;
}

function requirePattern(span, pattern, id, expectedCount = null) {
  const offsets = findPatternOffsets(span, pattern);
  if (expectedCount === null) {
    assert(id, offsets.length > 0, `${span.name}:${pattern}`);
  } else {
    assert(id, offsets.length === expectedCount, `${span.name}:${pattern} count=${offsets.length}`);
  }
  return offsets;
}

function isReferencedBySpan(span, stringInstances) {
  return stringInstances.some((instance) => {
    const encodedAddress = Buffer.alloc(4);
    encodedAddress.writeUInt32LE(instance.address);
    return span.bytes.includes(encodedAddress);
  });
}

function loadInputs() {
  const binaries = new Map();
  const binaryRecords = [];
  for (const spec of binarySpecs) {
    const inputPath = resolveServerPath(spec.relativePath);
    const data = fs.readFileSync(inputPath);
    assert(`${spec.id}_bytes`, data.length === spec.bytes, `${data.length} == ${spec.bytes}`);
    assert(`${spec.id}_sha256`, sha256(data) === spec.sha256, spec.sha256);
    const record = {
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      sha256: spec.sha256,
    };
    binaryRecords.push(record);
    if (spec.role === 'canonical') {
      binaries.set(spec.id, parseElf(data, spec.id));
    }
  }

  assert(
    'accountd_builds_distinct',
    binaries.get('accountd').buffer.length !==
      fs.readFileSync(path.join(serverRoot, 'game/newworld/zoned/accountd')).length &&
      binarySpecs.find((spec) => spec.id === 'accountd').sha256 !==
        binarySpecs.find((spec) => spec.id === 'accountd_alternate_game_build').sha256,
    'canonical accountd and game/newworld/zoned/accountd are distinct builds',
  );

  const credentialMatches = /(mysql|mysqldump|password|passwd|(^|\s)-p[^\s]|user\s*=|password\s*=)/i;
  const scriptRecords = [];
  for (const spec of scriptSpecs) {
    const inputPath = resolveServerPath(spec.relativePath);
    const data = fs.readFileSync(inputPath);
    assert(`${spec.id}_bytes`, data.length === spec.bytes, `${data.length} == ${spec.bytes}`);
    assert(`${spec.id}_sha256`, sha256(data) === spec.sha256, spec.sha256);
    const lines = data.toString('latin1').split('\n');
    const credentialLikeLineNumbers = [];
    for (let index = 0; index < lines.length; index += 1) {
      if (credentialMatches.test(lines[index])) credentialLikeLineNumbers.push(index + 1);
    }
    assert(
      `${spec.id}_credential_line_numbers`,
      JSON.stringify(credentialLikeLineNumbers) ===
        JSON.stringify(spec.expectedCredentialLikeLineNumbers),
      `redacted line indices ${credentialLikeLineNumbers.join(',')}`,
    );
    scriptRecords.push({
      id: spec.id,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      sha256: spec.sha256,
      credentialLikeLineCount: credentialLikeLineNumbers.length,
      credentialLikeLineNumbers,
      contentRedacted: true,
    });
  }

  const dependencies = {};
  for (const spec of dependencySpecs) {
    const inputPath = path.join(projectRoot, spec.relativePath);
    assert(`${spec.id}_exists`, fs.existsSync(inputPath), spec.relativePath);
    const data = fs.readFileSync(inputPath);
    assert(`${spec.id}_bytes`, data.length === spec.bytes, `${data.length} == ${spec.bytes}`);
    assert(`${spec.id}_sha256`, sha256(data) === spec.sha256, spec.sha256);
    dependencies[spec.id] = JSON.parse(data.toString('utf8'));
  }

  return { binaries, binaryRecords, scriptRecords, dependencies };
}

function verifyFunctions(binaries) {
  const functions = {};
  for (const [processId, specs] of Object.entries(functionSpecs)) {
    const elf = binaries.get(processId);
    functions[processId] = {};
    for (const [name, address, size, expectedSha256] of specs) {
      const symbol = elf.symbolByName(name);
      assert(`${processId}_${name}_address`, symbol.address === address, hex(symbol.address));
      assert(`${processId}_${name}_size`, symbol.size === size, String(symbol.size));
      const offset = elf.virtualToFileOffset(symbol.address);
      assert(`${processId}_${name}_mapped`, offset >= 0, String(offset));
      const bytes = elf.buffer.subarray(offset, offset + size);
      const actualSha256 = sha256(bytes);
      assert(`${processId}_${name}_span_sha256`, actualSha256 === expectedSha256, actualSha256);
      const calls = scanDirectCalls(elf, { address, bytes });
      functions[processId][name] = {
        process: processId,
        name,
        address,
        addressHex: hex(address),
        size,
        spanSha256: actualSha256,
        entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
        bytes,
        calls,
      };
    }
  }
  return functions;
}

function callsByNames(fn, allowedNames) {
  return fn.calls
    .map((call) => {
      const name = findCallName(call, allowedNames);
      return name ? { offset: call.offset, name, site: call.site, target: call.target } : null;
    })
    .filter(Boolean);
}

function callsTo(fn, name) {
  return fn.calls.filter((call) => call.names.includes(name));
}

function exactCallsTo(fn, name) {
  return callsTo(fn, name).map((call) => ({ offset: call.offset, site: call.site }));
}

function sequenceEquals(entries, expected) {
  return (
    entries.length === expected.length &&
    entries.every((entry, index) => entry.name === expected[index])
  );
}

function sortedNumbers(values) {
  return [...values].sort((left, right) => left - right);
}

function parseDirtyMask(fn) {
  if (fn.name === 'request_save_player') {
    requirePattern(fn, 'c780b8f30000ffffffff', `${fn.process}_${fn.name}_all_bits`);
    requirePattern(fn, '83b8bcf30000007510', `${fn.process}_${fn.name}_pulse_gate`);
    requirePattern(
      fn,
      '89c28b45088990bcf30000',
      `${fn.process}_${fn.name}_pulse_store`,
    );
    assert(
      `${fn.process}_${fn.name}_pulse_call`,
      callsTo(fn, 'get_current_pulse').length === 1,
      String(callsTo(fn, 'get_current_pulse').length),
    );
    return { mask: 0xffffffff, instructionHex: 'c780b8f30000ffffffff' };
  }
  const anchor = Buffer.from('8b80b8f30000', 'hex');
  const anchorOffset = fn.bytes.indexOf(anchor);
  assert(`${fn.process}_${fn.name}_dirty_anchor`, anchorOffset >= 0, '8b80b8f30000');
  const operand = fn.bytes.subarray(anchorOffset + anchor.length, anchorOffset + anchor.length + 6);
  let mask = null;
  let instructionHex = null;
  if (operand[0] === 0x83 && operand[1] === 0xc8) {
    mask = operand[2];
    instructionHex = operand.subarray(0, 3).toString('hex');
  } else if (operand[0] === 0x0d) {
    mask = operand.readUInt32LE(1);
    instructionHex = operand.subarray(0, 5).toString('hex');
  }
  assert(
    `${fn.process}_${fn.name}_dirty_mask_parse`,
    mask !== null,
    instructionHex || operand.toString('hex'),
  );
  requirePattern(fn, '83b8bcf30000007510', `${fn.process}_${fn.name}_pulse_gate`);
  requirePattern(
    fn,
    '89c28b45088990bcf30000',
    `${fn.process}_${fn.name}_pulse_store`,
  );
  assert(
    `${fn.process}_${fn.name}_pulse_call`,
    callsTo(fn, 'get_current_pulse').length === 1,
    String(callsTo(fn, 'get_current_pulse').length),
  );
  return { mask, instructionHex };
}

function buildFixtures() {
  const saveOrder = [
    'save_player_money',
    'save_player_level_exp',
    'save_player_craftskill',
    'save_player_craftart',
    'save_player_name',
    'save_player_basic',
    'save_player_skill',
    'save_player_faction',
    'save_player_spellbook',
    'save_player_buffing',
    'save_player_item',
    'save_player_shortcut',
    'save_player_recast',
    'save_player_quest',
  ];
  const dirtyBits = {
    basic: 0x1,
    skill: 0x2,
    faction: 0x4,
    spellbook: 0x8,
    buffing: 0x10,
    item: 0x20,
    shortcut: 0x40,
    recast: 0x80,
    quest: 0x100,
    money: 0x200,
    level_exp: 0x400,
    craftskill: 0x800,
    craftart: 0x1000,
    name: 0x2000,
  };
  const dirtyAll = Object.values(dirtyBits).reduce((sum, bit) => sum | bit, 0);

  const dirtyFixture = { syntheticOnly: true, case: 'dirty-mask-and-pulse' };
  let dirty = 0;
  let dirtyPulse = 0;
  const request = (bit, pulse) => {
    dirty |= bit;
    if (dirtyPulse === 0) dirtyPulse = pulse;
  };
  for (const bit of Object.values(dirtyBits)) request(bit, 100);
  request(0, 250);
  dirtyFixture.dirtyMask = dirty;
  dirtyFixture.dirtyPulse = dirtyPulse;
  dirtyFixture.allBitsSet = dirty === dirtyAll;
  dirtyFixture.pulsePinnedAtFirstDirtyRequest = dirtyPulse === 100;

  const saveModel = ({
    oldDirty,
    spawnStatus,
    spawnPresent = true,
    sessionPresent = true,
    failStep = null,
    commitResult = true,
    rearmStatuses = [2, 5],
  }) => {
    const trace = [];
    let currentDirty = oldDirty;
    for (const step of saveOrder) {
      if ((currentDirty & dirtyBitsByName[step]) === 0) continue;
      trace.push(step);
      if (step === failStep) {
        trace.push('rollback_transaction');
        return { trace, result: 0, dirtyAfter: currentDirty, pulseAfter: 123, committed: false };
      }
    }
    currentDirty = 0;
    trace.push('commit_transaction');
    if (!commitResult) trace.push('commit-result-ignored');
    const rearm =
      (oldDirty & 0x20) !== 0 &&
      sessionPresent &&
      spawnPresent &&
      rearmStatuses.includes(spawnStatus);
    const pulseAfter = rearm ? 123 : 0;
    if (rearm) currentDirty |= 0x20;
    return { trace, result: 1, dirtyAfter: currentDirty, pulseAfter, committed: commitResult };
  };
  const dirtyBitsByName = {
    save_player_money: 0x200,
    save_player_level_exp: 0x400,
    save_player_craftskill: 0x800,
    save_player_craftart: 0x1000,
    save_player_name: 0x2000,
    save_player_basic: 0x1,
    save_player_skill: 0x2,
    save_player_faction: 0x4,
    save_player_spellbook: 0x8,
    save_player_buffing: 0x10,
    save_player_item: 0x20,
    save_player_shortcut: 0x40,
    save_player_recast: 0x80,
    save_player_quest: 0x100,
  };
  const saveFixture = {
    syntheticOnly: true,
    case: 'save-failure-and-commit-result',
    success: saveModel({ oldDirty: dirtyAll, spawnStatus: 0 }),
    itemRearmStatus2: saveModel({ oldDirty: 0x20, spawnStatus: 2 }),
    itemRearmStatus5: saveModel({ oldDirty: 0x20, spawnStatus: 5 }),
    itemNoRearmStatus1: saveModel({ oldDirty: 0x20, spawnStatus: 1 }),
    saveBothRearmStatus2: saveModel({ oldDirty: 0x20, spawnStatus: 2, rearmStatuses: [2] }),
    saveBothNoRearmStatus5: saveModel({ oldDirty: 0x20, spawnStatus: 5, rearmStatuses: [2] }),
    failureAtItem: saveModel({ oldDirty: dirtyAll, spawnStatus: 0, failStep: 'save_player_item' }),
    commitFailureDefect: saveModel({
      oldDirty: 0x1,
      spawnStatus: 0,
      commitResult: false,
    }),
  };

  const newCharFixture = {
    syntheticOnly: true,
    case: 'create-newchar-transaction-gaps',
    paths: [
      { path: 'initial-select-query-error', rollbackCalled: false, returnValue: 0, transactionLeftOpen: true },
      { path: 'initial-select-result-error', rollbackCalled: false, returnValue: 0, transactionLeftOpen: true },
      { path: 'duplicate-name', rollbackCalled: false, returnValue: 0, transactionLeftOpen: true },
      { path: 'ichar-insert-query-error', rollbackCalled: false, returnValue: 0, transactionLeftOpen: true },
      { path: 'ichar-select-query-error', rollbackCalled: true, returnValue: 0, transactionLeftOpen: false },
      { path: 'four-child-table-insert-error', rollbackCalled: true, returnValue: 0, transactionLeftOpen: false },
      { path: 'commit-query-error', rollbackCalled: false, returnValue: 1, transactionLeftOpen: 'unknown-commit-result-ignored' },
      { path: 'ichar-insert-store-result-nonnull', staticAnomaly: 'mysql_free_result appears twice on same result path', returnValue: 'continue' },
    ],
  };

  function crossZoneFixture() {
    const zones = Array.from({ length: 600 }, () => new Map());
    const using = new Set();
    let charCount = 0;
    function enter(zone, uid, charId) {
      const existing = zones.flatMap((map, zoneIndex) => [...map.values()].map((entry) => ({ zoneIndex, ...entry }))).find((entry) => entry.uid === uid);
      if (!existing) {
        zones[zone].set(uid, { uid, charId, isLeft: false, pulseToDelete: 0 });
        charCount += 1;
        using.add(uid);
        return 'added';
      }
      if (existing.charId !== 0 && existing.charId !== charId) return 'rejected-duplicate-uid-char-mismatch';
      zones[existing.zoneIndex].delete(uid);
      zones[zone].set(uid, { ...existing, charId, isLeft: false, pulseToDelete: 0 });
      return 'moved';
    }
    function leave(zone, uid, delayed, pulse) {
      const entry = zones[zone].get(uid);
      if (!entry) return 'not-found';
      if (!delayed) {
        zones[zone].delete(uid);
        using.delete(uid);
        charCount -= 1;
        return 'deleted-immediate';
      }
      entry.isLeft = true;
      entry.pulseToDelete = pulse + 300;
      return 'marked-left';
    }
    function tick(pulse) {
      let expired = 0;
      for (const map of zones) {
        for (const [uid, entry] of map.entries()) {
          if (entry.isLeft && entry.pulseToDelete < pulse) {
            map.delete(uid);
            using.delete(uid);
            charCount -= 1;
            expired += 1;
          }
        }
      }
      return expired;
    }
    const initialEnter = enter(7, 9001, 7001);
    const duplicateRejected = enter(7, 9001, 7002);
    const moved = enter(8, 9001, 7001);
    const delayed = leave(8, 9001, true, 1000);
    const beforeDue = tick(1300);
    const atDue = tick(1301);
    const immediate = enter(9, 9002, 7003);
    const deletedImmediate = leave(9, 9002, false, 2000);
    return {
      syntheticOnly: true,
      case: 'cross-zone-duplicate-delay-timeout',
      initialEnter,
      duplicateRejected,
      moved,
      delayed,
      beforeDue,
      atDue,
      immediate,
      deletedImmediate,
      usingAfter: [...using].sort(),
      charCountAfter: charCount,
      leasePresent: false,
      fencingPresent: false,
      idempotencyKeyPresent: false,
    };
  }

  const gmAuthMatrix = {
    syntheticOnly: true,
    case: 'gm-authorization-matrix',
    selfModeSet: [
      { selfLevel: 0, requestLevel: 0, allowed: false, reason: 'requires non-zero gm flag' },
      { selfLevel: 3, requestLevel: 0, allowed: true, reason: 'request level 0 allowed' },
      { selfLevel: 3, requestLevel: 3, allowed: true, reason: 'same level allowed' },
      { selfLevel: 3, requestLevel: 7, allowed: false, reason: 'elevation rejected' },
    ],
    numberCommands: [
      { selfLevel: 0, command: '0x597', allowed: false },
      { selfLevel: 1, command: '0x597', allowed: true },
      { selfLevel: 6, command: '0x598', allowed: false },
      { selfLevel: 7, command: '0x598', allowed: true },
      { selfLevel: 1, command: '0x59b', allowed: true },
      { selfLevel: 1, command: '0x59c', allowed: true },
      { selfLevel: 1, command: '0x5a3', allowed: true },
    ],
    stringCommands: [
      { selfLevel: 0, allowed: false },
      { selfLevel: 1, allowed: true },
    ],
    gamedDispatchTrustBoundary:
      'gamed DoUpGMCmd/DoUpGMCmd97 locate the actor by charId with find_char_in_zone and contain no local player+0x96 GM-flag check.',
  };

  const banMatrix = {
    syntheticOnly: true,
    case: 'gm-ban-online-offline',
    rows: [
      { targetOnline: true, days: 3, punishResult: 1, dbStatus: 'banned', forcedDisconnect: 2 },
      { targetOnline: false, days: 3, punishResult: 1, dbStatus: 'banned', forcedDisconnect: null },
      { targetOnline: false, days: 0, punishResult: 0, dbStatus: 'unchanged', forcedDisconnect: null },
      { targetOnline: true, relieveResult: 0, dbStatus: 'unchanged' },
      { targetOnline: false, relieveResult: 1, dbStatus: 'normal' },
      { targetOnline: false, moveResult: 1, action: 'update_char_location' },
      { targetOnline: true, moveResult: 1, action: 'DoGMCmd mode 3' },
    ],
    auditBinding: {
      recordedFields: ['gmCharId', 'targetName', 'days-or-action'],
      missingFields: ['requestId', 'sourceIp', 'structuredResultCode', 'tamperEvidentHash'],
      dbAffectedRowsChecked: false,
      transactionWrapped: false,
    },
  };

  const antiCheatMatrix = {
    syntheticOnly: true,
    case: 'anticheat-and-report-matrix',
    speedHack: [
      { deltaPulse: 499, log: true, rejectOrDisconnect: false },
      { deltaPulse: 500, log: false, rejectOrDisconnect: false },
      { deltaPulse: 1500, log: false, rejectOrDisconnect: false },
      { deltaPulse: 1501, log: true, rejectOrDisconnect: false },
    ],
    reportModes: [
      {
        mode: 0,
        matchedModule: true,
        zonedOutput: 'send 0xa084 mode 0xb flag=1',
        gamedMode: '0xb',
        gamedAction: 'system message; forced disconnect only when packet flag != 0',
      },
      {
        mode: 0,
        matchedModule: false,
        zonedOutput: 'send 0xa084 mode 0xb flag=0',
        gamedMode: '0xb',
        gamedAction: 'system message; forced disconnect only when packet flag != 0',
      },
      {
        mode: 1,
        matchedModule: 'not-evaluated',
        zonedOutput: 'send 0xa084 mode 0xc flag=0',
        gamedMode: '0xc',
        gamedAction: 'system message and log only; no direct forced disconnect',
      },
      {
        mode: 2,
        matchedModule: 'not-evaluated',
        zonedOutput: 'route report via 0xa08e',
        gamedMode: '0xa08e handler forwards via DoReportProcess/0xa08f',
        gamedAction: 'route to requested GM session when present',
      },
    ],
    trustBoundary:
      'Client supplies module names and report mode; module-name hit is checked against HackModuleList, but absence of a hit does not prove a clean process.',
  };

  const sqlLogFixture = {
    syntheticOnly: true,
    case: 'sql-log-boundary-and-redaction',
    inputs: {
      syntheticLogin: "fixture' OR '1'='1",
      syntheticPassword: 'SYNTHETIC_PASSWORD_VALUE',
    },
    originalLoginQueryShape:
      "select ... from Account where login='<syntheticLogin>'",
    rawInterpolationAllowsQuoteBreakout: true,
    plaintextPasswordLogShape:
      'DoUpLogin(...): user(age ...):<syntheticLogin> password:<syntheticPassword> from <ip>',
    targetParameterizedQueryPreservesLiteral: true,
    targetLogRedaction: {
      password: '[REDACTED]',
      login: 'synth***in',
    },
  };

  return {
    schemaVersion: 1,
    round,
    notice:
      'Every entry in this file is a synthetic acceptance fixture. None was executed against the original service or represents original runtime behavior.',
    dirtyFixture,
    saveFixture,
    newCharFixture,
    crossZoneFixture: crossZoneFixture(),
    gmAuthMatrix,
    banMatrix,
    antiCheatMatrix,
    sqlLogFixture,
  };
}

function main() {
  const { binaries, binaryRecords, scriptRecords, dependencies } = loadInputs();
  const zoned = binaries.get('zoned');
  const gamed = binaries.get('gamed');
  const accountd = binaries.get('accountd');
  const registry = dependencies.e85_registry;

  const functions = verifyFunctions(binaries);
  const z = functions.zoned;
  const g = functions.gamed;
  const a = functions.accountd;

  assert(
    'e85_registered_opcode_baseline',
    registry.processes.accountd.registered.length === 4 &&
      registry.processes.gamed.registered.length === 60 &&
      registry.processes.zoned.registered.length === 231,
    `${registry.processes.accountd.registered.length}/${registry.processes.gamed.registered.length}/${registry.processes.zoned.registered.length}`,
  );

  const registryChecks = [
    ['accountd', '0x8022', 'DoUpLogin'],
    ['gamed', '0xa003', 'DoUpEnterZone'],
    ['gamed', '0xa004', 'DoUpLeaveZone'],
    ['gamed', '0xa061', 'DoUpGMCmd'],
    ['gamed', '0xa084', 'DoUpRequestInfo'],
    ['gamed', '0xa08e', 'DoUpReportProcess'],
    ['zoned', '0x8005', 'DoUpChangeVector'],
    ['zoned', '0x8026', 'DoUpDeleteChar'],
    ['zoned', '0x8028', 'DoUpDisconnect'],
    ['zoned', '0x837a', 'DoUpReportProcess'],
    ['zoned', '0xa08f', 'GDoReportProcess'],
  ];
  const e85CrossChecks = [];
  for (const [processId, opcode, expectedName] of registryChecks) {
    const entry = registry.processes[processId].registered.find((candidate) => candidate.opcode === opcode);
    assert(`${processId}_${opcode}_registered`, Boolean(entry), opcode);
    const handler = entry.handlers.find((candidate) => candidate.name === expectedName);
    assert(`${processId}_${opcode}_${expectedName}`, Boolean(handler), expectedName);
    const elf = binaries.get(processId);
    const symbol = elf.symbolByName(expectedName);
    const offset = elf.virtualToFileOffset(symbol.address);
    let spanSha256 = null;
    if (offset >= 0) {
      spanSha256 = sha256(elf.buffer.subarray(offset, offset + symbol.size));
    }
    assert(
      `${processId}_${opcode}_${expectedName}_registry_identity`,
      handler.address === symbol.address &&
        handler.symbolSize === symbol.size &&
        handler.symbolSpanSha256 === spanSha256,
      `${hex(handler.address)}/${handler.symbolSize}`,
    );
    e85CrossChecks.push({
      process: processId,
      opcode,
      handler: expectedName,
      address: hex(symbol.address),
      size: symbol.size,
      spanSha256,
    });
  }

  const dirtySpecs = [
    ['basic', 'request_save_player_basic', 0x1],
    ['skill', 'request_save_player_skill', 0x2],
    ['faction', 'request_save_player_faction', 0x4],
    ['spellbook', 'request_save_player_spellbook', 0x8],
    ['buffing', 'request_save_player_buffing', 0x10],
    ['item', 'request_save_player_item', 0x20],
    ['shortcut', 'request_save_player_shortcut', 0x40],
    ['recast', 'request_save_player_recast', 0x80],
    ['quest', 'request_save_player_quest', 0x100],
    ['money', 'request_save_player_money', 0x200],
    ['level_exp', 'request_save_player_level_exp', 0x400],
    ['craftskill', 'request_save_player_craftskill', 0x800],
    ['craftart', 'request_save_player_craftart', 0x1000],
    ['name', 'request_save_player_name', 0x2000],
  ];
  const dirtyMasks = dirtySpecs.map(([key, name, expectedMask]) => {
    const parsed = parseDirtyMask(z[name]);
    assert(`dirty_mask_${key}`, parsed.mask === expectedMask, hex(parsed.mask, 8));
    return {
      key,
      function: name,
      address: z[name].addressHex,
      spanSha256: z[name].spanSha256,
      mask: parsed.mask,
      maskHex: hex(parsed.mask, 8),
      instructionHex: parsed.instructionHex,
      pulseGate:
        'sets +0xf3b8 |= mask; if +0xf3bc == 0 then get_current_pulse() and store to +0xf3bc',
    };
  });

  requirePattern(
    z.request_save_player,
    'c780b8f30000ffffffff',
    'request_save_player_all_bits',
  );
  parseDirtyMask(z.request_save_player);
  assert(
    'request_save_player_sets_all_bits',
    z.request_save_player.bytes.includes(Buffer.from('c780b8f30000ffffffff', 'hex')),
    'sets +0xf3b8=0xffffffff',
  );

  const saveExpectedOrder = [
    'save_player_money',
    'save_player_level_exp',
    'save_player_craftskill',
    'save_player_craftart',
    'save_player_name',
    'save_player_basic',
    'save_player_skill',
    'save_player_faction',
    'save_player_spellbook',
    'save_player_buffing',
    'save_player_item',
    'save_player_shortcut',
    'save_player_recast',
    'save_player_quest',
  ];
  const saveSaveCalls = callsByNames(z.save_player, saveExpectedOrder);
  assert(
    'save_player_step_order',
    sequenceEquals(saveSaveCalls, saveExpectedOrder),
    saveSaveCalls.map((entry) => entry.name).join(','),
  );
  const saveTxCalls = callsByNames(z.save_player, [
    'begin_transaction',
    'select_db_char',
    ...saveExpectedOrder,
    'rollback_transaction',
    'commit_transaction',
  ]);
  assert(
    'save_player_tx_call_count',
    saveTxCalls.length === 1 + 1 + 14 + 14 + 1,
    String(saveTxCalls.length),
  );
  assert(
    'save_player_begin_commit_positions',
    saveTxCalls[0].name === 'begin_transaction' &&
      saveTxCalls[1].name === 'select_db_char' &&
      saveTxCalls.at(-1).name === 'commit_transaction',
    saveTxCalls.map((entry) => entry.name).join(','),
  );
  let saveRollbackPairing = true;
  for (let index = 0; index < 14; index += 1) {
    if (
      saveTxCalls[2 + index * 2].name !== saveExpectedOrder[index] ||
      saveTxCalls[3 + index * 2].name !== 'rollback_transaction'
    ) {
      saveRollbackPairing = false;
    }
  }
  assert('save_player_step_rollback_pairing', saveRollbackPairing, '14 step/rollback pairs');
  assert(
    'save_player_begin_result_ignored',
    saveTxCalls[0].offset + 5 === saveTxCalls[1].offset,
    `begin ends at +${(saveTxCalls[0].offset + 5).toString(16)}; select starts at +${saveTxCalls[1].offset.toString(16)}`,
  );
  requirePattern(
    z.save_player,
    'b801000000c9c3',
    'save_player_returns_one_after_ignored_commit',
    1,
  );
  requirePattern(
    z.save_player,
    '83b884010000027416',
    'save_player_item_rearm_status_2',
  );
  requirePattern(
    z.save_player,
    '83b884010000057404',
    'save_player_item_rearm_status_5',
  );
  requirePattern(
    z.save_player,
    '8b55088b92b8f3000083ca208990b8f30000',
    'save_player_item_rearm_sets_dirty_bit',
    1,
  );
  requirePattern(
    z.save_player,
    '8b45fc83e02085c07455',
    'save_player_item_rearm_checks_old_dirty_bit',
    1,
  );

  const bothExpectedSteps = [
    'save_player_basic',
    'save_player_skill',
    'save_player_faction',
    'save_player_spellbook',
    'save_player_buffing',
    'save_player_item',
    'save_player_shortcut',
    'save_player_recast',
    'save_player_quest',
  ];
  const bothTxCalls = callsByNames(z.save_both_players, [
    'begin_transaction',
    'select_db_char',
    ...bothExpectedSteps,
    'rollback_transaction',
    'commit_transaction',
  ]);
  assert(
    'save_both_tx_call_count',
    bothTxCalls.length === 1 + 1 + 18 + 18 + 1,
    String(bothTxCalls.length),
  );
  assert(
    'save_both_begin_select_commit_positions',
    bothTxCalls[0].name === 'begin_transaction' &&
      bothTxCalls[1].name === 'select_db_char' &&
      bothTxCalls.at(-1).name === 'commit_transaction',
    bothTxCalls.map((entry) => entry.name).join(','),
  );
  const bothPlayerOne = bothTxCalls
    .filter((entry) => bothExpectedSteps.includes(entry.name))
    .slice(0, 9)
    .map((entry) => entry.name);
  const bothPlayerTwo = bothTxCalls
    .filter((entry) => bothExpectedSteps.includes(entry.name))
    .slice(9, 18)
    .map((entry) => entry.name);
  assert(
    'save_both_two_player_step_orders',
    JSON.stringify(bothPlayerOne) === JSON.stringify(bothExpectedSteps) &&
      JSON.stringify(bothPlayerTwo) === JSON.stringify(bothExpectedSteps),
    `${bothPlayerOne.join(',')}|${bothPlayerTwo.join(',')}`,
  );
  assert(
    'save_both_begin_result_ignored',
    bothTxCalls[0].offset + 5 === bothTxCalls[1].offset,
    `begin ends at +${(bothTxCalls[0].offset + 5).toString(16)}`,
  );
  requirePattern(
    z.save_both_players,
    'b801000000c9c3',
    'save_both_returns_one_after_ignored_commit',
    1,
  );
  requirePattern(
    z.save_both_players,
    '83b88401000002',
    'save_both_item_rearm_status_2',
    2,
  );
  assert(
    'save_both_item_rearm_no_status_5',
    findPatternOffsets(z.save_both_players, '83b88401000005').length === 0,
    'status-5 comparator absent',
  );

  const readExpected = [
    'read_player_basic',
    'read_player_skill',
    'read_player_faction',
    'read_player_spellbook',
    'read_player_buffing',
    'read_player_item',
    'read_player_shortcut',
    'read_player_recast',
    'read_player_quest',
    'read_player_appeal',
    'read_player_craftskill',
    'read_player_craftart',
  ];
  const readCalls = callsByNames(z.read_player, readExpected);
  assert(
    'read_player_call_order',
    sequenceEquals(readCalls, readExpected),
    readCalls.map((entry) => entry.name).join(','),
  );
  requirePattern(z.read_player, 'c745fc02000000', 'read_player_item_failure_code_2', 1);
  assert(
    'read_player_has_twelve_db_loads',
    readCalls.length === 12,
    String(readCalls.length),
  );

  requirePattern(
    z.ready_save_player,
    '668b400425feff00006683f802',
    'ready_save_player_spawn_type_check',
  );
  requirePattern(z.ready_save_player, '837d0c00745a', 'ready_save_player_param2_position_gate');
  for (const offsetHex of [
    'e80b0000',
    'ec0b0000',
    'f00b0000',
    'f40b0000',
    'f80b0000',
  ]) {
    assert(
      `ready_save_player_position_${offsetHex}`,
      z.ready_save_player.bytes.includes(Buffer.from(offsetHex, 'hex')),
      offsetHex,
    );
  }
  assert(
    'ready_save_player_no_dirty_write',
    findPatternOffsets(z.ready_save_player, 'b8f30000').length === 0,
    'no +0xf3b8 write',
  );

  const zoneSequence = callsByNames(z.spawn_goto_zone, [
    'ready_save_player',
    'request_save_player_basic',
    'save_player',
    'DoConnectToZone',
    'send_zone_despawn_to_visible',
    'process_despawn_player_ghost',
    'spawn_clean_list',
    'gsend_up_leave_zone',
  ]);
  assert(
    'spawn_goto_zone_save_before_connect',
    sequenceEquals(zoneSequence, [
      'ready_save_player',
      'request_save_player_basic',
      'save_player',
      'DoConnectToZone',
      'send_zone_despawn_to_visible',
      'process_despawn_player_ghost',
      'spawn_clean_list',
      'gsend_up_leave_zone',
    ]),
    zoneSequence.map((entry) => entry.name).join(','),
  );
  const zoneSaveCall = zoneSequence[2];
  const zoneConnectCall = zoneSequence[3];
  assert(
    'spawn_goto_zone_ignores_save_result',
    !z.spawn_goto_zone.bytes
      .subarray(zoneSaveCall.offset + 5, zoneConnectCall.offset)
      .includes(Buffer.from('85c0', 'hex')),
    'no test eax between save_player and DoConnectToZone',
  );
  const zoneReadyOffset = zoneSequence[0].offset;
  const zonePosOffset = z.spawn_goto_zone.bytes.indexOf(Buffer.from('e80b0000', 'hex'));
  assert(
    'spawn_goto_zone_writes_position_after_ready_save',
    zoneReadyOffset >= 0 && zonePosOffset > zoneReadyOffset,
    `ready=+0x${zoneReadyOffset.toString(16)} pos=+0x${zonePosOffset.toString(16)}`,
  );

  const disconnectSequence = callsByNames(z.real_disconnect, [
    'ready_save_player',
    'disconnect_release_player',
    'request_save_player_basic',
    'save_player',
    'send_zone_despawn_to_visible',
    'db_log',
    'spawn_clean_list',
  ]);
  assert(
    'real_disconnect_save_sequence',
    sequenceEquals(disconnectSequence, [
      'ready_save_player',
      'disconnect_release_player',
      'request_save_player_basic',
      'save_player',
      'send_zone_despawn_to_visible',
      'db_log',
      'spawn_clean_list',
    ]),
    disconnectSequence.map((entry) => entry.name).join(','),
  );
  assert(
    'real_disconnect_ignores_save_result',
    !z.real_disconnect.bytes
      .subarray(disconnectSequence[3].offset + 5, disconnectSequence[4].offset)
      .includes(Buffer.from('85c0', 'hex')),
    'no test eax between save_player and despawn',
  );

  const saveAllSequence = callsByNames(z.save_all_player, [
    'ready_save_player',
    'request_save_player',
    'save_player',
    'save_lastchar',
  ]);
  assert(
    'save_all_player_sequence',
    sequenceEquals(saveAllSequence, [
      'ready_save_player',
      'request_save_player',
      'save_player',
      'save_lastchar',
    ]) &&
      callsTo(z.save_all_player, 'ready_save_player').length === 1 &&
      callsTo(z.save_all_player, 'request_save_player').length === 1 &&
      callsTo(z.save_all_player, 'save_player').length === 1 &&
      callsTo(z.save_all_player, 'save_lastchar').length === 1,
    saveAllSequence.map((entry) => entry.name).join(','),
  );
  assert(
    'save_all_player_no_global_transaction',
    callsByNames(z.save_all_player, ['begin_transaction', 'commit_transaction', 'rollback_transaction']).length === 0,
    'no transaction wrappers',
  );

  requirePattern(
    z.perform_autosave,
    '83b8b8f3000000',
    'perform_autosave_requires_dirty_mask',
  );
  requirePattern(
    z.perform_autosave,
    '3db80b00007639',
    'perform_autosave_3000_pulse_threshold',
  );
  requirePattern(
    z.perform_autosave,
    '83b884010000027413',
    'perform_autosave_skips_spawn_type_2',
  );
  requirePattern(
    z.perform_autosave,
    '837de8017e04',
    'perform_autosave_caps_two_per_call',
  );
  const autosaveCall = callsTo(z.perform_autosave, 'save_player')[0];
  assert('perform_autosave_save_call', Boolean(autosaveCall), 'save_player call');
  assert(
    'perform_autosave_ignores_save_result',
    !z.perform_autosave.bytes
      .subarray(autosaveCall.offset + 5, Math.min(autosaveCall.offset + 22, z.perform_autosave.bytes.length))
      .includes(Buffer.from('85c0', 'hex')),
    'no test eax immediately after save_player',
  );

  requirePattern(
    z.tick_update,
    '83b88c0100000375138b45f08b90900100008b45fc29d083f81d7f428b45f083b88c0100000475138b45f08b90900100008b45fc29d083f83b7f238b45f083b88c01000001752f8b45f08b90900100008b45fc29d083f8137f04',
    'tick_update_timeout_thresholds_29_59_19',
  );
  assert(
    'tick_update_real_disconnect_once',
    callsTo(z.tick_update, 'real_disconnect').length === 1,
    String(callsTo(z.tick_update, 'real_disconnect').length),
  );
  assert(
    'tick_update_post_save_timeout_call',
    callsTo(z.tick_update, 'real_disconnect')[0].offset > 0x280,
    `+0x${callsTo(z.tick_update, 'real_disconnect')[0].offset.toString(16)}`,
  );

  const zonedDisconnectSequence = callsByNames(z.DoUpDisconnect, [
    'find_session',
    'delete_session',
    'real_disconnect',
  ]);
  assert(
    'zoned_DoUpDisconnect_branch_calls',
    zonedDisconnectSequence.filter((entry) => entry.name === 'real_disconnect').length === 2 &&
      zonedDisconnectSequence.some((entry) => entry.name === 'delete_session'),
    zonedDisconnectSequence.map((entry) => `${entry.name}@+0x${entry.offset.toString(16)}`).join(','),
  );
  assert(
    'zoned_DoUpDisconnect_bit0_selects_release_flag',
    z.DoUpDisconnect.bytes.includes(Buffer.from('8a400c83e00184c0', 'hex')),
    'packet+0xc bit0 branch present',
  );

  const zonedBeginTarget = z.begin_transaction.address;
  const zonedRollbackTarget = z.rollback_transaction.address;
  const zonedCommitTarget = z.commit_transaction.address;
  assert(
    'zoned_tx_text_call_counts',
    countCallTargetsInText(zoned, zonedBeginTarget).length === 5 &&
      countCallTargetsInText(zoned, zonedRollbackTarget).length === 46 &&
      countCallTargetsInText(zoned, zonedCommitTarget).length === 5,
    `${countCallTargetsInText(zoned, zonedBeginTarget).length}/${countCallTargetsInText(zoned, zonedRollbackTarget).length}/${countCallTargetsInText(zoned, zonedCommitTarget).length}`,
  );
  const zonedTxCallers = {
    begin_transaction: directCallers(zoned, zonedBeginTarget),
    rollback_transaction: directCallers(zoned, zonedRollbackTarget),
    commit_transaction: directCallers(zoned, zonedCommitTarget),
  };
  const expectedCallerNames = [
    'create_newchar',
    'delete_char',
    'save_both_players',
    'save_player',
    'save_player_corpse',
  ];
  for (const [wrapper, callers] of Object.entries(zonedTxCallers)) {
    assert(
      `zoned_${wrapper}_caller_set`,
      JSON.stringify(callers.map((entry) => entry.name)) === JSON.stringify(expectedCallerNames),
      callers.map((entry) => entry.name).join(','),
    );
  }
  const rollbackCounts = Object.fromEntries(
    zonedTxCallers.rollback_transaction.map((entry) => [entry.name, entry.sites.length]),
  );
  assert(
    'zoned_rollback_per_caller_counts',
    rollbackCounts.create_newchar === 5 &&
      rollbackCounts.delete_char === 7 &&
      rollbackCounts.save_player === 14 &&
      rollbackCounts.save_both_players === 18 &&
      rollbackCounts.save_player_corpse === 2,
    JSON.stringify(rollbackCounts),
  );

  const gamedBeginTarget = g.begin_transaction.address;
  const gamedRollbackTarget = g.rollback_transaction.address;
  const gamedCommitTarget = g.commit_transaction.address;
  assert(
    'gamed_tx_wrappers_unused',
    countCallTargetsInText(gamed, gamedBeginTarget).length === 0 &&
      countCallTargetsInText(gamed, gamedRollbackTarget).length === 0 &&
      countCallTargetsInText(gamed, gamedCommitTarget).length === 0,
    '0/0/0 direct .text calls',
  );
  assert(
    'accountd_has_no_tx_wrapper_symbols',
    !accountd.symbolExists('begin_transaction') &&
      !accountd.symbolExists('rollback_transaction') &&
      !accountd.symbolExists('commit_transaction'),
    'accountd lacks transaction wrappers',
  );
  assert(
    'accountd_login_path_has_no_tx_calls',
    callsByNames(a.DoUpLogin, [
      'begin_transaction',
      'rollback_transaction',
      'commit_transaction',
    ]).length === 0 &&
      callsByNames(a.read_account, [
        'begin_transaction',
        'rollback_transaction',
        'commit_transaction',
      ]).length === 0,
    'DoUpLogin/read_account have no transaction calls',
  );

  const zonedWrapperSql = [
    ['begin_transaction', 'begin'],
    ['rollback_transaction', 'rollback'],
    ['commit_transaction', 'commit'],
  ];
  for (const [name, sql] of zonedWrapperSql) {
    const fn = z[name];
    const stringInstances = zoned.requireString(sql);
    assert(
      `zoned_${name}_sql_string_reference`,
      isReferencedBySpan(fn, stringInstances),
      `${sql}`,
    );
    const sqlCalls = callsByNames(fn, ['mysql_query', 'mysql_error', 'nwlog']);
    if (name === 'begin_transaction') {
      assert(
        `zoned_${name}_call_shape`,
        sequenceEquals(sqlCalls, ['mysql_query', 'mysql_error', 'nwlog']),
        sqlCalls.map((entry) => entry.name).join(','),
      );
    } else {
      assert(
        `zoned_${name}_call_shape`,
        sequenceEquals(sqlCalls, ['nwlog', 'mysql_query', 'mysql_error', 'nwlog']),
        sqlCalls.map((entry) => entry.name).join(','),
      );
    }
    requirePattern(fn, '85c0742a', `zoned_${name}_query_error_branch`);
    requirePattern(
      fn,
      'b800000000eb05b801000000c9c3',
      `zoned_${name}_returns_mysql_query_equality`,
    );
  }
  for (const [name, sql] of zonedWrapperSql) {
    const fn = g[name];
    const stringInstances = gamed.requireString(sql);
    assert(
      `gamed_${name}_sql_string_reference`,
      isReferencedBySpan(fn, stringInstances),
      sql,
    );
    const sqlCalls = callsByNames(fn, ['mysql_query', 'mysql_error', 'nwlog']);
    const expected =
      name === 'begin_transaction'
        ? ['mysql_query', 'mysql_error', 'nwlog']
        : ['nwlog', 'mysql_query', 'mysql_error', 'nwlog'];
    assert(
      `gamed_${name}_call_shape`,
      sequenceEquals(sqlCalls, expected),
      sqlCalls.map((entry) => entry.name).join(','),
    );
    requirePattern(
      fn,
      'b800000000eb0789f6b801000000c9',
      `gamed_${name}_returns_mysql_query_equality`,
    );
  }

  const createBeginCalls = exactCallsTo(z.create_newchar, 'begin_transaction');
  const createCommitCalls = exactCallsTo(z.create_newchar, 'commit_transaction');
  const createRollbackCalls = exactCallsTo(z.create_newchar, 'rollback_transaction');
  assert(
    'create_newchar_begin_commit_offsets',
    createBeginCalls.length === 1 &&
      createBeginCalls[0].offset === 0x13 &&
      createCommitCalls.length === 1 &&
      createCommitCalls[0].offset === 0x844,
    `${createBeginCalls[0]?.offset}/${createCommitCalls[0]?.offset}`,
  );
  assert(
    'create_newchar_rollback_sites',
    JSON.stringify(createRollbackCalls.map((entry) => entry.offset)) ===
      JSON.stringify([0x638, 0x688, 0x6e6, 0x74a, 0x827]),
    createRollbackCalls.map((entry) => `+0x${entry.offset.toString(16)}`).join(','),
  );
  const earlyCreateReturns = requirePattern(
    z.create_newchar,
    'b800000000e9',
    'create_newchar_zero_return_jumps',
    8,
  );
  assert(
    'create_newchar_four_early_exits_without_rollback',
    JSON.stringify(earlyCreateReturns.slice(0, 4)) === JSON.stringify([0x75, 0xc0, 0x11a, 0x4e0]),
    earlyCreateReturns.map((offset) => `+0x${offset.toString(16)}`).join(','),
  );
  assert(
    'create_newchar_no_rollback_before_0x638',
    createRollbackCalls.every((entry) => entry.offset >= 0x638),
    'all rollback sites >= +0x638',
  );
  assert(
    'create_newchar_begin_result_ignored',
    !z.create_newchar.bytes.subarray(0x18, 0x2a).includes(Buffer.from('85c0', 'hex')),
    'no test eax after begin_transaction',
  );
  assert(
    'create_newchar_commit_result_ignored',
    !z.create_newchar.bytes.subarray(0x849, 0x857).includes(Buffer.from('85c0', 'hex')) &&
      exactCallsTo(z.create_newchar, 'db_log')[0].offset === 0x857,
    'commit -> db_log with no test eax',
  );
  const freeCalls = exactCallsTo(z.create_newchar, 'mysql_free_result').map((entry) => entry.offset);
  assert(
    'create_newchar_double_free_static_anomaly',
    freeCalls.includes(0x566) && freeCalls.includes(0x5d3),
    freeCalls.map((offset) => `+0x${offset.toString(16)}`).join(','),
  );
  requirePattern(
    z.create_newchar,
    'c785f4f1ffff000000009083bdf4f1ffff037e07',
    'create_newchar_four_table_loop_bound',
    1,
  );
  requirePattern(
    z.create_newchar,
    'b8e8721608',
    'create_newchar_table_pointer_load',
    1,
  );

  const tableAddresses = [];
  const tablePointerAddress = 0x081672e8;
  const tablePointerFileOffset = zoned.virtualToFileOffset(tablePointerAddress);
  assert(
    'create_newchar_table_pointer_table_mapped',
    tablePointerFileOffset >= 0,
    hex(tablePointerAddress),
  );
  for (let index = 0; index < 4; index += 1) {
    const value = zoned.readVirtual(tablePointerAddress + index * 4, 4).readUInt32LE(0);
    tableAddresses.push({ address: hex(value), name: readCString(zoned.buffer, zoned.virtualToFileOffset(value)) });
  }
  const expectedTables = [
    'ICharEquipCarryBank',
    'ICharFaction',
    'ICharSkill',
    'ICharSpellBook',
  ];
  assert(
    'create_newchar_four_child_tables',
    JSON.stringify(tableAddresses.map((entry) => entry.name)) === JSON.stringify(expectedTables),
    tableAddresses.map((entry) => entry.name).join(','),
  );
  assert(
    'create_newchar_pointer_table_referenced_by_code',
    findPatternOffsets(z.create_newchar, 'b8e8721608').includes(0x7cf),
    'MOV EAX,0x081672e8 at +0x7cf loads the child-table pointer array',
  );
  const createStrings = [
    "select nativename from IChar where ServerID=%u and nativename='%s' and DeleteTime=0;",
    "insert into IChar set ServerID=%u, UID=%lu,nativename='%s',codepage=%u,race=%d,gender=%d,class=%d,model=%u,deity=%lu,maxhp=%d,maxmana=%u,maxstam=%u,curhp=%d,curmana=%u,curstam=%u,level=%d,exp=%d,STR=%d,VIT=%d,CHA=%d,DEX=%d,MET=%d,Wood=%d,Fire=%d,Earth=%d,Metal=%d,Water=%d,AC=%d,plat=%lu,gold=%lu,silver=%lu,copper=%lu,\t\t\t\tHeight=%d,Face=%d,HairStyle=%d,HairColor=%d,BeardStyle=%d,BeardColor=%d,engname=0x",
    "select CharID from IChar where ServerID=%u and nativename='%s' and DeleteTime=0;",
    'insert into %s set ServerID=%u,CharID=%lu',
  ];
  for (const needle of createStrings) {
    const instances = zoned.requireString(needle);
    assert(
      `create_newchar_string_referenced_${sha256(needle).slice(0, 8)}`,
      isReferencedBySpan(z.create_newchar, instances),
      needle,
    );
  }

  const deleteBegin = exactCallsTo(z.delete_char, 'begin_transaction');
  const deleteCommit = exactCallsTo(z.delete_char, 'commit_transaction');
  const deleteRollback = exactCallsTo(z.delete_char, 'rollback_transaction');
  assert(
    'delete_char_tx_offsets',
    deleteBegin[0]?.offset === 0x13 &&
      deleteCommit[0]?.offset === 0x584 &&
      JSON.stringify(deleteRollback.map((entry) => entry.offset)) ===
        JSON.stringify([0x2fa, 0x3bf, 0x440, 0x471, 0x4b3, 0x558, 0x578]),
    `begin=${deleteBegin[0]?.offset} commit=${deleteCommit[0]?.offset}`,
  );
  assert(
    'delete_char_first_delete_query_failure_missing_rollback',
    exactCallsTo(z.delete_char, 'mysql_query')[0].offset === 0x4c &&
      deleteRollback.every((entry) => entry.offset !== 0x4c),
    'first mysql_query at +0x4c has no rollback call site on the error path',
  );
  assert(
    'delete_char_begin_commit_result_ignored',
    !z.delete_char.bytes.subarray(0x18, 0x30).includes(Buffer.from('85c0', 'hex')) &&
      !z.delete_char.bytes.subarray(0x589, 0x5a0).includes(Buffer.from('85c0', 'hex')),
    'no test eax after begin/commit',
  );

  const corpseSequence = callsByNames(z.save_player_corpse, [
    'begin_transaction',
    'save_player_corpse_basic',
    'save_player_corpse_item',
    'rollback_transaction',
    'commit_transaction',
  ]);
  assert(
    'save_player_corpse_call_shape',
    sequenceEquals(corpseSequence, [
      'begin_transaction',
      'save_player_corpse_basic',
      'rollback_transaction',
      'save_player_corpse_item',
      'rollback_transaction',
      'commit_transaction',
    ]),
    corpseSequence.map((entry) => entry.name).join(','),
  );

  const enterCalls = callsByNames(g.DoUpEnterZone, [
    'find_char_uid',
    'add_char_in_zone',
    'move_uid_to_zone',
    'send_forced_disconnect2',
    'read_user_status',
  ]);
  assert(
    'gamed_DoUpEnterZone_memory_link_migration',
    callsTo(g.DoUpEnterZone, 'add_char_in_zone').length === 1 &&
      callsTo(g.DoUpEnterZone, 'move_uid_to_zone').length === 1 &&
      callsTo(g.DoUpEnterZone, 'send_forced_disconnect2').length >= 5 &&
      callsByNames(g.DoUpEnterZone, [
        'begin_transaction',
        'rollback_transaction',
        'commit_transaction',
      ]).length === 0,
    enterCalls.map((entry) => entry.name).join(','),
  );
  requirePattern(
    g.DoUpEnterZone,
    '8b45f483780800744b8b45f48b550c8b40083b420c743d',
    'gamed_DoUpEnterZone_same_uid_charid_difference_anchor',
    1,
  );
  assert(
    'gamed_DoUpEnterZone_duplicate_reject_branch',
    isReferencedBySpan(
      g.DoUpEnterZone,
      gamed.requireString(
        '<SYSERR>UID=%lu(CharID=%lu) duplicated login. keeping old CharID=%lu and ignoring this login.',
      ),
    ),
    'duplicate UID/CharID rejection string reference',
  );

  requirePattern(
    g.DoUpLeaveZone,
    '8b45fcc64050018b55fca144100908052c01000089424c',
    'gamed_DoUpLeaveZone_delayed_pulse_plus_300',
  );
  const leaveCalls = callsByNames(g.DoUpLeaveZone, [
    'del_char_in_zone',
    'clear_is_using',
    'begin_transaction',
    'rollback_transaction',
    'commit_transaction',
  ]);
  assert(
    'gamed_DoUpLeaveZone_immediate_clears_using',
    callsTo(g.DoUpLeaveZone, 'del_char_in_zone').length === 2 &&
      callsTo(g.DoUpLeaveZone, 'clear_is_using').length === 1 &&
      callsByNames(g.DoUpLeaveZone, [
        'begin_transaction',
        'rollback_transaction',
        'commit_transaction',
      ]).length === 0,
    leaveCalls.map((entry) => entry.name).join(','),
  );
  requirePattern(
    g.del_expired_char,
    '817dec570200007e07',
    'gamed_del_expired_char_scans_600_zones',
  );
  requirePattern(
    g.del_expired_char,
    '807850000f84200200008b45fc8b404c3b05441009080f830e020000',
    'gamed_del_expired_char_left_and_due_condition',
  );
  assert(
    'gamed_del_expired_char_no_transaction_cleanup',
    callsByNames(g.del_expired_char, [
      'begin_transaction',
      'rollback_transaction',
      'commit_transaction',
    ]).length === 0 &&
      callsTo(g.del_expired_char, 'clear_is_using').length === 1 &&
      callsTo(g.del_expired_char, 'increase_IChar_TimeUsed').length === 1,
    'memory release + separate time-used update',
  );
  for (const name of ['move_uid_to_zone', 'move_char_to_zone']) {
    requirePattern(
      g[name],
      '817d0857020000770c817d10570200007703',
      `gamed_${name}_600_zone_bounds`,
      1,
    );
    assert(
      `gamed_${name}_no_transaction_or_db`,
      callsByNames(g[name], [
        'begin_transaction',
        'rollback_transaction',
        'commit_transaction',
      ]).length === 0 &&
        callsByNames(g[name], ['mysql_query', 'db_log']).length === 0,
      'linked-list move only',
    );
  }
  assert(
    'gamed_DoUpDisconnect_clears_zone_without_tx',
    callsTo(g.DoUpDisconnect, 'del_all_char_in_zone').length === 1 &&
      callsByNames(g.DoUpDisconnect, [
        'begin_transaction',
        'rollback_transaction',
        'commit_transaction',
      ]).length === 0,
    'del_all_char_in_zone only',
  );

  const leaseLikeSymbols = {
    zoned: zoned.allSymbols
      .map((symbol) => symbol.name)
      .filter((name) => /^(lease|fencing|epoch|idempotenc|recoveryjournal)/i.test(name)),
    gamed: gamed.allSymbols
      .map((symbol) => symbol.name)
      .filter((name) => /^(lease|fencing|epoch|idempotenc|recoveryjournal)/i.test(name)),
    accountd: accountd.allSymbols
      .map((symbol) => symbol.name)
      .filter((name) => /^(lease|fencing|epoch|idempotenc|recoveryjournal)/i.test(name)),
  };
  assert(
    'no_durable_lease_fencing_epoch_idempotency_symbols',
    Object.values(leaseLikeSymbols).every((names) => names.length === 0),
    JSON.stringify(leaseLikeSymbols),
  );

  const loginPasswordFormat =
    'DoUpLogin(%.8lx): user(age %d):%s password:%s from %s';
  const loginFormatInstances = accountd.requireString(loginPasswordFormat);
  assert(
    'accountd_plaintext_password_log_reference',
    isReferencedBySpan(a.DoUpLogin, loginFormatInstances),
    loginPasswordFormat,
  );
  const loginCalls = callsByNames(a.DoUpLogin, [
    'read_account',
    'nwlog',
    'strncmp@@GLIBC_2.0',
  ]);
  const readAccountIndex = loginCalls.findIndex((entry) => entry.name === 'read_account');
  const postReadLogIndex = loginCalls.findIndex(
    (entry, index) => index > readAccountIndex && entry.name === 'nwlog',
  );
  const firstStrcmpIndex = loginCalls.findIndex((entry) => entry.name === 'strncmp@@GLIBC_2.0');
  assert(
    'accountd_login_log_before_auth_branches',
    readAccountIndex >= 0 &&
      postReadLogIndex > readAccountIndex &&
      firstStrcmpIndex > postReadLogIndex,
    loginCalls.map((entry) => `${entry.name}@+0x${entry.offset.toString(16)}`).join(','),
  );
  const strncmpOffsets = exactCallsTo(a.DoUpLogin, 'strncmp@@GLIBC_2.0').map((entry) => entry.offset);
  assert(
    'accountd_plaintext_password_comparison_sites',
    JSON.stringify(strncmpOffsets) === JSON.stringify([0x1b3, 0x25f]),
    strncmpOffsets.map((offset) => `+0x${offset.toString(16)}`).join(','),
  );
  const loginSql =
    "select high_priority UID, login, password, IsUsing, unix_timestamp(now())-unix_timestamp(IsUsing_TS), status+0, unix_timestamp(ReleaseDate)-unix_timestamp(),SSN,ServerID,LastServerID \t\t\t\t\tfrom Account where login='%s'";
  const loginSqlInstances = accountd.requireString(loginSql);
  assert(
    'accountd_login_sql_raw_interpolation_reference',
    isReferencedBySpan(a.read_account, loginSqlInstances),
    'raw %s interpolation in read_account',
  );
  const escapeNames = [
    'mysql_escape_string',
    'mysql_real_escape_string',
    'mysql_real_escape_string_quote',
  ];
  const cryptoPattern = /(md5|sha1|sha256|crypt|password_hash|bcrypt|scrypt|argon)/i;
  const loginReadCalls = [...a.DoUpLogin.calls, ...a.read_account.calls];
  assert(
    'accountd_login_no_escape_call',
    loginReadCalls.every((call) => !escapeNames.some((name) => call.names.some((candidate) => candidate.startsWith(name)))),
    'no mysql escape calls in DoUpLogin/read_account',
  );
  assert(
    'accountd_login_no_password_hash_calls',
    loginReadCalls.every((call) => call.names.every((name) => !cryptoPattern.test(name))),
    'no hash/KDF call in DoUpLogin/read_account',
  );

  requirePattern(
    z.DoUpGMMode,
    '6683f802',
    'zoned_DoUpGMMode_player_spawn_type',
  );
  requirePattern(
    z.DoUpGMMode,
    '80b89600000000',
    'zoned_DoUpGMMode_requires_nonzero_gm_flag',
  );
  requirePattern(
    z.DoUpGMMode,
    '3a8296000000',
    'zoned_DoUpGMMode_matches_self_gm_level',
  );
  requirePattern(
    z.DoUpGMMode,
    '80780800',
    'zoned_DoUpGMMode_allows_zero_request_level',
  );
  requirePattern(
    z.DoUpGmCmdNumber,
    '80b89600000000',
    'zoned_DoUpGmCmdNumber_requires_nonzero_gm_flag',
  );
  requirePattern(
    z.DoUpGmCmdNumber,
    '80b896000000067708',
    'zoned_DoUpGmCmdNumber_rate_commands_require_level_gt_6',
  );
  requirePattern(
    z.DoUpGmCmdNumber,
    '2d970500008945b4837db40c0f87',
    'zoned_DoUpGmCmdNumber_dispatch_base_0x597_span_12',
  );
  assert(
    'zoned_DoUpGmCmdNumber_command_targets',
    callsTo(z.DoUpGmCmdNumber, 'gsend_up_gm_music_channel').length === 1 &&
      callsTo(z.DoUpGmCmdNumber, 'gsend_up_gm_rate').length === 1 &&
      callsTo(z.DoUpGmCmdNumber, 'make_eventeffect_and_add_it').length === 1 &&
      callsTo(z.DoUpGmCmdNumber, 'send_request_process_list').length === 1 &&
      callsTo(z.DoUpGmCmdNumber, 'gsend_up_gm_reloadquest').length === 1,
    'music/rate/event/process-list/reload-quest targets present',
  );
  for (const name of ['DoUpGmCmdString', 'DoUpGmCmdString97']) {
    requirePattern(
      z[name],
      '80b89600000000',
      `zoned_${name}_requires_nonzero_gm_flag`,
    );
  }
  assert(
    'gamed_DoUpGMCmd_no_local_gm_flag_check',
    !g.DoUpGMCmd.bytes.includes(Buffer.from([0x96, 0, 0, 0])) &&
      !g.DoUpGMCmd97.bytes.includes(Buffer.from([0x96, 0, 0, 0])) &&
      callsTo(g.DoUpGMCmd, 'find_char_in_zone').length === 1 &&
      callsTo(g.DoUpGMCmd97, 'find_char_in_zone').length === 1,
    'charId lookup only; no local player+0x96 check',
  );
  const gmLogSpecs = [
    [g.gm_punish_char, 'gm_punish_char(): gm %lu, target %s, %d days'],
    [g.gm_relieve_char, 'gm_relieve_char(): gm %lu, target %s'],
    [g.gm_move_char, 'gm_move_char(): gm %lu, target %s moved to bindpoint'],
  ];
  for (const [fn, needle] of gmLogSpecs) {
    const refs = gamed.requireString(needle);
    assert(
      `${fn.name}_audit_log_reference`,
      isReferencedBySpan(fn, refs),
      needle,
    );
  }
  assert(
    'gamed_gm_functions_lack_structured_audit_tables',
    ['GMAudit', 'AdminAudit', 'AuditLog'].every(
      (needle) => gamed.stringInstances(needle).length === 0,
    ),
    'no GMAudit/AdminAudit/AuditLog strings in gamed',
  );
  assert(
    'gamed_gm_success_nwlog_counts',
    callsTo(g.gm_punish_char, 'nwlog').length === 1 &&
      callsTo(g.gm_relieve_char, 'nwlog').length === 1 &&
      callsTo(g.gm_move_char, 'nwlog').length === 2,
    `${callsTo(g.gm_punish_char, 'nwlog').length}/${callsTo(g.gm_relieve_char, 'nwlog').length}/${callsTo(g.gm_move_char, 'nwlog').length}`,
  );
  assert(
    'gamed_gm_punish_days_guard',
    findPatternOffsets(g.gm_punish_char, '837d14007f0c').length === 1,
    'days < 1 early reject anchor',
  );

  const banSql =
    "update Account set status='banned',ReleaseDate=date_add( now(), interval %lu day) where UID=%lu";
  const clearSql =
    "update Account set status='normal',ReleaseDate=now() where UID=%lu";
  for (const [fn, sql] of [
    [g.set_user_banned, banSql],
    [g.clear_user_banned, clearSql],
  ]) {
    const refs = gamed.requireString(sql);
    assert(`${fn.name}_sql_reference`, isReferencedBySpan(fn, refs), sql);
    const banCalls = callsByNames(fn, ['select_db_account', 'mysql_query', 'mysql_error', 'nwlog']);
    assert(
      `${fn.name}_query_shape`,
      banCalls.filter((entry) => entry.name === 'mysql_query').length === 1 &&
        callsByNames(fn, ['mysql_affected_rows']).length === 0 &&
        callsByNames(fn, [
          'begin_transaction',
          'rollback_transaction',
          'commit_transaction',
        ]).length === 0,
      banCalls.map((entry) => entry.name).join(','),
    );
  }
  assert(
    'gamed_gm_punish_online_offline_paths',
    callsTo(g.gm_punish_char, 'find_char_name').length === 1 &&
      callsTo(g.gm_punish_char, 'read_uid_by_name').length === 1 &&
      callsTo(g.gm_punish_char, 'set_user_banned').length === 2 &&
      callsTo(g.gm_punish_char, 'send_forced_disconnect').length === 2 &&
      callsTo(g.gm_punish_char, 'del_char_in_zone').length === 2,
    'online and offline ban branches present',
  );
  assert(
    'gamed_gm_relieve_offline_gate',
    callsTo(g.gm_relieve_char, 'clear_user_banned').length === 1 &&
      callsTo(g.gm_relieve_char, 'read_uid_by_name').length === 1 &&
      callsTo(g.gm_relieve_char, 'find_char_uid').length === 1,
    'online target rejected; offline clear path only',
  );
  assert(
    'gamed_gm_move_online_offline',
    callsTo(g.gm_move_char, 'DoGMCmd').length === 1 &&
      callsTo(g.gm_move_char, 'update_char_location').length === 1,
    'online cmd/offline update branches',
  );

  const icharLogSql =
    'insert into ICharLog set ServerID=%u,time=now(),ZoneID=%d,xPos=%f,yPos=%f,zPos=%f,CharID=%lu,ObjectType=%d,Object=%lu,Action=%d,Cause=%d';
  for (const [processId, fn] of [
    ['zoned', z.db_log],
    ['gamed', g.db_log],
  ]) {
    const elf = processId === 'zoned' ? zoned : gamed;
    const refs = elf.requireString(icharLogSql);
    assert(
      `${processId}_db_log_icharlog_reference`,
      isReferencedBySpan(fn, refs),
      'ICharLog projection',
    );
    assert(
      `${processId}_db_log_not_gm_audit`,
      callsByNames(fn, ['select_db_char', 'mysql_query', 'mysql_error', 'nwlog']).some(
        (entry) => entry.name === 'mysql_query',
      ) &&
        callsByNames(fn, [
          'begin_transaction',
          'rollback_transaction',
          'commit_transaction',
        ]).length === 0,
      'character-action projection, not structured GM audit',
    );
  }

  requirePattern(
    z.DoUpChangeVector,
    '817df8f30100007e0b817df8dc0500007f02',
    'zoned_DoUpChangeVector_delta_thresholds_499_1500',
  );
  const speedLog =
    'spawn(%hu, CharID=%lu, %s) maybe using SPEEDHACK?? delta_t=%d';
  const speedRefs = zoned.requireString(speedLog);
  assert(
    'zoned_DoUpChangeVector_speedhack_log_reference',
    isReferencedBySpan(z.DoUpChangeVector, speedRefs),
    speedLog,
  );
  assert(
    'zoned_DoUpChangeVector_logs_only',
    callsTo(z.DoUpChangeVector, 'nwlog').length === 2 &&
      callsByNames(z.DoUpChangeVector, [
        'send_forced_disconnect',
        'send_forced_disconnect2',
        'kick',
        'disconnect',
      ]).length === 0 &&
      callsTo(z.DoUpChangeVector, 'send_change_vector_of_spawn').length === 1,
    'two log sites (spawn-not-found and speed anomaly); anomaly branch still accepts movement',
  );

  for (const [fn, needle] of [
    [z.count_hackmodule_table, 'select count(*) from HackModuleList'],
    [z.read_hackmodule_table, 'select ID,ModuleName from HackModuleList order by ID limit %d'],
    [z.check_hackmoduel_in_table, '[HACKDETECT] name = %s'],
  ]) {
    const refs = zoned.requireString(needle);
    assert(
      `${fn.name}_hackmodule_reference`,
      isReferencedBySpan(fn, refs),
      needle,
    );
  }
  assert(
    'hackmodule_table_stride_and_name_copy',
    findPatternOffsets(z.read_hackmodule_table, '89d0c1e00401d0').length === 4 &&
      findPatternOffsets(z.read_hackmodule_table, '6a408b45e083c004ff30').length === 1 &&
      callsByNames(z.read_hackmodule_table, ['memcpy', 'memcpy@@GLIBC_2.0']).length === 1,
    'stride 0x44 with 0x40-byte ModuleName copy',
  );
  const reportCallOrder = callsByNames(z.DoUpReportProcess, [
    'check_hackmoduel_in_table',
    'send_hackuser_info',
    'send_hackuser_info_by_disconnect',
    'find_session_charid',
    'gsend_report_process_to_gm',
    'send_report_process_to_gm',
  ]);
  assert(
    'zoned_DoUpReportProcess_modes',
    sequenceEquals(reportCallOrder, [
      'check_hackmoduel_in_table',
      'send_hackuser_info',
      'send_hackuser_info_by_disconnect',
      'find_session_charid',
      'gsend_report_process_to_gm',
      'send_report_process_to_gm',
    ]),
    reportCallOrder.map((entry) => entry.name).join(','),
  );
  assert(
    'zoned_hackuser_info_uses_0xa084',
    callsTo(z.send_hackuser_info, 'GDoUpRequestInfo').length === 1 &&
      callsTo(z.send_hackuser_info_by_disconnect, 'GDoUpRequestInfo').length === 1 &&
      z.GDoUpRequestInfo.bytes.includes(Buffer.from('84a0', 'hex')),
    'send_hackuser_info / by_disconnect -> GDoUpRequestInfo -> opcode 0xa084',
  );
  assert(
    'zoned_report_forwarding_uses_0xa08e_and_0xa08f',
    z.GDoUpReportProcessList.bytes.includes(Buffer.from('8ea0', 'hex')) &&
      findPatternOffsets(z.GDoUpReportProcessList, '668b402c83c02a66894206').length === 1 &&
      gamed.symbolByName('DoUpReportProcess').address === 0x08055edc &&
      z.GDoReportProcess.address === 0x0807623c,
    'zoned 0xa08e wire construction and gamed/zoned consumer split',
  );
  assert(
    'gamed_DoUpRequestInfo_0xb_conditional_disconnect',
    callsTo(g.DoUpRequestInfo, 'GGpDoChannelMsg').length === 2 &&
      callsTo(g.DoUpRequestInfo, 'send_forced_disconnect2').length === 1 &&
      findPatternOffsets(g.DoUpRequestInfo, '83780c0b').length === 1 &&
      findPatternOffsets(g.DoUpRequestInfo, '807814000f84').length === 1 &&
      findPatternOffsets(g.DoUpRequestInfo, '83780c0c').length === 1 &&
      findPatternOffsets(g.DoUpRequestInfo, '83780c0b')[0] <
        findPatternOffsets(g.DoUpRequestInfo, '807814000f84')[0] &&
      findPatternOffsets(g.DoUpRequestInfo, '807814000f84')[0] <
        findPatternOffsets(g.DoUpRequestInfo, '83780c0c')[0],
    'mode 0xb has sole forced-disconnect call; mode 0xc message/log only',
  );

  const fixtures = buildFixtures();
  assert(
    'fixture_dirty_all_bits',
    fixtures.dirtyFixture.dirtyMask === 0x3fff &&
      fixtures.dirtyFixture.allBitsSet &&
      fixtures.dirtyFixture.pulsePinnedAtFirstDirtyRequest,
    JSON.stringify(fixtures.dirtyFixture),
  );
  assert(
    'fixture_save_failure_and_commit_defect',
    fixtures.saveFixture.failureAtItem.result === 0 &&
      fixtures.saveFixture.failureAtItem.trace.includes('rollback_transaction') &&
      fixtures.saveFixture.commitFailureDefect.result === 1 &&
      fixtures.saveFixture.commitFailureDefect.dirtyAfter === 0 &&
      fixtures.saveFixture.commitFailureDefect.committed === false,
    'failure rolls back; commit failure is reported as success by original shape',
  );
  assert(
    'fixture_item_rearm_split',
    fixtures.saveFixture.itemRearmStatus2.dirtyAfter === 0x20 &&
      fixtures.saveFixture.itemRearmStatus5.dirtyAfter === 0x20 &&
      fixtures.saveFixture.saveBothRearmStatus2.dirtyAfter === 0x20 &&
      fixtures.saveFixture.saveBothNoRearmStatus5.dirtyAfter === 0,
    'save_player re-arms status 2/5; save_both re-arms status 2 only',
  );
  assert(
    'fixture_cross_zone_duplicate_and_timeout',
    fixtures.crossZoneFixture.initialEnter === 'added' &&
      fixtures.crossZoneFixture.duplicateRejected === 'rejected-duplicate-uid-char-mismatch' &&
      fixtures.crossZoneFixture.moved === 'moved' &&
      fixtures.crossZoneFixture.beforeDue === 0 &&
      fixtures.crossZoneFixture.atDue === 1 &&
      fixtures.crossZoneFixture.usingAfter.length === 0 &&
      fixtures.crossZoneFixture.charCountAfter === 0,
    JSON.stringify(fixtures.crossZoneFixture),
  );
  assert(
    'fixture_gm_authorization_matrix',
    fixtures.gmAuthMatrix.selfModeSet.find((row) => row.selfLevel === 3 && row.requestLevel === 7).allowed === false &&
      fixtures.gmAuthMatrix.numberCommands.find((row) => row.selfLevel === 6 && row.command === '0x598').allowed === false &&
      fixtures.gmAuthMatrix.numberCommands.find((row) => row.selfLevel === 7 && row.command === '0x598').allowed === true,
    'no elevation; rate commands require >6',
  );
  assert(
    'fixture_ban_matrix',
    fixtures.banMatrix.rows[0].forcedDisconnect === 2 &&
      fixtures.banMatrix.rows[1].forcedDisconnect === null &&
      fixtures.banMatrix.rows[2].punishResult === 0 &&
      fixtures.banMatrix.rows[3].relieveResult === 0 &&
      fixtures.banMatrix.rows[4].relieveResult === 1 &&
      fixtures.banMatrix.auditBinding.dbAffectedRowsChecked === false,
    'online/offline ban-relieve matrix and audit gaps',
  );
  assert(
    'fixture_anticheat_matrix',
    fixtures.antiCheatMatrix.speedHack[0].log === true &&
      fixtures.antiCheatMatrix.speedHack[1].log === false &&
      fixtures.antiCheatMatrix.speedHack[2].log === false &&
      fixtures.antiCheatMatrix.speedHack[3].log === true &&
      fixtures.antiCheatMatrix.reportModes[0].gamedAction.includes('only when packet flag != 0'),
    'threshold and report mode expectations',
  );
  assert(
    'fixture_sql_log_redaction',
    fixtures.sqlLogFixture.rawInterpolationAllowsQuoteBreakout === true &&
      !JSON.stringify(fixtures.sqlLogFixture).includes('SYNTHETIC_PASSWORD_VALUE password'),
    'synthetic labels only; no credential string emitted in log fixture',
  );

  const findings = [
    {
      id: 'RR15-E96-01',
      grade: 'A',
      statement:
        'zoned request_save_player 使用统一 +0xf3b8 位图与 +0xf3bc 首次脏请求脉冲；14 个分部脏位与位掩码已逐函数字节锁定，后续请求只在 +0xf3bc==0 时写当前脉冲。',
    },
    {
      id: 'RR15-E96-02',
      grade: 'A',
      statement:
        'save_player 严格按 money→level_exp→craftskill→craftart→name→basic→skill→faction→spellbook→buffing→item→shortcut→recast→quest 顺序执行，任一步失败立即 rollback 并返回 0；begin_transaction 与 commit_transaction 的 bool 返回均被忽略，commit 失败后仍清空脏位并返回 1。',
    },
    {
      id: 'RR15-E96-03',
      grade: 'A',
      statement:
        '旧 item 脏位在成功路径按保存时 spawn 状态有条件重武装：save_player 对 status 2 或 5 重武装，save_both_players 只对 status 2 重武装；两者 commit 结果均不参与成功判定。',
    },
    {
      id: 'RR15-E96-04',
      grade: 'A',
      statement:
        '自动存档仅扫描 +0xf3b8!=0、过 3000 pulse 且 spawn/session 存在、spawn+0x184!=2 的玩家；每次最多保存 2 人并忽略 save_player 返回。gamed delayed leave 写 pulse+300，zoned tick 对 state 3/4/1 分别在 >29/>59/>19 秒超时后 real_disconnect。',
    },
    {
      id: 'RR15-E96-05',
      grade: 'A',
      statement:
        'zoned 事务 wrapper 只执行 begin/rollback/commit 文本 SQL 并返回 mysql_query 是否成功；`.text` 直接调用数为 5 begin / 46 rollback / 5 commit，全部来自 create_newchar、delete_char、save_player、save_both_players、save_player_corpse；gamed wrapper 存在但 `.text` 直接调用为 0，accountd 无 transaction wrapper。',
    },
    {
      id: 'RR15-E96-06',
      grade: 'A',
      statement:
        'create_newchar 在事务内创建 IChar 并插入 ICharEquipCarryBank/ICharFaction/ICharSkill/ICharSpellBook 四表；初始查询失败、结果集失败、重名、IChar INSERT SQL 失败四条早退路径无显式 rollback，begin/commit 返回值被忽略，且 IChar INSERT 后 mysql_store_result 非空路径存在同一 result 两次 mysql_free_result 的静态异常。',
    },
    {
      id: 'RR15-E96-07',
      grade: 'A',
      statement:
        'gamed DoUpEnterZone/DoUpLeaveZone/move_uid_to_zone/move_char_to_zone/del_expired_char 仅维护 zstatus 链表和 pulse 到期标记，不写持久 owner/epoch/fencing/idempotency key；重复 UID 不同 CharID 被拒绝，delayed leave 到期后释放凭据与计费状态但无跨进程持久事务或恢复日志。',
    },
    {
      id: 'RR15-E96-08',
      grade: 'A',
      statement:
        'canonical accountd DoUpLogin 在 read_account 后、认证分支前无条件把 packet 中明文密码写入 nwlog；两处 strncmp 直接比较 packet 密码与 DB 明文，read_account 以 %s 直接拼 login SQL，未见 hash/KDF 或 mysql escape 调用。',
    },
    {
      id: 'RR15-E96-09',
      grade: 'A/B',
      statement:
        'GM 模式门控由 zoned 检查 player+0x96：可设为自身等级或 0，不可提升；rate 类 0x598/0x599/0x59a 要求等级>6，其余数字/字符串命令只要求非零。gamed DoUpGMCmd/97 只按 charId 查角色，不做本地 GM flag 校验；成功日志仅记录 gm/target/days 或动作，无独立结构化 GM 审计表、请求号、来源 IP、影响行数或防篡改绑定。',
    },
    {
      id: 'RR15-E96-10',
      grade: 'A',
      statement:
        '速度异常只在 delta<500 或 delta>1500 时写 SPEEDHACK 日志并继续移动；反作弊依赖客户端自报模块名与 HackModuleList 匹配。mode 0 上报 0xa084 mode 0xb，gamed 仅在 packet+0x14 非零时强制断线；mode 1 上报 0xa084 mode 0xc，gamed 只发系统消息/记日志，不直接断线；其他 mode 走 0xa08e→gamed→0xa08f 路由。',
    },
    {
      id: 'RR15-E96-11',
      grade: 'A',
      statement:
        '三份启动脚本已按路径、字节数和 SHA-256 固定并脱敏扫描：分别有 2/2/1 行凭据样式字面量；产物只记录行号和计数，不输出任何明文凭据。',
    },
  ];

  const residuals = [
    {
      id: 'RR15-E96-R1',
      grade: 'C/D',
      boundary:
        '本轮未连接或写入 MySQL、未启动原服务，也未进行 commit/rollback 故障注入、进程崩溃恢复或在线跨 Zone 迁移；事务悬挂、双 free 与 commit 失败误判仅有静态控制流证据。',
      closeCondition:
        '在隔离克隆数据库中注入每一步 SQL 失败、连接中断与 commit 失败，记录实际事务状态、IChar/子表结果、锁等待与恢复日志；不得在共享原库执行。',
    },
    {
      id: 'RR15-E96-R2',
      grade: 'C/D',
      boundary:
        '负载均衡/会话层是否在进入 zoned/gamed 前补足 GM 权限、防重放或租约尚未做端到端动态验证；gamed 本地无 GM flag 校验只能作为静态信任边界结论。',
      closeCondition:
        '对隔离环境中的 accountd→gamed→zoned GM 管理链做双端授权、越权、重放、超时和审计篡改测试，并确认所有入口先经过强制鉴权。',
    },
    {
      id: 'RR15-E96-R3',
      grade: 'C/D',
      boundary:
        '反作弊只含静态模块表和阈值逻辑，未采集真实客户端进程上报、未验证真实可触发的绕过路径，也未证明未命中意味着安全。',
      closeCondition:
        '在隔离端到端环境中采集合法与异常客户端样本，验证 0x837a/0xa08e/0xa08f/0xa084 链路、断线条件、日志完整性及误报/漏报率。',
    },
    {
      id: 'RR15-E96-R4',
      grade: 'B/C',
      boundary:
        'gamed delayed leave 的 300 pulse 与 zoned tick 的 29/59/19 秒仅确认实现分支；不同 tick 频率下真实墙钟精度、重复进入竞争与旧会话到达仍缺动态事件交错证据。',
      closeCondition:
        '以可控时钟和网络延迟重放重复 EnterZone/LeaveZone、慢客户端与服务端 tick 抖动，确认旧请求不会在超时后复活角色。',
    },
    {
      id: 'RR15-E96-R5',
      grade: 'B',
      boundary:
        '未恢复全部 ICharLog 调用点的 ObjectType/Object/Action/Cause 业务枚举，也未证明所有 GM 动作都会落日志；本轮只确认 ICharLog 是角色行为投影且不是结构化 GM 审计。',
      closeCondition:
        '对 ICharLog 写点、日志表结构和 GM 命令分支做全量数据流映射，并核对保留周期与访问控制。',
    },
  ];

  const targetAcceptance = {
    note:
      '以下为未来实现/迁移目标合同，不是原版已存在的 lease/fencing/idempotency 语义，不得反向宣称原版具备这些机制。',
    requiredFields: [
      'migration_id',
      'account_uid',
      'char_id',
      'source_zone',
      'target_zone',
      'owner_epoch',
      'lease_expires_at',
      'fencing_token',
      'state',
      'idempotency_key',
      'committed_position',
    ],
    requiredGuarantees: [
      'commit-or-abort atomicity for character transfer and last-position update',
      'single active owner per char_id through epoch/fencing checks',
      'bounded lease recovery after process crash or lost connection',
      'idempotent client retry and server reconciliation',
      'operator action audit with actor, requestId, source, outcome and integrity protection',
      'no plaintext credential logging or raw SQL interpolation',
    ],
    nonGoals: [
      'do not treat pulse+300 as a durable lease',
      'do not treat ICharLog as a tamper-evident GM audit trail',
      'do not treat client module-report absence as proof of a clean client',
    ],
  };

  const persistenceContract = {
    schemaVersion: 1,
    round,
    scope: 'RR-15-U03 persistence timing, dirty bits, cooldown/lease boundary, rollback',
    dirtyMask: {
      field: '+0xf3b8',
      pulseField: '+0xf3bc',
      genericRequest: {
        function: 'request_save_player',
        address: z.request_save_player.addressHex,
        spanSha256: z.request_save_player.spanSha256,
        behavior:
          'sets +0xf3b8=0xffffffff; writes get_current_pulse() to +0xf3bc only when +0xf3bc==0',
      },
      entries: dirtyMasks,
    },
    savePlayer: {
      address: z.save_player.addressHex,
      size: z.save_player.size,
      spanSha256: z.save_player.spanSha256,
      orderedSteps: saveExpectedOrder,
      failurePolicy: 'first failing step rolls back and returns 0',
      beginResult: 'ignored',
      commitResult: 'ignored; dirty bits cleared and function returns 1 even when commit fails',
      itemRearm: {
        oldDirtyMaskRequired: 0x20,
        storedEnemySpawnStatuses: [2, 5],
        sessionOrSpawnMissing: 'pulse counter is cleared',
      },
      calls: saveTxCalls,
    },
    saveBothPlayers: {
      address: z.save_both_players.addressHex,
      size: z.save_both_players.size,
      spanSha256: z.save_both_players.spanSha256,
      playerStepOrder: bothExpectedSteps,
      rollbackPerSave: true,
      beginResult: 'ignored',
      commitResult: 'ignored',
      itemRearm: {
        oldDirtyMaskRequired: 0x20,
        storedEnemySpawnStatuses: [2],
        differenceFromSavePlayer: 'status 5 is not re-armed',
      },
    },
    readPlayer: {
      address: z.read_player.addressHex,
      size: z.read_player.size,
      spanSha256: z.read_player.spanSha256,
      callOrder: readExpected,
      returnCodes: {
        basicFailure: 0,
        itemFailureAfterPartialLoad: 2,
        otherLoadFailures: 'ignored in return value',
      },
    },
    readySavePlayer: {
      address: z.ready_save_player.addressHex,
      size: z.ready_save_player.size,
      spanSha256: z.ready_save_player.spanSha256,
      acceptedSpawnTypeMask: '((spawn+4 & 0xfffe) == 2)',
      positionGate: 'copy +0xbe8..+0xbf8 only when second argument != 0',
      setsDirtyMask: false,
    },
    savePoints: {
      spawnGotoZone: {
        address: z.spawn_goto_zone.addressHex,
        spanSha256: z.spawn_goto_zone.spanSha256,
        order: zoneSequence,
        saveResultChecked: false,
        connectFailureRollback: 'none observed',
      },
      realDisconnect: {
        address: z.real_disconnect.addressHex,
        spanSha256: z.real_disconnect.spanSha256,
        order: disconnectSequence,
        saveResultChecked: false,
      },
      saveAllPlayer: {
        address: z.save_all_player.addressHex,
        spanSha256: z.save_all_player.spanSha256,
        order: saveAllSequence,
        globalTransaction: false,
        saveResultChecked: false,
      },
      performAutosave: {
        address: z.perform_autosave.addressHex,
        spanSha256: z.perform_autosave.spanSha256,
        conditions: [
          '+0xf3b8 != 0',
          'pulse - +0xf3bc > 3000',
          'spawn and session present',
          'spawn+0x184 != 2',
        ],
        maxPlayersPerInvocation: 2,
        saveResultChecked: false,
      },
      crashSaveAll: {
        symbol: 'crash_save_all',
        conclusion: 'delegates to save_all_player; no global transaction or save-result gate observed',
      },
      zonedDisconnect: {
        address: z.DoUpDisconnect.addressHex,
        spanSha256: z.DoUpDisconnect.spanSha256,
        behavior:
          'reads packet+0xc bit0 and passes 0/1 to real_disconnect; null spawn deletes session',
      },
    },
    timeoutAndCooldown: {
      delayedLeavePulseOffset: '+0x4c',
      delayedLeavePulseDelta: 300,
      delayedLeaveFlagOffset: '+0x50',
      zonedTickExpirySeconds: {
        state1: 19,
        state3: 29,
        state4: 59,
        comparator: 'pulse - lastActivityPulse greater than threshold',
      },
      durableLeaseFound: false,
      fencingTokenFound: false,
      idempotencyKeyFound: false,
      note:
        'pulse+300 and fixed tick timeouts are in-memory cleanup rules, not durable leases or fencing.',
    },
    targetAcceptance,
  };

  const txWrapperRecords = [
    {
      process: 'zoned',
      symbols: zonedWrapperSql.map(([name]) => ({
        name,
        address: z[name].addressHex,
        size: z[name].size,
        spanSha256: z[name].spanSha256,
        returns: 'mysql_query() == 0',
      })),
      directTextCallCounts: {
        begin_transaction: 5,
        rollback_transaction: 46,
        commit_transaction: 5,
      },
      callers: zonedTxCallers,
    },
    {
      process: 'gamed',
      symbols: zonedWrapperSql.map(([name]) => ({
        name,
        address: g[name].addressHex,
        size: g[name].size,
        spanSha256: g[name].spanSha256,
        returns: 'mysql_query() == 0',
      })),
      directTextCallCounts: {
        begin_transaction: 0,
        rollback_transaction: 0,
        commit_transaction: 0,
      },
      callers: {},
    },
    {
      process: 'accountd',
      symbols: [],
      transactionWrappersPresent: false,
      note: 'login and account operations execute independent mysql_query calls',
    },
  ];

  const transactionMigrationContract = {
    schemaVersion: 1,
    round,
    scope: 'RR-15-U04 transaction, cross-zone migration, idempotency/fencing/recovery',
    transactionWrappers: txWrapperRecords,
    createNewchar: {
      address: z.create_newchar.addressHex,
      size: z.create_newchar.size,
      spanSha256: z.create_newchar.spanSha256,
      beginOffset: 0x13,
      commitOffset: 0x844,
      beginResultIgnored: true,
      commitResultIgnored: true,
      childTablePointerAddress: hex(tablePointerAddress),
      childTables: tableAddresses,
      rollbackCallOffsets: createRollbackCalls.map((entry) => entry.offset),
      missingRollbackEarlyExits: [
        { path: 'initial nativename select mysql_query failure', returnOffset: 0x75 },
        { path: 'initial nativename select mysql_store_result failure', returnOffset: 0xc0 },
        { path: 'duplicate nativename', returnOffset: 0x11a },
        { path: 'IChar insert mysql_query failure', returnOffset: 0x4e0 },
      ],
      staticAnomaly: {
        path: 'IChar INSERT store_result non-null',
        detail: 'mysql_free_result call sites at +0x566 and +0x5d3 are both reachable on the same result',
      },
      sqlTemplates: createStrings,
      postCommitAction: { call: 'db_log', offset: 0x857, thenReturn: 1 },
    },
    deleteChar: {
      address: z.delete_char.addressHex,
      size: z.delete_char.size,
      spanSha256: z.delete_char.spanSha256,
      beginOffset: 0x13,
      commitOffset: 0x584,
      rollbackCallOffsets: deleteRollback.map((entry) => entry.offset),
      gaps: [
        'first delete mysql_query failure logs and returns 0 without rollback',
        'PlayerCorpse select failure logs and continues',
        'begin/commit results ignored',
      ],
    },
    savePlayerCorpse: {
      address: z.save_player_corpse.addressHex,
      spanSha256: z.save_player_corpse.spanSha256,
      callShape: corpseSequence.map((entry) => entry.name),
      beginAndCommitResultsIgnored: true,
    },
    crossZoneMigration: {
      gamedDoUpEnterZone: {
        address: g.DoUpEnterZone.addressHex,
        spanSha256: g.DoUpEnterZone.spanSha256,
        persistence: 'memory zstatus linked-list update only',
        duplicateUidMismatch: 'send_forced_disconnect2 and reject',
        transactionCalls: 0,
        billingAndBanChecks: 'inline DB/status checks and forced disconnect; not atomic with zone ownership',
      },
      gamedDoUpLeaveZone: {
        address: g.DoUpLeaveZone.addressHex,
        spanSha256: g.DoUpLeaveZone.spanSha256,
        immediate:
          'packet+0xc==0: del_char_in_zone + clear_is_using',
        delayed:
          'packet+0xc!=0: pnode+0x50=1 and pnode+0x4c=pulse+300; no DB write',
      },
      gamedExpiry: {
        address: g.del_expired_char.addressHex,
        spanSha256: g.del_expired_char.spanSha256,
        zonesScanned: 600,
        condition: 'is_left && pulse_to_del < pulse',
        cleanup:
          'group/friend/guild/certified/is_using, usage seconds and billing hooks; no transaction or durable recovery journal',
      },
      listMoves: [
        {
          name: 'move_uid_to_zone',
          address: g.move_uid_to_zone.addressHex,
          spanSha256: g.move_uid_to_zone.spanSha256,
          bound: 600,
          transactionOrDbCalls: 0,
        },
        {
          name: 'move_char_to_zone',
          address: g.move_char_to_zone.addressHex,
          spanSha256: g.move_char_to_zone.spanSha256,
          bound: 600,
          transactionOrDbCalls: 0,
        },
      ],
      gamedDoUpDisconnect: {
        address: g.DoUpDisconnect.addressHex,
        spanSha256: g.DoUpDisconnect.spanSha256,
        behavior: 'del_all_char_in_zone and clear zone status; no transaction',
      },
    },
    accountdLoginAtomicity: {
      transactionWrappers: 0,
      independentCalls: ['read_account', 'set_is_using', 'set_user_certification_key', 'set_lastlogin'],
      note: 'no cross-query transaction around session claim and login audit',
    },
    durabilityAndLeaseBoundary: {
      originalDurableLeaseImplemented: false,
      originalFencingImplemented: false,
      originalIdempotencyKeyImplemented: false,
      originalRecoveryJournalImplemented: false,
      targetAcceptance,
    },
  };

  const gmSecurityContract = {
    schemaVersion: 1,
    round,
    scope: 'RR-15-U06 GM authorization, audit, redaction, ban, anti-cheat, threat model',
    credentialHandling: {
      canonicalAccountd: binarySpecs.find((spec) => spec.id === 'accountd'),
      excludedAlternateBuild: binarySpecs.find(
        (spec) => spec.id === 'accountd_alternate_game_build',
      ),
      plaintextPasswordLogFormat: loginPasswordFormat,
      passwordComparison: {
        function: 'DoUpLogin',
        address: a.DoUpLogin.addressHex,
        spanSha256: a.DoUpLogin.spanSha256,
        strncmpCallOffsets: strncmpOffsets,
        hashOrKdfObserved: false,
      },
      loginSql: {
        function: 'read_account',
        address: a.read_account.addressHex,
        spanSha256: a.read_account.spanSha256,
        template: loginSql,
        interpolation: 'raw sprintf %s; no mysql escape call observed',
      },
      startupScripts: scriptRecords,
    },
    gmAuthorization: {
      zoned: {
        gmMode: {
          address: z.DoUpGMMode.addressHex,
          spanSha256: z.DoUpGMMode.spanSha256,
          requirements: [
            'spawn exists and (spawn+4 & 0xfffe) == 2',
            'spawn+0x14 player pointer non-null',
            'player+0x96 nonzero',
            'requested level equals player+0x96 or is 0',
          ],
        },
        gmCmdNumber: {
          address: z.DoUpGmCmdNumber.addressHex,
          spanSha256: z.DoUpGmCmdNumber.spanSha256,
          dispatchBaseOpcode: '0x597',
          dispatchSpan: 12,
          tiers: {
            nonZeroOnly: ['0x597', '0x59b', '0x59c', '0x5a3'],
            levelGreaterThan6: ['0x598', '0x599', '0x59a'],
          },
        },
        gmCmdString: [
          {
            name: 'DoUpGmCmdString',
            address: z.DoUpGmCmdString.addressHex,
            spanSha256: z.DoUpGmCmdString.spanSha256,
            requirement: 'player+0x96 nonzero',
          },
          {
            name: 'DoUpGmCmdString97',
            address: z.DoUpGmCmdString97.addressHex,
            spanSha256: z.DoUpGmCmdString97.spanSha256,
            requirement: 'player+0x96 nonzero',
          },
        ],
      },
      gamed: {
        DoUpGMCmd: {
          address: g.DoUpGMCmd.addressHex,
          spanSha256: g.DoUpGMCmd.spanSha256,
          localGmFlagCheck: false,
          lookup: 'find_char_in_zone(zone, charId)',
        },
        DoUpGMCmd97: {
          address: g.DoUpGMCmd97.addressHex,
          spanSha256: g.DoUpGMCmd97.spanSha256,
          localGmFlagCheck: false,
          lookup: 'find_char_in_zone(zone, charId)',
        },
        trustBoundary:
          'Authorization must be proven in upstream ingress; local binary accepts the target GM charId without rechecking player+0x96.',
      },
      authorizationMatrixFixture: fixtures.gmAuthMatrix,
    },
    audit: {
      nwlogRecords: [
        'gm_punish_char(): gm %lu, target %s, %d days',
        'gm_relieve_char(): gm %lu, target %s',
        'gm_move_char(): gm %lu, target %s moved to bindpoint',
      ],
      dbCharacterActionLog: {
        tables: ['ICharLog'],
        projection:
          'ServerID,time,ZoneID,xPos,yPos,zPos,CharID,ObjectType,Object,Action,Cause',
        isGmAudit: false,
      },
      missingControls: [
        'request/correlation ID',
        'source IP/session identity beyond GM CharID',
        'structured outcome/reason code',
        'before/after values',
        'append-only or tamper-evident integrity',
        'failure-path structured audit record',
      ],
      note: 'Only three success-path GM log formats and character action projection are observed.',
    },
    ban: {
      gmPunish: {
        address: g.gm_punish_char.addressHex,
        spanSha256: g.gm_punish_char.spanSha256,
        daysGuard: 'days < 1 returns 0 without changing account',
        online: 'find online char → forced disconnect → set_user_banned → del_char_in_zone',
        offline: 'read_uid_by_name → optional find_char_uid → set_user_banned',
      },
      gmRelieve: {
        address: g.gm_relieve_char.addressHex,
        spanSha256: g.gm_relieve_char.spanSha256,
        online: 'rejected; target must be offline',
        offline: 'read_uid_by_name → clear_user_banned',
      },
      gmMove: {
        address: g.gm_move_char.addressHex,
        spanSha256: g.gm_move_char.spanSha256,
        online: 'DoGMCmd(command=3)',
        offline: 'update_char_location',
      },
      setUserBanned: {
        address: g.set_user_banned.addressHex,
        spanSha256: g.set_user_banned.spanSha256,
        sql: banSql,
        affectedRowsChecked: false,
        transactionWrapped: false,
      },
      clearUserBanned: {
        address: g.clear_user_banned.addressHex,
        spanSha256: g.clear_user_banned.spanSha256,
        sql: clearSql,
        affectedRowsChecked: false,
        transactionWrapped: false,
      },
      matrixFixture: fixtures.banMatrix,
    },
    antiCheat: {
      speedThreshold: {
        address: z.DoUpChangeVector.addressHex,
        spanSha256: z.DoUpChangeVector.spanSha256,
        warnWhen: 'deltaPulse < 500 or deltaPulse > 1500',
        action: 'log only; original movement path continues',
        logFormat: speedLog,
      },
      moduleTable: {
        countFunction: {
          address: z.count_hackmodule_table.addressHex,
          spanSha256: z.count_hackmodule_table.spanSha256,
        },
        readFunction: {
          address: z.read_hackmodule_table.addressHex,
          spanSha256: z.read_hackmodule_table.spanSha256,
          table: 'HackModuleList',
          recordStrideBytes: 0x44,
          moduleNameBytes: 0x40,
        },
        compareFunction: {
          address: z.check_hackmoduel_in_table.addressHex,
          spanSha256: z.check_hackmoduel_in_table.spanSha256,
          logFormat: '[HACKDETECT] name = %s',
          caseTransformation: 'uppercase copy',
        },
      },
      reportFlow: {
        clientIngress: 'zoned DoUpReportProcess',
        clientIngressAddress: z.DoUpReportProcess.addressHex,
        clientIngressSpanSha256: z.DoUpReportProcess.spanSha256,
        zonedToGamedStatus: '0xa084',
        reportForwarding: '0xa08e → gamed DoUpReportProcess → 0xa08f / DoReportProcess',
        remoteRequestInfo: {
          address: g.DoUpRequestInfo.addressHex,
          spanSha256: g.DoUpRequestInfo.spanSha256,
          mode0xb: 'system message; send_forced_disconnect2 only if packet+0x14 != 0',
          mode0xc: 'system message and log only; no direct forced disconnect',
        },
        trustBoundary:
          'Client-reported module list; no server-side attestation; non-hit does not establish absence of cheating.',
      },
      matrixFixture: fixtures.antiCheatMatrix,
    },
    threatModel: [
      {
        id: 'T-01',
        asset: 'Account credentials',
        issue: 'Plaintext password appears in log and is directly compared/stored as plaintext in Account query.',
        impact: 'Credential disclosure through log access or backup leakage; account takeover risk.',
        targetControl: 'Hash/KDF at rest, never log password, rotate existing credentials.',
      },
      {
        id: 'T-02',
        asset: 'Account/character data',
        issue: 'login and nativename SQL fragments concatenate attacker-controlled strings without escaping.',
        impact: 'SQL injection or auth/character integrity impact depending on upstream validation and DB privileges.',
        targetControl: 'Bound parameters or strict allow-list plus escaping at repository boundary.',
      },
      {
        id: 'T-03',
        asset: 'Player persistence',
        issue: 'begin/commit return ignored, commit failure reported success, create/delete early exits leave transaction open.',
        impact: 'Silent data loss, partial character creation/deletion, dangling locks/transactions.',
        targetControl: 'Fail-closed commit handling, explicit rollback on every error path, idempotent repository operations.',
      },
      {
        id: 'T-04',
        asset: 'Zone ownership/session',
        issue: 'Cross-zone transition is in-memory and has no durable owner/epoch/fencing/idempotency journal.',
        impact: 'Duplicate login, stale-session interference, split-brain or lost position after crash.',
        targetControl: 'Durable migration state machine with lease expiry, fencing token, idempotency and recovery reconciliation.',
      },
      {
        id: 'T-05',
        asset: 'GM authority/audit',
        issue: 'gamed trusts target GM charId; GM actions lack structured request/result audit and DB outcome checks.',
        impact: 'Unauthorized moderation if ingress is bypassed; incomplete forensic/audit trail.',
        targetControl: 'Signed/session-bound authorization at every process, RBAC policy, immutable structured audit.',
      },
      {
        id: 'T-06',
        asset: 'Anti-cheat integrity',
        issue: 'Movement anomaly only logs; module list and report mode are client-supplied.',
        impact: 'Speed hacking and report suppression/evasion; noisy or incomplete detection.',
        targetControl: 'Server-authoritative movement checks, independent telemetry, rate limits and explicit enforcement policy.',
      },
      {
        id: 'T-07',
        asset: 'Deployment secrets',
        issue: 'Three startup scripts contain inline credential-like literals.',
        impact: 'Secret exposure via source/backup/history and rotation drift.',
        targetControl: 'Protected secret injection, redaction, file permissions, secret rotation and scanning.',
      },
    ],
  };

  const schema = {
    schemaVersion: 1,
    round,
    evidenceGrades: {
      A: 'Byte-exact local binary/symbol/string/call-site evidence with deterministic span SHA-256 anchors.',
      'A/B': 'Direct static evidence plus decompiler/semantic interpretation whose runtime path still needs dynamic confirmation.',
      B: 'Static mapping or structural inference with partial runtime/source validation.',
      C: 'Contract/design or indirect evidence requiring integration validation.',
      'C/D': 'Not executed; requires isolated dynamic fault injection or end-to-end verification.',
      D: 'No direct executed evidence.',
    },
    artifacts: {
      'persistence-contract.json': 'RR-15-U03 persistence timing, dirty mask, save points and timeout boundaries.',
      'transaction-migration-contract.json': 'RR-15-U04 transaction callers, failure domains, zone migration and target durability contract.',
      'gm-security-contract.json': 'RR-15-U06 credential handling, GM authorization/audit, bans, anti-cheat and threat model.',
      'synthetic-fixtures.json': 'Explicitly synthetic acceptance fixtures not executed against original services.',
      'evidence.json': 'Input identities, assertions, findings, residuals and output manifest.',
    },
    syntheticFixturePolicy: {
      requireSyntheticOnlyTrue: true,
      noRealCredentialValues: true,
      noOriginalRuntimeClaim: true,
    },
  };

  const artifactPayloads = {
    schema,
    persistenceContract,
    transactionMigrationContract,
    gmSecurityContract,
    fixtures,
  };

  const outputDefinitions = [
    ['schema', 'schema.json', artifactPayloads.schema],
    ['persistenceContract', 'persistence-contract.json', artifactPayloads.persistenceContract],
    [
      'transactionMigrationContract',
      'transaction-migration-contract.json',
      artifactPayloads.transactionMigrationContract,
    ],
    ['gmSecurityContract', 'gm-security-contract.json', artifactPayloads.gmSecurityContract],
    ['fixtures', 'synthetic-fixtures.json', artifactPayloads.fixtures],
  ];

  const serializedOutputs = Object.fromEntries(
    outputDefinitions.map(([id, filename, value]) => {
      const text = stableJson(value);
      return [id, { filename, text, manifest: { path: `${outputDirectoryRelative}/${filename}`, bytes: byteLength(text), lines: lineCount(text), sha256: sha256(text) } }];
    }),
  );
  const outputManifest = Object.fromEntries(
    outputDefinitions.map(([id]) => [id, serializedOutputs[id].manifest]),
  );

  const evidence = {
    schemaVersion: 1,
    round,
    inputs: {
      binaries: binaryRecords,
      dependencies: dependencySpecs.map((spec) => ({
        id: spec.id,
        path: spec.relativePath,
        bytes: spec.bytes,
        sha256: spec.sha256,
      })),
      e85CrossChecks,
    },
    outputs: outputManifest,
    assertionSummary: {
      total: assertions.length,
      passed: assertions.filter((entry) => entry.passed).length,
      failed: assertions.filter((entry) => !entry.passed).length,
    },
    dirtyMaskSummary: {
      count: dirtyMasks.length,
      combinedMaskHex: hex(
        dirtyMasks.reduce((sum, entry) => sum | entry.mask, 0),
        8,
      ),
      entries: dirtyMasks.map(({ key, function: fnName, maskHex, spanSha256 }) => ({
        key,
        function: fnName,
        maskHex,
        spanSha256,
      })),
    },
    transactionSummary: {
      zoned: { begin: 5, rollback: 46, commit: 5 },
      gamed: { begin: 0, rollback: 0, commit: 0 },
      accountdTransactionWrappers: 0,
      rollbackPerCaller: rollbackCounts,
    },
    findings,
    residuals,
    targetAcceptance,
    assertions,
    readonlyBoundary: {
      originalBinaries: 'read-only local analysis; no original process launched',
      mysqlOrRuntimeMutation: false,
      realCredentialValuesEmitted: false,
      productRuntimeCodeModified: false,
      sharedIndexesOrCsvModified: false,
      gitOrGithubMutatedByVerifier: false,
    },
  };

  const evidenceText = stableJson(evidence);
  const evidenceManifest = {
    path: `${outputDirectoryRelative}/evidence.json`,
    bytes: byteLength(evidenceText),
    lines: lineCount(evidenceText),
    sha256: sha256(evidenceText),
  };

  if (writeMode) {
    fs.mkdirSync(outputDirectory, { recursive: true });
    for (const [id] of outputDefinitions) {
      fs.writeFileSync(
        path.join(outputDirectory, serializedOutputs[id].filename),
        serializedOutputs[id].text,
        'utf8',
      );
    }
    fs.writeFileSync(path.join(outputDirectory, 'evidence.json'), evidenceText, 'utf8');
  } else {
    const diskChecks = [
      ...outputDefinitions.map(([id]) => [id, serializedOutputs[id].filename, serializedOutputs[id].text]),
      ['evidence', 'evidence.json', evidenceText],
    ];
    for (const [id, filename, expected] of diskChecks) {
      const actualPath = path.join(outputDirectory, filename);
      assert(`readback_exists_${id}`, fs.existsSync(actualPath), actualPath);
      const actualText = fs.readFileSync(actualPath, 'utf8');
      assert(
        `readback_exact_${id}`,
        actualText === expected,
        `${sha256(actualText)} == ${sha256(expected)}`,
      );
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: evidence.assertionSummary,
        outputs: outputManifest,
        evidence: evidenceManifest,
        dirtyMasks: dirtyMasks.length,
        transactionCallers: rollbackCounts,
        findings: findings.length,
        residuals: residuals.length,
      },
      null,
      2,
    ),
  );
}

try {
  main();
} catch (error) {
  process.stderr.write(`${error.stack || error}\n`);
  process.stderr.write(
    `E96 assertions: ${assertions.filter((entry) => entry.passed).length}/${assertions.length} passed; ${
      assertions.filter((entry) => !entry.passed).length
    } failed\n`,
  );
  process.exitCode = 1;
}
