#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-zone599-water-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e103-zone599-water';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const writeMode = process.argv.includes('--write');
const serverRoot = process.env.GAYAX_E103_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E103_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const clientBinPath = process.env.GAYAX_E103_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E103_CLIENT_BIN)
  : path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');

const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 52,
  evidenceId: 'E103',
  issue: '#50',
  routes: Object.freeze({
    primary: Object.freeze(['RR-06-U09', 'RR-07-U08']),
    associated: Object.freeze([]),
  }),
  status: 'B-partial',
});

const SCHEMA_ID = 'gayax-e103-zone599-water-evidence-v1';
const SCHEMA_DOCUMENT_ID =
  'https://gayax.local/schemas/reverse-e103-zone599-water-evidence-v1.schema.json';
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'zone599-contract.json',
  'tinfo-water-contract.json',
  'evidence.json',
  'manifest.json',
]);

const NEIGHBOR_OFFSETS = Object.freeze([
  [0, 0], [0, 1], [1, 0], [0, -1], [-1, 0],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 0], [0, 2], [0, -2], [-2, 0],
  [2, 1], [2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2], [-2, 1], [-2, -1],
  [3, 0], [-3, 0], [0, 3], [0, -3],
  [1, 3], [-1, 3], [1, -3], [-1, -3], [3, 1], [-3, 1], [3, -1], [-3, -1],
  [2, 2], [2, -2], [-2, 2], [-2, -2],
].map((entry) => Object.freeze(entry)));

const TARGET_RAW_IDS = Object.freeze([
  3, 4, 5, 6, 7, 8, 99, 100, 101, 102, 103, 104, 120, 121, 122, 131,
  199, 200, 201, 202, 203, 204, 205, 220, 221, 222, 299, 300, 301, 302,
  303, 304, 320, 321, 322, 399, 400, 401, 402, 403, 404, 405, 406, 407,
  408, 409, 410, 420, 499, 500, 501, 502, 503, 520, 599,
]);

const WATER_FAMILIES = Object.freeze({
  1: Object.freeze(['w100', 'w101', 'w102', 'w103', 'w104']),
  2: Object.freeze(['w200', 'w201', 'w202', 'w203', 'w204']),
  3: Object.freeze(['w300', 'w301', 'w302', 'w303', 'w304']),
  4: Object.freeze(['w400', 'w401', 'w402', 'w403', 'w404', 'w406', 'w407', 'w409']),
  5: Object.freeze(['w500', 'w501', 'w502', 'w503']),
});

const SOURCE_PLACEMENT = Object.freeze([
  Object.freeze({ zoneId: 500, heightOffset: [0, 1280], tinfoOffset: [0, 1279] }),
  Object.freeze({ zoneId: 501, heightOffset: [640, 1280], tinfoOffset: [640, 1279] }),
  Object.freeze({ zoneId: 502, heightOffset: [0, 640], tinfoOffset: [0, 639] }),
  Object.freeze({ zoneId: 503, heightOffset: [640, 640], tinfoOffset: [640, 639] }),
]);

const inputSpecs = Object.freeze([
  { id: 'client_bin', role: 'canonical-client-pe32', relative: ['client', 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin'], absolute: clientBinPath, logicalPath: 'client/Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin', bytes: 4_337_664, sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a' },
  { id: 'zones_txt', role: 'canonical-client-zones-table', relative: ['gayax-web', 'imports', 'gayax-client', 'lang', '936', 'zones.txt'], logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt', bytes: 2_090, sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec' },
  { id: 'content_json', role: 'canonical-content-archive', relative: ['gayax-web', 'imports', 'gayax-content.json'], logicalPath: 'gayax-web/imports/gayax-content.json', bytes: 31_018_491, sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e' },
  { id: 'water_assets_json', role: 'canonical-water-asset-manifest', relative: ['gayax-web', 'imports', 'gayax-water-assets.json'], logicalPath: 'gayax-web/imports/gayax-water-assets.json', bytes: 521_273, sha256: '06778b75bac027b3abc39881716bd01bbb8bbadc9ffef8c3732f8998f6b787f6' },
  { id: 'e80_report', role: 'reference-e80-detail599-report', relative: ['gayax-web', 'output', 'reverse-map-grs-authority', 'e80-detail599', 'e80-detail599-report.json'], logicalPath: 'gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.json', bytes: 126_912, sha256: '63f5f51386103a2a1985c609c6452e399117daeb5e88a843117dc50a6ff036b9' },
  { id: 'e94_water_census', role: 'reference-e94-patrol-water-census', relative: ['gayax-web', 'output', 'reverse-e94-dynamic-scene-doors', 'patrol-water-census.json'], logicalPath: 'gayax-web/output/reverse-e94-dynamic-scene-doors/patrol-water-census.json', bytes: 81_762, sha256: '58736e59247157b329569a5043c87adf5f1f09621a68e3ec0177ad91ecfdcaa1' },
  { id: 'zoned', role: 'canonical-zone-server-elf32', serverRelative: ['game', 'newworld', 'zoned', 'zoned'], logicalPath: 'server/home/game/newworld/zoned/zoned', bytes: 3_380_823, sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb' },
  { id: 'add_watermap', role: 'canonical-zoned-helper-add-watermap', serverRelative: ['game', 'newworld', 'zoned', 'add_watermap'], logicalPath: 'server/home/game/newworld/zoned/add_watermap', bytes: 80_547, sha256: '528c73e48328bdb3857dbdf54a10e7395c5a637ad499038c37986e8a411f8060' },
  { id: 'ext_tinfo', role: 'canonical-zoned-helper-ext-tinfo', serverRelative: ['game', 'newworld', 'zoned', 'ext_tinfo'], logicalPath: 'server/home/game/newworld/zoned/ext_tinfo', bytes: 81_354, sha256: '666958afb0883b7f66ab7a2eb061d8da086f74e13601c37ebfcf7955e0d8d2df' },
  { id: 'fix_hmap', role: 'canonical-zoned-helper-fix-hmap', serverRelative: ['game', 'newworld', 'zoned', 'fix_hmap'], logicalPath: 'server/home/game/newworld/zoned/fix_hmap', bytes: 80_039, sha256: 'e4fa705e2816934d09ae57751730a33ec264fb24e9ba8a417c9c6303885776fc' },
  { id: 'fusezone', role: 'canonical-zoned-helper-fusezone', serverRelative: ['game', 'newworld', 'zoned', 'fusezone'], logicalPath: 'server/home/game/newworld/zoned/fusezone', bytes: 228_571, sha256: '408819672f808714f4ebf519ca090d07845186db0ee5766e65304a77b7a0f179' },
  { id: 'fusespawn', role: 'canonical-zoned-helper-fusespawn', serverRelative: ['game', 'newworld', 'zoned', 'fusespawn'], logicalPath: 'server/home/game/newworld/zoned/fusespawn', bytes: 228_636, sha256: '3424b62bc1fbfeeaa86b14602bb43831ac7ce75a7bde357fbb94c1a47a34e544' },
  { id: 'height599', role: 'target-composite-height599', serverRelative: ['game', 'newworld', 'zoned', 'height599.raw'], logicalPath: 'server/home/game/newworld/zoned/height599.raw', bytes: 3_281_922, sha256: '78be9d7635d87438d49985c7b1a50f66d31eb30f86a0e161222ecd8871529dac' },
  { id: 'tinfo599', role: 'target-composite-tinfo599', serverRelative: ['game', 'newworld', 'zoned', 'tinfo599.raw'], logicalPath: 'server/home/game/newworld/zoned/tinfo599.raw', bytes: 1_638_400, sha256: '657219bc1ae21b952b42314dcf1e77764dea1b439e1be2d34ba8c91c34c0b53d' },
  { id: 'height220', role: 'calibration-missing-height220', serverRelative: ['game', 'newworld', 'zoned', 'height220.raw'], logicalPath: 'server/home/game/newworld/zoned/height220.raw', bytes: 821_762, sha256: '1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627' },
  { id: 'height320', role: 'calibration-missing-height320', serverRelative: ['game', 'newworld', 'zoned', 'height320.raw'], logicalPath: 'server/home/game/newworld/zoned/height320.raw', bytes: 821_762, sha256: '6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1' },
  { id: 'height221', role: 'calibration-height221', serverRelative: ['game', 'newworld', 'zoned', 'height221.raw'], logicalPath: 'server/home/game/newworld/zoned/height221.raw', bytes: 821_762 },
  { id: 'tinfo221', role: 'calibration-tinfo221', serverRelative: ['game', 'newworld', 'zoned', 'tinfo221.raw'], logicalPath: 'server/home/game/newworld/zoned/tinfo221.raw', bytes: 409_600, sha256: '76cee2a67c5384e512cb01331b3dd9810333f5629d42be24b02309711abed243' },
  { id: 'height420', role: 'calibration-height420', serverRelative: ['game', 'newworld', 'zoned', 'height420.raw'], logicalPath: 'server/home/game/newworld/zoned/height420.raw', bytes: 821_762 },
  { id: 'tinfo420', role: 'calibration-tinfo420', serverRelative: ['game', 'newworld', 'zoned', 'tinfo420.raw'], logicalPath: 'server/home/game/newworld/zoned/tinfo420.raw', bytes: 409_600, sha256: 'ff01f105e76560ab27a83d2910d55358a747bca893b92d69578845a8f9dc060c' },
  ...SOURCE_PLACEMENT.flatMap(({ zoneId }) => [
    { id: `height${zoneId}`, role: `source-height${zoneId}`, serverRelative: ['game', 'newworld', 'zoned', `height${zoneId}.raw`], logicalPath: `server/home/game/newworld/zoned/height${zoneId}.raw`, bytes: 821_762 },
    { id: `tinfo${zoneId}`, role: `source-tinfo${zoneId}`, serverRelative: ['game', 'newworld', 'zoned', `tinfo${zoneId}.raw`], logicalPath: `server/home/game/newworld/zoned/tinfo${zoneId}.raw`, bytes: 409_600 },
  ]),
]);

const assertions = [];
const findings = [];
const residuals = [];
const implementationRequirements = [];

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function lineCount(text) {
  return text.split('\n').length - 1;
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

function resolveInputPath(spec) {
  if (spec.absolute) return spec.absolute;
  if (spec.serverRelative) return path.join(serverRoot, ...spec.serverRelative);
  return path.join(projectRoot, ...spec.relative);
}

function loadInput(spec) {
  const filePath = resolveInputPath(spec);
  assert(`input.exists.${spec.id}`, fs.existsSync(filePath), spec.logicalPath);
  const bytes = fs.readFileSync(filePath);
  assertEqual(`input.bytes.${spec.id}`, bytes.length, spec.bytes);
  const digest = sha256(bytes);
  if (spec.sha256) assertEqual(`input.sha256.${spec.id}`, digest, spec.sha256);
  return {
    meta: {
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: bytes.length,
      sha256: digest,
    },
    bytes,
  };
}

function readFloatAt(buffer, offset) {
  return buffer.readFloatLE(offset);
}

function findElfSegmentOffset(buffer, virtualAddress) {
  assert('elf.magic', buffer.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46])), 'ELF magic');
  assertEqual('elf.class32', buffer[4], 1);
  assertEqual('elf.littleEndian', buffer[5], 1);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const entrySize = buffer.readUInt16LE(42);
  const entryCount = buffer.readUInt16LE(44);
  for (let index = 0; index < entryCount; index += 1) {
    const base = programHeaderOffset + index * entrySize;
    const type = buffer.readUInt32LE(base);
    const fileOffset = buffer.readUInt32LE(base + 4);
    const virtualStart = buffer.readUInt32LE(base + 8);
    const fileSize = buffer.readUInt32LE(base + 16);
    if (type === 1 && virtualAddress >= virtualStart && virtualAddress < virtualStart + fileSize) {
      return fileOffset + virtualAddress - virtualStart;
    }
  }
  throw new Error(`No ELF segment maps ${hex(virtualAddress)}`);
}

function functionEvidenceFromElf(buffer, specs) {
  return specs.map((spec) => {
    const offset = findElfSegmentOffset(buffer, spec.va);
    const bytes = buffer.subarray(offset, offset + spec.size);
    const digest = sha256(bytes);
    assertEqual(`elf.function.${spec.name}.size`, bytes.length, spec.size);
    assertEqual(`elf.function.${spec.name}.sha256`, digest, spec.sha256);
    return {
      name: spec.name,
      entry: hex(spec.va),
      endExclusive: hex(spec.va + spec.size),
      bodyBytes: spec.size,
      fileOffset: hex(offset),
      sha256: digest,
    };
  });
}

function functionEvidenceFromPe(buffer, specs) {
  assert('pe.mz', buffer.subarray(0, 2).toString('ascii') === 'MZ', 'MZ header');
  const peOffset = buffer.readUInt32LE(0x3c);
  assert('pe.signature', buffer.subarray(peOffset, peOffset + 4).toString('ascii') === 'PE\0\0', 'PE signature');
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalSize = buffer.readUInt16LE(peOffset + 20);
  const sectionTable = peOffset + 24 + optionalSize;
  const imageBase = buffer.readUInt32LE(peOffset + 24 + 28);
  function vaToOffset(va) {
    const rva = va - imageBase;
    for (let index = 0; index < sectionCount; index += 1) {
      const base = sectionTable + index * 40;
      const virtualSize = buffer.readUInt32LE(base + 8);
      const virtualAddress = buffer.readUInt32LE(base + 12);
      const rawSize = buffer.readUInt32LE(base + 16);
      const rawOffset = buffer.readUInt32LE(base + 20);
      const span = Math.max(virtualSize, rawSize);
      if (rva >= virtualAddress && rva < virtualAddress + span) {
        return rawOffset + (rva - virtualAddress);
      }
    }
    throw new Error(`No PE section maps ${hex(va)}`);
  }
  return specs.map((spec) => {
    const offset = vaToOffset(spec.va);
    const bytes = buffer.subarray(offset, offset + spec.size);
    const digest = sha256(bytes);
    assertEqual(`pe.function.${spec.name}.size`, bytes.length, spec.size);
    assertEqual(`pe.function.${spec.name}.sha256`, digest, spec.sha256);
    return {
      name: spec.name,
      entry: hex(spec.va),
      endExclusive: hex(spec.va + spec.size),
      bodyBytes: spec.size,
      fileOffset: hex(offset),
      sha256: digest,
    };
  });
}

function parseZonesTxt(text) {
  const lines = text.split(/\r?\n/);
  const records = new Map();
  for (let index = 0; index < lines.length; index += 1) {
    if (!/^#\d+$/.test(lines[index])) continue;
    const zoneId = Number(lines[index].slice(1));
    const name = lines[index + 1];
    const flags = lines[index + 2].trim().split(/\s+/).map(Number);
    const type = Number(lines[index + 3]);
    const origin = lines[index + 4].trim().split(/\s+/).map(Number);
    const size = lines[index + 5].trim().split(/\s+/).map(Number);
    records.set(zoneId, {
      zoneId,
      name,
      flags,
      type,
      rect: {
        xMin: origin[0],
        yMin: origin[1],
        width: size[0],
        height: size[1],
        xMaxExclusive: origin[0] + size[0],
        yMaxExclusive: origin[1] + size[1],
      },
    });
  }
  return records;
}

function reconstructHeight599(sourceBytes) {
  const output = Buffer.alloc(1281 * 1281 * 2);
  for (const placement of SOURCE_PLACEMENT) {
    const raw = sourceBytes.get(placement.zoneId);
    assertEqual(`height599.source.${placement.zoneId}.bytes`, raw.length, 641 * 641 * 2);
    const [offX, offY] = placement.heightOffset;
    for (let sourceRow = 0; sourceRow < 641; sourceRow += 1) {
      const internalRow = offY - sourceRow;
      const outputRow = 1280 - internalRow;
      raw.copy(
        output,
        (outputRow * 1281 + offX) * 2,
        sourceRow * 641 * 2,
        (sourceRow + 1) * 641 * 2,
      );
    }
  }
  return output;
}

function reconstructTinfo599(sourceBytes) {
  const output = Buffer.alloc(1280 * 1280, 0x80);
  for (const placement of SOURCE_PLACEMENT) {
    const raw = sourceBytes.get(placement.zoneId);
    assertEqual(`tinfo599.source.${placement.zoneId}.bytes`, raw.length, 640 * 640);
    const [offX, offY] = placement.tinfoOffset;
    for (let sourceRow = 0; sourceRow < 640; sourceRow += 1) {
      const internalRow = offY - sourceRow;
      const outputRow = 1279 - internalRow;
      raw.copy(
        output,
        outputRow * 1280 + offX,
        sourceRow * 640,
        (sourceRow + 1) * 640,
      );
    }
  }
  return output;
}

function summarizeHeight(buffer) {
  let minimum = 65535;
  let maximum = 0;
  let zeroCells = 0;
  let sum = 0;
  const histogram = new Map();
  for (let offset = 0; offset < buffer.length; offset += 2) {
    const value = buffer.readUInt16LE(offset);
    if (value < minimum) minimum = value;
    if (value > maximum) maximum = value;
    if (value === 0) zeroCells += 1;
    sum += value;
    histogram.set(value, (histogram.get(value) ?? 0) + 1);
  }
  return {
    cells: buffer.length / 2,
    min: minimum,
    max: maximum,
    zeroCells,
    sum,
    distinctValues: histogram.size,
  };
}

function summarizeBytes(buffer) {
  const histogram = {};
  for (const byte of buffer) histogram[byte] = (histogram[byte] ?? 0) + 1;
  return {
    bytes: buffer.length,
    sha256: sha256(buffer),
    histogram: Object.fromEntries(
      Object.keys(histogram)
        .map(Number)
        .sort((left, right) => left - right)
        .map((key) => [String(key), histogram[key]]),
    ),
  };
}

function boundaryMismatches(heightByZone) {
  let horizontal = 0;
  let vertical = 0;
  for (let row = 0; row < 641; row += 1) {
    for (const [left, right] of [[500, 501], [502, 503]]) {
      const leftValue = heightByZone.get(left).readUInt16LE((row * 641 + 640) * 2);
      const rightValue = heightByZone.get(right).readUInt16LE((row * 641) * 2);
      if (leftValue !== rightValue) horizontal += 1;
    }
  }
  for (let column = 0; column < 641; column += 1) {
    for (const [top, bottom] of [[500, 502], [501, 503]]) {
      const topValue = heightByZone.get(top).readUInt16LE((640 * 641 + column) * 2);
      const bottomValue = heightByZone.get(bottom).readUInt16LE(column * 2);
      if (topValue !== bottomValue) vertical += 1;
    }
  }
  return {
    horizontalPairs: [[500, 501], [502, 503]],
    verticalPairs: [[500, 502], [501, 503]],
    horizontalMismatches: horizontal,
    verticalMismatches: vertical,
  };
}

function predictTinfoFromHeight(heightBuffer) {
  assertEqual('ext_tinfo.predict.input.bytes', heightBuffer.length, 641 * 641 * 2);
  const output = Buffer.alloc(640 * 640);
  for (let row = 0; row < 640; row += 1) {
    for (let column = 0; column < 640; column += 1) {
      const topLeft = heightBuffer.readUInt16LE((row * 641 + column) * 2);
      const topRight = heightBuffer.readUInt16LE((row * 641 + column + 1) * 2);
      const bottomLeft = heightBuffer.readUInt16LE(((row + 1) * 641 + column) * 2);
      const bottomRight = heightBuffer.readUInt16LE(((row + 1) * 641 + column + 1) * 2);
      const nonzeroCount = [topLeft, topRight, bottomLeft, bottomRight]
        .filter((value) => value !== 0)
        .length;
      let value;
      if (nonzeroCount < 4) {
        value = 0x80;
      } else {
        const mean = (topLeft + topRight + bottomLeft + bottomRight) >> 2;
        const deviation =
          Math.abs(topLeft - mean) +
          Math.abs(topRight - mean) +
          Math.abs(bottomLeft - mean) +
          Math.abs(bottomRight - mean);
        value = deviation < 800 ? 0 : 0x80;
      }
      output[row * 640 + column] = value;
    }
  }
  return output;
}

function aggregateRawHash(directory, pattern) {
  const fileNames = fs
    .readdirSync(directory)
    .filter((name) => pattern.test(name))
    .sort();
  const hash = createHash('sha256');
  for (const fileName of fileNames) {
    hash.update(fileName);
    hash.update(Buffer.from([0]));
    hash.update(fs.readFileSync(path.join(directory, fileName)));
  }
  return {
    fileNames,
    ids: fileNames.map((fileName) => Number(fileName.match(/\d{3}/)[0])),
    aggregateSha256: hash.digest('hex'),
  };
}

function distanceSquared(slot, targetX, targetY) {
  const dx = slot.x - targetX;
  const dy = slot.y - targetY;
  return dx * dx + dy * dy;
}

function selectSlotModel(slots, targetX, targetY) {
  for (let index = 0; index < 64; index += 1) {
    if (slots[index].pointer === 0) {
      return { index, reason: 'first-empty-slot', initialMaxDistance: null };
    }
  }
  const initialMaxDistance = distanceSquared(slots[0], targetX, targetY);
  let selected = 0;
  let selectedDistance = initialMaxDistance;
  for (let index = 0; index < 64; index += 1) {
    if (slots[index].presence === 1) continue;
    const candidateDistance = distanceSquared(slots[index], targetX, targetY);
    if (selectedDistance < candidateDistance) {
      selected = index;
      selectedDistance = candidateDistance;
    }
  }
  const selectedSlot = slots[selected];
  return {
    index: selected,
    reason: 'farthest-non-present-from-slot0-baseline',
    initialMaxDistance,
    selectedDistance,
    disposition:
      selectedSlot.x === 0 && selectedSlot.y === 0
        ? 'release-and-clear-slot'
        : 'call-FUN_0057dde0',
  };
}

function createSlotFixture() {
  return Array.from({ length: 64 }, (_, index) => ({
    pointer: index === 0 ? 1 : 0,
    x: 0,
    y: 0,
    presence: 0,
    active: 0,
  }));
}

function makeFullSlots() {
  const slots = createSlotFixture();
  for (let index = 0; index < 64; index += 1) {
    slots[index].pointer = 1;
    slots[index].x = 100 + index;
    slots[index].y = 100 + index;
  }
  return slots;
}

function findSlotIndexByCoordinate(slots, x, y) {
  return slots.findIndex((slot) => slot.pointer !== 0 && slot.x === x && slot.y === y);
}

function b010Model(state, chunkX, chunkY, resolveZone) {
  const active = Array(64).fill(false);
  for (const [dx, dy] of NEIGHBOR_OFFSETS) {
    const index = findSlotIndexByCoordinate(state.slots, chunkX + dx, chunkY + dy);
    if (index !== -1) active[index] = true;
  }
  for (let index = 0; index < 64; index += 1) {
    state.slots[index].active = active[index] ? 1 : 0;
  }

  let consumed = 0;
  for (const [dx, dy] of NEIGHBOR_OFFSETS) {
    const targetX = chunkX + dx;
    const targetY = chunkY + dy;
    let index = findSlotIndexByCoordinate(state.slots, targetX, targetY);
    const slotUsable = index === -1 || state.slots[index].pointer === 0;
    if (slotUsable && resolveZone(targetX, targetY) !== 0) {
      if (index === -1) {
        const selection = selectSlotModel(state.slots, targetX, targetY);
        index = selection.index;
        state.slots[index] = {
          pointer: 1,
          x: targetX,
          y: targetY,
          presence: 1,
          active: 1,
        };
        active[index] = true;
      } else {
        state.slots[index].presence = 1;
        active[index] = true;
      }
      state.ff74 = index;
      state.ff78 = 1;
      return {
        hit: true,
        slotIndex: index,
        target: [targetX, targetY],
        consumedOffsets: consumed,
        zoneId: resolveZone(targetX, targetY),
      };
    }
    consumed += 1;
  }

  const preservePendingStreamingState =
    state.mode === 2 && state.pendingQueue.length !== 0;
  if (!preservePendingStreamingState) {
    state.ff7c = 37;
    state.mode = 2;
    for (let index = 0; index < 64; index += 1) state.slots[index].active = 0;
  }
  return {
    hit: false,
    slotIndex: null,
    target: null,
    consumedOffsets: 37,
    preservedPendingState: preservePendingStreamingState,
  };
}

function chunkFromPosition(position) {
  return Math.trunc((position + 10_000_000) * 0.0001);
}

function advanceAc10Model(state, position, timestamp, options = {}) {
  if (state.mode === 0) return { blocked: false, state: state.ff78, timestampUpdated: false };
  if (options.currentZoneRoutable === false) {
    return { blocked: false, state: state.ff78, timestampUpdated: false };
  }
  let threshold = null;
  if (state.ff78 === 6) {
    if (state.mode === 2) threshold = 0.05;
  } else if (state.mode === 2) {
    threshold = 0.1;
  }
  if (threshold !== null) {
    const delta = timestamp - state.lastTimestamp;
    if (delta < threshold) {
      return { blocked: true, state: state.ff78, timestampUpdated: false };
    }
  }

  const chunkX = chunkFromPosition(position.x);
  const chunkY = chunkFromPosition(position.y);
  const matchedSlot = findSlotIndexByCoordinate(state.slots, chunkX, chunkY);
  if (state.ff70 !== matchedSlot) {
    const zoneId = options.resolveZone ? options.resolveZone(chunkX, chunkY) : 0;
    if (zoneId !== 0) state.ff5e00 = zoneId;
    state.ff70 = matchedSlot;
    state.dirty = true;
    if (state.ff78 === 6 || state.ff78 === 7) state.ff78 = 0;
  }

  if (state.ff78 === 7) {
    state.lastTimestamp = timestamp;
    return { blocked: false, state: 7, timestampUpdated: true };
  }
  if (state.ff78 === 0) {
    const result = b010Model(state, chunkX, chunkY, options.resolveZone ?? (() => 0));
    if (state.ff78 !== 1) state.ff78 = state.pendingQueue.length !== 0 ? 6 : 7;
    state.lastTimestamp = timestamp;
    return { blocked: false, state: state.ff78, timestampUpdated: true, result };
  }
  if (state.ff78 === 1) {
    state.ff78 = 2;
  } else if (state.ff78 === 2) {
    state.ff78 = 3;
  } else if (state.ff78 === 3) {
    state.ff78 = 4;
  } else if (state.ff78 === 4) {
    state.ff78 = 5;
  } else if (state.ff78 === 5) {
    state.ff78 = 0;
  } else if (state.ff78 === 6) {
    b010Model(state, chunkX, chunkY, options.resolveZone ?? (() => 0));
    if (state.ff78 === 6 && state.pendingQueue.length !== 0) {
      state.pendingQueue.shift();
      if (state.pendingQueue.length === 0) state.ff78 = 0;
    }
  }
  state.lastTimestamp = timestamp;
  return { blocked: false, state: state.ff78, timestampUpdated: true };
}

function decodeTinfoModel(raw, xRes, yRes) {
  const rows = [];
  for (let row = yRes - 1; row >= 0; row -= 1) {
    const memoryRow = [];
    for (let column = 0; column < xRes; column += 1) {
      memoryRow.push({
        height: 10000,
        blockerCount: 0,
        terrainByte: raw[row * xRes + column],
      });
    }
    rows.push(memoryRow);
  }
  return rows;
}

function getTinfoPositionModel(fields, position) {
  if (!fields.hasTinfo) return 0;
  const mappedX = Math.trunc(
    0.5 +
      ((position.x - 3.90625 - fields.zoneMinX) * fields.tiXRes) / fields.zoneWidth,
  );
  const mappedY = Math.trunc(
    0.5 +
      ((position.y - 3.90625 - fields.zoneMinY) * fields.tiYRes) / fields.zoneHeight,
  );
  if (
    mappedX < 0 ||
    mappedY < 0 ||
    mappedX >= fields.tiXRes ||
    mappedY >= fields.tiYRes
  ) {
    return 0x80;
  }
  return fields.rows[mappedY][mappedX].terrainByte;
}

function isForbidPositionModel(fields, position) {
  if (!fields.hasTinfo) return 0;
  const mappedX = Math.trunc(
    0.5 +
      ((position.x - 3.90625 - fields.zoneMinX) * fields.tiXRes) / fields.zoneWidth,
  );
  const mappedY = Math.trunc(
    0.5 +
      ((position.y - 3.90625 - fields.zoneMinY) * fields.tiYRes) / fields.zoneHeight,
  );
  if (
    mappedX < 0 ||
    mappedY < 0 ||
    mappedX >= fields.tiXRes ||
    mappedY >= fields.tiYRes
  ) {
    return 1;
  }
  const cell = fields.rows[mappedY][mappedX];
  return (cell.terrainByte & 0x80) !== 0 || cell.blockerCount >= 2 ? 1 : 0;
}

const loadedInputs = Object.fromEntries(
  inputSpecs.map((spec) => {
    const loaded = loadInput(spec);
    return [spec.id, { ...loaded, input: loaded }];
  }),
);
const inputs = Object.fromEntries(
  Object.entries(loadedInputs).map(([id, loaded]) => [id, loaded.bytes]),
);
const inputArtifacts = Object.fromEntries(
  Object.entries(loadedInputs).map(([id, loaded]) => [id, loaded.meta]),
);

// Reference pseudocode inputs are stored in the repository and are hashed here.
const pseudocodeSpecs = [
  {
    id: 'add_watermap_pseudocode',
    relativePath: 'gayax-web/output/reverse-map-grs-authority/ghidra/decompiled/add_watermap.pseudocode.c',
    patterns: [
      'Usage add_watermap <heightmap> <watermap>',
      '"tinfo write error??"',
      '0x64501',
      '0x281',
    ],
  },
  {
    id: 'ext_tinfo_pseudocode',
    relativePath: 'gayax-web/output/reverse-map-grs-authority/ghidra/decompiled/ext_tinfo.pseudocode.c',
    patterns: [
      'Usage ext_tinfo <input heightmap> <output tinfo>',
      'bVar3 < 4',
      '< 800',
      '0x64000',
    ],
  },
  {
    id: 'fix_hmap_pseudocode',
    relativePath: 'gayax-web/output/reverse-map-grs-authority/ghidra/decompiled/fix_hmap.pseudocode.c',
    patterns: [
      'Usage fix_hmap <heightmap>',
      '== 0)',
      '= 0x3000',
    ],
  },
  {
    id: 'fusezone_pseudocode',
    relativePath: 'gayax-web/output/reverse-map-grs-authority/ghidra/decompiled/fusezone.pseudocode.c',
    patterns: [
      'fuse_heightmap',
      'fuse_tinfo',
      'height%.3d.raw',
      'tinfo%.3d.raw',
      'target zone number MUST be ended',
    ],
  },
];

const pseudocodeArtifacts = {};
for (const spec of pseudocodeSpecs) {
  const filePath = path.join(projectRoot, spec.relativePath);
  assert(`pseudocode.exists.${spec.id}`, fs.existsSync(filePath), spec.relativePath);
  const bytes = fs.readFileSync(filePath);
  const text = bytes.toString('utf8');
  for (const pattern of spec.patterns) {
    assert(`pseudocode.pattern.${spec.id}`, text.includes(pattern), pattern);
  }
  pseudocodeArtifacts[spec.id] = {
    logicalPath: spec.relativePath,
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
}
assertEqual(
  'pseudocode.fusezone.sha256',
  pseudocodeArtifacts.fusezone_pseudocode.sha256,
  '19cdf7d95b57fba921489180f298fad40d4329b1f6f929507504276aa54c994e',
);

const clientBin = inputs.client_bin;
const zonedBin = inputs.zoned;
const zonesText = inputs.zones_txt.toString('latin1');
const contentArchive = JSON.parse(inputs.content_json.toString('utf8'));
const waterAssets = JSON.parse(inputs.water_assets_json.toString('utf8'));
const e80Report = JSON.parse(inputs.e80_report.toString('utf8'));
const e94Census = JSON.parse(inputs.e94_water_census.toString('utf8'));
const zoneDataById = new Map(contentArchive.zoneData.map((zone) => [Number(zone.zoneId), zone]));

// Zone 599 composite reconstruction.
const sourceHeights = new Map(SOURCE_PLACEMENT.map(({ zoneId }) => [zoneId, inputs[`height${zoneId}`]]));
const sourceTinfo = new Map(SOURCE_PLACEMENT.map(({ zoneId }) => [zoneId, inputs[`tinfo${zoneId}`]]));
const reconstructedHeight599 = reconstructHeight599(sourceHeights);
const reconstructedTinfo599 = reconstructTinfo599(sourceTinfo);
assert('zone599.height.reconstruction.zeroDiff', reconstructedHeight599.equals(inputs.height599), 'height599 byte-exact');
assert('zone599.tinfo.reconstruction.zeroDiff', reconstructedTinfo599.equals(inputs.tinfo599), 'tinfo599 byte-exact');
const height599Stats = summarizeHeight(inputs.height599);
const tinfo599Stats = summarizeBytes(inputs.tinfo599);
assertDeepEqual('zone599.height.stats', height599Stats, {
  cells: 1_640_961,
  min: 0,
  max: 65535,
  zeroCells: 393,
  sum: 19_291_919_755,
  distinctValues: 13_285,
});
assertEqual('zone599.height.stats.distinctValues', height599Stats.distinctValues, 13_285);
assertDeepEqual('zone599.tinfo.stats', tinfo599Stats, {
  bytes: 1_638_400,
  sha256: '657219bc1ae21b952b42314dcf1e77764dea1b439e1be2d34ba8c91c34c0b53d',
  histogram: { '0': 977_344, '5': 153_592, '8': 17_082, '13': 6_926, '255': 483_456 },
});
const heightBoundary = boundaryMismatches(sourceHeights);
assertEqual('zone599.sourceBoundary.horizontal', heightBoundary.horizontalMismatches, 0);
assertEqual('zone599.sourceBoundary.vertical', heightBoundary.verticalMismatches, 0);

const zonesTxtRecords = parseZonesTxt(zonesText);
assertEqual('zonesTxt.recordCount', zonesTxtRecords.size, 49);
const zones599 = zonesTxtRecords.get(599);
assertDeepEqual('zonesTxt.599', zones599, {
  zoneId: 599,
  name: 'Island of Red Desert',
  flags: [0, 0],
  type: 2,
  rect: {
    xMin: 960,
    yMin: 1006,
    width: 20,
    height: 20,
    xMaxExclusive: 980,
    yMaxExclusive: 1026,
  },
});
const content599 = zoneDataById.get(599);
assertDeepEqual('content.zone599.bounds', content599.bounds, {
  minX: -20000,
  minY: -2000,
  maxX: -10000,
  maxY: 8000,
  width: 10000,
  height: 10000,
});
const expectedHeightPlacement = e80Report.zone599.fusezone.fz599Lines.slice(3, 7);
const expectedTinfoPlacement = e80Report.zone599.fusezone.fz599Lines.slice(8, 12);
assertDeepEqual('fusezone.fz599.heightPlacement', expectedHeightPlacement, [
  ' Zone 500, offset=(0,1280)',
  ' Zone 501, offset=(640,1280)',
  ' Zone 502, offset=(0,640)',
  ' Zone 503, offset=(640,640)',
]);
assertDeepEqual('fusezone.fz599.tinfoPlacement', expectedTinfoPlacement, [
  ' Zone 500, offset=(0,1279)',
  ' Zone 501, offset=(640,1279)',
  ' Zone 502, offset=(0,639)',
  ' Zone 503, offset=(640,639)',
]);
assertDeepEqual(
  'e80.599.sourceOffsets',
  e80Report.zone599.zoneData.sourceZones.map((zone) => [zone.zoneId, zone.boundsRect.xMin, zone.boundsRect.yMin]),
  [[500, 960, 1006], [501, 970, 1006], [502, 960, 996], [503, 970, 996]],
);
assertEqual('e80.599.targetRecordWinsInsideBounds', e80Report.zone599.selector.targetRecordWinsInsideBounds, 0);
assertEqual('e80.599.targetRecordWinsInDeclaredRect', e80Report.zone599.selector.targetRecordWinsInDeclaredRect, 200);
assertEqual('e80.599.declaredRectOutsideBoundsChunks', e80Report.zone599.selector.declaredRectOutsideBoundsChunks, 200);
assertEqual('e80.599.neighborQueries', e80Report.zone599.neighborhood.neighborQueriesResolving599, 490);
assertEqual('e80.599.neighborUniqueCoords', e80Report.zone599.neighborhood.uniqueCandidateTargetCoords, 60);
assertEqual('e80.599.freshStateFirstHit599Count', e80Report.zone599.neighborhood.freshStateFirstHit599Count, 0);
assertEqual('e80.599.zoneGrsExists', e80Report.zone599.resources.zoneGrsFile599Exists, false);
assertEqual('e80.599.detailInfoExists', e80Report.zone599.resources.detailInfo599Exists, false);
assertEqual('e80.599.detailMapExists', e80Report.zone599.resources.detailMap599Exists, false);
assertEqual('e80.599.mapDdsExists', e80Report.zone599.resources.mapDds599Exists, false);

// tinfo / height inventory and ext_tinfo calibration.
const serverZoneDirectory = path.join(serverRoot, 'game', 'newworld', 'zoned');
const heightInventory = aggregateRawHash(serverZoneDirectory, /^height\d{3}\.raw$/);
const tinfoInventory = aggregateRawHash(serverZoneDirectory, /^tinfo\d{3}\.raw$/);
assertDeepEqual('raw.height.ids', heightInventory.ids, TARGET_RAW_IDS.filter((id) => id !== 120 && id !== 520));
assertDeepEqual('raw.tinfo.ids', tinfoInventory.ids, TARGET_RAW_IDS.filter((id) => ![120, 220, 320, 520].includes(id)));
assertEqual('raw.height.missing', TARGET_RAW_IDS.filter((id) => !heightInventory.ids.includes(id)).join(','), '120,520');
assertEqual('raw.tinfo.missing', TARGET_RAW_IDS.filter((id) => !tinfoInventory.ids.includes(id)).join(','), '120,220,320,520');
assertEqual('raw.height.aggregateSha256', heightInventory.aggregateSha256, 'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f');
assertEqual('raw.tinfo.aggregateSha256', tinfoInventory.aggregateSha256, '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9');

const tinfo221 = predictTinfoFromHeight(inputs.height221);
const tinfo420 = predictTinfoFromHeight(inputs.height420);
assert('ext_tinfo.calibration.221.exact', tinfo221.equals(inputs.tinfo221), 'height221 -> tinfo221 byte-exact');
assert('ext_tinfo.calibration.420.exact', tinfo420.equals(inputs.tinfo420), 'height420 -> tinfo420 byte-exact');
assertEqual('ext_tinfo.calibration.221.sha256', sha256(tinfo221), '76cee2a67c5384e512cb01331b3dd9810333f5629d42be24b02309711abed243');
assertEqual('ext_tinfo.calibration.420.sha256', sha256(tinfo420), 'ff01f105e76560ab27a83d2910d55358a747bca893b92d69578845a8f9dc060c');

const exactTinfoMatches = [];
const compatibleSingleZoneTinfoIds = [];
const compositeOrIncompatibleTinfoIds = [];
for (const zoneId of tinfoInventory.ids) {
  if (!heightInventory.ids.includes(zoneId)) {
    compositeOrIncompatibleTinfoIds.push(zoneId);
    continue;
  }
  const heightPath = path.join(
    serverZoneDirectory,
    `height${String(zoneId).padStart(3, '0')}.raw`,
  );
  const heightBytes = fs.readFileSync(heightPath);
  const actualPath = path.join(
    serverZoneDirectory,
    `tinfo${String(zoneId).padStart(3, '0')}.raw`,
  );
  const actualBytes = fs.readFileSync(actualPath);
  if (heightBytes.length !== 641 * 641 * 2 || actualBytes.length !== 640 * 640) {
    compositeOrIncompatibleTinfoIds.push(zoneId);
    continue;
  }
  compatibleSingleZoneTinfoIds.push(zoneId);
  const prediction = predictTinfoFromHeight(
    heightBytes,
  );
  if (prediction.equals(actualBytes)) exactTinfoMatches.push(zoneId);
}
assertDeepEqual('ext_tinfo.allTinfo.exactMatchIds', exactTinfoMatches, [221, 420]);
assertEqual('ext_tinfo.compatibleSingleZone.count', compatibleSingleZoneTinfoIds.length, 44);
assertEqual('ext_tinfo.compositeOrIncompatible.count', compositeOrIncompatibleTinfoIds.length, 7);
assertEqual('ext_tinfo.compatibleSingleZone.exactMatchCount', exactTinfoMatches.length, 2);

const height220Stats = summarizeHeight(inputs.height220);
const height320Stats = summarizeHeight(inputs.height320);
assertEqual('height220.zeroCells', height220Stats.zeroCells, 345_345);
assertEqual('height320.zeroCells', height320Stats.zeroCells, 0);
assertEqual('height320.singleValue', height320Stats.distinctValues, 1);
assertEqual('height320.value', inputs.height320.readUInt16LE(0), 14906);
const tinfo220Prediction = predictTinfoFromHeight(inputs.height220);
const tinfo320Prediction = predictTinfoFromHeight(inputs.height320);
assertEqual('tinfo220.prediction.sha256', sha256(tinfo220Prediction), 'cb96638f3dfa47f443e6e922010237a9bd5b6ec3ab9ba6a8f42727fdec062546');
assertDeepEqual('tinfo220.prediction.histogram', summarizeBytes(tinfo220Prediction).histogram, { '0': 59_623, '128': 349_977 });
assertEqual('tinfo320.prediction.sha256', sha256(tinfo320Prediction), 'd58201a30b35a60612306667b083ca4dfaf9efa107386fff36188e42c34c3c19');
assertDeepEqual('tinfo320.prediction.histogram', summarizeBytes(tinfo320Prediction).histogram, { '0': 409_600 });

// Binary tool strings and helper formulas.
for (const needle of [
  'Usage add_watermap <heightmap> <watermap>',
  'truncated watermap??',
  'tinfo write error??',
]) {
  assert('add_watermap.binary.string', inputs.add_watermap.includes(Buffer.from(needle)), needle);
}
for (const needle of ['Usage ext_tinfo <input heightmap> <output tinfo>', 'truncated heightmap??']) {
  assert('ext_tinfo.binary.string', inputs.ext_tinfo.includes(Buffer.from(needle)), needle);
}
for (const needle of ['Usage fix_hmap <heightmap>', 'hmap write error??']) {
  assert('fix_hmap.binary.string', inputs.fix_hmap.includes(Buffer.from(needle)), needle);
}
for (const needle of [
  'Usage: fusezone [from] [from] [from] .... [to]',
  "target zone number MUST be ended '99'",
  'height%.3d.raw',
  'tinfo%.3d.raw',
]) {
  assert('fusezone.binary.string', inputs.fusezone.includes(Buffer.from(needle)), needle);
}
assert('fusezone.binary.noZonesTxt', !inputs.fusezone.includes(Buffer.from('zones.txt')), 'no zones.txt literal');
assert('zoned.binary.noZonesTxt', !zonedBin.includes(Buffer.from('zones.txt')), 'no zones.txt literal');

// Client function spans, constants, 37-neighbor table and state writes.
const clientFunctions = functionEvidenceFromPe(clientBin, [
  { name: 'FUN_00579df0', va: 0x00579df0, size: 461, sha256: 'd9e1bbe213bc9eaec5a595a25b96fe595d20be944d931855d168faa3b92d04be' },
  { name: 'FUN_0057a0e0', va: 0x0057a0e0, size: 2852, sha256: '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc' },
  { name: 'FUN_0057ac10', va: 0x0057ac10, size: 1011, sha256: '8ace82c228236a5506ee35be44b3c67b7baa1b0332172020ae26d7abd017e152' },
  { name: 'FUN_0057b010', va: 0x0057b010, size: 727, sha256: '4dac1b2a7fab6f5e03e14774d386a974bfdbc1f7debc527c7106b4480ff90f26' },
  { name: 'FUN_0057b2f0', va: 0x0057b2f0, size: 362, sha256: 'b098c516124410036ff113fcba84174437675ef573763f46bd13d84de725e4a8' },
  { name: 'FUN_0057b460', va: 0x0057b460, size: 184, sha256: 'fb9322d542d84100285592fd4c8bc47407a8e9056bfdc538525ea1be1adad409' },
  { name: 'FUN_0057b520', va: 0x0057b520, size: 1149, sha256: '413309ea5bc8b45bd0d9e9294fff50b8aec524b54e0bf8cf4011188c5a4c43a1' },
  { name: 'FUN_0057b9a0', va: 0x0057b9a0, size: 483, sha256: '7f8e06a8ba0488bf3282d2dc88474f42f8a243473e4b286a409f7e2b89ed83d2' },
  { name: 'FUN_0057bd70', va: 0x0057bd70, size: 1873, sha256: '40845ac04d032158b64ff19d1cec6c018cade7c5ae27ce6d7a2462f6342160ed' },
  { name: 'FUN_0057c640', va: 0x0057c640, size: 344, sha256: '3c3b048a6206d065bd8b6e9fb75156ad5d595689b443af651f55e8780f8b9a5e' },
  { name: 'FUN_0057dde0', va: 0x0057dde0, size: 1036, sha256: '610c5d4d06e9ff4b155a471cd6fe6885be5ca94ea922be081c92fa3fa9741179' },
  { name: 'FUN_00586160', va: 0x00586160, size: 405, sha256: 'f5663a0aa7864c4fd38e23029371dc70ffd01810e1a4205b8e3b2ed142d070ae' },
]);

function readPeBytes(va, size) {
  const peOffset = clientBin.readUInt32LE(0x3c);
  const sectionCount = clientBin.readUInt16LE(peOffset + 6);
  const optionalSize = clientBin.readUInt16LE(peOffset + 20);
  const sectionTable = peOffset + 24 + optionalSize;
  const imageBase = clientBin.readUInt32LE(peOffset + 24 + 28);
  const rva = va - imageBase;
  for (let index = 0; index < sectionCount; index += 1) {
    const base = sectionTable + index * 40;
    const virtualSize = clientBin.readUInt32LE(base + 8);
    const virtualAddress = clientBin.readUInt32LE(base + 12);
    const rawSize = clientBin.readUInt32LE(base + 16);
    const rawOffset = clientBin.readUInt32LE(base + 20);
    if (rva >= virtualAddress && rva < virtualAddress + Math.max(virtualSize, rawSize)) {
      const offset = rawOffset + rva - virtualAddress;
      return clientBin.subarray(offset, offset + size);
    }
  }
  throw new Error(`No PE section maps ${hex(va)}`);
}

const neighborTableBytes = readPeBytes(0x00808198, 296);
const neighborTableDigest = sha256(neighborTableBytes);
const neighborTableParsed = Array.from({ length: 37 }, (_, index) => [
  neighborTableBytes.readInt32LE(index * 8),
  neighborTableBytes.readInt32LE(index * 8 + 4),
]);
assertDeepEqual('client.neighborTable.offsets', neighborTableParsed, NEIGHBOR_OFFSETS);
assertEqual('client.neighborTable.bytes', neighborTableBytes.length, 296);
assertEqual('client.neighborTable.sha256', neighborTableDigest, 'bd784b8a29e29dec8239f021b4f02abbde21f28a68ddb39ed75c4ddf51caa235');

const clientConstants = {
  state6Mode2Threshold: readFloatAt(clientBin, 0x0067c254 - 0x00400000),
  state2Mode2Threshold: readFloatAt(clientBin, 0x0066e9bc - 0x00400000),
  positionBias: readFloatAt(clientBin, 0x0066f458 - 0x00400000),
  chunkScale: readFloatAt(clientBin, 0x0066f46c - 0x00400000),
};
assert('client.constant.state6Mode2Threshold', Math.abs(clientConstants.state6Mode2Threshold - 0.05) < 1e-7, String(clientConstants.state6Mode2Threshold));
assert('client.constant.state2Mode2Threshold', Math.abs(clientConstants.state2Mode2Threshold - 0.1) < 1e-7, String(clientConstants.state2Mode2Threshold));
assertEqual('client.constant.positionBias', clientConstants.positionBias, 10_000_000);
assert('client.constant.chunkScale', Math.abs(clientConstants.chunkScale - 0.0001) < 1e-9, String(clientConstants.chunkScale));
assertEqual('client.ftol.thunk', readPeBytes(0x0059598c, 6).toString('hex'), 'ff25c8e26600');

for (const [name, va, size, expectedWrites] of [
  ['FUN_0057b520', 0x0057b520, 1149, [3]],
  ['FUN_0057b9a0', 0x0057b9a0, 483, [4]],
  ['FUN_0057bd70', 0x0057bd70, 1873, [5]],
  ['FUN_0057ac10', 0x0057ac10, 1011, [0, 2]],
  ['FUN_0057b010', 0x0057b010, 727, [1]],
]) {
  const functionBytes = readPeBytes(va, size);
  const writes = [];
  for (let index = 0; index + 10 <= functionBytes.length; index += 1) {
    if (
      functionBytes[index] === 0xc7 &&
      (functionBytes[index + 1] & 0xc0) === 0x80 &&
      functionBytes[index + 2] === 0x78 &&
      functionBytes[index + 3] === 0xff &&
      functionBytes[index + 4] === 0x00 &&
      functionBytes[index + 5] === 0x00
    ) {
      writes.push(functionBytes.readInt32LE(index + 6));
    }
  }
  for (const expectedWrite of expectedWrites) {
    assert(`client.stateWrite.${name}.${expectedWrite}`, writes.includes(expectedWrite), writes.join(','));
  }
}
assert(
  'client.b010.fallbackWritesMode2',
  readPeBytes(0x0057b010, 727).includes(Buffer.from('668985045e0000', 'hex')),
  'mov word ptr [..+0x5e04], 2',
);

const emptySlotFixture = makeFullSlots();
emptySlotFixture[17].pointer = 0;
assertDeepEqual(
  'client.slot.select.firstEmpty',
  selectSlotModel(emptySlotFixture, 0, 0),
  { index: 17, reason: 'first-empty-slot', initialMaxDistance: null },
);
const farthestFixture = makeFullSlots();
for (let index = 0; index < 64; index += 1) {
  farthestFixture[index].x = 1;
  farthestFixture[index].y = 1;
  farthestFixture[index].presence = 0;
}
farthestFixture[0].x = 0;
farthestFixture[0].y = 0;
farthestFixture[5].x = 5;
farthestFixture[5].y = 5;
farthestFixture[6].x = 5;
farthestFixture[6].y = 5;
farthestFixture[7].x = 20;
farthestFixture[7].y = 20;
farthestFixture[7].presence = 1;
assertEqual('client.slot.select.skipPresence', selectSlotModel(farthestFixture, 0, 0).index, 5);
const tieFixture = makeFullSlots();
for (let index = 0; index < 64; index += 1) {
  tieFixture[index].x = index === 0 ? 3 : 1;
  tieFixture[index].y = index === 0 ? 3 : 1;
  tieFixture[index].presence = 0;
}
assertEqual('client.slot.select.strictFartherTieKeepsSlot0', selectSlotModel(tieFixture, 0, 0).index, 0);
const specialZeroFixture = makeFullSlots();
for (let index = 0; index < 64; index += 1) {
  specialZeroFixture[index].x = 0;
  specialZeroFixture[index].y = 0;
  specialZeroFixture[index].presence = 0;
}
assertEqual(
  'client.slot.select.zeroCoordinateDisposition',
  selectSlotModel(specialZeroFixture, 0, 0).disposition,
  'release-and-clear-slot',
);

// State-machine synthetic fixtures.
const emptyMissState = {
  slots: makeFullSlots(),
  mode: 0,
  ff78: 0,
  ff74: 0,
  ff7c: 0,
  ff70: 100,
  ff5e00: 0,
  currentSlot: 0,
  pendingQueue: [],
  dirty: false,
  lastTimestamp: 0,
};
const missResult = b010Model(emptyMissState, 960, 1013, () => 0);
assertEqual('client.b010.37Miss.hit', missResult.hit, false);
assertEqual('client.b010.37Miss.mode', emptyMissState.mode, 2);
assertEqual('client.b010.37Miss.ff7c', emptyMissState.ff7c, 37);
assert('client.b010.37Miss.activeCleared', emptyMissState.slots.every((slot) => slot.active === 0), 'all active 0');

const pendingState = {
  ...emptyMissState,
  slots: makeFullSlots(),
  mode: 2,
  ff7c: 11,
  pendingQueue: [{ zoneId: 599 }],
};
pendingState.slots[3].active = 1;
pendingState.slots[3].x = 960;
pendingState.slots[3].y = 1013;
const pendingMiss = b010Model(pendingState, 960, 1013, () => 0);
assertEqual('client.b010.pendingMiss.preserved', pendingMiss.preservedPendingState, true);
assertEqual('client.b010.pendingMiss.ff7c', pendingState.ff7c, 11);
assertEqual('client.b010.pendingMiss.activePreserved', pendingState.slots[3].active, 1);

const firstHitState = {
  slots: createSlotFixture(),
  mode: 0,
  ff78: 0,
  ff74: 0,
  ff7c: 0,
  ff70: 100,
  ff5e00: 0,
  currentSlot: 0,
  pendingQueue: [],
  dirty: false,
  lastTimestamp: 0,
};
const firstHit = b010Model(firstHitState, 960, 1013, (x, y) => (x === 960 && y === 1013 ? 500 : 0));
assertDeepEqual('client.b010.firstHit', {
  hit: firstHit.hit,
  slotIndex: firstHit.slotIndex,
  target: firstHit.target,
  consumedOffsets: firstHit.consumedOffsets,
  zoneId: firstHit.zoneId,
  state: firstHitState.ff78,
}, {
  hit: true,
  slotIndex: 1,
  target: [960, 1013],
  consumedOffsets: 0,
  zoneId: 500,
  state: 1,
});

const probe599State = {
  slots: Array.from({ length: 64 }, (_, index) => ({
    pointer: index < 4 ? 1 : 0,
    x: index < 4 ? [960, 970, 960, 970][index] : 0,
    y: index < 4 ? [1006, 1006, 996, 996][index] : 0,
    presence: 0,
    active: 0,
  })),
  mode: 0,
  ff78: 0,
  ff74: 0,
  ff7c: 0,
  ff70: 100,
  ff5e00: 0,
  currentSlot: 0,
  pendingQueue: [],
  dirty: false,
  lastTimestamp: 0,
};
const resolveProbe599 = (x, y) => {
  if (y >= 1016 && y <= 1018 && x >= 960 && x <= 979) return 599;
  return 0;
};
const probe599Hit = b010Model(probe599State, 960, 1013, resolveProbe599);
assertEqual('client.b010.probe599.hit', probe599Hit.hit, true);
assertEqual('client.b010.probe599.consumedOffset', probe599Hit.consumedOffsets, 23);
assertDeepEqual('client.b010.probe599.target', probe599Hit.target, [960, 1016]);
assertEqual('client.b010.probe599.zone', probe599Hit.zoneId, 599);

const transitionState = {
  slots: createSlotFixture(),
  mode: 1,
  ff78: 0,
  ff74: 0,
  ff7c: 0,
  ff70: 1,
  ff5e00: 0,
  currentSlot: 0,
  pendingQueue: [],
  dirty: false,
  lastTimestamp: 0,
};
transitionState.slots[0].x = 960;
transitionState.slots[0].y = 1013;
const samplePosition = { x: -400_000, y: 130_000 };
const observedStates = [];
for (let tick = 0; tick < 6; tick += 1) {
  advanceAc10Model(transitionState, samplePosition, tick, {
    resolveZone: () => 599,
  });
  observedStates.push(transitionState.ff78);
}
assertDeepEqual('client.ac10.fullSequence', observedStates, [1, 2, 3, 4, 5, 0]);

const failureNoPending = {
  ...transitionState,
  slots: makeFullSlots(),
  ff78: 0,
  ff70: 99,
  pendingQueue: [],
  lastTimestamp: 0,
};
advanceAc10Model(failureNoPending, samplePosition, 1, { resolveZone: () => 0 });
assertEqual('client.ac10.failureNoPending', failureNoPending.ff78, 7);

const failureWithPending = {
  ...transitionState,
  slots: makeFullSlots(),
  ff78: 0,
  ff70: 99,
  pendingQueue: [{ zoneId: 599 }],
  lastTimestamp: 0,
};
advanceAc10Model(failureWithPending, samplePosition, 1, { resolveZone: () => 0 });
assertEqual('client.ac10.failureWithPending', failureWithPending.ff78, 6);

const gateState6 = {
  ...transitionState,
  slots: makeFullSlots(),
  ff78: 6,
  ff70: 99,
  mode: 2,
  pendingQueue: [{ zoneId: 599 }],
  lastTimestamp: 8,
};
const gateState6Blocked = advanceAc10Model(gateState6, samplePosition, 8.049, { resolveZone: () => 0 });
assertEqual('client.ac10.gateState6.blocked', gateState6Blocked.blocked, true);
assertEqual('client.ac10.gateState6.timestampNotUpdated', gateState6.lastTimestamp, 8);
const gateState6Passed = advanceAc10Model(gateState6, samplePosition, 8.05, { resolveZone: () => 0 });
assertEqual('client.ac10.gateState6.passed', gateState6Passed.blocked, false);

const gateState2 = {
  ...transitionState,
  slots: makeFullSlots(),
  ff78: 2,
  ff70: 99,
  mode: 2,
  pendingQueue: [],
  lastTimestamp: 20,
};
const gateState2Blocked = advanceAc10Model(gateState2, samplePosition, 20.099, { resolveZone: () => 0 });
assertEqual('client.ac10.gateState2.blocked', gateState2Blocked.blocked, true);
const gateState2Passed = advanceAc10Model(gateState2, samplePosition, 20.1, { resolveZone: () => 0 });
assertEqual('client.ac10.gateState2.passed', gateState2Passed.blocked, false);
assertEqual('client.chunkFormula.sampleX', chunkFromPosition(samplePosition.x), 960);
assertEqual('client.chunkFormula.sampleY', chunkFromPosition(samplePosition.y), 1013);

const resetState = {
  ...transitionState,
  slots: createSlotFixture(),
  ff78: 6,
  ff70: 99,
  mode: 1,
  pendingQueue: [{ zoneId: 599 }],
  lastTimestamp: 0,
};
resetState.slots[0].x = 960;
resetState.slots[0].y = 1013;
const resetResult = advanceAc10Model(resetState, samplePosition, 1, {
  resolveZone: () => 599,
});
assertEqual('client.ac10.slotChangeResetsState', resetResult.state, 1);
assertEqual('client.ac10.slotChangeZone', resetState.ff5e00, 599);

// Server tinfo protocol and water-loader evidence.
const serverFunctions = functionEvidenceFromElf(zonedBin, [
  { name: 'read_zone_tinfo', va: 0x080fa9f4, size: 1048, sha256: 'a6b8cf8a07783370970c3c981c22f539bbcf5a013238c1618c5a59edd316608a' },
  { name: 'free_tinfo', va: 0x080fae0c, size: 100, sha256: 'd0a4ab19fc5f489cea70a2a01b283cc1e598af1e14a1c943891aedd950037a09' },
  { name: 'is_forbid_position', va: 0x080fb698, size: 284, sha256: 'c521ec6bf46c8434e589f26425129d9232955efbe18c7513685ce480cf06d6f9' },
  { name: 'is_forbid_map_position', va: 0x080fb7b4, size: 52, sha256: '1ac6d857c8e695179a19d40c0a078e9c79345a5398d768bfc330b89ca1e76bb0' },
  { name: 'get_tinfo', va: 0x080fb7e8, size: 88, sha256: '9b86bea4f14cf67807f178e81bb9bd258250421d361a264cd9916a56829c6b54' },
  { name: 'get_tinfo_position', va: 0x080fb840, size: 176, sha256: 'cda8f20c04bcae2d5b388ad43618469292d0df6743579e76edf807b1914b8781' },
]);
const callSiteOffset = findElfSegmentOffset(zonedBin, 0x0804a7a3);
assertEqual('zoned.readZoneTinfo.callSiteOpcode', zonedBin[callSiteOffset], 0xe8);
assertEqual(
  'zoned.readZoneTinfo.callSiteTarget',
  hex(0x0804a7a3 + 5 + zonedBin.readInt32LE(callSiteOffset + 1)),
  hex(0x080fa9f4),
);
const serverConstants = {
  resolutionDivisor: readFloatAt(zonedBin, findElfSegmentOffset(zonedBin, 0x08159c8c)),
  resolutionScale: readFloatAt(zonedBin, findElfSegmentOffset(zonedBin, 0x08159c90)),
  halfCellForSample: readFloatAt(zonedBin, findElfSegmentOffset(zonedBin, 0x08159d14)),
  centerOffsetForSample: readFloatAt(zonedBin, findElfSegmentOffset(zonedBin, 0x08159d10)),
  halfCellForForbid: readFloatAt(zonedBin, findElfSegmentOffset(zonedBin, 0x08159d0c)),
  centerOffsetForForbid: readFloatAt(zonedBin, findElfSegmentOffset(zonedBin, 0x08159d08)),
};
assertEqual('server.constant.resolutionDivisor', serverConstants.resolutionDivisor, 1.5625);
assertEqual('server.constant.resolutionScale', serverConstants.resolutionScale, 5);
assertEqual('server.constant.halfCellForSample', serverConstants.halfCellForSample, 0.5);
assertEqual('server.constant.centerOffsetForSample', serverConstants.centerOffsetForSample, 3.90625);
assertEqual('server.constant.halfCellForForbid', serverConstants.halfCellForForbid, 0.5);
assertEqual('server.constant.centerOffsetForForbid', serverConstants.centerOffsetForForbid, 3.90625);
assert('zoned.binary.strings.tinfo', zonedBin.includes(Buffer.from('./tinfo')), './tinfo');
assert('zoned.binary.strings.loaded', zonedBin.includes(Buffer.from('read_zone_tinfo(file=%s) TerrainInfo loaded')), 'loaded log');

const tinyRaw = Buffer.from([0x11, 0x22, 0x33, 0x44]);
const tinyRows = decodeTinfoModel(tinyRaw, 2, 2);
assertDeepEqual('server.tinfo.rowOrder', tinyRows.map((row) => row.map((cell) => cell.terrainByte)), [
  [0x33, 0x44],
  [0x11, 0x22],
]);
assertDeepEqual('server.tinfo.cellLayout', tinyRows[0][0], {
  height: 10000,
  blockerCount: 0,
  terrainByte: 0x33,
});
const tinfoFields = {
  hasTinfo: true,
  zoneMinX: 9600,
  zoneMinY: 16000,
  zoneWidth: 8000,
  zoneHeight: 8000,
  tiXRes: 5,
  tiYRes: 5,
  rows: Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({
    height: 10000,
    blockerCount: 0,
    terrainByte: 0,
  }))),
};
tinfoFields.rows[0][0].terrainByte = 0x85;
tinfoFields.rows[1][1].blockerCount = 2;
assertEqual('server.tinfo.sampleBit7', getTinfoPositionModel(tinfoFields, { x: 10000, y: 16400 }), 0x85);
assertEqual('server.tinfo.outOfBounds', getTinfoPositionModel(tinfoFields, { x: 1, y: 1 }), 0x80);
assertEqual('server.tinfo.hasTinfoFalse', getTinfoPositionModel({ ...tinfoFields, hasTinfo: false }, { x: 10000, y: 16400 }), 0);
assertEqual('server.forbid.bit7', isForbidPositionModel(tinfoFields, { x: 10000, y: 16400 }), 1);
assertEqual('server.forbid.blockerTwo', isForbidPositionModel(tinfoFields, { x: 11000, y: 18000 }), 1);
assertEqual('server.forbid.hasTinfoFalse', isForbidPositionModel({ ...tinfoFields, hasTinfo: false }, { x: 1, y: 1 }), 0);
assertEqual('server.forbid.outOfBounds', isForbidPositionModel(tinfoFields, { x: 1, y: 1 }), 1);

// Water NIF family mapping and current Web census gap.
assertEqual('water.summary.nifs', waterAssets.summary.nifs, 27);
assertEqual('water.summary.families', waterAssets.summary.placementFamilies, 5);
assertDeepEqual(
  'water.family.ids',
  Object.fromEntries(waterAssets.placementPlan.families.map((family) => [String(family.loaderFamily), family.nifIds])),
  Object.fromEntries(Object.entries(WATER_FAMILIES).map(([key, value]) => [key, [...value]])),
);
const water599 = waterAssets.placementPlan.modernZones.find((zone) => zone.modernZoneId === 599);
assertDeepEqual('water.599.mapping', {
  loaderFamily: water599.loaderFamily,
  expectedLegacyZoneIds: water599.expectedLegacyZoneIds,
  nifIds: water599.nifIds,
}, {
  loaderFamily: 5,
  expectedLegacyZoneIds: ['500', '501', '502', '503'],
  nifIds: ['w500', 'w501', 'w502', 'w503'],
});
assertDeepEqual(
  'water.599.paths',
  water599.assets.map((asset) => [asset.nifId, asset.clientPaths.loose, asset.clientPaths.packed]),
  [
    ['w500', 'Data/zone/w500.nif', '/zone/water/w500.nif'],
    ['w501', 'Data/zone/w501.nif', '/zone/water/w501.nif'],
    ['w502', 'Data/zone/w502.nif', '/zone/water/w502.nif'],
    ['w503', 'Data/zone/w503.nif', '/zone/water/w503.nif'],
  ],
);
assertDeepEqual(
  'water.runtimeBoundary',
  waterAssets.placementPlan.runtimeIntegration,
  { rendererWired: false, collisionWired: false, swimmingWired: false, serverWaterEntities: false },
);
assertEqual('e94.serviceWater.nodeCount', e94Census.serviceWaterCensus.nodeCount, 43);
assertEqual('e94.serviceWater.pathCount', e94Census.serviceWaterCensus.pathCount, 8);
assertDeepEqual('e94.serviceWater.zones', e94Census.serviceWaterCensus.zones, [399, 599]);
assertEqual('e94.webWater.nodeCount', e94Census.currentWebWaterBaseline.nodeCount, 22);
assertEqual('e94.webWater.pathCount', e94Census.currentWebWaterBaseline.pathCount, 4);
assertDeepEqual('e94.webWater.zones', e94Census.currentWebWaterBaseline.zones, [199, 399]);
assertEqual('e94.comparison.sharedNodes', e94Census.comparison.sharedNodes, 0);
assertEqual('e94.comparison.serviceOnlyNodes', e94Census.comparison.serviceOnlyNodes, 43);
assertEqual('e94.comparison.webOnlyNodes', e94Census.comparison.webOnlyNodes, 22);
assertEqual('e94.waterPredicate.inBounds', e94Census.waterPredicate.inBounds, '(cell.byte3 & 7) === 5');

const zone599Contract = {
  schema: `${SCHEMA_ID}-zone599`,
  schemaVersion: 1,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  status: ROUND.status,
  routeIds: [...ROUND.routes.primary],
  inputs: {
    zonesTxt: inputArtifacts.zones_txt,
    contentJson: inputArtifacts.content_json,
    fusezone: inputArtifacts.fusezone,
    sourceFiles: SOURCE_PLACEMENT.map(({ zoneId }) => ({
      zoneId,
      height: inputArtifacts[`height${zoneId}`],
      tinfo: inputArtifacts[`tinfo${zoneId}`],
    })),
    targetFiles: {
      height: inputArtifacts.height599,
      tinfo: inputArtifacts.tinfo599,
    },
  },
  declaration: {
    zonesTxt: zones599,
    contentBounds: content599.bounds,
    e80DeclaredRecord: e80Report.zone599.record,
    e80BoundsRect: e80Report.zone599.zoneData.boundsRect,
    yOffsetChunks: 10,
    selector: e80Report.zone599.selector,
    neighborhood: e80Report.zone599.neighborhood,
    resources: e80Report.zone599.resources,
  },
  reconstruction: {
    height: {
      dimensions: [1281, 1281],
      bytes: 3_281_922,
      sha256: '78be9d7635d87438d49985c7b1a50f66d31eb30f86a0e161222ecd8871529dac',
      sourceDimensions: [641, 641],
      sourceBytesPerFile: 821_762,
      zeroDiffAgainstCanonical: true,
      formula:
        'outputRow = 1280 - (heightOffsetY - sourceRow); outputColumn = heightOffsetX + sourceColumn; final 1281-row buffer is written top-to-bottom after the source loop.',
      placement: SOURCE_PLACEMENT.map(({ zoneId, heightOffset }) => ({
        zoneId,
        offset: heightOffset,
      })),
      stats: height599Stats,
    },
    tinfo: {
      dimensions: [1280, 1280],
      bytes: 1_638_400,
      sha256: '657219bc1ae21b952b42314dcf1e77764dea1b439e1be2d34ba8c91c34c0b53d',
      sourceDimensions: [640, 640],
      sourceBytesPerFile: 409_600,
      initialFill: 0x80,
      zeroDiffAgainstCanonical: true,
      formula:
        'outputRow = 1279 - (tinfoOffsetY - sourceRow); outputColumn = tinfoOffsetX + sourceColumn; rows are written in reverse from the internal row-pointer array.',
      placement: SOURCE_PLACEMENT.map(({ zoneId, tinfoOffset }) => ({
        zoneId,
        offset: tinfoOffset,
      })),
      stats: tinfo599Stats,
    },
    sourceBoundary: heightBoundary,
  },
  fusezone: {
    binary: inputArtifacts.fusezone,
    pseudocode: pseudocodeArtifacts.fusezone_pseudocode,
    fz599Lines: e80Report.zone599.fusezone.fz599Lines,
    targetHeightDimensions: [1281, 1281],
    targetTinfoDimensions: [1280, 1280],
    heightOffsetRule: 'round(((sourceMin / scale) - targetMin) / 1.5625)',
    tinfoOffsetRule: 'round((((sourceMin / scale) - 1.0) - targetMin) / 1.5625)',
    targetSuffixGuard: "target zone number MUST be ended '99'",
  },
  residuals: [
    'E103-R03',
    'E103-R04',
    'E103-R02',
  ],
};

const tinfoWaterContract = {
  schema: `${SCHEMA_ID}-tinfo-water`,
  schemaVersion: 1,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  status: ROUND.status,
  routeIds: [...ROUND.routes.primary],
  tools: {
    add_watermap: {
      binary: inputArtifacts.add_watermap,
      pseudocode: pseudocodeArtifacts.add_watermap_pseudocode,
      formula: 'height[i] = max(height[i], water[i]) for all 641*641 little-endian uint16 cells',
      recordCount: 410_881,
      bytes: 821_762,
      writesHeightInPlace: true,
      stderrMessageQuirk: 'tinfo write error??',
    },
    ext_tinfo: {
      binary: inputArtifacts.ext_tinfo,
      pseudocode: pseudocodeArtifacts.ext_tinfo_pseudocode,
      formula:
        'For each 2x2 height corner block: nonzero corner count < 4 => 0x80; else mean=sum>>2, sum(abs(corner-mean))<800 => 0, otherwise 0x80.',
      inputCells: [641, 641],
      outputCells: [640, 640],
      outputBytes: 409_600,
      opensOutputRbPlusWithoutCreate: true,
    },
    fix_hmap: {
      binary: inputArtifacts.fix_hmap,
      pseudocode: pseudocodeArtifacts.fix_hmap_pseudocode,
      formula: 'replace every uint16 zero cell with 0x3000',
      cells: 410_881,
      bytes: 821_762,
    },
  },
  inventory: {
    expectedIds: TARGET_RAW_IDS,
    height: {
      count: heightInventory.ids.length,
      ids: heightInventory.ids,
      missingIds: [120, 520],
      aggregateSha256: heightInventory.aggregateSha256,
    },
    tinfo: {
      count: tinfoInventory.ids.length,
      ids: tinfoInventory.ids,
      missingIds: [120, 220, 320, 520],
      aggregateSha256: tinfoInventory.aggregateSha256,
    },
  },
  calibration: {
    exactMatches: [
      {
        zoneId: 221,
        height: inputArtifacts.height221,
        tinfo: inputArtifacts.tinfo221,
        predictedSha256: sha256(tinfo221),
        byteExact: true,
      },
      {
        zoneId: 420,
        height: inputArtifacts.height420,
        tinfo: inputArtifacts.tinfo420,
        predictedSha256: sha256(tinfo420),
        byteExact: true,
      },
    ],
    allExistingTinfoExactMatchIds: exactTinfoMatches,
    compatibleSingleZoneTinfoIds,
    compatibleNonMatchCount: compatibleSingleZoneTinfoIds.length - exactTinfoMatches.length,
    compositeOrIncompatibleTinfoIds,
    notByteExactCount: tinfoInventory.ids.length - exactTinfoMatches.length,
    correction:
      'Only 221 and 420 are byte-exact ext_tinfo regenerations among the 44 single-zone 640x640 inputs. The other 42 compatible files carry edited 5/8/13/255 values, and 7 composite/oversized files are outside the fixed 641x641 tool contract.',
    predictionsWithoutExistingTinfo: [
      {
        zoneId: 220,
        height: inputArtifacts.height220,
        heightStats: height220Stats,
        predictedTinfoSha256: sha256(tinfo220Prediction),
        predictedHistogram: summarizeBytes(tinfo220Prediction).histogram,
      },
      {
        zoneId: 320,
        height: inputArtifacts.height320,
        heightStats: height320Stats,
        predictedTinfoSha256: sha256(tinfo320Prediction),
        predictedHistogram: summarizeBytes(tinfo320Prediction).histogram,
      },
    ],
  },
  clientStreaming: {
    functions: clientFunctions,
    constants: clientConstants,
    chunkFormula: 'trunc((position + 10000000f) * 0.0001f)',
    fnvLikeReference: '0x0059598c imports MSVCRT.DLL::ftol thunk (ff 25 c8 e2 66 00)',
    neighborTable: {
      va: '0x00808198',
      entries: 37,
      strideBytes: 8,
      entryType: 'two little-endian int32 values (dx, dy)',
      bytes: 296,
      sha256: neighborTableDigest,
      offsets: neighborTableParsed,
    },
    slotModel: {
      slotCount: 64,
      slotStrideBytes: 0x1d2c,
      slotRegionBytes: 0x74b0,
      regionStateOffset: 0xff14,
      selectedSlotOffset: 0xff74,
      stateOffset: 0xff78,
      consumedOffsets: 0xff7c,
      modeOffset: 0x5e04,
      pendingQueueOffset: 0xff9c,
      selectionRule:
        'first pointer==0 slot; otherwise initialize max distance from slot 0, skip presence==1, replace only when strictly farther; fallback slot 0; zero coordinates clear, nonzero call FUN_0057dde0',
      b010Rule:
        'first pass rewrites all 64 active flags from 37 offsets; second pass tries free/unoccupied neighbor hits in table order; 37 misses set ff7c=37 and mode=2 unless mode was already 2 with a non-empty pending queue',
      ac10Rule:
        'state 7 hold; state 0 -> b010 -> 1 or 7/6; 1->2; 2->b520->3; 3->b9a0->4; 4->bd70->5; 5->0; state 6 drains pending queue and returns to 0 when empty',
      timeGate:
        'only when mode==2: state 6 uses delta<0.05; otherwise state 2 uses delta<0.1; blocked ticks do not update timestamp',
      syntheticFixturesPassed: true,
    },
    zone599Interaction: {
      runtimeFlags: e80Report.zone599.record.runtimeFlags,
      bit1Set: true,
      declaredRectYMin: 1006,
      zoneDataBoundsYMinChunk: 996,
      directTargetWinsInsideBounds: 0,
      targetWinsInDeclaredRect: 200,
      neighborQueriesResolving599: 490,
      uniqueNeighborCandidateCoords: 60,
      freshStateFirstHit599Count: 0,
      interpretation:
        '599 cannot be selected by a direct FUN_005870c0 query inside its real ZoneData bounds; only the 37-neighborhood path can leak candidate coordinates, and slot selection/pending queue determines whether one is retained.',
    },
  },
  serverProtocol: {
    functions: serverFunctions,
    constants: serverConstants,
    readZoneTinfoCallSite: {
      site: '0x0804a7a3',
      opcode: 'e8',
      target: '0x080fa9f4',
    },
    filePattern: './tinfo%03d.raw',
    resolution: 'x=round((zone_width/1.5625)/5), y=round((zone_height/1.5625)/5)',
    cellMemoryLayout: {
      bytesPerCell: 4,
      offset0: 'uint16 10000',
      offset2: 'uint8 0 (dynamic blocker count)',
      offset3: 'uint8 raw tinfo byte',
    },
    rowOrder:
      'read loop starts at yres-1 and descends; file row 0 is stored in tm[ti_yres-1], while output row N is file row ti_yres-1-N',
    hasTinfoRule: 'set to 1 only after all rows read successfully; missing/truncated file leaves 0',
    getTinfo: 'out-of-bounds returns 0x80',
    getTinfoPosition:
      'has_tinfo==0 -> 0; else int(0.5 + ((coord - 3.90625 - zone_min)*ti_res)/zone_size), then get_tinfo',
    isForbidMapPosition: '(get_tinfo_position & 0x80) != 0',
    isForbidPosition:
      'has_tinfo==0 -> 0; grid out-of-bounds -> 1; else byte3&0x80 or blockerCount>=2',
  },
  water: {
    manifest: inputArtifacts.water_assets_json,
    summary: waterAssets.summary,
    families: waterAssets.placementPlan.families.map((family) => ({
      loaderFamily: family.loaderFamily,
      clientBranchCondition: family.clientBranchCondition,
      nifIds: family.nifIds,
      modernZoneCandidates: family.modernZoneCandidates,
    })),
    zone599Candidate: water599,
    clientEvidence: {
      mountFunction: 'FUN_00579df0',
      loadFunction: 'FUN_0057a0e0',
      selectionRule: 'floor(ZoneID / 100) selects family 1..5',
      loosePattern: 'Data/zone/wNNN.nif',
      packedPattern: '/zone/water/wNNN.nif',
      runtimeBoundary: waterAssets.placementPlan.runtimeBoundary,
      runtimeIntegration: waterAssets.placementPlan.runtimeIntegration,
    },
    census: {
      source: inputArtifacts.e94_water_census,
      service: {
        nodeCount: e94Census.serviceWaterCensus.nodeCount,
        pathCount: e94Census.serviceWaterCensus.pathCount,
        zones: e94Census.serviceWaterCensus.zones,
      },
      web: {
        nodeCount: e94Census.currentWebWaterBaseline.nodeCount,
        pathCount: e94Census.currentWebWaterBaseline.pathCount,
        zones: e94Census.currentWebWaterBaseline.zones,
      },
      sharedNodes: e94Census.comparison.sharedNodes,
      status: e94Census.comparison.status,
    },
  },
  residuals: [
    'E103-R01',
    'E103-R02',
    'E103-R05',
    'E103-R06',
  ],
};

findings.push(
  {
    id: 'E103-F01',
    grade: 'A',
    summary: 'The canonical height599 and tinfo599 files reproduce byte-for-byte from sources 500-503 using fusezone row-pointer and reverse-write semantics.',
    evidence: ['zone599.height.reconstruction.zeroDiff', 'zone599.tinfo.reconstruction.zeroDiff'],
  },
  {
    id: 'E103-F02',
    grade: 'A',
    summary: 'The height grid is 1281x1281 with offsets 500/501/502/503 at (0,1280)/(640,1280)/(0,640)/(640,640); tinfo is 1280x1280 with Y offsets reduced by one.',
    evidence: ['fusezone.fz599.heightPlacement', 'fusezone.fz599.tinfoPlacement'],
  },
  {
    id: 'E103-F03',
    grade: 'A',
    summary: 'zones.txt#599 declares yMin=1006 while ZoneData bounds map to yMin=996, producing a 10-chunk northward offset and zero direct target wins inside bounds.',
    evidence: ['zonesTxt.599', 'e80.599.targetRecordWinsInsideBounds'],
  },
  {
    id: 'E103-F04',
    grade: 'A',
    summary: 'Raw inventory contains 53 height files and 51 tinfo files; missing sets are height [120,520] and tinfo [120,220,320,520].',
    evidence: ['raw.height.missing', 'raw.tinfo.missing'],
  },
  {
    id: 'E103-F05',
    grade: 'A',
    summary: 'ext_tinfo byte-exact regenerates only tinfo221 and tinfo420 among 44 compatible single-zone files; the other 42 compatible files carry edited values and 7 composite files sit outside the fixed tool contract.',
    evidence: ['ext_tinfo.allTinfo.exactMatchIds'],
  },
  {
    id: 'E103-F06',
    grade: 'A',
    summary: 'Correct missing-tinfo predictions are 220 -> 349,977 cells of 0x80 (SHA cb96638f...) and 320 -> all 409,600 cells zero (SHA d58201a3...).',
    evidence: ['tinfo220.prediction.histogram', 'tinfo320.prediction.histogram'],
  },
  {
    id: 'E103-F07',
    grade: 'B',
    summary: 'The 64-slot selector prefers the first empty slot, otherwise uses slot 0 distance as its initial maximum, skips presence==1 entries, replaces only on strictly greater distance, and falls back to slot 0.',
    evidence: ['client.slot.select.firstEmpty', 'client.slot.select.skipPresence', 'client.slot.select.strictFartherTieKeepsSlot0'],
  },
  {
    id: 'E103-F08',
    grade: 'B',
    summary: 'FUN_0057b010 uses the exact 37-entry int32 (dx,dy) table, rewrites all active flags first, and preserves mode-2/ff7c/active state on a 37-neighbor miss only while the pending queue is non-empty.',
    evidence: ['client.neighborTable.offsets', 'client.b010.37Miss.ff7c', 'client.b010.pendingMiss.preserved'],
  },
  {
    id: 'E103-F09',
    grade: 'B',
    summary: 'FUN_0057ac10 implements the 0->1->2->3->4->5->0 sequence, 6/7 recovery paths, slot-change reset, chunk formula, and mode-2-only 0.1/0.05 second time gates.',
    evidence: ['client.ac10.fullSequence', 'client.ac10.gateState6.blocked', 'client.ac10.gateState2.blocked'],
  },
  {
    id: 'E103-F10',
    grade: 'B',
    summary: 'Zone 599 has runtimeFlags=6 but no direct in-bounds FUN_005870c0 hit; 490 neighbor queries across 60 unique coordinates can resolve 599, yet a fresh state never preserves it as first hit.',
    evidence: ['e80.599.neighborQueries', 'e80.599.neighborUniqueCoords', 'client.b010.probe599.consumedOffset'],
  },
  {
    id: 'E103-F11',
    grade: 'B',
    summary: 'Server read_zone_tinfo reads ./tinfo%03d.raw into 4-byte cells (u16 10000, u8 0, u8 raw byte), reverses file rows, and maps coordinates with 3.90625 center offset and 0.5 half-cell bias.',
    evidence: ['server.tinfo.rowOrder', 'server.tinfo.sampleBit7', 'server.forbid.blockerTwo'],
  },
  {
    id: 'E103-F12',
    grade: 'A',
    summary: 'Client water loader selects family floor(ZoneID/100); 599 maps to family 5 (w500-w503), while E94 service census finds 43 water nodes/8 paths versus Web 22/4 with zero shared nodes.',
    evidence: ['water.599.mapping', 'e94.serviceWater.nodeCount', 'e94.comparison.sharedNodes'],
  },
);

residuals.push(
  {
    id: 'E103-R01',
    grade: 'C',
    question: 'No live trace of the original client 64-slot table, pending queue ordering, or mode-6 drain sequence was captured in this round.',
    nextStep: 'Capture or instrument a controlled original-client transition across a 599 neighbor hit and a pending-zone load.',
  },
  {
    id: 'E103-R02',
    grade: 'C',
    question: 'The final visual fallback for Zone 599 when its GRS/detail/map/TOB resources are absent is not dynamically observed.',
    nextStep: 'Run the original client with the canonical missing 599 resource set and compare the fallback scene and debug logs.',
  },
  {
    id: 'E103-R03',
    grade: 'C',
    question: 'Whether has_tinfo is cleared before every zone reload and at exactly which caller boundary remains unclosed.',
    nextStep: 'Trace read_zone_data/free_tinfo call ordering on a zone transition with tinfo present, missing, and truncated.',
  },
  {
    id: 'E103-R04',
    grade: 'C',
    question: 'The historical generator that produced zones.txt#599 yMin=1006 (10 chunks above the ZoneData-derived 996) is not identified.',
    nextStep: 'Inspect legacy map/tools history and compare other composite declarations for the same Y-axis convention.',
  },
  {
    id: 'E103-R05',
    grade: 'C',
    question: 'Synthetic ext_tinfo predictions for 220 and 320 are not observed in server runtime because those raw files are absent, alongside 120 and 520.',
    nextStep: 'Verify missing-file behavior per zone and whether absence intentionally disables water/blocking checks.',
  },
  {
    id: 'E103-R06',
    grade: 'C',
    question: 'Water assets are not wired into renderer, collision, swimming, or server water entities; service 43/8 and Web 22/4 water-node sets have zero overlap.',
    nextStep: 'Resolve axis/row orientation against terrain anchors first, then port service indexing and wiring for the 27 NIFs.',
  },
  {
    id: 'E103-R07',
    grade: 'C',
    question: 'The 37-neighborhood can resolve 599 at coordinates outside its ZoneData bounds; which slot/pending path makes that visible in the original runtime remains to be proven.',
    nextStep: 'Correlate 599 candidate coordinates with observed loading, active-zone changes, and rendered zone transitions.',
  },
);

implementationRequirements.push(
  'Generate composite 599 height as 1281x1281 and tinfo as 1280x1280 with the verified source offsets, reverse row write, and 0x80 tinfo background.',
  'Model add_watermap as per-cell max, fix_hmap as zero->0x3000, and ext_tinfo as the 2x2 nonzero/deviation rule with rb+ output semantics.',
  'Do not silently regenerate the 49 edited existing tinfo files; preserve them and distinguish the two byte-exact ext_tinfo matches.',
  'Implement 64-slot selection, 37-neighbor active/pending semantics, and the 0->1->2->3->4->5->0 state machine only after a runtime-confirmed target is selected.',
  'Resolve the zones.txt#599 yMin=1006 versus ZoneData yMin=996 discrepancy before mapping composite world coordinates or neighbor candidates.',
  'Load server tinfo rows in reverse file order and evaluate forbid using byte3 bit7 plus dynamic blockerCount>=2; keep water low-three-bit classification separate.',
  'Map modern Zone 599 to the loader-family-5 water assets w500-w503, but treat original-client orientation and Web renderer wiring as unclosed until axis/runtime validation.',
);

const statusProposals = [
  {
    routeId: 'RR-06-U09',
    previousStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    acceptedInRound: false,
    basis: 'fusezone byte reconstruction, sheet mismatch/selector/neighborhood, 64-slot/state-machine and server tinfo protocol are now statically closed; runtime fallback and zones.txt yMin=1006 generator remain open.',
    residualIds: ['E103-R01', 'E103-R02', 'E103-R03', 'E103-R04', 'E103-R07'],
  },
  {
    routeId: 'RR-07-U08',
    previousStatus: 'C-lead',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    acceptedInRound: false,
    basis: '27-NIF family mapping, 599->w500-w503, server tinfo water predicate, and 43/8 vs 22/4 census are closed; runtime orientation, collision, swimming and renderer wiring remain open.',
    residualIds: ['E103-R05', 'E103-R06'],
  },
];

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  productCodeModified: false,
  sharedIndexesModified: false,
  gitModifiedByScript: false,
  githubModifiedByScript: false,
  networkUsed: false,
  note: 'Reads canonical local client/server/tool files and writes only the five deterministic JSON artifacts; it does not run the original client/server or alter product code.',
};

const evidenceTypes = {
  A: 'Canonical file bytes, SHA-256, deterministic reconstruction, tables, constants, and exact file identities.',
  B: 'Decompiled control-flow equations, state transitions, binary constants, function spans, and synthetic branch models.',
  C: 'Runtime-only behavior not observed this round: live slot/pending traces, fallback scene, cross-zone has_tinfo timing, historical generator, renderer/collision/swimming wiring.',
};

const assertionsObject = assertions.map(({ id, passed, detail }) => ({ id, passed, detail }));
const assertionSummary = {
  total: assertionsObject.length,
  passed: assertionsObject.filter((entry) => entry.passed).length,
  failed: assertionsObject.filter((entry) => !entry.passed).length,
  failedAssertions: assertionsObject.filter((entry) => !entry.passed).map((entry) => entry.id),
  findings: findings.length,
  residuals: residuals.length,
  implementationRequirements: implementationRequirements.length,
  statusProposals: statusProposals.length,
};
assertEqual('summary.failedZero', assertionSummary.failed, 0);

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: SCHEMA_DOCUMENT_ID,
  title: 'Gayax E103 Zone 599, tinfo fallback and water contract evidence',
  description:
    'Deterministic read-only evidence for GitHub Issue #50 / E103 covering RR-06-U09 and RR-07-U08.',
  'x-contractInvariants': {
    identity: 'evidenceId == "E103" && issue == "#50" && routes == ["RR-06-U09","RR-07-U08"]',
    summary: 'summary.total == assertions.length && summary.passed + summary.failed == summary.total && summary.failed == 0',
    readback: 'all five output JSON files match generated bytes and no extra output entries exist',
    readonly: 'staticOnly == true && runtimeClaim == false && sharedIndexesModified == false',
  },
  type: 'object',
  additionalProperties: false,
  required: [
    'schema', 'schemaVersion', 'evidenceId', 'issue', 'round', 'routes', 'status',
    'scope', 'evidenceGrades', 'scriptManifest', 'schemaManifest', 'contractManifests',
    'inputArtifacts', 'binaryEvidence', 'zone599Reconstruction', 'zone599Declaration',
    'fusezone', 'tinfoWaterTools',
    'rawInventory', 'extTinfoCalibration', 'clientStreaming', 'serverProtocol',
    'waterEvidence', 'findings', 'residuals', 'implementationRequirements',
    'statusProposals', 'readonlyBoundary', 'assertions', 'summary',
  ],
  properties: {
    schema: { const: SCHEMA_ID },
    schemaVersion: { const: 1 },
    evidenceId: { const: 'E103' },
    issue: { const: '#50' },
    status: { const: 'B-partial' },
    round: { type: 'object' },
    routes: { type: 'object' },
    scope: { type: 'object' },
    evidenceGrades: { type: 'object' },
    scriptManifest: { $ref: '#/$defs/artifact' },
    schemaManifest: { $ref: '#/$defs/artifact' },
    contractManifests: { type: 'object' },
    inputArtifacts: { type: 'object' },
    binaryEvidence: { type: 'object' },
    zone599Reconstruction: { type: 'object' },
    zone599Declaration: { type: 'object' },
    fusezone: { type: 'object' },
    tinfoWaterTools: { type: 'object' },
    rawInventory: { type: 'object' },
    extTinfoCalibration: { type: 'object' },
    clientStreaming: { type: 'object' },
    serverProtocol: { type: 'object' },
    waterEvidence: { type: 'object' },
    findings: { type: 'array', minItems: 12 },
    residuals: { type: 'array', minItems: 5 },
    implementationRequirements: { type: 'array', minItems: 5 },
    statusProposals: { type: 'array', minItems: 2 },
    readonlyBoundary: { type: 'object' },
    assertions: { type: 'array' },
    summary: { type: 'object' },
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
  },
};

const scriptBytes = fs.readFileSync(scriptPath);
const scriptManifest = {
  path: scriptRelativePath,
  bytes: scriptBytes.length,
  lines: lineCount(scriptBytes.toString('utf8')),
  sha256: sha256(scriptBytes),
};
const schemaText = stableJson(schema);
const schemaManifest = {
  path: `${outputDirectoryRelative}/schema.json`,
  bytes: Buffer.byteLength(schemaText, 'utf8'),
  lines: lineCount(schemaText),
  sha256: sha256(schemaText),
};
const zone599Text = stableJson(zone599Contract);
const zone599Manifest = {
  path: `${outputDirectoryRelative}/zone599-contract.json`,
  bytes: Buffer.byteLength(zone599Text, 'utf8'),
  lines: lineCount(zone599Text),
  sha256: sha256(zone599Text),
};
const tinfoWaterText = stableJson(tinfoWaterContract);
const tinfoWaterManifest = {
  path: `${outputDirectoryRelative}/tinfo-water-contract.json`,
  bytes: Buffer.byteLength(tinfoWaterText, 'utf8'),
  lines: lineCount(tinfoWaterText),
  sha256: sha256(tinfoWaterText),
};

const evidence = {
  schema: SCHEMA_ID,
  schemaVersion: 1,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND,
  routes: ROUND.routes,
  status: ROUND.status,
  scope: {
    issues: [ROUND.issue],
    primaryRoutes: [...ROUND.routes.primary],
    associatedRoutes: [],
    canonicalInputs: Object.values(inputArtifacts).map((input) => input.logicalPath),
    pseudocodeInputs: Object.values(pseudocodeArtifacts).map((input) => input.logicalPath),
    claimBoundary:
      'Closes canonical fusezone byte reconstruction, raw inventory/fallback predictions, client 64-slot and 37-neighbor control flow, server tinfo protocol, and water family mapping. Does not claim live runtime replay, final fallback visuals, or product implementation.',
  },
  evidenceGrades: evidenceTypes,
  scriptManifest,
  schemaManifest,
  contractManifests: {
    zone599: zone599Manifest,
    tinfoWater: tinfoWaterManifest,
  },
  inputArtifacts,
  binaryEvidence: {
    client: {
      identity: inputArtifacts.client_bin,
      functions: clientFunctions,
      constants: clientConstants,
      neighborTable: {
        va: '0x00808198',
        entries: 37,
        bytes: 296,
        sha256: neighborTableDigest,
      },
      ftolThunk: {
        va: '0x0059598c',
        bytesHex: 'ff25c8e26600',
        semantic: 'MSVCRT.DLL::ftol',
      },
    },
    server: {
      identity: inputArtifacts.zoned,
      functions: serverFunctions,
      constants: serverConstants,
      readZoneTinfoCallSite: {
        site: '0x0804a7a3',
        opcode: 'e8',
        target: '0x080fa9f4',
      },
    },
    tools: {
      add_watermap: inputArtifacts.add_watermap,
      ext_tinfo: inputArtifacts.ext_tinfo,
      fix_hmap: inputArtifacts.fix_hmap,
      fusezone: inputArtifacts.fusezone,
      fusespawn: inputArtifacts.fusespawn,
      pseudocode: pseudocodeArtifacts,
    },
  },
  zone599Reconstruction: zone599Contract.reconstruction,
  zone599Declaration: zone599Contract.declaration,
  fusezone: zone599Contract.fusezone,
  tinfoWaterTools: tinfoWaterContract.tools,
  rawInventory: tinfoWaterContract.inventory,
  extTinfoCalibration: tinfoWaterContract.calibration,
  clientStreaming: tinfoWaterContract.clientStreaming,
  serverProtocol: tinfoWaterContract.serverProtocol,
  waterEvidence: tinfoWaterContract.water,
  findings,
  residuals,
  implementationRequirements,
  statusProposals,
  readonlyBoundary,
  assertions: assertionsObject,
  summary: assertionSummary,
};
const evidenceText = stableJson(evidence);
const evidenceManifest = {
  path: `${outputDirectoryRelative}/evidence.json`,
  bytes: Buffer.byteLength(evidenceText, 'utf8'),
  lines: lineCount(evidenceText),
  sha256: sha256(evidenceText),
};
const manifestObject = {
  schema: `${SCHEMA_ID}-manifest`,
  schemaVersion: 1,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  generatedBy: scriptRelativePath,
  files: [schemaManifest, zone599Manifest, tinfoWaterManifest, evidenceManifest]
    .sort((left, right) => left.path.localeCompare(right.path)),
};
const manifestText = stableJson(manifestObject);

const serializedOutputs = {
  'schema.json': Buffer.from(schemaText, 'utf8'),
  'zone599-contract.json': Buffer.from(zone599Text, 'utf8'),
  'tinfo-water-contract.json': Buffer.from(tinfoWaterText, 'utf8'),
  'evidence.json': Buffer.from(evidenceText, 'utf8'),
  'manifest.json': Buffer.from(manifestText, 'utf8'),
};

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, fileName), serializedOutputs[fileName]);
  }
}

const readbackMismatches = [];
if (!fs.existsSync(outputDirectory)) {
  for (const fileName of OUTPUT_NAMES) {
    readbackMismatches.push({ fileName, reason: 'output-directory-missing' });
  }
} else {
  for (const fileName of OUTPUT_NAMES) {
    const targetPath = path.join(outputDirectory, fileName);
    if (!fs.existsSync(targetPath)) {
      readbackMismatches.push({ fileName, reason: 'missing' });
      continue;
    }
    const diskBytes = fs.readFileSync(targetPath);
    const expectedBytes = serializedOutputs[fileName];
    if (!diskBytes.equals(expectedBytes)) {
      readbackMismatches.push({
        fileName,
        reason: diskBytes.length !== expectedBytes.length ? 'length-mismatch' : 'byte-mismatch',
        diskBytes: diskBytes.length,
        expectedBytes: expectedBytes.length,
        diskSha256: sha256(diskBytes),
        expectedSha256: sha256(expectedBytes),
      });
    }
  }
}
const unexpectedEntries = fs.existsSync(outputDirectory)
  ? fs
      .readdirSync(outputDirectory, { withFileTypes: true })
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => ({
        name: entry.name,
        kind: entry.isDirectory() ? 'directory' : 'file-or-other',
      }))
      .sort((left, right) => left.name.localeCompare(right.name))
  : [];
const outputManifests = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => {
    const bytes = serializedOutputs[fileName];
    return [
      fileName,
      {
        path: `${outputDirectoryRelative}/${fileName}`,
        bytes: bytes.length,
        lines: lineCount(bytes.toString('utf8')),
        sha256: sha256(bytes),
      },
    ];
  }),
);
const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routes: ROUND.routes,
  status: ROUND.status,
  assertions: assertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    ...outputManifests,
  },
};
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (readbackMismatches.length > 0 || unexpectedEntries.length > 0) process.exitCode = 1;
