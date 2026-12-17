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

const allowedTitle = /^\[(?:RR|RF)(?:-W\d{3}[A-Z]?)?\]|^\[(?:FIX|GAP|DOC|ROADMAP)\](?:\[(?:RR|RF)-\d{2}\])?/i;
if (!allowedTitle.test(title)) {
  errors.push('PR 标题需以 [RR-W###]、[RF-W###]、[FIX]、[GAP]、[DOC] 或 [ROADMAP] 开头。');
}

const isDocsOnly =
  /^\[(?:DOC|ROADMAP)\]/i.test(title) ||
  (labels.has('track:docs') && !labels.has('track:forward') && !labels.has('track:reverse'));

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
  for (const heading of ['## 原版依据与差距', '## 验证', '## 文档与证据']) {
    if (!body.includes(heading)) {
      errors.push(`功能 PR 正文缺少章节：${heading}`);
    }
  }
}

if (![...labels].some((label) => label.startsWith('track:'))) {
  warnings.push('PR 尚未设置 track:* 标签。');
}
if (body.includes('web-replica-temporary') && !body.includes('## 临时规则')) {
  warnings.push('正文出现 web-replica-temporary，但没有“临时规则”章节。');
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
