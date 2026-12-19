import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import test, {after, before} from 'node:test';

import {
  ARTIFACT_NAMES,
  ARTIFACT_SCHEMAS,
  BINARY_ANCHORS,
  BINARY_CONSTANT_PINS,
  CONTRACT_CORRECTIONS,
  CONTENT_ARTIFACT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  E85_ROUTE_PINS,
  E95_ROUTE_PINS,
  ELF_SECTION_PINS,
  FRAME_SPECS,
  FUNCTION_PINS,
  GENERATED_AT,
  INPUT_SPECS,
  ISSUE,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  RESIDUALS,
  ROUND_DATE,
  ROUND_INDEX,
  ROUTE_KEY,
  RTTI_PINS,
  SCRIPT_RELATIVE_PATH,
  STATUS,
  TEST_RELATIVE_PATH,
  WORK_ITEM,
  Elf32Image,
  assertAllAssertionsPassed,
  assertE159BundleInvariants,
  buildAddTradeItemFrame,
  buildFixTradeFrame,
  buildItemEnchantRateFrame,
  buildModelEvidence,
  buildPopUpWindowFrame,
  buildPreviewItemEnchantFrame,
  buildTakeHeldFrame,
  calcEnchantGemValue,
  computeEnchantCost,
  computeEnchantCostMultiplier,
  computeEnchantRate,
  countLines,
  createE159Bundle,
  decodeFunction,
  decodeInstruction,
  evaluateEnchantPreview,
  evaluateItemsEnchantable,
  evaluateModelEvidence,
  evaluateTakeHeldItemTSlot,
  filePin,
  lookupEnchantCostTableValue,
  modelNumber,
  normalizeEnchantCostIndex,
  parseCliArgs,
  parseElf32,
  parseStabTypes,
  runCli,
  sha256,
  stableJson,
  verifyE159Evidence,
  verifyE159OutputArtifacts,
  wirePayload,
  writeE159Artifacts,
} from '../scripts/verify-e159-trade-enchant-preview-contract.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e159-trade-enchant-preview-contract.mjs',
);
const testPath = path.join(
  webRoot,
  'test',
  'e159-trade-enchant-preview-contract.test.js',
);
const zonedInput = INPUT_SPECS.find((spec) => spec.id === 'zoned');

function inputAbsolutePath(spec) {
  return spec.defaultAbsolutePath
    ?? path.join(repoRoot, ...spec.logicalPath.split('/'));
}

function directoryHashes(directory) {
  return Object.fromEntries(
    fs.readdirSync(directory, {withFileTypes: true})
      .filter((entry) => entry.isFile())
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((entry) => [
        entry.name,
        sha256(fs.readFileSync(path.join(directory, entry.name))),
      ]),
  );
}

function copyDirectory(source, target) {
  fs.cpSync(source, target, {recursive: true, errorOnExist: true});
}

function flipByte(filePath, offset = 0) {
  const buffer = fs.readFileSync(filePath);
  buffer[offset] ^= 0xff;
  fs.writeFileSync(filePath, buffer);
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function linkDirectory(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

let temporaryRoot;
let baselineOutputDirectory;
let baselineEvidence;
let baselineWritten;
let baselineHashes;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e159-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineEvidence = verifyE159Evidence();
  baselineWritten = writeE159Artifacts({
    outputDirectory: baselineOutputDirectory,
  });
  baselineHashes = directoryHashes(baselineOutputDirectory);
});

after(() => {
  if (temporaryRoot) fs.rmSync(temporaryRoot, {recursive: true, force: true});
});

test('E159 根声明、只读边界与输入 pin 全部固定', () => {
  assert.equal(WORK_ITEM, 'E159');
  assert.equal(ISSUE, '#149');
  assert.equal(ROUND_INDEX, 137);
  assert.equal(ROUND_DATE, '2026-12-19');
  assert.equal(GENERATED_AT, '2026-12-19T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(ROUTE_KEY, 'RR-16-U02/U05');
  assert.equal(INPUT_SPECS.length, 12);
  assert.equal(INPUT_SPECS.filter((spec) => spec.id === 'gamed').length, 0);
  assert.equal(SCRIPT_RELATIVE_PATH.endsWith('.mjs'), true);
  assert.equal(TEST_RELATIVE_PATH.endsWith('.test.js'), true);
  assert.equal(REPORT_RELATIVE_PATH.includes('E159'), true);
  assert.deepEqual(ARTIFACT_NAMES, [
    'schema.json',
    'contract.json',
    'evidence.json',
    'residuals.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_ARTIFACT_NAMES, [
    'schema.json',
    'contract.json',
    'evidence.json',
    'residuals.json',
  ]);
  assert.equal(READONLY_BOUNDARY.staticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  for (const key of [
    'liveRuntimeObserved',
    'productionEquivalentClaimed',
    'productCodeModified',
    'sharedIndexesModified',
    'issueModified',
    'databaseModified',
    'gitModifiedByScript',
    'networkUsed',
    'servicesStarted',
    'sourceBinaryExecuted',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }
  for (const spec of INPUT_SPECS) {
    const pin = filePin(fs.readFileSync(inputAbsolutePath(spec)));
    assert.deepEqual(pin, {
      bytes: spec.bytes,
      lines: spec.lines,
      sha256: spec.sha256,
    });
  }
  assert.equal(FUNCTION_PINS.length, 32);
  assert.equal(BINARY_ANCHORS.length, 71);
  assert.equal(BINARY_CONSTANT_PINS.length, 2);
  assert.equal(ELF_SECTION_PINS.length, 8);
  assert.equal(RTTI_PINS.length, 8);
  assert.equal(E85_ROUTE_PINS.length, 3);
  assert.equal(E95_ROUTE_PINS.length, 7);
  assert.equal(Object.keys(FRAME_SPECS).length, 6);
  assert.equal(RESIDUALS.length, 8);
  assert.equal(CONTRACT_CORRECTIONS.length, 9);
});

test('E159 静态与模型证据 252/252 通过且边界无夸大', () => {
  assert.equal(baselineEvidence.status, 'static-and-model-verified');
  assert.equal(baselineEvidence.evidenceLevel, 'B-partial');
  assert.equal(baselineEvidence.staticOnly, true);
  assert.equal(baselineEvidence.runtimeClaim, false);
  assert.equal(baselineEvidence.verification.assertionsCount, 252);
  assert.equal(baselineEvidence.verification.passedAssertions, 252);
  assert.equal(baselineEvidence.verification.failedAssertions, 0);
  assert.equal(baselineEvidence.verification.failedAssertionIds.length, 0);
  assert.equal(baselineEvidence.verification.uniqueAssertionIds, 252);
  assert.equal(baselineEvidence.verification.staticAssertions, 170);
  assert.equal(baselineEvidence.verification.modelAssertions, 82);
  assert.deepEqual(baselineEvidence.verification.areas, {
    decode: 9,
    dependency: 18,
    'elf.anchor': 72,
    'elf.constant': 2,
    'elf.function': 33,
    'elf.header': 1,
    'elf.parse': 1,
    'elf.section': 9,
    'model.cost': 13,
    'model.gem': 10,
    'model.items': 13,
    'model.number': 6,
    'model.preview': 9,
    'model.rate': 8,
    'model.takeHeld': 23,
    'route.e85': 5,
    'route.e95': 9,
    rtti: 1,
    'rtti.parse': 1,
    'rtti.pin': 8,
    'rtti.variant': 1,
  });
  assert.equal(baselineEvidence.frozenSummaries.client.hashOnly, true);
  assert.equal(baselineEvidence.frozenSummaries.client.peParsed, false);
  assert.equal(baselineEvidence.frozenSummaries.e157.workItem, undefined);
  assert.equal(baselineEvidence.frozenSummaries.e157.manifestWorkItem, 'E157');
  assert.equal(baselineEvidence.frozenSummaries.e157.assertions, 664);
  assert.equal(baselineEvidence.frozenSummaries.e157.outputsMatch, true);
  assert.equal(baselineEvidence.frozenSummaries.e118.evidenceId, 'E118');
  assert.equal(baselineEvidence.frozenSummaries.e118.round, 70);
  assert.equal(baselineEvidence.frozenSummaries.e95.zonedBinaryBacked, true);
  assert.equal(baselineEvidence.frozenSummaries.e95.gamedRegistryOnly, true);
  assert.equal(
    baselineEvidence.staticEvidence.routes.e95.find(
      (entry) => entry.process === 'gamed',
    ).binaryEvidence,
    'not-checked-no-gamed-input',
  );
  assert.equal(
    baselineEvidence.staticEvidence.routes.e95.find(
      (entry) => entry.process === 'zoned' && entry.symbol === 'DoAddTradeItem',
    ).binaryMatched,
    true,
  );
  assertAllAssertionsPassed(baselineEvidence.verification.assertions);
});

test('E159 ELF 解析、函数解码、锚点与 RTTI 直接回读一致', () => {
  const buffer = fs.readFileSync(zonedInput.defaultAbsolutePath);
  const parsed = parseElf32(buffer);
  assert.equal(parsed.header.magic, '7f454c46');
  assert.equal(parsed.header.machine, 3);
  assert.equal(parsed.header.programHeaderCount, 6);
  assert.equal(parsed.header.sectionHeaderCount, 29);
  assert.equal(parsed.functionSymbolCount >= FUNCTION_PINS.length, true);

  const image = new Elf32Image(buffer, 'zoned');
  for (const pin of FUNCTION_PINS) {
    const symbol = image.symbolByName.get(pin.name).find(
      (entry) => entry.value === pin.address && entry.size === pin.size,
    );
    assert.ok(symbol, pin.name);
    const instructions = decodeFunction(image, symbol);
    assert.equal(instructions.length, pin.instructionCount, pin.name);
    assert.equal(
      instructions.reduce((sum, instruction) => sum + instruction.size, 0),
      pin.size,
      pin.name,
    );
  }
  for (const pin of BINARY_ANCHORS) {
    assert.equal(
      image.readVirtual(pin.address, pin.bytes.length / 2).toString('hex'),
      pin.bytes,
      pin.id,
    );
  }
  assert.equal(
    decodeInstruction(buffer, 0x08099aec).immediate,
    -2,
  );
  assert.equal(
    decodeInstruction(buffer, 0x0809933c).rawImmediate,
    0x68db_8bad,
  );

  const rtti = parseStabTypes(buffer, image);
  assert.equal(rtti.rawEntryCount, 11_740);
  assert.equal(rtti.typedEntryCount, 1_926);
  assert.equal(rtti.candidatesByName.size, 642);
  for (const pin of RTTI_PINS) {
    const candidates = rtti.find(pin.name, pin.size);
    assert.ok(candidates.length > 0, `${pin.name}/${pin.size}`);
    for (const candidate of candidates) {
      assert.equal(candidate.normalizedSha256, pin.normalizedSha256);
    }
  }
  assert.deepEqual(
    [...new Set(
      rtti.candidatesByName.get('t_AddTradeItem2').map((entry) => entry.size),
    )].sort((left, right) => left - right),
    [60, 64],
  );
});

test('E159 item 资格、成本表与幂次公式按静态锚点落模', () => {
  const makeBase = (overrides = {}) => ({
    byte0x26: 10,
    byte0x2a: 0,
    word0x28: 10,
    word0x44: 0,
    word0xa4: 10,
    word0x9c: 0xea61,
    word0x9e: 0xea62,
    ...overrides,
  });
  const equipment = {kind: 'equipment'};
  const material = {kind: 'material'};
  const evaluate = (firstBase, secondBase, options = {}) => {
    const items = [equipment, material];
    const bases = new Map([
      [equipment, firstBase],
      [material, secondBase],
    ]);
    return evaluateItemsEnchantable({
      firstIndex: 1,
      secondIndex: 2,
      resolveInstance: (index) => items[index] ?? null,
      resolveBase: (item) => bases.get(item) ?? null,
      ...options,
    });
  };
  const successA = evaluate(
    makeBase({byte0x26: 1}),
    makeBase({byte0x26: 10}),
  );
  assert.equal(successA.result, 1);
  assert.equal(successA.out1, equipment);
  assert.equal(successA.out2, material);
  const successB = evaluate(
    makeBase({byte0x26: 10}),
    makeBase({byte0x26: 4}),
  );
  assert.equal(successB.result, 2);
  assert.equal(successB.out1, material);
  assert.equal(successB.out2, equipment);
  assert.equal(
    evaluate(makeBase({byte0x26: 5}), makeBase({byte0x26: 10})).result,
    1,
  );
  assert.equal(
    evaluate(makeBase({byte0x26: 1, word0x44: 0x2000}), makeBase({
      byte0x26: 10,
    })).reason,
    'equipment-flag-0x2000',
  );
  assert.equal(
    evaluate(makeBase({byte0x26: 1}), makeBase({byte0x26: 2})).reason,
    'material-type-not-10',
  );
  assert.equal(
    evaluate(
      makeBase({byte0x26: 1}),
      makeBase({byte0x26: 10, byte0x2a: 0x80}),
    ).result,
    -2,
  );
  assert.equal(
    evaluate(
      makeBase({byte0x26: 1, byte0x2a: 0x80}),
      makeBase({byte0x26: 10, byte0x2a: 0x80}),
    ).result,
    1,
  );
  assert.equal(
    evaluate(
      makeBase({byte0x26: 1, word0xa4: 9}),
      makeBase({byte0x26: 10, word0x28: 10}),
    ).result,
    0,
  );
  assert.equal(
    evaluate(makeBase(), makeBase(), {firstIndex: 0}).result,
    -1,
  );

  assert.deepEqual(normalizeEnchantCostIndex({type: -1, value: -5}), {
    rawType: -1,
    normalizedType: 0,
    rawValue: -5,
    normalizedValue: 1,
    normalizedLevel: 1,
    index: 0,
  });
  assert.equal(
    normalizeEnchantCostIndex({type: 17, value: 300}).index,
    4096,
  );
  assert.equal(
    normalizeEnchantCostIndex({type: 1, value: 32_768}).normalizedLevel,
    256,
  );
  assert.equal(
    lookupEnchantCostTableValue({
      type: 1,
      value: 10,
      costTableReader: (index) => {
        assert.equal(index, 161);
        return 0x1234_5678;
      },
    }).value,
    0x1234_5678,
  );

  assert.equal(computeEnchantCostMultiplier({word0x28: 0}).multiplier, 1);
  assert.equal(computeEnchantCostMultiplier({word0x28: 10}).multiplier, 2);
  const level20 = computeEnchantCostMultiplier({word0x28: 20});
  assert.equal(level20.exponent, 3);
  assert.equal(level20.powValue, Math.pow(3, 1.5));
  assert.equal(level20.multiplier, 5);
  assert.equal(computeEnchantCostMultiplier({word0x28: 40}).multiplier, 11);
  assert.equal(
    computeEnchantCostMultiplier({word0x28: 20}).powValue,
    Math.pow(3, 1.5),
  );
  assert.match(
    CONTRACT_CORRECTIONS.find((entry) => entry.id === 'E159-COR-02').detail,
    /pow\(exponent, 1\.5\)/u,
  );

  const cost = computeEnchantCost({
    equipmentBase: makeBase({byte0x26: 1, word0x28: 20}),
    materialBase: makeBase(),
    valueSlots: [7, 9, 11, 13, 15, 17],
    selection1: 1,
    selection2: 2,
    costTableReader: (index) => {
      if (index === 112) return 100;
      if (index === 145) return 40;
      return 0;
    },
  });
  assert.equal(cost.costSum, 140);
  assert.equal(cost.totalCost, 700);
});

test('E159 成功率、gem value 修正与 random range 模型可区分边界', () => {
  assert.equal(computeEnchantRate({money: 0, totalCost: 100}).special, 'money-zero');
  assert.equal(computeEnchantRate({money: 100, totalCost: 100}).rate, 80);
  assert.equal(computeEnchantRate({money: 50, totalCost: 100}).rate, 70);
  assert.equal(computeEnchantRate({money: 25, totalCost: 100}).rate, 60);
  assert.equal(computeEnchantRate({money: 3, totalCost: 2}).rate, 85);
  assert.equal(computeEnchantRate({money: 1, totalCost: 1_000_000_000}).rate, 0);
  assert.equal(
    computeEnchantRate({money: 100, totalCost: 0}).special,
    'zero-total-cost-fpu-boundary',
  );

  assert.equal(
    calcEnchantGemValue({
      gemId: -1,
      itemType: 1,
      getValue1Normal: () => {
        throw new Error('must not read');
      },
    }),
    -1,
  );
  assert.equal(
    calcEnchantGemValue({
      gemId: 0xffff_ffff,
      itemType: 1,
      getValue1Normal: () => {
        throw new Error('must not read');
      },
    }),
    -1,
  );
  assert.equal(
    calcEnchantGemValue({
      gemId: 1,
      itemType: 1,
      tableKey: 60_001,
      getValue1Normal: (itemType, tableKey) => {
        assert.equal(itemType, 1);
        assert.equal(tableKey, 60_001);
        return 1000;
      },
    }),
    10,
  );
  let craftedArgs = null;
  assert.equal(
    calcEnchantGemValue({
      gemId: 20,
      itemType: 4,
      tableKey: 60_002,
      value2Seed: 77,
      crafted: true,
      getValue1Crafted: () => 200,
      getValue2: (seed, key) => {
        craftedArgs = [seed, key];
        return 150;
      },
    }),
    60,
  );
  assert.deepEqual(craftedArgs, [77, 60_002]);
  assert.equal(
    calcEnchantGemValue({
      gemId: 255,
      itemType: 1,
      getValue1Normal: () => 100,
    }),
    255,
  );
  assert.equal(
    calcEnchantGemValue({
      gemId: -2,
      itemType: 1,
      getValue1Normal: () => 10_000,
    }),
    -200,
  );
  assert.equal(
    calcEnchantGemValue({
      gemId: 10,
      itemType: 1,
      getValue1Normal: () => 10_000,
    }),
    255,
  );
  assert.equal(
    calcEnchantGemValue({
      gemId: 65_536,
      itemType: 1,
      getValue1Normal: () => 65_536,
    }),
    0,
  );
  assert.match(
    CONTRACT_CORRECTIONS.find((entry) => entry.id === 'E159-COR-09').detail,
    /\/10000/u,
  );
  assert.equal(modelNumber({first: 0, second: 9, randomValue: 0}).result, 0);
  assert.equal(
    modelNumber({first: 0, second: 9, randomValue: 2_147_483_647}).result,
    9,
  );
  assert.equal(
    modelNumber({first: 9, second: 0, randomValue: 2_147_483_647}).result,
    9,
  );
  assert.equal(
    modelNumber({first: 5, second: 9, randomValue: 1_073_741_824}).result,
    7,
  );
});

test('E159 预览分支、mode 顺序与 BaseCost 清零/保留准确', () => {
  const equipment = {kind: 'equipment'};
  const material = {kind: 'material'};
  const base = (overrides = {}) => ({
    byte0x26: 10,
    byte0x2a: 0,
    word0x28: 10,
    word0x44: 0,
    word0xa4: 10,
    word0x9c: 0xea61,
    word0x9e: 0xea62,
    ...overrides,
  });
  const run = ({
    firstIndex = 1,
    secondIndex = 2,
    equipmentBase = base({byte0x26: 1, word0x28: 0}),
    materialBase = base(),
    previewRun = () => ({
      returnValue: 1,
      artIds: [-1, 2, 3, 4, 5, 6],
      artValues: [7, 9, 11, 13, 15, -17],
      selection1: 1,
      selection2: 2,
    }),
    money = 10_000,
    mode = 1,
    costTableReader = (index) => {
      if (index === 112) return 5_000;
      if (index === 145) return 5_000;
      return 0;
    },
  } = {}) => {
    const items = [equipment, material];
    const bases = new Map([
      [equipment, equipmentBase],
      [material, materialBase],
    ]);
    return evaluateEnchantPreview({
      firstIndex,
      secondIndex,
      resolveInstance: (index) => items[index] ?? null,
      resolveBase: (item) => bases.get(item) ?? null,
      previewRun,
      money,
      mode,
      costTableReader,
    });
  };

  const minusOne = run({firstIndex: 0});
  assert.equal(minusOne.returnValue, 0);
  assert.equal(minusOne.resultCode, null);
  assert.equal(minusOne.frames.length, 0);

  const zero = run({equipmentBase: base({byte0x26: 1, word0x44: 0x2000})});
  assert.equal(zero.resultCode, 2);
  assert.equal(zero.frames.length, 1);
  assert.equal(zero.frames[0].readUInt8(8), 2);

  const minusTwo = run({
    materialBase: base({byte0x2a: 0x80}),
  });
  assert.equal(minusTwo.resultCode, 5);
  assert.equal(minusTwo.frames[0].readUInt8(8), 5);

  const previewZero = run({previewRun: () => ({ok: false, returnValue: 0})});
  assert.equal(previewZero.resultCode, 3);
  assert.equal(previewZero.frames[0].readUInt8(8), 3);

  const mode0 = run({mode: 0});
  assert.equal(mode0.previewSent, false);
  assert.equal(mode0.frames.length, 1);
  assert.equal(mode0.frames[0].readUInt16LE(4), 0x0107);
  assert.equal(mode0.rateInfo.rate, 80);
  assert.equal(mode0.frames[0].readUInt16LE(10), 80);
  assert.equal(mode0.frames[0].readUInt32LE(12), 0);

  const mode1 = run({mode: 1});
  assert.equal(mode1.frames.length, 2);
  assert.equal(mode1.frames[0].readUInt16LE(4), 0x0106);
  assert.equal(mode1.frames[0].readUInt16LE(32), 80);
  assert.equal(mode1.frames[0].readUInt8(34), 1);
  assert.equal(mode1.frames[0].readUInt8(35), 2);
  assert.equal(mode1.frames[1].readUInt16LE(4), 0x0107);
  assert.equal(mode1.frames[1].readUInt32LE(12), 0);

  const zeroRate = run({
    previewRun: () => ({
      returnValue: 1,
      artIds: [1, 2, 3, 4, 5, 6],
      artValues: [7, 9, 11, 13, 15, -17],
      selection1: 1,
      selection2: 0,
    }),
    money: 1,
    mode: 0,
    costTableReader: (index) => (index === 112 ? 100_000 : 0),
  });
  assert.equal(zeroRate.rateInfo.rate, 0);
  assert.equal(zeroRate.cost.totalCost, 100_000);
  assert.equal(zeroRate.frames[0].readUInt16LE(10), 0);
  assert.equal(zeroRate.frames[0].readUInt32LE(12), 100_000);
});

test('E159 六类帧几何、字段映射与未初始化字节 fail-closed', () => {
  const rate = buildItemEnchantRateFrame({
    result: 4,
    rate: 80,
    baseCost: 1234,
    unknownPadByte: 0xa5,
  });
  assert.equal(rate.length, 16);
  assert.deepEqual(
    {magic: rate.readUInt16LE(0), declared: rate.readUInt16LE(2), opcode: rate.readUInt16LE(4)},
    {magic: 0xb38c, declared: 12, opcode: 0x0107},
  );
  assert.equal(rate.readUInt8(8), 4);
  assert.equal(rate.readUInt8(9), 0xa5);
  assert.equal(rate.readUInt16LE(10), 80);
  assert.equal(rate.readUInt32LE(12), 0);
  assert.equal(
    buildItemEnchantRateFrame({result: 4, rate: 0, baseCost: 4567, unknownPadByte: 0})
      .readUInt32LE(12),
    4567,
  );
  assert.throws(
    () => buildItemEnchantRateFrame({result: 4}),
    /unknownPadByte must be supplied explicitly/u,
  );

  const preview = buildPreviewItemEnchantFrame({
    artId: [-1, 2, 3, 4, 5, 6],
    artValue: [7, 9, 11, 13, 15, -17],
    rate: 80,
    addId1: 1,
    addId2: 2,
  });
  assert.equal(preview.length, 36);
  assert.equal(preview.readUInt16LE(4), 0x0106);
  assert.equal(preview.readInt16LE(8), -1);
  assert.equal(preview.readInt16LE(30), -17);
  assert.equal(preview.readUInt16LE(32), 80);
  assert.deepEqual([preview.readUInt8(34), preview.readUInt8(35)], [1, 2]);

  const popup = buildPopUpWindowFrame({winId: 4, arg: Buffer.alloc(12)});
  assert.equal(popup.length, 24);
  assert.equal(popup.readUInt16LE(4), 0x0139);
  assert.equal(popup.readUInt16LE(8), 4);
  assert.equal(popup.readUInt32LE(12), 0);

  const fix = buildFixTradeFrame({spawnId: 0x1234, fixStatus: 0});
  assert.equal(fix.length, 12);
  assert.equal(fix.readUInt16LE(4), 0x00a1);
  assert.equal(fix.readUInt16LE(8), 0x1234);
  assert.equal(fix.readUInt16LE(10), 0);

  assert.equal(
    buildTakeHeldFrame({spawnId: 1, slotType: 9, slotNo: 4, flag: -1})
      .readUInt8(11),
    4,
  );
  assert.equal(
    buildTakeHeldFrame({spawnId: 1, slotType: 6, slotNo: 4, flag: -1})
      .readUInt8(11),
    5,
  );
  assert.equal(
    buildTakeHeldFrame({spawnId: 1, slotType: 6, slotNo: 255, flag: -1})
      .readUInt8(11),
    0,
  );

  const unknownBytes = {21: 0x91, 25: 0x92, 61: 0x93, 62: 0x94, 63: 0x95};
  const add = buildAddTradeItemFrame({
    ownSessionId: 0x1111,
    partnerSessionId: 0x2222,
    slotIndex: 4,
    itemBase: {id: 0x01020304, iconId: 0x05060708, byte0x2a: 0x08},
    itemInstance: {
      count: 12,
      byte0x17: 0x33,
      artId: Buffer.alloc(16, 0xaa),
      artValue: Buffer.alloc(16, 0xbb),
      charge: 0x1234,
      dyeColor: 0x45,
    },
    unknownBytes,
  });
  assert.equal(add.length, 64);
  assert.equal(wirePayload(add).length, 56);
  assert.equal(add.readUInt16LE(0), 0xb38c);
  assert.equal(add.readUInt16LE(2), 60);
  assert.equal(add.readUInt16LE(4), 0x0076);
  assert.equal(add.readUInt16LE(8), 0x1111);
  assert.equal(add.readUInt16LE(10), 0x2222);
  assert.equal(add.readUInt32LE(12), 0x01020304);
  assert.equal(add.readUInt32LE(16), 0x05060708);
  assert.equal(add.readUInt8(20), 4);
  assert.equal(add.readUInt16LE(22), 12);
  assert.equal(add.readUInt8(24), 0x33);
  assert.equal(add.subarray(26, 42).toString('hex'), 'aa'.repeat(16));
  assert.equal(add.subarray(42, 58).toString('hex'), 'bb'.repeat(16));
  assert.equal(add.readUInt16LE(58), 0x1234);
  assert.equal(add.readUInt8(60), 0x45);
  for (const [offset, value] of Object.entries(unknownBytes)) {
    assert.equal(add.readUInt8(Number(offset)), value);
  }
  assert.equal(
    buildAddTradeItemFrame({
      ownSessionId: 1,
      partnerSessionId: 2,
      slotIndex: 0,
      itemBase: {id: 1, iconId: 2, byte0x2a: 0},
      itemInstance: {count: 99},
      unknownBytes,
    }).readUInt16LE(22),
    0,
  );
  assert.throws(
    () => buildAddTradeItemFrame({
      ownSessionId: 1,
      partnerSessionId: 2,
      slotIndex: 0,
      itemBase: {id: 1, iconId: 2, byte0x2a: 8},
      itemInstance: {count: 1},
      unknownBytes: {21: 0},
    }),
    /unknownBytes missing required payload offsets: 25, 61, 62, 63/u,
  );
});

test('E159 take_helditem_tslot 状态机、合并/溢出/交换与互斥 tail 准确', () => {
  const call = (options) => evaluateTakeHeldItemTSlot(options);
  assert.equal(
    call({contextReady: false, slotType: 1, slotIndex: 0}).reason,
    'context-missing',
  );
  const type13 = call({
    slotType: 13,
    slotIndex: 2,
    prep: {baseType: 2, count: 1},
    mode: {state: 2, substate: 9},
    tempSlotEmpty: true,
  });
  assert.equal(type13.previewCalled, true);
  assert.equal(type13.addTradeItemCalled, false);
  assert.equal(type13.flag, 0);
  assert.equal(type13.actions[0].kind, 'move_item_internal');
  assert.equal(type13.actions[1].flag, -1);
  assert.equal(type13.actions[2].kind, 'process_enchant_preview_rate');
  assert.equal(
    call({
      slotType: 13,
      slotIndex: 2,
      prep: {baseType: 2, count: 2},
      mode: {state: 2, substate: 9},
    }).actions[0].code,
    0x130,
  );
  assert.equal(
    call({
      slotType: 13,
      slotIndex: 2,
      prep: {baseType: 1, count: 1},
      mode: {state: 2, substate: 9},
    }).actions[0].code,
    0x131,
  );
  assert.equal(
    call({
      slotType: 8,
      slotIndex: 1,
      mode: {state: 2, substate: 4},
    }).reason,
    'mode-gate-mismatch',
  );
  assert.equal(
    call({
      slotType: 14,
      slotIndex: 3,
      mode: {state: 2, substate: 13},
    }).returned,
    false,
  );
  assert.equal(
    call({
      slotType: 9,
      slotIndex: 4,
      trading: {isTrading: false},
    }).reason,
    'not-trading',
  );
  assert.equal(
    call({
      slotType: 9,
      slotIndex: 4,
      trading: {isTrading: true, ownState: 1, partnerState: 1, partnerReady: false},
    }).unsafe,
    true,
  );
  const state3 = call({
    slotType: 9,
    slotIndex: 4,
    trading: {isTrading: true, ownState: 3, partnerState: 1},
  });
  assert.equal(state3.tradeTerminal, true);
  assert.deepEqual(state3.actions, [
    {kind: 'send_take_held', slotType: 0x34, slotNo: 0, flag: 0},
  ]);

  const state2 = call({
    slotType: 9,
    slotIndex: 4,
    trading: {isTrading: true, ownState: 2, partnerState: 1},
    tempSlotEmpty: true,
  });
  assert.equal(state2.flag, 1);
  assert.equal(state2.addTradeItemCalled, true);
  assert.equal(state2.previewCalled, false);
  assert.deepEqual(state2.actions.map((entry) => entry.kind), [
    'write_trade_state',
    'send_fix_trade',
    'write_trade_state',
    'send_fix_trade',
    'send_popup_window',
    'move_item_internal',
    'send_take_held',
    'send_add_trade_item',
  ]);
  assert.deepEqual(
    state2.actions.filter((entry) => entry.kind === 'send_fix_trade')
      .map((entry) => entry.deliveries),
    [['partner', 'own'], ['own', 'partner']],
  );
  assert.equal(state2.actions[4].frame.winId, 4);
  assert.equal(state2.actions[4].frame.wireBytes, 24);
  assert.equal(state2.actions[6].flag, -1);
  assert.equal(state2.actions[7].partnerSessionOffset, 0x28);

  const state1 = call({
    slotType: 9,
    slotIndex: 4,
    trading: {isTrading: true, ownState: 1, partnerState: 1},
    tempSlotEmpty: true,
  });
  assert.equal(state1.flag, 1);
  assert.equal(state1.addTradeItemCalled, true);
  assert.equal(
    state1.actions.some((entry) => entry.kind === 'send_fix_trade'),
    false,
  );

  const partial = call({
    slotType: 9,
    slotIndex: 4,
    trading: {
      isTrading: true,
      ownState: 2,
      partnerState: 1,
      partnerContextReady: false,
      ownContextReady: true,
    },
  });
  assert.deepEqual(
    partial.actions.filter((entry) => entry.kind === 'send_fix_trade')
      .map((entry) => entry.deliveries),
    [['own'], ['own']],
  );

  const merge = call({
    slotType: 1,
    slotIndex: 4,
    tempSlotEmpty: false,
    prep: {baseType: 2, count: 5, baseId: 100, stackable: true},
    target: {present: true, baseId: 100, count: 7},
  });
  assert.equal(merge.actions[0].kind, 'stack_merge_from_held');
  assert.equal(merge.actions[0].totalCount, 12);
  assert.equal(merge.actions[1].flag, 12);
  assert.equal(
    call({
      slotType: 1,
      slotIndex: 4,
      tempSlotEmpty: false,
      prep: {baseType: 2, count: 50, baseId: 100, stackable: true},
      target: {present: true, baseId: 100, count: 49},
    }).actions[0].totalCount,
    99,
  );
  const overflow = call({
    slotType: 1,
    slotIndex: 4,
    tempSlotEmpty: false,
    prep: {baseType: 2, count: 50, baseId: 100, stackable: true},
    target: {present: true, baseId: 100, count: 50},
  });
  assert.deepEqual(overflow.actions, [
    {kind: 'send_take_held', slotType: 0x4a, slotNo: 0, flag: 0},
  ]);
  const swap = call({
    slotType: 1,
    slotIndex: 4,
    tempSlotEmpty: false,
    prep: {baseType: 2, count: 5, baseId: 100, stackable: false},
    target: {present: true, baseId: 100, count: 7},
  });
  assert.equal(swap.actions[0].kind, 'swap_item_internal');
  assert.equal(swap.actions[1].flag, -2);
  assert.equal(
    call({
      slotType: 1,
      slotIndex: 4,
      tempSlotEmpty: false,
      prep: {baseType: 2, count: 5, baseId: 100, stackable: true},
      target: {present: true, baseId: 101, count: 7},
    }).actions[0].kind,
    'swap_item_internal',
  );

  const modelChecks = evaluateModelEvidence(buildModelEvidence());
  assert.equal(modelChecks.length, 82);
  assert.equal(modelChecks.every((entry) => entry.pass), true);
});

test('E159 输出五文件、manifest 与双重写入字节稳定', () => {
  assert.equal(baselineWritten.status, 'written-double-write-readback-verified');
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.equal(baselineWritten.exactFileCount, 5);
  assert.deepEqual(baselineWritten.exactFiles, ARTIFACT_NAMES);
  assert.equal(baselineWritten.evidenceStatus, 'static-and-model-verified');
  assert.equal(baselineWritten.evidenceLevel, 'B-partial');
  assert.deepEqual(fs.readdirSync(baselineOutputDirectory).sort(), [...ARTIFACT_NAMES].sort());
  assert.deepEqual(directoryHashes(baselineOutputDirectory), baselineHashes);

  const manifest = JSON.parse(
    fs.readFileSync(path.join(baselineOutputDirectory, 'manifest.json'), 'utf8'),
  );
  assert.equal(manifest.schema, ARTIFACT_SCHEMAS['manifest.json']);
  assert.equal(manifest.workItem, WORK_ITEM);
  assert.equal(manifest.issue, ISSUE);
  assert.equal(manifest.round, ROUND_INDEX);
  assert.equal(manifest.date, ROUND_DATE);
  assert.equal(manifest.generatedAt, GENERATED_AT);
  assert.equal(manifest.staticOnly, true);
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.deepEqual(Object.keys(manifest.outputs).sort(), [...CONTENT_ARTIFACT_NAMES].sort());
  assert.equal(manifest.evidenceSummary.assertionsTotal, 252);
  assert.equal(manifest.evidenceSummary.assertionsPassed, 252);
  assert.equal(manifest.evidenceSummary.assertionsFailed, 0);
  assert.equal(manifest.evidenceSummary.staticAssertions, 170);
  assert.equal(manifest.evidenceSummary.modelAssertions, 82);
  assert.equal(manifest.evidenceSummary.residualsTotal, 8);
  assert.equal(manifest.evidenceSummary.residualsOpen, 8);
  assert.equal(manifest.evidenceSummary.clientHashOnly, true);
  assert.deepEqual(manifest.script, filePin(fs.readFileSync(scriptPath)));
  assert.deepEqual(manifest.readonlyBoundary, READONLY_BOUNDARY);
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const raw = fs.readFileSync(path.join(baselineOutputDirectory, name), 'utf8');
    const document = JSON.parse(raw);
    assert.equal(stableJson(document), raw);
    assert.equal(manifest.outputs[name].sha256, sha256(raw));
    assert.equal(manifest.outputs[name].bytes, Buffer.byteLength(raw));
    assert.equal(manifest.outputs[name].lines, countLines(raw));
    assert.equal(
      manifest.outputs[name].path,
      `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
    );
  }
  const residuals = JSON.parse(
    fs.readFileSync(path.join(baselineOutputDirectory, 'residuals.json'), 'utf8'),
  );
  assert.equal(residuals.counts.total, 8);
  assert.equal(residuals.counts.open, 8);
  assert.equal(residuals.allOpen, true);
  assert.deepEqual(residuals.openIds, RESIDUALS.map((entry) => entry.id));

  const evidence = JSON.parse(
    fs.readFileSync(path.join(baselineOutputDirectory, 'evidence.json'), 'utf8'),
  );
  assert.equal(evidence.verification.assertionsCount, 252);
  assert.equal(evidence.verification.passedAssertions, 252);
  const contract = JSON.parse(
    fs.readFileSync(path.join(baselineOutputDirectory, 'contract.json'), 'utf8'),
  );
  assert.equal(contract.staticOnly, true);
  assert.equal(contract.runtimeClaim, false);
  assert.deepEqual(contract.protocol.frameSpecs, FRAME_SPECS);
  assert.equal(contract.contractCorrections.length, 9);
  assert.equal(contract.implementationRequirements.length, 13);
  assert.equal(contract.evidenceCensus.assertions, 252);

  const secondWriteDirectory = path.join(temporaryRoot, 'double-write');
  const first = writeE159Artifacts({outputDirectory: secondWriteDirectory});
  const firstHashes = directoryHashes(secondWriteDirectory);
  const second = writeE159Artifacts({outputDirectory: secondWriteDirectory});
  assert.equal(first.doubleWriteStable, true);
  assert.equal(second.doubleWriteStable, true);
  assert.deepEqual(directoryHashes(secondWriteDirectory), firstHashes);
  assert.deepEqual(
    Object.fromEntries(ARTIFACT_NAMES.map((name) => [name, second.filePins[name].sha256])),
    baselineHashes,
  );
  assertE159BundleInvariants(createE159Bundle(baselineEvidence));
});

test('E159 输入缺失、junction 与字节篡改 fail-closed', (t) => {
  const missing = verifyE159Evidence({
    inputPaths: {client: path.join(temporaryRoot, 'missing-client.bin')},
  });
  assert.equal(missing.status, 'failed');
  assert.ok(missing.verification.failedAssertionIds.includes('input.client'));
  assert.ok(missing.verification.failedAssertionIds.includes('input.census'));
  assert.ok(
    missing.verification.failedAssertionIds.includes('client.hash-only-boundary'),
  );
  assert.throws(
    () => assertAllAssertionsPassed(missing.verification.assertions),
    /input\.client/u,
  );

  const linkTarget = path.join(temporaryRoot, 'input-link-target');
  fs.mkdirSync(linkTarget);
  const inputLink = path.join(temporaryRoot, 'input-client-junction');
  try {
    linkDirectory(linkTarget, inputLink);
  } catch (error) {
    t.skip(`junction unavailable: ${error.message}`);
  }
  try {
    const linked = verifyE159Evidence({inputPaths: {client: inputLink}});
    assert.equal(linked.status, 'failed');
    assert.ok(linked.verification.failedAssertionIds.includes('input.client'));
    const observed = linked.verification.assertions.find(
      (entry) => entry.id === 'input.client',
    ).observed;
    assert.equal(observed.regular, false);
  } finally {
    removeLink(inputLink);
  }

  const mutatedZonedPath = path.join(temporaryRoot, 'zoned-mutated');
  fs.copyFileSync(zonedInput.defaultAbsolutePath, mutatedZonedPath);
  flipByte(mutatedZonedPath, 0x08099aec - 0x0804_8000);
  const mutated = verifyE159Evidence({inputPaths: {zoned: mutatedZonedPath}});
  assert.equal(mutated.status, 'failed');
  assert.ok(mutated.verification.failedAssertionIds.includes('input.zoned'));
  assert.ok(
    mutated.verification.failedAssertionIds.includes(
      'anchor.process.minus2-reachable',
    ),
  );
  assert.ok(
    mutated.verification.failedAssertionIds.includes('anchor.census'),
  );
});

test('E159 输出目录门禁拒绝缺件、多件、目录项与字节篡改', () => {
  assert.throws(
    () => verifyE159OutputArtifacts({
      outputDirectory: path.join(temporaryRoot, 'missing-output'),
    }),
    /output directory is missing/u,
  );

  const fileRoot = path.join(temporaryRoot, 'output-file-root');
  fs.writeFileSync(fileRoot, 'x');
  assert.throws(
    () => verifyE159OutputArtifacts({outputDirectory: fileRoot}),
    /output path is not a directory/u,
  );

  const missing = path.join(temporaryRoot, 'output-missing-entry');
  copyDirectory(baselineOutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'schema.json'));
  assert.throws(
    () => verifyE159OutputArtifacts({outputDirectory: missing}),
    /missing output entries: schema\.json/u,
  );

  const extra = path.join(temporaryRoot, 'output-extra-entry');
  copyDirectory(baselineOutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyE159OutputArtifacts({outputDirectory: extra}),
    /unexpected output entries: extra\.txt/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'output-directory-entry');
  copyDirectory(baselineOutputDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'residuals.json'));
  fs.mkdirSync(path.join(directoryEntry, 'residuals.json'));
  assert.throws(
    () => verifyE159OutputArtifacts({outputDirectory: directoryEntry}),
    /non-regular output entries: residuals\.json/u,
  );

  const tampered = path.join(temporaryRoot, 'output-tampered');
  copyDirectory(baselineOutputDirectory, tampered);
  flipByte(path.join(tampered, 'evidence.json'), 0);
  assert.throws(
    () => verifyE159OutputArtifacts({outputDirectory: tampered}),
    /evidence\.json byte mismatch/u,
  );

  const writeExtra = path.join(temporaryRoot, 'write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'extra.txt'), 'x');
  assert.throws(
    () => writeE159Artifacts({outputDirectory: writeExtra}),
    /unexpected output entries: extra\.txt/u,
  );
  assert.deepEqual(fs.readdirSync(writeExtra), ['extra.txt']);
});

test('E159 输出根与叶 junction 门禁拒绝链接', (t) => {
  const linkedRoot = path.join(temporaryRoot, 'output-root-junction');
  try {
    linkDirectory(baselineOutputDirectory, linkedRoot);
  } catch (error) {
    t.skip(`junction unavailable: ${error.message}`);
  }
  try {
    assert.throws(
      () => verifyE159OutputArtifacts({outputDirectory: linkedRoot}),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }

  const linkedLeafRoot = path.join(temporaryRoot, 'output-leaf-junction');
  copyDirectory(baselineOutputDirectory, linkedLeafRoot);
  const manifestPath = path.join(linkedLeafRoot, 'manifest.json');
  fs.unlinkSync(manifestPath);
  const targetDirectory = path.join(temporaryRoot, 'leaf-target-dir');
  fs.mkdirSync(targetDirectory);
  try {
    linkDirectory(targetDirectory, manifestPath);
  } catch (error) {
    t.skip(`leaf junction unavailable: ${error.message}`);
  }
  try {
    assert.throws(
      () => verifyE159OutputArtifacts({outputDirectory: linkedLeafRoot}),
      /non-regular output entries: manifest\.json/u,
    );
  } finally {
    removeLink(manifestPath);
  }
});

test('E159 CLI 参数、help、无参回读与直接写入一致', async () => {
  assert.deepEqual(parseCliArgs([]), {
    mode: 'verify',
    noArg: true,
    verify: true,
    write: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--write']), {
    mode: 'write',
    noArg: false,
    verify: false,
    write: true,
    help: false,
  });
  assert.throws(() => parseCliArgs('--verify'), /argv must be an array/u);
  assert.throws(
    () => parseCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--write']),
    /--verify cannot be combined with --write/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--verify']),
    /--help cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--verify']),
    /duplicate argument: --verify/u,
  );

  const absentDirectory = path.join(temporaryRoot, 'help-must-not-touch');
  const helpStdout = [];
  const helpStderr = [];
  const help = await runCli(['--help'], {
    outputDirectory: absentDirectory,
    serverRoot: path.join(temporaryRoot, 'missing-server-root'),
    stdout: (value) => helpStdout.push(value),
    stderr: (value) => helpStderr.push(value),
  });
  assert.equal(help.mode, 'help');
  assert.equal(help.exitCode, 0);
  assert.deepEqual(helpStderr, []);
  assert.match(helpStdout.join(''), /--verify/u);
  assert.match(helpStdout.join(''), /--write/u);
  assert.match(helpStdout.join(''), /GAYAX_E159_OUTPUT_DIR/u);
  assert.equal(fs.existsSync(absentDirectory), false);

  const badStdout = [];
  const badStderr = [];
  const bad = await runCli(['--write', '--verify'], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => badStdout.push(value),
    stderr: (value) => badStderr.push(value),
  });
  assert.equal(bad.mode, 'error');
  assert.equal(bad.exitCode, 1);
  assert.deepEqual(badStdout, []);
  assert.deepEqual(badStderr, ['--verify cannot be combined with --write\n']);

  const missing = await runCli(['--verify'], {
    outputDirectory: absentDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(missing.mode, 'error');
  assert.match(missing.error, /output directory is missing/u);

  const serverRoot = path.dirname(path.dirname(zonedInput.defaultAbsolutePath));
  const cliWriteDirectory = path.join(temporaryRoot, 'cli-write');
  const cliWrite = spawnSync(process.execPath, [scriptPath, '--write'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E159_OUTPUT_DIR: cliWriteDirectory,
      GAYAX_E159_SERVER_ROOT: serverRoot,
    },
  });
  assert.equal(cliWrite.status, 0, cliWrite.stderr);
  assert.equal(cliWrite.stderr, '');
  const cliWriteJson = JSON.parse(cliWrite.stdout);
  assert.equal(cliWriteJson.mode, 'write');
  assert.equal(cliWriteJson.status, 'written-double-write-readback-verified');
  assert.equal(cliWriteJson.noArg, false);
  assert.equal(cliWriteJson.exactFileCount, 5);
  assert.deepEqual(
    fs.readdirSync(cliWriteDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );

  const cliReadback = spawnSync(process.execPath, [scriptPath], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E159_OUTPUT_DIR: baselineOutputDirectory,
      GAYAX_E159_SERVER_ROOT: serverRoot,
    },
  });
  assert.equal(cliReadback.status, 0, cliReadback.stderr);
  assert.equal(cliReadback.stderr, '');
  const cliReadbackJson = JSON.parse(cliReadback.stdout);
  assert.equal(cliReadbackJson.mode, 'verify');
  assert.equal(cliReadbackJson.noArg, true);
  assert.equal(cliReadbackJson.status, 'verified');
  assert.equal(cliReadbackJson.verification.assertions, 252);

  const directHelp = spawnSync(process.execPath, [scriptPath, '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E159_OUTPUT_DIR: path.join(temporaryRoot, 'help-absent-cli'),
      GAYAX_E159_SERVER_ROOT: path.join(temporaryRoot, 'missing-root-cli'),
    },
  });
  assert.equal(directHelp.status, 0);
  assert.equal(directHelp.stderr, '');
  assert.match(directHelp.stdout, /Usage: node/u);

  const directError = spawnSync(process.execPath, [scriptPath, '--unknown'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directError.status, 1);
  assert.equal(directError.stdout, '');
  assert.match(directError.stderr, /unknown or positional argument/u);
});

test('E159 静态只读实现边界：仅 Node builtins、唯一写入点与无产品接线', () => {
  const scriptText = fs.readFileSync(scriptPath, 'utf8');
  const imports = [...scriptText.matchAll(/^import\s.+?\sfrom\s+['"]([^'"]+)['"];?/gmu)]
    .map((match) => match[1]);
  assert.deepEqual(imports.sort(), [
    'node:crypto',
    'node:fs',
    'node:os',
    'node:path',
    'node:url',
    'node:util',
  ]);
  assert.doesNotMatch(scriptText, /import\s*\(/u);
  assert.doesNotMatch(scriptText, /createRequire\s*\(/u);
  assert.doesNotMatch(scriptText, /\bfetch\s*\(/u);
  assert.doesNotMatch(
    scriptText,
    /from\s+['"](?:node:)?(?:child_process|net|tls|http|https|ssh|dgram)/u,
  );
  assert.doesNotMatch(
    scriptText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
  assert.equal((scriptText.match(/fs\.writeFileSync/gu) ?? []).length, 1);
  assert.equal((scriptText.match(/fs\.mkdirSync/gu) ?? []).length, 1);
  assert.doesNotMatch(
    scriptText,
    /fs\.(?:rmSync|unlinkSync|renameSync|copyFileSync|appendFileSync)/u,
  );
  assert.doesNotMatch(scriptText, /\b(?:execFile|spawn|exec)\s*\(/u);
  assert.doesNotMatch(scriptText, /\beval\s*\(/u);
  assert.match(scriptText, /function isDirectExecution\(\)/u);
  assert.match(scriptText, /realpathSync\.native\(SCRIPT_PATH\)/u);
  assert.equal(DEFAULT_OUTPUT_DIRECTORY.endsWith('reverse-e159-trade-enchant-preview-contract'), true);
  assert.equal(TEST_RELATIVE_PATH.endsWith('.test.js'), true);

  const testText = fs.readFileSync(testPath, 'utf8');
  assert.doesNotMatch(
    testText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
});
