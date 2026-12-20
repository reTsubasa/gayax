import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { getReleaseInfo, loadReleaseInfo } from '../src/release-info.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('release info keeps package, current release and changelog version aligned', () => {
  const packageJson = JSON.parse(
    readFileSync(path.join(root, 'package.json'), 'utf8'),
  );
  const releaseMap = JSON.parse(
    readFileSync(path.join(root, 'release-map.json'), 'utf8'),
  );
  const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  const info = loadReleaseInfo({ rootDir: root });

  assert.match(info.version, /^\d+\.\d+\.\d+$/);
  assert.equal(info.version, packageJson.version);
  assert.equal(info.version, releaseMap.current);
  assert.equal(info.currentRelease.version, info.version);
  assert.match(
    changelog,
    new RegExp(`## \\[${info.version.replaceAll('.', '\\.')}\\]`),
  );
  for (const release of releaseMap.releases) {
    assert.ok(release.changes.length > 0, `${release.version} 需要变更映射`);
    for (const change of release.changes) {
      assert.match(change.id, /^V\d{3}-\d{2}$/);
      assert.ok(change.title);
      assert.ok(['feature', 'bugfix', 'performance', 'docs', 'governance']
        .includes(change.kind));
    }
  }
});

test('release info exposes the cached runtime version payload', () => {
  const first = getReleaseInfo();
  const second = getReleaseInfo();
  assert.strictEqual(first, second);
  assert.equal(first.version, '0.5.10');
  assert.equal(first.currentRelease.version, '0.5.10');
});
