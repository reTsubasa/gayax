import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W043_SOURCE_FIXTURE_DIRECTORY,
  getRfW043HistoricalFixture,
  getRfW043HistoricalModules,
  inspectRfW043BrowserWriteGuard,
  inspectRfW043SourceDrift,
  inspectRfW043Supersession,
} from '../scripts/verify-rf-w043-zone-announcement.mjs';
import {
  parseRfW043BrowserArgs,
  runRfW043BrowserCli,
  runRfW043BrowserEvidence,
} from '../scripts/qa-rf-w043-zone-announcement-browser.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(webRoot, '..');
const sourceFixturePath = path.resolve(
  repoRoot,
  RF_W043_SOURCE_FIXTURE_DIRECTORY,
);
const historicalFixture = getRfW043HistoricalFixture();
const historicalModules = getRfW043HistoricalModules();
const {
  RF_W043_BROWSER_ALL_DATASET_KEYS,
  RF_W043_BROWSER_ANNOUNCEMENT_DATASET_ATTRIBUTES,
  RF_W043_BROWSER_ANNOUNCEMENT_DATASET_KEYS,
  RF_W043_BROWSER_ASSERTION_NAMES,
  RF_W043_BROWSER_CONTRACT_SCHEMA,
  RF_W043_BROWSER_ISSUE,
  RF_W043_BROWSER_ISSUE_NUMBER,
  RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO,
  RF_W043_BROWSER_REQUIRED_SOURCE_MARKERS,
  RF_W043_BROWSER_ROUND,
  RF_W043_BROWSER_STARTERS,
  RF_W043_BROWSER_STARTER_SCENARIOS,
  RF_W043_BROWSER_WORK_ITEM,
  RF_W043_BROWSER_ZONE321_SCENARIO,
  assertRfW043BrowserContractInvariants,
  buildExpectedAnnouncementDataset,
  inspectRfW043BrowserWiring,
} = historicalModules.browserContract;
const temporaryRoots = [];

after(() => {
  for (const temporaryRoot of temporaryRoots) {
    const resolvedRoot = path.resolve(temporaryRoot);
    const resolvedTmp = path.resolve(os.tmpdir());
    if (
      resolvedRoot.startsWith(`${resolvedTmp}${path.sep}`)
      && path.basename(resolvedRoot).startsWith('gayax-rf-w043-browser-test-')
    ) {
      fs.rmSync(resolvedRoot, { recursive: true, force: true });
    }
  }
});

function makeTempDirectory(prefix = 'temp') {
  const temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), `gayax-rf-w043-browser-test-${prefix}-`),
  );
  temporaryRoots.push(temporaryRoot);
  return temporaryRoot;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function makeCurrentSourceTree(prefix = 'current') {
  const currentRoot = makeTempDirectory(prefix);
  fs.cpSync(
    path.join(sourceFixturePath, 'source'),
    currentRoot,
    { recursive: true },
  );
  return currentRoot;
}

function copyHistoricalFixture(prefix = 'fixture-copy') {
  const destination = path.join(
    makeTempDirectory(prefix),
    'fixture',
  );
  fs.cpSync(sourceFixturePath, destination, { recursive: true });
  return destination;
}

function hashPathTree(root) {
  const entries = [];
  const walk = (directory, relativeDirectory) => {
    for (const entry of fs.readdirSync(directory, {
      withFileTypes: true,
    }).sort((left, right) => left.name.localeCompare(right.name))) {
      const absolutePath = path.join(directory, entry.name);
      const relativePath = relativeDirectory
        ? `${relativeDirectory}/${entry.name}`
        : entry.name;
      const stat = fs.lstatSync(absolutePath);
      if (stat.isSymbolicLink()) {
        entries.push({
          path: relativePath,
          kind: 'symlink',
          target: fs.readlinkSync(absolutePath),
        });
      } else if (stat.isDirectory()) {
        entries.push({ path: relativePath, kind: 'directory' });
        walk(absolutePath, relativePath);
      } else {
        const buffer = fs.readFileSync(absolutePath);
        entries.push({
          path: relativePath,
          kind: 'file',
          bytes: buffer.length,
          sha256: sha256(buffer),
        });
      }
    }
  };
  walk(root, '');
  return entries;
}

const WIRED_GAME_APP_FIXTURE = [
  'import {',
  '  createZoneAnnouncementState,',
  '  resolveZoneRefresh,',
  "} from './rf-w043-zone-announcement-contract.js';",
  '',
  'function announceFixture(payload, liveRegion) {',
  '  const authority = payload.zoneAnnouncementAuthority;',
  '  const resolution = resolveZoneRefresh(',
  '    createZoneAnnouncementState(),',
  '    authority,',
  '    {},',
  '  );',
  '  if (!resolution.shouldAnnounce) {',
  '    liveRegion.textContent = "";',
  '    liveRegion.classList.remove("is-visible");',
  '  }',
  '  liveRegion.dataset.zoneId = String(resolution.fallback?.matchedZoneId ?? "");',
  '  liveRegion.dataset.mode = "travel";',
  '  liveRegion.dataset.zoneAnnouncementBranch = resolution.branch;',
  '  liveRegion.dataset.zoneAnnouncementChanged = String(resolution.changed);',
  '  liveRegion.dataset.zoneAnnouncementSuppressed = String(!resolution.shouldAnnounce);',
  '  liveRegion.dataset.zoneAnnouncementName = resolution.name ?? "";',
  '}',
  '',
  'function cleanupFixture(zoneAnnouncement) {',
  '  delete zoneAnnouncement.dataset.zoneId;',
  '  delete zoneAnnouncement.dataset.mode;',
  '  delete zoneAnnouncement.dataset.zoneAnnouncementBranch;',
  '  delete zoneAnnouncement.dataset.zoneAnnouncementChanged;',
  '  delete zoneAnnouncement.dataset.zoneAnnouncementSuppressed;',
  '  delete zoneAnnouncement.dataset.zoneAnnouncementName;',
  '}',
  '',
].join('\n');

test('RF-W043 browser contract freezes three villages, ordinary travel and Zone321 suppression', () => {
  const contract = {
    schema: RF_W043_BROWSER_CONTRACT_SCHEMA,
    workItem: RF_W043_BROWSER_WORK_ITEM,
    issue: RF_W043_BROWSER_ISSUE,
    issueNumber: RF_W043_BROWSER_ISSUE_NUMBER,
    round: RF_W043_BROWSER_ROUND,
    assertionNames: RF_W043_BROWSER_ASSERTION_NAMES,
    starterScenarios: RF_W043_BROWSER_STARTER_SCENARIOS,
  };
  assert.equal(assertRfW043BrowserContractInvariants(contract), true);
  assert.deepEqual(
    RF_W043_BROWSER_STARTERS.map((entry) => [
      entry.zoneId,
      entry.worldName,
      entry.placeName,
      entry.starterVillageId,
      entry.announcement,
    ]),
    [
      ['199', '北海之国', '图本萨', 'gerania-图本萨', '进入图本萨地区。'],
      ['299', '辽野之国', '维奥瓦', 'esfargo-维奥瓦', '进入维奥瓦地区。'],
      ['399', '日出之国', '兰蒂', 'elrunie-兰蒂', '进入兰蒂地区。'],
    ],
  );
  assert.equal(RF_W043_BROWSER_STARTER_SCENARIOS.length, 3);
  for (const scenario of RF_W043_BROWSER_STARTER_SCENARIOS) {
    assert.equal(scenario.mode, 'initial');
    assert.equal(scenario.branch, 'location-resolver');
    assert.equal(scenario.changed, true);
    assert.equal(scenario.suppressed, false);
  }
  assert.equal(RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO.fromZoneId, '299');
  assert.equal(RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO.toZoneId, '399');
  assert.equal(RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO.announcement, '进入兰蒂地区。');
  assert.equal(RF_W043_BROWSER_ZONE321_SCENARIO.fromZoneId, '399');
  assert.equal(RF_W043_BROWSER_ZONE321_SCENARIO.toZoneId, '321');
  assert.equal(RF_W043_BROWSER_ZONE321_SCENARIO.branch, 'zone-direct-name');
  assert.equal(RF_W043_BROWSER_ZONE321_SCENARIO.changed, true);
  assert.equal(RF_W043_BROWSER_ZONE321_SCENARIO.suppressed, true);
  assert.equal(RF_W043_BROWSER_ZONE321_SCENARIO.announcement, null);
  assert.equal(
    RF_W043_BROWSER_ZONE321_SCENARIO.suppressedAnnouncement,
    '进入水牢地区。',
  );
  assert.deepEqual(
    buildExpectedAnnouncementDataset(RF_W043_BROWSER_ZONE321_SCENARIO),
    {
      zoneId: '321',
      mode: 'travel',
      zoneAnnouncementBranch: 'zone-direct-name',
      zoneAnnouncementChanged: 'true',
      zoneAnnouncementSuppressed: 'true',
      zoneAnnouncementName: '水牢',
    },
  );
  assert.deepEqual(
    RF_W043_BROWSER_ALL_DATASET_KEYS,
    ['zoneId', 'mode', ...RF_W043_BROWSER_ANNOUNCEMENT_DATASET_KEYS],
  );
  for (const key of RF_W043_BROWSER_ANNOUNCEMENT_DATASET_KEYS) {
    assert.ok(
      Object.hasOwn(RF_W043_BROWSER_ANNOUNCEMENT_DATASET_ATTRIBUTES, key),
      `missing dataset attribute ${key}`,
    );
  }
});

test('RF-W043 browser runtime wiring is present and source-bounded', () => {
  assert.equal(inspectRfW043BrowserWiring(WIRED_GAME_APP_FIXTURE).wired, true);
  for (const [name, marker] of Object.entries(
    RF_W043_BROWSER_REQUIRED_SOURCE_MARKERS,
  )) {
    const mutated = WIRED_GAME_APP_FIXTURE.replaceAll(marker, '/* removed */');
    assert.notEqual(mutated, WIRED_GAME_APP_FIXTURE, `marker ${name}`);
    assert.equal(
      inspectRfW043BrowserWiring(mutated).wired,
      false,
      `marker ${name} must be required`,
    );
  }
  const forbidden = inspectRfW043BrowserWiring(
    `${WIRED_GAME_APP_FIXTURE}\nconst hack = '进入水牢地区。';\n`,
  );
  assert.equal(forbidden.wired, false);
  assert.equal(forbidden.checks.forbiddenMarkersAbsent, false);
  assert.deepEqual(forbidden.forbiddenMarkersFound, ['进入水牢地区。']);

  const historicalSource = historicalFixture.sourceBuffersByLogicalPath
    .get('gayax-web/public/game-app.js')
    .toString('utf8');
  const historicalWiring = inspectRfW043BrowserWiring(historicalSource);
  const missing = Object.entries(historicalWiring.checks)
    .filter(([, passed]) => !passed)
    .map(([name]) => name);
  assert.equal(
    historicalWiring.wired,
    true,
    `historical game-app.js RF-W043 browser wiring missing: ${missing.join(', ')}`,
  );
});

test('RF-W043B browser 历史见证回读忽略当前输出且不触发 live 读取', async () => {
  assert.deepEqual(parseRfW043BrowserArgs([]), { mode: 'verify' });
  assert.deepEqual(parseRfW043BrowserArgs(['--verify']), {
    mode: 'verify',
  });
  assert.deepEqual(parseRfW043BrowserArgs(['--write']), {
    mode: 'write',
  });
  assert.deepEqual(parseRfW043BrowserArgs(['--help']), {
    mode: 'help',
  });
  assert.throws(
    () => parseRfW043BrowserArgs(['--write', '--verify']),
    /一次/,
  );
  assert.throws(
    () => parseRfW043BrowserArgs(['--bad']),
    /未知参数/,
  );

  const fixtureBefore = hashPathTree(sourceFixturePath);
  const verifyRoot = makeTempDirectory('verify');
  const unusedOutput = path.join(verifyRoot, 'poisoned-output');
  const verify = await runRfW043BrowserCli(
    [],
    unusedOutput,
    { sourceFixtureRoot: sourceFixturePath },
  );
  assert.equal(verify.exitCode, 0, verify.stderr);
  assert.match(
    verify.stdout,
    /historical-witness-readback-match/,
  );
  assert.match(verify.stdout, /source=immutable-historical-fixture/);
  assert.match(verify.stdout, /fixture\.files=20/);
  assert.match(verify.stdout, /status=passed/);
  assert.match(verify.stdout, /assertions=10\/10/);
  assert.match(verify.stdout, /screenshots=4/);
  assert.match(verify.stdout, /diagnostics=0\/0\/0\/0\/0/);
  assert.match(verify.stdout, /zone399->321/);
  assert.match(verify.stdout, /进入水牢地区。/);
  assert.equal(fs.existsSync(unusedOutput), false);

  fs.mkdirSync(unusedOutput);
  fs.writeFileSync(
    path.join(unusedOutput, 'report.json'),
    '{"poisoned":"verify-must-not-read-output"}\n',
  );
  const poisonedBefore = hashPathTree(unusedOutput);
  const secondVerify = await runRfW043BrowserCli(
    ['--verify'],
    unusedOutput,
    { sourceFixtureRoot: sourceFixturePath },
  );
  assert.equal(secondVerify.exitCode, 0, secondVerify.stderr);
  assert.equal(secondVerify.stdout, verify.stdout);
  assert.deepEqual(hashPathTree(unusedOutput), poisonedBefore);

  const help = await runRfW043BrowserCli(['--help'], unusedOutput);
  assert.equal(help.exitCode, 0);
  assert.match(help.stdout, /不可变历史 fixture/);
  assert.match(help.stdout, /source drift/);
  assert.match(help.stdout, /RF-W044 supersession/);
  const unknown = await runRfW043BrowserCli(
    ['--bad'],
    unusedOutput,
  );
  assert.equal(unknown.exitCode, 1);
  assert.match(unknown.stderr, /未知参数/);

  const tamperedFixture = copyHistoricalFixture(
    'verify-tampered-fixture',
  );
  fs.appendFileSync(
    path.join(tamperedFixture, 'browser-witness', 'report.md'),
    '\n<!-- tampered historical witness -->\n',
  );
  const tampered = await runRfW043BrowserCli(
    ['--verify'],
    unusedOutput,
    { sourceFixtureRoot: tamperedFixture },
  );
  assert.equal(tampered.exitCode, 1);
  assert.match(
    tampered.stderr,
    /source-fixture-browser-witness-identity-mismatch/,
  );
  assert.deepEqual(hashPathTree(unusedOutput), poisonedBefore);
  assert.deepEqual(hashPathTree(sourceFixturePath), fixtureBefore);
});

test('RF-W043B browser --write 前置守卫拒绝漂移与 RF-W044 覆盖且不触碰旧产物', async () => {
  const cleanCurrent = makeCurrentSourceTree('guard-clean');
  const cleanGuard = inspectRfW043BrowserWriteGuard({
    sourceFixtureRoot: sourceFixturePath,
    currentSourceRoot: cleanCurrent,
    supersessionRoot: cleanCurrent,
  });
  assert.equal(cleanGuard.allowed, true);
  assert.deepEqual(cleanGuard.blockingCodes, []);
  assert.equal(cleanGuard.drift.status, 'no-drift');
  assert.equal(cleanGuard.drift.byteDrift.unchangedSourceCount, 12);
  assert.equal(cleanGuard.supersession.superseded, false);
  assert.equal(
    cleanGuard.policy.failClosedBeforeOutputDeletion,
    true,
  );
  assert.equal(cleanGuard.policy.failClosedOnSourceDrift, true);
  assert.equal(
    cleanGuard.policy.failClosedOnRfW044Supersession,
    true,
  );
  assert.equal(cleanGuard.policy.historicalFixtureWriteAllowed, false);

  const driftedCurrent = makeCurrentSourceTree('guard-drifted');
  fs.appendFileSync(
    path.join(
      driftedCurrent,
      'gayax-web',
      'public',
      'game-app.js',
    ),
    '\n// W043 browser guard drift\n',
  );
  const driftGuard = inspectRfW043BrowserWriteGuard({
    sourceFixtureRoot: sourceFixturePath,
    currentSourceRoot: driftedCurrent,
    supersessionRoot: cleanCurrent,
  });
  assert.equal(driftGuard.allowed, false);
  assert.deepEqual(driftGuard.blockingCodes, [
    'source-drift-detected',
  ]);
  assert.equal(driftGuard.drift.byteDrift.driftedSourceCount, 1);
  assert.equal(driftGuard.supersession.superseded, false);

  const supersededCurrent = makeCurrentSourceTree(
    'guard-rf-w044-present',
  );
  const w044Paths = [
    'gayax-web/public/rf-w044-classic-title-animation.js',
    'gayax-web/test/rf-w044-classic-title-animation.test.js',
    'gayax-web/scripts/verify-rf-w044-classic-title-animation.mjs',
  ];
  for (const logicalPath of w044Paths) {
    fs.writeFileSync(
      path.join(supersededCurrent, logicalPath),
      'export const RF_W044 = true;\n',
    );
  }
  const supersession = inspectRfW043Supersession({
    currentSourceRoot: supersededCurrent,
  });
  assert.equal(supersession.superseded, true);
  assert.equal(supersession.supersededBy, 'RF-W044');
  assert.equal(supersession.signals.length, w044Paths.length);
  assert.ok(
    supersession.signals.every(
      (signal) => signal.kind === 'rf-w044-module-present',
    ),
  );
  const existenceGuard = inspectRfW043BrowserWriteGuard({
    sourceFixtureRoot: sourceFixturePath,
    currentSourceRoot: cleanCurrent,
    supersessionRoot: supersededCurrent,
  });
  assert.equal(existenceGuard.allowed, false);
  assert.ok(
    existenceGuard.blockingCodes.includes('rf-w044-superseded'),
  );
  assert.equal(
    existenceGuard.supersession.supersededBy,
    'RF-W044',
  );

  const contentSuperseded = makeCurrentSourceTree(
    'guard-rf-w044-content',
  );
  fs.appendFileSync(
    path.join(
      contentSuperseded,
      'gayax-web',
      'public',
      'game-app.js',
    ),
    "\n// RF-W044 supersession content-only signal\n",
  );
  const contentGuard = inspectRfW043BrowserWriteGuard({
    sourceFixtureRoot: sourceFixturePath,
    currentSourceRoot: cleanCurrent,
    supersessionRoot: contentSuperseded,
  });
  assert.equal(contentGuard.allowed, false);
  assert.ok(
    contentGuard.blockingCodes.includes('rf-w044-superseded'),
  );
  assert.equal(contentGuard.drift.driftDetected, false);
  assert.ok(
    contentGuard.supersession.signals.some(
      (signal) => (
        signal.kind === 'rf-w044-runtime-reference'
        && signal.path === 'gayax-web/public/game-app.js'
        && signal.markers.includes('RF-W044')
      ),
    ),
  );

  const missingCurrent = makeCurrentSourceTree(
    'guard-missing-source',
  );
  fs.rmSync(
    path.join(
      missingCurrent,
      'gayax-web',
      'src',
      'realtime.js',
    ),
  );
  const missingGuard = inspectRfW043BrowserWriteGuard({
    sourceFixtureRoot: sourceFixturePath,
    currentSourceRoot: missingCurrent,
    supersessionRoot: cleanCurrent,
  });
  assert.equal(missingGuard.allowed, false);
  assert.ok(
    missingGuard.blockingCodes.includes('source-drift-detected'),
  );
  assert.equal(missingGuard.drift.byteDrift.missingSourceCount, 1);

  const corruptedFixture = copyHistoricalFixture(
    'guard-corrupt-fixture',
  );
  fs.appendFileSync(
    path.join(
      corruptedFixture,
      'source',
      'gayax-web',
      'public',
      'game-app.js',
    ),
    '\n// corrupt W043 guard fixture\n',
  );
  const corruptGuard = inspectRfW043BrowserWriteGuard({
    sourceFixtureRoot: corruptedFixture,
    currentSourceRoot: cleanCurrent,
    supersessionRoot: cleanCurrent,
  });
  assert.equal(corruptGuard.allowed, false);
  assert.ok(
    corruptGuard.blockingCodes.includes(
      'source-drift-check-failed',
    ),
  );
  assert.equal(corruptGuard.drift, null);

  const blockedRoot = makeTempDirectory('blocked-write');
  const blockedOutput = path.join(blockedRoot, 'out');
  fs.mkdirSync(blockedOutput);
  const oldWitness = new Map([
    ['manifest.json', '{"old":"manifest-sentinel"}\n'],
    ['report.json', '{"old":"report-sentinel"}\n'],
    ['report.md', '# old W043 witness sentinel\n'],
    ['rf-w043-zone-199-initial.png', 'not-a-real-png-sentinel'],
  ]);
  for (const [name, text] of oldWitness) {
    fs.writeFileSync(path.join(blockedOutput, name), text);
  }
  const blockedBefore = hashPathTree(blockedOutput);

  const driftedBlocked = await runRfW043BrowserCli(
    ['--write'],
    blockedOutput,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: driftedCurrent,
      supersessionRoot: cleanCurrent,
    },
  );
  assert.equal(driftedBlocked.exitCode, 1);
  assert.match(driftedBlocked.stderr, /write-blocked/);
  assert.match(driftedBlocked.stderr, /source-drift-detected/);
  assert.match(
    driftedBlocked.stderr,
    /outputDeletionPerformed=false/,
  );
  assert.doesNotMatch(
    driftedBlocked.stderr,
    /rf-w044-superseded/,
  );
  assert.deepEqual(hashPathTree(blockedOutput), blockedBefore);

  await assert.rejects(
    () => runRfW043BrowserEvidence(
      blockedOutput,
      {
        sourceFixtureRoot: sourceFixturePath,
        currentSourceRoot: driftedCurrent,
        supersessionRoot: cleanCurrent,
      },
    ),
    (error) => (
      error?.code === 'browser-write-blocked-before-output-deletion'
      && error?.guard?.allowed === false
    ),
  );
  assert.deepEqual(hashPathTree(blockedOutput), blockedBefore);

  const supersededBlocked = await runRfW043BrowserCli(
    ['--write'],
    blockedOutput,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: cleanCurrent,
      supersessionRoot: supersededCurrent,
    },
  );
  assert.equal(supersededBlocked.exitCode, 1);
  assert.match(supersededBlocked.stderr, /write-blocked/);
  assert.match(supersededBlocked.stderr, /rf-w044-superseded/);
  assert.doesNotMatch(
    supersededBlocked.stderr,
    /source-drift-detected/,
  );
  assert.match(
    supersededBlocked.stderr,
    /outputDeletionPerformed=false/,
  );
  assert.deepEqual(hashPathTree(blockedOutput), blockedBefore);

  const nonexistentOutput = path.join(
    blockedRoot,
    'must-not-be-created',
  );
  const nonexistentBlocked = await runRfW043BrowserCli(
    ['--write'],
    nonexistentOutput,
    {
      sourceFixtureRoot: sourceFixturePath,
      currentSourceRoot: cleanCurrent,
      supersessionRoot: contentSuperseded,
    },
  );
  assert.equal(nonexistentBlocked.exitCode, 1);
  assert.match(
    nonexistentBlocked.stderr,
    /rf-w044-superseded/,
  );
  assert.equal(fs.existsSync(nonexistentOutput), false);
});
