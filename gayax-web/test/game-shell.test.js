import assert from 'node:assert/strict';
import test from 'node:test';

import { createApplication } from '../src/server.js';

async function register(baseUrl) {
  const response = await fetch(`${baseUrl}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'shell_tester',
      displayName: '界面测试',
      password: 'test-password-123',
    }),
  });
  assert.equal(response.status, 201);
  return (await response.json()).token;
}

test('游戏入口与数据工作台分离，世界摘要携带真实地形就绪状态', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const gameResponse = await fetch(baseUrl);
    assert.equal(gameResponse.status, 200);
    const gameHtml = await gameResponse.text();
    assert.match(gameHtml, /Gayax Online/);
    assert.match(gameHtml, /id="gameCanvas"/);
    assert.match(gameHtml, /id="characterRace"/);
    assert.match(gameHtml, /id="characterClass"/);
    assert.match(gameHtml, /id="characterAllocation"/);
    assert.match(gameHtml, /id="characterStarterVillage"/);
    assert.match(gameHtml, /id="lobbyStageCanvas"/);
    assert.match(gameHtml, /id="characterPreviewCanvas"/);
    assert.match(gameHtml, /id="characterCreateView"/);
    assert.match(gameHtml, /id="openCharacterCreate"/);
    assert.match(gameHtml, /id="characterCreateBack"/);
    assert.match(gameHtml, /id="deleteCharacterDialog"/);
    assert.match(gameHtml, /id="lobbyStageEnter"/);
    assert.match(gameHtml, /id="hudMpText"/);
    assert.match(gameHtml, /id="hudSpText"/);
    assert.match(gameHtml, /id="playerDamageFlash"/);
    assert.match(gameHtml, /id="playerDamageNumber"/);
    assert.match(
      gameHtml,
      /id="combatFxLayer"[^>]*aria-hidden="true"[^>]*data-float-capacity="24"[^>]*data-vfx-capacity="16"/,
    );
    assert.match(gameHtml, /id="portalLabelLayer"/);
    assert.match(gameHtml, /id="portalPrompt"/);
    assert.match(gameHtml, /id="portalTravelButton"/);
    assert.match(gameHtml, /原版区域衔接/);
    assert.match(gameHtml, /走入触发区自动换图/);
    assert.match(gameHtml, /id="deathOverlay"/);
    assert.match(gameHtml, /id="deathOverlayCard"[\s\S]*?role="dialog"/);
    assert.match(gameHtml, /id="deathCause"/);
    assert.match(gameHtml, /id="deathCountdown"/);
    assert.match(gameHtml, /id="deathRespawnButton"/);
    assert.match(gameHtml, /灵魂正在返回当前地图的安全复活点/);
    assert.match(gameHtml, /自动将你送回当前地图的安全复活点/);
    assert.doesNotMatch(gameHtml, /最近的新手村|返回安全的新手村/);
    assert.match(gameHtml, /\/game\.css/);
    assert.match(gameHtml, /\/game-app\.js/);
    assert.doesNotMatch(gameHtml, /原版系统资料库/);

    const workbenchResponse = await fetch(`${baseUrl}/workbench`);
    assert.equal(workbenchResponse.status, 200);
    const workbenchHtml = await workbenchResponse.text();
    assert.match(workbenchHtml, /原版数据工作台/);
    assert.match(workbenchHtml, /原版系统资料库/);
    assert.match(workbenchHtml, /NPC \/ 商店 \/ 任务证据归档/);
    assert.match(workbenchHtml, /id="npcEconomyOverview"/);
    assert.match(workbenchHtml, /id="npcEconomyPanel"/);
    assert.match(workbenchHtml, /原版角色与怪物模型贴图动画/);
    assert.match(workbenchHtml, /id="characterStarterVillage"/);
    assert.match(workbenchHtml, /主客户端与工作台均按种族所属国家自动映射 CreateLocID 1\/3\/5/);
    assert.match(workbenchHtml, /id="characterAssetsGallery"/);
    assert.match(workbenchHtml, /原版装备外观与换装协议/);
    assert.match(workbenchHtml, /id="appearanceAssetsOverview"/);
    assert.match(workbenchHtml, /id="appearanceAssetsProtocol"/);
    assert.match(workbenchHtml, /id="appearanceAssetsGallery"/);
    assert.match(workbenchHtml, /id="appearanceAssetsTableBody"/);
    assert.match(
      workbenchHtml,
      /E39 的 MET 范围缩放、10 点初始仇恨、60 tick 衰减与 LinkMob 求援已接入运行时，逃跑\/职业施法、怪物技能与动态阻挡尚未恢复/,
    );
    assert.doesNotMatch(workbenchHtml, /尚未接入血量、AI、战斗、动态阻挡与原外观模型/);
    assert.doesNotMatch(workbenchHtml, /主动 AI、怪物技能与动态阻挡尚未接入/);
    assert.match(workbenchHtml, /\/app\.js/);
    assert.match(workbenchHtml, /href="\/"/);
    const workbenchScript = await (await fetch(`${baseUrl}/app.js`)).text();
    assert.match(workbenchScript, /function renderCharacterAssets/);
    assert.match(workbenchScript, /character-assets\/manifest/);
    assert.match(workbenchScript, /KF 关键帧解码/);
    assert.match(workbenchScript, /骨骼蒙皮归档/);
    assert.match(workbenchScript, /WebGL2 中采样骨骼调色板/);
    assert.match(workbenchScript, /function getWorkbenchStarterVillages/);
    assert.match(workbenchScript, /function syncWorkbenchStarterVillage/);
    assert.match(workbenchScript, /item\.realmId === race\.realmId/);
    assert.match(workbenchScript, /starterVillageId: starterVillage\.id/);
    assert.doesNotMatch(
      workbenchScript,
      /当前仍为静态绑定姿态，蒙皮与 KF 动画尚未接入|当前为静态绑定姿态网格与贴图，蒙皮和 KF 动画尚未接入/,
    );
    assert.match(workbenchScript, /function renderNpcEconomyArchive/);
    assert.match(workbenchScript, /Merchant 21 · 原版 Goods 货架/);
    assert.match(workbenchScript, /NPCSay 原文归档/);
    assert.match(workbenchScript, /NewQuest \/ NewQuestStep 证据与临时任务/);
    assert.match(workbenchScript, /QuesterID 1–10/);
    assert.match(workbenchScript, /web-replica-temporary/);
    assert.match(
      workbenchScript,
      /E39 的 MET 范围缩放、10 点初始仇恨、60 tick 衰减与 LinkMob 求援已接入运行时，逃跑\/职业施法、怪物技能与动态阻挡尚未恢复/,
    );
    assert.match(workbenchScript, /PatrolNode \$\{summary\.patrol\.counts\.paths\} 路径/);
    assert.match(workbenchScript, /巡逻刷点 \$\{summary\.patrol\.references\.matchedSpawnGroups\}/);
    assert.match(workbenchScript, /map\.patrolPaths/);
    assert.match(workbenchScript, /map\.patrolNodes/);
    assert.match(workbenchScript, /function renderZoneArchiveSection/);
    assert.match(workbenchScript, /全部 \$\{total\} 个客户端 Zone 档案/);
    assert.match(workbenchScript, /100–104→199/);
    assert.match(workbenchScript, /旧版拆分并入/);
    assert.match(workbenchScript, /仅服务端市场/);
    assert.match(workbenchScript, /客户端名称占位/);
    assert.match(workbenchScript, /当前刷点 0/);
    assert.match(workbenchScript, /zone-archive-table/);
    assert.doesNotMatch(
      workbenchScript,
      /其余 32 条客户端 Zone 元数据尚未独立运行/,
    );
    assert.doesNotMatch(
      workbenchScript,
      /主动 AI、怪物技能与动态阻挡尚未恢复|主动 AI 与原版精确战斗公式未确认/,
    );
    assert.doesNotMatch(
      workbenchScript,
      /当前 Web 角色仍使用开发默认值|装备属性叠加与战斗结算尚未接入|没有接入角色升级结算|派生资源未接入升级结算/,
    );
    assert.match(workbenchScript, /CharBaseStatus 八行/);
    assert.match(workbenchScript, /CreateLocID 1\/3\/5/);
    assert.match(workbenchScript, /function renderAppearanceAssets/);
    assert.match(workbenchScript, /appearance-assets\/manifest/);
    assert.match(
      workbenchScript,
      /summary\.itemNifs \?\? 0\} NIF \/ \$\{summary\.textures \?\? 0\} PNG/,
    );
    assert.match(workbenchScript, /entry\.code/);
    assert.match(workbenchScript, /webIntegration\.unresolved/);
    assert.match(workbenchScript, /baseLookcodePresets/);
    assert.match(workbenchScript, /basePresetArchive\.recordCount/);
    assert.match(workbenchScript, /runtimeApplied=/);
    assert.match(workbenchScript, /web-replica-temporary/);
    assert.match(workbenchScript, /runtime\.evidenceNote/);
    assert.match(workbenchScript, /被动技巧 · 仅学习记录，属性公式未猜测/);
    const workbenchCss = await (await fetch(`${baseUrl}/styles.css`)).text();
    assert.match(workbenchCss, /\.npc-economy-grid/);
    assert.match(workbenchCss, /\.npc-economy-table-wrap/);
    assert.match(workbenchCss, /\.appearance-assets-protocol-grid/);
    assert.match(workbenchCss, /\.appearance-assets-table/);
    assert.match(workbenchCss, /\.appearance-status-list/);
    assert.match(workbenchCss, /\.zone-archive-section/);
    assert.match(workbenchCss, /\.zone-archive-summary/);
    assert.match(workbenchCss, /\.zone-archive-table-wrap/);
    assert.match(workbenchCss, /\.zone-archive-table\s*\{/);
    assert.match(workbenchCss, /\.zone-archive-status/);
    assert.match(workbenchCss, /\.zone-resource-tag/);
    const gameScript = await (await fetch(`${baseUrl}/game-app.js`)).text();
    const combatFeedbackScript = await (
      await fetch(`${baseUrl}/combat-feedback.js`)
    ).text();
    const stageScript = await (await fetch(`${baseUrl}/character-stage.js`)).text();
    const skillUiScript = await (await fetch(`${baseUrl}/skill-ui.js`)).text();
    const rendererScript = await (await fetch(`${baseUrl}/world-renderer.js`)).text();
    assert.match(skillUiScript, /export function resolveSkillPresentation/);
    assert.match(combatFeedbackScript, /export function buildCombatFeedback\(/);
    assert.match(combatFeedbackScript, /export function createCombatFeedbackRuntime\(/);
    assert.match(combatFeedbackScript, /web-replica-temporary/);
    assert.match(combatFeedbackScript, /MAGIC_GRS_NOT_RUNTIME_INTEGRATED/);
    assert.match(stageScript, /export function createCharacterStage/);
    assert.match(stageScript, /portraitCameraForViewport/);
    assert.match(skillUiScript, /export function selectActionBarSkills/);
    assert.match(skillUiScript, /castLabel: null/);
    assert.match(rendererScript, /export function fillActorPaletteData\(/);
    assert.match(rendererScript, /export function buildPortalGeometry\(/);
    assert.match(rendererScript, /function drawPortals\(/);
    assert.match(rendererScript, /pose\.worldMatrices,/);
    assert.match(rendererScript, /animationErrors: \{\},/);
    assert.doesNotMatch(
      rendererScript,
      /computePrimitivePalette\(\s*prepared,\s*pose,/,
    );
    assert.match(gameScript, /function isLegacyCharacter/);
    assert.match(gameScript, /from '\.\/combat-feedback\.js'/);
    assert.match(gameScript, /const feedback = buildCombatFeedback\(payload/);
    assert.match(gameScript, /if \(feedback\) combatFeedback\.play\(feedback\);/);
    assert.match(
      gameScript,
      /projectActor: \(actorId\) => state\.renderer\?\.projectActor\?\.\(actorId\)/,
    );
    assert.match(
      gameScript,
      /function startGameSession\(payload\)[\s\S]*?resetHitFeedback\(\);\s*combatFeedback\.clear\(\);/,
    );
    assert.match(
      gameScript,
      /function cleanupGame\(\)[\s\S]*?resetHitFeedback\(\);\s*combatFeedback\.clear\(\);/,
    );
    assert.doesNotMatch(gameScript, /offsetWidth/);
    assert.match(gameScript, /import \{ createCharacterStage \} from '\.\/character-stage\.js'/);
    assert.match(gameScript, /function activateSelectedLobbyCharacter\(\)/);
    assert.match(gameScript, /\/api\/characters\/\$\{character\.id\}\/stage/);
    assert.match(gameScript, /function openCharacterCreator\(\)/);
    assert.match(gameScript, /function returnToLobbyFromCreate\(\)/);
    assert.match(gameScript, /function deleteSelectedCharacter\(event\)/);
    assert.match(gameScript, /method: 'DELETE'/);
    assert.match(gameScript, /function updateCharacterPreviewStage\(/);
    assert.match(gameScript, /进入旧版档案/);
    assert.match(gameScript, /function updateRosterSelectionUi\(\)/);
    assert.match(
      gameScript,
      /function selectRosterCharacter\(character[\s\S]*?updateRosterSelectionUi\(\);[\s\S]*?if \(reloadStage\)/,
    );
    assert.doesNotMatch(gameScript, /characterPreviewStageReady/);
    assert.match(gameScript, /function setWorldEntryButtonsBusy\(/);
    assert.match(
      gameScript,
      /if \(!character \|\| state\.enteringWorld\) return;/,
    );
    assert.match(
      gameScript,
      /renderStarterVillageOptions\(\{ resetToRecommended: true \}\);[\s\S]*?showView\('lobby'\);\s*window\.scrollTo\(0, 0\);\s*renderCharacters\(\);\s*void activateSelectedLobbyCharacter\(\);/,
    );
    assert.match(gameScript, /disposeCharacterStages\(\);\s*showView\('game'\);/);
    assert.match(gameScript, /function selectActorTarget\(actor\)/);
    assert.match(gameScript, /element\.dataset\.actorId = actor\.id/);
    assert.match(
      gameScript,
      /\$\('#nameplateLayer'\)\.addEventListener\('pointerdown'/,
    );
    assert.match(
      gameScript,
      /selectActorTarget\(resolveActor\(plate\.dataset\.actorId\)\)/,
    );
    assert.match(gameScript, /function handleShopUpdated/);
    assert.match(gameScript, /resolveSkillPresentation/);
    assert.match(gameScript, /selectActionBarSkills/);
    assert.match(gameScript, /if \(!presentation\.castable\)/);
    assert.match(
      gameScript,
      /被动技巧、技能系谱与未确认技能保留学习记录，不猜测属性公式或默认伤害/,
    );
    assert.doesNotMatch(
      gameScript,
      /function skillEffectFor\(skillId\)[\s\S]*?kind: 'damage'/,
    );
    assert.doesNotMatch(gameScript, /sendEnvelope\('world\.gateTravel'/);
    assert.match(
      gameScript,
      /state\.world = payload\.world;[\s\S]*?if \(payload\.world\?\.id\) state\.selectedWorldId = String\(payload\.world\.id\);/,
    );
    assert.match(gameScript, /function updatePortalPrompt\(/);
    assert.match(gameScript, /function updatePortalLabels\(/);
    assert.doesNotMatch(gameScript, /event\.code === 'KeyF'/);
    assert.match(gameScript, /进入衔接区自动前往 \$\{nearby\.destinationName\}/);
    assert.match(gameScript, /payload\.goldDelta \?\? payload\.earned \?\? 0/);
    assert.match(gameScript, /if \(merchant && quester\) return '交易 \/ 任务 \/ 对话';/);
    assert.match(gameScript, /if \(merchant\) return '交易 \/ 对话';/);
    assert.match(gameScript, /if \(quester\) return '任务 \/ 对话';/);
    assert.match(gameScript, /case 'player\.died':[\s\S]*?handlePlayerDied\(payload\);/);
    assert.match(gameScript, /case 'player\.respawned':[\s\S]*?handlePlayerRespawned\(payload\);/);
    assert.match(gameScript, /sendEnvelope\('player\.respawn', \{\}\)/);
    assert.match(gameScript, /const incomingAttack = targetIsSelf[\s\S]*?!attackerIsSelf/);
    assert.match(gameScript, /你闪避了 \$\{attacker\} 的攻击/);
    assert.match(
      gameScript,
      /你受到 \$\{source\} \$\{payload\.damage \|\| 0\} 点\$\{critical\}伤害/,
    );
    assert.match(gameScript, /state\.playerInfo\.hp = payload\.targetHp;/);
    assert.match(gameScript, /payload\.defeated && attackerIsSelf && !targetIsSelf/);
    assert.match(gameScript, /function triggerPlayerDamageFeedback/);
    const playerDamageFeedbackBlock = gameScript.slice(
      gameScript.indexOf('function triggerPlayerDamageFeedback'),
      gameScript.indexOf('function stopDeathCountdown'),
    );
    assert.match(playerDamageFeedbackBlock, /is-active-alt/);
    assert.doesNotMatch(playerDamageFeedbackBlock, /updateNameplates/);
    assert.match(gameScript, /combatFeedback\.clear\(\);/);
    assert.match(gameScript, /const MOB_DEATH_LINGER_MS = 2200/);
    assert.match(gameScript, /dyingMobs: new Map\(\)/);
    assert.match(gameScript, /state\.dyingMobs\.set\(actor\.id, actor\)/);
    assert.match(gameScript, /function updateDeathCountdown\(\)/);
    assert.match(gameScript, /function handlePlayerDied\(payload = \{\}\)/);
    assert.match(gameScript, /function handlePlayerRespawned\(payload = \{\}\)/);
    assert.match(gameScript, /function restoreAliveState\(/);
    assert.match(gameScript, /灵魂正在返回当前地图的安全复活点/);
    assert.match(gameScript, /当前地图的安全复活点重新苏醒/);
    assert.match(gameScript, /张可玩地图均已互通，可通过相邻传送阵逐站抵达任意地图/);
    assert.match(gameScript, /个可玩节点已互通 · \$\{stats\.edges \?\? 0\} 条相邻传送路线/);
    assert.match(gameScript, /function createTravelRouteSection\(/);
    assert.match(gameScript, /button\.dataset\.routeWorld = node\.id/);
    assert.match(gameScript, /nextButton\.dataset\.travelWorld = firstHop\.to/);
    assert.match(gameScript, /路线不会跳过邻接地图/);
    assert.match(
      gameScript,
      /state\.respawnAt = reconnectDead[\s\S]*?finiteNumberOrNull\(payload\.player\?\.respawnAt\)/,
    );
    assert.match(gameScript, /clearMovement\(\{ allowWhileDead: true \}\);/);
    assert.match(
      gameScript,
      /if \(!state\.gameActive \|\| state\.menuOpen \|\| \(state\.dead && !allowWhileDead\)\) return;/,
    );
    assert.match(gameScript, /button\.disabled = state\.dead \|\| remaining > 0;/);
    assert.match(gameScript, /if \(state\.dead\) return;/);
    assert.match(gameScript, /renderNpcDialog\(\{ resetScroll: !wasOpen \}\);/);
    assert.match(gameScript, /const preservedScrollTop = resetScroll \? 0 : body\.scrollTop;/);
    assert.match(gameScript, /function setNpcDialogBackgroundInert\(inert\)/);
    assert.match(gameScript, /function trapNpcDialogFocus\(event\)/);
    assert.match(gameScript, /if \(event\.key === 'Tab'\) trapNpcDialogFocus\(event\);/);
    assert.match(gameScript, /const returnFocus = state\.npcDialogReturnFocus;/);
    assert.match(gameScript, /restoredFocus\?\.focus\(\{ preventScroll: true \}\);/);
    assert.match(
      gameScript,
      /function interactWithSelectedTarget\(\)[\s\S]*?\|\| state\.npcDialog/,
    );
    assert.match(
      gameScript,
      /function interactWithSelectedTarget\(\)[\s\S]*?return;/,
    );
    assert.match(gameScript, /\|\| Boolean\(state\.npcDialog\)/);
    assert.match(
      gameScript,
      /if \(!state\.gameActive \|\| !state\.gameReady \|\| state\.npcDialog\) return;/,
    );
    assert.match(gameScript, /缺少 NewQuest\/NewQuestStep 数据表与任务定义/);
    assert.doesNotMatch(gameScript, /原版任务表未提取/);

    const gameCssResponse = await fetch(`${baseUrl}/game.css`);
    assert.equal(gameCssResponse.status, 200);
    const gameCss = await gameCssResponse.text();
    assert.match(gameCss, /\.lobby-stage-frame\s*\{/);
    assert.match(gameCss, /\.character-preview-stage\s*\{/);
    assert.match(gameCss, /\.character-card-select\s*\{/);
    assert.match(
      gameCss,
      /\.nameplate\.is-visible\s*\{[^}]*pointer-events:\s*auto;/,
    );
    assert.match(gameCss, /\.portal-prompt\s*\{/);
    assert.match(gameCss, /\.portal-label\.is-derived\s*\{/);
    assert.match(
      gameCss,
      /\.nameplate\.is-self\s*\{[^}]*pointer-events:\s*none;/,
    );
    assert.match(
      gameCss,
      /@media \(max-width: 620px\)[\s\S]*\.npc-dialog-header button\s*\{\s*width: 2\.75rem;\s*height: 2\.75rem;\s*\}/,
    );
    assert.match(
      gameCss,
      /@media \(max-width: 620px\)[\s\S]*\.npc-offer-actions input\s*\{\s*min-height: 2\.75rem;\s*font-size: 1rem;\s*\}/,
    );
    assert.match(
      gameCss,
      /@media \(max-width: 620px\)[\s\S]*\.npc-dialog button,\s*\.quest-drawer-card button\s*\{\s*min-height: 2\.75rem;/,
    );

    assert.match(gameCss, /\.player-damage-flash\s*\{/);
    assert.match(
      gameCss,
      /\.skill-row\.is-learned\s*\{\s*grid-template-columns:\s*auto minmax\(0, 1fr\) auto;\s*\}/,
    );
    assert.match(gameCss, /\.player-damage-flash\.is-active\s*\{/);
    assert.match(gameCss, /@keyframes player-damage-flash/);
    assert.match(gameCss, /\.combat-fx-layer\s*\{/);
    assert.match(gameCss, /\.combat-float\[data-tone="critical"\]\s*\{/);
    assert.match(gameCss, /\.combat-float\[data-tone="heal"\]\s*\{/);
    assert.match(gameCss, /\.combat-vfx\[data-vfx="projectile"\]/);
    assert.match(gameCss, /\.combat-vfx\[data-vfx="burst"\]/);
    assert.match(gameCss, /\.combat-vfx\[data-vfx="heal-aura"\]/);
    assert.match(gameCss, /@keyframes combat-float-kill-a/);
    assert.match(gameCss, /@keyframes combat-vfx-projectile-a/);
    assert.match(gameCss, /@keyframes combat-vfx-heal-ring-a/);
    assert.match(gameCss, /\.chat-line\.is-combat\.is-hit\s*\{/);
    assert.match(gameCss, /\.chat-line\.is-combat\.is-dodge\s*\{/);
    assert.match(gameCss, /\.death-overlay\s*\{/);
    assert.match(gameCss, /\.death-card\s*\{/);
    assert.match(
      gameCss,
      /@media \(max-width: 620px\)[\s\S]*?\.death-card \.gold-button\s*\{\s*min-height:\s*2\.85rem;/,
    );

    const token = await register(baseUrl);
    const worldsResponse = await fetch(`${baseUrl}/api/worlds`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(worldsResponse.status, 200);
    const { worlds } = await worldsResponse.json();
    assert.equal(worlds.length, 17);
    assert.equal(worlds.filter((world) => world.terrainReady).length, 13);
    const zone410 = worlds.find((world) => world.id === '410');
    assert.equal(zone410.terrainReady, true);
    assert.deepEqual(zone410.terrainDimensions, {
      mapWidth: 5000,
      mapHeight: 5000,
      tilesWidth: 640,
      tilesHeight: 640,
      minZ: zone410.terrainDimensions.minZ,
      maxZ: zone410.terrainDimensions.maxZ,
    });
    const zone120 = worlds.find((world) => world.id === '120');
    assert.equal(zone120.terrainReady, false);
    assert.equal(zone120.terrainDimensions, null);
  } finally {
    await app.close();
  }
});
