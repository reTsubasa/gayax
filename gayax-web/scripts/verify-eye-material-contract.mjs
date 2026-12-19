import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

import {
  DYNAMIC_COLOR_TABLES,
  PRIMITIVE_PRESETS,
  VISUAL_SLOT_DEFINITIONS,
  buildEquipmentLookcodes,
  encodeLookcode,
  resolveAppearance,
} from '../src/appearance.js';
import { APPEARANCE_NIF_PARSE_OPTIONS } from '../src/appearance-mesh.js';
import {
  DEFAULT_BASE_VISUAL_SLOT_GROUPS,
  VISUAL_GROUP_CONFLICT_FAMILIES,
  composeVisibleGroups,
} from '../src/character-appearance.js';
import { parseNif, collectSceneLods } from '../src/nif-format.js';
import {
  characterFaceTextureId,
  isCharacterFacePrimitive,
  resolveCharacterFaceSelection,
} from '../public/character-face-format.js';
import {
  ACTOR_DYNAMIC_COLOR_BLEND_MODE,
  ACTOR_DYNAMIC_COLOR_RULES_SOURCE,
  characterTextureDrawLayers,
  resolveActorAppearanceTextures,
  resolveActorDynamicColors,
} from '../public/world-renderer.js';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-eye-material-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e105-eye-material';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const writeMode = process.argv.includes('--write');

const SCHEMA_VERSION = 1;
const SCHEMA_ID = 'gayax-e105-eye-material-evidence-v1';
const SCHEMA_DOCUMENT_ID =
  'https://gayax.local/schemas/reverse-e105-eye-material-evidence-v1.schema.json';
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 55,
  evidenceId: 'E105',
  issue: '#52',
  primaryRoute: 'RR-04-U06',
  moduleId: 'RR-04',
  status: 'B-partial',
  chain: 'A-B static chain',
});
const ROUTES = Object.freeze({
  primary: [ROUND.primaryRoute],
  associated: ['RF-04'],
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

function roundNumber(value, digits = 6) {
  return Number(Number(value).toFixed(digits));
}

function assert(id, condition, detail) {
  const passed = Boolean(condition);
  assertions.push({ id, passed, detail: String(detail) });
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function assertEqual(id, actual, expected) {
  assert(id, actual === expected, `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`);
}

function assertDeepEqual(id, actual, expected) {
  assertEqual(id, stableJson(actual), stableJson(expected));
}

const primarySpecs = Object.freeze([
  {
    id: 'client_bin',
    role: 'canonical-client-pe32',
    relativePath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  {
    id: 'content_json',
    role: 'normalized-content-catalog',
    relativePath: 'gayax-web/imports/gayax-content.json',
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  {
    id: 'lookcode_txt',
    role: 'client-lookcode-table',
    relativePath: 'gayax-web/imports/gayax-client/lang/936/lookcode.txt',
    bytes: 1_241,
    sha256: '1a205618fb76ef83a7353f151b62e666e6e30f55473e8c1ab0b7f75d11ed2bd9',
  },
]);

const dependencySpecs = Object.freeze([
  {
    id: 'character_assets_json',
    role: 'normalized-character-assets',
    relativePath: 'gayax-web/imports/gayax-character-assets.json',
    bytes: 685_267,
    sha256: 'c445bfc301018a80eca75b7e7effab1c7955aa365c37e3546c787ea8608cd6b8',
  },
  {
    id: 'character_assets_manifest',
    role: 'character-assets-manifest',
    relativePath: 'gayax-web/imports/gayax-character-assets.manifest.json',
    bytes: 236_942,
    sha256: '488c1d509d739b21ef414cf9f23ea6e900a47f7f543bd40505c97d5f3e728f88',
  },
  {
    id: 'appearance_assets_json',
    role: 'normalized-appearance-assets',
    relativePath: 'gayax-web/imports/gayax-appearance-assets.json',
    bytes: 358_238,
    sha256: '6c82c827bc1597417844a838ccd81368314b2079738ce87397a928244490b646',
  },
  {
    id: 'appearance_assets_manifest',
    role: 'appearance-assets-manifest',
    relativePath: 'gayax-web/imports/gayax-appearance-assets.manifest.json',
    bytes: 297_435,
    sha256: 'a013aa98212f6acd11c155480771c198ff2ecc3b60b91f7595e58c731ede393c',
  },
  {
    id: 'character_init_json',
    role: 'normalized-character-init',
    relativePath: 'gayax-web/imports/gayax-character-init.json',
    bytes: 1_292_677,
    sha256: '16ef3c6f3bb8a9087df4a6f78f88af7a828b6160d28b195e108eb3d08bab35f6',
  },
  {
    id: 'character_init_manifest',
    role: 'character-init-manifest',
    relativePath: 'gayax-web/imports/gayax-character-init.manifest.json',
    bytes: 5_436,
    sha256: 'f12a939e5a68dc505a571470c647dfecfcd50ab031486330f4836c9d23179272',
  },
  {
    id: 'lookcode_presets_json',
    role: 'normalized-lookcode-presets',
    relativePath: 'gayax-web/imports/gayax-lookcode-presets.json',
    bytes: 51_529,
    sha256: 'c0f261a5e6abdd277a40e4c6c828217de5ed7c85cd15e9cca5fea04c0444129a',
  },
  {
    id: 'lookcode_presets_manifest',
    role: 'lookcode-presets-manifest',
    relativePath: 'gayax-web/imports/gayax-lookcode-presets.manifest.json',
    bytes: 458,
    sha256: '5431cfada641f7a257cefa83c089540c034bd9d6167144793b9422aa419a797d',
  },
]);

const sourceSpecs = Object.freeze([
  {
    id: 'nif_format_source',
    role: 'nif-parser-source',
    relativePath: 'gayax-web/src/nif-format.js',
    bytes: 72_067,
    sha256: '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
  },
  {
    id: 'appearance_source',
    role: 'appearance-rules-source',
    relativePath: 'gayax-web/src/appearance.js',
    bytes: 76_847,
    sha256: 'f762cf03a88ac9bd0dcccf44d5c102311f1bb24136afa62eed4a65422c972f95',
  },
  {
    id: 'appearance_mesh_source',
    role: 'appearance-mesh-source',
    relativePath: 'gayax-web/src/appearance-mesh.js',
    bytes: 21_796,
    sha256: '4f49cc9047b091c431297ceb9ef311dba003c600b665a35780cbc6c32c67f756',
  },
  {
    id: 'character_appearance_source',
    role: 'character-appearance-source',
    relativePath: 'gayax-web/src/character-appearance.js',
    bytes: 35_153,
    sha256: '05e050cf6750e7285f23e00f13e981ade421a86056b611109919cb956a0e6675',
  },
  {
    id: 'lookcode_presets_source',
    role: 'lookcode-presets-source',
    relativePath: 'gayax-web/src/lookcode-presets.js',
    bytes: 6_342,
    sha256: 'd2e43dc6f41be474379cefb5f532e824538402eb0ecb9fb476980df9d15a2cdc',
  },
  {
    id: 'character_face_format_source',
    role: 'character-face-format-source',
    relativePath: 'gayax-web/public/character-face-format.js',
    bytes: 4_710,
    sha256: '8d583cbf9f3f687036aeee20ca9930f705a3573883d159c9cfc000390612fa8e',
  },
  {
    id: 'world_renderer_source',
    role: 'world-renderer-source',
    relativePath: 'gayax-web/public/world-renderer.js',
    bytes: 451_253,
    sha256: '42f8e12833a4c333348a3841da36d70060b7d785c50487a39fd72c117d3cdd0c',
  },
]);

function readIdentity(spec) {
  const filePath = path.join(projectRoot, spec.relativePath);
  assert(`input_exists_${spec.id}`, fs.existsSync(filePath), spec.relativePath);
  const data = fs.readFileSync(filePath);
  const digest = sha256(data);
  assertEqual(`input_bytes_${spec.id}`, data.length, spec.bytes);
  assertEqual(`input_sha256_${spec.id}`, digest, spec.sha256);
  return {
    id: spec.id,
    role: spec.role,
    path: spec.relativePath,
    bytes: data.length,
    sha256: digest,
    data,
  };
}

function publicIdentity(entry) {
  return {
    id: entry.id,
    role: entry.role,
    path: entry.path,
    bytes: entry.bytes,
    sha256: entry.sha256,
  };
}

function readReferencedIdentity(relativePath, expectedBytes, expectedSha, label) {
  const filePath = path.join(projectRoot, relativePath);
  assert(`referenced_exists_${label}`, fs.existsSync(filePath), relativePath);
  const data = fs.readFileSync(filePath);
  assertEqual(`referenced_bytes_${label}`, data.length, expectedBytes);
  assertEqual(`referenced_sha256_${label}`, sha256(data), expectedSha);
  return data;
}

const primary = Object.fromEntries(
  primarySpecs.map((spec) => [spec.id, readIdentity(spec)]),
);
const dependencies = Object.fromEntries(
  dependencySpecs.map((spec) => [spec.id, readIdentity(spec)]),
);
const sources = Object.fromEntries(
  sourceSpecs.map((spec) => [spec.id, readIdentity(spec)]),
);

const characterAssets = JSON.parse(
  dependencies.character_assets_json.data.toString('utf8'),
);
const appearanceAssets = JSON.parse(
  dependencies.appearance_assets_json.data.toString('utf8'),
);
const characterInit = JSON.parse(
  dependencies.character_init_json.data.toString('utf8'),
);
const lookcodePresets = JSON.parse(
  dependencies.lookcode_presets_json.data.toString('utf8'),
);
const content = JSON.parse(primary.content_json.data.toString('utf8'));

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
      name: buffer
        .subarray(offset, offset + 8)
        .toString('ascii')
        .replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }

  function locate(address) {
    const relativeAddress = address - imageBase;
    const section = sections.find(
      (candidate) => (
        relativeAddress >= candidate.virtualAddress
        && relativeAddress
          < candidate.virtualAddress + Math.max(candidate.virtualSize, candidate.rawSize)
      ),
    );
    if (!section) {
      return {
        section: null,
        delta: -1,
        fileOffset: -1,
        fileBacked: false,
      };
    }
    const delta = relativeAddress - section.virtualAddress;
    const fileOffset = section.rawOffset + delta;
    return {
      section: section.name,
      delta,
      fileOffset,
      fileBacked: delta < section.rawSize && fileOffset < buffer.length,
    };
  }

  function readVirtual(address, size, label = null) {
    const located = locate(address);
    assert(
      `${id}_virtual_read_${hex(address)}_${size}${label ? `_${label}` : ''}`,
      located.fileBacked && located.fileOffset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(located.fileOffset, located.fileOffset + size);
  }

  function scanDirectCalls(targetAddress) {
    const textSection = sections.find((entry) => entry.name === '.text');
    assert(`${id}_text_section_for_calls`, Boolean(textSection), '.text');
    const raw = buffer.subarray(
      textSection.rawOffset,
      textSection.rawOffset + Math.min(textSection.rawSize, textSection.virtualSize),
    );
    const hits = [];
    for (let offset = 0; offset <= raw.length - 5; offset += 1) {
      if (raw[offset] !== 0xe8) continue;
      const site = imageBase + textSection.virtualAddress + offset;
      const target = (site + 5 + raw.readInt32LE(offset + 1)) >>> 0;
      if (target === targetAddress) hits.push(site);
    }
    return hits;
  }

  return {
    id,
    imageBase,
    sections,
    locate,
    readVirtual,
    scanDirectCalls,
  };
}

const clientPe = parsePe(primary.client_bin.data, 'client_bin');

const CLIENT_SPANS = Object.freeze([
  ['FUN_004285d0', 0x004285d0, 720, '12e415069c36c3aa8a1e62a935eac91b105f9177b5265c8b44efbf8df5722c83'],
  ['FUN_004291f0', 0x004291f0, 4208, 'b0e4bd5a53b6d9563b6e2bbb0fe5e6e5348c7e04d35fc8df031b8ed7392a6c71'],
  ['FUN_0042b320', 0x0042b320, 2889, '9f22c05d26b1848d0bae0ed71ff4450a301215f5573108432ef4c5f15c184ae1'],
  ['FUN_0042be70', 0x0042be70, 304, '3b97d4e34c723f88f8115092f4b4b3f6511c1e85ba09250e01e692d3cc82ff8a'],
  ['FUN_0042bfa0', 0x0042bfa0, 485, '52abe2312ff01ac8fe27355470c56a8c6bc468c15417e234811648436905b8bc'],
  ['FUN_0042c1b0', 0x0042c1b0, 1008, 'a5ac42c3c8bdb2603e073c2fd0f4bcedf5e954b35dafd980006bb15e0c011ff9'],
  ['FUN_0042c5a0', 0x0042c5a0, 458, '67a5f3d0c45a9d3e73bbec7e66c9e963a44866b71fe807723544eb39f8d37951'],
  ['FUN_0042ca60', 0x0042ca60, 420, '9abdb6dd18357f397d33e507d0e6ae8d7217a4bba6be50343d78227bcdbe7eab'],
  ['slot21_face1000_window', 0x0042a200, 68, '47621a74da114c7da513548c28c9501f18e38fea5beb9bc2b3f6207262fced46'],
  ['slot2_head_call', 0x004295fb, 5, 'cd43f7005b12cf67ac2ab735ed03ae5f806579aedcb87ddd9841b07f100d2639'],
  ['slot3_ears_call', 0x0042962f, 5, '8f012a770db0612e92f5b5fab19c1b753c18b76084845effc1b8376d3fab981d'],
]);

const clientSpans = CLIENT_SPANS.map(([name, address, size, expectedSha]) => {
  const bytes = clientPe.readVirtual(address, size, name);
  const digest = sha256(bytes);
  assertEqual(`client_span_sha256_${name}`, digest, expectedSha);
  return {
    name,
    address: hex(address),
    size,
    sha256: digest,
    hex: size <= 68 ? bytes.toString('hex') : null,
  };
});

const slot21Window = clientPe.readVirtual(0x0042a200, 68, 'slot21_tail');
assert(
  'slot21_window_contains_face1000_tail',
  (
    slot21Window.toString('hex').includes('81c1e8030000')
    && slot21Window.toString('hex').includes('50516a158bcee8')
  ),
  'add ecx,0x3e8 + push 0x15 before FUN_0042bfa0 call',
);
assertEqual(
  'slot21_call_targets_42bfa0',
  ((0x0042a22a + 5 + clientPe.readVirtual(0x0042a22a, 5, 'slot21_target').readInt32LE(1)) >>> 0),
  0x0042bfa0,
);
assertEqual(
  'slot2_call_targets_42bfa0',
  ((0x004295fb + 5 + clientPe.readVirtual(0x004295fb, 5, 'slot2_target').readInt32LE(1)) >>> 0),
  0x0042bfa0,
);
assertEqual(
  'slot3_call_targets_42bfa0',
  ((0x0042962f + 5 + clientPe.readVirtual(0x0042962f, 5, 'slot3_target').readInt32LE(1)) >>> 0),
  0x0042bfa0,
);

const callsTo42bfa0 = clientPe.scanDirectCalls(0x0042bfa0);
assertEqual('calls_to_42bfa0_count', callsTo42bfa0.length, 24);
for (const [id, site] of [
  ['slot21', 0x0042a22a],
  ['slot2', 0x004295fb],
  ['slot3', 0x0042962f],
]) {
  assert(`calls_to_42bfa0_contains_${id}`, callsTo42bfa0.includes(site), hex(site));
}

const PALETTE_MEMORY_ANCHORS = Object.freeze([
  ['hairBeard33_source', 0x0081cc50],
  ['body65_source', 0x0081ce40],
  ['slot21_17_source', 0x0081d160],
  ['hairBeard33_runtime', 0x0081d22c],
  ['body65_runtime', 0x0081d2b8],
  ['slot21_17_runtime', 0x0081cdf8],
]);
const paletteMemoryAnchors = PALETTE_MEMORY_ANCHORS.map(([name, address]) => {
  const located = clientPe.locate(address);
  assert(`palette_anchor_${name}_section_data`, located.section === '.data', located.section);
  assert(`palette_anchor_${name}_bss`, located.fileBacked === false, JSON.stringify(located));
  return {
    name,
    address: hex(address),
    section: located.section,
    fileOffset: located.fileBacked ? located.fileOffset : null,
    fileBacked: located.fileBacked,
  };
});

function decodePng(buffer, label) {
  assert(
    `png_signature_${label}`,
    buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
    'PNG signature',
  );
  let offset = 8;
  let ihdr = null;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;
    if (type === 'IHDR') {
      ihdr = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        bitDepth: data[8],
        colorType: data[9],
        compression: data[10],
        filter: data[11],
        interlace: data[12],
      };
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }
  assert(`png_ihdr_${label}`, Boolean(ihdr), label);
  assert(`png_8bit_${label}`, ihdr.bitDepth === 8, ihdr.bitDepth);
  assert(`png_noninterlaced_${label}`, ihdr.interlace === 0, ihdr.interlace);
  assert(
    `png_rgb_or_rgba_${label}`,
    ihdr.colorType === 2 || ihdr.colorType === 6,
    ihdr.colorType,
  );
  const channels = ihdr.colorType === 6 ? 4 : 3;
  const stride = ihdr.width * channels;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  assertEqual(`png_raw_bytes_${label}`, raw.length, ihdr.height * (stride + 1));
  const pixels = Buffer.alloc(ihdr.height * stride);
  let cursor = 0;
  for (let y = 0; y < ihdr.height; y += 1) {
    const filter = raw[cursor];
    cursor += 1;
    for (let x = 0; x < stride; x += 1) {
      const source = raw[cursor];
      cursor += 1;
      const left = x >= channels ? pixels[y * stride + x - channels] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upperLeft = y > 0 && x >= channels
        ? pixels[(y - 1) * stride + x - channels]
        : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upperLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upperLeft);
        predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upperLeft;
      } else if (filter !== 0) {
        throw new Error(`unsupported PNG filter ${filter} in ${label}`);
      }
      pixels[y * stride + x] = (source + predictor) & 0xff;
    }
  }

  let alphaZero = 0;
  let alphaPartial = 0;
  let alphaFull = 0;
  let minRgb = 255;
  let maxRgb = 0;
  let redSum = 0;
  let greenSum = 0;
  let blueSum = 0;
  let visiblePixels = 0;
  const distinctColors = new Set();
  for (let index = 0; index < ihdr.width * ihdr.height; index += 1) {
    const red = pixels[index * channels];
    const green = pixels[index * channels + 1];
    const blue = pixels[index * channels + 2];
    const alpha = channels === 4 ? pixels[index * channels + 3] : 255;
    if (alpha === 0) alphaZero += 1;
    else if (alpha === 255) alphaFull += 1;
    else alphaPartial += 1;
    if (alpha > 0) {
      visiblePixels += 1;
      redSum += red;
      greenSum += green;
      blueSum += blue;
      minRgb = Math.min(minRgb, red, green, blue);
      maxRgb = Math.max(maxRgb, red, green, blue);
      if (distinctColors.size < 4096) {
        distinctColors.add((red << 16) | (green << 8) | blue);
      }
    }
  }
  const divisor = Math.max(1, visiblePixels);
  return {
    ...ihdr,
    channels,
    pixelCount: ihdr.width * ihdr.height,
    alphaZero,
    alphaPartial,
    alphaFull,
    visiblePixels,
    rgbMean: [
      Math.round(redSum / divisor),
      Math.round(greenSum / divisor),
      Math.round(blueSum / divisor),
    ],
    rgbMin: visiblePixels > 0 ? minRgb : null,
    rgbMax: visiblePixels > 0 ? maxRgb : null,
    distinctRgbSample: distinctColors.size,
  };
}

function parsePngHeader(buffer, label) {
  assert(
    `png_header_signature_${label}`,
    buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
    'PNG signature',
  );
  const length = buffer.readUInt32BE(8);
  assertEqual(`png_header_first_chunk_${label}`, buffer.subarray(12, 16).toString('ascii'), 'IHDR');
  const data = buffer.subarray(16, 16 + length);
  return {
    width: data.readUInt32BE(0),
    height: data.readUInt32BE(4),
    bitDepth: data[8],
    colorType: data[9],
    compression: data[10],
    filter: data[11],
    interlace: data[12],
  };
}

function parseDdsHeader(buffer, label) {
  assertEqual(`dds_magic_${label}`, buffer.subarray(0, 4).toString('ascii'), 'DDS ');
  return {
    bytes: buffer.length,
    sha256: sha256(buffer),
    height: buffer.readUInt32LE(12),
    width: buffer.readUInt32LE(16),
    mipMapCount: buffer.readUInt32LE(28),
    pixelFormatFlags: buffer.readUInt32LE(80),
    fourCc: buffer.subarray(84, 88).toString('ascii'),
    rgbBitCount: buffer.readUInt32LE(88),
  };
}

const playerCharacters = characterAssets.characters
  .filter((entry) => entry.category === 'player')
  .sort((left, right) => Number(left.id.slice(1)) - Number(right.id.slice(1)));
const playerModelNumbers = playerCharacters.map((entry) => Number(entry.id.slice(1)));
assertDeepEqual('player_model_numbers', playerModelNumbers, [1, 2, 4, 5, 7, 8, 10, 14, 16, 19, 23]);
assertEqual('player_character_count', playerCharacters.length, 11);
assertEqual('player_variant_count', characterAssets.summary.playerModelVariants, 22);

function uvBoundsFromFloat32(values, scope) {
  assert(`${scope}_values_even`, values.length % 2 === 0 && values.length > 0, values.length);
  let minU = Number.POSITIVE_INFINITY;
  let maxU = Number.NEGATIVE_INFINITY;
  let minV = Number.POSITIVE_INFINITY;
  let maxV = Number.NEGATIVE_INFINITY;
  for (let index = 0; index < values.length; index += 2) {
    const u = values[index];
    const v = values[index + 1];
    assert(
      `${scope}_finite_${index}`,
      Number.isFinite(u) && Number.isFinite(v),
      `${u},${v}`,
    );
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }
  return {
    minU: roundNumber(minU),
    maxU: roundNumber(maxU),
    minV: roundNumber(minV),
    maxV: roundNumber(maxV),
    spanU: roundNumber(maxU - minU),
    spanV: roundNumber(maxV - minV),
  };
}

function decodeFloat32ArrayBuffers(primitive, name, label = primitive.id) {
  const descriptor = primitive.bufferLayout?.[name];
  const encoded = primitive.buffers?.[name];
  assert(`buffer_descriptor_${label}_${name}`, Boolean(descriptor), name);
  assert(`buffer_encoded_${label}_${name}`, typeof encoded === 'string', name);
  const buffer = Buffer.from(encoded, 'base64');
  assertEqual(`buffer_item_size_${label}_${name}`, descriptor.itemSize, 2);
  assertEqual(`buffer_type_${label}_${name}`, descriptor.type, 'Float32Array');
  assertEqual(`buffer_count_bytes_${label}_${name}`, buffer.length, descriptor.count * 4);
  return new Float32Array(buffer.buffer, buffer.byteOffset, descriptor.count);
}

const forbiddenEyeShapePattern = /(?:^|[_\s-])(eye|eyeball|iris|pupil|eyelid|lid|brow)(?:$|[_\s-]|\d)/i;
const playerModelMatrix = [];
const allPlayerShapeNames = new Set();
const allPlayerPackagePrimitiveNames = new Set();
const eyeNodeInstances = [];
let playerNifCount = 0;
let eyeNodeInstanceCount = 0;
let playerModelPackageCount = 0;
let playerLodPrimitiveCount = 0;

for (const character of playerCharacters) {
  const modelNumber = Number(character.id.slice(1));
  const modelRecord = {
    model: modelNumber,
    characterId: character.id,
    variants: [],
  };
  for (const variant of ['hq', 'mq']) {
    const assetId = `${character.id}-${variant}`;
    const catalogModel = characterAssets.models.find((entry) => entry.assetId === assetId);
    assert(`catalog_model_${assetId}`, Boolean(catalogModel), assetId);
    assertEqual(`catalog_model_category_${assetId}`, catalogModel.category, 'player');
    assertEqual(`catalog_model_default_${assetId}`, catalogModel.defaultVariant, variant === 'hq');

    const nifPath = catalogModel.source.nifPath;
    const nifBuffer = readReferencedIdentity(
      `gayax-web/${nifPath}`,
      catalogModel.source.bytes,
      catalogModel.source.sha256,
      `player_nif_${assetId}`,
    );
    const parsed = parseNif(nifBuffer, { fileName: catalogModel.source.entryName });
    playerNifCount += 1;
    const nodes = parsed.nodes ?? [];
    const eyeNodes = nodes.filter((node) => node.name === 'Dummy_eye_l' || node.name === 'Dummy_eye_r');
    assertEqual(`eye_node_blocks_${assetId}`, eyeNodes.length, 4);
    assertEqual(
      `eye_node_l_blocks_${assetId}`,
      eyeNodes.filter((node) => node.name === 'Dummy_eye_l').length,
      2,
    );
    assertEqual(
      `eye_node_r_blocks_${assetId}`,
      eyeNodes.filter((node) => node.name === 'Dummy_eye_r').length,
      2,
    );

    const nodeByIndex = new Map(nodes.map((node) => [node.index, node]));
    const parentByIndex = new Map();
    for (const node of nodes) {
      for (const childIndex of node.children ?? []) {
        parentByIndex.set(childIndex, node.index);
      }
    }
    for (const eyeNode of eyeNodes) {
      eyeNodeInstanceCount += 1;
      assert(`eye_node_type_${assetId}_${eyeNode.index}`, eyeNode.type === 'NiNode', eyeNode.type);
      assert(`eye_node_parsed_${assetId}_${eyeNode.index}`, eyeNode.parsed === true, eyeNode.parsed);
      assert(
        `eye_node_empty_${assetId}_${eyeNode.index}`,
        Array.isArray(eyeNode.children) && eyeNode.children.length === 0,
        JSON.stringify(eyeNode.children),
      );
      assert(`eye_node_scale_${assetId}_${eyeNode.index}`, eyeNode.scale === 1, eyeNode.scale);
      const ancestorNames = [];
      let cursor = eyeNode.index;
      while (parentByIndex.has(cursor)) {
        cursor = parentByIndex.get(cursor);
        ancestorNames.push(nodeByIndex.get(cursor)?.name ?? '');
      }
      ancestorNames.reverse();
      assert(
        `eye_node_parent_${assetId}_${eyeNode.index}`,
        ancestorNames.at(-1) === 'Bip01 Head',
        ancestorNames.join('/'),
      );
      eyeNodeInstances.push({
        assetId,
        blockIndex: eyeNode.index,
        name: eyeNode.name,
        type: eyeNode.type,
        children: eyeNode.children.length,
        scale: eyeNode.scale,
        translation: eyeNode.translation.map((value) => roundNumber(value)),
        parentPath: ancestorNames.join('/'),
      });
    }

    const lods = Object.values(collectSceneLods(parsed)).sort((left, right) => left.index - right.index);
    assertEqual(`nif_lod_count_${assetId}`, lods.length, 2);
    const lodsSummary = [];
    for (const lod of lods) {
      assert(`nif_lod_shapes_${assetId}_${lod.index}`, lod.shapes.length > 0, lod.shapes.length);
      const shapeNames = lod.shapes.map((shape) => shape.name);
      for (const [shapeIndex, name] of shapeNames.entries()) {
        allPlayerShapeNames.add(name);
        assert(
          `no_eye_shape_${assetId}_${lod.index}_${shapeIndex}_${name}`,
          !forbiddenEyeShapePattern.test(name),
          name,
        );
      }
      const headShapes = lod.shapes.filter((shape) => shape.name === 'Head');
      assertEqual(`head_shape_count_${assetId}_${lod.index}`, headShapes.length, 1);
      const headShape = headShapes[0];
      const earsShapes = lod.shapes.filter((shape) => shape.name === 'Ears');
      assert(`ears_shape_max_one_${assetId}_${lod.index}`, earsShapes.length <= 1, earsShapes.length);
      const headMaterialName = headShape.material?.name ?? null;
      const headTextureName = headShape.textureInfo?.base?.file?.sourcePngFileName ?? null;
      const earsMaterialName = earsShapes[0]?.material?.name ?? null;
      const earsTextureName = earsShapes[0]?.textureInfo?.base?.file?.sourcePngFileName ?? null;
      assert(
        `head_texture_atlas_${assetId}_${lod.index}`,
        headTextureName === `${character.id}_03.png`,
        headTextureName,
      );
      if (earsShapes.length === 1) {
        assert(
          `ears_texture_atlas_${assetId}_${lod.index}`,
          earsTextureName === `${character.id}_03.png`,
          earsTextureName,
        );
      }
      const headUv = uvBoundsFromFloat32(
        headShape.geometry.uvSets[0],
        `${assetId}_lod${lod.index}_head`,
      );
      const earsUv = earsShapes.length === 1
        ? uvBoundsFromFloat32(
          earsShapes[0].geometry.uvSets[0],
          `${assetId}_lod${lod.index}_ears`,
        )
        : null;
      assert(`head_uv_wide_u_${assetId}_${lod.index}`, headUv.spanU >= 0.77, headUv.spanU);
      assert(`head_uv_wide_v_${assetId}_${lod.index}`, headUv.spanV >= 0.80, headUv.spanV);

      const sharedAtlasShapes = lod.shapes
        .filter((shape) => shape.textureInfo?.base?.file?.sourcePngFileName === headTextureName)
        .map((shape) => ({
          name: shape.name,
          material: shape.material?.name ?? null,
        }));
      assert(
        `shared_atlas_group_count_${assetId}_${lod.index}`,
        sharedAtlasShapes.length >= 10,
        sharedAtlasShapes.length,
      );
      lodsSummary.push({
        lod: lod.index,
        shapeCount: lod.shapes.length,
        head: {
          blockIndex: headShape.blockIndex,
          vertexCount: headShape.geometry.vertexCount,
          materialName: headMaterialName,
          textureId: headTextureName.replace(/\.png$/u, ''),
          uv: headUv,
        },
        ears: earsShapes.length === 1
          ? {
            blockIndex: earsShapes[0].blockIndex,
            vertexCount: earsShapes[0].geometry.vertexCount,
            materialName: earsMaterialName,
            textureId: earsTextureName.replace(/\.png$/u, ''),
            uv: earsUv,
          }
          : null,
        headEarsShareMaterial: earsShapes.length === 1 && earsMaterialName === headMaterialName,
        sharedAtlasShapes,
      });
    }
    assertDeepEqual(
      `head_material_lod_stable_${assetId}`,
      [lodsSummary[0].head.materialName, lodsSummary[1].head.materialName],
      [lodsSummary[0].head.materialName, lodsSummary[0].head.materialName],
    );
    assertDeepEqual(
      `ears_material_lod_stable_${assetId}`,
      [lodsSummary[0].ears?.materialName ?? null, lodsSummary[1].ears?.materialName ?? null],
      [lodsSummary[0].ears?.materialName ?? null, lodsSummary[0].ears?.materialName ?? null],
    );

    const packagePath = `gayax-web/${catalogModel.path}`;
    const packageBuffer = readReferencedIdentity(
      packagePath,
      catalogModel.bytes,
      catalogModel.sha256,
      `player_package_${assetId}`,
    );
    const modelPackage = JSON.parse(packageBuffer.toString('utf8'));
    playerModelPackageCount += 1;
    assertEqual(`package_id_${assetId}`, modelPackage.assetId, assetId);
    assertEqual(`package_lod_count_${assetId}`, modelPackage.lods.length, 2);
    const packageLods = [];
    for (const packageLod of modelPackage.lods) {
      playerLodPrimitiveCount += packageLod.primitives.length;
      const primitiveNames = packageLod.primitives.map((primitive) => primitive.name);
      for (const name of primitiveNames) allPlayerPackagePrimitiveNames.add(name);
      assert(
        `package_no_eye_shape_${assetId}_${packageLod.index}`,
        primitiveNames.every((name) => !forbiddenEyeShapePattern.test(name)),
        primitiveNames.filter((name) => forbiddenEyeShapePattern.test(name)).join(','),
      );
      const headPrimitives = packageLod.primitives.filter(
        (primitive) => primitive.name === 'Head',
      );
      assertEqual(`package_head_count_${assetId}_${packageLod.index}`, headPrimitives.length, 1);
      const headPrimitive = headPrimitives[0];
      assert(
        `package_head_face_predicate_${assetId}_${packageLod.index}`,
        isCharacterFacePrimitive(headPrimitive),
        JSON.stringify({
          shapeName: headPrimitive.shapeName,
          name: headPrimitive.name,
          group: headPrimitive.group,
        }),
      );
      const earsPrimitives = packageLod.primitives.filter(
        (primitive) => primitive.name === 'Ears',
      );
      assert(
        `package_ears_not_face_predicate_${assetId}_${packageLod.index}`,
        earsPrimitives.every((primitive) => !isCharacterFacePrimitive(primitive)),
        earsPrimitives.map((primitive) => primitive.name).join(','),
      );
      assertEqual(
        `package_head_material_${assetId}_${packageLod.index}`,
        headPrimitive.sourceMaterialName,
        lodsSummary[packageLod.index].head.materialName,
      );
      assertEqual(
        `package_head_texture_${assetId}_${packageLod.index}`,
        headPrimitive.textureId,
        lodsSummary[packageLod.index].head.textureId,
      );
      const uv = decodeFloat32ArrayBuffers(
        headPrimitive,
        'uvs',
        `${assetId}_package_lod${packageLod.index}`,
      );
      const packageUv = uvBoundsFromFloat32(
        uv,
        `${assetId}_package_lod${packageLod.index}_head`,
      );
      assertDeepEqual(
        `package_head_uv_matches_nif_${assetId}_${packageLod.index}`,
        packageUv,
        lodsSummary[packageLod.index].head.uv,
      );
      assertDeepEqual(
        `package_head_uv_shared_lod_${assetId}_${packageLod.index}`,
        packageUv,
        lodsSummary[packageLod.index].head.uv,
      );
      packageLods.push({
        lod: packageLod.index,
        primitiveCount: packageLod.primitives.length,
        vertexCount: packageLod.primitiveVertexCount ?? null,
        head: {
          primitiveId: headPrimitive.id,
          sourceMaterialName: headPrimitive.sourceMaterialName,
          textureId: headPrimitive.textureId,
          uv: packageUv,
        },
      });
    }
    modelRecord.variants.push({
      variant,
      assetId,
      sourceNif: {
        bytes: catalogModel.source.bytes,
        sha256: catalogModel.source.sha256,
      },
      packageBytes: catalogModel.bytes,
      packageSha256: catalogModel.sha256,
      sectionCount: nifBuffer.readUInt32LE(nifBuffer.readUInt32LE(0x3c) + 6),
      nodeCount: nodes.length,
      eyeNodeBlockCount: eyeNodes.length,
      lods: lodsSummary,
      packageLods,
      packagePrimitiveCount: modelPackage.lods.reduce(
        (sum, lod) => sum + lod.primitives.length,
        0,
      ),
    });
  }
  playerModelMatrix.push(modelRecord);
}

assertEqual('player_nif_count', playerNifCount, 22);
assertEqual('player_package_count', playerModelPackageCount, 22);
assertEqual('player_eye_node_block_instances', eyeNodeInstanceCount, 88);
assertEqual('player_package_lod_primitive_total', playerLodPrimitiveCount, 1020);
assertDeepEqual(
  'player_shape_name_set',
  [...allPlayerShapeNames].sort(),
  [
    'Beard01', 'Beard02', 'Beard03', 'Biped Object', 'Body', 'Bone',
    'Bone04', 'Bone05', 'Bone09', 'Bone14', 'Bone15', 'Bone20', 'Bone30',
    'Boots', 'Boots2', 'Boots3', 'Ears', 'Feet', 'Gloves01', 'Gloves02',
    'Gloves03', 'Hair01', 'Hair02', 'Hair03', 'Hair04', 'Hair05', 'Hair06',
    'Hands', 'Head', 'Hood', 'Legs', 'Longskirt', 'Mantle', 'Robebody',
    'Shortskirt',
  ],
);
assert(
  'player_no_eye_shapes',
  [...allPlayerShapeNames].every((name) => !forbiddenEyeShapePattern.test(name)),
  [...allPlayerShapeNames].filter((name) => forbiddenEyeShapePattern.test(name)).join(','),
);
assert(
  'player_package_no_eye_shapes',
  [...allPlayerPackagePrimitiveNames].every((name) => !forbiddenEyeShapePattern.test(name)),
  [...allPlayerPackagePrimitiveNames].filter((name) => forbiddenEyeShapePattern.test(name)).join(','),
);

const headMaterialCounts = {};
const headEarsMaterialStats = {
  totalVariantFiles: 22,
  sharedMaterialFiles: [],
  differentMaterialFiles: [],
  missingEarsFiles: [],
};
for (const model of playerModelMatrix) {
  for (const variant of model.variants) {
    const headMaterial = variant.lods[0].head.materialName;
    headMaterialCounts[headMaterial] = (headMaterialCounts[headMaterial] ?? 0) + 1;
    if (!variant.lods[0].ears) {
      headEarsMaterialStats.missingEarsFiles.push(variant.assetId);
    } else if (variant.lods[0].headEarsShareMaterial) {
      headEarsMaterialStats.sharedMaterialFiles.push(variant.assetId);
    } else {
      headEarsMaterialStats.differentMaterialFiles.push(variant.assetId);
    }
  }
}
assertDeepEqual('head_material_name_counts', headMaterialCounts, {
  face: 16,
  face1: 2,
  'framingoo #8': 2,
  '17 - Default': 1,
  long: 1,
});
assertDeepEqual(
  'head_ears_material_relationship',
  {
    shared: headEarsMaterialStats.sharedMaterialFiles.length,
    different: headEarsMaterialStats.differentMaterialFiles.length,
    missing: headEarsMaterialStats.missingEarsFiles.length,
  },
  { shared: 10, different: 10, missing: 2 },
);
assertDeepEqual('missing_ears_variants', headEarsMaterialStats.missingEarsFiles.sort(), [
  'p0010-hq',
  'p0010-mq',
]);
const playerHeadUvSpanCases = playerModelMatrix.flatMap((model) => (
  model.variants.flatMap((variant) => (
    variant.lods.map((lod) => ({
      assetId: variant.assetId,
      lod: lod.lod,
      spanU: lod.head.uv.spanU,
      spanV: lod.head.uv.spanV,
    }))
  ))
));
const minPlayerHeadUvSpanU = playerHeadUvSpanCases.reduce(
  (minimum, entry) => (entry.spanU < minimum.spanU ? entry : minimum),
);
const minPlayerHeadUvSpanV = playerHeadUvSpanCases.reduce(
  (minimum, entry) => (entry.spanV < minimum.spanV ? entry : minimum),
);
const minPlayerHeadUvSpan = {
  count: playerHeadUvSpanCases.length,
  u: roundNumber(minPlayerHeadUvSpanU.spanU, 4),
  v: roundNumber(minPlayerHeadUvSpanV.spanV, 4),
  uAssetId: minPlayerHeadUvSpanU.assetId,
  uLod: minPlayerHeadUvSpanU.lod,
  vAssetId: minPlayerHeadUvSpanV.assetId,
  vLod: minPlayerHeadUvSpanV.lod,
};
assertDeepEqual('all_player_head_min_uv_span', minPlayerHeadUvSpan, {
  count: 44,
  u: 0.7741,
  v: 0.8027,
  uAssetId: 'p0019-hq',
  uLod: 0,
  vAssetId: 'p0010-hq',
  vLod: 0,
});

const faceDirectory = path.join(projectRoot, 'gayax-web', 'imports', 'gayax-character-assets', 'faces');
const faceDirectoryNames = fs
  .readdirSync(faceDirectory)
  .filter((name) => name.toLowerCase().endsWith('.png'))
  .sort();
assertEqual('face_directory_count', faceDirectoryNames.length, 39);

const faceCatalogByFile = new Map(
  characterAssets.faces.textures.map((entry) => [entry.fileName, entry]),
);
assertEqual('face_catalog_texture_count', characterAssets.faces.textures.length, 39);
assertEqual('face_catalog_model_count', characterAssets.faces.models.length, 11);
assertEqual(
  'face_catalog_mapping_formula',
  characterAssets.faces.mapping.formula,
  'faceTextureId = 256 + (model - 1) * 16 + face',
);

const expectedFaceFiles = [];
const faceModelMatrix = [];
for (const modelNumber of playerModelNumbers) {
  const characterId = `p${String(modelNumber).padStart(4, '0')}`;
  const modelCatalog = characterAssets.faces.models.find((entry) => entry.model === modelNumber);
  assert(`face_model_catalog_${characterId}`, Boolean(modelCatalog), characterId);
  const discovered = [];
  for (let face = 0; face < 16; face += 1) {
    const textureId = 256 + (modelNumber - 1) * 16 + face;
    const fileName = `${String(textureId).padStart(4, '0')}.png`;
    const selected = resolveCharacterFaceSelection({ modelId: characterId, face });
    if (faceDirectoryNames.includes(fileName)) {
      discovered.push({ face, textureId, fileName });
      expectedFaceFiles.push(fileName);
      assert(`face_selection_${characterId}_${face}`, Boolean(selected), `${characterId}/${face}`);
      assertEqual(
        `face_selection_texture_${characterId}_${face}`,
        selected.textureId,
        textureId,
      );
      assertEqual(
        `face_selection_file_${characterId}_${face}`,
        selected.fileName,
        fileName,
      );
      assertEqual(
        `face_texture_id_function_${characterId}_${face}`,
        characterFaceTextureId(modelNumber, face),
        textureId,
      );
    } else {
      assertEqual(
        `face_invalid_selection_${characterId}_${face}`,
        selected,
        null,
      );
    }
  }
  assertDeepEqual(
    `face_indices_catalog_${characterId}`,
    discovered.map((entry) => entry.face),
    modelCatalog.faceIndices,
  );
  assertEqual(`face_base_${characterId}`, modelCatalog.faceBase, 256 + (modelNumber - 1) * 16);
  assertEqual(`face_model_id_${characterId}`, modelCatalog.characterId, characterId);
  faceModelMatrix.push({
    model: modelNumber,
    characterId,
    faceBase: modelCatalog.faceBase,
    faceIndices: discovered.map((entry) => entry.face),
    textureIds: discovered.map((entry) => entry.textureId),
  });
}
assertEqual('face_expected_file_count', expectedFaceFiles.length, 39);
assertDeepEqual('face_directory_matches_formula', faceDirectoryNames, [...expectedFaceFiles].sort());

const facePageEntries = [];
for (const fileName of faceDirectoryNames) {
  const catalogEntry = faceCatalogByFile.get(fileName);
  assert(`face_catalog_entry_${fileName}`, Boolean(catalogEntry), fileName);
  const relativePath = `gayax-web/${catalogEntry.path}`;
  const buffer = readReferencedIdentity(
    relativePath,
    catalogEntry.bytes,
    catalogEntry.sha256,
    `face_${catalogEntry.id}`,
  );
  const stats = decodePng(buffer, `face_${catalogEntry.id}`);
  assertEqual(`face_width_${catalogEntry.id}`, stats.width, 128);
  assertEqual(`face_height_${catalogEntry.id}`, stats.height, 128);
  assertEqual(`face_catalog_width_${catalogEntry.id}`, catalogEntry.width, stats.width);
  assertEqual(`face_catalog_height_${catalogEntry.id}`, catalogEntry.height, stats.height);
  assertEqual(`face_catalog_color_${catalogEntry.id}`, catalogEntry.colorType, stats.colorType);
  assert(`face_visible_pixels_${catalogEntry.id}`, stats.visiblePixels > 0, stats.visiblePixels);
  assert(
    `face_nonuniform_${catalogEntry.id}`,
    stats.rgbMin !== stats.rgbMax,
    `${stats.rgbMin}..${stats.rgbMax}`,
  );
  facePageEntries.push({
    id: catalogEntry.id,
    textureId: catalogEntry.textureId,
    model: catalogEntry.model,
    faceIndex: catalogEntry.faceIndex,
    fileName,
    bytes: buffer.length,
    sha256: catalogEntry.sha256,
    derivedFromDds: catalogEntry.derivedFromDds,
    width: stats.width,
    height: stats.height,
    bitDepth: stats.bitDepth,
    colorType: stats.colorType,
    alphaZero: stats.alphaZero,
    alphaPartial: stats.alphaPartial,
    alphaFull: stats.alphaFull,
    rgbMean: stats.rgbMean,
    rgbMin: stats.rgbMin,
    rgbMax: stats.rgbMax,
    distinctRgbSample: stats.distinctRgbSample,
  });
}

const face0546 = facePageEntries.find((entry) => entry.id === '0546');
const face0546Catalog = faceCatalogByFile.get('0546.png');
assert('face_0546_present', Boolean(face0546), '0546');
assert('face_0546_catalog_present', Boolean(face0546Catalog), '0546.png');
assertEqual('face_0546_derived_from_dds', face0546.derivedFromDds, true);
assertEqual('face_0546_output_alpha_zero', face0546.alphaZero, 0);
assertEqual('face_0546_output_alpha_full', face0546.alphaFull, 16384);
assertEqual('face_0546_output_channels', face0546.colorType, 6);
const sourceFace0546Path = 'gayax-web/imports/gayax-character-assets/source/faces/png/0546.png';
const sourceFace0546Buffer = fs.readFileSync(path.join(projectRoot, sourceFace0546Path));
assertEqual('face_0546_source_png_bytes', sourceFace0546Buffer.length, 29666);
assertEqual(
  'face_0546_source_png_sha256',
  sha256(sourceFace0546Buffer),
  face0546Catalog.transparentPngSha256,
);
const sourceFace0546 = decodePng(sourceFace0546Buffer, 'source_0546');
assertEqual('face_0546_source_png_width', sourceFace0546.width, 128);
assertEqual('face_0546_source_png_height', sourceFace0546.height, 128);
assertEqual('face_0546_source_png_alpha_zero', sourceFace0546.alphaZero, 16384);
assertEqual('face_0546_source_png_visible', sourceFace0546.visiblePixels, 0);
const sourceFace0546DdsPath = 'gayax-web/imports/gayax-character-assets/source/faces/dds/0546.dds';
const sourceFace0546DdsBuffer = fs.readFileSync(path.join(projectRoot, sourceFace0546DdsPath));
assertEqual('face_0546_source_dds_bytes', sourceFace0546DdsBuffer.length, 22000);
assertEqual(
  'face_0546_source_dds_sha256',
  sha256(sourceFace0546DdsBuffer),
  face0546Catalog.sourceDdsSha256,
);
const sourceFace0546Dds = parseDdsHeader(
  sourceFace0546DdsBuffer,
  '0546',
);
assertEqual('face_0546_dds_width', sourceFace0546Dds.width, 128);
assertEqual('face_0546_dds_height', sourceFace0546Dds.height, 128);
assertEqual('face_0546_dds_fourcc', sourceFace0546Dds.fourCc, 'DXT5');
assertEqual('face_0546_dds_mipmaps', sourceFace0546Dds.mipMapCount, 8);
const faceRgbaPages = facePageEntries
  .filter((entry) => entry.colorType === 6)
  .map((entry) => entry.id);
assertDeepEqual('face_rgba_page_ids', faceRgbaPages, [
  '0400',
  '0401',
  '0402',
  '0496',
  '0497',
  '0498',
  '0546',
  '0608',
  '0609',
  '0610',
]);
assertEqual(
  'face_rgb_page_count',
  facePageEntries.filter((entry) => entry.colorType === 2).length,
  29,
);
const faceTransparentPages = facePageEntries
  .filter((entry) => entry.alphaZero > 0 || entry.alphaPartial > 0)
  .map((entry) => entry.id);
assertDeepEqual('face_transparent_page_ids', faceTransparentPages, [
  '0400',
  '0401',
  '0402',
  '0496',
  '0497',
  '0498',
]);
assertDeepEqual(
  'face_transparent_alpha_groups',
  ['0400', '0401', '0402', '0496', '0497', '0498'].map((id) => {
    const entry = facePageEntries.find((candidate) => candidate.id === id);
    return [entry.id, entry.alphaZero, entry.alphaPartial, entry.alphaFull];
  }),
  [
    ['0400', 4980, 463, 10941],
    ['0401', 4980, 463, 10941],
    ['0402', 4980, 463, 10941],
    ['0496', 6368, 661, 9355],
    ['0497', 6368, 661, 9355],
    ['0498', 6368, 661, 9355],
  ],
);
assertDeepEqual(
  'face_opaque_rgba_alpha_groups',
  ['0546', '0608', '0609', '0610'].map((id) => {
    const entry = facePageEntries.find((candidate) => candidate.id === id);
    return [entry.id, entry.colorType, entry.alphaZero, entry.alphaPartial, entry.alphaFull];
  }),
  [
    ['0546', 6, 0, 0, 16384],
    ['0608', 6, 0, 0, 16384],
    ['0609', 6, 0, 0, 16384],
    ['0610', 6, 0, 0, 16384],
  ],
);

const atlasMatrix = [];
for (const character of playerCharacters) {
  const catalogModel = characterAssets.models.find((entry) => entry.assetId === `${character.id}-hq`);
  const modelPackage = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'gayax-web', catalogModel.path), 'utf8'),
  );
  const textureCatalog = modelPackage.textures.find(
    (entry) => entry.id === `${character.id}_03`,
  );
  assert(`atlas_texture_catalog_${character.id}`, Boolean(textureCatalog), character.id);
  const buffer = readReferencedIdentity(
    `gayax-web/${textureCatalog.path}`,
    textureCatalog.bytes,
    textureCatalog.sha256,
    `atlas_${character.id}`,
  );
  const stats = decodePng(buffer, `atlas_${character.id}`);
  assertEqual(`atlas_catalog_width_${character.id}`, stats.width, textureCatalog.width);
  assertEqual(`atlas_catalog_height_${character.id}`, stats.height, textureCatalog.height);
  atlasMatrix.push({
    model: Number(character.id.slice(1)),
    characterId: character.id,
    textureId: textureCatalog.id,
    bytes: buffer.length,
    sha256: textureCatalog.sha256,
    width: stats.width,
    height: stats.height,
    colorType: stats.colorType,
    alphaZero: stats.alphaZero,
    alphaPartial: stats.alphaPartial,
    alphaFull: stats.alphaFull,
    rgbMean: stats.rgbMean,
  });
}
assertEqual('atlas_matrix_count', atlasMatrix.length, 11);

const p0001Hq = playerModelMatrix.find((entry) => entry.characterId === 'p0001').variants.find(
  (entry) => entry.variant === 'hq',
);
assertDeepEqual('p0001_head_uv_lod0', p0001Hq.lods[0].head.uv, {
  minU: 0.007123,
  maxU: 0.997401,
  minV: 0.034286,
  maxV: 0.978867,
  spanU: 0.990278,
  spanV: 0.944581,
});
assertDeepEqual('p0001_ears_uv_lod0', p0001Hq.lods[0].ears.uv, {
  minU: 0.007173,
  maxU: 0.393364,
  minV: 0.891539,
  maxV: 0.990954,
  spanU: 0.386191,
  spanV: 0.099415,
});
assertEqual('p0001_head_ears_share_material', p0001Hq.lods[0].headEarsShareMaterial, true);
const p0001EyeTranslations = eyeNodeInstances
  .filter((entry) => entry.assetId === 'p0001-hq')
  .map((entry) => ({ name: entry.name, translation: entry.translation }));
assertDeepEqual('p0001_eye_translations_lod0_and_lod1', p0001EyeTranslations, [
  { name: 'Dummy_eye_l', translation: [11.359076, 10.900725, 3.830502] },
  { name: 'Dummy_eye_r', translation: [11.359077, 10.900751, -3.730034] },
  { name: 'Dummy_eye_l', translation: [11.359107, 10.900725, 3.830502] },
  { name: 'Dummy_eye_r', translation: [11.359077, 10.900753, -3.730034] },
]);

const appearanceNifDirectory = path.join(
  projectRoot,
  'gayax-web',
  'imports',
  'gayax-appearance-assets',
  'nif',
);
const appearanceNifCatalog = appearanceAssets.nifs;
assertEqual('appearance_nif_catalog_count', appearanceNifCatalog.length, 248);
let parsedAppearanceNifCount = 0;
let appearanceNifShapeCount = 0;
const itemMaterialNames = new Map();
const itemMaterialTextures = new Map();
const itemMaterialFiles = new Map();
let itemAlphaPropertyCount = 0;
let itemAlphaBlendCount = 0;
let itemAlphaTestOnlyCount = 0;
let itemFilesWithAlphaProperty = 0;
let itemFilesWithControllerBlocks = 0;
for (const entry of appearanceNifCatalog) {
  const relativePath = `gayax-web/${entry.output}`;
  const buffer = readReferencedIdentity(
    relativePath,
    entry.bytes,
    entry.sha256,
    `item_nif_${entry.id}`,
  );
  const parsed = parseNif(buffer, {
    ...APPEARANCE_NIF_PARSE_OPTIONS,
    fileName: entry.fileName,
  });
  parsedAppearanceNifCount += 1;
  assertEqual(`item_nif_parse_status_${entry.id}`, entry.parseStatus, 'parsed');
  const lodEntries = Object.values(collectSceneLods(parsed)).sort(
    (left, right) => left.index - right.index,
  );
  assert(`item_nif_lods_${entry.id}`, lodEntries.length >= 1, lodEntries.length);
  const shapes = lodEntries[0].shapes;
  assertEqual(`item_nif_shapes_count_${entry.id}`, shapes.length, entry.summary.shapeCount);
  appearanceNifShapeCount += shapes.length;
  let fileAlphaProperties = 0;
  for (const block of parsed.blocks) {
    if (block.type === 'NiAlphaProperty') {
      itemAlphaPropertyCount += 1;
      fileAlphaProperties += 1;
      if (block.decoded?.blend) itemAlphaBlendCount += 1;
      if (block.decoded?.test && !block.decoded?.blend) itemAlphaTestOnlyCount += 1;
    }
    if (
      block.type === 'NiUVController'
      || block.type === 'NiPathController'
      || block.type === 'NiAlphaController'
    ) {
      itemFilesWithControllerBlocks += 1;
      break;
    }
  }
  if (fileAlphaProperties > 0) itemFilesWithAlphaProperty += 1;
  for (const shape of shapes) {
    const materialName = shape.material?.name ?? '<none>';
    itemMaterialNames.set(materialName, (itemMaterialNames.get(materialName) ?? 0) + 1);
    const textureName = (
      shape.textureInfo?.base?.file?.normalizedFileName
      ?? shape.textureInfo?.base?.source?.sourceFileName
      ?? '<none>'
    );
    if (!itemMaterialTextures.has(materialName)) {
      itemMaterialTextures.set(materialName, new Set());
    }
    itemMaterialTextures.get(materialName).add(textureName);
    if (!itemMaterialFiles.has(materialName)) {
      itemMaterialFiles.set(materialName, new Set());
    }
    itemMaterialFiles.get(materialName).add(entry.id);
  }
}
assertEqual('appearance_nifs_parsed_live', parsedAppearanceNifCount, 248);
assertEqual('appearance_nif_shape_total_live', appearanceNifShapeCount, 356);
assertEqual('appearance_nif_shape_total_catalog', appearanceAssets.summary.totalShapes, 356);
assertEqual('appearance_nif_material_name_count', itemMaterialNames.size, 59);
const crossFileReusedMaterialNames = [...itemMaterialFiles.entries()]
  .filter(([, files]) => files.size > 1)
  .map(([material]) => material)
  .sort();
assertEqual(
  'appearance_nif_reused_material_name_count',
  crossFileReusedMaterialNames.length,
  29,
);
const crossTextureMaterialNames = [...itemMaterialTextures.entries()]
  .filter(([, textures]) => textures.size > 1)
  .map(([material, textures]) => ({
    material,
    textureCount: textures.size,
    textures: [...textures].sort(),
  }))
  .sort((left, right) => (
    right.textureCount - left.textureCount
    || left.material.localeCompare(right.material)
  ));
assertEqual('cross_texture_material_name_count', crossTextureMaterialNames.length, 6);
assertEqual('item_alpha_property_block_count', itemAlphaPropertyCount, 39);
assertEqual('item_alpha_blend_block_count', itemAlphaBlendCount, 30);
assertEqual('item_alpha_test_only_block_count', itemAlphaTestOnlyCount, 9);
assertEqual('item_alpha_property_file_count', itemFilesWithAlphaProperty, 38);
assertEqual('item_controller_file_count', itemFilesWithControllerBlocks, 5);

const appearanceTextureHeaders = [];
for (const entry of appearanceAssets.textures) {
  const buffer = readReferencedIdentity(
    `gayax-web/${entry.output}`,
    entry.bytes,
    entry.sha256,
    `item_texture_${entry.id}`,
  );
  const header = parsePngHeader(buffer, `item_texture_${entry.id}`);
  assertDeepEqual(`item_texture_header_${entry.id}`, header, entry.header);
  appearanceTextureHeaders.push({
    id: entry.id,
    bytes: entry.bytes,
    sha256: entry.sha256,
    derivedFromDds: entry.derivedFromDds,
    width: header.width,
    height: header.height,
    colorType: header.colorType,
  });
}
assertEqual('appearance_texture_count', appearanceTextureHeaders.length, 112);
for (const entry of appearanceAssets.nifTextures) {
  const buffer = readReferencedIdentity(
    `gayax-web/${entry.output}`,
    entry.bytes,
    entry.sha256,
    `item_nif_texture_${entry.id}`,
  );
  const header = parsePngHeader(buffer, `item_nif_texture_${entry.id}`);
  assertDeepEqual(`item_nif_texture_header_${entry.id}`, header, entry.header);
}
assertEqual('appearance_nif_texture_count', appearanceAssets.nifTextures.length, 14);

const itemDefinitions = content.itemDefinitions;
const itemById = new Map(itemDefinitions.map((entry) => [entry.id, entry]));
assertEqual('content_item_count', itemDefinitions.length, 11_761);

let itemZeroLookModelCount = 0;
let itemMissingLookCount = 0;
let itemPrimitiveLookModelCount = 0;
let itemNifLookModelCount = 0;
let itemEquipableCount = 0;
const itemPrimitiveModels = new Set();
const itemNifModels = new Set();
const itemLookTextures = new Set();
const itemCategoryCounts = {};
for (const item of itemDefinitions) {
  if (!item.look) {
    itemMissingLookCount += 1;
  } else {
    const model = Number(item.look.model ?? 0);
    const texture = Number(item.look.texture ?? 0);
    if (model === 0) itemZeroLookModelCount += 1;
    else if (model < 100) {
      itemPrimitiveLookModelCount += 1;
      itemPrimitiveModels.add(model);
    } else {
      itemNifLookModelCount += 1;
      itemNifModels.add(model);
    }
    if (texture > 0) itemLookTextures.add(texture);
  }
  if ((Number(item.equipmentSlotMask) >>> 0) !== 0) itemEquipableCount += 1;
  const category = item.category ?? 'null';
  itemCategoryCounts[category] = (itemCategoryCounts[category] ?? 0) + 1;
}
assertEqual('item_missing_look_count', itemMissingLookCount, 0);
assertEqual('item_zero_look_model_count', itemZeroLookModelCount, 3391);
assertEqual('item_primitive_look_count', itemPrimitiveLookModelCount, 3478);
assertEqual('item_nif_look_count', itemNifLookModelCount, 4892);
assertEqual('item_equipable_count', itemEquipableCount, 9168);
assertDeepEqual(
  'content_primitive_models_match_catalog',
  [...itemPrimitiveModels].sort((left, right) => left - right),
  appearanceAssets.referenceSets.allItems.primitiveModels,
);
assertDeepEqual(
  'content_nif_models_match_catalog',
  [...itemNifModels].sort((left, right) => left - right),
  appearanceAssets.referenceSets.allItems.itemModels,
);
assertDeepEqual(
  'content_textures_match_catalog',
  [...itemLookTextures].sort((left, right) => left - right),
  appearanceAssets.referenceSets.allItems.textures,
);
assertEqual('catalog_zero_look_count', appearanceAssets.referenceSets.allItems.zeroLookCount, 3391);
assertDeepEqual(
  'catalog_missing_textures',
  appearanceAssets.referenceSets.allItems.missingTextures,
  [121, 126],
);
assertDeepEqual(
  'dds_derived_item_textures',
  appearanceAssets.summary.ddsDerivedTextureIds,
  [136, 137, 138, 139],
);

const defaultEquipmentItems = characterInit.characterDefaults.items;
const defaultEquipmentIds = [
  ...defaultEquipmentItems.base,
  ...Object.values(defaultEquipmentItems.byClass).flat(),
  ...Object.values(defaultEquipmentItems.byRaceAndGender).flatMap(
    (entry) => Object.values(entry).flat(),
  ),
];
const uniqueDefaultEquipmentIds = [...new Set(defaultEquipmentIds)].sort(
  (left, right) => left - right,
);
assertEqual('default_equipment_reference_occurrences', defaultEquipmentIds.length, 49);
assertEqual('default_equipment_unique_items', uniqueDefaultEquipmentIds.length, 43);
assertDeepEqual(
  'default_equipment_catalog_ids_match',
  uniqueDefaultEquipmentIds,
  appearanceAssets.referenceSets.defaultEquipment.catalogItemIds,
);
assert(
  'default_equipment_items_exist',
  uniqueDefaultEquipmentIds.every((id) => itemById.has(id)),
  uniqueDefaultEquipmentIds.filter((id) => !itemById.has(id)).join(','),
);
assertEqual('lookcode_preset_record_count', lookcodePresets.recordCount, 73);
assertEqual('lookcode_preset_block_count', lookcodePresets.blockCount, 19);
assertEqual('lookcode_preset_class_count', lookcodePresets.classRecordCount, 36);
assertEqual('lookcode_preset_race_count', lookcodePresets.raceRecordCount, 37);
const slot21PresetModels = {};
for (const block of lookcodePresets.blocks) {
  for (const record of block.records) {
    if (record.slot !== 21) continue;
    const model = record.decoded.model;
    slot21PresetModels[model] = (slot21PresetModels[model] ?? 0) + 1;
  }
}
assertDeepEqual('lookcode_preset_slot21_models', slot21PresetModels, { 3: 3, 11: 13 });

const item1237 = itemById.get(1237);
const item1238 = itemById.get(1238);
assert('item_1237_exists', Boolean(item1237), '1237');
assert('item_1238_exists', Boolean(item1238), '1238');
assertDeepEqual('item_1237_contract', {
  equipmentSlotMask: item1237.equipmentSlotMask,
  name: item1237.name,
  englishName: item1237.englishName,
  look: item1237.look,
}, {
  equipmentSlotMask: 262144,
  name: '北海之国男子上衣',
  englishName: 'Woden Male Coat',
  look: {
    model: 1,
    texture: 4,
    effect: 0,
    sound: 0,
    transition: 0,
    objectColor: 0,
    feature: 0,
  },
});
assertDeepEqual('item_1238_contract', {
  equipmentSlotMask: item1238.equipmentSlotMask,
  name: item1238.name,
  englishName: item1238.englishName,
  look: item1238.look,
}, {
  equipmentSlotMask: 2097152,
  name: '北海之国男子裤',
  englishName: 'Woden Male Skirt',
  look: {
    model: 11,
    texture: 4,
    effect: 0,
    sound: 0,
    transition: 0,
    objectColor: 0,
    feature: 0,
  },
});

const expectedSourceAnchors = Object.freeze([
  ['character_face_format_source', "CHARACTER_FACE_MATERIAL_SHAPE_NAME = 'Head'"],
  ['character_face_format_source', 'primitive?.shapeName'],
  ['character_face_format_source', 'primitive?.name'],
  ['character_face_format_source', 'primitive?.group'],
  ['world_renderer_source', 'if (sub.isFaceMaterial && faceTexture)'],
  ['world_renderer_source', 'const overlayDrawTexture = includeBlended'],
  ['world_renderer_source', 'return [baseTexture, overlayTexture];'],
  ['world_renderer_source', 'texel.rgb * uDynamicColor'],
  ['world_renderer_source', "ACTOR_DYNAMIC_COLOR_BLEND_MODE = 'gpu-multiply-approximation'"],
  ['world_renderer_source', 'entry.index === 0'],
  ['world_renderer_source', 'groupByVisualSlot'],
  ['appearance_source', "specialPath: 'face-all'"],
  ['appearance_source', 'slot21_17: buildColorTable'],
  ['character_appearance_source', 'VISUAL_GROUP_CONFLICT_FAMILIES'],
  ['character_appearance_source', 'runtimeApplied: false'],
]);
const sourceAnchors = expectedSourceAnchors.map(([sourceId, needle]) => {
  const text = sources[sourceId].data.toString('utf8');
  const offset = text.indexOf(needle);
  assert(`source_anchor_${sourceId}_${sha256(needle).slice(0, 10)}`, offset >= 0, needle);
  return {
    sourceId,
    needle,
    found: true,
    line: text.slice(0, offset).split(/\r?\n/u).length,
  };
});

const colorSlotPartition = Object.values(DYNAMIC_COLOR_TABLES)
  .flatMap((table) => table.slots)
  .sort((left, right) => left - right);
assertDeepEqual(
  'dynamic_color_slot_partition',
  colorSlotPartition,
  Array.from({ length: 22 }, (_entry, index) => index),
);
assertEqual('hair_beard_color_count', DYNAMIC_COLOR_TABLES.hairBeard33.count, 33);
assertEqual('body_color_count', DYNAMIC_COLOR_TABLES.body65.count, 65);
assertEqual('slot21_color_count', DYNAMIC_COLOR_TABLES.slot21_17.count, 17);
assertDeepEqual('hair_beard_color_slots', [...DYNAMIC_COLOR_TABLES.hairBeard33.slots], [1, 4]);
assertDeepEqual(
  'body_color_slots',
  [...DYNAMIC_COLOR_TABLES.body65.slots],
  [0, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
);
assertDeepEqual('slot21_color_slots', [...DYNAMIC_COLOR_TABLES.slot21_17.slots], [21]);
assertEqual('dynamic_color_table_count', Object.keys(DYNAMIC_COLOR_TABLES).length, 3);
assertEqual('primitive_preset_count', PRIMITIVE_PRESETS.length, 26);
assertEqual('visual_slot_count', VISUAL_SLOT_DEFINITIONS.length, 22);
assert(
  'primitive_presets_never_target_slot21',
  PRIMITIVE_PRESETS.every((preset) => !preset.includes(21)),
  PRIMITIVE_PRESETS.map((preset, index) => `${index}:${preset.join(',')}`).join('|'),
);
assertDeepEqual(
  'render_mode_two_slots',
  VISUAL_SLOT_DEFINITIONS.filter((entry) => entry.renderMode === 2).map((entry) => entry.index),
  [6, 10, 11, 20],
);
assertEqual(
  'visual_slot_21_special_path',
  VISUAL_SLOT_DEFINITIONS[21].specialPath,
  'face-all',
);
assertEqual(
  'visual_slot_21_color_table',
  VISUAL_SLOT_DEFINITIONS[21].colorTable,
  'slot21_17',
);

const predicateCases = [
  { input: { shapeName: 'Head' }, expected: true },
  { input: { name: 'head' }, expected: true },
  { input: { group: ' HEAD ' }, expected: true },
  { input: { name: 'Ears', materialName: 'face' }, expected: false },
  { input: { name: 'Headgear' }, expected: false },
  { input: { shapeName: 'Body', group: 'Head' }, expected: true },
];
const predicateFixture = predicateCases.map(({ input, expected }, index) => {
  const actual = isCharacterFacePrimitive(input);
  assertEqual(`face_predicate_fixture_${index}`, actual, expected);
  return { input, expected, actual };
});

const faceSelectionFixture = [
  { characterId: 'p0001', face: 0, textureId: 256, fileName: '0256.png' },
  { characterId: 'p0001', face: 2, textureId: 258, fileName: '0258.png' },
  { characterId: 'p0004', face: 13, textureId: 317, fileName: '0317.png' },
  { characterId: 'p0004', face: 15, textureId: 319, fileName: '0319.png' },
  { characterId: 'p0005', face: 14, textureId: 334, fileName: '0334.png' },
  { characterId: 'p0019', face: 2, textureId: 546, fileName: '0546.png' },
  { characterId: 'p0023', face: 2, textureId: 610, fileName: '0610.png' },
].map((entry) => {
  const selected = resolveCharacterFaceSelection({ modelId: entry.characterId, face: entry.face });
  assert(`face_selection_fixture_${entry.characterId}_${entry.face}`, Boolean(selected), entry.fileName);
  assertEqual(
    `face_selection_fixture_texture_${entry.characterId}_${entry.face}`,
    selected.textureId,
    entry.textureId,
  );
  assertEqual(
    `face_selection_fixture_file_${entry.characterId}_${entry.face}`,
    selected.fileName,
    entry.fileName,
  );
  return { characterId: entry.characterId, face: entry.face, textureId: selected.textureId, fileName: selected.fileName };
});
assertEqual('face_selection_invalid_special_face', resolveCharacterFaceSelection({ modelId: 'p0001', face: 13 }), null);
assertEqual('face_selection_unknown_model', resolveCharacterFaceSelection({ modelId: 'p0003', face: 0 }), null);

const baseLayerTexture = { id: 'base' };
const overlayLayerTexture = { id: 'overlay' };
const layerFixture = {
  baseOnly: characterTextureDrawLayers(baseLayerTexture),
  baseAndOverlay: characterTextureDrawLayers(baseLayerTexture, overlayLayerTexture),
  identicalOverlay: characterTextureDrawLayers(baseLayerTexture, baseLayerTexture),
  overlayOnly: characterTextureDrawLayers(null, overlayLayerTexture),
};
assertDeepEqual('texture_layers_base_only', layerFixture.baseOnly, [{ id: 'base' }]);
assertDeepEqual('texture_layers_base_overlay', layerFixture.baseAndOverlay, [
  { id: 'base' },
  { id: 'overlay' },
]);
assertDeepEqual('texture_layers_identical_overlay', layerFixture.identicalOverlay, [{ id: 'base' }]);
assertDeepEqual('texture_layers_overlay_only', layerFixture.overlayOnly, [{ id: 'overlay' }]);

const equipmentBuilt = buildEquipmentLookcodes(
  [{ itemId: 1237 }, { itemId: 1238 }],
  { lookupItem: (itemId) => itemById.get(itemId) },
);
const equipmentResolved = resolveAppearance({ lookcodes: equipmentBuilt.lookcodes });
const equipmentComposed = composeVisibleGroups(equipmentResolved);
const equipmentAppearance = {
  visibleGroupDetails: equipmentComposed.visibleGroupDetails,
  colors: equipmentResolved.colors,
};
const equipmentTextureMap = resolveActorAppearanceTextures({
  appearance: equipmentAppearance,
});
const equipmentDefaultColorMap = resolveActorDynamicColors({
  appearance: equipmentAppearance,
});
const equipmentVisiblePrimitiveSlots = equipmentResolved.visiblePrimitiveSlots.map((entry) => ({
  visualSlot: entry.targetVisualSlot,
  group: entry.group,
  sourceSlotIndex: entry.sourceSlotIndex,
  sourceWord: entry.sourceWord,
  selectorModel: entry.selectorModel,
  selectorTexture: entry.selectorTexture,
  overwrittenSourceSlotIndex: entry.overwrittenSourceSlotIndex,
  color: entry.color,
}));
assertEqual('equipment_fixture_nonzero_slot_count', equipmentResolved.slots.filter((slot) => !slot.empty).length, 2);
assertDeepEqual(
  'equipment_fixture_nonzero_slots',
  equipmentResolved.slots.filter((slot) => !slot.empty).map((slot) => ({
    slotIndex: slot.slotIndex,
    equipmentSlot: slot.equipmentSlot,
    model: slot.decoded.model,
    texture: slot.decoded.texture,
    primitiveSlotIndices: slot.primitiveSlotIndices,
  })),
  [
    {
      slotIndex: 18,
      equipmentSlot: 'armor_chest',
      model: 1,
      texture: 4,
      primitiveSlotIndices: [5],
    },
    {
      slotIndex: 21,
      equipmentSlot: 'armor_legs',
      model: 11,
      texture: 4,
      primitiveSlotIndices: [11, 6],
    },
  ],
);
assertDeepEqual('equipment_fixture_visible_groups', equipmentComposed.visibleGroups, [
  'Hair01',
  'Head',
  'Ears',
  'Body',
  'Legs',
  'Shortskirt',
  'Gloves01',
  'Boots',
]);
assertDeepEqual(
  'equipment_fixture_visible_primitive_summary',
  equipmentVisiblePrimitiveSlots.map((entry) => ({
    visualSlot: entry.visualSlot,
    group: entry.group,
    sourceSlotIndex: entry.sourceSlotIndex,
    selectorModel: entry.selectorModel,
    selectorTexture: entry.selectorTexture,
    overwrittenSourceSlotIndex: entry.overwrittenSourceSlotIndex,
    colorIndex: entry.color.index,
    colorTable: entry.color.table,
  })),
  [
    {
      visualSlot: 5,
      group: 'Body',
      sourceSlotIndex: 18,
      selectorModel: 1,
      selectorTexture: 4,
      overwrittenSourceSlotIndex: null,
      colorIndex: 0,
      colorTable: 'body65',
    },
    {
      visualSlot: 6,
      group: 'Legs',
      sourceSlotIndex: 21,
      selectorModel: 11,
      selectorTexture: 4,
      overwrittenSourceSlotIndex: null,
      colorIndex: 0,
      colorTable: 'body65',
    },
    {
      visualSlot: 11,
      group: 'Shortskirt',
      sourceSlotIndex: 21,
      selectorModel: 11,
      selectorTexture: 4,
      overwrittenSourceSlotIndex: null,
      colorIndex: 0,
      colorTable: 'body65',
    },
  ],
);
assertDeepEqual(
  'equipment_fixture_texture_bindings',
  [...equipmentTextureMap.entries()]
    .map(([group, descriptor]) => ({
      group,
      fileName: descriptor.fileName,
      url: descriptor.url,
    }))
    .sort((left, right) => left.group.localeCompare(right.group)),
  [
    { group: 'Body', fileName: '0004.png', url: '/api/appearance-assets/textures/0004.png' },
    { group: 'Legs', fileName: '0004.png', url: '/api/appearance-assets/textures/0004.png' },
    { group: 'Shortskirt', fileName: '0004.png', url: '/api/appearance-assets/textures/0004.png' },
  ],
);
assertEqual('equipment_fixture_default_dynamic_colors', equipmentDefaultColorMap.size, 0);
assertDeepEqual(
  'equipment_fixture_color_buckets',
  {
    hairBeard: equipmentResolved.colors.hairBeard.entries.length,
    body: equipmentResolved.colors.body.entries.map((entry) => ({
      targetSlotName: entry.targetSlotName,
      index: entry.index,
      clearDefaultCertainty: entry.clearDefaultCertainty,
    })),
    face: equipmentResolved.colors.face.entries.length,
  },
  {
    hairBeard: 0,
    body: [
      { targetSlotName: 'Body', index: 0, clearDefaultCertainty: 'unresolved' },
      { targetSlotName: 'Legs', index: 0, clearDefaultCertainty: 'unresolved' },
      { targetSlotName: 'Shortskirt', index: 0, clearDefaultCertainty: 'unresolved' },
    ],
    face: 0,
  },
);

const coloredLookcodes = [...equipmentBuilt.lookcodes];
coloredLookcodes[18] = encodeLookcode(item1237.look, { instanceColor: 5 });
coloredLookcodes[21] = encodeLookcode(item1238.look, { instanceColor: 5 });
const coloredResolved = resolveAppearance({ lookcodes: coloredLookcodes });
const coloredComposed = composeVisibleGroups(coloredResolved);
const coloredAppearance = {
  visibleGroupDetails: coloredComposed.visibleGroupDetails,
  colors: coloredResolved.colors,
};
const coloredMap = resolveActorDynamicColors({ appearance: coloredAppearance });
assertDeepEqual(
  'equipment_fixture_instance_color_5_groups',
  [...coloredMap.entries()]
    .map(([group, entry]) => ({
      group,
      colorIndex: entry.colorIndex,
      hex: entry.hex,
      blendMode: entry.blendMode,
      rulesSource: entry.rulesSource,
    }))
    .sort((left, right) => left.group.localeCompare(right.group)),
  [
    {
      group: 'Body',
      colorIndex: 5,
      hex: '#6868d3',
      blendMode: 'gpu-multiply-approximation',
      rulesSource: 'web-replica-temporary',
    },
    {
      group: 'Legs',
      colorIndex: 5,
      hex: '#6868d3',
      blendMode: 'gpu-multiply-approximation',
      rulesSource: 'web-replica-temporary',
    },
    {
      group: 'Shortskirt',
      colorIndex: 5,
      hex: '#6868d3',
      blendMode: 'gpu-multiply-approximation',
      rulesSource: 'web-replica-temporary',
    },
  ],
);
assertEqual('dynamic_color_rules_source_constant', ACTOR_DYNAMIC_COLOR_RULES_SOURCE, 'web-replica-temporary');
assertEqual('dynamic_color_blend_constant', ACTOR_DYNAMIC_COLOR_BLEND_MODE, 'gpu-multiply-approximation');

const slot21Lookcodes = Array(32).fill(0);
slot21Lookcodes[21] = encodeLookcode(item1238.look, { instanceColor: 5 });
const slot21Resolved = resolveAppearance({ lookcodes: slot21Lookcodes });
const slot21Composed = composeVisibleGroups(slot21Resolved);
const slot21Appearance = {
  visibleGroupDetails: slot21Composed.visibleGroupDetails,
  colors: slot21Resolved.colors,
};
const slot21DynamicColors = resolveActorDynamicColors({ appearance: slot21Appearance });
assertEqual('slot21_own_color_table', slot21Resolved.slots[21].color.table, 'slot21_17');
assertEqual('slot21_own_color_hex', slot21Resolved.slots[21].color.hex, '#f97c7c');
assertDeepEqual(
  'slot21_target_visible_colors',
  [...slot21DynamicColors.entries()]
    .map(([group, entry]) => ({ group, colorIndex: entry.colorIndex, hex: entry.hex }))
    .sort((left, right) => left.group.localeCompare(right.group)),
  [
    { group: 'Legs', colorIndex: 5, hex: '#6868d3' },
    { group: 'Shortskirt', colorIndex: 5, hex: '#6868d3' },
  ],
);
assertEqual('slot21_face_color_bucket_empty', slot21Resolved.colors.face.entries.length, 0);
assert(
  'slot21_dynamic_color_does_not_touch_head',
  !slot21DynamicColors.has('Head') && !slot21DynamicColors.has('Ears'),
  [...slot21DynamicColors.keys()].join(','),
);

const overwriteLookcodes = Array(32).fill(0);
overwriteLookcodes[18] = encodeLookcode({
  model: 1,
  texture: 4,
  effect: 0,
  sound: 0,
  transition: 0,
  objectColor: 5,
  feature: 0,
});
overwriteLookcodes[19] = encodeLookcode({
  model: 1,
  texture: 7,
  effect: 0,
  sound: 0,
  transition: 0,
  objectColor: 2,
  feature: 0,
});
const overwriteResolved = resolveAppearance({ lookcodes: overwriteLookcodes });
assertEqual('override_slot_count', overwriteResolved.visiblePrimitiveSlots.length, 1);
assertDeepEqual(
  'override_last_writer_contract',
  {
    visualSlot: overwriteResolved.visiblePrimitiveSlots[0].targetVisualSlot,
    group: overwriteResolved.visiblePrimitiveSlots[0].group,
    sourceSlotIndex: overwriteResolved.visiblePrimitiveSlots[0].sourceSlotIndex,
    overwrittenSourceSlotIndex:
      overwriteResolved.visiblePrimitiveSlots[0].overwrittenSourceSlotIndex,
    selectorTexture: overwriteResolved.visiblePrimitiveSlots[0].selectorTexture,
    colorIndex: overwriteResolved.visiblePrimitiveSlots[0].color.index,
    colorHex: overwriteResolved.visiblePrimitiveSlots[0].color.hex,
    recordedBodyColors: overwriteResolved.colors.body.entries.map((entry) => ({
      targetSlotName: entry.targetSlotName,
      index: entry.index,
      hex: entry.hex,
    })),
  },
  {
    visualSlot: 5,
    group: 'Body',
    sourceSlotIndex: 19,
    overwrittenSourceSlotIndex: null,
    selectorTexture: 7,
    colorIndex: 2,
    colorHex: '#b59984',
    recordedBodyColors: [
      { targetSlotName: 'Body', index: 2, hex: '#b59984' },
    ],
  },
);

const conflictFamilyFixtures = VISUAL_GROUP_CONFLICT_FAMILIES.map((family) => {
  const overrideSlot = family.at(-1);
  const group = VISUAL_SLOT_DEFINITIONS[overrideSlot].name;
  const composed = composeVisibleGroups({
    visiblePrimitiveSlots: [{
      targetVisualSlot: overrideSlot,
      group,
      sourceSlot: 18,
      sourceSlotName: 'armor_chest',
      sourceWord: 0,
      selectorModel: 1,
      selectorTexture: 1,
    }],
  });
  const removedBaseSlots = family.filter(
    (slot) => `${slot}` in DEFAULT_BASE_VISUAL_SLOT_GROUPS,
  );
  for (const slot of removedBaseSlots) {
    assert(
      `conflict_family_removed_${family.join('_')}_${slot}`,
      !(`${slot}` in composed.baseVisualSlotGroups),
      JSON.stringify(composed.baseVisualSlotGroups),
    );
  }
  return {
    family,
    overrideSlot,
    removedBaseSlots,
    baseVisualSlotGroups: composed.baseVisualSlotGroups,
  };
});
assertEqual('conflict_family_count', conflictFamilyFixtures.length, 4);

const readonlyBoundary = {
  staticOnly: true,
  syntheticFixtures: true,
  runtimeClaim: false,
  liveCapture: false,
  databaseTouched: false,
  networkCapture: false,
  productRuntimeModified: false,
  originalImagesResourcesCopied: false,
  sharedIndexesCsvMarkdownModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    'Verifier only reads canonical inputs and writes the E105 output directory; report writing is separate. Issue #52 is referenced for tracking only.',
};

const scriptText = fs.readFileSync(scriptPath, 'utf8');
const scriptManifest = {
  path: scriptRelativePath,
  bytes: byteLength(scriptText),
  lines: lineCount(scriptText),
  sha256: sha256(scriptText),
};

const corrections = [
  {
    id: 'E105-C01',
    priorClaim: '脸部替换可按材质名 face 全局替换。',
    correctedClaim:
      '22 个 player NIF 中仅 16 个 Head 材质名为 face，另有 face1、framingoo #8、17 - Default、long；Head 与 Ears 共用材质的文件为 10/22。唯一在全部 22 个文件中稳定存在的目标是 Head 形状名，材质名不是稳定全局键。',
    evidence: ['E105-F04', 'E105-F05', 'E105-M01'],
  },
  {
    id: 'E105-C02',
    priorClaim: '槽 21 只承担脸部页替换。',
    correctedClaim:
      '内容表与 32 槽装备映射把槽 21 作为 armor_legs（1238 映射 primitive 预设 [11,6]），同时 FUN_004291f0 的特殊尾调用向 FUN_0042bfa0 传入 0x15 与 (int16)e44+1000。两条链均存在，但精确关系和脸部页公式尚未闭合。',
    evidence: ['E105-F08', 'E105-F10', 'E105-R01', 'E105-R06'],
  },
  {
    id: 'E105-C03',
    priorClaim: '三套颜色表可直接从二进制源地址读取字节获得。',
    correctedClaim:
      '0x0081cc50 / 0x0081ce40 / 0x0081d160 及 runtime 地址位于 .data 的 BSS 扩展区域，不在 PE 原始文件字节中；调色板值依赖运行期初始化与既有逆向表，本轮仅验证导入表的一致性与使用边界。',
    evidence: ['E105-F07', 'E105-R10'],
  },
  {
    id: 'E105-C04',
    priorClaim: 'Head 只占用角色图集 pNNNN_03 的局部脸部矩形。',
    correctedClaim:
      '11 个模型 44 个 LOD 的 Head UV 均几乎覆盖整张图集（最小跨度 u=0.7741、v=0.8027），因此 128×128 全身脸页可直接作为整体 base 替换；Ears 等其它组共享同一图集纹理但材质名和 UV 区域独立。',
    evidence: ['E105-F06', 'E105-F12'],
  },
  {
    id: 'E105-C05',
    priorClaim: '0546.png 是一张可直接使用的原透明脸页。',
    correctedClaim:
      '源 faces/png/0546.png 全 16,384 像素 alpha=0；交付 faces/0546.png 来自 128×128 DXT5 0546.dds（8 mip），输出为 16,384 个 alpha=255 的 RGBA 像素。',
    evidence: ['E105-F03'],
  },
];

const findings = [
  {
    id: 'E105-F01',
    title: '玩家眼部只有空 Dummy 骨架节点，没有独立眼珠/眼睑网格',
    grade: 'A',
    statement:
      '22 个 player NIF 均解析成功；共 88 个 Dummy_eye_l/r 块实例（每文件每 LOD 各一对），全部是 children=[]、scale=1 的 NiNode，父链终止于 Bip01 Head。全部 player 形状中不存在 eye/iris/pupil/eyelid 名称。',
    evidence: ['E105-M01', 'E105-B01'],
    boundary: '只证明模型几何与挂点结构，不证明引擎是否另有运行时眼部渲染器。',
  },
  {
    id: 'E105-F02',
    title: '11 模型 39 张脸页遵循固定 stride 16 映射',
    grade: 'A',
    statement:
      'faceTextureId = 256 + (model - 1) * 16 + face。实际文件系统中的 39 张 PNG 与该公式、11 个模型的 faceIndices 及 character-face-format.js 结果逐项一致；模型 4/5 额外允许 13/14/15。',
    evidence: ['E105-M02', 'E105-S01'],
  },
  {
    id: 'E105-F03',
    title: '0546 脸页需以 DDS 回退，六张脸页含透明像素',
    grade: 'A',
    statement:
      '39 张交付脸页均为 128×128。0546 的源 PNG 全透明并由 128×128 DXT5 DDS 派生，输出 alpha 全不透明。10 张为 RGBA：0400..0402 与 0496..0498 含透明像素，0546 与 0608..0610 的 alpha 全为 255；其余 29 张为 RGB。',
    evidence: ['E105-M02'],
    boundary:
      '0546 的派生来源由导入目录元数据、透明源 PNG、源文件哈希与 DDS 头共同确认；本轮未独立执行 DXT5 解码并逐像素复算输出 RGB。',
  },
  {
    id: 'E105-F04',
    title: 'Head 材质名跨模型不稳定，不能作为全局身份键',
    grade: 'A',
    statement:
      'Head 材质名分布为 face=16、face1=2、framingoo #8=2、17 - Default=1、long=1；22 个文件中 Head 与 Ears 共用材质 10 次、不同 10 次、p0010 两个变体无 Ears。',
    evidence: ['E105-M01'],
  },
  {
    id: 'E105-F05',
    title: '当前 Web 按形状名 Head 选脸，与材质名边界不同',
    grade: 'A',
    statement:
      'isCharacterFacePrimitive 只匹配 shapeName/name/group 的 Head（忽略大小写和首尾空白），同材质的 Ears 不匹配；渲染仅在 sub.isFaceMaterial && faceTexture 时替换 base，再按 overlay 规则叠加装备纹理。',
    evidence: ['E105-S01', 'E105-S02', 'E105-X01'],
    boundary: '这是当前 Web 合同，不自动等于原客户端内部选择器。',
  },
  {
    id: 'E105-F06',
    title: 'Head UV 几乎铺满整张角色图集，支持整张脸页替换',
    grade: 'A',
    statement:
      '44 个 player LOD 的 Head UV 最小跨度 u=0.7741、v=0.8027；p0001 LOD0 为 u=0.007123..0.997401、v=0.034286..0.978867，而 Ears 仅覆盖 u=0.007173..0.393364、v=0.891539..0.990954。',
    evidence: ['E105-M01', 'E105-M03'],
  },
  {
    id: 'E105-F07',
    title: '三套颜色表精确分区并覆盖全部 22 视觉槽',
    grade: 'B',
    statement:
      'hairBeard33=33 条用于槽 1/4；body65=65 条用于槽 0/2/3/5..20；slot21_17=17 条用于槽 21；三组槽号无遗漏无重叠地覆盖 0..21。源地址位于无文件字节支撑的 .data BSS，精确混合与索引 0 语义仍开放。',
    evidence: ['E105-S03', 'E105-B03'],
    boundary: '颜色数据与槽位归属已闭合；运行期装载来源和混合公式未闭合。',
  },
  {
    id: 'E105-F08',
    title: '当前 resolver 的 slot21 自有颜色与渲染目标颜色分离',
    grade: 'A',
    statement:
      '槽 21 的 ownColor 使用 slot21_17，但 1238 的 preset [11,6] 只把颜色记录到 body65 的 Legs/Shortskirt；colors.face 始终为空，动态颜色不会染色 Head/Ears。没有任何 primitive 预设以视觉槽 21 为目标。',
    evidence: ['E105-X06', 'E105-X02'],
    boundary: '该行为可能与原客户端槽 21 脸部路径冲突，保留残余。',
  },
  {
    id: 'E105-F09',
    title: '肤色与装备色按当前可见组名绑定',
    grade: 'A',
    statement:
      'resolveActorDynamicColors 先用 visibleGroupDetails.visualSlot→group 建映射；非零且 resolved 的颜色按该组名写入 Map。索引 0 与 clearDefaultCertainty=unresolved 被排除；默认基础组本身没有颜色记录。',
    evidence: ['E105-S04', 'E105-X05'],
  },
  {
    id: 'E105-F10',
    title: '装备覆盖后写覆盖前写，颜色随最终 primitive 状态保留',
    grade: 'A',
    statement:
      '同一目标视觉槽被多个 lookcode 命中时，后遍历槽覆盖前者，最终只保留后者的颜色与纹理；但 overwrittenSourceSlotIndex 当前恒为 null，因为实现读取 previous.sourceSlotIndex 而非 previous.entry.sourceSlotIndex。1237+1238 固定夹具产生 8 个可见组，Body/Legs/Shortskirt 共同绑定 0004.png。',
    evidence: ['E105-X02', 'E105-X07'],
  },
  {
    id: 'E105-F11',
    title: '共享角色图集不等于共享材质属性',
    grade: 'A',
    statement:
      '每个 player 模型有 10+ 个形状共享 pNNNN_03.png，但材质名、双面、alpha 与 UV 区域各异；其中 6 个材质名跨不同纹理引用复用。248 个 item NIF 共 356 形状、59 个材质名，29 个材质名跨文件复用。',
    evidence: ['E105-M01', 'E105-M04'],
  },
  {
    id: 'E105-F12',
    title: '脸页 base 替换与装备 overlay 是两条独立链路',
    grade: 'A',
    statement:
      'characterTextureDrawLayers 保持 base 在前、overlay 在后；渲染器对脸部替换 base 纹理，而装备 selectorTexture 进入透明 overlay pass。同一纹理对象引用不重复叠层，overlay-only 可独立绘制。',
    evidence: ['E105-X03', 'E105-S02'],
  },
  {
    id: 'E105-F13',
    title: '客户端存在 0x15 与 +1000 的特殊调用锚点',
    grade: 'B',
    statement:
      'FUN_004291f0 尾部窗口在 0x0042a22a 直接调用 FUN_0042bfa0，紧邻 add ecx,0x3e8 与 push 0x15；槽 2/3 另有独立调用点。该锚点证明特殊选择器存在，但未闭合其到脸页 ID 的公式。',
    evidence: ['E105-B02'],
    boundary: '只确认指令现场，不把常量关系外推为运行结果。',
  },
  {
    id: 'E105-F14',
    title: '基础 lookcode 预设仍未接入运行时',
    grade: 'A',
    statement:
      '73 条记录/19 块 lookcode.txt 候选已归一为 race-gender-base + class-overlay（B-inferred），但 character-appearance 明确输出 runtimeApplied=false，默认可见组仍由 web-replica-temporary 提供。',
    evidence: ['E105-D01', 'E105-S05'],
  },
];

const residuals = [
  {
    id: 'E105-R01',
    grade: 'B',
    title: '槽 21 / +1000 选择器与脸页公式关系未闭合',
    boundary:
      'FUN_004291f0 的 0x0042a22a 调用现场只证明 0x15 与 +0x3e8；无法静态推出 (int16)e44 与 byte[e40] 如何生成 39 张脸页 ID。',
    impact: '不能把 slot21_17、armor_legs 与脸部页替换合并成单一确定数据流。',
    closeCondition: '恢复 FUN_0042bfa0 全部分支与调用者字段语义，并用原客户端或确定性重放验证选择器到资源 ID。',
    evidence: ['E105-B02', 'E105-F13'],
  },
  {
    id: 'E105-R02',
    grade: 'B',
    title: '原客户端脸纹理选择器是形状名、材质名还是混合规则未证实',
    boundary:
      'Head 形状名在 22/22 文件稳定，材质名仅 16/22 为 face，且 10/22 的 Ears 与 Head 共用材质。现有 NIF 与调用现场不能区分原引擎精确规则。',
    impact: '当前 Web 只换 Head；若原版同时替换共用材质 Ears，耳部采样将来自脸页而非 pNNNN_03。',
    closeCondition: '在原始渲染路径定位材质/形状匹配条件，并做 Head+Ears 对齐像素对照。',
    evidence: ['E105-F04', 'E105-F05', 'E105-M01'],
  },
  {
    id: 'E105-R03',
    grade: 'B',
    title: 'Ears 与共用 face 材质时的 UV 语义未闭合',
    boundary:
      'p0001 Ears UV 仅占 u=0.007173..0.393364、v=0.891539..0.990954；脸页该区域是否承载耳部纹理缺少原版实机像素证据。',
    impact: '决定 Web 是否应让 Ear 使用脸页、角色图集或独立肤色/材质覆盖。',
    closeCondition: '采集原版同模型同脸页近景，或恢复运行时材质替换目标列表。',
    evidence: ['E105-M03', 'E105-R02'],
  },
  {
    id: 'E105-R04',
    grade: 'B',
    title: '动态颜色精确混合、gamma 与索引 0 清除语义未闭合',
    boundary:
      '当前 Web 仅以 texel.rgb * uDynamicColor 做 web-replica-temporary / gpu-multiply-approximation；原版 replace/multiply/diffuse 选择和 gamma/材质参数未证。',
    impact: '肤色与装备颜色只能保证乘法近似，不可宣称原版像素一致。',
    closeCondition: '定位原版材质状态与像素着色配置，完成索引 0..max 的对照探针。',
    evidence: ['E105-F07', 'E105-F09'],
  },
  {
    id: 'E105-R05',
    grade: 'B',
    title: '颜色绑定当前可见组名导致换装/覆盖敏感',
    boundary:
      'resolveActorDynamicColors 依赖 visibleGroupDetails 的 slot→group；默认基础组无颜色条目，后写装备会覆盖同槽位颜色来源，且当前 overwrittenSourceSlotIndex 因对象层级读取错误恒为 null。',
    impact: '同一肤色/装备色在组名迁移、同槽覆盖或回退默认组时可能不生效或改由新组承担。',
    closeCondition: '确认原版颜色属于实体材质而非组名，并对覆盖顺序、默认回退与多组共享颜色做端到端回归。',
    evidence: ['E105-X05', 'E105-X07'],
  },
  {
    id: 'E105-R06',
    grade: 'A',
    title: '当前 Web 的 face 颜色桶没有生产者',
    boundary:
      'PRIMITIVE_PRESETS 不包含目标槽 21；resolveAppearance 只从 visibleGroups 记录颜色，因此 colors.face.entries 恒为空。',
    impact: 'slot21_17 的 17 个颜色值当前不会进入任何渲染组；若原版槽 21 脸部路径确需颜色，该合同缺失。',
    closeCondition: '闭合 E105-R01 后明确 slot21_17 的渲染目标与加载顺序，再增加只读 fixture。',
    evidence: ['E105-F08', 'E105-X06'],
  },
  {
    id: 'E105-R07',
    grade: 'C',
    title: '缺少原版与 Web 的眼部/脸页近景像素验收',
    boundary: '本轮没有启动服务、连接数据库、抓包或做浏览器像素对比；既有截图不作为 1:1 证据。',
    impact: '无法确认眼睑/瞳孔方向、V 翻转、过滤、透明边缘与肤色观感。',
    closeCondition: '使用原版与 Web 同角色、同脸页、同相机近景，输出可重复的像素差分与阈值报告。',
    evidence: ['E105-F02', 'E105-F05'],
  },
  {
    id: 'E105-R08',
    grade: 'B',
    title: 'alpha/opacity 与材质参数组合未闭合',
    boundary:
      'pNNNN_03 存在全透明/半透明图集，item NIF 有 39 个 NiAlphaProperty（30 blend、9 test-only），但 FUN_0042be70/FUN_0042c1b0 与 GPU alpha 状态映射未完整还原。',
    impact: '脸页替换、overlay 与材质透明叠加的精确排序/阈值可能偏离原版。',
    closeCondition: '闭合材质属性控制器、alpha test/blend 与 opacity 求值，并做透明边缘像素验收。',
    evidence: ['E105-M03', 'E105-M04'],
  },
  {
    id: 'E105-R09',
    grade: 'B',
    title: 'TObjects 独立装备 join 与内部材质槽未闭合',
    boundary: 'look.model>=100 的 canonical item.grs 闭包已归档；Resource/TObjects 独立装备 NIF 与组索引 join 仍开放。',
    impact: '不能保证所有原版装备材质都来自当前 248 个 item NIF / 112 张 PNG。',
    closeCondition: '恢复 objects.txt 组索引、ge_/es_ NIF 与 look_model/look_texture 的确定性 join。',
    evidence: ['E105-D02'],
  },
  {
    id: 'E105-R10',
    grade: 'B',
    title: '颜色表字节的运行期来源未由本轮二进制直读闭合',
    boundary:
      '0x0081cc50/0x0081ce40/0x0081d160 位于 .data BSS，PE 文件不包含对应原始像素/颜色值；本轮仅验证 JS 表自身一致性。',
    impact: '若运行期表被文件资源或版本补丁覆盖，当前 33/65/17 色值可能与原版实机不同。',
    closeCondition: '定位运行期初始化写入函数与源数据（GRS/外部表），核验每个 32-bit 颜色值与字节序。',
    evidence: ['E105-B03', 'E105-C03'],
  },
  {
    id: 'E105-R11',
    grade: 'B',
    title: '装备纹理 121/126 缺失与 136..139 DDS 派生边界',
    boundary:
      'allItems 引用 114 个纹理 ID，其中 121/126 无 PNG/DDS；136..139 由 DDS 派生。不得伪造替代贴图而不标注。',
    impact: '涉及这些纹理的装备材质无法证明与原版逐像素一致。',
    closeCondition: '补查原始 GRS 中缺失条目或确认游戏内无可见引用，并验证 DDS 派生颜色空间。',
    evidence: ['E105-D02'],
  },
  {
    id: 'E105-R12',
    grade: 'C',
    title: '静态合同尚未转化为 Web 产品实现与运行态验收',
    boundary: 'E105 是只读静态证据与合成夹具；不修改产品代码，不变更共享台账/索引，不声明 A-closed。',
    impact: 'RR-04-U06 只能建议升至 B-partial；不能据此声称原版 1:1。',
    closeCondition: '按 implementationRequirements 接入产品并完成单元、浏览器像素、透明与换装回归。',
    evidence: ['E105-F14'],
  },
];

const statusProposals = [
  {
    routeId: 'RR-04-U06',
    moduleId: 'RR-04',
    currentStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale:
      '已以可重复 verifier 固化 22 个 player NIF 的无独立眼网格与 Dummy 锚点、39 张脸页映射/DDS 回退、Head/Ears 材质与 UV 边界、三套颜色表/group 绑定、装备互斥与 1237+1238 材质反例；原版选择器、精确颜色/alpha、像素与 Web 消费仍保留 E105-R01..R12。',
    residualIds: residuals.map((entry) => entry.id),
  },
];

const targetAcceptance = [
  {
    requirement: 'Canonical inputs and imported dependency hashes are re-read during every run',
    status: 'closed-static',
    evidence: ['E105-A01'],
  },
  {
    requirement: 'All 22 player NIFs parse and prove no standalone eye mesh',
    status: 'closed-static',
    evidence: ['E105-F01'],
  },
  {
    requirement: '39 face pages and 0546 DDS fallback are independently validated',
    status: 'closed-static',
    evidence: ['E105-F02', 'E105-F03'],
  },
  {
    requirement: 'Head/Ears material and UV boundaries are made explicit',
    status: 'closed-static-with-residual',
    evidence: ['E105-F04', 'E105-F05', 'E105-F06', 'E105-R02', 'E105-R03'],
  },
  {
    requirement: 'Skin color tables and equipment conflict fixtures are deterministic',
    status: 'closed-static-with-residual',
    evidence: ['E105-F07', 'E105-F08', 'E105-F09', 'E105-F10', 'E105-R04', 'E105-R05'],
  },
  {
    requirement: 'Runtime pixel parity and Web product consumption',
    status: 'not-attempted',
    evidence: ['E105-R07', 'E105-R12'],
  },
];

const implementationRequirements = [
  'Keep face-page base replacement keyed to the universal Head shape/primitive boundary; do not switch to material-name matching until E105-R02 is closed.',
  'Preserve the existing base-then-overlay order: replace only the face base texture and keep equipment selector textures in the transparent overlay pass.',
  'Treat the 128x128 face page as a whole-Head replacement for the measured near-full Head UV range; do not crop it to an unverified sub-rectangle.',
  'Keep pNNNN_03 as a shared atlas only at the file level; preserve per-shape material name, double-sided, alpha, filter and UV semantics.',
  'Apply equipment selector textures only to their mapped visible groups; sharing 0004.png across Body/Legs/Shortskirt is explicit, not a global atlas override.',
  'Preserve visual-slot conflict families and last-writer override semantics; fix or explicitly diagnose the current overwrittenSourceSlotIndex lookup bug, and never repurpose armor_legs slot 21 into the face texture chain without closing E105-R01/E105-R06.',
  'Keep dynamic color index 0 and unresolved indices non-applied/diagnostic; do not present gpu-multiply-approximation as exact original blending.',
  'Expose missing textures 121/126 and unresolved TObjects joins explicitly; do not fabricate substitute assets.',
  'Keep lookcode.txt base presets marked runtimeApplied=false until zero-slot merge/clear behavior is proven.',
  'Do not upgrade RR-04-U06 beyond B-partial or claim 1:1 until runtime/pixel checks and E105-R01..R12 are closed.',
];

const readonlyBoundaryForOutputs = readonlyBoundary;

const schemaDocument = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: SCHEMA_DOCUMENT_ID,
  title: 'Gayax E105 eye, face page, skin color and equipment material evidence',
  description:
    'Deterministic static and synthetic evidence bundle for RR-04-U06; no live runtime, service, capture, DB or pixel-parity claim.',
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
    'sourceContracts',
    'binaryEvidence',
    'nifMatrix',
    'facePages',
    'atlasAndMaterialMatrix',
    'dataCatalog',
    'webContract',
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
    evidenceId: { const: 'E105' },
    issue: { const: '#52' },
    round: {
      type: 'object',
      required: [
        'date',
        'index',
        'evidenceId',
        'issue',
        'primaryRoute',
        'moduleId',
        'status',
        'chain',
      ],
      additionalProperties: false,
      properties: {
        date: { const: '2026-12-18' },
        index: { const: 55 },
        evidenceId: { const: 'E105' },
        issue: { const: '#52' },
        primaryRoute: { const: 'RR-04-U06' },
        moduleId: { const: 'RR-04' },
        status: { const: 'B-partial' },
        chain: { const: 'A-B static chain' },
      },
    },
    routes: {
      type: 'object',
      required: ['primary', 'associated'],
      additionalProperties: false,
      properties: {
        primary: { const: ['RR-04-U06'] },
        associated: { const: ['RF-04'] },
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
    sourceContracts: { type: 'object' },
    binaryEvidence: { type: 'object' },
    nifMatrix: { type: 'object' },
    facePages: { type: 'object' },
    atlasAndMaterialMatrix: { type: 'object' },
    dataCatalog: { type: 'object' },
    webContract: { type: 'object' },
    syntheticFixtures: { type: 'object' },
    corrections: {
      type: 'array',
      items: { $ref: '#/$defs/correction' },
    },
    findings: {
      type: 'array',
      items: { $ref: '#/$defs/finding' },
    },
    residuals: {
      type: 'array',
      items: { $ref: '#/$defs/residual' },
    },
    statusProposals: {
      type: 'array',
      items: { $ref: '#/$defs/statusProposal' },
    },
    targetAcceptance: {
      type: 'array',
      items: { type: 'object' },
    },
    implementationRequirements: {
      type: 'array',
      items: { type: 'string' },
    },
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
      required: [
        'total',
        'passed',
        'failed',
        'findings',
        'corrections',
        'residuals',
        'statusProposals',
        'playerModels',
        'facePages',
        'itemNifs',
      ],
      additionalProperties: false,
      properties: {
        total: { type: 'integer', minimum: 1 },
        passed: { type: 'integer', minimum: 1 },
        failed: { const: 0 },
        findings: { type: 'integer', minimum: 1 },
        corrections: { type: 'integer', minimum: 1 },
        residuals: { type: 'integer', minimum: 1 },
        statusProposals: { type: 'integer', minimum: 1 },
        playerModels: { const: 11 },
        facePages: { const: 39 },
        itemNifs: { const: 248 },
      },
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
      required: ['id', 'grade', 'title', 'boundary', 'impact', 'closeCondition', 'evidence'],
      properties: {
        id: { type: 'string' },
        grade: { enum: ['A', 'B', 'C'] },
        title: { type: 'string' },
        boundary: { type: 'string' },
        impact: { type: 'string' },
        closeCondition: { type: 'string' },
        evidence: { type: 'array', items: { type: 'string' } },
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

const evidenceGrades = {
  A: 'Direct static data or exact source anchor; deterministic fixture also passes.',
  B: 'Multiple static facts agree, but original runtime selector or final rendering state remains open.',
  C: 'Static/offline only; no live runtime or pixel parity acceptance.',
};

const scope = {
  evidenceId: 'E105',
  issue: '#52',
  route: 'RR-04-U06',
  module: 'RR-04',
  title: '眼部/脸页/肤色与装备材质组合合同',
  included: [
    '22 player NIFs (11 models x HQ/MQ), LOD0/LOD1 geometry, eye dummies, Head/Ears material and UV data',
    '39 face-page PNGs, 0546 source-PNG/DDS fallback, formula and model/face mapping',
    '11 pNNNN_03 character atlases and multi-material sharing',
    'three dynamic color tables, 22 visual slots, 26 primitive presets, equipment conflict fixtures',
    '248 item NIFs, 112 appearance PNGs, 14 NIF textures, missing 121/126 and default equipment catalog',
    'read-only Web contract anchors and deterministic fixtures',
  ],
  excluded: [
    'Live client launch, service startup, database access, network capture and browser rendering',
    'Product-code changes, original asset copying, shared CSV/JSON/index edits, Git/GitHub mutation',
    'TObjects equipment join, exact original color blend, original runtime pixel parity',
  ],
};

const evidence = {
  schema: SCHEMA_ID,
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND,
  routes: ROUTES,
  status: ROUND.status,
  scope,
  evidenceGrades,
  scriptManifest,
  schemaSha256,
  inputArtifacts: {
    primary: primarySpecs.map((spec) => publicIdentity(primary[spec.id])),
    dependencies: dependencySpecs.map((spec) => publicIdentity(dependencies[spec.id])),
  },
  sourceContracts: {
    sources: sourceSpecs.map((spec) => publicIdentity(sources[spec.id])),
    anchors: sourceAnchors,
    importedModuleExports: {
      appearance: [
        'DYNAMIC_COLOR_TABLES',
        'PRIMITIVE_PRESETS',
        'VISUAL_SLOT_DEFINITIONS',
        'buildEquipmentLookcodes',
        'encodeLookcode',
        'resolveAppearance',
      ],
      characterAppearance: [
        'DEFAULT_BASE_VISUAL_SLOT_GROUPS',
        'VISUAL_GROUP_CONFLICT_FAMILIES',
        'composeVisibleGroups',
      ],
      faceFormat: [
        'characterFaceTextureId',
        'isCharacterFacePrimitive',
        'resolveCharacterFaceSelection',
      ],
      renderer: [
        'ACTOR_DYNAMIC_COLOR_BLEND_MODE',
        'ACTOR_DYNAMIC_COLOR_RULES_SOURCE',
        'characterTextureDrawLayers',
        'resolveActorAppearanceTextures',
        'resolveActorDynamicColors',
      ],
    },
  },
  binaryEvidence: {
    pe: {
      machine: 'i386',
      imageBase: hex(clientPe.imageBase),
      sectionCount: clientPe.sections.length,
      sections: clientPe.sections,
    },
    spans: clientSpans,
    callsTo42bfa0: {
      count: callsTo42bfa0.length,
      sites: callsTo42bfa0.map((site) => hex(site)),
      keySites: {
        slot21Face1000: {
          site: '0x0042a22a',
          target: '0x0042bfa0',
          precedingWindow: '0x0042a200',
          windowBytes: 68,
          windowSha256:
            clientSpans.find((entry) => entry.name === 'slot21_face1000_window').sha256,
          constants: ['push 0x15', 'add ecx,0x3e8'],
        },
        slot2Head: {
          site: '0x004295fb',
          target: '0x0042bfa0',
        },
        slot3Ears: {
          site: '0x0042962f',
          target: '0x0042bfa0',
        },
      },
      boundary:
        'Direct call sites and adjacent bytes only; semantic mapping from field values to face resource IDs remains E105-R01.',
    },
    paletteMemoryAnchors,
    paletteBoundary:
      'All six palette anchors resolve inside the .data virtual extension but beyond its raw file payload, so direct file-byte reading is not valid.',
  },
  nifMatrix: {
    playerModelCount: playerModelMatrix.length,
    variantCount: playerNifCount,
    packageCount: playerModelPackageCount,
    eyeNodeBlockInstances: eyeNodeInstanceCount,
    eyeLogicalFileSideAnchors: playerNifCount * 2,
    eyeModelSideAnchors: playerModelMatrix.length * 2,
    packageLodPrimitiveCount: playerLodPrimitiveCount,
    eyeNodes: eyeNodeInstances,
    forbiddenEyeShapes: [],
    uniqueShapeNames: [...allPlayerShapeNames].sort(),
    uniquePackagePrimitiveNames: [...allPlayerPackagePrimitiveNames].sort(),
    headMaterialCounts,
    headEarsMaterialStats,
    p0001EyeTranslations,
    models: playerModelMatrix,
  },
  facePages: {
    formula: characterAssets.faces.mapping.formula,
    baseTextureId: 256,
    stride: 16,
    source: 'client-runtime-face-material-replacement',
    fileCount: faceDirectoryNames.length,
    catalogCount: characterAssets.faces.textures.length,
    modelCount: faceModelMatrix.length,
    models: faceModelMatrix,
    catalogSummary: characterAssets.faces.summary,
    ddsFallback: {
      id: '0546',
      output: face0546,
      sourcePng: {
        path: sourceFace0546Path,
        bytes: sourceFace0546Buffer.length,
        sha256: sha256(sourceFace0546Buffer),
        width: sourceFace0546.width,
        height: sourceFace0546.height,
        alphaZero: sourceFace0546.alphaZero,
        visiblePixels: sourceFace0546.visiblePixels,
      },
      sourceDds: {
        path: sourceFace0546DdsPath,
        ...sourceFace0546Dds,
      },
    },
    pages: facePageEntries,
  },
  atlasAndMaterialMatrix: {
    characterAtlases: atlasMatrix,
    player006SharedAtlas: p0001Hq.lods[0].sharedAtlasShapes,
    p0001Lod0: {
      head: p0001Hq.lods[0].head,
      ears: p0001Hq.lods[0].ears,
      sharedMaterial: p0001Hq.lods[0].headEarsShareMaterial,
    },
    itemNifMaterialSummary: {
      nifCount: parsedAppearanceNifCount,
      shapeCount: appearanceNifShapeCount,
      distinctMaterialNameCount: itemMaterialNames.size,
      crossFileReusedMaterialNameCount: crossFileReusedMaterialNames.length,
      crossTextureMaterialNameCount: crossTextureMaterialNames.length,
      crossTextureMaterialNames,
      alphaPropertyCount: itemAlphaPropertyCount,
      alphaBlendCount: itemAlphaBlendCount,
      alphaTestOnlyCount: itemAlphaTestOnlyCount,
      filesWithAlphaProperty: itemFilesWithAlphaProperty,
      filesWithControllerBlocks: itemFilesWithControllerBlocks,
    },
  },
  dataCatalog: {
    characterAssets: characterAssets.summary,
    appearanceAssets: appearanceAssets.summary,
    content: {
      itemDefinitions: itemDefinitions.length,
      itemZeroLookModelCount,
      itemMissingLookCount,
      itemPrimitiveLookModelCount,
      itemNifLookModelCount,
      itemEquipableCount,
      primitiveModelCount: itemPrimitiveModels.size,
      nifModelCount: itemNifModels.size,
      textureIdCount: itemLookTextures.size,
      categoryCounts: itemCategoryCounts,
      missingTextures: appearanceAssets.referenceSets.allItems.missingTextures,
      ddsDerivedTextures: appearanceAssets.summary.ddsDerivedTextureIds,
    },
    defaultEquipment: {
      referenceOccurrences: defaultEquipmentIds.length,
      uniqueItemIds: uniqueDefaultEquipmentIds,
      uniqueCount: uniqueDefaultEquipmentIds.length,
      modelIds: appearanceAssets.referenceSets.defaultEquipment.itemModels,
      textures: appearanceAssets.referenceSets.defaultEquipment.textures,
    },
    lookcodePresets: {
      recordCount: lookcodePresets.recordCount,
      blockCount: lookcodePresets.blockCount,
      classRecordCount: lookcodePresets.classRecordCount,
      raceRecordCount: lookcodePresets.raceRecordCount,
      slot21Models: slot21PresetModels,
      runtimeApplied: false,
    },
    equipmentFixtureItems: {
      item1237: {
        id: item1237.id,
        name: item1237.name,
        englishName: item1237.englishName,
        equipmentSlotMask: item1237.equipmentSlotMask,
        look: item1237.look,
      },
      item1238: {
        id: item1238.id,
        name: item1238.name,
        englishName: item1238.englishName,
        equipmentSlotMask: item1238.equipmentSlotMask,
        look: item1238.look,
      },
    },
  },
  webContract: {
    faceReplacement: {
      selector: 'shapeName|name|group equals Head (trim + case-insensitive)',
      source: 'gayax-web/public/character-face-format.js',
      basePassCondition: 'sub.isFaceMaterial && faceTexture',
      overlaySource: 'appearanceTextures.get(sub.group) ?? appearanceTextures.get(sub.name)',
      drawOrder: 'base then overlay',
      materialNameMatching: false,
      originalClientSelectorCertainty: 'unresolved (E105-R02)',
    },
    dynamicColor: {
      rulesSource: ACTOR_DYNAMIC_COLOR_RULES_SOURCE,
      blendMode: ACTOR_DYNAMIC_COLOR_BLEND_MODE,
      shaderExpression: 'texel.rgb * uDynamicColor',
      slotToGroupBinding: true,
      skipsIndexZero: true,
      skipsClearDefaultUnresolved: true,
      faceBucketProducers: 0,
    },
    visualSlots: VISUAL_SLOT_DEFINITIONS.map((entry) => ({ ...entry })),
    primitivePresets: PRIMITIVE_PRESETS.map((preset, index) => ({
      model: index,
      targetVisualSlots: [...preset],
      targetGroups: preset.map((slot) => VISUAL_SLOT_DEFINITIONS[slot].name),
    })),
    colorTables: Object.fromEntries(
      Object.entries(DYNAMIC_COLOR_TABLES).map(([name, table]) => [
        name,
        {
          count: table.count,
          slots: [...table.slots],
          sourceBase: table.sourceBase,
          runtimeBase: table.runtimeBase,
          first: table.entries[0],
          last: table.entries.at(-1),
        },
      ]),
    ),
    conflictFamilies: VISUAL_GROUP_CONFLICT_FAMILIES.map((family) => [...family]),
    defaultBaseVisualSlotGroups: { ...DEFAULT_BASE_VISUAL_SLOT_GROUPS },
    lookcodeBasePresetRuntimeApplied: false,
    unresolvedCodes: [
      'DYNAMIC_COLOR_EXACT_BLEND_UNRESOLVED',
      'COLOR_ZERO_DEFAULT_BEHAVIOR',
      'TOBJECTS_JOIN_UNRESOLVED',
      'BASE_LOOKCODE_PRESETS_NOT_MERGED',
    ],
  },
  syntheticFixtures: {
    facePredicate: predicateFixture,
    faceSelection: faceSelectionFixture,
    textureLayers: layerFixture,
    equipment1237And1238: {
      lookcodesNonzero: equipmentBuilt.lookcodes
        .map((word, slotIndex) => (word === 0 ? null : { slotIndex, word }))
        .filter(Boolean),
      visibleGroups: equipmentComposed.visibleGroups,
      visiblePrimitiveSlots: equipmentVisiblePrimitiveSlots,
      textureBindings: [...equipmentTextureMap.entries()]
        .map(([group, descriptor]) => ({ group, ...descriptor }))
        .sort((left, right) => left.group.localeCompare(right.group)),
      defaultDynamicColorCount: equipmentDefaultColorMap.size,
      colorBuckets: equipmentResolved.colors,
      instanceColor5: {
        lookcodesNonzero: coloredLookcodes
          .map((word, slotIndex) => (word === 0 ? null : { slotIndex, word }))
          .filter(Boolean),
        dynamicColors: [...coloredMap.entries()]
          .map(([group, entry]) => ({ group, ...entry }))
          .sort((left, right) => left.group.localeCompare(right.group)),
      },
    },
    slot21Only: {
      slot21OwnColor: slot21Resolved.slots[21].color,
      visibleGroups: slot21Composed.visibleGroups,
      recordedColors: slot21Resolved.colors,
      dynamicColors: [...slot21DynamicColors.entries()]
        .map(([group, entry]) => ({ group, ...entry }))
        .sort((left, right) => left.group.localeCompare(right.group)),
    },
    lastWriterWins: {
      visiblePrimitiveSlots: overwriteResolved.visiblePrimitiveSlots,
      recordedColors: overwriteResolved.colors,
    },
    conflictFamilies: conflictFamilyFixtures,
  },
  corrections,
  findings,
  residuals,
  statusProposals,
  targetAcceptance,
  implementationRequirements,
  readonlyBoundary: readonlyBoundaryForOutputs,
  assertions,
  summary: null,
};

assertDeepEqual(
  'schema_required_keys_match_evidence',
  [...schemaDocument.required].sort(),
  Object.keys(evidence).sort(),
);
assertEqual('schema_root_closed', schemaDocument.additionalProperties, false);
const schemaRefs = [];
function collectSchemaRefs(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectSchemaRefs(item);
    return;
  }
  if (typeof node.$ref === 'string') schemaRefs.push(node.$ref);
  for (const value of Object.values(node)) collectSchemaRefs(value);
}
collectSchemaRefs(schemaDocument);
const unresolvedSchemaRefs = [...new Set(schemaRefs)].filter((reference) => (
  !reference.startsWith('#/$defs/')
  || !Object.hasOwn(schemaDocument.$defs, reference.slice('#/$defs/'.length))
));
assert(
  'schema_refs_resolve',
  unresolvedSchemaRefs.length === 0,
  unresolvedSchemaRefs.join(', '),
);

const seenAssertionIds = new Set();
const duplicateAssertionIds = [];
for (const entry of assertions) {
  if (seenAssertionIds.has(entry.id)) duplicateAssertionIds.push(entry.id);
  seenAssertionIds.add(entry.id);
}
assert(
  'assertion_ids_unique',
  duplicateAssertionIds.length === 0,
  duplicateAssertionIds.join(', '),
);
assertEqual('assertion_summary_failed', assertions.filter((entry) => !entry.passed).length, 0);
assertEqual(
  'assertion_summary_total',
  assertions.length,
  assertions.filter((entry) => entry.passed).length,
);
assertEqual('assertion_summary_player_models', playerModelMatrix.length, 11);
assertEqual('assertion_summary_face_pages', facePageEntries.length, 39);
assertEqual('assertion_summary_item_nifs', parsedAppearanceNifCount, 248);
assertEqual('assertion_summary_finding_count', findings.length, 14);
assertEqual('assertion_summary_correction_count', corrections.length, 5);
assertEqual('assertion_summary_residual_count', residuals.length, 12);
assertEqual('assertion_summary_status_proposal_count', statusProposals.length, 1);
const assertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.passed).length,
  failed: assertions.filter((entry) => !entry.passed).length,
  findings: findings.length,
  corrections: corrections.length,
  residuals: residuals.length,
  statusProposals: statusProposals.length,
  playerModels: playerModelMatrix.length,
  facePages: facePageEntries.length,
  itemNifs: parsedAppearanceNifCount,
};
evidence.summary = assertionSummary;

const contractDocument = {
  schemaVersion: SCHEMA_VERSION,
  contractId: 'gayax-e105-eye-material-contract-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND,
  routes: ROUTES,
  status: ROUND.status,
  claimBoundary:
    'Static A-B chain plus deterministic synthetic fixtures only. No runtime launch, live capture, DB access, pixel parity or Web product modification is claimed.',
  inputBoundary: {
    primary: primarySpecs.map((spec) => publicIdentity(primary[spec.id])),
    dependencies: dependencySpecs.map((spec) => publicIdentity(dependencies[spec.id])),
    sources: sourceSpecs.map((spec) => publicIdentity(sources[spec.id])),
  },
  eyeGeometryContract: {
    conclusion:
      'Player eyes are not standalone meshes. Dummy_eye_l/r are empty NiNode anchors whose parent chain terminates at Bip01 Head; visible eyes come from Head face texture.',
    nifCount: 22,
    modelCount: 11,
    lodCount: 44,
    eyeNodeBlockInstances: 88,
    perFileLogicalPairs: 2,
    perFileSideAnchors: 4,
    eyeNodeNodeType: 'NiNode',
    eyeNodeChildrenCount: 0,
    eyeNodeScale: 1,
    eyeNodeParent: 'Bip01 Head',
    allPlayerShapeNames: [...allPlayerShapeNames].sort(),
    forbiddenShapePattern: forbiddenEyeShapePattern.source,
    residualIds: ['E105-R07'],
  },
  facePageContract: {
    idFormula: 'faceTextureId = 256 + (model - 1) * 16 + face',
    baseTextureId: 256,
    stride: 16,
    modelCount: 11,
    pageCount: 39,
    pageDimensions: [128, 128],
    models: faceModelMatrix,
    universalHeadTarget: 'Head shape/primitive name (22/22 player NIFs, 44/44 LODs)',
    unstableMaterialNames: headMaterialCounts,
    headEarsMaterialRelationship: {
      sharedMaterialFiles: 10,
      differentMaterialFiles: 10,
      missingEarsFiles: 2,
      sharedMaterialFileIds: headEarsMaterialStats.sharedMaterialFiles,
      differentMaterialFileIds: headEarsMaterialStats.differentMaterialFiles,
      missingEarsFileIds: headEarsMaterialStats.missingEarsFiles,
    },
    uvBoundary: {
      headNearFullPage: true,
      p0001HeadLod0: p0001Hq.lods[0].head.uv,
      p0001EarsLod0: p0001Hq.lods[0].ears.uv,
      allPlayerHeadMinSpan: minPlayerHeadUvSpan,
    },
    ddsFallback0546: {
      sourcePngAllTransparent: true,
      sourceDdsFourCc: 'DXT5',
      sourceDdsDimensions: [128, 128],
      outputAlphaFull: 16384,
    },
    rgbaPageIds: faceRgbaPages,
    transparentPageIds: faceTransparentPages,
    opaqueRgbaPageIds: faceRgbaPages.filter((id) => !faceTransparentPages.includes(id)),
    clientSpecialCall: {
      site: '0x0042a22a',
      target: '0x0042bfa0',
      immediate: '0x15',
      addEcx: '0x3e8',
      meaning: 'special selector anchor only; face ID mapping unresolved',
      residualIds: ['E105-R01'],
    },
    residualIds: ['E105-R01', 'E105-R02', 'E105-R03', 'E105-R07'],
  },
  skinColorContract: {
    tables: {
      hairBeard33: { count: 33, slots: [1, 4], sourceBase: '0x0081cc50', runtimeBase: '0x0081d22c' },
      body65: {
        count: 65,
        slots: [0, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
        sourceBase: '0x0081ce40',
        runtimeBase: '0x0081d2b8',
      },
      slot21_17: { count: 17, slots: [21], sourceBase: '0x0081d160', runtimeBase: '0x0081cdf8' },
    },
    partitionCoversVisualSlots: '0..21 exactly once',
    slot21OwnColorTable: 'slot21_17',
    slot21PresetTargets: [11, 6],
    slot21PresetTargetColorTable: 'body65',
    faceColorBucketProducerCount: 0,
    currentBlendApproximation: 'texel.rgb * uDynamicColor',
    currentRulesSource: ACTOR_DYNAMIC_COLOR_RULES_SOURCE,
    currentBlendMode: ACTOR_DYNAMIC_COLOR_BLEND_MODE,
    colorBinding: 'visibleGroupDetails.visualSlot -> group',
    indexZeroBehavior: 'clearDefaultCertainty=unresolved and renderer skips application',
    residualIds: ['E105-R04', 'E105-R05', 'E105-R06', 'E105-R10'],
  },
  equipmentMaterialContract: {
    visualSlotCount: 22,
    primitivePresetCount: 26,
    renderModeTwoSlots: [6, 10, 11, 20],
    conflictFamilies: VISUAL_GROUP_CONFLICT_FAMILIES.map((family) => [...family]),
    textureDrawOrder: 'base texture then transparent overlay texture',
    faceReplacementDoesNotUseMaterialName: true,
    sharedAtlasIsNotSharedMaterial: true,
    externalSelectorTextureBoundPerVisibleGroup: true,
    itemNifCount: 248,
    itemNifShapeCount: 356,
    distinctItemMaterialNameCount: 59,
    crossFileReusedMaterialNameCount: crossFileReusedMaterialNames.length,
    crossTextureMaterialNameCount: 6,
    itemTextureCount: 112,
    itemNifTextureCount: 14,
    missingItemTextures: [121, 126],
    ddsDerivedItemTextures: [136, 137, 138, 139],
    fixture1237And1238: {
      visibleGroups: equipmentComposed.visibleGroups,
      surfaceBindings: [...equipmentTextureMap.entries()]
        .map(([group, descriptor]) => ({
          group,
          textureId: descriptor.appearanceId,
          fileName: descriptor.fileName,
        }))
        .sort((left, right) => left.group.localeCompare(right.group)),
      defaultColorBehavior: 'records index 0 as unresolved and applies no dynamic color',
      instanceColor5Behavior: 'Body/Legs/Shortskirt map to #6868d3 via gpu-multiply-approximation',
    },
    residualIds: ['E105-R08', 'E105-R09', 'E105-R11'],
  },
  webProductGapMatrix: [
    {
      capability: 'Head face-page base replacement',
      current: 'implemented by shape-name predicate Head',
      evidence: ['E105-F05', 'E105-X01', 'E105-X03'],
      gap: 'original selector and Ears sharing boundary unresolved',
    },
    {
      capability: 'Dynamic color approximation',
      current: 'GPU multiply for resolved non-zero indices, group-bound',
      evidence: ['E105-F07', 'E105-F09', 'E105-X05'],
      gap: 'exact blend, index 0, face bucket producer and original material state unresolved',
    },
    {
      capability: 'Equipment primitive and texture composition',
      current:
        '26 presets, conflict families, per-group overlay selector, last-writer override; overwrittenSourceSlotIndex currently null',
      evidence: ['E105-F10', 'E105-F11', 'E105-X02', 'E105-X07'],
      gap: 'TObjects join, 121/126 missing textures and alpha controller parity unresolved',
    },
    {
      capability: 'Base race/class lookcode presets',
      current: 'candidate composition archived with runtimeApplied=false',
      evidence: ['E105-F14'],
      gap: 'zero-slot fallback and client application order unresolved',
    },
  ],
  implementationRequirements,
  statusProposals,
  residuals: residuals.map((entry) => ({
    id: entry.id,
    grade: entry.grade,
    title: entry.title,
  })),
  readonlyBoundary: readonlyBoundaryForOutputs,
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
    'Do not upgrade beyond B-partial or claim original 1:1 until E105-R01 through E105-R12 are closed with static anchors plus runtime/pixel/Web acceptance as applicable.',
  readonlyBoundary: readonlyBoundaryForOutputs,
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
  artifact: 'gayax-e105-eye-material-manifest-v1',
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
  readonlyBoundary: readonlyBoundaryForOutputs,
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
  assertions: evidence.summary,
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
  corrections: corrections.length,
  residuals: residuals.length,
  statusProposals: statusProposals.length,
  targetAcceptance: targetAcceptance.length,
  implementationRequirements: implementationRequirements.length,
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

if (
  evidence.summary.failed > 0
  || readbackMismatches.length > 0
  || unexpectedEntries.length > 0
) {
  process.exitCode = 1;
}
