import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { WebSocket } from 'ws';

import { config } from '../src/config.js';
import {
  advanceSpellbookForSkill,
  buildCombatArtPlan,
  collectNewScribeArtIds,
  loadCombatArtCatalog,
  rebuildSpellbookFromSkills,
  resolveCombatArtSelection,
  resolveDefaultArtId,
  upgradeScribedArtIds,
} from '../src/combat-art.js';
import {
  combatArtSummary,
  getCombatArtSound,
} from '../src/combat-art-assets.js';
import {
  isMobHostile,
  resolveE99DirectionCheck,
} from '../src/gameplay-engine.js';
import { createApplication } from '../src/server.js';
import { getStarterVillages } from '../src/travel-network.js';
import { canOccupy } from '../src/worlds.js';
import { importCombatArt } from '../scripts/import-gayax-combat-art.js';
import { readLegacyTableBuffers } from '../scripts/legacy-mysql.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const metadataPath = path.join(projectRoot, 'imports', 'gayax-combat-art.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-combat-art.manifest.json',
);
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-combat-art');
const frmPath = path.join(archiveRoot, 'source', 'Art.frm');
const mydPath = path.join(archiveRoot, 'source', 'Art.MYD');
const soundRoot = path.join(archiveRoot, 'source', 'sound');

const EXPECTED_SOURCE_SHA = Object.freeze({
  frm: '98887c74727ef9526a6cda4c12d61d8d99ffc1d13cc5c334646eccc983b663b9',
  myd: 'a024ac84d5bb547806aba9368d9deedbcddc72ced355be71ae9dadf4052c6389',
  metadata: 'dc1c5a1e5f6cab43df0dc0030bb1054ea8fd9e8f19eaf764287b321f367576a7',
  wavAggregate: 'd9ac31bda18965ef86a8fabde8e84a6cc7fac4e992665382512a26aaccfa82f1',
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function httpRequest(
  baseUrl,
  rawPath,
  { method = 'GET', headers = {}, body = null } = {},
) {
  const base = new URL(baseUrl);
  const payload = body === null || body === undefined
    ? null
    : Buffer.isBuffer(body)
      ? body
      : Buffer.from(body);
  const requestHeaders = { ...headers };
  if (payload && requestHeaders['Content-Length'] === undefined) {
    requestHeaders['Content-Length'] = payload.length;
  }
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: base.hostname,
        port: base.port,
        path: rawPath,
        method,
        headers: requestHeaders,
        agent: false,
      },
      (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => resolve({
          status: response.statusCode,
          headers: response.headers,
          body: Buffer.concat(chunks),
        }));
      },
    );
    request.on('error', reject);
    if (payload) request.write(payload);
    request.end();
  });
}

async function jsonRequest(baseUrl, rawPath, options = {}) {
  const headers = { ...(options.headers ?? {}) };
  let body = null;
  if (options.body !== undefined) {
    body = JSON.stringify(options.body);
    headers['Content-Type'] = 'application/json';
  }
  const response = await httpRequest(baseUrl, rawPath, {
    ...options,
    headers,
    body,
  });
  return {
    status: response.status,
    headers: response.headers,
    data: response.body.length > 0
      ? JSON.parse(response.body.toString('utf8'))
      : null,
  };
}

function assertRiffWave(buffer, label) {
  assert.ok(buffer.length >= 12, `${label} 长度不足`);
  assert.equal(buffer.toString('ascii', 0, 4), 'RIFF', label);
  assert.equal(buffer.toString('ascii', 8, 12), 'WAVE', label);
  assert.equal(buffer.readUInt32LE(4) + 8, buffer.length, `${label} RIFF 长度`);
}

test('Art 表全量归档、视觉与声音闭合边界及 3141 规范化可复现', () => {
  const manifest = readJson(manifestPath);
  const metadata = loadCombatArtCatalog({ reload: true });
  const frm = fs.readFileSync(frmPath);
  const myd = fs.readFileSync(mydPath);
  const metadataBuffer = fs.readFileSync(metadataPath);

  assert.equal(metadata.format, 'gayax-combat-art-catalog-v1');
  assert.equal(sha256(frm), EXPECTED_SOURCE_SHA.frm);
  assert.equal(sha256(myd), EXPECTED_SOURCE_SHA.myd);
  assert.equal(sha256(metadataBuffer), EXPECTED_SOURCE_SHA.metadata);
  assert.equal(manifest.outputSha256, EXPECTED_SOURCE_SHA.metadata);
  assert.equal(manifest.outputBytes, metadataBuffer.length);
  assert.equal(metadataBuffer.length, 32_324_872);
  assert.deepEqual(manifest.counts, {
    artRows: 3889,
    placeholderRows: 1,
    activeArtRows: 3888,
    matchedClientArtRecords: 3888,
    skillIds: 33,
    scribeTypes: {
      0: 27,
      1: 1486,
      2: 380,
      3: 1721,
      4: 224,
      5: 50,
    },
    styles: {
      0: 98,
      1: 3055,
      2: 595,
      4: 10,
      5: 130,
    },
    stageVisualReferences: 6388,
    stageSoundReferences: 4825,
    referencedVisualIds: 153,
    resolvedVisualIds: 152,
    missingVisualIds: 1,
    referencedSoundIds: 60,
    mappedSoundIds: 54,
    resolvedSoundIds: 54,
    missingSoundIds: 6,
    wavFiles: 54,
    wavBytes: 6_999_334,
    startsWithUnresolvedVisuals: 10,
    startsWithUnresolvedSounds: 128,
    defaultClassMappings: 6,
  });
  assert.equal(metadata.inputs.table.recordLength, 624);
  assert.equal(metadata.inputs.table.columns, 162);
  assert.equal(metadata.inputs.table.physicalRows, 3889);
  assert.equal(metadata.inputs.table.activeRows, 3889);
  assert.deepEqual(metadata.inputs.table.activeStates, [255, 253]);
  assert.deepEqual(metadata.inputs.table.statusCounts, {
    253: 2155,
    255: 1734,
  });

  const defaultStateTable = readLegacyTableBuffers(frm, myd);
  assert.equal(defaultStateTable.rows.length, 1734);
  assert.equal(defaultStateTable.physicalRowCount, 3889);
  const allArtRows = readLegacyTableBuffers(frm, myd, {
    activeStates: [0xff, 0xfd],
  });
  assert.equal(allArtRows.rows.length, 3889);
  assert.equal(allArtRows.rows.filter((row) => row.ArtID === 0).length, 1);
  assert.ok(allArtRows.rows.some((row) => row.ArtID === 3141));
  assert.throws(
    () => readLegacyTableBuffers(frm, myd, { activeStates: [256] }),
    /activeStates/,
  );

  assert.deepEqual(
    metadata.missing.visualAssets,
    [{ visualId: 108, status: 'missing', reason: 'nif-and-png-missing' }],
  );
  assert.deepEqual(
    metadata.missing.soundAssets.map((entry) => entry.soundId),
    [23, 55, 617, 618, 619, 620],
  );
  assert.ok(
    metadata.missing.soundAssets.every((entry) => (
      entry.reason === 'spellsound-mapping-missing'
      && entry.mappingFileName === null
    )),
  );
  assert.deepEqual(
    metadata.missing.startsWithUnresolvedVisuals,
    [3151, 3152, 3153, 3154, 3155, 3156, 3157, 3158, 3159, 3160],
  );
  const visual107 = metadata.visualAssets.find((entry) => entry.visualId === 107);
  assert.equal(visual107.status, 'resolved');
  assert.equal(visual107.nif.fileName, '0107.nif');
  assert.deepEqual(
    visual107.pngFrames.map((frame) => frame.fileName),
    ['0107_00.png', '0107_01.png', '0107_02.png', '0107_03.png'],
  );
  const visual108 = metadata.visualAssets.find((entry) => entry.visualId === 108);
  assert.equal(visual108.status, 'missing');
  assert.equal(visual108.missingReason, 'nif-and-png-missing');
  assert.equal(visual108.nif, null);
  assert.deepEqual(visual108.pngFrames, []);

  const art3141 = metadata.arts.find((entry) => entry.artId === 3141);
  assert.ok(art3141);
  assert.equal(art3141.placeholder, false);
  assert.equal(art3141.normalized.skillId, 80);
  assert.equal(art3141.normalized.minSkillValue, 9);
  assert.equal(art3141.normalized.maxSkillValue, 12);
  assert.equal(art3141.normalized.styleKey, 'magic');
  assert.equal(art3141.normalized.scribeTypeKey, 'new');
  assert.equal(art3141.normalized.classAll, true);
  assert.equal(art3141.normalized.classMaskRaw, 256);
  assert.equal(art3141.normalized.classMaskRuntime, 255);
  assert.equal(art3141.normalized.hostileKey, 'FALSE');
  assert.equal(art3141.normalized.selectionKey, 'self');
  assert.equal(art3141.normalized.vsResistKey, 'physical');
  assert.equal(art3141.normalized.bulletSpeed, 3000);
  assert.equal(art3141.normalized.animationIds.cast, 54);
  assert.deepEqual(art3141.normalized.soundIds, {
    start: 0,
    charge: 0,
    cast: 0,
    hit: 0,
    end: 0,
  });
  const cast3141 = art3141.stages.find((stage) => stage.name === 'cast');
  assert.deepEqual(cast3141.visuals, [{
    slot: 1,
    visualId: 107,
    start: 7,
    end: 16,
    status: 'resolved',
    missingReason: null,
  }]);
  assert.deepEqual(art3141.unresolved, []);

  const resolvedSounds = metadata.sounds.filter(
    (entry) => entry.status === 'resolved',
  );
  assert.equal(resolvedSounds.length, 54);
  const wavNames = fs.readdirSync(soundRoot)
    .filter((fileName) => fileName.toLowerCase().endsWith('.wav'))
    .sort();
  assert.deepEqual(
    wavNames,
    resolvedSounds.map((entry) => entry.fileName).sort(),
  );
  const aggregate = createHash('sha256');
  let totalWavBytes = 0;
  for (const sound of resolvedSounds) {
    const soundPath = path.join(projectRoot, sound.output);
    const bytes = fs.readFileSync(soundPath);
    assertRiffWave(bytes, sound.fileName);
    assert.equal(bytes.length, sound.bytes, sound.fileName);
    assert.equal(sha256(bytes), sound.sha256, sound.fileName);
    assert.equal(sound.url, `/api/combat-art/sounds/${sound.fileName}`);
    totalWavBytes += bytes.length;
    aggregate.update(`${sound.soundId}:${sound.fileName}:${sound.sha256}\n`);
  }
  assert.equal(totalWavBytes, 6_999_334);
  assert.equal(manifest.archive.sounds.bytes, totalWavBytes);
  assert.equal(manifest.archive.sounds.files, 54);
  assert.equal(manifest.archive.sounds.aggregateSha256, EXPECTED_SOURCE_SHA.wavAggregate);
  assert.equal(aggregate.digest('hex'), EXPECTED_SOURCE_SHA.wavAggregate);
});

test('Art 导入器在临时目录确定性重建同一归档与 54 个 WAV', () => {
  const existingManifestBuffer = fs.readFileSync(manifestPath);
  const existingManifest = JSON.parse(existingManifestBuffer.toString('utf8'));
  const existingMetadataBuffer = fs.readFileSync(metadataPath);
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-combat-art-'));
  try {
    const result = importCombatArt({ outputProjectRoot: tempRoot });
    assert.ok(result.manifestBuffer.equals(existingManifestBuffer));
    assert.deepEqual(result.manifest, existingManifest);
    assert.equal(result.manifest.outputBytes, 32_324_872);
    assert.equal(result.manifest.outputSha256, EXPECTED_SOURCE_SHA.metadata);

    const tempMetadataPath = path.join(
      tempRoot,
      'imports',
      'gayax-combat-art.json',
    );
    const tempManifestPath = path.join(
      tempRoot,
      'imports',
      'gayax-combat-art.manifest.json',
    );
    const tempMetadataBuffer = fs.readFileSync(tempMetadataPath);
    const tempManifestBuffer = fs.readFileSync(tempManifestPath);
    assert.equal(tempMetadataBuffer.length, existingMetadataBuffer.length);
    assert.equal(sha256(tempMetadataBuffer), EXPECTED_SOURCE_SHA.metadata);
    assert.ok(tempMetadataBuffer.equals(existingMetadataBuffer));
    assert.ok(tempManifestBuffer.equals(existingManifestBuffer));

    const tempFrm = fs.readFileSync(
      path.join(tempRoot, 'imports', 'gayax-combat-art', 'source', 'Art.frm'),
    );
    const tempMyd = fs.readFileSync(
      path.join(tempRoot, 'imports', 'gayax-combat-art', 'source', 'Art.MYD'),
    );
    assert.equal(sha256(tempFrm), EXPECTED_SOURCE_SHA.frm);
    assert.equal(sha256(tempMyd), EXPECTED_SOURCE_SHA.myd);
    assert.equal(tempFrm.length, 16_831);
    assert.equal(tempMyd.length, 2_426_736);

    const tempSoundRoot = path.join(
      tempRoot,
      'imports',
      'gayax-combat-art',
      'source',
      'sound',
    );
    const tempWavs = fs.readdirSync(tempSoundRoot)
      .filter((fileName) => fileName.toLowerCase().endsWith('.wav'))
      .sort();
    assert.equal(tempWavs.length, 54);
    let bytesTotal = 0;
    for (const fileName of tempWavs) {
      const bytes = fs.readFileSync(path.join(tempSoundRoot, fileName));
      assertRiffWave(bytes, fileName);
      bytesTotal += bytes.length;
    }
    assert.equal(bytesTotal, 6_999_334);
    assert.equal(result.manifest.archive.frm.sha256, EXPECTED_SOURCE_SHA.frm);
    assert.equal(result.manifest.archive.myd.sha256, EXPECTED_SOURCE_SHA.myd);
    assert.equal(
      result.manifest.archive.sounds.aggregateSha256,
      EXPECTED_SOURCE_SHA.wavAggregate,
    );
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('默认 Art 映射、唯一候选与显式 Art 校验规则符合原版证据', () => {
  const catalog = loadCombatArtCatalog({ reload: true });
  const expectedClassMappings = [
    [1, 19, 2011],
    [2, 56, 5521],
    [3, 18, 2511],
    [4, 34, 4111],
    [5, 26, 1011],
    [6, 20, 31],
  ];
  for (const [classId, skillId, artId] of expectedClassMappings) {
    assert.deepEqual(resolveDefaultArtId({ skillId, classId }), {
      artId,
      source: 'default-class',
    });
    const selection = resolveCombatArtSelection({
      skillId,
      classId,
      skillLevel: 1,
    }, { catalog });
    assert.equal(selection.ok, true, `class=${classId} skill=${skillId}`);
    assert.equal(selection.artId, artId);
    assert.equal(selection.source, 'default-class');
  }
  assert.deepEqual(resolveDefaultArtId({ skillId: 41, classId: 2 }), {
    artId: 3001,
    source: 'default-shared',
  });
  const sharedSelection = resolveCombatArtSelection({
    skillId: 41,
    classId: 2,
    skillLevel: 1,
  }, { catalog });
  assert.equal(sharedSelection.ok, true);
  assert.equal(sharedSelection.artId, 3001);
  assert.equal(sharedSelection.source, 'default-shared');

  const unique = resolveCombatArtSelection({
    skillId: 23,
    classId: 6,
    skillLevel: 1,
  }, { catalog });
  assert.equal(unique.ok, true);
  assert.equal(unique.artId, 351);
  assert.equal(unique.source, 'unique-scribe');
  assert.deepEqual(unique.candidates, [351]);

  for (const [skillId, candidates] of [
    [55, [2611, 2701]],
    [63, [2111, 2121]],
  ]) {
    const ambiguous = resolveCombatArtSelection({
      skillId,
      classId: 6,
      skillLevel: 1,
    }, { catalog });
    assert.equal(ambiguous.ok, false);
    assert.equal(ambiguous.reason, 'ambiguous-scribe-candidates');
    assert.deepEqual(ambiguous.candidates, candidates);
  }
  const noCandidate = resolveCombatArtSelection({
    skillId: 42,
    classId: 6,
    skillLevel: 1,
  }, { catalog });
  assert.equal(noCandidate.ok, false);
  assert.equal(noCandidate.reason, 'no-art-candidate');
  assert.deepEqual(noCandidate.candidates, []);

  const explicitCases = [
    {
      request: { artId: 999999, skillId: 20, classId: 6, skillLevel: 1 },
      reason: 'art-not-found',
    },
    {
      request: { artId: 31, skillId: 1011, classId: 6, skillLevel: 1 },
      reason: 'skill-mismatch',
    },
    {
      request: { artId: 3141, skillId: 80, classId: 1, skillLevel: 1 },
      reason: 'level-incompatible',
    },
    {
      request: {
        artId: 3141,
        skillId: 80,
        classId: 1,
        skillLevel: 9,
        learnedArtIds: [],
      },
      reason: 'art-not-scribed',
    },
  ];
  for (const { request, reason } of explicitCases) {
    const selection = resolveCombatArtSelection(request, { catalog });
    assert.equal(selection.ok, false, reason);
    assert.equal(selection.reason, reason);
    assert.equal(selection.artId, null);
  }
  const scribed = resolveCombatArtSelection({
    artId: 3141,
    skillId: 80,
    classId: 1,
    skillLevel: 9,
    learnedArtIds: [3141],
  }, { catalog });
  assert.equal(scribed.ok, true);
  assert.equal(scribed.artId, 3141);
  assert.equal(scribed.source, 'explicit');

  const syntheticCatalog = {
    arts: [{
      artId: 9001,
      row: {
        ArtID: 9001,
        SkillID: 20,
        minskillvalue: 1,
        maxskillvalue: 4,
        class: 1,
        scribe_type: 2,
      },
    }],
  };
  const incompatible = resolveCombatArtSelection({
    artId: 9001,
    skillId: 20,
    classId: 2,
    skillLevel: 1,
  }, { catalog: syntheticCatalog });
  assert.equal(incompatible.ok, false);
  assert.equal(incompatible.reason, 'class-incompatible');

  const aboveUpgradeRange = resolveCombatArtSelection({
    artId: 31,
    skillId: 20,
    classId: 6,
    skillLevel: 9,
    learnedArtIds: [31],
  }, { catalog });
  assert.equal(aboveUpgradeRange.ok, true);
  assert.equal(aboveUpgradeRange.artId, 31);
  assert.equal(aboveUpgradeRange.source, 'explicit');
});

test('法术书按原版新增、满级升级与入区重建规则维护', () => {
  const catalog = loadCombatArtCatalog({ reload: true });
  assert.deepEqual(collectNewScribeArtIds({
    classId: 6,
    skillId: 20,
    skillLevel: 1,
    catalog,
  }), [31]);
  assert.deepEqual(upgradeScribedArtIds([31, 3001], {
    skillId: 20,
    skillLevel: 4,
    catalog,
  }), [32, 3001]);

  const advanced = advanceSpellbookForSkill({
    spellbook: {
      indexBase: 1,
      slots: [{ slot: 1, spellIds: [31] }],
    },
    classId: 6,
    skillId: 20,
    skillLevel: 4,
    catalog,
  });
  assert.deepEqual(advanced.slots, [{ slot: 1, spellIds: [32] }]);

  const rebuilt123123 = rebuildSpellbookFromSkills({
    classId: 1,
    learnedSkills: [
      { skillId: 19, level: 1 },
      { skillId: 41, level: 1 },
    ],
    catalog,
  });
  assert.deepEqual(rebuilt123123.slots, [
    { slot: 1, spellIds: [2011] },
    { slot: 2, spellIds: [3001] },
  ]);

  const rebuiltUpgrade = rebuildSpellbookFromSkills({
    classId: 6,
    learnedSkills: [{ skillId: 20, level: 4 }],
    catalog,
  });
  const rebuiltUpgradeArtIds = rebuiltUpgrade.slots.map(
    (slot) => slot.spellIds[0],
  );
  assert.equal(rebuiltUpgradeArtIds[0], 32);
  assert.equal(rebuiltUpgradeArtIds.includes(31), false);
  const upgradedSelection = resolveCombatArtSelection({
    skillId: 20,
    classId: 6,
    skillLevel: 4,
    learnedArtIds: [32],
  }, { catalog });
  assert.equal(upgradedSelection.ok, true);
  assert.equal(upgradedSelection.artId, 32);
  assert.equal(upgradedSelection.source, 'spellbook');

  const lineageSelection = resolveCombatArtSelection({
    skillId: 20,
    classId: 6,
    skillLevel: 5,
    learnedArtIds: [11, 12, 21, 22, 32, 41, 51, 52, 56, 57, 61],
  }, { catalog });
  assert.equal(lineageSelection.ok, true);
  assert.equal(lineageSelection.artId, 32);
  assert.equal(lineageSelection.source, 'spellbook');

  const ambiguousScribed = resolveCombatArtSelection({
    skillId: 55,
    classId: 6,
    skillLevel: 1,
    learnedArtIds: [2611, 2701],
  }, { catalog });
  assert.equal(ambiguousScribed.ok, true);
  assert.equal(ambiguousScribed.artId, 2611);
  assert.equal(ambiguousScribed.source, 'spellbook');
  assert.deepEqual(ambiguousScribed.candidates, [2611, 2701]);
});

test('战斗 Art 计划保留原版 tick 与视觉阶段语义并记录未闭合资源', () => {
  const plan = buildCombatArtPlan({
    skillId: 20,
    classId: 6,
    skillLevel: 1,
  });
  assert.equal(plan.ok, true);
  assert.equal(plan.source, 'gayax-combat-art');
  assert.equal(plan.artId, 31);
  assert.equal(plan.selectionSource, 'default-class');
  assert.equal(plan.name, '舞动的火花');
  assert.equal(plan.timing.unit, '100ms');
  assert.equal(plan.timing.tickMs, 100);
  assert.equal(plan.timing.pulseMs, 500);
  assert.equal(plan.timing.pulseTicks, 5);
  assert.deepEqual(plan.timing.rawTicks, {
    casting: 25,
    recasting: 0,
    downtime: 5,
    min: 0,
    max: 0,
  });
  assert.equal(plan.timing.castingMs, 2500);
  assert.deepEqual(plan.timing.castCompletionWindow, {
    rawTicks: 25,
    pulses: 5,
    quantizedTicks: 25,
    earliestMs: 2000,
    latestMs: 2500,
    source: 'server-perform-cast-500ms-pulse-window',
  });
  assert.equal(plan.timeline.castStartMs, 0);
  assert.equal(plan.timeline.castEndMs, 2500);
  assert.equal(plan.timeline.hitAtMs, 2500);
  assert.equal(plan.timeline.totalMs, 5550);
  assert.equal(
    plan.timeline.hitAtSource,
    'server-500ms-pulse-upper-bound',
  );
  assert.equal(
    plan.timeline.hitAtSemantics,
    'latest-server-heartbeat-bound',
  );
  assert.deepEqual(plan.timeline.hitWindow, {
    earliestMs: 2000,
    latestMs: 2500,
    pulseMs: 500,
    source: 'server-500ms-heartbeat-window',
  });
  assert.equal(
    plan.provenance.stageTiming,
    'mixed-client-event-and-server-pulse-with-ordered-fallback',
  );
  assert.deepEqual(plan.provenance.stageOrderFallbackStages, [
    'start',
    'charge',
    'end',
  ]);
  assert.equal(
    plan.provenance.startEndSemantics,
    'raw-start-delay-and-raw-end-duration-not-png-frame-indices',
  );
  assert.deepEqual(plan.unresolved, []);

  const stage = (name) => plan.stages.find((entry) => entry.name === name);
  const start = stage('start');
  assert.equal(start.delayMs, 0);
  assert.equal(start.durationMs, 2000);
  assert.equal(start.spanMs, 2400);
  assert.equal(start.anchor, 'attacker');
  assert.equal(start.vfxType, 'burst');
  assert.equal(start.delaySource, 'web-replica-ordered-fallback');
  assert.equal(start.visuals[0].visualId, 65);
  assert.equal(start.visuals[0].start, 4);
  assert.equal(start.visuals[0].end, 20);
  assert.equal(
    start.visuals[0].startEndSemantics,
    'raw-start-delay-and-raw-end-duration-not-png-frame-indices',
  );
  assert.equal(start.visuals[0].startMs, 400);
  assert.equal(start.visuals[0].endMs, 2400);
  assert.equal(start.visuals[0].startSource, 'client-art-visual-start-ticks');
  assert.equal(start.visuals[0].status, 'resolved');
  assert.equal(start.visuals[0].durationMs, 2000);
  assert.equal(
    start.visuals[0].durationSource,
    'client-art-visual-duration-ticks',
  );
  assert.deepEqual(start.visuals[0].pngFrames, ['0065_00.png']);

  const charge = stage('charge');
  assert.equal(charge.delayMs, 350);
  assert.equal(charge.durationMs, 4800);
  assert.equal(charge.spanMs, 5200);
  assert.equal(charge.visuals[0].visualId, 26);
  assert.equal(charge.visuals[0].start, 4);
  assert.equal(charge.visuals[0].end, 48);
  assert.equal(charge.visuals[0].startMs, 400);
  assert.equal(charge.visuals[0].endMs, 5200);
  assert.equal(charge.visuals[0].durationMs, 4800);
  assert.deepEqual(charge.visuals[0].pngFrames, ['0026_00.png']);
  assert.equal(charge.soundId, 404);
  assert.equal(charge.sound.status, 'resolved');
  assert.equal(charge.sound.fileName, 'fire_cast1.wav');
  assert.equal(charge.sound.url, '/api/combat-art/sounds/fire_cast1.wav');

  const hit = stage('hit');
  assert.equal(hit.delayMs, 2500);
  assert.equal(hit.delaySource, 'server-500ms-pulse-upper-bound');
  const bullet = stage('bullet');
  assert.equal(bullet.delayMs, 0);
  assert.equal(
    bullet.delaySource,
    'web-replica-empty-bullet-placeholder',
  );
  assert.equal(hit.durationMs, 2600);
  assert.equal(hit.spanMs, 3000);
  assert.equal(hit.anchor, 'target');
  assert.equal(hit.vfxType, 'burst');
  assert.equal(hit.visuals[0].visualId, 27);
  assert.equal(hit.visuals[0].start, 4);
  assert.equal(hit.visuals[0].end, 26);
  assert.equal(hit.visuals[0].startMs, 400);
  assert.equal(hit.visuals[0].endMs, 3000);
  assert.equal(hit.visuals[0].durationMs, 2600);
  assert.equal(hit.visuals[0].frameCount, 3);
  assert.equal(hit.visuals[0].frameDurationMs, 500);
  assert.deepEqual(hit.visuals[0].pngFrames, [
    '0027_00.png',
    '0027_01.png',
    '0027_02.png',
  ]);
  assert.equal(hit.soundId, 445);
  assert.equal(hit.sound.status, 'resolved');
  assert.equal(hit.sound.fileName, 'fire_hit2.wav');
  assert.equal(hit.sound.url, '/api/combat-art/sounds/fire_hit2.wav');

  const soundMissingPlan = buildCombatArtPlan({
    artId: 2011,
    skillId: 19,
    classId: 1,
    skillLevel: 1,
  });
  assert.equal(soundMissingPlan.ok, true);
  const cast2011 = soundMissingPlan.stages.find((entry) => entry.name === 'cast');
  assert.equal(cast2011.soundId, 55);
  assert.equal(cast2011.sound.status, 'missing');
  assert.equal(cast2011.sound.reason, 'spellsound-mapping-missing');
  assert.equal(cast2011.visuals[0].visualId, 42);
  assert.equal(cast2011.visuals[0].status, 'resolved');
  assert.deepEqual(cast2011.visuals[0].pngFrames, [
    '0042_00.png',
    '0042_01.png',
    '0042_02.png',
    '0042_03.png',
  ]);
  assert.deepEqual(soundMissingPlan.unresolved, [{
    kind: 'sound-asset',
    stage: 'cast',
    soundId: 55,
    reason: 'spellsound-mapping-missing',
  }]);

  const travelPlan = buildCombatArtPlan({
    artId: 3141,
    skillId: 80,
    classId: 1,
    skillLevel: 9,
  }, {
    distance: 1200,
    effectKind: 'damage',
  });
  assert.equal(travelPlan.ok, true);
  assert.equal(travelPlan.timing.castingMs, 0);
  assert.equal(travelPlan.travel.distance, 1200);
  assert.equal(travelPlan.travel.bulletSpeed, 3000);
  assert.equal(travelPlan.travel.ticks, 80);
  assert.equal(travelPlan.travel.ms, 8000);
  assert.equal(travelPlan.travel.pulses, 16);
  assert.equal(travelPlan.travel.pulseExtraMs, 7500);
  assert.deepEqual(travelPlan.timeline.castCompletionWindow, {
    rawTicks: 0,
    pulses: 1,
    quantizedTicks: 5,
    earliestMs: 0,
    latestMs: 500,
    source: 'server-perform-cast-500ms-pulse-window',
  });
  assert.deepEqual(travelPlan.timeline.hitWindow, {
    earliestMs: 7500,
    latestMs: 8000,
    pulseMs: 500,
    source: 'server-500ms-heartbeat-window',
  });
  assert.equal(travelPlan.timeline.hitAtMs, 8000);
  const cast3141 = travelPlan.stages.find((entry) => entry.name === 'cast');
  const bullet3141 = travelPlan.stages.find((entry) => entry.name === 'bullet');
  assert.equal(bullet3141.delayMs, 0);
  assert.equal(
    bullet3141.delaySource,
    'web-replica-empty-bullet-placeholder',
  );
  assert.equal(cast3141.visuals[0].visualId, 107);
  assert.equal(cast3141.visuals[0].status, 'resolved');
  assert.equal(cast3141.visuals[0].start, 7);
  assert.equal(cast3141.visuals[0].end, 16);
  assert.equal(cast3141.visuals[0].startMs, 700);
  assert.equal(cast3141.visuals[0].endMs, 2300);
  assert.equal(cast3141.visuals[0].durationMs, 1600);
  assert.equal(cast3141.visuals[0].nifFileName, '0107.nif');
  assert.deepEqual(cast3141.visuals[0].pngFrames, [
    '0107_00.png',
    '0107_01.png',
    '0107_02.png',
    '0107_03.png',
  ]);

  for (const [artId, skillId, skillLevel] of [
    [3151, 80, 9],
    [3152, 47, 13],
  ]) {
    const missingPlan = buildCombatArtPlan({
      artId,
      skillId,
      classId: 1,
      skillLevel,
    });
    assert.equal(missingPlan.ok, true, `Art ${artId}`);
    assert.deepEqual(missingPlan.unresolved, [{
      kind: 'visual-asset',
      stage: 'cast',
      slot: 1,
      visualId: 108,
      reason: 'nif-and-png-missing',
    }]);
    const cast = missingPlan.stages.find((entry) => entry.name === 'cast');
    assert.equal(cast.visuals[0].visualId, 108);
    assert.equal(cast.visuals[0].status, 'missing');
    assert.equal(cast.visuals[0].frameCount, 0);
    assert.deepEqual(cast.visuals[0].pngFrames, []);
  }
});

test('Art 清单与 WAV 静态接口提供白名单缓存响应并拒绝穿越', async () => {
  const summary = combatArtSummary();
  assert.equal(summary.status, 'ready');
  assert.equal(summary.counts.artRows, 3889);
  assert.equal(summary.resolvedSounds.length, 54);
  assert.equal(summary.timing.tickMs, 100);
  assert.equal(summary.defaultMappings.common[0].artId, 3001);
  assert.equal(summary.defaultMappings.byClass.length, 6);

  const soundAsset = getCombatArtSound('fire_hit2.wav');
  assert.ok(soundAsset);
  assert.equal(soundAsset.contentType, 'audio/wav');
  assert.equal(soundAsset.bytes, 114_524);
  assert.equal(soundAsset.soundId, 445);
  assert.ok(soundAsset.filePath.startsWith(soundRoot));
  assert.equal(getCombatArtSound('../fire_hit2.wav'), null);
  assert.equal(getCombatArtSound('..\\fire_hit2.wav'), null);
  assert.equal(getCombatArtSound('/fire_hit2.wav'), null);
  assert.equal(getCombatArtSound('not_mapped.wav'), null);

  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await httpRequest(
      baseUrl,
      '/api/combat-art/manifest',
    );
    assert.equal(manifestResponse.status, 200);
    assert.equal(
      manifestResponse.headers['content-type'],
      'application/json; charset=utf-8',
    );
    assert.equal(
      manifestResponse.headers['cache-control'],
      'public, max-age=300',
    );
    const manifestBody = JSON.parse(manifestResponse.body.toString('utf8'));
    assert.equal(
      manifestResponse.headers['content-length'],
      String(manifestResponse.body.length),
    );
    assert.equal(manifestBody.source, 'server-art-table-and-client-theme-art-resources');
    assert.equal(manifestBody.counts.artRows, 3889);
    assert.equal(manifestBody.counts.resolvedSoundIds, 54);
    assert.equal(manifestBody.resolvedSounds.length, 54);
    assert.equal(manifestBody.timing.tickMs, 100);
    assert.deepEqual(
      manifestBody.defaultMappings.byClass.map(
        ({ classId, skillId, artId }) => [classId, skillId, artId],
      ),
      [
        [1, 19, 2011],
        [2, 56, 5521],
        [3, 18, 2511],
        [4, 34, 4111],
        [5, 26, 1011],
        [6, 20, 31],
      ],
    );
    assert.deepEqual(
      manifestBody.missing.soundAssets.map((entry) => entry.soundId),
      [23, 55, 617, 618, 619, 620],
    );
    const manifestHead = await httpRequest(
      baseUrl,
      '/api/combat-art/manifest',
      { method: 'HEAD' },
    );
    assert.equal(manifestHead.status, 200);
    assert.equal(manifestHead.body.length, 0);
    assert.equal(
      Number(manifestHead.headers['content-length']),
      manifestResponse.body.length,
    );

    const soundResponse = await httpRequest(
      baseUrl,
      '/api/combat-art/sounds/fire_hit2.wav',
    );
    assert.equal(soundResponse.status, 200);
    assert.equal(soundResponse.headers['content-type'], 'audio/wav');
    assert.equal(
      soundResponse.headers['cache-control'],
      'public, max-age=3600',
    );
    assert.equal(Number(soundResponse.headers['content-length']), 114_524);
    assert.equal(soundResponse.body.length, 114_524);
    assertRiffWave(soundResponse.body, 'fire_hit2.wav');
    assert.equal(sha256(soundResponse.body), soundAsset.sha256);
    const soundHead = await httpRequest(
      baseUrl,
      '/api/combat-art/sounds/fire_hit2.wav',
      { method: 'HEAD' },
    );
    assert.equal(soundHead.status, 200);
    assert.equal(soundHead.body.length, 0);
    assert.equal(Number(soundHead.headers['content-length']), 114_524);

    const unknownSound = await httpRequest(
      baseUrl,
      '/api/combat-art/sounds/not_mapped.wav',
    );
    assert.equal(unknownSound.status, 404);
    assert.equal(
      JSON.parse(unknownSound.body.toString('utf8')).error.code,
      'COMBAT_ART_SOUND_NOT_FOUND',
    );
    for (const rawPath of [
      '/api/combat-art/sounds/..%2Ffire_hit2.wav',
      '/api/combat-art/sounds/..%5Cfire_hit2.wav',
      '/api/combat-art/sounds/%2e%2e%2fArt.frm',
    ]) {
      const traversal = await httpRequest(baseUrl, rawPath);
      assert.equal(traversal.status, 404, rawPath);
      assert.notEqual(traversal.headers['content-type'], 'audio/wav', rawPath);
    }
  } finally {
    await app.close();
  }
});

class SocketClient {
  constructor(url, ticket) {
    this.ws = new WebSocket(url);
    this.seq = 0;
    this.queue = [];
    this.waiters = [];
    this.closed = false;
    this.ws.on('message', (data) => {
      this.onMessage(JSON.parse(data.toString('utf8')));
    });
    this.ws.on('close', () => {
      this.closed = true;
    });
    this.opened = new Promise((resolve, reject) => {
      this.ws.once('open', resolve);
      this.ws.once('error', reject);
    });
    this.ready = this.waitFor('session.ready', null, 5_000);
    this.ready.catch(() => {});
    this.opened
      .then(() => this.send('session.redeem', { ticket }))
      .catch(() => {});
  }

  send(type, payload = {}) {
    this.seq += 1;
    this.ws.send(JSON.stringify({ v: 1, type, seq: this.seq, payload }));
  }

  onMessage(message) {
    for (let index = 0; index < this.waiters.length; index += 1) {
      const waiter = this.waiters[index];
      if (
        waiter.type === message.type
        && (!waiter.predicate || waiter.predicate(message))
      ) {
        this.waiters.splice(index, 1);
        clearTimeout(waiter.timer);
        waiter.resolve(message);
        return;
      }
    }
    this.queue.push(message);
  }

  waitFor(type, predicate = null, timeoutMs = 4_000) {
    const queuedIndex = this.queue.findIndex(
      (message) => (
        message.type === type
        && (!predicate || predicate(message))
      ),
    );
    if (queuedIndex >= 0) {
      return Promise.resolve(this.queue.splice(queuedIndex, 1)[0]);
    }
    return new Promise((resolve, reject) => {
      const waiter = {
        type,
        predicate,
        resolve,
        timer: setTimeout(() => {
          const index = this.waiters.indexOf(waiter);
          if (index >= 0) this.waiters.splice(index, 1);
          reject(new Error(`Timed out waiting for ${type}`));
        }, timeoutMs),
      };
      this.waiters.push(waiter);
    });
  }

  discard(type) {
    this.queue = this.queue.filter((message) => message.type !== type);
  }

  async close() {
    if (this.closed || this.ws.readyState === WebSocket.CLOSED) return;
    const closed = new Promise((resolve) => this.ws.once('close', resolve));
    this.ws.close(1000, 'test_finished');
    await closed;
  }
}

function activeConnection(app, characterId) {
  return Array.from(app.hub.connections).find(
    (connection) => (
      connection.state === 'active'
      && connection.entity?.id === characterId
    ),
  );
}

function findPlacementNear(world, target, radius = 24) {
  for (let attempt = 0; attempt < 18; attempt += 1) {
    const angle = (attempt / 18) * Math.PI * 2;
    for (const distance of [radius, radius + 12, radius + 24, radius + 40]) {
      const x = target.x + Math.cos(angle) * distance;
      const y = target.y + Math.sin(angle) * distance;
      if (canOccupy(world, x, y, config.characterRadius)) {
        return { x, y };
      }
    }
  }
  throw new Error(`无法为目标 ${target.id} 找到安全站位`);
}

function placeConnectionNear(app, characterId, targetId) {
  const connection = activeConnection(app, characterId);
  assert.ok(connection);
  const runtime = connection.runtime;
  const mobRuntime = app.hub.ensureMobRuntime(runtime);
  const target = mobRuntime.getEntity(targetId);
  assert.ok(target, `目标 ${targetId} 应存在`);
  const placement = findPlacementNear(runtime.world, target);
  connection.entity.x = placement.x;
  connection.entity.y = placement.y;
  connection.entity.dirX = 0;
  connection.entity.dirY = 0;
  connection.dirX = 0;
  connection.dirY = 0;
  connection.entity.heading = resolveE99DirectionCheck({
    attacker: { x: placement.x, y: placement.y, heading: 0 },
    target: { x: target.x, y: target.y },
    heading: 0,
    myDir: 1,
  }).rawDirection;
  app.database.saveCharacterPosition(characterId, placement.x, placement.y);
  return mobRuntime;
}

function nearestHostileTarget(app, characterId, maxDistance = 650) {
  const connection = activeConnection(app, characterId);
  assert.ok(connection);
  const runtime = connection.runtime;
  const target = app.hub
    .ensureMobRuntime(runtime)
    .queryNear(connection.entity.x, connection.entity.y, maxDistance)
    .find((mob) => (
      Number(mob.hp ?? 1) > 0
      && isMobHostile(connection.character, mob.mobId)
    ));
  assert.ok(target, '附近应存在可攻击的敌对 Mob');
  return target;
}

test('实时技能事件附带 E99 Art 计划，显式 Art 校验与法术书抄写闭环', async () => {
  let currentNow = 1_800_300_000_000;
  let randomCalls = 0;
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    now: () => currentNow,
    random: () => {
      randomCalls += 1;
      return 0.5;
    },
    mobAiEnabled: false,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];
  try {
    const registration = await jsonRequest(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'combat_art_warlock',
        displayName: 'combat_art_warlock',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;
    const village = getStarterVillages()[0];
    const created = await jsonRequest(baseUrl, '/api/characters', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: {
        name: '天赐术士',
        color: '#65d6c4',
        raceId: 1,
        classId: 2,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: village.id,
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const character = created.data.character;
    const ticket = await jsonRequest(baseUrl, '/api/tickets', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { characterId: character.id },
    });
    assert.equal(ticket.status, 201, JSON.stringify(ticket.data));
    const socket = new SocketClient(websocketUrl, ticket.data.ticket);
    sockets.push(socket);
    const ready = await socket.ready;
    const connection = activeConnection(app, character.id);
    assert.ok(connection);
    assert.ok(
      ready.payload.player.learnableSkills.some((entry) => entry.skillId === 59),
      '术士应可学习 E99 Skill59',
    );
    assert.ok(
      connection.combatStats.equipped.some(
        (entry) => entry.slot === 'weapon_R' && entry.itemId === 1206,
      ),
      '施法者应装备真实 weapon_R 1hblade',
    );
    socket.discard('skill.learned');
    socket.discard('player.updated');
    socket.send('skill.learn', { skillId: 59 });
    const learnedSkill = await socket.waitFor('skill.learned');
    assert.equal(learnedSkill.payload.skill.id, 59);
    assert.equal(learnedSkill.payload.skill.runtime.castable, true);
    assert.ok(learnedSkill.payload.skillPoints >= 0);
    const spellbookSlots = connection.character.initialState.spellbook.slots;
    assert.ok(
      spellbookSlots.some((slot) => slot.spellIds.includes(5841)),
      '学习 Skill59 后法术书应抄写 Art 5841',
    );

    const target = nearestHostileTarget(app, character.id);
    const mobRuntime = placeConnectionNear(app, character.id, target.id);
    const targetHpBefore = mobRuntime.getEntity(target.id).hp;
    const mpBefore = connection.entity.mp;
    const spBefore = connection.entity.sp;

    async function expectArtError(artId, code) {
      socket.discard('error');
      socket.discard('combat.event');
      const randomCallsBefore = randomCalls;
      currentNow += 100;
      socket.send('combat.skill', {
        targetId: target.id,
        skillId: 59,
        artId,
      });
      const error = await socket.waitFor(
        'error',
        (message) => message.payload.code === code,
      );
      assert.equal(error.payload.code, code);
      assert.equal(
        socket.queue.some((message) => message.type === 'combat.event'),
        false,
        `非法 Art ${artId} 不得产生战斗事件`,
      );
      assert.equal(connection.entity.mp, mpBefore, `非法 Art ${artId} 不得扣蓝`);
      assert.equal(connection.entity.sp, spBefore, `非法 Art ${artId} 不得扣技力`);
      assert.equal(
        mobRuntime.getEntity(target.id).hp,
        targetHpBefore,
        `非法 Art ${artId} 不得造成伤害`,
      );
      assert.equal(
        randomCalls,
        randomCallsBefore,
        `非法 Art ${artId} 不得消耗随机数`,
      );
    }

    await expectArtError(999999, 'ART_NOT_FOUND');
    await expectArtError(2011, 'ART_SKILL_MISMATCH');
    await expectArtError(5842, 'ART_NOT_SCRIBED');

    const nextSlot = spellbookSlots.length + 1;
    spellbookSlots.push({ slot: nextSlot, spellIds: [5842] });
    await expectArtError(5842, 'ART_LEVEL_INCOMPATIBLE');

    currentNow += 500;
    socket.discard('combat.event');
    socket.discard('error');
    socket.send('combat.skill', {
      targetId: target.id,
      skillId: 59,
    });
    const defaultEvent = await socket.waitFor(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.skillId === 59
        && message.payload.at === currentNow
      ),
    );
    assert.equal(defaultEvent.payload.hit, true);
    assert.equal(defaultEvent.payload.mpAfter, mpBefore);
    const defaultArt = defaultEvent.payload.artPlan;
    assert.ok(defaultArt, '默认技能命中事件应包含 Art 计划');
    assert.equal(defaultArt.ok, true);
    assert.equal(defaultArt.artId, 5841);
    assert.equal(defaultArt.skillId, 59);
    assert.equal(defaultArt.selectionSource, 'spellbook');
    assert.equal(defaultArt.timeline.hitAtMs, 500);
    assert.equal(defaultArt.timing.rawTicks.casting, 0);
    assert.equal(defaultArt.timing.castingMs, 0);
    assert.equal(defaultArt.timeline.totalMs, 3000);
    assert.deepEqual(
      defaultArt.stages
        .filter((stage) => stage.visuals.length > 0)
        .map((stage) => stage.visuals[0].visualId),
      [71, 169],
    );
    const defaultHit = defaultArt.stages.find((stage) => stage.name === 'hit');
    assert.equal(defaultHit.sound.fileName, 'common_hit3.wav');
    assert.equal(defaultHit.sound.url, '/api/combat-art/sounds/common_hit3.wav');

    let explicitTarget = mobRuntime.getEntity(target.id);
    if (!explicitTarget || Number(explicitTarget.hp) <= 0) {
      explicitTarget = nearestHostileTarget(app, character.id);
      placeConnectionNear(app, character.id, explicitTarget.id);
    }
    app.hub.random = () => {
      randomCalls += 1;
      return 0.5;
    };
    currentNow += 25_000;
    socket.discard('combat.event');
    socket.discard('error');
    socket.send('combat.skill', {
      targetId: explicitTarget.id,
      skillId: 59,
      artId: 5841,
    });
    const explicitEvent = await socket.waitFor(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.skillId === 59
        && message.payload.at === currentNow
      ),
    );
    const explicitArt = explicitEvent.payload.artPlan;
    assert.ok(explicitArt);
    assert.equal(explicitArt.artId, 5841);
    assert.equal(explicitArt.selectionSource, 'explicit');
    assert.equal(explicitArt.timeline.hitAtMs, 500);
    assert.equal(explicitEvent.payload.mpAfter, mpBefore);
  } finally {
    for (const socket of sockets.reverse()) {
      await socket.close();
    }
    await app.close();
  }
});

test('入区重建法术书且学习技能自动抄写并持久化', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    logger: { error() {} },
    mobAiEnabled: false,
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
  const sockets = [];
  try {
    const registration = await jsonRequest(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'art_book_sync',
        displayName: 'art_book_sync',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;
    const village = getStarterVillages()[0];
    const created = await jsonRequest(baseUrl, '/api/characters', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: {
        name: '法书同步',
        color: '#65d6c4',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: village.id,
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const character = created.data.character;
    app.database.saveCharacterSpellbook(character.id, {
      indexBase: 1,
      slots: [{ slot: 1, spellIds: [9999] }],
    });
    const ticket = await jsonRequest(baseUrl, '/api/tickets', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { characterId: character.id },
    });
    const socket = new SocketClient(websocketUrl, ticket.data.ticket);
    sockets.push(socket);
    await socket.ready;
    let connection = activeConnection(app, character.id);
    assert.deepEqual(
      connection.character.initialState.spellbook.slots.map(
        (slot) => slot.spellIds[0],
      ),
      [2011, 3001],
    );
    assert.deepEqual(
      app.database.getCharacter(character.id).initialState.spellbook.slots.map(
        (slot) => slot.spellIds[0],
      ),
      [2011, 3001],
    );

    socket.discard('skill.learned');
    socket.send('skill.learn', { skillId: 39 });
    const learned = await socket.waitFor('skill.learned');
    assert.equal(learned.payload.skill.id, 39);
    assert.deepEqual(
      learned.payload.spellbook.slots.map((slot) => slot.spellIds[0]),
      [2011, 3001, 2041],
    );
    connection = activeConnection(app, character.id);
    assert.deepEqual(
      connection.character.initialState.spellbook.slots.map(
        (slot) => slot.spellIds[0],
      ),
      [2011, 3001, 2041],
    );
    assert.deepEqual(
      app.database.getCharacter(character.id).initialState.spellbook.slots.map(
        (slot) => slot.spellIds[0],
      ),
      [2011, 3001, 2041],
    );

    await socket.close();
    const reconnectTicket = await jsonRequest(baseUrl, '/api/tickets', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { characterId: character.id },
    });
    const reconnected = new SocketClient(
      websocketUrl,
      reconnectTicket.data.ticket,
    );
    sockets.push(reconnected);
    await reconnected.ready;
    connection = activeConnection(app, character.id);
    assert.deepEqual(
      connection.character.initialState.spellbook.slots.map(
        (slot) => slot.spellIds[0],
      ),
      [2011, 2041, 3001],
    );
  } finally {
    for (const socket of sockets.reverse()) {
      await socket.close();
    }
    await app.close();
  }
});

test('E99 职业门禁：class 7 抄写并施放 Art6034，class 8 未决拒绝且无副作用', async (t) => {
  for (const classId of [7, 8]) {
    await t.test(`class ${classId}`, async () => {
      let currentNow = 1_800_400_000_000 + classId * 1_000_000;
      let randomCalls = 0;
      let weaponInventoryItemId = null;
      const app = createApplication({
        dbPath: ':memory:',
        host: '127.0.0.1',
        port: 0,
        logger: { error() {} },
        now: () => currentNow,
        random: () => {
          randomCalls += 1;
          return 0.5;
        },
        mobAiEnabled: false,
      });
      const address = await app.listen(0, '127.0.0.1');
      const baseUrl = `http://127.0.0.1:${address.port}`;
      const websocketUrl = `ws://127.0.0.1:${address.port}/ws`;
      const sockets = [];
      try {
        const registration = await jsonRequest(baseUrl, '/api/register', {
          method: 'POST',
          body: {
            username: `combat_art_empty_class_${classId}`,
            displayName: `combat_art_empty_${classId}`,
            password: 'test-password-123',
          },
        });
        assert.equal(registration.status, 201);
        const token = registration.data.token;
        const village = getStarterVillages()[0];
        const created = await jsonRequest(baseUrl, '/api/characters', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: {
            name: `空法术书${classId}号`,
            color: '#65d6c4',
            raceId: 2,
            classId,
            genderId: 2,
            statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
            starterVillageId: village.id,
          },
        });
        assert.equal(created.status, 201, JSON.stringify(created.data));
        const character = created.data.character;
        if (classId === 7) {
          const stored = app.database.getCharacter(character.id);
          app.database.saveCharacterRuntime(character.id, {
            worldId: stored.worldId,
            x: stored.x,
            y: stored.y,
            hp: stored.hp,
            maxHp: stored.maxHp,
            mp: stored.mp,
            maxMp: stored.maxMp,
            sp: stored.sp,
            maxSp: stored.maxSp,
            level: 12,
            xp: stored.xp,
            gold: stored.gold,
            skillPoints: Math.max(1, stored.skillPoints),
            skillXp: stored.skillXp,
            skillXpPortion: stored.skillXpPortion,
            learnedSkills: [{ skillId: 60, level: 12 }],
          });
          const inventory = app.database.addInventoryItems(
            character.id,
            [{ itemKey: '104', quantity: 1 }],
            {
              104: {
                stackable: false,
                maxStack: 1,
              },
            },
            config.inventorySlots,
          );
          weaponInventoryItemId = inventory.find(
            (entry) => entry.item_key === '104',
          )?.id ?? null;
          assert.ok(
            weaponInventoryItemId,
            'class 7 背包应获得真实 weapon_R 单手剑',
          );
        }
        const ticket = await jsonRequest(baseUrl, '/api/tickets', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: { characterId: character.id },
        });
        assert.equal(ticket.status, 201, JSON.stringify(ticket.data));
        const socket = new SocketClient(websocketUrl, ticket.data.ticket);
        sockets.push(socket);
        const ready = await socket.ready;
        const connection = activeConnection(app, character.id);
        assert.ok(connection);
        if (classId === 7) {
          assert.equal(ready.payload.player.level, 12);
          assert.ok(
            ready.payload.player.learnedSkills.some(
              (entry) => entry.skillId === 60 && entry.level === 12,
            ),
            'class 7 应保留已学习的 12 级 Skill60',
          );
          assert.deepEqual(
            connection.character.initialState.spellbook.slots
              .map((slot) => slot.spellIds[0]),
            [6014, 6024, 6034, 6043, 6052, 6061],
          );
          assert.ok(
            connection.character.initialState.spellbook.slots.some(
              (slot) => slot.spellIds.includes(6034),
            ),
            '入区同步应重建并抄写 Art6034',
          );
          assert.deepEqual(
            app.database.getCharacter(character.id).initialState.spellbook.slots
              .map((slot) => slot.spellIds[0]),
            [6014, 6024, 6034, 6043, 6052, 6061],
          );

          socket.discard('player.updated');
          const equipped = await jsonRequest(baseUrl, '/api/inventory/equip', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: {
              characterId: character.id,
              inventoryItemId: weaponInventoryItemId,
              equipSlot: 'weapon_R',
            },
          });
          assert.equal(equipped.status, 200, JSON.stringify(equipped.data));
          const equippedUpdate = await socket.waitFor(
            'player.updated',
            (message) => message.payload.player.combatStats.equipped.some(
              (entry) => entry.slot === 'weapon_R' && entry.itemId === 104,
            ),
          );
          assert.ok(
            equippedUpdate.payload.player.combatStats.equipped.some(
              (entry) => entry.slot === 'weapon_R' && entry.itemId === 104,
            ),
          );
          assert.ok(
            connection.combatStats.equipped.some(
              (entry) => entry.slot === 'weapon_R' && entry.itemId === 104,
            ),
            '施法者应装备真实 weapon_R item 104',
          );

          const target = nearestHostileTarget(app, character.id);
          const mobRuntime = placeConnectionNear(
            app,
            character.id,
            target.id,
          );
          const targetHpBefore = mobRuntime.getEntity(target.id).hp;
          const mpBefore = connection.entity.mp;
          const spBefore = connection.entity.sp;
          app.hub.random = () => {
            randomCalls += 1;
            return 0.5;
          };
          const randomCallsBefore = randomCalls;
          currentNow += 500;
          socket.discard('error');
          socket.discard('combat.event');
          socket.send('combat.skill', {
            targetId: target.id,
            skillId: 60,
            artId: 6034,
          });
          const event = await socket.waitFor(
            'combat.event',
            (message) => (
              message.payload.kind === 'skill'
              && message.payload.skillId === 60
              && message.payload.at === currentNow
            ),
          );
          assert.equal(event.payload.hit, true);
          assert.ok(event.payload.damage > 0);
          assert.equal(event.payload.mpAfter, mpBefore);
          assert.equal(event.payload.spBefore, spBefore);
          assert.ok(event.payload.spCost > 0);
          assert.equal(
            event.payload.spAfter,
            spBefore - event.payload.spCost,
          );
          assert.equal(connection.entity.mp, mpBefore);
          assert.equal(connection.entity.sp, event.payload.spAfter);
          assert.equal(event.payload.spDebited, true);
          assert.ok(
            mobRuntime.getEntity(target.id).hp < targetHpBefore,
            'Art6034 应命中并造成正伤害',
          );
          assert.ok(randomCalls > randomCallsBefore);
          assert.ok(event.payload.artPlan);
          assert.equal(event.payload.artPlan.ok, true);
          assert.equal(event.payload.artPlan.artId, 6034);
          assert.equal(event.payload.artPlan.skillId, 60);
          assert.equal(event.payload.artPlan.selectionSource, 'explicit');
          assert.equal(event.payload.cooldownKey, 6034);
          assert.equal(event.payload.nextReadyAt, currentNow + 15_000);
          assert.equal(
            connection.entity.skillCooldowns[6034],
            event.payload.nextReadyAt,
          );
          assert.equal(connection.entity.skillCooldowns[60], undefined);
          const persisted = app.database.getCharacter(character.id);
          assert.equal(persisted.mp, mpBefore);
          assert.equal(persisted.sp, event.payload.spAfter);
          assert.equal(
            persisted.skillCooldowns[6034],
            event.payload.nextReadyAt,
          );
          assert.equal(persisted.skillCooldowns[60], undefined);
        } else {
          assert.ok(
            ready.payload.player.learnableSkills.some(
              (entry) => entry.skillId === 41,
            ),
            'class 8 应能学习旧技能 41',
          );
          assert.equal(
            ready.payload.player.learnableSkills.some(
              (entry) => entry.skillId === 60,
            ),
            false,
            'class 8 不应学习 E99 Skill60',
          );

          const learnedSkillIdsBefore = connection.entity.learnedSkills
            .map((entry) => entry.skillId);
          const skillPointsBefore = connection.entity.skillPoints;
          socket.discard('error');
          socket.discard('skill.learned');
          socket.discard('player.updated');
          socket.send('skill.learn', { skillId: 60 });
          const rejectedLearn = await socket.waitFor(
            'error',
            (message) => message.payload.code === 'SKILL_NOT_AVAILABLE',
          );
          assert.equal(rejectedLearn.payload.code, 'SKILL_NOT_AVAILABLE');
          assert.deepEqual(
            connection.entity.learnedSkills.map((entry) => entry.skillId),
            learnedSkillIdsBefore,
          );
          assert.equal(connection.entity.skillPoints, skillPointsBefore);
          assert.deepEqual(
            connection.character.initialState.spellbook.slots,
            [],
          );

          socket.discard('error');
          socket.discard('skill.learned');
          socket.discard('player.updated');
          socket.send('skill.learn', { skillId: 41 });
          const learned = await socket.waitFor('skill.learned');
          assert.equal(learned.payload.skill.id, 41);
          await socket.waitFor(
            'player.updated',
            (message) => message.payload.player.learnedSkills.some(
              (entry) => entry.skillId === 41 && entry.level === 1,
            ),
          );
          assert.deepEqual(
            connection.character.initialState.spellbook.slots,
            [],
          );

          const target = nearestHostileTarget(app, character.id);
          const mobRuntime = placeConnectionNear(
            app,
            character.id,
            target.id,
          );
          const targetHpBefore = mobRuntime.getEntity(target.id).hp;
          const mpBefore = connection.entity.mp;
          const spBefore = connection.entity.sp;
          const randomCallsBefore = randomCalls;
          socket.discard('error');
          socket.discard('combat.event');
          socket.send('combat.skill', {
            targetId: target.id,
            skillId: 41,
            artId: 3001,
          });
          const error = await socket.waitFor(
            'error',
            (message) => message.payload.code === 'SKILL_EFFECT_UNRESOLVED',
          );
          assert.equal(error.payload.code, 'SKILL_EFFECT_UNRESOLVED');
          assert.equal(
            socket.queue.some((message) => message.type === 'combat.event'),
            false,
          );
          assert.equal(connection.entity.mp, mpBefore);
          assert.equal(connection.entity.sp, spBefore);
          assert.equal(connection.entity.skillCooldowns[41], undefined);
          assert.equal(mobRuntime.getEntity(target.id).hp, targetHpBefore);
          assert.equal(randomCalls, randomCallsBefore);
          assert.deepEqual(
            connection.character.initialState.spellbook.slots,
            [],
          );
        }
      } finally {
        for (const socket of sockets.reverse()) {
          await socket.close();
        }
        await app.close();
      }
    });
  }
});
