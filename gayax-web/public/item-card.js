export const ITEM_CARD_SCHEMA = 1;
export const ITEM_CARD_CLOSE_DELAY_MS = 140;
export const ITEM_CARD_MOBILE_BREAKPOINT_PX = 620;
export const ITEM_CARD_HOVER_BRIDGE_OVERLAP_PX = 1;
export const ITEM_CARD_CONTEXTS = Object.freeze({
  INVENTORY: 'inventory',
  CHARACTER: 'character',
  SHOP_BUY: 'shop-buy',
  SHOP_SELL: 'shop-sell',
});

const CONTEXT_LABELS = Object.freeze({
  [ITEM_CARD_CONTEXTS.INVENTORY]: '背包物品',
  [ITEM_CARD_CONTEXTS.CHARACTER]: '当前装备',
  [ITEM_CARD_CONTEXTS.SHOP_BUY]: 'NPC 商店',
  [ITEM_CARD_CONTEXTS.SHOP_SELL]: 'NPC 出售',
});

const CATEGORY_LABELS = Object.freeze({
  weapon: '武器',
  armor: '防具',
  accessory: '饰品',
  bag: '容器',
  scroll: '卷轴',
  consumable: '消耗品',
  material: '材料',
  quest: '任务物品',
  other: '其他',
  etc: '其他',
});

const STAT_LABELS = Object.freeze({
  str: '力量',
  dex: '敏捷',
  vit: '体质',
  mnt: '精神',
  cha: '魅力',
  hp: '生命上限',
  mp: '法力上限',
  vp: '体力上限',
  fire: '火焰',
  wind: '风',
  earth: '大地',
  spirit: '精神',
  water: '水',
});

const WEAPON_TYPE_LABELS = Object.freeze({
  '1hblade': '单手剑',
  '2hblade': '双手剑',
  '1haxe': '单手斧',
  '2haxe': '双手斧',
  '1hblunt': '单手钝器',
  '2hblunt': '双手钝器',
  staff: '法杖',
  bow: '弓',
  shield: '盾牌',
});

function finiteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegativeInteger(value, fallback = 0) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : fallback;
}

function normalizedIconCode(value) {
  if (value === null || value === undefined || value === '') return null;
  return value;
}

function appendStatRow(rows, label, value) {
  if (value === null || value === undefined || value === '') return;
  rows.push({ label, value: String(value) });
}

function buildStatRows(item) {
  const rows = [];
  const minimumDamage = finiteNumber(item?.weaponDamage?.min);
  const maximumDamage = finiteNumber(item?.weaponDamage?.max);
  if (maximumDamage > 0) {
    appendStatRow(
      rows,
      '伤害',
      minimumDamage === maximumDamage
        ? Math.round(minimumDamage)
        : `${Math.round(minimumDamage)}-${Math.round(maximumDamage)}`,
    );
  }
  const armor = finiteNumber(item?.armorAc);
  if (armor > 0) appendStatRow(rows, '护甲', Math.round(armor));
  const attackDelay = finiteNumber(item?.attackDelay);
  if (attackDelay > 0) appendStatRow(rows, '攻击延迟', Math.round(attackDelay));
  const compatibleLevel = finiteNumber(item?.compatibleLevel);
  if (compatibleLevel > 0) {
    appendStatRow(rows, '等级需求', `Lv.${Math.round(compatibleLevel)}`);
  }
  const maxDurability = finiteNumber(item?.maxDurability);
  if (maxDurability > 0) {
    appendStatRow(rows, '耐久上限', Math.round(maxDurability));
  }
  const weight = finiteNumber(item?.weight);
  if (weight > 0) appendStatRow(rows, '重量', Number(weight.toFixed(2)));
  for (const [key, label] of Object.entries(STAT_LABELS)) {
    const modifier = finiteNumber(item?.stats?.[key]);
    if (modifier !== 0) {
      appendStatRow(rows, label, modifier > 0 ? `+${modifier}` : modifier);
    }
  }
  return rows;
}

function normalizedSlots({ slots, item, slotOrder = [] }) {
  if (Array.isArray(slots)) return slots.filter((slot) => typeof slot === 'string');
  const maskValue = item?.rawEquipmentSlotMask ?? item?.equipmentSlotMask ?? 0;
  let mask;
  try {
    mask = BigInt(maskValue);
  } catch {
    return [];
  }
  if (mask <= 0n || slotOrder.length === 0) return [];
  return slotOrder.filter(
    (_, index) => ((mask >> BigInt(index)) & 1n) === 1n,
  );
}

function slotText(slots, slotLabels) {
  return slots.map((slot) => slotLabels?.[slot] || slot).join(' / ');
}

export function itemCardContextLabel(context) {
  return CONTEXT_LABELS[context] || '物品';
}

export function buildItemCardModel({
  context,
  entry = null,
  item = null,
  offer = null,
  equippedSlot = entry?.equippedSlot ?? null,
  slots = null,
  slotOrder = [],
  slotLabels = {},
  unitPrice = null,
  sellUnitPrice = null,
  maxQuantity = null,
  catalogQuantity = null,
  sellable = true,
  blockedReason = null,
  pending = false,
  pendingKey = null,
  actionsLocked = false,
} = {}) {
  const normalizedContext = Object.values(ITEM_CARD_CONTEXTS).includes(context)
    ? context
    : ITEM_CARD_CONTEXTS.INVENTORY;
  const rawItem = item || offer?.item || entry?.item || {};
  const itemId = Number(
    rawItem.id
    ?? entry?.itemId
    ?? entry?.itemKey
    ?? offer?.itemId
    ?? offer?.itemKey
    ?? 0,
  );
  const entryId = entry?.id ?? null;
  const name = rawItem.name
    || rawItem.localizedName
    || offer?.name
    || '未知物品';
  const icon = normalizedIconCode(
    rawItem.icon
    ?? rawItem.iconId
    ?? offer?.icon
    ?? offer?.iconId,
  );
  const quantity = normalizedContext === ITEM_CARD_CONTEXTS.SHOP_BUY
    ? 1
    : Math.max(
      1,
      nonNegativeInteger(entry?.quantity ?? offer?.quantity ?? rawItem.quantity, 1),
    );
  const equippableSlots = normalizedSlots({ slots, item: rawItem, slotOrder });
  const equippedSlotLabel = equippedSlot
    ? slotLabels?.[equippedSlot] || equippedSlot
    : null;
  const categoryKey = typeof rawItem.category === 'string'
    ? rawItem.category.toLowerCase()
    : '';
  const legacyUsableHeuristic = categoryKey === 'scroll'
    && rawItem?.proc?.category === 'inventory'
    && Number(rawItem?.proc?.id) !== 0;
  const usableInventoryItem = normalizedContext === ITEM_CARD_CONTEXTS.INVENTORY
    && Boolean(entry?.id)
    && (
      entry?.usable === undefined
        ? legacyUsableHeuristic
        : entry.usable === true
    );
  const unavailableInventoryEffect = (
    normalizedContext === ITEM_CARD_CONTEXTS.INVENTORY
    && entry?.usable === false
    && rawItem?.proc?.category === 'inventory'
    && Number(rawItem?.proc?.id) > 0
  );
  const bagInventoryItem = normalizedContext === ITEM_CARD_CONTEXTS.INVENTORY
    && categoryKey === 'bag';
  const scrollInventoryItem = normalizedContext === ITEM_CARD_CONTEXTS.INVENTORY
    && categoryKey === 'scroll';
  const categoryLabel = CATEGORY_LABELS[categoryKey]
    || rawItem.category
    || (equippableSlots.length > 0 ? '装备' : '物品');
  const weaponTypeLabel = WEAPON_TYPE_LABELS[rawItem.weaponType]
    || rawItem.weaponType;
  const meta = [];
  meta.push(categoryLabel);
  if (weaponTypeLabel) meta.push(weaponTypeLabel);
  if (equippableSlots.length > 0) meta.push(slotText(equippableSlots, slotLabels));

  const status = [];
  if (normalizedContext === ITEM_CARD_CONTEXTS.INVENTORY
    || normalizedContext === ITEM_CARD_CONTEXTS.CHARACTER) {
    status.push({ label: '数量', value: String(quantity) });
    if (equippedSlotLabel) {
      status.push({ label: '状态', value: `已装备 · ${equippedSlotLabel}` });
    } else if (equippableSlots.length > 0) {
      status.push({ label: '状态', value: '背包中 · 可装备' });
    } else {
      status.push({ label: '状态', value: '背包中' });
    }
    if (unavailableInventoryEffect) {
      status.push({ label: '可用性', value: '当前不可使用' });
    }
  } else if (normalizedContext === ITEM_CARD_CONTEXTS.SHOP_BUY) {
    const price = finiteNumber(unitPrice ?? offer?.unitPrice ?? offer?.price ?? offer?.cost);
    status.push({ label: '单价', value: `${price} 金` });
    status.push({
      label: '可购数量',
      value: String(Math.max(1, nonNegativeInteger(maxQuantity ?? offer?.maxQuantity, 1))),
    });
    if (catalogQuantity !== null || offer?.catalogQuantity !== undefined) {
      status.push({
        label: '商店库存',
        value: String(catalogQuantity ?? offer.catalogQuantity ?? '—'),
      });
    }
  } else {
    const price = finiteNumber(sellUnitPrice ?? entry?.sellUnitPrice);
    status.push({
      label: '出售单价',
      value: sellable && price > 0 ? `${price} 金` : '不可出售',
    });
    status.push({ label: '数量', value: String(quantity) });
  }

  const actions = [];
  if (normalizedContext === ITEM_CARD_CONTEXTS.INVENTORY
    || normalizedContext === ITEM_CARD_CONTEXTS.CHARACTER) {
    if (equippedSlot) {
      actions.push({
        kind: 'unequip',
        slot: equippedSlot,
        entry,
        label: '卸下',
        disabled: pending || actionsLocked,
      });
    } else {
      if (usableInventoryItem) {
        actions.push({
          kind: 'use',
          entry,
          name,
          label: pending ? '使用中…' : '使用',
          disabled: pending || actionsLocked,
        });
      }
      for (const slot of equippableSlots) {
        actions.push({
          kind: 'equip',
          slot,
          entry,
          label: `装备 · ${slotLabels?.[slot] || slot}`,
          disabled: pending || actionsLocked,
        });
      }
      if (normalizedContext === ITEM_CARD_CONTEXTS.INVENTORY && entry?.id) {
        actions.push({
          kind: 'discard', entry, name,
          label: '丢弃 1 件',
          disabled: pending || actionsLocked,
        });
      }
    }
  } else if (normalizedContext === ITEM_CARD_CONTEXTS.SHOP_BUY) {
    actions.push({
      kind: 'buy',
      itemId,
      offer,
      label: '购买',
      disabled: pending || actionsLocked,
      pending,
    });
  } else {
    actions.push({
      kind: 'sell',
      itemId,
      entry,
      label: pending ? '出售中…' : `卖 1 · +${Math.max(0, finiteNumber(sellUnitPrice ?? entry?.sellUnitPrice))} 金`,
      disabled: pending
        || actionsLocked
        || !sellable
        || Boolean(blockedReason)
        || finiteNumber(sellUnitPrice ?? entry?.sellUnitPrice) <= 0,
      pending,
    });
  }

  const notes = [];
  if (blockedReason) notes.push(blockedReason);
  if (
    equippedSlot
    && (
      normalizedContext === ITEM_CARD_CONTEXTS.INVENTORY
      || normalizedContext === ITEM_CARD_CONTEXTS.CHARACTER
    )
  ) {
    notes.push('已装备：需先卸下后才能丢弃或使用。');
  }
  if (unavailableInventoryEffect) {
    notes.push('该物品的使用效果暂未开放，当前无法使用；仍可丢弃。');
  } else if (bagInventoryItem) {
    notes.push('该物品是容器类道具，当前不能直接使用或装备；仍可丢弃。');
  } else if (scrollInventoryItem && !usableInventoryItem) {
    notes.push('该物品当前不可使用；仍可丢弃。');
  } else if (
    normalizedContext === ITEM_CARD_CONTEXTS.INVENTORY
    && equippableSlots.length === 0
    && !equippedSlot
    && !usableInventoryItem
  ) {
    notes.push('该物品当前不能直接使用或装备；仍可丢弃。');
  }

  const identity = entryId ?? itemId ?? name;
  return {
    schema: ITEM_CARD_SCHEMA,
    context: normalizedContext,
    contextLabel: itemCardContextLabel(normalizedContext),
    key: `${normalizedContext}:${identity}:${equippedSlot || ''}`,
    itemId,
    entryId,
    name,
    icon,
    quantity,
    categoryLabel,
    equippedSlot,
    equippedSlotLabel,
    equippableSlots,
    meta,
    status,
    statRows: buildStatRows(rawItem),
    actions,
    notes,
    quantityControl: normalizedContext === ITEM_CARD_CONTEXTS.SHOP_BUY
      ? {
          min: 1,
          max: Math.max(1, nonNegativeInteger(maxQuantity ?? offer?.maxQuantity, 1)),
          value: 1,
          label: `${name}购买数量`,
        }
      : null,
    tileBadges: {
      quantity: quantity > 1 ? `×${quantity}` : '',
      status: normalizedContext === ITEM_CARD_CONTEXTS.SHOP_SELL
        ? (!sellable || Boolean(blockedReason) || Boolean(equippedSlot)) ? '禁售' : ''
        : equippedSlot ? '已装备' : '',
    },
    raw: {
      entry,
      item: rawItem,
      offer,
    },
  };
}

export function computeItemCardHoverBridgeRect({
  anchorRect = null,
  popoverRect = null,
  viewportWidth = 0,
} = {}) {
  if (!anchorRect || !popoverRect) return null;
  if (viewportWidth > 0 && viewportWidth <= ITEM_CARD_MOBILE_BREAKPOINT_PX) {
    return null;
  }
  let left;
  let right;
  if (popoverRect.right <= anchorRect.left) {
    left = popoverRect.right;
    right = anchorRect.left;
  } else if (popoverRect.left >= anchorRect.right) {
    left = anchorRect.right;
    right = popoverRect.left;
  } else {
    return null;
  }
  const width = right - left;
  const top = Math.min(anchorRect.top, popoverRect.top);
  const height = Math.max(anchorRect.bottom, popoverRect.bottom) - top;
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    return null;
  }
  return {
    left: left - ITEM_CARD_HOVER_BRIDGE_OVERLAP_PX,
    top: top - ITEM_CARD_HOVER_BRIDGE_OVERLAP_PX,
    width: width + ITEM_CARD_HOVER_BRIDGE_OVERLAP_PX * 2,
    height: height + ITEM_CARD_HOVER_BRIDGE_OVERLAP_PX * 2,
  };
}

export function createItemCardInteraction({
  closeDelayMs = ITEM_CARD_CLOSE_DELAY_MS,
  setTimer = (callback, delay) => setTimeout(callback, delay),
  clearTimer = (handle) => clearTimeout(handle),
  onChange = () => {},
} = {}) {
  let active = null;
  let pinned = false;
  let closeTimer = null;

  function cancelPendingClose() {
    if (closeTimer === null) return;
    clearTimer(closeTimer);
    closeTimer = null;
  }

  function emit(reason, previousActive) {
    onChange({
      reason,
      active,
      pinned,
      previousActive,
    });
  }

  function preview(model, anchor) {
    if (!model || !anchor || pinned) return false;
    cancelPendingClose();
    const previousActive = active;
    active = { model, anchor };
    emit('preview', previousActive);
    return true;
  }

  function toggle(model, anchor) {
    if (!model || !anchor) return false;
    cancelPendingClose();
    const previousActive = active;
    const samePinned = pinned
      && previousActive?.anchor === anchor
      && previousActive?.model?.key === model.key;
    if (samePinned) {
      active = null;
      pinned = false;
      emit('close', previousActive);
      return false;
    }
    active = { model, anchor };
    pinned = true;
    emit('pin', previousActive);
    return true;
  }

  function enterCard() {
    cancelPendingClose();
  }

  function leaveCard() {
    if (!active || pinned) return false;
    return scheduleClose();
  }

  function scheduleClose() {
    cancelPendingClose();
    closeTimer = setTimer(() => {
      closeTimer = null;
      if (!active || pinned) return;
      const previousActive = active;
      active = null;
      emit('hover-leave', previousActive);
    }, closeDelayMs);
    return true;
  }

  function close(reason = 'close') {
    cancelPendingClose();
    if (!active) return false;
    const previousActive = active;
    active = null;
    pinned = false;
    emit(reason, previousActive);
    return true;
  }

  function closeIfDetached() {
    if (!active?.anchor?.isConnected) return close('detached');
    return false;
  }

  function destroy() {
    cancelPendingClose();
    active = null;
    pinned = false;
  }

  return {
    preview,
    toggle,
    enterCard,
    leaveCard,
    scheduleClose,
    close,
    closeIfDetached,
    destroy,
    isOpen: () => Boolean(active),
    isPinned: () => pinned,
    getActive: () => (active ? { ...active } : null),
  };
}

function createElement(documentRef, tagName, className = '', text = '') {
  const element = documentRef.createElement(tagName);
  if (className) element.className = className;
  if (text !== '') element.textContent = text;
  return element;
}

function createIconElement(iconFactory, model, documentRef, className = '') {
  const icon = typeof iconFactory === 'function'
    ? iconFactory(model.icon, { label: model.name })
    : null;
  if (icon) {
    if (className) icon.classList.add(className);
    return icon;
  }
  const fallback = createElement(
    documentRef,
    'span',
    `game-icon is-placeholder${className ? ` ${className}` : ''}`,
    Array.from(model.name || '物')[0] || '物',
  );
  fallback.setAttribute('aria-hidden', 'true');
  return fallback;
}

function appendMetaRow(documentRef, parent, label, value) {
  const row = createElement(documentRef, 'div', 'item-card-meta-row');
  row.append(
    createElement(documentRef, 'dt', '', label),
    createElement(documentRef, 'dd', '', value),
  );
  parent.append(row);
}

export function createItemCardOverlay({
  documentRef = globalThis.document,
  popover = documentRef?.querySelector('#itemCardPopover'),
  iconFactory = null,
  onAction = () => {},
  closeDelayMs = ITEM_CARD_CLOSE_DELAY_MS,
} = {}) {
  if (!documentRef || !popover) {
    throw new Error('Item card overlay requires a document and popover element.');
  }

  let renderedElement = null;
  let suppressFocusPreview = false;
  const tileModels = new WeakMap();
  const hoverBridge = createElement(documentRef, 'div', 'item-card-hover-bridge');
  hoverBridge.hidden = true;
  hoverBridge.setAttribute('aria-hidden', 'true');
  hoverBridge.style.position = 'fixed';
  hoverBridge.style.zIndex = '89';
  hoverBridge.style.pointerEvents = 'auto';
  hoverBridge.style.background = 'transparent';
  documentRef.body?.append(hoverBridge);
  const interaction = createItemCardInteraction({
    closeDelayMs,
    onChange: handleInteractionChange,
  });

  function setExpanded(anchor, expanded) {
    if (!anchor) return;
    anchor.setAttribute('aria-expanded', String(Boolean(expanded)));
  }

  function hideHoverBridge() {
    hoverBridge.hidden = true;
  }

  function positionHoverBridge(anchor) {
    if (!anchor?.isConnected || popover.hidden) {
      hideHoverBridge();
      return;
    }
    const viewportWidth = window.innerWidth
      || documentRef.documentElement?.clientWidth
      || 0;
    const bridgeRect = computeItemCardHoverBridgeRect({
      anchorRect: anchor.getBoundingClientRect(),
      popoverRect: popover.getBoundingClientRect(),
      viewportWidth,
    });
    if (!bridgeRect) {
      hideHoverBridge();
      return;
    }
    hoverBridge.style.left = `${bridgeRect.left}px`;
    hoverBridge.style.top = `${bridgeRect.top}px`;
    hoverBridge.style.width = `${bridgeRect.width}px`;
    hoverBridge.style.height = `${bridgeRect.height}px`;
    hoverBridge.hidden = false;
  }

  function positionPopover(anchor) {
    if (!anchor?.isConnected || popover.hidden) {
      hideHoverBridge();
      return;
    }
    const viewportWidth = window.innerWidth || documentRef.documentElement?.clientWidth || 0;
    const viewportHeight = window.innerHeight || documentRef.documentElement?.clientHeight || 0;
    if (viewportWidth <= ITEM_CARD_MOBILE_BREAKPOINT_PX) {
      popover.style.left = '';
      popover.style.top = '';
      hideHoverBridge();
      return;
    }
    const anchorRect = anchor.getBoundingClientRect();
    const measuredRect = popover.getBoundingClientRect();
    const cardWidth = popover.offsetWidth || measuredRect.width;
    const cardHeight = popover.offsetHeight || measuredRect.height;
    const gap = 10;
    const margin = 10;
    let left = anchorRect.right + gap;
    if (left + cardWidth > viewportWidth - margin) {
      left = anchorRect.left - cardWidth - gap;
    }
    left = Math.max(margin, Math.min(left, viewportWidth - cardWidth - margin));
    let top = anchorRect.top + (anchorRect.height - cardHeight) / 2;
    top = Math.max(margin, Math.min(top, viewportHeight - cardHeight - margin));
    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
    positionHoverBridge(anchor);
  }

  function renderCard(model) {
    renderedElement?.setAttribute('aria-expanded', 'false');
    popover.replaceChildren();
    popover.dataset.itemCardContext = model.context;
    popover.dataset.itemCardKey = model.key;
    popover.hidden = false;
    popover.style.visibility = 'hidden';

    const card = createElement(documentRef, 'article', 'item-detail-card');
    card.dataset.itemCardContext = model.context;
    card.dataset.itemCardKey = model.key;
    renderedElement = card;

    const closeButton = createElement(documentRef, 'button', 'item-card-close', '×');
    closeButton.type = 'button';
    closeButton.dataset.itemCardClose = 'true';
    closeButton.setAttribute('aria-label', '关闭物品详情');
    closeButton.addEventListener('click', () => {
      closeAndRestoreFocus('close-button');
    });
    card.append(closeButton);

    const header = createElement(documentRef, 'header', 'item-card-detail-header');
    const iconFrame = createElement(documentRef, 'div', 'item-card-detail-icon');
    iconFrame.append(createIconElement(iconFactory, model, documentRef));
    const heading = createElement(documentRef, 'div', 'item-card-detail-heading');
    heading.append(
      createElement(documentRef, 'p', 'item-card-kicker', model.contextLabel),
      createElement(documentRef, 'h3', '', model.name),
      createElement(documentRef, 'p', 'item-card-meta', model.meta.join(' · ')),
    );
    heading.querySelector('h3').id = 'itemCardTitle';
    header.append(iconFrame, heading);
    card.append(header);

    if (model.status.length > 0) {
      const badges = createElement(documentRef, 'div', 'item-card-status-list');
      for (const item of model.status) {
        const badge = createElement(documentRef, 'span', 'item-card-status');
        badge.append(
          createElement(documentRef, 'small', '', item.label),
          createElement(documentRef, 'strong', '', item.value),
        );
        badges.append(badge);
      }
      card.append(badges);
    }

    const stats = createElement(documentRef, 'dl', 'item-card-stat-list');
    if (model.statRows.length === 0) {
      stats.append(createElement(documentRef, 'p', 'item-card-empty-stat', '无直接战斗属性'));
    } else {
      for (const row of model.statRows) {
        appendMetaRow(documentRef, stats, row.label, row.value);
      }
    }
    card.append(stats);

    if (model.notes.length > 0) {
      const notes = createElement(documentRef, 'div', 'item-card-notes');
      for (const note of model.notes) {
        notes.append(createElement(documentRef, 'p', '', note));
      }
      card.append(notes);
    }

    const footer = createElement(documentRef, 'footer', 'item-card-actions');
    let quantityInput = null;
    if (model.quantityControl) {
      const quantity = createElement(documentRef, 'label', 'item-card-quantity');
      quantity.append(createElement(documentRef, 'span', '', '数量'));
      quantityInput = createElement(documentRef, 'input', '');
      quantityInput.type = 'number';
      quantityInput.min = String(model.quantityControl.min);
      quantityInput.max = String(model.quantityControl.max);
      quantityInput.value = String(model.quantityControl.value);
      quantityInput.setAttribute('aria-label', model.quantityControl.label);
      quantityInput.dataset.itemCardQuantity = 'true';
      quantity.append(quantityInput);
      footer.append(quantity);
    }
    if (model.actions.length === 0) {
      footer.append(createElement(documentRef, 'p', 'item-card-no-action', '当前没有可执行操作'));
    }
    for (const action of model.actions) {
      const button = createElement(documentRef, 'button', 'item-card-action', action.label);
      button.type = 'button';
      button.dataset.itemCardAction = action.kind;
      if (action.slot) button.dataset.equipmentSlot = action.slot;
      button.disabled = Boolean(action.disabled);
      button.addEventListener('click', () => {
        const result = onAction(action, {
          button,
          input: quantityInput,
        });
        if (result && typeof result.catch === 'function') {
          result.catch((error) => console.error('item-card action failed', error));
        }
        closeAndRestoreFocus('action');
      });
      footer.append(button);
    }
    card.append(footer);
    popover.append(card);

    positionPopover(interaction.getActive()?.anchor);
    popover.style.visibility = '';
  }

  function handleInteractionChange({ active, previousActive }) {
    if (previousActive?.anchor && previousActive.anchor !== active?.anchor) {
      setExpanded(previousActive.anchor, false);
    }
    if (!active) {
      setExpanded(previousActive?.anchor, false);
      popover.hidden = true;
      popover.replaceChildren();
      renderedElement = null;
      hideHoverBridge();
      return;
    }
    setExpanded(active.anchor, true);
    renderCard(active.model);
  }

  function closeAndRestoreFocus(reason) {
    const anchor = interaction.getActive()?.anchor;
    const closed = interaction.close(reason);
    if (closed && anchor?.isConnected && typeof anchor.focus === 'function') {
      suppressFocusPreview = true;
      anchor.focus({ preventScroll: true });
      queueMicrotask(() => {
        suppressFocusPreview = false;
      });
    }
    return closed;
  }

  function handleOutsidePointer(event) {
    const active = interaction.getActive();
    if (!active) return;
    if (popover.contains(event.target) || active.anchor.contains(event.target)) return;
    interaction.close('outside');
  }

  function handleEscape(event) {
    if (event.key !== 'Escape' || !interaction.getActive()) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    closeAndRestoreFocus('escape');
    return true;
  }

  function handleViewportChange() {
    interaction.closeIfDetached();
    const active = interaction.getActive();
    if (active) positionPopover(active.anchor);
    else hideHoverBridge();
  }

  function createTile(model, {
    className = '',
    slotLabel = '',
    dataset = {},
  } = {}) {
    const tile = createElement(
      documentRef,
      'button',
      ['item-card-tile', className].filter(Boolean).join(' '),
    );
    tile.type = 'button';
    tile.dataset.itemCardTrigger = model.context;
    tile.dataset.itemCardKey = model.key;
    tile.dataset.itemId = String(model.itemId);
    tile.dataset.itemName = model.name;
    tile.dataset.itemContext = model.context;
    tileModels.set(tile, model);
    for (const [key, value] of Object.entries(dataset)) {
      if (value !== null && value !== undefined) tile.dataset[key] = String(value);
    }
    tile.setAttribute('aria-haspopup', 'dialog');
    tile.setAttribute('aria-expanded', 'false');
    tile.setAttribute(
      'aria-label',
      [
        model.name,
        model.quantity > 1 ? `数量 ${model.quantity}` : null,
        model.equippedSlotLabel ? `已装备于${model.equippedSlotLabel}` : null,
        '悬停、聚焦或点击查看详情',
      ].filter(Boolean).join('，'),
    );

    const iconFrame = createElement(documentRef, 'span', 'item-card-tile-icon');
    iconFrame.append(createIconElement(iconFactory, model, documentRef));
    tile.append(iconFrame);

    if (slotLabel) {
      tile.append(createElement(documentRef, 'span', 'item-card-tile-slot', slotLabel));
    }
    if (model.tileBadges.quantity) {
      tile.append(
        createElement(
          documentRef,
          'span',
          'item-card-tile-badge is-quantity',
          model.tileBadges.quantity,
        ),
      );
    }
    if (model.tileBadges.status) {
      tile.append(
        createElement(
          documentRef,
          'span',
          'item-card-tile-badge is-status',
          model.tileBadges.status,
        ),
      );
    }

    tile.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      interaction.preview(model, tile);
    });
    tile.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'touch') return;
      interaction.leaveCard();
    });
    tile.addEventListener('focus', () => {
      if (suppressFocusPreview) return;
      interaction.preview(model, tile);
    });
    tile.addEventListener('blur', (event) => {
      if (event.relatedTarget && popover.contains(event.relatedTarget)) return;
      interaction.leaveCard();
    });
    tile.addEventListener('click', () => {
      interaction.toggle(model, tile);
    });
    return tile;
  }

  popover.addEventListener('pointerenter', () => interaction.enterCard());
  popover.addEventListener('pointerleave', () => interaction.leaveCard());
  hoverBridge.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    interaction.enterCard();
  });
  hoverBridge.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'touch') return;
    interaction.leaveCard();
  });
  popover.addEventListener('focusin', () => interaction.enterCard());
  popover.addEventListener('focusout', (event) => {
    const active = interaction.getActive();
    if (active?.anchor === event.relatedTarget || popover.contains(event.relatedTarget)) return;
    interaction.scheduleClose();
  });
  documentRef.addEventListener('pointerdown', handleOutsidePointer, true);
  window.addEventListener('keydown', handleEscape, true);
  window.addEventListener('resize', handleViewportChange);
  documentRef.addEventListener('scroll', handleViewportChange, true);

  function close(reason = 'api') {
    return interaction.close(reason);
  }

  function openTile(tile) {
    if (!tile || !tile.isConnected) return false;
    const model = tileModels.get(tile);
    if (!model) return false;
    const active = interaction.getActive();
    if (
      active?.anchor === tile
      && active?.model?.key === model.key
      && interaction.isPinned()
    ) {
      return true;
    }
    interaction.toggle(model, tile);
    return interaction.isOpen();
  }

  function destroy() {
    interaction.destroy();
    hoverBridge.remove();
    documentRef.removeEventListener('pointerdown', handleOutsidePointer, true);
    window.removeEventListener('keydown', handleEscape, true);
    window.removeEventListener('resize', handleViewportChange);
    documentRef.removeEventListener('scroll', handleViewportChange, true);
    popover.hidden = true;
    popover.replaceChildren();
  }

  return {
    createTile,
    close,
    openTile,
    destroy,
    isOpen: interaction.isOpen,
    isPinned: interaction.isPinned,
    getActive: interaction.getActive,
  };
}
