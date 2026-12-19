#!/usr/bin/env node

import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W064_ASSERTION_NAMES,
  RF_W064_OUTPUT_DIRECTORY,
  RF_W064_QA_RELATIVE_PATH,
  RF_W064_VERIFIER_ARTIFACT_NAMES,
  createRfW064Bundle,
  runRfW064VerifierCli,
  writeRfW064Artifacts,
} from './verify-rf-w064-portal1-direct-gate-static-pipeline.mjs';

export const RF_W064_QA_SCHEMA =
  'gayax-rf-w064-portal1-direct-gate-static-pipeline-qa-v1';
export const RF_W064_QA_WORK_ITEM = 'RF-W064';
export const RF_W064_QA_ISSUE = '#183';
export const RF_W064_QA_ROUND = 171;
export const RF_W064_QA_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W064_QA_OUTPUT_DIRECTORY = RF_W064_OUTPUT_DIRECTORY;

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export function parseRfW064QaArgs(argv) {
  if (argv.length === 0) return { mode: 'audit' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--write') return { mode: 'write' };
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--json') return { mode: 'json' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    `用法：node ${RF_W064_QA_RELATIVE_PATH.replace(/^gayax-web\//, '')} [--write|--verify|--json|--help]`,
    '',
    '  无参数   只读复算 portal_1 静态管线、四 direct 门、fail-closed 负例与 HTTP 路由',
    '  --write  确定性双跑、写入 RF-W064 5 文件 exact-set 并立即回读',
    '  --verify 只读复核磁盘 exact-set、规范重建与原始资产/门/路由断言',
    '  --json   输出实时审计 JSON',
    '  --help   显示帮助',
    '',
  ].join('\n');
}

function assertDeterministicBundles(first, second) {
  for (const name of RF_W064_VERIFIER_ARTIFACT_NAMES) {
    if (!first.files.get(name).equals(second.files.get(name))) {
      throw new Error(`确定性双跑不一致：${name}`);
    }
  }
}

export async function runRfW064LiveAudit({ bundle } = {}) {
  const canonical = bundle ?? await createRfW064Bundle();
  const { staticData, boundaryChecks, routeChecks } = canonical;
  const assertionsPassed = RF_W064_ASSERTION_NAMES.filter(
    (name) => boundaryChecks.assertions[name] === true,
  ).length;
  return {
    schema: RF_W064_QA_SCHEMA,
    status: 'passed-static-pipeline-runtime-blocked',
    workItem: RF_W064_QA_WORK_ITEM,
    issue: RF_W064_QA_ISSUE,
    round: RF_W064_QA_ROUND,
    generatedAt: RF_W064_QA_GENERATED_AT,
    runtimeExecutionClaim: false,
    summary: {
      assertionsPassed,
      assertionsTotal: RF_W064_ASSERTION_NAMES.length,
      archiveModels: staticData.staticEvidence.archive.metadata.summary.models,
      archiveTextures:
        staticData.staticEvidence.archive.metadata.summary.textures,
      primitives: staticData.staticEvidence.archive.metadata.summary.primitives,
      vertices: staticData.staticEvidence.archive.metadata.summary.vertexCount,
      triangles: staticData.staticEvidence.archive.metadata.summary.triangleCount,
      portal1RenderablePrimitives:
        staticData.staticEvidence.modelPackage.staticRenderable.primitiveCount,
      portal1RenderableTriangles:
        staticData.staticEvidence.modelPackage.staticRenderable.triangleCount,
      particleSlots:
        staticData.staticEvidence.modelPackage.particleSystem.slotCount,
      activeParticles:
        staticData.staticEvidence.modelPackage.particleSystem
          .activeParticleCount,
      directGates: staticData.gates.actualCounts.portal_1,
      esPortalGates: staticData.gates.actualCounts.es_portal,
      gePortalGates: staticData.gates.actualCounts.ge_portal,
      visibleGates: staticData.gates.actualCounts.visible,
      renderDataGates: staticData.gates.actualCounts.renderData,
      negativeCases: boundaryChecks.negativeCaseCount,
      normalRoutes:
        `${routeChecks.normal.model.status}/${routeChecks.normal.texture.status}`,
      tamperedRoutes:
        `${routeChecks.tampered.manifest.status}/`
        + `${routeChecks.tampered.model.status}/`
        + `${routeChecks.tampered.texture.status}`,
      manifestSha256: sha256(canonical.manifestBuffer),
      artifactCount: RF_W064_VERIFIER_ARTIFACT_NAMES.length,
    },
    evidence: canonical.evidence,
    gateEvidence: canonical.gateEvidence,
    boundaryChecks,
  };
}

function liveAuditText(audit) {
  const { summary } = audit;
  return [
    '[qa-rf-w064-portal1-direct-gate-static-pipeline] live-audit-pass',
    `assertions=${summary.assertionsPassed}/${summary.assertionsTotal}`,
    `archive=models:${summary.archiveModels},textures:${summary.archiveTextures},primitives:${summary.primitives},vertices:${summary.vertices},triangles:${summary.triangles}`,
    `portal1=renderable:${summary.portal1RenderablePrimitives}/${summary.portal1RenderableTriangles},particles:${summary.activeParticles}/${summary.particleSlots}`,
    `gates=portal1:${summary.directGates},es:${summary.esPortalGates},ge:${summary.gePortalGates},visible:${summary.visibleGates},renderData:${summary.renderDataGates}`,
    `negativeCases=${summary.negativeCases}`,
    `routes=normal:${summary.normalRoutes},tampered:${summary.tamperedRoutes}`,
    `runtimeExecutionClaim=${audit.runtimeExecutionClaim}`,
    '',
  ].join('\n');
}

export async function runRfW064QaCli(
  argv = process.argv.slice(2),
  directory = RF_W064_QA_OUTPUT_DIRECTORY,
) {
  let options;
  try {
    options = parseRfW064QaArgs(argv);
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
    return runRfW064VerifierCli(['--verify'], directory);
  }
  try {
    const first = await createRfW064Bundle();
    if (options.mode === 'write') {
      const second = await createRfW064Bundle();
      assertDeterministicBundles(first, second);
      const written = await writeRfW064Artifacts(directory, {
        bundle: first,
      });
      if (written.status !== 'verified') {
        throw new Error(JSON.stringify(written.mismatches));
      }
      const audit = await runRfW064LiveAudit({ bundle: first });
      return {
        exitCode: 0,
        stdout: [
          liveAuditText(audit),
          '[qa-rf-w064-portal1-direct-gate-static-pipeline] write-readback-pass',
          `exactFiles=${RF_W064_VERIFIER_ARTIFACT_NAMES.length}`,
          `directory=${path.relative(repoRoot, directory).replaceAll('\\', '/')}`,
          `manifest.sha256=${sha256(first.manifestBuffer)}`,
          '',
        ].join('\n'),
        stderr: '',
      };
    }
    const audit = await runRfW064LiveAudit({ bundle: first });
    if (options.mode === 'json') {
      return {
        exitCode: 0,
        stdout: `${JSON.stringify(audit, null, 2)}\n`,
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
        '[qa-rf-w064-portal1-direct-gate-static-pipeline] qa-failed',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

async function main() {
  const result = await runRfW064QaCli();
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
