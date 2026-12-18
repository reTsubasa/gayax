import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

export const E84_MAINHAND_TABLE_SOURCE =
  'zoned-e84-mainhand-tables-x86';

export const E84_MAINHAND_TABLE_IDENTITIES = Object.freeze({
  random_1_100: Object.freeze({
    byteLength: 6824,
    rows: 1000,
    columns: 1,
    sha256: 'b784e75e1286c60ed1059d64bc35166aff75a31e01fbb74a9b26b43dbbbd1ce6',
  }),
  attack_vs_miss: Object.freeze({
    byteLength: 24925,
    rows: 200,
    columns: 33,
    sha256: '3a90f5e052c31e409164496b4c320a2ee4c2a2b98abcaede938abe08706767a5',
  }),
  attack_vs_evade: Object.freeze({
    byteLength: 27186,
    rows: 200,
    columns: 33,
    sha256: '8aa1fd53975e0808834bb57dcea2b68c48d3e947b7da43b8a939f58d57cb42af',
  }),
  attack_vs_parry: Object.freeze({
    byteLength: 27187,
    rows: 200,
    columns: 33,
    sha256: '037b35f36341a0f085cfbe97dc2d4811bc805d0e9c5dedfd5ebbc073ad932acb',
  }),
  attack_vs_block: Object.freeze({
    byteLength: 27186,
    rows: 200,
    columns: 33,
    sha256: '8aa1fd53975e0808834bb57dcea2b68c48d3e947b7da43b8a939f58d57cb42af',
  }),
  miss_prob: Object.freeze({
    byteLength: 7156,
    rows: 200,
    columns: 8,
    sha256: '630e406c0a83f61b3e2cfb4f03a6cfad0422193b8739670032931c73bc95dbf2',
  }),
  evade_prob: Object.freeze({
    byteLength: 5155,
    rows: 200,
    columns: 8,
    sha256: 'b1cf3f92eb8cf209d625f41dcc59dea3e9f5d29cd8082c682ef257e10f4fa0ac',
  }),
  parry_prob: Object.freeze({
    byteLength: 7155,
    rows: 200,
    columns: 8,
    sha256: '7ee273f10777378eb9ce206ca18609d4cb8bd2ca689002013ef63b5c6a66134d',
  }),
  block_prob: Object.freeze({
    byteLength: 7155,
    rows: 200,
    columns: 8,
    sha256: '3ae888534cbceb5ee2d2d265b88d509a043b6e69b6161b289b2b43a93c29b9df',
  }),
  strength: Object.freeze({
    byteLength: 2799,
    rows: 100,
    columns: 8,
    sha256: 'f2cb79669c4492633270b4967075ba2da6124323de2b986b29096a4a5627c3e8',
  }),
  strength_mod: Object.freeze({
    byteLength: 227,
    rows: 4,
    columns: 6,
    sha256: 'd1422f89d98ab7ff4ab45746ec657186f16395fbd404f2e9d920cb08925b5292',
  }),
  war_balance_mod: Object.freeze({
    byteLength: 218,
    rows: 4,
    columns: 6,
    sha256: 'feab7ca9800ff3b5b275ab94da053725c3c0e96f820dd53457675ab1f4a6e252',
  }),
});

const ARCHIVE_GZIP_BASE64 = [
  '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',
].join('');

function parseTsvTable(name, text, expected) {
  const rawLines = text.replaceAll('\r', '').split('\n');
  while (rawLines.length > 0 && rawLines.at(-1) === '') rawLines.pop();
  const header = rawLines[0].split('\t').map((cell) => cell.trim());
  const rows = rawLines.slice(1).map((line, index) => {
    const cells = line.split('\t').map((cell) => cell.trim());
    if (cells.length !== header.length) {
      throw new RangeError(
        `E84 表 ${name} 第 ${index + 1} 行列数不匹配`,
      );
    }
    const values = cells.slice(1).map((cell) => Number(cell));
    if (values.some((value) => !Number.isFinite(value))) {
      throw new RangeError(`E84 表 ${name} 第 ${index + 1} 行含非法数值`);
    }
    return Object.freeze(values);
  });
  if (
    rows.length !== expected.rows
    || rows.some((row) => row.length !== expected.columns)
  ) {
    throw new RangeError(
      `E84 表 ${name} 尺寸不匹配: ${rows.length} 行`,
    );
  }
  return Object.freeze(rows);
}

function decodeArchive() {
  const payload = JSON.parse(
    gunzipSync(Buffer.from(ARCHIVE_GZIP_BASE64, 'base64')).toString('utf8'),
  );
  const decoded = {};
  for (const [name, identity] of Object.entries(E84_MAINHAND_TABLE_IDENTITIES)) {
    const text = payload[name];
    if (typeof text !== 'string') {
      throw new RangeError(`E84 主手表归档缺少 ${name}`);
    }
    const bytes = Buffer.from(text, 'latin1');
    if (
      bytes.length !== identity.byteLength
      || createHash('sha256').update(bytes).digest('hex') !== identity.sha256
    ) {
      throw new RangeError(`E84 主手表 ${name} 身份校验失败`);
    }
    decoded[name] = parseTsvTable(name, text, identity);
  }
  return decoded;
}

const decodedTables = decodeArchive();

export const E84_MAINHAND_TABLES = Object.freeze({
  random_1_100: decodedTables.random_1_100,
  attack_vs_miss: decodedTables.attack_vs_miss,
  attack_vs_evade: decodedTables.attack_vs_evade,
  attack_vs_parry: decodedTables.attack_vs_parry,
  attack_vs_block: decodedTables.attack_vs_block,
  miss_prob: decodedTables.miss_prob,
  evade_prob: decodedTables.evade_prob,
  parry_prob: decodedTables.parry_prob,
  block_prob: decodedTables.block_prob,
  strength: decodedTables.strength,
  strength_mod: decodedTables.strength_mod,
  war_balance_mod: decodedTables.war_balance_mod,
});

export const E84_RANDOM_1_TO_100_TABLE = Object.freeze(
  decodedTables.random_1_100.map((row) => row[0]),
);
