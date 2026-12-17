import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..');
const errors = [];

const trackedOutput = execFileSync('git', ['-c', 'safe.directory=*', 'ls-files', '-z'], {
  cwd: root,
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024,
});
const trackedFiles = trackedOutput.split('\0').filter(Boolean);

const blockedPrefixes = [
  'gayax-web/imports/',
  'gayax-web/output/',
  'gayax-web/node_modules/',
  'gayax-web/data/',
  'Gayax辉煌客户端/',
  'Gayax辉煌服务端/',
  'outputs/',
];

const blockedExtensions = new Set([
  '.7z',
  '.bak',
  '.bin',
  '.db',
  '.dll',
  '.exe',
  '.gz',
  '.grs',
  '.iso',
  '.jar',
  '.key',
  '.log',
  '.p12',
  '.pem',
  '.rar',
  '.sql',
  '.sqlite',
  '.sqlite3',
  '.tar',
  '.tgz',
  '.vmdk',
  '.zip',
]);

const blockedBasenames = new Set([
  '.env',
  '.env.local',
  'credentials.json',
  'id_dsa',
  'id_rsa',
  'id_ed25519',
]);

const maxBytes = 5 * 1024 * 1024;

for (const trackedFile of trackedFiles) {
  const normalized = trackedFile.replaceAll('\\', '/');
  const baseName = normalized.split('/').at(-1).toLowerCase();
  const extension = path.extname(baseName).toLowerCase();

  if (blockedPrefixes.some((prefix) => normalized.startsWith(prefix))) {
    errors.push(`${normalized}: local/generated directory must not be tracked`);
    continue;
  }
  if (
    blockedExtensions.has(extension) ||
    blockedBasenames.has(baseName) ||
    baseName.startsWith('.env.')
  ) {
    errors.push(`${normalized}: blocked sensitive/generated file type`);
    continue;
  }

  const absolutePath = path.join(root, trackedFile);
  if (!existsSync(absolutePath)) {
    continue;
  }
  const info = statSync(absolutePath);
  if (info.size > maxBytes) {
    errors.push(`${normalized}: ${info.size} bytes exceeds 5 MiB tracked-file limit`);
  }
}

if (errors.length > 0) {
  console.error('Repository hygiene failed:');
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(
  `Repository hygiene passed: ${trackedFiles.length} tracked files, no blocked paths/file types or oversized files.`,
);
