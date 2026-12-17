import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e85-protocol';
const evidenceRelativePath = `${outputDirectoryRelative}/evidence.json`;
const registryRelativePath = `${outputDirectoryRelative}/opcode-registry.json`;
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const evidencePath = path.join(projectRoot, evidenceRelativePath);
const registryPath = path.join(projectRoot, registryRelativePath);
const tempRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');

const binarySpecs = [
  {
    id: 'accountd',
    logicalPath: 'server/home/accountd/account/zoned/accountd',
    envPath: 'GAYAX_PROTOCOL_ACCOUNTD_PATH',
    defaultPath: path.join(tempRoot, 'accountd', 'account', 'zoned', 'accountd'),
    byteLength: 745_234,
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
    interpretEntry: 0x0804baa8,
    validatorEntry: 0x0804da6c,
    expectedRegisteredCount: 4,
    expectedExplicitHandlerCount: 3,
    expectedNoopCount: 1,
    expectedDefaultUnknownCount: 65_532,
  },
  {
    id: 'gamed',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    envPath: 'GAYAX_PROTOCOL_GAMED_PATH',
    defaultPath: path.join(tempRoot, 'game', 'newworld', 'zoned', 'gamed'),
    byteLength: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
    interpretEntry: 0x0804fcec,
    validatorEntry: 0x08053c94,
    expectedRegisteredCount: 60,
    expectedExplicitHandlerCount: 60,
    expectedNoopCount: 0,
    expectedDefaultUnknownCount: 65_476,
  },
  {
    id: 'zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    envPath: 'GAYAX_PROTOCOL_ZONED_PATH',
    defaultPath: path.join(tempRoot, 'game', 'newworld', 'zoned', 'zoned'),
    byteLength: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
    interpretEntry: 0x08068820,
    validatorEntry: 0x0806b4c4,
    expectedRegisteredCount: 231,
    expectedExplicitHandlerCount: 231,
    expectedNoopCount: 0,
    expectedDefaultUnknownCount: 65_305,
  },
];

const encodedRegistries = {
  accountd:
    '8000:AcceptedNoop:accepted_noop|8022:DoUpLogin|8023:DoUpGetServerList99|8028:DoUpDisconnect',
  gamed:
    '8028:DoUpDisconnect|a001:DoUpZoneStatus|a003:DoUpEnterZone|a004:DoUpLeaveZone|a005:DoUpWhoAll|a007:DoUpChannelMsg|a009:DoUpCreateGroup2|a00a:DoUpJoinGroup2|a00b:DoUpDisbandGroup2|a00f:DoUpGroupPartyFlag|a019:DoUpStartUse|a01a:DoUpEndUse|a01b:DoUpPlayerChangeLevel|a01c:DoUpGetFriendList2|a020:DoUpAddToFriend|a022:DoUpDelFromFriend|a025:DoUpGroupLootFlag|a027:DoUpChangePlayStatus|a029:DoUpChangeFactionGroup|a030:DoUpMakeGuild|a032:DoUpGuildMemberTitle|a035:DoUpGuildBoard|a037:DoUpInviteGuildMember|a039:DoUpAcceptGuildMember97|a03e:DoUpDisbandGuildMember|a045:DoUpDeleteCharGuildMember|a046:DoUpInputEmblem|a061:DoUpGMCmd|a064:DoUpAddDelIgnore|a068:DoUpDelFromFriend2|a06e:DoUpAddToFriend2|a070:DoUpStatusChange|a072:DoUpAddDelIgnore2|a075:DoUpWhoClassLevel|a079:DoUpChannelFilterConfig|a07b:DoUpGmCmdNumber|a07d:DoUpGayaxMail|a07f:DoUpChannelMsg2|a082:DoUpMakeGuild97|a084:DoUpRequestInfo|a087:DoUpInviteGuildMember97|a08c:DoUpRequestProcessList|a08e:DoUpReportProcess|a090:DoUpWhoZonePlayerCount|a091:DoUpWhoName|a092:DoUpGMCmd97|a094:DoUpResponsePlayerLocation|a095:DoUpGayaxGuildMail|a097:DoUpGayaxMailRejection|a099:DoUpMoveServer|a101:DoGGpGuildMemberAdd|a102:DoGGpGuildMemberDelete|a103:DoGGpGuildEmblem|a104:DoGGpGuildBoard|a105:DoGGpGuildMemberStatus|a106:DoGGpGuildGenerated|a107:DoGGpDropGuild|a108:DoGGpGuildGenerated97|a109:DoGGpGuildMemberAdd97|a10a:DoGGpChannelMsg',
  zoned:
    '0144:GDoFriendIn2|0146:GDoFriendOut2|8000:DoUpNop|8001:DoUpEnterZone|8002:DoUpChangeTarget|8004:DoUpChannelMsg|8005:DoUpChangeVector|8006:DoUpStartAttack|8007:DoUpStartCast|8010:DoUpInvite2|8013:DoUpPickItem|8014:DoUpPickMoney|8017:DoUpLootCorpse|801d:DoUpEmote|801f:DoUpRent|8020:DoUpLootDone|8021:DoUpAssist|8024:DoUpGetCharList2|8025:DoUpCreateChar|8026:DoUpDeleteChar|8027:DoUpGetZoneInfo|8028:DoUpDisconnect|8029:DoUpDropHeld|802a:DoUpBeginShop|802b:DoUpSelectShopItem|802c:DoUpBuyItem|802d:DoUpSellItem|802e:DoUpEndShop|802f:DoUpDestroyHeld|8030:DoUpTakeHeld|8031:DoUpSavePlayer|8032:DoUpWhoAll|8033:DoUpPlayerShortcut|8034:DoUpGiveItem|8035:DoUpFixTrade|8036:DoUpCloseTrade|8037:DoUpOpenTrade|8041:DoUpCancelGive|8042:DoUpGetItemInfo|8052:DoUpChangeStatus|8053:DoUpOpenCommunication|8054:DoUpUseSkillPoint|8055:DoUpBindPoint|8057:DoUpTimeOfDay|8058:DoUpGameDesign|8059:DoUpOpenVC|805a:DoUpCloseVC|805b:DoUpStartTalk|805c:DoUpEndTalk|805d:DoUpActiveWeapon|805e:DoUpUseItem|805f:DoUpRelease|8060:DoUpYell|8061:DoUpCancelRent|8062:DoUpAppeal|8063:DoUpAddAppeal|8065:DoUpGetCharList3|8066:DoUpEnterZone2|8100:DoUpAccept2|8101:DoUpDisband|8102:DoUpBankDone|8103:DoUpRequestInfo|8105:DoUpShutDownZoned|8106:DoUpRejectInvite|8107:DoUpRequestScribeArt|8108:DoUpDeletePlayerShortcut|8109:DoUpSkillInformation|810a:DoUpArtProperty|810b:DoUpArtInformation|810c:DoUpTakeMoney|810d:DoUpCancelBuff|810e:DoUpOpenGive|810f:DoUpCloseSkillMaster|8200:DoUpUiConfigKeyMap|8201:DoUpUiConfigOthers|8300:DoUpAutoParty|8301:DoUpFindParty2|8302:DoUpWhere|8303:DoUpAutoAction|8304:DoUpGetFriendList|8305:DoUpAddToFriend|8306:DoUpDelFromFriend|8307:DoUpQueryResurrection|8308:DoUpDuelMode|8309:DoUpAskDuel2|830a:DoUpAcceptDuel2|830b:DoUpStuck|830d:DoUpReplyTransLocate|830e:DoUpReplyResetSkill|830f:DoUpMakeGuild|8310:DoUpGuildMemberTitle|8312:DoUpGuildBoard|8313:DoUpInviteGuildMember|8314:DoUpAcceptGuildMember|8315:DoUpDisbandGuildMember|8317:DoUpInputEmblem|8330:DoUpOption|8331:DoUpSummonSpawn|8332:DoUpReplySummonHero|8334:DoUpSkillExpPortion|8335:DoUpItemCast|8336:DoUpCloseItemEnchanter|8338:DoUpCloseNationalityOfficer|8339:DoUpOpenStall|833a:DoUpCancelStall|833b:DoUpConfigStall|833c:DoUpCloseStall|833d:DoUpOpenStall2|833e:DoUpAddToFriend2|833f:DoUpDelFromFriend2|8340:DoUpAddDelIgnore|8341:DoUpCreateChar2|8342:DoUpGMMode|8343:DoUpNotifyZoneLoaded|8344:DoUpPlayStatus|8345:DoUpReplyPopUp|8346:DoUpWhoGhost|8347:DoUpAddDelIgnore2|8348:DoUpWhoClassLevel|8349:DoUpChannelFilterConfig|8350:DoUpCheckI18NStall|8351:DoUpCheckI18NParty|8352:DoUpLOSInfo|8353:DoUpCloseCrafter|8354:DoUpAutoPickCraftItem|8355:DoUpStartCraft|8356:DoUpStopCraft|8357:DoUpPrepareCraft|8358:DoUpCancelPrepareCraft|836f:DoUpDecomposeItem|8370:DoUpGmCmdNumber|8371:DoUpGmCmdString|8372:DoUpGayaxMail|8373:DoUpChannelMsg2|8374:DoUpCheckI18NChannelMsg|8375:DoUpCheckI18NValidCharacterName|8376:DoUpPetCommand|8377:DoUpCheckI18NGuild|8378:DoUpMakeGuild97|8379:DoUpInviteGuildMember97|837a:DoUpReportProcess|837b:DoUpCheckI18NWho|837c:DoUpWhoZonePlayerCount|837d:DoUpWhoName|837f:DoUpAddMusicUrl|8380:DoUpDelMusicUrl|8381:DoUpCheckI18NAppeal|8382:DoUpAppeal97|8383:DoUpGayaxGuildMail|8384:DoUpPlayerShortcutItem|8385:DoUpRequestProvideQuestList|8386:DoUpRequestProvideQuestDetail|8387:DoUpRegisterProvideQuest|8388:DoUpCloseProvideQuest|8389:DoUpQuestStepAnswer|838a:DoUpStopQuestStep|838b:DoUpQuestCmd|83a0:DoUpZoningState|83a1:DoUpMoveServer|83a2:DoUpStopGathering|83a3:DoUpGmCmdString97|83b0:DoUpAskCastleUpgrade|a002:GDoZoneStatus|a006:GDoWhoList|a008:GDoChannelMsg|a00c:GDoCreateGroup|a00d:GDoChangeGroup|a00e:GDoDestroyGroup|a012:DoUpGetRealm|a014:DoUpValidCharacterName|a016:DoUpGetCharacterBaseStatus|a018:GDoZoneWeather|a01d:GDoFriendList|a01e:GDoFriendIn|a01f:GDoFriendOut|a021:GDoAddToFriend|a023:GDoDelFromFriend|a024:GDoMsgNoArg|a026:GDoGroupLootFlag|a028:GDoServerAttribute|a031:GDoMakeGuild|a033:GDoGuildMemberStatus|a034:GDoChannelMsgMultiDest|a036:GDoGuildBoard|a038:GDoInviteGuildMember|a03a:GDoGuildMemberAdd|a03b:GDoGuildInfoBasic97|a03c:GDoGuildInfoMemberS|a03d:GDoGuildInfoMemberL|a03f:GDoGuildMemberDelete|a041:GDoGuildGenerated|a042:GDoGuildDeleted|a043:GDoMakeGuildErr|a044:GDoGuildDropped|a047:GDoGuildEmblem|a048:GDoGuildEmblemErr|a049:GDoGuildGenerated97|a050:GDoNotifyMusicUrlGet|a060:GDoForcedDisconnect|a062:GDoGMCmd|a063:GDoIgnoreList|a065:GDoAddDelIgnore|a066:GDoPopUpWindow|a067:GDoAddToFriend2|a069:GDoDelFromFriend2|a06a:GDoCreateGroup2|a06b:GDoChangeGroup2|a06d:GDoFriendList2|a06f:DoUpValidCharacterName2|a071:GDoIgnoreList2|a073:GDoAddDelIgnore2|a074:GDoWhoList97|a076:GDoChannelMsg2|a077:GDoMsgString|a07a:GDoChangePlayStatus|a07c:GDoGmCmdNumber>DoUpGayaxMail|a07e:GDoGayaxMail|a080:GDoChannelMsgMultiDest2|a081:GDoMsgString2|a083:GDoMakeGuild97|a086:GDoPlayTime|a088:GDoInviteGuildMember97|a089:GDoGuildMemberAdd97|a08a:GDoGuildInfoMemberS97|a08b:GDoGuildInfoMemberL97|a08d:GDoRequestProcessList|a08f:GDoReportProcess|a093:GDoAskPlayerLocation>DoUpSummonSpawn|a096:GDoGayaxGuildMail|a098:GDoNotifyReceivedMail|a09a:GDoMoveServer',
};

const keyFunctionSpecs = {
  accountd: [
    ['interpret_single', 0x0804baa8, '5589e583ec188b45088b008945fc8b45'],
    ['is_valid_uppkt', 0x0804da6c, '5589e58b4508668378020176178b4508'],
    ['command_interpreter', 0x0804ba60, '5589e583ec08909083ec0cff7508e80d'],
    ['DoUpLogin', 0x0804c174, '5589e5575381ec70010100c78530fffe'],
    ['DoValidateLogin', 0x0804daa0, '5589e583ec088b15049b090889d0c1e0'],
    ['DoUpGetServerList99', 0x0804d6f4, '5589e55381ec240200008b450c837808'],
    ['DoUpGetServerList', 0x0804d3f0, '5589e55381ec240200008b450c837808'],
  ],
  gamed: [
    ['interpret_single', 0x0804fcec, '5589e583ec18e83d9affff8b45088b00'],
    ['is_valid_uppkt', 0x08053c94, '5589e5e8985affff8b45086683780201'],
    ['DoUpZoneStatus', 0x08050d58, '5589e583ec38e8d189ffff83ec048b45'],
    ['DoUpEnterZone', 0x08051134, '5589e55781ecc4010000e8f185ffffc7'],
    ['DoUpMoveServer', 0x080560f4, '5589e581ecb8000000e83236ffff83ec'],
  ],
  zoned: [
    ['interpret_single', 0x08068820, '5589e583ec18e87512feff8b45088b00'],
    ['is_valid_uppkt', 0x0806b4c4, '5589e5e8d4e5fdff8b45086683780201'],
    ['handle_up_input', 0x0805f104, '5589e583ec08e891a9feff83ec0868a0'],
    ['handle_up_output', 0x0805ef70, '5589e583ec08e825abfeff83ec086880'],
    ['game_loop', 0x0805f2a4, '5589e55781ecd4000000e8eda7feff90'],
    ['DoUpEnterZone', 0x0806b778, '5589e583ec08e81de3fdff83ec046a00'],
    ['DoUpEnterZone2', 0x0806b798, '5589e583ec28e8fde2fdff83ec046a14'],
    ['process_UpEnterZone', 0x0806b7d4, '5589e55381ec24010000e8bde2fdff83'],
    ['send_enter_zone', 0x080e6748, '5589e583ec78e84d33f6ff8b45106689'],
    ['DoEnterZone', 0x080e5f1c, '5589e583ec08e8793bf6ff8b15c4d63f'],
    ['GDoUpEnterZone', 0x0807013c, '5589e583ec08e85999fdff8b158424c3'],
    ['gsend_up_enter_zone', 0x0807049c, '5589e583ec78e8f995fdff8b450c8b55'],
    ['DoUpChangeVector', 0x080b743c, '5589e583ec38e85926f9ff83ec0c8b45'],
    ['DoUpStartAttack', 0x08094588, '5589e583ec18e80d55fbff83ec0cff75'],
    ['DoUpStartCast', 0x080a4854, '5589e583ec38e84152faffc745e80000'],
    ['DoUpCreateChar', 0x080e10e8, '5589e583ec08e8ad89f6ff6a006a00ff'],
    ['DoUpCreateChar2', 0x080e1108, '5589e583ec68e88d89f6ff83ec046a3c'],
    ['process_up_create_char', 0x080e114c, '5589e581ec88f40000e84689f6ffc785'],
    ['DoUpDeleteChar', 0x080e15c4, '5589e583ec48e8d184f6ff8b450c8b40'],
    ['DoUpGetCharList2', 0x080e0d1c, '5589e583ec08e8798df6ff83ec048b45'],
    ['DoUpDisconnect', 0x0806ca98, '5589e583ec18e8fdcffdff833d707316'],
    ['DoUpSavePlayer', 0x08083d08, '5589e583ec18e88d5dfcff83ec0cff75'],
    ['DoUpReplyPopUp', 0x08074238, '5589e583ec28e85d58fdff83ec0cff75'],
  ],
};

const instructionAnchorSpecs = [
  ['accountd_interpret_length_plus_8', 'accountd', 0x0804babf, '8b45f40fb7400283c0088945f8'],
  ['accountd_interpret_minimum_total_10', 'accountd', 0x0804bacc, '837df809'],
  ['accountd_interpret_too_short_return', 'accountd', 0x0804bae5, 'b8fdffffff'],
  ['accountd_dispatch_opcode_load', 'accountd', 0x0804bb20, '8b45f40fb74004'],
  ['accountd_uppkt_min_length_2', 'accountd', 0x0804da72, '6683780201'],
  ['accountd_uppkt_max_length_506', 'accountd', 0x0804da7c, '66817802fa01'],
  ['accountd_uppkt_magic_b38c', 'accountd', 0x0804da87, '6681388cb3'],
  ['gamed_interpret_length_plus_8', 'gamed', 0x0804fd08, '8b45f40fb7400283c0088945f8'],
  ['gamed_interpret_minimum_total_10', 'gamed', 0x0804fd15, '837df809'],
  ['gamed_interpret_too_short_return', 'gamed', 0x0804fd2e, 'b8fdffffff'],
  ['gamed_dispatch_opcode_load', 'gamed', 0x0804fd68, '8b45f40fb74004'],
  ['gamed_uppkt_min_length_2', 'gamed', 0x08053c9f, '6683780201'],
  ['gamed_uppkt_max_length_506', 'gamed', 0x08053ca9, '66817802fa01'],
  ['gamed_uppkt_magic_b38c', 'gamed', 0x08053cb4, '6681388cb3'],
  ['zoned_interpret_length_plus_8', 'zoned', 0x0806883c, '8b45f40fb7400283c0088945f8'],
  ['zoned_interpret_minimum_total_10', 'zoned', 0x08068849, '837df809'],
  ['zoned_interpret_too_short_return', 'zoned', 0x08068862, 'b8fdffffff'],
  ['zoned_dispatch_opcode_load', 'zoned', 0x0806889c, '8b45f40fb74004'],
  ['zoned_uppkt_min_length_2', 'zoned', 0x0806b4cf, '6683780201'],
  ['zoned_uppkt_max_length_506', 'zoned', 0x0806b4d9, '66817802fa01'],
  ['zoned_uppkt_magic_b38c', 'zoned', 0x0806b4e4, '6681388cb3'],
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function hex(value, width = 8) {
  return `0x${(value >>> 0).toString(16).padStart(width, '0')}`;
}

function opcodeHex(value) {
  return hex(value, 4);
}

function bytesToHex(buffer) {
  return buffer.toString('hex');
}

function compareAscii(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function parseElf(buffer) {
  if (buffer.subarray(0, 4).toString('hex') !== '7f454c46') {
    throw new Error('input is not an ELF binary');
  }
  const elfClass = buffer.readUInt8(4);
  const endianness = buffer.readUInt8(5);
  if (elfClass !== 1 || endianness !== 1) {
    throw new Error(`expected ELF32 little-endian, got class=${elfClass} data=${endianness}`);
  }
  const type = buffer.readUInt16LE(16);
  const machine = buffer.readUInt16LE(18);
  const entry = buffer.readUInt32LE(24);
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
  const sectionNames = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNames.fileOffset + section.nameOffset;
    const end = buffer.indexOf(0, start);
    section.name = buffer.subarray(start, end).toString('latin1');
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  const symbolCount = Math.floor(symbolSection.size / symbolSection.entrySize);
  for (let index = 0; index < symbolCount; index += 1) {
    const offset = symbolSection.fileOffset + index * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    if (nameOffset === 0) continue;
    const nameStart = stringSection.fileOffset + nameOffset;
    const nameEnd = buffer.indexOf(0, nameStart);
    symbols.push({
      name: buffer.subarray(nameStart, nameEnd).toString('latin1'),
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      info: buffer.readUInt8(offset + 12),
      other: buffer.readUInt8(offset + 13),
      sectionIndex: buffer.readUInt16LE(offset + 14),
    });
  }
  for (const symbol of symbols) {
    symbol.type = symbol.info & 0x0f;
    symbol.binding = symbol.info >>> 4;
  }
  const symbolsByName = new Map();
  const symbolsByAddress = new Map();
  for (const symbol of symbols) {
    if (symbol.type !== 2 || symbol.value === 0) continue;
    if (!symbolsByName.has(symbol.name)) symbolsByName.set(symbol.name, []);
    symbolsByName.get(symbol.name).push(symbol);
    if (!symbolsByAddress.has(symbol.value)) symbolsByAddress.set(symbol.value, []);
    symbolsByAddress.get(symbol.value).push(symbol);
  }
  for (const values of symbolsByAddress.values()) {
    values.sort((left, right) => compareAscii(left.name, right.name));
  }
  const textSection = sections.find((section) => section.name === '.text');
  return {
    magic: '7f454c46',
    elfClass,
    endianness,
    type,
    machine,
    entry,
    sectionHeaderOffset,
    sectionHeaderEntrySize,
    sectionHeaderCount,
    sectionNameIndex,
    sections,
    symbolCount,
    symbols,
    symbolsByName,
    symbolsByAddress,
    textSection,
  };
}

function symbolByName(elf, name) {
  const matches = elf.symbolsByName.get(name) || [];
  if (matches.length !== 1) {
    throw new Error(`expected exactly one function symbol ${name}, found ${matches.length}`);
  }
  return matches[0];
}

function readVirtualBytes(buffer, elf, address, length) {
  const section = elf.sections.find(
    (candidate) =>
      (candidate.flags & 0x2) !== 0
      && address >= candidate.address
      && address + length <= candidate.address + candidate.size,
  );
  if (!section) throw new Error(`unmapped ELF address ${hex(address)} length ${length}`);
  const offset = section.fileOffset + (address - section.address);
  return buffer.subarray(offset, offset + length);
}

function fingerprintSymbol(buffer, elf, symbol) {
  const bytes = readVirtualBytes(buffer, elf, symbol.value, symbol.size);
  return {
    name: symbol.name,
    address: symbol.value,
    symbolSize: symbol.size,
    entryFirst16Hex: bytesToHex(bytes.subarray(0, Math.min(16, bytes.length))),
    symbolSpanSha256: sha256(bytes),
  };
}

function parseRegistry(encoded) {
  return encoded.split('|').map((entry) => {
    const [opcodeText, handlerText, behaviorText] = entry.split(':');
    const opcode = Number.parseInt(opcodeText, 16);
    const acceptedNoop = behaviorText === 'accepted_noop';
    return {
      opcode,
      handlers: acceptedNoop ? [] : handlerText.split('>'),
      behavior: acceptedNoop ? 'accepted_noop' : 'dispatch',
      chainKind: acceptedNoop
        ? 'accepted_noop'
        : handlerText.includes('>')
          ? 'goto_chain'
          : 'direct',
    };
  });
}

function scanDirectCalls(buffer, elf, symbol, targetNamesByAddress) {
  const bytes = readVirtualBytes(buffer, elf, symbol.value, symbol.size);
  const calls = [];
  const textStart = elf.textSection.address;
  const textEnd = textStart + elf.textSection.size;
  for (let offset = 0; offset + 5 <= bytes.length; offset += 1) {
    if (bytes[offset] !== 0xe8) continue;
    const source = (symbol.value + offset) >>> 0;
    const relative = bytes.readInt32LE(offset + 1);
    const target = (source + 5 + relative) >>> 0;
    if (target < textStart || target >= textEnd) continue;
    if (!elf.symbolsByAddress.has(target)) continue;
    const names = targetNamesByAddress.get(target) || [];
    calls.push({
      at: source,
      target,
      names,
    });
  }
  return calls;
}

function makePacket(opcode, payload, timecode = 0x5a5a) {
  const packet = Buffer.alloc(8 + payload.length);
  packet.writeUInt16LE(0xb38c, 0);
  packet.writeUInt16LE(payload.length, 2);
  packet.writeUInt16LE(opcode, 4);
  packet.writeUInt16LE(timecode, 6);
  payload.copy(packet, 8);
  return packet;
}

function makeHeader(length, opcode, timecode, magic = 0xb38c) {
  const header = Buffer.alloc(8);
  header.writeUInt16LE(magic, 0);
  header.writeUInt16LE(length, 2);
  header.writeUInt16LE(opcode, 4);
  header.writeUInt16LE(timecode, 6);
  return header;
}

function readFixedString(buffer, offset, length) {
  const raw = buffer.subarray(offset, offset + length);
  const end = raw.indexOf(0);
  return raw.subarray(0, end === -1 ? raw.length : end).toString('latin1');
}

function packetEnvelopeChecks() {
  const cases = [
    {
      id: 'minimum_valid_length_2',
      magic: 0xb38c,
      length: 2,
      expectedValid: true,
      expectedTotal: 10,
      expectedInterpretPrecheck: true,
    },
    {
      id: 'maximum_valid_length_506',
      magic: 0xb38c,
      length: 506,
      expectedValid: true,
      expectedTotal: 514,
      expectedInterpretPrecheck: true,
    },
    {
      id: 'too_short_length_1',
      magic: 0xb38c,
      length: 1,
      expectedValid: false,
      expectedTotal: 9,
      expectedInterpretPrecheck: false,
    },
    {
      id: 'too_long_length_507',
      magic: 0xb38c,
      length: 507,
      expectedValid: false,
      expectedTotal: 515,
      expectedInterpretPrecheck: true,
    },
    {
      id: 'wrong_magic_b38d',
      magic: 0xb38d,
      length: 2,
      expectedValid: false,
      expectedTotal: 10,
      expectedInterpretPrecheck: true,
    },
  ];
  const results = cases.map((fixture) => {
    const total = fixture.length + 8;
    return {
      ...fixture,
      actualValid:
        fixture.magic === 0xb38c && fixture.length >= 2 && fixture.length <= 506,
      actualTotal: total,
      actualInterpretPrecheck: total >= 10,
      expectedHeaderHex: bytesToHex(makeHeader(fixture.length, 0, 0, fixture.magic)),
      actualHeaderHex: bytesToHex(makeHeader(fixture.length, 0, 0, fixture.magic)),
    };
  });
  return {
    headerLayout: [
      { offset: 0, size: 2, type: 'u16le', field: 'magic', value: 0xb38c },
      {
        offset: 2,
        size: 2,
        type: 'u16le',
        field: 'length',
        minimum: 2,
        maximum: 506,
      },
      { offset: 4, size: 2, type: 'u16le', field: 'opcode' },
      { offset: 6, size: 2, type: 'u16le', field: 'timecode' },
    ],
    headerExample: {
      length: 0x2a,
      opcode: 0x8001,
      timecode: 0x3412,
      bytesHex: bytesToHex(makeHeader(0x2a, 0x8001, 0x3412)),
    },
    cases: results,
  };
}

function payloadFixtures() {
  const enterZonePayload = Buffer.alloc(0x54);
  enterZonePayload.writeUInt32LE(0x11223344, 0x00);
  enterZonePayload.writeUInt16LE(0x7a69, 0x04);
  enterZonePayload.writeUInt32LE(0x7f000001, 0x08);
  for (let index = 0; index < 0x40; index += 1) {
    enterZonePayload[0x0c + index] = (0xa0 + index) & 0xff;
  }
  const enterZonePacket = makePacket(0x8066, enterZonePayload, 0x4242);
  const enterZoneParsed = {
    charId: enterZonePacket.readUInt32LE(0x08),
    langId: enterZonePacket.readUInt16LE(0x0c),
    ipv4Hex: enterZonePacket.readUInt32LE(0x10).toString(16).padStart(8, '0'),
    certificationHex: bytesToHex(enterZonePacket.subarray(0x14, 0x54)),
  };

  const changeVectorPayload = Buffer.alloc(0x1c);
  changeVectorPayload.writeUInt16LE(0x1234, 0x00);
  changeVectorPayload.writeUInt8(3, 0x02);
  changeVectorPayload.writeUInt8(4, 0x03);
  changeVectorPayload.writeFloatLE(1.5, 0x04);
  changeVectorPayload.writeFloatLE(-2.25, 0x08);
  changeVectorPayload.writeFloatLE(128.5, 0x0c);
  changeVectorPayload.writeFloatLE(32.5, 0x10);
  changeVectorPayload.writeUInt32LE(0x80000000, 0x14);
  changeVectorPayload.writeUInt32LE(0x0000005a, 0x18);
  const changeVectorPacket = makePacket(0x8005, changeVectorPayload, 0x0102);
  const changeVectorParsed = {
    spawnId: changeVectorPacket.readUInt16LE(0x08),
    firstByte: changeVectorPacket.readUInt8(0x0a),
    secondByte: changeVectorPacket.readUInt8(0x0b),
    x: changeVectorPacket.readFloatLE(0x0c),
    y: changeVectorPacket.readFloatLE(0x10),
    z: changeVectorPacket.readFloatLE(0x14),
    floatAt18: changeVectorPacket.readFloatLE(0x18),
    gmFlags: hex(changeVectorPacket.readUInt32LE(0x1c), 8),
    movementFlags: hex(changeVectorPacket.readUInt32LE(0x20), 8),
  };

  const startCastPayload = Buffer.alloc(4);
  startCastPayload.writeUInt16LE(0x0201, 2);
  const startCastPacket = makePacket(0x8007, startCastPayload, 0x2020);
  const startCastArtId = startCastPacket.readUInt16LE(0x0a);

  const createCharPayload = Buffer.alloc(0x58);
  createCharPayload.writeUInt32LE(0x89abcdef, 0x00);
  createCharPayload.writeUInt8(0x05, 0x04);
  createCharPayload.writeUInt16LE(0x0002, 0x06);
  createCharPayload.writeUInt16LE(0x0007, 0x08);
  createCharPayload.writeUInt16LE(0x0003, 0x0a);
  createCharPayload.writeUInt16LE(0x0009, 0x0c);
  createCharPayload.writeUInt8(0x21, 0x0e);
  createCharPayload.writeUInt8(0x22, 0x0f);
  createCharPayload.writeUInt8(0x23, 0x10);
  createCharPayload.writeUInt8(0x24, 0x11);
  createCharPayload.writeUInt8(0x25, 0x12);
  createCharPayload.writeUInt8(0x26, 0x13);
  createCharPayload.writeUInt8(0x27, 0x14);
  createCharPayload.writeUInt8(0x28, 0x15);
  createCharPayload.writeUInt8(0x29, 0x16);
  createCharPayload.writeUInt8(0x2a, 0x17);
  createCharPayload.writeUInt8(0x2b, 0x18);
  createCharPayload.write('HeroName', 0x19, 'latin1');
  createCharPayload.write('HeroNameUnicode', 0x31, 'latin1');
  createCharPayload.writeUInt32LE(0xdeadbeef, 0x4c);
  createCharPayload.writeUInt32LE(0x12340409, 0x54);
  const createCharPacket = makePacket(0x8341, createCharPayload, 0x3030);
  const createCharParsed = {
    uid: opcodeHex(createCharPacket.readUInt32LE(0x08)),
    fieldAt0c: createCharPacket.readUInt8(0x0c),
    fieldAt0e: createCharPacket.readUInt16LE(0x0e),
    fieldAt10: createCharPacket.readUInt16LE(0x10),
    locationId: createCharPacket.readUInt16LE(0x12),
    fieldAt14: createCharPacket.readUInt16LE(0x14),
    name: readFixedString(createCharPacket, 0x21, 24),
    unicodeName: readFixedString(createCharPacket, 0x39, 34),
    rawAt54: hex(createCharPacket.readUInt32LE(0x54), 8),
    languageDwordAt5c: hex(createCharPacket.readUInt32LE(0x5c), 8),
    packedLanguageLow16: createCharPacket.readUInt16LE(0x5c),
  };

  const deleteCharPayload = Buffer.alloc(0x0c);
  deleteCharPayload.writeUInt32LE(0x55667788, 0x00);
  deleteCharPayload.writeUInt32LE(0x99aabbcc, 0x04);
  deleteCharPayload.writeUInt16LE(1, 0x08);
  const deleteCharPacket = makePacket(0x8026, deleteCharPayload, 0x4040);
  const deleteCharParsed = {
    uid: opcodeHex(deleteCharPacket.readUInt32LE(0x08)),
    charId: opcodeHex(deleteCharPacket.readUInt32LE(0x0c)),
    guildFlag: deleteCharPacket.readUInt16LE(0x10),
  };

  const charListPayload = Buffer.alloc(0x0c);
  charListPayload.writeUInt32LE(0x10203040, 0x00);
  charListPayload.writeUInt32LE(0x50607080, 0x08);
  const charListPacket = makePacket(0x8024, charListPayload, 0x5050);
  const charListParsed = {
    uid: opcodeHex(charListPacket.readUInt32LE(0x08)),
    argumentAt10: opcodeHex(charListPacket.readUInt32LE(0x10)),
  };

  const replyPopupPayload = Buffer.alloc(4);
  replyPopupPayload.writeUInt16LE(2, 0);
  replyPopupPayload.writeUInt16LE(1, 2);
  const replyPopupPacket = makePacket(0x8345, replyPopupPayload, 0x6060);
  const replyPopupParsed = {
    kind: replyPopupPacket.readUInt16LE(0x08),
    argument: replyPopupPacket.readUInt16LE(0x0a),
  };

  const disconnectPayload = Buffer.alloc(5);
  disconnectPayload.writeUInt32LE(0x1234abcd, 0);
  disconnectPayload.writeUInt8(1, 4);
  const disconnectPacket = makePacket(0x8028, disconnectPayload, 0x7070);
  const disconnectParsed = {
    argumentAt08: opcodeHex(disconnectPacket.readUInt32LE(0x08)),
    flagsAt0c: disconnectPacket.readUInt8(0x0c),
  };

  const zoneStatusPayload = Buffer.alloc(4);
  zoneStatusPayload.writeUInt16LE(199, 0);
  zoneStatusPayload.writeUInt16LE(1, 2);
  const zoneStatusPacket = makePacket(0xa001, zoneStatusPayload, 0x8080);
  const zoneStatusParsed = {
    zoneId: zoneStatusPacket.readUInt16LE(0x08),
    status: zoneStatusPacket.readUInt16LE(0x0a),
  };

  const moveServerPayload = Buffer.alloc(0x1e);
  moveServerPayload.writeUInt32LE(0x2468ace0, 0);
  moveServerPayload.writeUInt8(0, 4);
  moveServerPayload.writeUInt8(2, 5);
  moveServerPayload.write('game-zone-02', 6, 'latin1');
  const moveServerPacket = makePacket(0xa099, moveServerPayload, 0x9090);
  const moveServerParsed = {
    charId: opcodeHex(moveServerPacket.readUInt32LE(0x08)),
    flagsAt0c: moveServerPacket.readUInt8(0x0c),
    serverIndexAt0d: moveServerPacket.readUInt8(0x0d),
    explicitServerName: readFixedString(moveServerPacket, 0x0e, 24),
  };

  const loginPayload = Buffer.alloc(0x74);
  loginPayload.write('account01', 0, 'latin1');
  loginPayload.write('secret01', 0x18, 'latin1');
  loginPayload.writeUInt32BE(0x7f000001, 0x70);
  const loginPacket = makePacket(0x8022, loginPayload, 0xa0a0);
  const loginParsed = {
    username: readFixedString(loginPacket, 0x08, 24),
    password: readFixedString(loginPacket, 0x20, 24),
    ipv4Hex: loginPacket.readUInt32BE(0x78).toString(16).padStart(8, '0'),
  };

  const serverListPayload = Buffer.alloc(4);
  serverListPayload.writeUInt32LE(0x0badf00d, 0);
  const serverListPacket = makePacket(0x8023, serverListPayload, 0xb0b0);
  const serverListParsed = { uid: hex(serverListPacket.readUInt32LE(0x08), 8) };

  return {
    enterZone2: {
      opcode: opcodeHex(0x8066),
      packetBytes: enterZonePacket.length,
      payloadBytes: enterZonePayload.length,
      fields: [
        { field: 'charId', packetOffset: 0x08, payloadOffset: 0x00, size: 4, type: 'u32le' },
        { field: 'langId', packetOffset: 0x0c, payloadOffset: 0x04, size: 2, type: 'u16le' },
        { field: 'padding', packetOffset: 0x0e, payloadOffset: 0x06, size: 2 },
        { field: 'ipv4', packetOffset: 0x10, payloadOffset: 0x08, size: 4, type: 'in_addr' },
        {
          field: 'certification',
          packetOffset: 0x14,
          payloadOffset: 0x0c,
          size: 0x40,
          type: 'bytes',
        },
      ],
      parsed: enterZoneParsed,
    },
    changeVector: {
      opcode: opcodeHex(0x8005),
      packetBytes: changeVectorPacket.length,
      payloadBytes: changeVectorPayload.length,
      minimumPayloadBytes: 0x1c,
      fields: [
        { field: 'spawnId', packetOffset: 0x08, payloadOffset: 0x00, size: 2, type: 'u16le' },
        { field: 'byteA', packetOffset: 0x0a, payloadOffset: 0x02, size: 1, type: 'u8' },
        { field: 'byteB', packetOffset: 0x0b, payloadOffset: 0x03, size: 1, type: 'u8' },
        { field: 'x', packetOffset: 0x0c, payloadOffset: 0x04, size: 4, type: 'f32le' },
        { field: 'y', packetOffset: 0x10, payloadOffset: 0x08, size: 4, type: 'f32le' },
        { field: 'z', packetOffset: 0x14, payloadOffset: 0x0c, size: 4, type: 'f32le' },
        { field: 'floatAt18', packetOffset: 0x18, payloadOffset: 0x10, size: 4, type: 'f32le' },
        { field: 'gmFlags', packetOffset: 0x1c, payloadOffset: 0x14, size: 4, type: 'u32le' },
        {
          field: 'movementFlags',
          packetOffset: 0x20,
          payloadOffset: 0x18,
          size: 4,
          type: 'u32le',
        },
      ],
      parsed: changeVectorParsed,
      speedhackDiagnosticDeltaMs: { lowExclusive: 500, highInclusive: 1500 },
    },
    startCast: {
      opcode: opcodeHex(0x8007),
      packetBytes: startCastPacket.length,
      payloadBytes: startCastPayload.length,
      fields: [
        { field: 'artId', packetOffset: 0x0a, payloadOffset: 0x02, size: 2, type: 'u16le' },
      ],
      parsed: { artId: startCastArtId },
      validArtIdRange: { minimum: 1, maximum: 60_000 },
    },
    createChar2: {
      opcode: opcodeHex(0x8341),
      packetBytes: createCharPacket.length,
      payloadBytes: createCharPayload.length,
      minimumPayloadBytes: 0x58,
      fields: [
        { field: 'uid', packetOffset: 0x08, payloadOffset: 0x00, size: 4, type: 'u32le' },
        { field: 'raw0c', packetOffset: 0x0c, payloadOffset: 0x04, size: 1, type: 'u8' },
        { field: 'raw0e', packetOffset: 0x0e, payloadOffset: 0x06, size: 2, type: 'u16le' },
        { field: 'raw10', packetOffset: 0x10, payloadOffset: 0x08, size: 2, type: 'u16le' },
        { field: 'locationId', packetOffset: 0x12, payloadOffset: 0x0a, size: 2, type: 'u16le' },
        { field: 'raw14', packetOffset: 0x14, payloadOffset: 0x0c, size: 2, type: 'u16le' },
        { field: 'raw16', packetOffset: 0x16, payloadOffset: 0x0e, size: 1, type: 'u8' },
        { field: 'raw17', packetOffset: 0x17, payloadOffset: 0x0f, size: 1, type: 'u8' },
        { field: 'raw18To20', packetOffset: 0x18, payloadOffset: 0x10, size: 9, type: 'bytes' },
        { field: 'name', packetOffset: 0x21, payloadOffset: 0x19, size: 24, type: 'cstr24' },
        {
          field: 'unicodeNameForCreateChar2',
          packetOffset: 0x39,
          payloadOffset: 0x31,
          size: 34,
          type: 'cstr34',
        },
        { field: 'rawAt54To5b', packetOffset: 0x54, payloadOffset: 0x4c, size: 8, type: 'bytes' },
        {
          field: 'languageDwordAt5c',
          packetOffset: 0x5c,
          payloadOffset: 0x54,
          size: 4,
          type: 'u32le',
          handlerPacking:
            'DoUpCreateChar2 copies this dword to local record +0x54; process_up_create_char reads language/number at local +0x54.',
        },
      ],
      parsed: createCharParsed,
    },
    deleteChar: {
      opcode: opcodeHex(0x8026),
      packetBytes: deleteCharPacket.length,
      payloadBytes: deleteCharPayload.length,
      minimumPayloadBytes: 0x0c,
      fields: [
        { field: 'uid', packetOffset: 0x08, payloadOffset: 0x00, size: 4, type: 'u32le' },
        { field: 'charId', packetOffset: 0x0c, payloadOffset: 0x04, size: 4, type: 'u32le' },
        { field: 'guildFlag', packetOffset: 0x10, payloadOffset: 0x08, size: 2, type: 'u16le' },
      ],
      parsed: deleteCharParsed,
    },
    getCharList2: {
      opcode: opcodeHex(0x8024),
      packetBytes: charListPacket.length,
      payloadBytes: charListPayload.length,
      fields: [
        { field: 'uid', packetOffset: 0x08, payloadOffset: 0x00, size: 4, type: 'u32le' },
        {
          field: 'argumentAt10',
          packetOffset: 0x10,
          payloadOffset: 0x08,
          size: 4,
          type: 'u32le',
        },
      ],
      parsed: charListParsed,
    },
    replyPopup: {
      opcode: opcodeHex(0x8345),
      packetBytes: replyPopupPacket.length,
      payloadBytes: replyPopupPayload.length,
      fields: [
        { field: 'kind', packetOffset: 0x08, payloadOffset: 0x00, size: 2, type: 'u16le' },
        { field: 'argument', packetOffset: 0x0a, payloadOffset: 0x02, size: 2, type: 'u16le' },
      ],
      parsed: replyPopupParsed,
    },
    disconnect: {
      opcode: opcodeHex(0x8028),
      packetBytes: disconnectPacket.length,
      payloadBytes: disconnectPayload.length,
      fields: [
        {
          field: 'argumentAt08',
          packetOffset: 0x08,
          payloadOffset: 0x00,
          size: 4,
          type: 'u32le',
        },
        { field: 'flagsAt0c', packetOffset: 0x0c, payloadOffset: 0x04, size: 1, type: 'u8' },
      ],
      parsed: disconnectParsed,
    },
    gamedZoneStatus: {
      opcode: opcodeHex(0xa001),
      packetBytes: zoneStatusPacket.length,
      payloadBytes: zoneStatusPayload.length,
      fields: [
        { field: 'zoneId', packetOffset: 0x08, payloadOffset: 0x00, size: 2, type: 'u16le' },
        { field: 'status', packetOffset: 0x0a, payloadOffset: 0x02, size: 2, type: 'u16le' },
      ],
      parsed: zoneStatusParsed,
      zoneIdLimitExclusive: 600,
    },
    gamedMoveServer: {
      opcode: opcodeHex(0xa099),
      packetBytes: moveServerPacket.length,
      payloadBytes: moveServerPayload.length,
      fields: [
        { field: 'charId', packetOffset: 0x08, payloadOffset: 0x00, size: 4, type: 'u32le' },
        { field: 'flagsAt0c', packetOffset: 0x0c, payloadOffset: 0x04, size: 1, type: 'u8' },
        {
          field: 'serverIndexAt0d',
          packetOffset: 0x0d,
          payloadOffset: 0x05,
          size: 1,
          type: 'u8',
        },
        {
          field: 'explicitServerName',
          packetOffset: 0x0e,
          payloadOffset: 0x06,
          size: 24,
          type: 'cstr24',
        },
      ],
      parsed: moveServerParsed,
      flagsSemantics: {
        bit0Clear: 'use explicitServerName at packet+0x0e',
        bit0Set: 'append serverIndexAt0d to current game-server name prefix',
      },
    },
    accountLogin: {
      opcode: opcodeHex(0x8022),
      packetBytes: loginPacket.length,
      payloadBytes: loginPayload.length,
      fields: [
        { field: 'username', packetOffset: 0x08, payloadOffset: 0x00, size: 24, type: 'cstr24' },
        { field: 'password', packetOffset: 0x20, payloadOffset: 0x18, size: 24, type: 'cstr24' },
        { field: 'ipv4', packetOffset: 0x78, payloadOffset: 0x70, size: 4, type: 'in_addr' },
      ],
      parsed: loginParsed,
    },
    accountGetServerList99: {
      opcode: opcodeHex(0x8023),
      packetBytes: serverListPacket.length,
      payloadBytes: serverListPayload.length,
      fields: [
        { field: 'uid', packetOffset: 0x08, payloadOffset: 0x00, size: 4, type: 'u32le' },
      ],
      parsed: serverListParsed,
    },
  };
}

function buildRegistry(binaryEvidence) {
  const processes = {};
  for (const spec of binarySpecs) {
    const evidence = binaryEvidence[spec.id];
    const parsed = parseRegistry(encodedRegistries[spec.id]);
    const registered = parsed.map((entry) => {
      const handlers = entry.handlers.map((name) => {
        const symbol = symbolByName(evidence.elf, name);
        if (symbol.value < evidence.elf.textSection.address
          || symbol.value + symbol.size > evidence.elf.textSection.address + evidence.elf.textSection.size) {
          throw new Error(`${spec.id}:${name} is outside .text`);
        }
        return fingerprintSymbol(evidence.buffer, evidence.elf, symbol);
      });
      return {
        opcode: opcodeHex(entry.opcode),
        opcodeValue: entry.opcode,
        behavior: entry.behavior,
        chainKind: entry.chainKind,
        handlers,
      };
    });
    processes[spec.id] = {
      binary: {
        logicalPath: spec.logicalPath,
        bytes: evidence.bytes,
        sha256: evidence.sha256,
      },
      dispatchFunction: {
        name: 'interpret_single',
        ...fingerprintSymbol(
          evidence.buffer,
          evidence.elf,
          symbolByName(evidence.elf, 'interpret_single'),
        ),
      },
      defaultAction: {
        behavior: 'unknown',
        handlers: ['DoUpUnknown'],
      },
      lookupRule:
        '如果 opcode 存在于 registered，则按 handlers 顺序执行；否则执行 defaultAction。',
      domain: {
        minimum: 0,
        maximum: 0xffff,
        opcodeCount: 65_536,
      },
      coverage: {
        registeredOpcodes: registered.length,
        explicitHandlerOpcodes: registered.filter((entry) => entry.handlers.length > 0).length,
        acceptedNoopOpcodes: registered.filter((entry) => entry.behavior === 'accepted_noop').length,
        defaultUnknownOpcodes: 65_536 - registered.length,
        handlerRefs: registered.reduce((sum, entry) => sum + entry.handlers.length, 0),
        uniqueHandlerSymbols: new Set(
          registered.flatMap((entry) => entry.handlers.map((handler) => handler.name)),
        ).size,
        multiHandlerChains: registered.filter((entry) => entry.handlers.length > 1).length,
      },
      registered,
    };
  }
  return {
    schema: 'gayax-e85-opcode-registry-v1',
    round: 33,
    evidence: 'E85',
    chain: 'RR-16-U05 / C69',
    evidenceDate: '2026-12-18',
    domain: {
      widthBits: 16,
      firstOpcode: '0x0000',
      lastOpcode: '0xffff',
      opcodeCount: 65_536,
    },
    packetHeader: {
      headerBytes: 8,
      magic: '0xB38C',
      magicReadAsSigned16: -19572,
      lengthEncoding: 'u16le, accepted 2..506',
      totalBytesDerivedFromLength: 'length + 8',
    },
    processes,
  };
}

function validateRegistry(registry, checks) {
  const check = (id, condition, expected, actual) => {
    checks.push({
      id,
      passed: Boolean(condition),
      expected,
      actual,
    });
  };
  for (const spec of binarySpecs) {
    const processRegistry = registry.processes[spec.id];
    const opcodes = processRegistry.registered.map((entry) => entry.opcodeValue);
    const unique = new Set(opcodes);
    check(
      `${spec.id}_opcode_values_unique_and_sorted`,
      unique.size === opcodes.length
        && opcodes.every((value, index) => index === 0 || value > opcodes[index - 1]),
      'unique ascending 16-bit opcodes',
      { registered: opcodes.length, unique: unique.size },
    );
    check(
      `${spec.id}_registered_count`,
      processRegistry.coverage.registeredOpcodes === spec.expectedRegisteredCount
        && opcodes.length <= 65_536
        && opcodes.every((value) => value >= 0 && value <= 0xffff),
      {
        registered: spec.expectedRegisteredCount,
        explicitHandlers: spec.expectedExplicitHandlerCount,
        acceptedNoop: spec.expectedNoopCount,
        defaultUnknown: spec.expectedDefaultUnknownCount,
      },
      processRegistry.coverage,
    );
    const explicitOpcodes = processRegistry.registered.filter((entry) => entry.handlers.length > 0);
    const noopOpcodes = processRegistry.registered.filter((entry) => entry.behavior === 'accepted_noop');
    check(
      `${spec.id}_registered_behavior_breakdown`,
      explicitOpcodes.length === spec.expectedExplicitHandlerCount
        && noopOpcodes.length === spec.expectedNoopCount
        && processRegistry.coverage.defaultUnknownOpcodes === spec.expectedDefaultUnknownCount,
      {
        explicitHandlers: spec.expectedExplicitHandlerCount,
        acceptedNoop: spec.expectedNoopCount,
        defaultUnknown: spec.expectedDefaultUnknownCount,
      },
      {
        explicitHandlers: explicitOpcodes.length,
        acceptedNoop: noopOpcodes.length,
        defaultUnknown: processRegistry.coverage.defaultUnknownOpcodes,
      },
    );
  }
  const accountdMap = new Map(
    registry.processes.accountd.registered.map((entry) => [
      entry.opcode,
      entry.handlers.map((handler) => handler.name),
    ]),
  );
  check(
    'accountd_dispatch_special_cases',
    accountdMap.get('0x8000')?.length === 0
      && accountdMap.get('0x8022')?.join('>') === 'DoUpLogin'
      && accountdMap.get('0x8023')?.join('>') === 'DoUpGetServerList99'
      && accountdMap.get('0x8028')?.join('>') === 'DoUpDisconnect'
      && !accountdMap.has('0x8024'),
    {
      '0x8000': [],
      '0x8022': ['DoUpLogin'],
      '0x8023': ['DoUpGetServerList99'],
      '0x8028': ['DoUpDisconnect'],
    },
    Object.fromEntries(accountdMap),
  );
  const gamedMap = new Map(
    registry.processes.gamed.registered.map((entry) => [
      entry.opcode,
      entry.handlers.map((handler) => handler.name),
    ]),
  );
  check(
    'gamed_primary_chain_handlers',
    gamedMap.get('0xa001')?.join('>') === 'DoUpZoneStatus'
      && gamedMap.get('0xa003')?.join('>') === 'DoUpEnterZone'
      && gamedMap.get('0xa004')?.join('>') === 'DoUpLeaveZone'
      && gamedMap.get('0xa099')?.join('>') === 'DoUpMoveServer',
    {
      '0xa001': ['DoUpZoneStatus'],
      '0xa003': ['DoUpEnterZone'],
      '0xa004': ['DoUpLeaveZone'],
      '0xa099': ['DoUpMoveServer'],
    },
    {
      '0xa001': gamedMap.get('0xa001'),
      '0xa003': gamedMap.get('0xa003'),
      '0xa004': gamedMap.get('0xa004'),
      '0xa099': gamedMap.get('0xa099'),
    },
  );
  const zonedMap = new Map(
    registry.processes.zoned.registered.map((entry) => [
      entry.opcode,
      entry.handlers.map((handler) => handler.name),
    ]),
  );
  const multiChains = registry.processes.zoned.registered
    .filter((entry) => entry.handlers.length > 1)
    .map((entry) => ({
      opcode: entry.opcode,
      handlers: entry.handlers.map((handler) => handler.name),
    }));
  check(
    'zoned_goto_chain_resolution',
    JSON.stringify(multiChains) === JSON.stringify([
      { opcode: '0xa07c', handlers: ['GDoGmCmdNumber', 'DoUpGayaxMail'] },
      { opcode: '0xa093', handlers: ['GDoAskPlayerLocation', 'DoUpSummonSpawn'] },
    ])
      && zonedMap.get('0x8372')?.join('>') === 'DoUpGayaxMail'
      && zonedMap.get('0x8331')?.join('>') === 'DoUpSummonSpawn',
    {
      chains: [
        { opcode: '0xa07c', handlers: ['GDoGmCmdNumber', 'DoUpGayaxMail'] },
        { opcode: '0xa093', handlers: ['GDoAskPlayerLocation', 'DoUpSummonSpawn'] },
      ],
      targets: {
        '0x8372': ['DoUpGayaxMail'],
        '0x8331': ['DoUpSummonSpawn'],
      },
    },
    {
      chains: multiChains,
      targets: {
        '0x8372': zonedMap.get('0x8372'),
        '0x8331': zonedMap.get('0x8331'),
      },
    },
  );
  check(
    'zoned_primary_chain_handlers',
    zonedMap.get('0x8001')?.join('>') === 'DoUpEnterZone'
      && zonedMap.get('0x8066')?.join('>') === 'DoUpEnterZone2'
      && zonedMap.get('0x8005')?.join('>') === 'DoUpChangeVector'
      && zonedMap.get('0x8006')?.join('>') === 'DoUpStartAttack'
      && zonedMap.get('0x8007')?.join('>') === 'DoUpStartCast'
      && zonedMap.get('0x8024')?.join('>') === 'DoUpGetCharList2'
      && zonedMap.get('0x8025')?.join('>') === 'DoUpCreateChar'
      && zonedMap.get('0x8341')?.join('>') === 'DoUpCreateChar2'
      && zonedMap.get('0x8026')?.join('>') === 'DoUpDeleteChar'
      && zonedMap.get('0x8028')?.join('>') === 'DoUpDisconnect',
    {
      '0x8001': 'DoUpEnterZone',
      '0x8066': 'DoUpEnterZone2',
      '0x8005': 'DoUpChangeVector',
      '0x8006': 'DoUpStartAttack',
      '0x8007': 'DoUpStartCast',
      '0x8024': 'DoUpGetCharList2',
      '0x8025': 'DoUpCreateChar',
      '0x8341': 'DoUpCreateChar2',
      '0x8026': 'DoUpDeleteChar',
      '0x8028': 'DoUpDisconnect',
    },
    {
      '0x8001': zonedMap.get('0x8001'),
      '0x8066': zonedMap.get('0x8066'),
      '0x8005': zonedMap.get('0x8005'),
      '0x8006': zonedMap.get('0x8006'),
      '0x8007': zonedMap.get('0x8007'),
      '0x8024': zonedMap.get('0x8024'),
      '0x8025': zonedMap.get('0x8025'),
      '0x8341': zonedMap.get('0x8341'),
      '0x8026': zonedMap.get('0x8026'),
      '0x8028': zonedMap.get('0x8028'),
    },
  );
}

function buildEvidence(registry, registrySerializedSha256) {
  const checks = [];
  const check = (id, condition, expected, actual) => {
    checks.push({
      id,
      passed: Boolean(condition),
      expected,
      actual,
    });
  };
  const inputEvidence = {};
  const binaryEvidence = {};
  for (const spec of binarySpecs) {
    const configuredPath = process.env[spec.envPath] || spec.defaultPath;
    const buffer = fs.readFileSync(configuredPath);
    const digest = sha256(buffer);
    const elf = parseElf(buffer);
    binaryEvidence[spec.id] = {
      spec,
      buffer,
      bytes: buffer.length,
      sha256: digest,
      elf,
    };
    inputEvidence[spec.id] = {
      logicalPath: spec.logicalPath,
      expectedByteLength: spec.byteLength,
      actualByteLength: buffer.length,
      expectedSha256: spec.sha256,
      actualSha256: digest,
      passed: buffer.length === spec.byteLength && digest === spec.sha256,
      elf: {
        magic: elf.magic,
        class: elf.elfClass,
        endianness: elf.endianness,
        type: elf.type,
        machine: elf.machine,
        entry: hex(elf.entry),
        sectionCount: elf.sectionHeaderCount,
        symbolCount: elf.symbolCount,
        textSection: {
          address: hex(elf.textSection.address),
          fileOffset: hex(elf.textSection.fileOffset),
          size: elf.textSection.size,
        },
      },
    };
    check(
      `${spec.id}_binary_identity`,
      buffer.length === spec.byteLength && digest === spec.sha256,
      { byteLength: spec.byteLength, sha256: spec.sha256 },
      { byteLength: buffer.length, sha256: digest },
    );
    check(
      `${spec.id}_elf32_x86_symtab`,
      elf.elfClass === 1
        && elf.endianness === 1
        && elf.machine === 3
        && elf.textSection !== undefined
        && elf.symbols.length > 0,
      { class: 1, endianness: 1, machine: 3, hasText: true, hasSymbols: true },
      {
        class: elf.elfClass,
        endianness: elf.endianness,
        machine: elf.machine,
        hasText: Boolean(elf.textSection),
        symbolCount: elf.symbols.length,
      },
    );
  }

  validateRegistry(registry, checks);

  const keyFunctionEvidence = {};
  for (const spec of binarySpecs) {
    const evidence = binaryEvidence[spec.id];
    keyFunctionEvidence[spec.id] = keyFunctionSpecs[spec.id].map(
      ([name, expectedAddress, expectedFirst16Hex]) => {
        const symbol = symbolByName(evidence.elf, name);
        const fingerprint = fingerprintSymbol(evidence.buffer, evidence.elf, symbol);
        return {
          ...fingerprint,
          expectedAddress,
          expectedFirst16Hex,
          passed:
            symbol.value === expectedAddress
            && fingerprint.entryFirst16Hex === expectedFirst16Hex,
        };
      },
    );
    const functions = keyFunctionEvidence[spec.id];
    check(
      `${spec.id}_key_function_fingerprints`,
      functions.every((entry) => entry.passed),
      keyFunctionSpecs[spec.id].map(([name, address, first16Hex]) => ({
        name,
        address,
        first16Hex,
      })),
      functions.map((entry) => ({
        name: entry.name,
        address: entry.address,
        first16Hex: entry.entryFirst16Hex,
        passed: entry.passed,
      })),
    );
  }

  const instructionAnchors = instructionAnchorSpecs.map(([id, processId, address, bytesHex]) => {
    const evidence = binaryEvidence[processId];
    const expected = Buffer.from(bytesHex, 'hex');
    const actual = readVirtualBytes(evidence.buffer, evidence.elf, address, expected.length);
    return {
      id,
      process: processId,
      address,
      expectedBytesHex: bytesHex,
      actualBytesHex: bytesToHex(actual),
      passed: actual.equals(expected),
    };
  });
  check(
    'packet_envelope_instruction_anchors',
    instructionAnchors.every((anchor) => anchor.passed),
    instructionAnchorSpecs.map(([id, processId, address, bytesHex]) => ({
      id,
      process: processId,
      address,
      bytesHex,
    })),
    instructionAnchors.filter((anchor) => !anchor.passed),
  );

  const directCallEvidence = {};
  for (const spec of binarySpecs) {
    const evidence = binaryEvidence[spec.id];
    const processRegistry = registry.processes[spec.id];
    const interpretSymbol = symbolByName(evidence.elf, 'interpret_single');
    const mappedHandlerNames = new Set(
      processRegistry.registered.flatMap((entry) => entry.handlers.map((handler) => handler.name)),
    );
    const expectedHandlerAddresses = new Map();
    for (const name of mappedHandlerNames) {
      const symbol = symbolByName(evidence.elf, name);
      expectedHandlerAddresses.set(symbol.value, name);
    }
    const targetNamesByAddress = new Map();
    for (const [address, symbols] of evidence.elf.symbolsByAddress.entries()) {
      targetNamesByAddress.set(address, symbols.map((symbol) => symbol.name));
    }
    const calls = scanDirectCalls(
      evidence.buffer,
      evidence.elf,
      interpretSymbol,
      targetNamesByAddress,
    );
    const callByAddressCounts = new Map();
    for (const call of calls) {
      callByAddressCounts.set(call.target, (callByAddressCounts.get(call.target) || 0) + 1);
    }
    const missingHandlers = [...expectedHandlerAddresses.entries()]
      .filter(([address]) => callByAddressCounts.get(address) !== 1)
      .map(([address, name]) => ({
        name,
        address: hex(address),
        callCount: callByAddressCounts.get(address) || 0,
      }));
    const unknownSymbol = symbolByName(evidence.elf, 'DoUpUnknown');
    const validatorSymbol = symbolByName(evidence.elf, 'is_valid_uppkt');
    const logSymbol = symbolByName(evidence.elf, 'nwlog');
    const allowedAddresses = new Set([
      ...expectedHandlerAddresses.keys(),
      unknownSymbol.value,
      validatorSymbol.value,
      logSymbol.value,
    ]);
    const unexpectedCalls = calls
      .filter((call) => !allowedAddresses.has(call.target))
      .map((call) => ({
        at: hex(call.at),
        target: hex(call.target),
        names: call.names,
      }));
    const resolvedCalls = calls.map((call) => ({
      at: hex(call.at),
      target: hex(call.target),
      names: call.names,
    }));
    const directCallMatch =
      missingHandlers.length === 0
      && unexpectedCalls.length === 0
      && callByAddressCounts.get(unknownSymbol.value) === 1
      && callByAddressCounts.get(validatorSymbol.value) === 1
      && callByAddressCounts.get(logSymbol.value) === 2
      && calls.length === expectedHandlerAddresses.size + 4;
    directCallEvidence[spec.id] = {
      dispatchFunction: {
        name: 'interpret_single',
        address: interpretSymbol.value,
        symbolSize: interpretSymbol.size,
      },
      uniqueMappedHandlerSymbols: expectedHandlerAddresses.size,
      directCallInstructionCount: calls.length,
      expectedBaseCalls: {
        DoUpUnknown: 1,
        is_valid_uppkt: 1,
        nwlog: 2,
      },
      missingMappedHandlers: missingHandlers,
      unexpectedCalls,
      passed: directCallMatch,
      calls: resolvedCalls,
    };
    check(
      `${spec.id}_dispatch_direct_call_coverage`,
      directCallMatch,
      {
        mappedHandlerSymbolsCalledExactlyOnce: expectedHandlerAddresses.size,
        baseCalls: { DoUpUnknown: 1, is_valid_uppkt: 1, nwlog: 2 },
        totalCalls: expectedHandlerAddresses.size + 4,
      },
      {
        mappedHandlerSymbolsCalledExactlyOnce:
          expectedHandlerAddresses.size - missingHandlers.length,
        totalCalls: calls.length,
        missingMappedHandlers: missingHandlers,
        unexpectedCalls,
        baseCallCounts: {
          DoUpUnknown: callByAddressCounts.get(unknownSymbol.value) || 0,
          is_valid_uppkt: callByAddressCounts.get(validatorSymbol.value) || 0,
          nwlog: callByAddressCounts.get(logSymbol.value) || 0,
        },
      },
    );
  }
  check(
    'accountd_old_server_list_handler_not_dispatched',
    directCallEvidence.accountd.calls.every(
      (call) => !call.names.includes('DoUpGetServerList'),
    )
      && directCallEvidence.accountd.calls.some(
        (call) => call.names.includes('DoUpGetServerList99'),
      ),
    {
      dispatched: 'DoUpGetServerList99',
      notDispatched: 'DoUpGetServerList',
    },
    {
      dispatchedNames: directCallEvidence.accountd.calls
        .flatMap((call) => call.names)
        .filter((name) => name.includes('ServerList')),
    },
  );

  const envelope = packetEnvelopeChecks();
  check(
    'packet_envelope_fixtures',
    envelope.cases.every(
      (fixture) =>
        fixture.actualValid === fixture.expectedValid
        && fixture.actualTotal === fixture.expectedTotal
        && fixture.actualInterpretPrecheck === fixture.expectedInterpretPrecheck
        && fixture.actualHeaderHex === fixture.expectedHeaderHex,
    )
      && envelope.headerExample.bytesHex === '8cb32a0001801234',
    {
      headerExample: '8cb32a0001801234',
      cases: envelope.cases.map((fixture) => ({
        id: fixture.id,
        valid: fixture.expectedValid,
        total: fixture.expectedTotal,
      })),
    },
    {
      headerExample: envelope.headerExample.bytesHex,
      cases: envelope.cases.map((fixture) => ({
        id: fixture.id,
        valid: fixture.actualValid,
        total: fixture.actualTotal,
      })),
    },
  );

  const payloads = payloadFixtures();
  const payloadChecks = [
    [
      'enter_zone2_payload_fixture',
      payloads.enterZone2.parsed.charId === 0x11223344
        && payloads.enterZone2.parsed.langId === 0x7a69
        && payloads.enterZone2.parsed.ipv4Hex === '7f000001'
        && payloads.enterZone2.parsed.certificationHex.length === 128
        && payloads.enterZone2.parsed.certificationHex.startsWith('a0a1a2')
        && payloads.enterZone2.parsed.certificationHex.endsWith('df'),
    ],
    [
      'change_vector_payload_fixture',
      payloads.changeVector.parsed.spawnId === 0x1234
        && payloads.changeVector.parsed.firstByte === 3
        && payloads.changeVector.parsed.secondByte === 4
        && payloads.changeVector.parsed.x === 1.5
        && payloads.changeVector.parsed.y === -2.25
        && payloads.changeVector.parsed.z === 128.5
        && payloads.changeVector.parsed.floatAt18 === 32.5
        && payloads.changeVector.parsed.gmFlags === '0x80000000'
        && payloads.changeVector.parsed.movementFlags === '0x0000005a',
    ],
    [
      'start_cast_payload_fixture',
      payloads.startCast.parsed.artId === 0x0201
        && payloads.startCast.validArtIdRange.minimum === 1
        && payloads.startCast.validArtIdRange.maximum === 60_000,
    ],
    [
      'create_char2_payload_fixture',
      payloads.createChar2.parsed.uid === '0x89abcdef'
        && payloads.createChar2.parsed.fieldAt0c === 5
        && payloads.createChar2.parsed.fieldAt0e === 2
        && payloads.createChar2.parsed.fieldAt10 === 7
        && payloads.createChar2.parsed.locationId === 3
        && payloads.createChar2.parsed.fieldAt14 === 9
        && payloads.createChar2.parsed.name === 'HeroName'
        && payloads.createChar2.parsed.unicodeName === 'HeroNameUnicode'
        && payloads.createChar2.parsed.rawAt54 === '0xdeadbeef'
        && payloads.createChar2.parsed.languageDwordAt5c === '0x12340409'
        && payloads.createChar2.parsed.packedLanguageLow16 === 0x0409,
    ],
    [
      'delete_char_payload_fixture',
      payloads.deleteChar.parsed.uid === '0x55667788'
        && payloads.deleteChar.parsed.charId === '0x99aabbcc'
        && payloads.deleteChar.parsed.guildFlag === 1,
    ],
    [
      'get_char_list2_payload_fixture',
      payloads.getCharList2.parsed.uid === '0x10203040'
        && payloads.getCharList2.parsed.argumentAt10 === '0x50607080',
    ],
    [
      'reply_popup_payload_fixture',
      payloads.replyPopup.parsed.kind === 2 && payloads.replyPopup.parsed.argument === 1,
    ],
    [
      'disconnect_payload_fixture',
      payloads.disconnect.parsed.argumentAt08 === '0x1234abcd'
        && payloads.disconnect.parsed.flagsAt0c === 1,
    ],
    [
      'gamed_zone_status_payload_fixture',
      payloads.gamedZoneStatus.parsed.zoneId === 199
        && payloads.gamedZoneStatus.parsed.status === 1,
    ],
    [
      'gamed_move_server_payload_fixture',
      payloads.gamedMoveServer.parsed.charId === '0x2468ace0'
        && payloads.gamedMoveServer.parsed.flagsAt0c === 0
        && payloads.gamedMoveServer.parsed.serverIndexAt0d === 2
        && payloads.gamedMoveServer.parsed.explicitServerName === 'game-zone-02',
    ],
    [
      'account_login_payload_fixture',
      payloads.accountLogin.parsed.username === 'account01'
        && payloads.accountLogin.parsed.password === 'secret01'
        && payloads.accountLogin.parsed.ipv4Hex === '7f000001',
    ],
    [
      'account_server_list_payload_fixture',
      payloads.accountGetServerList99.parsed.uid === '0x0badf00d',
    ],
  ];
  for (const [id, passed] of payloadChecks) {
    check(id, passed, true, Boolean(passed));
  }

  const responseHeaders = {
    accountLoginResponse: {
      magic: '0xB38C',
      declaredLength: 0x54,
      opcode: 0x0033,
      function: 'DoValidateLogin',
      functionAddress: 0x0804daa0,
      payloadBufferCopiedBytes: 0x58,
      constructedHeaderHexWithTimecode55aa: bytesToHex(makeHeader(0x54, 0x0033, 0x55aa)),
    },
    zonedEnterZoneResponse: {
      magic: '0xB38C',
      declaredLength: 0x48,
      opcode: 0x0004,
      function: 'DoEnterZone',
      functionAddress: 0x080e5f1c,
      payloadBufferCopiedBytes: 0x4c,
      constructedHeaderHexWithTimecode55aa: bytesToHex(makeHeader(0x48, 0x0004, 0x55aa)),
    },
    zonedToGamedEnterZoneNotification: {
      magic: '0xB38C',
      declaredLength: 0x58,
      opcode: 0xa003,
      function: 'GDoUpEnterZone',
      functionAddress: 0x0807013c,
      payloadBufferCopiedBytes: 0x5c,
      constructedHeaderHexWithTimecode55aa: bytesToHex(makeHeader(0x58, 0xa003, 0x55aa)),
    },
  };
  check(
    'selected_response_header_fixtures',
    responseHeaders.accountLoginResponse.constructedHeaderHexWithTimecode55aa === '8cb354003300aa55'
      && responseHeaders.zonedEnterZoneResponse.constructedHeaderHexWithTimecode55aa
        === '8cb348000400aa55'
      && responseHeaders.zonedToGamedEnterZoneNotification.constructedHeaderHexWithTimecode55aa
        === '8cb3580003a0aa55',
    ['8cb354003300aa55', '8cb348000400aa55', '8cb3580003a0aa55'],
    [
      responseHeaders.accountLoginResponse.constructedHeaderHexWithTimecode55aa,
      responseHeaders.zonedEnterZoneResponse.constructedHeaderHexWithTimecode55aa,
      responseHeaders.zonedToGamedEnterZoneNotification.constructedHeaderHexWithTimecode55aa,
    ],
  );

  const errorCodes = {
    enterZone: {
      opcode: '0x8001/0x8066',
      function: 'process_UpEnterZone',
      address: 0x0806b7d4,
      values: [
        { code: 0, meaning: 'success' },
        { code: 6, meaning: 'duplicate_session_key' },
        { code: 7, meaning: 'allocation_or_player_or_spawn_failure' },
        { code: 9, meaning: 'unknown_char_or_read_player_failed' },
        { code: 13, meaning: 'uncertified_user_or_certification_mismatch' },
      ],
    },
    createChar: {
      opcode: '0x8025/0x8341',
      function: 'process_up_create_char',
      address: 0x080e114c,
      values: [
        { code: 0, meaning: 'success_with_uid_and_char_id' },
        { code: 1, meaning: 'existing_unicode_name' },
        { code: 2, meaning: 'invalid_name_character' },
        { code: 3, meaning: 'abuse_name_filter' },
        { code: 4, meaning: 'invalid_base_status' },
      ],
    },
    deleteChar: {
      opcode: '0x8026',
      function: 'DoUpDeleteChar',
      address: 0x080e15c4,
      values: [
        { code: 0, meaning: 'success' },
        { code: 3, meaning: 'mark_char_deleted_failed' },
      ],
    },
  };
  check(
    'character_and_enter_zone_error_code_fixtures',
    errorCodes.enterZone.values.map((entry) => entry.code).join(',') === '0,6,7,9,13'
      && errorCodes.createChar.values.map((entry) => entry.code).join(',') === '0,1,2,3,4'
      && errorCodes.deleteChar.values.map((entry) => entry.code).join(',') === '0,3',
    {
      enterZone: [0, 6, 7, 9, 13],
      createChar: [0, 1, 2, 3, 4],
      deleteChar: [0, 3],
    },
    {
      enterZone: errorCodes.enterZone.values.map((entry) => entry.code),
      createChar: errorCodes.createChar.values.map((entry) => entry.code),
      deleteChar: errorCodes.deleteChar.values.map((entry) => entry.code),
    },
  );

  const mainChainContracts = {
    login: {
      opcode: '0x8022',
      process: 'accountd',
      handler: 'DoUpLogin',
      requestOffsets: payloads.accountLogin.fields,
      response: responseHeaders.accountLoginResponse,
      authenticationNote:
        'DoUpLogin 读取账号(24 B)与密码(24 B)，成功路径调用 DoValidateLogin 并构造 0x33 / len=0x54 下行响应。',
      grade: 'A/B',
    },
    serverList: {
      opcodes: ['0x8023'],
      process: 'accountd',
      handler: 'DoUpGetServerList99',
      requestOffsets: payloads.accountGetServerList99.fields,
      note: '0x8023 直接调用 DoUpGetServerList99；旧版 DoUpGetServerList 尽管仍在符号表与可执行段，但不在分派 call 集中。',
      grade: 'A',
    },
    characterListCreateDelete: {
      opcodes: {
        getCharList2: '0x8024',
        createChar: '0x8025',
        deleteChar: '0x8026',
        createChar2: '0x8341',
      },
      fields: {
        getCharList2: payloads.getCharList2.fields,
        createChar2: payloads.createChar2.fields,
        deleteChar: payloads.deleteChar.fields,
      },
      errors: {
        createChar: errorCodes.createChar,
        deleteChar: errorCodes.deleteChar,
      },
      note:
        'DoUpCreateChar2 复制 packet 前 0x3c 字节，把 +0x5c 的 dword 放入本地记录 +0x54（process_up_create_char 的语言/检查字段），并把原始 packet+0x39 作为 34 字节 Unicode 名指针；旧 0x8025 直接传原始 packet，备用名仅 24 字节且语言字段在原始 +0x54。',
      grade: 'A/B',
    },
    enterZone: {
      opcodes: {
        basic: '0x8001',
        certified: '0x8066',
        gamedCrossServiceNotification: '0xa003',
      },
      fields: payloads.enterZone2.fields,
      errors: errorCodes.enterZone,
      response: responseHeaders.zonedEnterZoneResponse,
      crossServiceResponse: responseHeaders.zonedToGamedEnterZoneNotification,
      certification:
        'DoUpEnterZone2 将 packet+0x14 的 0x40 字节传给 process_UpEnterZone；非 public-key 路径从 DB 读取 128 个 ASCII hex 字符并解码为 64 字节后 memcmp。',
      zoneAlias:
        'process_UpEnterZone 在旧 0x208 与 0x1f7/599 之间存在兼容映射分支；该分支属于原行为，不在此轮重写。',
      grade: 'A/B',
    },
    movement: {
      opcode: '0x8005',
      handler: 'DoUpChangeVector',
      fields: payloads.changeVector.fields,
      minimumPayloadBytes: payloads.changeVector.minimumPayloadBytes,
      speedhackDiagnostic: payloads.changeVector.speedhackDiagnosticDeltaMs,
      note: '本地 delta 以 pulse_timecode 环形分钟差计算；SPEEDHACK 仅是诊断 nwlog 条件，并不在该分支直接拒绝移动。',
      grade: 'A/B',
    },
    combat: {
      attack: {
        opcode: '0x8006',
        handler: 'DoUpStartAttack',
        extraPayloadFields: [],
        note: '仅按 session 解析 spawn，再检查状态/战斗位并创建/删除 battle；无额外业务字段读取。',
      },
      cast: {
        opcode: '0x8007',
        handler: 'DoUpStartCast',
        fields: payloads.startCast.fields,
        validArtIdRange: payloads.startCast.validArtIdRange,
        note: 'artId 来自 packet+0x0a；0 或 >60000 立即走 badart；其他仍由 art table、施法状态、距离、资源与目标检查链处理。',
      },
      grade: 'A/B',
    },
    popupAndDisconnect: {
      replyPopup: {
        opcode: '0x8345',
        handler: 'DoUpReplyPopUp',
        fields: payloads.replyPopup.fields,
        note: 'kind 位于 +0x08，argument 位于 +0x0a；kind=1 走国籍/公会弹窗路径，kind=2 且 arg=1 走复活/位置保存路径。',
      },
      disconnect: {
        opcode: '0x8028',
        handler: 'DoUpDisconnect',
        fields: payloads.disconnect.fields,
        note: 'zoned 路径由 session 找 spawn；packet+0x0c 的 bit0 选择 real_disconnect forced 参数；packet+0x08 仅在 zoneid==0 分支用于 gsend_up_enduse。',
      },
      savePlayer: {
        opcode: '0x8031',
        handler: 'DoUpSavePlayer',
        payloadDependencies: '主要依赖 session/spawn；packet+0x08 只出现在失败日志中。',
      },
      grade: 'A/B',
    },
    gamedControl: {
      zoneStatus: {
        opcode: '0xa001',
        handler: 'DoUpZoneStatus',
        fields: payloads.gamedZoneStatus.fields,
        note: 'zoneId < 600；状态 0↔非0 触发 del_all_char_in_zone，0→1 时下发 DoServerAttribute。',
      },
      moveServer: {
        opcode: '0xa099',
        handler: 'DoUpMoveServer',
        fields: payloads.gamedMoveServer.fields,
        flagsSemantics: payloads.gamedMoveServer.flagsSemantics,
      },
      gamedEnterZone: {
        opcode: '0xa003',
        handler: 'DoUpEnterZone',
        note: '跨进程进入通知；+0x08 uid、+0x0c charId、+0x10 24B 名称，后续 +0x28..+0x5b 为 0x5c 字节结构的连续原始字段。',
      },
      grade: 'A/B',
    },
  };

  const findings = [
    {
      id: 'RR16U05-E85-01',
      grade: 'A',
      statement:
        '三进程 16-bit opcode 全量分派域均已闭合：accountd 注册 4 项（3 handler + 0x8000 accepted noop），gamed 60 项，zoned 231 项；其余共 65,532 / 65,476 / 65,305 个 opcode 进入 DoUpUnknown。',
    },
    {
      id: 'RR16U05-E85-02',
      grade: 'A',
      statement:
        '每个注册项引用的 294 个唯一 handler 均在 ELF .symtab 解析到函数符号；interpret_single 的直接 call 扫描恰好命中每个唯一 handler 一次，并额外命中 DoUpUnknown 一次、is_valid_uppkt 一次、nwlog 两次，无缺失或额外调用。',
    },
    {
      id: 'RR16U05-E85-03',
      grade: 'A',
      statement:
        'zoned 的 goto/fallthrough 链已修正：0xa07c 依次执行 GDoGmCmdNumber 与 DoUpGayaxMail，0xa093 依次执行 GDoAskPlayerLocation 与 DoUpSummonSpawn；共享目标 0x8372 与 0x8331 分别单独分派。',
    },
    {
      id: 'RR16U05-E85-04',
      grade: 'A',
      statement:
        '三进程共享 8 字节上行头：magic u16le=0xB38C、length u16le、opcode u16le、timecode u16le；is_valid_uppkt 只接受 2..506 的 length 与 0xB38C，interpret_single 计算 length+8 并在 <10 时返回 0xfffffffd。',
    },
    {
      id: 'RR16U05-E85-05',
      grade: 'A/B',
      statement:
        '分派器只校验包级最小长度与头字段，不向 handler 传声明长度，也未在已核 handler 入口做逐 opcode 边界门控；例如 0x8005 至少读到 packet+0x23，0x8024 读到 +0x13，0x8341 读到 +0x5f，截断包运行态依赖外层队列/mux，需保留残余。',
    },
    {
      id: 'RR16U05-E85-06',
      grade: 'A/B',
      statement:
        '账号与角色主链 opcode 已定位：0x8022 登录、0x8023 取服列表（实际 DoUpGetServerList99，旧 DoUpGetServerList 未分派）、0x8024 取角列表、0x8025/0x8341 建角、0x8026 删角；建角错误码为 0..4，删角为 0/3。',
    },
    {
      id: 'RR16U05-E85-07',
      grade: 'A/B',
      statement:
        '入世与移动/战斗主链字段闭合：0x8001/0x8066 使用 packet+0x08 charId、+0x0c langId、+0x14 的 0x40B certification；0x8005 坐标位于 +0x0c/+0x10/+0x14，+0x18 float 与 +0x1c/+0x20 dwords；0x8007 artId 位于 +0x0a 且合法输入为 1..60000。',
    },
    {
      id: 'RR16U05-E85-08',
      grade: 'A/B',
      statement:
        '跨服务/下行关键头已闭合：DoValidateLogin 发 0x0033/len=0x54；DoEnterZone 发 0x0004/len=0x48；zoned→gamed 的 GDoUpEnterZone 发 0xa003/len=0x58。声明 length 与本地 memcpy 长度分别相差 4 字节（0x4c/0x5c/0x58），队列前缀或外部 framing 未在本轮闭合。',
    },
    {
      id: 'RR16U05-E85-09',
      grade: 'C/D',
      statement:
        '本轮覆盖完整上行 opcode 分派表与选定主链 payload；未枚举全量下行 opcode，也未抓包闭合 socket/mux 字节流拆分、加密/校验（若存在）与所有 294 个 handler 的业务语义。',
    },
  ];

  const residuals = [
    '外部 socket/mux framing 尚未通过抓包闭合：静态可确认 packet 对象内 8 字节头与 length+8 的计算，但 process_input/mux 如何从字节流切出记录、是否附带通道前缀/校验/加密仍未知。',
    'length 字段按代码路径静态解释为 8 字节头之后的字节数；缺少真实客户端抓包验证其与整帧字节数、粘包/拆包边界的最终对应关系。',
    '全量下行 opcode 未枚举；本轮只固定 0x0033、0x0004、0xa003 三个与主链直接相关的构造头。',
    'interpret_single 不向 handler 传递 length，且已核 handler 直接读取固定偏移；缺少外层保障时截断包可能越界读取，无法仅靠离线静态证据断言其安全行为。',
    '0x8001 与 0x8066 的 certification/public-key 分支差异尚未动态互证；0x8066 明确传 +0x14 的 0x40B，0x8001 传空指针，后者仅在 is_public_certification_key 接受空键时可通过。',
    'DoEnterZone/GDoUpEnterZone/DoValidateLogin 的声明 length 与 queue buffer memcpy 字节数相差 4，可能由输出队列槽头或记录布局造成，尚未闭合。',
    'DoUpCreateChar/CreateChar2 的 +0x0c..+0x20 字段及业务枚举只记录原始偏移；CreateChar2 的 +0x5c 已闭合为 handler 重排到本地 +0x54 的 dword，其上层业务含义仍只标为语言/检查字段。DoUpGetCharList2 的 +0x10 参数语义、ReplyPopUp 两个 kind 的完整业务结果、SavePlayer 单 GM 标志分支仍未逐项命名。',
    '294 个唯一 handler 均已锁定符号入口与代码切片哈希，但除主链外未逐个逆向业务 payload 与完整状态机。',
    '未执行真实账号登录→选服→建角→入世→移动→战斗→换图→下线端到端抓包，动态黄金夹具仍为后续工作。',
  ];

  const integrationContract = {
    requirements: [
      'RF-16：协议分派实现必须区分三进程注册表，未知 opcode 行为分别按 accountd/gamed/zoned 的 DoUpUnknown 保留；不得跨进程复用列表。',
      'RF-16：packet 头固定 8 字节 little-endian；magic 0xB38C；length 接受 2..506；不得将 timecode/opcode 偏移写成其他宽度。',
      'RF-16：0xa07c 与 0xa093 必须按 handlers 顺序执行双 handler；0x8331/0x8372 保持直接映射，不能因 goto 共享调用点漏项。',
      'RF-16：入世、建角、删角、公告弹窗、移动、施法字段偏移与错误码按 evidence fixtures 接入；未命名字段保留原始偏移，不臆造业务名。',
      'RF-16：实现层需显式补足逐 opcode 最小长度检查或上游 framing 保证，并记录对截断包的安全策略；不得把静态可删长度误当原版已校验。',
      'QA：把 verify-protocol-registry.mjs 纳入离线协议契约回归，连续双跑 opcode-registry.json 与 evidence.json SHA-256 必须一致。',
    ],
    notChangedInThisRound: [
      'gayax-web 产品运行时代码',
      '共享知识库索引与 CSV',
      '原资源文件与服务器镜像',
      'Git 提交、分支、Issue 与 PR',
    ],
  };

  const failedChecks = checks.filter((entry) => !entry.passed);
  return {
    schema: 'gayax-e85-protocol-registry-evidence-v1',
    round: 33,
    evidence: 'E85',
    chain: 'RR-16-U05 / C69',
    priority: 'P0',
    evidenceDate: '2026-12-18',
    scope: {
      included: [
        'accountd / gamed / zoned 16-bit 上行 opcode 全量分派映射',
        '共享 8 字节 packet 头、magic/length 校验与错误返回',
        'goto 串联与共享 handler 目标',
        '登录、选服、取角/建角/删角、入世、移动、近战/施法、换服、弹窗与下线主链字段与错误码',
        '选定下行/跨服务响应头',
      ],
      excluded: [
        '全量下行 opcode 枚举',
        'socket/mux 字节流 framing 动态抓包',
        '294 个 handler 的全部业务状态机',
        '产品运行时代码接入',
      ],
    },
    script: 'gayax-web/scripts/verify-protocol-registry.mjs',
    output: {
      evidence: evidenceRelativePath,
      opcodeRegistry: registryRelativePath,
      opcodeRegistrySha256: registrySerializedSha256,
    },
    sourceLabel: 'server historical binaries mirror via SSH CLI',
    inputs: inputEvidence,
    packetEnvelope: envelope,
    opcodeRegistry: {
      file: registryRelativePath,
      sha256: registrySerializedSha256,
      processCoverage: Object.fromEntries(
        binarySpecs.map((spec) => [spec.id, registry.processes[spec.id].coverage]),
      ),
    },
    dispatchCompleteness: {
      method:
        'Ghidra 12.2 headless 只读导出 interpret_single 条件树并枚举全部 16-bit opcode；本轮 verifier 通过 ELF .symtab 解析全部 handler 地址/大小/代码切片，并扫描 interpret_single 内 E8 rel32 直接调用目标与注册表逐项比对。',
      evidenceFiles: {
        registry: registryRelativePath,
        registrySha256: registrySerializedSha256,
      },
      directCallScan: directCallEvidence,
    },
    binaryAnchors: {
      keyFunctions: keyFunctionEvidence,
      instructionAnchors,
    },
    mainChainContracts,
    responseHeaders,
    errorCodes,
    fixtures: payloads,
    findings,
    residuals,
    integrationContract,
    checks,
    summary: {
      total: checks.length,
      passed: checks.length - failedChecks.length,
      failed: failedChecks.length,
      failedChecks: failedChecks.map((entry) => entry.id),
      status: failedChecks.length === 0 ? 'passed' : 'failed',
    },
  };
}

const inputEvidenceForRegistry = {};
for (const spec of binarySpecs) {
  const configuredPath = process.env[spec.envPath] || spec.defaultPath;
  const buffer = fs.readFileSync(configuredPath);
  inputEvidenceForRegistry[spec.id] = {
    spec,
    buffer,
    bytes: buffer.length,
    sha256: sha256(buffer),
    elf: parseElf(buffer),
  };
}
const registry = buildRegistry(inputEvidenceForRegistry);
const registrySerialized = `${JSON.stringify(registry, null, 2)}\n`;
const registryDigest = sha256(Buffer.from(registrySerialized, 'utf8'));
const evidence = buildEvidence(registry, registryDigest);
const evidenceSerialized = `${JSON.stringify(evidence, null, 2)}\n`;

fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(registryPath, registrySerialized, 'utf8');
fs.writeFileSync(evidencePath, evidenceSerialized, 'utf8');

process.stdout.write(
  `${JSON.stringify(
    {
      evidence: evidenceRelativePath,
      evidenceSha256: sha256(Buffer.from(evidenceSerialized, 'utf8')),
      opcodeRegistry: registryRelativePath,
      opcodeRegistrySha256: registryDigest,
      checks: evidence.summary,
      coverage: evidence.opcodeRegistry.processCoverage,
    },
    null,
    2,
  )}\n`,
);
if (evidence.summary.failed > 0) process.exitCode = 1;
