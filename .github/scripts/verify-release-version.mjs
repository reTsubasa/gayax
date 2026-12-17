import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..');
const errors = [];
const semverPattern = /^\d+\.\d+\.\d+$/;
const kindPattern = /^(?:feature|bugfix|performance|docs|governance)$/;

function readJson(relativePath) {
  try {
    return JSON.parse(readFileSync(path.join(root, relativePath), 'utf8'));
  } catch (error) {
    errors.push(`${relativePath}: 无法解析 JSON（${error.message}）`);
    return null;
  }
}

function readText(relativePath) {
  const absolutePath = path.join(root, relativePath);
  if (!existsSync(absolutePath)) {
    errors.push(`缺少 ${relativePath}`);
    return '';
  }
  return readFileSync(absolutePath, 'utf8');
}

const packageJson = readJson('gayax-web/package.json');
const packageLock = readJson('gayax-web/package-lock.json');
const releaseMap = readJson('gayax-web/release-map.json');
const changelog = readText('gayax-web/CHANGELOG.md');

if (!packageJson?.version || !semverPattern.test(packageJson.version)) {
  errors.push('gayax-web/package.json: version 必须是 MAJOR.MINOR.PATCH');
}

if (packageLock) {
  if (packageLock.version !== packageJson?.version) {
    errors.push(
      `package-lock.json version (${packageLock.version}) 与 package.json (${packageJson?.version}) 不一致`,
    );
  }
  if (packageLock.packages?.['']?.version !== packageJson?.version) {
    errors.push(
      `package-lock.json packages[""].version (${packageLock.packages?.['']?.version}) 与 package.json (${packageJson?.version}) 不一致`,
    );
  }
}

if (releaseMap) {
  if (releaseMap.schemaVersion !== 1) {
    errors.push('release-map.json: schemaVersion 必须为 1');
  }
  if (releaseMap.versioning !== 'semver') {
    errors.push('release-map.json: versioning 必须为 semver');
  }
  if (!semverPattern.test(String(releaseMap.current || ''))) {
    errors.push('release-map.json: current 必须是 MAJOR.MINOR.PATCH');
  }
  if (releaseMap.current !== packageJson?.version) {
    errors.push(
      `release-map.json.current (${releaseMap.current}) 与 package.json (${packageJson?.version}) 不一致`,
    );
  }
  if (!Array.isArray(releaseMap.releases) || releaseMap.releases.length === 0) {
    errors.push('release-map.json: releases 必须是非空数组');
  }

  const versions = new Set();
  const changeIds = new Set();
  for (const release of releaseMap.releases || []) {
    const version = String(release?.version || '');
    if (!semverPattern.test(version)) {
      errors.push(`release-map.json: 非法版本号 ${version}`);
    }
    if (versions.has(version)) {
      errors.push(`release-map.json: 重复版本号 ${version}`);
    }
    versions.add(version);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(release?.date || ''))) {
      errors.push(`release-map.json: ${version} date 必须为 YYYY-MM-DD`);
    }
    if (!String(release?.title || '').trim()) {
      errors.push(`release-map.json: ${version} 缺少 title`);
    }
    if (!Array.isArray(release?.changes) || release.changes.length === 0) {
      errors.push(`release-map.json: ${version} 缺少 changes`);
      continue;
    }
    for (const change of release.changes) {
      const id = String(change?.id || '');
      if (!/^V\d{3}-\d{2}$/.test(id)) {
        errors.push(`release-map.json: ${version} 变更编号非法：${id}`);
      }
      if (changeIds.has(id)) {
        errors.push(`release-map.json: 重复变更编号 ${id}`);
      }
      changeIds.add(id);
      if (!kindPattern.test(String(change?.kind || ''))) {
        errors.push(`release-map.json: ${id} kind 非法`);
      }
      if (!String(change?.title || '').trim()) {
        errors.push(`release-map.json: ${id} 缺少 title`);
      }
      if (!changelog.includes(id)) {
        errors.push(`CHANGELOG.md 缺少变更编号 ${id}`);
      }
    }
    if (!changelog.includes(`## [${version}]`)) {
      errors.push(`CHANGELOG.md 缺少版本章节 ## [${version}]`);
    }
  }
  if (!versions.has(releaseMap.current)) {
    errors.push(`release-map.json.current (${releaseMap.current}) 不在 releases 中`);
  }
}

if (errors.length > 0) {
  console.error('Release version contract failed:');
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(
  `Release version contract passed: v${packageJson.version} (${releaseMap.releases.length} releases)`,
);
