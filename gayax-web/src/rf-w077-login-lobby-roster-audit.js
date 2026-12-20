import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const RF_W077_SCHEMA =
  'gayax.rf-w077.login-lobby-roster-audit.v1';
export const RF_W077_WITNESS_SCHEMA =
  'gayax.rf-w077.login-lobby-roster-browser-witness.v1';
export const RF_W077_MANIFEST_SCHEMA =
  'gayax.rf-w077.login-lobby-roster-artifact-manifest.v1';
export const RF_W077_WORK_ITEM = 'RF-W077';
export const RF_W077_ISSUE = 205;
export const RF_W077_ROUND = 179;
export const RF_W077_DATE = '2026-12-20';
export const RF_W077_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W077_OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/forward-rf-w077-login-lobby-roster-audit/round-179';
export const RF_W077_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W077_SCREENSHOTS = Object.freeze([
  'screenshots/01-title.png',
  'screenshots/02-character-create-3d.png',
  'screenshots/03-lobby-3d-stage.png',
  'screenshots/04-delete-confirm.png',
  'screenshots/05-world-entry.png',
]);

export const E189_EXPECTED_MANIFEST_SHA256 =
  '16e7b882d867e932059c21bd181ea1dfee30b4a69d1227469e879fa73fe6443b';
export const E189_EXPECTED_FILES = Object.freeze({
  'input-pins.json': Object.freeze({
    bytes: 15566,
    lines: 440,
    sha256: '83edc710dd2eec059c0471470b8aacf450462e0493c6fbfb1340b5145ad4884b',
  }),
  'login-channel-state-contract.json': Object.freeze({
    bytes: 105449,
    lines: 3264,
    sha256: '4a60943214d85153c6b548aa6920b4f7cc239deb4d6daa716e5f77676e6b578c',
  }),
  'character-roster-appearance-contract.json': Object.freeze({
    bytes: 277723,
    lines: 9729,
    sha256: '2baeb18a4b57ec1e0a6cf7878f3d717504d8f852042d73b83067acd814e468d4',
  }),
  'implementation-contract.json': Object.freeze({
    bytes: 19403,
    lines: 496,
    sha256: '76ff2e777f5bafcf0c796bf5e6ee5ecd37553f5ccb3195c8edda33735f8c3e32',
  }),
  'evidence.json': Object.freeze({
    bytes: 11159,
    lines: 312,
    sha256: '3e7da310f6ce5ef6f9aa008d8e45cf5bb9a97bef28bcf8c830fa23389d5b7751',
  }),
  'manifest.json': Object.freeze({
    bytes: 4725,
    lines: 180,
    sha256: E189_EXPECTED_MANIFEST_SHA256,
  }),
});

export const EXPECTED_STARTER_VILLAGES = Object.freeze([
  Object.freeze({
    id: 'gerania-图本萨',
    countryName: '北海之国',
    villageName: '图本萨',
    nationId: 'gerania',
    realmId: 1,
    realmKey: 'gerenia',
    zoneId: '199',
    legacyZoneId: '101',
    createLocationId: 1,
    portalId: 10101,
    spawn: Object.freeze({ x: 1038, y: 13035.6015625 }),
  }),
  Object.freeze({
    id: 'esfargo-维奥瓦',
    countryName: '辽野之国',
    villageName: '维奥瓦',
    nationId: 'esfargo',
    realmId: 2,
    realmKey: 'esfago',
    zoneId: '299',
    legacyZoneId: '201',
    createLocationId: 3,
    portalId: 20101,
    spawn: Object.freeze({ x: 18611.5, y: 8133.400390625 }),
  }),
  Object.freeze({
    id: 'elrunie-兰蒂',
    countryName: '日出之国',
    villageName: '兰蒂',
    nationId: 'elrunie',
    realmId: 3,
    realmKey: 'elrunia',
    zoneId: '399',
    legacyZoneId: '301',
    createLocationId: 5,
    portalId: 30101,
    spawn: Object.freeze({ x: 3830, y: 1375 }),
  }),
]);

export const BROWSER_ASSERTION_KEYS = Object.freeze([
  'accountRegistrationOpensEmptyLobbyWithoutWorldDirectory',
  'characterCreateIsSeparatePageWithoutWorldOrPositionInputs',
  'threeStarterVillagesAndRaceDefaultsMatchFrozenMapping',
  'createRequestCarriesOnlyStarterVillageAuthority',
  'previewStageLoadsFrozenModelFaceTexturesAndWeapons',
  'createdCharacterAppearsInRosterAndLobby3DStage',
  'rosterSelectionSwitchesLobby3DStage',
  'deleteDialogCancelAndConfirmUpdateRosterUi',
  'deletedRosterEntryPersistsAcrossRelogin',
  'lobbyCtaCreatesSingleTicketAndEntersServerDerivedZone',
  'onlineDeletionReturns409AndKeepsCharacter',
  'offlineDeletionPersistsAndDiagnosticsClean',
]);

const BROWSER_ASSERTION_TITLES = Object.freeze({
  accountRegistrationOpensEmptyLobbyWithoutWorldDirectory:
    '新账号注册后进入空名册大厅，页面不存在世界目录',
  characterCreateIsSeparatePageWithoutWorldOrPositionInputs:
    '建角位于独立页面，不提供世界、坐标或出生点自由输入',
  threeStarterVillagesAndRaceDefaultsMatchFrozenMapping:
    '三国新手村顺序、选项值、种族默认与舞台世界均匹配 E189',
  createRequestCarriesOnlyStarterVillageAuthority:
    '建角请求仅携带新手村选择，世界与落点由服务端推导',
  previewStageLoadsFrozenModelFaceTexturesAndWeapons:
    '建角 3D 舞台加载冻结外观矩阵模型、脸页、贴图与武器挂点',
  createdCharacterAppearsInRosterAndLobby3DStage:
    '创建成功后名册卡与大厅 3D 角色舞台同步出现',
  rosterSelectionSwitchesLobby3DStage:
    '切换名册角色会重建对应世界与角色的 3D 舞台',
  deleteDialogCancelAndConfirmUpdateRosterUi:
    '删除确认框可取消，确认后名册 UI 与接口同步移除',
  deletedRosterEntryPersistsAcrossRelogin:
    '重新登录后已删角色不回现且保留角色 3D 舞台恢复',
  lobbyCtaCreatesSingleTicketAndEntersServerDerivedZone:
    '大厅继续冒险仅申请一张票据并进入角色所属新手 Zone',
  onlineDeletionReturns409AndKeepsCharacter:
    '在线角色删除返回 409 CHARACTER_ONLINE 且角色仍保留',
  offlineDeletionPersistsAndDiagnosticsClean:
    '退出世界后删除持久化，页面、网络与服务诊断保持干净',
});

const STATIC_SOURCE_MARKERS = Object.freeze([
  ['server.js', 'gayax-web/src/server.js', [
    'WORLD_SELECTION_NOT_ALLOWED',
    'CLIENT_POSITION_NOT_ALLOWED',
    'INVALID_STARTER_VILLAGE',
    'CHARACTER_ONLINE',
    "route === '/api/characters'",
    'stageWorldForStarter',
  ]],
  ['db.js', 'gayax-web/src/db.js', [
    'DELETE FROM characters WHERE id = ? AND user_id = ?',
    'initial_state_json IS NOT NULL',
  ]],
  ['game-app.js', 'gayax-web/public/game-app.js', [
    "showView('create')",
    '/api/characters/${character.id}/stage',
    "method: 'DELETE'",
    'dialog.showModal()',
    'starterVillageId: selectedStarterVillage()?.id',
  ]],
  ['index.html', 'gayax-web/public/index.html', [
    'id="lobbyView"',
    'id="characterCreateView"',
    'id="openCharacterCreate"',
    'id="characterStarterVillage"',
    'id="deleteCharacterDialog"',
    'id="confirmDeleteCharacter"',
  ]],
  ['character-stage.js', 'gayax-web/public/character-stage.js', [
    'stageReady',
    'stageTextureStates',
    'stageWeaponAttachmentStates',
    'stageVisibleGroups',
  ]],
  ['world-renderer.js', 'gayax-web/public/world-renderer.js', [
    'isFaceMaterial',
    "'Head'",
  ]],
]);

export class RfW077Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'RfW077Error';
    this.code = code;
  }
}

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

export function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonicalize(value[key])]),
  );
}

export function stableJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function assertCondition(condition, code, message) {
  if (!condition) throw new RfW077Error(code, message);
}

function readJsonFile(filePath, label) {
  let text;
  try {
    text = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    throw new RfW077Error(
      'json-read-failed',
      `${label}: ${error?.message || error}`,
    );
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new RfW077Error(
      'json-invalid',
      `${label}: ${error?.message || error}`,
    );
  }
}

function fileIdentity(buffer, { lines = true } = {}) {
  return {
    bytes: buffer.length,
    lines: lines ? lineCount(buffer.toString('utf8')) : null,
    sha256: sha256(buffer),
  };
}

function assertRegularDirectory(directory, code, label) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    throw new RfW077Error(code, `${label}: ${error?.message || error}`);
  }
  assertCondition(
    stat.isDirectory() && !stat.isSymbolicLink(),
    code,
    `${label} must be a regular directory`,
  );
}

function assertSafeRelativePath(relativePath) {
  assertCondition(
    typeof relativePath === 'string'
      && relativePath.length > 0
      && !path.isAbsolute(relativePath)
      && !relativePath.includes('\\')
      && relativePath.split('/').every((part) => (
        part.length > 0 && part !== '.' && part !== '..'
      )),
    'unsafe-artifact-path',
    `unsafe relative path: ${relativePath}`,
  );
}

function assertNoSecretPatterns(text, label) {
  const patterns = [
    /Authorization:\s*Bearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/u,
    /mysql:\/\/[^/\s]+:[^@\s]+@/iu,
    /"password"\s*:\s*"[^"]+"/iu,
  ];
  for (const pattern of patterns) {
    assertCondition(
      !pattern.test(text),
      'secret-pattern-detected',
      `${label} contains a prohibited secret-like value`,
    );
  }
}

export function defaultE189Directory(rootDirectory = process.cwd()) {
  return path.join(
    rootDirectory,
    'gayax-web',
    'output',
    'reverse-e189-login-lobby-roster-enter-world-contract',
  );
}

export function defaultRfW077OutputDirectory(rootDirectory = process.cwd()) {
  return path.join(
    rootDirectory,
    ...RF_W077_OUTPUT_LOGICAL_ROOT.split('/'),
  );
}

export function verifyE189Freeze({
  rootDirectory = process.cwd(),
  e189Directory = defaultE189Directory(rootDirectory),
} = {}) {
  assertRegularDirectory(
    e189Directory,
    'e189-output-directory-invalid',
    'E189 output',
  );
  const entries = fs.readdirSync(e189Directory, { withFileTypes: true });
  const names = entries.map((entry) => entry.name).sort();
  const expectedNames = Object.keys(E189_EXPECTED_FILES).sort();
  assertCondition(
    entries.every((entry) => entry.isFile() && !entry.isSymbolicLink()),
    'e189-output-non-regular-entry',
    'E189 output contains a non-regular entry',
  );
  assertCondition(
    JSON.stringify(names) === JSON.stringify(expectedNames),
    'e189-output-exact-set-mismatch',
    `expected ${expectedNames.join(', ')}; found ${names.join(', ')}`,
  );

  const files = {};
  const documents = {};
  const buffers = {};
  for (const name of expectedNames) {
    const buffer = fs.readFileSync(path.join(e189Directory, name));
    const identity = fileIdentity(buffer);
    const expected = E189_EXPECTED_FILES[name];
    assertCondition(
      identity.bytes === expected.bytes
        && identity.lines === expected.lines
        && identity.sha256 === expected.sha256,
      'e189-output-identity-mismatch',
      `${name} does not match frozen E189 identity`,
    );
    files[name] = identity;
    buffers[name] = buffer;
    if (name.endsWith('.json')) {
      try {
        documents[name] = JSON.parse(buffer.toString('utf8'));
      } catch (error) {
        throw new RfW077Error(
          'e189-json-invalid',
          `${name}: ${error?.message || error}`,
        );
      }
    }
  }
  const manifest = documents['manifest.json'];
  assertCondition(
    manifest?.schema === 'gayax.e189.manifest.v1'
      && manifest?.evidenceId === 'E189'
      && manifest?.fileCount === 6
      && manifest?.selfExcluded === true
      && manifest?.manifestSelfHashIncluded === false,
    'e189-manifest-contract-mismatch',
    'E189 manifest metadata is not the frozen schema',
  );
  assertCondition(
    JSON.stringify([...manifest.expectedFiles].sort())
      === JSON.stringify(expectedNames),
    'e189-manifest-file-set-mismatch',
    'E189 manifest expectedFiles drifted',
  );
  for (const [name, identity] of Object.entries(files)) {
    if (name === 'manifest.json') continue;
    const record = manifest.files?.[name];
    assertCondition(
      record?.bytes === identity.bytes
        && record?.lines === identity.lines
        && record?.sha256 === identity.sha256,
      'e189-manifest-file-hash-mismatch',
      `E189 manifest entry drifted for ${name}`,
    );
  }
  return {
    directory: e189Directory,
    manifestSha256: files['manifest.json'].sha256,
    files,
    buffers,
    documents,
  };
}

export function verifyRfW077SourcePins(
  pins,
  rootDirectory = process.cwd(),
) {
  assertCondition(
    Array.isArray(pins) && pins.length === 15,
    'source-pin-count-mismatch',
    'expected 15 current Web source pins',
  );
  const identities = pins.map((pin) => {
    assertSafeRelativePath(pin.path);
    const filePath = path.join(rootDirectory, ...pin.path.split('/'));
    let buffer;
    try {
      buffer = fs.readFileSync(filePath);
    } catch (error) {
      throw new RfW077Error(
        'source-pin-missing',
        `${pin.id}: ${error?.message || error}`,
      );
    }
    const identity = fileIdentity(buffer);
    assertCondition(
      identity.bytes === pin.bytes
        && identity.lines === pin.lines
        && identity.sha256 === pin.sha256,
      'source-pin-mismatch',
      `${pin.id} at ${pin.path} drifted from E189`,
    );
    return {
      id: pin.id,
      path: pin.path,
      bytes: identity.bytes,
      lines: identity.lines,
      sha256: identity.sha256,
      matched: true,
    };
  });
  return identities;
}

function normalizeStarterVillage(village) {
  return {
    id: village.id,
    countryName: village.countryName,
    villageName: village.villageName,
    nationId: village.nationId,
    realmId: village.realmId,
    realmKey: village.realmKey,
    zoneId: village.zoneId,
    legacyZoneId: village.legacyZoneId,
    createLocationId: village.createLocationId,
    portalId: village.portalId,
    spawn: {
      x: village.spawn?.x,
      y: village.spawn?.y,
    },
  };
}

function validateE189Contracts(documents, sourcePins, rootDirectory) {
  const implementation = documents['implementation-contract.json'];
  const login = documents['login-channel-state-contract.json'];
  const appearance = documents['character-roster-appearance-contract.json'];
  const evidence = documents['evidence.json'];
  const pins = documents['input-pins.json'];

  assertCondition(
    implementation?.evidenceId === 'E189'
      && implementation?.staticOnly === true
      && implementation?.runtimeClaim === false,
    'e189-implementation-contract-mismatch',
    'E189 implementation contract metadata mismatch',
  );
  assertCondition(
    implementation.implementationRequirements?.length === 8
      && implementation.residuals?.length === 8
      && implementation.residualSummary?.total === 8
      && implementation.residualSummary?.open === 8
      && implementation.residualSummary?.closed === 0
      && implementation.residualSummary?.runtimeClosedCount === 0
      && implementation.residualSummary?.acceptanceStatus === 'not-accepted',
    'e189-residual-summary-mismatch',
    'E189 residuals must remain 8 open and not accepted',
  );
  for (let index = 1; index <= 8; index += 1) {
    const suffix = String(index).padStart(2, '0');
    const requirement = implementation.implementationRequirements.find(
      (row) => row.id === `E189-I${suffix}`,
    );
    const residual = implementation.residuals.find(
      (row) => row.id === `E189-R${suffix}`,
    );
    assertCondition(
      requirement?.residualId === residual?.id
        && requirement?.status?.startsWith('open-')
        && residual?.status === 'open'
        && residual?.runtimeClosed === false
        && residual?.acceptanceStatus === 'not-accepted',
      'e189-requirement-residual-link-mismatch',
      `E189-I${suffix} must remain linked to open E189-R${suffix}`,
    );
  }

  const totals = evidence.totals;
  assertCondition(
    totals?.peSpans === 5
      && totals?.peAnchors === 29
      && totals?.frozenProtocolChecks === 14
      && totals?.protocolResponseVectors === 10
      && totals?.protocolLoginStateModels === 15
      && totals?.protocolBoundaryGaps === 5
      && totals?.grsArchives === 13
      && totals?.grsEntries === 1089
      && totals?.grsMd5Matched === 1089
      && totals?.grsDecodedBytes === 121280150
      && totals?.loginUiVectors === 7,
    'e189-protocol-totals-mismatch',
    'E189 protocol/GRS totals drifted',
  );
  assertCondition(
    login.binaryAnalysis?.spanCount === 5
      && login.binaryAnalysis?.anchorCount === 29
      && login.frozenProtocolEvidence?.checks?.length === 14
      && login.frozenProtocolEvidence.checks.every((row) => row.passed === true)
      && login.protocolVectors?.syntheticStaticModel === true
      && login.protocolVectors?.runtimeCapture === false
      && login.protocolVectors?.boundaryGaps?.length === 5,
    'e189-login-contract-mismatch',
    'E189 login/protocol contract drifted',
  );
  assertCondition(
    login.grsResources?.totals?.archiveCount === 13
      && login.grsResources?.totals?.entryCount === 1089
      && login.grsResources?.totals?.md5Matched === 1089
      && login.grsResources?.totals?.allMd5Matched === true
      && login.grsResources?.totals?.decodedBytes === 121280150
      && login.grsResources?.totals?.loginUiVectorCount === 7,
    'e189-grs-contract-mismatch',
    'E189 GRS totals drifted',
  );

  assertCondition(
    totals?.appearanceMatrixCases === 192
      && totals?.facePages === 39
      && totals?.faceDirectPngEntries === 38
      && totals?.faceDdsFallbackCount === 1
      && totals?.playerNifs === 22
      && totals?.playerNifBlocks === 14542
      && totals?.playerNifParsedBlocks === 13522
      && totals?.playerNifRawOnlyBlocks === 1020
      && totals?.playerNifShapes === 2892
      && totals?.playerEyeDummyNodes === 88,
    'e189-appearance-totals-mismatch',
    'E189 appearance/NIF totals drifted',
  );
  assertCondition(
    appearance.appearanceMatrix?.caseCount === 192
      && appearance.appearanceMatrix?.allAppearanceResolved === true
      && appearance.appearanceMatrix?.allBasePresetRuntimeAppliedFalse === true
      && appearance.appearanceMatrix?.allFaceColorBucketsEmpty === true
      && appearance.facePages?.pageCount === 39
      && appearance.facePages?.directPngEntryCount === 38
      && appearance.facePages?.ddsFallbackCount === 1
      && appearance.facePages?.ddsFallbackIds?.[0] === '0546'
      && appearance.nativePlayerNifCensus?.aggregate?.nifCount === 22
      && appearance.nativePlayerNifCensus?.aggregate?.blockCount === 14542
      && appearance.nativePlayerNifCensus?.aggregate?.parsedBlockCount === 13522
      && appearance.nativePlayerNifCensus?.aggregate?.rawOnlyBlockCount === 1020
      && appearance.nativePlayerNifCensus?.aggregate?.shapeCount === 2892
      && appearance.nativePlayerNifCensus?.aggregate?.eyeNodeBlockInstances === 88
      && appearance.nativePlayerNifCensus?.aggregate?.allEyeNodesEmpty === true
      && appearance.nativePlayerNifCensus?.aggregate?.standaloneEyeShapeCount === 0,
    'e189-appearance-contract-mismatch',
    'E189 appearance/face/NIF contract drifted',
  );

  assertCondition(
    appearance.starterVillages?.length === 3
      && JSON.stringify(appearance.starterVillages.map(normalizeStarterVillage))
        === JSON.stringify(EXPECTED_STARTER_VILLAGES)
      && login.currentWebAudit?.starterVillages?.length === 3
      && JSON.stringify(
        login.currentWebAudit.starterVillages.map(normalizeStarterVillage),
      ) === JSON.stringify(EXPECTED_STARTER_VILLAGES),
    'e189-starter-villages-mismatch',
    'E189 starter villages drifted from the frozen three-village mapping',
  );

  const roster = appearance.currentWebRoster;
  assertCondition(
    roster?.maxCharactersPerUserPerWorld === 3
      && roster?.hardDeleteOffline === true
      && roster?.duplicateNameScope === 'world_id + name'
      && roster?.quotaPredicate === 'initial_state_json IS NOT NULL'
      && roster?.presetColorCount === 6
      && roster?.presetColorRequired === true
      && login.currentWebAudit?.roster?.hardDeleteSql
        === 'DELETE FROM characters WHERE id = ? AND user_id = ?'
      && login.currentWebAudit?.roster?.maxCharactersPerUserPerWorld === 3,
    'e189-roster-contract-mismatch',
    'E189 current Web roster contract drifted',
  );

  const createDelete = login.currentWebAudit?.createAndDelete;
  assertCondition(
    createDelete?.starterVillageChoiceCount === 3
      && createDelete?.optionalStarterVillageSelection === true
      && createDelete?.rejectsClientWorldId === true
      && createDelete?.rejectsClientPosition === true
      && createDelete?.worldIdErrorCode === 'WORLD_SELECTION_NOT_ALLOWED'
      && createDelete?.positionErrorCode === 'CLIENT_POSITION_NOT_ALLOWED'
      && createDelete?.serverDerivesWorldFromStarter === true
      && createDelete?.deleteOnlineGate === true
      && createDelete?.deleteOnlineStatusCode === 409
      && createDelete?.deleteOnlineErrorCode === 'CHARACTER_ONLINE',
    'e189-create-delete-contract-mismatch',
    'E189 create/delete contract drifted',
  );

  const auth = login.currentWebAudit?.authAndSession;
  assertCondition(
    auth?.passwordSaltBytes === 16
      && auth?.passwordScryptKeyBytes === 64
      && auth?.passwordComparison === 'timingSafeEqual'
      && auth?.sessionStoredAsSha256 === true
      && auth?.sessionTokenRandomBytes === 32
      && auth?.ticketStoredAsSha256 === true
      && auth?.ticketTokenRandomBytes === 32
      && auth?.ticketRedeemTransaction === 'BEGIN IMMEDIATE'
      && login.currentWebAudit?.webLimits?.maxPlayersPerWorldPerUser === 3
      && login.currentWebAudit?.webLimits?.sessionTtlMs === 604800000
      && login.currentWebAudit?.webLimits?.ticketTtlMs === 60000,
    'e189-auth-session-contract-mismatch',
    'E189 auth/session/ticket contract drifted',
  );

  const boundary = login.currentWebAudit?.boundaryFacts;
  assertCondition(
    login.currentWebAudit?.protocolTokenAudit?.rawOriginalWirePresent === false
      && login.currentWebAudit?.protocolTokenAudit?.forbiddenWireTokensAbsent
        === true
      && login.currentWebAudit?.protocolTokenAudit?.forbiddenWireTokens?.length
        === 19
      && boundary?.currentWebEmitsOriginalBinaryProtocol === false
      && boundary?.currentWebUsesJsonEnvelope === true
      && boundary?.currentWebServerListEquivalentPresent === false
      && login.currentWebAudit?.worlds?.accountdOrExternalZonedHandoffPresent
        === false,
    'e189-wire-boundary-mismatch',
    'E189 current Web wire boundary drifted',
  );
  assertCondition(
    login.currentWebAudit?.sourceIdentityCount === 15
      && login.currentWebAudit?.anchorCount === 101
      && login.currentWebAudit?.scannedBytes === 1458843
      && boundary?.currentWebLobbyStageStaticWiringPresent === true
      && login.currentWebAudit?.appearanceAndStageWiring?.relayStages?.length
        === 4
      && login.currentWebAudit?.appearanceAndStageWiring
        ?.faceMaterialShapeName === 'Head'
      && login.currentWebAudit?.appearanceAndStageWiring
        ?.runtimeVisualEquivalenceClaimed === false
      && login.currentWebAudit?.appearanceAndStageWiring
        ?.basePresetRuntimeApplied === false
      && login.currentWebAudit?.appearanceAndStageWiring
        ?.basePresetNotAppliedReason
        === 'ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED',
    'e189-source-audit-totals-mismatch',
    'E189 current Web source audit totals drifted',
  );
  assertCondition(
    pins.currentSourcePinCount === 15
      && pins.totalPinCount === 44
      && pins.primaryPinCount === 29
      && pins.allCurrentSourcePinsMatched === true
      && sourcePins.length === 15
      && JSON.stringify(sourcePins.map((row) => [
        row.id,
        row.path,
        row.bytes,
        row.lines,
        row.sha256,
      ])) === JSON.stringify(pins.currentSourcePins.map((row) => [
        row.id,
        row.path,
        row.bytes,
        row.lines,
        row.sha256,
      ])),
    'e189-current-source-pin-set-mismatch',
    'current Web source pins do not match E189',
  );

  for (const [label, relativePath, markers] of STATIC_SOURCE_MARKERS) {
    const source = fs.readFileSync(
      path.join(rootDirectory, ...relativePath.split('/')),
      'utf8',
    );
    for (const marker of markers) {
      assertCondition(
        source.includes(marker),
        'current-source-marker-missing',
        `${label} is missing marker ${marker}`,
      );
    }
  }

  return {
    protocol: {
      peSpans: totals.peSpans,
      peAnchors: totals.peAnchors,
      frozenProtocolChecks: totals.frozenProtocolChecks,
      responseVectors: totals.protocolResponseVectors,
      loginStateModels: totals.protocolLoginStateModels,
      boundaryGaps: totals.protocolBoundaryGaps,
      syntheticStaticModel: true,
      runtimeCapture: false,
    },
    grs: {
      archives: totals.grsArchives,
      entries: totals.grsEntries,
      md5Matched: totals.grsMd5Matched,
      decodedBytes: totals.grsDecodedBytes,
      loginUiVectors: totals.loginUiVectors,
    },
    appearance: {
      cases: totals.appearanceMatrixCases,
      facePages: totals.facePages,
      directPngFaces: totals.faceDirectPngEntries,
      ddsFallbackFaces: totals.faceDdsFallbackCount,
      playerNifs: totals.playerNifs,
      nifBlocks: totals.playerNifBlocks,
      parsedBlocks: totals.playerNifParsedBlocks,
      rawOnlyBlocks: totals.playerNifRawOnlyBlocks,
      shapes: totals.playerNifShapes,
      eyeDummyNodes: totals.playerEyeDummyNodes,
      basePresetRuntimeApplied: false,
      faceColorBucketCount: 0,
    },
    source: {
      pins: 15,
      bytes: totals.currentSourceBytes,
      anchors: totals.sourceAnchors,
      forbiddenWireTokens: 19,
      rawOriginalWirePresent: false,
    },
    boundary: {
      starterVillages: 3,
      characterLimit: 3,
      deletePersistence: 'hard-delete',
      currentWebUsesJsonEnvelope: true,
      currentWebEmitsOriginalBinaryProtocol: false,
      serverListEquivalentPresent: false,
      accountdOrExternalZonedHandoffPresent: false,
    },
    residual: {
      total: 8,
      open: 8,
      closed: 0,
      runtimeClosed: 0,
      acceptanceStatus: 'not-accepted',
    },
  };
}

export function validateBrowserWitness(witness, {
  sourcePins,
  e189ManifestSha256,
} = {}) {
  assertCondition(
    witness?.schema === RF_W077_WITNESS_SCHEMA
      && witness?.workItem === RF_W077_WORK_ITEM
      && witness?.issue === RF_W077_ISSUE
      && witness?.round === RF_W077_ROUND
      && witness?.status === 'passed',
    'browser-witness-metadata-mismatch',
    'browser witness schema/work item/status mismatch',
  );
  const assertionKeys = Object.keys(witness.assertions ?? {}).sort();
  const expectedAssertionKeys = [...BROWSER_ASSERTION_KEYS].sort();
  assertCondition(
    JSON.stringify(assertionKeys) === JSON.stringify(expectedAssertionKeys)
      && assertionKeys.every((key) => witness.assertions[key] === true),
    'browser-assertions-mismatch',
    'browser witness assertions must be the exact 12 passing keys',
  );
  assertCondition(
    witness.diagnostics?.clean === true
      && witness.diagnostics?.consoleErrors?.length === 0
      && witness.diagnostics?.pageErrors?.length === 0
      && witness.diagnostics?.requestFailures?.length === 0
      && witness.diagnostics?.unexpectedResponses?.length === 0
      && witness.serverErrors?.length === 0,
    'browser-diagnostics-not-clean',
    'browser witness diagnostics are not clean',
  );
  assertCondition(
    witness.e189?.manifestSha256 === e189ManifestSha256
      && witness.e189?.currentSourcePinCount === 15
      && witness.e189?.allCurrentSourcePinsMatched === true,
    'browser-e189-binding-mismatch',
    'browser witness is not bound to the frozen E189 baseline',
  );
  assertCondition(
    stableJson(witness.sourceSnapshot) === stableJson(sourcePins),
    'browser-source-snapshot-mismatch',
    'browser witness source snapshot does not match pinned sources',
  );
  assertCondition(
    Array.isArray(witness.screenshots)
      && JSON.stringify(witness.screenshots.map((row) => row.path))
        === JSON.stringify(RF_W077_SCREENSHOTS)
      && witness.screenshots.every((row) => (
        Number.isInteger(row.bytes)
        && row.bytes > 0
        && Number.isInteger(row.width)
        && Number.isInteger(row.height)
        && /^[0-9a-f]{64}$/u.test(row.sha256)
      )),
    'browser-screenshots-mismatch',
    'browser witness screenshot list is incomplete',
  );
  assertCondition(
    witness.steps?.previewStage?.modelId
      && witness.steps?.previewStage?.worldId === '299'
      && witness.steps?.previewStage?.fallback === 0
      && witness.steps?.lobbyStage?.fallback === 0
      && witness.steps?.lobbyStage?.modelId
      && witness.steps?.lobbyStage?.worldId === '299'
      && witness.steps?.lobbyStage?.attachmentMeshes > 0
      && /ready:\d+/u.test(witness.steps?.lobbyStage?.weaponAttachmentStates ?? '')
      && witness.steps?.deletion?.cancelKeptCard === true
      && witness.steps?.deletion?.confirmRemovedCard === true
      && witness.steps?.onlineDeletion?.status === 409
      && witness.steps?.onlineDeletion?.code === 'CHARACTER_ONLINE',
    'browser-step-bindings-mismatch',
    'browser witness steps do not prove 3D stage and deletion checks',
  );
  assertCondition(
    witness.steps?.createCharacter?.originVillageId === 'esfargo-维奥瓦'
      && witness.steps?.createCharacter?.worldId === '299'
      && witness.steps?.createCharacter?.spawn?.x === 18611.5
      && witness.steps?.createCharacter?.spawn?.y === 8133.400390625
      && witness.steps?.createCharacter?.requestBody?.starterVillageId
        === 'esfargo-维奥瓦'
      && ['worldId', 'zoneId', 'mapId', 'x', 'y', 'spawn', 'coordinates']
        .every((key) => (
          Object.hasOwn(witness.steps.createCharacter.requestBody, key)
            === false
        ))
      && witness.steps?.previewStage?.modelId === 'p0008'
      && /\/0368\.png$/u.test(witness.steps?.previewStage?.faceTexture ?? '')
      && witness.steps?.lobbyStage?.modelId === 'p0008'
      && /\/0368\.png$/u.test(witness.steps?.lobbyStage?.faceTexture ?? '')
      && JSON.stringify(witness.steps?.equipment?.items)
        === JSON.stringify(['旅行者手杖'])
      && JSON.stringify(witness.steps?.equipment?.targetBones)
        === JSON.stringify(['Dummy_weapon_r'])
      && JSON.stringify(witness.steps?.rosterSwitch?.worlds)
        === JSON.stringify(['199', '299', '199', '299'])
      && witness.steps?.deletion?.persistedAfterRelogin === true
      && witness.steps?.worldEntry?.ticketRequests === 1
      && witness.steps?.worldEntry?.worldName === '辽野之国'
      && witness.steps?.worldEntry?.coords === '18612, 8133'
      && witness.steps?.worldEntry?.terrainCollisionUsable === true
      && witness.steps?.offlineDeletion?.rosterEmptyAfterDelete === true
      && witness.steps?.offlineDeletion?.rosterEmptyAfterRelogin === true,
    'browser-flow-values-mismatch',
    'browser witness values drifted from the frozen three-village entry and 3D equipment flow',
  );
  return {
    assertionCount: BROWSER_ASSERTION_KEYS.length,
    screenshotCount: witness.screenshots.length,
    previewModelId: witness.steps.previewStage.modelId,
    previewWorldId: witness.steps.previewStage.worldId,
    lobbyModelId: witness.steps.lobbyStage.modelId,
    lobbyWorldId: witness.steps.lobbyStage.worldId,
  };
}

export function buildRfW077AuditMatrix({
  rootDirectory = process.cwd(),
  e189Directory = defaultE189Directory(rootDirectory),
  witness,
} = {}) {
  const freeze = verifyE189Freeze({ rootDirectory, e189Directory });
  const pinsDocument = freeze.documents['input-pins.json'];
  const sourcePins = verifyRfW077SourcePins(
    pinsDocument.currentSourcePins,
    rootDirectory,
  );
  const summary = validateE189Contracts(
    freeze.documents,
    sourcePins,
    rootDirectory,
  );
  const witnessValidation = validateBrowserWitness(witness, {
    sourcePins,
    e189ManifestSha256: freeze.manifestSha256,
  });
  const witnessBuffer = Buffer.from(stableJson(witness), 'utf8');
  const implementation = freeze.documents['implementation-contract.json'];
  const cookies = freeze.documents['character-roster-appearance-contract.json'];

  const requirementRows = implementation.implementationRequirements.map(
    (requirement) => {
      const residual = implementation.residuals.find(
        (row) => row.id === requirement.residualId,
      );
      return {
        id: requirement.id,
        group: 'implementationRequirement',
        status: 'UNPROVEN',
        title: residual.title,
        evidence: [
          `residual=${residual.id}`,
          `runtimeClosed=${residual.runtimeClosed}`,
          `acceptanceStatus=${residual.acceptanceStatus}`,
        ].join('; '),
        residualIds: [
          residual.id,
          ...residual.relatedIds.filter((id) => id !== residual.id),
        ],
        source: 'implementation-contract.json',
      };
    },
  );

  const residualById = Object.fromEntries(
    implementation.residuals.map((row) => [row.id, row]),
  );
  const staticRows = [
    {
      id: 'W077-S01',
      group: 'staticBoundary',
      status: 'MATCH',
      title: 'E189 六文件合同集合与冻结哈希保持字节一致',
      evidence: `manifest sha256=${freeze.manifestSha256}; files=6/6`,
      residualIds: [],
      source: 'manifest.json',
    },
    {
      id: 'W077-S02',
      group: 'staticBoundary',
      status: 'MATCH',
      title: '当前 Web 15 份源码 pin 与 E189 冻结身份一致',
      evidence: `pins=${sourcePins.length}/15; bytes=${summary.source.bytes}`,
      residualIds: [],
      source: 'input-pins.json',
    },
    {
      id: 'W077-S03',
      group: 'staticBoundary',
      status: 'MATCH',
      title: 'PE32 静态协议跨度、锚点、冻结检查与合成响应向量完整',
      evidence: [
        `spans=${summary.protocol.peSpans}`,
        `anchors=${summary.protocol.peAnchors}`,
        `frozenChecks=${summary.protocol.frozenProtocolChecks}`,
        `responseVectors=${summary.protocol.responseVectors}`,
        `boundaryGaps=${summary.protocol.boundaryGaps}`,
        'syntheticStaticModel=true',
        'runtimeCapture=false',
      ].join('; '),
      residualIds: [],
      source: 'login-channel-state-contract.json',
    },
    {
      id: 'W077-S04',
      group: 'staticBoundary',
      status: 'MATCH',
      title: '13 个 GRS 归档、1,089 条目 MD5 与 7 个登录 UI 资源向量闭合',
      evidence: [
        `archives=${summary.grs.archives}`,
        `entries=${summary.grs.entries}`,
        `md5Matched=${summary.grs.md5Matched}`,
        `decodedBytes=${summary.grs.decodedBytes}`,
        `loginUiVectors=${summary.grs.loginUiVectors}`,
      ].join('; '),
      residualIds: [],
      source: 'login-channel-state-contract.json',
    },
    {
      id: 'W077-S05',
      group: 'staticBoundary',
      status: 'MATCH',
      title: 'Web 传输明确为 JSON envelope，19 个原版 wire token 均不存在',
      evidence: [
        'currentWebUsesJsonEnvelope=true',
        'currentWebEmitsOriginalBinaryProtocol=false',
        'serverListEquivalentPresent=false',
        'accountdOrExternalZonedHandoffPresent=false',
        `forbiddenWireTokens=${summary.source.forbiddenWireTokens}`,
        'rawOriginalWirePresent=false',
      ].join('; '),
      residualIds: [],
      source: 'login-channel-state-contract.json',
    },
    {
      id: 'W077-S06',
      group: 'staticBoundary',
      status: 'MATCH',
      title: '认证、会话、票据哈希与单次消费静态合同一致',
      evidence: [
        'salt=16',
        'scryptKey=64',
        'timingSafeEqual=true',
        'sessionTokenBytes=32',
        'ticketTokenBytes=32',
        'sessionTtlMs=604800000',
        'ticketTtlMs=60000',
        'ticketRedeemTransaction=BEGIN IMMEDIATE',
      ].join('; '),
      residualIds: [],
      source: 'login-channel-state-contract.json',
    },
    {
      id: 'W077-S07',
      group: 'staticBoundary',
      status: 'MATCH',
      title: '三国新手村固定映射 CreateLocID 1/3/5、Zone 199/299/399 与门户',
      evidence: [
        'villages=3',
        'createLocations=1/3/5',
        'legacyZones=101/201/301',
        'zones=199/299/399',
        'portals=10101/20101/30101',
        'rejectsClientWorldId=true',
        'rejectsClientPosition=true',
        'serverDerivesWorldFromStarter=true',
      ].join('; '),
      residualIds: [],
      source: 'character-roster-appearance-contract.json',
    },
    {
      id: 'W077-S08',
      group: 'staticBoundary',
      status: 'MATCH',
      title: '当前 Web 三槽配额、硬删除、在线 409 与命名域静态合同一致',
      evidence: [
        'maxCharactersPerUserPerWorld=3',
        'quotaPredicate=initial_state_json IS NOT NULL',
        'hardDeleteOffline=true',
        'duplicateNameScope=world_id + name',
        'deleteOnlineStatus=409',
        'deleteOnlineCode=CHARACTER_ONLINE',
      ].join('; '),
      residualIds: [],
      source: 'character-roster-appearance-contract.json',
    },
    {
      id: 'W077-S09',
      group: 'staticBoundary',
      status: 'MATCH',
      title: '192 行外观矩阵、39 脸页与 22 个 NIF 静态结构闭合',
      evidence: [
        `cases=${summary.appearance.cases}`,
        `facePages=${summary.appearance.facePages}`,
        'directPng=38',
        'ddsFallback=0546',
        `playerNifs=${summary.appearance.playerNifs}`,
        `blocks=${summary.appearance.nifBlocks}`,
        `parsed=${summary.appearance.parsedBlocks}`,
        `rawOnly=${summary.appearance.rawOnlyBlocks}`,
        `shapes=${summary.appearance.shapes}`,
        `eyeDummyNodes=${summary.appearance.eyeDummyNodes}`,
      ].join('; '),
      residualIds: [],
      source: 'character-roster-appearance-contract.json',
    },
    {
      id: 'W077-S10',
      group: 'staticBoundary',
      status: 'MATCH',
      title: '独立建角页、删除框、3D 舞台与装备外观静态接线完整',
      evidence: [
        'separateCreateView=true',
        'deleteDialog=true',
        'stageApiRelay=true',
        'stageReadyDataset=true',
        'weaponAttachmentStatesDataset=true',
        'HeadFaceMaterialOverride=true',
      ].join('; '),
      residualIds: [],
      source: '15 pinned current Web sources',
    },
    {
      id: 'W077-S11',
      group: 'staticBoundary',
      status: 'UNPROVEN',
      title: '原版登录 GUI、资源焦点重绘、+0x08 归属与重试运行态',
      evidence: 'E189-R01 remains open; no original-client runtime capture',
      residualIds: ['E189-R01'],
      source: 'implementation-contract.json',
    },
    {
      id: 'W077-S12',
      group: 'staticBoundary',
      status: 'UNPROVEN',
      title: '原版服务器列表 live framing 与 accountd-to-zoned handoff',
      evidence: 'E189-R02 remains open; Web JSON worlds are explicitly non-equivalent',
      residualIds: ['E189-R02'],
      source: 'implementation-contract.json',
    },
    {
      id: 'W077-S13',
      group: 'staticBoundary',
      status: 'UNPROVEN',
      title: '建删角未观测字节、timecode、资源 0x15 与 slot+0x0c 冲突',
      evidence: 'E189-R03 and E189-R05 remain open',
      residualIds: ['E189-R03', 'E189-R05'],
      source: 'implementation-contract.json',
    },
    {
      id: 'W077-S14',
      group: 'staticBoundary',
      status: 'UNPROVEN',
      title: '原版 MySQL 失败域、并发、连接 URL 与 SQL 缺陷影响',
      evidence: 'E189-R04 remains open; current SQLite is separate evidence',
      residualIds: ['E189-R04'],
      source: 'implementation-contract.json',
    },
    {
      id: 'W077-S15',
      group: 'staticBoundary',
      status: 'UNPROVEN',
      title: '原版模型、装备、lookcode、颜色、alpha、TObjects 与像素消费',
      evidence: 'E189-R06 and E189-R07 remain open; basePresetRuntimeApplied=false',
      residualIds: ['E189-R06', 'E189-R07'],
      source: 'implementation-contract.json',
    },
  ];

  const browserRows = BROWSER_ASSERTION_KEYS.map((key, index) => ({
    id: `W077-W${String(index + 1).padStart(2, '0')}`,
    group: 'currentWebRuntime',
    status: witness.assertions[key] === true ? 'MATCH' : 'MISMATCH',
    title: BROWSER_ASSERTION_TITLES[key],
    evidence: `browser-witness.json#assertions.${key}=${witness.assertions[key] === true}`,
    residualIds: [],
    source: 'browser-witness.json',
  }));
  const rows = [...requirementRows, ...staticRows, ...browserRows];

  const countRows = (selection) => {
    const selected = rows.filter(selection);
    return {
      total: selected.length,
      MATCH: selected.filter((row) => row.status === 'MATCH').length,
      MISMATCH: selected.filter((row) => row.status === 'MISMATCH').length,
      UNPROVEN: selected.filter((row) => row.status === 'UNPROVEN').length,
    };
  };
  const counts = {
    all: countRows(() => true),
    byGroup: {
      implementationRequirement: countRows(
        (row) => row.group === 'implementationRequirement',
      ),
      staticBoundary: countRows((row) => row.group === 'staticBoundary'),
      currentWebRuntime: countRows((row) => row.group === 'currentWebRuntime'),
    },
  };
  assertCondition(
    counts.all.total === 35
      && counts.all.MATCH === 22
      && counts.all.MISMATCH === 0
      && counts.all.UNPROVEN === 13,
    'audit-matrix-count-mismatch',
    `unexpected matrix counts: ${JSON.stringify(counts.all)}`,
  );

  const residuals = implementation.residuals.map((residual) => ({
    id: residual.id,
    title: residual.title,
    status: residual.status,
    runtimeClosed: residual.runtimeClosed,
    acceptanceStatus: residual.acceptanceStatus,
    evidenceGrade: residual.evidenceGrade,
    relatedIds: residual.relatedIds,
  }));
  assertCondition(
    JSON.stringify(residuals.map((row) => row.id))
      === JSON.stringify(Object.keys(residualById)),
    'residual-order-mismatch',
    'residual ordering drifted',
  );
  assertCondition(
    cookies.starterVillages.length === 3
      && summary.appearance.basePresetRuntimeApplied === false
      && summary.appearance.faceColorBucketCount === 0,
    'appearance-runtime-boundary-mismatch',
    'appearance runtime boundary drifted',
  );

  return {
    schema: RF_W077_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W077_WORK_ITEM,
    issue: RF_W077_ISSUE,
    round: RF_W077_ROUND,
    date: RF_W077_DATE,
    generatedAt: RF_W077_GENERATED_AT,
    sourceEvidenceId: 'E189',
    originalClientExecuted: false,
    originalRuntimeClaim: false,
    productCodeModified: false,
    matrixPolicy: {
      MATCH: 'Current Web or frozen static evidence conforms to the declared boundary; it does not close original runtime parity.',
      MISMATCH: 'A clear contradiction to an E189 static/current-Web contract that requires a product change.',
      UNPROVEN: 'An E189 residual remains open because original runtime, protocol, database, product-decision or pixel evidence is absent.',
    },
    e189Freeze: {
      manifestSha256: freeze.manifestSha256,
      files: freeze.files,
      sourcePinCount: sourcePins.length,
      allSourcePinsMatched: sourcePins.every((row) => row.matched === true),
    },
    browserWitness: {
      schema: witness.schema,
      sha256: sha256(witnessBuffer),
      assertionCount: witnessValidation.assertionCount,
      screenshotCount: witnessValidation.screenshotCount,
      cleanDiagnostics: true,
    },
    staticSummary: summary,
    starterVillages: cookies.starterVillages.map(normalizeStarterVillage),
    sourcePins,
    rows,
    counts,
    residuals,
    conclusion: {
      productChangesRequired: false,
      productChangesApplied: [],
      mismatchCount: counts.all.MISMATCH,
      openRequirementCount: requirementRows.length,
      originalRuntimeClosedCount: 0,
      browserCurrentWebAssertionsPassed: witnessValidation.assertionCount,
      browserCurrentWebAssertionsTotal: BROWSER_ASSERTION_KEYS.length,
    },
  };
}

function artifactHashTable(contentRecords) {
  return Object.fromEntries(
    Object.entries(contentRecords)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([name, record]) => [name, record.sha256]),
  );
}

export function buildRfW077Markdown({
  matrix,
  witness,
  contentRecords,
}) {
  const counts = matrix.counts.all;
  const hashes = artifactHashTable(contentRecords);
  const lines = [
    '# RF-W077 E189 登录、大厅、名册与入世差距审计',
    '',
    `- 工作项：\`${matrix.workItem}\`；Issue：\`#${matrix.issue}\`；轮次：\`${matrix.round}\``,
    '- 源证据：`E189`（静态合同 + 当前 Web 源码审计），本轮新增真实 Chromium 见证',
    `- 结论：\`MATCH=${counts.MATCH}\` / \`MISMATCH=${counts.MISMATCH}\` / \`UNPROVEN=${counts.UNPROVEN}\`，总计 \`${counts.total}\` 行`,
    `- 实现要求：\`${matrix.counts.byGroup.implementationRequirement.UNPROVEN}/8 UNPROVEN\`，原版运行态闭合 \`0/8\``,
    `- 当前 Web 浏览器断言：\`${witness.assertions && Object.values(witness.assertions).filter(Boolean).length}/${BROWSER_ASSERTION_KEYS.length}\` 通过`,
    '- 产品改动：`0`（未发现 E189 明确静态偏差，不需要凭感觉修改实现）',
    '',
    '## 原版定位与实现要求',
    '',
    '- 原版定位沿用 E189：PE32 登录/建删角函数跨度、10 个服务端响应头、GRS 登录资源、192 行外观矩阵与 22 个玩家 NIF。',
    '- 当前 Web 明确是 JSON envelope 与单进程 worlds，不冒充原版二进制线缆或 accountd-to-zoned handoff。',
    '- E189-I01..E189-I08 全部保持未证明；静态 MATCH 只能证明冻结证据和当前 Web 边界一致，不能替代原版捕获与像素验收。',
    '',
    '## 差距矩阵',
    '',
    '| 分组 | 总数 | MATCH | MISMATCH | UNPROVEN |',
    '| --- | ---: | ---: | ---: | ---: |',
    `| 实现要求 | ${matrix.counts.byGroup.implementationRequirement.total} | ${matrix.counts.byGroup.implementationRequirement.MATCH} | ${matrix.counts.byGroup.implementationRequirement.MISMATCH} | ${matrix.counts.byGroup.implementationRequirement.UNPROVEN} |`,
    `| 静态边界 | ${matrix.counts.byGroup.staticBoundary.total} | ${matrix.counts.byGroup.staticBoundary.MATCH} | ${matrix.counts.byGroup.staticBoundary.MISMATCH} | ${matrix.counts.byGroup.staticBoundary.UNPROVEN} |`,
    `| 当前 Web 真实运行 | ${matrix.counts.byGroup.currentWebRuntime.total} | ${matrix.counts.byGroup.currentWebRuntime.MATCH} | ${matrix.counts.byGroup.currentWebRuntime.MISMATCH} | ${matrix.counts.byGroup.currentWebRuntime.UNPROVEN} |`,
    `| 合计 | ${counts.total} | ${counts.MATCH} | ${counts.MISMATCH} | ${counts.UNPROVEN} |`,
    '',
    '### 逐项矩阵',
    '',
    ...matrix.rows.map((row) => (
      `- **${row.status}** \`${row.id}\` ${row.title} — ${row.evidence}`
    )),
    '',
    '## 真实浏览器闭环',
    '',
    `- 新账号：\`${witness.account}\`；建角起点：\`${witness.steps.createCharacter.originVillageId}\``,
    `- 创建页 3D 预览：模型 \`${witness.steps.previewStage.modelId}\`，世界 \`${witness.steps.previewStage.worldId}\`，真实网格 \`${witness.steps.previewStage.real}\`，回退 \`${witness.steps.previewStage.fallback}\`。`,
    `- 大厅 3D 舞台：模型 \`${witness.steps.lobbyStage.modelId}\`，世界 \`${witness.steps.lobbyStage.worldId}\`，挂点网格 \`${witness.steps.lobbyStage.attachmentMeshes}\`，武器状态 \`${witness.steps.lobbyStage.weaponAttachmentStates}\`。`,
    `- 装备外观：\`${witness.steps.equipment.items.join('、')}\`；挂点 \`${witness.steps.equipment.targetBones.join('、')}\`。`,
    `- 名册切换：角色 \`${witness.steps.rosterSwitch.firstName}\` → \`${witness.steps.rosterSwitch.secondName}\` → \`${witness.steps.rosterSwitch.firstName}\`，舞台世界 \`${witness.steps.rosterSwitch.worlds.join(' → ')}\`。`,
    `- 删除：取消保留 \`${witness.steps.deletion.cancelKeptCard}\`；确认移除 \`${witness.steps.deletion.confirmRemovedCard}\`；重登持久移除 \`${witness.steps.deletion.persistedAfterRelogin}\`。`,
    `- 入世与在线删角：票据请求 \`${witness.steps.worldEntry.ticketRequests}\` 次；世界 \`${witness.steps.worldEntry.worldName}\`，坐标 \`${witness.steps.worldEntry.coords}\`；在线删角 HTTP \`${witness.steps.onlineDeletion.status}\` / \`${witness.steps.onlineDeletion.code}\`。`,
    `- 诊断：console \`${witness.diagnostics.consoleErrors.length}\` / page \`${witness.diagnostics.pageErrors.length}\` / request \`${witness.diagnostics.requestFailures.length}\` / HTTP≥400 \`${witness.diagnostics.unexpectedResponses.length}\` / server \`${witness.serverErrors.length}\`。`,
    '',
    '## 开放残余',
    '',
    ...matrix.residuals.map((row) => (
      `- \`${row.id}\` ${row.title}（\`${row.status}\`，\`${row.acceptanceStatus}\`）`
    )),
    '',
    '## 产物哈希',
    '',
    ...Object.entries(hashes).map(([name, digest]) => (
      `- \`${name}\` · \`${digest}\``
    )),
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check gayax-web/scripts/qa-rf-w077-login-lobby-roster-browser.mjs',
    'node gayax-web/scripts/qa-rf-w077-login-lobby-roster-browser.mjs --write',
    'node gayax-web/scripts/verify-rf-w077-login-lobby-roster-audit.mjs',
    'node --test --test-reporter=spec gayax-web/test/rf-w077-login-lobby-roster-audit.test.js',
    '```',
    '',
  ];
  return `${lines.join('\n')}\n`;
}

export function buildRfW077Manifest({
  matrix,
  witness,
  contentBuffers,
  reportText,
}) {
  const contentRecords = {};
  for (const [name, buffer] of Object.entries(contentBuffers).sort(
    ([left], [right]) => left.localeCompare(right),
  )) {
    assertSafeRelativePath(name);
    contentRecords[name] = {
      ...fileIdentity(buffer, { lines: !name.endsWith('.png') }),
      kind: name.endsWith('.png') ? 'screenshot' : 'artifact',
    };
  }
  const reportBuffer = Buffer.from(reportText, 'utf8');
  assertNoSecretPatterns(reportText, 'rf-w077 report');
  contentRecords['report.md'] = {
    ...fileIdentity(reportBuffer),
    kind: 'report',
  };
  const contentFiles = Object.keys(contentRecords).sort();
  const expectedFiles = ['manifest.json', ...contentFiles].sort();
  return {
    schema: RF_W077_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W077_WORK_ITEM,
    issue: RF_W077_ISSUE,
    round: RF_W077_ROUND,
    generatedAt: RF_W077_GENERATED_AT,
    status: 'passed',
    hashAlgorithm: 'sha256',
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    fileCount: expectedFiles.length,
    contentFiles,
    expectedFiles,
    files: contentRecords,
    matrix: {
      schema: matrix.schema,
      counts: matrix.counts,
      productCodeModified: matrix.productCodeModified,
    },
    browserWitness: {
      schema: witness.schema,
      assertionCount: BROWSER_ASSERTION_KEYS.length,
      screenshotCount: witness.screenshots.length,
    },
    e189Freeze: {
      manifestSha256: matrix.e189Freeze.manifestSha256,
      sourcePinCount: matrix.e189Freeze.sourcePinCount,
    },
  };
}

export function buildRfW077Artifacts({
  rootDirectory = process.cwd(),
  e189Directory = defaultE189Directory(rootDirectory),
  witness,
  contentBuffers,
}) {
  const matrix = buildRfW077AuditMatrix({
    rootDirectory,
    e189Directory,
    witness,
  });
  const matrixBuffer = Buffer.from(stableJson(matrix), 'utf8');
  const allContentBuffers = {
    'audit-matrix.json': matrixBuffer,
    'browser-witness.json': Buffer.from(stableJson(witness), 'utf8'),
    ...contentBuffers,
  };
  const reportText = buildRfW077Markdown({
    matrix,
    witness,
    contentRecords: Object.fromEntries(
      Object.entries(allContentBuffers).map(([name, buffer]) => [
        name,
        fileIdentity(buffer, { lines: !name.endsWith('.png') }),
      ]),
    ),
  });
  const manifest = buildRfW077Manifest({
    matrix,
    witness,
    contentBuffers: allContentBuffers,
    reportText,
  });
  return {
    matrix,
    matrixText: stableJson(matrix),
    reportText,
    manifest,
    manifestText: stableJson(manifest),
  };
}

export function verifyRfW077Artifacts({
  rootDirectory = process.cwd(),
  e189Directory = defaultE189Directory(rootDirectory),
  outputDirectory = defaultRfW077OutputDirectory(rootDirectory),
} = {}) {
  const mismatches = [];
  const push = (code, detail) => {
    mismatches.push({ code, ...detail });
  };
  try {
    const stat = fs.lstatSync(outputDirectory);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      push('output-directory-invalid', { path: outputDirectory });
      return { mismatches, summary: null };
    }
  } catch (error) {
    push('output-directory-missing', { message: error?.message || String(error) });
    return { mismatches, summary: null };
  }

  const entries = fs.readdirSync(outputDirectory, {
    withFileTypes: true,
    recursive: true,
  });
  const actualFiles = [];
  for (const entry of entries) {
    const relative = path.relative(outputDirectory, path.join(
      entry.parentPath ?? entry.path ?? outputDirectory,
      entry.name,
    )).replaceAll('\\', '/');
    if (entry.isSymbolicLink()) {
      push('non-regular-artifact-entry', { path: relative });
    } else if (entry.isFile()) {
      actualFiles.push(relative);
    } else if (!entry.isDirectory()) {
      push('non-regular-artifact-entry', { path: relative });
    }
  }
  actualFiles.sort();

  const manifestPath = path.join(outputDirectory, 'manifest.json');
  let manifest;
  let manifestBuffer;
  try {
    manifestBuffer = fs.readFileSync(manifestPath);
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    push('manifest-unreadable', { message: error?.message || String(error) });
    return { mismatches, summary: null };
  }
  if (
    manifest.schema !== RF_W077_MANIFEST_SCHEMA
    || manifest.workItem !== RF_W077_WORK_ITEM
    || manifest.issue !== RF_W077_ISSUE
    || manifest.round !== RF_W077_ROUND
    || manifest.status !== 'passed'
    || manifest.selfExcluded !== true
    || manifest.manifestSelfHashIncluded !== false
  ) {
    push('manifest-metadata-mismatch', { schema: manifest.schema });
  }
  const expectedSet = Array.isArray(manifest.expectedFiles)
    ? [...manifest.expectedFiles].sort()
    : [];
  if (
    new Set(expectedSet).size !== expectedSet.length
    || JSON.stringify(expectedSet) !== JSON.stringify(actualFiles)
    || manifest.fileCount !== expectedSet.length
  ) {
    push('exact-file-set-mismatch', {
      expected: expectedSet,
      actual: actualFiles,
    });
  }
  if (
    JSON.stringify([...(manifest.contentFiles ?? [])].sort())
      !== JSON.stringify(expectedSet.filter((name) => name !== 'manifest.json'))
  ) {
    push('content-file-list-mismatch');
  }

  const buffers = {};
  for (const name of actualFiles) {
    if (name === 'manifest.json') continue;
    const record = manifest.files?.[name];
    if (!record) {
      push('manifest-file-record-missing', { path: name });
      continue;
    }
    let buffer;
    try {
      buffer = fs.readFileSync(path.join(outputDirectory, ...name.split('/')));
    } catch (error) {
      push('artifact-unreadable', { path: name, message: error?.message });
      continue;
    }
    buffers[name] = buffer;
    const identity = fileIdentity(buffer, { lines: !name.endsWith('.png') });
    if (
      identity.bytes !== record.bytes
      || identity.lines !== record.lines
      || identity.sha256 !== record.sha256
    ) {
      push('artifact-identity-mismatch', {
        path: name,
        expected: record,
        actual: identity,
      });
    }
    if (name.endsWith('.png')) {
      if (
        buffer.length < 24
        || buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
      ) {
        push('screenshot-invalid-png', { path: name });
      } else {
        const width = buffer.readUInt32BE(16);
        const height = buffer.readUInt32BE(20);
        if (
          width !== RF_W077_VIEWPORT.width
          || height !== RF_W077_VIEWPORT.height
          || buffer.length < 50_000
        ) {
          push('screenshot-identity-mismatch', {
            path: name,
            width,
            height,
            bytes: buffer.length,
          });
        }
      }
    }
  }
  const expectedScreenshotPaths = [...RF_W077_SCREENSHOTS].sort();
  const actualScreenshotPaths = actualFiles
    .filter((name) => name.endsWith('.png'))
    .sort();
  if (
    JSON.stringify(actualScreenshotPaths)
      !== JSON.stringify(expectedScreenshotPaths)
  ) {
    push('screenshot-set-mismatch', {
      expected: expectedScreenshotPaths,
      actual: actualScreenshotPaths,
    });
  }

  let witness;
  let matrix;
  try {
    witness = JSON.parse(buffers['browser-witness.json'].toString('utf8'));
  } catch (error) {
    push('witness-invalid', { message: error?.message || String(error) });
  }
  try {
    matrix = JSON.parse(buffers['audit-matrix.json'].toString('utf8'));
  } catch (error) {
    push('matrix-invalid', { message: error?.message || String(error) });
  }
  if (!witness || !matrix) {
    return { mismatches, summary: null };
  }

  for (const screenshot of witness.screenshots ?? []) {
    const buffer = buffers[screenshot.path];
    if (!buffer) {
      push('witness-screenshot-missing', { path: screenshot.path });
      continue;
    }
    if (buffer.length < 24) {
      push('witness-screenshot-too-small', { path: screenshot.path });
      continue;
    }
    const identity = fileIdentity(buffer, { lines: false });
    if (
      identity.bytes !== screenshot.bytes
      || identity.sha256 !== screenshot.sha256
      || buffer.readUInt32BE(16) !== screenshot.width
      || buffer.readUInt32BE(20) !== screenshot.height
    ) {
      push('witness-screenshot-identity-mismatch', { path: screenshot.path });
    }
  }

  let rebuilt;
  try {
    const witnessBuffer = Buffer.from(stableJson(witness), 'utf8');
    if (!witnessBuffer.equals(buffers['browser-witness.json'])) {
      push('witness-not-canonical');
    }
    rebuilt = buildRfW077Artifacts({
      rootDirectory,
      e189Directory,
      witness,
      contentBuffers: Object.fromEntries(
        expectedScreenshotPaths.map((name) => [name, buffers[name]]),
      ),
    });
  } catch (error) {
    push(error?.code ?? 'expected-artifact-build-failed', {
      message: error?.message || String(error),
    });
    return { mismatches, summary: null };
  }
  if (!Buffer.from(rebuilt.matrixText).equals(buffers['audit-matrix.json'])) {
    push('audit-matrix-not-deterministic');
  }
  if (!Buffer.from(rebuilt.reportText).equals(buffers['report.md'])) {
    push('report-not-deterministic');
  }
  if (!Buffer.from(rebuilt.manifestText).equals(manifestBuffer)) {
    push('manifest-not-deterministic');
  }
  for (const text of [
    ['audit-matrix.json', buffers['audit-matrix.json'].toString('utf8')],
    ['browser-witness.json', buffers['browser-witness.json'].toString('utf8')],
    ['report.md', buffers['report.md'].toString('utf8')],
  ]) {
    try {
      assertNoSecretPatterns(text[1], text[0]);
    } catch (error) {
      push(error.code, { path: text[0], message: error.message });
    }
  }
  try {
    const report = buffers['report.md'].toString('utf8');
    if (
      !report.includes('MATCH=22')
      || !report.includes('MISMATCH=0')
      || !report.includes('UNPROVEN=13')
      || !report.includes('0/8')
      || !report.includes('产品改动：`0`')
    ) {
      push('report-summary-missing');
    }
    if (/[A-Za-z]:\\Users\\|\/tmp\/|AppData/iu.test(report)) {
      push('report-contains-local-path');
    }
  } catch (error) {
    push('report-invariant-failed', { message: error?.message });
  }

  return {
    mismatches,
    summary: {
      status: mismatches.length === 0 ? 'passed' : 'failed',
      matrix: matrix.counts?.all,
      requirements: matrix.counts?.byGroup?.implementationRequirement,
      assertions: {
        passed: Object.values(witness.assertions ?? {}).filter(Boolean).length,
        total: BROWSER_ASSERTION_KEYS.length,
      },
      screenshots: {
        verified: actualScreenshotPaths.length,
        expected: RF_W077_SCREENSHOTS.length,
      },
      residualsOpen: matrix.residuals?.filter((row) => row.status === 'open').length ?? 0,
      manifestSha256: sha256(manifestBuffer),
      productCodeModified: matrix.productCodeModified,
    },
    witness,
    matrix,
    artifacts: buffers,
  };
}
