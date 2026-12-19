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

test('inventory fixture has supported teleport/reset scrolls, fail-closed firecracker and discardable equipment', () => {
  const fixture = assertInventoryFixtureContracts();
  assert.equal(fixture.scrollPlan.kind, 'teleport-scroll');
  assert.equal(
    fixture.scrollPlan.targetWorldId,
    RF_W052_INVENTORY_FIXTURE.targetWorldId,
  );
  assert.equal(fixture.resetSkillPlan.kind, 'reset-skill-scroll');
  assert.equal(fixture.resetSkillPlan.effectKind, 'reset-skill');
  assert.equal(fixture.resetSkillPlan.artId, 10101);
  assert.equal(fixture.resetSkillPlan.castingTimeMs, 3_000);
  assert.equal(fixture.resetSkillPlan.cooldownMs, 0);
  assert.equal(fixture.resetSkillPlan.mpCost, 0);
  assert.equal(fixture.resetSkillPlan.spCost, 0);
  assert.equal(fixture.resetSkillPlan.effect.effect1, 109);
  assert.equal(fixture.resetSkillPlan.effect.target, 'self-player');
  assert.equal(fixture.resetSkillPlan.effect.skillEntryCount, 80);
  assert.deepEqual(fixture.resetSkillPlan.effect.learnedSkillsAfter, []);
  assert.equal(fixture.resetSkillPlan.effect.goldCost, 0);
  assert.equal(fixture.firecrackerPlan.ok, false);
  assert.equal(
    fixture.firecrackerPlan.code,
    RF_W052_INVENTORY_FIXTURE.firecracker.code,
  );
  assert.equal(fixture.firecrackerPlan.artId, 10056);
  assert.equal(fixture.firecrackerPlan.effect1, null);
  assert.equal(Object.hasOwn(fixture.firecrackerPlan, 'feedback'), false);
  assert.equal(Object.hasOwn(fixture.firecrackerPlan, 'castingTimeMs'), false);
  assert.equal(Object.hasOwn(fixture.firecrackerPlan, 'kind'), false);
  assert.equal(
    fixture.unsupportedPlan.code,
    RF_W052_INVENTORY_FIXTURE.unsupportedConsumable.code,
  );
  assert.equal(fixture.scroll.id, 1692);
  assert.equal(fixture.resetSkill.id, 1984);
  assert.equal(fixture.firecracker.id, 1761);
  assert.equal(fixture.unsupported.id, 1669);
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
