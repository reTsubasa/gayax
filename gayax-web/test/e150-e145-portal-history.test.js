import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  E145_ARTIFACT_NAMES,
  E145_ARTIFACT_PINS,
  E145_OUTPUT_DIRECTORY_RELATIVE,
  E150_ARTIFACT_NAMES,
  E150_OUTPUT_DIRECTORY_RELATIVE,
  FIXTURE_DIRECTORY_RELATIVE,
  FIXTURE_EXPECTED_FILES,
  FIXTURE_INDEX_PIN,
  FIXTURE_SOURCE_SPECS,
  REPLAY_FIDELITY,
  stableJson,
  verifyHistoricalPortalArchive,
  verifyHistoryOutputArtifacts,
  writeHistoryVerificationArtifacts,
  inspectSourceDrift,
  parseCliArgs,
  runCli,
} from '../scripts/verify-e150-e145-portal-history.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const fixtureDirectory = path.join(repoRoot, ...FIXTURE_DIRECTORY_RELATIVE.split('/'));
const e145OutputDirectory = path.join(
  repoRoot,
  ...E145_OUTPUT_DIRECTORY_RELATIVE.split('/'),
);
const e150OutputDirectory = path.join(
  repoRoot,
  ...E150_OUTPUT_DIRECTORY_RELATIVE.split('/'),
);
const e145GeneratorPath = path.join(
  webRoot,
  'scripts',
  'verify-e145-portal-runtime-evidence-closure.mjs',
);
const w039OutputDirectory = path.join(
  webRoot,
  'output',
  'rf-w039-portal-runtime-admission',
);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

function countLines(value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8');
  if (buffer.length === 0) return 0;
  let lines = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return lines + (buffer[buffer.length - 1] === 0x0a ? 0 : 1);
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

function copyDirectory(source, target) {
  fs.cpSync(source, target, { recursive: true, errorOnExist: true });
}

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

function writeBaselineSourceFixture(targetRoot) {
  for (const spec of FIXTURE_SOURCE_SPECS) {
    const fixtureSourcePath = path.join(
      fixtureDirectory,
      ...spec.fixturePath.split('/'),
    );
    const targetPath = path.join(targetRoot, ...spec.path.split('/'));
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.copyFileSync(fixtureSourcePath, targetPath);
  }
}

function rewriteCanonicalJson(filePath, value) {
  fs.writeFileSync(filePath, Buffer.from(stableJson(value), 'utf8'));
}

function forgeE145ArchiveForCurrentSource(targetDirectory, sourceRoot) {
  copyDirectory(e145OutputDirectory, targetDirectory);
  const evidencePath = path.join(targetDirectory, 'original-evidence.json');
  const contractPath = path.join(targetDirectory, 'closure-contract.json');
  const manifestPath = path.join(targetDirectory, 'manifest.json');
  const evidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));
  const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const changedLogicalPath = 'gayax-web/src/portal-assets.js';
  const currentBuffer = fs.readFileSync(
    path.join(sourceRoot, ...changedLogicalPath.split('/')),
  );
  const workspaceEntry = evidence.inputs.workspace.find(
    (entry) => entry.path === changedLogicalPath,
  );
  assert.ok(workspaceEntry, 'fixture archive contains portal-assets workspace pin');
  workspaceEntry.bytes = currentBuffer.length;
  workspaceEntry.lines = countLines(currentBuffer);
  workspaceEntry.sha256 = sha256(currentBuffer);

  const evidenceBuffer = Buffer.from(stableJson(evidence), 'utf8');
  const evidenceIdentity = {
    bytes: evidenceBuffer.length,
    lines: countLines(evidenceBuffer),
    sha256: sha256(evidenceBuffer),
  };
  contract.evidenceReference.bytes = evidenceIdentity.bytes;
  contract.evidenceReference.lines = evidenceIdentity.lines;
  contract.evidenceReference.sha256 = evidenceIdentity.sha256;
  const contractBuffer = Buffer.from(stableJson(contract), 'utf8');
  manifest.outputs['original-evidence.json'].bytes = evidenceIdentity.bytes;
  manifest.outputs['original-evidence.json'].lines = evidenceIdentity.lines;
  manifest.outputs['original-evidence.json'].sha256 =
    evidenceIdentity.sha256;
  manifest.outputs['closure-contract.json'].bytes = contractBuffer.length;
  manifest.outputs['closure-contract.json'].lines = countLines(contractBuffer);
  manifest.outputs['closure-contract.json'].sha256 = sha256(contractBuffer);
  fs.writeFileSync(evidencePath, evidenceBuffer);
  fs.writeFileSync(contractPath, contractBuffer);
  rewriteCanonicalJson(manifestPath, manifest);
}

let temporaryRoot;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e150-'));
});

after(() => {
  if (temporaryRoot) fs.rmSync(temporaryRoot, { recursive: true, force: true });
});

test('E150 证据合同：fixture、E145 pins 与 replayFidelity 显式固定', () => {
  assert.equal(
    FIXTURE_DIRECTORY_RELATIVE,
    'gayax-web/fixtures/e145-portal-runtime-evidence-closure/source-observation-v1',
  );
  assert.equal(
    E145_OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e145-portal-runtime-evidence-closure',
  );
  assert.equal(
    E150_OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e150-e145-portal-history',
  );
  assert.deepEqual(E145_ARTIFACT_NAMES, [
    'closure-contract.json',
    'closure-contract.md',
    'manifest.json',
    'original-evidence.json',
  ]);
  assert.deepEqual(E150_ARTIFACT_NAMES, [
    'history-verification.json',
    'history-verification.md',
    'manifest.json',
    'residual-register.json',
  ]);
  assert.deepEqual(FIXTURE_EXPECTED_FILES, [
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
  assert.deepEqual(
    FIXTURE_SOURCE_SPECS.map((entry) => [
      entry.path,
      entry.bytes,
      entry.lines,
      entry.sha256,
    ]),
    [
      [
        'gayax-web/src/worlds.js',
        33_415,
        1_032,
        '288502ee34d2eac170999119912fb8b82a0570202926bb350325cc479d4adc2a',
      ],
      [
        'gayax-web/public/world-renderer.js',
        561_013,
        17_718,
        '1f6fb8c03a24afb35e70c5ee78b76020dc9d2ccb0d6dcaa1d404ff2450b15fb0',
      ],
      [
        'gayax-web/src/portal-assets.js',
        3_427,
        126,
        '4e3ca41c757ba6be67499fef8aece374c859a614caea4bfcf46707ae077e8569',
      ],
      [
        'gayax-web/src/server.js',
        65_960,
        2_075,
        '4d8eb355d2107647f6fc6cae18c985bf72fe0118e4ecd10d0d1b64a718c5ff0f',
      ],
      [
        'gayax-web/scripts/import-gayax-portal-assets.js',
        36_262,
        1_074,
        'afe156ee98a0f6ee4737b83a63c46970c81d1ee05aed93163a44528638b72aa1',
      ],
      [
        'gayax-web/src/scene-collision.js',
        35_985,
        1_059,
        '8fe24a1e98fed61c283adddf6ca8edf620ec0d5b2a569af644fdb9f635e2394a',
      ],
      [
        'gayax-web/src/environment-mesh.js',
        36_679,
        1_032,
        '13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe',
      ],
      [
        'gayax-web/src/nif-format.js',
        72_067,
        2_412,
        '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
      ],
      [
        'gayax-web/scripts/legacy-mysql.js',
        8_474,
        304,
        '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
      ],
    ],
  );
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(E145_ARTIFACT_PINS).map(([name, pin]) => [
        name,
        [pin.bytes, pin.lines, pin.sha256],
      ]),
    ),
    {
      'closure-contract.json': [
        78_495,
        2_908,
        '5c64f67025f07c1d1fc3dfade09d99558a49c442c65e15ba2f42dc08f8e46d0a',
      ],
      'closure-contract.md': [
        21_211,
        203,
        'a06cbe6a8955a100b362e6e5ab498c9fbf40d946365e23cc40be4e34e0f90a2e',
      ],
      'manifest.json': [
        19_517,
        526,
        'df62a8497deff5daf7388609e5169949a4876849b0d50400b604656f70a441ae',
      ],
      'original-evidence.json': [
        873_040,
        26_505,
        '4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732',
      ],
    },
  );
  assert.equal(FIXTURE_INDEX_PIN.bytes, 12_716);
  assert.equal(FIXTURE_INDEX_PIN.lines, 347);
  assert.equal(
    FIXTURE_INDEX_PIN.sha256,
    'd966ae9808b2a458ff4f0af062e53b43dcf6adaeb9b98d6e50e4422b0e129290',
  );
  assert.deepEqual(REPLAY_FIDELITY, {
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
});

test('fixture exact-set、全文件字节与 23 anchors 可独立回读', () => {
  const result = verifyHistoricalPortalArchive({
    fixtureDirectory,
    e145OutputDirectory,
    generatorFile: e145GeneratorPath,
  });
  assert.equal(result.status, 'verified');
  assert.equal(result.archivedE145.evidenceId, 'E145');
  assert.equal(result.archivedE145.assertions.originalEvidence, 470);
  assert.equal(result.archivedE145.assertions.contract, 23);
  assert.equal(result.archivedE145.assertions.archivedTotal, 493);
  assert.equal(result.archivedE145.assertions.executedByE150, false);
  assert.equal(result.archivedE145.residualCount, 7);
  assert.equal(result.fixture.sourceFileCount, 9);
  assert.equal(result.fixture.anchorCount, 23);
  assert.equal(result.fixture.metadataFileCount, 4);
  assert.equal(result.fixture.exactFileCount, 13);
  assert.equal(result.generator.identityMatchesHistorical, true);
  assert.equal(
    result.generator.path,
    'gayax-web/scripts/verify-e145-portal-runtime-evidence-closure.mjs',
  );
  assert.deepEqual(result.replayFidelity, REPLAY_FIDELITY);
  assert.equal(result.verification.assertions.length, 87);
  assert.equal(result.verification.assertionsCount, 87);
  assert.equal(result.verification.passedAssertions, 87);
  assert.equal(result.verification.failedAssertions, 0);
  assert.equal(
    result.verification.uniqueAssertionIds,
    result.verification.assertions.length,
  );
  assert.ok(
    result.verification.assertions.every(
      (entry) => entry.passed === true
        && JSON.stringify(entry.actual) === JSON.stringify(entry.expected),
    ),
  );

  const anchors = JSON.parse(
    fs.readFileSync(path.join(fixtureDirectory, 'source-anchors.json'), 'utf8'),
  );
  assert.equal(anchors.anchors.length, 23);
  assert.equal(
    anchors.anchors.find(
      (entry) => entry.id === 'source.environmentMesh.noMorphExcludedProductRule',
    ).actualOccurrences,
    0,
  );
  for (const anchor of anchors.anchors) {
    assert.equal(anchor.fileSha256.length, 64);
    assert.equal(anchor.snapshotScope, 'observed-current-working-tree');
    assert.equal(anchor.claimedGloballyFrozen, false);
  }
});

test('历史回读器不 import 当前产品或 E145 generator，历史入口只接受冻结输入', () => {
  const scriptText = fs.readFileSync(
    path.join(webRoot, 'scripts', 'verify-e150-e145-portal-history.mjs'),
    'utf8',
  );
  const imports = [...scriptText.matchAll(/^import\s.+?\sfrom\s+['"]([^'"]+)['"];?/gmu)]
    .map((match) => match[1]);
  assert.ok(imports.length > 0);
  assert.ok(
    imports.every((specifier) => specifier.startsWith('node:')),
    `unexpected non-builtin import: ${imports.join(', ')}`,
  );
  assert.doesNotMatch(scriptText, /import\s*\(/u);
  assert.doesNotMatch(scriptText, /createRequire\s*\(/u);
  assert.doesNotMatch(
    scriptText,
    /from\s+['"][^'"]*(?:src\/worlds|world-renderer|src\/portal-assets|src\/server|import-gayax-portal-assets)[^'"]*['"]/u,
  );

  const result = verifyHistoricalPortalArchive({
    fixtureDirectory,
    e145OutputDirectory,
    generatorFile: e145GeneratorPath,
  });
  assert.equal(result.readonlyBoundary.currentProductSourceRead, false);
  assert.equal(result.readonlyBoundary.currentProductModulesImported, false);
  assert.equal(result.readonlyBoundary.e145OutputsModified, false);
  assert.equal(result.readonlyBoundary.w039OutputsModified, false);
  assert.equal(result.readonlyBoundary.networkAccess, false);
  assert.equal(result.readonlyBoundary.serviceStarted, false);
});

test('E145 四件套 exact-set 拒绝缺件、额外、目录、junction 与篡改', () => {
  const missing = path.join(temporaryRoot, 'e145-missing');
  copyDirectory(e145OutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'closure-contract.md'));
  assert.throws(
    () => verifyHistoricalPortalArchive({
      fixtureDirectory,
      e145OutputDirectory: missing,
      generatorFile: e145GeneratorPath,
    }),
    /missing output entries: closure-contract\.md/u,
  );

  const extra = path.join(temporaryRoot, 'e145-extra');
  copyDirectory(e145OutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'unexpected.txt'), 'x');
  assert.throws(
    () => verifyHistoricalPortalArchive({
      fixtureDirectory,
      e145OutputDirectory: extra,
      generatorFile: e145GeneratorPath,
    }),
    /unexpected output entries: unexpected\.txt/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'e145-directory-entry');
  copyDirectory(e145OutputDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'closure-contract.json'));
  fs.mkdirSync(path.join(directoryEntry, 'closure-contract.json'));
  assert.throws(
    () => verifyHistoricalPortalArchive({
      fixtureDirectory,
      e145OutputDirectory: directoryEntry,
      generatorFile: e145GeneratorPath,
    }),
    /non-regular output entries: closure-contract\.json/u,
  );

  const tampered = path.join(temporaryRoot, 'e145-tampered');
  copyDirectory(e145OutputDirectory, tampered);
  fs.appendFileSync(path.join(tampered, 'original-evidence.json'), '\n');
  assert.throws(
    () => verifyHistoricalPortalArchive({
      fixtureDirectory,
      e145OutputDirectory: tampered,
      generatorFile: e145GeneratorPath,
    }),
    /E145 archive pin mismatch|original-evidence\.json/u,
  );

  const linked = path.join(temporaryRoot, 'e145-linked');
  const base = path.join(temporaryRoot, 'e145-link-base');
  copyDirectory(e145OutputDirectory, base);
  fs.symlinkSync(
    base,
    linked,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    assert.throws(
      () => verifyHistoricalPortalArchive({
        fixtureDirectory,
        e145OutputDirectory: linked,
        generatorFile: e145GeneratorPath,
      }),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linked);
  }
});

test('fixture 拒绝缺件、额外、目录、junction、anchor/facts/pins 篡改', () => {
  const missing = path.join(temporaryRoot, 'fixture-missing');
  copyDirectory(fixtureDirectory, missing);
  fs.unlinkSync(path.join(missing, 'source-anchors.json'));
  assert.throws(
    () => verifyHistoricalPortalArchive({
      fixtureDirectory: missing,
      e145OutputDirectory,
      generatorFile: e145GeneratorPath,
    }),
    /missing fixture entries: source-anchors\.json/u,
  );

  const extra = path.join(temporaryRoot, 'fixture-extra');
  copyDirectory(fixtureDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyHistoricalPortalArchive({
      fixtureDirectory: extra,
      e145OutputDirectory,
      generatorFile: e145GeneratorPath,
    }),
    /unexpected fixture entries: extra\.txt/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'fixture-directory-entry');
  copyDirectory(fixtureDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'observed-facts.json'));
  fs.mkdirSync(path.join(directoryEntry, 'observed-facts.json'));
  assert.throws(
    () => verifyHistoricalPortalArchive({
      fixtureDirectory: directoryEntry,
      e145OutputDirectory,
      generatorFile: e145GeneratorPath,
    }),
    /non-regular fixture entries: observed-facts\.json/u,
  );

  const linked = path.join(temporaryRoot, 'fixture-linked');
  fs.symlinkSync(
    fixtureDirectory,
    linked,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    assert.throws(
      () => verifyHistoricalPortalArchive({
        fixtureDirectory: linked,
        e145OutputDirectory,
        generatorFile: e145GeneratorPath,
      }),
      /fixture.*symlink-or-junction/u,
    );
  } finally {
    removeLink(linked);
  }

  for (const [name, mutate, pattern] of [
    [
      'anchor',
      (root) => {
        const target = path.join(root, 'source-anchors.json');
        const value = JSON.parse(fs.readFileSync(target, 'utf8'));
        value.anchors[0].expectedLine += 1;
        rewriteCanonicalJson(target, value);
      },
      /source-anchors\.json.*sha256 mismatch/u,
    ],
    [
      'facts',
      (root) => {
        const target = path.join(root, 'observed-facts.json');
        const value = JSON.parse(fs.readFileSync(target, 'utf8'));
        value.renderer.filters = 'forged-filter';
        rewriteCanonicalJson(target, value);
      },
      /observed-facts\.json.*sha256 mismatch/u,
    ],
    [
      'artifact pins',
      (root) => {
        const target = path.join(root, 'e145-artifacts.json');
        const value = JSON.parse(fs.readFileSync(target, 'utf8'));
        value.files['original-evidence.json'].sha256 = '0'.repeat(64);
        rewriteCanonicalJson(target, value);
      },
      /e145-artifacts\.json.*sha256 mismatch/u,
    ],
    [
      'snapshot index',
      (root) => {
        const target = path.join(root, 'snapshot-index.json');
        const value = JSON.parse(fs.readFileSync(target, 'utf8'));
        value.recordedByWorkItem = 'forged';
        rewriteCanonicalJson(target, value);
      },
      /snapshot-index\.json.*sha256 mismatch/u,
    ],
  ]) {
    const root = path.join(temporaryRoot, `fixture-tamper-${name.replaceAll(' ', '-')}`);
    copyDirectory(fixtureDirectory, root);
    mutate(root);
    assert.throws(
      () => verifyHistoricalPortalArchive({
        fixtureDirectory: root,
        e145OutputDirectory,
        generatorFile: e145GeneratorPath,
      }),
      pattern,
    );
  }
});

test('伪造 E145 档案迎合当前源码仍被 immutable pins 拒绝', () => {
  const currentRoot = path.join(temporaryRoot, 'forged-current');
  writeBaselineSourceFixture(currentRoot);
  const portalAssets = path.join(
    currentRoot,
    'gayax-web',
    'src',
    'portal-assets.js',
  );
  fs.appendFileSync(portalAssets, '\n// forged-current-source\n');

  const forgedArchive = path.join(temporaryRoot, 'forged-e145');
  forgeE145ArchiveForCurrentSource(forgedArchive, currentRoot);
  assert.throws(
    () => verifyHistoricalPortalArchive({
      fixtureDirectory,
      e145OutputDirectory: forgedArchive,
      generatorFile: e145GeneratorPath,
    }),
    /E145 archive pin mismatch|sha256 mismatch/u,
  );
});

test('历史 generator 身份被独立 pin，篡改即 fail-closed', () => {
  const generatorCopy = path.join(temporaryRoot, 'tampered-e145-generator.mjs');
  fs.copyFileSync(e145GeneratorPath, generatorCopy);
  fs.appendFileSync(generatorCopy, '\n// generator identity drift\n');
  assert.throws(
    () => verifyHistoricalPortalArchive({
      fixtureDirectory,
      e145OutputDirectory,
      generatorFile: generatorCopy,
    }),
    /generator historical identity mismatch/u,
  );
});

test('E150 独立输出四件 exact-set 双写、确定性哈希与逐字节回读', () => {
  const outputDirectory = path.join(temporaryRoot, 'e150-output');
  const written = writeHistoryVerificationArtifacts({
    outputDirectory,
    fixtureDirectory,
    e145OutputDirectory,
    generatorFile: e145GeneratorPath,
  });
  assert.equal(written.status, 'written-double-write-readback-verified');
  assert.equal(written.doubleWriteStable, true);
  assert.equal(written.readbackPasses, 2);
  assert.deepEqual(
    Object.keys(written.filePins),
    [
      'history-verification.json',
      'history-verification.md',
      'manifest.json',
      'residual-register.json',
    ],
  );
  assert.deepEqual(
    fs.readdirSync(outputDirectory).sort(),
    E150_ARTIFACT_NAMES,
  );
  assert.equal(written.filePins['manifest.json'].sha256.length, 64);
  assert.equal(written.manifest.selfExcluded, 'manifest.json');
  assert.equal(
    Object.hasOwn(written.manifest.outputs, 'manifest.json'),
    false,
  );
  assert.deepEqual(written.manifest.expectedFiles, E150_ARTIFACT_NAMES);
  assert.equal(written.manifest.staticOnly, true);
  assert.equal(written.manifest.runtimeClaim, false);
  assert.equal(written.manifest.e145Archive.assertionsExecuted, false);
  assert.equal(
    written.manifest.replayFidelity.full493AlgorithmReplayPerformed,
    false,
  );

  const verificationText = fs.readFileSync(
    path.join(outputDirectory, 'history-verification.json'),
    'utf8',
  );
  assert.equal(stableJson(JSON.parse(verificationText)), verificationText);
  const report = fs.readFileSync(
    path.join(outputDirectory, 'history-verification.md'),
    'utf8',
  );
  assert.equal(report.includes('\r'), false);
  assert.equal(report.endsWith('\n'), true);
  assert.match(report, /E145-R01/u);
  assert.match(report, /E145-R07/u);
  assert.match(report, /full 493|493 条.*未.*执行|不冒充.*493/u);

  const verified = verifyHistoryOutputArtifacts({ outputDirectory });
  assert.equal(verified.status, 'verified');
  assert.equal(verified.exactFileCount, 4);
  assert.deepEqual(
    directoryHashes(outputDirectory),
    Object.fromEntries(
      Object.entries(written.filePins).map(([name, pin]) => [
        name,
        pin.sha256,
      ]),
    ),
  );
});

test('E150 输出 exact-set 同样拒绝缺件、额外、目录、junction 与篡改', () => {
  const base = path.join(temporaryRoot, 'e150-output-base');
  writeHistoryVerificationArtifacts({
    outputDirectory: base,
    fixtureDirectory,
    e145OutputDirectory,
    generatorFile: e145GeneratorPath,
  });

  const missing = path.join(temporaryRoot, 'e150-output-missing');
  copyDirectory(base, missing);
  fs.unlinkSync(path.join(missing, 'residual-register.json'));
  assert.throws(
    () => verifyHistoryOutputArtifacts({ outputDirectory: missing }),
    /missing output entries: residual-register\.json/u,
  );

  const extra = path.join(temporaryRoot, 'e150-output-extra');
  copyDirectory(base, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyHistoryOutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/u,
  );

  const tampered = path.join(temporaryRoot, 'e150-output-tampered');
  copyDirectory(base, tampered);
  fs.appendFileSync(path.join(tampered, 'history-verification.json'), '\n');
  assert.throws(
    () => verifyHistoryOutputArtifacts({ outputDirectory: tampered }),
    /history-verification\.json/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'e150-output-dir-entry');
  copyDirectory(base, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'manifest.json'));
  fs.mkdirSync(path.join(directoryEntry, 'manifest.json'));
  assert.throws(
    () => verifyHistoryOutputArtifacts({ outputDirectory: directoryEntry }),
    /non-regular output entries: manifest\.json/u,
  );

  const linked = path.join(temporaryRoot, 'e150-output-linked');
  fs.symlinkSync(
    base,
    linked,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    assert.throws(
      () => verifyHistoryOutputArtifacts({ outputDirectory: linked }),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linked);
  }
});

test('source-drift 分层报告 byte/anchor/structural，历史回读仍 verified', () => {
  const cleanRoot = path.join(temporaryRoot, 'drift-clean');
  writeBaselineSourceFixture(cleanRoot);
  const clean = inspectSourceDrift({
    fixtureDirectory,
    currentSourceRoot: cleanRoot,
    generatorFile: e145GeneratorPath,
  });
  assert.equal(clean.historicalReadback.status, 'verified');
  assert.equal(clean.driftDetected, false);
  assert.equal(clean.byteDrift.changedFileCount, 0);
  assert.equal(clean.anchorDrift.exactCount, 23);
  assert.equal(clean.anchorDrift.lineDriftCount, 0);
  assert.equal(clean.anchorDrift.occurrenceDriftCount, 0);
  assert.equal(clean.structuralDrift.driftCount, 0);

  const appendRoot = path.join(temporaryRoot, 'drift-append');
  writeBaselineSourceFixture(appendRoot);
  fs.appendFileSync(
    path.join(appendRoot, 'gayax-web', 'src', 'worlds.js'),
    '\n// comment-only source drift\n',
  );
  const appendDrift = inspectSourceDrift({
    fixtureDirectory,
    currentSourceRoot: appendRoot,
    generatorFile: e145GeneratorPath,
  });
  assert.equal(appendDrift.historicalReadback.status, 'verified');
  assert.equal(appendDrift.driftDetected, true);
  assert.equal(appendDrift.byteDrift.changedFileCount, 1);
  assert.equal(appendDrift.anchorDrift.exactCount, 23);
  assert.equal(appendDrift.anchorDrift.lineDriftCount, 0);
  assert.equal(appendDrift.structuralDrift.driftCount, 0);

  const moveRoot = path.join(temporaryRoot, 'drift-anchor-move');
  writeBaselineSourceFixture(moveRoot);
  const portalAssetsPath = path.join(
    moveRoot,
    'gayax-web',
    'src',
    'portal-assets.js',
  );
  fs.writeFileSync(
    portalAssetsPath,
    `// inserted comment moves allowlist anchor\n${fs.readFileSync(portalAssetsPath, 'utf8')}`,
  );
  const moveDrift = inspectSourceDrift({
    fixtureDirectory,
    currentSourceRoot: moveRoot,
    generatorFile: e145GeneratorPath,
  });
  assert.equal(moveDrift.historicalReadback.status, 'verified');
  assert.equal(moveDrift.driftDetected, true);
  assert.equal(moveDrift.anchorDrift.lineDriftCount, 1);
  assert.equal(moveDrift.anchorDrift.occurrenceDriftCount, 0);
  assert.equal(
    moveDrift.anchorDrift.entries.find(
      (entry) => entry.id === 'source.portalAssets.allowlist',
    ).historicalLine,
    11,
  );
  assert.equal(
    moveDrift.anchorDrift.entries.find(
      (entry) => entry.id === 'source.portalAssets.allowlist',
    ).currentLine,
    12,
  );
  assert.equal(moveDrift.structuralDrift.driftCount, 0);

  const behaviorRoot = path.join(temporaryRoot, 'drift-behavior');
  writeBaselineSourceFixture(behaviorRoot);
  const rendererPath = path.join(
    behaviorRoot,
    'gayax-web',
    'public',
    'world-renderer.js',
  );
  const rendererText = fs.readFileSync(rendererPath, 'utf8');
  const changedRenderer = rendererText.replace(
    'portal?.visible !== false && portal?.visibleInWorld !== false',
    'portal?.visible === true && portal?.visibleInWorld !== false',
  );
  assert.notEqual(changedRenderer, rendererText);
  fs.writeFileSync(rendererPath, changedRenderer, 'utf8');
  const behaviorDrift = inspectSourceDrift({
    fixtureDirectory,
    currentSourceRoot: behaviorRoot,
    generatorFile: e145GeneratorPath,
  });
  assert.equal(behaviorDrift.historicalReadback.status, 'verified');
  assert.equal(behaviorDrift.driftDetected, true);
  assert.equal(behaviorDrift.anchorDrift.occurrenceDriftCount, 3);
  assert.equal(
    behaviorDrift.anchorDrift.entries.find(
      (entry) => entry.id === 'source.renderer.renderDataFilter',
    ).currentOccurrences,
    2,
  );
  assert.ok(behaviorDrift.structuralDrift.driftCount >= 1);
  assert.ok(
    behaviorDrift.structuralDrift.entries.some(
      (entry) => entry.id === 'renderer.visibilityFilters',
    ),
  );

  const allowlistRoot = path.join(temporaryRoot, 'drift-allowlist');
  writeBaselineSourceFixture(allowlistRoot);
  const allowlistPath = path.join(
    allowlistRoot,
    'gayax-web',
    'src',
    'portal-assets.js',
  );
  const allowlistText = fs.readFileSync(allowlistPath, 'utf8');
  const changedAllowlist = allowlistText.replace(
    "['es_portal', 'ge_portal']);",
    "['es_portal', 'ge_portal', 'portal_1']);",
  );
  assert.notEqual(changedAllowlist, allowlistText);
  fs.writeFileSync(allowlistPath, changedAllowlist, 'utf8');
  const allowlistDrift = inspectSourceDrift({
    fixtureDirectory,
    currentSourceRoot: allowlistRoot,
    generatorFile: e145GeneratorPath,
  });
  assert.equal(allowlistDrift.historicalReadback.status, 'verified');
  assert.deepEqual(
    allowlistDrift.structuralDrift.entries.find(
      (entry) => entry.id === 'portalAssets.allowlist',
    ).currentValue,
    ['es_portal', 'ge_portal', 'portal_1'],
  );
  assert.equal(allowlistDrift.driftDetected, true);

  const importerRoot = path.join(temporaryRoot, 'drift-importer-spec');
  writeBaselineSourceFixture(importerRoot);
  const importerPath = path.join(
    importerRoot,
    'gayax-web',
    'scripts',
    'import-gayax-portal-assets.js',
  );
  const importerText = fs.readFileSync(importerPath, 'utf8');
  const changedImporter = importerText.replace(
    "extraBlockTypes: ['NiUVController', 'NiUVData'],",
    'extraBlockTypes: [],',
  );
  assert.notEqual(changedImporter, importerText);
  fs.writeFileSync(importerPath, changedImporter, 'utf8');
  const importerDrift = inspectSourceDrift({
    fixtureDirectory,
    currentSourceRoot: importerRoot,
    generatorFile: e145GeneratorPath,
  });
  assert.equal(importerDrift.historicalReadback.status, 'verified');
  assert.ok(
    importerDrift.structuralDrift.entries.some(
      (entry) => entry.id === 'importer.modelSpecs',
    ),
  );
});

test('source-drift 拒绝根、嵌套目录与叶子的 junction', () => {
  const rootTarget = path.join(temporaryRoot, 'drift-junction-root-target');
  writeBaselineSourceFixture(rootTarget);
  const rootLink = path.join(temporaryRoot, 'drift-junction-root-link');
  createDirectoryLink(rootTarget, rootLink);
  try {
    assert.throws(
      () => inspectSourceDrift({
        fixtureDirectory,
        currentSourceRoot: rootLink,
        generatorFile: e145GeneratorPath,
      }),
      /current source root is a symlink-or-junction/u,
    );
  } finally {
    removeLink(rootLink);
  }

  const nestedRoot = path.join(temporaryRoot, 'drift-junction-nested');
  writeBaselineSourceFixture(nestedRoot);
  const nestedSourceDirectory = path.join(nestedRoot, 'gayax-web', 'src');
  fs.rmSync(nestedSourceDirectory, { recursive: true, force: true });
  createDirectoryLink(
    path.join(fixtureDirectory, 'source', 'gayax-web', 'src'),
    nestedSourceDirectory,
  );
  try {
    assert.throws(
      () => inspectSourceDrift({
        fixtureDirectory,
        currentSourceRoot: nestedRoot,
        generatorFile: e145GeneratorPath,
      }),
      /current source nested is a symlink-or-junction: gayax-web\/src\/worlds\.js/u,
    );
  } finally {
    removeLink(nestedSourceDirectory);
  }

  const leafRoot = path.join(temporaryRoot, 'drift-junction-leaf');
  writeBaselineSourceFixture(leafRoot);
  const leafSourcePath = path.join(
    leafRoot,
    'gayax-web',
    'src',
    'worlds.js',
  );
  fs.unlinkSync(leafSourcePath);
  const leafTarget = path.join(temporaryRoot, 'drift-junction-leaf-target');
  fs.mkdirSync(leafTarget, { recursive: true });
  createDirectoryLink(leafTarget, leafSourcePath);
  try {
    assert.throws(
      () => inspectSourceDrift({
        fixtureDirectory,
        currentSourceRoot: leafRoot,
        generatorFile: e145GeneratorPath,
      }),
      /current source leaf is a symlink-or-junction: gayax-web\/src\/worlds\.js/u,
    );
  } finally {
    removeLink(leafSourcePath);
  }
});

test('默认/--verify/source-drift 只读，不写 E145 或 W039', async () => {
  const beforeE145 = directoryHashes(e145OutputDirectory);
  const beforeW039 = directoryHashes(w039OutputDirectory);
  const beforeE150 = fs.existsSync(e150OutputDirectory)
    ? directoryHashes(e150OutputDirectory)
    : null;

  const driftRoot = path.join(temporaryRoot, 'cli-drift-root');
  writeBaselineSourceFixture(driftRoot);
  fs.appendFileSync(
    path.join(driftRoot, 'gayax-web', 'src', 'worlds.js'),
    '\n// cli comment drift\n',
  );

  const verifyResult = await runCli([], {
    fixtureDirectory,
    e145OutputDirectory,
    e150OutputDirectory,
    generatorFile: e145GeneratorPath,
    currentSourceRoot: driftRoot,
  });
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.status, 'verified');
  assert.equal(verifyResult.noArg, true);
  assert.equal(verifyResult.historicalStatus, 'verified');

  const driftResult = await runCli(['--source-drift'], {
    fixtureDirectory,
    e145OutputDirectory,
    e150OutputDirectory,
    generatorFile: e145GeneratorPath,
    currentSourceRoot: driftRoot,
  });
  assert.equal(driftResult.mode, 'source-drift');
  assert.equal(driftResult.exitCode, 0);
  assert.equal(driftResult.historicalReadback.status, 'verified');
  assert.equal(driftResult.driftDetected, true);

  assert.deepEqual(directoryHashes(e145OutputDirectory), beforeE145);
  assert.deepEqual(directoryHashes(w039OutputDirectory), beforeW039);
  if (beforeE150) {
    assert.deepEqual(directoryHashes(e150OutputDirectory), beforeE150);
  }
});

test('CLI 参数互斥、重复、未知参数、帮助与错误负例', async () => {
  assert.deepEqual(parseCliArgs([]), {
    mode: 'verify',
    noArg: true,
    verify: true,
    write: false,
    sourceDrift: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--verify']), {
    mode: 'verify',
    noArg: false,
    verify: true,
    write: false,
    sourceDrift: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--write']), {
    mode: 'write',
    noArg: false,
    verify: false,
    write: true,
    sourceDrift: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--source-drift']), {
    mode: 'source-drift',
    noArg: false,
    verify: false,
    write: false,
    sourceDrift: true,
    help: false,
  });

  assert.throws(
    () => parseCliArgs('--verify'),
    /argv must be an array/u,
  );
  assert.throws(
    () => parseCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--write']),
    /--verify cannot be combined with --write/u,
  );
  assert.throws(
    () => parseCliArgs(['--source-drift', '--write']),
    /--source-drift cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--source-drift', '--source-drift']),
    /duplicate argument: --source-drift/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--verify']),
    /--help cannot be combined/u,
  );

  const stdout = [];
  const stderr = [];
  const help = await runCli(['--help'], {
    stdout: (value) => stdout.push(value),
    stderr: (value) => stderr.push(value),
  });
  assert.equal(help.mode, 'help');
  assert.equal(help.exitCode, 0);
  assert.deepEqual(stderr, []);
  assert.match(stdout.join(''), /--source-drift/u);
  assert.match(stdout.join(''), /--write/u);
  assert.match(stdout.join(''), /--verify/u);

  const errorStdout = [];
  const errorStderr = [];
  const error = await runCli(['--write', '--verify'], {
    stdout: (value) => errorStdout.push(value),
    stderr: (value) => errorStderr.push(value),
  });
  assert.equal(error.mode, 'error');
  assert.equal(error.exitCode, 1);
  assert.deepEqual(errorStdout, []);
  assert.deepEqual(errorStderr, ['--verify cannot be combined with --write\n']);
});
