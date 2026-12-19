#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  RF_W027_GENERATED_AT,
  RF_W027_ISSUE,
  RF_W027_WORK_ITEM,
  buildRfW027AttributionReport,
  renderRfW027Markdown,
  serializeRfW027Report,
} from '../src/scene-grounding-attribution-qa.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w027-scene-grounding',
);
const reportJsonPath = path.join(outputDirectory, 'report.json');
const reportMarkdownPath = path.join(outputDirectory, 'report.md');
const manifestPath = path.join(outputDirectory, 'manifest.json');
const expectedFileNames = Object.freeze([
  'manifest.json',
  'report.json',
  'report.md',
]);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlineCount = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlineCount : newlineCount + 1;
}

function fileRecord(fileName, content) {
  return {
    path: fileName,
    bytes: Buffer.byteLength(content),
    lines: lineCount(content),
    sha256: sha256(content),
  };
}

function buildArtifacts() {
  const report = buildRfW027AttributionReport({
    generatedAt: RF_W027_GENERATED_AT,
  });
  const reportJson = serializeRfW027Report(report);
  const reportMarkdown = renderRfW027Markdown(report);
  const manifest = {
    schema: 'gayax-rf-w027-artifact-manifest-v1',
    generatedAt: RF_W027_GENERATED_AT,
    workItem: RF_W027_WORK_ITEM,
    issue: RF_W027_ISSUE,
    status: report.status,
    exactFileSet: [...expectedFileNames],
    files: [
      fileRecord('report.json', reportJson),
      fileRecord('report.md', reportMarkdown),
    ],
    summary: {
      environmentChecked: report.environment.summary.checked,
      environmentFloating: report.environment.summary.floatingCandidates,
      environmentPenetration:
        report.environment.summary.terrainPenetrationCandidates,
      environmentMismatch:
        report.environment.summary.groundingMismatchCandidates,
      environmentBoundsOverlap:
        report.environment.summary.boundsOverlapCandidates,
      environmentAnchored:
        report.environment.summary.policySplit.terrainAnchored,
      environmentSourceElevation:
        report.environment.summary.policySplit.sourceElevationAuthoritative,
      npcGroups: report.npcs.summary.groups,
      npcOver10: report.npcs.summary.over10,
      npcRuntimeEntities:
        report.npcs.runtimeProbe?.materializedEntities ?? null,
      npcRuntimeOver10:
        report.npcs.runtimeProbe?.over10Entities ?? null,
      patrolPaths: report.patrols.summary.pathCount,
      patrolNodes: report.patrols.summary.nodeCount,
      patrolOver10: report.patrols.summary.over10,
      heightPivotChangesAuthorized:
        report.scope.heightPivotChangesAuthorized,
    },
    residualIds: report.residualLedger.map((entry) => entry.id),
    repro: {
      write: 'node scripts/qa-rf-w027-scene-grounding.mjs --write',
      readback: 'node scripts/qa-rf-w027-scene-grounding.mjs',
    },
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  return {
    report,
    reportJson,
    reportMarkdown,
    manifest,
    manifestJson,
  };
}

function printHelp() {
  process.stdout.write(
    [
      '用法：node scripts/qa-rf-w027-scene-grounding.mjs [选项]',
      '',
      '  --write   写入 report.json / report.md / manifest.json',
      '  --help    显示帮助',
      '',
      '无参数：重新计算并逐字节回读，校验 exact-set、字节数、行数与 SHA-256。',
      '',
    ].join('\n'),
  );
}

function parseArgs(argv) {
  const options = {
    write: false,
    help: false,
  };
  for (const argument of argv) {
    if (argument === '--write') {
      options.write = true;
    } else if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else {
      throw new Error(`未知参数：${argument}`);
    }
  }
  return options;
}

function printSummary(report, artifacts, mode) {
  const fileHashes = Object.fromEntries(
    artifacts.manifest.files.map((entry) => [entry.path, entry.sha256]),
  );
  const lines = [
    `[qa-rf-w027-scene-grounding] ${mode}`,
    `environment=${report.environment.summary.checked} checked/${report.environment.summary.floatingCandidates} floating/${report.environment.summary.terrainPenetrationCandidates} penetration/${report.environment.summary.groundingMismatchCandidates} mismatch/${report.environment.summary.boundsOverlapCandidates} overlap`,
    `mismatchPolicy=${report.environment.summary.policySplit.terrainAnchored} anchored/${report.environment.summary.policySplit.sourceElevationAuthoritative} source`,
    `npc=${report.npcs.summary.groups} groups/${report.npcs.summary.over10} over10/runtime=${report.npcs.runtimeProbe?.materializedEntities ?? 'off'} entities/${report.npcs.runtimeProbe?.over10Entities ?? 'off'} over10`,
    `patrol=${report.patrols.summary.pathCount} paths/${report.patrols.summary.nodeCount} nodes/${report.patrols.summary.over10} over10`,
    `report.sha256=${fileHashes['report.json']}`,
    `markdown.sha256=${fileHashes['report.md']}`,
    `manifest.sha256=${sha256(artifacts.manifestJson)}`,
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function writeArtifacts(artifacts) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(reportJsonPath, artifacts.reportJson);
  fs.writeFileSync(reportMarkdownPath, artifacts.reportMarkdown);
  fs.writeFileSync(manifestPath, artifacts.manifestJson);
}

function verifyReadback(artifacts) {
  const mismatches = [];
  const directoryEntries = fs.existsSync(outputDirectory)
    ? fs.readdirSync(outputDirectory, { withFileTypes: true })
    : [];
  const actualFileNames = directoryEntries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
  if (JSON.stringify(actualFileNames) !== JSON.stringify(expectedFileNames)) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected: expectedFileNames,
      actual: actualFileNames,
    });
  }
  if (!fs.existsSync(manifestPath)) {
    mismatches.push({ code: 'manifest-missing' });
    return mismatches;
  }
  const storedManifestText = fs.readFileSync(manifestPath, 'utf8');
  if (storedManifestText !== artifacts.manifestJson) {
    mismatches.push({ code: 'manifest-content-mismatch' });
  }
  const storedManifest = JSON.parse(storedManifestText);
  for (const entry of storedManifest.files ?? []) {
    const filePath = path.join(outputDirectory, entry.path);
    if (!fs.existsSync(filePath)) {
      mismatches.push({ code: 'file-missing', path: entry.path });
      continue;
    }
    const buffer = fs.readFileSync(filePath);
    if (buffer.length !== entry.bytes) {
      mismatches.push({
        code: 'file-bytes-mismatch',
        path: entry.path,
        expected: entry.bytes,
        actual: buffer.length,
      });
    }
    const digest = sha256(buffer);
    if (digest !== entry.sha256) {
      mismatches.push({
        code: 'file-sha256-mismatch',
        path: entry.path,
        expected: entry.sha256,
        actual: digest,
      });
    }
    if (entry.path === 'report.json'
      && buffer.toString('utf8') !== artifacts.reportJson) {
      mismatches.push({ code: 'report-json-freshness-mismatch' });
    }
    if (entry.path === 'report.md'
      && buffer.toString('utf8') !== artifacts.reportMarkdown) {
      mismatches.push({ code: 'report-markdown-freshness-mismatch' });
    }
  }
  return mismatches;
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
  const artifacts = buildArtifacts();
  if (options.write) {
    writeArtifacts(artifacts);
    printSummary(artifacts.report, artifacts, 'written');
    return;
  }
  const mismatches = verifyReadback(artifacts);
  if (mismatches.length > 0) {
    process.stderr.write(
      `只读回读失败：${JSON.stringify(mismatches)}\n`,
    );
    process.exitCode = 1;
    return;
  }
  printSummary(artifacts.report, artifacts, 'readback-match');
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main();
}
