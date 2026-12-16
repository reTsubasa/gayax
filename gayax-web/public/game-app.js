import { movementFromCamera } from './camera-math.js';
import { createCharacterStage } from './character-stage.js';
import {
  isOutOfRangeError,
  planCombatApproach,
} from './combat-approach.js';
import {
  buildCombatFeedback,
  createCombatFeedbackRuntime,
} from './combat-feedback.js';
import { createGameFramePacer } from './frame-pacing.js';
import { createMagicAssetClient } from './magic-assets.js';
import {
  PREDICTION_CHARACTER_RADIUS,
  createPredictionState,
  reconcilePrediction,
  stepPrediction,
} from './predicted-movement.js';
import {
  isTerrainCollisionSnapshotUsable,
  terrainCollisionSnapshotSummary,
} from './terrain-collision.js';
import {
  resolveSkillPresentation,
  selectActionBarSkills,
} from './skill-ui.js';
import { findTravelRoute } from './travel-route.js';
import {
  createWorldRenderer,
  ENVIRONMENT_MODEL_BASE_PATH,
  ENVIRONMENT_TEXTURE_BASE_PATH,
  ETC_ZONE_MODEL_BASE_PATH,
  ETC_ZONE_TEXTURE_BASE_PATH,
  PORTAL_MODEL_BASE_PATH,
  PORTAL_TEXTURE_BASE_PATH,
  VILLAGE_PROP_MESH_BASE_PATH,
  VILLAGE_PROP_TEXTURE_BASE_PATH,
} from './world-renderer.js';

const $ = (selector) => document.querySelector(selector);
const storageKey = 'gayax-web-session-v1';
const MOB_DEATH_LINGER_MS = 2200;
const ACTOR_INTERPOLATION_DELAY_MS = 120;
const MAX_ACTOR_MOTION_SAMPLES = 6;
const gameFramePacer = createGameFramePacer();
const keyDirections = new Map([
  ['KeyW', 'forward'],
  ['ArrowUp', 'forward'],
  ['KeyS', 'backward'],
  ['ArrowDown', 'backward'],
  ['KeyA', 'left'],
  ['ArrowLeft', 'left'],
  ['KeyD', 'right'],
  ['ArrowRight', 'right'],
]);
const characterStatDefinitions = [
  { key: 'STR', label: '力量' },
  { key: 'DEX', label: '敏捷' },
  { key: 'VIT', label: '体质' },
  { key: 'MET', label: '精神' },
  { key: 'CHA', label: '魅力' },
];
const equipmentSlotOrder = [
  'weapon_L',
  'weapon_R',
  'weapon_2hand',
  'weapon_range',
  'weapon_ammo',
  'ear_L',
  'ear_R',
  'neck',
  'chest',
  'wrist_L',
  'wrist_R',
  'finger_L',
  'finger_R',
  'surcoat',
  'waist',
  'legs',
  'armor_head',
  'armor_shoulder',
  'armor_chest',
  'armor_hand',
  'armor_feet',
  'armor_legs',
];
const equipmentSlotLabels = {
  weapon_L: '左手武器',
  weapon_R: '右手武器',
  weapon_2hand: '双手武器',
  weapon_range: '远程武器',
  weapon_ammo: '弹药',
  ear_L: '左耳',
  ear_R: '右耳',
  neck: '颈部',
  chest: '胸部饰品',
  wrist_L: '左腕',
  wrist_R: '右腕',
  finger_L: '左指',
  finger_R: '右指',
  surcoat: '披风',
  waist: '腰带',
  legs: '腿部饰品',
  armor_head: '头部',
  armor_shoulder: '肩部',
  armor_chest: '胸甲',
  armor_hand: '手部',
  armor_feet: '足部',
  armor_legs: '腿甲',
};
const travelRoleLabels = {
  capital: '国家首都 · 中转锚点',
  field: '国家野外 · 新手区域',
  dungeon: '副本 / 祭坛',
  hub: '自由城枢纽',
  border: '三国国界',
  island: '海岛区域',
  lair: '巢穴副本',
};
const npcRoleLabels = {
  merchantId: '商人',
  questerId: '任务发布',
  masterId: '技能导师',
  crafterId: '生产传授师',
  binderId: '记录绑定',
  bankerId: '银行',
  itemEnchanterId: '物品强化',
  guildHelperId: '公会助手',
  nationalityOfficerId: '国籍官员',
  questProviderId: '任务提供',
  pathId: '路径',
};
const npcEventLabels = {
  idle: '待机',
  patrol: '巡逻',
  agro: '警戒',
  battle: '战斗',
  flee: '逃跑',
  kill: '击杀',
  killed: '倒下',
};
const questStatusLabels = {
  not_started: '可接取',
  active: '进行中',
  ready: '可交付',
  rewarded: '已完成',
};

const state = {
  token: localStorage.getItem(storageKey),
  user: null,
  worlds: [],
  characters: [],
  characterOptions: null,
  characterOptionsPromise: null,
  characterAllocation: Object.fromEntries(
    characterStatDefinitions.map(({ key }) => [key, 0]),
  ),
  characterPreview: null,
  characterPreviewSeq: 0,
  characterPreviewTimer: null,
  characterPreviewStage: null,
  characterPreviewStageRequestSeq: 0,
  selectedCharacterId: null,
  starterVillageManualSelection: false,
  pendingDeleteCharacterId: null,
  deleteInFlight: false,
  lobbyStage: null,
  lobbyStageRequestSeq: 0,
  enteringWorld: false,
  selectedWorldId: null,
  ws: null,
  wsSeq: 0,
  inputSeq: 0,
  gameActive: false,
  gameReady: false,
  magicVisualResolver: null,
  magicAssetStatus: 'idle',
  magicPreloadStatus: 'idle',
  magicPreloadTotal: 0,
  magicPreloadLoaded: 0,
  magicPreloadFailed: 0,
  intentionalClose: false,
  sessionGeneration: 0,
  world: null,
  renderer: null,
  selfId: null,
  playerInfo: null,
  travel: null,
  gameplayRules: null,
  skillNames: new Map(),
  skillNameRequests: new Set(),
  attackReadyAt: 0,
  skillReadyAt: new Map(),
  travelReadyAt: 0,
  travelPendingId: null,
  travelRouteTargetId: null,
  travelRouteResumeKey: '',
  nearbyPortalId: null,
  pendingLearnSkillId: null,
  pendingCombat: null,
  inventoryCache: null,
  inventoryLoadingSeq: 0,
  quests: [],
  npcDialog: null,
  npcDialogPending: false,
  npcDialogReturnFocus: null,
  shopPendingKey: null,
  questPendingKey: null,
  players: new Map(),
  mobs: new Map(),
  dyingMobs: new Map(),
  keys: new Set(),
  touchMove: { forward: 0, right: 0 },
  lastMoveVector: '0,0',
  pingTimer: null,
  pingSentAt: 0,
  animationFrame: null,
  lastFrameAt: 0,
  snapshotIntervalMs: 100,
  characterRadius: PREDICTION_CHARACTER_RADIUS,
  lastMinimapAt: 0,
  lastNameplatesAt: 0,
  lastPortalLabelsAt: 0,
  lastAssetDiagnosticsAt: 0,
  minimapImage: null,
  nameplates: new Map(),
  portalLabels: new Map(),
  selectedTarget: null,
  hoveredTarget: null,
  autoApproach: null,
  dead: false,
  respawnAt: null,
  respawnDelayMs: 3000,
  respawnPending: false,
  respawnCause: null,
  deathCountdownTimer: null,
  hitFeedbackTimer: null,
  hitFeedbackPhase: 0,
  selfHitUntil: 0,
  modalBusy: false,
  menuOpen: false,
  drawerOpen: null,
  cameraDrag: null,
  pointerDown: null,
  initialPatchCount: 0,
  initialPatchTarget: 9,
};

function playCombatArtSound(cue) {
  const url = typeof cue?.url === 'string' ? cue.url : '';
  if (!/^\/api\/combat-art\/sounds\/[A-Za-z0-9_]+\.wav$/.test(url)) {
    return undefined;
  }
  const AudioConstructor = globalThis.Audio;
  if (typeof AudioConstructor !== 'function') return undefined;
  try {
    const audio = new AudioConstructor(url);
    const rawVolume = Number(cue.volume);
    audio.volume = Number.isFinite(rawVolume)
      ? Math.max(0, Math.min(1, rawVolume))
      : 1;
    audio.preload = 'auto';
    return audio.play?.();
  } catch {
    return undefined;
  }
}

const combatFeedback = createCombatFeedbackRuntime({
  layer: $('#combatFxLayer'),
  projectActor: (actorId) => state.renderer?.projectActor?.(actorId) ?? null,
  playSound: playCombatArtSound,
});
const magicAssetClient = createMagicAssetClient();
let magicVisualResolverPromise = null;
const nameplateRenderCache = new WeakMap();
const portalLabelRenderCache = new WeakMap();
let overlayViewport = { width: 0, height: 0 };

const views = {
  title: $('#titleView'),
  lobby: $('#lobbyView'),
  create: $('#characterCreateView'),
  game: $('#gameView'),
};

let toastTimer = null;

function loadMagicVisualResolver() {
  if (magicVisualResolverPromise) return magicVisualResolverPromise;
  state.magicAssetStatus = 'loading';
  magicVisualResolverPromise = magicAssetClient
    .createResolver()
    .then((resolver) => {
      state.magicVisualResolver = resolver;
      state.magicAssetStatus = 'ready';
      const updatePreloadState = (summary) => {
        if (!summary || typeof summary !== 'object') return;
        if (typeof summary.status === 'string') {
          state.magicPreloadStatus = summary.status;
        }
        if (Number.isFinite(summary.total)) {
          state.magicPreloadTotal = summary.total;
        }
        if (Number.isFinite(summary.loaded)) {
          state.magicPreloadLoaded = summary.loaded;
        }
        if (Number.isFinite(summary.failed)) {
          state.magicPreloadFailed = summary.failed;
        }
      };
      state.magicPreloadStatus = 'loading';
      magicAssetClient
        .preload({ onProgress: updatePreloadState })
        .then((preload) => updatePreloadState(preload))
        .catch(() => {
          state.magicPreloadStatus = 'error';
        });
      return resolver;
    })
    .catch(() => {
      state.magicAssetStatus = 'error';
      state.magicPreloadStatus = 'error';
      return null;
    });
  return magicVisualResolverPromise;
}

function showToast(message, duration = 2800) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), duration);
}

function setBusy(button, busy, busyText = '处理中…') {
  if (!button) return;
  if (!button.dataset.label) {
    button.dataset.label = button.textContent;
  }
  button.disabled = busy;
  button.textContent = busy ? busyText : button.dataset.label;
}

function readyAssetCount(entries = []) {
  return entries.filter((entry) => (
    entry?.status === 'ready' || entry?.status === 'partial'
  )).length;
}

function characterStageStatusText(snapshot, subject = '角色') {
  const status = snapshot?.status ?? 'idle';
  const errorMessage = snapshot?.error?.message
    ? `：${snapshot.error.message}`
    : '';
  if (status === 'ready') {
    const textureCount = readyAssetCount(snapshot.appearanceTextures);
    const weaponCount = readyAssetCount(snapshot.weaponAttachments);
    const degraded = snapshot.degraded ? ' · 含降级资源' : '';
    return `真实 3D 已就绪 · ${textureCount} 张装备/外观贴图 · ${weaponCount} 件持械${degraded}`;
  }
  if (status === 'loading') return `正在载入${subject}的原版模型、贴图与地形…`;
  if (status === 'updating') return `正在刷新${subject}的外观与装备…`;
  if (status === 'recovering') return 'WebGL 上下文恢复中…';
  if (status === 'error') return `3D 舞台载入失败${errorMessage}`;
  return `等待${subject}的 3D 预览`;
}

function applyStageFrameState(selector, snapshot) {
  const canvas = $(selector);
  const frame = canvas?.closest('[class*="stage"]');
  if (frame) {
    frame.dataset.stageStatus = snapshot?.status ?? 'idle';
    frame.classList.toggle('is-ready', Boolean(snapshot?.ready));
    frame.classList.toggle('is-degraded', Boolean(snapshot?.degraded));
    frame.classList.toggle('is-error', snapshot?.status === 'error');
  }
}

function setStageFrameStatus(selector, snapshot, subject) {
  applyStageFrameState(selector, snapshot);
  return characterStageStatusText(snapshot, subject);
}

function updateLobbyStageVisuals(snapshot) {
  const status = $('#lobbyStageStatus');
  if (status) {
    status.textContent = setStageFrameStatus(
      '#lobbyStageCanvas',
      snapshot,
      '所选角色',
    );
  }
}

function updatePreviewStageVisuals(snapshot) {
  const status = $('#characterPreviewStageStatus');
  if (status) {
    status.textContent = setStageFrameStatus(
      '#characterPreviewCanvas',
      snapshot,
      '新角色',
    );
  }
}

function ensureLobbyCharacterStage() {
  if (!state.lobbyStage) {
    state.lobbyStage = createCharacterStage({
      canvas: $('#lobbyStageCanvas'),
      token: () => state.token,
      onState: updateLobbyStageVisuals,
      onError: (error, snapshot) => updateLobbyStageVisuals(
        snapshot ?? {
          status: 'error',
          error: { message: error?.message || '未知错误' },
        },
      ),
    });
  }
}

function ensureCharacterPreviewStage() {
  if (!state.characterPreviewStage) {
    state.characterPreviewStage = createCharacterStage({
      canvas: $('#characterPreviewCanvas'),
      token: () => state.token,
      onState: updatePreviewStageVisuals,
      onError: (error, snapshot) => updatePreviewStageVisuals(
        snapshot ?? {
          status: 'error',
          error: { message: error?.message || '未知错误' },
        },
      ),
    });
  }
}

function disposeCharacterStages() {
  state.lobbyStageRequestSeq += 1;
  state.characterPreviewStageRequestSeq += 1;
  for (const key of ['lobbyStage', 'characterPreviewStage']) {
    if (!state[key]) continue;
    try {
      state[key].dispose();
    } catch {
      // Releasing a lobby preview must not block logout or entering the world.
    }
    state[key] = null;
  }
  const enterButton = $('#lobbyStageEnter');
  if (enterButton) {
    if (enterButton.dataset.label) {
      enterButton.textContent = enterButton.dataset.label;
    }
    enterButton.disabled = true;
  }
}

function disposeLobbyCharacterStage() {
  state.lobbyStageRequestSeq += 1;
  if (!state.lobbyStage) return;
  try {
    state.lobbyStage.dispose();
  } catch {
    // Replacing or deleting a character must continue even if WebGL cleanup fails.
  }
  state.lobbyStage = null;
}

function resetPreviewStageCopy() {
  $('#characterPreviewName').textContent = '新建冒险者';
  $('#characterPreviewMeta').textContent = '拖动旋转 · 滚轮缩放 · 双击复位';
}

function invalidatePreviewStage(message = '分配完属性后加载真实角色模型') {
  state.characterPreviewStageRequestSeq += 1;
  if (state.characterPreviewStage) {
    try {
      state.characterPreviewStage.dispose();
    } catch {}
    state.characterPreviewStage = null;
  }
  const status = $('#characterPreviewStageStatus');
  if (status) status.textContent = message;
  applyStageFrameState('#characterPreviewCanvas', { status: 'idle' });
}

function showView(name) {
  for (const [key, element] of Object.entries(views)) {
    element.hidden = key !== name;
  }
  document.body.dataset.view = name;
}

async function api(path, options = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };
  if (state.token && options.auth !== false) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  const response = await fetch(path, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error?.message || `请求失败 (${response.status})`);
    error.code = data?.error?.code;
    error.status = response.status;
    throw error;
  }
  return data;
}

function clearSession() {
  state.token = null;
  state.user = null;
  localStorage.removeItem(storageKey);
}

function switchAuthTab(mode) {
  const login = mode === 'login';
  $('#loginTab').classList.toggle('is-active', login);
  $('#registerTab').classList.toggle('is-active', !login);
  $('#loginTab').setAttribute('aria-selected', String(login));
  $('#registerTab').setAttribute('aria-selected', String(!login));
  $('#loginForm').hidden = !login;
  $('#registerForm').hidden = login;
}

$('#loginTab').addEventListener('click', () => switchAuthTab('login'));
$('#registerTab').addEventListener('click', () => switchAuthTab('register'));

$('#loginForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  setBusy(button, true, '正在连接…');
  try {
    const result = await api('/api/login', {
      method: 'POST',
      auth: false,
      body: {
        username: $('#loginUsername').value,
        password: $('#loginPassword').value,
      },
    });
    await completeAuthentication(result);
    $('#loginPassword').value = '';
  } catch (error) {
    showToast(error.message);
  } finally {
    setBusy(button, false);
  }
});

$('#registerForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  setBusy(button, true, '正在创建…');
  try {
    const result = await api('/api/register', {
      method: 'POST',
      auth: false,
      body: {
        username: $('#registerUsername').value,
        displayName: $('#registerDisplayName').value,
        password: $('#registerPassword').value,
      },
    });
    await completeAuthentication(result);
    $('#registerPassword').value = '';
  } catch (error) {
    showToast(error.message);
  } finally {
    setBusy(button, false);
  }
});

async function completeAuthentication(result) {
  state.token = result.token;
  state.user = result.user;
  localStorage.setItem(storageKey, result.token);
  await enterLobby();
}

async function logout() {
  const shouldRevokeSession = Boolean(state.token);
  leaveWorld({ silent: true });
  disposeCharacterStages();
  try {
    if (shouldRevokeSession) {
      await api('/api/logout', { method: 'POST' });
    }
  } catch {
    // Local logout still succeeds when the session already expired.
  }
  resetCharacterCreatorDraft();
  clearSession();
  state.worlds = [];
  state.characters = [];
  state.characterOptions = null;
  state.characterOptionsPromise = null;
  state.characterPreview = null;
  state.characterPreviewSeq += 1;
  state.selectedCharacterId = null;
  state.starterVillageManualSelection = false;
  state.pendingDeleteCharacterId = null;
  state.deleteInFlight = false;
  state.modalBusy = false;
  clearTimeout(state.characterPreviewTimer);
  state.characterPreviewTimer = null;
  state.selectedWorldId = null;
  if ($('#deleteCharacterDialog')?.open) {
    $('#deleteCharacterDialog').close();
  }
  resetPreviewStageCopy();
  $('#lobbyStageName').textContent = '等待选择角色';
  $('#lobbyStageMeta').textContent = '真实装备贴图 · 骨骼待机动作 · 地形背景';
  $('#lobbyStageStatus').textContent = '选择角色后加载原版 3D 模型';
  $('#characterName').value = '';
  showView('title');
  switchAuthTab('login');
}

$('#logoutButton').addEventListener('click', logout);

async function enterLobby() {
  state.enteringWorld = false;
  disposeCharacterStages();
  showView('lobby');
  const displayName = state.user.displayName || state.user.username;
  $('#accountName').textContent = displayName;
  $('#characterCreateAccountName').textContent = displayName;
  $('#rosterStatus').textContent = '正在读取角色…';
  try {
    const [worldsResult, charactersResult] = await Promise.all([
      api('/api/worlds'),
      api('/api/characters'),
    ]);
    state.worlds = worldsResult.worlds;
    state.characters = charactersResult.characters;
    const retainedCharacter = state.characters.find(
      (character) => character.id === state.selectedCharacterId,
    );
    const firstOwnedCharacter = retainedCharacter
      ?? state.characters.find(
      (character) => !isLegacyCharacter(character),
      )
      ?? state.characters[0]
      ?? null;
    state.selectedCharacterId = firstOwnedCharacter?.id ?? null;
    state.selectedWorldId = firstOwnedCharacter?.worldId
      ?? state.worlds.find((world) => world.terrainReady)?.id
      ?? state.worlds[0]?.id
      ?? null;
    renderCharacters();
    void activateSelectedLobbyCharacter();
  } catch (error) {
    if (error.status === 401) {
      clearSession();
      showView('title');
      return;
    }
    $('#rosterStatus').textContent = '角色读取失败';
    showToast(error.message);
  }
}

async function openCharacterCreator() {
  if (state.enteringWorld) return;
  disposeLobbyCharacterStage();
  showView('create');
  window.scrollTo(0, 0);
  const trigger = $('#openCharacterCreate');
  setBusy(trigger, true, '正在读取档案…');
  try {
    if (!state.characterOptions) {
      $('#characterOriginLore').textContent = '正在读取原版建角档案…';
      const tokenAtRequest = state.token;
      if (!state.characterOptionsPromise) {
        const request = api('/api/character-options')
          .then((options) => {
            if (state.token === tokenAtRequest) {
              state.characterOptions = options;
            }
            return options;
          })
          .finally(() => {
            if (state.characterOptionsPromise === request) {
              state.characterOptionsPromise = null;
            }
          });
        state.characterOptionsPromise = request;
      }
      await state.characterOptionsPromise;
    }
    if (
      document.body.dataset.view !== 'create'
      || !state.characterOptions
    ) {
      return;
    }
    populateCharacterCreator();
    requestAnimationFrame(() => {
      state.characterPreviewStage?.resize();
    });
  } catch (error) {
    if (document.body.dataset.view === 'create') {
      showCharacterOptionsError(error);
      showToast(error.message);
    }
  } finally {
    setBusy(trigger, false);
  }
}

function returnToLobbyFromCreate() {
  if (state.modalBusy) return;
  state.characterPreview = null;
  state.characterPreviewSeq += 1;
  clearTimeout(state.characterPreviewTimer);
  state.characterPreviewTimer = null;
  invalidatePreviewStage('分配完属性后加载真实角色模型');
  resetPreviewStageCopy();
  showView('lobby');
  window.scrollTo(0, 0);
  requestAnimationFrame(() => {
    void activateSelectedLobbyCharacter();
    $('#openCharacterCreate')?.focus();
  });
}

function renderCharacters() {
  const rosterStatus = $('#rosterStatus');
  const list = $('#characterList');
  list.replaceChildren();
  const characters = state.characters
    .sort((left, right) => (
      Number(isLegacyCharacter(left)) - Number(isLegacyCharacter(right))
      || Number(right.createdAt ?? 0) - Number(left.createdAt ?? 0)
    ));
  rosterStatus.textContent = characters.length === 0
    ? '尚未创建角色'
    : `${characters.length} 位冒险者 · 当前选中 ${characters.find((character) => character.id === state.selectedCharacterId)?.name ?? '—'}`;
  if (characters.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-roster';
    const title = document.createElement('strong');
    title.textContent = '账号下还没有角色';
    const copy = document.createElement('span');
    copy.textContent =
      '点击上方“创建新角色”进入独立建角页面并预览真实外观；出生地默认为种族所属国家的新手村，也可在三国新手村中显式选择。';
    empty.append(title, copy);
    list.append(empty);
    return;
  }
  for (const character of characters) {
    const legacy = isLegacyCharacter(character);
    const world = state.worlds.find((item) => item.id === character.worldId);
    const card = document.createElement('article');
    card.className = 'character-card';
    card.dataset.characterId = String(character.id);
    card.classList.toggle('is-legacy', legacy);
    card.classList.toggle('is-selected', character.id === state.selectedCharacterId);
    const avatar = document.createElement('span');
    avatar.className = 'character-avatar';
    avatar.style.setProperty('--character-color', character.color);
    avatar.textContent = Array.from(character.name)[0] || 'G';
    const identity = document.createElement('div');
    identity.className = 'character-identity';
    const name = document.createElement('h3');
    name.textContent = character.name;
    const detail = document.createElement('small');
    const identityParts = [
      legacy ? '旧版占位档案 · 无原版外观' : null,
      `Lv.${character.level}`,
      [character.race?.name, character.class?.name].filter(Boolean).join(' '),
      `HP ${character.hp}/${character.maxHp}`,
    ].filter(Boolean);
    detail.textContent = identityParts.join(' · ');
    const location = document.createElement('small');
    location.className = 'character-location';
    location.textContent = [
      `上次下线：${world?.name ?? `Zone ${character.worldId}`}`,
      `Zone ${character.worldId}`,
      `(${Math.round(character.x)}, ${Math.round(character.y)})`,
    ].join(' · ');
    identity.append(name, detail, location);
    const selectButton = document.createElement('button');
    selectButton.type = 'button';
    selectButton.className = 'character-card-select';
    selectButton.setAttribute('aria-pressed', String(
      character.id === state.selectedCharacterId,
    ));
    selectButton.setAttribute(
      'aria-label',
      `在 3D 舞台查看角色 ${character.name}`,
    );
    selectButton.append(avatar, identity);
    selectButton.addEventListener('click', () => {
      selectRosterCharacter(character);
    });
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'enter-button';
    button.textContent = legacy ? '进入旧版档案' : '继续冒险';
    button.addEventListener('click', () => {
      selectRosterCharacter(character, { reloadStage: false });
      void enterWorld(character, button);
    });
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-character-button';
    deleteButton.textContent = '删除';
    deleteButton.setAttribute('aria-label', `删除角色 ${character.name}`);
    deleteButton.addEventListener('click', () => {
      openDeleteCharacterDialog(character);
    });
    const actions = document.createElement('div');
    actions.className = 'character-card-actions';
    actions.append(button, deleteButton);
    card.append(selectButton, actions);
    list.append(card);
  }
}

function openDeleteCharacterDialog(character) {
  if (!character || state.enteringWorld || state.deleteInFlight) return;
  state.pendingDeleteCharacterId = character.id;
  const world = state.worlds.find((item) => item.id === character.worldId);
  const error = $('#deleteCharacterError');
  error.textContent = '';
  error.hidden = true;
  $('#deleteCharacterName').textContent = `「${character.name}」`;
  $('#deleteCharacterMeta').textContent = [
    `Lv.${character.level}`,
    [character.race?.name, character.class?.name].filter(Boolean).join(' '),
    `Zone ${character.worldId}`,
    world?.name,
  ].filter(Boolean).join(' · ');
  const dialog = $('#deleteCharacterDialog');
  if (!dialog.open) dialog.showModal();
  $('#cancelDeleteCharacter').focus();
}

function closeDeleteCharacterDialog() {
  if (!state.deleteInFlight) {
    state.pendingDeleteCharacterId = null;
  }
  const error = $('#deleteCharacterError');
  if (error) {
    error.textContent = '';
    error.hidden = true;
  }
  const dialog = $('#deleteCharacterDialog');
  if (dialog?.open) dialog.close();
}

async function deleteSelectedCharacter(event) {
  event.preventDefault();
  if (state.deleteInFlight) return;
  const character = state.characters.find(
    (item) => item.id === state.pendingDeleteCharacterId,
  );
  if (!character) {
    closeDeleteCharacterDialog();
    return;
  }
  const submit = $('#confirmDeleteCharacter');
  const cancel = $('#cancelDeleteCharacter');
  const errorBox = $('#deleteCharacterError');
  errorBox.textContent = '';
  errorBox.hidden = true;
  state.deleteInFlight = true;
  cancel.disabled = true;
  setBusy(submit, true, '正在删除…');
  try {
    await api(`/api/characters/${character.id}`, { method: 'DELETE' });
    const wasSelected = state.selectedCharacterId === character.id;
    state.characters = state.characters.filter(
      (item) => item.id !== character.id,
    );
    state.deleteInFlight = false;
    closeDeleteCharacterDialog();
    if (wasSelected) {
      const nextCharacter = state.characters.find(
        (item) => !isLegacyCharacter(item),
      ) ?? state.characters[0] ?? null;
      state.selectedCharacterId = nextCharacter?.id ?? null;
      state.selectedWorldId = nextCharacter?.worldId
        ?? state.worlds.find((world) => world.terrainReady)?.id
        ?? state.worlds[0]?.id
        ?? null;
      disposeLobbyCharacterStage();
    }
    renderCharacters();
    if (wasSelected) {
      void activateSelectedLobbyCharacter();
    }
    showToast(`角色「${character.name}」已永久删除`);
  } catch (error) {
    const message = error.message || '删除角色失败，请稍后重试';
    errorBox.textContent = message;
    errorBox.hidden = false;
    showToast(message);
  } finally {
    state.deleteInFlight = false;
    cancel.disabled = false;
    setBusy(submit, false);
    if (!errorBox.hidden) submit.focus();
  }
}

function updateRosterSelectionUi() {
  const characters = state.characters;
  const rosterStatus = $('#rosterStatus');
  if (rosterStatus) {
    rosterStatus.textContent = characters.length === 0
      ? '尚未创建角色'
      : `${characters.length} 位冒险者 · 当前选中 ${selectedRosterCharacter()?.name ?? '—'}`;
  }
  const cards = $('#characterList')?.querySelectorAll('.character-card') ?? [];
  for (const card of cards) {
    const selected = card.dataset.characterId === String(state.selectedCharacterId);
    card.classList.toggle('is-selected', selected);
    card.querySelector('.character-card-select')
      ?.setAttribute('aria-pressed', String(selected));
  }
}

function selectRosterCharacter(character, { reloadStage = true } = {}) {
  if (!character || state.enteringWorld) return;
  state.selectedCharacterId = character.id;
  state.selectedWorldId = character.worldId;
  updateRosterSelectionUi();
  if (reloadStage) {
    void activateSelectedLobbyCharacter();
  }
}

function isLegacyCharacter(character) {
  return character?.creationSource === 'legacy-web-profile'
    || !character?.initialization;
}

function selectedRosterCharacter() {
  return state.characters.find(
    (character) => character.id === state.selectedCharacterId,
  ) ?? null;
}

async function activateSelectedLobbyCharacter() {
  const requestId = ++state.lobbyStageRequestSeq;
  const character = selectedRosterCharacter();
  const name = $('#lobbyStageName');
  const meta = $('#lobbyStageMeta');
  const status = $('#lobbyStageStatus');
  const enterButton = $('#lobbyStageEnter');
  if (!character) {
    name.textContent = '等待选择角色';
    meta.textContent = '真实装备贴图 · 骨骼待机动作 · 地形背景';
    status.textContent = '创建角色后在这里查看真实 3D 外观';
    enterButton.disabled = true;
    enterButton.textContent = '继续冒险';
    applyStageFrameState('#lobbyStageCanvas', { status: 'idle' });
    return;
  }
  const world = state.worlds.find((item) => item.id === character.worldId);
  const legacy = isLegacyCharacter(character);
  name.textContent = character.name;
  meta.textContent = [
    `Lv.${character.level}`,
    [character.race?.name, character.class?.name].filter(Boolean).join(' '),
    `${world?.name ?? `Zone ${character.worldId}`}（Zone ${character.worldId}）`,
    `上次位置 (${Math.round(character.x)}, ${Math.round(character.y)})`,
  ].filter(Boolean).join(' · ');
  enterButton.disabled = false;
  enterButton.dataset.label = legacy ? '进入旧版档案' : '继续冒险';
  enterButton.textContent = enterButton.dataset.label;
  status.textContent = setStageFrameStatus(
    '#lobbyStageCanvas',
    { status: 'loading' },
    '所选角色',
  );
  ensureLobbyCharacterStage();
  try {
    const stageData = await api(`/api/characters/${character.id}/stage`);
    if (requestId !== state.lobbyStageRequestSeq) return;
    await state.lobbyStage.show(
      {
        character: stageData.character,
        appearance: stageData.appearance,
        world: stageData.world,
      },
      { actorId: String(character.id) },
    );
  } catch (error) {
    if (requestId !== state.lobbyStageRequestSeq) return;
    status.textContent = setStageFrameStatus(
      '#lobbyStageCanvas',
      { status: 'error', error: { message: error.message } },
      '所选角色',
    );
  }
}

function showCharacterOptionsError(error) {
  $('#characterOriginLore').textContent =
    `建角档案读取失败：${error?.message || '服务暂不可用'}`;
  $('#characterFormMeta').textContent = '建角数据不可用';
  const starterSelect = $('#characterStarterVillage');
  const unavailable = document.createElement('option');
  unavailable.value = '';
  unavailable.textContent = '三国新手村暂不可用';
  starterSelect.replaceChildren(unavailable);
  starterSelect.disabled = true;
  $('#characterStarterNote').textContent = '无法读取三国新手村，请稍后重试。';
  $('#characterSpawnSummary').textContent = '三国新手村映射暂不可用';
  $('#characterAllocation').replaceChildren();
  $('#characterPointsLeft').textContent = '无法分配';
  $('#characterStatsPreview').textContent = '—';
  $('#characterResourcesPreview').textContent = '—';
  $('#characterLoadoutPreview').textContent = '—';
  $('#characterSpawnPreview').textContent = '—';
  invalidatePreviewStage('建角数据不可用，无法生成 3D 预览');
  const submit = $('#characterForm button[type="submit"]');
  if (submit) submit.disabled = true;
}

function fillCharacterSelect(select, items, formatLabel) {
  const previousId = Number(select.value);
  select.replaceChildren();
  for (const item of items) {
    const option = document.createElement('option');
    option.value = String(item.id);
    option.textContent = formatLabel(item);
    select.append(option);
  }
  const retained = items.find((item) => item.id === previousId);
  select.value = String(retained?.id ?? items[0]?.id ?? '');
  return retained?.id ?? items[0]?.id ?? null;
}

function selectedCharacterOptions() {
  const options = state.characterOptions;
  if (!options) return null;
  const race = options.races.find(
    (item) => item.id === Number($('#characterRace').value),
  ) ?? options.races[0] ?? null;
  const characterClass = options.classes.find(
    (item) => item.id === Number($('#characterClass').value),
  ) ?? options.classes[0] ?? null;
  const gender = options.genders.find(
    (item) => item.id === Number($('#characterGender').value),
  ) ?? options.genders[0] ?? null;
  if (!race || !characterClass || !gender) return null;
  return { options, race, characterClass, gender };
}

function characterAllocationTotal() {
  return characterStatDefinitions.reduce(
    (total, { key }) => total + (state.characterAllocation[key] ?? 0),
    0,
  );
}

function resetCharacterAllocation(race) {
  const allocation = Object.fromEntries(
    characterStatDefinitions.map(({ key }) => [key, 0]),
  );
  const primaryStat = characterStatDefinitions.reduce((best, entry) => (
    (race.stats[entry.key] ?? 0) > (race.stats[best.key] ?? 0) ? entry : best
  ), characterStatDefinitions[0]);
  allocation[primaryStat.key] = race.bonus;
  state.characterAllocation = allocation;
  state.characterPreview = null;
}

function starterVillageList() {
  const options = state.characterOptions;
  const villages = options?.starterVillages
    ?? options?.travel?.starterVillages
    ?? [];
  return Array.isArray(villages) ? villages : [];
}

function starterVillageForRace(race) {
  if (!race) return null;
  return race.starterVillage
    ?? starterVillageList().find((village) => village.realmId === race.realmId)
    ?? null;
}

function selectedStarterVillage() {
  const select = $('#characterStarterVillage');
  const villages = starterVillageList();
  const selected = villages.find((village) => village.id === select?.value);
  return selected ?? starterVillageForRace(selectedCharacterOptions()?.race);
}

function renderStarterVillageOptions({
  resetToRecommended = false,
  preferredId = null,
} = {}) {
  const select = $('#characterStarterVillage');
  const villages = starterVillageList();
  if (!select || villages.length === 0) return;
  const race = selectedCharacterOptions()?.race ?? null;
  const recommended = starterVillageForRace(race);
  const previous = preferredId ?? select.value;
  const retained = villages.find((village) => village.id === previous);
  const target = resetToRecommended
    ? recommended
    : retained ?? recommended ?? villages[0];
  select.replaceChildren();
  for (const village of villages) {
    const option = document.createElement('option');
    option.value = village.id;
    const isRecommended = village.id === recommended?.id;
    option.textContent = [
      village.villageName,
      village.countryName,
      `Zone ${village.zoneId}`,
      isRecommended ? '当前种族推荐' : `CreateLocID ${village.createLocationId}`,
    ].join(' · ');
    select.append(option);
  }
  select.disabled = false;
  select.value = target?.id ?? villages[0].id;
}

function updateStarterVillageNote() {
  const note = $('#characterStarterNote');
  const summary = $('#characterSpawnSummary');
  const preview = $('#characterSpawnPreview');
  if (!note) return;
  const race = selectedCharacterOptions()?.race ?? null;
  const village = selectedStarterVillage();
  const recommended = starterVillageForRace(race);
  if (!village) {
    if (summary) summary.textContent = '暂无可用的三国新手村出生点';
    if (preview) preview.textContent = '—';
    note.textContent =
      '三国新手村数据暂不可用，请重新载入建角档案。';
    return;
  }
  const isRecommended = recommended?.id === village.id;
  note.textContent = [
    `已选 ${village.countryName} · ${village.villageName}（Zone ${village.zoneId}）`,
    isRecommended
      ? `当前为${race?.name ?? '该种族'}推荐出生地`
      : `已覆盖默认推荐 ${recommended?.villageName ?? '新手村'}`,
    `原版 CreateLocID ${village.createLocationId}`,
    `Portal ${village.portalId}`,
    '仅开放三国新手村，其他地图经由世界内传送抵达',
  ].join(' · ');
  note.title = village.confidenceNote || village.description || '';
  if (summary) {
    summary.textContent =
      `${village.countryName} · ${village.villageName} · Zone ${village.zoneId} · (${Math.round(village.spawn.x)}, ${Math.round(village.spawn.y)})`;
  }
  if (preview) {
    preview.textContent =
      `${village.countryName} · ${village.villageName} · Zone ${village.zoneId} · CreateLocID ${village.createLocationId}`;
  }
}

function renderCharacterAllocationInputs() {
  const container = $('#characterAllocation');
  const context = selectedCharacterOptions();
  if (!context) {
    container.replaceChildren();
    return;
  }
  container.replaceChildren();
  for (const definition of characterStatDefinitions) {
    const label = document.createElement('label');
    const caption = document.createElement('span');
    caption.textContent = definition.label;
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.max = String(context.race.bonus);
    input.step = '1';
    input.inputMode = 'numeric';
    input.dataset.stat = definition.key;
    input.value = String(state.characterAllocation[definition.key] ?? 0);
    input.addEventListener('input', () => {
      const current = state.characterAllocation[definition.key] ?? 0;
      const otherTotal = characterAllocationTotal() - current;
      let nextValue = Number.parseInt(input.value, 10);
      if (!Number.isFinite(nextValue)) nextValue = 0;
      nextValue = Math.max(0, Math.min(context.race.bonus - otherTotal, nextValue));
      state.characterAllocation[definition.key] = nextValue;
      if (input.value !== String(nextValue)) input.value = String(nextValue);
      refreshCharacterAllocationState(true);
    });
    label.append(caption, input);
    container.append(label);
  }
}

function updateCharacterOriginLore(context) {
  if (!context) return;
  const lore = $('#characterOriginLore');
  const raceLine = context.race.description?.split('\n')[0] || context.race.key;
  const classLine = context.characterClass.description?.split('\n')[0]
    || context.characterClass.key;
  lore.textContent = `${context.race.name}：${raceLine} ${context.characterClass.name}：${classLine}`;
  lore.title = [
    `${context.race.name}（${context.race.key}）\n${context.race.description || ''}`,
    `${context.characterClass.name}（${context.characterClass.key}）\n${context.characterClass.description || ''}`,
  ].join('\n\n');
}

function updateCharacterStatPreview(context) {
  const stats = Object.fromEntries(
    characterStatDefinitions.map(({ key }) => [
      key,
      (context.race.stats[key] ?? 0) + (state.characterAllocation[key] ?? 0),
    ]),
  );
  $('#characterStatsPreview').textContent = characterStatDefinitions
    .map(({ key, label }) => `${label} ${stats[key]}`)
    .join(' · ');
  return stats;
}

function previewDisplayName(context) {
  const typedName = $('#characterName')?.value?.trim() ?? '';
  if (typedName) return typedName;
  if (!context) return '新建冒险者';
  return `${context.race.name}${context.characterClass.name}`;
}

function updateCharacterPreviewCaption(context = selectedCharacterOptions()) {
  if (!context) return;
  const village = selectedStarterVillage();
  $('#characterPreviewName').textContent = previewDisplayName(context);
  $('#characterPreviewMeta').textContent = [
    context.race.name,
    context.characterClass.name,
    context.gender.name,
    village ? `${village.countryName} · ${village.villageName}` : null,
    '拖动旋转 · 滚轮缩放 · 双击复位',
  ].filter(Boolean).join(' · ');
}

function renderCharacterPreview(preview) {
  const catalog = state.characterOptions?.defaultItems?.catalog ?? {};
  const equippedItems = preview.defaultItems.filter((item) => item.equipped);
  const equippedNames = equippedItems.map((item) => (
    catalog[String(item.itemId)]?.name
    || catalog[String(item.itemId)]?.englishName
    || `#${item.itemId}`
  ));
  const visibleNames = equippedNames.slice(0, 3).join('、');
  const more = equippedNames.length > 3 ? ` 等 ${equippedNames.length} 件` : '';
  $('#characterStatsPreview').textContent = characterStatDefinitions
    .map(({ key, label }) => `${label} ${preview.stats[key]}`)
    .join(' · ');
  $('#characterResourcesPreview').textContent =
    `HP ${preview.resources.hp} · MP ${preview.resources.mp} · SP ${preview.resources.sp}`;
  $('#characterLoadoutPreview').textContent =
    `${visibleNames}${more} · 入包 ${preview.inventory.length} 件 · 技能 ${preview.skillIds.length} 项`;
  $('#characterLoadoutPreview').title = equippedNames.join('、');
}

async function updateCharacterPreviewStage(preview, context, requestId) {
  if (requestId !== state.characterPreviewStageRequestSeq) return;
  if (!preview?.appearance || !preview?.stageWorld) return;
  ensureCharacterPreviewStage();
  updateCharacterPreviewCaption(context);
  const actor = {
    id: 'stage-preview',
    name: previewDisplayName(context),
    raceId: context.race.id,
    classId: context.characterClass.id,
    genderId: context.gender.id,
    appearance: preview.appearance,
  };
  try {
    await state.characterPreviewStage.update(
      {
        character: actor,
        appearance: preview.appearance,
        world: preview.stageWorld,
      },
      { actorId: 'stage-preview' },
    );
    if (requestId !== state.characterPreviewStageRequestSeq) return;
  } catch (error) {
    if (requestId !== state.characterPreviewStageRequestSeq) return;
    $('#characterPreviewStageStatus').textContent = setStageFrameStatus(
      '#characterPreviewCanvas',
      { status: 'error', error: { message: error.message } },
      '新角色',
    );
  }
}

function updateCharacterSubmitState() {
  const context = selectedCharacterOptions();
  const button = $('#characterForm button[type="submit"]');
  if (!button) return;
  const complete = context
    && characterAllocationTotal() === context.race.bonus
    && Boolean(state.characterPreview);
  button.disabled = state.modalBusy || !complete;
}

function refreshCharacterAllocationState(schedulePreview) {
  const context = selectedCharacterOptions();
  if (!context) return;
  updateCharacterStatPreview(context);
  const remaining = context.race.bonus - characterAllocationTotal();
  const remainingLabel = $('#characterPointsLeft');
  remainingLabel.textContent = remaining === 0
    ? `已分配 ${context.race.bonus} 点`
    : `剩余 ${remaining} 点`;
  remainingLabel.classList.toggle('is-complete', remaining === 0);
  remainingLabel.classList.toggle('is-over', remaining < 0);
  if (remaining !== 0) {
    state.characterPreview = null;
    state.characterPreviewSeq += 1;
    clearTimeout(state.characterPreviewTimer);
    state.characterPreviewTimer = null;
    invalidatePreviewStage(
      '属性点尚未分配完整；分配完成后刷新真实 3D 预览',
    );
    $('#characterResourcesPreview').textContent = `请分配剩余 ${remaining} 点`;
    $('#characterLoadoutPreview').textContent = '点数完整后推演默认行装';
    updateCharacterSubmitState();
    return;
  }
  if (!schedulePreview) return;
  state.characterPreview = null;
  state.characterPreviewSeq += 1;
  clearTimeout(state.characterPreviewTimer);
  state.characterPreviewTimer = null;
  $('#characterResourcesPreview').textContent = '正在推演初始资源…';
  $('#characterLoadoutPreview').textContent = '读取默认装备与技能…';
  updateCharacterSubmitState();
  state.characterPreviewTimer = setTimeout(refreshCharacterPreview, 100);
}

async function refreshCharacterPreview() {
  const context = selectedCharacterOptions();
  if (!context || characterAllocationTotal() !== context.race.bonus) return;
  const requestId = ++state.characterPreviewSeq;
  const stageRequestId = ++state.characterPreviewStageRequestSeq;
  try {
    const preview = await api('/api/character-preview', {
      method: 'POST',
      body: {
        raceId: context.race.id,
        classId: context.characterClass.id,
        genderId: context.gender.id,
        starterVillageId: selectedStarterVillage()?.id,
        statAllocation: { ...state.characterAllocation },
      },
    });
    if (requestId !== state.characterPreviewSeq) return;
    state.characterPreview = preview;
    renderCharacterPreview(preview);
    updateCharacterPreviewCaption(context);
    void updateCharacterPreviewStage(preview, context, stageRequestId);
  } catch (error) {
    if (requestId !== state.characterPreviewSeq) return;
    state.characterPreview = null;
    $('#characterResourcesPreview').textContent = `推演失败：${error.message}`;
    $('#characterLoadoutPreview').textContent = '—';
    applyStageFrameState('#characterPreviewCanvas', { status: 'error' });
    $('#characterPreviewStageStatus').textContent =
      `建角推演失败：${error.message}`;
  }
  updateCharacterSubmitState();
}

function resetCharacterCreatorDraft() {
  state.characterPreview = null;
  state.characterPreviewSeq += 1;
  clearTimeout(state.characterPreviewTimer);
  state.characterPreviewTimer = null;
  state.starterVillageManualSelection = false;
  $('#characterName').value = '';
  for (const selector of [
    '#characterRace',
    '#characterClass',
    '#characterGender',
  ]) {
    const select = $(selector);
    if (select?.options.length) select.selectedIndex = 0;
  }
  const defaultRace = selectedCharacterOptions()?.race ?? null;
  if (defaultRace) {
    resetCharacterAllocation(defaultRace);
  } else {
    state.characterAllocation = Object.fromEntries(
      characterStatDefinitions.map(({ key }) => [key, 0]),
    );
  }
  const firstColor = $('#characterForm input[name="color"]');
  if (firstColor) firstColor.checked = true;
  invalidatePreviewStage('分配完属性后加载真实角色模型');
  resetPreviewStageCopy();
  $('#characterResourcesPreview').textContent = '—';
  $('#characterLoadoutPreview').textContent = '—';
  $('#characterFormMeta').textContent = '原版八族八职 · 三国新手村可选';
}

function populateCharacterCreator() {
  const options = state.characterOptions;
  if (!options) return;
  $('#characterFormMeta').textContent = '原版八族八职 · 三国新手村可选';
  const previousRaceId = Number($('#characterRace').value);
  const raceId = fillCharacterSelect(
    $('#characterRace'),
    options.races,
    (race) => `${race.name} · ${race.key} · ${race.bonus} 点`,
  );
  fillCharacterSelect(
    $('#characterClass'),
    options.classes,
    (characterClass) => `${characterClass.name} · ${characterClass.key}`,
  );
  fillCharacterSelect(
    $('#characterGender'),
    options.genders,
    (gender) => gender.name,
  );
  const context = selectedCharacterOptions();
  if (!context) return;
  const resetAllocationForRace = previousRaceId !== raceId
    || characterAllocationTotal() === 0;
  if (resetAllocationForRace) {
    resetCharacterAllocation(context.race);
    state.starterVillageManualSelection = false;
  }
  renderStarterVillageOptions({
    resetToRecommended: resetAllocationForRace
      || !state.starterVillageManualSelection,
  });
  invalidatePreviewStage('正在生成真实 3D 角色预览…');
  renderCharacterAllocationInputs();
  updateCharacterOriginLore(context);
  updateCharacterPreviewCaption(context);
  updateStarterVillageNote();
  refreshCharacterAllocationState(true);
}

$('#characterRace').addEventListener('change', () => {
  const context = selectedCharacterOptions();
  if (!context) return;
  renderStarterVillageOptions({
    resetToRecommended: !state.starterVillageManualSelection,
  });
  invalidatePreviewStage('种族已变化，正在生成新的 3D 预览…');
  resetCharacterAllocation(context.race);
  renderCharacterAllocationInputs();
  updateCharacterOriginLore(context);
  updateCharacterPreviewCaption(context);
  updateStarterVillageNote();
  refreshCharacterAllocationState(true);
});

$('#characterClass').addEventListener('change', () => {
  const context = selectedCharacterOptions();
  invalidatePreviewStage('职业已变化，正在生成新的 3D 预览…');
  updateCharacterOriginLore(context);
  updateCharacterPreviewCaption(context);
  updateStarterVillageNote();
  refreshCharacterAllocationState(true);
});

$('#characterGender').addEventListener('change', () => {
  const context = selectedCharacterOptions();
  invalidatePreviewStage('性别已变化，正在生成新的 3D 预览…');
  updateCharacterPreviewCaption(context);
  refreshCharacterAllocationState(true);
});

$('#characterStarterVillage').addEventListener('change', () => {
  state.starterVillageManualSelection = true;
  updateStarterVillageNote();
  updateCharacterPreviewCaption();
  invalidatePreviewStage('出生地已切换，正在生成对应地形背景的 3D 预览…');
  refreshCharacterAllocationState(true);
});

$('#characterName').addEventListener('input', () => {
  updateCharacterPreviewCaption();
});

$('#openCharacterCreate').addEventListener('click', () => {
  void openCharacterCreator();
});
$('#characterCreateBack').addEventListener('click', returnToLobbyFromCreate);
$('#characterCreateBackTop').addEventListener('click', returnToLobbyFromCreate);
$('#cancelDeleteCharacter').addEventListener('click', closeDeleteCharacterDialog);
$('#deleteCharacterForm').addEventListener('submit', deleteSelectedCharacter);
$('#deleteCharacterDialog').addEventListener('cancel', (event) => {
  if (state.deleteInFlight) event.preventDefault();
});
$('#deleteCharacterDialog').addEventListener('close', () => {
  if (!state.deleteInFlight) {
    state.pendingDeleteCharacterId = null;
  }
});

$('#lobbyStageRotateLeft').addEventListener('click', () => {
  state.lobbyStage?.orbitBy(-140, 0);
});
$('#lobbyStageRotateRight').addEventListener('click', () => {
  state.lobbyStage?.orbitBy(140, 0);
});
$('#lobbyStageZoomIn').addEventListener('click', () => {
  state.lobbyStage?.zoomBy(-120);
});
$('#lobbyStageZoomOut').addEventListener('click', () => {
  state.lobbyStage?.zoomBy(120);
});
$('#lobbyStageReset').addEventListener('click', () => {
  state.lobbyStage?.resetView();
});
$('#previewStageRotateLeft').addEventListener('click', () => {
  state.characterPreviewStage?.orbitBy(-140, 0);
});
$('#previewStageRotateRight').addEventListener('click', () => {
  state.characterPreviewStage?.orbitBy(140, 0);
});
$('#previewStageZoomIn').addEventListener('click', () => {
  state.characterPreviewStage?.zoomBy(-120);
});
$('#previewStageZoomOut').addEventListener('click', () => {
  state.characterPreviewStage?.zoomBy(120);
});
$('#previewStageReset').addEventListener('click', () => {
  state.characterPreviewStage?.resetView();
});
$('#lobbyStageEnter').addEventListener('click', () => {
  const character = selectedRosterCharacter();
  if (!character) return;
  selectRosterCharacter(character, { reloadStage: false });
  void enterWorld(character, $('#lobbyStageEnter'));
});

$('#characterForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.modalBusy) return;
  const context = selectedCharacterOptions();
  if (!context || characterAllocationTotal() !== context.race.bonus) {
    showToast('请先分配全部初始属性点');
    return;
  }
  const button = event.currentTarget.querySelector('button[type="submit"]');
  const color = event.currentTarget.querySelector('input[name="color"]:checked')?.value;
  const returnButtons = [
    $('#characterCreateBack'),
    $('#characterCreateBackTop'),
  ];
  const requestToken = state.token;
  state.modalBusy = true;
  updateCharacterSubmitState();
  for (const returnButton of returnButtons) returnButton.disabled = true;
  setBusy(button, true, '正在刻下姓名…');
  try {
    const result = await api('/api/characters', {
      method: 'POST',
      body: {
        name: $('#characterName').value,
        color,
        raceId: context.race.id,
        classId: context.characterClass.id,
        genderId: context.gender.id,
        starterVillageId: selectedStarterVillage()?.id,
        statAllocation: { ...state.characterAllocation },
      },
    });
    if (
      !requestToken
      || state.token !== requestToken
      || !state.user
    ) {
      return;
    }
    const starterVillage = result.character.origin?.starterVillage
      ?? selectedStarterVillage();
    state.selectedWorldId = result.character.worldId;
    state.selectedCharacterId = result.character.id;
    state.characters.push(result.character);
    resetCharacterCreatorDraft();
    renderStarterVillageOptions({ resetToRecommended: true });
    const resetContext = selectedCharacterOptions();
    if (resetContext) {
      renderCharacterAllocationInputs();
      updateCharacterOriginLore(resetContext);
      updateCharacterPreviewCaption(resetContext);
      updateStarterVillageNote();
      refreshCharacterAllocationState(false);
    }
    showView('lobby');
    window.scrollTo(0, 0);
    renderCharacters();
    void activateSelectedLobbyCharacter();
    showToast(
      `冒险者「${result.character.name}」已加入名册 · ${result.character.race.name}${result.character.class.name} · HP ${result.character.hp} · 出生于 ${starterVillage?.countryName ?? ''}·${starterVillage?.villageName ?? ''}`,
    );
  } catch (error) {
    showToast(error.message);
  } finally {
    state.modalBusy = false;
    for (const returnButton of returnButtons) returnButton.disabled = false;
    setBusy(button, false);
    updateCharacterSubmitState();
  }
});

function setWorldEntryButtonsBusy(busy, activeButton = null) {
  const buttons = [
    ...document.querySelectorAll('#characterList .enter-button'),
    $('#lobbyStageEnter'),
  ].filter(Boolean);
  for (const button of buttons) {
    if (!button.dataset.label) {
      button.dataset.label = button.textContent;
    }
    button.disabled = busy;
    button.textContent = busy && button === activeButton
      ? '正在开启传送门…'
      : button.dataset.label;
  }
}

async function enterWorld(character, button) {
  if (!character || state.enteringWorld) return;
  state.enteringWorld = true;
  setWorldEntryButtonsBusy(true, button);
  try {
    const result = await api('/api/tickets', {
      method: 'POST',
      body: { characterId: character.id },
    });
    connectGameSocket(result.ticket);
  } catch (error) {
    state.enteringWorld = false;
    setWorldEntryButtonsBusy(false);
    showToast(error.message);
  }
}

function websocketUrl() {
  const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${scheme}://${location.host}/ws`;
}

function sendEnvelope(type, payload = {}) {
  if (!state.ws || state.ws.readyState !== WebSocket.OPEN) return false;
  state.wsSeq += 1;
  state.ws.send(JSON.stringify({ v: 1, type, seq: state.wsSeq, payload }));
  return true;
}

function connectGameSocket(ticket) {
  if (state.ws) {
    state.intentionalClose = true;
    state.ws.close(1000);
  }
  state.intentionalClose = false;
  state.wsSeq = 0;
  state.inputSeq = 0;
  state.lastMoveVector = '0,0';
  const socket = new WebSocket(websocketUrl());
  state.ws = socket;
  socket.addEventListener('open', () => {
    sendEnvelope('session.redeem', { ticket });
  });
  socket.addEventListener('message', (event) => {
    if (state.ws !== socket) return;
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    handleSocketMessage(message);
  });
  socket.addEventListener('close', (event) => {
    if (state.ws !== socket) return;
    const wasIntentional = state.intentionalClose;
    cleanupGame();
    if (!wasIntentional) {
      if (event.reason && event.reason !== 'left_world') {
        showToast(event.reason || '与世界的连接中断');
      }
      enterLobby();
    }
  });
}

function handleSocketMessage(message) {
  if (!message || message.v !== 1) return;
  const payload = message.payload || {};
  switch (message.type) {
    case 'session.ready':
      startGameSession(payload);
      break;
    case 'travel.arrived':
      handleTravelArrived(payload);
      break;
    case 'world.snapshot':
      applyWorldSnapshot(payload);
      break;
    case 'chat.event':
      appendChatMessage(payload, false);
      break;
    case 'player.updated':
      applyPlayerPayload(payload.player);
      break;
    case 'player.died':
      handlePlayerDied(payload);
      break;
    case 'player.respawned':
      handlePlayerRespawned(payload);
      break;
    case 'combat.reward':
      handleCombatReward(payload);
      break;
    case 'combat.event':
      handleCombatEvent(payload);
      break;
    case 'skill.learned':
      handleSkillLearned(payload);
      break;
    case 'npc.dialog':
      handleNpcDialog(payload);
      break;
    case 'shop.updated':
      handleShopUpdated(payload);
      break;
    case 'quest.updated':
      handleQuestUpdated(payload);
      break;
    case 'pong':
      if (state.pingSentAt) {
        $('#hudPing').textContent = `${Math.max(0, Date.now() - state.pingSentAt)} ms`;
        state.pingSentAt = 0;
      }
      break;
    case 'error':
      handleServerError(payload);
      break;
    default:
      break;
  }
}

function normalizeLearnedSkills(raw) {
  if (!Array.isArray(raw)) return [];
  const entries = [];
  for (const item of raw) {
    const skillId = Number(
      item && typeof item === 'object' ? item.skillId ?? item.id : item,
    );
    const level = Number(item && typeof item === 'object' ? item.level ?? 1 : 1);
    if (Number.isSafeInteger(skillId) && skillId > 0) {
      entries.push({
        skillId,
        level: Number.isSafeInteger(level) && level > 0 ? level : 1,
      });
    }
  }
  return entries;
}

function registerSkillNames(player) {
  if (!player || typeof player !== 'object') return;
  for (const skill of player.learnableSkills || []) {
    const id = Number(skill.skillId ?? skill.id);
    if (Number.isSafeInteger(id) && id > 0 && skill.name) {
      state.skillNames.set(id, skill.name);
    }
  }
  if (player.skill && typeof player.skill === 'object') {
    const id = Number(player.skill.skillId ?? player.skill.id);
    if (Number.isSafeInteger(id) && id > 0 && player.skill.name) {
      state.skillNames.set(id, player.skill.name);
    }
  }
}

function ensureSkillNames(ids) {
  for (const rawId of ids) {
    const skillId = Number(rawId);
    if (
      !Number.isSafeInteger(skillId)
      || skillId < 1
      || state.skillNames.has(skillId)
      || state.skillNameRequests.has(skillId)
    ) {
      continue;
    }
    state.skillNameRequests.add(skillId);
    api(`/api/skills/${skillId}`)
      .then((result) => {
        if (result?.skill?.name) {
          state.skillNames.set(skillId, result.skill.name);
        }
      })
      .catch(() => {})
      .finally(() => {
        state.skillNameRequests.delete(skillId);
        renderActionBar();
        refreshActionBarState();
        if (state.drawerOpen === 'character') renderCharacterDrawer();
      });
  }
}

function ensurePlayerSkillNames(player = state.playerInfo) {
  const learned = normalizeLearnedSkills(player?.learnedSkills);
  const learnableIds = (player?.learnableSkills || [])
    .map((skill) => Number(skill.skillId ?? skill.id))
    .filter(Number.isSafeInteger);
  ensureSkillNames([...learned.map((entry) => entry.skillId), ...learnableIds]);
}

function sameActorId(left, right) {
  if (left === null || left === undefined || right === null || right === undefined) {
    return false;
  }
  return String(left) === String(right);
}

function finiteNumberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function setDeathBackgroundInert(inert) {
  const gameView = $('#gameView');
  if (!gameView) return;
  for (const child of gameView.children) {
    if (child.id === 'deathOverlay') continue;
    if (inert) child.setAttribute('inert', '');
    else child.removeAttribute('inert');
  }
}

function resetHitFeedback() {
  clearTimeout(state.hitFeedbackTimer);
  state.hitFeedbackTimer = null;
  state.hitFeedbackPhase = 0;
  state.selfHitUntil = 0;
  $('#playerDamageFlash')?.classList.remove('is-active', 'is-active-alt');
  const number = $('#playerDamageNumber');
  if (number) number.textContent = '';
  $('.hud-character')?.classList.remove(
    'is-hit',
    'is-dodging',
    'is-miss',
    'is-defeat',
    'is-hit-alt',
    'is-dodging-alt',
    'is-miss-alt',
    'is-defeat-alt',
  );
}

function triggerPlayerDamageFeedback({
  damage = 0,
  critical = false,
  dodged = false,
  missed = false,
  defeated = false,
} = {}) {
  const layer = $('#playerDamageFlash');
  const number = $('#playerDamageNumber');
  const hud = $('.hud-character');
  if (!layer || !number) return;
  const evaded = missed || dodged;
  const roundedDamage = Math.max(0, Math.round(Number(damage) || 0));
  const tone = missed
    ? 'miss'
    : dodged
      ? 'dodge'
      : defeated
        ? 'defeat'
        : 'hit';
  layer.dataset.tone = tone;
  number.textContent = missed
    ? '未命中'
    : dodged
      ? '闪避'
      : defeated
        ? `-${roundedDamage}${critical ? '!' : ''} · 阵亡`
        : `-${roundedDamage}${critical ? '!' : ''}`;
  const alternate = state.hitFeedbackPhase === 1;
  state.hitFeedbackPhase = alternate ? 0 : 1;
  const activeClass = alternate ? 'is-active-alt' : 'is-active';
  layer.classList.remove('is-active', 'is-active-alt');
  hud?.classList.remove(
    'is-hit',
    'is-dodging',
    'is-miss',
    'is-defeat',
    'is-hit-alt',
    'is-dodging-alt',
    'is-miss-alt',
    'is-defeat-alt',
  );
  layer.classList.add(activeClass);
  if (hud) {
    const hudClass = missed
      ? (alternate ? 'is-miss-alt' : 'is-miss')
      : dodged
        ? (alternate ? 'is-dodging-alt' : 'is-dodging')
        : defeated
          ? (alternate ? 'is-defeat-alt' : 'is-defeat')
          : (alternate ? 'is-hit-alt' : 'is-hit');
    hud.classList.add(hudClass);
  }
  if (!evaded) state.selfHitUntil = Date.now() + 420;
  clearTimeout(state.hitFeedbackTimer);
  state.hitFeedbackTimer = setTimeout(() => {
    layer.classList.remove('is-active', 'is-active-alt');
    number.textContent = '';
    hud?.classList.remove(
      'is-hit',
      'is-dodging',
      'is-miss',
      'is-defeat',
      'is-hit-alt',
      'is-dodging-alt',
      'is-miss-alt',
      'is-defeat-alt',
    );
    state.hitFeedbackTimer = null;
    state.selfHitUntil = 0;
  }, evaded ? 480 : defeated ? 760 : 620);
}

function stopDeathCountdown() {
  if (state.deathCountdownTimer !== null) {
    clearInterval(state.deathCountdownTimer);
    state.deathCountdownTimer = null;
  }
}

function respawnRemainingMs(now = Date.now()) {
  const respawnAt = finiteNumberOrNull(state.respawnAt);
  return respawnAt === null ? 0 : Math.max(0, respawnAt - now);
}

function updateDeathCountdown() {
  if (!state.dead) return;
  const remainingMs = respawnRemainingMs();
  const ready = remainingMs <= 0;
  const label = $('#deathCountdownLabel');
  const countdown = $('#deathCountdown');
  const button = $('#deathRespawnButton');
  if (label) {
    label.textContent = ready
      ? state.respawnPending
        ? '灵魂正在归位'
        : '灵魂已凝聚，可立即复活'
      : '灵魂归位中';
  }
  if (countdown) {
    countdown.textContent = `${(remainingMs / 1000).toFixed(1)}s`;
  }
  if (button) {
    button.disabled = !ready || state.respawnPending;
    button.textContent = state.respawnPending
      ? '正在复活…'
      : ready
        ? '立即复活'
        : `复活准备中 ${(remainingMs / 1000).toFixed(1)}s`;
  }
}

function startDeathCountdown() {
  stopDeathCountdown();
  updateDeathCountdown();
  state.deathCountdownTimer = setInterval(updateDeathCountdown, 100);
}

function describeDeathCause(cause) {
  if (!cause || typeof cause !== 'object') {
    return '你的生命已耗尽，灵魂正在返回当前地图的安全复活点。';
  }
  const attacker = cause.attackerName || '未知敌人';
  const damage = finiteNumberOrNull(cause.damage);
  return damage === null
    ? `你被 ${attacker} 击倒，灵魂正在返回当前地图的安全复活点。`
    : `你被 ${attacker} 击倒（${Math.round(damage)} 点伤害），灵魂正在返回当前地图的安全复活点。`;
}

function showDeathOverlay() {
  if (!state.dead) return;
  const overlay = $('#deathOverlay');
  if (!overlay) return;
  const wasHidden = overlay.hidden;
  const cause = $('#deathCause');
  if (cause) cause.textContent = describeDeathCause(state.respawnCause);
  overlay.hidden = false;
  $('#gameView')?.classList.add('is-self-dead');
  setDeathBackgroundInert(true);
  startDeathCountdown();
  refreshActionBarState();
  if (wasHidden) {
    $('#deathOverlayCard')?.focus({ preventScroll: true });
  }
}

function hideDeathOverlay() {
  stopDeathCountdown();
  state.dead = false;
  state.respawnAt = null;
  state.respawnPending = false;
  state.respawnCause = null;
  const overlay = $('#deathOverlay');
  const overlayHadFocus = Boolean(
    overlay && overlay.contains(document.activeElement),
  );
  if (overlay) overlay.hidden = true;
  if (overlayHadFocus) document.activeElement?.blur?.();
  $('#gameView')?.classList.remove('is-self-dead');
  setDeathBackgroundInert(false);
  resetHitFeedback();
  refreshActionBarState();
}

function restoreAliveState({
  x = null,
  y = null,
  reason = null,
  announce = false,
} = {}) {
  const self = state.players.get(state.selfId);
  const nextX = finiteNumberOrNull(x);
  const nextY = finiteNumberOrNull(y);
  if (self) {
    clearActorAnimation(self);
    if (nextX !== null) {
      self.x = nextX;
      self.rx = nextX;
    }
    if (nextY !== null) {
      self.y = nextY;
      self.ry = nextY;
    }
    resetActorMotion(self, performance.now());
  }
  hideDeathOverlay();
  clearMovement();
  state.attackReadyAt = 0;
  state.skillReadyAt.clear();
  state.pendingCombat = null;
  state.selectedTarget = null;
  state.hoveredTarget = null;
  updateTargetPanel();
  updateHud();
  if (state.renderer && state.gameReady) {
    state.renderer.setActors(actorSnapshot());
  }
  drawMinimap();
  if (announce) {
    const reasonText = reason === 'auto'
      ? '系统已将你送回当前地图的安全复活点'
      : reason === 'reconnect'
        ? '你已在当前地图的安全复活点重新苏醒'
        : '你在当前地图的安全复活点重新苏醒';
    appendCombatMessage(`${reasonText}，生命、法力与耐力已恢复。`, 'is-heal');
    showToast(reasonText);
  }
}

function applyPlayerPayload(player, { syncLifecycle = true } = {}) {
  if (!player || typeof player !== 'object' || !state.playerInfo) return;
  const wasDead = state.dead;
  state.playerInfo = { ...state.playerInfo, ...player };
  registerSkillNames(player);
  const self = state.players.get(state.selfId);
  if (self) {
    Object.assign(self, {
      name: player.name ?? self.name,
      color: player.color ?? self.color,
      level: player.level ?? self.level,
      xp: player.xp ?? self.xp ?? 0,
      gold: player.gold ?? self.gold ?? 0,
      hp: player.hp ?? self.hp,
      maxHp: player.maxHp ?? self.maxHp,
      mp: player.mp ?? self.mp,
      maxMp: player.maxMp ?? self.maxMp,
      sp: player.sp ?? self.sp,
      maxSp: player.maxSp ?? self.maxSp,
      raceId: player.raceId ?? self.raceId,
      classId: player.classId ?? self.classId,
      genderId: player.genderId ?? self.genderId,
    });
    if (Object.hasOwn(player, 'appearance')) {
      self.appearance = player.appearance;
    }
    const nextX = finiteNumberOrNull(player.x);
    const nextY = finiteNumberOrNull(player.y);
    if (nextX !== null) {
      self.x = nextX;
      if (wasDead || player.dead === false) self.rx = nextX;
    }
    if (nextY !== null) {
      self.y = nextY;
      if (wasDead || player.dead === false) self.ry = nextY;
    }
    if (nextX !== null || nextY !== null) {
      resetSelfPrediction(self);
    }
  }
  if (syncLifecycle && typeof player.dead === 'boolean') {
    if (player.dead) {
      state.dead = true;
      const respawnAt = finiteNumberOrNull(player.respawnAt);
      if (respawnAt !== null) state.respawnAt = respawnAt;
      if (!wasDead) {
        state.respawnPending = false;
        state.respawnCause = player.deathCause ?? state.respawnCause;
        state.respawnDelayMs = Math.max(
          0,
          (state.respawnAt ?? Date.now()) - Date.now(),
        );
      }
      showDeathOverlay();
    } else if (wasDead || $('#deathOverlay')?.hidden === false) {
      restoreAliveState({ x: player.x, y: player.y, announce: false });
    }
  }
  ensurePlayerSkillNames(player);
  updateHud();
  renderActionBar();
  refreshActionBarState();
  if (state.drawerOpen === 'character') renderCharacterDrawer();
  if (state.npcDialog) updateNpcDialogDynamic();
}

function handlePlayerDied(payload = {}) {
  const at = finiteNumberOrNull(payload.at) ?? Date.now();
  const respawnDelayMs = Math.max(
    0,
    finiteNumberOrNull(payload.respawnDelayMs)
      ?? Math.max(0, (finiteNumberOrNull(payload.respawnAt) ?? at + 3000) - at),
  );
  const respawnAt = finiteNumberOrNull(payload.respawnAt) ?? at + respawnDelayMs;
  const cause = payload.cause && typeof payload.cause === 'object'
    ? { ...payload.cause }
    : null;
  const self = state.players.get(state.selfId);
  if (self) {
    self.hp = 0;
    self.dead = true;
    triggerActorAnimation(self, 'death');
  }
  if (state.playerInfo) {
    state.playerInfo.hp = 0;
    state.playerInfo.dead = true;
    state.playerInfo.respawnAt = respawnAt;
  }
  clearMovement({ allowWhileDead: true });
  state.dead = true;
  state.respawnAt = respawnAt;
  state.respawnDelayMs = respawnDelayMs;
  state.respawnPending = false;
  state.respawnCause = cause;
  state.pendingCombat = null;
  state.attackReadyAt = 0;
  state.skillReadyAt.clear();
  state.cameraDrag = null;
  state.pointerDown = null;
  $('#touchJoystick')?.classList.remove('is-active');
  $('#gameCanvas').classList.remove('is-dragging');
  $('#gameCanvas').style.cursor = '';
  resetGameMenus();
  state.selectedTarget = null;
  state.hoveredTarget = null;
  updateTargetPanel();
  if (payload.player && typeof payload.player === 'object') {
    applyPlayerPayload({
      ...payload.player,
      hp: 0,
      dead: true,
      respawnAt,
    }, { syncLifecycle: false });
  }
  updateHud();
  renderActionBar();
  if (self) self.hp = 0;
  if (state.playerInfo) {
    state.playerInfo.hp = 0;
    state.playerInfo.dead = true;
    state.playerInfo.respawnAt = respawnAt;
  }
  showDeathOverlay();
  const attacker = cause?.attackerName || '敌对生物';
  appendCombatMessage(`你被 ${attacker} 击倒，正在等待复活。`, 'is-defeat');
}

function handlePlayerRespawned(payload = {}) {
  const player = payload.player && typeof payload.player === 'object'
    ? { ...payload.player }
    : {};
  const hp = finiteNumberOrNull(payload.hp) ?? finiteNumberOrNull(player.hp);
  const maxHp = finiteNumberOrNull(payload.maxHp)
    ?? finiteNumberOrNull(player.maxHp);
  if (hp !== null) player.hp = hp;
  if (maxHp !== null) player.maxHp = maxHp;
  player.dead = false;
  player.respawnAt = null;
  applyPlayerPayload(player, { syncLifecycle: false });
  restoreAliveState({
    x: finiteNumberOrNull(payload.x) ?? finiteNumberOrNull(player.x),
    y: finiteNumberOrNull(payload.y) ?? finiteNumberOrNull(player.y),
    reason: payload.reason ?? null,
    announce: true,
  });
}

function sendRespawnRequest() {
  if (!state.dead || state.respawnPending) return;
  if (respawnRemainingMs() > 0) {
    updateDeathCountdown();
    return;
  }
  if (!sendEnvelope('player.respawn', {})) {
    showToast('世界连接尚未就绪，无法复活');
    return;
  }
  state.respawnPending = true;
  updateDeathCountdown();
}

function appendCombatMessage(text, tone = '') {
  const container = $('#chatMessages');
  if (!container) return;
  const line = document.createElement('div');
  line.className = ['chat-line', 'is-combat', tone].filter(Boolean).join(' ');
  line.textContent = text;
  container.append(line);
  while (container.children.length > 60) {
    container.firstElementChild.remove();
  }
  container.scrollTop = container.scrollHeight;
}

function describeCombatEvent(payload, feedback = null) {
  const attacker = payload.attackerName || '未知单位';
  const target = payload.targetName || '目标';
  const attackerIsSelf = sameActorId(payload.attackerId, state.selfId);
  const targetIsSelf = sameActorId(payload.targetId, state.selfId);
  const missed = feedback?.missed === true;
  const dodged = feedback?.dodged === true;
  const incomingAttack = targetIsSelf
    && !attackerIsSelf
    && payload.effectKind !== 'heal';
  if (incomingAttack) {
    if (missed) {
      return `${attacker} 的攻击未命中你`;
    }
    if (dodged || payload.hit === false) {
      return `你闪避了 ${attacker} 的攻击`;
    }
    const critical = payload.critical ? '暴击' : '';
    const source = payload.kind === 'skill' && payload.skillName
      ? `${attacker} 的 ${payload.skillName}`
      : `${attacker} 的`;
    const damageText = `你受到 ${source} ${payload.damage || 0} 点${critical}伤害`;
    return payload.defeated ? `${damageText}，生命归零` : damageText;
  }
  if (payload.effectKind === 'heal') {
    return `${payload.skillName || attacker} 恢复了 ${payload.heal || 0} 点生命`;
  }
  if (missed) {
    return `${attacker} 对 ${target} 的攻击未命中`;
  }
  if (dodged || payload.hit === false) {
    return `${attacker} 对 ${target} 的攻击落空`;
  }
  const critical = payload.critical ? '暴击' : '';
  const action = payload.kind === 'skill'
    ? payload.skillName || '技能'
    : `${attacker} 的攻击`;
  const damageText = payload.kind === 'skill'
    ? `${action}对 ${target} 造成 ${payload.damage || 0} 点${critical}伤害`
    : `${action}对 ${target} 造成 ${payload.damage || 0} 点${critical}伤害`;
  return payload.defeated ? `${damageText}，击败了 ${target}` : damageText;
}

function handleCombatEvent(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return;
  const feedback = buildCombatFeedback(payload, {
    selfId: state.selfId,
    magicVisualResolver: state.magicVisualResolver,
  });
  const attackerIsSelf = sameActorId(payload.attackerId, state.selfId);
  const targetIsSelf = sameActorId(payload.targetId, state.selfId);
  const incomingAttack = targetIsSelf
    && !attackerIsSelf
    && payload.effectKind !== 'heal';
  const missed = feedback?.missed === true;
  const dodged = feedback?.dodged === true;
  const defeated = feedback?.defeated === true;
  const attacker = resolveActor(payload.attackerId);
  const actor = resolveActor(payload.targetId);
  if (feedback) combatFeedback.play(feedback);
  if (attacker) {
    triggerActorAnimation(
      attacker,
      payload.effectKind === 'heal' || payload.kind === 'skill'
        ? 'cast'
        : 'attack',
    );
  }
  if (actor && !sameActorId(payload.attackerId, payload.targetId)) {
    if (defeated) {
      actor.dead = true;
      triggerActorAnimation(actor, 'death');
      if (actor.entityKind === 'mob') {
        actor.deathExpiresAt = performance.now() + MOB_DEATH_LINGER_MS;
        state.mobs.delete(actor.id);
        state.dyingMobs.set(actor.id, actor);
      }
    } else if (!missed && !dodged) {
      triggerActorAnimation(actor, 'hit');
    }
  }
  if (actor) {
    actor.hp = payload.targetHp ?? actor.hp;
    actor.maxHp = payload.targetMaxHp ?? actor.maxHp;
  }
  if (targetIsSelf && state.playerInfo) {
    if (finiteNumberOrNull(payload.targetHp) !== null) {
      state.playerInfo.hp = payload.targetHp;
    }
    if (finiteNumberOrNull(payload.targetMaxHp) !== null) {
      state.playerInfo.maxHp = payload.targetMaxHp;
    }
  }
  if (
    payload.mpAfter !== undefined
    && state.playerInfo
    && attackerIsSelf
  ) {
    state.playerInfo.mp = payload.mpAfter;
    const self = state.players.get(state.selfId);
    if (self) self.mp = payload.mpAfter;
  }
  if (incomingAttack) {
    if (!state.dead && feedback) {
      triggerPlayerDamageFeedback({
        damage: feedback.damage,
        critical: feedback.critical,
        dodged: feedback.dodged,
        missed: feedback.missed,
        defeated: feedback.defeated,
      });
    }
    const tone = defeated
      ? 'is-defeat'
      : missed
        ? 'is-miss'
        : dodged
          ? 'is-dodge'
          : payload.critical
            ? 'is-critical'
            : 'is-hit';
    appendCombatMessage(describeCombatEvent(payload, feedback), tone);
  } else if (attackerIsSelf) {
    state.pendingCombat = null;
    const tone = defeated
      ? 'is-defeat'
      : payload.effectKind === 'heal'
        ? 'is-heal'
        : missed
          ? 'is-miss'
          : dodged
            ? 'is-dodge'
            : payload.critical
              ? 'is-critical'
              : '';
    appendCombatMessage(describeCombatEvent(payload, feedback), tone);
  }
  if (payload.defeated && attackerIsSelf && !targetIsSelf) {
    state.selectedTarget = null;
    state.hoveredTarget = null;
    updateTargetPanel();
  } else {
    updateTargetPanel();
  }
  updateHud();
  refreshActionBarState();
}

function handleCombatReward(payload) {
  state.pendingCombat = null;
  if (payload.player) applyPlayerPayload(payload.player);
  const rewards = [];
  if (payload.xp) rewards.push(`${payload.xp} 经验`);
  if (payload.gold) rewards.push(`${payload.gold} 金币`);
  if (payload.drops?.length) {
    const names = payload.drops.map((drop) => (
      drop.quantity > 1 ? `${drop.name} ×${drop.quantity}` : drop.name
    ));
    rewards.push(`掉落 ${names.join('、')}`);
  }
  const awardedSkillPoints = Number(payload.skillPointsAwarded) || 0;
  const levelText = payload.leveledUp
    ? `，升至 Lv.${payload.level}${awardedSkillPoints > 0 ? `，获得 ${awardedSkillPoints} 点技能点` : ''}`
    : '';
  const line = `击败 ${payload.mobName || '目标'}：${rewards.join('、') || '完成战斗'}${levelText}`;
  appendCombatMessage(line, payload.leveledUp ? 'is-levelup' : 'is-reward');
  showToast(line, 3800);
  if (payload.skippedDrops?.length) {
    appendCombatMessage(
      `背包已满，${payload.skippedDrops.length} 件掉落未拾取`,
      'is-warning',
    );
  }
  if (state.drawerOpen === 'inventory') reloadInventoryDrawer();
  if (state.drawerOpen === 'character') renderCharacterDrawer();
}

function handleSkillLearned(payload) {
  state.pendingLearnSkillId = null;
  registerSkillNames({ skill: payload.skill });
  if (state.playerInfo) {
    state.playerInfo.skillPoints = payload.skillPoints ?? state.playerInfo.skillPoints;
    state.playerInfo.learnedSkills = payload.learnedSkills ?? state.playerInfo.learnedSkills;
    state.playerInfo.learnableSkills = (state.playerInfo.learnableSkills || []).filter(
      (skill) => Number(skill.skillId ?? skill.id) !== Number(payload.skill?.id),
    );
  }
  if (payload.skill?.id) ensureSkillNames([payload.skill.id]);
  const self = state.players.get(state.selfId);
  if (self && payload.skillPoints !== undefined) {
    self.skillPoints = payload.skillPoints;
  }
  const skillName = payload.skill?.name || `技能 #${payload.skill?.id ?? '?'}`;
  appendCombatMessage(`习得 ${skillName}（剩余 ${payload.skillPoints ?? 0} 技能点）`, 'is-skill');
  showToast(`已习得技能：${skillName}`);
  updateHud();
  renderActionBar();
  refreshActionBarState();
  if (state.drawerOpen === 'character') renderCharacterDrawer();
}

function normalizeQuestList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((quest) => quest && typeof quest === 'object')
    .map((quest) => ({
      ...quest,
      id: String(quest.id ?? quest.questId ?? ''),
      progress: quest.progress && typeof quest.progress === 'object'
        ? { ...quest.progress }
        : {},
    }))
    .filter((quest) => quest.id);
}

function mergeQuestList(raw) {
  if (!Array.isArray(raw)) return;
  const incoming = normalizeQuestList(raw);
  if (incoming.length === 0) return;
  const byId = new Map(state.quests.map((quest) => [quest.id, quest]));
  for (const quest of incoming) {
    byId.set(quest.id, {
      ...(byId.get(quest.id) || {}),
      ...quest,
    });
  }
  state.quests = Array.from(byId.values());
}

function npcRoleEntries(roles) {
  if (!roles || typeof roles !== 'object') return [];
  return Object.entries(roles)
    .filter(([, value]) => Number.isSafeInteger(Number(value)) && Number(value) > 0)
    .map(([role, value]) => ({
      role,
      value: Number(value),
      label: npcRoleLabels[role] || role,
    }));
}

function hasNpcRole(roles, role) {
  return Number.isSafeInteger(Number(roles?.[role])) && Number(roles?.[role]) > 0;
}

function npcInteractLabel(roles) {
  const merchant = hasNpcRole(roles, 'merchantId');
  const quester = hasNpcRole(roles, 'questerId');
  if (merchant && quester) return '交易 / 任务 / 对话';
  if (merchant) return '交易 / 对话';
  if (quester) return '任务 / 对话';
  return '交互';
}

function questProgressText(quest) {
  const current = Math.max(0, Number(quest?.progress?.kills ?? 0));
  const target = Math.max(1, Number(quest?.objective?.count ?? 3));
  return `击退敌对生物 ${Math.min(current, target)} / ${target}`;
}

function questRewardText(quest) {
  const reward = quest?.reward || {};
  const parts = [];
  if (Number(reward.gold) > 0) parts.push(`${Number(reward.gold)} 金币`);
  if (Number(reward.xp) > 0) parts.push(`${Number(reward.xp)} 经验`);
  if (Array.isArray(reward.items) && reward.items.length > 0) {
    parts.push(`物品 ${reward.items.length} 件`);
  }
  return parts.join(' · ') || '奖励以服务端结算为准';
}

function updateQuestHud() {
  const element = $('#objectiveQuest');
  if (!element) return;
  const quests = state.quests;
  const current = quests.find((quest) => quest.status === 'ready')
    || quests.find((quest) => quest.status === 'active')
    || quests.find((quest) => quest.status === 'rewarded')
    || quests[0]
    || null;
  if (!current) {
    element.textContent = '任务：前往 Zone 199 与真实 Quester NPC 交谈';
    return;
  }
  const title = current.title || '临时试炼';
  if (current.status === 'ready') {
    element.textContent = `任务：${title} · 可返回原版 Quester 交付`;
  } else if (current.status === 'active') {
    element.textContent = `任务：${title} · ${questProgressText(current)}`;
  } else if (current.status === 'rewarded') {
    element.textContent = `任务：${title} · 已完成`;
  } else {
    element.textContent = `任务：${title} · 可接取（需与 Quester 对话）`;
  }
}

function updateNpcDialogDynamic() {
  if (!state.npcDialog) return;
  const gold = $('#npcDialogGold');
  if (gold) {
    gold.textContent = String(
      Number.isFinite(Number(state.playerInfo?.gold))
        ? Number(state.playerInfo.gold)
        : 0,
    );
  }
}

function npcDialogFocusableElements() {
  const dialog = $('#npcDialog');
  if (!dialog) return [];
  return Array.from(
    dialog.querySelectorAll(
      'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => (
    !element.disabled
    && !element.hidden
    && element.getAttribute('aria-hidden') !== 'true'
    && element.getClientRects().length > 0
  ));
}

function trapNpcDialogFocus(event) {
  const dialog = $('#npcDialog');
  const focusable = npcDialogFocusableElements();
  if (focusable.length === 0) {
    event.preventDefault();
    $('#npcDialogClose').focus({ preventScroll: true });
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (!dialog.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus({ preventScroll: true });
  } else if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus({ preventScroll: true });
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus({ preventScroll: true });
  }
}

function setNpcDialogBackgroundInert(inert) {
  const gameView = $('#gameView');
  if (!gameView) return;
  for (const child of gameView.children) {
    if (child.id === 'npcDialog') continue;
    if (inert) child.setAttribute('inert', '');
    else child.removeAttribute('inert');
  }
}

function handleNpcDialog(payload) {
  state.npcDialogPending = false;
  state.shopPendingKey = null;
  state.questPendingKey = null;
  const dialogElement = $('#npcDialog');
  const wasOpen = Boolean(state.npcDialog) && !dialogElement.hidden;
  if (!wasOpen) {
    const activeElement = document.activeElement;
    state.npcDialogReturnFocus = (
      activeElement instanceof HTMLElement && activeElement !== document.body
    )
      ? activeElement
      : null;
  }
  const target = resolveActor(payload.targetId) || state.selectedTarget;
  const roles = payload.roles && typeof payload.roles === 'object'
    ? payload.roles
    : (target?.roles || {});
  if (Array.isArray(payload.quests)) mergeQuestList(payload.quests);
  const quests = Array.isArray(payload.quests)
    ? normalizeQuestList(payload.quests)
    : (hasNpcRole(roles, 'questerId') ? state.quests : []);
  state.npcDialog = {
    ...payload,
    targetId: payload.targetId ?? target?.id,
    npcName: payload.npcName || target?.name || '城镇 NPC',
    mobId: payload.mobId ?? target?.mobId ?? null,
    roles,
    originalSay: Array.isArray(payload.originalSay)
      ? payload.originalSay
      : (Array.isArray(payload.says) ? payload.says : []),
    quests,
  };
  clearMovement();
  dialogElement.hidden = false;
  setNpcDialogBackgroundInert(true);
  renderNpcDialog({ resetScroll: !wasOpen });
  $('#npcDialogClose').focus({ preventScroll: true });
  updateTargetPanel();
  updateQuestHud();
}

function closeNpcDialog({ restoreFocus = true } = {}) {
  const returnFocus = state.npcDialogReturnFocus;
  state.npcDialog = null;
  state.npcDialogPending = false;
  state.npcDialogReturnFocus = null;
  state.shopPendingKey = null;
  state.questPendingKey = null;
  setNpcDialogBackgroundInert(false);
  $('#npcDialog').hidden = true;
  updateTargetPanel();
  if (!restoreFocus) return;
  const fallback = $('#targetInteract');
  const fallbackFocus = !fallback.hidden && !fallback.disabled ? fallback : null;
  const restoredFocus = (
    returnFocus
    && returnFocus.isConnected
    && !returnFocus.closest('[hidden]')
    && !returnFocus.disabled
  )
    ? returnFocus
    : fallbackFocus;
  restoredFocus?.focus({ preventScroll: true });
}

function createNpcDialogSection(parent, title) {
  const section = document.createElement('section');
  section.className = 'npc-dialog-section';
  appendTextElement(section, 'h3', '', title);
  parent.append(section);
  return section;
}

function acceptQuestFromNpc(quest) {
  if (state.questPendingKey !== null || !state.npcDialog) return;
  const targetId = state.npcDialog.targetId;
  if (!sendEnvelope('quest.accept', { targetId, questId: quest.id })) {
    showToast('世界连接尚未就绪');
    return;
  }
  state.questPendingKey = `accept:${quest.id}`;
  renderNpcDialog();
}

function turnInQuestFromNpc(quest) {
  if (state.questPendingKey !== null || !state.npcDialog) return;
  const targetId = state.npcDialog.targetId;
  if (!sendEnvelope('quest.turnIn', { targetId, questId: quest.id })) {
    showToast('世界连接尚未就绪');
    return;
  }
  state.questPendingKey = `turnIn:${quest.id}`;
  renderNpcDialog();
}

function buyFromNpc(offer, quantity, input) {
  if (state.shopPendingKey !== null || !state.npcDialog?.shop) return;
  const maxQuantity = Math.max(1, Number(offer.maxQuantity ?? 1));
  const amount = Number(quantity);
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > maxQuantity) {
    showToast(`购买数量必须为 1 到 ${maxQuantity} 的整数`);
    if (input) input.value = '1';
    return;
  }
  const itemId = Number(offer.itemId ?? offer.itemKey);
  if (!Number.isSafeInteger(itemId) || itemId < 1) {
    showToast('商品编号无效');
    return;
  }
  const merchantId = Number(state.npcDialog.shop.merchantId);
  if (!sendEnvelope('shop.buy', {
    targetId: state.npcDialog.targetId,
    merchantId,
    itemId,
    quantity: amount,
  })) {
    showToast('世界连接尚未就绪');
    return;
  }
  state.shopPendingKey = `buy:${itemId}`;
  renderNpcDialog();
}

function sellToNpc(entry) {
  if (
    state.shopPendingKey !== null
    || !state.npcDialog?.shop
    || entry.equippedSlot
    || entry.sellable === false
  ) {
    return;
  }
  if (!sendEnvelope('shop.sell', {
    targetId: state.npcDialog.targetId,
    inventoryItemId: entry.id,
    quantity: 1,
  })) {
    showToast('世界连接尚未就绪');
    return;
  }
  state.shopPendingKey = `sell:${entry.id}`;
  renderNpcDialog();
}

function renderNpcDialogQuests(section, dialog) {
  const quests = normalizeQuestList(dialog.quests);
  if (quests.length === 0) {
    appendTextElement(
      section,
      'p',
      'rules-note',
      '当前 Quester 没有可展示的任务。任务定义缺失部分不会冒充原版任务线。',
    );
    return;
  }
  const list = document.createElement('div');
  list.className = 'npc-quest-list';
  for (const quest of quests) {
    const card = document.createElement('article');
    card.className = 'npc-quest-card';
    card.dataset.questId = quest.id;
    const copy = document.createElement('div');
    copy.className = 'npc-quest-copy';
    appendTextElement(copy, 'span', `quest-status is-${quest.status || 'not_started'}`, questStatusLabels[quest.status] || '未知状态');
    appendTextElement(copy, 'strong', '', quest.title || '临时试炼');
    if (quest.summary) appendTextElement(copy, 'small', '', quest.summary);
    appendTextElement(copy, 'small', '', `目标：${questProgressText(quest)} · 奖励：${questRewardText(quest)}`);
    if (quest.evidenceNote) appendTextElement(copy, 'small', '', quest.evidenceNote);
    card.append(copy);

    if (quest.status === 'not_started') {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.questAction = 'accept';
      const pending = state.questPendingKey === `accept:${quest.id}`;
      button.disabled = pending || state.questPendingKey !== null;
      button.textContent = pending ? '接取中…' : '接取任务';
      button.addEventListener('click', () => acceptQuestFromNpc(quest));
      card.append(button);
    } else if (quest.status === 'ready') {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.questAction = 'turn-in';
      const pending = state.questPendingKey === `turnIn:${quest.id}`;
      button.disabled = pending || state.questPendingKey !== null;
      button.textContent = pending ? '交付中…' : '交付任务';
      button.addEventListener('click', () => turnInQuestFromNpc(quest));
      card.append(button);
    } else {
      const stateTag = document.createElement('span');
      stateTag.className = 'quest-status';
      stateTag.classList.toggle('is-rewarded', quest.status === 'rewarded');
      stateTag.textContent = quest.status === 'rewarded' ? '已完成' : '追踪中';
      card.append(stateTag);
    }
    list.append(card);
  }
  section.append(list);
  appendTextElement(
    section,
    'p',
    'rules-note',
    '反汇编已恢复 NewQuest/NewQuestStep 结构，但提取包缺少 NewQuest/NewQuestStep 数据表与任务定义；任务目标、流程与奖励属于 web-replica-temporary 临时剧本。',
  );
}

function renderNpcDialogShop(section, shop) {
  const toolbar = document.createElement('div');
  toolbar.className = 'npc-dialog-toolbar';
  appendTextElement(toolbar, 'span', 'rules-note', `商人模板 #${shop.merchantId ?? '—'} · 原版 Goods 清单`);
  const goldWrap = document.createElement('span');
  goldWrap.className = 'npc-gold-badge';
  goldWrap.append('持有金币 ');
  const gold = document.createElement('strong');
  gold.id = 'npcDialogGold';
  gold.textContent = String(Number(state.playerInfo?.gold ?? 0));
  goldWrap.append(gold);
  toolbar.append(goldWrap);
  section.append(toolbar);

  const offers = Array.isArray(shop.offers) ? shop.offers : [];
  const offerHeading = document.createElement('h3');
  offerHeading.textContent = '购买商品';
  section.append(offerHeading);
  if (offers.length === 0) {
    appendTextElement(section, 'p', 'drawer-empty', '该商人没有可报价的原版商品。');
  } else {
    const list = document.createElement('div');
    list.className = 'npc-shop-list';
    for (const offer of offers) {
      const itemId = Number(offer.itemId ?? offer.itemKey);
      const maxQuantity = Math.max(1, Number(offer.maxQuantity ?? 1));
      const unitPrice = Number(offer.unitPrice ?? offer.price ?? offer.cost ?? 0);
      const card = document.createElement('article');
      card.className = 'npc-offer';
      card.dataset.shopItemId = String(itemId);
      const copy = document.createElement('div');
      copy.className = 'npc-offer-copy';
      appendTextElement(copy, 'strong', '', offer.name || offer.item?.name || `物品 #${itemId}`);
      const stats = itemStatsText(offer.item);
      appendTextElement(
        copy,
        'small',
        '',
        [
          `Item #${itemId}`,
          stats || '无直接战斗属性',
          `原表数量 ${offer.catalogQuantity ?? offer.quantity ?? '—'}`,
        ].filter(Boolean).join(' · '),
      );
      appendTextElement(copy, 'span', 'npc-offer-price', `单价 ${unitPrice} 金`);
      card.append(copy);

      const actions = document.createElement('div');
      actions.className = 'npc-offer-actions';
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '1';
      input.max = String(maxQuantity);
      input.value = '1';
      input.setAttribute('aria-label', `${offer.name || '商品'}购买数量`);
      input.dataset.shopQuantity = String(itemId);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.shopAction = 'buy';
      const pending = state.shopPendingKey === `buy:${itemId}`;
      button.disabled = state.shopPendingKey !== null;
      input.disabled = state.shopPendingKey !== null;
      button.textContent = pending ? '购买中…' : '购买';
      button.addEventListener('click', () => buyFromNpc(offer, input.value, input));
      actions.append(input, button);
      card.append(actions);
      list.append(card);
    }
    section.append(list);
  }

  const sellHeading = document.createElement('h3');
  sellHeading.textContent = '出售背包物品（每次 1 件）';
  section.append(sellHeading);
  const inventory = Array.isArray(shop.inventory) ? shop.inventory : [];
  if (inventory.length === 0) {
    appendTextElement(section, 'p', 'drawer-empty', '背包中没有可展示的物品。');
  } else {
    const list = document.createElement('div');
    list.className = 'npc-sell-list';
    for (const entry of inventory) {
      const card = document.createElement('article');
      card.className = 'npc-sell-row';
      card.dataset.inventoryItemId = String(entry.id);
      const copy = document.createElement('div');
      copy.className = 'npc-sell-copy';
      appendTextElement(copy, 'strong', '', entry.item?.name || `物品 #${entry.itemKey}`);
      const unitPrice = Number(entry.sellUnitPrice ?? 0);
      const reason = entry.equippedSlot
        ? `已装备于${equipmentSlotLabel(entry.equippedSlot)}，不可出售`
        : entry.sellable === false
          ? '该物品不符合出售条件'
          : `数量 ${entry.quantity} · 单价 ${unitPrice} 金`;
      appendTextElement(copy, 'small', '', reason);
      card.append(copy);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.shopAction = 'sell';
      const blocked = Boolean(entry.equippedSlot)
        || entry.sellable === false
        || !Number.isFinite(unitPrice)
        || unitPrice <= 0;
      const pending = state.shopPendingKey === `sell:${entry.id}`;
      button.disabled = blocked || state.shopPendingKey !== null;
      button.textContent = pending ? '出售中…' : `卖 1 · +${unitPrice || 0} 金`;
      button.addEventListener('click', () => sellToNpc(entry));
      card.append(button);
      list.append(card);
    }
    section.append(list);
  }
  const shopNotes = [
    shop.ruleNote || shop.note,
    shop.sellRuleNote,
  ].filter(Boolean);
  appendTextElement(
    section,
    'p',
    'rules-note',
    shopNotes.length > 0
      ? shopNotes.join(' ')
      : '商品归属来自原版 Goods，基础价来自 Item.cost；成交倍率与库存上限当前属于 web-replica-temporary。',
  );
}

function renderNpcDialog({ resetScroll = false } = {}) {
  const dialog = state.npcDialog;
  if (!dialog) {
    $('#npcDialog').hidden = true;
    return;
  }
  const target = resolveActor(dialog.targetId) || state.selectedTarget;
  const roles = dialog.roles || target?.roles || {};
  const roleEntries = npcRoleEntries(roles);
  $('#npcDialogName').textContent = dialog.npcName || target?.name || '城镇 NPC';
  $('#npcDialogMeta').textContent = [
    dialog.mobId ? `Mob #${dialog.mobId}` : null,
    state.world?.id ? `Zone ${state.world.id}` : null,
    roleEntries.map((entry) => `${entry.label} #${entry.value}`).join(' · ') || '无服务身份',
  ].filter(Boolean).join(' · ');

  const body = $('#npcDialogBody');
  const preservedScrollTop = resetScroll ? 0 : body.scrollTop;
  const bodyHadFocus = body.contains(document.activeElement);
  body.replaceChildren();

  const identity = createNpcDialogSection(body, '真实服务身份');
  const tags = document.createElement('div');
  tags.className = 'npc-role-tags';
  if (roleEntries.length === 0) {
    appendTextElement(tags, 'span', '', '未标注服务职责');
  } else {
    for (const entry of roleEntries) {
      appendTextElement(tags, 'span', '', `${entry.label} #${entry.value}`);
    }
  }
  identity.append(tags);
  appendTextElement(
    identity,
    'p',
    'npc-service-note',
    '身份与位置来自 NPCSpawn → SpawnGroup → Mob 的真实引用；银行、强化、公会等未恢复协议的业务本轮只展示身份。',
  );

  const saySection = createNpcDialogSection(body, '原版行为台词');
  const says = Array.isArray(dialog.originalSay) ? dialog.originalSay : [];
  if (says.length === 0) {
    appendTextElement(
      saySection,
      'p',
      'npc-service-note',
      '该 NPC 没有可用的正概率中文 NPCSay 台词。',
    );
  } else {
    const list = document.createElement('div');
    list.className = 'npc-say-list';
    for (const say of says) {
      const line = document.createElement('p');
      line.className = 'npc-say';
      line.textContent = say.text || say.line || say.content || '—';
      const meta = [
        npcEventLabels[say.event] || say.event,
        Number.isFinite(Number(say.probability)) ? `${Number(say.probability)}%` : null,
        say.lineId ? `#${say.lineId}` : null,
      ].filter(Boolean).join(' · ');
      if (meta) {
        line.title = meta;
        appendTextElement(list, 'small', 'rules-note', meta);
      }
      list.append(line);
    }
    saySection.append(list);
    appendTextElement(
      saySection,
      'p',
      'rules-note',
      '台词来自 NPCSay 正概率槽位与 string_npcsay.txt 原文；原版随机触发函数未恢复，因此这里仅原样展示。',
    );
  }

  if (hasNpcRole(roles, 'questerId') || (Array.isArray(dialog.quests) && dialog.quests.length > 0)) {
    const questSection = createNpcDialogSection(body, '任务委托');
    renderNpcDialogQuests(questSection, dialog);
  }

  if (dialog.shop && typeof dialog.shop === 'object') {
    const shopSection = createNpcDialogSection(
      body,
      `商店 · Merchant #${dialog.shop.merchantId ?? '—'}`,
    );
    renderNpcDialogShop(shopSection, dialog.shop);
  } else if (hasNpcRole(roles, 'merchantId')) {
    const shopSection = createNpcDialogSection(body, '商店');
    appendTextElement(
      shopSection,
      'p',
      'drawer-empty',
      '未读取到该商人的商品清单。',
    );
  }

  const boundary = createNpcDialogSection(body, '证据与边界');
  appendTextElement(
    boundary,
    'p',
    'rules-note',
    'NPC 位置、职能 ID、原始台词、Goods/Item 引用来自原版数据；买卖成交规则、库存上限与临时试炼剧本明确标记 web-replica-temporary，客户端不提交或推导价格与进度。',
  );
  if (bodyHadFocus) {
    $('#npcDialogClose').focus({ preventScroll: true });
  }
  body.scrollTop = preservedScrollTop;
}

function mergeInventorySellQuotes(items, previousInventory) {
  const previousById = new Map(
    (Array.isArray(previousInventory) ? previousInventory : [])
      .map((entry) => [Number(entry.id), entry]),
  );
  return items.map((entry) => {
    const previous = previousById.get(Number(entry.id));
    return {
      ...(previous || {}),
      ...entry,
      item: entry.item || previous?.item || null,
    };
  });
}

function handleShopUpdated(payload) {
  state.shopPendingKey = null;
  if (Array.isArray(payload.quests)) mergeQuestList(payload.quests);
  if (Array.isArray(payload.items)) state.inventoryCache = payload.items;
  if (payload.player) applyPlayerPayload(payload.player);
  else if (Number.isFinite(Number(payload.goldTotal)) && state.playerInfo) {
    state.playerInfo.gold = Number(payload.goldTotal);
    const self = state.players.get(state.selfId);
    if (self) self.gold = Number(payload.goldTotal);
    updateHud();
    updateNpcDialogDynamic();
  }
  if (state.npcDialog) {
    if (payload.shop) {
      state.npcDialog.shop = payload.shop;
    } else if (state.npcDialog.shop && Array.isArray(payload.items)) {
      state.npcDialog.shop = {
        ...state.npcDialog.shop,
        inventory: mergeInventorySellQuotes(
          payload.items,
          state.npcDialog.shop.inventory,
        ),
      };
    }
    if (Array.isArray(payload.quests)) {
      state.npcDialog.quests = hasNpcRole(state.npcDialog.roles, 'questerId')
        ? state.quests
        : normalizeQuestList(payload.quests);
    }
    renderNpcDialog();
  }
  const quantity = Math.max(1, Number(payload.quantity ?? 1));
  if (payload.reason === 'buy') {
    const name = payload.offer?.name || payload.offer?.item?.name || '物品';
    const message = `购入 ${name} ×${quantity}`;
    appendCombatMessage(message, 'is-reward');
    showToast(message);
  } else if (payload.reason === 'sell') {
    const sold = payload.sold || {};
    const name = sold.name || sold.item?.name || '物品';
    const message = `售出 ${name} ×${quantity} · +${payload.goldDelta ?? payload.earned ?? 0} 金`;
    appendCombatMessage(message, 'is-reward');
    showToast(message);
  }
  if (state.drawerOpen === 'inventory') reloadInventoryDrawer();
  if (state.drawerOpen === 'character') renderCharacterDrawer();
  updateHud();
}

function describeQuestRewardPayload(payload, quest) {
  const reward = quest?.reward || {};
  const payloadReward = payload.reward && typeof payload.reward === 'object'
    ? payload.reward
    : {};
  const parts = [];
  const xp = Number(payload.xp ?? payloadReward.xp ?? reward.xp ?? 0);
  const gold = Number(payload.gold ?? payloadReward.gold ?? reward.gold ?? 0);
  if (xp > 0) parts.push(`${xp} 经验`);
  if (gold > 0) parts.push(`${gold} 金币`);
  if (Number(payload.levelUps) > 0) parts.push(`升至 Lv.${payload.level ?? state.playerInfo?.level ?? '?'}`);
  return parts.join('、');
}

function handleQuestUpdated(payload) {
  state.questPendingKey = null;
  if (Array.isArray(payload.quests)) {
    mergeQuestList(payload.quests);
  }
  if (payload.player) applyPlayerPayload(payload.player);
  if (state.npcDialog) {
    state.npcDialog.quests = hasNpcRole(state.npcDialog.roles, 'questerId')
      ? state.quests
      : normalizeQuestList(state.npcDialog.quests);
    renderNpcDialog();
  }
  if (state.drawerOpen === 'quests') renderQuestDrawer();

  const changed = state.quests.find(
    (quest) => quest.id === String(payload.changedQuestId ?? ''),
  ) || null;
  const title = changed?.title || '临时试炼';
  if (payload.reason === 'accept') {
    const message = `已接取任务：${title} · ${changed ? questProgressText(changed) : ''}`;
    appendCombatMessage(message, 'is-skill');
    showToast(message);
  } else if (payload.reason === 'turnIn') {
    const rewardText = describeQuestRewardPayload(payload, changed);
    const message = `任务完成：${title}${rewardText ? ` · 获得 ${rewardText}` : ''}`;
    appendCombatMessage(message, 'is-levelup');
    showToast(message, 3600);
    if (state.drawerOpen === 'inventory') reloadInventoryDrawer();
    if (state.drawerOpen === 'character') renderCharacterDrawer();
  } else if (
    payload.reason === 'ready'
    || (payload.reason === 'progress' && changed?.status === 'ready')
  ) {
    const message = `任务目标完成，可交付：${title}`;
    appendCombatMessage(message, 'is-reward');
    showToast(message);
  } else if (payload.reason === 'progress' && changed) {
    appendCombatMessage(`任务进度：${title} · ${questProgressText(changed)}`, 'is-skill');
  }
  updateHud();
}

async function handleTravelArrived(payload) {
  state.travelReadyAt = 0;
  state.travelPendingId = null;
  state.nearbyPortalId = null;
  if (state.travelRouteTargetId === String(payload.world?.id ?? '')) {
    state.travelRouteTargetId = null;
  }
  await startGameSession(payload);
  if (
    !state.gameReady
    || state.world?.id !== String(payload.world?.id ?? '')
  ) {
    return;
  }
  updateTravelRouteResume();
  const target = payload.world?.name || '目标地图';
  const activeRoute = activeTravelRoute();
  if (activeRoute && activeRoute.route.hopCount > 0) {
    const remainingHops = activeRoute.route.hopCount;
    const nextHop = activeRoute.route.hops[0];
    const nextName = nextHop.destination?.name || nextHop.to;
    showToast(
      `已抵达 ${target} · 路线剩余 ${remainingHops} 跳，下一站 ${nextName}`,
      6500,
    );
    appendChatMessage(
      {
        system: true,
        text:
          `逐站路线还剩 ${remainingHops} 跳：下一站 ${nextName}（Zone ${nextHop.to}），`
          + `终点 ${activeRoute.targetNode.name}（Zone ${activeRoute.targetNode.id}）。`
          + '点击“打开地图继续”。',
      },
      true,
    );
  } else {
    showToast(`已传送至 ${target}`, 4200);
  }
}

function handleServerError(payload) {
  if (state.respawnPending) {
    state.respawnPending = false;
    updateDeathCountdown();
  }
  const rejectedCombat = state.pendingCombat;
  if (isOutOfRangeError(payload) && rejectedCombat?.targetId !== undefined) {
    if (rejectedCombat.type === 'basic') state.attackReadyAt = 0;
    if (rejectedCombat.type === 'skill') {
      state.skillReadyAt.delete(rejectedCombat.skillId);
    }
    state.pendingCombat = null;
    if (startAutoApproach({
      targetId: rejectedCombat.targetId,
      action: rejectedCombat.type === 'skill' ? 'skill' : 'basic',
      skillId: rejectedCombat.skillId ?? null,
      range: rejectedCombat.range ?? basicAttackRange(),
    })) {
      refreshActionBarState();
      return;
    }
  }
  if (state.pendingCombat) {
    if (state.pendingCombat.type === 'basic') state.attackReadyAt = 0;
    if (state.pendingCombat.type === 'skill') {
      state.skillReadyAt.delete(state.pendingCombat.skillId);
    }
    state.pendingCombat = null;
  }
  if (state.pendingLearnSkillId !== null) {
    state.pendingLearnSkillId = null;
    if (state.drawerOpen === 'character') renderCharacterDrawer();
  }
  if (state.travelPendingId !== null) {
    state.travelPendingId = null;
    state.travelReadyAt = 0;
    if (state.drawerOpen === 'world') renderWorldDrawer();
    updatePortalPrompt();
  }
  if (state.npcDialogPending) {
    state.npcDialogPending = false;
    updateTargetPanel();
  }
  if (state.shopPendingKey !== null || state.questPendingKey !== null) {
    state.shopPendingKey = null;
    state.questPendingKey = null;
    if (state.npcDialog) renderNpcDialog();
  }
  showToast(payload.message || '服务器拒绝了该操作');
  refreshActionBarState();
}

function actorSnapshot() {
  return {
    selfId: state.selfId,
    players: Array.from(state.players.values()),
    mobs: [
      ...Array.from(state.mobs.values()),
      ...Array.from(state.dyingMobs.values()),
    ],
  };
}

function actorMotionSample(actor, receivedAt) {
  return {
    at: receivedAt,
    x: finiteNumberOrNull(actor?.x) ?? 0,
    y: finiteNumberOrNull(actor?.y) ?? 0,
  };
}

function resetActorMotion(
  actor,
  receivedAt,
  intervalMs = state.snapshotIntervalMs,
) {
  if (!actor) return;
  const sample = actorMotionSample(actor, receivedAt);
  actor.rx = sample.x;
  actor.ry = sample.y;
  actor.motionSamples = [{
    ...sample,
    at: receivedAt - Math.max(16, intervalMs),
  }];
}

function resetSelfPrediction(
  actor,
  at = predictionClockTimestamp(),
  position = actor,
) {
  if (!actor) return;
  actor.prediction = createPredictionState({
    x: finiteNumberOrNull(position?.x) ?? finiteNumberOrNull(actor.x) ?? 0,
    y: finiteNumberOrNull(position?.y) ?? finiteNumberOrNull(actor.y) ?? 0,
    at,
  });
  actor.rx = actor.prediction.x;
  actor.ry = actor.prediction.y;
}

function predictionClockTimestamp(fallback = performance.now()) {
  const lastFrameAt = finiteNumberOrNull(state.lastFrameAt);
  return lastFrameAt !== null && lastFrameAt > 0 ? lastFrameAt : fallback;
}

function updateSelfPrediction(actor, timestamp) {
  if (!actor) return;
  if (!actor.prediction) resetSelfPrediction(actor, timestamp);
  const [dirX, dirY] = movementVector();
  stepPrediction(actor.prediction, {
    timestamp,
    dirX,
    dirY,
    speed: finiteNumberOrNull(actor.moveSpeed) ?? 100,
    world: state.world,
    radius: state.characterRadius,
  });
  actor.rx = actor.prediction.x;
  actor.ry = actor.prediction.y;
}

function reconcileSelfPrediction(actor, incoming, receivedAt) {
  if (!actor || !incoming) return;
  if (!actor.prediction) {
    resetSelfPrediction(
      actor,
      predictionClockTimestamp(receivedAt),
      incoming,
    );
  }
  const [dirX, dirY] = movementVector();
  const active = !state.dead
    && !state.menuOpen
    && Math.hypot(dirX, dirY) > 0.001;
  reconcilePrediction(actor.prediction, {
    x: finiteNumberOrNull(incoming.x) ?? actor.prediction.x,
    y: finiteNumberOrNull(incoming.y) ?? actor.prediction.y,
    active,
  });
  actor.prediction.blockedX = active
    && Boolean(incoming.moveBlockedX)
    && dirX * (finiteNumberOrNull(incoming.dirX) ?? 0) > 0;
  actor.prediction.blockedY = active
    && Boolean(incoming.moveBlockedY)
    && dirY * (finiteNumberOrNull(incoming.dirY) ?? 0) > 0;
}

function recordActorMotionSample(
  actor,
  incoming,
  receivedAt,
  intervalMs = state.snapshotIntervalMs,
) {
  if (!actor) return;
  const sample = actorMotionSample(incoming, receivedAt);
  const samples = Array.isArray(actor.motionSamples)
    ? actor.motionSamples
    : [];
  const latest = samples[samples.length - 1] ?? null;
  const jumpDistance = latest
    ? Math.hypot(sample.x - latest.x, sample.y - latest.y)
    : 0;
  const jumpThreshold = Math.max(
    180,
    (Number(incoming?.moveSpeed) || 100) * 0.9,
  );
  if (!latest || jumpDistance > jumpThreshold) {
    resetActorMotion(actor, receivedAt, intervalMs);
    return;
  }
  const nextSamples = [...samples, sample];
  while (nextSamples.length > MAX_ACTOR_MOTION_SAMPLES) {
    nextSamples.shift();
  }
  actor.motionSamples = nextSamples;
  if (!Number.isFinite(actor.rx)) actor.rx = sample.x;
  if (!Number.isFinite(actor.ry)) actor.ry = sample.y;
}

function updateActorMotion(actor, timestamp) {
  if (!actor) return;
  const samples = actor.motionSamples;
  if (!Array.isArray(samples) || samples.length === 0) {
    actor.rx = finiteNumberOrNull(actor.x) ?? 0;
    actor.ry = finiteNumberOrNull(actor.y) ?? 0;
    return;
  }
  const renderAt = timestamp - Math.max(
    ACTOR_INTERPOLATION_DELAY_MS,
    state.snapshotIntervalMs * 1.2,
  );
  if (renderAt <= samples[0].at) {
    actor.rx = samples[0].x;
    actor.ry = samples[0].y;
    return;
  }
  const latest = samples[samples.length - 1];
  if (renderAt >= latest.at) {
    actor.rx = latest.x;
    actor.ry = latest.y;
    return;
  }
  let left = samples[0];
  let right = samples[1];
  for (let index = 1; index < samples.length; index += 1) {
    if (renderAt <= samples[index].at) {
      left = samples[index - 1];
      right = samples[index];
      break;
    }
  }
  const span = Math.max(1, right.at - left.at);
  const ratio = Math.max(0, Math.min(1, (renderAt - left.at) / span));
  actor.rx = left.x + (right.x - left.x) * ratio;
  actor.ry = left.y + (right.y - left.y) * ratio;
}

function updateActorMotions(timestamp) {
  for (const player of state.players.values()) {
    if (sameActorId(player.id, state.selfId) && player.prediction) {
      updateSelfPrediction(player, timestamp);
    } else {
      updateActorMotion(player, timestamp);
    }
  }
  for (const mob of state.mobs.values()) {
    updateActorMotion(mob, timestamp);
  }
  for (const mob of state.dyingMobs.values()) {
    updateActorMotion(mob, timestamp);
  }
}

function triggerActorAnimation(actor, action) {
  if (!actor || !action) return;
  actor.animationAction = action;
  actor.animationNonce = (Number(actor.animationNonce) || 0) + 1;
}

function clearActorAnimation(actor) {
  if (!actor) return;
  actor.animationAction = null;
  actor.animationNonce = (Number(actor.animationNonce) || 0) + 1;
}

function terrainPatchFetcher(worldId, onProgress) {
  return async (tileX, tileY) => {
    const response = await fetch(
      `/api/worlds/${encodeURIComponent(worldId)}/terrain/patches/${tileX}/${tileY}`,
      {
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      },
    );
    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      throw new Error(
        errorBody?.error?.message || `地形切片载入失败 (${response.status})`,
      );
    }
    onProgress?.();
    return response.arrayBuffer();
  };
}

async function startGameSession(payload) {
  state.sessionGeneration += 1;
  const sessionGeneration = state.sessionGeneration;
  state.enteringWorld = false;
  stopDeathCountdown();
  resetHitFeedback();
  combatFeedback.clear();
  state.lastNameplatesAt = 0;
  state.lastPortalLabelsAt = 0;
  state.lastAssetDiagnosticsAt = 0;
  delete $('#gameCanvas').dataset.characterAssets;
  delete $('#gameCanvas').dataset.equipmentView;
  state.dead = false;
  state.respawnAt = null;
  state.respawnDelayMs = 3000;
  state.respawnPending = false;
  state.respawnCause = null;
  state.gameActive = true;
  state.gameReady = false;
  state.lastFrameAt = performance.now();
  state.selfId = payload.selfId;
  state.playerInfo = payload.player;
  state.world = payload.world;
  if (state.world) {
    if (payload.movementRules?.terrainCollision) {
      state.world.terrainCollision = payload.movementRules.terrainCollision;
    } else {
      delete state.world.terrainCollision;
    }
  }
  state.characterRadius = Math.max(
    1,
    finiteNumberOrNull(payload.movementRules?.characterRadius)
      ?? PREDICTION_CHARACTER_RADIUS,
  );
  if (payload.world?.id) state.selectedWorldId = String(payload.world.id);
  state.travel = payload.travel ?? null;
  state.gameplayRules = payload.gameplayRules
    ?? state.characterOptions?.gameplayRules
    ?? state.gameplayRules;
  state.attackReadyAt = 0;
  state.skillReadyAt.clear();
  state.autoApproach = null;
  state.travelReadyAt = 0;
  state.travelPendingId = null;
  state.nearbyPortalId = null;
  state.pendingLearnSkillId = null;
  state.pendingCombat = null;
  state.inventoryCache = null;
  state.quests = normalizeQuestList(payload.quests);
  state.npcDialog = null;
  state.npcDialogPending = false;
  state.shopPendingKey = null;
  state.questPendingKey = null;
  registerSkillNames(payload.player);
  ensurePlayerSkillNames(payload.player);
  state.snapshotIntervalMs = Math.max(
    16,
    Math.round(1000 / Math.max(1, Number(payload.snapshotRate) || 10)),
  );
  state.players.clear();
  for (const player of payload.players) {
    const actor = {
      ...player,
      entityKind: 'player',
    };
    resetActorMotion(actor, performance.now());
    if (sameActorId(player.id, state.selfId)) {
      resetSelfPrediction(actor, predictionClockTimestamp(), player);
    }
    state.players.set(player.id, actor);
  }
  state.mobs.clear();
  state.dyingMobs.clear();
  for (const mob of payload.mobs || []) {
    const actor = {
      ...mob,
      entityKind: 'mob',
    };
    resetActorMotion(actor, performance.now());
    state.mobs.set(mob.id, actor);
  }
  state.selectedTarget = null;
  state.hoveredTarget = null;
  state.keys.clear();
  state.touchMove = { forward: 0, right: 0 };
  state.lastMoveVector = '0,0';
  state.initialPatchCount = 0;
  state.initialPatchTarget = 9;
  $('.hud-controls')?.classList.remove('is-hidden');
  clearNameplates();
  clearPortalLabels();
  resetGameMenus();
  updateTravelRouteResume();
  updateTargetPanel();
  updateQuestHud();

  const self = state.players.get(state.selfId);
  const reconnectDead = payload.player?.dead === true;
  if (self && state.playerInfo) {
    for (const field of ['hp', 'maxHp', 'mp', 'maxMp', 'sp', 'maxSp']) {
      const value = finiteNumberOrNull(state.playerInfo[field]);
      if (value !== null) self[field] = value;
    }
    if (reconnectDead) self.hp = 0;
  }
  state.dead = reconnectDead;
  state.respawnAt = reconnectDead
    ? finiteNumberOrNull(payload.player?.respawnAt)
    : null;
  state.respawnDelayMs = reconnectDead
    ? Math.max(0, (state.respawnAt ?? Date.now()) - Date.now())
    : 3000;
  state.respawnCause = reconnectDead
    ? payload.player?.deathCause ?? null
    : null;
  $('#hudCharacterName').textContent = payload.player.name;
  $('#hudLevel').textContent = `Lv.${payload.player.level}`;
  $('#hudSkillPoints').textContent = `技能 ${payload.player.skillPoints ?? 0}`;
  $('#hudAvatar').style.setProperty('--character-color', payload.player.color);
  $('#hudWorldName').textContent = payload.world.name;
  $('#hudZoneMeta').textContent = payload.world.terrain
    ? `真实 3D 地形 · ${payload.world.terrain.mapWidth} × ${payload.world.terrain.mapHeight}`
    : payload.world.interiorScene
      ? `原版室内场景 · ${payload.world.interiorScene.primitiveCount} 网格 · ${payload.world.interiorScene.triangleCount} 三角面`
      : '真实 3D 地形尚未导入';
  const starterNode = payload.travel?.node?.starterVillage
    ? payload.travel.node
    : null;
  $('#objectiveWorld').textContent = starterNode
    ? `${starterNode.countryName} · ${starterNode.villageName}`
    : `探索 ${payload.world.name}`;
  $('#objectiveText').textContent = self
    ? `当前坐标 ${Math.round(self.x)}, ${Math.round(self.y)} · 走入原版衔接区自动换图或打开路线规划`
    : '查看周围环境';
  $('#chatMessages').replaceChildren();
  appendChatMessage(
    {
      system: true,
      text: starterNode
        ? `你降临在 ${starterNode.countryName}·${starterNode.villageName}（Zone ${payload.world.id}）。`
        : `你踏入了 ${payload.world.name}。`,
    },
    true,
  );
  renderActionBar();
  refreshActionBarState();
  const terrainPreview = payload.world.terrain?.preview;
  state.minimapImage = null;
  if (terrainPreview?.dataUrl) {
    const image = new Image();
    image.addEventListener('load', () => {
      if (state.world?.id === payload.world.id) {
        state.minimapImage = image;
      }
    });
    image.src = terrainPreview.dataUrl;
  }
  drawMinimap();

  $('#gameLoading').hidden = false;
  $('#gameError').hidden = true;
  $('#loadingTitle').textContent = `正在进入 ${payload.world.name}`;
  $('#loadingDetail').textContent = payload.world.terrain
    ? '读取玩家周围的真实高程与 tinfo 切片…'
    : payload.world.interiorScene
      ? '读取原版 NIF 室内场景、材质贴图与碰撞外装饰…'
      : '该区域缺少真实地形，载入平坦调试网格…';
  disposeCharacterStages();
  showView('game');
  if (state.dead) showDeathOverlay();
  else hideDeathOverlay();

  try {
    disposeRenderer();
    const canvas = $('#gameCanvas');
    state.renderer = createWorldRenderer({
      canvas,
      portalModelBasePath: PORTAL_MODEL_BASE_PATH,
      portalTextureBasePath: PORTAL_TEXTURE_BASE_PATH,
      propModelBasePath: VILLAGE_PROP_MESH_BASE_PATH,
      propTextureBasePath: VILLAGE_PROP_TEXTURE_BASE_PATH,
      environmentModelBasePath: ENVIRONMENT_MODEL_BASE_PATH,
      environmentTextureBasePath: ENVIRONMENT_TEXTURE_BASE_PATH,
      etcZoneModelBasePath: ETC_ZONE_MODEL_BASE_PATH,
      etcZoneTextureBasePath: ETC_ZONE_TEXTURE_BASE_PATH,
      fetchTerrainPatch: terrainPatchFetcher(payload.world.id, () => {
        if (state.sessionGeneration !== sessionGeneration) return;
        state.initialPatchCount = Math.min(
          state.initialPatchTarget,
          state.initialPatchCount + 1,
        );
        if (!state.gameReady) {
          $('#loadingDetail').textContent =
            `读取真实高程切片 ${state.initialPatchCount} / ${state.initialPatchTarget}`;
        }
      }),
    });
    await state.renderer.enterWorld(payload.world, actorSnapshot());
    if (
      !state.gameActive
      || state.sessionGeneration !== sessionGeneration
      || state.world?.id !== payload.world.id
    ) {
      return;
    }
    state.gameReady = true;
    measureOverlayViewport();
    state.lastFrameAt = performance.now();
    $('#gameLoading').hidden = true;
    updateTravelRouteResume();
    updatePortalPrompt();
    updatePortalLabels();
    startGameLoop();
    clearInterval(state.pingTimer);
    state.pingTimer = setInterval(() => {
      state.pingSentAt = Date.now();
      sendEnvelope('ping', { clientTime: state.pingSentAt });
    }, 3000);
    state.pingSentAt = Date.now();
    sendEnvelope('ping', { clientTime: state.pingSentAt });
  } catch (error) {
    if (state.sessionGeneration === sessionGeneration) {
      showGameError(error);
    }
  }
}

function disposeRenderer() {
  const renderer = state.renderer;
  state.renderer = null;
  if (!renderer) return;
  try {
    renderer.dispose();
  } catch {}
}

function showGameError(error) {
  state.gameReady = false;
  $('#gameLoading').hidden = true;
  $('#gameError').hidden = false;
  $('#gameErrorText').textContent = error?.message || '3D 渲染器初始化失败';
}

function applyWorldSnapshot(payload) {
  const receivedAt = performance.now();
  if (Number.isFinite(Number(payload.snapshotRate))) {
    state.snapshotIntervalMs = Math.max(
      16,
      Math.round(1000 / Math.max(1, Number(payload.snapshotRate))),
    );
  }
  const seen = new Set();
  for (const incoming of payload.players || []) {
    seen.add(incoming.id);
    const existing = state.players.get(incoming.id);
    if (existing) {
      recordActorMotionSample(existing, incoming, receivedAt);
      if (sameActorId(incoming.id, state.selfId)) {
        reconcileSelfPrediction(existing, incoming, receivedAt);
      }
      Object.assign(existing, incoming);
      if (existing.prediction) {
        existing.rx = existing.prediction.x;
        existing.ry = existing.prediction.y;
      }
      if (incoming.dead === false && existing.animationAction === 'death') {
        clearActorAnimation(existing);
      }
      if (state.dead && sameActorId(incoming.id, state.selfId)) {
        existing.hp = 0;
        if (state.playerInfo) state.playerInfo.hp = 0;
      }
    } else {
      const actor = {
        ...incoming,
        entityKind: 'player',
      };
      resetActorMotion(actor, receivedAt);
      recordActorMotionSample(actor, incoming, receivedAt);
      if (sameActorId(incoming.id, state.selfId)) {
        resetSelfPrediction(
          actor,
          predictionClockTimestamp(receivedAt),
          incoming,
        );
      }
      state.players.set(incoming.id, actor);
    }
  }
  for (const id of state.players.keys()) {
    if (!seen.has(id)) state.players.delete(id);
  }
  const seenMobs = new Set();
  for (const incoming of payload.mobs || []) {
    seenMobs.add(incoming.id);
    state.dyingMobs.delete(incoming.id);
    const existing = state.mobs.get(incoming.id);
    if (existing) {
      recordActorMotionSample(existing, incoming, receivedAt);
      Object.assign(existing, incoming);
      if (incoming.dead === false && existing.animationAction === 'death') {
        clearActorAnimation(existing);
      }
    } else {
      const actor = {
        ...incoming,
        entityKind: 'mob',
      };
      resetActorMotion(actor, receivedAt);
      recordActorMotionSample(actor, incoming, receivedAt);
      state.mobs.set(incoming.id, actor);
    }
  }
  for (const id of state.mobs.keys()) {
    if (!seenMobs.has(id)) state.mobs.delete(id);
  }
  if (state.selectedTarget && !resolveActor(state.selectedTarget)?.id) {
    state.selectedTarget = null;
    updateTargetPanel();
  } else if (state.selectedTarget) {
    updateTargetPanel();
  }
  updateHud();
}

function resolveActor(id) {
  if (id && typeof id === 'object' && 'id' in id) {
    return resolveActor(id.id);
  }
  if (state.players.has(id)) return state.players.get(id);
  if (state.mobs.has(id)) return state.mobs.get(id);
  const numericId = Number(id);
  if (Number.isSafeInteger(numericId) && state.players.has(numericId)) {
    return state.players.get(numericId);
  }
  return null;
}

function formatLevel(level) {
  if (Number.isFinite(level)) return `Lv.${level}`;
  if (level && typeof level === 'object') {
    const minimum = Number(level.min);
    const maximum = Number(level.max);
    if (Number.isFinite(minimum) && Number.isFinite(maximum)) {
      return minimum === maximum
        ? `Lv.${minimum}`
        : `Lv.${minimum}-${maximum}`;
    }
    if (Number.isFinite(minimum)) return `Lv.${minimum}`;
    if (Number.isFinite(maximum)) return `Lv.${maximum}`;
  }
  return 'Lv.未知';
}

function updateHud() {
  const self = state.players.get(state.selfId);
  if (!self) {
    refreshActionBarState();
    return;
  }
  const maxHp = Math.max(1, self.maxHp || 1);
  const hp = Math.max(0, Math.min(maxHp, self.hp ?? 0));
  $('#hudHpFill').style.width = `${(hp / maxHp) * 100}%`;
  $('#hudHpText').textContent = `HP ${Math.round(hp)} / ${Math.round(maxHp)}`;
  $('#hudMpText').textContent =
    `MP ${Math.round(self.mp ?? 0)} / ${Math.round(self.maxMp ?? 0)}`;
  $('#hudSpText').textContent =
    `SP ${Math.round(self.sp ?? 0)} / ${Math.round(self.maxSp ?? 0)}`;
  $('#hudCoords').textContent = `${Math.round(self.rx)}, ${Math.round(self.ry)}`;
  $('#hudOnline').textContent = `${state.players.size} 人在线`;
  $('#hudLevel').textContent = `Lv.${state.playerInfo?.level ?? self.level ?? 1}`;
  $('#hudSkillPoints').textContent =
    `技能 ${state.playerInfo?.skillPoints ?? self.skillPoints ?? 0}`;
  const objectivePrefix = state.travel?.node?.starterVillage
    ? `${state.travel.node.countryName}·${state.travel.node.villageName}`
    : state.world?.name || '探索';
  $('#objectiveText').textContent =
    `${objectivePrefix} · ${Math.round(self.rx)}, ${Math.round(self.ry)} · 走入原版衔接区自动换图 · 点击目标后按 1 攻击`;
  updateQuestHud();
  updateTravelRouteResume();
  if (state.selectedTarget) updateTargetPanel();
  updatePortalPrompt();
  refreshActionBarState();
}

function worldPortals() {
  return Array.isArray(state.world?.portals) ? state.world.portals : [];
}

function findNearbyPortal(self = state.players.get(state.selfId)) {
  if (!self || !Number.isFinite(self.rx) || !Number.isFinite(self.ry)) {
    return null;
  }
  let nearest = null;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const portal of worldPortals()) {
    const distance = Math.hypot(self.rx - portal.x, self.ry - portal.y);
    if (
      distance <= portal.interactionRadius
      && distance < nearestDistance
    ) {
      nearest = portal;
      nearestDistance = distance;
    }
  }
  return nearest ? { ...nearest, distance: nearestDistance } : null;
}

function updatePortalPrompt() {
  const prompt = $('#portalPrompt');
  if (!prompt) return;
  const self = state.players.get(state.selfId);
  const canShow = (
    state.gameActive
    && state.gameReady
    && !state.dead
    && !state.menuOpen
    && !state.npcDialog
    && !state.drawerOpen
  );
  const nearby = canShow ? findNearbyPortal(self) : null;
  state.nearbyPortalId = nearby?.id ?? null;
  state.renderer?.setHighlightedPortal?.(state.nearbyPortalId);
  if (!nearby) {
    prompt.hidden = true;
    delete prompt.dataset.portalId;
    return;
  }
  prompt.hidden = false;
  prompt.dataset.portalId = nearby.id;
  prompt.dataset.destinationWorld = nearby.destinationZoneId;
  prompt.classList.remove('is-derived');
  prompt.dataset.transitionMode = nearby.transitionMode;
  $('#portalPromptSource').textContent = nearby.routeCombinedZoneMapping
    ? '原版组合区成员边界'
    : `原版 ZoningPoint · ZPID ${nearby.routeZpid}`;
  $('#portalPromptName').textContent = `进入衔接区自动前往 ${nearby.destinationName}`;
  $('#portalPromptMeta').textContent = [
    edgeEvidenceLabel(nearby.routeSource),
    ...(nearby.routeTicketRequired
      ? [`票券 ${nearby.routeTicket.needItemId} ${nearby.routeTicket.item?.localizedName ?? ''}（暂未强制）`]
      : []),
    `Zone ${nearby.destinationZoneId}`,
    `距离触发区 ${Math.round(nearby.distance)} 格`,
    '走入后自动换图',
  ].join(' · ');
  const button = $('#portalTravelButton');
  button.hidden = true;
  button.disabled = true;
}

function clearPortalLabels() {
  state.portalLabels.clear();
  $('#portalLabelLayer')?.replaceChildren();
}

function measureOverlayViewport() {
  const layer = $('#nameplateLayer');
  const width = Number(layer?.clientWidth)
    || Number($('#gameCanvas')?.clientWidth)
    || Number(globalThis.innerWidth)
    || 0;
  const height = Number(layer?.clientHeight)
    || Number($('#gameCanvas')?.clientHeight)
    || Number(globalThis.innerHeight)
    || 0;
  overlayViewport = { width, height };
  return overlayViewport;
}

function portalLabelRenderState(element) {
  let cache = portalLabelRenderCache.get(element);
  if (!cache) {
    cache = {
      nameNode: element.querySelector('strong'),
      metaNode: element.querySelector('small'),
      className: '',
      transform: '',
      nameText: null,
      metaText: null,
      hidden: true,
    };
    portalLabelRenderCache.set(element, cache);
  }
  return cache;
}

function updatePortalLabels() {
  if (!state.renderer || !state.gameReady) return;
  const layer = $('#portalLabelLayer');
  if (!layer) return;
  const viewport = overlayViewport.width > 0 && overlayViewport.height > 0
    ? overlayViewport
    : measureOverlayViewport();
  const visibleIds = new Set();
  for (const portal of worldPortals()) {
    if (portal.visible === false || portal.visibleInWorld === false) continue;
    const projected = state.renderer.projectPortal?.(portal.id);
    if (!projected?.visible || projected.distance > 1850) continue;
    if (
      projected.x < -130
      || projected.x > viewport.width + 130
      || projected.y < -100
      || projected.y > viewport.height + 120
    ) {
      continue;
    }
    visibleIds.add(portal.id);
    let element = state.portalLabels.get(portal.id);
    if (!element) {
      element = document.createElement('div');
      const name = document.createElement('strong');
      const meta = document.createElement('small');
      element.append(name, meta);
      layer.append(element);
      state.portalLabels.set(portal.id, element);
    }
    const cache = portalLabelRenderState(element);
    element.dataset.portalId = portal.id;
    element.dataset.destinationWorld = portal.destinationZoneId;
    if (cache.hidden) {
      element.hidden = false;
      cache.hidden = false;
    }
    const className = [
      'portal-label',
      portal.exactAnchor ? 'is-anchor' : 'is-derived',
      portal.id === state.nearbyPortalId ? 'is-active' : '',
    ].filter(Boolean).join(' ');
    if (cache.className !== className) {
      element.className = className;
      cache.className = className;
    }
    const transform =
      `translate3d(${projected.x.toFixed(1)}px, ${projected.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    if (cache.transform !== transform) {
      element.style.transform = transform;
      cache.transform = transform;
    }
    const nameText = `传送门 · ${portal.destinationName}`;
    if (cache.nameText !== nameText && cache.nameNode) {
      cache.nameNode.textContent = nameText;
      cache.nameText = nameText;
    }
    const metaText = portal.exactAnchor
      ? `原版 Portal ${portal.anchorPortalId} · ${portal.modelAssetId}`
      : `Web 临时门位 · ${portal.modelAssetId}`;
    if (cache.metaText !== metaText && cache.metaNode) {
      cache.metaNode.textContent = metaText;
      cache.metaText = metaText;
    }
  }
  for (const [id, element] of state.portalLabels) {
    if (!visibleIds.has(id)) {
      const cache = portalLabelRenderState(element);
      if (!cache.hidden) {
        element.hidden = true;
        cache.hidden = true;
      }
    }
  }
}

function publishCharacterAssetDiagnostics(timestamp) {
  if (timestamp - state.lastAssetDiagnosticsAt < 500) return;
  const assets = state.renderer?.getCharacterAssetState?.();
  if (!assets) return;
  const models = Object.fromEntries(assets.models.map((model) => [
    model.id,
    {
      status: model.status,
      assetId: model.assetId,
      variant: model.variant,
      primitives: model.primitiveCount,
      batches: model.batchCount,
      triangles: model.triangleCount,
      textures: model.textureCount,
      hasGpu: model.hasGpu,
      animationStatus: model.animationStatus,
      animationActions: model.animationActions,
      animationPrepared: model.animationPrepared,
      animationError: model.animationError?.code ?? null,
      error: model.error?.code ?? null,
    },
  ]));
  const animations = Object.fromEntries(assets.animations.map((animation) => [
    animation.id,
    {
      status: animation.status,
      error: animation.error?.code ?? null,
    },
  ]));
  const textureCounts = assets.textures.reduce((counts, texture) => {
    counts[texture.status] = (counts[texture.status] ?? 0) + 1;
    return counts;
  }, {});
  const equipmentMeshes = (assets.equipmentMeshes ?? []).map((entry) => ({
    modelId: entry.modelId,
    textureId: entry.textureId,
    status: entry.status,
    requestUrl: entry.requestUrl,
    batches: entry.batchCount,
    vertices: entry.vertexCount,
    triangles: entry.triangleCount,
    hasGpu: entry.hasGpu,
    runtimeAnimationReady: entry.runtimeAnimationReady,
    runtimeBillboardNodes: entry.runtimeBillboardNodes,
    runtimePathControllers: entry.runtimePathControllers,
    runtimeUvControllers: entry.runtimeUvControllers,
    runtimeAlphaControllers: entry.runtimeAlphaControllers,
    error: entry.error?.code ?? null,
  }));
  const portalModels = Object.fromEntries((assets.portalModels ?? []).map((model) => [
    model.id,
    {
      status: model.status,
      primitives: model.primitiveCount,
      batches: model.batchCount,
      vertices: model.vertexCount,
      triangles: model.triangleCount,
      textures: model.textureCount,
      selectionPolicy: model.selectionPolicy,
      animationStatus: model.animationStatus,
      hasGpu: model.hasGpu,
      error: model.error?.code ?? null,
    },
  ]));
  const villagePropModels = Object.fromEntries(
    (assets.villagePropModels ?? []).map((model) => [
      model.id,
      {
        status: model.status,
        assetId: model.assetId,
        requestUrl: model.requestUrl,
        primitives: model.primitiveCount,
        batches: model.batchCount,
        vertices: model.vertexCount,
        triangles: model.triangleCount,
        textures: model.textureCount,
        source: model.source ?? null,
        placementStatus: model.placementStatus ?? null,
        hasGpu: model.hasGpu,
        error: model.error?.code ?? null,
      },
    ]),
  );
  const interiorSceneModels = Object.fromEntries(
    (assets.interiorSceneModels ?? []).map((model) => [
      model.id,
      {
        status: model.status,
        zoneId: model.zoneId,
        requestUrl: model.requestUrl,
        primitives: model.primitiveCount,
        batches: model.batchCount,
        drawableBatches: model.drawableBatchCount,
        vertices: model.vertexCount,
        triangles: model.triangleCount,
        textures: model.textureCount,
        readyTextures: model.readyTextureCount,
        missingTextures: model.missingTextures,
        textureErrors: model.textureErrors,
        placementSource: model.placementSource,
        precision: model.precision,
        hasGpu: model.hasGpu,
        error: model.error?.code ?? null,
      },
    ]),
  );
  const environmentModels = Object.fromEntries(
    (assets.environmentModels ?? []).map((model) => [
      model.id,
      {
        status: model.status,
        assetId: model.assetId,
        requestUrl: model.requestUrl,
        primitives: model.primitiveCount,
        batches: model.batchCount,
        drawableBatches: model.drawableBatchCount,
        vertices: model.vertexCount,
        triangles: model.triangleCount,
        textures: model.textureCount,
        materialColorBatches: model.materialColorBatchCount ?? 0,
        materialColorPrimitives: model.materialColorPrimitiveCount ?? 0,
        kind: model.kind ?? null,
        recommendedScale: model.recommendedScale,
        placementStatus: model.placementStatus,
        source: model.source,
        hasGpu: model.hasGpu,
        error: model.error?.code ?? null,
      },
    ]),
  );
  const scatterModels = Object.fromEntries(
    (assets.scatterModels ?? []).map((model) => [
      model.id,
      {
        status: model.status,
        assetId: model.assetId,
        requestUrl: model.requestUrl,
        primitives: model.primitiveCount,
        batches: model.batchCount,
        drawableBatches: model.drawableBatchCount,
        vertices: model.vertexCount,
        triangles: model.triangleCount,
        textures: model.textureCount,
        materialColorBatches: model.materialColorBatchCount ?? 0,
        materialColorPrimitives: model.materialColorPrimitiveCount ?? 0,
        kind: model.kind ?? null,
        recommendedScale: model.recommendedScale,
        placementStatus: model.placementStatus,
        source: model.source,
        hasGpu: model.hasGpu,
        error: model.error?.code ?? null,
      },
    ]),
  );
  const self = state.players.get(state.selfId) ?? null;
  $('#gameCanvas').dataset.characterAssets = JSON.stringify({
    models,
    animations,
    textures: textureCounts,
    equipmentMeshes,
    portalModels,
    portals: assets.portals ?? null,
    villagePropModels,
    villageProps: assets.villageProps ?? null,
    props: assets.props ?? assets.villageProps ?? null,
    interiorSceneModels,
    interiorScene: assets.interiorScene ?? null,
    environmentModels,
    environment: assets.environment ?? null,
    vegetation: assets.vegetation ?? null,
    scatterModels,
    scatter: assets.scatter ?? null,
    baseMap: assets.baseMap ?? null,
    clientDetail: assets.clientDetail ?? null,
    magicAssets: {
      status: state.magicAssetStatus,
      runtimeSource: state.magicVisualResolver
        ? 'client-grs-magic-png-resources'
        : 'web-replica-temporary',
      preload: {
        status: state.magicPreloadStatus,
        preloadedFrameCount: state.magicPreloadLoaded,
        totalFrameCount: state.magicPreloadTotal,
        failedFrameCount: state.magicPreloadFailed,
      },
    },
    render: assets.render,
    camera: state.renderer.getCamera?.() ?? null,
    equipmentView: state.renderer.getEquipmentViewState?.() ?? null,
    scheduler: state.renderer.getSchedulerDiagnostics?.() ?? null,
    movement: self ? {
      speed: self.moveSpeed ?? null,
      authoritativeX: self.x,
      authoritativeY: self.y,
      renderX: self.rx,
      renderY: self.ry,
      predictedX: self.prediction?.x ?? self.rx,
      predictedY: self.prediction?.y ?? self.ry,
      predictionError: self.prediction
        ? Math.hypot(
          (self.prediction?.x ?? self.rx) - self.x,
          (self.prediction?.y ?? self.ry) - self.y,
        )
        : null,
      autoApproach: state.autoApproach?.targetId ?? null,
      sampleCount: self.motionSamples?.length ?? 0,
      snapshotIntervalMs: state.snapshotIntervalMs,
      interpolationDelayMs: Math.max(
        ACTOR_INTERPOLATION_DELAY_MS,
        state.snapshotIntervalMs * 1.2,
      ),
      terrainCollision: terrainCollisionSnapshotSummary(
        state.world?.terrainCollision,
      ),
    } : null,
  });
  state.lastAssetDiagnosticsAt = timestamp;
}

function startGameLoop() {
  if (state.animationFrame) cancelAnimationFrame(state.animationFrame);
  gameFramePacer.reset();
  const gameCanvas = $('#gameCanvas');
  const frame = (timestamp) => {
    if (!state.gameActive || !state.gameReady) return;
    state.animationFrame = requestAnimationFrame(frame);
    if (!gameFramePacer.shouldRender(timestamp)) {
      return;
    }
    const frameWorkStartedAt = performance.now();
    state.lastFrameAt = timestamp;
    for (const [id, mob] of state.dyingMobs) {
      if (timestamp >= mob.deathExpiresAt) {
        state.dyingMobs.delete(id);
      }
    }
    updateAutoApproach(timestamp);
    updateActorMotions(timestamp);
    const actorSnapshotStartedAt = performance.now();
    const selfActor = state.players.get(state.selfId);
    gameCanvas.__gayaxMovementState = selfActor ? {
      at: timestamp,
      predictionAt: selfActor.prediction?.at ?? null,
      x: selfActor.rx,
      y: selfActor.ry,
      authoritativeX: selfActor.x,
      authoritativeY: selfActor.y,
      predictedX: selfActor.prediction?.x ?? selfActor.rx,
      predictedY: selfActor.prediction?.y ?? selfActor.ry,
      predictionError: selfActor.prediction
        ? Math.hypot(
          (selfActor.prediction?.x ?? selfActor.rx) - selfActor.x,
          (selfActor.prediction?.y ?? selfActor.ry) - selfActor.y,
        )
        : null,
      autoApproach: state.autoApproach?.targetId ?? null,
      speed: selfActor.moveSpeed ?? null,
      dirX: selfActor.dirX ?? 0,
      dirY: selfActor.dirY ?? 0,
      terrainCollisionUsable: isTerrainCollisionSnapshotUsable(
        state.world?.terrainCollision,
      ),
    } : null;
    state.renderer.setActors(actorSnapshot());
    const renderStartedAt = performance.now();
    state.renderer.render(timestamp);
    gameCanvas.__gayaxFrameTimings = state.renderer.getFrameTimings?.() ?? null;
    const diagnosticsStartedAt = performance.now();
    try {
      publishCharacterAssetDiagnostics(timestamp);
    } catch {
      state.lastAssetDiagnosticsAt = timestamp;
    }
    const nameplatesStartedAt = performance.now();
    if (timestamp - state.lastNameplatesAt >= 40) {
      state.lastNameplatesAt = timestamp;
      updateNameplates();
    }
    const portalLabelsStartedAt = performance.now();
    if (timestamp - state.lastPortalLabelsAt >= 200) {
      state.lastPortalLabelsAt = timestamp;
      updatePortalLabels();
    }
    const hudStartedAt = performance.now();
    if (timestamp - state.lastMinimapAt > 120) {
      state.lastMinimapAt = timestamp;
      drawMinimap();
      updateHud();
    }
    gameCanvas.__gayaxLoopTimings = {
      at: timestamp,
      motionMs: Number((actorSnapshotStartedAt - frameWorkStartedAt).toFixed(2)),
      snapshotMs: Number((renderStartedAt - actorSnapshotStartedAt).toFixed(2)),
      renderMs: Number((diagnosticsStartedAt - renderStartedAt).toFixed(2)),
      diagnosticsMs: Number((nameplatesStartedAt - diagnosticsStartedAt).toFixed(2)),
      nameplatesMs: Number((portalLabelsStartedAt - nameplatesStartedAt).toFixed(2)),
      portalLabelsMs: Number((hudStartedAt - portalLabelsStartedAt).toFixed(2)),
      hudMs: Number((performance.now() - hudStartedAt).toFixed(2)),
      totalMs: Number((performance.now() - frameWorkStartedAt).toFixed(2)),
    };
  };
  state.animationFrame = requestAnimationFrame(frame);
}

function appendChatMessage(message, system) {
  const container = $('#chatMessages');
  const line = document.createElement('div');
  line.className = 'chat-line';
  if (system || message.system) {
    line.classList.add('is-system');
    line.textContent = message.text;
  } else {
    line.style.setProperty('--chat-color', message.color || '#f3c969');
    const speaker = document.createElement('strong');
    speaker.textContent = `${message.name}：`;
    line.append(speaker, document.createTextNode(message.text));
  }
  container.append(line);
  while (container.children.length > 60) {
    container.firstElementChild.remove();
  }
  container.scrollTop = container.scrollHeight;
}

$('#chatForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = $('#chatInput');
  const text = input.value.trim();
  if (!text || !state.gameActive || state.dead) return;
  if (sendEnvelope('chat.send', { text })) {
    input.value = '';
    input.blur();
  }
});

$('#chatInput').addEventListener('focus', clearMovement);
$('#chatToggle').addEventListener('click', () => {
  $('#chatInput').focus();
});

function isTypingTarget(target) {
  return target instanceof HTMLElement
    && (target.matches('input, textarea, select') || target.isContentEditable);
}

function clearMovement({ allowWhileDead = false } = {}) {
  state.autoApproach = null;
  state.keys.clear();
  state.touchMove = { forward: 0, right: 0 };
  $('#touchJoystick')?.classList.remove('is-active');
  $('#touchStick').style.transform = 'translate(-50%, -50%) translate(0px, 0px)';
  if (state.gameActive) syncMovementInput({ allowWhileDead });
}

function movementVector() {
  if (
    state.autoApproach
    && state.gameActive
    && !state.menuOpen
    && !state.dead
  ) {
    const { dx, dy } = state.autoApproach;
    if (Number.isFinite(dx) && Number.isFinite(dy)) {
      return [dx, dy];
    }
  }
  let forward = 0;
  let right = 0;
  for (const code of state.keys) {
    const direction = keyDirections.get(code);
    if (direction === 'forward') forward += 1;
    else if (direction === 'backward') forward -= 1;
    else if (direction === 'right') right += 1;
    else if (direction === 'left') right -= 1;
  }
  forward += state.touchMove.forward;
  right += state.touchMove.right;
  forward = Math.max(-1, Math.min(1, forward));
  right = Math.max(-1, Math.min(1, right));
  const yaw = state.renderer?.getCamera?.().yaw ?? 0;
  return movementFromCamera(forward, right, yaw);
}

function syncMovementInput({ allowWhileDead = false } = {}) {
  if (!state.gameActive || state.menuOpen || (state.dead && !allowWhileDead)) return;
  const [dx, dy] = movementVector();
  const signature = `${dx.toFixed(3)},${dy.toFixed(3)}`;
  if (signature === state.lastMoveVector) return;
  state.lastMoveVector = signature;
  state.inputSeq += 1;
  sendEnvelope('input.move', { dx, dy, seq: state.inputSeq });
  $('.hud-controls')?.classList.add('is-hidden');
}

function basicAttackRange() {
  const combat = state.playerInfo?.combatStats ?? {};
  const range = Number(combat.range ?? combat.attackRange ?? 90);
  return Number.isFinite(range) && range > 0 ? range : 90;
}

function cancelAutoApproach({ sendStop = true } = {}) {
  const hadApproach = Boolean(state.autoApproach);
  state.autoApproach = null;
  if (
    hadApproach
    && sendStop
    && state.gameActive
    && !state.dead
    && state.keys.size === 0
    && Math.abs(state.touchMove.forward) < 0.001
    && Math.abs(state.touchMove.right) < 0.001
  ) {
    syncMovementInput();
  }
}

function startAutoApproach({
  targetId,
  action,
  skillId = null,
  range,
}) {
  const target = resolveActor(targetId);
  const self = state.players.get(state.selfId);
  const plan = planCombatApproach({
    selfX: self?.x,
    selfY: self?.y,
    targetX: target?.x,
    targetY: target?.y,
    range,
  });
  if (plan.status === 'invalid') {
    showToast('目标位置尚未同步，请稍后再试');
    return false;
  }
  if (plan.status === 'in-range') return false;
  state.keys.clear();
  state.touchMove = { forward: 0, right: 0 };
  $('#touchJoystick')?.classList.remove('is-active');
  $('#touchStick').style.transform = 'translate(-50%, -50%) translate(0px, 0px)';
  state.autoApproach = {
    targetId: targetId === null || targetId === undefined ? null : String(targetId),
    action,
    skillId,
    range: plan.range,
    dx: plan.dx,
    dy: plan.dy,
    distance: plan.distance,
    nextSyncAt: 0,
    startedAt: performance.now(),
  };
  showToast('目标超出射程，正在自动接近…', 1800);
  syncMovementInput();
  return true;
}

function updateAutoApproach(timestamp) {
  const approach = state.autoApproach;
  if (!approach) return;
  if (!state.gameActive || state.dead) {
    state.autoApproach = null;
    return;
  }
  const target = resolveActor(approach.targetId);
  const self = state.players.get(state.selfId);
  if (!target || !self || target.entityKind !== 'mob' || target.dead) {
    cancelAutoApproach();
    return;
  }
  const plan = planCombatApproach({
    selfX: self.x,
    selfY: self.y,
    targetX: target.x,
    targetY: target.y,
    range: approach.range,
  });
  if (plan.status === 'invalid') {
    cancelAutoApproach();
    showToast('失去目标位置，已停止接近');
    return;
  }
  if (plan.status === 'in-range') {
    state.autoApproach = null;
    syncMovementInput();
    if (approach.action === 'basic') {
      dispatchBasicAttack(approach.targetId);
    } else if (approach.action === 'skill') {
      dispatchSkillCast(approach.skillId, approach.targetId);
    }
    return;
  }
  approach.dx = plan.dx;
  approach.dy = plan.dy;
  approach.distance = plan.distance;
  if (timestamp >= approach.nextSyncAt) {
    approach.nextSyncAt = timestamp + 120;
    syncMovementInput();
  }
}

window.addEventListener('keydown', (event) => {
  if (state.dead) {
    if (event.code === 'Escape') event.preventDefault();
    return;
  }
  if (event.code === 'Escape') {
    if (state.npcDialog) closeNpcDialog();
    else if (state.menuOpen) closeGameMenu();
    else if (state.drawerOpen) closeDrawer();
    else if (document.activeElement === $('#chatInput')) $('#chatInput').blur();
    return;
  }
  if (state.npcDialog) {
    if (event.key === 'Tab') trapNpcDialogFocus(event);
    return;
  }
  if (
    event.code === 'Enter'
    && state.gameActive
    && !isTypingTarget(event.target)
    && !state.menuOpen
  ) {
    event.preventDefault();
    $('#chatInput').focus();
    return;
  }
  if (
    state.gameActive
    && !state.menuOpen
    && !isTypingTarget(event.target)
    && /^Digit[1-6]$/.test(event.code)
  ) {
    const shortcut = event.code.slice(-1);
    const button = document.querySelector(
      `#actionSlots .action-slot[data-shortcut="${shortcut}"]`,
    );
    event.preventDefault();
    if (button && !button.disabled) button.click();
    return;
  }
  if (
    !state.gameActive
    || state.menuOpen
    || isTypingTarget(event.target)
    || !keyDirections.has(event.code)
  ) {
    return;
  }
  event.preventDefault();
  state.autoApproach = null;
  state.keys.add(event.code);
  syncMovementInput();
});

window.addEventListener('keyup', (event) => {
  if (!keyDirections.has(event.code)) return;
  if (state.gameActive && !isTypingTarget(event.target)) event.preventDefault();
  state.keys.delete(event.code);
  if (state.gameActive && !state.dead) syncMovementInput();
});

window.addEventListener('blur', clearMovement);

function pointerPosition(event) {
  const rect = $('#gameCanvas').getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function normalizePicked(picked) {
  if (!picked) return null;
  const id = typeof picked === 'object' ? picked.id : picked;
  return resolveActor(id);
}

function setHoveredTarget(actor) {
  if (state.hoveredTarget === actor) return;
  state.hoveredTarget = actor;
  if (actor) $('#gameCanvas').style.cursor = 'pointer';
  else $('#gameCanvas').style.cursor = state.cameraDrag ? 'grabbing' : '';
}

function skillPresentationFor(skillId) {
  return resolveSkillPresentation(skillId, {
    runtimeCatalog: state.gameplayRules?.skillRuntime ?? {},
    effects: state.gameplayRules?.skillEffects ?? {},
  });
}

function skillDisplayName(skillId) {
  return state.skillNames.get(Number(skillId)) || `技能 #${skillId}`;
}

function createActionButton({
  kind,
  shortcut,
  glyph,
  label,
  skillId = null,
  title = '',
}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action-slot';
  button.classList.toggle('is-basic', kind === 'basic');
  button.dataset.actionKind = kind;
  button.dataset.shortcut = String(shortcut);
  if (skillId !== null) button.dataset.skillId = String(skillId);
  button.title = title || label;
  const key = document.createElement('kbd');
  key.textContent = String(shortcut);
  const icon = document.createElement('span');
  icon.className = 'slot-glyph';
  icon.textContent = glyph;
  const name = document.createElement('span');
  name.className = 'slot-label';
  name.textContent = label;
  const cooldown = document.createElement('i');
  cooldown.className = 'slot-cooldown';
  const cooldownText = document.createElement('small');
  cooldownText.className = 'slot-cooldown-text';
  button.append(key, icon, name, cooldown, cooldownText);
  button.addEventListener('click', () => {
    if (kind === 'basic') performBasicAttack();
    else performSkill(skillId);
  });
  return button;
}

function renderActionBar() {
  const container = $('#actionSlots');
  if (!container) return;
  container.replaceChildren();
  container.append(createActionButton({
    kind: 'basic',
    shortcut: 1,
    glyph: '刃',
    label: '普通攻击',
    title: '对当前敌对目标发动普通攻击（快捷键 1）',
  }));
  const learned = selectActionBarSkills(state.playerInfo?.learnedSkills, {
    runtimeCatalog: state.gameplayRules?.skillRuntime ?? {},
    effects: state.gameplayRules?.skillEffects ?? {},
    limit: 5,
  });
  learned.forEach((entry, index) => {
    const { presentation } = entry;
    const name = skillDisplayName(entry.skillId);
    container.append(createActionButton({
      kind: 'skill',
      shortcut: index + 2,
      glyph: presentation.glyph,
      label: name,
      skillId: entry.skillId,
      title:
        `${name} Lv.${entry.level} · ${presentation.statusLabel} · ${presentation.detailLabel}`,
    }));
  });
  refreshActionBarState();
}

function refreshTravelCooldownState() {
  const now = Date.now();
  const remaining = Math.max(0, state.travelReadyAt - now);
  for (const button of document.querySelectorAll('[data-travel-world]')) {
    const base = button.dataset.label || button.textContent;
    button.dataset.label = base;
    const busy = state.travelPendingId === button.dataset.travelWorld;
    button.disabled = state.dead || !state.gameReady || busy || remaining > 0;
    button.textContent = busy
      ? '正在开启传送阵…'
      : remaining > 0
        ? `传送阵稳定中 ${(remaining / 1000).toFixed(1)}s`
        : base;
  }
}

function refreshActionBarState() {
  const now = Date.now();
  for (const button of document.querySelectorAll('#actionSlots .action-slot')) {
    const kind = button.dataset.actionKind;
    const cooldownText = button.querySelector('.slot-cooldown-text');
    const mask = button.querySelector('.slot-cooldown');
    if (kind === 'basic') {
      const total = Math.max(300, Number(state.playerInfo?.combatStats?.cooldownMs ?? 800));
      const remaining = Math.max(0, state.attackReadyAt - now);
      const target = state.selectedTarget;
      const unavailable = !target
        || target.id === state.selfId
        || target.entityKind !== 'mob';
      button.disabled = state.dead || remaining > 0;
      button.classList.toggle('is-cooling', remaining > 0);
      button.classList.toggle('is-unavailable', unavailable);
      if (mask) mask.style.height = `${Math.min(100, (remaining / total) * 100)}%`;
      if (cooldownText) {
        cooldownText.textContent = remaining > 0
          ? `${(remaining / 1000).toFixed(1)}s`
          : '';
      }
      continue;
    }
    const skillId = Number(button.dataset.skillId);
    const presentation = skillPresentationFor(skillId);
    if (!presentation.castable) {
      button.disabled = true;
      button.classList.add('is-unavailable');
      if (cooldownText) cooldownText.textContent = '不可施放';
      continue;
    }
    const effect = presentation.effect;
    const total = Math.max(100, Number(effect.cooldownMs ?? 1500));
    const remaining = Math.max(0, (state.skillReadyAt.get(skillId) ?? 0) - now);
    const mp = Number(state.playerInfo?.mp ?? 0);
    const target = state.selectedTarget;
    const needsTarget = effect.kind !== 'heal';
    const unavailable = mp < (effect.mpCost ?? 0)
      || (needsTarget && (!target || target.id === state.selfId || target.entityKind !== 'mob'));
    button.disabled = state.dead || remaining > 0;
    button.classList.toggle('is-cooling', remaining > 0);
    button.classList.toggle('is-unavailable', unavailable);
    if (mask) mask.style.height = `${Math.min(100, (remaining / total) * 100)}%`;
    if (cooldownText) {
      cooldownText.textContent = remaining > 0
        ? `${(remaining / 1000).toFixed(1)}s`
        : mp < (effect.mpCost ?? 0)
          ? '法力不足'
          : needsTarget && unavailable
            ? '需目标'
            : '';
    }
  }
  refreshTravelCooldownState();
}

function performBasicAttack() {
  if (!state.gameActive || !state.gameReady || state.npcDialog) return;
  if (state.dead) return;
  const now = Date.now();
  if (now < state.attackReadyAt) {
    showToast('普通攻击尚在冷却');
    return;
  }
  const target = state.selectedTarget;
  if (!target || target.id === state.selfId) {
    showToast('请先点击地图中的敌对生物');
    return;
  }
  if (target.entityKind !== 'mob') {
    showToast('只能攻击敌对生物');
    return;
  }
  const self = state.players.get(state.selfId);
  const plan = planCombatApproach({
    selfX: self?.x,
    selfY: self?.y,
    targetX: target.x,
    targetY: target.y,
    range: basicAttackRange(),
  });
  if (plan.status === 'invalid') {
    showToast('目标位置尚未同步，请稍后再试');
    return;
  }
  if (
    plan.status === 'approach'
    && startAutoApproach({
      targetId: target.id,
      action: 'basic',
      range: basicAttackRange(),
    })
  ) {
    return;
  }
  dispatchBasicAttack(target.id);
}

function dispatchBasicAttack(targetId) {
  if (!state.gameActive || !state.gameReady || state.dead) return;
  const now = Date.now();
  if (now < state.attackReadyAt) return;
  const target = resolveActor(targetId);
  if (!target || target.entityKind !== 'mob' || target.dead) {
    showToast('攻击目标已不存在');
    return;
  }
  if (!sendEnvelope('combat.attack', { targetId: target.id })) {
    showToast('世界连接尚未就绪');
    return;
  }
  const cooldown = Math.max(300, Number(state.playerInfo?.combatStats?.cooldownMs ?? 800));
  state.attackReadyAt = now + cooldown;
  state.pendingCombat = {
    type: 'basic',
    targetId: target.id,
    range: basicAttackRange(),
  };
  refreshActionBarState();
}

function performSkill(skillId) {
  if (!state.gameActive || !state.gameReady || state.npcDialog) return;
  if (state.dead) return;
  const presentation = skillPresentationFor(skillId);
  if (!presentation.castable) {
    showToast(presentation.detailLabel || '该技能效果尚未确认，暂不可施放');
    return;
  }
  const now = Date.now();
  if (now < (state.skillReadyAt.get(skillId) ?? 0)) {
    showToast(`${skillDisplayName(skillId)} 尚在冷却`);
    return;
  }
  const effect = presentation.effect;
  if (Number(state.playerInfo?.mp ?? 0) < Number(effect.mpCost ?? 0)) {
    showToast('法力不足');
    return;
  }
  const target = state.selectedTarget;
  if (
    effect.kind !== 'heal'
    && (!target || target.id === state.selfId || target.entityKind !== 'mob')
  ) {
    showToast('请先点击地图中的敌对生物');
    return;
  }
  if (effect.kind !== 'heal') {
    const self = state.players.get(state.selfId);
    const range = Number(effect.range) > 0 ? Number(effect.range) : 110;
    const plan = planCombatApproach({
      selfX: self?.x,
      selfY: self?.y,
      targetX: target.x,
      targetY: target.y,
      range,
    });
    if (plan.status === 'invalid') {
      showToast('目标位置尚未同步，请稍后再试');
      return;
    }
    if (
      plan.status === 'approach'
      && startAutoApproach({
        targetId: target.id,
        action: 'skill',
        skillId,
        range,
      })
    ) {
      return;
    }
  }
  dispatchSkillCast(skillId, target?.id ?? null);
}

function dispatchSkillCast(skillId, targetId) {
  if (!state.gameActive || !state.gameReady || state.dead) return;
  const presentation = skillPresentationFor(skillId);
  if (!presentation.castable) return;
  const now = Date.now();
  if (now < (state.skillReadyAt.get(skillId) ?? 0)) return;
  const effect = presentation.effect;
  if (Number(state.playerInfo?.mp ?? 0) < Number(effect.mpCost ?? 0)) {
    showToast('法力不足');
    return;
  }
  const target = targetId === null ? null : resolveActor(targetId);
  if (
    effect.kind !== 'heal'
    && (!target || target.entityKind !== 'mob' || target.dead)
  ) {
    showToast('技能目标已不存在');
    return;
  }
  const payload = effect.kind === 'heal'
    ? { skillId }
    : { skillId, targetId: target.id };
  if (!sendEnvelope('combat.skill', payload)) {
    showToast('世界连接尚未就绪');
    return;
  }
  state.skillReadyAt.set(skillId, now + Math.max(100, Number(effect.cooldownMs ?? 1500)));
  state.pendingCombat = {
    type: 'skill',
    skillId,
    targetId: target?.id ?? null,
    range: Number(effect.range) > 0 ? Number(effect.range) : 110,
  };
  refreshActionBarState();
}

function updateTargetPanel() {
  const target = state.selectedTarget;
  const panel = $('#targetPanel');
  const interact = $('#targetInteract');
  if (!target || target.id === state.selfId) {
    panel.hidden = true;
    interact.hidden = true;
    interact.disabled = true;
    delete panel.dataset.targetId;
    delete panel.dataset.targetX;
    delete panel.dataset.targetY;
    return;
  }
  panel.hidden = false;
  panel.dataset.targetId = String(target.id);
  if (Number.isFinite(Number(target.x))) panel.dataset.targetX = String(target.x);
  if (Number.isFinite(Number(target.y))) panel.dataset.targetY = String(target.y);
  const isPlayer = target.entityKind === 'player';
  const isMob = target.entityKind === 'mob';
  $('#targetKind').textContent = isPlayer
    ? '冒险者'
    : isMob
      ? target.hasNpcRoles ? '城镇 NPC / 刷怪点' : '原版野外生物'
      : '世界实体';
  $('#targetName').textContent = target.name || `#${target.id}`;
  const level = formatLevel(target.level);
  const detail = isPlayer
    ? `${level} · 玩家`
    : [
        level,
        target.mobId ? `Mob #${target.mobId}` : null,
        target.hasNpcRoles ? '含 NPC 职责' : '原版刷怪点',
      ].filter(Boolean).join(' · ');
  $('#targetMeta').textContent = detail;
  const maxHp = Math.max(1, Number(target.maxHp ?? target.baseHp ?? 1));
  const hp = Math.max(0, Math.min(maxHp, Number(target.hp ?? maxHp)));
  $('#targetHealthFill').style.width = `${(hp / maxHp) * 100}%`;
  $('#targetHealthText').textContent = `HP ${Math.round(hp)} / ${Math.round(maxHp)}`;
  const attack = $('#targetAttack');
  const remaining = Math.max(0, state.attackReadyAt - Date.now());
  attack.disabled = state.dead || !isMob || !state.gameReady;
  attack.textContent = remaining > 0
    ? `冷却 ${(remaining / 1000).toFixed(1)}s`
    : '普通攻击';
  const canInteract = isMob && Boolean(target.hasNpcRoles);
  interact.hidden = !canInteract;
  interact.disabled = (
    state.dead
    || !canInteract
    || !state.gameReady
    || state.npcDialogPending
    || Boolean(state.npcDialog)
  );
  interact.textContent = state.npcDialogPending
    ? '交互中…'
    : npcInteractLabel(target.roles);
  const self = state.players.get(state.selfId);
  const distance = isMob && self
    ? planCombatApproach({
      selfX: self.x,
      selfY: self.y,
      targetX: target.x,
      targetY: target.y,
      range: basicAttackRange(),
    })
    : null;
  const rangeHint = distance?.status === 'invalid' || !distance
    ? ''
    : distance.status === 'in-range'
      ? ` · 距离 ${Math.round(distance.distance)} / 射程 ${Math.round(distance.range)}`
      : ` · 距离 ${Math.round(distance.distance)} / 射程 ${Math.round(distance.range)} · 按 1 自动接近`;
  $('#targetAttackHint').textContent = isPlayer
    ? '玩家不可被攻击'
    : !isMob
      ? '当前目标不可攻击'
      : target.hasNpcRoles
        ? '可交互 · 普通攻击由服务器拒绝'
        : `${state.autoApproach ? '自动接近中' : '按 1 或点击攻击'}${rangeHint}`;
}

function interactWithSelectedTarget() {
  const target = state.selectedTarget;
  if (
    !target
    || target.entityKind !== 'mob'
    || !target.hasNpcRoles
    || state.npcDialogPending
    || state.npcDialog
  ) {
    return;
  }
  if (state.dead) return;
  if (!sendEnvelope('npc.interact', { targetId: target.id })) {
    showToast('世界连接尚未就绪');
    return;
  }
  state.npcDialogPending = true;
  updateTargetPanel();
}

$('#targetClose').addEventListener('click', () => {
  state.selectedTarget = null;
  updateTargetPanel();
});
$('#targetAttack').addEventListener('click', performBasicAttack);
$('#targetInteract').addEventListener('click', interactWithSelectedTarget);
$('#npcDialogClose').addEventListener('click', closeNpcDialog);
$('#npcDialog').addEventListener('click', (event) => {
  if (event.target === $('#npcDialog')) closeNpcDialog();
});

const gameCanvas = $('#gameCanvas');
const TOUCH_TAP_THRESHOLD_PX = 9;

function selectActorTarget(actor) {
  if (state.dead) return;
  const picked = normalizePicked(actor);
  const nextTarget = picked && picked.id !== state.selfId ? picked : null;
  if (
    state.autoApproach
    && String(state.autoApproach.targetId) !== String(nextTarget?.id ?? '')
  ) {
    cancelAutoApproach();
  }
  state.selectedTarget = nextTarget;
  updateTargetPanel();
}

function selectCanvasTarget(event) {
  const pointer = pointerPosition(event);
  selectActorTarget(state.renderer.pickActor(pointer.x, pointer.y));
}

$('#nameplateLayer').addEventListener('pointerdown', (event) => {
  if (!state.gameReady || state.menuOpen || state.npcDialog || state.dead) return;
  const plate = event.target.closest?.('.nameplate');
  if (!plate) return;
  event.preventDefault();
  event.stopPropagation();
  selectActorTarget(resolveActor(plate.dataset.actorId));
});

gameCanvas.addEventListener('contextmenu', (event) => event.preventDefault());
gameCanvas.addEventListener('pointerdown', (event) => {
  if (!state.gameReady || state.menuOpen || state.dead) return;
  const pointer = pointerPosition(event);
  if (event.button === 2 || event.button === 1 || event.pointerType === 'touch') {
    const isTouch = event.pointerType === 'touch';
    state.cameraDrag = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      moved: 0,
      isTouch,
      dragging: !isTouch,
    };
    gameCanvas.setPointerCapture(event.pointerId);
    if (!isTouch) {
      gameCanvas.classList.add('is-dragging');
      gameCanvas.style.cursor = 'grabbing';
    }
  } else if (event.button === 0) {
    state.pointerDown = {
      ...pointer,
      pointerId: event.pointerId,
    };
  }
});

gameCanvas.addEventListener('pointermove', (event) => {
  if (!state.gameReady || state.dead) return;
  if (state.cameraDrag?.pointerId === event.pointerId) {
    const drag = state.cameraDrag;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (!drag.dragging) {
      const travel = Math.hypot(
        event.clientX - drag.startX,
        event.clientY - drag.startY,
      );
      if (travel < TOUCH_TAP_THRESHOLD_PX) return;
      drag.dragging = true;
      gameCanvas.classList.add('is-dragging');
      gameCanvas.style.cursor = 'grabbing';
      state.renderer.orbitBy(
        event.clientX - drag.startX,
        event.clientY - drag.startY,
      );
      syncMovementInput();
      return;
    }
    state.renderer.orbitBy(dx, dy);
    syncMovementInput();
    return;
  }
  const pointer = pointerPosition(event);
  const picked = normalizePicked(state.renderer.pickActor(pointer.x, pointer.y));
  setHoveredTarget(picked && picked.id !== state.selfId ? picked : null);
});

function finishCanvasPointer(event) {
  if (state.cameraDrag?.pointerId === event.pointerId) {
    const drag = state.cameraDrag;
    const travel = Math.hypot(
      event.clientX - drag.startX,
      event.clientY - drag.startY,
    );
    state.cameraDrag = null;
    gameCanvas.classList.remove('is-dragging');
    gameCanvas.style.cursor = state.hoveredTarget ? 'pointer' : '';
    if (
      event.type === 'pointerup'
      && drag.isTouch
      && !drag.dragging
      && travel < TOUCH_TAP_THRESHOLD_PX
    ) {
      selectCanvasTarget(event);
      return;
    }
  }
  if (state.pointerDown?.pointerId === event.pointerId) {
    const down = state.pointerDown;
    const pointer = pointerPosition(event);
    const distance = Math.hypot(pointer.x - down.x, pointer.y - down.y);
    if (distance < 6) selectCanvasTarget(event);
  }
  state.pointerDown = null;
}

gameCanvas.addEventListener('pointerup', finishCanvasPointer);
gameCanvas.addEventListener('pointercancel', finishCanvasPointer);
gameCanvas.addEventListener('pointerleave', () => {
  if (!state.cameraDrag) setHoveredTarget(null);
});
gameCanvas.addEventListener('wheel', (event) => {
  if (!state.gameReady || state.menuOpen || state.dead) return;
  event.preventDefault();
  state.renderer.zoomBy(event.deltaY);
}, { passive: false });

function setupTouchJoystick() {
  const base = $('#touchJoystick');
  const stick = $('#touchStick');
  let pointerId = null;
  const update = (event) => {
    if (!state.gameActive || state.menuOpen || state.dead) return;
    const rect = base.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const radius = rect.width * 0.32;
    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;
    const length = Math.hypot(dx, dy);
    if (length > radius) {
      dx = (dx / length) * radius;
      dy = (dy / length) * radius;
    }
    stick.style.transform =
      `translate(-50%, -50%) translate(${dx}px, ${dy}px)`;
    state.touchMove = {
      forward: Math.max(-1, Math.min(1, -dy / radius)),
      right: Math.max(-1, Math.min(1, dx / radius)),
    };
    syncMovementInput();
  };
  base.addEventListener('pointerdown', (event) => {
    if (!state.gameActive || state.menuOpen || state.dead) return;
    state.autoApproach = null;
    pointerId = event.pointerId;
    base.setPointerCapture(pointerId);
    base.classList.add('is-active');
    update(event);
  });
  base.addEventListener('pointermove', (event) => {
    if (pointerId === event.pointerId) update(event);
  });
  const end = (event) => {
    if (pointerId !== event.pointerId) return;
    pointerId = null;
    base.classList.remove('is-active');
    state.touchMove = { forward: 0, right: 0 };
    stick.style.transform = 'translate(-50%, -50%) translate(0px, 0px)';
    syncMovementInput();
  };
  base.addEventListener('pointerup', end);
  base.addEventListener('pointercancel', end);
}

function clearNameplates() {
  state.nameplates.clear();
  $('#nameplateLayer').replaceChildren();
}

function updateNameplates() {
  if (!state.renderer || !state.gameReady) return;
  const self = state.players.get(state.selfId);
  if (!self) return;
  const candidates = [
    ...Array.from(state.players.values(), (actor) => ({
      actor,
      kind: 'player',
      priority: actor.id === state.selfId ? 0 : 3,
      distance: Math.hypot(actor.rx - self.rx, actor.ry - self.ry),
    })),
    ...Array.from(state.mobs.values(), (actor) => ({
      actor,
      kind: 'mob',
      priority: actor.id === state.selectedTarget?.id || actor.id === state.hoveredTarget?.id
        ? 1
        : actor.hasNpcRoles
          ? 4
          : 5,
      distance: Math.hypot(actor.rx - self.rx, actor.ry - self.ry),
    }))
      .filter((entry) => entry.distance <= 760)
      .sort((left, right) => left.distance - right.distance)
      .slice(0, 60),
  ].sort((left, right) => (
    left.priority - right.priority || left.distance - right.distance
  ));

  const layer = $('#nameplateLayer');
  const viewport = overlayViewport.width > 0 && overlayViewport.height > 0
    ? overlayViewport
    : measureOverlayViewport();
  const width = viewport.width;
  const height = viewport.height;
  const now = Date.now();
  const visibleIds = new Set();
  const occupied = [];
  for (const { actor, kind } of candidates) {
    if (visibleIds.size >= 22) break;
    const projected = state.renderer.projectActor(actor.id);
    if (!projected?.visible) continue;
    if (
      projected.x < -100
      || projected.x > width + 100
      || projected.y < -60
      || projected.y > height + 80
    ) {
      continue;
    }
    const isSelf = actor.id === state.selfId;
    const isSelected = actor.id === state.selectedTarget?.id;
    const isHovered = actor.id === state.hoveredTarget?.id;
    const isHit = isSelf && now < state.selfHitUntil;
    const bounds = {
      left: projected.x - 78,
      right: projected.x + 78,
      top: projected.y - 44,
      bottom: projected.y + 4,
    };
    const collides = occupied.some((other) => (
      bounds.left < other.right
      && bounds.right > other.left
      && bounds.top < other.bottom
      && bounds.bottom > other.top
    ));
    if (collides && !isSelf && !isSelected && !isHovered) {
      continue;
    }
    occupied.push(bounds);
    visibleIds.add(actor.id);
    let element = state.nameplates.get(actor.id);
    if (!element) {
      element = document.createElement('div');
      element.className = 'nameplate';
      const name = document.createElement('span');
      name.className = 'nameplate-name';
      const meta = document.createElement('small');
      meta.className = 'nameplate-meta';
      element.append(name, meta);
      layer.append(element);
      state.nameplates.set(actor.id, element);
    }
    let cache = nameplateRenderCache.get(element);
    if (!cache) {
      cache = {
        nameNode: element.querySelector('.nameplate-name'),
        metaNode: element.querySelector('.nameplate-meta'),
        className: '',
        color: '',
        transform: '',
        nameText: null,
        metaText: null,
        hidden: true,
      };
      nameplateRenderCache.set(element, cache);
    }
    element.dataset.actorId = actor.id;
    if (cache.hidden) {
      element.hidden = false;
      cache.hidden = false;
    }
    const className = [
      'nameplate',
      'is-visible',
      kind === 'player' ? 'is-player' : 'is-mob',
      isSelf ? 'is-self' : '',
      kind === 'mob' && actor.hasNpcRoles ? 'is-npc' : '',
      isSelected ? 'is-selected' : '',
      isHovered ? 'is-hovered' : '',
      isHit ? 'is-hit' : '',
    ].filter(Boolean).join(' ');
    if (cache.className !== className) {
      element.className = className;
      cache.className = className;
    }
    const color = kind === 'player'
      ? actor.color || '#a8dbe0'
      : actor.hasNpcRoles
        ? '#d9b36c'
        : '#d7a46e';
    if (cache.color !== color) {
      element.style.setProperty('--nameplate-color', color);
      cache.color = color;
    }
    const transform =
      `translate3d(${projected.x.toFixed(1)}px, ${projected.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    if (cache.transform !== transform) {
      element.style.transform = transform;
      cache.transform = transform;
    }
    const nameText = kind === 'player' && isSelf
      ? `${actor.name} · 你`
      : actor.name || `#${actor.id}`;
    if (cache.nameText !== nameText && cache.nameNode) {
      cache.nameNode.textContent = nameText;
      cache.nameText = nameText;
    }
    const metaText = formatLevel(actor.level);
    if (cache.metaText !== metaText && cache.metaNode) {
      cache.metaNode.textContent = metaText;
      cache.metaText = metaText;
    }
  }
  for (const [id, element] of state.nameplates) {
    if (!visibleIds.has(id)) {
      const cache = nameplateRenderCache.get(element);
      if (!cache?.hidden) {
        element.hidden = true;
        element.classList.remove('is-visible');
        if (cache) {
          cache.hidden = true;
          cache.className = '';
        }
      }
    }
  }
}

function drawMinimap() {
  const canvas = $('#minimapCanvas');
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const world = state.world;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, width / 2 - 2, 0, Math.PI * 2);
  ctx.clip();
  const gradient = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    8,
    width * 0.5,
    height * 0.5,
    width * 0.6,
  );
  gradient.addColorStop(0, '#263c35');
  gradient.addColorStop(1, '#080f10');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  if (!world) {
    ctx.restore();
    return;
  }
  const mapWidth = world.width;
  const mapHeight = world.height;
  const scale = Math.min((width - 12) / mapWidth, (height - 12) / mapHeight);
  const drawWidth = mapWidth * scale;
  const drawHeight = mapHeight * scale;
  const originX = (width - drawWidth) / 2;
  const originY = (height - drawHeight) / 2;
  if (state.minimapImage) {
    ctx.globalAlpha = 0.78;
    ctx.drawImage(state.minimapImage, originX, originY, drawWidth, drawHeight);
    ctx.globalAlpha = 1;
  }
  const toMap = (actor) => ({
    x: originX + Math.max(0, Math.min(1, actor.rx / mapWidth)) * drawWidth,
    y: originY + Math.max(0, Math.min(1, actor.ry / mapHeight)) * drawHeight,
  });
  for (const mob of state.mobs.values()) {
    const point = toMap(mob);
    ctx.fillStyle = mob.hasNpcRoles ? 'rgba(244,197,107,0.85)' : 'rgba(221,114,88,0.72)';
    ctx.beginPath();
    ctx.arc(point.x, point.y, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const player of state.players.values()) {
    if (player.id === state.selfId) continue;
    const point = toMap(player);
    ctx.fillStyle = player.color || '#9fd8ff';
    ctx.beginPath();
    ctx.arc(point.x, point.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const portal of worldPortals()) {
    const boxes = Array.isArray(portal.triggerBoxes)
      ? portal.triggerBoxes
      : portal.triggerBox
        ? [portal.triggerBox]
        : [];
    const active = portal.id === state.nearbyPortalId;
    const primaryBox = boxes[0];
    const point = primaryBox
      ? toMap({
          rx: (primaryBox.min.x + primaryBox.max.x) / 2,
          ry: (primaryBox.min.y + primaryBox.max.y) / 2,
        })
      : toMap({ rx: portal.x, ry: portal.y });
    ctx.strokeStyle = 'rgba(109, 232, 239, 0.94)';
    ctx.fillStyle = 'rgba(109, 232, 239, 0.28)';
    ctx.lineWidth = active ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.arc(point.x, point.y, active ? 4.6 : 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (active) {
      for (const box of boxes) {
        const topLeft = toMap({ rx: box.min.x, ry: box.max.y });
        const bottomRight = toMap({ rx: box.max.x, ry: box.min.y });
        ctx.strokeRect(
          topLeft.x,
          topLeft.y,
          Math.max(2, bottomRight.x - topLeft.x),
          Math.max(2, bottomRight.y - topLeft.y),
        );
      }
      ctx.fillStyle = '#fff4d6';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const self = state.players.get(state.selfId);
  if (self) {
    const point = toMap(self);
    ctx.fillStyle = '#fff4d6';
    ctx.strokeStyle = '#1b1408';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y - 6);
    ctx.lineTo(point.x + 4.5, point.y + 5);
    ctx.lineTo(point.x - 4.5, point.y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(217,179,108,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, width / 2 - 2, 0, Math.PI * 2);
  ctx.stroke();
}

function appendTextElement(parent, tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function skillEntriesForDrawer() {
  return normalizeLearnedSkills(state.playerInfo?.learnedSkills);
}

function learnSkillFromDrawer(skillId) {
  if (state.pendingLearnSkillId !== null) return;
  if (Number(state.playerInfo?.skillPoints ?? 0) < 1) {
    showToast('技能点不足');
    return;
  }
  if (!sendEnvelope('skill.learn', { skillId })) {
    showToast('世界连接尚未就绪');
    return;
  }
  state.pendingLearnSkillId = skillId;
  renderCharacterDrawer();
}

function equipmentRenderSummary() {
  const self = state.players.get(state.selfId);
  const attachments = Array.isArray(self?.appearance?.attachments)
    ? self.appearance.attachments
    : [];
  const renderStats = state.renderer?.getRenderStats?.() ?? {};
  const attachmentErrors = Object.values(
    renderStats.attachmentErrors ?? {},
  ).reduce((total, count) => total + (Number(count) || 0), 0);
  const appearanceEquippedCount = Number(
    self?.appearance?.diagnostics?.equippedCount,
  );
  const selfAttachmentMeshes = Number(renderStats.selfAttachmentMeshes);
  const selfAttachmentLoading = Number(renderStats.selfAttachmentLoading);
  const selfAttachmentErrors = Number(renderStats.selfAttachmentErrors);
  return {
    attachmentCount: attachments.length,
    equippedCount: Number.isFinite(appearanceEquippedCount)
      ? appearanceEquippedCount
      : attachments.length,
    readyAttachmentMeshes: Number.isFinite(selfAttachmentMeshes)
      ? selfAttachmentMeshes
      : Number(renderStats.attachmentMeshes) || 0,
    loadingAttachments: Number.isFinite(selfAttachmentLoading)
      ? selfAttachmentLoading
      : Number(renderStats.attachmentLoading) || 0,
    attachmentErrors: Number.isFinite(selfAttachmentErrors)
      ? selfAttachmentErrors
      : attachmentErrors,
  };
}

function syncEquipmentViewControls() {
  const active = Boolean(
    state.renderer?.getEquipmentViewState?.().active,
  );
  const canvas = $('#gameCanvas');
  if (canvas) {
    canvas.dataset.equipmentView = active ? 'focused' : 'default';
  }
  for (const button of document.querySelectorAll('button[data-equipment-view]')) {
    const mode = button.dataset.equipmentView;
    button.setAttribute(
      'aria-pressed',
      String(mode === 'focus' ? active : !active),
    );
  }
}

function setEquipmentView(mode) {
  if (!state.gameActive || !state.gameReady || !state.renderer) {
    showToast('3D 世界尚未就绪');
    return;
  }
  if (mode === 'focus') {
    const result = state.renderer.focusEquipment?.();
    if (!result?.active) {
      showToast('当前角色模型尚未就绪，暂时无法切换装备近景');
      return;
    }
    syncEquipmentViewControls();
    showToast('已切换到装备近景：拖拽旋转，滚轮缩放', 2400);
    return;
  }
  state.renderer.resetEquipmentView?.();
  syncEquipmentViewControls();
  showToast('镜头已复位', 1800);
}

function createEquipmentViewSection(equippedCount = null) {
  const section = document.createElement('section');
  section.className = 'equipment-view-section';
  const summary = equipmentRenderSummary();
  const displayedCount = Number.isFinite(equippedCount)
    ? equippedCount
    : summary.equippedCount;
  const statusParts = [];
  if (displayedCount > 0) {
    statusParts.push(`已穿戴 ${displayedCount} 件`);
  } else {
    statusParts.push('当前未穿戴装备');
  }
  statusParts.push(`当前模型已挂载 ${summary.readyAttachmentMeshes} 件装备网格`);
  if (summary.loadingAttachments > 0) {
    statusParts.push(`${summary.loadingAttachments} 件载入中`);
  }
  if (summary.attachmentErrors > 0) {
    statusParts.push(`${summary.attachmentErrors} 个网格/贴图错误`);
  }
  appendTextElement(section, 'h3', '', '角色与装备近景');
  appendTextElement(
    section,
    'p',
    'equipment-view-summary',
    `${statusParts.join(' · ')}。纯属性饰品或缺少独立几何的原版物品不会新增模型。`,
  );
  const actions = document.createElement('div');
  actions.className = 'equipment-view-actions';
  const focusButton = document.createElement('button');
  focusButton.type = 'button';
  focusButton.className = 'drawer-button';
  focusButton.dataset.equipmentView = 'focus';
  focusButton.textContent = '近景查看装备';
  focusButton.disabled = !state.gameReady || !state.renderer;
  focusButton.addEventListener('click', () => setEquipmentView('focus'));
  const resetButton = document.createElement('button');
  resetButton.type = 'button';
  resetButton.className = 'drawer-button';
  resetButton.dataset.equipmentView = 'reset';
  resetButton.textContent = '复位镜头';
  resetButton.disabled = !state.gameReady || !state.renderer;
  resetButton.addEventListener('click', () => setEquipmentView('reset'));
  actions.append(focusButton, resetButton);
  section.append(actions);
  const viewState = state.renderer?.getEquipmentViewState?.();
  const active = Boolean(viewState?.active);
  focusButton.setAttribute('aria-pressed', String(active));
  resetButton.setAttribute('aria-pressed', String(!active));
  syncEquipmentViewControls();
  return section;
}

function renderCharacterDrawer() {
  if (state.drawerOpen !== 'character') return;
  $('#drawerTitle').textContent = '角色';
  const body = $('#drawerBody');
  body.replaceChildren();
  const self = state.players.get(state.selfId);
  const options = state.characterOptions;
  const race = options?.races.find((item) => item.id === self?.raceId);
  const characterClass = options?.classes.find(
    (item) => item.id === self?.classId,
  );
  const gender = options?.genders.find((item) => item.id === self?.genderId);
  const stats = state.playerInfo?.stats;
  const statsText = stats
    ? characterStatDefinitions
      .map(({ key, label }) => `${label} ${stats[key]}`)
      .join(' · ')
    : '—';
  const combat = state.playerInfo?.combatStats;
  const combatText = combat
    ? `攻击 ${combat.attackMin ?? 0}-${combat.attackMax ?? 0} · 护甲 ${Math.round(combat.armor ?? 0)} · 间隔 ${Math.round(combat.cooldownMs ?? 0)}ms`
    : '—';
  const rows = [
    ['姓名', state.playerInfo?.name || self?.name || '—'],
    ['种族 / 职业', [race?.name, characterClass?.name].filter(Boolean).join(' · ') || '—'],
    ['性别', gender?.name || '—'],
    ['等级', `Lv.${state.playerInfo?.level ?? self?.level ?? 1}`],
    ['生命', `${Math.round(self?.hp ?? 0)} / ${Math.round(self?.maxHp ?? 0)}`],
    ['法力', `${Math.round(self?.mp ?? 0)} / ${Math.round(self?.maxMp ?? 0)}`],
    ['体力', `${Math.round(self?.sp ?? 0)} / ${Math.round(self?.maxSp ?? 0)}`],
    ['五维', statsText],
    ['战斗属性', combatText],
    ['经验', Number.isFinite(state.playerInfo?.xp) ? state.playerInfo.xp : '—'],
    ['金币', Number.isFinite(state.playerInfo?.gold) ? state.playerInfo.gold : '—'],
    ['所在区域', state.world?.name || '—'],
  ];
  const grid = document.createElement('dl');
  grid.className = 'stat-grid';
  for (const [label, value] of rows) {
    const row = document.createElement('div');
    row.className = 'stat-row';
    appendTextElement(row, 'dt', '', label);
    appendTextElement(row, 'dd', '', String(value));
    grid.append(row);
  }
  body.append(grid);
  body.append(createEquipmentViewSection());

  const skillSection = document.createElement('section');
  skillSection.className = 'drawer-section skill-section';
  const skillHeading = document.createElement('div');
  skillHeading.className = 'drawer-section-heading';
  appendTextElement(skillHeading, 'h3', '', '技能修炼');
  appendTextElement(
    skillHeading,
    'span',
    'skill-point-badge',
    `${state.playerInfo?.skillPoints ?? 0} 技能点`,
  );
  skillSection.append(skillHeading);

  const learned = skillEntriesForDrawer();
  const learnedList = document.createElement('div');
  learnedList.className = 'skill-list';
  if (learned.length === 0) {
    appendTextElement(learnedList, 'p', 'drawer-empty', '尚未习得技能。');
  } else {
    for (const entry of learned) {
      const item = document.createElement('div');
      item.className = 'skill-row is-learned';
      const presentation = skillPresentationFor(entry.skillId);
      appendTextElement(item, 'b', 'skill-glyph', presentation.glyph);
      const copy = document.createElement('div');
      copy.className = 'skill-copy';
      appendTextElement(copy, 'strong', '', skillDisplayName(entry.skillId));
      appendTextElement(
        copy,
        'span',
        '',
        `Lv.${entry.level} · ${presentation.statusLabel} · ${presentation.detailLabel}`,
      );
      item.append(copy);
      if (presentation.castable) {
        const cast = document.createElement('button');
        cast.type = 'button';
        cast.className = 'drawer-button';
        cast.textContent = presentation.castLabel || '施放';
        cast.addEventListener('click', () => performSkill(entry.skillId));
        item.append(cast);
      }
      learnedList.append(item);
    }
  }
  skillSection.append(learnedList);

  const learnable = Array.isArray(state.playerInfo?.learnableSkills)
    ? state.playerInfo.learnableSkills
    : [];
  appendTextElement(skillSection, 'h3', 'skill-subheading', '可学习技能');
  if (learnable.length === 0) {
    appendTextElement(
      skillSection,
      'p',
      'drawer-empty',
      '当前职业与等级没有更多可学习技能，继续升级即可解锁。',
    );
  } else {
    const learningList = document.createElement('div');
    learningList.className = 'skill-list';
    for (const skill of learnable) {
      const skillId = Number(skill.skillId ?? skill.id);
      const presentation = skill.runtime
        ? resolveSkillPresentation(skillId, {
            runtimeCatalog: { [String(skillId)]: skill.runtime },
            effects: state.gameplayRules?.skillEffects ?? {},
          })
        : skillPresentationFor(skillId);
      const row = document.createElement('div');
      row.className = 'skill-row is-learnable';
      const copy = document.createElement('div');
      copy.className = 'skill-copy';
      appendTextElement(copy, 'strong', '', skill.name || skillDisplayName(skillId));
      appendTextElement(
        copy,
        'span',
        '',
        `需 Lv.${skill.minLearnLevel} · 最高 Lv.${skill.maxSkillLevel} · ${presentation.statusLabel}`,
      );
      const learnButton = document.createElement('button');
      learnButton.type = 'button';
      learnButton.className = 'drawer-button';
      const pending = state.pendingLearnSkillId === skillId;
      learnButton.disabled = pending || Number(state.playerInfo?.skillPoints ?? 0) < 1;
      learnButton.textContent = pending ? '学习中…' : '学习 · 1 点';
      learnButton.addEventListener('click', () => learnSkillFromDrawer(skillId));
      row.append(copy, learnButton);
      learningList.append(row);
    }
    skillSection.append(learningList);
  }
  appendTextElement(
    skillSection,
    'p',
    'rules-note',
    '职业与等级门槛来自原版 Skill 表。只有显式映射的主动技能可施放；被动技巧、技能系谱与未确认技能保留学习记录，不猜测属性公式或默认伤害。',
  );
  body.append(skillSection);
  ensurePlayerSkillNames();
}

function equipmentSlotsForItem(item) {
  if (!item || typeof item !== 'object') return [];
  if (Array.isArray(item.equipmentSlots)) return item.equipmentSlots;
  let mask;
  try {
    mask = BigInt(item.equipmentSlotMask ?? 0);
  } catch {
    return [];
  }
  if (mask <= 0n) return [];
  return equipmentSlotOrder.filter(
    (_, index) => ((mask >> BigInt(index)) & 1n) === 1n,
  );
}

function equipmentSlotLabel(slot) {
  return equipmentSlotLabels[slot] || slot || '未知槽位';
}

function itemStatsText(item) {
  if (!item) return '';
  const parts = [];
  if (item.weaponDamage && Number(item.weaponDamage.max) > 0) {
    parts.push(`伤害 ${item.weaponDamage.min}-${item.weaponDamage.max}`);
  }
  if (Number(item.armorAc) > 0) parts.push(`护甲 ${item.armorAc}`);
  if (Number(item.attackDelay) > 0) parts.push(`攻击延迟 ${item.attackDelay}`);
  if (Number(item.compatibleLevel) > 0) parts.push(`需 Lv.${item.compatibleLevel}`);
  return parts.join(' · ');
}

async function equipInventoryItem(inventoryItemId, equipSlot, button) {
  setBusy(button, true, '装备中…');
  try {
    const result = await api('/api/inventory/equip', {
      method: 'POST',
      body: {
        characterId: state.selfId,
        inventoryItemId,
        equipSlot,
      },
    });
    state.inventoryCache = result.items;
    showToast(`已装备至${equipmentSlotLabel(equipSlot)}`);
    sendEnvelope('player.refresh');
    if (state.drawerOpen === 'inventory') renderInventoryDrawer(result.items);
  } catch (error) {
    showToast(error.message);
    setBusy(button, false);
  }
}

async function unequipInventorySlot(equipSlot, button) {
  setBusy(button, true, '卸下中…');
  try {
    const result = await api('/api/inventory/unequip', {
      method: 'POST',
      body: {
        characterId: state.selfId,
        equipSlot,
      },
    });
    state.inventoryCache = result.items;
    showToast(`已卸下${equipmentSlotLabel(equipSlot)}`);
    sendEnvelope('player.refresh');
    if (state.drawerOpen === 'inventory') renderInventoryDrawer(result.items);
  } catch (error) {
    showToast(error.message);
    setBusy(button, false);
  }
}

function renderInventoryDrawer(items) {
  if (state.drawerOpen !== 'inventory') return;
  $('#drawerTitle').textContent = '背包';
  const body = $('#drawerBody');
  body.replaceChildren();
  const equippedCount = items.filter((entry) => entry.equippedSlot).length;
  body.append(createEquipmentViewSection(equippedCount));
  if (!items.length) {
    appendTextElement(body, 'p', 'drawer-empty', '行囊空空如也。击败怪物可获得原版掉落。');
    return;
  }
  const summary = document.createElement('p');
  summary.className = 'rules-note';
  summary.textContent =
    `共 ${items.length} 件物品，已装备 ${equippedCount} 件。装备后角色战斗属性会自动重算并持久化。`;
  body.append(summary);
  const list = document.createElement('div');
  list.className = 'inventory-grid';
  for (const entry of items) {
    const item = entry.item;
    const slots = equipmentSlotsForItem(item);
    const card = document.createElement('article');
    card.className = 'inventory-item';
    card.classList.toggle('is-equipped', Boolean(entry.equippedSlot));
    const name = document.createElement('strong');
    name.textContent = item?.name || `物品 #${entry.itemKey}`;
    const meta = document.createElement('span');
    meta.textContent = [
      `数量 ${entry.quantity}`,
      entry.equippedSlot
        ? `已装备 · ${equipmentSlotLabel(entry.equippedSlot)}`
        : null,
    ].filter(Boolean).join(' · ');
    const statsText = itemStatsText(item);
    const stats = document.createElement('small');
    stats.className = 'item-stats';
    stats.textContent = statsText || '无直接战斗属性';
    card.append(name, meta, stats);
    if (entry.equippedSlot) {
      const unequip = document.createElement('button');
      unequip.type = 'button';
      unequip.textContent = '卸下';
      unequip.addEventListener('click', () => {
        unequipInventorySlot(entry.equippedSlot, unequip);
      });
      card.append(unequip);
    } else if (slots.length > 0) {
      const actions = document.createElement('div');
      actions.className = 'item-actions';
      for (const slot of slots) {
        const equip = document.createElement('button');
        equip.type = 'button';
        equip.textContent = `装备 · ${equipmentSlotLabel(slot)}`;
        equip.addEventListener('click', () => {
          equipInventoryItem(entry.id, slot, equip);
        });
        actions.append(equip);
      }
      card.append(actions);
    } else {
      appendTextElement(card, 'span', 'item-unusable', '不可装备');
    }
    list.append(card);
  }
  body.append(list);
}

async function reloadInventoryDrawer() {
  if (state.drawerOpen !== 'inventory') return;
  const requestSeq = ++state.inventoryLoadingSeq;
  $('#drawerTitle').textContent = '背包';
  const body = $('#drawerBody');
  body.replaceChildren();
  appendTextElement(body, 'p', 'drawer-empty', '正在整理行囊…');
  try {
    const result = await api(`/api/inventory?characterId=${state.selfId}`);
    if (state.drawerOpen !== 'inventory' || requestSeq !== state.inventoryLoadingSeq) return;
    state.inventoryCache = result.items;
    renderInventoryDrawer(result.items);
  } catch (error) {
    if (state.drawerOpen !== 'inventory' || requestSeq !== state.inventoryLoadingSeq) return;
    body.replaceChildren();
    appendTextElement(body, 'p', 'drawer-empty', error.message);
  }
}

function edgeKindLabel(kind) {
  return {
    gateway: '城际关隘',
    dungeon: '副本入口',
    hub: '自由城枢纽',
    island: '跨海路线',
  }[kind] || kind || '传送路线';
}

function edgeEvidenceLabel(source) {
  if (source === 'server-zoning-point') return '原版 ZoningPoint';
  if (source === 'server-combined-zone-split-mapping') return '原版组合区子区映射';
  if (source === 'web-replica-temporary') return 'Web 临时路线';
  return source || '传送路线';
}

function edgeEvidenceTag(edge) {
  if (edge?.directZoningPoint) return '原版 ZoningPoint';
  if (edge?.combinedZoneMapping) return '组合区子区映射';
  if (edge?.webDerived) return 'Web 临时路线';
  return edgeEvidenceLabel(edge?.source);
}

function ticketRequirementLabel(ticket) {
  if (!ticket?.required) return '无需票券';
  const itemName = ticket.item?.localizedName
    ? ` ${ticket.item.localizedName}`
    : '';
  return `原版票券 ${ticket.needItemId}${itemName}（${ticket.needItemTypeLabel}；当前可通行，Web 暂不强制或扣除）`;
}

function currentTravelNode() {
  const overview = state.characterOptions?.travel ?? null;
  return state.travel?.node
    ?? overview?.nodes?.find((node) => node.id === state.world?.id)
    ?? null;
}

function activeTravelRoute() {
  const overview = state.characterOptions?.travel ?? null;
  const targetId = String(state.travelRouteTargetId ?? '');
  if (!overview || !targetId) return null;
  const currentNode = currentTravelNode();
  const targetNode = overview.nodes?.find(
    (node) => String(node.id) === targetId,
  ) ?? null;
  if (!currentNode || !targetNode) return null;
  const route = findTravelRoute(overview, currentNode.id, targetNode.id);
  if (!route.reachable) return null;
  return { overview, currentNode, targetNode, route };
}

function scrollDrawerElementIntoView(
  container,
  target,
  { offset = 12, behavior = 'smooth' } = {},
) {
  if (!container || !target) return;
  const containerRect = container.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const desiredTop = container.scrollTop
    + targetRect.top
    - containerRect.top
    - offset;
  const maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
  const reducedMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  container.scrollTo({
    top: Math.max(0, Math.min(maxTop, desiredTop)),
    behavior: reducedMotion ? 'auto' : behavior,
  });
}

function revealTravelNetworkSection() {
  const body = $('#drawerBody');
  const section = body?.querySelector('.travel-network-section');
  if (!body || !section) return;
  scrollDrawerElementIntoView(body, section);
  section.querySelector('button[data-route-world]:not(:disabled)')
    ?.focus({ preventScroll: true });
}

function revealTravelRoutePlanner({ focus = true } = {}) {
  const body = $('#drawerBody');
  const planner = body?.querySelector('.travel-route-planner');
  if (!body || !planner) return;
  scrollDrawerElementIntoView(body, planner);
  if (focus) {
    planner.querySelector('.travel-route-actions .travel-button')
      ?.focus({ preventScroll: true });
  }
}

function updateTravelRouteResume() {
  const panel = $('#travelRouteResume');
  const mapButton = $('.dock-actions [data-drawer="world"]');
  if (!panel || !mapButton) return;
  const active = activeTravelRoute();
  const visible = Boolean(
    state.gameActive
    && state.gameReady
    && !state.dead
    && !state.menuOpen
    && !state.npcDialog
    && !state.drawerOpen
    && active
    && active.route.hopCount > 0,
  );
  const firstHop = visible ? active.route.hops[0] : null;
  const key = visible
    ? [
        'show',
        state.world?.id ?? '',
        active.targetNode.id,
        active.route.hopCount,
        firstHop.to,
      ].join(':')
    : [
        'hide',
        state.gameActive,
        state.gameReady,
        state.dead,
        state.menuOpen,
        state.npcDialog,
        state.drawerOpen,
        state.world?.id ?? '',
        state.travelRouteTargetId ?? '',
      ].join(':');
  if (state.travelRouteResumeKey === key) return;
  state.travelRouteResumeKey = key;

  panel.hidden = !visible;
  if (!visible) {
    delete mapButton.dataset.routeBadge;
    mapButton.classList.remove('has-route-badge');
    mapButton.removeAttribute('aria-label');
    return;
  }

  const remainingHops = active.route.hopCount;
  const nextName = firstHop.destination?.name || firstHop.to;
  const hopsLabel = $('#travelRouteResumeHops');
  const nextLabel = $('#travelRouteResumeNext');
  const targetLabel = $('#travelRouteResumeTarget');
  if (hopsLabel) hopsLabel.textContent = String(remainingHops);
  if (nextLabel) {
    nextLabel.textContent = `下一站 · ${nextName}（Zone ${firstHop.to}）`;
  }
  if (targetLabel) {
    targetLabel.textContent =
      `终点 · ${active.targetNode.name}（Zone ${active.targetNode.id}）`;
  }
  panel.setAttribute(
    'aria-label',
    `逐站传送剩余 ${remainingHops} 跳，下一站 ${nextName}，`
    + `终点 ${active.targetNode.name}。打开地图继续`,
  );
  mapButton.dataset.routeBadge = String(remainingHops);
  mapButton.classList.add('has-route-badge');
  mapButton.setAttribute(
    'aria-label',
    `地图，逐站路线剩余 ${remainingHops} 跳，点击打开地图继续`,
  );
}

function requestTravel(worldId) {
  if (!state.gameActive || !state.gameReady || state.dead) return;
  if (state.travelPendingId !== null) return;
  const now = Date.now();
  if (now < state.travelReadyAt) {
    showToast('传送阵尚未稳定，请稍候');
    return;
  }
  if (!sendEnvelope('world.travel', { worldId: String(worldId) })) {
    showToast('世界连接尚未就绪');
    return;
  }
  state.travelPendingId = String(worldId);
  state.travelReadyAt = now + 1600;
  refreshTravelCooldownState();
}

function createTravelRouteSection(overview, currentNode, targetNode) {
  if (!overview || !currentNode || !targetNode) return null;
  const route = findTravelRoute(overview, currentNode.id, targetNode.id);
  if (!route.reachable) return null;
  const section = document.createElement('section');
  section.className = 'drawer-section travel-route-planner';
  section.dataset.routeTarget = targetNode.id;
  section.setAttribute('aria-live', 'polite');
  const heading = document.createElement('div');
  heading.className = 'drawer-section-heading';
  appendTextElement(heading, 'h3', '', `逐站路线 · ${targetNode.name}`);
  appendTextElement(
    heading,
    'span',
    'skill-point-badge',
    `${route.hopCount} 跳`,
  );
  section.append(heading);
  const path = document.createElement('div');
  path.className = 'travel-route-path';
  route.nodes.forEach((node, index) => {
    if (index > 0) {
      appendTextElement(path, 'span', 'travel-route-arrow', '→');
    }
    const step = document.createElement('span');
    step.className = 'travel-route-step';
    step.classList.toggle('is-current', node.id === currentNode.id);
    step.classList.toggle('is-target', node.id === targetNode.id);
    step.textContent = `${node.id} ${node.name}`;
    path.append(step);
  });
  section.append(path);
  if (route.hopCount === 0) {
    appendTextElement(
      section,
      'p',
      'rules-note',
      '你已经位于目标地图，可以在当前地图探索或从相邻路线继续传送。',
    );
    return section;
  }
  const firstHop = route.hops[0];
  const ticketHops = route.hops.filter((hop) => hop.ticketRequired);
  const evidenceSummary = [
    route.zoningPointHopCount > 0
      ? `ZoningPoint ${route.zoningPointHopCount} 段`
      : null,
    route.combinedZoneMappingHopCount > 0
      ? `组合区子区映射 ${route.combinedZoneMappingHopCount} 段`
      : null,
    route.webDerivedHopCount > 0
      ? `Web 临时补全 ${route.webDerivedHopCount} 段`
      : null,
  ].filter(Boolean).join(' / ');
  const ticketSummary = ticketHops.length > 0
    ? `；原版票券 ${ticketHops.map(
        (hop) => hop.ticket?.needItemId,
      ).join('、')}，当前可通行且 Web 暂不强制或扣除票券`
    : '';
  appendTextElement(
    section,
    'p',
    'rules-note',
    route.hopCount === 1
      ? `目标地图与当前地图直接相连；证据：${evidenceSummary}${ticketSummary}。`
      : `请按顺序逐站传送，每次到达后会自动保留剩余路线；证据：${evidenceSummary}${ticketSummary}。`,
  );
  const actions = document.createElement('div');
  actions.className = 'travel-route-actions';
  const nextButton = document.createElement('button');
  nextButton.type = 'button';
  nextButton.className = 'travel-button';
  nextButton.dataset.travelWorld = firstHop.to;
  nextButton.dataset.label = `传送下一站 · ${firstHop.destination.name}`;
  nextButton.textContent = nextButton.dataset.label;
  nextButton.disabled = state.dead
    || !state.gameReady
    || state.travelPendingId === firstHop.to
    || Date.now() < state.travelReadyAt;
  nextButton.addEventListener('click', () => requestTravel(firstHop.to));
  const clearButton = document.createElement('button');
  clearButton.type = 'button';
  clearButton.className = 'travel-route-clear';
  clearButton.textContent = '取消规划';
  clearButton.addEventListener('click', () => {
    state.travelRouteTargetId = null;
    renderWorldDrawer();
    updateTravelRouteResume();
  });
  actions.append(nextButton, clearButton);
  section.append(actions);
  return section;
}

function createTravelNetworkEntry(overview) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'travel-network-entry';
  button.dataset.jumpTravelNetwork = 'true';
  const copy = document.createElement('span');
  copy.className = 'travel-network-entry-copy';
  appendTextElement(copy, 'strong', '', '全大陆传送网络');
  appendTextElement(
    copy,
    'small',
    '',
    `${overview?.nodes?.length ?? 17} 张可玩地图已互通 · 选择远处目的地并逐站传送`,
  );
  appendTextElement(
    button,
    'span',
    'travel-network-entry-action',
    '规划远程路线 ↓',
  );
  button.prepend(copy);
  button.addEventListener('click', revealTravelNetworkSection);
  return button;
}

function renderWorldDrawer() {
  if (state.drawerOpen !== 'world') return;
  $('#drawerTitle').textContent = '世界地图';
  const body = $('#drawerBody');
  body.replaceChildren();
  const overview = state.characterOptions?.travel ?? null;
  const currentNode = currentTravelNode();
  const neighbors = state.travel?.neighbors ?? [];
  const starterVillages = state.travel?.starterVillages
    ?? overview?.starterVillages
    ?? [];
  const routeTarget = overview?.nodes?.find(
    (node) => node.id === String(state.travelRouteTargetId ?? ''),
  ) ?? null;

  const currentSection = document.createElement('section');
  currentSection.className = 'drawer-section travel-current';
  appendTextElement(currentSection, 'h3', '', '当前传送节点');
  if (currentNode) {
    const title = document.createElement('div');
    title.className = 'travel-title-line';
    appendTextElement(title, 'strong', '', currentNode.name);
    appendTextElement(title, 'span', 'zone-chip', `ZONE ${currentNode.id}`);
    currentSection.append(title);
    appendTextElement(
      currentSection,
      'p',
      'travel-description',
      currentNode.description || state.world?.tagline || '',
    );
    const facts = document.createElement('div');
    facts.className = 'travel-facts';
    appendTextElement(
      facts,
      'span',
      '',
      travelRoleLabels[currentNode.role] || currentNode.role,
    );
    appendTextElement(
      facts,
      'span',
      '',
      currentNode.portalId
        ? `原版锚点 Portal ${currentNode.portalId}`
        : '当前 Zone 无原版 Portal 记录',
    );
    currentSection.append(facts);
  } else {
    appendTextElement(currentSection, 'p', 'drawer-empty', '当前节点资料读取失败。');
  }
  if (overview?.nodes?.length) {
    currentSection.append(createTravelNetworkEntry(overview));
  }
  body.append(currentSection);

  const routeSection = createTravelRouteSection(
    overview,
    currentNode,
    routeTarget,
  );
  if (routeSection) body.append(routeSection);

  const neighborSection = document.createElement('section');
  neighborSection.className = 'drawer-section';
  const neighborHeading = document.createElement('div');
  neighborHeading.className = 'drawer-section-heading';
  appendTextElement(neighborHeading, 'h3', '', '可直接传送');
  appendTextElement(
    neighborHeading,
    'span',
    'skill-point-badge',
    `${neighbors.length} 条相邻路线`,
  );
  neighborSection.append(neighborHeading);
  appendTextElement(
    neighborSection,
    'p',
    'rules-note',
    `传送只能前往当前节点直接相连的地图；全部 ${overview?.nodes?.length ?? 17} 张可玩地图均已互通，可通过相邻传送阵逐站抵达任意地图。`,
  );
  if (neighbors.length === 0) {
    appendTextElement(neighborSection, 'p', 'drawer-empty', '当前节点暂无可用路线。');
  } else {
    const list = document.createElement('div');
    list.className = 'travel-list';
    for (const neighbor of neighbors) {
      const edge = neighbor.edge;
      const card = document.createElement('article');
      card.className = 'travel-destination';
      const header = document.createElement('div');
      header.className = 'travel-title-line';
      appendTextElement(header, 'strong', '', neighbor.name);
      appendTextElement(header, 'span', 'zone-chip', `ZONE ${neighbor.id}`);
      card.append(header);
      const tags = document.createElement('div');
      tags.className = 'travel-tags';
      const routeTag = document.createElement('span');
      routeTag.className = edge?.webDerived ? 'is-derived' : 'is-original';
      routeTag.textContent = edgeEvidenceTag(edge);
      const kindTag = document.createElement('span');
      kindTag.textContent = edgeKindLabel(edge?.kind);
      tags.append(routeTag, kindTag);
      if (neighbor.direction?.ticket?.required) {
        const ticketTag = document.createElement('span');
        ticketTag.className = 'is-open';
        ticketTag.textContent =
          `当前可通行 · 票券 ${neighbor.direction.ticket.needItemId} 不扣除`;
        tags.append(ticketTag);
      }
      card.append(tags);
      appendTextElement(
        card,
        'p',
        'travel-description',
        `${edge?.evidence?.detail || neighbor.description || ''}${
          neighbor.direction?.ticket?.required
            ? ` ${ticketRequirementLabel(neighbor.direction.ticket)}。`
            : ''
        }`,
      );
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'travel-button';
      button.dataset.travelWorld = neighbor.id;
      button.dataset.label = `传送至 ${neighbor.name}`;
      button.textContent = button.dataset.label;
      button.disabled = state.dead
        || !state.gameReady
        || state.travelPendingId === neighbor.id
        || Date.now() < state.travelReadyAt;
      button.addEventListener('click', () => requestTravel(neighbor.id));
      card.append(button);
      list.append(card);
    }
    neighborSection.append(list);
  }
  body.append(neighborSection);

  const countrySection = document.createElement('section');
  countrySection.className = 'drawer-section';
  appendTextElement(countrySection, 'h3', '', '三国新手村');
  const countryList = document.createElement('div');
  countryList.className = 'starter-country-list';
  for (const village of starterVillages) {
    const card = document.createElement('article');
    card.className = 'starter-country-card';
    card.classList.toggle('is-current', village.zoneId === state.world?.id);
    appendTextElement(
      card,
      'strong',
      '',
      `${village.countryName} · ${village.villageName}`,
    );
    appendTextElement(
      card,
      'span',
      '',
      `Zone ${village.zoneId} · CreateLocID ${village.createLocationId} · ${village.confidence === 'documented' ? '证据 A' : '证据 B 推定'}`,
    );
    countryList.append(card);
  }
  countrySection.append(countryList);
  body.append(countrySection);

  if (overview?.nodes?.length) {
    const networkSection = document.createElement('section');
    networkSection.className = 'drawer-section travel-network-section';
    networkSection.id = 'travelNetworkSection';
    appendTextElement(networkSection, 'h3', '', '全大陆传送网络');
    const stats = overview.stats ?? {};
    appendTextElement(
      networkSection,
      'p',
      'rules-note',
      `全部 ${stats.nodes ?? overview.nodes.length} 个可玩节点已互通 · ${stats.edges ?? 0} 条相邻传送路线 · ZoningPoint ${stats.zoningPointEdges ?? 0} 条 · 组合区子区映射 ${stats.combinedZoneMappingEdges ?? 0} 条 · Web 临时 ${stats.webDerivedEdges ?? 0} 条`,
    );
    const nodes = document.createElement('div');
    nodes.className = 'travel-node-cloud';
    for (const node of overview.nodes) {
      const chip = document.createElement('span');
      chip.classList.toggle('is-current', node.id === state.world?.id);
      chip.classList.toggle('is-starter', Boolean(node.starterVillage));
      chip.title = node.description || '';
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.routeWorld = node.id;
      button.textContent = `${node.id} ${node.name}`;
      button.disabled = node.id === state.world?.id;
      button.addEventListener('click', () => {
        state.travelRouteTargetId = node.id;
        renderWorldDrawer();
        updateTravelRouteResume();
        revealTravelRoutePlanner();
      });
      chip.append(button);
      nodes.append(chip);
    }
    networkSection.append(nodes);
    appendTextElement(
      networkSection,
      'p',
      'rules-note',
      '点击任意远处节点可生成逐站路线；路线不会跳过邻接地图，传送按钮只发送到当前相邻的下一站。',
    );
    appendTextElement(
      networkSection,
      'p',
      'rules-note',
      '原版 ZoningPoint 已恢复 17 条双向边；499↔410 由组合区 499 的 get_player_split_zoneid 成员映射解释。199↔599 双向票券条件已归档，当前无需票券即可通行且不扣除票券。',
    );
    body.append(networkSection);
  }

  const terrainSection = document.createElement('section');
  terrainSection.className = 'drawer-section';
  appendTextElement(terrainSection, 'h3', '', '区域地形');
  const detail = document.createElement('div');
  detail.className = 'map-detail';
  appendTextElement(
    detail,
    'p',
    '',
    state.world?.tagline || '区域资料读取中',
  );
  if (state.world?.terrain?.preview?.dataUrl) {
    const image = document.createElement('img');
    image.alt = `${state.world.name} 高程与禁止格派生预览`;
    image.src = state.world.terrain.preview.dataUrl;
    detail.append(image);
    appendTextElement(
      detail,
      'p',
      '',
      '此图由真实 height/tinfo 派生，仅作导航参考。',
    );
  }
  terrainSection.append(detail);
  body.append(terrainSection);
  refreshTravelCooldownState();
  updateTravelRouteResume();
}

function renderQuestDrawer() {
  if (state.drawerOpen !== 'quests') return;
  $('#drawerTitle').textContent = '任务';
  const body = $('#drawerBody');
  body.replaceChildren();
  appendTextElement(
    body,
    'p',
    'rules-note',
    '当前开放的是基于原版 QuesterID 锚点的临时试炼。反汇编已恢复 NewQuest/NewQuestStep 结构，但提取包缺少 NewQuest/NewQuestStep 数据表与任务定义；目标、流程与奖励均标记为 web-replica-temporary。',
  );
  if (state.quests.length === 0) {
    appendTextElement(
      body,
      'p',
      'drawer-empty',
      '尚未读取到任务定义。请打开地图前往 Zone 199，与真实 Quester NPC 交谈。',
    );
    return;
  }
  const list = document.createElement('div');
  list.className = 'npc-quest-list';
  for (const quest of state.quests) {
    const card = document.createElement('article');
    card.className = 'quest-drawer-card';
    card.dataset.questId = quest.id;
    const status = document.createElement('span');
    status.className = `quest-status is-${quest.status || 'not_started'}`;
    status.textContent = questStatusLabels[quest.status] || '未知状态';
    card.append(status);
    appendTextElement(card, 'strong', '', quest.title || '临时试炼');
    if (quest.summary) appendTextElement(card, 'p', 'travel-description', quest.summary);
    appendTextElement(card, 'small', '', `目标：${questProgressText(quest)}`);
    appendTextElement(card, 'small', '', `奖励：${questRewardText(quest)}`);
    if (quest.evidenceNote) {
      appendTextElement(card, 'small', '', quest.evidenceNote);
    }
    appendTextElement(
      card,
      'small',
      'rules-note',
      `来源：${quest.source || 'web-replica-temporary'} · 接取与交付需在真实 Quester NPC 处完成`,
    );
    list.append(card);
  }
  body.append(list);
  appendTextElement(
    body,
    'p',
    'rules-note',
    '可玩区 QuesterID 1–10 均位于 Zone 199：伊昆、叠纹、铁迪克、高拉、阿伊里、伊塔、耶品、米图、耶鲁凯、梅雷。',
  );
}

async function openDrawer(kind) {
  if (!state.gameActive || state.dead) return;
  if (state.npcDialog) closeNpcDialog();
  state.drawerOpen = kind;
  updatePortalPrompt();
  const drawer = $('#gameDrawer');
  const body = $('#drawerBody');
  drawer.hidden = false;
  body.replaceChildren();
  body.scrollTop = 0;
  if (kind === 'character') {
    renderCharacterDrawer();
  } else if (kind === 'inventory') {
    reloadInventoryDrawer();
  } else if (kind === 'quests') {
    renderQuestDrawer();
    if (!sendEnvelope('quest.list')) {
      appendTextElement(body, 'p', 'rules-note', '世界连接尚未就绪，当前显示最近一次任务状态。');
    }
  } else if (kind === 'world') {
    renderWorldDrawer();
  }
  updateTravelRouteResume();
}

function closeDrawer() {
  state.drawerOpen = null;
  state.inventoryLoadingSeq += 1;
  $('#gameDrawer').hidden = true;
  updatePortalPrompt();
  updateTravelRouteResume();
}

$('#drawerClose').addEventListener('click', closeDrawer);
$('#travelRouteResume')?.addEventListener('click', () => {
  if (!state.gameActive || state.dead) return;
  openDrawer('world');
});
for (const button of document.querySelectorAll('[data-drawer]')) {
  button.addEventListener('click', () => openDrawer(button.dataset.drawer));
}

function openGameMenu() {
  if (state.dead) return;
  state.menuOpen = true;
  clearMovement();
  $('#gameMenu').hidden = false;
  closeDrawer();
  updatePortalPrompt();
}

function closeGameMenu() {
  state.menuOpen = false;
  $('#gameMenu').hidden = true;
  updatePortalPrompt();
  updateTravelRouteResume();
}

function resetGameMenus() {
  state.menuOpen = false;
  state.drawerOpen = null;
  state.npcDialog = null;
  state.npcDialogPending = false;
  state.npcDialogReturnFocus = null;
  state.shopPendingKey = null;
  state.questPendingKey = null;
  setNpcDialogBackgroundInert(false);
  $('#gameMenu').hidden = true;
  $('#gameDrawer').hidden = true;
  $('#npcDialog').hidden = true;
  $('#targetPanel').hidden = true;
  $('#targetInteract').hidden = true;
  updateTravelRouteResume();
}

$('#menuButton').addEventListener('click', openGameMenu);
$('#menuResume').addEventListener('click', closeGameMenu);
$('#menuLeave').addEventListener('click', () => leaveWorld());
$('#menuLogout').addEventListener('click', logout);
$('#gameErrorBack').addEventListener('click', () => leaveWorld());
$('#deathRespawnButton').addEventListener('click', sendRespawnRequest);

function leaveWorld({ silent = false } = {}) {
  state.intentionalClose = true;
  if (state.ws) {
    state.ws.close(1000, 'left_world');
  }
  cleanupGame();
  if (!silent) enterLobby();
}

function cleanupGame() {
  state.sessionGeneration += 1;
  state.gameActive = false;
  state.gameReady = false;
  stopDeathCountdown();
  resetHitFeedback();
  combatFeedback.clear();
  state.dead = false;
  state.respawnAt = null;
  state.respawnDelayMs = 3000;
  state.respawnPending = false;
  state.respawnCause = null;
  state.ws = null;
  state.world = null;
  state.selfId = null;
  state.playerInfo = null;
  state.travel = null;
  state.gameplayRules = null;
  state.attackReadyAt = 0;
  state.skillReadyAt.clear();
  state.travelReadyAt = 0;
  state.travelPendingId = null;
  state.nearbyPortalId = null;
  state.pendingLearnSkillId = null;
  state.pendingCombat = null;
  state.autoApproach = null;
  state.inventoryCache = null;
  state.inventoryLoadingSeq += 1;
  state.quests = [];
  state.npcDialog = null;
  state.npcDialogPending = false;
  state.shopPendingKey = null;
  state.questPendingKey = null;
  state.players.clear();
  state.mobs.clear();
  state.dyingMobs.clear();
  state.keys.clear();
  state.touchMove = { forward: 0, right: 0 };
  state.selectedTarget = null;
  state.hoveredTarget = null;
  state.cameraDrag = null;
  state.lastMoveVector = '0,0';
  state.lastNameplatesAt = 0;
  state.lastPortalLabelsAt = 0;
  state.lastAssetDiagnosticsAt = 0;
  overlayViewport = { width: 0, height: 0 };
  clearInterval(state.pingTimer);
  state.pingTimer = null;
  if (state.animationFrame) {
    cancelAnimationFrame(state.animationFrame);
    state.animationFrame = null;
  }
  gameFramePacer.reset();
  disposeRenderer();
  $('#gameLoading').hidden = true;
  $('#gameError').hidden = true;
  $('#deathOverlay').hidden = true;
  $('#gameView').classList.remove('is-self-dead');
  setDeathBackgroundInert(false);
  $('#gameCanvas').style.cursor = '';
  delete $('#gameCanvas').dataset.characterAssets;
  delete $('#gameCanvas').dataset.equipmentView;
  clearNameplates();
  clearPortalLabels();
  $('#portalPrompt').hidden = true;
  resetGameMenus();
}

window.addEventListener('resize', () => {
  measureOverlayViewport();
  if (state.gameReady) state.renderer.resize();
});

window.addEventListener('pagehide', () => {
  combatFeedback.clear();
});

setupTouchJoystick();

async function bootstrap() {
  loadMagicVisualResolver();
  switchAuthTab('login');
  if (!state.token) {
    showView('title');
    return;
  }
  try {
    const result = await api('/api/me');
    state.user = result.user;
    await enterLobby();
  } catch {
    clearSession();
    showView('title');
  }
}

bootstrap();
