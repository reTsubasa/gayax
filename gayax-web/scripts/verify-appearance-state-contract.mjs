import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-appearance-state-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e100-appearance-state';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const tempServerRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const serverRoot = process.env.GAYAX_E100_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E100_SERVER_ROOT)
  : tempServerRoot;
const defaultClientPath = path.join(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
const clientPath = process.env.GAYAX_E100_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E100_CLIENT_BIN)
  : defaultClientPath;
const writeMode = process.argv.includes('--write');

const SCHEMA_VERSION = 1;
const SCHEMA_ID = 'gayax-e100-appearance-state-evidence-v1';
const SCHEMA_DOCUMENT_ID =
  'https://gayax.local/schemas/reverse-e100-appearance-state-evidence-v1.schema.json';
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 49,
  evidenceId: 'E100',
  issue: '#47',
  primaryRoute: 'RR-16-U04',
  associatedRoute: 'RR-12-U07',
  status: 'B-partial',
  chain: 'A-B static chain',
});
const ROUTES = Object.freeze({
  primary: [ROUND.primaryRoute],
  associated: [ROUND.associatedRoute],
});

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

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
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
  assertEqual(`input_bytes_${spec.id}`, bytes.length, spec.bytes);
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

const primarySpecs = Object.freeze({
  zoned: {
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    filePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned'),
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  client: {
    id: 'client_bin',
    role: 'canonical-client-pe32',
    filePath: clientPath,
    logicalPath: 'client/Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  lookcode: {
    id: 'lookcode_txt',
    role: 'client-lookcode-table',
    filePath: path.join(projectRoot, 'gayax-web', 'imports', 'gayax-client', 'lang', '936', 'lookcode.txt'),
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/lookcode.txt',
    bytes: 1_241,
    sha256: '1a205618fb76ef83a7353f151b62e666e6e30f55473e8c1ab0b7f75d11ed2bd9',
  },
  content: {
    id: 'content_json',
    role: 'normalized-content-catalog',
    filePath: path.join(projectRoot, 'gayax-web', 'imports', 'gayax-content.json'),
    logicalPath: 'gayax-web/imports/gayax-content.json',
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
});

const dependencySpecs = Object.freeze([
  ['e85OpcodeRegistry', 'gayax-web/output/reverse-e85-protocol/opcode-registry.json', 150_222, '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54'],
  ['e85Evidence', 'gayax-web/output/reverse-e85-protocol/evidence.json', 143_943, '7706f9113d39165768eff2139422bcb86bd0eb857beb42fbe94c5e86a4b52568'],
  ['e86Framing', 'gayax-web/output/reverse-e86-framing/framing.json', 7_543, '0ba717aa537efc259d6484142b4133e5289c1af02a8446c8af16a7a8788fc5b8'],
  ['e86Schema', 'gayax-web/output/reverse-e86-framing/schema.json', 33_068, '17de421c6a96f29c214aaf501a69b872c236fb63d537ce106a0c5670e85f7a6d'],
  ['e86Evidence', 'gayax-web/output/reverse-e86-framing/evidence.json', 85_393, '818a3abfd694ee5a436f602f0a15b04e31ce7516fba3ae93fcea823d0657af38'],
  ['e92Evidence', 'gayax-web/output/reverse-e92-protocol-capture/evidence.json', 113_298, 'cf58b127a97e6ba55337d572b3df472fc9de71395832473b7424296d5544dea3'],
  ['e92ReplayReport', 'gayax-web/output/reverse-e92-protocol-capture/replay-report.json', 22_686, 'd684946acfc8eff2ddfe01dfeec7a0a66ea417f90cfe29543c2fa246aa823ac3'],
  ['e92SanitizedSession', 'gayax-web/output/reverse-e92-protocol-capture/sanitized-session.jsonl', 32_289, '95a3822de18466224e2bb82f27a31c92fe9a305f728b3ac6a3699083fceccbfd'],
  ['e92SanitizedHandshake', 'gayax-web/output/reverse-e92-protocol-capture/sanitized-handshake.json', 2_599, '02cdb75fec35752da1827b99f2c5475d27e8fc4838b9787f8b749e642ecb05bf'],
  ['e95Evidence', 'gayax-web/output/reverse-e95-protocol-downlink/evidence.json', 1_513_324, '58247ee19b28909615a796ed1a6b7408c63cd3979be76fa4be6f9059aefa2ec2'],
  ['e95HandlerMatrix', 'gayax-web/output/reverse-e95-protocol-downlink/handler-matrix.json', 1_813_556, '8843bb0f563b56052c60c71f51d04261b59642870276c0bd81876de090196bd5'],
  ['e95MainchainContracts', 'gayax-web/output/reverse-e95-protocol-downlink/mainchain-contracts.json', 75_140, '79acc79aa86b8c642ff89fe1bc4331de2d182bf7997aa8db8310fdb8e0a70f23'],
  ['e95DownlinkRegistry', 'gayax-web/output/reverse-e95-protocol-downlink/downlink-registry.json', 1_433_288, '2c7401090afc39d2526dfe16b6bf8584bdb8a67004e0860fbbcb4ef963f4d313'],
  ['e97Schema', 'gayax-web/output/reverse-e97-active-zone-recovery/schema.json', 8_368, '153c048e407e104b310c165f213ba8c1a2ce0c22cbf8af82444e7a0498b8a045'],
  ['e97Evidence', 'gayax-web/output/reverse-e97-active-zone-recovery/evidence.json', 166_638, '653a73f1aacd499f52b48f02876932a79df88e0e745135f13bd0bb5f694b6bf3'],
].map(([id, logicalPath, bytes, digest]) => ({
  id,
  role: `dependency-${id}`,
  filePath: path.join(projectRoot, logicalPath),
  logicalPath,
  bytes,
  sha256: digest,
})));

const primary = Object.fromEntries(
  Object.entries(primarySpecs).map(([key, spec]) => [key, readIdentity(spec.filePath, spec)]),
);
const dependencies = Object.fromEntries(
  dependencySpecs.map((spec) => [spec.id, readIdentity(spec.filePath, spec)]),
);

const dependencyJson = Object.fromEntries(
  Object.entries(dependencies)
    .filter(([key]) => !key.toLowerCase().includes('session'))
    .map(([key, entry]) => [key, JSON.parse(entry.data.toString('utf8'))]),
);
const e92SessionLines = dependencies.e92SanitizedSession.data
  .toString('utf8')
  .trimEnd()
  .split(/\r?\n/)
  .map((line) => JSON.parse(line));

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
    if ((info & 0x0f) === 2 && name && address > 0 && sectionIndex !== 0 && size > 0) {
      symbols.push({ name, address, size, sectionIndex });
    }
  }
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
  const symbolsByAddress = new Map(symbols.map((symbol) => [symbol.address, symbol]));
  const symbolsByName = new Map(symbols.map((symbol) => [symbol.name, symbol]));
  return {
    id,
    buffer,
    segments,
    sections,
    textSection,
    symbols,
    symbolsByAddress,
    symbolsByName,
    virtualToFileOffset,
    readVirtual,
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
    return section ? section.rawOffset + (relativeAddress - section.virtualAddress) : -1;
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

const zonedElf = parseElf(primary.zoned.data, 'zoned');
const clientPe = parsePe(primary.client.data, 'client_bin');

const SERVER_SPANS = Object.freeze([
  ['spawn_set_dirty_all', 0x080b4434, 70, 'be8ce572c8474eb1d996b7291a7b2102b168f0674015bf79c82563efdad2635c'],
  ['spawn_set_dirty_look', 0x080b47fc, 89, '0d53cc66f1b5156c695656e52d8689fb95e9440f3a5da7b939398a2df7a93be4'],
  ['spawn_change_active_weapon', 0x080b6650, 1119, 'e2ac03cc412e87e7ade4023df75cde3af3c1e60aeffe65ad1f58333bc4d25af8'],
  ['DoUpActiveWeapon', 0x080b6ab0, 647, '0fdb22b811cc65bcd6615656521647d30ed31e2ce0fa91eb7ca91f78e8422004'],
  ['perform_sync_spawn', 0x080b51e4, 757, '35f36e6cf81506b56ffc42a389e70ec34735393ee51f6c37a8b3381892eefeb3'],
  ['get_neighbor_spawn', 0x080f8718, 393, '5e6f37a1f97af851e0c7e3dc032b600a043bf4711058ccc7678d076d096dd10e'],
  ['send_change_vector_of_spawn', 0x080b6290, 137, '236ea9ed1954528b3901d01198886e55ac7b22cb7c5d5cc011a987c08c2a26fa'],
  ['send_change_status', 0x080b6580, 50, '69ce3f61e05d81a80f66fa02a5fb09aa06b7017940e5f0f1ad87800b0ccfe952'],
  ['send_playstatus_of_spawn', 0x080b72b0, 95, '62f8f7552765fe3c1b72eeeb7fd6a868329f5e36a66bd63c509fbd49b5b58324'],
  ['send_update_spawn_hp', 0x080b7d20, 50, 'dbdac1313f8433305aa8209e240fc89e47a5288e2129525cea6c3b1cd729e59e'],
  ['send_update_spawn_transform', 0x080b6ee8, 725, '1a2471e58cbbb7c87705ed4e9886cb637127b566f0e80a0578d990a302ed62d9'],
  ['get_guild_emblem_data', 0x0811afd4, 91, '03bfd133574c644eb3a7995448e43c80a7aa967bdb0f36a9727a77752c8e3b04'],
  ['is_set_gld_emblem_sent', 0x080b5154, 142, 'eae059847cf60bee91d24ddae6d9246bbe37bd90fda0446ac86a2e11a5d3f2dd'],
  ['send_GuildEmblem', 0x0811b030, 81, '4c8e38a549c4ca5e649aa77dd2b383e23f2e6e98f1403e3d654d11dff899f133'],
  ['gld_emblem_set_sent', 0x080b50a4, 176, 'fdb45217420864702ca15886bb374a9aa461d712f637c0279395531ef96fa2b5'],
  ['spawn_change_modspeed', 0x080c20b8, 731, 'd75629b20b0f69d14d980c029eb1357e47eb9f88f88d530b1ffc7316d16e5e24'],
  ['DoChangeSpawnSpeed', 0x080b7f04, 141, '5a4d86eeee63e305205771d32a459c3eeefeb042d658592d81411ebb20a5f4e3'],
  ['spawn_adjust_hittype', 0x0808f0a4, 216, '14b90aaeef47634fccffec7abd0bbecb8f272b586d39038eea424819061e5716'],
  ['DoLookChange', 0x080b6dc8, 144, '025d255ca5a5d8b3dc8814aadcc3ab1281304c3372d0790b913f8f7fcb410ea8'],
  ['DoActiveWeapon', 0x080b6d38, 141, 'd746c8c8025237c499d0665c3d69ea645bcf481cffd457aaaf7afafa8dfb27f4'],
  ['DoPlayerChangeWeapon', 0x080d0ca4, 141, '01fe497927e079ea5dba6c0a9091b3be9d6ae637eab8e1013b7224f94ad8547d'],
  ['DoZoneSpawn98', 0x0808de1c, 144, 'a2e060452fd2863f856b9102fecc1f91da075767b33575ceacee2b67e9b860d4'],
  ['make_spawn_player', 0x08089578, 1256, 'a53f46aa6872bb7befddbc55ad2787067e70cc25d2284254ed5b919e8b537ed8'],
  ['send_spawn_lookchange', 0x0808da2c, 393, 'c03fa0aab3b96f82344f4afbf3c55936b4e163a9c7cf4b8b141eaf507e99b7bb'],
  ['send_look_change_of_spawn', 0x080b71c0, 240, '792fbaeab9cab2a9abb3c3afd6bc2975f8e915be13c8edbcb376a5c7a8751508'],
  ['player_wear_equip_item', 0x080d1fd0, 1837, 'fca210ace10ea800242896dbd8b9cb22c2b1bb8e2b9750e180559135cc5bf75a'],
  ['send_zone_spawn_single', 0x0808cda4, 2449, 'd2b944b24061a618db5a27fdb218e984b527726da0fa1fd4c0b0bb24300d3fbf'],
  ['process_UpEnterZone', 0x0806b7d4, 3256, '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55'],
  ['take_helditem_equip', 0x080ce1b8, 724, 'd4c807470251fac555bdbe288cf034e5ed9e70dd6eee7bd8420e15ca0070abe3'],
  ['autoequip_iteminstance', 0x080cbf24, 383, '30945fa81535e9adbf84de64b559c9aa10024f796b1cbe2402d5571a6c0b11ef'],
]);

function verifyServerSpan([name, address, size, expectedSha]) {
  const symbol = zonedElf.symbolsByName.get(name);
  assert(`zoned_symbol_${name}`, Boolean(symbol), name);
  assertEqual(`zoned_symbol_address_${name}`, symbol.address, address);
  assertEqual(`zoned_symbol_size_${name}`, symbol.size, size);
  const bytes = zonedElf.readVirtual(address, size);
  const actualSha = sha256(bytes);
  assertEqual(`zoned_span_sha256_${name}`, actualSha, expectedSha);
  return { name, address: hex(address), size, sha256: actualSha };
}

const serverSpanEvidence = SERVER_SPANS.map(verifyServerSpan);

const CLIENT_SPANS = Object.freeze([
  ['FUN_00403050', 0x00403050, 66, 'ab4fb6dd3a890eb6362accd9055a32744cd8aa2e136b9103deab85ea57b2e069'],
  ['FUN_0040bef0', 0x0040bef0, 2560, '3179f0a50aa9717aba56ca2fc528f457f1c03fdeeb82ce895955543dadf9d4f4'],
  ['FUN_0040e440', 0x0040e440, 58, 'ab4dcd25846d977fce1bbf636d4b2bfadb9ae032babdafb2f5bf6d9b79a4e056'],
  ['FUN_0040e480', 0x0040e480, 299, '78c65d2ade01f7ed3a6b9a68b9ddbabc56aa9787802cb1dde76210a6edc3a509'],
  ['FUN_004288a0', 0x004288a0, 868, 'ecce5a7043844b308311e661065cea9c5ffe1d9889aa80663f1a28ab255d64db'],
  ['FUN_00428c10', 0x00428c10, 1494, 'dc389c68aaa0c1b907fb1ce92a5442075b1dc9be1266d13efc6ae7ab1ddc4a3a'],
  ['FUN_0042b320', 0x0042b320, 2889, '9f22c05d26b1848d0bae0ed71ff4450a301215f5573108432ef4c5f15c184ae1'],
  ['FUN_0042bfa0', 0x0042bfa0, 485, '52abe2312ff01ac8fe27355470c56a8c6bc468c15417e234811648436905b8bc'],
  ['FUN_0042c5a0', 0x0042c5a0, 458, '67a5f3d0c45a9d3e73bbec7e66c9e963a44866b71fe807723544eb39f8d37951'],
  ['FUN_0042ca60', 0x0042ca60, 420, '9abdb6dd18357f397d33e507d0e6ae8d7217a4bba6be50343d78227bcdbe7eab'],
  ['FUN_00446ec0', 0x00446ec0, 2512, '1b12baa20ca5eba21fe0f900b900515c71a520f6be530c1e1e55daae34230723'],
  ['FUN_0044a900', 0x0044a900, 50, 'df807d567239907cacf52241edf14c324e0ba38ac860eab8489d8cb85693f830'],
  ['FUN_0045c380', 0x0045c380, 15600, 'fa827ff92d7844de7d94a263f03c7b3710c2e23bdd3f6191870ac9aa245b48dc'],
]);

const CLIENT_BLOCKS = Object.freeze([
  ['special23', 0x0045c548, 28, 'bfa58eff7fbd36f9df5117b69632571adcf632552c2af3e17e8fe1e2a5db2ec0'],
  ['specialf1', 0x0045e5e7, 28, '44f1868407c3b2933c8a0ae8ea3878be043a0a7ad672e2a9107b0ea46f051cfc'],
  ['speciala06c', 0x0045f9b4, 126, 'ea4cd4fdc26d8d9d067d988a0981fa41de3dc710859463d222c980e479476fba'],
  ['defaultTail', 0x0045fa32, 13, 'a14fe899c9990a3bb2e973553fb6269db9b5c2bd7a787e8db6b284ce95fe677c'],
  ['handler30', 0x0045c73f, 28, 'f8aaf0d119fff15097211b66ec83f42c2e2a3f8ba8dcd8a7609faab9bf3d10a9'],
  ['handleraf', 0x0045c6bd, 130, 'eda3c291cd08f916a44d8517a4cb7b56fa2035be774bd15d374ce30d1a592f93'],
  ['handler58', 0x0045cea5, 134, 'fc1e15561f500dcf500a5fbe70a2bf4c67b0e2a5962f5cbd3781474957f95b19'],
  ['handler1b1', 0x0045f1fc, 28, '74f5a4196faaf1e618c49216af88c610f9655b1e13d25b285cf20041b361e61f'],
]);

const clientSpans = CLIENT_SPANS.map(([name, address, size, expectedSha]) => {
  const digest = sha256(clientPe.readVirtual(address, size));
  assertEqual(`client_span_sha256_${name}`, digest, expectedSha);
  return { name, address: hex(address), size, sha256: digest };
});
const clientBlocks = CLIENT_BLOCKS.map(([name, address, size, expectedSha]) => {
  const bytes = clientPe.readVirtual(address, size);
  const digest = sha256(bytes);
  assertEqual(`client_block_sha256_${name}`, digest, expectedSha);
  return { name, address: hex(address), size, sha256: digest, bytes };
});
const clientBlockByName = Object.fromEntries(clientBlocks.map((block) => [block.name, block]));

function decodeTargetAt(address) {
  const bytes = clientPe.readVirtual(address, 5);
  assert(`client_call_opcode_${hex(address)}`, bytes[0] === 0xe8, bytes.toString('hex'));
  return {
    site: address,
    target: (address + 5 + bytes.readInt32LE(1)) >>> 0,
    bytes: bytes.toString('hex'),
  };
}

const CLIENT_CALL_ANCHORS = Object.freeze([
  ['handler30_to_44a900', 0x0045c749, 0x0044a900],
  ['handleraf_to_40e440', 0x0045c6f2, 0x0040e440],
  ['handleraf_to_512cf0', 0x0045c72d, 0x00512cf0],
  ['handler58_to_403050', 0x0045ceb6, 0x00403050],
  ['handler1b1_to_446ec0', 0x0045f206, 0x00446ec0],
  ['44a900_to_411cf0', 0x0044a915, 0x00411cf0],
  ['44a900_to_40e440', 0x0044a927, 0x0040e440],
  ['40e480_to_4283a0_a', 0x0040e4e7, 0x004283a0],
  ['40e480_to_420730', 0x0040e50f, 0x00420730],
  ['40e480_to_42cc20', 0x0040e524, 0x0042cc20],
  ['40e480_to_42fdc0', 0x0040e539, 0x0042fdc0],
  ['40e480_to_4283a0_b', 0x0040e570, 0x004283a0],
  ['40e480_to_4283a0_c', 0x0040e58f, 0x004283a0],
  ['40e480_to_4030e0', 0x0040e5a0, 0x004030e0],
  ['40bef0_to_40e480', 0x0040c6e9, 0x0040e480],
  ['446ec0_to_40e440', 0x00447855, 0x0040e440],
]);

const clientCallAnchors = CLIENT_CALL_ANCHORS.map(([id, site, expectedTarget]) => {
  const decoded = decodeTargetAt(site);
  assertEqual(`client_call_target_${id}`, decoded.target, expectedTarget);
  return { id, site: hex(site), target: hex(decoded.target), bytes: decoded.bytes };
});

const clientExpectedCalls = Object.freeze([
  ['446ec0_to_410750', 0x00447353, 0x00410750],
  ['446ec0_to_4107c0', 0x0044783f, 0x004107c0],
  ['446ec0_to_40e440', 0x00447855, 0x0040e440],
]);
for (const [id, site, target] of clientExpectedCalls) {
  const decoded = decodeTargetAt(site);
  assertEqual(`client_call_target_${id}`, decoded.target, target);
}

function decodeDispatchSegment(name, targetBase, targetCount, tagBase, tagCount, opcodeBase, opcodeEnd) {
  const targets = [];
  for (let index = 0; index < targetCount; index += 1) {
    targets.push(clientPe.readVirtual(targetBase + index * 4, 4).readUInt32LE(0));
  }
  const tags = [...clientPe.readVirtual(tagBase, tagCount)];
  const opcodeCount = opcodeEnd - opcodeBase + 1;
  assert(
    `${name}_tag_count`,
    tags.length >= opcodeCount,
    `${tags.length} >= ${opcodeCount}`,
  );
  assert(`${name}_tags_in_range`, tags.every((tag) => tag < targets.length), `${tagBase}`);
  assert(`${name}_sentinel_present`, targets.includes(0x0045fa32), 'default tail target');
  return {
    name,
    opcodeRange: [hex(opcodeBase, 4), hex(opcodeEnd, 4)],
    targetTable: { address: hex(targetBase), entries: targetCount, unique: new Set(targets).size },
    tagTable: {
      address: hex(tagBase),
      entries: tagCount,
      trailingPaddingBytes: tags.length - opcodeCount,
      maxTag: Math.max(...tags),
    },
    targets,
    tags,
    decode(opcode) {
      assert(
        `${name}_opcode_in_range_${hex(opcode, 4)}`,
        opcode >= opcodeBase && opcode <= opcodeEnd,
        `${hex(opcode, 4)} in [${hex(opcodeBase, 4)}, ${hex(opcodeEnd, 4)}]`,
      );
      const index = opcode - opcodeBase;
      const tag = tags[index];
      return { index, tag, target: targets[tag] };
    },
  };
}

const dispatchSegments = {
  early: decodeDispatchSegment('early', 0x45fa40, 14, 0x45fa78, 27, 0x04, 0x1e),
  low: decodeDispatchSegment('low', 0x45fa94, 127, 0x45fc90, 197, 0x2c, 0xf0),
  high: decodeDispatchSegment('high', 0x45fd7c, 133, 0x45ff90, 211, 0xf2, 0x1c2),
};

const dispatchCases = {
  opcode23: { kind: 'special', address: '0x0045c548', condition: '[entity+0x37d0] == 2', call: '0x00461cd0' },
  opcodef1: { kind: 'special', address: '0x0045e5e7', call: '0x00448ef0' },
  opcodea06c: { kind: 'special', address: '0x0045f9b4', calls: ['0x0051d5f0', '0x0051d250'] },
  opcode30: { kind: 'low', ...dispatchSegments.low.decode(0x30) },
  opcode58: { kind: 'low', ...dispatchSegments.low.decode(0x58) },
  opcode83: { kind: 'low', ...dispatchSegments.low.decode(0x83) },
  opcodeaf: { kind: 'low', ...dispatchSegments.low.decode(0xaf) },
  opcode1b1: { kind: 'high', ...dispatchSegments.high.decode(0x1b1) },
};
assertEqual('dispatch_opcode30_index', dispatchCases.opcode30.index, 4);
assertEqual('dispatch_opcode30_tag', dispatchCases.opcode30.tag, 1);
assertEqual('dispatch_opcode30_target', dispatchCases.opcode30.target, 0x0045c73f);
assertEqual('dispatch_opcode58_index', dispatchCases.opcode58.index, 44);
assertEqual('dispatch_opcode58_tag', dispatchCases.opcode58.tag, 25);
assertEqual('dispatch_opcode58_target', dispatchCases.opcode58.target, 0x0045cea5);
assertEqual('dispatch_opcode83_index', dispatchCases.opcode83.index, 87);
assertEqual('dispatch_opcode83_tag', dispatchCases.opcode83.tag, 126);
assertEqual('dispatch_opcode83_target', dispatchCases.opcode83.target, 0x0045fa32);
assertEqual('dispatch_opcodeaf_index', dispatchCases.opcodeaf.index, 131);
assertEqual('dispatch_opcodeaf_tag', dispatchCases.opcodeaf.tag, 88);
assertEqual('dispatch_opcodeaf_target', dispatchCases.opcodeaf.target, 0x0045c6bd);
assertEqual('dispatch_opcode1b1_index', dispatchCases.opcode1b1.index, 191);
assertEqual('dispatch_opcode1b1_tag', dispatchCases.opcode1b1.tag, 118);
assertEqual('dispatch_opcode1b1_target', dispatchCases.opcode1b1.target, 0x0045f1fc);

function serverCallSites(targetAddress) {
  const text = zonedElf.textSection;
  const result = [];
  for (let offset = 0; offset + 5 <= text.size; offset += 1) {
    const fileOffset = text.fileOffset + offset;
    const opcode = zonedElf.buffer[fileOffset];
    if (opcode !== 0xe8 && opcode !== 0xe9) continue;
    const site = (text.address + offset) >>> 0;
    const target = (site + 5 + zonedElf.buffer.readInt32LE(fileOffset + 1)) >>> 0;
    if (target !== targetAddress) continue;
    let owner = null;
    for (let distance = 0; distance < 0x1000; distance += 1) {
      const symbol = zonedElf.symbolsByAddress.get((site - distance) >>> 0);
      if (symbol) {
        owner = symbol.name;
        break;
      }
    }
    result.push({ site: hex(site), opcode: opcode === 0xe8 ? 'call' : 'jmp', owner });
  }
  return result;
}

const callerScan = Object.fromEntries(
  [
    'DoPlayerChangeWeapon',
    'DoZoneSpawn98',
    'DoChangeSpawnSpeed',
    'DoLookChange',
    'DoActiveWeapon',
    'DoUpActiveWeapon',
    'send_spawn_lookchange',
    'send_look_change_of_spawn',
    'send_zone_spawn_single',
    'perform_sync_spawn',
    'spawn_change_modspeed',
    'spawn_change_active_weapon',
  ].map((name) => [name, serverCallSites(zonedElf.symbolsByName.get(name).address)]),
);

assertEqual('caller_count_DoPlayerChangeWeapon', callerScan.DoPlayerChangeWeapon.length, 0);
assertEqual('caller_count_DoZoneSpawn98', callerScan.DoZoneSpawn98.length, 1);
assertDeepEqual(
  'caller_sites_DoZoneSpawn98',
  callerScan.DoZoneSpawn98.map((entry) => [entry.site, entry.owner]),
  [['0x0808d72b', 'send_zone_spawn_single']],
);
assertDeepEqual(
  'caller_sites_DoLookChange',
  callerScan.DoLookChange.map((entry) => entry.site),
  ['0x0808db96', '0x080b7291'],
);
assertDeepEqual(
  'caller_sites_DoActiveWeapon',
  callerScan.DoActiveWeapon.map((entry) => entry.site),
  ['0x080b72a6'],
);
assertDeepEqual(
  'caller_sites_send_spawn_lookchange',
  callerScan.send_spawn_lookchange.map((entry) => [entry.site, entry.owner]),
  [
    ['0x080c8afb', 'PickItem_loot_group_random'],
    ['0x080c914e', 'PickItem_loot'],
  ],
);
assertDeepEqual(
  'caller_sites_spawn_change_active_weapon',
  callerScan.spawn_change_active_weapon.map((entry) => entry.site),
  ['0x08089991', '0x080b6bbb'],
);

function expectServerCall(id, spanName, site, targetName) {
  const span = zonedElf.symbolsByName.get(spanName);
  const target = zonedElf.symbolsByName.get(targetName);
  assert(`${id}_span_exists`, Boolean(span), spanName);
  assert(`${id}_target_exists`, Boolean(target), targetName);
  const raw = zonedElf.readVirtual(site, 5);
  assertEqual(`${id}_opcode`, raw[0], 0xe8);
  assertEqual(`${id}_target`, (site + 5 + raw.readInt32LE(1)) >>> 0, target.address);
  return { site: hex(site), target: hex(target.address), bytes: raw.toString('hex') };
}

const serverCallAnchors = [
  expectServerCall('enter_dirty_all', 'process_UpEnterZone', 0x0806c3cd, 'spawn_set_dirty_all'),
  expectServerCall('enter_sync_spawn', 'process_UpEnterZone', 0x0806c406, 'perform_sync_spawn'),
  expectServerCall('sync_zone_single', 'perform_sync_spawn', 0x080b524f, 'send_zone_spawn_single'),
  expectServerCall('sync_vector', 'perform_sync_spawn', 0x080b5270, 'send_change_vector_of_spawn'),
  expectServerCall('sync_status', 'perform_sync_spawn', 0x080b52a8, 'send_change_status'),
  expectServerCall('sync_look', 'perform_sync_spawn', 0x080b52c9, 'send_look_change_of_spawn'),
  expectServerCall('sync_playstatus', 'perform_sync_spawn', 0x080b52ea, 'send_playstatus_of_spawn'),
  expectServerCall('sync_hp', 'perform_sync_spawn', 0x080b53d6, 'send_update_spawn_hp'),
  expectServerCall('sync_transform', 'perform_sync_spawn', 0x080b53f7, 'send_update_spawn_transform'),
  expectServerCall('sync_guild_data', 'perform_sync_spawn', 0x080b5464, 'get_guild_emblem_data'),
  expectServerCall('sync_guild_sent', 'perform_sync_spawn', 0x080b5485, 'is_set_gld_emblem_sent'),
  expectServerCall('sync_guild_send', 'perform_sync_spawn', 0x080b54bc, 'send_GuildEmblem'),
  expectServerCall('sync_guild_mark', 'perform_sync_spawn', 0x080b54cf, 'gld_emblem_set_sent'),
  expectServerCall('look_send_do_look', 'send_look_change_of_spawn', 0x080b7291, 'DoLookChange'),
  expectServerCall('look_send_do_active', 'send_look_change_of_spawn', 0x080b72a6, 'DoActiveWeapon'),
  expectServerCall('spawn_change_look_dirty', 'send_spawn_lookchange', 0x0808dab6, 'spawn_set_dirty_look'),
  expectServerCall('spawn_change_look_neighbor', 'send_spawn_lookchange', 0x0808dac9, 'get_neighbor_spawn'),
  expectServerCall('spawn_change_look_do_look', 'send_spawn_lookchange', 0x0808db96, 'DoLookChange'),
  expectServerCall('pick_group_lookchange', 'PickItem_loot_group_random', 0x080c8afb, 'send_spawn_lookchange'),
  expectServerCall('pick_loot_lookchange', 'PickItem_loot', 0x080c914e, 'send_spawn_lookchange'),
  expectServerCall('active_upgrade_helper', 'DoUpActiveWeapon', 0x080b6bbb, 'spawn_change_active_weapon'),
  expectServerCall('active_upgrade_hittype', 'DoUpActiveWeapon', 0x080b6c0a, 'spawn_adjust_hittype'),
  expectServerCall('active_upgrade_modspeed', 'DoUpActiveWeapon', 0x080b6ce2, 'spawn_change_modspeed'),
  expectServerCall('active_upgrade_dirty_look', 'DoUpActiveWeapon', 0x080b6d2d, 'spawn_set_dirty_look'),
  expectServerCall('make_player_active_helper', 'make_spawn_player', 0x08089991, 'spawn_change_active_weapon'),
  expectServerCall('make_player_hittype', 'make_spawn_player', 0x080899bf, 'spawn_adjust_hittype'),
  expectServerCall('modspeed_send', 'spawn_change_modspeed', 0x080c2384, 'DoChangeSpawnSpeed'),
  expectServerCall('take_held_lookcode_a', 'take_helditem_equip', 0x080ce2e1, 'itemid_to_lookcode'),
  expectServerCall('take_held_dirty_a', 'take_helditem_equip', 0x080ce303, 'spawn_set_dirty_look'),
  expectServerCall('take_held_lookcode_b', 'take_helditem_equip', 0x080ce443, 'itemid_to_lookcode'),
  expectServerCall('take_held_dirty_b', 'take_helditem_equip', 0x080ce465, 'spawn_set_dirty_look'),
  expectServerCall('autoequip_lookcode', 'autoequip_iteminstance', 0x080cc006, 'itemid_to_lookcode'),
  expectServerCall('autoequip_dirty', 'autoequip_iteminstance', 0x080cc028, 'spawn_set_dirty_look'),
  expectServerCall('wear_modspeed', 'player_wear_equip_item', 0x080d26b0, 'spawn_change_modspeed'),
];

function serverByteAnchor(id, address, expectedHex) {
  const actual = zonedElf.readVirtual(address, expectedHex.length / 2).toString('hex');
  assertEqual(`anchor_${id}`, actual, expectedHex);
  return { id, address: hex(address), bytes: actual };
}

const serverByteAnchors = [
  serverByteAnchor('enter_phase', 0x0806c3f9, 'c60410ff'),
  serverByteAnchor('enter_clear80', 0x0806c426, '8a041083e07f8804'),
  serverByteAnchor('up_active_write', 0x080b6bf7, '8b450c0fb7400a8982b4010000'),
  serverByteAnchor('make_player_condition_a', 0x08089968, '8b45f883b8b4010000'),
  serverByteAnchor('make_player_condition_b', 0x08089977, '83b8a001000000'),
  serverByteAnchor('make_player_clear_player', 0x080899a5, 'c780000c000000000000'),
  serverByteAnchor('make_player_clear_spawn', 0x080899af, 'c782b401000000000000'),
  serverByteAnchor('dirty_look_or10', 0x080b4839, '83c810880419'),
  serverByteAnchor('dirty_all_write7f', 0x080b4465, 'c604107f'),
  serverByteAnchor('modspeed_raw_write', 0x080c22ea, '8982500b0000'),
  serverByteAnchor('modspeed_local_clamp_gate', 0x080c2318, '837d0c00746e837df400790c'),
].filter((entry, index, list) => list.findIndex((item) => item.id === entry.id) === index);

const e95Evidence = dependencyJson.e95Evidence;
const e95Handlers = dependencyJson.e95HandlerMatrix;
const e95Mainchain = dependencyJson.e95MainchainContracts;
const e95Registry = dependencyJson.e95DownlinkRegistry;
const e85Registry = dependencyJson.e85OpcodeRegistry;
const e86Framing = dependencyJson.e86Framing;
const e92Replay = dependencyJson.e92ReplayReport;
const e97Evidence = dependencyJson.e97Evidence;

const constructorBySymbol = Object.fromEntries(
  e95Registry.constructors
    .filter((entry) => entry.process === 'zoned')
    .map((entry) => [entry.symbol, entry]),
);
const mainchainEntries = e95Mainchain.stages.flatMap((stage) =>
  stage.entries.map((entry) => ({ stage: stage.stage, ...entry })),
);
const mainchainBySymbol = Object.fromEntries(
  mainchainEntries.map((entry) => [entry.symbol, entry]),
);
const handlerBySymbol = Object.fromEntries(
  e95Handlers.handlers
    .filter((entry) => entry.process === 'zoned')
    .map((entry) => [entry.handler, entry]),
);

assertEqual('e95_constructor_total', e95Evidence.constructorSummary.totalConstructors, 423);
assertEqual('e95_constructor_referenced', e95Evidence.constructorSummary.referencedConstructors, 399);
assertEqual('e95_constructor_unreferenced', e95Evidence.constructorSummary.unreferencedConstructors, 24);
assertEqual('e95_handler_unique', e95Evidence.handlerSummary.totalUniqueHandlers, 294);
assertEqual('e95_handler_refs', e95Evidence.handlerSummary.totalHandlerReferences, 296);
assertEqual('e95_mainchain_selected', e95Mainchain.selectedCount, 73);
assertEqual('e95_mainchain_e86', e95Mainchain.e86Count, 30);
assertEqual('e95_mainchain_remainder', e95Mainchain.remainderCount, 43);
assertEqual('e85_zoned_registered', e85Registry.processes.zoned.coverage.registeredOpcodes, 231);
assertEqual('e86_framing_round', e86Framing.round.evidenceId, 'E86');
assertEqual('e92_replay_total', e92Replay.session.totalFrames, 34);
assertEqual('e92_replay_failures', e92Replay.session.failures, 0);
assertEqual('e97_evidence_id', e97Evidence.round.evidenceId, 'E97');
assertEqual('e97_evidence_status', e97Evidence.status, 'B-partial');

const constructors = {
  opcode30: constructorBySymbol.DoLookChange,
  opcodeaf: constructorBySymbol.DoActiveWeapon,
  opcode58: constructorBySymbol.DoChangeSpawnSpeed,
  opcode83: constructorBySymbol.DoPlayerChangeWeapon,
  opcode1b1: constructorBySymbol.DoZoneSpawn98,
};
assertEqual('e95_opcode30_id', constructors.opcode30.opcode, '0x0030');
assertEqual('e95_opcode30_wire', constructors.opcode30.wireTotalBytes, 140);
assertEqual('e95_opcode30_payload', constructors.opcode30.payloadBytes, 132);
assertEqual('e95_opcode30_sha', constructors.opcode30.spanSha256, sha256(zonedElf.readVirtual(0x080b6dc8, 144)));
assertEqual('e95_opcodeaf_wire', constructors.opcodeaf.wireTotalBytes, 12);
assertEqual('e95_opcodeaf_payload', constructors.opcodeaf.payloadBytes, 4);
assertEqual('e95_opcode58_wire', constructors.opcode58.wireTotalBytes, 12);
assertEqual('e95_opcode58_payload', constructors.opcode58.payloadBytes, 4);
assertEqual('e95_opcode83_wire', constructors.opcode83.wireTotalBytes, 24);
assertEqual('e95_opcode83_payload', constructors.opcode83.payloadBytes, 16);
assertEqual('e95_opcode83_referenced', constructors.opcode83.referenced, false);
assertEqual('e95_opcode83_caller_count', constructors.opcode83.directCallerSites.length, 0);
assert(
  'e95_opcode83_unreferenced',
  e95Registry.unreferencedConstructors.some(
    (entry) => entry.process === 'zoned' && entry.symbol === 'DoPlayerChangeWeapon',
  ),
  'DoPlayerChangeWeapon listed as unreferenced',
);
assertEqual('e95_opcode1b1_wire', constructors.opcode1b1.wireTotalBytes, 300);
assertEqual('e95_opcode1b1_payload', constructors.opcode1b1.payloadBytes, 292);
assertEqual('e95_opcode1b1_copy_mode', constructors.opcode1b1.copyMode, 'lmemcpy-fixed');
assertEqual('e95_opcode1b1_caller_count', constructors.opcode1b1.directCallerSites.length, 1);
assertEqual('e95_opcode1b1_caller_site', constructors.opcode1b1.directCallerSites[0].site, '0x0808d72b');
assertEqual('e95_zone_spawn_in_mainchain', mainchainBySymbol.DoZoneSpawn98.opcode, '0x01b1');
assertEqual('e95_speed_in_mainchain', mainchainBySymbol.DoChangeSpawnSpeed.opcode, '0x0058');
assertEqual('e95_look_not_mainchain', mainchainBySymbol.DoLookChange, undefined);
assertEqual('e95_active_not_mainchain', mainchainBySymbol.DoActiveWeapon, undefined);
assertEqual('e95_weapon_change_not_mainchain', mainchainBySymbol.DoPlayerChangeWeapon, undefined);
assertEqual('e95_do_look_registry', constructors.opcode30.directCallerSites.length, 2);
assertEqual('e95_do_active_registry', constructors.opcodeaf.directCallerSites.length, 1);
assertEqual('e95_active_handler_opcode', handlerBySymbol.DoUpActiveWeapon.opcodes[0], '0x805d');
assertEqual('e95_active_handler_sha', handlerBySymbol.DoUpActiveWeapon.spanSha256, sha256(zonedElf.readVirtual(0x080b6ab0, 647)));

const e85ActiveRows = e85Registry.processes.zoned.registered.filter(
  (entry) => entry.opcodeValue === 0x805d,
);
assertEqual('e85_opcode805d_count', e85ActiveRows.length, 1);
assertEqual('e85_opcode805d_handler', e85ActiveRows[0].handlers[0].name, 'DoUpActiveWeapon');
assertEqual('e85_opcode805d_address', hex(e85ActiveRows[0].handlers[0].address), '0x080b6ab0');
assertEqual('e92_session_jsonl_lines', e92SessionLines.length, 35);
assertEqual('e92_session_header_only', e92SessionLines[0].recordType, 'header');
assertEqual('e92_synthetic_only', e92SessionLines[0].syntheticOnly, true);
assertEqual('e92_live_capture', e92SessionLines[0].liveCapture, false);
assertEqual('e92_frame_count', e92SessionLines.filter((entry) => entry.recordType === 'frame').length, 34);
const e92ZoneSpawnRows = e92SessionLines.filter((entry) => entry.opcode === '0x01b1');
assertEqual('e92_zone_spawn_rows', e92ZoneSpawnRows.length, 1);
assertEqual('e92_zone_spawn_sequence', e92ZoneSpawnRows[0].sequence, 18);
assertEqual('e92_zone_spawn_symbol', e92ZoneSpawnRows[0].symbol, 'DoZoneSpawn98');
assertEqual('e92_zone_spawn_wire_bytes', e92ZoneSpawnRows[0].wireBytes, 300);
assertEqual('e92_no_30', e92SessionLines.some((entry) => entry.opcode === '0x0030'), false);
assertEqual('e92_no_af', e92SessionLines.some((entry) => entry.opcode === '0x00af'), false);
assertEqual('e92_no_58', e92SessionLines.some((entry) => entry.opcode === '0x0058'), false);
assertEqual('e92_no_83', e92SessionLines.some((entry) => entry.opcode === '0x0083'), false);
assertEqual(
  'e97_reconnect_skip_cadence',
  e97Evidence.zonedActiveLifecycle.reconnect.skipCounterCadence,
  'first eligible slot attempts and sets counter=1; next eligible slot decrements to 0; following slot attempts again',
);

const lookcodeRawText = primary.lookcode.data.toString('latin1');
const lookcodeCrlfCount = (lookcodeRawText.match(/\r\n/g) || []).length;
const lookcodeLines = lookcodeRawText.split('\r\n');
assertEqual('lookcode_crlf_count', lookcodeCrlfCount, 94);
assertEqual('lookcode_line_count', lookcodeLines.length, 95);
assertEqual('lookcode_trailing_newline', lookcodeRawText.endsWith('\n'), false);
const lookcodeComments = lookcodeLines.filter((line) => line.startsWith('#'));
const lookcodeRecords = lookcodeLines
  .filter((line) => line && !line.startsWith('#'))
  .map((line, sourceIndex) => {
    const [slotText, valueText, ...extra] = line.trim().split(/\s+/u);
    assert(`lookcode_columns_${sourceIndex}`, extra.length === 0, line);
    return { slot: Number(slotText), value: Number(valueText), valueText };
  });
assertEqual('lookcode_comment_count', lookcodeComments.length, 22);
assertEqual('lookcode_record_count', lookcodeRecords.length, 73);
assert(
  'lookcode_decimal_values',
  lookcodeRecords.every(
    (entry) => Number.isInteger(entry.slot) && Number.isInteger(entry.value) && entry.value > 0,
  ),
  'slot and second field are decimal integers; second field is not parsed as hex',
);
const lookcodeSlots = [...new Set(lookcodeRecords.map((entry) => entry.slot))].sort((a, b) => a - b);
const lookcodeMax = Math.max(...lookcodeRecords.map((entry) => entry.value));
assertDeepEqual('lookcode_slots', lookcodeSlots, [0, 1, 2, 16, 17, 18, 19, 20, 21]);
assertEqual('lookcode_max', lookcodeMax, 0x3c0dc000);
assert('lookcode_all_nonzero', lookcodeRecords.every((entry) => entry.value !== 0), 'all > 0');

const contentCatalog = JSON.parse(primary.content.data.toString('utf8'));
const itemDefinitions = contentCatalog.itemDefinitions;
const equipmentItems = itemDefinitions.filter((entry) => (entry.equipmentSlotMask >>> 0) !== 0);
const nonZeroSlotNumberItems = itemDefinitions.filter((entry) => entry.slotNumber !== 0);
const equipmentMaskUnion = equipmentItems.reduce(
  (union, entry) => (union | (entry.equipmentSlotMask >>> 0)) >>> 0,
  0,
);
const lookFields = ['model', 'texture', 'sound', 'feature', 'objectColor', 'effect', 'transition'];
function nonZeroLookCounts(entries) {
  return Object.fromEntries(
    lookFields.map((field) => [
      field,
      entries.filter((entry) => entry.look && entry.look[field] !== 0).length,
    ]),
  );
}
const allLookCounts = nonZeroLookCounts(itemDefinitions);
const equipmentLookCounts = nonZeroLookCounts(equipmentItems);
assertEqual('content_item_count', itemDefinitions.length, 11761);
assertEqual('content_equipment_count', equipmentItems.length, 9168);
assertEqual('content_slot_number_nonzero', nonZeroSlotNumberItems.length, 19);
assertEqual('content_equipment_mask_union', equipmentMaskUnion, 0x3f7eff);
assertEqual('content_mask_missing_bit8', (equipmentMaskUnion & 0x100) !== 0, false);
assertEqual('content_mask_missing_bit15', (equipmentMaskUnion & 0x8000) !== 0, false);
assertDeepEqual('content_all_look_counts', allLookCounts, {
  model: 8370,
  texture: 8351,
  sound: 7014,
  feature: 2223,
  objectColor: 351,
  effect: 16,
  transition: 158,
});
assertDeepEqual('content_equipment_look_counts', equipmentLookCounts, {
  model: 8351,
  texture: 8351,
  sound: 7014,
  feature: 2223,
  objectColor: 251,
  effect: 16,
  transition: 158,
});

const packetWidths = {
  '0x30': { wire: 140, payload: 132, lookcodeOffset: 0x0c, lookcodeSlots: 32 },
  '0xaf': { wire: 12, payload: 4, activeOffset: 0x0a },
  '0x58': { wire: 12, payload: 4, speedOffset: 0x0a },
  '0x83': { wire: 24, payload: 16, consumedPayloadBytes: 0 },
  '0x1b1': {
    wire: 300,
    payload: 292,
    activeOffset: 0xa0,
    speedOffset: 0xa4,
    lookcodeOffset: 0xa8,
    trailingBytes: 4,
  },
};

function buildPacket(opcode, payloadBytes) {
  const packet = Buffer.alloc(8 + payloadBytes);
  packet.writeUInt16LE(0xb38c, 0);
  packet.writeUInt16LE(4 + payloadBytes, 2);
  packet.writeUInt16LE(opcode, 4);
  packet.writeUInt16LE(0x1234, 6);
  return packet;
}

function readPacket32(packet, offset) {
  return Array.from({ length: 32 }, (_entry, index) => packet.readUInt32LE(offset + index * 4));
}

function modelValidSpawn(entityBySpawnId, spawnId) {
  if (!Number.isInteger(spawnId) || spawnId < 1 || spawnId > 8000) return false;
  const entity = entityBySpawnId.get(spawnId);
  return Boolean(entity && entity.safeRead && entity.typeMask !== 0);
}

function modelEntityTable() {
  return new Map();
}

function model40e440(entities, spawnId, lookcodes) {
  const entity = entities.get(spawnId);
  assert(`model40e440_entity_${spawnId}`, Boolean(entity), 'entity exists');
  entity.lookcode = lookcodes.slice(0, 32);
  entity.lookcodeStride = 0x5d0;
  entity.lookcodeOffset = 0x10c;
  entity.dirty = (entity.dirty | 0x10) & 0xff;
  return entity;
}

function modelClient0x30(packet, entities, targetResult) {
  const spawnId = packet.readUInt16LE(8);
  if (targetResult === 8) return { applied: false, spawnId, reason: 'lookup-result-8' };
  const lookcodes = readPacket32(packet, 0x0c);
  model40e440(entities, spawnId, lookcodes);
  return { applied: true, spawnId, activeFieldIgnored: packet.readUInt16LE(0x0a), lookcodes };
}

function modelClient0xaf(packet, entities) {
  const spawnId = packet.readUInt16LE(8);
  const entity = entities.get(spawnId);
  entity.activeWeapon108 = packet.readUInt16LE(0x0a);
  model40e440(entities, spawnId, entity.lookcode);
  return { spawnId, activeWeapon108: entity.activeWeapon108, lookcodesReplayed: entity.lookcode };
}

function speedFromWire(packet) {
  return clamp(packet.readInt16LE(0x0a) / 100, 0, 2.55);
}

function modelClient0x58(packet, entities) {
  const spawnId = packet.readUInt16LE(8);
  const valid = modelValidSpawn(entities, spawnId);
  if (!valid) return { applied: false, spawnId };
  const speed = speedFromWire(packet);
  entities.get(spawnId).speed190 = speed;
  return { applied: true, spawnId, speed };
}

function modelClient0x83(packet) {
  return {
    opcode: packet.readUInt16LE(4),
    target: '0x0045fa32',
    consumedPayloadBytes: 0,
    mutations: [],
  };
}

function modelClient0x1b1(packet, entities) {
  const spawnId = packet.readUInt16LE(8);
  if (!modelValidSpawn(entities, spawnId)) return { applied: false, spawnId };
  const entity = entities.get(spawnId);
  entity.zoneActiveA0 = packet.readUInt16LE(0xa0);
  entity.zoneActiveLegacyA6 = entity.zoneActiveA0;
  entity.speed190 = clamp(packet.readInt16LE(0xa4) / 100, 0, 2.55);
  entity.lookcode = readPacket32(packet, 0xa8);
  entity.dirty = (entity.dirty | 0x10) & 0xff;
  return {
    applied: true,
    spawnId,
    active: entity.zoneActiveA0,
    speed: entity.speed190,
    lookcodeFirst: entity.lookcode[0],
    lookcodeLast: entity.lookcode[31],
    trailingHex: packet.subarray(0x128, 0x12c).toString('hex'),
  };
}

function model40e480({ spawnType, threshold, dirtyFlag10, hasSpawnPointer }) {
  const calls = [];
  if (!hasSpawnPointer) return calls;
  if (spawnType === 3) {
    calls.push(0x004283a0);
    if (threshold < 1000) {
      calls.push(0x00420730, 0x0042cc20, 0x0042fdc0);
    }
  } else {
    calls.push(0x004283a0);
    if (threshold < 1000 && (dirtyFlag10 & 0x10) !== 0) {
      calls.push(0x004030e0);
    }
  }
  return calls.map((address) => hex(address));
}

function model40bef0({ spawnPtr5b0, dirty, renderPtr5a8, renderE34, render1114, renderE2a }) {
  const renderCondition =
    (renderE34 !== -4.0 && renderE34 < render1114) || renderE2a === 0;
  const eligible =
    spawnPtr5b0 !== 0 &&
    (dirty & 0x10) !== 0 &&
    renderPtr5a8 !== 0 &&
    renderCondition;
  return {
    eligible,
    calls40e480: eligible,
    dirtyAfter: eligible ? dirty & 0xef : dirty,
  };
}

function modelPerformSync({
  sessionDirty,
  spawnId,
  spawnTypeMask,
  spawnIsSessionActive = false,
  emblemId = 0,
  emblemSent = false,
}) {
  let dirty = sessionDirty;
  const calls = [];
  const emblemCalls = [];
  if ((dirty & 0x80) === 0 || spawnTypeMask === 0) {
    return { dirty, calls, emblemCalls };
  }
  if ((dirty & 0x04) !== 0) {
    calls.push('send_zone_spawn_single');
    dirty &= 0xfb;
  }
  if ((dirty & 0x40) !== 0) {
    calls.push('send_change_vector_of_spawn');
    dirty &= 0xdf;
    dirty &= 0xbf;
  }
  if ((dirty & 0x20) !== 0) {
    calls.push('send_change_status');
    dirty &= 0xdf;
  }
  if ((dirty & 0x10) !== 0) {
    calls.push('send_look_change_of_spawn');
    dirty &= 0xef;
  }
  if ((dirty & 0x01) !== 0) {
    calls.push('send_playstatus_of_spawn');
    dirty &= 0xfe;
  }
  if ((dirty & 0x08) !== 0) {
    const hpTypeAllowed = [2, 4, 0x10, 0x16, 0x18].includes(spawnTypeMask);
    if (!spawnIsSessionActive && hpTypeAllowed) {
      calls.push('send_update_spawn_hp');
      dirty &= 0xf7;
    }
  }
  if ((dirty & 0x02) !== 0) {
    calls.push('send_update_spawn_transform');
    dirty &= 0xfd;
  }
  if (spawnTypeMask === 2 || spawnTypeMask === 0x16) {
    emblemCalls.push('get_guild_emblem_data');
    if (emblemId !== 0) {
      emblemCalls.push('is_set_gld_emblem_sent');
      if (!emblemSent) {
        emblemCalls.push('send_GuildEmblem');
        emblemCalls.push('gld_emblem_set_sent');
      }
    }
  }
  return { dirty, calls, emblemCalls, sessionIndex: 0x10 + spawnId - 1 };
}

function modelEnterZoneSync({
  sessionDirty = 0,
  overwriteDirty = true,
  spawnId,
  spawnTypeMask = 4,
  ...rest
}) {
  let dirty = overwriteDirty ? 0xff : sessionDirty;
  const sessionIndex = 0x10 + spawnId - 1;
  const synced = modelPerformSync({ sessionDirty: dirty, spawnId, spawnTypeMask, ...rest });
  dirty = synced.dirty & 0x7f;
  return { ...synced, dirty, sessionIndex };
}

function modelSendLookChange({ spawnId, activeWeapon, lookcodes, spawnTypeMask, targetResult = 0 }) {
  const allowed = [2, 4, 6, 8, 0x16, 0x18].includes(spawnTypeMask);
  if (!allowed) return { sent: false, reason: 'spawn-type-not-whitelisted' };
  const packet = buildPacket(0x30, 132);
  packet.writeUInt16LE(spawnId, 8);
  packet.writeUInt16LE(activeWeapon, 10);
  lookcodes.forEach((value, index) => packet.writeUInt32LE(value >>> 0, 12 + index * 4));
  return {
    sent: true,
    packetBytes: packet.length,
    packet,
    calls: targetResult === 0 ? ['DoLookChange', 'DoActiveWeapon'] : ['DoLookChange'],
    wireSlots: 32,
    clientRuntimeSlotsConfirmed: 22,
    unresolvedTailSlots: [22, 31],
  };
}

function modelNeighborLookchange({ spawnTypeMask, neighborTypeMask, neighborPresent, distance }) {
  const allowed = spawnTypeMask === 6 || spawnTypeMask === 8;
  if (!allowed || !neighborPresent || distance > 450) return { calls: [], neighborDirty: null };
  if (neighborTypeMask !== 2) return { calls: [], neighborDirty: null };
  return { calls: ['DoLookChange'], neighborDirty: 0xef, activeWeaponCall: false };
}

function modelSpawnChangeModspeed({
  spawnTypeMask,
  stateBaseSpeed,
  stateWeightByte,
  itemWeightMod,
  spawnB98,
  spawnA8,
  oldB50,
  helperReturn,
  sendParam,
  baseForRatio,
}) {
  const eligible =
    [2, 4, 0x16, 0x18].includes(spawnTypeMask) &&
    Number.isInteger(stateBaseSpeed) &&
    Number.isInteger(stateWeightByte) &&
    Number.isInteger(itemWeightMod) &&
    Number.isInteger(spawnB98) &&
    baseForRatio >= 0;
  if (!eligible) return { eligible: false, result: 0, calls: [] };
  const oldClamped = clamp(oldB50, 0, 255);
  const ratio = baseForRatio === 0 ? 100 : Math.floor(((baseForRatio - spawnA8) / baseForRatio) * 100);
  const ratioPercent = clamp(100 - ratio, 1, 100);
  const rawCandidate =
    spawnB98 + stateBaseSpeed + itemWeightMod + (helperReturn - 100);
  const clampedCandidate = clamp(rawCandidate, 0, 255);
  const changed = oldClamped !== clampedCandidate;
  const calls = changed && sendParam !== 0 ? ['DoChangeSpawnSpeed'] : [];
  return {
    eligible: true,
    oldClamped,
    rawCandidate,
    fieldB50Written: rawCandidate,
    clampedCandidate,
    sendParam,
    ratioPercent,
    changed,
    calls,
    result: calls.length ? 1 : 0,
  };
}

function modelDoUpActiveWeapon({ spawnActive, target, succeeds }) {
  if (spawnActive === target) {
    return { result: 0, writes1b4: false, spawnActive, dirtyLook: false };
  }
  if (!succeeds) {
    return { result: 0, writes1b4: false, spawnActive, dirtyLook: false };
  }
  return {
    result: 1,
    writes1b4: true,
    spawnActive: target,
    dirtyLook: true,
    downstreamCalls: [
      'spawn_adjust_hittype',
      'spawn_change_modspeed',
      'spawn_set_dirty_look',
    ],
  };
}

function modelMakeSpawnPlayerCleanup({
  spawnActive,
  guard1a0,
  helperResult,
  playerC00,
}) {
  const invokesHelper = spawnActive !== 0 && guard1a0 === 0;
  if (!invokesHelper) {
    return {
      invokesHelper: false,
      helperResult: 0,
      spawnActive,
      playerC00,
      callsHittype: false,
    };
  }
  if (helperResult === 0) {
    return {
      invokesHelper: true,
      helperResult,
      spawnActive,
      playerC00,
      callsHittype: false,
    };
  }
  return {
    invokesHelper: true,
    helperResult,
    spawnActive: 0,
    playerC00: 0,
    callsHittype: true,
  };
}

function fixtureEntities() {
  const entities = modelEntityTable();
  entities.set(1, {
    safeRead: true,
    typeMask: 4,
    dirty: 0,
    lookcode: Array.from({ length: 32 }, () => 0),
  });
  entities.set(2, {
    safeRead: true,
    typeMask: 4,
    dirty: 0,
    lookcode: Array.from({ length: 32 }, () => 0),
  });
  return entities;
}

const fixtureEntityTable = fixtureEntities();
const lookcodes30 = Array.from({ length: 32 }, (_entry, index) => 0x1000 + index);
const packet30 = buildPacket(0x30, 132);
packet30.writeUInt16LE(1, 8);
packet30.writeUInt16LE(2, 10);
lookcodes30.forEach((value, index) => packet30.writeUInt32LE(value, 12 + index * 4));
const fixture30Applied = modelClient0x30(packet30, fixtureEntityTable, 0);
assertEqual('fixture_30_applied', fixture30Applied.applied, true);
assertEqual('fixture_30_active_ignored', fixture30Applied.activeFieldIgnored, 2);
assertEqual('fixture_30_lookcode_first', fixture30Applied.lookcodes[0], 0x1000);
assertEqual('fixture_30_lookcode_last', fixture30Applied.lookcodes[31], 0x101f);
assertEqual('fixture_30_dirty', fixtureEntityTable.get(1).dirty, 0x10);
const fixture30SkippedBefore = JSON.stringify(fixtureEntityTable.get(1));
const fixture30Skipped = modelClient0x30(packet30, fixtureEntityTable, 8);
assertEqual('fixture_30_skip_applied', fixture30Skipped.applied, false);
assertEqual('fixture_30_skip_no_mutation', JSON.stringify(fixtureEntityTable.get(1)), fixture30SkippedBefore);

const packetAf = buildPacket(0xaf, 4);
packetAf.writeUInt16LE(1, 8);
packetAf.writeUInt16LE(2, 10);
const fixtureAf = modelClient0xaf(packetAf, fixtureEntityTable);
assertEqual('fixture_af_value', fixtureAf.activeWeapon108, 2);
assertDeepEqual('fixture_af_replayed_lookcodes', fixtureAf.lookcodesReplayed, lookcodes30);
assertEqual('fixture_af_dirty', fixtureEntityTable.get(1).dirty, 0x10);

function speedPacket(spawnId, rawSpeed) {
  const packet = buildPacket(0x58, 4);
  packet.writeUInt16LE(spawnId, 8);
  packet.writeInt16LE(rawSpeed, 10);
  return packet;
}
const fixture58 = {
  clamp255: modelClient0x58(speedPacket(1, 255), fixtureEntityTable),
  negative: modelClient0x58(speedPacket(1, -100), fixtureEntityTable),
  overflow: modelClient0x58(speedPacket(1, 32767), fixtureEntityTable),
  exact: modelClient0x58(speedPacket(1, 100), fixtureEntityTable),
  invalidZero: modelClient0x58(speedPacket(0, 100), fixtureEntityTable),
  invalidHigh: modelClient0x58(speedPacket(8001, 100), fixtureEntityTable),
};
assertDeepEqual('fixture_58_matrix', {
  clamp255: fixture58.clamp255.speed,
  negative: fixture58.negative.speed,
  overflow: fixture58.overflow.speed,
  exact: fixture58.exact.speed,
  invalidZero: fixture58.invalidZero.applied,
  invalidHigh: fixture58.invalidHigh.applied,
}, {
  clamp255: 2.55,
  negative: 0,
  overflow: 2.55,
  exact: 1,
  invalidZero: false,
  invalidHigh: false,
});

const packet83 = buildPacket(0x83, 16);
for (let index = 0; index < 16; index += 1) packet83[8 + index] = 0xa0 + index;
assertDeepEqual('fixture_83_default_ignore', modelClient0x83(packet83), {
  opcode: 0x83,
  target: '0x0045fa32',
  consumedPayloadBytes: 0,
  mutations: [],
});

const e92ZoneSpawnPacket = Buffer.from(e92ZoneSpawnRows[0].wireHex, 'hex');
const fixture1b1E92 = modelClient0x1b1(e92ZoneSpawnPacket, fixtureEntityTable);
assertEqual('fixture_1b1_e92_wire_bytes', e92ZoneSpawnPacket.length, 300);
assertEqual('fixture_1b1_e92_spawn_id', fixture1b1E92.spawnId, 2);
assertEqual('fixture_1b1_e92_active', fixture1b1E92.active, 0);
assertEqual('fixture_1b1_e92_speed', fixture1b1E92.speed, 0);
assertEqual('fixture_1b1_e92_lookcode_first', fixture1b1E92.lookcodeFirst, 6000);
assertEqual('fixture_1b1_e92_lookcode_last', fixture1b1E92.lookcodeLast, 6031);
assertEqual('fixture_1b1_e92_trailing', fixture1b1E92.trailingHex, '00000000');

const packet1b1 = buildPacket(0x1b1, 292);
packet1b1.writeUInt16LE(2, 8);
packet1b1.writeUInt16LE(2, 0xa0);
packet1b1.writeInt16LE(999, 0xa4);
for (let index = 0; index < 32; index += 1) {
  packet1b1.writeUInt32LE(0x3000 + index, 0xa8 + index * 4);
}
packet1b1.writeUInt32LE(0xfeedbeef, 0x128);
const fixture1b1Custom = modelClient0x1b1(packet1b1, fixtureEntityTable);
assertEqual('fixture_1b1_custom_speed_clamp', fixture1b1Custom.speed, 2.55);
assertEqual('fixture_1b1_custom_active', fixture1b1Custom.active, 2);
assertEqual('fixture_1b1_custom_lookcode_last', fixture1b1Custom.lookcodeLast, 0x301f);
assertEqual('fixture_1b1_custom_trailing_preserved', fixture1b1Custom.trailingHex, 'efbeedfe');

const fixture40e480 = {
  noPointer: model40e480({ spawnType: 3, threshold: 100, dirtyFlag10: 0x10, hasSpawnPointer: false }),
  type3Low: model40e480({ spawnType: 3, threshold: 999, dirtyFlag10: 0x10, hasSpawnPointer: true }),
  type3High: model40e480({ spawnType: 3, threshold: 1000, dirtyFlag10: 0x10, hasSpawnPointer: true }),
  type4LowDirty: model40e480({ spawnType: 4, threshold: 999, dirtyFlag10: 0x10, hasSpawnPointer: true }),
  type4LowClean: model40e480({ spawnType: 4, threshold: 999, dirtyFlag10: 0, hasSpawnPointer: true }),
  type4High: model40e480({ spawnType: 4, threshold: 1000, dirtyFlag10: 0x10, hasSpawnPointer: true }),
};
assertDeepEqual('fixture_40e480_matrix', fixture40e480, {
  noPointer: [],
  type3Low: ['0x004283a0', '0x00420730', '0x0042cc20', '0x0042fdc0'],
  type3High: ['0x004283a0'],
  type4LowDirty: ['0x004283a0', '0x004030e0'],
  type4LowClean: ['0x004283a0'],
  type4High: ['0x004283a0'],
});

const fixture40bef0 = {
  passesRenderBelow: model40bef0({ spawnPtr5b0: 1, dirty: 0x13, renderPtr5a8: 1, renderE34: 1, render1114: 4, renderE2a: 12 }),
  passesZeroE2a: model40bef0({ spawnPtr5b0: 1, dirty: 0x10, renderPtr5a8: 1, renderE34: 9, render1114: 4, renderE2a: 0 }),
  rejectsSentinelE34: model40bef0({ spawnPtr5b0: 1, dirty: 0x10, renderPtr5a8: 1, renderE34: -4, render1114: 4, renderE2a: 12 }),
  rejectsDirty: model40bef0({ spawnPtr5b0: 1, dirty: 0x00, renderPtr5a8: 1, renderE34: 1, render1114: 4, renderE2a: 0 }),
  rejectsPointer: model40bef0({ spawnPtr5b0: 1, dirty: 0x10, renderPtr5a8: 0, renderE34: 1, render1114: 4, renderE2a: 0 }),
};
assertDeepEqual('fixture_40bef0_matrix', {
  below: [fixture40bef0.passesRenderBelow.calls40e480, hex(fixture40bef0.passesRenderBelow.dirtyAfter, 2)],
  zeroE2a: [fixture40bef0.passesZeroE2a.calls40e480, hex(fixture40bef0.passesZeroE2a.dirtyAfter, 2)],
  sentinel: [fixture40bef0.rejectsSentinelE34.calls40e480, hex(fixture40bef0.rejectsSentinelE34.dirtyAfter, 2)],
  clean: [fixture40bef0.rejectsDirty.calls40e480, hex(fixture40bef0.rejectsDirty.dirtyAfter, 2)],
  noRenderPtr: [fixture40bef0.rejectsPointer.calls40e480, hex(fixture40bef0.rejectsPointer.dirtyAfter, 2)],
}, {
  below: [true, '0x03'],
  zeroE2a: [true, '0x00'],
  sentinel: [false, '0x10'],
  clean: [false, '0x00'],
  noRenderPtr: [false, '0x10'],
});

const dirtyTableOffset = (spawnId) => 0x10 + spawnId - 1;
assertEqual('dirty_offset_spawn1', dirtyTableOffset(1), 0x10);
assertEqual('dirty_offset_spawn2', dirtyTableOffset(2), 0x11);
assertEqual('dirty_offset_spawn8000', dirtyTableOffset(8000), 0x1f4f);

const fixturePerformSync = {
  fullType4: modelEnterZoneSync({ spawnId: 2, spawnTypeMask: 4, spawnIsSessionActive: false }),
  noGate: modelPerformSync({ sessionDirty: 0x7f, spawnId: 2, spawnTypeMask: 4 }),
  noSpawnType: modelPerformSync({ sessionDirty: 0xff, spawnId: 2, spawnTypeMask: 0 }),
  vectorClearsStatus: modelEnterZoneSync({
    spawnId: 2,
    spawnTypeMask: 4,
    sessionDirty: 0xe4,
    overwriteDirty: false,
  }),
  statusOnly: modelEnterZoneSync({
    spawnId: 2,
    spawnTypeMask: 4,
    sessionDirty: 0xa4,
    overwriteDirty: false,
  }),
  hpSkippedActive: modelEnterZoneSync({
    spawnId: 2,
    spawnTypeMask: 4,
    spawnIsSessionActive: true,
    sessionDirty: 0x88,
    overwriteDirty: false,
  }),
  emblemType2: modelEnterZoneSync({
    spawnId: 2,
    spawnTypeMask: 2,
    emblemId: 7,
    emblemSent: false,
    sessionDirty: 0x80,
    overwriteDirty: false,
  }),
  emblemAlreadySent: modelPerformSync({
    sessionDirty: 0x80,
    spawnId: 2,
    spawnTypeMask: 0x16,
    emblemId: 7,
    emblemSent: true,
  }),
};
assertDeepEqual('fixture_enter_sync_full', {
  calls: fixturePerformSync.fullType4.calls,
  dirty: hex(fixturePerformSync.fullType4.dirty, 2),
}, {
  calls: [
    'send_zone_spawn_single',
    'send_change_vector_of_spawn',
    'send_look_change_of_spawn',
    'send_playstatus_of_spawn',
    'send_update_spawn_hp',
    'send_update_spawn_transform',
  ],
  dirty: '0x00',
});
assertDeepEqual('fixture_sync_no_gate', {
  calls: fixturePerformSync.noGate.calls,
  dirty: hex(fixturePerformSync.noGate.dirty, 2),
}, { calls: [], dirty: '0x7f' });
assertDeepEqual('fixture_sync_no_spawn_type', {
  calls: fixturePerformSync.noSpawnType.calls,
  dirty: hex(fixturePerformSync.noSpawnType.dirty, 2),
}, { calls: [], dirty: '0xff' });
assertDeepEqual('fixture_sync_vector_clears_status', {
  calls: fixturePerformSync.vectorClearsStatus.calls,
  dirty: hex(fixturePerformSync.vectorClearsStatus.dirty, 2),
}, {
  calls: ['send_zone_spawn_single', 'send_change_vector_of_spawn'],
  dirty: '0x00',
});
assertDeepEqual('fixture_sync_status_only', {
  calls: fixturePerformSync.statusOnly.calls,
  dirty: hex(fixturePerformSync.statusOnly.dirty, 2),
}, {
  calls: ['send_zone_spawn_single', 'send_change_status'],
  dirty: '0x00',
});
assertDeepEqual('fixture_sync_hp_skipped_retains_bit', {
  calls: fixturePerformSync.hpSkippedActive.calls,
  dirty: hex(fixturePerformSync.hpSkippedActive.dirty, 2),
}, {
  calls: [],
  dirty: '0x08',
});
assertDeepEqual('fixture_sync_emblem', {
  calls: fixturePerformSync.emblemType2.calls,
  emblemCalls: fixturePerformSync.emblemType2.emblemCalls,
}, {
  calls: [],
  emblemCalls: [
    'get_guild_emblem_data',
    'is_set_gld_emblem_sent',
    'send_GuildEmblem',
    'gld_emblem_set_sent',
  ],
});
assertDeepEqual(
  'fixture_sync_emblem_already_sent',
  fixturePerformSync.emblemAlreadySent.emblemCalls,
  ['get_guild_emblem_data', 'is_set_gld_emblem_sent'],
);

const lookPayload = Array.from({ length: 32 }, (_entry, index) => 0x7000 + index);
const fixtureLookSend = modelSendLookChange({
  spawnId: 7,
  activeWeapon: 2,
  lookcodes: lookPayload,
  spawnTypeMask: 4,
});
assertEqual('fixture_send_look_bytes', fixtureLookSend.packetBytes, 140);
assertEqual('fixture_send_look_spawn_id', fixtureLookSend.packet.readUInt16LE(8), 7);
assertEqual('fixture_send_look_active', fixtureLookSend.packet.readUInt16LE(10), 2);
assertEqual('fixture_send_look_first', fixtureLookSend.packet.readUInt32LE(12), 0x7000);
assertEqual('fixture_send_look_last', fixtureLookSend.packet.readUInt32LE(136), 0x701f);
assertDeepEqual('fixture_send_look_order', fixtureLookSend.calls, ['DoLookChange', 'DoActiveWeapon']);
assertEqual(
  'fixture_send_look_reject_type3',
  modelSendLookChange({ spawnId: 7, activeWeapon: 2, lookcodes: lookPayload, spawnTypeMask: 3 }).sent,
  false,
);
assertDeepEqual(
  'fixture_send_look_skip_empty_lookup_still_do_look',
  modelSendLookChange({
    spawnId: 7,
    activeWeapon: 2,
    lookcodes: lookPayload,
    spawnTypeMask: 4,
    targetResult: 8,
  }).calls,
  ['DoLookChange'],
);

const fixtureNeighbor = {
  inside449: modelNeighborLookchange({ spawnTypeMask: 6, neighborTypeMask: 2, neighborPresent: true, distance: 449 }),
  outside451: modelNeighborLookchange({ spawnTypeMask: 6, neighborTypeMask: 2, neighborPresent: true, distance: 451 }),
  wrongSourceType: modelNeighborLookchange({ spawnTypeMask: 4, neighborTypeMask: 2, neighborPresent: true, distance: 10 }),
  wrongNeighborType: modelNeighborLookchange({ spawnTypeMask: 8, neighborTypeMask: 4, neighborPresent: true, distance: 10 }),
};
assertDeepEqual('fixture_neighbor_lookchange', fixtureNeighbor, {
  inside449: { calls: ['DoLookChange'], neighborDirty: 0xef, activeWeaponCall: false },
  outside451: { calls: [], neighborDirty: null },
  wrongSourceType: { calls: [], neighborDirty: null },
  wrongNeighborType: { calls: [], neighborDirty: null },
});

const fixtureActiveWeapon = {
  equal: modelDoUpActiveWeapon({ spawnActive: 1, target: 1, succeeds: true }),
  refused: modelDoUpActiveWeapon({ spawnActive: 0, target: 2, succeeds: false }),
  success: modelDoUpActiveWeapon({ spawnActive: 0, target: 2, succeeds: true }),
  cleanupSuccess: modelMakeSpawnPlayerCleanup({ spawnActive: 2, guard1a0: 0, helperResult: 1, playerC00: 2 }),
  cleanupFailure: modelMakeSpawnPlayerCleanup({ spawnActive: 2, guard1a0: 0, helperResult: 0, playerC00: 2 }),
  cleanupGuarded: modelMakeSpawnPlayerCleanup({ spawnActive: 2, guard1a0: 1, helperResult: 1, playerC00: 2 }),
};
assertDeepEqual('fixture_active_weapon_transition', {
  equal: [fixtureActiveWeapon.equal.result, fixtureActiveWeapon.equal.writes1b4],
  refused: [fixtureActiveWeapon.refused.result, fixtureActiveWeapon.refused.writes1b4],
  success: [
    fixtureActiveWeapon.success.result,
    fixtureActiveWeapon.success.writes1b4,
    fixtureActiveWeapon.success.spawnActive,
    fixtureActiveWeapon.success.downstreamCalls,
  ],
}, {
  equal: [0, false],
  refused: [0, false],
  success: [1, true, 2, ['spawn_adjust_hittype', 'spawn_change_modspeed', 'spawn_set_dirty_look']],
});
assertDeepEqual('fixture_make_spawn_player_cleanup', {
  success: fixtureActiveWeapon.cleanupSuccess,
  failure: fixtureActiveWeapon.cleanupFailure,
  guarded: fixtureActiveWeapon.cleanupGuarded,
}, {
  success: {
    invokesHelper: true,
    helperResult: 1,
    spawnActive: 0,
    playerC00: 0,
    callsHittype: true,
  },
  failure: {
    invokesHelper: true,
    helperResult: 0,
    spawnActive: 2,
    playerC00: 2,
    callsHittype: false,
  },
  guarded: {
    invokesHelper: false,
    helperResult: 0,
    spawnActive: 2,
    playerC00: 2,
    callsHittype: false,
  },
});

const fixtureModspeed = {
  highRaw: modelSpawnChangeModspeed({
    spawnTypeMask: 4,
    stateBaseSpeed: 100,
    stateWeightByte: 20,
    itemWeightMod: 20,
    spawnB98: 100,
    spawnA8: 0,
    oldB50: 200,
    helperReturn: 240,
    sendParam: 1,
    baseForRatio: 100,
  }),
  lowRaw: modelSpawnChangeModspeed({
    spawnTypeMask: 4,
    stateBaseSpeed: 0,
    stateWeightByte: 20,
    itemWeightMod: 0,
    spawnB98: 0,
    spawnA8: 100,
    oldB50: 200,
    helperReturn: 0,
    sendParam: 1,
    baseForRatio: 100,
  }),
  dryRun: modelSpawnChangeModspeed({
    spawnTypeMask: 4,
    stateBaseSpeed: 100,
    stateWeightByte: 20,
    itemWeightMod: 20,
    spawnB98: 100,
    spawnA8: 0,
    oldB50: 200,
    helperReturn: 240,
    sendParam: 0,
    baseForRatio: 100,
  }),
  equal: modelSpawnChangeModspeed({
    spawnTypeMask: 4,
    stateBaseSpeed: 100,
    stateWeightByte: 20,
    itemWeightMod: 20,
    spawnB98: 100,
    spawnA8: 0,
    oldB50: 255,
    helperReturn: 240,
    sendParam: 1,
    baseForRatio: 100,
  }),
  unsupportedType: modelSpawnChangeModspeed({
    spawnTypeMask: 3,
    stateBaseSpeed: 100,
    stateWeightByte: 20,
    itemWeightMod: 20,
    spawnB98: 100,
    spawnA8: 0,
    oldB50: 200,
    helperReturn: 240,
    sendParam: 1,
    baseForRatio: 100,
  }),
};
assertDeepEqual('fixture_modspeed_boundaries', {
  highRaw: [
    fixtureModspeed.highRaw.rawCandidate,
    fixtureModspeed.highRaw.fieldB50Written,
    fixtureModspeed.highRaw.clampedCandidate,
    fixtureModspeed.highRaw.calls,
    fixtureModspeed.highRaw.result,
  ],
  lowRaw: [
    fixtureModspeed.lowRaw.rawCandidate,
    fixtureModspeed.lowRaw.clampedCandidate,
    fixtureModspeed.lowRaw.calls,
    fixtureModspeed.lowRaw.result,
  ],
  dryRun: [fixtureModspeed.dryRun.rawCandidate, fixtureModspeed.dryRun.calls, fixtureModspeed.dryRun.result],
  equal: [fixtureModspeed.equal.rawCandidate, fixtureModspeed.equal.changed, fixtureModspeed.equal.result],
  unsupportedType: [fixtureModspeed.unsupportedType.eligible, fixtureModspeed.unsupportedType.calls],
}, {
  highRaw: [360, 360, 255, ['DoChangeSpawnSpeed'], 1],
  lowRaw: [-100, 0, ['DoChangeSpawnSpeed'], 1],
  dryRun: [360, [], 0],
  equal: [360, false, 0],
  unsupportedType: [false, []],
});

const modspeedBytes = zonedElf.readVirtual(0x080c20b8, 731);
assertEqual('modspeed_no_spawn_5a8_offset', modspeedBytes.indexOf(Buffer.from('a8050000', 'hex')), -1);
assertEqual('modspeed_spawn_a8_offset', modspeedBytes.indexOf(Buffer.from('a8000000', 'hex')), 0x080c222d - 0x080c20b8);
assertEqual('modspeed_spawn_b98_offset', modspeedBytes.indexOf(Buffer.from('980b0000', 'hex')), 0x080c22d7 - 0x080c20b8);
assertEqual('modspeed_spawn_b50_offsets', modspeedBytes.toString('hex').split('500b0000').length - 1, 2);
const modspeedHelperCall = expectServerCall(
  'modspeed_hp_run_speed_table',
  'spawn_change_modspeed',
  0x080c22bc,
  'get_hp_run_speed_table_value',
);
assertEqual('modspeed_helper_address', zonedElf.symbolsByName.get('get_hp_run_speed_table_value').address, 0x08121324);
assertEqual('modspeed_helper_size', zonedElf.symbolsByName.get('get_hp_run_speed_table_value').size, 65);

const evidenceGrades = Object.freeze({
  A: 'Direct binary bytes/call targets, exact canonical input identities, or deterministic extraction from canonical files.',
  B: 'Static control/data-flow contract plus deterministic synthetic fixtures; no live process execution.',
  C: 'Open residual or boundary that requires dynamic observation, alternate producer framing, or downstream runtime/Web coverage.',
});

const corrections = Object.freeze([
  {
    id: 'E100-C01',
    priorClaim: 'Client dispatcher targets are indexed directly by opcode-index without tag remapping.',
    correctedClaim: 'Each segment first maps opcode-index through a tag table; the tag selects a target-table entry.',
    evidence: ['client-dispatch:early', 'client-dispatch:low', 'client-dispatch:high'],
  },
  {
    id: 'E100-C02',
    priorClaim: '0x0083 appears to require further handler decompilation to explain its large payload.',
    correctedClaim: 'Client low-segment tag 126 maps 0x0083 to shared tail 0x0045fa32 (13 B epilogue), while server DoPlayerChangeWeapon is statically unreferenced.',
    evidence: ['client-dispatch:opcode83', 'e95:DoPlayerChangeWeapon', 'caller-scan:DoPlayerChangeWeapon'],
  },
  {
    id: 'E100-C03',
    priorClaim: 'The 0xf1 block hash was attributed to the 0x23 special case.',
    correctedClaim: '0x23 block at 0x0045c548 has SHA bfa58e...; 0xf1 block at 0x0045e5e7 has SHA 44f186....',
    evidence: ['client-block:special23', 'client-block:specialf1'],
  },
  {
    id: 'E100-C04',
    priorClaim: 'spawn_change_modspeed and dirty-look state share spawn+0x5a8.',
    correctedClaim: 'spawn_change_modspeed contains no spawn+0x5a8 offset; it reads spawn+0xa8, spawn+0xb50 and spawn+0xb98. spawn+0x5a8 belongs to client render/update gating.',
    evidence: ['server-span:spawn_change_modspeed', 'modspeed:no-a8050000', 'client:40bef0'],
  },
  {
    id: 'E100-C05',
    priorClaim: 'Reconnect dirty table is indexed directly by session+spawnId+0x10.',
    correctedClaim: 'Both producer and consumer compute spawnId-1 then add 0x10, i.e. session[0x10 + spawnId - 1].',
    evidence: ['anchor:enter_phase', 'server-span:spawn_set_dirty_all', 'server-span:perform_sync_spawn'],
  },
  {
    id: 'E100-C06',
    priorClaim: 'Dirty bit 0x80 directly sends send_zone_spawn_single.',
    correctedClaim: '0x80 gates perform_sync_spawn; bit 0x04 sends send_zone_spawn_single. Bit 0x40 clears both 0x40 and 0x20 before the status test.',
    evidence: ['server-span:perform_sync_spawn', 'fixture:enter-sync'],
  },
  {
    id: 'E100-C07',
    priorClaim: 'take_helditem_equip calls itemid_to_lookcode at 0x080ce301.',
    correctedClaim: 'The first itemid_to_lookcode call is at 0x080ce2e1; 0x080ce303 is the following spawn_set_dirty_look call.',
    evidence: ['server-call:take_held_lookcode_a', 'server-call:take_held_dirty_a'],
  },
  {
    id: 'E100-C08',
    priorClaim: 'spawn_change_modspeed clamps the candidate before writing spawn+0xb50.',
    correctedClaim: 'Static order writes the unclamped candidate to spawn+0xb50 at 0x080c22ea, then clamps a local copy to [0,255] from 0x080c2318 for comparison and DoChangeSpawnSpeed.',
    evidence: ['server-span:spawn_change_modspeed', 'fixture:modspeed'],
  },
]);

const findings = [
  {
    id: 'E100-F01',
    title: 'Canonical input and dependency identities',
    grade: 'A',
    statement:
      'The verifier pins zoned ELF32, client PE32, lookcode.txt, gayax-content.json, and 15 E85/E86/E92/E95/E97 dependencies by exact byte length and SHA-256 before parsing.',
    evidence: ['primary-inputs', 'dependency-inputs'],
  },
  {
    id: 'E100-F02',
    title: 'Lookcode and equipment look catalog coverage',
    grade: 'A',
    statement:
      'lookcode.txt has 95 CRLF-separated lines with no final newline (22 comments, 73 records, 9 slots, max 0x3c0dc000); content has 11,761 item definitions, 9,168 equipment-mask items, mask union 0x3f7eff, and full/equipment non-zero look-field counts fixed in evidence.',
    evidence: ['lookcode', 'content-look-counts'],
  },
  {
    id: 'E100-F03',
    title: 'Server equipment-to-look dirty chain',
    grade: 'A',
    statement:
      'take_helditem_equip has two itemid_to_lookcode -> spawn_set_dirty_look pairs (0x080ce2e1/0x080ce303 and 0x080ce443/0x080ce465); autoequip_iteminstance has the same pair at 0x080cc006/0x080cc028; player_wear_equip_item includes multiple wear/strip calls and spawn_change_modspeed at 0x080d26b0.',
    evidence: ['server-call:equipment-chain', 'server-spans:player_wear_equip_item'],
  },
  {
    id: 'E100-F04',
    title: 'Enter-zone dirty snapshot indexing and clearing',
    grade: 'A',
    statement:
      'process_UpEnterZone calls spawn_set_dirty_all, writes 0xff to session[(spawnId-1)+0x10], calls perform_sync_spawn, then clears local byte with &0x7f; spawn_set_dirty_all itself writes 0x7f and spawn_set_dirty_look ORs 0x10.',
    evidence: ['server-call:enter_dirty_all', 'server-call:enter_sync_spawn', 'anchor:enter_phase', 'anchor:enter_clear80'],
  },
  {
    id: 'E100-F05',
    title: 'perform_sync_spawn dispatch, ordering, and coupling',
    grade: 'A',
    statement:
      'After 0x80 and spawn-type gates, bits 0x04/0x40/0x20/0x10/0x01/0x08/0x02 map to zone-spawn-single/vector/status/look/playstatus/HP/transform. A 0x40 vector send clears both 0x40 and 0x20, so 0x20 status is skipped when both bits were set; an ineligible or session-active HP send leaves bit 0x08 set.',
    evidence: ['server-span:perform_sync_spawn', 'fixture:enter-sync', 'fixture:vector-clears-status'],
  },
  {
    id: 'E100-F06',
    title: 'Guild-emblem reconciliation on spawn types 2 and 0x16',
    grade: 'B',
    statement:
      'When the initial sync gates pass for spawn type 2 or 0x16, perform_sync_spawn queries get_guild_emblem_data, checks is_set_gld_emblem_sent, conditionally sends send_GuildEmblem, and records gld_emblem_set_sent.',
    evidence: ['server-calls:emblem', 'fixture:emblem'],
  },
  {
    id: 'E100-F07',
    title: '0x0030 and 0x00af server wire contracts',
    grade: 'A',
    statement:
      'DoLookChange constructs 0x0030 as 140 B wire (132 B payload) with spawnId at wire+8, activeWeapon at wire+10, and 128 B lookcode at wire+12; DoActiveWeapon constructs 0x00af as 12 B wire (4 B payload: spawnId + activeWeapon).',
    evidence: ['e95:0x0030', 'e95:0x00af', 'server-span:send_look_change_of_spawn'],
  },
  {
    id: 'E100-F08',
    title: 'Modspeed composition and clamp divergence',
    grade: 'A',
    statement:
      'spawn_change_modspeed accepts types {2,4,0x16,0x18}, reads state speed/weight fields plus spawn+0xa8, spawn+0xb50 and spawn+0xb98, writes the unclamped candidate to spawn+0xb50, then clamps a local copy to [0,255] and sends DoChangeSpawnSpeed only on change with param2 != 0.',
    evidence: ['server-span:spawn_change_modspeed', 'modspeed-offsets', 'fixture:modspeed'],
    boundary: 'Exact semantics of helpers 0x0808e40c and get_hp_run_speed_table_value@0x08121324 and consumers of an out-of-range stored value remain residual.',
  },
  {
    id: 'E100-F09',
    title: 'Active-weapon success and cleanup path',
    grade: 'A',
    statement:
      'spawn_change_active_weapon has exactly two callers: DoUpActiveWeapon at 0x080b6bbb and make_spawn_player at 0x08089991. DoUpActiveWeapon writes wire+0xa to spawn+0x1b4 only on nonzero helper result and then recalculates stats/speed and marks dirty look; make_spawn_player clears player+0xc00 and spawn+0x1b4 only when the guarded helper returns nonzero.',
    evidence: ['caller-scan:spawn_change_active_weapon', 'server-call:active-upgrade', 'server-call:make-player-helper'],
  },
  {
    id: 'E100-F10',
    title: 'Look-change versus neighbor look-change difference',
    grade: 'A',
    statement:
      'send_look_change_of_spawn whitelists {2,4,6,8,0x16,0x18}, emits 0x0030 and invokes DoLookChange then DoActiveWeapon. send_spawn_lookchange only accepts types {6,8}, marks dirty look, obtains a neighbor via get_neighbor_spawn(spawn,450.0), and for a type-2 neighbor clears its dirty-look bit and invokes only DoLookChange.',
    evidence: ['server-span:send_look_change_of_spawn', 'server-span:send_spawn_lookchange', 'fixture:look-send', 'fixture:neighbor'],
  },
  {
    id: 'E100-F11',
    title: 'Client three-segment dispatch table closure',
    grade: 'A',
    statement:
      'FUN_0045c380 uses special cases 0x23/0xf1/0xa06c and three opcode ranges with tag-table indirection: 0x30 -> index 4/tag 1/0x45c73f, 0xaf -> 131/88/0x45c6bd, 0x58 -> 44/25/0x45cea5, 0x83 -> 87/126/0x45fa32, and 0x1b1 -> 191/118/0x45f1fc.',
    evidence: ['client-dispatch', 'client-spans'],
  },
  {
    id: 'E100-F12',
    title: 'Client 0x0030 and 0x00af state updates',
    grade: 'A',
    statement:
      'FUN_0044a900 validates spawnId via FUN_00411cf0(spawnId,0), skips lookcode copy only on result 8, and passes wire+0xc to FUN_0040e440; activeWeapon at wire+0xa is not applied by this path. 0x00af writes activeWeapon to entity+0x108 and replays the existing entity lookcodes through FUN_0040e440; both paths set dirty bit 0x10 at entity+0x5a0.',
    evidence: ['client-block:handler30', 'client-block:handleraf', 'client-span:FUN_0040e440', 'fixture:30', 'fixture:af'],
  },
  {
    id: 'E100-F13',
    title: 'Client 0x0058 and 0x01b1 appearance/speed application',
    grade: 'A',
    statement:
      '0x0058 validates spawnId 1..8000 and type-nonzero, converts signed wire+0xa with *0.01 and clamp [0,2.55], and writes entity+id*0x5d0+0x190. 0x01b1 applies active at wire+0xa0, speed at wire+0xa4 with the same clamp, and 32 lookcodes at wire+0xa8; E92 synthetic sequence 18 reproduces 300 B with lookcodes 6000..6031 and four trailing zero bytes.',
    evidence: ['client-block:handler58', 'client-block:handler1b1', 'client-span:FUN_00446ec0', 'e92-zone-spawn', 'fixture:58', 'fixture:1b1'],
  },
  {
    id: 'E100-F14',
    title: 'Client look-refresh and render gate chain',
    grade: 'A',
    statement:
      'FUN_0040bef0 passes only when entity+0x5b0, entity+0x5a0 bit 0x10, and entity+0x5a8 are present and render+0xe34 is neither -4.0 nor >= render+0x1114 or render+0xe2a is zero; it calls FUN_0040e480 and clears dirty bit 0x10. FUN_0040e480 branches type-3 below threshold 1000 to 420730/42cc20/42fdc0 and non-type-3 below 1000 with dirty bit 0x10 to 4030e0.',
    evidence: ['client-span:FUN_0040bef0', 'client-span:FUN_0040e480', 'fixture:40bef0', 'fixture:40e480'],
  },
  {
    id: 'E100-F15',
    title: '0x0083 is opaque on both static sides',
    grade: 'B',
    statement:
      'Server DoPlayerChangeWeapon is 141 B, 24 B wire/16 B payload, has zero raw .text E8/E9 callers, and E95 lists it as unreferenced. Client 0x0083 maps through tag 126 to the 13 B shared epilogue 0x0045fa32 and consumes no payload. The static standard path therefore supplies no 0x83 payload semantics.',
    evidence: ['caller-scan:DoPlayerChangeWeapon', 'e95:0x0083', 'client-dispatch:opcode83'],
    boundary: 'Does not exclude a runtime/reflection/indirect producer or an alternate client framing path.',
  },
  {
    id: 'E100-F16',
    title: 'Wire 32-slot layer versus 22 client runtime slots',
    grade: 'B',
    statement:
      'Server 0x0030/0x01b1 and client FUN_0040e440 preserve the full 32x u32=128 B wire layer; current client runtime evidence confirms 22 slots, leaving indices 22..31 handling and color/preset composition open.',
    evidence: ['wire-widths', 'client-span:FUN_0040e440', 'content-look-counts'],
  },
  {
    id: 'E100-F17',
    title: 'Reconnect reuse and E92 fixture boundary',
    grade: 'B',
    statement:
      'E97 pins active-zone recovery/reconnect cadence, while E92 is syntheticOnly/liveCapture=false with 34 frames, zero replay failures, exactly one 0x01b1 at sequence 18, and no 0x0130/0x00af/0x0058/0x0083 rows. This closes static handoff shape, not live reconnection ordering.',
    evidence: ['e92-evidence', 'e97-evidence'],
  },
  {
    id: 'E100-F18',
    title: 'Targeted prior-claim corrections',
    grade: 'A',
    statement:
      'Eight prior ambiguities were corrected and byte-anchored: tag indirection, 0x83 default tail, 0x23/0xf1 block identity, server speed vs client +0x5a8 separation, dirty indexing, sync bit roles, take_helditem call site, and modspeed clamp/write order.',
    evidence: ['corrections'],
  },
];

const residuals = [
  {
    id: 'E100-R01',
    grade: 'C',
    title: '0x0083 producer/consumer closure',
    boundary: 'Static server caller scan is empty and standard client dispatcher maps 0x83 to the shared epilogue.',
    impact: 'Do not claim dynamic impossibility or that no alternate/non-standard producer exists.',
    closeCondition: 'Inspect indirect references, live capture or runtime trace, and any alternate client dispatch path for 0x83.',
  },
  {
    id: 'E100-R02',
    grade: 'C',
    title: 'Client runtime lookcode indices 22..31',
    boundary: 'Wire copy is 32 u32 and entity+0x10c stores 128 B; current client runtime slot evidence stops at 22.',
    impact: 'Exact visual effect of the final ten lookcode entries and slot-to-render binding remains open.',
    closeCondition: 'Trace all client consumers of entity+0x10c..+0x18b and map each slot to renderer state.',
  },
  {
    id: 'E100-R03',
    grade: 'C',
    title: 'Color, preset, and 9-slot lookcode composition',
    boundary: 'lookcode.txt exposes 9 slots with decimal masks; catalog counts are pinned, but runtime composition/priority is not executed.',
    impact: 'Exact color/palette output for multi-slot equipment combinations is not 1:1 closed.',
    closeCondition: 'Sample representative multi-slot lookcode records through client renderer and compare decoded fields.',
  },
  {
    id: 'E100-R04',
    grade: 'C',
    title: 'Downstream FUN_0040e480 handlers',
    boundary: 'Call targets 420730, 42cc20, 42fdc0, and 4030e0 are byte-verified but their visual/audio semantics are outside E100.',
    impact: 'Appearance dirty refresh dispatch is known; final character/equipment presentation is not.',
    closeCondition: 'Reverse each downstream handler and anchor renderer outputs or runtime screenshots.',
  },
  {
    id: 'E100-R05',
    grade: 'C',
    title: 'Render eligibility sources',
    boundary: '40bef0 checks render+0xe34, +0x1114, +0xe2a and entity+0x5a8; producer state transitions are not fully modeled.',
    impact: 'When dirty look is deferred versus consumed depends on renderer state not yet exhaustively traced.',
    closeCondition: 'Trace writers of entity+0x5a8 and render+0xe2a/e34/1114 across scene lifecycle.',
  },
  {
    id: 'E100-R06',
    grade: 'C',
    title: 'Skipped HP bit persistence after enter-zone clear',
    boundary: 'perform_sync_spawn does not clear 0x08 when HP eligibility fails, then process_UpEnterZone clears 0x80.',
    impact: 'A later perform_sync_spawn call without a newly set 0x80 gate will not retry the retained 0x08 bit.',
    closeCondition: 'Verify reconnect/session code that re-arms 0x80 or keeps a separate retry mechanism.',
  },
  {
    id: 'E100-R07',
    grade: 'C',
    title: 'spawn_change_active_weapon equipment-group prerequisites',
    boundary: 'Caller/return/cleanup sites and success contract are anchored; internal state transitions across all gear groups are not re-audited line-by-line.',
    impact: 'Edge equipment combinations may return 0 or 1 differently than the synthetic transition model.',
    closeCondition: 'Build exhaustive per-type active-weapon/equipment matrix against zoned state machine.',
  },
  {
    id: 'E100-R08',
    grade: 'C',
    title: 'Modspeed helpers and stored/wire divergence',
    boundary: 'Field reads, raw write order, clamp local copy, and DoChangeSpawnSpeed call are static; helper 0x0808e40c and get_hp_run_speed_table_value@0x08121324 plus field consumers are not fully symbolic.',
    impact: 'Out-of-range raw values can persist in spawn+0xb50 while only the clamped local is transmitted.',
    closeCondition: 'Evaluate helper math for all types/weights and observe consumer behavior after out-of-range storage.',
  },
  {
    id: 'E100-R09',
    grade: 'C',
    title: 'Guild-emblem reconciliation persistence',
    boundary: 'The four-call emblem stage is anchored, but gld_emblem_set_sent cache lifetime and reconnect reset are outside scope.',
    impact: 'Emblem resend/suppression across repeated syncs is timing-dependent until tested.',
    closeCondition: 'Trace session/guild-emblem sent-state allocation and reset paths under reconnect.',
  },
  {
    id: 'E100-R10',
    grade: 'C',
    title: 'No live capture or running-process validation',
    boundary: 'All E100 evidence is static ELF32/PE32, canonical data extraction, and synthetic fixtures; E92 is explicitly synthetic.',
    impact: 'Online ordering, packet bursts, threading, renderer timing, and runtime memory faults are not claimed.',
    closeCondition: 'Capture sanitized live client/server traces around reconnect, equipment swap, and look refresh.',
  },
  {
    id: 'E100-R11',
    grade: 'C',
    title: 'Web/UI consumption and one-to-one completion',
    boundary: 'No Web consumer, online server execution, or rendered visual parity is included.',
    impact: 'E100 remains B-partial and cannot be labeled A-closed or 1:1.',
    closeCondition: 'Implement and verify Web projection/renderer contract, then perform runtime acceptance.',
  },
];

const statusProposals = [
  {
    routeId: 'RR-16-U04',
    moduleId: 'RR-16',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale:
      '外观/重连状态主链已有 canonical binary spans、dispatch table、dirty/sync 状态机和确定性 fixtures；动态 0x83、22/32 槽后半部、渲染消费与在线验证仍开放。',
    residualIds: ['E100-R01', 'E100-R02', 'E100-R04', 'E100-R05', 'E100-R06', 'E100-R10', 'E100-R11'],
  },
  {
    routeId: 'RR-12-U07',
    moduleId: 'RR-12',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale:
      '装备/lookcode/content 数据口径、装备脏链、activeWeapon/速度/0x1b1 重连归一化与客户端刷新门控已锁定；视觉合成、下游 handler 语义与实机闭环仍开放。',
    residualIds: ['E100-R02', 'E100-R03', 'E100-R04', 'E100-R07', 'E100-R08', 'E100-R10', 'E100-R11'],
  },
];

const targetAcceptance = [
  {
    requirement: 'Canonical inputs and dependencies pinned by exact bytes/SHA-256',
    status: 'met-static',
    evidence: ['E100-F01'],
  },
  {
    requirement: 'Appearance/active-weapon/speed/reconnect static chain and synthetic state machine verified',
    status: 'met-partial',
    evidence: ['E100-F03', 'E100-F04', 'E100-F05', 'E100-F07', 'E100-F08', 'E100-F09', 'E100-F10', 'E100-F11', 'E100-F12', 'E100-F13', 'E100-F14'],
  },
  {
    requirement: '0x83 dual-side semantics closed',
    status: 'open-residual',
    evidence: ['E100-F15', 'E100-R01'],
  },
  {
    requirement: 'Live capture, Web consumer, and 1:1 visual parity closed',
    status: 'not-attempted',
    evidence: ['E100-R10', 'E100-R11'],
  },
];

const implementationRequirements = [
  'Treat wire 0x0030/0x01b1 lookcode layer as 32 little-endian u32 entries (128 B) and keep server activeWeapon at wire+0x0a distinct from lookcode start wire+0x0c.',
  'Implement client 0x0058 speed conversion as signed i16 * 0.01 clamped to [0, 2.55].',
  'Index reconnect dirty bytes as 0x10 + spawnId - 1, arm snapshot with 0xff, gate perform_sync_spawn on 0x80 and nonzero spawn type, then clear 0x80 after sync.',
  'Preserve perform_sync_spawn order and masks, including 0x40 clearing bits 0x40 and 0x20 together.',
  'Apply spawn_change_modspeed raw-vs-clamped behavior intentionally and document whether product code should retain or fix divergence.',
  'Keep 0x0083 default-ignore behavior explicit until a producer/consumer capture closes E100-R01.',
  'Do not claim A-closed, live verification, or 1:1 from E100.',
];

const readonlyBoundary = {
  staticOnly: true,
  syntheticFixtures: true,
  runtimeClaim: false,
  liveCapture: false,
  originalImagesResourcesUntouched: true,
  productRuntimeModified: false,
  sharedIndexesCsvMarkdownModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    'Verifier only reads canonical binaries/content/dependencies and writes the E100 output directory; report writing is separate. Issue #47 is referenced for tracking only.',
};

const scriptText = fs.readFileSync(scriptPath, 'utf8');
const scriptManifest = {
  path: scriptRelativePath,
  bytes: byteLength(scriptText),
  lines: lineCount(scriptText),
  sha256: sha256(scriptText),
};

function publicIdentity(entry) {
  return {
    id: entry.id,
    role: entry.role,
    path: entry.path,
    bytes: entry.bytes,
    sha256: entry.sha256,
  };
}

const schemaDocument = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: SCHEMA_DOCUMENT_ID,
  title: 'Gayax E100 appearance and reconnect-state evidence',
  description:
    'Deterministic evidence bundle for E100 static appearance/reconnect contracts; synthetic fixtures only, no live runtime claim.',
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
    'schemaSha256',
    'inputArtifacts',
    'binaryEvidence',
    'dispatchEvidence',
    'dependencyChecks',
    'dataCatalog',
    'syntheticFixtures',
    'corrections',
    'findings',
    'residuals',
    'statusProposals',
    'targetAcceptance',
    'implementationRequirements',
    'readonlyBoundary',
    'assertions',
    'summary',
  ],
  properties: {
    schema: { const: SCHEMA_ID },
    schemaVersion: { const: SCHEMA_VERSION },
    evidenceId: { const: 'E100' },
    issue: { const: '#47' },
    round: {
      type: 'object',
      required: ['date', 'index', 'evidenceId', 'issue', 'primaryRoute', 'associatedRoute', 'status', 'chain'],
      additionalProperties: false,
      properties: {
        date: { const: '2026-12-18' },
        index: { const: 49 },
        evidenceId: { const: 'E100' },
        issue: { const: '#47' },
        primaryRoute: { const: 'RR-16-U04' },
        associatedRoute: { const: 'RR-12-U07' },
        status: { const: 'B-partial' },
        chain: { const: 'A-B static chain' },
      },
    },
    routes: {
      type: 'object',
      required: ['primary', 'associated'],
      additionalProperties: false,
      properties: {
        primary: { const: ['RR-16-U04'] },
        associated: { const: ['RR-12-U07'] },
      },
    },
    status: { const: 'B-partial' },
    scope: { type: 'object' },
    evidenceGrades: { type: 'object' },
    scriptManifest: { $ref: '#/$defs/artifact' },
    schemaSha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
    inputArtifacts: {
      type: 'object',
      required: ['primary', 'dependencies'],
      additionalProperties: false,
      properties: {
        primary: { type: 'array', items: { $ref: '#/$defs/input' } },
        dependencies: { type: 'array', items: { $ref: '#/$defs/input' } },
      },
    },
    binaryEvidence: { type: 'object' },
    dispatchEvidence: { type: 'object' },
    dependencyChecks: { type: 'object' },
    dataCatalog: { type: 'object' },
    syntheticFixtures: { type: 'object' },
    corrections: { type: 'array', items: { $ref: '#/$defs/correction' } },
    findings: { type: 'array', items: { $ref: '#/$defs/finding' } },
    residuals: { type: 'array', items: { $ref: '#/$defs/residual' } },
    statusProposals: { type: 'array', items: { $ref: '#/$defs/statusProposal' } },
    targetAcceptance: { type: 'array', items: { type: 'object' } },
    implementationRequirements: { type: 'array', items: { type: 'string' } },
    readonlyBoundary: { type: 'object' },
    assertions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'passed', 'detail'],
        properties: {
          id: { type: 'string' },
          passed: { const: true },
          detail: { type: 'string' },
        },
      },
    },
    summary: {
      type: 'object',
      required: ['total', 'passed', 'failed', 'findings', 'residuals', 'statusProposals'],
    },
  },
  $defs: {
    artifact: {
      type: 'object',
      additionalProperties: false,
      required: ['path', 'bytes', 'lines', 'sha256'],
      properties: {
        path: { type: 'string' },
        bytes: { type: 'integer', minimum: 1 },
        lines: { type: 'integer', minimum: 1 },
        sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
      },
    },
    input: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'role', 'path', 'bytes', 'sha256'],
      properties: {
        id: { type: 'string' },
        role: { type: 'string' },
        path: { type: 'string' },
        bytes: { type: 'integer', minimum: 1 },
        sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
      },
    },
    correction: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'priorClaim', 'correctedClaim', 'evidence'],
      properties: {
        id: { type: 'string' },
        priorClaim: { type: 'string' },
        correctedClaim: { type: 'string' },
        evidence: { type: 'array', items: { type: 'string' } },
      },
    },
    finding: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'title', 'grade', 'statement', 'evidence'],
      properties: {
        id: { type: 'string' },
        title: { type: 'string' },
        grade: { enum: ['A', 'B', 'C'] },
        statement: { type: 'string' },
        evidence: { type: 'array', items: { type: 'string' } },
        boundary: { type: 'string' },
      },
    },
    residual: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'grade', 'title', 'boundary', 'impact', 'closeCondition'],
      properties: {
        id: { type: 'string' },
        grade: { enum: ['A', 'B', 'C'] },
        title: { type: 'string' },
        boundary: { type: 'string' },
        impact: { type: 'string' },
        closeCondition: { type: 'string' },
      },
    },
    statusProposal: {
      type: 'object',
      additionalProperties: false,
      required: ['routeId', 'moduleId', 'currentStatus', 'proposedStatus', 'proposalOnly', 'rationale', 'residualIds'],
      properties: {
        routeId: { type: 'string' },
        moduleId: { type: 'string' },
        currentStatus: { const: 'C-lead' },
        proposedStatus: { const: 'B-partial' },
        proposalOnly: { const: true },
        rationale: { type: 'string' },
        residualIds: { type: 'array', items: { type: 'string' } },
      },
    },
  },
};

const schemaText = stableJson(schemaDocument);
const schemaSha256 = sha256(schemaText);

const packetContract = Object.fromEntries(
  Object.entries(packetWidths).map(([opcode, entry]) => [opcode, entry]),
);

const contractDocument = {
  schemaVersion: SCHEMA_VERSION,
  contractId: 'gayax-e100-appearance-state-contract-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND,
  routes: ROUTES,
  status: ROUND.status,
  claimBoundary:
    'Static A-B chain plus deterministic synthetic fixtures only; 0x83 dynamic closure, slots 22..31, renderer downstream, live capture, Web consumption, and 1:1 visual parity remain open.',
  wireContracts: {
    framing: {
      magic: 0xb38c,
      headerBytes: 8,
      payloadOffset: 8,
      declaredLengthRule: 'declaredLength = 4 + payloadBytes; wireBytes = 8 + payloadBytes',
      serviceLengthRange: [4, 504],
    },
    packets: packetContract,
  },
  serverStateContract: {
    dirtyIndex: 'session + 0x10 + (spawnId - 1)',
    spawnSetDirtyAll: 'write 0x7f',
    spawnSetDirtyLook: 'dirty |= 0x10',
    enterZoneSnapshot: ['spawn_set_dirty_all', 'session[index]=0xff', 'perform_sync_spawn', 'session[index]&=0x7f'],
    performSyncGate: ['dirty & 0x80 != 0', 'spawn.typeMask & 0xfffe != 0'],
    performSyncBits: [
      { bit: '0x04', action: 'send_zone_spawn_single', clear: '0x04' },
      { bit: '0x40', action: 'send_change_vector_of_spawn', clear: '0x40|0x20' },
      { bit: '0x20', action: 'send_change_status', clear: '0x20' },
      { bit: '0x10', action: 'send_look_change_of_spawn', clear: '0x10' },
      { bit: '0x01', action: 'send_playstatus_of_spawn', clear: '0x01' },
      { bit: '0x08', action: 'send_update_spawn_hp (conditional)', clear: '0x08 only when sent' },
      { bit: '0x02', action: 'send_update_spawn_transform', clear: '0x02' },
    ],
    emblemStage: ['get_guild_emblem_data', 'is_set_gld_emblem_sent', 'send_GuildEmblem', 'gld_emblem_set_sent'],
    lookChangeWhitelist: [2, 4, 6, 8, 0x16, 0x18],
    neighborLookChange: {
      sourceTypes: [6, 8],
      radius: 450,
      neighborTypes: [2],
      calls: ['DoLookChange'],
    },
    activeWeapon: {
      callers: ['make_spawn_player@0x08089991', 'DoUpActiveWeapon@0x080b6bbb'],
      successfulWrite: 'spawn+0x1b4 = wire+0x0a',
      makeSpawnPlayerCleanup:
        'if spawn+0x1b4!=0 && spawn+0x1a0==0 && helper!=0: player+0xc00=0, spawn+0x1b4=0, spawn_adjust_hittype',
    },
    modspeed: {
      eligibleTypes: [2, 4, 0x16, 0x18],
      fieldsRead: ['state+0xf3c0/0x98 or state+0x3c/0x3f', 'spawn+0xa8', 'spawn+0xb50', 'spawn+0xb98'],
      rawWrite: 'spawn+0xb50 gets unclamped candidate at 0x080c22ea',
      wireClamp: '[0,255] local copy at 0x080c2318..0x080c233f',
      sendPredicate: 'oldClamped != newClamped && param2 != 0',
    },
    equipmentDirtyChain: [
      'take_helditem_equip: itemid_to_lookcode -> spawn_set_dirty_look',
      'autoequip_iteminstance: itemid_to_lookcode -> spawn_set_dirty_look',
      'player_wear_equip_item: wear/strip helpers -> stats/speed refresh',
    ],
  },
  clientStateContract: {
    dispatch: 'FUN_0045c380 via tag tables and shared default 0x0045fa32',
    handler30: {
      validate: 'FUN_00411cf0(spawnId,0); result==8 skips FUN_0040e440',
      lookcode: '32 u32 from wire+0x0c',
      active: 'wire+0x0a ignored in this handler',
      dirty: 'entity+0x5a0 |= 0x10',
    },
    handleraf: {
      active: 'wire+0x0a -> entity+0x108',
      lookcode: 'replay existing entity+0x10c through FUN_0040e440',
      dirty: 'entity+0x5a0 |= 0x10',
    },
    handler58: {
      validation: 'spawnId in 1..8000 and entity typeMask != 0',
      speed: 'signed i16 wire+0x0a * 0.01 clamp [0,2.55] -> entity+id*0x5d0+0x190',
    },
    handler83: {
      target: '0x0045fa32',
      consumedPayloadBytes: 0,
      staticState: 'default-ignore / opaque',
    },
    handler1b1: {
      active: 'wire+0xa0',
      speed: 'signed i16 wire+0xa4 * 0.01 clamp [0,2.55]',
      lookcode: '32 u32 wire+0xa8..wire+0x127',
      trailing: 'wire+0x128..wire+0x12b',
    },
    refreshGate: {
      checks: ['entity+0x5b0!=0', 'entity+0x5a0 & 0x10', 'entity+0x5a8!=0', '(render+0xe34!=-4.0 && render+0xe34<render+0x1114) || render+0xe2a==0'],
      onPass: ['FUN_0040e480', 'entity+0x5a0 &= 0xef'],
    },
  },
  sourceEvidence: {
    script: scriptRelativePath,
    schema: `${outputDirectoryRelative}/schema.json`,
    evidence: `${outputDirectoryRelative}/evidence.json`,
    residuals: `${outputDirectoryRelative}/residuals.json`,
  },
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
  statusProposals: statusProposals.length,
};

const binaryEvidence = {
  zoned: {
    bytes: primary.zoned.bytes,
    sha256: primary.zoned.sha256,
    textSection: {
      address: hex(zonedElf.textSection.address),
      fileOffset: hex(zonedElf.textSection.fileOffset),
      size: zonedElf.textSection.size,
      sha256: sha256(
        zonedElf.buffer.subarray(
          zonedElf.textSection.fileOffset,
          zonedElf.textSection.fileOffset + zonedElf.textSection.size,
        ),
      ),
    },
    symbolCount: zonedElf.symbols.length,
    spans: serverSpanEvidence,
    callAnchors: [...serverCallAnchors, modspeedHelperCall],
    byteAnchors: serverByteAnchors,
    callerScan,
    modspeedOffsets: {
      a8Offsets: ['0x080c222d'],
      b98Offsets: ['0x080c22d7'],
      b50Offsets: ['0x080c21ec', '0x080c22ec'],
      spawn5a8PatternAbsent: true,
    },
  },
  client: {
    bytes: primary.client.bytes,
    sha256: primary.client.sha256,
    imageBase: hex(clientPe.imageBase),
    sections: clientPe.sections,
    spans: clientSpans,
    blocks: clientBlocks.map(({ bytes, ...entry }) => ({
      ...entry,
      first16Hex: bytes.subarray(0, 16).toString('hex'),
    })),
    callAnchors: clientCallAnchors,
  },
};

const dispatchEvidence = {
  entry: '0x0045c380',
  structure: 'special cases 0x23/0xf1/0xa06c; early 0x04..0x1e; low 0x2c..0xf0; high 0xf2..0x1c2',
  sharedDefault: '0x0045fa32',
  segments: Object.fromEntries(
    Object.entries(dispatchSegments).map(([name, segment]) => [
      name,
      {
        opcodeRange: segment.opcodeRange,
        targetTable: segment.targetTable,
        tagTable: segment.tagTable,
        firstTargets: segment.targets.slice(0, 8).map((value) => hex(value)),
        defaultTargetIndexes: segment.targets
          .map((value, index) => (value === 0x0045fa32 ? index : -1))
          .filter((index) => index >= 0),
      },
    ]),
  ),
  cases: Object.fromEntries(
    Object.entries(dispatchCases).map(([name, value]) => [
      name,
      {
        ...value,
        ...(value.target !== undefined ? { target: hex(value.target) } : {}),
      },
    ]),
  ),
  opcode83Boundary: {
    tag: 126,
    target: '0x0045fa32',
    targetBytes: 13,
    consumedPayloadBytes: 0,
    serverConstructor: {
      symbol: 'DoPlayerChangeWeapon',
      wireBytes: 24,
      payloadBytes: 16,
      directCallerCount: 0,
      referencedByE95: false,
    },
  },
};

const dependencyChecks = {
  e85: {
    zonedRegistered: e85Registry.processes.zoned.coverage.registeredOpcodes,
    opcode805d: e85ActiveRows[0],
  },
  e86: {
    round: e86Framing.round,
    framing: e86Framing.framing,
  },
  e92: {
    round: e92Replay.round,
    syntheticOnly: e92SessionLines[0].syntheticOnly,
    liveCapture: e92SessionLines[0].liveCapture,
    sessionTotalFrames: e92Replay.session.totalFrames,
    sessionFailures: e92Replay.session.failures,
    jsonlLines: e92SessionLines.length,
    zoneSpawnSequence: e92ZoneSpawnRows[0].sequence,
    zoneSpawnOpcodesAbsent: ['0x0030', '0x00af', '0x0058', '0x0083'],
  },
  e95: {
    constructorSummary: e95Evidence.constructorSummary,
    handlerSummary: e95Evidence.handlerSummary,
    mainchainSummary: e95Evidence.mainchainSummary,
    keyConstructors: Object.fromEntries(
      Object.entries(constructors).map(([key, entry]) => [
        key,
        {
          symbol: entry.symbol,
          opcode: entry.opcode,
          wireTotalBytes: entry.wireTotalBytes,
          payloadBytes: entry.payloadBytes,
          referenced: entry.referenced,
          directCallerSites: entry.directCallerSites,
          spanSha256: entry.spanSha256,
        },
      ]),
    ),
  },
  e97: {
    round: e97Evidence.round,
    status: e97Evidence.status,
    reconnect: e97Evidence.zonedActiveLifecycle.reconnect,
  },
};

const dataCatalog = {
  lookcode: {
    rawLatin1Bytes: primary.lookcode.bytes,
    sha256: primary.lookcode.sha256,
    crlfCount: lookcodeCrlfCount,
    splitLineCount: lookcodeLines.length,
    trailingNewline: false,
    commentCount: lookcodeComments.length,
    recordCount: lookcodeRecords.length,
    slots: lookcodeSlots,
    maxHex: hex(lookcodeMax),
    secondColumnEncoding: 'decimal',
    sample: lookcodeRecords.slice(0, 5),
  },
  content: {
    itemDefinitionCount: itemDefinitions.length,
    equipmentSlotMaskNonZero: equipmentItems.length,
    slotNumberNonZero: nonZeroSlotNumberItems.length,
    equipmentSlotMaskUnionHex: hex(equipmentMaskUnion, 6),
    equipmentSlotMaskMissingBits: [8, 15],
    allNonZeroLookCounts: allLookCounts,
    equipmentNonZeroLookCounts: equipmentLookCounts,
    lookFields,
  },
};

const syntheticFixtures = {
  client30: {
    applied: fixture30Applied,
    skippedOnLookup8: fixture30Skipped,
    dirty: fixtureEntityTable.get(1).dirty,
  },
  clientAf: fixtureAf,
  client58: fixture58,
  client83: modelClient0x83(packet83),
  client1b1: {
    e92Sequence18: fixture1b1E92,
    custom: fixture1b1Custom,
  },
  client40e480: fixture40e480,
  client40bef0: fixture40bef0,
  serverPerformSync: {
    fullType4: fixturePerformSync.fullType4,
    noGate: fixturePerformSync.noGate,
    noSpawnType: fixturePerformSync.noSpawnType,
    vectorClearsStatus: fixturePerformSync.vectorClearsStatus,
    statusOnly: fixturePerformSync.statusOnly,
    hpSkippedActive: fixturePerformSync.hpSkippedActive,
    emblemType2: fixturePerformSync.emblemType2,
    emblemAlreadySent: fixturePerformSync.emblemAlreadySent,
    dirtyTableOffset: {
      spawn1: 0x10,
      spawn2: 0x11,
      spawn8000: 0x1f4f,
    },
  },
  serverSendLookChange: {
    packetBytes: fixtureLookSend.packetBytes,
    packetHex: fixtureLookSend.packet.toString('hex'),
    calls: fixtureLookSend.calls,
    wireSlots: fixtureLookSend.wireSlots,
    clientRuntimeSlotsConfirmed: fixtureLookSend.clientRuntimeSlotsConfirmed,
    unresolvedTailSlots: fixtureLookSend.unresolvedTailSlots,
  },
  serverNeighborLookchange: fixtureNeighbor,
  activeWeapon: {
    doUp: fixtureActiveWeapon,
  },
  modspeed: fixtureModspeed,
};

const evidence = {
  schema: SCHEMA_ID,
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND,
  routes: ROUTES,
  status: ROUND.status,
  scope: {
    issues: ['#47'],
    primaryRoutes: ROUTES.primary,
    associatedRoutes: ROUTES.associated,
    chain: ROUND.chain,
    mode:
      'read-only local ELF32/PE32, canonical data extraction, existing dependency verification, and deterministic synthetic state-machine fixtures',
    included: [
      'server equipment/look dirty chain and 0x40e440-adjacent state handoff',
      'enter-zone dirty snapshot, perform_sync_spawn bit matrix, guild-emblem stage',
      '0x0030/0x00af/0x0058/0x0083/0x01b1 server/client wire and state contracts',
      'active-weapon transition, neighbor look-change, and modspeed clamp/order',
      'client FUN_0045c380 dispatch tables, lookcopy, speed clamp, refresh gate',
      'lookcode.txt and gayax-content.json look-field catalog counts',
    ],
    excluded: [
      'live process execution, live packet capture, MySQL/network access',
      'renderer pixel parity, downstream 0x40e480 visual/audio semantics, Web consumer',
      'claim of A-closed or 1:1 completion',
    ],
  },
  evidenceGrades,
  scriptManifest,
  schemaSha256,
  inputArtifacts: {
    primary: Object.values(primary).map(publicIdentity),
    dependencies: Object.values(dependencies).map(publicIdentity),
  },
  binaryEvidence,
  dispatchEvidence,
  dependencyChecks,
  dataCatalog,
  syntheticFixtures,
  corrections,
  findings,
  residuals,
  statusProposals,
  targetAcceptance,
  implementationRequirements,
  readonlyBoundary,
  assertions,
  summary: assertionSummary,
};

const residualsDocument = {
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND,
  routes: ROUTES,
  status: ROUND.status,
  statusProposals,
  residuals,
  closingRule:
    'Do not upgrade beyond B-partial until E100-R01 through E100-R11 are closed with static anchors plus runtime/Web acceptance as applicable.',
  readonlyBoundary,
};

const contractText = stableJson(contractDocument);
const evidenceText = stableJson(evidence);
const residualsText = stableJson(residualsDocument);

const contractManifest = {
  path: `${outputDirectoryRelative}/contract.json`,
  bytes: byteLength(contractText),
  lines: lineCount(contractText),
  sha256: sha256(contractText),
};
const evidenceManifest = {
  path: `${outputDirectoryRelative}/evidence.json`,
  bytes: byteLength(evidenceText),
  lines: lineCount(evidenceText),
  sha256: sha256(evidenceText),
};
const residualsManifest = {
  path: `${outputDirectoryRelative}/residuals.json`,
  bytes: byteLength(residualsText),
  lines: lineCount(residualsText),
  sha256: sha256(residualsText),
};
const schemaManifest = {
  path: `${outputDirectoryRelative}/schema.json`,
  bytes: byteLength(schemaText),
  lines: lineCount(schemaText),
  sha256: schemaSha256,
};

const manifest = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e100-appearance-state-manifest-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND,
  routes: ROUTES,
  status: ROUND.status,
  generatedBy: scriptRelativePath,
  script: scriptManifest,
  schema: schemaManifest,
  contract: contractManifest,
  evidence: evidenceManifest,
  residuals: residualsManifest,
  expectedFiles: [
    'contract.json',
    'evidence.json',
    'manifest.json',
    'residuals.json',
    'schema.json',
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
const manifestManifest = {
  path: `${outputDirectoryRelative}/manifest.json`,
  bytes: byteLength(manifestText),
  lines: lineCount(manifestText),
  sha256: sha256(manifestText),
};

const outputTexts = {
  'contract.json': contractText,
  'evidence.json': evidenceText,
  'manifest.json': manifestText,
  'residuals.json': residualsText,
  'schema.json': schemaText,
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
    fs.writeFileSync(path.join(outputDirectory, fileName), serializedOutputs[fileName].buffer);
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
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND,
  routes: ROUTES,
  status: ROUND.status,
  assertions: assertionSummary,
  readback: {
    checked: outputNames.length,
    matched: outputNames.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    schema: schemaManifest,
    contract: contractManifest,
    evidence: evidenceManifest,
    residuals: residualsManifest,
    manifest: manifestManifest,
  },
  findings: findings.length,
  residuals: residuals.length,
  statusProposals: statusProposals.length,
  targetAcceptance: targetAcceptance.length,
  implementationRequirements: implementationRequirements.length,
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

if (
  assertionSummary.failed > 0 ||
  readbackMismatches.length > 0 ||
  unexpectedEntries.length > 0
) {
  process.exitCode = 1;
}
