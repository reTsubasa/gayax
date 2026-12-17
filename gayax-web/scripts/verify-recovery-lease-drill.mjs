import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e93-recovery-lease';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const defaultServerRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const serverRoot = process.env.GAYAX_E93_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E93_SERVER_ROOT)
  : defaultServerRoot;
const writeMode = process.argv.includes('--write');

const snapshot = {
  capturedAtUtc: '2026-12-17T20:34:25Z',
  captureWindowLocal: '2026-12-18 04:34:25 +08:00',
  accessMode: 'ssh-cli-readonly',
  vmwareGuiUsed: false,
  host: {
    name: 'test.gayax.com',
    ipv4: '192.168.150.128',
    os: 'Red Hat Linux release 7.3 (Valhalla)',
    kernel: 'Linux 2.4.18-3bigmem #1 SMP Thu Apr 18 07:17:10 EDT 2002 i686',
    uptime: '5:18',
  },
  capacity: {
    memoryApproximateGiB: 1,
    swapApproximateGiB: 2,
    rootFilesystemApproximateMiB: 372,
    homeFilesystemApproximateGiB: 77,
    varFilesystemApproximateGiB: 77,
  },
  processes: {
    gameProcessesRunning: [],
    baseServicesObserved: ['sshd', 'mysqld', 'portmap', 'rpc.statd', 'sendmail', 'cron/atd'],
    targetPortsClosed: [36000, 37000, 38000, 44000, 45000, 46000, 46001, 48000, 48399],
  },
  recoveryScan: {
    logicalDatabaseDumpFound: false,
    databaseDumpFileCount: 0,
    rollbackBundleFound: false,
    backupCorePresentAndEmpty: true,
    varBackupsPresent: false,
    atJobsPresent: 0,
    customCronRecoveryHookFound: false,
    runlevelRecoveryHookFound: false,
    backupNamedArtifactsFound: [
      '/home/game/newworld/mux.tar',
      '/home/game/newworld/zoned/accountd.backup',
    ],
    unrelatedAlternateBinariesObserved: [
      '/home/game/newworld/zoned/.gamed.ztXT6N',
      '/home/game/newworld/zoned/accountd94-20',
    ],
  },
  databaseStorage: {
    schemasObserved: ['Account', 'BillSystem', 'CharDev', 'CharDevSleep', 'NewWorld'],
    liveDataFilesObserved: true,
    innodbFilesObserved: true,
    binlogsObserved: true,
    verifiedColdBackupCopyFound: false,
    documentedPointInTimeRecoveryFound: false,
  },
  credentials: {
    recordedInArtifacts: false,
    extractedForReadOnlySshOnlyInMemory: true,
  },
};

const artifactSpecs = [
  {
    id: 'mux-software-archive',
    relativePath: 'game/newworld/mux.tar',
    logicalPath: 'server/home/game/newworld/mux.tar',
    byteLength: 940769,
    sha1: '1a160dca0c2d99d7fc41853da2cf3a38291e0ebe',
    sha256: '0a3753d31452f4c73e1cd173a4ecb411c1308d42452c132135e71024c99c059b',
    remoteSha1: '1a160dca0c2d99d7fc41853da2cf3a38291e0ebe',
    classification: 'gzip-compressed software tar archive',
  },
  {
    id: 'accountd-alternate-binary',
    relativePath: 'game/newworld/zoned/accountd.backup',
    logicalPath: 'server/home/game/newworld/zoned/accountd.backup',
    byteLength: 307545,
    sha1: 'feced26033a1c77d7b0dd101840a490dc500724c',
    sha256: '215a7d565353b89eeec5ebbcf55242c8320c3e3f0a9b66e2377da0906b8cbd74',
    remoteSha1: 'feced26033a1c77d7b0dd101840a490dc500724c',
    classification: 'alternate ELF32 executable, not database data',
  },
  {
    id: 'hidden-gamed-alternate-binary',
    relativePath: 'game/newworld/zoned/.gamed.ztXT6N',
    logicalPath: 'server/home/game/newworld/zoned/.gamed.ztXT6N',
    byteLength: 318017,
    sha1: '3206d9a36d1f490617ee41285aa907f8b0560e9a',
    sha256: 'c5be61c64b055c0ab6f59fbb2b5d9bc8af352ae9f1be6397114e8cf11482b378',
    classification: 'stripped alternate ELF32 executable',
  },
  {
    id: 'accountd-version-alternate-binary',
    relativePath: 'game/newworld/zoned/accountd94-20',
    logicalPath: 'server/home/game/newworld/zoned/accountd94-20',
    byteLength: 311047,
    sha1: '8af9dd5535057643be3e825cb5f835d5c534dfdf',
    sha256: '141ea9818c75b6d862ab8160f1f28a2aefe13026e0f44ebdc8a2d0705300d8b5',
    classification: 'alternate ELF32 executable',
  },
  {
    id: 'game-start-stop-bridge',
    relativePath: 'game/newworld/zoned/GameStartStop',
    logicalPath: 'server/home/game/newworld/zoned/GameStartStop',
    byteLength: 199458,
    sha1: '4ac85aced5fc00d7a3f7a61c5ee365e57bbed76d',
    sha256: '85ad92da0d9e14fb0e2f3ffe54ecc0b2600c5f0e119168f430e963bf8892b0a9',
    remoteSha1: '4ac85aced5fc00d7a3f7a61c5ee365e57bbed76d',
    classification: 'ELF32 little-endian control bridge',
  },
  {
    id: 'test-zone-list',
    relativePath: 'game/newworld/zoned/zone_list/test',
    logicalPath: 'server/home/game/newworld/zoned/zone_list/test',
    byteLength: 93,
    sha1: '30ec4bb6751e3823cac26263afe4f8f84927f048',
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
    remoteSha1: '30ec4bb6751e3823cac26263afe4f8f84927f048',
    classification: '18-zone host list',
  },
];

const scriptSpecs = [
  {
    id: 'game-start',
    relativePath: 'game/newworld/zoned/start',
    byteLength: 803,
    sha1: 'c1711297b8a86c4ecaa0cb8a507e6a2a30e9fa24',
    sha256: '7fabf0d033acd2b81ea3c5796ace6166b7482af9b282a340a808ac76696595bf',
    remoteSha1: 'c1711297b8a86c4ecaa0cb8a507e6a2a30e9fa24',
  },
  {
    id: 'game-stop',
    relativePath: 'game/newworld/zoned/stop',
    byteLength: 682,
    sha1: '9fabb46c84acfbaab424adf12a24453f126ad47f',
    sha256: 'a78dd2f6cdd2cb9c70bc92402fe33b632bed254124d7a67e0dbb4b988a41e9c6',
    remoteSha1: '9fabb46c84acfbaab424adf12a24453f126ad47f',
  },
  {
    id: 'game-stop-all-zoned',
    relativePath: 'game/newworld/zoned/stop_all_zoned',
    byteLength: 585,
    sha1: 'bac4460ef15cac491a92865ce851a9852730abb9',
    sha256: '731a5e0379ca167abf8e3b69c356c754eb46647d8c8f9a31c4c651bc7c2639cb',
  },
  {
    id: 'game-stop-start',
    relativePath: 'game/newworld/zoned/stop_start',
    byteLength: 895,
    sha1: '11b4e7e3a2a25872f9668225606c90ad329af327',
    sha256: 'f3e2e2eec93b28747e5adb9ea0a7be434a21b506863fd3682b0790577221ed97',
  },
  {
    id: 'game-stop-reset',
    relativePath: 'game/newworld/zoned/stop_reset',
    byteLength: 756,
    sha1: '0e920a2de095fab321e3d709100e781ff60ed318',
    sha256: '46fca7935658e09624bec74d3075bd2a1702b99ffc929defd91ed6262d9fde35',
  },
  {
    id: 'game-restart-all',
    relativePath: 'game/newworld/zoned/restart_all',
    byteLength: 334,
    sha1: 'cbdf31b3b7084805de971d272b93e31342ed1d8e',
    sha256: '6e035fc074ad7392535a09e25269f9870f6462aa254047a12a62d7a39b94101a',
    remoteSha1: 'cbdf31b3b7084805de971d272b93e31342ed1d8e',
  },
  {
    id: 'game-restart-zoned',
    relativePath: 'game/newworld/zoned/restart_zoned',
    byteLength: 247,
    sha1: '0962ce87a446ee585a633268a6762a0284d7ce07',
    sha256: '38108fe0bd7b834da56fd840b780f5b74d2f2fb07c9697a04ebf0b4008dc5d3f',
    remoteSha1: '0962ce87a446ee585a633268a6762a0284d7ce07',
  },
  {
    id: 'game-reset-all-zoned',
    relativePath: 'game/newworld/zoned/reset_all_zoned',
    byteLength: 351,
    sha1: 'b9ec373fe5e94e56a625786e9eab432d244692b7',
    sha256: 'bc50705e2690a1c04c3a8403b0483bdda73ac2bad3aeb01d8ac5be500ea42fe1',
    remoteSha1: 'b9ec373fe5e94e56a625786e9eab432d244692b7',
  },
  {
    id: 'game-kill-all-zoned',
    relativePath: 'game/newworld/zoned/kill_all_zoned',
    byteLength: 346,
    sha1: '9554d3a9cf8a1aef90eaa5b9da423e13739c5c69',
    sha256: 'bd421cb7756c427d683e21b4a897515114d8e07ca60d5b0e6bfd42645481d51d',
    remoteSha1: '9554d3a9cf8a1aef90eaa5b9da423e13739c5c69',
  },
  {
    id: 'game-fast-reset',
    relativePath: 'game/newworld/zoned/fast_reset',
    byteLength: 314,
    sha1: '6257f37a247626d586169897c8af139c058d9302',
    sha256: 'fc4f1ec6ca9a6ee486d5cc68972d16a929c422e264d13abb27d7b86ccb74313f',
    remoteSha1: '6257f37a247626d586169897c8af139c058d9302',
  },
  {
    id: 'game-start-zoned',
    relativePath: 'game/newworld/zoned/start_zoned',
    byteLength: 895,
    sha1: '220f67a68cb239342b570ce093bbc940262f8844',
    sha256: 'af7a48dce030f65aef2e273f289610e15d8f6d67766cd3f524d8efc818803a81',
  },
  {
    id: 'game-start-netd',
    relativePath: 'game/newworld/zoned/start_netd',
    byteLength: 556,
    sha1: '8654c25df7f822ca555371b534c965ad85d792a4',
    sha256: '416ec4a73b696ed89df8de55790236517921744fdf46548b0ec4345ecc3ffc3d',
  },
  {
    id: 'game-start-mux',
    relativePath: 'game/newworld/zoned/start_mux',
    byteLength: 335,
    sha1: 'e3732d936233e920a93d667bec86d8fe3a99e549',
    sha256: '70d0fafe5efcb62602b41b8c0bf0f5dd3f47395946517d4cd049edb3ea819792',
  },
  {
    id: 'game-start-mux2',
    relativePath: 'game/newworld/zoned/start_mux2',
    byteLength: 525,
    sha1: 'a969e28daa134a56c281be6491e2b64a63199a6d',
    sha256: 'b8edd4d9f004a71ee869f852da875212d2cd498376ac85df0a7c9e8b14b417c2',
  },
  {
    id: 'game-start-gamed',
    relativePath: 'game/newworld/zoned/start_gamed',
    byteLength: 97,
    sha1: 'd7c837d20f29beab038553f9b6445e5552532bbb',
    sha256: '41e477a421cf384d821bb2ea840f6a44c7625767fd7c1566a6e358299dfed7a1',
  },
  {
    id: 'game-start-accountd',
    relativePath: 'game/newworld/zoned/start_accountd',
    byteLength: 79,
    sha1: '609927dedfcce094eb50927c289e39197f9ba902',
    sha256: 'f34389d4c0888b052d1b46c068306c9250da03da070a0db1cf008619da7f6df1',
  },
  {
    id: 'accountd-wrapper-start',
    relativePath: 'accountd/account/start.sh',
    byteLength: 55,
    sha1: '1cc0a22c62215ff943e40257c0832cb554818091',
    sha256: '7fe26a2501c21f695c2c40bd6264948d018614ef30b3b314301b391e176f4820',
    remoteSha1: '1cc0a22c62215ff943e40257c0832cb554818091',
  },
  {
    id: 'accountd-wrapper-stop',
    relativePath: 'accountd/account/stop.sh',
    byteLength: 50,
    sha1: '1f0d8877dcc05a8006cce89a95bbdbdb7b755134',
    sha256: 'ad51f8a342e9c6044f6698bd1c2efee7116a64e584e646efc030f7793dced408',
    remoteSha1: '1f0d8877dcc05a8006cce89a95bbdbdb7b755134',
  },
  {
    id: 'accountd-start',
    relativePath: 'accountd/account/zoned/start',
    byteLength: 511,
    sha1: '8318b19059b451f8fcb93f22a6ffc8e32816286b',
    sha256: '221a3b0857e8fc999e64bff1d2ee22c19007525b1ed1fe110d94742e1143cad9',
    remoteSha1: '8318b19059b451f8fcb93f22a6ffc8e32816286b',
  },
  {
    id: 'accountd-stop',
    relativePath: 'accountd/account/zoned/stop',
    byteLength: 493,
    sha1: 'eae97961ace26d8234d40b18a097d9bc154d08b5',
    sha256: '6b17e4ebe44d3f119910ce9f41a0d9d20bf77bb7f04c5f569168818122c7d106',
    remoteSha1: 'eae97961ace26d8234d40b18a097d9bc154d08b5',
  },
  {
    id: 'accountd-stop-reset',
    relativePath: 'accountd/account/zoned/stop_reset',
    byteLength: 756,
    sha1: '0e920a2de095fab321e3d709100e781ff60ed318',
    sha256: '46fca7935658e09624bec74d3075bd2a1702b99ffc929defd91ed6262d9fde35',
  },
  {
    id: 'accountd-reset-all-zoned',
    relativePath: 'accountd/account/zoned/reset_all_zoned',
    byteLength: 348,
    sha1: '1902ce66becde7358449c345e2ad0c20a0f105cd',
    sha256: '0c82ddf0d59dcb63d8540a909eca7e0917b5adfe2fb55a46541e895a307ce462',
  },
];

const functionSpecs = [
  {
    name: 'init_db',
    start: 0x08049670,
    end: 0x080496cc,
    symbolSize: 91,
    sha256: 'd6fcb10d333a0d10e0dae06431b53ebedbbd741564773d3a1e8de25890bf33a9',
    prefixHex: '5589e583ec08',
  },
  {
    name: 'do_read_serverdata_in_account',
    start: 0x080496cc,
    end: 0x08049874,
    symbolSize: 424,
    sha256: 'ad62d15245e320c582c5a47edb00141c39c46a914f8513b34dba915c7ad7b0a8',
    prefixHex: '5589e581ec18100000',
  },
  {
    name: 'do_run_script_with_serverdata',
    start: 0x08049874,
    end: 0x08049974,
    symbolSize: 255,
    sha256: '9b8ac96e1fba913c1f7cc56a955ba38576a73d8696700ee7ca5a7b212e12bf4b',
    prefixHex: '5589e581ec18040000',
  },
  {
    name: 'do_write_serverdata_in_account',
    start: 0x08049974,
    end: 0x080499b8,
    symbolSize: 67,
    sha256: 'f3c991a742417154f6f1d6b3a76f7ea3e3a1ffc0fc5c21a20a3f540b206d77ac',
    prefixHex: '5589e581ec08080000',
  },
  {
    name: 'do_demon_serverdata_in_account',
    start: 0x080499b8,
    end: 0x08049a2c,
    symbolSize: 115,
    sha256: '87104537a43e296226690d4ff80af0b3a61c4116eadf1cadda23ba2e1c380040',
    prefixHex: '5589e583ec28',
  },
  {
    name: 'signal_setup',
    start: 0x08049a2c,
    end: 0x08049a54,
    symbolSize: 38,
    sha256: '757d88ca09558067ad99f599462b242ead8f245e878e73d7dd39a5abece45ce2',
    prefixHex: '5589e583ec08',
  },
  {
    name: 'main',
    start: 0x08049a54,
    end: 0x08049cb0,
    symbolSize: 598,
    sha256: 'f33b1ac3a8ff5ed84fe57e0dd0fdd0581a3aed370db719521673d05a2b19c8b9',
    prefixHex: '5589e583ec18',
  },
];

const expectedStrings = [
  [
    0x080570c0,
    'select CharDevServerID,stoparg1,stoparg2,auto+0 from ServerData where ServerID=%d',
    'readServerDataQuery',
  ],
  [0x08057112, './stop %d %d', 'stopCommandFormat'],
  [0x0805711f, 'w', 'popenMode'],
  [0x08057121, './start %s %d %d %s', 'startWithBillingFormat'],
  [0x08057135, './start %s %d %d', 'startWithoutBillingFormat'],
  [
    0x08057160,
    "update ServerData set realStatus='up', auto='auto-stay', stoparg1=0, stoparg2=0 where ServerID=%d",
    'writeServerDataUpdate',
  ],
  [0x08057265, '/home/game/newworld/zoned', 'workingDirectory'],
];

const expectedZoneList = [
  '000',
  '120',
  '121',
  '122',
  '131',
  '199',
  '220',
  '221',
  '222',
  '299',
  '320',
  '321',
  '322',
  '399',
  '410',
  '499',
  '599',
  '520',
];

const outputFileNames = [
  'source-identity.json',
  'ops-contract.json',
  'long-run-log-evidence.json',
  'backup-restore-assessment.json',
  'lease-fault-cases.json',
  'recovery-drill-report.json',
  'evidence.json',
];

const checks = [];

function sha1(buffer) {
  return createHash('sha1').update(buffer).digest('hex');
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function hex(value, width = 8) {
  return `0x${(value >>> 0).toString(16).padStart(width, '0')}`;
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function check(id, condition, message, details = null) {
  const ok = Boolean(condition);
  const entry = { id, ok };
  if (!ok) {
    entry.message = message;
    if (details !== null) entry.details = details;
  }
  checks.push(entry);
  return ok;
}

function closeCheckGroup(prefix, ok, failMessages) {
  check(prefix, ok, failMessages.length === 0 ? 'group passed' : failMessages.join('; '));
}

function readRequired(relativePath) {
  const absolutePath = path.join(serverRoot, relativePath);
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`missing required mirror input: ${relativePath}`);
  }
  return fs.readFileSync(absolutePath);
}

function readProject(relativePath) {
  return fs.readFileSync(path.join(projectRoot, relativePath));
}

function parseElf(buffer) {
  if (buffer.subarray(0, 4).toString('hex') !== '7f454c46') {
    throw new Error('input is not an ELF binary');
  }
  const elfClass = buffer.readUInt8(4);
  const endianness = buffer.readUInt8(5);
  if (elfClass !== 1 || endianness !== 1) {
    throw new Error(`expected ELF32 little-endian, got class=${elfClass} data=${endianness}`);
  }
  const type = buffer.readUInt16LE(16);
  const machine = buffer.readUInt16LE(18);
  const entry = buffer.readUInt32LE(24);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const programHeaders = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    programHeaders.push({
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNameTable.fileOffset + section.nameOffset;
    const end = buffer.indexOf(0, start);
    section.name = buffer.subarray(start, end).toString('latin1');
  }
  const symbols = [];
  const symbolsByName = new Map();
  const symbolsByAddress = new Map();
  for (const section of sections.filter(
    (candidate) => candidate.name === '.symtab' || candidate.name === '.dynsym',
  )) {
    if (!section.entrySize) continue;
    const stringTable = sections[section.link];
    const symbolCount = Math.floor(section.size / section.entrySize);
    for (let index = 0; index < symbolCount; index += 1) {
      const offset = section.fileOffset + index * section.entrySize;
      const nameOffset = buffer.readUInt32LE(offset);
      if (nameOffset === 0) continue;
      const nameStart = stringTable.fileOffset + nameOffset;
      const nameEnd = buffer.indexOf(0, nameStart);
      const symbol = {
        name: buffer.subarray(nameStart, nameEnd).toString('latin1'),
        value: buffer.readUInt32LE(offset + 4),
        size: buffer.readUInt32LE(offset + 8),
        info: buffer.readUInt8(offset + 12),
        other: buffer.readUInt8(offset + 13),
        sectionIndex: buffer.readUInt16LE(offset + 14),
        table: section.name,
      };
      symbol.type = symbol.info & 0x0f;
      symbol.binding = symbol.info >>> 4;
      symbols.push(symbol);
      if (!symbolsByName.has(symbol.name)) symbolsByName.set(symbol.name, []);
      symbolsByName.get(symbol.name).push(symbol);
      if (!symbolsByAddress.has(symbol.value)) symbolsByAddress.set(symbol.value, []);
      symbolsByAddress.get(symbol.value).push(symbol);
    }
  }
  const textSection = sections.find((section) => section.name === '.text');
  return {
    magic: '7f454c46',
    elfClass,
    endianness,
    type,
    machine,
    entry,
    programHeaders,
    sections,
    symbols,
    symbolsByName,
    symbolsByAddress,
    textSection,
  };
}

function symbolByName(elf, name) {
  const matches = elf.symbolsByName.get(name) || [];
  if (matches.length !== 1) {
    throw new Error(`expected one symbol ${name}, found ${matches.length}`);
  }
  return matches[0];
}

function readVirtualBytes(buffer, elf, address, length) {
  const segment = elf.programHeaders.find(
    (candidate) =>
      candidate.type === 1 &&
      address >= candidate.virtualAddress &&
      address + length <= candidate.virtualAddress + candidate.fileSize,
  );
  if (!segment) throw new Error(`unmapped ELF address ${hex(address)} length ${length}`);
  const offset = segment.fileOffset + (address - segment.virtualAddress);
  return buffer.subarray(offset, offset + length);
}

function readCString(buffer, elf, address) {
  const start = readVirtualBytes(buffer, elf, address, 1).byteOffset;
  const end = buffer.indexOf(0, start);
  if (end < 0) throw new Error(`unterminated string at ${hex(address)}`);
  return buffer.subarray(start, end).toString('latin1');
}

function callTargetAt(buffer, elf, address) {
  const bytes = readVirtualBytes(buffer, elf, address, 5);
  if (bytes[0] !== 0xe8) return null;
  return (address + 5 + bytes.readInt32LE(1)) >>> 0;
}

function branchTargetAt(buffer, elf, address, opcode) {
  const bytes = readVirtualBytes(buffer, elf, address, 2);
  if (bytes[0] !== opcode) return null;
  return (address + 2 + bytes.readInt8(1)) >>> 0;
}

function verifyArtifactInput(buffer, spec) {
  check(`${spec.id}.bytes`, buffer.length === spec.byteLength, `expected ${spec.byteLength}, got ${buffer.length}`);
  const actualSha1 = sha1(buffer);
  const actualSha256 = sha256(buffer);
  check(`${spec.id}.sha1`, actualSha1 === spec.sha1, `expected ${spec.sha1}, got ${actualSha1}`);
  check(`${spec.id}.sha256`, actualSha256 === spec.sha256, `expected ${spec.sha256}, got ${actualSha256}`);
  if (spec.remoteSha1) {
    check(
      `${spec.id}.remoteSha1`,
      actualSha1 === spec.remoteSha1,
      `remote snapshot SHA-1 mismatch: ${spec.remoteSha1} vs ${actualSha1}`,
    );
  }
  return { byteLength: buffer.length, sha1: actualSha1, sha256: actualSha256 };
}

function parseOctalAscii(buffer, start, length) {
  const value = buffer
    .subarray(start, start + length)
    .toString('latin1')
    .replace(/\0.*$/, '')
    .trim();
  return value ? Number.parseInt(value, 8) : 0;
}

function parseTarMembers(gzipBuffer) {
  const tarBuffer = zlib.gunzipSync(gzipBuffer);
  const members = [];
  let offset = 0;
  while (offset + 512 <= tarBuffer.length) {
    const header = tarBuffer.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const name = header.subarray(0, 100).toString('latin1').replace(/\0.*$/, '');
    const size = parseOctalAscii(header, 124, 12);
    const type = String.fromCharCode(header[156] || 0x30);
    const content = tarBuffer.subarray(offset + 512, offset + 512 + size);
    members.push({
      name,
      type: type === '5' ? 'directory' : type === '0' ? 'file' : `type-${type}`,
      size,
      sha256: sha256(content),
    });
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  if (offset > tarBuffer.length || !tarBuffer.subarray(offset).every((byte) => byte === 0)) {
    throw new Error('tar archive contains trailing non-zero data');
  }
  return members;
}

function countMatches(text, pattern) {
  return [...text.matchAll(pattern)].length;
}

function sleepNumbers(text) {
  return [...text.matchAll(/^\s*sleep\s+(\d+)\s*$/gm)].map((match) => Number(match[1]));
}

function sumSleeps(text) {
  return sleepNumbers(text).reduce((total, value) => total + value, 0);
}

function hasOrderedActiveLines(text, patterns) {
  let patternIndex = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (patterns[patternIndex] && patterns[patternIndex].test(line)) {
      patternIndex += 1;
    }
  }
  return patternIndex === patterns.length;
}

function extractCredentialTokens(text) {
  const tokens = new Set();
  for (const line of text.split(/\r?\n/)) {
    if (!/\bmysql\b/i.test(line)) continue;
    for (const match of line.matchAll(/\s-p([^\s]+)/g)) {
      const token = match[1];
      if (token.length >= 4 && !token.startsWith('$') && !token.startsWith('[')) {
        tokens.add(token);
      }
    }
  }
  return tokens;
}

function buildElfEvidence(bridgeBuffer) {
  const elf = parseElf(bridgeBuffer);
  check('elf.magic', elf.magic === '7f454c46', 'ELF magic mismatch');
  check('elf.class', elf.elfClass === 1, `expected ELFCLASS32, got ${elf.elfClass}`);
  check('elf.endianness', elf.endianness === 1, `expected little-endian, got ${elf.endianness}`);
  check('elf.type', elf.type === 2, `expected ET_EXEC=2, got ${elf.type}`);
  check('elf.machine', elf.machine === 3, `expected EM_386=3, got ${elf.machine}`);
  check('elf.entry', elf.entry === 0x08049570, `unexpected entry ${hex(elf.entry)}`);

  const functions = [];
  for (const spec of functionSpecs) {
    let symbol = null;
    try {
      symbol = symbolByName(elf, spec.name);
    } catch (error) {
      check(`elf.function.${spec.name}.symbol`, false, error.message);
      continue;
    }
    check(`elf.function.${spec.name}.address`, symbol.value === spec.start, `expected ${hex(spec.start)}, got ${hex(symbol.value)}`);
    check(`elf.function.${spec.name}.symbolSize`, symbol.size === spec.symbolSize, `expected ${spec.symbolSize}, got ${symbol.size}`);
    const span = readVirtualBytes(bridgeBuffer, elf, spec.start, spec.end - spec.start);
    const spanSha256 = sha256(span);
    check(`elf.function.${spec.name}.spanBytes`, span.length === spec.end - spec.start, 'function span size mismatch');
    check(`elf.function.${spec.name}.sha256`, spanSha256 === spec.sha256, `expected ${spec.sha256}, got ${spanSha256}`);
    check(
      `elf.function.${spec.name}.prefix`,
      span.subarray(0, spec.prefixHex.length / 2).toString('hex') === spec.prefixHex,
      'function prefix mismatch',
    );
    const nextSymbols = elf.symbols
      .filter((candidate) => candidate.type === 2 && candidate.value > spec.start)
      .sort((left, right) => left.value - right.value);
    const nextFunction = nextSymbols[0];
    check(
      `elf.function.${spec.name}.nextSpan`,
      Boolean(nextFunction) && nextFunction.value === spec.end,
      `next function address mismatch: expected ${hex(spec.end)}, got ${nextFunction ? hex(nextFunction.value) : 'none'}`,
    );
    functions.push({
      name: spec.name,
      start: hex(spec.start),
      end: hex(spec.end),
      symbolSize: symbol.size,
      spanSize: span.length,
      sha256: spanSha256,
      prefixHex: spec.prefixHex,
    });
  }

  const strings = [];
  for (const [address, expected, label] of expectedStrings) {
    const actual = readCString(bridgeBuffer, elf, address);
    check(`elf.string.${label}`, actual === expected, `string mismatch at ${hex(address)}`);
    strings.push({ label, address: hex(address), value: actual });
  }

  function assertCall(id, address, expectedTarget, expectedName) {
    const target = callTargetAt(bridgeBuffer, elf, address);
    check(
      `elf.call.${id}`,
      target === expectedTarget,
      `expected target ${hex(expectedTarget)} at ${hex(address)}, got ${target === null ? 'null' : hex(target)}`,
    );
    const names = (elf.symbolsByAddress.get(expectedTarget) || []).map((entry) => entry.name);
    check(
      `elf.call.${id}.symbol`,
      names.includes(expectedName) || names.some((name) => name.startsWith(`${expectedName}@`)),
      `expected symbol ${expectedName} at ${hex(expectedTarget)}, got ${names.join(',')}`,
    );
  }

  assertCall('read-mysql-query', 0x08049715, 0x0804d0bc, 'mysql_query');
  assertCall('read-mysql-store-result', 0x08049738, 0x0804c394, 'mysql_store_result');
  assertCall('read-mysql-num-rows', 0x08049765, 0x0804ce08, 'mysql_num_rows');
  assertCall('read-mysql-fetch-row', 0x080497b1, 0x0804d47c, 'mysql_fetch_row');
  assertCall('read-mysql-free-result', 0x08049865, 0x0804d350, 'mysql_free_result');

  const storeAnchors = [
    [0x080497fd, '8b45088910', 'offset0'],
    [0x0804981a, '8b4508895004', 'offset4'],
    [0x08049838, '8b4508895008', 'offset8'],
    [0x08049856, '8b450889500c', 'offset12'],
  ];
  for (const [address, expectedHex, label] of storeAnchors) {
    const actual = readVirtualBytes(bridgeBuffer, elf, address, expectedHex.length / 2).toString('hex');
    check(`elf.read.store.${label}`, actual === expectedHex, `expected ${expectedHex}, got ${actual}`);
  }

  check(
    'elf.run.autoBranch',
    readVirtualBytes(bridgeBuffer, elf, 0x08049887, 6).toString('hex') === '83780c02754f',
    'auto=2 branch signature mismatch',
  );
  check(
    'elf.run.autoStartBranch',
    readVirtualBytes(bridgeBuffer, elf, 0x080498df, 6).toString('hex') === '83780c030f85',
    'auto=3 branch signature mismatch',
  );
  check(
    'elf.run.stopFormat',
    readVirtualBytes(bridgeBuffer, elf, 0x08049899, 5).toString('hex') === '6812710508',
    'stop format address mismatch',
  );
  check(
    'elf.run.startWithBillingFormat',
    readVirtualBytes(bridgeBuffer, elf, 0x0804990a, 5).toString('hex') === '6821710508',
    'billing start format address mismatch',
  );
  check(
    'elf.run.startWithoutBillingFormat',
    readVirtualBytes(bridgeBuffer, elf, 0x08049933, 5).toString('hex') === '6835710508',
    'plain start format address mismatch',
  );
  check(
    'elf.run.popenMode',
    readVirtualBytes(bridgeBuffer, elf, 0x080498b0, 5).toString('hex') === '681f710508',
    'popen mode address mismatch',
  );
  assertCall('run-popen-stop', 0x080498bc, 0x0804921c, 'popen');
  assertCall('run-pclose-stop', 0x080498cf, 0x0804917c, 'pclose');
  assertCall('run-popen-start-billing', 0x08049956, 0x0804921c, 'popen');
  assertCall('run-pclose-start-billing', 0x08049969, 0x0804917c, 'pclose');

  check(
    'elf.write.sql',
    readVirtualBytes(bridgeBuffer, elf, 0x08049986, 5).toString('hex') === '6860710508',
    'write SQL address mismatch',
  );
  assertCall('write-mysql-query', 0x080499a9, 0x0804d0bc, 'mysql_query');

  assertCall('demon-init-db', 0x080499c5, 0x08049670, 'init_db');
  assertCall('demon-bzero-context', 0x080499dd, 0x0804946c, 'bzero');
  assertCall('demon-read-serverdata', 0x080499ec, 0x080496cc, 'do_read_serverdata_in_account');
  assertCall('demon-run-script', 0x08049a0c, 0x08049874, 'do_run_script_with_serverdata');
  assertCall('demon-write-serverdata', 0x08049a14, 0x08049974, 'do_write_serverdata_in_account');
  assertCall('demon-mysql-close', 0x08049a21, 0x0804bbb4, 'mysql_close');
  check(
    'elf.demon.initFailureBranch',
    readVirtualBytes(bridgeBuffer, elf, 0x080499ce, 4).toString('hex') === '7504eb57',
    'init_db failure branch mismatch',
  );
  check(
    'elf.demon.readFailureSkipsCommand',
    branchTargetAt(bridgeBuffer, elf, 0x080499fd, 0x74) === 0x08049a14,
    'read failure branch does not converge on unconditional DB write',
  );
  check(
    'elf.demon.autoOneSkipsCommand',
    readVirtualBytes(bridgeBuffer, elf, 0x080499ff, 4).toString('hex') === '837de401'
      && branchTargetAt(bridgeBuffer, elf, 0x08049a03, 0x74) === 0x08049a14,
    'auto=1 branch mismatch',
  );
  const betweenWriteAndClose = readVirtualBytes(bridgeBuffer, elf, 0x08049a19, 8).toString('hex');
  check(
    'elf.demon.writeResultNotChecked',
    betweenWriteAndClose === '83ec0c6880b40608',
    `unexpected instructions between write and mysql_close: ${betweenWriteAndClose}`,
  );

  check(
    'elf.main.chdirPath',
    readVirtualBytes(bridgeBuffer, elf, 0x08049c53, 5).toString('hex') === '6865720508',
    'chdir path address mismatch',
  );
  assertCall('main-chdir', 0x08049c58, 0x080492dc, 'chdir');
  assertCall('main-signal-setup', 0x08049c8c, 0x08049a2c, 'signal_setup');
  assertCall('main-demon', 0x08049c94, 0x080499b8, 'do_demon_serverdata_in_account');
  check(
    'elf.main.sleep120Arg',
    readVirtualBytes(bridgeBuffer, elf, 0x08049c9c, 2).toString('hex') === '6a78',
    'sleep argument is not 120 seconds',
  );
  assertCall('main-sleep', 0x08049c9e, 0x0804930c, 'sleep');
  check(
    'elf.main.loop',
    branchTargetAt(bridgeBuffer, elf, 0x08049ca6, 0xeb) === 0x08049c94,
    'main loop target mismatch',
  );

  const actionFormats = strings.filter((entry) =>
    ['stopCommandFormat', 'startWithBillingFormat', 'startWithoutBillingFormat'].includes(entry.label),
  );
  const controlSummary = {
    binaryRole: 'manual ServerData command bridge and status writer',
    pollIntervalSeconds: 120,
    commandStates: {
      autoNotOne: 'eligible for script dispatch',
      autoOne: 'skip script dispatch and still write status up',
      autoTwo: 'dispatch stop command',
      autoThree: 'dispatch start command',
    },
    sqlRead:
      'select CharDevServerID,stoparg1,stoparg2,auto+0 from ServerData where ServerID=%d',
    sqlWrite:
      "update ServerData set realStatus='up', auto='auto-stay', stoparg1=0, stoparg2=0 where ServerID=%d",
    commandFormats: actionFormats.map((entry) => entry.value),
    popenMode: 'w',
    unconditionalStatusWriteAfterDbInit: true,
    commandResultChecked: false,
    writeResultChecked: false,
    healthProbePresent: false,
    readinessGatePresent: false,
    backupRestoreOrLeaseLogicPresent: false,
  };

  return {
    header: {
      magic: elf.magic,
      class: elf.elfClass,
      endianness: elf.endianness,
      type: elf.type,
      machine: elf.machine,
      entry: hex(elf.entry),
      programHeaderCount: elf.programHeaders.length,
      sectionCount: elf.sections.length,
      symbolCount: elf.symbols.length,
    },
    functions,
    strings,
    controlSummary,
  };
}

function createLeaseModel() {
  let state = {
    leases: {},
    migrations: {},
    requests: {},
    journal: [],
    revision: 0,
  };

  function clone(value) {
    return structuredClone(value);
  }

  function failure(code, extra = {}) {
    return { ok: false, code, ...extra };
  }

  function success(code, extra = {}) {
    return { ok: true, code, ...extra };
  }

  function execute(request, handler) {
    if (!request || typeof request.requestId !== 'string' || request.requestId.length === 0) {
      return failure('INVALID_REQUEST');
    }
    const existing = state.requests[request.requestId];
    if (existing) {
      if (existing.kind !== request.kind || existing.payloadDigest !== request.payloadDigest) {
        return failure('IDEMPOTENCY_CONFLICT', { duplicate: true });
      }
      return {
        ...clone(existing.response),
        duplicate: true,
        replayOf: request.requestId,
      };
    }
    const before = clone(state);
    try {
      const result = handler(state);
      if (!result.ok) return result;
      if (request.failPersistence) {
        throw Object.assign(new Error('injected persistence failure'), {
          code: 'PERSISTENCE_UNAVAILABLE',
        });
      }
      state.revision += 1;
      const committed = { ...result, leaseRevision: state.revision };
      state.requests[request.requestId] = {
        kind: request.kind,
        payloadDigest: request.payloadDigest,
        response: clone(committed),
      };
      state.journal.push({
        sequence: state.journal.length + 1,
        requestId: request.requestId,
        kind: request.kind,
        characterId: request.characterId,
        atMs: request.nowMs,
        payloadDigest: request.payloadDigest,
        leaseRevision: state.revision,
      });
      return committed;
    } catch (error) {
      state = before;
      return failure(error && error.code ? error.code : 'INTERNAL_ERROR', { persisted: false });
    }
  }

  function grant(request) {
    return execute(request, (currentState) => {
      const current = currentState.leases[request.characterId];
      if (current && request.nowMs < current.expiresAtMs) {
        return failure('LEASE_ACTIVE', { currentEpoch: current.epoch, currentOwner: current.owner });
      }
      const epoch = current ? current.epoch + 1 : 1;
      const lease = {
        characterId: request.characterId,
        owner: request.owner,
        epoch,
        phase: 'active',
        issuedAtMs: request.nowMs,
        expiresAtMs: request.nowMs + request.ttlMs,
        ttlMs: request.ttlMs,
      };
      currentState.leases[request.characterId] = lease;
      return success('GRANTED', { lease: clone(lease) });
    });
  }

  function renew(request) {
    return execute(request, (currentState) => {
      const current = currentState.leases[request.characterId];
      if (!current) return failure('LEASE_NOT_FOUND');
      if (request.nowMs >= current.expiresAtMs) return failure('LEASE_EXPIRED');
      if (current.owner !== request.owner) return failure('LEASE_OWNED_BY_OTHER');
      if (current.epoch !== request.epoch) return failure('STALE_EPOCH');
      if (current.phase !== 'active') return failure('LEASE_NOT_ACTIVE');
      current.expiresAtMs = request.nowMs + request.ttlMs;
      current.ttlMs = request.ttlMs;
      return success('RENEWED', { lease: clone(current) });
    });
  }

  function transfer(request) {
    return execute(request, (currentState) => {
      const current = currentState.leases[request.characterId];
      if (!current) return failure('LEASE_NOT_FOUND');
      if (current.epoch !== request.epoch) return failure('STALE_EPOCH');
      if (current.owner !== request.fromOwner) return failure('LEASE_OWNED_BY_OTHER');
      if (current.phase !== 'active') return failure('LEASE_NOT_ACTIVE');
      if (request.nowMs < current.expiresAtMs) return failure('LEASE_ACTIVE');
      const previousOwner = current.owner;
      current.owner = request.toOwner;
      current.epoch += 1;
      current.issuedAtMs = request.nowMs;
      current.expiresAtMs = request.nowMs + request.ttlMs;
      current.ttlMs = request.ttlMs;
      const migration = {
        id: request.requestId,
        characterId: request.characterId,
        fromOwner: previousOwner,
        toOwner: request.toOwner,
        epoch: current.epoch,
        status: 'prepared',
        preparedAtMs: request.nowMs,
        committedAtMs: null,
        rolledBackAtMs: null,
        targetPosition: null,
      };
      currentState.migrations[request.requestId] = migration;
      return success('TRANSFERRED', {
        lease: clone(current),
        migration: clone(migration),
      });
    });
  }

  function validatePreparedMigration(currentState, request) {
    const current = currentState.leases[request.characterId];
    if (!current) return { error: failure('LEASE_NOT_FOUND') };
    if (current.epoch !== request.epoch) return { error: failure('STALE_EPOCH') };
    if (current.owner !== request.owner) return { error: failure('LEASE_OWNED_BY_OTHER') };
    if (current.phase !== 'active') return { error: failure('LEASE_NOT_ACTIVE') };
    if (request.nowMs >= current.expiresAtMs) return { error: failure('LEASE_EXPIRED') };
    const migration = currentState.migrations[request.migrationId];
    if (
      !migration ||
      migration.characterId !== request.characterId ||
      migration.epoch !== request.epoch ||
      migration.toOwner !== request.owner ||
      migration.status !== 'prepared'
    ) {
      return { error: failure('MIGRATION_NOT_PREPARED') };
    }
    return { current, migration };
  }

  function commitMigration(request) {
    return execute(request, (currentState) => {
      const validated = validatePreparedMigration(currentState, request);
      if (validated.error) return validated.error;
      validated.migration.status = 'committed';
      validated.migration.committedAtMs = request.nowMs;
      validated.migration.targetPosition = clone(request.targetPosition);
      return success('MIGRATION_COMMITTED', {
        lease: clone(validated.current),
        migration: clone(validated.migration),
      });
    });
  }

  function rollbackMigration(request) {
    return execute(request, (currentState) => {
      const validated = validatePreparedMigration(currentState, request);
      if (validated.error) return validated.error;
      const previousEpoch = validated.current.epoch;
      validated.current.owner = validated.migration.fromOwner;
      validated.current.epoch = previousEpoch + 1;
      validated.current.issuedAtMs = request.nowMs;
      validated.current.expiresAtMs = request.nowMs + request.ttlMs;
      validated.current.ttlMs = request.ttlMs;
      validated.migration.status = 'rolled_back';
      validated.migration.rolledBackAtMs = request.nowMs;
      return success('MIGRATION_ROLLED_BACK', {
        lease: clone(validated.current),
        migration: clone(validated.migration),
        fencingEpoch: validated.current.epoch,
      });
    });
  }

  function writeState(request) {
    return execute(request, (currentState) => {
      const current = currentState.leases[request.characterId];
      if (!current) return failure('LEASE_NOT_FOUND');
      if (current.epoch !== request.epoch) return failure('STALE_EPOCH');
      if (current.owner !== request.owner) return failure('LEASE_OWNED_BY_OTHER');
      if (current.phase !== 'active') return failure('LEASE_NOT_ACTIVE');
      if (request.nowMs >= current.expiresAtMs) return failure('LEASE_EXPIRED');
      return success('STATE_COMMITTED', {
        lease: clone(current),
        committedValue: request.value,
      });
    });
  }

  function reconnectClaim(request) {
    return execute(request, (currentState) => {
      const current = currentState.leases[request.characterId];
      if (!current) return failure('LEASE_NOT_FOUND');
      if (current.epoch !== request.epoch) return failure('STALE_EPOCH');
      if (current.owner !== request.owner) return failure('LEASE_OWNED_BY_OTHER');
      if (request.nowMs >= current.expiresAtMs) return failure('LEASE_EXPIRED');
      return success('CLAIMED', { lease: clone(current) });
    });
  }

  return {
    grant,
    renew,
    transfer,
    commitMigration,
    rollbackMigration,
    writeState,
    reconnectClaim,
    snapshot() {
      return clone(state);
    },
    restore(rawState) {
      state = clone(rawState);
    },
    stateView() {
      return clone(state);
    },
  };
}

function runLeaseHarness() {
  const cases = [];
  const addCase = (id, title, expectedCode, observed, passed, operations) => {
    check(`lease.${id}`, passed, `case ${id} failed: expected ${expectedCode}, observed ${observed.code}`);
    cases.push({
      id,
      title,
      syntheticOnly: true,
      operations,
      expectedCode,
      observedCode: observed.code,
      passed: Boolean(passed),
      observed,
    });
  };

  const model = createLeaseModel();
  const grant1 = model.grant({
    requestId: 'c01-grant',
    kind: 'grant',
    payloadDigest: 'digest-c01-grant',
    characterId: 'char-001',
    owner: 'zone-199',
    nowMs: 0,
    ttlMs: 30000,
  });
  addCase(
    'C01',
    'initial ownership grant establishes epoch 1',
    'GRANTED',
    grant1,
    grant1.ok && grant1.lease.epoch === 1 && grant1.lease.expiresAtMs === 30000,
    ['grant char-001 to zone-199 at t=0 for 30s'],
  );

  const renew1 = model.renew({
    requestId: 'c02-renew',
    kind: 'renew',
    payloadDigest: 'digest-c02-renew',
    characterId: 'char-001',
    owner: 'zone-199',
    epoch: 1,
    nowMs: 20000,
    ttlMs: 30000,
  });
  addCase(
    'C02',
    'valid owner renew extends expiry without changing epoch',
    'RENEWED',
    renew1,
    renew1.ok && renew1.lease.epoch === 1 && renew1.lease.expiresAtMs === 50000,
    ['renew char-001 as zone-199 epoch 1 at t=20s'],
  );

  const wrongOwner = model.renew({
    requestId: 'c03-wrong-owner',
    kind: 'renew',
    payloadDigest: 'digest-c03-wrong-owner',
    characterId: 'char-001',
    owner: 'zone-220',
    epoch: 1,
    nowMs: 25000,
    ttlMs: 30000,
  });
  addCase(
    'C03',
    'non-owner renew is rejected',
    'LEASE_OWNED_BY_OTHER',
    wrongOwner,
    !wrongOwner.ok && wrongOwner.code === 'LEASE_OWNED_BY_OTHER',
    ['zone-220 attempts renew before expiry'],
  );

  const earlyTransfer = model.transfer({
    requestId: 'c04-early-transfer',
    kind: 'transfer',
    payloadDigest: 'digest-c04-early-transfer',
    characterId: 'char-001',
    fromOwner: 'zone-199',
    toOwner: 'zone-599',
    epoch: 1,
    nowMs: 25000,
    ttlMs: 30000,
  });
  addCase(
    'C04',
    'transfer before expiry is rejected',
    'LEASE_ACTIVE',
    earlyTransfer,
    !earlyTransfer.ok && earlyTransfer.code === 'LEASE_ACTIVE',
    ['zone-199 attempts transfer to zone-599 at t=25s with expiry at t=50s'],
  );

  const boundaryTransfer = model.transfer({
    requestId: 'c05-transfer',
    kind: 'transfer',
    payloadDigest: 'digest-c05-transfer',
    characterId: 'char-001',
    fromOwner: 'zone-199',
    toOwner: 'zone-599',
    epoch: 1,
    nowMs: 50000,
    ttlMs: 30000,
  });
  addCase(
    'C05',
    'transfer at exact expiry boundary succeeds',
    'TRANSFERRED',
    boundaryTransfer,
    boundaryTransfer.ok
      && boundaryTransfer.lease.owner === 'zone-599'
      && boundaryTransfer.lease.expiresAtMs === 80000,
    ['expired ownership is taken over at t=expiry without force'],
  );

  addCase(
    'C06',
    'ownership transfer increments epoch exactly once',
    '2',
    { code: boundaryTransfer.lease ? String(boundaryTransfer.lease.epoch) : 'none' },
    boundaryTransfer.ok && boundaryTransfer.lease.epoch === 2,
    ['verify epoch 1 became epoch 2'],
  );

  const staleWrite = model.writeState({
    requestId: 'c07-stale-write',
    kind: 'write',
    payloadDigest: 'digest-c07-stale-write',
    characterId: 'char-001',
    owner: 'zone-199',
    epoch: 1,
    nowMs: 51000,
    value: { position: 'stale' },
  });
  addCase(
    'C07',
    'stale owner write is fenced by epoch',
    'STALE_EPOCH',
    staleWrite,
    !staleWrite.ok && staleWrite.code === 'STALE_EPOCH',
    ['zone-199 epoch 1 attempts state commit after zone-599 epoch 2 takeover'],
  );

  const oldTokenClaim = model.reconnectClaim({
    requestId: 'c08-old-token',
    kind: 'claim',
    payloadDigest: 'digest-c08-old-token',
    characterId: 'char-001',
    owner: 'zone-199',
    epoch: 1,
    nowMs: 51000,
  });
  addCase(
    'C08',
    'old owner reconnect token is rejected',
    'STALE_EPOCH',
    oldTokenClaim,
    !oldTokenClaim.ok && oldTokenClaim.code === 'STALE_EPOCH',
    ['reconnect claim using old owner and old epoch'],
  );

  const journalBeforeDuplicate = model.stateView().journal.length;
  const duplicate = model.transfer({
    requestId: 'c05-transfer',
    kind: 'transfer',
    payloadDigest: 'digest-c05-transfer',
    characterId: 'char-001',
    fromOwner: 'zone-199',
    toOwner: 'zone-599',
    epoch: 1,
    nowMs: 50000,
    ttlMs: 30000,
  });
  addCase(
    'C09',
    'duplicate request replays prior result without new mutation',
    'TRANSFERRED',
    duplicate,
    duplicate.ok
      && duplicate.duplicate === true
      && duplicate.lease.epoch === 2
      && model.stateView().journal.length === journalBeforeDuplicate,
    ['repeat transfer request with same id and digest'],
  );

  const conflict = model.transfer({
    requestId: 'c05-transfer',
    kind: 'transfer',
    payloadDigest: 'digest-c05-mutated-payload',
    characterId: 'char-001',
    fromOwner: 'zone-199',
    toOwner: 'zone-599',
    epoch: 1,
    nowMs: 50000,
    ttlMs: 30000,
  });
  addCase(
    'C10',
    'same idempotency key with different payload is rejected',
    'IDEMPOTENCY_CONFLICT',
    conflict,
    !conflict.ok && conflict.code === 'IDEMPOTENCY_CONFLICT',
    ['reuse transfer request id with changed payload digest'],
  );

  const commit = model.commitMigration({
    requestId: 'c11-commit',
    kind: 'commit',
    payloadDigest: 'digest-c11-commit',
    characterId: 'char-001',
    owner: 'zone-599',
    epoch: 2,
    migrationId: 'c05-transfer',
    nowMs: 52000,
    targetPosition: { zoneId: 599, x: 100, y: 200, z: 300 },
  });
  addCase(
    'C11',
    'current owner commits migration with durable target state',
    'MIGRATION_COMMITTED',
    commit,
    commit.ok
      && commit.migration.status === 'committed'
      && commit.migration.targetPosition.zoneId === 599,
    ['zone-599 epoch 2 commits prepared transfer c05-transfer'],
  );

  const rollbackModel = createLeaseModel();
  rollbackModel.grant({
    requestId: 'c12-grant',
    kind: 'grant',
    payloadDigest: 'digest-c12-grant',
    characterId: 'char-002',
    owner: 'zone-199',
    nowMs: 0,
    ttlMs: 1000,
  });
  rollbackModel.transfer({
    requestId: 'c12-transfer',
    kind: 'transfer',
    payloadDigest: 'digest-c12-transfer',
    characterId: 'char-002',
    fromOwner: 'zone-199',
    toOwner: 'zone-599',
    epoch: 1,
    nowMs: 1000,
    ttlMs: 1000,
  });
  const rollback = rollbackModel.rollbackMigration({
    requestId: 'c12-rollback',
    kind: 'rollback',
    payloadDigest: 'digest-c12-rollback',
    characterId: 'char-002',
    owner: 'zone-599',
    epoch: 2,
    migrationId: 'c12-transfer',
    nowMs: 1100,
    ttlMs: 1000,
  });
  const rolledBackTargetClaim = rollbackModel.reconnectClaim({
    requestId: 'c12-stale-target-claim',
    kind: 'claim',
    payloadDigest: 'digest-c12-stale-target-claim',
    characterId: 'char-002',
    owner: 'zone-599',
    epoch: 2,
    nowMs: 1100,
  });
  addCase(
    'C12',
    'pre-commit rollback restores source under a higher fencing epoch',
    'MIGRATION_ROLLED_BACK',
    rollback,
    rollback.ok
      && rollback.lease.owner === 'zone-199'
      && rollback.lease.epoch === 3
      && rolledBackTargetClaim.code === 'STALE_EPOCH',
    [
      'prepare transfer from zone-199 to zone-599 at expiry',
      'rollback before commit and verify target epoch 2 is fenced',
    ],
  );

  const splitModel = createLeaseModel();
  splitModel.grant({
    requestId: 'c13-grant',
    kind: 'grant',
    payloadDigest: 'digest-c13-grant',
    characterId: 'char-003',
    owner: 'zone-199',
    nowMs: 0,
    ttlMs: 1000,
  });
  const contenderA = splitModel.transfer({
    requestId: 'c13-contender-a',
    kind: 'transfer',
    payloadDigest: 'digest-c13-contender-a',
    characterId: 'char-003',
    fromOwner: 'zone-199',
    toOwner: 'zone-220',
    epoch: 1,
    nowMs: 1000,
    ttlMs: 1000,
  });
  const contenderB = splitModel.transfer({
    requestId: 'c13-contender-b',
    kind: 'transfer',
    payloadDigest: 'digest-c13-contender-b',
    characterId: 'char-003',
    fromOwner: 'zone-199',
    toOwner: 'zone-599',
    epoch: 1,
    nowMs: 1000,
    ttlMs: 1000,
  });
  addCase(
    'C13',
    'same-boundary contention yields one owner and one epoch increment',
    'TRANSFERRED|STALE_EPOCH',
    { code: `${contenderA.code}|${contenderB.code}`, contenderA, contenderB },
    contenderA.ok
      && !contenderB.ok
      && contenderB.code === 'STALE_EPOCH'
      && splitModel.stateView().leases['char-003'].epoch === 2
      && splitModel.stateView().leases['char-003'].owner === 'zone-220',
    ['serialize two transfers at the same expiry timestamp'],
  );

  const persistenceModel = createLeaseModel();
  const beforeFailure = persistenceModel.stateView();
  const failedGrant = persistenceModel.grant({
    requestId: 'c14-grant',
    kind: 'grant',
    payloadDigest: 'digest-c14-grant',
    characterId: 'char-004',
    owner: 'zone-199',
    nowMs: 0,
    ttlMs: 10000,
    failPersistence: true,
  });
  const afterFailure = persistenceModel.stateView();
  const retryGrant = persistenceModel.grant({
    requestId: 'c14-grant',
    kind: 'grant',
    payloadDigest: 'digest-c14-grant',
    characterId: 'char-004',
    owner: 'zone-199',
    nowMs: 0,
    ttlMs: 10000,
  });
  addCase(
    'C14',
    'persistence failure aborts atomically and leaves request retryable',
    'PERSISTENCE_UNAVAILABLE',
    failedGrant,
    !failedGrant.ok
      && failedGrant.code === 'PERSISTENCE_UNAVAILABLE'
      && JSON.stringify(beforeFailure) === JSON.stringify(afterFailure)
      && retryGrant.ok
      && retryGrant.lease.epoch === 1,
    ['inject persistence failure on grant, verify no lease or journal entry, retry cleanly'],
  );

  const persistedSnapshot = model.snapshot();
  const recoveredModel = createLeaseModel();
  recoveredModel.restore(persistedSnapshot);
  const recoveredClaim = recoveredModel.reconnectClaim({
    requestId: 'c15-recovered-claim',
    kind: 'claim',
    payloadDigest: 'digest-c15-recovered-claim',
    characterId: 'char-001',
    owner: 'zone-599',
    epoch: 2,
    nowMs: 53000,
  });
  const recoveredOldClaim = recoveredModel.reconnectClaim({
    requestId: 'c15-recovered-old-claim',
    kind: 'claim',
    payloadDigest: 'digest-c15-recovered-old-claim',
    characterId: 'char-001',
    owner: 'zone-199',
    epoch: 1,
    nowMs: 53000,
  });
  addCase(
    'C15',
    'serialized durability snapshot restores current epoch and fences stale owner',
    'CLAIMED|STALE_EPOCH',
    { code: `${recoveredClaim.code}|${recoveredOldClaim.code}`, recoveredClaim, recoveredOldClaim },
    recoveredClaim.ok
      && recoveredOldClaim.code === 'STALE_EPOCH'
      && recoveredModel.stateView().journal.length === persistedSnapshot.journal.length + 1,
    ['serialize state, restore into a fresh model, verify current claim and stale claim'],
  );

  const churnModel = createLeaseModel();
  const churnCharacter = 'char-churn';
  let owners = ['zone-199', 'zone-599'];
  let currentOwnerIndex = 0;
  const churnGrant = churnModel.grant({
    requestId: 'churn-grant',
    kind: 'grant',
    payloadDigest: 'digest-churn-grant',
    characterId: churnCharacter,
    owner: owners[currentOwnerIndex],
    nowMs: 0,
    ttlMs: 10000,
  });
  let churnLease = churnGrant.lease;
  let churnViolations = 0;
  let churnRenews = 0;
  let churnTransfers = 0;
  let churnStaleRejects = 0;
  let churnDuplicates = 0;
  for (let iteration = 0; iteration < 256; iteration += 1) {
    const renewAt = churnLease.expiresAtMs - 5000;
    const renewed = churnModel.renew({
      requestId: `churn-${iteration}-renew`,
      kind: 'renew',
      payloadDigest: `digest-churn-${iteration}-renew`,
      characterId: churnCharacter,
      owner: churnLease.owner,
      epoch: churnLease.epoch,
      nowMs: renewAt,
      ttlMs: 10000,
    });
    if (!renewed.ok || renewed.lease.epoch !== churnLease.epoch) churnViolations += 1;
    else {
      churnLease = renewed.lease;
      churnRenews += 1;
    }
    const transferAt = churnLease.expiresAtMs;
    const previousOwner = churnLease.owner;
    const previousEpoch = churnLease.epoch;
    const nextOwnerIndex = 1 - currentOwnerIndex;
    const transferRequestId = `churn-${iteration}-transfer`;
    const transferDigest = `digest-churn-${iteration}-transfer`;
    const transferred = churnModel.transfer({
      requestId: transferRequestId,
      kind: 'transfer',
      payloadDigest: transferDigest,
      characterId: churnCharacter,
      fromOwner: previousOwner,
      toOwner: owners[nextOwnerIndex],
      epoch: previousEpoch,
      nowMs: transferAt,
      ttlMs: 10000,
    });
    if (
      !transferred.ok ||
      transferred.lease.epoch !== previousEpoch + 1 ||
      transferred.lease.owner !== owners[nextOwnerIndex]
    ) {
      churnViolations += 1;
    } else {
      churnLease = transferred.lease;
      currentOwnerIndex = nextOwnerIndex;
      churnTransfers += 1;
    }
    const stale = churnModel.writeState({
      requestId: `churn-${iteration}-stale`,
      kind: 'write',
      payloadDigest: `digest-churn-${iteration}-stale`,
      characterId: churnCharacter,
      owner: previousOwner,
      epoch: previousEpoch,
      nowMs: transferAt,
      value: { iteration },
    });
    if (!stale.ok && stale.code === 'STALE_EPOCH') churnStaleRejects += 1;
    else churnViolations += 1;
    const duplicate = churnModel.transfer({
      requestId: transferRequestId,
      kind: 'transfer',
      payloadDigest: transferDigest,
      characterId: churnCharacter,
      fromOwner: previousOwner,
      toOwner: owners[nextOwnerIndex],
      epoch: previousEpoch,
      nowMs: transferAt,
      ttlMs: 10000,
    });
    if (duplicate.ok && duplicate.duplicate === true && duplicate.lease.epoch === churnLease.epoch) {
      churnDuplicates += 1;
    } else {
      churnViolations += 1;
    }
  }
  const churnState = churnModel.stateView();
  const churnSummary = {
    syntheticOnly: true,
    cycles: 256,
    finalOwner: churnState.leases[churnCharacter].owner,
    finalEpoch: churnState.leases[churnCharacter].epoch,
    acceptedRenews: churnRenews,
    acceptedTransfers: churnTransfers,
    staleOwnerWritesRejected: churnStaleRejects,
    idempotentDuplicatesReplayed: churnDuplicates,
    journalEntries: churnState.journal.length,
    invariantViolations: churnViolations,
  };
  addCase(
    'C16',
    'deterministic 256-cycle lease churn keeps single owner and monotonic epochs',
    'violations=0',
    { code: `violations=${churnViolations}` },
    churnViolations === 0
      && churnRenews === 256
      && churnTransfers === 256
      && churnStaleRejects === 256
      && churnDuplicates === 256
      && churnState.leases[churnCharacter].epoch === 257
      && churnState.journal.length === 513,
    ['256 cycles of renew, boundary transfer, stale write rejection, duplicate replay'],
  );

  return {
    schemaVersion: 1,
    artifactId: 'gayax-e93-synthetic-lease-fault-cases-v1',
    syntheticOnly: true,
    evidenceClass: 'target-state acceptance specification, not reverse-engineered original semantics',
    originalSemanticsClaimed: false,
    nonClaims: [
      'This harness does not prove that the original server implemented leases, epochs, fencing, or rollback.',
      'This harness does not override E89 evidence that the original 199↔599 ticket transfer deducts before spawn and has no refund rollback.',
      'This harness does not prove runtime availability, concurrency safety of the original processes, or restore readiness.',
      'The rollback case describes pre-commit migration recovery for the target architecture and requires separate reconciliation with item/ticket semantics.',
    ],
    modelContract: {
      halfOpenExpiry: 'lease is active while nowMs < expiresAtMs; transfer is allowed at nowMs == expiresAtMs',
      ownerChange: 'transfer or rollback increments epoch by exactly one',
      fencing: 'write, commit, reconnect, and rollback require current owner, current epoch, active phase, and unexpired lease where applicable',
      idempotency: 'same request id + same kind + same payload digest replays the stored response; a different digest is rejected',
      durability: 'mutation commits with a journal entry; injected persistence failure leaves state and idempotency cache unchanged',
      splitBrain: 'the first accepted transfer at an expiry boundary consumes the old epoch; all competing old-epoch requests become stale',
    },
    cases,
    churn: churnSummary,
    totals: {
      cases: cases.length,
      passed: cases.filter((entry) => entry.passed).length,
      failed: cases.filter((entry) => !entry.passed).length,
    },
  };
}

function analyzeLongRunLogs() {
  const zonedRoot = path.join(serverRoot, 'game', 'newworld', 'zoned');
  const fileNames = fs
    .readdirSync(zonedRoot)
    .filter((name) => name.startsWith('syslog.'))
    .filter((name) => fs.statSync(path.join(zonedRoot, name)).isFile())
    .sort();
  const monthIndex = {
    Jan: 0,
    Feb: 1,
    Mar: 2,
    Apr: 3,
    May: 4,
    Jun: 5,
    Jul: 6,
    Aug: 7,
    Sep: 8,
    Oct: 9,
    Nov: 10,
    Dec: 11,
  };
  const manifestEntries = [];
  const missingTables = {};
  const missedByFile = [];
  const gamedStarts = [];
  let nonEmptyFiles = 0;
  let totalBytes = 0;
  let totalLines = 0;
  let startupEntries = 0;
  let gamedStartupEntries = 0;
  let missedPulses = 0;
  let missedFiles = 0;
  let sigtermMarkers = 0;
  let normalTerminationMarkers = 0;
  let gamedSigtermMarkers = 0;
  let gamedNormalTerminationMarkers = 0;
  let mysqlGoneAway = 0;
  let lostConnection = 0;
  let earliestTimestampMs = Number.POSITIVE_INFINITY;
  let earliestTimestampRaw = null;
  let earliestTimestampNormalized = null;
  let latestTimestampMs = Number.NEGATIVE_INFINITY;
  let latestTimestampRaw = null;
  let latestTimestampNormalized = null;
  let crashFileCount = 0;
  let nonEmptyCrashFiles = 0;
  let zonedCrashFileCount = 0;
  let nonEmptyZonedCrashFiles = 0;

  for (const fileName of fileNames) {
    const absolutePath = path.join(zonedRoot, fileName);
    const buffer = fs.readFileSync(absolutePath);
    manifestEntries.push(`${fileName}\t${buffer.length}\t${sha256(buffer)}\n`);
    if (fileName.endsWith('.CRASH')) {
      crashFileCount += 1;
      if (buffer.length > 0) nonEmptyCrashFiles += 1;
      if (/^syslog\.zoned\d+\.CRASH$/.test(fileName)) {
        zonedCrashFileCount += 1;
        if (buffer.length > 0) nonEmptyZonedCrashFiles += 1;
      }
    }
    if (buffer.length === 0) continue;
    nonEmptyFiles += 1;
    totalBytes += buffer.length;
    const text = buffer.toString('latin1');
    const lines = text.split(/\r?\n/);
    if (lines.at(-1) === '') lines.pop();
    totalLines += lines.length;
    let fileMissed = 0;
    const dateMatch = fileName.match(/\.(\d{8})$/);
    const fileYear = dateMatch ? Number(dateMatch[1].slice(0, 4)) : 0;
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      const line = lines[lineIndex];
      const startupMatch = line.match(
        /^autorun starting game \w{3} ([A-Z][a-z]{2}) (\d{1,2}) (\d{2}):(\d{2}):(\d{2}) CST (\d{4})/,
      );
      if (startupMatch) {
        startupEntries += 1;
        const timestamp = `${startupMatch[6]}-${String(monthIndex[startupMatch[1]] + 1).padStart(2, '0')}-${startupMatch[2].padStart(2, '0')}T${startupMatch[3]}:${startupMatch[4]}:${startupMatch[5]}+08:00`;
        const timestampMs =
          Date.UTC(
            Number(startupMatch[6]),
            monthIndex[startupMatch[1]],
            Number(startupMatch[2]),
            Number(startupMatch[3]),
            Number(startupMatch[4]),
            Number(startupMatch[5]),
          ) -
          8 * 3600 * 1000;
        if (timestampMs < earliestTimestampMs) {
          earliestTimestampMs = timestampMs;
          earliestTimestampRaw = `${startupMatch[1]} ${startupMatch[2]} ${startupMatch[3]}:${startupMatch[4]}:${startupMatch[5]} CST ${startupMatch[6]}`;
          earliestTimestampNormalized = timestamp;
        }
        if (fileName.startsWith('syslog.gamed.')) {
          gamedStartupEntries += 1;
          gamedStarts.push({
            file: fileName,
            line: lineIndex + 1,
            timestampNormalized: timestamp,
          });
        }
      }
      const shortTimestampMatch = line.match(/^([A-Z][a-z]{2}) (\d{1,2}) (\d{2}):(\d{2}):(\d{2}) /);
      if (shortTimestampMatch && fileYear > 0) {
        const normalized = `${fileYear}-${String(monthIndex[shortTimestampMatch[1]] + 1).padStart(2, '0')}-${shortTimestampMatch[2].padStart(2, '0')}T${shortTimestampMatch[3]}:${shortTimestampMatch[4]}:${shortTimestampMatch[5]}+08:00`;
        const timestampMs =
          Date.UTC(
            fileYear,
            monthIndex[shortTimestampMatch[1]],
            Number(shortTimestampMatch[2]),
            Number(shortTimestampMatch[3]),
            Number(shortTimestampMatch[4]),
            Number(shortTimestampMatch[5]),
          ) -
          8 * 3600 * 1000;
        if (timestampMs < earliestTimestampMs) {
          earliestTimestampMs = timestampMs;
          earliestTimestampRaw = `${shortTimestampMatch[1]} ${shortTimestampMatch[2]} ${shortTimestampMatch[3]}:${shortTimestampMatch[4]}:${shortTimestampMatch[5]}`;
          earliestTimestampNormalized = normalized;
        }
        if (timestampMs > latestTimestampMs) {
          latestTimestampMs = timestampMs;
          latestTimestampRaw = `${shortTimestampMatch[1]} ${shortTimestampMatch[2]} ${shortTimestampMatch[3]}:${shortTimestampMatch[4]}:${shortTimestampMatch[5]}`;
          latestTimestampNormalized = normalized;
        }
      }
      if (line.includes('missed_pulses')) {
        missedPulses += 1;
        fileMissed += 1;
      }
      if (line.includes('Received SIGINT or SIGTERM')) {
        sigtermMarkers += 1;
        if (fileName.startsWith('syslog.gamed.')) gamedSigtermMarkers += 1;
      }
      if (line.includes('normal termination of game')) {
        normalTerminationMarkers += 1;
        if (fileName.startsWith('syslog.gamed.')) gamedNormalTerminationMarkers += 1;
      }
      if (line.includes('MySQL server has gone away')) mysqlGoneAway += 1;
      if (line.includes('Lost connection to MySQL server')) lostConnection += 1;
      for (const match of line.matchAll(/Table '([^']+)' doesn't exist/g)) {
        missingTables[match[1]] = (missingTables[match[1]] || 0) + 1;
      }
    }
    if (fileMissed > 0) {
      missedFiles += 1;
      missedByFile.push({ file: fileName, bytes: buffer.length, lines: lines.length, missedPulses: fileMissed });
    }
  }

  const missingTablesSorted = Object.fromEntries(
    Object.entries(missingTables).sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0])),
  );
  const missingTableErrors = Object.values(missingTables).reduce((total, value) => total + value, 0);
  const manifestSha256 = sha256(Buffer.from(manifestEntries.join(''), 'latin1'));
  const logDates = [
    ...new Set(
      fileNames
        .map((name) => name.match(/\.(\d{8})$/))
        .filter(Boolean)
        .map((match) => `${match[1].slice(0, 4)}-${match[1].slice(4, 6)}-${match[1].slice(6, 8)}`),
    ),
  ].sort();

  check('logs.fileCount', fileNames.length === 114, `expected 114 syslog files, got ${fileNames.length}`);
  check('logs.nonEmptyFileCount', nonEmptyFiles === 81, `expected 81 non-empty files, got ${nonEmptyFiles}`);
  check('logs.totalBytes', totalBytes === 103435037, `expected 103435037 bytes, got ${totalBytes}`);
  check('logs.totalLines', totalLines === 1771677, `expected 1771677 lines, got ${totalLines}`);
  check('logs.gamedStartupEntries', gamedStartupEntries === 8, `expected 8 gamed starts, got ${gamedStartupEntries}`);
  check(
    'logs.gamedGracefulTermination',
    gamedSigtermMarkers === 1 && gamedNormalTerminationMarkers === 1,
    `expected 1 gamed SIGTERM and 1 normal termination, got ${gamedSigtermMarkers}/${gamedNormalTerminationMarkers}`,
  );
  check('logs.missedPulses', missedPulses === 104718, `expected 104718, got ${missedPulses}`);
  check('logs.missedPulseFiles', missedFiles === 74, `expected 74 files, got ${missedFiles}`);
  check(
    'logs.missingTableErrors',
    missingTableErrors === 15203
      && missingTables['CharDev.DeletedGuildChar'] === 15175
      && missingTables['Account.PlayerMail'] === 28,
    'missing table distribution mismatch',
  );
  check(
    'logs.crashFiles',
    crashFileCount === 19 && nonEmptyCrashFiles === 1 && zonedCrashFileCount === 18 && nonEmptyZonedCrashFiles === 0,
    'crash file inventory mismatch',
  );

  return {
    schemaVersion: 1,
    artifactId: 'gayax-e93-long-run-log-evidence-v1',
    provenance: {
      source: 'local unpacked server mirror, historical syslog.* files',
      logRootLogical: 'server/home/game/newworld/zoned',
      historicalSnapshotPeriod: '2018-07-16 through 2018-07-22',
      currentProductionTelemetry: false,
      caveat:
        'These are historical log copies in the local server mirror; they cannot prove the current host runtime state or why each restart occurred.',
    },
    coverage: {
      fileCount: fileNames.length,
      nonEmptyFiles,
      totalBytes,
      totalLines,
      fileDates: logDates,
      earliestTimestampRaw,
      earliestTimestamp: earliestTimestampNormalized,
      latestTimestampRaw,
      latestTimestamp: latestTimestampNormalized,
      manifestSha256,
    },
    lifecycle: {
      startupEntries,
      gamedStartupEntries,
      gamedStarts,
      sigtermMarkers,
      normalTerminationMarkers,
      gamedSigtermMarkers,
      gamedNormalTerminationMarkers,
      fullStackGracefulShutdownBatches: gamedNormalTerminationMarkers,
      serviceTerminationMarkersPerFullStackShutdown: normalTerminationMarkers,
      gamedStartsWithoutNormalTerminationMarker: gamedStartupEntries - gamedNormalTerminationMarkers,
    },
    reliabilitySignals: {
      missedPulses,
      missedPulseFiles: missedFiles,
      topMissedPulseFiles: missedByFile
        .sort((left, right) => right.missedPulses - left.missedPulses || left.file.localeCompare(right.file))
        .slice(0, 8),
      mysqlGoneAway,
      lostConnection,
      missingTableErrors,
      missingTables: missingTablesSorted,
    },
    crashFiles: {
      totalFiles: crashFileCount,
      nonEmptyFiles: nonEmptyCrashFiles,
      zonedCrashFiles: zonedCrashFileCount,
      nonEmptyZonedCrashFiles,
      note:
        'All 18 zoned *.CRASH marker files are empty; syslog.CRASH (2069 B) contains ordinary periodic messages from Jul 15 rather than a stack trace.',
    },
    assessment: {
      longRunSoakAvailable: false,
      continuousWeekLongRunDemonstrated: false,
      faultInjectionPerformed: false,
      runtimeMetricsCollected: false,
      requirement:
        'Instrument restart reason, graceful drain duration, DB disconnect/reconnect, tick lag, memory, disk, queue depth, and zone ownership across a controlled soak and fault-injection campaign.',
    },
  };
}

function analyzeReleaseGovernance() {
  const releaseMapRelativePath = 'gayax-web/release-map.json';
  const packageRelativePath = 'gayax-web/package.json';
  const changelogRelativePath = 'gayax-web/CHANGELOG.md';
  const releaseMapBuffer = readProject(releaseMapRelativePath);
  const packageBuffer = readProject(packageRelativePath);
  const changelogBuffer = readProject(changelogRelativePath);
  const releaseMap = JSON.parse(releaseMapBuffer.toString('utf8'));
  const packageJson = JSON.parse(packageBuffer.toString('utf8'));
  const changelog = changelogBuffer.toString('utf8');
  const semverPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
  const changeIdPattern = /^V\d{3}-\d{2}$/;
  const kindPattern = /^(?:feature|bugfix|performance|docs|governance)$/;
  const releases = releaseMap.releases || [];
  const changes = releases.flatMap((release) =>
    (release.changes || []).map((change) => ({ release: release.version, change })),
  );
  const versions = releases.map((release) => release.version);
  const changeIds = changes.map((entry) => entry.change.id);
  const refs = changes.flatMap((entry) =>
    (entry.change.refs || []).map((ref) => ({ changeId: entry.change.id, ref })),
  );
  const missingRefs = refs.filter(({ ref }) => {
    if (
      typeof ref !== 'string' ||
      ref.length === 0 ||
      ref.startsWith('/') ||
      ref.split(/[\\/]/).includes('..')
    ) {
      return true;
    }
    return !fs.existsSync(path.join(projectRoot, ref));
  });
  const forbiddenGovernanceFields = [
    'artifactSha256',
    'bundleSha256',
    'migration',
    'rollbackMigration',
    'rollbackScript',
    'rehearsal',
  ];
  const metadataHasArtifactDigest = changes.some(({ change }) =>
    forbiddenGovernanceFields.some((field) => Object.hasOwn(change, field)),
  );
  const verifyScriptPaths = [
    '.github/scripts/verify-release-version.mjs',
    'gayax-web/CHANGELOG.md',
    'gayax-web/package.json',
    'gayax-web/package-lock.json',
    'gayax-web/release-map.json',
  ];
  const verifyRun = spawnSync(process.execPath, ['.github/scripts/verify-release-version.mjs'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });

  check('release.schemaVersion', releaseMap.schemaVersion === 1, `schemaVersion=${releaseMap.schemaVersion}`);
  check('release.versioning', releaseMap.versioning === 'semver', `versioning=${releaseMap.versioning}`);
  check('release.current', releaseMap.current === '0.2.4' && packageJson.version === '0.2.4', 'current/package version mismatch');
  check('release.count', releases.length === 6, `expected 6 releases, got ${releases.length}`);
  check('release.uniqueVersions', new Set(versions).size === versions.length, 'duplicate release versions');
  check('release.semver', versions.every((version) => semverPattern.test(version)), 'invalid SemVer release');
  check('release.changeCount', changes.length === 16, `expected 16 changes, got ${changes.length}`);
  check('release.uniqueChangeIds', new Set(changeIds).size === changeIds.length, 'duplicate change IDs');
  check('release.changeIdFormat', changeIds.every((id) => changeIdPattern.test(id)), 'invalid change ID');
  check(
    'release.kinds',
    changes.every(({ change }) => kindPattern.test(change.kind)),
    'invalid change kind',
  );
  check('release.refsNonEmpty', refs.length > 0 && refs.every(({ ref }) => Boolean(ref)), 'missing refs');
  check('release.refsExist', missingRefs.length === 0, 'missing or unsafe referenced paths', missingRefs);
  check(
    'release.changelogHeadings',
    versions.every((version) => changelog.includes(`## [${version}]`))
      && changeIds.every((id) => changelog.includes(id)),
    'CHANGELOG version or change ID missing',
  );
  check(
    'release.verifyScript',
    verifyRun.status === 0
      && verifyRun.stdout.trim() === 'Release version contract passed: v0.2.4 (6 releases)',
    'verify-release-version.mjs did not pass with expected output',
    { status: verifyRun.status, stdout: verifyRun.stdout.trim(), stderr: verifyRun.stderr.trim() },
  );
  check(
    'release.metadataOnly',
    !metadataHasArtifactDigest,
    'release map unexpectedly contains rollback/artifact governance fields',
  );

  return {
    schemaVersion: 1,
    artifactId: 'gayax-e93-release-governance-evidence-v1',
    inputs: [
      {
        logicalPath: releaseMapRelativePath,
        byteLength: releaseMapBuffer.length,
        sha256: sha256(releaseMapBuffer),
      },
      {
        logicalPath: packageRelativePath,
        byteLength: packageBuffer.length,
        sha256: sha256(packageBuffer),
      },
      {
        logicalPath: changelogRelativePath,
        byteLength: changelogBuffer.length,
        sha256: sha256(changelogBuffer),
      },
    ],
    observedContract: {
      currentVersion: releaseMap.current,
      releaseCount: releases.length,
      versions,
      changeCount: changes.length,
      uniqueChangeCount: new Set(changeIds).size,
      referenceCount: refs.length,
      missingReferenceCount: missingRefs.length,
      verifyCommand: 'node .github/scripts/verify-release-version.mjs',
      verifyExitCode: verifyRun.status,
      verifyOutput: verifyRun.stdout.trim(),
      verifyScriptLogicalPath: verifyScriptPaths[0],
    },
    rollbackAssessment: {
      semanticTraceabilityPresent: true,
      immutableArtifactDigestManifestPresent: false,
      sourceCommitOrBundleIdentityEmbedded: false,
      databaseMigrationVersionMapPresent: false,
      databaseMigrationReverseScriptPresent: false,
      deployedRollbackRehearsalPresent: false,
      postRollbackRuntimeVerificationPresent: false,
      metadataOnly: true,
      gaps: [
        'release-map records source refs but no immutable artifact SHA-256 or build provenance',
        'no per-release database schema version, forward migration, or reverse migration is recorded',
        'no deployed rollback rehearsal or post-rollback smoke result is bundled with a release',
      ],
    },
  };
}

function buildSourceIdentity(artifactRecords, scriptRecords, releaseEvidence, bridgeEvidence) {
  const scriptIdentity = {
    logicalPath: 'gayax-web/scripts/verify-recovery-lease-drill.mjs',
    byteLength: fs.statSync(scriptPath).size,
    sha256: sha256(fs.readFileSync(scriptPath)),
  };
  return {
    schemaVersion: 1,
    artifactId: 'gayax-e93-source-identity-v1',
    snapshot,
    verificationScope: {
      serverRootSource: process.env.GAYAX_E93_SERVER_ROOT
        ? 'env:GAYAX_E93_SERVER_ROOT'
        : 'default-unpacked-local-mirror',
      remoteVerificationMethod: 'ssh-cli-readonly-sha1',
      localVerificationMethod: 'node-crypto-sha1-sha256-and-deterministic-binary-parsing',
      destructiveCommandsExecuted: false,
      servicesStarted: false,
      remoteFilesModified: false,
      localProductCodeModifiedByScript: false,
    },
    verifier: scriptIdentity,
    artifacts: artifactRecords,
    lifecycleScripts: scriptRecords.map((record) => ({
      id: record.id,
      relativePath: record.relativePath,
      logicalPath: `server/home/${record.relativePath}`,
      byteLength: record.byteLength,
      sha1: record.sha1,
      sha256: record.sha256,
      remoteSha1Verified: record.remoteSha1Verified,
      ...(record.remoteSha1Verified ? { remoteSha1: record.remoteSha1 } : {}),
    })),
    releaseInputs: releaseEvidence.inputs,
    binaryContract: {
      fileRelativePath: 'game/newworld/zoned/GameStartStop',
      byteLength: artifactSpecs.find((spec) => spec.id === 'game-start-stop-bridge').byteLength,
      sha1: artifactSpecs.find((spec) => spec.id === 'game-start-stop-bridge').sha1,
      sha256: artifactSpecs.find((spec) => spec.id === 'game-start-stop-bridge').sha256,
      ...bridgeEvidence.header,
    },
  };
}

function buildOpsContract(scripts, bridgeEvidence, zoneTokens, timingFacts) {
  const keywordPattern = /\b(?:mysqldump|backup|restore|rollback|health|readiness)\b/i;
  const keywordMatches = scripts.flatMap((script) =>
    script.text
      .split(/\r?\n/)
      .map((line, index) => ({ line: index + 1, text: line }))
      .filter(({ text }) => keywordPattern.test(text))
      .map(({ line }) => ({ id: script.id, relativePath: script.relativePath, line })),
  );
  check(
    'ops.noBackupRestoreRollbackHealthKeyword',
    keywordMatches.length === 0,
    'lifecycle scripts unexpectedly contain backup/restore/rollback/health keywords',
    keywordMatches,
  );
  const startText = scripts.find((script) => script.id === 'game-start').text;
  const stopText = scripts.find((script) => script.id === 'game-stop').text;
  const stopStartText = scripts.find((script) => script.id === 'game-stop-start').text;
  const stopAllText = scripts.find((script) => script.id === 'game-stop-all-zoned').text;
  const startZonedText = scripts.find((script) => script.id === 'game-start-zoned').text;
  check(
    'ops.startOrder',
    hasOrderedActiveLines(startText, [
      /^\.\/start_gamed\b/,
      /^sleep 1$/,
      /^\.\/start_mux\b/,
      /^sleep 1$/,
      /^\.\/start_zoned\b/,
      /^sleep 1$/,
      /^\.\/start_netd\b/,
      /Status='up'/,
    ]),
    'game start sequence order mismatch',
  );
  check(
    'ops.zoneLoopSleeps',
    startZonedText.includes('for NUM in $ZONES')
      && /\.\/autorun[^\n]*\n\s*sleep 1/.test(startZonedText)
      && stopAllText.includes('for NUM in $ZONES')
      && countMatches(stopAllText, /^\s*sleep 15\s*$/gm) === 2,
    'zone timing loop structure mismatch',
  );
  check(
    'ops.stopAllFixedTail',
    stopAllText.indexOf('killall -TERM accountd') > stopAllText.indexOf('done')
      && stopAllText.indexOf('sleep 5') > stopAllText.indexOf('killall -TERM accountd')
      && stopAllText.indexOf('killall -TERM gamed') > stopAllText.indexOf('sleep 5')
      && countMatches(stopAllText, /^\s*sleep 5\s*$/gm) === 2,
    'stop_all_zoned tail timing structure mismatch',
  );
  check(
    'ops.stopOrder',
    stopText.indexOf('./stop_all_zoned') >= 0
      && stopText.indexOf('\nsleep 5') > stopText.indexOf('./stop_all_zoned')
      && stopText.indexOf('killall mux2') > stopText.indexOf('\nsleep 5'),
    'game stop sequence order mismatch',
  );
  check(
    'ops.stopStartOrder',
    stopStartText.indexOf('./stop_all_zoned') >= 0
      && stopStartText.indexOf("Status='down'") > stopStartText.indexOf('./stop_all_zoned')
      && stopStartText.indexOf('./start_accountd') > stopStartText.indexOf("Status='down'")
      && stopStartText.indexOf('./start_zoned') > stopStartText.indexOf('./start_accountd')
      && stopStartText.indexOf("Status='up'") > stopStartText.indexOf('./start_netd'),
    'stop_start lifecycle order mismatch',
  );
  const restartIds = [
    'game-restart-all',
    'game-restart-zoned',
    'game-reset-all-zoned',
    'game-kill-all-zoned',
    'game-fast-reset',
  ];
  const restartSemantics = restartIds.map((id) => {
    const script = scripts.find((candidate) => candidate.id === id);
    const startsProcess = /(?:^|\n)\s*(?:\.\/start|\.\/autorun|nohup|\.\/start_)/m.test(script.text);
    check(`ops.${id}.doesNotRestart`, !startsProcess, `${script.relativePath} unexpectedly starts a process`);
    return {
      id,
      relativePath: script.relativePath,
      nameImpliesRestart: /restart|reset/.test(script.relativePath),
      startsProcess,
      directSleepSeconds: sumSleeps(script.text),
      effect: id === 'game-reset-all-zoned'
        ? 'sends SIGHUP to zones/accountd/gamed'
        : id === 'game-kill-all-zoned'
          ? 'force-kills zones/accountd with KILL and gamed with TERM'
          : id === 'game-fast-reset'
            ? 'sends TERM to fixed process patterns'
            : 'terminates processes without launching replacements',
    };
  });

  const accountStartWrapper = scripts.find((script) => script.id === 'accountd-wrapper-start');
  const accountStopWrapper = scripts.find((script) => script.id === 'accountd-wrapper-stop');
  check(
    'ops.accountdStartBrokenPath',
    accountStartWrapper.text.includes('cd /home/account/zoned') && !accountStartWrapper.text.includes('cd /home/accountd/account/zoned'),
    'expected broken /home/account/zoned path in account start wrapper',
  );
  check(
    'ops.accountdStopBrokenPath',
    accountStopWrapper.text.includes('cd /home/accountd/zoned') && countMatches(accountStopWrapper.text, /^\.\/stop\s*$/gm) === 2,
    'expected broken /home/accountd/zoned path and duplicate stop in stop wrapper',
  );

  const credentialScripts = scripts
    .map((script) => ({
      id: script.id,
      relativePath: script.relativePath,
      credentialLineCount: script.credentialLineCount,
    }))
    .filter((entry) => entry.credentialLineCount > 0);
  check(
    'ops.inlineCredentialInventory',
    credentialScripts.length === 3
      && credentialScripts.find((entry) => entry.id === 'game-start').credentialLineCount === 2
      && credentialScripts.find((entry) => entry.id === 'game-stop-start').credentialLineCount === 2
      && credentialScripts.find((entry) => entry.id === 'accountd-start').credentialLineCount === 1,
    'inline credential-bearing line inventory mismatch',
  );

  const timingAssertions = [
    ['ops.timing.start', timingFacts.gameStartSeconds === 21],
    ['ops.timing.stop', timingFacts.gameStopSeconds === 555],
    ['ops.timing.stopStart', timingFacts.gameStopStartSeconds === 576],
    ['ops.timing.stopStartPhase', timingFacts.stopStartStartPhaseSeconds === 26],
    ['ops.timing.restartAll', timingFacts.restartAllSeconds === 100],
    ['ops.timing.restartZoned', timingFacts.restartZonedSeconds === 90],
    ['ops.timing.resetAll', timingFacts.resetAllSeconds === 20],
    ['ops.timing.killAll', timingFacts.killAllSeconds === 20],
    ['ops.timing.fastReset', timingFacts.fastResetSeconds === 0],
  ];
  for (const [id, ok] of timingAssertions) {
    check(id, ok, `script-derived timing mismatch for ${id}`);
  }

  return {
    schemaVersion: 1,
    artifactId: 'gayax-e93-ops-contract-v1',
    provenance: {
      localMirrorScripts: scripts.length,
      remoteSha1VerifiedScripts: scripts.filter((script) => script.remoteSha1Verified).length,
      sourceSnapshot: snapshot.capturedAtUtc,
      credentialsStored: false,
    },
    zoneList: {
      path: 'game/newworld/zoned/zone_list/test',
      rawValue: zoneTokens.join(' '),
      zoneCount: zoneTokens.length,
      zones: zoneTokens,
    },
    scripts: scripts.map((script) => ({
      id: script.id,
      relativePath: script.relativePath,
      logicalPath: `server/home/${script.relativePath}`,
      byteLength: script.byteLength,
      sha1: script.sha1,
      sha256: script.sha256,
      remoteSha1Verified: script.remoteSha1Verified,
      directSleepSeconds: sumSleeps(script.text),
      sleepCommands: sleepNumbers(script.text),
      containsInlineDbCredential: script.credentialLineCount > 0,
      credentialLineCount: script.credentialLineCount,
    })),
    timings: {
      unit: 'seconds',
      derivedFrom: 'shell sleep statements only; process launch, command execution, DB work, and data verification excluded',
      notMeasuredRto: true,
      gameStartSeconds: timingFacts.gameStartSeconds,
      gameStopSeconds: timingFacts.gameStopSeconds,
      gameStopStartSeconds: timingFacts.gameStopStartSeconds,
      stopStartStartPhaseSeconds: timingFacts.stopStartStartPhaseSeconds,
      restartAllSeconds: timingFacts.restartAllSeconds,
      restartZonedSeconds: timingFacts.restartZonedSeconds,
      resetAllSeconds: timingFacts.resetAllSeconds,
      killAllSeconds: timingFacts.killAllSeconds,
      fastResetSeconds: timingFacts.fastResetSeconds,
      formulas: {
        gameStart: '1 + 1 + zoneCount*1 + 1 = 21',
        gameStop: 'zoneCount*(15+15) + 5 + 5 + 5 = 555',
        gameStopStart: '550 + 1 + 1 + zoneCount*1 + 1 + 5 = 576',
        stopStartStartPhase: '1 + 1 + zoneCount*1 + 1 + 5 = 26',
        restartAll: 'zoneCount*5 + 5 + 5 = 100',
        restartZoned: 'zoneCount*5 = 90',
        resetAll: 'zoneCount*1 + 1 + 1 = 20',
        killAll: 'zoneCount*1 + 1 + 1 = 20',
        fastReset: '0',
      },
    },
    lifecycleSemantics: {
      gameStartUpdatesDatabaseAfterSleepsWithoutHealthProbe: true,
      gameStopHasNoReadinessDrainWaitBeyondFixedSleeps: true,
      stopStartWritesStatusDownAndUpButHasNoBackupHook: true,
      accountdStartHelperHasBrokenWorkingDirectory: true,
      accountdStopHelperHasBrokenWorkingDirectoryAndDuplicateStop: true,
      restartHelpersDoNotRestart: restartSemantics,
    },
    recoveryHookScan: {
      scannedScripts: scripts.length,
      keywords: ['mysqldump', 'backup', 'restore', 'rollback', 'health', 'readiness'],
      matches: keywordMatches.length,
      backupHooks: [],
      restoreHooks: [],
      rollbackHooks: [],
      healthProbes: [],
    },
    credentialHygiene: {
      scriptsWithInlineDatabaseCredentialLiterals: credentialScripts,
      rawCredentialValuesEmitted: false,
      risk: 'inline database credentials are present in lifecycle scripts; values are intentionally omitted and must be rotated/replaced with protected configuration',
    },
    controlBridge: {
      ...bridgeEvidence,
      staticFlow: [
        'init_db; failure returns without status write',
        'bzero 16-byte command context',
        'read CharDevServerID,stoparg1,stoparg2,auto from ServerData by ServerID',
        'if read failed or auto == 1, skip script execution; otherwise auto == 2 runs ./stop, auto == 3 runs ./start',
        'ignore script/process result and always execute UPDATE realStatus=up, auto=auto-stay, stoparg1=0, stoparg2=0 when init_db succeeded',
        'mysql_close; sleep 120 seconds; repeat',
      ],
    },
  };
}

function buildBackupRestoreAssessment(
  artifactRecords,
  tarSummary,
  opsContract,
  longRunEvidence,
  releaseEvidence,
  leaseEvidence,
) {
  check(
    'backup.onlyTwoNamedArtifacts',
    snapshot.recoveryScan.backupNamedArtifactsFound.length === 2
      && snapshot.recoveryScan.logicalDatabaseDumpFound === false
      && snapshot.recoveryScan.databaseDumpFileCount === 0,
    'backup artifact inventory mismatch',
  );
  check(
    'backup.muxTarSoftwareOnly',
    tarSummary.memberCount === 12
      && tarSummary.directoryCount === 1
      && tarSummary.fileCount === 11
      && tarSummary.databaseArtifactMemberCount === 0,
    'mux.tar classification mismatch',
  );
  check(
    'backup.accountdBackupIsElf',
    artifactRecords.find((entry) => entry.id === 'accountd-alternate-binary').magicHex === '7f454c46',
    'accountd.backup is not an ELF binary',
  );
  check(
    'backup.noColdCopyOrProcedure',
    snapshot.databaseStorage.verifiedColdBackupCopyFound === false
      && snapshot.databaseStorage.documentedPointInTimeRecoveryFound === false,
    'database storage assessment mismatch',
  );
  check(
    'backup.readOnlySnapshotBoundary',
    snapshot.accessMode === 'ssh-cli-readonly'
      && snapshot.processes.gameProcessesRunning.length === 0
      && snapshot.processes.targetPortsClosed.length === 9,
    'read-only snapshot boundary mismatch',
  );
  const drillMatrix = [
    {
      id: 'D01',
      drill: 'classify backup-looking artifacts',
      status: 'completed-offline-static',
      result:
        'mux.tar is a 12-entry gzip software archive and accountd.backup is an ELF executable; neither is a database dump.',
    },
    {
      id: 'D02',
      drill: 'restore database from a found backup bundle',
      status: 'not-executable',
      result: 'no logical dump, cold database copy, or documented restore bundle exists in the inspected snapshot',
    },
    {
      id: 'D03',
      drill: 'point-in-time recovery using binlogs',
      status: 'not-established',
      result: 'binlogs are present, but no base backup, retention policy, restore order, checksum validation, or replay test is documented',
    },
    {
      id: 'D04',
      drill: 'service start/stop recovery health gate',
      status: 'not-executable',
      result: 'game services are stopped, startup uses fixed sleeps and has no readiness probe, and GameStartStop writes up without checking command or DB write results',
    },
    {
      id: 'D05',
      drill: 'release rollback with schema rollback',
      status: 'metadata-only',
      result: `v${releaseEvidence.observedContract.currentVersion} maps ${releaseEvidence.observedContract.changeCount} changes and ${releaseEvidence.observedContract.referenceCount} refs, but carries no immutable bundle digest, migration reversal, or rehearsal`,
    },
    {
      id: 'D06',
      drill: 'synthetic lease fault matrix',
      status: leaseEvidence.totals.failed === 0 ? 'passed-offline-reference-only' : 'failed',
      result: `${leaseEvidence.totals.passed}/${leaseEvidence.totals.cases} synthetic cases plus 256-cycle churn passed; not original semantics`,
    },
  ];
  return {
    schemaVersion: 1,
    artifactId: 'gayax-e93-backup-restore-assessment-v1',
    destructiveRestoreExecuted: false,
    faultInjectionAgainstOriginalExecuted: false,
    restoreDrillVerdict: 'not-executable-with-current-evidence',
    rpo: {
      status: 'unestablished',
      measuredMilliseconds: null,
      reason: 'no backup cadence, last verified recovery point, dump checksum, or off-host retention evidence',
    },
    rto: {
      status: 'unestablished',
      measuredMilliseconds: null,
      reason:
        'no restore was executed or timed; the 21s/555s/576s figures are sleep-statement lower bounds in lifecycle scripts, not measured recovery time',
    },
    artifactClassification: {
      backupNamedArtifacts: [
        {
          path: '/home/game/newworld/mux.tar',
          classification: 'software archive, not data backup',
          bytes: tarSummary.gzipBytes,
          sha1: artifactRecords.find((entry) => entry.id === 'mux-software-archive').sha1,
          sha256: artifactRecords.find((entry) => entry.id === 'mux-software-archive').sha256,
          memberCount: tarSummary.memberCount,
          members: tarSummary.members,
        },
        {
          path: '/home/game/newworld/zoned/accountd.backup',
          classification: 'alternate ELF binary, not data backup',
          bytes: artifactRecords.find((entry) => entry.id === 'accountd-alternate-binary').byteLength,
          sha1: artifactRecords.find((entry) => entry.id === 'accountd-alternate-binary').sha1,
          sha256: artifactRecords.find((entry) => entry.id === 'accountd-alternate-binary').sha256,
        },
      ],
      otherAlternateBinaries: artifactRecords
        .filter((entry) =>
          ['hidden-gamed-alternate-binary', 'accountd-version-alternate-binary'].includes(entry.id),
        )
        .map((entry) => ({
          id: entry.id,
          relativePath: entry.relativePath,
          bytes: entry.byteLength,
          sha256: entry.sha256,
          classification: entry.classification,
        })),
      dataBackupsFound: [],
      logicalDumpCount: 0,
      coldDatabaseCopyCount: 0,
      rollbackBundleCount: 0,
      misleadingNameCount: 2,
    },
    recoveryHooksAndStorage: {
      backupCoreEmptyOnRemote: snapshot.recoveryScan.backupCorePresentAndEmpty,
      varBackupsMissingOnRemote: !snapshot.recoveryScan.varBackupsPresent,
      customCronHookFound: snapshot.recoveryScan.customCronRecoveryHookFound,
      atJobsFound: snapshot.recoveryScan.atJobsPresent,
      runlevelStartupHookFound: snapshot.recoveryScan.runlevelRecoveryHookFound,
      liveDatabaseSchemasObserved: snapshot.databaseStorage.schemasObserved,
      innodbAndBinlogFilesObserved: true,
      logicalDumpPresent: false,
      verifiedColdCopyPresent: false,
      pointInTimeProcedurePresent: false,
    },
    scriptSafetyAndTiming: {
      recoveryKeywordsMatched: opsContract.recoveryHookScan.matches,
      gameStartSleepFloorSeconds: opsContract.timings.gameStartSeconds,
      gameStopSleepFloorSeconds: opsContract.timings.gameStopSeconds,
      gameStopStartSleepFloorSeconds: opsContract.timings.gameStopStartSeconds,
      readinessProbePresent: false,
      backupHookPresent: false,
      restoreHookPresent: false,
      brokenAccountdPaths: [
        'accountd/account/start.sh -> /home/account/zoned does not exist',
        'accountd/account/stop.sh -> /home/accountd/zoned does not exist',
      ],
      inlineCredentialRisk: true,
    },
    controlBridgeFailureModes: [
      'init_db failure skips status write, but no alert or retry backoff is recorded',
      'read failure or missing ServerData row still falls through to the up-status update',
      'auto=1 skips command execution but still overwrites realStatus up and clears auto/stop fields',
      'script exit status is ignored; stop/start failure can still be written as auto=stay/realStatus=up',
      'mysql_query return from the update is returned but ignored by the caller',
      'popen/pclose blocks the loop up to the full lifecycle-script duration',
    ],
    historicalLongRunSummary: {
      coverage: longRunEvidence.coverage,
      lifecycle: longRunEvidence.lifecycle,
      reliabilitySignals: longRunEvidence.reliabilitySignals,
      caveat: longRunEvidence.provenance.caveat,
    },
    releaseRollback: releaseEvidence.rollbackAssessment,
    drillMatrix,
  };
}

function parseTarSummary(buffer, tarMembers) {
  const gzipMagic = buffer.subarray(0, 2).toString('hex');
  const databaseArtifactMembers = tarMembers.filter(
    (member) => /\.(?:sql|dump|bak|ibd|frm|myd|myi)$/i.test(member.name) || /(?:^|\/)(?:backup|restore|dump)/i.test(member.name),
  );
  const memberManifest = tarMembers
    .map((member) => `${member.name}\t${member.type}\t${member.size}\t${member.sha256}\n`)
    .join('');
  return {
    gzipMagic,
    gzipBytes: buffer.length,
    memberCount: tarMembers.length,
    directoryCount: tarMembers.filter((member) => member.type === 'directory').length,
    fileCount: tarMembers.filter((member) => member.type === 'file').length,
    databaseArtifactMemberCount: databaseArtifactMembers.length,
    memberManifestSha256: sha256(Buffer.from(memberManifest, 'latin1')),
    members: tarMembers,
  };
}

function sanityCheckGeneratedText(values, credentialTokens) {
  const combined = JSON.stringify(values);
  let leak = false;
  for (const token of credentialTokens) {
    if (combined.includes(token)) {
      leak = true;
      break;
    }
  }
  check('privacy.noCredentialLiteralLeak', !leak, 'generated artifacts contain a credential literal');
  check(
    'privacy.neverEmitCredentialFields',
    !combined.includes('mysqlPassword') && !combined.includes('dbPassword') && !combined.includes('sshPassword'),
    'generated artifacts contain a password field',
  );
}

function main() {
  const artifactRecords = [];
  const artifactBuffers = new Map();
  for (const spec of artifactSpecs) {
    const buffer = readRequired(spec.relativePath);
    artifactBuffers.set(spec.id, buffer);
    const identity = verifyArtifactInput(buffer, spec);
    artifactRecords.push({
      id: spec.id,
      relativePath: spec.relativePath,
      logicalPath: spec.logicalPath,
      byteLength: buffer.length,
      sha1: identity.sha1,
      sha256: identity.sha256,
      remoteSha1Verified: Boolean(spec.remoteSha1),
      ...(spec.remoteSha1 ? { remoteSha1: spec.remoteSha1 } : {}),
      classification: spec.classification,
      magicHex: buffer.subarray(0, 4).toString('hex'),
    });
  }

  const scripts = [];
  const credentialTokens = new Set();
  for (const spec of scriptSpecs) {
    const buffer = readRequired(spec.relativePath);
    const identity = verifyArtifactInput(buffer, spec);
    const text = buffer.toString('latin1');
    const credentialLineCount = text
      .split(/\r?\n/)
      .filter((line) => /\bmysql\b/i.test(line) && /\s-p\S+/i.test(line)).length;
    for (const token of extractCredentialTokens(text)) credentialTokens.add(token);
    scripts.push({
      id: spec.id,
      relativePath: spec.relativePath,
      byteLength: buffer.length,
      sha1: identity.sha1,
      sha256: identity.sha256,
      remoteSha1: spec.remoteSha1 || null,
      remoteSha1Verified: Boolean(spec.remoteSha1 && identity.sha1 === spec.remoteSha1),
      text,
      credentialLineCount,
    });
  }

  const zoneListBuffer = artifactBuffers.get('test-zone-list');
  const zoneListMatch = zoneListBuffer
    .toString('latin1')
    .match(/ZONES="([^"]*)"/);
  const zoneTokens = zoneListMatch ? zoneListMatch[1].trim().split(/\s+/) : [];
  check('zoneList.count', zoneTokens.length === 18, `expected 18 zones, got ${zoneTokens.length}`);
  check(
    'zoneList.members',
    JSON.stringify(zoneTokens) === JSON.stringify(expectedZoneList),
    `unexpected zone list: ${zoneTokens.join(',')}`,
  );
  check(
    'zoneList.unique',
    new Set(zoneTokens).size === zoneTokens.length,
    'duplicate zone IDs',
  );

  const stopStartText = scripts.find((script) => script.id === 'game-stop-start').text;
  const timingFacts = {
    gameStartSeconds: 3 + zoneTokens.length * 1,
    gameStopSeconds: zoneTokens.length * 30 + 10 + 5,
    gameStopStartSeconds: zoneTokens.length * 30 + 10 + 1 + 1 + zoneTokens.length * 1 + 1 + 5,
    stopStartStartPhaseSeconds: 1 + 1 + zoneTokens.length * 1 + 1 + 5,
    restartAllSeconds: zoneTokens.length * 5 + 5 + 5,
    restartZonedSeconds: zoneTokens.length * 5,
    resetAllSeconds: zoneTokens.length * 1 + 1 + 1,
    killAllSeconds: zoneTokens.length * 1 + 1 + 1,
    fastResetSeconds: 0,
  };
  check(
    'timing.stopStartContainsAllPhaseSleeps',
    sumSleeps(stopStartText) === 8,
    `stop_start direct sleeps mismatch: ${sumSleeps(stopStartText)}`,
  );

  const bridgeBuffer = artifactBuffers.get('game-start-stop-bridge');
  const bridgeEvidence = buildElfEvidence(bridgeBuffer);

  const muxTarBuffer = artifactBuffers.get('mux-software-archive');
  const tarMembers = parseTarMembers(muxTarBuffer);
  const tarSummary = parseTarSummary(muxTarBuffer, tarMembers);
  check('tar.gzipMagic', tarSummary.gzipMagic === '1f8b', `expected gzip magic 1f8b, got ${tarSummary.gzipMagic}`);
  check(
    'tar.memberNames',
    JSON.stringify(tarSummary.members.map((member) => member.name)) ===
      JSON.stringify([
        'mux/',
        'mux/conns',
        'mux/1',
        'mux/loadtester-init',
        'mux/conns_2_800',
        'mux/count_netd2',
        'mux/netd2',
        'mux/mapd',
        'mux/mux',
        'mux/mux2',
        'mux/netd',
        'mux/station_pp',
      ]),
    'unexpected mux.tar member list',
  );
  check(
    'tar.notDatabaseBackup',
    tarSummary.databaseArtifactMemberCount === 0
      && tarSummary.members.every((member) => !/\.(?:sql|dump|bak|ibd|frm|myd|myi)$/i.test(member.name)),
    'mux.tar contains database-like members',
  );
  for (const id of ['accountd-alternate-binary', 'hidden-gamed-alternate-binary', 'accountd-version-alternate-binary']) {
    check(
      `artifact.${id}.elfMagic`,
      artifactBuffers.get(id).subarray(0, 4).toString('hex') === '7f454c46',
      `${id} is not ELF`,
    );
  }

  const longRunEvidence = analyzeLongRunLogs();
  const releaseEvidence = analyzeReleaseGovernance();
  const opsContract = buildOpsContract(scripts, bridgeEvidence, zoneTokens, timingFacts);
  const leaseEvidence = runLeaseHarness();
  const sourceIdentity = buildSourceIdentity(
    artifactRecords,
    scripts,
    releaseEvidence,
    bridgeEvidence,
  );
  const backupAssessment = buildBackupRestoreAssessment(
    artifactRecords,
    tarSummary,
    opsContract,
    longRunEvidence,
    releaseEvidence,
    leaseEvidence,
  );

  const recoveryReport = {
    schemaVersion: 1,
    artifactId: 'gayax-e93-recovery-drill-report-v1',
    round: 41,
    evidenceId: 'E93',
    chainId: 'C76',
    unitId: 'RR-15-U07',
    issue: 38,
    snapshotAtUtc: snapshot.capturedAtUtc,
    scope: {
      included: [
        'SSH CLI read-only host inventory and absence-of-service verification',
        'backup-looking artifact classification and recovery-hook scan',
        'lifecycle-script static timing and failure semantics',
        'GameStartStop ELF static command/status bridge analysis',
        'historical local-mirror long-run log signal inventory',
        'release-map/changelog version traceability and rollback gap analysis',
        'synthetic deterministic lease/fencing/idempotency acceptance harness',
      ],
      excluded: [
        'starting original services',
        'connecting to MySQL or executing SQL',
        'destructive restore or database mutation',
        'fault injection against the original host',
        'deployed rollback rehearsal',
        'product-code changes and player-facing copy',
      ],
    },
    outcomes: {
      backupRestore: {
        verdict: backupAssessment.restoreDrillVerdict,
        dataBackupsFound: 0,
        misleadingBackupNames: 2,
        actualRestoreExecuted: false,
        rpoStatus: backupAssessment.rpo.status,
        rtoStatus: backupAssessment.rto.status,
      },
      lifecycle: {
        gameStartSleepFloorSeconds: opsContract.timings.gameStartSeconds,
        gameStopSleepFloorSeconds: opsContract.timings.gameStopSeconds,
        gameStopStartSleepFloorSeconds: opsContract.timings.gameStopStartSeconds,
        restartHelpersRestartProcesses: false,
        backupRestoreRollbackHealthKeywordsMatched: opsContract.recoveryHookScan.matches,
        accountdWrapperPathsBroken: true,
        inlineCredentialScripts: opsContract.credentialHygiene.scriptsWithInlineDatabaseCredentialLiterals.length,
      },
      controlBridge: bridgeEvidence.controlSummary,
      longRunSignals: {
        fileCount: longRunEvidence.coverage.fileCount,
        nonEmptyFiles: longRunEvidence.coverage.nonEmptyFiles,
        totalBytes: longRunEvidence.coverage.totalBytes,
        totalLines: longRunEvidence.coverage.totalLines,
        earliestTimestamp: longRunEvidence.coverage.earliestTimestamp,
        latestTimestamp: longRunEvidence.coverage.latestTimestamp,
        gamedStartupEntries: longRunEvidence.lifecycle.gamedStartupEntries,
        gamedNormalTerminationMarkers: longRunEvidence.lifecycle.gamedNormalTerminationMarkers,
        missedPulses: longRunEvidence.reliabilitySignals.missedPulses,
        mysqlGoneAway: longRunEvidence.reliabilitySignals.mysqlGoneAway,
        lostConnection: longRunEvidence.reliabilitySignals.lostConnection,
        missingTableErrors: longRunEvidence.reliabilitySignals.missingTableErrors,
      },
      releaseRollback: releaseEvidence.observedContract,
      syntheticLeaseHarness: {
        ...leaseEvidence.totals,
        cycles: leaseEvidence.churn.cycles,
        invariantViolations: leaseEvidence.churn.invariantViolations,
        syntheticOnly: true,
        originalSemanticsClaimed: false,
      },
    },
    findings: [
      {
        id: 'E93-F01',
        grade: 'A',
        statement:
          'The inspected read-only snapshot had no game processes running and all target ports closed; SSH CLI was used and no VMware GUI was used.',
      },
      {
        id: 'E93-F02',
        grade: 'A',
        statement:
          'No logical database dump, verified cold backup, or rollback bundle was found; the two backup-looking files are a 12-entry software tar archive and an alternate ELF binary.',
      },
      {
        id: 'E93-F03',
        grade: 'A',
        statement:
          'Lifecycle scripts contain no backup/restore/rollback/health/readiness calls; script-derived sleep floors are 21s start, 555s stop, and 576s stop_then_start, and two accountd wrapper paths are invalid.',
      },
      {
        id: 'E93-F04',
        grade: 'A',
        statement:
          'GameStartStop is only a 120s ServerData command bridge: it executes ./stop or ./start via popen/pclose, ignores command results, and writes realStatus=up/auto=auto-stay after DB initialization without health or readiness checks.',
      },
      {
        id: 'E93-F05',
        grade: 'B/C',
        statement:
          'Historical local-mirror syslog files show 8 gamed starts versus 1 logged normal termination, 104,718 missed_pulses lines, MySQL disconnects, and 15,203 missing-table errors; these logs do not prove current runtime or restart causes.',
      },
      {
        id: 'E93-F06',
        grade: 'A',
        statement:
          'Release governance passes v0.2.4 with 6 releases, 16 unique change IDs, and all referenced paths present, but it has no immutable artifact digests, migration reversal, or deployed rollback rehearsal.',
      },
      {
        id: 'E93-F07',
        grade: 'A',
        statement:
          'The deterministic lease harness passes 16 explicit cases and 256 churn cycles, including wrong-owner rejection, expiry boundary transfer, epoch fencing, stale reconnect rejection, idempotency, split-brain contention, rollback fencing, and persistence failure atomicity; it is synthetic target-state acceptance evidence only.',
      },
      {
        id: 'E93-F08',
        grade: 'C',
        statement:
          'Recommend RR-15-U07 from D-open to C-lead only: offline static identity and accepted target contracts exist, while actual restore, PITR, original lease semantics, fault injection, and deployed rollback remain D/C gates.',
      },
    ],
    recommendedStatus: {
      unitId: 'RR-15-U07',
      from: 'D-open',
      to: 'C-lead',
      maximumDefensible: 'C-lead',
      notEligibleFor: ['B-partial', 'A-closed'],
      rationale:
        'A-grade read-only/static operational evidence and deterministic target acceptance fixtures exist, but no original restore, cross-zone lease runtime behavior, fault injection, or deployed rollback was observed.',
    },
    residuals: [
      { id: 'E93-R01', grade: 'D', title: 'actual restore', gap: 'No isolated-clone database restore or checksum/content validation was executed.' },
      { id: 'E93-R02', grade: 'D', title: 'database PITR', gap: 'Binlogs exist, but no base backup, retention rule, replay sequence, or measured RPO was established.' },
      { id: 'E93-R03', grade: 'C/D', title: 'original cross-zone lease semantics', gap: 'No original lease/epoch/fencing implementation was located; only GameStartStop manual bridge and synthetic target contract are known. E89 in-flight lock is not a durable lease.' },
      { id: 'E93-R04', grade: 'D', title: 'long-run and fault injection', gap: 'No controlled soak or fault injection against original processes; historical logs are incomplete and not current telemetry.' },
      { id: 'E93-R05', grade: 'D', title: 'deployed rollback', gap: 'No immutable release artifact bundle, schema rollback, deployed rollback run, or post-rollback verification exists.' },
      { id: 'E93-R06', grade: 'C', title: 'GameStartStop field business semantics', gap: 'Static field aliases and auto=2/3 control flow are fixed; full ServerData state machine and operator workflows are not.' },
      { id: 'E93-R07', grade: 'D', title: 'point-in-time host snapshot', gap: 'The SSH inventory is a single snapshot and cannot establish retention, prior incidents, or current state.' },
      { id: 'E93-R08', grade: 'D', title: 'runtime end-to-end drill', gap: 'Services remained stopped and read-only boundary prohibited runtime launch, mutation, and restore verification.' },
    ],
    requirements: [
      { id: 'E93-Q01', requirement: 'Treat mux.tar and accountd.backup according to content identity, never by filename; document that neither is a database backup.' },
      { id: 'E93-Q02', requirement: 'Replace inline DB credentials in scripts and rotate exposed secrets; load secrets from protected configuration and redact all logs.' },
      { id: 'E93-Q03', requirement: 'Fix accountd working-directory paths, fail fast on command errors, capture PIDs, and replace fixed sleep assumptions with bounded graceful drain plus readiness probes.' },
      { id: 'E93-Q04', requirement: 'Update ServerData status only after component health, schema compatibility, port readiness, and DB connectivity pass; never treat DB init success or ignored command exit as recovery.' },
      { id: 'E93-Q05', requirement: 'Add scheduled base backups with checksums, retention, off-host/encryption controls, and a documented restore runbook for all five schemas.' },
      { id: 'E93-Q06', requirement: 'Define a binlog chain and PITR procedure, then prove it in an isolated clone and record measured RPO/RTO.' },
      { id: 'E93-Q07', requirement: 'Implement cross-zone migration as a durable transaction with owner, epoch, half-open expiry, fencing, idempotency key, recovery journal, and reconcile rollback against E89 no-refund ticket semantics.' },
      { id: 'E93-Q08', requirement: 'Add deterministic fault injection and long-run soak for persistence loss, stale owners, split brain, missed ticks, DB disconnect, disk pressure, and process restart.' },
      { id: 'E93-Q09', requirement: 'Bind each release to immutable commit/build/artifact digests and forward/reverse DB migration identity, then rehearse deployed rollback with post-rollback smoke verification.' },
      { id: 'E93-Q10', requirement: 'Keep synthetic lease/restore fixtures explicitly labeled as target acceptance tests; do not present them as original implementation evidence.' },
    ],
    readOnlyBoundary: {
      sshCliUsed: true,
      vmwareGuiUsed: false,
      servicesStarted: false,
      sqlExecuted: false,
      originalHostMutated: false,
      originalMirrorMutated: false,
      productRuntimeModified: false,
      gitOrGithubModified: false,
      credentialsRecorded: false,
    },
  };

  const baseArtifacts = {
    'source-identity.json': sourceIdentity,
    'ops-contract.json': opsContract,
    'long-run-log-evidence.json': longRunEvidence,
    'backup-restore-assessment.json': backupAssessment,
    'lease-fault-cases.json': leaseEvidence,
    'recovery-drill-report.json': recoveryReport,
  };

  sanityCheckGeneratedText(baseArtifacts, credentialTokens);

  const failures = checks.filter((entry) => !entry.ok);
  if (failures.length > 0) {
    process.stderr.write(`E93 pre-write assertions failed: ${failures.length}\n`);
    for (const failure of failures) {
      process.stderr.write(`- ${failure.id}: ${failure.message}\n`);
    }
    process.exitCode = 1;
  }

  const baseBuffers = new Map(
    Object.entries(baseArtifacts).map(([fileName, value]) => [fileName, Buffer.from(stableJson(value), 'utf8')]),
  );
  const artifactHashes = Object.fromEntries(
    [...baseBuffers.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([fileName, buffer]) => [
        fileName,
        { byteLength: buffer.length, sha256: sha256(buffer) },
      ]),
  );

  const evidence = {
    schemaVersion: 1,
    artifactId: 'gayax-e93-evidence-v1',
    round: 41,
    evidenceId: 'E93',
    chainId: 'C76',
    unitId: 'RR-15-U07',
    issue: 38,
    snapshotAtUtc: snapshot.capturedAtUtc,
    verifier: {
      logicalPath: 'gayax-web/scripts/verify-recovery-lease-drill.mjs',
      byteLength: fs.statSync(scriptPath).size,
      sha256: sha256(fs.readFileSync(scriptPath)),
    },
    inputRootPolicy: {
      default: 'temporary unpacked server mirror',
      overrideEnvironmentVariable: 'GAYAX_E93_SERVER_ROOT',
      credentialsReadFromArtifacts: false,
      networkRequired: false,
    },
    assertions: {
      total: checks.length,
      passed: checks.filter((entry) => entry.ok).length,
      failed: failures.length,
      items: checks,
    },
    artifacts: artifactHashes,
    findings: recoveryReport.findings,
    recommendedStatus: recoveryReport.recommendedStatus,
    residuals: recoveryReport.residuals,
    requirements: recoveryReport.requirements,
    readOnlyBoundary: recoveryReport.readOnlyBoundary,
    syntheticBoundary: {
      syntheticOnly: true,
      originalSemanticsClaimed: false,
      restoreOrFaultInjectionExecuted: false,
    },
  };

  const expectedFiles = new Map(baseBuffers);
  expectedFiles.set('evidence.json', Buffer.from(stableJson(evidence), 'utf8'));

  if (writeMode) {
    fs.mkdirSync(outputDirectory, { recursive: true });
    for (const fileName of outputFileNames) {
      fs.writeFileSync(path.join(outputDirectory, fileName), expectedFiles.get(fileName));
    }
  }

  const readbackFailures = [];
  for (const fileName of outputFileNames) {
    const targetPath = path.join(outputDirectory, fileName);
    if (!fs.existsSync(targetPath)) {
      readbackFailures.push(`${fileName}: missing`);
      continue;
    }
    const actual = fs.readFileSync(targetPath);
    const expected = expectedFiles.get(fileName);
    if (!actual.equals(expected)) {
      readbackFailures.push(`${fileName}: content mismatch`);
    }
  }

  if (readbackFailures.length > 0) {
    process.stderr.write(`E93 artifact readback failed: ${readbackFailures.join('; ')}\n`);
    process.exitCode = 1;
  }

  const finalFailures = checks.filter((entry) => !entry.ok);
  const finalStatus = finalFailures.length === 0 && readbackFailures.length === 0 ? 'passed' : 'failed';
  process.stdout.write(
    `${JSON.stringify(
      {
        status: finalStatus,
        mode: writeMode ? 'write-and-verify' : 'readback-verify',
        assertions: `${checks.filter((entry) => entry.ok).length}/${checks.length}`,
        failedAssertions: finalFailures.length,
        readbackFailures: readbackFailures.length,
        outputDirectory: outputDirectoryRelative,
        files: Object.fromEntries(
          outputFileNames.map((fileName) => {
            const buffer = expectedFiles.get(fileName);
            return [fileName, { byteLength: buffer.length, sha256: sha256(buffer) }];
          }),
        ),
      },
      null,
      2,
    )}\n`,
  );
  if (finalStatus !== 'passed') process.exitCode = 1;
}

main();
