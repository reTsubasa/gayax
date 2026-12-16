import { createHash } from 'node:crypto';

export const ART_DAT_SLOT_BYTES = 0xb70;
export const ART_DAT_HEADER_BYTES = 4;

export const ART_DAT_FIELD_LAYOUT = Object.freeze({
  fileHeader: Object.freeze([
    Object.freeze({
      key: 'declaredRecordCount',
      offset: 0,
      bytes: ART_DAT_HEADER_BYTES,
      type: 'uint32-le',
    }),
  ]),
  verifiedRecordFields: Object.freeze([
    Object.freeze({
      key: 'artId',
      offset: 0x008,
      bytes: 4,
      type: 'uint32-le',
    }),
    Object.freeze({
      key: 'name',
      offset: 0x010,
      bytes: 256,
      type: 'cstring-gbk',
    }),
    Object.freeze({
      key: 'description1',
      offset: 0x240,
      bytes: 255,
      type: 'cstring-gbk',
    }),
    Object.freeze({
      key: 'description2',
      offset: 0x440,
      bytes: 255,
      type: 'cstring-gbk',
    }),
    Object.freeze({
      key: 'description3',
      offset: 0x640,
      bytes: 255,
      type: 'cstring-gbk',
    }),
    Object.freeze({
      key: 'description4',
      offset: 0xa78,
      bytes: ART_DAT_SLOT_BYTES - 0xa78,
      type: 'cstring-gbk',
    }),
  ]),
});

export const ART_DAT_EVIDENCE_BOUNDARY = Object.freeze({
  confidence: 'structure-verified',
  verified:
    '文件头记录数、固定槽长、槽索引、ArtID、NUL 结尾 GBK 名称与四段描述文本；'
    + '逐槽原始哈希及未知字节区指纹。',
  unknownFields: '仅保留显式未知区范围的 SHA-256 原始指纹，不推断字段语义。',
  descriptionLabels: 'description1..4 仅按文件偏移顺序命名，不赋予业务角色语义。',
  skillIdToArtId: 'not-evidenced',
  skillIdToMagicId: 'not-evidenced',
  artIdToMagicId: 'not-evidenced',
  artFieldToMagicResource: 'not-evidenced',
});

export const SPELL_SOUND_EVIDENCE_BOUNDARY = Object.freeze({
  confidence: 'table-verified',
  verified: 'effectSourceId 到 WAV 文件名的原表映射，以及空编号占位行。',
  skillIdToEffectSourceId: 'not-evidenced',
  playbackTiming: 'not-evidenced',
  audioFileClosure: 'not-evidenced-by-this-table',
});

const gbk = new TextDecoder('gbk');
const VERIFIED_RECORD_RANGES = ART_DAT_FIELD_LAYOUT.verifiedRecordFields
  .map((field) => Object.freeze({
    start: field.offset,
    end: field.offset + field.bytes,
  }));

function createUnknownRanges(knownRanges) {
  const sorted = [...knownRanges].sort((left, right) => left.start - right.start);
  const ranges = [];
  let cursor = 0;
  for (const range of sorted) {
    if (range.start < cursor || range.end <= range.start || range.end > ART_DAT_SLOT_BYTES) {
      throw new Error('ART_DAT 已验证字段范围无效或重叠');
    }
    if (range.start > cursor) {
      ranges.push(Object.freeze({ start: cursor, end: range.start }));
    }
    cursor = range.end;
  }
  if (cursor < ART_DAT_SLOT_BYTES) {
    ranges.push(Object.freeze({ start: cursor, end: ART_DAT_SLOT_BYTES }));
  }
  return Object.freeze(ranges);
}

const REGULAR_UNKNOWN_RANGES = createUnknownRanges(VERIFIED_RECORD_RANGES);
const SLOT_ZERO_UNKNOWN_RANGES = createUnknownRanges([
  Object.freeze({ start: 0, end: ART_DAT_HEADER_BYTES }),
  ...VERIFIED_RECORD_RANGES,
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function describeRanges(ranges) {
  return ranges.map((range) => ({
    start: range.start,
    end: range.end,
    bytes: range.end - range.start,
  }));
}

function hashRanges(slot, ranges) {
  const hash = createHash('sha256');
  let bytes = 0;
  for (const range of ranges) {
    hash.update(slot.subarray(range.start, range.end));
    bytes += range.end - range.start;
  }
  return { bytes, sha256: hash.digest('hex') };
}

function decodeCString(slot, field, slotIndex) {
  const region = slot.subarray(field.offset, field.offset + field.bytes);
  const terminator = region.indexOf(0);
  if (terminator < 0) {
    throw new Error(
      `ART_DAT 槽 ${slotIndex} 字段 ${field.key} 在 ${field.bytes} B 内缺少 NUL 终止符`,
    );
  }
  return gbk.decode(region.subarray(0, terminator));
}

function fieldByKey(key) {
  const field = ART_DAT_FIELD_LAYOUT.verifiedRecordFields.find(
    (candidate) => candidate.key === key,
  );
  if (!field) {
    throw new Error(`ART_DAT 缺少字段定义：${key}`);
  }
  return field;
}

function contiguousRanges(ids) {
  const sorted = [...ids].sort((left, right) => left - right);
  const ranges = [];
  for (const id of sorted) {
    const previous = ranges.at(-1);
    if (previous && id === previous.end + 1) {
      previous.end = id;
      previous.count += 1;
    } else {
      ranges.push({ start: id, end: id, count: 1 });
    }
  }
  return ranges;
}

export function parseArtDat(input) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
  if (buffer.length < ART_DAT_HEADER_BYTES) {
    throw new Error('ART_DAT 文件头被截断');
  }
  if (buffer.length % ART_DAT_SLOT_BYTES !== 0) {
    throw new Error(
      `ART_DAT 长度 ${buffer.length} 不是固定槽长 ${ART_DAT_SLOT_BYTES} 的整数倍`,
    );
  }

  const totalSlotCount = buffer.length / ART_DAT_SLOT_BYTES;
  const declaredRecordCount = buffer.readUInt32LE(0);
  if (declaredRecordCount < 1 || declaredRecordCount > totalSlotCount) {
    throw new Error(
      `ART_DAT 声明记录数 ${declaredRecordCount} 超出槽数范围 1..${totalSlotCount}`,
    );
  }

  const nameField = fieldByKey('name');
  const descriptionFields = [
    fieldByKey('description1'),
    fieldByKey('description2'),
    fieldByKey('description3'),
    fieldByKey('description4'),
  ];
  const records = [];
  const unknownAggregateHash = createHash('sha256');
  let unknownAggregateBytes = 0;

  for (let slotIndex = 0; slotIndex < declaredRecordCount; slotIndex += 1) {
    const sourceOffset = slotIndex * ART_DAT_SLOT_BYTES;
    const slot = buffer.subarray(sourceOffset, sourceOffset + ART_DAT_SLOT_BYTES);
    const ranges = slotIndex === 0
      ? SLOT_ZERO_UNKNOWN_RANGES
      : REGULAR_UNKNOWN_RANGES;
    const unknownFields = hashRanges(slot, ranges);
    for (const range of ranges) {
      unknownAggregateHash.update(slot.subarray(range.start, range.end));
    }
    unknownAggregateBytes += unknownFields.bytes;
    records.push({
      slotIndex,
      sourceOffset,
      artId: slot.readUInt32LE(fieldByKey('artId').offset),
      name: decodeCString(slot, nameField, slotIndex),
      descriptions: descriptionFields.map(
        (field) => decodeCString(slot, field, slotIndex),
      ),
      headerOverlap: slotIndex === 0,
      rawSlotSha256: sha256(slot),
      unknownFields,
    });
  }

  const trailingSlotsOffset = declaredRecordCount * ART_DAT_SLOT_BYTES;
  const trailingSlots = buffer.subarray(trailingSlotsOffset);
  if (trailingSlots.some((byte) => byte !== 0)) {
    throw new Error('ART_DAT 声明记录数之后的尾部槽包含非零字节');
  }

  const nonPlaceholderRecords = records.filter((record) => record.artId !== 0);
  const nonPlaceholderArtIds = nonPlaceholderRecords.map((record) => record.artId);
  const uniqueNonPlaceholderArtIds = new Set(nonPlaceholderArtIds).size;
  const nonPlaceholderArtIdsStrictlyIncreasing = nonPlaceholderArtIds.every(
    (artId, index) => index === 0 || artId > nonPlaceholderArtIds[index - 1],
  );

  return {
    schema: 1,
    format: 'gayax-art-dat-fixed-slots-v1',
    source: {
      bytes: buffer.length,
      sha256: sha256(buffer),
    },
    layout: {
      slotBytes: ART_DAT_SLOT_BYTES,
      headerBytes: ART_DAT_HEADER_BYTES,
      totalSlotCount,
      declaredRecordCount,
      trailingEmptySlotCount: totalSlotCount - declaredRecordCount,
      fields: ART_DAT_FIELD_LAYOUT,
    },
    unknownFields: {
      algorithm: 'sha256',
      input: 'concatenated unknown raw ranges in slot order',
      bytes: unknownAggregateBytes,
      sha256: unknownAggregateHash.digest('hex'),
      aggregateExcludesTrailingEmptySlots: true,
      regularSlotRanges: describeRanges(REGULAR_UNKNOWN_RANGES),
      slotZeroRanges: describeRanges(SLOT_ZERO_UNKNOWN_RANGES),
      trailingEmptySlots: {
        bytes: trailingSlots.length,
        allZero: true,
        sha256: sha256(trailingSlots),
      },
    },
    summary: {
      declaredRecords: records.length,
      nonPlaceholderRecords: nonPlaceholderRecords.length,
      placeholderRecords: records.length - nonPlaceholderRecords.length,
      uniqueNonPlaceholderArtIds,
      firstNonPlaceholderArtId: nonPlaceholderArtIds[0] ?? null,
      lastNonPlaceholderArtId: nonPlaceholderArtIds.at(-1) ?? null,
      nonPlaceholderArtIdsStrictlyIncreasing,
    },
    records,
  };
}

export function parseSpellSoundTable(input) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
  const text = buffer.toString('utf8');
  if (text.includes('\uFFFD')) {
    throw new Error('spellsound.txt 含无效 UTF-8 字节');
  }

  const crlfCount = (text.match(/\r\n/g) ?? []).length;
  const withoutCrlf = text.replaceAll('\r\n', '');
  const lfCount = (withoutCrlf.match(/\n/g) ?? []).length;
  const crCount = (withoutCrlf.match(/\r/g) ?? []).length;
  const lines = text.split(/\r\n|\n|\r/);
  const mappings = [];
  const emptySourceIds = [];
  const seenSourceIds = new Set();
  let beginCount = 0;
  let endCount = 0;
  let eofCount = 0;
  let inSourceBlock = false;
  let endedSourceBlock = false;

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const line = lines[index].trim();
    if (line === '') {
      continue;
    }
    if (line === '#BeginSourceID') {
      beginCount += 1;
      if (beginCount !== 1 || inSourceBlock || endedSourceBlock) {
        throw new Error(`spellsound.txt 第 ${lineNumber} 行 #BeginSourceID 位置无效`);
      }
      inSourceBlock = true;
      continue;
    }
    if (line === '#EndSourceID') {
      endCount += 1;
      if (!inSourceBlock || endedSourceBlock) {
        throw new Error(`spellsound.txt 第 ${lineNumber} 行 #EndSourceID 位置无效`);
      }
      inSourceBlock = false;
      endedSourceBlock = true;
      continue;
    }
    if (line === '#EOF') {
      eofCount += 1;
      if (eofCount !== 1 || !endedSourceBlock) {
        throw new Error(`spellsound.txt 第 ${lineNumber} 行 #EOF 位置无效`);
      }
      continue;
    }
    if (!inSourceBlock || eofCount > 0) {
      throw new Error(`spellsound.txt 第 ${lineNumber} 行不在 SourceID 区块内：${line}`);
    }

    const match = /^#(\d+)(?:[ \t]+(.*?))?[ \t]*$/.exec(line);
    if (!match) {
      throw new Error(`spellsound.txt 第 ${lineNumber} 行格式未知：${line}`);
    }
    const effectSourceId = Number(match[1]);
    if (!Number.isSafeInteger(effectSourceId) || effectSourceId <= 0) {
      throw new Error(`spellsound.txt 第 ${lineNumber} 行编号无效：${match[1]}`);
    }
    if (seenSourceIds.has(effectSourceId)) {
      throw new Error(`spellsound.txt 第 ${lineNumber} 行编号重复：${effectSourceId}`);
    }
    seenSourceIds.add(effectSourceId);

    const fileName = (match[2] ?? '').trim();
    if (fileName === '') {
      emptySourceIds.push(effectSourceId);
      continue;
    }
    if (
      pathIsUnsafeWavName(fileName)
    ) {
      throw new Error(`spellsound.txt 第 ${lineNumber} 行 WAV 文件名无效：${fileName}`);
    }
    mappings.push({ effectSourceId, fileName });
  }

  if (beginCount !== 1 || endCount !== 1 || eofCount !== 1 || inSourceBlock) {
    throw new Error('spellsound.txt 缺少完整的 SourceID 区块或 EOF 标记');
  }

  const mappingIds = mappings.map((mapping) => mapping.effectSourceId);
  const sortedMappingIds = [...mappingIds].sort((left, right) => left - right);
  const sortedEmptyIds = [...emptySourceIds].sort((left, right) => left - right);
  return {
    schema: 1,
    format: 'gayax-source-id-wav-table-v1',
    source: {
      bytes: buffer.length,
      sha256: sha256(buffer),
      lineEndings: {
        crlf: crlfCount,
        lf: lfCount,
        cr: crCount,
      },
    },
    markers: {
      beginSourceId: beginCount,
      endSourceId: endCount,
      eof: eofCount,
    },
    mappings,
    emptySourceIds: sortedEmptyIds,
    summary: {
      mappingCount: mappings.length,
      emptySourceIdCount: sortedEmptyIds.length,
      firstEffectSourceId: sortedMappingIds[0] ?? null,
      lastEffectSourceId: sortedMappingIds.at(-1) ?? null,
      effectSourceIdsStrictlyIncreasing: mappingIds.every(
        (id, index) => index === 0 || id > mappingIds[index - 1],
      ),
      sourceIdRanges: contiguousRanges(mappingIds),
      emptySourceIdRanges: contiguousRanges(sortedEmptyIds),
    },
  };
}

function pathIsUnsafeWavName(fileName) {
  if (!/^[A-Za-z0-9_.-]+\.wav$/i.test(fileName)) {
    return true;
  }
  return fileName === '.wav' || fileName.includes('..');
}
