#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readGrsIndex } from './grs.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 83,
  evidenceId: 'E129',
  route: 'RR-06',
  relatedRoutes: Object.freeze(['RR-07']),
  status: 'static-contract-closed-runtime-open',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e129-map-residuals.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e129-map-residuals';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e129-map-residuals');
const writeMode = process.argv.includes('--write');
const unknownArgs = process.argv.slice(2).filter((argument) => argument !== '--write');

if (unknownArgs.length > 0) {
  throw new Error(`unsupported arguments: ${unknownArgs.join(' ')}`);
}

const OUTPUT_NAMES = Object.freeze([
  'dual-track-gap.json',
  'evidence.json',
  'manifest.json',
  'map-lifecycle-fixtures.json',
  'map-residual-contract.json',
  'tier-ext-contract.json',
]);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;

const assertions = [];
const assertionIds = new Set();
function check(id, condition, detail = '') {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({ id, pass: Boolean(condition), detail: String(detail) });
  if (!condition) throw new Error(`${id}: ${detail}`);
}
function assertEqual(id, actual, expected, detail = null) {
  check(id, Object.is(actual, expected), detail ?? `${actual} == ${expected}`);
}
function assertJsonEqual(id, actual, expected, detail = null) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  check(id, actualText === expectedText, detail ?? `${actualText} == ${expectedText}`);
}

const INPUT_SPECS = Object.freeze({
  client: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  uidata: {
    role: 'canonical-client-ui-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936/uidata.grs',
    filePath: path.join(
      repoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'Resource',
      'Lang',
      '936',
      'uidata.grs',
    ),
    bytes: 15_916_169,
    sha256: 'ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c',
  },
  config: {
    role: 'canonical-client-ini',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini',
    filePath: path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.ini'),
    bytes: 4_371,
    sha256: '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
  },
});

const WORKSPACE_SPECS = Object.freeze({
  locationText: {
    role: 'client-gbk-location-table-consumed-by-map-location',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/location.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'location.txt'),
    bytes: 2_097,
    sha256: '1a9f05233ad0cc20e3b98834a0d8fb28573ad26ad0d769b0e879301d38fe0975',
  },
  zonesText: {
    role: 'client-gbk-zone-rectangles-for-location-fallback',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'zones.txt'),
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
});

const inputBuffers = {};
const inputArtifacts = {};
for (const [key, spec] of Object.entries(INPUT_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  inputBuffers[key] = buffer;
  inputArtifacts[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, sha256(buffer), spec.sha256);
}

const workspaceBuffers = {};
const observedWorkspaceInputs = {};
for (const [key, spec] of Object.entries(WORKSPACE_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  workspaceBuffers[key] = buffer;
  observedWorkspaceInputs[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  assertEqual(`workspace.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`workspace.${key}.sha256`, sha256(buffer), spec.sha256);
}

const client = inputBuffers.client;
const uidataBuffer = inputBuffers.uidata;

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/dual-track-gap.json`,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/map-lifecycle-fixtures.json`,
    `${outputDirectoryRelative}/map-residual-contract.json`,
    `${outputDirectoryRelative}/tier-ext-contract.json`,
  ],
  notModified: [
    'runtime source code',
    'client binary and Resource assets',
    'client language and message files',
    'shared indexes and CSV files',
    'roadmaps and scorecards',
    'E126/E127/E123 artifacts',
    'E129 analysis report at generation time',
    'git history or branches',
  ],
  excludedActions: [
    'network access',
    'SSH',
    'VM boot or guest execution',
    'GUI interaction',
    'live database execution',
    'packet capture',
    'runtime load of the client binary',
  ],
});

function parsePe32(buffer) {
  check('pe.mz', buffer.toString('ascii', 0, 2) === 'MZ', buffer.subarray(0, 2).toString('ascii'));
  const peOffset = buffer.readUInt32LE(0x3c);
  check(
    'pe.signature',
    buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\0\0',
    'PE\\0\\0',
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalHeader);
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTable = optionalHeader + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const header = sectionTable + index * 40;
    sections.push({
      name: buffer.toString('ascii', header, header + 8).replace(/\0+$/, ''),
      virtualSize: buffer.readUInt32LE(header + 8),
      virtualAddress: buffer.readUInt32LE(header + 12),
      rawSize: buffer.readUInt32LE(header + 16),
      rawPointer: buffer.readUInt32LE(header + 20),
    });
  }
  function virtualAddressToFileOffset(address) {
    const rva = address - imageBase;
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (rva >= section.virtualAddress && rva < section.virtualAddress + span) {
        const offset = section.rawPointer + (rva - section.virtualAddress);
        if (offset < section.rawPointer + section.rawSize) return offset;
      }
    }
    throw new Error(`PE VA ${hex(address)} is not file-backed`);
  }
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    magic,
    imageBase,
    sections,
    virtualAddressToFileOffset,
  };
}

const clientPe = parsePe32(client);
assertEqual('pe.machine.i386', clientPe.machine, 0x14c);
assertEqual('pe.optional.magicPE32', clientPe.magic, 0x10b);
assertEqual('pe.imageBase', clientPe.imageBase, 0x0040_0000);
assertEqual('pe.sectionCount', clientPe.sectionCount, 5);

function clientOffset(address) {
  return clientPe.virtualAddressToFileOffset(address);
}
function clientSlice(address, size) {
  const offset = clientOffset(address);
  return client.subarray(offset, offset + size);
}
function clientHex(address, size) {
  return clientSlice(address, size).toString('hex');
}
function clientCString(address) {
  const offset = clientOffset(address);
  const end = client.indexOf(0, offset);
  return client.subarray(offset, end).toString('latin1');
}
function clientDwordArray(address, count) {
  const buffer = clientSlice(address, count * 4);
  return Array.from({ length: count }, (_, index) => buffer.readUInt32LE(index * 4));
}

const CLIENT_CODE_REGIONS = Object.freeze([
  ['nu_ctr_map_ctor', 0x004d_71b0, 0x004d_7257, 'function', '62330e078466b44193a380852419bfb19077e84a312e6ba667aa0b4e33ae7cc5'],
  ['map_otf_draw', 0x004d_7400, 0x004d_848e, 'confirmed-code-interval', '18c29af648f9da5f2a728ec6ad8bdfbb5b106016d874703bae0b094ece38341f'],
  ['map_throttled_draw', 0x004d_84b0, 0x004d_8d30, 'function', 'bf2b1413c4fead5388680983f2141f37e82687a11108e12b161ca841d4f203da'],
  ['tier_lookup', 0x004f_c550, 0x004f_c5b8, 'function', 'd2c129f639ab047cb980159316d0688f82a06b8945636af2d440104052e330a0'],
  ['tier_row_writer', 0x0051_ab70, 0x0051_ab8b, 'function', 'd6fd66866b87caa216239b1129663e726ea54cf7309f4f226e83ec7c7732c6c3'],
  ['tier_flags_writer', 0x0051_ab90, 0x0051_abba, 'function', 'ea88b4f4326a2d4a2b0c5ca43087c5c9a0351aea1965941e4042db5192d80610'],
  ['minimap_ext_use', 0x0041_0520, 0x0041_054a, 'function', 'f7c78e67669d667f3b683a7517e17295e4481c90b35a6939341383f4c8d044a9'],
  ['minimap_ext_writer', 0x0051_ab20, 0x0051_ab68, 'function', '667667ca0a7293d5f30332c26801db754a31881f8226d6c48da1d0660524dfb0'],
  ['object_lookup', 0x004e_74a0, 0x004e_74bc, 'function', '06428db93f81dc7517aa52ecb91ce70bbb4754ed331ef09eafd32afa25a8b008'],
  ['child_attach', 0x004e_7410, 0x004e_745a, 'function', '6b3cb22d38f54ed1e297b71d31a8d76bc5741b33c36344f8c27d111c0e52d424'],
  ['minimap_setup', 0x0051_a630, 0x0051_a944, 'function', 'e1f3c3f426c560a855cde71d352e53c953c964b1e532090ec47f5cd7cafd9c2b'],
  ['minimap_input', 0x0051_a950, 0x0051_a9f7, 'function', '23b6753d6828c4ee73258ec4456a095084407d6a3c564c6477e1bdc466ab5005'],
  ['map_world_switch', 0x0051_aa40, 0x0051_ab12, 'function', '6df2005be1c39786a1479d08ade88ac330dc852a558f3ca6f9f0c1dc176962d8'],
  ['use_minimap_ext_producer', 0x0040_e5b0, 0x0040_e830, 'function', '7ffc9400322a3d5f85d30096739a9ac70350dd3eead7455824cca691a02f7bc2'],
  ['use_minimap_ext_list_consumer', 0x0041_14e0, 0x0041_16f0, 'confirmed-code-interval', '791322fced1b6a4d98dfaf8266128a54b0d4e44049a4a024474925654704ed36'],
]);

const codeRegionEvidence = [];
for (const [name, start, end, kind, expectedSha] of CLIENT_CODE_REGIONS) {
  const bytes = clientSlice(start, end - start);
  const digest = sha256(bytes);
  assertEqual(`codeRegion.${name}.sha256`, digest, expectedSha);
  codeRegionEvidence.push({
    name,
    kind,
    start: hex(start),
    endExclusive: hex(end),
    bytes: bytes.length,
    sha256: digest,
    first16Hex: bytes.subarray(0, 16).toString('hex'),
  });
}

const RAW_ANCHORS = Object.freeze([
  ['throttle.prologue', 0x004d_84b0, '83ec40535556578bf1'],
  ['throttle.noImageZeroScaleRegister', 0x004d_8635, '33db'],
  ['throttle.noImageTargetX', 0x004d_8637, 'c7442438d0070000'],
  ['throttle.noImageTargetY', 0x004d_863f, 'c744243c10270000'],
  ['throttle.noImageMarkerTargetX', 0x004d_8657, '89442418'],
  ['throttle.noImageMarkerTargetY', 0x004d_866f, '8954241c'],
  ['throttle.noImageSurfaceStoreNull', 0x004d_867b, '899ef0000000'],
  ['throttle.noImageDimLoadW', 0x004d_8681, '8b7c2410'],
  ['throttle.noImageDimLoadH', 0x004d_8685, '8b6c2414'],
  ['throttle.noImageScaleRegisterTest', 0x004d_8697, '85db'],
  ['throttle.noImageScaleSkip', 0x004d_8699, '0f846d030000'],
  ['throttle.noImageScalePathStart', 0x004d_89e4, 'db442410'],
  ['throttle.noImageScalePathEnd', 0x004d_8a0a, '8be8'],
  ['throttle.noImageClampWidthCmp', 0x004d_8a32, '3b7c2448'],
  ['throttle.noImageClampWidthStore', 0x004d_8a38, '897c2448'],
  ['throttle.noImageClampHeightCmp', 0x004d_8a3c, '3b6c244c'],
  ['throttle.noImageClampHeightStore', 0x004d_8a42, '896c244c'],
  ['world.hudLoad', 0x0051_aa40, 'a134af8300'],
  ['world.worldSlotLoad', 0x0051_aa4c, '8b9020020000'],
  ['world.zoneWordDeref', 0x0051_aa58, '668b4202'],
  ['world.early100', 0x0051_aa5c, '83f864'],
  ['world.early120', 0x0051_aa65, '83f878'],
  ['world.early121', 0x0051_aa6e, '83f879'],
  ['world.early122', 0x0051_aa77, '83f87a'],
  ['world.early221', 0x0051_aa80, '3ddd000000'],
  ['world.early222', 0x0051_aa8b, '3dde000000'],
  ['world.early321', 0x0051_aa92, '3d41010000'],
  ['world.early322', 0x0051_aa99, '3d42010000'],
  ['world.resetVirtual', 0x0051_aaa2, '6a00ff5010'],
  ['world.cueSetup', 0x0051_aac2, '6a016882000000'],
  ['world.mapSlotLoad', 0x0051_aad7, '8b88f8000000'],
  ['world.mapVtableDeref', 0x0051_aae1, '8b11'],
  ['world.resolveVirtual', 0x0051_aae4, 'ff5208'],
  ['world.child2cLoad', 0x0051_aae7, '8b502c'],
  ['world.childWidthLoad', 0x0051_aaea, '8b4a60'],
  ['world.childHeightLoad', 0x0051_aaed, '8b5264'],
  ['world.heightLocalStore', 0x0051_aaf2, '89542408'],
  ['world.widthMinus498', 0x0051_aafd, '81c10efeffff'],
  ['world.placeArgs', 0x0051_ab03, '5251'],
  ['world.placeVirtual', 0x0051_ab07, 'ff96b0000000'],
  ['child.capacity10', 0x0051_a6ca, '6a0a'],
  ['child.nuCtrMapIdPush', 0x0051_a780, '6a01'],
  ['child.containerReceiver', 0x0051_a792, '8b4e04'],
  ['child.label2IdPush', 0x0051_a7e4, '6a02'],
  ['child.label3IdPush', 0x0051_a85a, '6a03'],
  ['child.label4IdPush', 0x0051_a8e1, '6a04'],
  ['child.ownerBackref', 0x0051_a938, '897154'],
  ['child.attachSlotBoundCheck', 0x004e_7420, '3b7160'],
  ['child.attachOccupiedCountIncrement', 0x004e_744f, 'ff4164'],
  ['child.lookupSlotBoundCheck', 0x004e_74aa, '3b5160'],
  ['child.lookupStride', 0x004e_74b2, '8d0452'],
  ['child.lookupValueRead', 0x004e_74b5, '8b448108'],
  ['useExt.hudGuard', 0x0041_0520, 'a134af8300'],
  ['useExt.minimapGuard', 0x0041_0529, '8b80f4000000'],
  ['useExt.pushCountPtr', 0x0041_0533, '8d91d0b1b50052'],
  ['useExt.pushIdsPtr', 0x0041_053a, '8d91d0a9b50052'],
  ['useExt.pushBasePtr', 0x0041_0541, '51'],
  ['useExt.receiverSwap', 0x0041_0542, '8bc8'],
  ['writer.containerLoad', 0x0051_ab20, '8b4904'],
  ['writer.configGlobal', 0x0051_ab2e, '8b0d9cb98300'],
  ['writer.configField', 0x0051_ab38, '8b91dc000000'],
  ['writer.storeBase', 0x0051_ab4f, '8988f8000000'],
  ['writer.storeIds', 0x0051_ab59, '8990fc000000'],
  ['writer.storeCountPtr', 0x0051_ab5f, '898800010000'],
  ['producer.countMask', 0x0040_e5c0, '81e6ffff0000'],
  ['producer.modeCompare', 0x0040_e605, '6681bc2428080000ff00'],
  ['producer.resetCount', 0x0040_e61e, '66c787d0b1b5000000'],
  ['producer.delayType4Compare', 0x0040_e668, '6683bef4fbffff04'],
  ['producer.delayType4Store', 0x0040_e67e, '6689'],
  ['producer.readCount', 0x0040_e693, '668b97d0b1b500'],
  ['producer.storeId', 0x0040_e69a, '66899c57d0a9b500'],
  ['producer.incCount', 0x0040_e6a2, '66ff87d0b1b500'],
  ['producer.maxIdLoadCompare', 0x0040_e702, '81fb401f0000'],
  ['producer.clearFlag8', 0x0040_e7b9, '8066ecf7'],
  ['producer.advanceLoop', 0x0040_e7bd, '4381c6d0050000'],
  ['producer.readWordCount', 0x0040_e7fd, '33c0668b87d0b1b5'],
  ['producer.consumerGuard', 0x0040_e806, '6685c07414'],
  ['producer.consumerArgs', 0x0040_e810, '508d87d0a9b50050'],
  ['producer.setFlag8', 0x0040_e5fd, '80cb08'],
  ['producer.setFlag2', 0x0040_e665, '80c902'],
  ['producer.statusLoad', 0x0040_e5ef, '8a9c38a0050000'],
  ['consumer.recordBaseLoad', 0x004d_7e4f, '8bbef8000000'],
  ['consumer.countPtrLoad', 0x004d_7e61, '8b8e0001000033c0'],
  ['consumer.countWordLoad', 0x004d_7e69, '668b01'],
  ['consumer.indexArrayLoad', 0x004d_7e70, '8b96fc000000'],
  ['consumer.recordTypeRead', 0x004d_7f10, '33c0668b4108'],
  ['tierRow.containerLoad', 0x0051_ab70, '8b4904'],
  ['tierRow.lookupCall', 0x0051_ab75, 'e826c9fcff'],
  ['tierRow.storeField', 0x0051_ab82, '898808010000'],
  ['tierRow.ret4', 0x0051_ab88, 'c20400'],
  ['tierFlags.containerLoad', 0x0051_ab90, '8b4904'],
  ['tierFlags.lookupCall', 0x0051_ab95, 'e806c9fcff'],
  ['tierFlags.loadField', 0x0051_ab9e, '8b8804010000'],
  ['tierFlags.compareThree', 0x0051_aba4, '83f903'],
  ['tierFlags.branchNotThree', 0x0051_aba7, '7509'],
  ['tierFlags.zeroBranch', 0x0051_abab, '898804010000'],
  ['tierFlags.incrementOtherwise', 0x0051_abb3, '898804010000'],
  ['tierCaller1.zeroExtendSource', 0x0044_54cb, '33db'],
  ['tierCaller1.loadStatusByte', 0x0044_54cf, '8a5a5d'],
  ['tierCaller1.pushRow', 0x0044_54f7, '53'],
  ['tierCaller2.zeroExtendSource', 0x0044_5fe5, '33db'],
  ['tierCaller2.loadStatusByte', 0x0044_5fe9, '8a5a5d'],
  ['tierCaller2.pushRow', 0x0044_6011, '53'],
  ['tierCaller3.zeroExtendSource', 0x0045_aaf8, '33db'],
  ['tierCaller3.loadStatusByte', 0x0045_aafc, '8a5a5d'],
  ['tierCaller3.pushRow', 0x0045_ab24, '53'],
  ['tierCaller4.loadEventByte', 0x0044_8a25, '8a450a'],
  ['tierCaller4.storeStatusByte', 0x0044_8a28, '88425d'],
  ['tierCaller4.zeroExtendSource', 0x0044_8a37, '33db'],
  ['tierCaller4.loadStatusByte', 0x0044_8a3b, '8a595d'],
  ['tierCaller4.pushRow', 0x0044_8a64, '53'],
  ['tierCaller5.loadEventByte', 0x0047_2438, '8a5508'],
  ['tierCaller5.storeStatusByte', 0x0047_243b, '88515d'],
  ['tierCaller5.zeroExtendSource', 0x0047_2444, '33c9'],
  ['tierCaller5.loadStatusByte', 0x0047_2446, '8a485d'],
  ['tierCaller5.copyForCalls', 0x0047_2450, '8bf9'],
  ['tierCaller5.pushRow', 0x0047_2477, '57'],
]);

const rawAnchorEvidence = {};
for (const [id, address, expectedHex] of RAW_ANCHORS) {
  const actual = clientHex(address, expectedHex.length / 2);
  assertEqual(`rawAnchor.${id}`, actual, expectedHex);
  rawAnchorEvidence[id] = { address: hex(address), bytesHex: actual };
}

const CALL_ANCHORS = Object.freeze([
  ['minimap.childContainerCtor', 0x0051_a6e1, 0x004e_edf0],
  ['minimap.nuCtrMapCtor', 0x0051_a787, 0x004d_71b0],
  ['minimap.attachNuCtrMapId1', 0x0051_a796, 0x004e_7410],
  ['minimap.label2Ctor', 0x0051_a7e8, 0x004c_8b30],
  ['minimap.attachLabelId2', 0x0051_a821, 0x004e_7410],
  ['minimap.label3Ctor', 0x0051_a861, 0x004c_8b30],
  ['minimap.attachLabelId3', 0x0051_a8a8, 0x004e_7410],
  ['minimap.label4Ctor', 0x0051_a8e8, 0x004c_8b30],
  ['minimap.attachLabelId4', 0x0051_a92f, 0x004e_7410],
  ['input.worldSwitch', 0x0051_a9cd, 0x0051_aa40],
  ['world.cue', 0x0051_aac9, 0x004f_a150],
  ['useExt.writer', 0x0041_0544, 0x0051_ab20],
  ['writer.lookupId1', 0x0051_ab25, 0x004e_74a0],
  ['producer.entry', 0x0044_b9a4, 0x0040_e5b0],
  ['producer.listConsumer', 0x0040_e81a, 0x0041_14e0],
  ['useExt.caller1', 0x0044_5b36, 0x0041_0520],
  ['useExt.caller2', 0x0044_6689, 0x0041_0520],
  ['useExt.caller3', 0x0045_b08a, 0x0041_0520],
  ['tierRowWriter.caller1', 0x0044_54f8, 0x0051_ab70],
  ['tierRowWriter.caller2', 0x0044_6012, 0x0051_ab70],
  ['tierRowWriter.caller3', 0x0045_ab25, 0x0051_ab70],
  ['tierRowWriter.caller4', 0x0044_8a65, 0x0051_ab70],
  ['tierRowWriter.caller5', 0x0047_2478, 0x0051_ab70],
  ['tierFlagsWriter.caller1', 0x0048_2f2d, 0x0051_ab90],
  ['tierRowWriter.lookupId1', 0x0051_ab75, 0x004e_74a0],
  ['tierFlagsWriter.lookupId1', 0x0051_ab95, 0x004e_74a0],
  ['throttle.noImageFtollX', 0x004d_8647, 0x0059_598c],
  ['throttle.noImageFtollY', 0x004d_865b, 0x0059_598c],
  ['throttle.clampFtollX', 0x004d_8a1e, 0x0059_598c],
  ['throttle.clampFtollY', 0x004d_8a2b, 0x0059_598c],
]);

const callAnchorEvidence = {};
for (const [id, callAddress, expectedTarget] of CALL_ANCHORS) {
  assertEqual(`callAnchor.${id}.opcode`, clientSlice(callAddress, 1)[0], 0xe8);
  const displacement = clientSlice(callAddress + 1, 4).readInt32LE(0);
  const target = (callAddress + 5 + displacement) >>> 0;
  assertEqual(`callAnchor.${id}.target`, hex(target), hex(expectedTarget));
  callAnchorEvidence[id] = {
    callsite: hex(callAddress),
    bytesHex: clientHex(callAddress, 5),
    target: hex(target),
  };
}

const STRING_ANCHORS = Object.freeze([
  ['config.useMinimapExt', 0x0080_467c, 'UseMinimapExt'],
]);
const stringAnchorEvidence = {};
for (const [id, address, expected] of STRING_ANCHORS) {
  const actual = clientCString(address);
  assertEqual(`stringAnchor.${id}`, actual, expected);
  stringAnchorEvidence[id] = {
    address: hex(address),
    bytes: Buffer.byteLength(actual, 'latin1'),
    text: actual,
  };
}

const CLIENT_STRUCTURE = Object.freeze({
  format: 'PE32',
  machine: 'i386',
  machineValue: hex(clientPe.machine),
  imageBase: hex(clientPe.imageBase),
  sectionCount: clientPe.sectionCount,
  sections: clientPe.sections,
});

function parseIniValue(buffer, section, key) {
  const lines = buffer.toString('latin1').split(/\r?\n/);
  let currentSection = null;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      currentSection = trimmed.slice(1, -1);
      continue;
    }
    if (currentSection?.toLowerCase() !== section.toLowerCase()) continue;
    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;
    if (trimmed.slice(0, separator).trim().toLowerCase() === key.toLowerCase()) {
      return trimmed.slice(separator + 1).trim();
    }
  }
  return null;
}

const iniUseMinimapExtRaw = parseIniValue(inputBuffers.config, 'Interface', 'UseMinimapExt');
assertEqual('config.useMinimapExt.raw', iniUseMinimapExtRaw, '1');
assertEqual('config.useMinimapExt.value', Number(iniUseMinimapExtRaw), 1);

const uidataIndex = readGrsIndex(uidataBuffer);
assertEqual('uidata.magic', uidataIndex.magic, 'GAYAX GAME RESOURCE STORAGE v0.1');
assertEqual('uidata.version', uidataIndex.version, 0);
assertEqual('uidata.root', uidataIndex.root, '/uidata');
assertEqual('uidata.entryCount', uidataIndex.entries.length, 108);
assertEqual('uidata.directoryOffset', uidataIndex.directoryOffset, 73);
assertEqual('uidata.dataOffset', uidataIndex.dataOffset, 4_469);
assertEqual('uidata.declaredDataLength', uidataIndex.dataLength, 15_911_700);
assertEqual('uidata.absoluteEnd', uidataIndex.dataOffset + uidataIndex.dataLength, uidataBuffer.length);
assertEqual('uidata.rootHash.bytes', uidataIndex.rootHash.length, 16);
assertEqual('uidata.rootHash.hex', uidataIndex.rootHash.toString('hex'), 'c0df0bdaabe36d2d327788d13db5fbb6');

const classicEntryNames = Object.freeze([
  '/map-el.png',
  '/map-ep.png',
  '/map-es.png',
  '/map-fr.png',
  '/map-ge.png',
  '/MapFrame.png',
  '/Minimap.png',
]);
const uidataByName = new Map(uidataIndex.entries.map((entry) => [entry.name, entry]));
for (const entryName of classicEntryNames) {
  check(`uidata.classic.${entryName}.present`, uidataByName.has(entryName), entryName);
}
const baseMapEntries = uidataIndex.entries
  .filter((entry) => /^\/base\d+\.(?:png|dds)$/i.test(entry.name))
  .map((entry) => entry.name);
assertJsonEqual('uidata.baseMapEntries', baseMapEntries, []);

const TIER_TABLE_BASE = 0x0080_2b60;
const TIER_TABLE_ROW_COUNT = 8;
const TIER_TABLE_ROW_STRIDE = 16;
const TIER_TABLE_ROWS = Object.freeze(
  Array.from({ length: TIER_TABLE_ROW_COUNT }, (_, row) => (
    Object.freeze(clientDwordArray(TIER_TABLE_BASE + row * TIER_TABLE_ROW_STRIDE, 4))
  )),
);
assertJsonEqual('tier.table.rows', TIER_TABLE_ROWS, [
  [65858, 65872, 65873, 65874],
  [0, 1, 5, 11],
  [0, 2, 6, 12],
  [0, 3, 7, 13],
  [0, 4, 8, 14],
  [0, 5, 9, 15],
  [0, 6, 10, 16],
  [1, 7, 11, 17],
]);

const TIER_TABLE_BYTES = clientSlice(
  TIER_TABLE_BASE,
  TIER_TABLE_ROW_COUNT * TIER_TABLE_ROW_STRIDE,
);
assertEqual('tier.table.bytes', TIER_TABLE_BYTES.length, 128);

const MAIN_NO_IMAGE_TARGET = Object.freeze([2000, 10000]);
const NO_IMAGE_BAND = Object.freeze({ x: [-2000, 0], y: [9500, 100000] });
const THROTTLE_IMAGE_DIMENSIONS = Object.freeze({
  ge: Object.freeze([750, 1126]),
  ep: Object.freeze([1250, 850]),
  el: Object.freeze([1251, 751]),
  es: Object.freeze([750, 750]),
  fr: Object.freeze([1500, 1350]),
});

function simulateNoImageClamp({ rectWidth, rectHeight, stackWidth, stackHeight }) {
  const stackWidthSigned = stackWidth | 0;
  const stackHeightSigned = stackHeight | 0;
  const finalRectWidth = stackWidthSigned < rectWidth ? stackWidthSigned : rectWidth;
  const finalRectHeight = stackHeightSigned < rectHeight ? stackHeightSigned : rectHeight;
  return {
    targetConstant: [...MAIN_NO_IMAGE_TARGET],
    targetSlots: ['[esp+0x38]', '[esp+0x3c]'],
    markerTargetSlots: ['[esp+0x18]', '[esp+0x1c]'],
    dimensionSlots: ['[esp+0x10]', '[esp+0x14]'],
    stackWidthSigned,
    stackHeightSigned,
    finalRectWidth,
    finalRectHeight,
    surfaceReleased: true,
    scaleComputationExecuted: false,
  };
}

const noImageFixtures = Object.freeze({
  zeroResidual: simulateNoImageClamp({
    rectWidth: 512,
    rectHeight: 512,
    stackWidth: 0,
    stackHeight: 0,
  }),
  largeResidual: simulateNoImageClamp({
    rectWidth: 512,
    rectHeight: 512,
    stackWidth: 1000,
    stackHeight: 2000,
  }),
  negativeResidual: simulateNoImageClamp({
    rectWidth: 512,
    rectHeight: 512,
    stackWidth: -1,
    stackHeight: -1,
  }),
});

assertJsonEqual(
  'noImage.fixture.zeroResult',
  [noImageFixtures.zeroResidual.finalRectWidth, noImageFixtures.zeroResidual.finalRectHeight],
  [0, 0],
);
assertJsonEqual(
  'noImage.fixture.largeResult',
  [noImageFixtures.largeResidual.finalRectWidth, noImageFixtures.largeResidual.finalRectHeight],
  [512, 512],
);
assertJsonEqual(
  'noImage.fixture.negativeResult',
  [noImageFixtures.negativeResidual.finalRectWidth, noImageFixtures.negativeResidual.finalRectHeight],
  [-1, -1],
);
assertEqual('noImage.fixture.surfaceReleased', noImageFixtures.zeroResidual.surfaceReleased, true);
assertEqual('noImage.fixture.scaleSkipped', noImageFixtures.zeroResidual.scaleComputationExecuted, false);

const EARLY_WORLD_SWITCH_ZONE_IDS = Object.freeze([
  100,
  120,
  121,
  122,
  221,
  222,
  321,
  322,
]);

function simulateWorldSwitch({
  hudPresentAtEntry = true,
  hudWorldSlotPresent = true,
  zoneId = 1,
  resetClearsHud = false,
  cuePresent = true,
  hudPresentForMap = true,
  hudMapSlotPresent = true,
  resolvedPresent = true,
  sizeStructPresent = true,
  mapWidth = 1000,
  mapHeight = 700,
} = {}) {
  const calls = [];
  const worldPointer = hudPresentAtEntry && hudWorldSlotPresent
    ? { zoneWord: zoneId & 0xffff }
    : null;
  if (worldPointer === null) {
    return {
      path: 'fault-before-early-id-check',
      calls,
      fault: {
        address: '0x0051aa58',
        instruction: 'MOV AX, word ptr [EDX + 0x2]',
        cause: !hudPresentAtEntry
          ? 'HUD global null'
          : 'HUD+0x220 world slot null',
      },
      earlyReturn: false,
      locals: {},
    };
  }
  if (EARLY_WORLD_SWITCH_ZONE_IDS.includes(worldPointer.zoneWord)) {
    return {
      path: 'early-return',
      calls,
      fault: null,
      earlyReturn: true,
      locals: {},
    };
  }
  calls.push({ target: 'vtable+0x10', receiver: 'this', args: [0] });
  if (resetClearsHud) {
    return {
      path: 'fault-after-reset-hud-null',
      calls,
      fault: {
        address: '0x0051aae1',
        instruction: 'MOV EDX, dword ptr [ECX]',
        cause: 'HUD global null after reset; ECX set to zero before map vtable load',
      },
      earlyReturn: false,
      locals: {},
    };
  }
  if (cuePresent) {
    calls.push({
      target: '0x004fa150',
      condition: 'HUD+0x234 != null',
      args: [0x82, 1, 0, 0, 0, 0],
    });
  }
  if (!hudPresentForMap || !hudMapSlotPresent) {
    return {
      path: 'fault-map-slot-null',
      calls,
      fault: {
        address: '0x0051aae1',
        instruction: 'MOV EDX, dword ptr [ECX]',
        cause: !hudPresentForMap
          ? 'HUD global null at map lookup'
          : 'HUD+0xf8 map slot null',
      },
      earlyReturn: false,
      locals: {},
    };
  }
  calls.push({ target: 'vtable+0x08', receiver: 'HUD+0xf8 map', args: [] });
  if (!resolvedPresent) {
    return {
      path: 'fault-resolved-null',
      calls,
      fault: {
        address: '0x0051aae7',
        instruction: 'MOV EDX, dword ptr [EAX + 0x2c]',
        cause: 'resolved map object null',
      },
      earlyReturn: false,
      locals: {},
    };
  }
  if (!sizeStructPresent) {
    return {
      path: 'fault-size-struct-null',
      calls,
      fault: {
        address: '0x0051aaea',
        instruction: 'MOV ECX, dword ptr [EDX + 0x60]',
        cause: 'resolved map object +0x2c null',
      },
      earlyReturn: false,
      locals: {},
    };
  }
  const width = mapWidth | 0;
  const height = mapHeight | 0;
  const placeArgs = [(width - 498) | 0, 0x0e, 1];
  calls.push({
    target: 'vtable+0xb0',
    receiver: 'resolved map object',
    args: placeArgs,
  });
  return {
    path: 'non-early-lifecycle',
    calls,
    fault: null,
    earlyReturn: false,
    width,
    height,
    heightLocal: { offset: '[esp+0x8]', value: height, passedToCall: false },
    placeArgs,
  };
}

const worldSwitchEarlyFixtures = Object.fromEntries(
  EARLY_WORLD_SWITCH_ZONE_IDS.map((zoneId) => [
    String(zoneId),
    simulateWorldSwitch({ zoneId }),
  ]),
);
for (const zoneId of EARLY_WORLD_SWITCH_ZONE_IDS) {
  const fixture = worldSwitchEarlyFixtures[String(zoneId)];
  assertEqual(`worldSwitch.early.${zoneId}.path`, fixture.path, 'early-return');
  assertEqual(`worldSwitch.early.${zoneId}.calls`, fixture.calls.length, 0);
}

function simulateWorldSwitchDispatch({ action, key }) {
  const maskedKey = key & 0xfff0;
  if (maskedKey === 0xf0) {
    return { maskedKey, path: 'special-f0-branch', invokesWorldSwitch: false };
  }
  if (action === 3 && maskedKey !== 0xe0) {
    return { maskedKey, path: 'action3-world-switch', invokesWorldSwitch: true };
  }
  return { maskedKey, path: 'suppressed-or-other-action', invokesWorldSwitch: false };
}

const worldSwitchDispatchFixtures = Object.freeze({
  action3Normal: simulateWorldSwitchDispatch({ action: 3, key: 0x0011 }),
  action3SuppressedE0: simulateWorldSwitchDispatch({ action: 3, key: 0x00e1 }),
  specialF0: simulateWorldSwitchDispatch({ action: 3, key: 0x00f1 }),
  action4Normal: simulateWorldSwitchDispatch({ action: 4, key: 0x0011 }),
});
assertEqual(
  'worldSwitch.dispatch.action3Normal',
  worldSwitchDispatchFixtures.action3Normal.invokesWorldSwitch,
  true,
);
assertEqual(
  'worldSwitch.dispatch.action3SuppressedE0',
  worldSwitchDispatchFixtures.action3SuppressedE0.invokesWorldSwitch,
  false,
);
assertEqual(
  'worldSwitch.dispatch.specialF0',
  worldSwitchDispatchFixtures.specialF0.invokesWorldSwitch,
  false,
);
assertEqual(
  'worldSwitch.dispatch.action4Normal',
  worldSwitchDispatchFixtures.action4Normal.invokesWorldSwitch,
  false,
);

const worldSwitchFixtures = Object.freeze({
  nonEarlyFull: simulateWorldSwitch({ zoneId: 1, mapWidth: 1000, mapHeight: 700 }),
  nonEarlyNoCue: simulateWorldSwitch({ zoneId: 1, cuePresent: false }),
  nonEarlyWidth498: simulateWorldSwitch({ zoneId: 1, mapWidth: 498 }),
  nonEarlyWidth499: simulateWorldSwitch({ zoneId: 1, mapWidth: 499 }),
  earlyButHudMissing: simulateWorldSwitch({ zoneId: 100, hudPresentAtEntry: false }),
  earlyButWorldSlotMissing: simulateWorldSwitch({ zoneId: 100, hudWorldSlotPresent: false }),
  resetClearsHud: simulateWorldSwitch({ zoneId: 1, resetClearsHud: true }),
  mapSlotMissing: simulateWorldSwitch({ zoneId: 1, hudMapSlotPresent: false }),
  resolvedMissing: simulateWorldSwitch({ zoneId: 1, resolvedPresent: false }),
  sizeStructMissing: simulateWorldSwitch({ zoneId: 1, sizeStructPresent: false }),
});

assertJsonEqual(
  'worldSwitch.full.callOrder',
  worldSwitchFixtures.nonEarlyFull.calls.map((call) => call.target),
  ['vtable+0x10', '0x004fa150', 'vtable+0x08', 'vtable+0xb0'],
);
assertJsonEqual(
  'worldSwitch.full.placeArgs',
  worldSwitchFixtures.nonEarlyFull.placeArgs,
  [502, 14, 1],
);
assertJsonEqual(
  'worldSwitch.full.heightLocal',
  worldSwitchFixtures.nonEarlyFull.heightLocal,
  { offset: '[esp+0x8]', value: 700, passedToCall: false },
);
assertJsonEqual(
  'worldSwitch.noCue.callOrder',
  worldSwitchFixtures.nonEarlyNoCue.calls.map((call) => call.target),
  ['vtable+0x10', 'vtable+0x08', 'vtable+0xb0'],
);
assertEqual('worldSwitch.width498', worldSwitchFixtures.nonEarlyWidth498.placeArgs[0], 0);
assertEqual('worldSwitch.width499', worldSwitchFixtures.nonEarlyWidth499.placeArgs[0], 1);
assertEqual(
  'worldSwitch.earlyButHudMissing.address',
  worldSwitchFixtures.earlyButHudMissing.fault?.address,
  '0x0051aa58',
);
assertEqual(
  'worldSwitch.earlyButWorldSlotMissing.address',
  worldSwitchFixtures.earlyButWorldSlotMissing.fault?.address,
  '0x0051aa58',
);
assertEqual(
  'worldSwitch.resetClearsHud.address',
  worldSwitchFixtures.resetClearsHud.fault?.address,
  '0x0051aae1',
);
assertEqual(
  'worldSwitch.mapSlotMissing.address',
  worldSwitchFixtures.mapSlotMissing.fault?.address,
  '0x0051aae1',
);
assertEqual(
  'worldSwitch.resolvedMissing.address',
  worldSwitchFixtures.resolvedMissing.fault?.address,
  '0x0051aae7',
);
assertEqual(
  'worldSwitch.sizeStructMissing.address',
  worldSwitchFixtures.sizeStructMissing.fault?.address,
  '0x0051aaea',
);

const MINIMAP_CHILD_ENTRIES = Object.freeze([
  Object.freeze({ id: 1, kind: 'NuCtrMap(141x146)' }),
  Object.freeze({ id: 2, kind: 'label-2' }),
  Object.freeze({ id: 3, kind: 'label-3' }),
  Object.freeze({ id: 4, kind: 'label-4' }),
]);

const MINIMAP_CHILD_CAPACITY = 10;

function lookupMinimapChild(entries, id, capacity = MINIMAP_CHILD_CAPACITY) {
  if (!(id > 0 && id < capacity)) return null;
  return entries.find((entry) => entry.id === id) ?? null;
}

const minimapChildFixtures = Object.freeze({
  table: {
    containerField: '+0x4',
    slotBound: MINIMAP_CHILD_CAPACITY,
    slotBoundField: '+0x60',
    initialOccupiedCount: 0,
    occupiedCount: MINIMAP_CHILD_ENTRIES.length,
    occupiedCountField: '+0x64',
    tablePointerField: '+0x50',
    strideBytes: 12,
    valueOffset: 8,
    entries: [...MINIMAP_CHILD_ENTRIES],
    hasId0Sentinel: false,
    lookupRule: '0 < id < [container+0x60]; slot value at table + id*12 + 8',
  },
  lookupId1: lookupMinimapChild(MINIMAP_CHILD_ENTRIES, 1),
  lookupId0: lookupMinimapChild(MINIMAP_CHILD_ENTRIES, 0),
  lookupId4: lookupMinimapChild(MINIMAP_CHILD_ENTRIES, 4),
  lookupId5: lookupMinimapChild(MINIMAP_CHILD_ENTRIES, 5),
  lookupId10: lookupMinimapChild(MINIMAP_CHILD_ENTRIES, 10),
});
assertEqual('minimapChild.capacity', minimapChildFixtures.table.slotBound, 10);
assertEqual(
  'minimapChild.initialOccupiedCount',
  minimapChildFixtures.table.initialOccupiedCount,
  0,
);
assertEqual('minimapChild.occupiedCount', minimapChildFixtures.table.occupiedCount, 4);
assertJsonEqual(
  'minimapChild.ids',
  minimapChildFixtures.table.entries.map((entry) => entry.id),
  [1, 2, 3, 4],
);
assertEqual('minimapChild.lookupId1.kind', minimapChildFixtures.lookupId1.kind, 'NuCtrMap(141x146)');
assertEqual('minimapChild.lookupId0', minimapChildFixtures.lookupId0, null);
assertEqual('minimapChild.lookupId4.kind', minimapChildFixtures.lookupId4.kind, 'label-4');
assertEqual('minimapChild.lookupId5', minimapChildFixtures.lookupId5, null);
assertEqual('minimapChild.lookupId10', minimapChildFixtures.lookupId10, null);

function simulateUseMinimapExt({
  hudPresent = true,
  minimapPresent = true,
  configPresent = true,
  configValue = 1,
  childEntries = MINIMAP_CHILD_ENTRIES,
  basePointer = '0x200000',
  idsPointer = 'base+0xb5a9d0',
  countPointer = 'base+0xb5b1d0',
} = {}) {
  if (!hudPresent || !minimapPresent) {
    return { lookupId: 1, target: null, callsWriter: false, writes: [] };
  }
  const target = lookupMinimapChild(childEntries, 1);
  const configNonZero = Boolean(configPresent && configValue !== 0);
  if (!target || !configNonZero) {
    return {
      lookupId: 1,
      target: target ? target.kind : null,
      callsWriter: false,
      writes: [],
    };
  }
  return {
    lookupId: 1,
    target: target.kind,
    callsWriter: true,
    writerArgs: {
      receiver: 'HUD+0xf4 Minimap',
      firstStackArg: basePointer,
      secondStackArg: idsPointer,
      thirdStackArg: countPointer,
    },
    writes: [
      { offset: '+0xf8', field: 'recordBasePointer', value: basePointer },
      { offset: '+0xfc', field: 'idArrayPointer', value: idsPointer },
      { offset: '+0x100', field: 'recordCountPointer', value: countPointer },
    ],
  };
}

const useExtFixtures = Object.freeze({
  shippedEnabled: simulateUseMinimapExt(),
  disabledZero: simulateUseMinimapExt({ configValue: 0 }),
  enabledNonOne: simulateUseMinimapExt({ configValue: 7 }),
  configMissing: simulateUseMinimapExt({ configPresent: false }),
  minimapMissing: simulateUseMinimapExt({ minimapPresent: false }),
  lookupCountZero: simulateUseMinimapExt({ childEntries: [] }),
});
assertJsonEqual(
  'useExt.enabled.writeOffsets',
  useExtFixtures.shippedEnabled.writes.map((write) => write.offset),
  ['+0xf8', '+0xfc', '+0x100'],
);
assertJsonEqual(
  'useExt.enabled.writerArgs',
  useExtFixtures.shippedEnabled.writerArgs,
  {
    receiver: 'HUD+0xf4 Minimap',
    firstStackArg: '0x200000',
    secondStackArg: 'base+0xb5a9d0',
    thirdStackArg: 'base+0xb5b1d0',
  },
);
assertEqual('useExt.enabled.target', useExtFixtures.shippedEnabled.target, 'NuCtrMap(141x146)');
assertEqual('useExt.disabledZero.writes', useExtFixtures.disabledZero.writes.length, 0);
assertEqual('useExt.enabledNonOne.writes', useExtFixtures.enabledNonOne.writes.length, 3);
assertEqual('useExt.configMissing.writes', useExtFixtures.configMissing.writes.length, 0);
assertEqual('useExt.minimapMissing.callsWriter', useExtFixtures.minimapMissing.callsWriter, false);
assertEqual('useExt.lookupCountZero.callsWriter', useExtFixtures.lookupCountZero.callsWriter, false);

const USE_MINIMAP_EXT_CALLERS = Object.freeze([
  Object.freeze({ function: '0x00445050', callsite: '0x00445b36', target: '0x00410520' }),
  Object.freeze({ function: '0x00445b60', callsite: '0x00446689', target: '0x00410520' }),
  Object.freeze({ function: '0x0045a680', callsite: '0x0045b08a', target: '0x00410520' }),
]);
assertJsonEqual(
  'useExt.callers.callsites',
  USE_MINIMAP_EXT_CALLERS.map((caller) => caller.callsite),
  ['0x00445b36', '0x00446689', '0x0045b08a'],
);
check(
  'useExt.caller4Absent',
  !USE_MINIMAP_EXT_CALLERS.some((caller) => caller.function === '0x004486b0'),
  '0x004486b0 is absent from direct UseMinimapExt caller set',
);

function cloneRecordState(input) {
  return Object.fromEntries(
    Object.entries(input).map(([id, record]) => [
      Number(id),
      {
        type: record.type ?? 0,
        status: record.status ?? 0,
        field1a8: record.field1a8 ?? 0,
        x: record.x ?? 0,
        y: record.y ?? 0,
      },
    ]),
  );
}

function simulateUseMinimapExtProducer({
  mode,
  inputIds = [],
  count = 0,
  records = {},
  existingIds = [],
  existingCount = 0,
}) {
  const stateRecords = cloneRecordState(records);
  const maskedCount = count & 0xffff;
  for (let index = 0; index < maskedCount; index += 1) {
    const id = inputIds[index];
    if (stateRecords[id]) stateRecords[id].status |= 0x08;
  }
  let ids = [...existingIds];
  let listCount = existingCount & 0xffff;
  let scanExecuted = false;
  if (mode === 0xff) {
    scanExecuted = true;
    ids = [];
    listCount = 0;
    const delayedType4 = [];
    for (let id = 1; id <= 0x1f40; id += 1) {
      const record = stateRecords[id];
      if (!record) continue;
      if (record.type === 0) continue;
      if ((record.status & 0x08) !== 0) {
        record.status |= 0x02;
        if (record.field1a8 === 4) {
          delayedType4.push(id);
        } else {
          ids.push(id);
          listCount = (listCount + 1) & 0xffff;
        }
      }
      record.status &= ~0x08;
    }
    for (const id of delayedType4) {
      ids.push(id);
      listCount = (listCount + 1) & 0xffff;
    }
  }
  const consumerCalls = listCount > 0
    ? [{
      target: '0x004114e0',
      args: ['base+0xb5a9d0', listCount],
    }]
    : [];
  return {
    maskedCount,
    scanExecuted,
    ids,
    listCount,
    records: Object.fromEntries(
      Object.entries(stateRecords).map(([id, record]) => [id, { ...record }]),
    ),
    consumerCalls,
  };
}

const producerMarkFixture = simulateUseMinimapExtProducer({
  mode: 1,
  inputIds: [2, 5],
  count: 2,
  records: {
    2: { type: 1, status: 0x01 },
    5: { type: 2, status: 0x04 },
  },
  existingIds: [9],
  existingCount: 1,
});
assertEqual('producer.mark.scanExecuted', producerMarkFixture.scanExecuted, false);
assertJsonEqual('producer.mark.ids', producerMarkFixture.ids, [9]);
assertEqual('producer.mark.count', producerMarkFixture.listCount, 1);
assertEqual('producer.mark.record2.status', producerMarkFixture.records[2].status, 0x09);
assertEqual('producer.mark.record5.status', producerMarkFixture.records[5].status, 0x0c);
assertJsonEqual(
  'producer.mark.consumerCalls',
  producerMarkFixture.consumerCalls,
  [{ target: '0x004114e0', args: ['base+0xb5a9d0', 1] }],
);

const producerScanFixture = simulateUseMinimapExtProducer({
  mode: 0xff,
  records: {
    1: { type: 0, status: 0x08, field1a8: 0 },
    2: { type: 1, status: 0x08, field1a8: 0 },
    3: { type: 2, status: 0x08, field1a8: 4 },
    4: { type: 5, status: 0x01, field1a8: 4 },
    5: { type: 1, status: 0x08, field1a8: 4 },
    6: { type: 5, status: 0x08, field1a8: 2 },
  },
  existingIds: [77],
  existingCount: 1,
});
assertEqual('producer.scan.scanExecuted', producerScanFixture.scanExecuted, true);
assertJsonEqual('producer.scan.ids', producerScanFixture.ids, [2, 6, 3, 5]);
assertEqual('producer.scan.count', producerScanFixture.listCount, 4);
assertJsonEqual(
  'producer.scan.statuses',
  Object.fromEntries(
    [1, 2, 3, 4, 5, 6].map((id) => [id, producerScanFixture.records[id].status]),
  ),
  { 1: 0x08, 2: 0x02, 3: 0x02, 4: 0x01, 5: 0x02, 6: 0x02 },
);
assertJsonEqual(
  'producer.scan.consumerCalls',
  producerScanFixture.consumerCalls,
  [{ target: '0x004114e0', args: ['base+0xb5a9d0', 4] }],
);

const producerEmptyScanFixture = simulateUseMinimapExtProducer({
  mode: 0xff,
  records: {
    9: { type: 1, status: 0x00, field1a8: 0 },
  },
});
assertEqual('producer.emptyScan.count', producerEmptyScanFixture.listCount, 0);
assertEqual('producer.emptyScan.consumerCalls', producerEmptyScanFixture.consumerCalls.length, 0);

const producerLayoutContract = {
  producerFunction: '0x0040e5b0',
  entryCallsite: '0x0044b9a4',
  objectFields: {
    '+0x08': 'mode byte',
    '+0x09': 'count byte (0..255)',
    '+0x0a': 'u16 ID input array',
  },
  signature: '__thiscall(this, short mode, ushort* ids, uint count)',
  countMask: 'count & 0xffff for the initial marking loop',
  idArrayOffset: '+0xb5a9d0',
  idArrayCapacityWords: 1024,
  countFieldOffset: '+0xb5b1d0',
  countFieldWidth: 'u16',
  recordStrideBytes: 0x5d0,
  recordFields: {
    '+0x08': 'type (u16, zero records skipped by mode-0xFF scan)',
    '+0x0c': 'x (float32)',
    '+0x10': 'y (float32)',
    '+0x1a8': 'delayed-type-4 classification word',
    '+0x5a0': 'status byte carrying 0x08/0x02 flags',
  },
  modeNonFF:
    'Marks supplied IDs with 0x08, keeps the existing main list/count, then common-tail invokes 0x004114e0 if the existing count is non-zero.',
  modeFF:
    'Resets count to zero, scans entity IDs 1..0x1f40, skips type==0, selects status&0x08, sets 0x02, clears 0x08 after processing, delays record type 4 to the end, then invokes 0x004114e0 when count>0.',
  capacityObservation:
    'The object-byte producer path caps count at 255, safely below 1024 words; the mode-0xFF full scan has no explicit 1024-entry guard in the observed interval, so live maximum population remains runtime/context dependent.',
  listConsumerFunction: '0x004114e0',
  listConsumerFields: ['+0xb5b9e8', '+0xb5b9ec', '+0xb5b1e2', '+0xb5b9e4'],
  listConsumerSemantics:
    'Consumes the main ID list/count and maintains parallel derived state at the listed fields; exact gameplay/business labels are not inferred.',
};

function buildConsumerRecordFixture() {
  const base = 'record-base';
  const countPointer = { word: 3 };
  const ids = [4, 7, 1];
  const records = {
    1: { type: 2, x: -125.5, y: 240.25, tier: 3 },
    4: { type: 4, x: 0, y: 0, tier: 0 },
    7: { type: 1, x: 12.5, y: -35.75, tier: 7 },
  };
  const count = countPointer.word & 0xffff;
  return {
    basePointer: base,
    countPointerField: '+0x100',
    idArrayField: '+0xfc',
    recordBaseField: '+0xf8',
    count,
    ids,
    decoded: ids.map((id, index) => ({
      index,
      id,
      byteOffset: id * 0x5d0,
      ...records[id],
    })),
  };
}

const consumerRecordFixture = buildConsumerRecordFixture();
assertJsonEqual(
  'consumer.fixture.ids',
  consumerRecordFixture.decoded.map((record) => record.id),
  [4, 7, 1],
);
assertJsonEqual(
  'consumer.fixture.offsets',
  consumerRecordFixture.decoded.map((record) => record.byteOffset),
  [4 * 0x5d0, 7 * 0x5d0, 1 * 0x5d0],
);
assertJsonEqual(
  'consumer.fixture.record7',
  consumerRecordFixture.decoded[1],
  { index: 1, id: 7, byteOffset: 7 * 0x5d0, type: 1, x: 12.5, y: -35.75, tier: 7 },
);

const USE_EXT_CONSUMER_LAYOUT = Object.freeze({
  function: '0x004d7400',
  fields: {
    '+0xf8': 'record base pointer written from 0x00410520 param1 (client/base object)',
    '+0xfc': 'u16 ID-array pointer written from param2 (base+0xb5a9d0)',
    '+0x100': 'u16 count-pointer written from param3 (base+0xb5b1d0)',
    '+0x104': 'extended flags, initial 1',
    '+0x108': 'tier row, initial 1',
  },
  reads: [
    { address: '0x004d7e4f', instruction: 'MOV EDI,[ESI+0xf8]' },
    { address: '0x004d7e61', instruction: 'MOV ECX,[ESI+0x100]; MOV AX,word ptr [ECX]' },
    { address: '0x004d7e70', instruction: 'MOV EDX,[ESI+0xfc]' },
  ],
  recordLayout: {
    strideBytes: 0x5d0,
    type: { offset: '+0x08', width: 'u16' },
    x: { offset: '+0x0c', width: 'f32' },
    y: { offset: '+0x10', width: 'f32' },
    tierInput: { offset: '+0xed', width: 'u8' },
  },
});

assertJsonEqual(
  'useExt.consumer.fields',
  [
    USE_EXT_CONSUMER_LAYOUT.fields['+0xf8'],
    USE_EXT_CONSUMER_LAYOUT.fields['+0xfc'],
    USE_EXT_CONSUMER_LAYOUT.fields['+0x100'],
  ],
  [
    'record base pointer written from 0x00410520 param1 (client/base object)',
    'u16 ID-array pointer written from param2 (base+0xb5a9d0)',
    'u16 count-pointer written from param3 (base+0xb5b1d0)',
  ],
);

function simulateTierLookup(row, value) {
  const rowSigned = row | 0;
  const effectiveOffset = Math.imul(rowSigned, TIER_TABLE_ROW_STRIDE);
  const firstReadAddress = (TIER_TABLE_BASE + effectiveOffset) >>> 0;
  const thresholds = rowSigned >= 0 && rowSigned < TIER_TABLE_ROW_COUNT
    ? [...TIER_TABLE_ROWS[rowSigned]]
    : clientDwordArray(firstReadAddress, 4);
  const unsignedValue = value >>> 0;
  let tier = 0;
  if (thresholds[3] < unsignedValue) tier = 4;
  else if (thresholds[2] < unsignedValue) tier = 3;
  else if (thresholds[1] < unsignedValue) tier = 2;
  else if (thresholds[0] < unsignedValue) tier = 1;
  return {
    row: rowSigned,
    value: unsignedValue,
    inBounds: rowSigned >= 0 && rowSigned < TIER_TABLE_ROW_COUNT,
    firstReadAddress: hex(firstReadAddress),
    lastReadAddress: hex((firstReadAddress + 12) >>> 0),
    thresholds,
    tier,
  };
}

const TIER_LOOKUP_INPUTS = Object.freeze([
  ['row1.min', 1, 0],
  ['row1.one', 1, 1],
  ['row1.five', 1, 5],
  ['row1.six', 1, 6],
  ['row1.eleven', 1, 11],
  ['row1.twelve', 1, 12],
  ['row7.zero', 7, 0],
  ['row7.two', 7, 2],
  ['row7.eight', 7, 8],
  ['row0.low', 0, 65858],
  ['row0.high', 0, 65859],
  ['row1.uintMax', 1, 0xffff_ffff],
]);
const tierLookupFixtures = TIER_LOOKUP_INPUTS.map(([id, row, value]) => ({
  id,
  ...simulateTierLookup(row, value),
}));
assertJsonEqual(
  'tier.lookup.results',
  tierLookupFixtures.map((fixture) => fixture.tier),
  [0, 1, 2, 3, 3, 4, 0, 1, 2, 0, 1, 4],
);

const TIER_OOB_INPUTS = Object.freeze([
  ['minus1', -1],
  ['eight', 8],
  ['0x0fffffff', 0x0fff_ffff],
]);
const tierOobFixtures = TIER_OOB_INPUTS.map(([id, row]) => ({
  id,
  ...simulateTierLookup(row, 0),
}));
assertJsonEqual(
  'tier.oob.addresses',
  tierOobFixtures.map((fixture) => fixture.firstReadAddress),
  ['0x00802b50', '0x00802be0', '0x00802b50'],
);
assertJsonEqual(
  'tier.oob.values.minus1',
  tierOobFixtures[0].thresholds,
  [65841, 65842, 65856, 65857],
);
assertJsonEqual(
  'tier.oob.values.eight',
  tierOobFixtures[1].thresholds,
  [1, 8, 12, 18],
);
assertJsonEqual(
  'tier.oob.values.wrap',
  tierOobFixtures[2].thresholds,
  [65841, 65842, 65856, 65857],
);

function simulateTierRowWriter({ objectPresent = true, row }) {
  return {
    objectPresent,
    storedField: objectPresent ? '+0x108' : null,
    storedValue: objectPresent ? row | 0 : null,
    boundsCheck: false,
  };
}

function simulateTierFlagsWriter({ objectPresent = true, initial = 1, steps = 1 }) {
  let value = initial | 0;
  const writes = [];
  for (let step = 0; step < steps; step += 1) {
    if (objectPresent) {
      value = value === 3 ? 0 : (value + 1) | 0;
      writes.push({ step, storedField: '+0x104', value });
    }
  }
  return { objectPresent, initial, final: objectPresent ? value : initial, writes };
}

const tierWriterFixtures = Object.freeze({
  rowInBounds: simulateTierRowWriter({ row: 7 }),
  rowHighUnsignedSource: simulateTierRowWriter({ row: 255 }),
  rowNegativeUnchecked: simulateTierRowWriter({ row: -1 }),
  rowMissingObject: simulateTierRowWriter({ objectPresent: false, row: 3 }),
  flagsFromInitial: simulateTierFlagsWriter({ initial: 1, steps: 4 }),
  flagsFromFour: simulateTierFlagsWriter({ initial: 4, steps: 3 }),
  flagsMissingObject: simulateTierFlagsWriter({ objectPresent: false, initial: 1, steps: 2 }),
});
assertEqual('tier.write.rowInBounds.value', tierWriterFixtures.rowInBounds.storedValue, 7);
assertEqual('tier.write.rowHighUnsignedSource.value', tierWriterFixtures.rowHighUnsignedSource.storedValue, 255);
assertEqual('tier.write.rowNegativeUnchecked.value', tierWriterFixtures.rowNegativeUnchecked.storedValue, -1);
assertEqual('tier.write.rowMissingObject.field', tierWriterFixtures.rowMissingObject.storedField, null);
assertJsonEqual(
  'tier.flags.fromInitial.sequence',
  tierWriterFixtures.flagsFromInitial.writes.map((write) => write.value),
  [2, 3, 0, 1],
);
assertJsonEqual(
  'tier.flags.fromFour.sequence',
  tierWriterFixtures.flagsFromFour.writes.map((write) => write.value),
  [5, 6, 7],
);
assertEqual('tier.flags.missingObject.final', tierWriterFixtures.flagsMissingObject.final, 1);

const TIER_ROW_WRITER_CALLERS = Object.freeze([
  Object.freeze({
    function: '0x00445050',
    callsite: '0x004454f8',
    source: 'u8 copied from param_2+0x61 into status +0x5d, then XOR EBX;MOV BL,[status]',
    sourceField: 'param_2+0x61 -> status+0x5d',
    domain: [0, 255],
    signExtension: false,
  }),
  Object.freeze({
    function: '0x00445b60',
    callsite: '0x00446012',
    source: 'u8 copied from param_2+0x61 into status +0x5d, then XOR EBX;MOV BL,[status]',
    sourceField: 'param_2+0x61 -> status+0x5d',
    domain: [0, 255],
    signExtension: false,
  }),
  Object.freeze({
    function: '0x0045a680',
    callsite: '0x0045ab25',
    source: 'u8 copied from param_2+0x61 into status +0x5d, then XOR EBX;MOV BL,[status]',
    sourceField: 'param_2+0x61 -> status+0x5d',
    domain: [0, 255],
    signExtension: false,
  }),
  Object.freeze({
    function: '0x004486b0',
    callsite: '0x00448a65',
    source: 'event byte [param_2+0xa] stored to status +0x5d, then XOR EBX;MOV BL,[status]',
    sourceField: 'param_2+0xa -> status+0x5d',
    domain: [0, 255],
    signExtension: false,
  }),
  Object.freeze({
    function: '0x00472230',
    callsite: '0x00472478',
    source: 'event byte [param_2+8] stored to status +0x5d and entity +0xed, then XOR ECX;MOV CL',
    sourceField: 'param_2+8 -> status+0x5d and record+0xed',
    domain: [0, 255],
    signExtension: false,
  }),
]);
assertJsonEqual(
  'tier.callers.callsites',
  TIER_ROW_WRITER_CALLERS.map((caller) => caller.callsite),
  ['0x004454f8', '0x00446012', '0x0045ab25', '0x00448a65', '0x00472478'],
);
assertJsonEqual(
  'tier.callers.domains',
  TIER_ROW_WRITER_CALLERS.map((caller) => caller.domain),
  [[0, 255], [0, 255], [0, 255], [0, 255], [0, 255]],
);
check(
  'tier.callers.noNegativeFromKnownCallers',
  TIER_ROW_WRITER_CALLERS.every((caller) => caller.domain[0] === 0),
  'all five known callers zero-extend a source byte',
);

const WEB_SCAN_ROOTS = Object.freeze(['gayax-web/src', 'gayax-web/public']);
const WEB_SCAN_EXTENSIONS = Object.freeze(['.js', '.mjs', '.cjs', '.html', '.css']);
const WEB_LEGACY_PATTERNS = Object.freeze([
  { id: 'legacy.uidataGrs', regex: /uidata\.grs/i, source: 'uidata\\.grs', flags: 'i' },
  { id: 'legacy.regionalMapPng', regex: /map-[a-z0-9_-]+\.png/i, source: 'map-[a-z0-9_-]+\\.png', flags: 'i' },
  { id: 'legacy.MapFramePng', regex: /MapFrame\.png/i, source: 'MapFrame\\.png', flags: 'i' },
  { id: 'legacy.MinimapPng', regex: /Minimap\.png/i, source: 'Minimap\\.png', flags: 'i' },
  { id: 'legacy.NuCtrMap', regex: /NuCtrMap/i, source: 'NuCtrMap', flags: 'i' },
  { id: 'legacy.UseMinimapExt', regex: /UseMinimapExt/i, source: 'UseMinimapExt', flags: 'i' },
  { id: 'legacy.locationTxt', regex: /location\.txt/i, source: 'location\\.txt', flags: 'i' },
  { id: 'legacy.mapMainFunction', regex: /0x4d7400/i, source: '0x4d7400', flags: 'i' },
  { id: 'legacy.mapThrottleFunction', regex: /0x4d84b0/i, source: '0x4d84b0', flags: 'i' },
]);
const WEB_MODERN_PATTERNS = Object.freeze([
  { id: 'modern.baseMapRuntime', regex: /baseMapRuntime/g },
  { id: 'modern.baseMapMosaic', regex: /base-map-mosaic/g },
  { id: 'modern.resolveZoneMapSource', regex: /resolveZoneMapSource/g },
  { id: 'modern.resolveZoneMapArrow', regex: /resolveZoneMapArrow/g },
  { id: 'modern.baseMapIdPng', regex: /base\$\{map\.id\}\.png/g },
  { id: 'modern.baseSourceZoneIdPng', regex: /base\$\{sourceZoneId\}\.png/g },
  { id: 'modern.baseLayerSourceZoneIdPng', regex: /base\$\{layer\.sourceZoneId\}\.png/g },
]);
const WEB_ZONE_CARD_FUNCTION_PATTERNS = Object.freeze([
  { id: 'zoneCard.constant', regex: /const ZONE_MAP_PADDING = 7;/ },
  { id: 'zoneCard.initialize', regex: /function initializeZoneMap\(world, travel\)/ },
  { id: 'zoneCard.fallbackPattern', regex: /function drawZoneMapFallbackPattern\(ctx, bounds\)/ },
  { id: 'zoneCard.baseCanvas', regex: /function buildZoneMapBaseCanvas\(/ },
  { id: 'zoneCard.playerArrow', regex: /function drawZoneMapPlayerArrow\(ctx, point, arrow\)/ },
  { id: 'zoneCard.draw', regex: /function drawZoneMap\(\)/ },
]);

function collectFilesRecursive(absoluteDirectory) {
  const output = [];
  const entries = fs.readdirSync(absoluteDirectory, { withFileTypes: true })
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  for (const entry of entries) {
    const absolutePath = path.join(absoluteDirectory, entry.name);
    if (entry.isDirectory()) {
      output.push(...collectFilesRecursive(absolutePath));
    } else if (entry.isFile() && WEB_SCAN_EXTENSIONS.includes(path.extname(entry.name).toLowerCase())) {
      output.push(absolutePath);
    } else if (entry.isSymbolicLink()) {
      throw new Error(`Web scan refuses symbolic link: ${absolutePath}`);
    }
  }
  return output;
}

const webFiles = [];
for (const rootRelative of WEB_SCAN_ROOTS) {
  const rootAbsolute = path.join(repoRoot, rootRelative);
  for (const absolutePath of collectFilesRecursive(rootAbsolute)) {
    const buffer = fs.readFileSync(absolutePath);
    const text = buffer.toString('utf8');
    const relativePath = path.relative(repoRoot, absolutePath).split(path.sep).join('/');
    webFiles.push({
      relativePath,
      buffer,
      text,
      lines: text.split(/\r?\n/),
      identity: {
        path: relativePath,
        bytes: buffer.length,
        lines: text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length,
        sha256: sha256(buffer),
      },
    });
  }
}
webFiles.sort((left, right) => (
  left.relativePath < right.relativePath ? -1 : left.relativePath > right.relativePath ? 1 : 0
));
assertEqual('web.scan.fileCount', webFiles.length, 103);
assertEqual(
  'web.scan.uniquePaths',
  new Set(webFiles.map((file) => file.relativePath)).size,
  webFiles.length,
);

function collectPatternMatches(pattern) {
  const matches = [];
  for (const file of webFiles) {
    for (let lineIndex = 0; lineIndex < file.lines.length; lineIndex += 1) {
      const line = file.lines[lineIndex];
      pattern.regex.lastIndex = 0;
      let match = pattern.regex.exec(line);
      while (match) {
        matches.push({
          path: file.relativePath,
          line: lineIndex + 1,
          column: match.index + 1,
          text: line.trim(),
        });
        if (!pattern.regex.global) break;
        if (match[0].length === 0) pattern.regex.lastIndex += 1;
        match = pattern.regex.exec(line);
      }
    }
  }
  return matches;
}

const webLegacyMatches = Object.fromEntries(
  WEB_LEGACY_PATTERNS.map((pattern) => [pattern.id, collectPatternMatches(pattern)]),
);
const legacyWebHits = Object.values(webLegacyMatches).reduce(
  (sum, matches) => sum + matches.length,
  0,
);
assertEqual('web.legacy.totalHits', legacyWebHits, 0);
for (const pattern of WEB_LEGACY_PATTERNS) {
  assertEqual(`web.legacy.${pattern.id}.hits`, webLegacyMatches[pattern.id].length, 0);
}

const webModernMatches = Object.fromEntries(
  WEB_MODERN_PATTERNS.map((pattern) => [pattern.id, collectPatternMatches(pattern)]),
);
const zoneCardFunctionMatches = WEB_ZONE_CARD_FUNCTION_PATTERNS.flatMap((pattern) => (
  collectPatternMatches(pattern).map((match) => ({ id: pattern.id, ...match }))
));
const expectedModernCounts = Object.freeze({
  'modern.baseMapRuntime': 10,
  'modern.baseMapMosaic': 3,
  'modern.resolveZoneMapSource': 3,
  'modern.resolveZoneMapArrow': 4,
  'modern.baseMapIdPng': 3,
  'modern.baseSourceZoneIdPng': 1,
  'modern.baseLayerSourceZoneIdPng': 2,
});
for (const [id, expectedCount] of Object.entries(expectedModernCounts)) {
  assertEqual(`web.modern.${id}.count`, webModernMatches[id].length, expectedCount);
}
assertEqual('web.modern.zoneCard.functions', zoneCardFunctionMatches.length, 6);
assertJsonEqual(
  'web.modern.baseMapIdPng.locations',
  webModernMatches['modern.baseMapIdPng'].map((entry) => [entry.path, entry.line]),
  [
    ['gayax-web/public/app.js', 576],
    ['gayax-web/src/client-map.js', 55],
    ['gayax-web/src/client-map.js', 306],
  ],
);
assertJsonEqual(
  'web.modern.zoneCard.functionLocations',
  zoneCardFunctionMatches.map((entry) => [entry.id, entry.line]),
  [
    ['zoneCard.constant', 6247],
    ['zoneCard.initialize', 6277],
    ['zoneCard.fallbackPattern', 6364],
    ['zoneCard.baseCanvas', 6392],
    ['zoneCard.playerArrow', 6482],
    ['zoneCard.draw', 6510],
  ],
);

const webIdentityByPath = Object.fromEntries(
  webFiles.map((file) => [file.relativePath, file.identity]),
);
const KEY_WEB_IDENTITIES = Object.freeze({
  'gayax-web/src/client-map.js': {
    bytes: 14_621,
    lines: 463,
    sha256: 'ab8f791e9cd7607e2cfbcf9a2291591b63e63fd975518f8e37e26aa3bcf94cb5',
  },
  'gayax-web/src/worlds.js': {
    bytes: 29_011,
    lines: 913,
    sha256: '7af9552e159c8fc260b0a09f47a10913ca941c1db683a83469822ac62fc120f0',
  },
  'gayax-web/public/app.js': {
    bytes: 212_970,
    lines: 5_901,
    sha256: '815aabe2b4732a4c9fe2d5dc38a460d0e0262bf9f6f657bd0e581cf2a4f39827',
  },
  'gayax-web/public/game-app.js': {
    bytes: 267_397,
    lines: 8_191,
    sha256: '419d3dd5503ac2230fdb576279114395c66e61d8753e26f0ed8222a1119d223d',
  },
  'gayax-web/public/world-renderer.js': {
    bytes: 453_237,
    lines: 14_252,
    sha256: 'e0c2c85de18bae3a48073143feb44ab4eeb9bc536ed39e532d6777821ff38abb',
  },
  'gayax-web/public/zone-map-ux.js': {
    bytes: 11_654,
    lines: 393,
    sha256: 'a6b488b788151274a6930a6f3df958ffe0939736ec44225663f1fd99097f302f',
  },
});
for (const [relativePath, expected] of Object.entries(KEY_WEB_IDENTITIES)) {
  const actual = webIdentityByPath[relativePath];
  assertEqual(`web.key.${relativePath}.bytes`, actual?.bytes, expected.bytes);
  assertEqual(`web.key.${relativePath}.lines`, actual?.lines, expected.lines);
  assertEqual(`web.key.${relativePath}.sha256`, actual?.sha256, expected.sha256);
}

const baseAssetFilesInWorkspace = [];
const baseAssetFilesUnderCodeRoots = [];
function collectBaseAssetFiles(absoluteDirectory) {
  const entries = fs.readdirSync(absoluteDirectory, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const absolutePath = path.join(absoluteDirectory, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      collectBaseAssetFiles(absolutePath);
    } else if (entry.isFile() && /^base\d+\.(?:png|dds)$/i.test(entry.name)) {
      const relativePath = path.relative(repoRoot, absolutePath).split(path.sep).join('/');
      baseAssetFilesInWorkspace.push(relativePath);
      if (
        relativePath.startsWith('gayax-web/src/')
        || relativePath.startsWith('gayax-web/public/')
      ) {
        baseAssetFilesUnderCodeRoots.push(relativePath);
      }
    }
  }
}
collectBaseAssetFiles(projectRoot);
baseAssetFilesInWorkspace.sort();
baseAssetFilesUnderCodeRoots.sort();
assertEqual('web.workspace.baseAssetFiles.count', baseAssetFilesInWorkspace.length, 65);
assertEqual(
  'web.workspace.baseAssetFiles.importsCount',
  baseAssetFilesInWorkspace.filter((entry) => entry.startsWith('gayax-web/imports/gayax-client/map/')).length,
  60,
);
assertEqual(
  'web.workspace.baseAssetFiles.outputProbeCount',
  baseAssetFilesInWorkspace.filter((entry) => entry.startsWith('gayax-web/output/map-probes/')).length,
  5,
);
assertJsonEqual('web.workspace.baseAssetFiles.inCodeRoots', baseAssetFilesUnderCodeRoots, []);

const declaredOutputNames = [...OUTPUT_NAMES].sort();
assertJsonEqual('output.names', OUTPUT_NAMES, declaredOutputNames);

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  uniqueIds: assertionIds.size,
};
if (
  beforeEvidenceAssertions.failed !== 0
  || beforeEvidenceAssertions.total !== beforeEvidenceAssertions.uniqueIds
) {
  throw new Error(`assertions failed before evidence: ${stableJson(beforeEvidenceAssertions)}`);
}

const counts = {
  clientInputs: Object.keys(inputArtifacts).length,
  workspaceInputs: Object.keys(observedWorkspaceInputs).length,
  clientCodeRegions: codeRegionEvidence.length,
  rawAnchors: Object.keys(rawAnchorEvidence).length,
  callAnchors: Object.keys(callAnchorEvidence).length,
  stringAnchors: Object.keys(stringAnchorEvidence).length,
  uidataEntries: uidataIndex.entries.length,
  classicUidataEntries: classicEntryNames.length,
  tierTableRows: TIER_TABLE_ROW_COUNT,
  tierLookupFixtures: tierLookupFixtures.length,
  tierOobFixtures: tierOobFixtures.length,
  tierRowWriterCallers: TIER_ROW_WRITER_CALLERS.length,
  worldSwitchEarlyZoneIds: EARLY_WORLD_SWITCH_ZONE_IDS.length,
  worldSwitchEarlyFixtures: Object.keys(worldSwitchEarlyFixtures).length,
  worldSwitchLifecycleFixtures: Object.keys(worldSwitchFixtures).length,
  worldSwitchDispatchFixtures: Object.keys(worldSwitchDispatchFixtures).length,
  noImageFixtures: Object.keys(noImageFixtures).length,
  minimapChildEntries: MINIMAP_CHILD_ENTRIES.length,
  useMinimapExtCallers: USE_MINIMAP_EXT_CALLERS.length,
  useMinimapExtFixtures: Object.keys(useExtFixtures).length,
  producerFixtures: 3,
  consumerRecordFixtures: consumerRecordFixture.decoded.length,
  webFilesScanned: webFiles.length,
  workspaceBaseAssetFiles: baseAssetFilesInWorkspace.length,
  workspaceBaseAssetCodeRootFiles: baseAssetFilesUnderCodeRoots.length,
  webLegacyIndicators: WEB_LEGACY_PATTERNS.length,
  webLegacyHits: legacyWebHits,
  webModernPatterns: WEB_MODERN_PATTERNS.length,
  webZoneCardFunctions: zoneCardFunctionMatches.length,
  expectedOutputFiles: OUTPUT_NAMES.length,
  assertions: beforeEvidenceAssertions.total,
};

const worldSwitchContract = {
  function: '0x0051aa40',
  soleDirectCaller: {
    function: '0x0051a950',
    callsite: '0x0051a9cd',
    condition: 'action == 3 && (key & 0xfff0) != 0xe0 after the special 0xf0 branch',
  },
  preEarlyDereference: {
    sequence: [
      'EAX = [0x0083af34] HUD global',
      'EDX = HUD != null ? [HUD+0x220] : 0',
      'AX = word [EDX+2]',
      'compare AX against early IDs',
    ],
    nullRisk:
      'HUD==null or [HUD+0x220]==null dereferences address 0x00000002 at 0x0051aa58 before any early-ID test.',
  },
  earlyZoneIds: [...EARLY_WORLD_SWITCH_ZONE_IDS],
  earlyBehavior: 'Return immediately with no reset, cue, map resolve, or placement calls.',
  nonEarlySequence: [
    'call [this vtable +0x10](0)',
    'reread HUD global',
    'if [HUD+0x234] != null call 0x004fa150(0x82,1,0,0,0,0)',
    'reread HUD global and take [HUD+0xf8] as Map',
    'call [Map vtable +0x08] to obtain resolved map object',
    'EDX = [resolved+0x2c]; width = [EDX+0x60]; height = [EDX+0x64]',
    'store height into local [esp+0x8], but do not pass it',
    'call [resolved vtable +0xb0](width-0x1f2, 0x0e, 1)',
  ],
  widthConstantSubtracted: 0x1f2,
  widthConstantDecimal: 498,
  placementArgsFromWidth1000: [502, 14, 1],
  heightUsage: 'read and stored locally, then unused by the call',
  nullRisks: [
    {
      stage: 'entry',
      missing: 'HUD global or HUD+0x220',
      faultAddress: '0x0051aa58',
      faultInstruction: 'MOV AX,word ptr [EDX+0x2]',
      appliesEvenToEarlyZoneIds: true,
    },
    {
      stage: 'after-reset',
      missing: 'HUD global becomes null after reset',
      faultAddress: '0x0051aae1',
      faultInstruction: 'MOV EDX,dword ptr [ECX]',
    },
    {
      stage: 'map-slot',
      missing: 'HUD+0xf8',
      faultAddress: '0x0051aae1',
      faultInstruction: 'MOV EDX,dword ptr [ECX]',
    },
    {
      stage: 'resolved-object',
      missing: 'vtable +0x08 result',
      faultAddress: '0x0051aae7',
      faultInstruction: 'MOV EDX,dword ptr [EAX+0x2c]',
    },
    {
      stage: 'size-structure',
      missing: '[resolved+0x2c]',
      faultAddress: '0x0051aaea',
      faultInstruction: 'MOV ECX,dword ptr [EDX+0x60]',
    },
  ],
  relatedDispatchObservation: {
    function: '0x00480c60',
    case: '0x300b',
    behavior: [
      '(param_3 & 3) == 3: if HUD+0xf4 exists, call 0x0051ab90 only',
      'bit0 == 1: if HUD+0xf4 exists, call 0x0051aa00 zoom wrapper',
      'bit0 == 0 && bit1 == 1: if HUD+0xf4 exists, call 0x0051aa20 zoom wrapper',
      'bit0 == 0 && bit1 == 0: if HUD+0x234 exists, call 0x004fa150(0x67,2,0,0,0,0)',
    ],
  },
};

const noImageContract = {
  band: {
    x: [...NO_IMAGE_BAND.x],
    y: [...NO_IMAGE_BAND.y],
  },
  normalThrottleImageDimensions: Object.fromEntries(
    Object.entries(THROTTLE_IMAGE_DIMENSIONS).map(([id, dimensions]) => [id, [...dimensions]]),
  ),
  mainPathTarget: [...MAIN_NO_IMAGE_TARGET],
  throttleBranchConstants: {
    projectionTargetX: 2000,
    projectionTargetY: 10000,
    storedAt: ['[esp+0x38]', '[esp+0x3c]'],
  },
  markerTarget: {
    computedFrom: 'ftol(cameraX)+2000, 10000-ftol(cameraY)',
    storedAt: ['[esp+0x18]', '[esp+0x1c]'],
  },
  missingAssignments: {
    dimensionSlots: ['[esp+0x10]', '[esp+0x14]'],
    prologue: 'SUB ESP,0x40; PUSH EBX; PUSH EBP; PUSH ESI; PUSH EDI',
    loadedAt: ['0x004d8681 MOV EDI,[esp+0x10]', '0x004d8685 MOV EBP,[esp+0x14]'],
    skipBranch: '0x004d8635 XOR EBX,EBX; 0x004d8699 JZ 0x004d8a0c skips scale computation at 0x004d89e4..0x004d8a0a',
    consumedAt: [
      '0x004d8a32 CMP EDI,[esp+0x48] / MOV [esp+0x48],EDI',
      '0x004d8a3c CMP EBP,[esp+0x4c] / MOV [esp+0x4c],EBP',
    ],
  },
  conclusion:
    'The throttle noImageBand path lacks a deterministic assignment to the two dimension locals before signed min comparisons; identical input geometry can produce different destRect dimensions based on incoming stack state.',
  fixtures: noImageFixtures,
};

const mapResidualContractDocument = {
  schema: 'gayax.e129.map-residual-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title: 'E129 noImage stack residual, world switch lifecycle, Minimap child identity, and E126 correction contract',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: {
    A: 'Frozen input hashes, PE32 mapping, 15 code-region digests, raw-byte/call/string anchors, direct tier table bytes, GRS index membership, and deterministic fixtures.',
    B: 'Control-flow semantics for noImage stack slots, pre-early and post-reset world-switch faults, child IDs 1..4, UseMinimapExt field roles, producer/mode-FF scan, consumer record layout, tier writer callers, and flags transition.',
    C: 'Live HUD/map lifecycle, actual noImage stack residue, live UseMinimapExt payload/order/pixels, live tier rows >7, and Web runtime wiring remain open.',
  },
  inputs: inputArtifacts,
  workspaceInputs: observedWorkspaceInputs,
  readonlyBoundary: READONLY_BOUNDARY,
  binaryStructure: CLIENT_STRUCTURE,
  anchors: {
    codeRegionCount: codeRegionEvidence.length,
    rawAnchorCount: Object.keys(rawAnchorEvidence).length,
    callAnchorCount: Object.keys(callAnchorEvidence).length,
    stringAnchorCount: Object.keys(stringAnchorEvidence).length,
  },
  noImageContract,
  worldSwitchContract,
  minimapChildContract: minimapChildFixtures,
  e126CorrectionsSummary: [
    'noImage uninitialized slots are [esp+0x10]/[esp+0x14]; [esp+0x38]/[esp+0x3c] hold projection target (2000,10000)',
    'world switch dereferences HUD/HUD+0x220 before early-ID comparison',
    'Minimap child entries are IDs 1,2,3,4 with no id0 sentinel',
    'UseMinimapExt fields are base pointer, ID-array pointer, and count pointer; producer and consumer chain is statically closed',
    'exactly three direct UseMinimapExt callers; 0x004486b0 is not one',
    'exactly five direct tier row writer callers, all zero-extend a byte source; flags writer is special-case three-to-zero plus increment',
  ],
  fixturesArtifact: `${outputDirectoryRelative}/map-lifecycle-fixtures.json`,
};

const mapLifecycleFixturesDocument = {
  schema: 'gayax.e129.map-lifecycle-fixtures.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  noImage: {
    contract: noImageContract,
    fixtureCount: Object.keys(noImageFixtures).length,
  },
  worldSwitch: {
    contract: worldSwitchContract,
    earlyFixtures: worldSwitchEarlyFixtures,
    dispatchFixtures: worldSwitchDispatchFixtures,
    lifecycleFixtures: worldSwitchFixtures,
  },
  minimapChild: minimapChildFixtures,
  expectedSummary: {
    earlyZoneIds: EARLY_WORLD_SWITCH_ZONE_IDS.length,
    earlyFixtures: Object.keys(worldSwitchEarlyFixtures).length,
    dispatchFixtures: Object.keys(worldSwitchDispatchFixtures).length,
    lifecycleFixtures: Object.keys(worldSwitchFixtures).length,
    noImageFixtures: Object.keys(noImageFixtures).length,
    childEntries: MINIMAP_CHILD_ENTRIES.length,
  },
};

const tierContract = {
  lookupFunction: '0x004fc550',
  rowWriterFunction: '0x0051ab70',
  flagsWriterFunction: '0x0051ab90',
  table: {
    baseAddress: hex(TIER_TABLE_BASE),
    rowCount: TIER_TABLE_ROW_COUNT,
    rowStrideBytes: TIER_TABLE_ROW_STRIDE,
    tableBytes: TIER_TABLE_BYTES.length,
    tableSha256: sha256(TIER_TABLE_BYTES),
    rows: TIER_TABLE_ROWS.map((row, index) => ({ row: index, thresholds: [...row] })),
  },
  lookupRule: {
    unsignedValue: true,
    order: [
      'thresholds[3] < value -> 4',
      'thresholds[2] < value -> 3',
      'thresholds[1] < value -> 2',
      'thresholds[0] < value -> 1',
      'otherwise -> 0',
    ],
    boundsCheck: false,
  },
  rowWriter: {
    receiverPath: 'lookup([this+4],1); write +0x108',
    argument: 'arbitrary 32-bit row',
    boundsCheck: false,
    initialValue: 1,
  },
  flagsWriter: {
    receiverPath: 'lookup([this+4],1); read/write +0x104',
    transition: 'if value == 3 then 0 else value + 1',
    initialValue: 1,
    nominalCycleFromInitial: [1, 2, 3, 0, 1],
    notUniversalModulo: 'values outside 0..3 increment rather than wrap',
    directCallerCount: 1,
    directCaller: { function: '0x00480460', callsite: '0x00482f2d' },
  },
  rowWriterCallers: TIER_ROW_WRITER_CALLERS,
  callerReachability: {
    negativeRowsFromKnownCallers: false,
    rows8Through255StaticallyReachable: true,
    arbitrary32BitReachableOnlyIfCallerOutsideKnownSetExists: true,
    writerHasNoRangeCheck: true,
  },
  outOfBounds: {
    formula: 'tableBase + uint32(row * 16)',
    fixtures: tierOobFixtures,
  },
  lookupFixtures: tierLookupFixtures,
  writerFixtures: tierWriterFixtures,
  semanticPurposeStatus:
    'Tier thresholds, writer sources, and OOB reads are closed statically; gameplay/presentation meaning and live >7 occurrences remain open.',
};

const useMinimapExtContract = {
  entryFunction: '0x00410520',
  entryGuard: 'HUD global 0x0083af34 != null && HUD+0xf4 Minimap != null',
  parameterMapping: {
    receiver: 'ECX = HUD+0xf4 Minimap',
    firstStackArg: { source: 'original ECX (client/base object)', storedAt: '+0xf8', role: 'record base pointer' },
    secondStackArg: { source: 'base+0xb5a9d0', storedAt: '+0xfc', role: 'u16 ID array pointer' },
    thirdStackArg: { source: 'base+0xb5b1d0', storedAt: '+0x100', role: 'u16 count pointer' },
  },
  writerFunction: '0x0051ab20',
  writerGate: [
    'lookup([Minimap+4],1) succeeds',
    'config global 0x0083b99c non-null',
    '*(int *)(config+0xdc) != 0',
  ],
  writerWrites: ['+0xf8', '+0xfc', '+0x100'],
  writerScope:
    'Does not change map routing, zoom scale, +0x104 flags, or +0x108 tier row.',
  config: {
    fileSection: 'Interface',
    fileKey: 'UseMinimapExt',
    shippedRawValue: iniUseMinimapExtRaw,
    shippedValue: Number(iniUseMinimapExtRaw),
    shippedEnablesWrites: true,
  },
  minimapChild: minimapChildFixtures,
  producer: producerLayoutContract,
  consumer: USE_EXT_CONSUMER_LAYOUT,
  directCallers: USE_MINIMAP_EXT_CALLERS,
  explicitNonCaller: {
    function: '0x004486b0',
    callsUseMinimapExt: false,
  },
  gatingMatrix: {
    existsAndConfigNonZero: 'performs three writes',
    configZero: 'no writes',
    anyConfigValueNonZero: 'same writes',
    minimapMissing: 'no lookup/write',
    lookupCountZero: 'no write',
    tierRowGate: false,
    tierFlagsGate: false,
    mapRoutingGate: false,
    zoomGate: false,
  },
  fixtures: {
    writeFixtures: useExtFixtures,
    producerMark: producerMarkFixture,
    producerScan: producerScanFixture,
    producerEmptyScan: producerEmptyScanFixture,
    consumerRecord: consumerRecordFixture,
  },
  closureStatement:
    'Static buffer/base/ID/count producer and consumer chain is closed from 0x0044b9a4 through 0x0040e5b0 and 0x00410520/0x0051ab20 into 0x004d7400; live payload contents, ordering/effect, and exact pixels remain open.',
};

const tierExtContractDocument = {
  schema: 'gayax.e129.tier-ext-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title: 'E129 UseMinimapExt producer/consumer closure and tier writer reachability contract',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: {
    A: 'Frozen binary hashes, 15 code-region digests, direct raw/call anchors, tier table bytes, OOB dword reads, GRS index membership, and deterministic fixtures.',
    B: 'Field-role mapping, producer scan order, list-consumer invocation, five zero-extended tier callers, flags transition, and gating matrix.',
    C: 'Live record population, runtime order effect, rendered pixels, live out-of-range tier values, and Web wiring remain open.',
  },
  inputs: inputArtifacts,
  readonlyBoundary: READONLY_BOUNDARY,
  tier: tierContract,
  useMinimapExt: useMinimapExtContract,
};

const dualTrackGapDocument = {
  schema: 'gayax.e129.dual-track-gap.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title: 'E129 W018 modern-map versus classic client-map dual-track gap snapshot',
  staticOnly: true,
  runtimeClaim: false,
  isolation: {
    e127NotRevisited: [
      'MinDirection child identity and tolerance write semantics',
      'direction-frame angle/projection semantics',
      'player target portal projection',
    ],
    note:
      'resolveZoneMapArrow appears only as an unchanged E126/W018 source-count fingerprint; E129 does not analyze or extend direction/portal contracts.',
  },
  scanPolicy: {
    roots: [...WEB_SCAN_ROOTS],
    extensions: [...WEB_SCAN_EXTENSIONS],
    followSymlinks: false,
    deterministicPathOrder: true,
    modification: 'read-only',
  },
  fileCount: webFiles.length,
  files: webFiles.map((file) => file.identity),
  legacyIndicators: Object.fromEntries(
    WEB_LEGACY_PATTERNS.map((pattern) => [
      pattern.id,
      {
        regex: pattern.source,
        flags: pattern.flags,
        hits: webLegacyMatches[pattern.id].length,
        matches: webLegacyMatches[pattern.id],
      },
    ]),
  ),
  legacyTotalHits: legacyWebHits,
  modernIndicators: Object.fromEntries(
    WEB_MODERN_PATTERNS.map((pattern) => [
      pattern.id,
      {
        count: webModernMatches[pattern.id].length,
        matches: webModernMatches[pattern.id],
      },
    ]),
  ),
  zoneCardFunctions: {
    patterns: WEB_ZONE_CARD_FUNCTION_PATTERNS.map((pattern) => ({
      id: pattern.id,
      regex: pattern.regex.source,
    })),
    matches: zoneCardFunctionMatches,
  },
  keyConsumerIdentities: KEY_WEB_IDENTITIES,
  workspaceBaseAssetFiles: baseAssetFilesInWorkspace,
  workspaceBaseAssetBoundary: {
    importsCount: 60,
    outputProbeCount: 5,
    codeRootCount: baseAssetFilesUnderCodeRoots.length,
    note:
      'baseNNN files exist outside uidata.grs in ignored/import or generated probe directories; they are absent from the src/public code scan roots and do not alter the classic/modern asset separation.',
  },
  uidataBoundary: {
    classicEntriesPresent: classicEntryNames,
    classicEntries: classicEntryNames.map((entryName) => {
      const entry = uidataByName.get(entryName);
      return {
        name: entryName,
        offset: entry.offset,
        storedSize: entry.storedSize,
        size: entry.size,
      };
    }),
    baseMapEntries,
  },
  summary: {
    webFilesScanned: webFiles.length,
    legacyIndicators: WEB_LEGACY_PATTERNS.length,
    legacyHits: legacyWebHits,
    modernPatternCounts: expectedModernCounts,
    zoneCardFunctionCount: zoneCardFunctionMatches.length,
    workspaceBaseAssetFileCount: baseAssetFilesInWorkspace.length,
    workspaceBaseAssetCodeRootCount: baseAssetFilesUnderCodeRoots.length,
    classicUidataEntryCount: classicEntryNames.length,
    classicTrackPresentInUidata: true,
    modernTrackPresentInWeb: true,
    explicitAdapterBoundaryRequired: true,
  },
};

const findings = [
  {
    id: 'E129-F01',
    statement:
      'The throttle noImageBand path writes projection target (2000,10000) but leaves dimension locals [esp+0x10]/[esp+0x14] uninitialized before signed min clamp comparisons.',
    evidence: [
      'rawAnchor.throttle.noImageTargetX',
      'rawAnchor.throttle.noImageTargetY',
      'rawAnchor.throttle.noImageDimLoadW',
      'rawAnchor.throttle.noImageDimLoadH',
      'rawAnchor.throttle.noImageScaleSkip',
      'rawAnchor.throttle.noImageClampWidthCmp',
      'rawAnchor.throttle.noImageClampHeightCmp',
    ],
  },
  {
    id: 'E129-F02',
    statement:
      'World switch dereferences HUD+0x220 before early-ID comparison, skips lifecycle work only for the eight early IDs, and lacks null guards after reset and through map placement.',
    evidence: [
      'rawAnchor.world.zoneWordDeref',
      'rawAnchor.world.resetVirtual',
      'rawAnchor.world.cueSetup',
      'rawAnchor.world.mapSlotLoad',
      'rawAnchor.world.placeVirtual',
    ],
  },
  {
    id: 'E129-F03',
    statement:
      'Minimap child container has capacity 10 and final count 4 with IDs 1..4; lookup(1) resolves the 141x146 NuCtrMap and lookup(0) fails.',
    evidence: [
      'rawAnchor.child.capacity10',
      'rawAnchor.child.nuCtrMapIdPush',
      'rawAnchor.child.label2IdPush',
      'rawAnchor.child.label3IdPush',
      'rawAnchor.child.label4IdPush',
    ],
  },
  {
    id: 'E129-F04',
    statement:
      'UseMinimapExt maps param1 to record base, param2 to ID-array pointer, and param3 to u16 count pointer; producer 0x0040e5b0 and consumer 0x004d7400 close the static payload chain.',
    evidence: [
      'rawAnchor.useExt.pushCountPtr',
      'rawAnchor.useExt.pushIdsPtr',
      'rawAnchor.writer.storeBase',
      'rawAnchor.writer.storeIds',
      'rawAnchor.writer.storeCountPtr',
      'rawAnchor.consumer.recordBaseLoad',
      'rawAnchor.consumer.countPtrLoad',
      'rawAnchor.consumer.indexArrayLoad',
    ],
  },
  {
    id: 'E129-F05',
    statement:
      'Tier row writer has five zero-extended byte-source callers; rows 8..255 are statically reachable, negative rows are not from those callers, and no 0..7 guard exists.',
    evidence: [
      'callAnchor.tierRowWriter.caller1',
      'callAnchor.tierRowWriter.caller2',
      'callAnchor.tierRowWriter.caller3',
      'callAnchor.tierRowWriter.caller4',
      'callAnchor.tierRowWriter.caller5',
      'rawAnchor.tierCaller1.zeroExtendSource',
      'rawAnchor.tierCaller4.zeroExtendSource',
      'rawAnchor.tierCaller5.zeroExtendSource',
    ],
  },
  {
    id: 'E129-F06',
    statement:
      'Tier flags writer implements value==3 ? 0 : value+1; from constructor initial 1 it yields 1→2→3→0→1, but it is not a general modulo-4 operation for arbitrary initial values.',
    evidence: [
      'rawAnchor.tierFlags.compareThree',
      'rawAnchor.tierFlags.branchNotThree',
      'rawAnchor.tierFlags.zeroBranch',
      'rawAnchor.tierFlags.incrementOtherwise',
    ],
  },
  {
    id: 'E129-F07',
    statement:
      'Current Web source remains on the W018 modern base-map track: 103 files, zero hits for nine classic indicators, and six key hashes unchanged from E126/W018.',
    evidence: [
      'web.legacy.totalHits',
      'web.key.gayax-web/src/client-map.js.sha256',
      'web.key.gayax-web/public/game-app.js.sha256',
    ],
  },
];

const corrections = [
  {
    id: 'correction.noImageExactSlots',
    e126Claim: 'The noImage dimension locals were described only as prior register/stack state.',
    corrected:
      'The target projection (2000,10000) is [esp+0x38]/[esp+0x3c]; uninitialized signed dimensions are [esp+0x10]/[esp+0x14], loaded at 0x004d8681/0x004d8685 and consumed at 0x004d8a32/0x004d8a3c.',
    evidence: [
      'rawAnchor.throttle.noImageTargetX',
      'rawAnchor.throttle.noImageDimLoadW',
      'rawAnchor.throttle.noImageClampWidthCmp',
    ],
  },
  {
    id: 'correction.worldSwitchPreEarlyDeref',
    e126Claim: 'Early zone IDs return before any lifecycle work.',
    corrected:
      'The eight early IDs bypass lifecycle work, but the function first dereferences [HUD+0x220]+2; HUD or world-slot null crashes at 0x0051aa58 before the ID test.',
    evidence: [
      'rawAnchor.world.worldSlotLoad',
      'rawAnchor.world.zoneWordDeref',
      'worldSwitch.earlyButHudMissing.address',
    ],
  },
  {
    id: 'correction.minimapChildIds',
    e126Claim:
      'Child table was listed as id0 root sentinel, id1 NuCtrMap, id2 label, id3 label, with +0x60 described as count=4.',
    corrected:
      'Slot bound +0x60 is 10 (exclusive upper ID), occupancy +0x64 is 4, and indexed slots hold IDs 1 NuCtrMap, 2 label-2, 3 label-3, 4 label-4; no id0 sentinel exists, lookup(0) and lookup(10) fail.',
    evidence: [
      'rawAnchor.child.capacity10',
      'rawAnchor.child.nuCtrMapIdPush',
      'rawAnchor.child.label2IdPush',
      'rawAnchor.child.label3IdPush',
      'rawAnchor.child.label4IdPush',
      'rawAnchor.child.attachSlotBoundCheck',
      'rawAnchor.child.attachOccupiedCountIncrement',
    ],
  },
  {
    id: 'correction.useMinimapExtFields',
    e126Claim: 'Call arguments were labeled record array and index array, with +0x100 described as count value.',
    corrected:
      'Actual call arguments are base pointer, u16 ID-array pointer base+0xb5a9d0, and u16 count-pointer base+0xb5b1d0; 0x004d7400 dereferences +0x100 and reads a 16-bit count.',
    evidence: [
      'rawAnchor.useExt.pushCountPtr',
      'rawAnchor.useExt.pushIdsPtr',
      'rawAnchor.consumer.countPtrLoad',
      'rawAnchor.consumer.countWordLoad',
    ],
  },
  {
    id: 'correction.producerClosure',
    e126Claim: 'E126-R03 left the producer semantics of the UseMinimapExt buffers open.',
    corrected:
      'Producer 0x0044b9a4 calls 0x0040e5b0; object fields mode/count/ids feed marking and mode-0xFF rescan, the main list is refreshed, and 0x004114e0 updates parallel derived state. Only live contents/order/pixels remain open.',
    evidence: [
      'callAnchor.producer.entry',
      'rawAnchor.producer.modeCompare',
      'rawAnchor.producer.storeId',
      'callAnchor.producer.listConsumer',
    ],
  },
  {
    id: 'correction.useMinimapExtCallers',
    e126Claim: '0x004486b0 was associated with the UseMinimapExt caller set.',
    corrected:
      'Direct callers of 0x00410520 are exactly 0x00445b36, 0x00446689, and 0x0045b08a; 0x004486b0 does not call it.',
    evidence: [
      'callAnchor.useExt.caller1',
      'callAnchor.useExt.caller2',
      'callAnchor.useExt.caller3',
      'useExt.caller4Absent',
    ],
  },
  {
    id: 'correction.tierCallersAndDomain',
    e126Claim: 'Only three tier row writer callers were captured, leaving runtime value origin broad.',
    corrected:
      'Ghidra xrefs and call anchors identify five direct callers, all zero-extending a byte source; negative rows cannot originate from these five, while rows 8..255 are statically reachable.',
    evidence: [
      'callAnchor.tierRowWriter.caller1',
      'callAnchor.tierRowWriter.caller5',
      'rawAnchor.tierCaller5.zeroExtendSource',
      'tier.callers.domains',
    ],
  },
  {
    id: 'correction.tierFlagsWriter',
    e126Claim: 'The flags writer was described as unconditional modulo 4.',
    corrected:
      'It performs if (old == 3) 0 else old+1. Starting from NuCtrMap initial value 1 this yields 1→2→3→0→1, but values above 3 continue incrementing.',
    evidence: [
      'rawAnchor.tierFlags.compareThree',
      'rawAnchor.tierFlags.incrementOtherwise',
      'tier.flags.fromFour.sequence',
    ],
  },
];

const residualRisks = [
  {
    id: 'E129-R01',
    severity: 'B',
    question: 'Can the live HUD/world/map/resolved/size lifecycle reach any of the unguarded null dereferences?',
    status: 'All fault instructions are statically located; live object lifetime and trigger conditions were not observed.',
  },
  {
    id: 'E129-R02',
    severity: 'B',
    question: 'What exact stack residue and destRect dimensions occur on live throttle noImageBand frames?',
    status: 'Missing initialization and clamp use of [esp+0x10]/[esp+0x14] are proven; live values remain unobserved.',
  },
  {
    id: 'E129-R03',
    severity: 'B',
    question: 'What live records populate +0xb5a9d0/+0xb5b1d0, how do the parallel +0xb5b9e8-family lists affect ordering, and what exact pixels are drawn?',
    status: 'Producer/consumer buffers and record fields are statically closed; live payload, full-scan population bound, composition effect, and pixels remain open.',
  },
  {
    id: 'E129-R04',
    severity: 'C',
    question: 'Do live tier callers ever pass rows 8..255, and what gameplay/presentation meaning do rows and thresholds have?',
    status: 'Zero-extended byte domain and OOB addresses are closed; live values and semantic labels are not observed.',
  },
  {
    id: 'E129-R05',
    severity: 'B',
    question: 'When and how will Web wire the classic five-map/UseMinimapExt/tier contract beside W018?',
    status: `The current ${webFiles.length}-file snapshot has zero classic indicators and unchanged W018 hashes; no runtime wiring was executed.`,
  },
  {
    id: 'E129-R06',
    severity: 'C',
    question: 'Are the recorded Web hashes a project-wide freeze?',
    status: 'They are read-only traceability hashes for this E129 snapshot only; E129 does not freeze or modify W018/W015/E127 runtime files.',
  },
];

const implementationRequirements = [
  {
    id: 'E129-I01',
    requirement:
      'Treat classic five-map routing, Minimap child id1, UseMinimapExt, and tier logic as a separate classic-track adapter; do not silently fold it into W018 base*.png mosaic code.',
  },
  {
    id: 'E129-I02',
    requirement:
      'Provide deterministic fallback dimensions for noImageBand instead of reproducing uninitialized stack behavior.',
  },
  {
    id: 'E129-I03',
    requirement:
      'Guard HUD/world/map/resolved/size pointers at each legacy dereference boundary, including before early-ID routing.',
  },
  {
    id: 'E129-I04',
    requirement:
      'Validate tier row against 0..7 and document/legacy-shim the observed OOB behavior rather than exposing unchecked row*16 reads.',
  },
  {
    id: 'E129-I05',
    requirement:
      'Model Minimap children by actual IDs 1..4 (no synthetic id0) and keep lookup(1) bound to the 141x146 NuCtrMap.',
  },
  {
    id: 'E129-I06',
    requirement:
      'Keep UseMinimapExt semantics narrow: config-gated writes of base/ID-array/count-pointer; do not tie it to routing, zoom, or tier updates.',
  },
  {
    id: 'E129-I07',
    requirement:
      'Preserve isolation from E127: no MinDirection, direction-frame, or player target portal projection behavior is included here.',
  },
];

const dependencies = {
  canonicalInputs: Object.keys(inputArtifacts),
  workspaceInputs: Object.keys(observedWorkspaceInputs),
  priorEvidenceCorrected: ['E126', 'E123'],
  isolatedEvidence: ['E127'],
  modernTrackBaseline: {
    evidence: ['W015', 'W018'],
    snapshotHashes: KEY_WEB_IDENTITIES,
    frozenByThisRound: false,
  },
};

const evidenceDocument = {
  schema: 'gayax.e129.map-residuals-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title: 'E129 map switch lifecycle, tier writers, UseMinimapExt closure, and dual-track boundary',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: mapResidualContractDocument.evidenceLayers,
  inputs: inputArtifacts,
  workspaceInputs: observedWorkspaceInputs,
  readonlyBoundary: READONLY_BOUNDARY,
  binaryStructure: {
    clientPe: CLIENT_STRUCTURE,
    uidataGrs: {
      logicalPath: inputArtifacts.uidata.logicalPath,
      bytes: inputArtifacts.uidata.bytes,
      sha256: inputArtifacts.uidata.sha256,
      entryCount: uidataIndex.entries.length,
      rootHashHex: uidataIndex.rootHash.toString('hex'),
      classicEntriesPresent: classicEntryNames,
      baseMapEntries,
    },
  },
  codeRegions: codeRegionEvidence,
  rawAnchors: rawAnchorEvidence,
  callAnchors: callAnchorEvidence,
  stringAnchors: stringAnchorEvidence,
  mapResiduals: {
    noImage: noImageContract,
    worldSwitch: worldSwitchContract,
    minimapChild: minimapChildFixtures,
  },
  tierExt: {
    tier: tierContract,
    useMinimapExt: useMinimapExtContract,
  },
  dualTrackGap: {
    summary: dualTrackGapDocument.summary,
    keyConsumerIdentities: KEY_WEB_IDENTITIES,
    detailedArtifact: `${outputDirectoryRelative}/dual-track-gap.json`,
  },
  corrections,
  findings,
  residualRisks,
  implementationRequirements,
  dependencies,
  fixtureArtifacts: {
    dualTrackGap: `${outputDirectoryRelative}/dual-track-gap.json`,
    mapLifecycleFixtures: `${outputDirectoryRelative}/map-lifecycle-fixtures.json`,
    mapResidualContract: `${outputDirectoryRelative}/map-residual-contract.json`,
    tierExtContract: `${outputDirectoryRelative}/tier-ext-contract.json`,
  },
  assertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts,
  },
};

if (evidenceDocument.summary.total !== beforeEvidenceAssertions.total) {
  throw new Error('evidence assertion summary mismatch');
}

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  const lines = text.endsWith('\n')
    ? text.split('\n').length - 1
    : text.split('\n').length;
  return {
    buffer,
    bytes: buffer.length,
    lines,
    sha256: sha256(buffer),
  };
}

function manifestEntry(relativePath, text) {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
}

const dualTrackGapText = stableJson(dualTrackGapDocument);
const mapLifecycleFixturesText = stableJson(mapLifecycleFixturesDocument);
const mapResidualContractText = stableJson(mapResidualContractDocument);
const tierExtContractText = stableJson(tierExtContractDocument);
const evidenceText = stableJson(evidenceDocument);
const computedTexts = new Map([
  ['dual-track-gap.json', dualTrackGapText],
  ['evidence.json', evidenceText],
  ['map-lifecycle-fixtures.json', mapLifecycleFixturesText],
  ['map-residual-contract.json', mapResidualContractText],
  ['tier-ext-contract.json', tierExtContractText],
]);

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptTextForIdentity = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: scriptTextForIdentity.endsWith('\n')
    ? scriptTextForIdentity.split('\n').length - 1
    : scriptTextForIdentity.split('\n').length,
  sha256: sha256(scriptBuffer),
};

const manifestDocument = {
  schema: 'gayax.e129.map-residuals-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e129-map-residuals-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  inputs: inputArtifacts,
  workspaceInputs: observedWorkspaceInputs,
  outputs: {
    dualTrackGap: manifestEntry(
      `${outputDirectoryRelative}/dual-track-gap.json`,
      dualTrackGapText,
    ),
    evidence: manifestEntry(`${outputDirectoryRelative}/evidence.json`, evidenceText),
    mapLifecycleFixtures: manifestEntry(
      `${outputDirectoryRelative}/map-lifecycle-fixtures.json`,
      mapLifecycleFixturesText,
    ),
    mapResidualContract: manifestEntry(
      `${outputDirectoryRelative}/map-residual-contract.json`,
      mapResidualContractText,
    ),
    tierExtContract: manifestEntry(
      `${outputDirectoryRelative}/tier-ext-contract.json`,
      tierExtContractText,
    ),
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary: READONLY_BOUNDARY,
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
if (evidenceText.includes(manifestHash)) {
  throw new Error('evidence.json unexpectedly contains the manifest hash');
}
computedTexts.set('manifest.json', manifestText);

const textNames = [...computedTexts.keys()].sort();
if (
  textNames.length !== OUTPUT_NAMES.length
  || !textNames.every((name, index) => name === declaredOutputNames[index])
) {
  throw new Error(
    `output file set mismatch: ${JSON.stringify({ textNames, OUTPUT_NAMES }, null, 2)}`,
  );
}

function inspectOutputDirectory() {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: null,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const dirents = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  const entries = dirents.map((entry) => entry.name);
  const unexpectedEntries = dirents
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = dirents
    .filter((entry) => (
      OUTPUT_NAMES.includes(entry.name)
      && (entry.isSymbolicLink() || !entry.isFile())
    ))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const missingExpectedEntries = OUTPUT_NAMES.filter((name) => !entries.includes(name));
  return {
    exists: true,
    directoryError: null,
    entries,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

const beforeWrite = inspectOutputDirectory();
if (
  beforeWrite.directoryError !== null
  || beforeWrite.unexpectedEntries.length !== 0
  || beforeWrite.expectedNonRegularEntries.length !== 0
) {
  throw new Error(
    `pre-write output shape violation: ${JSON.stringify(beforeWrite, null, 2)}`,
  );
}

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, fileName),
      computedTexts.get(fileName),
      { encoding: 'utf8' },
    );
  }
} else if (!beforeWrite.exists) {
  throw new Error(`output directory does not exist for readback: ${outputDirectory}`);
}

const afterWrite = inspectOutputDirectory();
const readbackMismatches = [];
const blockedEntries = new Set(
  afterWrite.expectedNonRegularEntries.map((entry) => entry.name),
);
for (const fileName of OUTPUT_NAMES) {
  const targetPath = path.join(outputDirectory, fileName);
  if (blockedEntries.has(fileName)) {
    readbackMismatches.push({
      entry: fileName,
      reason: 'non-regular-file-or-symlink',
    });
    continue;
  }
  if (!afterWrite.exists || afterWrite.missingExpectedEntries.includes(fileName)) {
    readbackMismatches.push({ entry: fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = Buffer.from(computedTexts.get(fileName), 'utf8');
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      entry: fileName,
      reason: onDisk.length === expected.length ? 'byte-mismatch' : 'length-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const shapeViolation =
  afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || !afterWrite.exists
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0;
if (
  shapeViolation
  || finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
  || finalAssertionSummary.total !== beforeEvidenceAssertions.total
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: finalAssertionSummary,
        readback: {
          directory: afterWrite,
          mismatches: readbackMismatches,
        },
      },
      null,
      2,
    ),
  );
}

const outputIdentity = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => {
    const identity = identityForText(computedTexts.get(fileName));
    return [
      fileName,
      {
        bytes: identity.bytes,
        lines: identity.lines,
        sha256: identity.sha256,
      },
    ];
  }),
);

const result = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  routeKey: ROUND.route,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  assertions: finalAssertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries: afterWrite.unexpectedEntries,
    expectedNonRegularEntries: afterWrite.expectedNonRegularEntries,
    missingExpectedEntries: afterWrite.missingExpectedEntries,
  },
  script: scriptIdentity,
  files: outputIdentity,
  counts,
};

process.stdout.write(`${stableJson(result)}`);
