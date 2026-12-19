#!/usr/bin/env node

import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  assertRfW043ContractInvariants,
  assertRfW043ResidualRegisterInvariants,
} from '../public/rf-w043-zone-announcement-contract.js';
import {
  RF_W043_VERIFIER_ARTIFACT_NAMES,
  createRfW043Bundle,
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

function createBundlePair(injectedBundle = null) {
  if (injectedBundle) {
    const first = injectedBundle;
    const second = createRfW043Bundle({
      sourceOverrides: new Map(first.sourceBuffers),
    });
    return { first, second };
  }
  return {
    first: createRfW043Bundle(),
    second: createRfW043Bundle(),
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
  assertRfW043ContractInvariants(bundle.contract);
  assertRfW043ResidualRegisterInvariants(bundle.residualRegister);
  const integrity = verifyRfW043BundleIntegrity(bundle);
  if (integrity.status !== 'verified') {
    throw new Error(JSON.stringify(integrity.mismatches));
  }
  const { contract, residualRegister, manifest } = bundle;
  const browserWiringApplied =
    manifest.summary.browserWiringApplied === true;
  return {
    schema: RF_W043_QA_SCHEMA,
    status: 'passed-server-authority-contract-browser-wiring-applied',
    workItem: contract.workItem,
    issue: contract.issue,
    issueNumber: contract.issueNumber,
    round: contract.round,
    scope: contract.scope,
    browserRuntimeClaimedHere: false,
    browserWiringApplied,
    originalParityClaim: false,
    summary: {
      assertionsPassed: manifest.summary.assertionsPassed,
      assertionsTotal: manifest.summary.assertionsTotal,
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
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/qa-rf-w043-zone-announcement.mjs [--write|--verify|--json|--help]',
    '',
    '  无参数   只读复算 RF-W043 合同与确定性摘要',
    '  --write  确定性写入 RF-W043 4 文件 exact-set 并立即回读',
    '  --verify 只读复核磁盘 exact-set 与实时复算结果',
    '  --json   输出实时审计 JSON',
    '  --help   显示帮助',
    '',
  ].join('\n');
}

function liveAuditText(audit) {
  const summary = audit.summary;
  return [
    '[qa-rf-w043-zone-announcement] live-audit-pass',
    `assertions=${summary.assertionsPassed}/${summary.assertionsTotal}`,
    `locations=${summary.locationRecordCount},zones=${summary.zoneRecordCount},bit0=${summary.bit0ZoneCount},whitelist=${summary.directNameWhitelistCount}`,
    `starterVillages=${summary.starterSpawnCount},zone321.suppressed=${summary.zone321Suppressed}`,
    `browser.runtimeWired=${summary.browserWiringApplied},originalParityClaim=false`,
    `residuals=${summary.residualCount}`,
    '',
  ].join('\n');
}

export function runRfW043QaCli(
  argv = process.argv.slice(2),
  directory = RF_W043_QA_OUTPUT_DIRECTORY,
  { bundle: injectedBundle = null, verifierBundle = null } = {},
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
  if (options.mode === 'verify') {
    return runRfW043VerifierCli(
      ['--verify'],
      directory,
      { bundle: verifierBundle },
    );
  }
  try {
    const { first, second } = createBundlePair(injectedBundle);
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
