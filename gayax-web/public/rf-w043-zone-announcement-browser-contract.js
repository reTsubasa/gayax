import {
  RF_W043_ISSUE,
  RF_W043_ISSUE_NUMBER,
  RF_W043_ROUND,
  RF_W043_WORK_ITEM,
} from './rf-w043-zone-announcement-contract.js';

export const RF_W043_BROWSER_CONTRACT_SCHEMA =
  'gayax-rf-w043-zone-announcement-browser-contract-v1';
export const RF_W043_BROWSER_REPORT_SCHEMA =
  'gayax-rf-w043-zone-announcement-browser-report-v1';
export const RF_W043_BROWSER_MANIFEST_SCHEMA =
  'gayax-rf-w043-zone-announcement-browser-manifest-v1';
export const RF_W043_BROWSER_WORK_ITEM = RF_W043_WORK_ITEM;
export const RF_W043_BROWSER_ISSUE = RF_W043_ISSUE;
export const RF_W043_BROWSER_ISSUE_NUMBER = RF_W043_ISSUE_NUMBER;
export const RF_W043_BROWSER_ROUND = RF_W043_ROUND;
export const RF_W043_BROWSER_GENERATED_AT = '2026-12-19T00:00:00.000Z';

export const RF_W043_BROWSER_STARTERS = Object.freeze([
  Object.freeze({
    zoneId: '199',
    worldName: '北海之国',
    placeName: '图本萨',
    raceId: 1,
    starterVillageId: 'gerania-图本萨',
    spawn: Object.freeze({ x: 1038, y: 13035.6015625 }),
    announcement: '进入图本萨地区。',
  }),
  Object.freeze({
    zoneId: '299',
    worldName: '辽野之国',
    placeName: '维奥瓦',
    raceId: 2,
    starterVillageId: 'esfargo-维奥瓦',
    spawn: Object.freeze({ x: 18611.5, y: 8133.400390625 }),
    announcement: '进入维奥瓦地区。',
  }),
  Object.freeze({
    zoneId: '399',
    worldName: '日出之国',
    placeName: '兰蒂',
    raceId: 3,
    starterVillageId: 'elrunie-兰蒂',
    spawn: Object.freeze({ x: 3830, y: 1375 }),
    announcement: '进入兰蒂地区。',
  }),
]);

export const RF_W043_BROWSER_ANNOUNCEMENT_DATASET_KEYS = Object.freeze([
  'zoneAnnouncementBranch',
  'zoneAnnouncementChanged',
  'zoneAnnouncementSuppressed',
  'zoneAnnouncementName',
]);

export const RF_W043_BROWSER_ANNOUNCEMENT_DATASET_ATTRIBUTES = Object.freeze({
  zoneAnnouncementBranch: 'data-zone-announcement-branch',
  zoneAnnouncementChanged: 'data-zone-announcement-changed',
  zoneAnnouncementSuppressed: 'data-zone-announcement-suppressed',
  zoneAnnouncementName: 'data-zone-announcement-name',
});

export const RF_W043_BROWSER_EXISTING_DATASET_KEYS = Object.freeze([
  'zoneId',
  'mode',
]);

export const RF_W043_BROWSER_ALL_DATASET_KEYS = Object.freeze([
  ...RF_W043_BROWSER_EXISTING_DATASET_KEYS,
  ...RF_W043_BROWSER_ANNOUNCEMENT_DATASET_KEYS,
]);

export const RF_W043_BROWSER_STARTER_SCENARIOS = Object.freeze(
  RF_W043_BROWSER_STARTERS.map((starter) => Object.freeze({
    key: `zone${starter.zoneId}Initial`,
    fromZoneId: null,
    toZoneId: starter.zoneId,
    worldName: starter.worldName,
    placeName: starter.placeName,
    spawn: starter.spawn,
    mode: 'initial',
    branch: 'location-resolver',
    changed: true,
    suppressed: false,
    announcement: starter.announcement,
    expectedToast: null,
  })),
);

export const RF_W043_BROWSER_ORDINARY_TRAVEL_SCENARIO = Object.freeze({
  key: 'zone399Travel',
  fromZoneId: '299',
  toZoneId: '399',
  worldName: '日出之国',
  placeName: '兰蒂',
  spawn: Object.freeze({ x: 3830, y: 1375 }),
  mode: 'travel',
  branch: 'location-resolver',
  changed: true,
  suppressed: false,
  announcement: '进入兰蒂地区。',
  expectedToast: '已传送至 日出之国',
});

export const RF_W043_BROWSER_ZONE321_SCENARIO = Object.freeze({
  key: 'zone321Travel',
  fromZoneId: '399',
  toZoneId: '321',
  worldName: '水牢',
  placeName: '水牢',
  spawn: Object.freeze({ x: 4611.5, y: 1814.30078125 }),
  mode: 'travel',
  branch: 'zone-direct-name',
  changed: true,
  suppressed: true,
  announcement: null,
  suppressedAnnouncement: '进入水牢地区。',
  expectedToast: '已传送至 水牢',
});

export const RF_W043_BROWSER_ASSERTION_NAMES = Object.freeze([
  'threeStarterVillagesSeededFromPublicApi',
  'websocketSessionPayloadsCarryZoneAnnouncementAuthority',
  'zone199InitialMatchesW043Contract',
  'zone299InitialMatchesW043Contract',
  'zone399InitialMatchesW043Contract',
  'ordinaryTravelToZone399AnnouncesOnce',
  'zone321ArrivesWithFeedbackPreserved',
  'zone321DirectNameSuppressesClassicAnnouncement',
  'cleanupClearsAllAnnouncementTelemetry',
  'browserNetworkAndServerDiagnosticsClean',
]);

export const RF_W043_BROWSER_REQUIRED_SOURCE_MARKERS = Object.freeze({
  contractImport:
    "from './rf-w043-zone-announcement-contract.js'",
  stateFactoryImport: 'createZoneAnnouncementState',
  refreshResolverImport: 'resolveZoneRefresh',
  authorityPayloadRead: 'payload.zoneAnnouncementAuthority',
  suppressionGate: 'shouldAnnounce',
  branchAssignment: 'dataset.zoneAnnouncementBranch =',
  changedAssignment: 'dataset.zoneAnnouncementChanged =',
  suppressedAssignment: 'dataset.zoneAnnouncementSuppressed =',
  nameAssignment: 'dataset.zoneAnnouncementName =',
  branchCleanup:
    'delete zoneAnnouncement.dataset.zoneAnnouncementBranch',
  changedCleanup:
    'delete zoneAnnouncement.dataset.zoneAnnouncementChanged',
  suppressedCleanup:
    'delete zoneAnnouncement.dataset.zoneAnnouncementSuppressed',
  nameCleanup:
    'delete zoneAnnouncement.dataset.zoneAnnouncementName',
});

export const RF_W043_BROWSER_FORBIDDEN_SOURCE_MARKERS = Object.freeze([
  '进入水牢地区。',
]);

export function inspectRfW043BrowserWiring(sourceText) {
  const source = String(sourceText ?? '');
  const markers = Object.fromEntries(
    Object.entries(RF_W043_BROWSER_REQUIRED_SOURCE_MARKERS).map(
      ([key, marker]) => [key, source.includes(marker)],
    ),
  );
  const forbiddenMarkersFound = RF_W043_BROWSER_FORBIDDEN_SOURCE_MARKERS
    .filter((marker) => source.includes(marker));
  const checks = {
    ...markers,
    forbiddenMarkersAbsent: forbiddenMarkersFound.length === 0,
  };
  return {
    schema: RF_W043_BROWSER_CONTRACT_SCHEMA,
    checks,
    markers,
    forbiddenMarkersFound,
    wired: Object.values(checks).every(Boolean),
  };
}

export function buildExpectedAnnouncementDataset(scenario) {
  return {
    zoneId: String(scenario.toZoneId),
    mode: scenario.mode,
    zoneAnnouncementBranch: scenario.branch,
    zoneAnnouncementChanged: String(scenario.changed),
    zoneAnnouncementSuppressed: String(scenario.suppressed),
    zoneAnnouncementName: scenario.placeName,
  };
}

export function assertRfW043BrowserContractInvariants(contract) {
  if (!contract || contract.schema !== RF_W043_BROWSER_CONTRACT_SCHEMA) {
    throw new Error('RF-W043 browser contract schema mismatch');
  }
  if (
    contract.workItem !== RF_W043_BROWSER_WORK_ITEM
    || contract.issue !== RF_W043_BROWSER_ISSUE
    || contract.issueNumber !== RF_W043_BROWSER_ISSUE_NUMBER
    || contract.round !== RF_W043_BROWSER_ROUND
  ) {
    throw new Error('RF-W043 browser contract identity mismatch');
  }
  if (
    !Array.isArray(contract.assertionNames)
    || contract.assertionNames.join('|')
      !== RF_W043_BROWSER_ASSERTION_NAMES.join('|')
  ) {
    throw new Error('RF-W043 browser assertion contract mismatch');
  }
  if (
    !Array.isArray(contract.starterScenarios)
    || contract.starterScenarios.length !== 3
  ) {
    throw new Error('RF-W043 browser starter scenario contract mismatch');
  }
  return true;
}
