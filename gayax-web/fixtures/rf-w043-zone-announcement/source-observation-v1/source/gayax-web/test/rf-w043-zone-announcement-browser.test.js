import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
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
} from '../public/rf-w043-zone-announcement-browser-contract.js';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const liveGameAppPath = path.join(webRoot, 'public', 'game-app.js');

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

  const liveSource = fs.readFileSync(liveGameAppPath, 'utf8');
  const liveWiring = inspectRfW043BrowserWiring(liveSource);
  const missing = Object.entries(liveWiring.checks)
    .filter(([, passed]) => !passed)
    .map(([name]) => name);
  assert.equal(
    liveWiring.wired,
    true,
    `TDD RED: game-app.js RF-W043 browser wiring missing: ${missing.join(', ')}`,
  );
});
