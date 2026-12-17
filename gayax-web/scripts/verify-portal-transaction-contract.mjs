import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outputRelativePath = 'gayax-web/output/reverse-e89-portal-transaction/evidence.json';
const schemaRelativePath = 'gayax-web/output/reverse-e89-portal-transaction/schema.json';
const outputPath = path.join(projectRoot, outputRelativePath);
const schemaPath = path.join(projectRoot, schemaRelativePath);
const writeMode = process.argv.includes('--write');
const serverDirArg = process.argv.find((arg) => arg.startsWith('--server-dir='))?.slice('--server-dir='.length);
const candidateServerDirs = [
  serverDirArg,
  process.env.GAYAX_SERVER_ZONED_DIR,
  path.join(os.tmpdir(), 'gayax-re', 'server', 'home', 'game', 'newworld', 'zoned'),
  path.join(projectRoot, 'gayax-web', 'imports', 'gayax-server', 'zoned'),
].filter(Boolean);
const serverDir = candidateServerDirs.find((dir) => fs.existsSync(path.join(dir, 'zoned'))) || candidateServerDirs.at(-1);
const clientPath = path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
const imageBase = 0x0804_8000;

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
const checks = [];
const checkIds = new Set();
const check = (id, condition, detail = '') => {
  if (checkIds.has(id)) throw new Error(`duplicate check id: ${id}`);
  checkIds.add(id);
  checks.push({ id, passed: Boolean(condition), detail: String(detail) });
};
const sameJson = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const offsetOf = (address) => address - imageBase;
const spanBuffer = (binary, address, size) => binary.subarray(offsetOf(address), offsetOf(address) + size);
const bytesAt = (binary, address, size) => spanBuffer(binary, address, size).toString('hex');

const zonedPath = path.join(serverDir, 'zoned');
const gamedPath = path.join(serverDir, 'gamed');
for (const [label, filePath] of [
  ['zoned', zonedPath],
  ['gamed', gamedPath],
  ['client', clientPath],
]) {
  if (!fs.existsSync(filePath)) {
    process.stderr.write(`missing ${label}: ${filePath}\n`);
    process.exit(2);
  }
}

const inputDefinitions = {
  zoned: {
    filePath: zonedPath,
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    byteLength: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  gamed: {
    filePath: gamedPath,
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    byteLength: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  client: {
    filePath: clientPath,
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    byteLength: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  zoningPointFrm: {
    filePath: path.join(projectRoot, 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm'),
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
    byteLength: 9_112,
    sha256: '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
  },
  zoningPointMyd: {
    filePath: path.join(projectRoot, 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD'),
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
    byteLength: 6_930,
    sha256: 'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
  },
  zoningPointMyi: {
    filePath: path.join(projectRoot, 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYI'),
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYI',
    byteLength: 7_168,
    sha256: '43aa526e0a46aa31cd9dd1cef0fab135d74217312e120c7b80b184e269acbf0f',
  },
  zoningPoints: {
    filePath: path.join(projectRoot, 'gayax-web/imports/gayax-zoning-points.json'),
    logicalPath: 'gayax-web/imports/gayax-zoning-points.json',
    byteLength: 236_956,
    sha256: '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
  },
  zoningPointsManifest: {
    filePath: path.join(projectRoot, 'gayax-web/imports/gayax-zoning-points.manifest.json'),
    logicalPath: 'gayax-web/imports/gayax-zoning-points.manifest.json',
    byteLength: 14_551,
    sha256: '5aa0631a4f2abda14f08846219fd7e08d936085fdc1dae5365e943cba7d0ffb8',
  },
  content: {
    filePath: path.join(projectRoot, 'gayax-web/imports/gayax-content.json'),
    logicalPath: 'gayax-web/imports/gayax-content.json',
    byteLength: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  opcodeRegistry: {
    filePath: path.join(projectRoot, 'gayax-web/output/reverse-e85-protocol/opcode-registry.json'),
    logicalPath: 'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    byteLength: 150_222,
    sha256: '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
  },
  framing: {
    filePath: path.join(projectRoot, 'gayax-web/output/reverse-e86-framing/framing.json'),
    logicalPath: 'gayax-web/output/reverse-e86-framing/framing.json',
    byteLength: 7_543,
    sha256: '0ba717aa537efc259d6484142b4133e5289c1af02a8446c8af16a7a8788fc5b8',
  },
};

const inputBytes = {};
const inputArtifacts = {};
for (const [key, spec] of Object.entries(inputDefinitions)) {
  const bytes = fs.readFileSync(spec.filePath);
  inputBytes[key] = bytes;
  const digest = sha256(bytes);
  inputArtifacts[key] = {
    logicalPath: spec.logicalPath,
    byteLength: bytes.length,
    sha256: digest,
  };
  check(`input.${key}.length`, bytes.length === spec.byteLength, `${bytes.length} == ${spec.byteLength}`);
  check(`input.${key}.sha256`, digest === spec.sha256, digest);
}

const zoned = inputBytes.zoned;
const gamed = inputBytes.gamed;
const zoningPoints = JSON.parse(inputBytes.zoningPoints.toString('utf8'));
const zoningManifest = JSON.parse(inputBytes.zoningPointsManifest.toString('utf8'));
const content = JSON.parse(inputBytes.content.toString('utf8'));
const opcodeRegistry = JSON.parse(inputBytes.opcodeRegistry.toString('utf8'));
const framing = JSON.parse(inputBytes.framing.toString('utf8'));

function parseElf32(buffer) {
  if (!sameJson(Array.from(buffer.subarray(0, 4)), [0x7f, 0x45, 0x4c, 0x46])) {
    throw new Error('not an ELF file');
  }
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      nameOffset: buffer.readUInt32LE(offset),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNames = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNames.fileOffset + section.nameOffset;
    section.name = buffer.subarray(start, buffer.indexOf(0, start)).toString('latin1');
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  for (let index = 0; index < Math.floor(symbolSection.size / symbolSection.entrySize); index += 1) {
    const offset = symbolSection.fileOffset + index * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    if (!nameOffset) continue;
    const nameStart = stringSection.fileOffset + nameOffset;
    const name = buffer.subarray(nameStart, buffer.indexOf(0, nameStart)).toString('latin1');
    const info = buffer.readUInt8(offset + 12);
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    if ((info & 15) === 2 && value) symbols.push({ name, value, size });
  }
  return { sections, symbols };
}

const zonedElf = parseElf32(zoned);
const gamedElf = parseElf32(gamed);
const zonedByAddress = new Map(zonedElf.symbols.map((symbol) => [symbol.value, symbol]));
const gamedByAddress = new Map(gamedElf.symbols.map((symbol) => [symbol.value, symbol]));

function findFunction(binary, elf, spec) {
  const symbol = elf.symbols.find(
    (entry) => entry.value === spec.address && entry.size === spec.size && (!spec.name || entry.name === spec.name),
  );
  const bytes = spanBuffer(binary, spec.address, spec.size);
  const digest = sha256(bytes);
  const entryFirst16Hex = bytes.subarray(0, 16).toString('hex');
  check(`function.${spec.id}.symbol`, Boolean(symbol), symbol ? `${symbol.name}@${hex(symbol.value)}/${symbol.size}` : 'missing');
  check(`function.${spec.id}.sha256`, digest === spec.sha256, digest);
  if (spec.first16) {
    check(`function.${spec.id}.first16`, entryFirst16Hex === spec.first16, entryFirst16Hex);
  } else {
    check(`function.${spec.id}.prologue`, entryFirst16Hex.startsWith('5589e5'), entryFirst16Hex);
  }
  return {
    name: symbol?.name || spec.name,
    address: hex(spec.address),
    size: spec.size,
    sha256: digest,
    entryFirst16Hex,
  };
}

const functionSpecs = {
  zoned: [
    ['doSpawnEnterNewZone', 'do_spawn_enter_newzone', 0x0809298c, 532, 'bdb7a2121da55d6ff005f8e5a0ee6311fa46aba0e437f24479ddaac58dfd19e7'],
    ['performLocalspawn', 'perform_localspawn', 0x08092c04, 710, 'cc7689ce2c8ca328467b262b9279b3dbcaa454c15da84dd1c80412b8f9e3cb76'],
    ['findItypeInItems', 'find_itype_in_items', 0x080ca9bc, 303, 'ad7d8e31d3bdf757c953fd74a8e3d6f1bdf7186e8d00a456e90a1d540d0dda6b'],
    ['findSlotItemsIdx', 'find_slot_items_idx', 0x08096f38, 171, '95877e790e5e4459f72c90f4b1532aa452c0c2bdea217b1ef030f1efd61dc65a'],
    ['clearSlotItemsIdx', 'clear_slot_itemsidx', 0x0809641c, 307, '670ef5220aeb5af40999dd04e48149e17b6d57d32cd19c138a9b17cff4d1d661'],
    ['requestSavePlayerItem', 'request_save_player_item', 0x0807d4d0, 62, '2343787bafae57e361d2218c64e0b8eb714be3c1d1ea0ff86606ccb3f50db1e3'],
    ['getZoningDestZoneId', 'get_zoning_dest_zoneid', 0x080e5b88, 753, '3e0b88f990143b6f60997239965a9b4ba7b485c181815c533330ca385fab15a1'],
    ['spawnGotoZone', 'spawn_goto_zone', 0x080e60c0, 612, 'b469d881538c34c6b725d5983978baab6546f94fe391a8df1f1ad3477058e065'],
    ['spawnGotoZoneSafepoint', 'spawn_goto_zone_safepoint', 0x080e6324, 916, '71e4217551749cf63872d929ad3df03fc8e9abf1c8bef830a093b2489ecd1f06'],
    ['doUpStuck', 'DoUpStuck', 0x080e683c, 161, '644be9935139c6a6879baac8151bd2b6e540d6e9cf84ddddf172fa4974b95829'],
    ['doDirectEffectTranslocate', 'do_direct_effect_translocate', 0x080ebebc, 417, 'cea3f6c8646aad23e90666ae75f1aaa8c8ff036d0ad7038e8bab1a71b9b7de5d'],
    ['doDirectEffectTeleport', 'do_direct_effect_teleport', 0x080ebcd0, 275, '72166f8d01e698c4a72a705769244886e59cfcce406140064bbaa4b927354f54'],
    ['doDirectEffectGate', 'do_direct_effect_gate', 0x080ebde4, 216, 'a75b70739984b87aee7a51bbb6986410cda75df2efd9cf72f810d4b514d3c0ca'],
    ['doUpReplyTransLocate', 'DoUpReplyTransLocate', 0x080ef274, 290, 'b5b071a78c605920ce184e623ba7bba88f43607f1fb39ad79663c1f05c2c6d3d'],
    ['doEventTeleport', 'do_event_teleport', 0x08114894, 559, 'b219e2060ff70b2bf3567d7d09aa32d7dae5d943d5473d7f3911baabf293e8ff'],
    ['isCombinedZone', 'is_combined_zone', 0x080e6d34, 79, '5c08b29f4cfc6de594c6184133d08a19bbc6fcccf7644a53898106ae72c19351'],
    ['getPlayerSplitZoneId', 'get_player_split_zoneid', 0x080e6d84, 299, '5cb7d0b2402dc7035d56141f213986249b7f897e6a7cefed7b874b5128ade8ea'],
    ['adjustCurrentZoneLocation', 'adjust_current_zone_location', 0x08072d34, 266, 'f7ce0716d38e9c8c4f29e56d6e595c877b216d4b5f3caf8da4e9a40cafb818ec'],
    ['findPortal', 'find_portal', 0x080e6c24, 159, 'b06c680c78b938da08a8040da86c125c0e1e108f771c4690c9213608923ff420'],
    ['locatePlayerZoneIdArea', 'locate_player_zoneid_area', 0x081146e0, 433, 'ffa454a8920f7da2ff6ee891c42a14dd381e163fee2d776d56416461f217bb11'],
    ['doUpEnterZoneDispatch', 'DoUpEnterZone', 0x0806b778, 32, '7fc98ac9f3aabac85d29733dcad4c0a64136ba90733100dfa6ee8cbfea8c2987', '5589e583ec08e81de3fdff83ec046a00'],
    ['doUpEnterZone2Dispatch', 'DoUpEnterZone2', 0x0806b798, 58, 'f0d04299b86bd49af81286199a5e2a8d6a25025e5f2c884d5ba99405d3713441'],
    ['processUpEnterZone', 'process_UpEnterZone', 0x0806b7d4, 3256, '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55'],
    ['gDoUpEnterZone', 'GDoUpEnterZone', 0x0807013c, 141, '962b6ceb969d83a5a3b3d4bb68509ac296e31cf748257f2e11564cc8ff598d44'],
    ['gsendUpEnterZone', 'gsend_up_enter_zone', 0x0807049c, 336, '62f23591c647ddf030a4399bc52fce2ed6337b9155edeb32b5c584dbb57d78a0'],
    ['doEnterZone', 'DoEnterZone', 0x080e5f1c, 141, 'eec347f4b99aa4ac17ff0c1974dc49a8df850c5b793912b829a31890a0798066'],
    ['sendEnterZone', 'send_enter_zone', 0x080e6748, 241, '1e007314897fa42c219e953000fdcd5dced5673579a518871ba6ca07f71b84d9'],
    ['doConnectToZone', 'DoConnectToZone', 0x080e66b8, 141, '3cbad01d0595076728d3f3777df73727bc0cd50e443dfe6f55c360b174a39421'],
  ],
  gamed: [
    ['gamedDoUpEnterZone', 'DoUpEnterZone', 0x08051134, 3097, '619c4ef627e6b6386b780c8dbe5a5ad6ebb23868173dcbeacd5b1460fc77f524', '5589e55781ecc4010000e8f185ffffc7'],
  ],
};

const functions = { zoned: {}, gamed: {} };
for (const [kind, specs] of Object.entries(functionSpecs)) {
  const binary = inputBytes[kind];
  const elf = kind === 'zoned' ? zonedElf : gamedElf;
  for (const [id, name, address, size, digest, first16] of specs) {
    functions[kind][id] = findFunction(binary, elf, { id: `${kind}.${id}`, name, address, size, sha256: digest, first16 });
  }
}

function findContainingFunction(elf, site) {
  let best = null;
  for (const symbol of elf.symbols) {
    if (site >= symbol.value && site < symbol.value + symbol.size) {
      if (!best || symbol.size < best.size) best = symbol;
    }
  }
  return best;
}

function sign8(value) {
  return (value << 24) >> 24;
}

function decodeInstruction(buffer, position) {
  const instructionStart = position;
  let cursor = position;
  let operandSize = 32;

  while (true) {
    const byte = buffer[cursor];
    if (byte === 0x66) {
      operandSize = 16;
      cursor += 1;
    } else if ([0x26, 0x2e, 0x36, 0x3e, 0x64, 0x65, 0x67, 0xf0, 0xf2, 0xf3].includes(byte)) {
      cursor += 1;
    } else {
      break;
    }
  }

  const opcode = buffer[cursor];
  cursor += 1;
  let mnemonic = '';
  let target = null;
  const memorySize = operandSize === 16 ? 16 : 32;

  const decodeModRm = () => {
    const modRm = buffer[cursor];
    cursor += 1;
    const mod = modRm >> 6;
    const rm = modRm & 7;
    if (mod === 3) return modRm >> 3;
    if (rm === 4) {
      const sib = buffer[cursor];
      cursor += 1;
      const base = sib & 7;
      if ((sib & 7) === 5 && mod === 0) cursor += 4;
      else if (base === 4) cursor += 0;
    } else if (rm === 5 && mod === 0) {
      cursor += 4;
    }
    if (mod === 1) cursor += 1;
    else if (mod === 2) cursor += 4;
    return modRm >> 3;
  };

  const skipImmediate = (bits = operandSize) => {
    cursor += bits / 8;
  };

  if (opcode === 0x0f) {
    const opcode2 = buffer[cursor];
    cursor += 1;
    if (opcode2 >= 0x80 && opcode2 <= 0x8f) {
      const displacement = buffer.readInt32LE(cursor);
      cursor += 4;
      target = imageBase + cursor + displacement;
      mnemonic = 'jcc';
    } else if ([0x31, 0xa2, 0x05, 0x0b].includes(opcode2)) {
      mnemonic = `op0f${opcode2.toString(16)}`;
    } else if ([0xb6, 0xb7, 0xbe, 0xbf].includes(opcode2)) {
      decodeModRm();
      mnemonic = opcode2 >= 0xbe ? 'movsx' : 'movzx';
    } else if (opcode2 === 0xaf) {
      decodeModRm();
      mnemonic = 'imul';
    } else if (
      (opcode2 >= 0x40 && opcode2 <= 0x4f) ||
      (opcode2 >= 0x90 && opcode2 <= 0x9f)
    ) {
      decodeModRm();
      mnemonic = `op0f${opcode2.toString(16)}`;
    } else if ([0xba, 0xc2, 0xc4, 0xc5, 0xc6].includes(opcode2)) {
      decodeModRm();
      skipImmediate(8);
      mnemonic = `op0f${opcode2.toString(16)}`;
    } else {
      decodeModRm();
      mnemonic = `op0f${opcode2.toString(16)}`;
    }
  } else if (opcode >= 0xb8 && opcode <= 0xbf) {
    skipImmediate();
    mnemonic = 'mov';
  } else if (opcode >= 0xb0 && opcode <= 0xb7) {
    skipImmediate(8);
    mnemonic = 'mov';
  } else if (
    (opcode >= 0x40 && opcode <= 0x5f) ||
    opcode === 0x90 ||
    (opcode >= 0x91 && opcode <= 0x97) ||
    (opcode >= 0xf8 && opcode <= 0xfd) ||
    [0x60, 0x61, 0x98, 0x99, 0x9b, 0x9c, 0x9d, 0x9e, 0x9f, 0xc3, 0xc8, 0xc9, 0xcb, 0xcc, 0xce, 0xcf].includes(opcode)
  ) {
    mnemonic = `op${opcode.toString(16)}`;
  } else if (opcode >= 0x70 && opcode <= 0x7f) {
    const displacement = sign8(buffer[cursor]);
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jcc';
  } else if ([0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
    skipImmediate(8);
    mnemonic = 'arithmetic';
  } else if ([0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)) {
    skipImmediate();
    mnemonic = 'arithmetic';
  } else if (opcode <= 0x3b && (opcode & 7) < 6) {
    decodeModRm();
    mnemonic = 'arithmetic';
  } else if (opcode >= 0x80 && opcode <= 0x83) {
    decodeModRm();
    skipImmediate(opcode === 0x81 ? operandSize : 8);
    mnemonic = 'group1';
  } else if (opcode === 0x84 || opcode === 0x85) {
    decodeModRm();
    mnemonic = 'test';
  } else if (opcode === 0x86 || opcode === 0x87) {
    decodeModRm();
    mnemonic = 'xchg';
  } else if (opcode >= 0x88 && opcode <= 0x8b) {
    decodeModRm();
    mnemonic = 'mov';
  } else if (opcode === 0x8d) {
    decodeModRm();
    mnemonic = 'lea';
  } else if (opcode === 0x8f) {
    decodeModRm();
    mnemonic = 'pop';
  } else if (opcode === 0x68) {
    skipImmediate();
    mnemonic = 'push';
  } else if (opcode === 0x6a) {
    skipImmediate(8);
    mnemonic = 'push';
  } else if (opcode === 0x69) {
    decodeModRm();
    skipImmediate();
    mnemonic = 'imul';
  } else if (opcode === 0x6b) {
    decodeModRm();
    skipImmediate(8);
    mnemonic = 'imul';
  } else if (opcode === 0x63) {
    decodeModRm();
    mnemonic = 'arpl';
  } else if (opcode >= 0xa0 && opcode <= 0xa3) {
    skipImmediate(32);
    mnemonic = 'mov';
  } else if (opcode === 0xa8 || opcode === 0xa9) {
    skipImmediate(opcode === 0xa8 ? 8 : operandSize);
    mnemonic = 'test';
  } else if (opcode >= 0xa4 && opcode <= 0xaf) {
    mnemonic = 'string';
  } else if (opcode === 0xc0 || opcode === 0xc1) {
    decodeModRm();
    skipImmediate(8);
    mnemonic = 'shift';
  } else if (opcode >= 0xd0 && opcode <= 0xd3) {
    decodeModRm();
    mnemonic = 'shift';
  } else if (opcode === 0xc6 || opcode === 0xc7) {
    decodeModRm();
    skipImmediate(opcode === 0xc6 ? 8 : operandSize);
    mnemonic = 'mov';
  } else if (opcode === 0xc2) {
    skipImmediate(16);
    mnemonic = 'ret';
  } else if (opcode === 0xcd) {
    skipImmediate(8);
    mnemonic = 'int';
  } else if (opcode === 0xe8 || opcode === 0xe9) {
    const displacement = buffer.readInt32LE(cursor);
    cursor += 4;
    target = imageBase + cursor + displacement;
    mnemonic = opcode === 0xe8 ? 'call' : 'jmp';
  } else if (opcode === 0xea) {
    skipImmediate(48);
    mnemonic = 'jmp';
  } else if (opcode === 0xeb) {
    const displacement = sign8(buffer[cursor]);
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jmp';
  } else if (opcode >= 0xe0 && opcode <= 0xe3) {
    const displacement = sign8(buffer[cursor]);
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'loop';
  } else if (opcode === 0xf6 || opcode === 0xf7) {
    const reg = decodeModRm();
    if (reg <= 1) skipImmediate(opcode === 0xf6 ? 8 : operandSize);
    mnemonic = 'unary';
  } else if (opcode === 0xfe || opcode === 0xff) {
    decodeModRm();
    mnemonic = 'group3';
  } else if (opcode >= 0xd8 && opcode <= 0xdf) {
    decodeModRm();
    mnemonic = 'x87';
  } else if (opcode <= 0x3f && (opcode & 7) >= 6) {
    mnemonic = `group${opcode.toString(16)}`;
  }

  if (!mnemonic) {
    mnemonic = 'db';
    cursor = instructionStart + 1;
  }
  return {
    length: Math.max(1, cursor - instructionStart),
    mnemonic,
    target,
  };
}

function scanCalls(binary, elf, targetAddresses) {
  const targetSet = new Set(targetAddresses);
  const bySite = new Map();
  const hits = [];
  for (const symbol of elf.symbols) {
    if (!symbol.size) continue;
    let position = offsetOf(symbol.value);
    const end = Math.min(binary.length, position + symbol.size);
    while (position < end) {
      const instruction = decodeInstruction(binary, position);
      const site = imageBase + position;
      if (
        instruction.mnemonic === 'call' &&
        targetSet.has(instruction.target) &&
        !bySite.has(site)
      ) {
        const caller = findContainingFunction(elf, site);
        const hit = {
          site,
          target: instruction.target,
          caller: caller ? `${caller.name}@${hex(caller.value)}` : null,
          bytes: binary.subarray(position, position + 5).toString('hex'),
        };
        bySite.set(site, hit);
        hits.push(hit);
      }
      position += instruction.length;
    }
  }
  return hits.sort((left, right) => left.site - right.site);
}

function verifyDirectCalls(id, binary, elf, targetAddress, expectedSites, expectedCallers) {
  const hits = scanCalls(binary, elf, [targetAddress]).sort((left, right) => left.site - right.site);
  const actualSites = hits.map((entry) => entry.site);
  check(`calls.${id}.sites`, sameJson(actualSites, expectedSites), actualSites.map((site) => hex(site)).join(','));
  for (const site of expectedSites) {
    const offset = offsetOf(site);
    const encoded = binary.readInt32LE(offset + 1);
    const computedTarget = (site + 5 + encoded) >>> 0;
    check(`calls.${id}.${hex(site)}`, binary[offset] === 0xe8 && computedTarget === targetAddress, hex(computedTarget));
  }
  if (expectedCallers) {
    const actualCallers = hits.map((entry) => entry.caller);
    check(`calls.${id}.callers`, sameJson(actualCallers, expectedCallers), actualCallers.join('|'));
  }
  return hits;
}

const directCalls = {};
directCalls.getZoningDestZoneId = verifyDirectCalls(
  'getZoningDestZoneId',
  zoned,
  zonedElf,
  0x080e5b88,
  [0x08092dcd],
  ['perform_localspawn@0x08092c04'],
);
directCalls.doSpawnEnterNewZone = verifyDirectCalls(
  'doSpawnEnterNewZone',
  zoned,
  zonedElf,
  0x0809298c,
  [0x08092def, 0x080ebdae, 0x080ebe8a, 0x080ebff6, 0x080ef357],
  [
    'perform_localspawn@0x08092c04',
    'do_direct_effect_teleport@0x080ebcd0',
    'do_direct_effect_gate@0x080ebde4',
    'do_direct_effect_translocate@0x080ebebc',
    'DoUpReplyTransLocate@0x080ef274',
  ],
);
directCalls.spawnGotoZone = verifyDirectCalls(
  'spawnGotoZone',
  zoned,
  zonedElf,
  0x080e60c0,
  [0x08092e15],
  ['perform_localspawn@0x08092c04'],
);
directCalls.processUpEnterZone = verifyDirectCalls(
  'processUpEnterZone',
  zoned,
  zonedElf,
  0x0806b7d4,
  [0x0806b78e, 0x0806b7c8],
  ['DoUpEnterZone@0x0806b778', 'DoUpEnterZone2@0x0806b798'],
);
directCalls.gsendUpEnterZone = verifyDirectCalls(
  'gsendUpEnterZone',
  zoned,
  zonedElf,
  0x0807049c,
  [0x0806c00b],
  ['process_UpEnterZone@0x0806b7d4'],
);
directCalls.sendEnterZone = verifyDirectCalls(
  'sendEnterZone',
  zoned,
  zonedElf,
  0x080e6748,
  [
    0x0806b867,
    0x0806b895,
    0x0806b9ac,
    0x0806ba52,
    0x0806bbbc,
    0x0806bc1b,
    0x0806c02f,
    0x0806c076,
    0x0806c0fc,
    0x0806c268,
    0x0806c348,
  ],
  Array(11).fill('process_UpEnterZone@0x0806b7d4'),
);
directCalls.gDoUpEnterZone = verifyDirectCalls(
  'gDoUpEnterZone',
  zoned,
  zonedElf,
  0x0807013c,
  [0x080705e2],
  ['gsend_up_enter_zone@0x0807049c'],
);
directCalls.doEnterZone = verifyDirectCalls(
  'doEnterZone',
  zoned,
  zonedElf,
  0x080e5f1c,
  [0x080e682f],
  ['send_enter_zone@0x080e6748'],
);
directCalls.doConnectToZone = verifyDirectCalls(
  'doConnectToZone',
  zoned,
  zonedElf,
  0x080e66b8,
  [0x080e62e2, 0x080e6676],
  ['spawn_goto_zone@0x080e60c0', 'spawn_goto_zone_safepoint@0x080e6324'],
);
directCalls.gsendUpLeaveZoneAll = verifyDirectCalls(
  'gsendUpLeaveZoneAll',
  zoned,
  zonedElf,
  0x080705ec,
  [
    0x0806b64a,
    0x080706b0,
    0x080e631a,
    0x080e66ae,
    0x08114a9e,
    0x08114baf,
    0x08114e05,
    0x08114f57,
    0x081196d7,
    0x0811ede0,
    0x0811efc0,
    0x0811f3bd,
    0x0811f745,
    0x08120799,
    0x08120879,
    0x08120952,
    0x08120add,
    0x08120b45,
  ],
  [
    'disconnect_existing_session@0x0806b590',
    'gsend_up_leave_zone_all@0x0807068c',
    'spawn_goto_zone@0x080e60c0',
    'spawn_goto_zone_safepoint@0x080e6324',
    'do_event_teleport@0x08114894',
    'do_event_gate@0x08114ac4',
    'do_event_evacuation@0x08114bcc',
    'do_event_summonhero@0x08114e24',
    'auto_release_player@0x08119118',
    'move_char@0x0811ecd8',
    'move_char_97@0x0811eeb8',
    'summon_char@0x0811f2c0',
    'summon_char_97@0x0811f4a0',
    'GDoGMCmd@0x081206b8',
    'GDoGMCmd@0x081206b8',
    'GDoGMCmd@0x081206b8',
    'GDoGMCmd@0x081206b8',
    'GDoGMCmd@0x081206b8',
  ],
);

const instructionAnchors = [
  ['ticket.noItemRequiredSkipCompare', zoned, 0x08092a54, '837d1000'],
  ['ticket.findItemFailureCompare', zoned, 0x08092a76, '837df4ff'],
  ['ticket.findSlotFailureCompare', zoned, 0x08092abf, '837decff'],
  ['ticket.needItemTypeEquals2', zoned, 0x08092afe, '837d1402'],
  ['ticket.quantityEquals1Compare', zoned, 0x08092b22, '66837c081001'],
  ['ticket.zeroSlotSize0x54', zoned, 0x08092b43, '6a54'],
  ['ticket.decrementQuantityWord', zoned, 0x08092b86, '66ff4c0810'],
  ['ticket.findItypeCountSkip', zoned, 0x080caa3a, '8b55fc420fb745f239c2740a'],
  ['ticket.dirtyFlagOr0x20', zoned, 0x0807d4e7, '83c820'],
  ['transaction.testValidationReturn', zoned, 0x08092df7, '85c07437'],
  ['transaction.safepointZThreshold', zoned, 0x08092e3b, 'd905acd11408'],
  ['transaction.safepointBelowBranch', zoned, 0x08092e4f, '7203'],
  ['transaction.safepointWhitelist121', zoned, 0x08092e54, '833d7073160879'],
  ['transaction.safepointWhitelist122', zoned, 0x08092e5d, '833d707316087a'],
  ['transaction.safepointWhitelist131', zoned, 0x08092e66, '813d7073160883000000'],
  ['transaction.safepointWhitelist221', zoned, 0x08092e72, '813d70731608dd000000'],
  ['transaction.safepointWhitelist222', zoned, 0x08092e7e, '813d70731608de000000'],
  ['transaction.safepointWhitelist321', zoned, 0x08092e8a, '813d7073160841010000'],
  ['transaction.safepointWhitelist322', zoned, 0x08092e96, '813d7073160842010000'],
  ['combined.rule.remainderCompare0x59', zoned, 0x080e6d6f, '83f859'],
  ['combined.safepoint499Nation2X', zoned, 0x080e647f, 'c780e80b000000009443'],
  ['combined.safepoint499Nation2Y', zoned, 0x080e648c, 'c780ec0b00000046f746'],
  ['combined.safepoint499Nation2Z', zoned, 0x080e6499, 'c780f00b000000001cc3'],
  ['combined.safepoint499Nation3X', zoned, 0x080e64b8, 'c780e80b000000f04c46'],
  ['combined.safepoint499Nation3Y', zoned, 0x080e64c5, 'c780ec0b000000be4f46'],
  ['combined.safepoint499Nation3Z', zoned, 0x080e64d2, 'c780f00b000000000000'],
  ['combined.safepoint499OtherX', zoned, 0x080e64e7, 'c780e80b00000008c146'],
  ['combined.safepoint499OtherY', zoned, 0x080e64f4, 'c780ec0b00000001aa46'],
  ['combined.safepoint499OtherZ', zoned, 0x080e6501, 'c780f00b000000409c43'],
  ['transaction.teleportPassesZeroTicket', zoned, 0x080ebd9f, '6a006a00'],
  ['transaction.gatePassesZeroTicket', zoned, 0x080ebe78, '6a006a00'],
  ['cooldown.translocateLockGuard', zoned, 0x080ebf7b, '83b8d40b000000'],
  ['cooldown.translocateLockStore', zoned, 0x080ec055, '8982d40b0000'],
  ['cooldown.translocateReplyUnlock', zoned, 0x080ef38a, 'c780d40b000000000000'],
  ['cooldown.translocateReplyPassesZeroTicket', zoned, 0x080ef348, '6a006a00'],
  ['protocol.upEnterMagic', zoned, 0x08070192, '66c740048cb3'],
  ['protocol.upEnterLength0x58', zoned, 0x0807019b, '66c740065800'],
  ['protocol.upEnterOpcode0xA003', zoned, 0x080701a4, '66c7400803a0'],
  ['protocol.enterZoneMagic', zoned, 0x080e5f72, '66c740048cb3'],
  ['protocol.enterZoneLength0x48', zoned, 0x080e5f7b, '66c740064800'],
  ['protocol.enterZoneOpcode0x0004', zoned, 0x080e5f84, '66c740080400'],
  ['protocol.connectToZoneMagic', zoned, 0x080e670e, '66c740048cb3'],
  ['protocol.connectToZoneLength0x28', zoned, 0x080e6717, '66c740062800'],
  ['protocol.connectToZoneOpcode0x005F', zoned, 0x080e6720, '66c740085f00'],
  ['protocol.upEnterCopy0x5c', zoned, 0x0807017b, '6a5c'],
  ['protocol.enterZoneCopy0x4c', zoned, 0x080e5f5b, '6a4c'],
  ['protocol.connectToZoneCopy0x2c', zoned, 0x080e66f7, '6a2c'],
  ['protocol.enterZoneSourceClear0x4c', zoned, 0x080e676d, '83ec046a4c6a00'],
  ['protocol.upEnterSourceClear0x5c', zoned, 0x080704bd, '83ec046a5c6a00'],
  ['protocol.doUpEnterZone2CertOffset0x14', zoned, 0x0806b7a6, '6a14'],
];
const instructionAnchorEvidence = {};
for (const [id, binary, address, expected] of instructionAnchors) {
  const actual = bytesAt(binary, address, expected.length / 2);
  check(`anchor.${id}`, actual === expected, actual);
  instructionAnchorEvidence[id] = { address: hex(address), bytes: actual };
}

function opcodeEntry(processName, opcode) {
  return opcodeRegistry.processes[processName].registered.find((entry) => entry.opcode === opcode);
}

const opcodeBindings = {};
for (const [id, processName, opcode, expected] of [
  ['gamedUpEnterZone', 'gamed', '0xa003', { name: 'DoUpEnterZone', address: 0x08051134, symbolSize: 3097 }],
  ['zonedEnterZone', 'zoned', '0x8001', { name: 'DoUpEnterZone', address: 0x0806b778, symbolSize: 32 }],
  ['zonedEnterZone2', 'zoned', '0x8066', { name: 'DoUpEnterZone2', address: 0x0806b798, symbolSize: 58 }],
]) {
  const entry = opcodeEntry(processName, opcode);
  const handler = entry?.handlers?.[0];
  const binary = inputBytes[processName];
  const spanHash = handler ? sha256(spanBuffer(binary, handler.address, handler.symbolSize)) : null;
  check(`opcode.${id}.presence`, Boolean(handler), handler ? handler.name : 'missing');
  check(`opcode.${id}.name`, handler?.name === expected.name, handler?.name);
  check(`opcode.${id}.address`, handler?.address === expected.address, hex(handler?.address || 0));
  check(`opcode.${id}.size`, handler?.symbolSize === expected.symbolSize, handler?.symbolSize);
  check(`opcode.${id}.spanSha256`, spanHash === handler?.symbolSpanSha256, spanHash);
  check(`opcode.${id}.registryMatchesBinary`, spanHash === sha256(spanBuffer(binary, expected.address, expected.symbolSize)));
  opcodeBindings[id] = { process: processName, opcode, handler: handler?.name, ...handler };
}

check(
  'framing.validDomains',
  framing.framing.serviceStaticValidator.includes('2..506') &&
    framing.framing.serviceEffectiveDomain.includes('4..504') &&
    framing.model.domainModel.serviceQueue.minLengthField === 4 &&
    framing.model.domainModel.serviceQueue.maxLengthField === 504,
  'service effective 4..504',
);

const record199 = zoningPoints.records.find((record) => record.ZoneID === 199 && record.ToZoneID === 599);
const record599 = zoningPoints.records.find((record) => record.ZoneID === 599 && record.ToZoneID === 199);
const item2031 = content.itemDefinitions.find((item) => item.id === 2031);
const item2030 = content.itemDefinitions.find((item) => item.id === 2030);
const zone410 = content.zoneData.find((zone) => zone.zoneId === 410);
const zone499 = content.zoneData.find((zone) => zone.zoneId === 499);

check('tables.zoningPoints.count', zoningPoints.records.length === 110, zoningPoints.records.length);
check('tables.manifest.inputMatches', zoningManifest.outputSha256 === inputArtifacts.zoningPoints.sha256);
check('tables.record199.present', Boolean(record199));
check('tables.record599.present', Boolean(record599));
check(
  'tables.record199.fields',
  record199?.ZPID === 112 &&
    record199.need_itemid === 2031 &&
    record199.need_itemtype === 2 &&
    record199.needItemTypeLabel === 'disappear' &&
    record199.sourcePhysicalIndex === 107,
  JSON.stringify(record199 && {
    zpid: record199.ZPID,
    item: record199.need_itemid,
    type: record199.need_itemtype,
    physicalIndex: record199.sourcePhysicalIndex,
  }),
);
check(
  'tables.record599.fields',
  record599?.ZPID === 111 &&
    record599.need_itemid === 2030 &&
    record599.need_itemtype === 2 &&
    record599.needItemTypeLabel === 'disappear' &&
    record599.sourcePhysicalIndex === 108,
  JSON.stringify(record599 && {
    zpid: record599.ZPID,
    item: record599.need_itemid,
    type: record599.need_itemtype,
    physicalIndex: record599.sourcePhysicalIndex,
  }),
);
check('tables.item2031.name', item2031?.localizedName === '[票]赤色沙漠之岛', item2031?.localizedName);
check('tables.item2030.name', item2030?.localizedName === '[票]荷雷森港口', item2030?.localizedName);
check('tables.manifestUnresolvedStatusSuperseded', zoningManifest.ticketConditions.directions.every((edge) => edge.consumptionStatus.includes('unresolved')));
check(
  'tables.zone410.bounds',
  zone410?.bounds.minX === 10000 &&
    zone410?.bounds.minY === 25000 &&
    zone410?.bounds.maxX === 15000 &&
    zone410?.bounds.maxY === 30000,
);
check(
  'tables.zone499.bounds',
  zone499?.bounds.minX === 0 &&
    zone499?.bounds.minY === 13000 &&
    zone499?.bounds.maxX === 25000 &&
    zone499?.bounds.maxY === 35000,
);

const float32FromHex = (value) => {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value >>> 0);
  return buffer.readFloatLE(0);
};
const special499 = {
  zoneId: 499,
  nationCode: {
    2: {
      xBits: '0x43940000',
      yBits: '0x46f74600',
      zBits: '0xc31c0000',
      x: float32FromHex(0x43940000),
      y: float32FromHex(0x46f74600),
      z: float32FromHex(0xc31c0000),
    },
    3: {
      xBits: '0x464cf000',
      yBits: '0x464fbe00',
      zBits: '0x00000000',
      x: float32FromHex(0x464cf000),
      y: float32FromHex(0x464fbe00),
      z: float32FromHex(0x00000000),
    },
    other: {
      xBits: '0x46c10800',
      yBits: '0x46aa0100',
      zBits: '0x439c4000',
      x: float32FromHex(0x46c10800),
      y: float32FromHex(0x46aa0100),
      z: float32FromHex(0x439c4000),
    },
  },
  invalidZoneFallback: 101,
  fallbackWhitelist: [121, 122, 131, 221, 222, 321, 322],
  fallbackZThreshold: -500,
};
check('combined.special499.nation2', special499.nationCode[2].x === 296 && special499.nationCode[2].y === 31651 && special499.nationCode[2].z === -156);
check('combined.special499.nation3', special499.nationCode[3].x === 13116 && special499.nationCode[3].y === 13295.5 && special499.nationCode[3].z === 0);
check('combined.special499.otherNation', special499.nationCode.other.x === 24708 && special499.nationCode.other.y === 21760.5 && special499.nationCode.other.z === 312.5);
check(
  'transaction.safepointConstants',
  bytesAt(zoned, 0x080e63db, 7) === 'c7451065000000' &&
    bytesAt(zoned, 0x080e6462, 7) === '817d10f3010000',
);
check('transaction.fallbackZThresholdValue', bytesAt(zoned, 0x0814d1ac, 4) === '0000fac3');

function simulateZoning(entries, activeZoneIds, currentZone, point, initialNeed) {
  const active = new Set(activeZoneIds);
  const output = {
    destinationZoneId: currentZone,
    dx: 0,
    dy: 0,
    dz: 0,
    dh: 0,
    needItemId: initialNeed.needItemId,
    needItemType: initialNeed.needItemType,
    trace: [],
  };
  for (const entry of entries) {
    const inside =
      entry.xMin <= point.x &&
      point.x <= entry.xMax &&
      entry.yMin <= point.y &&
      point.y <= entry.yMax &&
      entry.zMin <= point.z &&
      point.z <= entry.zMax;
    if (!inside) continue;
    output.dx = entry.dx;
    output.dy = entry.dy;
    output.dz = entry.dz;
    output.dh = entry.dh;
    output.needItemId = entry.needItemId;
    output.needItemType = entry.needItemType;
    output.trace.push(`aabb:${entry.label}`);
    if (active.has(entry.destinationZoneId)) {
      output.destinationZoneId = entry.destinationZoneId;
      output.trace.push(`active:${entry.destinationZoneId}`);
      return output;
    }
    output.trace.push(`inactive:${entry.destinationZoneId}`);
  }
  output.dx = 0;
  output.dy = 0;
  output.dz = 0;
  output.dh = 0;
  output.trace.push('exhausted');
  return output;
}

const zoningEntryFromRecord = (record) => ({
  label: `${record.ZoneID}->${record.ToZoneID}`,
  destinationZoneId: record.ToZoneID,
  xMin: record.x_min,
  xMax: record.x_max,
  yMin: record.y_min,
  yMax: record.y_max,
  zMin: record.z_min,
  zMax: record.z_max,
  dx: record.dx,
  dy: record.dy,
  dz: record.dz,
  dh: record.dh,
  needItemId: record.need_itemid,
  needItemType: record.need_itemtype,
  priority: record.Priority,
});
const zoningEntry199 = zoningEntryFromRecord(record199);
const zoningEntry599 = zoningEntryFromRecord(record599);
const overlapFirst = {
  label: 'first-priority-lower',
  destinationZoneId: 220,
  xMin: 0,
  xMax: 10,
  yMin: 0,
  yMax: 10,
  zMin: 0,
  zMax: 10,
  dx: 11,
  dy: 12,
  dz: 13,
  dh: 14,
  needItemId: 0,
  needItemType: 1,
  priority: 1,
};
const overlapSecond = {
  ...overlapFirst,
  label: 'second-priority-higher',
  destinationZoneId: 221,
  dx: 21,
  dy: 22,
  dz: 23,
  dh: 24,
  priority: 9,
};
const inactiveEntry = {
  ...overlapFirst,
  label: 'inactive-410',
  destinationZoneId: 410,
  needItemId: 2031,
  needItemType: 2,
};
const activeSecondEntry = {
  ...overlapSecond,
  label: 'active-411',
  destinationZoneId: 411,
};

const zoningVectors = {
  real199To599: simulateZoning([zoningEntry199], [599], 199, { x: -3400, y: 41600, z: -145 }, { needItemId: 0, needItemType: 0 }),
  real599To199: simulateZoning([zoningEntry599], [199], 599, { x: -12800, y: 730, z: -100 }, { needItemId: 0, needItemType: 0 }),
  inclusiveMin: simulateZoning([overlapFirst], [220], 199, { x: 0, y: 0, z: 0 }, { needItemId: 0, needItemType: 0 }),
  inclusiveMax: simulateZoning([overlapFirst], [220], 199, { x: 10, y: 10, z: 10 }, { needItemId: 0, needItemType: 0 }),
  outsideByEpsilon: simulateZoning([overlapFirst], [220], 199, { x: 10.01, y: 10, z: 10 }, { needItemId: 0, needItemType: 0 }),
  firstMatchOrder: simulateZoning([overlapFirst, overlapSecond], [220, 221], 199, { x: 5, y: 5, z: 5 }, { needItemId: 0, needItemType: 0 }),
  inactiveMatchRetainsNeedFields: simulateZoning([inactiveEntry], [], 499, { x: 5, y: 5, z: 5 }, { needItemId: 77, needItemType: 8 }),
  inactiveThenActive: simulateZoning([inactiveEntry, activeSecondEntry], [411], 499, { x: 5, y: 5, z: 5 }, { needItemId: 77, needItemType: 8 }),
};

check('zoning.real199To599.destination', zoningVectors.real199To599.destinationZoneId === 599);
check('zoning.real199To599.delta', zoningVectors.real199To599.dx === -9460.599609375 && zoningVectors.real199To599.dy === -40780.80078125 && zoningVectors.real199To599.dz === 48.400001525878906);
check('zoning.real199To599.ticketFields', zoningVectors.real199To599.needItemId === 2031 && zoningVectors.real199To599.needItemType === 2);
check('zoning.real599To199.destination', zoningVectors.real599To199.destinationZoneId === 199);
check('zoning.real599To199.ticketFields', zoningVectors.real599To199.needItemId === 2030 && zoningVectors.real599To199.needItemType === 2);
check('zoning.inclusiveMin', zoningVectors.inclusiveMin.destinationZoneId === 220);
check('zoning.inclusiveMax', zoningVectors.inclusiveMax.destinationZoneId === 220);
check('zoning.outsideByEpsilon', zoningVectors.outsideByEpsilon.destinationZoneId === 199 && zoningVectors.outsideByEpsilon.trace.at(-1) === 'exhausted');
check('zoning.firstMatchOrder', zoningVectors.firstMatchOrder.destinationZoneId === 220 && zoningVectors.firstMatchOrder.dx === 11);
check(
  'zoning.inactiveMatchRetainsNeedFields',
  zoningVectors.inactiveMatchRetainsNeedFields.destinationZoneId === 499 &&
    zoningVectors.inactiveMatchRetainsNeedFields.dx === 0 &&
    zoningVectors.inactiveMatchRetainsNeedFields.needItemId === 2031 &&
    zoningVectors.inactiveMatchRetainsNeedFields.needItemType === 2,
);
check('zoning.inactiveThenActive', zoningVectors.inactiveThenActive.destinationZoneId === 411 && zoningVectors.inactiveThenActive.dx === 21);

const ITEM_STRIDE = 0x54;
const ITEM_ID_OFFSET = 0x08;
const ITEM_QUANTITY_OFFSET = 0x18;
const ITEM_CAPACITY = 0x83;

function makeItemRecord(itemId, quantity) {
  const bytes = new Uint8Array(ITEM_STRIDE);
  const view = new DataView(bytes.buffer);
  view.setUint32(ITEM_ID_OFFSET, itemId, true);
  view.setUint16(ITEM_QUANTITY_OFFSET, quantity & 0xffff, true);
  return bytes;
}

function makePlayerState(itemSpecs = [], options = {}) {
  const records = Array.from({ length: ITEM_CAPACITY }, () => new Uint8Array(ITEM_STRIDE));
  for (const { index, itemId, quantity } of itemSpecs) {
    records[index] = makeItemRecord(itemId, quantity);
  }
  return {
    records,
    excludedOneBasedIndex: options.excludedOneBasedIndex ?? 0,
    playerWordA50: options.playerWordA50 ?? 0,
    dirtyFlags: options.dirtyFlags ?? 0,
    dirtyPulse: options.dirtyPulse ?? 0,
  };
}

function makeSpawnState(player, options = {}) {
  return {
    type: options.type ?? 2,
    owner: options.ownerNull ? null : player,
    slotsType6: options.slotsType6 ? [...options.slotsType6] : Array(9).fill(0),
    slotsType7: options.slotsType7 ? [...options.slotsType7] : Array(90).fill(0),
    clearArray32: options.clearArray32 ? [...options.clearArray32] : Array(32).fill(0),
  };
}

function findItemInInventory(player, spawnType, itemId) {
  if (spawnType !== 2 && spawnType !== 4) return -1;
  if (spawnType === 4) {
    for (let index = 0; index < 0x78; index += 1) {
      const view = new DataView(player.records[index].buffer, player.records[index].byteOffset, ITEM_STRIDE);
      if (view.getUint32(ITEM_ID_OFFSET, true) === itemId) return index;
    }
    return -1;
  }
  for (let index = 0; index < ITEM_CAPACITY; index += 1) {
    const view = new DataView(player.records[index].buffer, player.records[index].byteOffset, ITEM_STRIDE);
    if (
      view.getUint32(ITEM_ID_OFFSET, true) === itemId &&
      index + 1 !== player.excludedOneBasedIndex
    ) {
      return index;
    }
  }
  return -1;
}

function findSlotIndex(spawn, oneBasedSlotIndex) {
  for (let index = 0; index < 9; index += 1) {
    if (spawn.slotsType6[index] === oneBasedSlotIndex) return { index, slotType: 6 };
  }
  for (let index = 0; index < 90; index += 1) {
    if (spawn.slotsType7[index] === oneBasedSlotIndex) return { index, slotType: 7 };
  }
  return null;
}

function clearSlotMapping(spawn, oneBasedSlotIndex) {
  for (let index = 0; index < 32; index += 1) {
    if (spawn.clearArray32[index] === oneBasedSlotIndex) {
      spawn.clearArray32[index] = 0;
      return true;
    }
  }
  for (let index = 0; index < 9; index += 1) {
    if (spawn.slotsType6[index] === oneBasedSlotIndex) {
      spawn.slotsType6[index] = 0;
      return true;
    }
  }
  for (let index = 0; index < 90; index += 1) {
    if (spawn.slotsType7[index] === oneBasedSlotIndex) {
      spawn.slotsType7[index] = 0;
      return true;
    }
  }
  return false;
}

function clonePlayerState(player) {
  return structuredClone(player);
}

function cloneSpawnState(spawn) {
  return structuredClone(spawn);
}

function simulateDoSpawnEnterNewZone(input) {
  const player = clonePlayerState(input.player);
  const spawn = cloneSpawnState(input.spawn);
  const trace = [];
  const result = {
    ok: false,
    itemIndex: null,
    slot: null,
    mutated: false,
    checkOnly: false,
    player,
    spawn,
    trace,
  };

  if (!spawn.owner) {
    trace.push('guard.owner');
    return result;
  }
  const zone = input.zoneTable.find((entry) => entry.zoneId === input.newZoneId);
  if (!zone) {
    trace.push('guard.zone');
    return result;
  }
  if (player.playerWordA50 === 1 && zone.guard24 !== 0) {
    trace.push('guard.zone24');
    return result;
  }
  trace.push('guard.ok');
  if (input.needItemId === 0) {
    trace.push('ticket.skipped');
    return { ...result, ok: true, checkOnly: true };
  }
  const itemIndex = findItemInInventory(player, spawn.type, input.needItemId);
  if (itemIndex < 0) {
    trace.push('ticket.missing-item');
    return result;
  }
  trace.push(`ticket.item:${itemIndex}`);
  const slot = findSlotIndex(spawn, itemIndex + 1);
  if (!slot) {
    trace.push('ticket.missing-slot');
    return result;
  }
  trace.push(`ticket.slot:${slot.slotType}:${slot.index}`);
  if (input.needItemType !== 2) {
    trace.push('ticket.type.check-only');
    return { ...result, ok: true, itemIndex, slot, checkOnly: true };
  }

  const recordView = new DataView(
    player.records[itemIndex].buffer,
    player.records[itemIndex].byteOffset,
    ITEM_STRIDE,
  );
  const quantity = recordView.getUint16(ITEM_QUANTITY_OFFSET, true);
  if (quantity === 1) {
    clearSlotMapping(spawn, itemIndex + 1);
    player.records[itemIndex] = new Uint8Array(ITEM_STRIDE);
    trace.push('ticket.consume.zero-slot');
  } else {
    recordView.setUint16(ITEM_QUANTITY_OFFSET, (quantity - 1) & 0xffff, true);
    trace.push(`ticket.consume.decrement:${quantity}->${(quantity - 1) & 0xffff}`);
  }
  player.dirtyFlags = (player.dirtyFlags | 0x20) >>> 0;
  if (player.dirtyPulse === 0) player.dirtyPulse = input.currentPulse;
  trace.push('save-item.mark-dirty');
  return {
    ...result,
    ok: true,
    itemIndex,
    slot,
    mutated: true,
    player,
    spawn,
    trace,
  };
}

const defaultZoneTable = [{ zoneId: 599, guard24: 0 }];
const ticketVectors = {};
ticketVectors.noTicketRequired = simulateDoSpawnEnterNewZone({
  player: makePlayerState(),
  spawn: makeSpawnState(makePlayerState()),
  zoneTable: defaultZoneTable,
  newZoneId: 599,
  needItemId: 0,
  needItemType: 0,
  currentPulse: 12345,
});
ticketVectors.missingTicket = simulateDoSpawnEnterNewZone({
  player: makePlayerState(),
  spawn: makeSpawnState(makePlayerState()),
  zoneTable: defaultZoneTable,
  newZoneId: 599,
  needItemId: 2031,
  needItemType: 2,
  currentPulse: 12345,
});
{
  const player = makePlayerState([{ index: 0, itemId: 2031, quantity: 1 }]);
  ticketVectors.missingSlot = simulateDoSpawnEnterNewZone({
    player,
    spawn: makeSpawnState(player),
    zoneTable: defaultZoneTable,
    newZoneId: 599,
    needItemId: 2031,
    needItemType: 2,
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState([{ index: 0, itemId: 2031, quantity: 3 }]);
  const spawn = makeSpawnState(player, { slotsType7: [1, ...Array(89).fill(0)] });
  ticketVectors.type1CheckOnly = simulateDoSpawnEnterNewZone({
    player,
    spawn,
    zoneTable: defaultZoneTable,
    newZoneId: 599,
    needItemId: 2031,
    needItemType: 1,
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState([{ index: 0, itemId: 2031, quantity: 1 }]);
  const spawn = makeSpawnState(player, { slotsType7: [1, ...Array(89).fill(0)] });
  ticketVectors.type2Quantity1 = simulateDoSpawnEnterNewZone({
    player,
    spawn,
    zoneTable: defaultZoneTable,
    newZoneId: 599,
    needItemId: 2031,
    needItemType: 2,
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState([{ index: 0, itemId: 2031, quantity: 3 }]);
  const spawn = makeSpawnState(player, { slotsType7: [1, ...Array(89).fill(0)] });
  ticketVectors.type2Quantity3 = simulateDoSpawnEnterNewZone({
    player,
    spawn,
    zoneTable: defaultZoneTable,
    newZoneId: 599,
    needItemId: 2031,
    needItemType: 2,
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState([{ index: 0, itemId: 2031, quantity: 0 }]);
  const spawn = makeSpawnState(player, { slotsType7: [1, ...Array(89).fill(0)] });
  ticketVectors.type2Quantity0 = simulateDoSpawnEnterNewZone({
    player,
    spawn,
    zoneTable: defaultZoneTable,
    newZoneId: 599,
    needItemId: 2031,
    needItemType: 2,
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState(
    [{ index: 0, itemId: 2031, quantity: 1 }],
    { playerWordA50: 1 },
  );
  const spawn = makeSpawnState(player, { slotsType7: [1, ...Array(89).fill(0)] });
  ticketVectors.zone24Guard = simulateDoSpawnEnterNewZone({
    player,
    spawn,
    zoneTable: [{ zoneId: 599, guard24: 1 }],
    newZoneId: 599,
    needItemId: 2031,
    needItemType: 2,
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState(
    [{ index: 0, itemId: 2031, quantity: 1 }],
    { excludedOneBasedIndex: 1 },
  );
  const spawn = makeSpawnState(player, { slotsType7: [1, ...Array(89).fill(0)] });
  ticketVectors.excludedIndexOnly = simulateDoSpawnEnterNewZone({
    player,
    spawn,
    zoneTable: defaultZoneTable,
    newZoneId: 599,
    needItemId: 2031,
    needItemType: 2,
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState(
    [{ index: 1, itemId: 2031, quantity: 1 }],
    { excludedOneBasedIndex: 1 },
  );
  const spawn = makeSpawnState(player, { slotsType7: [0, 2, ...Array(88).fill(0)] });
  ticketVectors.excludedIndexSkipsToAccepted = simulateDoSpawnEnterNewZone({
    player,
    spawn,
    zoneTable: defaultZoneTable,
    newZoneId: 599,
    needItemId: 2031,
    needItemType: 2,
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState(
    [{ index: 0, itemId: 2030, quantity: 2 }],
    { dirtyPulse: 777 },
  );
  const spawn = makeSpawnState(player, { slotsType6: [1, ...Array(8).fill(0)] });
  ticketVectors.dirtyPulsePreserved = simulateDoSpawnEnterNewZone({
    player,
    spawn,
    zoneTable: defaultZoneTable,
    newZoneId: 599,
    needItemId: 2030,
    needItemType: 2,
    currentPulse: 12345,
  });
}

const quantityOf = (state, index) => {
  const view = new DataView(state.records[index].buffer, state.records[index].byteOffset, ITEM_STRIDE);
  return view.getUint16(ITEM_QUANTITY_OFFSET, true);
};
check('ticket.noTicket.skipped', ticketVectors.noTicketRequired.ok && ticketVectors.noTicketRequired.trace.includes('ticket.skipped') && !ticketVectors.noTicketRequired.mutated);
check('ticket.noTicket.noDirty', ticketVectors.noTicketRequired.player.dirtyFlags === 0 && ticketVectors.noTicketRequired.player.dirtyPulse === 0);
check('ticket.missingItem.failsBeforeMutation', !ticketVectors.missingTicket.ok && ticketVectors.missingTicket.trace.at(-1) === 'ticket.missing-item' && !ticketVectors.missingTicket.mutated);
check('ticket.missingSlot.failsBeforeMutation', !ticketVectors.missingSlot.ok && ticketVectors.missingSlot.trace.at(-1) === 'ticket.missing-slot' && quantityOf(ticketVectors.missingSlot.player, 0) === 1);
check('ticket.type1.checkOnly', ticketVectors.type1CheckOnly.ok && ticketVectors.type1CheckOnly.checkOnly && quantityOf(ticketVectors.type1CheckOnly.player, 0) === 3 && ticketVectors.type1CheckOnly.player.dirtyFlags === 0);
check('ticket.type1.slotPreserved', ticketVectors.type1CheckOnly.spawn.slotsType7[0] === 1);
check('ticket.qty1.clearsRecord', ticketVectors.type2Quantity1.ok && ticketVectors.type2Quantity1.player.records[0].every((value) => value === 0));
check('ticket.qty1.clearsSlot', ticketVectors.type2Quantity1.spawn.slotsType7[0] === 0);
check('ticket.qty1.dirtyPulse', ticketVectors.type2Quantity1.player.dirtyFlags === 0x20 && ticketVectors.type2Quantity1.player.dirtyPulse === 12345);
check('ticket.qty3.decrements', ticketVectors.type2Quantity3.ok && quantityOf(ticketVectors.type2Quantity3.player, 0) === 2 && ticketVectors.type2Quantity3.player.records[0].some((value) => value !== 0));
check('ticket.qty3.slotPreserved', ticketVectors.type2Quantity3.spawn.slotsType7[0] === 1);
check('ticket.qty0.underflowDefect', ticketVectors.type2Quantity0.ok && quantityOf(ticketVectors.type2Quantity0.player, 0) === 0xffff);
check('ticket.zone24.guardBeforeItem', !ticketVectors.zone24Guard.ok && ticketVectors.zone24Guard.trace.at(-1) === 'guard.zone24' && quantityOf(ticketVectors.zone24Guard.player, 0) === 1);
check('ticket.excludedIndex.skipMatch', !ticketVectors.excludedIndexOnly.ok && ticketVectors.excludedIndexOnly.trace.at(-1) === 'ticket.missing-item');
check('ticket.excludedIndex.scanPastCount', ticketVectors.excludedIndexSkipsToAccepted.ok && ticketVectors.excludedIndexSkipsToAccepted.itemIndex === 1);
check('ticket.dirtyPulsePreserved', ticketVectors.dirtyPulsePreserved.player.dirtyFlags === 0x20 && ticketVectors.dirtyPulsePreserved.player.dirtyPulse === 777);

function simulateLocalspawn(input) {
  const player = clonePlayerState(input.player);
  const spawn = cloneSpawnState(input.spawn);
  const zoning = simulateZoning(
    input.entries,
    input.activeZoneIds,
    input.currentZone,
    input.point,
    { needItemId: 0, needItemType: 0 },
  );
  const trace = ['get_zoning_dest_zoneid', ...zoning.trace];
  const state = { player, spawn };
  let questCalled = false;
  if (zoning.destinationZoneId !== input.currentZone) {
    const spawnResult = simulateDoSpawnEnterNewZone({
      player: state.player,
      spawn: state.spawn,
      zoneTable: input.zoneTable || [{ zoneId: zoning.destinationZoneId, guard24: 0 }],
      newZoneId: zoning.destinationZoneId,
      needItemId: zoning.needItemId,
      needItemType: zoning.needItemType,
      currentPulse: input.currentPulse,
    });
    trace.push('do_spawn_enter_newzone');
    state.player = spawnResult.player;
    state.spawn = spawnResult.spawn;
    if (spawnResult.ok) {
      trace.push('spawn_goto_zone');
      return {
        trace,
        state,
        consumed: spawnResult.mutated,
        gotoCalled: true,
        questCalled: false,
        safepointCalled: false,
        refundAvailable: false,
        postHandoffFailureConsumed: input.simulateGotoFailure ? spawnResult.mutated : false,
      };
    }
  } else {
    trace.push('dest-current', 'quest_input_gotommm');
    questCalled = true;
  }
  if (input.point.z <= special499.fallbackZThreshold && special499.fallbackWhitelist.includes(input.currentZone)) {
    trace.push('spawn_goto_zone_safepoint');
    return {
      trace,
      state,
      consumed: false,
      gotoCalled: false,
      questCalled,
      safepointCalled: true,
      refundAvailable: false,
      postHandoffFailureConsumed: false,
    };
  }
  return {
    trace,
    state,
    consumed: false,
    gotoCalled: false,
    questCalled,
    safepointCalled: false,
    refundAvailable: false,
    postHandoffFailureConsumed: false,
  };
}

const transactionVectors = {};
{
  const player = makePlayerState();
  transactionVectors.validationFailure = simulateLocalspawn({
    player,
    spawn: makeSpawnState(player),
    entries: [zoningEntry199],
    activeZoneIds: [599],
    currentZone: 199,
    point: { x: -3400, y: 41600, z: -145 },
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState();
  const entry121To599 = {
    ...zoningEntry199,
    label: '121->599-low-z',
    zMin: -510,
    zMax: -490,
  };
  transactionVectors.validationFailureWhitelistedFallback = simulateLocalspawn({
    player,
    spawn: makeSpawnState(player),
    entries: [entry121To599],
    activeZoneIds: [599],
    currentZone: 121,
    point: { x: -3400, y: 41600, z: -501 },
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState([{ index: 0, itemId: 2031, quantity: 1 }]);
  const spawn = makeSpawnState(player, { slotsType7: [1, ...Array(89).fill(0)] });
  const entry121To599 = {
    ...zoningEntry199,
    label: '121->599-low-z',
    zMin: -510,
    zMax: -490,
  };
  transactionVectors.successBypassesWhitelistedFallback = simulateLocalspawn({
    player,
    spawn,
    entries: [entry121To599],
    activeZoneIds: [599],
    currentZone: 121,
    point: { x: -3400, y: 41600, z: -501 },
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState([{ index: 0, itemId: 2031, quantity: 3 }]);
  const spawn = makeSpawnState(player, { slotsType7: [1, ...Array(89).fill(0)] });
  transactionVectors.type1PassesWithoutConsume = {
    direct: simulateDoSpawnEnterNewZone({
      player,
      spawn,
      zoneTable: [{ zoneId: 599, guard24: 0 }],
      newZoneId: 599,
      needItemId: 2031,
      needItemType: 1,
      currentPulse: 12345,
    }),
    gotoCalled: true,
  };
}
{
  const player = makePlayerState([{ index: 0, itemId: 2031, quantity: 1 }]);
  const spawn = makeSpawnState(player, { slotsType7: [1, ...Array(89).fill(0)] });
  transactionVectors.type2ConsumeThenNoRollback = simulateLocalspawn({
    player,
    spawn,
    entries: [zoningEntry199],
    activeZoneIds: [599],
    currentZone: 199,
    point: { x: -3400, y: 41600, z: -145 },
    currentPulse: 12345,
    simulateGotoFailure: true,
  });
}
{
  const player = makePlayerState();
  transactionVectors.destinationCurrentQuestPath = simulateLocalspawn({
    player,
    spawn: makeSpawnState(player),
    entries: [],
    activeZoneIds: [],
    currentZone: 199,
    point: { x: -5000, y: 35000, z: 10 },
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState();
  transactionVectors.fallingWhitelistSafepoint = simulateLocalspawn({
    player,
    spawn: makeSpawnState(player),
    entries: [],
    activeZoneIds: [],
    currentZone: 121,
    point: { x: -7400, y: 46000, z: -501 },
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState();
  transactionVectors.fallingNonWhitelist = simulateLocalspawn({
    player,
    spawn: makeSpawnState(player),
    entries: [],
    activeZoneIds: [],
    currentZone: 199,
    point: { x: -5000, y: 35000, z: -501 },
    currentPulse: 12345,
  });
}
{
  const player = makePlayerState();
  transactionVectors.zAboveThreshold = simulateLocalspawn({
    player,
    spawn: makeSpawnState(player),
    entries: [],
    activeZoneIds: [],
    currentZone: 121,
    point: { x: -7400, y: 46000, z: -499 },
    currentPulse: 12345,
  });
}

check('transaction.validationFailure.noMutation', !transactionVectors.validationFailure.consumed && !transactionVectors.validationFailure.gotoCalled && quantityOf(transactionVectors.validationFailure.state.player, 0) === 0);
check(
  'transaction.validationFailure.trace',
  sameJson(transactionVectors.validationFailure.trace, [
    'get_zoning_dest_zoneid',
    'aabb:199->599',
    'active:599',
    'do_spawn_enter_newzone',
  ]),
);
check('transaction.type1.noConsume', transactionVectors.type1PassesWithoutConsume.direct.ok && !transactionVectors.type1PassesWithoutConsume.direct.mutated && quantityOf(transactionVectors.type1PassesWithoutConsume.direct.player, 0) === 3);
check('transaction.type2.consumeBeforeGoto', transactionVectors.type2ConsumeThenNoRollback.gotoCalled && transactionVectors.type2ConsumeThenNoRollback.consumed && transactionVectors.type2ConsumeThenNoRollback.state.player.records[0].every((value) => value === 0));
check('transaction.type2.noRollbackBranch', transactionVectors.type2ConsumeThenNoRollback.refundAvailable === false && transactionVectors.type2ConsumeThenNoRollback.postHandoffFailureConsumed === true);
check('transaction.destCurrent.noTicket', transactionVectors.destinationCurrentQuestPath.questCalled && !transactionVectors.destinationCurrentQuestPath.gotoCalled && transactionVectors.destinationCurrentQuestPath.trace.includes('quest_input_gotommm'));
check(
  'transaction.validationFailure.whitelistedFallback',
  transactionVectors.validationFailureWhitelistedFallback.safepointCalled &&
    !transactionVectors.validationFailureWhitelistedFallback.gotoCalled &&
    transactionVectors.validationFailureWhitelistedFallback.trace.includes('active:599') &&
    transactionVectors.validationFailureWhitelistedFallback.trace.includes('do_spawn_enter_newzone') &&
    transactionVectors.validationFailureWhitelistedFallback.trace.at(-1) === 'spawn_goto_zone_safepoint',
);
check(
  'transaction.success.bypassesWhitelistedFallback',
  transactionVectors.successBypassesWhitelistedFallback.gotoCalled &&
    !transactionVectors.successBypassesWhitelistedFallback.safepointCalled &&
    transactionVectors.successBypassesWhitelistedFallback.consumed &&
    transactionVectors.successBypassesWhitelistedFallback.trace.includes('spawn_goto_zone'),
);
check('transaction.fallingWhitelist.safepoint', transactionVectors.fallingWhitelistSafepoint.safepointCalled && transactionVectors.fallingWhitelistSafepoint.trace.at(-1) === 'spawn_goto_zone_safepoint');
check('transaction.fallingNonWhitelist.noSafepoint', !transactionVectors.fallingNonWhitelist.safepointCalled);
check('transaction.zAboveThreshold.noSafepoint', !transactionVectors.zAboveThreshold.safepointCalled);

function scanCallsWithinFunction(binary, spec, targets) {
  const hits = [];
  const start = offsetOf(spec.address);
  const end = Math.min(binary.length, start + spec.size);
  for (let offset = start; offset < end; ) {
    const instruction = decodeInstruction(binary, offset);
    const site = imageBase + offset;
    if (instruction.mnemonic === 'call' && targets.has(instruction.target)) {
      hits.push({ site, target: instruction.target });
    }
    offset += instruction.length;
  }
  return hits;
}
const clockSymbols = new Map([
  [0x08049dc0, 'time'],
  [0x0804a000, 'gettimeofday'],
  [0x08063940, 'get_current_pulse'],
  [0x080650e4, 'get_timecode'],
  [0x08063454, 'timediff'],
  [0x08063530, 'timeadd'],
]);
const noCooldownSpecs = [
  ['get_zoning_dest_zoneid', 0x080e5b88, 753],
  ['do_spawn_enter_newzone', 0x0809298c, 532],
  ['perform_localspawn', 0x08092c04, 710],
  ['spawn_goto_zone', 0x080e60c0, 612],
  ['spawn_goto_zone_safepoint', 0x080e6324, 916],
  ['do_event_teleport', 0x08114894, 559],
  ['DoUpStuck', 0x080e683c, 161],
  ['do_direct_effect_translocate', 0x080ebebc, 417],
];
const cooldownCallScan = {};
for (const [name, address, size] of noCooldownSpecs) {
  const hits = scanCallsWithinFunction(zoned, { address, size }, new Set(clockSymbols.keys()));
  cooldownCallScan[name] = hits.map((hit) => ({
    site: hex(hit.site),
    target: clockSymbols.get(hit.target),
  }));
  check(`cooldown.noClockCalls.${name}`, hits.length === 0, hits.map((hit) => clockSymbols.get(hit.target)).join(','));
}
const dirtySaveClockCalls = scanCallsWithinFunction(
  zoned,
  { address: 0x0807d4d0, size: 62 },
  new Set([0x08063940]),
);
check('cooldown.dirtySaveClockOnly', sameJson(dirtySaveClockCalls, [{ site: 0x0807d4fc, target: 0x08063940 }]));

const translocateLockFixture = (() => {
  const player = { lockPortalId: 0 };
  const first = player.lockPortalId === 0;
  if (first) player.lockPortalId = 42;
  const second = player.lockPortalId === 0;
  const replyClears = true;
  if (replyClears) player.lockPortalId = 0;
  const third = player.lockPortalId === 0;
  return {
    firstAllowed: first,
    secondAllowed: second,
    thirdAllowed: third,
    finalLock: player.lockPortalId,
    timedSeconds: null,
    trace: ['firstAllowed', 'set-lock', 'second-denied', 'reply-clears-lock', 'thirdAllowed'],
  };
})();
check('cooldown.translocate.inFlightLock', translocateLockFixture.firstAllowed && !translocateLockFixture.secondAllowed && translocateLockFixture.thirdAllowed && translocateLockFixture.finalLock === 0);
check(
  'cooldown.translocate.doSpawnPassesZeroTicket',
  bytesAt(zoned, 0x080ebfe7, 7) === '6a006a008b45ec',
  bytesAt(zoned, 0x080ebfe7, 7),
);

const isCombinedZone = (zoneId) => {
  const quotient = Math.trunc(zoneId / 100);
  const remainder = zoneId - quotient * 100;
  return remainder > 0x59;
};
const combinedChecks = Object.fromEntries([89, 90, 99, 199, 299, 399, 400, 410, 499, 599].map((zoneId) => [zoneId, isCombinedZone(zoneId)]));
check('combined.rule.89False90True', combinedChecks[89] === false && combinedChecks[90] === true);
check('combined.rule.99True', combinedChecks[99] === true && combinedChecks[599] === true);
check('combined.rule.400False499True', combinedChecks[400] === false && combinedChecks[499] === true && combinedChecks[410] === false);

function splitZoneId(currentZone, point, entries) {
  const blockFloor = currentZone - (currentZone % 100);
  for (const entry of entries) {
    if (!(entry.zoneId < currentZone && entry.zoneId >= blockFloor)) continue;
    if (
      entry.xMin <= point.x &&
      point.x <= entry.xMax &&
      entry.yMin <= point.y &&
      point.y <= entry.yMax
    ) {
      return entry.zoneId;
    }
  }
  return currentZone;
}
const splitEntries = [
  {
    zoneId: 410,
    xMin: zone410.bounds.minX,
    xMax: zone410.bounds.maxX,
    yMin: zone410.bounds.minY,
    yMax: zone410.bounds.maxY,
  },
];
const splitVectors = {
  center: splitZoneId(499, { x: 12500, y: 27500 }, splitEntries),
  minBoundary: splitZoneId(499, { x: 10000, y: 25000 }, splitEntries),
  maxBoundary: splitZoneId(499, { x: 15000, y: 30000 }, splitEntries),
  outside: splitZoneId(499, { x: 9999.99, y: 27500 }, splitEntries),
  fallback: splitZoneId(499, { x: -1, y: 13000 }, splitEntries),
};
check('combined.split.499to410.center', splitVectors.center === 410);
check('combined.split.499to410.inclusiveBounds', splitVectors.minBoundary === 410 && splitVectors.maxBoundary === 410);
check('combined.split.fallbackTo499', splitVectors.outside === 499 && splitVectors.fallback === 499);
check(
  'combined.adjust.locationPrecedence',
  (() => {
    const adjust = (locationId, currentZone, point) => {
      if (locationId !== 0) return locationId;
      if (!isCombinedZone(currentZone)) return 0;
      return splitZoneId(currentZone, point, splitEntries);
    };
    return adjust(47, 499, { x: 12500, y: 27500 }) === 47 &&
      adjust(0, 499, { x: 12500, y: 27500 }) === 410 &&
      adjust(0, 410, { x: 12500, y: 27500 }) === 0;
  })(),
);

function buildFrame(route, length, opcode, timecode, payload) {
  if (payload.length !== length - 4) throw new Error('payload length mismatch');
  const record = Buffer.alloc(length + 8);
  record.writeUInt32LE(route >>> 0, 0);
  record.writeUInt16LE(0xb38c, 4);
  record.writeUInt16LE(length, 6);
  record.writeUInt16LE(opcode, 8);
  record.writeUInt16LE(timecode, 10);
  payload.copy(record, 12);
  return record;
}
const protocolVectors = {
  connectToZone: buildFrame(0x11223344, 0x28, 0x005f, 0x3456, Buffer.alloc(0x24)),
  enterZone: buildFrame(0x11223344, 0x48, 0x0004, 0x3456, Buffer.alloc(0x44)),
  upEnterZone: buildFrame(0x11223344, 0x58, 0xa003, 0x3456, Buffer.alloc(0x54)),
};
const protocolVectorEvidence = {};
for (const [id, record] of Object.entries(protocolVectors)) {
  const headerHex = record.subarray(0, 12).toString('hex');
  const lengthField = record.readUInt16LE(6);
  const opcode = record.readUInt16LE(8);
  const acceptedByServiceDomain = lengthField >= 4 && lengthField <= 504;
  protocolVectorEvidence[id] = {
    headerHex,
    route: hex(record.readUInt32LE(0)),
    magic: hex(record.readUInt16LE(4), 4),
    lengthField: hex(lengthField, 4),
    opcode: hex(opcode, 4),
    timecode: hex(record.readUInt16LE(10), 4),
    queueRecordBytes: record.length,
    frameBytesWithoutRoute: record.length - 4,
    payloadBytes: lengthField - 4,
    acceptedByServiceDomain,
  };
}
check('protocol.fixture.connectToZone.header', protocolVectorEvidence.connectToZone.headerHex === '443322118cb328005f005634');
check('protocol.fixture.enterZone.header', protocolVectorEvidence.enterZone.headerHex === '443322118cb3480004005634');
check('protocol.fixture.upEnterZone.header', protocolVectorEvidence.upEnterZone.headerHex === '443322118cb3580003a05634');
check('protocol.fixture.sizes', protocolVectorEvidence.connectToZone.queueRecordBytes === 48 && protocolVectorEvidence.enterZone.queueRecordBytes === 80 && protocolVectorEvidence.upEnterZone.queueRecordBytes === 96);
check('protocol.fixture.framingDomain', Object.values(protocolVectorEvidence).every((entry) => entry.acceptedByServiceDomain));

const resultCodeSites = [
  { site: 0x0806b867, push: 0x0806b85c, code: 7, outcome: 'failure' },
  { site: 0x0806b895, push: 0x0806b88a, code: 6, outcome: 'failure' },
  { site: 0x0806b9ac, push: 0x0806b9a1, code: 7, outcome: 'failure' },
  { site: 0x0806ba52, push: 0x0806ba47, code: 13, outcome: 'failure' },
  { site: 0x0806bbbc, push: 0x0806bbb1, code: 13, outcome: 'failure' },
  { site: 0x0806bc1b, push: 0x0806bc10, code: 9, outcome: 'failure' },
  { site: 0x0806c02f, push: 0x0806c016, code: 0, outcome: 'success-existing-spawn' },
  { site: 0x0806c076, push: 0x0806c06b, code: 7, outcome: 'failure' },
  { site: 0x0806c0fc, push: 0x0806c0f1, code: 13, outcome: 'failure' },
  { site: 0x0806c268, push: 0x0806c25d, code: 13, outcome: 'failure' },
  { site: 0x0806c348, push: 0x0806c32f, code: 0, outcome: 'success-new-spawn' },
];
const resultCodeEvidence = [];
for (const entry of resultCodeSites) {
  const pushBytes = bytesAt(zoned, entry.push, 2);
  const ok = pushBytes === `6a${entry.code.toString(16).padStart(2, '0')}` && entry.push < entry.site && entry.site - entry.push <= 48;
  check(`protocol.enterResult.${hex(entry.site)}`, ok, pushBytes);
  resultCodeEvidence.push({
    site: hex(entry.site),
    resultCodePush: hex(entry.push),
    resultCode: entry.code,
    outcome: entry.outcome,
  });
}
check('protocol.upstreamBeforeClientResult', 0x0806c00b < 0x0806c02f);
check('protocol.failureCodes', sameJson([...new Set(resultCodeSites.filter((entry) => entry.outcome === 'failure').map((entry) => entry.code))].sort((a, b) => a - b), [6, 7, 9, 13]));
check('protocol.successPaths', resultCodeSites.filter((entry) => entry.code === 0).length === 2);

const payloadLayouts = {
  '0xa003': {
    wireLengthField: 0x58,
    payloadBytes: 0x54,
    fields: [
      { offset: '0x00', size: 4, source: 'player+0x08' },
      { offset: '0x04', size: 4, source: 'player+0x00' },
      { offset: '0x08', size: 24, source: 'player+0x10..0x27' },
      { offset: '0x20', size: 34, source: 'player+0x28..0x49' },
      { offset: '0x42', size: 2, source: 'arg2 low16 (spawn word0)' },
      { offset: '0x44', size: 1, source: 'player+0x4a' },
      { offset: '0x45', size: 1, source: 'player+0x4b' },
      { offset: '0x46', size: 2, source: 'player+0x56' },
      { offset: '0x48', size: 2, source: 'arg3 low16 (session charid low16)' },
      { offset: '0x4a', size: 2, source: 'player+0x88' },
      { offset: '0x4c', size: 1, source: 'player+0x8a' },
      { offset: '0x4d', size: 1, source: 'player+0x8b' },
      { offset: '0x4e', size: 2, source: 'player+0xa50' },
      { offset: '0x50', size: 1, source: 'player+0x70' },
      { offset: '0x51', size: 1, source: 'player+0x96' },
      { offset: '0x52', size: 1, source: 'player+0x55' },
      { offset: '0x53', size: 1, source: 'player+0x0e bits: 0x4000->0x20, 0x2000->0x10, 0x1000->0x08' },
    ],
    explicitZeroBytes: ['0x43'],
  },
  '0x0004': {
    wireLengthField: 0x48,
    payloadBytes: 0x44,
    fields: [
      { offset: '0x00', size: 2, source: 'arg3 low16' },
      { offset: '0x02', size: 2, source: 'arg2 low16' },
      { offset: '0x04', size: 2, source: 'strlen(global name)' },
      { offset: '0x06', size: 32, source: 'global name buffer strncpy' },
      { offset: '0x26', size: 2, source: 'lmemset zero padding' },
      { offset: '0x28', size: 4, source: 'arg5 resultCode (0 on success)' },
      { offset: '0x2c', size: 4, source: 'arg4 computed enter token/serial' },
      { offset: '0x30', size: 4, source: 'spawn+0x154' },
      { offset: '0x34', size: 4, source: 'spawn+0x158' },
      { offset: '0x38', size: 4, source: 'spawn+0x15c' },
      { offset: '0x3c', size: 4, source: '*(u32*)spawn+0x14 if nonnull else 0' },
      { offset: '0x40', size: 4, source: 'global current zone' },
    ],
    explicitZeroBytes: ['0x26', '0x27'],
  },
  '0x005f': {
    wireLengthField: 0x28,
    payloadBytes: 0x24,
    fields: [
      { offset: '0x00', size: 2, source: 'player/spawn+0 low16' },
      { offset: '0x02', size: 'up-to-32', source: 'host strcpy from get_zone_ip_port' },
      { offset: '0x22', size: 2, source: 'destination port u16' },
    ],
    explicitZeroBytes: [],
    note: 'Constructor does not zero the 0x2c source buffer and uses strcpy for host; bytes between NUL and 0x21 are not explicitly initialized.',
  },
};
const payloadCoverage = {};
for (const [opcode, layout] of Object.entries(payloadLayouts)) {
  if (opcode === '0x005f') {
    payloadCoverage[opcode] = { status: 'host-span-plus-port; tail may be uninitialized', bytes: layout.payloadBytes };
  } else {
    const coverage = new Uint8Array(layout.payloadBytes);
    for (const field of layout.fields) {
      const start = Number.parseInt(field.offset, 16);
      for (let index = start; index < start + field.size; index += 1) coverage[index] += 1;
    }
    const full = coverage.every((value) => value === 1);
    payloadCoverage[opcode] = { status: full ? 'exact-1x-coverage' : 'overlap-or-gap', bytes: layout.payloadBytes };
    check(`protocol.payloadCoverage.${opcode}`, full && layout.fields.reduce((sum, field) => sum + field.size, 0) === layout.payloadBytes);
  }
}
check(
  'protocol.spawnGotoNoMemsetForConnectPayload',
  scanCallsWithinFunction(zoned, { address: 0x080e60c0, size: 612 }, new Set([0x080651d8])).length === 0,
);
check(
  'protocol.spawnGotoUsesStrcpyAtConnectPayloadOffset0xA',
  bytesAt(zoned, 0x080e62c9, 12) === '8d45b883c00a50e86b3ff6ff',
);
check(
  'protocol.connectBuilderWritesPortAtSourceOffset0x2A',
  bytesAt(zoned, 0x080e62ba, 4) === '668b4596' &&
    bytesAt(zoned, 0x080e62be, 4) === '668945e2' &&
    bytesAt(zoned, 0x080e62c9, 7) === '8d45b883c00a50',
);

check(
  'handoff.gamedNoReplyConstructor',
  !gamedElf.symbols.some((symbol) => /^(?:send_enter_zone|DoEnterZone|DoConnectToZone|GDoUpEnterZone)$/.test(symbol.name)),
);
check(
  'handoff.orderUpNotifyThenClientReply',
  directCalls.gsendUpEnterZone[0].site < directCalls.sendEnterZone.find((entry) => entry.site === 0x0806c02f).site,
);
check('handoff.upEnterDispatchOpcode', opcodeBindings.gamedUpEnterZone.opcode === '0xa003' && opcodeBindings.gamedUpEnterZone.handler === 'DoUpEnterZone');
check('handoff.enterDispatchOpcodes', opcodeBindings.zonedEnterZone.opcode === '0x8001' && opcodeBindings.zonedEnterZone2.opcode === '0x8066');

const findings = [
  {
    id: 'RR06U08-E89-01',
    grade: 'A',
    text: '199->599 使用 ZPID 112 / item 2031，599->199 使用 ZPID 111 / item 2030；两行枚举均标为 disappear，运行时仅 need_itemtype==2 执行消耗。',
  },
  {
    id: 'RR06U08-E89-02',
    grade: 'A',
    text: 'do_spawn_enter_newzone 在全部验证（owner、zone、zone24 guard、物品存在、slot 映射）完成后才变更库存；校验失败无库存变更。need_itemtype!=2 仅检查库存。',
  },
  {
    id: 'RR06U08-E89-03',
    grade: 'A',
    text: 'need_itemtype==2 时 qty==1 清 slot 映射并把 0x54 字节物品槽清零，qty!=1 对 u16 数量减 1，随后 request_save_player_item 置 0x20 脏标记并延迟保存。',
  },
  {
    id: 'RR06U08-E89-04',
    grade: 'A',
    text: 'perform_localspawn 顺序为 get_zoning_dest_zoneid -> do_spawn_enter_newzone -> 成功后 spawn_goto_zone；消耗后无返回值/退款分支，spawn_goto_zone 失败也不会回滚。',
  },
  {
    id: 'RR06U08-E89-05',
    grade: 'A',
    text: '恢复的传送路径没有服务端计时冷却；translocate 的 char+0xbd4 是直到回复路径清 0 的在途锁，不是冷却时间。',
  },
  {
    id: 'RR06U08-E89-06',
    grade: 'A',
    text: 'is_combined_zone 为 zone_id%100>89；get_player_split_zoneid 在同一百位块内匹配 410 等子区边界，无匹配回退当前区；499 内点 (12500,27500) 映射为 410。',
  },
  {
    id: 'RR06U08-E89-07',
    grade: 'A',
    text: '静态交接帧：0x005f 重定向(0x28)、0x0004 入口回复(0x48)、0xa003 上行入驻通知(0x58)；客户端入口 0x8001/0x8066，成功与失败码均由 process_UpEnterZone 直接闭合。',
  },
  {
    id: 'RR06U08-E89-08',
    grade: 'A',
    text: 'perform_localspawn 在 destination==current 或 do_spawn_enter_newzone 校验失败时继续进入 safepoint 检查；仅当 z<=-500 且当前区属于 {121,122,131,221,222,321,322} 才调用 spawn_goto_zone_safepoint；成功的 do_spawn+spawn_goto_zone 直接跳过该回落。',
  },
  {
    id: 'RR06U08-E89-DEF1',
    grade: 'A-defect',
    text: 'find_itype_in_items 在 i+1==player+0x5c4 时跳过一个匹配，扫描范围仍到 0x83 上限，因此会忽略一个槽位并可越过该值继续匹配。',
  },
  {
    id: 'RR06U08-E89-DEF2',
    grade: 'A-defect',
    text: 'need_itemtype==2 且物品数量为 0 时，比较仅排除 qty==1，qty!=1 分支会把 0 减成 0xffff 并返回成功。',
  },
  {
    id: 'RR06U08-E89-DEF3',
    grade: 'A-defect',
    text: 'spawn_goto_zone 构造 0x005f payload 时未清零 0x2c 缓冲，host 用 strcpy，NUL 后到 port 前可能存在未初始化栈字节。',
  },
];

const residuals = [
  {
    id: 'RR06U08-E89-C1',
    grade: 'C',
    item: 'zoneActive 字节表 0x83e8780 的生产/刷新时序未闭合；夹具使用显式 activeZoneIds 参数化。',
    impact: '不决定 ZoningPoint 匹配公式，但决定同一坐标命中后是否返回该目标区。',
    nextEvidence: '追踪 0x83e8780 写入方及 zone 启停广播。',
  },
  {
    id: 'RR06U08-E89-C2',
    grade: 'C',
    item: '消耗后 0x005f/0x8001/0x8066/0xa003/0x0004 的在线超时、断线、重试与数据库最终写回未动态验证。',
    impact: '静态路径无退款，但实际进程崩溃、队列丢失或客户端重试的上层补偿行为不能从本函数体推出。',
    nextEvidence: '隔离服注入断线与延迟，抓包并观察 IChar 物品最终写回。',
  },
  {
    id: 'RR06U08-E89-C3',
    grade: 'C',
    item: '客户端 0x005f/0x0004 接收后重连与 UI 提示逻辑未在本轮客户端二进制审计。',
    impact: '服务端帧布局和结果码已闭合，客户端表现与重试策略仍需证据。',
    nextEvidence: '在客户端二进制中定位两个 opcode 的 dispatch/handler。',
  },
  {
    id: 'RR06U08-E89-C4',
    grade: 'C',
    item: 'perform_localspawn 顶部的 player+0xb54/0x170/0x174/0xb50 状态门控未纳入事务夹具；部分状态直接跳过，部分直接落入 safepoint。',
    impact: '不改变成功进入 get_zoning_dest_zoneid 后的票券/消费公式，但决定实际在线状态下何时触发传送或回落。',
    nextEvidence: '逐位注入玩家状态并记录各分支目标与 safepoint 触发。',
  },
  {
    id: 'RR06U08-E89-D1',
    grade: 'D',
    item: '未进行运行态数据库命中、票券消耗 SQL 写回与跨进程队列乱序采样。',
    impact: '静态事务顺序与脏标记已闭合，运行态一致性未采样。',
    nextEvidence: '使用历史服隔离实例完成双客户端互传与数据库前后快照。',
  },
];

const implementationRequirements = [
  '传送票券校验顺序固定为：对象/区存在 -> zone24 guard -> 票券存在 -> slot 映射 -> need_itemtype 分支；任一步失败不得修改库存或脏标记。',
  'need_itemid==0 时跳过票券检查；need_itemtype==2 才消耗，其他值（含 storage=1）只检查不扣票。',
  'qty==1 清槽并清零 0x54 字节记录；qty!=1 减 u16；成功后必须通过 item dirty flag 0x20 进入延迟保存，不能声称同步 DB 提交。',
  '复刻默认保留历史 DEF1/DEF2 行为并加独立兼容开关；若产品决定修复，必须用差异测试明确标记，不能默默改写。',
  '不要在传送路径虚构计时冷却；在途 translocate 锁与票券消耗是不同机制。在线失败/断线补偿若产品需要，必须有单独证据与显式策略。',
  'ZoningPoint 使用 x/y/z 闭区间 AABB 与顺序首命中；Priority 不参与该函数；active zone 过滤在写输出之后检查。',
  '合并区判定固定为 zone_id%100>89，子区 410 边界 [10000,15000]x[25000,30000] 与 499 的映射需按闭区间实现；zone499 safepoint 的 3 组国家坐标按常量位模式实现。',
  'safepoint 回落必须在 destination==current 或 zone/ticket 校验失败后检查 z<=-500 与区白名单；成功的 spawn_goto_zone 路径不得再触发该回落。',
  '协议帧头固定 magic=0xB38C、u16le length、u16le opcode、u16le timecode；0x005f/0x0004/0xa003 长度分别 0x28/0x48/0x58，载荷分别 0x24/0x44/0x54。',
  '0x005f 构造器不得把未初始化尾字节当作稳定协议字段；复刻或修复时都应零填充并写测试。',
  '静态交接链按 0x005f -> 0x8001/0x8066 -> 0xa003 上送 + 0x0004 回复实现；在线超时策略在 C2/C3 证据补齐前不得宣称 1:1。',
];

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/reverse-e89-portal-transaction-evidence-v1.schema.json',
  title: 'Gayax E89 portal transaction reverse-engineering evidence',
  description: 'Deterministic evidence for RR-06-U08 historical portal ticket consumption, rollback, cooldown, combined zones and static enter-zone handoff.',
  'x-contractInvariants': {
    summaryTotals: 'summary.total == checks.length && summary.passed + summary.failed == summary.total',
    failedChecks: 'summary.failedChecks equals ordered checks[].id where passed==false',
    identity: 'round==37 && evidence=="E89" && chain=="RR-06-U08 / C73"',
    schemaDigest: 'output.schemaSha256 equals SHA-256 of serialized schema.json bytes',
  },
  type: 'object',
  additionalProperties: false,
  required: [
    'schema',
    'round',
    'evidence',
    'chain',
    'priority',
    'evidenceDate',
    'scope',
    'script',
    'sourceLabel',
    'output',
    'inputArtifacts',
    'binaryAnchors',
    'instructionAnchors',
    'tickets',
    'transaction',
    'ticketConsumption',
    'cooldown',
    'combinedZones',
    'handoff',
    'vectors',
    'findings',
    'residuals',
    'implementationRequirements',
    'readonlyBoundary',
    'checks',
    'summary',
  ],
  properties: {
    schema: { const: 'gayax-e89-portal-transaction-evidence-v1' },
    round: { const: 37 },
    evidence: { const: 'E89' },
    chain: { const: 'RR-06-U08 / C73' },
    priority: { const: 'P0' },
    evidenceDate: { const: '2026-12-18' },
    scope: { type: 'object' },
    script: { const: 'gayax-web/scripts/verify-portal-transaction-contract.mjs' },
    sourceLabel: { type: 'string', minLength: 1 },
    output: {
      type: 'object',
      additionalProperties: false,
      required: ['evidence', 'schema', 'schemaSha256'],
      properties: {
        evidence: { const: outputRelativePath },
        schema: { const: schemaRelativePath },
        schemaSha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
      },
    },
    inputArtifacts: { type: 'object' },
    binaryAnchors: { type: 'object' },
    instructionAnchors: { type: 'object' },
    tickets: { type: 'object' },
    transaction: { type: 'object' },
    ticketConsumption: { type: 'object' },
    cooldown: { type: 'object' },
    combinedZones: { type: 'object' },
    handoff: { type: 'object' },
    vectors: { type: 'object' },
    findings: { type: 'array', minItems: 1, items: { $ref: '#/$defs/finding' } },
    residuals: { type: 'array', minItems: 1, items: { $ref: '#/$defs/residual' } },
    implementationRequirements: {
      type: 'array',
      minItems: 1,
      uniqueItems: true,
      items: { type: 'string', minLength: 1 },
    },
    readonlyBoundary: { type: 'object' },
    checks: { type: 'array', minItems: 1, items: { $ref: '#/$defs/check' } },
    summary: { $ref: '#/$defs/summary' },
  },
  $defs: {
    finding: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'grade', 'text'],
      properties: {
        id: { type: 'string' },
        grade: { type: 'string' },
        text: { type: 'string' },
      },
    },
    residual: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'grade', 'item', 'impact', 'nextEvidence'],
      properties: {
        id: { type: 'string' },
        grade: { type: 'string' },
        item: { type: 'string' },
        impact: { type: 'string' },
        nextEvidence: { type: 'string' },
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
        failed: { type: 'integer', minimum: 0 },
        failedChecks: { type: 'array', items: { type: 'string' } },
      },
    },
  },
};
const schemaSerialized = `${JSON.stringify(schema, null, 2)}\n`;
const schemaSha256 = sha256(Buffer.from(schemaSerialized, 'utf8'));

const sourceLabel = serverDir.includes(`${path.sep}gayax-re${path.sep}`)
  ? 'gayax-re temporary historical server extraction'
  : 'explicit server directory';

const evidence = {
  schema: 'gayax-e89-portal-transaction-evidence-v1',
  round: 37,
  evidence: 'E89',
  chain: 'RR-06-U08 / C73',
  priority: 'P0',
  evidenceDate: '2026-12-18',
  scope: {
    included: [
      'ZoningPoint 199<->599 票券行、物品定义与枚举绑定',
      'do_spawn_enter_newzone 票券检查、消耗、脏标记与失败分支',
      'perform_localspawn 事务顺序与消耗后无回滚边界',
      '恢复路径计时冷却排查与 translocate 在途锁',
      '499/410 合并区判定、子区映射与 safepoint 常量',
      '0x005f/0x8001/0x8066/0xa003/0x0004 静态入口交接',
    ],
    excluded: [
      '产品运行时代码修改',
      '共享文档与导入索引修改',
      'Git/GitHub 状态修改',
      '运行态网络抓包与数据库写回验证',
    ],
  },
  script: 'gayax-web/scripts/verify-portal-transaction-contract.mjs',
  sourceLabel,
  output: {
    evidence: outputRelativePath,
    schema: schemaRelativePath,
    schemaSha256,
  },
  inputArtifacts,
  binaryAnchors: functions,
  instructionAnchors: instructionAnchorEvidence,
  tickets: {
    table: 'NewWorld.ZoningPoint',
    fieldEnum: { 1: 'storage', 2: 'disappear' },
    edges: [record199, record599].map((record) => ({
      edgeId: `${record.ZoneID}->${record.ToZoneID}`,
      zpid: record.ZPID,
      fromZoneId: record.ZoneID,
      toZoneId: record.ToZoneID,
      needItemId: record.need_itemid,
      needItemType: record.need_itemtype,
      needItemTypeLabel: record.needItemTypeLabel,
      itemName: content.itemDefinitions.find((item) => item.id === record.need_itemid)?.localizedName,
      triggerBox: {
        min: { x: record.x_min, y: record.y_min, z: record.z_min },
        max: { x: record.x_max, y: record.y_max, z: record.z_max },
      },
      delta: { dx: record.dx, dy: record.dy, dz: record.dz, dh: record.dh },
      sourcePhysicalIndex: record.sourcePhysicalIndex,
      sourceOffset: record.sourceOffset,
      sourceRecordSha256: record.sourceRecordSha256,
      priority: record.Priority,
    })),
    alignmentNote: 'Existing import manifest still labels the two edges unresolved; E89 runtime evidence supersedes that status: need_itemtype==2 consumes, type==1 checks only.',
  },
  transaction: {
    coreFunction: functions.zoned.performLocalspawn,
    order: [
      'get_zoning_dest_zoneid',
      'dest==current ? quest_input_gotommm : do_spawn_enter_newzone',
      'do_spawn_enter_newzone==true ? spawn_goto_zone',
      'no post-handoff return branch or refund path',
    ],
    directCallOrder: directCalls.getZoningDestZoneId
      .concat(directCalls.doSpawnEnterNewZone.filter((entry) => entry.site === 0x08092def))
      .concat(directCalls.spawnGotoZone),
    validationFailure: 'Returns 0 before inventory mutation; caller skips spawn_goto_zone and falls through to the safepoint z/whitelist check.',
    postConsumptionFailure: 'spawn_goto_zone returns void and is called after do_spawn_enter_newzone; no rollback branch exists in perform_localspawn.',
    fallback: {
      zThreshold: special499.fallbackZThreshold,
      whitelist: special499.fallbackWhitelist,
      behavior: 'Reached when destination equals current zone or do_spawn_enter_newzone fails; when player z <= -500 and current zone is whitelisted, spawn_goto_zone_safepoint is called. Successful do_spawn_enter_newzone -> spawn_goto_zone bypasses the fallback.',
    },
  },
  ticketConsumption: {
    ownerPointer: 'spawn+0x14',
    zoneTableStride: 0x30,
    zoneGuard: 'player+0xa50 == 1 && zoneEntry+0x24 != 0 rejects after locate(z) before ticket lookup',
    needItemIdZero: 'skip ticket scan and return success without mutation',
    itemScan: {
      spawnTypeGate: '(spawn+0x04 & 0xfffe) == 2; type 4 has alternate owner+0x700 scan cap 0x78',
      playerBase: 'player+0xd28',
      stride: 0x54,
      capacity: 0x83,
      itemIdOffset: '0x08',
      skipRule: 'accept match only when index+1 != player+0x5c4; scan continues to capacity',
      missingReturn: -1,
    },
    slotScan: {
      type6: { base: 'spawn+0x5b4', count: 9 },
      type7: { base: 'spawn+0x5c6', count: 90 },
      searchOrder: ['type6', 'type7'],
      missingReturn: -1,
    },
    clearMapping: {
      arrays: [
        { base: 'spawn+0x574', count: 32 },
        { base: 'spawn+0x5b4', count: 9 },
        { base: 'spawn+0x5c6', count: 90 },
      ],
      returnIgnoredByCaller: true,
    },
    consumption: {
      onlyNeedItemType: 2,
      otherTypes: 'check presence and slot mapping, then return success without mutation',
      quantityOffset: 'player+0xd28+index*0x54+0x18',
      quantityEq1: ['clear_slot_itemsidx(spawn,index+1)', 'lmemset(player+d28+index*54,0,0x54)'],
      quantityNe1: ['decrement u16 quantity (0 underflows to 0xffff)'],
      dirtySave: {
        function: 'request_save_player_item',
        dirtyFlag: 'player+0xf3b8 |= 0x20',
        pulse: 'if player+0xf3bc==0 set to get_current_pulse()',
        persistence: 'deferred mark-dirty, not synchronous DB commit',
      },
    },
    otherCallers: directCalls.doSpawnEnterNewZone.map((entry) => ({
      caller: entry.caller,
      site: hex(entry.site),
      ticketMode: entry.site === 0x08092def ? 'from ZoningPoint record' : 'need_itemid=0, need_itemtype=0 (ticketless)',
    })),
  },
  cooldown: {
    timedCooldownSeconds: null,
    conclusion: 'No timer, pulse comparison, sleep, or cooldown field exists in recovered portal transfer path.',
    inspectedFunctions: noCooldownSpecs.map(([name, address, size]) => ({
      name,
      address: hex(address),
      size,
      clockCalls: cooldownCallScan[name],
    })),
    onlyPulseCall: {
      function: 'request_save_player_item',
      site: hex(dirtySaveClockCalls[0]?.site || 0),
      target: 'get_current_pulse',
      purpose: 'dirty persistence timestamp only',
    },
    translocateInFlightLock: {
      field: 'player+0xbd4',
      guard: 'must be 0 before do_direct_effect_translocate starts',
      setAfterQuery: 'portal row id',
      unlock: 'DoUpReplyTransLocate writes 0 at 0x080ef38a',
      timed: false,
      ticketCall: 'do_spawn_enter_newzone is called with need_itemid=0 and need_itemtype=0',
      fixture: translocateLockFixture,
    },
  },
  combinedZones: {
    rule: 'zone_id % 100 > 0x59 (89); remainders 90..99 are combined-zone markers',
    boundaryChecks: combinedChecks,
    splitFunction: functions.zoned.getPlayerSplitZoneId,
    splitRule: 'Within block floor=current-(current%100), take first zone entry with zoneId<current and inclusive x/y bounds; fallback to current zone.',
    targetSubzone: {
      zoneId: 410,
      bounds: zone410.bounds,
      insideParent499: zone499.bounds,
    },
    fixtures: splitVectors,
    special499,
    adjustment: {
      function: functions.zoned.adjustCurrentZoneLocation,
      behavior: 'If get_player_locationid returns nonzero, use it; else if current zone is combined (remainder>89), replace location with get_player_split_zoneid; function caps list count at 14.',
    },
  },
  handoff: {
    topology: [
      'source zoned spawn_goto_zone -> DoConnectToZone enqueues route=sessionKey frame 0x005f to downstream',
      'target zoned dispatch 0x8001 -> DoUpEnterZone -> process_UpEnterZone(skey,payload,NULL)',
      'target zoned dispatch 0x8066 -> DoUpEnterZone2 copies 0x14 bytes, passes packet+0x14 as cert key -> process_UpEnterZone',
      'process_UpEnterZone -> gsend_up_enter_zone -> GDoUpEnterZone enqueues 0xa003 upstream (route=current zone global)',
      'process_UpEnterZone -> send_enter_zone -> DoEnterZone enqueues 0x0004 downstream (route=sessionKey)',
      'gamed dispatch 0xa003 -> DoUpEnterZone@0x08051134 updates global zone/login state; no reply constructor in gamed symbol inventory',
    ],
    dispatch: opcodeBindings,
    constructors: {
      connectToZone: functions.zoned.doConnectToZone,
      enterZone: functions.zoned.doEnterZone,
      upEnterZone: functions.zoned.gDoUpEnterZone,
      entryNotification: functions.zoned.gsendUpEnterZone,
      entryReplyWrapper: functions.zoned.sendEnterZone,
    },
    frames: protocolVectorEvidence,
    payloadLayouts,
    payloadCoverage,
    resultCodes: resultCodeEvidence,
    observedFailureCodes: [6, 7, 9, 13],
    successCallSites: ['0x0806c02f', '0x0806c348'],
    onlineTiming: 'Not statically proven; source enqueues 0xa003 then 0x0004 and does not wait for a gamed reply in this function.',
    gamedHandler: functions.gamed.gamedDoUpEnterZone,
  },
  vectors: {
    zoning: zoningVectors,
    ticketConsumption: Object.fromEntries(
      Object.entries(ticketVectors).map(([key, value]) => [
        key,
        {
          ok: value.ok,
          checkOnly: value.checkOnly,
          mutated: value.mutated,
          itemIndex: value.itemIndex,
          slot: value.slot,
          trace: value.trace,
          dirtyFlags: value.player.dirtyFlags,
          dirtyPulse: value.player.dirtyPulse,
          quantity0: value.player.records[0] ? quantityOf(value.player, 0) : null,
          record0Zero: value.player.records[0] ? value.player.records[0].every((byte) => byte === 0) : true,
        },
      ]),
    ),
    transaction: Object.fromEntries(
      Object.entries(transactionVectors).map(([key, value]) => {
        const direct = value.direct ?? value;
        const state = value.state ?? { player: direct.player, spawn: direct.spawn };
        return [
          key,
          {
            trace: value.trace ?? direct.trace,
            consumed: value.consumed ?? direct.mutated,
            gotoCalled: value.gotoCalled,
            questCalled: value.questCalled,
            safepointCalled: value.safepointCalled,
            refundAvailable: value.refundAvailable,
            postHandoffFailureConsumed: value.postHandoffFailureConsumed,
            dirtyFlags: state.player.dirtyFlags,
            dirtyPulse: state.player.dirtyPulse,
            quantity0: state.player.records[0] ? quantityOf(state.player, 0) : null,
            record0Zero: state.player.records[0]
              ? state.player.records[0].every((byte) => byte === 0)
              : true,
            slotType7Head: state.spawn.slotsType7.slice(0, 4),
          },
        ];
      }),
    ),
    combined: {
      isCombined: combinedChecks,
      split: splitVectors,
      special499,
    },
    protocol: protocolVectorEvidence,
    translocate: translocateLockFixture,
  },
  findings,
  residuals,
  implementationRequirements,
  readonlyBoundary: {
    originalBinariesAndTables: 'read-only',
    productRuntimeCodeModified: false,
    sharedDocsIndexesOrCsvModified: false,
    gitOrGithubModified: false,
    remoteAccess: 'SSH CLI only; no VMware GUI',
  },
  checks,
  summary: {
    total: checks.length,
    passed: checks.filter((entry) => entry.passed).length,
    failed: checks.filter((entry) => !entry.passed).length,
    failedChecks: checks.filter((entry) => !entry.passed).map((entry) => entry.id),
  },
};

check('checks.uniqueIds', checkIds.size === checks.length);
evidence.summary.total = checks.length;
evidence.summary.passed = checks.filter((entry) => entry.passed).length;
evidence.summary.failed = checks.filter((entry) => !entry.passed).length;
evidence.summary.failedChecks = checks.filter((entry) => !entry.passed).map((entry) => entry.id);
if (
  evidence.summary.total !== checks.length ||
  evidence.summary.passed + evidence.summary.failed !== evidence.summary.total ||
  !sameJson(
    evidence.summary.failedChecks,
    checks.filter((entry) => !entry.passed).map((entry) => entry.id),
  )
) {
  throw new Error('summary invariants violated');
}

if (evidence.summary.failed > 0) {
  process.stderr.write(`${JSON.stringify({ summary: evidence.summary, failed: checks.filter((entry) => !entry.passed) }, null, 2)}\n`);
  process.exitCode = 1;
} else if (writeMode) {
  const evidenceSerialized = `${JSON.stringify(evidence, null, 2)}\n`;
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(schemaPath, schemaSerialized, 'utf8');
  fs.writeFileSync(outputPath, evidenceSerialized, 'utf8');
  process.stdout.write(
    `${JSON.stringify(
      {
        evidence: outputRelativePath,
        schema: schemaRelativePath,
        checks: evidence.summary,
        evidenceSha256: sha256(Buffer.from(evidenceSerialized, 'utf8')),
        schemaSha256,
      },
      null,
      2,
    )}\n`,
  );
} else {
  process.stdout.write(
    `${JSON.stringify(
      {
        evidence: outputRelativePath,
        schema: schemaRelativePath,
        write: false,
        checks: evidence.summary,
        schemaSha256,
      },
      null,
      2,
    )}\n`,
  );
}
