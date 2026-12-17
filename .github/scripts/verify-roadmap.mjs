import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..');
const errors = [];

const frontDoorDocs = [
  'README.md',
  'CONTRIBUTING.md',
  '.github/PULL_REQUEST_TEMPLATE.md',
  'Gayax逆向知识库/README.md',
  'Gayax逆向知识库/01-链路总表.md',
  'Gayax逆向知识库/02-系统与协议.md',
  'Gayax逆向知识库/03-证据台账.md',
  'Gayax逆向知识库/04-同类游戏研发蓝图.md',
  'Gayax逆向知识库/05-后续分析任务.md',
  'Gayax逆向知识库/07-Web重制项目.md',
  'Gayax逆向知识库/08-原版全量实现路线图.md',
  'Gayax逆向知识库/09-正向复刻对照与迭代计划.md',
  'Gayax逆向知识库/10-双轨任务清单与当前对齐.md',
  'Gayax逆向知识库/11-GitHub协作与自动化规范.md',
  'Gayax逆向知识库/12-证据优先修复门禁.md',
  'Gayax逆向知识库/13-逆向80%攻坚计划.md',
  'Gayax逆向知识库/14-逆向进度记分卡.md',
];

function read(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8').replace(/\r\n?/g, '\n');
}

function stripCodeBlocks(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`\n]*`/g, '');
}

function verifyLinks(relativePath) {
  const markdown = stripCodeBlocks(read(relativePath));
  const linkPattern = /!?\[[^\]]*\]\(([^)]+)\)/g;
  let match;

  while ((match = linkPattern.exec(markdown)) !== null) {
    const rawTarget = match[1].trim().replace(/^<|>$/g, '');
    if (!rawTarget || rawTarget.startsWith('#') || /^(?:https?:|mailto:|codex:)/i.test(rawTarget)) {
      continue;
    }

    const withoutFragment = rawTarget.split('#')[0].split('?')[0];
    if (!withoutFragment) {
      continue;
    }

    let decodedTarget = withoutFragment;
    try {
      decodedTarget = decodeURIComponent(withoutFragment);
    } catch {
      errors.push(`${relativePath}: invalid URL-encoded link target: ${rawTarget}`);
      continue;
    }

    const targetPath = path.resolve(path.dirname(path.join(root, relativePath)), decodedTarget);
    if (!existsSync(targetPath)) {
      errors.push(`${relativePath}: broken relative link: ${rawTarget}`);
    }
  }
}

for (const relativePath of frontDoorDocs) {
  const absolutePath = path.join(root, relativePath);
  if (!existsSync(absolutePath)) {
    errors.push(`missing required document: ${relativePath}`);
    continue;
  }
  verifyLinks(relativePath);
}

const canonicalDocs = [
  'Gayax逆向知识库/08-原版全量实现路线图.md',
  'Gayax逆向知识库/09-正向复刻对照与迭代计划.md',
  'Gayax逆向知识库/10-双轨任务清单与当前对齐.md',
];

for (const relativePath of canonicalDocs) {
  const text = read(relativePath);
  for (let index = 1; index <= 16; index += 1) {
    const id = String(index).padStart(2, '0');
    for (const prefix of ['RR', 'RF']) {
      const token = `${prefix}-${id}`;
      if (!new RegExp(`\\b${token}\\b`).test(text)) {
        errors.push(`${relativePath}: missing canonical node ${token}`);
      }
    }
  }
}

const roadmap08 = read(canonicalDocs[0]);
const plan09 = read(canonicalDocs[1]);
const tasklist10 = read(canonicalDocs[2]);
const github11 = read('Gayax逆向知识库/11-GitHub协作与自动化规范.md');

for (const [name, text] of [['08', roadmap08], ['09', plan09], ['10', tasklist10]]) {
  if (!text.includes('551 tests / 550 pass / 1 fail')) {
    errors.push(`${name}: missing current saved full-test baseline 551/550/1`);
  }
  if (!text.includes('87.13') || !text.includes('81.23') || !text.includes('droppedSteps=44')) {
    errors.push(`${name}: missing current failed performance-report evidence`);
  }
}

if (!tasklist10.includes('```mermaid\ngantt') || !tasklist10.includes('flowchart LR')) {
  errors.push('10: missing Mermaid dependency graph or Gantt chart');
}

const checkboxCount = (tasklist10.match(/^- \[[ xX]\]/gm) || []).length;
if (checkboxCount < 32) {
  errors.push(`10: expected at least 32 task checkboxes, found ${checkboxCount}`);
}

for (const keyword of ['Issues', 'PR', 'Projects', 'Actions']) {
  if (!github11.includes(keyword)) {
    errors.push(`11: missing GitHub workflow topic ${keyword}`);
  }
}

const labels = JSON.parse(read('.github/labels.json'));
const labelNames = new Set(labels.map((label) => label.name));
for (const required of [
  'track:reverse',
  'track:forward',
  'priority:P0',
  'kind:round',
  'kind:gap',
  'needs:triage',
]) {
  if (!labelNames.has(required)) {
    errors.push(`.github/labels.json: missing required label ${required}`);
  }
}

const milestones = JSON.parse(read('.github/milestones.json'));
if (milestones.length !== 6 || milestones.some((item) => !/^G[0-5] · /.test(item.title))) {
  errors.push('.github/milestones.json: expected six G0–G5 milestones');
}

const coreTests = read('.github/scripts/core-tests.txt')
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'));
if (coreTests.length === 0) {
  errors.push('.github/scripts/core-tests.txt: no core tests configured');
}
for (const testFile of coreTests) {
  const fullPath = path.join(root, 'gayax-web', testFile);
  if (!existsSync(fullPath) || !statSync(fullPath).isFile()) {
    errors.push(`.github/scripts/core-tests.txt: missing ${testFile}`);
  }
}

if (errors.length > 0) {
  console.error('Roadmap verification failed:');
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(`Roadmap verification passed: ${frontDoorDocs.length} front-door docs, 16 RR/RF nodes, ${checkboxCount} task checkboxes, ${coreTests.length} core tests.`);
