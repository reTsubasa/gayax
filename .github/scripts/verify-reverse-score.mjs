import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..');
const scoreCsvPath = 'Gayax逆向知识库/逆向交付单元记分卡.csv';
const scoreJsonPath = 'Gayax逆向知识库/逆向交付记分卡.json';
const ledgerPath = 'Gayax逆向知识库/证据台账.csv';
const scoreDocPath = 'Gayax逆向知识库/14-逆向进度记分卡.md';
const errors = [];
const allowMissingOutput = process.argv.includes('--allow-missing-output');
let skippedMissingOutputCount = 0;

const expectedColumns = [
  'unit_id',
  'module',
  'module_priority',
  'module_weight',
  'unit_priority',
  'unit_weight',
  'status',
  'score',
  'evidence_ids',
  'evidence_path',
  'closed_scope',
  'open_gaps',
  'next_round',
  'active_round',
  'rf_nodes',
];

const scoreByStatus = {
  'A-closed': 1,
  'B-partial': 0.5,
  'C-lead': 0.25,
  'D-open': 0,
};

const priorityWeight = {
  P0: 3,
  P1: 2,
  P2: 1,
};

const unitPriorityWeight = {
  core: 3,
  major: 2,
  supporting: 1,
};

const expectedPriority = {
  'RR-01': 'P0',
  'RR-02': 'P0',
  'RR-03': 'P1',
  'RR-04': 'P1',
  'RR-05': 'P0',
  'RR-06': 'P0',
  'RR-07': 'P0',
  'RR-08': 'P1',
  'RR-09': 'P1',
  'RR-10': 'P1',
  'RR-11': 'P1',
  'RR-12': 'P2',
  'RR-13': 'P1',
  'RR-14': 'P2',
  'RR-15': 'P0',
  'RR-16': 'P0',
};

function parseCsv(text, label) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      quoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n') {
      row.push(field.replace(/\r$/, ''));
      if (row.some((value) => value.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += character;
    }
  }

  if (quoted) {
    errors.push(`${label}: unterminated quoted CSV field`);
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ''));
    if (row.some((value) => value.length > 0)) {
      rows.push(row);
    }
  }

  if (rows.length === 0) {
    errors.push(`${label}: CSV is empty`);
    return [];
  }

  const [header, ...body] = rows;
  return body.map((values, index) => {
    if (values.length !== header.length) {
      errors.push(`${label}: row ${index + 2} has ${values.length} columns, expected ${header.length}`);
    }
    return Object.fromEntries(header.map((column, columnIndex) => [column, values[columnIndex] ?? '']));
  });
}

function read(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8').replace(/^\uFEFF/, '');
}

function round(value, digits) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function splitList(value) {
  return value.split(';').map((entry) => entry.trim()).filter(Boolean);
}

function canonicalEvidenceId(value) {
  const match = /^E(\d+)([A-Z]?)$/i.exec(value.trim());
  return match
    ? `E${String(Number(match[1])).padStart(2, '0')}${match[2].toUpperCase()}`
    : value.trim();
}

const scoreRows = parseCsv(read(scoreCsvPath), scoreCsvPath);
const ledgerRows = parseCsv(read(ledgerPath), ledgerPath);
const ledgerIds = new Set(
  ledgerRows
    .map((row) => canonicalEvidenceId(row['证据ID'] ?? ''))
    .filter((value) => /^E\d+[A-Z]?$/.test(value)),
);

const headerLine = read(scoreCsvPath).split(/\r?\n/, 1)[0];
const actualColumns = parseCsv(`${headerLine}\n`, `${scoreCsvPath} header`)[0]
  ? []
  : headerLine.split(',').map((value) => value.replace(/^"|"$/g, ''));
if (actualColumns.length !== expectedColumns.length || actualColumns.some((value, index) => value !== expectedColumns[index])) {
  errors.push(`${scoreCsvPath}: unexpected header; expected ${expectedColumns.join(',')}`);
}

const moduleMap = new Map(Object.keys(expectedPriority).map((moduleId) => [moduleId, []]));
const unitIds = new Set();

for (let index = 0; index < scoreRows.length; index += 1) {
  const row = scoreRows[index];
  const rowLabel = `${scoreCsvPath}: row ${index + 2} (${row.unit_id || '<empty>'})`;
  const moduleId = row.module;
  const expectedModulePriority = expectedPriority[moduleId];

  if (!/^RR-(0[1-9]|1[0-6])$/.test(moduleId)) {
    errors.push(`${rowLabel}: invalid module ${moduleId}`);
    continue;
  }
  if (!moduleMap.has(moduleId)) {
    errors.push(`${rowLabel}: unknown module ${moduleId}`);
    continue;
  }
  if (!row.unit_id.startsWith(`${moduleId}-U`)) {
    errors.push(`${rowLabel}: unit_id does not belong to ${moduleId}`);
  }
  if (unitIds.has(row.unit_id)) {
    errors.push(`${rowLabel}: duplicate unit_id`);
  }
  unitIds.add(row.unit_id);

  if (row.module_priority !== expectedModulePriority) {
    errors.push(`${rowLabel}: expected module priority ${expectedModulePriority}, found ${row.module_priority}`);
  }
  if (Number(row.module_weight) !== priorityWeight[row.module_priority]) {
    errors.push(`${rowLabel}: module_weight does not match priority ${row.module_priority}`);
  }
  if (!(row.unit_priority in unitPriorityWeight)) {
    errors.push(`${rowLabel}: invalid unit_priority ${row.unit_priority}`);
  } else if (Number(row.unit_weight) !== unitPriorityWeight[row.unit_priority]) {
    errors.push(`${rowLabel}: unit_weight does not match unit_priority ${row.unit_priority}`);
  }
  if (!(row.status in scoreByStatus)) {
    errors.push(`${rowLabel}: invalid status ${row.status}`);
  } else if (Math.abs(Number(row.score) - scoreByStatus[row.status]) > 1e-9) {
    errors.push(`${rowLabel}: score ${row.score} does not match status ${row.status}`);
  }

  const evidenceIds = splitList(row.evidence_ids).map(canonicalEvidenceId);
  for (const evidenceId of evidenceIds) {
    if (!ledgerIds.has(evidenceId)) {
      errors.push(`${rowLabel}: evidence id ${evidenceId} is not present in ${ledgerPath}`);
    }
  }
  if (['A-closed', 'B-partial', 'C-lead'].includes(row.status) && evidenceIds.length === 0) {
    errors.push(`${rowLabel}: ${row.status} requires at least one evidence id`);
  }

  const evidencePaths = splitList(row.evidence_path);
  if (evidencePaths.length === 0) {
    errors.push(`${rowLabel}: evidence_path is empty`);
  }
  for (const evidencePath of evidencePaths) {
    const fullPath = path.join(root, evidencePath);
    if (!existsSync(fullPath) || !statSync(fullPath).isFile()) {
      if (allowMissingOutput && evidencePath.startsWith('gayax-web/output/')) {
        skippedMissingOutputCount += 1;
        continue;
      }
      errors.push(`${rowLabel}: evidence path does not exist: ${evidencePath}`);
    }
  }

  for (const requiredField of ['closed_scope', 'open_gaps', 'next_round', 'rf_nodes']) {
    if (!row[requiredField].trim()) {
      errors.push(`${rowLabel}: ${requiredField} is empty`);
    }
  }
  const expectedRf = moduleId.replace('RR-', 'RF-');
  if (!splitList(row.rf_nodes).includes(expectedRf)) {
    errors.push(`${rowLabel}: rf_nodes must include ${expectedRf}`);
  }

  moduleMap.get(moduleId).push({
    ...row,
    module_weight: Number(row.module_weight),
    unit_weight: Number(row.unit_weight),
    score: Number(row.score),
    evidenceIds,
    evidencePaths,
  });
}

const modules = [];
let weightedDeliverySum = 0;
let weightedReadinessSum = 0;
let totalModuleWeight = 0;
const statusCounts = Object.fromEntries(Object.keys(scoreByStatus).map((status) => [status, 0]));

for (const [moduleId, expectedModulePriority] of Object.entries(expectedPriority)) {
  const units = moduleMap.get(moduleId) ?? [];
  if (units.length < 5) {
    errors.push(`${moduleId}: expected at least 5 units, found ${units.length}`);
  }
  if (units.length === 0) {
    continue;
  }

  const moduleWeight = priorityWeight[expectedModulePriority];
  const unitWeightTotal = units.reduce((sum, unit) => sum + unit.unit_weight, 0);
  const weightedScore = units.reduce((sum, unit) => sum + unit.unit_weight * unit.score, 0);
  const aClosedWeight = units
    .filter((unit) => unit.status === 'A-closed')
    .reduce((sum, unit) => sum + unit.unit_weight, 0);
  const deliveryScore = weightedScore / unitWeightTotal;
  const readinessScore = aClosedWeight / unitWeightTotal;
  const moduleStatusCounts = Object.fromEntries(Object.keys(scoreByStatus).map((status) => [status, 0]));

  for (const unit of units) {
    statusCounts[unit.status] += 1;
    moduleStatusCounts[unit.status] += 1;
  }

  modules.push({
    moduleId,
    priority: expectedModulePriority,
    moduleWeight,
    unitCount: units.length,
    unitWeightTotal,
    statusCounts: moduleStatusCounts,
    deliveryScore: round(deliveryScore, 4),
    deliveryPercent: round(deliveryScore * 100, 2),
    implementationReadiness: round(readinessScore, 4),
    implementationReadinessPercent: round(readinessScore * 100, 2),
  });

  totalModuleWeight += moduleWeight;
  weightedDeliverySum += moduleWeight * deliveryScore;
  weightedReadinessSum += moduleWeight * readinessScore;
}

const deliveryScore = totalModuleWeight > 0 ? weightedDeliverySum / totalModuleWeight : 0;
const implementationReadiness = totalModuleWeight > 0 ? weightedReadinessSum / totalModuleWeight : 0;
const openP0Units = scoreRows.filter((row) => row.module_priority === 'P0' && row.status === 'D-open');
const modulesBelowP0Gate = modules.filter(
  (module) => module.priority === 'P0' && (module.deliveryScore < 0.85 || module.statusCounts['D-open'] > 0),
);
const blockers = [];
if (deliveryScore < 0.8) {
  blockers.push(`overall reverse delivery ${round(deliveryScore * 100, 2)}% is below 80%`);
}
if (modulesBelowP0Gate.length > 0) {
  blockers.push(`P0 gate requires each module >=85% and no D-open: ${modulesBelowP0Gate.map((module) => module.moduleId).join(', ')}`);
}
if (openP0Units.length > 0) {
  blockers.push(`${openP0Units.length} P0 units remain D-open`);
}

const computed = {
  schemaVersion: 1,
  generatedAt: '2026-12-18',
  sourceCsv: scoreCsvPath,
  scoring: {
    statusScores: scoreByStatus,
    modulePriorityWeights: priorityWeight,
    unitPriorityWeights: unitPriorityWeight,
    formula: 'sum(modulePriorityWeight * unitWeightedDelivery) / sum(modulePriorityWeight)',
  },
  totals: {
    moduleCount: modules.length,
    unitCount: scoreRows.length,
    totalModuleWeight,
    statusCounts,
    deliveryScore: round(deliveryScore, 4),
    deliveryPercent: round(deliveryScore * 100, 2),
    implementationReadiness: round(implementationReadiness, 4),
    implementationReadinessPercent: round(implementationReadiness * 100, 2),
    p0OpenUnitCount: openP0Units.length,
    readyFor80: blockers.length === 0,
  },
  modules,
  p0Gate: {
    minimumDeliveryScore: 0.85,
    disallowDOpen: true,
    modulesBelowGate: modulesBelowP0Gate.map((module) => module.moduleId),
  },
  blockers,
};

if (process.argv.includes('--print')) {
  console.log(JSON.stringify(computed, null, 2));
}

if (!process.argv.includes('--print')) {
  if (!existsSync(path.join(root, scoreJsonPath))) {
    errors.push(`missing computed summary: ${scoreJsonPath}`);
  } else {
    const checkedIn = JSON.parse(read(scoreJsonPath));
    if (JSON.stringify(checkedIn.totals) !== JSON.stringify(computed.totals)) {
      errors.push(`${scoreJsonPath}: totals do not match CSV recomputation`);
    }
    if (JSON.stringify(checkedIn.modules) !== JSON.stringify(computed.modules)) {
      errors.push(`${scoreJsonPath}: module scores do not match CSV recomputation`);
    }
    if (JSON.stringify(checkedIn.p0Gate) !== JSON.stringify(computed.p0Gate)) {
      errors.push(`${scoreJsonPath}: P0 gate summary does not match CSV recomputation`);
    }
    if (JSON.stringify(checkedIn.blockers) !== JSON.stringify(computed.blockers)) {
      errors.push(`${scoreJsonPath}: blockers do not match CSV recomputation`);
    }
  }

  if (!existsSync(path.join(root, scoreDocPath))) {
    errors.push(`missing scorecard document: ${scoreDocPath}`);
  } else {
    const document = read(scoreDocPath);
    for (const required of [
      `${computed.totals.deliveryPercent.toFixed(2)}%`,
      `${computed.totals.implementationReadinessPercent.toFixed(2)}%`,
      `${computed.totals.unitCount}`,
      '80%',
    ]) {
      if (!document.includes(required)) {
        errors.push(`${scoreDocPath}: missing current metric ${required}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error('Reverse scorecard verification failed:');
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(
  `Reverse scorecard passed: ${computed.totals.deliveryPercent.toFixed(2)}% delivery, `
  + `${computed.totals.implementationReadinessPercent.toFixed(2)}% A-only readiness, `
  + `${computed.totals.unitCount} units, ${computed.totals.moduleCount} modules`
  + (allowMissingOutput ? `, ${skippedMissingOutputCount} generated-output paths skipped.` : '.'),
);
