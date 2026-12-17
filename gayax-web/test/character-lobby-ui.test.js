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
  assert.match(gameApp, /state\.characterOptionsPromise/);
  assert.match(gameApp, /showView\('create'\)/);
  assert.match(gameApp, /dialog\.showModal\(\)/);
  assert.match(gameApp, /method: 'DELETE'/);
  assert.match(gameApp, /errorBox\.hidden = false/);
  assert.match(gameApp, /showView\('lobby'\);[\s\S]*?renderCharacters\(\);/);
  assert.match(gameCss, /\.character-create-shell\s*\{/);
  assert.match(gameCss, /\.character-card-actions\s*\{/);
  assert.match(gameCss, /\.delete-character-button\s*\{/);
  assert.match(gameCss, /\.character-delete-dialog\s*\{/);
  assert.match(gameCss, /\.character-delete-error\s*\{/);
});
