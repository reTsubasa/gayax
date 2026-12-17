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
const zoneMapUx = fs.readFileSync(
  path.join(projectRoot, 'public', 'zone-map-ux.js'),
  'utf8',
);

test('右上角展示当前 Zone 主地图卡、Y-down 方向箭头与地区播报', () => {
  assert.doesNotMatch(indexHtml, /minimap-wrap|minimapCanvas|minimap-compass/);
  assert.doesNotMatch(gameApp, /drawMinimap|minimapCanvas|minimapImage/);
  assert.match(indexHtml, /id="zoneMapCard"[\s\S]*?aria-labelledby="zoneMapTitle"/);
  assert.match(indexHtml, /id="zoneMapTitle">当前区域<\/strong>/);
  assert.match(indexHtml, /id="zoneMapCanvas"[\s\S]*?role="img"[\s\S]*?aria-describedby="zoneMapSource"/);
  assert.match(indexHtml, /id="zoneMapSource"[^>]*>区域地图<\/span>/);
  assert.match(indexHtml, /id="zoneMapOpenButton"[\s\S]*?data-drawer="world"/);
  assert.match(indexHtml, /id="zoneMapOpenButton"[\s\S]*?aria-controls="utilityDrawer"[\s\S]*?aria-expanded="false"/);
  assert.match(
    indexHtml,
    /id="zoneAnnouncement"[\s\S]*?role="status"[\s\S]*?aria-live="polite"[\s\S]*?aria-atomic="true"/,
  );
  assert.match(gameApp, /from '\.\/zone-map-ux\.js'/);
  assert.match(gameApp, /resolveZoneMapSource\(world\?\.clientMap \?\? null/);
  assert.match(gameApp, /worldRectToZoneMapCanvasRect\(/);
  assert.match(gameApp, /worldToZoneMapCanvasPoint\(/);
  assert.match(gameApp, /resolveZoneMapArrow\(/);
  assert.match(gameApp, /drawZoneMapFallbackPattern\(/);
  assert.match(gameApp, /区域地图 · 部分为地形绘制/);
  assert.match(gameApp, /resolveZoneMapCanvasLabel\(/);
  assert.match(gameApp, /function announceZoneEntry\(payload/);
  assert.match(gameApp, /resolveZoneEntryAnnouncement\(payload/);
  assert.match(gameApp, /previousKey: state\.lastZoneAnnouncementKey/);
  assert.match(gameApp, /announceZoneEntry\(payload, \{ mode: 'travel' \}\);/);
  assert.match(gameApp, /actor\.isMoving = activeMovement;/);
  assert.match(gameApp, /fallbackRotation: zoneMap\.selfRotation/);
  assert.match(zoneMapUx, /export function resolveZoneMapSource\(/);
  assert.match(zoneMapUx, /export function worldToZoneMapCanvasPoint\(/);
  assert.match(zoneMapUx, /export function resolveZoneMapArrow\(/);
  assert.match(zoneMapUx, /export function resolveZoneEntryAnnouncement\(/);
  assert.match(gameCss, /\.zone-map-card\s*\{/);
  assert.match(gameCss, /#zoneMapCanvas\s*\{/);
  assert.match(gameCss, /\.zone-entry-announcement\s*\{/);
});

test('大厅统一选择角色，提供三国新手村显式选择与 3D 角色舞台', () => {
  assert.match(indexHtml, /<h2>账号登录与创建<\/h2>/);
  assert.match(indexHtml, /<h1 id="characterHeading">选择角色<\/h1>/);
  assert.match(indexHtml, /选择已有角色可查看角色形象、装备与上次下线位置/);
  assert.match(indexHtml, /<select\s+id="characterStarterVillage"/);
  assert.match(indexHtml, /默认选择种族所属国家的新手村/);
  assert.match(indexHtml, /也可选择图本萨、维奥瓦或兰蒂/);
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
  assert.match(gameApp, /上次下线：\$\{world\?\.name \?\? '当前区域'\}/);
  assert.match(gameApp, /继续冒险/);
  assert.match(gameApp, /可从新手村出发探索大陆/);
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

test('到站提示在载入完成后出现且票券使用玩家可读需求文案', () => {
  assert.match(
    gameApp,
    /async function handleTravelArrived\(payload\)[\s\S]*?await startGameSession\(payload\);[\s\S]*?showToast\(/,
  );
  assert.match(gameApp, /路线剩余 \$\{remainingHops\} 跳，下一站 \$\{nextName\}/);
  assert.match(gameApp, /逐站路线还剩 \$\{remainingHops\} 跳/);
  assert.match(gameApp, /ticketTag\.className = 'is-open'/);
  assert.match(gameApp, /ticketTag\.textContent = ticketRequirementLabel\(neighbor\.direction\.ticket\)/);
  assert.match(gameApp, /function ticketRequirementLabel\(ticket\)/);
  assert.match(gameApp, /需票券/);
  assert.doesNotMatch(gameApp, /不扣除|暂不强制|当前可通行/);
  assert.match(gameCss, /\.travel-tags \.is-open\s*\{/);
  assert.doesNotMatch(gameApp, /ticketTag\.className = 'is-derived'/);
});

test('地图与任务共享抽屉时只标记当前活动页，并可切换和关闭目标页', () => {
  assert.match(
    gameApp,
    /function isPanelOpen\(kind\)[\s\S]*?if \(cardId === 'utility'\) return state\.utilityPanelKind === kind;/,
  );
  assert.match(
    gameApp,
    /utilityDrawer\.dataset\.activePanel = state\.utilityPanelKind/,
  );
  assert.match(
    gameApp,
    /function closePanel\(kind\)[\s\S]*?cardId === 'utility'[\s\S]*?state\.utilityPanelKind !== kind/,
  );
  assert.match(
    gameApp,
    /function setPanelOpen\(kind, open\)[\s\S]*?state\.utilityPanelKind = kind/,
  );
  assert.match(gameApp, /const alreadyOpen = isPanelOpen\(kind\);/);
  assert.match(
    gameCss,
    /\.panel-stack\s*\{[\s\S]*?justify-content:\s*safe flex-end;[\s\S]*?overscroll-behavior-x:\s*contain;/,
  );
});
