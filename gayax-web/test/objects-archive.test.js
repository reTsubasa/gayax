import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';

import {
  OBJECT_ARCHIVE_PATHS,
  OBJECT_OBJECT_SPAWN_BOUNDARY,
  getObjectArchive,
  getObjectArchiveManifest,
  getObjectArchiveSummary,
} from '../src/object-archive.js';

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

test('Object/ObjectSpawn/SpawnGroup 原始表完整归档并保留 36B 记录与精确 join 边界', () => {
  const archive = getObjectArchive();
  const manifest = getObjectArchiveManifest();
  const archiveBytes = fs.readFileSync(OBJECT_ARCHIVE_PATHS.archive);

  assert.equal(archive.schema, 1);
  assert.equal(archive.source, 'legacy-mysql-vmdk-object-layout');
  assert.equal(manifest.output, 'imports/gayax-objects.json');
  assert.equal(manifest.outputBytes, archiveBytes.length);
  assert.equal(manifest.outputSha256, sha256(archiveBytes));
  assert.equal(
    archive.inputs.files.objectFrm.sha256,
    '67c9434f05d1afeb78786d01c5d2e3d2f666abba6383cdd8252c68b38097ed19',
  );
  assert.equal(
    archive.inputs.files.objectMyd.sha256,
    '8587db76b98aba2197f1fc3c9356034962e06e4f2f202035a32382bb1103e3b4',
  );
  assert.equal(
    archive.inputs.files.objectMyi.sha256,
    '7d9fd997335782194a40a2e0b9bc52d8c68c9c1b506e462275b506a846b6cfa4',
  );

  assert.equal(archive.objects.length, 1204);
  assert.equal(archive.summary.objectPhysicalRows, 1204);
  assert.equal(archive.summary.uniqueObjectIds, 1204);
  assert.deepEqual(archive.enums.objectCategory, [
    'gate',
    'symbol',
    'hookpnt',
    'ladpnt',
    'hook',
    'lad',
    'timber',
    'mine',
    'collect',
    'ram',
    'door',
    'barrier',
    'others',
  ]);
  assert.deepEqual(archive.summary.objectCategoryCounts, {
    barrier: 6,
    collect: 161,
    door: 5,
    gate: 1,
    hook: 1,
    hookpnt: 2,
    ladpnt: 2,
    mine: 56,
    null: 1,
    timber: 969,
  });
  const uncategorizedObject = archive.objects.find(
    (row) => row.categoryLabel === null,
  );
  assert.equal(uncategorizedObject.ObjectId, 7308544);
  assert.equal(uncategorizedObject.category, 0);

  assert.equal(archive.objectSpawns.length, 2378);
  assert.equal(archive.summary.objectSpawnMatchedObjectRows, 2377);
  assert.equal(archive.summary.objectSpawnMissingObjectRows, 1);
  assert.equal(archive.missingObjectSpawns.length, 1);
  assert.equal(archive.missingObjectSpawns[0].ObjectSpawnId, 9900000);
  assert.equal(archive.missingObjectSpawns[0].ObjectId, 101);

  assert.equal(archive.summary.spawnGroupRows, 32069);
  assert.equal(archive.summary.objectSpawnMatchedSpawnGroupRows, 2376);
  assert.equal(archive.summary.objectSpawnMissingSpawnGroupRows, 2);
  assert.equal(archive.summary.objectSpawnFullyMatchedRows, 2376);
  assert.deepEqual(
    archive.missingSpawnGroups.map((row) => row.ObjectSpawnId).sort((a, b) => a - b),
    [520002, 9900000],
  );
  const objectSpawnJoin = archive.objectSpawns.find(
    (row) => row.ObjectSpawnId === 520002,
  );
  assert.equal(objectSpawnJoin.ObjectId, 520002);
  assert.equal(objectSpawnJoin.objectLookupStatus, 'matched');
  assert.equal(objectSpawnJoin.spawnGroupLookupStatus, 'missing');

  const summary = getObjectArchiveSummary();
  assert.deepEqual(summary.summary, archive.summary);
  assert.equal(summary.boundary, OBJECT_OBJECT_SPAWN_BOUNDARY);
});
