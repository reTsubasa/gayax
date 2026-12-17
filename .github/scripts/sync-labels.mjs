import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..');
const repo = process.argv[2] || process.env.GITHUB_REPOSITORY || 'reTsubasa/gayax';
const labels = JSON.parse(readFileSync(path.join(root, '.github', 'labels.json'), 'utf8'));

for (const label of labels) {
  const result = spawnSync(
    'gh',
    [
      'label',
      'create',
      label.name,
      '--repo',
      repo,
      '--color',
      label.color,
      '--description',
      label.description,
      '--force',
    ],
    { encoding: 'utf8' },
  );
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);
    process.exit(result.status ?? 1);
  }
  console.log(`synced label: ${label.name}`);
}
