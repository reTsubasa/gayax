import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..');
const repo = process.argv[2] || process.env.GITHUB_REPOSITORY || 'reTsubasa/gayax';
const wanted = JSON.parse(readFileSync(path.join(root, '.github', 'milestones.json'), 'utf8'));

function gh(args) {
  const result = spawnSync('gh', args, { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);
    process.exit(result.status ?? 1);
  }
  return result.stdout.trim();
}

const existing = JSON.parse(gh(['api', `repos/${repo}/milestones?state=all&per_page=100`]));
const byTitle = new Map(existing.map((milestone) => [milestone.title, milestone]));

for (const milestone of wanted) {
  const current = byTitle.get(milestone.title);
  if (!current) {
    gh([
      'api',
      '--method',
      'POST',
      `repos/${repo}/milestones`,
      '-f',
      `title=${milestone.title}`,
      '-f',
      `description=${milestone.description}`,
    ]);
    console.log(`created milestone: ${milestone.title}`);
    continue;
  }

  if (current.description !== milestone.description) {
    gh([
      'api',
      '--method',
      'PATCH',
      `repos/${repo}/milestones/${current.number}`,
      '-f',
      `description=${milestone.description}`,
    ]);
    console.log(`updated milestone: ${milestone.title}`);
  } else {
    console.log(`unchanged milestone: ${milestone.title}`);
  }
}
