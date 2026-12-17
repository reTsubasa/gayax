#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { extractGrs, readGrsFile } from './grs.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

const PACKAGES = [
  {
    source: 'Resource/Lang/936.grs',
    output: 'imports/gayax-client/lang/936',
  },
  {
    source: 'Resource/Lang/936/dats.grs',
    output: 'imports/gayax-client/lang/936/dats',
  },
  {
    source: 'Resource/Lang/936/help.grs',
    output: 'imports/gayax-client/lang/936/help',
  },
  {
    source: 'Resource/Zone/info.grs',
    output: 'imports/gayax-client/zone/info',
    resourceDecode: true,
  },
  {
    source: 'Resource/Zone/detail.grs',
    output: 'imports/gayax-client/zone/detail',
    resourceDecode: true,
  },
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir };
}

const { clientDir } = parseArgs(process.argv.slice(2));
const manifestPath = path.join(projectRoot, 'imports', 'gayax-client', 'manifest.json');
const manifest = {
  generatedAt: new Date().toISOString(),
  sourceRoot: clientDir,
  format: 'GAYAX GAME RESOURCE STORAGE v0.1',
  keySeed: '0x6fd9418',
  packages: [],
};

for (const packageInfo of PACKAGES) {
  const sourcePath = path.join(clientDir, packageInfo.source);
  const outputPath = path.join(projectRoot, packageInfo.output);
  const { buffer, index } = readGrsFile(sourcePath);
  const result = extractGrs(sourcePath, outputPath, {
    resourceDecode: packageInfo.resourceDecode === true,
  });
  manifest.packages.push({
    source: packageInfo.source,
    sourceSize: buffer.length,
    sourceSha256: sha256(buffer),
    root: index.root,
    entryCount: index.entries.length,
    dataLength: index.dataLength,
    resourceDecode: packageInfo.resourceDecode === true,
    output: packageInfo.output,
    files: result.written.map((file) => ({
      name: file.name,
      output: path.relative(projectRoot, file.path).replaceAll('\\', '/'),
      size: file.size,
      sha256: sha256(fs.readFileSync(file.path)),
    })),
  });
  console.log(
    `已导入 ${packageInfo.source}: ${result.written.length} 个文件 -> ${packageInfo.output}`,
  );
}

fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`清单已写入 ${path.relative(projectRoot, manifestPath)}`);

