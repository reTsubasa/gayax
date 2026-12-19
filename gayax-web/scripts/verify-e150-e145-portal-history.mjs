#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

export const WORK_ITEM = 'E150';
export const ISSUE = 122;
export const ROUND_DATE = '2026-12-19';
export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';

export const E145_ARTIFACT_NAMES = Object.freeze([
  'closure-contract.json',
  'closure-contract.md',
  'manifest.json',
  'original-evidence.json',
]);
export const E150_ARTIFACT_NAMES = Object.freeze([
  'history-verification.json',
  'history-verification.md',
  'manifest.json',
  'residual-register.json',
]);
export const E145_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e145-portal-runtime-evidence-closure';
export const E150_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e150-e145-portal-history';
export const FIXTURE_DIRECTORY_RELATIVE =
  'gayax-web/fixtures/e145-portal-runtime-evidence-closure/source-observation-v1';
export const E145_GENERATOR_RELATIVE =
  'gayax-web/scripts/verify-e145-portal-runtime-evidence-closure.mjs';
export const E150_SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e150-e145-portal-history.mjs';
export const E150_TEST_RELATIVE =
  'gayax-web/test/e150-e145-portal-history.test.js';
export const E150_REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-122-E150-E145历史源码观察fixture与漂移诊断.md';

export const E145_OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e145-portal-runtime-evidence-closure',
);
export const E150_OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e150-e145-portal-history',
);
export const FIXTURE_DIRECTORY = path.join(
  projectRoot,
  'fixtures',
  'e145-portal-runtime-evidence-closure',
  'source-observation-v1',
);
export const E145_GENERATOR_PATH = path.join(
  projectRoot,
  'scripts',
  'verify-e145-portal-runtime-evidence-closure.mjs',
);

export const E145_ARTIFACT_PINS = Object.freeze({
  'closure-contract.json': Object.freeze({
    path:
      'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/closure-contract.json',
    role: 'archived closure contract document',
    bytes: 78_495,
    lines: 2_908,
    sha256:
      '5c64f67025f07c1d1fc3dfade09d99558a49c442c65e15ba2f42dc08f8e46d0a',
    outputSetMember: true,
  }),
  'closure-contract.md': Object.freeze({
    path:
      'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/closure-contract.md',
    role: 'archived closure contract markdown',
    bytes: 21_211,
    lines: 203,
    sha256:
      'a06cbe6a8955a100b362e6e5ab498c9fbf40d946365e23cc40be4e34e0f90a2e',
    outputSetMember: true,
  }),
  'manifest.json': Object.freeze({
    path:
      'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/manifest.json',
    role: 'self-excluded archive manifest',
    bytes: 19_517,
    lines: 526,
    sha256:
      'df62a8497deff5daf7388609e5169949a4876849b0d50400b604656f70a441ae',
    outputSetMember: false,
  }),
  'original-evidence.json': Object.freeze({
    path:
      'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/original-evidence.json',
    role: 'archived static evidence document',
    bytes: 873_040,
    lines: 26_505,
    sha256:
      '4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732',
    outputSetMember: true,
  }),
});

export const FIXTURE_INDEX_PIN = Object.freeze({
  bytes: 12_716,
  lines: 347,
  sha256:
    'd966ae9808b2a458ff4f0af062e53b43dcf6adaeb9b98d6e50e4422b0e129290',
});

export const HISTORICAL_GENERATOR_PIN = Object.freeze({
  path: E145_GENERATOR_RELATIVE,
  bytes: 284_219,
  lines: 8_679,
  sha256:
    'bec20a8a2c41c14d4d90a39f158dee4d9c0f290b5233ac48a36a80170d1167fa',
});

export const FIXTURE_SOURCE_SPECS = Object.freeze([
  Object.freeze({
    key: 'worlds',
    path: 'gayax-web/src/worlds.js',
    fixturePath: 'source/gayax-web/src/worlds.js',
    role: 'current-web-36-portal-gate-projection',
    bytes: 33_415,
    lines: 1_032,
    sha256:
      '288502ee34d2eac170999119912fb8b82a0570202926bb350325cc479d4adc2a',
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  }),
  Object.freeze({
    key: 'worldRenderer',
    path: 'gayax-web/public/world-renderer.js',
    fixturePath: 'source/gayax-web/public/world-renderer.js',
    role: 'current-web-portal-render-preload-draw-filters',
    bytes: 561_013,
    lines: 17_718,
    sha256:
      '1f6fb8c03a24afb35e70c5ee78b76020dc9d2ccb0d6dcaa1d404ff2450b15fb0',
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  }),
  Object.freeze({
    key: 'portalAssets',
    path: 'gayax-web/src/portal-assets.js',
    fixturePath: 'source/gayax-web/src/portal-assets.js',
    role: 'current-web-portal-asset-allowlist',
    bytes: 3_427,
    lines: 126,
    sha256:
      '4e3ca41c757ba6be67499fef8aece374c859a614caea4bfcf46707ae077e8569',
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  }),
  Object.freeze({
    key: 'server',
    path: 'gayax-web/src/server.js',
    fixturePath: 'source/gayax-web/src/server.js',
    role: 'current-web-portal-routes',
    bytes: 65_960,
    lines: 2_075,
    sha256:
      '4d8eb355d2107647f6fc6cae18c985bf72fe0118e4ecd10d0d1b64a718c5ff0f',
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  }),
  Object.freeze({
    key: 'portalImporter',
    path: 'gayax-web/scripts/import-gayax-portal-assets.js',
    fixturePath: 'source/gayax-web/scripts/import-gayax-portal-assets.js',
    role: 'current-portal-nif-importer',
    bytes: 36_262,
    lines: 1_074,
    sha256:
      'afe156ee98a0f6ee4737b83a63c46970c81d1ee05aed93163a44528638b72aa1',
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  }),
  Object.freeze({
    key: 'sceneCollision',
    path: 'gayax-web/src/scene-collision.js',
    fixturePath: 'source/gayax-web/src/scene-collision.js',
    role: 'current-scene-collision-diagnostic-boundary',
    bytes: 35_985,
    lines: 1_059,
    sha256:
      '8fe24a1e98fed61c283adddf6ca8edf620ec0d5b2a569af644fdb9f635e2394a',
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  }),
  Object.freeze({
    key: 'environmentMesh',
    path: 'gayax-web/src/environment-mesh.js',
    fixturePath: 'source/gayax-web/src/environment-mesh.js',
    role: 'current-nif-collision-attribution',
    bytes: 36_679,
    lines: 1_032,
    sha256:
      '13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe',
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  }),
  Object.freeze({
    key: 'nifFormat',
    path: 'gayax-web/src/nif-format.js',
    fixturePath: 'source/gayax-web/src/nif-format.js',
    role: 'current-nif-parser',
    bytes: 72_067,
    lines: 2_412,
    sha256:
      '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  }),
  Object.freeze({
    key: 'legacyMysql',
    path: 'gayax-web/scripts/legacy-mysql.js',
    fixturePath: 'source/gayax-web/scripts/legacy-mysql.js',
    role: 'current-frm-myd-reader',
    bytes: 8_474,
    lines: 304,
    sha256:
      '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
  }),
]);

export const FIXTURE_EXPECTED_FILES = Object.freeze([
  'e145-artifacts.json',
  'observed-facts.json',
  'snapshot-index.json',
  'source-anchors.json',
  'source/gayax-web/public/world-renderer.js',
  'source/gayax-web/scripts/import-gayax-portal-assets.js',
  'source/gayax-web/scripts/legacy-mysql.js',
  'source/gayax-web/src/environment-mesh.js',
  'source/gayax-web/src/nif-format.js',
  'source/gayax-web/src/portal-assets.js',
  'source/gayax-web/src/scene-collision.js',
  'source/gayax-web/src/server.js',
  'source/gayax-web/src/worlds.js',
]);

export const REPLAY_FIDELITY = Object.freeze({
  mode: 'frozen-observation-plus-static-source-anchor-recomputation-v1',
  historicalObservationValuesFixed: true,
  fullWorkspaceFilesPreserved: true,
  anchorsRecomputedFromFrozenBytes: true,
  importerAllowlistRendererServerFactsRecomputedFromFrozenBytes: true,
  archivedE145AssertionsExecuted: false,
  archivedE145AssertionCount: 493,
  full493AlgorithmReplayPerformed: false,
  currentProductModulesImported: false,
  liveRuntimeReplayPerformed: false,
  claimsFullE145Replay: false,
});

const E150_WORK_ITEM_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E150-R01',
    status: 'open',
    owner: 'E150',
    detail:
      '历史回读固定 E145 观察快照；当前产品源码漂移仅由独立 --source-drift 诊断，不参与默认历史退出码。',
  }),
  Object.freeze({
    id: 'E150-R02',
    status: 'open',
    owner: 'E150',
    detail:
      '不冒充也不执行完整 493 条 E145 算法重放；只校验归档 493 条断言签名/摘要，并从冻结字节静态重算 9 文件、23 anchors 与结构事实。',
  }),
  Object.freeze({
    id: 'E150-R03',
    status: 'open',
    owner: 'E150',
    detail:
      '未重跑 canonical 二进制/MySQL/NIF 解析、浏览器或服务；这些原始重放边界仍由 E145 报告与 live 前置证据承担。',
  }),
  Object.freeze({
    id: 'E150-R04',
    status: 'open',
    owner: 'E150',
    detail:
      'E145 原 verifier/test 仍按 working tree 实时重算，未来产品源码漂移时会失败；以后以 E150 历史回读与 --source-drift 作为历史/当前分层入口。',
  }),
]);

const EXPECTED_ANCHOR_IDS = Object.freeze([
  'source.worlds.modelSelection',
  'source.worlds.routeZpid',
  'source.worlds.visibleFalse',
  'source.worlds.authoritativeCanOccupy',
  'source.renderer.modelId',
  'source.renderer.renderData',
  'source.renderer.renderDataFilter',
  'source.renderer.preloadFilter',
  'source.renderer.drawFilter',
  'source.portalAssets.allowlist',
  'source.server.modelRoute',
  'source.server.textureRoute',
  'source.importer.esPortalSpec',
  'source.importer.gePortalSpec',
  'source.importer.archiveLimitation',
  'source.sceneCollision.authority',
  'source.sceneCollision.boundary',
  'source.environmentMesh.appCullMask',
  'source.environmentMesh.propagateSkip',
  'source.environmentMesh.visibilityClassifier',
  'source.environmentMesh.appCulledReturn',
  'source.environmentMesh.noMorphExcludedProductRule',
  'source.environmentMesh.bitSemantics',
]);

const W039_OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'rf-w039-portal-runtime-admission',
);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export function stableJson(value, spacing = 2) {
  return `${JSON.stringify(canonicalize(value), null, spacing)}\n`;
}

function jsonValue(value) {
  if (value === undefined) return null;
  return JSON.parse(JSON.stringify(canonicalize(value)));
}

function countLines(value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8');
  if (buffer.length === 0) return 0;
  let lines = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return lines + (buffer[buffer.length - 1] === 0x0a ? 0 : 1);
}

function filePin(buffer) {
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function outputEntry(buffer) {
  return filePin(buffer);
}

function formatValue(value) {
  const text = JSON.stringify(value);
  return text.length > 700 ? `${text.slice(0, 700)}…` : text;
}

function assertSame(actual, expected, label) {
  if (!isDeepStrictEqual(actual, expected)) {
    throw new Error(
      `${label} mismatch: actual=${formatValue(actual)} `
        + `expected=${formatValue(expected)}`,
    );
  }
  return actual;
}

function hasNoSelfHashFields(value) {
  return !Object.hasOwn(value, 'manifestSha256')
    && !Object.hasOwn(value, 'selfSha256')
    && !Object.hasOwn(value, 'manifestHash');
}

function occurrencesForNeedle(sourceText, needle) {
  const positions = [];
  let cursor = 0;
  while (cursor <= sourceText.length - needle.length) {
    const found = sourceText.indexOf(needle, cursor);
    if (found < 0) break;
    positions.push(found);
    cursor = found + 1;
  }
  return positions;
}

function lineAtPosition(sourceText, position) {
  if (position === null) return null;
  return sourceText.slice(0, position).split('\n').length;
}

function createRecorder() {
  const entries = [];
  const ids = new Set();
  function check(id, area, description, actual, expected) {
    if (ids.has(id)) throw new Error(`duplicate assertion id: ${id}`);
    ids.add(id);
    const normalizedActual = jsonValue(actual);
    const normalizedExpected = jsonValue(expected);
    const passed = isDeepStrictEqual(normalizedActual, normalizedExpected);
    const entry = {
      id,
      area,
      description,
      actual: normalizedActual,
      expected: normalizedExpected,
      passed,
    };
    entries.push(entry);
    if (!passed) {
      throw new Error(
        `assertion failed: ${id}; actual=${JSON.stringify(entry.actual)}; `
          + `expected=${JSON.stringify(entry.expected)}`,
      );
    }
    return actual;
  }
  return {
    entries,
    ids,
    check,
    summary() {
      return {
        assertions: entries.length,
        passedAssertions: entries.filter((entry) => entry.passed).length,
        failedAssertions: entries.filter((entry) => !entry.passed).length,
        uniqueAssertionIds: ids.size,
      };
    },
  };
}

function expectedDirectoriesFor(files) {
  const directories = new Set();
  for (const file of files) {
    let current = path.posix.dirname(file);
    while (current && current !== '.') {
      directories.add(current);
      current = path.posix.dirname(current);
    }
  }
  return [...directories].sort();
}

function inspectExactDirectory(directory, expectedFiles, { label }) {
  let rootStat;
  try {
    rootStat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: `${label} directory is missing: ${directory}`,
        entries: [],
        files: [],
        directories: [],
        unexpectedEntries: [],
        missingExpectedEntries: [...expectedFiles].sort(),
        nonRegularEntries: [],
      };
    }
    throw error;
  }
  if (rootStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: `${label} directory is a symlink-or-junction: ${directory}`,
      entries: [],
      files: [],
      directories: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
    };
  }
  if (!rootStat.isDirectory()) {
    return {
      exists: true,
      directoryError: `${label} path is not a directory: ${directory}`,
      entries: [],
      files: [],
      directories: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
    };
  }

  const expectedSet = new Set(expectedFiles);
  const expectedDirectories = new Set(expectedDirectoriesFor(expectedFiles));
  const allEntries = [];
  const files = [];
  const directories = [];
  const unexpected = new Set();
  const nonRegular = new Map();

  function walk(absoluteDirectory, relativePrefix) {
    const entries = fs.readdirSync(absoluteDirectory, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      const relativePath = relativePrefix
        ? `${relativePrefix}/${entry.name}`
        : entry.name;
      const absolutePath = path.join(absoluteDirectory, entry.name);
      const stat = fs.lstatSync(absolutePath);
      allEntries.push(relativePath);
      if (stat.isSymbolicLink()) {
        nonRegular.set(relativePath, {
          name: relativePath,
          symbolicLink: true,
          symlinkOrJunction: true,
          directory: false,
          regularFile: false,
        });
        if (!expectedSet.has(relativePath) && !expectedDirectories.has(relativePath)) {
          unexpected.add(relativePath);
        }
        continue;
      }
      if (stat.isDirectory()) {
        directories.push(relativePath);
        if (!expectedDirectories.has(relativePath)) {
          unexpected.add(relativePath);
        }
        walk(absolutePath, relativePath);
        continue;
      }
      if (stat.isFile()) {
        files.push(relativePath);
        if (!expectedSet.has(relativePath)) unexpected.add(relativePath);
        continue;
      }
      nonRegular.set(relativePath, {
        name: relativePath,
        symbolicLink: false,
        directory: false,
        regularFile: false,
      });
      if (!expectedSet.has(relativePath)) unexpected.add(relativePath);
    }
  }

  walk(directory, '');

  for (const expected of expectedFiles) {
    if (files.includes(expected)) continue;
    if (nonRegular.has(expected)) continue;
    const target = path.join(directory, ...expected.split('/'));
    try {
      const stat = fs.lstatSync(target);
      nonRegular.set(expected, {
        name: expected,
        symbolicLink: stat.isSymbolicLink(),
        directory: stat.isDirectory(),
        regularFile: stat.isFile(),
      });
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }

  const missingExpectedEntries = expectedFiles
    .filter((name) => !files.includes(name))
    .sort();
  const actualEntries = [...allEntries].sort();
  const expectedEntries = [
    ...expectedFiles,
    ...expectedDirectories,
  ].sort();

  return {
    exists: true,
    directoryError: null,
    entries: actualEntries,
    files: files.sort(),
    directories: directories.sort(),
    unexpectedEntries: [...unexpected].sort(),
    missingExpectedEntries,
    nonRegularEntries: [...nonRegular.values()]
      .sort((left, right) => left.name.localeCompare(right.name)),
    expectedEntries,
  };
}

function assertExactDirectoryShape(shape, { label }) {
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular ${label} entries: ${shape.nonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected ${label} entries: ${shape.unexpectedEntries.join(', ')}`,
    );
  }
  if (shape.missingExpectedEntries.length > 0) {
    throw new Error(
      `missing ${label} entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  if (!isDeepStrictEqual(shape.entries, shape.expectedEntries)) {
    throw new Error(
      `expected exact ${label} entries: ${shape.expectedEntries.join(', ')}`,
    );
  }
}

function resolveInside(root, relativePath, label) {
  if (
    typeof relativePath !== 'string'
    || relativePath.length === 0
    || path.isAbsolute(relativePath)
    || relativePath.includes('\\')
    || relativePath.split('/').some((segment) => (
      segment.length === 0 || segment === '.' || segment === '..'
    ))
  ) {
    throw new Error(`unsafe ${label} path: ${relativePath}`);
  }
  const rootResolved = path.resolve(root);
  const target = path.resolve(rootResolved, ...relativePath.split('/'));
  if (!target.startsWith(`${rootResolved}${path.sep}`)) {
    throw new Error(`unsafe ${label} path: ${relativePath}`);
  }
  return target;
}

function readCanonicalJsonFile(filePath, label) {
  const buffer = fs.readFileSync(filePath);
  const raw = buffer.toString('utf8');
  let value;
  try {
    value = JSON.parse(raw);
  } catch (error) {
    throw new Error(`${label} is not valid JSON: ${error.message}`);
  }
  if (stableJson(value) !== raw) {
    throw new Error(`${label} is not canonical sorted JSON`);
  }
  return { buffer, value };
}

function isSafeRelativePath(value) {
  return typeof value === 'string'
    && value.length > 0
    && !path.isAbsolute(value)
    && !value.includes('\\')
    && !value.split('/').some((segment) => (
      segment.length === 0 || segment === '.' || segment === '..'
    ));
}

function parseQuotedArray(source) {
  return [...source.matchAll(/'([^']*)'/gu)].map((match) => match[1]);
}

function parseNumberExpression(raw) {
  const text = raw.trim();
  if (text === 'Math.PI / 2') {
    return { value: Math.PI / 2, source: text };
  }
  if (/^-?\d+(?:\.\d+)?$/u.test(text)) {
    return { value: Number(text), source: text };
  }
  throw new Error(`unsupported numeric expression: ${text}`);
}

function deriveImporterFacts(importerText) {
  const blockStart = importerText.indexOf('const modelSpecs = [');
  const blockEnd = importerText.indexOf('\nfunction sha256', blockStart);
  if (blockStart < 0 || blockEnd < 0) {
    throw new Error('importer modelSpecs block missing');
  }
  const block = importerText.slice(blockStart, blockEnd);
  const modelSpecs = [...block.matchAll(/\n  \{\n([\s\S]*?)\n  \},/gu)]
    .map((match) => {
      const body = `\n${match[1]}`;
      const field = (pattern, name) => {
        const result = body.match(pattern);
        if (!result) throw new Error(`importer spec missing ${name}`);
        return result[1];
      };
      const placement = field(
        /\n    runtimePlacement: \{\n([\s\S]*?)\n    \},/u,
        'runtimePlacement',
      );
      const placementField = (pattern, name) => {
        const result = placement.match(pattern);
        if (!result) throw new Error(`importer placement missing ${name}`);
        return result[1];
      };
      const yaw = parseNumberExpression(
        placementField(/yawRadians:\s*([^,\n]+),/u, 'yawRadians'),
      );
      return {
        id: field(/\n    id: '([^']+)',/u, 'id'),
        label: field(/\n    label: '([^']+)',/u, 'label'),
        sourceEntryName: field(
          /\n    sourceEntryName: '([^']+)',/u,
          'sourceEntryName',
        ),
        noconvertIndex: Number(
          field(/\n    noconvertIndex: (\d+),/u, 'noconvertIndex'),
        ),
        extraBlockTypes: parseQuotedArray(
          field(
            /\n    extraBlockTypes: \[([^\]]*)\],/u,
            'extraBlockTypes',
          ),
        ),
        selectionPolicy: field(
          /\n    selectionPolicy: '([^']+)',/u,
          'selectionPolicy',
        ),
        runtimePlacement: {
          scale: Number(
            placementField(/scale:\s*([^,\n]+),/u, 'scale'),
          ),
          yawRadians: yaw.value,
          yawRadiansExpression: yaw.source,
          placementSource: placementField(
            /placementSource:\s*'([^']+)',/u,
            'placementSource',
          ),
        },
      };
    });
  return {
    blockStart,
    blockEnd,
    blockBytes: Buffer.byteLength(block, 'utf8'),
    blockLines: countLines(block),
    blockSha256: sha256(Buffer.from(block, 'utf8')),
    modelSpecs,
    modelSpecIds: modelSpecs.map((entry) => entry.id),
  };
}

function derivePortalAssetsFacts(portalAssetsText) {
  const modelMatch = portalAssetsText.match(
    /export const PORTAL_ASSET_MODEL_IDS = Object\.freeze\(\[([^\]]*)\]\);/u,
  );
  if (!modelMatch) throw new Error('portal model allowlist missing');
  const textureStart = portalAssetsText.indexOf(
    'export const PORTAL_ASSET_TEXTURE_NAMES',
  );
  const textureEnd = portalAssetsText.indexOf(']);', textureStart);
  if (textureStart < 0 || textureEnd < 0) {
    throw new Error('portal texture allowlist missing');
  }
  const textureBlock = portalAssetsText.slice(textureStart, textureEnd + 3);
  const arrayStart = textureBlock.indexOf('Object.freeze([');
  if (arrayStart < 0) throw new Error('portal texture allowlist malformed');
  return {
    allowlistedModelIds: parseQuotedArray(modelMatch[1]),
    allowlistedTextureNames: parseQuotedArray(
      textureBlock.slice(arrayStart),
    ),
  };
}

function extractFunctionBlock(sourceText, signature) {
  const start = sourceText.indexOf(signature);
  if (start < 0) return null;
  const end = sourceText.indexOf('\n}\n', start);
  if (end < 0) return null;
  return sourceText.slice(start, end + 3);
}

function deriveRendererFacts(rendererText) {
  const modelIdSignature = 'export function resolvePortalModelId(portal)';
  const modelIdBody = extractFunctionBlock(rendererText, modelIdSignature);
  if (!modelIdBody) throw new Error('resolvePortalModelId block missing');
  const explicitRegexMatch = modelIdBody.match(
    /if \(\/([^/]+)\/\.test\(explicit\)\)/u,
  );
  if (!explicitRegexMatch) {
    throw new Error('resolvePortalModelId explicit regex missing');
  }
  const explicitModelRegex = explicitRegexMatch[1];
  const defaultSelectionMatch = modelIdBody.match(
    /return (portal\?\.exactAnchor \? 'es_portal' : 'ge_portal');/u,
  );
  if (!defaultSelectionMatch) {
    throw new Error('resolvePortalModelId default selection missing');
  }
  const filters =
    'portal?.visible !== false && portal?.visibleInWorld !== false';
  const filterPositions = occurrencesForNeedle(rendererText, filters);
  let explicitModelIds = [];
  try {
    const regex = new RegExp(`^(?:${explicitModelRegex})$`, 'u');
    explicitModelIds = ['es_portal', 'ge_portal'].filter((id) => (
      regex.test(id)
    ));
  } catch {
    explicitModelIds = [];
  }
  return {
    modelIdSignature,
    explicitModelRegex,
    explicitModelIds,
    defaultSelection: defaultSelectionMatch[1],
    resolvePortalRenderDataSignature:
      'export function resolvePortalRenderData(world)',
    filters,
    filterCount: filterPositions.length,
    renderDataFilterLine: lineAtPosition(
      rendererText,
      filterPositions[0] ?? null,
    ),
    preloadFilterLine: lineAtPosition(
      rendererText,
      filterPositions[1] ?? null,
    ),
    drawFilterLine: lineAtPosition(
      rendererText,
      filterPositions[2] ?? null,
    ),
  };
}

function deriveServerRoutesFacts(serverText) {
  const parseRouteLiteral = (name) => {
    const match = serverText.match(
      new RegExp(
        `const ${name} =\\n\\s*(\\/.*?\\/[a-z]*)\\.exec\\(route\\);`,
        'u',
      ),
    );
    if (!match) throw new Error(`server route ${name} missing`);
    return {
      literal: match[1],
      line: lineAtPosition(serverText, match.index + match[0].indexOf(match[1])),
    };
  };
  const modelRoute = parseRouteLiteral('portalModelMatch');
  const textureRoute = parseRouteLiteral('portalTextureMatch');
  const modelMethodGate =
    "portalModelMatch && (method === 'GET' || method === 'HEAD')";
  const textureMethodGate =
    "portalTextureMatch && (method === 'GET' || method === 'HEAD')";
  return {
    modelRouteLiteral: modelRoute.literal,
    modelRouteLine: modelRoute.line,
    textureRouteLiteral: textureRoute.literal,
    textureRouteLine: textureRoute.line,
    modelMethodGate,
    textureMethodGate,
    modelMethodGateOccurrences: occurrencesForNeedle(
      serverText,
      modelMethodGate,
    ).length,
    textureMethodGateOccurrences: occurrencesForNeedle(
      serverText,
      textureMethodGate,
    ).length,
  };
}

function deriveCollisionFacts(collisionText, environmentText) {
  const stringConst = (name) => {
    const match = collisionText.match(
      new RegExp(`export const ${name} =\\n?\\s*'([^']*)';`, 'u'),
    );
    if (!match) throw new Error(`collision constant ${name} missing`);
    return match[1];
  };
  const intConst = (name) => {
    const match = collisionText.match(
      new RegExp(`export const ${name} = (\\d+);`, 'u'),
    );
    if (!match) throw new Error(`collision constant ${name} missing`);
    return Number(match[1]);
  };
  const booleanProp = (name) => {
    const match = collisionText.match(
      new RegExp(`${name}: (true|false),`, 'u'),
    );
    if (!match) throw new Error(`collision policy ${name} missing`);
    return match[1] === 'true';
  };
  const boundariesStart = collisionText.indexOf(
    'export const SCENE_COLLISION_BOUNDARIES = Object.freeze([',
  );
  const boundariesEnd = collisionText.indexOf(']);', boundariesStart);
  if (boundariesStart < 0 || boundariesEnd < 0) {
    throw new Error('collision boundaries missing');
  }
  const boundariesBlock = collisionText.slice(
    boundariesStart,
    boundariesEnd + 3,
  );
  const boundariesArrayStart = boundariesBlock.indexOf('([');
  if (boundariesArrayStart < 0) {
    throw new Error('collision boundaries malformed');
  }
  const environmentMatch = environmentText.match(
    /export const ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT = (\d+);/u,
  );
  if (!environmentMatch) {
    throw new Error('environment client-unit scale missing');
  }
  const clientUnits = intConst(
    'SCENE_COLLISION_SPATIAL_QUERY_HALF_EXTENT_CLIENT_UNITS',
  );
  const worldUnits = clientUnits / Number(environmentMatch[1]);
  return {
    authority: stringConst('SCENE_COLLISION_AUTHORITY'),
    candidateStatus: stringConst('SCENE_COLLISION_CANDIDATE_STATUS'),
    spatialQueryHalfExtentClientUnits: clientUnits,
    spatialQueryHalfExtentWorldUnits: worldUnits,
    candidateIndexApplied: booleanProp('candidateIndexApplied'),
    authoritativeBlockingApplied: booleanProp('authoritativeBlockingApplied'),
    boundaries: parseQuotedArray(boundariesBlock.slice(boundariesArrayStart)),
  };
}

function deriveEnvironmentMeshFacts(environmentText) {
  const maskMatch = environmentText.match(
    /export const NIF_AV_OBJECT_APP_CULLED_MASK = 0x([0-9a-f]+);/iu,
  );
  const skipMatch = environmentText.match(
    /export const NIF_PROPAGATE_SKIP_COLLISION = (\d+);/u,
  );
  if (!maskMatch || !skipMatch) {
    throw new Error('environment cull constants missing');
  }
  const classifierSignature =
    'export function classifyEnvironmentShapeVisibility(shape)';
  const classifierBody = extractFunctionBlock(
    environmentText,
    classifierSignature,
  );
  if (!classifierBody) throw new Error('visibility classifier block missing');
  const classifierReturnMatch = classifierBody.match(/return '([^']+)';/u);
  if (!classifierReturnMatch) {
    throw new Error('visibility classifier return missing');
  }
  return {
    appCulledMask: Number.parseInt(maskMatch[1], 16),
    propagateSkipCollision: Number(skipMatch[1]),
    classifierSignature,
    classifierBody,
    classifierAppCulledReturn: classifierReturnMatch[1],
    morphExcludedOccurrences:
      occurrencesForNeedle(environmentText, 'morphExcluded').length,
  };
}

function deriveWorldsProjectionFacts(worldsText) {
  return {
    modelSelectionOccurrences: occurrencesForNeedle(
      worldsText,
      "const modelAssetId = usesRealAnchor ? 'es_portal' : 'ge_portal';",
    ).length,
    routeZpidOccurrences: occurrencesForNeedle(
      worldsText,
      'routeZpid: neighbor.direction.zpid ?? null,',
    ).length,
    visibleFalseOccurrences: occurrencesForNeedle(
      worldsText,
      '      visible: false,',
    ).length,
    visibleInWorldFalseOccurrences: occurrencesForNeedle(
      worldsText,
      'visibleInWorld: false,',
    ).length,
    authoritativeCanOccupyOccurrences: occurrencesForNeedle(
      worldsText,
      'export function canOccupy(world, x, y, radius)',
    ).length,
  };
}

function deriveAllSourceFacts(sourceTexts) {
  const required = (logicalPath) => {
    const value = sourceTexts.get(logicalPath);
    if (typeof value !== 'string') {
      throw new Error(`missing source snapshot: ${logicalPath}`);
    }
    return value;
  };
  const importerText = required(
    'gayax-web/scripts/import-gayax-portal-assets.js',
  );
  const portalAssetsText = required('gayax-web/src/portal-assets.js');
  const rendererText = required('gayax-web/public/world-renderer.js');
  const serverText = required('gayax-web/src/server.js');
  const collisionText = required('gayax-web/src/scene-collision.js');
  const environmentText = required('gayax-web/src/environment-mesh.js');
  const worldsText = required('gayax-web/src/worlds.js');
  return {
    importer: deriveImporterFacts(importerText),
    portalAssets: derivePortalAssetsFacts(portalAssetsText),
    renderer: deriveRendererFacts(rendererText),
    serverRoutes: deriveServerRoutesFacts(serverText),
    collision: deriveCollisionFacts(collisionText, environmentText),
    environmentMesh: deriveEnvironmentMeshFacts(environmentText),
    worlds: deriveWorldsProjectionFacts(worldsText),
  };
}

function inspectRegularFile(filePath, label) {
  let stat;
  try {
    stat = fs.lstatSync(filePath);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new Error(`${label} is missing: ${filePath}`);
    }
    throw error;
  }
  if (stat.isSymbolicLink()) {
    throw new Error(`${label} is a symlink-or-junction: ${filePath}`);
  }
  if (!stat.isFile()) {
    throw new Error(`${label} is not a regular file: ${filePath}`);
  }
}

function pathContains(parent, child) {
  const resolvedParent = path.resolve(parent);
  const resolvedChild = path.resolve(child);
  const normalizedParent = process.platform === 'win32'
    ? resolvedParent.toLowerCase()
    : resolvedParent;
  const normalizedChild = process.platform === 'win32'
    ? resolvedChild.toLowerCase()
    : resolvedChild;
  const prefix = normalizedParent.endsWith(path.sep)
    ? normalizedParent
    : `${normalizedParent}${path.sep}`;
  return normalizedChild === normalizedParent
    || normalizedChild.startsWith(prefix);
}

function loadVerifiedE145Archive(outputDirectory) {
  const shape = inspectExactDirectory(
    outputDirectory,
    [...E145_ARTIFACT_NAMES].sort(),
    { label: 'output' },
  );
  assertExactDirectoryShape(shape, { label: 'output' });

  const buffers = new Map();
  const files = new Map();
  for (const name of E145_ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(outputDirectory, name));
    const actual = filePin(buffer);
    const expected = E145_ARTIFACT_PINS[name];
    if (
      actual.bytes !== expected.bytes
      || actual.lines !== expected.lines
      || actual.sha256 !== expected.sha256
    ) {
      throw new Error(
        `E145 archive pin mismatch for ${name}: actual=${JSON.stringify(actual)} `
          + `expected=${JSON.stringify({
            bytes: expected.bytes,
            lines: expected.lines,
            sha256: expected.sha256,
          })}`,
      );
    }
    buffers.set(name, buffer);
    files.set(name, { ...actual, path: expected.path, role: expected.role });
  }

  const manifestBuffer = buffers.get('manifest.json');
  const evidenceBuffer = buffers.get('original-evidence.json');
  const contractBuffer = buffers.get('closure-contract.json');
  const markdownBuffer = buffers.get('closure-contract.md');
  const manifest = JSON.parse(manifestBuffer.toString('utf8'));
  const evidence = JSON.parse(evidenceBuffer.toString('utf8'));
  const contract = JSON.parse(contractBuffer.toString('utf8'));
  const markdown = markdownBuffer.toString('utf8');

  if (stableJson(manifest) !== manifestBuffer.toString('utf8')) {
    throw new Error('manifest.json is not canonical sorted JSON');
  }
  if (stableJson(evidence) !== evidenceBuffer.toString('utf8')) {
    throw new Error('original-evidence.json is not canonical sorted JSON');
  }
  if (stableJson(contract) !== contractBuffer.toString('utf8')) {
    throw new Error('closure-contract.json is not canonical sorted JSON');
  }
  if (markdown.includes('\r')) {
    throw new Error('closure-contract.md must use LF line endings');
  }
  if (!markdown.endsWith('\n')) {
    throw new Error('closure-contract.md must end with LF');
  }

  return {
    outputDirectory,
    inspected: shape,
    buffers,
    files,
    manifest,
    evidence,
    contract,
    markdown,
  };
}

function loadVerifiedFixture(fixtureDirectory) {
  const shape = inspectExactDirectory(
    fixtureDirectory,
    FIXTURE_EXPECTED_FILES,
    { label: 'fixture' },
  );
  assertExactDirectoryShape(shape, { label: 'fixture' });

  const indexPath = path.join(fixtureDirectory, 'snapshot-index.json');
  const indexBuffer = fs.readFileSync(indexPath);
  const indexActualPin = filePin(indexBuffer);
  if (indexActualPin.sha256 !== FIXTURE_INDEX_PIN.sha256) {
    throw new Error(
      `fixture snapshot-index.json sha256 mismatch: actual=${indexActualPin.sha256} `
        + `expected=${FIXTURE_INDEX_PIN.sha256}`,
    );
  }
  if (
    indexActualPin.bytes !== FIXTURE_INDEX_PIN.bytes
    || indexActualPin.lines !== FIXTURE_INDEX_PIN.lines
  ) {
    throw new Error(
      `fixture snapshot-index.json byte/line mismatch: actual=${JSON.stringify(indexActualPin)} `
        + `expected=${JSON.stringify(FIXTURE_INDEX_PIN)}`,
    );
  }
  const indexRaw = indexBuffer.toString('utf8');
  let index;
  try {
    index = JSON.parse(indexRaw);
  } catch (error) {
    throw new Error(`snapshot-index.json is not valid JSON: ${error.message}`);
  }
  if (stableJson(index) !== indexRaw) {
    throw new Error('snapshot-index.json is not canonical sorted JSON');
  }
  assertSame(
    index.expectedFixtureFiles,
    FIXTURE_EXPECTED_FILES,
    'snapshot-index expectedFixtureFiles',
  );

  const expectedNonIndexFiles = FIXTURE_EXPECTED_FILES
    .filter((name) => name !== 'snapshot-index.json');
  if (!Array.isArray(index.files)) {
    throw new Error('snapshot-index files must be an array');
  }
  assertSame(
    index.files.map((entry) => entry.path).sort(),
    expectedNonIndexFiles,
    'snapshot-index file set',
  );

  const buffers = new Map([['snapshot-index.json', indexBuffer]]);
  const pins = new Map([
    ['snapshot-index.json', indexActualPin],
  ]);
  const texts = new Map();
  const parsedJson = new Map([
    ['snapshot-index.json', index],
  ]);
  for (const entry of index.files) {
    if (!isSafeRelativePath(entry.path)) {
      throw new Error(`unsafe fixture entry path: ${entry.path}`);
    }
    const target = resolveInside(
      fixtureDirectory,
      entry.path,
      'fixture file',
    );
    const buffer = fs.readFileSync(target);
    const actual = filePin(buffer);
    if (actual.sha256 !== entry.sha256) {
      throw new Error(
        `fixture file ${entry.path} sha256 mismatch: actual=${actual.sha256} `
          + `expected=${entry.sha256}`,
      );
    }
    if (actual.bytes !== entry.bytes || actual.lines !== entry.lines) {
      throw new Error(
        `fixture file ${entry.path} byte/line mismatch: actual=${actual.bytes}/${actual.lines} `
          + `expected=${entry.bytes}/${entry.lines}`,
      );
    }
    buffers.set(entry.path, buffer);
    pins.set(entry.path, actual);
    if (entry.path.endsWith('.json')) {
      const raw = buffer.toString('utf8');
      let value;
      try {
        value = JSON.parse(raw);
      } catch (error) {
        throw new Error(`${entry.path} is not valid JSON: ${error.message}`);
      }
      if (stableJson(value) !== raw) {
        throw new Error(`${entry.path} is not canonical sorted JSON`);
      }
      parsedJson.set(entry.path, value);
    } else {
      texts.set(entry.path, buffer.toString('utf8'));
    }
  }

  const metadata = {
    sourceAnchors: parsedJson.get('source-anchors.json'),
    observedFacts: parsedJson.get('observed-facts.json'),
    e145Artifacts: parsedJson.get('e145-artifacts.json'),
  };
  return {
    fixtureDirectory,
    inspected: shape,
    index,
    metadata,
    buffers,
    pins,
    texts,
    parsedJson,
  };
}

function archivedManifestProjection(manifest) {
  return {
    schema: manifest.schema,
    schemaVersion: manifest.schemaVersion,
    evidenceId: manifest.evidenceId,
    round: manifest.round,
    date: manifest.date,
    issue: manifest.issue,
    routeKey: manifest.routeKey,
    routeIds: [...manifest.routeIds],
    title: manifest.title,
    status: manifest.status,
    generatedAt: manifest.generatedAt,
    staticOnly: manifest.staticOnly,
    runtimeClaim: manifest.runtimeClaim,
    generatedBy: manifest.generatedBy,
    script: { ...manifest.script },
    selfExcluded: manifest.selfExcluded,
    expectedFiles: [...manifest.expectedFiles],
    assertionCounts: { ...manifest.assertionCounts },
    outputs: Object.fromEntries(
      Object.entries(manifest.outputs).map(([name, value]) => [
        name,
        { ...value },
      ]),
    ),
    deliverables: jsonValue(manifest.deliverables),
    readbackContract: jsonValue(manifest.readbackContract),
    inputsSummary: {
      canonicalCount: manifest.inputs.canonical.length,
      workspaceCount: manifest.inputs.workspace.length,
      tobDirectoryCount: manifest.inputs.tobDirectories.length,
      workspace: manifest.inputs.workspace.map((entry) => ({ ...entry })),
    },
  };
}

function validateArchivedAssertions(assertions, expectedCount, label) {
  if (!Array.isArray(assertions)) {
    throw new Error(`${label} assertions must be an array`);
  }
  if (assertions.length !== expectedCount) {
    throw new Error(
      `${label} assertion count mismatch: ${assertions.length} != ${expectedCount}`,
    );
  }
  const ids = new Set();
  for (const entry of assertions) {
    if (
      !entry
      || typeof entry !== 'object'
      || typeof entry.id !== 'string'
      || entry.id.length === 0
    ) {
      throw new Error(`${label} contains malformed assertion`);
    }
    if (ids.has(entry.id)) {
      throw new Error(`${label} contains duplicate assertion id: ${entry.id}`);
    }
    ids.add(entry.id);
    if (entry.passed !== true) {
      throw new Error(`${label} assertion is not passed: ${entry.id}`);
    }
    if (!isDeepStrictEqual(entry.actual, entry.expected)) {
      throw new Error(`${label} assertion payload mismatch: ${entry.id}`);
    }
  }
  return ids;
}

function validateE145ArchiveInternals(
  archive,
  fixture,
  recorder = createRecorder(),
) {
  const { manifest, evidence, contract, files, markdown } = archive;
  const expectedResidualIds = [
    'E145-R01',
    'E145-R02',
    'E145-R03',
    'E145-R04',
    'E145-R05',
    'E145-R06',
    'E145-R07',
  ];

  recorder.check(
    'e145.manifest.identity',
    'archive',
    'E145 manifest 根身份',
    {
      schema: manifest.schema,
      schemaVersion: manifest.schemaVersion,
      evidenceId: manifest.evidenceId,
      round: manifest.round,
      date: manifest.date,
      issue: manifest.issue,
      routeKey: manifest.routeKey,
      routeIds: manifest.routeIds,
      title: manifest.title,
      status: manifest.status,
      generatedAt: manifest.generatedAt,
      staticOnly: manifest.staticOnly,
      runtimeClaim: manifest.runtimeClaim,
    },
    {
      schema: 'gayax-e145-portal-runtime-evidence-closure-manifest-v1',
      schemaVersion: 1,
      evidenceId: 'E145',
      round: 107,
      date: '2026-12-19',
      issue: 114,
      routeKey: 'RR-06+RR-07+RR-16',
      routeIds: ['RR-06', 'RR-07', 'RR-16'],
      title: 'E145 Portal 36 门模型可见、动画、碰撞与 Event 运行态证据闭环',
      status: 'static-runtime-evidence-closure-complete-live-open',
      generatedAt: '2026-12-19T00:00:00.000Z',
      staticOnly: true,
      runtimeClaim: false,
    },
  );
  recorder.check(
    'e145.manifest.generator',
    'archive',
    'E145 manifest generator 身份',
    manifest.script,
    HISTORICAL_GENERATOR_PIN,
  );
  recorder.check(
    'e145.manifest.generatorPath',
    'archive',
    'E145 manifest generatedBy/deliverables 路径',
    {
      generatedBy: manifest.generatedBy,
      script: manifest.deliverables.script,
      test: manifest.deliverables.test,
      report: manifest.deliverables.report,
    },
    {
      generatedBy: 'gayax-web/scripts/verify-e145-portal-runtime-evidence-closure.mjs',
      script: {
        logicalPath:
          'gayax-web/scripts/verify-e145-portal-runtime-evidence-closure.mjs',
        outputSetMember: false,
      },
      test: {
        logicalPath:
          'gayax-web/test/e145-portal-runtime-evidence-closure.test.js',
        outputSetMember: false,
      },
      report: {
        logicalPath:
          'Gayax逆向知识库/06-分析轮次/2026-12-19-107-RR-06-RR-07-RR-16-E145-Portal运行态可见动画碰撞与Event触发证据闭环.md',
        outputSetMember: false,
      },
    },
  );

  if (!hasNoSelfHashFields(manifest)) {
    throw new Error('E145 manifest must not contain a self hash field');
  }
  recorder.check(
    'e145.manifest.selfExclusion',
    'archive',
    'E145 manifest 自排除与 expectedFiles',
    {
      selfExcluded: manifest.selfExcluded,
      expectedFiles: manifest.expectedFiles,
      noSelfHashFields: hasNoSelfHashFields(manifest),
      outputKeys: Object.keys(manifest.outputs).sort(),
      manifestOutputMember: Object.hasOwn(manifest.outputs, 'manifest.json'),
    },
    {
      selfExcluded: 'manifest.json',
      expectedFiles: [...E145_ARTIFACT_NAMES].sort(),
      noSelfHashFields: true,
      outputKeys: E145_ARTIFACT_NAMES
        .filter((name) => name !== 'manifest.json')
        .sort(),
      manifestOutputMember: false,
    },
  );
  const manifestHash = sha256(
    Buffer.from(stableJson(manifest), 'utf8'),
  );
  for (const name of E145_ARTIFACT_NAMES.filter((entry) => (
    entry !== 'manifest.json'
  ))) {
    if (archive.buffers.get(name).toString('utf8').includes(manifestHash)) {
      throw new Error(`${name} unexpectedly embeds the E145 manifest hash`);
    }
  }
  recorder.check(
    'e145.manifest.noEmbeddedHash',
    'archive',
    'E145 非 manifest 文件不嵌入 manifest hash',
    E145_ARTIFACT_NAMES
      .filter((name) => name !== 'manifest.json')
      .every((name) => (
        !archive.buffers.get(name).toString('utf8').includes(manifestHash)
      )),
    true,
  );
  recorder.check(
    'e145.manifest.outputs',
    'archive',
    'E145 三份非 manifest 输出 pin 与断言数',
    manifest.outputs,
    Object.fromEntries(
      ['closure-contract.json', 'closure-contract.md', 'original-evidence.json']
        .map((name) => [
          name,
          {
            path: E145_ARTIFACT_PINS[name].path,
            bytes: E145_ARTIFACT_PINS[name].bytes,
            lines: E145_ARTIFACT_PINS[name].lines,
            sha256: E145_ARTIFACT_PINS[name].sha256,
            assertionCount: name === 'original-evidence.json'
              ? 470
              : name === 'closure-contract.json'
                ? 23
                : 493,
          },
        ]),
    ),
  );
  for (const name of E145_ARTIFACT_NAMES) {
    const expectedPin = E145_ARTIFACT_PINS[name];
    const actualPin = files.get(name);
    recorder.check(
      `e145.artifact.${name}`,
      'archive-pins',
      `E145 ${name} pin`,
      {
        bytes: actualPin.bytes,
        lines: actualPin.lines,
        sha256: actualPin.sha256,
      },
      {
        bytes: expectedPin.bytes,
        lines: expectedPin.lines,
        sha256: expectedPin.sha256,
      },
    );
  }
  recorder.check(
    'e145.manifest.assertionCounts',
    'archive',
    'E145 manifest 470/23/493 断言计数',
    manifest.assertionCounts,
    {
      originalEvidence: 470,
      contract: 23,
      total: 493,
      failed: 0,
      globallyUnique: true,
    },
  );
  recorder.check(
    'e145.manifest.readbackContract',
    'archive',
    'E145 manifest 回读合同',
    manifest.readbackContract,
    {
      deterministic: true,
      fixedTimestamp: '2026-12-19T00:00:00.000Z',
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingLf: true,
      markdownLfOnly: true,
      exactSet: [...E145_ARTIFACT_NAMES].sort(),
      manifestIncludesSelfHash: false,
      rejectsExtraEntries: true,
      rejectsMissingEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
      liveRecomputeAfterWrite: true,
    },
  );
  recorder.check(
    'e145.manifest.inputCounts',
    'archive',
    'E145 canonical/workspace/TOB 输入数量',
    {
      canonical: manifest.inputs.canonical.length,
      workspace: manifest.inputs.workspace.length,
      tobDirectories: manifest.inputs.tobDirectories.length,
    },
    {
      canonical: 22,
      workspace: 9,
      tobDirectories: 2,
    },
  );

  recorder.check(
    'e145.evidence.identity',
    'archive',
    'E145 evidence 根身份与静态边界',
    {
      schema: evidence.schema,
      schemaVersion: evidence.schemaVersion,
      evidenceId: evidence.evidenceId,
      round: evidence.round,
      date: evidence.date,
      issue: evidence.issue,
      routeKey: evidence.routeKey,
      routeIds: evidence.routeIds,
      title: evidence.title,
      status: evidence.status,
      generatedAt: evidence.generatedAt,
      staticOnly: evidence.staticOnly,
      runtimeClaim: evidence.runtimeClaim,
    },
    {
      schema: 'gayax-e145-portal-runtime-evidence-closure-evidence-v1',
      schemaVersion: 1,
      evidenceId: 'E145',
      round: 107,
      date: '2026-12-19',
      issue: 114,
      routeKey: 'RR-06+RR-07+RR-16',
      routeIds: ['RR-06', 'RR-07', 'RR-16'],
      title: 'E145 Portal 36 门模型可见、动画、碰撞与 Event 运行态证据闭环',
      status: 'static-runtime-evidence-closure-complete-live-open',
      generatedAt: '2026-12-19T00:00:00.000Z',
      staticOnly: true,
      runtimeClaim: false,
    },
  );
  recorder.check(
    'e145.contract.identity',
    'archive',
    'E145 contract 根身份与静态边界',
    {
      schema: contract.schema,
      schemaVersion: contract.schemaVersion,
      evidenceId: contract.evidenceId,
      round: contract.round,
      date: contract.date,
      issue: contract.issue,
      routeKey: contract.routeKey,
      routeIds: contract.routeIds,
      title: contract.title,
      status: contract.status,
      generatedAt: contract.generatedAt,
      staticOnly: contract.staticOnly,
      runtimeClaim: contract.runtimeClaim,
    },
    {
      schema: 'gayax-e145-portal-runtime-evidence-closure-contract-v1',
      schemaVersion: 1,
      evidenceId: 'E145',
      round: 107,
      date: '2026-12-19',
      issue: 114,
      routeKey: 'RR-06+RR-07+RR-16',
      routeIds: ['RR-06', 'RR-07', 'RR-16'],
      title: 'E145 Portal 36 门模型可见、动画、碰撞与 Event 运行态证据闭环',
      status: 'static-runtime-evidence-closure-complete-live-open',
      generatedAt: '2026-12-19T00:00:00.000Z',
      staticOnly: true,
      runtimeClaim: false,
    },
  );
  recorder.check(
    'e145.evidence.sourceSnapshot',
    'archive',
    'E145 sourceSnapshot 历史边界',
    evidence.sourceSnapshot,
    {
      scope: 'observed-current-working-tree',
      claimedGloballyFrozen: false,
      boundary:
        'canonical 二进制/数据库/NIF 字节按 pin 校验；当前源码与导入元数据仅记录 working tree 观察快照，不宣称全局冻结。',
    },
  );
  recorder.check(
    'e145.evidence.readonlyBoundary',
    'archive',
    'E145 readonlyBoundary',
    evidence.readonlyBoundary,
    {
      mode: 'read-only-static-analysis',
      staticInputsOnly: true,
      runtimeClaims: false,
      networkAccess: false,
      serviceOrServerStarted: false,
      databaseServiceStarted: false,
      vmStarted: false,
      guiStarted: false,
      liveGameplay: false,
      browserRuntimeAccepted: false,
      productCodeModified: false,
      assetsModified: false,
      gitMutation: false,
      sharedIndexCsvRoadmapModified: false,
    },
  );

  const evidenceIds = validateArchivedAssertions(
    evidence.assertions,
    470,
    'E145 original-evidence',
  );
  const contractIds = validateArchivedAssertions(
    contract.assertions,
    23,
    'E145 closure-contract',
  );
  const overlap = [...evidenceIds].filter((id) => contractIds.has(id));
  recorder.check(
    'e145.assertions.counts',
    'assertions',
    'E145 归档 470+23 断言与全局唯一 ID',
    {
      originalEvidence: evidence.assertions.length,
      contract: contract.assertions.length,
      total: evidence.assertions.length + contract.assertions.length,
      globalUnique:
        evidenceIds.size + contractIds.size === 493 && overlap.length === 0,
      failed: [
        ...evidence.assertions,
        ...contract.assertions,
      ].filter((entry) => (
        entry.passed !== true
        || !isDeepStrictEqual(entry.actual, entry.expected)
      )).length,
    },
    {
      originalEvidence: 470,
      contract: 23,
      total: 493,
      globalUnique: true,
      failed: 0,
    },
  );
  recorder.check(
    'e145.assertions.summary',
    'assertions',
    'E145 文档 summary 计数',
    {
      evidence: evidence.summary,
      contract: contract.summary,
    },
    {
      evidence: {
        assertions: 470,
        passedAssertions: 470,
        failedAssertions: 0,
        uniqueAssertionIds: 470,
      },
      contract: {
        assertions: 23,
        passedAssertions: 23,
        failedAssertions: 0,
        uniqueAssertionIds: 23,
      },
    },
  );
  recorder.check(
    'e145.contract.evidenceReference',
    'assertions',
    'E145 contract evidenceReference 指向归档证据',
    contract.evidenceReference,
    {
      path:
        'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/original-evidence.json',
      bytes: 873_040,
      lines: 26_505,
      sha256:
        '4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732',
    },
  );

  const evidenceResiduals = evidence.residuals;
  const contractResiduals = contract.residuals;
  recorder.check(
    'e145.residuals.identity',
    'residuals',
    'E145 7 项具名 open 残余',
    {
      evidenceIds: evidenceResiduals.map((entry) => entry.id),
      evidenceStatuses: evidenceResiduals.map((entry) => entry.status),
      contractSame: isDeepStrictEqual(contractResiduals, evidenceResiduals),
      acceptanceVectorIds: contract.acceptanceVectors.residualIds,
      fixtureSame: isDeepStrictEqual(
        fixture.metadata.observedFacts.residuals,
        evidenceResiduals,
      ),
      artifactsSame: isDeepStrictEqual(
        fixture.metadata.e145Artifacts.residuals,
        evidenceResiduals,
      ),
    },
    {
      evidenceIds: expectedResidualIds,
      evidenceStatuses: expectedResidualIds.map(() => 'open'),
      contractSame: true,
      acceptanceVectorIds: expectedResidualIds,
      fixtureSame: true,
      artifactsSame: true,
    },
  );
  recorder.check(
    'e145.contract.claims',
    'archive',
    'E145 8 项静态闭合/运行态开放 claim',
    {
      count: contract.claims.length,
      staticStatuses: [...new Set(
        contract.claims.map((entry) => entry.staticStatus),
      )],
      runtimeStatuses: [...new Set(
        contract.claims.map((entry) => entry.runtimeStatus),
      )],
      evidenceLinksValid: contract.claims.every((entry) => (
        Array.isArray(entry.evidenceIds)
        && entry.evidenceIds.length > 0
        && entry.evidenceIds.every((id) => evidenceIds.has(id))
      )),
      implementationContractSame: isDeepStrictEqual(
        contract.implementationContract,
        evidence.implementationContract,
      ),
    },
    {
      count: 8,
      staticStatuses: ['closed'],
      runtimeStatuses: ['open'],
      evidenceLinksValid: true,
      implementationContractSame: true,
    },
  );
  recorder.check(
    'e145.contract.fidelity',
    'archive',
    'E145 Markdown 静态限定语与关键口径',
    {
      lfOnly: !markdown.includes('\r'),
      trailingLf: markdown.endsWith('\n'),
      staticOnlyPhrase: markdown.includes('仅静态闭环，不是 live 1:1'),
      residualStart: markdown.includes('E145-R01'),
      residualEnd: markdown.includes('E145-R07'),
      gateLayering: markdown.includes('4/36')
        && markdown.includes('6/36')
        && markdown.includes('32/36')
        && markdown.includes('26/36'),
      nonReplayEvidenceBoundary: markdown.includes('morphExcluded')
        && markdown.includes('eventmsg'),
    },
    {
      lfOnly: true,
      trailingLf: true,
      staticOnlyPhrase: true,
      residualStart: true,
      residualEnd: true,
      gateLayering: true,
      nonReplayEvidenceBoundary: true,
    },
  );

  const archivedArtifacts = fixture.metadata.e145Artifacts;
  recorder.check(
    'e145.fixtureArtifacts.document',
    'fixture-link',
    '归档 E145 文档 pin 与 manifest/contract 一致',
    {
      schema: archivedArtifacts.schema,
      schemaVersion: archivedArtifacts.schemaVersion,
      evidenceId: archivedArtifacts.evidenceId,
      issue: archivedArtifacts.issue,
      round: archivedArtifacts.round,
      date: archivedArtifacts.date,
      outputDirectory: archivedArtifacts.outputDirectory,
      exactSet: archivedArtifacts.exactSet,
      files: archivedArtifacts.files,
      historicalGenerator: archivedArtifacts.historicalGenerator,
      contractEvidenceReference: archivedArtifacts.contractEvidenceReference,
      manifest: archivedArtifacts.manifest,
    },
    {
      schema: 'gayax-e150-e145-archived-artifact-pins-v1',
      schemaVersion: 1,
      evidenceId: 'E145',
      issue: 114,
      round: 107,
      date: '2026-12-19',
      outputDirectory: E145_OUTPUT_DIRECTORY_RELATIVE,
      exactSet: E145_ARTIFACT_NAMES,
      files: E145_ARTIFACT_PINS,
      historicalGenerator: HISTORICAL_GENERATOR_PIN,
      contractEvidenceReference: contract.evidenceReference,
      manifest: archivedManifestProjection(manifest),
    },
  );
  return recorder;
}

function verifyFixtureMetadata(recorder, fixture, archive) {
  const { index, metadata, pins } = fixture;
  recorder.check(
    'fixture.index.pin',
    'fixture',
    'snapshot-index.json 固定 byte/line/SHA-256',
    pins.get('snapshot-index.json'),
    FIXTURE_INDEX_PIN,
  );
  recorder.check(
    'fixture.index.identity',
    'fixture',
    'fixture 身份、work item 与历史观察边界',
    {
      schema: index.schema,
      schemaVersion: index.schemaVersion,
      fixtureIdentifier: index.fixtureIdentifier,
      fixtureStatus: index.fixtureStatus,
      recordedByWorkItem: index.recordedByWorkItem,
      issue: index.issue,
      evidenceId: index.evidenceId,
      observationDate: index.observationDate,
      generatedAt: index.generatedAt,
      staticOnly: index.staticOnly,
      runtimeClaim: index.runtimeClaim,
      selfExcluded: index.selfExcluded,
    },
    {
      schema: 'gayax-e150-e145-source-observation-snapshot-index-v1',
      schemaVersion: 1,
      fixtureIdentifier:
        'e145-portal-runtime-evidence-closure/source-observation-v1',
      fixtureStatus: 'immutable-historical-source-observation',
      recordedByWorkItem: 'E150',
      issue: 122,
      evidenceId: 'E145',
      observationDate: '2026-12-19',
      generatedAt: '2026-12-19T00:00:00.000Z',
      staticOnly: true,
      runtimeClaim: false,
      selfExcluded: 'snapshot-index.json',
    },
  );
  recorder.check(
    'fixture.replayFidelity',
    'fixture',
    'fixture replayFidelity 明确不冒充 493 算法重放',
    index.replayFidelity,
    REPLAY_FIDELITY,
  );
  recorder.check(
    'fixture.boundary',
    'fixture',
    'fixture 历史/当前源码边界',
    index.historicalSourceBoundary,
    {
      originalScope: 'observed-current-working-tree',
      originalBoundary:
        'canonical 二进制/数据库/NIF 字节按 pin 校验；当前源码与导入元数据仅记录 working tree 观察快照，不宣称全局冻结。',
      claimedGloballyFrozenAtE145: false,
      preservedAsImmutableFixtureByE150: true,
      originalWorkspaceFilesPreservedByteForByte: true,
      currentProductSourceBoundary: 'drift-diagnostic-only',
    },
  );
  recorder.check(
    'fixture.exactSet',
    'fixture',
    'fixture 13 文件 exact-set 与 9 源码/4 元数据计数',
    {
      expectedFixtureFiles: index.expectedFixtureFiles,
      entries: fixture.inspected.entries,
      exactFileCount: index.exactFileCount,
      sourceFileCount: index.sourceFileCount,
      metadataFileCount: index.metadataFileCount,
      anchorCount: index.anchorCount,
      residualIds: index.residualIds,
    },
    {
      expectedFixtureFiles: FIXTURE_EXPECTED_FILES,
      entries: [...FIXTURE_EXPECTED_FILES, ...expectedDirectoriesFor(
        FIXTURE_EXPECTED_FILES,
      )].sort(),
      exactFileCount: 13,
      sourceFileCount: 9,
      metadataFileCount: 4,
      anchorCount: 23,
      residualIds: [
        'E145-R01',
        'E145-R02',
        'E145-R03',
        'E145-R04',
        'E145-R05',
        'E145-R06',
        'E145-R07',
      ],
    },
  );

  const expectedWorkspaceSources = FIXTURE_SOURCE_SPECS.map((spec) => ({
    key: spec.key,
    fixturePath: spec.fixturePath,
    logicalPath: spec.path,
    role: spec.role,
    bytes: spec.bytes,
    lines: spec.lines,
    sha256: spec.sha256,
    snapshotScope: spec.snapshotScope,
    claimedGloballyFrozen: spec.claimedGloballyFrozen,
  }));
  recorder.check(
    'fixture.workspaceSources',
    'fixture',
    'fixture 9 个完整 workspace 源文件身份',
    index.workspaceSources,
    expectedWorkspaceSources,
  );
  for (const spec of FIXTURE_SOURCE_SPECS) {
    recorder.check(
      `fixture.source.${spec.key}`,
      'fixture-sources',
      `${spec.path} 精确 bytes/lines/SHA-256`,
      {
        logicalPath: spec.path,
        fixturePath: spec.fixturePath,
        bytes: pins.get(spec.fixturePath)?.bytes,
        lines: pins.get(spec.fixturePath)?.lines,
        sha256: pins.get(spec.fixturePath)?.sha256,
      },
      {
        logicalPath: spec.path,
        fixturePath: spec.fixturePath,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      },
    );
  }
  recorder.check(
    'fixture.e145Artifacts.pins',
    'fixture',
    'fixture 固定 E145 四件套 pins 与 generator',
    {
      outputDirectory: index.e145Artifacts.outputDirectory,
      exactSet: index.e145Artifacts.exactSet,
      files: index.e145Artifacts.files,
      historicalGenerator: index.historicalGenerator,
    },
    {
      outputDirectory: E145_OUTPUT_DIRECTORY_RELATIVE,
      exactSet: E145_ARTIFACT_NAMES,
      files: E145_ARTIFACT_PINS,
      historicalGenerator: {
        ...HISTORICAL_GENERATOR_PIN,
        outputIdentitySource: 'E145 manifest.script',
      },
    },
  );
  recorder.check(
    'fixture.metadata.files',
    'fixture',
    'fixture 三份非索引元数据 pin',
    index.files
      .filter((entry) => entry.kind === 'metadata')
      .map((entry) => ({
        path: entry.path,
        bytes: entry.bytes,
        lines: entry.lines,
        sha256: entry.sha256,
      })),
    ['e145-artifacts.json', 'observed-facts.json', 'source-anchors.json']
      .map((name) => ({
        path: name,
        ...pins.get(name),
      })),
  );
  recorder.check(
    'fixture.index.matches.e145Manifest',
    'fixture-link',
    'fixture 中的 generator/E145 exact-set 与归档一致',
    {
      generator: index.historicalGenerator,
      exactSet: index.e145Artifacts.exactSet,
      manifestScript: archive.manifest.script,
    },
    {
      generator: {
        ...HISTORICAL_GENERATOR_PIN,
        outputIdentitySource: 'E145 manifest.script',
      },
      exactSet: E145_ARTIFACT_NAMES,
      manifestScript: HISTORICAL_GENERATOR_PIN,
    },
  );
  return metadata;
}

function verifyFrozenAnchors(recorder, fixture, archive) {
  const anchorDocument = fixture.metadata.sourceAnchors;
  const evidenceAnchors = archive.evidence.web.sourceAnchors;
  const sourceByPath = new Map(
    fixture.index.workspaceSources.map((entry) => [
      entry.logicalPath,
      {
        entry,
        text: fixture.texts.get(entry.fixturePath),
      },
    ]),
  );
  recorder.check(
    'fixture.anchors.document',
    'anchors',
    '23 anchors 文档 schema/count/ID 集合与 E145 归档一致',
    {
      schema: anchorDocument.schema,
      schemaVersion: anchorDocument.schemaVersion,
      evidenceId: anchorDocument.evidenceId,
      count: anchorDocument.count,
      ids: anchorDocument.anchors.map((entry) => entry.id),
      sameAsEvidence: isDeepStrictEqual(
        anchorDocument.anchors,
        evidenceAnchors,
      ),
    },
    {
      schema: 'gayax-e150-e145-source-anchor-observations-v1',
      schemaVersion: 1,
      evidenceId: 'E145',
      count: 23,
      ids: EXPECTED_ANCHOR_IDS,
      sameAsEvidence: true,
    },
  );

  for (const anchor of anchorDocument.anchors) {
    const source = sourceByPath.get(anchor.path);
    if (!source || typeof source.text !== 'string') {
      throw new Error(`anchor source missing in fixture: ${anchor.path}`);
    }
    const positions = occurrencesForNeedle(source.text, anchor.needle);
    const occurrenceIndex = anchor.occurrenceIndex ?? 0;
    const selected = positions[occurrenceIndex] ?? null;
    const recomputed = {
      actualOccurrences: positions.length,
      line: selected === null ? null : lineAtPosition(source.text, selected),
      fileSha256: source.entry.sha256,
      expectedOccurrences: anchor.expectedOccurrences,
      expectedLine: anchor.expectedLine,
      occurrenceIndex,
      snapshotScope: 'observed-current-working-tree',
      claimedGloballyFrozen: false,
    };
    recorder.check(
      `fixture.anchor.${anchor.id}`,
      'anchors',
      `${anchor.id} 从冻结完整源字节重算`,
      recomputed,
      {
        actualOccurrences: anchor.actualOccurrences,
        line: anchor.line,
        fileSha256: anchor.fileSha256,
        expectedOccurrences: anchor.expectedOccurrences,
        expectedLine: anchor.expectedLine,
        occurrenceIndex: anchor.occurrenceIndex ?? 0,
        snapshotScope: anchor.snapshotScope,
        claimedGloballyFrozen: anchor.claimedGloballyFrozen,
      },
    );
  }
  const environment = sourceByPath.get(
    'gayax-web/src/environment-mesh.js',
  );
  const morphExcludedAnchor = anchorDocument.anchors.find(
    (entry) => (
      entry.id === 'source.environmentMesh.noMorphExcludedProductRule'
    ),
  );
  recorder.check(
    'fixture.wholeFile.morphExcludedNegative',
    'anchors',
    'environment-mesh.js 全文件 morphExcluded 否定条件为 0',
    {
      occurrences: occurrencesForNeedle(
        environment.text,
        'morphExcluded',
      ).length,
      anchorOccurrences: morphExcludedAnchor.actualOccurrences,
      anchorLine: morphExcludedAnchor.line,
      fullFilePreservedBytes: environment.entry.bytes,
    },
    {
      occurrences: 0,
      anchorOccurrences: 0,
      anchorLine: null,
      fullFilePreservedBytes: 36_679,
    },
  );
  return sourceByPath;
}

function verifyFrozenFactsAndEvidence(recorder, fixture, archive, derived) {
  const { evidence, contract, manifest } = archive;
  const { observedFacts: facts } = fixture.metadata;
  const anchors = fixture.metadata.sourceAnchors.anchors;
  const anchorById = new Map(anchors.map((entry) => [entry.id, entry]));
  const expectedWorkspaceInputs = FIXTURE_SOURCE_SPECS.map((spec) => ({
    key: spec.key,
    path: spec.path,
    fixturePath: spec.fixturePath,
    role: spec.role,
    bytes: spec.bytes,
    lines: spec.lines,
    sha256: spec.sha256,
    snapshotScope: spec.snapshotScope,
    claimedGloballyFrozen: spec.claimedGloballyFrozen,
  }));
  recorder.check(
    'facts.workspaceInputs',
    'observed-facts',
    'observed facts 固定 9 个 workspace 输入',
    facts.workspaceInputs,
    expectedWorkspaceInputs,
  );
  recorder.check(
    'facts.rootAndBoundary',
    'observed-facts',
    'observed facts 根身份、sourceSnapshot 与 readonlyBoundary',
    {
      schema: facts.schema,
      schemaVersion: facts.schemaVersion,
      evidenceId: facts.evidenceId,
      round: facts.round,
      date: facts.date,
      issue: facts.issue,
      routeKey: facts.routeKey,
      routeIds: facts.routeIds,
      title: facts.title,
      status: facts.status,
      generatedAt: facts.generatedAt,
      staticOnly: facts.staticOnly,
      runtimeClaim: facts.runtimeClaim,
      sourceSnapshot: facts.sourceSnapshot,
      readonlyBoundary: facts.readonlyBoundary,
    },
    {
      schema: 'gayax-e150-e145-source-observation-facts-v1',
      schemaVersion: 1,
      evidenceId: evidence.evidenceId,
      round: evidence.round,
      date: evidence.date,
      issue: evidence.issue,
      routeKey: evidence.routeKey,
      routeIds: evidence.routeIds,
      title: evidence.title,
      status: evidence.status,
      generatedAt: evidence.generatedAt,
      staticOnly: evidence.staticOnly,
      runtimeClaim: evidence.runtimeClaim,
      sourceSnapshot: evidence.sourceSnapshot,
      readonlyBoundary: evidence.readonlyBoundary,
    },
  );
  recorder.check(
    'facts.evidence.workspace',
    'observed-facts',
    'E145 evidence/manifest workspace pins 与 fixture 9 文件一致',
    {
      evidence: evidence.inputs.workspace,
      manifest: manifest.inputs.workspace,
      fixtureProjection: facts.workspaceInputs.map((entry) => {
        const { key, fixturePath, ...rest } = entry;
        return rest;
      }),
    },
    {
      evidence: FIXTURE_SOURCE_SPECS.map((spec) => ({
        path: spec.path,
        role: spec.role,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
        snapshotScope: spec.snapshotScope,
        claimedGloballyFrozen: spec.claimedGloballyFrozen,
      })),
      manifest: FIXTURE_SOURCE_SPECS.map((spec) => ({
        path: spec.path,
        role: spec.role,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
        snapshotScope: spec.snapshotScope,
        claimedGloballyFrozen: spec.claimedGloballyFrozen,
      })),
      fixtureProjection: FIXTURE_SOURCE_SPECS.map((spec) => ({
        path: spec.path,
        role: spec.role,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
        snapshotScope: spec.snapshotScope,
        claimedGloballyFrozen: spec.claimedGloballyFrozen,
      })),
    },
  );

  const importerAnchor = anchorById.get(
    'source.importer.archiveLimitation',
  );
  const expectedImporter = {
    blockStart: derived.importer.blockStart,
    blockEnd: derived.importer.blockEnd,
    blockBytes: derived.importer.blockBytes,
    blockLines: derived.importer.blockLines,
    blockSha256: derived.importer.blockSha256,
    modelSpecs: derived.importer.modelSpecs,
    modelSpecIds: derived.importer.modelSpecIds,
    convertedModelIds: evidence.web.importer.convertedModelIds,
    archivedUnconvertedModelIds:
      evidence.web.importer.archivedUnconvertedModelIds,
    archiveLimitation: importerAnchor.needle,
  };
  recorder.check(
    'facts.importer',
    'observed-facts',
    'importer modelSpecs 从冻结源码重算并与归档一致',
    facts.importer,
    expectedImporter,
  );
  recorder.check(
    'evidence.web.importer',
    'observed-facts',
    'E145 importer converted/archived/model spec IDs',
    evidence.web.importer,
    {
      modelSpecIds: ['es_portal', 'ge_portal'],
      convertedModelIds: ['es_portal', 'ge_portal'],
      archivedUnconvertedModelIds: ['portal_1', 'el_portal', 'ge_fire02'],
    },
  );

  const expectedPortalAssets = {
    allowlistedModelIds: derived.portalAssets.allowlistedModelIds,
    allowlistedTextureNames: derived.portalAssets.allowlistedTextureNames,
    importerModelSpecIds: evidence.web.importer.modelSpecIds,
    archivedModelAvailability:
      evidence.web.portalAssets.archivedModelAvailability,
    runtimeModels: evidence.web.portalAssets.runtimeModels,
    runtimeTextures: evidence.web.portalAssets.runtimeTextures,
    manifestSource: evidence.web.portalAssets.manifestSource,
    manifestSummary: evidence.web.portalAssets.manifestSummary,
    limitations: evidence.web.portalAssets.limitations,
  };
  recorder.check(
    'facts.portalAssets',
    'observed-facts',
    'allowlist/runtime models/textures 与冻结源码和归档一致',
    facts.portalAssets,
    expectedPortalAssets,
  );
  recorder.check(
    'evidence.web.portalAssets.allowlist',
    'observed-facts',
    'E145 allowlist 仅 es_portal/ge_portal 与四张 PNG',
    {
      allowlistedModelIds:
        evidence.web.portalAssets.allowlistedModelIds,
      importerModelSpecIds:
        evidence.web.portalAssets.importerModelSpecIds,
      runtimeModelIds:
        evidence.web.portalAssets.runtimeModels.map((entry) => entry.id),
      runtimeTextureFiles:
        evidence.web.portalAssets.runtimeTextures.map(
          (entry) => entry.fileName,
        ),
      archivedModelAvailability:
        evidence.web.portalAssets.archivedModelAvailability,
    },
    {
      allowlistedModelIds: ['es_portal', 'ge_portal'],
      importerModelSpecIds: ['es_portal', 'ge_portal'],
      runtimeModelIds: ['es_portal', 'ge_portal'],
      runtimeTextureFiles: [
        'es_portal_00.png',
        'es_portal_01.png',
        'ge_portal_00.png',
        'ge_portal_01.png',
      ],
      archivedModelAvailability: {
        el_portal: null,
        ge_fire02: null,
        portal_1: null,
      },
    },
  );

  const expectedRenderer = {
    modelIdSignature: derived.renderer.modelIdSignature,
    explicitModelRegex: derived.renderer.explicitModelRegex,
    explicitModelIds: derived.renderer.explicitModelIds,
    defaultSelection: derived.renderer.defaultSelection,
    resolvePortalRenderDataSignature:
      derived.renderer.resolvePortalRenderDataSignature,
    filters: derived.renderer.filters,
    filterCount: derived.renderer.filterCount,
    renderDataFilterLine: derived.renderer.renderDataFilterLine,
    preloadFilterLine: derived.renderer.preloadFilterLine,
    drawFilterLine: derived.renderer.drawFilterLine,
    resolvePortalRenderDataTotal:
      evidence.web.renderer.resolvePortalRenderDataTotal,
    evidenceModelIdSource:
      evidence.web.renderer.resolvePortalModelIdSource,
  };
  recorder.check(
    'facts.renderer',
    'observed-facts',
    'renderer model selection 与三处 visibility filter 事实',
    facts.renderer,
    expectedRenderer,
  );
  recorder.check(
    'evidence.web.renderer',
    'observed-facts',
    'E145 renderer 0 渲染与三处过滤事实',
    {
      filters: evidence.web.renderer.filters,
      renderDataFilterLine: evidence.web.renderer.renderDataFilterLine,
      preloadFilterLine: evidence.web.renderer.preloadFilterLine,
      drawFilterLine: evidence.web.renderer.drawFilterLine,
      resolvePortalRenderDataTotal:
        evidence.web.renderer.resolvePortalRenderDataTotal,
    },
    {
      filters:
        'portal?.visible !== false && portal?.visibleInWorld !== false',
      renderDataFilterLine: derived.renderer.renderDataFilterLine,
      preloadFilterLine: derived.renderer.preloadFilterLine,
      drawFilterLine: derived.renderer.drawFilterLine,
      resolvePortalRenderDataTotal: 0,
    },
  );

  const expectedServerRoutes = {
    modelRouteLiteral: derived.serverRoutes.modelRouteLiteral,
    modelRouteLine: derived.serverRoutes.modelRouteLine,
    textureRouteLiteral: derived.serverRoutes.textureRouteLiteral,
    textureRouteLine: derived.serverRoutes.textureRouteLine,
    modelMethodGate: derived.serverRoutes.modelMethodGate,
    textureMethodGate: derived.serverRoutes.textureMethodGate,
    modelMethodGateOccurrences:
      derived.serverRoutes.modelMethodGateOccurrences,
    textureMethodGateOccurrences:
      derived.serverRoutes.textureMethodGateOccurrences,
  };
  recorder.check(
    'facts.serverRoutes',
    'observed-facts',
    'server model/texture route 限制与 GET/HEAD 门',
    facts.serverRoutes,
    expectedServerRoutes,
  );
  recorder.check(
    'evidence.web.serverRoutes',
    'observed-facts',
    'E145 server routes pattern/line 一致',
    evidence.web.serverRoutes,
    {
      modelRoutePattern: derived.serverRoutes.modelRouteLiteral,
      textureRoutePattern: derived.serverRoutes.textureRouteLiteral,
      modelRouteLine: derived.serverRoutes.modelRouteLine,
      textureRouteLine: derived.serverRoutes.textureRouteLine,
    },
  );

  const expectedCollision = {
    authority: derived.collision.authority,
    candidateStatus: derived.collision.candidateStatus,
    spatialQueryHalfExtentClientUnits:
      derived.collision.spatialQueryHalfExtentClientUnits,
    candidateIndexApplied: derived.collision.candidateIndexApplied,
    authoritativeBlockingApplied:
      derived.collision.authoritativeBlockingApplied,
    canOccupySourceLine:
      anchorById.get('source.worlds.authoritativeCanOccupy').line,
    boundaries: derived.collision.boundaries,
    evidencePolicy: {
      status: derived.collision.candidateStatus,
      authority: derived.collision.authority,
      candidateIndexApplied: derived.collision.candidateIndexApplied,
      authoritativeBlockingApplied:
        derived.collision.authoritativeBlockingApplied,
      spatialQueryHalfExtentClientUnits:
        derived.collision.spatialQueryHalfExtentClientUnits,
      spatialQueryHalfExtentWorldUnits:
        derived.collision.spatialQueryHalfExtentWorldUnits,
    },
    evidenceLayers: evidence.web.collision.layers,
  };
  recorder.check(
    'facts.collision',
    'observed-facts',
    'collision 诊断边界、500/25 查询窗与 6 条源码边界',
    facts.collision,
    expectedCollision,
  );
  recorder.check(
    'evidence.web.collision',
    'observed-facts',
    'E145 collision authority/candidate policy/canOccupy 行',
    {
      authority: evidence.web.collision.authority,
      candidateIndexPolicy:
        evidence.web.collision.candidateIndexPolicy,
      canOccupySourceLine:
        evidence.web.collision.canOccupySourceLine,
      layers: evidence.web.collision.layers,
    },
    {
      authority: 'candidate-diagnostic-only',
      candidateIndexPolicy: expectedCollision.evidencePolicy,
      canOccupySourceLine:
        anchorById.get('source.worlds.authoritativeCanOccupy').line,
      layers: [
        'ZoningPoint/ZoneData AABB 与当前 Web trigger/combined exit band',
        'Portal NIF shape flags/propagate 静态诊断候选',
        '原版 world+0xffb4/TOB 空间树运行态查询（open）',
        'Web scene-collision/canOccupy（candidate-diagnostic-only，未接入）',
      ],
    },
  );

  const expectedEnvironment = {
    appCulledMask: derived.environmentMesh.appCulledMask,
    propagateSkipCollision:
      derived.environmentMesh.propagateSkipCollision,
    classifierSignature:
      derived.environmentMesh.classifierSignature,
    classifierBody: derived.environmentMesh.classifierBody,
    classifierAppCulledReturn:
      derived.environmentMesh.classifierAppCulledReturn,
    morphExcludedOccurrences:
      derived.environmentMesh.morphExcludedOccurrences,
    bitSemanticsLine:
      anchorById.get('source.environmentMesh.bitSemantics').line,
  };
  recorder.check(
    'facts.environmentMesh',
    'observed-facts',
    'environment-mesh appCulled/propagate/classifier/零 morphExcluded',
    facts.environmentMesh,
    expectedEnvironment,
  );

  const expectedGatesSummary = {
    total: evidence.counts.gates,
    direct: evidence.counts.directStaticBindingGates,
    heuristic: evidence.counts.heuristicExactAnchorGates,
    unclosedDirect: evidence.counts.unclosedDirectBindingGates,
    noEvidence: evidence.counts.noEvidenceSubsetGates,
    currentWebRendered: evidence.counts.currentWebRenderedGates,
    currentWebEsPortalModelGates:
      evidence.counts.currentWebEsPortalModelGates,
    currentWebGePortalModelGates:
      evidence.counts.currentWebGePortalModelGates,
    runtimeObserved:
      evidence.gates36.resourceClosureSummary.runtimeObserved,
  };
  recorder.check(
    'facts.gatesSummary',
    'observed-facts',
    '36 门 4/6/32/26 与当前 Web 0/36 运行态 0',
    facts.gatesSummary,
    expectedGatesSummary,
  );
  recorder.check(
    'evidence.gatesSummary',
    'observed-facts',
    'E145 36 门主口径与运行态观测全 0',
    expectedGatesSummary,
    {
      total: 36,
      direct: 4,
      heuristic: 6,
      unclosedDirect: 32,
      noEvidence: 26,
      currentWebRendered: 0,
      currentWebEsPortalModelGates: 6,
      currentWebGePortalModelGates: 30,
      runtimeObserved: {
        visibilityObserved: 0,
        animationPlaybackObserved: 0,
        collisionAuthoritativeObserved: 0,
        eventTriggerObserved: 0,
        landingObserved: 0,
        anyRuntimeClosedGateCount: 0,
      },
    },
  );
  recorder.check(
    'facts.implementationContract',
    'observed-facts',
    'implementationContract 逐字冻结',
    facts.implementationContract,
    evidence.implementationContract,
  );
  recorder.check(
    'facts.residuals',
    'observed-facts',
    'E145 7 项残余逐字冻结',
    facts.residuals,
    evidence.residuals,
  );
  const archivedAssertions = fixture.metadata.e145Artifacts.archivedAssertions;
  recorder.check(
    'fixture.archivedAssertions',
    'fixture-link',
    '归档 493 断言目录摘要与 fixture 固定值一致',
    {
      originalEvidence: archivedAssertions.originalEvidence,
      contract: archivedAssertions.contract,
      total: archivedAssertions.total,
      passed: archivedAssertions.passed,
      failed: archivedAssertions.failed,
      globallyUnique: archivedAssertions.globallyUnique,
    },
    {
      originalEvidence: 470,
      contract: 23,
      total: 493,
      passed: 493,
      failed: 0,
      globallyUnique: true,
    },
  );
}

function verifyHistoricalGenerator(generatorFile, recorder) {
  inspectRegularFile(generatorFile, 'historical generator');
  const buffer = fs.readFileSync(generatorFile);
  const actual = filePin(buffer);
  const expected = HISTORICAL_GENERATOR_PIN;
  if (
    actual.bytes !== expected.bytes
    || actual.lines !== expected.lines
    || actual.sha256 !== expected.sha256
  ) {
    throw new Error(
      `generator historical identity mismatch for ${expected.path}: `
        + `actual=${JSON.stringify(actual)} expected=${JSON.stringify({
          bytes: expected.bytes,
          lines: expected.lines,
          sha256: expected.sha256,
        })}`,
    );
  }
  recorder.check(
    'generator.historicalIdentity',
    'generator',
    'E145 historical generator 身份未改变',
    {
      path: expected.path,
      ...actual,
      identityMatchesHistorical: true,
    },
    {
      path: expected.path,
      bytes: expected.bytes,
      lines: expected.lines,
      sha256: expected.sha256,
      identityMatchesHistorical: true,
    },
  );
  return {
    path: expected.path,
    bytes: actual.bytes,
    lines: actual.lines,
    sha256: actual.sha256,
    identityMatchesHistorical: true,
  };
}

function inspectCurrentSourceRootBoundary(currentSourceRoot) {
  if (
    typeof currentSourceRoot !== 'string'
    || currentSourceRoot.trim().length === 0
  ) {
    throw new Error('current source root must be a non-empty string');
  }
  const resolvedRoot = path.resolve(currentSourceRoot);
  let stat;
  try {
    stat = fs.lstatSync(resolvedRoot);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new Error(`current source root is missing: ${resolvedRoot}`);
    }
    throw error;
  }
  if (stat.isSymbolicLink()) {
    throw new Error(
      `current source root is a symlink-or-junction: ${resolvedRoot}`,
    );
  }
  if (!stat.isDirectory()) {
    throw new Error(`current source root is not a directory: ${resolvedRoot}`);
  }
  return resolvedRoot;
}

function inspectCurrentSourcePathBoundary(resolvedRoot, logicalPath) {
  if (!isSafeRelativePath(logicalPath)) {
    throw new Error(`unsafe current source path: ${logicalPath}`);
  }
  const segments = logicalPath.split('/');
  let cursor = resolvedRoot;
  let stat = null;
  for (let index = 0; index < segments.length; index += 1) {
    cursor = path.join(cursor, segments[index]);
    if (!pathContains(resolvedRoot, cursor)) {
      throw new Error(
        `current source path escapes root: ${logicalPath}`,
      );
    }
    try {
      stat = fs.lstatSync(cursor);
    } catch (error) {
      if (error?.code === 'ENOENT') {
        return {
          target: cursor,
          stat: null,
          boundary: 'missing',
        };
      }
      throw error;
    }
    if (stat.isSymbolicLink()) {
      const scope = index === segments.length - 1 ? 'leaf' : 'nested';
      throw new Error(
        `current source ${scope} is a symlink-or-junction: `
          + `${logicalPath} (${cursor})`,
      );
    }
    if (index < segments.length - 1 && !stat.isDirectory()) {
      throw new Error(
        `current source ancestor is not a directory: ${logicalPath} `
          + `(${segments.slice(0, index + 1).join('/')})`,
      );
    }
  }
  const target = path.resolve(resolvedRoot, ...segments);
  if (!pathContains(resolvedRoot, target)) {
    throw new Error(`current source path escapes root: ${logicalPath}`);
  }
  return {
    target,
    stat,
    boundary: 'regular-path',
  };
}

function inspectCurrentSourceSnapshot(currentSourceRoot) {
  const resolvedRoot = inspectCurrentSourceRootBoundary(currentSourceRoot);
  const entries = [];
  const texts = new Map();
  const buffers = new Map();
  for (const spec of FIXTURE_SOURCE_SPECS) {
    const { target, stat } = inspectCurrentSourcePathBoundary(
      resolvedRoot,
      spec.path,
    );
    let status;
    let current = null;
    if (!stat) {
      status = 'missing';
    } else if (!stat.isFile()) {
      status = 'non-regular';
    } else {
      const buffer = fs.readFileSync(target);
      const pin = filePin(buffer);
      current = pin;
      buffers.set(spec.path, buffer);
      texts.set(spec.path, buffer.toString('utf8'));
      status = (
        pin.bytes === spec.bytes
        && pin.lines === spec.lines
        && pin.sha256 === spec.sha256
      )
        ? 'unchanged'
        : 'changed';
    }
    entries.push({
      key: spec.key,
      logicalPath: spec.path,
      status,
      byteChanged: status !== 'unchanged',
      historical: {
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      },
      current,
    });
  }
  return {
    resolvedRoot,
    entries,
    texts,
    buffers,
    boundary: {
      rootLstatRegularDirectory: true,
      nestedJunctionsRejected: true,
      leafJunctionsRejected: true,
      lexicalPathContainmentVerified: true,
    },
  };
}

function inspectAnchorDrift(anchorDocument, currentSnapshot) {
  const entries = anchorDocument.anchors.map((anchor) => {
    const sourceText = currentSnapshot.texts.get(anchor.path);
    let currentOccurrences = 0;
    let currentLine = null;
    if (typeof sourceText === 'string') {
      const positions = occurrencesForNeedle(sourceText, anchor.needle);
      currentOccurrences = positions.length;
      const selected = positions[anchor.occurrenceIndex ?? 0] ?? null;
      currentLine = selected === null
        ? null
        : lineAtPosition(sourceText, selected);
    }
    const lineDrift = currentLine !== anchor.line;
    const occurrenceDrift = (
      currentOccurrences !== anchor.actualOccurrences
      || (currentLine === null) !== (anchor.line === null)
    );
    return {
      id: anchor.id,
      path: anchor.path,
      needle: anchor.needle,
      occurrenceIndex: anchor.occurrenceIndex ?? 0,
      historicalOccurrences: anchor.actualOccurrences,
      currentOccurrences,
      historicalLine: anchor.line,
      currentLine,
      expectedOccurrences: anchor.expectedOccurrences,
      expectedLine: anchor.expectedLine,
      lineDrift,
      occurrenceDrift,
      exact: !lineDrift && !occurrenceDrift,
    };
  });
  return {
    checkedCount: entries.length,
    exactCount: entries.filter((entry) => entry.exact).length,
    lineDriftCount: entries.filter((entry) => entry.lineDrift).length,
    occurrenceDriftCount: entries.filter((entry) => entry.occurrenceDrift).length,
    entries,
  };
}

function structuralComparison(id, historicalValue, deriveCurrent) {
  try {
    const currentValue = deriveCurrent();
    return {
      id,
      matched: isDeepStrictEqual(
        jsonValue(historicalValue),
        jsonValue(currentValue),
      ),
      historicalValue: jsonValue(historicalValue),
      currentValue: jsonValue(currentValue),
    };
  } catch (error) {
    return {
      id,
      matched: false,
      historicalValue: jsonValue(historicalValue),
      currentValue: null,
      error: error.message,
    };
  }
}

function inspectStructuralDrift(fixture, currentSnapshot) {
  const facts = fixture.metadata.observedFacts;
  const fixtureWorldsText = fixture.texts.get(
    'source/gayax-web/src/worlds.js',
  );
  const requireCurrent = (logicalPath) => {
    const value = currentSnapshot.texts.get(logicalPath);
    if (typeof value !== 'string') {
      throw new Error(`current source unavailable: ${logicalPath}`);
    }
    return value;
  };
  const entries = [
    structuralComparison(
      'worlds.portalProjection',
      deriveWorldsProjectionFacts(fixtureWorldsText),
      () => deriveWorldsProjectionFacts(
        requireCurrent('gayax-web/src/worlds.js'),
      ),
    ),
    structuralComparison(
      'importer.modelSpecs',
      facts.importer.modelSpecs,
      () => deriveImporterFacts(requireCurrent(
        'gayax-web/scripts/import-gayax-portal-assets.js',
      )).modelSpecs,
    ),
    structuralComparison(
      'portalAssets.allowlist',
      facts.portalAssets.allowlistedModelIds,
      () => derivePortalAssetsFacts(requireCurrent(
        'gayax-web/src/portal-assets.js',
      )).allowlistedModelIds,
    ),
    structuralComparison(
      'portalAssets.allowlistTextures',
      facts.portalAssets.allowlistedTextureNames,
      () => derivePortalAssetsFacts(requireCurrent(
        'gayax-web/src/portal-assets.js',
      )).allowlistedTextureNames,
    ),
    structuralComparison(
      'renderer.modelIdResolution',
      {
        modelIdSignature: facts.renderer.modelIdSignature,
        explicitModelRegex: facts.renderer.explicitModelRegex,
        explicitModelIds: facts.renderer.explicitModelIds,
        defaultSelection: facts.renderer.defaultSelection,
      },
      () => {
        const current = deriveRendererFacts(requireCurrent(
          'gayax-web/public/world-renderer.js',
        ));
        return {
          modelIdSignature: current.modelIdSignature,
          explicitModelRegex: current.explicitModelRegex,
          explicitModelIds: current.explicitModelIds,
          defaultSelection: current.defaultSelection,
        };
      },
    ),
    structuralComparison(
      'renderer.visibilityFilters',
      {
        filters: facts.renderer.filters,
        filterCount: facts.renderer.filterCount,
      },
      () => {
        const current = deriveRendererFacts(requireCurrent(
          'gayax-web/public/world-renderer.js',
        ));
        return {
          filters: current.filters,
          filterCount: current.filterCount,
        };
      },
    ),
    structuralComparison(
      'renderer.renderDataFunction',
      {
        signature: facts.renderer.resolvePortalRenderDataSignature,
        present: true,
      },
      () => {
        const signature = facts.renderer.resolvePortalRenderDataSignature;
        const source = requireCurrent('gayax-web/public/world-renderer.js');
        return {
          signature,
          present: Boolean(extractFunctionBlock(source, signature)),
        };
      },
    ),
    structuralComparison(
      'serverRoutes.portalRoutes',
      {
        modelRouteLiteral: facts.serverRoutes.modelRouteLiteral,
        textureRouteLiteral: facts.serverRoutes.textureRouteLiteral,
        modelMethodGate: facts.serverRoutes.modelMethodGate,
        textureMethodGate: facts.serverRoutes.textureMethodGate,
        modelMethodGateOccurrences:
          facts.serverRoutes.modelMethodGateOccurrences,
        textureMethodGateOccurrences:
          facts.serverRoutes.textureMethodGateOccurrences,
      },
      () => {
        const current = deriveServerRoutesFacts(requireCurrent(
          'gayax-web/src/server.js',
        ));
        return {
          modelRouteLiteral: current.modelRouteLiteral,
          textureRouteLiteral: current.textureRouteLiteral,
          modelMethodGate: current.modelMethodGate,
          textureMethodGate: current.textureMethodGate,
          modelMethodGateOccurrences: current.modelMethodGateOccurrences,
          textureMethodGateOccurrences:
            current.textureMethodGateOccurrences,
        };
      },
    ),
    structuralComparison(
      'collision.diagnosticBoundary',
      {
        authority: facts.collision.authority,
        candidateStatus: facts.collision.candidateStatus,
        spatialQueryHalfExtentClientUnits:
          facts.collision.spatialQueryHalfExtentClientUnits,
        spatialQueryHalfExtentWorldUnits:
          facts.collision.evidencePolicy.spatialQueryHalfExtentWorldUnits,
        candidateIndexApplied: facts.collision.candidateIndexApplied,
        authoritativeBlockingApplied:
          facts.collision.authoritativeBlockingApplied,
        boundaries: facts.collision.boundaries,
      },
      () => {
        const current = deriveCollisionFacts(
          requireCurrent('gayax-web/src/scene-collision.js'),
          requireCurrent('gayax-web/src/environment-mesh.js'),
        );
        return {
          authority: current.authority,
          candidateStatus: current.candidateStatus,
          spatialQueryHalfExtentClientUnits:
            current.spatialQueryHalfExtentClientUnits,
          spatialQueryHalfExtentWorldUnits:
            current.spatialQueryHalfExtentWorldUnits,
          candidateIndexApplied: current.candidateIndexApplied,
          authoritativeBlockingApplied:
            current.authoritativeBlockingApplied,
          boundaries: current.boundaries,
        };
      },
    ),
    structuralComparison(
      'environmentMesh.cullAndVisibility',
      {
        appCulledMask: facts.environmentMesh.appCulledMask,
        propagateSkipCollision:
          facts.environmentMesh.propagateSkipCollision,
        classifierBody: facts.environmentMesh.classifierBody,
        classifierAppCulledReturn:
          facts.environmentMesh.classifierAppCulledReturn,
        morphExcludedOccurrences:
          facts.environmentMesh.morphExcludedOccurrences,
      },
      () => {
        const current = deriveEnvironmentMeshFacts(requireCurrent(
          'gayax-web/src/environment-mesh.js',
        ));
        return {
          appCulledMask: current.appCulledMask,
          propagateSkipCollision: current.propagateSkipCollision,
          classifierBody: current.classifierBody,
          classifierAppCulledReturn: current.classifierAppCulledReturn,
          morphExcludedOccurrences: current.morphExcludedOccurrences,
        };
      },
    ),
  ];
  return {
    checkedCount: entries.length,
    matchedCount: entries.filter((entry) => entry.matched).length,
    driftCount: entries.filter((entry) => !entry.matched).length,
    entries,
  };
}

export function inspectSourceDrift({
  fixtureDirectory = FIXTURE_DIRECTORY,
  e145OutputDirectory = E145_OUTPUT_DIRECTORY,
  generatorFile = E145_GENERATOR_PATH,
  currentSourceRoot = repoRoot,
} = {}) {
  const historical = verifyHistoricalPortalArchive({
    fixtureDirectory,
    e145OutputDirectory,
    generatorFile,
  });
  const archive = loadVerifiedE145Archive(e145OutputDirectory);
  const fixture = loadVerifiedFixture(fixtureDirectory);
  assertSame(
    fixture.metadata.e145Artifacts.files,
    E145_ARTIFACT_PINS,
    'drift fixture E145 artifact pins',
  );
  assertSame(
    archive.evidence.web.sourceAnchors,
    fixture.metadata.sourceAnchors.anchors,
    'drift anchor document',
  );
  const currentSnapshot = inspectCurrentSourceSnapshot(currentSourceRoot);
  const byteDrift = {
    sourceRootBoundary: 'current-working-tree-read-only',
    sourceRootBoundaryChecks: currentSnapshot.boundary,
    checkedFileCount: currentSnapshot.entries.length,
    changedFileCount: currentSnapshot.entries.filter(
      (entry) => entry.status !== 'unchanged',
    ).length,
    unchangedFileCount: currentSnapshot.entries.filter(
      (entry) => entry.status === 'unchanged',
    ).length,
    missingFileCount: currentSnapshot.entries.filter(
      (entry) => entry.status === 'missing',
    ).length,
    nonRegularFileCount: currentSnapshot.entries.filter(
      (entry) => (
        entry.status === 'non-regular'
        || entry.status === 'symlink-or-junction'
      ),
    ).length,
    totalHistoricalBytes: currentSnapshot.entries.reduce(
      (sum, entry) => sum + entry.historical.bytes,
      0,
    ),
    totalCurrentBytes: currentSnapshot.entries.reduce(
      (sum, entry) => sum + (entry.current?.bytes ?? 0),
      0,
    ),
    entries: currentSnapshot.entries,
  };
  const anchorDrift = inspectAnchorDrift(
    fixture.metadata.sourceAnchors,
    currentSnapshot,
  );
  const structuralDrift = inspectStructuralDrift(
    fixture,
    currentSnapshot,
  );
  const driftDetected = (
    byteDrift.changedFileCount > 0
    || anchorDrift.exactCount !== anchorDrift.checkedCount
    || structuralDrift.driftCount > 0
  );
  return {
    mode: 'source-drift',
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: driftDetected ? 'drift-detected' : 'no-drift',
    driftDetected,
    historicalReadback: {
      status: historical.status,
      assertions: historical.verification.assertionsCount,
      archivedE145Assertions: 493,
      archivedE145AssertionsExecuted: false,
      replayFidelity: historical.replayFidelity,
    },
    byteDrift,
    anchorDrift,
    structuralDrift,
    readonlyBoundary: {
      mode: 'read-only-current-source-drift-comparison',
      currentSourceRootBoundaryValidated: true,
      currentProductModulesImported: false,
      e145OutputsModified: false,
      w039OutputsModified: false,
      e150OutputsModified: false,
      networkAccess: false,
      serviceStarted: false,
      databaseServiceStarted: false,
      browserStarted: false,
      gitMutation: false,
    },
  };
}

export function verifyHistoricalPortalArchive({
  e145OutputDirectory = E145_OUTPUT_DIRECTORY,
  fixtureDirectory = FIXTURE_DIRECTORY,
  generatorFile = E145_GENERATOR_PATH,
} = {}) {
  const archive = loadVerifiedE145Archive(e145OutputDirectory);
  const fixture = loadVerifiedFixture(fixtureDirectory);
  const recorder = createRecorder();
  validateE145ArchiveInternals(archive, fixture, recorder);
  verifyFixtureMetadata(recorder, fixture, archive);
  const sourceByPath = verifyFrozenAnchors(recorder, fixture, archive);
  const sourceTexts = new Map(
    [...sourceByPath.entries()].map(([logicalPath, value]) => [
      logicalPath,
      value.text,
    ]),
  );
  const derived = deriveAllSourceFacts(sourceTexts);
  verifyFrozenFactsAndEvidence(recorder, fixture, archive, derived);
  const generator = verifyHistoricalGenerator(generatorFile, recorder);
  const summary = recorder.summary();
  assertSame(
    summary.failedAssertions,
    0,
    'historical verification failed assertions',
  );

  return {
    mode: 'verify',
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: 'verified',
    historicalArchiveVerified: true,
    archivedE145: {
      evidenceId: archive.evidence.evidenceId,
      issue: archive.evidence.issue,
      round: archive.evidence.round,
      date: archive.evidence.date,
      outputDirectory: E145_OUTPUT_DIRECTORY_RELATIVE,
      exactSet: [...E145_ARTIFACT_NAMES],
      files: Object.fromEntries(
        E145_ARTIFACT_NAMES.map((name) => [
          name,
          {
            path: E145_ARTIFACT_PINS[name].path,
            bytes: archive.files.get(name).bytes,
            lines: archive.files.get(name).lines,
            sha256: archive.files.get(name).sha256,
          },
        ]),
      ),
      assertions: {
        originalEvidence: archive.evidence.assertions.length,
        contract: archive.contract.assertions.length,
        archivedTotal:
          archive.evidence.assertions.length + archive.contract.assertions.length,
        executedByE150: false,
      },
      residualCount: archive.evidence.residuals.length,
      residuals: jsonValue(archive.evidence.residuals),
      claims: archive.contract.claims.length,
    },
    fixture: {
      fixtureIdentifier:
        'e145-portal-runtime-evidence-closure/source-observation-v1',
      snapshotIndexPin: { ...FIXTURE_INDEX_PIN },
      exactFileCount: FIXTURE_EXPECTED_FILES.length,
      sourceFileCount: FIXTURE_SOURCE_SPECS.length,
      metadataFileCount: 4,
      anchorCount: fixture.metadata.sourceAnchors.anchors.length,
      files: Object.fromEntries(
        FIXTURE_EXPECTED_FILES.map((name) => [
          name,
          {
            path: `${FIXTURE_DIRECTORY_RELATIVE}/${name}`,
            ...filePin(fixture.buffers.get(name)),
          },
        ]),
      ),
      sourcePins: FIXTURE_SOURCE_SPECS.map((spec) => ({
        key: spec.key,
        path: spec.path,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      })),
    },
    generator,
    replayFidelity: { ...REPLAY_FIDELITY },
    verification: {
      assertions: recorder.entries,
      assertionsCount: summary.assertions,
      passedAssertions: summary.passedAssertions,
      failedAssertions: summary.failedAssertions,
      uniqueAssertionIds: summary.uniqueAssertionIds,
    },
    readonlyBoundary: {
      mode: 'read-only-historical-archive-verification',
      currentProductSourceRead: false,
      currentProductModulesImported: false,
      e145OutputsModified: false,
      w039OutputsModified: false,
      e150OutputsWritten: false,
      assetsModified: false,
      networkAccess: false,
      serviceStarted: false,
      databaseServiceStarted: false,
      browserStarted: false,
      vmStarted: false,
      gitMutation: false,
    },
  };
}

const E150_MANIFEST_NAME = 'manifest.json';
const E150_VERIFICATION_SCHEMA =
  'gayax-e150-e145-history-verification-v1';
const E150_MANIFEST_SCHEMA =
  'gayax-e150-e145-history-verification-manifest-v1';
const E150_RESIDUAL_REGISTER_SCHEMA =
  'gayax-e150-e145-residual-register-v1';

function readScriptIdentity() {
  const buffer = fs.readFileSync(scriptPath);
  return {
    path: E150_SCRIPT_RELATIVE,
    ...filePin(buffer),
  };
}

function markdownCell(value) {
  return String(value)
    .replaceAll('|', '\\|')
    .replaceAll('\r', '')
    .replaceAll('\n', ' ');
}

function buildResidualRegister(historical) {
  const e145Residuals = jsonValue(historical.archivedE145.residuals);
  const e150Residuals = jsonValue(E150_WORK_ITEM_RESIDUALS);
  return {
    schema: E150_RESIDUAL_REGISTER_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    staticOnly: true,
    runtimeClaim: false,
    e145HistoricalResiduals: e145Residuals,
    e150WorkItemResiduals: e150Residuals,
    counts: {
      e145Historical: e145Residuals.length,
      e150WorkItem: e150Residuals.length,
      total: e145Residuals.length + e150Residuals.length,
      open:
        e145Residuals.filter((entry) => entry.status === 'open').length
        + e150Residuals.filter((entry) => entry.status === 'open').length,
    },
    boundary:
      'E145 七项残余保持原归档口径；E150-R01..R04 仅记录历史回读、当前漂移分层与未执行重放边界，不关闭任何运行态残余。',
  };
}

function renderHistoryVerificationMarkdown(historical, residualRegister) {
  const lines = [];
  const add = (line = '') => lines.push(line);
  const archived = historical.archivedE145;
  const fixture = historical.fixture;
  const assertionCount = historical.verification.assertionsCount;
  add('# E150：E145 历史源码观察 fixture 与当前源码漂移分层');
  add('');
  add('> [!warning] 静态历史回读边界');
  add('> **仅静态历史回读，不冒充 E145 完整 493 条算法重放，也不是 live 1:1**。本产物只读取冻结 fixture、归档 E145 四件套与历史 generator 身份；未导入当前产品模块，未启动服务、数据库、浏览器、VM 或网络，也未修改 E145 输出。');
  add('');
  add(`- 工作项：\`${WORK_ITEM}\`；Issue：\`#${ISSUE}\`；日期：\`${ROUND_DATE}\``);
  add(`- 生成根：\`${FIXED_TIMESTAMP}\`；\`staticOnly=true\`、\`runtimeClaim=false\``);
  add(`- 历史回读：\`${historical.status}\`；内部断言 \`${assertionCount}/${assertionCount}\`、\`failed=0\`、唯一 ID \`${historical.verification.uniqueAssertionIds}\``);
  add(`- 归档 E145：原始证据 \`${archived.assertions.originalEvidence}\` + 合同 \`${archived.assertions.contract}\` = \`${archived.assertions.archivedTotal}\` 条断言签名/摘要闭包；由 E150 实际逐条执行：\`${archived.assertions.executedByE150}\``);
  add('- 明确声明：本轮**不冒充完整 493 条 E145 算法重放**，归档断言只作不可变身份、摘要、唯一性与闭包核对，未重新执行其算法主体。');
  add('');
  add('## 1. 冻结 fixture exact-set');
  add('');
  add(`- 目录：\`${FIXTURE_DIRECTORY_RELATIVE}/\`；固定 \`${fixture.exactFileCount}\` 文件 = \`${fixture.sourceFileCount}\` 个完整 workspace 源码 + \`${fixture.metadataFileCount}\` 个元数据。`);
  add(`- \`snapshot-index.json\`：${fixture.snapshotIndexPin.bytes} B / ${fixture.snapshotIndexPin.lines} 行 / \`${fixture.snapshotIndexPin.sha256}\`。`);
  add(`- \`source-anchors.json\`：\`${fixture.anchorCount}\` 条锚点；全部从冻结完整源字节重新命中与计行，不读取当前 working tree。`);
  add('');
  add('| fixture 文件 | 字节 | 行数 | SHA-256 |');
  add('| --- | ---: | ---: | --- |');
  for (const [name, pin] of Object.entries(fixture.files)) {
    add(`| \`${name}\` | ${pin.bytes} | ${pin.lines} | \`${pin.sha256}\` |`);
  }
  add('');
  add('## 2. 归档 E145 四件套');
  add('');
  add('| 文件 | 字节 | 行数 | SHA-256 |');
  add('| --- | ---: | ---: | --- |');
  for (const [name, pin] of Object.entries(archived.files)) {
    add(`| \`${name}\` | ${pin.bytes} | ${pin.lines} | \`${pin.sha256}\` |`);
  }
  add('');
  add(`- E145 历史 generator：\`${historical.generator.path}\`，${historical.generator.bytes} B / ${historical.generator.lines} 行 / \`${historical.generator.sha256}\`；身份独立 pin，篡改即失败。`);
  add('- E145 输出、fixture 与 generator 均按 exact pin 校验；`manifest.json` 自排除，额外项、缺件、目录、symlink/junction 与字节漂移均 fail-closed。');
  add('');
  add('## 3. 回读重算与不冒充范围');
  add('');
  add('- 从冻结 9 个完整源文件重算 23 anchors、importer modelSpecs、allowlist、renderer model/3 filters、server route gates、collision 边界与 app-culled/classifier 事实。');
  add(`- 本轮内部命名断言 \`${assertionCount}\` 条全部通过；这些是 E150 对冻结证据的静态回读断言，不等于重新执行 E145 的 493 条算法断言。`);
  add(`- \`archivedE145AssertionsExecuted=${historical.replayFidelity.archivedE145AssertionsExecuted}\`；\`full493AlgorithmReplayPerformed=${historical.replayFidelity.full493AlgorithmReplayPerformed}\`；\`claimsFullE145Replay=${historical.replayFidelity.claimsFullE145Replay}\`；\`liveRuntimeReplayPerformed=${historical.replayFidelity.liveRuntimeReplayPerformed}\`。`);
  add('- 默认 `--verify` 只回读历史层；未来产品源码变化不参与历史退出码，仅由独立 `--source-drift` 报告 byte/anchor/structural 漂移。');
  add('');
  add('## 4. E145 历史开放残余');
  add('');
  add('| 残余 | 状态 | 责任路线 | 内容 |');
  add('| --- | --- | --- | --- |');
  for (const residual of archived.residuals) {
    add(`| \`${residual.id}\` | \`${residual.status}\` | \`${residual.owner}\` | ${markdownCell(residual.detail)} |`);
  }
  add('');
  add('## 5. E150 回读层残余');
  add('');
  add('| 残余 | 状态 | 内容 |');
  add('| --- | --- | --- |');
  for (const residual of residualRegister.e150WorkItemResiduals) {
    add(`| \`${residual.id}\` | \`${residual.status}\` | ${markdownCell(residual.detail)} |`);
  }
  add('');
  add('## 6. 复算与门禁');
  add('');
  add('```powershell');
  add(`node ${E150_SCRIPT_RELATIVE} --write`);
  add(`node ${E150_SCRIPT_RELATIVE} --verify`);
  add(`node ${E150_SCRIPT_RELATIVE} --source-drift`);
  add(`node --test ${E150_TEST_RELATIVE}`);
  add('```');
  add('');
  add('- `--write` 同轮双写四件 exact-set，每次写后逐字节读回并验证两次 pin 完全一致。');
  add('- `manifest.json` 不含自身 hash 且 `outputs` 只列另外三件；JSON 为递归排序键 + 2 空格 + LF，Markdown 仅 LF。');
  add('- 只写 E150 输出目录；产品源码、E145 输出、W039 输出、资产、数据库、浏览器、服务、VM 与 Git 均未修改。');
  add('');
  return `${lines.join('\n')}\n`;
}

function createHistoryVerificationBundle(historical) {
  const residualRegister = buildResidualRegister(historical);
  const verificationDocument = {
    schema: E150_VERIFICATION_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    staticOnly: true,
    runtimeClaim: false,
    status: historical.status,
    historicalArchiveVerified: historical.historicalArchiveVerified,
    archivedE145: historical.archivedE145,
    fixture: historical.fixture,
    generator: historical.generator,
    replayFidelity: historical.replayFidelity,
    verification: historical.verification,
    readonlyBoundary: historical.readonlyBoundary,
  };
  const verificationJson = stableJson(verificationDocument);
  const residualJson = stableJson(residualRegister);
  const markdown = renderHistoryVerificationMarkdown(
    historical,
    residualRegister,
  );
  if (markdown.includes('\r') || !markdown.endsWith('\n')) {
    throw new Error('history-verification.md must use LF and end with LF');
  }
  const nonManifestBuffers = new Map([
    [
      'history-verification.json',
      Buffer.from(verificationJson, 'utf8'),
    ],
    [
      'history-verification.md',
      Buffer.from(markdown, 'utf8'),
    ],
    [
      'residual-register.json',
      Buffer.from(residualJson, 'utf8'),
    ],
  ]);
  const roles = {
    'history-verification.json':
      'canonical historical readback verification document',
    'history-verification.md':
      'static historical readback and residual summary',
    'residual-register.json':
      'canonical E145 historical and E150 layer residual register',
  };
  const manifest = {
    schema: E150_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: 'historical-readback-static-verified',
    staticOnly: true,
    runtimeClaim: false,
    generatedBy: E150_SCRIPT_RELATIVE,
    script: readScriptIdentity(),
    selfExcluded: E150_MANIFEST_NAME,
    expectedFiles: [...E150_ARTIFACT_NAMES],
    historicalLayer: {
      fixtureIdentifier: historical.fixture.fixtureIdentifier,
      fixtureExactFileCount: historical.fixture.exactFileCount,
      fixtureAnchorCount: historical.fixture.anchorCount,
      snapshotIndexPin: historical.fixture.snapshotIndexPin,
    },
    e145Archive: {
      outputDirectory: E145_OUTPUT_DIRECTORY_RELATIVE,
      exactSet: [...E145_ARTIFACT_NAMES],
      files: jsonValue(E145_ARTIFACT_PINS),
      generator: {
        ...HISTORICAL_GENERATOR_PIN,
      },
      assertionsTotal: historical.archivedE145.assertions.archivedTotal,
      assertionsExecuted: false,
      residualCount: historical.archivedE145.residualCount,
    },
    replayFidelity: { ...REPLAY_FIDELITY },
    outputs: Object.fromEntries(
      [...nonManifestBuffers.entries()].map(([name, buffer]) => [
        name,
        {
          path: `${E150_OUTPUT_DIRECTORY_RELATIVE}/${name}`,
          role: roles[name],
          ...outputEntry(buffer),
        },
      ]),
    ),
    deliverables: {
      script: {
        logicalPath: E150_SCRIPT_RELATIVE,
        outputSetMember: false,
      },
      test: {
        logicalPath: E150_TEST_RELATIVE,
        outputSetMember: false,
      },
      report: {
        logicalPath: E150_REPORT_RELATIVE,
        outputSetMember: false,
      },
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: FIXED_TIMESTAMP,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingLf: true,
      markdownLfOnly: true,
      exactSet: [...E150_ARTIFACT_NAMES],
      manifestIncludesSelfHash: false,
      sameRunDoubleWrite: true,
      readbackPasses: 2,
      liveByteReadback: true,
      rejectsExtraEntries: true,
      rejectsMissingEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
    },
    readonlyBoundary: {
      productSourceModified: false,
      e145OutputsModified: false,
      w039OutputsModified: false,
      assetsModified: false,
      networkAccess: false,
      serviceStarted: false,
      databaseServiceStarted: false,
      browserStarted: false,
      vmStarted: false,
      gitMutation: false,
    },
  };
  const manifestText = stableJson(manifest);
  const files = new Map([
    ...nonManifestBuffers,
    [E150_MANIFEST_NAME, Buffer.from(manifestText, 'utf8')],
  ]);
  const orderedFiles = new Map(
    E150_ARTIFACT_NAMES.map((name) => {
      const buffer = files.get(name);
      if (!buffer) throw new Error(`bundle missing output: ${name}`);
      return [name, buffer];
    }),
  );
  const bundle = {
    historical,
    verificationDocument,
    residualRegister,
    manifest,
    files: orderedFiles,
  };
  assertHistoryBundleInvariants(bundle);
  return bundle;
}

export function assertHistoryManifestSelfExclusion(
  manifest,
  files = null,
) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('history manifest must be an object');
  }
  if (
    manifest.selfExcluded !== E150_MANIFEST_NAME
    || !hasNoSelfHashFields(manifest)
  ) {
    throw new Error('history manifest self-exclusion metadata mismatch');
  }
  assertSame(
    manifest.expectedFiles,
    E150_ARTIFACT_NAMES,
    'history manifest expectedFiles',
  );
  const nonManifestNames = E150_ARTIFACT_NAMES.filter(
    (name) => name !== E150_MANIFEST_NAME,
  );
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...nonManifestNames].sort(),
    'history manifest output keys',
  );
  if (Object.hasOwn(manifest.outputs ?? {}, E150_MANIFEST_NAME)) {
    throw new Error(
      'history manifest outputs must exclude manifest.json',
    );
  }
  if (files) {
    const manifestHash = sha256(Buffer.from(stableJson(manifest), 'utf8'));
    for (const name of nonManifestNames) {
      const value = files.get(name);
      const text = Buffer.isBuffer(value)
        ? value.toString('utf8')
        : String(value ?? '');
      if (text.includes(manifestHash)) {
        throw new Error(`${name} embeds the history manifest hash`);
      }
    }
  }
}

export function assertHistoryBundleInvariants(bundle) {
  const { manifest, files, historical } = bundle;
  if (
    manifest?.schema !== E150_MANIFEST_SCHEMA
    || manifest.schemaVersion !== 1
    || manifest.workItem !== WORK_ITEM
    || manifest.issue !== ISSUE
    || manifest.date !== ROUND_DATE
    || manifest.generatedAt !== FIXED_TIMESTAMP
    || manifest.staticOnly !== true
    || manifest.runtimeClaim !== false
  ) {
    throw new Error('history manifest root declaration mismatch');
  }
  if (
    manifest.e145Archive?.assertionsExecuted !== false
    || manifest.e145Archive?.assertionsTotal !== 493
    || !isDeepStrictEqual(manifest.replayFidelity, REPLAY_FIDELITY)
  ) {
    throw new Error('history manifest historical replay boundary mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...E150_ARTIFACT_NAMES].sort(),
    'history bundle exact file set',
  );
  assertHistoryManifestSelfExclusion(manifest, files);
  for (const name of E150_ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`history bundle buffer invalid: ${name}`);
    }
    if (name.endsWith('.json')) {
      const raw = buffer.toString('utf8');
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        throw new Error(`${name} is not valid JSON: ${error.message}`);
      }
      if (stableJson(parsed) !== raw) {
        throw new Error(`${name} is not canonical sorted JSON`);
      }
    }
  }
  const markdownBuffer = files.get('history-verification.md');
  const markdown = markdownBuffer.toString('utf8');
  if (
    markdownBuffer.includes(0x0d)
    || !markdown.endsWith('\n')
    || !markdown.includes('E145-R01')
    || !markdown.includes('E145-R07')
    || !markdown.includes('不冒充完整 493 条 E145 算法重放')
  ) {
    throw new Error('history-verification.md invariants failed');
  }
  for (const [name, entry] of Object.entries(manifest.outputs)) {
    const pin = outputEntry(files.get(name));
    if (
      entry.bytes !== pin.bytes
      || entry.lines !== pin.lines
      || entry.sha256 !== pin.sha256
      || entry.path !== `${E150_OUTPUT_DIRECTORY_RELATIVE}/${name}`
    ) {
      throw new Error(`history manifest output pin mismatch: ${name}`);
    }
  }
  if (
    !isDeepStrictEqual(
      bundle.verificationDocument.archivedE145,
      historical.archivedE145,
    )
    || !isDeepStrictEqual(
      bundle.verificationDocument.verification,
      historical.verification,
    )
    || !isDeepStrictEqual(
      bundle.verificationDocument.replayFidelity,
      REPLAY_FIDELITY,
    )
  ) {
    throw new Error('history verification document mismatch');
  }
}

function assertWritableHistoryOutputShape(shape) {
  if (!shape.exists) return;
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular output entries: ${shape.nonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected output entries: ${shape.unexpectedEntries.join(', ')}`,
    );
  }
}

function writeHistoryBundleToDirectory(outputDirectory, bundle) {
  const before = inspectExactDirectory(
    outputDirectory,
    E150_ARTIFACT_NAMES,
    { label: 'output' },
  );
  assertWritableHistoryOutputShape(before);
  if (!before.exists) {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }
  for (const name of E150_ARTIFACT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, name),
      bundle.files.get(name),
    );
  }
  const after = inspectExactDirectory(
    outputDirectory,
    E150_ARTIFACT_NAMES,
    { label: 'output' },
  );
  assertExactDirectoryShape(after, { label: 'output' });
  return after;
}

function readbackHistoryBundle(outputDirectory, bundle) {
  const shape = inspectExactDirectory(
    outputDirectory,
    E150_ARTIFACT_NAMES,
    { label: 'output' },
  );
  assertExactDirectoryShape(shape, { label: 'output' });
  const pins = {};
  const actualBuffers = new Map();
  for (const name of E150_ARTIFACT_NAMES) {
    const actual = fs.readFileSync(path.join(outputDirectory, name));
    const expected = bundle.files.get(name);
    if (!actual.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(actual)}/${actual.length}B `
          + `expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    actualBuffers.set(name, actual);
    pins[name] = outputEntry(actual);
  }
  const manifest = JSON.parse(
    actualBuffers.get(E150_MANIFEST_NAME).toString('utf8'),
  );
  assertHistoryManifestSelfExclusion(manifest, actualBuffers);
  return {
    inspected: shape,
    actualBuffers,
    filePins: pins,
    manifest,
  };
}

export function verifyHistoryOutputArtifacts({
  outputDirectory = E150_OUTPUT_DIRECTORY,
  fixtureDirectory = FIXTURE_DIRECTORY,
  e145OutputDirectory = E145_OUTPUT_DIRECTORY,
  generatorFile = E145_GENERATOR_PATH,
} = {}) {
  const shape = inspectExactDirectory(
    outputDirectory,
    E150_ARTIFACT_NAMES,
    { label: 'output' },
  );
  assertExactDirectoryShape(shape, { label: 'output' });
  const historical = verifyHistoricalPortalArchive({
    fixtureDirectory,
    e145OutputDirectory,
    generatorFile,
  });
  const bundle = createHistoryVerificationBundle(historical);
  const readback = readbackHistoryBundle(outputDirectory, bundle);
  return {
    mode: 'verify',
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: 'verified',
    historicalStatus: historical.status,
    outputDirectory,
    exactFileCount: E150_ARTIFACT_NAMES.length,
    exactFiles: [...E150_ARTIFACT_NAMES],
    filePins: readback.filePins,
    manifest: readback.manifest,
    verification: {
      assertions: historical.verification.assertionsCount,
      passedAssertions: historical.verification.passedAssertions,
      failedAssertions: historical.verification.failedAssertions,
      uniqueAssertionIds: historical.verification.uniqueAssertionIds,
      archivedE145Assertions: 493,
      archivedE145AssertionsExecuted: false,
    },
  };
}

export function writeHistoryVerificationArtifacts({
  outputDirectory = E150_OUTPUT_DIRECTORY,
  fixtureDirectory = FIXTURE_DIRECTORY,
  e145OutputDirectory = E145_OUTPUT_DIRECTORY,
  generatorFile = E145_GENERATOR_PATH,
} = {}) {
  const historicalFirst = verifyHistoricalPortalArchive({
    fixtureDirectory,
    e145OutputDirectory,
    generatorFile,
  });
  const firstBundle = createHistoryVerificationBundle(historicalFirst);
  writeHistoryBundleToDirectory(outputDirectory, firstBundle);
  const firstReadback = readbackHistoryBundle(outputDirectory, firstBundle);

  const historicalSecond = verifyHistoricalPortalArchive({
    fixtureDirectory,
    e145OutputDirectory,
    generatorFile,
  });
  const secondBundle = createHistoryVerificationBundle(historicalSecond);
  for (const name of E150_ARTIFACT_NAMES) {
    if (
      !firstBundle.files.get(name).equals(secondBundle.files.get(name))
    ) {
      throw new Error(`double-write bundle drift before second write: ${name}`);
    }
  }
  writeHistoryBundleToDirectory(outputDirectory, secondBundle);
  const secondReadback = readbackHistoryBundle(outputDirectory, secondBundle);
  const doubleWriteStable = isDeepStrictEqual(
    firstReadback.filePins,
    secondReadback.filePins,
  );
  if (!doubleWriteStable) {
    throw new Error('double-write stable pin check failed');
  }
  return {
    mode: 'write',
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: 'written-double-write-readback-verified',
    historicalStatus: historicalSecond.status,
    outputDirectory,
    exactFileCount: E150_ARTIFACT_NAMES.length,
    exactFiles: [...E150_ARTIFACT_NAMES],
    doubleWriteStable,
    readbackPasses: 2,
    filePins: secondReadback.filePins,
    manifest: secondReadback.manifest,
    verification: {
      assertions: historicalSecond.verification.assertionsCount,
      passedAssertions: historicalSecond.verification.passedAssertions,
      failedAssertions: historicalSecond.verification.failedAssertions,
      uniqueAssertionIds: historicalSecond.verification.uniqueAssertionIds,
      archivedE145Assertions: 493,
      archivedE145AssertionsExecuted: false,
    },
  };
}

export function parseCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const allowed = new Set([
    '--verify',
    '--write',
    '--source-drift',
    '--help',
  ]);
  const seen = new Set();
  for (const argument of argv) {
    if (!allowed.has(argument)) {
      throw new Error(`unknown or positional argument: ${argument}`);
    }
    if (seen.has(argument)) {
      throw new Error(`duplicate argument: ${argument}`);
    }
    seen.add(argument);
  }
  if (seen.has('--help') && seen.size !== 1) {
    throw new Error('--help cannot be combined with other arguments');
  }
  if (seen.has('--verify') && seen.has('--write')) {
    throw new Error('--verify cannot be combined with --write');
  }
  if (seen.has('--source-drift') && seen.size !== 1) {
    throw new Error(
      '--source-drift cannot be combined with other arguments',
    );
  }
  if (seen.has('--help')) {
    return {
      mode: 'help',
      noArg: false,
      verify: false,
      write: false,
      sourceDrift: false,
      help: true,
    };
  }
  if (seen.has('--write')) {
    return {
      mode: 'write',
      noArg: false,
      verify: false,
      write: true,
      sourceDrift: false,
      help: false,
    };
  }
  if (seen.has('--source-drift')) {
    return {
      mode: 'source-drift',
      noArg: false,
      verify: false,
      write: false,
      sourceDrift: true,
      help: false,
    };
  }
  return {
    mode: 'verify',
    noArg: seen.size === 0,
    verify: true,
    write: false,
    sourceDrift: false,
    help: false,
  };
}

function helpText() {
  return [
    `Usage: node ${E150_SCRIPT_RELATIVE} [--verify|--write|--source-drift|--help]`,
    '',
    '  --verify       read-only verify frozen E145 archive/fixture and E150 output when present',
    '  --write        double-write the exact four-file E150 set, then byte-read back both passes',
    '  --source-drift compare frozen historical source observations with current working-tree files (read-only)',
    '  --help         show this help without loading project inputs',
    '',
    'No arguments: identical to --verify.',
    '',
  ].join('\n');
}

function pathEntryExists(target) {
  try {
    fs.lstatSync(target);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

export async function runCli(
  argv = [],
  {
    outputDirectory = E150_OUTPUT_DIRECTORY,
    e150OutputDirectory = outputDirectory,
    fixtureDirectory = FIXTURE_DIRECTORY,
    e145OutputDirectory = E145_OUTPUT_DIRECTORY,
    generatorFile = E145_GENERATOR_PATH,
    currentSourceRoot = repoRoot,
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parseCliArgs(argv);
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    let result;
    if (options.write) {
      const written = writeHistoryVerificationArtifacts({
        outputDirectory: e150OutputDirectory,
        fixtureDirectory,
        e145OutputDirectory,
        generatorFile,
      });
      result = {
        ...written,
        mode: 'write',
        exitCode: 0,
      };
    } else if (options.sourceDrift) {
      const drift = inspectSourceDrift({
        fixtureDirectory,
        e145OutputDirectory,
        generatorFile,
        currentSourceRoot,
      });
      result = {
        ...drift,
        exitCode: 0,
      };
    } else {
      const historical = verifyHistoricalPortalArchive({
        fixtureDirectory,
        e145OutputDirectory,
        generatorFile,
      });
      let e150Output;
      if (pathEntryExists(e150OutputDirectory)) {
        e150Output = {
          status: 'verified',
          verified: true,
          written: false,
          ...verifyHistoryOutputArtifacts({
            outputDirectory: e150OutputDirectory,
            fixtureDirectory,
            e145OutputDirectory,
            generatorFile,
          }),
        };
      } else {
        e150Output = {
          status: 'absent-read-only-skip',
          outputDirectory: e150OutputDirectory,
          verified: false,
          written: false,
        };
      }
      result = {
        ...historical,
        mode: 'verify',
        exitCode: 0,
        noArg: options.noArg,
        status: 'verified',
        historicalStatus: historical.status,
        e150Output,
      };
    }
    stdout(stableJson(result, 0));
    return result;
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
}

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(scriptPath);
    const resolvedEntryPath = fs.realpathSync.native(
      path.resolve(entryPath),
    );
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  const result = await runCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
