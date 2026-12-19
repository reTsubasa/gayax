#!/usr/bin/env node

import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W043_SOURCE_FIXTURE_IDENTIFIER,
  RF_W043_SOURCE_OBSERVATION_BINDING,
  RF_W043_VERIFIER_ARTIFACT_NAMES,
  createRfW043Bundle,
  getRfW043HistoricalModules,
  runRfW043VerifierCli,
  verifyRfW043BundleIntegrity,
  writeRfW043Artifacts,
} from './verify-rf-w043-zone-announcement.mjs';

export const RF_W043_QA_SCHEMA =
  'gayax-rf-w043-zone-announcement-qa-v1';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W043_QA_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w043-zone-announcement',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function createBundlePair(
  injectedBundle = null,
  sourceFixtureRoot = undefined,
  rootDirectory = repoRoot,
) {
  const fixtureOptions = {
    repoRoot: rootDirectory,
    ...(sourceFixtureRoot === undefined
      ? {}
      : { sourceFixtureRoot }),
  };
  if (injectedBundle) {
    const first = injectedBundle;
    const second = createRfW043Bundle({
      sourceOverrides: new Map(first.sourceBuffers),
      ...fixtureOptions,
    });
    return { first, second };
  }
  return {
    first: createRfW043Bundle(fixtureOptions),
    second: createRfW043Bundle(fixtureOptions),
  };
}

function assertDeterministicPair(first, second) {
  for (const name of RF_W043_VERIFIER_ARTIFACT_NAMES) {
    if (!first.files.get(name)?.equals(second.files.get(name))) {
      throw new Error(`确定性双跑不一致：${name}`);
    }
  }
  if (JSON.stringify(first.manifest) !== JSON.stringify(second.manifest)) {
    throw new Error('确定性双跑不一致：manifest');
  }
}

export function runRfW043LiveAudit({
  bundle = createRfW043Bundle(),
} = {}) {
  const historicalModules =
    bundle.historicalModules ?? getRfW043HistoricalModules();
  const {
    RF_W043_ASSERTION_NAMES,
    assertRfW043ContractInvariants,
    assertRfW043ResidualRegisterInvariants,
  } = historicalModules.contract;
  assertRfW043ContractInvariants(bundle.contract);
  assertRfW043ResidualRegisterInvariants(bundle.residualRegister);
  const integrity = verifyRfW043BundleIntegrity(bundle);
  if (integrity.status !== 'verified') {
    throw new Error(JSON.stringify(integrity.mismatches));
  }
  const { contract, residualRegister, manifest } = bundle;
  const browserWiringApplied =
    manifest.summary.browserWiringApplied === true;
  const fixture = bundle.fixture;
  return {
    schema: RF_W043_QA_SCHEMA,
    status:
      'passed-historical-fixture-contract-and-source-wiring-browser-separate',
    workItem: contract.workItem,
    issue: contract.issue,
    issueNumber: contract.issueNumber,
    round: contract.round,
    scope: contract.scope,
    historicalFixtureOnly: true,
    sourceObservation: RF_W043_SOURCE_OBSERVATION_BINDING,
    browserRuntimeClaimedHere: false,
    browserWiringApplied,
    originalParityClaim: false,
    summary: {
      assertionsPassed: manifest.summary.assertionsPassed,
      assertionsTotal: RF_W043_ASSERTION_NAMES.length,
      sourceInputCount: manifest.summary.sourceInputCount,
      locationRecordCount: manifest.summary.locationRecordCount,
      zoneRecordCount: manifest.summary.zoneRecordCount,
      bit0ZoneCount: manifest.summary.bit0ZoneCount,
      directNameWhitelistCount:
        manifest.summary.directNameWhitelistCount,
      starterSpawnCount: manifest.summary.starterSpawnCount,
      residualCount: manifest.summary.residualCount,
      zone321Suppressed: true,
      browserWiringApplied,
      historicalFixtureFileCount: fixture?.exactFileSet.length ?? null,
      historicalSourceFileCount: fixture?.sourceRows.length ?? null,
      historicalBrowserWitnessFileCount:
        fixture?.browserWitnesses.length ?? null,
      browserAssertionsPassed:
        fixture?.browserWitness.assertionsPassed ?? null,
      browserAssertionsTotal:
        fixture?.browserWitness.assertionsTotal ?? null,
      browserScreenshots:
        fixture?.browserWitness.screenshotCount ?? null,
      browserDiagnosticsClean:
        fixture?.browserWitness.diagnosticsClean ?? false,
    },
    historicalFixture: {
      identifier:
        fixture?.fixtureIdentifier
        ?? RF_W043_SOURCE_FIXTURE_IDENTIFIER,
      exactFileCount: fixture?.exactFileSet.length ?? null,
      sourceFileCount: fixture?.sourceRows.length ?? null,
      browserWitnessFileCount:
        fixture?.browserWitnesses.length ?? null,
      browserWitnessStatus: fixture?.browserWitness.status ?? null,
    },
    authoritySummary: contract.authoritySummary,
    zone321: contract.zone321,
    starterSpawns: contract.starterSpawns,
    stateMachineFixtures: contract.stateMachineFixtures,
    sessionAuthority: contract.sessionAuthority,
    browserBoundary: contract.browserBoundary,
    residuals: residualRegister.residuals,
    manifest: {
      schema: manifest.schema,
      exactFileSet: manifest.exactFileSet,
      selfExcluded: manifest.selfExcluded,
      assertionCount: manifest.assertions.length,
    },
  };
}

export function parseRfW043QaArgs(argv) {
  if (argv.length === 0) return { mode: 'audit' };
  if (argv.length !== 1) throw new Error('一次只能指定一个参数');
  const [argument] = argv;
  if (argument === '--write') return { mode: 'write' };
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--json') return { mode: 'json' };
  if (argument === '--source-drift') return { mode: 'source-drift' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/qa-rf-w043-zone-announcement.mjs [--write|--verify|--json|--source-drift|--help]',
    '',
    '  无参数         只读复算历史 fixture 中的 RF-W043 合同与确定性摘要',
    '  --write        从历史 fixture 确定性写入 RF-W043 4 文件 exact-set 并立即回读',
    '  --verify       只读复核磁盘 exact-set 与历史 fixture 复算结果',
    '  --json         输出历史审计 JSON',
    '  --source-drift 只读比较历史 fixture 与当前工作树 12 个源；漂移不改变历史退出码',
    '  --help         显示帮助',
    '',
  ].join('\n');
}

function liveAuditText(audit) {
  const summary = audit.summary;
  return [
    '[qa-rf-w043-zone-announcement] historical-audit-pass',
    'mode=historical-fixture-only',
    `fixture=${audit.historicalFixture.identifier}`,
    `fixture.files=${audit.historicalFixture.exactFileCount}`,
    `historicalSources=${audit.historicalFixture.sourceFileCount},browserWitness=${audit.historicalFixture.browserWitnessFileCount},browserAssertions=${summary.browserAssertionsPassed}/${summary.browserAssertionsTotal}`,
    `assertions=${summary.assertionsPassed}/${summary.assertionsTotal}`,
    `locations=${summary.locationRecordCount},zones=${summary.zoneRecordCount},bit0=${summary.bit0ZoneCount},whitelist=${summary.directNameWhitelistCount}`,
    `starterVillages=${summary.starterSpawnCount},zone321.suppressed=${summary.zone321Suppressed}`,
    `browser.runtimeWired=${summary.browserWiringApplied},originalParityClaim=false`,
    `residuals=${summary.residualCount}`,
    'sourceDrift=isolated',
    '',
  ].join('\n');
}

export function runRfW043QaCli(
  argv = process.argv.slice(2),
  directory = RF_W043_QA_OUTPUT_DIRECTORY,
  {
    bundle: injectedBundle = null,
    verifierBundle = null,
    repoRoot: rootDirectory = repoRoot,
    sourceFixtureRoot = undefined,
    currentSourceRoot = rootDirectory,
  } = {},
) {
  let options;
  try {
    options = parseRfW043QaArgs(argv);
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error.message}\n`,
    };
  }
  if (options.mode === 'help') {
    return { exitCode: 0, stdout: helpText(), stderr: '' };
  }
  if (
    options.mode === 'verify'
    || options.mode === 'source-drift'
  ) {
    return runRfW043VerifierCli(
      [
        options.mode === 'verify'
          ? '--verify'
          : '--source-drift',
      ],
      directory,
      {
        bundle: verifierBundle,
        repoRoot: rootDirectory,
        sourceFixtureRoot,
        currentSourceRoot,
      },
    );
  }
  try {
    const resolvedFixtureRoot = sourceFixtureRoot === undefined
      ? undefined
      : path.resolve(rootDirectory, sourceFixtureRoot);
    const { first, second } = createBundlePair(
      injectedBundle,
      resolvedFixtureRoot,
      rootDirectory,
    );
    assertDeterministicPair(first, second);
    const audit = runRfW043LiveAudit({ bundle: first });
    if (options.mode === 'json') {
      return {
        exitCode: 0,
        stdout: `${JSON.stringify(audit, null, 2)}\n`,
        stderr: '',
      };
    }
    if (options.mode === 'write') {
      const written = writeRfW043Artifacts(directory, { bundle: first });
      const manifestBuffer = written.inspected.buffers.get(
        'manifest.json',
      );
      return {
        exitCode: 0,
        stdout: [
          liveAuditText(audit),
          '[qa-rf-w043-zone-announcement] write-readback-pass',
          `exactFiles=${RF_W043_VERIFIER_ARTIFACT_NAMES.length}`,
          `directory=${path.relative(repoRoot, directory).replaceAll('\\', '/')}`,
          `manifest.sha256=${sha256(manifestBuffer)}`,
          '',
        ].join('\n'),
        stderr: '',
      };
    }
    return {
      exitCode: 0,
      stdout: liveAuditText(audit),
      stderr: '',
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: [
        '[qa-rf-w043-zone-announcement] qa-failed',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW043QaCli();
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
