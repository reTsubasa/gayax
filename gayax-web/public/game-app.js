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
import { reduceCombatResourceFeedback } from './combat-resource-feedback.js';
import { createGameFramePacer } from './frame-pacing.js';
import {
  MOVEMENT_KEY_DIRECTIONS,
  hotbarKeyLabel,
  isComposingKeyboardEvent,
  isInteractiveKeyboardTarget,
  isTypingKeyboardTarget,
  jumpRejectionMessage,
  resolveKeyboardCommand,
} from './input-keymap.js';
import { createMagicAssetClient } from './magic-assets.js';
import {
  ITEM_CARD_CONTEXTS,
  buildItemCardModel,
  createItemCardOverlay,
} from './item-card.js';
import {
  createVisualMotionState,
  resetVisualMotion,
  sampleActorMotion,
  stepVisualMotion,
} from './movement-feel.js';
import {
  beginJumpPrediction,
  canStartJumpPrediction,
  createJumpPredictionState,
  expireJumpPrediction,
  normalizeJumpRules,
  reconcileJumpAck,
  reconcileJumpSnapshot,
  rejectJumpPrediction,
  stepJumpPrediction,
} from './jump-prediction.js';
import {
  PREDICTION_CHARACTER_RADIUS,
  canOccupyPrediction,
  createPredictionState,
  reconcilePrediction,
  resolveBaseOnlyCode2Support,
  stepPrediction,
} from './predicted-movement.js';
import {
  BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  baseOnlyCode2TerrainAuthorityCapability,
  isTerrainCollisionSnapshotUsable,
  terrainCollisionSnapshotSummary,
} from './terrain-collision.js';
import {
  resolveSkillPresentation,
  selectActionBarSkills,
} from './skill-ui.js';
import { findTravelRoute } from './travel-route.js';
import { decodeUiIconCode } from './ui-icons.js';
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
import {
  fitZoneMapLayout,
  resolveZoneEntryAnnouncement,
  resolveZoneMapArrow,
  resolveZoneMapCanvasLabel,
  resolveZoneMapSource,
  resolveZonePlaceName,
  worldRectToZoneMapCanvasRect,
  worldToZoneMapCanvasPoint,
} from './zone-map-ux.js';
import {
  resolveZoneMapPointerTelemetry,
} from './rf-w042-zone-map-hud-contract.js';
import {
  createZoneAnnouncementState,
  resolveZoneRefresh,
} from './rf-w043-zone-announcement-contract.js';
import {
  createClassicTitleAnimationDomController,
} from './rf-w044-classic-title-animation.js';
import {
  normalizeJumpGroundProvenance,
  validateJumpGroundProvenance,
} from './rf-w046-jump-terrain-provenance.js';
import {
  beginOptimisticSkillCooldown,
  beginPendingCombat,
  clearAllOptimisticSkillCooldowns,
  createSkillCooldownState,
  effectiveSkillCooldown,
  markPendingCombatCommitted,
  pendingCombatMatchesEvent,
  projectAuthoritativeExperience,
  reconcileAuthoritativePlayer,
  reconcileCombatCooldownEvent,
  reconcileSkillCooldowns,
  reduceCombatError,
  resolveSkillAvailability,
} from './rf-w051-gameplay-state.js';

const $ = (selector) => document.querySelector(selector);
const storageKey = 'gayax-web-session-v1';
const MOB_DEATH_LINGER_MS = 2200;
const ZONE_ENTRY_ANNOUNCEMENT_MS = 5200;
const ACTOR_INTERPOLATION_DELAY_MS = 120;
const MAX_ACTOR_MOTION_SAMPLES = 6;
const JUMP_REJECTION_CODES = new Set([
  'STALE_JUMP_INPUT',
  'PLAYER_DEAD',
  'RATE_LIMITED',
  'JUMP_NOT_GROUNDED',
  'JUMP_COOLDOWN',
]);
const TERRAIN_PATCH_ERROR_MESSAGES = new Map([
  ['WORLD_NOT_FOUND', '找不到该地图'],
  ['TERRAIN_MISSING', '该区域场景暂时无法使用'],
  ['INVALID_TERRAIN_PATCH', '区域位置无效'],
  ['TERRAIN_PATCH_OUT_OF_RANGE', '该区域暂时无法载入'],
]);
const gameFramePacer = createGameFramePacer();
const keyDirections = new Map(Object.entries(MOVEMENT_KEY_DIRECTIONS));
const panelCardByKind = Object.freeze({
  character: 'character',
  inventory: 'inventory',
  skills: 'skills',
  quests: 'utility',
  world: 'utility',
});
const panelKindLabels = Object.freeze({
  character: '角色',
  inventory: '背包',
  skills: '技能',
  quests: '任务',
  world: '地图',
});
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
const equipmentSlotBodyZones = Object.freeze({
  weapon_L: 'weapons',
  weapon_R: 'weapons',
  weapon_2hand: 'weapons',
  weapon_range: 'weapons',
  weapon_ammo: 'weapons',
  ear_L: 'head',
  ear_R: 'head',
  neck: 'head',
  chest: 'torso',
  wrist_L: 'arms',
  wrist_R: 'arms',
  finger_L: 'arms',
  finger_R: 'arms',
  surcoat: 'torso',
  waist: 'torso',
  legs: 'legs',
  armor_head: 'head',
  armor_shoulder: 'torso',
  armor_chest: 'torso',
  armor_hand: 'arms',
  armor_feet: 'legs',
  armor_legs: 'legs',
});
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
  travelOverview: null,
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
  jumpSeq: 0,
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
  skillIcons: new Map(),
  skillNameRequests: new Set(),
  uiIconManifest: null,
  uiIconManifestPromise: null,
  attackReadyAt: 0,
  skillReadyAt: new Map(),
  cooldownState: createSkillCooldownState(),
  travelReadyAt: 0,
  travelPendingId: null,
  travelRouteTargetId: null,
  travelRouteResumeKey: '',
  nearbyPortalId: null,
  pendingLearnSkillId: null,
  pendingCombat: null,
  inventoryCache: null,
  inventoryLoadPromise: null,
  inventoryLoadKey: '',
  inventoryLoadSeq: 0,
  inventoryLoadError: null,
  inventoryMutationSeq: 0,
  inventoryLoadingSeq: 0,
  inventoryUsePending: false,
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
  jumpRules: null,
  serverTick: null,
  lastWorldSnapshotTick: null,
  lastZoneMapAt: 0,
  lastNameplatesAt: 0,
  lastPortalLabelsAt: 0,
  lastAssetDiagnosticsAt: 0,
  zoneMap: null,
  zoneMapGeneration: 0,
  lastZoneAnnouncementKey: null,
  zoneAnnouncementState: createZoneAnnouncementState(),
  zoneAnnouncementTimer: null,
  pendingZoneEntryMode: null,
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
  chatComposing: false,
  openPanels: new Set(),
  panelOrder: [],
  utilityPanelKind: 'world',
  cameraDrag: null,
  pointerDown: null,
  initialPatchCount: 0,
  initialPatchTarget: 9,
};

function preloadUiIconManifest() {
  if (state.uiIconManifestPromise) return state.uiIconManifestPromise;
  state.uiIconManifestPromise = api('/api/ui-icons/manifest')
    .then((manifest) => {
      state.uiIconManifest = manifest;
      refreshOpenUiIconViews();
      return manifest;
    })
    .catch(() => {
      state.uiIconManifest = null;
      refreshOpenUiIconViews();
      return null;
    });
  return state.uiIconManifestPromise;
}

function refreshOpenUiIconViews() {
  if (state.gameActive && state.playerInfo) {
    renderActionBar();
  }
  if (isPanelOpen('character')) {
    renderCharacterDrawer();
  }
  if (isPanelOpen('inventory') && Array.isArray(state.inventoryCache)) {
    renderInventoryDrawer(state.inventoryCache);
  }
  if (isPanelOpen('skills')) {
    renderSkillsDrawer();
  }
}

function panelCardId(kind) {
  return panelCardByKind[kind] ?? null;
}

function isPanelOpen(kind) {
  if (kind === 'utility') return state.openPanels.has('utility');
  const cardId = panelCardId(kind);
  if (!cardId || !state.openPanels.has(cardId)) return false;
  if (cardId === 'utility') return state.utilityPanelKind === kind;
  return true;
}

function hasOpenPanels() {
  return state.openPanels.size > 0;
}

function panelCardElement(kind) {
  const cardId = panelCardId(kind);
  if (!cardId) return null;
  return document.querySelector(`[data-panel-card="${cardId}"]`);
}

function panelBodyFor(kind) {
  if (kind === 'character') return $('#drawerBody');
  if (kind === 'inventory') return $('#inventoryDrawerBody');
  if (kind === 'skills') return $('#skillsDrawerBody');
  if (kind === 'quests' || kind === 'world') return $('#utilityDrawerBody');
  return null;
}

function panelTitleFor(kind) {
  if (kind === 'character') return $('#drawerTitle');
  if (kind === 'inventory') return $('#inventoryDrawerTitle');
  if (kind === 'skills') return $('#skillsDrawerTitle');
  if (kind === 'quests' || kind === 'world') return $('#utilityDrawerTitle');
  return null;
}

function syncPanelChrome() {
  for (const kind of ['character', 'inventory', 'skills', 'world', 'quests']) {
    for (const button of document.querySelectorAll(`[data-panel="${kind}"]`)) {
      button.setAttribute('aria-expanded', String(isPanelOpen(kind)));
      button.classList.toggle('is-open', isPanelOpen(kind));
    }
  }
  for (const card of document.querySelectorAll('[data-panel-card]')) {
    const cardId = card.dataset.panelCard;
    card.hidden = !state.openPanels.has(cardId);
  }
  const utilityDrawer = $('#utilityDrawer');
  if (utilityDrawer) {
    if (isPanelOpen('utility')) {
      utilityDrawer.dataset.activePanel = state.utilityPanelKind;
    } else {
      delete utilityDrawer.dataset.activePanel;
    }
  }
  const kicker = $('#utilityDrawerKicker');
  if (kicker && isPanelOpen('utility')) {
    kicker.textContent = state.utilityPanelKind === 'quests'
      ? 'QUESTS'
      : 'WORLD MAP';
  }
}

function closeAllPanels() {
  closeItemCard('close-panels');
  state.openPanels.clear();
  state.panelOrder = [];
  state.inventoryLoadingSeq += 1;
  syncPanelChrome();
  updatePortalPrompt();
  updateTravelRouteResume();
}

function closePanel(kind) {
  const cardId = panelCardId(kind);
  if (!cardId) return;
  if (
    cardId === 'utility'
    && kind !== 'utility'
    && state.utilityPanelKind !== kind
  ) {
    return;
  }
  closeItemCard('close-panel');
  state.openPanels.delete(cardId);
  state.panelOrder = state.panelOrder.filter((entry) => entry !== cardId);
  if (cardId === 'inventory') state.inventoryLoadingSeq += 1;
  syncPanelChrome();
  updatePortalPrompt();
  updateTravelRouteResume();
}

function closeTopPanel() {
  const cardId = state.panelOrder[state.panelOrder.length - 1];
  if (!cardId) return false;
  if (cardId === 'utility') closePanel(state.utilityPanelKind);
  else closePanel(cardId);
  return true;
}

function togglePanel(kind) {
  if (!kind || !panelCardId(kind)) return;
  if (isPanelOpen(kind)) {
    closePanel(kind);
    return;
  }
  openPanel(kind);
}

function setPanelOpen(kind, open) {
  const cardId = panelCardId(kind);
  if (!cardId) return;
  if (
    cardId === 'utility'
    && kind !== 'utility'
    && !open
    && state.utilityPanelKind !== kind
  ) {
    return;
  }
  if (cardId === 'utility' && kind !== 'utility' && open) {
    state.utilityPanelKind = kind;
  }
  state.panelOrder = state.panelOrder.filter((entry) => entry !== cardId);
  if (open) {
    state.openPanels.add(cardId);
    state.panelOrder.push(cardId);
  } else {
    state.openPanels.delete(cardId);
  }
  syncPanelChrome();
  updatePortalPrompt();
  updateTravelRouteResume();
}

function resolveGameIcon(iconCode) {
  const resolved = decodeUiIconCode(iconCode);
  if (!resolved) return null;
  const manifest = state.uiIconManifest;
  if (
    manifest?.status !== 'ready'
    || !Array.isArray(manifest.atlases)
    || !manifest.atlases.some((atlas) => (
      typeof atlas?.fileName === 'string'
      && atlas.fileName.toLowerCase() === resolved.fileName.toLowerCase()
    ))
  ) {
    return null;
  }
  return resolved;
}

function createGameIconElement(iconCode, { label = '' } = {}) {
  const icon = document.createElement('span');
  icon.className = 'game-icon';
  const resolved = resolveGameIcon(iconCode);
  if (!resolved) {
    icon.classList.add('is-placeholder');
    icon.textContent = Array.from(String(label).trim())[0] || '·';
    icon.setAttribute('aria-hidden', 'true');
    return icon;
  }
  icon.classList.add('is-original');
  icon.dataset.iconCode = String(resolved.iconCode);
  icon.dataset.iconAtlas = resolved.fileName;
  icon.dataset.iconRow = String(resolved.row);
  icon.dataset.iconColumn = String(resolved.column);
  icon.style.backgroundImage = `url("${resolved.url}")`;
  icon.style.backgroundPosition = resolved.backgroundPosition;
  icon.style.backgroundSize = resolved.backgroundSize;
  icon.style.backgroundRepeat = 'no-repeat';
  if (label) {
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', label);
    icon.title = label;
  } else {
    icon.setAttribute('aria-hidden', 'true');
  }
  return icon;
}

let itemCardOverlay = null;

function handleItemCardAction(action, controls = {}) {
  if (action.kind === 'use') {
    return useInventoryItem(action.entry, action.name);
  }
  if (action.kind === 'discard') {
    return discardInventoryItem(action.entry, action.name);
  }
  if (action.kind === 'equip') {
    return equipInventoryItem(action.entry.id, action.slot, controls.button);
  }
  if (action.kind === 'unequip') {
    return unequipInventorySlot(
      action.slot,
      controls.button,
      action.entry?.id ?? null,
    );
  }
  if (action.kind === 'buy') {
    return buyFromNpc(action.offer, controls.input?.value ?? '1', controls.input);
  }
  if (action.kind === 'sell') {
    return sellToNpc(action.entry);
  }
  return undefined;
}

function getItemCardOverlay() {
  if (itemCardOverlay) return itemCardOverlay;
  const popover = $('#itemCardPopover');
  if (!popover) return null;
  itemCardOverlay = createItemCardOverlay({
    documentRef: document,
    popover,
    iconFactory: (iconCode, options) => createGameIconElement(iconCode, options),
    onAction: handleItemCardAction,
  });
  return itemCardOverlay;
}

function closeItemCard(reason = 'context-change') {
  itemCardOverlay?.close(reason);
}

function buildItemCardForEntry({
  context,
  entry = null,
  item = null,
  offer = null,
  unitPrice = null,
  sellUnitPrice = null,
  maxQuantity = null,
  catalogQuantity = null,
  sellable = true,
  blockedReason = null,
  pending = false,
  pendingKey = null,
  actionsLocked = false,
}) {
  const rawItem = item || offer?.item || entry?.item || {};
  return buildItemCardModel({
    context,
    entry,
    item: rawItem,
    offer,
    equippedSlot: entry?.equippedSlot ?? null,
    slots: equipmentSlotsForItem(rawItem),
    slotOrder: equipmentSlotOrder,
    slotLabels: equipmentSlotLabels,
    unitPrice,
    sellUnitPrice,
    maxQuantity,
    catalogQuantity,
    sellable,
    blockedReason,
    pending,
    pendingKey,
    actionsLocked,
  });
}

function createGameItemCardTile(model, options = {}) {
  const overlay = getItemCardOverlay();
  if (overlay) return overlay.createTile(model, options);
  const fallback = document.createElement('button');
  fallback.type = 'button';
  fallback.className = 'item-card-tile is-unavailable';
  fallback.disabled = true;
  fallback.append(createGameIconElement(model.icon, { label: model.name }));
  return fallback;
}

function skillIconIdFor(skillId) {
  const iconCode = state.skillIcons.get(Number(skillId));
  return resolveGameIcon(iconCode) ? iconCode : null;
}

function createSkillGlyphElement(skillId, presentation, label = '') {
  const element = document.createElement('b');
  element.className = 'skill-glyph';
  const iconCode = skillIconIdFor(skillId);
  if (iconCode === null) {
    element.textContent = presentation?.glyph || '技';
    return element;
  }
  element.classList.add('has-ui-icon');
  element.append(createGameIconElement(iconCode, {
    label: label || skillDisplayName(skillId),
  }));
  return element;
}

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
const classicTitleController = createClassicTitleAnimationDomController({
  root: $('#classicZoneTitle'),
  textElement: $('#classicZoneTitleText'),
});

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

function characterStageStatusText(snapshot, subject = '角色') {
  const status = snapshot?.status ?? 'idle';
  if (status === 'ready') {
    const degraded = snapshot.degraded ? ' · 部分外观未完整显示' : '';
    return `角色展示已就绪${degraded}`;
  }
  if (status === 'loading') return `正在准备${subject}的造型与装备…`;
  if (status === 'updating') return `正在刷新${subject}的外观与装备…`;
  if (status === 'recovering') return '画面恢复中…';
  if (status === 'error') return '角色展示暂时无法载入，请稍后重试';
  return `等待${subject}的角色形象`;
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

function invalidatePreviewStage(message = '分配完属性后显示角色形象') {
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

async function loadAppVersion() {
  const element = $('#appVersion');
  if (!element) return;
  try {
    const payload = await api('/api/version', { auth: false });
    const version = typeof payload?.version === 'string'
      ? payload.version.trim()
      : '';
    if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) {
      element.hidden = true;
      return;
    }
    element.dataset.version = version;
    element.textContent = `v${version}`;
    element.hidden = false;
  } catch {
    element.hidden = true;
  }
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
  state.travelOverview = null;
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
  $('#lobbyStageMeta').textContent = '装备外观 · 待机动作 · 场景背景';
  $('#lobbyStageStatus').textContent = '选择角色后查看角色形象';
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
    const [worldsResult, charactersResult, travelOverview] = await Promise.all([
      api('/api/worlds'),
      api('/api/characters'),
      api('/api/travel-network'),
    ]);
    state.worlds = worldsResult.worlds;
    state.characters = charactersResult.characters;
    state.travelOverview = travelOverview;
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
      $('#characterOriginLore').textContent = '正在读取角色档案…';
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
  invalidatePreviewStage('分配完属性后显示角色形象');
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
      '点击上方“创建新角色”配置你的冒险者；出生地默认为种族所属国家的新手村，也可在三国新手村中选择。';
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
      `Lv.${character.level}`,
      [character.race?.name, character.class?.name].filter(Boolean).join(' '),
      `HP ${character.hp}/${character.maxHp}`,
    ].filter(Boolean);
    detail.textContent = identityParts.join(' · ');
    const location = document.createElement('small');
    location.className = 'character-location';
    location.textContent = [
      `上次下线：${world?.name ?? '当前区域'}`,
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
    button.textContent = '继续冒险';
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
    meta.textContent = '装备外观 · 待机动作 · 场景背景';
    status.textContent = '创建角色后在这里查看角色形象';
    enterButton.disabled = true;
    enterButton.textContent = '继续冒险';
    applyStageFrameState('#lobbyStageCanvas', { status: 'idle' });
    return;
  }
  const world = state.worlds.find((item) => item.id === character.worldId);
  name.textContent = character.name;
  meta.textContent = [
    `Lv.${character.level}`,
    [character.race?.name, character.class?.name].filter(Boolean).join(' '),
    world?.name ?? '未知区域',
    `上次位置 (${Math.round(character.x)}, ${Math.round(character.y)})`,
  ].filter(Boolean).join(' · ');
  enterButton.disabled = false;
  enterButton.dataset.label = '继续冒险';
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
    '创建角色选项读取失败，请稍后重试';
  $('#characterFormMeta').textContent = '角色创建暂不可用';
  const starterSelect = $('#characterStarterVillage');
  const unavailable = document.createElement('option');
  unavailable.value = '';
  unavailable.textContent = '三国新手村暂不可用';
  starterSelect.replaceChildren(unavailable);
  starterSelect.disabled = true;
  $('#characterStarterNote').textContent = '无法读取三国新手村，请稍后重试。';
  $('#characterSpawnSummary').textContent = '三国新手村暂不可用';
  $('#characterAllocation').replaceChildren();
  $('#characterPointsLeft').textContent = '无法分配';
  $('#characterStatsPreview').textContent = '—';
  $('#characterResourcesPreview').textContent = '—';
  $('#characterLoadoutPreview').textContent = '—';
  $('#characterSpawnPreview').textContent = '—';
  invalidatePreviewStage('角色创建选项暂不可用，无法显示角色预览');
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
      isRecommended ? '推荐出生地' : '新手村',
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
      '出生地选项暂不可用，请稍后重试。';
    return;
  }
  const isRecommended = recommended?.id === village.id;
  note.textContent = [
    `已选 ${village.countryName} · ${village.villageName}`,
    isRecommended
      ? `当前为${race?.name ?? '该种族'}推荐出生地`
      : `已覆盖默认推荐 ${recommended?.villageName ?? '新手村'}`,
    '可从新手村出发探索大陆',
  ].join(' · ');
  note.removeAttribute('title');
  if (summary) {
    summary.textContent =
      `${village.countryName} · ${village.villageName}`;
  }
  if (preview) {
    preview.textContent =
      `${village.countryName} · ${village.villageName}`;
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
    || '未知装备'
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
      '属性点尚未分配完整；分配完成后显示角色预览',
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
    $('#characterResourcesPreview').textContent = '角色预览生成失败，请稍后重试';
    $('#characterLoadoutPreview').textContent = '—';
    applyStageFrameState('#characterPreviewCanvas', { status: 'error' });
    $('#characterPreviewStageStatus').textContent =
      '角色预览生成失败，请稍后重试';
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
  invalidatePreviewStage('分配完属性后显示角色形象');
  resetPreviewStageCopy();
  $('#characterResourcesPreview').textContent = '—';
  $('#characterLoadoutPreview').textContent = '—';
  $('#characterFormMeta').textContent = '八族八职 · 三国新手村可选';
}

function populateCharacterCreator() {
  const options = state.characterOptions;
  if (!options) return;
  $('#characterFormMeta').textContent = '八族八职 · 三国新手村可选';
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
  invalidatePreviewStage('正在生成角色预览…');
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
  invalidatePreviewStage('种族已变化，正在更新角色预览…');
  resetCharacterAllocation(context.race);
  renderCharacterAllocationInputs();
  updateCharacterOriginLore(context);
  updateCharacterPreviewCaption(context);
  updateStarterVillageNote();
  refreshCharacterAllocationState(true);
});

$('#characterClass').addEventListener('change', () => {
  const context = selectedCharacterOptions();
  invalidatePreviewStage('职业已变化，正在更新角色预览…');
  updateCharacterOriginLore(context);
  updateCharacterPreviewCaption(context);
  updateStarterVillageNote();
  refreshCharacterAllocationState(true);
});

$('#characterGender').addEventListener('change', () => {
  const context = selectedCharacterOptions();
  invalidatePreviewStage('性别已变化，正在更新角色预览…');
  updateCharacterPreviewCaption(context);
  refreshCharacterAllocationState(true);
});

$('#characterStarterVillage').addEventListener('change', () => {
  state.starterVillageManualSelection = true;
  updateStarterVillageNote();
  updateCharacterPreviewCaption();
  invalidatePreviewStage('出生地已切换，正在更新角色预览…');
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
  state.jumpSeq = 0;
  state.lastMoveVector = '0,0';
  state.lastZoneAnnouncementKey = null;
  state.zoneAnnouncementState = createZoneAnnouncementState();
  classicTitleController.cancel('session-reconnect');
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
    case 'input.ack':
      handleInputAck(payload);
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
    case 'inventory.use.started':
      handleInventoryUseStarted(payload);
      break;
    case 'item.cast.completed':
      handleItemCastCompleted(payload);
      break;
    case 'inventory.updated':
      handleInventoryUpdated(payload);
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
    if (
      Number.isSafeInteger(id)
      && id > 0
      && Number.isSafeInteger(Number(skill.iconId ?? skill.icon))
    ) {
      state.skillIcons.set(id, Number(skill.iconId ?? skill.icon));
    }
  }
  if (player.skill && typeof player.skill === 'object') {
    const id = Number(player.skill.skillId ?? player.skill.id);
    if (Number.isSafeInteger(id) && id > 0 && player.skill.name) {
      state.skillNames.set(id, player.skill.name);
    }
    if (
      Number.isSafeInteger(id)
      && id > 0
      && Number.isSafeInteger(Number(player.skill.iconId ?? player.skill.icon))
    ) {
      state.skillIcons.set(
        id,
        Number(player.skill.iconId ?? player.skill.icon),
      );
    }
  }
}

function ensureSkillNames(ids) {
  for (const rawId of ids) {
    const skillId = Number(rawId);
    if (
      !Number.isSafeInteger(skillId)
      || skillId < 1
      || state.skillNameRequests.has(skillId)
      || (state.skillNames.has(skillId) && state.skillIcons.has(skillId))
    ) {
      continue;
    }
    state.skillNameRequests.add(skillId);
    api(`/api/skills/${skillId}`)
      .then((result) => {
        if (result?.skill?.name) {
          state.skillNames.set(skillId, result.skill.name);
        }
        if (result?.skill && typeof result.skill === 'object') {
          const iconCode = Number(result.skill.iconId ?? result.skill.icon);
          if (Number.isSafeInteger(iconCode)) {
            state.skillIcons.set(skillId, iconCode);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        state.skillNameRequests.delete(skillId);
        renderActionBar();
        refreshActionBarState();
        if (isPanelOpen('character')) renderCharacterDrawer();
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

function safeNonNegativeIntegerOrFallback(value, fallback) {
  const number = finiteNumberOrNull(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : fallback;
}

function gameplayStateContext(now = Date.now()) {
  return {
    effects: state.gameplayRules?.skillEffects ?? {},
    runtimeCatalog: state.gameplayRules?.skillRuntime ?? {},
    now,
  };
}

function resetSkillCooldownState() {
  state.cooldownState = createSkillCooldownState();
  state.skillReadyAt.clear();
}

function syncSkillReadyAt(now = Date.now()) {
  const context = gameplayStateContext(now);
  state.skillReadyAt.clear();
  for (const skillKey of Object.keys(context.effects)) {
    const skillId = Number(skillKey);
    if (!Number.isSafeInteger(skillId) || skillId < 1) continue;
    const cooldown = effectiveSkillCooldown(
      state.cooldownState,
      skillId,
      context,
    );
    if (cooldown.readyAt > now) {
      state.skillReadyAt.set(skillId, cooldown.readyAt);
    }
  }
}

function currentSkillCooldown(skillId, now = Date.now()) {
  return effectiveSkillCooldown(
    state.cooldownState,
    skillId,
    gameplayStateContext(now),
  );
}

function clearOptimisticCooldowns(now = Date.now()) {
  state.cooldownState = clearAllOptimisticSkillCooldowns(state.cooldownState);
  syncSkillReadyAt(now);
}

function reconcileAuthoritativeCooldowns(
  rawCooldowns,
  { now = Date.now(), markPending = true } = {},
) {
  const context = gameplayStateContext(now);
  const result = reconcileSkillCooldowns(
    state.cooldownState,
    rawCooldowns,
    context,
  );
  if (!result.applied) return result;
  state.cooldownState = result.state;
  if (markPending) {
    state.pendingCombat = markPendingCombatCommitted(
      state.pendingCombat,
      {
        cooldownState: state.cooldownState,
        ...context,
      },
    ).pending;
  }
  syncSkillReadyAt(now);
  return result;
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
  z = null,
  reason = null,
  announce = false,
} = {}) {
  const self = state.players.get(state.selfId);
  const nextX = finiteNumberOrNull(x);
  const nextY = finiteNumberOrNull(y);
  const nextZ = finiteNumberOrNull(z);
  const at = performance.now();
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
    self.z = nextZ ?? jumpGroundForActor(self, {
      x: self.x,
      y: self.y,
    });
    self.vz = 0;
    self.grounded = true;
    resetActorMotion(self, at);
    resetSelfPrediction(self, predictionClockTimestamp(at));
  }
  hideDeathOverlay();
  clearMovement();
  state.attackReadyAt = 0;
  clearOptimisticCooldowns();
  state.pendingCombat = null;
  state.selectedTarget = null;
  state.hoveredTarget = null;
  updateTargetPanel();
  updateHud();
  if (state.renderer && state.gameReady) {
    state.renderer.setActors(actorSnapshot());
  }
  drawZoneMap();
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
  const now = Date.now();
  const wasDead = state.dead;
  const projection = reconcileAuthoritativePlayer(state.playerInfo, player);
  const authoritative = projection.fields;
  state.playerInfo = {
    ...state.playerInfo,
    ...player,
    ...authoritative,
  };
  if (Object.hasOwn(player, 'skillCooldowns')) {
    reconcileAuthoritativeCooldowns(player.skillCooldowns, { now });
  }
  registerSkillNames(player);
  const self = state.players.get(state.selfId);
  if (self) {
    Object.assign(self, {
      name: typeof player.name === 'string' && player.name
        ? player.name
        : self.name,
      color: typeof player.color === 'string' && player.color
        ? player.color
        : self.color,
      ...authoritative,
      gold: finiteNumberOrNull(player.gold) ?? self.gold ?? 0,
      raceId: safeNonNegativeIntegerOrFallback(player.raceId, self.raceId),
      classId: safeNonNegativeIntegerOrFallback(player.classId, self.classId),
      genderId: safeNonNegativeIntegerOrFallback(
        player.genderId,
        self.genderId,
      ),
    });
    if (Object.hasOwn(player, 'appearance')) {
      self.appearance = player.appearance;
    }
    const nextX = finiteNumberOrNull(player.x);
    const nextY = finiteNumberOrNull(player.y);
    const nextZ = finiteNumberOrNull(player.z);
    const nextVz = finiteNumberOrNull(player.vz);
    const nextJumpSeq = Number(player.jumpSeq);
    const hasVerticalUpdate = Object.hasOwn(player, 'z')
      || Object.hasOwn(player, 'vz')
      || Object.hasOwn(player, 'grounded')
      || Object.hasOwn(player, 'jumpSeq');
    if (nextX !== null) {
      self.x = nextX;
      if (wasDead || player.dead === false) self.rx = nextX;
    }
    if (nextY !== null) {
      self.y = nextY;
      if (wasDead || player.dead === false) self.ry = nextY;
    }
    if (nextZ !== null) self.z = nextZ;
    if (nextVz !== null) self.vz = nextVz;
    if (typeof player.grounded === 'boolean') self.grounded = player.grounded;
    if (Number.isSafeInteger(nextJumpSeq) && nextJumpSeq >= 0) {
      self.jumpSeq = nextJumpSeq;
    }
    if (nextX !== null || nextY !== null || hasVerticalUpdate) {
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
  if (isPanelOpen('character')) renderCharacterDrawer();
  if (isPanelOpen('skills')) renderSkillsDrawer();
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
    const groundZ = jumpGroundForActor(self);
    self.z = groundZ;
    self.vz = 0;
    self.grounded = true;
    resetSelfJumpPrediction(self, predictionClockTimestamp(), {
      z: groundZ,
      vz: 0,
      grounded: true,
      jumpSeq: self.jumpSeq,
      groundSupport: self.jumpGroundProvenance,
    });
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
  clearOptimisticCooldowns();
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
    z: finiteNumberOrNull(payload.z) ?? finiteNumberOrNull(player.z),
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
  const pendingMatched = pendingCombatMatchesEvent(state.pendingCombat, payload);
  if (
    attackerIsSelf
    && (payload.kind === 'skill' || payload.skillId !== undefined)
  ) {
    const now = Date.now();
    const cooldownUpdate = reconcileCombatCooldownEvent(
      state.cooldownState,
      payload,
      gameplayStateContext(now),
    );
    if (cooldownUpdate.applied) {
      state.cooldownState = cooldownUpdate.state;
      syncSkillReadyAt(now);
    }
  }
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
  const self = state.players.get(state.selfId) ?? null;
  const resourceReduction = reduceCombatResourceFeedback({
    selfId: state.selfId,
    self: self ?? (targetIsSelf ? actor : null),
    playerInfo: state.playerInfo,
    target: targetIsSelf ? null : actor,
  }, payload);
  const resourceFields = [
    'hp',
    'maxHp',
    'mp',
    'maxMp',
    'sp',
    'maxSp',
  ];
  const reducedSelf = resourceReduction.state.self;
  const reducedSelfActor = self ?? (targetIsSelf ? actor : null);
  if (reducedSelf && reducedSelfActor) {
    for (const field of resourceFields) {
      if (
        resourceReduction.applied[field]
        && Object.hasOwn(reducedSelf, field)
      ) {
        reducedSelfActor[field] = reducedSelf[field];
      }
    }
  }
  const reducedPlayerInfo = resourceReduction.state.playerInfo;
  if (state.playerInfo && reducedPlayerInfo) {
    for (const field of resourceFields) {
      if (
        resourceReduction.applied[field]
        && Object.hasOwn(reducedPlayerInfo, field)
      ) {
        state.playerInfo[field] = reducedPlayerInfo[field];
      }
    }
  }
  const reducedTarget = resourceReduction.state.target;
  if (actor && !targetIsSelf && reducedTarget) {
    for (const field of ['hp', 'maxHp']) {
      if (
        resourceReduction.applied[field]
        && Object.hasOwn(reducedTarget, field)
      ) {
        actor[field] = reducedTarget[field];
      }
    }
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
    if (pendingMatched) state.pendingCombat = null;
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
  if (state.pendingCombat?.type === 'basic') state.pendingCombat = null;
  if (payload.player) applyPlayerPayload(payload.player);
  const rewards = [];
  if (payload.xp) rewards.push(`${payload.xp} 经验`);
  if (payload.skillXp) rewards.push(`${payload.skillXp} 技能经验`);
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
  if (payload.drops?.length || payload.skippedDrops?.length) {
    state.inventoryCache = null;
    state.inventoryLoadPromise = null;
    state.inventoryLoadKey = '';
    state.inventoryLoadSeq += 1;
    state.inventoryLoadError = null;
  }
  if (isPanelOpen('inventory')) reloadInventoryDrawer();
  if (isPanelOpen('character')) renderCharacterDrawer();
  if (isPanelOpen('skills')) renderSkillsDrawer();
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
  const skillName = payload.skill?.name || '未知技能';
  appendCombatMessage(`习得 ${skillName}（剩余 ${payload.skillPoints ?? 0} 技能点）`, 'is-skill');
  showToast(`已习得技能：${skillName}`);
  updateHud();
  renderActionBar();
  refreshActionBarState();
  if (isPanelOpen('character')) renderCharacterDrawer();
  if (isPanelOpen('skills')) renderSkillsDrawer();
}

function handleInventoryUseStarted(payload = {}) {
  state.inventoryUsePending = true;
  const name = payload.itemName || '物品';
  const seconds = Math.max(0, Number(payload.castingTimeMs) / 1000);
  const duration = seconds > 0 ? `，施放时间 ${seconds.toFixed(1)} 秒` : '';
  showToast(`开始施放「${name}」${duration}`, 3600);
  appendCombatMessage(`开始施放「${name}」${duration}`, 'is-skill');
}

function handleItemCastCompleted(payload = {}) {
  state.inventoryUsePending = false;
  const name = payload.itemName || '物品';
  if (payload.effectKind === 'reset-skill-scroll') {
    appendCombatMessage(`已使用「${name}」，技能等级已重置`, 'is-skill');
    showToast(`已使用「${name}」，技能等级已重置`, 3200);
    return;
  }
  appendCombatMessage(`已使用「${name}」并抵达目标传送点`, 'is-skill');
  showToast(`已使用「${name}」`, 3200);
}

function handleInventoryUpdated(payload = {}) {
  if (!Array.isArray(payload.items)) {
    if (isPanelOpen('inventory')) reloadInventoryDrawer();
    return;
  }
  const items = commitInventorySnapshot(payload.items);
  if (isPanelOpen('inventory')) renderInventoryDrawer(items);
  if (isPanelOpen('character')) renderCharacterDrawer();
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
  return parts.join(' · ') || '完成委托后领取奖励';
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
    element.textContent = '任务：前往北海之国寻找任务发布者';
    return;
  }
  const title = current.title || '冒险委托';
  if (current.status === 'ready') {
    element.textContent = `任务：${title} · 可交付`;
  } else if (current.status === 'active') {
    element.textContent = `任务：${title} · ${questProgressText(current)}`;
  } else if (current.status === 'rewarded') {
    element.textContent = `任务：${title} · 已完成`;
  } else {
    element.textContent = `任务：${title} · 可接取`;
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
  closeItemCard('close-npc-dialog');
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
      'drawer-empty',
      '暂时没有可接取的任务。',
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
    appendTextElement(copy, 'strong', '', quest.title || '冒险委托');
    if (quest.summary) appendTextElement(copy, 'small', '', quest.summary);
    appendTextElement(copy, 'small', '', `目标：${questProgressText(quest)} · 奖励：${questRewardText(quest)}`);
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
}

function renderNpcDialogShop(section, shop) {
  const toolbar = document.createElement('div');
  toolbar.className = 'npc-dialog-toolbar';
  appendTextElement(toolbar, 'span', 'rules-note', '商品与价格');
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
    appendTextElement(section, 'p', 'drawer-empty', '商店暂时没有可售商品。');
  } else {
    const list = document.createElement('div');
    list.className = 'npc-shop-list item-card-grid';
    for (const offer of offers) {
      const itemId = Number(offer.itemId ?? offer.itemKey);
      const maxQuantity = Math.max(1, Number(offer.maxQuantity ?? 1));
      const unitPrice = Number(offer.unitPrice ?? offer.price ?? offer.cost ?? 0);
      const pending = state.shopPendingKey === `buy:${itemId}`;
      const model = buildItemCardForEntry({
        context: ITEM_CARD_CONTEXTS.SHOP_BUY,
        offer,
        item: offer.item ?? {},
        unitPrice,
        maxQuantity,
        catalogQuantity: offer.catalogQuantity ?? offer.quantity ?? null,
        pending,
        pendingKey: pending ? `buy:${itemId}` : null,
        actionsLocked: state.shopPendingKey !== null,
      });
      list.append(createGameItemCardTile(model, {
        className: 'npc-offer',
        dataset: {
          shopItemId: itemId,
          unitPrice,
          maxQuantity,
          catalogQuantity: offer.catalogQuantity ?? offer.quantity ?? '',
        },
      }));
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
    list.className = 'npc-sell-list item-card-grid';
    for (const entry of inventory) {
      const unitPrice = Number(entry.sellUnitPrice ?? 0);
      const blockedReason = entry.equippedSlot
        ? `已装备于${equipmentSlotLabel(entry.equippedSlot)}，不可出售`
        : entry.sellable === false
          ? '该物品不符合出售条件'
          : null;
      const blocked = Boolean(entry.equippedSlot)
        || entry.sellable === false
        || !Number.isFinite(unitPrice)
        || unitPrice <= 0;
      const pending = state.shopPendingKey === `sell:${entry.id}`;
      const model = buildItemCardForEntry({
        context: ITEM_CARD_CONTEXTS.SHOP_SELL,
        entry,
        item: entry.item ?? {},
        sellUnitPrice: unitPrice,
        sellable: !blocked,
        blockedReason,
        pending,
        pendingKey: pending ? `sell:${entry.id}` : null,
        actionsLocked: state.shopPendingKey !== null,
      });
      list.append(createGameItemCardTile(model, {
        className: blocked ? 'npc-sell-row is-blocked' : 'npc-sell-row',
        dataset: {
          inventoryItemId: entry.id,
          sellUnitPrice: unitPrice,
          sellBlocked: blocked,
        },
      }));
    }
    section.append(list);
  }
}

function renderNpcDialog({ resetScroll = false } = {}) {
  const dialog = state.npcDialog;
  if (!dialog) {
    closeItemCard('render-npc-dialog');
    $('#npcDialog').hidden = true;
    return;
  }
  closeItemCard('render-npc-dialog');
  const target = resolveActor(dialog.targetId) || state.selectedTarget;
  const roles = dialog.roles || target?.roles || {};
  const roleEntries = npcRoleEntries(roles);
  $('#npcDialogName').textContent = dialog.npcName || target?.name || '城镇 NPC';
  $('#npcDialogMeta').textContent = [
    state.world?.name || null,
    Array.from(new Set(roleEntries.map((entry) => entry.label))).join(' · '),
  ].filter(Boolean).join(' · ');

  const body = $('#npcDialogBody');
  const preservedScrollTop = resetScroll ? 0 : body.scrollTop;
  const bodyHadFocus = body.contains(document.activeElement);
  body.replaceChildren();

  const says = Array.isArray(dialog.originalSay) ? dialog.originalSay : [];
  if (says.length > 0) {
    const saySection = createNpcDialogSection(body, '对话');
    const list = document.createElement('div');
    list.className = 'npc-say-list';
    for (const say of says) {
      const line = document.createElement('p');
      line.className = 'npc-say';
      line.textContent = say.text || say.line || say.content || '—';
      list.append(line);
    }
    saySection.append(list);
  }

  if (hasNpcRole(roles, 'questerId') || (Array.isArray(dialog.quests) && dialog.quests.length > 0)) {
    const questSection = createNpcDialogSection(body, '任务委托');
    renderNpcDialogQuests(questSection, dialog);
  }

  if (dialog.shop && typeof dialog.shop === 'object') {
    const shopSection = createNpcDialogSection(body, '商店');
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
  if (isPanelOpen('inventory')) reloadInventoryDrawer();
  if (isPanelOpen('character')) renderCharacterDrawer();
  if (isPanelOpen('skills')) renderSkillsDrawer();
  updateHud();
}

function describeQuestRewardPayload(payload, quest) {
  const reward = quest?.reward || {};
  const payloadReward = payload.reward && typeof payload.reward === 'object'
    ? payload.reward
    : {};
  const parts = [];
  const split = payload.rewardXpSplit && typeof payload.rewardXpSplit === 'object'
    ? payload.rewardXpSplit
    : {};
  const xp = Number(
    payload.xpGained ?? split.xp ?? payload.xp ?? payloadReward.xp ?? reward.xp ?? 0,
  );
  const skillXp = Number(payload.skillXpGained ?? split.skillXp ?? 0);
  const gold = Number(payload.gold ?? payloadReward.gold ?? reward.gold ?? 0);
  if (xp > 0) parts.push(`${xp} 经验`);
  if (skillXp > 0) parts.push(`${skillXp} 技能经验`);
  if (gold > 0) parts.push(`${gold} 金币`);
  if (Number(payload.levelUps) > 0 || payload.leveledUp) {
    parts.push(`升至 Lv.${payload.level ?? state.playerInfo?.level ?? '?'}`);
  }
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
  if (isPanelOpen('quests')) renderQuestDrawer();

  const changed = state.quests.find(
    (quest) => quest.id === String(payload.changedQuestId ?? ''),
  ) || null;
  const title = changed?.title || '冒险委托';
  if (payload.reason === 'accept') {
    const message = `已接取任务：${title} · ${changed ? questProgressText(changed) : ''}`;
    appendCombatMessage(message, 'is-skill');
    showToast(message);
  } else if (payload.reason === 'turnIn') {
    const rewardText = describeQuestRewardPayload(payload, changed);
    const message = `任务完成：${title}${rewardText ? ` · 获得 ${rewardText}` : ''}`;
    appendCombatMessage(message, 'is-levelup');
    showToast(message, 3600);
    if (isPanelOpen('inventory')) reloadInventoryDrawer();
    if (isPanelOpen('character')) renderCharacterDrawer();
    if (isPanelOpen('skills')) renderSkillsDrawer();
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
  state.pendingZoneEntryMode = 'travel';
  await startGameSession(payload);
  if (
    !state.gameReady
    || state.world?.id !== String(payload.world?.id ?? '')
  ) {
    return;
  }
  announceZoneEntry(payload, { mode: 'travel' });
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
          `逐站路线还剩 ${remainingHops} 跳：下一站 ${nextName}，`
          + `终点 ${activeRoute.targetNode.name}。`
          + '点击“打开地图继续”。',
      },
      true,
    );
  } else {
    showToast(`已传送至 ${target}`, 4200);
  }
}

function handleServerError(payload) {
  if (isJumpRejectionError(payload)) {
    handleJumpRejectionError(payload);
    return;
  }
  if (state.respawnPending) {
    state.respawnPending = false;
    updateDeathCountdown();
  }
  const now = Date.now();
  const combatOutcome = reduceCombatError({
    pending: state.pendingCombat,
    payload,
    cooldownState: state.cooldownState,
    ...gameplayStateContext(now),
  });
  if (combatOutcome.matched) {
    state.pendingCombat = combatOutcome.pending;
    state.cooldownState = combatOutcome.cooldownState;
    if (combatOutcome.action.rollbackAttack) state.attackReadyAt = 0;
    syncSkillReadyAt(now);
    const approach = combatOutcome.action.autoApproach;
    if (
      isOutOfRangeError(payload)
      && approach
      && startAutoApproach({
        targetId: approach.targetId,
        action: approach.action,
        skillId: approach.skillId ?? null,
        range: approach.range ?? basicAttackRange(),
      })
    ) {
      refreshActionBarState();
      return;
    }
  } else if (combatOutcome.reason === 'pending-combat-expired') {
    state.pendingCombat = null;
  }
  if (state.pendingLearnSkillId !== null) {
    state.pendingLearnSkillId = null;
    if (isPanelOpen('character')) renderCharacterDrawer();
  }
  if (state.inventoryUsePending) {
    state.inventoryUsePending = false;
    if (isPanelOpen('inventory')) reloadInventoryDrawer();
  }
  if (state.travelPendingId !== null) {
    state.travelPendingId = null;
    state.travelReadyAt = 0;
    if (isPanelOpen('world')) renderWorldDrawer();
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
  showToast(payload.message || '操作未能执行，请稍后再试');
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

function terrainHeightForActor(actor, position = null) {
  const x = finiteNumberOrNull(position?.x)
    ?? finiteNumberOrNull(actor?.prediction?.x)
    ?? finiteNumberOrNull(actor?.rx)
    ?? finiteNumberOrNull(actor?.x);
  const y = finiteNumberOrNull(position?.y)
    ?? finiteNumberOrNull(actor?.prediction?.y)
    ?? finiteNumberOrNull(actor?.ry)
    ?? finiteNumberOrNull(actor?.y);
  if (x === null || y === null || !state.renderer?.sampleTerrainHeight) {
    return null;
  }
  return finiteNumberOrNull(state.renderer.sampleTerrainHeight(x, y));
}

function resolveActorTerrainSupport(actor, position = null, options = {}) {
  const x = finiteNumberOrNull(position?.x)
    ?? finiteNumberOrNull(actor?.prediction?.x)
    ?? finiteNumberOrNull(actor?.rx)
    ?? finiteNumberOrNull(actor?.x);
  const y = finiteNumberOrNull(position?.y)
    ?? finiteNumberOrNull(actor?.prediction?.y)
    ?? finiteNumberOrNull(actor?.ry)
    ?? finiteNumberOrNull(actor?.y);
  const baseHeight = Object.hasOwn(options, 'sampledBaseHeight')
    ? finiteNumberOrNull(options.sampledBaseHeight)
    : terrainHeightForActor(actor, position);
  const z = finiteNumberOrNull(position?.z)
    ?? finiteNumberOrNull(actor?.z)
    ?? finiteNumberOrNull(actor?.jumpPrediction?.z)
    ?? finiteNumberOrNull(state.jumpRules?.terrainFallback)
    ?? 0;
  return resolveBaseOnlyCode2Support({
    terrain: state.world?.terrain ?? null,
    terrainAvailable: Boolean(
      state.world?.terrain && state.renderer?.sampleTerrainHeight
    ),
    x,
    y,
    z,
    baseHeight,
    fallbackGround: baseHeight
      ?? finiteNumberOrNull(position?.z)
      ?? finiteNumberOrNull(actor?.z)
      ?? finiteNumberOrNull(state.jumpRules?.terrainFallback)
      ?? 0,
    radiusClient: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  });
}

function compactTerrainSupport(support) {
  if (!support || typeof support !== 'object') return null;
  const residuals = Array.isArray(support.residuals)
    ? support.residuals
    : [];
  const blocker = support.blocker && typeof support.blocker === 'object'
    ? {
      code: support.blocker.code ?? null,
      reason: support.blocker.reason ?? null,
      returnCode: finiteNumberOrNull(support.blocker.returnCode),
    }
    : null;
  return {
    schema: support.schema ?? null,
    source: support.source ?? null,
    functionAddress: support.functionAddress ?? null,
    scope: support.scope ?? null,
    terrainAvailable: support.terrainAvailable === true,
    coordinates: support.coordinates ?? null,
    radiusClient: finiteNumberOrNull(support.radiusClient),
    mode: finiteNumberOrNull(support.mode),
    returnCode: finiteNumberOrNull(support.returnCode),
    returnCodeMeaning: support.returnCodeMeaning ?? null,
    supported: support.supported === true,
    usedCode2: support.usedCode2 === true,
    appliedToMovement: support.appliedToMovement === true,
    appliedAuxiliaryOrCollision:
      support.appliedAuxiliaryOrCollision === true,
    baseGround: finiteNumberOrNull(support.baseGround),
    baseHeightWorld: finiteNumberOrNull(support.baseHeightWorld),
    appliedBaseHeightWorld: finiteNumberOrNull(
      support.appliedBaseHeightWorld,
    ),
    fallbackGround: finiteNumberOrNull(support.fallbackGround),
    ground: finiteNumberOrNull(support.ground),
    reason: support.reason ?? blocker?.code ?? null,
    blocker,
    residualIds: residuals
      .map((entry) => (
        typeof entry === 'string' ? entry : entry?.id ?? null
      ))
      .filter(Boolean),
  };
}

function jumpGroundForActor(actor, position = null) {
  const sampled = terrainHeightForActor(actor, position);
  const resolved = resolveActorJumpGroundProvenance(
    actor,
    position,
    sampled,
  );
  if (resolved) {
    actor.jumpGroundProvenance = resolved.provenance;
    actor.terrainSupport = resolved.support;
    return resolved.provenance.ground;
  }
  if (sampled !== null) return sampled;
  return finiteNumberOrNull(actor?.jumpPrediction?.lastGroundZ)
    ?? finiteNumberOrNull(actor?.z)
    ?? finiteNumberOrNull(state.jumpRules?.terrainFallback)
    ?? 0;
}

function syncSelfJumpRenderState(actor) {
  const jump = actor?.jumpPrediction;
  if (!jump) return;
  const visualZ = finiteNumberOrNull(jump.visualZ);
  if (visualZ !== null) actor.rz = visualZ;
}

function resolveActorJumpGroundProvenance(
  actor,
  position = null,
  sampledBaseHeight = undefined,
) {
  const support = resolveActorTerrainSupport(actor, position, {
    sampledBaseHeight: sampledBaseHeight === undefined
      ? terrainHeightForActor(actor, position)
      : sampledBaseHeight,
  });
  const provenance = normalizeJumpGroundProvenance(support, {
    zoneId: state.world?.id ?? state.world?.terrain?.id ?? null,
    channel: 'client',
    role: 'jump-support',
  });
  return { support, provenance };
}

function validateActorJumpGroundProvenance(support) {
  return validateJumpGroundProvenance(support, {
    zoneId: state.world?.id ?? state.world?.terrain?.id ?? null,
    channel: 'client',
    role: 'jump-support',
  });
}

function resetSelfJumpPrediction(
  actor,
  at = performance.now(),
  authoritative = actor,
) {
  if (!actor) return null;
  const rules = normalizeJumpRules(state.jumpRules ?? {});
  const authoritativeZ = finiteNumberOrNull(authoritative?.z)
    ?? terrainHeightForActor(actor);
  const explicitGroundSupport =
    authoritative?.groundSupport
    ?? authoritative?.groundProvenance
    ?? null;
  const resolvedGround = explicitGroundSupport
    ? null
    : resolveActorJumpGroundProvenance(actor, authoritative);
  const groundSupport = explicitGroundSupport
    ?? resolvedGround?.provenance
    ?? null;
  if (resolvedGround) {
    actor.jumpGroundProvenance = resolvedGround.provenance;
    actor.terrainSupport = resolvedGround.support;
  }
  const jump = createJumpPredictionState({
    z: authoritativeZ ?? rules.terrainFallback,
    vz: finiteNumberOrNull(authoritative?.vz) ?? 0,
    grounded: authoritative?.grounded !== false,
    jumpSeq: authoritative?.jumpSeq ?? 0,
    rules,
    groundSupport,
    at,
  });
  actor.jumpPrediction = jump;
  syncSelfJumpRenderState(actor);
  return jump;
}

function actorMotionSample(actor, receivedAt) {
  const sample = {
    at: receivedAt,
    x: finiteNumberOrNull(actor?.x) ?? 0,
    y: finiteNumberOrNull(actor?.y) ?? 0,
  };
  const z = finiteNumberOrNull(actor?.z);
  const vz = finiteNumberOrNull(actor?.vz);
  if (z !== null) sample.z = z;
  if (vz !== null) sample.vz = vz;
  return sample;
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
  const explicitZ = finiteNumberOrNull(actor.z);
  if (explicitZ !== null) actor.rz = explicitZ;
  else delete actor.rz;
  actor.motionVelocity = { x: 0, y: 0, z: 0 };
  actor.motionSamples = [{
    ...sample,
    at: receivedAt - Math.max(16, intervalMs),
  }];
  if (sameActorId(actor.id, state.selfId)) {
    if (!actor.visual) actor.visual = createVisualMotionState(sample);
    else resetVisualMotion(actor.visual, sample);
  }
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
  if (!actor.visual) {
    actor.visual = createVisualMotionState({
      x: actor.prediction.x,
      y: actor.prediction.y,
      at,
    });
  } else {
    resetVisualMotion(actor.visual, {
      x: actor.prediction.x,
      y: actor.prediction.y,
      at,
    });
  }
  actor.rx = actor.visual.x;
  actor.ry = actor.visual.y;
  resetSelfJumpPrediction(actor, at, position);
  const support = resolveActorTerrainSupport(actor, position);
  actor.terrainSupport = support;
  actor.terrainProvenance = normalizeJumpGroundProvenance(support, {
    zoneId: state.world?.id ?? state.world?.terrain?.id ?? null,
    channel: 'client',
    role: 'jump-support',
  });
}

function predictionClockTimestamp(fallback = performance.now()) {
  const lastFrameAt = finiteNumberOrNull(state.lastFrameAt);
  return lastFrameAt !== null && lastFrameAt > 0 ? lastFrameAt : fallback;
}

function updateSelfPrediction(actor, timestamp) {
  if (!actor) return;
  if (!actor.prediction) resetSelfPrediction(actor, timestamp);
  const [dirX, dirY] = movementVector();
  const activeMovement = !state.dead
    && !state.menuOpen
    && Math.hypot(dirX, dirY) > 0.001;
  actor.isMoving = activeMovement;
  if (activeMovement) {
    const arrow = resolveZoneMapArrow({ dirX, dirY, moving: true });
    actor.dirX = arrow.x;
    actor.dirY = arrow.y;
  }
  stepPrediction(actor.prediction, {
    timestamp,
    dirX,
    dirY,
    speed: finiteNumberOrNull(actor.moveSpeed) ?? 100,
    world: state.world,
    radius: state.characterRadius,
    z: finiteNumberOrNull(actor.z)
      ?? finiteNumberOrNull(actor.jumpPrediction?.z),
    groundSampler: (x, y) => terrainHeightForActor(actor, { x, y }),
    terrainAvailable: Boolean(
      state.world?.terrain && state.renderer?.sampleTerrainHeight
    ),
    supportRadiusClient: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
    fallbackGround: finiteNumberOrNull(actor.jumpPrediction?.lastGroundZ)
      ?? finiteNumberOrNull(actor.z)
      ?? finiteNumberOrNull(state.jumpRules?.terrainFallback)
      ?? 0,
  });
  actor.terrainSupport = actor.prediction.supportState ?? null;
  const groundSupportValidation = validateActorJumpGroundProvenance(
    actor.terrainSupport,
  );
  const groundSupport = groundSupportValidation.record;
  actor.jumpGroundProvenance = groundSupport;
  if (!actor.visual) {
    actor.visual = createVisualMotionState({
      x: actor.prediction.x,
      y: actor.prediction.y,
      at: timestamp,
    });
  }
  stepVisualMotion(actor.visual, {
    timestamp,
    x: actor.prediction.x,
    y: actor.prediction.y,
    canOccupy: (x, y) => canOccupyPrediction(
      state.world,
      x,
      y,
      state.characterRadius,
    ),
  });
  actor.rx = actor.visual.x;
  actor.ry = actor.visual.y;
  if (!actor.jumpPrediction) {
    resetSelfJumpPrediction(actor, timestamp);
  }
  expireJumpPrediction(actor.jumpPrediction, { timestamp });
  stepJumpPrediction(actor.jumpPrediction, {
    timestamp,
    groundZ: terrainHeightForActor(actor),
    groundSupport,
    rules: state.jumpRules,
  });
  syncSelfJumpRenderState(actor);
}

function reconcileSelfPrediction(
  actor,
  incoming,
  receivedAt,
  snapshotContext = {},
) {
  if (!actor || !incoming) return;
  const jumpTimestamp = predictionClockTimestamp(receivedAt);
  if (!actor.prediction) {
    resetSelfPrediction(
      actor,
      jumpTimestamp,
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
  if (!actor.jumpPrediction) {
    resetSelfJumpPrediction(actor, jumpTimestamp, incoming);
  }
  const jumpResult = reconcileJumpSnapshot(actor.jumpPrediction, {
    jumpSeq: incoming.jumpSeq,
    z: incoming.z,
    vz: incoming.vz,
    grounded: incoming.grounded,
    timestamp: jumpTimestamp,
    tick: snapshotContext.tick,
  });
  syncSelfJumpRenderState(actor);
  return jumpResult;
}

function rollbackSelfJumpPrediction(actor, timestamp = performance.now()) {
  if (!actor) return null;
  const at = predictionClockTimestamp(timestamp);
  if (!actor.jumpPrediction) {
    resetSelfJumpPrediction(actor, at);
  }
  const result = rejectJumpPrediction(actor.jumpPrediction, {
    timestamp: at,
    z: finiteNumberOrNull(actor.z),
    vz: finiteNumberOrNull(actor.vz),
    grounded: typeof actor.grounded === 'boolean' ? actor.grounded : true,
  });
  syncSelfJumpRenderState(actor);
  return result;
}

function handleInputAck(payload = {}) {
  const tick = finiteNumberOrNull(payload.tick);
  if (tick !== null) state.serverTick = tick;
  if (payload.inputType !== 'jump') return;
  const self = state.players.get(state.selfId);
  if (!self) return;
  const at = predictionClockTimestamp();
  if (!self.jumpPrediction) resetSelfJumpPrediction(self, at, self);
  const result = reconcileJumpAck(self.jumpPrediction, {
    jumpSeq: payload.jumpSeq,
    accepted: payload.accepted !== false,
    z: payload.z,
    vz: payload.vz,
    grounded: payload.grounded,
    timestamp: at,
  });
  syncSelfJumpRenderState(self);
  if (result?.accepted === false) {
    showToast(payload.message || jumpRejectionMessage(payload));
    refreshActionBarState();
  }
}

function isJumpRejectionError(payload) {
  const code = String(payload?.code ?? '');
  if (!JUMP_REJECTION_CODES.has(code)) return false;
  if (code === 'STALE_JUMP_INPUT' || code === 'JUMP_NOT_GROUNDED' || code === 'JUMP_COOLDOWN') {
    return true;
  }
  if (code === 'RATE_LIMITED') {
    return /跳跃/.test(String(payload?.message ?? ''));
  }
  const self = state.players.get(state.selfId);
  return code === 'PLAYER_DEAD' && self?.jumpPrediction?.pendingSeq !== null;
}

function handleJumpRejectionError(payload) {
  const self = state.players.get(state.selfId);
  if (!self) return;
  rollbackSelfJumpPrediction(self, performance.now());
  refreshActionBarState();
  showToast(jumpRejectionMessage(payload));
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
    const z = finiteNumberOrNull(actor.z);
    if (z !== null) actor.rz = z;
    else delete actor.rz;
    actor.motionVelocity = { x: 0, y: 0, z: 0 };
    return;
  }
  const renderAt = timestamp - Math.max(
    ACTOR_INTERPOLATION_DELAY_MS,
    state.snapshotIntervalMs * 1.2,
  );
  const sampled = sampleActorMotion(samples, renderAt);
  actor.rx = sampled.x;
  actor.ry = sampled.y;
  if (sampled.z !== null) actor.rz = sampled.z;
  else {
    const z = finiteNumberOrNull(actor.z);
    if (z !== null) actor.rz = z;
    else delete actor.rz;
  }
  actor.motionVelocity = {
    x: sampled.vx,
    y: sampled.vy,
    z: sampled.vz,
  };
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
      const code = errorBody?.error?.code;
      throw new Error(
        TERRAIN_PATCH_ERROR_MESSAGES.get(code)
          || '区域场景载入失败，请稍后重试',
      );
    }
    onProgress?.();
    return response.arrayBuffer();
  };
}

async function startGameSession(payload) {
  state.sessionGeneration += 1;
  const sessionGeneration = state.sessionGeneration;
  classicTitleController.cancel(
    resolveZoneTitleTransitionCancelReason(payload),
  );
  const zoneEntryMode = state.pendingZoneEntryMode === 'travel'
    ? 'travel'
    : 'initial';
  state.pendingZoneEntryMode = null;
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
  const initialPlayer = payload.player && typeof payload.player === 'object'
    ? payload.player
    : {};
  const initialPlayerProjection = reconcileAuthoritativePlayer({}, initialPlayer);
  state.playerInfo = {
    ...initialPlayer,
    ...initialPlayerProjection.fields,
  };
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
  state.jumpRules = normalizeJumpRules(payload.movementRules?.jump ?? {});
  state.serverTick = finiteNumberOrNull(payload.tick);
  state.lastWorldSnapshotTick = null;
  if (payload.world?.id) state.selectedWorldId = String(payload.world.id);
  state.travel = payload.travel ?? null;
  state.gameplayRules = payload.gameplayRules
    ?? state.characterOptions?.gameplayRules
    ?? state.gameplayRules;
  state.attackReadyAt = 0;
  resetSkillCooldownState();
  if (Object.hasOwn(initialPlayer, 'skillCooldowns')) {
    reconcileAuthoritativeCooldowns(initialPlayer.skillCooldowns, {
      now: Date.now(),
      markPending: false,
    });
  }
  state.autoApproach = null;
  state.travelReadyAt = 0;
  state.travelPendingId = null;
  state.nearbyPortalId = null;
  state.pendingLearnSkillId = null;
  state.pendingCombat = null;
  state.inventoryCache = null;
  state.inventoryLoadPromise = null;
  state.inventoryLoadKey = '';
  state.inventoryLoadSeq += 1;
  state.inventoryLoadError = null;
  state.inventoryMutationSeq += 1;
  state.inventoryUsePending = false;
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
  const zonePlaceName = resolveZonePlaceName(payload.world, payload.travel);
  const reconnectDead = payload.player?.dead === true;
  if (self && state.playerInfo) {
    for (const field of [
      'hp',
      'maxHp',
      'mp',
      'maxMp',
      'sp',
      'maxSp',
      'level',
      'xp',
      'xpRequired',
      'xpPercent',
      'skillXp',
      'skillXpPortion',
      'skillLevel',
      'skillXpInLevel',
      'skillXpRequired',
      'skillXpPercent',
    ]) {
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
  $('#zoneMapTitle').textContent = zonePlaceName;
  $('#hudZoneMeta').textContent = payload.world.playerTagline || '探索区域';
  const starterNode = payload.travel?.node?.starterVillage
    ? payload.travel.node
    : null;
  $('#objectiveWorld').textContent = starterNode
    ? `${starterNode.countryName} · ${starterNode.villageName}`
    : `探索 ${payload.world.name}`;
  $('#objectiveText').textContent = self
    ? `当前坐标 ${Math.round(self.x)}, ${Math.round(self.y)} · 走入区域通道自动换图或打开地图规划路线`
    : '查看周围环境';
  $('#chatMessages').replaceChildren();
  renderActionBar();
  refreshActionBarState();
  state.lastZoneMapAt = 0;
  initializeZoneMap(payload.world, payload.travel);

  $('#gameLoading').hidden = false;
  $('#gameError').hidden = true;
  $('#loadingTitle').textContent = `正在进入 ${payload.world.name}`;
  $('#loadingDetail').textContent = payload.world.terrain
    ? '正在铺设地形、道路与周围景物…'
    : payload.world.interiorScene
      ? '正在铺设室内场景、材质与陈设…'
      : '正在准备区域场景…';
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
            `正在铺设地形 ${state.initialPatchCount} / ${state.initialPatchTarget}`;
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
    announceZoneEntry(payload, { mode: zoneEntryMode });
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
      classicTitleController.cancel('session-transition');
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
  $('#gameErrorText').textContent = error?.message || '世界场景载入失败';
}

function applyWorldSnapshot(payload) {
  const receivedAt = performance.now();
  const serverTick = finiteNumberOrNull(payload.tick);
  if (
    serverTick !== null
    && state.lastWorldSnapshotTick !== null
    && serverTick <= state.lastWorldSnapshotTick
  ) {
    return;
  }
  if (serverTick !== null) state.lastWorldSnapshotTick = serverTick;
  if (serverTick !== null) state.serverTick = serverTick;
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
        reconcileSelfPrediction(existing, incoming, receivedAt, {
          tick: serverTick,
        });
      }
      Object.assign(existing, incoming);
      if (existing.prediction && existing.visual) {
        existing.rx = existing.visual.x;
        existing.ry = existing.visual.y;
      }
      if (sameActorId(incoming.id, state.selfId)) {
        syncSelfJumpRenderState(existing);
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
  const maxHp = Math.max(1, finiteNumberOrNull(self.maxHp) ?? 1);
  const hp = Math.max(0, Math.min(maxHp, finiteNumberOrNull(self.hp) ?? 0));
  const maxMp = Math.max(0, finiteNumberOrNull(self.maxMp) ?? 0);
  const mp = Math.max(0, Math.min(maxMp, finiteNumberOrNull(self.mp) ?? 0));
  const maxSp = Math.max(0, finiteNumberOrNull(self.maxSp) ?? 0);
  const sp = Math.max(0, Math.min(maxSp, finiteNumberOrNull(self.sp) ?? 0));
  $('#hudHpFill').style.width = `${(hp / maxHp) * 100}%`;
  $('#hudHpText').textContent = `HP ${Math.round(hp)} / ${Math.round(maxHp)}`;
  $('#hudMpText').textContent =
    `MP ${Math.round(mp)} / ${Math.round(maxMp)}`;
  $('#hudSpText').textContent =
    `SP ${Math.round(sp)} / ${Math.round(maxSp)}`;
  const experience = experienceSnapshot({
    ...self,
    ...state.playerInfo,
  });
  $('#hudXpFill').style.width = `${experience.xpPercent}%`;
  $('#hudXpText').textContent = experience.xpRequired
    ? `EXP ${experience.xp} / ${experience.xpRequired}`
    : `EXP MAX · ${experience.xp}`;
  $('#hudSkillXpFill').style.width = `${experience.skillXpPercent}%`;
  $('#hudSkillXpText').textContent = experience.skillXpRequired
    ? `技能 Lv.${experience.skillLevel} · ${experience.skillXpInLevel} / ${experience.skillXpRequired}`
    : `技能 EXP ${experience.skillXp}`;
  $('#hudCoords').textContent = `${Math.round(self.rx)}, ${Math.round(self.ry)}`;
  $('#hudOnline').textContent = `${state.players.size} 人在线`;
  $('#hudLevel').textContent = `Lv.${state.playerInfo?.level ?? self.level ?? 1}`;
  $('#hudSkillPoints').textContent =
    `技能 ${state.playerInfo?.skillPoints ?? self.skillPoints ?? 0}`;
  const objectivePrefix = state.travel?.node?.starterVillage
    ? `${state.travel.node.countryName}·${state.travel.node.villageName}`
    : state.world?.name || '探索';
  $('#objectiveText').textContent =
    `${objectivePrefix} · ${Math.round(self.rx)}, ${Math.round(self.ry)} · 走入区域通道自动换图 · Tab 选敌 · 1 攻击 · Space 跳跃 · F 交互`;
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
    && !hasOpenPanels()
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
  $('#portalPromptSource').textContent = '区域通道';
  $('#portalPromptName').textContent = `前往 ${nearby.destinationName}`;
  $('#portalPromptMeta').textContent = [
    ...(nearby.routeTicketRequired
      ? [`需票券 ${nearby.routeTicket.item?.localizedName ?? nearby.routeTicket.needItemId}`]
      : []),
    `距离通道 ${Math.round(nearby.distance)} 格`,
    '走入后自动前往',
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
    const metaText = '传送至相邻区域';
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
  const intervalMs = window.__gayaxCaptureCamera === true ? 50 : 500;
  if (timestamp - state.lastAssetDiagnosticsAt < intervalMs) return;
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
      modelHeightClientUnits: model.modelHeightClientUnits ?? null,
      modelHeightWorldUnits: model.modelHeightWorldUnits ?? null,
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
        assetZoneId: model.assetZoneId,
        logicalZoneId: model.logicalZoneId,
        logicalZoneIds: model.logicalZoneIds,
        aliasIdentity: model.aliasIdentity,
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
    renderSurface: assets.renderSurface ?? null,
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
      visualX: self.visual?.x ?? self.rx,
      visualY: self.visual?.y ?? self.ry,
      visualVx: self.visual?.vx ?? 0,
      visualVy: self.visual?.vy ?? 0,
      visualLag: self.visual?.lagDistance ?? 0,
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
      terrainSupport: compactTerrainSupport(
        self.terrainSupport ?? self.prediction?.supportState,
      ),
      terrainSupportAuthority: baseOnlyCode2TerrainAuthorityCapability(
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
      visualX: selfActor.visual?.x ?? selfActor.rx,
      visualY: selfActor.visual?.y ?? selfActor.ry,
      visualVx: selfActor.visual?.vx ?? 0,
      visualVy: selfActor.visual?.vy ?? 0,
      visualLag: selfActor.visual?.lagDistance ?? 0,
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
      terrainSupport: compactTerrainSupport(
        selfActor.terrainSupport ?? selfActor.prediction?.supportState,
      ),
      terrainSupportAuthority: baseOnlyCode2TerrainAuthorityCapability(
        state.world?.terrainCollision,
      ),
      z: finiteNumberOrNull(selfActor.z),
      rz: finiteNumberOrNull(selfActor.rz),
      vz: finiteNumberOrNull(selfActor.vz),
      grounded: selfActor.grounded !== false,
      jumpSeq: selfActor.jumpSeq ?? 0,
      jumpPrediction: selfActor.jumpPrediction
        ? {
          z: selfActor.jumpPrediction.z,
          vz: selfActor.jumpPrediction.vz,
          grounded: selfActor.jumpPrediction.grounded,
          visualZ: selfActor.jumpPrediction.visualZ,
          visualOffset: selfActor.jumpPrediction.visualOffset,
          source: selfActor.jumpPrediction.source,
          pendingSeq: selfActor.jumpPrediction.pendingSeq,
          confirmedSeq: selfActor.jumpPrediction.confirmedSeq,
          authoritySeq: selfActor.jumpPrediction.authoritySeq,
          ackLatencyMs: selfActor.jumpPrediction.ackLatencyMs,
        }
        : null,
    } : null;
    state.renderer.setActors(actorSnapshot());
    const renderStartedAt = performance.now();
    state.renderer.render(timestamp);
    if (window.__gayaxCaptureCamera === true) {
      gameCanvas.__gayaxCameraState = state.renderer.getCamera?.() ?? null;
    }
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
    if (timestamp - state.lastZoneMapAt > 80) {
      state.lastZoneMapAt = timestamp;
      drawZoneMap();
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

function announceZoneEntry(payload, { mode = 'initial' } = {}) {
  const legacyAnnouncement = resolveZoneEntryAnnouncement(payload, {
    mode,
    previousKey: state.lastZoneAnnouncementKey,
  });
  if (legacyAnnouncement.duplicate) return legacyAnnouncement;
  state.lastZoneAnnouncementKey = legacyAnnouncement.key;

  const authority = payload.zoneAnnouncementAuthority ?? null;
  if (!authority) {
    if (!legacyAnnouncement.shouldAnnounce) return legacyAnnouncement;
    classicTitleController.cancel('session-transition');
    classicTitleController.play(legacyAnnouncement.placeName);
    const liveRegion = $('#zoneAnnouncement');
    if (liveRegion) {
      liveRegion.dataset.zoneId = legacyAnnouncement.worldId;
      liveRegion.dataset.mode = mode;
      liveRegion.textContent = legacyAnnouncement.text;
      liveRegion.classList.add('is-visible');
    }
    clearTimeout(state.zoneAnnouncementTimer);
    state.zoneAnnouncementTimer = window.setTimeout(() => {
      liveRegion?.classList.remove('is-visible');
    }, ZONE_ENTRY_ANNOUNCEMENT_MS);
    appendChatMessage(
      { system: true, text: legacyAnnouncement.text },
      true,
      { announce: false },
    );
    return legacyAnnouncement;
  }

  const self = payload.self
    ?? state.players.get(payload.selfId)
    ?? payload.players?.find((player) => (
      sameActorId(player.id, payload.selfId)
    ))
    ?? null;
  const resolution = resolveZoneRefresh(
    state.zoneAnnouncementState,
    authority,
    {
      zoneId: payload.world?.id ?? authority.currentZone?.id ?? null,
      x: self?.x,
      y: self?.y,
      acp: authority.source?.acp ?? 936,
    },
  );
  state.zoneAnnouncementState = resolution.state;
  const liveRegion = $('#zoneAnnouncement');
  if (liveRegion) {
    liveRegion.dataset.zoneId = String(
      authority.currentZone?.id
      ?? authority.currentZoneId
      ?? legacyAnnouncement.worldId,
    );
    liveRegion.dataset.mode = mode;
    liveRegion.dataset.zoneAnnouncementBranch = resolution.branch ?? '';
    liveRegion.dataset.zoneAnnouncementChanged = String(
      Boolean(resolution.changed),
    );
    liveRegion.dataset.zoneAnnouncementSuppressed = String(
      !resolution.shouldAnnounce,
    );
    liveRegion.dataset.zoneAnnouncementName = resolution.name ?? '';
  }
  clearTimeout(state.zoneAnnouncementTimer);
  state.zoneAnnouncementTimer = null;
  if (!resolution.shouldAnnounce) {
    classicTitleController.cancel('zone-suppressed');
    if (liveRegion) {
      liveRegion.textContent = '';
      liveRegion.classList.remove('is-visible');
    }
    return resolution;
  }
  classicTitleController.cancel('session-transition');
  classicTitleController.play(resolution.name);
  if (liveRegion) {
    liveRegion.textContent = resolution.text;
    liveRegion.classList.add('is-visible');
  }
  state.zoneAnnouncementTimer = window.setTimeout(() => {
    liveRegion?.classList.remove('is-visible');
  }, ZONE_ENTRY_ANNOUNCEMENT_MS);
  appendChatMessage(
    { system: true, text: resolution.text },
    true,
    { announce: false },
  );
  return resolution;
}

function resolveZoneTitleTransitionCancelReason(payload) {
  const authority = payload.zoneAnnouncementAuthority ?? null;
  if (!authority) return 'session-transition';
  const self = payload.self
    ?? state.players.get(payload.selfId)
    ?? payload.players?.find((player) => (
      sameActorId(player.id, payload.selfId)
    ))
    ?? null;
  const resolution = resolveZoneRefresh(
    state.zoneAnnouncementState,
    authority,
    {
      zoneId: payload.world?.id ?? authority.currentZone?.id ?? null,
      x: self?.x,
      y: self?.y,
      acp: authority.source?.acp ?? 936,
    },
  );
  return resolution.shouldAnnounce ? 'session-transition' : 'zone-suppressed';
}

function appendChatMessage(message, system, options = {}) {
  const container = $('#chatMessages');
  const line = document.createElement('div');
  line.className = 'chat-line';
  if (system || message.system) {
    line.classList.add('is-system');
    line.textContent = message.text;
    if (options.announce === false) {
      line.setAttribute('aria-hidden', 'true');
    }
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
  if (state.chatComposing) return;
  const input = $('#chatInput');
  const text = input.value.trim();
  if (!text || !state.gameActive || state.dead) return;
  if (sendEnvelope('chat.send', { text })) {
    input.value = '';
    input.blur();
  }
});

$('#chatInput').addEventListener('compositionstart', () => {
  state.chatComposing = true;
});
$('#chatInput').addEventListener('compositionend', () => {
  state.chatComposing = false;
});
$('#chatInput').addEventListener('blur', () => {
  state.chatComposing = false;
});
$('#chatInput').addEventListener('focus', clearMovement);
$('#chatToggle').addEventListener('click', () => {
  $('#chatInput').focus();
});

function isTypingTarget(target) {
  return isTypingKeyboardTarget(target);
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

function sendJumpInput() {
  if (
    !state.gameActive
    || state.menuOpen
    || state.dead
    || state.npcDialog
    || state.npcDialogPending
  ) {
    return false;
  }
  const self = state.players.get(state.selfId);
  const at = predictionClockTimestamp();
  if (self) {
    if (!self.jumpPrediction) resetSelfJumpPrediction(self, at);
    if (!canStartJumpPrediction(self.jumpPrediction, at)) return false;
  }
  const seq = state.jumpSeq + 1;
  if (!sendEnvelope('input.jump', { seq })) return false;
  state.jumpSeq = seq;
  if (self) {
    const groundZ = jumpGroundForActor(self);
    const groundSupport = self.jumpGroundProvenance;
    const started = beginJumpPrediction(self.jumpPrediction, {
      seq,
      timestamp: at,
      z: finiteNumberOrNull(self.jumpPrediction.z) ?? groundZ,
      groundZ,
      groundSupport,
      rules: state.jumpRules,
    });
    if (started) syncSelfJumpRenderState(self);
  }
  return true;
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

function cycleHostileTarget() {
  if (!state.gameActive || !state.gameReady || state.dead) return;
  const self = state.players.get(state.selfId);
  const candidates = Array.from(state.mobs.values())
    .filter((mob) => (
      mob
      && !mob.dead
      && !state.dyingMobs.has(mob.id)
      && !mob.hasNpcRoles
      && Number.isFinite(Number(mob.x))
      && Number.isFinite(Number(mob.y))
    ))
    .sort((left, right) => {
      const leftDistance = self
        ? Math.hypot(Number(left.x) - Number(self.x), Number(left.y) - Number(self.y))
        : 0;
      const rightDistance = self
        ? Math.hypot(Number(right.x) - Number(self.x), Number(right.y) - Number(self.y))
        : 0;
      return leftDistance - rightDistance
        || String(left.id).localeCompare(String(right.id));
    });
  if (candidates.length === 0) {
    showToast('附近没有可选择的敌对目标');
    return;
  }
  const selectedId = String(state.selectedTarget?.id ?? '');
  const currentIndex = candidates.findIndex(
    (mob) => String(mob.id) === selectedId,
  );
  const next = candidates[(currentIndex + 1) % candidates.length];
  selectActorTarget(next);
  showToast(`已选择 ${next.name || '未知目标'}`);
}

function handleInteractShortcut() {
  if (!state.gameActive || !state.gameReady || state.dead || state.npcDialog) return;
  const portal = worldPortals().find(
    (entry) => entry.id === state.nearbyPortalId,
  );
  if (portal) {
    requestTravel(portal.destinationZoneId);
    return;
  }
  if (state.selectedTarget?.hasNpcRoles && state.selectedTarget.entityKind === 'mob') {
    interactWithSelectedTarget();
    return;
  }
  showToast('附近没有可交互目标');
}

function activateHotbarSlot(slot) {
  const button = document.querySelector(
    `#actionSlots .action-slot[data-slot="${slot}"]`,
  );
  if (!button || button.dataset.actionKind === 'empty') return;
  if (button.dataset.actionKind === 'basic') {
    performBasicAttack();
    return;
  }
  const skillId = Number(button.dataset.skillId);
  if (Number.isSafeInteger(skillId) && skillId > 0) performSkill(skillId);
}

window.addEventListener('keydown', (event) => {
  if (state.chatComposing || isComposingKeyboardEvent(event)) return;
  if (state.dead) {
    if (event.code === 'Escape') event.preventDefault();
    return;
  }
  if (event.code === 'Escape') {
    if (state.npcDialog) closeNpcDialog();
    else if (state.menuOpen) closeGameMenu();
    else if (!closeTopPanel()) {
      if (document.activeElement === $('#chatInput')) $('#chatInput').blur();
      else if (state.gameActive) openGameMenu();
    }
    return;
  }
  if (state.npcDialog) {
    if (event.key === 'Tab') trapNpcDialogFocus(event);
    return;
  }
  const command = resolveKeyboardCommand(event, {
    typingTarget: isTypingTarget(event.target),
    modalOpen: state.menuOpen,
    composing: state.chatComposing,
    interactiveTarget: isInteractiveKeyboardTarget(event.target),
  });
  if (!command || !state.gameActive) return;
  if (event.repeat && !command.allowRepeat) {
    event.preventDefault();
    return;
  }
  if (command.type === 'movement') {
    event.preventDefault();
    state.autoApproach = null;
    state.keys.add(event.code);
    syncMovementInput();
    return;
  }
  if (command.type === 'toggle-panel') {
    event.preventDefault();
    togglePanel(command.panel);
    return;
  }
  if (command.type === 'hotbar-slot') {
    event.preventDefault();
    activateHotbarSlot(command.slot);
    return;
  }
  if (command.type === 'jump') {
    event.preventDefault();
    sendJumpInput();
    return;
  }
  if (command.type === 'interact') {
    event.preventDefault();
    handleInteractShortcut();
    return;
  }
  if (command.type === 'next-target') {
    event.preventDefault();
    cycleHostileTarget();
    return;
  }
  if (command.type === 'focus-chat') {
    event.preventDefault();
    $('#chatInput').focus();
  }
});

window.addEventListener('keyup', (event) => {
  if (state.chatComposing || isComposingKeyboardEvent(event)) return;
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
  return state.skillNames.get(Number(skillId)) || '未知技能';
}

function skillActionDetailFor(presentation) {
  return presentation.actionDetailLabel
    || presentation.detailLabel
    || '该技能暂时无法施放';
}

function skillAvailabilityFor(
  skillId,
  presentation,
  now = Date.now(),
  selectedTarget = state.selectedTarget,
) {
  const cooldown = currentSkillCooldown(skillId, now);
  return resolveSkillAvailability({
    skillId,
    presentation,
    effect: presentation.effect,
    player: state.playerInfo,
    selectedTarget,
    selfId: state.selfId,
    cooldownReadyAt: cooldown.readyAt,
    now,
    dead: state.dead,
  });
}

function pendingCombatRejectionMessage(reason) {
  if (reason === 'same-skill-in-flight') return '该技能正在施放中';
  if (reason === 'same-action-in-flight') return '该动作正在结算中';
  return '当前动作尚未结算，请稍后再试';
}

function createActionButton({
  kind,
  slot,
  glyph,
  label,
  skillId = null,
  iconId = null,
  title = '',
}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action-slot';
  button.classList.toggle('is-basic', kind === 'basic');
  button.dataset.actionKind = kind;
  button.dataset.slot = String(slot);
  button.dataset.shortcut = hotbarKeyLabel(slot);
  if (skillId !== null) button.dataset.skillId = String(skillId);
  button.title = title || label;
  button.dataset.baseLabel = `${title || label} · 槽位 ${slot + 1}`;
  button.setAttribute('aria-keyshortcuts', hotbarKeyLabel(slot));
  button.setAttribute('aria-label', button.dataset.baseLabel);
  const key = document.createElement('kbd');
  key.textContent = hotbarKeyLabel(slot);
  const icon = document.createElement('span');
  icon.className = 'slot-glyph';
  if (resolveGameIcon(iconId)) {
    icon.classList.add('has-ui-icon');
    icon.append(createGameIconElement(iconId, { label }));
  } else {
    icon.textContent = glyph;
  }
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

function createEmptyActionSlot(slot) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action-slot is-empty';
  button.disabled = true;
  button.dataset.actionKind = 'empty';
  button.dataset.slot = String(slot);
  button.dataset.shortcut = hotbarKeyLabel(slot);
  button.title = `快捷栏槽 ${slot + 1} · 尚未指派技能`;
  button.setAttribute('aria-label', `快捷栏槽 ${slot + 1}，空槽，快捷键 ${hotbarKeyLabel(slot)}`);
  const key = document.createElement('kbd');
  key.textContent = hotbarKeyLabel(slot);
  const icon = document.createElement('span');
  icon.className = 'slot-glyph';
  icon.textContent = '·';
  const name = document.createElement('span');
  name.className = 'slot-label';
  name.textContent = '空槽';
  button.append(key, icon, name);
  return button;
}

function renderActionBar() {
  const container = $('#actionSlots');
  if (!container) return;
  container.replaceChildren();
  container.append(createActionButton({
    kind: 'basic',
    slot: 0,
    glyph: '刃',
    label: '普通攻击',
    title: '对当前敌对目标发动普通攻击（快捷键 1）',
  }));
  const learned = selectActionBarSkills(state.playerInfo?.learnedSkills, {
    runtimeCatalog: state.gameplayRules?.skillRuntime ?? {},
    effects: state.gameplayRules?.skillEffects ?? {},
    limit: 9,
  });
  for (let slot = 1; slot < 10; slot += 1) {
    const entry = learned[slot - 1];
    if (!entry) {
      container.append(createEmptyActionSlot(slot));
      continue;
    }
    const { presentation } = entry;
    const name = skillDisplayName(entry.skillId);
    container.append(createActionButton({
      kind: 'skill',
      slot,
      glyph: presentation.glyph,
      label: name,
      skillId: entry.skillId,
      iconId: skillIconIdFor(entry.skillId),
      title:
        `${name} Lv.${entry.level} · ${presentation.statusLabel} · ${skillActionDetailFor(presentation)} · 槽 ${slot + 1}`,
    }));
  }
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
    if (kind === 'empty') continue;
    const cooldownText = button.querySelector('.slot-cooldown-text');
    const mask = button.querySelector('.slot-cooldown');
    if (kind === 'basic') {
      const total = Math.max(300, Number(state.playerInfo?.combatStats?.cooldownMs ?? 800));
      const remaining = Math.max(0, state.attackReadyAt - now);
      const target = state.selectedTarget;
      const unavailable = !target
        || target.id === state.selfId
        || target.entityKind !== 'mob'
        || target.dead === true;
      button.disabled = state.dead || remaining > 0;
      button.classList.toggle('is-cooling', remaining > 0);
      button.classList.toggle('is-unavailable', unavailable);
      if (mask) mask.style.height = `${Math.min(100, (remaining / total) * 100)}%`;
      if (cooldownText) {
        cooldownText.textContent = remaining > 0
          ? `${(remaining / 1000).toFixed(1)}s`
          : '';
      }
      const status = remaining > 0
        ? `冷却中 ${(remaining / 1000).toFixed(1)} 秒`
        : state.dead
          ? '已倒下'
          : unavailable
            ? '需目标'
            : '可发动';
      button.setAttribute(
        'aria-label',
        `${button.dataset.baseLabel || '普通攻击'}，${status}`,
      );
      continue;
    }
    const skillId = Number(button.dataset.skillId);
    const presentation = skillPresentationFor(skillId);
    if (!presentation.castable) {
      button.disabled = true;
      button.classList.add('is-unavailable');
      if (cooldownText) cooldownText.textContent = '不可施放';
      button.setAttribute(
        'aria-label',
        `${button.dataset.baseLabel || '技能'}，不可施放`,
      );
      continue;
    }
    const availability = skillAvailabilityFor(skillId, presentation, now);
    const total = availability.totalCooldownMs;
    const remaining = availability.remainingMs;
    const unavailable = !availability.available;
    button.disabled = state.dead || remaining > 0;
    button.classList.toggle('is-cooling', remaining > 0);
    button.classList.toggle('is-unavailable', unavailable);
    if (mask) mask.style.height = `${Math.min(100, (remaining / total) * 100)}%`;
    if (cooldownText) {
      cooldownText.textContent = remaining > 0
        ? `${(remaining / 1000).toFixed(1)}s`
        : unavailable
          ? availability.label
          : '';
    }
    const status = remaining > 0
      ? `冷却中 ${(remaining / 1000).toFixed(1)} 秒`
      : availability.label;
    button.setAttribute(
      'aria-label',
      `${button.dataset.baseLabel || skillDisplayName(skillId)}，${status}`,
    );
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
  if (target.dead === true) {
    showToast('攻击目标已不存在');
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
  const pendingResult = beginPendingCombat(state.pendingCombat, {
    type: 'basic',
    targetId: target.id,
    range: basicAttackRange(),
  }, { now });
  if (!pendingResult.ok) {
    showToast(pendingCombatRejectionMessage(pendingResult.reason));
    refreshActionBarState();
    return;
  }
  if (!sendEnvelope('combat.attack', { targetId: target.id })) {
    showToast('世界连接尚未就绪');
    return;
  }
  const cooldown = Math.max(300, Number(state.playerInfo?.combatStats?.cooldownMs ?? 800));
  state.attackReadyAt = now + cooldown;
  state.pendingCombat = pendingResult.pending;
  refreshActionBarState();
}

function performSkill(skillId) {
  if (!state.gameActive || !state.gameReady || state.npcDialog) return;
  if (state.dead) return;
  const presentation = skillPresentationFor(skillId);
  if (!presentation.castable) {
    showToast(presentation.detailLabel || '该技能暂时无法施放');
    return;
  }
  const now = Date.now();
  const availability = skillAvailabilityFor(skillId, presentation, now);
  if (!availability.available) {
    showToast(
      availability.reason === 'cooldown'
        ? `${skillDisplayName(skillId)} 尚在冷却`
        : availability.message,
    );
    return;
  }
  const effect = presentation.effect;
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
  const effect = presentation.effect;
  const target = targetId === null ? null : resolveActor(targetId);
  const availability = skillAvailabilityFor(
    skillId,
    presentation,
    now,
    target,
  );
  if (!availability.available) {
    if (availability.reason === 'target-required') {
      showToast('技能目标已不存在');
    } else {
      showToast(availability.message);
    }
    return;
  }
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
  const pendingResult = beginPendingCombat(state.pendingCombat, {
    type: 'skill',
    skillId,
    targetId: target?.id ?? null,
    range: Number(effect.range) > 0 ? Number(effect.range) : 110,
  }, { now });
  if (!pendingResult.ok) {
    showToast(pendingCombatRejectionMessage(pendingResult.reason));
    refreshActionBarState();
    return;
  }
  if (!sendEnvelope('combat.skill', payload)) {
    showToast('世界连接尚未就绪');
    return;
  }
  state.pendingCombat = pendingResult.pending;
  const optimistic = beginOptimisticSkillCooldown(state.cooldownState, {
    skillId,
    effect,
    now,
  });
  if (optimistic.applied) state.cooldownState = optimistic.state;
  syncSkillReadyAt(now);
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
      ? target.hasNpcRoles ? '城镇 NPC' : '野外生物'
      : '世界目标';
  $('#targetName').textContent = target.name || '未知目标';
  const level = formatLevel(target.level);
  const detail = isPlayer
    ? `${level} · 玩家`
    : [
        level,
        target.hasNpcRoles ? '城镇 NPC' : null,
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
        ? '可交互 · 城镇 NPC 不可攻击'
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
      : actor.name || (kind === 'player' ? '未知冒险者' : '未知目标');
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

const ZONE_MAP_PADDING = 7;

function updateZoneMapSourceStatus() {
  const zoneMap = state.zoneMap;
  if (!zoneMap) return;
  if (zoneMap.showingRegion) return;
  const failedLayer = Array.from(zoneMap.images.values()).some(
    (entry) => entry.status === 'failed',
  );
  const failedFallback = zoneMap.plan.hasTerrainFallback
    && zoneMap.fallbackStatus === 'failed';
  const failureSuffix = failedLayer || failedFallback
    ? ' · 部分地图细节未能载入'
    : '';
  const source = $('#zoneMapSource');
  if (source) source.textContent = `${zoneMap.plan.label}${failureSuffix}`;
  const canvas = $('#zoneMapCanvas');
  if (canvas) {
    canvas.setAttribute(
      'aria-label',
      `${resolveZoneMapCanvasLabel({
        title: zoneMap.title,
        plan: zoneMap.plan,
      })}${failureSuffix}`,
    );
    canvas.dataset.mapCoverage = zoneMap.plan.coverageRatio.toFixed(3);
    canvas.dataset.baseMapLayers = String(zoneMap.plan.layers.length);
    canvas.dataset.terrainFallback = String(zoneMap.plan.hasTerrainFallback);
  }
}

function initializeZoneMap(world, travel) {
  state.zoneMapGeneration += 1;
  const generation = state.zoneMapGeneration;
  const plan = resolveZoneMapSource(world?.clientMap ?? null, world ?? {});
  const title = resolveZonePlaceName(world, travel);
  const zoneMap = {
    generation,
    worldId: String(world?.id ?? ''),
    title,
    plan,
    images: new Map(),
    fallbackImage: null,
    fallbackStatus: 'idle',
    assetRevision: 0,
    fallbackRevision: 0,
    baseCanvas: null,
    baseCacheKey: '',
    selfRotation: 0,
  };
  state.zoneMap = zoneMap;
  const hudCanvas = $('#zoneMapCanvas');
  if (hudCanvas) {
    for (const key of Object.keys(hudCanvas.dataset)) {
      if (key.startsWith('pointer')) delete hudCanvas.dataset[key];
    }
    delete hudCanvas.dataset.region;
    delete hudCanvas.dataset.mapKind;
    hudCanvas.dataset.zoneId = zoneMap.worldId;
    hudCanvas.dataset.zoneMapGeneration = String(generation);
  }
  const region = isRegionMapEligible(world);
  if (region) {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (state.zoneMap !== zoneMap) return;
      zoneMap.regionImage = image;
      zoneMap.region = region;
      updateZoneMapSourceStatus();
      drawZoneMap();
    };
    image.src = '/map-' + regionMaps.get(region)[1] + '.png';
  }
  const titleNode = $('#zoneMapTitle');
  if (titleNode) titleNode.textContent = title;
  updateZoneMapSourceStatus();
  if (isPanelOpen('world')) renderWorldDrawer();

  const terrainPreviewUrl = world?.terrain?.preview?.dataUrl;
  if (terrainPreviewUrl) {
    zoneMap.fallbackStatus = 'loading';
    const image = new Image();
    image.decoding = 'async';
    image.addEventListener('load', () => {
      if (state.zoneMapGeneration !== generation || state.zoneMap !== zoneMap) {
        return;
      }
      zoneMap.fallbackImage = image;
      zoneMap.fallbackStatus = 'loaded';
      zoneMap.fallbackRevision += 1;
      zoneMap.baseCacheKey = '';
      drawZoneMap();
    });
    image.addEventListener('error', () => {
      if (state.zoneMapGeneration !== generation || state.zoneMap !== zoneMap) {
        return;
      }
      zoneMap.fallbackStatus = 'failed';
      zoneMap.fallbackRevision += 1;
      zoneMap.baseCacheKey = '';
      updateZoneMapSourceStatus();
      drawZoneMap();
    });
    image.src = terrainPreviewUrl;
  } else {
    zoneMap.fallbackStatus = 'missing';
  }

  for (const layer of plan.layers) {
    if (zoneMap.images.has(layer.assetUrl)) continue;
    const entry = { image: null, status: 'loading' };
    zoneMap.images.set(layer.assetUrl, entry);
    const image = new Image();
    image.decoding = 'async';
    entry.image = image;
    image.addEventListener('load', () => {
      if (state.zoneMapGeneration !== generation || state.zoneMap !== zoneMap) {
        return;
      }
      entry.status = 'loaded';
      zoneMap.assetRevision += 1;
      zoneMap.baseCacheKey = '';
      updateZoneMapSourceStatus();
      drawZoneMap();
    });
    image.addEventListener('error', () => {
      if (state.zoneMapGeneration !== generation || state.zoneMap !== zoneMap) {
        return;
      }
      entry.status = 'failed';
      zoneMap.assetRevision += 1;
      zoneMap.baseCacheKey = '';
      updateZoneMapSourceStatus();
      drawZoneMap();
    });
    image.src = layer.assetUrl;
  }

  drawZoneMap();
}

function drawZoneMapFallbackPattern(ctx, bounds) {
  ctx.strokeStyle = 'rgba(236, 177, 102, 0.16)';
  ctx.lineWidth = 1;
  for (
    let offset = -bounds.height;
    offset <= bounds.width + bounds.height;
    offset += 11
  ) {
    ctx.beginPath();
    ctx.moveTo(bounds.x + offset, bounds.y + bounds.height);
    ctx.lineTo(bounds.x + offset + bounds.height, bounds.y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(152, 198, 180, 0.08)';
  for (let x = bounds.x; x <= bounds.x + bounds.width; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, bounds.y);
    ctx.lineTo(x, bounds.y + bounds.height);
    ctx.stroke();
  }
  for (let y = bounds.y; y <= bounds.y + bounds.height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(bounds.x, y);
    ctx.lineTo(bounds.x + bounds.width, y);
    ctx.stroke();
  }
}

function buildZoneMapBaseCanvas({
  width,
  height,
  worldWidth,
  worldHeight,
  layout,
  zoneMap,
}) {
  const buffer = document.createElement('canvas');
  buffer.width = width;
  buffer.height = height;
  const ctx = buffer.getContext('2d');
  if (!ctx) return buffer;
  ctx.fillStyle = '#07100d';
  ctx.fillRect(0, 0, width, height);
  const bounds = {
    x: layout.originX,
    y: layout.originY,
    width: layout.drawWidth,
    height: layout.drawHeight,
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.clip();
  const backdrop = ctx.createLinearGradient(
    bounds.x,
    bounds.y,
    bounds.x + bounds.width,
    bounds.y + bounds.height,
  );
  backdrop.addColorStop(0, '#21392f');
  backdrop.addColorStop(0.55, '#13261f');
  backdrop.addColorStop(1, '#09130f');
  ctx.fillStyle = backdrop;
  ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  if (zoneMap.fallbackImage && zoneMap.plan.hasTerrainFallback) {
    ctx.globalAlpha = 0.46;
    ctx.drawImage(
      zoneMap.fallbackImage,
      bounds.x,
      bounds.y,
      bounds.width,
      bounds.height,
    );
    ctx.globalAlpha = 1;
  }
  if (zoneMap.plan.hasTerrainFallback) {
    drawZoneMapFallbackPattern(ctx, bounds);
  }
  for (const layer of zoneMap.plan.layers) {
    const entry = zoneMap.images.get(layer.assetUrl);
    if (!entry || entry.status !== 'loaded' || !entry.image) continue;
    const rect = worldRectToZoneMapCanvasRect(layer.worldRect, {
      worldWidth,
      worldHeight,
      layout,
    });
    if (rect.width <= 0 || rect.height <= 0) continue;
    ctx.globalAlpha = 1;
    ctx.drawImage(entry.image, rect.x, rect.y, rect.width, rect.height);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(217, 179, 108, 0.72)';
  ctx.lineWidth = 1;
  ctx.strokeRect(
    bounds.x + 0.5,
    bounds.y + 0.5,
    Math.max(0, bounds.width - 1),
    Math.max(0, bounds.height - 1),
  );
  if (zoneMap.plan.hasTerrainFallback) {
    const label = zoneMap.plan.layers.length > 0
      ? '区域地图 · 部分为地形绘制'
      : '区域地形图';
    ctx.font = '600 9px "Microsoft YaHei", "Noto Sans SC", sans-serif';
    const textWidth = Math.ceil(ctx.measureText(label).width);
    const chipX = bounds.x + 5;
    const chipY = bounds.y + bounds.height - 18;
    ctx.fillStyle = 'rgba(5, 13, 10, 0.82)';
    ctx.fillRect(chipX, chipY, textWidth + 10, 14);
    ctx.strokeStyle = 'rgba(236, 177, 102, 0.46)';
    ctx.strokeRect(chipX + 0.5, chipY + 0.5, textWidth + 9, 13);
    ctx.fillStyle = '#f0d19c';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, chipX + 5, chipY + 7.5);
  }
  return buffer;
}

function drawZoneMapPlayerArrow(ctx, point, arrow) {
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.44)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, arrow.isMoving ? 10.5 : 8.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(arrow.rotation);
  ctx.fillStyle = arrow.isMoving ? '#fff6dc' : '#ead39d';
  ctx.strokeStyle = '#161108';
  ctx.lineWidth = 1.8;
  if (arrow.isMoving) {
    ctx.shadowColor = 'rgba(255, 225, 150, 0.9)';
    ctx.shadowBlur = 8;
  }
  ctx.beginPath();
  ctx.moveTo(0, -10.5);
  ctx.lineTo(7.2, 6.5);
  ctx.lineTo(0, 3.2);
  ctx.lineTo(-7.2, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.restore();
}

function drawZoneMap() {
  const canvas = $('#zoneMapCanvas');
  const world = state.world;
  const zoneMap = state.zoneMap;
  if (!canvas || !world || !zoneMap) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = canvas.width;
  const height = canvas.height;
  const actor = state.players.get(state.selfId);
  const regionImage = zoneMap.regionImage;
  if (regionImage && actor) {
    const location = projectRegionPoint(zoneMap.region, world, actor, regionImage);
    if (location) {
      const layout = fitZoneMapLayout({
        canvasWidth: width,
        canvasHeight: height,
        worldWidth: regionImage.naturalWidth,
        worldHeight: regionImage.naturalHeight,
        padding: 0,
      });
      const arrow = resolveZoneMapArrow({
        dirX: actor.dirX,
        dirY: actor.dirY,
        fallbackRotation: zoneMap.selfRotation,
        moving: Boolean(actor.isMoving),
      });
      if (arrow.hasDirection) zoneMap.selfRotation = arrow.rotation;
      const point = {
        x: layout.originX + location.x * layout.scale,
        y: layout.originY + location.y * layout.scale,
      };
      ctx.fillStyle = '#100f0d';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(regionImage, layout.originX, layout.originY, layout.drawWidth, layout.drawHeight);
      drawZoneMapPlayerArrow(ctx, point, {
        ...arrow,
        rotation: arrow.rotation,
      });
      if (zoneMap.atlas?.isConnected) updateAtlasPointer(zoneMap.atlas, world, actor, arrow);
      if (!zoneMap.showingRegion) {
        zoneMap.showingRegion = true;
        canvas.dataset.region = zoneMap.region;
        const name = regionMaps.get(zoneMap.region)[0];
        $('#zoneMapSource').textContent = name;
        canvas.setAttribute('aria-label', name + '全图，' + zoneMap.title);
      }
      Object.assign(canvas.dataset, {
        mapKind: 'regional-map', zoneId: zoneMap.worldId,
        zoneMapGeneration: zoneMap.generation, pointerProjection: 'regional-image',
        pointerX: point.x, pointerY: point.y, pointerRotation: arrow.rotation,
        pointerWorldX: actor.rx ?? actor.x, pointerWorldY: actor.ry ?? actor.y,
        pointerState: arrow.isMoving ? 'moving' : 'idle',
        pointerRotationSource: arrow.hasDirection ? 'direction' : 'fallback',
        mapCoverage: '1.000', baseMapLayers: '1', terrainFallback: 'false',
      });
      return;
    }
  }
  if (canvas.dataset.region) {
    zoneMap.showingRegion = false;
    delete canvas.dataset.region;
    updateZoneMapSourceStatus();
  }
  const worldWidth = Math.max(
    1,
    finiteNumberOrNull(world.width)
      ?? finiteNumberOrNull(world.terrain?.mapWidth)
      ?? 1,
  );
  const worldHeight = Math.max(
    1,
    finiteNumberOrNull(world.height)
      ?? finiteNumberOrNull(world.terrain?.mapHeight)
      ?? 1,
  );
  const layout = fitZoneMapLayout({
    canvasWidth: width,
    canvasHeight: height,
    worldWidth,
    worldHeight,
    padding: ZONE_MAP_PADDING,
  });
  const cacheKey = [
    zoneMap.generation,
    zoneMap.assetRevision,
    zoneMap.fallbackRevision,
    width,
    height,
  ].join(':');
  if (!zoneMap.baseCanvas || zoneMap.baseCacheKey !== cacheKey) {
    zoneMap.baseCanvas = buildZoneMapBaseCanvas({
      width,
      height,
      worldWidth,
      worldHeight,
      layout,
      zoneMap,
    });
    zoneMap.baseCacheKey = cacheKey;
  }
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(zoneMap.baseCanvas, 0, 0);
  const pointFor = (x, y) => worldToZoneMapCanvasPoint(x, y, {
    worldWidth,
    worldHeight,
    layout,
  });
  const toMap = (actor) => pointFor(
    actor?.rx ?? actor?.x ?? 0,
    actor?.ry ?? actor?.y ?? 0,
  );

  for (const mob of state.mobs.values()) {
    const point = toMap(mob);
    ctx.fillStyle = mob.hasNpcRoles
      ? 'rgba(244, 197, 107, 0.9)'
      : 'rgba(230, 112, 86, 0.82)';
    ctx.beginPath();
    ctx.arc(point.x, point.y, mob.isChief ? 2.7 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const player of state.players.values()) {
    if (player.id === state.selfId) continue;
    const point = toMap(player);
    ctx.fillStyle = player.color || '#9fd8ff';
    ctx.strokeStyle = '#07100d';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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
      ? pointFor(
        (primaryBox.min.x + primaryBox.max.x) / 2,
        (primaryBox.min.y + primaryBox.max.y) / 2,
      )
      : pointFor(portal.x, portal.y);
    ctx.strokeStyle = 'rgba(109, 232, 239, 0.94)';
    ctx.fillStyle = 'rgba(109, 232, 239, 0.28)';
    ctx.lineWidth = active ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.arc(point.x, point.y, active ? 5 : 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (active) {
      for (const box of boxes) {
        const rect = worldRectToZoneMapCanvasRect({
          minX: box.min.x,
          minY: box.min.y,
          maxX: box.max.x,
          maxY: box.max.y,
        }, {
          worldWidth,
          worldHeight,
          layout,
        });
        ctx.strokeRect(
          rect.x,
          rect.y,
          Math.max(2, rect.width),
          Math.max(2, rect.height),
        );
      }
      ctx.fillStyle = '#fff4d6';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const self = state.players.get(state.selfId);
  if (self) {
    const arrow = resolveZoneMapArrow({
      dirX: self.dirX,
      dirY: self.dirY,
      fallbackRotation: zoneMap.selfRotation,
      moving: Boolean(self.isMoving),
    });
    if (arrow.hasDirection) zoneMap.selfRotation = arrow.rotation;
    const point = toMap(self);
    const telemetry = resolveZoneMapPointerTelemetry({
      zoneId: zoneMap.worldId,
      generation: zoneMap.generation,
      actor: self,
      point,
      arrow,
      fallbackRotation: zoneMap.selfRotation,
    });
    canvas.dataset.mapKind = telemetry.mapKind;
    canvas.dataset.zoneId = telemetry.zoneId;
    canvas.dataset.zoneMapGeneration = String(telemetry.generation);
    canvas.dataset.pointerProjection = telemetry.projectionKind;
    canvas.dataset.pointerX = String(telemetry.point.x);
    canvas.dataset.pointerY = String(telemetry.point.y);
    canvas.dataset.pointerWorldX = String(telemetry.world.x);
    canvas.dataset.pointerWorldY = String(telemetry.world.y);
    canvas.dataset.pointerRotation = String(telemetry.rotation);
    canvas.dataset.pointerState = telemetry.state;
    canvas.dataset.pointerRotationSource = telemetry.rotationSource;
    drawZoneMapPlayerArrow(ctx, point, arrow);
    const atlas = zoneMap.atlas;
    if (atlas?.isConnected) updateAtlasPointer(atlas, world, self, arrow);
  }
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
  const attachments = [
    ...(Array.isArray(self?.appearance?.weaponAttachments)
      ? self.appearance.weaponAttachments
      : []),
    ...(Array.isArray(self?.appearance?.attachments)
      ? self.appearance.attachments
      : []),
  ];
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
  const attachmentNames = attachments
    .map((entry) => entry?.itemName ?? entry?.sourceSlotName ?? entry?.targetBoneName)
    .filter((name) => typeof name === 'string' && name.trim())
    .map((name) => name.trim());
  return {
    attachmentCount: attachments.length,
    attachmentNames,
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
    equipmentHighlight: Number(renderStats.selfEquipmentHighlight) || 0,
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
      showToast('角色形象尚未就绪，暂时无法查看装备细节');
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
  statusParts.push(`${summary.readyAttachmentMeshes} 件装备外观已显示`);
  if (summary.attachmentNames.length > 0) {
    statusParts.push(`外观：${summary.attachmentNames.slice(0, 3).join('、')}`);
  }
  if (summary.loadingAttachments > 0) {
    statusParts.push(`${summary.loadingAttachments} 件外观加载中`);
  }
  if (summary.attachmentErrors > 0) {
    statusParts.push(`${summary.attachmentErrors} 件外观显示异常`);
  }
  appendTextElement(section, 'h3', '', '装备展示');
  appendTextElement(
    section,
    'p',
    'equipment-view-summary',
    `${statusParts.join(' · ')}。部分饰品可能不会改变角色外观。`,
  );
  const actions = document.createElement('div');
  actions.className = 'equipment-view-actions';
  const focusButton = document.createElement('button');
  focusButton.type = 'button';
  focusButton.className = 'drawer-button';
  focusButton.dataset.equipmentView = 'focus';
  focusButton.textContent = '查看装备细节';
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

function commitInventorySnapshot(items) {
  state.inventoryLoadSeq += 1;
  state.inventoryLoadingSeq += 1;
  state.inventoryLoadPromise = null;
  state.inventoryLoadKey = '';
  state.inventoryLoadError = null;
  state.inventoryCache = Array.isArray(items) ? items : [];
  return state.inventoryCache;
}

function createInventoryMutationToken() {
  return {
    sequence: ++state.inventoryMutationSeq,
    sessionKey: `${state.sessionGeneration}:${state.selfId}`,
  };
}

function isCurrentInventoryMutation(token) {
  return token.sequence === state.inventoryMutationSeq
    && token.sessionKey === `${state.sessionGeneration}:${state.selfId}`;
}

function ensureCharacterInventoryLoaded({ force = false } = {}) {
  const selfId = state.selfId;
  if (!selfId) return Promise.resolve(null);
  const key = `${state.sessionGeneration}:${selfId}`;
  if (!force && state.inventoryCache !== null) {
    return Promise.resolve(state.inventoryCache);
  }
  if (!force && state.inventoryLoadError) return Promise.resolve(null);
  if (state.inventoryLoadPromise && state.inventoryLoadKey === key) {
    return state.inventoryLoadPromise;
  }
  state.inventoryLoadError = null;
  const requestSeq = ++state.inventoryLoadSeq;
  const request = api(
    `/api/inventory?characterId=${encodeURIComponent(selfId)}`,
  )
    .then((result) => {
      if (
        `${state.sessionGeneration}:${state.selfId}` !== key
        || state.inventoryLoadSeq !== requestSeq
      ) {
        return null;
      }
      state.inventoryCache = Array.isArray(result?.items)
        ? result.items
        : [];
      return state.inventoryCache;
    })
    .catch((error) => {
      if (
        `${state.sessionGeneration}:${state.selfId}` === key
        && state.inventoryLoadSeq === requestSeq
      ) {
        state.inventoryLoadError = error?.message || '无法读取当前装备';
      }
      return null;
    })
    .finally(() => {
      if (state.inventoryLoadPromise === request) {
        state.inventoryLoadPromise = null;
        state.inventoryLoadKey = '';
      }
      if (
        `${state.sessionGeneration}:${state.selfId}` === key
        && state.inventoryLoadSeq === requestSeq
        && isPanelOpen('character')
      ) {
        renderCharacterDrawer();
      }
    });
  state.inventoryLoadKey = key;
  state.inventoryLoadPromise = request;
  return request;
}

function createCharacterEquipmentSection(items) {
  const section = document.createElement('section');
  section.className = 'drawer-section character-equipment-section';
  const equipped = (Array.isArray(items) ? items : [])
    .filter((entry) => entry?.equippedSlot)
    .sort((left, right) => {
      const leftIndex = equipmentSlotOrder.indexOf(left.equippedSlot);
      const rightIndex = equipmentSlotOrder.indexOf(right.equippedSlot);
      return (leftIndex < 0 ? equipmentSlotOrder.length : leftIndex)
        - (rightIndex < 0 ? equipmentSlotOrder.length : rightIndex);
    });
  const heading = document.createElement('div');
  heading.className = 'drawer-section-heading';
  appendTextElement(heading, 'h3', '', '当前装备');
  appendTextElement(
    heading,
    'span',
    'skill-point-badge equipment-count-badge',
    `${equipped.length} 件`,
  );
  section.append(heading);

  if (state.inventoryLoadError && items === null) {
    appendTextElement(
      section,
      'p',
      'drawer-empty',
      state.inventoryLoadError,
    );
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'drawer-button';
    retry.textContent = '重新读取装备';
    retry.addEventListener('click', () => {
      ensureCharacterInventoryLoaded({ force: true });
      renderCharacterDrawer();
    });
    section.append(retry);
    return section;
  }
  if (items === null) {
    appendTextElement(section, 'p', 'drawer-empty', '正在读取当前装备…');
    return section;
  }
  const equippedBySlot = new Map(
    equipped.map((entry) => [entry.equippedSlot, entry]),
  );
  const paperdollSlots = [...equipmentSlotOrder];
  for (const entry of equipped) {
    if (!paperdollSlots.includes(entry.equippedSlot)) {
      paperdollSlots.push(entry.equippedSlot);
    }
  }
  if (equipped.length === 0) {
    appendTextElement(section, 'p', 'rules-note', '当前未穿戴装备，可先查看各人体槽位。');
  }

  const paperdoll = document.createElement('div');
  paperdoll.className = 'paperdoll-grid';
  paperdoll.dataset.paperdollGrid = 'true';
  const axis = document.createElement('div');
  axis.className = 'paperdoll-axis';
  axis.setAttribute('aria-hidden', 'true');
  paperdoll.append(axis);

  const silhouette = document.createElement('div');
  silhouette.className = 'paperdoll-silhouette';
  silhouette.setAttribute('aria-hidden', 'true');
  for (const partClass of [
    'paperdoll-part is-head',
    'paperdoll-part is-torso',
    'paperdoll-part is-arms',
    'paperdoll-part is-weapons',
    'paperdoll-part is-legs',
  ]) {
    const part = document.createElement('span');
    part.className = partClass;
    silhouette.append(part);
  }
  paperdoll.append(silhouette);

  for (const slot of paperdollSlots) {
    const entry = equippedBySlot.get(slot);
    const slotLabel = equipmentSlotLabel(slot);
    if (entry) {
      const model = buildItemCardForEntry({
        context: ITEM_CARD_CONTEXTS.CHARACTER,
        entry,
        item: entry.item ?? {},
      });
      const tile = createGameItemCardTile(model, {
        className: 'equipment-slot-card paperdoll-slot',
        slotLabel,
        dataset: {
          equipmentSlot: slot,
          paperdollSlot: slot,
        },
      });
      const zone = equipmentSlotBodyZones[slot] || 'torso';
      const focusZone = () => {
        paperdoll.dataset.paperdollFocus = zone;
      };
      const clearZone = () => {
        if (paperdoll.dataset.paperdollFocus === zone) {
          delete paperdoll.dataset.paperdollFocus;
        }
      };
      tile.addEventListener('pointerenter', focusZone);
      tile.addEventListener('focus', focusZone);
      tile.addEventListener('pointerleave', clearZone);
      tile.addEventListener('blur', clearZone);
      paperdoll.append(tile);
    } else {
      const empty = document.createElement('div');
      empty.className = 'paperdoll-slot equipment-slot-empty';
      empty.dataset.equipmentSlot = slot;
      empty.dataset.paperdollSlot = slot;
      empty.dataset.slotLabel = slotLabel;
      empty.setAttribute('aria-label', `${slotLabel}，未装备`);
      const mark = document.createElement('span');
      mark.className = 'equipment-slot-empty-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = '·';
      const label = document.createElement('span');
      label.className = 'equipment-slot-empty-label';
      label.textContent = slotLabel;
      empty.append(mark, label);
      paperdoll.append(empty);
    }
  }
  section.append(paperdoll);
  return section;
}

function clampPercent(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : 0;
}

function experienceSnapshot(player = state.playerInfo) {
  return projectAuthoritativeExperience(player);
}

function createExperienceMeter({
  kind,
  label,
  valueText,
  percent,
}) {
  const row = document.createElement('div');
  row.className = 'experience-meter';
  row.dataset.experienceKind = kind;
  const head = document.createElement('div');
  head.className = 'experience-meter-head';
  appendTextElement(head, 'strong', '', label);
  appendTextElement(head, 'span', '', valueText);
  const track = document.createElement('div');
  track.className = 'experience-meter-track';
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-label', label);
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', '100');
  track.setAttribute('aria-valuenow', String(Math.round(percent)));
  const fill = document.createElement('i');
  fill.style.width = `${clampPercent(percent)}%`;
  track.append(fill);
  row.append(head, track);
  return row;
}

function createExperienceSection(player = state.playerInfo) {
  const experience = experienceSnapshot(player);
  const section = document.createElement('section');
  section.className = 'drawer-section experience-section';
  appendTextElement(section, 'h3', '', '成长经验');
  section.append(
    createExperienceMeter({
      kind: 'character',
      label: '人物 EXP',
      valueText: experience.xpRequired
        ? `${experience.xp} / ${experience.xpRequired}`
        : `${experience.xp} · 已满级`,
      percent: experience.xpPercent,
    }),
    createExperienceMeter({
      kind: 'skill',
      label: `技能 EXP · 修炼 Lv.${experience.skillLevel}`,
      valueText: experience.skillXpRequired
        ? `${experience.skillXpInLevel} / ${experience.skillXpRequired}（累计 ${experience.skillXp}）`
        : `累计 ${experience.skillXp}`,
      percent: experience.skillXpPercent,
    }),
  );
  appendTextElement(
    section,
    'p',
    'rules-note',
    '技能经验由角色共享，修炼等级随技能经验累积提升。',
  );
  return section;
}

function renderCharacterDrawer() {
  if (!isPanelOpen('character')) return;
  const reopenInventoryCardId = activePinnedInventoryCardId();
  closeItemCard('render-character');
  if (state.inventoryCache === null && !state.inventoryLoadError) {
    ensureCharacterInventoryLoaded();
  }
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
    ['人物 EXP', (() => {
      const experience = experienceSnapshot();
      return experience.xpRequired
        ? `${experience.xp} / ${experience.xpRequired}`
        : `${experience.xp} · 已满级`;
    })()],
    ['技能 EXP', (() => {
      const experience = experienceSnapshot();
      return experience.skillXpRequired
        ? `Lv.${experience.skillLevel} · ${experience.skillXpInLevel} / ${experience.skillXpRequired} · 累计 ${experience.skillXp}`
        : `Lv.${experience.skillLevel} · 累计 ${experience.skillXp}`;
    })()],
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
  body.append(createExperienceSection());
  body.append(createCharacterEquipmentSection(state.inventoryCache));
  body.append(createEquipmentViewSection());
  ensurePlayerSkillNames();
  if (reopenInventoryCardId !== null) {
    openInventoryItemCard(reopenInventoryCardId);
  }
}

function createSkillTrainingSection() {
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
      const name = skillDisplayName(entry.skillId);
      item.append(createSkillGlyphElement(entry.skillId, presentation, name));
      const copy = document.createElement('div');
      copy.className = 'skill-copy';
      appendTextElement(copy, 'strong', '', name);
      appendTextElement(
        copy,
        'span',
        '',
        `Lv.${entry.level} · ${presentation.statusLabel} · ${skillActionDetailFor(presentation)}`,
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
      const name = skill.name || skillDisplayName(skillId);
      row.append(createSkillGlyphElement(skillId, presentation, name));
      const copy = document.createElement('div');
      copy.className = 'skill-copy';
      appendTextElement(copy, 'strong', '', name);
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
    '满足职业与等级要求后即可学习技能。',
  );
  return skillSection;
}

function renderSkillsDrawer() {
  if (!isPanelOpen('skills')) return;
  $('#skillsDrawerTitle').textContent = '技能';
  const body = $('#skillsDrawerBody');
  body.replaceChildren();
  body.append(createExperienceSection());
  body.append(createSkillTrainingSection());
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

function inventoryItemIdentity(entry) {
  const itemId = Number(entry?.itemId ?? entry?.itemKey ?? entry?.item?.id);
  return Number.isSafeInteger(itemId) && itemId > 0 ? itemId : null;
}

function remainingInventoryQuantity(items, itemId) {
  if (!Number.isSafeInteger(itemId) || itemId <= 0 || !Array.isArray(items)) {
    return 0;
  }
  return items.reduce((total, entry) => {
    if (entry?.equippedSlot || inventoryItemIdentity(entry) !== itemId) {
      return total;
    }
    const quantity = Number(entry?.quantity);
    return total + (
      Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 1
    );
  }, 0);
}

function discardInventoryToastMessage(name, remainingQuantity) {
  const suffix = remainingQuantity > 0
    ? `，背包内还有 ${remainingQuantity} 件`
    : '';
  return `已丢弃「${name}」1 件${suffix}`;
}

function activePinnedInventoryCardId() {
  if (!itemCardOverlay?.isOpen() || !itemCardOverlay.isPinned()) return null;
  const active = itemCardOverlay.getActive();
  if (active?.model?.context !== ITEM_CARD_CONTEXTS.INVENTORY) return null;
  const entryId = Number(
    active.model?.entryId ?? active.model?.raw?.entry?.id,
  );
  return Number.isSafeInteger(entryId) && entryId > 0 ? entryId : null;
}

function openInventoryItemCard(inventoryItemId) {
  if (!isPanelOpen('inventory')) return false;
  const numericId = Number(inventoryItemId);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) return false;
  const tile = document.querySelector(
    `#inventoryDrawerBody .inventory-item[data-inventory-item-id="${numericId}"]`,
  );
  if (!tile) return false;
  return Boolean(getItemCardOverlay()?.openTile(tile));
}

function useInventoryItem(entry, name) {
  if (
    state.inventoryUsePending
    || entry.equippedSlot
    || Number(entry.characterId) !== Number(state.selfId)
  ) {
    return;
  }
  if (!sendEnvelope('inventory.use', {
    inventoryItemId: entry.id,
    expectedQuantity: entry.quantity,
  })) {
    showToast('尚未连接到游戏世界');
    return;
  }
  state.inventoryUsePending = true;
  showToast(`正在施放「${name}」…`);
  if (isPanelOpen('inventory')) {
    if (Array.isArray(state.inventoryCache)) {
      renderInventoryDrawer(state.inventoryCache);
    } else {
      reloadInventoryDrawer();
    }
  }
}

async function discardInventoryItem(entry, name) {
  if (entry.equippedSlot || Number(entry.characterId) !== Number(state.selfId)) return;
  if (!window.confirm(`确定丢弃「${name}」1 件？丢弃后将永久删除，无法找回。`)) return;
  const mutation = createInventoryMutationToken();
  try {
    const result = await api('/api/inventory/discard', {
      method: 'POST',
      body: {
        characterId: state.selfId,
        inventoryItemId: entry.id,
        expectedQuantity: entry.quantity,
      },
    });
    if (!isCurrentInventoryMutation(mutation)) return;
    const items = commitInventorySnapshot(result.items);
    if (isPanelOpen('inventory')) renderInventoryDrawer(items);
    if (isPanelOpen('character')) renderCharacterDrawer();
    showToast(discardInventoryToastMessage(
      name,
      remainingInventoryQuantity(items, inventoryItemIdentity(entry)),
    ));
  } catch (error) {
    if (!isCurrentInventoryMutation(mutation)) return;
    showToast(error.message);
    if (isPanelOpen('inventory')) await reloadInventoryDrawer();
  }
}

async function equipInventoryItem(inventoryItemId, equipSlot, button) {
  const mutation = createInventoryMutationToken();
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
    if (!isCurrentInventoryMutation(mutation)) {
      setBusy(button, false);
      return;
    }
    const items = commitInventorySnapshot(result.items);
    showToast(`已装备至${equipmentSlotLabel(equipSlot)}`);
    sendEnvelope('player.refresh');
    if (isPanelOpen('inventory')) renderInventoryDrawer(items);
    if (isPanelOpen('character')) renderCharacterDrawer();
    if (isPanelOpen('inventory')) openInventoryItemCard(inventoryItemId);
  } catch (error) {
    if (isCurrentInventoryMutation(mutation)) showToast(error.message);
    setBusy(button, false);
  }
}

async function unequipInventorySlot(equipSlot, button, inventoryItemId = null) {
  const mutation = createInventoryMutationToken();
  setBusy(button, true, '卸下中…');
  try {
    const result = await api('/api/inventory/unequip', {
      method: 'POST',
      body: {
        characterId: state.selfId,
        equipSlot,
      },
    });
    if (!isCurrentInventoryMutation(mutation)) {
      setBusy(button, false);
      return;
    }
    const items = commitInventorySnapshot(result.items);
    showToast(
      `已卸下${equipmentSlotLabel(equipSlot)}，已放入背包；可在背包中丢弃`,
    );
    sendEnvelope('player.refresh');
    if (isPanelOpen('inventory')) renderInventoryDrawer(items);
    if (isPanelOpen('character')) renderCharacterDrawer();
    if (isPanelOpen('inventory')) openInventoryItemCard(inventoryItemId);
  } catch (error) {
    if (isCurrentInventoryMutation(mutation)) showToast(error.message);
    setBusy(button, false);
  }
}

function renderInventoryDrawer(items) {
  if (!isPanelOpen('inventory')) return;
  closeItemCard('render-inventory');
  $('#inventoryDrawerTitle').textContent = '背包';
  const body = $('#inventoryDrawerBody');
  body.replaceChildren();
  const equippedCount = items.filter((entry) => entry.equippedSlot).length;
  body.append(createEquipmentViewSection(equippedCount));
  if (!items.length) {
    appendTextElement(body, 'p', 'drawer-empty', '行囊空空如也。击败怪物可能获得掉落。');
    return;
  }
  const summary = document.createElement('p');
  summary.className = 'rules-note';
  summary.textContent =
    `共 ${items.length} 件物品，已装备 ${equippedCount} 件。装备后角色战斗属性会自动重算并持久化。`;
  body.append(summary);
  const list = document.createElement('div');
  list.className = 'inventory-grid item-card-grid';
  for (const entry of items) {
    const model = buildItemCardForEntry({
      context: ITEM_CARD_CONTEXTS.INVENTORY,
      entry,
      item: entry.item ?? {},
      actionsLocked: state.inventoryUsePending,
    });
    list.append(createGameItemCardTile(model, {
      className: entry.equippedSlot
        ? 'inventory-item is-equipped'
        : 'inventory-item',
      dataset: {
        inventoryItemId: entry.id,
      },
    }));
  }
  body.append(list);
}

async function reloadInventoryDrawer() {
  if (!isPanelOpen('inventory')) return;
  closeItemCard('reload-inventory');
  const requestSeq = ++state.inventoryLoadingSeq;
  $('#inventoryDrawerTitle').textContent = '背包';
  const body = $('#inventoryDrawerBody');
  body.replaceChildren();
  appendTextElement(body, 'p', 'drawer-empty', '正在整理行囊…');
  try {
    const result = await api(`/api/inventory?characterId=${state.selfId}`);
    if (!isPanelOpen('inventory') || requestSeq !== state.inventoryLoadingSeq) return;
    const items = commitInventorySnapshot(result.items);
    renderInventoryDrawer(items);
  } catch (error) {
    if (!isPanelOpen('inventory') || requestSeq !== state.inventoryLoadingSeq) return;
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

function ticketRequirementLabel(ticket) {
  if (!ticket?.required) return '无需票券';
  const itemName = ticket.item?.localizedName
    ? `「${ticket.item.localizedName}」`
    : '';
  return `需票券${itemName}`;
}

function currentTravelOverview() {
  return state.travelOverview ?? state.characterOptions?.travel ?? null;
}

function currentTravelNode() {
  const overview = currentTravelOverview();
  return state.travel?.node
    ?? overview?.nodes?.find((node) => node.id === state.world?.id)
    ?? null;
}

function activeTravelRoute() {
  const overview = currentTravelOverview();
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
  const body = $('#utilityDrawerBody');
  const section = body?.querySelector('.travel-network-section');
  if (!body || !section) return;
  scrollDrawerElementIntoView(body, section);
  section.querySelector('button[data-route-world]:not(:disabled)')
    ?.focus({ preventScroll: true });
}

function revealTravelRoutePlanner({ focus = true } = {}) {
  const body = $('#utilityDrawerBody');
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
    && !hasOpenPanels()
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
        Array.from(state.openPanels).sort().join(','),
        state.utilityPanelKind,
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
    nextLabel.textContent = `下一站 · ${nextName}`;
  }
  if (targetLabel) {
    targetLabel.textContent = `终点 · ${active.targetNode.name}`;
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
    step.textContent = node.name;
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
  appendTextElement(
    section,
    'p',
    'rules-note',
    route.hopCount === 1
      ? '目标区域与当前区域直接相连，可立即传送。'
      : '请按顺序逐站传送，抵达后将自动保留剩余路线。',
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
    `已开放 ${overview?.nodes?.length ?? 17} 个区域 · 选择目的地并逐站传送`,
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

const regionMaps = new Map([
  ['199', ['北海之国', 'ge', 2000, 9500]],
  ['299', ['辽野之国', 'es', 800, 2600]],
  ['399', ['日出之国', 'el', -5000, 6000]],
  ['499', ['国界战区', 'fr', 0, 7000]],
  ['599', ['沙漠', 'ep', 4000, 1600]],
]);

const regionMapEligibleZones = new Set([
  '199',
  '220',
  '299',
  '320',
  '399',
  '410',
  '499',
  '520',
  '599',
]);

function resolveAtlasRegion(world) {
  const region = String(world.clientMap?.authority?.parentZoneId ?? (String(world.id) === '410' ? '499' : world.id));
  return regionMaps.has(region) ? region : null;
}

function isRegionMapEligible(world) {
  if (!regionMapEligibleZones.has(String(world?.id ?? ''))) return null;
  return resolveAtlasRegion(world);
}

function projectRegionPoint(region, world, self, image) {
  const bounds = world.original?.server?.bounds ?? currentTravelNode()?.bounds;
  if (!bounds || !image.naturalWidth) return null;
  const [, , targetX, targetY] = regionMaps.get(region);
  const globalX = (bounds.minX + (self.rx ?? self.x)) / 5;
  const globalY = (bounds.minY + (self.ry ?? self.y)) / 5;
  const pixelX = 125 + Math.trunc((targetX + Math.trunc(Math.fround(globalX))) / 4);
  const pixelY = 125 + Math.trunc((targetY - Math.trunc(Math.fround(globalY))) / 4);
  if (!(pixelX >= 125 && pixelX < image.naturalWidth - 125
    && pixelY >= 125 && pixelY < image.naturalHeight - 125)) return null;
  return { x: pixelX, y: pixelY };
}

function updateAtlasPointer(atlas, world, self, arrow) {
  const image = atlas.querySelector('img');
  const pointer = atlas.querySelector('.atlas-pointer');
  if (!pointer) return;
  const point = projectRegionPoint(atlas.dataset.region, world, self, image);
  pointer.hidden = !point;
  if (!point) return;
  pointer.style.left = point.x / image.naturalWidth * 100 + '%';
  pointer.style.top = point.y / image.naturalHeight * 100 + '%';
  pointer.style.transform = 'translate(-50%, -50%) rotate(' + arrow.rotation + 'rad)';
}

function appendRegionMap(body) {
  const world = state.world;
  if (!world || !state.zoneMap) return;
  const region = resolveAtlasRegion(world);
  const spec = regionMaps.get(region);
  if (!spec) return;
  const [name, code] = spec;
  const section = document.createElement('section');
  section.className = 'region-atlas';
  const header = appendTextElement(section, 'header', '', '');
  appendTextElement(header, 'strong', '', name);
  const zoom = appendTextElement(header, 'button', '', '放大');
  zoom.disabled = true;
  zoom.type = 'button';
  zoom.setAttribute('aria-pressed', 'false');
  const viewport = appendTextElement(section, 'div', 'atlas-viewport', '');
  const atlas = appendTextElement(viewport, 'div', 'atlas-image', '');
  atlas.dataset.region = region;
  state.zoneMap.atlas = atlas;
  const image = new Image();
  image.alt = name + '全图';
  image.onload = () => {
    if (!atlas.isConnected || state.zoneMap?.atlas !== atlas) return;
    drawZoneMap();
    zoom.hidden = false;
    zoom.disabled = false;
  };
  image.onerror = () => {
    if (!atlas.isConnected || state.zoneMap?.atlas !== atlas) return;
    zoom.hidden = true;
    image.hidden = true;
    const pointer = atlas.querySelector('.atlas-pointer');
    if (pointer) pointer.hidden = true;
    const retry = appendTextElement(atlas, 'button', '', '重新加载地图');
    retry.type = 'button';
    retry.onclick = () => {
      if (state.zoneMap?.atlas !== atlas) return;
      retry.remove();
      image.hidden = false;
      image.src = '/map-' + code + '.png';
    };
  };
  image.src = '/map-' + code + '.png';
  atlas.append(image);
  if (isRegionMapEligible(world)) {
    const pointer = appendTextElement(atlas, 'span', 'atlas-pointer', '▲');
    pointer.hidden = true;
    pointer.setAttribute('aria-label', '我的位置');
  }
  zoom.onclick = () => {
    const enlarged = atlas.classList.toggle('enlarged');
    zoom.textContent = enlarged ? '全图' : '放大';
    zoom.setAttribute('aria-pressed', String(enlarged));
    const focus = atlas.querySelector('.atlas-pointer:not([hidden])') ?? image;
    const center = focus.getBoundingClientRect();
    const frame = viewport.getBoundingClientRect();
    viewport.scrollLeft += center.left - frame.left + (center.width - frame.width) / 2;
    viewport.scrollTop += center.top - frame.top + (center.height - frame.height) / 2;
  };
  body.append(section);
}

function renderWorldDrawer() {
  if (!isPanelOpen('world')) return;
  $('#utilityDrawerTitle').textContent = '世界地图';
  $('#utilityDrawerKicker').textContent = 'WORLD MAP';
  const body = $('#utilityDrawerBody');
  body.replaceChildren();
  appendRegionMap(body);
  const overview = currentTravelOverview();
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
  appendTextElement(currentSection, 'h3', '', '当前位置');
  if (currentNode) {
    const title = document.createElement('div');
    title.className = 'travel-title-line';
    appendTextElement(title, 'strong', '', currentNode.name);
    currentSection.append(title);
    appendTextElement(
      currentSection,
      'p',
      'travel-description',
      currentNode.playerDescription || state.world?.playerTagline || '',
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
      '可通过相邻传送路线前往其他区域',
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
    '传送只能前往与当前区域直接相连的地图，可通过相邻传送阵逐站抵达其他区域。',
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
      card.append(header);
      const tags = document.createElement('div');
      tags.className = 'travel-tags';
      const kindTag = document.createElement('span');
      kindTag.textContent = edgeKindLabel(edge?.kind);
      tags.append(kindTag);
      if (neighbor.direction?.ticket?.required) {
        const ticketTag = document.createElement('span');
        ticketTag.className = 'is-open';
        ticketTag.textContent = ticketRequirementLabel(neighbor.direction.ticket);
        tags.append(ticketTag);
      }
      card.append(tags);
      appendTextElement(
        card,
        'p',
        'travel-description',
        neighbor.playerDescription || '',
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
      '三国新手出生地',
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
    appendTextElement(
      networkSection,
      'p',
      'rules-note',
      `已开放 ${overview.nodes.length} 个区域，可沿相邻传送路线游览大陆。`,
    );
    const nodes = document.createElement('div');
    nodes.className = 'travel-node-cloud';
    for (const node of overview.nodes) {
      const chip = document.createElement('span');
      chip.classList.toggle('is-current', node.id === state.world?.id);
      chip.classList.toggle('is-starter', Boolean(node.starterVillage));
      chip.title = node.playerDescription || '';
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.routeWorld = node.id;
      button.textContent = node.name;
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
    state.world?.playerTagline || state.world?.name || '区域资料读取中',
  );
  if (state.world?.terrain?.preview?.dataUrl) {
    const image = document.createElement('img');
    image.alt = `${state.world.name} 区域地图`;
    image.src = state.world.terrain.preview.dataUrl;
    detail.append(image);
    appendTextElement(
      detail,
      'p',
      '',
      '地形颜色仅作地图导航参考。',
    );
  }
  terrainSection.append(detail);
  body.append(terrainSection);
  refreshTravelCooldownState();
  updateTravelRouteResume();
}

function renderQuestDrawer() {
  if (!isPanelOpen('quests')) return;
  $('#utilityDrawerTitle').textContent = '任务';
  $('#utilityDrawerKicker').textContent = 'QUESTS';
  const body = $('#utilityDrawerBody');
  body.replaceChildren();
  if (state.quests.length === 0) {
    appendTextElement(
      body,
      'p',
      'drawer-empty',
      '当前没有可接取的任务。请前往北海之国寻找任务发布者。',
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
    appendTextElement(card, 'strong', '', quest.title || '冒险委托');
    if (quest.summary) appendTextElement(card, 'p', 'travel-description', quest.summary);
    appendTextElement(card, 'small', '', `目标：${questProgressText(quest)}`);
    appendTextElement(card, 'small', '', `奖励：${questRewardText(quest)}`);
    list.append(card);
  }
  body.append(list);
}

async function openPanel(kind) {
  if (!state.gameActive || state.dead) return;
  if (state.npcDialog) closeNpcDialog();
  const cardId = panelCardId(kind);
  if (!cardId) return;
  const alreadyOpen = isPanelOpen(kind);
  if (cardId === 'utility') state.utilityPanelKind = kind;
  state.openPanels.add(cardId);
  state.panelOrder = state.panelOrder.filter((entry) => entry !== cardId);
  state.panelOrder.push(cardId);
  syncPanelChrome();
  updatePortalPrompt();
  updateTravelRouteResume();
  const body = panelBodyFor(kind);
  if (!body) return;
  if (cardId !== 'utility' || !alreadyOpen) {
    body.replaceChildren();
    body.scrollTop = 0;
  }
  if (kind === 'character') {
    state.inventoryLoadError = null;
    ensureCharacterInventoryLoaded({ force: true });
    renderCharacterDrawer();
  } else if (kind === 'inventory') {
    reloadInventoryDrawer();
  } else if (kind === 'skills') {
    renderSkillsDrawer();
  } else if (kind === 'quests') {
    renderQuestDrawer();
    if (!sendEnvelope('quest.list')) {
      appendTextElement(body, 'p', 'rules-note', '世界连接尚未就绪，当前显示最近一次任务状态。');
    }
  } else if (kind === 'world') {
    renderWorldDrawer();
  }
  panelCardElement(kind)?.scrollIntoView?.({
    block: 'nearest',
    inline: 'nearest',
    behavior: 'auto',
  });
  updateTravelRouteResume();
}

function openDrawer(kind) {
  openPanel(kind);
}

function closeDrawer() {
  closeTopPanel();
}

for (const button of document.querySelectorAll('[data-panel-close]')) {
  button.addEventListener('click', () => {
    const cardId = button.dataset.panelClose;
    if (cardId === 'utility') closePanel(state.utilityPanelKind);
    else closePanel(cardId);
  });
}
$('#travelRouteResume')?.addEventListener('click', () => {
  if (!state.gameActive || state.dead) return;
  openPanel('world');
});
for (const button of document.querySelectorAll('[data-drawer]')) {
  button.addEventListener('click', () => togglePanel(button.dataset.panel));
}

function openGameMenu() {
  if (state.dead) return;
  state.menuOpen = true;
  clearMovement();
  $('#gameMenu').hidden = false;
  closeAllPanels();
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
  state.chatComposing = false;
  closeAllPanels();
  state.npcDialog = null;
  state.npcDialogPending = false;
  state.npcDialogReturnFocus = null;
  state.shopPendingKey = null;
  state.questPendingKey = null;
  setNpcDialogBackgroundInert(false);
  $('#gameMenu').hidden = true;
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
  closeItemCard('cleanup-game');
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
  state.jumpRules = null;
  state.serverTick = null;
  state.lastWorldSnapshotTick = null;
  state.zoneMapGeneration += 1;
  state.zoneMap = null;
  state.lastZoneMapAt = 0;
  state.lastZoneAnnouncementKey = null;
  state.zoneAnnouncementState = createZoneAnnouncementState();
  state.pendingZoneEntryMode = null;
  classicTitleController.cancel('cleanup-game');
  const canvas = $('#zoneMapCanvas');
  if (canvas) {
    delete canvas.dataset.mapKind;
    delete canvas.dataset.zoneId;
    delete canvas.dataset.region;
    delete canvas.dataset.zoneMapGeneration;
    delete canvas.dataset.pointerProjection;
    delete canvas.dataset.pointerX;
    delete canvas.dataset.pointerY;
    delete canvas.dataset.pointerWorldX;
    delete canvas.dataset.pointerWorldY;
    delete canvas.dataset.pointerRotation;
    delete canvas.dataset.pointerState;
    delete canvas.dataset.pointerRotationSource;
    delete canvas.dataset.mapCoverage;
    delete canvas.dataset.baseMapLayers;
    delete canvas.dataset.terrainFallback;
  }
  clearTimeout(state.zoneAnnouncementTimer);
  state.zoneAnnouncementTimer = null;
  const zoneAnnouncement = $('#zoneAnnouncement');
  if (zoneAnnouncement) {
    zoneAnnouncement.textContent = '';
    zoneAnnouncement.classList.remove('is-visible');
    delete zoneAnnouncement.dataset.zoneId;
    delete zoneAnnouncement.dataset.mode;
    delete zoneAnnouncement.dataset.zoneAnnouncementBranch;
    delete zoneAnnouncement.dataset.zoneAnnouncementChanged;
    delete zoneAnnouncement.dataset.zoneAnnouncementSuppressed;
    delete zoneAnnouncement.dataset.zoneAnnouncementName;
  }
  state.selfId = null;
  state.playerInfo = null;
  state.travel = null;
  state.gameplayRules = null;
  state.attackReadyAt = 0;
  resetSkillCooldownState();
  state.travelReadyAt = 0;
  state.travelPendingId = null;
  state.nearbyPortalId = null;
  state.pendingLearnSkillId = null;
  state.pendingCombat = null;
  state.autoApproach = null;
  state.inventoryCache = null;
  state.inventoryLoadPromise = null;
  state.inventoryLoadKey = '';
  state.inventoryLoadSeq += 1;
  state.inventoryLoadError = null;
  state.inventoryMutationSeq += 1;
  state.inventoryLoadingSeq += 1;
  state.inventoryUsePending = false;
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
  classicTitleController.cancel('pagehide');
  combatFeedback.clear();
});

setupTouchJoystick();

async function bootstrap() {
  loadMagicVisualResolver();
  preloadUiIconManifest();
  loadAppVersion();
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
