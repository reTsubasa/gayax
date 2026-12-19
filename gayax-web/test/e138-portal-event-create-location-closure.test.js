import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  CONTRACT_NAME,
  EVIDENCE_NAME,
  MANIFEST_NAME,
  MARKDOWN_NAME,
  ROUND,
  STATIC_ONLY_PHRASE,
  applyRaceUseAllZoneBranch,
  assertBundleInvariants,
  assertManifestSelfExclusion,
  buildCombinedZoneVectors,
  createVerificationBundle,
  deriveCreateLocId,
  inspectOutputDirectory,
  packEventMessage,
  parsePortalEventCreateLocationCliArgs,
  projectServerCreateCharacterLocation,
  resolveCreateLocationOptions,
  resolveCreateLocationSelectedIndex,
  resolveFullTableSplit,
  resolveRaceDefaultLocationIndex,
  runPortalEventCreateLocationCli,
  simulateEventMessageQueue,
  stableJson,
  verifyOutputAgainstBundle,
  writeBundleToDirectory,
} from '../scripts/verify-e138-portal-event-create-location-closure.mjs';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

let liveBundle;
let temporaryRoot;

before(async () => {
  liveBundle = await createVerificationBundle({ liveRecompute: true });
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e138-'));
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

test('E138 Portal 锚点与 Portal→eventmsg→handler 静态链闭合', () => {
  const { evidence } = liveBundle;
  assert.equal(evidence.evidenceId, 'E138');
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.generatedAt, ROUND.timestamp);

  assert.deepEqual(
    evidence.portalEventChain.portalDestinationAnchor.rawRows.map((row) => [
      row.portalId,
      row.destinationZoneId,
    ]),
    [
      [10101, 101],
      [12001, 120],
      [20101, 201],
      [22001, 220],
      [30101, 301],
      [32001, 320],
    ],
  );
  assert.deepEqual(
    evidence.binaries.zoned.eventDispatch.map((entry) => [
      entry.type,
      entry.handler,
      entry.callSite,
    ]),
    [
      [0x07, 'do_event_effect', '0x081152a6'],
      [0x0e, 'do_event_teleport', '0x0811532a'],
      [0x0f, 'do_event_gate', '0x0811533a'],
      [0x10, 'do_event_evacuation', '0x0811534a'],
      [0x11, 'do_event_summonhero', '0x0811535a'],
    ],
  );
  assert.equal(
    evidence.binaries.zoned.callChainEdges.find((edge) => (
      edge.caller === 'process_player_zoneid_area'
      && edge.target === 'send_eventmsg'
    )).siteHex,
    '0x080ebcc1',
  );
  assert.equal(
    evidence.binaries.zoned.callChainEdges.find((edge) => (
      edge.caller === 'heartbeat' && edge.target === 'perform_eventcheck'
    )).siteHex,
    '0x080633e3',
  );
  assert.deepEqual(
    evidence.binaries.zoned.callersByTarget.process_player_zoneid_area.map((entry) => [
      entry.caller,
      entry.siteHex,
    ]),
    [
      ['do_direct_effect_teleport', '0x080ebdd9'],
      ['do_direct_effect_gate', '0x080ebeb2'],
      ['do_direct_effect_evacuation', '0x080ec72a'],
      ['DoUpReplyTransLocate', '0x080ef33c'],
      ['DoUpReplyTransLocate', '0x080ef37f'],
      ['DoUpReplySummonHero', '0x080ef439'],
    ],
  );
});

test('eventmsg 保持 28 B 布局、word 打包、duePulse 顺序与泵条件', () => {
  const message = packEventMessage({
    actorId: 0x11223344,
    targetId: 0x55667788,
    type: 0x0e,
    parameter4: 0xabcd,
    parameter5: 0x1234,
    parameter6: 0x5678,
    parameter7: 0x9abc,
    duePulse: 70,
  });
  assert.equal(message.bytes, 28);
  assert.equal(message.buffer.length, 28);
  assert.equal(message.buffer.readUInt32LE(0x00), 0x11223344);
  assert.equal(message.buffer.readUInt32LE(0x04), 0x55667788);
  assert.equal(message.buffer.readUInt32LE(0x08), 0x0e);
  assert.equal(message.buffer.readInt32LE(0x0c), 70);
  assert.equal(message.buffer.readUInt32LE(0x10), 0xabcd1234);
  assert.equal(message.buffer.readUInt32LE(0x14), 0x56789abc);
  assert.equal(message.buffer.readUInt32LE(0x18), 0);
  assert.equal(message.fields.parameter4High16, 0xabcd);
  assert.equal(message.fields.parameter5Low16, 0x1234);
  assert.equal(message.fields.parameter6High16, 0x5678);
  assert.equal(message.fields.parameter7Low16, 0x9abc);

  assert.deepEqual(
    simulateEventMessageQueue(
      [
        { id: 'due30', duePulse: 30 },
        { id: 'due10a', duePulse: 10 },
        { id: 'due20', duePulse: 20 },
        { id: 'due10b', duePulse: 10 },
      ],
      20,
    ),
    {
      processed: [
        { id: 'due10a', duePulse: 10 },
        { id: 'due10b', duePulse: 10 },
        { id: 'due20', duePulse: 20 },
      ],
      remaining: [{ id: 'due30', duePulse: 30 }],
    },
  );

  assert.deepEqual(
    liveBundle.evidence.binaries.zoned.eventMessageModel.offsets,
    {
      actorId: '0x00',
      targetId: '0x04',
      type: '0x08',
      duePulse: '0x0c',
      parameter4High16: '0x12',
      parameter5Low16: '0x10',
      parameter6High16: '0x16',
      parameter7Low16: '0x14',
      next: '0x18',
    },
  );
  assert.equal(
    liveBundle.evidence.binaries.zoned.eventMessageModel.pumpCondition,
    'head.duePulse <= get_current_pulse()',
  );
});

test('CreateLocID 1..5 与 UseAllZone 的客户端/服务端静态路径闭合', () => {
  const { evidence } = liveBundle;
  assert.deepEqual(
    evidence.binaries.client.useAllZone.realUiGate,
    {
      function: 'FUN_0043af10',
      configGlobalAddress: '0x0083b99c',
      configOffset: '0x44',
      controls: [0x22, 0x22, 0x25, 0x24, 0x25],
      loopIndexes: [0, 1, 2, 3, 4],
      hiddenWhenConfigMissingOrUseAllZoneFalse: [1, 3],
      visibleWhenConfigMissingOrUseAllZoneFalse: [0, 2, 4],
      visibleWhenConfigPresentAndUseAllZoneTrue: [0, 1, 2, 3, 4],
      correctedClaim:
        '真正默认隐藏 CreateLocID 2/4 的是 FUN_0043af10；FUN_0043b530 的 UseAllZone=false 分支对 race 输出 {0,2,4} 仍是空操作。',
    },
  );
  assert.deepEqual(
    evidence.binaries.client.useAllZone.raceDispatch,
    { 1: 0, 2: 2, 3: 4, 4: 0, 5: 2, 6: 2, 7: 0, 8: 4 },
  );
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7, 8].map(resolveRaceDefaultLocationIndex),
    [0, 2, 4, 0, 2, 2, 0, 4],
  );
  assert.equal(resolveRaceDefaultLocationIndex(0), -1);
  assert.deepEqual(
    [0, 2, 4].map((index) => applyRaceUseAllZoneBranch(index, false)),
    [0, 2, 4],
  );
  assert.equal(applyRaceUseAllZoneBranch(1, false), 0);
  assert.equal(applyRaceUseAllZoneBranch(3, false), 4);
  assert.equal(applyRaceUseAllZoneBranch(3, true), 3);

  const defaultOptions = resolveCreateLocationOptions({
    configLoaded: true,
    useAllZone: false,
  });
  const unlockedOptions = resolveCreateLocationOptions({
    configLoaded: true,
    useAllZone: true,
  });
  const configMissingOptions = resolveCreateLocationOptions({
    configLoaded: false,
    useAllZone: true,
  });
  assert.deepEqual(
    defaultOptions.filter((entry) => entry.visible)
      .map((entry) => entry.createLocationId),
    [1, 3, 5],
  );
  assert.deepEqual(
    defaultOptions.filter((entry) => !entry.visible)
      .map((entry) => entry.selectedIndex),
    [1, 3],
  );
  assert.deepEqual(
    unlockedOptions.filter((entry) => entry.visible)
      .map((entry) => entry.createLocationId),
    [1, 2, 3, 4, 5],
  );
  assert.deepEqual(
    configMissingOptions.filter((entry) => !entry.visible)
      .map((entry) => entry.selectedIndex),
    [1, 3],
  );

  assert.deepEqual(
    [4, 5, 6, 7, 8].map(resolveCreateLocationSelectedIndex),
    [0, 1, 2, 3, 4],
  );
  assert.equal(resolveCreateLocationSelectedIndex(3), null);
  assert.equal(resolveCreateLocationSelectedIndex(9), null);
  assert.deepEqual([0, 1, 2, 3, 4].map(deriveCreateLocId), [1, 2, 3, 4, 5]);
  assert.throws(() => deriveCreateLocId(5), /out of range/u);

  assert.deepEqual(
    evidence.createLocation.serverPath.rows.map((row) => [
      row.createLocationId,
      row.legacyZoneId,
      row.bits,
      row.heading,
      row.projection.player.headingCopiedFromDefaultLocation,
    ]),
    [
      [1, 101, ['c60c0800', '47281b9a', '00000000'], 44, false],
      [2, 102, ['c4cbf99a', '47295300', '41766666'], 221, false],
      [3, 201, ['46644e00', '460eb59a', '4325b333'], 248, false],
      [4, 204, ['44f5299a', '45e268cd', 'c3723333'], 199, false],
      [5, 301, ['46e13c00', '46a6fe00', '439c4000'], 196, false],
    ],
  );
  assert.deepEqual(projectServerCreateCharacterLocation(3).player, {
    zoneId: 201,
    xBits: '46644e00',
    yBits: '460eb59a',
    zBits: '4325b333',
    heading: 0,
    headingCopiedFromDefaultLocation: false,
  });
  assert.equal(projectServerCreateCharacterLocation(6).logOnly, true);
  assert.deepEqual(
    evidence.binaries.client.pe.anchors.find(
      (entry) => entry.id === 'FUN_0043b530.callSelect',
    ).address,
    '0x0043b597',
  );
  assert.equal(
    evidence.binaries.client.pe.boundaryCheck.e134PrefixSha256,
    'da315189ec805c42d6a1618c7ac6f114e6452e2c6669198984cbf93835e95ef0',
  );
  assert.equal(
    evidence.binaries.client.pe.boundaryCheck.fullSha256,
    '0baef541addbead540fa42a598aae4bdf715e6bc4021197e8c33c5297e2ad0d4',
  );
});

test('499↔410 六向量区分 original full-table 与 Web active-only', () => {
  const zoneRows = [
    {
      ZoneID: 420,
      x_min: 10000,
      y_min: 25000,
      x_max: 15000,
      y_max: 30000,
    },
    {
      ZoneID: 400,
      x_min: 10000,
      y_min: 20000,
      x_max: 15000,
      y_max: 25000,
    },
    {
      ZoneID: 403,
      x_min: 5000,
      y_min: 23000,
      x_max: 10000,
      y_max: 28000,
    },
    {
      ZoneID: 407,
      x_min: 15000,
      y_min: 22500,
      x_max: 20000,
      y_max: 27500,
    },
    {
      ZoneID: 409,
      x_min: 20000,
      y_min: 20000,
      x_max: 25000,
      y_max: 25000,
    },
    {
      ZoneID: 410,
      x_min: 10000,
      y_min: 25000,
      x_max: 15000,
      y_max: 30000,
    },
    {
      ZoneID: 499,
      x_min: 0,
      y_min: 13000,
      x_max: 25000,
      y_max: 35000,
    },
  ];
  const activeZoneIds = [410, 499];
  const vectors = buildCombinedZoneVectors(zoneRows, activeZoneIds);
  assert.deepEqual(
    vectors.map((entry) => [
      entry.x,
      entry.y,
      entry.originalFullTableZoneId,
      entry.activeOnlyZoneId,
      entry.bypassedInactiveRows,
    ]),
    [
      [12500, 27500, 410, 410, []],
      [10000, 25000, 400, 410, [400, 403]],
      [10000, 25001, 403, 410, [403]],
      [10000, 28001, 410, 410, []],
      [15000, 27500, 407, 410, [407]],
      [15000, 27501, 410, 410, []],
    ],
  );
  assert.equal(
    resolveFullTableSplit(
      [{
        zoneId: 410,
        minX: 10000,
        minY: 25000,
        maxX: 15000,
        maxY: 30000,
      }],
      499,
      12500,
      27500,
    ),
    410,
  );
  assert.deepEqual(
    liveBundle.evidence.combinedZone499410.sixSupportingVectors
      .map((entry) => entry.originalFullTableZoneId),
    [410, 400, 403, 410, 407, 410],
  );
  assert.deepEqual(
    liveBundle.evidence.combinedZone499410.sixSupportingVectors
      .map((entry) => entry.activeOnlyZoneId),
    [410, 410, 410, 410, 410, 410],
  );
  assert.deepEqual(
    liveBundle.evidence.combinedZone499410.webActiveOnly.explicitAdaptation,
    {
      membershipBox: {
        min: { x: 10000, y: 12000 },
        max: { x: 15000, y: 17000 },
      },
      exitBand: 18,
      exitBoxesCount: 4,
      basis: 'combined-zone-membership',
    },
  );
  assert.equal(liveBundle.evidence.readonlyBoundary.e137MatrixRead, false);
  assert.equal(
    liveBundle.evidence.readonlyBoundary.e137MatrixRecomputed,
    false,
  );
  assert.deepEqual(
    liveBundle.evidence.readonlyBoundary.excludedInputs.map((entry) => entry.path),
    [
      'gayax-web/scripts/verify-e137-zone-resolver-divergence-closure.mjs',
      'gayax-web/output/reverse-e137-zone-resolver-divergence-closure/resolver-divergence-matrix.json',
    ],
  );
  assert.equal(
    liveBundle.evidence.inputs.canonical.some((entry) => (
      entry.path.includes('e137') || entry.path.includes('E137')
    )),
    false,
  );
});

test('E94 Event 表与 eventmsg 分层边界保持明确', () => {
  const boundary = liveBundle.evidence.portalEventChain.serverQueueChain
    .e94DataBoundary;
  assert.deepEqual(boundary, {
    eventTableRows: 0,
    spawnGroupEventIdZeroRows: 16629,
    interpretation:
      'E94 Event.frm/MYD 是独立周期/条件 effect queue；其空表与 SpawnGroup.EventID=0 不否定已编译的 eventmsg 派发链，也不提供 36 个 Web 门的具体技能/Event 绑定。',
  });
  assert.deepEqual(
    liveBundle.evidence.residuals.map((entry) => entry.id),
    [
      'E138-R01',
      'E138-R02',
      'E138-R03',
      'E138-R04',
      'E138-R05',
      'E138-R06',
    ],
  );
  assert.equal(
    liveBundle.evidence.residuals.find((entry) => entry.id === 'E138-R04').status,
    'open',
  );
});

test('四件套可确定性写入、live 读回并通过 exact-set 与摘要门禁', () => {
  const outputDirectory = path.join(temporaryRoot, 'deterministic');
  writeBundleToDirectory(outputDirectory, liveBundle);
  const first = Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      sha256(fs.readFileSync(path.join(outputDirectory, name))),
    ]),
  );
  writeBundleToDirectory(outputDirectory, liveBundle);
  const second = Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      sha256(fs.readFileSync(path.join(outputDirectory, name))),
    ]),
  );
  assert.deepEqual(second, first);
  assert.deepEqual(
    inspectOutputDirectory(outputDirectory),
    {
      exists: true,
      entries: [...ARTIFACT_NAMES].sort(),
      unexpectedEntries: [],
      nonRegularEntries: [],
      missingExpectedEntries: [],
      directoryError: null,
    },
  );
  const readback = verifyOutputAgainstBundle(outputDirectory, liveBundle);
  assert.equal(readback.inspected.entries.length, 4);
  assert.equal(readback.files[MANIFEST_NAME].sha256, first[MANIFEST_NAME]);

  const markdown = fs.readFileSync(
    path.join(outputDirectory, MARKDOWN_NAME),
    'utf8',
  );
  assert.equal(markdown.includes('\r'), false);
  assert.equal(markdown.endsWith('\n'), true);
  assert.equal(markdown.includes(STATIC_ONLY_PHRASE), true);
  for (const name of [MANIFEST_NAME, EVIDENCE_NAME, CONTRACT_NAME]) {
    const raw = fs.readFileSync(path.join(outputDirectory, name), 'utf8');
    assert.equal(stableJson(JSON.parse(raw)), raw);
  }
  assert.equal(liveBundle.manifest.assertionCounts.total, 495);
  assert.equal(liveBundle.manifest.assertionCounts.failed, 0);
  assert.equal(liveBundle.manifest.generatedAt, ROUND.timestamp);
  assert.equal(liveBundle.contract.summary.assertions, 22);
  assert.equal(liveBundle.evidence.summary.assertions, 473);
});

test('exact-set 拒绝缺件、多项、目录、篡改字节与 symlink/junction', () => {
  const base = path.join(temporaryRoot, 'exact-set-base');
  writeBundleToDirectory(base, liveBundle);

  const missing = path.join(temporaryRoot, 'missing');
  writeBundleToDirectory(missing, liveBundle);
  fs.unlinkSync(path.join(missing, MARKDOWN_NAME));
  assert.deepEqual(
    inspectOutputDirectory(missing).missingExpectedEntries,
    [MARKDOWN_NAME],
  );
  assert.throws(
    () => verifyOutputAgainstBundle(missing, liveBundle),
    /missing output entries/u,
  );

  const extra = path.join(temporaryRoot, 'extra');
  writeBundleToDirectory(extra, liveBundle);
  fs.writeFileSync(path.join(extra, 'unexpected.txt'), 'x', 'utf8');
  assert.throws(
    () => verifyOutputAgainstBundle(extra, liveBundle),
    /unexpected output entries: unexpected\.txt/u,
  );

  const nonRegular = path.join(temporaryRoot, 'non-regular');
  writeBundleToDirectory(nonRegular, liveBundle);
  fs.unlinkSync(path.join(nonRegular, CONTRACT_NAME));
  fs.mkdirSync(path.join(nonRegular, CONTRACT_NAME));
  const nonRegularShape = inspectOutputDirectory(nonRegular);
  assert.equal(nonRegularShape.nonRegularEntries.length, 1);
  assert.equal(nonRegularShape.nonRegularEntries[0].name, CONTRACT_NAME);
  assert.equal(nonRegularShape.nonRegularEntries[0].directory, true);
  assert.throws(
    () => verifyOutputAgainstBundle(nonRegular, liveBundle),
    /non-regular output entries/u,
  );

  const tampered = path.join(temporaryRoot, 'tampered');
  writeBundleToDirectory(tampered, liveBundle);
  const contractPath = path.join(tampered, CONTRACT_NAME);
  fs.appendFileSync(contractPath, ' ', 'utf8');
  assert.throws(
    () => verifyOutputAgainstBundle(tampered, liveBundle),
    /closure-contract\.json byte mismatch/u,
  );

  const linked = path.join(temporaryRoot, 'linked-output');
  fs.symlinkSync(
    base,
    linked,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    assert.equal(
      inspectOutputDirectory(linked).directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assert.throws(
      () => verifyOutputAgainstBundle(linked, liveBundle),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linked);
  }
});

test('manifest 自排除且拒绝自哈希字段、额外输出项与嵌入哈希', () => {
  const { manifest, files } = liveBundle;
  assert.doesNotThrow(() => assertManifestSelfExclusion(manifest, files));
  assert.equal(manifest.selfExcluded, MANIFEST_NAME);
  assert.deepEqual(manifest.expectedFiles, [...ARTIFACT_NAMES].sort());
  assert.equal(Object.hasOwn(manifest.outputs, MANIFEST_NAME), false);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    ARTIFACT_NAMES.filter((name) => name !== MANIFEST_NAME),
  );
  const manifestText = stableJson(manifest);
  const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
  for (const name of ARTIFACT_NAMES.filter((entry) => entry !== MANIFEST_NAME)) {
    assert.equal(files.get(name).toString('utf8').includes(manifestHash), false);
  }

  for (const key of ['manifestSha256', 'selfSha256', 'manifestHash']) {
    const mutated = cloneJson(manifest);
    mutated[key] = '0'.repeat(64);
    assert.throws(
      () => assertManifestSelfExclusion(mutated),
      /manifest must not contain a self hash field/u,
    );
  }
  const wrongSelfExclusion = cloneJson(manifest);
  wrongSelfExclusion.selfExcluded = 'other.json';
  assert.throws(
    () => assertManifestSelfExclusion(wrongSelfExclusion),
    /self-exclusion metadata mismatch/u,
  );
  const selfOutput = cloneJson(manifest);
  selfOutput.outputs[MANIFEST_NAME] = {};
  assert.throws(
    () => assertManifestSelfExclusion(selfOutput),
    /exactly the three non-manifest files/u,
  );
  const wrongExpected = cloneJson(manifest);
  wrongExpected.expectedFiles.push('extra.json');
  assert.throws(
    () => assertManifestSelfExclusion(wrongExpected),
    /expectedFiles mismatch/u,
  );

  const embeddedFiles = new Map(files);
  embeddedFiles.set(
    CONTRACT_NAME,
    Buffer.from(
      `${files.get(CONTRACT_NAME).toString('utf8')}${manifestHash}`,
      'utf8',
    ),
  );
  assert.throws(
    () => assertManifestSelfExclusion(manifest, embeddedFiles),
    /unexpectedly embeds the manifest hash/u,
  );

  const missingFileBundle = {
    ...liveBundle,
    files: new Map(
      [...files].filter(([name]) => name !== MARKDOWN_NAME),
    ),
  };
  assert.throws(
    () => assertBundleInvariants(missingFileBundle),
    /bundle file set mismatch/u,
  );
});

test('CLI 参数互斥、重复、未知参数与帮助/验证入口行为正确', async () => {
  assert.deepEqual(parsePortalEventCreateLocationCliArgs([]), {
    mode: 'readback',
    help: false,
    write: false,
    verify: true,
    noArg: true,
  });
  assert.deepEqual(parsePortalEventCreateLocationCliArgs(['--verify']), {
    mode: 'verify',
    help: false,
    write: false,
    verify: true,
    noArg: false,
  });
  assert.deepEqual(parsePortalEventCreateLocationCliArgs(['--write']), {
    mode: 'write',
    help: false,
    write: true,
    verify: false,
    noArg: false,
  });
  assert.deepEqual(parsePortalEventCreateLocationCliArgs(['--help']), {
    mode: 'help',
    help: true,
    write: false,
    verify: false,
    noArg: false,
  });

  assert.throws(
    () => parsePortalEventCreateLocationCliArgs('--verify'),
    /argv must be an array/u,
  );
  assert.throws(
    () => parsePortalEventCreateLocationCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parsePortalEventCreateLocationCliArgs(['positional']),
    /unknown or positional argument: positional/u,
  );
  assert.throws(
    () => parsePortalEventCreateLocationCliArgs(['--write', '--write']),
    /duplicate argument: --write/u,
  );
  assert.throws(
    () => parsePortalEventCreateLocationCliArgs(['--write', '--verify']),
    /--write and --verify cannot be combined/u,
  );
  assert.throws(
    () => parsePortalEventCreateLocationCliArgs(['--help', '--write']),
    /--help cannot be combined/u,
  );

  const helpOut = [];
  const helpErr = [];
  const helpResult = await runPortalEventCreateLocationCli(['--help'], {
    stdout: (text) => helpOut.push(text),
    stderr: (text) => helpErr.push(text),
  });
  assert.deepEqual(helpResult, { mode: 'help', exitCode: 0 });
  assert.deepEqual(helpErr, []);
  assert.match(helpOut.join(''), /--write/u);
  assert.match(helpOut.join(''), /No arguments/u);

  const errorOut = [];
  const errorErr = [];
  const errorResult = await runPortalEventCreateLocationCli(
    ['--write', '--verify'],
    {
      stdout: (text) => errorOut.push(text),
      stderr: (text) => errorErr.push(text),
    },
  );
  assert.deepEqual(errorResult, {
    mode: 'error',
    exitCode: 1,
    error: '--write and --verify cannot be combined',
  });
  assert.deepEqual(errorOut, []);
  assert.deepEqual(errorErr, [
    '--write and --verify cannot be combined\n',
  ]);

  const verifyOutput = [];
  const verifyErrors = [];
  const verifyResult = await runPortalEventCreateLocationCli(['--verify'], {
    outputDirectory: path.join(temporaryRoot, 'deterministic'),
    stdout: (text) => verifyOutput.push(text),
    stderr: (text) => verifyErrors.push(text),
  });
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.status, 'verified');
  assert.deepEqual(verifyErrors, []);
  assert.equal(JSON.parse(verifyOutput.join('')).exitCode, 0);
});
