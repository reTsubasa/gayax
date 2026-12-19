import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-account-session-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e101-account-session';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const tempServerRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const serverRoot = process.env.GAYAX_E101_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E101_SERVER_ROOT)
  : tempServerRoot;
const defaultClientPath = path.join(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
const clientPath = process.env.GAYAX_E101_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E101_CLIENT_BIN)
  : defaultClientPath;
const writeMode = process.argv.includes('--write');

const round = {
  date: '2026-12-18',
  index: 50,
  evidenceId: 'E101',
  routeId: 'RR-01-U05',
  associatedRouteIds: ['RR-01-U07'],
  issue: '#48',
  status: 'B-partial',
};

const schemaDocumentId =
  'https://gayax.local/schemas/reverse-e101-account-session-evidence-v1.schema.json';
const schemaId = 'gayax-e101-account-session-evidence-v1';
const publicKeyText =
  '123456789abcdef00fedcba987654321123456789abcdef00fedcba987654321';
const publicKeyBuffer = Buffer.from(publicKeyText, 'ascii');
const publicKeySha256 =
  'b61a1e6b251d155888f50e1927b6e25b4e786b0293d28655f814a01c34fb6ce3';
const certifiedUidDdl = [
  'CREATE TABLE CertifiedUID (',
  "  UID int(10) unsigned NOT NULL default '0',",
  "  CertificationKey char(128) binary NOT NULL default '0',",
  "  ServerID tinyint(3) unsigned NOT NULL default '1',",
  '  PRIMARY KEY  (UID,ServerID)',
  ') TYPE=MyISAM;',
].join('\n');

const assertions = [];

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

function copyBufferToState(bytes) {
  return Buffer.from(bytes);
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
    id: 'accountd',
    role: 'canonical-account-server-elf32',
    relativePath: 'accountd/account/zoned/accountd',
    logicalPath: 'server/home/accountd/account/zoned/accountd',
    bytes: 745_234,
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  },
  {
    id: 'gamed',
    role: 'canonical-game-server-elf32',
    relativePath: 'game/newworld/zoned/gamed',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    relativePath: 'game/newworld/zoned/zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'mux',
    role: 'canonical-game-mux-elf32',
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

const referenceFileSpecs = [
  {
    id: 'e85_opcode_registry',
    role: 'input-e85-opcode-registry',
    relativePath: 'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    logicalPath: 'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    bytes: 150_222,
    sha256: '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
  },
  {
    id: 'e86_framing',
    role: 'input-e86-framing-snapshot',
    relativePath: 'gayax-web/output/reverse-e86-framing/framing.json',
    logicalPath: 'gayax-web/output/reverse-e86-framing/framing.json',
    bytes: 7_543,
    sha256: '0ba717aa537efc259d6484142b4133e5289c1af02a8446c8af16a7a8788fc5b8',
  },
  {
    id: 'chardev_ddl',
    role: 'input-local-mysql-ddl',
    relativePath: 'gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql',
    bytes: 73_761,
    sha256: '2f8dfb4dd0c5a23b019288c0dabeda9a252ebe338b4bfd2ea6727a6945962776',
  },
];

const binaryInputs = Object.fromEntries(
  binarySpecs.map((spec) => [
    spec.id,
    readIdentity(path.join(serverRoot, spec.relativePath), spec),
  ]),
);
const clientInput = readIdentity(clientPath, clientSpec);
const referenceInputs = Object.fromEntries(
  referenceFileSpecs.map((spec) => [
    spec.id,
    readIdentity(path.join(projectRoot, spec.relativePath), spec),
  ]),
);

function parseElf(buffer, id) {
  assert(`${id}_elf_magic`, buffer.subarray(0, 4).toString('hex') === '7f454c46', 'ELF magic');
  assert(
    `${id}_elf32_le_x86`,
    buffer.readUInt8(4) === 1 && buffer.readUInt8(5) === 1 && buffer.readUInt16LE(18) === 3,
    'ELF32 LE EM_386',
  );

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
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    section.name = readCString(buffer, sectionNameTable.fileOffset + section.nameOffset);
  }

  const symbolTable = sections.find((section) => section.name === '.symtab');
  assert(`${id}_symtab_present`, Boolean(symbolTable), '.symtab');
  const symbolStringTable = sections[symbolTable.link];
  const symbolsByName = new Map();
  const symbolsByAddress = new Map();
  let symbolCount = 0;
  for (
    let offset = symbolTable.fileOffset;
    offset < symbolTable.fileOffset + symbolTable.size;
    offset += symbolTable.entrySize
  ) {
    symbolCount += 1;
    const nameOffset = buffer.readUInt32LE(offset);
    const name = readCString(buffer, symbolStringTable.fileOffset + nameOffset);
    const address = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    const info = buffer.readUInt8(offset + 12);
    const sectionIndex = buffer.readUInt16LE(offset + 14);
    if ((info & 0x0f) !== 2 || address === 0 || sectionIndex === 0 || !name) continue;
    const symbol = { name, address, size, sectionIndex };
    if (!symbolsByName.has(name)) symbolsByName.set(name, []);
    symbolsByName.get(name).push(symbol);
    if (!symbolsByAddress.has(address)) symbolsByAddress.set(address, []);
    symbolsByAddress.get(address).push(name);
  }

  const textSection = sections.find((section) => section.name === '.text');
  assert(`${id}_text_present`, Boolean(textSection), '.text');

  function virtualToFileOffset(address) {
    const section = sections.find(
      (candidate) =>
        (candidate.flags & 0x2) !== 0 &&
        address >= candidate.address &&
        address < candidate.address + candidate.size,
    );
    return section ? section.fileOffset + (address - section.address) : -1;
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

  function fileOffsetToVirtual(fileOffset, length) {
    const section = sections.find(
      (candidate) =>
        (candidate.flags & 0x2) !== 0 &&
        fileOffset >= candidate.fileOffset &&
        fileOffset + length <= candidate.fileOffset + candidate.size,
    );
    return section ? (section.address + fileOffset - section.fileOffset) >>> 0 : null;
  }

  function symbolByName(name) {
    const matches = symbolsByName.get(name) || [];
    assertEqual(`${id}_symbol_unique_${name}`, matches.length, 1);
    return matches[0];
  }

  return {
    id,
    buffer,
    sections,
    textSection,
    symbolCount,
    symbolsByName,
    symbolsByAddress,
    virtualToFileOffset,
    fileOffsetToVirtual,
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
      ? section.rawOffset + relativeAddress - section.virtualAddress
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

  function findAllText(pattern) {
    const text = sections.find((section) => section.name === '.text');
    const bytes = buffer.subarray(text.rawOffset, text.rawOffset + text.rawSize);
    const matches = findAll(bytes, pattern);
    return matches.map((offset) => ({
      fileOffset: text.rawOffset + offset,
      address: (imageBase + text.virtualAddress + offset) >>> 0,
    }));
  }

  return {
    id,
    buffer,
    imageBase,
    sections,
    virtualToFileOffset,
    readVirtual,
    findAllText,
  };
}

function findAll(buffer, needle) {
  const matches = [];
  let offset = -1;
  while ((offset = buffer.indexOf(needle, offset + 1)) !== -1) matches.push(offset);
  return matches;
}

function findPatternInSymbol(elf, symbol, patternHex) {
  const bytes = elf.readVirtual(symbol.address, symbol.size);
  return findAll(bytes, Buffer.from(patternHex, 'hex')).map((offset) => ({
    offset,
    address: (symbol.address + offset) >>> 0,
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

const elfByBinary = Object.fromEntries(
  binarySpecs.map((spec) => [spec.id, parseElf(binaryInputs[spec.id].data, spec.id)]),
);
const clientPe = parsePe(clientInput.data, clientSpec.id);

const functionSpecs = {
  accountd: [
    ['DoUpLogin', 0x0804c174, 1791, '409be132ee5f3990788cfe82819bc66f5deea7734fec30af276069a45f216893'],
    ['DoValidateLogin', 0x0804daa0, 137, '7a99c1646451c968d0eb2abb90439ae63abeb67a1d8f1cafb820ded0bed0f6d3'],
    ['set_is_using', 0x080509d0, 402, '768a7c0caeb376aef8ebc8ad905c97a6d4c00034ac9532b562236f2753b945f9'],
    ['generate_certification_key', 0x0804c11c, 86, 'ee071773f419be07815e6e310f3cf430ab7fefed4d50cf0b041abeb642b5f246'],
    ['set_user_certification_key', 0x08050e84, 479, 'b0733de99b5d085d580cef837916cc2b6a25199273177504c711d7e29c19b614'],
    ['add_uid_delete_list', 0x08050cac, 471, '30770641705948c330bfcf0b182900c3782c82764d81af0929854cc149ba089d'],
    ['DoUpDisconnect', 0x0804bbb0, 259, '18dc4d3d9b9dc0fdb7c206c7f918e9f1e431c8cf42987efcfcdf48cc88a19774'],
    ['get_db_timestamp', 0x080507e8, 485, 'c0c2232b6d14873e2520e66b283d6eca0646e737f86e8b8601a85d3a8ea1df12'],
    ['read_account', 0x08050410, 878, '53debf4171654ab6418893112ed0fa4c77f40403769875169ca80ad1bb9a0ce2'],
    ['clear_is_using', 0x08050b64, 120, '6d210a1861ae676dcf08cb8d50f69d04c95628eef2399f6cf00cd243a3e7b49f'],
  ],
  gamed: [
    ['heartbeat', 0x0804bfe8, 173, 'c2fae14bf2b4f736e1592b1658e884c928272a858e3669d5852619fa133a50b9'],
    ['tick_update', 0x0804afa8, 388, '02f10d3a6b1b6d034b737cbed3f3df1f1c1161cb9127e927d11dad86b06abd39'],
    ['DoUpStartUse', 0x08050804, 970, 'f37d31ebc1aec957d1e77da15ea7dc179b5ecba74403ba94366edc4d5e3efaff'],
    ['DoUpEnterZone', 0x08051134, 3097, '619c4ef627e6b6386b780c8dbe5a5ad6ebb23868173dcbeacd5b1460fc77f524'],
    ['DoUpLeaveZone', 0x08051d50, 338, '3aed2da8b94345b40e84a4546cb23e11895385d556940b694030f2a7d346941c'],
    ['DoUpEndUse', 0x08050bd0, 99, 'c4492bef2a5e0053eec779786c85bc3dcff25d940ccf723fd7b6a2021c9faf76'],
    ['del_char_in_zone', 0x080579a0, 659, 'dc2b28b2c6fdd3f2085393db4d25a3f1dc2113ba3f788337ba15e96f5d99d3af'],
    ['del_expired_char', 0x080576b8, 743, 'bc3c3434b82f5f12a1e8e2ec4663e5e91673237c236ff5141b746a51cbfc6532'],
    ['check_delete_list', 0x0804c1cc, 130, 'b97221b2f7af1dfe009a1480306527d79b974cbafcdc23ff18260b33d6c04b4a'],
    ['process_forced_disconnect', 0x0805bcc0, 178, '0a7a3e808b5829c94419f7528925ed72ea1403efa0aebda056ca4b63221a344e'],
    ['delete_certified_uid', 0x08063f40, 448, '8e7176ad17ee3fa72abf826edd4bc266ce01f2bbbdbda071603d59530347b097'],
    ['refine_is_using', 0x08065d34, 315, '3b50dc7849506c5aca69354795d52f412ffa256dfb511fb1c7b551596a8d8320'],
    ['set_is_using', 0x08061580, 134, '77fc3a570545f04c593b930d3c94b1e4fd2797995133d9116d43f33ea9e70bfc'],
    ['clear_is_using', 0x08061608, 122, '3ac30f8f3673438b124322d7f8caa3a84ff72d9ed5ddab1a59395e5d7f6b4a76'],
    ['add_char_in_zone', 0x08057f68, 216, 'cf80a1b4f53d9879cf6246ee467fc199d993b2cc5240beb8f2ddf2c06d25671e'],
    ['move_uid_to_zone', 0x080573f8, 351, '6d221ce0f9cbfe2f93039b84ea10235e8d3759f1f379acb321368f3b8181a4dd'],
    ['delete_uid_from_delete_list', 0x08062eb8, 408, '7205c3bd5f13d4e443e4592932866d23f6b138b2a4cf935cf8066e59dff19539'],
    ['read_uid_from_delete_list', 0x08062d14, 419, '39c7634c60ef382c2d334a69ea5b1db4e01af73ad6ab8a3f5251be2b001587d4'],
    ['send_forced_disconnect', 0x0805a558, 48, '033f8b6a6a1176c0eda4f26a0c999dbe87e43803bb315f63a7c8dc4d5fa0179a'],
    ['DoUpMoveServer', 0x080560f4, 515, '0a8db371a5cab914dfada874927e5e0c36a8eb77fc82a1445689358e9f68e399'],
    ['DoMoveServer', 0x08056064, 141, '990c036368aca16fa3268b30a724a0d2cbde3382f4bca8bebab71b3956e7e5d6'],
  ],
  zoned: [
    ['DoUpGetCharList2', 0x080e0d1c, 39, '5aea80fcbfd63986eefd74bee4cc027b5669cc4d4ea8d8fe22162ae1c7bc2cc8'],
    ['DoUpGetCharList3', 0x080e0d44, 522, '5be5f3d9b9620cda8631478dcf96a3a1740f2ecb773ba5984bf9c109ccc4a25d'],
    ['process_UpGetCharList', 0x080e061c, 1790, '014437e002fb07ffcc6374dfca50261ac1511dd7fef3ac15396db23ed2ebdd85'],
    ['process_UpEnterZone', 0x0806b7d4, 3256, '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55'],
    ['disconnect_existing_session', 0x0806b590, 488, '9c8db0459a178713ec808b9a735c8e72fded83d8614854b46af9f40927bb09ad'],
    ['real_disconnect', 0x0806c8d4, 451, 'ec3dd728b54acd1d48e435d24ec685d95418e20789b31dbd2a16e6a1acbe5185'],
    ['insert_certified_uid', 0x0804f800, 473, 'ae1959844f5ceda95d581583a31b345f97bfb9ded62c797b57e6e38fbbe63f62'],
    ['find_certified_uid', 0x0804f62c, 466, 'f010c1105d63a086bd7c35ff87e9520a8e065c9092c4de799a43f76e30c99825'],
    ['get_user_certification_key', 0x0804f45c, 462, '3d466724c97009418147afaaba09ba8dff011e1ee8f1101e648bb446d9307e83'],
    ['delete_certified_uid', 0x0804f9dc, 436, 'e638228a77097d8085e2921a5c44fffaea55137ca6b2666ada1c574e6f7490ba'],
    ['gsend_up_leave_zone', 0x080705ec, 76, '4f1355521a8f2877f7d89d2de80745fac4c326bc4e5475ff8fdbc28c603bbcb4'],
    ['gsend_up_leave_zone_disconnect', 0x08070638, 84, '574e535a6cd453636104de2e081785e74cf7772760d07b9b3eb78aa40fc2aad3'],
    ['gsend_up_enter_zone', 0x0807049c, 336, '62f23591c647ddf030a4399bc52fce2ed6337b9155edeb32b5c584dbb57d78a0'],
    ['DoUpEnterZone', 0x0806b778, 32, '7fc98ac9f3aabac85d29733dcad4c0a64136ba90733100dfa6ee8cbfea8c2987'],
    ['DoUpEnterZone2', 0x0806b798, 58, 'f0d04299b86bd49af81286199a5e2a8d6a25025e5f2c884d5ba99405d3713441'],
    ['GDoForcedDisconnect', 0x08074040, 109, 'cec5d5a37244340695f1a564da1a14318fc6ee65e03564839053863805ac045b'],
    ['DoUpDisconnect', 0x0806ca98, 158, 'a09d2f5b206626c6bbaf9dfd02e64dca19891d0230c648fa518b0cc4bda74195'],
    ['DoUpMoveServer', 0x0806c58c, 179, '11cc37a646a2465a4f0693e331e45133c0e76a84bab20dfc2b6a4e69a93e2eda'],
    ['GDoUpMoveServer', 0x0806c4fc, 141, 'b082b8dbae15e87ca6624098af019a28956b39859d3fa62d2b7f1c6f57df2d9e'],
    ['GDoMoveServer', 0x0806c6d0, 130, '07b235bd7f7ea9e621e55650fb6ec703d27b5c1caa54b59c5a6da847c260ea8b'],
    ['DoMoveServer', 0x0806c640, 141, 'e2a0e55034eae142119e0e5588d98ad058e74d08c045c77dc370ab0e2f49103e'],
    ['is_public_certification_key', 0x0804f418, 67, 'c3f2a1597b7295145716867012809e18b35355967b80b784df2f2df5cfe0b3ef'],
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

const binaryAnchors = {};
for (const spec of binarySpecs) {
  const elf = elfByBinary[spec.id];
  binaryAnchors[spec.id] = {
    path: spec.logicalPath,
    symbolCount: elf.symbolCount,
    functions: [],
  };
  for (const functionSpec of functionSpecs[spec.id]) {
    const [name, address, size, expectedDigest] = functionSpec;
    const symbol = elf.symbolByName(name);
    assertEqual(`${spec.id}_symbol_address_${name}`, symbol.address, address);
    assertEqual(`${spec.id}_symbol_size_${name}`, symbol.size, size);
    const bytes = elf.readVirtual(address, size);
    const digest = sha256(bytes);
    assertEqual(`${spec.id}_symbol_sha256_${name}`, digest, expectedDigest);
    binaryAnchors[spec.id].functions.push({
      name,
      address: hex(address),
      size,
      sha256: digest,
    });
  }
}

function directCallsFor(processId, functionName) {
  const elf = elfByBinary[processId];
  const symbol = elf.symbolByName(functionName);
  const bytes = elf.readVirtual(symbol.address, symbol.size);
  const calls = [];
  for (let offset = 0; offset + 5 <= bytes.length; offset += 1) {
    if (bytes[offset] !== 0xe8) continue;
    const at = (symbol.address + offset) >>> 0;
    const target = (at + 5 + bytes.readInt32LE(offset + 1)) >>> 0;
    const names = elf.symbolsByAddress.get(target);
    if (!names) continue;
    calls.push({ at, target, names });
  }
  return calls;
}

function callTargetsFor(processId, functionName) {
  return directCallsFor(processId, functionName).flatMap((call) =>
    call.names.map((name) => ({
      at: hex(call.at),
      name,
      target: hex(call.target),
    })),
  );
}

function findUniqueCall(processId, functionName, targetName) {
  const matches = directCallsFor(processId, functionName).filter((call) =>
    call.names.includes(targetName),
  );
  assertEqual(
    `${processId}_${functionName}_call_count_${targetName}`,
    matches.length,
    1,
  );
  return matches[0];
}

function assertOrderedCalls(processId, functionName, expectedSubsequence) {
  const calls = callTargetsFor(processId, functionName);
  let cursor = -1;
  for (const expected of expectedSubsequence) {
    const found = calls.findIndex((entry, index) => index > cursor && entry.name === expected);
    assert(
      `${processId}_${functionName}_order_${expected}_${cursor + 1}`,
      found !== -1,
      `${JSON.stringify(expectedSubsequence)} observed=${JSON.stringify(calls.map((entry) => entry.name))}`,
    );
    cursor = found;
  }
  return { calls, expectedSubsequence };
}

const stringAnchorSpecs = {
  accountd: [
    { id: 'cert_prefix', value: "update Account set CertificationKey='", occurrences: 1 },
    { id: 'cert_suffix', value: "%s' where UID=%lu", occurrences: 1 },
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
      id: 'get_db_timestamp_sql',
      value: 'select unix_timestamp(IsUsing_TS) from Account where UID=%lu',
      occurrences: 1,
    },
    { id: 'delete_list_sql', value: 'replace into DeleteList set UID=%lu, ServerID=%u', occurrences: 1 },
    { id: 'select_db_now_sql', value: 'select unix_timestamp(now())', occurrences: 1 },
  ],
  gamed: [
    {
      id: 'set_is_using_sql',
      value:
        'update Account set IsUsing=1,IsUsing_TS=now(),ServerID=%u,LastServerID=%u where UID=%lu',
      occurrences: 1,
    },
    {
      id: 'clear_is_using_sql',
      value:
        'update Account set IsUsing=0,TimeUsed=unix_timestamp(now())-unix_timestamp(IsUsing_TS)+TimeUsed,IsUsing_TS=now(),ServerID=0, CertificationClubID = 0 where UID=%lu',
      occurrences: 1,
    },
    { id: 'lock_account_sql', value: 'LOCK TABLES Account WRITE', occurrences: 1 },
    {
      id: 'refine_is_using_sql',
      value:
        'UPDATE Account SET IsUsing = 0,TimeUsed = (UNIX_TIMESTAMP(NOW()) - UNIX_TIMESTAMP(IsUsing_TS)) + TimeUsed, IsUsing_TS = NOW(), ServerID = 0, CertificationClubID = 0 WHERE ServerID = %u AND IsUsing = 1',
      occurrences: 1,
    },
    { id: 'unlock_account_sql', value: 'UNLOCK TABLES', occurrences: 1 },
    { id: 'delete_list_select_sql', value: 'select UID from DeleteList where ServerID=%u limit %d', occurrences: 1 },
    { id: 'delete_list_delete_sql', value: 'delete from DeleteList where UID=%lu;', occurrences: 1 },
    {
      id: 'certified_uid_delete_one_sql',
      value: 'delete from CertifiedUID where ServerID=%u and UID=%lu;',
      occurrences: 1,
    },
    {
      id: 'certified_uid_delete_all_sql',
      value: 'delete from CertifiedUID where ServerID=%u;',
      occurrences: 1,
    },
  ],
  zoned: [
    {
      id: 'account_key_select_sql',
      value: 'select CertificationKey from Account where UID=%lu',
      occurrences: 1,
    },
    {
      id: 'certified_uid_select_sql',
      value: 'select CertificationKey from CertifiedUID where UID=%lu and ServerID=%u',
      occurrences: 1,
    },
    {
      id: 'certified_uid_write_template',
      value: "%s into CertifiedUID set ServerID=%u,UID=%lu,CertificationKey='%s'",
      occurrences: 1,
    },
    {
      id: 'certified_uid_delete_one_sql',
      value: 'delete from CertifiedUID where ServerID=%u and UID=%lu;',
      occurrences: 1,
    },
    {
      id: 'certified_uid_delete_all_sql',
      value: 'delete from CertifiedUID where ServerID=%u;',
      occurrences: 1,
    },
  ],
};

const stringAnchors = {};
for (const [processId, specs] of Object.entries(stringAnchorSpecs)) {
  const input = binaryInputs[processId];
  const elf = elfByBinary[processId];
  stringAnchors[processId] = specs.map((spec) => {
    const needle = Buffer.from(spec.value, 'latin1');
    const matches = findAll(input.data, needle);
    assertEqual(
      `${processId}_string_occurrences_${spec.id}`,
      matches.length,
      spec.occurrences,
    );
    const address = elf.fileOffsetToVirtual(matches[0], needle.length);
    assert(`${processId}_string_mapped_${spec.id}`, address !== null, spec.id);
    return {
      id: spec.id,
      value: spec.value,
      occurrences: matches.length,
      fileOffset: hex(matches[0]),
      virtualAddress: hex(address),
      sha256: sha256(needle),
    };
  });
}

const instructionAnchorSpecs = {
  accountd: [
    {
      id: 'login_zero_0x58_response',
      function: 'DoUpLogin',
      patternHex: '6a586a008d8548ffffff50e8',
      expectedOccurrences: 1,
    },
    {
      id: 'cert_key_31bit_lnumber_call',
      function: 'generate_certification_key',
      patternHex: '83ec0868ffffff7f6a00e8',
      expectedOccurrences: 1,
    },
    {
      id: 'cert_key_copy_16_dwords',
      function: 'generate_certification_key',
      patternHex: '83ec046a048d45fc508b45f889c0c1e00203450850e8',
      expectedOccurrences: 1,
    },
    {
      id: 'cert_hex_nibble_shift',
      function: 'set_user_certification_key',
      patternHex: '8a00c0e8040fb6c0898570faffff',
      expectedOccurrences: 1,
    },
    {
      id: 'cert_hex_first_lowercase_branch',
      function: 'set_user_certification_key',
      patternHex: '83bd70faffff097e15',
      expectedOccurrences: 1,
    },
    {
      id: 'validate_login_copy_0x58',
      function: 'DoValidateLogin',
      patternHex: '83ec046a58ff750c8b45fc83c00450e8',
      expectedOccurrences: 1,
    },
    {
      id: 'validate_login_header_magic_len_opcode',
      function: 'DoValidateLogin',
      patternHex: '66c740048cb38b45fc66c7400654008b45fc66c740083300',
      expectedOccurrences: 1,
    },
  ],
  gamed: [
    {
      id: 'start_use_calloc_0x564',
      function: 'DoUpStartUse',
      patternHex: '83ec0868640500006a01e8',
      expectedOccurrences: 1,
    },
    {
      id: 'enter_zone_calloc_0x564',
      function: 'DoUpEnterZone',
      patternHex: '83ec0868640500006a01e8',
      expectedOccurrences: 1,
    },
    {
      id: 'leave_zone_flag_byte_0x0c',
      function: 'DoUpLeaveZone',
      patternHex: '8b450c80780c000f859f0000',
      expectedOccurrences: 1,
    },
    {
      id: 'end_use_expiry_pulse_plus_300',
      function: 'DoUpEndUse',
      patternHex: '8b55fca144100908052c01000089424c',
      expectedOccurrences: 1,
    },
    {
      id: 'leave_zone_expiry_pulse_plus_300',
      function: 'DoUpLeaveZone',
      patternHex: '8b55fca144100908052c01000089424c',
      expectedOccurrences: 1,
    },
    {
      id: 'expired_char_is_left_gate',
      function: 'del_expired_char',
      patternHex: '807850000f84',
      expectedOccurrences: 1,
    },
    {
      id: 'expired_char_strict_less_than_pulse',
      function: 'del_expired_char',
      patternHex: '8b404c3b05441009080f83',
      expectedOccurrences: 1,
    },
    {
      id: 'delete_list_limit_100',
      function: 'check_delete_list',
      patternHex: '6a648d8558feffff50e8',
      expectedOccurrences: 1,
    },
    {
      id: 'move_server_branch_bit',
      function: 'DoUpMoveServer',
      patternHex: '8b450c8a400c83e00184c00f84',
      expectedOccurrences: 1,
    },
  ],
  zoned: [
    {
      id: 'plain_enter_passes_null_key',
      function: 'DoUpEnterZone',
      patternHex: '83ec046a00ff750cff7508e8',
      expectedOccurrences: 1,
    },
    {
      id: 'enter2_copies_20_byte_prefix',
      function: 'DoUpEnterZone2',
      patternHex: '83ec046a14ff750c8d45d850e8',
      expectedOccurrences: 1,
    },
    {
      id: 'enter2_passes_packet_plus_0x14_key',
      function: 'DoUpEnterZone2',
      patternHex: '8b450c83c014508d45d850ff7508e8',
      expectedOccurrences: 1,
    },
    {
      id: 'ordinary_leave_payload_zoneid',
      function: 'gsend_up_leave_zone',
      patternHex: 'a0707316088845e4c645e500',
      expectedOccurrences: 1,
    },
    {
      id: 'disconnect_leave_payload_zero_flag',
      function: 'gsend_up_leave_zone_disconnect',
      patternHex: 'c645e400837d0c017506c645e501eb04c645e500',
      expectedOccurrences: 1,
    },
    {
      id: 'forced_disconnect_calls_without_leave',
      function: 'GDoForcedDisconnect',
      patternHex: '83ec086a00ff75fce8',
      expectedOccurrences: 1,
    },
    {
      id: 'charlist3_public_key_bypass_branch',
      function: 'DoUpGetCharList3',
      patternHex: '83f8010f8489010000',
      expectedOccurrences: 1,
    },
    {
      id: 'charlist3_error_then_continue',
      function: 'DoUpGetCharList3',
      patternHex: '741583ec088d8518ffffff50ff7508e8',
      expectedOccurrences: 1,
    },
    {
      id: 'charlist3_hex_high_threshold_0x61',
      function: 'DoUpGetCharList3',
      patternHex: '8038607718',
      expectedOccurrences: 1,
    },
    {
      id: 'charlist3_hex_low_threshold_0x61',
      function: 'DoUpGetCharList3',
      patternHex: '40803860771a',
      expectedOccurrences: 1,
    },
    {
      id: 'charlist3_replace_only_after_insert_failure',
      function: 'DoUpGetCharList3',
      patternHex: '85c0751a83ec046a01',
      expectedOccurrences: 1,
    },
    {
      id: 'same_charid_precheck_force_reason1',
      function: 'process_UpEnterZone',
      patternHex: '83ec046a006a018b45e0ff30e8',
      expectedOccurrences: 1,
    },
    {
      id: 'same_charid_precheck_disconnect_sendleave1',
      function: 'process_UpEnterZone',
      patternHex: '83ec086a01ff75e0e8',
      expectedOccurrences: 1,
    },
    {
      id: 'disconnect_existing_only_sends_leave_for_flag1',
      function: 'disconnect_existing_session',
      patternHex: '837d0c01751083ec0c8b45f0ff30e8',
      expectedOccurrences: 1,
    },
    {
      id: 'move_server_to_client_frame_opcode_0x1b3',
      function: 'DoMoveServer',
      patternHex: '66c740048cb38b45fc66c740061e008b45fc66c74008b301',
      expectedOccurrences: 1,
    },
  ],
};

const instructionAnchors = {};
for (const [processId, specs] of Object.entries(instructionAnchorSpecs)) {
  const elf = elfByBinary[processId];
  instructionAnchors[processId] = specs.map((spec) => {
    const symbol = elf.symbolByName(spec.function);
    const matches = findPatternInSymbol(elf, symbol, spec.patternHex);
    assertEqual(
      `${processId}_instruction_occurrences_${spec.id}`,
      matches.length,
      spec.expectedOccurrences,
    );
    return {
      id: spec.id,
      function: spec.function,
      patternHex: spec.patternHex,
      occurrences: matches.length,
      addresses: matches.map((match) => hex(match.address)),
    };
  });
}

const publicKeyAnchor = (() => {
  const bytes = elfByBinary.zoned.readVirtual(0x081670a0, 64);
  assertEqual('zoned_public_key_sha256', sha256(bytes), publicKeySha256);
  assertEqual('zoned_public_key_ascii', bytes.toString('ascii'), publicKeyText);
  return {
    virtualAddress: '0x081670a0',
    bytes: bytes.length,
    ascii: bytes.toString('ascii'),
    sha256: sha256(bytes),
  };
})();

const ddlEvidence = (() => {
  const text = referenceInputs.chardev_ddl.data.toString('latin1').replace(/\r\n/gu, '\n');
  const blockStart = text.indexOf(certifiedUidDdl);
  assert('ddl_certified_uid_present', blockStart >= 0, 'CREATE TABLE CertifiedUID');
  const linesBefore = text.slice(0, blockStart).split('\n').length;
  const blockLines = certifiedUidDdl.split('\n').length;
  assertEqual('ddl_certified_uid_start_line', linesBefore, 29);
  assertEqual('ddl_certified_uid_end_line', linesBefore + blockLines - 1, 34);
  return {
    table: 'CertifiedUID',
    startLine: linesBefore,
    endLine: linesBefore + blockLines - 1,
    bytes: Buffer.byteLength(certifiedUidDdl, 'latin1'),
    sha256: sha256(Buffer.from(certifiedUidDdl, 'latin1')),
    ddl: certifiedUidDdl,
    engine: 'MyISAM',
    primaryKey: ['UID', 'ServerID'],
    columns: [
      { name: 'UID', type: 'int(10) unsigned', nullable: false, default: '0' },
      {
        name: 'CertificationKey',
        type: 'char(128) binary',
        nullable: false,
        default: '0',
      },
      { name: 'ServerID', type: 'tinyint(3) unsigned', nullable: false, default: '1' },
    ],
  };
})();

const expectedClientSections = [
  { name: '.text', virtualAddress: 0x1000, virtualSize: 2_541_922 },
  { name: '.rdata', virtualAddress: 0x26e000, virtualSize: 1_576_578 },
  { name: '.data', virtualAddress: 0x3ef000, virtualSize: 870_676 },
  { name: '.data1', virtualAddress: 0x4c4000, virtualSize: 2_336 },
  { name: '.rsrc', virtualAddress: 0x4c5000, virtualSize: 53_112 },
];
assertEqual('client_section_count', clientPe.sections.length, expectedClientSections.length);
for (const expected of expectedClientSections) {
  const section = clientPe.sections.find((candidate) => candidate.name === expected.name);
  assert(`client_section_${expected.name}`, Boolean(section), expected.name);
  assertEqual(`client_section_va_${expected.name}`, section.virtualAddress, expected.virtualAddress);
  assertEqual(
    `client_section_vsize_${expected.name}`,
    section.virtualSize,
    expected.virtualSize,
  );
}

function verifyClientCall(id, address, expectedTarget) {
  const bytes = clientPe.readVirtual(address, 5);
  assertEqual(`client_call_opcode_${id}`, bytes[0], 0xe8);
  const target = (address + 5 + bytes.readInt32LE(1)) >>> 0;
  assertEqual(`client_call_target_${id}`, target, expectedTarget);
  return {
    id,
    address: hex(address),
    target: hex(target),
    bytesHex: bytes.toString('hex'),
  };
}

const clientCallAnchors = [
  verifyClientCall('main_to_dispatch', 0x0045_5349, 0x0045_6f20),
  verifyClientCall('login_ui_submit_direct', 0x0045_55fb, 0x0045_5f80),
  verifyClientCall('login_ui_submit_retry', 0x0045_6330, 0x0045_5f80),
  verifyClientCall('dispatch_0033_to_handler', 0x0045_70ec, 0x0045_73b0),
  verifyClientCall('selector_8066_to_builder', 0x0045_bc62, 0x0044_f8e0),
  verifyClientCall('selector_8001_to_builder', 0x0045_bc6c, 0x0044_f860),
];

const clientByteAnchorSpecs = [
  {
    id: 'selector_8001_8066',
    address: 0x0045_bc50,
    patternHex:
      '8b4424042d01800000740f83e86575116a00e8793cffffc204006a00e8ef3bffffc2040090',
  },
  {
    id: 'dispatch_clear_uid_before_reply',
    address: 0x0045_70ba,
    patternHex: 'c705e4e6810000000000',
  },
  {
    id: 'dispatch_store_returned_uid',
    address: 0x0045_70f3,
    patternHex: 'a3e4e68100',
  },
  {
    id: 'reply0033_uid_result_and_key_source',
    address: 0x0045_73bf,
    patternHex: '8b6b4856578b7b4c6a408d7308',
  },
  {
    id: 'reply0033_result_0x0c_branch',
    address: 0x0045_73de,
    patternHex: '83ff0c7574',
  },
  {
    id: 'reply0033_result_zero_branch',
    address: 0x0045_7457,
    patternHex: '85ff6a000f8492000000',
  },
  {
    id: 'reply0033_key_copy_global',
    address: 0x0045_7518,
    patternHex: 'bfa4e68100f3a5',
  },
  {
    id: 'frame_8022_header',
    address: 0x0045_60bf,
    patternHex: '66c74424288cb366c744242a780066c744242c2280',
  },
  {
    id: 'frame_8022_timecode_zero',
    address: 0x0045_60ba,
    patternHex: '668944242e',
  },
  {
    id: 'frame_8022_username_copy',
    address: 0x0045_60d7,
    patternHex: 'b9060000008db424940300008d7c2420f3a5',
  },
  {
    id: 'frame_8022_password_hash_copy',
    address: 0x0045_60e9,
    patternHex: 'b9060000008db424940400008d7c2438f3a5',
  },
  {
    id: 'frame_8022_send_0x7c',
    address: 0x0045_60fe,
    patternHex: '6a7c8d44241c508bcdff5204',
  },
  {
    id: 'frame_8065_site_a_header',
    address: 0x0044_00d7,
    patternHex: '66c74424388cb366c744243a500066c744243c6580894c2440',
  },
  {
    id: 'frame_8065_site_a_code_page',
    address: 0x0044_00fd,
    patternHex: '8b530489442448',
  },
  {
    id: 'frame_8065_site_a_send_0x54',
    address: 0x0044_011c,
    patternHex: '6a548d54243c52ff5004',
  },
  {
    id: 'frame_8065_site_b_header',
    address: 0x0044_0170,
    patternHex: '66c74424388cb366c744243a500066c744243c6580',
  },
  {
    id: 'frame_8065_site_b_send_0x54',
    address: 0x0044_01b1,
    patternHex: '6a548d44243c50ff5204',
  },
  {
    id: 'frame_8065_site_c_header',
    address: 0x0044_0bad,
    patternHex: '668974241866c744241a500066c744241c6580894c2420',
  },
  {
    id: 'frame_8065_site_c_code_page',
    address: 0x0044_0bd1,
    patternHex: '8b530489442428',
  },
  {
    id: 'frame_8065_site_c_send_0x54',
    address: 0x0044_0bf0,
    patternHex: '6a548d54241c52ff5004',
  },
  {
    id: 'frame_8066_header_magic',
    address: 0x0044_f8ed,
    patternHex: '66c744240c8cb3',
  },
  {
    id: 'frame_8066_header_length_opcode',
    address: 0x0044_f90e,
    patternHex: '66c744240e500066c74424106680',
  },
  {
    id: 'frame_8066_explicit_timecode',
    address: 0x0044_f906,
    patternHex: '6689442412',
  },
  {
    id: 'frame_8066_key_source',
    address: 0x0044_f947,
    patternHex: 'bea4e68100',
  },
  {
    id: 'frame_8066_send_0x54',
    address: 0x0044_f95a,
    patternHex: '6a548d54241052ff5004',
  },
  {
    id: 'frame_8001_header_magic',
    address: 0x0044_f86b,
    patternHex: '66c74424048cb3',
  },
  {
    id: 'frame_8001_header_length_opcode',
    address: 0x0044_f88c,
    patternHex: '66c7442406100066c74424080180',
  },
  {
    id: 'frame_8001_explicit_timecode',
    address: 0x0044_f884,
    patternHex: '668944240a',
  },
  {
    id: 'frame_8001_code_page',
    address: 0x0044_f8b8,
    patternHex: '8b56046689442410',
  },
  {
    id: 'frame_8001_send_0x14',
    address: 0x0044_f8c8,
    patternHex: '6a148d54240852ff5004',
  },
];

const clientByteAnchors = clientByteAnchorSpecs.map((spec) => {
  const pattern = Buffer.from(spec.patternHex, 'hex');
  const actual = clientPe.readVirtual(spec.address, pattern.length);
  assertEqual(`client_bytes_${spec.id}`, actual.toString('hex'), spec.patternHex);
  return {
    id: spec.id,
    address: hex(spec.address),
    bytes: pattern.length,
    patternHex: spec.patternHex,
  };
});

const keyGlobalOperand = Buffer.from('a4e68100', 'hex');
const keyGlobalReferences = clientPe.findAllText(keyGlobalOperand).map((match) => match.address);
assertDeepEqual('client_key_global_references', keyGlobalReferences.map((address) => hex(address)), [
  '0x0044010a',
  '0x0044019c',
  '0x00440bde',
  '0x0044f948',
  '0x00457519',
]);

const uidGlobalOperand = Buffer.from('e4e68100', 'hex');
const uidGlobalReferences = clientPe.findAllText(uidGlobalOperand).map((match) => match.address);
assertDeepEqual('client_uid_global_references', uidGlobalReferences.map((address) => hex(address)), [
  '0x0043f6e3',
  '0x004400d3',
  '0x00440161',
  '0x00440467',
  '0x00440614',
  '0x00440b03',
  '0x00440ba9',
  '0x004415bc',
  '0x00441e76',
  '0x00441ef8',
  '0x004505ea',
  '0x00455052',
  '0x004554cf',
  '0x00455b1c',
  '0x004570bc',
  '0x004570f4',
]);

const e85OpcodeBindings = [
  { process: 'accountd', opcode: 0x8022, handlers: ['DoUpLogin'] },
  { process: 'accountd', opcode: 0x8028, handlers: ['DoUpDisconnect'] },
  { process: 'gamed', opcode: 0xa003, handlers: ['DoUpEnterZone'] },
  { process: 'gamed', opcode: 0xa004, handlers: ['DoUpLeaveZone'] },
  { process: 'gamed', opcode: 0xa019, handlers: ['DoUpStartUse'] },
  { process: 'gamed', opcode: 0xa01a, handlers: ['DoUpEndUse'] },
  { process: 'gamed', opcode: 0xa099, handlers: ['DoUpMoveServer'] },
  { process: 'zoned', opcode: 0x8001, handlers: ['DoUpEnterZone'] },
  { process: 'zoned', opcode: 0x8024, handlers: ['DoUpGetCharList2'] },
  { process: 'zoned', opcode: 0x8028, handlers: ['DoUpDisconnect'] },
  { process: 'zoned', opcode: 0x8065, handlers: ['DoUpGetCharList3'] },
  { process: 'zoned', opcode: 0x8066, handlers: ['DoUpEnterZone2'] },
  { process: 'zoned', opcode: 0x83a1, handlers: ['DoUpMoveServer'] },
  { process: 'zoned', opcode: 0xa060, handlers: ['GDoForcedDisconnect'] },
  { process: 'zoned', opcode: 0xa09a, handlers: ['GDoMoveServer'] },
];

const e85Registry = JSON.parse(referenceInputs.e85_opcode_registry.data.toString('utf8'));
const e85BindingEvidence = e85OpcodeBindings.map((binding) => {
  const entries = e85Registry.processes[binding.process].registered;
  const entry = entries.find((candidate) => candidate.opcodeValue === binding.opcode);
  assert(
    `e85_binding_present_${binding.process}_${hex(binding.opcode, 4)}`,
    Boolean(entry),
    `${binding.process} ${hex(binding.opcode, 4)}`,
  );
  const names = entry.handlers.map((handler) => handler.name);
  assertDeepEqual(
    `e85_binding_handlers_${binding.process}_${hex(binding.opcode, 4)}`,
    names,
    binding.handlers,
  );
  const anchor = binaryAnchors[binding.process].functions.find(
    (candidate) => candidate.name === binding.handlers[0],
  );
  assert(
    `e85_binding_anchor_${binding.process}_${hex(binding.opcode, 4)}`,
    Boolean(anchor),
    binding.handlers[0],
  );
  assertEqual(
    `e85_binding_address_${binding.process}_${hex(binding.opcode, 4)}`,
    entry.handlers[0].address,
    Number.parseInt(anchor.address, 16),
  );
  assertEqual(
    `e85_binding_sha_${binding.process}_${hex(binding.opcode, 4)}`,
    entry.handlers[0].symbolSpanSha256,
    anchor.sha256,
  );
  return {
    process: binding.process,
    opcode: hex(binding.opcode, 4),
    handlers: names,
    chainKind: entry.chainKind,
    handlerAddress: anchor.address,
    handlerSha256: anchor.sha256,
  };
});

const e86Framing = JSON.parse(referenceInputs.e86_framing.data.toString('utf8'));
assertEqual('e86_identity', e86Framing.round.evidenceId, 'E86');
assertEqual('e86_wire_domain', e86Framing.framing.serviceEffectiveDomain, 'length field 4..504, wire 8..508 bytes, queued record 12..512 bytes');
assert(
  'e86_8022_500ms_window',
  e86Framing.model.burst.opcodeGroups.window500ms.includes('0x8022'),
  '0x8022',
);
assert(
  'e86_8065_4s_window',
  e86Framing.model.burst.opcodeGroups.window4s.includes('0x8065'),
  '0x8065',
);
assert(
  'e86_8066_not_burst_group',
  !e86Framing.model.burst.opcodeGroups.window500ms.includes('0x8066') &&
    !e86Framing.model.burst.opcodeGroups.window4s.includes('0x8066'),
  '0x8066 excluded',
);
assertEqual(
  'e86_snoop_8065',
  e86Framing.model.snoop.c2p['8024/8065'],
  'uid = payload+0; overwrite payload+4 with IPv4',
);
assertEqual(
  'e86_snoop_8066',
  e86Framing.model.snoop.c2p['8001/8066'],
  'uid = payload+0; overwrite payload+8 with IPv4; reset outbound ring metadata',
);
assertEqual(
  'e86_snoop_0033',
  e86Framing.model.snoop.p2c['0033'],
  'state=1; if payload+0x44 == 0, uid = payload+0x40',
);

const controlFlowSpecs = [
  {
    process: 'accountd',
    function: 'DoUpLogin',
    expected: [
      'read_account',
      'set_is_using',
      'set_session_uid_time',
      'set_session_age',
      'set_session_serverid',
      'generate_certification_key',
      'set_user_certification_key',
      'DoValidateLogin',
      'set_lastlogin',
      'get_login_board',
      'send_login_board',
    ],
  },
  {
    process: 'accountd',
    function: 'generate_certification_key',
    expected: ['lnumber', 'lmemcpy'],
  },
  {
    process: 'accountd',
    function: 'DoUpDisconnect',
    expected: [
      'get_session_time',
      'get_db_timestamp',
      'clear_is_using',
      'set_session_uid_time',
      'set_session_age',
    ],
  },
  {
    process: 'gamed',
    function: 'heartbeat',
    expected: [
      'record_usage',
      'check_billing',
      'tick_update',
      'weather_update_99',
      'check_delete_list',
      'check_inter_server_msg',
    ],
  },
  {
    process: 'gamed',
    function: 'DoUpStartUse',
    expected: [
      'find_char_uid',
      'add_char_in_zone',
      'move_uid_to_zone',
      'send_forced_disconnect',
      'increase_IChar_TimeUsed',
    ],
  },
  {
    process: 'gamed',
    function: 'DoUpEnterZone',
    expected: [
      'find_char_uid',
      'add_char_in_zone',
      'send_forced_disconnect2',
      'read_user_status',
      'move_uid_to_zone',
    ],
  },
  {
    process: 'gamed',
    function: 'DoUpLeaveZone',
    expected: ['find_char', 'del_char_in_zone', 'clear_is_using'],
  },
  {
    process: 'gamed',
    function: 'del_char_in_zone',
    expected: ['clear_is_using', 'delete_certified_uid', 'increase_IChar_TimeUsed'],
  },
  {
    process: 'gamed',
    function: 'del_expired_char',
    expected: ['clear_is_using', 'delete_certified_uid', 'increase_IChar_TimeUsed'],
  },
  {
    process: 'gamed',
    function: 'check_delete_list',
    expected: ['lmemset', 'read_uid_from_delete_list', 'process_forced_disconnect'],
  },
  {
    process: 'gamed',
    function: 'process_forced_disconnect',
    expected: [
      'find_char_uid',
      'send_forced_disconnect',
      'del_char_in_zone',
      'delete_uid_from_delete_list',
    ],
  },
  {
    process: 'gamed',
    function: 'DoUpMoveServer',
    expected: ['find_char', 'can_move_to_game_server', 'DoMoveServer'],
  },
  {
    process: 'zoned',
    function: 'DoUpGetCharList2',
    expected: ['process_UpGetCharList'],
  },
  {
    process: 'zoned',
    function: 'DoUpGetCharList3',
    expected: [
      'is_public_certification_key',
      'get_user_certification_key',
      'DoErrCharList',
      'DoErrCharList',
      'process_UpGetCharList',
      'insert_certified_uid',
      'insert_certified_uid',
    ],
  },
  {
    process: 'zoned',
    function: 'process_UpGetCharList',
    expected: ['gsend_up_startuse', 'read_charlist', 'DoEndOfCharList'],
  },
  {
    process: 'zoned',
    function: 'process_UpEnterZone',
    expected: [
      'find_session',
      'find_session_charid',
      'send_InformForcedDisconnect',
      'disconnect_existing_session',
      'add_session',
      'find_player',
      'find_spawn_player',
      'read_player',
      'is_public_certification_key',
      'find_certified_uid',
      'find_player_uid',
      'add_player',
      'make_spawn_player',
      'gsend_up_enter_zone',
      'send_enter_zone',
      'send_change_target',
    ],
  },
  {
    process: 'zoned',
    function: 'disconnect_existing_session',
    expected: [
      'gsend_up_leave_zone',
      'DoDisconnect',
      'ready_save_player',
      'save_player',
      'db_log',
    ],
  },
  {
    process: 'zoned',
    function: 'real_disconnect',
    expected: [
      'gsend_up_leave_zone_disconnect',
      'ready_save_player',
      'save_player',
      'db_log',
    ],
  },
  {
    process: 'zoned',
    function: 'GDoForcedDisconnect',
    expected: [
      'find_session_charid',
      'send_InformForcedDisconnect',
      'disconnect_existing_session',
    ],
  },
  {
    process: 'zoned',
    function: 'DoUpDisconnect',
    expected: ['gsend_up_enduse', 'find_session', 'delete_session', 'real_disconnect'],
  },
];

const controlFlowEvidence = controlFlowSpecs.map((spec) => ({
  process: spec.process,
  function: spec.function,
  ...assertOrderedCalls(spec.process, spec.function, spec.expected),
}));

function directCallRefs(processId, functionName) {
  const elf = elfByBinary[processId];
  const target = elf.symbolByName(functionName).address;
  const text = elf.textSection;
  const bytes = elf.buffer.subarray(text.fileOffset, text.fileOffset + text.size);
  const sites = [];
  for (let offset = 0; offset + 5 <= bytes.length; offset += 1) {
    if (bytes[offset] !== 0xe8) continue;
    const at = (text.address + offset) >>> 0;
    const resolved = (at + 5 + bytes.readInt32LE(offset + 1)) >>> 0;
    if (resolved === target) sites.push({ at: hex(at), target: hex(target) });
  }
  return sites;
}

function directCallSites(processId, functionName) {
  return directCallRefs(processId, functionName).map((site) => site.at);
}

const certifiedUidDeleteCallSites = {
  gamed: directCallSites('gamed', 'delete_certified_uid'),
  zoned: directCallSites('zoned', 'delete_certified_uid'),
};
assertEqual('gamed_delete_certified_uid_call_count', certifiedUidDeleteCallSites.gamed.length, 5);
assertEqual('zoned_delete_certified_uid_call_count', certifiedUidDeleteCallSites.zoned.length, 0);

const callSiteCounts = [
  ['accountd', 'clear_is_using', 2],
  ['accountd', 'get_db_timestamp', 2],
  ['zoned', 'DoErrCharList', 2],
  ['zoned', 'insert_certified_uid', 2],
  ['zoned', 'real_disconnect', 3],
];
const callSiteCountEvidence = callSiteCounts
  .map(([processId, functionName, expected]) => {
    const calls = directCallRefs(processId, functionName);
    assertEqual(`${processId}_call_count_${functionName}`, calls.length, expected);
    return {
      process: processId,
      function: functionName,
      expectedCount: expected,
      calls: calls.map((call) => `${call.at} -> ${call.target}`),
    };
  });

function asciiBytes(text, size) {
  const bytes = Buffer.alloc(size);
  Buffer.from(text, 'ascii').copy(bytes, 0, 0, Math.min(Buffer.byteLength(text, 'ascii'), size));
  return bytes;
}

function encodeLowerHex64(bytes) {
  assertEqual('lower_hex64_input_size', bytes.length, 64);
  const alphabet = '0123456789abcdef';
  let output = '';
  for (const value of bytes) {
    output += alphabet[(value >>> 4) & 0x0f] + alphabet[value & 0x0f];
  }
  return output;
}

function decodeHexLikeZoned(bytes) {
  assertEqual('zoned_hex_input_even_length', bytes.length % 2, 0);
  const output = Buffer.alloc(bytes.length / 2);
  for (let index = 0; index < output.length; index += 1) {
    const highByte = bytes[index * 2];
    const lowByte = bytes[index * 2 + 1];
    const high = highByte < 0x61 ? highByte - 0x30 : highByte + 0xa9;
    const low = lowByte < 0x61 ? lowByte - 0x30 : lowByte + 0xa9;
    output[index] = (high * 0x10 + low) & 0xff;
  }
  return output;
}

function generateSyntheticCertificationKey(draws) {
  assertEqual('synthetic_cert_key_draw_count', draws.length, 16);
  const key = Buffer.alloc(64);
  draws.forEach((draw, index) => {
    assert(
      `synthetic_cert_key_draw_range_${index}`,
      Number.isInteger(draw) && draw >= 0 && draw <= 0x7fffffff,
      `${draw}`,
    );
    key.writeUInt32LE(draw >>> 0, index * 4);
  });
  return key;
}

const syntheticCertificationKey = generateSyntheticCertificationKey(
  Array.from({ length: 16 }, (_, index) => 0x10203040 + index * 0x01010101),
);
const syntheticCertificationKeyHex = encodeLowerHex64(syntheticCertificationKey);

function buildValidateLoginFrame({
  username,
  uid = 0,
  resultCode,
  key = null,
  tail7 = null,
  timecode = 0x55aa,
}) {
  const frame = Buffer.alloc(0x58);
  makeHeader(0x54, 0x0033, timecode).copy(frame, 0);
  if (resultCode === 0) {
    assert('validate_success_has_key', Boolean(key) && key.length === 64, '64-byte key');
    key.copy(frame, 0x08, 0, 64);
  } else {
    asciiBytes(username, 24).copy(frame, 0x08);
  }
  frame.writeUInt32LE(uid >>> 0, 0x48);
  frame.writeUInt32LE(resultCode >>> 0, 0x4c);
  if (tail7) {
    assertEqual('validate_tail7_size', tail7.length, 7);
    tail7.copy(frame, 0x50, 0, 7);
  }
  frame[0x57] = 0;
  return frame;
}

const loginFrameContract = {
  opcode: '0x0033',
  magic: '0xb38c',
  declaredLength: 0x54,
  bufferBytes: 0x58,
  headerOffset: 0x00,
  identityOrKeyRegionOffset: 0x08,
  identityOrKeyRegionBytes: 0x40,
  uidOffset: 0x48,
  resultCodeOffset: 0x4c,
  tail7Offset: 0x50,
  zeroTerminatorOffset: 0x57,
  failureSemantics: 'account login bytes at +0x08 (24 bytes) with remaining bytes zeroed',
  successSemantics: '64-byte generated certification key overwrites +0x08..+0x47',
};

function simulateAccountdLogin(input) {
  const trace = ['reset_session_uid_time', 'reset_session_age'];
  let resultCode;
  let keyRegion = 'username';
  let responseUid = 0;
  let certWriteAttempted = false;
  let certWritePersisted = false;
  let deleteListAttempted = false;
  let deleteListPersisted = false;
  let bannedCleared = false;

  if (!input.readOk) {
    resultCode = 9;
    trace.push('read_account_failed', 'DoValidateLogin');
  } else {
    trace.push('read_account');
    if (!input.passwordOk) {
      resultCode = 10;
      trace.push('password_mismatch', 'DoValidateLogin');
    } else if (input.isUsing) {
      if (input.serverId === 0) {
        resultCode = 6;
        trace.push('already_using_same_or_unknown_server', 'DoValidateLogin');
      } else {
        deleteListAttempted = true;
        trace.push('add_uid_delete_list');
        deleteListPersisted = input.deleteListWriteOk === true;
        resultCode = 0xc;
        trace.push('DoValidateLogin');
      }
    } else if (input.status === 5 && input.releaseDeltaSeconds >= 1) {
      resultCode = 0xb;
      trace.push('ban_still_active', 'DoValidateLogin');
    } else if (
      input.status === 5 ||
      [3, 4, 7, 10, 11, 12].includes(input.status)
    ) {
      keyRegion = 'certification-key';
      responseUid = input.uid >>> 0;
      trace.push(
        'set_is_using',
        'set_session_uid_time',
        'set_session_age',
        'set_session_serverid',
        'generate_certification_key',
        'set_user_certification_key',
      );
      certWriteAttempted = true;
      certWritePersisted = input.setCertWriteOk === true;
      trace.push(
        'DoValidateLogin',
        'set_lastlogin',
        'get_login_board',
        'send_login_board',
      );
      if (input.status === 5) {
        trace.push('clear_user_banned');
        bannedCleared = true;
      }
      resultCode = 0;
    } else {
      resultCode = 1;
      trace.push('account_status_default_reject', 'DoValidateLogin');
    }
  }

  const frame = buildValidateLoginFrame({
    username: input.username,
    uid: responseUid,
    resultCode,
    key: keyRegion === 'certification-key' ? input.key : null,
    tail7: keyRegion === 'certification-key' ? input.tail7 : null,
  });
  return {
    syntheticOnly: true,
    case: input.case,
    resultCode,
    keyRegion,
    responseUid,
    trace,
    frameHex: frame.toString('hex'),
    frame,
    certWriteAttempted,
    certWritePersisted,
    deleteListAttempted,
    deleteListPersisted,
    bannedCleared,
  };
}

const syntheticTail7 = Buffer.from('01020304050607', 'hex');
const accountLoginFixtures = {
  success: simulateAccountdLogin({
    case: 'default-login-success',
    readOk: true,
    passwordOk: true,
    isUsing: 0,
    status: 3,
    serverId: 0,
    releaseDeltaSeconds: 0,
    setCertWriteOk: true,
    deleteListWriteOk: true,
    username: 'acct-fixture',
    uid: 0x12345678,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
  certWriteFailureStillSuccess: simulateAccountdLogin({
    case: 'certification-key-write-failure-reports-success',
    readOk: true,
    passwordOk: true,
    isUsing: 0,
    status: 3,
    serverId: 0,
    releaseDeltaSeconds: 0,
    setCertWriteOk: false,
    deleteListWriteOk: true,
    username: 'acct-fixture',
    uid: 0x12345678,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
  alreadyUsingSameOrUnknownServer: simulateAccountdLogin({
    case: 'already-using-server-zero',
    readOk: true,
    passwordOk: true,
    isUsing: 1,
    status: 0,
    serverId: 0,
    releaseDeltaSeconds: 0,
    setCertWriteOk: true,
    deleteListWriteOk: true,
    username: 'acct-fixture',
    uid: 0x12345678,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
  alreadyUsingOtherServerDeleteListFailure: simulateAccountdLogin({
    case: 'already-using-other-server-delete-list-write-fails',
    readOk: true,
    passwordOk: true,
    isUsing: 1,
    status: 0,
    serverId: 2,
    releaseDeltaSeconds: 0,
    setCertWriteOk: true,
    deleteListWriteOk: false,
    username: 'acct-fixture',
    uid: 0x12345678,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
  badPassword: simulateAccountdLogin({
    case: 'bad-password',
    readOk: true,
    passwordOk: false,
    isUsing: 0,
    status: 3,
    serverId: 0,
    releaseDeltaSeconds: 0,
    setCertWriteOk: true,
    deleteListWriteOk: true,
    username: 'acct-fixture',
    uid: 0x12345678,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
  accountMissing: simulateAccountdLogin({
    case: 'account-read-failure',
    readOk: false,
    passwordOk: false,
    isUsing: 0,
    status: 0,
    serverId: 0,
    releaseDeltaSeconds: 0,
    setCertWriteOk: true,
    deleteListWriteOk: true,
    username: 'acct-fixture',
    uid: 0x12345678,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
  banStillActive: simulateAccountdLogin({
    case: 'ban-still-active',
    readOk: true,
    passwordOk: true,
    isUsing: 0,
    status: 5,
    serverId: 0,
    releaseDeltaSeconds: 1,
    setCertWriteOk: true,
    deleteListWriteOk: true,
    username: 'acct-fixture',
    uid: 0x12345678,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
  banExpired: simulateAccountdLogin({
    case: 'ban-release-expired-success',
    readOk: true,
    passwordOk: true,
    isUsing: 0,
    status: 5,
    serverId: 0,
    releaseDeltaSeconds: 0,
    setCertWriteOk: true,
    deleteListWriteOk: true,
    username: 'acct-fixture',
    uid: 0x12345678,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
  defaultStatusReject: simulateAccountdLogin({
    case: 'unhandled-status-default-reject',
    readOk: true,
    passwordOk: true,
    isUsing: 0,
    status: 0,
    serverId: 0,
    releaseDeltaSeconds: 0,
    setCertWriteOk: true,
    deleteListWriteOk: true,
    username: 'acct-fixture',
    uid: 0x12345678,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
};

for (const [key, fixture] of Object.entries(accountLoginFixtures)) {
  fixture.frame = undefined;
}

assertEqual(
  'fixture_validate_header_0033',
  accountLoginFixtures.success.frameHex.slice(0, 16),
  '8cb354003300aa55',
);
assertEqual('fixture_login_success_result', accountLoginFixtures.success.resultCode, 0);
assertDeepEqual('fixture_login_success_trace', accountLoginFixtures.success.trace, [
  'reset_session_uid_time',
  'reset_session_age',
  'read_account',
  'set_is_using',
  'set_session_uid_time',
  'set_session_age',
  'set_session_serverid',
  'generate_certification_key',
  'set_user_certification_key',
  'DoValidateLogin',
  'set_lastlogin',
  'get_login_board',
  'send_login_board',
]);
assertEqual('fixture_login_success_key_region', accountLoginFixtures.success.keyRegion, 'certification-key');
assertEqual(
  'fixture_login_success_key_overwrites_username_region',
  accountLoginFixtures.success.frameHex.slice(16, 16 + 64 * 2),
  syntheticCertificationKey.toString('hex'),
);
assertEqual(
  'fixture_login_success_uid_offset',
  accountLoginFixtures.success.frameHex.slice(0x48 * 2, 0x4c * 2),
  '78563412',
);
assertEqual(
  'fixture_login_success_result_offset',
  accountLoginFixtures.success.frameHex.slice(0x4c * 2, 0x50 * 2),
  '00000000',
);
assertEqual(
  'fixture_login_success_tail7',
  accountLoginFixtures.success.frameHex.slice(0x50 * 2, 0x57 * 2),
  syntheticTail7.toString('hex'),
);
assertEqual(
  'fixture_login_failure_username_region',
  Buffer.from(accountLoginFixtures.badPassword.frameHex, 'hex')
    .subarray(0x08, 0x48)
    .toString('hex'),
  asciiBytes('acct-fixture', 0x40).toString('hex'),
);
assertEqual(
  'fixture_login_failure_does_not_carry_key',
  Buffer.from(accountLoginFixtures.badPassword.frameHex, 'hex')
    .subarray(0x08, 0x48)
    .equals(syntheticCertificationKey),
  false,
);
assertEqual(
  'fixture_login_cert_write_failure_still_result_zero',
  accountLoginFixtures.certWriteFailureStillSuccess.resultCode,
  0,
);
assertEqual(
  'fixture_login_cert_write_failure_persisted_false',
  accountLoginFixtures.certWriteFailureStillSuccess.certWritePersisted,
  false,
);
assertEqual(
  'fixture_login_cert_write_failure_key_still_returned',
  accountLoginFixtures.certWriteFailureStillSuccess.keyRegion,
  'certification-key',
);
assertEqual(
  'fixture_login_delete_list_failure_still_result_12',
  accountLoginFixtures.alreadyUsingOtherServerDeleteListFailure.resultCode,
  0xc,
);
assertEqual(
  'fixture_login_delete_list_failure_attempted',
  accountLoginFixtures.alreadyUsingOtherServerDeleteListFailure.deleteListAttempted,
  true,
);
assertEqual(
  'fixture_login_delete_list_failure_persisted_false',
  accountLoginFixtures.alreadyUsingOtherServerDeleteListFailure.deleteListPersisted,
  false,
);
assertEqual(
  'fixture_login_delete_list_failure_keeps_username_region',
  accountLoginFixtures.alreadyUsingOtherServerDeleteListFailure.keyRegion,
  'username',
);
assertEqual(
  'fixture_login_using_same_server_result_6',
  accountLoginFixtures.alreadyUsingSameOrUnknownServer.resultCode,
  6,
);
assertEqual(
  'fixture_login_using_same_server_no_delete_list_attempt',
  accountLoginFixtures.alreadyUsingSameOrUnknownServer.deleteListAttempted,
  false,
);
assertEqual('fixture_login_bad_password_result', accountLoginFixtures.badPassword.resultCode, 10);
assertEqual('fixture_login_missing_result', accountLoginFixtures.accountMissing.resultCode, 9);
assertEqual('fixture_login_ban_active_result', accountLoginFixtures.banStillActive.resultCode, 0xb);
assertEqual('fixture_login_ban_expired_result', accountLoginFixtures.banExpired.resultCode, 0);
assertEqual('fixture_login_ban_expired_clears', accountLoginFixtures.banExpired.bannedCleared, true);
assertEqual('fixture_login_default_reject_result', accountLoginFixtures.defaultStatusReject.resultCode, 1);
assertEqual(
  'fixture_login_key_encoding_lowercase',
  syntheticCertificationKeyHex,
  syntheticCertificationKey.toString('hex'),
);
assertEqual('fixture_login_key_encoding_length', syntheticCertificationKeyHex.length, 128);
assert('fixture_login_key_encoding_ascii_domain', /^[0-9a-f]{128}$/u.test(syntheticCertificationKeyHex), syntheticCertificationKeyHex);

function simulateAccountdDisconnect({
  packetUid,
  sessionUid,
  sessionTime,
  dbTimeByUid,
}) {
  const targetUid = packetUid !== 0 ? packetUid : sessionUid;
  const dbTimestamp = targetUid === 0 ? null : (dbTimeByUid[targetUid] ?? null);
  const clearCalled =
    targetUid !== 0 &&
    sessionTime !== 0 &&
    dbTimestamp !== null &&
    sessionTime === dbTimestamp;
  return {
    syntheticOnly: true,
    targetUid,
    dbTimestamp,
    clearCalled,
    sessionAfter: { uid: 0, time: 0, age: 0 },
    serverIdCleared: false,
  };
}

const accountDisconnectFixtures = {
  timestampMatch: simulateAccountdDisconnect({
    packetUid: 0,
    sessionUid: 42,
    sessionTime: 1_700_000_000,
    dbTimeByUid: { 42: 1_700_000_000 },
  }),
  timestampMismatch: simulateAccountdDisconnect({
    packetUid: 0,
    sessionUid: 42,
    sessionTime: 1_700_000_000,
    dbTimeByUid: { 42: 1_700_000_001 },
  }),
  packetUidOverride: simulateAccountdDisconnect({
    packetUid: 42,
    sessionUid: 7,
    sessionTime: 1_700_000_000,
    dbTimeByUid: { 42: 1_700_000_000, 7: 1_700_000_000 },
  }),
  staleSessionCannotClearNewLogin: simulateAccountdDisconnect({
    packetUid: 42,
    sessionUid: 42,
    sessionTime: 1_700_000_000,
    dbTimeByUid: { 42: 1_700_000_120 },
  }),
};

assertEqual('fixture_disconnect_match_clears', accountDisconnectFixtures.timestampMatch.clearCalled, true);
assertEqual('fixture_disconnect_mismatch_no_clear', accountDisconnectFixtures.timestampMismatch.clearCalled, false);
assertEqual('fixture_disconnect_packet_uid_override', accountDisconnectFixtures.packetUidOverride.targetUid, 42);
assertEqual('fixture_disconnect_packet_uid_match', accountDisconnectFixtures.packetUidOverride.clearCalled, true);
assertEqual(
  'fixture_disconnect_stale_session_no_clear',
  accountDisconnectFixtures.staleSessionCannotClearNewLogin.clearCalled,
  false,
);
assertDeepEqual(
  'fixture_disconnect_session_tail_reset',
  accountDisconnectFixtures.timestampMismatch.sessionAfter,
  { uid: 0, time: 0, age: 0 },
);
assertEqual(
  'fixture_disconnect_does_not_clear_serverid',
  accountDisconnectFixtures.timestampMatch.serverIdCleared,
  false,
);

function modelClient0033Handler({
  frame,
  initialUidGlobal = 0xabcdef01,
  initialKeyGlobal = Buffer.alloc(64, 0xaa),
  initialRetryFlag = false,
}) {
  const resultCode = frame.readUInt32LE(0x4c);
  const responseUid = frame.readUInt32LE(0x48);
  const state = {
    syntheticOnly: true,
    uidAfterClear: 0,
    killedRetryTimer: initialRetryFlag,
    keyGlobal: copyBufferToState(initialKeyGlobal),
    uidGlobal: 0,
    timer: null,
    messageBox: null,
    postMessage: null,
    uiContinuation: null,
    retryFlagAfter: false,
  };

  if (resultCode === 0) {
    state.timer = { id: 0x0a, intervalMs: 30000 };
    state.uiContinuation = 'FUN_004fc650(frame+0x50)';
    state.keyGlobal = copyBufferToState(frame.subarray(0x08, 0x48));
    state.uidGlobal = responseUid;
  } else {
    if (resultCode === 0x0c) {
      state.messageBox = { titleResourceId: 0x0a, bodyResourceId: 0x38 };
      state.postMessage = { message: 0x111, wParam: 0x3eb };
    } else {
      let bodyResourceId = 0x28;
      if ([1, 5, 9, 10].includes(resultCode)) bodyResourceId = 0x0c;
      else if (resultCode === 6) bodyResourceId = 0x27;
      else if (resultCode === 0x0b) bodyResourceId = 0x32;
      state.messageBox = { titleResourceId: 0x0a, bodyResourceId };
    }
    state.timer = { id: 0x0b, intervalMs: 2000 };
    state.retryFlagAfter = true;
  }
  return state;
}

const validateFrameFixtures = {
  success: buildValidateLoginFrame({
    username: 'acct-fixture',
    uid: 0x12345678,
    resultCode: 0,
    key: syntheticCertificationKey,
    tail7: syntheticTail7,
  }),
  result12: buildValidateLoginFrame({
    username: 'acct-fixture',
    resultCode: 0x0c,
  }),
  result6: buildValidateLoginFrame({
    username: 'acct-fixture',
    resultCode: 6,
  }),
  result9: buildValidateLoginFrame({
    username: 'acct-fixture',
    resultCode: 9,
  }),
  result11: buildValidateLoginFrame({
    username: 'acct-fixture',
    resultCode: 0x0b,
  }),
  result7Default: buildValidateLoginFrame({
    username: 'acct-fixture',
    resultCode: 7,
  }),
};

const client0033Fixtures = {
  success: modelClient0033Handler({
    frame: validateFrameFixtures.success,
  }),
  result12: modelClient0033Handler({
    frame: validateFrameFixtures.result12,
  }),
  result6: modelClient0033Handler({
    frame: validateFrameFixtures.result6,
  }),
  result9: modelClient0033Handler({
    frame: validateFrameFixtures.result9,
  }),
  result11: modelClient0033Handler({
    frame: validateFrameFixtures.result11,
  }),
  result7Default: modelClient0033Handler({
    frame: validateFrameFixtures.result7Default,
  }),
};

const initialClientKey = Buffer.alloc(64, 0xaa);
assertEqual('fixture_client_0033_success_uid', client0033Fixtures.success.uidGlobal, 0x12345678);
assert('fixture_client_0033_success_key_copy', client0033Fixtures.success.keyGlobal.equals(syntheticCertificationKey), '64B copy');
assertDeepEqual('fixture_client_0033_success_timer', client0033Fixtures.success.timer, {
  id: 0x0a,
  intervalMs: 30000,
});
assertEqual(
  'fixture_client_0033_success_continuation',
  client0033Fixtures.success.uiContinuation,
  'FUN_004fc650(frame+0x50)',
);
assertEqual('fixture_client_0033_result12_uid_zero', client0033Fixtures.result12.uidGlobal, 0);
assertDeepEqual('fixture_client_0033_result12_message', client0033Fixtures.result12.messageBox, {
  titleResourceId: 0x0a,
  bodyResourceId: 0x38,
});
assertDeepEqual('fixture_client_0033_result12_postmessage', client0033Fixtures.result12.postMessage, {
  message: 0x111,
  wParam: 0x3eb,
});
assert('fixture_client_0033_error_keeps_existing_key_global', client0033Fixtures.result12.keyGlobal.equals(initialClientKey), 'unchanged key global');
assertDeepEqual('fixture_client_0033_result6_message', client0033Fixtures.result6.messageBox, {
  titleResourceId: 0x0a,
  bodyResourceId: 0x27,
});
assertDeepEqual('fixture_client_0033_result9_message', client0033Fixtures.result9.messageBox, {
  titleResourceId: 0x0a,
  bodyResourceId: 0x0c,
});
assertDeepEqual('fixture_client_0033_result11_message', client0033Fixtures.result11.messageBox, {
  titleResourceId: 0x0a,
  bodyResourceId: 0x32,
});
assertDeepEqual('fixture_client_0033_result7_default_message', client0033Fixtures.result7Default.messageBox, {
  titleResourceId: 0x0a,
  bodyResourceId: 0x28,
});
assertDeepEqual('fixture_client_0033_error_retry_timer', client0033Fixtures.result12.timer, {
  id: 0x0b,
  intervalMs: 2000,
});
assertEqual('fixture_client_0033_error_sets_retry_flag', client0033Fixtures.result12.retryFlagAfter, true);
assertEqual(
  'fixture_client_0033_kills_prior_retry_timer',
  modelClient0033Handler({ frame: validateFrameFixtures.success, initialRetryFlag: true })
    .killedRetryTimer,
  true,
);

function buildClient8022Frame({ username, passwordHashText, clientIpv4 = 0 }) {
  const frame = Buffer.alloc(0x7c);
  makeHeader(0x78, 0x8022, 0).copy(frame, 0);
  asciiBytes(username, 24).copy(frame, 0x08);
  asciiBytes(passwordHashText, 24).copy(frame, 0x20);
  if (clientIpv4 !== 0) frame.writeUInt32LE(clientIpv4 >>> 0, 0x78);
  return frame;
}

function buildClient8065Frame({ uid, codePage, key }) {
  const frame = Buffer.alloc(0x54);
  makeHeader(0x50, 0x8065, 0).copy(frame, 0);
  frame.writeUInt32LE(uid >>> 0, 0x08);
  frame.writeUInt16LE(codePage & 0xffff, 0x10);
  key.copy(frame, 0x14, 0, 64);
  return frame;
}

function buildClient8066Frame({ uid, codePage, key, timecode = 0 }) {
  const frame = Buffer.alloc(0x54);
  makeHeader(0x50, 0x8066, timecode).copy(frame, 0);
  frame.writeUInt32LE(uid >>> 0, 0x08);
  frame.writeUInt16LE(codePage & 0xffff, 0x0c);
  key.copy(frame, 0x14, 0, 64);
  return frame;
}

function buildClient8001Frame({ uid, codePage, timecode = 0 }) {
  const frame = Buffer.alloc(0x14);
  makeHeader(0x10, 0x8001, timecode).copy(frame, 0);
  frame.writeUInt32LE(uid >>> 0, 0x08);
  frame.writeUInt16LE(codePage & 0xffff, 0x0c);
  return frame;
}

function applyE86Snoop(frame, opcode, ipv4Bytes) {
  assertEqual('fixture_snoop_ipv4_size', ipv4Bytes.length, 4);
  const copy = copyBufferToState(frame);
  if (opcode === 0x8065) {
    ipv4Bytes.copy(copy, 0x0c, 0, 4);
  } else if (opcode === 0x8066 || opcode === 0x8001) {
    ipv4Bytes.copy(copy, 0x10, 0, 4);
  }
  return copy;
}

const clientFrameFixtures = {
  login8022: buildClient8022Frame({
    username: 'acct-fixture',
    passwordHashText: '1234abcd_5678ef01',
  }),
  charList8065: buildClient8065Frame({
    uid: 42,
    codePage: 936,
    key: syntheticCertificationKey,
  }),
  enter8066: buildClient8066Frame({
    uid: 42,
    codePage: 936,
    key: syntheticCertificationKey,
    timecode: 0x1234,
  }),
  enter8001: buildClient8001Frame({
    uid: 42,
    codePage: 936,
    timecode: 0x5678,
  }),
};
const syntheticIpv4Bytes = Buffer.from([192, 0, 2, 10]);
const snooped8065 = applyE86Snoop(clientFrameFixtures.charList8065, 0x8065, syntheticIpv4Bytes);
const snooped8066 = applyE86Snoop(clientFrameFixtures.enter8066, 0x8066, syntheticIpv4Bytes);
const snooped8001 = applyE86Snoop(clientFrameFixtures.enter8001, 0x8001, syntheticIpv4Bytes);

assertEqual('fixture_client_8022_magic_len_opcode', clientFrameFixtures.login8022.subarray(0, 8).toString('hex'), '8cb3780022800000');
assertEqual('fixture_client_8022_declared_and_copied', clientFrameFixtures.login8022.length, 0x7c);
assertEqual(
  'fixture_client_8022_username_offset',
  clientFrameFixtures.login8022.subarray(0x08, 0x20).toString('ascii').replace(/\0+$/u, ''),
  'acct-fixture',
);
assertEqual(
  'fixture_client_8022_password_hash_offset',
  clientFrameFixtures.login8022.subarray(0x20, 0x38).toString('ascii').replace(/\0+$/u, ''),
  '1234abcd_5678ef01',
);
assertEqual(
  'fixture_client_8022_wire_copy_tail_zero',
  clientFrameFixtures.login8022.subarray(0x78, 0x7c).toString('hex'),
  '00000000',
);
assertEqual('fixture_client_8065_magic_len_opcode', clientFrameFixtures.charList8065.subarray(0, 8).toString('hex'), '8cb3500065800000');
assertEqual('fixture_client_8065_uid', clientFrameFixtures.charList8065.readUInt32LE(0x08), 42);
assertEqual(
  'fixture_client_8065_gap_before_code_page',
  clientFrameFixtures.charList8065.subarray(0x0c, 0x10).toString('hex'),
  '00000000',
);
assertEqual('fixture_client_8065_code_page_offset', clientFrameFixtures.charList8065.readUInt16LE(0x10), 936);
assert(
  'fixture_client_8065_key_offset',
  clientFrameFixtures.charList8065.subarray(0x14, 0x54).equals(syntheticCertificationKey),
  '0x14..0x53',
);
assertEqual('fixture_client_8066_magic_len_opcode_time', clientFrameFixtures.enter8066.subarray(0, 8).toString('hex'), '8cb3500066803412');
assertEqual('fixture_client_8066_code_page_offset', clientFrameFixtures.enter8066.readUInt16LE(0x0c), 936);
assertEqual(
  'fixture_client_8066_padding_before_key',
  clientFrameFixtures.enter8066.subarray(0x0e, 0x14).toString('hex'),
  '000000000000',
);
assert(
  'fixture_client_8066_key_offset',
  clientFrameFixtures.enter8066.subarray(0x14, 0x54).equals(syntheticCertificationKey),
  '0x14..0x53',
);
assertEqual('fixture_client_8001_magic_len_opcode_time', clientFrameFixtures.enter8001.subarray(0, 8).toString('hex'), '8cb3100001807856');
assertEqual('fixture_client_8001_uid', clientFrameFixtures.enter8001.readUInt32LE(0x08), 42);
assertEqual('fixture_client_8001_code_page', clientFrameFixtures.enter8001.readUInt16LE(0x0c), 936);
assertEqual(
  'fixture_client_8001_copy_tail_zero',
  clientFrameFixtures.enter8001.subarray(0x0e, 0x14).toString('hex'),
  '000000000000',
);
assertEqual(
  'fixture_snoop_8065_ipv4_payload_plus_4',
  snooped8065.subarray(0x0c, 0x10).toString('hex'),
  syntheticIpv4Bytes.toString('hex'),
);
assertEqual('fixture_snoop_8065_preserves_code_page', snooped8065.readUInt16LE(0x10), 936);
assertEqual(
  'fixture_snoop_8066_ipv4_payload_plus_8',
  snooped8066.subarray(0x10, 0x14).toString('hex'),
  syntheticIpv4Bytes.toString('hex'),
);
assertEqual('fixture_snoop_8066_preserves_code_page', snooped8066.readUInt16LE(0x0c), 936);
assertEqual(
  'fixture_snoop_8001_ipv4_payload_plus_8',
  snooped8001.subarray(0x10, 0x14).toString('hex'),
  syntheticIpv4Bytes.toString('hex'),
);

function modelZonedHexCodec(inputText) {
  return decodeHexLikeZoned(Buffer.from(inputText, 'ascii'));
}

assertEqual(
  'zoned_hex_key_input_size',
  Buffer.byteLength(syntheticCertificationKeyHex, 'ascii'),
  128,
);
const hexCodecFixtures = {
  lowercaseRoundTrip: {
    syntheticOnly: true,
    input: syntheticCertificationKeyHex,
    decodedHex: modelZonedHexCodec(syntheticCertificationKeyHex).toString('hex'),
    matches: modelZonedHexCodec(syntheticCertificationKeyHex).equals(syntheticCertificationKey),
  },
  uppercaseMismatch: {
    syntheticOnly: true,
    input: '6A',
    decodedByte: modelZonedHexCodec('6A')[0],
    intendedByte: 0x6a,
  },
  punctuationMismatch: {
    syntheticOnly: true,
    input: '@@',
    decodedByte: modelZonedHexCodec('@@')[0],
    intendedValidHex: false,
  },
};

assertEqual('fixture_hex_lowercase_roundtrip', hexCodecFixtures.lowercaseRoundTrip.matches, true);
assertEqual(
  'fixture_hex_lowercase_roundtrip_exact',
  hexCodecFixtures.lowercaseRoundTrip.decodedHex,
  syntheticCertificationKey.toString('hex'),
);
assertEqual('fixture_hex_uppercase_mismapped_0x71', hexCodecFixtures.uppercaseMismatch.decodedByte, 0x71);
assert('fixture_hex_uppercase_not_equal_intended', hexCodecFixtures.uppercaseMismatch.decodedByte !== 0x6a, '0x71 != 0x6a');
assertEqual('fixture_hex_punctuation_accepts_invalid', hexCodecFixtures.punctuationMismatch.decodedByte, 0x10);

function simulateDoUpGetCharList3({
  case: fixtureCase,
  packetKey,
  lookupOutcome,
  accountKeyHex = syntheticCertificationKeyHex,
  uninitializedBytes,
  firstInsertOk = true,
  secondInsertOk = true,
}) {
  const local9c = copyBufferToState(uninitializedBytes);
  let local9cInitialized = false;
  const trace = [];
  let responseCount = 0;
  const isPublic = packetKey !== null && packetKey.equals(publicKeyBuffer);

  if (isPublic) {
    trace.push('is_public_certification_key=true', 'skip-account-key-lookup');
  } else {
    trace.push('is_public_certification_key=false', 'get_user_certification_key');
    if (lookupOutcome === 'ok') {
      Buffer.from(accountKeyHex, 'ascii').copy(local9c, 0, 0, 128);
      local9cInitialized = true;
    } else {
      responseCount += 1;
      trace.push('DoErrCharList:get-key-failure');
    }
    const decoded = decodeHexLikeZoned(local9c.subarray(0, 128));
    if (packetKey === null || !decoded.equals(packetKey)) {
      trace.push('log-uncertified');
      responseCount += 1;
      trace.push('DoErrCharList:key-mismatch', 'return');
      return {
        syntheticOnly: true,
        case: fixtureCase,
        outcome: 'rejected',
        trace,
        responseCount,
        local9cInitialized,
        persistedKeyHex: null,
        insertCalls: [],
        potentialAcceptance: false,
      };
    }
  }

  trace.push('process_UpGetCharList');
  responseCount += 1;
  const insertCalls = ['insert'];
  trace.push('insert_certified_uid(mode=insert)');
  if (!firstInsertOk) {
    insertCalls.push('replace');
    trace.push('insert_certified_uid(mode=replace)', 'replace-return-ignored');
  }
  const persistedKeyHex = local9c.subarray(0, 128).toString('hex');
  return {
    syntheticOnly: true,
    case: fixtureCase,
    outcome: 'accepted',
    trace,
    responseCount,
    local9cInitialized,
    persistedKeyHex,
    persistedFromUninitialized: !local9cInitialized,
    insertCalls,
    firstInsertOk,
    secondInsertOk,
    potentialAcceptance:
      !isPublic && lookupOutcome !== 'ok' && !local9cInitialized,
  };
}

const uninitializedZeroAscii = Buffer.alloc(128, 0x30);
const uninitializedMatchingHex = Buffer.from(syntheticCertificationKeyHex, 'ascii');
const charList3Fixtures = {
  publicKeyNoLookup: simulateDoUpGetCharList3({
    case: 'public-key-skip-account-lookup',
    packetKey: publicKeyBuffer,
    lookupOutcome: 'not-called',
    uninitializedBytes: uninitializedZeroAscii,
  }),
  lookupOk: simulateDoUpGetCharList3({
    case: 'lookup-ok-lowercase-match',
    packetKey: syntheticCertificationKey,
    lookupOutcome: 'ok',
    uninitializedBytes: uninitializedZeroAscii,
  }),
  lookupErrorMismatch: simulateDoUpGetCharList3({
    case: 'lookup-error-continues-uninitialized-mismatch',
    packetKey: syntheticCertificationKey,
    lookupOutcome: 'error',
    uninitializedBytes: uninitializedZeroAscii,
  }),
  lookupErrorCoincidentalMatch: simulateDoUpGetCharList3({
    case: 'lookup-error-continues-uninitialized-coincidental-match',
    packetKey: syntheticCertificationKey,
    lookupOutcome: 'error',
    uninitializedBytes: uninitializedMatchingHex,
  }),
  insertFailsThenReplace: simulateDoUpGetCharList3({
    case: 'insert-fails-then-replace',
    packetKey: syntheticCertificationKey,
    lookupOutcome: 'ok',
    uninitializedBytes: uninitializedZeroAscii,
    firstInsertOk: false,
    secondInsertOk: false,
  }),
};

assertEqual('fixture_charlist3_public_no_lookup_outcome', charList3Fixtures.publicKeyNoLookup.outcome, 'accepted');
assertEqual('fixture_charlist3_public_local_uninitialized', charList3Fixtures.publicKeyNoLookup.local9cInitialized, false);
assertEqual(
  'fixture_charlist3_public_persists_uninitialized',
  charList3Fixtures.publicKeyNoLookup.persistedFromUninitialized,
  true,
);
assertEqual(
  'fixture_charlist3_public_persisted_zero_sentinel',
  charList3Fixtures.publicKeyNoLookup.persistedKeyHex,
  uninitializedZeroAscii.toString('hex'),
);
assertDeepEqual('fixture_charlist3_public_insert_once', charList3Fixtures.publicKeyNoLookup.insertCalls, [
  'insert',
]);
assertEqual('fixture_charlist3_lookup_ok_accepted', charList3Fixtures.lookupOk.outcome, 'accepted');
assertEqual('fixture_charlist3_lookup_ok_initialized', charList3Fixtures.lookupOk.local9cInitialized, true);
assertEqual('fixture_charlist3_lookup_ok_response_count', charList3Fixtures.lookupOk.responseCount, 1);
assertDeepEqual('fixture_charlist3_lookup_ok_insert_once', charList3Fixtures.lookupOk.insertCalls, [
  'insert',
]);
assertEqual('fixture_charlist3_lookup_error_mismatch_outcome', charList3Fixtures.lookupErrorMismatch.outcome, 'rejected');
assertEqual('fixture_charlist3_lookup_error_mismatch_responses', charList3Fixtures.lookupErrorMismatch.responseCount, 2);
assertDeepEqual('fixture_charlist3_lookup_error_mismatch_trace', charList3Fixtures.lookupErrorMismatch.trace, [
  'is_public_certification_key=false',
  'get_user_certification_key',
  'DoErrCharList:get-key-failure',
  'log-uncertified',
  'DoErrCharList:key-mismatch',
  'return',
]);
assertEqual(
  'fixture_charlist3_lookup_error_coincidental_outcome',
  charList3Fixtures.lookupErrorCoincidentalMatch.outcome,
  'accepted',
);
assertEqual(
  'fixture_charlist3_lookup_error_coincidental_double_response',
  charList3Fixtures.lookupErrorCoincidentalMatch.responseCount,
  2,
);
assertEqual(
  'fixture_charlist3_lookup_error_coincidental_uninitialized',
  charList3Fixtures.lookupErrorCoincidentalMatch.potentialAcceptance,
  true,
);
assertDeepEqual(
  'fixture_charlist3_insert_failure_then_replace',
  charList3Fixtures.insertFailsThenReplace.insertCalls,
  ['insert', 'replace'],
);
assertEqual(
  'fixture_charlist3_replace_failure_ignored',
  charList3Fixtures.insertFailsThenReplace.secondInsertOk,
  false,
);
assertEqual(
  'fixture_charlist3_bypass_8024_startuse',
  directCallsFor('zoned', 'process_UpGetCharList').some((call) => call.names.includes('gsend_up_startuse')),
  true,
);

function createCertifiedUidFixture() {
  const accountKeys = new Map([[42, syntheticCertificationKeyHex]]);
  const certifiedRows = new Map();
  const trace = [];

  function issueVia8065(uid, serverId, candidateHex, firstInsertOk = true) {
    assertEqual(`fixture_certified_lookup_${uid}`, accountKeys.get(uid), candidateHex);
    trace.push(`8065:verify-account-key:${uid}`);
    const rowKey = `${uid}:${serverId}`;
    const mode = certifiedRows.has(rowKey) ? 'replace' : 'insert';
    if (!firstInsertOk && mode === 'insert') {
      trace.push(`8065:insert-fail:${uid}`);
      certifiedRows.set(rowKey, candidateHex);
      trace.push(`8065:replace:${uid}`);
    } else {
      certifiedRows.set(rowKey, candidateHex);
      trace.push(`8065:${mode}:${uid}`);
    }
  }

  function enterVia8066(uid, serverId, candidateHex) {
    const accepted = certifiedRows.get(`${uid}:${serverId}`) === candidateHex;
    trace.push(`8066:check:${uid}:${accepted ? 'allow' : 'deny'}`);
    return accepted;
  }

  function rotateAccountKey(uid, newKeyHex) {
    accountKeys.set(uid, newKeyHex);
    trace.push(`login:account-key-rotated:${uid}`);
  }

  function gamedCleanup(uid, serverId) {
    certifiedRows.delete(`${uid}:${serverId}`);
    trace.push(`gamed:delete-certified:${uid}`);
  }

  issueVia8065(42, 1, syntheticCertificationKeyHex, false);
  const repeatOne = enterVia8066(42, 1, syntheticCertificationKeyHex);
  const repeatTwo = enterVia8066(42, 1, syntheticCertificationKeyHex);
  const rotatedKeyHex = 'ab'.repeat(64);
  rotateAccountKey(42, rotatedKeyHex);
  const oldCertifiedAcceptedAfterLogin = enterVia8066(
    42,
    1,
    syntheticCertificationKeyHex,
  );
  const newAccountKeyAcceptedByCertified = enterVia8066(42, 1, rotatedKeyHex);
  gamedCleanup(42, 1);
  const afterCleanup = enterVia8066(42, 1, syntheticCertificationKeyHex);

  return {
    syntheticOnly: true,
    trace,
    repeatOne,
    repeatTwo,
    oldCertifiedAcceptedAfterLogin,
    newAccountKeyAcceptedByCertified,
    afterCleanup,
    zonedDeleteCertifiedDirectCalls: certifiedUidDeleteCallSites.zoned.length,
    gamedDeleteCertifiedDirectCalls: certifiedUidDeleteCallSites.gamed.length,
    reusePolicy: 'not-one-time-while-certified-row-remains',
    loginRotationSynchronizesCertifiedUid: false,
  };
}

const certifiedUidFixture = createCertifiedUidFixture();
assertEqual('fixture_certified_repeat_one', certifiedUidFixture.repeatOne, true);
assertEqual('fixture_certified_repeat_two', certifiedUidFixture.repeatTwo, true);
assertEqual('fixture_certified_old_row_after_login_rotation', certifiedUidFixture.oldCertifiedAcceptedAfterLogin, true);
assertEqual('fixture_certified_new_key_not_in_row', certifiedUidFixture.newAccountKeyAcceptedByCertified, false);
assertEqual('fixture_certified_removed_by_gamed_cleanup', certifiedUidFixture.afterCleanup, false);
assertDeepEqual('fixture_certified_trace', certifiedUidFixture.trace, [
  '8065:verify-account-key:42',
  '8065:insert-fail:42',
  '8065:replace:42',
  '8066:check:42:allow',
  '8066:check:42:allow',
  'login:account-key-rotated:42',
  '8066:check:42:allow',
  '8066:check:42:deny',
  'gamed:delete-certified:42',
  '8066:check:42:deny',
]);

function simulateZonedEntry(input) {
  const trace = [];
  let resultCode = 0;
  let oldCharKickedBeforeAuth = false;
  let oldUidKickedAfterAuth = false;
  let gsendEnterSent = false;
  let sendEnterSent = false;
  let sendChangeTargetSent = false;
  let existingPlayerDeletedOnAuthFailure = false;
  let newSessionPresent = !input.existingSkey;
  let newPlayerPresent = false;

  if (input.existingSkey) {
    trace.push('find_session:hit', 'send_enter_zone(result=6)', 'preserve-existing-session');
    return {
      syntheticOnly: true,
      case: input.case,
      resultCode: 6,
      trace,
      oldCharKickedBeforeAuth,
      oldUidKickedAfterAuth,
      gsendEnterSent,
      sendEnterSent,
      sendChangeTargetSent,
      existingPlayerDeletedOnAuthFailure,
      newSessionPresent: false,
      newPlayerPresent: false,
    };
  }

  trace.push('find_session:miss', 'allocate_session_0x3f24', 'find_session_charid');
  if (input.existingSameCharSession) {
    oldCharKickedBeforeAuth = true;
    trace.push(
      'send_InformForcedDisconnect(old,reason=1)',
      'disconnect_existing_session(old,sendLeave=1)',
    );
  }
  trace.push('add_session');
  trace.push('find_player', 'find_spawn_player', 'read_player');

  const existingPlayerAndSpawn = input.existingPlayerAndSpawn === true;
  let authAccepted = false;
  if (input.ticketMode === 'public') {
    authAccepted = true;
    trace.push('is_public_certification_key=true');
  } else if (input.ticketMode === 'null-key') {
    trace.push('is_public_certification_key=false', 'find_certified_uid');
    authAccepted = false;
  } else {
    trace.push('is_public_certification_key=false', 'find_certified_uid');
    authAccepted = input.ticketMode === 'certified-ok';
  }

  if (!authAccepted) {
    resultCode = 0x0d;
    trace.push('send_enter_zone(result=13)', 'delete_session');
    newSessionPresent = false;
    if (existingPlayerAndSpawn) {
      existingPlayerDeletedOnAuthFailure = true;
      trace.push('delete_player(existing-player)');
    } else {
      newPlayerPresent = false;
      trace.push('delete_player(new-player)');
    }
    return {
      syntheticOnly: true,
      case: input.case,
      resultCode,
      trace,
      oldCharKickedBeforeAuth,
      oldUidKickedAfterAuth,
      gsendEnterSent,
      sendEnterSent,
      sendChangeTargetSent,
      existingPlayerDeletedOnAuthFailure,
      newSessionPresent,
      newPlayerPresent,
    };
  }

  if (existingPlayerAndSpawn) {
    trace.push(
      'clear_spawn+0xc6',
      'clear_spawn+199',
      'bind_session',
      'send_enter_zone',
      'send_change_target',
    );
    sendEnterSent = true;
    sendChangeTargetSent = true;
  } else {
    newPlayerPresent = true;
    if (input.readPlayerResult === 0) {
      resultCode = 9;
      trace.push('send_enter_zone(result=9)', 'free(player)', 'delete_session');
      newPlayerPresent = false;
      newSessionPresent = false;
      return {
        syntheticOnly: true,
        case: input.case,
        resultCode,
        trace,
        oldCharKickedBeforeAuth,
        oldUidKickedAfterAuth,
        gsendEnterSent,
        sendEnterSent,
        sendChangeTargetSent,
        existingPlayerDeletedOnAuthFailure,
        newSessionPresent,
        newPlayerPresent,
      };
    }

    if (input.sameUidOtherPlayer) {
      oldUidKickedAfterAuth = true;
      trace.push(
        'find_player_uid:hit',
        'send_InformForcedDisconnect(uidOld,reason=1)',
        'disconnect_existing_session(uidOld,sendLeave=1)',
      );
    }
    trace.push('add_player', 'make_spawn_player');
    if (input.makeSpawnOk === false) {
      resultCode = 7;
      trace.push('send_enter_zone(result=7)', 'delete_session', 'delete_player');
      newPlayerPresent = false;
      newSessionPresent = false;
      return {
        syntheticOnly: true,
        case: input.case,
        resultCode,
        trace,
        oldCharKickedBeforeAuth,
        oldUidKickedAfterAuth,
        gsendEnterSent,
        sendEnterSent,
        sendChangeTargetSent,
        existingPlayerDeletedOnAuthFailure,
        newSessionPresent,
        newPlayerPresent,
      };
    }
    gsendEnterSent = true;
    sendEnterSent = true;
    trace.push('gsend_up_enter_zone(0xa003)', 'send_enter_zone(0x0004)');
  }

  return {
    syntheticOnly: true,
    case: input.case,
    resultCode,
    trace,
    oldCharKickedBeforeAuth,
    oldUidKickedAfterAuth,
    gsendEnterSent,
    sendEnterSent,
    sendChangeTargetSent,
    existingPlayerDeletedOnAuthFailure,
    newSessionPresent,
    newPlayerPresent,
  };
}

const zonedEntryFixtures = {
  duplicateSameSkey: simulateZonedEntry({
    case: 'duplicate-session-key',
    existingSkey: true,
  }),
  sameCharInvalidTicketPreAuthKick: simulateZonedEntry({
    case: 'same-char-invalid-ticket-pre-auth-kick',
    existingSameCharSession: true,
    ticketMode: 'certified-mismatch',
  }),
  invalidTicket: simulateZonedEntry({
    case: 'new-player-invalid-ticket',
    ticketMode: 'certified-mismatch',
  }),
  nullKey8001: simulateZonedEntry({
    case: 'legacy-8001-null-key',
    ticketMode: 'null-key',
  }),
  readPlayerZero: simulateZonedEntry({
    case: 'read-player-zero',
    ticketMode: 'certified-ok',
    readPlayerResult: 0,
  }),
  makeSpawnFailure: simulateZonedEntry({
    case: 'make-spawn-failure',
    ticketMode: 'certified-ok',
    makeSpawnOk: false,
  }),
  validNewPlayer: simulateZonedEntry({
    case: 'valid-new-player',
    ticketMode: 'certified-ok',
  }),
  validPublicKey: simulateZonedEntry({
    case: 'valid-public-key',
    ticketMode: 'public',
  }),
  validSameUidOtherChar: simulateZonedEntry({
    case: 'valid-same-uid-other-char',
    ticketMode: 'certified-ok',
    sameUidOtherPlayer: true,
  }),
  existingSpawnReconnectValid: simulateZonedEntry({
    case: 'existing-player-spawn-reconnect-valid',
    existingPlayerAndSpawn: true,
    ticketMode: 'certified-ok',
  }),
  existingSpawnReconnectInvalid: simulateZonedEntry({
    case: 'existing-player-spawn-reconnect-invalid',
    existingPlayerAndSpawn: true,
    ticketMode: 'certified-mismatch',
  }),
};

assertEqual('fixture_zoned_duplicate_skey_result', zonedEntryFixtures.duplicateSameSkey.resultCode, 6);
assertEqual('fixture_zoned_duplicate_skey_preserves_old', zonedEntryFixtures.duplicateSameSkey.newSessionPresent, false);
assertEqual(
  'fixture_zoned_invalid_ticket_kicks_same_char_before_auth',
  zonedEntryFixtures.sameCharInvalidTicketPreAuthKick.oldCharKickedBeforeAuth,
  true,
);
assertEqual(
  'fixture_zoned_pre_auth_kick_then_rejects_new',
  zonedEntryFixtures.sameCharInvalidTicketPreAuthKick.resultCode,
  0x0d,
);
assertDeepEqual(
  'fixture_zoned_invalid_ticket_trace',
  zonedEntryFixtures.invalidTicket.trace,
  [
    'find_session:miss',
    'allocate_session_0x3f24',
    'find_session_charid',
    'add_session',
    'find_player',
    'find_spawn_player',
    'read_player',
    'is_public_certification_key=false',
    'find_certified_uid',
    'send_enter_zone(result=13)',
    'delete_session',
    'delete_player(new-player)',
  ],
);
assertEqual('fixture_zoned_legacy_8001_result_13', zonedEntryFixtures.nullKey8001.resultCode, 0x0d);
assertEqual('fixture_zoned_read_player_zero_result_9', zonedEntryFixtures.readPlayerZero.resultCode, 9);
assertEqual('fixture_zoned_read_player_zero_cleanup', zonedEntryFixtures.readPlayerZero.trace.slice(-3).join(','), 'send_enter_zone(result=9),free(player),delete_session');
assertEqual('fixture_zoned_make_spawn_fail_result_7', zonedEntryFixtures.makeSpawnFailure.resultCode, 7);
assertEqual('fixture_zoned_valid_new_result_0', zonedEntryFixtures.validNewPlayer.resultCode, 0);
assertEqual('fixture_zoned_valid_new_gsend_enter', zonedEntryFixtures.validNewPlayer.gsendEnterSent, true);
assertEqual('fixture_zoned_valid_new_send_enter', zonedEntryFixtures.validNewPlayer.sendEnterSent, true);
assertEqual('fixture_zoned_public_key_result_0', zonedEntryFixtures.validPublicKey.resultCode, 0);
assertEqual(
  'fixture_zoned_same_uid_kick_after_auth',
  zonedEntryFixtures.validSameUidOtherChar.oldUidKickedAfterAuth,
  true,
);
assert(
  'fixture_zoned_uid_kick_order_after_auth',
  zonedEntryFixtures.validSameUidOtherChar.trace.indexOf('find_certified_uid') <
    zonedEntryFixtures.validSameUidOtherChar.trace.indexOf('find_player_uid:hit'),
  'ticket verification precedes UID takeover',
);
assertEqual(
  'fixture_zoned_existing_reconnect_result_0',
  zonedEntryFixtures.existingSpawnReconnectValid.resultCode,
  0,
);
assertEqual(
  'fixture_zoned_existing_reconnect_clears_spawn_c6',
  zonedEntryFixtures.existingSpawnReconnectValid.trace.includes('clear_spawn+0xc6'),
  true,
);
assertEqual(
  'fixture_zoned_existing_reconnect_clears_spawn_199',
  zonedEntryFixtures.existingSpawnReconnectValid.trace.includes('clear_spawn+199'),
  true,
);
assertEqual(
  'fixture_zoned_existing_reconnect_no_gsend_up_enter',
  zonedEntryFixtures.existingSpawnReconnectValid.gsendEnterSent,
  false,
);
assertEqual(
  'fixture_zoned_existing_reconnect_sends_target',
  zonedEntryFixtures.existingSpawnReconnectValid.sendChangeTargetSent,
  true,
);
assertEqual(
  'fixture_zoned_existing_reconnect_invalid_deletes_existing_player',
  zonedEntryFixtures.existingSpawnReconnectInvalid.existingPlayerDeletedOnAuthFailure,
  true,
);

function buildZonedLeaveFrame({ zoneId, subjectId, disconnect, disconnectFlag = 0 }) {
  const frame = Buffer.alloc(0x10);
  makeHeader(0x0c, 0xa004, 0x2222).copy(frame, 0);
  frame.writeUInt32LE(subjectId >>> 0, 0x08);
  frame[0x0c] = disconnect ? 0x00 : zoneId & 0xff;
  frame[0x0d] = disconnect ? (disconnectFlag === 1 ? 1 : 0) : 0x00;
  return frame;
}

const zonedCleanupFixtures = {
  ordinaryLeaveZone7: buildZonedLeaveFrame({
    zoneId: 7,
    subjectId: 42,
    disconnect: false,
  }),
  disconnectLeaveFlag1: buildZonedLeaveFrame({
    zoneId: 7,
    subjectId: 42,
    disconnect: true,
    disconnectFlag: 1,
  }),
  disconnectLeaveFlag0: buildZonedLeaveFrame({
    zoneId: 7,
    subjectId: 42,
    disconnect: true,
    disconnectFlag: 0,
  }),
};

assertEqual(
  'fixture_zoned_ordinary_leave_zone_byte',
  zonedCleanupFixtures.ordinaryLeaveZone7[0x0c],
  7,
);
assertEqual(
  'fixture_zoned_ordinary_leave_secondary_flag',
  zonedCleanupFixtures.ordinaryLeaveZone7[0x0d],
  0,
);
assertEqual(
  'fixture_zoned_disconnect_leave_zero_byte',
  zonedCleanupFixtures.disconnectLeaveFlag1[0x0c],
  0,
);
assertEqual(
  'fixture_zoned_disconnect_leave_flag1',
  zonedCleanupFixtures.disconnectLeaveFlag1[0x0d],
  1,
);
assertEqual(
  'fixture_zoned_disconnect_leave_flag0',
  zonedCleanupFixtures.disconnectLeaveFlag0[0x0d],
  0,
);

const cleanupSignalFixtures = {
  disconnectExistingWithSpawnSendLeave1: {
    syntheticOnly: true,
    hasSpawn: true,
    sendLeaveFlag: 1,
    trace: [
      'close-active-mode',
      'gsend_up_leave_zone',
      'DoDisconnect(0x41)',
      'cancel-trade-pet-horse',
      'ready_save_player(second=0)',
      'request_save_player_basic',
      'save_player',
      'send_zone_despawn_to_visible',
      'db_log(type=4)',
      'spawn_clean_list',
    ],
  },
  disconnectExistingWithSpawnSendLeave0: {
    syntheticOnly: true,
    hasSpawn: true,
    sendLeaveFlag: 0,
    trace: [
      'close-active-mode',
      'DoDisconnect(0x41)',
      'cancel-trade-pet-horse',
      'ready_save_player(second=0)',
      'request_save_player_basic',
      'save_player',
      'send_zone_despawn_to_visible',
      'db_log(type=4)',
      'spawn_clean_list',
    ],
  },
  disconnectExistingWithoutSpawn: {
    syntheticOnly: true,
    hasSpawn: false,
    trace: ['delete_session'],
  },
  forcedDisconnect: {
    syntheticOnly: true,
    reason: 1,
    trace: [
      'find_session_charid',
      'send_InformForcedDisconnect(reason=1)',
      'disconnect_existing_session(sendLeave=0)',
    ],
    sendsOrdinaryLeave: false,
  },
  realDisconnect: {
    syntheticOnly: true,
    trace: [
      'gsend_up_leave_zone_disconnect',
      'ready_save_player(second=1)',
      'request_save_player_basic',
      'save_player',
      'send_zone_despawn_to_visible',
      'db_log(type=3)',
      'spawn_clean_list',
    ],
  },
};

assert(
  'fixture_cleanup_sendleave1_has_ordinary_leave',
  cleanupSignalFixtures.disconnectExistingWithSpawnSendLeave1.trace.includes('gsend_up_leave_zone'),
  'sendLeave=1',
);
assert(
  'fixture_cleanup_sendleave0_no_ordinary_leave',
  !cleanupSignalFixtures.disconnectExistingWithSpawnSendLeave0.trace.includes('gsend_up_leave_zone'),
  'sendLeave=0',
);
assertDeepEqual(
  'fixture_cleanup_no_spawn_only_delete_session',
  cleanupSignalFixtures.disconnectExistingWithoutSpawn.trace,
  ['delete_session'],
);
assertEqual('fixture_cleanup_forced_disconnect_skips_ordinary_leave', cleanupSignalFixtures.forcedDisconnect.sendsOrdinaryLeave, false);
assert(
  'fixture_cleanup_real_disconnect_uses_disconnect_leave',
  cleanupSignalFixtures.realDisconnect.trace[0] === 'gsend_up_leave_zone_disconnect',
  'first trace entry',
);
assertEqual('fixture_cleanup_real_disconnect_db_log_type3', cleanupSignalFixtures.realDisconnect.trace.includes('db_log(type=3)'), true);

function simulateGamedEnterZone(input) {
  const trace = [];
  let node = input.node ? { ...input.node } : null;
  let reason = null;
  let result = 'accepted';

  if (!node) {
    node = { uid: input.uid, charId: input.charId, isLeft: false, expiry: 0 };
    trace.push('calloc_0x564', 'add_char_in_zone');
  } else if (node.charId !== 0 && node.charId !== input.charId) {
    trace.push(
      'existing-node',
      `send_forced_disconnect2(newChar=${input.charId},reason=1)`,
      'keep-old-char',
    );
    return {
      syntheticOnly: true,
      case: input.case,
      result: 'rejected-duplicate-uid-other-char',
      reason: 1,
      trace,
      node: { ...node },
    };
  } else if (node.charId === 0) {
    trace.push('existing-placeholder-charid-0', 'read_user_status');
    if (input.userStatusReadOk === false) {
      reason = 0;
      result = 'rejected';
      trace.push('send_forced_disconnect2(reason=0)', 'return-without-expiry');
      return {
        syntheticOnly: true,
        case: input.case,
        result,
        reason,
        trace,
        node: { ...node },
      };
    }
    if (input.status === 5 && input.releaseDeltaSeconds !== 0) reason = 2;
    else if (input.billingType === 'usage_pricing' && input.billingRemaining === 0) reason = 3;
    else if (input.billingType === 'club') {
      if (input.billingRemaining === 0) reason = 4;
      else if (input.clubCurrent >= input.clubMax) reason = 5;
    } else if (input.billingType === 'flat_pricing' && input.billingRemaining < 1) reason = 8;
    else if (input.billingType === 'unknown') reason = 9;
    if (reason !== null) {
      node.isLeft = true;
      node.expiry = input.pulse - 1;
      trace.push(
        `send_forced_disconnect2(reason=${reason})`,
        `set-is-left`,
        `set-expiry=${input.pulse - 1}`,
      );
      return {
        syntheticOnly: true,
        case: input.case,
        result: 'rejected',
        reason,
        trace,
        node: { ...node },
      };
    }
    trace.push('move_uid_to_zone', 'set-charid', 'bind-packet-fields');
    node.charId = input.charId;
  } else {
    trace.push('existing-node-same-char', 'move_uid_to_zone', 'bind-packet-fields');
  }
  node.isLeft = false;
  node.expiry = 0;
  trace.push('clear-is-left-and-expiry');
  return {
    syntheticOnly: true,
    case: input.case,
    result,
    reason,
    trace,
    node,
  };
}

const gamedEnterZoneFixtures = {
  newUid: simulateGamedEnterZone({
    case: 'new-uid-node',
    uid: 42,
    charId: 1001,
  }),
  sameUidDifferentChar: simulateGamedEnterZone({
    case: 'same-uid-different-char',
    uid: 42,
    charId: 1002,
    node: { uid: 42, charId: 1001, isLeft: false, expiry: 0 },
  }),
  sameCharMove: simulateGamedEnterZone({
    case: 'same-char-move',
    uid: 42,
    charId: 1001,
    node: { uid: 42, charId: 1001, isLeft: true, expiry: 99 },
  }),
  placeholderDbError: simulateGamedEnterZone({
    case: 'placeholder-read-user-status-db-error',
    uid: 42,
    charId: 1001,
    pulse: 500,
    node: { uid: 42, charId: 0, isLeft: false, expiry: 0 },
    userStatusReadOk: false,
  }),
  placeholderBan: simulateGamedEnterZone({
    case: 'placeholder-billing-reject-reason-2',
    uid: 42,
    charId: 1001,
    pulse: 500,
    node: { uid: 42, charId: 0, isLeft: false, expiry: 0 },
    status: 5,
    releaseDeltaSeconds: 10,
  }),
  placeholderUsageZero: simulateGamedEnterZone({
    case: 'placeholder-billing-reject-reason-3',
    uid: 42,
    charId: 1001,
    pulse: 500,
    node: { uid: 42, charId: 0, isLeft: false, expiry: 0 },
    status: 0,
    billingType: 'usage_pricing',
    billingRemaining: 0,
  }),
  placeholderClubZero: simulateGamedEnterZone({
    case: 'placeholder-billing-reject-reason-4',
    uid: 42,
    charId: 1001,
    pulse: 500,
    node: { uid: 42, charId: 0, isLeft: false, expiry: 0 },
    status: 0,
    billingType: 'club',
    billingRemaining: 0,
    clubCurrent: 0,
    clubMax: 10,
  }),
  placeholderClubFull: simulateGamedEnterZone({
    case: 'placeholder-billing-reject-reason-5',
    uid: 42,
    charId: 1001,
    pulse: 500,
    node: { uid: 42, charId: 0, isLeft: false, expiry: 0 },
    status: 0,
    billingType: 'club',
    billingRemaining: 60,
    clubCurrent: 10,
    clubMax: 10,
  }),
  placeholderFlatEmpty: simulateGamedEnterZone({
    case: 'placeholder-billing-reject-reason-8',
    uid: 42,
    charId: 1001,
    pulse: 500,
    node: { uid: 42, charId: 0, isLeft: false, expiry: 0 },
    status: 0,
    billingType: 'flat_pricing',
    billingRemaining: 0,
  }),
  placeholderUnknown: simulateGamedEnterZone({
    case: 'placeholder-billing-reject-reason-9',
    uid: 42,
    charId: 1001,
    pulse: 500,
    node: { uid: 42, charId: 0, isLeft: false, expiry: 0 },
    status: 0,
    billingType: 'unknown',
  }),
  placeholderAccepted: simulateGamedEnterZone({
    case: 'placeholder-billing-accepted',
    uid: 42,
    charId: 1001,
    pulse: 500,
    node: { uid: 42, charId: 0, isLeft: false, expiry: 0 },
    status: 0,
    billingType: 'flat_pricing',
    billingRemaining: 60,
  }),
};

assertEqual('fixture_gamed_new_uid_accepted', gamedEnterZoneFixtures.newUid.result, 'accepted');
assertEqual('fixture_gamed_new_uid_charid', gamedEnterZoneFixtures.newUid.node.charId, 1001);
assertEqual(
  'fixture_gamed_duplicate_uid_other_char_rejected',
  gamedEnterZoneFixtures.sameUidDifferentChar.result,
  'rejected-duplicate-uid-other-char',
);
assertEqual('fixture_gamed_duplicate_uid_keeps_old_char', gamedEnterZoneFixtures.sameUidDifferentChar.node.charId, 1001);
assertEqual('fixture_gamed_same_char_move_clears_expiry', gamedEnterZoneFixtures.sameCharMove.node.expiry, 0);
assertEqual('fixture_gamed_same_char_move_not_left', gamedEnterZoneFixtures.sameCharMove.node.isLeft, false);
assertEqual('fixture_gamed_placeholder_dberr_reason_0', gamedEnterZoneFixtures.placeholderDbError.reason, 0);
assertEqual('fixture_gamed_placeholder_dberr_no_expiry', gamedEnterZoneFixtures.placeholderDbError.node.expiry, 0);
assertEqual('fixture_gamed_placeholder_ban_reason_2', gamedEnterZoneFixtures.placeholderBan.reason, 2);
assertEqual('fixture_gamed_placeholder_usage_zero_reason_3', gamedEnterZoneFixtures.placeholderUsageZero.reason, 3);
assertEqual('fixture_gamed_placeholder_club_zero_reason_4', gamedEnterZoneFixtures.placeholderClubZero.reason, 4);
assertEqual('fixture_gamed_placeholder_club_full_reason_5', gamedEnterZoneFixtures.placeholderClubFull.reason, 5);
assertEqual('fixture_gamed_placeholder_flat_empty_reason_8', gamedEnterZoneFixtures.placeholderFlatEmpty.reason, 8);
assertEqual('fixture_gamed_placeholder_unknown_reason_9', gamedEnterZoneFixtures.placeholderUnknown.reason, 9);
for (const [key, fixture] of Object.entries(gamedEnterZoneFixtures)) {
  if (fixture.node.charId === 0 && fixture.reason && fixture.reason !== 0) {
    assertEqual(`fixture_gamed_${key}_is_left`, fixture.node.isLeft, true);
    assertEqual(`fixture_gamed_${key}_expiry_pulse_minus_1`, fixture.node.expiry, 499);
  }
}
assertEqual('fixture_gamed_placeholder_acccepted_charid', gamedEnterZoneFixtures.placeholderAccepted.node.charId, 1001);
assertEqual('fixture_gamed_placeholder_acccepted_not_left', gamedEnterZoneFixtures.placeholderAccepted.node.isLeft, false);

function simulateGamedStartUse({ case: fixtureCase, node, uid, pulse = 500 }) {
  const trace = [];
  let current = node ? { ...node } : null;
  if (!current) {
    trace.push('calloc_0x564', 'add_char_in_zone', 'clear-session-fields');
    return {
      syntheticOnly: true,
      case: fixtureCase,
      trace,
      node: { uid, charId: 0, isLeft: false, expiry: 0 },
      forcedDisconnectSent: false,
    };
  }
  trace.push('existing-node');
  let forcedDisconnectSent = false;
  if (current.charId !== 0) {
    forcedDisconnectSent = true;
    trace.push(
      `send_forced_disconnect(char=${current.charId},reason=1)`,
      'move_uid_to_zone',
      'increase_IChar_TimeUsed',
    );
  }
  trace.push('clear-session-fields', 'set-charid-0');
  return {
    syntheticOnly: true,
    case: fixtureCase,
    trace,
    node: { uid, charId: 0, isLeft: false, expiry: 0 },
    forcedDisconnectSent,
  };
}

const gamedStartUseFixtures = {
  noNode: simulateGamedStartUse({
    case: 'no-node-create-placeholder',
    uid: 42,
    node: null,
  }),
  occupiedNode: simulateGamedStartUse({
    case: 'occupied-node-taken-over',
    uid: 42,
    node: { uid: 42, charId: 1001, isLeft: false, expiry: 0 },
  }),
  placeholderNode: simulateGamedStartUse({
    case: 'existing-placeholder',
    uid: 42,
    node: { uid: 42, charId: 0, isLeft: false, expiry: 0 },
  }),
};

assertEqual('fixture_gamed_startuse_no_node_placeholder', gamedStartUseFixtures.noNode.node.charId, 0);
assertEqual('fixture_gamed_startuse_occupied_kicks_old', gamedStartUseFixtures.occupiedNode.forcedDisconnectSent, true);
assertEqual('fixture_gamed_startuse_occupied_clears_charid', gamedStartUseFixtures.occupiedNode.node.charId, 0);
assertEqual('fixture_gamed_startuse_placeholder_no_kick', gamedStartUseFixtures.placeholderNode.forcedDisconnectSent, false);

function modelDelayedLeaveAtPulse({ leftAtPulse, duePulse, pulse }) {
  return {
    syntheticOnly: true,
    leftAtPulse,
    duePulse,
    pulse,
    deleted: duePulse < pulse,
    elapsedPulses: pulse - leftAtPulse,
  };
}

function nextHeartbeatDeletionPulse(duePulse) {
  let pulse = 0;
  while (pulse <= duePulse) {
    pulse += 60;
  }
  return pulse;
}

const timerFixtures = {
  leftAt1000Expiry1300: modelDelayedLeaveAtPulse({
    leftAtPulse: 1000,
    duePulse: 1300,
    pulse: 1300,
  }),
  onePulseAfterExpiry: modelDelayedLeaveAtPulse({
    leftAtPulse: 1000,
    duePulse: 1300,
    pulse: 1301,
  }),
  firstHeartbeatAfterExpiry: nextHeartbeatDeletionPulse(1300),
  minimumObservedDelayPulse: (() => {
    const due = 59 + 300;
    return nextHeartbeatDeletionPulse(due) - 59;
  })(),
  maximumObservedDelayPulse: (() => {
    const due = 0 + 300;
    return nextHeartbeatDeletionPulse(due) - 0;
  })(),
  pulseMs: 100,
  tickIntervalPulses: 60,
  deleteListPollIntervalsPulses: 300,
  deleteListBatchLimit: 100,
};

assertEqual('fixture_timer_not_deleted_at_exact_expiry', timerFixtures.leftAt1000Expiry1300.deleted, false);
assertEqual('fixture_timer_deleted_after_strict_expiry', timerFixtures.onePulseAfterExpiry.deleted, true);
assertEqual('fixture_timer_first_heartbeat_1320', timerFixtures.firstHeartbeatAfterExpiry, 1320);
assertEqual('fixture_timer_min_delay_301_pulses', timerFixtures.minimumObservedDelayPulse, 301);
assertEqual('fixture_timer_max_delay_360_pulses', timerFixtures.maximumObservedDelayPulse, 360);
assertEqual('fixture_timer_min_delay_ms_at_100ms', timerFixtures.minimumObservedDelayPulse * timerFixtures.pulseMs, 30100);
assertEqual('fixture_timer_max_delay_ms_at_100ms', timerFixtures.maximumObservedDelayPulse * timerFixtures.pulseMs, 36000);
assertEqual('fixture_gamed_tick_update_every_60', timerFixtures.tickIntervalPulses, 60);
assertEqual('fixture_gamed_delete_list_poll_every_300', timerFixtures.deleteListPollIntervalsPulses, 300);

function simulateDeleteListCases() {
  const state = {
    deleteRows: [{ uid: 42, serverId: 2 }],
    certifiedRows: new Map([['42:2', syntheticCertificationKeyHex]]),
    onlineNodes: new Set([42]),
    isUsing: new Map([[42, 1]]),
    trace: [],
  };

  function pollOnce(batchLimit = 100) {
    const batch = state.deleteRows.slice(0, batchLimit);
    for (const row of batch) {
      if (state.onlineNodes.has(row.uid)) {
        state.trace.push(
          `online:${row.uid}:send_forced_disconnect(reason=1)`,
          `online:${row.uid}:delete_node`,
          `online:${row.uid}:clear_is_using`,
          `online:${row.uid}:delete_certified_uid`,
          `online:${row.uid}:delete_delete_list_row`,
        );
        state.onlineNodes.delete(row.uid);
        state.certifiedRows.delete(`${row.uid}:${row.serverId}`);
        state.isUsing.set(row.uid, 0);
      } else {
        state.trace.push(
          `offline:${row.uid}:clear_is_using`,
          `offline:${row.uid}:delete_delete_list_row`,
        );
        state.isUsing.set(row.uid, 0);
      }
      state.deleteRows = state.deleteRows.filter(
        (candidate) => !(candidate.uid === row.uid && candidate.serverId === row.serverId),
      );
    }
    return batch.length;
  }

  const onlineProcessed = pollOnce();
  const onlineAfter = {
    isUsing: state.isUsing.get(42),
    certifiedPresent: state.certifiedRows.has('42:2'),
    deleteRowPresent: state.deleteRows.length > 0,
    trace: [...state.trace],
  };

  state.deleteRows.push({ uid: 77, serverId: 2 });
  state.onlineNodes.delete(77);
  state.isUsing.set(77, 1);
  state.certifiedRows.set('77:2', syntheticCertificationKeyHex);
  pollOnce();

  return {
    syntheticOnly: true,
    pollBatchLimit: 100,
    onlineProcessed,
    onlineAfter,
    offlineAfter: {
      isUsing: state.isUsing.get(77),
      certifiedPresent: state.certifiedRows.has('77:2'),
      trace: state.trace.slice(onlineAfter.trace.length),
    },
  };
}

const deleteListFixture = simulateDeleteListCases();
assertEqual('fixture_delete_list_poll_limit', deleteListFixture.pollBatchLimit, 100);
assertEqual('fixture_delete_list_online_processed', deleteListFixture.onlineProcessed, 1);
assertEqual('fixture_delete_list_online_is_using_cleared', deleteListFixture.onlineAfter.isUsing, 0);
assertEqual('fixture_delete_list_online_certified_deleted', deleteListFixture.onlineAfter.certifiedPresent, false);
assertEqual('fixture_delete_list_online_row_deleted', deleteListFixture.onlineAfter.deleteRowPresent, false);
assertEqual('fixture_delete_list_offline_is_using_cleared', deleteListFixture.offlineAfter.isUsing, 0);
assertEqual('fixture_delete_list_offline_certified_untouched', deleteListFixture.offlineAfter.certifiedPresent, true);
assertDeepEqual('fixture_delete_list_offline_trace', deleteListFixture.offlineAfter.trace, [
  'offline:77:clear_is_using',
  'offline:77:delete_delete_list_row',
]);

function simulateRefineIsUsing({ case: fixtureCase, lockOk, updateOk, unlockOk }) {
  const trace = [];
  let lockHeld = false;
  let returnCode = 0;
  trace.push('LOCK TABLES Account WRITE');
  if (!lockOk) {
    trace.push('lock-query-failed', 'return-error');
    returnCode = -1;
  } else {
    lockHeld = true;
    trace.push('UPDATE Account ... WHERE ServerID=%u AND IsUsing=1');
    if (!updateOk) {
      trace.push('update-query-failed', 'return-error-without-unlock');
      returnCode = -1;
    } else {
      trace.push('UNLOCK TABLES');
      if (!unlockOk) {
        trace.push('unlock-query-failed', 'return-error');
        returnCode = -1;
      } else {
        lockHeld = false;
        trace.push('return-success');
      }
    }
  }
  return {
    syntheticOnly: true,
    case: fixtureCase,
    trace,
    returnCode,
    lockHeldAfterReturn: lockHeld,
    unlockAttempted: trace.includes('UNLOCK TABLES'),
  };
}

const refineIsUsingFixtures = {
  success: simulateRefineIsUsing({
    case: 'refine-success',
    lockOk: true,
    updateOk: true,
    unlockOk: true,
  }),
  lockFailure: simulateRefineIsUsing({
    case: 'refine-lock-failure',
    lockOk: false,
    updateOk: true,
    unlockOk: true,
  }),
  updateFailureNoUnlock: simulateRefineIsUsing({
    case: 'refine-update-failure-skips-unlock',
    lockOk: true,
    updateOk: false,
    unlockOk: true,
  }),
  unlockFailure: simulateRefineIsUsing({
    case: 'refine-unlock-failure',
    lockOk: true,
    updateOk: true,
    unlockOk: false,
  }),
};

assertEqual('fixture_refine_success_code', refineIsUsingFixtures.success.returnCode, 0);
assertEqual('fixture_refine_success_unlock_attempted', refineIsUsingFixtures.success.unlockAttempted, true);
assertEqual('fixture_refine_success_no_lock_held', refineIsUsingFixtures.success.lockHeldAfterReturn, false);
assertEqual('fixture_refine_lock_failure_code', refineIsUsingFixtures.lockFailure.returnCode, -1);
assertEqual(
  'fixture_refine_update_failure_skips_unlock',
  refineIsUsingFixtures.updateFailureNoUnlock.unlockAttempted,
  false,
);
assertEqual(
  'fixture_refine_update_failure_lock_held',
  refineIsUsingFixtures.updateFailureNoUnlock.lockHeldAfterReturn,
  true,
);
assertEqual('fixture_refine_unlock_failure_code', refineIsUsingFixtures.unlockFailure.returnCode, -1);

const migrationFixture = {
  syntheticOnly: true,
  path: [
    'zoned:0x83a1:DoUpMoveServer',
    'zoned:0xa099:GDoUpMoveServer->gamed:0xa099:DoUpMoveServer',
    'gamed:0xa09a:DoMoveServer->zoned:0x806c6d0:GDoMoveServer',
    'zoned:0x01b3:DoMoveServer->client',
  ],
  zonedOutputOpcode: '0x01b3',
  zonedOutputDeclaredLength: 0x1e,
  immediateGnodeDeletion: false,
  durableLeasePresent: false,
  epochPresent: false,
  fencingTokenPresent: false,
  idempotencyKeyPresent: false,
  nextCleanupDependency: 'leave/disconnect cleanup',
  gamedResolvesDestination:
    'mode bit0=0 uses supplied target; bit0=1 derives destination by appending zone/server byte to server-name prefix',
  sourceBasis:
    '0xa099/0xa09a E85 bindings + gamed DoUpMoveServer/DoMoveServer + zoned GDoMoveServer/DoMoveServer control flow and opcode anchor',
};

assertDeepEqual(
  'fixture_migration_server_bindings',
  [
    e85BindingEvidence.find((entry) => entry.process === 'zoned' && entry.opcode === '0x83a1').handlers,
    e85BindingEvidence.find((entry) => entry.process === 'gamed' && entry.opcode === '0xa099').handlers,
    e85BindingEvidence.find((entry) => entry.process === 'zoned' && entry.opcode === '0xa09a').handlers,
  ],
  [['DoUpMoveServer'], ['DoUpMoveServer'], ['GDoMoveServer']],
);
assertEqual('fixture_migration_zoned_output_opcode', migrationFixture.zonedOutputOpcode, '0x01b3');
assertEqual('fixture_migration_no_immediate_gnode_delete', migrationFixture.immediateGnodeDeletion, false);
assertEqual('fixture_migration_no_durable_lease', migrationFixture.durableLeasePresent, false);
assertEqual('fixture_migration_no_epoch', migrationFixture.epochPresent, false);
assertEqual('fixture_migration_no_fencing', migrationFixture.fencingTokenPresent, false);
assertEqual('fixture_migration_no_idempotency', migrationFixture.idempotencyKeyPresent, false);

const syntheticFixturePolicy = {
  syntheticOnly: true,
  liveCapture: false,
  runtimeClaim: false,
  noOriginalRuntimeClaim: true,
  noRealCredentialValues: true,
  publicConstantDisclosed: '64-byte hardcoded zoned public bypass constant from binary at 0x081670a0',
  notice:
    'All fixture objects are pure deterministic models of static branches. They were not executed against original services, MySQL, network sockets, or the client UI.',
};

const syntheticFixtures = {
  policy: syntheticFixturePolicy,
  keyEncoding: {
    syntheticOnly: true,
    drawCount: 16,
    generatedKeyBytes: syntheticCertificationKey.length,
    generatedKeyHex: syntheticCertificationKeyHex,
    generatedHexBytes: Buffer.byteLength(syntheticCertificationKeyHex, 'ascii'),
    lowercaseHex: /^[0-9a-f]{128}$/u.test(syntheticCertificationKeyHex),
  },
  accountLogin: Object.fromEntries(
    Object.entries(accountLoginFixtures).map(([key, value]) => [
      key,
      {
        syntheticOnly: true,
        case: value.case,
        resultCode: value.resultCode,
        keyRegion: value.keyRegion,
        responseUid: value.responseUid,
        trace: value.trace,
        frameHex: value.frameHex,
        certWriteAttempted: value.certWriteAttempted,
        certWritePersisted: value.certWritePersisted,
        deleteListAttempted: value.deleteListAttempted,
        deleteListPersisted: value.deleteListPersisted,
        bannedCleared: value.bannedCleared,
      },
    ]),
  ),
  accountDisconnect: {
    match: accountDisconnectFixtures.timestampMatch,
    mismatch: accountDisconnectFixtures.timestampMismatch,
    packetOverride: accountDisconnectFixtures.packetUidOverride,
    staleSession: accountDisconnectFixtures.staleSessionCannotClearNewLogin,
  },
  client0033: Object.fromEntries(
    Object.entries(client0033Fixtures).map(([key, value]) => [
      key,
      {
        ...value,
        keyGlobalHex: value.keyGlobal.toString('hex'),
        keyGlobal: undefined,
      },
    ]),
  ),
  clientFrames: {
    login8022: {
      syntheticOnly: true,
      declaredLength: 0x78,
      copiedLength: 0x7c,
      usernameOffset: 0x08,
      passwordHashOffset: 0x20,
      ipv4RegionZeroInBuilder: true,
      frameHex: clientFrameFixtures.login8022.toString('hex'),
    },
    charList8065: {
      syntheticOnly: true,
      declaredLength: 0x50,
      copiedLength: 0x54,
      uidOffset: 0x08,
      unwrittenGap: '0x0c..0x0f',
      codePageOffset: 0x10,
      keyOffset: 0x14,
      frameHex: clientFrameFixtures.charList8065.toString('hex'),
      snoopedHex: snooped8065.toString('hex'),
    },
    enter8066: {
      syntheticOnly: true,
      declaredLength: 0x50,
      copiedLength: 0x54,
      uidOffset: 0x08,
      codePageOffset: 0x0c,
      paddingBeforeKey: '0x0e..0x13',
      keyOffset: 0x14,
      frameHex: clientFrameFixtures.enter8066.toString('hex'),
      snoopedHex: snooped8066.toString('hex'),
    },
    enter8001: {
      syntheticOnly: true,
      declaredLength: 0x10,
      copiedLength: 0x14,
      uidOffset: 0x08,
      codePageOffset: 0x0c,
      copyTail: '0x0e..0x13',
      frameHex: clientFrameFixtures.enter8001.toString('hex'),
      snoopedHex: snooped8001.toString('hex'),
    },
  },
  zonedHexCodec: hexCodecFixtures,
  charList3: charList3Fixtures,
  certifiedUid: certifiedUidFixture,
  zonedEntry: zonedEntryFixtures,
  zonedCleanup: {
    ordinaryLeaveHex: zonedCleanupFixtures.ordinaryLeaveZone7.toString('hex'),
    disconnectLeaveFlag1Hex: zonedCleanupFixtures.disconnectLeaveFlag1.toString('hex'),
    disconnectLeaveFlag0Hex: zonedCleanupFixtures.disconnectLeaveFlag0.toString('hex'),
    signals: cleanupSignalFixtures,
  },
  gamedEnterZone: gamedEnterZoneFixtures,
  gamedStartUse: gamedStartUseFixtures,
  timers: timerFixtures,
  deleteList: deleteListFixture,
  refineIsUsing: refineIsUsingFixtures,
  migration: migrationFixture,
};

const routes = {
  primary: ['RR-01-U05'],
  associated: ['RR-01-U07'],
  module: 'RR-01',
  issue: '#48',
};

const evidenceGrades = {
  A: 'Byte-exact local ELF32/PE32/symbol/string/instruction/SQL/DDL anchors and deterministic synthetic checks.',
  'A/B': 'Direct byte-level anchors plus static control-flow or branch interpretation that still lacks original runtime execution.',
  B: 'Static branch/control-flow interpretation with partial cross-validation.',
  C: 'Not dynamically executed; requires isolated MySQL, socket, client UI, or concurrency validation.',
  D: 'No end-to-end executed evidence; requires full multi-process/runtime acceptance.',
};

const findings = [
  {
    id: 'E101-F01',
    title: 'accountd 登录结果矩阵、状态域与成功动作顺序',
    evidenceGrade: 'A/B',
    claim:
      'DoUpLogin 的静态分支固定：read_account 失败回 9；密码不符回 10；IsUsing 且 ServerID=0 回 6；IsUsing 且 ServerID 非 0 先写 DeleteList 再回 12；status=5 且 ReleaseDate-now>=1 秒回 11；过期封禁走成功并 clear_user_banned；status 3/4/5/7/10/11/12 走成功，其余回 1。成功顺序为 set_is_using → session 四字段 → generate_certification_key → set_user_certification_key → DoValidateLogin → set_lastlogin → get/send_login_board；仅成功路径填充响应 UID。',
    evidence: [
      'accountd/DoUpLogin/call_order',
      'syntheticFixtures/accountLogin',
      'binaryAnchors/accountd/DoUpLogin',
    ],
    boundary: '静态控制流与合成夹具不替代真实 MySQL/公告/计费运行态；原状态枚举的业务文案未命名。',
  },
  {
    id: 'E101-F02',
    title: '64B 认证键、128 位小写十六进制与 E87 的 DoValidateLogin +0x08 纠正',
    evidenceGrade: 'A',
    claim:
      'generate_certification_key 以 16 次 lnumber 写入 64B 键；set_user_certification_key 将每字节编码为两位小写十六进制，形成 128B ASCII [0-9a-f] 并回写 Account。DoValidateLogin 构造 0x0033、声明长度 0x54、本地复制 0x58：成功时 64B key 直接覆盖 +0x08..+0x47，并写 UID +0x48、结果 +0x4c、7B 尾字段 +0x50；失败时 +0x08 仅保留零填充用户名。该结果确认并细化 E87 的正确偏移读法。',
    evidence: [
      'accountd/generate_certification_key/anchors',
      'accountd/set_user_certification_key/anchors',
      'accountd/DoValidateLogin/header_anchor',
      'syntheticFixtures/keyEncoding',
    ],
    boundary: '键随机性强度与熵源状态未动态评估；仅确认调用次数、写入宽度与编码字符域。',
  },
  {
    id: 'E101-F03',
    title: '账户写失败被忽略与 IsUsing 时间戳防陈旧断线匹配',
    evidenceGrade: 'A/B',
    claim:
      'set_user_certification_key 与 add_uid_delete_list 的查询失败不改变 DoUpLogin 的返回分支：前者仍回 0 且响应携带新键，后者仍回 12。DoUpDisconnect 以包 UID 优先、否则 session UID 作为目标，读取数据库 IsUsing_TS；仅当 session UID/time 非零且 session time 与 DB timestamp 相等时调用 clear_is_using，避免旧 session 清除新登录；随后清空 session tail，但不清 serverid。',
    evidence: [
      'accountd/set_user_certification_key/SQL',
      'accountd/add_uid_delete_list/SQL',
      'accountd/DoUpDisconnect/anchors',
      'syntheticFixtures/accountLogin/certWriteFailureStillSuccess',
      'syntheticFixtures/accountDisconnect',
    ],
    boundary: '错误忽略来自静态分支；真实 MySQL 故障、重连竞态与 affected-rows 行为未执行，列入 E101-R02。',
  },
  {
    id: 'E101-F04',
    title: '客户端 0x0033 处理：UID/key 全局、资源映射、计时器与重试状态',
    evidenceGrade: 'A/B',
    claim:
      '客户端在进入 0x0033 处理时先清 UID 全局。result=0 时复制返回 64B key 到全局、写入 UID、启动 id=0x0a/30000ms 计时器并把 frame+0x50 交给后续 UI；result=12 使用标题资源 0x0a、正文 0x38 并投递消息 0x111/wParam=0x3eb；1/5/9/10 映射正文 0x0c，6 映射 0x27，11 映射 0x32，其余错误映射 0x28。错误路径启动 id=0x0b/2000ms 重试计时器并置重试标志，且不改写既有 key 全局。',
    evidence: [
      'client/dispatch_0033_to_handler',
      'client/reply0033_uid_result_and_key_source',
      'client/reply0033_result_0x0c_branch',
      'client/reply0033_result_zero_branch',
      'client/reply0033_key_copy_global',
      'syntheticFixtures/client0033',
    ],
    boundary: '窗口、模态框、资源显示和重试交互只做静态/合成建模，完整 UI 状态机仍未动态复验，列入 E101-R04。',
  },
  {
    id: 'E101-F05',
    title: '客户端 0x8022/0x8065/0x8066/0x8001 帧布局与 E86 snoop 覆写位置',
    evidenceGrade: 'A',
    claim:
      '客户端构造器固定：0x8022 声明 0x78、复制 0x7c，用户名 +0x08、密码哈希 +0x20，时间码置零且 builder 尾部 IPv4 区为零；0x8065 声明 0x50、复制 0x54，UID +0x08、空档 +0x0c..+0x0f、代码页 +0x10、key +0x14；0x8066 声明 0x50、复制 0x54，UID +0x08、代码页 +0x0c、padding +0x0e..+0x13、key +0x14，并显式写时间码；0x8001 声明 0x10、复制 0x14，UID +0x08、代码页 +0x0c。按 E86 snoop，0x8065 将 IPv4 写到 payload+4/wire+0x0c，0x8066 与 0x8001 写到 payload+8/wire+0x10。',
    evidence: [
      'client/frame_8022_anchors',
      'client/frame_8065_anchors',
      'client/frame_8066_anchors',
      'client/frame_8001_anchors',
      'e85Bindings/zoned/0x8001',
      'e85Bindings/zoned/0x8065',
      'e85Bindings/zoned/0x8066',
      'e86CrossChecks/snoop',
      'syntheticFixtures/clientFrames',
    ],
    boundary: '帧布局与 E86 wire=length+4 一致；线上拆包/重排与实际客户端发包仍列入 E101-R03。',
  },
  {
    id: 'E101-F06',
    title: 'zoned 0x8065/0x8024 票据验证缺陷与十六进制解码边界',
    evidenceGrade: 'A/B',
    claim:
      'zoned hex 解码只对 0x61 以下字符走 c-0x30、其余走 c+0xa9：小写十六进制正确，但大写 A 与标点会错误映射（夹具 A→0x71、@→0x10）。DoUpGetCharList3 在硬编码公开 key 分支跳过 Account key 查询却仍从局部未初始化 128B 写入 CertifiedUID；get_user_certification_key 失败发出 DoErrCharList 后仍继续比较，未初始化内容若巧合匹配可双响应并接受；CertifiedUID 仅在首次 insert 失败时再调用 replace，且忽略 replace 结果。0x8024 直接调用 process_UpGetCharList，绕过票据检查并调用 gsend_up_startuse。',
    evidence: [
      'zoned/DoUpGetCharList3/anchors',
      'zoned/public_key_anchor',
      'zoned/process_UpGetCharList/startuse_call',
      'zoned/insert_certified_uid/call_count',
      'syntheticFixtures/hexCodec',
      'syntheticFixtures/charList3',
    ],
    boundary: '缺陷路径是静态分支及合成复现；未在真实 zoned/MySQL 上触发，未确定未初始化栈内容分布，列入 E101-R02。',
  },
  {
    id: 'E101-F07',
    title: 'CertifiedUID 是有效期内的 bearer 凭证而非一次性票据',
    evidenceGrade: 'A/B',
    claim:
      'CertifiedUID DDL 为 MyISAM、char(128) binary、主键 (UID,ServerID)。0x8065 校验 Account key 后插入或替换该行；0x8066 在 0x8024 被绕过时成为后续复用票据的检查点，同一 CertifiedUID 行在删除前可重复接受。登录生成新 Account key 不会同步 CertifiedUID，因此旧票据继续通过、新 key 反而被拒；gamed 有 5 个直接 delete_certified_uid 调用点，zoned 为 0 但定义并导出该函数。',
    evidence: [
      'ddlEvidence/CertifiedUID',
      'zoned/find_certified_uid',
      'zoned/insert_certified_uid',
      'gamed/delete_certified_uid/call_count_5',
      'zoned/delete_certified_uid/call_count_0',
      'syntheticFixtures/certifiedUid',
    ],
    boundary: 'zoned 删除函数的间接可达性未穷尽，须列为 E101-R01；不得把 CertifiedUID 写成一次性票据。',
  },
  {
    id: 'E101-F08',
    title: 'zoned 入世会话矩阵、预认证踢线与已有角色重连副作用',
    evidenceGrade: 'A/B',
    claim:
      'process_UpEnterZone：重复 session key 回 6 并保留旧 session；新 session 分配 0x3f24，若存在同 CharID 旧 session 则在票据认证前发送 reason=1 强制断线并以 sendLeave=1 断开旧会话；认证失败（含 0x8001 空 key）回 13；read_player 返回 0 回 9；make_spawn 失败回 7；新角色成功回 0 并发送 gsend_up_enter_zone(0xa003) 与客户端 0x0004。已有 player+spawn 重连成功时跳过上行入世、清 spawn+0xc6/+199 并发送 send_change_target；认证失败时调用 delete_player(existing-player)，可能破坏既有在线实体。',
    evidence: [
      'zoned/process_UpEnterZone/call_order',
      'zoned/same_charid_precheck_anchors',
      'e85Bindings/zoned/0x8066',
      'syntheticFixtures/zonedEntry',
    ],
    boundary: '认证失败删除既有实体的影响与预认证踢线策略须动态确认，列入 E101-R05/R06；本轮不得宣称原版行为安全。',
  },
  {
    id: 'E101-F09',
    title: 'zoned 下线与清理信号：sendLeave、disconnect 标志、db_log 差异',
    evidenceGrade: 'A',
    claim:
      'disconnect_existing_session 仅在 sendLeave=1 时发送 gsend_up_leave_zone；GDoForcedDisconnect 以 reason=1 通知并使用 sendLeave=0。real_disconnect 首步发送 gsend_up_leave_zone_disconnect，随后 ready_save_player(second=1)、request_save_player_basic、save_player、可见实体清理与 db_log(type=3)；disconnect_existing_session 的 db_log 为 type=4。断线 leave 帧 payload 将 zone byte 置 0、第二字节按 flag=1/0 写 01/00；普通 leave payload 写 zoneId 且第二字节为 0。',
    evidence: [
      'zoned/disconnect_existing_session/anchors',
      'zoned/real_disconnect/anchors',
      'zoned/gsend_up_leave_zone/anchors',
      'zoned/gsend_up_leave_zone_disconnect/anchors',
      'zoned/GDoForcedDisconnect/call_order',
      'syntheticFixtures/zonedCleanup',
    ],
    boundary: '保存结果未在清理链门控；实际断开/超时/并发去重与数据库影响尚未运行，列入 E101-R03/R05。',
  },
  {
    id: 'E101-F10',
    title: 'gamed UID/角色锁、占位节点计费拒因与 StartUse 接管',
    evidenceGrade: 'A/B',
    claim:
      'gamed 维护 UID→node 映射：EnterZone 遇同 UID 不同 CharID 时发送 forced_disconnect2(reason=1) 并拒绝，保留旧 CharID；charId=0 占位节点先读 user status，DB 读取失败回 reason=0 且不设 expiry，封禁/计费拒因映射为 2/3/4/5/8/9，所有正拒因令 isLeft=true、expiry=pulse-1，成功则 move_uid_to_zone、写 CharID 并清 isLeft/expiry。DoUpStartUse 无节点时创建 charId=0 占位；已有非零 CharID 时强制断线、迁移 UID、累加 TimeUsed 后清空 CharID。',
    evidence: [
      'gamed/DoUpEnterZone/call_order',
      'gamed/DoUpStartUse/call_order',
      'gamed/add_char_in_zone',
      'gamed/move_uid_to_zone',
      'syntheticFixtures/gamedEnterZone',
      'syntheticFixtures/gamedStartUse',
    ],
    boundary: 'billing enum 的字段名与外部计费同步未在本轮命名；拒因优先序按静态分支固定，实际计费刷新仍属 E101-R06。',
  },
  {
    id: 'E101-F11',
    title: 'gamed 延迟离开、严格过期与 heartbeat 采样周期',
    evidenceGrade: 'A/B',
    claim:
      'DoUpEndUse/DoUpLeaveZone 在离开标志下写 isLeft=1 与 expiry=pulse+300；del_expired_char 只处理 isLeft，并在 expiry < pulse 时删除，等于 expiry 的脉冲仍保留。tick_update 每 60 pulse 调用，delete list 每 300 pulse 轮询；若 pulse=100ms，则 left=1000、expiry=1300 的首个 60 倍数 heartbeat 为 1320 而非 1360；任意离开相位得到 301..360 pulse（30.1..36.0s）的观察延迟上界。',
    evidence: [
      'gamed/DoUpLeaveZone/expiry_anchor',
      'gamed/DoUpEndUse/expiry_anchor',
      'gamed/del_expired_char/anchors',
      'gamed/heartbeat/call_order',
      'gamed/tick_update',
      'syntheticFixtures/timers',
    ],
    boundary: '30.1..36.0s 是静态 pulse 模型，不是墙钟实测；tick 漂移、卡顿和调度抖动列入 E101-R05。',
  },
  {
    id: 'E101-F12',
    title: 'DeleteList 批处理上限及在线/离线 CertifiedUID 清理不对称',
    evidenceGrade: 'A',
    claim:
      'check_delete_list 的 SQL 限制为 100。在线 UID 经 process_forced_disconnect 断线并调用 del_char_in_zone，后者清除 IsUsing 与 CertifiedUID，再删除 DeleteList 行；离线 UID 分支只调用 clear_is_using 并删除 DeleteList 行，不调用 delete_certified_uid，因而遗留 (UID,ServerID) 的旧 CertifiedUID 行。',
    evidence: [
      'gamed/check_delete_list/limit_100_anchor',
      'gamed/process_forced_disconnect/call_order',
      'gamed/del_char_in_zone/call_order',
      'gamed/delete_list_SQL',
      'syntheticFixtures/deleteList',
    ],
    boundary: '此 asymmetry 是静态调用图；离线残留票是否还能在合法入世路径被利用取决于 0x8024/0x8066 与部署边界，列入 E101-R01/R06。',
  },
  {
    id: 'E101-F13',
    title: 'gamed refine_is_using 锁表、更新与失败未解锁缺陷',
    evidenceGrade: 'A',
    claim:
      'refine_is_using 依次执行 LOCK TABLES Account WRITE、按 ServerID 与 IsUsing=1 重置 IsUsing/TimeUsed/IsUsing_TS/ServerID/CertificationClubID 的 UPDATE、UNLOCK TABLES。LOCK 失败回 -1 且无解锁请求；UPDATE 失败回 -1 且不执行 UNLOCK TABLES，连接仍持锁；UNLOCK 失败同样回 -1。',
    evidence: [
      'gamed/refine_is_using/string_anchors',
      'gamed/refine_is_using/function_anchor',
      'syntheticFixtures/refineIsUsing',
    ],
    boundary: '锁泄漏是静态控制流结论；MySQL 连接保活/断开后的真实锁释放与并发表现须隔离实测，列入 E101-R02。',
  },
  {
    id: 'E101-F14',
    title: '跨区换服链、0x01b3 客户端帧与持久协调缺口',
    evidenceGrade: 'A/B',
    claim:
      '换服链为 zoned 0x83a1 DoUpMoveServer → zoned GDoUpMoveServer → gamed 0xa099 DoUpMoveServer → gamed DoMoveServer → zoned 0xa09a GDoMoveServer；zoned DoMoveServer 向客户端构造 0x01b3、声明长度 0x1e。mode bit0=0 使用请求给定目标，bit0=1 将 zone/server 字节追加到服务器名前缀派生目的地。静态链路没有立即 gnode 删除、durable lease、epoch、fencing token 或 idempotency key，后续清理依赖 leave/disconnect。',
    evidence: [
      'e85Bindings/zoned/0x83a1',
      'e85Bindings/gamed/0xa099',
      'e85Bindings/zoned/0xa09a',
      'gamed/DoUpMoveServer/call_order',
      'zoned/GDoMoveServer',
      'zoned/DoMoveServer/opcode_0x01b3_anchor',
      'syntheticFixtures/migration',
    ],
    boundary: '静态换服链不等同于原子迁移；必须补 durable lease/epoch/fencing/idempotency 与异常恢复，列入 E101-R05/R06/R07。',
  },
];

const residuals = [
  {
    id: 'E101-R01',
    grade: 'C',
    title: 'zoned delete_certified_uid 的可达性与票据撤销边界',
    detail:
      'zoned 定义了 delete_certified_uid（0x0804f9dc，436B），但直接文本调用点为 0；gamed 有 5 个直接调用点。间接调用、函数指针或外部镜像路径未穷尽，且离线 DeleteList 不清 CertifiedUID。',
    impact: '无法断定 zoned 能否自行撤销 bearer 票据，也无法量化学会旧票据残留的实际可利用窗口。',
    nextValidation: '穷尽 zoned 间接调用/虚表与完整部署脚本；在隔离 MySQL/zoned 上验证入世、离线和迁移后旧票据行为。',
  },
  {
    id: 'E101-R02',
    grade: 'C',
    title: '真实 MySQL/MyISAM 并发、锁与故障注入',
    detail:
      '未连接 MySQL。set_user_certification_key/add_uid_delete_list 忽略写失败、refine_is_using 更新失败不解锁、CertifiedUID 为 MyISAM 主键表与未初始化写值均只由静态/合成夹具确认。',
    impact: '真实断连、死锁、锁等待、重复主键、查询失败与并发登录/下线交错的最终状态仍不可宣称已闭合。',
    nextValidation: '在隔离库对上述失败点做连接断开、延迟、重复键、并发更新与恢复测试，并校验锁释放和 affected rows。',
  },
  {
    id: 'E101-R03',
    grade: 'C',
    title: '真实 mux/网络重排、断线超时与多客户端踢线',
    detail:
      '未捕获网络或启动 mux。0x8022/0x8065/0x8066/0x8001 的次序、重传、burst 窗口、粘包拆包，以及同角色/同 UID 多连接同时入世、强制断线和超时竞争尚未动态验证。',
    impact: '静态帧布局与 E86 snoop 不能证明在线乱序、重连风暴或双客户端竞争下的唯一胜者语义。',
    nextValidation: '使用隔离 mux 与两到三个客户端端子重放重复/乱序/断线/重连/跨区消息并记录时间线。',
  },
  {
    id: 'E101-R04',
    grade: 'C',
    title: '0x0033 后完整客户端 UI 状态机与资源行为',
    detail:
      '资源 ID、定时器 ID/周期、全局 UID/key 与 0x111/0x3eb 消息来自静态字节锚点和合成模型；按钮、模态框、焦点、本地化文本、重试点击与失败后路由未动态观察。',
    impact: '只能闭环响应解析与分支合同，不能宣称客户端登录/重试体验逐屏 1:1。',
    nextValidation: '在可控账号服务返回 result 0/1/5/6/9/10/11/12 时录制或自动化客户端 UI，核对资源、计时器和重试交互。',
  },
  {
    id: 'E101-R05',
    grade: 'D',
    title: '真实多终端登录、重连、迁移与墙钟时序',
    detail:
      '未启动 accountd/gamed/zoned/mux 或客户端，未执行真实登录、重连、跨区迁移、延迟离开与 30.1..36.0s 观察窗口；所有分支均为静态或合成。',
    impact: '不得宣称端到端账号会话、票券生命周期、迁移一致性或真实计时已验收。',
    nextValidation: '在隔离环境执行多终端黄金路径：登录→选角→入世→重复入世→断线→重连→换服→清理，并同步抓包、SQL 与时间戳。',
  },
  {
    id: 'E101-R06',
    grade: 'D',
    title: '生产 gamed/zoned 信任边界与异常恢复',
    detail:
      '静态代码包含硬编码公开认证 key、0x8024 绕过验证、未初始化 CertifiedUID 写入、已有玩家认证失败时 delete_player、离线 DeleteList 不清票据，以及无 durable lease/fencing 的迁移链；部署隔离与恢复策略未验证。',
    impact: '不能把观察到的源码分支当作安全目标行为，也不能证明崩溃或异常认证下的数据完整性与唯一所有权。',
    nextValidation: '在生产拓扑镜像中做威胁建模、鉴权边界/网络隔离测试、异常入世与崩溃恢复演练，再决定哪些历史缺陷需明确拒绝复刻。',
  },
  {
    id: 'E101-R07',
    grade: 'D',
    title: 'Web 运行时接入与会话系统验收',
    detail: '本轮仅生成逆向合同和合成夹具，未修改 Web 运行时、数据库 schema、协议层或测试基线，也没有消费 E101 规格。',
    impact: '不能宣称 Web 已实现认证键/角色锁/重连/清理或达到游戏 1:1。',
    nextValidation: '建立由 E101-R01..R06 决定的 Web 会话合同与失败策略，接入协议/存储并运行单客户端与多客户端集成验收。',
  },
];

const targetAcceptance = [
  {
    id: 'E101-TA01',
    routeIds: ['RR-01-U05'],
    grade: 'A/B',
    acceptedCondition:
      '账号登录在隔离测试中复现回码 1/6/9/10/11/12 与成功 0 的切换边界、成功动作顺序、64B→128 小写 hex 键、0x0033/+0x08/+0x48/+0x4c/+0x50 布局及封禁解除行为。',
    observedSource:
      'DoUpLogin、generate_certification_key、set_user_certification_key、DoValidateLogin 与 0x0033 客户端处理锚点。',
    targetRequirement:
      'Web/新建后端必须把登录结果码、票据生成和响应字段建模为显式状态机；数据库写入失败采用可审计的 fail-closed 策略，不照搬忽略错误。',
    blockingResidualIds: ['E101-R02', 'E101-R05', 'E101-R07'],
  },
  {
    id: 'E101-TA02',
    routeIds: ['RR-01-U05'],
    grade: 'A',
    acceptedCondition:
      '0x8022/0x8065/0x8066/0x8001 的声明长度、复制长度、字段偏移、snoop IPv4 写入位置与 64B/128B key 边界在 wire 测试中逐字节匹配 E101/E86。',
    observedSource: '客户端 0x8022/0x8065/0x8066/0x8001 构造锚点及 E86 E85 绑定。',
    targetRequirement:
      '协议编解码器集中定义长度与偏移，不将 IPv4 snoop 覆写落到 CodePage/key 字段，并为截断/超长帧提供明确拒绝策略。',
    blockingResidualIds: ['E101-R03', 'E101-R07'],
  },
  {
    id: 'E101-TA03',
    routeIds: ['RR-01-U05'],
    grade: 'A/B',
    acceptedCondition:
      '0x8065 仅在认证通过后签发 CertifiedUID；0x8066 对有效票据可复用，撤销/换 key/离线 DeleteList 后按目标策略失效；0x8024 不成为绕过入口。',
    observedSource: 'CertifiedUID DDL、DoUpGetCharList3、find/insert/delete_certified_uid、DoUpEnterZone2、process_UpGetCharList。',
    targetRequirement:
      '实现显式 ticket lifecycle（issuer、subject、server、issued-at、revoked-at/epoch），并使用安全随机、恒定格式与严格 hex 解析；不得复制未初始化写值、公开常量绕过或 replace 结果忽略。',
    blockingResidualIds: ['E101-R01', 'E101-R02', 'E101-R06'],
  },
  {
    id: 'E101-TA04',
    routeIds: ['RR-01-U05', 'RR-01-U07'],
    grade: 'A/B',
    acceptedCondition:
      'zoned 入口测试覆盖重复 session key 6、非法票据 13、读取失败 9、spawn 失败 7、成功 0、已有 player/spawn 重连与同 UID/同角色踢线顺序。',
    observedSource: 'process_UpEnterZone、disconnect_existing_session、real_disconnect、GDoForcedDisconnect 与 zonedEntry 合成矩阵。',
    targetRequirement:
      '会话/角色归属需原子唯一；新票据认证失败不得删除既有有效玩家，预认证踢线应改为认证后接管或显式策略，且重连结果可观测。',
    blockingResidualIds: ['E101-R03', 'E101-R05', 'E101-R06'],
  },
  {
    id: 'E101-TA05',
    routeIds: ['RR-01-U07'],
    grade: 'A/B',
    acceptedCondition:
      'gamed 单 UID 单 CharID 锁、同 UID 不同角色拒绝、占位节点拒因 0/2/3/4/5/8/9、StartUse 接管与清理后唯一所有权通过多终端测试。',
    observedSource: 'DoUpEnterZone、DoUpStartUse、read_user_status 拒因分支、move_uid_to_zone 与 gamedEnterZone/gamedStartUse 矩阵。',
    targetRequirement:
      '角色锁与票据所有权统一到可序列化存储或协调层；拒因保留结构化 reason code，不能依赖进程内瞬时状态。',
    blockingResidualIds: ['E101-R02', 'E101-R03', 'E101-R05'],
  },
  {
    id: 'E101-TA06',
    routeIds: ['RR-01-U07'],
    grade: 'A/B',
    acceptedCondition:
      '延迟离开在 expiry 等于当前 pulse 时保留、下一脉冲删除；60 pulse tick、300 pulse DeleteList 轮询、100 批限、在线清理与 refine_is_using 失败解锁行为都有自动化测试。',
    observedSource: 'DoUpLeaveZone/DoUpEndUse、del_expired_char、tick_update、check_delete_list、del_char_in_zone、refine_is_using。',
    targetRequirement:
      '目标实现以单调游戏时基或明确墙钟转换执行到期；所有清理路径统一撤销 IsUsing 与票据；所有异常路径必须释放数据库锁并回滚/记录。',
    blockingResidualIds: ['E101-R02', 'E101-R05', 'E101-R07'],
  },
  {
    id: 'E101-TA07',
    routeIds: ['RR-01-U07'],
    grade: 'A/B',
    acceptedCondition:
      '换服链保留/替代目标语义与 0x01b3/0x1e 握手可被测试；源角色在新区域提交前保持可恢复所有权，失败可重试且不双发。',
    observedSource: '0x83a1/0xa099/0xa09a 绑定、DoUpMoveServer、GDoMoveServer/DoMoveServer 与 0x01b3 指令锚点。',
    targetRequirement:
      '目标架构必须新增 durable lease、epoch/fencing、idempotency key、显式源/目标 commit 与超时恢复；不得把原版纯内存切换当作迁移安全实现。',
    blockingResidualIds: ['E101-R05', 'E101-R06', 'E101-R07'],
  },
  {
    id: 'E101-TA08',
    routeIds: ['RR-01-U05', 'RR-01-U07'],
    grade: 'C/D',
    acceptedCondition:
      '对公开 key、0x8024 绕过、未初始化 CertifiedUID、失败后锁未释放、离线 DeleteList 残留票、已有玩家误删与无 fencing 迁移分别建立负向回归测试与明确拒绝/修复决策。',
    observedSource: 'E101 静态缺陷清单及 E101-R01..R07。',
    targetRequirement:
      '安全与一致性默认采用显式拒绝和可审计恢复；只有经过单独验收后才可兼容历史行为，不能以“原版如此”跳过故障与越权验证。',
    blockingResidualIds: ['E101-R01', 'E101-R02', 'E101-R03', 'E101-R04', 'E101-R05', 'E101-R06', 'E101-R07'],
  },
];

const implementationRequirements = [
  {
    id: 'E101-IR01',
    routeIds: ['RR-01-U05'],
    requirement:
      '将 Account 登录结果建模为独立状态矩阵：0 成功、1 默认拒绝、6 同/未知服占用、9 读取失败、10 密码失败、11 封禁未到期、12 他服占用；不得合并错误码或遗漏过期封禁清标记。',
    sourceBasis: 'E101-F01；accountd DoUpLogin/DoValidateLogin 静态控制流。',
    doNotCopy: ['数据库失败仍返回成功/占用码', '以零 UID 结果伪装成功'],
  },
  {
    id: 'E101-IR02',
    routeIds: ['RR-01-U05'],
    requirement:
      '认证键生成固定 64B 安全随机材料，规范化输出 128 个小写十六进制字符；解析端严格拒绝大写、非十六进制和错误长度，并使用完整键比较。',
    sourceBasis: 'E101-F02/F06；generate/set_user_certification_key 与 zoned hex-like decoder。',
    doNotCopy: ['大写或标点被算术映射为有效半字节', 'ignore replace failure', '未初始化 128B 持久化'],
  },
  {
    id: 'E101-IR03',
    routeIds: ['RR-01-U05'],
    requirement:
      'CertifiedUID/cookie 按 bearer ticket 建模：绑定 UID、ServerID、签发时间/随机键与撤销状态；登录换键、离线清理、踢线与超时必须触发明确撤销或过期。',
    sourceBasis: 'E101-F07/F12；CertifiedUID MyISAM DDL 与 gamed 清理链。',
    doNotCopy: ['把票据视为一次性', '依赖硬编码公开常量绕过', '离线 DeleteList 遗留有效票'],
  },
  {
    id: 'E101-IR04',
    routeIds: ['RR-01-U05'],
    requirement:
      '客户端协议层按 E101/E86 精确实现长度与字段：wire=length+4，0x0033 成功读取 +0x08 key/+0x48 UID/+0x4c result/+0x50 tail7，错误绝不保留旧 UID。',
    sourceBasis: 'E101-F02/F04/F05；0x0033 客户端 handler 与四类出站帧锚点。',
    doNotCopy: ['失败时重用上一 UID', '错误响应覆盖旧 key 全局', 'IPv4 snoop 覆盖代码页或 key'],
  },
  {
    id: 'E101-IR05',
    routeIds: ['RR-01-U07'],
    requirement:
      '会话与角色所有权通过唯一约束/事务/租约仲裁：同 CharID、同 UID 多连接必须可证明只保留一个活跃所有者，失败认证不删除已有实体。',
    sourceBasis: 'E101-F08/F10；zoned process_UpEnterZone 与 gamed UID node 锁。',
    doNotCopy: ['预认证踢线后拒绝新票', '认证失败 delete_player(existing)', '仅依赖进程内链表无并发仲裁'],
  },
  {
    id: 'E101-IR06',
    routeIds: ['RR-01-U07'],
    requirement:
      '清理路径统一维护 IsUsing、CertifiedUID、session/player node 与 DeleteList 行；任意离世、踢线、过期、删除或换服失败后应可从持久审计/队列恢复。',
    sourceBasis: 'E101-F07/F09/F12；gamed del_char_in_zone/del_expired_char/check_delete_list 与 zoned disconnect。',
    doNotCopy: ['在线与离线清理不对称且无补偿', '仅靠 gsend 信号推定清理完成'],
  },
  {
    id: 'E101-IR07',
    routeIds: ['RR-01-U07'],
    requirement:
      '到期语义使用明确的脉冲/时间单位与严格边界：expiry < now 才删除，tick 60、延迟 300、DeleteList 300/100 均需参数化并记录实际墙钟。',
    sourceBasis: 'E101-F11/F12；gamed timers 与 SQL limit 100 锚点。',
    doNotCopy: ['把 100ms pulse 静态假设写成实测 RTO', '边界相等时提前删除'],
  },
  {
    id: 'E101-IR08',
    routeIds: ['RR-01-U07'],
    requirement:
      '所有 SQL 使用参数绑定与显式事务/锁释放策略；refine_is_using 无论 LOCK、UPDATE、异常或 UNLOCK 结果如何都要保证连接不被遗留锁占用，并返回结构化结果。',
    sourceBasis: 'E101-F03/F13；Account/DeleteList/CertifiedUID SQL 与 refine_is_using 控制流。',
    doNotCopy: ['UPDATE 失败跳过 UNLOCK', '忽略 CertificationKey/DeleteList 写失败', '无审计地吞掉数据库错误'],
  },
  {
    id: 'E101-IR09',
    routeIds: ['RR-01-U07'],
    requirement:
      '跨区迁移采用显式两阶段协议：源区冻结或租约、目标区幂等接收并提交 epoch/fencing、源区清理可重试；mode bit0 的目标解析必须在协议层单测覆盖。',
    sourceBasis: 'E101-F14；0x83a1→0xa099→0xa09a→0x01b3 链路与 mode bit 分支。',
    doNotCopy: ['纯内存切换无 recovery journal', '无 fencing 的并发双活', '依赖后续 leave 才完成清理'],
  },
  {
    id: 'E101-IR10',
    routeIds: ['RR-01-U05', 'RR-01-U07'],
    requirement:
      '建立分层自动化：字节/帧单测、失败注入、隔离 MySQL 锁测试、真实 mux 多客户端测试、客户端 UI 资源/计时器测试和迁移恢复正常路径；全部日志脱敏并保留 correlation ID。',
    sourceBasis: 'E101-R01..R07 与上述实现要求。',
    doNotCopy: ['以合成夹具代替在线验收', '以公开常量或静态分支代替安全证明'],
  },
];

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  syntheticFixtures: true,
  originalServicesLaunched: false,
  mysqlConnected: false,
  networkCaptured: false,
  faultInjected: false,
  productRuntimeModified: false,
  sharedIndexesModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    '只读解析本地 canonical ELF32/PE32、E85/E86 输出与 CharDev.sql，并写入 E101 专属输出；Issue #48 仅作跟踪引用，未执行 GitHub、数据库、网络或产品运行时操作。',
};

const scriptBytes = fs.readFileSync(scriptPath);
const scriptText = scriptBytes.toString('utf8');
const scriptManifest = {
  path: scriptRelativePath,
  bytes: scriptBytes.length,
  lines: lineCount(scriptText),
  sha256: sha256(scriptBytes),
};

const evidenceSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: schemaDocumentId,
  title: 'Gayax E101 account ticket and online session contract evidence',
  description:
    'Deterministic static and synthetic evidence for GitHub Issue #48 / E101 covering RR-01-U05 and associated RR-01-U07.',
  'x-contractInvariants': {
    identity:
      'evidenceId == "E101" && issue == "#48" && routes.primary == ["RR-01-U05"] && routes.associated == ["RR-01-U07"]',
    summary:
      'summary.total == assertions.length && summary.passed + summary.failed == summary.total && summary.failed == 0',
    findings: 'findings.length == 14 and ids are E101-F01 through E101-F14',
    residuals: 'residuals.length == 7 and ids are E101-R01 through E101-R07',
    targetAcceptance:
      'targetAcceptance.length == 8 and ids are E101-TA01 through E101-TA08',
    implementationRequirements:
      'implementationRequirements.length == 10 and ids are E101-IR01 through E101-IR10',
    readonly:
      'staticOnly == true, runtimeClaim == false, liveCapture == false, syntheticFixtures == true, sharedIndexesModified == false',
    readback:
      'schema.json and evidence.json must match generated bytes exactly and output directory may contain no extra entries',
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
    'evidenceGrades',
    'scriptManifest',
    'schemaDigest',
    'inputArtifacts',
    'binaryEvidence',
    'e85BindingEvidence',
    'e86CrossChecks',
    'controlFlowEvidence',
    'callSiteEvidence',
    'syntheticFixtures',
    'findings',
    'residuals',
    'targetAcceptance',
    'implementationRequirements',
    'readonlyBoundary',
    'assertions',
    'summary',
  ],
  properties: {
    schema: { const: schemaId },
    schemaVersion: { const: 1 },
    evidenceId: { const: 'E101' },
    issue: { const: '#48' },
    round: { type: 'object' },
    routes: {
      type: 'object',
      additionalProperties: false,
      required: ['primary', 'associated', 'module', 'issue'],
      properties: {
        primary: { const: ['RR-01-U05'] },
        associated: { const: ['RR-01-U07'] },
        module: { const: 'RR-01' },
        issue: { const: '#48' },
      },
    },
    status: { const: 'B-partial' },
    scope: { type: 'object' },
    evidenceGrades: { type: 'object' },
    scriptManifest: { $ref: '#/$defs/manifest' },
    schemaDigest: { type: 'string', pattern: '^[0-9a-f]{64}$' },
    inputArtifacts: {
      type: 'array',
      minItems: 8,
      maxItems: 8,
      items: { $ref: '#/$defs/inputArtifact' },
    },
    binaryEvidence: { type: 'object' },
    e85BindingEvidence: {
      type: 'array',
      minItems: 15,
      maxItems: 15,
      items: { $ref: '#/$defs/e85Binding' },
    },
    e86CrossChecks: { type: 'object' },
    controlFlowEvidence: {
      type: 'array',
      minItems: 20,
      maxItems: 20,
      items: { $ref: '#/$defs/controlFlow' },
    },
    callSiteEvidence: { type: 'object' },
    syntheticFixtures: { type: 'object' },
    findings: {
      type: 'array',
      minItems: 14,
      maxItems: 14,
      items: { $ref: '#/$defs/finding' },
    },
    residuals: {
      type: 'array',
      minItems: 7,
      maxItems: 7,
      items: { $ref: '#/$defs/residual' },
    },
    targetAcceptance: {
      type: 'array',
      minItems: 8,
      maxItems: 8,
      items: { $ref: '#/$defs/targetAcceptance' },
    },
    implementationRequirements: {
      type: 'array',
      minItems: 10,
      maxItems: 10,
      items: { $ref: '#/$defs/implementationRequirement' },
    },
    readonlyBoundary: { $ref: '#/$defs/readonlyBoundary' },
    assertions: {
      type: 'array',
      minItems: 1,
      items: { $ref: '#/$defs/assertion' },
    },
    summary: { $ref: '#/$defs/summary' },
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
    inputArtifact: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'kind', 'role', 'path', 'bytes', 'sha256'],
      properties: {
        id: { type: 'string', minLength: 1 },
        kind: { enum: ['server-binary', 'client-binary', 'reference-input'] },
        role: { type: 'string', minLength: 1 },
        path: { type: 'string', minLength: 1 },
        bytes: { type: 'integer', minimum: 1 },
        sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
      },
    },
    e85Binding: {
      type: 'object',
      additionalProperties: false,
      required: [
        'process',
        'opcode',
        'handlers',
        'chainKind',
        'handlerAddress',
        'handlerSha256',
      ],
      properties: {
        process: { enum: ['accountd', 'gamed', 'zoned'] },
        opcode: { type: 'string', pattern: '^0x[0-9a-f]{4}$' },
        handlers: {
          type: 'array',
          minItems: 1,
          items: { type: 'string', minLength: 1 },
        },
        chainKind: { type: 'string', minLength: 1 },
        handlerAddress: { type: 'string', pattern: '^0x[0-9a-f]{8}$' },
        handlerSha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
      },
    },
    controlFlow: {
      type: 'object',
      additionalProperties: false,
      required: ['process', 'function', 'calls', 'expectedSubsequence'],
      properties: {
        process: { enum: ['accountd', 'gamed', 'zoned'] },
        function: { type: 'string', minLength: 1 },
        calls: { type: 'array' },
        expectedSubsequence: { type: 'array', minItems: 1 },
      },
    },
    finding: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'title', 'evidenceGrade', 'claim', 'evidence', 'boundary'],
      properties: {
        id: { type: 'string', pattern: '^E101-F(0[1-9]|1[0-4])$' },
        title: { type: 'string', minLength: 1 },
        evidenceGrade: { enum: ['A', 'A/B', 'B', 'C', 'D'] },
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
        id: { type: 'string', pattern: '^E101-R0[1-7]$' },
        grade: { enum: ['C', 'D'] },
        title: { type: 'string', minLength: 1 },
        detail: { type: 'string', minLength: 1 },
        impact: { type: 'string', minLength: 1 },
        nextValidation: { type: 'string', minLength: 1 },
      },
    },
    targetAcceptance: {
      type: 'object',
      additionalProperties: false,
      required: [
        'id',
        'routeIds',
        'grade',
        'acceptedCondition',
        'observedSource',
        'targetRequirement',
        'blockingResidualIds',
      ],
      properties: {
        id: { type: 'string', pattern: '^E101-TA0[1-8]$' },
        routeIds: {
          type: 'array',
          minItems: 1,
          items: { enum: ['RR-01-U05', 'RR-01-U07'] },
        },
        grade: { enum: ['A', 'A/B', 'C/D'] },
        acceptedCondition: { type: 'string', minLength: 1 },
        observedSource: { type: 'string', minLength: 1 },
        targetRequirement: { type: 'string', minLength: 1 },
        blockingResidualIds: {
          type: 'array',
          minItems: 1,
          items: { type: 'string', pattern: '^E101-R0[1-7]$' },
        },
      },
    },
    implementationRequirement: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'routeIds', 'requirement', 'sourceBasis', 'doNotCopy'],
      properties: {
        id: { type: 'string', pattern: '^E101-IR(0[1-9]|10)$' },
        routeIds: {
          type: 'array',
          minItems: 1,
          items: { enum: ['RR-01-U05', 'RR-01-U07'] },
        },
        requirement: { type: 'string', minLength: 1 },
        sourceBasis: { type: 'string', minLength: 1 },
        doNotCopy: {
          type: 'array',
          minItems: 1,
          items: { type: 'string', minLength: 1 },
        },
      },
    },
    readonlyBoundary: {
      type: 'object',
      additionalProperties: false,
      required: [
        'staticOnly',
        'runtimeClaim',
        'liveCapture',
        'syntheticFixtures',
        'originalServicesLaunched',
        'mysqlConnected',
        'networkCaptured',
        'faultInjected',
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
        syntheticFixtures: { const: true },
        originalServicesLaunched: { const: false },
        mysqlConnected: { const: false },
        networkCaptured: { const: false },
        faultInjected: { const: false },
        productRuntimeModified: { const: false },
        sharedIndexesModified: { const: false },
        gitMutated: { const: false },
        githubMutated: { const: false },
        note: { type: 'string', minLength: 1 },
      },
    },
    assertion: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'passed', 'detail'],
      properties: {
        id: { type: 'string', minLength: 1 },
        passed: { const: true },
        detail: { type: 'string' },
      },
    },
    summary: {
      type: 'object',
      additionalProperties: false,
      required: [
        'total',
        'passed',
        'failed',
        'failedAssertions',
        'findings',
        'residuals',
        'targetAcceptance',
        'implementationRequirements',
      ],
      properties: {
        total: { type: 'integer', minimum: 1 },
        passed: { type: 'integer', minimum: 1 },
        failed: { const: 0 },
        failedAssertions: {
          type: 'array',
          maxItems: 0,
          items: { type: 'string' },
        },
        findings: { const: 14 },
        residuals: { const: 7 },
        targetAcceptance: { const: 8 },
        implementationRequirements: { const: 10 },
      },
    },
  },
};

const schemaText = stableJson(evidenceSchema);
const schemaDigest = sha256(schemaText);

const inputArtifacts = [
  ...Object.values(binaryInputs).map(({ data: _data, ...identity }) => ({
    kind: 'server-binary',
    ...identity,
  })),
  {
    kind: 'client-binary',
    id: clientInput.id,
    role: clientInput.role,
    path: clientInput.path,
    bytes: clientInput.bytes,
    sha256: clientInput.sha256,
  },
  ...Object.values(referenceInputs).map(({ data: _data, ...identity }) => ({
    kind: 'reference-input',
    ...identity,
  })),
];

const e86CrossChecks = {
  source: referenceInputs.e86_framing.logicalPath,
  sourceSha256: referenceInputs.e86_framing.sha256,
  serviceEffectiveDomain: e86Framing.framing.serviceEffectiveDomain,
  burst: {
    window500ms: e86Framing.model.burst.opcodeGroups.window500ms,
    window4s: e86Framing.model.burst.opcodeGroups.window4s,
    excluded8066:
      !e86Framing.model.burst.opcodeGroups.window500ms.includes('0x8066') &&
      !e86Framing.model.burst.opcodeGroups.window4s.includes('0x8066'),
  },
  snoop: {
    c2p8065: e86Framing.model.snoop.c2p['8024/8065'],
    c2p8066: e86Framing.model.snoop.c2p['8001/8066'],
    p2c0033: e86Framing.model.snoop.p2c['0033'],
  },
};

const binaryEvidence = {
  server: {
    binaryAnchors,
    stringAnchors,
    instructionAnchors,
  },
  client: {
    id: clientSpec.id,
    path: clientSpec.logicalPath,
    bytes: clientSpec.bytes,
    sha256: clientSpec.sha256,
    imageBase: hex(clientPe.imageBase),
    sections: clientPe.sections,
    callAnchors: clientCallAnchors,
    byteAnchors: clientByteAnchors,
    keyGlobalReferences: keyGlobalReferences.map((address) => hex(address)),
    uidGlobalReferences: uidGlobalReferences.map((address) => hex(address)),
  },
  publicKeyAnchor,
  ddlEvidence,
  loginFrameContract,
};

const callSiteEvidence = {
  certifiedUidDeleteCallSites,
  callSiteCounts: callSiteCountEvidence,
};

const failedAssertions = assertions
  .filter((entry) => !entry.passed)
  .map((entry) => entry.id);
const assertionSummary = {
  total: assertions.length,
  passed: assertions.length - failedAssertions.length,
  failed: failedAssertions.length,
  failedAssertions,
  findings: findings.length,
  residuals: residuals.length,
  targetAcceptance: targetAcceptance.length,
  implementationRequirements: implementationRequirements.length,
};

const evidence = {
  schema: schemaId,
  schemaVersion: 1,
  evidenceId: round.evidenceId,
  issue: round.issue,
  round,
  routes,
  status: round.status,
  scope: {
    issues: ['#48'],
    primaryRoutes: routes.primary,
    associatedRoutes: routes.associated,
    evidenceMode:
      'read-only local ELF32/PE32, E85/E86 output and DDL analysis plus deterministic synthetic branch models',
    canonicalInputs: [
      'canonical accountd ELF32',
      'canonical gamed ELF32',
      'canonical zoned ELF32',
      'canonical game mux ELF32',
      'canonical client gayax.bin PE32',
      'E85 opcode-registry.json',
      'E86 framing.json',
      'CharDev.sql',
    ],
    claimBoundary:
      'E101 闭合账号票据、认证键、角色锁、入世/重连/清理、gamed 计时与换服链的静态及合成合同；未启动任何原服务、未连接 MySQL/网络、未执行真实故障注入或 Web 接入，不宣称 A-closed、一次性票据、动态并发闭合或 1:1。',
  },
  evidenceGrades,
  scriptManifest,
  schemaDigest,
  inputArtifacts,
  binaryEvidence,
  e85BindingEvidence,
  e86CrossChecks,
  controlFlowEvidence,
  callSiteEvidence,
  syntheticFixtures,
  findings,
  residuals,
  targetAcceptance,
  implementationRequirements,
  readonlyBoundary,
  assertions,
  summary: assertionSummary,
};

const evidenceText = stableJson(evidence);
const outputTexts = {
  'schema.json': schemaText,
  'evidence.json': evidenceText,
};
const outputNames = Object.keys(outputTexts).sort();
const serializedOutputs = Object.fromEntries(
  outputNames.map((fileName) => {
    const buffer = Buffer.from(outputTexts[fileName], 'utf8');
    return [
      fileName,
      {
        buffer,
        manifest: {
          path: `${outputDirectoryRelative}/${fileName}`,
          bytes: buffer.length,
          lines: lineCount(outputTexts[fileName]),
          sha256: sha256(buffer),
        },
      },
    ];
  }),
);

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of outputNames) {
    fs.writeFileSync(
      path.join(outputDirectory, fileName),
      serializedOutputs[fileName].buffer,
    );
  }
}

const readbackMismatches = [];
if (!fs.existsSync(outputDirectory)) {
  for (const fileName of outputNames) {
    readbackMismatches.push({ fileName, reason: 'output-directory-missing' });
  }
} else {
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
        diskSha256: sha256(onDisk),
        expectedSha256: serializedOutputs[fileName].manifest.sha256,
      });
    }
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

const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: round.evidenceId,
  issue: round.issue,
  routes,
  status: round.status,
  assertions: assertionSummary,
  readback: {
    checked: outputNames.length,
    matched: outputNames.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    schema: serializedOutputs['schema.json'].manifest,
    evidence: serializedOutputs['evidence.json'].manifest,
  },
  schemaDigest,
  findings: findings.length,
  residuals: residuals.length,
  targetAcceptance: targetAcceptance.length,
  implementationRequirements: implementationRequirements.length,
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

if (readbackMismatches.length > 0 || unexpectedEntries.length > 0) {
  process.exitCode = 1;
}
