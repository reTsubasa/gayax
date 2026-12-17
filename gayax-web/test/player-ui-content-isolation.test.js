import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { WORLDS } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const gameApp = fs.readFileSync(
  path.join(projectRoot, 'public', 'game-app.js'),
  'utf8',
);
const gameHtml = fs.readFileSync(
  path.join(projectRoot, 'public', 'index.html'),
  'utf8',
);
const itemCardScript = fs.readFileSync(
  path.join(projectRoot, 'public', 'item-card.js'),
  'utf8',
);
const worldRenderer = fs.readFileSync(
  path.join(projectRoot, 'public', 'world-renderer.js'),
  'utf8',
);
const characterStage = fs.readFileSync(
  path.join(projectRoot, 'public', 'character-stage.js'),
  'utf8',
);
const workbenchApp = fs.readFileSync(
  path.join(projectRoot, 'public', 'app.js'),
  'utf8',
);
const workbenchHtml = fs.readFileSync(
  path.join(projectRoot, 'public', 'workbench.html'),
  'utf8',
);

test('玩家客户端不渲染逆向证据、临时规则与原版操作说明', () => {
  assert.doesNotMatch(
    gameApp,
    /原版|证据与边界|反汇编已恢复|Merchant 容量|当前按 Item\.cost|QuesterID|NPCSay|NPCSpawn|GetPlayerSplitZone|IChar|skill_def|真实 3D|真实装备|真实角色|真实高程|旧版档案|服务端|服务器|客户端|装备网格|地形切片|映射暂不可用|Mob #|Item #|errorBody\?\.error\?\.message/,
  );
  assert.doesNotMatch(
    gameApp,
    /quest\.evidenceNote|shop\.ruleNote|shop\.sellRuleNote|edge\?\.evidence|currentNode\.description|neighbor\.description|world\.tagline/,
  );
  assert.doesNotMatch(
    gameHtml,
    /原版|真实 3D|真实高程|真实地形|地形回退|ZoningPoint|世界 \+Y 向下|\+Y ↓|旧版|客户端凭据|证据与边界|服务器|地形切片/,
  );
  assert.doesNotMatch(
    itemCardScript,
    /Item #|原表数量|物品 #/,
  );
  assert.doesNotMatch(
    worldRenderer,
    /原版|证据与边界|IChar|skill_def|服务端|服务器|客户端|装备网格|真实地形|真实高程|旧版档案|地形切片|Mob #|Item #|原表数量|临时放行|Web 临时/,
  );
  assert.doesNotMatch(
    characterStage,
    /原版|证据与边界|IChar|skill_def|服务端|服务器|客户端|装备网格|真实地形|真实高程|旧版档案|地形切片|Mob #|Item #|原表数量|临时放行|Web 临时/,
  );
});

test('玩家可见接口错误不暴露逆向与内部开发术语', () => {
  const serverSource = fs.readFileSync(
    path.join(projectRoot, 'src', 'server.js'),
    'utf8',
  );
  assert.doesNotMatch(
    serverSource,
    /新角色出生坐标由服务端|客户端地图资源不存在|客户端地表细节资源不存在|装备网格 texture|尚未导入真实地形|服务器不存在|服务器内部错误|地形切片坐标无效|地形切片超出区域边界/,
  );
});

test('区域场景解码异常在进入玩家错误页前转换为自然文案', () => {
  assert.match(
    worldRenderer,
    /catch \(error\) \{\s*throw new Error\(\s*'区域场景数据异常，请稍后重试',\s*\{ cause: error \},\s*\);\s*\}/s,
  );
});

test('工作台使用中性资料文案，内部元数据仍保留在后端', () => {
  assert.match(workbenchHtml, /NPC、商店与任务资料/);
  assert.match(workbenchApp, /商店 21 货架/);
  assert.match(workbenchApp, /location\.assign\('\/'\)/);
  assert.doesNotMatch(workbenchHtml, /id="gameView"|id="gameCanvas"/);
  assert.doesNotMatch(workbenchApp, /description\.textContent = world\.tagline/);
  for (const source of [workbenchHtml, workbenchApp]) {
    assert.doesNotMatch(
      source,
      /原版|证据与边界|临时规则|反汇编|web-replica-temporary|服务端|服务器|客户端|未闭合|尚未恢复|不伪造|未猜测|\bORIGINAL\b|\bCLIENT\b|\bEVIDENCE\b|\bBOUNDARY\b|\bTEMPORARY\b|\bREPLICA\b/,
    );
  }
  for (const world of WORLDS.values()) {
    assert.doesNotMatch(
      world.playerTagline,
      /原版|Zone|证据|临时|服务端|坐标域/,
    );
    assert.match(world.tagline, /原版 Zone/);
  }
});
