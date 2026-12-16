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

test('大厅显式区分浏览世界与新角色出生村', () => {
  assert.match(indexHtml, /<h1 id="worldHeading">浏览世界<\/h1>/);
  assert.match(indexHtml, /id="worldBrowseGuide"/);
  assert.match(indexHtml, /领地卡用于浏览世界与已有角色/);
  assert.match(indexHtml, /id="characterSpawnBanner"/);
  assert.match(indexHtml, /id="characterSpawnSummary"/);
  assert.match(indexHtml, /id="characterSpawnPreview"/);
  assert.match(gameApp, /button\.dataset\.startable = String\(Boolean\(world\.starterVillage\)\)/);
  assert.match(gameApp, /可创建出生角色/);
  assert.match(gameApp, /仅浏览已有角色/);
  assert.match(gameApp, /defaultStarterWorld/);
  assert.match(gameApp, /当前正在浏览 \$\{browseWorld\.name\}/);
  assert.match(gameApp, /出生于 \$\{starterVillage\.countryName\}·\$\{starterVillage\.villageName\}/);
  assert.match(gameCss, /\.character-spawn-banner\s*\{/);
  assert.match(gameCss, /\.character-spawn-banner\.is-browsing-other\s*\{/);
  assert.match(gameCss, /\.world-meta span\.world-origin-tag\.is-startable\s*\{/);
  assert.match(gameCss, /\.world-meta span\.world-origin-tag\.is-browse-only\s*\{/);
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
