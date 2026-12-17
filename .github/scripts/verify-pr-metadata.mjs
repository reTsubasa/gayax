import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const eventPath = process.env.GITHUB_EVENT_PATH;
if (!eventPath) {
  console.error('GITHUB_EVENT_PATH is required.');
  process.exit(1);
}

const event = JSON.parse(readFileSync(eventPath, 'utf8'));
const pullRequest = event.pull_request || {};
const title = String(pullRequest.title || '').trim();
const body = String(pullRequest.body || '');
const labels = new Set((pullRequest.labels || []).map((label) => label.name));
const errors = [];
const warnings = [];
const releaseMap = JSON.parse(
  readFileSync(
    new URL('../../gayax-web/release-map.json', import.meta.url),
    'utf8',
  ),
);
const releaseMapPath = 'gayax-web/release-map.json';
const changelogPath = 'gayax-web/CHANGELOG.md';

function addedLinesFromDiff(diffText) {
  return String(diffText || '')
    .split(/\r?\n/)
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .join('\n');
}

function readChangedDiff(overrideName, relativePath) {
  const override = process.env[overrideName];
  if (override !== undefined) {
    return override;
  }
  const baseSha = String(pullRequest.base?.sha || '').trim();
  if (!baseSha) {
    errors.push(
      `无法确认 PR base SHA，不能校验 ${relativePath} 是否由本次 PR 更新。`,
    );
    return null;
  }
  try {
    return execFileSync(
      'git',
      ['diff', '--unified=0', `${baseSha}...HEAD`, '--', relativePath],
      { encoding: 'utf8' },
    );
  } catch (error) {
    errors.push(
      `无法读取 ${relativePath} 的 PR 差异（${error.message}）。`,
    );
    return null;
  }
}

function sectionContent(body, heading) {
  const lines = String(body || '').replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start === -1) {
    return '';
  }
  const nextHeading = lines.findIndex(
    (line, index) => index > start && /^#{2,6}\s+/.test(line.trim()),
  );
  return lines
    .slice(start + 1, nextHeading === -1 ? undefined : nextHeading)
    .join('\n');
}

function sectionField(section, label) {
  for (const line of section.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:[-*]\s*)?([^：:]+)[：:]\s*(.*)$/);
    if (match && match[1].trim() === label) {
      return match[2].trim();
    }
  }
  return null;
}

function hasConcreteEvidenceLocator(value) {
  const locator = String(value || '').trim();
  if (
    !locator ||
    /^(?:tbd|todo|待补|待定|未知|无|n\/a)$/i.test(locator)
  ) {
    return false;
  }
  return [
    /0x[0-9a-f]{4,}\b/i,
    /[\w\u4e00-\u9fff .()[\]-]+\.(?:c|h|s|asm|exe|dll|dat|txt|tob|gob|nif|kf|frm|myd|myi|sql|log|json|md|png|dds|tga|wav|grs)\b/i,
    /\b(?:opcode|packet|row|hash|sha-?256)\b[^\n]{0,100}(?:0x[0-9a-f]+|\d+|[a-f0-9]{8,})/i,
    /(?:表|行|列|协议|抓包|日志|资源|哈希)[^\n]{0,80}(?:0x[0-9a-f]+|#?\d+|[a-f0-9]{8,})/i,
  ].some((pattern) => pattern.test(locator));
}

const allowedTitle = /^\[(?:RR|RF)(?:-W\d{3}[A-Z]?)?\]|^\[(?:FIX|GAP|DOC|ROADMAP)\](?:\[(?:RR|RF)-\d{2}\])?/i;
if (!allowedTitle.test(title)) {
  errors.push('PR 标题需以 [RR-W###]、[RF-W###]、[FIX]、[GAP]、[DOC] 或 [ROADMAP] 开头。');
}

const isDocsOnly =
  /^\[(?:DOC|ROADMAP)\]/i.test(title) ||
  (labels.has('track:docs') && !labels.has('track:forward') && !labels.has('track:reverse'));

const targetVersionMatch = body.match(
  /目标版本\s*[：:]\s*v?(\d+\.\d+\.\d+)/i,
);
let suppliedChangeIds = [];
if (!targetVersionMatch) {
  errors.push('正文“版本映射”必须写明 `目标版本：vX.Y.Z`。');
} else {
  const targetVersion = targetVersionMatch[1];
  const release = (releaseMap.releases || []).find(
    (entry) => entry.version === targetVersion,
  );
  if (!release) {
    errors.push(`目标版本 ${targetVersion} 不存在于 release-map.json。`);
  } else if (!isDocsOnly) {
    const changeMatch = body.match(
      /变更编号\s*[：:]\s*([Vv]\d{3}-\d{2}(?:\s*[,，/、]\s*[Vv]\d{3}-\d{2})*)/,
    );
    if (!changeMatch) {
      errors.push('功能/修复 PR 必须写明 `变更编号：V###-##`。');
    } else {
      const known = new Set(
        release.changes.map((change) => change.id.toUpperCase()),
      );
      suppliedChangeIds = changeMatch[1]
        .toUpperCase()
        .split(/[,，/、\s]+/)
        .filter(Boolean);
      for (const changeId of suppliedChangeIds) {
        if (!known.has(changeId)) {
          errors.push(
            `变更编号 ${changeId} 未映射到目标版本 ${targetVersion}。`,
          );
        }
      }
    }
  }
}

if (!isDocsOnly && suppliedChangeIds.length > 0) {
  const releaseMapAdded = addedLinesFromDiff(
    readChangedDiff('PR_RELEASE_MAP_DIFF', releaseMapPath),
  );
  const changelogAdded = addedLinesFromDiff(
    readChangedDiff('PR_CHANGELOG_DIFF', changelogPath),
  );
  for (const changeId of suppliedChangeIds) {
    if (!releaseMapAdded.includes(changeId)) {
      errors.push(
        `变更编号 ${changeId} 未在本次 PR 的 ${releaseMapPath} 差异中新增或更新。`,
      );
    }
    if (!changelogAdded.includes(changeId)) {
      errors.push(
        `变更编号 ${changeId} 未在本次 PR 的 ${changelogPath} 差异中新增或更新。`,
      );
    }
  }
}

const closeLink = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#\d+\b/i;
const referenceLink = /\brefs?\s+#\d+\b/i;
if (isDocsOnly) {
  if (!closeLink.test(body) && !referenceLink.test(body)) {
    errors.push('文档/探索 PR 必须关联 Issue：使用 Refs #N 或关闭关键字。');
  }
} else if (!closeLink.test(body)) {
  errors.push('功能 PR 必须使用 Closes/Fixes/Resolves #N 关联并关闭对应 Issue。');
}

if (!isDocsOnly) {
  if (!/(?:RR|RF)-\d{2}/i.test(`${title}\n${body}`)) {
    errors.push('功能 PR 必须在标题或正文关联 RR-xx / RF-xx 节点。');
  }
  for (const heading of [
    '## 版本映射',
    '## 原版依据与差距',
    '## 验证',
    '## 文档与证据',
  ]) {
    if (!body.includes(heading)) {
      errors.push(`功能 PR 正文缺少章节：${heading}`);
    }
  }

  const evidenceSection = sectionContent(body, '## 原版依据与差距');
  const evidenceGrade = sectionField(evidenceSection, '原版证据等级');
  const evidenceLocator = sectionField(evidenceSection, '原版证据定位');
  const comparisonAssertion = sectionField(evidenceSection, '对照断言');
  const remainingDifference = sectionField(evidenceSection, '仍存在的差异');

  if (!labels.has('evidence:A')) {
    errors.push('行为变更 PR 必须带 `evidence:A` 标签。');
  }
  if (!evidenceGrade || !/^A-确认(?:$|[（(\s])/.test(evidenceGrade)) {
    errors.push(
      '`原版依据与差距` 必须填写 `原版证据等级：A-确认`；B/C/D 只能列为未闭合项。',
    );
  }
  if (!hasConcreteEvidenceLocator(evidenceLocator)) {
    errors.push(
      '`原版证据定位` 必须给出函数地址/指令、原版文件路径、表行、协议字节、抓包或带哈希证据，不能空泛描述。',
    );
  }
  if (
    !comparisonAssertion ||
    /^(?:tbd|todo|待补|待定|无|n\/a)$/i.test(comparisonAssertion)
  ) {
    errors.push('`对照断言` 必须写明可执行的原版值/Web 值断言。');
  }
  if (!remainingDifference) {
    errors.push('`仍存在的差异` 必须明确填写，不能留空。');
  }

  const comparisonSection = sectionContent(body, '## 与原版对比');
  for (const field of ['一致', '近似', '未确认']) {
    const value = sectionField(comparisonSection, field);
    if (!value) {
      errors.push(`\`与原版对比\` 必须填写 \`${field}：\`。`);
    }
  }
}

if (![...labels].some((label) => label.startsWith('track:'))) {
  warnings.push('PR 尚未设置 track:* 标签。');
}
if (body.includes('web-replica-temporary') && !body.includes('## 临时规则')) {
  if (isDocsOnly) {
    warnings.push('正文出现 web-replica-temporary，但没有“临时规则”章节。');
  } else {
    errors.push('正文出现 web-replica-temporary，但缺少独立“临时规则”章节。');
  }
}

if (errors.length > 0) {
  console.error('PR contract failed:');
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

for (const warning of warnings) {
  console.log(`::warning::${warning}`);
}
console.log(`PR contract passed: ${title}`);
