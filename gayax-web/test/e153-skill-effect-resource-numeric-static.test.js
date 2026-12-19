import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ACCESSOR_SPECS,
  ARTIFACT_NAMES,
  ART_SAMPLE_SPECS,
  ART_SUBSET_SPECS,
  CONSTANT_SPECS,
  CONTENT_ARTIFACT_NAMES,
  CORRECTIONS,
  DISPATCH_TABLE_SPECS,
  FIXED_TIMESTAMP,
  FUNCTION_SPECS,
  INPUT_SPECS,
  ISSUE,
  OUTPUT_DIRECTORY,
  OUTPUT_DIRECTORY_RELATIVE,
  PASSIVE_ATTRIBUTE_MAP,
  PASSIVE_RESOURCE_OFFSETS,
  READONLY_BOUNDARY,
  RELATED_ROUTES,
  REPORT_RELATIVE,
  REQUIRED_FUNCTION_CALLS,
  RESIDUALS,
  ROUND_DATE,
  ROUND_INDEX,
  ROUTE_PROPOSALS,
  SCRIPT_RELATIVE,
  STATUS,
  TEST_RELATIVE,
  WORK_ITEM,
  WRAPPER_CALLER_SPECS,
  artTableOffset,
  assertAllAssertionsPassed,
  commonArtAmount,
  countLines,
  ddAbsTableOffset,
  ddCounterResistTableOffset,
  expectedArtRow,
  interpolateArtAmount,
  modelBurnHateHalf,
  modelBurnResource,
  modelDdCounterResist,
  modelDepassiveHp,
  modelGeneralDotpoint,
  modelGeneralHitpoint,
  modelGeneralNonrandom,
  modelGeneralRandom,
  modelHostileMemory,
  modelHpdrainLeech,
  modelHpdrainSelfHeal,
  modelPassiveAttribute,
  modelPassiveHp,
  modelPassiveStrength,
  modelResistDiceRoll,
  modelResistance,
  modelStandardHate,
  parseCliArgs,
  parseElf32,
  passiveSlotAddresses,
  readArtTable,
  runCli,
  runSkillEffectResourceNumericStaticModels,
  sha256,
  skillBonusTableOffset,
  stableJson,
  statsBonusTableOffset,
  strengthModTableOffset,
  strengthTableOffset,
  verifySkillEffectResourceNumericStaticEvidence,
  verifySkillEffectResourceNumericStaticOutputArtifacts,
  writeSkillEffectResourceNumericStaticArtifacts,
} from '../scripts/verify-e153-skill-effect-resource-numeric-static.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e153-skill-effect-resource-numeric-static.mjs',
);
const testPath = path.join(
  webRoot,
  'test',
  'e153-skill-effect-resource-numeric-static.test.js',
);

const expectedAreaCounts = Object.freeze({
  'art.census': 10,
  'art.sample': 12,
  'art.schema': 5,
  'art.subset': 5,
  callgraph: 26,
  dependency: 19,
  'elf.anchor': 17,
  'elf.constant': 15,
  'elf.header': 6,
  'elf.program-header': 2,
  'elf.section': 7,
  'elf.span': 47,
  'frozen.summary': 6,
  'model.behavior': 4,
  'model.numeric': 30,
  'model.passive': 6,
  'table.dispatch': 28,
  'table.passive-e99': 23,
});

function inputPath(spec) {
  return spec.absolutePath
    ?? path.join(repoRoot, ...spec.logicalPath.split('/'));
}

function inputBuffer(id) {
  const spec = INPUT_SPECS.find((entry) => entry.id === id);
  assert.ok(spec, `missing INPUT_SPECS entry ${id}`);
  return fs.readFileSync(inputPath(spec));
}

function directoryHashes(directory) {
  return Object.fromEntries(
    fs.readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((entry) => [
        entry.name,
        sha256(fs.readFileSync(path.join(directory, entry.name))),
      ]),
  );
}

function inputHashes() {
  return Object.fromEntries(
    INPUT_SPECS.map((spec) => [spec.id, sha256(fs.readFileSync(inputPath(spec)))]),
  );
}

function copyDirectory(source, target) {
  fs.cpSync(source, target, { recursive: true, errorOnExist: true });
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function createDirectoryLink(target, linkPath) {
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
let baselineModels;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e153-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineEvidence = verifySkillEffectResourceNumericStaticEvidence();
  baselineModels = runSkillEffectResourceNumericStaticModels();
  baselineWritten = writeSkillEffectResourceNumericStaticArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E153 固定身份、18 冻结输入与 268 断言 census', () => {
  assert.equal(WORK_ITEM, 'E153');
  assert.equal(ISSUE, 127);
  assert.equal(ROUND_INDEX, 128);
  assert.equal(ROUND_DATE, '2026-12-19');
  assert.equal(FIXED_TIMESTAMP, '2026-12-19T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e153-skill-effect-resource-numeric-static.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e153-skill-effect-resource-numeric-static.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-128-RR-11-E153-技能效果分派伤害治疗与HP-MP-SP资源静态闭环.md',
  );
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
  assert.equal(INPUT_SPECS.length, 18);
  assert.deepEqual(INPUT_SPECS.map((spec) => spec.id), [
    'zoned',
    'art_frm',
    'art_myd',
    'e99_script',
    'e99_evidence',
    'e99_report',
    'e109_script',
    'e109_evidence',
    'e109_report',
    'e120_script',
    'e120_evidence',
    'e120_report',
    'e125_script',
    'e125_evidence',
    'e125_report',
    'e128_script',
    'e128_evidence',
    'e128_report',
  ]);
  assert.equal(INPUT_SPECS[0].logicalPath, 'server/home/game/newworld/zoned/zoned');
  assert.equal(INPUT_SPECS[0].bytes, 3_380_823);
  assert.equal(INPUT_SPECS[0].lines, 10_243);
  assert.equal(
    INPUT_SPECS[0].sha256,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  );
  assert.equal(
    INPUT_SPECS[1].logicalPath,
    'gayax-web/imports/gayax-combat-art/source/Art.frm',
  );
  assert.equal(
    INPUT_SPECS[2].logicalPath,
    'gayax-web/imports/gayax-combat-art/source/Art.MYD',
  );
  assert.equal(
    INPUT_SPECS[17].logicalPath,
    'Gayax逆向知识库/06-分析轮次/2026-12-18-82-RR-11-E128-伤害回写HP死亡尸体重生与技能资源扣除静态闭环.md',
  );
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.id)).size, 18);
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size, 18);

  assert.equal(FUNCTION_SPECS.length, 46);
  assert.equal(CONSTANT_SPECS.length, 14);
  assert.equal(ACCESSOR_SPECS.length, 7);
  assert.equal(DISPATCH_TABLE_SPECS.length, 5);
  assert.equal(ART_SUBSET_SPECS.length, 5);
  assert.equal(ART_SAMPLE_SPECS.length, 12);
  assert.equal(WRAPPER_CALLER_SPECS.length, 5);
  assert.equal(REQUIRED_FUNCTION_CALLS.length, 16);
  assert.equal(CORRECTIONS.length, 14);
  assert.equal(RESIDUALS.length, 12);
  assert.equal(ROUTE_PROPOSALS.length, 5);
  assert.deepEqual(RELATED_ROUTES, ['RR-09-U04', 'RR-09-U06']);
  assert.deepEqual(
    ROUTE_PROPOSALS.map((entry) => [entry.route, entry.from, entry.to]),
    [
      ['RR-10-U04', 'B-partial', 'B-partial'],
      ['RR-10-U05', 'B-partial', 'B-partial'],
      ['RR-10-U06', 'B-partial', 'B-partial'],
      ['RR-11-U05', 'B-partial', 'B-partial'],
      ['RR-16-U04', 'B-partial', 'B-partial'],
    ],
  );
  assert.deepEqual(
    RESIDUALS.map((entry) => entry.id),
    Array.from({ length: 12 }, (_, index) => `E153-R${String(index + 1).padStart(2, '0')}`),
  );
  assert.ok(RESIDUALS.every(
    (entry) => entry.status === 'open' && entry.staticOnly === true && entry.runtimeClaim === false,
  ));

  assert.equal(baselineEvidence.status, 'static-and-model-verified');
  assert.equal(baselineEvidence.staticOnly, true);
  assert.equal(baselineEvidence.runtimeClaim, false);
  assert.equal(baselineEvidence.inputs.count, 18);
  assert.equal(baselineEvidence.inputs.exactIdentities.length, 18);
  assert.deepEqual(
    baselineEvidence.frozenSummaries.e99,
    {
      total: 1547,
      passed: 1547,
      failed: 0,
      failedChecks: [],
      byCategory: baselineEvidence.frozenSummaries.e99.byCategory,
    },
  );
  assert.equal(baselineEvidence.frozenSummaries.e109.total, 1064);
  assert.equal(baselineEvidence.frozenSummaries.e109.passed, 1064);
  assert.equal(baselineEvidence.frozenSummaries.e120.assertionCount, 308);
  assert.equal(baselineEvidence.frozenSummaries.e125.assertionCount, 183);
  assert.equal(baselineEvidence.frozenSummaries.e128.assertionCount, 275);

  assert.equal(baselineEvidence.verification.assertionsCount, 268);
  assert.equal(baselineEvidence.verification.staticAssertions, 228);
  assert.equal(baselineEvidence.verification.modelAssertions, 40);
  assert.equal(baselineEvidence.verification.passedAssertions, 268);
  assert.equal(baselineEvidence.verification.failedAssertions, 0);
  assert.equal(baselineEvidence.verification.uniqueAssertionIds, 268);
  assert.deepEqual(baselineEvidence.verification.failedAssertionIds, []);
  assert.deepEqual(baselineEvidence.verification.areas, expectedAreaCounts);
  assertAllAssertionsPassed(baselineEvidence.verification.assertions);
  assert.throws(
    () => assertAllAssertionsPassed([{ id: 'synthetic.failure', pass: false }]),
    /assertion gate failed: synthetic\.failure/u,
  );
});

test('Art 全表、五类子集、12 个样本与异常口径可复算', () => {
  const frmBuffer = inputBuffer('art_frm');
  const mydBuffer = inputBuffer('art_myd');
  const zonedBuffer = inputBuffer('zoned');
  const elf = parseElf32(zonedBuffer);
  const table = readArtTable(frmBuffer, mydBuffer);

  assert.equal(table.frmVersion, 9);
  assert.equal(table.mysqlVersionId, 50015);
  assert.equal(table.ioSize, 4096);
  assert.equal(table.recordLength, 624);
  assert.equal(table.columns.length, 162);
  assert.equal(table.physicalRowCount, 3889);
  assert.equal(table.rows.length, 3889);
  assert.equal(table.columns[0].name, 'ArtID');
  assert.equal(table.columns[0].dataOffset, 1);
  assert.equal(
    table.columns.at(-1).dataOffset + table.columns.at(-1).recordWidth,
    624,
  );
  assert.equal(mydBuffer.length, table.physicalRowCount * table.recordLength);
  assert.equal(frmBuffer.length, 16_831);

  const art = baselineEvidence.staticEvidence.art;
  const census = art.census;
  assert.equal(art.schema.frmVersion, 9);
  assert.equal(art.schema.mysqlVersionId, 50015);
  assert.equal(art.schema.ioSize, 4096);
  assert.equal(art.schema.recordLength, 624);
  assert.equal(art.schema.columnCount, 162);
  assert.equal(art.schema.physicalRowCount, 3889);
  assert.equal(census.physicalRowCount, 3889);
  assert.equal(census.activeRows, 3889);
  assert.deepEqual(census.stateCounts, { fd: 2155, ff: 1734 });
  assert.equal(census.uniqueArtIdCountIncludingZero, 3889);
  assert.equal(census.uniqueNonzeroArtIdCount, 3888);
  assert.deepEqual(census.zeroArtId, {
    rowIndex: 984,
    rawState: 'fd',
    style: 0,
  });
  assert.deepEqual(census.styleCounts, {
    0: 99,
    1: 3055,
    2: 595,
    4: 10,
    5: 130,
  });
  assert.equal(census.nonzeroEffectSlotCount, 6045);
  assert.equal(census.uniqueEffectCount, 111);
  assert.equal(census.effectMinimum, 1);
  assert.equal(census.effectMaximum, 156);
  assert.deepEqual(census.directMissingInArt, [30, 71]);
  assert.deepEqual(census.zeroEffectNonzeroMin, [
    { artId: 6261, mins: [-25, 0, 0, 0] },
    { artId: 6262, mins: [-20, 0, 0, 0] },
    { artId: 6263, mins: [-25, 0, 0, 0] },
  ]);
  assert.equal(census.zeroEffectRows.length, 212);
  assert.equal(
    sha256(JSON.stringify(census.zeroEffectRows)),
    '5ebe31c606cae9fa05332eac667b0547205d9fd0d9029d9b881039ed56fd1cd3',
  );
  for (const artId of [6261, 6262, 6263, 6264, 6265, 6266, 6267, 6268, 6269, 6270]) {
    assert.equal(census.zeroEffectRows.includes(artId), true, `all-zero ${artId}`);
  }
  assert.deepEqual(census.styleFiveAllZero, [
    6261, 6262, 6263, 6264, 6265, 6266, 6267, 6268, 6269, 6270,
  ]);
  assert.deepEqual(census.recognizedPassiveEffects, [
    129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140,
    141, 142, 143, 144, 146, 147, 148, 152, 155,
  ]);
  assert.equal(census.recognizedPassiveRowCount, 109);
  assert.equal(census.recognizedPassiveHasZeroEffectId, false);
  assert.equal(census.recognizedPassiveHasZeroArtId, false);
  assert.deepEqual(census.defaultPassiveEffects, [145, 149, 150, 151, 153, 154]);
  assert.deepEqual(census.defaultPassiveCounts, {
    145: 10,
    149: 5,
    150: 1,
    151: 10,
    153: 10,
    154: 10,
  });
  assert.equal(census.styleFiveNonzeroUnrecognized.length, 11);
  assert.deepEqual(
    census.styleFiveNonzeroUnrecognized.map((entry) => entry.artId),
    [3270, 2701, 2702, 2703, 2704, 2705, 2706, 2707, 2708, 2709, 2710],
  );
  assert.equal(
    census.styleFiveNonzeroUnrecognized.find((entry) => entry.artId === 2701).buffId,
    70,
  );
  assert.equal(
    census.styleFiveNonzeroUnrecognized.find((entry) => entry.artId === 3270).effects[0],
    149,
  );
  assert.deepEqual(
    census.relevantColumns.map((entry) => [entry.name, entry.dataOffset, entry.recordWidth]),
    [
      ['ArtID', 1, 4],
      ['effect1', 30, 4],
      ['effect1_min', 34, 4],
      ['effect1_max', 38, 4],
      ['effect1_radius', 42, 2],
      ['effect2', 44, 4],
      ['effect3', 58, 4],
      ['effect4', 72, 4],
      ['vs_resist', 111, 1],
      ['buff_id', 113, 4],
      ['style', 603, 1],
      ['effect1_time', 585, 4],
      ['effected_num', 620, 2],
      ['effected_deg', 623, 1],
    ],
  );

  assert.equal(census.subsets.length, ART_SUBSET_SPECS.length);
  const expectedSubsets = [
    ['any-slot-1-150', 3677, { fd: 2028, ff: 1649 }, 'afab1d755cdb5c02cd32f04dabb883188120b3aef050d652279b8ae0019e030f'],
    ['any-slot-2-156', 3304, { fd: 1749, ff: 1555 }, 'a292b8b9e7c141e43126edbf9b931600a064c5740a2a9de99a4d1c4c7ff17c26'],
    ['any-slot-129-155', 145, { fd: 9, ff: 136 }, '3508d2207455822e77180fb51abde86d89db250cc0a41d584210936a5ac156e9'],
    ['recognized-passive-21', 109, { fd: 4, ff: 105 }, '1ef3a7d9e6c447e13d5fbeea9d72c2664ca988e623c4236543872abe64c514f6'],
    ['proc-117-122', 456, { fd: 3, ff: 453 }, '75189b0cd18d2d130a86e37d745ad8bc45741b7da457a9bc11eb1450058292e1'],
  ];
  for (const [index, expected] of expectedSubsets.entries()) {
    const subset = census.subsets[index];
    assert.equal(subset.id, expected[0]);
    assert.equal(subset.actualRows, expected[1]);
    assert.deepEqual(subset.actualStateCounts, expected[2]);
    assert.equal(subset.actualArtIdListSha256, expected[3]);
    assert.equal(subset.expectedRows, expected[1]);
  }
  assert.equal(
    new Set(census.subsets.map((entry) => entry.actualArtIdListSha256)).size,
    5,
  );

  assert.equal(art.samples.length, 12);
  assert.deepEqual(art.samples.map((entry) => entry.observed.artId), [
    20001, 20201, 20251, 20301, 20351, 20401,
    50018, 50031, 3251, 6231, 6261, 2701,
  ]);
  assert.ok(art.samples.every((entry) => entry.matched === true));
  assert.deepEqual(
    art.samples.map((entry) => [entry.observed.artId, entry.observed.rowIndex, entry.observed.rawState]),
    [
      [20001, 2828, 0xff],
      [20201, 3028, 0xff],
      [20251, 3078, 0xff],
      [20301, 3128, 0xff],
      [20351, 3178, 0xff],
      [20401, 3228, 0xff],
      [50018, 3832, 0xfd],
      [50031, 3886, 0xff],
      [3251, 3516, 0xff],
      [6231, 3843, 0xff],
      [6261, 3873, 0xff],
      [2701, 3799, 0xff],
    ],
  );
  assert.equal(
    census.stateCounts.fd + census.stateCounts.ff,
    census.physicalRowCount,
  );
  assert.equal(elf.sections.length, 29);
});

test('五张分派表 514 项、196 handler、E99 21 项与 46 函数 span 对齐', () => {
  const zonedBuffer = inputBuffer('zoned');
  const elf = parseElf32(zonedBuffer);
  const elfBase = 0x08048000;
  const staticEvidence = baselineEvidence.staticEvidence;
  const dispatch = staticEvidence.dispatch;

  assert.equal(elf.header.magic, '7f454c46');
  assert.equal(elf.header.class, 1);
  assert.equal(elf.header.data, 1);
  assert.equal(elf.header.machine, 3);
  assert.equal(elf.header.sectionHeaderCount, 29);
  assert.equal(elf.header.programHeaderCount, 6);
  assert.equal(staticEvidence.elf.sections.length, 29);
  assert.deepEqual(
    baselineEvidence.verification.assertions
      .filter((entry) => entry.area === 'elf.section')
      .map((entry) => entry.id),
    [
      'section.text',
      'section.rodata',
      'section.data',
      'section.bss',
      'section.shstrtab',
      'section.symtab',
      'section.strtab',
    ],
  );
  for (const name of ['.text', '.rodata', '.data', '.bss', '.shstrtab', '.symtab', '.strtab']) {
    assert.ok(staticEvidence.elf.sections.some((section) => section.name === name), name);
  }
  assert.equal(staticEvidence.spans.length, 46);
  assert.ok(staticEvidence.spans.every((span) => span.matched === true));
  assert.equal(staticEvidence.constants.length, 14);
  assert.ok(staticEvidence.constants.every((entry) => entry.matched === true));
  assert.equal(staticEvidence.anchors.defaults.length, 5);
  assert.equal(staticEvidence.anchors.wrapperPrefixes.length, 5);
  assert.equal(staticEvidence.anchors.accessors.length, 7);
  assert.ok(staticEvidence.anchors.defaults.every((entry) => entry.matched === true));
  assert.ok(staticEvidence.anchors.wrapperPrefixes.every((entry) => entry.matched === true));
  assert.ok(staticEvidence.anchors.accessors.every((entry) => entry.matched === true));

  let totalEntries = 0;
  let totalDefault = 0;
  let totalNonDefault = 0;
  for (const spec of DISPATCH_TABLE_SPECS) {
    const table = dispatch[spec.id];
    assert.equal(table.rows.length, spec.entries, spec.id);
    assert.equal(table.actualRawSha256, spec.rawSha256, spec.id);
    assert.equal(table.defaultCountActual, spec.defaultCount, spec.id);
    assert.equal(table.nonDefaultCountActual, spec.nonDefaultCount, spec.id);
    assert.equal(table.uniqueTargetCountActual, spec.uniqueTargets, spec.id);
    assert.equal(table.uniqueHandlerCountActual, spec.uniqueHandlers, spec.id);
    assert.equal(table.unresolvedCount, 0, spec.id);
    totalEntries += table.rows.length;
    totalDefault += table.defaultCountActual;
    totalNonDefault += table.nonDefaultCountActual;

    const wrapperAddress = Number.parseInt(spec.wrapperAddress, 16);
    const wrapperSymbol = elf.functionSymbols.find(
      (symbol) => symbol.address === wrapperAddress,
    );
    assert.ok(wrapperSymbol, `${spec.id} wrapper symbol`);
    assert.equal(wrapperSymbol.name, spec.wrapperName);
    assert.equal(
      zonedBuffer
        .subarray(wrapperAddress - elfBase, wrapperAddress - elfBase + 18)
        .toString('hex'),
      spec.wrapperPrefix,
    );
    const defaultAddress = Number.parseInt(spec.defaultAddress, 16);
    assert.equal(
      zonedBuffer
        .subarray(defaultAddress - elfBase, defaultAddress - elfBase + 2)
        .toString('hex'),
      'c9c3',
    );

    for (const [index, row] of table.rows.entries()) {
      assert.equal(row.effect, spec.firstEffect + index, `${spec.id} row ${index}`);
      if (row.isDefault) {
        assert.equal(row.entry, spec.defaultAddress);
        assert.equal(row.target, null);
        assert.equal(row.targetName, null);
        assert.equal(row.resolved, true);
      } else {
        const entry = Number.parseInt(row.entry, 16);
        const target = Number.parseInt(row.target, 16);
        assert.ok(entry > wrapperAddress);
        assert.ok(entry < wrapperAddress + wrapperSymbol.stSize);
        assert.ok(row.callOffset >= 0 && row.callOffset < 160);
        assert.equal(row.resolved, true);
        assert.equal(row.targetName.startsWith(spec.handlerPrefix), true);
        const symbol = elf.functionSymbols.find(
          (candidate) => candidate.address === target,
        );
        assert.ok(symbol, `${spec.id}/${row.effect} target symbol`);
        assert.equal(symbol.name, row.targetName);
        assert.equal(symbol.stSize, row.targetSize);
        const callSite = Number.parseInt(row.callSite, 16);
        assert.equal(callSite, entry + row.callOffset);
        const callBytes = zonedBuffer.subarray(
          callSite - elfBase,
          callSite - elfBase + 5,
        );
        assert.equal(callBytes.toString('hex'), row.callBytesHex);
        assert.equal(callBytes[0], 0xe8);
        assert.equal(callSite + 5 + callBytes.readInt32LE(1), target);
      }
    }
  }
  assert.equal(totalEntries, 514);
  assert.equal(totalDefault, 318);
  assert.equal(totalNonDefault, 196);

  const e99 = JSON.parse(inputBuffer('e99_evidence').toString('utf8'));
  const frozenHandlers = new Map(
    e99.binaryEvidence.server.passiveContract.handlers.map(
      (handler) => [handler.effect, handler],
    ),
  );
  const passiveRows = dispatch.passive.rows.filter((row) => !row.isDefault);
  assert.equal(passiveRows.length, 21);
  assert.equal(frozenHandlers.size, 21);
  for (const row of passiveRows) {
    const frozen = frozenHandlers.get(row.effect);
    assert.ok(frozen, `E99 handler ${row.effect}`);
    assert.equal(row.targetName, frozen.symbol);
    assert.equal(Number.parseInt(row.target, 16), Number.parseInt(frozen.entry, 16));
    assert.equal(row.targetSize, frozen.size);
    assert.equal(row.targetSha256, frozen.sha256);
    assert.notEqual(row.entry, row.target);
  }
  assert.equal(staticEvidence.passiveE99.comparison.length, 21);
  assert.ok(staticEvidence.passiveE99.comparison.every((entry) => entry.matched));
  assert.deepEqual(
    staticEvidence.passiveE99.comparison[0],
    {
      effect: 129,
      symbol: 'do_passive_effect_strength',
      entry: '0810f544',
      stubEntry: '081116ec',
      size: 574,
      sha256: '953eed8cc032cbd82ba4aa964a6c70be83382afe9417d5392d9447bc8b05acf1',
      e99ActorOffset: '0x00000074',
      e99Semantic: 'strength accumulator',
      matched: true,
    },
  );
  assert.equal(staticEvidence.passiveE99.slotGeometry.maximum, 30);
  assert.equal(staticEvidence.passiveE99.slotGeometry.artIdBaseOffset, 'actor+0xe90');
  assert.equal(staticEvidence.passiveE99.slotGeometry.amountBaseOffset, 'actor+0xe9c');

  assert.equal(Object.keys(staticEvidence.callGraph.byFunction).length, 46);
  assert.equal(staticEvidence.callGraph.wrapperCallers.do_direct_effect.length, 2);
  assert.deepEqual(
    staticEvidence.callGraph.wrapperCallers.do_direct_effect.map(
      (entry) => [entry.site, entry.callerName],
    ),
    [['080a024e', 'cast_art'], ['08113d01', 'do_event_effect']],
  );
  assert.equal(staticEvidence.callGraph.requiredFunctionCalls.length, 16);
  assert.ok(
    staticEvidence.callGraph.requiredFunctionCalls.every(
      (entry) => entry.missing.length === 0 && entry.matched === true,
    ),
  );
  assert.deepEqual(
    WRAPPER_CALLER_SPECS.map((spec) => spec.wrapper),
    [
      'do_direct_effect',
      'do_buff_effect',
      'do_passive_effect',
      'do_debuff_effect',
      'do_depassive_effect',
    ],
  );
});

test('抵抗公式、通用 helper、七个 accessor 与 f32/双截断黄金案例', () => {
  const models = baselineModels;
  assert.deepEqual(models, baselineEvidence.modelEvidence);
  assert.equal(models.resistanceGoldens.length, 6);
  assert.ok(models.resistanceGoldens.every((entry) => entry.matched === true));
  assert.deepEqual(
    models.resistanceGoldens.map((entry) => [
      entry.id,
      entry.expectedSuccess,
      entry.expectedFailure,
    ]),
    [
      ['r0-amount40-d20-b20', 31, 3],
      ['r100-amount40-d20-b20', 16, 1],
      ['r2-amount40-d19-b200', 298, 119],
      ['r0-amount40-d19-b200', 304, 121],
      ['r5-negative', -3, -2],
      ['r0-negative', -3, -2],
    ],
  );
  for (const golden of models.resistanceGoldens) {
    const success = modelResistance({
      ...golden.inputs,
      casterRollGate: 94,
      roll: 99,
    });
    const failure = modelResistance({
      ...golden.inputs,
      casterRollGate: 94,
      roll: 100,
    });
    assert.equal(success.result, golden.expectedSuccess, golden.id);
    assert.equal(success.outFlag, 1, golden.id);
    assert.equal(failure.result, golden.expectedFailure, golden.id);
    assert.equal(failure.outFlag, 0, golden.id);
    assert.deepEqual(success, golden.success, `${golden.id} success`);
    assert.deepEqual(failure, golden.failure, `${golden.id} failure`);
  }
  assert.equal(models.resistanceGoldens[0].success.t, 320);
  assert.equal(models.resistanceGoldens[0].success.baseBeforeSuccess, 3.1999998092651367);
  assert.equal(models.resistanceGoldens[0].success.baseAfterSuccess, 31.999998092651367);
  assert.equal(models.resistanceGoldens[1].success.baseAfterSuccess, 16);
  assert.equal(models.resistanceGoldens[2].success.result, 298);
  assert.equal(models.resistanceGoldens[2].failure.result, 119);
  assert.equal(models.resistanceGoldens[3].success.result, 304);
  assert.equal(models.resistanceGoldens[4].success.rawDamage, -3.0028821873664855);

  assert.deepEqual(
    models.gateCases.map((entry) => [entry.gate, entry.roll, entry.success, entry.outFlag]),
    [
      [94, 99, true, 1],
      [94, 100, false, 0],
      [95, 100, true, 1],
      [-5, 1, false, 0],
    ],
  );
  assert.ok(models.gateCases.every((entry) => entry.matched === true));
  assert.equal(commonArtAmount({ objectAmount: -7, spawnSkill: 99 }), 0);
  assert.equal(commonArtAmount({ objectAmount: null, spawnSkill: 42 }), 42);
  assert.equal(expectedArtRow({ amount: 10, casterLevel: 50 }), 75);
  assert.equal(
    interpolateArtAmount({ amount: 5, artLevel: 2, min: -25, max: 10 }),
    80,
  );
  assert.equal(
    modelGeneralDotpoint({ tableValue: 100, interpolated: 500, stat: 40 }),
    1,
  );
  assert.equal(
    modelGeneralHitpoint({ tableValue: 100, stat: 40 }),
    0,
  );
  assert.equal(
    modelGeneralRandom({
      interpolated: 500,
      stat: 40,
      resistDice: 35,
      victimMultiplier: 10,
    }),
    1390,
  );
  assert.equal(
    modelGeneralRandom({
      interpolated: 500,
      stat: 40,
      resistDice: 35,
      victimMultiplier: 0.25,
    }),
    34,
  );
  assert.equal(
    modelGeneralNonrandom({ interpolated: 500, stat: 40 }),
    199,
  );
  assert.equal(modelResistDiceRoll({ amount: 40, resistDice: 20 }), 15);
  assert.equal(modelDdCounterResist({ tableValue: 150, artMin: -25 }), -37);
  assert.equal(modelStandardHate(100), 400);
  assert.equal(modelStandardHate(25), 50);
  assert.equal(models.directFormulaGoldens.length, 13);
  assert.ok(models.directFormulaGoldens.every((entry) => entry.matched === true));

  assert.equal(artTableOffset(3, 258), 4076);
  assert.equal(statsBonusTableOffset(3, 258), 32524);
  assert.equal(skillBonusTableOffset(7, 34), 1348);
  assert.equal(ddAbsTableOffset(2, 300), 8200);
  assert.deepEqual(
    {
      clampLow: ddCounterResistTableOffset(0),
      clampHigh: ddCounterResistTableOffset(201),
      level200: ddCounterResistTableOffset(200),
    },
    { clampLow: 4, clampHigh: 1596, level200: 1596 },
  );
  assert.deepEqual(
    {
      clampLow: strengthTableOffset(2, 0),
      clampHigh: strengthTableOffset(2, 103),
    },
    { clampLow: 8, clampHigh: 3176 },
  );
  assert.deepEqual(
    {
      level3: strengthModTableOffset(2, 3),
      clampHigh: strengthModTableOffset(2, 9),
    },
    { level3: 80, clampHigh: 80 },
  );
  assert.equal(skillBonusTableOffset(7, 34), skillBonusTableOffset(7, 33));
  assert.equal(skillBonusTableOffset(7, -5), skillBonusTableOffset(7, 0));
  assert.equal(ddCounterResistTableOffset(201), ddCounterResistTableOffset(200));
  assert.equal(strengthTableOffset(2, 103), strengthTableOffset(2, 100));
  assert.equal(strengthModTableOffset(2, 9), strengthModTableOffset(2, 3));
  assert.equal(models.accessorGoldens.length, 7);
  assert.ok(models.accessorGoldens.every((entry) => entry.matched === true));
  assert.throws(
    () => modelResistance({
      amount: 1.5,
      resistDice: 20,
      ddAbsValue: 20,
      resistMod: 0,
      casterSuccessBonus: 0,
      casterDamageBonusPct: 0,
      victimDamageMultiplier: 1,
      roll: 1,
      casterRollGate: 1,
    }),
    /amount必须是安全整数/u,
  );
});

test('行为方向、资源扣除、被动属性与 HP/STR 通知链模型', () => {
  const behavior = baselineModels.behaviorFixtures;
  const passive = baselineModels.passiveFixtures;
  const expectations = baselineModels.passiveModelExpectations;

  assert.deepEqual(behavior.burnMana, {
    update: {
      resource: 'mp',
      changed: true,
      currentAfter: 64,
      clampedLow: false,
      clampedHigh: false,
      notified: false,
    },
    hate: 200,
    hostileMemory: true,
  });
  assert.equal(100 - 36, 64);
  assert.equal(modelBurnHateHalf(modelStandardHate(100)), 200);
  assert.equal(modelHostileMemory({ mode: 1, victimRawKind: 4 }), true);
  assert.equal(modelHostileMemory({ mode: 1, victimRawKind: 0x18 }), true);
  assert.equal(modelHostileMemory({ mode: 1, victimRawKind: 2 }), false);
  assert.equal(modelHostileMemory({ mode: 0, victimRawKind: 4 }), false);
  assert.deepEqual(
    modelBurnResource({
      resource: 'sp',
      current: 30,
      max: 100,
      delta: -38,
      rawKind: 2,
      notify: 1,
    }),
    {
      resource: 'sp',
      changed: true,
      currentAfter: 0,
      clampedLow: true,
      clampedHigh: false,
      notified: true,
    },
  );
  assert.equal(
    modelBurnResource({
      resource: 'mp',
      current: 100,
      max: 100,
      delta: 0,
      rawKind: 2,
      notify: 1,
    }).notified,
    false,
  );
  assert.equal(
    modelBurnResource({
      resource: 'mp',
      current: 100,
      max: 120,
      delta: 40,
      rawKind: 4,
      notify: 1,
    }).currentAfter,
    120,
  );
  assert.deepEqual(behavior.hpdrain, {
    gate: { negativeContinues: true, zeroStops: false },
    leech: 99,
    selfHeal: 1000,
    resistanceOutFlagRead: false,
  });
  assert.equal(modelHpdrainLeech({ skillBonus: 25, reference: 400 }), 99);
  assert.equal(modelHpdrainSelfHeal({ currentHp: 950, maxHp: 1000, leech: 99 }), 1000);
  assert.equal(modelHpdrainSelfHeal({ currentHp: 500, maxHp: 1000, leech: 99 }), 599);
  assert.deepEqual(behavior.eventBranchContract, {
    healdmgUsesOutFlagToSelectEventWord: true,
    eventWords: [0x10, 0x07],
    procHealDrainPropagateOutFlag: true,
  });
  assert.equal(behavior.resistDiceRoll, 15);

  assert.deepEqual(passive.slotAddresses, {
    record: 0x2230,
    artId: 0x2230,
    effect: 0x2234,
    amount: 0x223c,
  });
  assert.deepEqual(expectations.slotAddresses, passive.slotAddresses);
  assert.deepEqual(passive.slotAddressesEffect3, {
    record: 0x2230,
    artId: 0x2230,
    effect: 0x223a,
    amount: 0x2248,
  });
  assert.deepEqual(expectations.slotAddressesEffect3, passive.slotAddressesEffect3);
  assert.deepEqual(passiveSlotAddresses(0x1000, 0, 0), {
    record: 0x1e90,
    artId: 0x1e90,
    effect: 0x1e94,
    amount: 0x1e9c,
  });
  assert.deepEqual(passiveSlotAddresses(0x1000, 0, 3), {
    record: 0x1e90,
    artId: 0x1e90,
    effect: 0x1e9a,
    amount: 0x1ea8,
  });
  for (const passiveSlot of [0, 1, 4, 29]) {
    for (const effectIndex of [0, 1, 2, 3]) {
      const record = 0x1000 + 0xe90 + passiveSlot * 0x20;
      assert.deepEqual(passiveSlotAddresses(0x1000, passiveSlot, effectIndex), {
        record,
        artId: record,
        effect: record + 4 + effectIndex * 2,
        amount: record + 0xc + effectIndex * 4,
      });
    }
  }
  assert.throws(
    () => passiveSlotAddresses(0x1000, -1),
    /slotIndex 必须在 0\.\.29/u,
  );
  assert.throws(
    () => passiveSlotAddresses(0x1000, 30),
    /slotIndex 必须在 0\.\.29/u,
  );
  assert.throws(
    () => passiveSlotAddresses(0x1000, 0, -1),
    /effectIndex 必须在 0\.\.3/u,
  );
  assert.throws(
    () => passiveSlotAddresses(0x1000, 0, 4),
    /effectIndex 必须在 0\.\.3/u,
  );

  assert.deepEqual(
    PASSIVE_ATTRIBUTE_MAP.map((entry) => [
      entry.effect,
      entry.family,
      entry.rawOffset,
      entry.derivedOffset,
    ]),
    [
      [129, 'strength', 0x74, 0x4c],
      [130, 'dexterity', 0x80, 0x58],
      [131, 'vitality', 0x78, 0x50],
      [132, 'mental', 0x84, 0x5c],
      [133, 'charisma', 0x7c, 0x54],
      [134, 'fire', 0x88, 0x60],
      [135, 'water', 0x8c, 0x64],
      [136, 'wind', 0x90, 0x68],
      [137, 'earth', 0x94, 0x6c],
      [138, 'spirit', 0x98, 0x70],
    ],
  );
  assert.equal(new Set(PASSIVE_ATTRIBUTE_MAP.map((entry) => entry.rawOffset)).size, 10);
  assert.equal(new Set(PASSIVE_ATTRIBUTE_MAP.map((entry) => entry.derivedOffset)).size, 10);
  assert.deepEqual(passive.attributePassiveHighClamp, {
    effect: 129,
    family: 'strength',
    rawOffset: 0x74,
    derivedOffset: 0x4c,
    rawAfter: 264,
    derivedAfter: 255,
  });
  assert.deepEqual(passive.attributeDepassiveLowClamp, {
    effect: 133,
    family: 'charisma',
    rawOffset: 0x7c,
    derivedOffset: 0x54,
    rawAfter: -5,
    derivedAfter: 0,
  });
  assert.throws(
    () => modelPassiveAttribute({ effect: 145, raw: 0, amount: 1, operation: 'passive' }),
    /unsupported passive attribute effect: 145/u,
  );

  assert.deepEqual(passive.passiveHpPlayerNotify.calls, [
    'spawn_adjust_cmaxhp',
    'spawn_set_dirty_hp',
  ]);
  assert.deepEqual(passive.passiveHpNonPlayer.calls, ['spawn_adjust_cmaxhp']);
  assert.equal(passive.passiveHpDeadGuard.applied, false);
  assert.equal(passive.passiveHpDeadGuard.reason, 'dead-flag-0x200');
  assert.equal(passive.passiveHpPlayerNotify.rawAfter, 1050);
  assert.equal(passive.passiveHpPlayerNotify.rawOffset, 0xb7c);
  assert.deepEqual(passive.passiveHpPlayerNotify, {
    applied: true,
    effectIndex: 0,
    passiveSlot: 4,
    recordOffset: 0xf10,
    effectOffset: 0xf14,
    amountOffset: 0xf1c,
    slotEffect: 139,
    slotAmount: 50,
    rawOffset: 0xb7c,
    rawAfter: 1050,
    calls: ['spawn_adjust_cmaxhp', 'spawn_set_dirty_hp'],
  });
  assert.deepEqual(passive.passiveHpNonPlayer, {
    applied: true,
    effectIndex: 1,
    passiveSlot: 5,
    recordOffset: 0xf30,
    effectOffset: 0xf36,
    amountOffset: 0xf40,
    slotEffect: 139,
    slotAmount: 50,
    rawOffset: 0xb7c,
    rawAfter: 1050,
    calls: ['spawn_adjust_cmaxhp'],
  });
  assert.deepEqual(
    modelPassiveHp({
      actorPresent: false,
      artPresent: true,
      effectIndex: 0,
      passiveSlot: 0,
      deadFlag: false,
      amount: 10,
      rawMaxHp: 1000,
      rawKind: 2,
      notifyFlag: 1,
    }),
    { applied: false, reason: 'null-actor-or-art', calls: [] },
  );
  assert.deepEqual(
    modelPassiveHp({
      actorPresent: true,
      artPresent: true,
      effectIndex: 0,
      passiveSlot: 0,
      deadFlag: false,
      amount: 0,
      rawMaxHp: 1000,
      rawKind: 2,
      notifyFlag: 1,
    }),
    { applied: false, reason: 'zero-amount', calls: [] },
  );
  assert.deepEqual(
    modelPassiveHp({
      actorPresent: true,
      artPresent: true,
      effectIndex: 4,
      passiveSlot: 0,
      deadFlag: false,
      amount: 10,
      rawMaxHp: 1000,
      rawKind: 2,
      notifyFlag: 1,
    }),
    { applied: false, reason: 'effect-index-or-passive-slot-out-of-range', calls: [] },
  );
  assert.deepEqual(
    modelPassiveHp({
      actorPresent: true,
      artPresent: true,
      effectIndex: 0,
      passiveSlot: 30,
      deadFlag: false,
      amount: 10,
      rawMaxHp: 1000,
      rawKind: 2,
      notifyFlag: 1,
    }),
    { applied: false, reason: 'effect-index-or-passive-slot-out-of-range', calls: [] },
  );
  assert.deepEqual(
    modelPassiveHp({
      actorPresent: true,
      artPresent: true,
      effectIndex: 3,
      passiveSlot: 29,
      deadFlag: false,
      amount: 10,
      rawMaxHp: 1000,
      rawKind: 4,
      notifyFlag: 1,
    }),
    {
      applied: true,
      effectIndex: 3,
      passiveSlot: 29,
      recordOffset: 0x1230,
      effectOffset: 0x123a,
      amountOffset: 0x1248,
      slotEffect: 139,
      slotAmount: 10,
      rawOffset: 0xb7c,
      rawAfter: 1010,
      calls: ['spawn_adjust_cmaxhp'],
    },
  );

  assert.deepEqual(passive.depassiveHpClamp, {
    applied: true,
    rawOffset: 2940,
    rawAfter: 0,
    calls: ['spawn_adjust_cmaxhp', 'spawn_set_dirty_hp'],
  });
  assert.deepEqual(
    modelDepassiveHp({
      actorPresent: false,
      deadFlag: false,
      amount: 10,
      rawMaxHp: 100,
    }),
    { applied: false, reason: 'null-actor', calls: [] },
  );
  assert.deepEqual(
    modelDepassiveHp({
      actorPresent: true,
      deadFlag: true,
      amount: 10,
      rawMaxHp: 100,
    }),
    { applied: false, reason: 'dead-flag-0x200', calls: [] },
  );
  assert.deepEqual(
    modelDepassiveHp({
      actorPresent: true,
      deadFlag: false,
      amount: 0,
      rawMaxHp: 100,
    }),
    { applied: false, reason: 'zero-amount', calls: [] },
  );

  assert.deepEqual(passive.passiveStrengthPlayerNotify, {
    applied: true,
    slotEffect: 129,
    slotAmount: 20,
    rawOffset: 0x74,
    derivedOffset: 0x4c,
    rawAfter: 264,
    derivedAfter: 255,
    calls: [
      'spawn_adjust_damage:1',
      'spawn_change_modspeed:1',
      'send_spawn_update_basicstat:1',
    ],
  });
  assert.deepEqual(passive.passiveStrengthNonPlayer, {
    applied: true,
    slotEffect: 129,
    slotAmount: 25,
    rawOffset: 0x74,
    derivedOffset: 0x4c,
    rawAfter: 125,
    derivedAfter: 125,
    calls: ['spawn_adjust_damage:0', 'spawn_change_modspeed:0'],
  });
  assert.deepEqual(
    modelPassiveStrength({
      rawStrength: 100,
      amount: 25,
      rawKind: 2,
      notifyFlag: 0,
    }).calls,
    ['spawn_adjust_damage:0', 'spawn_change_modspeed:0'],
  );
  assert.deepEqual(PASSIVE_RESOURCE_OFFSETS, {
    hp: 0xb7c,
    mana: 0xb80,
    stamina: 0xb84,
    regenHp: 0xb88,
    regenMp: 0xb8c,
    regenSp: 0xb90,
    adjustHate: 0xe78,
    physicalAbsorb: 0xbf4,
    adjustAttackRate: 0xbdc,
    meleeCriticalProb: 0xe80,
    artCriticalProb: 0xe88,
  });
  assert.deepEqual(
    baselineModels.passiveModelExpectations.passiveStrengthPlayerNotify.calls,
    passive.passiveStrengthPlayerNotify.calls,
  );
});

test('五文件 exact-set 双写稳定、canonical JSON 与 manifest 自排除', () => {
  assert.equal(
    baselineWritten.status,
    'written-double-write-readback-verified',
  );
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.equal(baselineWritten.exactFileCount, 5);
  assert.deepEqual(
    fs.readdirSync(baselineOutputDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    Object.keys(baselineWritten.filePins).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    directoryHashes(baselineOutputDirectory),
    Object.fromEntries(
      Object.entries(baselineWritten.filePins).map(([name, pin]) => [
        name,
        pin.sha256,
      ]),
    ),
  );

  const parsed = {};
  for (const name of ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
    const text = buffer.toString('utf8');
    assert.equal(text.includes('\r'), false);
    assert.equal(text.endsWith('\n'), true);
    parsed[name] = JSON.parse(text);
    assert.equal(stableJson(parsed[name]), text);
    const pin = baselineWritten.filePins[name];
    assert.equal(pin.bytes, buffer.length);
    assert.equal(pin.lines, countLines(buffer));
    assert.equal(pin.sha256, sha256(buffer));
  }

  const manifest = parsed['manifest.json'];
  assert.equal(manifest.schema, 'gayax-e153-skill-effect-resource-numeric-static-manifest-v1');
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.workItem, WORK_ITEM);
  assert.equal(manifest.issue, ISSUE);
  assert.equal(manifest.round, ROUND_INDEX);
  assert.equal(manifest.date, ROUND_DATE);
  assert.equal(manifest.generatedAt, FIXED_TIMESTAMP);
  assert.equal(manifest.status, 'B-partial');
  assert.equal(manifest.staticOnly, true);
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(Object.hasOwn(manifest, 'manifestSha256'), false);
  assert.equal(Object.hasOwn(manifest, 'selfSha256'), false);
  assert.deepEqual(manifest.expectedFiles, ARTIFACT_NAMES);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.deepEqual(manifest.evidenceSummary, {
    accessors: 7,
    artRows: 3889,
    assertionsFailed: 0,
    assertionsPassed: 268,
    assertionsTotal: 268,
    constants: 14,
    corrections: 14,
    defaultEntries: 318,
    dispatchEntries: 514,
    functionSpans: 46,
    nonDefaultHandlers: 196,
    residualsOpen: 12,
    residualsTotal: 12,
    modelAssertions: 40,
    staticAssertions: 228,
    uniqueAssertionIds: 268,
  });
  assert.equal(manifest.inputs.count, 18);
  assert.equal(manifest.inputs.exactIdentities.length, 18);
  assert.deepEqual(manifest.deliverables, {
    report: { logicalPath: REPORT_RELATIVE, outputSetMember: false },
    script: { logicalPath: SCRIPT_RELATIVE, outputSetMember: false },
    test: { logicalPath: TEST_RELATIVE, outputSetMember: false },
  });
  assert.deepEqual(manifest.readbackContract, {
    canonicalJsonKeys: 'recursive-ascending',
    deterministic: true,
    evidenceExcludesManifestHash: true,
    exactSet: ARTIFACT_NAMES,
    fixedTimestamp: FIXED_TIMESTAMP,
    jsonIndent: 2,
    liveByteReadback: true,
    manifestIncludesSelfHash: false,
    manifestsOnlyContentFiles: true,
    readbackPasses: 2,
    rejectsDirectoriesAndNonRegularEntries: true,
    rejectsExtraEntries: true,
    rejectsMissingEntries: true,
    rejectsSymlinksAndJunctions: true,
    sameRunDoubleWrite: true,
    trailingLf: true,
  });
  assert.deepEqual(manifest.readonlyBoundary, READONLY_BOUNDARY);

  const scriptBuffer = fs.readFileSync(scriptPath);
  assert.deepEqual(manifest.script, {
    bytes: scriptBuffer.length,
    lines: countLines(scriptBuffer),
    sha256: sha256(scriptBuffer),
  });
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const output = manifest.outputs[name];
    assert.equal(output.path, `${OUTPUT_DIRECTORY_RELATIVE}/${name}`);
    assert.equal(output.bytes, baselineWritten.filePins[name].bytes);
    assert.equal(output.lines, baselineWritten.filePins[name].lines);
    assert.equal(output.sha256, baselineWritten.filePins[name].sha256);
  }
  const manifestHash = sha256(Buffer.from(stableJson(manifest), 'utf8'));
  for (const name of CONTENT_ARTIFACT_NAMES) {
    assert.equal(
      fs.readFileSync(path.join(baselineOutputDirectory, name), 'utf8')
        .includes(manifestHash),
      false,
    );
  }

  assert.deepEqual(parsed['schema.json'].inventoryContract, {
    artRows: 3889,
    assertions: 268,
    corrections: 14,
    defaultEntries: 318,
    dispatchEntries: 514,
    dispatchTables: 5,
    frozenInputs: 18,
    functionSpans: 46,
    nonDefaultHandlers: 196,
    numericConstants: 14,
    residuals: 12,
    tableAccessors: 7,
  });
  assert.deepEqual(parsed['schema.json'].assertionContract.areas, expectedAreaCounts);
  assert.equal(parsed['schema.json'].assertionContract.assertionsCount, 268);
  assert.equal(parsed['schema.json'].assertionContract.staticAssertions, 228);
  assert.equal(parsed['schema.json'].assertionContract.modelAssertions, 40);
  assert.equal(parsed['schema.json'].assertionContract.passedAssertions, 268);
  assert.equal(parsed['schema.json'].assertionContract.failedAssertions, 0);
  assert.equal(parsed['schema.json'].assertionContract.uniqueAssertionIds, 268);
  assert.equal(parsed['schema.json'].residualContract.expectedCount, 12);
  assert.equal(parsed['schema.json'].artifactContract.manifestSelfExcluded, true);
  assert.equal(parsed['contract.json'].corrections.length, 14);
  assert.equal(parsed['contract.json'].implementationRequirements.length, 10);
  assert.equal(
    parsed['contract.json'].behaviorContract.passive.slotLayout,
    'actor+0xe90+n*0x20 (n=0..29): ArtID +0, effect u16 +4+2*k, amount i32 +0xc+4*k (k=0..3)',
  );
  assert.equal(
    parsed['contract.json'].behaviorContract.passive.handlerInput,
    'stack ABI [ebp+0x10]=effect index k (0..3), [ebp+0x14]=passive slot n (0..29); Art+0x104 holds 4*u16 effect ids and Art+0x11c holds 4*i32 amounts',
  );
  assert.equal(
    parsed['contract.json'].behaviorContract.passive.hpHandler,
    'guard actor/art, effect index k=0..3, passive slot n=0..29, dead0x200, amount!=0; write slot effect139+amount; rawHP += amount; always spawn_adjust_cmaxhp; base2+notify adds spawn_set_dirty_hp',
  );
  assert.deepEqual(
    parsed['contract.json'].residualIds,
    RESIDUALS.map((entry) => entry.id),
  );
  assert.equal(parsed['contract.json'].routeStatusProposals.length, 5);
  assert.ok(
    parsed['contract.json'].routeStatusProposals.every(
      (entry) => entry.from === 'B-partial' && entry.to === 'B-partial',
    ),
  );
  assert.deepEqual(parsed['contract.json'].relatedRoutesUnchanged, RELATED_ROUTES);
  assert.deepEqual(parsed['contract.json'].readonlyBoundary, READONLY_BOUNDARY);
  assert.equal(parsed['evidence.json'].inputs.count, 18);
  assert.equal(parsed['evidence.json'].inputs.exactIdentities.length, 18);
  assert.equal(parsed['evidence.json'].staticEvidence.spans.length, 46);
  assert.equal(parsed['evidence.json'].staticEvidence.constants.length, 14);
  assert.equal(parsed['evidence.json'].staticEvidence.anchors.defaults.length, 5);
  assert.equal(parsed['evidence.json'].staticEvidence.anchors.wrapperPrefixes.length, 5);
  assert.equal(parsed['evidence.json'].staticEvidence.anchors.accessors.length, 7);
  assert.equal(parsed['evidence.json'].staticEvidence.dispatch.direct.rows.length, 150);
  assert.equal(parsed['evidence.json'].staticEvidence.dispatch.buff.rows.length, 155);
  assert.equal(parsed['evidence.json'].staticEvidence.dispatch.debuff.rows.length, 155);
  assert.equal(parsed['evidence.json'].staticEvidence.dispatch.passive.rows.length, 27);
  assert.equal(parsed['evidence.json'].staticEvidence.dispatch.depassive.rows.length, 27);
  assert.equal(parsed['evidence.json'].staticEvidence.passiveE99.comparison.length, 21);
  assert.equal(parsed['evidence.json'].verification.assertions.length, 268);
  assert.equal(parsed['evidence.json'].verification.failedAssertions, 0);
  const slotAddressAssertion = parsed['evidence.json'].verification.assertions.find(
    (entry) => entry.id === 'passive.slot-address',
  );
  assert.deepEqual(slotAddressAssertion.observed, {
    effectIndex0: {
      record: 0x2230,
      artId: 0x2230,
      effect: 0x2234,
      amount: 0x223c,
    },
    effectIndex3: {
      record: 0x2230,
      artId: 0x2230,
      effect: 0x223a,
      amount: 0x2248,
    },
  });
  assert.equal(
    parsed['evidence.json'].staticEvidence.art.census.zeroEffectRows.length,
    212,
  );
  assert.equal(
    parsed['evidence.json'].staticEvidence.art.census.styleFiveAllZero.length,
    10,
  );
  assert.deepEqual(
    parsed['evidence.json'].modelEvidence.passiveFixtures.slotAddresses,
    {
      record: 0x2230,
      artId: 0x2230,
      effect: 0x2234,
      amount: 0x223c,
    },
  );
  assert.deepEqual(
    parsed['evidence.json'].modelEvidence.passiveFixtures.slotAddressesEffect3,
    {
      record: 0x2230,
      artId: 0x2230,
      effect: 0x223a,
      amount: 0x2248,
    },
  );
  assert.deepEqual(
    parsed['residuals.json'].openIds,
    RESIDUALS.map((entry) => entry.id),
  );
  assert.equal(parsed['residuals.json'].allOpen, true);
  assert.deepEqual(parsed['residuals.json'].counts, {
    closed: 0,
    open: 12,
    total: 12,
  });

  const verified = verifySkillEffectResourceNumericStaticOutputArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
  assert.equal(verified.mode, 'verify');
  assert.equal(verified.status, 'verified');
  assert.equal(verified.exactFileCount, 5);
  assert.equal(verified.verification.assertions, 268);
  assert.equal(verified.verification.staticAssertions, 228);
  assert.equal(verified.verification.modelAssertions, 40);
  assert.equal(verified.verification.failedAssertions, 0);
  assert.equal(verified.verification.areas['model.numeric'], 30);
  assert.deepEqual(
    directoryHashes(baselineOutputDirectory),
    Object.fromEntries(
      Object.entries(baselineWritten.filePins).map(([name, pin]) => [
        name,
        pin.sha256,
      ]),
    ),
  );
  const repositoryVerified = verifySkillEffectResourceNumericStaticOutputArtifacts();
  assert.equal(repositoryVerified.outputDirectory, OUTPUT_DIRECTORY);
  assert.equal(repositoryVerified.status, 'verified');
  assert.deepEqual(repositoryVerified.filePins, baselineWritten.filePins);
  assert.deepEqual(
    directoryHashes(OUTPUT_DIRECTORY),
    directoryHashes(baselineOutputDirectory),
  );
});

test('输出目录门禁拒绝缺失、额外、目录、根/叶 junction、文件根与篡改', () => {
  const missingDirectory = path.join(temporaryRoot, 'does-not-exist');
  assert.throws(
    () => verifySkillEffectResourceNumericStaticOutputArtifacts({
      outputDirectory: missingDirectory,
    }),
    /output directory is missing/u,
  );

  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'x');
  assert.throws(
    () => verifySkillEffectResourceNumericStaticOutputArtifacts({
      outputDirectory: fileRoot,
    }),
    /output path is not a directory/u,
  );

  const missing = path.join(temporaryRoot, 'output-missing');
  copyDirectory(baselineOutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'schema.json'));
  assert.throws(
    () => verifySkillEffectResourceNumericStaticOutputArtifacts({
      outputDirectory: missing,
    }),
    /missing output entries: schema\.json/u,
  );

  const extra = path.join(temporaryRoot, 'output-extra');
  copyDirectory(baselineOutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifySkillEffectResourceNumericStaticOutputArtifacts({
      outputDirectory: extra,
    }),
    /unexpected output entries: extra\.txt/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'output-directory-entry');
  copyDirectory(baselineOutputDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'residuals.json'));
  fs.mkdirSync(path.join(directoryEntry, 'residuals.json'));
  assert.throws(
    () => verifySkillEffectResourceNumericStaticOutputArtifacts({
      outputDirectory: directoryEntry,
    }),
    /non-regular output entries: residuals\.json/u,
  );

  const linkedRoot = path.join(temporaryRoot, 'output-linked-root');
  createDirectoryLink(baselineOutputDirectory, linkedRoot);
  try {
    assert.throws(
      () => verifySkillEffectResourceNumericStaticOutputArtifacts({
        outputDirectory: linkedRoot,
      }),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }

  const linkedLeaf = path.join(temporaryRoot, 'output-linked-leaf');
  copyDirectory(baselineOutputDirectory, linkedLeaf);
  const leafPath = path.join(linkedLeaf, 'contract.json');
  fs.unlinkSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'output-leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    assert.throws(
      () => verifySkillEffectResourceNumericStaticOutputArtifacts({
        outputDirectory: linkedLeaf,
      }),
      /non-regular output entries: contract\.json/u,
    );
  } finally {
    removeLink(leafPath);
  }

  const tamperedContent = path.join(temporaryRoot, 'output-tampered-content');
  copyDirectory(baselineOutputDirectory, tamperedContent);
  fs.appendFileSync(path.join(tamperedContent, 'contract.json'), '\n');
  assert.throws(
    () => verifySkillEffectResourceNumericStaticOutputArtifacts({
      outputDirectory: tamperedContent,
    }),
    /contract\.json byte mismatch/u,
  );

  const tamperedManifest = path.join(temporaryRoot, 'output-tampered-manifest');
  copyDirectory(baselineOutputDirectory, tamperedManifest);
  fs.appendFileSync(path.join(tamperedManifest, 'manifest.json'), '\n');
  assert.throws(
    () => verifySkillEffectResourceNumericStaticOutputArtifacts({
      outputDirectory: tamperedManifest,
    }),
    /manifest\.json byte mismatch/u,
  );

  const writeExtra = path.join(temporaryRoot, 'output-write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'extra.txt'), 'x');
  assert.throws(
    () => writeSkillEffectResourceNumericStaticArtifacts({
      outputDirectory: writeExtra,
    }),
    /unexpected output entries: extra\.txt/u,
  );
  assert.deepEqual(fs.readdirSync(writeExtra), ['extra.txt']);
});

test('无参/--verify、CLI 参数门禁与静态只读实现边界', async () => {
  assert.deepEqual(parseCliArgs([]), {
    mode: 'verify',
    noArg: true,
    verify: true,
    write: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--verify']), {
    mode: 'verify',
    noArg: false,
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
  assert.deepEqual(parseCliArgs(['--help']), {
    mode: 'help',
    noArg: false,
    verify: false,
    write: false,
    help: true,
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

  const beforeInputs = inputHashes();
  const beforeOutputs = directoryHashes(baselineOutputDirectory);
  const defaultStdout = [];
  const defaultStderr = [];
  const defaultResult = await runCli([], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => defaultStdout.push(value),
    stderr: (value) => defaultStderr.push(value),
  });
  assert.equal(defaultResult.mode, 'verify');
  assert.equal(defaultResult.exitCode, 0);
  assert.equal(defaultResult.noArg, true);
  assert.equal(defaultResult.status, 'verified');
  assert.equal(defaultResult.exactFileCount, 5);
  assert.equal(defaultResult.verification.assertions, 268);
  assert.equal(defaultResult.verification.staticAssertions, 228);
  assert.equal(defaultResult.verification.modelAssertions, 40);
  assert.equal(defaultResult.verification.failedAssertions, 0);
  assert.deepEqual(defaultStderr, []);
  assert.equal(JSON.parse(defaultStdout.join('')).noArg, true);

  const verifyStdout = [];
  const verifyStderr = [];
  const verifyResult = await runCli(['--verify'], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => verifyStdout.push(value),
    stderr: (value) => verifyStderr.push(value),
  });
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.noArg, false);
  assert.equal(verifyResult.status, 'verified');
  assert.deepEqual(verifyStderr, []);
  assert.equal(JSON.parse(verifyStdout.join('')).noArg, false);
  assert.deepEqual(inputHashes(), beforeInputs);
  assert.deepEqual(directoryHashes(baselineOutputDirectory), beforeOutputs);

  const helpOutput = [];
  const helpErrors = [];
  const absentDirectory = path.join(temporaryRoot, 'help-must-not-touch');
  const help = await runCli(['--help'], {
    outputDirectory: absentDirectory,
    stdout: (value) => helpOutput.push(value),
    stderr: (value) => helpErrors.push(value),
  });
  assert.equal(help.mode, 'help');
  assert.equal(help.exitCode, 0);
  assert.deepEqual(helpErrors, []);
  assert.match(helpOutput.join(''), /--verify/u);
  assert.match(helpOutput.join(''), /--write/u);
  assert.match(helpOutput.join(''), /No arguments/u);
  assert.equal(fs.existsSync(absentDirectory), false);

  const errorStdout = [];
  const errorStderr = [];
  const badArgs = await runCli(['--write', '--verify'], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => errorStdout.push(value),
    stderr: (value) => errorStderr.push(value),
  });
  assert.equal(badArgs.mode, 'error');
  assert.equal(badArgs.exitCode, 1);
  assert.deepEqual(errorStdout, []);
  assert.deepEqual(errorStderr, ['--verify cannot be combined with --write\n']);

  const missingOutput = await runCli(['--verify'], {
    outputDirectory: absentDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(missingOutput.mode, 'error');
  assert.equal(missingOutput.exitCode, 1);
  assert.match(missingOutput.error, /output directory is missing/u);

  const cliWriteDirectory = path.join(temporaryRoot, 'cli-write');
  const cliWriteStdout = [];
  const cliWriteStderr = [];
  const cliWrite = await runCli(['--write'], {
    outputDirectory: cliWriteDirectory,
    stdout: (value) => cliWriteStdout.push(value),
    stderr: (value) => cliWriteStderr.push(value),
  });
  assert.equal(cliWrite.mode, 'write');
  assert.equal(cliWrite.exitCode, 0);
  assert.equal(cliWrite.noArg, false);
  assert.equal(cliWrite.status, 'written-double-write-readback-verified');
  assert.equal(cliWrite.doubleWriteStable, true);
  assert.equal(cliWrite.readbackPasses, 2);
  assert.equal(cliWrite.exactFileCount, 5);
  assert.deepEqual(cliWriteStderr, []);
  assert.equal(JSON.parse(cliWriteStdout.join('')).mode, 'write');
  assert.deepEqual(
    fs.readdirSync(cliWriteDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );

  const directHelp = spawnSync(process.execPath, [scriptPath, '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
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
    /from\s+['"](?:node:)?(?:child_process|net|tls|http|https|ssh)/u,
  );
  assert.doesNotMatch(
    scriptText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
  assert.equal((scriptText.match(/fs\.writeFileSync/gu) ?? []).length, 1);
  assert.equal((scriptText.match(/fs\.mkdirSync/gu) ?? []).length, 1);
  assert.doesNotMatch(
    scriptText,
    /fs\.(?:rmSync|unlinkSync|renameSync|copyFileSync)/u,
  );
  assert.doesNotMatch(scriptText, /\b(?:execFile|spawn|exec)\s*\(/u);
  assert.match(scriptText, /function isDirectExecution\(\)/u);
  assert.match(scriptText, /realpathSync\.native\(scriptPath\)/u);
  assert.equal(parseCliArgs(['--help']).help, true);
  assert.equal(TEST_RELATIVE.endsWith('.test.js'), true);

  const testText = fs.readFileSync(testPath, 'utf8');
  assert.doesNotMatch(
    testText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
  assert.equal(READONLY_BOUNDARY.staticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  for (const key of [
    'liveRuntimeObserved',
    'originalCodeExecuted',
    'networkUsed',
    'databaseModified',
    'servicesStarted',
    'productCodeModified',
    'sharedIndexesModified',
    'gitModifiedByScript',
    'productionEquivalentClaimed',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }
});
