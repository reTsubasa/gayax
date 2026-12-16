import {
  getItem,
  getNpcSay,
  listGoodsByMerchant,
} from './game-data.js';

export const NPC_GAMEPLAY_RULE_SOURCE = 'web-replica-temporary';

export const NPC_GAMEPLAY_RULES = Object.freeze({
  source: NPC_GAMEPLAY_RULE_SOURCE,
  interactionRange: 180,
  maxPurchaseQuantity: 10,
  sellRate: 0.25,
  minimumSellPrice: 1,
  pricingSource: 'Item.cost',
  ignoredPricingFields: Object.freeze(['Item.cost_reduction']),
  ruleNotes: Object.freeze({
    buying: '商品归属来自 Goods，基础价严格使用 Item.cost；反汇编已恢复 Merchant 容量（普通 60、二手 10）与价格公式结构，但倍率表和折扣列映射尚未闭合，当前按无限货架与 Item.cost 临时成交。',
    selling: '反汇编已恢复含阵营、等级、品质、sellrate/buyrate 与折扣的价格公式结构，但 Merchant 倍率表和 Item 折扣列映射未闭合；当前按 Item.cost × 0.25 向下取整，最低 1 金币。',
    quests: '反汇编已恢复 NewQuest/NewQuestStep 与 9 种步骤输入，但提取包缺少 NewQuest/NewQuestStep 数据表与任务定义，仅有 3 个 .qst 样本且可玩区没有 QuestProviderID=1；任务目标、奖励与流程均为 Web 复刻临时规则。',
  }),
});

export const TEMPORARY_QUESTS = Object.freeze([
  Object.freeze({
    id: 'sandbox-frontier-trial',
    title: '边陲试炼（临时剧本）',
    summary: '击退任意 3 只敌对生物，再向任一带 QuesterID 的原版任务 NPC 交付。',
    objective: Object.freeze({
      type: 'kills',
      count: 3,
      label: '击退任意敌对生物',
    }),
    reward: Object.freeze({
      gold: 120,
      xp: 80,
    }),
    source: NPC_GAMEPLAY_RULE_SOURCE,
    evidenceNote: '反汇编已恢复 NewQuest/NewQuestStep 结构，但提取包缺少 NewQuest/NewQuestStep 数据表、任务步骤条件与奖励记录；本任务仅用于验证复刻版的接取、进度与交付闭环。',
  }),
]);

const NPC_SAY_EVENT_ORDER = [
  'idle',
  'patrol',
  'agro',
  'battle',
  'flee',
  'kill',
  'killed',
];
const QUEST_STATUSES = new Set(['active', 'ready', 'rewarded']);

function positiveSafeInteger(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function cloneQuestDefinition(definition) {
  return {
    id: definition.id,
    title: definition.title,
    summary: definition.summary,
    objective: { ...definition.objective },
    reward: { ...definition.reward },
    source: definition.source,
    evidenceNote: definition.evidenceNote,
  };
}

export function getTemporaryQuestDefinition(questId) {
  return TEMPORARY_QUESTS.find((quest) => quest.id === String(questId ?? '')) ?? null;
}

export function initialQuestProgress(definition) {
  const quest = typeof definition === 'string'
    ? getTemporaryQuestDefinition(definition)
    : definition;
  if (!quest) {
    return { kills: 0 };
  }
  return { kills: 0 };
}

export function normalizeQuestProgress(definition, rawProgress = {}) {
  const quest = typeof definition === 'string'
    ? getTemporaryQuestDefinition(definition)
    : definition;
  const target = Math.max(1, Number(quest?.objective?.count) || 1);
  let progress = rawProgress;
  if (typeof progress === 'string') {
    try {
      progress = JSON.parse(progress);
    } catch {
      progress = {};
    }
  }
  if (!progress || typeof progress !== 'object') {
    progress = {};
  }
  const rawKills = Number(progress.kills ?? progress.killCount ?? 0);
  const kills = Number.isFinite(rawKills)
    ? Math.min(target, Math.max(0, Math.floor(rawKills)))
    : 0;
  return { kills };
}

export function applyKillToQuestProgress(definition, rawProgress = {}) {
  const quest = typeof definition === 'string'
    ? getTemporaryQuestDefinition(definition)
    : definition;
  if (!quest) {
    return null;
  }
  const target = Math.max(1, Number(quest.objective?.count) || 1);
  const current = normalizeQuestProgress(quest, rawProgress);
  const kills = Math.min(target, current.kills + 1);
  return {
    progress: { kills },
    kills,
    changed: kills > current.kills,
    completed: kills >= target,
    ready: kills >= target,
  };
}

export function getTemporaryQuestSummaries(characterQuests = []) {
  const records = new Map();
  if (Array.isArray(characterQuests)) {
    for (const record of characterQuests) {
      const questId = String(record?.questId ?? record?.quest_id ?? record?.id ?? '');
      if (questId) {
        records.set(questId, record);
      }
    }
  }
  return TEMPORARY_QUESTS.map((definition) => {
    const record = records.get(definition.id) ?? null;
    const rawStatus = String(record?.status ?? '');
    const status = QUEST_STATUSES.has(rawStatus) ? rawStatus : 'not_started';
    const progress = normalizeQuestProgress(
      definition,
      record?.progress
        ?? record?.progress_json
        ?? record?.progressJson
        ?? initialQuestProgress(definition),
    );
    if (status === 'ready' || status === 'rewarded') {
      progress.kills = definition.objective.count;
    }
    return {
      ...cloneQuestDefinition(definition),
      status,
      progress,
      acceptedAt: record?.acceptedAt ?? record?.accepted_at ?? null,
      updatedAt: record?.updatedAt ?? record?.updated_at ?? null,
      readyAt: record?.readyAt ?? record?.ready_at ?? null,
      rewardedAt: record?.rewardedAt ?? record?.rewarded_at ?? null,
    };
  });
}

export function listTemporaryQuestsForTarget(target, characterQuests = []) {
  const questerId = positiveSafeInteger(target?.roles?.questerId);
  if (!questerId) {
    return [];
  }
  return getTemporaryQuestSummaries(characterQuests).map((quest) => ({
    ...quest,
    questerId,
  }));
}

export function getMerchantCatalog(merchantId) {
  const normalizedMerchantId = positiveSafeInteger(merchantId);
  if (!normalizedMerchantId) {
    return {
      merchantId: null,
      offers: [],
      skipped: [],
      skippedCount: 0,
      totalCount: 0,
      pricingSource: NPC_GAMEPLAY_RULES.pricingSource,
      source: NPC_GAMEPLAY_RULE_SOURCE,
    };
  }
  const offers = [];
  const skipped = [];
  for (const goods of listGoodsByMerchant(normalizedMerchantId)) {
    const item = getItem(goods.itemId);
    const cost = Number(item?.cost);
    if (!item) {
      skipped.push({ goodsId: goods.id, itemId: goods.itemId, reason: 'ITEM_NOT_FOUND' });
      continue;
    }
    if (!Number.isSafeInteger(cost) || cost <= 0) {
      skipped.push({ goodsId: goods.id, itemId: goods.itemId, reason: 'ITEM_HAS_NO_PRICE' });
      continue;
    }
    offers.push({
      goodsId: goods.id,
      merchantId: normalizedMerchantId,
      itemId: item.id,
      itemKey: String(item.id),
      name: item.name ?? `物品 #${item.id}`,
      cost,
      catalogQuantity: goods.quantity,
      flag: goods.flag,
      maxQuantity: NPC_GAMEPLAY_RULES.maxPurchaseQuantity,
      pricingSource: NPC_GAMEPLAY_RULES.pricingSource,
      source: NPC_GAMEPLAY_RULE_SOURCE,
    });
  }
  return {
    merchantId: normalizedMerchantId,
    offers,
    skipped,
    skippedCount: skipped.length,
    totalCount: offers.length + skipped.length,
    pricingSource: NPC_GAMEPLAY_RULES.pricingSource,
    source: NPC_GAMEPLAY_RULE_SOURCE,
    ruleNote: NPC_GAMEPLAY_RULES.ruleNotes.buying,
  };
}

export function resolveMerchantOffer(merchantId, itemId) {
  const normalizedItemId = positiveSafeInteger(itemId);
  if (!normalizedItemId) {
    return null;
  }
  return getMerchantCatalog(merchantId).offers.find(
    (offer) => offer.itemId === normalizedItemId,
  ) ?? null;
}

export function getSellQuote(itemKey) {
  const item = getItem(itemKey);
  if (!item) {
    return {
      ok: false,
      code: 'ITEM_NOT_FOUND',
      message: '物品不存在',
      source: NPC_GAMEPLAY_RULE_SOURCE,
    };
  }
  const cost = Number(item.cost);
  if (!Number.isSafeInteger(cost) || cost <= 0) {
    return {
      ok: false,
      code: 'ITEM_UNSELLABLE',
      message: '该物品没有可用的原版价格，无法出售',
      itemId: item.id,
      itemKey: String(item.id),
      source: NPC_GAMEPLAY_RULE_SOURCE,
    };
  }
  const unitPrice = Math.max(
    NPC_GAMEPLAY_RULES.minimumSellPrice,
    Math.floor(cost * NPC_GAMEPLAY_RULES.sellRate),
  );
  return {
    ok: true,
    itemId: item.id,
    itemKey: String(item.id),
    name: item.name ?? `物品 #${item.id}`,
    cost,
    sellRate: NPC_GAMEPLAY_RULES.sellRate,
    unitPrice,
    pricingSource: NPC_GAMEPLAY_RULES.pricingSource,
    source: NPC_GAMEPLAY_RULE_SOURCE,
    ruleNote: NPC_GAMEPLAY_RULES.ruleNotes.selling,
  };
}

export function getOriginalNpcSayLines(mob) {
  const sayId = positiveSafeInteger(mob?.sayId);
  if (!sayId) {
    return [];
  }
  const npcSay = getNpcSay(sayId);
  if (!npcSay?.events) {
    return [];
  }
  const lines = [];
  for (const event of NPC_SAY_EVENT_ORDER) {
    for (const slot of npcSay.events[event] ?? []) {
      const probability = Number(slot.probability);
      const text = typeof slot.text === 'string' ? slot.text.trim() : '';
      if (!(probability > 0) || !text) {
        continue;
      }
      lines.push({
        event,
        slot: slot.slot,
        lineId: slot.lineId,
        probability,
        text,
      });
    }
  }
  return lines;
}

export function npcDistance(origin, target) {
  const originX = Number(origin?.x);
  const originY = Number(origin?.y);
  const targetX = Number(target?.x);
  const targetY = Number(target?.y);
  if (
    !Number.isFinite(originX)
    || !Number.isFinite(originY)
    || !Number.isFinite(targetX)
    || !Number.isFinite(targetY)
  ) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.hypot(targetX - originX, targetY - originY);
}

export function isWithinNpcInteractionRange(
  origin,
  target,
  range = NPC_GAMEPLAY_RULES.interactionRange,
) {
  const normalizedRange = Number(range);
  if (!Number.isFinite(normalizedRange) || normalizedRange < 0) {
    return false;
  }
  return npcDistance(origin, target) <= normalizedRange;
}
