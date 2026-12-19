import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  BADART_CENSUS_SPEC,
  BADART_SPECS,
  BYTE_ANCHORS,
  COMBAT_GROWTH_MODEL_CONSTANTS,
  CONSTANT_SPECS,
  CONTENT_ARTIFACT_NAMES,
  CONTRACT_DOCUMENT_SCHEMA,
  DIRECT_CALL_EDGES,
  EVIDENCE_DOCUMENT_SCHEMA,
  Elf32Image,
  FIXED_TIMESTAMP,
  FUNCTION_SPECS,
  INBOUND_CALL_SPECS,
  INPUT_SPECS,
  ISSUE,
  MANIFEST_DOCUMENT_SCHEMA,
  OPCODE_DISPATCH_SPECS,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESIDUALS,
  RESIDUALS_DOCUMENT_SCHEMA,
  ROUND_DATE,
  ROUND_INDEX,
  SCHEMA_DOCUMENT_SCHEMA,
  SCRIPT_RELATIVE,
  SECTION_SPECS,
  STATUS,
  TEST_RELATIVE,
  TEXT_CENSUS_SPEC,
  WORK_ITEM,
  assertAllAssertionsPassed,
  countLines,
  decodeInstruction,
  filePin,
  modelApplySkillExperience,
  modelAreaCastOutcome,
  modelCastBody,
  modelCastCost,
  modelCastTargetDispatch,
  modelComponentStartCast,
  modelDirectDamageCap,
  modelDirectDamageGate,
  modelExpectations,
  modelGeneralHpDamage,
  modelGetItemsIdx,
  modelGetItemsIdxSentinel,
  modelGroupCastOutcome,
  modelIsValidSlotno,
  modelItemInstanceAddress,
  modelKillExperienceRoute,
  modelKillXpSplit,
  modelPacket133Fields,
  modelQuestSkillTransfer,
  modelResolveItemSlot,
  modelStartCast,
  parseCliArgs,
  runCli,
  runE164Models,
  sha256,
  stableJson,
  verifyCombatGrowthChainEvidence,
  verifyCombatGrowthChainOutputArtifacts,
  writeCombatGrowthChainArtifacts,
} from '../scripts/verify-e164-combat-growth-chain-static.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e164-combat-growth-chain-static.mjs',
);
const testPath = path.join(
  webRoot,
  'test',
  'e164-combat-growth-chain-static.test.js',
);

const EXPECTED_AREAS = Object.freeze({
  dependency: 25,
  'elf.anchor': 162,
  'elf.badart': 57,
  'elf.badart-census': 13,
  'elf.call': 160,
  'elf.constant': 14,
  'elf.decode': 47,
  'elf.dispatch': 14,
  'elf.header': 6,
  'elf.inbound': 15,
  'elf.program-header': 3,
  'elf.section': 10,
  'elf.span': 47,
  'elf.symbol': 7,
  'model.castLifecycle': 10,
  'model.cost': 6,
  'model.damage': 12,
  'model.hpDamage': 4,
  'model.itemInstance': 3,
  'model.killRoute': 2,
  'model.packet': 2,
  'model.questTransfer': 3,
  'model.skillGrowth': 4,
  'model.slot': 13,
  'model.startCast': 7,
  'model.targeting': 20,
  'model.xp': 4,
});

const EXPECTED_INPUT_IDS = Object.freeze([
  'zoned',
  'e102_script',
  'e102_evidence',
  'e102_contract',
  'e102_event_contract',
  'e102_report',
  'e83_script',
  'e83_evidence',
  'e83_report',
  'e128_script',
  'e128_contract',
  'e128_evidence',
  'e128_residuals',
  'e153_script',
  'e153_contract',
  'e153_evidence',
  'e153_residuals',
  'e153_report',
  'e158_script',
  'e158_contract',
  'e158_evidence',
  'e158_residuals',
  'e158_report',
  'e161_script',
]);

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function copyBaseline(target) {
  fs.cpSync(baselineOutputDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
}

function loadDocuments(directory) {
  return Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')),
    ]),
  );
}

let temporaryRoot;
let baselineOutputDirectory;
let baselineEvidence;
let baselineWritten;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e164-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineEvidence = verifyCombatGrowthChainEvidence();
  baselineWritten = writeCombatGrowthChainArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e164-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E164 固定身份、24 输入与 580+90=670 断言 census', () => {
  assert.equal(WORK_ITEM, 'E164');
  assert.equal(ISSUE, null);
  assert.equal(ROUND_INDEX, 141);
  assert.equal(ROUND_DATE, '2026-12-19');
  assert.equal(FIXED_TIMESTAMP, '2026-12-19T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e164-combat-growth-chain-static',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e164-combat-growth-chain-static.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e164-combat-growth-chain-static.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-141-RR-11-E164-战斗施法伤害经验技能成长全链静态闭环.md',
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
  assert.equal(INPUT_SPECS.length, 24);
  assert.deepEqual(INPUT_SPECS.map((spec) => spec.id), EXPECTED_INPUT_IDS);
  assert.equal(SECTION_SPECS.length, 10);
  assert.equal(FUNCTION_SPECS.length, 47);
  assert.equal(CONSTANT_SPECS.length, 14);
  assert.equal(BYTE_ANCHORS.length, 162);
  assert.equal(DIRECT_CALL_EDGES.length, 160);
  assert.equal(INBOUND_CALL_SPECS.length, 15);
  assert.equal(OPCODE_DISPATCH_SPECS.length, 3);
  assert.equal(BADART_SPECS.length, 3);
  assert.equal(
    BADART_SPECS.reduce((total, spec) => total + spec.sites.length, 0),
    54,
  );
  assert.equal(BADART_CENSUS_SPEC.totalHits, 64);
  assert.equal(RESIDUALS.length, 8);

  assert.deepEqual(READONLY_BOUNDARY, {
    sourceBinaryExecuted: false,
    networkUsed: false,
    sshUsed: false,
    databaseAccessed: false,
    serviceStartedOrStopped: false,
    guiUsed: false,
    productCodeModified: false,
    existingEvidenceModified: false,
    sharedIndexesModified: false,
    gitHistoryModified: false,
    issueModified: false,
    subagentsSpawned: false,
  });

  assert.equal(baselineEvidence.status, 'static-and-model-verified');
  assert.equal(baselineEvidence.staticOnly, true);
  assert.equal(baselineEvidence.runtimeClaim, false);
  assert.equal(baselineEvidence.verification.staticAssertions, 580);
  assert.equal(baselineEvidence.verification.modelAssertions, 90);
  assert.equal(baselineEvidence.verification.assertionsCount, 670);
  assert.equal(baselineEvidence.verification.passedAssertions, 670);
  assert.equal(baselineEvidence.verification.failedAssertions, 0);
  assert.equal(baselineEvidence.verification.uniqueAssertionIds, 670);
  assert.deepEqual(baselineEvidence.verification.failedAssertionIds, []);
  assert.deepEqual(baselineEvidence.verification.areas, EXPECTED_AREAS);
  assert.ok(
    baselineEvidence.verification.assertions.every((entry) => entry.pass === true),
  );
  assert.equal(
    new Set(baselineEvidence.verification.assertions.map((entry) => entry.id)).size,
    670,
  );
  assert.equal(
    assertAllAssertionsPassed(baselineEvidence.verification.assertions),
    true,
  );

  assert.equal(baselineWritten.mode, 'write');
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.equal(baselineWritten.exactFileCount, 5);
  assert.deepEqual(baselineWritten.exactFiles, [...ARTIFACT_NAMES]);
});

test('E164 冻结输入 pin、常规文件与证据身份全部精确', () => {
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.id)).size, INPUT_SPECS.length);
  assert.equal(
    new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size,
    INPUT_SPECS.length,
  );
  let totalBytes = 0;
  for (const spec of INPUT_SPECS) {
    const absolute =
      spec.absolutePath
      ?? path.resolve(repoRoot, ...spec.logicalPath.split('/'));
    const stat = fs.lstatSync(absolute);
    assert.equal(stat.isSymbolicLink(), false, spec.id);
    assert.equal(stat.isFile(), true, spec.id);
    const buffer = fs.readFileSync(absolute);
    totalBytes += buffer.length;
    assert.equal(buffer.length, spec.bytes, spec.id);
    assert.equal(countLines(buffer), spec.lines, spec.id);
    assert.equal(sha256(buffer), spec.sha256, spec.id);
    const observed = baselineEvidence.inputs.find((entry) => entry.id === spec.id);
    assert.deepEqual(observed, {
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      lines: spec.lines,
      sha256: spec.sha256,
    });
  }
  assert.ok(totalBytes > 3_380_823);
  assert.equal(baselineEvidence.inputs.length, 24);
  assert.equal(TEST_RELATIVE.endsWith(path.basename(testPath)), true);
});

test('E164 ELF census、47 span、14 常量与 162 字节锚点闭环', () => {
  const staticEvidence = baselineEvidence.staticEvidence;
  assert.deepEqual(staticEvidence.elfHeader, {
    type: 2,
    machine: 3,
    entry: '0x0804a250',
    programHeaderCount: 6,
    sectionHeaderCount: 29,
    sectionHeaderStringIndex: 26,
    symbolCount: 3862,
  });
  assert.deepEqual(
    staticEvidence.programHeaders.filter((header) => header.type === 1),
    JSON.parse(JSON.stringify(TEXT_CENSUS_SPEC.loadSegments)),
  );
  assert.deepEqual(staticEvidence.symbols, {
    total: 3862,
    textFunctions: 2982,
    decodedTextFunctions: 2982,
    instructions: 301_102,
    directCalls: 19_014,
    decodeErrors: [],
  });
  assert.equal(staticEvidence.sections.length, SECTION_SPECS.length);
  for (const [index, spec] of SECTION_SPECS.entries()) {
    assert.equal(staticEvidence.sections[index].name, spec.name);
    assert.equal(staticEvidence.sections[index].observed.sha256, spec.sha256);
    assert.equal(staticEvidence.sections[index].observed.size, spec.size);
  }
  assert.equal(staticEvidence.spans.length, 47);
  assert.deepEqual(
    staticEvidence.spans.map((span) => span.name),
    FUNCTION_SPECS.map((spec) => spec.name),
  );
  for (const [index, spec] of FUNCTION_SPECS.entries()) {
    const span = staticEvidence.spans[index];
    assert.equal(span.address, `0x${spec.address.toString(16).padStart(8, '0')}`);
    assert.equal(span.stSize, spec.size);
    assert.equal(span.spanSize, spec.spanSize);
    assert.equal(span.spanSha256, spec.spanSha256);
    assert.equal(span.expectedSpanSha256, spec.spanSha256);
    assert.equal(span.decodeError, null);
    assert.equal(span.decodedBytes, spec.size);
  }
  assert.equal(staticEvidence.constants.length, 14);
  for (const [index, spec] of CONSTANT_SPECS.entries()) {
    const observed = staticEvidence.constants[index];
    assert.equal(observed.id, spec.id);
    assert.equal(observed.bytesHex, spec.bytesHex);
    assert.ok(Object.is(observed.value, spec.value));
  }
  assert.equal(staticEvidence.anchors.length, 162);
  assert.ok(staticEvidence.anchors.every((entry) => entry.bytesHex === entry.expectedBytesHex));
  assert.deepEqual(
    staticEvidence.anchors
      .filter((entry) => entry.id.startsWith('castbody.item_consume.'))
      .map((entry) => [entry.id, entry.address, entry.bytesHex]),
    [
      ['castbody.item_consume.gate', '0x080a362e', '837de000'],
      ['castbody.item_consume.spawn_type_gate', '0x080a3640', '6683f802'],
      ['castbody.item_consume.call', '0x080a365c', 'e88bf1ffff'],
    ],
  );

  const zoned = fs.readFileSync(
    INPUT_SPECS.find((spec) => spec.id === 'zoned').absolutePath,
  );
  const elf = new Elf32Image(zoned, 'zoned');
  const firstAnchor = BYTE_ANCHORS[0];
  const decodedAnchor = decodeInstruction(
    elf.buffer,
    Number.parseInt(firstAnchor.address, 16),
  );
  assert.equal(
    decodedAnchor.bytes,
    firstAnchor.bytesHex,
    firstAnchor.id,
  );
  assert.equal(decodedAnchor.va, 0x0806_89ab);
});

test('E164 调用边、精确入边、三分派与 64 处 BadArt 全 census', () => {
  const staticEvidence = baselineEvidence.staticEvidence;
  assert.equal(staticEvidence.calls.length, 160);
  assert.ok(staticEvidence.calls.every((entry) => entry.pass === true));
  assert.deepEqual(
    staticEvidence.calls
      .filter((entry) => entry.source === 'cast_body' && entry.site <= '0x080a368a')
      .map((entry) => [entry.site, entry.targetName]),
    [
      ['0x080a3603', 'spawn_mana_update'],
      ['0x080a3626', 'spawn_stamina_update'],
      ['0x080a365c', 'player_item_cast_success_ended'],
      ['0x080a368a', 'make_bullet'],
    ],
  );
  assert.equal(staticEvidence.inboundCalls.length, 15);
  assert.ok(
    staticEvidence.inboundCalls.every((entry) =>
      JSON.stringify(entry.actual) === JSON.stringify(entry.expected)),
  );

  assert.deepEqual(
    staticEvidence.opcodeDispatch.map((entry) => ({
      opcode: entry.opcode,
      cmpSite: entry.cmpSite,
      branchSite: entry.branchSite,
      handler: entry.handler,
      callSite: entry.callSite,
      callTarget: entry.callTarget,
      callName: entry.callName,
      pass: entry.pass,
    })),
    [
      {
        opcode: 0x8007,
        cmpSite: '0x080689ab',
        branchSite: '0x080689b2',
        handler: '0x08069938',
        callSite: '0x08069941',
        callTarget: '0x080a4854',
        callName: 'DoUpStartCast',
        pass: true,
      },
      {
        opcode: 0x8335,
        cmpSite: '0x08068edc',
        branchSite: '0x08068ee3',
        handler: '0x08069950',
        callSite: '0x08069959',
        callTarget: '0x080a3f1c',
        callName: 'DoUpItemCast',
        pass: true,
      },
      {
        opcode: 0x8355,
        cmpSite: '0x08069190',
        branchSite: '0x08069197',
        handler: '0x08069f50',
        callSite: '0x08069f59',
        callTarget: '0x0812983c',
        callName: 'DoUpStartCraft',
        pass: true,
      },
    ],
  );
  assert.ok(
    staticEvidence.opcodeDispatch.every(
      (entry) => entry.handlerPrologueHex === '83ec08ff75f4ff75fc',
    ),
  );

  const census = staticEvidence.badArtCensus;
  assert.equal(census.target.name, 'spawn_badart_hit');
  assert.equal(census.target.address, '0x080a5628');
  assert.equal(census.totalHits, 64);
  assert.equal(census.totalFunctionCount, 11);
  assert.equal(census.specHits, 54);
  assert.equal(census.specFunctionCount, 3);
  assert.equal(census.chainOnlyHits, 2);
  assert.equal(census.chainOnlyFunctionCount, 2);
  assert.equal(census.otherHits, 8);
  assert.equal(census.otherFunctionCount, 6);
  assert.equal(census.immediateCodeHits, 53);
  assert.equal(census.nonImmediateCodeHits, 1);
  assert.deepEqual(census.hashes, {
    all: BADART_CENSUS_SPEC.allHash,
    spec: BADART_CENSUS_SPEC.specHash,
    chainOnly: BADART_CENSUS_SPEC.chainOnlyHash,
    other: BADART_CENSUS_SPEC.otherHash,
  });
  assert.equal(census.specCalls.length, 54);
  assert.equal(census.specCalls.filter((entry) => entry.pass).length, 54);
  assert.deepEqual(
    census.chainOnlyCalls.map((entry) => entry.function).sort(),
    ['perform_bullet', 'spawn_cast_instance_art'],
  );
  assert.equal(census.otherCalls.length, 8);
  assert.equal(census.allCalls.length, 64);
});

test('E164 确定性模型边界、失败清理与非法输入', () => {
  const models = runE164Models();
  const expectations = modelExpectations(models);
  assert.equal(expectations.length, 90);
  assert.deepEqual(
    expectations.filter((entry) => entry[1] !== true).map((entry) => entry[0]),
    [],
  );
  assert.equal(models.slotCases.rawSentinel255, -3);
  assert.equal(models.slotCases.rawZero, -1);
  assert.equal(models.slotCases.raw0xffff, 0xfffe);
  assert.equal(models.slotCases.category4Index255Rejected, -2);
  assert.equal(models.slotCases.category6Slot1DecrementRejected.mutatedSlot, 0);
  assert.equal(models.slotCases.category6Slot2DecrementAccepted.itemIndex, 0);
  assert.equal(models.costCases.mp150.cost, 149);
  assert.equal(models.costCases.f32Boundary.cost, 49);
  assert.equal(models.startCastCases.makeFail.badArt, 13);
  assert.equal(models.startCastCases.addFail.badArt, 13);
  assert.equal(models.startCastCases.addFail.castFreed, true);
  assert.equal(models.startCastCases.componentFail.badArt, null);
  assert.equal(models.startCastCases.componentFail.helperCalled, true);
  assert.equal(models.castBodyCases.waiting.itemConsumed, false);
  assert.equal(models.castBodyCases.success.itemConsumed, true);
  assert.deepEqual(models.castBodyCases.success.trace, [
    'deduct-mp:30',
    'update-mana',
    'deduct-sp:20',
    'update-stamina',
    'consume-item:8193',
    'dispatch:success',
  ]);
  assert.equal(models.castBodyCases.nonItemSuccess.itemConsumed, false);
  assert.equal(models.castBodyCases.bulletFailure.refunded, 0);
  assert.equal(models.castBodyCases.bulletFailure.badArt, 13);
  assert.equal(models.castBodyCases.bulletFailure.itemConsumed, true);
  assert.equal(
    models.castBodyCases.bulletFailure.trace.includes('no-item-rollback'),
    true,
  );
  assert.equal(models.groupCases.groupMissingBeforeRadius.fallback, 'missing-group');
  assert.equal(
    models.groupCases.groupSelectRadiusBeforeMissing.fallback,
    'early-zero-radius',
  );
  assert.equal(models.areaCases.adjustExpands.hits, 1);
  assert.equal(models.areaCases.exceptMeCountsHits.returnValue, 2);
  assert.equal(models.areaCases.zeroRadiusSelfOnly.hits, 1);
  assert.equal(models.damageCases.nonPvxSiege.damage, 17);
  assert.equal(models.damageCases.pvxCap.pvxScaledHitpoint, 119);
  assert.equal(models.hpCases.exactLethalMode6.returnValue, 1);
  assert.equal(models.xpCases.f32Under.skillDeduct, 26);
  assert.equal(models.xpCases.questCapRefund.refundedOverflow, 1);
  assert.equal(models.packetCases.full.payload.warLevel.offset, 0x44);
  assert.equal(COMBAT_GROWTH_MODEL_CONSTANTS.packet133CopyBytes, 0x48);

  assert.equal(modelIsValidSlotno(6, 1).slotAfter, 0);
  assert.equal(modelGetItemsIdxSentinel(0xff), -3);
  assert.equal(modelGetItemsIdx(2, 0), -2);
  assert.equal(modelResolveItemSlot(4, 119).itemIndex, 118);
  assert.equal(modelItemInstanceAddress(0x1000, 130), 0x1000 + 0xd28 + 130 * 84);
  assert.equal(modelItemInstanceAddress(0x1000, 131), null);
  assert.equal(modelCastCost({ baseCost: 1, modifier: -50, isMp: true }).cost, 1);
  assert.equal(
    modelStartCast({ resourceType: 'sp', current: 29, cost: 30 }).badArt,
    11,
  );
  assert.equal(
    modelComponentStartCast({
      resourceType: 'mp',
      current: 100,
      cost: 30,
      instanceResult: 1,
    }).currentAfter,
    70,
  );
  assert.equal(
    modelCastBody({
      elapsed: 99,
      totalTime: 100,
      artMpFieldAt2c: 1,
      artSpFieldAt2e: 1,
      castMpCostAt1c: 30,
      castSpCostAt20: 20,
      currentMp: 100,
      currentSp: 80,
      dispatchOutcome: 'success',
    }).mpAfter,
    100,
  );
  assert.equal(modelCastTargetDispatch({ bulletArt: 0, artType: 3 }).call, 'area_cast_art_except_me');
  assert.equal(
    modelGroupCastOutcome({
      casterPartyHandle: 0,
      effectMaxRadius: 0,
    }).fallback,
    'single-cast_art',
  );
  assert.equal(
    modelAreaCastOutcome({
      exceptMe: true,
      casterSpawnId: 1,
      effectMaxRadius: 0,
      candidates: [],
    }).returnValue,
    0,
  );
  assert.equal(
    modelDirectDamageGate({
      casterPresent: true,
      targetPresent: true,
      artPresent: true,
      mode: 4,
      casterFlagMasked: 0,
      targetFlagMasked: 0,
      targetHp: 100,
      indestructibleResult: 0,
    }).reason,
    'mode-out-of-range',
  );
  assert.equal(
    modelDirectDamageCap({
      pvx: false,
      hitpoint: 100,
      targetHp: 50,
      maxHp: 100,
      currentHp: 80,
      resistedDamage: 0,
    }).damage,
    20,
  );
  assert.equal(
    modelGeneralHpDamage({
      victimPresent: true,
      hp: 50,
      delta: -10,
      rawKind: 5,
      mode: 5,
      wimpyDamageCleared: false,
    }).state.hp,
    40,
  );
  assert.equal(modelKillXpSplit({ totalExp: 53, skillPortion: 50 }).skillDeduct, 26);
  assert.equal(
    modelApplySkillExperience(
      { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 21 },
      21,
      (level) => (level === 1 ? 31 : 0),
    ).totalSkillLevel,
    1,
  );
  assert.equal(
    modelQuestSkillTransfer({
      character: {
        totalSkillLevel: 1000,
        availableSkillPoints: 10,
        skillExp: 0,
        reqSkillExp: 0,
      },
      characterExp: 100,
      portion: 50,
      requirementForLevel: () => 0,
    }).returnValue,
    0,
  );
  assert.equal(
    modelPacket133Fields({ charDelta: 1 }).payload.charDelta.offset,
    0x08,
  );
  assert.deepEqual(modelKillExperienceRoute({ partyHandle: 0 }).calls, [
    'get_exp_from_singlekill',
  ]);

  assert.throws(() => modelIsValidSlotno(-1, 0), /uint8/);
  assert.throws(() => modelIsValidSlotno(0, 65536), /uint16/);
  assert.throws(() => modelGetItemsIdxSentinel(65536), /uint16/);
  assert.throws(() => modelGetItemsIdx(256, 0), /uint8/);
  assert.throws(() => modelItemInstanceAddress(-1, 0), /uint32/);
  assert.throws(() => modelItemInstanceAddress(0x1_0000_0000, 0), /uint32/);
  assert.throws(() => modelCastCost({ baseCost: 1.5, modifier: 0, isMp: true }), /integer/);
  assert.throws(() => modelCastCost({ baseCost: 1, modifier: 0, isMp: 1 }), /boolean/);
  assert.throws(() => modelStartCast({ resourceType: 'hp', current: 1, cost: 1 }), /mp or sp/);
  assert.throws(
    () => modelComponentStartCast({
      resourceType: 'mp',
      current: 1,
      cost: 1,
      instanceResult: 1.5,
    }),
    /integer/,
  );
  assert.throws(
    () => modelCastBody({
      elapsed: 0.5,
      totalTime: 1,
      artMpFieldAt2c: 0,
      artSpFieldAt2e: 0,
      castMpCostAt1c: 0,
      castSpCostAt20: 0,
      currentMp: 1,
      currentSp: 1,
      dispatchOutcome: 'success',
    }),
    /integer/,
  );
  assert.throws(
    () => modelCastBody({
      elapsed: 1,
      totalTime: 1,
      artMpFieldAt2c: 0,
      artSpFieldAt2e: 0,
      castMpCostAt1c: 0,
      castSpCostAt20: 0,
      currentMp: 1,
      currentSp: 1,
      dispatchOutcome: 'success',
      itemInstanceAtCast0c: -1,
    }),
    /uint32/,
  );
  assert.throws(
    () => modelCastBody({
      elapsed: 1,
      totalTime: 1,
      artMpFieldAt2c: 0,
      artSpFieldAt2e: 0,
      castMpCostAt1c: 0,
      castSpCostAt20: 0,
      currentMp: 1,
      currentSp: 1,
      dispatchOutcome: 'success',
      casterSpawnTypeAt4: 65536,
    }),
    /uint16/,
  );
  assert.throws(
    () => modelGroupCastOutcome({ mode: 'bad', casterPartyHandle: 0 }),
    /mode must be/,
  );
  assert.throws(
    () => modelAreaCastOutcome({ casterSpawnId: 1, neighborCap: 65536 }),
    /uint16/,
  );
  assert.throws(
    () => modelDirectDamageGate({
      casterPresent: true,
      targetPresent: true,
      artPresent: true,
      mode: 0.5,
      casterFlagMasked: 0,
      targetFlagMasked: 0,
      targetHp: 1,
      indestructibleResult: 0,
    }),
    /integer/,
  );
  assert.throws(
    () => modelDirectDamageCap({
      pvx: true,
      hitpoint: -1,
      targetHp: 1,
      maxHp: 1,
      currentHp: 1,
      resistedDamage: 0,
    }),
    /non-negative/,
  );
  assert.throws(
    () => modelGeneralHpDamage({
      victimPresent: true,
      hp: 1,
      delta: -1,
      rawKind: 1,
      mode: 1.5,
      wimpyDamageCleared: false,
    }),
    /integer/,
  );
  assert.throws(() => modelKillXpSplit({ totalExp: 1, skillPortion: 256 }), /uint8/);
  assert.throws(
    () => modelApplySkillExperience(
      { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 1 },
      1,
      null,
    ),
    /must be a function/,
  );
  assert.throws(
    () => modelApplySkillExperience(
      { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 1 },
      1,
      () => -1,
    ),
    /non-negative/,
  );
  assert.throws(
    () => modelQuestSkillTransfer({
      character: {
        totalSkillLevel: 0,
        availableSkillPoints: 0,
        skillExp: 0,
        reqSkillExp: 1,
      },
      characterExp: -1,
      portion: 50,
      requirementForLevel: () => 0,
    }),
    /non-negative/,
  );
  assert.throws(() => modelPacket133Fields({ unknown: 1 }), /unknown 0x133 fields/);
  assert.throws(() => modelKillExperienceRoute({ partyHandle: 1.5 }), /integer/);
});

test('E164 五文件 exact-set、canonical JSON、manifest 自排除与双写稳定', () => {
  const entries = fs.readdirSync(baselineOutputDirectory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  assert.deepEqual(entries.map((entry) => entry.name), [...ARTIFACT_NAMES].sort());
  assert.ok(entries.every((entry) => entry.isFile()));

  const documents = loadDocuments(baselineOutputDirectory);
  for (const name of ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
    const raw = buffer.toString('utf8');
    assert.equal(stableJson(JSON.parse(raw)), raw, name);
    assert.deepEqual(baselineWritten.filePins[name], filePin(buffer));
    assert.equal(filePin(buffer).sha256, sha256(buffer));
  }
  assert.equal(documents['schema.json'].schema, SCHEMA_DOCUMENT_SCHEMA);
  assert.equal(documents['contract.json'].schema, CONTRACT_DOCUMENT_SCHEMA);
  assert.equal(documents['evidence.json'].schema, EVIDENCE_DOCUMENT_SCHEMA);
  assert.equal(documents['residuals.json'].schema, RESIDUALS_DOCUMENT_SCHEMA);
  assert.equal(documents['manifest.json'].schema, MANIFEST_DOCUMENT_SCHEMA);
  assert.equal(documents['residuals.json'].allOpen, true);
  assert.equal(documents['residuals.json'].counts.total, 8);
  assert.equal(documents['residuals.json'].counts.open, 8);
  assert.deepEqual(documents['residuals.json'].openIds, [
    'E164-R01',
    'E164-R02',
    'E164-R03',
    'E164-R04',
    'E164-R05',
    'E164-R06',
    'E164-R07',
    'E164-R08',
  ]);
  assert.equal(documents['evidence.json'].verification.assertionsCount, 670);
  assert.equal(documents['contract.json'].functionInventory.length, 47);
  assert.match(
    documents['contract.json'].castLifecycle.itemCast,
    /非组件路径在 make_cast\/add_cast 前不扣 MP\/SP、不消费物品/,
  );
  assert.match(
    documents['contract.json'].castLifecycle.castBody,
    /cast\+0x0c 非空且 \(caster\+4 & 0xfffe\)==2 时调用 player_item_cast_success_ended/,
  );
  assert.equal(
    documents['contract.json'].opcodeDispatch['0x8355'].call,
    '0x08069f59 -> DoUpStartCraft @0x0812983c',
  );
  const manifest = documents['manifest.json'];
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(manifest.issue, null);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.equal(
    manifest.script.sha256,
    filePin(fs.readFileSync(scriptPath)).sha256,
  );
  assert.equal(
    documents['schema.json'].assertionContract.assertionsCount,
    baselineEvidence.verification.assertionsCount,
  );
  assert.equal(manifest.evidenceSummary.badArtTotalHits, 64);
  assert.equal(manifest.evidenceSummary.badArtSpecifiedHits, 54);

  const cliVerify = runCli([], {
    outputDirectory: baselineOutputDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(cliVerify.exitCode, 0);
  assert.equal(cliVerify.mode, 'verify');
  assert.equal(cliVerify.noArg, true);
  assert.equal(cliVerify.exactFileCount, 5);
  assert.equal(cliVerify.verification.assertions, 670);
});

test('E164 CLI help/verify/write 与未知、重复、冲突参数', () => {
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
  assert.equal(parseCliArgs(['--help']).mode, 'help');
  assert.throws(() => parseCliArgs('--verify'), /argv must be an array/);
  assert.throws(() => parseCliArgs(['--bogus']), /unknown or positional/);
  assert.throws(() => parseCliArgs(['--verify', '--verify']), /duplicate/);
  assert.throws(() => parseCliArgs(['--verify', '--write']), /cannot be combined/);
  assert.throws(() => parseCliArgs(['--help', '--verify']), /cannot be combined/);

  let helpOutput = '';
  const help = runCli(['--help'], {
    stdout: (text) => {
      helpOutput += text;
    },
    stderr: () => {},
  });
  assert.equal(help.exitCode, 0);
  assert.match(helpOutput, /--write/);
  assert.match(helpOutput, /No arguments/);

  for (const { args, message } of [
    { args: ['--bogus'], message: /unknown or positional/ },
    { args: ['--verify', '--write'], message: /cannot be combined/ },
    { args: ['--help', '--write'], message: /cannot be combined/ },
  ]) {
    let errorText = '';
    const result = runCli(args, {
      stdout: () => {},
      stderr: (text) => {
        errorText += text;
      },
    });
    assert.equal(result.exitCode, 1);
    assert.match(errorText, message);
  }

  const cliWriteDirectory = path.join(temporaryRoot, 'output-cli-write');
  const cliWrite = runCli(['--write'], {
    outputDirectory: cliWriteDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(cliWrite.exitCode, 0);
  assert.equal(cliWrite.mode, 'write');
  assert.equal(cliWrite.doubleWriteStable, true);
  assert.equal(cliWrite.readbackPasses, 2);
  assert.deepEqual(
    fs.readdirSync(cliWriteDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    loadDocuments(cliWriteDirectory),
    loadDocuments(baselineOutputDirectory),
  );
});

test('E164 缺失、额外、目录、junction 与字节篡改均拒绝', () => {
  const missingDirectory = path.join(temporaryRoot, 'missing-output');
  assert.throws(
    () => verifyCombatGrowthChainOutputArtifacts({
      outputDirectory: missingDirectory,
    }),
    /directory is missing/,
  );

  const missingFile = path.join(temporaryRoot, 'missing-file-output');
  copyBaseline(missingFile);
  fs.unlinkSync(path.join(missingFile, 'schema.json'));
  assert.throws(
    () => verifyCombatGrowthChainOutputArtifacts({ outputDirectory: missingFile }),
    /missing output entries: schema\.json/,
  );

  const extra = path.join(temporaryRoot, 'extra-output');
  copyBaseline(extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyCombatGrowthChainOutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/,
  );

  const nested = path.join(temporaryRoot, 'nested-output');
  copyBaseline(nested);
  fs.mkdirSync(path.join(nested, 'subdir'));
  assert.throws(
    () => verifyCombatGrowthChainOutputArtifacts({ outputDirectory: nested }),
    /non-regular output entries: subdir/,
  );

  const linkTarget = path.join(temporaryRoot, 'output-link-target');
  const linkPath = path.join(temporaryRoot, 'output-link');
  fs.mkdirSync(linkTarget);
  createDirectoryLink(linkTarget, linkPath);
  assert.throws(
    () => verifyCombatGrowthChainOutputArtifacts({ outputDirectory: linkPath }),
    /symlink-or-junction/,
  );
  assert.throws(
    () => writeCombatGrowthChainArtifacts({ outputDirectory: linkPath }),
    /symlink-or-junction/,
  );
  assert.deepEqual(fs.readdirSync(linkTarget), []);

  const tampered = path.join(temporaryRoot, 'tampered-output');
  copyBaseline(tampered);
  const evidencePath = path.join(tampered, 'evidence.json');
  const original = fs.readFileSync(evidencePath);
  fs.writeFileSync(evidencePath, Buffer.concat([original, Buffer.from(' ')]));
  assert.throws(
    () => verifyCombatGrowthChainOutputArtifacts({ outputDirectory: tampered }),
    /evidence\.json byte mismatch/,
  );
  const repaired = writeCombatGrowthChainArtifacts({ outputDirectory: tampered });
  assert.equal(repaired.mode, 'write');
  assert.equal(repaired.exactFileCount, 5);
  assert.deepEqual(
    fs.readFileSync(evidencePath),
    fs.readFileSync(path.join(baselineOutputDirectory, 'evidence.json')),
  );
  assert.equal(
    verifyCombatGrowthChainOutputArtifacts({ outputDirectory: tampered }).exactFileCount,
    5,
  );
});

test('E164 写前后 preflight 拒绝不安全目标且不覆盖现有条目', () => {
  const unsafeExtra = path.join(temporaryRoot, 'unsafe-extra-output');
  fs.mkdirSync(unsafeExtra);
  fs.writeFileSync(path.join(unsafeExtra, 'keep.txt'), 'keep');
  assert.throws(
    () => writeCombatGrowthChainArtifacts({ outputDirectory: unsafeExtra }),
    /unexpected output entries: keep\.txt/,
  );
  assert.deepEqual(fs.readdirSync(unsafeExtra), ['keep.txt']);

  const unsafeDirectory = path.join(temporaryRoot, 'unsafe-subdir-output');
  fs.mkdirSync(path.join(unsafeDirectory, 'nested'), { recursive: true });
  assert.throws(
    () => writeCombatGrowthChainArtifacts({ outputDirectory: unsafeDirectory }),
    /non-regular output entries: nested/,
  );
  assert.deepEqual(fs.readdirSync(unsafeDirectory), ['nested']);

  const unsafeFile = path.join(temporaryRoot, 'unsafe-file-output');
  fs.writeFileSync(unsafeFile, 'not-a-directory');
  assert.throws(
    () => writeCombatGrowthChainArtifacts({ outputDirectory: unsafeFile }),
    /path is not a directory/,
  );
  assert.equal(fs.readFileSync(unsafeFile, 'utf8'), 'not-a-directory');

  const wrongAssertions = baselineEvidence.verification.assertions.map((entry) =>
    entry.pass ? { ...entry, pass: false } : entry);
  assert.throws(
    () => assertAllAssertionsPassed(wrongAssertions),
    /assertion gate failed:/,
  );
  assert.throws(() => assertAllAssertionsPassed(null), /assertions必须是数组/);
});
