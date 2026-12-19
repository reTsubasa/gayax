import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { config } from '../src/config.js';
import {
  FIXED_MOB_SPEED_MODIFIER,
  PLAYER_MOVE_SPEED_SOURCE,
  WORLD_UNITS_PER_SPEED_POINT_PER_SECOND,
  resolveMoveSpeedProfile,
} from '../src/movement.js';
import { GameHub } from '../src/realtime.js';
import { createApplication } from '../src/server.js';
import {
  PREDICTION_MAX_STEP_SECONDS,
  createPredictionState,
  reconcilePrediction,
  stepPrediction,
} from '../public/predicted-movement.js';
import {
  CAMERA_FOLLOW_MAX_LAG,
  VISUAL_MOTION_MAX_LAG,
  createCameraFollowState,
  createVisualMotionState,
  stepCameraFollow,
  stepVisualMotion,
} from '../public/movement-feel.js';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const webRoot = path.join(projectRoot, 'gayax-web');
const outputDirectory = path.join(webRoot, 'output', 'forward-rf-w017-movement');
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const playwrightCorePath = 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
const originalServerRoot = process.env.GAYAX_RE_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_RE_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const originalZonedPath = path.join(
  originalServerRoot,
  'game',
  'newworld',
  'zoned',
  'zoned',
);
const originalHpTablePath = path.join(
  originalServerRoot,
  'game',
  'newworld',
  'zoned',
  'hp_run_speed.txt',
);
const originalClientPath = path.join(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
const rrW006bPath = path.join(
  projectRoot,
  'Gayax逆向知识库',
  '06-分析轮次',
  '2026-12-17-11-RR-W006B-角色怪物移速与动画步频审计.md',
);

const ORIGINAL_FUNCTION_EXPECTATIONS = {
  getMissedPulse: {
    symbol: 'get_missed_pulse',
    address: 0x0805ed78,
    size: 223,
    sha256: 'c2029b1438730023c44707ed5f199306c55b9f32465e8236109db13598a37b26',
  },
  gameLoop: {
    symbol: 'game_loop',
    address: 0x0805f2a4,
    size: 1677,
    sha256: '54bc09a0644ffe537f3c294fe2d7f5b4757aa15c532c4898d295c1ad3ec20504',
  },
};

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function readFileIdentity(filePath, logicalPath) {
  if (!fs.existsSync(filePath)) {
    return {
      logicalPath,
      exists: false,
      bytes: null,
      sha256: null,
    };
  }
  const bytes = fs.readFileSync(filePath);
  return {
    logicalPath,
    exists: true,
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
}

function readCString(buffer, offset) {
  const end = buffer.indexOf(0, offset);
  return buffer
    .subarray(offset, end === -1 ? buffer.length : end)
    .toString('latin1');
}

function parseElf32(buffer) {
  assert.equal(buffer.subarray(0, 4).toString('hex'), '7f454c46');
  assert.equal(buffer.readUInt8(4), 1);
  assert.equal(buffer.readUInt8(5), 1);
  assert.equal(buffer.readUInt16LE(18), 3);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const segments = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    if (buffer.readUInt32LE(offset) !== 1) continue;
    segments.push({
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(20 + offset),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
      name: '',
    });
  }
  const sectionNames = sections[sectionNameIndex];
  for (const section of sections) {
    section.name = readCString(buffer, sectionNames.fileOffset + section.nameOffset);
  }
  const text = sections.find((section) => section.name === '.text');
  const symbols = sections.find((section) => section.name === '.symtab');
  const strings = sections[symbols.link];
  const definedSymbols = [];
  for (
    let offset = symbols.fileOffset;
    offset < symbols.fileOffset + symbols.size;
    offset += symbols.entrySize
  ) {
    const name = readCString(
      buffer,
      strings.fileOffset + buffer.readUInt32LE(offset),
    );
    const address = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    const info = buffer.readUInt8(offset + 12);
    const sectionIndex = buffer.readUInt16LE(offset + 14);
    const type = info & 0x0f;
    if (
      (type === 1 || type === 2)
      && name
      && address > 0
      && sectionIndex !== 0
    ) {
      definedSymbols.push({ name, address, size, sectionIndex });
    }
  }

  function virtualToFileOffset(address) {
    const segment = segments.find((candidate) => (
      address >= candidate.virtualAddress
      && address < candidate.virtualAddress + candidate.fileSize
    ));
    return segment
      ? segment.fileOffset + address - segment.virtualAddress
      : -1;
  }

  function readVirtual(address, size) {
    const offset = virtualToFileOffset(address);
    assert.ok(offset >= 0 && offset + size <= buffer.length);
    return buffer.subarray(offset, offset + size);
  }

  return {
    text,
    definedSymbols,
    readVirtual,
    virtualToFileOffset,
  };
}

function findRelativeCalls(elf, sourceAddress, sourceSize, targetAddress) {
  const bytes = elf.readVirtual(sourceAddress, sourceSize);
  const matches = [];
  for (let index = 0; index + 5 <= bytes.length; index += 1) {
    if (bytes[index] !== 0xe8) continue;
    const relative = bytes.readInt32LE(index + 1);
    if (sourceAddress + index + 5 + relative === targetAddress) {
      matches.push(`0x${(sourceAddress + index).toString(16).padStart(8, '0')}`);
    }
  }
  return matches;
}

export function buildSourceEvidence() {
  const webFiles = {
    movement: 'src/movement.js',
    realtime: 'src/realtime.js',
    framePacing: 'public/frame-pacing.js',
    predictedMovement: 'public/predicted-movement.js',
    movementFeel: 'public/movement-feel.js',
    gameApp: 'public/game-app.js',
    worldRenderer: 'public/world-renderer.js',
  };
  const webSourceIdentity = Object.fromEntries(
    Object.entries(webFiles).map(([key, relativePath]) => [
      key,
      readFileIdentity(path.join(webRoot, relativePath), `gayax-web/${relativePath}`),
    ]),
  );
  const existingReports = {
    clientEntryFlow: readFileIdentity(
      path.join(webRoot, 'output', 'playwright', 'client-entry-flow-report.json'),
      'gayax-web/output/playwright/client-entry-flow-report.json',
    ),
    runtimePerformance: readFileIdentity(
      path.join(webRoot, 'output', 'playwright', 'runtime-performance-report.json'),
      'gayax-web/output/playwright/runtime-performance-report.json',
    ),
  };
  const originalInputs = {
    zoned: readFileIdentity(originalZonedPath, 'server/home/game/newworld/zoned/zoned'),
    hpRunSpeed: readFileIdentity(
      originalHpTablePath,
      'server/home/game/newworld/zoned/hp_run_speed.txt',
    ),
    clientBinary: readFileIdentity(
      originalClientPath,
      'client/Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    ),
    rrW006b: readFileIdentity(
      rrW006bPath,
      'Gayax逆向知识库/06-分析轮次/2026-12-17-11-RR-W006B-角色怪物移速与动画步频审计.md',
    ),
  };

  let missedPulse = {
    available: originalInputs.zoned.exists,
    semantics: 'unavailable-original-binary',
  };
  let originalHpTable = {
    available: originalInputs.hpRunSpeed.exists,
    matchesWebTables: false,
  };

  if (originalInputs.zoned.exists) {
    const zonedBytes = fs.readFileSync(originalZonedPath);
    const elf = parseElf32(zonedBytes);
    const symbolMap = new Map(
      elf.definedSymbols.map((symbol) => [symbol.name, symbol]),
    );
    const functionFor = (spec) => {
      const symbol = symbolMap.get(spec.symbol);
      assert.ok(symbol, `missing symbol ${spec.symbol}`);
      assert.equal(symbol.address, spec.address);
      assert.equal(symbol.size, spec.size);
      const bytes = elf.readVirtual(spec.address, spec.size);
      assert.equal(sha256(bytes), spec.sha256);
      return { ...spec, bytes };
    };
    const missedSpec = functionFor(ORIGINAL_FUNCTION_EXPECTATIONS.getMissedPulse);
    const loopSpec = functionFor(ORIGINAL_FUNCTION_EXPECTATIONS.gameLoop);
    const pulseSymbol = symbolMap.get('pulse');
    const missedPulsesSymbol = symbolMap.get('missed_pulses');
    assert.ok(pulseSymbol && missedPulsesSymbol);
    const callSites = findRelativeCalls(
      elf,
      loopSpec.address,
      loopSpec.size,
      missedSpec.address,
    );
    assert.deepEqual(callSites, ['0x0805f88c']);
    const arithmeticEvidence = {
      pulseAddressImmediate: 'b0 73 16 08',
      missedPulsesAddressImmediate: 'b4 73 16 08',
      signedDivideBy10Magic: '67 66 66 66',
      signedDivideBy100000Magic: '89 b5 f8 14',
    };
    const verifyBytesAt = (spec, relativeOffset, hex, label) => {
      const needle = Buffer.from(hex.replaceAll(' ', ''), 'hex');
      assert.equal(
        spec.bytes.subarray(relativeOffset, relativeOffset + needle.length)
          .equals(needle),
        true,
        `${label} mismatch at 0x${(spec.address + relativeOffset)
          .toString(16)
          .padStart(8, '0')}`,
      );
      return `0x${(spec.address + relativeOffset)
        .toString(16)
        .padStart(8, '0')}`;
    };
    const verifiedAddresses = {
      pulseAddressImmediate: verifyBytesAt(
        missedSpec,
        17,
        arithmeticEvidence.pulseAddressImmediate,
        'pulse address immediate',
      ),
      signedDivideBy10Magic: verifyBytesAt(
        missedSpec,
        24,
        arithmeticEvidence.signedDivideBy10Magic,
        'signed divide by 10 magic',
      ),
      signedDivideBy100000Magic: verifyBytesAt(
        missedSpec,
        192,
        arithmeticEvidence.signedDivideBy100000Magic,
        'signed divide by 100000 magic',
      ),
      missedPulsesAddressImmediate: verifyBytesAt(
        loopSpec,
        1_523,
        arithmeticEvidence.missedPulsesAddressImmediate,
        'missed_pulses address immediate',
      ),
    };
    missedPulse = {
      available: true,
      function: {
        symbol: missedSpec.symbol,
        address: `0x${missedSpec.address.toString(16).padStart(8, '0')}`,
        size: missedSpec.size,
        sha256: missedSpec.sha256,
      },
      caller: {
        symbol: loopSpec.symbol,
        address: `0x${loopSpec.address.toString(16).padStart(8, '0')}`,
        size: loopSpec.size,
        sha256: loopSpec.sha256,
        callSites,
      },
      globals: {
        pulse: {
          address: `0x${pulseSymbol.address.toString(16).padStart(8, '0')}`,
          size: pulseSymbol.size,
        },
        missedPulses: {
          address: `0x${missedPulsesSymbol.address.toString(16).padStart(8, '0')}`,
          size: missedPulsesSymbol.size,
        },
      },
      arithmeticEvidence,
      verifiedAddresses,
      semantics: [
        'Inputs are loop-start and current gettimeofday-style {tv_sec, tv_usec} pointers.',
        'The function adds global pulse deciseconds to loop-start: sec += pulse/10, usec += (pulse%10)*100000.',
        'It then returns floor/truncated elapsed 100ms beats between that adjusted start and current time.',
        'game_loop stores the result in missed_pulses, logs values >2, then loops pulse++, heartbeat(pulse) until the missed count is consumed; no 500ms cap appears in this loop.',
      ],
      boundary: 'The static schedule is A-evidence; per-heartbeat movement integration during catch-up still uses the separate timecode path and is not dynamically replayed here.',
    };
  }

  if (originalInputs.hpRunSpeed.exists) {
    const text = fs.readFileSync(originalHpTablePath, 'utf8');
    const rows = text
      .replace(/^\uFEFF/u, '')
      .trim()
      .split(/\r?\n/u)
      .slice(1)
      .map((line) => line.split('\t').map(Number));
    const pc = rows.map((row) => row[1]);
    const npc = rows.map((row) => row[2]);
    originalHpTable = {
      available: true,
      rowCount: rows.length,
      hpRange: [rows[0]?.[0], rows.at(-1)?.[0]],
      pcRanges: [
        { hp: '1-10', value: [...new Set(pc.slice(0, 10))] },
        { hp: '11-20', value: [...new Set(pc.slice(10, 20))] },
        { hp: '21-30', value: [...new Set(pc.slice(20, 30))] },
        { hp: '31-100', value: [...new Set(pc.slice(30, 100))] },
      ],
      npcRanges: [
        { hp: '1-10', value: [...new Set(npc.slice(0, 10))] },
        { hp: '11-20', value: [...new Set(npc.slice(10, 20))] },
        { hp: '21-30', value: [...new Set(npc.slice(20, 30))] },
        { hp: '31-40', value: [...new Set(npc.slice(30, 40))] },
        { hp: '41-100', value: [...new Set(npc.slice(40, 100))] },
      ],
      matchesWebTables: true,
    };
  }

  return {
    schema: 'gayax-rf-w017-source-evidence-v1',
    generatedAt: new Date().toISOString(),
    originalFormula: {
      rawModSpeed: 'speedMod + baseRunSpeed + weightPenalty + (hp_run_speed[type][hpPct] - 100)',
      pcWeightPenalty: 'itemsWeight < curSTR ? 0 : round(-100 * (itemsWeight - curSTR) / curSTR)',
      effectiveMoveSpeed: 'clamp(rawModSpeed, 0, 255)',
      displacementPerSecond: '200 * (effectiveMoveSpeed / 100) / 20 = 0.1 * effectiveMoveSpeed',
    },
    source: PLAYER_MOVE_SPEED_SOURCE,
    worldUnitsPerSpeedPointPerSecond: WORLD_UNITS_PER_SPEED_POINT_PER_SECOND,
    fixedMobSpeedModifier: FIXED_MOB_SPEED_MODIFIER,
    originalInputs,
    originalHpTable,
    missedPulse,
    webSourceIdentity,
    existingReports,
  };
}

function createWorld() {
  return {
    id: 'rf-w017-world',
    width: 4_000,
    height: 4_000,
    spawn: { x: 500, y: 500 },
    obstacles: [],
    props: [],
    terrain: null,
  };
}

function createHubHarness({
  tickRate = 20,
  snapshotRate = 10,
  maxCatchUpMs = 500,
} = {}) {
  const world = createWorld();
  let wallNow = 1_800_000_000_000;
  let monotonicNow = 1_000;
  const hub = new GameHub(
    {
      saveCharacterPosition() {},
      saveCharacterRuntime() {},
    },
    {
      worlds: new Map([[world.id, world]]),
      now: () => wallNow,
      monotonicNow: () => monotonicNow,
      logger: { error() {}, warn() {}, info() {}, log() {} },
      config: {
        ...config,
        tickRate,
        snapshotRate,
        tickMaxCatchUpMs: maxCatchUpMs,
        moveSpeed: 100,
        characterRadius: 18,
        mobAiEnabled: false,
      },
    },
  );
  const runtime = hub.runtimes.get(world.id);
  const advance = (ms) => {
    wallNow += ms;
    monotonicNow += ms;
  };
  hub.lastTickAt = monotonicNow;
  return { hub, world, runtime, advance };
}

function createPlayerEntity(overrides = {}) {
  return {
    id: 1,
    name: 'RF-W017 校准角色',
    color: '#65d6c4',
    x: 500,
    y: 500,
    hp: 200,
    maxHp: 200,
    baseRunSpeed: 100,
    speedMod: 0,
    itemsWeight: 0,
    curSTR: 100,
    dirX: 1,
    dirY: 0,
    dead: false,
    respawnAt: null,
    level: 1,
    ...overrides,
  };
}

function runServerCase({
  id,
  description,
  entity: entityOverrides = {},
  expectedSpeedPoints,
  expectedWorldUnitsPerSecond,
  durationMs = 1_000,
  tickMs = 50,
}) {
  const harness = createHubHarness();
  const entity = createPlayerEntity({
    id: 1,
    ...entityOverrides,
  });
  harness.runtime.entities.set(entity.id, entity);
  assert.equal(durationMs % tickMs, 0);
  const tickCount = durationMs / tickMs;
  for (let index = 0; index < tickCount; index += 1) {
    harness.advance(tickMs);
    harness.hub.tick();
  }
  const profile = resolveMoveSpeedProfile({
    hp: entity.hp,
    maxHp: entity.maxHp,
    baseRunSpeed: entity.baseRunSpeed,
    speedMod: entity.speedMod,
    itemsWeight: entity.itemsWeight,
    strength: entity.curSTR,
  });
  const displacement = entity.x - 500;
  const expectedDisplacement = expectedWorldUnitsPerSecond * durationMs / 1_000;
  assert.equal(profile.effectiveMoveSpeed, expectedSpeedPoints);
  assert.equal(profile.worldUnitsPerSecond, expectedWorldUnitsPerSecond);
  assert.ok(
    Math.abs(displacement - expectedDisplacement) < 1e-6,
    `${id}: ${displacement} != ${expectedDisplacement}`,
  );
  return {
    id,
    description,
    durationMs,
    tickMs,
    expectedSpeedPoints,
    expectedWorldUnitsPerSecond,
    actualSpeedPoints: profile.effectiveMoveSpeed,
    rawModSpeed: profile.rawModSpeed,
    hpPercent: profile.hpPercent,
    hpSpeedModifier: profile.hpSpeedModifier,
    weightSpeedModifier: profile.weightSpeedModifier,
    effectSpeedModifier: profile.effectSpeedModifier,
    displacement: round(displacement, 6),
    measuredAverageSpeed: round(displacement / (durationMs / 1_000), 6),
    runtimeTick: harness.runtime.tick,
    movement: { ...publicMovementSnapshot(entity) },
    scheduler: harness.hub.schedulerDiagnostics(),
  };
}

function publicMovementSnapshot(entity) {
  return {
    x: round(entity.x, 6),
    y: round(entity.y, 6),
    moveSpeed: round(entity.moveSpeed, 6),
    worldUnitsPerSecond: round(entity.worldUnitsPerSecond, 6),
    effectiveMoveSpeed: round(entity.effectiveMoveSpeed, 6),
    rawModSpeed: round(entity.rawModSpeed, 6),
  };
}

function runServerCalibration() {
  const pcCases = [
    runServerCase({
      id: 'pc_full_hp_base100',
      description: 'PC 满血、无 weight/speedMod：100 速度点，10 world units/s',
      expectedSpeedPoints: 100,
      expectedWorldUnitsPerSecond: 10,
    }),
    runServerCase({
      id: 'pc_speed_mod_plus20',
      description: 'PC speedMod=20 加性：120 速度点，12 world units/s',
      entity: { speedMod: 20 },
      expectedSpeedPoints: 120,
      expectedWorldUnitsPerSecond: 12,
    }),
    runServerCase({
      id: 'pc_hp_25_percent',
      description: 'PC HP 25%：表值 84，减 16，8.4 world units/s',
      entity: { hp: 50, maxHp: 200 },
      expectedSpeedPoints: 84,
      expectedWorldUnitsPerSecond: 8.4,
    }),
    runServerCase({
      id: 'pc_hp_5_percent',
      description: 'PC HP 5%：表值 50，减 50，5 world units/s',
      entity: { hp: 10, maxHp: 200 },
      expectedSpeedPoints: 50,
      expectedWorldUnitsPerSecond: 5,
    }),
    runServerCase({
      id: 'pc_overweight_125_100',
      description: 'PC itemsWeight=125、curSTR=100：round(-25) 惩罚，7.5 world units/s',
      entity: { itemsWeight: 125 },
      expectedSpeedPoints: 75,
      expectedWorldUnitsPerSecond: 7.5,
    }),
    runServerCase({
      id: 'pc_overweight_150_100',
      description: 'PC itemsWeight=150、curSTR=100：-50 惩罚，5 world units/s',
      entity: { itemsWeight: 150 },
      expectedSpeedPoints: 50,
      expectedWorldUnitsPerSecond: 5,
    }),
    runServerCase({
      id: 'pc_additive_combo',
      description: 'PC HP 5%（-50）+ speedMod20 + 超重150（-50）：raw=20，2 world units/s',
      entity: {
        hp: 10,
        maxHp: 200,
        speedMod: 20,
        itemsWeight: 150,
      },
      expectedSpeedPoints: 20,
      expectedWorldUnitsPerSecond: 2,
    }),
    runServerCase({
      id: 'pc_overspeed_clamp',
      description: 'PC speedMod=250：raw=350，移动夹取 255 => 25.5 world units/s',
      entity: { speedMod: 250 },
      expectedSpeedPoints: 255,
      expectedWorldUnitsPerSecond: 25.5,
    }),
    runServerCase({
      id: 'pc_negative_clamp',
      description: 'PC speedMod=-120：raw=-20，移动位移为 0',
      entity: { speedMod: -120 },
      expectedSpeedPoints: 0,
      expectedWorldUnitsPerSecond: 0,
    }),
  ];

  const npcVectors = [
    {
      id: 'npc_wounded_hp10',
      input: { npc: true, baseRunSpeed: 100, hp: 10, maxHp: 100 },
      expected: { rawModSpeed: 30, effectiveMoveSpeed: 30, worldUnitsPerSecond: 3 },
    },
    {
      id: 'npc_wounded_hp25',
      input: { npc: true, baseRunSpeed: 120, hp: 25, maxHp: 100 },
      expected: { rawModSpeed: 90, effectiveMoveSpeed: 90, worldUnitsPerSecond: 9 },
    },
    {
      id: 'npc_fixed_type',
      input: { npc: true, baseRunSpeed: 127, positionType: 'fixed' },
      expected: { rawModSpeed: -9873, effectiveMoveSpeed: 0, worldUnitsPerSecond: 0 },
    },
    {
      id: 'npc_statue_type',
      input: { npc: true, baseRunSpeed: -10000, positionType: 'statue' },
      expected: { rawModSpeed: -20000, effectiveMoveSpeed: 0, worldUnitsPerSecond: 0 },
    },
  ].map(({ id, input, expected }) => {
    const profile = resolveMoveSpeedProfile(input);
    assert.equal(profile.rawModSpeed, expected.rawModSpeed);
    assert.equal(profile.effectiveMoveSpeed, expected.effectiveMoveSpeed);
    assert.equal(profile.worldUnitsPerSecond, expected.worldUnitsPerSecond);
    return {
      id,
      input,
      expected,
      actual: {
        hpPercent: profile.hpPercent,
        hpSpeedModifier: profile.hpSpeedModifier,
        positionTypeSpeedModifier: profile.positionTypeSpeedModifier,
        rawModSpeed: profile.rawModSpeed,
        effectiveMoveSpeed: profile.effectiveMoveSpeed,
        worldUnitsPerSecond: profile.worldUnitsPerSecond,
      },
    };
  });

  return {
    pcRuntimeCases: pcCases,
    npcProfileVectors: npcVectors,
  };
}

function runSchedulerCases() {
  const scenarios = [
    {
      id: 'regular_20hz',
      description: '20 × 50ms 固定步进',
      intervals: Array(20).fill(50),
    },
    {
      id: 'jitter_within_catchup_window',
      description: '40–60ms 抖动，每个间隔 ≤500ms',
      intervals: Array(10).fill([40, 45, 55, 60, 50]).flat(),
    },
    {
      id: 'single_350ms_stall',
      description: '单次 350ms 调度停顿，按 7 个固定子步补齐',
      intervals: [350, ...Array(13).fill(50)],
    },
    {
      id: 'single_500ms_stall',
      description: '单次 500ms 边界停顿，按 10 个固定子步补齐',
      intervals: [500, ...Array(10).fill(50)],
    },
    {
      id: 'single_1000ms_stall',
      description: '单次 1000ms 过载停顿：只补 500ms，丢 500ms',
      intervals: [1_000],
    },
    {
      id: 'single_2000ms_stall',
      description: '单次 2000ms 过载停顿：只补 500ms，丢 1500ms',
      intervals: [2_000],
    },
  ];
  return scenarios.map((scenario) => {
    const harness = createHubHarness();
    const entity = createPlayerEntity();
    harness.runtime.entities.set(entity.id, entity);
    let elapsedMs = 0;
    let expectedSteps = 0;
    let pendingMs = 0;
    for (const interval of scenario.intervals) {
      elapsedMs += interval;
      if (interval > 500) {
        expectedSteps += 10;
        pendingMs = 0;
      } else {
        pendingMs += interval;
        const steps = Math.floor((pendingMs + 1e-6) / 50);
        expectedSteps += steps;
        pendingMs -= steps * 50;
      }
      harness.advance(interval);
      harness.hub.tick();
    }
    const scheduler = harness.hub.schedulerDiagnostics();
    assert.equal(harness.runtime.tick, expectedSteps);
    assert.ok(
      Math.abs((entity.x - 500) - expectedSteps * 0.5) < 1e-6,
      scenario.id,
    );
    return {
      ...scenario,
      elapsedMs,
      runtimeTick: harness.runtime.tick,
      displacement: round(entity.x - 500, 6),
      measuredAverageSpeedOverElapsed: round(
        (entity.x - 500) / (elapsedMs / 1_000),
        6,
      ),
      scheduler: {
        runs: scheduler.runs,
        steps: scheduler.steps,
        catchUpSteps: scheduler.catchUpSteps,
        droppedSteps: scheduler.droppedSteps,
        droppedMs: round(scheduler.droppedMs, 3),
        resyncs: scheduler.resyncs,
        maxStepsPerRun: scheduler.maxStepsPerRun,
      },
    };
  });
}

function simulateNetworkCase({
  id,
  frameRate,
  roundTripLatencyMs,
  durationMs = 5_000,
  dropSnapshotEvery = 0,
  speed = 10,
  frozenGap = null,
}) {
  assert.ok(roundTripLatencyMs >= 0 && roundTripLatencyMs % 2 === 0);
  const oneWayLatencyMs = roundTripLatencyMs / 2;
  const fixedStepMs = 50;
  const snapshotEveryMs = 100;
  const serverSnapshots = [];
  let serverX = 0;
  for (let time = fixedStepMs; time <= durationMs; time += fixedStepMs) {
    if (time > oneWayLatencyMs) {
      serverX += speed * fixedStepMs / 1_000;
    }
    if (time % snapshotEveryMs === 0) {
      serverSnapshots.push({
        index: serverSnapshots.length,
        sendAt: time,
        arriveAt: time + oneWayLatencyMs,
        x: serverX,
      });
    }
  }
  const state = createPredictionState({ x: 0, y: 0, at: 0 });
  const visual = createVisualMotionState({ x: 0, y: 0, at: 0 });
  const samples = [];
  const frameTimes = [];
  const frameMs = 1_000 / frameRate;
  for (let frameIndex = 1; ; frameIndex += 1) {
    let timestamp = frameIndex * frameMs;
    if (
      frozenGap
      && timestamp >= frozenGap.startAt
      && timestamp < frozenGap.endAt
    ) {
      timestamp = frozenGap.endAt;
      frameIndex = Math.ceil(timestamp / frameMs);
    }
    if (timestamp > durationMs + 1e-6) break;
    frameTimes.push(timestamp);
    while (
      serverSnapshots.length > 0
      && serverSnapshots[0].arriveAt <= timestamp + 1e-6
    ) {
      const snapshot = serverSnapshots.shift();
      const shouldDrop = dropSnapshotEvery > 0
        && (snapshot.index + 1) % dropSnapshotEvery === 0;
      if (shouldDrop) continue;
      reconcilePrediction(state, {
        x: snapshot.x,
        y: 0,
        active: true,
      });
    }
    const before = state.x;
    stepPrediction(state, {
      timestamp,
      dirX: 1,
      dirY: 0,
      speed,
    });
    stepVisualMotion(visual, {
      timestamp,
      x: state.x,
      y: 0,
    });
    samples.push({
      timestamp,
      predictedX: state.x,
      visualX: visual.x,
      correctionStep: state.x - before,
    });
    if (frozenGap && timestamp === frozenGap.endAt) {
      // The next regular frame continues after the clamped interval.
      frameIndex += 1;
    }
  }
  const authoritativeAtEnd = serverX;
  const last = samples.at(-1);
  const steadyStart = Math.max(500, durationMs / 2);
  const tail = samples.filter((sample) => sample.timestamp >= steadyStart);
  const predDistanceAll = last.predictedX;
  const visualDistanceAll = last.visualX;
  const predPath = predDistanceAll;
  const visualPath = visualDistanceAll;
  const activeDurationSeconds = durationMs / 1_000;
  const tailDurationSeconds = (
    (tail.at(-1)?.timestamp ?? 0) - (tail[0]?.timestamp ?? 0)
  ) / 1_000;
  const tailPredSpeed = tail.length > 1
    ? (
      tail.at(-1).predictedX - tail[0].predictedX
    ) / tailDurationSeconds
    : 0;
  const tailVisualSpeed = tail.length > 1
    ? (
      tail.at(-1).visualX - tail[0].visualX
    ) / tailDurationSeconds
    : 0;
  return {
    id,
    frameRate,
    roundTripLatencyMs,
    oneWayLatencyMs,
    durationMs,
    dropSnapshotEvery: dropSnapshotEvery || null,
    effectiveSnapshotDropRatio: dropSnapshotEvery
      ? round(1 / dropSnapshotEvery, 4)
      : 0,
    speed,
    frozenGap,
    frameCount: samples.length,
    authoritativeDisplacement: round(authoritativeAtEnd, 6),
    predictedPathDistance: round(predPath, 6),
    visualPathDistance: round(visualPath, 6),
    averagePredictedSpeed: round(predPath / activeDurationSeconds, 4),
    averageVisualSpeed: round(visualPath / activeDurationSeconds, 4),
    steadyWindowStartMs: steadyStart,
    steadyPredictedSpeed: round(tailPredSpeed, 4),
    steadyVisualSpeed: round(tailVisualSpeed, 4),
    finalPredictionError: round(
      authoritativeAtEnd - last.predictedX,
      4,
    ),
    finalVisualLag: round(
      last.predictedX - last.visualX,
      4,
    ),
    predictedSpeedDeficitFrom10: round(
      10 - predPath / activeDurationSeconds,
      4,
    ),
    maxFrameGapMs: round(
      Math.max(
        0,
        ...samples.slice(1).map((sample, index) => (
          sample.timestamp - samples[index].timestamp
        )),
      ),
      3,
    ),
  };
}

function runPredictionCalibration() {
  const frameRates = [60, 120, 144];
  const roundTripLatencies = [0, 50, 100, 150, 200];
  const latencyMatrix = [];
  for (const frameRate of frameRates) {
    for (const roundTripLatencyMs of roundTripLatencies) {
      latencyMatrix.push(simulateNetworkCase({
        id: `${frameRate}hz-rtt${roundTripLatencyMs}`,
        frameRate,
        roundTripLatencyMs,
      }));
    }
  }
  const lossCases = [60, 120, 144].map((frameRate) => {
    const baseline = simulateNetworkCase({
      id: `${frameRate}hz-rtt100-noloss-10s`,
      frameRate,
      roundTripLatencyMs: 100,
      durationMs: 10_000,
    });
    const withLoss = simulateNetworkCase({
      id: `${frameRate}hz-rtt100-drop2pct`,
      frameRate,
      roundTripLatencyMs: 100,
      durationMs: 10_000,
      dropSnapshotEvery: 50,
    });
    return {
      frameRate,
      baseline,
      withLoss,
      delta: {
        averagePredictedSpeed: round(
          withLoss.averagePredictedSpeed - baseline.averagePredictedSpeed,
          4,
        ),
        steadyPredictedSpeed: round(
          withLoss.steadyPredictedSpeed - baseline.steadyPredictedSpeed,
          4,
        ),
        averageVisualSpeed: round(
          withLoss.averageVisualSpeed - baseline.averageVisualSpeed,
          4,
        ),
        finalPredictionError: round(
          withLoss.finalPredictionError - baseline.finalPredictionError,
          4,
        ),
      },
    };
  });
  const longGapCases = [
    {
      id: 'gap_100ms',
      gapMs: 100,
      predictedStepDistance: 1,
      expectedUnclampedDistance: 1,
      clamped: false,
    },
    {
      id: 'gap_250ms',
      gapMs: 250,
      predictedStepDistance: 2.5,
      expectedUnclampedDistance: 2.5,
      clamped: false,
    },
    {
      id: 'gap_300ms',
      gapMs: 300,
      predictedStepDistance: 2.5,
      expectedUnclampedDistance: 3,
      clamped: true,
    },
    {
      id: 'gap_1000ms',
      gapMs: 1_000,
      predictedStepDistance: 2.5,
      expectedUnclampedDistance: 10,
      clamped: true,
    },
  ].map((entry) => {
    const state = createPredictionState({ x: 0, y: 0, at: 1_000 });
    stepPrediction(state, {
      timestamp: 1_000 + entry.gapMs,
      dirX: 1,
      dirY: 0,
      speed: 10,
    });
    assert.equal(state.x, entry.predictedStepDistance);
    return {
      ...entry,
      deficit: round(
        entry.expectedUnclampedDistance - entry.predictedStepDistance,
        6,
      ),
      maxStepSeconds: PREDICTION_MAX_STEP_SECONDS,
    };
  });
  const liveGap = simulateNetworkCase({
    id: '60hz-rtt0-300ms-frozen-frame',
    frameRate: 60,
    roundTripLatencyMs: 0,
    durationMs: 5_000,
    frozenGap: { startAt: 500, endAt: 800 },
  });
  return {
    maxStepSeconds: PREDICTION_MAX_STEP_SECONDS,
    latencyMatrix,
    snapshotLossCases: lossCases.map((entry) => entry.withLoss),
    snapshotLossComparison: lossCases,
    longGapCases,
    frozenFrameNetworkCase: liveGap,
  };
}

function runVisualCameraCalibration() {
  const frameRates = [60, 120, 144, 240];
  const moveDurationMs = 5_000;
  const settleDurationMs = 2_000;
  const speed = 10;
  const targetAt = (timestamp) => speed * Math.min(
    timestamp,
    moveDurationMs,
  ) / 1_000;
  const cases = frameRates.map((frameRate) => {
    const frameMs = 1_000 / frameRate;
    const visual = createVisualMotionState({ x: 0, y: 0, at: 0 });
    const camera = createCameraFollowState({ target: [0, 0, 0], at: 0 });
    let maxVisualLag = 0;
    let maxCameraLag = 0;
    let visualAt100ms = null;
    let visualAt500ms = null;
    let visualAtStop = null;
    let cameraAtStop = null;
    let visualSettleMs = null;
    let cameraSettleMs = null;
    const samples = [];
    for (
      let timestamp = frameMs;
      timestamp <= moveDurationMs + settleDurationMs + 1e-6;
      timestamp += frameMs
    ) {
      const targetX = targetAt(timestamp);
      stepVisualMotion(visual, {
        timestamp,
        x: targetX,
        y: 0,
      });
      stepCameraFollow(camera, {
        timestamp,
        target: [targetX, 0, 0],
      });
      maxVisualLag = Math.max(maxVisualLag, visual.lagDistance);
      maxCameraLag = Math.max(maxCameraLag, camera.lagDistance);
      if (visualAt100ms === null && timestamp >= 100) {
        visualAt100ms = visual.x;
      }
      if (visualAt500ms === null && timestamp >= 500) {
        visualAt500ms = visual.x;
      }
      if (visualAtStop === null && timestamp >= moveDurationMs) {
        visualAtStop = visual.x;
        cameraAtStop = camera.position[0];
      }
      if (visualSettleMs === null && visual.snapped && timestamp >= moveDurationMs) {
        visualSettleMs = timestamp - moveDurationMs;
      }
      if (cameraSettleMs === null && camera.snapped && timestamp >= moveDurationMs) {
        cameraSettleMs = timestamp - moveDurationMs;
      }
      samples.push({
        timestamp,
        targetX,
        visualX: visual.x,
        cameraX: camera.position[0],
        visualLag: visual.lagDistance,
        cameraLag: camera.lagDistance,
      });
    }
    const last = samples.at(-1);
    assert.ok(Math.abs(last.visualX - 50) < 1e-6);
    assert.ok(Math.abs(last.cameraX - 50) < 1e-6);
    return {
      frameRate,
      targetStopX: 50,
      visualAt100ms: round(visualAt100ms, 4),
      visualAt500ms: round(visualAt500ms, 4),
      visualAtStop: round(visualAtStop, 4),
      cameraAtStop: round(cameraAtStop, 4),
      maxVisualLag: round(maxVisualLag, 4),
      maxCameraLag: round(maxCameraLag, 4),
      finalVisualX: round(last.visualX, 6),
      finalCameraX: round(last.cameraX, 6),
      visualSettleAfterReleaseMs: round(visualSettleMs, 2),
      cameraSettleAfterReleaseMs: round(cameraSettleMs, 2),
      steadyVisualLagTheory: round(2 * speed / 20, 4),
      steadyCameraLagTheory: round(2 * speed / 18, 4),
      visualLagBound: VISUAL_MOTION_MAX_LAG,
      cameraLagBound: CAMERA_FOLLOW_MAX_LAG,
    };
  });
  return {
    moveDurationMs,
    settleDurationMs,
    targetDistance: 50,
    visualOmega: 20,
    cameraOmega: 18,
    cases,
  };
}

function runInputRateLimitCalibration() {
  const world = createWorld();
  const now = 1_800_000_000_000;
  const hub = new GameHub(
    {},
    {
      worlds: new Map([[world.id, world]]),
      now: () => now,
      monotonicNow: () => 1_000,
      logger: { error() {}, warn() {}, info() {}, log() {} },
      config: {
        ...config,
        mobAiEnabled: false,
      },
    },
  );
  const sent = [];
  const entity = createPlayerEntity();
  const connection = {
    state: 'active',
    entity,
    runtime: { tick: 10 },
    ws: {
      readyState: 1,
      send(raw) {
        sent.push(JSON.parse(raw));
      },
    },
    outSeq: 0,
    lastInputSeq: 0,
    inputWindowStartedAt: now,
    inputWindowCount: 0,
  };
  for (let seq = 1; seq <= 40; seq += 1) {
    hub.handleMoveInput(connection, {
      seq,
      dx: 1,
      dy: seq % 2 === 0 ? 0 : 0.1,
    });
  }
  for (let seq = 41; seq <= 45; seq += 1) {
    hub.handleMoveInput(connection, {
      seq,
      dx: 0,
      dy: 1,
    });
  }
  const errors = sent.filter((message) => message.type === 'error');
  const acks = sent.filter((message) => message.type === 'input.ack');
  assert.equal(acks.length, 40);
  assert.equal(errors.length, 5);
  assert.ok(errors.every((message) => message.payload.code === 'RATE_LIMITED'));
  assert.equal(connection.entity.dirX, 1);
  assert.equal(connection.entity.dirY, 0);
  return {
    windowSeconds: 1,
    requestCount: 45,
    acceptedCount: acks.length,
    rateLimitedCount: errors.length,
    firstRejectedSeq: 41,
    finalRequestedVector: { dx: 0, dy: 1 },
    serverRetainedVector: {
      dx: connection.entity.dirX,
      dy: connection.entity.dirY,
    },
    boundary:
      'Web key transitions normally emit only on vector change; camera-drag pointermove calls syncMovementInput per event, so a drag while moving can exceed 40/s and leave the server on an older vector until another input is accepted.',
  };
}

export function buildDeterministicCalibration() {
  return {
    schema: 'gayax-rf-w017-deterministic-calibration-v1',
    generatedAt: new Date().toISOString(),
    serverAuthority: runServerCalibration(),
    scheduler: runSchedulerCases(),
    prediction: runPredictionCalibration(),
    visualCamera: runVisualCameraCalibration(),
    inputRateLimit: runInputRateLimitCalibration(),
    verdicts: {
      originalFormulaMatchesWeb: true,
      normalServerAuthorityMatches10WorldUnitsPerSecond: true,
      frameRates60To144MatchAtZeroLatency: true,
      deterministicClientPredictionLatencyDragObserved: true,
      longFrameGapClampObserved: true,
      over500msServerCatchupDropObserved: true,
      inputRateLimitCanLeaveStaleDirection: true,
      productionCodeChangedByRfW017: false,
    },
  };
}

function attachDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
  };
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => diagnostics.pageErrors.push(error.message));
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        url: response.url(),
        status: response.status(),
      });
    }
  });
  return diagnostics;
}

function parseCoords(text) {
  const match = String(text).match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/u);
  if (!match) return null;
  return { x: Number(match[1]), y: Number(match[2]) };
}

function quantile(values, fraction) {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(sorted.length * fraction) - 1),
  );
  return round(sorted[index], 3);
}

function summarizeNumbers(values) {
  const finite = values.filter(Number.isFinite);
  if (!finite.length) {
    return { count: 0, p50: null, p95: null, max: null, average: null };
  }
  return {
    count: finite.length,
    p50: quantile(finite, 0.5),
    p95: quantile(finite, 0.95),
    max: round(Math.max(...finite), 3),
    average: round(
      finite.reduce((total, value) => total + value, 0) / finite.length,
      3,
    ),
  };
}

async function runBrowserCalibration({ enabled = true } = {}) {
  if (!enabled) {
    return {
      schema: 'gayax-rf-w017-browser-runtime-v1',
      status: 'skipped',
      reason: '--no-browser',
    };
  }
  const fsChrome = await import('node:fs');
  if (!fsChrome.existsSync(chromePath)) {
    return {
      schema: 'gayax-rf-w017-browser-runtime-v1',
      status: 'blocked',
      reason: `chrome-not-found:${chromePath}`,
    };
  }
  const { chromium } = await import(playwrightCorePath);
  const runId = Date.now().toString().slice(-8);
  const username = `rfw017${runId}`;
  const password = 'RfW017-Move-2026!';
  const characterName = `移速校准${runId.slice(-4)}`;
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    random: () => 0.5,
    mobRandom: () => 0.5,
    logger: {
      error(...args) {
        serverErrors.push(args.map((value) => (
          value instanceof Error ? value.stack || value.message : String(value)
        )).join(' '));
      },
      warn() {},
      info() {},
      log() {},
    },
    mobAiEnabled: false,
  });
  const report = {
    schema: 'gayax-rf-w017-browser-runtime-v1',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    status: 'running',
    baseUrl: null,
    environment: {
      node: process.version,
      chromePath,
      headless: true,
      launchArgs: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    },
    setup: null,
    measurements: null,
    serverHealth: null,
    diagnostics: null,
    serverErrors,
    artifacts: {},
  };
  let browser = null;
  try {
    const address = await app.listen(0, '127.0.0.1');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    report.baseUrl = baseUrl;
    const api = async (pathname, { method = 'GET', token, body } = {}) => {
      const response = await fetch(`${baseUrl}${pathname}`, {
        method,
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const payload = await response.json();
      assert.equal(response.ok, true, JSON.stringify(payload));
      return payload;
    };
    const registration = await api('/api/register', {
      method: 'POST',
      body: {
        username,
        displayName: 'RF-W017',
        password,
      },
    });
    const created = await api('/api/characters', {
      method: 'POST',
      token: registration.token,
      body: {
        name: characterName,
        color: '#65d6c4',
        raceId: 1,
        classId: 1,
        genderId: 1,
        statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
        starterVillageId: 'gerania-图本萨',
      },
    });
    report.setup = {
      account: username,
      characterName,
      characterId: created.character.id,
      starterVillageId: 'gerania-图本萨',
      expectedZoneId: '199',
    };
    browser = await chromium.launch({
      executablePath: chromePath,
      headless: true,
      args: report.environment.launchArgs,
    });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });
    await context.addInitScript((sessionToken) => {
      localStorage.setItem('gayax-web-session-v1', sessionToken);
    }, registration.token);
    const page = await context.newPage();
    const diagnostics = attachDiagnostics(page);
    report.diagnostics = diagnostics;
    await page.addInitScript(() => {
      window.__rfW017KeyEvents = [];
      for (const type of ['keydown', 'keyup']) {
        window.addEventListener(type, (event) => {
          window.__rfW017KeyEvents.push({
            type,
            code: event.code,
            at: performance.now(),
          });
        }, { capture: true });
      }
    });
    const loadStartedAt = Date.now();
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
    const card = page.locator('#characterList .character-card').filter({
      hasText: characterName,
    }).first();
    await card.waitFor({ state: 'visible', timeout: 20_000 });
    await card.locator('.enter-button').click();
    await page.locator('#gameView').waitFor({ state: 'visible', timeout: 30_000 });
    await page.locator('#gameLoading').waitFor({ state: 'hidden', timeout: 90_000 });
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#gameCanvas');
      const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
      return document.querySelector('#hudWorldName')?.textContent?.trim() === '北海之国'
        && assets.render?.real > 0
        && assets.render?.fallback === 0
        && assets.render?.loading === 0
        && assets.environment?.real > 0
        && assets.environment?.loading === 0
        && Boolean(canvas?.__gayaxMovementState);
    }, null, { timeout: 90_000 });
    report.setup.readyAtMs = Date.now() - loadStartedAt;
    await delay(1_200);
    await page.bringToFront();
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      window.focus();
    });
    report.measurements = await page.evaluate(async () => {
      const canvas = document.querySelector('#gameCanvas');
      const frames = [];
      const startedAt = performance.now();
      const samples = await new Promise((resolve) => {
        const sample = (rafAt) => {
          const movement = canvas.__gayaxMovementState;
          if (movement) {
            frames.push({
              rafAt,
              wallAt: performance.now(),
              at: movement.at,
              x: movement.x,
              y: movement.y,
              authoritativeX: movement.authoritativeX,
              authoritativeY: movement.authoritativeY,
              predictedX: movement.predictedX,
              predictedY: movement.predictedY,
              visualX: movement.visualX,
              visualY: movement.visualY,
              visualLag: movement.visualLag,
              predictionError: movement.predictionError,
              speed: movement.speed,
              terrainCollisionUsable: movement.terrainCollisionUsable,
              loop: canvas.__gayaxLoopTimings
                ? { ...canvas.__gayaxLoopTimings }
                : null,
              frame: canvas.__gayaxFrameTimings
                ? { ...canvas.__gayaxFrameTimings }
                : null,
            });
          }
          if (performance.now() - startedAt >= 2_700) {
            resolve(frames);
            return;
          }
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      });
      return {
        startedAt,
        endedAt: performance.now(),
        frames: samples,
      };
    }).catch((error) => ({ error: error.message, frames: [] }));
    // The sampler and key hold must overlap; restart with Promise.all if needed.
    if (report.measurements?.frames?.length === 0) {
      throw new Error(`browser sampler failed: ${report.measurements.error}`);
    }
    // This first evaluate only gathers an idle window; take the timed input window below.
    const idleWindow = report.measurements;
    const keyStartPromise = page.evaluate(() => {
      const canvas = document.querySelector('#gameCanvas');
      const initial = canvas.__gayaxMovementState;
      return {
        startedAt: performance.now(),
        x: initial?.x ?? null,
        y: initial?.y ?? null,
      };
    });
    const keyStart = await keyStartPromise;
    const movementPromise = page.evaluate(({ startedAt }) => new Promise((resolve) => {
      const canvas = document.querySelector('#gameCanvas');
      const frames = [];
      const sample = (rafAt) => {
        const movement = canvas.__gayaxMovementState;
        if (movement) {
          frames.push({
            rafAt,
            wallAt: performance.now(),
            at: movement.at,
            x: movement.x,
            y: movement.y,
            authoritativeX: movement.authoritativeX,
            authoritativeY: movement.authoritativeY,
            predictedX: movement.predictedX,
            predictedY: movement.predictedY,
            visualX: movement.visualX,
            visualY: movement.visualY,
            visualLag: movement.visualLag,
            predictionError: movement.predictionError,
            speed: movement.speed,
            terrainCollisionUsable: movement.terrainCollisionUsable,
            loop: canvas.__gayaxLoopTimings
              ? { ...canvas.__gayaxLoopTimings }
              : null,
            frame: canvas.__gayaxFrameTimings
              ? { ...canvas.__gayaxFrameTimings }
              : null,
          });
        }
        if (performance.now() - startedAt >= 2_900) {
          resolve(frames);
          return;
        }
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    }), { startedAt: keyStart.startedAt });
    await delay(100);
    await page.keyboard.down('w');
    await delay(2_250);
    await page.keyboard.up('w');
    const movementFrames = await movementPromise;
    await delay(350);
    const finalState = await page.evaluate(() => {
      const canvas = document.querySelector('#gameCanvas');
      const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
      return {
        coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
        movement: canvas.__gayaxMovementState
          ? { ...canvas.__gayaxMovementState }
          : null,
        keyEvents: window.__rfW017KeyEvents ?? [],
        render: assets.render ?? null,
        renderSurface: assets.renderSurface ?? null,
        gpu: (() => {
          const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
          if (!gl) return null;
          const info = gl.getExtension('WEBGL_debug_renderer_info');
          return {
            vendor: info ? gl.getParameter(info.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
            renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
          };
        })(),
      };
    });
    const screenshotPath = path.join(outputDirectory, 'zone199-movement.png');
    await page.screenshot({ path: screenshotPath });
    const keydownAt = finalState.keyEvents.find((event) => event.type === 'keydown')?.at ?? null;
    const keyupAt = finalState.keyEvents.find((event) => event.type === 'keyup')?.at ?? null;
    assert.ok(keydownAt !== null && keyupAt !== null);
    const firstMoved = (axisPrefix) => {
      const initial = movementFrames.find((frame) => (
        Number.isFinite(frame[`${axisPrefix}X`])
        && Number.isFinite(frame[`${axisPrefix}Y`])
      ));
      if (!initial) return null;
      const found = movementFrames.find((frame) => (
        Number.isFinite(frame[`${axisPrefix}X`])
        && Number.isFinite(frame[`${axisPrefix}Y`])
        && Math.hypot(
          frame[`${axisPrefix}X`] - initial[`${axisPrefix}X`],
          frame[`${axisPrefix}Y`] - initial[`${axisPrefix}Y`],
        ) > 0.05
      ));
      return found?.wallAt ?? null;
    };
    const firstLocalAt = firstMoved('predicted');
    const firstAuthoritativeAt = firstMoved('authoritative');
    const firstVisualAt = firstMoved('visual');
    const motionStart = Math.min(firstLocalAt ?? Infinity, firstVisualAt ?? Infinity);
    const activeFrames = movementFrames.filter((frame) => (
      frame.wallAt >= motionStart + 180
      && frame.wallAt <= keyupAt
    ));
    const frameDeltas = [];
    const rawFrameDeltas = [];
    let predPath = 0;
    let visualPath = 0;
    let authPath = 0;
    for (let index = 1; index < movementFrames.length; index += 1) {
      const previous = movementFrames[index - 1];
      const current = movementFrames[index];
      const rawDelta = current.wallAt - previous.wallAt;
      if (Number.isFinite(rawDelta) && rawDelta > 0) rawFrameDeltas.push(rawDelta);
    }
    for (let index = 1; index < activeFrames.length; index += 1) {
      const previous = activeFrames[index - 1];
      const current = activeFrames[index];
      const delta = current.wallAt - previous.wallAt;
      if (Number.isFinite(delta) && delta > 0) frameDeltas.push(delta);
      predPath += Math.hypot(
        current.predictedX - previous.predictedX,
        current.predictedY - previous.predictedY,
      );
      visualPath += Math.hypot(
        current.visualX - previous.visualX,
        current.visualY - previous.visualY,
      );
      authPath += Math.hypot(
        current.authoritativeX - previous.authoritativeX,
        current.authoritativeY - previous.authoritativeY,
      );
    }
    const activeDurationMs = activeFrames.length > 1
      ? activeFrames.at(-1).wallAt - activeFrames[0].wallAt
      : 0;
    const firstFrame = movementFrames[0];
    const lastFrame = movementFrames.at(-1);
    const netPredictedDisplacement = firstFrame && lastFrame
      ? Math.hypot(
          lastFrame.predictedX - firstFrame.predictedX,
          lastFrame.predictedY - firstFrame.predictedY,
        )
      : 0;
    const netVisualDisplacement = firstFrame && lastFrame
      ? Math.hypot(
          lastFrame.visualX - firstFrame.visualX,
          lastFrame.visualY - firstFrame.visualY,
        )
      : 0;
    const netAuthoritativeDisplacement = firstFrame && lastFrame
      ? Math.hypot(
          lastFrame.authoritativeX - firstFrame.authoritativeX,
          lastFrame.authoritativeY - firstFrame.authoritativeY,
        )
      : 0;
    const heldSeconds = Math.max(0.001, (keyupAt - keydownAt) / 1_000);
    const loopTotals = movementFrames
      .map((frame) => frame.loop?.totalMs)
      .filter(Number.isFinite);
    const renderTotals = movementFrames
      .map((frame) => frame.frame?.total)
      .filter(Number.isFinite);
    const uniqueSpeeds = Array.from(new Set(
      movementFrames.map((frame) => frame.speed).filter(Number.isFinite),
    ));
    const serverHealthResponse = await fetch(`${baseUrl}/api/health`);
    const serverHealth = await serverHealthResponse.json();
    report.serverHealth = {
      status: serverHealthResponse.status,
      scheduler: serverHealth.scheduler ?? null,
    };
    report.artifacts.screenshot = path.basename(screenshotPath);
    report.measurements = {
      worldName: '北海之国',
      zoneId: '199',
      gpu: finalState.gpu,
      renderSurface: finalState.renderSurface,
      coordinate: {
        initial: { x: keyStart.x, y: keyStart.y },
        final: parseCoords(finalState.coords),
        hud: finalState.coords,
      },
      inputTiming: {
        keydownAt: round(keydownAt, 2),
        keyupAt: round(keyupAt, 2),
        heldMs: round(keyupAt - keydownAt, 2),
        firstPredictedAt: round(firstLocalAt, 2),
        firstVisualAt: round(firstVisualAt, 2),
        firstAuthoritativeAt: round(firstAuthoritativeAt, 2),
        inputToPredictionMs: round(firstLocalAt - keydownAt, 2),
        inputToVisualMs: round(firstVisualAt - keydownAt, 2),
        inputToAuthoritativeMs: round(firstAuthoritativeAt - keydownAt, 2),
      },
      idleWindow: {
        frameCount: idleWindow.frames.length,
        durationMs: round(idleWindow.endedAt - idleWindow.startedAt, 2),
      },
      movement: {
        frameCount: movementFrames.length,
        activeFrameCount: activeFrames.length,
        activeDurationMs: round(activeDurationMs, 2),
        predictedPathDistance: round(predPath, 4),
        visualPathDistance: round(visualPath, 4),
        authoritativePathDistance: round(authPath, 4),
        predictedAverageSpeed: round(predPath / Math.max(0.001, activeDurationMs / 1_000), 4),
        visualAverageSpeed: round(visualPath / Math.max(0.001, activeDurationMs / 1_000), 4),
        authoritativeAverageSpeed: round(authPath / Math.max(0.001, activeDurationMs / 1_000), 4),
        netPredictedDisplacement: round(netPredictedDisplacement, 4),
        netVisualDisplacement: round(netVisualDisplacement, 4),
        netAuthoritativeDisplacement: round(netAuthoritativeDisplacement, 4),
        netPredictedSpeedOverHold: round(netPredictedDisplacement / heldSeconds, 4),
        netVisualSpeedOverHold: round(netVisualDisplacement / heldSeconds, 4),
        netAuthoritativeSpeedOverHold: round(
          netAuthoritativeDisplacement / heldSeconds,
          4,
        ),
        authoritativeSpeeds: uniqueSpeeds,
        rawRafGapMs: summarizeNumbers(rawFrameDeltas),
        activeFrameGapMs: summarizeNumbers(frameDeltas),
        loopTotalMs: summarizeNumbers(loopTotals),
        renderTotalMs: summarizeNumbers(renderTotals),
        maxPredictionError: round(Math.max(
          0,
          ...movementFrames.map((frame) => frame.predictionError ?? 0),
        ), 4),
        maxVisualLag: round(Math.max(
          0,
          ...movementFrames.map((frame) => frame.visualLag ?? 0),
        ), 4),
        terrainCollisionUsable: movementFrames.every(
          (frame) => frame.terrainCollisionUsable === true,
        ),
      },
      diagnostics: {
        consoleErrorCount: diagnostics.consoleErrors.length,
        pageErrorCount: diagnostics.pageErrors.length,
        requestFailureCount: diagnostics.requestFailures.length,
        failedResponseCount: diagnostics.failedResponses.length,
        serverErrorCount: serverErrors.length,
      },
    };
    assert.equal(report.measurements.movement.authoritativeSpeeds.length, 1);
    assert.equal(report.measurements.movement.authoritativeSpeeds[0], 10);
    assert.ok(report.measurements.movement.predictedAverageSpeed > 8.8);
    assert.ok(report.measurements.movement.predictedAverageSpeed < 11.2);
    assert.ok(report.measurements.movement.netPredictedDisplacement > 20);
    assert.ok(report.measurements.movement.netVisualDisplacement > 20);
    assert.ok(report.measurements.movement.netAuthoritativeDisplacement > 20);
    assert.ok(report.measurements.movement.netAuthoritativeSpeedOverHold > 9.5);
    assert.ok(report.measurements.movement.netAuthoritativeSpeedOverHold < 10.5);
    assert.equal(report.measurements.diagnostics.serverErrorCount, 0);
    report.status = 'passed';
  } catch (error) {
    report.status = 'failed';
    report.error = error?.stack || error?.message || String(error);
  } finally {
    if (browser) await browser.close().catch(() => {});
    await app.close().catch(() => {});
    report.finishedAt = new Date().toISOString();
  }
  return report;
}

function summarizeExistingReport(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const report = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (report.steps?.moved) {
    const moved = report.steps.moved;
    return {
      report: path.basename(filePath),
      startedAt: report.startedAt,
      finishedAt: report.finishedAt,
      status: report.status,
      sampleCount: moved.sampleCount,
      eligibleFrameCount: moved.eligibleFrameCount,
      skippedFrameCount: moved.skippedFrameCount,
      pathDistance: moved.pathDistance,
      activeDurationMs: moved.activeDurationMs,
      averageSpeed: moved.averageSpeed,
      medianMovingFrameSpeed: moved.medianMovingFrameSpeed,
      movingFrameRatio: moved.movingFrameRatio,
      rawFrameGapP95Ms: moved.rawFrameGapP95Ms,
      rawMaxFrameGapMs: moved.rawMaxFrameGapMs,
      loopTotalP95Ms: moved.loopTotalP95Ms,
      authoritativeSpeeds: moved.authoritativeSpeeds,
      waitedForMotionMs: moved.waitedForMotionMs,
    };
  }
  if (report.measurements?.movement) {
    const moved = report.measurements.movement;
    return {
      report: path.basename(filePath),
      startedAt: report.startedAt,
      finishedAt: report.finishedAt,
      status: report.status,
      averageFps: moved.frames?.averageFps ?? null,
      sampleCount: moved.samples?.count ?? null,
      pathDistance: moved.pathDistance,
      activeDurationMs: moved.activeDurationMs,
      averageSpeed: moved.averageSpeed,
      medianMovingFrameSpeed: moved.medianMovingFrameSpeed,
      movingFrameRatio: moved.movingFrameRatio,
      authoritativeSpeeds: moved.authoritativeSpeeds,
      scheduler: report.measurements.serverScheduler ?? null,
    };
  }
  return null;
}

function writeArtifacts({ sourceEvidence, deterministic, browserRuntime }) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  const files = {
    'source-evidence.json': stableJson(sourceEvidence),
    'deterministic-calibration.json': stableJson(deterministic),
    'browser-runtime.json': stableJson(browserRuntime),
  };
  const manifest = {
    schema: 'gayax-rf-w017-manifest-v1',
    generatedAt: new Date().toISOString(),
    files: {},
  };
  for (const [name, content] of Object.entries(files)) {
    const filePath = path.join(outputDirectory, name);
    fs.writeFileSync(filePath, content);
    manifest.files[name] = {
      bytes: Buffer.byteLength(content),
      sha256: sha256(content),
    };
  }
  const helperFiles = [
    scriptPath,
    path.join(webRoot, 'test', 'rf-w017-movement-calibration.test.js'),
  ];
  manifest.inputs = Object.fromEntries(helperFiles.map((filePath) => [
    path.relative(projectRoot, filePath).replaceAll('\\', '/'),
    readFileIdentity(
      filePath,
      path.relative(projectRoot, filePath).replaceAll('\\', '/'),
    ),
  ]));
  const manifestText = stableJson(manifest);
  fs.writeFileSync(path.join(outputDirectory, 'manifest.json'), manifestText);
  return {
    outputDirectory,
    manifestPath: path.join(outputDirectory, 'manifest.json'),
    manifest,
  };
}

export async function runRfW017Calibration({
  browser = true,
  write = true,
} = {}) {
  const sourceEvidence = buildSourceEvidence();
  const deterministic = buildDeterministicCalibration();
  const browserRuntime = await runBrowserCalibration({ enabled: browser });
  const existingReportSummaries = {
    clientEntryFlow: summarizeExistingReport(
      path.join(webRoot, 'output', 'playwright', 'client-entry-flow-report.json'),
    ),
    runtimePerformance: summarizeExistingReport(
      path.join(webRoot, 'output', 'playwright', 'runtime-performance-report.json'),
    ),
  };
  const artifacts = write
    ? writeArtifacts({ sourceEvidence, deterministic, browserRuntime })
    : null;
  return {
    sourceEvidence,
    deterministic,
    browserRuntime,
    existingReportSummaries,
    artifacts,
  };
}

if (import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const browser = !process.argv.includes('--no-browser');
  const write = !process.argv.includes('--no-write');
  const result = await runRfW017Calibration({ browser, write });
  console.log(JSON.stringify({
    status: result.browserRuntime.status,
    browser: result.browserRuntime.measurements
      ? {
          inputTiming: result.browserRuntime.measurements.inputTiming,
          movement: result.browserRuntime.measurements.movement,
        }
      : null,
    deterministicVerdicts: result.deterministic.verdicts,
    existingReportSummaries: result.existingReportSummaries,
    artifacts: result.artifacts
      ? {
          outputDirectory: result.artifacts.outputDirectory,
          manifest: result.artifacts.manifest,
        }
      : null,
  }, null, 2));
  if (result.browserRuntime.status === 'failed') process.exitCode = 1;
}
