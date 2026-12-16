import fs from 'node:fs';

const FIELD_TYPES = new Map([
  [0, 'decimal'],
  [1, 'tinyint'],
  [2, 'smallint'],
  [3, 'int'],
  [4, 'float'],
  [5, 'double'],
  [7, 'timestamp'],
  [8, 'bigint'],
  [9, 'mediumint'],
  [10, 'date'],
  [11, 'time'],
  [12, 'datetime'],
  [13, 'year'],
  [14, 'newdate'],
  [15, 'varchar'],
  [16, 'bit'],
  [246, 'newdecimal'],
  [247, 'enum'],
  [248, 'set'],
  [249, 'tinyblob'],
  [250, 'mediumblob'],
  [251, 'longblob'],
  [252, 'blob'],
  [253, 'varchar'],
  [254, 'char'],
  [255, 'geometry'],
]);

const FIXED_WIDTHS = new Map([
  ['tinyint', 1],
  ['smallint', 2],
  ['mediumint', 3],
  ['int', 4],
  ['bigint', 8],
  ['float', 4],
  ['double', 8],
]);

const eucKr = new TextDecoder('euc-kr');

function readColumnNames(buffer, start, columnCount, fieldsPerScreen) {
  let position = start;
  const names = [];
  for (let index = 0; index < columnCount; index += 1) {
    if (index > 0 && index % fieldsPerScreen === 0) {
      position += 8;
      while (buffer[position] === 0x20) {
        position += 1;
      }
      position += 3;
    }
    const nameLength = buffer[position];
    position += 1;
    if (nameLength < 2) {
      throw new Error(`FRM 列名长度异常: ${nameLength}`);
    }
    names.push(buffer.toString('latin1', position, position + nameLength - 1));
    position += nameLength - 1;
    if (index < columnCount - 1) {
      position += 3;
    }
  }
  return { names, end: position };
}

export function parseLegacyFrm(buffer) {
  if (buffer.length < 0x1000 || buffer[0] !== 0xfe || buffer[1] !== 0x01) {
    throw new Error('不是可识别的 MySQL FRM 文件');
  }

  const frmVersion = buffer[2];
  const ioSize = buffer.readUInt16LE(6);
  const temporaryKeyLength = buffer.readUInt16LE(14);
  const recordLength = buffer.readUInt16LE(16);
  const keyInfoLength = buffer.readUInt16LE(28);
  const mysqlVersionId = buffer.readUInt32LE(51);
  const recordOffset = ioSize + temporaryKeyLength + recordLength;
  const formInfoOffset =
    (Math.floor((recordOffset + keyInfoLength) / ioSize) + 1) * ioSize;

  if (formInfoOffset + 292 > buffer.length) {
    throw new Error('FRM FormInfo 超出文件范围');
  }

  const columnCount = buffer.readUInt16LE(formInfoOffset + 258);
  const fieldsPerScreen = buffer[formInfoOffset + 291];
  const namesStart = formInfoOffset + 291 + 1 + 46;
  const { names, end: namesEnd } = readColumnNames(
    buffer,
    namesStart,
    columnCount,
    fieldsPerScreen,
  );

  let position = namesEnd + 1;
  const columns = [];
  for (const name of names) {
    if (position + 17 > buffer.length) {
      throw new Error(`FRM 列元数据不完整: ${name}`);
    }
    const data = buffer.subarray(position, position + 17);
    position += 17;
    const typeCode = data[13];
    const type = FIELD_TYPES.get(typeCode);
    if (!type) {
      throw new Error(`FRM 列 ${name} 使用了未支持的类型码 ${typeCode}`);
    }
    columns.push({
      name,
      type,
      typeCode,
      recordPosition:
        data[5] + (data[6] << 8) + ((data[4] & 0x7f) << 16),
      declaredLength: data[2],
      storedLength: data[3],
      intervalNumber: data[12],
      intervalLabels: [],
    });
  }

  const intervals = [];
  const metadataEnd = position;
  position =
    metadataEnd +
    names.length +
    names.reduce((total, name) => total + name.length, 0) +
    2;
  let seenIntervals = 0;
  for (const column of columns) {
    if (column.intervalNumber <= seenIntervals) {
      continue;
    }
    while (seenIntervals < column.intervalNumber) {
      if (position >= buffer.length) {
        throw new Error(`FRM 缺少列 ${column.name} 的枚举标签`);
      }
      const labels = [];
      let current = [];
      while (position < buffer.length) {
        const byte = buffer[position];
        position += 1;
        if (byte === 0xff) {
          if (current.length > 0) {
            labels.push(eucKr.decode(Buffer.from(current)));
            current = [];
          }
        } else if (byte === 0x00) {
          break;
        } else {
          current.push(byte);
        }
      }
      intervals.push(labels);
      seenIntervals += 1;
    }
  }
  for (const column of columns) {
    if (column.intervalNumber > 0) {
      column.intervalLabels = intervals[column.intervalNumber - 1] || [];
    }
  }

  for (let index = 0; index < columns.length; index += 1) {
    const column = columns[index];
    const nextPosition =
      index + 1 < columns.length
        ? columns[index + 1].recordPosition
        : recordLength + 1;
    column.dataOffset = column.recordPosition - 1;
    column.recordWidth = nextPosition - column.recordPosition;
    const fixedWidth = FIXED_WIDTHS.get(column.type);
    if (fixedWidth !== undefined && column.recordWidth < fixedWidth) {
      throw new Error(`FRM 列 ${column.name} 的记录宽度不足`);
    }
    if (
      column.dataOffset < 1 ||
      column.dataOffset >= recordLength ||
      column.recordWidth < 1 ||
      column.dataOffset + column.recordWidth > recordLength
    ) {
      throw new Error(`FRM 列 ${column.name} 超出固定记录范围`);
    }
  }

  return {
    frmVersion,
    mysqlVersionId,
    ioSize,
    recordLength,
    columns,
  };
}

function readSigned(buffer, offset, width) {
  if (width === 1) return buffer.readInt8(offset);
  if (width === 2) return buffer.readInt16LE(offset);
  if (width === 4) return buffer.readInt32LE(offset);
  if (width === 8) return Number(buffer.readBigInt64LE(offset));
  let value = 0;
  for (let index = 0; index < width; index += 1) {
    value += buffer[offset + index] * 2 ** (8 * index);
  }
  const signBit = 2 ** (width * 8 - 1);
  return value >= signBit ? value - signBit * 2 : value;
}

function readUnsigned(buffer, offset, width) {
  let value = 0n;
  for (let index = 0; index < width; index += 1) {
    value |= BigInt(buffer[offset + index]) << BigInt(index * 8);
  }
  return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : `0x${value.toString(16)}`;
}

function readColumnValue(record, column) {
  const offset = column.dataOffset;
  switch (column.type) {
    case 'tinyint':
    case 'smallint':
    case 'mediumint':
    case 'int':
    case 'bigint':
      return readSigned(record, offset, FIXED_WIDTHS.get(column.type));
    case 'float':
      return record.readFloatLE(offset);
    case 'double':
      return record.readDoubleLE(offset);
    case 'enum':
      return record[offset];
    case 'set':
      return readUnsigned(record, offset, column.recordWidth);
    case 'char':
    case 'varchar': {
      const field = record.subarray(offset, offset + column.recordWidth);
      const terminator = field.indexOf(0);
      const content = terminator >= 0 ? field.subarray(0, terminator) : field;
      return eucKr.decode(content).trimEnd();
    }
    default:
      throw new Error(`无法读取列 ${column.name} 的类型 ${column.type}`);
  }
}

export function readLegacyTableBuffers(
  frmBuffer,
  dataBuffer,
  { decoder = null, activeStates = [0xff] } = {},
) {
  const definition = parseLegacyFrm(frmBuffer);
  const data = dataBuffer;
  if (data.length % definition.recordLength !== 0) {
    throw new Error(
      `MYD 长度 ${data.length} 不是记录宽度 ${definition.recordLength} 的整数倍`,
    );
  }
  const activeStateSet = new Set(activeStates);
  if (
    activeStateSet.size === 0
    || Array.from(activeStateSet).some((state) => (
      !Number.isInteger(state) || state < 0 || state > 0xff
    ))
  ) {
    throw new RangeError('MYD activeStates 必须是 0..255 的整数数组');
  }

  const physicalRowCount = data.length / definition.recordLength;
  const rows = [];
  for (let rowIndex = 0; rowIndex < physicalRowCount; rowIndex += 1) {
    const record = data.subarray(
      rowIndex * definition.recordLength,
      (rowIndex + 1) * definition.recordLength,
    );
    if (!activeStateSet.has(record[0])) {
      continue;
    }
    const row = {};
    for (const column of definition.columns) {
      const value = readColumnValue(record, column);
      row[column.name] = decoder ? decoder(value, column) : value;
    }
    rows.push(row);
  }

  return {
    ...definition,
    physicalRowCount,
    rows,
  };
}

export function readLegacyTable(frmPath, dataPath, options = {}) {
  return {
    frmPath,
    dataPath,
    ...readLegacyTableBuffers(
      fs.readFileSync(frmPath),
      fs.readFileSync(dataPath),
      options,
    ),
  };
}
