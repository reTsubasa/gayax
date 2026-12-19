#!/usr/bin/env node

import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W042_ASSERTION_NAMES,
  assertRfW042ContractInvariants,
  assertRfW042ResidualRegisterInvariants,
} from '../public/rf-w042-zone-map-hud-contract.js';
import {
  RF_W042_VERIFIER_ARTIFACT_NAMES,
  createRfW042Bundle,
  runRfW042VerifierCli,
  verifyRfW042OutputDirectory,
  writeRfW042Artifacts,
} from './verify-rf-w042-zone-map-hud.mjs';

export const RF_W042_QA_SCHEMA =
  'gayax-rf-w042-zone-map-hud-qa-v1';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W042_QA_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w042-zone-map-hud',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function createBundlePair(injectedBundle = null) {
  if (injectedBundle) {
    const first = injectedBundle;
    const second = createRfW042Bundle({
      sourceOverrides: new Map(first.sourceBuffers),
      contract: structuredClone(first.contract),
      residualRegister: structuredClone(first.residualRegister),
    });
    return { first, second };
  }
  const first = createRfW042Bundle();
  const second = createRfW042Bundle({
    contract: structuredClone(first.contract),
    residualRegister: structuredClone(first.residualRegister),
  });
  return { first, second };
}

function assertDeterministicPair(first, second) {
  for (const name of RF_W042_VERIFIER_ARTIFACT_NAMES) {
    if (!first.files.get(name).equals(second.files.get(name))) {
      throw new Error(`确定性双跑不一致：${name}`);
    }
  }
  if (JSON.stringify(first.manifest) !== JSON.stringify(second.manifest)) {
    throw new Error('确定性双跑不一致：manifest');
  }
}

export function runRfW042LiveAudit({
  bundle = createRfW042Bundle(),
} = {}) {
  const { contract, residualRegister, manifest, sourceWiring } = bundle;
  assertRfW042ContractInvariants(contract);
  assertRfW042ResidualRegisterInvariants(residualRegister);
  const classic = contract.classicEvidence;
  return {
    schema: RF_W042_QA_SCHEMA,
    status: 'passed-contract-and-source-wiring-browser-separate',
    workItem: contract.workItem,
    issue: contract.issue,
    issueNumber: contract.issueNumber,
    round: contract.round,
    scope: contract.scope,
    browserRuntimeClaimedHere: false,
    originalParityClaim: false,
    summary: {
      assertionsPassed: manifest.summary.assertionsPassed,
      assertionsTotal: RF_W042_ASSERTION_NAMES.length,
      residualCount: residualRegister.residuals.length,
      starterVillageCount: contract.starterVillages.length,
      sourceInputCount: manifest.summary.sourceInputCount,
      sourceWiringWired: sourceWiring.wired,
      classicEvidenceCount: classic.evidenceIds.length,
      gameAppBytes: manifest.summary.gameAppBytes,
      gameAppSha256: manifest.summary.gameAppSha256,
      priorW041GameAppBytes:
        manifest.summary.priorW041GameAppBytes,
      priorW041GameAppSha256:
        manifest.summary.priorW041GameAppSha256,
    },
    modernRuntime: contract.modernRuntime,
    starterVillages: contract.starterVillages,
    crossZoneAcceptance: contract.crossZoneAcceptance,
    classicEvidence: {
      evidenceIds: classic.evidenceIds,
      hudGeometry: classic.hudGeometry,
      priorityOrder: classic.regionRouting.priorityOrder,
      openIntervals: classic.regionRouting.openIntervals,
      epEsSwaps: classic.regionRouting.swaps,
      noImageBand: classic.regionRouting.noImageBand,
      projectionDivisor: classic.projection.divisor,
      throttleDivergenceFixture:
        classic.projection.throttleDivergenceFixture,
      directionChildId: classic.hudGeometry.directionChildId,
      initialQuantizedFrameCache:
        classic.direction.initialQuantizedFrameCache,
      headingSentinel: classic.direction.headingSentinel,
      locationRecordCount: classic.locationTrigger.recordCount,
      locationRadiusValues: classic.locationTrigger.radiusValues,
      bit0SetZoneIds: classic.locationTrigger.bit0SetZoneIds,
      directNameWhitelist:
        classic.locationTrigger.directNameWhitelist,
      announcement: classic.announcement,
      minimap: classic.minimap,
    },
    sourceWiring,
    sourceInputs: manifest.sourceInputs,
    residuals: residualRegister.residuals,
    manifest: {
      schema: manifest.schema,
      exactFileSet: manifest.exactFileSet,
      selfExcluded: manifest.selfExcluded,
      assertionCount: manifest.assertions.length,
    },
  };
}

export function parseRfW042QaArgs(argv) {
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
    '用法：node scripts/qa-rf-w042-zone-map-hud.mjs [--write|--verify|--json|--help]',
    '',
    '  无参数   只读复算 RF-W042 合同、源码接线与确定性摘要',
    '  --write  确定性写入 RF-W042 4 文件 exact-set 并立即回读',
    '  --verify 只读复核磁盘 exact-set 与实时复算结果',
    '  --json   输出实时审计 JSON',
    '  --help   显示帮助',
    '',
  ].join('\n');
}

function liveAuditText(audit) {
  const summary = audit.summary;
  return [
    '[qa-rf-w042-zone-map-hud] live-audit-pass',
    `assertions=${summary.assertionsPassed}/${summary.assertionsTotal}`,
    `villages=3,crossZone=399->321,residuals=${summary.residualCount}`,
    `classicEvidence=${audit.classicEvidence.evidenceIds.join(',')}`,
    `sourceWiring=${summary.sourceWiringWired ? 'passed' : 'failed'}`,
    `gameApp.bytes=${summary.gameAppBytes}`,
    `gameApp.sha256=${summary.gameAppSha256}`,
    `priorW041Pin.sha256=${summary.priorW041GameAppSha256}`,
    `browser.claim=false,originalParityClaim=false`,
    '',
  ].join('\n');
}

export function runRfW042QaCli(
  argv = process.argv.slice(2),
  directory = RF_W042_QA_OUTPUT_DIRECTORY,
  { bundle: injectedBundle = null, verifierBundle = null } = {},
) {
  let options;
  try {
    options = parseRfW042QaArgs(argv);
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
    return runRfW042VerifierCli(
      ['--verify'],
      directory,
      { bundle: verifierBundle },
    );
  }
  try {
    const { first, second } = createBundlePair(injectedBundle);
    assertDeterministicPair(first, second);
    const audit = runRfW042LiveAudit({ bundle: first });
    if (options.mode === 'json') {
      return {
        exitCode: 0,
        stdout: `${JSON.stringify(audit, null, 2)}\n`,
        stderr: '',
      };
    }
    if (options.mode === 'write') {
      const written = writeRfW042Artifacts(directory, { bundle: first });
      const verified = verifyRfW042OutputDirectory(directory, {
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
          '[qa-rf-w042-zone-map-hud] write-readback-pass',
          `exactFiles=${RF_W042_VERIFIER_ARTIFACT_NAMES.length}`,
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
        '[qa-rf-w042-zone-map-hud] qa-failed',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = runRfW042QaCli();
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
