#!/usr/bin/env node

import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  assertPortal1ParticleContractInvariants,
} from '../src/portal1-particle-contract.js';
import {
  RF_W040_ASSERTION_NAMES,
  RF_W040_VERIFIER_ARTIFACT_NAMES,
  createRfW040Bundle,
  runRfW040VerifierCli,
  verifyRfW040OutputDirectory,
  writeRfW040Artifacts,
} from './verify-rf-w040-portal1-particle-growfade-semantics.mjs';

export const RF_W040_QA_SCHEMA =
  'gayax-rf-w040-portal1-particle-growfade-semantics-qa-v1';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
export const RF_W040_QA_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w040-portal1-particle-growfade-semantics',
);

export function runRfW040LiveAudit({
  contract = createRfW040Bundle().contract,
} = {}) {
  assertPortal1ParticleContractInvariants(contract);
  const asset = contract.portal1Asset;
  const controller = asset.controller;
  const growFade = asset.growFade;
  const classification = contract.gateClassification;
  return {
    schema: RF_W040_QA_SCHEMA,
    status: 'passed-shadow-contract-runtime-blocked',
    workItem: 'RF-W040',
    issue: '#123',
    runtimeExecutionClaim: false,
    productIntegrationApplied: false,
    summary: {
      assertionsPassed: RF_W040_ASSERTION_NAMES.length,
      e145Assertions: contract.summary.e145Assertions,
      nifBlocks: asset.nif.blockCount,
      staticShapes: asset.shapes.length,
      staticRenderablePrimitives:
        asset.staticMeshConversion.renderablePrimitiveCount,
      staticRenderableTriangles:
        asset.staticMeshConversion.renderableTriangleCount,
      particleSlots: asset.particleSystem.slotCount,
      activeParticles: asset.particleSystem.activeParticleCount,
      particleRadius: asset.particleSystem.particleRadius,
      sizesNonUnit: asset.particleSystem.sizes.nonUnitCount,
      rotationsQuaternion:
        asset.particleSystem.rotations.quaternionCount,
      rotationsNonIdentity:
        asset.particleSystem.rotations
          .nonIdentityQuaternionCount,
      controllerPayloadBytes: controller.payloadBytes,
      controllerPayloadSha256: controller.payloadSha256,
      controllerRecordCount: controller.records.count,
      consecutiveSlotIndexPrefix:
        controller.records.consecutiveSlotIndexPrefix,
      nonzeroRecords: controller.records.nonzeroRecordCount,
      zeroSuffixRecords: controller.records.zeroRecordCount,
      flagsZeroPrefix:
        controller.records.flagsFieldObservation
          .zeroFlagsPrefixCount,
      flagsNonzero:
        controller.records.flagsFieldObservation
          .nonzeroFlagsRecordCount,
      closestInitialCandidateSlot:
        controller.closestInitialPositionCandidate.slotIndex,
      closestInitialCandidateMaxAbsDifference:
        controller.closestInitialPositionCandidate
          .maxAbsDifference,
      growFadeGrow: growFade.header.grow,
      growFadeFade: growFade.header.fade,
      growFadeTargetRef: growFade.header.targetRef,
      growFadePayloadSha256: growFade.payloadSha256,
      directGates: classification.directGates,
      heuristicGates: classification.heuristicGates,
      noEvidenceGates: classification.noEvidenceGates,
      unclosedDirectGates: classification.unclosedDirectGates,
      currentWebVisibleGates:
        classification.currentWeb.visibleGates,
      currentWebRenderDataGates:
        classification.currentWeb.renderDataGates,
      currentWebModelMismatchGates:
        classification.currentWeb.directModelMismatchCount,
      e145CrossCheck: contract.e145CrossCheck.status,
      e145EvidenceSha256:
        contract.e145CrossCheck.reference.sha256,
      residualCount: contract.residuals.length,
    },
    controller: {
      blockIndex: controller.blockIndex,
      payloadOffset: controller.payloadOffset,
      payloadBytes: controller.payloadBytes,
      payloadSha256: controller.payloadSha256,
      header: controller.header,
      preState: controller.preState,
      stateHeader: controller.stateHeader,
      recordStats: {
        offset: controller.records.offset,
        bytes: controller.records.bytes,
        count: controller.records.count,
        regionSha256: controller.records.regionSha256,
        firstRecordSha256:
          controller.records.firstRecord.sha256,
        matchingSlotIndexCount:
          controller.records.matchingSlotIndexCount,
        consecutiveSlotIndexPrefix:
          controller.records.consecutiveSlotIndexPrefix,
        nonzeroRecordCount:
          controller.records.nonzeroRecordCount,
        zeroRecordCount: controller.records.zeroRecordCount,
        zeroSuffixStartIndex:
          controller.records.zeroSuffixStartIndex,
        hasContiguousZeroSuffix:
          controller.records.hasContiguousZeroSuffix,
        vectorCandidate: controller.records.vectorCandidate,
        flagsFieldObservation:
          controller.records.flagsFieldObservation,
        semantics: controller.records.semantics,
      },
      closestInitialPositionCandidate:
        controller.closestInitialPositionCandidate,
      trailing: controller.trailing,
      runtimeStatus: controller.runtimeStatus,
    },
    growFade: {
      blockIndex: growFade.blockIndex,
      payloadOffset: growFade.payloadOffset,
      payloadBytes: growFade.payloadBytes,
      payloadSha256: growFade.payloadSha256,
      header: growFade.header,
      trailing: growFade.trailing,
      staticTargetMatchesController:
        growFade.staticTargetMatchesController,
      semantics: growFade.semantics,
      runtimeStatus: growFade.runtimeStatus,
    },
    directPlacements:
      contract.directGateEvidence.gates.map((gate) => ({
        gateCode: gate.gateCode,
        route: `${gate.zoneId}->${gate.destinationZoneId}`,
        routeZpid: gate.routeZpid,
        tobKey: gate.tobKey,
        rawRecordSha256: gate.rawRecord.sha256,
        modernLocal: gate.placementCandidate.modernLocal,
        elevationWorld:
          gate.placementCandidate.elevationCandidate.valueWorld,
        derivedTransform:
          gate.placementCandidate.derivedTransform,
        triggerBoxCenter:
          gate.placementCandidate.triggerBoxCenter,
        triggerBoxCenterDelta:
          gate.placementCandidate.triggerBoxCenterDelta,
        admissionDecision:
          gate.placementCandidate.admissionDecision,
        authoritativeOriginGrounding:
          gate.placementCandidate.authoritativeOriginGrounding,
        e145ReferenceMatched: gate.e145ReferenceMatched,
      })),
    gateClassification: contract.gateClassification,
    runtimeStatus: contract.runtimeStatus,
  };
}

export function parseRfW040QaArgs(argv) {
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
    '用法：node scripts/qa-rf-w040-portal1-particle-growfade-semantics.mjs [--write|--verify|--json|--help]',
    '',
    '  无参数   只读复算 portal_1 粒子/GrowFade、TOB/E145 对账与静态边界',
    '  --write  确定性写入 RF-W040 4 文件 exact-set 并立即回读',
    '  --verify 只读复核磁盘 exact-set 与实时复算结果',
    '  --json   输出实时审计 JSON',
    '  --help   显示帮助',
    '',
  ].join('\n');
}

function liveAuditText(audit) {
  return [
    '[qa-rf-w040-portal1-particle-growfade-semantics] live-audit-pass',
    `assertions=${audit.summary.assertionsPassed}/${RF_W040_ASSERTION_NAMES.length} e145Assertions=${audit.summary.e145Assertions}`,
    `nif=${audit.summary.nifBlocks} blocks/${audit.summary.staticShapes} shapes renderable=${audit.summary.staticRenderablePrimitives}/${audit.summary.staticRenderableTriangles}`,
    `particles=${audit.summary.activeParticles}/${audit.summary.particleSlots} radius=${audit.summary.particleRadius} sizesNonUnit=${audit.summary.sizesNonUnit}`,
    `controller=payload:${audit.summary.controllerPayloadBytes},records:${audit.summary.controllerRecordCount},prefix:${audit.summary.consecutiveSlotIndexPrefix},nonzero:${audit.summary.nonzeroRecords},zeroSuffix:${audit.summary.zeroSuffixRecords}`,
    `flags=zeroPrefix:${audit.summary.flagsZeroPrefix},nonzero:${audit.summary.flagsNonzero} candidateOnly`,
    `closestInitial=slot:${audit.summary.closestInitialCandidateSlot},maxAbs:${audit.summary.closestInitialCandidateMaxAbsDifference} notMatched`,
    `growfade=grow:${audit.summary.growFadeGrow},fade:${audit.summary.growFadeFade},target:${audit.summary.growFadeTargetRef}`,
    `gates=direct:${audit.summary.directGates},heuristic:${audit.summary.heuristicGates},noEvidence:${audit.summary.noEvidenceGates},unclosed:${audit.summary.unclosedDirectGates}`,
    `visible=${audit.summary.currentWebVisibleGates} renderData=${audit.summary.currentWebRenderDataGates} mismatch=${audit.summary.currentWebModelMismatchGates}`,
    `e145=${audit.summary.e145CrossCheck} sha256=${audit.summary.e145EvidenceSha256}`,
    `runtimeExecutionClaim=${audit.runtimeExecutionClaim} residuals=${audit.summary.residualCount}`,
    '',
  ].join('\n');
}

export function runRfW040QaCli(
  argv = process.argv.slice(2),
  directory = RF_W040_QA_OUTPUT_DIRECTORY,
) {
  let options;
  try {
    options = parseRfW040QaArgs(argv);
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
    return runRfW040VerifierCli(['--verify'], directory);
  }
  try {
    const first = createRfW040Bundle();
    const second = createRfW040Bundle({
      contract: structuredClone(first.contract),
    });
    for (const name of RF_W040_VERIFIER_ARTIFACT_NAMES) {
      if (!first.files.get(name).equals(second.files.get(name))) {
        throw new Error(`确定性双跑不一致：${name}`);
      }
    }
    const audit = runRfW040LiveAudit({ contract: first.contract });
    if (options.mode === 'json') {
      return {
        exitCode: 0,
        stdout: `${JSON.stringify(audit, null, 2)}\n`,
        stderr: '',
      };
    }
    if (options.mode === 'write') {
      const written = writeRfW040Artifacts(directory, {
        bundle: first,
      });
      const verified = verifyRfW040OutputDirectory(directory, {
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
          '[qa-rf-w040-portal1-particle-growfade-semantics] write-readback-pass',
          `exactFiles=${RF_W040_VERIFIER_ARTIFACT_NAMES.length}`,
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
        '[qa-rf-w040-portal1-particle-growfade-semantics] qa-failed',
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
  const result = runRfW040QaCli();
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

