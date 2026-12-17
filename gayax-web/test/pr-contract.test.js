import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);
const verifierPath = path.join(
  root,
  '.github',
  'scripts',
  'verify-pr-metadata.mjs',
);

function validBody() {
  return [
    'Closes #14',
    '',
    '## 版本映射',
    '',
    '- 目标版本：v0.2.0',
    '- 变更编号：V020-01',
    '',
    '## 原版依据与差距',
    '',
    '- 原版证据等级：A-确认',
    '- 原版证据定位：`gayax-web/output/rea-fall-state/functions/0x40d320.c` 的 `FUN_0040d320`',
    '- 原版规则与执行顺序：仅在预测高度不大于地面时落地并清零垂直速度',
    '- 对照断言：原版 `FUN_0040d320` / Web `jump-physics.js` 同输入返回一致',
    '- 实现前状态：高于起点时被提前判定落地',
    '- 实现后状态：按原版预测高度判断',
    '- 仍存在的差异：无',
    '',
    '## 验证',
    '',
    '- 定向测试：1/1',
    '',
    '## 与原版对比',
    '',
    '- 一致：固定输入结果一致',
    '- 近似：无',
    '- 未确认：无',
    '- 有意差异：无',
    '',
    '## 文档与证据',
    '',
    '- Obsidian 更新：轮次记录',
  ].join('\n');
}

function runVerifier({
  title = '[FIX][RF-05] 按原版函数修复跳跃落地',
  body = validBody(),
  labels = ['track:forward', 'evidence:A'],
} = {}) {
  const directory = mkdtempSync(path.join(tmpdir(), 'gayax-pr-contract-'));
  const eventPath = path.join(directory, 'event.json');
  try {
    writeFileSync(
      eventPath,
      JSON.stringify({
        pull_request: {
          title,
          body,
          labels: labels.map((name) => ({ name })),
          base: { sha: 'fixture-base' },
        },
      }),
      'utf8',
    );
    return spawnSync(process.execPath, [verifierPath], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_EVENT_PATH: eventPath,
        PR_RELEASE_MAP_DIFF: '+V020-01',
        PR_CHANGELOG_DIFF: '+**V020-01**',
      },
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('PR contract accepts a behavior fix backed by A-grade evidence', () => {
  const result = runVerifier();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /PR contract passed/);
});

test('PR contract rejects behavior fixes without the evidence:A label', () => {
  const result = runVerifier({ labels: ['track:forward'] });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /evidence:A/);
});

test('PR contract rejects B-grade inference as an implementation basis', () => {
  const body = validBody().replace(
    '- 原版证据等级：A-确认',
    '- 原版证据等级：B-推断',
  );
  const result = runVerifier({ body });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /原版证据等级.*A-确认/);
});

test('PR contract rejects vague evidence locators', () => {
  const body = validBody().replace(
    /- 原版证据定位：.*/,
    '- 原版证据定位：参考原版代码逻辑',
  );
  const result = runVerifier({ body });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /原版证据定位/);
});

test('PR contract requires an explicit temporary-rule section', () => {
  const body = validBody().replace(
    '- 仍存在的差异：无',
    '- 仍存在的差异：保留 web-replica-temporary 回退',
  );
  const result = runVerifier({ body });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /临时规则/);
});

test('PR contract keeps roadmap governance changes out of behavior evidence gate', () => {
  const result = runVerifier({
    title: '[ROADMAP][RF-15] 强化证据门禁',
    body: validBody().replace('Closes #14', 'Refs #2'),
    labels: ['track:docs', 'kind:roadmap'],
  });
  assert.equal(result.status, 0, result.stderr);
});
