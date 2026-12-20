import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  ARTIFACT_SCHEMAS,
  BINARY_ANCHORS,
  CLIENT_PE_PINS,
  CONTRACT_CORRECTIONS,
  CONTENT_ARTIFACT_NAMES,
  DDL_COLUMN_PINS,
  DEFAULT_OUTPUT_DIRECTORY,
  ELF_BINARY_PINS,
  FUNCTION_PINS,
  GENERATED_AT,
  INPUT_SPECS,
  ISSUE,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  RESIDUALS,
  ROUND_DATE,
  ROUND_INDEX,
  ROUTE_KEY,
  ROUTE_PINS,
  RTTI_PINS,
  SCRIPT_RELATIVE_PATH,
  SQL_EXPECTATIONS,
  STATUS,
  TEST_RELATIVE_PATH,
  WORK_ITEM,
  addPartyMember,
  allocateGuildMemberId,
  assertAllAssertionsPassed,
  assertE157BundleInvariants,
  buildModelEvidence,
  countLines,
  createParty,
  disbandPartyMember,
  evaluateChannelFilter,
  evaluateChannelLength,
  evaluateFriendAdd,
  evaluateGuildAccept,
  evaluateGuildBoard,
  evaluateIgnoreToggle,
  evaluateMailCounter,
  evaluateMailRecipient,
  evaluateMailRejection,
  evaluateModelEvidence,
  evaluateTradePrecondition,
  normalizeStabTypeDescription,
  parseCliArgs,
  parseDdlSchema,
  parseElf32,
  parsePe32,
  resolveFriendSlot,
  runCli,
  sha256,
  stableJson,
  transitionTradeState,
  updateStallStock,
  verifyE157SocialEvidence,
  verifyE157SocialOutputArtifacts,
  writeE157SocialArtifacts,
} from '../scripts/verify-e157-social-contract.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e157-social-contract.mjs',
);
const testPath = path.join(webRoot, 'test', 'e157-social-contract.test.js');

const EXPECTED_AREAS = Object.freeze({
  'client.pe': 8,
  dependency: 7,
  'elf.anchor': 34,
  'elf.function': 107,
  'elf.header': 2,
  'elf.parse': 2,
  'elf.section': 18,
  'model.channel': 6,
  'model.friend': 5,
  'model.guild': 8,
  'model.ignore': 5,
  'model.mail': 13,
  'model.party': 9,
  'model.stall': 3,
  'model.trade': 7,
  route: 1,
  'route.binary': 70,
  'route.e85': 70,
  'route.e95': 70,
  'route.fixture': 2,
  rtti: 1,
  'rtti.cross': 54,
  'rtti.parse': 2,
  'rtti.pin': 108,
  'rtti.variant': 2,
  'sql.ddl': 21,
  'sql.text': 29,
});

function directoryHashes(directory) {
  return Object.fromEntries(
    fs.readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((entry) => [
        entry.name,
        sha256(fs.readFileSync(path.join(directory, entry.name))),
      ]),
  );
}

function inputAbsolutePath(spec) {
  return spec.defaultAbsolutePath
    ?? path.join(repoRoot, ...spec.logicalPath.split('/'));
}

function inputHashes() {
  return Object.fromEntries(
    INPUT_SPECS.map((spec) => [
      spec.id,
      sha256(fs.readFileSync(inputAbsolutePath(spec))),
    ]),
  );
}

function copyDirectory(source, target) {
  fs.cpSync(source, target, { recursive: true, errorOnExist: true });
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function replaceOnceInLatin1(buffer, needle, replacement) {
  const source = Buffer.from(needle, 'latin1');
  const target = Buffer.from(replacement, 'latin1');
  assert.equal(target.length, source.length, 'same-length mutation');
  const offset = buffer.indexOf(source);
  assert.ok(offset >= 0, `mutation needle present: ${needle}`);
  target.copy(buffer, offset);
  return offset;
}

let temporaryRoot;
let baselineOutputDirectory;
let baselineWritten;
let baselineEvidence;
let mutationCounter = 0;

function writeMutatedCopy(specId, mutate) {
  const spec = INPUT_SPECS.find((entry) => entry.id === specId);
  assert.ok(spec, `input spec: ${specId}`);
  const buffer = Buffer.from(fs.readFileSync(inputAbsolutePath(spec)));
  mutate(buffer);
  mutationCounter += 1;
  const mutationPath = path.join(
    temporaryRoot,
    `mutation-${mutationCounter}-${specId}`,
  );
  fs.writeFileSync(mutationPath, buffer);
  return mutationPath;
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e157-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineWritten = writeE157SocialArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
  baselineEvidence = verifyE157SocialEvidence();
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E157 固定身份、六输入与 608+56=664 断言 census', () => {
  assert.equal(WORK_ITEM, 'E157');
  assert.equal(ISSUE, 62);
  assert.equal(ROUND_INDEX, 135);
  assert.equal(ROUND_DATE, '2026-12-19');
  assert.equal(GENERATED_AT, '2026-12-19T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(ROUTE_KEY, 'RR-14-U07');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e157-social-contract',
  );
  assert.equal(
    SCRIPT_RELATIVE_PATH,
    'gayax-web/scripts/verify-e157-social-contract.mjs',
  );
  assert.equal(TEST_RELATIVE_PATH, 'gayax-web/test/e157-social-contract.test.js');
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-135-RR-14-U07-E157-社交聊天公会邮件与摊位交易静态闭环.md',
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
  assert.equal(INPUT_SPECS.length, 6);
  assert.deepEqual(INPUT_SPECS.map((spec) => spec.id), [
    'gamed',
    'zoned',
    'client',
    'chardevSql',
    'e85Registry',
    'e95Matrix',
  ]);
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size, 6);
  assert.equal(FUNCTION_PINS.length, 106);
  assert.equal(ROUTE_PINS.length, 70);
  assert.equal(RTTI_PINS.length, 54);
  assert.equal(BINARY_ANCHORS.length, 33);
  assert.equal(DDL_COLUMN_PINS.length, 6);
  assert.equal(CONTRACT_CORRECTIONS.length, 9);
  assert.equal(RESIDUALS.length, 11);
  assert.ok(RESIDUALS.every((entry) => entry.status === 'open'));
  assert.equal(SQL_EXPECTATIONS.tableCount, 47);
  assert.equal(SQL_EXPECTATIONS.required.length, 22);
  assert.equal(CLIENT_PE_PINS.sections.length, 5);
  assert.equal(ELF_BINARY_PINS.gamed.sections.length, 8);
  assert.equal(ELF_BINARY_PINS.zoned.sections.length, 8);

  assert.equal(baselineEvidence.status, 'static-and-model-verified');
  assert.equal(baselineEvidence.evidenceLevel, 'B-partial');
  assert.equal(baselineEvidence.staticOnly, true);
  assert.equal(baselineEvidence.runtimeClaim, false);
  assert.equal(baselineEvidence.verification.staticAssertions, 608);
  assert.equal(baselineEvidence.verification.modelAssertions, 56);
  assert.equal(baselineEvidence.verification.assertionsCount, 664);
  assert.equal(baselineEvidence.verification.passedAssertions, 664);
  assert.equal(baselineEvidence.verification.failedAssertions, 0);
  assert.equal(baselineEvidence.verification.uniqueAssertionIds, 664);
  assert.deepEqual(baselineEvidence.verification.failedAssertionIds, []);
  assert.deepEqual(baselineEvidence.verification.areas, EXPECTED_AREAS);
  assert.equal(baselineEvidence.verification.assertions.length, 664);
  assert.ok(
    baselineEvidence.verification.assertions.every((entry) => entry.pass === true),
  );
  assert.doesNotThrow(
    () => assertAllAssertionsPassed(baselineEvidence.verification.assertions),
  );
  assert.throws(() => assertAllAssertionsPassed(null), /assertions must be an array/u);
  assert.throws(
    () => assertAllAssertionsPassed([{ id: 'failed.sample', pass: false }]),
    /assertion gate failed: failed\.sample/u,
  );

  assert.deepEqual(
    baselineEvidence.staticEvidence.functions.filter((entry) => !entry.matched),
    [],
  );
  assert.deepEqual(
    baselineEvidence.staticEvidence.anchors.filter((entry) => !entry.matched),
    [],
  );
  assert.equal(baselineEvidence.staticEvidence.routes.length, 70);
  assert.ok(
    baselineEvidence.staticEvidence.routes.every(
      (entry) => entry.e85Matched && entry.e95Matched && entry.binaryMatched,
    ),
  );
  assert.equal(
    baselineEvidence.staticEvidence.routes.filter((entry) => entry.process === 'gamed').length,
    28,
  );
  assert.equal(
    baselineEvidence.staticEvidence.routes.filter((entry) => entry.process === 'zoned').length,
    42,
  );
  assert.equal(baselineEvidence.staticEvidence.sql.requiredSql.length, 22);
  assert.ok(
    baselineEvidence.staticEvidence.sql.requiredSql.every((entry) => entry.matched),
  );
  assert.ok(
    baselineEvidence.staticEvidence.sql.forbiddenSql.every((entry) => entry.matched),
  );
  assert.ok(baselineEvidence.staticEvidence.sql.sendmailCommand.offset >= 0);
  assert.equal(baselineEvidence.staticEvidence.sql.ddl.tables.length, 47);
  assert.equal(
    baselineEvidence.staticEvidence.sql.ddl.columns
      .find((entry) => entry.table === 'ICharFriends').actualColumns
      .filter((name) => /^Fr\d\d$/u.test(name)).length,
    20,
  );
  assert.equal(
    baselineEvidence.staticEvidence.rtti.descriptors
      .find((entry) => entry.name === 't_AddTradeItem2').gamed.sizeVariants
      .join(','),
    '60,64',
  );

  assert.equal(countLines(Buffer.from('')), 0);
  assert.equal(countLines(Buffer.from('a\nb\n')), 2);
  assert.equal(countLines(Buffer.from('a\nb')), 2);
  assert.throws(() => parseElf32('not-a-buffer'), /ELF buffer too small/u);
  assert.throws(() => parseElf32(Buffer.alloc(52)), /ELF magic mismatch/u);
  assert.throws(() => parsePe32('not-a-buffer'), /PE buffer too small/u);
  assert.throws(() => parsePe32(Buffer.alloc(0x40)), /PE MZ magic mismatch/u);
  assert.equal(
    normalizeStabTypeDescription('Msg:(86,41)=ar(9,33);0;411;(82,4),408,3296'),
    'Msg:(T)=ar(T);0;411;(T),408,3296',
  );
});

test('E157 社交边界模型、正反例与证据一致性', () => {
  for (const spec of INPUT_SPECS) {
    assert.equal(baselineEvidence.inputs.find((entry) => entry.id === spec.id).pass, true);
  }
  assert.equal(
    baselineEvidence.staticEvidence.clientPe.header.entryRva,
    CLIENT_PE_PINS.entryRva,
  );
  assert.equal(baselineEvidence.staticEvidence.clientPe.sections.length, 5);
  assert.equal(baselineEvidence.staticEvidence.elf.gamed.header.entry, 0x08049e00);
  assert.equal(baselineEvidence.staticEvidence.elf.zoned.header.entry, 0x0804a250);

  assert.equal(resolveFriendSlot(Array(17).fill('x'), { capacity: 18 }), 17);
  assert.equal(resolveFriendSlot(Array(18).fill('x'), { capacity: 18 }), -1);
  assert.equal(resolveFriendSlot(Array(19).fill('x'), { capacity: 20 }), 19);
  assert.equal(
    evaluateFriendAdd({
      selfName: 'self',
      targetName: 'target',
      occupied: Array.from({ length: 17 }, (_, index) => `f${index}`),
    }).reason,
    'accepted-abi-tail-slot',
  );
  assert.equal(
    evaluateFriendAdd({ selfName: 'self', targetName: '' }).reason,
    'empty-target-name',
  );
  assert.equal(
    evaluateFriendAdd({ selfName: 'self', targetName: 'self' }).reason,
    'self-add-forbidden',
  );
  assert.equal(
    evaluateIgnoreToggle({
      mode: 'add',
      targetName: 'tail',
      occupied: Array.from({ length: 19 }, (_, index) => `i${index}`),
    }).slot,
    19,
  );
  assert.equal(
    evaluateIgnoreToggle({
      mode: 'delete',
      targetName: 'absent',
      occupied: [],
    }).reason,
    'not-present',
  );

  assert.equal(evaluateChannelLength('legacy', 422).accepted, true);
  assert.equal(evaluateChannelLength('legacy', 423).reason, 'length-over-maximum');
  assert.equal(evaluateChannelLength('legacy', 422).rttiArrayLength, 421);
  assert.equal(evaluateChannelLength('unicode', 412).accepted, true);
  assert.equal(evaluateChannelLength('unicode', 413).accepted, false);
  assert.equal(evaluateChannelLength('unicode', 412).terminatorBytes, 2);
  assert.throws(() => evaluateChannelLength('other', 1), /legacy or unicode/u);
  assert.deepEqual(
    evaluateChannelFilter({
      side: 'zoned',
      existingMask: 0,
      general: true,
      party: true,
      guild: true,
      nation: true,
    }),
    {
      mask: 0xf000,
      forwarded: { party: true, guild: true, nation: true },
    },
  );
  assert.deepEqual(
    evaluateChannelFilter({
      side: 'gamed',
      existingMask: 0,
      general: true,
      party: true,
      guild: true,
      nation: true,
    }),
    {
      mask: 0x38,
      ignoredGeneral: true,
      forwarded: { party: true, guild: true, nation: true },
    },
  );

  assert.equal(evaluateMailRecipient({ rowExists: false }).insertedDefault, true);
  assert.equal(evaluateMailRecipient({ rowExists: true, rejectMail: 'reject' }).resultCode, 6);
  assert.equal(evaluateMailRecipient({ dbError: true }).resultCode, 5);
  assert.equal(evaluateMailRejection({ onOff: 0, characterOnline: true }).responds, false);
  assert.equal(evaluateMailRejection({ onOff: 1, characterOnline: true }).resultCode, 8);
  assert.equal(evaluateMailRejection({ onOff: 2, characterOnline: true }).resultCode, 9);
  assert.equal(
    evaluateMailRejection({ onOff: 2, characterOnline: true, dbError: true }).resultCode,
    5,
  );
  assert.deepEqual(
    evaluateMailCounter({ operation: 'increase', exists: false }),
    { resultCode: 0, count: 1, inserted: true },
  );
  assert.equal(
    evaluateMailCounter({ operation: 'reset', exists: true, count: 9 }).count,
    0,
  );
  assert.equal(
    evaluateMailCounter({ operation: 'get', exists: false }).count,
    0,
  );

  const group = createParty({
    firstOnline: true,
    secondOnline: true,
    firstAlreadyGrouped: false,
    secondAlreadyGrouped: false,
    partyFlag: 9,
    firstCharId: 1,
    secondCharId: 2,
  }).group;
  assert.equal(group.partyFlag, 1);
  assert.deepEqual(group.members, [1, 2]);
  let expanded = group;
  for (let id = 3; id <= 8; id += 1) {
    expanded = { ...expanded, members: addPartyMember(expanded, id).members };
  }
  assert.equal(expanded.members.length, 8);
  assert.equal(addPartyMember(expanded, 9).reason, 'group-full');
  assert.equal(disbandPartyMember({ members: [1, 2] }, 2).destroyed, true);
  assert.equal(disbandPartyMember({ members: [1, 2, 3] }, 3).destroyed, false);
  assert.equal(disbandPartyMember(group, 999).reason, 'not-member');

  assert.equal(
    allocateGuildMemberId({
      memberCount: 249,
      usedIds: Array.from({ length: 249 }, (_, index) => index),
    }).memberId,
    249,
  );
  assert.equal(allocateGuildMemberId({ memberCount: 250 }).reason, 'guild-member-count-above-249');
  assert.equal(
    allocateGuildMemberId({
      memberCount: 249,
      usedIds: Array.from({ length: 250 }, (_, index) => index),
    }).reason,
    'no-free-member-id',
  );
  assert.equal(
    evaluateGuildAccept({
      inviterOnline: true,
      inviterTitle: 1,
      targetOnline: true,
      targetGuildId: 0,
      targetMemberCount: 2,
      yesNo: 1,
      usedMemberIds: [0, 1],
    }).memberId,
    2,
  );
  assert.equal(evaluateGuildBoard({ guildTitle: 3, boardBytes: Buffer.from('x') }).accepted, false);
  const board = evaluateGuildBoard({ guildTitle: 2, boardBytes: Buffer.alloc(200, 0x41) });
  assert.equal(board.copiedBytes, 127);
  assert.equal(board.board.length, 127);

  assert.deepEqual(updateStallStock({ stock: 5, buy: 2 }), {
    accepted: true,
    reason: 'stock-updated',
    remaining: 3,
    soldOut: false,
    deleteStockEntry: false,
  });
  assert.equal(updateStallStock({ stock: 5, buy: 5 }).deleteStockEntry, true);
  assert.equal(updateStallStock({ stock: 5, buy: 6 }).accepted, false);

  assert.equal(evaluateTradePrecondition({ targetFlags: 0x10 }).code, 1);
  assert.equal(evaluateTradePrecondition({ selfFlags: 0x10 }).code, 2);
  assert.equal(
    evaluateTradePrecondition({
      selfField184: 2,
      selfField188: 1,
      selfPartnerMatches: true,
    }).code,
    3,
  );
  assert.equal(transitionTradeState({ self: 0, partner: 0 }, 'fix').reason, 'not-trading');
  assert.equal(
    transitionTradeState({ self: 2, partner: 3, slotsValid: false }, 'confirm').reason,
    'slot-check-failed-cancelled',
  );

  const generated = buildModelEvidence();
  const expectations = evaluateModelEvidence(generated);
  assert.equal(expectations.length, 56);
  assert.ok(expectations.every((entry) => entry.pass === true));
  assert.deepEqual(baselineEvidence.modelEvidence, JSON.parse(JSON.stringify(generated)));

  assert.match(
    BINARY_ANCHORS.find((entry) => entry.label === 'stall-success-db-log-action-3-cause-8').hex,
    /^6a086a03ffb570ffffff6a02$/u,
  );
  assert.match(
    BINARY_ANCHORS.find((entry) => entry.label === 'stall-failure-db-log-action-4-cause-9').hex,
    /^6a096a04ffb570ffffff6a02$/u,
  );
  assert.equal(
    BINARY_ANCHORS.some((entry) => entry.hex === '6a186a036a086a02'),
    false,
  );
  const ddl = parseDdlSchema(
    Buffer.from(
      'CREATE TABLE Tiny (\n A int(1) NOT NULL,\n PRIMARY KEY (A)\n) TYPE=InnoDB;\n',
      'utf8',
    ),
  );
  assert.deepEqual(ddl.tableNames, ['Tiny']);
  assert.deepEqual(ddl.tablesByName.Tiny, [{ name: 'A', type: 'int' }]);
});

test('E157 五文件 exact-set 双写稳定、canonical JSON 与 manifest 自排除', () => {
  assert.equal(
    baselineWritten.status,
    'written-double-write-readback-verified',
  );
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.equal(baselineWritten.exactFileCount, 5);
  assert.deepEqual(baselineWritten.exactFiles, ARTIFACT_NAMES);
  assert.equal(baselineWritten.evidenceLevel, 'B-partial');
  assert.equal(baselineWritten.verification.assertions, 664);
  assert.equal(baselineWritten.verification.failedAssertions, 0);
  assert.deepEqual(
    fs.readdirSync(baselineOutputDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );

  const parsed = {};
  for (const name of ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
    const raw = buffer.toString('utf8');
    assert.equal(raw.endsWith('\n'), true, `${name} trailing LF`);
    parsed[name] = JSON.parse(raw);
    assert.equal(stableJson(parsed[name]), raw, `${name} canonical JSON`);
  }
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY,
    path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e157-social-contract',
    ),
  );
  assert.equal(parsed['schema.json'].schema, ARTIFACT_SCHEMAS['schema.json']);
  assert.equal(parsed['contract.json'].schema, ARTIFACT_SCHEMAS['contract.json']);
  assert.equal(parsed['evidence.json'].schema, ARTIFACT_SCHEMAS['evidence.json']);
  assert.equal(
    parsed['residuals.json'].schema,
    ARTIFACT_SCHEMAS['residuals.json'],
  );
  assert.equal(parsed['manifest.json'].schema, ARTIFACT_SCHEMAS['manifest.json']);
  assert.equal(parsed['schema.json'].workItem, 'E157');
  assert.equal(parsed['schema.json'].routeKey, 'RR-14-U07');
  assert.equal(parsed['schema.json'].runtimeClaim, false);
  assert.deepEqual(parsed['schema.json'].documentSchemas, ARTIFACT_SCHEMAS);
  assert.equal(parsed['contract.json'].evidenceLevel, 'B-partial');
  assert.equal(parsed['contract.json'].protocol.routePinCounts.total, 70);
  assert.equal(parsed['contract.json'].protocol.routePinCounts.gamed, 28);
  assert.equal(parsed['contract.json'].protocol.routePinCounts.zoned, 42);
  assert.equal(parsed['contract.json'].corrections.length, 9);
  assert.equal(parsed['contract.json'].implementationRequirements.length, 13);
  assert.equal(parsed['contract.json'].residualIds.length, 11);
  assert.equal(parsed['evidence.json'].verification.assertionsCount, 664);
  assert.equal(parsed['evidence.json'].verification.passedAssertions, 664);
  assert.equal(parsed['evidence.json'].verification.failedAssertions, 0);
  assert.deepEqual(parsed['residuals.json'].counts, {
    closed: 0,
    open: 11,
    total: 11,
  });
  assert.equal(parsed['residuals.json'].allOpen, true);

  const manifest = parsed['manifest.json'];
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.workItem, 'E157');
  assert.equal(manifest.issue, 62);
  assert.equal(manifest.round, 135);
  assert.equal(manifest.date, '2026-12-19');
  assert.equal(manifest.generatedAt, GENERATED_AT);
  assert.equal(manifest.status, 'B-partial');
  assert.equal(manifest.routeKey, 'RR-14-U07');
  assert.equal(manifest.staticOnly, true);
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(Object.hasOwn(manifest, 'manifestSha256'), false);
  assert.equal(Object.hasOwn(manifest, 'selfSha256'), false);
  assert.deepEqual(manifest.expectedFiles, ARTIFACT_NAMES);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.equal(manifest.inputs.count, 6);
  assert.equal(manifest.evidenceSummary.assertionsTotal, 664);
  assert.equal(manifest.evidenceSummary.functions, 106);
  assert.equal(manifest.evidenceSummary.routes, 70);
  assert.equal(manifest.evidenceSummary.rttiDescriptors, 54);
  assert.equal(manifest.evidenceSummary.binaryAnchors, 33);
  assert.equal(manifest.evidenceSummary.sqlRequired, 22);
  assert.equal(manifest.evidenceSummary.ddlTables, 47);
  assert.equal(manifest.evidenceSummary.residualsTotal, 11);
  assert.equal(manifest.evidenceSummary.residualsOpen, 11);
  assert.equal(manifest.evidenceSummary.corrections, 9);
  assert.equal(manifest.evidenceSummary.implementationRequirements, 13);
  assert.deepEqual(manifest.deliverables, {
    script: { logicalPath: SCRIPT_RELATIVE_PATH, outputSetMember: false },
    test: { logicalPath: TEST_RELATIVE_PATH, outputSetMember: false },
    report: { logicalPath: REPORT_RELATIVE_PATH, outputSetMember: false },
  });
  assert.deepEqual(manifest.readbackContract, {
    deterministic: true,
    fixedTimestamp: GENERATED_AT,
    canonicalJsonKeys: 'recursive-ascending',
    jsonIndent: 2,
    trailingLf: true,
    exactSet: ARTIFACT_NAMES,
    manifestIncludesSelfHash: false,
    manifestsOnlyContentFiles: true,
    sameRunDoubleWrite: true,
    readbackPasses: 2,
    liveByteReadback: true,
    rejectsExtraEntries: true,
    rejectsMissingEntries: true,
    rejectsDirectoriesAndNonRegularEntries: true,
    rejectsSymlinksAndJunctions: true,
  });
  assert.deepEqual(manifest.readonlyBoundary, READONLY_BOUNDARY);
  const scriptBuffer = fs.readFileSync(scriptPath);
  assert.deepEqual(manifest.script, {
    bytes: scriptBuffer.length,
    lines: countLines(scriptBuffer),
    sha256: sha256(scriptBuffer),
  });
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
    assert.deepEqual(manifest.outputs[name], {
      path: `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
      role: manifest.outputs[name].role,
      bytes: buffer.length,
      lines: countLines(buffer),
      sha256: sha256(buffer),
    });
  }
  const manifestHash = sha256(
    Buffer.from(stableJson(manifest), 'utf8'),
  );
  for (const name of CONTENT_ARTIFACT_NAMES) {
    assert.equal(
      fs.readFileSync(path.join(baselineOutputDirectory, name), 'utf8').includes(manifestHash),
      false,
    );
  }
  assert.doesNotThrow(() => assertE157BundleInvariants({
    manifest,
    files: new Map(
      ARTIFACT_NAMES.map((name) => [
        name,
        fs.readFileSync(path.join(baselineOutputDirectory, name)),
      ]),
    ),
    evidence: parsed['evidence.json'],
    residualsDocument: parsed['residuals.json'],
  }));

  const verified = verifyE157SocialOutputArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
  assert.equal(verified.mode, 'verify');
  assert.equal(verified.status, 'verified');
  assert.equal(verified.exactFileCount, 5);
  assert.equal(verified.verification.assertions, 664);
  assert.equal(verified.verification.failedAssertions, 0);
  assert.deepEqual(
    directoryHashes(baselineOutputDirectory),
    Object.fromEntries(
      Object.entries(baselineWritten.filePins).map(([name, pin]) => [
        name,
        pin.sha256,
      ]),
    ),
  );
});

test('E157 输出目录门禁拒绝缺失、额外、目录、根/叶 junction、文件根与篡改', () => {
  const missingDirectory = path.join(temporaryRoot, 'does-not-exist');
  assert.throws(
    () => verifyE157SocialOutputArtifacts({ outputDirectory: missingDirectory }),
    /output directory is missing/u,
  );

  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'x');
  assert.throws(
    () => verifyE157SocialOutputArtifacts({ outputDirectory: fileRoot }),
    /output path is not a directory/u,
  );

  const missing = path.join(temporaryRoot, 'output-missing');
  copyDirectory(baselineOutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'schema.json'));
  assert.throws(
    () => verifyE157SocialOutputArtifacts({ outputDirectory: missing }),
    /missing output entries: schema\.json/u,
  );

  const extra = path.join(temporaryRoot, 'output-extra');
  copyDirectory(baselineOutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyE157SocialOutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'output-directory-entry');
  copyDirectory(baselineOutputDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'residuals.json'));
  fs.mkdirSync(path.join(directoryEntry, 'residuals.json'));
  assert.throws(
    () => verifyE157SocialOutputArtifacts({ outputDirectory: directoryEntry }),
    /non-regular output entries: residuals\.json/u,
  );

  const linkedRoot = path.join(temporaryRoot, 'output-linked-root');
  createDirectoryLink(baselineOutputDirectory, linkedRoot);
  try {
    assert.throws(
      () => verifyE157SocialOutputArtifacts({ outputDirectory: linkedRoot }),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }

  const linkedLeaf = path.join(temporaryRoot, 'output-linked-leaf');
  copyDirectory(baselineOutputDirectory, linkedLeaf);
  const leafPath = path.join(linkedLeaf, 'contract.json');
  fs.unlinkSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'output-leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    assert.throws(
      () => verifyE157SocialOutputArtifacts({ outputDirectory: linkedLeaf }),
      /non-regular output entries: contract\.json/u,
    );
  } finally {
    removeLink(leafPath);
  }

  const tamperedContent = path.join(temporaryRoot, 'output-tampered-content');
  copyDirectory(baselineOutputDirectory, tamperedContent);
  fs.appendFileSync(path.join(tamperedContent, 'contract.json'), '\n');
  assert.throws(
    () => verifyE157SocialOutputArtifacts({ outputDirectory: tamperedContent }),
    /contract\.json byte mismatch/u,
  );

  const tamperedManifest = path.join(temporaryRoot, 'output-tampered-manifest');
  copyDirectory(baselineOutputDirectory, tamperedManifest);
  fs.appendFileSync(path.join(tamperedManifest, 'manifest.json'), '\n');
  assert.throws(
    () => verifyE157SocialOutputArtifacts({ outputDirectory: tamperedManifest }),
    /manifest\.json byte mismatch/u,
  );

  const writeExtra = path.join(temporaryRoot, 'output-write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'extra.txt'), 'x');
  assert.throws(
    () => writeE157SocialArtifacts({ outputDirectory: writeExtra }),
    /unexpected output entries: extra\.txt/u,
  );
  assert.deepEqual(fs.readdirSync(writeExtra), ['extra.txt']);
});

test('E157 输入缺件、链接、长度/SHA 与 RTTI/SQL/路由/函数锚点篡改均 fail-closed', () => {
  const missingPath = path.join(temporaryRoot, 'missing-gamed');
  const missing = verifyE157SocialEvidence({
    inputPaths: { gamed: missingPath },
  });
  assert.equal(missing.status, 'failed');
  assert.ok(missing.verification.failedAssertionIds.includes('input.gamed'));
  assert.ok(missing.verification.failedAssertionIds.includes('elf.parse.gamed'));
  assert.throws(
    () => assertAllAssertionsPassed(missing.verification.assertions),
    /input\.gamed/u,
  );

  const linkTarget = path.join(temporaryRoot, 'input-link-target');
  fs.mkdirSync(linkTarget);
  const inputLink = path.join(temporaryRoot, 'input-je-link');
  createDirectoryLink(linkTarget, inputLink);
  try {
    const linked = verifyE157SocialEvidence({
      inputPaths: { e85Registry: inputLink },
    });
    assert.equal(linked.status, 'failed');
    assert.ok(linked.verification.failedAssertionIds.includes('input.e85Registry'));
    assert.ok(linked.verification.failedAssertionIds.includes('route.e85-shape'));
  } finally {
    removeLink(inputLink);
  }

  const appendedGamed = path.join(temporaryRoot, 'mutation-size-gamed');
  fs.writeFileSync(
    appendedGamed,
    Buffer.concat([
      fs.readFileSync(inputAbsolutePath(INPUT_SPECS.find((spec) => spec.id === 'gamed'))),
      Buffer.from([0]),
    ]),
  );
  const sizeMutation = verifyE157SocialEvidence({
    inputPaths: { gamed: appendedGamed },
  });
  assert.ok(sizeMutation.verification.failedAssertionIds.includes('input.gamed'));
  assert.equal(sizeMutation.staticEvidence.elf.gamed.parseError, null);

  const functionMutation = writeMutatedCopy('gamed', (buffer) => {
    const functionStart = 0x08059a98 - 0x08048000;
    const needle = Buffer.from('837dfc117e02', 'hex');
    const absoluteOffset = buffer.indexOf(
      needle,
      functionStart,
      functionStart + 75,
    );
    assert.equal(absoluteOffset, functionStart + 20);
    buffer[absoluteOffset] = 0x82;
  });
  const functionTamper = verifyE157SocialEvidence({
    inputPaths: { gamed: functionMutation },
  });
  assert.equal(functionTamper.status, 'failed');
  assert.ok(functionTamper.verification.failedAssertionIds.includes('input.gamed'));
  assert.ok(
    functionTamper.verification.failedAssertionIds.includes(
      'function.gamed.find_empty_friend_idx',
    ),
  );
  assert.ok(
    functionTamper.verification.failedAssertionIds.includes(
      'anchor.gamed.friend-loop-allows-0-through-17',
    ),
  );

  const rttiMutation = writeMutatedCopy('gamed', (buffer) => {
    replaceOnceInLatin1(
      buffer,
      '0;17;(80,45),64,3456',
      '0;18;(80,45),64,3456',
    );
  });
  const rttiTamper = verifyE157SocialEvidence({
    inputPaths: { gamed: rttiMutation },
  });
  assert.ok(
    rttiTamper.verification.failedAssertionIds.includes(
      'rtti.gamed.t_FriendList',
    ),
  );

  const sqlMutation = writeMutatedCopy('gamed', (buffer) => {
    replaceOnceInLatin1(
      buffer,
      'from ICharFriends where ServerID=%u and CharID=%lu',
      'From ICharFriends where ServerID=%u and CharID=%lu',
    );
  });
  const sqlTamper = verifyE157SocialEvidence({
    inputPaths: { gamed: sqlMutation },
  });
  assert.ok(
    sqlTamper.verification.failedAssertionIds.includes('sql.required.01'),
  );

  const e85Mutation = writeMutatedCopy('e85Registry', (buffer) => {
    replaceOnceInLatin1(
      buffer,
      '"opcode": "0xa007"',
      '"opcode": "0xa008"',
    );
  });
  const e85Tamper = verifyE157SocialEvidence({
    inputPaths: { e85Registry: e85Mutation },
  });
  assert.ok(
    e85Tamper.verification.failedAssertionIds.includes(
      'route.e85.gamed.0xa007.DoUpChannelMsg',
    ),
  );
  assert.ok(
    e85Tamper.verification.failedAssertionIds.includes(
      'route.binary.gamed.0xa007.DoUpChannelMsg',
    ),
  );

  const e95Mutation = writeMutatedCopy('e95Matrix', (buffer) => {
    replaceOnceInLatin1(
      buffer,
      '"handler": "DoUpChannelMsg"',
      '"handler": "DoUpChannelMsz"',
    );
  });
  const e95Tamper = verifyE157SocialEvidence({
    inputPaths: { e95Matrix: e95Mutation },
  });
  assert.ok(
    e95Tamper.verification.failedAssertionIds.includes(
      'route.e95.gamed.0xa007.DoUpChannelMsg',
    ),
  );

  const ddlMutation = writeMutatedCopy('chardevSql', (buffer) => {
    replaceOnceInLatin1(buffer, '  Fr18 int(10)', '  Fx18 int(10)');
  });
  const ddlTamper = verifyE157SocialEvidence({
    inputPaths: { chardevSql: ddlMutation },
  });
  assert.ok(
    ddlTamper.verification.failedAssertionIds.includes(
      'sql.ddl.columns.ICharFriends',
    ),
  );
  assert.ok(
    ddlTamper.verification.failedAssertionIds.includes(
      'sql.ddl.friend-slot-abi',
    ),
  );
});

test('E157 无参/--verify 只读，CLI 帮助与参数 fail-closed', async () => {
  const beforeInputs = inputHashes();
  const beforeOutputs = directoryHashes(baselineOutputDirectory);
  const defaultStdout = [];
  const defaultStderr = [];
  const defaultResult = await runCli([], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => defaultStdout.push(value),
    stderr: (value) => defaultStderr.push(value),
  });
  assert.equal(defaultResult.mode, 'verify');
  assert.equal(defaultResult.exitCode, 0);
  assert.equal(defaultResult.noArg, true);
  assert.equal(defaultResult.status, 'verified');
  assert.equal(defaultResult.exactFileCount, 5);
  assert.equal(defaultResult.verification.assertions, 664);
  assert.equal(defaultResult.verification.staticAssertions, 608);
  assert.equal(defaultResult.verification.modelAssertions, 56);
  assert.equal(defaultResult.verification.failedAssertions, 0);
  assert.deepEqual(defaultStderr, []);
  assert.equal(JSON.parse(defaultStdout.join('')).noArg, true);

  const verifyStdout = [];
  const verifyStderr = [];
  const verifyResult = await runCli(['--verify'], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => verifyStdout.push(value),
    stderr: (value) => verifyStderr.push(value),
  });
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.noArg, false);
  assert.equal(verifyResult.status, 'verified');
  assert.deepEqual(verifyStderr, []);
  assert.equal(JSON.parse(verifyStdout.join('')).noArg, false);

  assert.deepEqual(inputHashes(), beforeInputs);
  assert.deepEqual(directoryHashes(baselineOutputDirectory), beforeOutputs);
  assert.equal(READONLY_BOUNDARY.staticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  for (const key of [
    'liveRuntimeObserved',
    'productionEquivalentClaimed',
    'productCodeModified',
    'sharedIndexesModified',
    'databaseModified',
    'gitModifiedByScript',
    'networkUsed',
    'servicesStarted',
    'sourceBinaryExecuted',
    'externalMailExecuted',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }

  assert.deepEqual(parseCliArgs([]), {
    mode: 'verify',
    noArg: true,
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
  assert.throws(() => parseCliArgs('--verify'), /argv must be an array/u);
  assert.throws(
    () => parseCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--write']),
    /--verify cannot be combined with --write/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--verify']),
    /--help cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--verify']),
    /duplicate argument: --verify/u,
  );

  const absentDirectory = path.join(temporaryRoot, 'help-must-not-touch');
  const helpOutput = [];
  const helpErrors = [];
  const help = await runCli(['--help'], {
    outputDirectory: absentDirectory,
    serverRoot: path.join(temporaryRoot, 'no-server-root'),
    stdout: (value) => helpOutput.push(value),
    stderr: (value) => helpErrors.push(value),
  });
  assert.equal(help.mode, 'help');
  assert.equal(help.exitCode, 0);
  assert.deepEqual(helpErrors, []);
  assert.match(helpOutput.join(''), /--verify/u);
  assert.match(helpOutput.join(''), /--write/u);
  assert.match(helpOutput.join(''), /GAYAX_E157_OUTPUT_DIR/u);
  assert.equal(fs.existsSync(absentDirectory), false);

  const errorStdout = [];
  const errorStderr = [];
  const badArgs = await runCli(['--write', '--verify'], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => errorStdout.push(value),
    stderr: (value) => errorStderr.push(value),
  });
  assert.equal(badArgs.mode, 'error');
  assert.equal(badArgs.exitCode, 1);
  assert.deepEqual(errorStdout, []);
  assert.deepEqual(errorStderr, ['--verify cannot be combined with --write\n']);

  const missingOutput = await runCli(['--verify'], {
    outputDirectory: absentDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(missingOutput.mode, 'error');
  assert.equal(missingOutput.exitCode, 1);
  assert.match(missingOutput.error, /output directory is missing/u);

  const originalServerRoot = path.dirname(
    INPUT_SPECS.find((spec) => spec.id === 'gamed').defaultAbsolutePath,
  );
  const cliWriteDirectory = path.join(temporaryRoot, 'cli-write');
  const cliWrite = spawnSync(
    process.execPath,
    [scriptPath, '--write'],
    {
      cwd: repoRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        GAYAX_E157_OUTPUT_DIR: cliWriteDirectory,
        GAYAX_E157_SERVER_ROOT: originalServerRoot,
      },
    },
  );
  assert.equal(cliWrite.status, 0, cliWrite.stderr);
  assert.equal(cliWrite.stderr, '');
  const cliWriteJson = JSON.parse(cliWrite.stdout);
  assert.equal(cliWriteJson.mode, 'write');
  assert.equal(cliWriteJson.status, 'written-double-write-readback-verified');
  assert.equal(cliWriteJson.doubleWriteStable, true);
  assert.equal(cliWriteJson.readbackPasses, 2);
  assert.equal(cliWriteJson.exactFileCount, 5);
  assert.deepEqual(
    fs.readdirSync(cliWriteDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );

  const directHelp = spawnSync(process.execPath, [scriptPath, '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E157_OUTPUT_DIR: path.join(temporaryRoot, 'must-not-exist-help'),
      GAYAX_E157_SERVER_ROOT: path.join(temporaryRoot, 'missing-root-help'),
    },
  });
  assert.equal(directHelp.status, 0);
  assert.equal(directHelp.stderr, '');
  assert.match(directHelp.stdout, /Usage: node/u);

  const directError = spawnSync(process.execPath, [scriptPath, '--unknown'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directError.status, 1);
  assert.equal(directError.stdout, '');
  assert.match(directError.stderr, /unknown or positional argument/u);
});

test('E157 静态只读实现边界：仅 Node builtins、唯一写入点与无产品接线', () => {
  const scriptText = fs.readFileSync(scriptPath, 'utf8');
  const imports = [...scriptText.matchAll(/^import\s.+?\sfrom\s+['"]([^'"]+)['"];?/gmu)]
    .map((match) => match[1]);
  assert.deepEqual(imports.sort(), [
    'node:crypto',
    'node:fs',
    'node:os',
    'node:path',
    'node:url',
    'node:util',
  ]);
  assert.doesNotMatch(scriptText, /import\s*\(/u);
  assert.doesNotMatch(scriptText, /createRequire\s*\(/u);
  assert.doesNotMatch(scriptText, /\bfetch\s*\(/u);
  assert.doesNotMatch(
    scriptText,
    /from\s+['"](?:node:)?(?:child_process|net|tls|http|https|ssh|dgram)/u,
  );
  assert.doesNotMatch(
    scriptText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
  assert.equal((scriptText.match(/fs\.writeFileSync/gu) ?? []).length, 1);
  assert.equal((scriptText.match(/fs\.mkdirSync/gu) ?? []).length, 1);
  assert.doesNotMatch(
    scriptText,
    /fs\.(?:rmSync|unlinkSync|renameSync|copyFileSync|appendFileSync)/u,
  );
  assert.doesNotMatch(scriptText, /\b(?:execFile|spawn|exec)\s*\(/u);
  assert.doesNotMatch(scriptText, /\beval\s*\(/u);
  assert.match(scriptText, /function isDirectExecution\(\)/u);
  assert.match(scriptText, /realpathSync\.native\(SCRIPT_PATH\)/u);
  assert.equal(parseCliArgs(['--help']).help, true);
  assert.equal(TEST_RELATIVE_PATH.endsWith('.test.js'), true);

  const testText = fs.readFileSync(testPath, 'utf8');
  assert.doesNotMatch(
    testText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
});
