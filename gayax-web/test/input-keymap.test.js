import test from 'node:test';
import assert from 'node:assert/strict';

import {
  HOTBAR_KEY_CODES,
  HOTBAR_SLOT_COUNT,
  MOVEMENT_KEY_DIRECTIONS,
  WEB_KEYMAP_EVIDENCE,
  WEB_SHORTCUT_HELP,
  hotbarKeyLabel,
  hotbarSlotForCode,
  isComposingKeyboardEvent,
  isInteractiveKeyboardTarget,
  isTypingKeyboardTarget,
  panelForCode,
  resolveKeyboardCommand,
} from '../public/input-keymap.js';

test('original 10-slot shortcut model maps physical keys one-to-one', () => {
  assert.equal(HOTBAR_SLOT_COUNT, 10);
  assert.equal(WEB_KEYMAP_EVIDENCE.originalSlotModel.includes('10-zero-based'), true);
  assert.deepEqual(
    HOTBAR_KEY_CODES.map(hotbarSlotForCode),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  assert.deepEqual(
    Array.from({ length: 10 }, (_, slot) => hotbarKeyLabel(slot)),
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  );
});

test('keyboard command resolution covers movement, panels and actions', () => {
  assert.deepEqual(
    resolveKeyboardCommand({ code: 'KeyW' }),
    { type: 'movement', code: 'KeyW', direction: 'forward', allowRepeat: true },
  );
  assert.equal(resolveKeyboardCommand({ code: 'KeyC' }).panel, 'character');
  assert.equal(resolveKeyboardCommand({ code: 'KeyI' }).panel, 'inventory');
  assert.equal(resolveKeyboardCommand({ code: 'KeyB' }).panel, 'inventory');
  assert.equal(resolveKeyboardCommand({ code: 'KeyK' }).panel, 'skills');
  assert.equal(resolveKeyboardCommand({ code: 'KeyQ' }).panel, 'quests');
  assert.equal(resolveKeyboardCommand({ code: 'KeyJ' }).panel, 'quests');
  assert.equal(resolveKeyboardCommand({ code: 'KeyM' }).panel, 'world');
  assert.equal(resolveKeyboardCommand({ code: 'KeyF' }).type, 'interact');
  assert.equal(resolveKeyboardCommand({ code: 'Tab' }).type, 'next-target');
  assert.deepEqual(
    resolveKeyboardCommand({ code: 'Space' }),
    { type: 'jump', code: 'Space', allowRepeat: false },
  );
  assert.equal(resolveKeyboardCommand({ code: 'Enter' }).type, 'focus-chat');
  assert.equal(resolveKeyboardCommand({ code: 'Escape' }).type, 'escape');
});

test('keyboard resolution ignores typing, modifiers and modal takeover', () => {
  assert.equal(resolveKeyboardCommand({ code: 'KeyC' }, { typingTarget: true }), null);
  assert.equal(resolveKeyboardCommand({ code: 'KeyC', ctrlKey: true }), null);
  assert.equal(resolveKeyboardCommand({ code: 'KeyC', altKey: true }), null);
  assert.equal(resolveKeyboardCommand({ code: 'KeyC', metaKey: true }), null);
  assert.equal(resolveKeyboardCommand({ code: 'KeyC' }, { modalOpen: true }), null);
  assert.equal(resolveKeyboardCommand({ code: 'UnknownKey' }), null);
});

test('keyboard resolution yields to IME composition and native interactive controls', () => {
  assert.equal(isComposingKeyboardEvent({ isComposing: true }), true);
  assert.equal(isComposingKeyboardEvent({ keyCode: 229 }), true);
  assert.equal(isComposingKeyboardEvent({ key: 'Process' }), true);
  assert.equal(isComposingKeyboardEvent({ keyCode: 13 }), false);
  assert.equal(resolveKeyboardCommand({ code: 'KeyW', isComposing: true }), null);
  assert.equal(resolveKeyboardCommand({ code: 'Enter', keyCode: 229 }), null);
  assert.equal(resolveKeyboardCommand({ code: 'Space', key: 'Process' }), null);
  assert.equal(resolveKeyboardCommand({ code: 'KeyW' }, { composing: true }), null);
  assert.equal(resolveKeyboardCommand({ code: 'KeyC', defaultPrevented: true }), null);

  assert.equal(isInteractiveKeyboardTarget({ tagName: 'BUTTON' }), true);
  assert.equal(isInteractiveKeyboardTarget({ tagName: 'A' }), true);
  assert.equal(
    isInteractiveKeyboardTarget({
      tagName: 'DIV',
      getAttribute: (name) => (name === 'role' ? 'button' : null),
    }),
    true,
  );
  assert.equal(isInteractiveKeyboardTarget({ tagName: 'DIV' }), false);
  assert.equal(
    resolveKeyboardCommand({ code: 'Space' }, { interactiveTarget: true }),
    null,
  );
  assert.equal(
    resolveKeyboardCommand({ code: 'Enter' }, { interactiveTarget: true }),
    null,
  );
  assert.equal(
    resolveKeyboardCommand({ code: 'Tab' }, { interactiveTarget: true }),
    null,
  );
  assert.equal(
    resolveKeyboardCommand({ code: 'ArrowUp' }, { interactiveTarget: true }),
    null,
  );
  assert.deepEqual(
    resolveKeyboardCommand({ code: 'KeyF' }, { interactiveTarget: true }),
    { type: 'interact', code: 'KeyF', allowRepeat: false },
  );
  assert.equal(
    resolveKeyboardCommand({ code: 'KeyW' }, { interactiveTarget: true }).type,
    'movement',
  );
  assert.equal(
    resolveKeyboardCommand({ code: 'KeyC' }, { interactiveTarget: true }).type,
    'toggle-panel',
  );
});

test('Space help identifies jump and no longer advertises basic attack', () => {
  assert.deepEqual(
    WEB_SHORTCUT_HELP.find(({ keys }) => keys.includes('Space')),
    { keys: ['Space'], label: '跳跃' },
  );
  assert.equal(
    WEB_SHORTCUT_HELP.some(({ label }) => label.includes('普通攻击')),
    false,
  );
});

test('typing target and mapping tables expose stable helpers', () => {
  assert.equal(isTypingKeyboardTarget({ tagName: 'input' }), true);
  assert.equal(isTypingKeyboardTarget({ isContentEditable: true }), true);
  assert.equal(isTypingKeyboardTarget({ tagName: 'BUTTON' }), false);
  assert.equal(Object.keys(MOVEMENT_KEY_DIRECTIONS).length, 8);
  assert.equal(panelForCode('KeyK'), 'skills');
  assert.equal(panelForCode('KeyZ'), null);
});
