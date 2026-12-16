#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {
  GrsError,
  createKeyStream,
  decodeGrsEntry,
  decodeGrsResource,
  extractGrs,
  readGrsFile,
} from './grs.js';

const [command, inputPath, outputPath, ...rest] = process.argv.slice(2);

function usage() {
  console.log(`用法:
  node scripts/unpack-grs.js info <file.grs>
  node scripts/unpack-grs.js list <file.grs> [正则过滤]
  node scripts/unpack-grs.js extract <file.grs> <输出目录> [正则过滤] [--resource]
  node scripts/unpack-grs.js cat <file.grs> <条目名> [输出文件] [--resource]`);
}

if (!command || !inputPath) {
  usage();
  process.exit(1);
}

try {
  if (command === 'info') {
    const { buffer, index } = readGrsFile(inputPath);
    console.log(
      JSON.stringify(
        {
          file: path.resolve(inputPath),
          size: buffer.length,
          version: index.version,
          root: index.root,
          directoryOffset: index.directoryOffset,
          dataOffset: index.dataOffset,
          dataLength: index.dataLength,
          entryCount: index.entries.length,
        },
        null,
        2,
      ),
    );
  } else if (command === 'list') {
    const { buffer, index } = readGrsFile(inputPath);
    const filter = outputPath ? new RegExp(outputPath, 'i') : null;
    for (const entry of index.entries) {
      if (filter && !filter.test(entry.name)) continue;
      console.log(
        [
          String(entry.size).padStart(10),
          String(entry.offset).padStart(10),
          new Date(entry.timestamp * 1000).toISOString(),
          entry.name,
        ].join('  '),
      );
    }
    console.error(`共 ${index.entries.length} 项，文件 ${buffer.length} 字节`);
  } else if (command === 'extract') {
    if (!outputPath) {
      usage();
      process.exit(1);
    }
    const resourceDecode = rest.includes('--resource');
    const filter = rest.find((argument) => argument !== '--resource') || undefined;
    const result = extractGrs(inputPath, outputPath, { filter, resourceDecode });
    console.log(`已解包 ${result.written.length}/${result.index.entries.length} 个条目到 ${path.resolve(outputPath)}`);
  } else if (command === 'cat') {
    if (!outputPath) {
      usage();
      process.exit(1);
    }
    const resourceDecode = rest.includes('--resource');
    const { buffer, index } = readGrsFile(inputPath);
    const wanted = outputPath.replace(/^\/+/, '');
    const entry = index.entries.find(
      (candidate) => candidate.name === outputPath || candidate.name.replace(/^\/+/, '') === wanted,
    );
    if (!entry) {
      throw new GrsError(`找不到条目：${outputPath}`);
    }
    const keyStream = createKeyStream();
    const data = resourceDecode
      ? decodeGrsResource(buffer, index, entry, keyStream)
      : decodeGrsEntry(buffer, index, entry, keyStream);
    const destination = rest.find((argument) => argument !== '--resource');
    if (destination) {
      fs.mkdirSync(path.dirname(path.resolve(destination)), { recursive: true });
      fs.writeFileSync(destination, data);
      console.error(`已写出 ${data.length} 字节到 ${path.resolve(destination)}`);
    } else {
      process.stdout.write(data);
    }
  } else {
    usage();
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}

