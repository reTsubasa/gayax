import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  PATROL_NODE_SOURCE_FILES,
  buildPatrolNodeArchive,
  verifyPatrolNodeSourceFiles,
} from '../scripts/import-gayax-patrol-nodes.js';
import {
  GAYAX_PATROL_NODES,
  listPatrolNodes,
  patrolSummary,
} from '../src/patrol-nodes.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archivePath = path.join(projectRoot, 'imports', 'gayax-patrol-nodes.json');
const contentPath = path.join(projectRoot, 'imports', 'gayax-content.json');

test('原始 VMDK 可重复提取 PatrolNode，并校验三文件 SHA-256', () => {
  const persisted = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
  const first = buildPatrolNodeArchive();
  const second = buildPatrolNodeArchive();

  assert.deepEqual(first, persisted);
  assert.deepEqual(second, first);
  assert.equal(JSON.stringify(second), JSON.stringify(first));
  assert.deepEqual(first.source.partition, {
    index: 3,
    startLba: 163943325,
    sectors: 163846935,
  });
  for (const key of ['frm', 'myd', 'myi']) {
    assert.deepEqual(first.source.files[key], PATROL_NODE_SOURCE_FILES[key]);
  }
  assert.throws(() => verifyPatrolNodeSourceFiles({
    frm: { buffer: Buffer.alloc(PATROL_NODE_SOURCE_FILES.frm.bytes) },
    myd: { buffer: Buffer.alloc(PATROL_NODE_SOURCE_FILES.myd.bytes) },
    myi: { buffer: Buffer.alloc(PATROL_NODE_SOURCE_FILES.myi.bytes) },
  }), /校验失败/);
  assert.deepEqual(first.counts, {
    rows: 1829,
    paths: 229,
    zones: 20,
  });
  assert.equal(
    first.paths.reduce((total, entry) => total + entry.nodeCount, 0),
    1829,
  );
  assert.ok(first.paths.every((entry) => (
    entry.nodeCount === entry.nodes.length
    && entry.nodes.every((node, index, nodes) => (
      index === 0 || nodes[index - 1].serial < node.serial
    ))
    && entry.nodes.every((node) => (
      Number.isInteger(node.serial)
      && Number.isInteger(node.waitTime)
      && Number.isFinite(node.x)
      && Number.isFinite(node.y)
      && Number.isFinite(node.z)
      && Number.isInteger(node.sayStringId)
    ))
  )));
});

test('全部 190 个带 PatrolPathID 的真实刷点均命中归档路径', () => {
  const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
  const references = content.spawnGroups.filter((spawn) => (
    Number.isInteger(spawn.patrolPathId) && spawn.patrolPathId !== 0
  ));
  const referenceKeys = new Set(references.map((spawn) => (
    `${spawn.zoneId}:${spawn.patrolPathId}`
  )));
  const summary = patrolSummary();

  assert.equal(references.length, 190);
  assert.equal(referenceKeys.size, 184);
  assert.equal(summary.references.spawnGroupReferences, 190);
  assert.equal(summary.references.uniquePathKeys, 184);
  assert.equal(summary.references.matchedSpawnGroups, 190);
  assert.equal(summary.references.matchedPathKeys, 184);
  assert.deepEqual(summary.references.unmatchedPathKeys, []);
  assert.equal(summary.references.unusedPaths, 45);
  assert.equal(summary.references.sourceSha256, summary.references.sourceSha256.toLowerCase());
  assert.equal(summary.references.sourceSha256.length, 64);

  for (const spawn of references) {
    const nodes = listPatrolNodes(spawn.zoneId, spawn.patrolPathId);
    assert.ok(
      nodes.length > 0,
      `Zone ${spawn.zoneId} 刷点 ${spawn.id} 的路径 ${spawn.patrolPathId} 未命中`,
    );
  }
});

test('Zone 199 真实路径 1992867 与 1992628 保留完整节点和顺序', () => {
  assert.deepEqual(listPatrolNodes(199, 1992867), [
    { serial: 1, waitTime: 30, x: -3967.79, y: 31472.6, z: -65.196, sayStringId: 0 },
    { serial: 2, waitTime: 0, x: -3897.66, y: 31383.4, z: -116.348, sayStringId: 0 },
    { serial: 3, waitTime: 0, x: -4071.98, y: 31109.301, z: -158.979, sayStringId: 0 },
    { serial: 4, waitTime: 30, x: -3982.35, y: 30796.199, z: -66.648, sayStringId: 0 },
  ]);

  const longPath = listPatrolNodes('199', '1992628');
  assert.equal(longPath.length, 15);
  assert.deepEqual(longPath.map((node) => node.serial), [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
  ]);
  assert.deepEqual(longPath[0], {
    serial: 1,
    waitTime: 0,
    x: -339.368,
    y: 31750.199,
    z: -156.2,
    sayStringId: 0,
  });
  assert.deepEqual(longPath[2], {
    serial: 3,
    waitTime: 10,
    x: -288.766,
    y: 31650.1,
    z: -156.2,
    sayStringId: 0,
  });
  assert.deepEqual(longPath[14], {
    serial: 15,
    waitTime: 10,
    x: -1538.2,
    y: 30767.199,
    z: -159.802,
    sayStringId: 0,
  });
  assert.equal(longPath.filter((node) => node.waitTime === 10).length, 2);

  const zone199 = patrolSummary().zones.find((entry) => entry.zoneId === 199);
  assert.deepEqual(zone199, {
    zoneId: 199,
    pathCount: 4,
    nodeCount: 38,
  });
});

test('巡逻查询对缺失键、非法键与返回值修改保持隔离', () => {
  assert.deepEqual(listPatrolNodes(199, 0), []);
  assert.deepEqual(listPatrolNodes(999, 999), []);
  assert.deepEqual(listPatrolNodes('bad', 1992867), []);

  const first = listPatrolNodes(199, 1992867);
  first[0].x = 999999;
  first.pop();
  assert.deepEqual(listPatrolNodes(199, 1992867), GAYAX_PATROL_NODES
    .paths.find((entry) => entry.zoneId === 199 && entry.patrolPathId === 1992867)
    .nodes);
  assert.equal(Object.isFrozen(GAYAX_PATROL_NODES), true);
});
