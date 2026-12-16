import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_LOOKCODE_SLOTS,
  LOOKCODE_WORD_SLOTS,
  decodeLookcode,
} from './appearance.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-lookcode-presets.json');

export const LOOKCODE_PRESET_ARCHIVE_SOURCE = 'gayax-lookcode-presets:b-inferred-composition';
export const LOOKCODE_BASE_COMPOSITION_RULE = 'race-gender-base-then-class-overlay';

const EMPTY_ARCHIVE = {
  schema: 1,
  kind: 'gayax-lookcode-presets',
  source: 'unavailable',
  blocks: [],
};

function readArchive() {
  if (!fs.existsSync(metadataPath)) return EMPTY_ARCHIVE;
  try {
    return JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  } catch {
    return { ...EMPTY_ARCHIVE, source: 'invalid-manifest' };
  }
}

const archive = readArchive();
const blockById = new Map((archive.blocks ?? []).map((block) => [block.id, block]));
const classBlockByIndex = new Map(
  (archive.blocks ?? [])
    .filter((block) => block.kind === 'class')
    .map((block) => [block.index, block]),
);
const raceBlockByKey = new Map(
  (archive.blocks ?? [])
    .filter((block) => block.kind === 'race')
    .map((block) => [`${block.index}:${block.genderPrefix}`, block]),
);

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function normalizeInteger(value) {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

function compactBlock(block) {
  if (!block) return null;
  return {
    id: block.id,
    kind: block.kind,
    index: block.index,
    genderPrefix: block.genderPrefix,
    label: block.label,
    recordCount: block.recordCount,
    nonzeroSlots: [...block.nonzeroSlots],
    words: [...block.words],
  };
}

export function getLookcodePresetArchive() {
  return clone(archive);
}

export function getLookcodePresetBlock(blockId) {
  return clone(blockById.get(String(blockId)) ?? null);
}

export function selectRaceLookcodeBlock({ raceId, genderId } = {}) {
  const normalizedRaceId = normalizeInteger(raceId);
  const normalizedGenderId = normalizeInteger(genderId);
  const raceIndex = normalizedRaceId === null ? null : normalizedRaceId - 1;
  const preferredPrefix = {
    1: 'M',
    2: 'W',
    3: 'B',
  }[normalizedGenderId] ?? null;
  if (
    raceIndex === null
    || raceIndex < 0
    || raceIndex > 7
    || preferredPrefix === null
  ) {
    return {
      block: null,
      selectionMode: 'unresolved',
      warning: 'INVALID_RACE_OR_GENDER',
    };
  }
  const exact = raceBlockByKey.get(`${raceIndex}:${preferredPrefix}`);
  if (exact) {
    return {
      block: compactBlock(exact),
      selectionMode: 'exact',
      warning: null,
    };
  }
  const neutral = raceBlockByKey.get(`${raceIndex}:B`);
  if (neutral) {
    return {
      block: compactBlock(neutral),
      selectionMode: 'neutral-b-fallback',
      warning: 'RACE_BLOCK_NEUTRAL_FALLBACK',
    };
  }
  return {
    block: null,
    selectionMode: 'unresolved',
    warning: 'RACE_GENDER_BLOCK_MISSING',
  };
}

export function selectClassLookcodeBlock({ classId } = {}) {
  const normalizedClassId = normalizeInteger(classId);
  const classIndex = normalizedClassId === null ? null : normalizedClassId - 1;
  const block = classIndex === null ? null : classBlockByIndex.get(classIndex) ?? null;
  return {
    block: compactBlock(block),
    selectionMode: block ? 'exact' : 'unresolved',
    warning: block ? null : 'CLASS_BLOCK_MISSING',
  };
}

export function buildBaseLookcodePreset({ raceId, classId, genderId } = {}) {
  const raceSelection = selectRaceLookcodeBlock({ raceId, genderId });
  const classSelection = selectClassLookcodeBlock({ classId });
  const words = Array(LOOKCODE_WORD_SLOTS).fill(0);
  const provenance = Array(LOOKCODE_WORD_SLOTS).fill(null);
  const unresolved = [];

  if (raceSelection.block) {
    for (const slot of raceSelection.block.nonzeroSlots) {
      words[slot] = raceSelection.block.words[slot];
      provenance[slot] = {
        source: 'race',
        blockId: raceSelection.block.id,
        word: words[slot],
      };
    }
  }
  if (classSelection.block) {
    for (const slot of classSelection.block.nonzeroSlots) {
      words[slot] = classSelection.block.words[slot];
      provenance[slot] = {
        source: 'class-overlay',
        blockId: classSelection.block.id,
        word: words[slot],
      };
    }
  }
  if (raceSelection.warning) {
    unresolved.push({
      code: raceSelection.warning,
      scope: 'race-gender-preset',
      message:
        raceSelection.selectionMode === 'neutral-b-fallback'
          ? '该种族只有 B 中性外观块，当前按 B 块回退并显式标记为 B 级推断。'
          : '未找到与该种族/性别组合对应的 lookcode.txt 块。',
    });
  }
  if (classSelection.warning) {
    unresolved.push({
      code: classSelection.warning,
      scope: 'class-preset',
      message: '未找到与该职业对应的 lookcode.txt 块。',
    });
  }
  unresolved.push({
    code: 'LOOKCODE_PRESET_COMPOSITION_INFERRED',
    scope: 'global',
    message:
      '目前按“种族/性别基础 + 职业显式槽覆盖”合成；零值槽的最终合并/清除语义尚未在客户端运行时闭合。',
  });

  const decodedBySlot = {};
  for (let slot = 0; slot < LOOKCODE_WORD_SLOTS; slot += 1) {
    if (words[slot] !== 0) decodedBySlot[slot] = decodeLookcode(words[slot]);
  }

  return {
    source: LOOKCODE_PRESET_ARCHIVE_SOURCE,
    combinationRule: LOOKCODE_BASE_COMPOSITION_RULE,
    combinationConfidence: 'B-inferred',
    raceSelection: {
      blockId: raceSelection.block?.id ?? null,
      selectionMode: raceSelection.selectionMode,
      warning: raceSelection.warning,
    },
    classSelection: {
      blockId: classSelection.block?.id ?? null,
      selectionMode: classSelection.selectionMode,
      warning: classSelection.warning,
    },
    lookcodeCount: LOOKCODE_WORD_SLOTS,
    clientSlotCount: CLIENT_LOOKCODE_SLOTS,
    lookcodes: words,
    nonzeroSlotIndices: words
      .map((word, slot) => (word === 0 ? null : slot))
      .filter((slot) => slot !== null),
    provenance: [...provenance],
    decodedBySlot,
    unresolved,
  };
}
