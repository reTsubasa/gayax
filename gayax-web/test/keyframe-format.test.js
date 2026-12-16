import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  KEYFRAME_SUPPORTED_VERSIONS,
  parseKeyframe,
} from '../src/keyframe-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from '../scripts/grs.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientRoot = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'Resource',
  'Character',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readEntry(packageName, entryName) {
  const sourcePath = path.join(clientRoot, packageName);
  const { buffer, index } = readGrsFile(sourcePath);
  const entry = index.entries.find(
    (candidate) => candidate.name.toLowerCase() === entryName.toLowerCase(),
  );
  assert.ok(entry, `${packageName} 应包含 ${entryName}`);
  const decoded = decodeGrsResource(buffer, index, entry, createKeyStream());
  return { decoded, entry };
}

test('KF 格式契约解析 WXYZ、Euler、切线字段与 footer', () => {
  assert.deepEqual(Object.keys(KEYFRAME_SUPPORTED_VERSIONS), [
    '4.2.1.0',
    '4.1.0.12',
  ]);
  const { decoded } = readEntry('p0002.grs', '/ap002.KF');
  assert.equal(
    sha256(decoded),
    '6f41955dc9c359b79cd8fb8c4d46d1646c154b28f990ec61f08f61e55d2b01d9',
  );
  const parsed = parseKeyframe(decoded);
  assert.equal(parsed.format.version, '4.2.1.0');
  assert.equal(parsed.format.quaternionComponentOrder, 'wxyz');
  assert.equal(parsed.sequences.length, 1);
  assert.equal(parsed.sequences[0].name, 'SLCT_Motion');
  assert.equal(parsed.sequences[0].trackCount, 42);
  assert.deepEqual(parsed.sequences[0].textKeys.map((key) => key.text), [
    'start',
    'end',
  ]);
  assert.equal(parsed.footer.rootCount, 1);
  assert.deepEqual(parsed.footer.rootRefs, [0]);
  assert.equal(parsed.footer.bytes, 8);
  const firstRotation = parsed.sequences[0].tracks[0].data.rotations
    .keys[0].value;
  assert.deepEqual(firstRotation, [1, 0, 0, 0]);
  assert.equal(
    parsed.blocks.filter((block) => block.type === 'NiKeyframeData').some(
      (block) => block.rotationType === 3
        && block.rotations.keys.some(
          (key) => key.tensionBiasContinuity?.length === 3,
        ),
    ),
    true,
  );
  assert.equal(
    parsed.blocks.filter((block) => block.type === 'NiKeyframeData').some(
      (block) => block.translations.interpolation === 2
        && block.translations.keys.some(
          (key) => Array.isArray(key.forward) && key.forward.length === 3,
        ),
    ),
    true,
  );

  const euler = parseKeyframe(readEntry('m1076.grs', '/ap001.KF').decoded);
  const eulerBlock = euler.blocks.find(
    (block) => block.type === 'NiKeyframeData' && block.rotationType === 4,
  );
  assert.ok(eulerBlock);
  assert.equal(eulerBlock.rotations.order, 0);
  assert.ok(eulerBlock.rotations.x.keyCount > 0);
  assert.ok(eulerBlock.rotations.y.keyCount > 0);
  assert.ok(eulerBlock.rotations.z.keyCount > 0);
});

test('全量 95 个动画包和 2,176 个 KF 均可解码，统计与归档清单一致', () => {
  const packageNames = fs.readdirSync(clientRoot)
    .filter((name) => /^[pm]\d{4}\.grs$/i.test(name))
    .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
  assert.equal(packageNames.length, 95);
  const versions = {};
  const rotationTypes = {};
  const interpolationTypes = {};
  let entries = 0;
  let sequences = 0;
  let tracks = 0;
  let blocks = 0;
  let decodedBytes = 0;
  const keyStream = createKeyStream();
  for (const packageName of packageNames) {
    const { buffer, index } = readGrsFile(path.join(clientRoot, packageName));
    for (const entry of index.entries) {
      const decoded = decodeGrsResource(buffer, index, entry, keyStream);
      const parsed = parseKeyframe(decoded);
      assert.equal(parsed.sequences.length, 1, `${packageName} ${entry.name}`);
      assert.ok(
        parsed.footer.offset + parsed.footer.bytes === decoded.length,
        `${packageName} ${entry.name} footer`,
      );
      entries += 1;
      sequences += parsed.sequences.length;
      tracks += parsed.sequences[0].trackCount;
      blocks += parsed.blocks.length;
      decodedBytes += decoded.length;
      versions[parsed.format.version] = (versions[parsed.format.version] ?? 0) + 1;
      for (const block of parsed.blocks) {
        if (block.type !== 'NiKeyframeData') continue;
        const rotationKey = String(block.rotationType);
        rotationTypes[rotationKey] = (rotationTypes[rotationKey] ?? 0) + 1;
        for (const group of [block.translations, block.scales]) {
          const key = String(group.interpolation);
          interpolationTypes[key] = (interpolationTypes[key] ?? 0) + 1;
        }
      }
    }
  }
  assert.equal(entries, 2176);
  assert.equal(sequences, 2176);
  assert.equal(tracks, 90056);
  assert.equal(blocks, 174688);
  assert.equal(decodedBytes, 75333460);
  assert.deepEqual(versions, {
    '4.1.0.12': 42,
    '4.2.1.0': 2134,
  });
  assert.deepEqual(rotationTypes, {
    null: 308,
    1: 63941,
    3: 16525,
    4: 97,
  });
  assert.deepEqual(interpolationTypes, {
    null: 104619,
    1: 50181,
    2: 6921,
    3: 21,
  });

  const manifest = JSON.parse(fs.readFileSync(
    path.join(projectRoot, 'imports', 'gayax-character-animations.manifest.json'),
    'utf8',
  ));
  assert.equal(manifest.summary.source.entries, entries);
  assert.equal(manifest.summary.source.tracks, tracks);
  assert.equal(manifest.summary.source.blocks, blocks);
  assert.equal(manifest.summary.source.rawDecodedBytes, decodedBytes);
  assert.equal(manifest.entries.length, entries);
  assert.equal(manifest.bundles.length, 95);
});
