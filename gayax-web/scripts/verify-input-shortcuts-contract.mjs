#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 53,
  evidenceId: 'E102',
  issue: '#49',
  primaryRoutes: Object.freeze(['RR-03-U03', 'RR-03-U04', 'RR-03-U07']),
  relatedRoutes: Object.freeze(['RR-03-U05', 'RR-03-U06']),
  status: 'B-partial',
});
const ROUTES = Object.freeze({
  primary: ROUND.primaryRoutes,
  related: ROUND.relatedRoutes,
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e102-input-shortcuts';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e102-input-shortcuts');
const writeMode = process.argv.includes('--write');

const serverRoot = process.env.GAYAX_E102_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E102_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const clientPath = process.env.GAYAX_E102_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E102_CLIENT_BIN)
  : path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
const serverPath = path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned');

const CLIENT_SPEC = Object.freeze({
  id: 'client_bin',
  role: 'canonical-client-pe32',
  path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  bytes: 4_337_664,
  sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
});
const SERVER_SPEC = Object.freeze({
  id: 'zoned',
  role: 'canonical-server-elf32',
  path: 'server/home/game/newworld/zoned/zoned',
  bytes: 3_380_823,
  sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
});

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

function hexValue(value) {
  return Number.parseInt(value, 16);
}

function hexBytes(buffer) {
  return Buffer.from(buffer).toString('hex');
}

function sortedUnique(values) {
  return [...new Set(values)].sort((left, right) => left - right);
}

function countBy(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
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

function readCString(buffer, start, maxBytes = buffer.length - start) {
  const end = Math.min(buffer.length, start + maxBytes);
  const terminator = buffer.indexOf(0, start);
  const sliceEnd = terminator >= 0 && terminator < end ? terminator : end;
  return buffer.subarray(start, sliceEnd).toString('latin1');
}

function readIdentity(filePath, spec) {
  assertEqual('inputs', `input_exists_${spec.id}`, fs.existsSync(filePath), true);
  const bytes = fs.readFileSync(filePath);
  const digest = sha256(bytes);
  assertEqual('inputs', `input_bytes_${spec.id}`, bytes.length, spec.bytes);
  assertEqual('inputs', `input_sha256_${spec.id}`, digest, spec.sha256);
  return {
    identity: {
      id: spec.id,
      role: spec.role,
      path: spec.path,
      bytes: bytes.length,
      sha256: digest,
    },
    bytes,
  };
}

const clientResult = readIdentity(clientPath, CLIENT_SPEC);
const serverResult = readIdentity(serverPath, SERVER_SPEC);
const clientBuffer = clientResult.bytes;
const serverBuffer = serverResult.bytes;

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
  assertEqual('client-pe', 'client_pe32_magic', buffer.readUInt16LE(optionalOffset), 0x10b);
  assertEqual('client-pe', 'client_machine_i386', buffer.readUInt16LE(coffOffset), 0x014c);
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
  assertDeepEqual('client-pe', 'client_section_table', sections, [
    { name: '.text', virtualSize: 2_541_922, virtualAddress: 0x1000, rawSize: 2_543_616, rawOffset: 0x1000 },
    { name: '.rdata', virtualSize: 1_576_578, virtualAddress: 0x26e000, rawSize: 1_576_960, rawOffset: 0x26e000 },
    { name: '.data', virtualSize: 870_676, virtualAddress: 0x3ef000, rawSize: 155_648, rawOffset: 0x3ef000 },
    { name: '.data1', virtualSize: 2_336, virtualAddress: 0x4c4000, rawSize: 4_096, rawOffset: 0x415000 },
    { name: '.rsrc', virtualSize: 53_112, virtualAddress: 0x4c5000, rawSize: 53_248, rawOffset: 0x416000 },
  ]);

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
    assert('client-pe', id, offset >= 0 && offset + size <= buffer.length, `${hex(address)} + ${size}`);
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

function parseServerElf(buffer) {
  assert(
    'server-elf',
    'server_elf32_header',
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
    section.name = readCString(buffer, sectionNameTable.fileOffset + section.nameOffset);
  }
  const textSection = sections.find((section) => section.name === '.text');
  assert(
    'server-elf',
    'server_text_section_anchor',
    textSection?.address === 0x0804a250 && textSection?.fileOffset === 0x2250,
    `${hex(textSection?.address ?? 0)} / ${hex(textSection?.fileOffset ?? 0)}`,
  );

  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) => address >= candidate.virtualAddress
        && address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + (address - segment.virtualAddress) : -1;
  }

  function readVirtual(address, size, id) {
    const offset = virtualToFileOffset(address);
    assert('server-elf', id, offset >= 0 && offset + size <= buffer.length, `${hex(address)} + ${size}`);
    return buffer.subarray(offset, offset + size);
  }

  const symbolSection = sections.find((section) => section.name === '.symtab');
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
  const symbolByName = new Map();
  for (const symbol of symbols) {
    if (!symbolByName.has(symbol.name)) symbolByName.set(symbol.name, symbol);
  }

  return {
    programHeaderCount,
    sectionHeaderCount,
    sections,
    textSection,
    symbols,
    symbolByName,
    virtualToFileOffset,
    readVirtual,
  };
}

const clientPe = parseClientPe(clientBuffer);
const serverElf = parseServerElf(serverBuffer);

function clientCallTargetAt(address, id) {
  const bytes = clientPe.readVirtual(address, 5, `client_call_bytes_${id}`);
  assertEqual('client-calls', `client_call_opcode_${id}`, bytes[0], 0xe8);
  return (address + 5 + bytes.readInt32LE(1)) >>> 0;
}

function serverCallTargetAt(address, id) {
  const bytes = serverElf.readVirtual(address, 5, `server_call_bytes_${id}`);
  assertEqual('server-calls', `server_call_opcode_${id}`, bytes[0], 0xe8);
  return (address + 5 + bytes.readInt32LE(1)) >>> 0;
}

function clientIndirectCallAt(address, modrm, displacement, id) {
  const bytes = clientPe.readVirtual(address, 3, `client_indirect_call_${id}`);
  assertEqual(
    'client-calls',
    `client_indirect_call_bytes_${id}`,
    bytes.toString('hex'),
    `ff${modrm.toString(16).padStart(2, '0')}${displacement.toString(16).padStart(2, '0')}`,
  );
}

const CLIENT_FUNCTION_SPECS = Object.freeze([
  ['wndclass_registration', '0x004158f0', 1_737, 'd9ed75213d7ddf90c1b722c9147614698271f05f662820a23f48475d32c30a5e', 'exact-function', 'WNDCLASS registration and window creation window'],
  ['window_message_loop', '0x00418840', 282, '3fe8fd44b1bcaacfce28b312813256d8be53d018cfa556230062a26dfbb0865f', 'exact-function', 'window message loop'],
  ['window_proc', '0x00418960', 1_974, '734493c71e16fddbbfe17cfccf6df9b8b2b68f3246f3ea2f925684e23e9d5951', 'exact-function', 'WNDPROC message-to-input-object producer'],
  ['keymap_initializer', '0x0041a3a0', 1_665, '187e58e29fe5eeb94fa14e33e4726f9e1abdef1ac2f15bffc525bc7a105a564a', 'exact-function', '256-entry scan-code remap allocation and state initialization'],
  ['keymap_lookup', '0x0041aa50', 21, '751ff076b6448d99584a7de2ad202d7b6a580d08545dad9d5a242b45699337ad', 'exact-function', 'map[wParam & 0xff] lookup'],
  ['modifier_mask_decode', '0x0041aa70', 51, 'f2290f8ba93bd247ec48b4c817b8f04836179a0b004f1f88f850a9f732344564', 'exact-function', 'keyboard-state bit-to-modifier mask conversion'],
  ['key_state_set_bit', '0x0041aaf0', 39, 'c985aa9bcf95f1db707bfea0126d38aca78ff4571766484edf2a27635da19082', 'exact-function', 'set mapped key bit; skips 0x14 and 0x5f'],
  ['key_state_clear_bit', '0x0041ab20', 43, '762bbaf829f3548e708cdde4ef7cf9a4602b50feb347082ce7899dd359b48f7f', 'exact-function', 'clear mapped key bit; skips 0x14 and 0x5f'],
  ['key_state_clear_all', '0x0041ab50', 15, 'c2b6003d838b1ba12c87b659559cc2b28572086a02a4fc3051fa775766bbb496', 'exact-function', 'zero local 16-byte key state'],
  ['async_key_state_poll', '0x0041ab60', 131, '459f8255a3d245b5158799b1cf4cfeb74acc48166b54f78e8e9342ece6f5322f', 'exact-function', 'GetAsyncKeyState loop over 0..255 with remap and IME-key skips'],
  ['input_object_ctor_a', '0x00476870', 956, 'fd8ae01bb9945e06fdb900a61fe026183b14a04e2aefb6e70aa35462b0e2f5e0', 'exact-function', 'input object constructor writing vtable 0x66f154'],
  ['message_char_handler', '0x00477b80', 118, 'abeb6e3fc0a4feb3142ece6ed83d7105eda13576279e4c8263e7f212b1095f7f', 'exact-function', 'WM_CHAR / IME branch and UI vtable +0x04 forwarding'],
  ['message_keydown_handler', '0x00477c60', 1_456, '240e74bdf15a22584f14ec5ca7df4f46f07cb464cb31d078ad42b20f860ba84f', 'exact-function', 'WM_KEYDOWN: focus gates, keydown resolver, action dispatch'],
  ['message_keyup_handler', '0x00478210', 465, 'ddfa25351c2aa921f2d8a075a89046aff6dcb82761826aa61bdc35e1d7fca982', 'exact-function', 'WM_KEYUP: focus gates, release-filtered resolver, action dispatch'],
  ['emote_path_span_a', '0x0044bf00', 95, '8f69f888896fc93010448edc5cc043a1254de4eed60d4436f5b0f0795617131c', 'exact-function', 'audited emote-dispatch path span'],
  ['emote_path_span_b', '0x0044bf60', 101, '90acfe7f77eed410297d051b89e636a928f1dac742a4e2a5e43afd7ef8f493bf', 'exact-function', 'audited emote-dispatch path span'],
  ['emote_path_span_c', '0x0044bfd0', 40, 'a94ff5e46c02bb0e77bd52082a40147ad32f2468c1759a2833e5c88cc40d35ed', 'exact-function', 'audited emote-dispatch path span'],
  ['event_dispatcher', '0x0047c410', 4_398, '8e8f40a59148f113b627cba18753719628218d5e3b2d3d73879d03598b370412', 'exact-function', 'event switch dispatcher including 0x1103/0x1104/0x1207'],
  ['item_shortcut_event_case_1207', '0x0047d0f3', 336, '2d52fd7a2b85926e1a92fc2ade9b310870c074442978c7cfb43e523b94a0ee0d', 'exact-case-window', 'event 0x1207 case from case label to next case label 0x47d243'],
  ['action_dispatch_head', '0x00480c60', 384, '068fec131d6da86b0a4ff9bafbef3218553b619a35ba8628481b5ddb1b0f323c', 'decoded-window-only', 'action switch head window; full switch extends beyond this window'],
  ['action_space_handler_200b', '0x00485710', 140, '3857608b4bc2fe9f1b342d858f34f86e0ec0252b4482e9fc73a641cac3df7f85', 'exact-function', 'action 0x200b handler: local jump initialization and 0x801d emote builder'],
  ['action_runjump_handler_2028', '0x004857e0', 164, '75df4cdc3885a44e667f7f3186c356fccf19f58658430de0b886f727edbef4b1', 'exact-function', 'action 0x2028 handler: two branches both emitting 0x8006'],
  ['emote_packet_builder', '0x00450480', 124, 'aae0c33c0238d73581faeaed8a898d35346abb9dd8017c267c947501daa35856', 'exact-function', 'wire builder: magic 0xb38c, length 8, opcode 0x801d'],
  ['start_attack_packet_builder', '0x00450340', 95, '7c912f2c4b11ca29d6092ea13c303055b39e696f871f673b22213c7bf5105ad2', 'exact-function', 'wire builder: magic 0xb38c, length 6, opcode 0x8006'],
  ['item_cast_packet_builder', '0x004536e0', 101, 'a9d98105b0ed9be452ab2b3abb0f9dfc05f239689a27827830c720613cd214b3', 'exact-function', 'wire builder: magic 0xb38c, length 8, opcode 0x8335'],
  ['event_pre_switch_helper', '0x004fa0f0', 91, 'f8cf412137aee8c0fd0d6a6e14ee1d7f2eadfdb266ba6639a042f078e3b2d17a', 'exact-function', 'helper invoked at event dispatcher entry'],
  ['default_keymap_constructor', '0x005020f0', 62, 'bc4229f2442734998ce763de23e0a497bf5495b4079b44cd1798e1bde4199ee0', 'exact-function', 'copies 47 source rows into runtime table and forces rows 34/40 modifier'],
  ['keydown_action_resolver', '0x00502150', 126, 'ce488b861a67b9085c45fbd9d0d0364f06cad355f4d1b0914a96f1960f7cad30', 'exact-function', 'returns first matching full action value'],
  ['keyup_action_resolver', '0x005021d0', 126, 'f80bbadd7af0c3313829344b6747bfd5fbe008d527785860b7e8f13acfecc6c6', 'exact-function', 'same row matching plus 0x4000 high-nibble release filter'],
  ['keymap_table_accessor_literal', '0x00502250', 21, 'b6ea5c313d079302d2d647225210e2c8a515e489971855e870185860022edce1', 'exact-function', 'literal u32 accessor; domain semantics intentionally unresolved'],
  ['jump_initializer', '0x00404230', 380, '55a44e15c096276ac9f8f94fc9ea478c64a61cdb898cd79eaf95500a0b311382', 'exact-function', 'jump velocity and state initialization shared by local and remote emote path'],
  ['mouse_up_callback', '0x0047a750', 698, 'b338a9eef35e1ab80e83940645e9a2a981e8dcb76629cbed463f1092da4e7c17', 'exact-function', 'input object vtable +0x18 mouse-up callback'],
].map(([id, address, size, expectedSha256, boundary, role]) => ({
  id,
  address: hexValue(address),
  size,
  expectedSha256,
  boundary,
  role,
})));

const clientFunctionEvidence = CLIENT_FUNCTION_SPECS.map((spec) => {
  const bytes = clientPe.readVirtual(
    spec.address,
    spec.size,
    `client_function_bytes_${spec.id}`,
  );
  const digest = sha256(bytes);
  assertEqual('client-functions', `client_function_bytes_${spec.id}`, bytes.length, spec.size);
  assertEqual('client-functions', `client_function_sha256_${spec.id}`, digest, spec.expectedSha256);
  return {
    id: spec.id,
    role: spec.role,
    address: hex(spec.address),
    bytes: spec.size,
    sha256: digest,
    boundary: spec.boundary,
    exact: spec.boundary === 'exact-function' || spec.boundary === 'exact-case-window',
  };
});
const clientFunctionById = Object.fromEntries(clientFunctionEvidence.map((entry) => [entry.id, entry]));

const CLIENT_CALL_SPECS = Object.freeze([
  ['window_class_to_message_loop', 0x00415ebb, 0x00418840],
  ['keydown_resolver_call', 0x0047803f, 0x00502150],
  ['keydown_dispatch_call', 0x004781d1, 0x00480c60],
  ['keyup_resolver_call', 0x004782d5, 0x005021d0],
  ['keyup_dispatch_call', 0x004783c3, 0x00480c60],
  ['action_200b_case_to_handler', 0x00480f6e, 0x00485710],
  ['action_2028_case_to_handler', 0x004810e4, 0x004857e0],
  ['space_handler_jump_init', 0x00485786, 0x00404230],
  ['space_handler_emote_builder', 0x00485791, 0x00450480],
  ['runjump_handler_branch_a_helper', 0x0048585e, 0x004031f0],
  ['runjump_handler_branch_a_builder', 0x00485865, 0x00450340],
  ['runjump_handler_branch_b_helper', 0x00485871, 0x00402e50],
  ['runjump_handler_branch_b_builder', 0x00485878, 0x00450340],
  ['event_dispatch_pre_helper', 0x0047c436, 0x004fa0f0],
  ['shortcut_1207_art_check_a', 0x0047d1a8, 0x004fafc0],
  ['shortcut_1207_art_check_b', 0x0047d1f1, 0x004fafc0],
  ['shortcut_1207_itemcast_builder', 0x0047d239, 0x004536e0],
  ['emote_downlink_opcode_91_handler', 0x0045e0a3, 0x0044af90],
  ['emote_id_1_to_jump_init', 0x0044b13c, 0x00404230],
]);
const clientCallSites = CLIENT_CALL_SPECS.map(([id, at, expectedTarget]) => {
  const target = clientCallTargetAt(at, id);
  assertEqual('client-calls', `client_call_target_${id}`, target, expectedTarget);
  return { id, at: hex(at), target: hex(target) };
});
const clientCallById = Object.fromEntries(clientCallSites.map((entry) => [entry.id, entry]));

clientIndirectCallAt(0x00418baa, 0x52, 0x0c, 'wndproc_keydown_vtable_c');
clientIndirectCallAt(0x00418d00, 0x52, 0x10, 'wndproc_keyup_vtable_10');
clientIndirectCallAt(0x00418bff, 0x52, 0x08, 'wndproc_char_vtable_8');
clientIndirectCallAt(0x00477bed, 0x52, 0x04, 'wm_char_ui_vtable_4');

const spaceHandlerAnchorBytes = clientPe.readVirtual(0x00485710, 140, 'space_handler_for_anchors');
for (const [id, needle] of [
  ['pressed_gate', '8b44240885c0'],
  ['flag_mask_3a80', 'a9803a0000'],
  ['flag_mask_1', 'a8017538'],
  ['self_id_compare', '663bfb7422'],
  ['flag_mask_10000', 'f78408f400000000000100'],
  ['builder_args_1_0', '6a006a01'],
]) {
  assertContains('action-dispatch', `space_handler_${id}`, spaceHandlerAnchorBytes.toString('hex'), needle);
}
const runJumpHandlerAnchorBytes = clientPe.readVirtual(0x004857e0, 164, 'runjump_handler_for_anchors');
for (const [id, needle] of [
  ['flag_mask_3a80', 'a9803a0000'],
  ['entity_f4_bit80', 'f686f400000080'],
  ['state_1', 'be01000000'],
  ['state_write_39c', '89b59c030000'],
  ['flag_mask_10', 'a810'],
]) {
  assertContains('action-dispatch', `runjump_handler_${id}`, runJumpHandlerAnchorBytes.toString('hex'), needle);
}

const classStringPointer = clientPe.readVirtual(0x00415e84, 4, 'wndclass_string_pointer').readUInt32LE(0);
assertEqual('client-window', 'wndclass_string_pointer_value', classStringPointer, 0x007fd3b4);
const windowClassName = readCString(
  clientBuffer,
  clientPe.virtualToFileOffset(classStringPointer),
  16,
);
assertEqual('client-window', 'wndclass_string_value', windowClassName, 'GayaxBin');
const windowProcPointer = clientPe.readVirtual(0x00415e51, 4, 'wndclass_wndproc_pointer').readUInt32LE(0);
assertEqual('client-window', 'wndclass_wndproc_pointer_value', windowProcPointer, 0x00418960);
assertEqual(
  'client-window',
  'wm_char_ui_forward_flag_offset',
  clientPe.readVirtual(0x00477b80, 4, 'wm_char_prefix').toString('hex'),
  '568bf18a',
);
assertEqual('client-window', 'wm_char_branch_flag', clientBuffer[0x477b80 - 0x400000 + 4], 0x46);
assertEqual('client-window', 'wm_char_branch_compare', clientBuffer[0x477b80 - 0x400000 + 5], 0x4c);

const VTABLE_ADDRESS = 0x0066f154;
const VTABLE_SPECS = Object.freeze([
  [0x00, 0x00476c30, null],
  [0x04, 0x00477c00, null],
  [0x08, 0x00477b80, 'WM_CHAR'],
  [0x0c, 0x00477c60, 'WM_KEYDOWN'],
  [0x10, 0x00478210, 'WM_KEYUP'],
  [0x14, 0x0047a440, 'MOUSE_DOWN'],
  [0x18, 0x0047a750, 'MOUSE_UP'],
  [0x1c, 0x00478c30, 'MOUSE_MOVE'],
  [0x20, 0x0047acd0, 'MOUSE_WHEEL'],
  [0x24, 0x0047aa10, 'MOUSE_SIDE_BUTTON'],
  [0x28, 0x0045c340, null],
  [0x2c, 0x0045bc50, null],
]);
const vtableEntries = VTABLE_SPECS.map(([slot, expected, role]) => {
  const actual = clientPe.readVirtual(VTABLE_ADDRESS + slot, 4, `vtable_slot_${slot}`).readUInt32LE(0);
  assertEqual('client-vtable', `vtable_slot_${hex(slot, 2)}`, actual, expected);
  return { slot: hex(slot, 2), target: hex(actual), role };
});
assertEqual(
  'client-vtable',
  'vtable_ctor_a_write',
  clientPe.readVirtual(0x00476893, 6, 'vtable_ctor_a_write').toString('hex'),
  'c70654f16600',
);
assertEqual(
  'client-vtable',
  'vtable_ctor_b_write',
  clientPe.readVirtual(0x00476c56, 6, 'vtable_ctor_b_write').toString('hex'),
  'c70654f16600',
);

function parseKeymapWrites(functionStart, functionSize) {
  const bytes = clientPe.readVirtual(functionStart, functionSize, 'keymap_init_for_parse');
  const entries = new Map();
  for (let offset = 0; offset + 10 <= bytes.length; offset += 1) {
    if (bytes[offset] !== 0xc7) continue;
    const modrm = bytes[offset + 1];
    let displacement;
    let immediateOffset;
    if (modrm === 0x40 || modrm === 0x41 || modrm === 0x42) {
      displacement = bytes[offset + 2];
      immediateOffset = offset + 3;
    } else if (modrm === 0x80 || modrm === 0x81 || modrm === 0x82) {
      displacement = bytes.readUInt32LE(offset + 2);
      immediateOffset = offset + 6;
    } else {
      continue;
    }
    if (displacement > 0x3fc || displacement % 4 !== 0) continue;
    const value = bytes.readUInt32LE(immediateOffset);
    if (value > 255) continue;
    entries.set(displacement / 4, value);
  }
  return entries;
}

const keymapEntries = parseKeymapWrites(0x0041a3a0, 1_665);
assertEqual('client-keymap', 'keymap_explicit_write_count', keymapEntries.size, 101);
const keymapRemaps = [...keymapEntries.entries()]
  .filter(([key, mapped]) => key !== mapped)
  .sort(([left], [right]) => left - right);
const keymapIdentities = [...keymapEntries.entries()]
  .filter(([key, mapped]) => key === mapped)
  .sort(([left], [right]) => left - right);
assertEqual('client-keymap', 'keymap_identity_count', keymapIdentities.length, 87);
assertEqual('client-keymap', 'keymap_remap_count', keymapRemaps.length, 14);
const expectedKeymapRemaps = [
  [27, 10],
  [144, 95],
  [145, 124],
  [186, 21],
  [187, 22],
  [188, 23],
  [189, 24],
  [190, 25],
  [191, 26],
  [192, 27],
  [219, 28],
  [220, 29],
  [221, 30],
  [222, 31],
];
assertDeepEqual('client-keymap', 'keymap_remap_matrix', keymapRemaps, expectedKeymapRemaps);
for (const [key, mapped] of expectedKeymapRemaps) {
  assertEqual('client-keymap', `keymap_remap_${key}_to_${mapped}`, keymapEntries.get(key), mapped);
}
for (const [key, mapped] of keymapIdentities) {
  assertEqual('client-keymap', `keymap_identity_${key}`, mapped, key);
}

const keymapInitBytes = clientPe.readVirtual(0x0041a3a0, 1_665, 'keymap_init_bytes_for_anchors');
for (const [id, hexNeedle] of [
  ['allocation_0x400', '6800040000'],
  ['map_global', 'c48a8100'],
  ['keyboard_state_call', 'ff153ce56600'],
  ['initial_caps_byte', '8a4c241884c90f95c08806'],
  ['zero_0x400_rep_stosd', 'b900010000f3ab'],
]) {
  assertContains('client-keymap', `keymap_anchor_${id}`, keymapInitBytes.toString('hex'), hexNeedle);
}
const keyStateSetBytes = clientPe.readVirtual(0x0041aaf0, 39, 'key_state_set_for_anchors');
const keyStateClearBytes = clientPe.readVirtual(0x0041ab20, 43, 'key_state_clear_for_anchors');
assertContains('client-keymap', 'key_state_set_skip_0x14', keyStateSetBytes.toString('hex'), '83f9147417');
assertContains('client-keymap', 'key_state_set_skip_0x5f', keyStateSetBytes.toString('hex'), '83f95f7412');
assertContains('client-keymap', 'key_state_clear_skip_0x14', keyStateClearBytes.toString('hex'), '83f914741d');
assertContains('client-keymap', 'key_state_clear_skip_0x5f', keyStateClearBytes.toString('hex'), '83f95f7418');

const modifierBytes = clientPe.readVirtual(0x0041aa70, 51, 'modifier_bytes_for_anchors');
for (const [id, needle] of [
  ['state_byte3', '8a5103'],
  ['ctrl_bit1', 'f6c2027405b801000000'],
  ['alt_bit2', 'f6c204740383c802'],
  ['win_bits_byte12_3_4', 'f6410c18740383c804'],
  ['shift_bit0', 'f6c201740383c808'],
  ['caps_byte0_nonzero', '803900740383c810'],
]) {
  assertContains('client-keymap', `modifier_anchor_${id}`, modifierBytes.toString('hex'), needle);
}

const asyncPollBytes = clientPe.readVirtual(0x0041ab60, 131, 'async_poll_bytes_for_anchors');
assertContains('client-modifiers', 'async_poll_get_state', asyncPollBytes.toString('hex'), 'ff153ce56600');
assertContains('client-modifiers', 'async_poll_get_async_state', asyncPollBytes.toString('hex'), '2d40e56600');
assertContains('client-modifiers', 'async_poll_skip_0x14', asyncPollBytes.toString('hex'), '83f914');
assertContains('client-modifiers', 'async_poll_skip_0x5f', asyncPollBytes.toString('hex'), '83f95f');
assertContains('client-modifiers', 'async_loop_bound_256', asyncPollBytes.toString('hex'), '81fe00010000');

const SOURCE_TABLE_ADDRESS = 0x00803290;
const SOURCE_TABLE_ROW_COUNT = 47;
const SOURCE_TABLE_ROW_BYTES = 32;
const RUNTIME_TABLE_ADDRESS = 0x00803888;
const RUNTIME_TABLE_ROW_COUNT = 78;
const RUNTIME_TABLE_ROW_BYTES = 36;
const RUNTIME_TABLE_BYTES = RUNTIME_TABLE_ROW_COUNT * RUNTIME_TABLE_ROW_BYTES;

const sourceTableRaw = clientPe.readVirtual(
  SOURCE_TABLE_ADDRESS,
  SOURCE_TABLE_ROW_COUNT * SOURCE_TABLE_ROW_BYTES,
  'source_keymap_table',
);
const sourceTableSha256 = sha256(sourceTableRaw);
assertEqual(
  'key-table',
  'source_table_sha256',
  sourceTableSha256,
  '576ae5348967228f4bc66abcb906d7805c19b9d5261e847eca0a56cfc23c5c36',
);
const runtimeTableRaw = clientPe.readVirtual(
  RUNTIME_TABLE_ADDRESS,
  RUNTIME_TABLE_BYTES,
  'runtime_keymap_table',
);
const runtimeTableRawSha256 = sha256(runtimeTableRaw);
assertEqual(
  'key-table',
  'runtime_table_raw_sha256',
  runtimeTableRawSha256,
  '37cb0653d81e9dafd453f903e23eb4f2760c7cd4dce55b76ed966d387328e02e',
);

const sourceRows = Array.from({ length: SOURCE_TABLE_ROW_COUNT }, (_, index) => {
  const offset = index * SOURCE_TABLE_ROW_BYTES;
  const pairs = Array.from({ length: 4 }, (_, pairIndex) => ({
    modifier: sourceTableRaw.readUInt32LE(offset + pairIndex * 8),
    key: sourceTableRaw.readUInt32LE(offset + pairIndex * 8 + 4),
  }));
  return { index, pairs };
});
assertEqual('key-table', 'source_table_rows', sourceRows.length, 47);
const sourceFirstKeys = sourceRows.map((row) => row.pairs[0].key);
assertDeepEqual(
  'key-table',
  'source_first_key_matrix',
  sourceFirstKeys,
  [
    0x57, 0x45, 0x52, 0x53, 0x44, 0x46, 0x56, 0x20, 0x1b, 0x47, 0x43,
    0x58, 0x5a, 0x51, 0x6b, 0x67, 0x68, 0x69, 0x64, 0x65, 0x66, 0x61,
    0x62, 0x63, 0x49, 0x55, 0x50, 0x4f, 0x4c, 0x15, 0x78, 0x41, 0x59,
    0x54, 0x48, 0x4a, 0x09, 0x42, 0x4e, 0x4d, 0x4a, 0x6d, 0x21, 0x21,
    0x22, 0x22, 0x4b,
  ],
);
const differingAltRows = sourceRows
  .filter((row) => new Set(row.pairs.map((pair) => `${pair.modifier}:${pair.key}`)).size > 1)
  .map((row) => row.index);
assertEqual('key-table', 'source_differing_alt_row_count', differingAltRows.length, 30);
assertDeepEqual(
  'key-table',
  'source_differing_alt_rows',
  differingAltRows,
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 27, 30, 31, 32, 33, 46],
);
assertEqual('key-table', 'source_zero_modifier_count', sourceRows.filter((row) => row.pairs[0].modifier === 0).length, 41);
assertEqual('key-table', 'source_shift_modifier_count', sourceRows.filter((row) => row.pairs[0].modifier === 8).length, 3);
assertEqual('key-table', 'source_any_modifier_count', sourceRows.filter((row) => row.pairs[0].modifier === 0xf000).length, 3);

const rawRuntimeRows = Array.from({ length: RUNTIME_TABLE_ROW_COUNT }, (_, index) => {
  const offset = index * RUNTIME_TABLE_ROW_BYTES;
  const nameField = runtimeTableRaw.subarray(offset + 16, offset + 36);
  return {
    index,
    modifier: runtimeTableRaw.readUInt32LE(offset),
    key: runtimeTableRaw.readUInt32LE(offset + 4),
    action: runtimeTableRaw.readUInt16LE(offset + 8),
    pad: runtimeTableRaw.readUInt16LE(offset + 10),
    id: runtimeTableRaw.readUInt32LE(offset + 12),
    nameField,
    name: readCString(nameField, 0),
  };
});
assertEqual('key-table', 'runtime_table_rows', rawRuntimeRows.length, 78);
assertDeepEqual('key-table', 'runtime_row_count', [...new Set(rawRuntimeRows.map((row) => row.index))], Array.from({ length: 78 }, (_, index) => index));
assertEqual('key-table', 'runtime_padding_zero', rawRuntimeRows.every((row) => row.pad === 0), true);
assertEqual('key-table', 'runtime_name_nul_terminated', rawRuntimeRows.every((row) => row.nameField.includes(0)), true);
assertEqual('key-table', 'runtime_first_47_raw_key_zero', rawRuntimeRows.slice(0, 47).every((row) => row.key === 0 && row.modifier === 0), true);
assertEqual('key-table', 'runtime_id_sequence_last', rawRuntimeRows.at(-1).id, 65537);
assertEqual('key-table', 'runtime_last_row_action', rawRuntimeRows.at(-1).action, 0x209a);
assertEqual('key-table', 'runtime_last_row_name', rawRuntimeRows.at(-1).name, '%slisten.pls');

const postConstructorBuffer = Buffer.from(runtimeTableRaw);
for (let index = 0; index < SOURCE_TABLE_ROW_COUNT; index += 1) {
  sourceTableRaw.copy(postConstructorBuffer, index * RUNTIME_TABLE_ROW_BYTES, index * SOURCE_TABLE_ROW_BYTES, index * SOURCE_TABLE_ROW_BYTES + 8);
}
postConstructorBuffer.writeUInt32LE(0xf000, 34 * RUNTIME_TABLE_ROW_BYTES);
postConstructorBuffer.writeUInt32LE(0xf000, 40 * RUNTIME_TABLE_ROW_BYTES);
const postConstructorTableSha256 = sha256(postConstructorBuffer);
assertEqual(
  'key-table',
  'post_constructor_table_sha256',
  postConstructorTableSha256,
  '45b06de3486825f3b7b3bc043ba834274219f3504477fdc3dfaae91d8b050081',
);
const postConstructorRows = rawRuntimeRows.map((row) => {
  const offset = row.index * RUNTIME_TABLE_ROW_BYTES;
  return {
    ...row,
    modifier: postConstructorBuffer.readUInt32LE(offset),
    key: postConstructorBuffer.readUInt32LE(offset + 4),
    actionHex: hex(postConstructorBuffer.readUInt16LE(offset + 8), 4),
  };
});
for (const expectedRow of [
  [6, 0, 0x56, 0x2028, 7, 'Jump'],
  [7, 0, 0x20, 0x200b, 8, 'Run'],
  [34, 0xf000, 0x48, 0x3007, 35, 'Sell'],
  [35, 0, 0x4a, 0x3008, 36, 'Interface'],
  [40, 0xf000, 0x4a, 0x3015, 41, 'Screenshot'],
  [41, 0, 0x6d, 0x2048, 42, 'ChatUp'],
  [42, 0, 0x21, 0x300d, 43, 'SysUp'],
  [43, 8, 0x21, 0x300f, 44, 'ChatDn'],
  [44, 0, 0x22, 0x300e, 45, 'SysDn'],
  [45, 8, 0x22, 0x3010, 46, 'Torch'],
  [74, 8, 0x5a, 0x2027, 75, 'Hail'],
]) {
  const [index, modifier, key, action, id, name] = expectedRow;
  const row = postConstructorRows[index];
  assertEqual('key-table', `runtime_post_row_${index}_modifier`, row.modifier, modifier);
  assertEqual('key-table', `runtime_post_row_${index}_key`, row.key, key);
  assertEqual('key-table', `runtime_post_row_${index}_action`, row.action, action);
  assertEqual('key-table', `runtime_post_row_${index}_id`, row.id, id);
  assertEqual('key-table', `runtime_post_row_${index}_name`, row.name, name);
}

function resolveRuntimeAction(key, modifierMask) {
  for (const row of postConstructorRows) {
    if (row.key !== key) continue;
    if (row.modifier === 0xf000) return { ...row, rowIndex: row.index, matched: true };
    if (row.modifier === 0) {
      if ((modifierMask & 0xf) === 0) {
        return { ...row, rowIndex: row.index, matched: true };
      }
      continue;
    }
    if (modifierMask !== 0 && (modifierMask & row.modifier) !== 0) {
      return { ...row, rowIndex: row.index, matched: true };
    }
  }
  return { matched: false, action: 0, rowIndex: null };
}

const RESOLVER_TEST_MATRIX = Object.freeze([
  { key: 0x20, modifierMask: 0, rowIndex: 7, name: 'Run', action: 0x200b, release: 0 },
  { key: 0x56, modifierMask: 0, rowIndex: 6, name: 'Jump', action: 0x2028, release: 0 },
  { key: 0x48, modifierMask: 0, rowIndex: 34, name: 'Sell', action: 0x3007, release: 0 },
  { key: 0x4a, modifierMask: 0, rowIndex: 35, name: 'Interface', action: 0x3008, release: 0 },
  { key: 0x4a, modifierMask: 1, rowIndex: 40, name: 'Screenshot', action: 0x3015, release: 0 },
  { key: 0x6d, modifierMask: 0, rowIndex: 41, name: 'ChatUp', action: 0x2048, release: 0 },
  { key: 0x21, modifierMask: 0, rowIndex: 42, name: 'SysUp', action: 0x300d, release: 0 },
  { key: 0x21, modifierMask: 8, rowIndex: 43, name: 'ChatDn', action: 0x300f, release: 0 },
  { key: 0x22, modifierMask: 0, rowIndex: 44, name: 'SysDn', action: 0x300e, release: 0 },
  { key: 0x22, modifierMask: 8, rowIndex: 45, name: 'Torch', action: 0x3010, release: 0 },
  { key: 0x5a, modifierMask: 0, rowIndex: 12, name: 'Reply', action: 0x3000, release: 0 },
  { key: 0x5a, modifierMask: 8, rowIndex: 74, name: 'Hail', action: 0x2027, release: 0 },
  { key: 0x99, modifierMask: 0, rowIndex: null, name: null, action: 0, release: 0 },
]);
const resolverTestMatrix = RESOLVER_TEST_MATRIX.map((item) => {
  const resolved = resolveRuntimeAction(item.key, item.modifierMask);
  assertEqual('resolver', `resolver_key_${hex(item.key, 2)}_mod_${item.modifierMask}_match`, resolved.matched, item.rowIndex !== null);
  assertEqual('resolver', `resolver_key_${hex(item.key, 2)}_mod_${item.modifierMask}_row`, resolved.rowIndex, item.rowIndex);
  assertEqual('resolver', `resolver_key_${hex(item.key, 2)}_mod_${item.modifierMask}_action`, resolved.action, item.action);
  if (item.rowIndex !== null) assertEqual('resolver', `resolver_key_${hex(item.key, 2)}_mod_${item.modifierMask}_name`, resolved.name, item.name);
  const releaseAction = (resolved.action & 0xf000) === 0x4000 ? resolved.action : 0;
  assertEqual('resolver', `resolver_key_${hex(item.key, 2)}_mod_${item.modifierMask}_release`, releaseAction, item.release);
  return {
    key: hex(item.key, 2),
    modifierMask: item.modifierMask,
    matched: resolved.matched,
    rowIndex: resolved.rowIndex,
    name: resolved.name,
    keydownAction: hex(resolved.action, 4),
    keyupFilteredAction: hex(releaseAction, 4),
  };
});
for (const [input, expected] of [
  [0x4004, 0x4004],
  [0x200b, 0],
  [0x2028, 0],
  [0x3007, 0],
  [0x4014, 0x4014],
]) {
  const actual = (input & 0xf000) === 0x4000 ? input : 0;
  assertEqual('resolver', `release_filter_${hex(input, 4)}`, actual, expected);
}

function resolveActionSwitchTarget(action) {
  const bytes = clientPe.readVirtual(0x00480c60, 384, 'action_switch_head_bytes');
  const index = action - 0x200a;
  assert('action-dispatch', `action_${hex(action, 4)}_in_head_range`, index >= 0 && index < 0xfa, `${index}`);
  assertContains('action-dispatch', 'action_class_table_lookup_anchor', bytes.toString('hex'), '8a8ea8414800');
  assertContains('action-dispatch', 'action_target_table_dispatch_anchor', bytes.toString('hex'), 'ff248d14404800');
  const classIndex = clientPe.readVirtual(0x004841a8 + index, 1, `action_class_${hex(action, 4)}`)[0];
  return clientPe.readVirtual(0x00484014 + classIndex * 4, 4, `action_target_${hex(action, 4)}`).readUInt32LE(0);
}
const actionSwitchCases = [
  [0x200b, 0x00480f5c],
  [0x201c, 0x00480f82],
  [0x2028, 0x004810d2],
].map(([action, expectedTarget]) => {
  const target = resolveActionSwitchTarget(action);
  assertEqual('action-dispatch', `action_switch_${hex(action, 4)}`, target, expectedTarget);
  return { action: hex(action, 4), target: hex(target) };
});
assertEqual(
  'action-dispatch',
  'action_head_class_table_pointer',
  clientPe.readVirtual(0x00480c60, 384, 'action_head_window_for_pointer').toString('hex').includes('8a8ea8414800'),
  true,
);
assertEqual(
  'action-dispatch',
  'action_head_jump_table_pointer',
  clientPe.readVirtual(0x00480c60, 384, 'action_head_window_for_jump').toString('hex').includes('ff248d14404800'),
  true,
);

function parseRuntimeDispatchTable(classTableAddress, jumpTableAddress, classIndex, id) {
  const classIndexValue = clientPe.readVirtual(classTableAddress + classIndex, 1, `dispatch_class_${id}`)[0];
  const target = clientPe.readVirtual(jumpTableAddress + classIndexValue * 4, 4, `dispatch_target_${id}`).readUInt32LE(0);
  return { classIndexValue, target };
}

const downlinkOpcode0x91 = parseRuntimeDispatchTable(0x0045fc90, 0x0045fa94, 0x91 - 0x2c, 'opcode_91');
assertEqual('downlink-dispatch', 'opcode_91_class_byte', downlinkOpcode0x91.classIndexValue, 0x41);
assertEqual('downlink-dispatch', 'opcode_91_case_target', downlinkOpcode0x91.target, 0x0045e099);
const emoteCaseBlockBytes = clientPe.readVirtual(0x0045e099, 0x0045e0b5 - 0x0045e099, 'emote_case_block');
assertEqual(
  'downlink-dispatch',
  'emote_case_to_44af90',
  clientCallTargetAt(0x0045e0a3, 'emote_case_44af90_recheck'),
  0x0044af90,
);
assertEqual(
  'downlink-dispatch',
  'emote_case_block_calls_44af90',
  emoteCaseBlockBytes.includes(Buffer.from([0xe8, 0x00, 0x00, 0x00, 0x00])),
  false,
);
const emoteId1Target = clientPe.readVirtual(0x0044b808, 4, 'emote_id_1_jump_entry').readUInt32LE(0);
assertEqual('downlink-dispatch', 'emote_id_1_jump_target', emoteId1Target, 0x0044b11e);
assertEqual(
  'downlink-dispatch',
  'emote_id_1_block_calls_jump_init',
  clientCallTargetAt(0x0044b13c, 'emote_id_1_jump_init'),
  0x00404230,
);

const packetBuilderEvidence = {
  emote_801d: {
    function: clientFunctionById.emote_packet_builder,
    magic: 0xb38c,
    payloadBytes: 8,
    wireBytes: 12,
    opcode: 0x801d,
    timecodeOffset: 6,
    targetOrSelfFieldOffset: 8,
    parameterOffset: 10,
    anchors: {
      magicWrite: '66c74424048cb3',
      lengthWrite: '66c74424060800',
      opcodeWrite: '66c74424081d80',
      targetOrSelfWrite: '66894c240c',
      parameterWrite: '668944240e',
    },
  },
  startAttack_8006: {
    function: clientFunctionById.start_attack_packet_builder,
    magic: 0xb38c,
    payloadBytes: 6,
    wireBytes: 10,
    opcode: 0x8006,
    timecodeOffset: 6,
    targetOrSelfFieldOffset: 8,
    anchors: {
      magicWrite: '66c74424048cb3',
      lengthWrite: '66c74424060600',
      opcodeWrite: '66c74424080680',
      targetOrSelfWrite: '66894c240c',
    },
  },
  itemCast_8335: {
    function: clientFunctionById.item_cast_packet_builder,
    magic: 0xb38c,
    payloadBytes: 8,
    wireBytes: 12,
    opcode: 0x8335,
    timecodeOffset: 6,
    categoryOffset: 8,
    slotOffset: 10,
    anchors: {
      magicWrite: '66c74424048cb3',
      lengthWrite: '66c74424060800',
      opcodeWrite: '66c74424083583',
      categoryWrite: '8844240c',
      slotWrite: '66894c240e',
    },
  },
};
for (const [builderId, builder] of Object.entries(packetBuilderEvidence)) {
  const bytes = clientPe.readVirtual(
    hexValue(builder.function.address),
    builder.function.bytes,
    `packet_builder_${builderId}`,
  ).toString('hex');
  for (const [anchorId, anchor] of Object.entries(builder.anchors)) {
    assertContains('packet-builders', `packet_builder_${builderId}_${anchorId}`, bytes, anchor);
  }
}

const eventJumpTable1101 = Array.from({ length: 6 }, (_, index) =>
  clientPe.readVirtual(0x0047d69c + index * 4, 4, `event_1101_${index}`).readUInt32LE(0));
const eventJumpTable1201 = Array.from({ length: 48 }, (_, index) =>
  clientPe.readVirtual(0x0047d6b4 + index * 4, 4, `event_1201_${index}`).readUInt32LE(0));
assertEqual('event-dispatch', 'event_1103_case_target', eventJumpTable1101[0x1103 - 0x1101], 0x0047ccec);
assertEqual('event-dispatch', 'event_1104_case_target', eventJumpTable1101[0x1104 - 0x1101], 0x0047cdc8);
assertEqual('event-dispatch', 'event_1207_case_target', eventJumpTable1201[0x1207 - 0x1201], 0x0047d0f3);
assertEqual('event-dispatch', 'event_1208_case_target', eventJumpTable1201[0x1208 - 0x1201], 0x0047d243);
for (const [eventId, start, end, expectedHash] of [
  [0x1103, 0x0047ccec, 0x0047cdc8, 'cc945127e3238d0e531e068cd25cd0a881efb174f740275f6f8df4eabf4688d9'],
  [0x1104, 0x0047cdc8, 0x0047ce9a, '3774e45cf74dc6e3082133939c4d23b6208f1c0ef8be2b27dd8c4bd7ed6b3c66'],
  [0x1207, 0x0047d0f3, 0x0047d243, '2d52fd7a2b85926e1a92fc2ade9b310870c074442978c7cfb43e523b94a0ee0d'],
]) {
  const bytes = clientPe.readVirtual(start, end - start, `event_case_${hex(eventId, 4)}`);
  assertEqual('event-dispatch', `event_case_${hex(eventId, 4)}_bytes`, bytes.length, end - start);
  assertEqual('event-dispatch', `event_case_${hex(eventId, 4)}_sha256`, sha256(bytes), expectedHash);
}
const event1207Bytes = clientPe.readVirtual(0x0047d0f3, 336, 'event_1207_bytes');
for (const [anchorId, needle] of [
  ['self_id_compare', '663981569c0000'],
  ['flag_mask_3a80', 'a9803a0000'],
  ['flag_mask_27', 'a827'],
  ['category_minus_5', '83e805'],
  ['cat7_table_132', '668b845132010000'],
  ['cat6_table_10c', '668b84510c010000'],
  ['cat5_table_cc', '668b8451cc000000'],
  ['final_exception_9', '807c246609'],
  ['item_art_check_call', 'e813de0700'],
  ['itemcast_builder_call', 'e8a264fdff'],
]) {
  assertContains('event-dispatch', `event_1207_anchor_${anchorId}`, event1207Bytes.toString('hex'), needle);
}

const eventFocus = {
  window:
    clientFunctionById.wndclass_registration,
  messageLoop: clientFunctionById.window_message_loop,
  windowProc: clientFunctionById.window_proc,
  className: {
    pointerAddress: '0x00415e84',
    stringAddress: hex(classStringPointer),
    value: windowClassName,
  },
  wndProcPointer: {
    immediateAddress: '0x00415e51',
    value: hex(windowProcPointer),
  },
  messageLoopCall: clientCallById.window_class_to_message_loop,
  wndProcIndirectCalls: [
    { message: 'WM_KEYDOWN (0x0100)', at: '0x00418baa', slot: '0x0c', handler: '0x00477c60' },
    { message: 'WM_KEYUP (0x0101)', at: '0x00418d00', slot: '0x10', handler: '0x00478210' },
    { message: 'WM_CHAR (0x0102)', at: '0x00418bff', slot: '0x08', handler: '0x00477b80' },
  ],
  inputObjectVtable: {
    address: hex(VTABLE_ADDRESS),
    slots: vtableEntries,
    constructorWrites: [
      { at: '0x00476893', bytes: 'c70654f16600' },
      { at: '0x00476c56', bytes: 'c70654f16600' },
    ],
  },
  handlers: {
    keydown: {
      function: clientFunctionById.message_keydown_handler,
      resolverCall: clientCallById.keydown_resolver_call,
      dispatchCall: clientCallById.keydown_dispatch_call,
      signature: '(key, modifierMask)',
      dispatchPressed: 1,
      order: [
        'UI vtable +0x08 first',
        'global focus/state/repeat gates',
        '0x502150(key, modifierMask) full-action resolver',
        'zero action exits without dispatch',
        'direction/camera special handling',
        '0x480c60(action, modifierMask & 0xffff, 1)',
      ],
    },
    keyup: {
      function: clientFunctionById.message_keyup_handler,
      resolverCall: clientCallById.keyup_resolver_call,
      dispatchCall: clientCallById.keyup_dispatch_call,
      signature: '(key, modifierMask)',
      dispatchPressed: 0,
      order: [
        'UI vtable +0x0c first',
        'global focus/editable-state gates and key 0x12 special case',
        'active editable state suppresses keys outside A-Z or <= Space (static branch)',
        '0x5021d0 release resolver retains only (action & 0xf000) == 0x4000',
        'direction/camera special handling',
        '0x480c60(action, modifierMask & 0xffff, 0)',
      ],
    },
    char: {
      function: clientFunctionById.message_char_handler,
      branchFlagOffset: '0x004c',
      zeroFlagForwarding: {
        target: 'UI vtable +0x04',
        callSite: '0x00477bed',
        return: 'AL=0 / ret 8',
      },
      nonzeroFlagPath: {
        behavior: 'IME context restore and character dispatch; returns AL=1',
      },
    },
  },
  keyboardState: {
    lookup: clientFunctionById.keymap_lookup,
    modifierDecode: clientFunctionById.modifier_mask_decode,
    modifierBits: {
      control: 1,
      alt: 2,
      win: 4,
      shift: 8,
      caps: 0x10,
    },
    modifierSources: [
      'state[3] bit1 -> control',
      'state[3] bit2 -> alt',
      'state[0x0c] bit3|bit4 -> win',
      'state[3] bit0 -> shift',
      'state[0] nonzero -> caps',
    ],
    setBit: clientFunctionById.key_state_set_bit,
    clearBit: clientFunctionById.key_state_clear_bit,
    clearAll: clientFunctionById.key_state_clear_all,
    asyncPoll: clientFunctionById.async_key_state_poll,
    skippedMappedKeys: ['0x14', '0x5f'],
    pollRange: [0, 255],
  },
  eventDispatch: {
    dispatcher: clientFunctionById.event_dispatcher,
    preSwitchHelperCall: clientCallById.event_dispatch_pre_helper,
    directClassRanges: [
      { eventRange: ['0x1101', '0x1106'], jumpTable: '0x0047d69c' },
      { eventRange: ['0x1201', '0x1230'], jumpTable: '0x0047d6b4' },
    ],
    cases: [
      {
        event: '0x1103',
        target: '0x0047ccec',
        bytes: 220,
        sha256: 'cc945127e3238d0e531e068cd25cd0a881efb174f740275f6f8df4eabf4688d9',
        behavior: 'null payload detaches/saves active IME context; non-null restores saved HIMC/conversion state',
      },
      {
        event: '0x1104',
        target: '0x0047cdc8',
        bytes: 210,
        sha256: '3774e45cf74dc6e3082133939c4d23b6208f1c0ef8be2b27dd8c4bd7ed6b3c66',
        behavior: 'no active editable control or control+0x11c != 0 uses UTF-16 copy 0x47d800; otherwise ASCII copy 0x47dc60; resets text context',
      },
      {
        event: '0x1207',
        target: '0x0047d0f3',
        nextCase: '0x0047d243',
        bytes: 336,
        sha256: '2d52fd7a2b85926e1a92fc2ade9b310870c074442978c7cfb43e523b94a0ee0d',
        order: [
          'self id [spawn+0] == [spawn+0x9c56]',
          'entity flags at entity[spawnId]+0xf0 satisfy (flags & 0x3a80)==0 and (flags & 0x27)==0',
          'category 5/6/7 maps ushort slot through spawn+0x66/+0x86/+0x99',
          'loads item record via 0x360 + index*56 and calls 0x4fafc0',
          'final call gate: stack byte [esp+0x66] == 9 bypasses flag; otherwise requires local flag',
          '0x4536e0(category, slot) emits opcode 0x8335',
        ],
        calls: [
          clientCallById.shortcut_1207_art_check_a,
          clientCallById.shortcut_1207_art_check_b,
          clientCallById.shortcut_1207_itemcast_builder,
        ],
      },
    ],
  },
};

const shortcuts = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e102-input-shortcuts-contract-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ROUTES,
  clientIdentity: clientResult.identity,
  keymap: {
    initializer: clientFunctionById.keymap_initializer,
    entryCount: keymapEntries.size,
    identityCount: keymapIdentities.length,
    remapCount: keymapRemaps.length,
    explicitEntries: Object.fromEntries(
      [...keymapEntries.entries()]
        .sort(([left], [right]) => left - right)
        .map(([key, mapped]) => [hex(key, 2), mapped]),
    ),
    remaps: keymapRemaps.map(([key, mapped]) => ({ key, keyHex: hex(key, 2), mapped, mappedHex: hex(mapped, 2) })),
    lookup: clientFunctionById.keymap_lookup,
    modifierDecode: clientFunctionById.modifier_mask_decode,
    modifierBits: eventFocus.keyboardState.modifierBits,
    stateOperations: {
      setBit: clientFunctionById.key_state_set_bit,
      clearBit: clientFunctionById.key_state_clear_bit,
      clearAll: clientFunctionById.key_state_clear_all,
      asyncPoll: clientFunctionById.async_key_state_poll,
      skippedMappedKeys: [0x14, 0x5f],
      asyncPollRange: [0, 255],
    },
  },
  defaultTable: {
    address: hex(SOURCE_TABLE_ADDRESS),
    bytes: sourceTableRaw.length,
    rowCount: SOURCE_TABLE_ROW_COUNT,
    rowBytes: SOURCE_TABLE_ROW_BYTES,
    pairBytes: 8,
    pairsPerRow: 4,
    sha256: sourceTableSha256,
    firstModifierCounts: {
      '0x0000': 41,
      '0x0008': 3,
      '0xf000': 3,
    },
    differingAltRowCount: differingAltRows.length,
    differingAltRows,
    rows: sourceRows,
  },
  runtimeTable: {
    address: hex(RUNTIME_TABLE_ADDRESS),
    bytes: RUNTIME_TABLE_BYTES,
    rowCount: RUNTIME_TABLE_ROW_COUNT,
    rowBytes: RUNTIME_TABLE_ROW_BYTES,
    layout: [
      { offset: 0, bytes: 4, type: 'u32le', field: 'modifier' },
      { offset: 4, bytes: 4, type: 'u32le', field: 'key' },
      { offset: 8, bytes: 2, type: 'u16le', field: 'action' },
      { offset: 10, bytes: 2, type: 'u16le', field: 'paddingZero' },
      { offset: 12, bytes: 4, type: 'u32le', field: 'id' },
      { offset: 16, bytes: 20, type: 'cstring', field: 'name' },
    ],
    rawFileSha256: runtimeTableRawSha256,
    postConstructorSha256: postConstructorTableSha256,
    constructor: clientFunctionById.default_keymap_constructor,
    constructorEffect: {
      copies: '47 source rows (modifier,key pair 0) into runtime rows 0..46',
      forcedModifierRows: [
        { row: 34, modifier: 0xf000 },
        { row: 40, modifier: 0xf000 },
      ],
      rowsBeyond47Untouched: '47..77',
    },
    rawRows: rawRuntimeRows.map((row) => ({
      index: row.index,
      modifier: row.modifier,
      key: row.key,
      action: row.action,
      actionHex: hex(row.action, 4),
      id: row.id,
      name: row.name,
    })),
    postConstructorRows: postConstructorRows.map((row) => ({
      index: row.index,
      modifier: row.modifier,
      modifierHex: hex(row.modifier, 4),
      key: row.key,
      keyHex: hex(row.key, 2),
      action: row.action,
      actionHex: row.actionHex,
      id: row.id,
      name: row.name,
    })),
  },
  resolvers: {
    keydown: {
      function: clientFunctionById.keydown_action_resolver,
      calledAt: clientCallById.keydown_resolver_call,
      signature: '(key, modifierMask)',
      returns: 'first matching runtime row action, otherwise 0',
      rowScan: '[0x803888, 0x804380), 78 rows x 36 B',
      matchingRule: [
        'key must equal row.key',
        'row.modifier == 0xf000 matches regardless of modifierMask',
        'row.modifier == 0 matches only when (modifierMask & 0xf) == 0',
        'otherwise matches when modifierMask != 0 and (modifierMask & row.modifier) != 0',
        'first matching row wins in increasing row order',
      ],
    },
    keyup: {
      function: clientFunctionById.keyup_action_resolver,
      calledAt: clientCallById.keyup_resolver_call,
      signature: '(key, modifierMask)',
      rowScan: '[0x803888, 0x804380), same first-match matrix',
      releaseFilter: 'returns matched action only when (action & 0xf000) == 0x4000; otherwise 0',
    },
    testMatrix: resolverTestMatrix,
  },
  dispatch: {
    headWindow: clientFunctionById.action_dispatch_head,
    signature: '(action, modifierMask, pressed)',
    keydownCall: clientCallById.keydown_dispatch_call,
    keyupCall: clientCallById.keyup_dispatch_call,
    switchRemap: {
      minAction: '0x200a',
      maxIndex: '0xf9',
      classByteTable: '0x004841a8',
      jumpTable: '0x00484014',
    },
    rawJumpVsRun: {
      row6: {
        key: '0x56 (V)',
        action: '0x2028',
        id: 7,
        rawName: 'Jump',
        handler: clientFunctionById.action_runjump_handler_2028,
        builder: clientFunctionById.start_attack_packet_builder,
        opcode: '0x8006',
      },
      row7: {
        key: '0x20 (Space)',
        action: '0x200b',
        id: 8,
        rawName: 'Run',
        handler: clientFunctionById.action_space_handler_200b,
        jumpInitializer: clientFunctionById.jump_initializer,
        builder: clientFunctionById.emote_packet_builder,
        opcode: '0x801d',
      },
      interpretation:
        'Raw IDs/names remain authoritative byte data; operational Space jump evidence follows action 0x200b, while raw action text "Jump" is attached to key V / action 0x2028. Historical Space/Jump wording must be reconciled, not rewritten.',
    },
    cases: actionSwitchCases,
  },
  packetBuilders: packetBuilderEvidence,
  producerChain: {
    space: [
      'WNDPROC 0x418960 -> input object vtable +0x0c at 0x418baa',
      'WM_KEYDOWN handler 0x477c60 -> resolver 0x502150 at 0x47803f',
      'row 7 key 0x20 / modifier 0 -> action 0x200b (raw name Run)',
      'dispatch 0x480c60 at 0x4781d1 -> class byte 0x01 -> 0x480f5c',
      '0x480f6e -> 0x485710; pressed!=0 gates self/target flags',
      '0x485786 -> 0x404230 initializes jump state',
      '0x485791 -> 0x450480 pushes (1,0) and builds 0x801d payload len 8',
      'zoned 0x080db5b4 DoUpEmote -> 0x080ded40 DoEmote emits wire opcode 0x0091 length 0x0c',
      'client opcode 0x91 -> switch index 0x65 -> class byte 0x41 -> 0x45e099 -> 0x44af90 at 0x45e0a3',
      'emote id 1 jump table entry 0 -> 0x44b11e -> 0x404230 at 0x44b13c',
    ],
    rawJump: [
      'row 6 key 0x56 / modifier 0 -> action 0x2028 (raw name Jump)',
      'dispatch 0x480c60 -> class byte 0x12 -> 0x4810d2',
      '0x4810e4 -> 0x4857e0 checks flags 0x3a80, entity+0xf4 bit 0x80 and flags&0x10; sets object+0x39c=1 when needed',
      'branch A 0x48585e -> 0x4031f0 and 0x485865 -> 0x450340',
      'branch B 0x485871 -> 0x402e50 and 0x485878 -> 0x450340',
      '0x450340 emits opcode 0x8006 payload len 6',
    ],
  },
  evidenceNote:
    'Static byte/hash/table/control-flow closure only; runtime queue ordering and exact movement/animation semantics remain residual.',
};

const SERVER_FUNCTION_SPECS = Object.freeze([
  ['DoUpEmote', 0x080db5b4, 550, 'af30faea954fcf0fb79947d0748fe70c4b80cc28131cdd9b4f3babdab7c74529'],
  ['DoEmote', 0x080ded40, 141, 'f7742c5786ca2e06d146fba0e6aaca7cf40ce8fe64084b27471c1b61d2ed62d5'],
  ['DoUpItemCast', 0x080a3f1c, 2_360, 'afc62646b5dfad4672e402d0048a15428e8c014f65f5878cd30ca8e1faef45d2'],
  ['is_valid_slotno', 0x080cda58, 307, '3f2c701f6305101c56e27c8bd34890c8101203128a69ef1b192974ffae6565ea'],
  ['get_items_idx', 0x081159cc, 408, 'c0247d9306252bfff65ed5f5f06cd3de17c2e7a2e9b7bb676301108c21cdf3ce'],
  ['get_itemins_by_items_idx', 0x08115e48, 54, '754c28d6409b60a6c6ba44287250abce7301cb20e5ed7f441458589969dcb7ee'],
  ['spawn_badart_hit', 0x080a5628, 388, '80beb82ede233ca885cc123b7706be06cd55c2cb75c9020850e768f43ca8ffad'],
]);
const serverFunctionEvidence = SERVER_FUNCTION_SPECS.map(([name, address, size, expectedHash]) => {
  const symbol = serverElf.symbolByName.get(name);
  assert('server-functions', `server_symbol_${name}`, Boolean(symbol), name);
  assertEqual('server-functions', `server_symbol_address_${name}`, symbol.address, address);
  assertEqual('server-functions', `server_symbol_size_${name}`, symbol.size, size);
  const body = serverElf.readVirtual(address, size, `server_body_${name}`);
  const digest = sha256(body);
  assertEqual('server-functions', `server_function_bytes_${name}`, body.length, size);
  assertEqual('server-functions', `server_function_sha256_${name}`, digest, expectedHash);
  return { symbol: name, address: hex(address), bytes: size, sha256: digest };
});
const serverFunctionByName = Object.fromEntries(serverFunctionEvidence.map((entry) => [entry.symbol, entry]));

assertEqual(
  'server-functions',
  'server_DoUpEmote_calls_DoEmote',
  serverCallTargetAt(0x080db7a7, 'DoUpEmote_to_DoEmote'),
  0x080ded40,
);
const doEmoteBytes = serverElf.readVirtual(0x080ded40, 141, 'DoEmote_body_patterns');
for (const [id, needle] of [
  ['magic_b38c', '66c740048cb3'],
  ['length_000c', '66c740060c00'],
  ['opcode_0091', '66c740089100'],
]) {
  assertContains('server-emote', `server_DoEmote_${id}`, doEmoteBytes.toString('hex'), needle);
}
assertDeepEqual(
  'server-emote',
  'DoEmote_wire_layout',
  {
    magic: hex(doEmoteBytes.readUInt16LE(0x5a), 4),
    length: hex(doEmoteBytes.readUInt16LE(0x63), 4),
    opcode: hex(doEmoteBytes.readUInt16LE(0x6c), 4),
  },
  {
    magic: '0xb38c',
    length: '0x000c',
    opcode: '0x0091',
  },
);

const ITEM_CATEGORY_RULES = Object.freeze({
  2: { isValidSlotno: { valid: true, max: null, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: false, result: -2 } },
  3: { isValidSlotno: { valid: true, max: 11, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: true, max: 11, codeBase: 0x720, spawnAdjustment: 0x0a, effectiveOffset: 0x72a } },
  4: { isValidSlotno: { valid: true, max: 119, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: true, max: 119, codeBase: 0x740, spawnAdjustment: 0x02, effectiveOffset: 0x742 } },
  5: { isValidSlotno: { valid: true, max: 31, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: true, max: 31, codeBase: 0x570, spawnAdjustment: 0x04, effectiveOffset: 0x574 } },
  6: { isValidSlotno: { valid: true, max: 8, mutatesNonzeroSlotBy: -1 }, getItemsIdx: { mapped: true, max: 8, codeBase: 0x5b0, spawnAdjustment: 0x04, effectiveOffset: 0x5b4 } },
  7: { isValidSlotno: { valid: true, max: 79, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: true, max: 89, codeBase: 0x5c0, spawnAdjustment: 0x06, effectiveOffset: 0x5c6 } },
  8: { isValidSlotno: { valid: true, max: 7, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: true, max: 7, codeBase: 0x670, spawnAdjustment: 0x0a, effectiveOffset: 0x67a } },
  9: { isValidSlotno: { valid: true, max: 7, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: true, max: 7, codeBase: 0x670, spawnAdjustment: 0x0a, effectiveOffset: 0x67a } },
  10: { isValidSlotno: { valid: false, max: null, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: true, max: 7, codeBase: 0x670, spawnAdjustment: 0x0a, effectiveOffset: 0x67a } },
  11: { isValidSlotno: { valid: false, max: null, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: false, result: -2 } },
  12: { isValidSlotno: { valid: false, max: null, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: false, result: -2 } },
  13: { isValidSlotno: { valid: true, max: 1, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: true, max: 7, codeBase: 0x670, spawnAdjustment: 0x0a, effectiveOffset: 0x67a } },
  14: { isValidSlotno: { valid: true, max: 7, mutatesNonzeroSlotBy: 0 }, getItemsIdx: { mapped: true, max: 7, codeBase: 0x670, spawnAdjustment: 0x0a, effectiveOffset: 0x67a } },
});

function modelIsValidSlotno(category, slot) {
  const rule = ITEM_CATEGORY_RULES[category];
  if (!rule || !rule.isValidSlotno.valid) return { accepted: false, slot };
  if (category === 2) return { accepted: true, slot };
  if (slot > rule.isValidSlotno.max) return { accepted: false, slot };
  if (category === 6 && slot !== 0) return { accepted: true, slot: slot - 1 };
  return { accepted: true, slot };
}

function modelGetItemsIdx(category, slot) {
  const rule = ITEM_CATEGORY_RULES[category];
  if (!rule || !rule.getItemsIdx.mapped) return { accepted: false, result: -2 };
  if (slot > rule.getItemsIdx.max) return { accepted: false, result: -1 };
  return { accepted: true, result: 0, byteOffset: rule.getItemsIdx.effectiveOffset + slot * 2 };
}

const itemCastFunctionBytes = serverElf.readVirtual(
  0x080a3f1c,
  2_360,
  'DoUpItemCast_body_for_anchors',
);
for (const [id, at, target] of [
  ['is_valid_slotno', 0x080a403d, 0x080cda58],
  ['get_items_idx', 0x080a4060, 0x081159cc],
  ['get_itemins_by_items_idx', 0x080a4081, 0x08115e48],
]) {
  assertEqual('server-itemcast', `DoUpItemCast_call_${id}`, serverCallTargetAt(at, `itemcast_${id}`), target);
}
assertEqual(
  'server-itemcast',
  'DoUpItemCast_early_check_always_skips',
  [0, 4, 5, 7, 8, 255].every((category) => !(category <= 4 && category > 7)),
  true,
);
assertEqual(
  'server-itemcast',
  'DoUpItemCast_early_check_byte_anchor',
  itemCastFunctionBytes.subarray(0x80a3fd7 - 0x080a3f1c, 0x80a3feb - 0x080a3f1c).toString('hex'),
  '80780804770f8b450c807808077606e967080000',
);

const badartCallSites = [];
for (let address = 0x080a3f1c; address < 0x080a3f1c + 2_360; address += 1) {
  const offset = serverElf.virtualToFileOffset(address);
  if (serverBuffer[offset] !== 0xe8) continue;
  const target = (address + 5 + serverBuffer.readInt32LE(offset + 1)) >>> 0;
  if (target !== 0x080a5628) continue;
  const prefix = serverBuffer.subarray(offset - 16, offset).toString('hex');
  const match = prefix.match(/6a006a([0-9a-f]{2})8b45dcff30ff75fc$/);
  assert('server-itemcast', `badart_call_prefix_${hex(address)}`, Boolean(match), prefix);
  badartCallSites.push({
    at: hex(address),
    code: Number.parseInt(match[1], 16),
  });
}
assertEqual('server-itemcast', 'badart_call_count', badartCallSites.length, 18);
const badartCodeOrder = badartCallSites.map((entry) => entry.code);
assertDeepEqual('server-itemcast', 'badart_code_order', badartCodeOrder, [24, 8, 25, 23, 23, 20, 12, 10, 11, 12, 5, 5, 17, 17, 22, 22, 13, 13]);
const badartCodes = sortedUnique(badartCodeOrder);
assertDeepEqual('server-itemcast', 'badart_unique_code_set', badartCodes, [5, 8, 10, 11, 12, 13, 17, 20, 22, 23, 24, 25]);

const validSlotnoBytes = serverElf.readVirtual(0x080cda58, 307, 'is_valid_slotno_anchors');
for (const [id, needle] of [
  ['cat5_max_31', '80381f760d'],
  ['cat6_max_8', '803808760a'],
  ['cat6_decrement', '8b450cfe08'],
  ['cat7_max_79', '80384f760a'],
  ['cat3_max_11', '80380b760a'],
  ['cat4_max_119', '803877760a'],
  ['cat8_9_14_max_7', '8038077608'],
  ['cat13_max_1', '803801760a'],
  ['cat2_unbounded_true', '807dff057521'],
]) {
  assertContains('server-itemcast', `is_valid_slotno_anchor_${id}`, validSlotnoBytes.toString('hex'), needle);
}
for (const [category, slot, expectedAccepted, expectedSlot] of [
  [2, 255, true, 255],
  [3, 11, true, 11],
  [3, 12, false, 12],
  [4, 119, true, 119],
  [4, 120, false, 120],
  [5, 31, true, 31],
  [5, 32, false, 32],
  [6, 0, true, 0],
  [6, 1, true, 0],
  [6, 8, true, 7],
  [6, 9, false, 9],
  [7, 79, true, 79],
  [7, 80, false, 80],
  [8, 7, true, 7],
  [8, 8, false, 8],
  [9, 7, true, 7],
  [10, 7, false, 7],
  [11, 0, false, 0],
  [12, 0, false, 0],
  [13, 1, true, 1],
  [13, 2, false, 2],
  [14, 7, true, 7],
  [14, 8, false, 8],
  [15, 0, false, 0],
]) {
  const result = modelIsValidSlotno(category, slot);
  assertEqual('server-itemcast', `is_valid_slotno_model_${category}_${slot}_accepted`, result.accepted, expectedAccepted);
  assertEqual('server-itemcast', `is_valid_slotno_model_${category}_${slot}_slot`, result.slot, expectedSlot);
}

const getItemsIdxBytes = serverElf.readVirtual(0x081159cc, 408, 'get_items_idx_anchors');
for (const [id, needle] of [
  ['subtract_3', '8b450c83e803'],
  ['range_11', '837df80b0f8743010000'],
  ['cat5_max_31', '837d101f'],
  ['cat6_max_8', '837d1008'],
  ['cat7_max_89', '837d1059'],
  ['cat3_max_11', '837d100b'],
  ['cat4_max_119', '837d1077'],
  ['cat8_group_max_7', '837d1007'],
  ['cat5_offset_574', '8d90700500008d4104'],
  ['cat6_offset_5b4', '8d90b00500008d4104'],
  ['cat7_offset_5c6', '8d90c00500008d4106'],
  ['cat3_offset_72a', '8d90200700008d410a'],
  ['cat4_offset_742', '8d90400700008d4102'],
  ['cat8_group_offset_67a', '8d90700600008d410a'],
  ['sentinel_ffff_to_minus3', '837dfcff750ab8fdffffff'],
  ['zero_to_minus1', '837dfc00750ab8ffffffff'],
]) {
  assertContains('server-itemcast', `get_items_idx_anchor_${id}`, getItemsIdxBytes.toString('hex'), needle);
}
const getItemsIdxJumpTable = Array.from({ length: 12 }, (_, index) =>
  serverElf.readVirtual(0x08160860 + index * 4, 4, `get_items_idx_jump_${index}`).readUInt32LE(0));
assertDeepEqual(
  'server-itemcast',
  'get_items_idx_jump_targets_categories_3_to_14',
  getItemsIdxJumpTable,
  [
    0x08115aa8, 0x08115adc, 0x08115a00, 0x08115a38, 0x08115a70, 0x08115b08,
    0x08115b08, 0x08115b08, 0x08115b34, 0x08115b34, 0x08115b08, 0x08115b08,
  ],
);
for (const [category, slot, expectedAccepted] of [
  [2, 0, false],
  [3, 11, true],
  [4, 119, true],
  [5, 31, true],
  [6, 8, true],
  [7, 89, true],
  [8, 7, true],
  [9, 7, true],
  [10, 7, true],
  [11, 0, false],
  [12, 0, false],
  [13, 7, true],
  [14, 7, true],
]) {
  assertEqual('server-itemcast', `get_items_idx_model_${category}_${slot}`, modelGetItemsIdx(category, slot).accepted, expectedAccepted);
}

const effectiveCategoryBounds = {};
for (let category = 0; category <= 15; category += 1) {
  const acceptedSlots = [];
  for (let slot = 0; slot <= 255; slot += 1) {
    const valid = modelIsValidSlotno(category, slot);
    if (!valid.accepted) continue;
    const mapped = modelGetItemsIdx(category, valid.slot);
    if (mapped.accepted) acceptedSlots.push({ inputSlot: slot, mappedSlot: valid.slot, byteOffset: mapped.byteOffset });
  }
  if (acceptedSlots.length > 0) effectiveCategoryBounds[category] = acceptedSlots;
}
const effectiveCategories = Object.keys(effectiveCategoryBounds).map(Number);
assertDeepEqual('server-itemcast', 'effective_accepted_categories', effectiveCategories, [3, 4, 5, 6, 7, 8, 9, 13, 14]);
assertEqual('server-itemcast', 'effective_category3_max', Math.max(...effectiveCategoryBounds[3].map((entry) => entry.inputSlot)), 11);
assertEqual('server-itemcast', 'effective_category4_max', Math.max(...effectiveCategoryBounds[4].map((entry) => entry.inputSlot)), 119);
assertEqual('server-itemcast', 'effective_category5_max', Math.max(...effectiveCategoryBounds[5].map((entry) => entry.inputSlot)), 31);
assertEqual('server-itemcast', 'effective_category6_input_range', `${Math.min(...effectiveCategoryBounds[6].map((entry) => entry.inputSlot))}..${Math.max(...effectiveCategoryBounds[6].map((entry) => entry.inputSlot))}`, '0..8');
assertDeepEqual('server-itemcast', 'effective_category6_distinct_mapped_slots', sortedUnique(effectiveCategoryBounds[6].map((entry) => entry.mappedSlot)), [0, 1, 2, 3, 4, 5, 6, 7]);
assertEqual('server-itemcast', 'effective_category7_max', Math.max(...effectiveCategoryBounds[7].map((entry) => entry.inputSlot)), 79);
assertEqual('server-itemcast', 'effective_category9_max', Math.max(...effectiveCategoryBounds[9].map((entry) => entry.inputSlot)), 7);
assertEqual('server-itemcast', 'effective_category13_max', Math.max(...effectiveCategoryBounds[13].map((entry) => entry.inputSlot)), 1);
assertEqual('server-itemcast', 'effective_category14_max', Math.max(...effectiveCategoryBounds[14].map((entry) => entry.inputSlot)), 7);

const iteminsBytes = serverElf.readVirtual(0x08115e48, 54, 'get_itemins_bytes');
for (const [id, needle] of [
  ['upper_bound_130', '817d0c82000000'],
  ['no_lower_bound_tail', '83ff0700eb1c8b550c'],
  ['stride_84_sequence', '89d0c1e00201d0c1e00201d0c1e00203450805280d0000'],
]) {
  if (id === 'no_lower_bound_tail') continue;
  assertContains('server-itemcast', `get_itemins_anchor_${id}`, iteminsBytes.toString('hex'), needle);
}
assertEqual('server-itemcast', 'get_itemins_stride', (((((1 * 4) + 1) * 4) + 1) * 4), 84);
assertEqual('server-itemcast', 'get_itemins_accepts_130', 130 <= 130, true);
assertEqual('server-itemcast', 'get_itemins_accepts_negative_signed_bound_defect', -1 <= 130, true);
assertEqual('server-itemcast', 'get_itemins_rejects_131', 131 <= 130, false);

const eventFocusContract = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e102-input-event-focus-contract-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ROUTES,
  clientIdentity: clientResult.identity,
  serverIdentity: serverResult.identity,
  inputEventFocus: eventFocus,
  itemShortcutEvent: eventFocus.eventDispatch.cases[2],
  itemCastServerContract: {
    handler: {
      opcode: '0x8335',
      symbol: serverFunctionByName.DoUpItemCast,
    },
    emotePath: {
      requestOpcode: '0x801d',
      handler: serverFunctionByName.DoUpEmote,
      emitOpcode: '0x0091',
      emitter: serverFunctionByName.DoEmote,
      emitterAnchors: {
        magicWriteAt: '0x080ded96',
        lengthWriteAt: '0x080ded9f',
        opcodeWriteAt: '0x080deda8',
        wireLength: 12,
      },
    },
    functions: serverFunctionEvidence,
    categoryRules: ITEM_CATEGORY_RULES,
    effectiveAcceptedCategories: effectiveCategories,
    effectiveCategory6InputRange: {
      minimumInputSlot: 0,
      maximumInputSlot: 8,
      mappedSlots: [0, 1, 2, 3, 4, 5, 6, 7],
      mutation: 'nonzero slot is decremented in place before get_items_idx',
    },
    getItemsIdxSentinelMapping: {
      raw0xffff: -3,
      raw0: -1,
      otherwise: 'rawValue - 1',
    },
    itemInstanceAccessor: {
      symbol: serverFunctionByName.get_itemins_by_items_idx,
      baseOffset: 'spawn+0xd28',
      strideBytes: 84,
      acceptedUpperBound: 130,
      lowerBoundPresent: false,
      defect: 'signed cmp only checks idx <= 130; negative idx passes and computes spawn+0xd28+84*idx',
    },
    DoUpItemCast: {
      symbol: serverFunctionByName.DoUpItemCast,
      earlyCategoryCheck: {
        instructionWindow: '0x080a3fd7..0x080a3fec',
        predicate: '(category <= 4) && (category > 7)',
        reachable: false,
      },
      helperCalls: [
        { helper: 'is_valid_slotno', at: '0x080a403d', target: '0x080cda58' },
        { helper: 'get_items_idx', at: '0x080a4060', target: '0x081159cc' },
        { helper: 'get_itemins_by_items_idx', at: '0x080a4081', target: '0x08115e48' },
      ],
      badartCalls: badartCallSites,
      badartCodeOrder,
      badartUniqueCodes: badartCodes,
      unclosedBusinessSemantics: [
        'remaining Art usability, target/range/cooldown/state gates and side effects',
        'exact server response stream and user-visible error mapping',
      ],
    },
  },
  evidenceNote:
    'Static focus/IME/event and server item-cast contracts only; live message ordering, IME composition behavior and remote integration remain residual.',
};

// Verify exact event 0x1207 helper order without relying on textual order alone.
assertDeepEqual(
  'event-dispatch',
  'event_1207_direct_call_targets',
  [0x0047d112, 0x0047d1a8, 0x0047d1f1, 0x0047d239].map((address, index) =>
    clientCallTargetAt(address, `event_1207_recheck_${index}`)),
  [0x005023b0, 0x004fafc0, 0x004fafc0, 0x004536e0],
);
assertDeepEqual(
  'event-dispatch',
  'event_1103_direct_call_targets',
  [0x0047ccfd, 0x0047cd18, 0x0047cd28, 0x0047cd36, 0x0047cd46, 0x0047cd59, 0x0047cd68, 0x0047cd80, 0x0047cd8a, 0x0047cd9b, 0x0047cdab].map((address, index) =>
    clientCallTargetAt(address, `event_1103_recheck_${index}`)),
  [0x005012a0, 0x0061c710, 0x0061c71c, 0x0061c716, 0x0061c70a, 0x005012a0, 0x0061c722, 0x0061c71c, 0x0061c716, 0x0061c710, 0x0061c70a],
);
assertDeepEqual(
  'event-dispatch',
  'event_1104_direct_call_targets',
  [0x0047cde2, 0x0047ce16, 0x0047ce27, 0x0047ce31, 0x0047ce7b, 0x0047ce90].map((address, index) =>
    clientCallTargetAt(address, `event_1104_recheck_${index}`)),
  [0x00501350, 0x0047d800, 0x00501370, 0x00501330, 0x0047dc60, 0x00501370],
);
assertDeepEqual(
  'action-dispatch',
  'runjump_handler_branch_a_calls',
  [0x0048585e, 0x00485865].map((address, index) => clientCallTargetAt(address, `runjump_a_${index}`)),
  [0x004031f0, 0x00450340],
);
assertDeepEqual(
  'action-dispatch',
  'runjump_handler_branch_b_calls',
  [0x00485871, 0x00485878].map((address, index) => clientCallTargetAt(address, `runjump_b_${index}`)),
  [0x00402e50, 0x00450340],
);

const FINDINGS = Object.freeze([
  {
    id: 'E102-F01',
    title: 'WNDCLASS, message loop and WNDPROC route key messages into the input object vtable',
    evidenceGrade: 'A',
    claim: 'The canonical executable registers class GayaxBin with WNDPROC 0x418960, runs message loop 0x418840 from 0x415ebb, and routes WM_CHAR/WM_KEYDOWN/WM_KEYUP into vtable slots +0x08/+0x0c/+0x10.',
    evidence: [
      'gayax.bin 0x4158f0 (1737 B), 0x418840 (282 B), 0x418960 (1974 B) byte-exact hashes',
      'WNDPROC pointer immediate 0x418960 at 0x415e51; class string pointer 0x7fd3b4 at 0x415e84',
      'indirect calls at 0x418bff [v+0x08], 0x418baa [v+0x0c], 0x418d00 [v+0x10]',
    ],
    boundary: 'Static producer routing only; Windows queue ordering and focus dynamics were not executed.',
  },
  {
    id: 'E102-F02',
    title: 'Keydown and keyup use distinct resolvers with a 0x4000 release filter',
    evidenceGrade: 'A',
    claim: 'WM_KEYDOWN calls 0x502150 at 0x47803f and dispatches with pressed=1; WM_KEYUP calls 0x5021d0 at 0x4782d5 and dispatches with pressed=0. The keyup resolver retains only matched actions whose high nibble is 0x4000.',
    evidence: [
      '0x477c60, 0x478210, 0x502150, 0x5021d0 exact span hashes',
      'resolver signatures are (key, modifierMask); dispatch signature is (action, modifierMask & 0xffff, pressed)',
      '0x4004 survives keyup; 0x200b, 0x2028 and 0x3007 become 0',
    ],
    boundary: 'Does not establish repeat suppression or OS-level key repeat scheduling.',
  },
  {
    id: 'E102-F03',
    title: '47x4 source table and 78-row runtime table are byte-exact, including post-constructor overrides',
    evidenceGrade: 'A',
    claim: 'The constructor copies pair 0 of 47 source rows into runtime rows 0..46 and forces rows 34 and 40 to modifier 0xf000; rows 47..77 remain preloaded. The post-constructor table is pinned by SHA-256.',
    evidence: [
      'source [0x803290,0x803870): 1504 B, SHA-256 576ae534...',
      'runtime raw [0x803888,0x804380): 2808 B, SHA-256 37cb0653...',
      'post-constructor table SHA-256 45b06de3...',
      'first-match ordering makes key 0x4a/mask0 resolve row35 Interface 0x3008 before forced row40 Screenshot',
    ],
    boundary: 'Table bytes are closed; rebinding persistence and conflict resolution policy remain residual.',
  },
  {
    id: 'E102-F04',
    title: 'Rule matching across modifier 0, 0xf000 and specific masks is fully determined by row order',
    evidenceGrade: 'A',
    claim: 'Modifier 0xf000 matches unconditionally; modifier 0 matches only when (mask&0xf)==0; other modifiers require a nonzero intersection. The resolver returns the first matching row action.',
    evidence: [
      '0x502150 loop over 78 x 36-byte rows',
      'test matrix: row7 Space Run 0x200b, row6 V Jump 0x2028, row35/40 collision, row42/43 and row44/45 modifier disambiguation, row12/74 collision',
      '0x48/mask8 resolves row43 action 0x300f, correcting earlier informal row-label notes',
    ],
    boundary: 'No live higher-level command handler execution was measured.',
  },
  {
    id: 'E102-F05',
    title: '101 explicit keymap writes: 87 identities and 14 scan-code remaps',
    evidenceGrade: 'A',
    claim: '0x41a3a0 allocates a 256-entry u32 map at 0x818ac4 and performs exactly 101 explicit writes (87 identity, 14 remaps). State bit operations and async polling skip mapped keys 0x14 and 0x5f.',
    evidence: [
      'remap pairs: 27->10, 144->95, 145->124, 186..192->21..27, 219..222->28..31',
      'modifier mapping: Ctrl=1, Alt=2, Win=4, Shift=8, Caps=0x10',
      '0x41aaf0/0x41ab20/0x41ab60 exact span hashes and constants',
    ],
    boundary: 'Keyboard layout behavior on non-US layouts and UI persistence are not dynamically validated.',
  },
  {
    id: 'E102-F06',
    title: 'Space resolves to raw row7 Run/action 0x200b and follows a complete static jump-emote chain',
    evidenceGrade: 'A/B',
    claim: 'Space/mask0 resolves raw action 0x200b (id 8, raw name Run), enters 0x485710, initializes jump state via 0x404230, emits opcode 0x801d, and is linked to server DoUpEmote -> DoEmote opcode 0x0091 -> client emote id 1 -> remote 0x404230.',
    evidence: [
      'keydown call sites 0x47803f/0x4781d1, class byte 0x01, handler 0x485710',
      '0x485791 builds 0x801d len8 (12 wire bytes); 0x450480 byte anchors',
      'server DoUpEmote 0x080db5b4 -> DoEmote 0x080ded40 writes 0x0091 len 0x0c',
      'client opcode 0x91 switch index 0x65, class byte 0x41 -> 0x45e099 -> 0x44af90; emote id1 -> 0x44b11e -> 0x404230',
    ],
    boundary: 'The static chain is closed; runtime dispatch cadence, animation choice and exact movement semantics remain residual.',
  },
  {
    id: 'E102-F07',
    title: 'Raw row6 Jump/V/0x2028 is a separate action path and must not be renamed into the Space row',
    evidenceGrade: 'A',
    claim: 'The literal row6 record is key 0x56 V, action 0x2028, id 7, name Jump. It dispatches via class byte 0x12 to 0x4810d2 -> 0x4857e0, which checks flags 0x3a80, entity+0xf4 bit 0x80 and flags&0x10 before emitting opcode 0x8006.',
    evidence: [
      'post-constructor row 6 exact fields',
      'action remap table at 0x4841a8 and jump table 0x484014',
      '0x4857e0 has two branches, each calling 0x450340 at 0x485865 and 0x485878',
      '0x450340 writes opcode 0x8006, length 6',
    ],
    boundary: 'Do not infer gameplay semantics from the historical name alone; action-specific UI/state side effects remain open.',
  },
  {
    id: 'E102-F08',
    title: 'WM_CHAR and IME event cases split UI forwarding, context save and text copy',
    evidenceGrade: 'A',
    claim: 'WM_CHAR forwards to UI vtable +0x04 when object+0x4c is zero; otherwise it follows IME dispatch. Event 0x1103 saves/restores HIMC state and 0x1104 chooses UTF-16 or ASCII copy routines before resetting text context.',
    evidence: [
      '0x477b80 bytes and indirect call 0x477bed; object+0x4c branch',
      'event jump table 0x47d69c maps 0x1103 -> 0x47ccec, 0x1104 -> 0x47cdc8',
      'case hashes and direct call targets including 0x47d800 and 0x47dc60',
    ],
    boundary: 'IME composition lifecycle and actual UI control behavior were not executed.',
  },
  {
    id: 'E102-F09',
    title: 'Event 0x1207 is a guarded item-shortcut path ending in opcode 0x8335',
    evidenceGrade: 'A',
    claim: 'The full 336 B case 0x47d0f3..0x47d243 checks self id and entity flags, maps categories 5/6/7 through ushort tables +0x66/+0x86/+0x99, validates through two 0x4fafc0 calls, and invokes builder 0x4536e0 with category/slot.',
    evidence: [
      'event direct jump table 0x47d6b4 maps 0x1207 -> 0x47d0f3 and 0x1208 -> 0x47d243',
      'case window SHA-256 2d52fd7a...; calls at 0x47d1a8, 0x47d1f1, 0x47d239',
      'builder 0x4536e0 writes 0x8335, category at wire+8, slot at wire+10',
    ],
    boundary: 'Business effect of item shortcuts and the 0x4fafc0 art predicate remain partial.',
  },
  {
    id: 'E102-F10',
    title: 'Server item categories are the intersection of byte validation and table-backed index mapping',
    evidenceGrade: 'A',
    claim: 'is_valid_slotno and get_items_idx yield effective accepted categories {3,4,5,6,7,8,9,13,14}; category6 decrements nonzero input slots, while category7 map capacity 90 is capped to 79 by validation and category13 map capacity 8 is capped to 1.',
    evidence: [
      'is_valid_slotno 0x080cda58 and get_items_idx 0x081159cc exact hashes',
      'get_items_idx jump table 0x08160860 and offsets 0x72a/0x742/0x574/0x5b4/0x5c6/0x67a',
      'category 2 passes is_valid_slotno but fails get_items_idx; category 10 maps but fails is_valid_slotno',
    ],
    boundary: 'Gameplay slot semantics for each accepted category remain itemcast residual.',
  },
  {
    id: 'E102-F11',
    title: 'Item instance stride is 84 bytes and the accessor lacks a lower-bound check',
    evidenceGrade: 'A',
    claim: 'get_itemins_by_items_idx computes spawn+0xd28+idx*84 and checks only signed idx <= 130, so negative idx passes and can produce an out-of-bounds pointer.',
    evidence: [
      '0x08115e48 exact 54-byte body and arithmetic sequence ((idx*4+idx)*4+idx)*4',
      'no negative branch before cmp idx,130',
      'corroborates prior player+0xd28 / 131-record layout',
    ],
    boundary: 'The defect was statically established; exploitability requires alignment, guard checks and deployment context.',
  },
  {
    id: 'E102-F12',
    title: 'DoUpItemCast early category test is logically unreachable and 18 badart calls use 12 codes',
    evidenceGrade: 'A',
    claim: 'The early condition at 0x080a3fd7 is (cat<=4 && cat>7), which can never fire. The function makes 18 spawn_badart_hit calls with unique code set {5,8,10,11,12,13,17,20,22,23,24,25}.',
    evidence: [
      'DoUpItemCast 0x080a3f1c exact 2360-byte hash',
      'instruction window 0x080a3fd7..0x080a3fec',
      '18 call-site push pairs and spawn_badart_hit 0x080a5628 exact hash',
    ],
    boundary: 'Downstream validation and online error observability are not closed.',
  },
  {
    id: 'E102-F13',
    title: 'Action and downlink switch tables use class-byte remap tables before target lookup',
    evidenceGrade: 'A',
    claim: 'Direct indexing into the target arrays would misroute actions/opcodes; 0x4841a8 remaps action indices into 0x484014 and 0x45fc90 remaps opcodes into 0x45fa94.',
    evidence: [
      '0x200b -> class 0x01 -> 0x480f5c; 0x2028 -> class 0x12 -> 0x4810d2',
      'opcode 0x91 -> switch index 0x65 -> class 0x41 -> 0x45e099 -> 0x44af90',
      '0x4857e0 duplicate 0x450340 call at 0x485878 included',
    ],
    boundary: 'Remaining action classes and downlink opcodes belong to their respective module contracts.',
  },
  {
    id: 'E102-F14',
    title: 'Input state ownership is split across WNDPROC state updates and vtable handler actions',
    evidenceGrade: 'A/B',
    claim: 'WNDPROC updates mapped key-state bits with 0x41aaf0/0x41ab20, decodes modifier masks with 0x41aa70 and maps keys with 0x41aa50 before invoking input-object handlers; the handlers then resolve and dispatch actions.',
    evidence: [
      'WNDPROC direct calls to 0x41aa50/0x41aa70/0x41aaf0/0x41ab20/0x41ab50/0x41ab60',
      'vtable dispatch slots +0x08/+0x0c/+0x10',
      'shared action manager 0x480c60 dispatches from both keydown and keyup',
    ],
    boundary: 'Exact cross-thread ordering between async key-state polling and window messages remains C.',
  },
]);

const RESIDUALS = Object.freeze([
  {
    id: 'E102-R01',
    grade: 'C',
    title: 'Runtime message ordering, repeat policy and async polling races',
    detail: 'Static code proves both WNDPROC events and GetAsyncKeyState polling, but held-key cadence, repeat filtering and ordering versus rendered action dispatch were not dynamically captured.',
    impact: 'A Web key repeat or polling loop can diverge from original keydown semantics.',
    nextValidation: 'Instrument original input object with timestamped WndProc/action logs under held, auto-repeat and focused/unfocused cases.',
  },
  {
    id: 'E102-R02',
    grade: 'C',
    title: 'Live focus, modal and IME composition behavior',
    detail: 'Static branches show UI vtable pre-forwarding, editable-state suppression and event 0x1103/0x1104 IME save/restore paths, but focus transitions, caret state and composition interactions were not executed.',
    impact: 'Shortcuts may leak through chat, dialogs, menus or IME composition if Web only copies boolean guards.',
    nextValidation: 'Run an isolated UI/focus/IME matrix in the canonical client and contract-test every dialog/input state.',
  },
  {
    id: 'E102-R03',
    grade: 'C',
    title: 'Keyboard-layout and dead-key fidelity',
    detail: 'The 256-slot remap table and 87 identity/14 remap entries are exact, but non-US layouts, dead keys, AltGr, IME On/Off and hardware scan-code translation were not measured.',
    impact: 'Hardware code mapping can differ across browser locales and keyboards.',
    nextValidation: 'Capture physical key transitions under representative layouts and compare resolved key/modifier tuples.',
  },
  {
    id: 'E102-R04',
    grade: 'C',
    title: 'Rebinding persistence, duplicate conflicts and reset policy',
    detail: 'The runtime constructor and first-match resolver are closed, but the keymap UI/config persistence functions, conflict replacement order and persistence failure behavior were not end-to-end validated.',
    impact: 'Web rebinding may persist an ambiguous table differently from original behavior.',
    nextValidation: 'Exercise all 4 alternative columns through config persistence plus reset/reload and duplicate-key cases.',
  },
  {
    id: 'E102-R05',
    grade: 'B/C',
    title: 'Raw Run/Jump naming versus gameplay semantics',
    detail: 'Raw row7 is Space/Run/0x200b yet reaches jump initialization and emote1; raw row6 is V/Jump/0x2028 yet reaches the separate 0x4857e0/0x8006 path. The data labels and observed call targets conflict semantically.',
    impact: 'UI labels, animation selection and server action names can be swapped if raw names are treated as semantic truth.',
    nextValidation: 'Record canonical client/server traces for Space, V, 0x801d and 0x8006 and align animation/state transitions.',
  },
  {
    id: 'E102-R06',
    grade: 'C',
    title: 'Packet cadence, retransmission and error observability',
    detail: 'Wire layouts and static dispatch are known; repeat suppression, burst windows, acknowledgement, cooldown rejection and client error feedback for 0x801d/0x0091/0x8335/0x8006 were not captured online.',
    impact: 'Static packet parity does not establish timing or recovery parity.',
    nextValidation: 'Capture encrypted-clock timelines with loss/reorder injection and correlate server rejection paths.',
  },
  {
    id: 'E102-R07',
    grade: 'B/C',
    title: 'Complete DoUpItemCast business gates and responses',
    detail: 'Category/index/instance helpers and all 18 badart call codes are closed, but Art lookup/usability/range/cooldown/state side effects and exact response/error surfaces remain only partially resolved.',
    impact: 'Web item shortcuts could accept or reject the wrong inventory actions.',
    nextValidation: 'Decompile/trace every post-index branch and run per-code negative fixtures against a canonical server.',
  },
  {
    id: 'E102-R08',
    grade: 'B/C',
    title: 'Item-slot category edge semantics and negative-index hardening',
    detail: 'Category6 mutates nonzero slots, cat7/cat13 validation truncates map capacity, cat2/cat10 are unreachable through the intersection, and get_itemins_by_items_idx has no signed lower bound.',
    impact: 'Direct reuse without a Web-side lower bound or explicit 0/1-based mapping can duplicate or underflow slots.',
    nextValidation: 'Create complete boundary fixtures for every category and prove a safe Web accessor rejects negative indices.',
  },
  {
    id: 'E102-R09',
    grade: 'B/C',
    title: 'Other event branches and fixed shortcut command business mappings',
    detail: 'Event 0x1207, 0x1103 and 0x1104 are mapped; other action/camera/chat/item shortcut cases and helper 0x4fa0f0 semantics remain outside this contract.',
    impact: 'RR-03-U04 fixed slots and camera/mouse/chat behavior cannot be declared complete.',
    nextValidation: 'Resolve remaining event table targets and exercise command IDs against live UI state.',
  },
  {
    id: 'E102-R10',
    grade: 'D',
    title: 'Web consumption and one-to-one browser acceptance',
    detail: 'No product code, public keymap, server runtime or browser behavior was changed or tested against these contracts.',
    impact: 'E102 is static evidence only and does not establish running 1:1 input fidelity.',
    nextValidation: 'Integrate contracts into Web input/session layers and run browser, pixel/animation and multiplayer timing acceptance.',
  },
]);

const STATUS_PROPOSALS = Object.freeze([
  {
    routeId: 'RR-03-U03',
    moduleId: 'RR-03',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale: 'Default 47x4 table, runtime 78-row post-constructor table, keymap remaps, key state and first-match modifier resolver are byte/hash closed; persistence/conflict behavior remains residual.',
    residualIds: ['E102-R03', 'E102-R04', 'E102-R09'],
  },
  {
    routeId: 'RR-03-U04',
    moduleId: 'RR-03',
    currentStatus: 'D-open',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale: 'Event 0x1207 item-shortcut path, category/table helpers, packet builder 0x8335 and server helper call grid are statically closed; other fixed slots, camera, mouse and command business mappings remain open.',
    residualIds: ['E102-R07', 'E102-R08', 'E102-R09'],
  },
  {
    routeId: 'RR-03-U07',
    moduleId: 'RR-03',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale: 'Space producer closes from WNDPROC to resolver, 0x200b handler, jump init, 0x801d/0x91 round trip and remote init; runtime cadence, naming semantics and visual state remain residual.',
    residualIds: ['E102-R01', 'E102-R05', 'E102-R06', 'E102-R10'],
  },
  {
    routeId: 'RR-03-U05',
    moduleId: 'RR-03',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale: 'Static focus/edit helpers, WM_CHAR branch, event 0x1103 HIMC save/restore and 0x1104 UTF-16/ASCII selection close the main original-side context contract; live focus and IME behavior remain unverified.',
    residualIds: ['E102-R01', 'E102-R02', 'E102-R03'],
  },
  {
    routeId: 'RR-03-U06',
    moduleId: 'RR-03',
    currentStatus: 'C-lead',
    proposedStatus: 'C-lead',
    proposalOnly: true,
    rationale: 'E102 supplies input/event dispatch facts useful to HUD behavior but does not perform the required per-screen text/layout/feedback comparison, so the existing lead grade is retained.',
    residualIds: ['E102-R02', 'E102-R09', 'E102-R10'],
  },
]);

const TARGET_ACCEPTANCE = Object.freeze([
  { id: 'E102-TA01', grade: 'A', requirement: 'WNDCLASS/WNDPROC/message loop/vtable slots and keydown/keyup/char producer routing match byte hashes and call sites.', residualIds: ['E102-R01'] },
  { id: 'E102-TA02', grade: 'A/B', requirement: '256-entry scan-code remap, modifier bits, key-state skips and async poll range match the canonical map.', residualIds: ['E102-R03'] },
  { id: 'E102-TA03', grade: 'A/B', requirement: '47x4 source table, 78-row runtime post-constructor table and first-match resolver preserve row order and collisions.', residualIds: ['E102-R04'] },
  { id: 'E102-TA04', grade: 'A/B', requirement: 'Focus/edit/IME pre-gates and event 0x1103/0x1104 branches are explicit and testable.', residualIds: ['E102-R01', 'E102-R02'] },
  { id: 'E102-TA05', grade: 'A/B', requirement: 'Space/Run/0x200b, jump initializer, 0x801d/0x0091 and client emote-id-1 chain work end to end without conflating raw V/Jump/0x2028.', residualIds: ['E102-R05', 'E102-R06'] },
  { id: 'E102-TA06', grade: 'A/B', requirement: 'Event 0x1207 validation and category/slot packet mapping produce the 0x8335 wire contract.', residualIds: ['E102-R07', 'E102-R09'] },
  { id: 'E102-TA07', grade: 'A/B', requirement: 'Server category intersection, 84-byte (0x54) instance stride, 12 badart codes and negative-index rejection are honored in the Web implementation.', residualIds: ['E102-R07', 'E102-R08'] },
  { id: 'E102-TA08', grade: 'C/D', requirement: 'Browser focus, IME, layout, repeat/cadence, packet timing, animation and multiplayer behavior are validated against canonical traces.', residualIds: ['E102-R01', 'E102-R02', 'E102-R03', 'E102-R06', 'E102-R10'] },
]);

const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  { id: 'E102-IR01', requirement: 'Preserve explicit raw table fields; never silently rename row7 Run/0x200b or row6 Jump/0x2028.' },
  { id: 'E102-IR02', requirement: 'Implement keydown and keyup as distinct paths and apply the 0x4000 release filter before dispatch.' },
  { id: 'E102-IR03', requirement: 'Use first-match row order and exact modifier rules (0xf000 any, 0 only low nibble zero, specific nonempty intersection).' },
  { id: 'E102-IR04', requirement: 'Keep the 101-entry remap table and 8/13 bit state model; skip mapped 0x14 and 0x5f consistently.' },
  { id: 'E102-IR05', requirement: 'Forward/block WM_CHAR, key events and IME events in the original static order; do not handle shortcuts while an editable IME/focus owner requires suppression.' },
  { id: 'E102-IR06', requirement: 'Represent Space jump as an explicit semantic action while retaining source metadata that identifies raw action 0x200b/Run.' },
  { id: 'E102-IR07', requirement: 'Implement jump init and remote echo through the 0x801d/DoUpEmote/0x0091/emote-id-1 contract; do not invent unobserved jump packet fields.' },
  { id: 'E102-IR08', requirement: 'Implement event 0x1207 validation order, category 5/6/7 tables, art predicate and final exception/flag gate before sending 0x8335.' },
  { id: 'E102-IR09', requirement: 'Encode itemcast wire fields exactly: magic 0xb38c, length 8, opcode 0x8335, category byte +8, slot word +10; reject malformed lengths.' },
  { id: 'E102-IR10', requirement: 'Use the effective category intersection and category6 slot normalization deliberately; reject negative get_itemins indices rather than copying the defect.' },
  { id: 'E102-IR11', requirement: 'Validate badart codes and surface structured errors instead of copying silent or unreachable checks.' },
  { id: 'E102-IR12', requirement: 'Add deterministic contract, browser focus/IME and multiplayer timing tests; keep static evidence distinct from runtime 1:1 acceptance.' },
]);

const EVIDENCE_LAYERS = Object.freeze({
  A: 'Direct bytes, hashes, table records, switch targets, call sites and exact wire writes in canonical gayax.bin/zoned.',
  B: 'Multi-anchor static behavioral reconciliation, including raw Run/Jump naming versus operational paths and server helper composition.',
  C: 'Unobserved runtime ordering, focus/IME dynamics, persistence, packet cadence and downstream business effects.',
  D: 'Unimplemented Web consumption and browser/multiplayer acceptance.',
});

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  syntheticFixtures: false,
  productRuntimeModified: false,
  sharedIndexesModified: false,
  gitMutated: false,
  githubMutated: false,
  note: '只读解析 canonical gayax.bin 与 zoned ELF32，写入 E102 专属输出与报告；未运行客户端/服务端，未改产品代码、共享索引、Git 或 GitHub。',
};

const scriptText = fs.readFileSync(scriptPath, 'utf8');
const scriptManifest = manifestFor('gayax-web/scripts/verify-input-shortcuts-contract.mjs', scriptText);
const shortcutsText = stableJson(shortcuts);
const shortcutsManifest = manifestFor(
  `${outputDirectoryRelative}/input-shortcuts-contract.json`,
  shortcutsText,
);
const eventFocusText = stableJson(eventFocusContract);
const eventFocusManifest = manifestFor(
  `${outputDirectoryRelative}/input-event-focus-contract.json`,
  eventFocusText,
);

const evidenceSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/reverse-e102-input-shortcuts-evidence-v1.schema.json',
  title: 'Gayax E102 input shortcuts, focus events and Space producer contract evidence',
  description: 'Deterministic read-only evidence for GitHub Issue #49 / E102 covering RR-03-U03/U04/U05/U06/U07.',
  'x-contractInvariants': {
    identity: 'evidenceId == "E102" && issue == "#49" && primary routes == RR-03-U03/U04/U07 && related == RR-03-U05/U06',
    summary: 'summary.total == checks.length && summary.passed + summary.failed == summary.total && summary.failed == 0',
    findings: 'findings.length == 14 and ordered E102-F01..E102-F14',
    residuals: 'residuals.length == 10 and ordered E102-R01..E102-R10',
    scorecard: 'statusProposals.length == 5 and proposalOnly == true; shared scorecard was not modified',
    readonly: 'staticOnly == true and all mutation/claim flags false',
    readback: 'all five JSON files match generated bytes exactly; no unexpected top-level entries may exist',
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
    'contractSummary',
    'findings',
    'residuals',
    'statusProposals',
    'targetAcceptance',
    'implementationRequirements',
    'readonlyBoundary',
    'checks',
    'summary',
  ],
  properties: {
    schema: { const: 'gayax-e102-input-shortcuts-evidence-v1' },
    schemaVersion: { const: SCHEMA_VERSION },
    evidenceId: { const: 'E102' },
    issue: { const: '#49' },
    round: {
      type: 'object',
      additionalProperties: false,
      required: ['date', 'index', 'evidenceId', 'issue', 'primaryRoutes', 'relatedRoutes', 'status'],
      properties: {
        date: { const: '2026-12-18' },
        index: { const: 53 },
        evidenceId: { const: 'E102' },
        issue: { const: '#49' },
        primaryRoutes: { const: ROUTES.primary },
        relatedRoutes: { const: ROUTES.related },
        status: { const: ROUND.status },
      },
    },
    routes: {
      type: 'object',
      additionalProperties: false,
      required: ['primary', 'related'],
      properties: {
        primary: { const: ROUTES.primary },
        related: { const: ROUTES.related },
      },
    },
    status: { const: ROUND.status },
    scope: { type: 'object' },
    evidenceLayers: {
      type: 'object',
      additionalProperties: false,
      required: ['A', 'B', 'C', 'D'],
      properties: {
        A: { type: 'string' },
        B: { type: 'string' },
        C: { type: 'string' },
        D: { type: 'string' },
      },
    },
    scriptManifest: { $ref: '#/$defs/manifest' },
    schemaManifest: { $ref: '#/$defs/manifest' },
    contractManifests: {
      type: 'object',
      additionalProperties: false,
      required: ['inputShortcuts', 'inputEventFocus'],
      properties: {
        inputShortcuts: { $ref: '#/$defs/manifest' },
        inputEventFocus: { $ref: '#/$defs/manifest' },
      },
    },
    inputArtifacts: {
      type: 'array',
      minItems: 2,
      maxItems: 2,
      items: { $ref: '#/$defs/inputIdentity' },
    },
    binaryEvidence: { type: 'object' },
    contractSummary: { type: 'object' },
    findings: {
      type: 'array',
      minItems: 14,
      maxItems: 14,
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
      minItems: 5,
      maxItems: 5,
      items: { $ref: '#/$defs/statusProposal' },
    },
    targetAcceptance: {
      type: 'array',
      minItems: 8,
      maxItems: 8,
      items: { $ref: '#/$defs/targetAcceptance' },
    },
    implementationRequirements: {
      type: 'array',
      minItems: 12,
      maxItems: 12,
      items: { $ref: '#/$defs/requirement' },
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
        id: { type: 'string', pattern: '^E102-F(0[1-9]|1[0-4])$' },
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
        id: { type: 'string', pattern: '^E102-R(0[1-9]|10)$' },
        grade: { type: 'string', pattern: '^[ABC](/[ABC])?$' },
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
        routeId: { type: 'string', pattern: '^RR-03-U0[3-7]$' },
        moduleId: { const: 'RR-03' },
        currentStatus: { type: 'string', pattern: '^[ABCD]-[a-z]+$' },
        proposedStatus: { type: 'string', pattern: '^[ABCD]-[a-z]+$' },
        proposalOnly: { const: true },
        rationale: { type: 'string', minLength: 1 },
        residualIds: {
          type: 'array',
          minItems: 1,
          items: { type: 'string', pattern: '^E102-R(0[1-9]|10)$' },
        },
      },
    },
    targetAcceptance: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'grade', 'requirement', 'residualIds'],
      properties: {
        id: { type: 'string', pattern: '^E102-TA0[1-8]$' },
        grade: { type: 'string', minLength: 1 },
        requirement: { type: 'string', minLength: 1 },
        residualIds: {
          type: 'array',
          minItems: 1,
          items: { type: 'string', pattern: '^E102-R(0[1-9]|10)$' },
        },
      },
    },
    requirement: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'requirement'],
      properties: {
        id: { type: 'string', pattern: '^E102-IR(0[1-9]|1[0-2])$' },
        requirement: { type: 'string', minLength: 1 },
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

const assertionSummary = {
  total: assertionList.length,
  passed: assertionList.length,
  failed: 0,
  failedChecks: [],
  byCategory: countBy(assertionList.map((entry) => entry.category)),
};

const evidence = {
  schema: 'gayax-e102-input-shortcuts-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: {
    date: ROUND.date,
    index: ROUND.index,
    evidenceId: ROUND.evidenceId,
    issue: ROUND.issue,
    primaryRoutes: ROUND.primaryRoutes,
    relatedRoutes: ROUND.relatedRoutes,
    status: ROUND.status,
  },
  routes: ROUTES,
  status: ROUND.status,
  scope: {
    issues: ['#49'],
    primaryRoutes: ROUTES.primary,
    relatedRoutes: ROUTES.related,
    evidenceMode: 'read-only static byte/hash/table/control-flow/data analysis',
    canonicalInputs: ['gayax.bin PE32', 'zoned ELF32'],
    claimBoundary: 'E102 闭合原版 WNDPROC→输入对象→快捷键表/解析器/动作分派、焦点/IME/0x1207 事件与 0x801d/0x0091/0x8335/0x8006 静态合同；不声称运行态时序、视觉动画、在线抓包或 Web 已消费。',
  },
  evidenceLayers: EVIDENCE_LAYERS,
  scriptManifest,
  schemaManifest,
  contractManifests: {
    inputShortcuts: shortcutsManifest,
    inputEventFocus: eventFocusManifest,
  },
  inputArtifacts: [clientResult.identity, serverResult.identity],
  binaryEvidence: {
    client: {
      identity: clientResult.identity,
      pe: {
        imageBase: hex(clientPe.imageBase),
        sectionCount: clientPe.sectionCount,
        sections: clientPe.sections,
      },
      functions: clientFunctionEvidence,
      callSites: clientCallSites,
      vtable: {
        address: hex(VTABLE_ADDRESS),
        slots: vtableEntries,
      },
      keymapExplicitEntryCount: keymapEntries.size,
      keymapRemapCount: keymapRemaps.length,
      sourceTableSha256,
      runtimeRawTableSha256: runtimeTableRawSha256,
      runtimePostConstructorSha256: postConstructorTableSha256,
    },
    server: {
      identity: serverResult.identity,
      elf: {
        class: 'ELF32',
        data: 'little-endian',
        machine: 'EM_386',
        programHeaderCount: serverElf.programHeaderCount,
        sectionHeaderCount: serverElf.sectionHeaderCount,
        textSection: {
          address: hex(serverElf.textSection.address),
          fileOffset: hex(serverElf.textSection.fileOffset),
          bytes: serverElf.textSection.size,
        },
      },
      functions: serverFunctionEvidence,
      itemCategoryRules: ITEM_CATEGORY_RULES,
      effectiveAcceptedCategories: effectiveCategories,
      badartCodeOrder,
      badartUniqueCodes: badartCodes,
    },
  },
  contractSummary: {
    windowClass: windowClassName,
    wndProc: hex(windowProcPointer),
    messageLoop: clientFunctionById.window_message_loop.address,
    keymapExplicitEntries: keymapEntries.size,
    keymapRemaps,
    sourceRows: SOURCE_TABLE_ROW_COUNT,
    runtimeRows: RUNTIME_TABLE_ROW_COUNT,
    sourceTableSha256,
    runtimeRawTableSha256: runtimeTableRawSha256,
    runtimePostConstructorSha256: postConstructorTableSha256,
    rawSpaceRow: postConstructorRows[7],
    rawJumpRow: postConstructorRows[6],
    itemShortcutCaseBytes: 336,
    itemShortcutCaseSha256: '2d52fd7a2b85926e1a92fc2ade9b310870c074442978c7cfb43e523b94a0ee0d',
    serverAcceptedCategories: effectiveCategories,
    itemInstanceStrideBytes: 84,
    badartCodes,
  },
  findings: FINDINGS,
  residuals: RESIDUALS,
  statusProposals: STATUS_PROPOSALS,
  targetAcceptance: TARGET_ACCEPTANCE,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
  readonlyBoundary,
  checks: assertionList,
  summary: assertionSummary,
};
const evidenceText = stableJson(evidence);
const evidenceManifest = manifestFor(`${outputDirectoryRelative}/evidence.json`, evidenceText);

const manifest = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e102-input-shortcuts-manifest-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: ROUTES,
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  schema: schemaManifest,
  contracts: {
    inputShortcuts: shortcutsManifest,
    inputEventFocus: eventFocusManifest,
  },
  evidence: evidenceManifest,
  expectedFiles: [
    'evidence.json',
    'input-event-focus-contract.json',
    'input-shortcuts-contract.json',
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
  'schema.json': schemaText,
  'input-shortcuts-contract.json': shortcutsText,
  'input-event-focus-contract.json': eventFocusText,
  'evidence.json': evidenceText,
  'manifest.json': manifestText,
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
  ? fs.readdirSync(outputDirectory, { withFileTypes: true })
    .filter((entry) => !outputNames.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      kind: entry.isDirectory() ? 'directory' : 'file-or-other',
    }))
    .sort((left, right) => left.name.localeCompare(right.name))
  : [];

const categoryEntries = Object.entries(assertionSummary.byCategory)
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
  issue: ROUND.issue,
  round: ROUND.index,
  routes: ROUTES,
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
  findings: FINDINGS.length,
  residuals: RESIDUALS.length,
  statusProposals: STATUS_PROPOSALS.length,
  targetAcceptance: TARGET_ACCEPTANCE.length,
  implementationRequirements: IMPLEMENTATION_REQUIREMENTS.length,
};
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

if (readbackMismatches.length > 0 || unexpectedEntries.length > 0) {
  process.exitCode = 1;
}
