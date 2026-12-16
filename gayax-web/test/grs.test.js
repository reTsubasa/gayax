import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createKeyStream,
  decodeGrsEntry,
  decodeGrsResource,
  readGrsIndex,
  xoredWithKeyStream,
} from '../scripts/grs.js';

const MAGIC = Buffer.from('GAYAX GAME RESOURCE STORAGE v0.1\0\x1a', 'latin1');

function buildGrs(root, files) {
  const keyStream = createKeyStream();
  const encoded = files.map((file) => {
    const plain = Buffer.from(file.content);
    return {
      ...file,
      plain,
      encrypted: xoredWithKeyStream(plain, keyStream),
      hash: Buffer.alloc(16, 0xab),
    };
  });

  const chunks = [MAGIC];
  const uint32 = (value) => {
    const buffer = Buffer.alloc(4);
    buffer.writeUInt32LE(value >>> 0);
    return buffer;
  };
  const rootName = Buffer.from(root, 'latin1');
  const dataLength = encoded.reduce((sum, file) => sum + file.encrypted.length, 0);
  chunks.push(uint32(0), uint32(dataLength), uint32(rootName.length), rootName);
  chunks.push(uint32(16), Buffer.alloc(16, 0xcd), uint32(encoded.length));

  for (const file of encoded) {
    const name = Buffer.from(file.name, 'latin1');
    chunks.push(
      uint32(name.length),
      name,
      uint32(file.timestamp),
      uint32(file.encrypted.length ^ name.length),
      file.hash,
    );
  }
  for (const file of encoded) {
    chunks.push(file.encrypted);
  }
  return Buffer.concat(chunks);
}

test('GRS 索引按名称长度还原真实大小并定位数据', () => {
  const buffer = buildGrs('/lang/936', [
    { name: '/a.txt', timestamp: 1, content: 'alpha' },
    { name: '/sub/b.bin', timestamp: 2, content: [0, 1, 2, 3, 255] },
  ]);

  const index = readGrsIndex(buffer);
  assert.equal(index.root, '/lang/936');
  assert.equal(index.entries.length, 2);
  assert.equal(index.entries[0].size, 5);
  assert.equal(index.entries[1].size, 5);
  assert.equal(index.entries[1].offset, index.entries[0].offset + 5);
});

test('GRS 数据使用固定 Park-Miller 密钥流异或还原', () => {
  const buffer = buildGrs('/lang/936', [
    { name: '/hello.txt', timestamp: 3, content: 'hello gayax' },
  ]);
  const index = readGrsIndex(buffer);
  const data = decodeGrsEntry(buffer, index, index.entries[0], createKeyStream());
  assert.equal(data.toString('latin1'), 'hello gayax');
});

test('GRS 资源条目可继续还原客户端资源层，且不影响文本的单层解码', () => {
  const keyStream = createKeyStream();
  const text = Buffer.from('plain text resource');
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
  const resourceEncryptedPng = xoredWithKeyStream(png, keyStream);
  const buffer = buildGrs('/binary', [
    { name: '/a.txt', timestamp: 1, content: text },
    { name: '/b.png', timestamp: 2, content: resourceEncryptedPng },
  ]);
  const index = readGrsIndex(buffer);

  assert.equal(
    decodeGrsEntry(buffer, index, index.entries[0], keyStream).toString('latin1'),
    'plain text resource',
  );
  assert.deepEqual(
    decodeGrsResource(buffer, index, index.entries[1], keyStream).subarray(0, 8),
    png.subarray(0, 8),
  );
});

test('被截断或魔数错误的 GRS 会被拒绝', () => {
  const buffer = buildGrs('/x', [{ name: '/a', timestamp: 1, content: 'abc' }]);
  assert.throws(() => readGrsIndex(buffer.subarray(0, buffer.length - 1)), /数据区长度不匹配/);
  const badMagic = Buffer.from(buffer);
  badMagic[0] = 0x58;
  assert.throws(() => readGrsIndex(badMagic), /不是 GRS v0.1/);
});

