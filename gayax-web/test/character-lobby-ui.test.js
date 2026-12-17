import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const indexHtml = fs.readFileSync(
  path.join(projectRoot, 'public', 'index.html'),
  'utf8',
);
const gameApp = fs.readFileSync(
  path.join(projectRoot, 'public', 'game-app.js'),
  'utf8',
);
const gameCss = fs.readFileSync(
  path.join(projectRoot, 'public', 'game.css'),
  'utf8',
);

test('角色选择与创建位于独立页面，并提供删除确认入口', () => {
  const lobbyStart = indexHtml.indexOf('<main id="lobbyView"');
  const createStart = indexHtml.indexOf('<main id="characterCreateView"');
  const gameStart = indexHtml.indexOf('<main id="gameView"');
  assert.ok(lobbyStart >= 0);
  assert.ok(createStart > lobbyStart);
  assert.ok(gameStart > createStart);

  const lobbyMarkup = indexHtml.slice(lobbyStart, createStart);
  const createMarkup = indexHtml.slice(createStart, gameStart);
  assert.doesNotMatch(lobbyMarkup, /id="characterForm"/);
  assert.match(lobbyMarkup, /id="openCharacterCreate"/);
  assert.match(lobbyMarkup, /id="appVersion"[\s\S]*?hidden/);
  assert.match(lobbyMarkup, /角色可在此删除/);
  assert.match(createMarkup, /id="characterForm"/);
  assert.match(createMarkup, /id="characterCreateBack"/);
  assert.match(createMarkup, /id="characterPreviewCanvas"/);
  assert.match(indexHtml, /id="deleteCharacterDialog"/);
  assert.match(indexHtml, /id="confirmDeleteCharacter"/);
  assert.match(indexHtml, /id="deleteCharacterError"[\s\S]*?role="alert"/);
  assert.match(indexHtml, /装备、背包、任务、技能、聊天记录与入场票据/);

  assert.match(gameApp, /create:\s*\$\('#characterCreateView'\)/);
  assert.match(gameApp, /api\('\/api\/character-options'\)/);
  assert.match(gameApp, /api\('\/api\/version',\s*\{\s*auth:\s*false\s*\}\)/);
  assert.match(gameApp, /element\.hidden = true;/);
  assert.match(gameApp, /element\.textContent = `v\$\{version\}`;/);
  assert.match(gameApp, /state\.characterOptionsPromise/);
  assert.match(gameApp, /showView\('create'\)/);
  assert.match(gameApp, /dialog\.showModal\(\)/);
  assert.match(gameApp, /method: 'DELETE'/);
  assert.match(gameApp, /errorBox\.hidden = false/);
  assert.match(gameApp, /showView\('lobby'\);[\s\S]*?renderCharacters\(\);/);
  assert.match(gameCss, /\.character-create-shell\s*\{/);
  assert.match(gameCss, /#lobbyView\s*\{[\s\S]*?padding-bottom:\s*var\(--app-version-space\)/);
  assert.match(gameCss, /\.app-version\s*\{[\s\S]*?pointer-events:\s*none/);
  assert.match(gameCss, /\.character-card-actions\s*\{/);
  assert.match(gameCss, /\.delete-character-button\s*\{/);
  assert.match(gameCss, /\.character-delete-dialog\s*\{/);
  assert.match(gameCss, /\.character-delete-error\s*\{/);
});

test('聊天输入法组合态不会触发提交或全局快捷键', () => {
  assert.match(gameApp, /chatComposing:\s*false/);
  assert.match(
    gameApp,
    /\$\('#chatInput'\)\.addEventListener\('compositionstart',[\s\S]*?state\.chatComposing = true/,
  );
  assert.match(
    gameApp,
    /\$\('#chatInput'\)\.addEventListener\('compositionend',[\s\S]*?state\.chatComposing = false/,
  );
  assert.match(
    gameApp,
    /\$\('#chatForm'\)\.addEventListener\('submit',[\s\S]*?event\.preventDefault\(\);[\s\S]*?if \(state\.chatComposing\) return;/,
  );
  assert.match(
    gameApp,
    /window\.addEventListener\('keydown',[\s\S]*?state\.chatComposing \|\| isComposingKeyboardEvent\(event\)/,
  );
  assert.match(
    gameApp,
    /resolveKeyboardCommand\(event,\s*\{[\s\S]*?composing:\s*state\.chatComposing,[\s\S]*?interactiveTarget:\s*isInteractiveKeyboardTarget\(event\.target\)/,
  );
});

test('Space 快捷键进入独立跳跃输入并使用独立序号', () => {
  assert.match(indexHtml, /<kbd>Space<\/kbd>\s*跳跃/);
  assert.doesNotMatch(indexHtml, /<kbd>Space<\/kbd>\s*普通攻击/);
  assert.doesNotMatch(indexHtml, /按 1 \/ Space/);

  assert.match(gameApp, /jumpSeq:\s*0/);
  assert.match(gameApp, /state\.jumpSeq = 0;/);
  assert.match(
    gameApp,
    /function sendJumpInput\(\)[\s\S]*?!state\.gameActive[\s\S]*?state\.menuOpen[\s\S]*?state\.dead[\s\S]*?state\.npcDialog[\s\S]*?sendEnvelope\('input\.jump', \{ seq \}\)[\s\S]*?state\.jumpSeq = seq;/,
  );
  assert.match(
    gameApp,
    /if \(command\.type === 'jump'\)[\s\S]*?event\.preventDefault\(\);[\s\S]*?sendJumpInput\(\);/,
  );
  assert.doesNotMatch(gameApp, /command\.type === 'basic-attack'/);
  assert.doesNotMatch(gameApp, /1\s*\/\s*Space|Space\s*(普通攻击|攻击)/);
});
