import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

export const E120_WEAPON_DAMAGE_DATA_SOURCE =
  'zoned-e120-weapon-damage-tables-x86';

export const E120_TABLE_IDENTITIES = Object.freeze({
  craft_item_grade: Object.freeze({
    byteLength: 656,
    rows: 10,
    columns: 7,
    firstLabel: '10',
    lastLabel: '100',
    sha256: '0a5a9b71482cfe05ff0ec9c3a11f7d3a06451c834c505445cd654753fd2f54e9',
  }),
  melee_base_dps: Object.freeze({
    byteLength: 18_618,
    rows: 200,
    columns: 16,
    firstLabel: '1',
    lastLabel: '200',
    sha256: 'b784b0adfc27b37d6e14e328d762ff63ce3ca7cc41be5ec17612257c768c67b0',
  }),
  dps_compatiblelevel: Object.freeze({
    byteLength: 4_353,
    rows: 400,
    columns: 2,
    firstLabel: '1',
    lastLabel: '400',
    sha256: '8a965c5291e9cdf721a22f41d6bcdeccc6f6679bf38d4c7c58616cffea653d16',
  }),
  comp_lvl_weapon_dam_bonus: Object.freeze({
    byteLength: 1_717,
    rows: 200,
    columns: 1,
    firstLabel: '1',
    lastLabel: '200',
    sha256: 'a54f444ef88bcc7c69929bac5999c2b1b1e68ce332f704afa485f5375edb8020',
  }),
  stat_bonus: Object.freeze({
    byteLength: 31_735,
    rows: 255,
    columns: 32,
    firstLabel: '1',
    lastLabel: '255',
    sha256: '3d00b8585e1957294c7e43aa823ee2eeb86bc3a78d6cb935cb9774aadb3aac5b',
  }),
  skill_bonus: Object.freeze({
    byteLength: 1_565,
    rows: 33,
    columns: 11,
    firstLabel: '-2',
    lastLabel: '30',
    sha256: '45cedf0f5c0631353cfa1b191bed1fa1a0ea2f6761cc866af8cc7deb71f58e42',
  }),
});

export const E120_FLOAT_CONSTANT_IDENTITIES = Object.freeze({
  weaponMinBaseline: Object.freeze({
    address: 0x0814de18,
    hex: '0000c842',
    value: Math.fround(100),
  }),
  weaponMaxBaseline: Object.freeze({
    address: 0x0814de1c,
    hex: '0000c842',
    value: Math.fround(100),
  }),
  damageUnarmedSkillDelayScale: Object.freeze({
    address: 0x08151368,
    hex: '6f12833a',
    value: Math.fround(0.0010000000474974513),
  }),
  damageUnarmedDelayBaseMultiplier: Object.freeze({
    address: 0x0815136c,
    hex: '00004040',
    value: Math.fround(3),
  }),
  damageUnarmedDelayScale: Object.freeze({
    address: 0x08151370,
    hex: '00002041',
    value: Math.fround(10),
  }),
  unarmedSkillRate: Object.freeze({
    address: 0x081513d8,
    hex: 'cdcccc3d',
    value: Math.fround(0.10000000149011612),
  }),
  unarmedDamageConstant: Object.freeze({
    address: 0x081513dc,
    hex: '00008040',
    value: Math.fround(4),
  }),
  unarmedDelayRate: Object.freeze({
    address: 0x081513e0,
    hex: '8fc2753c',
    value: Math.fround(0.014999999664723873),
  }),
  unarmedDelayBase: Object.freeze({
    address: 0x081513e4,
    hex: '0000c03f',
    value: Math.fround(1.5),
  }),
  unarmedDelayMultiplier: Object.freeze({
    address: 0x081513e8,
    hex: '00002041',
    value: Math.fround(10),
  }),
  unarmedMaxRatio: Object.freeze({
    address: 0x081513ec,
    hex: '9a99193e',
    value: Math.fround(0.15000000596046448),
  }),
  unarmedMinRatio: Object.freeze({
    address: 0x081513f0,
    hex: 'cdcc4c3d',
    value: Math.fround(0.05000000074505806),
  }),
  dpsIndexLevelScale: Object.freeze({
    address: 0x081513f4,
    hex: '0000003f',
    value: Math.fround(0.5),
  }),
  dpsLevelIndexScale: Object.freeze({
    address: 0x081513f8,
    hex: '0000a040',
    value: Math.fround(5),
  }),
  weaponDamageBonusPercent: Object.freeze({
    address: 0x081513fc,
    hex: '0ad7233c',
    value: Math.fround(0.009999999776482582),
  }),
  npcBaseAttackPercent: Object.freeze({
    address: 0x08151400,
    hex: '0ad7233c',
    value: Math.fround(0.009999999776482582),
  }),
  npcWeaponAttackPercent: Object.freeze({
    address: 0x08151404,
    hex: '0ad7a33c',
    value: Math.fround(0.019999999552965164),
  }),
  damagePercent: Object.freeze({
    address: 0x0814ce64,
    hex: '0000c842',
    value: Math.fround(100),
  }),
  originDelaySkillScale: Object.freeze({
    address: 0x0814ce6c,
    hex: '6f12833a',
    value: Math.fround(0.0010000000474974513),
  }),
  originDelayBaseMultiplier: Object.freeze({
    address: 0x0814ce70,
    hex: '00004040',
    value: Math.fround(3),
  }),
  originDelayScale: Object.freeze({
    address: 0x0814ce74,
    hex: '00002041',
    value: Math.fround(10),
  }),
});

export const E120_FEATURE_SENTINELS = Object.freeze({
  min: -0x1591,
  max: -0x1590,
});

const ARCHIVE_GZIP_BASE64 = [
  'H4sIAAAAAAACCs2d347cOLKnX6Xgy8WcgYLBv3O32PMAA8xtAYVqu6bt02XaKGf39JzFvvuCvyAphVKZRfZxpRuwGVKmxPyKooLBYJD8v+/evz',
  'z+8/Tw6fT0+eHnl8cPT+/+9q6c3D0//fb0fH/619Pj1y/57vPT89PT3YfHz48/P+0+PH25+/jptH74+POn9/srf/t29/L07dO30/3p8eXzl5e7',
  '//1/7h4//Fc7k4w+f/r2rX+CXPBJpuX+RH/1Ptzdn5a/umW5255HZnXOOK8yG32v8+raZPQ5h2WVmdW9nmhzLf11oaTutctGZqvvrfc0SSqv5a',
  '/W2lVmp+4Nxqh7zWL1vZFWmb2+N0R9b9J/r8PfUGUOy+Vypb9y1H+vlGWVOep71bVUGTf3Jl5lTureZK261wX993peVplpWdRDUZVjLxct87u/',
  'vEPNe/jp8dvTw4ev3979TT64Kx/c/eff/3F/+iV/+vnj6YE+3p/+9fjyy5f3v+D42/Pjrz9/PD294Ozzv7+dPr3H4enp89fnR/n4X5/++/HlAw',
  '5fvvz86xOOfmof1ZzNJmejcjZrzmaTs1lzNj1n03I2H+8z3Z9sqUSWX0/iUJLN/ckGvj9Zm15L3BJGklxyS7Hku7yWOA4jSbb3J2dcyZdfSxzy',
  'fTXJ7v7kXMmXwmuJX+xIkv39ycWSr7WvJd6akSSXX6dYkOm1xEczkuR4f/IOyPRaEowdSXK6P/lUbmJ+LQnlAbyeoG0IXJi9fy2JpYReTzKVPy',
  'kUaPxxV5Po00iSyZTMU4GNryXJ8EiSiUvmvsCG15IU0kiSyd6fEo0VFi2cJtJM7v6UfLnb02sJ0TKT5oJMizH3p7T41xIiHybSXF5uWoouTI5f',
  'S8iwn0gzSpKklBYzmHLRosNpLhWPjNwPxpGUo5lIxdIyUmjLaGphr4ym2ZTnzezwYMxg6uxMmksdIruU3zDyNw2k3viJNJdXmGzAUxlOQ3k3h9',
  'NctC45V/4OtjSYRrweo2kubS15tr3ERtIEk200zSi1QLg/mME0pTSRZhPwFy2oA4Opgek5nGZT3vMYS+pLCzOSGlNKbDjNBn9RwG9EN5YaLnVm',
  'OEWvyCwo5YA3cyA1tjzF4TRz+dupNJ4UOY6lBu/wcJqL0WBMaY4o0WBqfNEow2kulozhYnWZZRlNA57KaJrL22dsaePNEv1gmoo9MpzmonGNw5',
  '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',
  'oqq6msprKaymoqq6mcpnKaymkqp6mcpnKaymkqp6mcpnKaymsqr6m8pvKaymsqr6m8pvKaymsqr6mCptK63WjdbrRuN1q3G63bjdbtRut2o3W7',
  '0brdaN1utG43WrcbrduN1u1G63ajdbvRut1o3W60bjdatxut243W7UbrdqN1u9G63WjdbrRuN1q3G63bWet21rqdtW5nrdtZ63bWup21bmet21',
  'nrdta6nbVuZ63bWet21rqdtW5nrdtZ63bWup21bmet21nrdta6nbVuZ63bWet21rqdtW5nrdtZ63bWup21bmet21nrdta6nbVuZ63bWet21rqd',
  'tW5nrdtZ63bWup21bmet21nrdta6nbVuZ63bWet21rqdtW5nrdtZ63bWup21bmet21nrdta6nbVuZ63bWet21rqdtW5nrdtZ63bWup21bmet21',
  'nrdta6nbVuZ63bWet21rqdtW5nrdtZ63bWup21bmet21nrdta6nbVuZ63bWet21rqdtW5nrdtZ63bWup21bmet21nrdta6nbVuZ63bWet21rqd',
  'tW5nrdvtVre/+8u74p59eP7t+UH2pnv48Pj54acv+dey+1f57gk+XvHm1u3rZDe7O1wFr24oe60Vj0vZrw3bFd3BpRvLnmRYhO4ODt3o7uDPjf',
  'EO7txU7ivODHsnztxUbqx6/a76cpdys2jzcrso8pKBrK5XsoD6JmSCzVSQC5abQS7YNMS07e9MyQVa2pRcoKAZfwDcmCUXcWKWXMSFWXKBMrbI',
  'BVu1IBf4WJELXKzUtslzKAjCYlZ34sslj030GGsx3FVfri+5sGw+cVc9uShMaFUpTiyhhFwwKX1p2+mhUGWbkpKL+HBLLuLCLblAZaJwoS1Run',
  'DeonStzE2+q45blC7ctihdOG1RunDZonThsEXpwl2L0sXkKJQuFphA6WLpeJQuZoygdB0mOyKXhBU06vZ8BqXrsfg/qolsFXAnrlmD0sXsTJSu',
  'x9YLJRdZWQK5YCEF5IIpXcgFi/C7uo2fQenWGVV34og1KF2sI4PSlVn0JZcgc3PvxAFrpNJiYj9ywXQa5II5LrZu92dQuphzjdLFxFuULiLPUb',
  'oIM0XpRpnAcSfOVkbpyiLyyCVi0sOduFkZpYtp6CjdhCkRJRcsQY7STVgcvuRSFAejdIvOYJRuUReM0sUUb5RugtMcucBlTm37QHbyNhIW8b+r',
  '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',
].join('');

function parseTsvTable(name, text, identity) {
  const rawLines = text.replaceAll('\r', '').split('\n');
  while (rawLines.length > 0 && rawLines.at(-1) === '') rawLines.pop();
  const header = rawLines[0].split('\t').map((cell) => cell.trim());
  const labels = [];
  const rows = rawLines.slice(1).map((line, index) => {
    const cells = line.split('\t').map((cell) => cell.trim());
    if (cells.length !== header.length) {
      throw new RangeError(
        `E120 表 ${name} 第 ${index + 1} 行列数不匹配`,
      );
    }
    labels.push(cells[0]);
    const values = cells.slice(1).map((cell) => Number(cell));
    if (values.some((value) => !Number.isFinite(value))) {
      throw new RangeError(
        `E120 表 ${name} 第 ${index + 1} 行含非法数值`,
      );
    }
    return Object.freeze(values);
  });
  if (
    rows.length !== identity.rows
    || rows.some((row) => row.length !== identity.columns)
    || labels[0] !== identity.firstLabel
    || labels.at(-1) !== identity.lastLabel
  ) {
    throw new RangeError(
      `E120 表 ${name} 尺寸或标签不匹配: ${rows.length} 行`,
    );
  }
  return Object.freeze({
    labels: Object.freeze(labels),
    rows: Object.freeze(rows),
  });
}

function decodeArchive() {
  const payload = JSON.parse(
    gunzipSync(Buffer.from(ARCHIVE_GZIP_BASE64, 'base64')).toString('utf8'),
  );
  const decoded = {};
  for (const [name, identity] of Object.entries(E120_TABLE_IDENTITIES)) {
    const text = payload[name];
    if (typeof text !== 'string') {
      throw new RangeError(`E120 canonical 表归档缺少 ${name}`);
    }
    const bytes = Buffer.from(text, 'latin1');
    if (
      bytes.length !== identity.byteLength
      || createHash('sha256').update(bytes).digest('hex') !== identity.sha256
    ) {
      throw new RangeError(`E120 canonical 表 ${name} 身份校验失败`);
    }
    decoded[name] = parseTsvTable(name, text, identity);
  }
  return decoded;
}

const decodedTables = decodeArchive();

export const E120_WEAPON_DAMAGE_TABLES = Object.freeze({
  craft_item_grade: decodedTables.craft_item_grade,
  melee_base_dps: decodedTables.melee_base_dps,
  dps_compatiblelevel: decodedTables.dps_compatiblelevel,
  comp_lvl_weapon_dam_bonus: decodedTables.comp_lvl_weapon_dam_bonus,
  stat_bonus: decodedTables.stat_bonus,
  skill_bonus: decodedTables.skill_bonus,
});

export const E120_FLOAT_CONSTANTS = Object.freeze(
  Object.fromEntries(
    Object.entries(E120_FLOAT_CONSTANT_IDENTITIES).map(([name, entry]) => [
      name,
      entry.value,
    ]),
  ),
);
