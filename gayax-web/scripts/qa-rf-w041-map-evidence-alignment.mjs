#!/usr/bin/env node

import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  assertRfW041ContractInvariants,
  assertRfW041ResidualRegisterInvariants,
} from '../src/rf-w041-map-evidence-alignment-contract.js';
import {
  RF_W041_ASSERTION_NAMES,
  RF_W041_VERIFIER_ARTIFACT_NAMES,
  createRfW041Bundle,
  runRfW041VerifierCli,
  verifyRfW041OutputDirectory,
  writeRfW041Artifacts,
} from './verify-rf-w041-map-evidence-alignment.mjs';

export const RF_W041_QA_SCHEMA =
  'gayax-rf-w041-map-evidence-alignment-qa-v1';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W041_QA_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w041-map-evidence-alignment',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export function runRfW041LiveAudit({
  bundle = createRfW041Bundle(),
} = {}) {
  const { contract, residualRegister } = bundle;
  assertRfW041ContractInvariants(contract);
  assertRfW041ResidualRegisterInvariants(residualRegister);
  return {
    schema: RF_W041_QA_SCHEMA,
    status: 'passed-shadow-alignment-runtime-open',
    workItem: 'RF-W041',
    issue: '#124',
    issueNumber: 124,
    round: 123,
    runtimeExecutionClaim: false,
    originalParityClaim: false,
    productIntegrationApplied: false,
    summary: {
      assertionsPassed: RF_W041_ASSERTION_NAMES.length,
      ...contract.summary,
      priorResidualFamilyCount:
        residualRegister.priorResidualFamilies.length,
      priorResidualEntryCount:
        residualRegister.priorResidualFamilies.reduce(
          (total, family) => total + family.residuals.length,
          0,
        ),
      inputFileCount: contract.inputs.exactFileCount,
      inputBytes: contract.inputs.aggregateBytes,
      inputAggregateSha256:
        contract.inputs.aggregateManifestSha256,
      workspaceSourceCount: contract.inputs.workspaceSourceCount,
      evidenceTimeObservationCount:
        contract.transformAlignment.shippedPolicy.workspaceSources
          .evidenceTimeObservationCount,
      sourceFixtureFileCount:
        contract.inputs.sourceObservation.exactFileCount,
      sourceFixtureBytes:
        contract.inputs.sourceObservation.totalSourceBytes,
      sourceFixtureIndexSha256:
        contract.inputs.sourceObservation.snapshotIndexPin.sha256,
    },
    activeSet: contract.activeSet,
    terrainAlignment: contract.terrainAlignment,
    transformAlignment: {
      presentation: {
        allMatched:
          contract.transformAlignment.presentation.allMatched,
        e144RouteCount:
          contract.transformAlignment.presentation.e144RouteCount,
        canonicalSceneComparisonCount:
          contract.transformAlignment.presentation
            .canonicalSceneComparisonCount,
        commonPolicy:
          contract.transformAlignment.presentation.commonPolicy,
        comparisons:
          contract.transformAlignment.presentation.comparisons,
      },
      canonicalResources: contract.transformAlignment.canonicalResources,
      rotation: contract.transformAlignment.rotation,
      groundOffset: contract.transformAlignment.groundOffset,
      originalLoaderBoundary:
        contract.transformAlignment.originalLoaderBoundary,
      shippedPolicy: contract.transformAlignment.shippedPolicy,
    },
    bridgeAlignment: contract.bridgeAlignment,
    runtimeBoundary: contract.runtimeBoundary,
    residuals: residualRegister.residuals,
    inputs: contract.inputs,
    sourceObservation: contract.inputs.sourceObservation,
    workRecord: contract.workRecord,
  };
}

export function parseRfW041QaArgs(argv) {
  if (argv.length === 0) return { mode: 'audit' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--write') return { mode: 'write' };
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--source-drift') {
    return { mode: 'source-drift' };
  }
  if (argument === '--json') return { mode: 'json' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/qa-rf-w041-map-evidence-alignment.mjs [--write|--verify|--source-drift|--json|--help]',
    '',
    '  无参数          只读复算 RF-W041 历史 fixture、跨证据对齐与具名残余',
    '  --write         确定性写入 RF-W041 4 文件 exact-set 并立即回读',
    '  --verify        只读复核磁盘 exact-set 与历史 fixture 复算结果',
    '  --source-drift  只读比较历史 fixture 与当前工作树 7 个产品源',
    '  --json          输出历史审计 JSON',
    '  --help          显示帮助',
    '',
  ].join('\n');
}

function liveAuditText(audit) {
  const summary = audit.summary;
  return [
    '[qa-rf-w041-map-evidence-alignment] live-audit-pass',
    `assertions=${summary.assertionsPassed}/${RF_W041_ASSERTION_NAMES.length}`,
    `inputs=game:${summary.inputFileCount},workspace:${summary.workspaceSourceCount},observations:${summary.evidenceTimeObservationCount},bytes:${summary.inputBytes}`,
    `inputs.sha256=${summary.inputAggregateSha256}`,
    `sourceFixture=historical:${summary.sourceFixtureFileCount},sourceBytes:${summary.sourceFixtureBytes},indexSha256:${summary.sourceFixtureIndexSha256}`,
    `active=17,outdoor:6,interior:11,canonical:9,aliases:2,shadow420:excluded`,
    `terrain=present:13,missing:4,e147HeightOnly:2,clientTerrainPackages:0`,
    `zero=fallback:4,authoritative410:1`,
    `mapping=rows:12873,candidates:4558,anchored:3675,source:883`,
    `bridge=candidates:52,assets:25,semantic:null,classified:5426,usable:5115,skipped:311`,
    `fixtures=rotation:8,periodicity:512,groundOffset:4,directCalls:176,terrainSampler:0`,
    `runtimeExecutionClaim=false,relocation:0,residuals=${summary.residualCount}`,
    '',
  ].join('\n');
}

export function runRfW041QaCli(
  argv = process.argv.slice(2),
  directory = RF_W041_QA_OUTPUT_DIRECTORY,
  cliOptions = {},
) {
  let options;
  try {
    options = parseRfW041QaArgs(argv);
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
    return runRfW041VerifierCli(
      ['--verify'],
      directory,
      cliOptions,
    );
  }
  if (options.mode === 'source-drift') {
    return runRfW041VerifierCli(
      ['--source-drift'],
      directory,
      cliOptions,
    );
  }
  try {
    const bundleOptions = (
      cliOptions.sourceFixtureRoot === undefined
        ? {}
        : { sourceFixtureRoot: cliOptions.sourceFixtureRoot }
    );
    const first = createRfW041Bundle(bundleOptions);
    const second = createRfW041Bundle({
      ...bundleOptions,
      contract: structuredClone(first.contract),
      residualRegister: structuredClone(first.residualRegister),
      workRecord: first.workRecord,
    });
    for (const name of RF_W041_VERIFIER_ARTIFACT_NAMES) {
      if (!first.files.get(name).equals(second.files.get(name))) {
        throw new Error(`确定性双跑不一致：${name}`);
      }
    }
    const audit = runRfW041LiveAudit({ bundle: first });
    if (options.mode === 'json') {
      return {
        exitCode: 0,
        stdout: `${JSON.stringify(audit, null, 2)}\n`,
        stderr: '',
      };
    }
    if (options.mode === 'write') {
      const written = writeRfW041Artifacts(directory, {
        bundle: first,
      });
      const verified = verifyRfW041OutputDirectory(directory, {
        bundle: first,
      });
      if (verified.status !== 'verified') {
        throw new Error(JSON.stringify(verified.mismatches));
      }
      const manifestBuffer = written.inspected.buffers.get(
        'manifest.json',
      );
      return {
        exitCode: 0,
        stdout: [
          liveAuditText(audit),
          '[qa-rf-w041-map-evidence-alignment] write-readback-pass',
          `exactFiles=${RF_W041_VERIFIER_ARTIFACT_NAMES.length}`,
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
        '[qa-rf-w041-map-evidence-alignment] qa-failed',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW041QaCli();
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
