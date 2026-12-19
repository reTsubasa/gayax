#!/usr/bin/env node

import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  assertPortalAdmissionMatrixInvariants,
} from '../src/portal-runtime-admission.js';
import {
  RF_W039_ASSERTION_NAMES,
  RF_W039_VERIFIER_ARTIFACT_NAMES,
  createRfW039Bundle,
  runRfW039VerifierCli,
  verifyRfW039OutputDirectory,
  writeRfW039Artifacts,
} from './verify-rf-w039-portal-runtime-admission.mjs';

export const RF_W039_QA_SCHEMA =
  'gayax-rf-w039-portal-runtime-admission-qa-v1';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W039_QA_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w039-portal-runtime-admission',
);

export function runRfW039LiveAudit({ matrix = createRfW039Bundle().matrix } = {}) {
  assertPortalAdmissionMatrixInvariants(matrix);
  const direct = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'direct',
  );
  const heuristic = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'heuristic',
  );
  const noEvidence = matrix.gates.filter(
    (gate) => gate.resourceBindingClass === 'no-evidence',
  );
  const maxTriggerCenterDelta = Math.max(
    ...direct.map((gate) => (
      Math.hypot(
        gate.placementCandidate.triggerBoxCenterDelta.x,
        gate.placementCandidate.triggerBoxCenterDelta.y,
      )
    )),
  );
  return {
    schema: RF_W039_QA_SCHEMA,
    status: 'passed-shadow-contract-runtime-blocked',
    workItem: 'RF-W039',
    issue: '#120',
    productIntegrationApplied: false,
    summary: {
      totalGates: matrix.summary.totalGates,
      directGates: direct.length,
      heuristicGates: heuristic.length,
      noEvidenceGates: noEvidence.length,
      unclosedDirectGates: matrix.summary.unclosedDirectGateCount,
      admissionBlockedGates: matrix.summary.admissionBlockedGateCount,
      allowedVisibleGates: 0,
      allowedModelFetches: 0,
      currentWebVisibleGates:
        matrix.currentWebObservation.visibleGateCount,
      currentWebRenderDataGates:
        matrix.currentWebObservation.renderDataGateCount,
      directGateCodes: direct.map((gate) => gate.gateCode),
      heuristicGateCodes: heuristic.map((gate) => gate.gateCode),
      noEvidenceGateCount: noEvidence.length,
      maxDirectTriggerCenterDelta: Number(
        maxTriggerCenterDelta.toFixed(6),
      ),
      portal1StaticRenderablePrimitives:
        matrix.staticAssetAudit.staticMeshConversion
          .renderablePrimitiveCount,
      portal1StaticRenderableTriangles:
        matrix.staticAssetAudit.staticMeshConversion
          .renderableTriangleCount,
      portal1ParticleSlots: matrix.staticAssetAudit.particles.slotCount,
      portal1ActiveParticles:
        matrix.staticAssetAudit.particles.activeParticleCount,
      portal1ParticleRuntimeStatus:
        matrix.staticAssetAudit.particles.runtimeStatus,
      e145CrossCheck: matrix.e145CrossCheck.status,
      e145EvidenceSha256:
        matrix.e145CrossCheck.reference.sha256,
      type6Records: matrix.type6Evidence.total,
      type6Matched: matrix.type6Evidence.matched,
      type6Excluded: matrix.type6Evidence.excluded,
      assertionsPassed: RF_W039_ASSERTION_NAMES.length,
      residualCount: matrix.residuals.length,
    },
    directPlacements: direct.map((gate) => ({
      gateCode: gate.gateCode,
      route: `${gate.zoneId}->${gate.destinationZoneId}`,
      routeZpid: gate.routeZpid,
      tobKey: gate.directBinding.tobKey,
      rawRecordSha256: gate.directBinding.rawRecordSha256,
      modernLocal: gate.placementCandidate.modernLocal,
      elevationWorld:
        gate.placementCandidate.elevationCandidate.valueWorld,
      scale: gate.placementCandidate.derivedTransform.scale,
      yawRadians:
        gate.placementCandidate.derivedTransform.yawRadians,
      triggerBoxCenterDelta:
        gate.placementCandidate.triggerBoxCenterDelta,
      admissionDecision: gate.admissionDecision,
      visible: gate.visible,
      blockers: [...gate.blockerCodes],
    })),
  };
}

export function parseRfW039QaArgs(argv) {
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
    '用法：node scripts/qa-rf-w039-portal-runtime-admission.mjs [--write|--verify|--json|--help]',
    '',
    '  无参数   只读复算 36 门 admission、4 direct placement 与 portal_1 静态资产',
    '  --write  确定性写入 RF-W039 4 文件 exact-set 并立即回读',
    '  --verify 只读复核磁盘 exact-set 与实时复算结果',
    '  --json   输出实时审计 JSON',
    '  --help   显示帮助',
    '',
  ].join('\n');
}

function liveAuditText(audit) {
  return [
    '[qa-rf-w039-portal-runtime-admission] live-audit-pass',
    `gates=${audit.summary.totalGates}(direct=${audit.summary.directGates},heuristic=${audit.summary.heuristicGates},noEvidence=${audit.summary.noEvidenceGates},unclosed=${audit.summary.unclosedDirectGates})`,
    `blocked=${audit.summary.admissionBlockedGates}/36`,
    `visible=${audit.summary.currentWebVisibleGates} renderData=${audit.summary.currentWebRenderDataGates}`,
    `direct=${audit.summary.directGateCodes.join(',')}`,
    `heuristic=${audit.summary.heuristicGateCodes.join(',')}`,
    `portal1=primitives:${audit.summary.portal1StaticRenderablePrimitives},triangles:${audit.summary.portal1StaticRenderableTriangles},particles:${audit.summary.portal1ActiveParticles}/${audit.summary.portal1ParticleSlots},runtime:${audit.summary.portal1ParticleRuntimeStatus}`,
    `type6=${audit.summary.type6Matched}/${audit.summary.type6Records} matched, ${audit.summary.type6Excluded} excluded`,
    `e145=${audit.summary.e145CrossCheck} sha256=${audit.summary.e145EvidenceSha256}`,
    `assertions=${audit.summary.assertionsPassed}/${RF_W039_ASSERTION_NAMES.length}`,
    `residuals=${audit.summary.residualCount}`,
    '',
  ].join('\n');
}

export function runRfW039QaCli(
  argv = process.argv.slice(2),
  directory = RF_W039_QA_OUTPUT_DIRECTORY,
) {
  let options;
  try {
    options = parseRfW039QaArgs(argv);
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
    return runRfW039VerifierCli(['--verify'], directory);
  }
  try {
    const first = createRfW039Bundle();
    const second = createRfW039Bundle({
      matrix: structuredClone(first.matrix),
    });
    for (const name of RF_W039_VERIFIER_ARTIFACT_NAMES) {
      if (!first.files.get(name).equals(second.files.get(name))) {
        throw new Error(`确定性双跑不一致：${name}`);
      }
    }
    const audit = runRfW039LiveAudit({ matrix: first.matrix });
    if (options.mode === 'json') {
      return {
        exitCode: 0,
        stdout: `${JSON.stringify(audit, null, 2)}\n`,
        stderr: '',
      };
    }
    if (options.mode === 'write') {
      const written = writeRfW039Artifacts(directory, { bundle: first });
      const verified = verifyRfW039OutputDirectory(directory, {
        bundle: first,
      });
      if (verified.status !== 'verified') {
        throw new Error(JSON.stringify(verified.mismatches));
      }
      const manifestBuffer = written.inspected.buffers.get('manifest.json');
      return {
        exitCode: 0,
        stdout: [
          liveAuditText(audit),
          '[qa-rf-w039-portal-runtime-admission] write-readback-pass',
          `exactFiles=${RF_W039_VERIFIER_ARTIFACT_NAMES.length}`,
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
        '[qa-rf-w039-portal-runtime-admission] qa-failed',
        error?.stack || error?.message || String(error),
        '',
      ].join('\n'),
    };
  }
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function main() {
  const result = runRfW039QaCli();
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

