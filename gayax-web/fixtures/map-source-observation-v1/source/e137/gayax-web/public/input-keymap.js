export const WEB_KEYMAP_EVIDENCE = Object.freeze({
  originalSlotModel: 'A-original-character-init-10-zero-based-shortcut-slots',
  physicalBindings: 'web-compatible-unverified-original-client-scan-codes',
  originalArrowCodes: 'A-original-key-state-arrow-up-down-left-right-captured',
  fixedEntries: 'unconfirmed-65001-65002-65006-65005-action-semantics',
  originalSeparateWindows:
    'A-original-gayax-ini-separate-shortcut-equipment-skill-bag-windows',
});

export const HOTBAR_SLOT_COUNT = 10;
export const HOTBAR_KEY_CODES = Object.freeze([
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Digit5',
  'Digit6',
  'Digit7',
  'Digit8',
  'Digit9',
  'Digit0',
]);

export const MOVEMENT_KEY_DIRECTIONS = Object.freeze({
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'backward',
  ArrowDown: 'backward',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
});

export const PANEL_KEY_BINDINGS = Object.freeze({
  KeyC: 'character',
  KeyI: 'inventory',
  KeyB: 'inventory',
  KeyK: 'skills',
  KeyQ: 'quests',
  KeyJ: 'quests',
  KeyM: 'world',
});

export const WEB_SHORTCUT_HELP = Object.freeze([
  Object.freeze({ keys: ['W', 'A', 'S', 'D'], label: '移动' }),
  Object.freeze({ keys: ['1', '…', '0'], label: '快捷栏 10 槽' }),
  Object.freeze({ keys: ['Tab'], label: '切换目标' }),
  Object.freeze({ keys: ['F'], label: '交互 / 进入传送' }),
  Object.freeze({ keys: ['C'], label: '角色（可与背包并存）' }),
  Object.freeze({ keys: ['I', 'B'], label: '背包（可与角色并存）' }),
  Object.freeze({ keys: ['K'], label: '技能与技能经验' }),
  Object.freeze({ keys: ['Q', 'J'], label: '任务' }),
  Object.freeze({ keys: ['M'], label: '地图' }),
  Object.freeze({ keys: ['Space'], label: '跳跃' }),
  Object.freeze({ keys: ['Enter'], label: '聊天' }),
  Object.freeze({ keys: ['Esc'], label: '关闭最上层窗口' }),
]);

const HOTBAR_SLOT_BY_CODE = new Map(
  HOTBAR_KEY_CODES.map((code, slot) => [code, slot]),
);

export function normalizeHotbarSlot(slot) {
  const numericSlot = Number(slot);
  return Number.isSafeInteger(numericSlot)
    && numericSlot >= 0
    && numericSlot < HOTBAR_SLOT_COUNT
    ? numericSlot
    : null;
}

export function hotbarSlotForCode(code) {
  return HOTBAR_SLOT_BY_CODE.get(code) ?? null;
}

export function hotbarKeyLabel(slot) {
  const index = normalizeHotbarSlot(slot);
  if (index === null) return '';
  return String((index + 1) % HOTBAR_SLOT_COUNT);
}

export function panelForCode(code) {
  return PANEL_KEY_BINDINGS[code] ?? null;
}

export function movementDirectionForCode(code) {
  return MOVEMENT_KEY_DIRECTIONS[code] ?? null;
}

export function isTypingKeyboardTarget(target) {
  if (!target || typeof target !== 'object') return false;
  if (target.isContentEditable === true) return true;
  const tagName = String(target.tagName ?? '').toUpperCase();
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName);
}

const INTERACTIVE_ROLES = new Set([
  'button',
  'checkbox',
  'combobox',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'textbox',
]);

export function isInteractiveKeyboardTarget(target) {
  if (!target || typeof target !== 'object') return false;
  if (isTypingKeyboardTarget(target)) return true;
  const tagName = String(target.tagName ?? '').toUpperCase();
  if (['BUTTON', 'A', 'SUMMARY'].includes(tagName)) return true;
  if (
    typeof target.closest === 'function'
    && target.closest(
      'button, a[href], summary, input, textarea, select, [contenteditable="true"], [role="button"], [role="link"], [role="menuitem"], [role="tab"]',
    )
  ) {
    return true;
  }
  const role = String(
    typeof target.getAttribute === 'function'
      ? target.getAttribute('role') ?? ''
      : target.role ?? '',
  ).toLowerCase();
  return INTERACTIVE_ROLES.has(role);
}

export function isComposingKeyboardEvent(event) {
  if (!event || typeof event !== 'object') return false;
  return event.isComposing === true
    || event.key === 'Process'
    || Number(event.keyCode) === 229
    || Number(event.which) === 229;
}

export function resolveKeyboardCommand(event, {
  typingTarget = false,
  modalOpen = false,
  composing = false,
  interactiveTarget = false,
} = {}) {
  if (!event || typeof event !== 'object' || typingTarget) return null;
  if (composing || isComposingKeyboardEvent(event)) return null;
  if (event.defaultPrevented) return null;
  if (event.ctrlKey || event.altKey || event.metaKey) return null;
  const code = String(event.code ?? '');
  if (!code) return null;
  if (modalOpen) return null;

  const direction = movementDirectionForCode(code);
  if (direction) {
    if (interactiveTarget && code.startsWith('Arrow')) return null;
    return Object.freeze({
      type: 'movement',
      code,
      direction,
      allowRepeat: true,
    });
  }
  const panel = panelForCode(code);
  if (panel) {
    return Object.freeze({
      type: 'toggle-panel',
      code,
      panel,
      allowRepeat: false,
    });
  }
  const slot = hotbarSlotForCode(code);
  if (slot !== null) {
    return Object.freeze({
      type: 'hotbar-slot',
      code,
      slot,
      allowRepeat: false,
    });
  }
  if (code === 'KeyF') {
    return Object.freeze({
      type: 'interact',
      code,
      allowRepeat: false,
    });
  }
  if (code === 'Tab') {
    if (interactiveTarget) return null;
    return Object.freeze({
      type: 'next-target',
      code,
      allowRepeat: false,
    });
  }
  if (code === 'Space') {
    if (interactiveTarget) return null;
    return Object.freeze({
      type: 'jump',
      code,
      allowRepeat: false,
    });
  }
  if (code === 'Enter') {
    if (interactiveTarget) return null;
    return Object.freeze({
      type: 'focus-chat',
      code,
      allowRepeat: false,
    });
  }
  if (code === 'Escape') {
    return Object.freeze({
      type: 'escape',
      code,
      allowRepeat: false,
    });
  }
  return null;
}
