import assert from 'node:assert/strict';
import test from 'node:test';

import { getMob } from '../src/game-data.js';
import {
  NPC_GAMEPLAY_RULES,
  NPC_GAMEPLAY_RULE_SOURCE,
  TEMPORARY_QUESTS,
  applyKillToQuestProgress,
  getMerchantCatalog,
  getOriginalNpcSayLines,
  getSellQuote,
  getTemporaryQuestDefinition,
  getTemporaryQuestSummaries,
  initialQuestProgress,
  isWithinNpcInteractionRange,
  listTemporaryQuestsForTarget,
  normalizeQuestProgress,
  resolveMerchantOffer,
} from '../src/npc-gameplay.js';

test('NPC 规则明确区分原版商品价格与 Web 临时规则', () => {
  assert.equal(NPC_GAMEPLAY_RULE_SOURCE, 'web-replica-temporary');
  assert.equal(NPC_GAMEPLAY_RULES.source, NPC_GAMEPLAY_RULE_SOURCE);
  assert.equal(NPC_GAMEPLAY_RULES.interactionRange, 180);
  assert.equal(NPC_GAMEPLAY_RULES.maxPurchaseQuantity, 10);
  assert.equal(NPC_GAMEPLAY_RULES.sellRate, 0.25);
  assert.equal(NPC_GAMEPLAY_RULES.pricingSource, 'Item.cost');
  assert.deepEqual(NPC_GAMEPLAY_RULES.ignoredPricingFields, ['Item.cost_reduction']);
  assert.match(NPC_GAMEPLAY_RULES.ruleNotes.buying, /Merchant 容量/);
  assert.match(NPC_GAMEPLAY_RULES.ruleNotes.selling, /价格公式结构/);
  assert.match(NPC_GAMEPLAY_RULES.ruleNotes.quests, /NewQuest\/NewQuestStep/);
  assert.match(NPC_GAMEPLAY_RULES.ruleNotes.quests, /缺少 NewQuest\/NewQuestStep 数据表/);

  assert.equal(isWithinNpcInteractionRange({ x: 0, y: 0 }, { x: 100, y: 0 }), true);
  assert.equal(isWithinNpcInteractionRange({ x: 0, y: 0 }, { x: 181, y: 0 }), false);
  assert.equal(isWithinNpcInteractionRange({ x: 0, y: 0 }, { x: 0, y: 50 }, 50), true);
  assert.equal(isWithinNpcInteractionRange({ x: NaN, y: 0 }, { x: 0, y: 0 }), false);
});

test('商店目录严格由 Goods 与 Item.cost 生成且不采用 cost_reduction', () => {
  const catalog = getMerchantCatalog(147);
  assert.equal(catalog.merchantId, 147);
  assert.equal(catalog.totalCount, 36);
  assert.equal(catalog.offers.length, 36);
  assert.equal(catalog.skippedCount, 0);
  assert.equal(catalog.pricingSource, 'Item.cost');
  assert.equal(catalog.source, NPC_GAMEPLAY_RULE_SOURCE);
  assert.deepEqual(catalog.offers[0], {
    goodsId: 2783,
    merchantId: 147,
    itemId: 90113,
    itemKey: '90113',
    name: '纯黑色染料',
    cost: 44715,
    catalogQuantity: 100,
    flag: 0,
    maxQuantity: 10,
    pricingSource: 'Item.cost',
    source: NPC_GAMEPLAY_RULE_SOURCE,
  });

  const cloak = resolveMerchantOffer(21, 1224);
  assert.equal(cloak.cost, 240);
  assert.equal(cloak.catalogQuantity, 100);
  assert.equal(resolveMerchantOffer(21, 1036), null);
  assert.equal(resolveMerchantOffer(22, 1036).cost, 7749);
  assert.equal(resolveMerchantOffer('bad', 1036), null);
  assert.equal(resolveMerchantOffer(22, 'bad'), null);
  assert.deepEqual(getMerchantCatalog('bad').offers, []);
});

test('卖出报价以原版 Item.cost 为基准并遵守临时比例与最低价', () => {
  const quote = getSellQuote(1032);
  assert.equal(quote.ok, true);
  assert.equal(quote.cost, 3790);
  assert.equal(quote.unitPrice, 947);
  assert.equal(quote.sellRate, 0.25);
  assert.equal(quote.source, NPC_GAMEPLAY_RULE_SOURCE);
  assert.match(quote.ruleNote, /临时|未闭合|复刻/);

  const unsellable = getSellQuote(990);
  assert.equal(unsellable.ok, false);
  assert.equal(unsellable.code, 'ITEM_UNSELLABLE');
  const missing = getSellQuote(999999999);
  assert.equal(missing.ok, false);
  assert.equal(missing.code, 'ITEM_NOT_FOUND');
});

test('原版 NPCSay 台词仅返回正概率且具有文本的槽位', () => {
  const lines = getOriginalNpcSayLines(getMob(50099));
  assert.deepEqual(lines, [
    {
      event: 'idle',
      slot: 1,
      lineId: 1001101,
      probability: 40,
      text: '便宜点卖给你，来看看吧。',
    },
    {
      event: 'idle',
      slot: 2,
      lineId: 1001102,
      probability: 40,
      text: '今天打折！',
    },
  ]);
  assert.deepEqual(getOriginalNpcSayLines({ sayId: 0 }), []);
  assert.deepEqual(getOriginalNpcSayLines(null), []);
});

test('临时任务进度支持接取、击杀推进与回放规范化', () => {
  assert.equal(TEMPORARY_QUESTS.length, 1);
  const quest = getTemporaryQuestDefinition('sandbox-frontier-trial');
  assert.equal(quest.source, NPC_GAMEPLAY_RULE_SOURCE);
  assert.deepEqual(quest.objective, {
    type: 'kills',
    count: 3,
    label: '击退任意敌对生物',
  });
  assert.deepEqual(quest.reward, { gold: 120, xp: 80 });
  assert.match(quest.evidenceNote, /NewQuest\/NewQuestStep/);
  assert.match(quest.evidenceNote, /缺少 NewQuest\/NewQuestStep 数据表/);
  assert.doesNotMatch(quest.evidenceNote, /原版任务表没有任务定义/);
  assert.deepEqual(initialQuestProgress(quest), { kills: 0 });
  assert.deepEqual(normalizeQuestProgress(quest, '{"kills":2}'), { kills: 2 });

  const advanced = applyKillToQuestProgress(quest, { kills: 2 });
  assert.deepEqual(advanced, {
    progress: { kills: 3 },
    kills: 3,
    changed: true,
    completed: true,
    ready: true,
  });
  assert.equal(applyKillToQuestProgress(quest, { kills: 3 }).changed, false);
  assert.deepEqual(normalizeQuestProgress(quest, { kills: 99 }), { kills: 3 });

  const summaries = getTemporaryQuestSummaries([]);
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].id, 'sandbox-frontier-trial');
  assert.equal(summaries[0].status, 'not_started');
  assert.deepEqual(summaries[0].progress, { kills: 0 });

  const active = getTemporaryQuestSummaries([
    {
      questId: 'sandbox-frontier-trial',
      status: 'active',
      progress: { kills: 2 },
      acceptedAt: 100,
      updatedAt: 200,
    },
  ]);
  assert.equal(active[0].status, 'active');
  assert.deepEqual(active[0].progress, { kills: 2 });
  assert.equal(active[0].acceptedAt, 100);

  const ready = getTemporaryQuestSummaries([
    {
      quest_id: 'sandbox-frontier-trial',
      status: 'ready',
      progress_json: '{"kills":1}',
      ready_at: 300,
    },
  ]);
  assert.equal(ready[0].status, 'ready');
  assert.deepEqual(ready[0].progress, { kills: 3 });
  assert.equal(ready[0].readyAt, 300);
});

test('临时任务只对具有 QuesterID 的原版 NPC 暴露', () => {
  assert.deepEqual(listTemporaryQuestsForTarget({ roles: { merchantId: 21 } }, []), []);
  assert.deepEqual(listTemporaryQuestsForTarget({ roles: { questerId: 0 } }, []), []);
  const quests = listTemporaryQuestsForTarget(
    { roles: { questerId: 1, merchantId: 21 } },
    [
      {
        questId: 'sandbox-frontier-trial',
        status: 'rewarded',
        progress: { kills: 3 },
      },
    ],
  );
  assert.equal(quests.length, 1);
  assert.equal(quests[0].questerId, 1);
  assert.equal(quests[0].status, 'rewarded');
  assert.deepEqual(quests[0].progress, { kills: 3 });
});
