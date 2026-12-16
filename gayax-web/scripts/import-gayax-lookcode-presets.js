#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_LOOKCODE_SLOTS,
  LOOKCODE_WORD_SLOTS,
  decodeLookcode,
} from '../src/appearance.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(
  projectRoot,
  'imports',
  'gayax-client',
  'lang',
  '936',
  'lookcode.txt',
);
const outputPath = path.join(projectRoot, 'imports', 'gayax-lookcode-presets.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-lookcode-presets.manifest.json',
);

export const LOOKCODE_PRESET_COMPOSITION = Object.freeze({
  rule: 'race-gender-base-then-class-overlay',
  confidence: 'B-inferred',
  description:
    '先以种族/性别块作为基础，再用职业块中显式列出的槽覆盖；零值槽在客户端的最终回退语义仍待确认。',
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function normalizeName(value) {
  return value.trim();
}

function parseLookcodePresetSource(text) {
  const blocks = [];
  let current = null;
  let recordCount = 0;
  const lines = text.split(/\r?\n/);

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex].trim();
    if (!line || line.startsWith('#Usage:')) continue;

    const classMatch = /^#CB(\d)(.+)$/.exec(line);
    const raceMatch = /^#R([MWB])(\d)(.+)$/.exec(line);
    if (classMatch || raceMatch) {
      if (current) blocks.push(current);
      current = classMatch
        ? {
          id: `class:${Number(classMatch[1])}`,
          kind: 'class',
          index: Number(classMatch[1]),
          genderPrefix: null,
          label: normalizeName(classMatch[2]),
          records: [],
        }
        : {
          id: `race:${raceMatch[1]}:${Number(raceMatch[2])}`,
          kind: 'race',
          index: Number(raceMatch[2]),
          genderPrefix: raceMatch[1],
          label: normalizeName(raceMatch[3]),
          records: [],
        };
      continue;
    }

    if (line.startsWith('#')) {
      if (current) blocks.push(current);
      current = null;
      if (line === '#end') break;
      continue;
    }

    if (!current) {
      throw new Error(`lookcode.txt 第 ${lineIndex + 1} 行不属于任何块`);
    }
    const recordMatch = /^(\d+)\s+(\d+)$/.exec(line);
    if (!recordMatch) {
      throw new Error(`lookcode.txt 第 ${lineIndex + 1} 行格式无效: ${line}`);
    }
    const slot = Number(recordMatch[1]);
    const word = Number(recordMatch[2]);
    if (!Number.isInteger(slot) || slot < 0 || slot >= LOOKCODE_WORD_SLOTS) {
      throw new Error(`lookcode.txt 第 ${lineIndex + 1} 行槽位越界: ${slot}`);
    }
    if (!Number.isSafeInteger(word) || word < 0 || word > 0xffffffff) {
      throw new Error(`lookcode.txt 第 ${lineIndex + 1} 行 lookcode 越界: ${word}`);
    }
    if (current.records.some((record) => record.slot === slot)) {
      throw new Error(`lookcode.txt 块 ${current.id} 重复槽位 ${slot}`);
    }
    current.records.push({
      slot,
      word,
      decoded: decodeLookcode(word),
    });
    recordCount += 1;
  }
  if (current) blocks.push(current);

  const classes = blocks
    .filter((block) => block.kind === 'class')
    .sort((left, right) => left.index - right.index);
  const races = blocks
    .filter((block) => block.kind === 'race')
    .sort((left, right) => (
      left.index - right.index
      || ['M', 'W', 'B'].indexOf(left.genderPrefix)
        - ['M', 'W', 'B'].indexOf(right.genderPrefix)
    ));
  const normalizedBlocks = [...classes, ...races].map((block) => {
    const records = [...block.records].sort((left, right) => left.slot - right.slot);
    const words = Array(LOOKCODE_WORD_SLOTS).fill(0);
    for (const record of records) words[record.slot] = record.word;
    return {
      ...block,
      recordCount: records.length,
      records,
      nonzeroSlots: records.map((record) => record.slot),
      words,
      clientWords: [...words.slice(0, CLIENT_LOOKCODE_SLOTS)],
      reservedNonzeroSlots: records
        .filter((record) => record.slot >= CLIENT_LOOKCODE_SLOTS)
        .map((record) => record.slot),
    };
  });

  return {
    blocks: normalizedBlocks,
    recordCount,
    classRecordCount: classes.reduce((sum, block) => sum + block.records.length, 0),
    raceRecordCount: races.reduce((sum, block) => sum + block.records.length, 0),
  };
}

export function importLookcodePresets() {
  const sourceBuffer = fs.readFileSync(sourcePath);
  const parsed = parseLookcodePresetSource(new TextDecoder('gbk').decode(sourceBuffer));
  if (parsed.recordCount !== 73) {
    throw new Error(`lookcode.txt 记录数应为 73，实际为 ${parsed.recordCount}`);
  }
  if (parsed.blocks.filter((block) => block.kind === 'class').length !== 8) {
    throw new Error('lookcode.txt 应包含 8 个职业块');
  }
  if (parsed.blocks.filter((block) => block.kind === 'race').length !== 11) {
    throw new Error('lookcode.txt 应包含 11 个种族/性别块');
  }

  const output = {
    schema: 1,
    kind: 'gayax-lookcode-presets',
    source: 'client-lang-lookcode-txt',
    sourceFile: relativeProjectPath(sourcePath),
    sourceBytes: sourceBuffer.length,
    sourceSha256: sha256(sourceBuffer),
    encoding: 'GBK',
    recordCount: parsed.recordCount,
    blockCount: parsed.blocks.length,
    classRecordCount: parsed.classRecordCount,
    raceRecordCount: parsed.raceRecordCount,
    wordSlots: LOOKCODE_WORD_SLOTS,
    clientSlots: CLIENT_LOOKCODE_SLOTS,
    evidence: {
      parsing: 'A-confirmed-from-original-lookcode-file',
      composition: LOOKCODE_PRESET_COMPOSITION,
      unresolved: [
        'zero-value slots 与客户端动态默认外观的最终合并/清除时机',
        'key 槽 0/1/2/16 的种族、性别与 feature 条件分支',
        'b0、bit8、effect、sound 的最终渲染语义',
        'model>=100 的 look_model/look_texture 到 TObjects 资源组 join',
      ],
    },
    blocks: parsed.blocks,
  };
  const outputBuffer = Buffer.from(`${JSON.stringify(output, null, 2)}\n`);
  const manifest = {
    schema: 1,
    output: relativeProjectPath(outputPath),
    outputBytes: outputBuffer.length,
    outputSha256: sha256(outputBuffer),
    source: {
      path: relativeProjectPath(sourcePath),
      bytes: sourceBuffer.length,
      sha256: sha256(sourceBuffer),
    },
    counts: {
      blocks: output.blockCount,
      records: output.recordCount,
      classRecords: output.classRecordCount,
      raceRecords: output.raceRecordCount,
    },
  };

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, outputBuffer);
  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  return { output, outputBuffer, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  importLookcodePresets();
}
