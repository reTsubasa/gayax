#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseLegacyFrm } from './legacy-mysql.js';

const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const ROUND = Object.freeze({
  evidenceId: 'E149',
  round: 121,
  issue: 121,
  date: '2026-12-19',
  routeKey: 'RR-07+RR-14+RR-16',
  routeIds: Object.freeze(['RR-07', 'RR-14', 'RR-16']),
  status: 'static-evidence-closed-runtime-open',
  title:
    'E149 E112/E114 runtime residual closure: camera/D3D, door/Event, QST DB and offline replay',
});

export const OUTPUT_NAMES = Object.freeze([
  'camera-d3d-runtime-gates.json',
  'consumable-matrix.json',
  'door-event-runtime-gates.json',
  'evidence.json',
  'manifest.json',
  'offline-replay-matrix.json',
  'qst-compiler-db-contract.json',
  'source-identity.json',
]);
export const NON_MANIFEST_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OUTPUT_SCHEMAS = Object.freeze({
  'camera-d3d-runtime-gates.json':
    'gayax.e149.camera-d3d-runtime-gates.v1',
  'consumable-matrix.json': 'gayax.e149.consumable-matrix.v1',
  'door-event-runtime-gates.json':
    'gayax.e149.door-event-runtime-gates.v1',
  'evidence.json': 'gayax.e149.evidence.v1',
  'manifest.json': 'gayax.e149.manifest.v1',
  'offline-replay-matrix.json': 'gayax.e149.offline-replay-matrix.v1',
  'qst-compiler-db-contract.json':
    'gayax.e149.qst-compiler-db-contract.v1',
  'source-identity.json': 'gayax.e149.source-identity.v1',
});

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const SCRIPT_DIRECTORY = path.dirname(SCRIPT_PATH);
const PROJECT_ROOT = path.resolve(SCRIPT_DIRECTORY, '..');
const REPO_ROOT = path.resolve(PROJECT_ROOT, '..');
const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e149-runtime-residuals.mjs';
const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e149-runtime-residuals';
const DEFAULT_OUTPUT_DIRECTORY = path.join(
  PROJECT_ROOT,
  'output',
  'reverse-e149-runtime-residuals',
);
const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-121-RR-07-RR-14-RR-16-E149-E112-E114运行态残余相机D3D门EventQSTDB离线回放闭环.md';
const CLIENT_PATH = path.join(
  REPO_ROOT,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
const VMDK_DIRECTORY = path.join(
  REPO_ROOT,
  'Gayax辉煌服务端',
  'Gayax辉煌服务端',
  'Red Hat Linux',
  'Red Hat Linux',
);
const SERVER_ROOT = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const ZONED_DIRECTORY = path.join(
  SERVER_ROOT,
  'game',
  'newworld',
  'zoned',
);
const ZONED_PATH = path.join(ZONED_DIRECTORY, 'zoned');
const QST_DIRECTORY = path.join(ZONED_DIRECTORY, 'qst_files');
const SECTOR_BYTES = 512;
const EXT3_MAGIC = 0xef53;
const INPUT_TYPE_TO_ALIAS = Object.freeze({ item: 'giveitem' });
const RUNTIME_PREREQUISITES = Object.freeze({
  dclick: ['live dialog target and event dispatch'],
  getitem: ['player inventory counts', 'quest item catalog'],
  giveitem: ['player inventory mutation', 'item preconditions'],
  gotonpc: ['live NPC spawn position', 'strict squared-distance evaluator'],
  killnpc: ['live combat kill attribution', 'inclusive min/max victim counters'],
  levelup: ['live player level progression'],
  money: ['player money balance and mutation'],
  qna: ['live answer selection and question alias state'],
});

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  networkUsed: false,
  sshUsed: false,
  browserUsed: false,
  guiUsed: false,
  vmUsed: false,
  serviceStarted: false,
  clientExecuted: false,
  serverExecuted: false,
  databaseMutation: false,
  compilerExecuted: false,
  qsttoolExecuted: false,
  gitWritePerformed: false,
  githubWritePerformed: false,
  productSourceModified: false,
  sharedIndexModified: false,
  note:
    'This verifier reads frozen local inputs, performs deterministic byte/database/offline-preview recomputation in process, and writes only its dedicated output directory in --write mode.',
});

const OFFLINE_FLAGS = Object.freeze({
  compilerExecuted: false,
  qsttoolExecuted: false,
  realCompileExecuted: false,
  writePerformed: false,
  databaseMutation: false,
  dbRowsCreated: 0,
  runtimeReplayExecuted: false,
  liveBehaviorInferred: false,
});

const COMPILE_BLOCKERS = Object.freeze([
  Object.freeze({
    code: 'compilequest-c-missing',
    path: '/game/newworld/zoned/compilequest.c',
    detail: 'The build source named by compilequest.make is absent from the raw game partition.',
  }),
  Object.freeze({
    code: 'qsttool-binary-missing',
    path: '/game/newworld/zoned/qsttool',
    detail: 'No compiled qsttool binary exists at the make target path.',
  }),
  Object.freeze({
    code: 'qsttool-directory-binary-missing',
    path: '/game/newworld/zoned/qst_files/qsttool',
    detail: 'No compiled qsttool binary exists beside the QST sources.',
  }),
  Object.freeze({
    code: 'queststep-id-formula-missing',
    path: null,
    detail:
      'The manual states QuestStepID is generated by a separate formula, but compilequest.c is absent; no original ID can be computed.',
  }),
  Object.freeze({
    code: 'newquest-myd-empty',
    path: '/lib/mysql/NewWorld/NewQuest.MYD',
    detail: 'NewQuest.MYD has zero physical bytes and zero rows.',
  }),
  Object.freeze({
    code: 'newqueststep-myd-empty',
    path: '/lib/mysql/NewWorld/NewQuestStep.MYD',
    detail: 'NewQuestStep.MYD has zero physical bytes and zero rows.',
  }),
  Object.freeze({
    code: 'runtime-replay-blocked',
    path: null,
    detail:
      'Recorded SSH/ICMP access failed, zero VMs were running, and the VMware lifecycle log ends suspended; no live replay is claimed.',
  }),
]);

const OFFLINE_INPUT_FAILURE_RULES = Object.freeze([
  {
    code: 'duplicate-quester-mapping-row',
    rule: 'Duplicate MobID/QuesterID/ZoneID/NPCSpawnID mapping rows fail preview validation.',
  },
  {
    code: 'conflicting-quester-mapping',
    rule: 'Many-to-many MobID/QuesterID mappings fail preview validation.',
  },
  {
    code: 'unknown-mob-id',
    rule: 'A QST quester or provider MobID absent from the active Mob catalog fails preview validation.',
  },
  {
    code: 'missing-quester-mapping',
    rule: 'A MobID present in the catalog without an NPCSpawn QuesterID mapping fails preview validation.',
  },
  {
    code: 'missing-spawn-group-join',
    rule: 'A mapped NPCSpawn row without a SpawnGroup join fails preview validation.',
  },
  {
    code: 'missing-provider-mapping',
    rule: 'A provider selector without a QuestProviderID row fails preview validation.',
  },
  {
    code: 'unsupported-provider-selector',
    rule: 'A selector other than provider:<id>:<arg> fails preview validation.',
  },
  {
    code: 'unexpected-spawn-group-type',
    rule: 'A QST quester join whose SpawnGroup type is not 2 fails preview validation.',
  },
  {
    code: 'conflicting-provider-mapping',
    rule: 'One QuestProviderID mapping to multiple NPCSpawn rows fails preview validation.',
  },
]);
const OFFLINE_INPUT_FAILURE_RULE_BY_CODE = new Map(
  OFFLINE_INPUT_FAILURE_RULES.map((entry) => [entry.code, entry.rule]),
);

export const sha256 = (value) =>
  createHash('sha256').update(value).digest('hex');
export const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const lineCount = (text) => (
  text.length === 0 ? 0 : text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length
);
export const hex = (value, width = 1) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`
);
export const canonicalJson = (value) => {
  if (Array.isArray(value)) {
    return `[${value.map((entry) => canonicalJson(entry)).join(',')}]`;
  }
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
};
export const uniqueSorted = (values) => [...new Set(values)].sort();
const sum = (values) => values.reduce((total, value) => total + Number(value), 0);

function documentBase(schema, artifact) {
  return {
    schema,
    schemaVersion: SCHEMA_VERSION,
    artifact,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
  };
}

function artifactIdentity(relativePath, buffer) {
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
  };
}

function textIdentity(text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    buffer,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function parseQst(text, fileName) {
  const blocks = [];
  let currentBlock = [];
  for (const rawLine of text.split(/\r?\n/u)) {
    if (rawLine.trim() === '#') {
      if (currentBlock.some((line) => !line.trim().startsWith('#'))) {
        blocks.push(currentBlock);
      }
      currentBlock = [];
    } else {
      currentBlock.push(rawLine);
    }
  }
  if (currentBlock.some((line) => !line.trim().startsWith('#'))) {
    blocks.push(currentBlock);
  }
  const parsedBlocks = blocks.map((lines) => {
    const fields = [];
    for (const line of lines) {
      const withoutComments = line.replace(/\s*#.*$/u, '');
      for (const match of withoutComments.matchAll(/\{([^{}=]+)=([^{}]*)\}/gu)) {
        fields.push({ key: match[1].trim(), value: match[2] });
      }
    }
    return fields;
  });
  const headerFields = parsedBlocks[0] ?? [];
  const header = Object.fromEntries(
    headerFields.map((field) => [field.key, field.value]),
  );
  const steps = parsedBlocks.slice(1).map((fields, index) => {
    const fieldMap = Object.fromEntries(
      fields.map((field) => [field.key, field.value]),
    );
    const inputTypeRaw = fieldMap.inputtype ?? null;
    return {
      ordinal: index + 1,
      questStep: fieldMap.queststep ?? null,
      quester:
        fieldMap.quester === undefined ? null : Number(fieldMap.quester),
      inputTypeRaw,
      inputTypeAlias:
        INPUT_TYPE_TO_ALIAS[inputTypeRaw] ?? inputTypeRaw,
      flags: {
        uselast: (fieldMap.queststep ?? '').includes('uselast'),
        cancel: (fieldMap.queststep ?? '').includes('cancel'),
        done: (fieldMap.queststep ?? '').includes('done'),
      },
      answer: fieldMap.answer ?? null,
      question: fieldMap.question ?? null,
      inputarg: fieldMap.inputarg ?? null,
      rewardKeys: Object.keys(fieldMap)
        .filter((key) => key.startsWith('reward'))
        .sort(),
    };
  });
  return {
    fileName,
    header: {
      questid: Number(header.questid),
      characteristics: header.characteristics ?? null,
      repeatable: header.characteristics === 'repeatable',
      providing: header.providing ?? null,
      execndcharlevel: header.execndcharlevel ?? null,
      execndrace: header.execndrace ?? null,
      execndclass: header.execndclass ?? null,
      rewardexp:
        header.rewardexp === undefined ? null : Number(header.rewardexp),
      rewardmoney:
        header.rewardmoney === undefined ? null : Number(header.rewardmoney),
      rewarditem:
        header.rewarditem === undefined ? null : Number(header.rewarditem),
      keys: Object.keys(header).sort(),
    },
    steps,
    inputTypeAliases: steps.map((step) => step.inputTypeAlias),
    flagCensus: {
      uselast: steps.filter((step) => step.flags.uselast).length,
      cancel: steps.filter((step) => step.flags.cancel).length,
      done: steps.filter((step) => step.flags.done).length,
    },
    rewardFieldCensus: {
      rewardadvnexp: steps.filter((step) =>
        step.rewardKeys.includes('rewardadvnexp')).length,
      warexp: steps.filter((step) =>
        step.rewardKeys.includes('warexp')).length,
      rewardart: steps.filter((step) =>
        step.rewardKeys.includes('rewardart')).length,
    },
  };
}

export function parseQstManualTags(text) {
  const tags = [];
  for (const match of text.matchAll(
    /^\s*#define\s+(TAG_[A-Z0-9_]+)\s+(\d+)\b/gmu,
  )) {
    tags.push({
      name: match[1],
      id: Number(match[2]),
      lineNumber: text.slice(0, match.index).split(/\r?\n/u).length,
    });
  }
  return tags;
}

function sortedUniqueBlockerCodes(blockers) {
  return uniqueSorted(blockers.map((entry) => entry.code));
}

export function runOfflineQuestPreview({
  quests,
  mobCatalog,
  npcSpawnRows,
  spawnGroupRows,
}) {
  const mobSet = new Set([...(mobCatalog ?? [])].map(Number));
  const groupById = new Map(
    (spawnGroupRows ?? []).map((row) => [Number(row.SpawnGroupID), row]),
  );
  const questerRows = (npcSpawnRows ?? []).filter(
    (row) => Number(row.QuesterID) !== 0,
  );
  const providerRows = (npcSpawnRows ?? []).filter(
    (row) => Number(row.QuestProviderID) !== 0,
  );
  const blockers = [];
  const addBlocker = (code, detail, context = {}) => {
    if (!OFFLINE_INPUT_FAILURE_RULE_BY_CODE.has(code)) {
      throw new Error(`E149_UNKNOWN_OFFLINE_BLOCKER:${code}`);
    }
    blockers.push({ code, detail, ...context });
  };

  const mobToQuesters = new Map();
  const questerToMobs = new Map();
  const mappingLocationKeys = new Set();
  for (const row of questerRows) {
    const mobId = Number(row.MobID);
    const questerId = Number(row.QuesterID);
    if (!mobToQuesters.has(mobId)) mobToQuesters.set(mobId, new Set());
    mobToQuesters.get(mobId).add(questerId);
    if (!questerToMobs.has(questerId)) questerToMobs.set(questerId, new Set());
    questerToMobs.get(questerId).add(mobId);
    const locationKey = `${mobId}:${questerId}:${row.ZoneID ?? ''}:${row.NPCSpawnID}`;
    if (mappingLocationKeys.has(locationKey)) {
      addBlocker('duplicate-quester-mapping-row', 'Duplicate Quester mapping row.', {
        mobId,
        questerId,
        npcSpawnId: row.NPCSpawnID,
      });
    }
    mappingLocationKeys.add(locationKey);
  }
  for (const [mobId, questerIds] of mobToQuesters.entries()) {
    if (questerIds.size > 1) {
      addBlocker(
        'conflicting-quester-mapping',
        'One MobID maps to multiple QuesterIDs.',
        { mobId, questerIds: [...questerIds].sort((a, b) => a - b) },
      );
    }
  }
  for (const [questerId, mobIds] of questerToMobs.entries()) {
    if (mobIds.size > 1) {
      addBlocker(
        'conflicting-quester-mapping',
        'One QuesterID maps to multiple MobIDs.',
        { questerId, mobIds: [...mobIds].sort((a, b) => a - b) },
      );
    }
  }

  const providerByKey = new Map();
  for (const row of providerRows) {
    const key = Number(row.QuestProviderID);
    if (!providerByKey.has(key)) providerByKey.set(key, []);
    providerByKey.get(key).push(row);
    if (!mobSet.has(Number(row.MobID))) {
      addBlocker('unknown-mob-id', 'Provider MobID is absent from Mob catalog.', {
        source: 'provider',
        providerId: key,
        mobId: Number(row.MobID),
        npcSpawnId: row.NPCSpawnID,
      });
    }
    const group = groupById.get(Number(row.SpawnGroupID));
    if (!group) {
      addBlocker(
        'missing-spawn-group-join',
        'Provider NPCSpawn row has no SpawnGroup join.',
        {
          source: 'provider',
          providerId: key,
          npcSpawnId: row.NPCSpawnID,
          spawnGroupId: row.SpawnGroupID,
        },
      );
    }
  }
  for (const [providerId, rows] of providerByKey.entries()) {
    if (rows.length > 1) {
      addBlocker(
        'conflicting-provider-mapping',
        'One QuestProviderID maps to multiple NPCSpawn rows.',
        { providerId, npcSpawnIds: rows.map((row) => row.NPCSpawnID).sort() },
      );
    }
  }

  const questResults = [];
  for (const quest of quests) {
    const questId = Number(quest.header?.questid ?? quest.questId);
    const providing = quest.header?.providing ?? null;
    const providerMatch = /^provider:(\d+):(\d+)$/u.exec(providing ?? '');
    const providerPreview = providerMatch
      ? (() => {
          const providerId = Number(providerMatch[1]);
          const providerArgument = Number(providerMatch[2]);
          const rows = providerByKey.get(providerId) ?? [];
          if (rows.length === 0) {
            addBlocker(
              'missing-provider-mapping',
              'QST provider selector has no QuestProviderNPCSpawn row.',
              { questId, providerId, providerArgument },
            );
          }
          const bindings = rows.map((row) => {
            const group = groupById.get(Number(row.SpawnGroupID)) ?? null;
            return {
              npcSpawnId: row.NPCSpawnID,
              spawnGroupId: row.SpawnGroupID,
              mobId: row.MobID,
              questerId: row.QuesterID,
              questProviderId: row.QuestProviderID,
              zoneId: row.ZoneID ?? group?.ZoneID ?? null,
              groupType: group?.type ?? null,
              joined: Boolean(group),
            };
          });
          return {
            sourceSelector: providing,
            providerId,
            providerArgument,
            bindings,
          };
        })()
      : (() => {
          addBlocker(
            'unsupported-provider-selector',
            'QST providing selector is not provider:<id>:<arg>.',
            { questId, providing },
          );
          return {
            sourceSelector: providing,
            providerId: null,
            providerArgument: null,
            bindings: [],
          };
        })();

    const steps = quest.steps.map((step) => {
      const questerId =
        step.quester === null || step.quester === undefined
          ? null
          : Number(step.quester);
      const stepBlockersBefore = blockers.length;
      let questerResolution;
      if (questerId === null || questerId === 0) {
        questerResolution = {
          status: 'unbound-by-source-quester',
          sourceQuesterId: questerId,
          spawnBindings: [],
        };
      } else {
        if (!mobSet.has(questerId)) {
          addBlocker(
            'unknown-mob-id',
            'QST step quester is absent from Mob catalog.',
            { questId, ordinal: step.ordinal, mobId: questerId },
          );
        }
        const rows = questerRows.filter(
          (row) => Number(row.MobID) === questerId,
        );
        if (rows.length === 0 && mobSet.has(questerId)) {
          addBlocker(
            'missing-quester-mapping',
            'MobID exists in catalog but has no NPCSpawn QuesterID mapping.',
            { questId, ordinal: step.ordinal, mobId: questerId },
          );
        }
        const bindings = rows.map((row) => {
          const group = groupById.get(Number(row.SpawnGroupID)) ?? null;
          if (!group) {
            addBlocker(
              'missing-spawn-group-join',
              'Mapped NPCSpawn row has no SpawnGroup join.',
              {
                questId,
                ordinal: step.ordinal,
                questerId,
                npcSpawnId: row.NPCSpawnID,
                spawnGroupId: row.SpawnGroupID,
              },
            );
          } else if (Number(group.type) !== 2) {
            addBlocker(
              'unexpected-spawn-group-type',
              'QST quester NPCSpawn joins a SpawnGroup whose type is not 2.',
              {
                questId,
                ordinal: step.ordinal,
                questerId,
                spawnGroupId: row.SpawnGroupID,
                groupType: group.type,
              },
            );
          }
          return {
            npcSpawnId: row.NPCSpawnID,
            spawnGroupId: row.SpawnGroupID,
            mobId: row.MobID,
            zoneId: group?.ZoneID ?? null,
            groupType: group?.type ?? null,
            joined: Boolean(group),
          };
        });
        questerResolution = {
          status:
            rows.length === 0
              ? 'mapping-missing'
              : bindings.every((entry) => entry.joined)
                ? 'mapped-and-joined'
                : 'mapping-join-broken',
          sourceQuesterId: questerId,
          spawnBindings: bindings,
        };
      }
      const stepBlockers = blockers.slice(stepBlockersBefore);
      return {
        ordinal: step.ordinal,
        rawQuestStep: step.questStep,
        flags: step.flags,
        inputTypeRaw: step.inputTypeRaw,
        inputTypeAlias: step.inputTypeAlias,
        inputArg: step.inputarg,
        questerId,
        questerResolution,
        questStepId: null,
        idProvenance: null,
        syntheticOrdinal: step.ordinal,
        previewIdentity: `synthetic-ordinal:${questId}:${step.ordinal}`,
        rowsToWrite: [],
        databaseMutation: false,
        inputsConsumed: 0,
        outputsEmitted: 0,
        blockers: stepBlockers,
        runtimePrerequisites:
          RUNTIME_PREREQUISITES[step.inputTypeAlias] ?? [],
      };
    });

    questResults.push({
      questId,
      fileName: quest.fileName,
      header: quest.header,
      providerPreview,
      steps,
      summary: {
        stepCount: steps.length,
        inputTypes: steps.map((step) => step.inputTypeAlias),
        syntheticStepCount: steps.length,
        realQuestStepIds: 0,
        rowsCreated: 0,
      },
    });
  }

  const questerMap = [...questerToMobs.entries()]
    .map(([questerId, mobIds]) => {
      const rows = questerRows
        .filter((row) => Number(row.QuesterID) === questerId)
        .map((row) => {
          const group = groupById.get(Number(row.SpawnGroupID)) ?? null;
          return {
            npcSpawnId: row.NPCSpawnID,
            spawnGroupId: row.SpawnGroupID,
            mobId: row.MobID,
            questerId: row.QuesterID,
            questProviderId: row.QuestProviderID,
            zoneId: group?.ZoneID ?? null,
            groupType: group?.type ?? null,
            eventId: group?.EventID ?? null,
            joined: Boolean(group),
          };
        })
        .sort((left, right) => left.zoneId - right.zoneId);
      return {
        questerId,
        mobIds: [...mobIds].sort((a, b) => a - b),
        rows,
      };
    })
    .sort((left, right) => left.questerId - right.questerId);

  const providerMap = [...providerByKey.entries()]
    .map(([providerId, rows]) => ({
      providerId,
      rows: rows.map((row) => {
        const group = groupById.get(Number(row.SpawnGroupID)) ?? null;
        return {
          npcSpawnId: row.NPCSpawnID,
          spawnGroupId: row.SpawnGroupID,
          mobId: row.MobID,
          zoneId: group?.ZoneID ?? null,
          groupType: group?.type ?? null,
          eventId: group?.EventID ?? null,
          joined: Boolean(group),
        };
      }),
    }))
    .sort((left, right) => left.providerId - right.providerId);

  return {
    mode: 'preview',
    oracleVersion: 'e149-offline-qst-preview-v1',
    flags: { ...OFFLINE_FLAGS },
    failClosed: true,
    realCompileAllowed: false,
    compileBlockers: COMPILE_BLOCKERS.map((entry) => ({ ...entry })),
    inputValidation: {
      ok: blockers.length === 0,
      blockerCount: blockers.length,
      blockerCodes: sortedUniqueBlockerCodes(blockers),
      blockers,
    },
    syntheticIdPolicy: {
      questStepId: null,
      idProvenance: null,
      syntheticOrdinalField: 'syntheticOrdinal',
      previewIdentityPrefix: 'synthetic-ordinal:',
      realOriginalIdAssigned: false,
      reason:
        'compilequest.c and qsttool are absent; QuestStepID cannot be derived or mislabeled as an original ID.',
    },
    sourceCounts: {
      quests: questResults.length,
      steps: sum(questResults.map((quest) => quest.steps.length)),
      mobCatalogSize: mobSet.size,
      npcSpawnRows: (npcSpawnRows ?? []).length,
      spawnGroupRows: (spawnGroupRows ?? []).length,
      questerMappingRows: questerRows.length,
      questerUniqueMobIds: new Set(
        questerRows.map((row) => Number(row.MobID)),
      ).size,
      providerRows: providerRows.length,
    },
    questerMap,
    providerMap,
    quests: questResults,
  };
}

export function inspectOutputDirectory(outputDirectory) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: null,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-a-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const unexpectedEntries = directoryEntries
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = directoryEntries
    .filter((entry) => (
      OUTPUT_NAMES.includes(entry.name)
      && (entry.isSymbolicLink() || !entry.isFile())
    ))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const missingExpectedEntries = OUTPUT_NAMES.filter(
    (name) => !entryNames.includes(name),
  );
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

function rejectUnsafeOutputShape(shape, outputDirectory) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new Error(
      JSON.stringify(
        {
          code: 'E149_OUTPUT_SHAPE_VIOLATION',
          outputDirectory,
          shape,
        },
        null,
        2,
      ),
    );
  }
}

export function verifyExpectedOutputs(outputDirectory, expectedTexts) {
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new Error(
      JSON.stringify(
        {
          code: 'E149_OUTPUT_DIRECTORY_INVALID',
          outputDirectory,
          shape,
        },
        null,
        2,
      ),
    );
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new Error(
      JSON.stringify(
        {
          code: 'E149_UNEXPECTED_OUTPUT_ENTRIES',
          outputDirectory,
          entries: shape.unexpectedEntries,
        },
        null,
        2,
      ),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new Error(
      JSON.stringify(
        {
          code: 'E149_NON_REGULAR_OUTPUT_ENTRIES',
          outputDirectory,
          entries: shape.expectedNonRegularEntries,
        },
        null,
        2,
      ),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new Error(
      JSON.stringify(
        {
          code: 'E149_MISSING_OUTPUT_ENTRIES',
          outputDirectory,
          entries: shape.missingExpectedEntries,
        },
        null,
        2,
      ),
    );
  }
  const mismatches = [];
  for (const fileName of OUTPUT_NAMES) {
    const onDisk = fs.readFileSync(path.join(outputDirectory, fileName));
    const expected = Buffer.from(expectedTexts[fileName], 'utf8');
    if (!onDisk.equals(expected)) {
      mismatches.push({
        entry: fileName,
        reason:
          onDisk.length === expected.length
            ? 'byte-mismatch'
            : 'length-mismatch',
        diskBytes: onDisk.length,
        expectedBytes: expected.length,
        diskSha256: sha256(onDisk),
        expectedSha256: sha256(expected),
      });
    }
  }
  if (mismatches.length !== 0) {
    throw new Error(
      JSON.stringify(
        {
          code: 'E149_READBACK_MISMATCH',
          outputDirectory,
          mismatches,
        },
        null,
        2,
      ),
    );
  }
  return {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length,
    entries: shape.entries,
  };
}

export function assertSupportedArguments(args) {
  if (
    args.length > 1
    || (args.length === 1 && !['--verify', '--write'].includes(args[0]))
  ) {
    throw new Error(`unsupported arguments: ${args.join(' ')}`);
  }
  return args[0] ?? '--verify';
}

function parseAddress(value) {
  if (typeof value === 'number' && Number.isInteger(value)) {
    return value >>> 0;
  }
  if (typeof value === 'string' && /^0x[0-9a-f]+$/iu.test(value)) {
    return Number.parseInt(value, 16) >>> 0;
  }
  throw new Error(`invalid virtual address: ${JSON.stringify(value)}`);
}

function readExact(fd, buffer, offset, length, position) {
  let total = 0;
  while (total < length) {
    const count = fs.readSync(
      fd,
      buffer,
      offset + total,
      length - total,
      position + total,
    );
    if (count === 0) {
      throw new Error(`Unexpected EOF at ${position + total}`);
    }
    total += count;
  }
}

function toSafeNumber(value, label) {
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error(`${label} exceeds Number.MAX_SAFE_INTEGER`);
  }
  return Number(value);
}

class RawSparseExtent {
  constructor(filePath, descriptorSectors) {
    this.filePath = filePath;
    this.fd = fs.openSync(filePath, 'r');
    this.grainCache = new Map();
    this.grainTableCache = new Map();
    try {
      const header = Buffer.alloc(SECTOR_BYTES);
      readExact(this.fd, header, 0, SECTOR_BYTES, 0);
      if (header.toString('ascii', 0, 4) !== 'KDMV') {
        throw new Error(`Invalid sparse VMDK extent: ${filePath}`);
      }
      this.physicalBytes = fs.statSync(filePath).size;
      this.capacity = toSafeNumber(header.readBigUInt64LE(12), 'capacity');
      this.grainSectors = toSafeNumber(
        header.readBigUInt64LE(20),
        'grain sectors',
      );
      this.gtesPerGrainTable = header.readUInt32LE(44);
      this.grainDirectoryOffset =
        toSafeNumber(
          header.readBigUInt64LE(56),
          'grain directory offset',
        ) * SECTOR_BYTES;
      if (this.capacity !== descriptorSectors) {
        throw new Error(`VMDK capacity mismatch: ${filePath}`);
      }
      this.grainBytes = this.grainSectors * SECTOR_BYTES;
      this.bytes = this.capacity * SECTOR_BYTES;
    } catch (error) {
      fs.closeSync(this.fd);
      throw error;
    }
  }

  close() {
    if (this.fd !== null) {
      fs.closeSync(this.fd);
      this.fd = null;
    }
  }

  readAt(offset, size) {
    const buffer = Buffer.alloc(size);
    readExact(this.fd, buffer, 0, size, offset);
    return buffer;
  }

  grainTable(group) {
    if (this.grainTableCache.has(group)) return this.grainTableCache.get(group);
    const entry = this.readAt(this.grainDirectoryOffset + group * 4, 4);
    const tableSector = entry.readUInt32LE(0);
    let table = null;
    if (tableSector !== 0 && tableSector !== 1) {
      const raw = this.readAt(
        tableSector * SECTOR_BYTES,
        this.gtesPerGrainTable * 4,
      );
      table = new Uint32Array(
        raw.buffer,
        raw.byteOffset,
        this.gtesPerGrainTable,
      ).slice();
    }
    this.grainTableCache.set(group, table);
    return table;
  }

  grain(grainIndex) {
    if (this.grainCache.has(grainIndex)) return this.grainCache.get(grainIndex);
    const group = Math.floor(grainIndex / this.gtesPerGrainTable);
    const withinGroup = grainIndex % this.gtesPerGrainTable;
    const table = this.grainTable(group);
    let data = null;
    if (table) {
      const entry = table[withinGroup];
      if (entry !== 0 && entry !== 1) {
        data = this.readAt((entry & ~1) * SECTOR_BYTES, this.grainBytes);
      }
    }
    if (this.grainCache.size >= 512) this.grainCache.clear();
    this.grainCache.set(grainIndex, data);
    return data;
  }

  read(offset, size) {
    if (offset < 0 || size < 0 || offset + size > this.bytes) {
      throw new RangeError(
        `Sparse extent out of range: ${offset}+${size}/${this.bytes}`,
      );
    }
    const output = Buffer.alloc(size);
    let position = offset;
    let written = 0;
    while (written < size) {
      const grainIndex = Math.floor(position / this.grainBytes);
      const withinGrain = position % this.grainBytes;
      const take = Math.min(size - written, this.grainBytes - withinGrain);
      const grain = this.grain(grainIndex);
      if (grain) grain.copy(output, written, withinGrain, withinGrain + take);
      position += take;
      written += take;
    }
    return output;
  }
}

class RawVmdkDisk {
  constructor(directory) {
    const descriptors = fs.readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((name) => (
        name.toLowerCase().endsWith('.vmdk')
        && !/-s\d+\.vmdk$/iu.test(name)
      ))
      .sort();
    if (descriptors.length !== 1) {
      throw new Error(
        `Expected one VMDK descriptor, found ${descriptors.length}`,
      );
    }
    this.descriptorName = descriptors[0];
    this.descriptorPath = path.join(directory, this.descriptorName);
    this.descriptorBuffer = fs.readFileSync(this.descriptorPath);
    const lines = this.descriptorBuffer.toString('utf8').split(/\r?\n/u);
    this.extents = [];
    for (const rawLine of lines) {
      const match = /^RW\s+(\d+)\s+SPARSE\s+"([^"]+)"/iu.exec(
        rawLine.trim(),
      );
      if (match) {
        this.extents.push(
          new RawSparseExtent(
            path.join(directory, match[2]),
            Number(match[1]),
          ),
        );
      }
    }
    if (this.extents.length === 0) {
      throw new Error('VMDK descriptor has no sparse extents');
    }
    this.extentBytes = this.extents[0].bytes;
    this.bytes = sum(this.extents.map((extent) => extent.bytes));
  }

  close() {
    for (const extent of this.extents) extent.close();
  }

  read(offset, size) {
    if (offset < 0 || size < 0 || offset + size > this.bytes) {
      throw new RangeError(`VMDK out of range: ${offset}+${size}/${this.bytes}`);
    }
    const chunks = [];
    let position = offset;
    let remaining = size;
    while (remaining > 0) {
      const extentIndex = Math.floor(position / this.extentBytes);
      const withinExtent = position % this.extentBytes;
      const take = Math.min(remaining, this.extentBytes - withinExtent);
      chunks.push(this.extents[extentIndex].read(withinExtent, take));
      position += take;
      remaining -= take;
    }
    return Buffer.concat(chunks, size);
  }
}

function readPartitions(disk) {
  const mbr = disk.read(0, SECTOR_BYTES);
  return Array.from({ length: 4 }, (_, index) => {
    const offset = 446 + index * 16;
    return {
      index: index + 1,
      type: mbr[offset + 4],
      startLba: mbr.readUInt32LE(offset + 8),
      sectors: mbr.readUInt32LE(offset + 12),
    };
  }).filter((partition) => partition.type !== 0 && partition.sectors > 0);
}

class RawExt3 {
  constructor(disk, partition) {
    this.disk = disk;
    this.partition = partition;
    this.base = partition.startLba * SECTOR_BYTES;
    this.blockCache = new Map();
    this.directoryCache = new Map();
    this.rawDirectoryCache = new Map();
    this.inodeCache = new Map();
    const superblock = disk.read(this.base + 1024, 1024);
    if (superblock.readUInt16LE(56) !== EXT3_MAGIC) {
      throw new Error(`Partition ${partition.index} is not ext2/ext3`);
    }
    this.inodesCount = superblock.readUInt32LE(0);
    this.blocksCount = superblock.readUInt32LE(4);
    this.firstDataBlock = superblock.readUInt32LE(20);
    this.blockSize = 1024 << superblock.readUInt32LE(24);
    this.inodesPerGroup = superblock.readUInt32LE(40);
    const revision = superblock.readUInt32LE(76);
    this.inodeSize = revision >= 1 ? superblock.readUInt16LE(88) : 128;
    this.groupTableOffset =
      this.base + (this.firstDataBlock + 1) * this.blockSize;
  }

  metadata() {
    return {
      partition: {
        index: this.partition.index,
        startLba: this.partition.startLba,
        sectors: this.partition.sectors,
      },
      filesystem: {
        type: 'ext2/ext3',
        blockSize: this.blockSize,
        inodeSize: this.inodeSize,
        inodesCount: this.inodesCount,
        blocksCount: this.blocksCount,
      },
    };
  }

  readBlock(block) {
    if (block === 0) return Buffer.alloc(this.blockSize);
    if (this.blockCache.has(block)) return this.blockCache.get(block);
    const data = this.disk.read(
      this.base + block * this.blockSize,
      this.blockSize,
    );
    if (this.blockCache.size >= 256) this.blockCache.clear();
    this.blockCache.set(block, data);
    return data;
  }

  readInode(inodeNumber) {
    if (this.inodeCache.has(inodeNumber)) return this.inodeCache.get(inodeNumber);
    if (inodeNumber < 1 || inodeNumber > this.inodesCount) {
      throw new RangeError(`Inode out of range: ${inodeNumber}`);
    }
    const group = Math.floor((inodeNumber - 1) / this.inodesPerGroup);
    const index = (inodeNumber - 1) % this.inodesPerGroup;
    const descriptor = this.disk.read(this.groupTableOffset + group * 32, 32);
    const inodeTableBlock = descriptor.readUInt32LE(8);
    const raw = this.disk.read(
      this.base + inodeTableBlock * this.blockSize + index * this.inodeSize,
      this.inodeSize,
    );
    let size = raw.readUInt32LE(4);
    if (this.inodeSize >= 112) {
      size += raw.readUInt32LE(108) * 2 ** 32;
    }
    const inode = {
      inode: inodeNumber,
      size,
      pointers: Array.from(
        { length: 15 },
        (_, position) => raw.readUInt32LE(40 + position * 4),
      ),
    };
    this.inodeCache.set(inodeNumber, inode);
    return inode;
  }

  *indirectBlocks(block, level) {
    if (block === 0) return;
    const raw = this.readBlock(block);
    for (let index = 0; index < this.blockSize / 4; index += 1) {
      const child = raw.readUInt32LE(index * 4);
      if (child === 0) yield 0;
      else if (level === 1) yield child;
      else yield* this.indirectBlocks(child, level - 1);
    }
  }

  readInodeData(inodeNumber) {
    const inode = this.readInode(inodeNumber);
    const neededBlocks = Math.ceil(inode.size / this.blockSize);
    const blocks = [];
    for (const pointer of inode.pointers.slice(0, 12)) {
      if (blocks.length >= neededBlocks) break;
      blocks.push(pointer);
    }
    for (const [pointer, level] of [
      [inode.pointers[12], 1],
      [inode.pointers[13], 2],
      [inode.pointers[14], 3],
    ]) {
      if (blocks.length >= neededBlocks) break;
      if (pointer === 0) continue;
      for (const block of this.indirectBlocks(pointer, level)) {
        if (blocks.length >= neededBlocks) break;
        blocks.push(block);
      }
    }
    const output = Buffer.alloc(neededBlocks * this.blockSize);
    blocks.forEach((block, index) => {
      this.readBlock(block).copy(output, index * this.blockSize);
    });
    return output.subarray(0, inode.size);
  }

  listRawDirectory(inodeNumber) {
    if (this.rawDirectoryCache.has(inodeNumber)) {
      return this.rawDirectoryCache.get(inodeNumber);
    }
    const data = this.readInodeData(inodeNumber);
    const entries = [];
    let position = 0;
    while (position + 8 <= data.length) {
      const childInode = data.readUInt32LE(position);
      const recordLength = data.readUInt16LE(position + 4);
      const nameLength = data[position + 6];
      const fileType = data[position + 7];
      if (recordLength < 8 || position + recordLength > data.length) {
        throw new Error(
          `Corrupt ext3 directory record in inode ${inodeNumber}`,
        );
      }
      const name = data.toString(
        'utf8',
        position + 8,
        position + 8 + nameLength,
      );
      if (name !== '' && name !== '.' && name !== '..') {
        entries.push({ name, inode: childInode, fileType });
      }
      position += recordLength;
    }
    this.rawDirectoryCache.set(inodeNumber, entries);
    return entries;
  }

  listDirectory(inodeNumber) {
    if (this.directoryCache.has(inodeNumber)) {
      return this.directoryCache.get(inodeNumber);
    }
    const entries = new Map();
    for (const entry of this.listRawDirectory(inodeNumber)) {
      if (entry.inode !== 0) entries.set(entry.name, entry);
    }
    this.directoryCache.set(inodeNumber, entries);
    return entries;
  }

  resolve(filePath) {
    let inode = 2;
    for (const component of filePath.split('/').filter(Boolean)) {
      const entry = this.listDirectory(inode).get(component);
      if (!entry) throw new Error(`ext3 path missing: ${filePath}/${component}`);
      inode = entry.inode;
    }
    return inode;
  }

  hasPath(filePath) {
    try {
      this.resolve(filePath);
      return true;
    } catch {
      return false;
    }
  }

  readFile(filePath) {
    return this.readInodeData(this.resolve(filePath));
  }
}

function directoryRows(fileSystem, directoryPath) {
  const directoryInode = fileSystem.resolve(directoryPath);
  return fileSystem.listRawDirectory(directoryInode)
    .map((entry) => {
      const size =
        entry.inode === 0 ? 0 : fileSystem.readInode(entry.inode).size;
      return {
        name: entry.name,
        inode: entry.inode,
        fileType: entry.fileType,
        size,
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}

function countOccurrences(buffer, needle) {
  const needleBuffer = Buffer.from(needle, 'latin1');
  let count = 0;
  let position = 0;
  while (position <= buffer.length - needleBuffer.length) {
    const found = buffer.indexOf(needleBuffer, position);
    if (found < 0) break;
    count += 1;
    position = found + needleBuffer.length;
  }
  return count;
}

function lineHits(buffer, needles) {
  const hits = [];
  let start = 0;
  let lineNumber = 1;
  while (start <= buffer.length) {
    const newline = buffer.indexOf(0x0a, start);
    const endExclusive = newline < 0 ? buffer.length : newline + 1;
    const lineBuffer = buffer.subarray(start, endExclusive);
    const lineText = lineBuffer.toString('latin1').replace(/\r?\n$/u, '');
    for (const needle of needles) {
      if (lineText.includes(needle)) {
        hits.push({
          line: lineNumber,
          offset: start,
          lineByteStart: start,
          lineByteEndInclusive: Math.max(start, endExclusive - 1),
          lineLength: lineBuffer.length,
          text: lineText,
          matchedToken: needle,
        });
      }
    }
    if (newline < 0) break;
    start = endExclusive;
    lineNumber += 1;
  }
  return hits;
}

function parsePe32(buffer) {
  if (buffer.toString('ascii', 0, 2) !== 'MZ') {
    throw new Error('Client binary is not MZ');
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.toString('hex', peOffset, peOffset + 4) !== '50450000') {
    throw new Error('Client binary lacks PE signature');
  }
  const imageBase = buffer.readUInt32LE(peOffset + 52);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const sections = Array.from({ length: sectionCount }, (_, index) => {
    const offset = peOffset + 24 + optionalHeaderSize + index * 40;
    return {
      name: buffer
        .toString('ascii', offset, offset + 8)
        .replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    };
  });
  function virtualToFileOffset(address, size = 1) {
    const relativeAddress = address - imageBase;
    const section = sections.find((candidate) => (
      relativeAddress >= candidate.virtualAddress
      && relativeAddress + size
        <= candidate.virtualAddress + candidate.rawSize
    ));
    return section
      ? section.rawOffset + relativeAddress - section.virtualAddress
      : -1;
  }
  function readVirtual(address, size) {
    const offset = virtualToFileOffset(address, size);
    if (offset < 0 || offset + size > buffer.length) {
      throw new Error(`No PE mapping for ${hex(address)} + ${size}`);
    }
    return buffer.subarray(offset, offset + size);
  }
  return {
    peOffset,
    imageBase,
    sections,
    readVirtual,
    textSection: sections.find((section) => section.name === '.text'),
  };
}

function parseElf32(buffer, id) {
  if (
    buffer.length < 52
    || buffer.subarray(0, 4).toString('hex') !== '7f454c46'
    || buffer.readUInt8(4) !== 1
    || buffer.readUInt8(5) !== 1
    || buffer.readUInt16LE(18) !== 3
  ) {
    throw new Error(`${id} is not ELF32 LE EM_386`);
  }
  const programHeaderOffset = buffer.readUInt32LE(28);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const segments = Array.from({ length: programHeaderCount }, (_, index) => {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    return {
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
    };
  });
  const rawSections = Array.from(
    { length: sectionHeaderCount },
    (_, index) => {
      const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
      return {
        index,
        nameOffset: buffer.readUInt32LE(offset),
        type: buffer.readUInt32LE(offset + 4),
        flags: buffer.readUInt32LE(offset + 8),
        address: buffer.readUInt32LE(offset + 12),
        fileOffset: buffer.readUInt32LE(offset + 16),
        size: buffer.readUInt32LE(offset + 20),
      };
    },
  );
  const shstr = rawSections[sectionNameIndex];
  for (const section of rawSections) {
    let end = shstr.fileOffset + section.nameOffset;
    while (end < buffer.length && buffer[end] !== 0) end += 1;
    section.name = buffer
      .toString('latin1', shstr.fileOffset + section.nameOffset, end);
  }
  function virtualToFileOffset(address, size = 1) {
    const segment = segments.find((candidate) => (
      candidate.type === 1
      && address >= candidate.virtualAddress
      && address + size <= candidate.virtualAddress + candidate.fileSize
    ));
    return segment
      ? segment.fileOffset + address - segment.virtualAddress
      : -1;
  }
  function readVirtual(address, size) {
    const offset = virtualToFileOffset(address, size);
    if (offset < 0 || offset + size > buffer.length) {
      throw new Error(`No ELF mapping for ${hex(address)} + ${size}`);
    }
    return buffer.subarray(offset, offset + size);
  }
  return {
    id,
    buffer,
    programHeaderCount,
    sectionHeaderCount,
    segments,
    sections: rawSections,
    execSections: rawSections.filter(
      (section) => (
        (section.flags & 0x4) !== 0
        && section.type !== 8
        && section.size > 0
      ),
    ),
    readVirtual,
    textSection: rawSections.find((section) => section.name === '.text'),
  };
}

function decodeFixedRows(definition, buffer) {
  if (buffer.length % definition.recordLength !== 0) {
    throw new Error(
      `row buffer ${buffer.length} is not divisible by ${definition.recordLength}`,
    );
  }
  const rowCount = buffer.length / definition.recordLength;
  const rows = [];
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const record = buffer.subarray(
      rowIndex * definition.recordLength,
      (rowIndex + 1) * definition.recordLength,
    );
    const row = {};
    for (const column of definition.columns) {
      if (column.type === 'int') row[column.name] = record.readInt32LE(column.dataOffset);
      else if (column.type === 'smallint') row[column.name] = record.readInt16LE(column.dataOffset);
      else if (column.type === 'tinyint') row[column.name] = record.readInt8(column.dataOffset);
      else if (column.type === 'enum') row[column.name] = record[column.dataOffset];
      else if (column.type === 'float') row[column.name] = record.readFloatLE(column.dataOffset);
    }
    row.__rowIndex = rowIndex;
    row.__rawStatusByte = record[0];
    rows.push(row);
  }
  return rows;
}

function schemaSummary(
  extraction,
  keyPrefix,
  expected,
) {
  const frm = extraction.files[`${keyPrefix}_frm`];
  const myd = extraction.files[`${keyPrefix}_myd`];
  const myi = extraction.files[`${keyPrefix}_myi`];
  const definition = parseLegacyFrm(frm.buffer);
  const rows = myd.buffer.length / definition.recordLength;
  if (!Number.isInteger(rows)) {
    throw new Error(`${expected.table} MYD/record length mismatch`);
  }
  return {
    table: expected.table,
    files: {
      frm: {
        path: frm.path,
        inode: frm.inode,
        bytes: frm.buffer.length,
        sha256: sha256(frm.buffer),
      },
      myd: {
        path: myd.path,
        inode: myd.inode,
        bytes: myd.buffer.length,
        sha256: sha256(myd.buffer),
      },
      myi: {
        path: myi.path,
        inode: myi.inode,
        bytes: myi.buffer.length,
        sha256: sha256(myi.buffer),
      },
    },
    schema: {
      mysqlVersionId: definition.mysqlVersionId,
      ioSize: definition.ioSize,
      recordLength: definition.recordLength,
      columnCount: definition.columns.length,
      columns: definition.columns.map((column) => ({
        name: column.name,
        type: column.type,
        typeCode: column.typeCode,
        recordPosition: column.recordPosition,
        dataOffset: column.dataOffset,
        recordWidth: column.recordWidth,
      })),
    },
    rows: {
      mydBytes: myd.buffer.length,
      physicalRowCount: rows,
      activeRowCount: rows,
    },
  };
}

const FROZEN_OUTPUT_SPECS = Object.freeze([
  {
    directory: 'gayax-web/output/reverse-e112-camera-door-linkmob',
    files: {
      'camera-scene-d3d-contract.json': [
        92_988,
        '18ca9ae011905fb0ade6a5d975094ff8e17bcc33bf6e1742c8abeaf7c1645d4d',
      ],
      'door-linkmob-data-contract.json': [
        55_488,
        'f0342eddc6798b2c26261c48152853bcc05e237e31abb31a630a724c4630d7fa',
      ],
      'evidence.json': [
        504_690,
        '49577e5730986a1a5dc345a73dfb1b2391c762734e0f4b10920494c8ecab40b1',
      ],
      'manifest.json': [
        2_783,
        '2a30f6d77101b3d54a23b33e994651aa3ee143bd72e4fd2c1d21d40fefce94c9',
      ],
      'schema.json': [
        4_108,
        '3ee2bfd9eb2a2e9a1a8716c5465ce0c6720ef161188a8c14d479395cfd1b0373',
      ],
    },
  },
  {
    directory: 'gayax-web/output/reverse-e114-quest-engine',
    files: {
      'input-reward-contract.json': [
        25_797,
        'c3efdf33ddb5bb5875bac87d6eeac558801240adba04aad1fba7497c7563a7b8',
      ],
      'manifest.json': [
        405_622,
        '455b2a6180016ca9bfad9e2bc05fca7fe1c700e5c4fcd80db1e285d52892e0b2',
      ],
      'protocol-chain-contract.json': [
        54_588,
        '97da02ffbc7d10486005e4fc56c49b3b445e03e1890cad29b011ac31a57688f4',
      ],
      'quest-engine-contract.json': [
        75_454,
        '0b4a6af5c813261cddec2fe006ee4f76662241cfd783051985b3bfbd4300d5b3',
      ],
      'schema.json': [
        4_632,
        '26bbdc96ad04b515370b10030e14930b37afdcaf8c64f57749e9b78273d8a534',
      ],
    },
  },
  {
    directory: 'gayax-web/output/reverse-e115-runtime-camera-door-quest',
    files: {
      'database-truth.json': [
        33_831,
        '12f8f930f6c2f5e98505532f726d858fbe32f8e47e64d0e4ba775d17e043c8b3',
      ],
      'evidence.json': [
        47_356,
        '0b1662f6411c7a329df9629171ab017331eea7acdccc6d40c9b660372ae0ecd1',
      ],
      'manifest.json': [
        84_757,
        '63711b535516fe8e207000ea1270d5fcf58b88b6c19994faed00184bb41ac36a',
      ],
      'replay-contract.json': [
        64_569,
        '54d1b74a1fe2f8debe86983319e34f0f33cb73ae65c7a1a45a8ae7ab1a5bcb3b',
      ],
      'runtime-evidence.json': [
        79_398,
        'f1b59967846180fb33ff7722c7c376767478d1a14b503da1450bfad14611785c',
      ],
      'source-identity.json': [
        22_031,
        '64ddc29ed47497f219b7afd455a8d3b39bb74125c2f95c7c6162dc9d6d9d3451',
      ],
    },
  },
  {
    directory: 'gayax-web/output/reverse-e119-renderer-state-static',
    files: {
      'd3d-state-contract.json': [
        90_564,
        '655de1e89d8111af8433351dce7ff669126daad87d7a19723aab62c7b1086eb1',
      ],
      'evidence.json': [
        326_982,
        'a32b7d1f45a4208de2bfc8eed9dfafcf8bfb40d7cdbc850ad3f8dae1d343fe05',
      ],
      'manifest.json': [
        3_105,
        '1de3dfe4f12032ef8b0925e0a80f44d451221fddee17222a693f2851a7dda27c',
      ],
      'occlusion-camera-contract.json': [
        10_307,
        'fff7c15300a95811b5be8bd2f7b25fbb167c1a13d87b89af9861d2ac27fcb659',
      ],
      'render-queue-contract.json': [
        35_148,
        'f213b0e5a54acccf4ceac8b2b3939efc484f1de3462377b95be393e18bdfaa77',
      ],
      'residual-resolution.json': [
        15_520,
        '24495d33b34a5c44735404681e64edc05ca28e63ba5749ebedd0f723c768c394',
      ],
    },
  },
  {
    directory: 'gayax-web/output/reverse-e125-spawn-battle-cast-static',
    files: {
      'contract.json': [
        115_071,
        '5bf7aae9fa0996c9cd9d40c8cd39938be0b05d656356dbbe97aa18899e1e6358',
      ],
      'evidence.json': [
        306_572,
        '6a0f527e1e07ebce4bf0c4d8f31f8ce9db8224cabaacba60fd44033e971d24cc',
      ],
      'manifest.json': [
        2_626,
        'bf8f6d41466be078f6f72922a9cd99454f06850daca81c9ac310e564c77bd31a',
      ],
      'residuals.json': [
        5_964,
        '4961cdbf98d4f7d785eab49d5f8f9be17b5e5a432bb2c11b32ada98692cf3a71',
      ],
      'schema.json': [
        2_272,
        '5de42c11d216913ab3ea11b80b3fb7c21641756db286e851684dddaaaa89d8c7',
      ],
    },
  },
  {
    directory: 'gayax-web/output/reverse-e128-damage-hp-death-resource-static',
    files: {
      'contract.json': [
        130_463,
        '9ccad14f84c27012c8b74fc6cc0798d55d6df4b4c72127175bcb553d8c422cb5',
      ],
      'evidence.json': [
        338_828,
        'a45064c870c9f2d693d45b5e5b9445c69fab2857198b49b2ea34b53cf92ae58e',
      ],
      'manifest.json': [
        2_691,
        '965f52e960c086ff69eb73efa0f52492953c5861863e44f61c5fe1c29efbb6d7',
      ],
      'residuals.json': [
        7_135,
        'ad12970d01ec2f30de2a504a80b031bfeeab32f0a467b8dd4466fdde107f29c9',
      ],
      'schema.json': [
        2_309,
        'e2f76767c298a0c6d49cc2166521ed289f6e86065ae190aee11f7895ee8028a0',
      ],
    },
  },
  {
    directory: 'gayax-web/output/reverse-e130-input-hotkeys',
    files: {
      'contract.json': [
        234_320,
        'd06f57846c9cf394fa5f0305a1f3935994a9594cac8edca924e9265165bb8bc7',
      ],
      'evidence.json': [
        378_854,
        '0bb69849b942a4d4ce064bcc4c34940f83035f2db60adf3ada7129ddc7c2cf48',
      ],
      'manifest.json': [
        3_053,
        '33ba0f28c935b6db295c8b461e9fc9ac2074be7be56de0200c76d55b4d4ebc7b',
      ],
      'residuals.json': [
        7_264,
        'a04eb310fa367534fec3252b93481e47d28253695c32e50c32f1be98740f38d3',
      ],
      'schema.json': [
        2_525,
        'cfec20a1d8a22a257edbf5910b8b83a3e383bdbafd66a68555f80415ff0fca5e',
      ],
    },
  },
]);

const FROZEN_SCRIPT_SPECS = Object.freeze([
  {
    role: 'frozen-e112-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e112-camera-scene-d3d-door-linkmob.mjs',
    bytes: 162_357,
    sha256:
      'a5caf9dc84a0b306f3a20d621b065cc34e3d184740c15a07ff1f93e38f71a48a',
  },
  {
    role: 'frozen-e114-verifier',
    logicalPath: 'gayax-web/scripts/verify-quest-engine-contract.mjs',
    bytes: 253_489,
    sha256:
      'ef770473cf7780a4340368179e23f5572d3c1e483f3efe95ca2662511b0f279b',
  },
  {
    role: 'frozen-e115-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e115-runtime-camera-door-quest.mjs',
    bytes: 140_048,
    sha256:
      'fe424ccae09505c72a82485689becd6f5b9da596b32af1eaa9b5fabfe63e89da',
  },
  {
    role: 'frozen-e119-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e119-renderer-state-static.mjs',
    bytes: 137_108,
    sha256:
      'd7acc857ccaab5de502b22974c33c5936f584d6634d713ebed5b9f94a44c9c58',
  },
  {
    role: 'frozen-e125-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs',
    bytes: 193_181,
    sha256:
      '224f8838ecd35dbc551515e6505ed24fbd4368922a8cdddd30984f7f8545e861',
  },
  {
    role: 'frozen-e128-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e128-damage-hp-death-resource-static.mjs',
    bytes: 213_994,
    sha256:
      'e43adf7b8116c0826d9b4363a167021759a9f3bd8b8da97983c4c3b270d5e4f7',
  },
  {
    role: 'frozen-e130-verifier',
    logicalPath: 'gayax-web/scripts/verify-e130-input-hotkeys.mjs',
    bytes: 263_701,
    sha256:
      'd235ddfac6c4df70707a7fb27028c785337cd04b1b267b8f52a2c0f0a8f92d20',
  },
  {
    role: 'frozen-legacy-frm-parser',
    logicalPath: 'gayax-web/scripts/legacy-mysql.js',
    bytes: 8_474,
    sha256:
      '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
  },
]);

const CORE_INPUT_SPECS = Object.freeze({
  clientBin: {
    role: 'original-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    absolutePath: CLIENT_PATH,
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  vmdkDescriptor: {
    role: 'original-vmdk-descriptor',
    logicalPath:
      'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/Red Hat Linux.vmdk',
    absolutePath: path.join(VMDK_DIRECTORY, 'Red Hat Linux.vmdk'),
    bytes: 1_887,
    sha256:
      '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
  },
  vmx: {
    role: 'vmware-configuration',
    logicalPath:
      'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/Red Hat Linux.vmx',
    absolutePath: path.join(VMDK_DIRECTORY, 'Red Hat Linux.vmx'),
    bytes: 2_975,
    sha256:
      'a156fd85755e3972f5c080af60c48f990ed63992cbd25666b63d4d5e61fb4b10',
  },
  vmwareLog: {
    role: 'vmware-lifecycle-log',
    logicalPath:
      'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/vmware.log',
    absolutePath: path.join(VMDK_DIRECTORY, 'vmware.log'),
    bytes: 209_798,
    sha256:
      '7f8151d9463460412f04e833f2909125c10da790bca068b1834c5232e03646bc',
  },
  zoned: {
    role: 'original-server-zoned-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    absolutePath: ZONED_PATH,
    bytes: 3_380_823,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  charDevSql: {
    role: 'canonical-chardev-ddl',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql',
    absolutePath: path.join(
      PROJECT_ROOT,
      'imports',
      'gayax-server',
      'mysql',
      'CharDev',
      'CharDev.sql',
    ),
    bytes: 73_761,
    sha256:
      '2f8dfb4dd0c5a23b019288c0dabeda9a252ebe338b4bfd2ea6727a6945962776',
  },
  npcSpawnFrm: {
    role: 'imported-npcspawn-frm',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/NPCSpawn.frm',
    absolutePath: path.join(
      PROJECT_ROOT,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'NPCSpawn.frm',
    ),
    bytes: 9_338,
    sha256:
      '4b609854829da460ad7bf1fa75de529d2c25f6a16cad59fd5ac6a15af861a799',
  },
  npcSpawnMyd: {
    role: 'imported-npcspawn-myd',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/NPCSpawn.MYD',
    absolutePath: path.join(
      PROJECT_ROOT,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'NPCSpawn.MYD',
    ),
    bytes: 8_282_043,
    sha256:
      '5ebbcc84171595fc5bd78260a1d2c4a081bd81d7d60b8c0562f7fb56ec8402f2',
  },
  spawnGroupFrm: {
    role: 'imported-spawngroup-frm',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.frm',
    absolutePath: path.join(
      PROJECT_ROOT,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'SpawnGroup.frm',
    ),
    bytes: 9_184,
    sha256:
      '105a5835b950b7918be8c88208f86450bc3e23d046c3f6d77032d4efb34178de',
  },
  spawnGroupMyd: {
    role: 'imported-spawngroup-myd',
    logicalPath:
      'gayax-web/imports/gayax-server/mysql/NewWorld/SpawnGroup.MYD',
    absolutePath: path.join(
      PROJECT_ROOT,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'SpawnGroup.MYD',
    ),
    bytes: 1_475_174,
    sha256:
      'd2f5380256936696e06230e32092728e446af177709b658d51000e2457b27a24',
  },
  mobFrm: {
    role: 'imported-mob-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Mob.frm',
    absolutePath: path.join(
      PROJECT_ROOT,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'Mob.frm',
    ),
    bytes: 14_502,
    sha256:
      '8eb8e634750c62835097e49b10701c555ce577f6a2aaabc508002536adaf0200',
  },
  mobMyd: {
    role: 'imported-mob-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Mob.MYD',
    absolutePath: path.join(
      PROJECT_ROOT,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'Mob.MYD',
    ),
    bytes: 8_656_500,
    sha256:
      '1a56f6968f7c5a697c75244e1a8540e6748015ff53467918017759dd9e871493',
  },
});

const QST_RAW_SPECS = Object.freeze([
  {
    key: 'qst_100',
    path: '/game/newworld/zoned/qst_files/100.providing_stone_head.qst',
    name: '100.providing_stone_head.qst',
    inode: 557_060,
    bytes: 1_618,
    sha256:
      '1f04c2fb6ebfad419abfa33f3345c26af694e36b18354404b9499d77692c5bc7',
  },
  {
    key: 'qst_124',
    path: '/game/newworld/zoned/qst_files/124.ita_errand.qst',
    name: '124.ita_errand.qst',
    inode: 557_059,
    bytes: 2_150,
    sha256:
      '9c50862665e4df87c439d60f40568348f6656acc56b55b2ea9b385b4ae7e845a',
  },
  {
    key: 'qst_125',
    path: '/game/newworld/zoned/qst_files/125.mito_training.qst',
    name: '125.mito_training.qst',
    inode: 557_058,
    bytes: 1_887,
    sha256:
      '4933165c948efc2c4e89c98237fdfbcf582a9aec57d51d6f3e91230a80ccb874',
  },
  {
    key: 'qst_manual',
    path: '/game/newworld/zoned/qst_files/qsttool_manual.txt',
    name: 'qsttool_manual.txt',
    inode: 557_061,
    bytes: 7_521,
    sha256:
      'd36f84d0738a8db940f165188d55b938840a2219018e45605c7d78978b15c3bb',
  },
  {
    key: 'compilequest_make',
    path: '/game/newworld/zoned/compilequest.make',
    name: 'compilequest.make',
    inode: 197_288,
    bytes: 95,
    sha256:
      '33e12cfea42ca91d3095f1445bfa98096ae651c0118747bf8d788e08d9a0337c',
  },
]);

const NEW_WORLD_DB_RAW_SPECS = Object.freeze([
  {
    key: 'newquest_frm',
    path: '/lib/mysql/NewWorld/NewQuest.frm',
    inode: 5_488_729,
    bytes: 10_260,
    sha256:
      '5e81505e9b545ffe7772f302bb5c67082b297ba43276b80748667be70acd873b',
  },
  {
    key: 'newquest_myd',
    path: '/lib/mysql/NewWorld/NewQuest.MYD',
    inode: 5_488_731,
    bytes: 0,
    sha256:
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  },
  {
    key: 'newquest_myi',
    path: '/lib/mysql/NewWorld/NewQuest.MYI',
    inode: 5_488_730,
    bytes: 1_024,
    sha256:
      '1cd8429ccf0184f4fea09c032ed59b5671bc3f7932db3b3ca4fe5d34c7eb05ca',
  },
  {
    key: 'newqueststep_frm',
    path: '/lib/mysql/NewWorld/NewQuestStep.frm',
    inode: 5_488_732,
    bytes: 9_669,
    sha256:
      '025ec8b07e1d62e209bb150b60bc608e967c892a1adc796966316d1cb5f86e4c',
  },
  {
    key: 'newqueststep_myd',
    path: '/lib/mysql/NewWorld/NewQuestStep.MYD',
    inode: 5_488_734,
    bytes: 0,
    sha256:
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  },
  {
    key: 'newqueststep_myi',
    path: '/lib/mysql/NewWorld/NewQuestStep.MYI',
    inode: 5_488_733,
    bytes: 1_024,
    sha256:
      '27f83ae84a07c982bc975b9224618828c7068cdc9af9206331685622da623966',
  },
  {
    key: 'event_frm',
    path: '/lib/mysql/NewWorld/Event.frm',
    inode: 5_488_669,
    bytes: 9_042,
    sha256:
      '169a030cd7aa42af3b973666f4c1981c929e7cc3945c5ae770f3cc7e096c712a',
  },
  {
    key: 'event_myd',
    path: '/lib/mysql/NewWorld/Event.MYD',
    inode: 5_488_671,
    bytes: 0,
    sha256:
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  },
  {
    key: 'event_myi',
    path: '/lib/mysql/NewWorld/Event.MYI',
    inode: 5_488_670,
    bytes: 1_024,
    sha256:
      '7675fd6dfdc4244ba947d78d40885a47c8e6f09af14e2c5b75f5c1f07f418165',
  },
  {
    key: 'npcspawn_frm',
    path: '/lib/mysql/NewWorld/NPCSpawn.frm',
    inode: 5_488_726,
    bytes: 9_338,
    sha256:
      '4b609854829da460ad7bf1fa75de529d2c25f6a16cad59fd5ac6a15af861a799',
  },
  {
    key: 'npcspawn_myd',
    path: '/lib/mysql/NewWorld/NPCSpawn.MYD',
    inode: 5_488_728,
    bytes: 8_282_043,
    sha256:
      '5ebbcc84171595fc5bd78260a1d2c4a081bd81d7d60b8c0562f7fb56ec8402f2',
  },
  {
    key: 'npcspawn_myi',
    path: '/lib/mysql/NewWorld/NPCSpawn.MYI',
    inode: 5_488_727,
    bytes: 2_464_768,
    sha256:
      '82ad87097505d09eedbf9b7456d6bfde4404d5c9bfe2622ce3061dd493fbce6e',
  },
  {
    key: 'spawngroup_frm',
    path: '/lib/mysql/NewWorld/SpawnGroup.frm',
    inode: 5_488_777,
    bytes: 9_184,
    sha256:
      '105a5835b950b7918be8c88208f86450bc3e23d046c3f6d77032d4efb34178de',
  },
  {
    key: 'spawngroup_myd',
    path: '/lib/mysql/NewWorld/SpawnGroup.MYD',
    inode: 5_488_779,
    bytes: 1_475_174,
    sha256:
      'd2f5380256936696e06230e32092728e446af177709b658d51000e2457b27a24',
  },
  {
    key: 'spawngroup_myi',
    path: '/lib/mysql/NewWorld/SpawnGroup.MYI',
    inode: 5_488_778,
    bytes: 992_256,
    sha256:
      '2d5dc949b1a2975dfd923f2284e5ae3b2fb814542e4b67f823a73f4e8b179359',
  },
]);

const CHARDEV_DB_RAW_SPECS = Object.freeze([
  {
    key: 'icharquest_frm',
    path: '/lib/mysql/CharDev/ICharQuest.frm',
    inode: 1_835_054,
    bytes: 9_324,
    sha256:
      '1a9f6f148f3b35d75de0b0a478889265ffb1719b886366a2b7314b3ca878e585',
  },
  {
    key: 'icharquest_myd',
    path: '/lib/mysql/CharDev/ICharQuest.MYD',
    inode: 1_835_227,
    bytes: 628,
    sha256:
      '11144cfad8cb2e77b7998de2044dd077652d6dab5b10960cdf4e8fbbdf59bde3',
  },
  {
    key: 'icharquest_myi',
    path: '/lib/mysql/CharDev/ICharQuest.MYI',
    inode: 1_835_226,
    bytes: 2_048,
    sha256:
      'dbfc321b384632357fb26551ade141d8529256a0dd9dd3f6372a5d347134eb80',
  },
]);

const ANCHOR_ADDRESS_KEYS = Object.freeze([
  'address',
  'site',
  'callSite',
  'pushAddress',
  'storeAddress',
  'readAddress',
  'writeAddress',
  'factoryAddress',
  'cstringAddress',
]);

function collectContractAnchors(document) {
  const rawAnchors = [];
  const entryAnchors = [];
  function walk(value, pointer) {
    if (Array.isArray(value)) {
      value.forEach((entry, index) => walk(entry, `${pointer}[${index}]`));
      return;
    }
    if (!value || typeof value !== 'object') return;
    const addressKey = ANCHOR_ADDRESS_KEYS.find(
      (key) => typeof value[key] === 'string',
    );
    if (
      addressKey
      && typeof value.bytes === 'string'
      && value.bytes.length > 0
      && value.bytes.length % 2 === 0
      && /^[0-9a-f]+$/iu.test(value.bytes)
    ) {
      rawAnchors.push({
        pointer: `${pointer}.${addressKey}`,
        address: parseAddress(value[addressKey]),
        bytes: value.bytes.toLowerCase(),
      });
    }
    if (
      typeof value.address === 'string'
      && typeof value.entryFirst16Hex === 'string'
    ) {
      entryAnchors.push({
        pointer: `${pointer}.entryFirst16Hex`,
        address: parseAddress(value.address),
        entryFirst16Hex: value.entryFirst16Hex.toLowerCase(),
        spanBytes:
          typeof value.bytes === 'number' && Number.isInteger(value.bytes)
            ? value.bytes
            : null,
        spanSha256:
          typeof value.spanSha256 === 'string' ? value.spanSha256 : null,
      });
    }
    for (const [key, child] of Object.entries(value)) {
      walk(child, `${pointer}.${key}`);
    }
  }
  walk(document, '');
  return { rawAnchors, entryAnchors };
}

function scanExecutablePattern(elf, patternHex) {
  const pattern = Buffer.from(patternHex, 'hex');
  const matches = [];
  for (const section of elf.execSections) {
    const bytes = elf.buffer.subarray(
      section.fileOffset,
      section.fileOffset + section.size,
    );
    let from = 0;
    while ((from = bytes.indexOf(pattern, from)) !== -1) {
      matches.push({
        elf: elf.id,
        section: section.name,
        address: (section.address + from) >>> 0,
        bytes: patternHex.toLowerCase(),
      });
      from += 1;
    }
  }
  return matches;
}

function scanAllPattern(buffer, patternHex) {
  const pattern = Buffer.from(patternHex, 'hex');
  const matches = [];
  let from = 0;
  while ((from = buffer.indexOf(pattern, from)) !== -1) {
    matches.push(from);
    from += 1;
  }
  return matches;
}

function directCallTarget(clientPe, clientBuffer, site) {
  const instruction = clientPe.readVirtual(site, 5);
  if (instruction[0] !== 0xe8) {
    throw new Error(`Expected CALL at ${hex(site)}, found ${instruction.toString('hex')}`);
  }
  return (site + 5 + instruction.readInt32LE(1)) >>> 0;
}

function directCallTargetElf(zonedElf, site) {
  const instruction = zonedElf.readVirtual(site, 5);
  if (instruction[0] !== 0xe8) {
    throw new Error(`Expected CALL at ${hex(site)}, found ${instruction.toString('hex')}`);
  }
  return (site + 5 + instruction.readInt32LE(1)) >>> 0;
}

function scanClientTextCallers(clientBuffer, clientPe, targetAddress) {
  const text = clientPe.textSection;
  const bytes = clientBuffer.subarray(
    text.rawOffset,
    text.rawOffset + text.rawSize,
  );
  const callers = [];
  for (let index = 0; index + 5 <= bytes.length; index += 1) {
    if (bytes[index] !== 0xe8) continue;
    const site = (clientPe.imageBase + text.virtualAddress + index) >>> 0;
    const target = (site + 5 + bytes.readInt32LE(index + 1)) >>> 0;
    if (target === targetAddress) callers.push(site);
  }
  return callers;
}

function collectU16TextHits(clientBuffer, clientPe, value) {
  const text = clientPe.textSection;
  const bytes = clientBuffer.subarray(
    text.rawOffset,
    text.rawOffset + text.rawSize,
  );
  const needle = Buffer.alloc(2);
  needle.writeUInt16LE(value, 0);
  return scanAllPattern(bytes, needle.toString('hex')).map(
    (offset) => (
      clientPe.imageBase + text.virtualAddress + offset
    ) >>> 0,
  );
}

function readLocalImport(spec) {
  const buffer = fs.readFileSync(spec.absolutePath);
  return {
    ...spec,
    buffer,
    actualBytes: buffer.length,
    actualSha256: sha256(buffer),
  };
}

function runMain() {
  const modeArgument = assertSupportedArguments(process.argv.slice(2));
  const writeMode = modeArgument === '--write';
  const outputDirectory = process.env.GAYAX_E149_OUTPUT_DIR
    ? path.resolve(process.env.GAYAX_E149_OUTPUT_DIR)
    : DEFAULT_OUTPUT_DIRECTORY;

  const assertions = [];
  const assertionIds = new Set();
  function check(category, id, condition, detail = '') {
    if (assertionIds.has(id)) {
      throw new Error(`duplicate assertion id: ${id}`);
    }
    assertionIds.add(id);
    const passed = Boolean(condition);
    assertions.push({
      id,
      category,
      pass: passed,
      detail: String(detail),
    });
    if (!passed) {
      throw new Error(`${id}: ${detail}`);
    }
  }
  function assertEqual(category, id, actual, expected) {
    check(
      category,
      id,
      Object.is(actual, expected),
      `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
    );
  }
  function assertJsonEqual(category, id, actual, expected) {
    const actualText = canonicalJson(actual);
    const expectedText = canonicalJson(expected);
    check(
      category,
      id,
      actualText === expectedText,
      `${actualText} == ${expectedText}`,
    );
  }

  const initialShape = inspectOutputDirectory(outputDirectory);
  rejectUnsafeOutputShape(initialShape, outputDirectory);
  if (!writeMode && (
    !initialShape.exists
    || initialShape.missingExpectedEntries.length > 0
  )) {
    throw new Error(
      JSON.stringify(
        {
          code: 'E149_READBACK_INCOMPLETE',
          outputDirectory,
          missing: initialShape.missingExpectedEntries,
        },
        null,
        2,
      ),
    );
  }

  const loadedInputs = {};
  for (const [key, spec] of Object.entries(CORE_INPUT_SPECS)) {
    const stat = fs.lstatSync(spec.absolutePath);
    check(
      'input',
      `input_regular_${key}`,
      stat.isFile() && !stat.isSymbolicLink(),
      spec.logicalPath,
    );
    const buffer = fs.readFileSync(spec.absolutePath);
    assertEqual('input', `input_bytes_${key}`, buffer.length, spec.bytes);
    assertEqual('input', `input_sha256_${key}`, sha256(buffer), spec.sha256);
    loadedInputs[key] = {
      ...spec,
      buffer,
      loadedBytes: buffer.length,
      loadedSha256: sha256(buffer),
    };
  }

  const frozenScripts = [];
  for (const spec of FROZEN_SCRIPT_SPECS) {
    const absolutePath = path.join(REPO_ROOT, spec.logicalPath);
    const stat = fs.lstatSync(absolutePath);
    check(
      'frozen-script',
      `frozen_script_regular_${path.basename(spec.logicalPath)}`,
      stat.isFile() && !stat.isSymbolicLink(),
      spec.logicalPath,
    );
    const buffer = fs.readFileSync(absolutePath);
    const text = buffer.toString('utf8');
    assertEqual(
      'frozen-script',
      `frozen_script_bytes_${path.basename(spec.logicalPath)}`,
      buffer.length,
      spec.bytes,
    );
    assertEqual(
      'frozen-script',
      `frozen_script_sha_${path.basename(spec.logicalPath)}`,
      sha256(buffer),
      spec.sha256,
    );
    frozenScripts.push({
      role: spec.role,
      path: spec.logicalPath,
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    });
  }
  assertEqual('frozen-script', 'frozen_script_count', frozenScripts.length, 8);

  const upstreamFiles = [];
  for (const directorySpec of FROZEN_OUTPUT_SPECS) {
    const absoluteDirectory = path.join(REPO_ROOT, directorySpec.directory);
    const directoryStat = fs.lstatSync(absoluteDirectory);
    check(
      'upstream',
      `upstream_directory_${path.basename(directorySpec.directory)}`,
      directoryStat.isDirectory() && !directoryStat.isSymbolicLink(),
      directorySpec.directory,
    );
    const expectedNames = Object.keys(directorySpec.files).sort();
    const actualEntries = fs
      .readdirSync(absoluteDirectory, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name));
    assertJsonEqual(
      'upstream',
      `upstream_exact_set_${path.basename(directorySpec.directory)}`,
      actualEntries.map((entry) => entry.name),
      expectedNames,
    );
    for (const fileName of expectedNames) {
      const [expectedBytes, expectedSha] = directorySpec.files[fileName];
      const absolutePath = path.join(absoluteDirectory, fileName);
      const entry = actualEntries.find((candidate) => candidate.name === fileName);
      check(
        'upstream',
        `upstream_regular_${path.basename(directorySpec.directory)}_${fileName}`,
        entry?.isFile() && !entry.isSymbolicLink(),
        fileName,
      );
      const buffer = fs.readFileSync(absolutePath);
      const logicalPath = `${directorySpec.directory}/${fileName}`;
      assertEqual(
        'upstream',
        `upstream_bytes_${path.basename(directorySpec.directory)}_${fileName}`,
        buffer.length,
        expectedBytes,
      );
      assertEqual(
        'upstream',
        `upstream_sha_${path.basename(directorySpec.directory)}_${fileName}`,
        sha256(buffer),
        expectedSha,
      );
      upstreamFiles.push({
        path: logicalPath,
        bytes: buffer.length,
        lines: lineCount(buffer.toString('utf8')),
        sha256: sha256(buffer),
      });
    }
  }
  assertEqual('upstream', 'upstream_directory_count', FROZEN_OUTPUT_SPECS.length, 7);
  assertEqual('upstream', 'upstream_file_count', upstreamFiles.length, 37);
  const upstreamByPath = Object.fromEntries(
    upstreamFiles.map((entry) => [entry.path, entry]),
  );

  function readUpstreamJson(relativePath) {
    const absolutePath = path.join(REPO_ROOT, relativePath);
    return JSON.parse(fs.readFileSync(absolutePath, 'utf8'));
  }

  const e112Camera = readUpstreamJson(
    'gayax-web/output/reverse-e112-camera-door-linkmob/camera-scene-d3d-contract.json',
  );
  const e112Door = readUpstreamJson(
    'gayax-web/output/reverse-e112-camera-door-linkmob/door-linkmob-data-contract.json',
  );
  const e112Evidence = readUpstreamJson(
    'gayax-web/output/reverse-e112-camera-door-linkmob/evidence.json',
  );
  const e114Contract = readUpstreamJson(
    'gayax-web/output/reverse-e114-quest-engine/quest-engine-contract.json',
  );
  const e114InputReward = readUpstreamJson(
    'gayax-web/output/reverse-e114-quest-engine/input-reward-contract.json',
  );
  const e114Manifest = readUpstreamJson(
    'gayax-web/output/reverse-e114-quest-engine/manifest.json',
  );
  const e115Evidence = readUpstreamJson(
    'gayax-web/output/reverse-e115-runtime-camera-door-quest/evidence.json',
  );
  const e115Replay = readUpstreamJson(
    'gayax-web/output/reverse-e115-runtime-camera-door-quest/replay-contract.json',
  );
  const e115RuntimeEvidence = readUpstreamJson(
    'gayax-web/output/reverse-e115-runtime-camera-door-quest/runtime-evidence.json',
  );
  const e119Residuals = readUpstreamJson(
    'gayax-web/output/reverse-e119-renderer-state-static/residual-resolution.json',
  );
  const e119D3d = readUpstreamJson(
    'gayax-web/output/reverse-e119-renderer-state-static/d3d-state-contract.json',
  );

  assertJsonEqual('upstream-summary', 'e112_assertions_all_pass', {
    total: e112Evidence.summary.total,
    passed: e112Evidence.summary.passed,
    failed: e112Evidence.summary.failed,
  }, { total: 1720, passed: 1720, failed: 0 });
  assertJsonEqual('upstream-summary', 'e114_assertions_all_pass', {
    total: e114Manifest.assertions.summary.total,
    passed: e114Manifest.assertions.summary.passed,
    failed: e114Manifest.assertions.summary.failed,
  }, { total: 2225, passed: 2225, failed: 0 });
  assertJsonEqual(
    'upstream-summary',
    'e119_runtime_residuals_closed_exact',
    e119Residuals.dispositionSummary.runtimeResidualsClosed,
    [],
  );
  assertJsonEqual(
    'upstream-summary',
    'e115_runtime_replay_flags',
    {
      blocked: e115RuntimeEvidence.runtimeBlocker.runtimeReplayBlocked,
      executed: e115RuntimeEvidence.runtimeBlocker.runtimeReplayExecuted,
      inferred: e115RuntimeEvidence.runtimeBlocker.liveBehaviorInferred,
      replayExecuted: e115Replay.execution.runtimeReplayExecuted,
    },
    {
      blocked: true,
      executed: false,
      inferred: false,
      replayExecuted: false,
    },
  );

  const rawDisk = new RawVmdkDisk(VMDK_DIRECTORY);
  let rawExtraction;
  try {
    assertEqual(
      'vmdk',
      'descriptor_name',
      rawDisk.descriptorName,
      'Red Hat Linux.vmdk',
    );
    assertEqual(
      'vmdk',
      'descriptor_bytes',
      rawDisk.descriptorBuffer.length,
      1_887,
    );
    assertEqual(
      'vmdk',
      'descriptor_sha256',
      sha256(rawDisk.descriptorBuffer),
      loadedInputs.vmdkDescriptor.sha256,
    );
    assertEqual('vmdk', 'sparse_extent_count', rawDisk.extents.length, 32);
    const partitions = readPartitions(rawDisk);
    assertJsonEqual('vmdk', 'partitions_exact', partitions, [
      { index: 1, type: 131, startLba: 63, sectors: 96_327 },
      { index: 2, type: 131, startLba: 96_390, sectors: 163_846_935 },
      {
        index: 3,
        type: 131,
        startLba: 163_943_325,
        sectors: 163_846_935,
      },
      {
        index: 4,
        type: 15,
        startLba: 327_790_260,
        sectors: 511_059_780,
      },
    ]);
    const gamePartition = partitions.find(
      (partition) => partition.startLba === 96_390,
    );
    const libPartition = partitions.find(
      (partition) => partition.startLba === 163_943_325,
    );
    const gameFs = new RawExt3(rawDisk, gamePartition);
    const libFs = new RawExt3(rawDisk, libPartition);
    const expectedFs = {
      type: 'ext2/ext3',
      blockSize: 4_096,
      inodeSize: 128,
      inodesCount: 10_256_384,
      blocksCount: 20_480_866,
    };
    assertJsonEqual(
      'vmdk',
      'game_filesystem_exact',
      gameFs.metadata().filesystem,
      expectedFs,
    );
    assertJsonEqual(
      'vmdk',
      'lib_filesystem_exact',
      libFs.metadata().filesystem,
      expectedFs,
    );
    assertEqual(
      'vmdk',
      'zoned_inode',
      gameFs.resolve('/game/newworld/zoned/zoned'),
      196_922,
    );
    const zonedFromVmdk = gameFs.readFile('/game/newworld/zoned/zoned');
    assertEqual('vmdk', 'zoned_vmdk_bytes', zonedFromVmdk.length, 3_380_823);
    assertEqual(
      'vmdk',
      'zoned_vmdk_sha256',
      sha256(zonedFromVmdk),
      loadedInputs.zoned.sha256,
    );

    const qstDirectoryRows = directoryRows(
      gameFs,
      '/game/newworld/zoned/qst_files',
    );
    assertJsonEqual(
      'vmdk',
      'qst_directory_exact_files',
      qstDirectoryRows.map((entry) => entry.name),
      QST_RAW_SPECS.filter((entry) => entry.name.endsWith('.qst'))
        .concat([QST_RAW_SPECS.find((entry) => entry.key === 'qst_manual')])
        .map((entry) => entry.name)
        .sort((left, right) => left.localeCompare(right)),
    );
    assertEqual(
      'vmdk',
      'qst_directory_exact_count',
      qstDirectoryRows.length,
      4,
    );

    const rawGameFiles = {};
    for (const spec of QST_RAW_SPECS) {
      const inode = gameFs.resolve(spec.path);
      const buffer = gameFs.readInodeData(inode);
      assertEqual('vmdk', `raw_inode_${spec.key}`, inode, spec.inode);
      assertEqual('vmdk', `raw_bytes_${spec.key}`, buffer.length, spec.bytes);
      assertEqual('vmdk', `raw_sha_${spec.key}`, sha256(buffer), spec.sha256);
      rawGameFiles[spec.key] = {
        path: spec.path,
        name: spec.name,
        inode,
        buffer,
        bytes: buffer.length,
        sha256: sha256(buffer),
      };
      if (spec.path.startsWith('/game/newworld/zoned/qst_files/')) {
        const directoryEntry = qstDirectoryRows.find(
          (entry) => entry.name === spec.name,
        );
        assertEqual(
          'vmdk',
          `qst_directory_inode_${spec.key}`,
          directoryEntry?.inode,
          spec.inode,
        );
      }
    }
    for (const missingPath of [
      '/game/newworld/zoned/compilequest.c',
      '/game/newworld/zoned/qsttool',
      '/game/newworld/zoned/qst_files/qsttool',
    ]) {
      assertEqual(
        'vmdk',
        `compiler_path_absent_${missingPath.split('/').pop()}_${missingPath.includes('qst_files') ? 'qstdir' : 'zoned'}`,
        gameFs.hasPath(missingPath),
        false,
      );
    }

    const rawDbFiles = {};
    for (const spec of [
      ...NEW_WORLD_DB_RAW_SPECS,
      ...CHARDEV_DB_RAW_SPECS,
    ]) {
      const inode = libFs.resolve(spec.path);
      const buffer = libFs.readInodeData(inode);
      assertEqual('vmdk', `raw_inode_${spec.key}`, inode, spec.inode);
      assertEqual('vmdk', `raw_bytes_${spec.key}`, buffer.length, spec.bytes);
      assertEqual('vmdk', `raw_sha_${spec.key}`, sha256(buffer), spec.sha256);
      rawDbFiles[spec.key] = {
        path: spec.path,
        inode,
        buffer,
        bytes: buffer.length,
        sha256: sha256(buffer),
      };
    }

    const newWorldExtraction = {
      files: Object.fromEntries(
        NEW_WORLD_DB_RAW_SPECS.map((spec) => [
          spec.key,
          rawDbFiles[spec.key],
        ]),
      ),
    };
    const charDevExtraction = {
      files: Object.fromEntries(
        CHARDEV_DB_RAW_SPECS.map((spec) => [
          spec.key,
          rawDbFiles[spec.key],
        ]),
      ),
    };

    assertEqual(
      'vmdk',
      'raw_local_npcspawn_frm_equal',
      rawDbFiles.npcspawn_frm.buffer.equals(loadedInputs.npcSpawnFrm.buffer),
      true,
    );
    assertEqual(
      'vmdk',
      'raw_local_npcspawn_myd_equal',
      rawDbFiles.npcspawn_myd.buffer.equals(loadedInputs.npcSpawnMyd.buffer),
      true,
    );
    assertEqual(
      'vmdk',
      'raw_local_spawngroup_frm_equal',
      rawDbFiles.spawngroup_frm.buffer.equals(loadedInputs.spawnGroupFrm.buffer),
      true,
    );
    assertEqual(
      'vmdk',
      'raw_local_spawngroup_myd_equal',
      rawDbFiles.spawngroup_myd.buffer.equals(loadedInputs.spawnGroupMyd.buffer),
      true,
    );

    rawExtraction = {
      descriptor: {
        name: rawDisk.descriptorName,
        bytes: rawDisk.descriptorBuffer.length,
        sha256: sha256(rawDisk.descriptorBuffer),
        extents: rawDisk.extents.length,
      },
      partitions,
      gameFilesystem: gameFs.metadata(),
      libFilesystem: libFs.metadata(),
      qstDirectoryRows,
      gameFiles: rawGameFiles,
      dbFiles: rawDbFiles,
      newWorldExtraction,
      charDevExtraction,
    };
  } finally {
    rawDisk.close();
  }

  const clientBuffer = loadedInputs.clientBin.buffer;
  const zonedBuffer = loadedInputs.zoned.buffer;
  const clientPe = parsePe32(clientBuffer);
  const zonedElf = parseElf32(zonedBuffer, 'zoned');
  assertJsonEqual(
    'binary',
    'client_pe_sections_exact',
    clientPe.sections,
    [
      {
        name: '.text',
        virtualSize: 0x0026_c962,
        virtualAddress: 0x0000_1000,
        rawSize: 0x0026_d000,
        rawOffset: 0x0000_1000,
      },
      {
        name: '.rdata',
        virtualSize: 0x0018_0e82,
        virtualAddress: 0x0026_e000,
        rawSize: 0x0018_1000,
        rawOffset: 0x0026_e000,
      },
      {
        name: '.data',
        virtualSize: 0x000d_4914,
        virtualAddress: 0x003e_f000,
        rawSize: 0x0002_6000,
        rawOffset: 0x003e_f000,
      },
      {
        name: '.data1',
        virtualSize: 0x0000_0920,
        virtualAddress: 0x004c_4000,
        rawSize: 0x0000_1000,
        rawOffset: 0x0041_5000,
      },
      {
        name: '.rsrc',
        virtualSize: 0x0000_cf78,
        virtualAddress: 0x004c_5000,
        rawSize: 0x0000_d000,
        rawOffset: 0x0041_6000,
      },
    ],
  );
  assertEqual('binary', 'client_pe_image_base', clientPe.imageBase, 0x0040_0000);
  assertEqual('binary', 'zoned_elf_phnum', zonedElf.programHeaderCount, 6);
  assertEqual('binary', 'zoned_elf_shnum', zonedElf.sectionHeaderCount, 29);
  assertEqual('binary', 'zoned_text_address', zonedElf.textSection.address, 0x0804_a250);
  assertEqual('binary', 'zoned_text_offset', zonedElf.textSection.fileOffset, 0x2250);
  assertEqual('binary', 'zoned_text_size', zonedElf.textSection.size, 1_004_384);

  function readAddressBytes(address, size) {
    return address >= 0x0800_0000
      ? zonedElf.readVirtual(address, size)
      : clientPe.readVirtual(address, size);
  }

  function readClientSpan(label, address, size, expectedSha256) {
    const buffer = clientPe.readVirtual(address, size);
    assertEqual('binary', `${label}_bytes`, buffer.length, size);
    assertEqual('binary', `${label}_sha256`, sha256(buffer), expectedSha256);
    return buffer;
  }

  function verifyContractAnchors(label, contract, expected) {
    const collected = collectContractAnchors(contract);
    assertEqual(
      'anchors',
      `${label}_raw_count`,
      collected.rawAnchors.length,
      expected.rawCount,
    );
    assertEqual(
      'anchors',
      `${label}_entry_count`,
      collected.entryAnchors.length,
      expected.entryCount,
    );
    let rawMatched = 0;
    for (const [index, anchor] of collected.rawAnchors.entries()) {
      const expectedBytes = Buffer.from(anchor.bytes, 'hex');
      const actual = readAddressBytes(anchor.address, expectedBytes.length);
      assertEqual(
        'anchors',
        `${label}_raw_${index}_${anchor.address.toString(16)}`,
        actual.toString('hex'),
        anchor.bytes,
      );
      rawMatched += 1;
    }
    let entryMatched = 0;
    let spanMatched = 0;
    let spanTotal = 0;
    for (const [index, anchor] of collected.entryAnchors.entries()) {
      const expectedEntry = Buffer.from(anchor.entryFirst16Hex, 'hex');
      const actual = readAddressBytes(anchor.address, expectedEntry.length);
      assertEqual(
        'anchors',
        `${label}_entry_${index}_${anchor.address.toString(16)}`,
        actual.toString('hex'),
        anchor.entryFirst16Hex,
      );
      entryMatched += 1;
      if (anchor.spanBytes !== null && anchor.spanSha256 !== null) {
        spanTotal += 1;
        const span = readAddressBytes(anchor.address, anchor.spanBytes);
        assertEqual(
          'anchors',
          `${label}_span_${index}_${anchor.address.toString(16)}`,
          sha256(span),
          anchor.spanSha256,
        );
        spanMatched += 1;
      }
    }
    return {
      rawTotal: collected.rawAnchors.length,
      rawMatched,
      entryTotal: collected.entryAnchors.length,
      entryMatched,
      spanTotal,
      spanMatched,
    };
  }

  const cameraAnchorSummary = verifyContractAnchors(
    'e112_camera',
    e112Camera,
    { rawCount: 249, entryCount: 44 },
  );
  const doorAnchorSummary = verifyContractAnchors(
    'e112_door',
    e112Door,
    { rawCount: 72, entryCount: 24 },
  );

  const niSortCtor = readClientSpan(
    'nisort_adjust_ctor',
    0x0049_1460,
    308,
    '15852223f69c0d5339547554b6e6231aa8c92108a25709845be20a1e9d6d8e5f',
  );
  const niSortTraverse = readClientSpan(
    'nisort_adjust_traverse',
    0x005b_1480,
    268,
    '5658bd0fb1db57875beddcecdb96d529b4cbd8140dd67014b3cc48cb40e6fc96',
  );
  const sorterCtor = readClientSpan(
    'camera_sorter_ctor',
    0x005c_cac0,
    58,
    '8d2c50439ced4e102102ac43cd266dc74716ae441a328ee1ef8b579690be9cf8',
  );
  const sorterSort = readClientSpan(
    'camera_sorter_sort',
    0x005c_cba0,
    510,
    '3c1a25f6b6bb228c8e09cde2d0c2fcb6682ebc2e92568cbe979e47db0cc0e06c',
  );
  const finalComparator = readClientSpan(
    'camera_final_comparator',
    0x005c_d110,
    327,
    '09dd70bfb0563d07f4809bc9034155ea02532ce09d96b3d318426f46b4baa3c0',
  );
  assertEqual(
    'camera',
    'nisort_ctor_zero_flag_anchor',
    clientPe.readVirtual(0x0049_1493, 10).toString('hex'),
    'c7870401000000000000',
  );
  assertEqual(
    'camera',
    'nisort_ctor_one_flag_anchor',
    clientPe.readVirtual(0x0049_14a9, 10).toString('hex'),
    'c7870401000001000000',
  );
  check(
    'camera',
    'camera_spans_nonempty',
    [niSortCtor, niSortTraverse, sorterCtor, sorterSort, finalComparator]
      .every((buffer) => buffer.length > 0),
    'NiSort and sorter spans read from original client PE',
  );

  const lightingMaterial = readClientSpan(
    'd3d_lighting_material_613f70',
    0x0061_3f70,
    677,
    '6af58c17fd7857670bd23035c45fcccbb6bdd6d4ecbe9fbf1f543b6d412ccbb0',
  );
  const d3dPushSites = [];
  const d3dC8Calls = [];
  const d3dDirectCalls = [];
  for (let index = 0; index <= lightingMaterial.length - 6; index += 1) {
    const site = 0x0061_3f70 + index;
    if (lightingMaterial[index] === 0x68) {
      const ordinal = lightingMaterial.readUInt32LE(index + 1);
      if ([0x89, 0x91, 0x93, 0x94].includes(ordinal)) {
        d3dPushSites.push({
          ordinal: hex(ordinal, 2),
          site: hex(site),
          instructionHex: lightingMaterial
            .subarray(index, index + 5)
            .toString('hex'),
        });
      }
    }
    if (
      lightingMaterial[index] === 0xff
      && [0x90, 0x91, 0x92].includes(lightingMaterial[index + 1])
      && lightingMaterial.readUInt32LE(index + 2) === 0xc8
    ) {
      d3dC8Calls.push({
        site: hex(site),
        instructionHex: lightingMaterial
          .subarray(index, index + 6)
          .toString('hex'),
      });
    }
    if (lightingMaterial[index] === 0xe8) {
      d3dDirectCalls.push({
        site: hex(site),
        target: hex(
          (site + 5 + lightingMaterial.readInt32LE(index + 1)) >>> 0,
        ),
      });
    }
  }
  assertJsonEqual(
    'd3d',
    'lighting_push_sites_exact',
    d3dPushSites.map((entry) => [entry.ordinal, entry.site]),
    [
      ['0x89', '0x613fb6'],
      ['0x94', '0x614014'],
      ['0x94', '0x614060'],
      ['0x93', '0x61408f'],
      ['0x91', '0x6140c2'],
      ['0x94', '0x6140f6'],
      ['0x93', '0x614122'],
      ['0x91', '0x614135'],
      ['0x94', '0x614156'],
      ['0x93', '0x614179'],
      ['0x91', '0x61419c'],
      ['0x89', '0x6141bc'],
      ['0x89', '0x614201'],
    ],
  );
  assertJsonEqual(
    'd3d',
    'lighting_c8_call_sites_exact',
    d3dC8Calls.map((entry) => entry.site),
    [
      '0x613fbe',
      '0x61401c',
      '0x614068',
      '0x614097',
      '0x6140ca',
      '0x6140fe',
      '0x61412a',
      '0x61415e',
      '0x614181',
      '0x6141a4',
    ],
  );
  assertJsonEqual(
    'd3d',
    'lighting_direct_calls_exact',
    d3dDirectCalls,
    [
      { site: '0x614085', target: '0x6077d0' },
      { site: '0x6140b8', target: '0x6077d0' },
      { site: '0x6140ec', target: '0x6077d0' },
      { site: '0x614119', target: '0x6077d0' },
      { site: '0x61413a', target: '0x60f810' },
      { site: '0x6141c1', target: '0x60f810' },
      { site: '0x6141e2', target: '0x614360' },
      { site: '0x614206', target: '0x60f810' },
    ],
  );
  assertJsonEqual(
    'd3d',
    'lighting_ordinal_histogram',
    d3dPushSites.reduce((counts, entry) => {
      counts[entry.ordinal] = (counts[entry.ordinal] ?? 0) + 1;
      return counts;
    }, {}),
    { '0x89': 3, '0x91': 3, '0x93': 3, '0x94': 4 },
  );

  const raw97Hits = scanExecutablePattern(zonedElf, '6897000000');
  // Raw ordinal 0x97 is a client PE ordinal; scan client .text separately.
  const clientTextBytes = clientBuffer.subarray(
    clientPe.textSection.rawOffset,
    clientPe.textSection.rawOffset + clientPe.textSection.rawSize,
  );
  const raw97ClientOffsets = scanAllPattern(clientTextBytes, '6897000000');
  const raw97ClientSites = raw97ClientOffsets.map(
    (offset) => (
      clientPe.imageBase + clientPe.textSection.virtualAddress + offset
    ) >>> 0,
  );
  assertJsonEqual(
    'd3d',
    'raw97_client_text_sites_exact',
    raw97ClientSites.map((site) => hex(site)),
    [
      '0x457fc7',
      '0x457fe4',
      '0x606e21',
      '0x607c49',
      '0x608504',
      '0x60857c',
      '0x608a27',
      '0x608eea',
    ],
  );
  assertEqual('d3d', 'raw97_zoned_matches_should_be_zero', raw97Hits.length, 0);
  const raw97Writes = [
    { site: 0x0060_8504, bytes: '6897000000' },
    { site: 0x0060_857c, bytes: '6897000000' },
    { site: 0x0060_8a27, bytes: '6897000000' },
    { site: 0x0060_8eea, bytes: '6897000000' },
  ];
  const raw97Calls = [
    { site: 0x0060_850c, bytes: 'ff90c8000000' },
    { site: 0x0060_8584, bytes: 'ff90c8000000' },
    { site: 0x0060_8a2f, bytes: 'ff92c8000000' },
    { site: 0x0060_8ef2, bytes: 'ff90c8000000' },
  ];
  for (const entry of raw97Writes) {
    assertEqual(
      'd3d',
      `raw97_write_${entry.site.toString(16)}`,
      clientPe.readVirtual(entry.site, 5).toString('hex'),
      entry.bytes,
    );
  }
  for (const entry of raw97Calls) {
    assertEqual(
      'd3d',
      `raw97_call_${entry.site.toString(16)}`,
      clientPe.readVirtual(entry.site, 6).toString('hex'),
      entry.bytes,
    );
  }
  assertEqual(
    'd3d',
    'raw97_named_alias_null',
    e119D3d.numericOnlyPolicy.rawOrdinal151.namedEnumAlias,
    null,
  );
  assertEqual(
    'd3d',
    'raw97_shadow_field',
    e119D3d.numericOnlyPolicy.rawOrdinal151.shadowField,
    'stateOwner+0x6a4',
  );

  const doorFunctions = Object.values(e112Door.doorState.functions);
  assertEqual('door', 'door_function_count', doorFunctions.length, 5);
  for (const fn of doorFunctions) {
    const address = parseAddress(fn.address);
    const span = zonedElf.readVirtual(address, fn.bytes);
    assertEqual(
      'door',
      `door_function_sha_${fn.symbol}`,
      sha256(span),
      fn.spanSha256,
    );
    assertEqual(
      'door',
      `door_function_entry_${fn.symbol}`,
      span.subarray(0, 16).toString('hex'),
      fn.entryFirst16Hex,
    );
  }
  assertJsonEqual(
    'door',
    'state170_write200_census',
    scanExecutablePattern(zonedElf, 'c7807001000000020000')
      .map((match) => hex(match.address)),
    ['0x80f9feb'],
  );
  assertJsonEqual(
    'door',
    'state170_write100_census',
    scanExecutablePattern(zonedElf, 'c7807001000000010000')
      .map((match) => hex(match.address)),
    ['0x806216a', '0x80fa00f'],
  );
  assertJsonEqual(
    'door',
    'door_category11_census',
    scanExecutablePattern(zonedElf, '668378060b')
      .map((match) => hex(match.address)),
    ['0x80f9fd2'],
  );
  const attackableFunction = zonedElf.readVirtual(0x080b_ae60, 243);
  const attackableCensus = {};
  for (const [category, pattern] of [
    [1, '6683780601'],
    [5, '6683780605'],
    [6, '6683780606'],
    [10, '668378060a'],
    [12, '668378060c'],
  ]) {
    attackableCensus[category] = scanAllPattern(
      attackableFunction,
      pattern,
    ).map((offset) => hex(0x080b_ae60 + offset));
  }
  assertJsonEqual('door', 'attackable_categories_exact', attackableCensus, {
    1: ['0x80bae8b'],
    5: ['0x80bae95'],
    6: ['0x80bae9f'],
    10: ['0x80baea9'],
    12: ['0x80baeb3', '0x80baed7'],
  });
  // Expected numeric 10 address is checked by direct bytes as well as census.
  assertEqual(
    'door',
    'attackable_category10_direct',
    zonedElf.readVirtual(0x080b_aea9, 5).toString('hex'),
    '668378060a',
  );

  const producerSpan = readClientSpan(
    'client_door_producer_8002',
    0x0045_02c0,
    113,
    '052305063f8757fccbf3cedc1297c45c8f19b851c47f112e968d29d6d61f808a',
  );
  const producerCallers = scanClientTextCallers(
    clientBuffer,
    clientPe,
    0x0045_02c0,
  );
  assertJsonEqual(
    'door',
    'client_8002_direct_callers_exact',
    producerCallers.map((site) => hex(site)),
    ['0x47c7b7', '0x480da1', '0x480dcc', '0x482632'],
  );
  const opcode8002Hits = collectU16TextHits(
    clientBuffer,
    clientPe,
    0x8002,
  );
  assertJsonEqual(
    'door',
    'client_8002_u16_text_hits_exact',
    opcode8002Hits.map((address) => hex(address)),
    [
      '0x450306',
      '0x469f23',
      '0x49b6ae',
      '0x49b6b7',
      '0x49b73c',
      '0x49bb2a',
      '0x49bb36',
      '0x49bb44',
      '0x49bb54',
      '0x49bb60',
      '0x49bb6e',
      '0x50a41b',
      '0x50a558',
      '0x55506a',
      '0x593346',
      '0x593af0',
      '0x5b85d7',
      '0x5bcb3a',
      '0x5bcb4b',
      '0x5c8f24',
      '0x5e910a',
      '0x5e91da',
      '0x64b551',
    ],
  );
  assertEqual(
    'door',
    'client_8002_u32_hits_exact',
    scanAllPattern(clientTextBytes, '02008000').length,
    0,
  );
  assertEqual(
    'door',
    'client_8002_builder_instruction',
    clientPe.readVirtual(0x0045_0301, 7).toString('hex'),
    '66c74424080280',
  );
  assertEqual(
    'door',
    'producer_guard_gt100',
    clientPe.readVirtual(0x0045_02c6, 6).toString('hex'),
    '837e34647e5e',
  );
  check(
    'door',
    'producer_span_present',
    producerSpan.length === 113,
    '0x004502c0 / 113 B',
  );

  const newQuestTruth = schemaSummary(
    rawExtraction.newWorldExtraction,
    'newquest',
    { table: 'NewQuest' },
  );
  const newQuestStepTruth = schemaSummary(
    rawExtraction.newWorldExtraction,
    'newqueststep',
    { table: 'NewQuestStep' },
  );
  const eventTruth = schemaSummary(
    rawExtraction.newWorldExtraction,
    'event',
    { table: 'Event' },
  );
  assertEqual('database', 'newquest_record_length', newQuestTruth.schema.recordLength, 213);
  assertEqual('database', 'newquest_column_count', newQuestTruth.schema.columnCount, 30);
  assertEqual('database', 'newquest_rows', newQuestTruth.rows.physicalRowCount, 0);
  assertEqual('database', 'newquest_myd_bytes', newQuestTruth.rows.mydBytes, 0);
  assertEqual(
    'database',
    'newquest_characteristics_offset',
    newQuestTruth.schema.columns.find((column) => column.name === 'Characteristics')
      ?.dataOffset,
    52,
  );
  assertEqual(
    'database',
    'newquest_startstep_offset',
    newQuestTruth.schema.columns.find((column) => column.name === 'StartQuestStepID')
      ?.dataOffset,
    81,
  );
  assertEqual(
    'database',
    'newqueststep_record_length',
    newQuestStepTruth.schema.recordLength,
    219,
  );
  assertEqual(
    'database',
    'newqueststep_column_count',
    newQuestStepTruth.schema.columnCount,
    25,
  );
  assertEqual(
    'database',
    'newqueststep_rows',
    newQuestStepTruth.rows.physicalRowCount,
    0,
  );
  assertEqual(
    'database',
    'newqueststep_inputtype_offset',
    newQuestStepTruth.schema.columns.find((column) => column.name === 'InputType')
      ?.dataOffset,
    13,
  );
  assertEqual(
    'database',
    'newqueststep_nextstep_offset',
    newQuestStepTruth.schema.columns.find((column) => column.name === 'NextStepID')
      ?.dataOffset,
    83,
  );
  assertEqual('database', 'event_record_length', eventTruth.schema.recordLength, 39);
  assertEqual('database', 'event_column_count', eventTruth.schema.columnCount, 11);
  assertEqual('database', 'event_rows', eventTruth.rows.physicalRowCount, 0);

  const iCharQuestFrm =
    rawExtraction.charDevExtraction.files.icharquest_frm.buffer;
  const iCharQuestMyd =
    rawExtraction.charDevExtraction.files.icharquest_myd.buffer;
  const iCharQuestDefinition = parseLegacyFrm(iCharQuestFrm);
  assertEqual(
    'database',
    'icharquest_mysql_version',
    iCharQuestDefinition.mysqlVersionId,
    50_015,
  );
  assertEqual('database', 'icharquest_io_size', iCharQuestDefinition.ioSize, 4_096);
  assertEqual(
    'database',
    'icharquest_record_length',
    iCharQuestDefinition.recordLength,
    314,
  );
  assertEqual(
    'database',
    'icharquest_column_count',
    iCharQuestDefinition.columns.length,
    17,
  );
  assertEqual(
    'database',
    'icharquest_physical_rows',
    iCharQuestMyd.length / iCharQuestDefinition.recordLength,
    2,
  );
  const iCharOffsets = Object.fromEntries(
    iCharQuestDefinition.columns.map((column) => [
      column.name,
      column.dataOffset,
    ]),
  );
  assertEqual('database', 'icharquest_charid_offset', iCharOffsets.CharID, 1);
  assertEqual(
    'database',
    'icharquest_complete1_offset',
    iCharOffsets.CompleteQuest1,
    5,
  );
  assertEqual(
    'database',
    'icharquest_complete2_offset',
    iCharOffsets.CompleteQuest2,
    133,
  );
  assertEqual(
    'database',
    'icharquest_serverid_offset',
    iCharOffsets.ServerID,
    261,
  );
  assertEqual(
    'database',
    'icharquest_lastmodified_offset',
    iCharOffsets.LastModified,
    262,
  );
  for (let index = 1; index <= 12; index += 1) {
    const name = `QuestStepID${String(index).padStart(2, '0')}`;
    assertEqual(
      'database',
      `icharquest_${name}_offset`,
      iCharOffsets[name],
      262 + index * 4,
    );
  }
  const iCharQuestRows = [];
  for (
    let rowIndex = 0;
    rowIndex < iCharQuestMyd.length / iCharQuestDefinition.recordLength;
    rowIndex += 1
  ) {
    const record = iCharQuestMyd.subarray(
      rowIndex * iCharQuestDefinition.recordLength,
      (rowIndex + 1) * iCharQuestDefinition.recordLength,
    );
    const column = (name) =>
      iCharQuestDefinition.columns.find((entry) => entry.name === name);
    const stepSlots = Array.from({ length: 12 }, (_, index) => (
      record.readInt32LE(
        column(`QuestStepID${String(index + 1).padStart(2, '0')}`).dataOffset,
      )
    ));
    const timestamp = record.readUInt32LE(column('LastModified').dataOffset);
    iCharQuestRows.push({
      rowIndex,
      rawStatusByte: hex(record[0], 2),
      recordSha256: sha256(record),
      charId: record.readInt32LE(column('CharID').dataOffset),
      serverId: record.readUInt8(column('ServerID').dataOffset),
      timestampRaw: timestamp,
      timestampIso: new Date(timestamp * 1000).toISOString(),
      questStepId01To12: stepSlots,
      allQuestStepSlotsZero: stepSlots.every((value) => value === 0),
      completeQuest1AllSpace: record
        .subarray(
          column('CompleteQuest1').dataOffset,
          column('CompleteQuest1').dataOffset + 128,
        )
        .every((byte) => byte === 0x20),
      completeQuest2AllSpace: record
        .subarray(
          column('CompleteQuest2').dataOffset,
          column('CompleteQuest2').dataOffset + 128,
        )
        .every((byte) => byte === 0x20),
      completeQuest1AllZero: record
        .subarray(
          column('CompleteQuest1').dataOffset,
          column('CompleteQuest1').dataOffset + 128,
        )
        .every((byte) => byte === 0x00),
      completeQuest2AllZero: record
        .subarray(
          column('CompleteQuest2').dataOffset,
          column('CompleteQuest2').dataOffset + 128,
        )
        .every((byte) => byte === 0x00),
    });
  }
  assertJsonEqual(
    'database',
    'icharquest_rows_exact',
    iCharQuestRows.map((row) => ({
      rowIndex: row.rowIndex,
      status: row.rawStatusByte,
      recordSha256: row.recordSha256,
      charId: row.charId,
      serverId: row.serverId,
      timestampRaw: row.timestampRaw,
      timestampIso: row.timestampIso,
      slots: row.questStepId01To12,
      allZero: row.allQuestStepSlotsZero,
    })),
    [
      {
        rowIndex: 0,
        status: '0xff',
        recordSha256:
          'b22ed779d4cec8570ead2734bc8ef27548855343fd32ca5da21fe0b1cd4aab17',
        charId: 5,
        serverId: 31,
        timestampRaw: 1_797_399_869,
        timestampIso: '2026-12-16T05:44:29.000Z',
        slots: Array.from({ length: 12 }, () => 0),
        allZero: true,
      },
      {
        rowIndex: 1,
        status: '0xf9',
        recordSha256:
          '2c8bda0aa3acd44320f51c44bc34840aea78ac2a42f7217c66ca575b6c11916a',
        charId: 6,
        serverId: 31,
        timestampRaw: 1_797_402_683,
        timestampIso: '2026-12-16T06:31:23.000Z',
        slots: Array.from({ length: 12 }, () => 0),
        allZero: true,
      },
    ],
  );
  check(
    'database',
    'icharquest_complete_bitmap_bytes',
    iCharQuestRows[0].completeQuest1AllSpace
      && iCharQuestRows[0].completeQuest2AllSpace
      && iCharQuestRows[1].completeQuest1AllZero
      && iCharQuestRows[1].completeQuest2AllZero,
    'row0 0x20 bitmaps; row1 0x00 bitmaps',
  );

  const charDevSqlText = loadedInputs.charDevSql.buffer.toString('latin1');
  const iCharDdlMatch =
    /CREATE TABLE ICharQuest \(([\s\S]*?)\)\s*TYPE=/iu.exec(charDevSqlText);
  check(
    'database',
    'canonical_icharquest_ddl_present',
    Boolean(iCharDdlMatch),
    'CREATE TABLE ICharQuest',
  );
  const canonicalICharQuestColumns = iCharDdlMatch[1]
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => (
      line
      && !line.startsWith('PRIMARY KEY')
      && !line.startsWith('KEY ')
    ))
    .map((line) => /^([A-Za-z0-9_]+)/u.exec(line)[1]);
  assertJsonEqual(
    'database',
    'canonical_icharquest_columns_exact',
    canonicalICharQuestColumns,
    [
      'CharID',
      'CompleteQuest1',
      'CompleteQuest2',
      'ActiveQuest1Id',
      'ActiveQuest1Step',
      'ActiveQuest2Id',
      'ActiveQuest2Step',
      'ServerID',
    ],
  );
  assertJsonEqual(
    'database',
    'icharquest_schema_drift_closed',
    {
      deployedColumns: iCharQuestDefinition.columns.length,
      canonicalColumns: canonicalICharQuestColumns.length,
      deployedHasQuestStepSlots: Object.hasOwn(iCharOffsets, 'QuestStepID12'),
      canonicalHasQuestStepSlots: canonicalICharQuestColumns.includes(
        'QuestStepID12',
      ),
    },
    {
      deployedColumns: 17,
      canonicalColumns: 8,
      deployedHasQuestStepSlots: true,
      canonicalHasQuestStepSlots: false,
    },
  );

  const npcSpawnDefinition = parseLegacyFrm(loadedInputs.npcSpawnFrm.buffer);
  const spawnGroupDefinition = parseLegacyFrm(loadedInputs.spawnGroupFrm.buffer);
  const npcSpawnRows = decodeFixedRows(
    npcSpawnDefinition,
    loadedInputs.npcSpawnMyd.buffer,
  );
  const spawnGroupRows = decodeFixedRows(
    spawnGroupDefinition,
    loadedInputs.spawnGroupMyd.buffer,
  );
  assertEqual('database', 'npcspawn_record_length', npcSpawnDefinition.recordLength, 77);
  assertEqual('database', 'npcspawn_column_count', npcSpawnDefinition.columns.length, 19);
  assertEqual('database', 'npcspawn_rows', npcSpawnRows.length, 107_559);
  assertEqual(
    'database',
    'spawngroup_record_length',
    spawnGroupDefinition.recordLength,
    46,
  );
  assertEqual(
    'database',
    'spawngroup_column_count',
    spawnGroupDefinition.columns.length,
    14,
  );
  assertEqual('database', 'spawngroup_rows', spawnGroupRows.length, 32_069);

  const spawnGroupById = new Map(
    spawnGroupRows.map((row) => [row.SpawnGroupID, row]),
  );
  const questerNpcRows = npcSpawnRows.filter((row) => row.QuesterID !== 0);
  const providerNpcRows = npcSpawnRows.filter(
    (row) => row.QuestProviderID !== 0,
  );
  const missingSpawnGroupJoins = npcSpawnRows.filter(
    (row) => !spawnGroupById.has(row.SpawnGroupID),
  );
  assertEqual('database', 'npcspawn_quester_row_count', questerNpcRows.length, 20);
  assertEqual('database', 'npcspawn_provider_row_count', providerNpcRows.length, 1);
  assertEqual(
    'database',
    'npcspawn_missing_group_join_count',
    missingSpawnGroupJoins.length,
    2,
  );
  assertEqual(
    'database',
    'npcspawn_quester_all_groups_join',
    questerNpcRows.every((row) => {
      const group = spawnGroupById.get(row.SpawnGroupID);
      return group && group.type === 2;
    }),
    true,
  );
  assertEqual(
    'database',
    'spawngroup_eventids_all_zero',
    spawnGroupRows.every((row) => row.EventID === 0),
    true,
  );
  assertJsonEqual(
    'database',
    'spawngroup_type_census',
    spawnGroupRows.reduce((counts, row) => {
      counts[row.type] = (counts[row.type] ?? 0) + 1;
      return counts;
    }, {}),
    { 2: 29_653, 5: 46, 8: 2_370 },
  );
  assertJsonEqual(
    'database',
    'spawngroup_zone_101_199_counts',
    {
      z101: spawnGroupRows.filter((row) => row.ZoneID === 101).length,
      z199: spawnGroupRows.filter((row) => row.ZoneID === 199).length,
    },
    { z101: 813, z199: 3_077 },
  );

  const questerMappings = questerNpcRows
    .map((row) => ({
      npcSpawnId: row.NPCSpawnID,
      spawnGroupId: row.SpawnGroupID,
      mobId: row.MobID,
      questerId: row.QuesterID,
      zoneId: spawnGroupById.get(row.SpawnGroupID).ZoneID,
      groupType: spawnGroupById.get(row.SpawnGroupID).type,
      eventId: spawnGroupById.get(row.SpawnGroupID).EventID,
    }))
    .sort((left, right) => (
      left.questerId - right.questerId || left.zoneId - right.zoneId
    ));
  const questerMappingSummary = Object.fromEntries(
    Array.from({ length: 10 }, (_, index) => {
      const questerId = index + 1;
      const rows = questerMappings.filter(
        (row) => row.questerId === questerId,
      );
      return [
        questerId,
        {
          mobId: rows[0]?.mobId ?? null,
          zones: rows.map((row) => row.zoneId),
          npcSpawnIds: rows.map((row) => row.npcSpawnId),
          spawnGroupIds: rows.map((row) => row.spawnGroupId),
        },
      ];
    }),
  );
  assertJsonEqual(
    'database',
    'quester_mapping_1_to_10_exact',
    questerMappingSummary,
    {
      1: { mobId: 50099, zones: [101, 199], npcSpawnIds: [10101490, 19901490], spawnGroupIds: [1010149, 1990149] },
      2: { mobId: 50079, zones: [101, 199], npcSpawnIds: [10101440, 19901440], spawnGroupIds: [1010144, 1990144] },
      3: { mobId: 50100, zones: [101, 199], npcSpawnIds: [10101500, 19901500], spawnGroupIds: [1010150, 1990150] },
      4: { mobId: 50103, zones: [101, 199], npcSpawnIds: [10101620, 19901620], spawnGroupIds: [1010162, 1990162] },
      5: { mobId: 50096, zones: [101, 199], npcSpawnIds: [10101410, 19901410], spawnGroupIds: [1010141, 1990141] },
      6: { mobId: 50070, zones: [101, 199], npcSpawnIds: [10101210, 19901210], spawnGroupIds: [1010121, 1990121] },
      7: { mobId: 50078, zones: [101, 199], npcSpawnIds: [10101270, 19901270], spawnGroupIds: [1010127, 1990127] },
      8: { mobId: 50107, zones: [101, 199], npcSpawnIds: [10101630, 19901630], spawnGroupIds: [1010163, 1990163] },
      9: { mobId: 50097, zones: [101, 199], npcSpawnIds: [10101450, 19901450], spawnGroupIds: [1010145, 1990145] },
      10: { mobId: 50108, zones: [101, 199], npcSpawnIds: [10101460, 19901460], spawnGroupIds: [1010146, 1990146] },
    },
  );
  const providerMapping = providerNpcRows.map((row) => {
    const group = spawnGroupById.get(row.SpawnGroupID);
    return {
      npcSpawnId: row.NPCSpawnID,
      spawnGroupId: row.SpawnGroupID,
      mobId: row.MobID,
      questProviderId: row.QuestProviderID,
      zoneId: group.ZoneID,
      groupType: group.type,
      eventId: group.EventID,
    };
  });
  assertJsonEqual('database', 'provider_mapping_exact', providerMapping, [
    {
      npcSpawnId: 10002900,
      spawnGroupId: 1000290,
      mobId: 50415,
      questProviderId: 1,
      zoneId: 100,
      groupType: 2,
      eventId: 0,
    },
  ]);

  const mobDefinition = parseLegacyFrm(loadedInputs.mobFrm.buffer);
  const mobRows = decodeFixedRows(
    mobDefinition,
    loadedInputs.mobMyd.buffer,
  ).filter((row) => row.__rawStatusByte === 0xff);
  const mobCatalog = uniqueSorted(mobRows.map((row) => row.MobID));
  assertEqual('database', 'mob_record_length', mobDefinition.recordLength, 1_990);
  assertEqual('database', 'mob_column_count', mobDefinition.columns.length, 124);
  assertEqual('database', 'mob_catalog_count', mobCatalog.length, 4_350);
  for (const mobId of [
    50070, 50078, 50079, 50096, 50097, 50099, 50100, 50103, 50107,
    50108, 50415,
  ]) {
    assertEqual(
      'database',
      `mob_catalog_contains_${mobId}`,
      mobCatalog.includes(mobId),
      true,
    );
  }

  const qstParsed = {
    100: parseQst(
      rawExtraction.gameFiles.qst_100.buffer.toString('latin1'),
      '100.providing_stone_head.qst',
    ),
    124: parseQst(
      rawExtraction.gameFiles.qst_124.buffer.toString('latin1'),
      '124.ita_errand.qst',
    ),
    125: parseQst(
      rawExtraction.gameFiles.qst_125.buffer.toString('latin1'),
      '125.mito_training.qst',
    ),
  };
  assertJsonEqual('qst', 'qst_100_shape', {
    stepCount: qstParsed[100].steps.length,
    inputTypes: qstParsed[100].inputTypeAliases,
    questers: qstParsed[100].steps.map((step) => step.quester),
  }, {
    stepCount: 5,
    inputTypes: ['qna', 'qna', 'qna', 'getitem', 'giveitem'],
    questers: [50108, 50108, 50108, 50108, 50108],
  });
  assertJsonEqual('qst', 'qst_124_shape', {
    stepCount: qstParsed[124].steps.length,
    inputTypes: qstParsed[124].inputTypeAliases,
    questers: qstParsed[124].steps.map((step) => step.quester),
  }, {
    stepCount: 8,
    inputTypes: [
      'qna', 'qna', 'qna', 'qna', 'qna', 'money', 'giveitem', 'giveitem',
    ],
    questers: [50070, 50070, 50070, 50070, 50070, 50078, 50096, 50070],
  });
  assertJsonEqual('qst', 'qst_125_shape', {
    stepCount: qstParsed[125].steps.length,
    inputTypes: qstParsed[125].inputTypeAliases,
    questers: qstParsed[125].steps.map((step) => step.quester),
  }, {
    stepCount: 9,
    inputTypes: [
      'qna', 'qna', 'qna', 'killnpc', 'getitem', 'gotonpc', 'qna',
      'levelup', 'giveitem',
    ],
    questers: [50107, 50107, 50107, 0, 0, 0, 50097, 0, 50107],
  });
  assertJsonEqual('qst', 'qst_headers_exact', {
    q100: {
      repeatable: qstParsed[100].header.repeatable,
      providing: qstParsed[100].header.providing,
      level: qstParsed[100].header.execndcharlevel,
      race: qstParsed[100].header.execndrace,
      class: qstParsed[100].header.execndclass,
      exp: qstParsed[100].header.rewardexp,
      money: qstParsed[100].header.rewardmoney,
      item: qstParsed[100].header.rewarditem,
    },
    q124: {
      repeatable: qstParsed[124].header.repeatable,
      providing: qstParsed[124].header.providing,
      level: qstParsed[124].header.execndcharlevel,
      race: qstParsed[124].header.execndrace,
      class: qstParsed[124].header.execndclass,
      exp: qstParsed[124].header.rewardexp,
      money: qstParsed[124].header.rewardmoney,
      item: qstParsed[124].header.rewarditem,
    },
    q125: {
      repeatable: qstParsed[125].header.repeatable,
      providing: qstParsed[125].header.providing,
      level: qstParsed[125].header.execndcharlevel,
      race: qstParsed[125].header.execndrace,
      class: qstParsed[125].header.execndclass,
      exp: qstParsed[125].header.rewardexp,
      money: qstParsed[125].header.rewardmoney,
      item: qstParsed[125].header.rewarditem,
    },
  }, {
    q100: {
      repeatable: true,
      providing: 'provider:1:0',
      level: '1~100',
      race: 'all',
      class: 'all',
      exp: 15,
      money: 80,
      item: null,
    },
    q124: {
      repeatable: true,
      providing: 'provider:1:0',
      level: '1~20',
      race: 'woden,pelithian',
      class: 'all',
      exp: 777,
      money: 9_000,
      item: 1_494,
    },
    q125: {
      repeatable: true,
      providing: 'provider:1:0',
      level: '1~2',
      race: 'woden,pelithian',
      class: 'all',
      exp: 379,
      money: 5_252,
      item: null,
    },
  });
  const allQstSteps = Object.values(qstParsed).flatMap((quest) => quest.steps);
  assertEqual('qst', 'qst_total_steps', allQstSteps.length, 22);
  assertJsonEqual(
    'qst',
    'qst_input_classes_exact',
    uniqueSorted(allQstSteps.map((step) => step.inputTypeAlias)),
    ['getitem', 'giveitem', 'gotonpc', 'killnpc', 'levelup', 'money', 'qna'],
  );
  assertEqual(
    'qst',
    'qst_124_raw_giveitem_alias_preserved',
    allQstSteps.filter((step) => step.inputTypeRaw === 'item').length,
    2,
  );

  const qstManualText = new TextDecoder('euc-kr').decode(
    rawExtraction.gameFiles.qst_manual.buffer,
  );
  const manualTags = parseQstManualTags(qstManualText);
  assertEqual('manual', 'manual_tag_count', manualTags.length, 33);
  assertJsonEqual(
    'manual',
    'manual_tag_ids_exact',
    manualTags.map((entry) => entry.id),
    Array.from({ length: 33 }, (_, index) => index + 1),
  );
  assertJsonEqual(
    'manual',
    'manual_duplicate_lateruse_tags_exact',
    manualTags
      .filter((entry) => [18, 19, 20].includes(entry.id))
      .map((entry) => entry.name),
    ['TAG_LATERUSE1', 'TAG_LATERUSE1', 'TAG_LATERUSE1'],
  );
  for (const [id, phrase] of [
    ['E149-M01', 'qsttool comp (quest_id) [-w]'],
    ['E149-M02', '실제로 db나 string file에 write는 하지 않고'],
    ['E149-M03', 'quest title          : 36 bytes'],
    ['E149-M04', 'quest description1,2 : 210 bytes'],
    ['E149-M05', 'queststep description: 254 bytes'],
    ['E149-M06', 'queststep question   : 254 bytes'],
    ['E149-M07', 'queststep answer     : 63 bytes'],
    ['E149-M08', '실제 QuestStepID는 별도 공식에 의해 자동으로 정해짐'],
  ]) {
    check('manual', id, qstManualText.includes(phrase), phrase);
  }
  const compileMakeText =
    rawExtraction.gameFiles.compilequest_make.buffer.toString('latin1').trim();
  assertEqual(
    'manual',
    'compilequest_make_exact',
    compileMakeText,
    'gcc -DUNIX -lm -L/home/mysql/lib -I ../include -g -o qsttool compilequest.c -lmysqlclient -lz',
  );
  assertEqual('manual', 'compile_blockers_exact', COMPILE_BLOCKERS.length, 7);

  function readZonedCString(address) {
    const bytes = [];
    for (let index = 0; index < 4_096; index += 1) {
      const byte = zonedElf.readVirtual(address + index, 1)[0];
      if (byte === 0) break;
      bytes.push(byte);
    }
    return Buffer.from(bytes).toString('latin1');
  }

  assertEqual('e114', 'e114_function_count', e114Contract.functions.length, 48);
  let e114FunctionsMatched = 0;
  for (const fn of e114Contract.functions) {
    const span = zonedElf.readVirtual(parseAddress(fn.address), fn.size);
    assertEqual(
      'e114',
      `e114_function_size_${fn.name}`,
      span.length,
      fn.size,
    );
    assertEqual(
      'e114',
      `e114_function_entry_${fn.name}`,
      span.subarray(0, 16).toString('hex'),
      fn.entryFirst16Hex,
    );
    assertEqual(
      'e114',
      `e114_function_sha_${fn.name}`,
      sha256(span),
      fn.sha256,
    );
    e114FunctionsMatched += 1;
  }
  assertEqual('e114', 'e114_functions_all_matched', e114FunctionsMatched, 48);
  assertEqual('e114', 'e114_call_edge_count', e114Contract.callEdges.length, 95);
  let e114EdgesMatched = 0;
  for (const edge of e114Contract.callEdges) {
    const site = parseAddress(edge.site);
    const target = directCallTargetElf(zonedElf, site);
    assertEqual(
      'e114',
      `e114_edge_target_${edge.id}`,
      target,
      parseAddress(edge.targetAddress),
    );
    e114EdgesMatched += 1;
  }
  assertEqual('e114', 'e114_call_edges_all_matched', e114EdgesMatched, 95);
  const sqlAddressEntries = Object.entries(e114Contract.tables.sqlAddresses);
  assertEqual('e114', 'sql_address_count', sqlAddressEntries.length, 16);
  for (const [key, addressValue] of sqlAddressEntries) {
    assertEqual(
      'e114',
      `sql_string_${key}`,
      readZonedCString(parseAddress(addressValue)),
      e114Contract.tables.sqlStrings[key],
    );
  }

  const extraZonedFunctions = [
    {
      name: 'reload_quest',
      address: 0x0804_ccc8,
      size: 2_059,
      sha256:
        'a0308ffaeea795693c70e7e6ad169234487881d307a1f4a059f13c02da369552',
    },
    {
      name: 'reassign_questerid',
      address: 0x0804_d4d4,
      size: 467,
      sha256:
        '3b54fb2eae9eea9b8a368131448e27693c5b99af5f72f3be33396c6d8b1172e9',
    },
    {
      name: 'read_npcspawn_table',
      address: 0x0805_7430,
      size: 1_221,
      sha256:
        'c15ed37c797a0aa3783de49673d1acb28c7ddfa633b99656dc5a12a9a6f2f7ae',
    },
    {
      name: 'find_spawn_npc',
      address: 0x0808_8628,
      size: 91,
      sha256:
        '39c15742200c2827df1ea10f6f05d0efd8d1dcb33ccc9d6c683a0c14ccdb48aa',
    },
  ];
  for (const spec of extraZonedFunctions) {
    assertEqual(
      'e114',
      `extra_function_sha_${spec.name}`,
      sha256(zonedElf.readVirtual(spec.address, spec.size)),
      spec.sha256,
    );
  }
  assertEqual(
    'e114',
    'npcspawn_sql_string_exact',
    readZonedCString(0x0813_ff00),
    'select MobID, QuesterID from NPCSpawn where QuesterID!=0',
  );
  assertEqual(
    'e114',
    'reassign_questerid_fragment_0',
    zonedElf.readVirtual(0x0804_d627, 10).toString('hex'),
    '0fbf400683e0046685c0',
  );
  assertEqual(
    'e114',
    'reassign_questerid_fragment_1',
    zonedElf.readVirtual(0x0804_d63e, 11).toString('hex'),
    '0fbf400683c80466894206',
  );
  assertEqual(
    'e114',
    'reassign_questerid_writer_prefix',
    zonedElf.readVirtual(0x0804_d660, 16).toString('hex'),
    '8b45f48b40148990602e00008d45e8ff',
  );
  assertJsonEqual(
    'e114',
    'questerid_writer_sites_exact',
    scanExecutablePattern(zonedElf, '602e0000')
      .map((match) => hex(match.address)),
    [
      '0x804d668',
      '0x8089ee9',
      '0x809ba24',
      '0x80b3c4f',
      '0x80b3caa',
      '0x80b3d75',
      '0x80e7cdf',
    ],
  );
  for (const [site, target] of [
    [0x0807_5287, 0x0804_ccc8],
    [0x0804_d4b7, 0x0804_d4d4],
    [0x0806_9ee1, 0x080b_3bc4],
    [0x080e_fb80, 0x080b_3c60],
    [0x080b_1f27, 0x080b_1754],
    [0x080b_181a, 0x080b_14d4],
    [0x0804_c010, 0x0805_7430],
  ]) {
    assertEqual(
      'e114',
      `direct_call_${site.toString(16)}`,
      directCallTargetElf(zonedElf, site),
      target,
    );
  }
  for (const site of [
    0x0804_d60d,
    0x0808_6fb1,
    0x080b_1a65,
    0x0812_e61e,
    0x0812_ea44,
  ]) {
    assertEqual(
      'e114',
      `find_spawn_npc_caller_${site.toString(16)}`,
      directCallTargetElf(zonedElf, site),
      0x0808_8628,
    );
  }

  const joinedNpcSpawnRows = npcSpawnRows.map((row) => ({
    ...row,
    ZoneID: spawnGroupById.get(row.SpawnGroupID)?.ZoneID ?? null,
  }));
  const offlinePreview = runOfflineQuestPreview({
    quests: Object.values(qstParsed),
    mobCatalog,
    npcSpawnRows: joinedNpcSpawnRows,
    spawnGroupRows,
  });
  assertEqual('offline', 'offline_preview_mode', offlinePreview.mode, 'preview');
  assertEqual(
    'offline',
    'offline_preview_oracle_version',
    offlinePreview.oracleVersion,
    'e149-offline-qst-preview-v1',
  );
  assertEqual('offline', 'offline_preview_fail_closed', offlinePreview.failClosed, true);
  assertEqual(
    'offline',
    'offline_preview_real_compile_allowed',
    offlinePreview.realCompileAllowed,
    false,
  );
  assertJsonEqual(
    'offline',
    'offline_preview_flags_exact',
    offlinePreview.flags,
    OFFLINE_FLAGS,
  );
  assertJsonEqual(
    'offline',
    'offline_preview_source_counts_exact',
    offlinePreview.sourceCounts,
    {
      quests: 3,
      steps: 22,
      mobCatalogSize: 4_350,
      npcSpawnRows: 107_559,
      spawnGroupRows: 32_069,
      questerMappingRows: 20,
      questerUniqueMobIds: 10,
      providerRows: 1,
    },
  );
  assertJsonEqual(
    'offline',
    'offline_preview_input_validation_exact',
    offlinePreview.inputValidation,
    {
      ok: true,
      blockerCount: 0,
      blockerCodes: [],
      blockers: [],
    },
  );
  assertJsonEqual(
    'offline',
    'offline_preview_compile_blockers_exact',
    offlinePreview.compileBlockers.map((entry) => entry.code),
    COMPILE_BLOCKERS.map((entry) => entry.code),
  );
  assertJsonEqual(
    'offline',
    'offline_preview_synthetic_id_policy_exact',
    offlinePreview.syntheticIdPolicy,
    {
      questStepId: null,
      idProvenance: null,
      syntheticOrdinalField: 'syntheticOrdinal',
      previewIdentityPrefix: 'synthetic-ordinal:',
      realOriginalIdAssigned: false,
      reason:
        'compilequest.c and qsttool are absent; QuestStepID cannot be derived or mislabeled as an original ID.',
    },
  );
  assertEqual('offline', 'offline_preview_quester_map_count', offlinePreview.questerMap.length, 10);
  assertEqual(
    'offline',
    'offline_preview_quester_map_zone_rows',
    offlinePreview.questerMap.every((entry) => (
      entry.rows.length === 2
      && entry.rows.every((row) => row.groupType === 2 && row.eventId === 0)
    )),
    true,
  );
  assertJsonEqual(
    'offline',
    'offline_preview_provider_map_exact',
    offlinePreview.providerMap,
    [
      {
        providerId: 1,
        rows: [
          {
            npcSpawnId: 10002900,
            spawnGroupId: 1000290,
            mobId: 50415,
            zoneId: 100,
            groupType: 2,
            eventId: 0,
            joined: true,
          },
        ],
      },
    ],
  );
  const offlineSteps = offlinePreview.quests.flatMap((quest) => (
    quest.steps.map((step) => ({ ...step, questId: quest.questId }))
  ));
  assertEqual('offline', 'offline_preview_step_count', offlineSteps.length, 22);
  assertEqual(
    'offline',
    'offline_preview_step_ids_all_null',
    offlineSteps.every((step) => step.questStepId === null),
    true,
  );
  assertEqual(
    'offline',
    'offline_preview_id_provenance_all_null',
    offlineSteps.every((step) => step.idProvenance === null),
    true,
  );
  assertEqual(
    'offline',
    'offline_preview_synthetic_ordinals_exact',
    offlineSteps.every((step) => step.syntheticOrdinal === step.ordinal),
    true,
  );
  assertEqual(
    'offline',
    'offline_preview_rows_to_write_all_empty',
    offlineSteps.every((step) => (
      Array.isArray(step.rowsToWrite) && step.rowsToWrite.length === 0
    )),
    true,
  );
  assertEqual(
    'offline',
    'offline_preview_no_database_mutation',
    offlineSteps.every((step) => (
      step.databaseMutation === false
      && step.inputsConsumed === 0
      && step.outputsEmitted === 0
    )),
    true,
  );
  assertEqual(
    'offline',
    'offline_preview_raw_alias_steps',
    offlineSteps.filter((step) => (
      step.inputTypeRaw === 'item' && step.inputTypeAlias === 'giveitem'
    )).length,
    2,
  );
  assertEqual(
    'offline',
    'offline_preview_all_steps_resolved_or_source_unbound',
    offlineSteps.every((step) => (
      step.questerId === 0
        ? step.questerResolution.status === 'unbound-by-source-quester'
        : step.questerResolution.status === 'mapped-and-joined'
    )),
    true,
  );
  assertEqual('e114-input-reward', 'input_type_count', e114InputReward.inputTypes.length, 9);
  assertJsonEqual(
    'e114-input-reward',
    'input_type_names_exact',
    e114InputReward.inputTypes.map((entry) => entry.name),
    [
      'dclick',
      'qna',
      'giveitem',
      'money',
      'gotoarea',
      'gotonpc',
      'getitem',
      'killnpc',
      'levelup',
    ],
  );
  assertEqual('e114-input-reward', 'output_type_count', e114InputReward.outputTypes.length, 2);
  assertEqual('e114-input-reward', 'e114_contract_residual_count', e114Contract.residuals.length, 11);
  assertEqual(
    'e114-input-reward',
    'e114_input_reward_residual_count',
    e114InputReward.residuals.length,
    9,
  );

  const runtimeBlocker = e115RuntimeEvidence.runtimeBlocker;
  const historicalCorpus = e115RuntimeEvidence.historicalContinuityCorpus;
  assertEqual('runtime', 'runtime_blocked', runtimeBlocker.runtimeReplayBlocked, true);
  assertEqual('runtime', 'runtime_not_executed', runtimeBlocker.runtimeReplayExecuted, false);
  assertEqual('runtime', 'runtime_not_inferred', runtimeBlocker.liveBehaviorInferred, false);
  assertEqual('runtime', 'runtime_ssh_not_succeeded', runtimeBlocker.sshCommandSucceeded, false);
  assertEqual(
    'runtime',
    'vmware_last_state_suspended',
    runtimeBlocker.lifecycleLog?.lastObservedExecutionState,
    'suspended',
  );
  assertJsonEqual(
    'runtime',
    'historical_corpus_identity_exact',
    {
      totalFiles: historicalCorpus.totalFiles,
      syslogFiles: historicalCorpus.syslogFiles,
      auxiliaryFiles: historicalCorpus.auxiliaryFiles,
      syslogBytes: historicalCorpus.syslogBytes,
      totalBytes: historicalCorpus.totalBytes,
      aggregateSha256: historicalCorpus.aggregateSha256,
    },
    {
      totalFiles: 119,
      syslogFiles: 114,
      auxiliaryFiles: 5,
      syslogBytes: 103_435_037,
      totalBytes: 103_795_556,
      aggregateSha256:
        '217317d9d59f5272b0a07b4c04d59a46ede8af4a519f65ca290612a5312ab479',
    },
  );
  assertJsonEqual(
    'runtime',
    'historical_token_counts_exact',
    historicalCorpus.tokenCounts,
    {
      Event: 0,
      event: 0,
      NewQuest: 0,
      QuestStep: 0,
      ICharQuest: 2,
      DoUpChangeTarget: 1,
    },
  );
  assertEqual('runtime', 'historical_exact_hit_count', historicalCorpus.exactHits.length, 3);
  assertJsonEqual(
    'runtime',
    'historical_exact_hit_locations',
    historicalCorpus.exactHits.map((entry) => ({
      fileName: entry.fileName,
      line: entry.line,
      offset: entry.offset,
    })),
    [
      {
        fileName: 'syslog.zoned199.20180721',
        line: 8299,
        offset: 430147,
      },
      {
        fileName: 'syslog.zoned299.20180716',
        line: 2204,
        offset: 178362,
      },
      {
        fileName: 'syslog.zoned299.20180716',
        line: 6248,
        offset: 463400,
      },
    ],
  );

  const e119ResolutionById = new Map(
    e119Residuals.resolutions.map((entry) => [entry.id, entry]),
  );
  assertEqual('residual', 'e119_resolution_count', e119ResolutionById.size, 18);
  assertEqual('residual', 'e115_residual_count', e115Evidence.residuals.length, 39);
  assertEqual(
    'residual',
    'e115_residual_unique_ids',
    new Set(e115Evidence.residuals.map((entry) => entry.id)).size,
    39,
  );
  assertEqual(
    'residual',
    'e112_runtime_residual_count',
    e115Evidence.residuals.filter((entry) => entry.sourceRound === 'E112').length,
    18,
  );
  assertEqual(
    'residual',
    'e114_runtime_residual_count',
    e115Evidence.residuals.filter((entry) => entry.sourceRound === 'E114').length,
    21,
  );

  function e149StaticEvidenceForResidual(entry) {
    if (entry.id === 'E112-R04') {
      return [
        'sorter constructor initializes byte +0x34 to zero',
        'sorter_sort reads +0x34 and clears local +0x20 before projection when nonzero',
        'transparent leaf occlusion membership remains unobserved',
      ];
    }
    if (entry.id === 'E112-R05') {
      return [
        'sorter +0x04 binding and live camera lifetime remain unobserved',
        'final comparator reads the camera vector through sorter +0x04 with +0x84',
      ];
    }
    if (entry.id === 'E112-R06') {
      return [
        'NiSort mode-1 clear and mode-2 swap/traverse paths remain statically anchored',
        'no live BPlay mode transition was captured',
      ];
    }
    if (entry.id === 'E112-R07') {
      return [
        'renderer +0x08 to accumulator and camera +0x1a0 pointer paths remain statically anchored',
        'frame-by-frame global bindings were not captured',
      ];
    }
    if (entry.id === 'E112-R08') {
      return [
        'scene ownership and traversal edges remain static',
        'construction, camera switching, frame timing and teardown were not captured',
      ];
    }
    if (entry.id === 'E112-R09') {
      return [
        'renderer stateOwner, lighting and queue contexts are anchored at +0x568/+0x578/+0x57c',
        'canonical D3D8 enum names and live setter order remain unobserved',
      ];
    }
    if (entry.id === 'E112-R10') {
      return [
        '13 immediate ordinal sites cover raw 0x89/0x91/0x93/0x94; 10 target +0xc8 calls are exact',
        'raw 0x97 has four queue-path write sites, four matching calls and alias null',
        'authoritative enum names and GPU effects remain unobserved',
      ];
    }
    if (entry.id === 'E112-R11') {
      return [
        'caps descriptor, fallback branches, ready transitions and queue calls remain static',
        'live Direct3D8 device creation, selected caps and pixel output remain unobserved',
      ];
    }
    if (entry.id === 'E112-R01' || entry.id === 'E112-R02' || entry.id === 'E112-R03') {
      return [
        'client 12-byte 0x8002 frame, four caller sites and server DoUpChangeTarget link are exact',
        'actor ingress, switch-case selection and optional frame +0x06 remain runtime-open',
      ];
    }
    if (entry.id === 'E112-R12') {
      return [
        'zero direct/literal LinkMob calls in deployed images does not exclude computed indirect calls',
      ];
    }
    if (entry.id === 'E112-R13') {
      return [
        'Event.frm is 11 columns/39 bytes; Event.MYD is 0 bytes; all 32,069 SpawnGroup EventIDs are zero',
        'no Event row or event timeline exists in this snapshot',
      ];
    }
    if (entry.id === 'E112-R14' || entry.id === 'E112-R15' || entry.id === 'E112-R16') {
      return [
        'E112 static scatter/join/specials census remains an unresolved diagnostic boundary',
        'runtime fallback and authoritative resolution data remain unavailable',
      ];
    }
    if (entry.id === 'E112-R17' || entry.id === 'E114-R21') {
      return [
        'recorded SSH failed, zero VMs were running, the local VMware log ends suspended',
        'no client, server, packet, database or replay trace was executed',
      ];
    }
    if (entry.id === 'E112-R18' || entry.id === 'E114-R20') {
      return [
        'the frozen static contracts are not wired into the Web product',
        'no matched original/Web frame or pixel parity capture exists',
      ];
    }
    if (entry.id === 'E114-R01') {
      return [
        'deployed NewQuest.frm is 30 columns/213 bytes with Characteristics at +52 and StartQuestStepID at +81',
        'NewQuest.MYD has zero rows, so repeatable runtime selection remains unobserved',
      ];
    }
    if (entry.id === 'E114-R02') {
      return [
        'deployed ICharQuest.frm is 17 columns/314 bytes including QuestStepID01..12 and LastModified',
        'canonical CharDev.sql has 8 columns without the 12 running slots or LastModified',
        'no live MySQL read/save round trip or migration trace exists',
      ];
    }
    if (entry.id === 'E114-R19') {
      return [
        'qst_files contains exactly three QST sources and qsttool_manual.txt, matching raw VMDK inodes',
        'compilequest.c and qsttool are absent; NewQuest/NewQuestStep/Event have zero rows',
        'historical broader corpus and QST-to-DB replay remain unavailable',
      ];
    }
    if (
      entry.id === 'E114-R03' || entry.id === 'E114-R04'
      || entry.id === 'E114-R05' || entry.id === 'E114-R06'
      || entry.id === 'E114-R07' || entry.id === 'E114-R08'
      || entry.id === 'E114-R09' || entry.id === 'E114-R10'
      || entry.id === 'E114-R11' || entry.id === 'E114-R12'
      || entry.id === 'E114-R13' || entry.id === 'E114-R14'
      || entry.id === 'E114-R15' || entry.id === 'E114-R16'
      || entry.id === 'E114-R17' || entry.id === 'E114-R18'
    ) {
      return [
        'E114 static matcher, producer, reward, state-machine and protocol contracts were re-anchored',
        'offline preview is fail-closed, assigns no real QuestStepID and writes zero DB rows',
        'runtime packet, inventory, persistence and failure behavior remain unobserved',
      ];
    }
    return ['E149 static evidence reaffirmed without claiming runtime closure'];
  }

  const residualCatalog = e115Evidence.residuals.map((entry) => {
    const resolution = e119ResolutionById.get(entry.id) ?? null;
    return {
      id: entry.id,
      sourceRound: entry.sourceRound,
      grade: entry.grade,
      area: entry.area,
      sourceDisposition: entry.disposition,
      e149Status:
        entry.id === 'E114-R19'
          ? 'local-census-closed-runtime-open'
          : 'static-anchored-runtime-open',
      runtimeOpen: true,
      runtimeClosed: false,
      currentEvidence: entry.currentEvidence,
      implementationRequirement: entry.implementationRequirement,
      technicalPath: entry.technicalPath,
      acceptance: entry.acceptance,
      openCondition: entry.openCondition,
      e119Refinement: resolution
        ? {
            title: resolution.sourceTitle,
            disposition: resolution.disposition,
            proposedGrade: resolution.proposedGrade,
            staticDelta: resolution.staticDelta,
            stillOpen: resolution.stillOpen,
            acceptanceFixture: resolution.acceptanceFixture,
            evidenceRefs: resolution.evidenceRefs,
          }
        : null,
      e149StaticEvidence: e149StaticEvidenceForResidual(entry),
    };
  });
  assertEqual('residual', 'residual_catalog_count', residualCatalog.length, 39);
  assertEqual(
    'residual',
    'residuals_all_runtime_open',
    residualCatalog.every((entry) => entry.runtimeOpen && !entry.runtimeClosed),
    true,
  );
  for (const entry of residualCatalog) {
    assertEqual(
      'residual',
      `residual_open_${entry.id}`,
      entry.runtimeClosed,
      false,
    );
  }

  const residualById = new Map(residualCatalog.map((entry) => [entry.id, entry]));
  const residualSummary = {
    total: residualCatalog.length,
    runtimeOpen: residualCatalog.length,
    runtimeClosed: 0,
    bySource: {
      E112: residualCatalog.filter((entry) => entry.sourceRound === 'E112').length,
      E114: residualCatalog.filter((entry) => entry.sourceRound === 'E114').length,
    },
    bySourceDisposition: residualCatalog.reduce((counts, entry) => {
      counts[entry.sourceDisposition] = (
        counts[entry.sourceDisposition] ?? 0
      ) + 1;
      return counts;
    }, {}),
    e119RefinementCovered: residualCatalog.filter(
      (entry) => entry.e119Refinement !== null,
    ).length,
    ids: residualCatalog.map((entry) => entry.id),
  };
  assertJsonEqual(
    'residual',
    'residual_summary_source_counts_exact',
    residualSummary.bySource,
    { E112: 18, E114: 21 },
  );
  assertEqual('residual', 'residual_summary_runtime_closed_zero', residualSummary.runtimeClosed, 0);

  const assertionSummary = {
    total: assertions.length,
    passed: assertions.filter((entry) => entry.pass).length,
    failed: assertions.filter((entry) => !entry.pass).length,
    failedIds: assertions
      .filter((entry) => !entry.pass)
      .map((entry) => entry.id),
    uniqueIds: new Set(assertions.map((entry) => entry.id)).size,
    byCategory: Object.fromEntries(
      Object.entries(
        assertions.reduce((counts, entry) => {
          counts[entry.category] = (counts[entry.category] ?? 0) + 1;
          return counts;
        }, {}),
      ).sort(([left], [right]) => left.localeCompare(right)),
    ),
  };
  if (
    assertionSummary.failed !== 0
    || assertionSummary.uniqueIds !== assertionSummary.total
  ) {
    throw new Error(
      `pre-serialization assertion failure: ${JSON.stringify(assertionSummary)}`,
    );
  }

  function publicLoadedInput(entry) {
    return {
      role: entry.role,
      logicalPath: entry.logicalPath,
      bytes: entry.loadedBytes,
      sha256: entry.loadedSha256,
    };
  }

  function publicRawFile(entry) {
    return {
      path: entry.path,
      inode: entry.inode,
      bytes: entry.bytes,
      sha256: entry.sha256,
    };
  }

  function publicRawQstFile(entry) {
    return {
      ...publicRawFile(entry),
      name: entry.name,
    };
  }

  const scriptIdentity = artifactIdentity(
    SCRIPT_RELATIVE_PATH,
    fs.readFileSync(SCRIPT_PATH),
  );
  const sourceIdentityDocument = {
    ...documentBase(OUTPUT_SCHEMAS['source-identity.json'], 'source-identity'),
    evidenceGrade: {
      layerA: 'binary, filesystem, database-row and hash identity',
      layerB: 'static labels tied to anchored bytes',
      layerC: 'runtime behavior not claimed',
    },
    coreInputs: Object.fromEntries(
      Object.entries(loadedInputs).map(([key, value]) => [
        key,
        publicLoadedInput(value),
      ]),
    ),
    frozenScripts: frozenScripts.map((entry) => ({
      role: entry.role,
      path: entry.path,
      bytes: entry.bytes,
      lines: entry.lines,
      sha256: entry.sha256,
    })),
    upstreamOutputs: {
      directoryCount: FROZEN_OUTPUT_SPECS.length,
      fileCount: upstreamFiles.length,
      directories: FROZEN_OUTPUT_SPECS.map((spec) => ({
        directory: spec.directory,
        files: Object.entries(spec.files)
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([name, [bytes, sha256Value]]) => ({
            name,
            path: `${spec.directory}/${name}`,
            bytes,
            sha256: sha256Value,
          })),
      })),
    },
    rawDisk: {
      descriptor: rawExtraction.descriptor,
      partitions: rawExtraction.partitions,
      gameFilesystem: rawExtraction.gameFilesystem,
      libFilesystem: rawExtraction.libFilesystem,
      qstDirectoryRows: rawExtraction.qstDirectoryRows,
      gameFiles: Object.fromEntries(
        Object.entries(rawExtraction.gameFiles).map(([key, value]) => [
          key,
          publicRawQstFile(value),
        ]),
      ),
      databaseFiles: Object.fromEntries(
        Object.entries(rawExtraction.dbFiles).map(([key, value]) => [
          key,
          publicRawFile(value),
        ]),
      ),
    },
    originalBinaryIdentities: {
      client: {
        path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
        bytes: clientBuffer.length,
        sha256: sha256(clientBuffer),
        peOffset: hex(clientPe.peOffset),
        imageBase: hex(clientPe.imageBase, 8),
        textSection: clientPe.textSection,
      },
      zoned: {
        path: 'server/home/game/newworld/zoned/zoned',
        bytes: zonedBuffer.length,
        sha256: sha256(zonedBuffer),
        textSectionAddress: hex(zonedElf.textSection.address, 8),
        textSectionOffset: hex(zonedElf.textSection.fileOffset),
        textSectionSize: zonedElf.textSection.size,
      },
    },
    localSchema: {
      canonicalCharDevDdl: publicLoadedInput(loadedInputs.charDevSql),
      deployedICharQuest: {
        recordLength: iCharQuestDefinition.recordLength,
        columnCount: iCharQuestDefinition.columns.length,
        physicalRows: iCharQuestRows.length,
        columns: iCharQuestDefinition.columns.map((column) => column.name),
      },
      canonicalICharQuestColumns,
    },
    runtimeProvenance: {
      targetHost: runtimeBlocker.probe.targetHost,
      targetIpv4: runtimeBlocker.probe.targetIpv4,
      probeDate: runtimeBlocker.probe.probeDate,
      sshProbeAttempted: runtimeBlocker.sshProbeAttempted,
      sshCommandSucceeded: runtimeBlocker.sshCommandSucceeded,
      runtimeReplayBlocked: runtimeBlocker.runtimeReplayBlocked,
      runtimeReplayExecuted: runtimeBlocker.runtimeReplayExecuted,
      liveBehaviorInferred: runtimeBlocker.liveBehaviorInferred,
      vmwareLastState:
        runtimeBlocker.lifecycleLog.lastObservedExecutionState,
      vmwareSuspendedAt: '2026-12-18T01:55:42.033Z',
    },
    readonlyBoundary: READONLY_BOUNDARY,
  };

  function finalizeE149Outputs() {
  const documentMap = new Map([
    ['source-identity.json', sourceIdentityDocument],
    ['camera-d3d-runtime-gates.json', cameraDocument],
    ['door-event-runtime-gates.json', doorDocument],
    ['qst-compiler-db-contract.json', qstDocument],
    ['offline-replay-matrix.json', offlineReplayDocument],
    ['consumable-matrix.json', consumableMatrixDocument],
    ['evidence.json', evidenceDocument],
  ]);
  const computedTexts = new Map(
    [...documentMap.entries()].map(([name, document]) => [
      name,
      stableJson(document),
    ]),
  );
  const nonManifestIdentities = Object.fromEntries(
    NON_MANIFEST_OUTPUT_NAMES.map((name) => {
      const text = computedTexts.get(name);
      return [name, artifactIdentity(
        `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
        Buffer.from(text, 'utf8'),
      )];
    }),
  );
  const manifestDocument = {
    ...documentBase(OUTPUT_SCHEMAS['manifest.json'], 'manifest'),
    script: scriptIdentity,
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    files: nonManifestIdentities,
    inputSummary: {
      coreInputs: Object.keys(loadedInputs).length,
      frozenScripts: frozenScripts.length,
      upstreamDirectories: FROZEN_OUTPUT_SPECS.length,
      upstreamFiles: upstreamFiles.length,
      rawDescriptorBytes: rawExtraction.descriptor.bytes,
      rawExtents: rawExtraction.descriptor.extents,
      rawPartitions: rawExtraction.partitions.length,
      rawGameFiles: Object.keys(rawExtraction.gameFiles).length,
      rawDatabaseFiles: Object.keys(rawExtraction.dbFiles).length,
    },
    assertionSummary,
    assertions,
    residualSummary,
    counts: serializationCounts,
    runtimeBoundary: {
      runtimeReplayBlocked: runtimeBlocker.runtimeReplayBlocked,
      runtimeReplayExecuted: runtimeBlocker.runtimeReplayExecuted,
      liveBehaviorInferred: runtimeBlocker.liveBehaviorInferred,
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    readbackContract: {
      stableJson: true,
      exactFileSet: [...OUTPUT_NAMES],
      manifestExcludesSelf: true,
      nonManifestFilesExcludeManifestHash: true,
      assertionsUniqueAndPassing: true,
      residualRuntimeClosed: 0,
      offlinePreviewFailsClosed: true,
    },
    readonlyBoundary: READONLY_BOUNDARY,
  };
  computedTexts.set('manifest.json', stableJson(manifestDocument));

  const expectedTexts = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [name, computedTexts.get(name)]),
  );
  const parsedExpected = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [name, JSON.parse(expectedTexts[name])]),
  );
  const manifestExpectedIdentity = artifactIdentity(
    `${OUTPUT_DIRECTORY_RELATIVE}/manifest.json`,
    Buffer.from(expectedTexts['manifest.json'], 'utf8'),
  );
  const structuralChecks = [];
  function structuralCheck(id, condition, detail = '') {
    const passed = Boolean(condition);
    structuralChecks.push({
      id,
      pass: passed,
      detail: String(detail),
    });
    if (!passed) {
      throw new Error(`E149 structural readback failed: ${id}: ${detail}`);
    }
  }
  for (const name of OUTPUT_NAMES) {
    const parsed = parsedExpected[name];
    structuralCheck(
      `stable-json.${name}`,
      stableJson(parsed) === expectedTexts[name],
      name,
    );
    structuralCheck(
      `metadata.${name}`,
      parsed.evidenceId === ROUND.evidenceId
        && parsed.round === ROUND.round
        && parsed.issue === ROUND.issue
        && parsed.date === ROUND.date
        && parsed.routeKey === ROUND.routeKey
        && parsed.routeIds.join(',') === ROUND.routeIds.join(',')
        && parsed.status === ROUND.status
        && parsed.staticOnly === true
        && parsed.runtimeClaim === false
        && parsed.schema === OUTPUT_SCHEMAS[name]
        && parsed.schemaVersion === SCHEMA_VERSION,
      name,
    );
  }
  const expectedManifest = parsedExpected['manifest.json'];
  structuralCheck(
    'manifest.self-exclusion',
    expectedManifest.selfExcluded === true
      && expectedManifest.manifestSelfHashIncluded === false
      && !Object.hasOwn(expectedManifest.files, 'manifest.json')
      && Object.keys(expectedManifest.files).sort().join(',')
        === [...NON_MANIFEST_OUTPUT_NAMES].sort().join(','),
    Object.keys(expectedManifest.files).join(','),
  );
  structuralCheck(
    'manifest.files-match',
    NON_MANIFEST_OUTPUT_NAMES.every((name) => {
      const actual = artifactIdentity(
        `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
        Buffer.from(expectedTexts[name], 'utf8'),
      );
      return canonicalJson(actual) === canonicalJson(expectedManifest.files[name]);
    }),
    'seven non-manifest identities',
  );
  structuralCheck(
    'manifest.non-manifest-files-exclude-self-hash',
    NON_MANIFEST_OUTPUT_NAMES.every(
      (name) => !expectedTexts[name].includes(manifestExpectedIdentity.sha256),
    ),
    manifestExpectedIdentity.sha256,
  );
  structuralCheck(
    'manifest.script-identity',
    canonicalJson(expectedManifest.script) === canonicalJson(scriptIdentity),
    scriptIdentity.sha256,
  );
  structuralCheck(
    'ledger.evidence-manifest-match',
    canonicalJson(parsedExpected['evidence.json'].assertions)
        === canonicalJson(expectedManifest.assertions)
      && canonicalJson(parsedExpected['evidence.json'].summary.assertions)
        === canonicalJson(expectedManifest.assertionSummary),
    `${assertions.length} assertions`,
  );
  structuralCheck(
    'ledger.unique-and-passing',
    assertions.length === assertionSummary.total
      && assertionSummary.failed === 0
      && assertionSummary.uniqueIds === assertionSummary.total,
    `${assertionSummary.passed}/${assertionSummary.total}`,
  );
  structuralCheck(
    'residuals.runtime-open',
    parsedExpected['evidence.json'].residuals.length === 39
      && parsedExpected['evidence.json'].residuals.every(
        (entry) => entry.runtimeOpen === true && entry.runtimeClosed === false,
      ),
    '39 runtime-open residuals',
  );
  structuralCheck(
    'preview.fail-closed',
    parsedExpected['offline-replay-matrix.json'].preview.inputValidation.ok
        === true
      && parsedExpected['offline-replay-matrix.json'].preview.inputValidation
        .blockerCount === 0
      && offlineSteps.every((step) => step.questStepId === null)
      && offlinePreview.flags.compilerExecuted === false
      && offlinePreview.flags.databaseMutation === false
      && offlinePreview.flags.dbRowsCreated === 0,
    '22 synthetic preview steps',
  );
  structuralCheck(
    'd3d.raw-97-numeric',
    parsedExpected['camera-d3d-runtime-gates.json'].d3dNumericState.raw97
        .namedEnumAlias === null,
    'raw ordinal 0x97 alias null',
  );

  if (writeMode) {
    const preWriteShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(preWriteShape, outputDirectory);
    fs.mkdirSync(outputDirectory, { recursive: true });
    for (const name of OUTPUT_NAMES) {
      fs.writeFileSync(
        path.join(outputDirectory, name),
        expectedTexts[name],
        'utf8',
      );
    }
  }

  const readback = verifyExpectedOutputs(outputDirectory, expectedTexts);
  const outputIdentity = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      artifactIdentity(
        `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
        Buffer.from(expectedTexts[name], 'utf8'),
      ),
    ]),
  );
  const result = {
    mode: writeMode ? 'write' : 'readback',
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    assertions: assertionSummary,
    readback: {
      checked: readback.checked,
      matched: readback.matched,
      entries: readback.entries,
      manifestSelfExcluded: true,
      nonManifestFilesExcludeManifestHash: true,
      structuralChecks,
    },
    script: scriptIdentity,
    manifest: {
      bytes: manifestExpectedIdentity.bytes,
      lines: manifestExpectedIdentity.lines,
      sha256: manifestExpectedIdentity.sha256,
    },
    files: outputIdentity,
    counts: serializationCounts,
    residuals: residualCatalog.map((entry) => ({
      id: entry.id,
      sourceRound: entry.sourceRound,
      status: entry.e149Status,
      runtimeOpen: entry.runtimeOpen,
      area: entry.area,
    })),
    offlinePreview: {
      inputValidation: offlinePreview.inputValidation,
      sourceCounts: offlinePreview.sourceCounts,
      syntheticStepCount: offlineSteps.length,
      realQuestStepIds: 0,
      rowsCreated: 0,
      flags: offlinePreview.flags,
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
  process.stdout.write(stableJson(result));
}

  const cameraRuntimeResidualIds = [
    'E112-R04',
    'E112-R05',
    'E112-R06',
    'E112-R07',
    'E112-R08',
    'E112-R09',
    'E112-R10',
    'E112-R11',
  ];
  const doorRuntimeResidualIds = [
    'E112-R01',
    'E112-R02',
    'E112-R03',
    'E112-R12',
    'E112-R13',
    'E112-R14',
    'E112-R15',
    'E112-R16',
    'E112-R17',
    'E112-R18',
  ];
  const qstRuntimeResidualIds = residualCatalog
    .filter((entry) => entry.sourceRound === 'E114')
    .map((entry) => entry.id);

  const cameraDocument = {
    ...documentBase(
      OUTPUT_SCHEMAS['camera-d3d-runtime-gates.json'],
      'camera-d3d-runtime-gates',
    ),
    evidenceGrade: {
      overall: 'C',
      byteAndControlFlow: 'A',
      staticSemanticLabels: 'B',
      runtimeCameraAndD3d: 'C-open',
    },
    originalLocations: {
      clientBinary: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
      registrar: e112Camera.camera.registrar,
      functions: e112Camera.camera.functions,
      vtables: e112Camera.camera.vtables,
      objectLayouts: e112Camera.camera.objectLayouts,
      constructorsAndRegistrar:
        e112Camera.camera.constructorsAndRegistrar,
      collect: e112Camera.camera.collect,
      commit: e112Camera.camera.commit,
      handoff: e112Camera.camera.handoff,
      sorter: e112Camera.camera.sorter,
      projectAabb: e112Camera.camera.projectAabb,
      corrections: e112Camera.camera.corrections,
      closedBoundary: e112Camera.camera.boundary.closed,
      openBoundary: e112Camera.camera.boundary.open,
    },
    implementationRequirements:
      e112Evidence.implementationRequirements.filter((entry) => (
        [
          'E112-REQ-11',
          'E112-REQ-12',
          'E112-REQ-13',
          'E112-REQ-14',
          'E112-REQ-15',
          'E112-REQ-16',
        ].includes(entry.id)
      )),
    anchoredVerification: {
      upstreamE112Assertions: {
        total: e112Evidence.summary.total,
        passed: e112Evidence.summary.passed,
        failed: e112Evidence.summary.failed,
      },
      contractAnchors: cameraAnchorSummary,
      clientSpans: {
        niSortAdjustCtor: artifactIdentity(
          'gayax.bin#0x00491460',
          niSortCtor,
        ),
        niSortAdjustTraverse: artifactIdentity(
          'gayax.bin#0x005b1480',
          niSortTraverse,
        ),
        sorterCtor: artifactIdentity('gayax.bin#0x005ccac0', sorterCtor),
        sorterSort: artifactIdentity('gayax.bin#0x005ccba0', sorterSort),
        finalComparator: artifactIdentity(
          'gayax.bin#0x005cd110',
          finalComparator,
        ),
        lightingMaterial: artifactIdentity(
          'gayax.bin#0x00613f70',
          lightingMaterial,
        ),
      },
      niSortFlagAnchors: {
        zeroFlagAddress: '0x00491493',
        zeroFlagBytes: clientPe.readVirtual(0x0049_1493, 10).toString('hex'),
        oneFlagAddress: '0x0049_14a9',
        oneFlagBytes: clientPe.readVirtual(0x0049_14a9, 10).toString('hex'),
      },
    },
    d3dNumericState: {
      policy:
        'Raw numeric ordinals remain numeric until authoritative headers and runtime GPU capture close the mapping.',
      ordinals: [
        { raw: 0x89, decimal: 137, namedEnumAlias: null, pushSiteCount: 3 },
        { raw: 0x91, decimal: 145, namedEnumAlias: null, pushSiteCount: 3 },
        { raw: 0x93, decimal: 147, namedEnumAlias: null, pushSiteCount: 3 },
        { raw: 0x94, decimal: 148, namedEnumAlias: null, pushSiteCount: 4 },
        {
          raw: 0x97,
          decimal: 151,
          namedEnumAlias: null,
          shadowField: 'stateOwner+0x6a4',
        },
      ],
      lightingMaterialPushSites: d3dPushSites,
      lightingMaterialHistogram: {
        '0x89': 3,
        '0x91': 3,
        '0x93': 3,
        '0x94': 4,
      },
      lightingMaterialCalls: d3dC8Calls,
      lightingMaterialDirectCalls: d3dDirectCalls,
      raw97: {
        clientTextSites: raw97ClientSites.map((site) => hex(site)),
        writeSites: raw97Writes.map((entry) => ({
          site: hex(entry.site),
          bytes: entry.bytes,
        })),
        callSites: raw97Calls.map((entry) => ({
          site: hex(entry.site),
          bytes: entry.bytes,
        })),
        shadowField: e119D3d.numericOnlyPolicy.rawOrdinal151.shadowField,
        namedEnumAlias:
          e119D3d.numericOnlyPolicy.rawOrdinal151.namedEnumAlias,
        pathGates:
          e119D3d.numericOnlyPolicy.rawOrdinal151.pathGates,
        table: e119D3d.numericOnlyPolicy.rawOrdinal151.table,
      },
      canonicalStateBoundary:
        e112Camera.d3d.queueAndResourceBoundary.canonicalStateStrings,
    },
    runtimeGates: cameraRuntimeResidualIds.map((id) => residualById.get(id)),
    failureAssertions: [
      'Do not invent a canonical D3D enum alias for raw 0x89/0x91/0x93/0x94/0x97.',
      'Do not claim transparent membership, sorter camera binding, live mode transition or teardown from static constructor evidence.',
      'Do not claim GPU state order or pixel parity without a live device trace.',
    ],
    acceptance: [
      'Capture scene construction, camera switching, traversal/render and teardown timestamps.',
      'Trace transparent and opaque leaves through collect, occlusion membership, sorter +0x34 and projection.',
      'Map each numeric ordinal to an authoritative D3D8 enum or engine-specific resource and verify its live GPU effect.',
    ],
    residualIds: cameraRuntimeResidualIds,
    readonlyBoundary: READONLY_BOUNDARY,
  };

  const doorDocument = {
    ...documentBase(
      OUTPUT_SCHEMAS['door-event-runtime-gates.json'],
      'door-event-runtime-gates',
    ),
    evidenceGrade: {
      overall: 'C',
      byteAndControlFlow: 'A',
      staticSemanticLabels: 'B',
      runtimeDoorAndEvent: 'C-open',
    },
    originalLocations: {
      serverProcess: 'server/home/game/newworld/zoned/zoned',
      doorFunctions: e112Door.doorState.functions,
      handlerBinding: e112Door.doorState.e95OpcodeBinding,
      callGraph: e112Door.doorState.callGraph,
      state170Census: e112Door.doorState.state170Census,
      clientBinary: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
      clientDoorRequest: e112Door.clientDoorRequest,
      eventTable: e112Door.eventTable,
    },
    implementationRequirements:
      e112Evidence.implementationRequirements.filter((entry) => (
        [
          'E112-REQ-01',
          'E112-REQ-02',
          'E112-REQ-03',
          'E112-REQ-04',
          'E112-REQ-05',
          'E112-REQ-06',
          'E112-REQ-07',
          'E112-REQ-08',
          'E112-REQ-09',
          'E112-REQ-10',
        ].includes(entry.id)
      )),
    anchoredVerification: {
      upstreamE112Assertions: {
        total: e112Evidence.summary.total,
        passed: e112Evidence.summary.passed,
        failed: e112Evidence.summary.failed,
      },
      contractAnchors: doorAnchorSummary,
      doorFunctionCount: doorFunctions.length,
      state170Census: {
        write200: ['0x80f9feb'],
        write100: ['0x806216a', '0x80fa00f'],
        category11: ['0x80f9fd2'],
      },
      attackableCategories: attackableCensus,
      clientProducer: {
        address: '0x004502c0',
        bytes: producerSpan.length,
        sha256: sha256(producerSpan),
        directCallers: producerCallers.map((site) => hex(site)),
        u16TextHits: opcode8002Hits.length,
        u32TextHits: 0,
        builderInstructionAddress: '0x00450301',
        builderInstructionBytes: '66c74424080280',
        guardBytes: '837e34647e5e',
      },
      eventDatabase: {
        table: eventTruth.table,
        files: eventTruth.files,
        schema: eventTruth.schema,
        rows: eventTruth.rows,
        spawnGroupEventIdCensus:
          e112Door.eventTable.spawnGroupEventIdCensus,
        spawnGroupRowsChecked: spawnGroupRows.length,
        spawnGroupNonZeroEventIds:
          spawnGroupRows.filter((row) => row.EventID !== 0).length,
      },
    },
    runtimeGates: doorRuntimeResidualIds.map((id) => residualById.get(id)),
    failureAssertions: [
      'Do not infer live caller selection, optional frame +0x06 semantics or null-context tolerance from static callers.',
      'Do not create Event rows from zero SpawnGroup EventIDs or claim live Event execution.',
      'Do not claim runtime LinkMob reachability from a zero direct/literal call census.',
    ],
    acceptance: [
      'Capture one real door request from actor/input through caller site, 12-byte 0x8002 frame and DoUpChangeTarget.',
      'Capture valid and empty-context frames and observe exact target-missing, corpse and door branch outcomes.',
      'Provide a valid isolated Event corpus and record the resulting trigger timeline.',
    ],
    residualIds: doorRuntimeResidualIds,
    readonlyBoundary: READONLY_BOUNDARY,
  };

  const manualAnchorEvidence = [
    ['E149-M01', 'qsttool comp (quest_id) [-w]'],
    ['E149-M02', '실제로 db나 string file에 write는 하지 않고'],
    ['E149-M03', 'quest title          : 36 bytes'],
    ['E149-M04', 'quest description1,2 : 210 bytes'],
    ['E149-M05', 'queststep description: 254 bytes'],
    ['E149-M06', 'queststep question   : 254 bytes'],
    ['E149-M07', 'queststep answer     : 63 bytes'],
    ['E149-M08', '실제 QuestStepID는 별도 공식에 의해 자동으로 정해짐'],
  ].map(([id, phrase]) => ({
    id,
    phrase,
    present: qstManualText.includes(phrase),
  }));
  const qstDocument = {
    ...documentBase(
      OUTPUT_SCHEMAS['qst-compiler-db-contract.json'],
      'qst-compiler-db-contract',
    ),
    evidenceGrade: {
      overall: 'B/C',
      qstAndDatabaseBytes: 'A',
      staticEngineContract: 'B',
      compilerAndRuntimeReplay: 'C-open',
    },
    originalLocations: {
      serverBinary: 'server/home/game/newworld/zoned/zoned',
      qstDirectory: '/game/newworld/zoned/qst_files',
      qstAndManualFiles: Object.fromEntries(
        Object.entries(rawExtraction.gameFiles).map(([key, value]) => [
          key,
          publicRawQstFile(value),
        ]),
      ),
      dispatchFunctions: e114Contract.dispatchFunctions,
      compiledFunctionCount: e114Contract.functions.length,
      callEdgeCount: e114Contract.callEdges.length,
      sqlStringCount: Object.keys(e114Contract.tables.sqlStrings).length,
      extraCompiledFunctions: extraZonedFunctions,
    },
    qstSources: {
      parsed: qstParsed,
      totalSteps: allQstSteps.length,
      inputClasses: uniqueSorted(
        allQstSteps.map((step) => step.inputTypeAlias),
      ),
      rawGiveItemAliasSteps: allQstSteps.filter(
        (step) => step.inputTypeRaw === 'item',
      ).length,
      stepInputTypes: allQstSteps.map((step) => step.inputTypeAlias),
    },
    manualAndCompiler: {
      file: publicRawQstFile(rawExtraction.gameFiles.qst_manual),
      tagCount: manualTags.length,
      tags: manualTags,
      duplicateLaterUseTags: manualTags
        .filter((entry) => [18, 19, 20].includes(entry.id))
        .map((entry) => entry.name),
      byteLimits: {
        title: 36,
        description: 210,
        stepDescription: 254,
        question: 254,
        answer: 63,
      },
      anchorEvidence: manualAnchorEvidence,
      compileQuestMake: {
        file: publicRawQstFile(rawExtraction.gameFiles.compilequest_make),
        content: compileMakeText,
      },
      compilerPresent: {
        compilequestC: false,
        qsttool: false,
        qstFilesQsttool: false,
      },
      blockers: COMPILE_BLOCKERS,
      executionFlags: OFFLINE_FLAGS,
    },
    databaseTruth: {
      deployedFiles: {
        newQuest: newQuestTruth.files,
        newQuestStep: newQuestStepTruth.files,
        event: eventTruth.files,
        iCharQuest: {
          frm: publicRawFile(rawExtraction.charDevExtraction.files.icharquest_frm),
          myd: publicRawFile(rawExtraction.charDevExtraction.files.icharquest_myd),
          myi: publicRawFile(rawExtraction.charDevExtraction.files.icharquest_myi),
        },
      },
      newQuest: newQuestTruth,
      newQuestStep: newQuestStepTruth,
      event: eventTruth,
      iCharQuest: {
        schema: {
          mysqlVersionId: iCharQuestDefinition.mysqlVersionId,
          ioSize: iCharQuestDefinition.ioSize,
          recordLength: iCharQuestDefinition.recordLength,
          columnCount: iCharQuestDefinition.columns.length,
          columns: iCharQuestDefinition.columns,
        },
        physicalRows: iCharQuestRows,
        canonicalCharDevSqlColumns: canonicalICharQuestColumns,
        schemaDrift: {
          deployedColumns: iCharQuestDefinition.columns.length,
          canonicalColumns: canonicalICharQuestColumns.length,
          deployedHasQuestStepSlots: Object.hasOwn(
            iCharOffsets,
            'QuestStepID12',
          ),
          canonicalHasQuestStepSlots:
            canonicalICharQuestColumns.includes('QuestStepID12'),
        },
      },
      npcSpawn: {
        recordLength: npcSpawnDefinition.recordLength,
        columnCount: npcSpawnDefinition.columns.length,
        rows: npcSpawnRows.length,
        questerRows: questerNpcRows.length,
        providerRows: providerNpcRows.length,
        missingSpawnGroupJoins: missingSpawnGroupJoins.length,
        questerMappingSummary,
        providerMapping,
      },
      spawnGroup: {
        recordLength: spawnGroupDefinition.recordLength,
        columnCount: spawnGroupDefinition.columns.length,
        rows: spawnGroupRows.length,
        eventIdNonZero: spawnGroupRows.filter((row) => row.EventID !== 0).length,
      },
      mob: {
        recordLength: mobDefinition.recordLength,
        columnCount: mobDefinition.columns.length,
        activeCatalogCount: mobCatalog.length,
      },
    },
    e114StaticEngine: {
      upstreamAssertions: {
        total: e114Manifest.assertions.summary.total,
        passed: e114Manifest.assertions.summary.passed,
        failed: e114Manifest.assertions.summary.failed,
      },
      sqlStrings: e114Contract.tables.sqlStrings,
      persistence: e114Contract.persistenceState,
      providerLifecycle: e114Contract.providerLifecycle,
      inputTypes: e114InputReward.inputTypes,
      outputTypes: e114InputReward.outputTypes,
      matcherContract: e114InputReward.matcherContract,
      rewardContract: e114InputReward.rewardContract,
      producerContracts: e114InputReward.producerContracts,
      stateMachine: e114InputReward.stateMachine,
      findings: e114Contract.findings,
      residuals: e114Contract.residuals,
      implementationRequirements: e114Contract.implementationRequirements,
      inputRewardImplementationRequirements:
        e114InputReward.implementationRequirements,
    },
    runtimeGates: qstRuntimeResidualIds.map((id) => residualById.get(id)),
    failureAssertions: [
      'Do not assign QuestStepID values or provenance while compilequest.c and qsttool are absent.',
      'Do not emit NewQuest, NewQuestStep or Event rows from the empty MYD files or zero EventIDs.',
      'Do not claim replay from historical ICharQuest error logs.',
      'Do not treat synthetic offline preview as executed server behavior.',
    ],
    acceptance: [
      'Provide compilequest.c or an authoritative QST-to-NewQuest/NewQuestStep mapping and verify every generated ID.',
      'Load valid isolated rows and capture read/save SQL, slot round trips, rewards, failures and concurrency.',
      'Replay the 22 source steps with live packets, inventory, level changes and deployed-schema persistence.',
    ],
    residualIds: qstRuntimeResidualIds,
    readonlyBoundary: READONLY_BOUNDARY,
  };

  const offlineReplayDocument = {
    ...documentBase(
      OUTPUT_SCHEMAS['offline-replay-matrix.json'],
      'offline-replay-matrix',
    ),
    evidenceGrade: {
      offlinePreview: 'A/B',
      liveRuntimeReplay: 'C/D-open',
    },
    preview: offlinePreview,
    previewInvariants: {
      sourceCounts: offlinePreview.sourceCounts,
      inputValidation: offlinePreview.inputValidation,
      syntheticIdPolicy: offlinePreview.syntheticIdPolicy,
      compileBlockers: offlinePreview.compileBlockers,
      flags: offlinePreview.flags,
      stepCount: offlineSteps.length,
      realQuestStepIdsAssigned: 0,
      rowsToWriteTotal: 0,
      databaseMutation: false,
    },
    failureRules: OFFLINE_INPUT_FAILURE_RULES.map((entry) => ({ ...entry })),
    compilerAndDatabasePolicy: {
      failClosed: true,
      compilerExecuted: false,
      qsttoolExecuted: false,
      realCompileExecuted: false,
      writePerformed: false,
      databaseMutation: false,
      dbRowsCreated: 0,
      questStepIdPolicy: 'null',
    },
    runtimeReplay: {
      status: e115Replay.status,
      execution: e115Replay.execution,
      nonExecutionStatement: e115Replay.nonExecutionStatement,
      qstToDatabaseMapping: e115Replay.qstToDatabaseMapping,
      prerequisites: e115Replay.prerequisites,
      unexecutedReplayPlan: e115Replay.unexecutedReplayPlan,
      exitCriteria: e115Replay.exitCriteria,
    },
    runtimeBlocker,
    historicalCorpus: {
      root: historicalCorpus.root,
      totalFiles: historicalCorpus.totalFiles,
      syslogFiles: historicalCorpus.syslogFiles,
      auxiliaryFiles: historicalCorpus.auxiliaryFiles,
      syslogBytes: historicalCorpus.syslogBytes,
      totalBytes: historicalCorpus.totalBytes,
      aggregateSha256: historicalCorpus.aggregateSha256,
      tokenCounts: historicalCorpus.tokenCounts,
      exactHits: historicalCorpus.exactHits.map((entry) => ({
        fileName: entry.fileName,
        fileBytes: entry.fileBytes,
        fileSha256: entry.fileSha256,
        line: entry.line,
        offset: entry.offset,
        lineByteStart: entry.lineByteStart,
        lineByteEndInclusive: entry.lineByteEndInclusive,
        text: entry.text,
      })),
      interpretation: historicalCorpus.interpretation,
      replayEvidence: false,
    },
    summary: {
      offlineQuests: offlinePreview.sourceCounts.quests,
      offlineSteps: offlinePreview.sourceCounts.steps,
      offlineBlockers: offlinePreview.inputValidation.blockerCount,
      compileBlockers: offlinePreview.compileBlockers.length,
      runtimeReplayBlocked: runtimeBlocker.runtimeReplayBlocked,
      runtimeReplayExecuted: runtimeBlocker.runtimeReplayExecuted,
      liveBehaviorInferred: runtimeBlocker.liveBehaviorInferred,
      unexecutedReplaySteps: e115Replay.unexecutedReplayPlan.filter(
        (entry) => !entry.executed,
      ).length,
      residualRuntimeOpen: residualSummary.runtimeOpen,
    },
    residualIds: residualSummary.ids,
    readonlyBoundary: READONLY_BOUNDARY,
  };

  const consumableMatrixRows = [
    {
      id: 'E149-C01',
      capability: 'camera-sorter-static-ordering',
      routes: ['RR-07', 'RR-14'],
      status: 'static-ready-fail-closed',
      originalLocations: [
        '0x005ccac0 sorter ctor',
        '0x005ccba0 sorter_sort',
        '0x005cd080 final_group_sort',
        '0x005cd110 final_comparator',
      ],
      allowedConsumption: [
        'sorter +0x34 initial zero',
        'Z -> Y -> X grouping before final comparator',
        'tail-to-head sorter replay',
      ],
      blockedClaims: [
        'transparent occlusion membership',
        'live sorter camera binding and lifetime',
      ],
      residualIds: ['E112-R04', 'E112-R05', 'E112-R06', 'E112-R07', 'E112-R08'],
      acceptance:
        'Fixture and frame trace must match mode transition, pointer bindings and transparent leaf membership.',
    },
    {
      id: 'E149-C02',
      capability: 'd3d-numeric-dispatch',
      routes: ['RR-07', 'RR-16'],
      status: 'static-ready-numeric-only',
      originalLocations: [
        '0x00613f70 numeric dispatch',
        '0x006077d0 shadow helper',
        '0x0060f810 setter helper',
        '0x00614360 renderer queue/resource helper',
      ],
      allowedConsumption: [
        'raw 0x89/0x91/0x93/0x94 push-site and +0xc8 call identities',
        'raw 0x97 write/call paths with shadow field stateOwner+0x6a4',
      ],
      blockedClaims: [
        'canonical D3D8 enum naming',
        'live device cap/format/draw order and pixel result',
      ],
      residualIds: ['E112-R09', 'E112-R10', 'E112-R11'],
      acceptance:
        'Authoritative header ABI plus live setter/GPU capture per ordinal.',
    },
    {
      id: 'E149-C03',
      capability: 'door-wire-and-server-state',
      routes: ['RR-07', 'RR-16'],
      status: 'static-ready-runtime-gated',
      originalLocations: [
        'gayax.bin 0x004502c0 producer',
        'zoned 0x0806aea8 DoUpChangeTarget',
        'zoned 0x080f9f88 change_object_status_announce',
        'zoned 0x080620f8 tick_object_door_manage',
      ],
      allowedConsumption: [
        '12-byte frame prefix/length/opcode/source/target layout',
        'four direct caller sites and switch-case labels',
        'category-11 state 0x100/0x200 transition and strict >9s reset',
        'category 11 excluded from attackability',
      ],
      blockedClaims: [
        'live actor path and switch-case selection',
        'semantic meaning of optional frame +0x06 and null-context behavior',
      ],
      residualIds: ['E112-R01', 'E112-R02', 'E112-R03'],
      acceptance:
        'A real request capture must bind actor, caller, 12 bytes and server branch outcome.',
    },
    {
      id: 'E149-C04',
      capability: 'event-empty-table-policy',
      routes: ['RR-16'],
      status: 'static-ready-no-data-fabrication',
      originalLocations: [
        '/lib/mysql/NewWorld/Event.frm',
        '/lib/mysql/NewWorld/Event.MYD',
        '/lib/mysql/NewWorld/SpawnGroup.MYD',
      ],
      allowedConsumption: [
        'Event schema: 11 columns / 39-byte rows',
        'Event.MYD: 0 physical rows',
        'all 32,069 SpawnGroup EventIDs equal zero',
      ],
      blockedClaims: [
        'live Event execution',
        'synthetic Event rows derived from zero EventIDs',
      ],
      residualIds: ['E112-R13'],
      acceptance:
        'A separate authoritative Event corpus and captured trigger timeline.',
    },
    {
      id: 'E149-C05',
      capability: 'qst-source-corpus-and-compiler-gap',
      routes: ['RR-14', 'RR-16'],
      status: 'static-ready-fail-closed',
      originalLocations: [
        '/game/newworld/zoned/qst_files/*.qst',
        '/game/newworld/zoned/qst_files/qsttool_manual.txt',
        '/game/newworld/zoned/compilequest.make',
      ],
      allowedConsumption: [
        'QST 100/124/125: 22 steps and seven input aliases',
        '33 manual tags, duplicate TAG_LATERUSE1 18/19/20 and byte limits',
        'compile command, absent compiler paths and seven explicit blockers',
      ],
      blockedClaims: [
        'real QuestStepID derivation',
        'QST-to-NewQuest/NewQuestStep row emission',
      ],
      residualIds: ['E114-R12', 'E114-R19'],
      acceptance:
        'Authoritative compiler or mapping plus one-to-one row ledger.',
    },
    {
      id: 'E149-C06',
      capability: 'quest-database-and-mappings',
      routes: ['RR-14'],
      status: 'static-ready-runtime-gated',
      originalLocations: [
        '/lib/mysql/NewWorld/NewQuest.*',
        '/lib/mysql/NewWorld/NewQuestStep.*',
        '/lib/mysql/NewWorld/NPCSpawn.*',
        '/lib/mysql/NewWorld/SpawnGroup.*',
        '/lib/mysql/CharDev/ICharQuest.*',
      ],
      allowedConsumption: [
        'exact deployed schemas and row counts',
        '20 QST Quester rows, 10 Mob/Quester mappings and one provider row',
        'deployed 17-column ICharQuest versus canonical 8-column DDL drift',
        'two physical ICharQuest rows with 12 zero step slots',
      ],
      blockedClaims: [
        'live read/save SQL round trip',
        'migration ordering or historical-state attribution',
      ],
      residualIds: [
        'E114-R01',
        'E114-R02',
        'E114-R15',
        'E114-R19',
        'E114-R21',
      ],
      acceptance:
        'Isolated deployed-schema database replica with hashed read/save and migration evidence.',
    },
    {
      id: 'E149-C07',
      capability: 'quest-matcher-reward-producers',
      routes: ['RR-14', 'RR-16'],
      status: 'static-fixture-ready-runtime-gated',
      originalLocations: [
        '0x080b14d4 is_matched_stepinput',
        '0x080b24d0 handle_queststep_reward',
        '0x080b3c60 quest_input_item_money',
        '0x080b3d8c quest_input_killnpc',
        '0x080b3efc quest_input_gotommm',
        '0x080b1ef4 process_stepinput_runningquest',
      ],
      allowedConsumption: [
        'nine input types and return-code distinctions',
        'reward order and ignored fields',
        'kill/goal slot caps and strict goal boundary',
        'terminal/next/cleanup/save ordering',
      ],
      blockedClaims: [
        'unsafe negative/out-of-range slot behavior in production',
        'duplicate reward exposure or rollback policy without runtime evidence',
      ],
      residualIds: [
        'E114-R03',
        'E114-R04',
        'E114-R05',
        'E114-R06',
        'E114-R07',
        'E114-R08',
        'E114-R09',
        'E114-R10',
        'E114-R11',
        'E114-R13',
        'E114-R14',
      ],
      acceptance:
        'Live wire, inventory, failure-injection and persistence fixtures close each flagged boundary.',
    },
    {
      id: 'E149-C08',
      capability: 'quest-client-ui-and-protocol-tail',
      routes: ['RR-14', 'RR-16'],
      status: 'blocked-runtime',
      originalLocations: [
        'client 0x10a/0x10b -> 0x19d/0x19e',
        'seven client quest request builders',
        'six dynamic-length builders',
      ],
      allowedConsumption: [
        'static selector/routing and uninitialized-tail diagnostics',
        'static dynamic-length overflow inventory',
      ],
      blockedClaims: [
        'live UI state and selector-132 outcome',
        'wire tail bytes and server tolerance',
      ],
      residualIds: ['E114-R16', 'E114-R17', 'E114-R18'],
      acceptance:
        'Packet capture with varied stack prefill plus maximum-length response tests.',
    },
    {
      id: 'E149-C09',
      capability: 'runtime-and-web-parity',
      routes: ['RR-07', 'RR-14', 'RR-16'],
      status: 'blocked-runtime',
      originalLocations: [
        'recorded test.gayax.com / 192.168.150.128 probe',
        'local VMware lifecycle log',
      ],
      allowedConsumption: [
        'blocked-state metadata and historical log hit locations',
      ],
      blockedClaims: [
        'runtime replay executed',
        'historical log equals live replay',
        'Web product consumes frozen contracts or matches original pixels',
      ],
      residualIds: ['E112-R17', 'E112-R18', 'E114-R20', 'E114-R21'],
      acceptance:
        'Disposable replay environment, immutable artifacts, product adapter diff and pixel/state regression.',
    },
    {
      id: 'E149-C10',
      capability: 'dynamic-linkmob-scatter-join-boundary',
      routes: ['RR-07', 'RR-14', 'RR-16'],
      status: 'blocked-runtime',
      originalLocations: [
        'E112 LinkMob direct/literal call census',
        'E112 scatter/join/specials static census',
      ],
      allowedConsumption: [
        'zero direct/literal LinkMob calls is only a negative static fact',
        'scatter/join/specials census identifies unresolved diagnostics only',
      ],
      blockedClaims: [
        'absence of computed indirect LinkMob calls',
        'authoritative runtime scatter/join/specials resolution',
        'runtime fallback ordering for unresolved diagnostics',
      ],
      residualIds: [
        'E112-R12',
        'E112-R14',
        'E112-R15',
        'E112-R16',
      ],
      acceptance:
        'Computed-call coverage plus a captured scene trace binding scatter/join/specials records, fallback branch and final object state.',
    },
  ];
  const consumableMatrixDocument = {
    ...documentBase(
      OUTPUT_SCHEMAS['consumable-matrix.json'],
      'consumable-matrix',
    ),
    purpose:
      'Forward-consumption matrix that allows static evidence to guide implementation while keeping every runtime claim fail-closed.',
    principle:
      'No product behavior is treated as original parity unless its original location, implementation requirement, fixture, and runtime acceptance gate are explicit.',
    evidenceGrade: {
      bytesAndSchemas: 'A',
      staticInterpretation: 'B',
      runtimeAndPixelParity: 'C/D-open',
    },
    rows: consumableMatrixRows,
    consumableFacts: {
      qstSources: {
        questIds: [100, 124, 125],
        steps: 22,
        inputTypes: [
          'getitem',
          'giveitem',
          'gotonpc',
          'killnpc',
          'levelup',
          'money',
          'qna',
        ],
        rawItemAliasSteps: 2,
      },
      database: {
        questerRows: 20,
        providerRows: 1,
        mobCatalog: 4_350,
        iCharQuestRows: 2,
        iCharQuestSlotsAllZero: true,
        newQuestRows: 0,
        newQuestStepRows: 0,
        eventRows: 0,
      },
      door: {
        frameBytes: 12,
        opcode: '0x8002',
        directCallers: 4,
        state200Writers: 1,
        strictResetSecondsGreaterThan: 9,
        attackableCategories: [1, 5, 6, 10, 12],
      },
      d3d: {
        lightingMaterialImmediateSites: 13,
        lightingMaterialTargetCalls: 10,
        raw97Writes: 4,
        raw97Calls: 4,
        canonicalAliasClosed: false,
      },
    },
    blockedCapabilities: [
      'live client/server/database replay',
      'D3D canonical state mapping and GPU pixel parity',
      'Event execution with supplied empty data',
      'QST compile with real QuestStepID and DB row emission',
      'Web product claim of original parity',
    ],
    guardrails: [
      'Consume only facts listed under allowedConsumption; keep all blockedClaims open.',
      'Do not fabricate DB rows, enum aliases, QuestStepIDs, Event rows or runtime evidence.',
      'Re-run the frozen E112/E114/E149 verifiers before consuming revised evidence.',
      'Require runtime acceptance for each residual before closing a forward feature gate.',
    ],
    counts: {
      rows: consumableMatrixRows.length,
      staticReady: consumableMatrixRows.filter(
        (entry) => entry.status.startsWith('static-'),
      ).length,
      blockedRuntime: consumableMatrixRows.filter(
        (entry) => entry.status === 'blocked-runtime',
      ).length,
      residualRuntimeOpen: residualSummary.runtimeOpen,
    },
    residualIds: residualSummary.ids,
    readonlyBoundary: READONLY_BOUNDARY,
  };

  const artifactIndex = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [name, `${OUTPUT_DIRECTORY_RELATIVE}/${name}`]),
  );
  const findingList = [
    {
      id: 'E149-F01',
      area: 'camera-and-sort',
      grade: 'C',
      statement:
        'NiSort/sorter function spans, constructor flags, Z->Y->X order and tail-to-head replay are byte-exact; transparent membership, camera binding and timing remain runtime-open.',
      residualIds: ['E112-R04', 'E112-R05', 'E112-R06', 'E112-R07', 'E112-R08'],
    },
    {
      id: 'E149-F02',
      area: 'd3d-numeric-state',
      grade: 'C',
      statement:
        'Thirteen raw ordinal push sites, ten target +0xc8 calls and four raw-0x97 write/call paths are exact; raw 0x97 remains numeric with alias null.',
      residualIds: ['E112-R09', 'E112-R10', 'E112-R11'],
    },
    {
      id: 'E149-F03',
      area: 'door-protocol',
      grade: 'C',
      statement:
        'Client 12-byte opcode 0x8002 builder, four direct callers and server DoUpChangeTarget are statically linked; actor ingress and optional +0x06 remain unobserved.',
      residualIds: ['E112-R01', 'E112-R02', 'E112-R03'],
    },
    {
      id: 'E149-F04',
      area: 'event-table',
      grade: 'B',
      statement:
        'Event has 11 columns and 39-byte rows but zero physical rows; all 32,069 SpawnGroup EventIDs are zero, so no Event timeline can be constructed.',
      residualIds: ['E112-R13'],
    },
    {
      id: 'E149-F05',
      area: 'qst-compiler-and-preview',
      grade: 'B/C',
      statement:
        'Three QST sources parse to 22 steps and seven aliases, while compilequest.c/qsttool are absent; offline preview is fail-closed with null QuestStepID and zero DB rows.',
      residualIds: ['E114-R12', 'E114-R19'],
    },
    {
      id: 'E149-F06',
      area: 'quest-database-and-mappings',
      grade: 'B',
      statement:
        'NPCSpawn yields 20 Quester rows and one provider row with exact Mob/SpawnGroup mappings; deployed ICharQuest has 17 columns and two zero-slot rows versus an 8-column canonical DDL.',
      residualIds: ['E114-R01', 'E114-R02', 'E114-R15'],
    },
    {
      id: 'E149-F07',
      area: 'quest-engine-static-contract',
      grade: 'B',
      statement:
        'All 48 E114 functions, 95 call edges, 16 SQL strings, nine input types and reward/producer/state-machine rules re-anchor exactly; runtime failure and persistence effects remain open.',
      residualIds: qstRuntimeResidualIds,
    },
    {
      id: 'E149-F08',
      area: 'runtime-boundary',
      grade: 'D',
      statement:
        'Recorded SSH failed, zero VMs were running and the local VMware log ends suspended; 119 historical files contain three exact diagnostic hits but are not live replay evidence.',
      residualIds: ['E112-R17', 'E112-R18', 'E114-R20', 'E114-R21'],
    },
  ];

  const serializationCounts = {
    coreInputs: Object.keys(loadedInputs).length,
    frozenScripts: frozenScripts.length,
    upstreamDirectories: FROZEN_OUTPUT_SPECS.length,
    upstreamFiles: upstreamFiles.length,
    e112CameraAnchors: {
      raw: cameraAnchorSummary.rawMatched,
      entry: cameraAnchorSummary.entryMatched,
    },
    e112DoorAnchors: {
      raw: doorAnchorSummary.rawMatched,
      entry: doorAnchorSummary.entryMatched,
    },
    e114Functions: e114FunctionsMatched,
    e114CallEdges: e114EdgesMatched,
    qstFiles: 4,
    qstParsed: 3,
    qstSteps: allQstSteps.length,
    manualTags: manualTags.length,
    newQuestRows: newQuestTruth.rows.physicalRowCount,
    newQuestStepRows: newQuestStepTruth.rows.physicalRowCount,
    eventRows: eventTruth.rows.physicalRowCount,
    iCharQuestRows: iCharQuestRows.length,
    npcSpawnRows: npcSpawnRows.length,
    spawnGroupRows: spawnGroupRows.length,
    questerRows: questerNpcRows.length,
    providerRows: providerNpcRows.length,
    offlinePreviewSteps: offlineSteps.length,
    offlinePreviewRealIds: 0,
    residualRuntimeOpen: residualSummary.runtimeOpen,
    residualRuntimeClosed: residualSummary.runtimeClosed,
    assertionLedger: assertions.length,
  };
  const e114StaticResidualIds = uniqueSorted([
    ...e114Contract.residuals.map((entry) => entry.id),
    ...e114InputReward.residuals.map((entry) => entry.id),
  ]);

  const evidenceDocument = {
    ...documentBase(OUTPUT_SCHEMAS['evidence.json'], 'evidence'),
    title:
      'E149 E112/E114 runtime residual closure: camera/D3D, door/Event, QST DB and offline replay',
    evidenceGrade: {
      overall: 'B/C-static-runtime-open',
      A: 'file, filesystem, database row, instruction-byte and hash identity',
      B: 'static behavioral labels tied to anchored bytes',
      C: 'live camera, D3D, door, Event, QST, persistence and protocol behavior',
      D: 'Web consumption and pixel parity',
    },
    findings: findingList,
    summary: {
      assertions: assertionSummary,
      counts: serializationCounts,
      runtimeReplayBlocked: runtimeBlocker.runtimeReplayBlocked,
      runtimeReplayExecuted: runtimeBlocker.runtimeReplayExecuted,
      liveBehaviorInferred: runtimeBlocker.liveBehaviorInferred,
    },
    assertions,
    residualSummary,
    residuals: residualCatalog,
    upstreamDependencySummary: {
      e112: {
        assertions: e112Evidence.summary,
        residuals: e112Evidence.residuals.length,
      },
      e114: {
        assertions: e114Manifest.assertions.summary,
        staticContractResiduals: e114StaticResidualIds.length,
        runtimeResidualCatalog: qstRuntimeResidualIds.length,
        staticOnlyResidualIds: e114StaticResidualIds,
      },
      e115: {
        status: e115Evidence.status,
        assertionsRecordedInManifest: true,
        residualSummary: e115Evidence.residualSummary,
      },
      e119: {
        runtimeResidualsClosed:
          e119Residuals.dispositionSummary.runtimeResidualsClosed,
        refinements: e119ResolutionById.size,
      },
    },
    artifactIndex,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    runtimeBoundary: {
      runtimeReplayBlocked: runtimeBlocker.runtimeReplayBlocked,
      runtimeReplayExecuted: runtimeBlocker.runtimeReplayExecuted,
      liveBehaviorInferred: runtimeBlocker.liveBehaviorInferred,
      vmwareLastState:
        runtimeBlocker.lifecycleLog.lastObservedExecutionState,
      historicalReplayEvidence: false,
    },
    readonlyBoundary: READONLY_BOUNDARY,
  };

  finalizeE149Outputs();
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  runMain();
}





