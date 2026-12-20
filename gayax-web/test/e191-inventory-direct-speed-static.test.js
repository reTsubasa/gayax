import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';
import { isDeepStrictEqual } from 'node:util';

import {
  ARTIFACT_NAMES,
  BYTE_ANCHOR_SPECS,
  CALL_EDGE_SPECS,
  CONSTANT_SPECS,
  CONTENT_ARTIFACT_NAMES,
  CONTRACT_DOCUMENT_SCHEMA,
  E191_ERROR_CODES,
  E191Error,
  EVIDENCE_DOCUMENT_SCHEMA,
  FIXED_TIMESTAMP,
  FUNCTION_SPECS,
  INPUT_SPECS,
  ISSUE,
  MANIFEST_DOCUMENT_SCHEMA,
  MODEL_CONSTANTS,
  MODELS_DOCUMENT_SCHEMA,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESIDUALS,
  RESIDUALS_DOCUMENT_SCHEMA,
  ROUND_DATE,
  ROUND_INDEX,
  ROUTES,
  ROUTING_DOCUMENT_SCHEMA,
  SCRIPT_RELATIVE,
  STATUS,
  TARGET_ART_SPECS,
  TARGET_ITEM_SPECS,
  TEST_RELATIVE,
  WORK_ITEM,
  assertBundleInvariants,
  createBundle,
  filePin,
  inspectOutputDirectory,
  modelAreaRadiusZeroFallback,
  modelArt832BulletBoundary,
  modelCastArtEffectLoop,
  modelChangespeed,
  modelGeneralNonrandom,
  modelGeneralRandomE191,
  modelGetSpawnSkill,
  modelManaburn,
  modelResistDiceFormula,
  modelSaveBuffDestination,
  modelSpawnManaUpdate,
  parseCliArguments,
  runCli,
  sha256,
  stableJson,
  verifyE191Artifacts,
  verifyE191Evidence,
  verifyExpectedOutputs,
  writeE191Artifacts,
} from '../scripts/verify-e191-inventory-direct-speed-static.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(repoRoot, ...SCRIPT_RELATIVE.split('/'));
const testPath = path.join(repoRoot, ...TEST_RELATIVE.split('/'));
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE.split('/'));

function fileIdentity(buffer) {
  return {
    bytes: filePin(buffer).bytes,
    lines: filePin(buffer).lines,
    sha256: filePin(buffer).sha256,
  };
}

function outputHashes(directory) {
  return Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      fileIdentity(fs.readFileSync(path.join(directory, name))),
    ]),
  );
}

function copyOutput(name) {
  const target = path.join(temporaryRoot, name);
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  return target;
}

function workspaceSiblingNoise(directory) {
  const parent = path.dirname(directory);
  const baseName = path.basename(directory);
  return fs.readdirSync(parent).filter((entry) => (
    entry.startsWith('.gayax-e191-stage-')
    || entry.startsWith(`${baseName}.gayax-e191-backup-`)
  ));
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    try {
      fs.rmdirSync(linkPath);
    } catch {
      fs.rmSync(linkPath, { recursive: false, force: true });
    }
  }
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function runCliProcess(args, outputDirectory) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E191_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
}

function assertErrorCode(fn, code, pattern) {
  assert.throws(fn, (error) => {
    if (!(error instanceof E191Error) || error.code !== code) return false;
    return pattern ? pattern.test(error.message) : true;
  });
}

let temporaryRoot;
let baselineDirectory;
let baselineBundle;
let baselineHashes;
let baselineWrite;
let baselineEvidence;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e191-test-'));
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  baselineWrite = writeE191Artifacts({ outputDirectory: baselineDirectory });
  baselineBundle = createBundle();
  baselineHashes = outputHashes(baselineDirectory);
  baselineEvidence = baselineBundle.evidence;
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e191-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E191 identity, frozen metadata and readonly boundary are deterministic', () => {
  assert.equal(WORK_ITEM, 'E191');
  assert.equal(ISSUE, 201);
  assert.equal(ROUND_INDEX, 178);
  assert.equal(ROUND_DATE, '2026-12-20');
  assert.equal(FIXED_TIMESTAMP, '2026-12-20T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.deepEqual(ROUTES, ['RR-11']);
  assert.equal(OUTPUT_DIRECTORY_RELATIVE, 'gayax-web/output/reverse-e191-inventory-direct-speed');
  assert.equal(SCRIPT_RELATIVE, 'gayax-web/scripts/verify-e191-inventory-direct-speed-static.mjs');
  assert.equal(TEST_RELATIVE, 'gayax-web/test/e191-inventory-direct-speed-static.test.js');
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-178-RR-11-E191-背包直接效果与移速Buff最小可执行合同.md',
  );
  assert.deepEqual(ARTIFACT_NAMES, [
    'evidence.json',
    'item-art-routing.json',
    'direct-speed-models.json',
    'implementation-contract.json',
    'residuals.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_ARTIFACT_NAMES, ARTIFACT_NAMES.slice(0, 5));
  assert.deepEqual(
    [
      EVIDENCE_DOCUMENT_SCHEMA,
      ROUTING_DOCUMENT_SCHEMA,
      MODELS_DOCUMENT_SCHEMA,
      CONTRACT_DOCUMENT_SCHEMA,
      RESIDUALS_DOCUMENT_SCHEMA,
      MANIFEST_DOCUMENT_SCHEMA,
    ],
    [
      'gayax-e191-inventory-direct-speed-evidence-v1',
      'gayax-e191-inventory-direct-speed-routing-v1',
      'gayax-e191-inventory-direct-speed-models-v1',
      'gayax-e191-inventory-direct-speed-contract-v1',
      'gayax-e191-inventory-direct-speed-residuals-v1',
      'gayax-e191-inventory-direct-speed-manifest-v1',
    ],
  );
  assert.equal(INPUT_SPECS.length, 18);
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.id)).size, 18);
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size, 18);
  assert.equal(TARGET_ITEM_SPECS.length, 7);
  assert.equal(TARGET_ART_SPECS.length, 4);
  assert.equal(FUNCTION_SPECS.length, 26);
  assert.equal(BYTE_ANCHOR_SPECS.length, 75);
  assert.equal(CALL_EDGE_SPECS.length, 42);
  assert.equal(CONSTANT_SPECS.length, 13);
  assert.equal(RESIDUALS.length, 15);
  assert.deepEqual(
    RESIDUALS.map((residual) => residual.id),
    Array.from({ length: 15 }, (_, index) => `E191-R${String(index + 1).padStart(2, '0')}`),
  );
  assert.equal(RESIDUALS.every((residual) => residual.status === 'open'), true);
  assert.equal(new Set(RESIDUALS.map((residual) => residual.area)).size, 15);
  assert.deepEqual(MODEL_CONSTANTS.runtimeArtOffsets, {
    selection: 0x20,
    effectIds: 0x104,
    effectRadius: 0x114,
    effectMin: 0x11c,
    effectMax: 0x12c,
    bulletVisual1: 0x160,
  });
  assert.deepEqual(MODEL_CONSTANTS.playerKinds, [2, 0x16]);
  assert.deepEqual(MODEL_CONSTANTS.npcKinds, [4, 0x18]);
  assert.equal(MODEL_CONSTANTS.activeGateMask, 0x200);
  assert.equal(MODEL_CONSTANTS.kindMask, 0xfffe);
  assert.equal(READONLY_BOUNDARY.mode, 'strict-readonly-static-forensics');
  for (const [key, value] of Object.entries(READONLY_BOUNDARY)) {
    if (key !== 'mode') assert.equal(value, false, key);
  }
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');
  assert.equal(new E191Error('code', 'message').name, 'E191Error');
});

test('18 frozen inputs, Item/Art rows and 234 assertions verify end to end', () => {
  const evidence = verifyE191Evidence();
  assert.equal(evidence.verification.assertionsCount, 234);
  assert.equal(evidence.verification.passedAssertions, 234);
  assert.equal(evidence.verification.failedAssertions, 0);
  assert.equal(evidence.verification.failedAssertionIds.length, 0);
  assert.equal(evidence.verification.uniqueAssertionIds, 234);
  assert.equal(evidence.verification.staticAssertions, 200);
  assert.equal(evidence.verification.modelAssertions, 34);
  assert.deepEqual(evidence.verification.areas, {
    'cross.item-art': 7,
    dependency: 19,
    'elf.anchor': 75,
    'elf.call': 42,
    'elf.constant': 13,
    'elf.header': 1,
    'elf.route': 4,
    'elf.span': 26,
    'model.bullet': 2,
    'model.changespeed': 4,
    'model.effect-loop': 3,
    'model.mana': 5,
    'model.manaburn': 4,
    'model.nonrandom': 2,
    'model.radius': 2,
    'model.random': 2,
    'model.resist': 3,
    'model.save-destination': 4,
    'model.spawn-skill': 3,
    'table.art': 4,
    'table.item': 7,
    'table.schema': 2,
  });
  assert.equal(evidence.inputs.length, 18);
  assert.equal(evidence.staticEvidence.elf.header.entry, '0x0804a250');
  assert.equal(evidence.staticEvidence.elf.header.symbolCount, 3_862);
  assert.equal(evidence.staticEvidence.elf.spans.every((row) => row.pass), true);
  assert.equal(evidence.staticEvidence.elf.anchors.every((row) => row.pass), true);
  assert.equal(evidence.staticEvidence.elf.calls.every((row) => row.pass), true);
  assert.equal(evidence.staticEvidence.elf.constants.every((row) => row.pass), true);
  assert.deepEqual(
    evidence.staticEvidence.tables.item.targetRows.map((row) => [
      row.itemId,
      row.actual.artId,
    ]),
    [
      [1958, 10061],
      [41048, 832],
      [41049, 832],
      [41050, 4672],
      [41051, 4672],
      [41052, 1512],
      [41053, 1512],
    ],
  );
  assert.equal(
    evidence.staticEvidence.tables.item.targetRows.every((row) => row.pass),
    true,
  );
  assert.deepEqual(
    evidence.staticEvidence.tables.art.targetRows.map((row) => [
      row.artId,
      row.actual.state,
      row.actual.effects.map((slot) => slot.effect),
    ]),
    [
      [832, 255, [1, 0, 0, 0]],
      [1512, 253, [1, 0, 0, 0]],
      [4672, 255, [1, 24, 0, 0]],
      [10061, 255, [17, 0, 0, 0]],
    ],
  );
  for (const row of evidence.staticEvidence.tables.art.targetRows) {
    assert.equal(row.pass, true);
    assert.equal(row.actual.effects.every((slot) => slot.radius === 0), true);
    assert.equal(row.actual.effects.every((slot) => slot.time === 0), true);
  }
  const art832 = evidence.staticEvidence.artRoutes.find((row) => row.artId === 832);
  assert.equal(art832.route.route, 'bullet');
  assert.equal(art832.route.immediateAreaCast, false);
  assert.equal(art832.castMomentEffectExecution, 'bypassed-by-bullet-route');
  for (const artId of [1512, 4672, 10061]) {
    const route = evidence.staticEvidence.artRoutes.find((row) => row.artId === artId);
    assert.equal(route.route.selectionTarget, 'area_cast_art');
    assert.equal(route.areaRadiusFallback.fallbackToCasterSelf, true);
    assert.equal(route.castMomentEffectExecution, 'cast-art-loop');
  }
});

test('spawn-skill, general formulas, mana and save-destination models match native gates', () => {
  assert.deepEqual(
    modelGetSpawnSkill({
      spawnRawKind: 0x17,
      managerPresent: true,
      skillSlot: 3,
      baseSkill: 120,
      skillBonus: 0xfff6,
    }),
    {
      value: 110,
      kind: 'player',
      source: 'get_player_skill+spawn.c1e',
      bonusWord: 0xfff6,
    },
  );
  assert.deepEqual(
    modelGetSpawnSkill({
      spawnRawKind: 0x19,
      skillSlot: 2,
      baseSkill: 300,
      skillBonus: 7,
    }),
    {
      value: 307,
      kind: 'npc',
      source: 'get_npc_skill+spawn.c1e',
      bonusWord: 7,
    },
  );
  assert.deepEqual(
    modelGetSpawnSkill({
      spawnRawKind: 2,
      skillSlot: 0,
      baseSkill: 999,
      skillBonus: 0x10001,
    }),
    { value: -2, kind: null, source: null, bonusWord: 1 },
  );
  assert.deepEqual(
    modelGetSpawnSkill({ spawnRawKind: 0x1a, skillSlot: 1, skillBonus: 0 }),
    { value: -2, kind: null, source: null, bonusWord: 0 },
  );
  assert.deepEqual(
    modelGetSpawnSkill({ spawnPresent: false, skillSlot: 1 }),
    { value: -2, kind: null, source: null, bonusWord: 0 },
  );
  assert.deepEqual(
    modelGetSpawnSkill({
      spawnRawKind: 2,
      managerPresent: false,
      skillSlot: 1,
      baseSkill: 10,
    }),
    { value: -2, kind: 'player', source: null, bonusWord: 0 },
  );

  assert.deepEqual(
    modelGeneralNonrandom({
      skillValue: 5,
      minSkillValue: 2,
      minValue: 10,
      maxValue: 30,
      stat: 40,
    }),
    { amount: 5, interpolated: 70, product: 2_800, result: 27 },
  );
  assert.deepEqual(
    modelGeneralNonrandom({
      skillValue: -5,
      minSkillValue: 2,
      minValue: 10,
      maxValue: 30,
      stat: 40,
    }),
    { amount: 0, interpolated: -30, product: -1_200, result: -11 },
  );
  assert.deepEqual(
    modelGeneralRandomE191({
      skillValue: 10,
      minSkillValue: 0,
      minValue: 100,
      maxValue: 200,
      stat: 50,
      resistDice: 3,
      victimMultiplier: 1.5,
    }),
    {
      amount: 10,
      interpolated: 1_100,
      product: 55_000,
      resistScaled: 32,
      result: 48,
    },
  );
  assert.deepEqual(
    modelGeneralRandomE191({
      skillValue: 10,
      minSkillValue: 0,
      minValue: 100,
      maxValue: 200,
      stat: 50,
      resistDice: 0,
      victimMultiplier: 1.5,
    }),
    {
      amount: 10,
      interpolated: 1_100,
      product: 55_000,
      resistScaled: 0,
      result: 0,
    },
  );

  assert.deepEqual(
    modelSpawnManaUpdate({
      victimRawKind: 2,
      victimMana: 50,
      victimMaxMana: 100,
      delta: 0,
    }),
    {
      entered: false,
      applied: false,
      reason: 'delta-zero',
      manaBefore: 50,
      manaAfter: 50,
      changed: false,
      notified: false,
      notification: null,
    },
  );
  assert.equal(
    modelSpawnManaUpdate({
      victimRawKind: 0x17,
      victimMana: 80,
      victimMaxMana: 100,
      delta: -40,
    }).notified,
    true,
  );
  assert.deepEqual(
    modelSpawnManaUpdate({
      victimRawKind: 4,
      victimMana: 50,
      victimMaxMana: 100,
      delta: 70,
    }),
    {
      entered: true,
      applied: true,
      reason: null,
      manaBefore: 50,
      manaAfter: 100,
      changed: true,
      notified: false,
      notification: null,
    },
  );
  assert.equal(
    modelSpawnManaUpdate({
      victimRawKind: 2,
      victimMana: 10,
      victimMaxMana: 100,
      delta: -50,
    }).manaAfter,
    0,
  );
  assert.equal(
    modelSpawnManaUpdate({
      victimPresent: false,
      victimMana: 10,
      victimMaxMana: 100,
      delta: 5,
    }).reason,
    'victim-missing',
  );
  assert.equal(
    modelSpawnManaUpdate({
      victimRawKind: 2,
      victimMana: 100,
      victimMaxMana: 100,
      delta: 1,
    }).changed,
    false,
  );

  assert.deepEqual(
    modelSaveBuffDestination({
      victimRawKind: 2,
      statusSlot: 3,
      effectIndex: 1,
    }),
    {
      success: true,
      reason: null,
      kind: 'player',
      u16Offset: 0x10 + 0xc0 + (3 * 32 + 1) * 2,
      u32Offset: 0x18 + 0xc0 + (3 * 16 + 1) * 4,
    },
  );
  assert.deepEqual(
    modelSaveBuffDestination({
      victimRawKind: 0x19,
      statusSlot: 2,
      effectIndex: 0,
    }),
    {
      success: true,
      reason: null,
      kind: 'npc',
      u16Offset: 0x04 + 0x70 + (2 * 32 + 0) * 2,
      u32Offset: 0x0c + 0x70 + (2 * 16 + 0) * 4,
    },
  );
  assert.equal(
    modelSaveBuffDestination({
      victimRawKind: 2,
      statusSlot: 16,
      effectIndex: 3,
    }).success,
    true,
  );
  assert.equal(
    modelSaveBuffDestination({
      victimRawKind: 2,
      statusSlot: 17,
      effectIndex: 0,
    }).reason,
    'status-slot-out-of-range',
  );
  assert.equal(
    modelSaveBuffDestination({
      victimRawKind: 2,
      statusSlot: 0,
      effectIndex: 4,
    }).reason,
    'effect-index-out-of-range',
  );
  assert.equal(
    modelSaveBuffDestination({
      victimRawKind: 6,
      statusSlot: 0,
      effectIndex: 0,
    }).reason,
    'unsupported-victim-kind',
  );
  assert.equal(
    modelSaveBuffDestination({
      victimRawKind: 2,
      managerPresent: false,
      statusSlot: 0,
      effectIndex: 0,
    }).reason,
    'manager-missing',
  );
  assertErrorCode(
    () => modelSaveBuffDestination({
      victimRawKind: 2,
      statusSlot: 1.5,
      effectIndex: 0,
    }),
    E191_ERROR_CODES.INVALID_MODEL_INPUT,
    /statusSlot must be an integer/u,
  );
});

test('Art routing, effect-loop ordering, radius fallback and resist table stay explicit', () => {
  assert.deepEqual(modelArt832BulletBoundary({ bulletVisual: 2, selection: 4 }), {
    bulletVisual: 2,
    selection: 4,
    route: 'bullet',
    calls: ['make_bullet', 'add_bullet', 'spawn_bullet_msg'],
    immediateAreaCast: false,
    effect1AtCastMoment: false,
    hitRedispatchBoundary:
      'perform_bullet default branch calls area_cast_art; live flight/hit remains open',
  });
  for (const [selection, target, immediate] of [
    [1, 'area_cast_art', true],
    [2, 'group_cast_art', false],
    [3, 'area_cast_art_except_me', false],
    [5, 'groupselect_cast_art', false],
  ]) {
    const model = modelArt832BulletBoundary({ bulletVisual: 0, selection });
    assert.equal(model.route, 'selection-dispatch');
    assert.equal(model.selectionTarget, target);
    assert.equal(model.immediateAreaCast, immediate);
  }

  assert.deepEqual(
    modelCastArtEffectLoop({
      victimId: 'chosen',
      targetId: 'chosen',
      slots: [
        { slot: 2, effect: 24, min: 1, max: 2, time: 5 },
        { slot: 0, effect: 0, min: 100, max: 200 },
        { slot: 1, effect: 17, min: 10, max: 10 },
        { slot: 3, effect: 99, min: 1, max: 2 },
      ],
    }),
    {
      casterId: 'caster',
      victimId: 'chosen',
      targetId: 'chosen',
      executed: [
        {
          slot: 1,
          effect: 17,
          min: 10,
          max: 10,
          radius: 0,
          time: 0,
          kind: 'buff',
          dispatcher: 'do_buff_effect',
          handler: 'do_buff_effect_changespeed',
        },
        {
          slot: 3,
          effect: 99,
          min: 1,
          max: 2,
          radius: 0,
          time: 0,
          kind: 'unmodeled',
          dispatcher: null,
          handler: null,
        },
      ],
      skipped: [{ slot: 0, effect: 0, reason: 'zero-effect' }],
      delayed: [{ slot: 2, effect: 24, delayField: 5, targetId: 'chosen' }],
    },
  );
  assert.deepEqual(
    modelCastArtEffectLoop({
      victimId: 'caster',
      targetId: 'target',
      slots: [{ slot: 0, effect: 1, min: 0, max: 0 }],
    }).skipped,
    [{ slot: 0, effect: 1, reason: 'zero-min-non-target-victim' }],
  );

  const art4672 = TARGET_ART_SPECS.find((art) => art.artId === 4672);
  const art1512 = TARGET_ART_SPECS.find((art) => art.artId === 1512);
  const art10061 = TARGET_ART_SPECS.find((art) => art.artId === 10061);
  const loop4672 = modelCastArtEffectLoop({
    slots: art4672.effects.map((slot, slotIndex) => ({ slot: slotIndex, ...slot })),
  });
  assert.deepEqual(
    loop4672.executed.map((slot) => [slot.slot, slot.effect, slot.handler]),
    [
      [0, 1, 'do_direct_effect_healdmg'],
      [1, 24, 'do_direct_effect_manaburn'],
    ],
  );
  assert.deepEqual(loop4672.skipped.map((slot) => slot.slot), [2, 3]);
  assert.deepEqual(
    modelCastArtEffectLoop({
      slots: art1512.effects.map((slot, slotIndex) => ({ slot: slotIndex, ...slot })),
    }).executed.map((slot) => slot.effect),
    [1],
  );
  assert.deepEqual(
    modelCastArtEffectLoop({
      slots: art10061.effects.map((slot, slotIndex) => ({ slot: slotIndex, ...slot })),
    }).executed.map((slot) => [slot.effect, slot.handler]),
    [[17, 'do_buff_effect_changespeed']],
  );

  assert.deepEqual(modelAreaRadiusZeroFallback({ radius: 0, selection: 4 }), {
    radius: 0,
    selection: 4,
    scaledRadius: 0,
    fallbackToCasterSelf: true,
    castArtVictim: 'caster',
    candidateIterationBoundary: 'not-entered',
  });
  assert.deepEqual(modelAreaRadiusZeroFallback({ radius: 100, selection: 4 }), {
    radius: 100,
    selection: 4,
    scaledRadius: 100 * Math.fround(0.05),
    fallbackToCasterSelf: false,
    castArtVictim: null,
    candidateIterationBoundary: 'runtime-open',
  });
  assertErrorCode(
    () => modelAreaRadiusZeroFallback({ radius: 65_536 }),
    E191_ERROR_CODES.INVALID_MODEL_INPUT,
  );
  assert.deepEqual(modelResistDiceFormula(1), {
    rawVsResist: 1,
    mapped: true,
    element: 'fire',
    count: 17,
    sides: 5,
  });
  assert.deepEqual(modelResistDiceFormula(7), {
    rawVsResist: 7,
    mapped: true,
    element: 'irresistible',
    count: 33,
    sides: 2,
  });
  assert.deepEqual(modelResistDiceFormula(8), {
    rawVsResist: 8,
    mapped: false,
    element: null,
    count: 0,
    sides: 0,
  });
});

test('changespeed model preserves write-before-save, no rollback and hostile NPC hate', () => {
  assert.deepEqual(
    modelChangespeed({
      artHostile: 1,
      amount: 0,
      victimRawKind: 4,
    }),
    {
      gatePassed: true,
      reason: null,
      trace: ['calc_general_nonrandom'],
      amount: 0,
      speedBefore: 0,
      speedAfter: 0,
      wroteSpeed: false,
      saveAttempted: false,
      saveReturned: null,
      saveDestination: null,
      modspeedCalled: false,
      modspeedArg: null,
      standardHate: null,
      hate: null,
      memoryCall: null,
      stoppedAt: 'amount-zero',
    },
  );
  const computedZero = modelChangespeed({
    artHostile: 1,
    skillValue: 3,
    minSkillValue: 0,
    minValue: 0,
    maxValue: 0,
    stat: 99,
    victimRawKind: 4,
  });
  assert.equal(computedZero.amount, 0);
  assert.equal(computedZero.wroteSpeed, false);

  const saveFailure = modelChangespeed({
    artHostile: 1,
    amount: 27,
    speedBefore: 10,
    victimRawKind: 4,
    saveReturn: 0,
    casterLevel: 10,
  });
  assert.equal(saveFailure.speedAfter, 37);
  assert.equal(saveFailure.wroteSpeed, true);
  assert.equal(saveFailure.saveAttempted, true);
  assert.equal(saveFailure.saveReturned, 0);
  assert.equal(saveFailure.modspeedCalled, false);
  assert.equal(saveFailure.memoryCall, null);
  assert.equal(saveFailure.stoppedAt, 'save-failed');
  assert.equal(saveFailure.saveDestination.kind, 'npc');
  assert.deepEqual(saveFailure.saveArgs, {
    victim: 'victim',
    statusSlot: 0,
    effectIndex: 0,
    artEffectId: 17,
    amount: 27,
  });

  const hostileNpc = modelChangespeed({
    artHostile: 1,
    amount: 27,
    speedBefore: 10,
    victimRawKind: 0x19,
    saveReturn: true,
    casterLevel: 10,
  });
  assert.equal(hostileNpc.stoppedAt, 'completed');
  assert.equal(hostileNpc.modspeedCalled, true);
  assert.equal(hostileNpc.modspeedArg, 1);
  assert.equal(hostileNpc.standardHate, Math.pow(10, 1.5) * 0.4);
  assert.equal(hostileNpc.hate, 6);
  assert.deepEqual(hostileNpc.memoryCall, {
    call: 'npc_memory_spawn_hostile_action',
    target: 'caster',
    hate: 6,
    fourthArg: 0,
  });
  assert.deepEqual(
    hostileNpc.trace,
    [
      'calc_general_nonrandom',
      'write-victim+0xb98',
      'spawn_save_buff_result',
      'spawn_change_modspeed',
      'get_standard_hate_value',
      'npc_memory_spawn_hostile_action',
    ],
  );

  const friendlyNpc = modelChangespeed({
    artHostile: 2,
    amount: 27,
    speedBefore: 10,
    victimRawKind: 4,
    casterLevel: 10,
  });
  assert.equal(friendlyNpc.modspeedCalled, true);
  assert.equal(friendlyNpc.standardHate, null);
  assert.equal(friendlyNpc.memoryCall, null);
  const hostilePlayer = modelChangespeed({
    artHostile: 1,
    amount: 27,
    speedBefore: 10,
    victimRawKind: 0x17,
    casterLevel: 10,
  });
  assert.equal(hostilePlayer.saveDestination.kind, 'player');
  assert.equal(hostilePlayer.memoryCall, null);

  const destinationFailure = modelChangespeed({
    artHostile: 1,
    amount: 7,
    speedBefore: 10,
    victimRawKind: 4,
    managerPresent: false,
    saveReturn: 1,
  });
  assert.equal(destinationFailure.speedAfter, 17);
  assert.equal(destinationFailure.saveReturned, 0);
  assert.equal(destinationFailure.saveDestination.reason, 'manager-missing');
  assert.equal(destinationFailure.modspeedCalled, false);
  assert.equal(destinationFailure.stoppedAt, 'save-failed');

  for (const [patch, reason] of [
    [{ casterPresent: false }, 'caster-missing'],
    [{ victimPresent: false }, 'victim-missing'],
    [{ artPresent: false }, 'art-missing'],
    [{ effectIndex: 4 }, 'effect-index-out-of-range'],
    [{ statusSlot: 17 }, 'status-slot-out-of-range'],
    [{ casterFlags: 0x200 }, 'caster-active-gate-set'],
    [{ victimFlags: 0x200 }, 'victim-active-gate-set'],
  ]) {
    const result = modelChangespeed({
      artHostile: 1,
      amount: 10,
      victimRawKind: 4,
      ...patch,
    });
    assert.equal(result.gatePassed, false);
    assert.equal(result.reason, reason);
    assert.equal(result.wroteSpeed, false);
  }
  assertErrorCode(
    () => modelChangespeed({
      artHostile: 1,
      amount: 10,
      victimRawKind: 4,
      saveReturn: 2,
    }),
    E191_ERROR_CODES.INVALID_MODEL_INPUT,
    /saveReturn must be 0 or 1/u,
  );
});

test('manaburn model unconditionally calls mana update and still computes hate at delta zero', () => {
  const deltaZero = modelManaburn({
    artHostile: 1,
    amount: 0,
    victimMana: 80,
    victimMaxMana: 100,
    victimRawKind: 4,
    casterLevel: 10,
  });
  assert.equal(deltaZero.manaUpdateCalled, true);
  assert.equal(deltaZero.amount, 0);
  assert.equal(deltaZero.manaUpdate.entered, false);
  assert.equal(deltaZero.manaUpdate.reason, 'delta-zero');
  assert.equal(deltaZero.manaUpdate.notified, false);
  assert.equal(deltaZero.standardHate, Math.pow(10, 1.5) * 0.4);
  assert.equal(deltaZero.hate, 6);
  assert.deepEqual(deltaZero.memoryCall, {
    call: 'npc_memory_spawn_hostile_action',
    target: 'caster',
    hate: 6,
    fourthArg: 0,
  });
  assert.deepEqual(deltaZero.trace, [
    'calc_general_random',
    'spawn_mana_update',
    'get_standard_hate_value',
    'npc_memory_spawn_hostile_action',
  ]);

  const player = modelManaburn({
    artHostile: 1,
    amount: -40,
    victimMana: 80,
    victimMaxMana: 100,
    victimRawKind: 0x17,
    casterLevel: 10,
  });
  assert.equal(player.manaUpdate.manaAfter, 40);
  assert.equal(player.manaUpdate.notified, true);
  assert.equal(player.manaUpdate.notification, 'player_mana_update');
  assert.equal(player.memoryCall, null);

  const clamped = modelManaburn({
    artHostile: 2,
    skillValue: 10,
    minSkillValue: 0,
    minValue: 100,
    maxValue: 200,
    stat: 50,
    resistDice: 3,
    victimMultiplier: 1.5,
    victimMana: 80,
    victimMaxMana: 100,
    victimRawKind: 4,
    casterLevel: 10,
  });
  assert.equal(clamped.amount, 48);
  assert.equal(clamped.manaUpdate.manaAfter, 100);
  assert.equal(clamped.manaUpdate.changed, true);
  assert.equal(clamped.manaUpdate.notified, false);
  assert.equal(clamped.memoryCall, null);
  assert.equal(clamped.standardHate, Math.pow(10, 1.5) * 0.4);

  const lowerClamp = modelManaburn({
    artHostile: 1,
    amount: -200,
    victimMana: 20,
    victimMaxMana: 100,
    victimRawKind: 2,
    casterLevel: 1,
  });
  assert.equal(lowerClamp.manaUpdate.manaAfter, 0);
  assert.equal(lowerClamp.memoryCall, null);
  assert.equal(lowerClamp.hate, 0);

  for (const [patch, reason] of [
    [{ casterPresent: false }, 'caster-missing'],
    [{ victimPresent: false }, 'victim-missing'],
    [{ artPresent: false }, 'art-missing'],
    [{ effectIndex: 4 }, 'effect-index-out-of-range'],
    [{ casterFlags: 0x200 }, 'caster-active-gate-set'],
    [{ victimFlags: 0x200 }, 'victim-active-gate-set'],
  ]) {
    const result = modelManaburn({
      artHostile: 1,
      amount: 10,
      victimMana: 50,
      victimMaxMana: 100,
      victimRawKind: 4,
      ...patch,
    });
    assert.equal(result.gatePassed, false);
    assert.equal(result.reason, reason);
    assert.equal(result.manaUpdateCalled, false);
  }
  assertErrorCode(
    () => modelManaburn({
      artHostile: 1,
      amount: '10',
      victimMana: 50,
      victimMaxMana: 100,
      victimRawKind: 4,
    }),
    E191_ERROR_CODES.INVALID_MODEL_INPUT,
    /amount must be an integer/u,
  );
});

test('bundle invariants, canonical JSON and manifest self-exclusion are enforced', () => {
  assert.equal(assertBundleInvariants(baselineBundle), true);
  assert.equal(baselineBundle.documents['evidence.json'].schema, EVIDENCE_DOCUMENT_SCHEMA);
  assert.equal(baselineBundle.documents['implementation-contract.json'].schema, CONTRACT_DOCUMENT_SCHEMA);
  assert.equal(baselineBundle.documents['residuals.json'].allOpen, true);
  assert.equal(baselineBundle.documents['residuals.json'].counts.total, 15);
  assert.equal(baselineBundle.documents['residuals.json'].counts.open, 15);
  assert.equal(baselineBundle.documents['residuals.json'].counts.closed, 0);
  assert.deepEqual(
    baselineBundle.documents['implementation-contract.json'].residualSummary.ids,
    RESIDUALS.map((row) => row.id),
  );
  assert.equal(
    baselineBundle.documents['implementation-contract.json'].implementationRequirements.length,
    6,
  );
  assert.equal(
    baselineBundle.documents['implementation-contract.json'].explicitNonClaims.length,
    6,
  );
  assert.equal(
    baselineBundle.documents['item-art-routing.json'].runtimeArtLayout.offsets.effectRadius,
    0x114,
  );
  assert.equal(
    baselineBundle.documents['item-art-routing.json'].runtimeArtLayout.offsets.effectMin,
    0x11c,
  );
  assert.equal(
    baselineBundle.documents['item-art-routing.json'].bulletMessageContract.opcode,
    0x99,
  );
  assert.equal(baselineBundle.manifest.selfExcluded, 'manifest.json');
  assert.equal(Object.hasOwn(baselineBundle.manifest.outputs, 'manifest.json'), false);
  assert.deepEqual(
    Object.keys(baselineBundle.manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    baselineBundle.manifest.script,
    filePin(fs.readFileSync(scriptPath)),
  );
  assert.equal(
    isDeepStrictEqual(
      baselineBundle.manifest,
      JSON.parse(baselineBundle.files.get('manifest.json').toString('utf8')),
    ),
    true,
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = baselineBundle.files.get(name);
    const text = buffer.toString('utf8');
    assert.equal(stableJson(JSON.parse(text)), text, name);
    assert.equal(text.endsWith('\n'), true, name);
  }
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const pin = baselineBundle.manifest.outputs[name];
    assert.deepEqual(
      { bytes: pin.bytes, lines: pin.lines, sha256: pin.sha256 },
      baselineHashes[name],
    );
  }

  const badManifest = structuredClone(baselineBundle.manifest);
  badManifest.status = 'runtime-closed';
  const badFiles = new Map(baselineBundle.files);
  badFiles.set('manifest.json', Buffer.from(stableJson(badManifest), 'utf8'));
  assertErrorCode(
    () => assertBundleInvariants({
      ...baselineBundle,
      manifest: badManifest,
      files: badFiles,
    }),
    E191_ERROR_CODES.ARTIFACT_INVARIANT_FAILED,
    /manifest-metadata/u,
  );
  const missingFiles = new Map(baselineBundle.files);
  missingFiles.delete('residuals.json');
  assertErrorCode(
    () => assertBundleInvariants({
      ...baselineBundle,
      files: missingFiles,
    }),
    E191_ERROR_CODES.ARTIFACT_INVARIANT_FAILED,
    /exact-files/u,
  );
});

test('output gate rejects extra, missing, tampered, directory, file and junction entries', () => {
  const baselineReadback = verifyExpectedOutputs(baselineDirectory, baselineBundle);
  assert.equal(baselineReadback.checked, 6);
  assert.equal(baselineReadback.matched, 6);
  assert.deepEqual(
    baselineReadback.entries.map((entry) => entry.name),
    ARTIFACT_NAMES,
  );
  assert.equal(inspectOutputDirectory(baselineDirectory).exact, true);

  const extra = copyOutput('extra');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  const extraShape = inspectOutputDirectory(extra);
  assert.equal(extraShape.exact, false);
  assert.deepEqual(extraShape.extra, ['extra.txt']);
  assertErrorCode(
    () => verifyE191Artifacts({ outputDirectory: extra }),
    E191_ERROR_CODES.OUTPUT_INVALID,
    /output exact-set mismatch/u,
  );
  assertErrorCode(
    () => writeE191Artifacts({ outputDirectory: extra }),
    E191_ERROR_CODES.OUTPUT_INVALID,
    /not the exact E191 set/u,
  );
  assert.equal(fs.existsSync(path.join(extra, 'extra.txt')), true);

  const missing = copyOutput('missing');
  fs.rmSync(path.join(missing, 'residuals.json'));
  const missingShape = inspectOutputDirectory(missing);
  assert.deepEqual(missingShape.missing, ['residuals.json']);
  assertErrorCode(
    () => verifyE191Artifacts({ outputDirectory: missing }),
    E191_ERROR_CODES.OUTPUT_INVALID,
    /output exact-set mismatch/u,
  );

  const tampered = copyOutput('tampered');
  const tamperedPath = path.join(tampered, 'direct-speed-models.json');
  fs.appendFileSync(tamperedPath, ' ');
  assert.equal(inspectOutputDirectory(tampered).exact, true);
  assertErrorCode(
    () => verifyE191Artifacts({ outputDirectory: tampered }),
    E191_ERROR_CODES.OUTPUT_INVALID,
    /output bytes differ: direct-speed-models\.json/u,
  );

  const directoryEntry = copyOutput('directory-entry');
  fs.rmSync(path.join(directoryEntry, 'evidence.json'));
  fs.mkdirSync(path.join(directoryEntry, 'evidence.json'));
  const directoryShape = inspectOutputDirectory(directoryEntry);
  assert.deepEqual(directoryShape.invalid, [
    { name: 'evidence.json', reason: 'directory' },
  ]);
  assertErrorCode(
    () => verifyExpectedOutputs(directoryEntry, baselineBundle),
    E191_ERROR_CODES.OUTPUT_INVALID,
    /output exact-set mismatch/u,
  );

  const absent = path.join(temporaryRoot, 'absent');
  assert.deepEqual(
    inspectOutputDirectory(absent, { allowMissing: true }),
    {
      directory: absent,
      exists: false,
      exact: true,
      entries: [],
      extra: [],
      missing: [...ARTIFACT_NAMES],
      invalid: [],
    },
  );
  assertErrorCode(
    () => inspectOutputDirectory(absent),
    E191_ERROR_CODES.OUTPUT_INVALID,
    /output directory unavailable/u,
  );
  assertErrorCode(
    () => verifyExpectedOutputs(absent, baselineBundle),
    E191_ERROR_CODES.OUTPUT_INVALID,
    /output directory unavailable/u,
  );

  const plainFile = path.join(temporaryRoot, 'plain-file');
  fs.writeFileSync(plainFile, 'not-a-directory');
  assertErrorCode(
    () => inspectOutputDirectory(plainFile),
    E191_ERROR_CODES.OUTPUT_INVALID,
    /not a real directory/u,
  );

  const rootLink = path.join(temporaryRoot, 'root-junction');
  createDirectoryLink(baselineDirectory, rootLink);
  try {
    assertErrorCode(
      () => inspectOutputDirectory(rootLink),
      E191_ERROR_CODES.OUTPUT_INVALID,
      /not a real directory/u,
    );
  } finally {
    removeLink(rootLink);
  }

  const leafLink = copyOutput('leaf-junction');
  const leafPath = path.join(leafLink, 'manifest.json');
  fs.rmSync(leafPath);
  createDirectoryLink(baselineDirectory, leafPath);
  try {
    assert.deepEqual(inspectOutputDirectory(leafLink).invalid, [
      { name: 'manifest.json', reason: 'symlink-or-junction' },
    ]);
    assertErrorCode(
      () => verifyExpectedOutputs(leafLink, baselineBundle),
      E191_ERROR_CODES.OUTPUT_INVALID,
      /output exact-set mismatch/u,
    );
  } finally {
    removeLink(leafPath);
  }
});

test('double build and repeated atomic writes are byte-stable with no stage noise', () => {
  assert.equal(baselineWrite.mode, 'write');
  assert.equal(baselineWrite.buildPasses, 2);
  assert.equal(baselineWrite.writePasses, 2);
  assert.equal(baselineWrite.stageReadback.checked, 6);
  assert.equal(baselineWrite.stageReadback.matched, 6);
  assert.equal(baselineWrite.readback.checked, 6);
  assert.equal(baselineWrite.readback.matched, 6);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);
  assert.deepEqual(outputHashes(baselineDirectory), baselineHashes);

  const replay = createBundle();
  for (const name of ARTIFACT_NAMES) {
    assert.equal(replay.files.get(name).equals(baselineBundle.files.get(name)), true, name);
  }

  const rewritten = writeE191Artifacts({ outputDirectory: baselineDirectory });
  assert.equal(rewritten.readback.checked, 6);
  assert.equal(rewritten.readback.matched, 6);
  assert.deepEqual(outputHashes(baselineDirectory), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(baselineDirectory), []);
});

test('CLI parser and process modes enforce fail-closed read/write boundaries', () => {
  assert.deepEqual(parseCliArguments([], {}), {
    mode: 'readback',
    outputDirectory: path.resolve(
      repoRoot,
      ...OUTPUT_DIRECTORY_RELATIVE.split('/'),
    ),
    noArg: true,
  });
  assert.deepEqual(
    parseCliArguments(['--write'], { GAYAX_E191_OUTPUT_DIR: temporaryRoot }),
    {
      mode: 'write',
      outputDirectory: path.resolve(temporaryRoot),
      noArg: false,
    },
  );
  assert.equal(parseCliArguments(['--help'], {}).mode, 'help');
  assertErrorCode(
    () => parseCliArguments(['--write', '--verify'], {}),
    E191_ERROR_CODES.CLI_ARGUMENT_INVALID,
    /expected at most one mode argument/u,
  );
  assertErrorCode(
    () => parseCliArguments(['--unknown'], {}),
    E191_ERROR_CODES.CLI_ARGUMENT_INVALID,
    /expected --verify, --write or --help/u,
  );

  const memoryOut = [];
  const memoryErr = [];
  const memoryHelp = runCli(['--help'], {
    environment: {},
    stdout: (text) => memoryOut.push(text),
    stderr: (text) => memoryErr.push(text),
  });
  assert.equal(memoryHelp.mode, 'help');
  assert.equal(memoryHelp.exitCode, 0);
  assert.equal(memoryErr.length, 0);
  assert.match(memoryOut.join(''), /^Usage: node gayax-web\/scripts\/verify-e191/u);
  const memoryBad = runCli(['--bad'], {
    environment: {},
    stdout: (text) => memoryOut.push(text),
    stderr: (text) => memoryErr.push(text),
  });
  assert.equal(memoryBad.mode, 'error');
  assert.equal(memoryBad.exitCode, 1);
  assert.match(
    memoryErr.join(''),
    /^E191Error: cli-argument-invalid: expected --verify, --write or --help;/u,
  );

  const cliOutput = path.join(temporaryRoot, 'cli-output');
  const help = runCliProcess(['--help'], cliOutput);
  assert.equal(help.status, 0, help.stderr);
  assert.equal(help.stderr, '');
  assert.match(help.stdout, /Usage: node/u);
  assert.equal(fs.existsSync(cliOutput), false);

  const write = runCliProcess(['--write'], cliOutput);
  assert.equal(write.status, 0, write.stderr);
  assert.equal(write.stderr, '');
  const writeJson = JSON.parse(write.stdout);
  assert.equal(writeJson.mode, 'write');
  assert.equal(writeJson.noArg, false);
  assert.equal(writeJson.buildPasses, 2);
  assert.equal(writeJson.writePasses, 2);
  assert.equal(writeJson.readback.checked, 6);
  assert.equal(writeJson.readback.matched, 6);
  assert.deepEqual(outputHashes(cliOutput), baselineHashes);

  const verifyDefault = runCliProcess([], cliOutput);
  assert.equal(verifyDefault.status, 0, verifyDefault.stderr);
  assert.equal(verifyDefault.stderr, '');
  const verifyJson = JSON.parse(verifyDefault.stdout);
  assert.equal(verifyJson.mode, 'readback');
  assert.equal(verifyJson.noArg, true);
  assert.equal(verifyJson.readback.checked, 6);
  assert.equal(verifyJson.readback.matched, 6);

  fs.writeFileSync(path.join(cliOutput, 'extra.txt'), 'x');
  const unsafe = runCliProcess(['--verify'], cliOutput);
  assert.equal(unsafe.status, 1);
  assert.equal(unsafe.stdout, '');
  assert.match(unsafe.stderr, /^E191Error: output-invalid:/u);
});

test('E191 report and deliverables exist and state the retained evidence boundary', () => {
  assert.equal(fs.existsSync(scriptPath), true);
  assert.equal(fs.existsSync(testPath), true);
  assert.equal(fs.existsSync(reportPath), true);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.match(report, /E191/u);
  assert.match(report, /Issue\s+`?#201`?/u);
  assert.match(report, /18/u);
  assert.match(report, /234\/234/u);
  assert.match(report, /E191-R01\.\.E191-R15/u);
  assert.match(report, /runtimeClaim=false/u);
  assert.match(report, /staticOnly=true/u);
  for (const token of [
    '41048',
    '41053',
    '1958',
    '832',
    '1512',
    '4672',
    '10061',
    '0x114',
    '0xb98',
    'player_mana_update',
  ]) {
    assert.match(report, new RegExp(token, 'u'), token);
  }
});
