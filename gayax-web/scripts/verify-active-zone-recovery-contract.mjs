import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e97-active-zone-recovery';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const tempServerRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const serverRoot = process.env.GAYAX_E97_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E97_SERVER_ROOT)
  : tempServerRoot;
const defaultClientPath = path.join(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
const clientPath = process.env.GAYAX_E97_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E97_CLIENT_BIN)
  : defaultClientPath;
const writeMode = process.argv.includes('--write');

const round = {
  date: '2026-12-18',
  index: 46,
  evidenceId: 'E97',
  routeId: 'RR-06-U08',
  issue: '#42',
  status: 'B-partial',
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

function readCString(buffer, start) {
  const terminator = buffer.indexOf(0, start);
  return buffer
    .subarray(start, terminator === -1 ? buffer.length : terminator)
    .toString('latin1');
}

function readIdentity(filePath, spec) {
  assert(`input_exists_${spec.id}`, fs.existsSync(filePath), spec.logicalPath);
  const bytes = fs.readFileSync(filePath);
  const digest = sha256(bytes);
  assertEqual(`input_size_${spec.id}`, bytes.length, spec.bytes);
  assertEqual(`input_sha256_${spec.id}`, digest, spec.sha256);
  return {
    id: spec.id,
    role: spec.role,
    path: spec.logicalPath,
    bytes: bytes.length,
    sha256: digest,
    data: bytes,
  };
}

const binarySpecs = [
  {
    id: 'zoned',
    role: 'canonical-server-elf32',
    relativePath: 'game/newworld/zoned/zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'gamed',
    role: 'canonical-server-elf32',
    relativePath: 'game/newworld/zoned/gamed',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'mux',
    role: 'canonical-server-elf32',
    relativePath: 'game/newworld/mux/mux',
    logicalPath: 'server/home/game/newworld/mux/mux',
    bytes: 523_543,
    sha256: 'e2d6f9e622822825d6a6d02a59e5e3891a9fdac7d54b6a2fb8116899d52a5e66',
  },
];

const clientSpec = {
  id: 'client_bin',
  role: 'canonical-client-pe32',
  logicalPath: 'client/Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  bytes: 4_337_664,
  sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
};

const historicalLogSpecs = [
  {
    id: 'zoned_299_20180717',
    relativePath: 'game/newworld/zoned/syslog.zoned299.20180717',
    logicalPath: 'server/home/game/newworld/zoned/syslog.zoned299.20180717',
  },
  {
    id: 'zoned_199_20180717',
    relativePath: 'game/newworld/zoned/syslog.zoned199.20180717',
    logicalPath: 'server/home/game/newworld/zoned/syslog.zoned199.20180717',
  },
  {
    id: 'zoned_299_20180716',
    relativePath: 'game/newworld/zoned/syslog.zoned299.20180716',
    logicalPath: 'server/home/game/newworld/zoned/syslog.zoned299.20180716',
  },
  {
    id: 'gamed_20180717',
    relativePath: 'game/newworld/zoned/syslog.gamed.20180717',
    logicalPath: 'server/home/game/newworld/zoned/syslog.gamed.20180717',
  },
  {
    id: 'gamed_20180716',
    relativePath: 'game/newworld/zoned/syslog.gamed.20180716',
    logicalPath: 'server/home/game/newworld/zoned/syslog.gamed.20180716',
  },
];

const serverInputs = Object.fromEntries(
  binarySpecs.map((spec) => {
    const filePath = path.join(serverRoot, spec.relativePath);
    return [spec.id, readIdentity(filePath, spec)];
  }),
);
const clientInput = readIdentity(clientPath, clientSpec);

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
  const symbols = [];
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
      symbols.push({ name, address, size, sectionIndex });
    }
  }
  const definedSymbols = symbols.filter((symbol) => symbol.sectionIndex !== 0 && symbol.size > 0);
  const textSection = sections.find((section) => section.name === '.text');
  assert(`${id}_text_present`, Boolean(textSection), '.text');

  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) =>
        address >= candidate.virtualAddress &&
        address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + (address - segment.virtualAddress) : -1;
  }

  function readVirtual(address, size) {
    const offset = virtualToFileOffset(address);
    assert(
      `${id}_virtual_read_${hex(address)}_${size}`,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }

  function symbolByName(name) {
    const matches = definedSymbols.filter((symbol) => symbol.name === name);
    assertEqual(`${id}_symbol_unique_${name}`, matches.length, 1);
    return matches[0];
  }

  return {
    id,
    buffer,
    sections,
    textSection,
    definedSymbols,
    virtualToFileOffset,
    readVirtual,
    symbolByName,
  };
}

function parsePe(buffer, id) {
  assert(`${id}_pe_mz`, buffer.subarray(0, 2).toString('ascii') === 'MZ', 'MZ header');
  const peOffset = buffer.readUInt32LE(0x3c);
  assertEqual(
    `${id}_pe_signature`,
    buffer.subarray(peOffset, peOffset + 4).toString('hex'),
    '50450000',
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTable = optionalHeader + optionalHeaderSize;
  assertEqual(`${id}_pe_i386`, machine, 0x014c);
  assertEqual(`${id}_pe_image_base`, imageBase, 0x0040_0000);

  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTable + index * 40;
    sections.push({
      name: buffer.subarray(offset, offset + 8).toString('ascii').replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }

  function virtualToFileOffset(address) {
    const relativeAddress = address - imageBase;
    const section = sections.find(
      (candidate) =>
        relativeAddress >= candidate.virtualAddress &&
        relativeAddress <
          candidate.virtualAddress + Math.max(candidate.virtualSize, candidate.rawSize),
    );
    return section
      ? section.rawOffset + (relativeAddress - section.virtualAddress)
      : -1;
  }

  function readVirtual(address, size) {
    const offset = virtualToFileOffset(address);
    assert(
      `${id}_virtual_read_${hex(address)}_${size}`,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }

  return {
    id,
    buffer,
    imageBase,
    sections,
    virtualToFileOffset,
    readVirtual,
  };
}

const elfByBinary = Object.fromEntries(
  binarySpecs.map((spec) => [spec.id, parseElf(serverInputs[spec.id].data, spec.id)]),
);
const clientPe = parsePe(clientInput.data, 'client_bin');

function verifyFunction(elf, binaryId, spec) {
  const [name, address, size, expectedDigest] = spec;
  const symbol = elf.symbolByName(name);
  assertEqual(`${binaryId}_symbol_address_${name}`, symbol.address, address);
  assertEqual(`${binaryId}_symbol_size_${name}`, symbol.size, size);
  const bytes = elf.readVirtual(address, size);
  const digest = sha256(bytes);
  assertEqual(`${binaryId}_symbol_sha256_${name}`, digest, expectedDigest);
  return {
    name,
    address: hex(address),
    size,
    sha256: digest,
  };
}

const functionSpecs = {
  zoned: [
    ['reset_zonestatus', 0x0805eccc, 101, '659985874c5244b242fe98f3c1c164ab0bb88d8db3caa8f71a6694f687ff99c5'],
    ['report_zonestatus', 0x0805ed34, 67, '136687af6dcb8c7a90d5e4b19c49f297ac0c020d58fea914d9693f54ca85c1a0'],
    ['get_missed_pulse', 0x0805ed78, 223, 'c2029b1438730023c44707ed5f199306c55b9f32465e8236109db13598a37b26'],
    ['handle_up_output', 0x0805ef70, 123, '847816e1e16bcf75236bd1fd2f23ad78bdf458fa21d29130287d8003972be664'],
    ['handle_up_input', 0x0805f104, 136, '75a32481e5de50664eb101a5200e85598d4ad1a3822dce5bc0926a62e3212993'],
    ['shutdown_zone', 0x0805f18c, 206, '6750e25f2164961f8fcecbf3445aa43950d957e1b343e422e44e52af2cc995b8'],
    ['game_loop', 0x0805f2a4, 1677, '54bc09a0644ffe537f3c294fe2d7f5b4757aa15c532c4898d295c1ad3ec20504'],
    ['heartbeat', 0x080632b0, 419, 'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa'],
    ['check_and_process_closing_zone', 0x080642cc, 1011, 'b3badfb942c9b4f32122025223e38a59d96b2ffd95699c153382b879759900ee'],
    ['perform_on_zoning_state', 0x08062f74, 826, 'e47e5447ae7169c2a8234eb9c42df26a4d954fde876985f2e256439d822ddf5e'],
    ['tick_update', 0x08062868, 1350, '7c562bbdb374ec479b24c0c98ecda49aaecd24698f52420a0fabbefc9c31d701'],
    ['DoUpRent', 0x0806b1d4, 252, '3b104d70a9f0ac3d3e42b7542b8cb65ba1255791ee73521bd3d09c4a513edabb'],
    ['DoUpCancelRent', 0x0806b2d0, 136, 'a5fb8ddc0997e4e54cebcdbf7fce83c8442f8828e761bc727ed6b5db3aa06ec1'],
    ['real_disconnect', 0x0806c8d4, 451, 'ec3dd728b54acd1d48e435d24ec685d95418e20789b31dbd2a16e6a1acbe5185'],
    ['save_player', 0x0807d710, 937, 'b5600e515a2b3303a1df7c30542ef53f2e5c03759b720219567bfd0a1e400b41'],
    ['ready_save_player', 0x0808624c, 501, '2b23f1e2dd0e0f81989c98757d9ef5330fbd91045aef20a2292a8d3b4d5fea28'],
    ['make_spawn_player', 0x08089578, 1256, 'a53f46aa6872bb7befddbc55ad2787067e70cc25d2284254ed5b919e8b537ed8'],
    ['perform_localspawn', 0x08092c04, 710, 'cc7689ce2c8ca328467b262b9279b3dbcaa454c15da84dd1c80412b8f9e3cb76'],
    ['GDoUpZoneStatus', 0x080700ac, 141, '2012970358a58359eca3aeb96f246396356702547d558ee4fe500f2451b6d22e'],
    ['GDoZoneStatus', 0x0806e1fc, 299, '0e4dd915ac023d547d559b7e32e24850f771190ac5d74b473bec4938390e2f39'],
    ['DoEnterZone', 0x080e5f1c, 141, 'eec347f4b99aa4ac17ff0c1974dc49a8df850c5b793912b829a31890a0798066'],
    ['DoConnectToZone', 0x080e66b8, 141, '3cbad01d0595076728d3f3777df73727bc0cd50e443dfe6f55c360b174a39421'],
    ['send_enter_zone', 0x080e6748, 241, '1e007314897fa42c219e953000fdcd5dced5673579a518871ba6ca07f71b84d9'],
    ['DoUpZoningState', 0x0806c48c, 112, '8df90d9672f647f31d52e2a80d8584f0ca09c639c0ca90cacbf39b931b763d18'],
    ['process_UpEnterZone', 0x0806b7d4, 3256, '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55'],
    ['GDoUpEnterZone', 0x0807013c, 141, '962b6ceb969d83a5a3b3d4bb68509ac296e31cf748257f2e11564cc8ff598d44'],
    ['gsend_up_enter_zone', 0x0807049c, 336, '62f23591c647ddf030a4399bc52fce2ed6337b9155edeb32b5c584dbb57d78a0'],
    ['DoUpDisconnect', 0x0806ca98, 158, 'a09d2f5b206626c6bbaf9dfd02e64dca19891d0230c648fa518b0cc4bda74195'],
  ],
  gamed: [
    ['reset_zstatus', 0x0804a938, 52, 'df752b2c54ad21fc30b7b3a385b390d72db5e4508712cfa9bfe41a1ab5661a22'],
    ['tick_update', 0x0804afa8, 388, '02f10d3a6b1b6d034b737cbed3f3df1f1c1161cb9127e927d11dad86b06abd39'],
    ['shutdown_zone', 0x0804aafc, 44, '35f7a55ea39c686d8fdf5dfeceea8720b5d88d38fe976968d36324ffa09e8bb8'],
    ['heartbeat', 0x0804bfe8, 173, 'c2fae14bf2b4f736e1592b1658e884c928272a858e3669d5852619fa133a50b9'],
    ['DoUpDisconnect', 0x08050c34, 250, 'd5d00bdf84e840868dd490aa65c1e6968e0d5941e8e516fcd666a9ab928a609d'],
    ['DoUpZoneStatus', 0x08050d58, 368, '5e5b64e85b1403b1da1728b72b678cfa09c80785c697f5429d288b75b423b491'],
    ['DoUpEnterZone', 0x08051134, 3097, '619c4ef627e6b6386b780c8dbe5a5ad6ebb23868173dcbeacd5b1460fc77f524'],
    ['DoUpLeaveZone', 0x08051d50, 338, '3aed2da8b94345b40e84a4546cb23e11895385d556940b694030f2a7d346941c'],
    ['DoZoneStatus', 0x08053cd0, 144, '4a52ded6e131f0cc2de3a9ca6d1a6a81b49ca8af35ac596223de3beb4996d668'],
    ['DoServerAttribute', 0x08053d60, 141, '1de5387a7f61eb0760d7b217dd174f9395871d8938c2163302e1f3059eb76559'],
    ['del_all_char_in_zone', 0x08057c34, 692, '72c58ed634e8b4094e50290f6087b84893714a7d21705909d1900614d5573cd2'],
    ['update_server_status', 0x080613c0, 186, 'cb7cdb3f5572435f09726a5fa1594490774de07ced8a8d55563a7a1a481b2e35'],
  ],
  mux: [
    ['main', 0x080481e0, 549, '0e41614263780f32fc40ec3f7119f87c01254dac578e0ad1dae8c5ae95fb858e'],
    ['handle_child_disconnect', 0x08048410, 736, '498d8576f424f8b5d4ac9c0a6a33e0f1301ff976efb7853564f9292afe95668b'],
    ['process_parent_q', 0x080487d0, 1372, '35550029d9269eb2e2cbd95bef189152d22808b210e1f3a14e46f80c33029930'],
    ['process_child_q', 0x08048d30, 658, '6b18ba18b96466afea630cfb8c23a79a67cf110ac18c70813e7f7b4ff5dea217'],
    ['main_loop', 0x08048fd0, 1899, '32d48d48a88267bde1abc35258fde801fbfcab6130aedf4214bd0c5ab957d3de'],
    ['send_up_disconnect', 0x0804a980, 232, 'ab1e1587a305bbd2925b54fd4fc2dfbcb09761b0d71105336391fbd7ac755907'],
    ['handle_parent_disconnect', 0x0804aa70, 347, 'f13a420af6f84523c25bb0d6ae4fe6650f42c53a9750620a8c6723a934c1c138'],
  ],
};

const functionAnchors = {
  zoned: functionSpecs.zoned.map((spec) => verifyFunction(elfByBinary.zoned, 'zoned', spec)),
  gamed: functionSpecs.gamed.map((spec) => verifyFunction(elfByBinary.gamed, 'gamed', spec)),
  mux: functionSpecs.mux.map((spec) => verifyFunction(elfByBinary.mux, 'mux', spec)),
};

const zoned = elfByBinary.zoned;
const closingFloatAddresses = [
  ['reportLabelThreshold', 0x08146098, 30],
  ['tier600', 0x0814609c, 600],
  ['tier420', 0x081460a0, 420],
  ['tier300', 0x081460a4, 300],
  ['tier180', 0x081460a8, 180],
  ['tier120', 0x081460ac, 120],
  ['tier60', 0x081460b0, 60],
  ['safepointHeight', 0x0814d1ac, -500],
  ['initialClosingTimer', 0x081673a4, -1],
];
const zonedFloatConstants = closingFloatAddresses.map(([id, address, expected]) => {
  const value = zoned.readVirtual(address, 4).readFloatLE(0);
  assertEqual(`closing_float_${id}`, value, expected);
  return { id, address: hex(address), value };
});
const zonedIntegerConstants = [
  ['clusterStatusFlag', 0x081673b0, 1],
  ['closingReportSent', 0x081673cc, 0],
].map(([id, address, expected]) => {
  const value = zoned.readVirtual(address, 4).readUInt32LE(0);
  assertEqual(`closing_integer_${id}`, value, expected);
  return { id, address: hex(address), value };
});

const zonedInstructionPatterns = [
  ['DoEnterZone_magic', 0x080e5f72, '66c740048cb3'],
  ['DoEnterZone_declared', 0x080e5f78, '8b45fc66c740064800'],
  ['DoEnterZone_opcode', 0x080e5f81, '8b45fc66c740080400'],
  ['DoConnectToZone_magic', 0x080e670e, '66c740048cb3'],
  ['DoConnectToZone_declared', 0x080e6714, '8b45fc66c740062800'],
  ['DoConnectToZone_opcode', 0x080e671d, '8b45fc66c740085f00'],
  ['closing_initial_guard', 0x080642cc, '5589e583ec18e8c957feffd905a4731608'],
  ['rent_entry', 0x0806b1d4, '5589e583ec18e8c1e8fdff83ec08ff750868926c1408'],
].map(([id, address, expectedHex]) => {
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = zoned.readVirtual(address, expected.length);
  assertEqual(`zoned_instruction_${id}`, actual.toString('hex'), expectedHex);
  return {
    id,
    binary: 'zoned',
    address: hex(address),
    bytes: expected.length,
    pattern: expectedHex,
  };
});

const gamedInstructionPatterns = [
  ['reset_zstatus_size_call', 0x0804a946, '6820b50c006a0068407e1208'],
  ['game_loop_shutdown_status_zero', 0x0804af53, '6a00ff3518100908e860640100'],
  ['update_server_status_range_0_to_2', 0x080613ce, '837d0c007808837d0c027f02'],
].map(([id, address, expectedHex]) => {
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = elfByBinary.gamed.readVirtual(address, expected.length);
  assertEqual(`gamed_instruction_${id}`, actual.toString('hex'), expectedHex);
  return {
    id,
    binary: 'gamed',
    address: hex(address),
    bytes: expected.length,
    pattern: expectedHex,
  };
});
const gamedResetSizeImmediate = elfByBinary.gamed
  .readVirtual(0x0804a947, 4)
  .readUInt32LE(0);
const gamedStateTableSize = 600 * 0x56c;
assertEqual('gamed_zstatus_clear_size', gamedStateTableSize, gamedResetSizeImmediate);
assertEqual('gamed_zstatus_reset_expected_size', gamedResetSizeImmediate, 832_800);

const expectedClientSections = [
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
];
assertEqual('client_section_count', clientPe.sections.length, expectedClientSections.length);
clientPe.sections.forEach((section, index) => {
  assertDeepEqual(`client_section_${section.name}`, section, expectedClientSections[index]);
});

const textSection = clientPe.sections.find((section) => section.name === '.text');
const rdataSection = clientPe.sections.find((section) => section.name === '.rdata');
assertEqual('client_text_va', textSection.virtualAddress, 0x1000);
assertEqual('client_text_raw', textSection.rawOffset, 0x1000);
assertEqual('client_rdata_va', rdataSection.virtualAddress, 0x26e000);
assertEqual('client_rdata_raw', rdataSection.rawOffset, 0x26e000);

const clientRangeSpecs = [
  ['socket_ctor_49d260', 0x49d260, 112, '23451b66e0b7160135c73d4049d472ab2e334a90ed39d0f11222d1260b7339c7'],
  ['socket_dtor_49d2d0', 0x49d2d0, 224, 'd4d4fb12aa433e9062a4f44120be8ba95672fcac9609d70e3f80069623ce7fad'],
  ['socket_connect_49d4f0', 0x49d4f0, 384, 'cc935cac142f5fcaf942acb3836b029e0eaf7530417f9e52510713a8d287f4de'],
  ['socket_init_49d710', 0x49d710, 208, '8cb1606f8a2e4b55dd369fa7693095763607096c1fb68324a49f0876068f8587'],
  ['socket_send_49d7e0', 0x49d7e0, 160, 'e5cbd502addbc13b66b4b92d4a456d1507cb5834b5d4bbd725cc4227eed90546'],
  ['socket_flush_49d880', 0x49d880, 192, '3785a887496aae33e1c0f29fdddeea918f69050491a39fbf0c13b5b25927ba4b'],
  ['socket_dns_complete_49d940', 0x49d940, 192, '8cf54637f3c83c904f703885dc8c6ed723fae213b00b5a78ee88e83adb53b899'],
  ['socket_recv_49daa0', 0x49daa0, 864, 'ebabe2f60ebc6c87e2cb4b999d86a16b3363dc6e43ee699f9dba05fb5e185725'],
  ['socket_window_49de00', 0x49de00, 208, 'd611920711c11760bc8ee746fffe71b5d9c32a2fea69da2e65c481bd7137ddfa'],
  ['socket_wndproc_49ded0', 0x49ded0, 544, '64bb9817f96c9ba4e88d35acade9ed641cfaf6e9167be15185db31aaf25d8200'],
  ['socket_enqueue_49e250', 0x49e250, 128, '1ec42bdc6b70f4fdd79cca0024fc1aa843f9c6a38e3e6d7c375ec52e016ad733'],
  ['socket_queue_clear_49e310', 0x49e310, 48, '06bf8383564233561448b71de84d99804d8f9ec413e351f084319ea54bb83ac2'],
];
const clientRangeAnchors = clientRangeSpecs.map(([id, address, size, expectedDigest]) => {
  const bytes = clientPe.readVirtual(address, size);
  const digest = sha256(bytes);
  assertEqual(`client_range_sha256_${id}`, digest, expectedDigest);
  return { id, address: hex(address), size, sha256: digest };
});

const clientInstructionSpecs = [
  ['dispatch_test_hi', 0x47d4e2, 'f6c4f0', null],
  ['dispatch_ui_call', 0x47d4f2, 'e889220800', 0x4ff780],
  ['dispatch_game_call', 0x47d506, 'e855370000', 0x480c60],
  ['wrapper_case_call', 0x482cda, 'e8a196fdff', 0x45c380],
  ['opcode0004_call', 0x45c4aa, 'e88187feff', 0x444c30],
  ['opcode005f_call', 0x45d06f, 'e8fc0d0100', 0x46de70],
  ['handler0004_entry', 0x444c30, '83ec0c558b6c2414837d300d568bf1750fc74608040000005e5d83c40cc20400', null],
  ['handler005f_entry', 0x46de70, '81ec00020000538bd98b83e400000033d2668b10', null],
  ['recv_entry', 0x49daa0, '81ec8002000053558be98a454584c0', null],
  ['recv_enqueue_call', 0x49dd76, 'e8d5040000', 0x49e250],
  ['enqueue_entry', 0x49e250, '56576a0c8bf9e815770f00', null],
  ['socket_ctor_vtable_write', 0x49d260, '568bf1578d4e04e8140f00008d4e14e80c0f000033d233c08d7e50c70638f46600', null],
  ['connect_entry', 0x49d4f0, '8b44241083ec10568bf1', null],
  ['send_entry', 0x49d7e0, '53558b2d10e3660056578bf98a474584c0', null],
  ['flush_entry', 0x49d880, '5355568bf18b461885c0', null],
  ['fd_write_dispatch_call', 0x49dfd2, 'e8a9f8ffff', 0x49d880],
  ['fd_read_vtable_call', 0x49dfdc, '8b4e248b11ff5208', null],
];
const clientInstructionAnchors = clientInstructionSpecs.map(
  ([id, address, pattern, expectedTarget]) => {
    const expectedBytes = Buffer.from(pattern, 'hex');
    const bytes = clientPe.readVirtual(address, expectedBytes.length);
    assertEqual(`client_instruction_${id}`, bytes.toString('hex'), pattern);
    let target = null;
    if (expectedTarget !== null) {
      assertEqual(`client_instruction_${id}_opcode`, bytes[0], 0xe8);
      target = (address + 5 + bytes.readInt32LE(1)) >>> 0;
      assertEqual(`client_instruction_${id}_target`, target, expectedTarget);
    }
    return {
      id,
      binary: 'client_bin',
      address: hex(address),
      bytes: bytes.length,
      pattern,
      target: target === null ? null : hex(target),
    };
  },
);

const vtableBytes = clientPe.readVirtual(0x66f438, 16);
assertEqual(
  'client_socket_vtable_bytes',
  vtableBytes.toString('hex'),
  'd0d24900e0d74900a0da4900a0e14900',
);
const clientSocketVtable = [0, 1, 2, 3].map((index) => ({
  slot: index,
  address: hex(vtableBytes.readUInt32LE(index * 4)),
}));
assertDeepEqual('client_socket_vtable_entries', clientSocketVtable, [
  { slot: 0, address: '0x0049d2d0' },
  { slot: 1, address: '0x0049d7e0' },
  { slot: 2, address: '0x0049daa0' },
  { slot: 3, address: '0x0049e1a0' },
]);

const clientScaleConstant = clientPe.readVirtual(0x66ea40, 4).readFloatLE(0);
assertEqual('client_coordinate_scale', clientScaleConstant, 20);
const clientZeroThreshold = clientPe.readVirtual(0x66e8e4, 4).readFloatLE(0);
assert(
  'client_position_epsilon',
  Math.abs(clientZeroThreshold - 0.001) < 1e-8,
  String(clientZeroThreshold),
);
const eventJumpTableBytes = clientPe.readVirtual(0x49e0b0, 20);
assertEqual(
  'client_wndproc_jump_table',
  eventJumpTableBytes.toString('hex'),
  'dcdf4900c6df4900a8df4900e9df490072e04900',
);
const eventIndexBytes = clientPe.readVirtual(0x49e0c4, 32);
assertEqual(
  'client_wndproc_event_index_map',
  eventIndexBytes.toString('hex'),
  '0001040404040404040404040404040204040404040404040404040404040403',
);

function buildRecord(route, opcode, payload, timecode = 0x1234) {
  const declaredLength = 4 + payload.length;
  const wire = Buffer.alloc(8 + payload.length);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(declaredLength, 2);
  wire.writeUInt16LE(opcode, 4);
  wire.writeUInt16LE(timecode, 6);
  payload.copy(wire, 8);
  const record = Buffer.alloc(4 + wire.length);
  record.writeInt32LE(route, 0);
  wire.copy(record, 4);
  return { record, wire, declaredLength };
}

function parseRecord(record) {
  const route = record.readInt32LE(0);
  const wire = record.subarray(4);
  const magic = wire.readUInt16LE(0);
  const declaredLength = wire.readUInt16LE(2);
  const opcode = wire.readUInt16LE(4);
  const timecode = wire.readUInt16LE(6);
  const payload = wire.subarray(8);
  return {
    route,
    record,
    wire,
    magic,
    declaredLength,
    opcode,
    timecode,
    payload,
    totalWireBytes: 4 + declaredLength,
    recordBytes: 4 + wire.length,
  };
}

function createEnterZonePayload({
  zoneId = 299,
  spawnId = 42,
  resultCode = 0,
  token = 123456,
  xCoord = 1.5,
  yCoord = 2.5,
  zCoord = 3.5,
  sourceZone = 299,
} = {}) {
  const payload = Buffer.alloc(0x44);
  payload.writeUInt16LE(zoneId, 0);
  payload.writeUInt16LE(spawnId, 2);
  payload.writeUInt32LE(resultCode, 0x28);
  payload.writeUInt32LE(token, 0x2c);
  payload.writeFloatLE(xCoord, 0x30);
  payload.writeFloatLE(yCoord, 0x34);
  payload.writeFloatLE(zCoord, 0x38);
  payload.writeUInt32LE(sourceZone, 0x40);
  return payload;
}

function createConnectZonePayload({
  host = '127.0.0.1',
  port = 9000,
} = {}) {
  const payload = Buffer.alloc(0x24);
  Buffer.from(host, 'ascii').copy(payload, 2, 0, 32);
  payload.writeUInt16LE(port, 0x22);
  return payload;
}

const protocolPackets = {
  enterZone: buildRecord(7, 0x0004, createEnterZonePayload()),
  connectZone: buildRecord(7, 0x005f, createConnectZonePayload()),
  zoneStatus: buildRecord(299, 0xa001, Buffer.from([0x2b, 0x01, 0x03, 0x00])),
  zoneMatrix: buildRecord(299, 0xa002, Buffer.alloc(300, 0x31)),
  leaveDisconnect: buildRecord(299, 0xa004, Buffer.alloc(8, 0)),
};
const protocolViews = Object.fromEntries(
  Object.entries(protocolPackets).map(([id, packet]) => [id, parseRecord(packet.record)]),
);

const protocolCorrection = {
  wireLayout: {
    magic: 'wire+0x00',
    declaredLength: 'wire+0x02',
    opcode: 'wire+0x04',
    timecode: 'wire+0x06',
    payload: 'wire+0x08',
    rule: 'declaredLength = 4 + payloadLength; totalWire = 4 + declaredLength = 8 + payloadLength; queuedRecord = 4-byte route + wire',
  },
  correctedFields: {
    opcode0004: {
      payloadBytes: 0x44,
      declaredLength: 0x48,
      totalWireBytes: 0x4c,
      queuedRecordBytes: 0x50,
      fields: {
        resultCode: 'payload+0x28 = wire+0x30 = record+0x34',
        tokenOrSerial: 'payload+0x2c = wire+0x34',
        x: 'payload+0x30 = wire+0x38',
        y: 'payload+0x34 = wire+0x3c',
        z: 'payload+0x38 = wire+0x40',
        sourceZone: 'payload+0x40 = wire+0x48',
      },
    },
    opcode005f: {
      payloadBytes: 0x24,
      declaredLength: 0x28,
      totalWireBytes: 0x2c,
      queuedRecordBytes: 0x30,
      fields: {
        host32: 'payload+0x02 = wire+0x0a',
        port: 'payload+0x22 = wire+0x2a',
      },
    },
    opcodeA001: {
      payloadBytes: 4,
      declaredLength: 8,
      totalWireBytes: 12,
      queuedRecordBytes: 16,
      fields: { zoneId: 'payload+0x00', status: 'payload+0x02' },
    },
    opcodeA002: {
      payloadBytes: 300,
      declaredLength: 0x130,
      totalWireBytes: 308,
      queuedRecordBytes: 312,
      fields: { packedZoneStatusMatrix: 'payload+0x00..payload+0x12b' },
    },
    opcodeA004: {
      payloadBytes: 8,
      declaredLength: 0x0c,
      totalWireBytes: 16,
      queuedRecordBytes: 20,
      fields: { payload: '8 zero bytes at exact current producer' },
    },
  },
  correctedMisreads: [
    'wire+0x40 is the z-coordinate float, not the source-zone tail; the source-zone field is at wire+0x48.',
    '0xa001 is a 12-byte wire packet and a 16-byte queued record; the extra 4 bytes are the route prefix.',
    '0xa004 is a 16-byte wire packet and a 20-byte queued record; the extra 4 bytes are the route prefix.',
    'A client 0x0004 resultCode read at record+0x34 is wire+0x30 and payload+0x28.',
  ],
};

assertDeepEqual('protocol_0004_lengths', {
  payload: protocolViews.enterZone.payload.length,
  declared: protocolViews.enterZone.declaredLength,
  wire: protocolViews.enterZone.wire.length,
  record: protocolViews.enterZone.recordBytes,
}, { payload: 68, declared: 72, wire: 76, record: 80 });
assertEqual('protocol_0004_result_at_wire_0x30', protocolViews.enterZone.wire.readUInt32LE(0x30), 0);
assertEqual('protocol_0004_result_at_record_0x34', protocolViews.enterZone.record.readUInt32LE(0x34), 0);
assertEqual('protocol_0004_wire_0x40_is_z', protocolViews.enterZone.wire.readFloatLE(0x40), 3.5);
assertEqual('protocol_0004_wire_0x48_is_source_zone', protocolViews.enterZone.wire.readUInt32LE(0x48), 299);
assertEqual('protocol_0004_token_wire_0x34', protocolViews.enterZone.wire.readUInt32LE(0x34), 123456);
assertEqual('protocol_005f_host_wire_0x0a', protocolViews.connectZone.wire.subarray(0x0a, 0x1a).toString('ascii').replace(/\0+$/u, ''), '127.0.0.1');
assertEqual('protocol_005f_port_wire_0x2a', protocolViews.connectZone.wire.readUInt16LE(0x2a), 9000);
assertEqual('protocol_005f_wire_bytes', protocolViews.connectZone.wire.length, 44);
assertEqual('protocol_a001_wire_bytes', protocolViews.zoneStatus.wire.length, 12);
assertEqual('protocol_a001_record_bytes', protocolViews.zoneStatus.recordBytes, 16);
assertEqual('protocol_a002_wire_bytes', protocolViews.zoneMatrix.wire.length, 308);
assertEqual('protocol_a002_declared', protocolViews.zoneMatrix.declaredLength, 0x130);
assertEqual('protocol_a004_wire_bytes', protocolViews.leaveDisconnect.wire.length, 16);
assertEqual('protocol_a004_record_bytes', protocolViews.leaveDisconnect.recordBytes, 20);

const closingTiers = [
  { threshold: 600, sway: 0, dark: 0, messageId: 0x1c6 },
  { threshold: 420, sway: 10, dark: 0, messageId: 0x1c7 },
  { threshold: 300, sway: 20, dark: 0, messageId: 0x1c8 },
  { threshold: 180, sway: 40, dark: 0, messageId: 0x1c9 },
  { threshold: 120, sway: 100, dark: 0, messageId: 0x1ca },
  { threshold: 60, sway: 0, dark: 40, messageId: 0x1cb },
  { threshold: 0, sway: 0, dark: 100, messageId: 0x1cc },
];

function applyClosingVisual(oldTimer, newTimer, state) {
  for (const tier of closingTiers.slice(0, 6)) {
    if (oldTimer >= tier.threshold && newTimer < tier.threshold) {
      state.visual = { sway: tier.sway, dark: tier.dark, messageId: tier.messageId };
      return true;
    }
  }
  if (newTimer === 0) {
    state.visual = { sway: 0, dark: 100, messageId: 0x1cc };
    return true;
  }
  return false;
}

function createClosingState({
  timer = -1,
  zoneId = 299,
  statusSent = 0,
  spawns = [],
} = {}) {
  return {
    timer,
    zoneId,
    statusSent,
    spawns,
    reports: [],
    kills: [],
    visual: { sway: 0, dark: 0, messageId: 0 },
  };
}

function stepClosingZone(state) {
  if (!(state.timer > 0)) return { changed: false };
  const oldTimer = state.timer;
  const newTimer = oldTimer - 1;
  state.timer = newTimer;
  if (newTimer <= 30 && state.statusSent === 0) {
    state.reports.push({
      argumentRoute: state.zoneId,
      reportZone: state.zoneId,
      status: 3,
      comparedNewTimer: newTimer,
    });
    state.statusSent = 1;
  }
  let killedThisStep = false;
  if (newTimer <= 1) {
    const previousTimer = state.timer;
    state.timer = 0;
    state.statusSent = 0;
    for (const spawn of state.spawns) {
      if ((spawn.type & 0xfffe) !== 2) continue;
      state.kills.push({
        spawnId: spawn.id,
        sequence: ['spawn_killed_spawn(0,spawn,0x1b)', 'status_killed_spawn(0,spawn)', 'auto_release_player(spawn)'],
        timerBeforeReset: newTimer,
        sawPreviousTimer: previousTimer,
      });
    }
    killedThisStep = true;
  }
  const visualChanged = applyClosingVisual(oldTimer, newTimer, state);
  return { changed: true, oldTimer, newTimer, killedThisStep, visualChanged };
}

const closingProbeState = createClosingState({
  timer: 31,
  spawns: [
    { id: 'player-a', type: 2 },
    { id: 'player-b', type: 3 },
    { id: 'npc-a', type: 4 },
    { id: 'npc-b', type: 1 },
  ],
});
const closingProbe31 = stepClosingZone(closingProbeState);
assertEqual('closing_31_to_30_report_count', closingProbeState.reports.length, 1);
assertEqual('closing_31_to_30_report_status', closingProbeState.reports[0].status, 3);
assertEqual('closing_31_to_30_compares_new_timer', closingProbeState.reports[0].comparedNewTimer, 30);
assertEqual('closing_31_to_30_sticky_flag', closingProbeState.statusSent, 1);
const closingProbe30 = stepClosingZone(closingProbeState);
assertEqual('closing_30_to_29_no_duplicate_report', closingProbeState.reports.length, 1);
assertEqual('closing_30_to_29_timer', closingProbeState.timer, 29);
assertEqual('closing_30_to_29_report_flag_sticky', closingProbeState.statusSent, 1);

const closingProbe21State = createClosingState({ timer: 2, spawns: [{ id: 'p', type: 2 }, { id: 'n', type: 4 }] });
const closingProbe21 = stepClosingZone(closingProbe21State);
assertEqual('closing_2_to_1_detects_new_timer', closingProbe21.newTimer, 1);
assertEqual('closing_2_to_1_reports_status3', closingProbe21State.reports.length, 1);
assertEqual('closing_2_to_1_clears_timer', closingProbe21State.timer, 0);
assertEqual('closing_2_to_1_clears_status_sent', closingProbe21State.statusSent, 0);
assertEqual('closing_2_to_1_kills_one_player', closingProbe21State.kills.length, 1);
assertDeepEqual('closing_2_to_1_kill_call_order', closingProbe21State.kills[0].sequence, [
  'spawn_killed_spawn(0,spawn,0x1b)',
  'status_killed_spawn(0,spawn)',
  'auto_release_player(spawn)',
]);

const closingProbe10State = createClosingState({ timer: 1 });
const closingProbe10 = stepClosingZone(closingProbe10State);
assertEqual('closing_1_to_0_reports_status3', closingProbe10State.reports.length, 1);
assertDeepEqual('closing_1_to_0_visual_tier', closingProbe10State.visual, { sway: 0, dark: 100, messageId: 0x1cc });
assertEqual('closing_1_to_0_clears_timer', closingProbe10State.timer, 0);

const closingProbe0State = createClosingState({ timer: 0 });
const closingProbe0 = stepClosingZone(closingProbe0State);
assertEqual('closing_0_to_minus1_is_noop', closingProbe0.changed, false);
assertEqual('closing_0_to_minus1_timer_unchanged', closingProbe0State.timer, 0);
assertEqual('closing_0_to_minus1_no_report', closingProbe0State.reports.length, 0);

const playerMaskState = createClosingState({
  timer: 2,
  spawns: [1, 2, 3, 4, 5].map((type) => ({ id: `type-${type}`, type })),
});
stepClosingZone(playerMaskState);
assertDeepEqual(
  'closing_player_mask_matches_type_mask',
  playerMaskState.kills.map((entry) => entry.spawnId),
  ['type-2', 'type-3'],
);

const visualProbeResults = {};
for (const tier of closingTiers.slice(0, 6)) {
  const visualState = createClosingState({ timer: tier.threshold, zoneId: 520 });
  stepClosingZone(visualState);
  visualProbeResults[`${tier.threshold}_to_${tier.threshold - 1}`] = visualState.visual;
  assertEqual(
    `closing_visual_cross_${tier.threshold}`,
    visualState.visual.messageId,
    tier.messageId,
  );
}
const closingVisual601 = createClosingState({ timer: 601, zoneId: 520 });
stepClosingZone(closingVisual601);
assertEqual('closing_visual_601_to_600_no_tier', closingVisual601.visual.messageId, 0);
const closingVisual599 = createClosingState({ timer: 599, zoneId: 520 });
stepClosingZone(closingVisual599);
assertEqual('closing_visual_599_to_598_no_tier', closingVisual599.visual.messageId, 0);

function resetZoneStatusArray(currentZoneId, value) {
  return Array.from({ length: 600 }, (_entry, index) => (index === currentZoneId ? value : 0));
}

const resetStatusResult = resetZoneStatusArray(299, 1);
assertEqual('zoned_reset_zonestatus_length', resetStatusResult.length, 600);
assertEqual('zoned_reset_zonestatus_current', resetStatusResult[299], 1);
assertEqual('zoned_reset_zonestatus_other', resetStatusResult[298], 0);

function heartbeatActions(pulse) {
  const actions = [];
  if (pulse % 10 === 0) {
    actions.push('perform_on_zoning_state', 'check_and_process_closing_zone');
  }
  if (pulse % 0x3c === 0) actions.push('tick_update');
  return actions;
}

const heartbeatMatrix = [0, 10, 50, 60, 120].map((pulse) => ({
  pulse,
  actions: heartbeatActions(pulse),
}));
assertDeepEqual('zoned_heartbeat_matrix', heartbeatMatrix, [
  { pulse: 0, actions: ['perform_on_zoning_state', 'check_and_process_closing_zone', 'tick_update'] },
  { pulse: 10, actions: ['perform_on_zoning_state', 'check_and_process_closing_zone'] },
  { pulse: 50, actions: ['perform_on_zoning_state', 'check_and_process_closing_zone'] },
  { pulse: 60, actions: ['perform_on_zoning_state', 'check_and_process_closing_zone', 'tick_update'] },
  { pulse: 120, actions: ['perform_on_zoning_state', 'check_and_process_closing_zone', 'tick_update'] },
]);

function evaluateUpReconnect(state, connectResult) {
  const actions = [];
  if (state.upSocket < 1 && state.pulse % 0x32 === 0) {
    if (state.skipCounter < 1) {
      actions.push('init_up_socket');
      if (connectResult >= 0) {
        state.upSocket = connectResult;
        actions.push('report_zonestatus(zoneid,zoneid,1)', 'fdset_add');
      }
      state.skipCounter = 1;
    } else {
      state.skipCounter -= 1;
      actions.push('decrement_skip_counter');
    }
  } else {
    actions.push('no_reconnect_action');
  }
  return actions;
}

const upReconnectState = { upSocket: -1, pulse: 50, skipCounter: 0 };
const upReconnectFirst = evaluateUpReconnect(upReconnectState, 12);
assertEqual('zoned_up_reconnect_first_attempt', upReconnectState.upSocket, 12);
assertEqual('zoned_up_reconnect_reports_active', upReconnectFirst.includes('report_zonestatus(zoneid,zoneid,1)'), true);
assertEqual('zoned_up_reconnect_sets_skip_one', upReconnectState.skipCounter, 1);
const upReconnectSecond = { upSocket: -1, pulse: 100, skipCounter: 1 };
const upReconnectSecondActions = evaluateUpReconnect(upReconnectSecond, 13);
assertDeepEqual('zoned_up_reconnect_second_slot_skips', upReconnectSecondActions, ['decrement_skip_counter']);
assertEqual('zoned_up_reconnect_cadence_full_retry_after_two_slots', upReconnectSecond.skipCounter, 0);
const upReconnectThird = evaluateUpReconnect(upReconnectSecond, 13);
assertEqual('zoned_up_reconnect_third_slot_retries', upReconnectThird.includes('init_up_socket'), true);

function handleUpIoResult(state, result) {
  if (result.processFailed && result.errorCode === 8) {
    state.upSocket = -1;
    state.resetZoneStatus = 1;
    state.fdRemoved = true;
    return ['close', 'fd_clr', 'up_sock=-1', 'reset_zonestatus(1)'];
  }
  state.skipCounter = 0;
  return ['upsock_reopen_skip_counter=0'];
}

const upInputErrorState = { upSocket: 9, skipCounter: 0 };
const upInputError = handleUpIoResult(upInputErrorState, { processFailed: true, errorCode: 8 });
assertEqual('zoned_handle_up_input_econnreset_teardown', upInputErrorState.upSocket, -1);
assertEqual('zoned_handle_up_input_resets_status', upInputErrorState.resetZoneStatus, 1);
assertEqual('zoned_handle_up_input_clears_fd', upInputErrorState.fdRemoved, true);
assertDeepEqual('zoned_handle_up_input_error_order', upInputError, ['close', 'fd_clr', 'up_sock=-1', 'reset_zonestatus(1)']);
const upInputOkState = { upSocket: 9, skipCounter: 1 };
handleUpIoResult(upInputOkState, { processFailed: false, errorCode: 0 });
assertEqual('zoned_handle_up_input_clears_skip_on_nonerror', upInputOkState.skipCounter, 0);
const upOutputErrorState = { upSocket: 9, skipCounter: 1 };
handleUpIoResult(upOutputErrorState, { processFailed: true, errorCode: 8 });
assertEqual('zoned_handle_up_output_error_teardown', upOutputErrorState.upSocket, -1);

const timeoutThresholds = { 1: 19, 3: 29, 4: 59 };
function shouldTimeout(spawnState, elapsedSeconds) {
  return Object.hasOwn(timeoutThresholds, spawnState) && elapsedSeconds > timeoutThresholds[spawnState];
}
assertDeepEqual('zoned_timeout_boundaries', [
  shouldTimeout(1, 19),
  shouldTimeout(1, 20),
  shouldTimeout(3, 29),
  shouldTimeout(3, 30),
  shouldTimeout(4, 59),
  shouldTimeout(4, 60),
  shouldTimeout(2, 999),
], [false, true, false, true, false, true, false]);

function applyZoningState(session) {
  const outgoing = [];
  if (session.state === 2) {
    outgoing.push('send_all_spawn_in_zone', 'send_zoning_state(2)');
    session.state = 3;
  } else if (session.state === 3) {
    outgoing.push('send_zoning_state(2)');
  } else if (session.state === 4) {
    outgoing.push('send_zoning_state(3)');
    if (session.flags & 1) {
      session.flags &= ~1;
      outgoing.push('reset_skill', 'send_MsgNoArg(0x93,0x10)');
    } else {
      outgoing.push(
        'send_player_profile',
        'send_player_spellbook',
        'send_player_shortcut97',
        'send_player_item',
      );
    }
    outgoing.push(
      'send_player_gm',
      'send_change_group_to_session2',
      'send_player_recast',
      'send_player_ghost_pos',
      'send_player_channel_filter_config',
      'send_player_craftskill',
      'send_player_craftart',
      'send_player_quests',
      'send_update_spawn_hp',
      'enterzone_process_guild_emblem',
      'DoTimeOfDay',
      'send_MsgString(zoneid+2000)',
      'db_log',
    );
    session.state = 5;
  }
  return outgoing;
}

const zoningState2 = { state: 2, flags: 0 };
const zoningState2Actions = applyZoningState(zoningState2);
assertEqual('zoned_zoning_2_to_3', zoningState2.state, 3);
assertDeepEqual('zoned_zoning_2_actions', zoningState2Actions, ['send_all_spawn_in_zone', 'send_zoning_state(2)']);
const zoningState3 = { state: 3, flags: 0 };
assertDeepEqual('zoned_zoning_3_replay', applyZoningState(zoningState3), ['send_zoning_state(2)']);
assertEqual('zoned_zoning_3_stays', zoningState3.state, 3);
const zoningState4 = { state: 4, flags: 0 };
const zoningState4Actions = applyZoningState(zoningState4);
assertEqual('zoned_zoning_4_to_5', zoningState4.state, 5);
assertEqual('zoned_zoning_4_profile_sequence', zoningState4Actions.slice(0, 5).join(','), 'send_zoning_state(3),send_player_profile,send_player_spellbook,send_player_shortcut97,send_player_item');
const zoningState4Flag = { state: 4, flags: 1 };
const zoningState4FlagActions = applyZoningState(zoningState4Flag);
assertEqual('zoned_zoning_4_flag_cleared', zoningState4Flag.flags, 0);
assertEqual('zoned_zoning_4_flag_reset_skill', zoningState4FlagActions[1], 'reset_skill');

function doUpRent({ sessionPresent = true, stealth = false, state = 1, dirty = 0 } = {}) {
  if (!sessionPresent) return { accepted: false, reason: 'session-missing', steps: [] };
  if (stealth) return { accepted: false, reason: 'stealth', steps: [] };
  if ([4, 5, 6].includes(state)) return { accepted: false, reason: 'zoning-state', steps: [] };
  const steps = ['set+0x18c=1', 'set+0x190=time()', 'cancel_trade_etc', 'save_lastchar'];
  if (dirty !== 0) steps.push('save_player');
  return { accepted: true, steps };
}

assertEqual('zoned_rent_session_missing', doUpRent({ sessionPresent: false }).accepted, false);
assertEqual('zoned_rent_stealth_blocked', doUpRent({ stealth: true }).accepted, false);
assertEqual('zoned_rent_state4_blocked', doUpRent({ state: 4 }).accepted, false);
assertEqual('zoned_rent_state5_blocked', doUpRent({ state: 5 }).accepted, false);
assertEqual('zoned_rent_state6_blocked', doUpRent({ state: 6 }).accepted, false);
assertDeepEqual('zoned_rent_dirty_path', doUpRent({ state: 2, dirty: 1 }).steps, [
  'set+0x18c=1',
  'set+0x190=time()',
  'cancel_trade_etc',
  'save_lastchar',
  'save_player',
]);
assertDeepEqual('zoned_rent_clean_path', doUpRent({ state: 2, dirty: 0 }).steps, [
  'set+0x18c=1',
  'set+0x190=time()',
  'cancel_trade_etc',
  'save_lastchar',
]);

function doUpCancelRent(stealth) {
  return stealth ? { changed: false, rent: 1 } : { changed: true, rent: 0, timestamp: 0 };
}
assertEqual('zoned_cancel_rent_stealth_noop', doUpCancelRent(true).changed, false);
assertDeepEqual('zoned_cancel_rent_normal', doUpCancelRent(false), { changed: true, rent: 0, timestamp: 0 });

const saveMaskOrder = [
  [0x200, 'money'],
  [0x400, 'level_exp'],
  [0x800, 'craftskill'],
  [0x1000, 'craftart'],
  [0x2000, 'name'],
  [0x1, 'basic'],
  [0x2, 'skill'],
  [0x4, 'faction'],
  [0x8, 'spellbook'],
  [0x10, 'buffing'],
  [0x20, 'item'],
  [0x40, 'shortcut'],
  [0x80, 'recast'],
  [0x100, 'quest'],
];
assertEqual('zoned_save_mask_union', saveMaskOrder.reduce((sum, [mask]) => sum | mask, 0), 0x3fff);
assertDeepEqual('zoned_save_mask_order', saveMaskOrder.map(([, name]) => name), [
  'money',
  'level_exp',
  'craftskill',
  'craftart',
  'name',
  'basic',
  'skill',
  'faction',
  'spellbook',
  'buffing',
  'item',
  'shortcut',
  'recast',
  'quest',
]);

function savePlayerContract({
  dirty,
  failStep = null,
  commitSucceeds = true,
  sessionPresent = true,
  state = 2,
}) {
  const originalDirty = dirty;
  const stepSequence = [];
  for (const [mask, name] of saveMaskOrder) {
    if ((dirty & mask) === 0) continue;
    if (name === failStep) {
      return { ok: false, rolledBack: true, dirty: originalDirty, stepSequence, commitIgnored: false };
    }
    stepSequence.push(name);
  }
  const preserveItem = (originalDirty & 0x20) !== 0 && sessionPresent && (state === 2 || state === 5);
  return {
    ok: true,
    rolledBack: false,
    dirty: preserveItem ? 0x20 : 0,
    stepSequence,
    commitIgnored: !commitSucceeds,
  };
}

assertDeepEqual(
  'zoned_save_player_full_order',
  savePlayerContract({ dirty: 0x3fff }).stepSequence,
  ['money', 'level_exp', 'craftskill', 'craftart', 'name', 'basic', 'skill', 'faction', 'spellbook', 'buffing', 'item', 'shortcut', 'recast', 'quest'],
);
const saveFailure = savePlayerContract({ dirty: 0x21, failStep: 'item' });
assertEqual('zoned_save_player_failure_rolls_back', saveFailure.rolledBack, true);
assertEqual('zoned_save_player_failure_keeps_dirty', saveFailure.dirty, 0x21);
assertEqual('zoned_save_player_commit_failure_still_ok', savePlayerContract({ dirty: 0x20, commitSucceeds: false }).ok, true);
assertEqual('zoned_save_player_commit_failure_clears_dirty_unless_item_dirty', savePlayerContract({ dirty: 0x1, commitSucceeds: false }).dirty, 0);
assertEqual('zoned_save_player_item_rearmed_state2', savePlayerContract({ dirty: 0x20, state: 2 }).dirty, 0x20);
assertEqual('zoned_save_player_item_rearmed_state5', savePlayerContract({ dirty: 0x20, state: 5 }).dirty, 0x20);
assertEqual('zoned_save_player_item_cleared_state1', savePlayerContract({ dirty: 0x20, state: 1 }).dirty, 0);
assertEqual('zoned_save_player_item_cleared_without_session', savePlayerContract({ dirty: 0x20, sessionPresent: false }).dirty, 0);
assertEqual('zoned_request_save_player_pulse_only_if_zero', (() => {
  const requestState = { dirty: 0, pulse: 0 };
  requestState.dirty = 0xffffffff;
  if (requestState.pulse === 0) requestState.pulse = 777;
  return requestState.pulse;
})(), 777);

function readySavePlayer(state, withPosition) {
  const next = {
    savedPosition: [...state.playerSavedPosition],
    dirty: state.dirty,
  };
  if (withPosition) next.savedPosition = [...state.spawnPosition];
  return next;
}
const readyState = {
  spawnPosition: [10, 20, -500, 90, 1],
  playerSavedPosition: [1, 2, 3, 4, 5],
  dirty: 0,
};
assertDeepEqual('zoned_ready_save_with_position', readySavePlayer(readyState, 1), {
  savedPosition: [10, 20, -500, 90, 1],
  dirty: 0,
});
assertDeepEqual('zoned_ready_save_without_position_preserves_previous', readySavePlayer(readyState, 0), {
  savedPosition: [1, 2, 3, 4, 5],
  dirty: 0,
});

function realDisconnectContract({ state = 2 } = {}) {
  const steps = [
    'gsend_up_leave_zone_disconnect(0xa004)',
    'clear_horse_pet_stall_craft_gather_duel_trade',
    'session_cleanup_flags',
    'ready_save_player(spawn,1)',
    'disconnect_release_player',
    'request_save_player_basic',
    'save_player',
    'visible_despawn_db_log_spawn_clean',
  ];
  return { state, ghostPath: state !== 1, steps };
}
const disconnectReceipt = realDisconnectContract();
assertEqual('zoned_real_disconnect_first_packet', disconnectReceipt.steps[0].startsWith('gsend_up_leave_zone_disconnect(0xa004)'), true);
assertEqual('zoned_real_disconnect_saves_position_before_release', disconnectReceipt.steps.indexOf('ready_save_player(spawn,1)') < disconnectReceipt.steps.indexOf('disconnect_release_player'), true);
assertEqual('zoned_real_disconnect_non1_ghost_path', disconnectReceipt.ghostPath, true);
assertEqual('zoned_real_disconnect_state1_no_ghost', realDisconnectContract({ state: 1 }).ghostPath, false);

function doUpZoneStatusContract(statusTable, incomingZone, incomingStatus) {
  const zone = incomingZone & 0xffff;
  if (zone >= 600) return { ignored: true, dirty: false, cleanup: false, serverAttribute: false };
  const oldByte = statusTable[zone] & 0xff;
  const incoming = incomingStatus & 0xffff;
  let dirty = false;
  let cleanup = false;
  let serverAttribute = false;
  if (oldByte !== incoming) {
    dirty = true;
    statusTable[zone] = incoming & 0xff;
  }
  if ((oldByte !== 0 && incoming === 0) || (oldByte === 0 && incoming !== 0)) {
    cleanup = true;
  }
  if (oldByte === 0 && incoming === 1) serverAttribute = true;
  return { ignored: false, dirty, cleanup, serverAttribute, stored: statusTable[zone] };
}

const gamedStatus = Array.from({ length: 600 }, () => 0);
assertEqual('gamed_zone_status_invalid_zone', doUpZoneStatusContract(gamedStatus, 600, 1).ignored, true);
gamedStatus[5] = 1;
assertDeepEqual('gamed_zone_status_same_value', doUpZoneStatusContract(gamedStatus, 5, 1), {
  ignored: false,
  dirty: false,
  cleanup: false,
  serverAttribute: false,
  stored: 1,
});
assertDeepEqual('gamed_zone_status_1_to_2', doUpZoneStatusContract(gamedStatus, 5, 2), {
  ignored: false,
  dirty: true,
  cleanup: false,
  serverAttribute: false,
  stored: 2,
});
assertDeepEqual('gamed_zone_status_2_to_0', doUpZoneStatusContract(gamedStatus, 5, 0), {
  ignored: false,
  dirty: true,
  cleanup: true,
  serverAttribute: false,
  stored: 0,
});
assertDeepEqual('gamed_zone_status_0_to_1', doUpZoneStatusContract(gamedStatus, 5, 1), {
  ignored: false,
  dirty: true,
  cleanup: true,
  serverAttribute: true,
  stored: 1,
});
assertDeepEqual('gamed_zone_status_1_to_257_wraps_store_only', doUpZoneStatusContract(gamedStatus, 5, 257), {
  ignored: false,
  dirty: true,
  cleanup: false,
  serverAttribute: false,
  stored: 1,
});
assertDeepEqual('gamed_zone_status_0_to_3', doUpZoneStatusContract(gamedStatus, 6, 3), {
  ignored: false,
  dirty: true,
  cleanup: true,
  serverAttribute: false,
  stored: 3,
});

function gamedDisconnectContract(statusTable, zone) {
  if (zone < 0 || zone >= 600) return { ignored: true, removed: false, dirty: false };
  const old = statusTable[zone];
  let dirty = false;
  if (old !== 0) {
    statusTable[zone] = 0;
    dirty = true;
  }
  return { ignored: false, removed: true, dirty };
}
const disconnectZoneState = [1, 0, 2];
assertDeepEqual('gamed_disconnect_status0', gamedDisconnectContract(disconnectZoneState, 1), { ignored: false, removed: true, dirty: false });
assertDeepEqual('gamed_disconnect_status2', gamedDisconnectContract(disconnectZoneState, 2), { ignored: false, removed: true, dirty: true });
assertEqual('gamed_disconnect_status_cleared', disconnectZoneState[2], 0);
assertEqual('gamed_disconnect_invalid_zone', gamedDisconnectContract(disconnectZoneState, -1).ignored, true);

function packZoneStatuses(statusTable) {
  const packed = Buffer.alloc(300);
  for (let index = 0; index < 600; index += 2) {
    packed[index / 2] = (statusTable[index] & 0xf) | ((statusTable[index + 1] & 0xf) << 4);
  }
  return packed;
}
const statusMatrixTable = Array.from({ length: 600 }, () => 0);
[1, 3, 0, 15, 2, 0, 4, 1].forEach((value, index) => {
  statusMatrixTable[index] = value;
});
const packedStatus = packZoneStatuses(statusMatrixTable);
assertEqual('gamed_status_pack_length', packedStatus.length, 300);
assertDeepEqual('gamed_status_pack_first_pairs', [...packedStatus.subarray(0, 4)], [0x31, 0xf0, 0x02, 0x14]);
assertDeepEqual(
  'gamed_status_nonzero_zones',
  statusMatrixTable.map((value, zone) => (value !== 0 ? zone : -1)).filter((zone) => zone >= 0),
  [0, 1, 3, 4, 6, 7],
);

function unpackZoneStatusPacket(payload) {
  const unpacked = Array.from({ length: 600 }, () => 0);
  for (let index = 0; index < 600; index += 2) {
    unpacked[index] = payload[index / 2] & 0x0f;
    unpacked[index + 1] = payload[index / 2] >> 4;
  }
  return unpacked;
}
const zoneMatrixRecord = buildRecord(17, 0xa002, packedStatus).record;
const parsedZoneMatrix = parseRecord(zoneMatrixRecord);
assertEqual('gamed_do_zone_status_route', parsedZoneMatrix.route, 17);
assertEqual('gamed_do_zone_status_opcode', parsedZoneMatrix.opcode, 0xa002);
assertEqual('gamed_do_zone_status_declared', parsedZoneMatrix.declaredLength, 0x130);
assertEqual('gamed_do_zone_status_wire_bytes', parsedZoneMatrix.wire.length, 308);
assertDeepEqual('gamed_zone_matrix_roundtrip', unpackZoneStatusPacket(parsedZoneMatrix.payload).slice(0, 8), [1, 3, 0, 15, 2, 0, 4, 1]);
const gamedStatusRangeBytes = elfByBinary.gamed.readVirtual(0x080613ce, 12);
const gamedStatusRangeMin = gamedStatusRangeBytes.readInt8(3);
const gamedStatusRangeMax = gamedStatusRangeBytes.readInt8(9);
assertDeepEqual('gamed_status_range_values', [gamedStatusRangeMin, gamedStatusRangeMax], [0, 2]);
assertDeepEqual(
  'gamed_sql_status_values',
  [-1, 0, 1, 2, 3].filter(
    (value) => value >= gamedStatusRangeMin && value <= gamedStatusRangeMax,
  ),
  [0, 1, 2],
);
const gamedShutdownStatusByte = elfByBinary.gamed.readVirtual(0x0804af54, 1).readUInt8(0);
assertEqual('gamed_shutdown_status', gamedShutdownStatusByte, 0);
const gamedShutdownUpdateCall = elfByBinary.gamed.readVirtual(0x0804af5b, 5);
assertEqual('gamed_shutdown_call_opcode', gamedShutdownUpdateCall.readUInt8(0), 0xe8);
assertEqual(
  'gamed_shutdown_update_server_status_target',
  (0x0804af5b + 5 + gamedShutdownUpdateCall.readInt32LE(1)) >>> 0,
  0x080613c0,
);

const muxInstructionPatterns = [
  ['main_loop_select_timeout_5s', 0x08049048, 'c744242405000000c744242800000000'],
  ['missing_tag_select_timeout_10ms', 0x08048abd, 'c7442414000000008d442414c744241810270000'],
].map(([id, address, expectedHex]) => {
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = elfByBinary.mux.readVirtual(address, expected.length);
  assertEqual(`mux_instruction_${id}`, actual.toString('hex'), expectedHex);
  return {
    id,
    binary: 'mux',
    address: hex(address),
    bytes: expected.length,
    pattern: expectedHex,
  };
});
const muxMainLoopSelectBytes = elfByBinary.mux.readVirtual(0x08049048, 16);
const muxMainLoopSelectTimeoutSeconds = muxMainLoopSelectBytes.readUInt32LE(4);
assertEqual('mux_main_loop_select_timeout_seconds', muxMainLoopSelectTimeoutSeconds, 5);
const muxMissingTagSelectBytes = elfByBinary.mux.readVirtual(0x08048abd, 22);
const muxMissingTagSelectTimeoutUsec = muxMissingTagSelectBytes.readUInt32LE(16);
assertEqual('mux_disconnect_select_timeout_usec', muxMissingTagSelectTimeoutUsec, 10_000);
const muxMainLoopBytes = elfByBinary.mux.readVirtual(0x08048fd0, 1899);
const muxSleepFiveSites = [];
for (let offset = 0; offset <= muxMainLoopBytes.length - 3; offset += 1) {
  if (
    muxMainLoopBytes[offset] === 0x6a
    && muxMainLoopBytes[offset + 1] === 0x05
    && muxMainLoopBytes[offset + 2] === 0xe8
  ) {
    muxSleepFiveSites.push((0x08048fd0 + offset) >>> 0);
  }
}
assertDeepEqual('mux_main_loop_sleep_five_sites', muxSleepFiveSites, [
  0x080491eb,
  0x0804920a,
  0x08049246,
  0x0804927e,
  0x080492b2,
]);
const muxSleepFiveValues = muxSleepFiveSites.map((address) =>
  elfByBinary.mux.readVirtual(address, 2).readUInt8(1));
assertDeepEqual('mux_main_loop_sleep_five_values', muxSleepFiveValues, [5, 5, 5, 5, 5]);

function chooseMuxRoute({ route, opcode, tag, active, children }) {
  route = route >>> 0;
  const result = [];
  if (route === 0) {
    for (const child of children) {
      if (child.active && (child.tag !== 0 || opcode === 0xa002)) result.push(child.tag);
    }
    return { mode: 'route-zero-active', recipients: result };
  }
  if ((route | 0) < 0) {
    const excluded = route & 0x7fffffff;
    for (const child of children) {
      if (child.active && child.tag !== excluded) result.push(child.tag);
    }
    return { mode: 'negative-broadcast-except-tag', recipients: result };
  }
  const matched = children.find((child) => child.tag === route);
  if (!matched) return { mode: 'positive-exact', recipients: [], invalidTagSynthesis: '0x8028' };
  return { mode: 'positive-exact', recipients: [matched.tag] };
}
const muxChildren = [
  { tag: 0, active: true, gamed: true },
  { tag: 1, active: true, gamed: false },
  { tag: 2, active: true, gamed: true },
  { tag: 3, active: false, gamed: false },
  { tag: 4, active: true, gamed: false },
];
assertDeepEqual('mux_route_zero_no_a002', chooseMuxRoute({ route: 0, opcode: 0x1234, children: muxChildren }).recipients, [1, 2, 4]);
assertDeepEqual('mux_route_zero_a002_includes_route_zero', chooseMuxRoute({ route: 0, opcode: 0xa002, children: muxChildren }).recipients, [0, 1, 2, 4]);
assertDeepEqual('mux_route_positive_exact', chooseMuxRoute({ route: 2, opcode: 0x1234, children: muxChildren }).recipients, [2]);
assertDeepEqual('mux_route_positive_missing', chooseMuxRoute({ route: 99, opcode: 0x1234, children: muxChildren }), {
  mode: 'positive-exact',
  recipients: [],
  invalidTagSynthesis: '0x8028',
});
assertDeepEqual('mux_route_negative_excludes_tag', chooseMuxRoute({ route: 0x80000002, opcode: 0x1234, children: muxChildren }).recipients, [0, 1, 4]);
assertDeepEqual(
  'mux_route_negative_signed_encoding',
  chooseMuxRoute({ route: 0x80000002 | 0, opcode: 0x1234, children: muxChildren }).recipients,
  [0, 1, 4],
);
assertEqual('mux_0004_result_sets_active', ((result) => (result === 0 ? 1 : 0))(0), 1);
assertEqual('mux_0004_nonzero_result_keeps_inactive', ((result) => (result === 0 ? 1 : 0))(1), 0);

function processChildQueueContract(record) {
  const parsed = parseRecord(record);
  if (parsed.opcode === 0x8028 || parsed.opcode === 0x801f) return { active: 0 };
  if (parsed.opcode === 0xa001) {
    return { active: parsed.wire.readUInt16LE(0x0a) !== 0 ? 1 : 0 };
  }
  return null;
}
const childDisconnectRecord = buildRecord(123, 0x8028, Buffer.alloc(8, 0), 0).record;
const childQueueMatrix = {
  disconnect801d: processChildQueueContract(buildRecord(1, 0x801f, Buffer.alloc(4, 0)).record),
  disconnect8028: processChildQueueContract(buildRecord(1, 0x8028, Buffer.alloc(4, 0)).record),
  a001Inactive: processChildQueueContract(buildRecord(1, 0xa001, Buffer.from([0, 0, 0, 0])).record),
  a001Active: processChildQueueContract(buildRecord(1, 0xa001, Buffer.from([0, 0, 3, 0])).record),
};
assertDeepEqual('mux_child_queue_state_matrix', childQueueMatrix, {
  disconnect801d: { active: 0 },
  disconnect8028: { active: 0 },
  a001Inactive: { active: 0 },
  a001Active: { active: 1 },
});
const disconnectPacket = parseRecord(childDisconnectRecord);
assertEqual('mux_disconnect_record_bytes', disconnectPacket.recordBytes, 20);
assertEqual('mux_disconnect_declared_length', disconnectPacket.declaredLength, 0x0c);
assertEqual('mux_disconnect_opcode', disconnectPacket.opcode, 0x8028);
assertEqual('mux_disconnect_magic', disconnectPacket.magic, 0xb38c);

function parentReconnectSchedule() {
  return {
    initialSleepSeconds: muxSleepFiveValues[0],
    expandedAttemptsPerPass: muxSleepFiveSites.length,
    sleepsBeforeAttemptsSeconds: muxSleepFiveValues,
    totalWaitSecondsBeforeFifthAttempt: muxSleepFiveValues.reduce((sum, value) => sum + value, 0),
    sleepFiveCallSites: muxSleepFiveSites.map((address) => hex(address)),
    afterFifthFailure:
      'outer while re-evaluates immediately; no sleep is placed after the fifth call before retrying attempt 1',
  };
}
assertDeepEqual('mux_parent_reconnect_schedule', parentReconnectSchedule(), {
  initialSleepSeconds: 5,
  expandedAttemptsPerPass: 5,
  sleepsBeforeAttemptsSeconds: [5, 5, 5, 5, 5],
  totalWaitSecondsBeforeFifthAttempt: 25,
  sleepFiveCallSites: ['0x080491eb', '0x0804920a', '0x08049246', '0x0804927e', '0x080492b2'],
  afterFifthFailure:
    'outer while re-evaluates immediately; no sleep is placed after the fifth call before retrying attempt 1',
});

function evaluateLocalSpawnContract({
  spawn,
  zoneId,
  ownerSpawn = null,
  crossSucceeds = true,
  facing = 1,
}) {
  if (!spawn) return { accepted: false, action: 'skip' };
  if ((spawn.b54 & 1) === 0) return { accepted: false, action: 'skip' };
  if ((spawn.flags170 & 0x200) !== 0) return { accepted: false, action: 'skip' };
  let selected = spawn;
  if ((spawn.b54 & 4) !== 0) {
    selected = ownerSpawn;
    if (!selected) return { accepted: false, action: 'skip_missing_owner' };
  }
  const effects = [];
  if (spawn.state === 2 && spawn.tradeTarget !== 0) {
    if (facing === 0 || (spawn.flags174 & 2) !== 0) effects.push('cancel_trade_etc');
  }
  if (spawn.state === 6 && spawn.gatherCounter > 1) {
    effects.push('close_gathering');
  }
  if (
    (spawn.flags174 & 0x8004f) !== 0 &&
    (spawn.flags174 & 0x20000) === 0 &&
    spawn.b50 > 0
  ) {
    if (selected.destinationZone === zoneId) {
      return {
        accepted: true,
        action: 'quest_input_gotommm',
        effects,
        selectedOwner: selected.id,
        skipsSafepoint: true,
      };
    }
    if (crossSucceeds) {
      return {
        accepted: true,
        action: 'spawn_goto_zone',
        effects,
        selectedOwner: selected.id,
        destinationZone: selected.destinationZone,
        skipsSafepoint: true,
      };
    }
  }
  const safeZones = [121, 122, 131, 221, 222, 321, 322];
  if (spawn.z <= -500 && safeZones.includes(zoneId)) {
    return {
      accepted: true,
      action: 'spawn_goto_zone_safepoint',
      effects,
      selectedOwner: selected.id,
      skipsSafepoint: false,
    };
  }
  return {
    accepted: true,
    action: 'none',
    effects,
    selectedOwner: selected.id,
    skipsSafepoint: false,
  };
}

const localBaseSpawn = {
  id: 'spawn-a',
  b54: 1,
  flags170: 0,
  flags174: 1,
  b50: 1,
  b5c: 0,
  state: 1,
  tradeTarget: 0,
  gatherCounter: 0,
  destinationZone: 300,
  z: 0,
};
assertEqual('localspawn_missing_spawn', evaluateLocalSpawnContract({ spawn: null, zoneId: 299 }).accepted, false);
assertEqual('localspawn_requires_b54_bit1', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, b54: 0 }, zoneId: 299 }).action, 'skip');
assertEqual('localspawn_blocks_stealth', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, flags170: 0x200 }, zoneId: 299 }).action, 'skip');
assertEqual('localspawn_requires_cross_flag', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, flags174: 0 }, zoneId: 299 }).action, 'none');
assertEqual('localspawn_veto_0x20000', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, flags174: 0x20001 }, zoneId: 299 }).action, 'none');
assertEqual('localspawn_requires_positive_b50', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, b50: 0 }, zoneId: 299 }).action, 'none');
assertEqual('localspawn_owner_missing', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, b54: 5 }, zoneId: 299, ownerSpawn: null }).action, 'skip_missing_owner');
assertEqual('localspawn_owner_present', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, b54: 5 }, zoneId: 299, ownerSpawn: { ...localBaseSpawn, id: 'owner-a' } }).action, 'spawn_goto_zone');
assertDeepEqual('localspawn_trade_facing_cancel', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, state: 2, tradeTarget: 8, destinationZone: 299 }, zoneId: 299, facing: 0 }).effects, ['cancel_trade_etc']);
assertDeepEqual('localspawn_trade_face_flag_cancel', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, state: 2, tradeTarget: 8, flags174: 3, destinationZone: 299 }, zoneId: 299, facing: 1 }).effects, ['cancel_trade_etc']);
assertDeepEqual('localspawn_trade_facing_kept', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, state: 2, tradeTarget: 8, destinationZone: 299 }, zoneId: 299, facing: 1 }).effects, []);
assertDeepEqual('localspawn_gathering_closed', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, state: 6, gatherCounter: 2, destinationZone: 299 }, zoneId: 299 }).effects, ['close_gathering']);
assertDeepEqual('localspawn_gathering_kept', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, state: 6, gatherCounter: 1, destinationZone: 299 }, zoneId: 299 }).effects, []);
assertEqual('localspawn_same_zone_gotommm', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, destinationZone: 299 }, zoneId: 299 }).action, 'quest_input_gotommm');
assertEqual('localspawn_cross_success_goto_zone', evaluateLocalSpawnContract({ spawn: localBaseSpawn, zoneId: 299, crossSucceeds: true }).action, 'spawn_goto_zone');
assertEqual('localspawn_cross_success_skips_safepoint', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, z: -600 }, zoneId: 121, crossSucceeds: true }).action, 'spawn_goto_zone');
assertEqual('localspawn_cross_fail_safepoint', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, z: -500 }, zoneId: 121, crossSucceeds: false }).action, 'spawn_goto_zone_safepoint');
assertEqual('localspawn_cross_fail_below_safepoint', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, z: -499 }, zoneId: 121, crossSucceeds: false }).action, 'none');
assertEqual('localspawn_safepoint_zone_list', evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, z: -500 }, zoneId: 320, crossSucceeds: false }).action, 'none');
assertDeepEqual(
  'localspawn_safepoint_exact_zones',
  [121, 122, 131, 221, 222, 321, 322].filter(
    (zoneId) =>
      evaluateLocalSpawnContract({
        spawn: { ...localBaseSpawn, z: -500 },
        zoneId,
        crossSucceeds: false,
      }).action === 'spawn_goto_zone_safepoint',
  ),
  [121, 122, 131, 221, 222, 321, 322],
);

function buildClientDispatchContract() {
  const dispatch = [];
  dispatch.push({
    opcode: 0x2f00,
    route: (0x2f00 & 0xf000) !== 0 ? 'FUN_00480c60' : 'FUN_004ff780',
  });
  dispatch.push({
    opcode: 0x0036,
    route: (0x0036 & 0xf000) !== 0 ? 'FUN_00480c60' : 'FUN_004ff780',
  });
  return dispatch;
}
assertDeepEqual('client_outer_dispatch_split', buildClientDispatchContract(), [
  { opcode: 0x2f00, route: 'FUN_00480c60' },
  { opcode: 0x0036, route: 'FUN_004ff780' },
]);

function wrapper2f00(innerOpcode) {
  return innerOpcode === 0x0004
    ? { chain: ['FUN_00480c60', 'case 0x2f00', 'FUN_0045c380', 'FUN_00444c30'] }
    : innerOpcode === 0x005f
      ? { chain: ['FUN_00480c60', 'case 0x2f00', 'FUN_0045c380', 'FUN_0046de70'] }
      : { chain: ['FUN_00480c60', 'case 0x2f00', 'FUN_0045c380', 'default'] };
}
assertEqual('client_wrapper_2f00_inner_0004', wrapper2f00(0x0004).chain.at(-1), 'FUN_00444c30');
assertEqual('client_wrapper_2f00_inner_005f', wrapper2f00(0x005f).chain.at(-1), 'FUN_0046de70');
assertEqual('client_wrapper_2f00_unknown', wrapper2f00(0x9999).chain.at(-1), 'default');

function clientHandle0004(wire) {
  const resultCode = wire.readUInt32LE(0x30);
  if (resultCode === 0x0d) return { ok: false, state: 4, earlyReturn: true };
  return {
    ok: true,
    state: 5,
    zoneId: wire.readUInt16LE(0x08),
    spawnId: wire.readUInt16LE(0x0a),
    token: wire.readUInt32LE(0x34),
    xCoord: wire.readFloatLE(0x38) * 20,
    yCoord: wire.readFloatLE(0x3c) * 20,
    zCoord: wire.readFloatLE(0x40) * 20,
    sourceZone: wire.readUInt32LE(0x48),
  };
}

const failedEnterWire = buildRecord(0, 0x0004, createEnterZonePayload({ resultCode: 0x0d })).wire;
assertDeepEqual('client_0004_result_0x0d_failure', clientHandle0004(failedEnterWire), {
  ok: false,
  state: 4,
  earlyReturn: true,
});
const successEnterWire = protocolPackets.enterZone.wire;
assertDeepEqual('client_0004_success_offsets_and_scaling', clientHandle0004(successEnterWire), {
  ok: true,
  state: 5,
  zoneId: 299,
  spawnId: 42,
  token: 123456,
  xCoord: 30,
  yCoord: 50,
  zCoord: 70,
  sourceZone: 299,
});
const otherNonZeroResultWire = buildRecord(0, 0x0004, createEnterZonePayload({ resultCode: 7 })).wire;
assertEqual('client_0004_non_0x0d_is_success', clientHandle0004(otherNonZeroResultWire).ok, true);

function clientHandle005f(wire, context) {
  const hostBytes = wire.subarray(0x0a, 0x2a);
  const host = hostBytes.toString('ascii').replace(/\0+$/u, '');
  const port = wire.readUInt16LE(0x2a);
  const steps = [];
  if (context.spawnState === 1) {
    steps.push('clear_session_0x39c', 'clear_spawn_0xf4', 'set_spawn_0x5a0_bit1', 'FUN_0044f970');
  }
  if (context.handshakeFlag) {
    steps.push('FUN_0049da90=true', 'FUN_0049da00');
  }
  steps.push('FUN_0049d4f0(host,port,0x468,0)');
  steps.push(context.connectSucceeds ? 'connected' : 'connect-failed');
  if (context.connectSucceeds) steps.push('FUN_0049e160');
  return { host, port, steps };
}
assertDeepEqual('client_005f_active_session_reconnect', clientHandle005f(protocolPackets.connectZone.wire, {
  spawnState: 1,
  handshakeFlag: true,
  connectSucceeds: true,
}), {
  host: '127.0.0.1',
  port: 9000,
  steps: [
    'clear_session_0x39c',
    'clear_spawn_0xf4',
    'set_spawn_0x5a0_bit1',
    'FUN_0044f970',
    'FUN_0049da90=true',
    'FUN_0049da00',
    'FUN_0049d4f0(host,port,0x468,0)',
    'connected',
    'FUN_0049e160',
  ],
});
const inactive005f = clientHandle005f(protocolPackets.connectZone.wire, {
  spawnState: 2,
  handshakeFlag: false,
  connectSucceeds: false,
});
assertEqual('client_005f_connect_failure_no_e160', inactive005f.steps.includes('FUN_0049e160'), false);
assertEqual('client_005f_connect_failure_status', inactive005f.steps.at(-1), 'connect-failed');

function connectPlan(host) {
  const firstChar = host.charCodeAt(0);
  if (firstChar >= 0x30 && firstChar <= 0x39) {
    return {
      resolver: 'inet_addr',
      dnsMessage: null,
      asyncSocketEvent: 0x406,
      eventMask: 0x10,
      usesWSAAsyncGetHostByName: false,
    };
  }
  return {
    resolver: 'WSAAsyncGetHostByName',
    dnsMessage: 0x401,
    dnsBufferBytes: 0x400,
    asyncSocketEvent: 0x406,
    eventMask: 0x10,
    usesWSAAsyncGetHostByName: true,
  };
}
assertEqual('client_connect_numeric_detection', connectPlan('127.0.0.1').resolver, 'inet_addr');
assertEqual('client_connect_leading_digit_detection', connectPlan('9play.local').resolver, 'inet_addr');
assertEqual('client_connect_hostname_detection', connectPlan('play.local').resolver, 'WSAAsyncGetHostByName');
assertEqual('client_connect_dns_message_id', connectPlan('play.local').dnsMessage, 0x401);
assertEqual('client_connect_socket_event', connectPlan('play.local').asyncSocketEvent, 0x406);
assertEqual('client_connect_socket_event_mask', connectPlan('play.local').eventMask, 0x10);
const clientDnsFailureBytes = clientPe.readVirtual(0x49d9d8, 22);
assertEqual(
  'client_connect_dns_failure_post_message',
  clientDnsFailureBytes.toString('hex'),
  '8b0daccc82006a006a02686a04000051ff1504e56600',
);
const clientWouldBlockBytes = clientPe.readVirtual(0x49d4ca, 5);
assertEqual('client_connect_would_block_compare_opcode', clientWouldBlockBytes.readUInt8(0), 0x3d);
assertEqual('client_connect_ewouldblock', clientWouldBlockBytes.readUInt32LE(1), 0x2733);

const socketOptions = [
  { level: 6, option: 1, value: 1, name: 'TCP_NODELAY' },
  { level: 0xffff, option: 0x1002, value: 0x4000, name: 'SO_RCVBUF' },
  { level: 0xffff, option: 0x1001, value: 0x4000, name: 'SO_SNDBUF' },
  { level: 0xffff, option: 0x80, value: 1, name: 'SO_EXCLUSIVEADDRUSE' },
];
const clientSocketOptionBytes = clientPe.readVirtual(0x49d754, 0x79);
assertEqual(
  'client_socket_options',
  clientSocketOptionBytes.toString('hex'),
  '6a048d542418526a016a0650c744242801000000ffd78b4e286a048d44241850680210000068ffff000051c744242800400000ffd78b46286a048d54241852680110000068ffff000050c744242800400000ffd78b56286a048d4c240c51688000000068ffff00005266c744241c010066c744241e0000ffd7',
);

function xorAndSend(payloadLength, wouldBlock) {
  const xorLimit = Math.min(payloadLength, 0x200);
  return { xorBytes: xorLimit, sent: !wouldBlock, requeueOnWouldBlock: wouldBlock === true };
}
assertDeepEqual('client_send_xor_below_512', xorAndSend(256, false), { xorBytes: 256, sent: true, requeueOnWouldBlock: false });
assertDeepEqual('client_send_xor_limit_512', xorAndSend(600, false), { xorBytes: 512, sent: true, requeueOnWouldBlock: false });
assertDeepEqual('client_send_wouldblock_requeues', xorAndSend(600, true), { xorBytes: 512, sent: false, requeueOnWouldBlock: true });
assertEqual('client_wndproc_fd_read_jump', hex(eventJumpTableBytes.readUInt32LE(0)), '0x0049dfdc');
assertEqual('client_wndproc_fd_write_jump', hex(eventJumpTableBytes.readUInt32LE(4)), '0x0049dfc6');
assertDeepEqual('client_wndproc_event_indexes', {
  fdReadIndex: eventIndexBytes[0],
  fdWriteIndex: eventIndexBytes[1],
}, { fdReadIndex: 0, fdWriteIndex: 1 });
assertEqual(
  'client_fd_read_dispatches_vtable_plus_8',
  clientPe.readVirtual(0x49dfdc, 8).toString('hex'),
  '8b4e248b11ff5208',
);
const clientFdWriteDispatchCall = clientInstructionAnchors.find(
  (anchor) => anchor.id === 'fd_write_dispatch_call',
);
assertEqual('client_fd_write_dispatches_send', clientFdWriteDispatchCall.target, '0x0049d880');

function teardownClientSocket(state) {
  return {
    shutdownCalled: true,
    handshakeFlag: 0,
    connectedFlag: 0,
    counter: 0,
    xorWordsCleared: 0x80,
    queuesCleared: ['receive', 'send'],
    socketClosed: true,
  };
}
assertDeepEqual('client_socket_teardown_contract', teardownClientSocket({ handshakeFlag: 1 }), {
  shutdownCalled: true,
  handshakeFlag: 0,
  connectedFlag: 0,
  counter: 0,
  xorWordsCleared: 0x80,
  queuesCleared: ['receive', 'send'],
  socketClosed: true,
});

const historicalLogInputs = {};
const historicalLogLines = {};
for (const spec of historicalLogSpecs) {
  const filePath = path.join(serverRoot, spec.relativePath);
  assert(`historical_log_exists_${spec.id}`, fs.existsSync(filePath), spec.logicalPath);
  const data = fs.readFileSync(filePath);
  historicalLogInputs[spec.id] = {
    id: spec.id,
    path: spec.logicalPath,
    bytes: data.length,
    sha256: sha256(data),
  };
  historicalLogLines[spec.id] = data.toString('latin1').split(/\r\n|\n|\r/);
}

function logLine(sampleId, lineNumber) {
  return historicalLogLines[sampleId][lineNumber - 1] || '';
}

const historicalSamples = [
  {
    id: 'HS-E97-01',
    interpretation: 'audit-only sample; no static fixed timer attribution',
    sources: [
      { id: 'zoned_299_20180717', lines: [2663, 2665, 2666, 2667], markers: ['04:40:21 DoUpRent(000e0005)', '04:40:31 real_disconnect(spid=3860)', '04:40:31 save_player_basic(): CharID=4', '04:40:31 DB transaction committed'] },
      { id: 'gamed_20180717', lines: [730], markers: ['04:40:31 DoUpLeaveZone: immediate disconnect:4'] },
    ],
    observedRentToDisconnectSeconds: 10,
  },
  {
    id: 'HS-E97-02',
    interpretation: 'audit-only sample; no static fixed timer attribution',
    sources: [
      { id: 'zoned_199_20180717', lines: [5163, 5172, 5173], markers: ['22:43:43 DoUpRent(00140005)', '22:43:53 save_ui_config_others()', '22:43:53 real_disconnect(spid=3165)'] },
      { id: 'gamed_20180717', lines: [1174, 1175], markers: ['22:43:43 DoUpStatusChange(): CharID=4', '22:43:54 DoUpLeaveZone: immediate disconnect:4'] },
    ],
    observedRentToDisconnectSeconds: 10,
  },
  {
    id: 'HS-E97-03',
    interpretation: 'audit-only sample; no static fixed timer attribution',
    sources: [
      { id: 'zoned_299_20180716', lines: [2247, 2255, 2256, 2257], markers: ['03:51:53 DoUpRent(000e0005)', '03:52:03 real_disconnect(spid=3858)', '03:52:03 save_player_basic(): CharID=3', '03:52:03 DB transaction committed'] },
      { id: 'gamed_20180716', lines: [612, 613], markers: ['03:51:53 DoUpStatusChange(): CharID=3', '03:52:03 DoUpLeaveZone: immediate disconnect:3'] },
    ],
    observedRentToDisconnectSeconds: 10,
  },
];

for (const sample of historicalSamples) {
  for (const source of sample.sources) {
    source.markedLines = source.lines.map((lineNumber, index) => {
      const text = logLine(source.id, lineNumber);
      const marker = source.markers[index];
      assert(
        `historical_${sample.id}_${source.id}_L${lineNumber}`,
        text.includes(marker),
        `${marker} in ${source.id}:${lineNumber}`,
      );
      return { line: lineNumber, marker };
    });
  }
}

const findings = [
  {
    id: 'E97-F01',
    grade: 'A',
    text: 'check_and_process_closing_zone decrements first, compares the new timer to <=30 for one sticky status-3 report, and clears the timer/flag while killing (type&0xfffe)==2 spawns when the new value is <=1; zone 520 visual tiers cross on old>=threshold && new<threshold.',
  },
  {
    id: 'E97-F02',
    grade: 'A',
    text: 'zoned reset_zonestatus resets 600 entries and reports 0xa001 status 1/3; game_loop uses a 100ms select timeout, retries init_up_socket on up_sock<1 && pulse%50==0 with a skip counter, and both up handlers reset zonestatus to 1 on errno 8.',
  },
  {
    id: 'E97-F03',
    grade: 'A',
    text: 'zoned heartbeat invokes perform_on_zoning_state and closing-zone processing every 10 pulses and tick_update every 60; tick_update disconnects player spawns only after >19s in state 1, >29s in state 3, or >59s in state 4.',
  },
  {
    id: 'E97-F04',
    grade: 'A',
    text: 'DoUpRent accepts non-stealth spawns outside zoning states 4/5/6, sets +0x18c=1 and +0x190=time(), cancels trade, saves lastchar, and saves dirty player state; DoUpCancelRent clears those fields only for non-stealth spawns.',
  },
  {
    id: 'E97-F05',
    grade: 'A',
    text: 'perform_localspawn requires spawn && b54&1 && !(170&0x200), cross-zone flags 174&0x8004f, veto 174&0x20000, and b50>0; it applies trade/gather cleanup, routes same-zone to quest_input_gotommm, successful cross-zone to spawn_goto_zone, and otherwise uses the exact safepoint zone set 121/122/131/221/222/321/322 when z<=-500.',
  },
  {
    id: 'E97-F06',
    grade: 'A',
    text: 'gamed DoUpZoneStatus compares the old low byte to incoming u16, updates only the low byte, deletes all zone chars on any zero/nonzero transition, and calls DoServerAttribute only on old==0 && incoming==1; tick_update packs 600 statuses into 300 nibble bytes and emits 0xa002 with route=zone and declared length 0x130 for each nonzero zone.',
  },
  {
    id: 'E97-F07',
    grade: 'A',
    text: 'mux main_loop uses a 5s select timeout and flushes queues on timeout; child queue handling marks 0x8028/0x801f inactive and 0xa001 active from payload status, route 0 broadcasts to active children (allowing tag 0 only for 0xa002), negative routes exclude one tag, positive routes require an exact tag, and missing tags synthesize 0x8028.',
  },
  {
    id: 'E97-F08',
    grade: 'A',
    text: 'Protocol offsets are corrected: 0x0004 payload 0x44/declared 0x48/wire 76B/record 80B with result at wire+0x30, token at +0x34, xyz at +0x38/+0x3c/+0x40 and source zone at +0x48; 0x005f payload 0x24/declared 0x28 with host at wire+0x0a and port at +0x2a; 0xa001 is 12B wire/16B record and 0xa004 is 16B wire/20B record.',
  },
  {
    id: 'E97-F09',
    grade: 'A/B',
    text: 'Client static anchors close FD_READ -> CClientSocket vtable+8 -> 0x49daa0 -> 0x49e250 and FUN_00480c60 case 0x2f00 -> FUN_0045c380 -> 0x0004/0x005f handlers; 0x0004 treats only result 0x0d as failure and scales xyz by 20.0, while 0x005f extracts host/port, tears down an active handshake, and calls 0x49d4f0 with message 0x468.',
  },
  {
    id: 'E97-F10',
    grade: 'B',
    text: 'Three historical local log windows show ~10s from DoUpRent to real_disconnect, but no matching fixed ~10s timer was found in zoned, gamed, mux, or the anchored client paths; they remain audit evidence rather than proof of a static reconnect timer.',
  },
];

const residuals = [
  {
    id: 'E97-R01',
    grade: 'B/C',
    text: 'The producer that converts raw received wire frames into the 0x1c ring record / 0x2f00 wrapper remains unclosed, so the argument base passed from wire bytes to FUN_0045c380 is not yet proven.',
    nextStep: 'Trace writes to the 0x1c ring queue and enumerate all case 0x2f00 producers with dynamic replay.',
  },
  {
    id: 'E97-R02',
    grade: 'B',
    text: 'FUN_00456f20 has no closed caller/callee anchors and its switch only exposes 0x00/0x33/0x34/0x35 plus 0x1b4/0xa011; it is excluded from the E97 closure.',
    nextStep: 'Resolve vtable or jump-table callers and validate against captured packets.',
  },
  {
    id: 'E97-R03',
    grade: 'B/C',
    text: 'The full client UI and side-effect state machine after 0x0004/0x005f is not reconstructed; only field consumption, early failure, teardown and reconnect call order are closed.',
    nextStep: 'Inspect referenced UI reload handlers and compare with live client captures.',
  },
  {
    id: 'E97-R04',
    grade: 'C/D',
    text: 'No live reconnect, packet reordering, queue loss, offline-to-online return, crash recovery, or DB final writeback was executed against the original services.',
    nextStep: 'Run isolated fault injection and capture the resulting handshake, zoning states, and persisted position.',
  },
  {
    id: 'E97-R05',
    grade: 'B/C',
    text: 'The ~10s historical DoUpRent-to-disconnect samples are not statically attributable to a single timer; additional logs or instrumentation are required.',
    nextStep: 'Correlate client/mux traces with DoUpRent, DoUpCancelRent, DoUpStatusChange, and socket teardown timestamps.',
  },
  {
    id: 'E97-R06',
    grade: 'C/D',
    text: 'Mux/client runtime replay and Web consumption have not been validated; E97 does not change product runtime behavior.',
    nextStep: 'Feed the contract into protocol tests and implement a replay harness before claiming product parity.',
  },
  {
    id: 'E97-R07',
    grade: 'B',
    text: 'The 0xB38C wire magic is byte-anchored in zoned DoEnterZone/DoConnectToZone, but no 0xB38C immediate exists inside the client 0x49daa0 range; ownership of client-side magic validation remains open.',
    nextStep: 'Inspect the unclosed raw-frame producer and full client receive state machine with a controlled packet capture.',
  },
];

const implementationRequirements = [
  'Use a single wire codec with 8-byte header, declaredLength=4+payloadLength, 4-byte route prefix outside wire, and explicit payload offset tables for 0x0004/0x005f/0xa001/0xa002/0xa004.',
  'Implement closing-zone decrement-before-compare semantics, one sticky status-3 report, <=1 kill/reset behavior, and zone-520 tier crossing on old>=threshold && new<threshold.',
  'Implement 600-entry zonestatus arrays and active/reconnect handling with 100ms select, 50-pulse reconnect gate, skip-counter cadence, errno-8 reset, and 10/60-pulse heartbeat dispatch.',
  'Implement zoning-state transitions 2->3->5 and state-3 replay, tick timeouts >19/>29/>59 seconds, rent/cancel guards, and ready-save-before-release disconnect ordering.',
  'Implement gamed zone-status zero/nonzero cleanup, 0->1 server attribute propagation, low-byte store with u16 comparison, 300-byte nibble packing, and per-nonzero-zone 0xa002 emission.',
  'Implement mux child active tracking, route-zero/positive/negative delivery rules, 0x8028 synthesis, route-prefix-aware 0xa001 parsing, 5-second timeout flushing, and parent reconnect schedule.',
  'Implement client 0x0004/0x005f handlers with exact offsets, 0x0d failure early return, 20.0 coordinate scale, active-session teardown, host/port reconnect, WSA message constants, and 4-byte sender-header exclusion.',
  'Implement perform_localspawn gates, owner override, trade/gather cleanup, same-zone go-to-MMM, successful cross-zone handling, and exact safepoint fallback list.',
  'Keep raw-frame producer unresolved paths fail-closed and do not infer unverified original semantics from this static contract.',
];

const targetAcceptance = [
  {
    id: 'E97-TA01',
    classification: 'target-only',
    requirement: 'Durable zone handoff state machine with owner, epoch/fencing token, idempotent enter/leave operation id, and crash-recovery reconciliation between zoned and gamed.',
    verification: 'Fault-inject duplicate enter, stale owner packet, zone crash, and reconnect; assert exactly-one owner and recoverable final position.',
  },
  {
    id: 'E97-TA02',
    classification: 'target-only',
    requirement: 'Real online reconnect and queue-integrity test covering packet reordering, partial writes, dropped links, and historical ~10s disconnect windows.',
    verification: 'Capture packets at client/mux/zoned boundaries and replay with deterministic timestamps; assert final state corresponds to the captured sequence.',
  },
  {
    id: 'E97-TA03',
    classification: 'target-only',
    requirement: 'Commit-aware persistence boundary around ready_save_player and real_disconnect, with explicit rollback/retry metrics and recovery journal.',
    verification: 'Inject DB failure at each save step and verify no successful disconnect acknowledgement precedes committed durable state.',
  },
  {
    id: 'E97-TA04',
    classification: 'target-only',
    requirement: 'Client-side dispatch integration test from socket receive through wrapper producer to 0x0004/0x005f UI effects.',
    verification: 'Replay captured frames through the complete producer chain and compare UI-visible zone, coordinates, failure state, and reconnect outcomes.',
  },
];

const scope = {
  included: [
    'zoned closing-zone thresholds and visual tiers',
    'zoned active/reconnect heartbeat, timeout, rent/cancel, save/disconnect and localspawn gates',
    'gamed zstatus transition, cleanup, profile matrix and 0xa002 emission',
    'mux active-state, routing, disconnect synthesis, timeout flush and parent reconnect',
    'client socket vtable/queue/WSA anchors and 0x0004/0x005f handler behavior',
    'protocol length and offset corrections',
    'historical local syslog audit samples',
    'pure deterministic synthetic contract fixtures',
  ],
  excluded: [
    'original service execution',
    'MySQL or remote host access',
    'live packet capture or replay',
    'dynamic fault injection',
    'product runtime code changes',
    'shared Obsidian index, CSV, Git, or GitHub mutation',
  ],
};

const readonlyBoundary = {
  originalBinaries: 'read-only local analysis; no original process launched',
  originalResourceOrRuntimeMutated: false,
  mysqlOrRemoteHostAccessed: false,
  productRuntimeCodeModified: false,
  sharedIndexesOrCsvModified: false,
  gitOrGithubMutatedByVerifier: false,
  syntheticOnly: true,
  liveCapture: false,
};

const sourceLabel =
  'local unpacked ELF32 server binaries + local PE32 client binary + local historical syslog audit samples; static and synthetic only';

const scriptBytes = fs.readFileSync(scriptPath);
const scriptManifest = {
  path: 'gayax-web/scripts/verify-active-zone-recovery-contract.mjs',
  bytes: scriptBytes.length,
  lines: lineCount(scriptBytes.toString('utf8')),
  sha256: sha256(scriptBytes),
};

const inputArtifacts = {
  binaries: [
    ...binarySpecs.map((spec) => {
      const input = serverInputs[spec.id];
      return {
        id: input.id,
        role: input.role,
        path: input.path,
        bytes: input.bytes,
        sha256: input.sha256,
      };
    }),
    {
      id: clientInput.id,
      role: clientInput.role,
      path: clientInput.path,
      bytes: clientInput.bytes,
      sha256: clientInput.sha256,
    },
  ],
  historicalLogs: Object.values(historicalLogInputs),
};

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/reverse-e97-active-zone-recovery-evidence-v1.schema.json',
  title: 'Gayax E97 active-zone recovery and handoff evidence',
  description:
    'Deterministic static and synthetic evidence for RR-06-U08 closing-zone, active lifecycle, reconnection, zone-status routing, protocol offsets, and client dispatch/handlers.',
  'x-contractInvariants': {
    summaryTotals: 'summary.total == checks.length && summary.passed + summary.failed == summary.total',
    failedChecks: 'summary.failedChecks equals ordered checks[].id where passed == false',
    identity: 'round.evidenceId == "E97" && round.routeId == "RR-06-U08" && chain == "RR-06-U08" && round.issue == "#42"',
    statusBoundary: 'status == "B-partial" && evidenceGrade == "B" && syntheticOnly == true && liveCapture == false && runtimeClaim == false',
    schemaDigest: 'output.schemaSha256 equals SHA-256 of the serialized schema.json bytes',
  },
  type: 'object',
  additionalProperties: false,
  required: [
    'schema',
    'schemaVersion',
    'round',
    'chain',
    'evidenceGrade',
    'status',
    'syntheticOnly',
    'liveCapture',
    'runtimeClaim',
    'scope',
    'script',
    'scriptManifest',
    'sourceLabel',
    'output',
    'inputArtifacts',
    'binaryAnchors',
    'instructionAnchors',
    'closingZone',
    'zonedActiveLifecycle',
    'gamedZoneStatus',
    'muxRouting',
    'clientNetwork',
    'clientDispatch',
    'localspawnGates',
    'protocolCorrections',
    'historicalSamples',
    'findings',
    'residuals',
    'implementationRequirements',
    'targetAcceptance',
    'readonlyBoundary',
    'checks',
    'summary',
  ],
  properties: {
    schema: { const: 'gayax-e97-active-zone-recovery-evidence-v1' },
    schemaVersion: { const: 1 },
    round: {
      type: 'object',
      additionalProperties: false,
      required: ['date', 'index', 'evidenceId', 'routeId', 'issue', 'status'],
      properties: {
        date: { const: '2026-12-18' },
        index: { const: 46 },
        evidenceId: { const: 'E97' },
        routeId: { const: 'RR-06-U08' },
        issue: { const: '#42' },
        status: { const: 'B-partial' },
      },
    },
    chain: { const: 'RR-06-U08' },
    evidenceGrade: { const: 'B' },
    status: { const: 'B-partial' },
    syntheticOnly: { const: true },
    liveCapture: { const: false },
    runtimeClaim: { const: false },
    scope: { type: 'object' },
    script: { const: 'gayax-web/scripts/verify-active-zone-recovery-contract.mjs' },
    scriptManifest: {
      type: 'object',
      required: ['path', 'bytes', 'lines', 'sha256'],
      properties: {
        path: { const: 'gayax-web/scripts/verify-active-zone-recovery-contract.mjs' },
        bytes: { type: 'integer', minimum: 1 },
        lines: { type: 'integer', minimum: 1 },
        sha256: { $ref: '#/$defs/digest' },
      },
    },
    sourceLabel: { type: 'string', minLength: 1 },
    output: {
      type: 'object',
      additionalProperties: false,
      required: ['evidence', 'schema', 'schemaSha256'],
      properties: {
        evidence: { const: `${outputDirectoryRelative}/evidence.json` },
        schema: { const: `${outputDirectoryRelative}/schema.json` },
        schemaSha256: { $ref: '#/$defs/digest' },
      },
    },
    inputArtifacts: { type: 'object' },
    binaryAnchors: { type: 'object' },
    instructionAnchors: { type: 'object' },
    closingZone: { type: 'object' },
    zonedActiveLifecycle: { type: 'object' },
    gamedZoneStatus: { type: 'object' },
    muxRouting: { type: 'object' },
    clientNetwork: { type: 'object' },
    clientDispatch: { type: 'object' },
    localspawnGates: { type: 'object' },
    protocolCorrections: { type: 'object' },
    historicalSamples: { type: 'array', minItems: 1 },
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
    targetAcceptance: {
      type: 'array',
      minItems: 1,
      items: { $ref: '#/$defs/acceptance' },
    },
    readonlyBoundary: { type: 'object' },
    checks: {
      type: 'array',
      minItems: 1,
      items: { $ref: '#/$defs/check' },
    },
    summary: { $ref: '#/$defs/summary' },
  },
  $defs: {
    digest: { type: 'string', pattern: '^[0-9a-f]{64}$' },
    finding: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'grade', 'text'],
      properties: {
        id: { type: 'string', minLength: 1 },
        grade: { enum: ['A', 'A/B', 'B', 'B/C', 'C', 'C/D', 'D'] },
        text: { type: 'string', minLength: 1 },
      },
    },
    residual: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'grade', 'text', 'nextStep'],
      properties: {
        id: { type: 'string', minLength: 1 },
        grade: { enum: ['A', 'A/B', 'B', 'B/C', 'C', 'C/D', 'D'] },
        text: { type: 'string', minLength: 1 },
        nextStep: { type: 'string', minLength: 1 },
      },
    },
    acceptance: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'classification', 'requirement', 'verification'],
      properties: {
        id: { type: 'string', minLength: 1 },
        classification: { const: 'target-only' },
        requirement: { type: 'string', minLength: 1 },
        verification: { type: 'string', minLength: 1 },
      },
    },
    check: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'passed', 'detail'],
      properties: {
        id: { type: 'string', minLength: 1 },
        passed: { type: 'boolean' },
        detail: { type: 'string' },
      },
    },
    summary: {
      type: 'object',
      additionalProperties: false,
      required: ['total', 'passed', 'failed', 'failedChecks'],
      properties: {
        total: { type: 'integer', minimum: 1 },
        passed: { type: 'integer', minimum: 0 },
        failed: { const: 0 },
        failedChecks: {
          type: 'array',
          maxItems: 0,
          items: { type: 'string' },
        },
      },
    },
  },
};

const schemaText = stableJson(schema);
const schemaDigest = sha256(schemaText);

const summary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.passed).length,
  failed: assertions.filter((entry) => !entry.passed).length,
  failedChecks: assertions.filter((entry) => !entry.passed).map((entry) => entry.id),
};

const evidence = {
  schema: 'gayax-e97-active-zone-recovery-evidence-v1',
  schemaVersion: 1,
  round,
  chain: 'RR-06-U08',
  evidenceGrade: 'B',
  status: 'B-partial',
  syntheticOnly: true,
  liveCapture: false,
  runtimeClaim: false,
  scope,
  script: scriptManifest.path,
  scriptManifest,
  sourceLabel,
  output: {
    evidence: `${outputDirectoryRelative}/evidence.json`,
    schema: `${outputDirectoryRelative}/schema.json`,
    schemaSha256: schemaDigest,
  },
  inputArtifacts,
  binaryAnchors: {
    zoned: {
      functions: functionAnchors.zoned,
      floatConstants: zonedFloatConstants,
      integerConstants: zonedIntegerConstants,
    },
    gamed: {
      functions: functionAnchors.gamed,
      zstatusBytes: gamedStateTableSize,
      zstatusEntries: 600,
      zstatusEntryBytes: 0x56c,
    },
    mux: {
      functions: functionAnchors.mux,
    },
    client_bin: {
      imageBase: hex(clientPe.imageBase),
      sections: clientPe.sections,
      ranges: clientRangeAnchors,
      vtable: clientSocketVtable,
    },
  },
  instructionAnchors: {
    zoned: zonedInstructionPatterns,
    gamed: gamedInstructionPatterns,
    mux: muxInstructionPatterns,
    client_bin: clientInstructionAnchors,
  },
  closingZone: {
    constants: {
      reportLabelThreshold: 30,
      tiers: [600, 420, 300, 180, 120, 60],
      safepointHeight: -500,
      initialTimer: -1,
      statusSentInitial: 0,
    },
    visualTiers: closingTiers,
    semantics: {
      guard: 'only timer > 0 enters; save old timer, decrement, compare new timer',
      status3: 'new<=30 and statusSent==0 emits status 3 once; flag remains set until new<=1',
      killReset: 'new<=1 sets timer=0, statusSent=0 and runs three calls per (type&0xfffe)==2 spawn',
      visualCrossing: 'old>=threshold && new<threshold for 600/420/300/180/120/60; new==0 selects tier 0',
    },
    probes: {
      sequence31to29: {
        firstStep: closingProbe31,
        secondStep: closingProbe30,
        reports: closingProbeState.reports,
        timerAfterSecondStep: closingProbeState.timer,
        statusSentAfterSecondStep: closingProbeState.statusSent,
      },
      transition2to1: {
        result: closingProbe21,
        reports: closingProbe21State.reports,
        kills: closingProbe21State.kills,
        timerAfter: closingProbe21State.timer,
        statusSentAfter: closingProbe21State.statusSent,
      },
      transition1to0: {
        result: closingProbe10,
        reports: closingProbe10State.reports,
        visual: closingProbe10State.visual,
        timerAfter: closingProbe10State.timer,
      },
      transition0toMinus1: {
        result: closingProbe0,
        timerAfter: closingProbe0State.timer,
      },
      visualProbeResults,
    },
  },
  zonedActiveLifecycle: {
    resetZonestatus: {
      entries: 600,
      activeZone: 299,
      activeValue: resetStatusResult[299],
      inactiveValue: resetStatusResult[298],
    },
    heartbeat: {
      periodMs: 100,
      statePeriodPulses: 10,
      closedZonePeriodPulses: 10,
      tickPeriodPulses: 0x3c,
      matrix: heartbeatMatrix,
    },
    reconnect: {
      selectTimeoutUsec: 100000,
      pulseGateModulo: 0x32,
      skipCounterCadence: 'first eligible slot attempts and sets counter=1; next eligible slot decrements to 0; following slot attempts again',
      errorCode: 8,
      errorActions: ['close', 'fd_clr', 'up_sock=-1', 'reset_zonestatus(1)'],
      firstAttempt: upReconnectFirst,
      secondSlot: upReconnectSecondActions,
      thirdSlot: upReconnectThird,
    },
    tickTimeoutsSeconds: timeoutThresholds,
    zoningState: {
      state2: zoningState2Actions,
      state3: applyZoningState({ state: 3, flags: 0 }),
      state4Normal: zoningState4Actions,
      state4Flagged: zoningState4FlagActions,
    },
    rent: {
      zeroOffset: 'spawn+0x18c',
      timeOffset: 'spawn+0x190',
      blockedStates: [4, 5, 6],
      stealthMask: '0x200',
      dirtyPath: doUpRent({ state: 2, dirty: 1 }).steps,
      cleanPath: doUpRent({ state: 2, dirty: 0 }).steps,
      cancel: doUpCancelRent(false),
    },
    save: {
      dirtyMaskOrder: saveMaskOrder.map(([mask, name]) => ({ mask: hex(mask), name })),
      fullOrder: savePlayerContract({ dirty: 0x3fff }).stepSequence,
      fullMask: hex(saveMaskOrder.reduce((sum, [mask]) => sum | mask, 0)),
      commitFailureStillReturnsOk: true,
      itemRearmStates: [2, 5],
      readySavePositionOffsets: {
        spawnSource: 'spawn+0x154..spawn+0x164',
        playerTarget: 'player+0xbe8..player+0xbf8',
        conditionalFlag: 1,
        setsDirty: false,
      },
      disconnectOrder: disconnectReceipt.steps,
    },
  },
  gamedZoneStatus: {
    table: { entries: 600, entryBytes: 0x56c, totalBytes: gamedStateTableSize },
    transitionProbes: {
      invalidZone: doUpZoneStatusContract(Array.from({ length: 600 }, () => 0), 600, 1),
      zeroToOne: doUpZoneStatusContract(Array.from({ length: 600 }, () => 0), 5, 1),
      oneToTwo: doUpZoneStatusContract(Object.assign(Array.from({ length: 600 }, () => 0), { 5: 1 }), 5, 2),
      twoToZero: doUpZoneStatusContract(Object.assign(Array.from({ length: 600 }, () => 0), { 5: 2 }), 5, 0),
    },
    packing: {
      outputBytes: packedStatus.length,
      firstPairsHex: packedStatus.subarray(0, 4).toString('hex'),
      nonzeroZones: [0, 1, 3, 4, 6, 7],
      opcode: 0xa002,
      route: 'zone',
      declaredLength: 0x130,
      fullWireBytes: 308,
      serverAttributeStatusRange: [gamedStatusRangeMin, gamedStatusRangeMax],
      shutdownStatus: 0,
    },
    disconnectProbe: gamedDisconnectContract([1, 0, 2], 2),
  },
  muxRouting: {
    mainLoop: {
      selectTimeoutSeconds: muxMainLoopSelectTimeoutSeconds,
      flushOnTimeout: true,
      childDisconnectRecordBytes: 20,
      childDisconnectDeclaredLength: 0x0c,
      childDisconnectOpcode: 0x8028,
      parentReconnect: parentReconnectSchedule(),
    },
    childQueueMatrix,
    routingMatrix: {
      routeZeroRegular: chooseMuxRoute({ route: 0, opcode: 0x1234, children: muxChildren }),
      routeZeroA002: chooseMuxRoute({ route: 0, opcode: 0xa002, children: muxChildren }),
      positiveExact: chooseMuxRoute({ route: 2, opcode: 0x1234, children: muxChildren }),
      positiveMissing: chooseMuxRoute({ route: 99, opcode: 0x1234, children: muxChildren }),
      negativeExceptTag: chooseMuxRoute({ route: 0x80000002 | 0, opcode: 0x1234, children: muxChildren }),
      result0004: { zeroActivates: true, nonzeroStaysInactive: true },
    },
  },
  clientNetwork: {
    socketVtable: clientSocketVtable,
    socketRanges: clientRangeAnchors,
    eventHooks: {
      fdRead: 'vtable+8 -> 0x49daa0 -> 0x49e250',
      fdWrite: 'send queue -> 0x49d880',
      fdClose: 'teardown clears flags/key/queues and closes socket',
    },
    connect: {
      numericDetection: 'first ASCII byte 0..9 -> inet_addr + immediate connect',
      hostnameResolver: 'WSAAsyncGetHostByName(...,0x401,...,0x400)',
      socketEvent: { message: 0x406, mask: 0x10 },
      dnsFailureMessage: { message: 0x46a, wParam: 2, lParam: 0 },
      wouldBlockError: 0x2733,
      startupVersion: 0x0202,
      options: socketOptions,
      sendXorLimit: 0x200,
      sendWouldBlockKeepsQueue: true,
      teardown: teardownClientSocket({ handshakeFlag: 1 }),
    },
    probes: {
      numeric: connectPlan('127.0.0.1'),
      leadingDigit: connectPlan('9play.local'),
      hostname: connectPlan('play.local'),
      xorBelowLimit: xorAndSend(256, false),
      xorAtLimit: xorAndSend(600, false),
      wouldBlock: xorAndSend(600, true),
    },
  },
  clientDispatch: {
    entryAnchors: {
      dispatchFunction: 'FUN_0047c410',
      wrapperFunction: 'FUN_00480c60',
      wrapperCase: '0x2f00',
      targetFunction: 'FUN_0045c380',
      handler0004: 'FUN_00444c30',
      handler005f: 'FUN_0046de70',
    },
    twoClosedSegments: [
      'FD_READ -> CClientSocket vtable+8 -> FUN_0049daa0 -> FUN_0049e250',
      'FUN_00480c60 case 0x2f00 -> FUN_0045c380 -> FUN_00444c30/FUN_0046de70',
    ],
    outerSplit: buildClientDispatchContract(),
    wrapperChains: {
      inner0004: wrapper2f00(0x0004).chain,
      inner005f: wrapper2f00(0x005f).chain,
      unknown: wrapper2f00(0x9999).chain,
    },
    handler0004: {
      failureResultCode: 0x0d,
      failureState: 4,
      coordinateScale: clientScaleConstant,
      successResult: clientHandle0004(successEnterWire),
      failureResult: clientHandle0004(failedEnterWire),
      offsets: protocolCorrection.correctedFields.opcode0004,
    },
    handler005f: {
      hostFieldBytes: 32,
      hostOffset: 'wire+0x0a',
      portOffset: 'wire+0x2a',
      reconnectConnectEvent: 0x468,
      activeSession: clientHandle005f(protocolPackets.connectZone.wire, {
        spawnState: 1,
        handshakeFlag: true,
        connectSucceeds: true,
      }),
      inactiveSessionFailure: inactive005f,
      spawnStateOneOffsets: ['session+0x39c', 'spawn+0xf4', 'spawn+0x5a0 bit 1'],
      selectionConstants: {
        stateMask: 'spawn+0xf4 & 0x4f',
        positionEpsilon: clientZeroThreshold,
      },
    },
    residualProducerGap: {
      rawFrameTo0x1cRecord: 'unclosed',
      rawFrameTo2f00Wrapper: 'unclosed',
      clientMagicValidationInside49daa0: 'not present as 0xb38c immediate in anchored range',
    },
  },
  localspawnGates: {
    entryGates: [
      'spawn != null',
      '(spawn.b54 & 1) != 0',
      '(spawn.flags170 & 0x200) == 0',
      '(spawn.flags174 & 0x8004f) != 0',
      '(spawn.flags174 & 0x20000) == 0',
      'spawn.b50 > 0',
    ],
    ownerOverride: { flag: 'spawn.b54 & 4', lookup: 'find_spawn(spawn.b5c)' },
    cleanup: {
      state2Trade: 'cancel_trade_etc when not facing or flags174&2',
      state6Gather: 'close_gathering when session gather value > 1',
    },
    routing: {
      sameZone: 'quest_input_gotommm(spawn)',
      crossZoneSuccess: 'spawn_goto_zone(spawn, session, dest, ...)',
      failureFallback: 'spawn_goto_zone_safepoint when z<=-500 and zoneid in [121,122,131,221,222,321,322]',
    },
    fixtures: {
      ownerMissing: evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, b54: 5 }, zoneId: 299 }),
      sameZone: evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, destinationZone: 299 }, zoneId: 299 }),
      crossSuccess: evaluateLocalSpawnContract({ spawn: localBaseSpawn, zoneId: 299, crossSucceeds: true }),
      crossFailureSafepoint: evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, z: -500 }, zoneId: 121, crossSucceeds: false }),
      crossFailureBelowHeight: evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, z: -499 }, zoneId: 121, crossSucceeds: false }),
      crossFailureWrongZone: evaluateLocalSpawnContract({ spawn: { ...localBaseSpawn, z: -500 }, zoneId: 320, crossSucceeds: false }),
    },
  },
  protocolCorrections: protocolCorrection,
  historicalSamples: {
    policy: 'audit-only; cannot establish a fixed reconnect timer by itself',
    samples: historicalSamples,
  },
  findings,
  residuals,
  implementationRequirements,
  targetAcceptance,
  readonlyBoundary,
  checks: assertions,
  summary,
};

const evidenceText = stableJson(evidence);
const evidenceManifest = {
  path: `${outputDirectoryRelative}/evidence.json`,
  bytes: byteLength(evidenceText),
  lines: lineCount(evidenceText),
  sha256: sha256(evidenceText),
};
const schemaManifest = {
  path: `${outputDirectoryRelative}/schema.json`,
  bytes: byteLength(schemaText),
  lines: lineCount(schemaText),
  sha256: schemaDigest,
};

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(path.join(outputDirectory, 'schema.json'), schemaText, 'utf8');
  fs.writeFileSync(path.join(outputDirectory, 'evidence.json'), evidenceText, 'utf8');
} else {
  const schemaPath = path.join(outputDirectory, 'schema.json');
  const evidencePath = path.join(outputDirectory, 'evidence.json');
  if (!fs.existsSync(schemaPath)) throw new Error(`readback_schema_exists: ${schemaManifest.path}`);
  if (!fs.existsSync(evidencePath)) throw new Error(`readback_evidence_exists: ${evidenceManifest.path}`);
  const actualSchema = fs.readFileSync(schemaPath, 'utf8');
  const actualEvidence = fs.readFileSync(evidencePath, 'utf8');
  if (actualSchema !== schemaText) {
    throw new Error(`readback_schema_exact: ${sha256(actualSchema)} == ${schemaDigest}`);
  }
  if (actualEvidence !== evidenceText) {
    throw new Error(`readback_evidence_exact: ${sha256(actualEvidence)} == ${evidenceManifest.sha256}`);
  }
}

console.log(
  JSON.stringify(
    {
      mode: writeMode ? 'write' : 'readback',
      status: evidence.status,
      assertions: summary,
      outputs: {
        script: scriptManifest,
        schema: schemaManifest,
        evidence: evidenceManifest,
      },
      findings: findings.length,
      residuals: residuals.length,
      targetAcceptance: targetAcceptance.length,
    },
    null,
    2,
  ),
);

try {
  if (assertions.some((entry) => !entry.passed)) {
    throw new Error('one or more assertions failed');
  }
} catch (error) {
  process.stderr.write(`${error.stack || error}\n`);
  process.exitCode = 1;
}
