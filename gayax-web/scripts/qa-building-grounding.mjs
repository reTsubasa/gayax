#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  BUILDING_GROUNDING_DEFAULT_CANDIDATE_LIMIT,
  BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS,
  BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS,
  BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
  BUILDING_GROUNDING_FAILURE_FALLBACK,
  BUILDING_GROUNDING_QA_SCHEMA,
  BUILDING_GROUNDING_REQUIRED_ZONE_IDS,
  buildBuildingGroundingReport,
  normalizeBuildingGroundingOptions,
  validateBuildingGroundingReport,
} from '../src/building-grounding-qa.js';

export { BUILDING_GROUNDING_QA_SCHEMA };

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');

export const BUILDING_GROUNDING_DEFAULT_OUTPUT_PATH = path.join(
  webRoot,
  'output',
  'building-grounding-qa',
  'report.json',
);

function helpText() {
  return [
    '建筑/桥/环境组接地与穿模筛查门禁（C 级静态候选与优先级分层）',
    '',
    '用法：node scripts/qa-building-grounding.mjs [选项]',
    '',
    '选项：',
    '  --zone <id>                    指定 Zone（可重复；默认六映射区全量）',
    '  --zones <id,id,...>            指定多个 Zone',
    `  --gap-threshold <m>            支撑带间隙阈值（默认 ${BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS}）`,
    `  --support-band <fraction>      最低支撑带比例（默认 ${BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION}）`,
    `  --overlap-tolerance <m>        世界 AABB 重叠容差（默认 ${BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS}）`,
    `  --limit <n>                    每类候选输出上限（默认 ${BUILDING_GROUNDING_DEFAULT_CANDIDATE_LIMIT}）`,
    '  --output <path>                JSON 报告输出路径',
    '  --no-write                     只评估并打印摘要，不写报告',
    '  --json                         将 JSON 报告输出到 stdout',
    '  --help, -h                     显示帮助',
    '',
    '退出码：0=PASS，1=FAIL（存在候选或覆盖失败），2=输入/运行错误。',
  ].join('\n');
}

function valueAfter(argv, index, flag) {
  const value = argv[index + 1];
  if (value === undefined || String(value).startsWith('--')) {
    throw new Error(`${flag} requires a value`);
  }
  return String(value);
}

function parseNonNegativeNumber(raw, flag) {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${flag} must be a non-negative number`);
  }
  return value;
}

export function parseBuildingGroundingArgs(argv = process.argv.slice(2)) {
  if (!Array.isArray(argv)) {
    throw new TypeError('argv must be an array');
  }
  const options = {
    zoneIds: [...BUILDING_GROUNDING_REQUIRED_ZONE_IDS],
    gapThresholdMeters:
      BUILDING_GROUNDING_DEFAULT_GAP_THRESHOLD_METERS,
    supportBandFraction:
      BUILDING_GROUNDING_DEFAULT_SUPPORT_BAND_FRACTION,
    overlapToleranceMeters:
      BUILDING_GROUNDING_DEFAULT_OVERLAP_TOLERANCE_METERS,
    candidateLimit: BUILDING_GROUNDING_DEFAULT_CANDIDATE_LIMIT,
    outputPath: BUILDING_GROUNDING_DEFAULT_OUTPUT_PATH,
    write: true,
    json: false,
    help: false,
  };
  const seen = new Set();
  const explicitZones = [];
  const singleUse = (flag) => {
    if (seen.has(flag)) throw new Error(`duplicate argument: ${flag}`);
    seen.add(flag);
  };

  if (
    argv.length === 1
    && (argv[0] === '--help' || argv[0] === '-h')
  ) {
    options.help = true;
    return options;
  }

  for (let index = 0; index < argv.length; index += 1) {
    const argument = String(argv[index]);
    if (argument === '--zone') {
      const value = valueAfter(argv, index, argument).trim();
      if (!value) throw new Error('--zone requires a non-empty value');
      explicitZones.push(value);
      index += 1;
    } else if (argument === '--zones') {
      const value = valueAfter(argv, index, argument);
      const zones = value
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean);
      if (zones.length === 0) {
        throw new Error('--zones requires at least one zone id');
      }
      explicitZones.push(...zones);
      index += 1;
    } else if (argument === '--gap-threshold') {
      singleUse(argument);
      options.gapThresholdMeters = parseNonNegativeNumber(
        valueAfter(argv, index, argument),
        argument,
      );
      index += 1;
    } else if (argument === '--support-band') {
      singleUse(argument);
      options.supportBandFraction = parseNonNegativeNumber(
        valueAfter(argv, index, argument),
        argument,
      );
      index += 1;
    } else if (argument === '--overlap-tolerance') {
      singleUse(argument);
      options.overlapToleranceMeters = parseNonNegativeNumber(
        valueAfter(argv, index, argument),
        argument,
      );
      index += 1;
    } else if (argument === '--limit') {
      singleUse(argument);
      const value = Number(valueAfter(argv, index, argument));
      if (!Number.isInteger(value) || value < 1) {
        throw new RangeError('--limit must be a positive integer');
      }
      options.candidateLimit = value;
      index += 1;
    } else if (argument === '--output') {
      singleUse(argument);
      options.outputPath = path.resolve(
        valueAfter(argv, index, argument),
      );
      index += 1;
    } else if (argument === '--no-write') {
      singleUse(argument);
      options.write = false;
    } else if (argument === '--json') {
      singleUse(argument);
      options.json = true;
    } else if (argument === '--help' || argument === '-h') {
      throw new Error('--help cannot be combined with other arguments');
    } else {
      throw new Error(`unknown argument: ${argument}`);
    }
  }

  options.zoneIds = explicitZones.length > 0
    ? [...new Set(explicitZones)].sort((left, right) => (
      Number(left) - Number(right) || left.localeCompare(right)
    ))
    : [...BUILDING_GROUNDING_REQUIRED_ZONE_IDS];
  const normalized = normalizeBuildingGroundingOptions(options);
  return {
    ...options,
    ...normalized,
  };
}

function writeReportFile(outputPath, serialized) {
  const resolved = path.resolve(outputPath);
  let existing = null;
  try {
    existing = fs.lstatSync(resolved);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (existing?.isSymbolicLink()) {
    throw new Error(`refusing to overwrite symlink report: ${resolved}`);
  }
  const directory = path.dirname(resolved);
  fs.mkdirSync(directory, { recursive: true });
  const temporaryPath = path.join(
    directory,
    `.${path.basename(resolved)}.${process.pid}.${Date.now()}.tmp`,
  );
  try {
    fs.writeFileSync(temporaryPath, serialized);
    fs.renameSync(temporaryPath, resolved);
  } catch (error) {
    if (fs.existsSync(temporaryPath)) {
      fs.rmSync(temporaryPath, { force: true });
    }
    throw error;
  }
  const readback = fs.readFileSync(resolved);
  if (!readback.equals(Buffer.from(serialized, 'utf8'))) {
    throw new Error(`report readback mismatch: ${resolved}`);
  }
  return resolved;
}

export function formatBuildingGroundingSummary(
  report,
  {
    outputPath = null,
    sha256: digest = null,
    written = false,
  } = {},
) {
  const lines = [
    '建筑/桥/环境组接地与穿模筛查 QA（C 级静态候选门禁）',
    `status=${report.status}`,
    `zones=${report.scope.evaluatedZoneIds.join(',')}`,
    `instances=${report.summary.environmentInstancesChecked}/`
      + `${report.summary.environmentInstancesExpected}`,
    `unresolved=${report.summary.unresolvedInstanceCount}`,
    `meshVertexAnalysis=${report.summary.meshVertexAnalysisCount}`,
    `coarseBoundsAnalysis=${report.summary.coarseBoundsAnalysisCount}`,
    `mismatchCandidates=${report.summary.mismatchCandidateCount}`,
    `candidateClasses=${JSON.stringify(report.summary.candidateClassCounts)}`,
    `overlapCandidates=${report.summary.overlapCandidateCount}`,
    `pairTypes=${JSON.stringify(report.summary.pairTypeCounts)}`,
    `triggers=${JSON.stringify(report.summary.triggerCounts)}`,
    'triageGrounding='
      + `${JSON.stringify(report.summary.triageGroundingCandidateCounts)}`,
    'triageOverlaps='
      + `${JSON.stringify(report.summary.triageOverlapCandidateCounts)}`,
    'triageCombined='
      + `${JSON.stringify(report.summary.triageCombinedCandidateCounts)}`,
    'triagePriorities='
      + `${JSON.stringify(report.summary.triagePriorityCounts)}`,
    `coarseCompositeAabbArtifacts=`
      + `${report.summary.coarseCompositeAabbArtifactCount}`,
    `triageDecompositionFallbacks=`
      + `${report.summary.triageDecompositionFallbackCount}`,
    `priorityChecklistItems=`
      + `${report.summary.priorityChecklistItemCount}`,
    `checks=coverage:${report.checks.coverage.status},`
      + `terrainGrounding:${report.checks.terrainGrounding.status},`
      + `instanceOverlaps:${report.checks.instanceOverlaps.status}`,
    `failureCodes=${report.failureCodes.length}`,
    `evidenceGrade=${report.evidenceBoundary.evidenceGrade}`,
    `visiblePenetrationConfirmed=`
      + `${report.evidenceBoundary.visiblePenetrationConfirmed}`,
    `fallback=${BUILDING_GROUNDING_FAILURE_FALLBACK.mode}`,
  ];
  if (report.failureCodes.length > 0) {
    lines.push(`firstFailures=${report.failureCodes.slice(0, 8).join(',')}`);
  }
  if (outputPath) {
    lines.push(
      `report=${path.relative(process.cwd(), outputPath).replaceAll('\\', '/')}`,
    );
  }
  if (digest) lines.push(`sha256=${digest}`);
  lines.push(`written=${written}`);
  return `${lines.join('\n')}\n`;
}

export function runBuildingGroundingQaCli(
  argv = process.argv.slice(2),
  { buildReport = buildBuildingGroundingReport } = {},
) {
  const options = parseBuildingGroundingArgs(argv);
  if (options.help) {
    return {
      exitCode: 0,
      stdout: `${helpText()}\n`,
      stderr: '',
      report: null,
      written: false,
      outputPath: options.outputPath,
    };
  }
  const report = buildReport({
    zoneIds: options.zoneIds,
    gapThresholdMeters: options.gapThresholdMeters,
    supportBandFraction: options.supportBandFraction,
    overlapToleranceMeters: options.overlapToleranceMeters,
    candidateLimit: options.candidateLimit,
  });
  const validation = validateBuildingGroundingReport(report);
  if (!validation.valid) {
    throw new Error(
      `report invariant failure: ${validation.failures.join(',')}`,
    );
  }
  const serialized = `${JSON.stringify(report, null, 2)}\n`;
  const digest = createHash('sha256').update(serialized).digest('hex');
  let written = false;
  let outputPath = options.outputPath;
  if (options.write) {
    outputPath = writeReportFile(options.outputPath, serialized);
    written = true;
  }
  const stdout = options.json
    ? serialized
    : formatBuildingGroundingSummary(report, {
      outputPath,
      sha256: digest,
      written,
    });
  return {
    exitCode: report.status === 'PASS' ? 0 : 1,
    stdout,
    stderr: '',
    report,
    written,
    outputPath,
  };
}

export function main(argv = process.argv.slice(2)) {
  try {
    const result = runBuildingGroundingQaCli(argv);
    process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    return result.exitCode;
  } catch (error) {
    process.stderr.write(
      `Building grounding QA ERROR: ${error.message}\n`,
    );
    return 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  process.exitCode = main();
}
