import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e86-framing';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const framingPath = path.join(outputDirectory, 'framing.json');
const schemaPath = path.join(outputDirectory, 'schema.json');
const evidencePath = path.join(outputDirectory, 'evidence.json');
const tempServerRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');

const assertions = [];

function recordAssertion(id, passed, detail) {
  assertions.push({ id, passed: Boolean(passed), detail });
}

function assert(id, condition, detail) {
  const passed = Boolean(condition);
  recordAssertion(id, passed, detail);
  if (!passed) {
    throw new Error(`${id}: ${detail}`);
  }
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function utf8(buffer) {
  return buffer.toString('utf8');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function byteLength(value) {
  return Buffer.byteLength(value);
}

function u16le(value) {
  return Buffer.from([value & 0xff, (value >>> 8) & 0xff]);
}

function u32le(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value >>> 0, 0);
  return buffer;
}

const binarySpecs = [
  {
    id: 'accountd',
    kind: 'elf',
    logicalPath: 'server/home/accountd/account/zoned/accountd',
    envPath: 'GAYAX_E86_ACCOUNTD_PATH',
    defaultPath: path.join(tempServerRoot, 'accountd', 'account', 'zoned', 'accountd'),
    bytes: 745_234,
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  },
  {
    id: 'gamed',
    kind: 'elf',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    envPath: 'GAYAX_E86_GAMED_PATH',
    defaultPath: path.join(tempServerRoot, 'game', 'newworld', 'zoned', 'gamed'),
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'zoned',
    kind: 'elf',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    envPath: 'GAYAX_E86_ZONED_PATH',
    defaultPath: path.join(tempServerRoot, 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'accountd_mux',
    kind: 'elf',
    logicalPath: 'server/home/accountd/account/mux/mux',
    envPath: 'GAYAX_E86_ACCOUNTD_MUX_PATH',
    defaultPath: path.join(tempServerRoot, 'accountd', 'account', 'mux', 'mux'),
    bytes: 523_511,
    sha256: '0902d080bb0b9299d13abba34d9b188cc9662576cd0c0f9981f91c1f7d6e4773',
  },
  {
    id: 'game_mux',
    kind: 'elf',
    logicalPath: 'server/home/game/newworld/mux/mux',
    envPath: 'GAYAX_E86_GAME_MUX_PATH',
    defaultPath: path.join(tempServerRoot, 'game', 'newworld', 'mux', 'mux'),
    bytes: 523_543,
    sha256: 'e2d6f9e622822825d6a6d02a59e5e3891a9fdac7d54b6a2fb8116899d52a5e66',
  },
  {
    id: 'mux2',
    kind: 'elf',
    logicalPath: 'server/home/accountd/account/mux/mux2',
    envPath: 'GAYAX_E86_MUX2_PATH',
    defaultPath: path.join(tempServerRoot, 'accountd', 'account', 'mux', 'mux2'),
    bytes: 508_930,
    sha256: 'ca5e105b13350f940d47491f5fb3e98b85138f8b3e2bb96f804b27f2b25f76a7',
  },
  {
    id: 'netd',
    kind: 'elf',
    logicalPath: 'server/home/accountd/account/mux/netd',
    envPath: 'GAYAX_E86_NETD_PATH',
    defaultPath: path.join(tempServerRoot, 'accountd', 'account', 'mux', 'netd'),
    bytes: 502_010,
    sha256: 'ea94199385967d2be37ffd8d1e3b3afaa8ca9e6bd7fa27b98d568a65f7c6681b',
  },
  {
    id: 'accountd_netd2',
    kind: 'elf',
    logicalPath: 'server/home/accountd/account/mux/netd2',
    envPath: 'GAYAX_E86_ACCOUNTD_NETD2_PATH',
    defaultPath: path.join(tempServerRoot, 'accountd', 'account', 'mux', 'netd2'),
    bytes: 520_552,
    sha256: 'ea437442379523d10b3a71c6bee9e76d09af9e34f02e58bd69d4fe40c2f7736a',
  },
  {
    id: 'game_netd2',
    kind: 'elf',
    logicalPath: 'server/home/game/newworld/mux/netd2',
    envPath: 'GAYAX_E86_GAME_NETD2_PATH',
    defaultPath: path.join(tempServerRoot, 'game', 'newworld', 'mux', 'netd2'),
    bytes: 520_584,
    sha256: '2c3c6dd5ae8b6c26a3092772c4d6e0d4eb3ae1924f1c4b8173e44dc87f3a9751',
  },
  {
    id: 'client_bin',
    kind: 'pe',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    envPath: 'GAYAX_E86_CLIENT_PATH',
    defaultPath: path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
];

const scriptSpecs = [
  {
    id: 'account_start',
    logicalPath: 'server/home/accountd/account/zoned/start',
    relativePath: 'accountd/account/zoned/start',
    bytes: 511,
    sha256: '221a3b0857e8fc999e64bff1d2ee22c19007525b1ed1fe110d94742e1143cad9',
  },
  {
    id: 'account_start_mux2',
    logicalPath: 'server/home/accountd/account/zoned/start_mux2',
    relativePath: 'accountd/account/zoned/start_mux2',
    bytes: 537,
    sha256: 'ef9c8eefac0dab1abe91dc0ee9b6b36bfcfe55e5ce55120d8aad655d7f957edb',
  },
  {
    id: 'game_start',
    logicalPath: 'server/home/game/newworld/zoned/start',
    relativePath: 'game/newworld/zoned/start',
    bytes: 803,
    sha256: '7fabf0d033acd2b81ea3c5796ace6166b7482af9b282a340a808ac76696595bf',
  },
  {
    id: 'game_start_mux',
    logicalPath: 'server/home/game/newworld/zoned/start_mux',
    relativePath: 'game/newworld/zoned/start_mux',
    bytes: 335,
    sha256: '70d0fafe5efcb62602b41b8c0bf0f5dd3f47395946517d4cd049edb3ea819792',
  },
  {
    id: 'game_start_zoned',
    logicalPath: 'server/home/game/newworld/zoned/start_zoned',
    relativePath: 'game/newworld/zoned/start_zoned',
    bytes: 895,
    sha256: 'af7a48dce030f65aef2e273f289610e15d8f6d67766cd3f524d8efc818803a81',
  },
  {
    id: 'game_start_netd',
    logicalPath: 'server/home/game/newworld/zoned/start_netd',
    relativePath: 'game/newworld/zoned/start_netd',
    bytes: 556,
    sha256: '416ec4a73b696ed89df8de55790236517921744fdf46548b0ec4345ecc3ffc3d',
  },
];

function loadInputs() {
  const binaries = new Map();
  const scripts = new Map();
  for (const spec of binarySpecs) {
    const inputPath = process.env[spec.envPath] || spec.defaultPath;
    assert(`${spec.id}_exists`, fs.existsSync(inputPath), `input missing: ${inputPath}`);
    const data = fs.readFileSync(inputPath);
    assert(`${spec.id}_bytes`, data.length === spec.bytes, `${data.length} == ${spec.bytes}`);
    assert(`${spec.id}_sha256`, sha256(data) === spec.sha256, spec.sha256);
    binaries.set(spec.id, { ...spec, inputPath, data });
  }
  for (const spec of scriptSpecs) {
    const inputPath = path.join(tempServerRoot, spec.relativePath);
    assert(`${spec.id}_exists`, fs.existsSync(inputPath), `script missing: ${inputPath}`);
    const data = fs.readFileSync(inputPath);
    assert(`${spec.id}_bytes`, data.length === spec.bytes, `${data.length} == ${spec.bytes}`);
    assert(`${spec.id}_sha256`, sha256(data) === spec.sha256, spec.sha256);
    scripts.set(spec.id, { ...spec, inputPath, data });
  }
  return { binaries, scripts };
}

function parseElf(buffer, id) {
  assert(`${id}_elf_magic`, buffer.subarray(0, 4).toString('hex') === '7f454c46', 'ELF magic');
  assert(`${id}_elf32_le`, buffer.readUInt8(4) === 1 && buffer.readUInt8(5) === 1, 'ELF32 LE');
  assert(`${id}_elf_x86`, buffer.readUInt16LE(18) === 3, 'EM_386');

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
      offset: buffer.readUInt32LE(offset + 4),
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
      address: buffer.readUInt32LE(offset + 12),
      offset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }

  const sectionNameTable = sections[sectionNameIndex];
  const readCString = (baseOffset, stringOffset) => {
    const start = baseOffset + stringOffset;
    const end = buffer.indexOf(0, start);
    return utf8(buffer.subarray(start, end));
  };
  for (const section of sections) {
    section.name = readCString(sectionNameTable.offset, section.nameOffset);
  }

  const symbolTable = sections.find((section) => section.name === '.symtab');
  const symbolStringTable = sections[symbolTable.link];
  const symbols = new Map();
  for (let offset = symbolTable.offset; offset < symbolTable.offset + symbolTable.size; offset += symbolTable.entrySize) {
    const nameOffset = buffer.readUInt32LE(offset);
    const name = readCString(symbolStringTable.offset, nameOffset);
    const info = buffer.readUInt8(offset + 12);
    const symbol = {
      name,
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      type: info & 0x0f,
      sectionIndex: buffer.readUInt16LE(offset + 14),
    };
    if (name && symbol.type === 2 && symbol.value >= 0x0804_8000) {
      symbols.set(name, symbol);
    }
  }

  const virtualToOffset = (address) => {
    const segment = segments.find(
      (candidate) =>
        address >= candidate.virtualAddress && address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.offset + (address - segment.virtualAddress) : -1;
  };
  const readVirtual = (address, size) => {
    const offset = virtualToOffset(address);
    if (offset < 0 || offset + size > buffer.length) {
      throw new Error(`${id}: virtual address ${hex(address)} is outside file-backed segments`);
    }
    return buffer.subarray(offset, offset + size);
  };
  return { id, buffer, segments, sections, symbols, virtualToOffset, readVirtual };
}

function parsePe(buffer, id) {
  assert(`${id}_pe_mz`, buffer.subarray(0, 2).toString('ascii') === 'MZ', 'MZ header');
  const peOffset = buffer.readUInt32LE(0x3c);
  assert(`${id}_pe_signature`, buffer.subarray(peOffset, peOffset + 4).toString('hex') === '50450000', 'PE signature');
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTable = optionalHeader + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTable + index * 40;
    const name = buffer.subarray(offset, offset + 8).toString('ascii').replace(/\0+$/u, '');
    sections.push({
      name,
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  assert(`${id}_pe_i386`, machine === 0x014c, `${hex(machine, 4)} == 0x014c`);
  assert(`${id}_pe_image_base`, imageBase === 0x0040_0000, `${hex(imageBase)} == 0x00400000`);
  const readVirtual = (address, size) => {
    const rva = address - imageBase;
    const section = sections.find(
      (candidate) =>
        rva >= candidate.virtualAddress &&
        rva < candidate.virtualAddress + Math.max(candidate.virtualSize, candidate.rawSize),
    );
    if (!section) throw new Error(`${id}: RVA ${hex(rva)} is outside PE sections`);
    const offset = section.rawOffset + (rva - section.virtualAddress);
    assert(`${id}_pe_section_bounds_${hex(address)}`, offset + size <= buffer.length, `${hex(address)} + ${size}`);
    return buffer.subarray(offset, offset + size);
  };
  return { id, buffer, imageBase, sections, readVirtual };
}

function anchorChecks(binaries, client) {
  const elfAnchors = [
    ['accountd_get_add_pos_stride', 'accountd', 0x0804_f2f3, '8b500489d0c1e00301d0d1e001d08d14c50000000029c28d04950000000003450883c00c89c0'],
    ['accountd_input_magic', 'accountd', 0x0804_efbe, '668178048cb3'],
    ['accountd_input_min_length', 'accountd', 0x0804_efd0, '6683780603'],
    ['accountd_input_max_length', 'accountd', 0x0804_efe1, '66817806f801'],
    ['accountd_output_iov_length', 'accountd', 0x0804_f17a, '0fb7400683c008'],
    ['gamed_input_magic', 'gamed', 0x0804_ecc6, '668178048cb3'],
    ['gamed_input_min_length', 'gamed', 0x0804_ecd8, '6683780603'],
    ['gamed_input_max_length', 'gamed', 0x0804_ece9, '66817806f801'],
    ['gamed_output_iov_length', 'gamed', 0x0804_ee86, '0fb7400683c008'],
    ['zoned_get_add_pos_stride', 'zoned', 0x0806_7a3f, '8b500489d0c1e00301d0d1e001d08d14c50000000029c28d04950000000003450883c00c89c0'],
    ['zoned_input_magic', 'zoned', 0x0806_6fb2, '668178048cb3'],
    ['zoned_input_min_length', 'zoned', 0x0806_6fc4, '6683780603'],
    ['zoned_input_max_length', 'zoned', 0x0806_6fd5, '66817806f801'],
    ['zoned_output_iov_length', 'zoned', 0x0806_78be, '0fb7400683c008'],
    ['old_mux_negative_route_broadcast', 'accountd_mux', 0x0804_8986, '85c00f898600000025ffffff7f'],
    ['old_mux_error_header', 'accountd_mux', 0x0804_8a61, '8cb366c78424a60000000c0066c78424a8000000288066c78424aa0000000000c78424ac00000000000000'],
    ['mux2_error_header', 'mux2', 0x0804_8c4d, '8cb366c78424b60000000c0066c78424b8000000288066c78424ba0000000000c78424bc00000000000000'],
    ['mux2_child_route_or_fd', 'mux2', 0x0804_906d, '8b060b87201c0b088906'],
    ['accountd_mux_is_valid_504', 'accountd_mux', 0x0804_a0d0, '8b5424040fb7420605fcff0000663df40177'],
    ['game_mux_is_valid_504', 'game_mux', 0x0804_a0e0, '8b5424040fb7420605fcff0000663df40177'],
    ['mux2_is_valid_504', 'mux2', 0x0804_9f60, '8b5424040fb7420605fcff0000663df40177'],
    ['accountd_netd2_is_valid_504', 'accountd_netd2', 0x0804_c5c0, '8b5424040fb7420605fcff0000663df40177'],
    ['game_netd2_is_valid_504', 'game_netd2', 0x0804_c5f0, '8b5424040fb7420605fcff0000663df40177'],
    ['old_netd_is_valid_506', 'netd', 0x0804_93e0, '8b5424040fb7420605feff0000663df80177'],
    ['mux_is_avail_508', 'accountd_mux', 0x0804_b141, '0fb70105fcff0000663df80177'],
    ['mux2_is_avail_508', 'mux2', 0x0804_aef1, '0fb70105fcff0000663df80177'],
    ['accountd_netd2_is_avail_508', 'accountd_netd2', 0x0804_c281, '0fb70105fcff0000663df80177'],
    ['netd_handshake_loop', 'accountd_netd2', 0x0804_b151, '83ff7b7eca'],
    ['netd2_handshake_sentinel', 'accountd_netd2', 0x0804_b156, '8b44241c359457360089442418'],
    ['netd2_handshake_queue_step', 'accountd_netd2', 0x0804_b18b, '83e880398218460b087d1a'],
    ['netd2_prng', 'accountd_netd2', 0x0804_bddc, '69c01df3010029c169c9a741000069d2140b000089c829d085c07f0505ffffff7f'],
    ['netd2_encrypt_key_base', 'accountd_netd2', 0x0804_cc2a, '1c8558480b0889fac1fa028d04950000000029c7'],
    ['netd2_encrypt_xor_loop', 'accountd_netd2', 0x0804_cc43, '8b0133038901'],
    ['netd2_burst_opcode_header', 'accountd_netd2', 0x0804_a140, '0fb74608663b8244460b08'],
    ['netd2_burst_length_header', 'accountd_netd2', 0x0804_a151, '0fb74606663b8242460b08'],
    ['netd2_burst_opcode_8024', 'accountd_netd2', 0x0804_a166, '3d24800000'],
    ['netd2_burst_opcode_8023', 'accountd_netd2', 0x0804_a16d, '3d23800000'],
    ['netd2_burst_opcode_8007', 'accountd_netd2', 0x0804_a174, '3d07800000'],
    ['netd2_burst_opcode_8002', 'accountd_netd2', 0x0804_a186, '3d02800000'],
    ['netd2_burst_opcode_8004', 'accountd_netd2', 0x0804_a18d, '3d04800000'],
    ['netd2_burst_opcode_801d', 'accountd_netd2', 0x0804_a1a0, '3d1d800000'],
    ['netd2_burst_opcode_8022', 'accountd_netd2', 0x0804_a1ab, '3d22800000'],
    ['netd2_burst_opcode_8065', 'accountd_netd2', 0x0804_a1c0, '3d65800000'],
    ['netd2_burst_opcode_8032', 'accountd_netd2', 0x0804_a1ce, '3d32800000'],
    ['netd2_burst_opcode_8060', 'accountd_netd2', 0x0804_a1d5, '3d60800000'],
    ['netd2_burst_opcode_8301', 'accountd_netd2', 0x0804_a1e1, '3d01830000'],
    ['netd2_burst_opcode_a014', 'accountd_netd2', 0x0804_a1e8, '3d14a00000'],
    ['netd2_burst_500ms_threshold', 'accountd_netd2', 0x0804_a330, '817c240420a10700'],
    ['netd2_burst_payload_compare', 'accountd_netd2', 0x0804_a33e, '83c60c83c70cfc39c9f3a6'],
  ];
  const anchors = [];
  for (const [id, binaryId, address, pattern] of elfAnchors) {
    const parsed = binaries.get(binaryId);
    const size = byteLength(Buffer.from(pattern, 'hex'));
    const actual = parsed.readVirtual(address, size).toString('hex');
    assert(id, actual === pattern, `${hex(address)} ${actual} == ${pattern}`);
    anchors.push({ id, binary: binaryId, address: hex(address), byteLength: size, pattern });
  }

  const peAnchors = [
    ['client_handshake_recv_peek_recv', 0x0049_dab7, '8b4d288b3530e666006a0268800000008d4424185051ffd63d80000000'],
    ['client_seed_sentinel_check', 0x0049_daff, '8b4424188b8c248c00000033c881f994573600'],
    ['client_prng_loop', 0x0049_db3d, '8945488dbc2490000000bb800000008b4d4833d28bc1be1df30100f7f6'],
    ['client_key_copy_flag', 0x0049_dbaf, '8d7d50c64545018bad5002000085ed'],
    ['client_recv_decrypt_header', 0x0049_dc6f, '33c03d000200007d0d8a4c2850300c304083f8047cec'],
    ['client_recv_decrypt_remainder', 0x0049_dd52, '8a4c2854308c2860060000403bc67ce9'],
    ['client_send_xor_start', 0x0049_d8b4, '3d000200007d0c8a4c3050300c38403bc37ced'],
    ['client_send_xor_restore', 0x0049_d8fe, '3d000200007d0c8a543050301438403bc37ced'],
  ];
  for (const [id, address, pattern] of peAnchors) {
    const size = byteLength(Buffer.from(pattern, 'hex'));
    const actual = client.readVirtual(address, size).toString('hex');
    assert(id, actual === pattern, `${hex(address)} ${actual} == ${pattern}`);
    anchors.push({ id, binary: 'client_bin', address: hex(address), byteLength: size, pattern });
  }
  return anchors;
}

function directCallReferences(binary, targetAddress) {
  const references = [];
  for (let offset = 0; offset + 5 <= binary.buffer.length; offset += 1) {
    if (binary.buffer[offset] !== 0xe8) continue;
    const relative = binary.buffer.readInt32LE(offset + 1);
    const virtualAddress = (binary.segments[0].virtualAddress + offset) >>> 0;
    if (((virtualAddress + 5 + relative) >>> 0) === targetAddress) {
      references.push(virtualAddress);
    }
  }
  return references;
}

const constructorSpecs = {
  accountd: [
    ['DoValidateLogin', 0x0033, 0x54],
    ['DoLoginBoard', 0xa010, 0x1f8],
    ['DoEndOfLoginBoard', 0xa011, 0x6],
    ['DoServerList99', 0x1b4, 0x136],
    ['DoEndOfServerList', 0x0035, 0x1f8],
  ],
  gamed: [
    ['DoZoneStatus', 0xa002, 0x130],
    ['DoServerAttribute', 0xa028, 0xc],
    ['DoMsgNoArg', 0xa024, 0x10],
    ['DoMoveServer', 0xa09a, 0x24],
  ],
  zoned: [
    ['DoCharList', 0x0036, 0xec],
    ['DoCharList2', 0x00fa, 0xd8],
    ['DoEndOfCharList', 0x0037, 0xc],
    ['DoErrCharList', 0x003b, 0xc],
    ['DoCreateChar', 0x0038, 0x10],
    ['DoDeleteChar', 0x0039, 0x10],
    ['DoZoneInfo', 0x003a, 0xc],
    ['DoEnterZone', 0x0004, 0x48],
    ['DoTimeOfDay', 0x0057, 0xc],
    ['DoPlayerProfile', 0x0134, 0x190],
    ['DoPlayerContainer', 0x003e, 0x10a],
    ['DoPlayerShortcut', 0x004e, 0x90],
    ['DoCharacterBaseStatus', 0xa017, 0x10],
    ['DoUpdateSkillPointExp', 0x00a6, 0x18],
    ['DoNotifySelfLevelUp', 0x012c, 0xc4],
    ['DoChangeVector', 0x0007, 0x20],
    ['DoZoneSpawn2', 0x0125, 0xe4],
    ['DoZoneSpawn3', 0x00fb, 0x128],
    ['DoZoneSpawn98', 0x01b1, 0x128],
    ['DoZoneSpawn', 0x0005, 0xec],
    ['DoBattleActionHead', 0x00f1, 0xc],
    ['DoBattleActionBody', 0x00f2, 0x18],
    ['DoBattleAction', 0x000e, 0x14],
    ['DoChangeSpawnStat', 0x0094, 0xc],
    ['DoChangeSpawnStatAll', 0x0151, 0x1c],
    ['DoActivateCast', 0x00b2, 0x6],
    ['DoDeactivateCast', 0x00b1, 0x8],
    ['DoMsgNoArg', 0x00c7, 0xc],
    ['DoZoneSpawnToCorpse', 0x005a, 0x1e],
    ['DoMsgString', 0x00ca, 'strlen+0x0e', 'dynamic'],
    ['DoMsgString2', 0x014d, 'strlen+0x0e', 'dynamic'],
  ],
};

function verifyConstructors(binaries) {
  const results = [];
  const expectedCounts = { accountd: 5, gamed: 4, zoned: 31 };
  for (const [binaryId, specs] of Object.entries(constructorSpecs)) {
    const binary = binaries.get(binaryId);
    for (const [symbolName, opcode, lengthValue, mode = 'fixed'] of specs) {
      const symbol = binary.symbols.get(symbolName);
      assert(`constructor_${binaryId}_${symbolName}_symbol`, Boolean(symbol), 'symbol exists');
      const body = binary.readVirtual(symbol.value, symbol.size);
      const bodyHex = body.toString('hex');
      const magicPattern = '66c740048cb3';
      const opcodePattern = `66c74008${u16le(opcode).toString('hex')}`;
      const magicCount = bodyHex.split(magicPattern).length - 1;
      const opcodeCount = bodyHex.split(opcodePattern).length - 1;
      assert(`constructor_${binaryId}_${symbolName}_magic`, magicCount === 1, `${magicCount} == 1`);
      assert(`constructor_${binaryId}_${symbolName}_opcode`, opcodeCount === 1, `${opcodeCount} == 1`);

      let lengthPattern;
      let copyPattern;
      let copyBytes = null;
      let headerMode = 'fixed';
      if (mode === 'dynamic') {
        headerMode = 'computed';
        if (symbolName === 'DoMsgString') {
          lengthPattern = '8b450c668b400883c00e66894206';
          copyPattern = '68f4010000';
          copyBytes = 500;
        } else {
          lengthPattern = '8b450c668b400e83c00e66894206';
          copyPattern = '68ec010000';
          copyBytes = 500;
        }
        assert(
          `constructor_${binaryId}_${symbolName}_dynamic_length`,
          bodyHex.includes(lengthPattern),
          lengthPattern,
        );
      } else {
        lengthPattern = `66c74006${u16le(lengthValue).toString('hex')}`;
        copyBytes = lengthValue + 4;
        copyPattern = copyBytes <= 0x7f ? `6a${copyBytes.toString(16).padStart(2, '0')}` : `68${u32le(copyBytes).toString('hex')}`;
        const lengthCount = bodyHex.split(lengthPattern).length - 1;
        assert(`constructor_${binaryId}_${symbolName}_length`, lengthCount === 1, `${lengthCount} == 1`);
      }
      assert(
        `constructor_${binaryId}_${symbolName}_memcpy_total`,
        bodyHex.includes(copyPattern),
        copyPattern,
      );
      results.push({
        process: binaryId,
        symbol: symbolName,
        address: hex(symbol.value),
        opcode: hex(opcode, 4),
        headerLength: mode === 'dynamic' ? lengthValue : hex(lengthValue, 4),
        headerMode,
        wireTotalBytes: mode === 'dynamic' ? 'headerLength + 4' : copyBytes,
        payloadBytes: mode === 'dynamic' ? 'headerLength - 4' : lengthValue - 4,
        fixedCopyBytes: copyBytes,
        magicPattern,
        lengthPattern,
        opcodePattern,
        copyPattern,
      });
    }
    assert(
      `constructor_${binaryId}_count`,
      specs.length === expectedCounts[binaryId],
      `${specs.length} == ${expectedCounts[binaryId]}`,
    );
  }
  assert('constructor_total_40', results.length === 40, `${results.length} == 40`);
  return results;
}

function validateCoverage(id, size, fields, expectedGaps = []) {
  const sorted = [...fields].sort((left, right) => left.offset - right.offset);
  const gaps = [];
  let cursor = 0;
  for (const field of sorted) {
    assert(
      `${id}_${field.name}_bounds`,
      field.offset >= cursor && field.size > 0 && field.offset + field.size <= size,
      `${field.offset}+${field.size} within ${size}`,
    );
    if (field.offset > cursor) {
      gaps.push({ offset: hex(cursor, 2), size: field.offset - cursor });
    }
    cursor = field.offset + field.size;
  }
  if (cursor < size) gaps.push({ offset: hex(cursor, 2), size: size - cursor });
  assert(
    `${id}_coverage`,
    JSON.stringify(gaps) === JSON.stringify(expectedGaps),
    `${JSON.stringify(gaps)} == ${JSON.stringify(expectedGaps)}`,
  );
  return { size, fieldCount: fields.length, gaps, fields };
}

function buildPayloadSchemas() {
  const schemas = {};
  schemas.DoEnterZone = validateCoverage('DoEnterZone', 0x44, [
    { offset: 0x00, size: 2, type: 'u16le', name: 'zoneId' },
    { offset: 0x02, size: 2, type: 'u16le', name: 'spawnId' },
    { offset: 0x04, size: 2, type: 'u16le', name: 'nameLength' },
    { offset: 0x06, size: 32, type: 'bytes', name: 'name' },
    { offset: 0x26, size: 2, type: 'unknown', name: 'unnamedPadding' },
    { offset: 0x28, size: 4, type: 'u32le', name: 'resultOrError' },
    { offset: 0x2c, size: 4, type: 'u32le', name: 'time' },
    { offset: 0x30, size: 4, type: 'raw', name: 'raw30' },
    { offset: 0x34, size: 4, type: 'raw', name: 'raw34' },
    { offset: 0x38, size: 4, type: 'raw', name: 'raw38' },
    { offset: 0x3c, size: 4, type: 'u32le', name: 'trailing3c' },
    { offset: 0x40, size: 4, type: 'u32le', name: 'zoneIdTail' },
  ]);

  schemas.DoZoneSpawn98 = validateCoverage('DoZoneSpawn98', 0x124, [
    { offset: 0x00, size: 2, type: 'u16le', name: 'spawnId' },
    { offset: 0x02, size: 1, type: 'u8', name: 'raw02' },
    { offset: 0x03, size: 1, type: 'u8', name: 'raw03' },
    { offset: 0x04, size: 12, type: 'raw', name: 'position3Raw' },
    { offset: 0x10, size: 2, type: 'u16le', name: 'nameCode' },
    { offset: 0x12, size: 34, type: 'bytes', name: 'name' },
    { offset: 0x34, size: 40, type: 'bytes', name: 'guildTitle' },
    { offset: 0x5c, size: 2, type: 'u16le', name: 'guildCode' },
    { offset: 0x5e, size: 34, type: 'bytes', name: 'guildName' },
    { offset: 0x80, size: 4, type: 'raw', name: 'raw80' },
    { offset: 0x84, size: 2, type: 'raw', name: 'raw84' },
    { offset: 0x86, size: 2, type: 'raw', name: 'raw86' },
    { offset: 0x88, size: 4, type: 'raw', name: 'raw88' },
    { offset: 0x8c, size: 1, type: 'raw', name: 'raw8c' },
    { offset: 0x8d, size: 1, type: 'raw', name: 'raw8d' },
    { offset: 0x8e, size: 2, type: 'raw', name: 'raw8e' },
    { offset: 0x90, size: 2, type: 'raw', name: 'raw90' },
    { offset: 0x92, size: 1, type: 'raw', name: 'raw92' },
    { offset: 0x93, size: 1, type: 'raw', name: 'raw93' },
    { offset: 0x94, size: 1, type: 'raw', name: 'raw94' },
    { offset: 0x95, size: 1, type: 'raw', name: 'raw95' },
    { offset: 0x96, size: 1, type: 'raw', name: 'raw96' },
    { offset: 0x97, size: 1, type: 'raw', name: 'raw97' },
    { offset: 0x98, size: 2, type: 'raw', name: 'raw98' },
    { offset: 0x9a, size: 2, type: 'u16le', name: 'raw9a' },
    { offset: 0x9c, size: 2, type: 'u16le', name: 'raw9c' },
    { offset: 0x9e, size: 2, type: 'u16le', name: 'raw9e' },
    { offset: 0xa0, size: 128, type: 'u32le[32]', name: 'lookcode' },
    { offset: 0x120, size: 4, type: 'u32le', name: 'trailing120' },
  ]);

  schemas.DoChangeVector = validateCoverage('DoChangeVector', 0x1c, [
    { offset: 0x00, size: 2, type: 'u16le', name: 'spawnId' },
    { offset: 0x02, size: 1, type: 'u8', name: 'raw02' },
    { offset: 0x03, size: 1, type: 'u8', name: 'raw03' },
    { offset: 0x04, size: 4, type: 'f32le', name: 'x' },
    { offset: 0x08, size: 4, type: 'f32le', name: 'y' },
    { offset: 0x0c, size: 4, type: 'f32le', name: 'z' },
    { offset: 0x10, size: 4, type: 'f32le', name: 'headingOrSpeed' },
    { offset: 0x14, size: 4, type: 'u32le', name: 'raw14' },
    { offset: 0x18, size: 4, type: 'u32le', name: 'raw18' },
  ]);

  schemas.DoCreateChar = validateCoverage('DoCreateChar', 0x0c, [
    { offset: 0x00, size: 4, type: 'u32le', name: 'uid' },
    { offset: 0x04, size: 4, type: 'u32le', name: 'charId' },
    { offset: 0x08, size: 4, type: 'u32le', name: 'resultOrError' },
  ]);
  schemas.DoDeleteChar = validateCoverage('DoDeleteChar', 0x0c, [
    { offset: 0x00, size: 4, type: 'u32le', name: 'uid' },
    { offset: 0x04, size: 4, type: 'u32le', name: 'charId' },
    { offset: 0x08, size: 4, type: 'u32le', name: 'resultOrError' },
  ]);

  schemas.DoNotifySelfLevelUp = validateCoverage('DoNotifySelfLevelUp', 0xc0, [
    { offset: 0x00, size: 2, type: 'u16le', name: 'leadingWord' },
    { offset: 0x02, size: 2, type: 'unknown', name: 'padding' },
    { offset: 0x04, size: 4, type: 'u32le', name: 'raw04' },
    { offset: 0x08, size: 4, type: 'u32le', name: 'raw08' },
    { offset: 0x0c, size: 2, type: 'u16le', name: 'raw0c' },
    { offset: 0x0e, size: 2, type: 'u16le', name: 'raw0e' },
    { offset: 0x10, size: 2, type: 'u16le', name: 'raw10' },
    { offset: 0x12, size: 2, type: 'u16le', name: 'raw12' },
    { offset: 0x14, size: 160, type: 'i16le[80]', name: 'levelTableOrStats' },
    { offset: 0xb4, size: 10, type: 'u16le[5]', name: 'trailingB4' },
    { offset: 0xbe, size: 2, type: 'unknown', name: 'padding' },
  ]);

  schemas.DoUpdateSkillPointExp = validateCoverage('DoUpdateSkillPointExp', 0x14, [
    { offset: 0x00, size: 2, type: 'u16le', name: 'raw00' },
    { offset: 0x02, size: 2, type: 'u16le', name: 'raw02' },
    { offset: 0x04, size: 4, type: 'u32le', name: 'raw04' },
    { offset: 0x08, size: 4, type: 'u32le', name: 'raw08' },
    { offset: 0x0c, size: 2, type: 'u16le', name: 'raw0c' },
    { offset: 0x0e, size: 2, type: 'unknown', name: 'padding' },
    { offset: 0x10, size: 4, type: 'u32le', name: 'raw10' },
  ]);

  schemas.DoCharList2 = validateCoverage(
    'DoCharList2',
    0xd4,
    [
      { offset: 0x00, size: 4, type: 'u32le', name: 'uid' },
      { offset: 0x04, size: 4, type: 'u32le', name: 'charId' },
      { offset: 0x08, size: 34, type: 'bytes', name: 'name' },
      { offset: 0x2a, size: 2, type: 'u16le', name: 'raw2a' },
      { offset: 0x2c, size: 2, type: 'u16le', name: 'raw2c' },
      { offset: 0x2e, size: 2, type: 'u16le', name: 'raw2e' },
      { offset: 0x30, size: 2, type: 'u16le', name: 'raw30' },
      { offset: 0x32, size: 1, type: 'u8', name: 'raw32' },
      { offset: 0x34, size: 2, type: 'u16le', name: 'zoneId' },
      { offset: 0x38, size: 128, type: 'u32le[32]', name: 'lookcode' },
      { offset: 0xb8, size: 12, type: 'u32le[3]', name: 'position3' },
      { offset: 0xc4, size: 8, type: 'bytes', name: 'raw8' },
      { offset: 0xcc, size: 8, type: 'bytes', name: 'trailing8' },
    ],
    [
      { offset: '0x33', size: 1 },
      { offset: '0x36', size: 2 },
    ],
  );
  return schemas;
}

function buildWire({ length, opcode, timecode = 0, payload, magic = 0xb38c }) {
  if (payload.length !== length - 4) {
    throw new Error(`payload ${payload.length} must equal length-4 (${length - 4})`);
  }
  return Buffer.concat([u16le(magic), u16le(length), u16le(opcode), u16le(timecode), payload]);
}

function queueRecord(route, wire) {
  return Buffer.concat([u32le(route), wire]);
}

function routeDecision(route) {
  const unsigned = route >>> 0;
  if ((unsigned & 0x8000_0000) !== 0) {
    return { kind: 'broadcast_except', excludedRoute: unsigned & 0x7fff_ffff };
  }
  if (unsigned === 0) return { kind: 'broadcast_all' };
  return { kind: 'exact', route: unsigned };
}

function mux2ChildRoute(route, fd) {
  return ((route >>> 0) | ((fd & 0xff) << 8)) >>> 0;
}

function mux2SelectChild(route) {
  return ((route >>> 0) & 0xff00) >>> 8;
}

function buildMuxErrorFrame(route) {
  const wire = buildWire({
    length: 0x0c,
    opcode: 0x8028,
    timecode: 0,
    payload: Buffer.alloc(8, 0),
  });
  return queueRecord(route, wire);
}

function buildNetd2ErrorFrame(route, token) {
  const payload = Buffer.alloc(8, 0);
  payload.writeUInt32LE(token >>> 0, 0);
  payload.writeUInt8(1, 4);
  return queueRecord(route, buildWire({ length: 0x0c, opcode: 0x8028, payload }));
}

function buildHandshake(prefix8, seed, tail124) {
  if (prefix8.length !== 8 || tail124.length !== 124) throw new Error('invalid handshake block');
  const block = Buffer.alloc(128);
  prefix8.copy(block, 0);
  block.writeUInt32LE(seed >>> 0, 8);
  tail124.copy(block, 12);
  block.writeUInt32LE(((seed >>> 0) ^ 0x0036_5794) >>> 0, 124);
  return block;
}

function verifyHandshake(block) {
  if (block.length < 128) return { ok: false, reason: 'short' };
  const seed = block.readUInt32LE(8);
  const sentinel = block.readUInt32LE(124);
  if (((seed ^ sentinel) >>> 0) !== 0x0036_5794) return { ok: false, reason: 'sentinel' };
  return { ok: true, seed };
}

function parkMillerNext(state) {
  let next = 16807 * (state % 127773) - 2836 * Math.trunc(state / 127773);
  if (next < 1) next += 0x7fff_ffff;
  return next >>> 0;
}

function generateKey(seed) {
  const words = new Uint32Array(128);
  let state = seed >>> 0;
  for (let index = 0; index < words.length; index += 1) {
    state = parkMillerNext(state);
    words[index] = state;
  }
  const bytes = Buffer.alloc(512);
  for (let index = 0; index < words.length; index += 1) {
    bytes.writeUInt32LE(words[index], index * 4);
  }
  return { state, words: Array.from(words), bytes };
}

function xorFromKeyReset(packet, keyBytes) {
  if (packet.length > keyBytes.length) throw new Error('packet exceeds 512-byte key stream');
  const output = Buffer.from(packet);
  for (let index = 0; index < output.length; index += 1) {
    output[index] ^= keyBytes[index];
  }
  return output;
}

function decryptClientFrameStream(stream, keyBytes) {
  let shift = 0;
  while (stream.length - shift >= 4) {
    const header = Buffer.alloc(4);
    for (let index = 0; index < 4; index += 1) {
      header[index] = stream[shift + index] ^ keyBytes[index];
    }
    if (header.readUInt16LE(0) !== 0xb38c) {
      shift += 1;
      continue;
    }
    const length = header.readUInt16LE(2);
    const total = length + 4;
    if (length < 4 || length > 508 || stream.length - shift < total) return { ok: false, shift };
    const encrypted = stream.subarray(shift, shift + total);
    return { ok: true, shift, wire: xorFromKeyReset(encrypted, keyBytes) };
  }
  return { ok: false, shift };
}

function elapsedTime(last, current) {
  if (current.seconds < last.seconds) return { seconds: 0, microseconds: 0 };
  if (current.seconds === last.seconds) {
    if (current.microseconds < last.microseconds) return { seconds: 0, microseconds: 0 };
    return { seconds: 0, microseconds: current.microseconds - last.microseconds };
  }
  let seconds = current.seconds - last.seconds;
  let microseconds = current.microseconds - last.microseconds;
  if (microseconds < 0) {
    microseconds += 1_000_000;
    seconds -= 1;
  }
  return { seconds, microseconds };
}

const burst500msOpcodes = [0x8007, 0x801d, 0x8022];
const burst4sOpcodes = [0x8002, 0x8004, 0x8023, 0x8024, 0x8032, 0x8060, 0x8065, 0x8301, 0xa014];

function isBurstPacket({ last, opcode, length, payload, current }) {
  if (!last) return false;
  if (last.opcode !== opcode || last.length !== length) return false;
  const elapsed = elapsedTime(last.time, current);
  let eligible = false;
  if (burst500msOpcodes.includes(opcode)) {
    eligible = elapsed.seconds === 0 && elapsed.microseconds <= 500_000;
  } else if (burst4sOpcodes.includes(opcode)) {
    eligible = elapsed.seconds <= 4;
  }
  if (!eligible) return false;
  return Buffer.from(last.payload).equals(Buffer.from(payload));
}

function snoopC2P(packet, connectionState, peerIpv4) {
  const payload = Buffer.from(packet.payload);
  if (packet.opcode === 0xa012) {
    connectionState.uid = payload.readUInt32LE(0);
  } else if (packet.opcode === 0x8024 || packet.opcode === 0x8065) {
    connectionState.uid = payload.readUInt32LE(0);
    payload.writeUInt32LE(peerIpv4 >>> 0, 4);
  } else if (packet.opcode === 0x8022) {
    connectionState.state = 0;
    payload.writeUInt32LE(peerIpv4 >>> 0, 0x74);
    connectionState.outQueueMeta = { ...connectionState.outQueueMeta, end: 0, write: 0, full: 0 };
  } else if (packet.opcode === 0x8001 || packet.opcode === 0x8066) {
    payload.writeUInt32LE(peerIpv4 >>> 0, 8);
    connectionState.uid = payload.readUInt32LE(0);
    connectionState.outQueueMeta = { ...connectionState.outQueueMeta, end: 0, write: 0, full: 0 };
  } else if (packet.opcode === 0x8028) {
    connectionState.state = 0;
  } else if (packet.opcode === 0xa001) {
    connectionState.state = payload.readUInt16LE(2) === 0 ? 0 : 1;
  } else if (packet.opcode === 0x8375) {
    connectionState.uid = payload.readUInt32LE(0);
  }
  return payload;
}

function snoopP2C(packet, connectionState) {
  const payload = Buffer.from(packet.payload);
  if (packet.opcode === 0x0033) {
    connectionState.state = 1;
    if (payload.readUInt32LE(0x44) === 0) connectionState.uid = payload.readUInt32LE(0x40);
  } else if (
    (packet.opcode === 0x0004 &&
      payload.readUInt32LE(0x2c) === 0 &&
      payload.readUInt32LE(0x3c) === connectionState.uid) ||
    (packet.opcode === 0x00fa && payload.readUInt32LE(0) === connectionState.uid) ||
    (packet.opcode === 0x0037 && payload.readUInt32LE(4) === connectionState.uid) ||
    (packet.opcode === 0x003b && payload.readUInt32LE(0) === connectionState.uid) ||
    (packet.opcode === 0x0173 && payload.readUInt32LE(0) === connectionState.uid)
  ) {
    connectionState.state = 1;
  } else if (packet.opcode === 0x0041) {
    connectionState.forced = 1;
  }
  return payload;
}

function runModelAndFixtures() {
  const domainModel = {
    serviceQueue: { minLengthField: 4, maxLengthField: 504, wireTotal: [8, 508], recordTotal: [12, 512] },
    muxStreaming: { minLengthField: 4, maxLengthField: 508, wireTotal: [8, 512] },
    oldMuxEffective: { minLengthField: 4, maxLengthField: 504, reason: 'is_valid_pkt is called after streaming parser' },
    mux2Streaming: { minLengthField: 4, maxLengthField: 508, staticValidatorCalled: false },
    netd2Streaming: { minLengthField: 4, maxLengthField: 508, staticValidatorCalled: false },
    oldNetdStreaming: { minLengthField: 4, maxLengthField: 508, staticValidatorCalled: false },
    staticValidators: {
      muxFamily: { minLengthField: 4, maxLengthField: 504 },
      oldNetd: { minLengthField: 2, maxLengthField: 506},
      serviceUppkt: { minLengthField: 2, maxLengthField: 506, reachable: false },
    },
  };

  const serviceAccepts = (length) => length > 3 && length < 505;
  const muxStreamAccepts = (length) => length >= 4 && length <= 508;
  const oldMuxEffective = (length) => muxStreamAccepts(length) && length >= 4 && length <= 504;
  assert('domain_service_4_504', serviceAccepts(4) && serviceAccepts(504) && !serviceAccepts(3) && !serviceAccepts(505), '4..504');
  assert('domain_mux2_4_508', muxStreamAccepts(4) && muxStreamAccepts(508) && !muxStreamAccepts(3) && !muxStreamAccepts(509), '4..508');
  assert('domain_old_mux_effective_4_504', oldMuxEffective(504) && !oldMuxEffective(505), '4..504');

  const queueOffset = (index) => 0x0c + index * 0x214;
  assert('queue_stride_0x214', queueOffset(0) === 0x0c && queueOffset(1) === 0x220 && queueOffset(2) === 0x434, 'slot 0/1/2');

  const samplePayload = Buffer.from('0102030405060708090a0b0c', 'hex');
  const sampleWire = buildWire({ length: 16, opcode: 0x8005, timecode: 0x3412, payload: samplePayload });
  assert('wire_total_length_plus_4', sampleWire.length === 20, `${sampleWire.length} == 20`);
  assert('wire_header_offsets', sampleWire.readUInt16LE(0) === 0xb38c && sampleWire.readUInt16LE(2) === 16 && sampleWire.readUInt16LE(4) === 0x8005 && sampleWire.readUInt16LE(6) === 0x3412, 'offset order');
  const sampleRecord = queueRecord(0x0000_0007, sampleWire);
  assert('queue_record_route_plus_wire', sampleRecord.length === 24 && sampleRecord.readUInt32LE(0) === 7, `${sampleRecord.length}`);

  assert('route_zero_broadcast_all', routeDecision(0).kind === 'broadcast_all', 'kind');
  assert('route_positive_exact', routeDecision(0x1234).kind === 'exact' && routeDecision(0x1234).route === 0x1234, 'exact');
  assert('route_negative_exclusion', routeDecision(0x8000_0007).kind === 'broadcast_except' && routeDecision(0x8000_0007).excludedRoute === 7, 'exclude');
  const childRoute = mux2ChildRoute(0x0000_002a, 0x05);
  assert('mux2_child_route_or_fd', childRoute === 0x0000_052a && mux2SelectChild(childRoute) === 5, hex(childRoute));
  const muxError = buildMuxErrorFrame(0x0000_0007);
  assert('mux_error_record_20', muxError.length === 20 && muxError.readUInt16LE(6) === 0x000c && muxError.readUInt16LE(8) === 0x8028, `${muxError.length}`);
  const netd2Error = buildNetd2ErrorFrame(0x0000_0007, 0x1122_3344);
  assert('netd2_error_record_20', netd2Error.length === 20 && netd2Error.readUInt32LE(12) === 0x1122_3344 && netd2Error.readUInt8(16) === 1, `${netd2Error.length}`);

  const handshakePrefix = Buffer.from('0102030405060708', 'hex');
  const handshakeTail = Buffer.alloc(124, 0xa5);
  const handshake = buildHandshake(handshakePrefix, 0x1234_5678, handshakeTail);
  assert('handshake_length_128', handshake.length === 128, `${handshake.length}`);
  assert('handshake_seed_offset', handshake.readUInt32LE(8) === 0x1234_5678, hex(handshake.readUInt32LE(8)));
  assert('handshake_sentinel_xor', ((handshake.readUInt32LE(8) ^ handshake.readUInt32LE(124)) >>> 0) === 0x0036_5794, '0x365794');
  assert('handshake_verify_valid', verifyHandshake(handshake).ok && verifyHandshake(handshake).seed === 0x1234_5678, 'valid');
  const badHandshake = Buffer.from(handshake);
  badHandshake[127] ^= 1;
  assert('handshake_verify_rejects_sentinel', verifyHandshake(badHandshake).reason === 'sentinel', 'sentinel');
  assert('handshake_verify_rejects_short', verifyHandshake(handshake.subarray(0, 127)).reason === 'short', 'short');

  const key = generateKey(0x1234_5678);
  assert(
    'prng_0x12345678_first4',
    key.words.slice(0, 4).map((word) => word.toString(16).padStart(8, '0')).join(',') ===
      '2a18e99e,499199a9,75ff4bfa,4bd5469b',
    key.words.slice(0, 4).map((word) => hex(word)).join(','),
  );
  assert('prng_0x12345678_hex16', key.bytes.subarray(0, 16).toString('hex') === '9ee9182aa9999149fa4bff759b46d54b', key.bytes.subarray(0, 16).toString('hex'));
  assert('prng_seed_zero_fixed', generateKey(0).words.every((word) => word === 0x7fff_ffff), 'all 0x7fffffff');
  const encrypted = xorFromKeyReset(sampleWire, key.bytes);
  assert('xor_roundtrip', xorFromKeyReset(encrypted, key.bytes).equals(sampleWire), 'roundtrip');
  const secondEncrypted = xorFromKeyReset(sampleWire, key.bytes);
  assert('xor_packet_reset', encrypted.equals(secondEncrypted), 'packet-level reset');
  const framed = Buffer.concat([Buffer.from([0xde, 0xad]), encrypted]);
  const recovered = decryptClientFrameStream(framed, key.bytes);
  assert('client_stream_resync', recovered.ok && recovered.shift === 2 && recovered.wire.equals(sampleWire), JSON.stringify({ ok: recovered.ok, shift: recovered.shift }));

  const burstLast = {
    opcode: 0x8007,
    length: 0x10,
    payload: samplePayload,
    time: { seconds: 100, microseconds: 100_000 },
  };
  assert('burst_500ms_same_second_hit', isBurstPacket({ last: burstLast, opcode: 0x8007, length: 0x10, payload: samplePayload, current: { seconds: 100, microseconds: 600_000 } }), '500000us');
  assert('burst_500ms_over_limit_miss', !isBurstPacket({ last: burstLast, opcode: 0x8007, length: 0x10, payload: samplePayload, current: { seconds: 100, microseconds: 600_001 } }), '500001us');
  assert('burst_500ms_cross_second_borrow_hit', isBurstPacket({ last: { ...burstLast, time: { seconds: 100, microseconds: 800_000 } }, opcode: 0x8007, length: 0x10, payload: samplePayload, current: { seconds: 101, microseconds: 100_000 } }), 'borrow to 300000us');
  assert('burst_500ms_different_payload_miss', !isBurstPacket({ last: burstLast, opcode: 0x8007, length: 0x10, payload: Buffer.from(samplePayload).fill(9, 0, 1), current: { seconds: 100, microseconds: 200_000 } }), 'payload');
  const burst4sLast = { ...burstLast, opcode: 0x8024, time: { seconds: 200, microseconds: 0 } };
  assert('burst_4s_at_limit_hit', isBurstPacket({ last: burst4sLast, opcode: 0x8024, length: 0x10, payload: samplePayload, current: { seconds: 204, microseconds: 0 } }), '4s');
  assert('burst_4s_over_limit_miss', !isBurstPacket({ last: burst4sLast, opcode: 0x8024, length: 0x10, payload: samplePayload, current: { seconds: 205, microseconds: 0 } }), '5s');
  assert('burst_4s_8023_included', burst4sOpcodes.includes(0x8023) && burst4sOpcodes.includes(0x8024), '8023/8024');
  assert('burst_8066_excluded', !burst4sOpcodes.includes(0x8066) && !burst500msOpcodes.includes(0x8066), '8066');
  assert('burst_same_length_required', !isBurstPacket({ last: burst4sLast, opcode: 0x8024, length: 0x11, payload: samplePayload, current: { seconds: 201, microseconds: 0 } }), 'length');

  const connection = { state: 0, forced: 0, uid: 0, outQueueMeta: { end: 1, write: 2, full: 3 } };
  snoopC2P({ opcode: 0xa012, payload: u32le(0xabc) }, connection, 0x0a00_0001);
  assert('snoop_c2p_realm_uid', connection.uid === 0xabc, hex(connection.uid));
  const charListPayload = Buffer.alloc(0x30);
  charListPayload.writeUInt32LE(0xdef, 0);
  const charListOut = snoopC2P({ opcode: 0x8024, payload: charListPayload }, connection, 0x0a00_0002);
  assert('snoop_c2p_charlist_uid_ip', connection.uid === 0xdef && charListOut.readUInt32LE(4) === 0x0a00_0002, 'uid/ip');
  const loginPayload = Buffer.alloc(0x78);
  const loginOut = snoopC2P({ opcode: 0x8022, payload: loginPayload }, connection, 0x0a00_0003);
  assert('snoop_c2p_login_reset_ip', connection.state === 0 && loginOut.readUInt32LE(0x74) === 0x0a00_0003 && connection.outQueueMeta.full === 0, 'reset/ip');
  const enterPayload = Buffer.alloc(0x10);
  enterPayload.writeUInt32LE(0x777, 0);
  const enterOut = snoopC2P({ opcode: 0x8066, payload: enterPayload }, connection, 0x0a00_0004);
  assert('snoop_c2p_enter_ip', connection.uid === 0x777 && enterOut.readUInt32LE(8) === 0x0a00_0004, 'uid/ip');
  snoopC2P({ opcode: 0xa001, payload: Buffer.from([0, 0, 1, 0]) }, connection, 0x0a00_0004);
  assert('snoop_c2p_zone_status_on', connection.state === 1, 'state=1');
  snoopC2P({ opcode: 0x8375, payload: u32le(0x778) }, connection, 0x0a00_0004);
  assert('snoop_c2p_game_i18n_uid', connection.uid === 0x778, hex(connection.uid));

  const p2cState = { state: 0, forced: 0, uid: 0x1234 };
  const validatePayload = Buffer.alloc(0x48);
  validatePayload.writeUInt32LE(0x1234, 0x40);
  validatePayload.writeUInt32LE(0, 0x44);
  snoopP2C({ opcode: 0x0033, payload: validatePayload }, p2cState);
  assert('snoop_p2c_validate_state', p2cState.state === 1, 'state=1');
  p2cState.state = 0;
  const enterResponse = Buffer.alloc(0x40);
  enterResponse.writeUInt32LE(0, 0x2c);
  enterResponse.writeUInt32LE(0x1234, 0x3c);
  snoopP2C({ opcode: 0x0004, payload: enterResponse }, p2cState);
  assert('snoop_p2c_enter_uid_gate', p2cState.state === 1, 'state=1');
  p2cState.state = 0;
  const charListResponse = Buffer.alloc(8);
  charListResponse.writeUInt32LE(0x1234, 0);
  snoopP2C({ opcode: 0x00fa, payload: charListResponse }, p2cState);
  assert('snoop_p2c_charlist2_uid_gate', p2cState.state === 1, 'state=1');
  snoopP2C({ opcode: 0x0041, payload: Buffer.alloc(2) }, p2cState);
  assert('snoop_p2c_forced_disconnect', p2cState.forced === 1, 'forced=1');

  const schemas = buildPayloadSchemas();
  assert('payload_schema_count', Object.keys(schemas).length === 8, `${Object.keys(schemas).length} == 8`);
  assert('message_string_length_formula', 100 + 0x0e === 0x72 && 100 + 0x12 === 0x76 && 100 + 0x0a === 0x6e, 'length/wire/payload');

  return {
    domainModel,
    routing: {
      zero: routeDecision(0),
      positive: routeDecision(0x1234),
      negative: routeDecision(0x8000_0007),
      mux2ChildRoute: hex(childRoute),
      mux2SelectedFd: mux2SelectChild(childRoute),
      muxErrorRecordHex: muxError.toString('hex'),
      netd2ErrorRecordHex: netd2Error.toString('hex'),
      errorBoundaries: {
        oldMuxAndMux2: 'record 20B: route4 + wire16; payload dword0 is 0; payload dword1 is not explicitly written',
        netd2: 'record 20B: route4 + wire16; payload token u32 + status byte 1; trailing 3 bytes are not explicitly written',
      },
    },
    handshake: {
      plaintextBytes: 128,
      layout: [
        { offset: 0x00, size: 8, meaning: 'bytes from rand() >> 10' },
        { offset: 0x08, size: 4, meaning: 'seed u32le' },
        { offset: 0x0c, size: 124, meaning: 'random tail' },
        { offset: 0x7c, size: 4, meaning: 'seed ^ 0x00365794 u32le' },
      ],
      xorConstant: '0x00365794',
      keyBytes: 512,
      keyWords: 128,
      keyReset: 'every packet restarts at key[0]',
      sampleSeed: '0x12345678',
      sampleFirstFourWords: key.words.slice(0, 4).map((word) => hex(word)),
      sampleFirst16BytesHex: key.bytes.subarray(0, 16).toString('hex'),
      seedZeroFixedPoint: '0x7fffffff',
    },
    burst: {
      opcodeGroups: {
        window500ms: burst500msOpcodes.map((opcode) => hex(opcode, 4)),
        window4s: burst4sOpcodes.map((opcode) => hex(opcode, 4)),
      },
      exactRule: {
        preconditions: ['same opcode', 'same length', 'same payload bytes'],
        window500ms: 'elapsed seconds after borrow == 0 and elapsed microseconds <= 500000',
        window4s: 'elapsed seconds after borrow <= 4',
        timestampUpdate: 'only a non-suppressed packet updates last packet payload and end-of-batch gettimeofday timestamp',
      },
    },
    snoop: {
      c2p: {
        a012: 'uid = payload+0',
        '8024/8065': 'uid = payload+0; overwrite payload+4 with IPv4',
        '8022': 'state=0; overwrite payload+0x74 with IPv4; reset outbound ring metadata',
        '8001/8066': 'uid = payload+0; overwrite payload+8 with IPv4; reset outbound ring metadata',
        '8028': 'state=0',
        a001: 'state = payload+2 == 0 ? 0 : 1',
        '8375(game)': 'uid = payload+0',
      },
      p2c: {
        '0033': 'state=1; if payload+0x44 == 0, uid = payload+0x40',
        '0004': 'payload+0x2c == 0 and payload+0x3c == uid -> state=1',
        '00fa': 'payload+0 == uid -> state=1',
        '0037': 'payload+4 == uid -> state=1',
        '003b': 'payload+0 == uid -> state=1',
        '0041': 'forced=1',
        '0173(game)': 'payload+0 == uid -> state=1',
      },
    },
    payloadSchemas: schemas,
  };
}

function verifyTopology(scripts) {
  const lines = (id) =>
    utf8(scripts.get(id).data)
      .split(/\r?\n/u)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'));
  const accountStart = lines('account_start');
  const accountStartMux2 = lines('account_start_mux2');
  const gameStart = lines('game_start');
  const gameStartMux = lines('game_start_mux');
  const gameStartNetd = lines('game_start_netd');
  const checks = {
    accountStartPassesHostToStartAccountd: accountStart.some((line) => line.includes('./start_accountd $HOST')),
    accountStartCallsStartMux2: accountStart.some((line) => line === './start_mux2 $HOST'),
    accountMux2LaunchesMux2: accountStartMux2.some((line) => line.startsWith('../mux/mux2 ')),
    accountMux2LaunchesNetd2: accountStartMux2.some((line) => line.startsWith('../mux/netd2 ')),
    gameStartCallsGamed: gameStart.some((line) => line.startsWith('./start_gamed ')),
    gameStartCallsOldMux: gameStart.some((line) => line === './start_mux $HOST'),
    gameStartCallsZoned: gameStart.some((line) => line.startsWith('./start_zoned ')),
    gameStartCallsNetdWrapper: gameStart.some((line) => line === './start_netd $HOST'),
    gameOldMuxLaunchesOldMux: gameStartMux.some((line) => line.startsWith('../mux/mux ')),
    gameNetdWrapperLaunchesNetd2: gameStartNetd.filter((line) => line.startsWith('../mux/netd2 ')).length === 2,
    gameNetdWrapperDoesNotLaunchOldNetd: !gameStartNetd.some((line) => /^\.\.\/mux\/netd\s/u.test(line)),
  };
  for (const [id, passed] of Object.entries(checks)) {
    assert(`topology_${id}`, passed, passed ? 'matched' : 'missing');
  }
  return {
    productionPaths: {
      account: [
        'accountd/account/zoned/start -> ./start_accountd + ./start_mux2',
        'start_mux2 -> mux2 (37000) + netd2 (38000 -> parent 37000)',
      ],
      game: [
        'game/newworld/zoned/start -> start_gamed + start_mux + start_zoned + start_netd',
        'start_mux -> old mux (45000 -> parent 44000)',
        'start_netd -> netd2 per zone (48$NUM -> parent 46$NUM); NUM 000 uses threshold parameter 5, others 15',
        'start_zoned -> autorun per zone; its shipped parameters include -u45000, matching old-mux service to gamed',
      ],
    },
    oldNetdStatus: 'historical binary present in mux directory but not launched by production start scripts',
    scriptChecks: checks,
  };
}

function main() {
  const { binaries: rawBinaries, scripts } = loadInputs();
  const binaries = new Map();
  for (const [id, input] of rawBinaries) {
    binaries.set(id, input.kind === 'elf' ? parseElf(input.data, id) : parsePe(input.data, id));
  }
  const client = binaries.get('client_bin');

  const anchors = anchorChecks(binaries, client);
  const constructorTable = verifyConstructors(binaries);
  const topology = verifyTopology(scripts);

  const callReferenceChecks = {
    accountd_mux: [directCallReferences(binaries.get('accountd_mux'), 0x0804_a0d0).map((address) => hex(address)), 2],
    game_mux: [directCallReferences(binaries.get('game_mux'), 0x0804_a0e0).map((address) => hex(address)), 2],
    mux2: [directCallReferences(binaries.get('mux2'), 0x0804_9f60).map((address) => hex(address)), 0],
    accountd_netd2: [directCallReferences(binaries.get('accountd_netd2'), 0x0804_c5c0).map((address) => hex(address)), 0],
    game_netd2: [directCallReferences(binaries.get('game_netd2'), 0x0804_c5f0).map((address) => hex(address)), 0],
    netd: [directCallReferences(binaries.get('netd'), 0x0804_93e0).map((address) => hex(address)), 0],
  };
  for (const [id, [addresses, expected]] of Object.entries(callReferenceChecks)) {
    assert(`direct_call_refs_${id}`, addresses.length === expected, `${JSON.stringify(addresses)} count=${expected}`);
  }

  const model = runModelAndFixtures();
  const durationRules = {
    processInputReadPlan: [
      'read exactly 8 bytes into slot+0x0c: routingTag[4] + magic[2] + length[2]',
      'validate magic == 0xB38C and 3 < length < 0x1F9',
      'read exactly length bytes into slot+0x14 (wire opcode/timecode/payload remainder)',
      'queue record size is length+8; process_output emits iov_len=length+8 starting at routingTag',
    ],
    serviceEffectiveDomain: 'length field 4..504, wire 8..508 bytes, queued record 12..512 bytes',
    mux2Netd2EffectiveDomain: 'streaming parser length field 4..508, wire 8..512 bytes; local is_valid_pkt (4..504) has no direct callers',
    oldMuxEffectiveDomain: 'streaming parser 4..508, then is_valid_pkt requires 4..504',
    oldNetdEffectiveDomain: 'streaming parser 4..508; local is_valid_pkt (2..506) has no direct caller',
    serviceStaticValidator: 'is_valid_uppkt accepts 2..506 but process_input restricts to 4..504, so 2..3 and 505..506 are unreachable',
  };

  const findings = [
    {
      id: 'RR16U06-E86-01',
      grade: 'A',
      statement:
        '业务服务队列槽步进 0x214，记录起点为槽+0x0c；process_input 先读 route4+magic2+length2 共 8B，校验 0xB38C 与 3<length<0x1F9，再读 length 字节；记录总长 length+8，process_output 以该长度整体写回。',
    },
    {
      id: 'RR16U06-E86-02',
      grade: 'A',
      statement:
        '有效长度域必须按实际调用链区分：服务队列 4..504；mux2/netd2 流式解析 4..508 且本地 is_valid_pkt 无调用者；旧 mux 两步合取 4..504；旧 netd 流式 4..508 且本地 is_valid_pkt 无调用者；服务静态 is_valid_uppkt 的 2..506 中两端不可由 process_input 到达。',
    },
    {
      id: 'RR16U06-E86-03',
      grade: 'A',
      statement:
        'E85 的“本地 memcpy 比 length 多 4B”已完全纠正：length+4 才是 wire 总长（例如 EnterZone length=0x48、copy=0x4c；ZoneSpawn98 length=0x128、copy=0x12c），routingTag 4B 位于 wire 外。',
    },
    {
      id: 'RR16U06-E86-04',
      grade: 'A',
      statement:
        'netd2 与客户端 PE 双端互证 Park-Miller 握手：128B 明文块、sentinel=seed^0x365794、128 个 LE u32 密钥字；seed=0x12345678 前四字为 0x2a18e99e/0x499199a9/0x75ff4bfa/0x4bd5469b；seed=0 退化为全 0x7fffffff。',
    },
    {
      id: 'RR16U06-E86-05',
      grade: 'A',
      statement:
        '生产 netd2 公网侧按包从 key[0] 重置 XOR wire；mux2<->service 内网传明文 route+wire；客户端接收先 key[0..3] 解 magic/length，再 key[4..] 连同剩余字节，等价整包从 key[0] 起算。',
    },
    {
      id: 'RR16U06-E86-06',
      grade: 'A',
      statement:
        '旧 mux 对 route=0 全播、正数精确 find_sk、最高位集合排除低 31 位后广播；mux2 子到父将 fd<<8 OR 入 route，父到子按 (route&0xff00)>>8 选择；找不到目标返回 0x8028 错误帧。',
    },
    {
      id: 'RR16U06-E86-07',
      grade: 'B',
      statement:
        '旧 mux/mux2 错误帧总 20B（route4+wire16），payload 首 dword 显式置 0、次 dword 未显式写；netd2 错误帧写 token u32 与 status byte=1，尾 3B 未显式写。夹具对未定义字节取 0，仅作确定性占位。',
    },
    {
      id: 'RR16U06-E86-08',
      grade: 'A',
      statement:
        'burst 去重实际方向为窗口内抑制：同 opcode/同 length/同 payload；{0x8007,0x801d,0x8022} 使用同秒且微秒差<=500000；{0x8002,0x8004,0x8023,0x8024,0x8032,0x8060,0x8065,0x8301,0xa014} 使用秒差<=4；0x8066 不在任一组。',
    },
    {
      id: 'RR16U06-E86-09',
      grade: 'A/B',
      statement:
        'netd2 snoop 状态机已由双进程反编译互证；game_netd2 比 accountd_netd2 多两条身份路径：p2c 0x0173 与 c2p 0x8375 均可按 payload+0 UID 绑定连接。其余 c2p/p2c 记录匹配、IPv4 覆写与 forced/state 写回已由夹具锁定。',
    },
    {
      id: 'RR16U06-E86-10',
      grade: 'A',
      statement:
        '已选 40 个下行契约构造器（accountd 5、gamed 4、zoned 31）：38 个固定头构造器的 magic/length/opcode 各恰一处且 lmemcpy 字节数等于 wire 总长 length+4；DoMsgString/2 为动态长度计算，DoZoneSpawn98 的 0x124B payload 已按调用方写入与栈偏移无空洞展开。',
    },
    {
      id: 'RR16U06-E86-11',
      grade: 'A',
      statement:
        '生产启动脚本为混合拓扑：账号链为 mux2+netd2；游戏链为旧 mux 服务 gamed、netd2 按 zone 服务外网并接对应 mux2；旧 netd 二进制虽存在但不在生产 start 脚本执行路径。',
    },
  ];

  const framing = {
    schemaVersion: 1,
    round: { date: '2026-12-18', index: 34, evidenceId: 'E86', routeId: 'RR-16-U06', linkId: 'C70' },
    framing: durationRules,
    topology,
    model: {
      domainModel: model.domainModel,
      routing: model.routing,
      handshake: model.handshake,
      burst: model.burst,
      snoop: model.snoop,
    },
    directCallReferences: Object.fromEntries(
      Object.entries(callReferenceChecks).map(([id, [addresses, expected]]) => [id, { addresses, expectedCount: expected }]),
    ),
  };

  const schema = {
    schemaVersion: 1,
    round: { date: '2026-12-18', index: 34, evidenceId: 'E86', routeId: 'RR-16-U06', linkId: 'C70' },
    wire: {
      headerBytes: 8,
      offsets: [
        { offset: 0, size: 2, type: 'u16le', field: 'magic', value: '0xB38C' },
        { offset: 2, size: 2, type: 'u16le', field: 'length', note: 'wire total bytes = length + 4' },
        { offset: 4, size: 2, type: 'u16le', field: 'opcode' },
        { offset: 6, size: 2, type: 'u16le', field: 'timecode' },
      ],
      routesAndRecords: [
        { layer: 'service_queue', routingTagBytes: 4, wireBytes: 'length+4', recordBytes: 'length+8' },
        { layer: 'netd2_public', routingTagBytes: 0, wireBytes: 'length+4', note: 'encrypted wire' },
        { layer: 'mux2_internal', routingTagBytes: 4, wireBytes: 'length+4', note: 'plaintext route+wire' },
        { layer: 'mux2_public_child', routingTagBytes: 0, wireBytes: 'length+4', note: 'netd2 child side' },
      ],
    },
    constructors: constructorTable,
    payloadSchemas: model.payloadSchemas,
    dynamicMessageRules: {
      DoMsgString: {
        opcode: '0x00ca',
        lengthFormula: 'u16(buffer+8) + 0x0e',
        wireTotalFormula: 'strlen + 0x12',
        payloadFormula: 'strlen + 0x0a',
        payloadLayout: [
          { offset: 0, size: 2, type: 'u16le', field: 'strlen' },
          { offset: 2, size: 2, type: 'unknown', field: 'padding' },
          { offset: 4, size: 4, type: 'u32le', field: 'param3' },
          { offset: 8, size: 2, type: 'u16le', field: 'param4' },
          { offset: 10, size: 'strlen', type: 'bytes', field: 'characters' },
        ],
        copyBoundBytes: 500,
      },
      DoMsgString2: {
        opcode: '0x014d',
        lengthFormula: 'u16(buffer+0x0e) + 0x0e',
        copyBoundBytes: 500,
      },
    },
    errorFrames: {
      oldMuxAndMux2: {
        opcode: '0x8028',
        lengthField: '0x000c',
        recordBytes: 20,
        layout: [
          { offset: 0, size: 4, field: 'echoRoutingTag', source: 'incoming route' },
          { offset: 4, size: 2, field: 'magic', value: '0xB38C' },
          { offset: 6, size: 2, field: 'length', value: '0x000C' },
          { offset: 8, size: 2, field: 'opcode', value: '0x8028' },
          { offset: 10, size: 2, field: 'timecode', value: 0 },
          { offset: 12, size: 4, field: 'payloadDword0', value: 0 },
          { offset: 16, size: 4, field: 'payloadDword1', value: 'not explicitly written' },
        ],
      },
      netd2: {
        opcode: '0x8028',
        lengthField: '0x000c',
        recordBytes: 20,
        layout: [
          { offset: 0, size: 4, field: 'routeOrChildIndex' },
          { offset: 4, size: 2, field: 'magic', value: '0xB38C' },
          { offset: 6, size: 2, field: 'length', value: '0x000C' },
          { offset: 8, size: 2, field: 'opcode', value: '0x8028' },
          { offset: 10, size: 2, field: 'timecode', value: 0 },
          { offset: 12, size: 4, field: 'token', source: 'connection +0x250' },
          { offset: 16, size: 1, field: 'status', value: 1 },
          { offset: 17, size: 3, field: 'notExplicitlyWritten', value: 'uninitialized' },
        ],
      },
    },
  };

  fs.mkdirSync(outputDirectory, { recursive: true });
  const framingText = stableJson(framing);
  const schemaText = stableJson(schema);
  fs.writeFileSync(framingPath, framingText);
  fs.writeFileSync(schemaPath, schemaText);

  const residuals = [
    {
      id: 'R1',
      grade: 'C',
      boundary: '未运行原服务/原客户端做在线握手与完整登录链路抓包；握手、PRNG、XOR 为双端静态互证。',
      closeCondition: '隔离网络启动可控原始服务与客户端，保存 128B 握手和首个登录响应密文/明文对。',
    },
    {
      id: 'R2',
      grade: 'B',
      boundary: '错误帧中未显式写入的字节依赖栈残留；夹具以 0 占位，不代表真实传输恒定值。',
      closeCondition: '动态抓包记录多条错误帧，比较未初始化字节分布。',
    },
    {
      id: 'R3',
      grade: 'B',
      boundary: '旧 netd 的 routingTag 派生密钥与 4B tag 下发顺序尚未纳入本轮逐指令模型；生产 start 脚本不执行旧 netd。',
      closeCondition: '单独闭合旧 netd fork/random tag/key 派生与双端握手抓包，并标注历史链路。',
    },
    {
      id: 'R4',
      grade: 'B',
      boundary: '全量下行构造器远多于本轮 40 项契约集；其余响应仅完成注册/分派，不宣称 payload 全部闭合。',
      closeCondition: '按业务域继续枚举下行构造器并做 payload 调用点覆盖，不把 40 项外推为全量。',
    },
    {
      id: 'R5',
      grade: 'B',
      boundary: 'DoZoneSpawn98 与 DoCharList2 的部分原始字段仅有偏移、宽度与写入来源，业务命名尚未全部闭合。',
      closeCondition: '结合客户端渲染/UI 消费端与数据表枚举字段语义，保留原始偏移直至双端互证。',
    },
    {
      id: 'R6',
      grade: 'C',
      boundary: '本轮只产出逆向契约与验证器，未接入 gayax-web 运行时或替换现有传输实现。',
      closeCondition: '正向路线按 RF-16B 建独立契约测试后再接传输层，避免直接打断当前运行服务。',
    },
  ];

  const alignmentRequirements = [
    'RF-16B-01：服务队列与 netd2/mux2 必须按层区分长度域；不得把静态 is_valid_pkt 上限误当 mux2/netd2 有效调用上限。',
    'RF-16B-02：wire 总长为 length+4，队列记录为 routingTag+wire；任何队列/发送实现必须使用 length+8，而不是 length+12 或仅 length。',
    'RF-16B-03：netd2 握手与 XOR 必须使用 Park-Miller 128×u32、sentinel 0x365794 与每包 key[0] 重置；客户端兼容测试须同时覆盖 seed=0 与 0x12345678。',
    'RF-16B-04：burst 去重必须采用窗口内抑制（500ms 组同秒微秒差<=500000；4s 组秒差<=4），并只在非抑制包发送后刷新缓存。',
    'RF-16B-05：路由 0/正数/最高位排除语义与 mux2 fd<<8 路由编码必须按原实现保留；错误帧保留原始未定义字节边界，不自行补业务错误码。',
    'RF-16B-06：snoop 只修改原版指定的 UID、IPv4、state、forced 与发送环元数据；game_netd2 的 0x0173 与 0x8375 身份路径不得遗漏。',
    'RF-16B-07：payload 未命名字段按偏移/宽度搬运；新增业务名必须附客户端或表证据，不能把猜测写回“原版行为”。',
  ];

  const evidence = {
    schemaVersion: 1,
    round: { date: '2026-12-18', index: 34, evidenceId: 'E86', routeId: 'RR-16-U06', linkId: 'C70' },
    inputs: {
      binaries: binarySpecs.map((spec) => ({
        id: spec.id,
        kind: spec.kind,
        logicalPath: spec.logicalPath,
        bytes: spec.bytes,
        sha256: spec.sha256,
      })),
      scripts: scriptSpecs.map((spec) => ({
        id: spec.id,
        logicalPath: spec.logicalPath,
        bytes: spec.bytes,
        sha256: spec.sha256,
      })),
    },
    outputs: {
      framing: {
        path: `${outputDirectoryRelative}/framing.json`,
        bytes: byteLength(framingText),
        lines: framingText.split('\n').length - 1,
        sha256: sha256(framingText),
      },
      schema: {
        path: `${outputDirectoryRelative}/schema.json`,
        bytes: byteLength(schemaText),
        lines: schemaText.split('\n').length - 1,
        sha256: sha256(schemaText),
      },
    },
    assertionSummary: {
      total: assertions.length,
      passed: assertions.filter((item) => item.passed).length,
      failed: assertions.filter((item) => !item.passed).length,
    },
    anchors,
    directCallReferences: framing.directCallReferences,
    constructorSummary: {
      total: constructorTable.length,
      accountd: constructorTable.filter((item) => item.process === 'accountd').length,
      gamed: constructorTable.filter((item) => item.process === 'gamed').length,
      zoned: constructorTable.filter((item) => item.process === 'zoned').length,
      fixedHeader: constructorTable.filter((item) => item.headerMode === 'fixed').length,
      dynamicHeader: constructorTable.filter((item) => item.headerMode === 'computed').length,
    },
    payloadSchemaSummary: Object.fromEntries(
      Object.entries(model.payloadSchemas).map(([name, value]) => [
        name,
        { size: value.size, fieldCount: value.fieldCount, gaps: value.gaps },
      ]),
    ),
    findings,
    residuals,
    alignmentRequirements,
    assertions,
    readonlyBoundary: {
      originalImagesAndResources: 'read-only',
      productRuntimeCodeModified: false,
      sharedIndexesOrCsvModified: false,
      gitOrGithubMutatedByVerifier: false,
      remoteAccess: 'SSH CLI only; no VMware GUI',
    },
  };

  const evidenceText = stableJson(evidence);
  fs.writeFileSync(evidencePath, evidenceText);

  console.log(
    JSON.stringify(
      {
        assertions: evidence.assertionSummary,
        outputs: {
          framing: evidence.outputs.framing,
          schema: evidence.outputs.schema,
          evidence: {
            path: `${outputDirectoryRelative}/evidence.json`,
            bytes: byteLength(evidenceText),
            lines: evidenceText.split('\n').length - 1,
            sha256: sha256(evidenceText),
          },
        },
        constructors: evidence.constructorSummary,
        findings: findings.length,
        residuals: residuals.length,
      },
      null,
      2,
    ),
  );
}

main();
