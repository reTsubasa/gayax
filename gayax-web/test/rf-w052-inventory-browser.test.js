import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W052_INVENTORY_BROWSER_SCHEMA,
  RF_W052_INVENTORY_FIXTURE,
  assertInventoryFixtureContracts,
  inspectRfW052InventoryIntegration,
  parseRfW052InventoryBrowserCliArgs,
  summarizeTravelArrivedFrame,
} from '../scripts/qa-rf-w052-inventory-browser.mjs';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const defaultOutputPath = path.join(
  webRoot,
  'output',
  'forward-rf-w052-inventory-browser',
  'browser-witness.json',
);
const defaultScreenshotDirectory = path.join(
  webRoot,
  'output',
  'forward-rf-w052-inventory-browser',
  'screenshots',
);

test('RF-W052 inventory browser CLI defaults and validates options', () => {
  assert.equal(
    RF_W052_INVENTORY_BROWSER_SCHEMA,
    'gayax-rf-w052-inventory-browser-witness-v1',
  );
  assert.deepEqual(parseRfW052InventoryBrowserCliArgs([]), {
    help: false,
    write: false,
    outputPath: defaultOutputPath,
    screenshotDirectory: defaultScreenshotDirectory,
  });
  assert.equal(parseRfW052InventoryBrowserCliArgs(['--help']).help, true);
  assert.equal(parseRfW052InventoryBrowserCliArgs(['--write']).write, true);
  assert.equal(
    parseRfW052InventoryBrowserCliArgs([
      '--write',
      '--output',
      'tmp/witness.json',
      '--screenshots',
      'tmp/shots',
    ]).outputPath.endsWith(path.join('tmp', 'witness.json')),
    true,
  );
  assert.throws(
    () => parseRfW052InventoryBrowserCliArgs('--write'),
    /argv must be an array/u,
  );
  assert.throws(
    () => parseRfW052InventoryBrowserCliArgs(['--output']),
    /requires a directory or file path/u,
  );
  assert.throws(
    () => parseRfW052InventoryBrowserCliArgs(['--write', '--write']),
    /duplicate argument/u,
  );
  assert.throws(
    () => parseRfW052InventoryBrowserCliArgs(['--help', '--write']),
    /cannot be combined/u,
  );
  assert.throws(
    () => parseRfW052InventoryBrowserCliArgs(['--bogus']),
    /unknown argument/u,
  );
});

test('inventory fixture has one supported scroll, one unsupported scroll and one discardable equipment', () => {
  const fixture = assertInventoryFixtureContracts();
  assert.equal(fixture.scrollPlan.kind, 'teleport-scroll');
  assert.equal(
    fixture.scrollPlan.targetWorldId,
    RF_W052_INVENTORY_FIXTURE.targetWorldId,
  );
  assert.equal(
    fixture.unsupportedPlan.code,
    RF_W052_INVENTORY_FIXTURE.unsupportedConsumable.code,
  );
  assert.equal(fixture.scroll.id, 1692);
  assert.equal(fixture.unsupported.id, 1761);
  assert.equal(fixture.equipment.id, 11309);
});

test('current Card and game-app integration guards use, discard confirmation and equipped protection', () => {
  const integration = inspectRfW052InventoryIntegration({
    itemCardSource: fs.readFileSync(
      path.join(webRoot, 'public', 'item-card.js'),
      'utf8',
    ),
    gameAppSource: fs.readFileSync(
      path.join(webRoot, 'public', 'game-app.js'),
      'utf8',
    ),
  });
  assert.deepEqual(integration, {
    useActionGated: true,
    discardActionUnguardedByEquipped: true,
    useSendsExpectedQuantity: true,
    discardRequiresConfirmAndApi: true,
    effectiveSlotMappingPreserved: true,
    integrated: true,
  });
  assert.equal(
    inspectRfW052InventoryIntegration().integrated,
    false,
  );
});

test('travel.arrived witness summary preserves arrival evidence without embedding the world snapshot', () => {
  const summarized = summarizeTravelArrivedFrame({
    v: 1,
    type: 'travel.arrived',
    seq: 42,
    payload: {
      selfId: 7,
      self: {
        id: 7,
        name: 'Tester',
        x: 5560,
        y: 6060,
        z: -31.3,
        grounded: true,
        appearance: { lookcodes: [1, 2, 3] },
      },
      world: { id: '299', name: '辽野之国', objects: [1, 2, 3] },
      players: [{ id: 7 }, { id: 8 }],
      mobs: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }],
      travel: { huge: true },
    },
  });
  assert.deepEqual(summarized, {
    v: 1,
    type: 'travel.arrived',
    seq: 42,
    payload: {
      selfId: 7,
      self: {
        id: 7,
        name: 'Tester',
        x: 5560,
        y: 6060,
        z: -31.3,
        grounded: true,
      },
      world: { id: '299', name: '辽野之国' },
      playerCount: 2,
      mobCount: 4,
      omittedPayloadFields: ['self.appearance', 'players', 'mobs'],
    },
  });
});
