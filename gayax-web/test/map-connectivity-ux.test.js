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

test('大厅统一选择角色，提供三国新手村显式选择与真实 3D 舞台', () => {
  assert.match(indexHtml, /<h2>账号登录与创建<\/h2>/);
  assert.match(indexHtml, /<h1 id="characterHeading">选择角色<\/h1>/);
  assert.match(indexHtml, /选择已有角色会展示真实 3D 模型、装备与上次下线位置/);
  assert.match(indexHtml, /<select\s+id="characterStarterVillage"/);
  assert.match(indexHtml, /默认推荐种族所属国家的新手村/);
  assert.match(indexHtml, /可显式选择图本萨、维奥瓦或兰蒂/);
  assert.match(indexHtml, /id="lobbyStageCanvas"/);
  assert.match(indexHtml, /id="characterPreviewCanvas"/);
  assert.match(indexHtml, /id="lobbyStageEnter"/);
  assert.doesNotMatch(indexHtml, /id="worldList"/);
  assert.doesNotMatch(indexHtml, /<output id="characterStarterVillage"/);
  assert.doesNotMatch(gameApp, /function renderWorlds\(/);
  assert.doesNotMatch(gameApp, /function populateStarterVillages\(/);
  assert.doesNotMatch(gameApp, /\.filter\(\(character\) => character\.worldId === state\.selectedWorldId\)/);
  assert.match(gameApp, /import \{ createCharacterStage \} from '\.\/character-stage\.js'/);
  assert.match(gameApp, /function activateSelectedLobbyCharacter\(\)/);
  assert.match(gameApp, /function renderStarterVillageOptions\(/);
  assert.match(gameApp, /function updateCharacterPreviewStage\(/);
  assert.match(gameApp, /function starterVillageForRace\(race\)/);
  assert.match(gameApp, /return race\.starterVillage/);
  assert.match(gameApp, /上次下线：\$\{world\?\.name \?\? `Zone \$\{character\.worldId\}`\}/);
  assert.match(gameApp, /继续冒险/);
  assert.match(gameApp, /仅开放三国新手村，其他地图经由世界内传送抵达/);
  assert.match(gameApp, /starterVillageId: selectedStarterVillage\(\)\?\.id/);
  const characterSubmit = gameApp.slice(
    gameApp.indexOf("$('#characterForm').addEventListener('submit'"),
    gameApp.indexOf('async function enterWorld('),
  );
  const requestBody = characterSubmit.slice(
    characterSubmit.indexOf("api('/api/characters'"),
    characterSubmit.indexOf('    });'),
  );
  assert.match(requestBody, /starterVillageId: selectedStarterVillage\(\)\?\.id/);
  assert.doesNotMatch(requestBody, /worldId/);
  assert.match(gameCss, /\.character-origin-field\s*\{/);
  assert.match(gameCss, /\.lobby-stage-frame\s*\{/);
  assert.match(gameCss, /\.character-preview-stage\s*\{/);
  assert.match(gameCss, /\.character-card-select\s*\{/);
  assert.match(gameCss, /\.character-identity \.character-location\s*\{/);
});

test('地图抽屉提供首屏远程入口、可见路线焦点与持久续传提示', () => {
  assert.match(indexHtml, /id="travelRouteResume"/);
  assert.match(indexHtml, /id="travelRouteResumeHops"/);
  assert.match(indexHtml, /打开地图继续 →/);
  assert.match(gameApp, /dataset\.jumpTravelNetwork = 'true'/);
  assert.match(gameApp, /规划远程路线 ↓/);
  assert.match(gameApp, /currentSection\.append\(createTravelNetworkEntry\(overview\)\);/);
  assert.match(
    gameApp,
    /const routeSection = createTravelRouteSection\([\s\S]*?if \(routeSection\) body\.append\(routeSection\);[\s\S]*?const neighborSection = document\.createElement\('section'\);/,
  );
  assert.match(gameApp, /function revealTravelNetworkSection\(\)/);
  assert.match(gameApp, /function revealTravelRoutePlanner\(\{ focus = true \} = \{\}\)/);
  assert.match(gameApp, /scrollDrawerElementIntoView\(body, planner\);/);
  assert.match(gameApp, /dataset\.scrollTop|body\.scrollTop = 0;/);
  assert.match(gameApp, /function updateTravelRouteResume\(\)/);
  assert.match(gameApp, /route\.hopCount/);
  assert.match(gameApp, /打开地图继续/);
  assert.match(gameApp, /mapButton\.dataset\.routeBadge = String\(remainingHops\)/);
  assert.match(gameCss, /\.travel-network-entry\s*\{/);
  assert.match(gameCss, /\.travel-route-resume\s*\{/);
  assert.match(gameCss, /\.dock-actions button\.has-route-badge::after\s*\{/);
});

test('到站提示在载入完成后出现且票券明确显示当前可通行', () => {
  assert.match(
    gameApp,
    /async function handleTravelArrived\(payload\)[\s\S]*?await startGameSession\(payload\);[\s\S]*?showToast\(/,
  );
  assert.match(gameApp, /路线剩余 \$\{remainingHops\} 跳，下一站 \$\{nextName\}/);
  assert.match(gameApp, /逐站路线还剩 \$\{remainingHops\} 跳/);
  assert.match(gameApp, /ticketTag\.className = 'is-open'/);
  assert.match(gameApp, /当前可通行 · 票券 \$\{neighbor\.direction\.ticket\.needItemId\} 不扣除/);
  assert.match(gameApp, /当前可通行且 Web 暂不强制或扣除票券/);
  assert.match(gameApp, /当前无需票券即可通行且不扣除票券/);
  assert.match(gameCss, /\.travel-tags \.is-open\s*\{/);
  assert.doesNotMatch(gameApp, /ticketTag\.className = 'is-derived'/);
});
