#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ENVIRONMENT_ZONE_IDS } from '../src/environment-assets.js';
import {
  SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE,
  SCENE_GROUNDING_DEFAULT_FOCUS_RADIUS,
  SCENE_GROUNDING_DEFAULT_GAP_THRESHOLD,
  SCENE_GROUNDING_DEFAULT_LIMIT,
  WATER_TERRAIN_INTERSECTION_TOLERANCE,
  buildSceneGroundingReport,
} from '../src/scene-grounding-qa.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const defaultOutputPath = path.join(
  projectRoot,
  'output',
  'scene-grounding-qa.json',
);

function printHelp() {
  const lines = [
    '用法：node scripts/qa-scene-grounding.mjs [选项]',
    '',
    '选项：',
    '  --zone <id>                    审计单个 Zone（可重复）',
    '  --zones <id,id,...>            审计多个 Zone',
    '  --all                          审计全部现代环境 Zone',
    '  --focus <x,y>                  现代本地 XZ 焦点坐标',
    '  --radius <n>                   焦点半径（默认 600）',
    '  --detail, --near               逐顶点扫描场景网格（其余默认扫包围盒）',
    '  --gap-threshold <n>            场景支撑间隙阈值（默认 3）',
    '  --npc-outlier-threshold <n>    NPC 高度差离群阈值（默认 10）',
    '  --patrol-outlier-threshold <n> 巡逻点高度差离群阈值（默认 10）',
    '  --water-tolerance <n>          水面-地形接触容差（默认 0.5）',
    '  --support-band <fraction>      最低支撑带比例（默认 0.05）',
    '  --overlap-tolerance <n>        环境包围盒相交容差（默认 0.5）',
    '  --limit <n>                    每类候选输出上限（默认 200）',
    '  --output <path>                输出 JSON 路径',
    '  --help                         显示本帮助',
    '',
    '示例：',
    '  node scripts/qa-scene-grounding.mjs --zone 299 '
      + '--focus 18907,7435 --radius 600 --detail',
    '  node scripts/qa-scene-grounding.mjs --zone 299 '
      + '--focus 15938,8350 --radius 600 --detail',
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function parseNonNegativeNumber(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    throw new RangeError(`${label} 必须是非负有限数值：${value}`);
  }
  return number;
}

function parseArgs(argv) {
  const options = {
    zoneIds: [],
    all: false,
    focus: null,
    radius: SCENE_GROUNDING_DEFAULT_FOCUS_RADIUS,
    detail: false,
    gapThreshold: SCENE_GROUNDING_DEFAULT_GAP_THRESHOLD,
    npcOutlierThreshold: 10,
    patrolOutlierThreshold: 10,
    waterTolerance: WATER_TERRAIN_INTERSECTION_TOLERANCE,
    supportBandFraction: 0.05,
    boundsOverlapTolerance:
      SCENE_GROUNDING_DEFAULT_BOUNDS_OVERLAP_TOLERANCE,
    limit: SCENE_GROUNDING_DEFAULT_LIMIT,
    outputPath: defaultOutputPath,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else if (argument === '--all') {
      options.all = true;
    } else if (argument === '--detail' || argument === '--near') {
      options.detail = true;
    } else if (argument === '--zone' && argv[index + 1]) {
      options.zoneIds.push(String(argv[index + 1]).trim());
      index += 1;
    } else if (argument === '--zones' && argv[index + 1]) {
      options.zoneIds.push(
        ...String(argv[index + 1])
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean),
      );
      index += 1;
    } else if (argument === '--focus' && argv[index + 1]) {
      options.focus = String(argv[index + 1]);
      index += 1;
    } else if (argument === '--radius' && argv[index + 1]) {
      options.radius = parseNonNegativeNumber(argv[index + 1], '--radius');
      index += 1;
    } else if (argument === '--gap-threshold' && argv[index + 1]) {
      options.gapThreshold = parseNonNegativeNumber(
        argv[index + 1],
        '--gap-threshold',
      );
      index += 1;
    } else if (argument === '--npc-outlier-threshold' && argv[index + 1]) {
      options.npcOutlierThreshold = parseNonNegativeNumber(
        argv[index + 1],
        '--npc-outlier-threshold',
      );
      index += 1;
    } else if (argument === '--patrol-outlier-threshold' && argv[index + 1]) {
      options.patrolOutlierThreshold = parseNonNegativeNumber(
        argv[index + 1],
        '--patrol-outlier-threshold',
      );
      index += 1;
    } else if (argument === '--water-tolerance' && argv[index + 1]) {
      options.waterTolerance = parseNonNegativeNumber(
        argv[index + 1],
        '--water-tolerance',
      );
      index += 1;
    } else if (argument === '--support-band' && argv[index + 1]) {
      const fraction = parseNonNegativeNumber(
        argv[index + 1],
        '--support-band',
      );
      if (fraction <= 0 || fraction > 1) {
        throw new RangeError('--support-band 必须在 (0, 1] 范围内');
      }
      options.supportBandFraction = fraction;
      index += 1;
    } else if (argument === '--overlap-tolerance' && argv[index + 1]) {
      options.boundsOverlapTolerance = parseNonNegativeNumber(
        argv[index + 1],
        '--overlap-tolerance',
      );
      index += 1;
    } else if (argument === '--limit' && argv[index + 1]) {
      options.limit = Math.floor(
        parseNonNegativeNumber(argv[index + 1], '--limit'),
      );
      index += 1;
    } else if (argument === '--output' && argv[index + 1]) {
      options.outputPath = path.resolve(argv[index + 1]);
      index += 1;
    } else {
      throw new Error(`未知或不完整参数：${argument}`);
    }
  }
  if (options.all) {
    options.zoneIds = [...ENVIRONMENT_ZONE_IDS];
  } else if (options.zoneIds.length === 0) {
    options.zoneIds = ['299'];
  }
  options.zoneIds = [...new Set(options.zoneIds.filter(Boolean))];
  return options;
}

function printSummary(report, outputPath, digest) {
  const { summary } = report;
  const lines = [
    '场景贴地与相交 QA 完成（diagnostic-only）',
    `zones=${report.query.zones.join(',')}`,
    `focus=${report.query.focus ? `${report.query.focus.x},${report.query.focus.y}` : 'none'}`,
    `radius=${report.query.radius}`,
    `detail=${report.query.detail}`,
    `environment.checked=${summary.environmentChecked}`,
    `environment.unresolved=${summary.environmentUnresolved}`,
    `environment.bridgeRelated=${summary.bridgeRelated}`,
    `environment.bridgeCandidates=${summary.bridgeCandidates}`,
    `environment.floatingCandidates=${summary.environmentFloatingCandidates}`,
    `environment.penetrationCandidates=${summary.environmentPenetrationCandidates}`,
    `environment.boundsOverlapCandidates=${summary.environmentBoundsOverlapCandidates}`,
    `environment.boundsOverlapNearFocusCandidates=${summary.environmentBoundsOverlapNearFocusCandidates}`,
    `npcs.compared=${summary.npcGroupsCompared}`,
    `npcs.active=${summary.npcActiveGroups}`,
    `npcs.over10=${summary.npcOver10}`,
    `patrol.paths=${summary.patrolPaths}`,
    `patrol.nodes=${summary.patrolNodes}`,
    `patrol.over10=${summary.patrolOver10}`,
    `water.nifs=${summary.waterNifs}`,
    `water.shapes=${summary.waterShapes}`,
    `water.sampledVertices=${summary.waterSampledVertices}`,
    `water.intersectionCandidates=${summary.waterTerrainIntersectionCandidates}`,
    `water.penetrationCandidates=${summary.waterTerrainPenetrationCandidates}`,
    `zoneErrors=${summary.zoneErrorCount ?? summary.zoneErrors?.length ?? 0}`,
    `output=${path.relative(process.cwd(), outputPath).replaceAll('\\', '/')}`,
    `sha256=${digest}`,
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    printHelp();
    return;
  }
  const report = buildSceneGroundingReport({
    zoneIds: options.zoneIds,
    focus: options.focus,
    radius: options.radius,
    detail: options.detail,
    gapThreshold: options.gapThreshold,
    npcOutlierThreshold: options.npcOutlierThreshold,
    patrolOutlierThreshold: options.patrolOutlierThreshold,
    waterTolerance: options.waterTolerance,
    supportBandFraction: options.supportBandFraction,
    boundsOverlapTolerance: options.boundsOverlapTolerance,
    limit: options.limit,
  });
  const serialized = `${JSON.stringify(report, null, 2)}\n`;
  fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
  fs.writeFileSync(options.outputPath, serialized);
  const digest = createHash('sha256').update(serialized).digest('hex');
  printSummary(report, options.outputPath, digest);
  if ((report.summary.zoneErrorCount ?? 0) > 0) {
    process.exitCode = 2;
  }
}

main();
