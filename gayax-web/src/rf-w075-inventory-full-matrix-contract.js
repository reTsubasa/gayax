import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

export const RF_W075_CONTRACT = Object.freeze({
  schema: 'gayax-rf-w075-inventory-full-matrix-browser-v1',
  workItem: 'RF-W075',
  issue: '#202',
  round: 178,
  webVersion: '0.5.9',
  originalEvidence: Object.freeze([
    'E170',
    'E174',
    'E176',
    'E178',
    'E188',
  ]),
  account: Object.freeze({
    username: 'demo_player',
    userId: 1,
    characterId: 10,
    characterName: '123123',
  }),
  assertions: Object.freeze({
    total: 14,
    passed: 14,
    failed: 0,
    skipped: 0,
  }),
  cardCounts: Object.freeze({
    equipped: 7,
    usableConsumables: 4,
    failClosedConsumables: 1,
    equippableUnequipped: 8,
    discardable: 17,
  }),
  scenarioIds: Object.freeze([
    'released-baseline',
    'full-card-matrix',
    'equipped-api-protection',
    'accessory-equip-unequip-discard',
    'bracelet-equip-unequip-discard',
    'firecracker-fail-closed-discard',
    'shield-cancel-confirm',
    'discard-error-recovery',
    'shield-discard',
    'same-name-pointer-transit-discard',
    'supported-scroll-use',
    'reconnect-persistence',
    'narrow-scroll-and-discard',
    'diagnostics-clean',
  ]),
  initialInventoryRows: 24,
  finalInventoryRows: 18,
  mobileRemainingRows: 17,
  removedInventoryIds: Object.freeze([158, 160, 161, 163, 164, 321]),
  remainingScytheIds: Object.freeze([165, 166, 167, 168]),
  remainingScrollIds: Object.freeze([322, 323, 324]),
  screenshotFiles: Object.freeze([
    '01-v059-full-inventory-desktop.png',
    '02-necklace-equipment-card.png',
    '03-shield-equipment-card-bottom-row.png',
    '04-necklace-equipped.png',
    '05-bracelet-wrist-left-equipped.png',
    '06-firecracker-discarded.png',
    '07-discard-error-recovery.png',
    '08-same-name-scythe-discarded.png',
    '09-scroll-consumed-and-travelled.png',
    '10-reconnected-persistence.png',
    '11-narrow-scroll-card.png',
  ]),
});

const SHA256_PATTERN = /^[a-f0-9]{64}$/u;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

export function sha256Buffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export function sha256File(filePath) {
  return sha256Buffer(fs.readFileSync(filePath));
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function addMismatch(mismatches, code, details = {}) {
  mismatches.push({ code, ...details });
}

function checkEqual(mismatches, code, actual, expected) {
  if (!isDeepStrictEqual(actual, expected)) {
    addMismatch(mismatches, code, { actual, expected });
  }
}

function checkTruthy(mismatches, code, value) {
  if (!value) addMismatch(mismatches, code);
}

function matchesSubset(actual, expected) {
  if (isObject(expected)) {
    return isObject(actual)
      && Object.entries(expected).every(([key, value]) => (
        matchesSubset(actual[key], value)
      ));
  }
  if (Array.isArray(expected)) {
    return Array.isArray(actual)
      && actual.length === expected.length
      && expected.every((value, index) => (
        matchesSubset(actual[index], value)
      ));
  }
  return isDeepStrictEqual(actual, expected);
}

function checkPositiveInteger(mismatches, code, value) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    addMismatch(mismatches, code, { actual: value });
  }
}

function sortedNumbers(values) {
  return Array.isArray(values)
    ? values.filter((value) => Number.isSafeInteger(value)).slice().sort(
      (left, right) => left - right,
    )
    : null;
}

function checkFrame(mismatches, code, frame, expected) {
  if (!isObject(frame)) {
    addMismatch(mismatches, code);
    return;
  }
  checkEqual(mismatches, `${code}-type`, frame.type, expected.type);
  for (const [field, value] of Object.entries(expected.payload)) {
    checkTruthy(
      mismatches,
      `${code}-payload-${field}`,
      matchesSubset(frame.payload?.[field], value),
    );
  }
}

function verifySourceDb(witness, mismatches, {
  sourceDbPath = null,
  verifyFiles = true,
} = {}) {
  const sourceDb = witness?.fixture?.sourceDb;
  const summary = {
    path: typeof sourceDb?.path === 'string' ? sourceDb.path : null,
    bytes: sourceDb?.bytes ?? null,
    sha256: sourceDb?.sha256 ?? null,
    verified: false,
  };
  if (!isObject(sourceDb)) {
    addMismatch(mismatches, 'source-db-missing');
    return summary;
  }
  checkPositiveInteger(mismatches, 'source-db-bytes-invalid', sourceDb.bytes);
  if (!SHA256_PATTERN.test(sourceDb.sha256 ?? '')) {
    addMismatch(mismatches, 'source-db-sha256-invalid');
  }
  checkEqual(
    mismatches,
    'source-db-isolated-copy-hash-mismatch',
    sourceDb.isolatedCopySha256,
    sourceDb.sha256,
  );
  checkEqual(
    mismatches,
    'source-db-after-hash-mismatch',
    sourceDb.sourceHashAfter,
    sourceDb.sha256,
  );
  checkEqual(
    mismatches,
    'source-db-source-unchanged-flag',
    sourceDb.sourceUnchanged,
    true,
  );
  checkEqual(
    mismatches,
    'source-db-opened-for-writing-flag',
    sourceDb.sourceOpenedForWriting,
    false,
  );
  if (!verifyFiles) return summary;

  const targetPath = sourceDbPath
    ?? (typeof sourceDb.path === 'string' && sourceDb.path ? sourceDb.path : null);
  if (!targetPath) {
    addMismatch(mismatches, 'source-db-path-missing');
    return summary;
  }
  let resolvedPath;
  try {
    resolvedPath = path.resolve(targetPath);
    summary.path = resolvedPath;
    const bytes = fs.statSync(resolvedPath).size;
    const sha256 = sha256File(resolvedPath);
    checkEqual(mismatches, 'source-db-file-bytes-mismatch', bytes, sourceDb.bytes);
    checkEqual(
      mismatches,
      'source-db-file-sha256-mismatch',
      sha256,
      sourceDb.sha256,
    );
    summary.verified = bytes === sourceDb.bytes && sha256 === sourceDb.sha256;
  } catch {
    addMismatch(mismatches, 'source-db-file-unreadable', {
      path: resolvedPath ?? targetPath,
    });
  }
  return summary;
}

function verifyScreenshots(witness, mismatches, {
  witnessPath = null,
  screenshotDirectory = null,
  verifyFiles = true,
} = {}) {
  const screenshots = Array.isArray(witness?.screenshots)
    ? witness.screenshots
    : [];
  const summary = {
    expected: RF_W075_CONTRACT.screenshotFiles.length,
    actual: screenshots.length,
    directory: null,
    verifiedFiles: 0,
    bytesTotal: 0,
  };
  checkEqual(
    mismatches,
    'screenshot-filename-list-mismatch',
    screenshots.map((entry) => entry?.file),
    [...RF_W075_CONTRACT.screenshotFiles],
  );

  let directory = null;
  if (screenshotDirectory) {
    directory = path.resolve(screenshotDirectory);
  } else if (witnessPath) {
    directory = path.join(path.dirname(path.resolve(witnessPath)), 'screenshots');
  }
  summary.directory = directory;
  if (verifyFiles && !directory) {
    addMismatch(mismatches, 'screenshot-directory-missing');
  }

  for (const entry of screenshots) {
    if (!isObject(entry)) {
      addMismatch(mismatches, 'screenshot-entry-invalid');
      continue;
    }
    if (
      typeof entry.file !== 'string'
      || path.basename(entry.file) !== entry.file
    ) {
      addMismatch(mismatches, 'screenshot-filename-invalid', {
        file: entry.file ?? null,
      });
      continue;
    }
    checkPositiveInteger(
      mismatches,
      'screenshot-bytes-invalid',
      entry.bytes,
    );
    if (!SHA256_PATTERN.test(entry.sha256 ?? '')) {
      addMismatch(mismatches, 'screenshot-sha256-invalid', {
        file: entry.file,
      });
    }
    if (typeof entry.bytes === 'number' && entry.bytes > 0) {
      summary.bytesTotal += entry.bytes;
    }
    if (!verifyFiles || !directory) continue;
    const filePath = path.join(directory, entry.file);
    try {
      const stats = fs.statSync(filePath);
      if (!stats.isFile()) {
        addMismatch(mismatches, 'screenshot-not-file', { file: entry.file });
        continue;
      }
      const buffer = fs.readFileSync(filePath);
      const sha256 = sha256Buffer(buffer);
      checkEqual(
        mismatches,
        'screenshot-file-bytes-mismatch',
        buffer.length,
        entry.bytes,
      );
      checkEqual(
        mismatches,
        'screenshot-file-sha256-mismatch',
        sha256,
        entry.sha256,
      );
      if (!buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
        addMismatch(mismatches, 'screenshot-png-signature-mismatch', {
          file: entry.file,
        });
      }
      if (
        buffer.length === entry.bytes
        && sha256 === entry.sha256
        && buffer.subarray(0, 8).equals(PNG_SIGNATURE)
      ) {
        summary.verifiedFiles += 1;
      }
    } catch {
      addMismatch(mismatches, 'screenshot-file-unreadable', {
        file: entry.file,
      });
    }
  }
  return summary;
}

function scenarioDetails(scenarios) {
  return new Map(
    scenarios
      .filter((entry) => isObject(entry))
      .map((entry) => [entry.id, isObject(entry.details) ? entry.details : {}]),
  );
}

function verifyScenarioDetails(scenarios, mismatches) {
  const details = scenarioDetails(scenarios);
  const get = (id) => details.get(id) ?? {};

  const baseline = get('released-baseline');
  checkEqual(
    mismatches,
    'baseline-character-name',
    baseline.characterName,
    RF_W075_CONTRACT.account.characterName,
  );
  checkEqual(
    mismatches,
    'baseline-inventory-rows',
    baseline.inventoryRows,
    RF_W075_CONTRACT.initialInventoryRows,
  );
  checkEqual(
    mismatches,
    'baseline-character-drawer',
    baseline.characterDrawerVisible,
    true,
  );
  checkEqual(
    mismatches,
    'baseline-inventory-drawer',
    baseline.inventoryDrawerVisible,
    true,
  );
  checkEqual(
    mismatches,
    'baseline-cache-control',
    baseline.gameAppCacheControl,
    'no-cache',
  );

  checkEqual(
    mismatches,
    'full-card-matrix-counts',
    get('full-card-matrix'),
    RF_W075_CONTRACT.cardCounts,
  );
  checkEqual(mismatches, 'equipped-api-status', get('equipped-api-protection').status, 409);
  checkEqual(
    mismatches,
    'equipped-api-code',
    get('equipped-api-protection').code,
    'ITEM_EQUIPPED',
  );
  checkEqual(
    mismatches,
    'equipped-api-inventory-unchanged',
    get('equipped-api-protection').inventoryUnchanged,
    true,
  );

  for (const [id, expectedToast] of [
    ['accessory-equip-unequip-discard', '已丢弃「腐烂银项链」1 件'],
    ['bracelet-equip-unequip-discard', '已丢弃「腐烂银手镯」1 件'],
  ]) {
    const row = get(id);
    checkEqual(mismatches, `${id}-equip-status`, row.equipStatus, 200);
    checkEqual(mismatches, `${id}-unequip-status`, row.unequipStatus, 200);
    checkEqual(mismatches, `${id}-discard-status`, row.discardStatus, 200);
    checkEqual(mismatches, `${id}-toast`, row.toast, expectedToast);
  }
  const shieldDiscard = get('shield-discard');
  checkEqual(mismatches, 'shield-discard-status', shieldDiscard.status, 200);
  checkEqual(
    mismatches,
    'shield-discard-toast',
    shieldDiscard.toast,
    '已丢弃「神殿守护者盾」1 件',
  );

  const firecracker = get('firecracker-fail-closed-discard');
  checkEqual(mismatches, 'firecracker-status', firecracker.status, 200);
  checkEqual(
    mismatches,
    'firecracker-actions',
    firecracker.actionKinds,
    ['discard'],
  );
  checkEqual(
    mismatches,
    'firecracker-toast',
    firecracker.toast,
    '已丢弃「永恒的时间[鞭炮]」1 件',
  );

  const cancel = get('shield-cancel-confirm');
  checkEqual(mismatches, 'shield-cancel-request-sent', cancel.requestSent, false);
  checkEqual(mismatches, 'shield-cancel-item-retained', cancel.itemRetained, true);
  checkEqual(mismatches, 'shield-cancel-card-closed', cancel.cardClosedAfterAction, true);
  checkTruthy(
    mismatches,
    'shield-cancel-confirm-message',
    typeof cancel.confirmMessage === 'string'
      && cancel.confirmMessage.includes('神殿守护者盾')
      && cancel.confirmMessage.includes('永久删除'),
  );

  const recovery = get('discard-error-recovery');
  checkEqual(mismatches, 'discard-error-status', recovery.status, 409);
  checkEqual(
    mismatches,
    'discard-error-toast',
    recovery.toast,
    '物品数量已变化，请刷新背包',
  );
  checkEqual(mismatches, 'discard-error-item-retained', recovery.itemRetained, true);

  const sameName = get('same-name-pointer-transit-discard');
  checkEqual(mismatches, 'same-name-discarded-id', sameName.discardedInventoryId, 164);
  checkEqual(
    mismatches,
    'same-name-remaining-ids',
    sameName.remainingInventoryIds,
    [...RF_W075_CONTRACT.remainingScytheIds],
  );
  checkEqual(
    mismatches,
    'same-name-toast',
    sameName.toast,
    '已丢弃「地下之长柄镰」1 件，背包内还有 4 件',
  );

  const scroll = get('supported-scroll-use');
  checkFrame(mismatches, 'scroll-sent-frame', scroll.sentFrame, {
    type: 'inventory.use',
    payload: { inventoryItemId: 321, expectedQuantity: 1 },
  });
  checkFrame(mismatches, 'scroll-started-frame', scroll.startedFrame, {
    type: 'inventory.use.started',
    payload: { inventoryItemId: 321, itemId: 1692, castingTimeMs: 9_000 },
  });
  checkFrame(mismatches, 'scroll-completed-frame', scroll.completedFrame, {
    type: 'item.cast.completed',
    payload: { inventoryItemId: 321, itemId: 1692, consumed: true },
  });
  checkFrame(mismatches, 'scroll-arrived-frame', scroll.arrivedFrame, {
    type: 'travel.arrived',
    payload: { world: { id: '299' } },
  });
  checkEqual(mismatches, 'scroll-casting-time', scroll.castingTimeMs, 9_000);
  checkEqual(mismatches, 'scroll-consumed', scroll.consumed, true);
  checkEqual(mismatches, 'scroll-arrival-world', scroll.arrivalWorldId, '299');
  checkEqual(mismatches, 'scroll-remaining', scroll.remainingScrolls, 3);

  const reconnect = get('reconnect-persistence');
  checkEqual(
    mismatches,
    'reconnect-initial-rows',
    reconnect.initialRows,
    RF_W075_CONTRACT.initialInventoryRows,
  );
  checkEqual(
    mismatches,
    'reconnect-final-rows',
    reconnect.finalRows,
    RF_W075_CONTRACT.finalInventoryRows,
  );
  checkEqual(
    mismatches,
    'reconnect-removed-ids',
    sortedNumbers(reconnect.removedInventoryIds),
    sortedNumbers(RF_W075_CONTRACT.removedInventoryIds),
  );
  checkEqual(mismatches, 'reconnect-remaining-scythes', reconnect.remainingScythes, 4);
  checkEqual(mismatches, 'reconnect-remaining-scrolls', reconnect.remainingScrolls, 3);

  const narrow = get('narrow-scroll-and-discard');
  checkEqual(mismatches, 'narrow-viewport', narrow.viewport, {
    width: 390,
    height: 600,
  });
  checkEqual(mismatches, 'narrow-target-id', narrow.targetInventoryId, 168);
  checkEqual(
    mismatches,
    'narrow-remaining-rows',
    narrow.remainingRows,
    RF_W075_CONTRACT.mobileRemainingRows,
  );
  checkEqual(
    mismatches,
    'narrow-toast',
    narrow.toast,
    '已丢弃「地下之长柄镰」1 件，背包内还有 3 件',
  );
  checkTruthy(
    mismatches,
    'narrow-scroll-overflow',
    narrow.scrollMetrics?.clientHeight > 0
      && narrow.scrollMetrics?.scrollHeight
        > narrow.scrollMetrics?.clientHeight,
  );
  checkTruthy(
    mismatches,
    'narrow-scroll-advanced',
    narrow.scrollTopBefore === 0
      && narrow.scrollTopAfterOpen > narrow.scrollTopBefore,
  );
  const diagnostics = get('diagnostics-clean');
  checkEqual(mismatches, 'diagnostics-console-errors', diagnostics.consoleErrors, 1);
  checkEqual(mismatches, 'diagnostics-page-errors', diagnostics.pageErrors, 0);
  checkEqual(mismatches, 'diagnostics-request-failures', diagnostics.requestFailures, 0);
  checkEqual(mismatches, 'diagnostics-server-errors', diagnostics.serverErrors, 0);
  checkTruthy(
    mismatches,
    'diagnostics-dialogs',
    diagnostics.dialogs >= 4,
  );
  checkTruthy(
    mismatches,
    'diagnostics-socket-sent',
    diagnostics.socketFramesSent >= 1,
  );
  checkTruthy(
    mismatches,
    'diagnostics-socket-received',
    diagnostics.socketFramesReceived >= 3,
  );
}

function verifyCardMatrix(witness, mismatches) {
  const initialInventory = Array.isArray(witness?.initialInventory)
    ? witness.initialInventory
    : [];
  const cardMatrix = Array.isArray(witness?.cardMatrix)
    ? witness.cardMatrix
    : [];
  checkEqual(
    mismatches,
    'initial-inventory-row-count',
    initialInventory.length,
    RF_W075_CONTRACT.initialInventoryRows,
  );
  checkEqual(
    mismatches,
    'card-matrix-row-count',
    cardMatrix.length,
    RF_W075_CONTRACT.initialInventoryRows,
  );

  const initialById = new Map(
    initialInventory.map((row) => [Number(row?.id), row]),
  );
  if (initialById.size !== initialInventory.length) {
    addMismatch(mismatches, 'initial-inventory-duplicate-id');
  }
  checkEqual(
    mismatches,
    'card-matrix-id-set',
    sortedNumbers(cardMatrix.map((row) => Number(row?.inventoryItemId))),
    sortedNumbers(initialInventory.map((row) => Number(row?.id))),
  );

  for (const row of cardMatrix) {
    const source = initialById.get(Number(row?.inventoryItemId));
    checkEqual(
      mismatches,
      `card-item-id-${row?.inventoryItemId}`,
      row?.itemId,
      source?.itemId,
    );
    checkEqual(
      mismatches,
      `card-equipped-slot-${row?.inventoryItemId}`,
      row?.equippedSlot ?? null,
      source?.equippedSlot ?? null,
    );
    checkTruthy(
      mismatches,
      `card-name-${row?.inventoryItemId}`,
      typeof row?.name === 'string' && row.name.length > 0,
    );
    checkTruthy(
      mismatches,
      `card-actions-${row?.inventoryItemId}`,
      Array.isArray(row?.actionKinds) && row.actionKinds.length > 0,
    );
    if (row?.equippedSlot) {
      checkEqual(
        mismatches,
        `card-equipped-actions-${row?.inventoryItemId}`,
        row.actionKinds,
        ['unequip'],
      );
    }
    if (row?.itemId === 1761) {
      checkEqual(
        mismatches,
        'card-firecracker-actions',
        row.actionKinds,
        ['discard'],
      );
    }
    if (row?.itemId === 1692) {
      checkEqual(
        mismatches,
        `card-scroll-actions-${row?.inventoryItemId}`,
        row.actionKinds,
        ['use', 'discard'],
      );
    }
  }

  const counts = {
    equipped: cardMatrix.filter((row) => row?.equippedSlot).length,
    usableConsumables: cardMatrix.filter((row) => (
      Array.isArray(row?.actionKinds) && row.actionKinds.includes('use')
    )).length,
    failClosedConsumables: cardMatrix.filter((row) => row?.itemId === 1761).length,
    equippableUnequipped: cardMatrix.filter((row) => (
      !row?.equippedSlot
      && Array.isArray(row?.actionKinds)
      && row.actionKinds.some((kind) => kind.startsWith('equip:'))
    )).length,
    discardable: cardMatrix.filter((row) => (
      Array.isArray(row?.actionKinds) && row.actionKinds.includes('discard')
    )).length,
  };
  checkEqual(mismatches, 'card-matrix-derived-counts', counts, {
    ...RF_W075_CONTRACT.cardCounts,
  });
  return counts;
}

function verifyFinalInventory(witness, mismatches) {
  const initialInventory = Array.isArray(witness?.initialInventory)
    ? witness.initialInventory
    : [];
  const finalInventory = Array.isArray(witness?.finalInventory)
    ? witness.finalInventory
    : [];
  checkEqual(
    mismatches,
    'final-inventory-row-count',
    finalInventory.length,
    RF_W075_CONTRACT.finalInventoryRows,
  );
  checkEqual(
    mismatches,
    'final-inventory-duplicate-id',
    new Set(finalInventory.map((row) => Number(row?.id))).size,
    finalInventory.length,
  );
  const removed = new Set(RF_W075_CONTRACT.removedInventoryIds);
  const expectedIds = sortedNumbers(
    initialInventory
      .map((row) => Number(row?.id))
      .filter((id) => !removed.has(id)),
  );
  const actualIds = sortedNumbers(finalInventory.map((row) => Number(row?.id)));
  checkEqual(mismatches, 'final-inventory-id-set', actualIds, expectedIds);
  for (const removedId of removed) {
    if (finalInventory.some((row) => Number(row?.id) === removedId)) {
      addMismatch(mismatches, 'removed-inventory-row-still-present', {
        inventoryItemId: removedId,
      });
    }
  }
  checkEqual(
    mismatches,
    'final-remaining-scythe-ids',
    sortedNumbers(
      finalInventory
        .filter((row) => Number(row?.itemId) === 11309)
        .map((row) => Number(row?.id)),
    ),
    sortedNumbers(RF_W075_CONTRACT.remainingScytheIds),
  );
  checkEqual(
    mismatches,
    'final-remaining-scroll-ids',
    sortedNumbers(
      finalInventory
        .filter((row) => Number(row?.itemId) === 1692)
        .map((row) => Number(row?.id)),
    ),
    sortedNumbers(RF_W075_CONTRACT.remainingScrollIds),
  );
  const helmet = finalInventory.find((row) => Number(row?.id) === 126);
  checkEqual(
    mismatches,
    'final-equipped-helmet-slot',
    helmet?.equippedSlot ?? null,
    'armor_head',
  );
}

function verifyDiagnostics(witness, mismatches) {
  const diagnostics = witness?.diagnostics;
  if (!isObject(diagnostics)) {
    addMismatch(mismatches, 'diagnostics-missing');
    return;
  }
  checkEqual(
    mismatches,
    'diagnostics-console-error-list',
    diagnostics.consoleErrors,
    [
      'Failed to load resource: the server responded with a status of 409 (Conflict)',
    ],
  );
  checkEqual(mismatches, 'diagnostics-page-error-list', diagnostics.pageErrors, []);
  checkEqual(
    mismatches,
    'diagnostics-request-failure-list',
    diagnostics.requestFailures,
    [],
  );
  checkEqual(mismatches, 'diagnostics-server-error-list', diagnostics.serverErrors, []);
  checkEqual(
    mismatches,
    'diagnostics-mobile-console-errors',
    diagnostics.mobile?.consoleErrors,
    [],
  );
  checkEqual(
    mismatches,
    'diagnostics-mobile-page-errors',
    diagnostics.mobile?.pageErrors,
    [],
  );
  checkEqual(
    mismatches,
    'diagnostics-mobile-request-failures',
    diagnostics.mobile?.requestFailures,
    [],
  );
  checkEqual(
    mismatches,
    'diagnostics-mobile-failed-responses',
    diagnostics.mobile?.failedResponses,
    [],
  );
  const expectedFailed = diagnostics.expectedFailedResponses;
  const failed = diagnostics.failedResponses;
  checkEqual(
    mismatches,
    'diagnostics-expected-failed-response',
    expectedFailed,
    [{
      path: '/api/inventory/discard',
      status: 409,
      code: 'ITEM_CHANGED',
    }],
  );
  checkTruthy(
    mismatches,
    'diagnostics-injected-failed-response',
    Array.isArray(failed)
      && failed.length === 1
      && failed[0]?.method === 'POST'
      && failed[0]?.path === '/api/inventory/discard'
      && failed[0]?.status === 409
      && String(failed[0]?.url ?? '').endsWith('/api/inventory/discard'),
  );
  const desktop = witness?.socketSummary?.desktop;
  checkTruthy(
    mismatches,
    'socket-desktop-sent-missing',
    Array.isArray(desktop?.sent) && desktop.sent.length > 0,
  );
  checkTruthy(
    mismatches,
    'socket-desktop-received-missing',
    Array.isArray(desktop?.received) && desktop.received.length > 0,
  );
  checkTruthy(
    mismatches,
    'socket-inventory-use-missing',
    desktop?.sent?.some((entry) => (
      entry?.frame?.type === 'inventory.use'
      && Number(entry?.frame?.payload?.inventoryItemId) === 321
      && Number(entry?.frame?.payload?.expectedQuantity) === 1
    )),
  );
  checkTruthy(
    mismatches,
    'socket-cast-completed-missing',
    desktop?.received?.some((entry) => (
      entry?.frame?.type === 'item.cast.completed'
      && Number(entry?.frame?.payload?.inventoryItemId) === 321
      && entry?.frame?.payload?.consumed === true
    )),
  );
  checkTruthy(
    mismatches,
    'socket-travel-arrived-missing',
    desktop?.received?.some((entry) => (
      entry?.frame?.type === 'travel.arrived'
      && String(entry?.frame?.payload?.world?.id ?? '') === '299'
    )),
  );
}

export function verifyRfW075Witness(witness, {
  witnessPath = null,
  screenshotDirectory = null,
  sourceDbPath = null,
  verifyFiles = true,
} = {}) {
  const mismatches = [];
  const witnessSummary = {
    path: witnessPath ? path.resolve(witnessPath) : null,
    bytes: null,
    sha256: null,
  };
  if (witnessPath && verifyFiles) {
    try {
      const buffer = fs.readFileSync(path.resolve(witnessPath));
      witnessSummary.bytes = buffer.length;
      witnessSummary.sha256 = sha256Buffer(buffer);
    } catch {
      addMismatch(mismatches, 'witness-file-unreadable', {
        path: path.resolve(witnessPath),
      });
    }
  }
  if (!isObject(witness)) {
    addMismatch(mismatches, 'witness-root-not-object');
    return {
      witness: witnessSummary,
      mismatches,
      summary: null,
    };
  }

  checkEqual(mismatches, 'schema', witness.schema, RF_W075_CONTRACT.schema);
  checkEqual(mismatches, 'work-item', witness.workItem, RF_W075_CONTRACT.workItem);
  checkEqual(mismatches, 'issue', witness.issue, RF_W075_CONTRACT.issue);
  checkEqual(mismatches, 'round', witness.round, RF_W075_CONTRACT.round);
  checkEqual(mismatches, 'status', witness.status, 'passed');
  checkEqual(mismatches, 'fatal-error', witness.fatalError, null);
  const startedAt = Date.parse(witness.startedAt);
  const finishedAt = Date.parse(witness.finishedAt);
  checkTruthy(
    mismatches,
    'timestamps-invalid-or-reversed',
    Number.isFinite(startedAt) && Number.isFinite(finishedAt)
      && finishedAt >= startedAt,
  );
  checkEqual(
    mismatches,
    'baseline-web-version',
    witness.baseline?.webVersion,
    RF_W075_CONTRACT.webVersion,
  );
  checkEqual(
    mismatches,
    'baseline-original-evidence',
    witness.baseline?.originalEvidence,
    [...RF_W075_CONTRACT.originalEvidence],
  );
  checkEqual(mismatches, 'baseline-browser-name', witness.baseline?.browser?.name, 'Chromium');
  checkTruthy(
    mismatches,
    'baseline-browser-version-invalid',
    /^\d+\.\d+\.\d+\.\d+$/u.test(witness.baseline?.browser?.version ?? ''),
  );
  checkTruthy(
    mismatches,
    'baseline-browser-executable-missing',
    typeof witness.baseline?.browser?.executablePath === 'string'
      && witness.baseline.browser.executablePath.length > 0,
  );
  checkEqual(
    mismatches,
    'fixture-account',
    witness.fixture?.account,
    { ...RF_W075_CONTRACT.account },
  );
  checkEqual(
    mismatches,
    'fixture-isolated-session-seeded',
    witness.fixture?.isolatedSessionSeeded,
    true,
  );
  const sourceDb = verifySourceDb(witness, mismatches, {
    sourceDbPath,
    verifyFiles,
  });

  checkEqual(
    mismatches,
    'assertion-counts',
    {
      passed: witness.assertions?.passed,
      failed: witness.assertions?.failed,
      skipped: witness.assertions?.skipped,
      total: witness.assertions?.total,
    },
    {
      passed: RF_W075_CONTRACT.assertions.passed,
      failed: RF_W075_CONTRACT.assertions.failed,
      skipped: RF_W075_CONTRACT.assertions.skipped,
      total: RF_W075_CONTRACT.assertions.total,
    },
  );
  checkEqual(
    mismatches,
    'assertions-all-passed',
    witness.assertions?.allPassed,
    true,
  );

  const scenarios = Array.isArray(witness.scenarios) ? witness.scenarios : [];
  checkEqual(
    mismatches,
    'scenario-id-list',
    scenarios.map((entry) => entry?.id),
    [...RF_W075_CONTRACT.scenarioIds],
  );
  const failedScenarios = scenarios
    .filter((entry) => entry?.status !== 'passed')
    .map((entry) => entry?.id ?? null);
  checkEqual(mismatches, 'failed-scenarios', failedScenarios, []);
  verifyScenarioDetails(scenarios, mismatches);

  const cardCounts = verifyCardMatrix(witness, mismatches);
  verifyFinalInventory(witness, mismatches);
  verifyDiagnostics(witness, mismatches);
  const screenshots = verifyScreenshots(witness, mismatches, {
    witnessPath,
    screenshotDirectory,
    verifyFiles,
  });

  const summary = {
    schema: witness.schema ?? null,
    workItem: witness.workItem ?? null,
    issue: witness.issue ?? null,
    round: witness.round ?? null,
    status: witness.status ?? null,
    webVersion: witness.baseline?.webVersion ?? null,
    browser: witness.baseline?.browser ?? null,
    assertions: witness.assertions ?? null,
    scenarioCount: scenarios.length,
    cardMatrixRows: Array.isArray(witness.cardMatrix)
      ? witness.cardMatrix.length
      : 0,
    cardCounts,
    initialInventoryRows: Array.isArray(witness.initialInventory)
      ? witness.initialInventory.length
      : 0,
    finalInventoryRows: Array.isArray(witness.finalInventory)
      ? witness.finalInventory.length
      : 0,
    mobileRemainingRows:
      scenarioDetails(scenarios).get('narrow-scroll-and-discard')?.remainingRows
      ?? null,
    sourceDb,
    screenshots,
    socketSummary: witness.socketSummary ?? null,
    mismatches,
  };
  return {
    witness: witnessSummary,
    mismatches,
    summary,
  };
}
