import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  CONTENT_ARTIFACT_NAMES,
  CONTRACT_DOCUMENT_SCHEMA,
  DELTA_MATRIX,
  EVIDENCE_DOCUMENT_SCHEMA,
  FIXED_TIMESTAMP,
  IMPLEMENTATION_REQUIREMENTS,
  INPUT_SPECS,
  ISSUE,
  MANIFEST_DOCUMENT_SCHEMA,
  MODEL_CONSTANTS,
  OUTPUT_DIRECTORY,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESIDUALS,
  RESIDUALS_DOCUMENT_SCHEMA,
  ROUND_DATE,
  ROUND_INDEX,
  ROUTES,
  SCHEMA_DOCUMENT_SCHEMA,
  SCRIPT_RELATIVE,
  SELECTED_ITEM_IDS,
  SELECTED_MODEL_IDS,
  SELECTED_MOB_IDS,
  STATUS,
  TEST_RELATIVE,
  WORK_ITEM,
  assertBundleInvariants,
  createBundle,
  filePin,
  modelActiveWeaponRangeSensitivity,
  modelApplySkillExperience,
  modelAttackableDistance,
  modelHpDamageBoundary,
  modelKillExperience,
  modelKillXpSplit,
  modelNpcDamage,
  modelRangeBoundary,
  modelScaleMobRange,
  modelSkillRequirement,
  parseCliArgs,
  runCli,
  sha256,
  stableJson,
  verifyE180Evidence,
  verifyE180OutputArtifacts,
  writeE180Artifacts,
} from '../scripts/verify-e180-combat-numeric-conformance-oracle.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.resolve(repoRoot, ...SCRIPT_RELATIVE.split('/'));
const testPath = path.resolve(repoRoot, ...TEST_RELATIVE.split('/'));
const reportPath = path.resolve(repoRoot, ...REPORT_RELATIVE.split('/'));
const skillExpPath = path.resolve(
  repoRoot,
  'gayax-web',
  'imports',
  'gayax-server',
  'skill_exp.txt',
);

const expectedAreas = {
  dependency: 60,
  'model.attackable': 5,
  'model.damage': 6,
  'model.exp': 6,
  'model.hp': 3,
  'model.range': 13,
  'model.skill': 9,
  'table.exp': 1,
  'table.hp': 1,
  'table.item': 4,
  'table.mob': 5,
  'table.model': 5,
  'table.skill-exp': 1,
  'table.stat-bonus': 1,
  'web.ai': 1,
  'web.attackable': 4,
  'web.combat': 3,
  'web.model-table': 4,
  'web.range': 2,
  'web.reward': 2,
  'web.skill': 1,
  'web.source': 11,
};

function loadDocuments(directory) {
  return Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')),
    ]),
  );
}

function loadFiles(directory) {
  return new Map(
    ARTIFACT_NAMES.map((name) => [
      name,
      fs.readFileSync(path.join(directory, name)),
    ]),
  );
}

function pinDirectory(directory) {
  return Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      filePin(fs.readFileSync(path.join(directory, name))),
    ]),
  );
}

function removeDirectoryLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

const directoryLinks = [];

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  directoryLinks.push(linkPath);
}

let temporaryRoot;
let baselineDirectory;
let baselineWritten;
let baselineDocuments;
let baselineEvidence;

function temporaryDirectory(name) {
  return path.join(temporaryRoot, name);
}

function copyBaseline(name) {
  const target = temporaryDirectory(name);
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  return target;
}

function diskBundle(overrides = {}) {
  return {
    evidence: baselineEvidence,
    schemaDocument: baselineDocuments['schema.json'],
    contractDocument: baselineDocuments['contract.json'],
    evidenceDocument: baselineDocuments['evidence.json'],
    residualsDocument: baselineDocuments['residuals.json'],
    manifest: baselineDocuments['manifest.json'],
    files: loadFiles(baselineDirectory),
    ...overrides,
  };
}

function loadedSkillRequirements() {
  const lines = fs
    .readFileSync(skillExpPath, 'utf8')
    .split(/\r?\n/u)
    .slice(1);
  return lines.map((line) => {
    const raw = line.split('\t')[1].trim();
    return Number(BigInt.asUintN(32, BigInt(raw)));
  });
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e180-'));
  baselineDirectory = temporaryDirectory('output-baseline');
  baselineWritten = writeE180Artifacts({
    outputDirectory: baselineDirectory,
  });
  baselineDocuments = loadDocuments(baselineDirectory);
  baselineEvidence = baselineDocuments['evidence.json'];
});

after(() => {
  if (!temporaryRoot || !fs.existsSync(temporaryRoot)) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedParent = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedParent
    || !path.basename(resolvedRoot).startsWith('gayax-e180-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  for (const linkPath of directoryLinks) {
    try {
      fs.lstatSync(linkPath);
      removeDirectoryLink(linkPath);
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }
  fs.rmSync(resolvedRoot, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
  assert.equal(fs.existsSync(resolvedRoot), false);
});

test('E180 固定身份、59 项输入、实表几何与 148 项断言闭合', () => {
  assert.equal(WORK_ITEM, 'E180');
  assert.equal(ISSUE, 176);
  assert.equal(ROUND_INDEX, 166);
  assert.equal(ROUND_DATE, '2026-12-20');
  assert.equal(FIXED_TIMESTAMP, '2026-12-20T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.deepEqual(ROUTES, ['RR-09', 'RR-11']);
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e180-combat-numeric-conformance-oracle',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e180-combat-numeric-conformance-oracle.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e180-combat-numeric-conformance-oracle.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-166-RR-09-RR-11-E180-实表战斗数值端到端Oracle与Web对齐审计.md',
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
  assert.equal(INPUT_SPECS.length, 59);
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.id)).size, 59);
  assert.equal(
    new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size,
    59,
  );
  assert.equal(DELTA_MATRIX.length, 9);
  assert.ok(DELTA_MATRIX.every((entry) => entry.rederived === false));
  assert.equal(IMPLEMENTATION_REQUIREMENTS.length, 10);
  assert.equal(RESIDUALS.length, 10);
  assert.ok(RESIDUALS.every((entry) => entry.status === 'open'));

  const evidence = baselineEvidence;
  assert.equal(evidence.schema, EVIDENCE_DOCUMENT_SCHEMA);
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.deepEqual(evidence.readonlyBoundary, READONLY_BOUNDARY);
  assert.equal(evidence.verification.assertionsCount, 148);
  assert.equal(evidence.verification.passedAssertions, 148);
  assert.equal(evidence.verification.failedAssertions, 0);
  assert.equal(evidence.verification.uniqueAssertionIds, 148);
  assert.equal(evidence.verification.modelAssertions, 42);
  assert.equal(evidence.verification.staticAssertions, 106);
  assert.deepEqual(evidence.verification.areas, expectedAreas);

  const geometry = evidence.staticEvidence.tableGeometry.legacy;
  assert.deepEqual(
    {
      recordLength: geometry.mob.recordLength,
      columnCount: geometry.mob.columnCount,
      physicalRows: geometry.mob.physicalRows,
      activeRows: geometry.mob.activeRows,
      stateCounts: geometry.mob.stateCounts,
    },
    {
      recordLength: 1990,
      columnCount: 124,
      physicalRows: 4350,
      activeRows: 4350,
      stateCounts: { 255: 4350 },
    },
  );
  assert.deepEqual(
    {
      recordLength: geometry.item.recordLength,
      columnCount: geometry.item.columnCount,
      physicalRows: geometry.item.physicalRows,
      activeRows: geometry.item.activeRows,
      stateCounts: geometry.item.stateCounts,
    },
    {
      recordLength: 882,
      columnCount: 97,
      physicalRows: 11761,
      activeRows: 11761,
      stateCounts: { 255: 11761 },
    },
  );
  const mobSamples = evidence.staticEvidence.selectedSamples.mobs;
  assert.deepEqual(
    mobSamples.map((entry) => [
      entry.mobId,
      entry.physicalIndex,
      entry.recordOffset,
      entry.normalized.hp,
      entry.normalized.ac,
      entry.normalized.model,
      entry.normalized.height,
    ]),
    [
      [10567, 1941, 3862590, 100, 100, 1005, 35],
      [10288, 2220, 4417800, 90, 90, 1036, 120],
      [10387, 2121, 4220790, 100, 120, 1038, 240],
    ],
  );
  assert.equal(mobSamples[0].normalized.type.label, 'etc');
  assert.equal(mobSamples[1].normalized.type.label, 'humanoid');
  assert.equal(mobSamples[2].normalized.type.label, 'undead');
  assert.ok(mobSamples.every((entry) => entry.selection.rationale.length > 20));
  assert.ok(
    mobSamples.every((entry) => entry.rawBytesHex.MobID.length === 8),
  );
  const itemSamples = evidence.staticEvidence.selectedSamples.items;
  assert.deepEqual(
    itemSamples.map((entry) => [
      entry.itemId,
      entry.physicalIndex,
      entry.recordOffset,
      entry.normalized.englishName,
      entry.normalized.weaponDamage.min,
      entry.normalized.weaponDamage.max,
      entry.normalized.attackRange,
    ]),
    [
      [10799, 1045, 921690, 'Worn Longsword', 9, 11, 100],
      [10741, 1103, 972846, 'Satyr Knife', 17, 21, 100],
      [11130, 2669, 2354058, 'Ghost Knight Hammer', 23, 28, 100],
    ],
  );
  assert.deepEqual(SELECTED_MOB_IDS, [10567, 10288, 10387]);
  assert.deepEqual(SELECTED_ITEM_IDS, [10799, 10741, 11130]);
  assert.deepEqual(SELECTED_MODEL_IDS, [1005, 1036, 1038, 1099]);

  const manifest = baselineDocuments['manifest.json'];
  assert.equal(manifest.schema, MANIFEST_DOCUMENT_SCHEMA);
  assert.equal(manifest.inputs.count, 59);
  assert.equal(manifest.readbackContract.manifestIncludesSelfHash, false);
  assert.equal(manifest.readbackContract.sameRunDoubleWrite, true);
  assert.equal(manifest.readbackContract.rejectsSymlinksAndJunctions, true);
  assert.equal(manifest.deliverables.script.logicalPath, SCRIPT_RELATIVE);
  assert.equal(manifest.deliverables.test.logicalPath, TEST_RELATIVE);
  assert.equal(manifest.deliverables.report.logicalPath, REPORT_RELATIVE);
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const pin = filePin(fs.readFileSync(path.join(baselineDirectory, name)));
    assert.equal(
      manifest.outputs[name].path,
      `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
    );
    assert.deepEqual(
      {
        bytes: manifest.outputs[name].bytes,
        lines: manifest.outputs[name].lines,
        sha256: manifest.outputs[name].sha256,
      },
      pin,
    );
  }
});

test('E180 攻击距离与 MET 缩放的精确 f32 Oracle 和历史边界闭合', () => {
  const modelRows = baselineEvidence.staticEvidence.selectedModelRows;
  const expected = [
    [
      { model: 1005, height: 35 },
      { model: 1005, height: 35 },
      6.150000095367432,
      3.1500000953674316,
      3,
    ],
    [
      { model: 1005, height: 35 },
      { model: 1036, height: 120 },
      7.950000286102295,
      3.1500000953674316,
      4.800000190734863,
    ],
    [
      { model: 1036, height: 120 },
      { model: 1005, height: 35 },
      13.800000190734863,
      10.800000190734863,
      3,
    ],
    [
      { model: 1038, height: 240 },
      { model: 1005, height: 35 },
      24.600000381469727,
      21.600000381469727,
      3,
    ],
  ];
  for (const [attacker, target, value, attackerPart, targetPart] of expected) {
    const actual = modelAttackableDistance({
      attacker,
      target,
      modelRows,
      activeWeaponRange: 0,
    });
    assert.ok(Object.is(actual.value, value));
    assert.ok(Object.is(actual.attackerPart, attackerPart));
    assert.ok(Object.is(actual.targetPart, targetPart));
  }
  assert.equal(
    modelAttackableDistance({
      attacker: { model: 1005, height: 35 },
      target: { model: 1036, height: 120 },
      modelRows,
      activeWeaponRange: 0,
    }).targetRawPart,
    Math.fround(4.8),
  );
  const sensitivity = modelActiveWeaponRangeSensitivity(100);
  assert.equal(sensitivity.activeWeaponRange, 2000);
  assert.equal(sensitivity.semantics, 'open-active-weapon-group-and-mode');
  assert.ok(Object.is(
    modelAttackableDistance({
      attacker: { model: 1005, height: 35 },
      target: { model: 1036, height: 120 },
      modelRows,
      activeWeaponRange: 2000,
    }).value,
    707.9500122070312,
  ));

  assert.deepEqual(modelScaleMobRange({ rawRange: 50, met: 80 }), {
    rawRange: 50,
    met: 80,
    scaledPercent: 220,
    value: 110,
  });
  assert.equal(modelScaleMobRange({ rawRange: 160, met: 80 }).value, 352);
  assert.equal(modelScaleMobRange({ rawRange: 200, met: 80 }).value, 440);
  assert.equal(modelScaleMobRange({ rawRange: 230, met: 80 }).value, 506);
  assert.ok(Object.is(
    modelScaleMobRange({ rawRange: 51, met: 120 }).value,
    142.8000030517578,
  ));
  assert.ok(Object.is(
    modelScaleMobRange({ rawRange: 52, met: 120 }).value,
    145.60000610351562,
  ));
  assert.deepEqual(
    modelRangeBoundary({ distanceSquared: 12100, scaledRange: 110 }),
    {
      inclusive: true,
      distanceSquared: 12100,
      scaledRange: 110,
      rangeSquared: 12100,
      inside: true,
    },
  );
  assert.equal(
    modelRangeBoundary({
      distanceSquared: 12100.0001,
      scaledRange: 110,
    }).inside,
    false,
  );

  const web = baselineEvidence.webParity;
  assert.deepEqual(
    web.attackablePairs.map((entry) => ({
      id: entry.id,
      web: entry.web.value,
      original: entry.original.value,
      bitExact: entry.bitExact,
      f32Match: entry.float32ValueMatches,
    })),
    [
      {
        id: '10567->10567',
        web: 6.15,
        original: 6.150000095367432,
        bitExact: false,
        f32Match: true,
      },
      {
        id: '10567->10288',
        web: 7.949999999999999,
        original: 7.950000286102295,
        bitExact: false,
        f32Match: false,
      },
      {
        id: '10288->10567',
        web: 13.8,
        original: 13.800000190734863,
        bitExact: false,
        f32Match: true,
      },
      {
        id: '10387->10567',
        web: 24.6,
        original: 24.600000381469727,
        bitExact: false,
        f32Match: true,
      },
    ],
  );
  assert.deepEqual(web.scalingCensus.mismatches, [
    {
      mobId: 90204,
      kind: 'chase',
      met: 120,
      rawRange: 51,
      originalF32: 142.8000030517578,
      webDouble: 142.8,
    },
    {
      mobId: 90205,
      kind: 'chase',
      met: 120,
      rawRange: 52,
      originalF32: 145.60000610351562,
      webDouble: 145.6,
    },
  ]);
});

test('E180 NPC 实表伤害、HP 死亡边界与低等级被动门对齐闭合', () => {
  const statRows =
    baselineEvidence.staticEvidence.tableGeometry.statBonus.selectedRows;
  const modelFor = (mobId, weaponMin = 0, weaponMax = 0) => {
    const mob =
      baselineEvidence.staticEvidence.selectedSamples.mobs.find(
        (entry) => entry.mobId === mobId,
      );
    return modelNpcDamage({
      level: mob.normalized.level.selected,
      handDamageMin: mob.normalized.handDamage.min,
      handDamageMax: mob.normalized.handDamage.max,
      dexterity: mob.normalized.stats.DEX,
      strength: mob.normalized.stats.STR,
      weaponDamageMin: weaponMin,
      weaponDamageMax: weaponMax,
      statBonusRows: statRows,
    });
  };
  assert.deepEqual(modelFor(10567).total, { min: 94, max: 105 });
  assert.deepEqual(modelFor(10288).total, { min: 103, max: 111 });
  assert.deepEqual(modelFor(10387).total, { min: 103, max: 116 });
  assert.deepEqual(modelFor(10567, 9, 11), {
    ...modelFor(10567, 9, 11),
    weaponTerm: { min: 0, max: 0 },
    total: { min: 94, max: 105 },
  });
  assert.deepEqual(modelFor(10288, 17, 21).weaponTerm, {
    min: 6,
    max: 8,
  });
  assert.deepEqual(modelFor(10288, 17, 21).total, {
    min: 109,
    max: 119,
  });
  assert.deepEqual(modelFor(10387, 23, 28).weaponTerm, {
    min: 22,
    max: 27,
  });
  assert.deepEqual(modelFor(10387, 23, 28).total, {
    min: 125,
    max: 143,
  });

  const nonlethal = modelHpDamageBoundary({
    hp: 100,
    damage: 94,
  });
  const exactZero = modelHpDamageBoundary({
    hp: 100,
    damage: 100,
  });
  const overkill = modelHpDamageBoundary({
    hp: 100,
    damage: 105,
  });
  assert.equal(nonlethal.hpAfter, 6);
  assert.equal(nonlethal.lethal, false);
  assert.equal(nonlethal.returnValue, 0);
  assert.equal(exactZero.hpAfter, 0);
  assert.equal(exactZero.lethal, true);
  assert.equal(exactZero.returnValue, 1);
  assert.equal(exactZero.overkill, 0);
  assert.equal(overkill.hpAfter, 0);
  assert.equal(overkill.damageApplied, 100);
  assert.equal(overkill.overkill, 5);

  const combat = baselineEvidence.webParity.combatSamples;
  assert.deepEqual(
    combat.map((entry) => [
      entry.mobId,
      entry.currentWeb.attackMin,
      entry.currentWeb.attackMax,
      entry.currentWeb.armor,
      entry.currentWeb.attackDelayMs,
      entry.currentWeb.range,
      entry.injectedWeaponWeb.attackMin,
      entry.injectedWeaponWeb.attackMax,
    ]),
    [
      [10567, 8, 8, 5, 1760, 10.15, 8, 9],
      [10288, 8, 9, 5, 1760, 17.8, 15, 17],
      [10387, 8, 9, 6, 2000, 28.6, 31, 37],
    ],
  );
  assert.ok(combat.every((entry) => entry.currentMatchesUnarmed === false));
  assert.ok(
    combat.every((entry) => entry.injectedWeaponMatchesOriginal === false),
  );
  assert.deepEqual(
    baselineEvidence.webParity.passiveGate.map((entry) => [
      entry.mobId,
      entry.webThreshold,
      entry.webPassiveWithSelectedLevel,
      entry.canonicalE104LowLevelGatePresent,
    ]),
    [
      [10567, 20, true, false],
      [10288, 20, false, false],
      [10387, 20, false, false],
    ],
  );
});

test('E180 实际经验修正、击杀奖励、53/50 分账和技能表偏移闭合', () => {
  const model = modelKillExperience({
    mobLevel: 20,
    expMod: 100,
    killerLevel: 19,
  });
  assert.equal(model.rawXp, 480);
  assert.equal(model.properXp, 404);
  assert.equal(model.correctedXp, 442);
  assert.equal(model.correction, 'half-excess-over-proper');
  assert.equal(model.totalXp, 441);
  assert.equal(model.xp, 265);
  assert.equal(model.skillXp, 176);

  const cases = baselineEvidence.modelEvidence.models.experienceCases;
  assert.deepEqual(
    cases.map((entry) => [
      entry.id,
      entry.model.rawXp,
      entry.model.properXp,
      entry.model.correctedXp,
      entry.model.totalXp,
      entry.model.xp,
      entry.model.skillXp,
    ]),
    [
      ['10567-lv1-killer1', 5, 5, 5, 8, 5, 3],
      ['10288-lv20-killer20', 480, 480, 480, 479, 287, 192],
      ['10288-lv20-killer19-mid', 480, 404, 442, 441, 265, 176],
      ['10288-lv20-killer1-cap', 480, 5, 6, 10, 6, 4],
      ['10387-lv50-killer50', 18704, 18704, 18704, 18703, 11222, 7481],
    ],
  );
  assert.ok(cases.every((entry) => entry.matchesExpected === true));
  assert.deepEqual(
    modelKillXpSplit({ totalExp: 53, skillPortion: 50 }),
    {
      totalExp: 53,
      skillPortion: 50,
      product32: 2650,
      skillDeduct: 26,
      characterDelta: 27,
      xp: 27,
      levelXp: 27,
      skillXp: 26,
    },
  );
  assert.deepEqual(
    baselineEvidence.webParity.splitUnderflowBoundary.web,
    {
      totalXp: 53,
      xp: 26,
      levelXp: 26,
      skillXp: 27,
      skillExpPortion: 50,
    },
  );
  assert.ok(
    baselineEvidence.webParity.rewardVectors.every(
      (entry) => entry.theCoreSevenFieldsMatch,
    ),
  );

  const requirements = loadedSkillRequirements();
  assert.deepEqual(
    [0, 1, 699, 700, 999, 1000].map((level) =>
      modelSkillRequirement({
        totalSkillLevel: level,
        loadedRequirements: requirements,
      }).requirement),
    [21, 31, 3900278946, 0, 0, 0],
  );
  const requirementForLevel = (level) =>
    modelSkillRequirement({
      totalSkillLevel: level,
      loadedRequirements: requirements,
    }).requirement;
  const oneLevel = modelApplySkillExperience(
    {
      totalSkillLevel: 0,
      availableSkillPoints: 0,
      skillExp: 0,
      reqSkillExp: 21,
    },
    21,
    requirementForLevel,
  );
  assert.equal(oneLevel.totalSkillLevel, 1);
  assert.equal(oneLevel.availableSkillPoints, 1);
  assert.equal(oneLevel.skillExp, 0);
  assert.equal(oneLevel.reqSkillExp, 31);
  const capped = modelApplySkillExperience(
    {
      totalSkillLevel: 999,
      availableSkillPoints: 999,
      skillExp: 0,
      reqSkillExp: 0,
    },
    100,
    requirementForLevel,
  );
  assert.equal(capped.totalSkillLevel, 1000);
  assert.equal(capped.skillExp, 0);
  assert.equal(capped.reqSkillExp, 0);
  assert.equal(capped.overflowDiscarded, 100);
  assert.equal(
    baselineEvidence.webParity.skillTableAudit.rowCount,
    300,
  );
  assert.equal(
    baselineEvidence.webParity.skillTableAudit.rowsRetaining4294967296,
    300,
  );
});

test('E180 CLI 无参等价 verify，并拒绝未知、重复与冲突参数', () => {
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
  assert.throws(() => parseCliArgs(['--bogus']), /unknown or positional/u);
  assert.throws(() => parseCliArgs(['--verify', '--verify']), /duplicate/u);
  assert.throws(
    () => parseCliArgs(['--verify', '--write']),
    /cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--write']),
    /cannot be combined/u,
  );

  let helpOutput = '';
  const help = runCli(['--help'], {
    stdout: (text) => {
      helpOutput += text;
    },
    stderr: () => {},
  });
  assert.equal(help.exitCode, 0);
  assert.equal(help.mode, 'help');
  assert.match(helpOutput, /--write/u);
  assert.match(helpOutput, /five-file E180/u);
  assert.match(helpOutput, /No arguments: identical to --verify/u);

  const cliWriteDirectory = temporaryDirectory('cli-double-write');
  let firstStdout = '';
  const first = runCli(['--write'], {
    outputDirectory: cliWriteDirectory,
    stdout: (text) => {
      firstStdout += text;
    },
    stderr: () => {},
  });
  assert.equal(first.exitCode, 0);
  assert.equal(first.mode, 'write');
  assert.equal(first.status, 'written-double-write-readback-verified');
  assert.equal(first.doubleWriteStable, true);
  assert.equal(first.readbackPasses, 2);
  assert.equal(first.verification.assertions, 148);
  const firstPins = pinDirectory(cliWriteDirectory);

  let secondStdout = '';
  const second = runCli(['--write'], {
    outputDirectory: cliWriteDirectory,
    stdout: (text) => {
      secondStdout += text;
    },
    stderr: () => {},
  });
  assert.equal(second.exitCode, 0);
  assert.equal(second.mode, 'write');
  assert.equal(secondStdout, firstStdout);
  assert.deepEqual(pinDirectory(cliWriteDirectory), firstPins);
  assert.deepEqual(loadDocuments(cliWriteDirectory), baselineDocuments);

  let noArgStdout = '';
  let noArgStderr = '';
  const noArg = runCli([], {
    outputDirectory: cliWriteDirectory,
    stdout: (text) => {
      noArgStdout += text;
    },
    stderr: (text) => {
      noArgStderr += text;
    },
  });
  assert.equal(noArg.exitCode, 0);
  assert.equal(noArg.mode, 'verify');
  assert.equal(noArg.noArg, true);
  assert.equal(noArgStderr, '');
  const parsed = JSON.parse(noArgStdout);
  assert.equal(noArgStdout, stableJson(parsed, 0));
  assert.equal(parsed.mode, 'verify');
  assert.equal(parsed.noArg, true);
  assert.equal(parsed.exactFileCount, 5);
  assert.equal(parsed.verification.assertions, 148);
  assert.equal(parsed.verification.failedAssertions, 0);
  assert.deepEqual(parsed.filePins, baselineWritten.filePins);
  assert.deepEqual(parsed.evidenceSummary.scalingMismatches, 2);

  for (const { args, message } of [
    { args: ['--bogus'], message: /unknown or positional/u },
    { args: ['--verify', '--write'], message: /cannot be combined/u },
    { args: ['--help', '--write'], message: /cannot be combined/u },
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

  const directHelp = spawnSync(process.execPath, [scriptPath, '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directHelp.status, 0);
  assert.equal(directHelp.stderr, '');
  assert.match(directHelp.stdout, /Usage: node/u);
  assert.match(directHelp.stdout, /No arguments: identical to --verify/u);

  const directError = spawnSync(process.execPath, [scriptPath, '--unknown'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directError.status, 1);
  assert.equal(directError.stdout, '');
  assert.match(directError.stderr, /unknown or positional argument/u);
});

test('E180 五件套对象不变量、缺失、额外与边界篡改拒绝闭合', () => {
  assert.doesNotThrow(() => assertBundleInvariants(diskBundle()));
  assert.equal(
    baselineDocuments['schema.json'].schema,
    SCHEMA_DOCUMENT_SCHEMA,
  );
  assert.equal(
    baselineDocuments['contract.json'].schema,
    CONTRACT_DOCUMENT_SCHEMA,
  );
  assert.equal(
    baselineDocuments['residuals.json'].schema,
    RESIDUALS_DOCUMENT_SCHEMA,
  );
  assert.equal(
    baselineDocuments['residuals.json'].counts.total,
    10,
  );

  const wrongManifest = structuredClone(baselineDocuments['manifest.json']);
  wrongManifest.selfExcluded = 'schema.json';
  assert.throws(
    () =>
      assertBundleInvariants(diskBundle({ manifest: wrongManifest })),
    /manifest self-exclusion mismatch/u,
  );
  const wrongResiduals = structuredClone(
    baselineDocuments['residuals.json'],
  );
  wrongResiduals.allOpen = false;
  assert.throws(
    () =>
      assertBundleInvariants(
        diskBundle({ residualsDocument: wrongResiduals }),
      ),
    /residuals must all stay open/u,
  );
  const wrongEvidence = structuredClone(baselineEvidence);
  wrongEvidence.verification.failedAssertions = 1;
  assert.throws(
    () => assertBundleInvariants(diskBundle({ evidence: wrongEvidence })),
    /assertion census mismatch/u,
  );
  const runtimeEvidence = structuredClone(baselineEvidence);
  runtimeEvidence.runtimeClaim = true;
  assert.throws(
    () => assertBundleInvariants(diskBundle({ evidence: runtimeEvidence })),
    /public\/static boundary mismatch/u,
  );
  const wrongSchema = structuredClone(
    baselineDocuments['schema.json'],
  );
  wrongSchema.webParityContract.scalingMismatchCount = 0;
  assert.throws(
    () =>
      assertBundleInvariants(
        diskBundle({ schemaDocument: wrongSchema }),
      ),
    /schema summary mismatch/u,
  );
  const wrongCensus = structuredClone(baselineEvidence);
  wrongCensus.webParity.scalingCensus.mismatchCount = 1;
  assert.throws(
    () => assertBundleInvariants(diskBundle({ evidence: wrongCensus })),
    /evidence census mismatch/u,
  );
  const missingFile = diskBundle();
  missingFile.files.delete('schema.json');
  assert.throws(
    () => assertBundleInvariants(missingFile),
    /exact file set mismatch/u,
  );
  assert.equal(
    typeof createBundle,
    'function',
  );
  assert.equal(MODEL_CONSTANTS.f32.percent01, 0.009999999776482582);
  assert.equal(MODEL_CONSTANTS.f32.percent02, 0.019999999552965164);
});

test('E180 缺失、额外、目录、文件根、junction 与篡改均拒绝', () => {
  assert.throws(
    () =>
      verifyE180OutputArtifacts({
        outputDirectory: temporaryDirectory('does-not-exist'),
      }),
    /output directory is missing/u,
  );

  const missingFile = copyBaseline('missing-file-output');
  fs.unlinkSync(path.join(missingFile, 'schema.json'));
  assert.throws(
    () => verifyE180OutputArtifacts({ outputDirectory: missingFile }),
    /missing output entries: schema\.json/u,
  );

  const extra = copyBaseline('extra-output');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyE180OutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/u,
  );

  const nested = copyBaseline('nested-output');
  fs.mkdirSync(path.join(nested, 'subdir'));
  assert.throws(
    () => verifyE180OutputArtifacts({ outputDirectory: nested }),
    /non-regular output entries: subdir/u,
  );

  const rootFile = temporaryDirectory('root-file-output');
  fs.writeFileSync(rootFile, 'not-a-directory');
  assert.throws(
    () => verifyE180OutputArtifacts({ outputDirectory: rootFile }),
    /output path is not a directory/u,
  );
  assert.throws(
    () => writeE180Artifacts({ outputDirectory: rootFile }),
    /output path is not a directory/u,
  );
  assert.equal(fs.readFileSync(rootFile, 'utf8'), 'not-a-directory');

  const linkTarget = temporaryDirectory('root-link-target');
  const rootLink = temporaryDirectory('root-link');
  fs.mkdirSync(linkTarget);
  createDirectoryLink(linkTarget, rootLink);
  assert.throws(
    () => verifyE180OutputArtifacts({ outputDirectory: rootLink }),
    /symlink-or-junction/u,
  );
  assert.throws(
    () => writeE180Artifacts({ outputDirectory: rootLink }),
    /symlink-or-junction/u,
  );
  assert.deepEqual(fs.readdirSync(linkTarget), []);

  const leafOutput = copyBaseline('leaf-link-output');
  const leafTarget = temporaryDirectory('leaf-link-target');
  fs.mkdirSync(leafTarget);
  const schemaPath = path.join(leafOutput, 'schema.json');
  fs.unlinkSync(schemaPath);
  createDirectoryLink(leafTarget, schemaPath);
  assert.throws(
    () => verifyE180OutputArtifacts({ outputDirectory: leafOutput }),
    /non-regular output entries: schema\.json/u,
  );

  const unsafeExtra = temporaryDirectory('unsafe-extra-output');
  fs.mkdirSync(unsafeExtra);
  fs.writeFileSync(path.join(unsafeExtra, 'keep.txt'), 'keep');
  assert.throws(
    () => writeE180Artifacts({ outputDirectory: unsafeExtra }),
    /unexpected output entries: keep\.txt/u,
  );
  assert.deepEqual(fs.readdirSync(unsafeExtra), ['keep.txt']);

  const unsafeNested = temporaryDirectory('unsafe-nested-output');
  fs.mkdirSync(path.join(unsafeNested, 'nested'), { recursive: true });
  assert.throws(
    () => writeE180Artifacts({ outputDirectory: unsafeNested }),
    /non-regular output entries: nested/u,
  );
  assert.deepEqual(fs.readdirSync(unsafeNested), ['nested']);

  const tampered = copyBaseline('tampered-output');
  const evidencePath = path.join(tampered, 'evidence.json');
  const original = fs.readFileSync(evidencePath);
  fs.writeFileSync(evidencePath, Buffer.concat([original, Buffer.from(' ')]));
  assert.throws(
    () => verifyE180OutputArtifacts({ outputDirectory: tampered }),
    /evidence\.json byte mismatch/u,
  );
  const repaired = writeE180Artifacts({ outputDirectory: tampered });
  assert.equal(repaired.mode, 'write');
  assert.equal(repaired.exactFileCount, 5);
  assert.deepEqual(fs.readFileSync(evidencePath), original);
  assert.equal(
    verifyE180OutputArtifacts({ outputDirectory: tampered }).exactFileCount,
    5,
  );
});

test('E180 临时目录隔离、静态只读实现、报告与已交付输出闭合', () => {
  const resolvedTempRoot = path.resolve(temporaryRoot);
  assert.equal(path.dirname(resolvedTempRoot), path.resolve(os.tmpdir()));
  assert.match(path.basename(resolvedTempRoot), /^gayax-e180-/u);
  assert.ok(
    !path
      .resolve(baselineDirectory)
      .startsWith(`${path.resolve(repoRoot)}${path.sep}`),
  );
  assert.ok(fs.existsSync(baselineDirectory));
  assert.ok(directoryLinks.length >= 2);

  const scriptText = fs.readFileSync(scriptPath, 'utf8');
  assert.doesNotMatch(
    scriptText,
    /from\s+['"](?:node:)?(?:child_process|http|https|net|tls|dgram|dns)['"]/u,
  );
  assert.doesNotMatch(scriptText, /\bfetch\s*\(/u);
  assert.equal((scriptText.match(/fs\.writeFileSync/gu) ?? []).length, 1);
  assert.equal((scriptText.match(/fs\.mkdirSync/gu) ?? []).length, 1);
  assert.doesNotMatch(
    scriptText,
    /fs\.(?:rmSync|unlinkSync|renameSync|copyFileSync)/u,
  );
  assert.match(scriptText, /function isDirectExecution\(\)/u);
  assert.match(scriptText, /realpathSync\.native\(scriptPath\)/u);
  assert.ok(fs.existsSync(testPath));
  assert.ok(fs.existsSync(reportPath));
  assert.equal(typeof verifyE180Evidence, 'function');
  assert.equal(
    sha256(fs.readFileSync(baselineDirectory + path.sep + 'schema.json')),
    baselineWritten.filePins['schema.json'].sha256,
  );

  const delivered = verifyE180OutputArtifacts();
  assert.equal(delivered.mode, 'verify');
  assert.equal(delivered.outputDirectory, OUTPUT_DIRECTORY);
  assert.equal(delivered.exactFileCount, 5);
  assert.equal(delivered.verification.assertions, 148);
  assert.equal(delivered.verification.failedAssertions, 0);
  assert.deepEqual(delivered.filePins, baselineWritten.filePins);
  assert.deepEqual(
    fs.readdirSync(OUTPUT_DIRECTORY).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.equal(delivered.evidenceSummary.scalingMismatches, 2);
  assert.equal(delivered.boundary.runtimeClaimed, false);
});
