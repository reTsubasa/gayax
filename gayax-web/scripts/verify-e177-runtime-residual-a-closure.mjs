#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e177-runtime-residual-a',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-158-RR-07-RR-14-RR-16-E177-相机D3D门EventQST运行态残余只读收口.md';
export const OUTPUT_NAMES = Object.freeze([
  'ssh-live-runtime-capture.txt',
  'mysql-qst-event-door-capture.tsv',
  'static-original-position.json',
  'live-ssh-evidence.json',
  'qst-db-replay-input.json',
  'event-door-camera-matrix.json',
  'residual-closure-matrix.json',
  'manifest.json',
]);
export const JSON_OUTPUT_NAMES = Object.freeze([
  'static-original-position.json',
  'live-ssh-evidence.json',
  'qst-db-replay-input.json',
  'event-door-camera-matrix.json',
  'residual-closure-matrix.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  JSON_OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const RAW_CAPTURE_NAMES = Object.freeze([
  'ssh-live-runtime-capture.txt',
  'mysql-qst-event-door-capture.tsv',
]);

export const OUTPUT_SCHEMAS = Object.freeze({
  'static-original-position.json': 'gayax.e177.static-original-position.v1',
  'live-ssh-evidence.json': 'gayax.e177.live-ssh-evidence.v1',
  'qst-db-replay-input.json': 'gayax.e177.qst-db-replay-input.v1',
  'event-door-camera-matrix.json': 'gayax.e177.event-door-camera-matrix.v1',
  'residual-closure-matrix.json': 'gayax.e177.residual-closure-matrix.v1',
  'manifest.json': 'gayax.e177.manifest.v1',
});

export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E177',
  parentEvidenceId: 'E156',
  round: 158,
  issue: 171,
  date: '2026-12-20',
  routeKey: 'RR-07+RR-14+RR-16',
  routeIds: Object.freeze(['RR-07', 'RR-14', 'RR-16']),
  status: 'readonly-runtime-evidence-frozen-residuals-open',
  title: 'E177 camera/D3D, door/Event and quest runtime residuals under frozen read-only live evidence',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  liveReadOnlyCapturePresent: true,
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  verifierDatabaseUsed: false,
  verifierServiceStartStop: false,
  verifierGuiUsed: false,
  verifierGpuCaptureUsed: false,
  verifierCompilerExecuted: false,
  externalReadOnlyCapturePerformedBeforeVerifier: true,
  credentialsReadByVerifier: false,
  credentialsRecordedInAnyOutput: false,
  databaseWritePerformed: false,
  clientExecutedByVerifier: false,
  serverExecutedByVerifier: false,
  productCodeModifiedByVerifier: false,
  sharedIndexModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
});

export const RAW_CAPTURE_PINS = Object.freeze([
  Object.freeze({
    name: 'ssh-live-runtime-capture.txt',
    role: 'frozen-live-readonly-ssh-shell-capture',
    bytes: 12541,
    lines: 111,
    sha256: '055718b79547c681cfa4db01392d94d7557d9a9ae9ded9ed15622b257973eae0',
  }),
  Object.freeze({
    name: 'mysql-qst-event-door-capture.tsv',
    role: 'frozen-live-readonly-mysql-capture',
    bytes: 21597,
    lines: 408,
    sha256: '6aa8a99c20b7941bc005aacd2697e84d6135ad545f9634d29145cc3634e08fef',
  }),
]);

export const UPSTREAM_PINS = Object.freeze([
  Object.freeze({
    id: 'e156ResidualMatrix',
    path: 'gayax-web/output/reverse-e156-runtime-evidence-boundary/residual-execution-matrix.json',
    bytes: 81536,
    sha256: '76473a3ef2ca3a1e30b1cb13f2047332d34aa8e12eef1c46c9ad9f897ce7f162',
  }),
  Object.freeze({
    id: 'e156bResidualGateUpdate',
    path: 'gayax-web/output/reverse-e156b-live-runtime-evidence/residual-gate-update.json',
    bytes: 3346,
    sha256: '6a1fbeea2e31573f9dfe2c07c9cc54c2b8ff8306c643a0829ce01046bef6d67e',
  }),
  Object.freeze({
    id: 'e156bQstDbSnapshot',
    path: 'gayax-web/output/reverse-e156b-live-runtime-evidence/qst-db-live-snapshot.json',
    bytes: 3136,
    sha256: '6134e0a5d1a6ec582fd9e4af4d0a724d827513d87528bf45b035753e6c670886',
  }),
  Object.freeze({
    id: 'e149CameraGates',
    path: 'gayax-web/output/reverse-e149-runtime-residuals/camera-d3d-runtime-gates.json',
    bytes: 50411,
    sha256: 'fdff4ecb42c3244dc61b04042a1a9f10c1b8d7d02ecd9b388be81772eab6ccb3',
  }),
  Object.freeze({
    id: 'e149DoorGates',
    path: 'gayax-web/output/reverse-e149-runtime-residuals/door-event-runtime-gates.json',
    bytes: 55476,
    sha256: '0a429c9281be418b7065efc9c40d176f2d9049351dc54cee04b03f2e2d1ec99a',
  }),
  Object.freeze({
    id: 'e149QstContract',
    path: 'gayax-web/output/reverse-e149-runtime-residuals/qst-compiler-db-contract.json',
    bytes: 120760,
    sha256: '41b6b9c3496197dd0dd9276baeef4d55e5906e0683d5e01381062a764edc7f13',
  }),
  Object.freeze({
    id: 'e149ConsumableMatrix',
    path: 'gayax-web/output/reverse-e149-runtime-residuals/consumable-matrix.json',
    bytes: 13879,
    sha256: 'addc0a6b8a97442eee72f7bbeb04ff3360d1bf70745c279ef7f368a46fb3f36e',
  }),
  Object.freeze({
    id: 'e149OfflineReplay',
    path: 'gayax-web/output/reverse-e149-runtime-residuals/offline-replay-matrix.json',
    bytes: 63464,
    sha256: '2c2efb97e83451b9e7a5fb6842a683592af4fd249c623961740aa1cd8e4b4299',
  }),
  Object.freeze({
    id: 'e119D3dContract',
    path: 'gayax-web/output/reverse-e119-renderer-state-static/d3d-state-contract.json',
    bytes: 90564,
    sha256: '655de1e89d8111af8433351dce7ff669126daad87d7a19723aab62c7b1086eb1',
  }),
  Object.freeze({
    id: 'e119OcclusionContract',
    path: 'gayax-web/output/reverse-e119-renderer-state-static/occlusion-camera-contract.json',
    bytes: 10307,
    sha256: 'fff7c15300a95811b5be8bd2f7b25fbb167c1a13d87b89af9861d2ac27fcb659',
  }),
  Object.freeze({
    id: 'e119ResidualResolution',
    path: 'gayax-web/output/reverse-e119-renderer-state-static/residual-resolution.json',
    bytes: 15520,
    sha256: '24495d33b34a5c44735404681e64edc05ca28e63ba5749ebedd0f723c768c394',
  }),
  Object.freeze({
    id: 'e112Evidence',
    path: 'gayax-web/output/reverse-e112-camera-door-linkmob/evidence.json',
    bytes: 504690,
    sha256: '49577e5730986a1a5dc345a73dfb1b2391c762734e0f4b10920494c8ecab40b1',
  }),
  Object.freeze({
    id: 'e114QuestEngine',
    path: 'gayax-web/output/reverse-e114-quest-engine/quest-engine-contract.json',
    bytes: 75454,
    sha256: '0b4a6af5c813261cddec2fe006ee4f76662241cfd783051985b3bfbd4300d5b3',
  }),
  Object.freeze({
    id: 'canonicalCharDevSql',
    path: 'gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql',
    bytes: 73761,
    sha256: '2f8dfb4dd0c5a23b019288c0dabeda9a252ebe338b4bfd2ea6727a6945962776',
  }),
]);

export const CLIENT_BINARY_PIN = Object.freeze({
  logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  bytes: 4337664,
  sha1: 'e5e81029c11a989649169da823c21a60c1816fe9',
  sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
});

export const SERVER_FILE_PINS = Object.freeze([
  Object.freeze({
    id: 'zoned',
    relativePath: 'game/newworld/zoned/zoned',
    remotePath: '/home/game/newworld/zoned/zoned',
    bytes: 3380823,
    sha1: 'a460eada6b55f606eedebff3fe4522239d943152',
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  }),
  Object.freeze({
    id: 'gamed',
    relativePath: 'game/newworld/zoned/gamed',
    remotePath: '/home/game/newworld/zoned/gamed',
    bytes: 1425108,
    sha1: 'c6ec5ba86d0ab5a8a2c52e8224894769648fb719',
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  }),
  Object.freeze({
    id: 'accountd',
    relativePath: 'accountd/account/zoned/accountd',
    remotePath: '/home/accountd/account/zoned/accountd',
    bytes: 745234,
    sha1: 'eae56113ff642fef200b0f5b909fb78f1eae5875',
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  }),
  Object.freeze({
    id: 'mux',
    relativePath: 'game/newworld/mux/mux',
    remotePath: '/home/game/newworld/mux/mux',
    bytes: 523543,
    sha1: '3fb9fb92be79bb703c498d140cb6e583dbada037',
    sha256: 'e2d6f9e622822825d6a6d02a59e5e3891a9fdac7d54b6a2fb8116899d52a5e66',
  }),
  Object.freeze({
    id: 'compilequestMake',
    relativePath: 'game/newworld/zoned/compilequest.make',
    remotePath: '/home/game/newworld/zoned/compilequest.make',
    bytes: 95,
    sha1: '3c6dfd094a56a1b159680773e0c87dc0640d8086',
    sha256: '33e12cfea42ca91d3095f1445bfa98096ae651c0118747bf8d788e08d9a0337c',
  }),
  Object.freeze({
    id: 'qst100',
    relativePath: 'game/newworld/zoned/qst_files/100.providing_stone_head.qst',
    remotePath: '/home/game/newworld/zoned/qst_files/100.providing_stone_head.qst',
    bytes: 1618,
    sha1: '1163a341890588c65b477d7b0a26a555745dc47a',
    sha256: '1f04c2fb6ebfad419abfa33f3345c26af694e36b18354404b9499d77692c5bc7',
  }),
  Object.freeze({
    id: 'qst124',
    relativePath: 'game/newworld/zoned/qst_files/124.ita_errand.qst',
    remotePath: '/home/game/newworld/zoned/qst_files/124.ita_errand.qst',
    bytes: 2150,
    sha1: '30fe0c3d79d8206eac0f161e1f1373f572e8508d',
    sha256: '9c50862665e4df87c439d60f40568348f6656acc56b55b2ea9b385b4ae7e845a',
  }),
  Object.freeze({
    id: 'qst125',
    relativePath: 'game/newworld/zoned/qst_files/125.mito_training.qst',
    remotePath: '/home/game/newworld/zoned/qst_files/125.mito_training.qst',
    bytes: 1887,
    sha1: '4181ae795021274e41f42db750e3b0964a27f33b',
    sha256: '4933165c948efc2c4e89c98237fdfbcf582a9aec57d51d6f3e91230a80ccb874',
  }),
  Object.freeze({
    id: 'qstManual',
    relativePath: 'game/newworld/zoned/qst_files/qsttool_manual.txt',
    remotePath: '/home/game/newworld/zoned/qst_files/qsttool_manual.txt',
    bytes: 7521,
    sha1: '09974e5dd99b53e7d045b6874c879811ec658502',
    sha256: 'd36f84d0738a8db940f165188d55b938840a2219018e45605c7d78978b15c3bb',
  }),
]);

export const INPUT_TYPE_TO_ALIAS = Object.freeze({
  item: 'giveitem',
});

const SECRET_PATTERNS = Object.freeze([
  {
    id: 'private-key-block',
    pattern: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  },
  {
    id: 'password-assignment',
    pattern: /^\s*(?:password|passwd|pwd|mysql_password|ssh_password)\s*[:=]\s*\S+/imu,
  },
  {
    id: 'mysql-password-flag',
    pattern: /\bmysql(?:\.exe)?\b[^\r\n]{0,160}\s(?:-p(?!\s)|--password=)(?:[^\s]+)/iu,
  },
  {
    id: 'ssh-client-password-argument',
    pattern: /\b(?:sshpass\s+-p\s*\S+|plink(?:\.exe)?\b[^\r\n]{0,160}\s-pw\s+\S+)/iu,
  },
  {
    id: 'bearer-token',
    pattern: /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  },
  {
    id: 'database-connection-string-password',
    pattern: /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
  },
]);

export class E177Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E177Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const sha1 = (value) => createHash('sha1').update(value).digest('hex');
export const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const lineCount = (text) => {
  if (text.length === 0) return 0;
  const normalized = text.endsWith('\r\n')
    ? text.slice(0, -2)
    : text.endsWith('\n')
      ? text.slice(0, -1)
      : text;
  return normalized.split(/\r?\n/u).length;
};
export const hex = (value) => Number(value).toString(16).padStart(8, '0');

function expectCondition(condition, code, message) {
  if (!condition) throw new E177Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const rule of SECRET_PATTERNS) {
    const match = rule.pattern.exec(text);
    if (match) {
      const line = text.slice(0, match.index).split(/\r?\n/u).length;
      throw new E177Error(
        'secret-pattern-detected',
        `${label}: pattern=${rule.id} line=${line}`,
      );
    }
  }
}

export function verifyPinnedFiles(pins, {
  rootDirectory = REPO_ROOT,
  errorCode = 'input-pin-mismatch',
} = {}) {
  return pins.map((pin) => {
    const absolutePath = path.resolve(rootDirectory, pin.path);
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch (error) {
      throw new E177Error(errorCode, `${pin.path}: ${error.code ?? String(error)}`);
    }
    const digest = sha256(buffer);
    if (buffer.length !== pin.bytes || digest !== pin.sha256) {
      throw new E177Error(
        errorCode,
        `${pin.path}: expected ${pin.bytes}/${pin.sha256}, got ${buffer.length}/${digest}`,
      );
    }
    return {
      id: pin.id ?? pin.logicalPath,
      path: pin.logicalPath ?? pin.path,
      bytes: buffer.length,
      sha256: digest,
      matched: true,
    };
  });
}

export function resolveServerHome(rootDirectory = REPO_ROOT) {
  const configured = process.env.GAYAX_E177_SERVER_HOME;
  const candidates = [];
  if (configured) candidates.push(path.resolve(configured));
  candidates.push(path.join(rootDirectory, 'server', 'home'));
  candidates.push(path.join(os.tmpdir(), 'gayax-re', 'server', 'home'));
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'game', 'newworld', 'zoned', 'zoned'))) {
      return {
        absolutePath: candidate,
        resolution: configured && candidate === path.resolve(configured)
          ? 'environment-override'
          : candidate === path.join(rootDirectory, 'server', 'home')
            ? 'workspace-original-copy'
            : 'temporary-extracted-original-packet',
      };
    }
  }
  throw new E177Error(
    'server-home-unavailable',
    'original server extraction unavailable; set GAYAX_E177_SERVER_HOME',
  );
}

export function verifyOriginalServerFiles(serverHome = resolveServerHome().absolutePath) {
  const files = SERVER_FILE_PINS.map((pin) => {
    const absolutePath = path.join(serverHome, pin.relativePath);
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch (error) {
      throw new E177Error('original-file-missing', `${pin.relativePath}: ${error.code ?? String(error)}`);
    }
    const observed = {
      bytes: buffer.length,
      sha1: sha1(buffer),
      sha256: sha256(buffer),
    };
    if (
      observed.bytes !== pin.bytes
      || observed.sha1 !== pin.sha1
      || observed.sha256 !== pin.sha256
    ) {
      throw new E177Error(
        'original-file-pin-mismatch',
        `${pin.id}: expected ${pin.bytes}/${pin.sha1}/${pin.sha256}, got ${observed.bytes}/${observed.sha1}/${observed.sha256}`,
      );
    }
    return {
      id: pin.id,
      logicalPath: `server/home/${pin.relativePath}`,
      remotePath: pin.remotePath,
      bytes: observed.bytes,
      sha1: observed.sha1,
      sha256: observed.sha256,
      buffer,
      matched: true,
    };
  });
  return Object.fromEntries(files.map((entry) => [entry.id, entry]));
}

export function verifyClientBinary(rootDirectory = REPO_ROOT) {
  const buffer = fs.readFileSync(path.join(rootDirectory, CLIENT_BINARY_PIN.logicalPath));
  const observed = {
    bytes: buffer.length,
    sha1: sha1(buffer),
    sha256: sha256(buffer),
  };
  if (
    observed.bytes !== CLIENT_BINARY_PIN.bytes
    || observed.sha1 !== CLIENT_BINARY_PIN.sha1
    || observed.sha256 !== CLIENT_BINARY_PIN.sha256
  ) {
    throw new E177Error(
      'client-pin-mismatch',
      `expected ${CLIENT_BINARY_PIN.bytes}/${CLIENT_BINARY_PIN.sha1}/${CLIENT_BINARY_PIN.sha256}, got ${observed.bytes}/${observed.sha1}/${observed.sha256}`,
    );
  }
  return { ...observed, logicalPath: CLIENT_BINARY_PIN.logicalPath, buffer, matched: true };
}

export function loadUpstreamDocuments(rootDirectory = REPO_ROOT) {
  const pins = verifyPinnedFiles(UPSTREAM_PINS, {
    rootDirectory,
    errorCode: 'upstream-pin-mismatch',
  });
  const documents = Object.fromEntries(
    UPSTREAM_PINS.filter((pin) => pin.id !== 'canonicalCharDevSql').map((pin) => [
      pin.id,
      JSON.parse(fs.readFileSync(path.resolve(rootDirectory, pin.path), 'utf8')),
    ]),
  );
  return {
    pins,
    documents,
    charDevSql: fs.readFileSync(
      path.resolve(rootDirectory, 'gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql'),
      'utf8',
    ),
  };
}

function parsePe32(buffer) {
  expectCondition(
    buffer.length > 0x100 && buffer.readUInt16LE(0) === 0x5a4d,
    'pe-invalid',
    'missing MZ signature',
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  expectCondition(
    buffer.readUInt32LE(peOffset) === 0x00004550,
    'pe-invalid',
    'missing PE signature',
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  expectCondition(
    machine === 0x014c && optionalMagic === 0x010b,
    'pe-invalid',
    `expected PE32 i386, got machine=0x${machine.toString(16)} magic=0x${optionalMagic.toString(16)}`,
  );
  const sectionTableOffset = optionalOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    const name = buffer
      .subarray(offset, offset + 8)
      .toString('ascii')
      .replace(/\0+$/u, '');
    sections.push({
      name,
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  const text = sections.find((section) => section.name === '.text');
  expectCondition(text, 'pe-invalid', 'missing .text section');
  return { peOffset, machine, sectionCount, imageBase, sections, text };
}

function parseElf32(buffer) {
  expectCondition(
    buffer.length > 0x40
      && buffer[0] === 0x7f
      && buffer[1] === 0x45
      && buffer[2] === 0x4c
      && buffer[3] === 0x46,
    'elf-invalid',
    'missing ELF magic',
  );
  expectCondition(
    buffer[4] === 1 && buffer[5] === 1,
    'elf-invalid',
    'expected ELF32 little-endian',
  );
  const machine = buffer.readUInt16LE(0x12);
  expectCondition(machine === 3, 'elf-invalid', `expected EM_386, got ${machine}`);
  const sectionHeaderOffset = buffer.readUInt32LE(0x20);
  const sectionHeaderEntrySize = buffer.readUInt16LE(0x2e);
  const sectionCount = buffer.readUInt16LE(0x30);
  const stringSectionIndex = buffer.readUInt16LE(0x32);
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      info: buffer.readUInt32LE(offset + 28),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const stringSection = sections[stringSectionIndex];
  const stringBase = stringSection.rawOffset;
  for (const section of sections) {
    const start = stringBase + section.nameOffset;
    const end = buffer.indexOf(0, start);
    section.name = buffer.subarray(start, end === -1 ? undefined : end).toString('ascii');
  }
  const text = sections.find((section) => section.name === '.text');
  expectCondition(text, 'elf-invalid', 'missing .text section');
  return { machine, sectionCount, sections, text };
}

function parseElfSymbols(buffer, parsed) {
  const symbolTable = parsed.sections.find((section) => section.type === 2);
  const stringTable = parsed.sections.find(
    (section) => section.type === 3 && section.rawOffset === parsed.sections[symbolTable?.link ?? -1]?.rawOffset,
  );
  if (!symbolTable || !stringTable || symbolTable.entrySize !== 16) {
    throw new E177Error('elf-invalid', 'missing ELF32 .symtab/.strtab');
  }
  const symbols = new Map();
  const count = Math.floor(symbolTable.size / symbolTable.entrySize);
  for (let index = 0; index < count; index += 1) {
    const offset = symbolTable.rawOffset + index * symbolTable.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    const info = buffer.readUInt8(offset + 12);
    const other = buffer.readUInt8(offset + 13);
    const sectionIndex = buffer.readUInt16LE(offset + 14);
    if (nameOffset === 0) continue;
    const nameStart = stringTable.rawOffset + nameOffset;
    const nameEnd = buffer.indexOf(0, nameStart);
    const name = buffer
      .subarray(nameStart, nameEnd === -1 ? stringTable.rawOffset + stringTable.size : nameEnd)
      .toString('ascii');
    if (!symbols.has(name)) {
      symbols.set(name, {
        name,
        value,
        address: `0x${hex(value)}`,
        bytes: size,
        info,
        other,
        binding: info >>> 4,
        type: info & 0x0f,
        sectionIndex,
      });
    }
  }
  return symbols;
}

function vaToOffset(parsed, va, kind) {
  if (kind === 'pe') {
    const relative = va - parsed.imageBase - parsed.text.virtualAddress;
    expectCondition(
      relative >= 0 && relative < parsed.text.rawSize,
      'anchor-outside-text',
      `0x${hex(va)} outside PE .text`,
    );
    return parsed.text.rawOffset + relative;
  }
  const relative = va - parsed.text.virtualAddress;
  expectCondition(
    relative >= 0 && relative < parsed.text.size,
    'anchor-outside-text',
    `0x${hex(va)} outside ELF .text`,
  );
  return parsed.text.rawOffset + relative;
}

function bufferAtVa(buffer, parsed, kind, va, length) {
  const offset = vaToOffset(parsed, va, kind);
  expectCondition(
    offset + length <= buffer.length,
    'anchor-read-out-of-bounds',
    `0x${hex(va)} + ${length} exceeds buffer`,
  );
  return buffer.subarray(offset, offset + length);
}

function anchor(buffer, parsed, kind, va, expectedHex, meaning) {
  const actual = bufferAtVa(buffer, parsed, kind, va, expectedHex.length / 2);
  const actualHex = actual.toString('hex');
  expectCondition(
    actualHex === expectedHex,
    'binary-anchor-mismatch',
    `0x${hex(va)} expected ${expectedHex}, got ${actualHex} (${meaning})`,
  );
  return {
    address: `0x${hex(va)}`,
    bytes: actualHex,
    meaning,
    matched: true,
  };
}

function spanIdentity(buffer, parsed, kind, va, bytes) {
  const span = bufferAtVa(buffer, parsed, kind, va, bytes);
  return {
    address: `0x${hex(va)}`,
    bytes,
    sha256: sha256(span),
    entryFirst16Hex: span.subarray(0, 16).toString('hex'),
  };
}

function findPatternInText(buffer, parsed, kind, pattern) {
  const text = kind === 'pe'
    ? buffer.subarray(parsed.text.rawOffset, parsed.text.rawOffset + parsed.text.rawSize)
    : buffer.subarray(parsed.text.rawOffset, parsed.text.rawOffset + parsed.text.size);
  const baseVa = kind === 'pe'
    ? parsed.imageBase + parsed.text.virtualAddress
    : parsed.text.virtualAddress;
  const hits = [];
  let cursor = 0;
  while (cursor <= text.length - pattern.length) {
    const found = text.indexOf(pattern, cursor);
    if (found === -1) break;
    hits.push(`0x${hex(baseVa + found)}`);
    cursor = found + 1;
  }
  return hits;
}

function findDirectCallers(buffer, parsed, kind, targetVa) {
  const textSize = kind === 'pe' ? parsed.text.rawSize : parsed.text.size;
  const text = buffer.subarray(parsed.text.rawOffset, parsed.text.rawOffset + textSize);
  const baseVa = kind === 'pe' ? parsed.imageBase + parsed.text.virtualAddress : parsed.text.virtualAddress;
  const hits = [];
  for (let index = 0; index <= text.length - 5; index += 1) {
    if (text[index] !== 0xe8) continue;
    const siteVa = baseVa + index;
    const destination = (siteVa + 5 + text.readInt32LE(index + 1)) >>> 0;
    if (destination === targetVa) {
      hits.push({
        site: `0x${hex(siteVa)}`,
        bytes: text.subarray(index, index + 5).toString('hex'),
        target: `0x${hex(targetVa)}`,
      });
    }
  }
  return hits;
}

function countHexPatternInSpan(buffer, parsed, kind, va, length, patternHex) {
  const span = bufferAtVa(buffer, parsed, kind, va, length);
  const pattern = Buffer.from(patternHex, 'hex');
  let count = 0;
  let cursor = 0;
  const addresses = [];
  while (cursor <= span.length - pattern.length) {
    const found = span.indexOf(pattern, cursor);
    if (found === -1) break;
    addresses.push(`0x${hex(va + found)}`);
    count += 1;
    cursor = found + 1;
  }
  return { patternHex, count, addresses };
}

function requireSpanIdentity(buffer, parsed, kind, spec) {
  const observed = spanIdentity(buffer, parsed, kind, spec.address, spec.bytes);
  if (observed.sha256 !== spec.sha256) {
    throw new E177Error(
      'binary-span-identity-mismatch',
      `${spec.id ?? spec.address}: expected ${spec.sha256}, got ${observed.sha256}`,
    );
  }
  return observed;
}

function requireCallAnchor(buffer, parsed, kind, siteVa, targetVa, meaning) {
  const bytes = bufferAtVa(buffer, parsed, kind, siteVa, 5);
  const actualTarget = (siteVa + 5 + bytes.readInt32LE(1)) >>> 0;
  expectCondition(
    bytes[0] === 0xe8 && actualTarget === targetVa,
    'binary-call-anchor-mismatch',
    `${meaning}: 0x${hex(siteVa)} resolves to 0x${hex(actualTarget)}, expected 0x${hex(targetVa)}`,
  );
  return {
    site: `0x${hex(siteVa)}`,
    target: `0x${hex(targetVa)}`,
    bytes: bytes.toString('hex'),
    meaning,
    matched: true,
  };
}

function countAscii(buffer, text) {
  return buffer.toString('latin1').split(text).length - 1;
}

export function parseQst(text, fileName) {
  const blocks = [];
  let currentBlock = [];
  for (const rawLine of text.split(/\r?\n/u)) {
    if (rawLine.trim() === '#') {
      if (currentBlock.some((line) => !line.trim().startsWith('#'))) {
        blocks.push(currentBlock);
      }
      currentBlock = [];
    } else {
      currentBlock.push(rawLine);
    }
  }
  if (currentBlock.some((line) => !line.trim().startsWith('#'))) {
    blocks.push(currentBlock);
  }
  const parsedBlocks = blocks.map((lines) => {
    const fields = [];
    for (const line of lines) {
      const withoutComments = line.replace(/\s*#.*$/u, '');
      for (const match of withoutComments.matchAll(/\{([^{}=]+)=([^{}]*)\}/gu)) {
        fields.push({ key: match[1].trim(), value: match[2] });
      }
    }
    return fields;
  });
  const headerFields = parsedBlocks[0] ?? [];
  const header = Object.fromEntries(headerFields.map((field) => [field.key, field.value]));
  const steps = parsedBlocks.slice(1).map((fields, index) => {
    const fieldMap = Object.fromEntries(fields.map((field) => [field.key, field.value]));
    const inputTypeRaw = fieldMap.inputtype ?? null;
    const questStepToken = fieldMap.queststep ?? null;
    return {
      ordinal: index + 1,
      questStepToken,
      quester: fieldMap.quester === undefined ? null : Number(fieldMap.quester),
      inputTypeRaw,
      inputTypeAlias: INPUT_TYPE_TO_ALIAS[inputTypeRaw] ?? inputTypeRaw,
      flags: {
        uselast: (questStepToken ?? '').includes('uselast'),
        cancel: (questStepToken ?? '').includes('cancel'),
        done: (questStepToken ?? '').includes('done'),
      },
      inputarg: fieldMap.inputarg ?? null,
      rewardKeys: Object.keys(fieldMap)
        .filter((key) => key.startsWith('reward'))
        .sort(),
      questStepId: null,
      idProvenance: null,
      rowsToWrite: [],
      databaseMutation: false,
      runtimeEvaluation: 'not-executed',
    };
  });
  return {
    fileName,
    header: {
      questid: Number(header.questid),
      characteristics: header.characteristics ?? null,
      repeatable: header.characteristics === 'repeatable',
      providing: header.providing ?? null,
      execndcharlevel: header.execndcharlevel ?? null,
      execndrace: header.execndrace ?? null,
      execndclass: header.execndclass ?? null,
      rewardexp: header.rewardexp === undefined ? null : Number(header.rewardexp),
      rewardmoney: header.rewardmoney === undefined ? null : Number(header.rewardmoney),
      rewarditem: header.rewarditem === undefined ? null : Number(header.rewarditem),
      keys: Object.keys(header).sort(),
    },
    steps,
    inputTypeAliases: steps.map((step) => step.inputTypeAlias),
    rawInputTypeAliases: steps.map((step) => step.inputTypeRaw),
    flagCensus: {
      uselast: steps.filter((step) => step.flags.uselast).length,
      cancel: steps.filter((step) => step.flags.cancel).length,
      done: steps.filter((step) => step.flags.done).length,
    },
  };
}

export function parseQstManualTags(text) {
  const tags = [];
  for (const match of text.matchAll(/^\s*#define\s+(TAG_[A-Z0-9_]+)\s+(\d+)\b/gmu)) {
    tags.push({
      name: match[1],
      id: Number(match[2]),
      lineNumber: text.slice(0, match.index).split(/\r?\n/u).length,
    });
  }
  return tags;
}

function parseCanonicalICharQuestColumns(sqlText) {
  const match = sqlText.match(/CREATE TABLE ICharQuest\s*\(([\s\S]*?)\)\s*TYPE=/iu);
  expectCondition(match, 'canonical-schema-missing', 'ICharQuest DDL not found');
  return match[1]
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line && !/^(?:PRIMARY KEY|KEY\b|CONSTRAINT\b)/iu.test(line))
    .map((line) => line.split(/\s+/u)[0])
    .filter((name) => name !== 'PRIMARY');
}

export const SSH_SECTION_NAMES = Object.freeze([
  'REMOTE_UTC',
  'IDENTITY',
  'PROCESS',
  'NETSTAT',
  'PATHS',
  'BINARIES',
  'QST_FILES',
  'COMPILE_MAKE',
  'COMPILER_SEARCH',
  'CONFIG_SEARCH',
  'STRING_ART_SORT',
  'DEVICE',
  'LOG_COUNTS',
  'LOG_HITS',
]);

export const MYSQL_SECTION_NAMES = Object.freeze([
  'DB_VARS',
  'NW_COUNTS',
  'SCHEMA_ICharQuest',
  'SCHEMA_NewQuest',
  'SCHEMA_NewQuestStep',
  'SCHEMA_Event',
  'SCHEMA_Quest',
  'SCHEMA_QuestItem',
  'SCHEMA_Quester',
  'SCHEMA_Object',
  'SCHEMA_ObjectSpawn',
  'SCHEMA_SpawnGroup',
  'SCHEMA_NPCSpawn',
  'ROWS_ICharQuest',
  'ROWS_NewQuest',
  'ROWS_NewQuestStep',
  'ROWS_Event',
  'ROWS_Quest',
  'ROWS_QuestItem',
  'ROWS_Quester',
  'ROWS_QuestMsg',
  'QST_QUEST_OVERLAP',
  'COUNTS_OBJECT_CATEGORY',
  'COUNTS_SPAWNGROUP_EVENT',
  'DOOR_OBJECTS',
  'DOOR_OBJECTSPAWN',
  'DOOR_JOIN_COUNTS',
  'JOIN_FAIL_OBJ',
  'JOIN_FAIL_COUNTS',
  'NPC_COUNTS',
  'NPC_REPLAY_ROWS',
  'NPC_MISSING_GROUP',
  'MOB_REPLAY_ROWS',
  'TABLE_STATUS',
  'PROCESSLIST',
  'DB_FILES',
]);

export const rawLineCount = (text) => (text.length === 0 ? 0 : text.split(/\r?\n/u).length);

function physicalLines(text) {
  expectCondition(
    text.endsWith('\n') && !text.includes('\r'),
    'capture-format-invalid',
    'capture must use LF line endings and end with LF',
  );
  return text.slice(0, -1).split('\n');
}

export function extractCaptureSections(text, {
  sessionBegin,
  sessionExit,
  sessionEnd,
  preambleLines = 0,
  sectionNames,
  requireSectionExit,
  sectionExitExclusions = [],
}) {
  const lines = physicalLines(text);
  expectCondition(lines.length > 3, 'capture-format-invalid', 'capture is too short');
  expectCondition(
    lines[0] === sessionBegin,
    'capture-session-marker-invalid',
    `first line must be ${sessionBegin}`,
  );
  expectCondition(
    lines[lines.length - 1] === sessionEnd,
    'capture-session-marker-invalid',
    `last line must be ${sessionEnd}`,
  );
  expectCondition(
    lines[lines.length - 2] === sessionExit,
    'capture-session-exit-invalid',
    `penultimate line must be ${sessionExit}`,
  );
  const markerPattern = /^(?:E177_[A-Z0-9_]+|[A-Z0-9_]+_(?:BEGIN|END|EXIT)(?:=.*)?)$/u;
  for (let index = 1; index < 1 + preambleLines; index += 1) {
    expectCondition(
      !markerPattern.test(lines[index]),
      'capture-marker-order-invalid',
      `unexpected marker in preamble line ${index + 1}`,
    );
  }
  const sections = {};
  let cursor = 1 + preambleLines;
  for (const name of sectionNames) {
    expectCondition(
      cursor < lines.length - 2,
      'capture-section-missing',
      `${name}: missing section`,
    );
    expectCondition(
      lines[cursor] === `${name}_BEGIN`,
      'capture-marker-order-invalid',
      `line ${cursor + 1}: expected ${name}_BEGIN, got ${lines[cursor]}`,
    );
    const beginLine = cursor + 1;
    cursor += 1;
    const endMarker = `${name}_END`;
    const endIndex = lines.indexOf(endMarker, cursor);
    expectCondition(
      endIndex !== -1,
      'capture-section-end-missing',
      `${name}: missing ${endMarker}`,
    );
    let bodyEnd = endIndex;
    let exitCode = null;
    if (requireSectionExit && !sectionExitExclusions.includes(name)) {
      const exitIndex = endIndex - 1;
      expectCondition(
        exitIndex >= cursor,
        'capture-section-exit-invalid',
        `${name}: missing ${name}_EXIT=0`,
      );
      const exitMatch = lines[exitIndex].match(
        new RegExp(`^${name}_EXIT=(\\d+)$`, 'u'),
      );
      expectCondition(
        exitMatch && Number(exitMatch[1]) === 0,
        'capture-section-exit-invalid',
        `${name}: expected ${name}_EXIT=0, got ${lines[exitIndex]}`,
      );
      exitCode = 0;
      bodyEnd = exitIndex;
    } else if (requireSectionExit) {
      expectCondition(
        endIndex - 1 < cursor || !lines[endIndex - 1].startsWith(`${name}_EXIT=`),
        'capture-section-exit-invalid',
        `${name}: unexpected section exit marker`,
      );
    }
    const body = lines.slice(cursor, bodyEnd);
    for (let index = 0; index < body.length; index += 1) {
      expectCondition(
        !markerPattern.test(body[index]),
        'capture-marker-order-invalid',
        `${name}: unexpected marker inside section at line ${beginLine + 1 + index}`,
      );
    }
    sections[name] = {
      name,
      beginLine,
      endLine: endIndex + 1,
      exitCode,
      lines: body,
      text: body.join('\n'),
    };
    cursor = endIndex + 1;
  }
  expectCondition(
    cursor === lines.length - 2,
    'capture-marker-order-invalid',
    `unexpected trailing marker or content at line ${cursor + 1}`,
  );
  return { lines, sections, sessionExitCode: 0 };
}

function parseLongListingLine(line) {
  const match = line.match(
    /^(\S+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(\d+)\s+(\S+\s+\S+\s+\S+)\s+(.+)$/u,
  );
  return match
    ? {
        permissions: match[1],
        links: Number(match[2]),
        owner: match[3],
        group: match[4],
        bytes: Number(match[5]),
        modified: match[6].replace(/\s+/gu, ' '),
        path: match[7],
      }
    : null;
}

function parseSha1Listing(lines) {
  const entries = {};
  for (const line of lines) {
    const match = line.match(/^([0-9a-f]{40})\s{2}(.+)$/u);
    if (match) entries[match[2]] = match[1];
  }
  return entries;
}

function parseRemoteExecutableInventory(lines) {
  const listings = lines.map(parseLongListingLine).filter(Boolean);
  const hashes = parseSha1Listing(lines);
  return listings.map((listing) => ({
    remotePath: listing.path,
    bytes: listing.bytes,
    permissions: listing.permissions,
    owner: listing.owner,
    group: listing.group,
    modified: listing.modified,
    sha1: hashes[listing.path] ?? null,
  }));
}

function classifyProcessRows(lines) {
  let captureCommandLines = 0;
  let mysqldSafeLines = 0;
  let mysqldLines = 0;
  const unexpectedLines = [];
  for (const line of lines) {
    if (line.includes('bash -c') && line.includes('E177_SESSION_BEGIN')) {
      captureCommandLines += 1;
    } else if (line.includes('/usr/bin/mysqld_safe')) {
      mysqldSafeLines += 1;
    } else if (line.includes('/usr/sbin/mysqld')) {
      mysqldLines += 1;
    } else {
      unexpectedLines.push(line);
    }
  }
  return {
    totalLines: lines.length,
    captureCommandLines,
    mysqldSafeLines,
    mysqldLines,
    mysqldFamilyLines: mysqldSafeLines + mysqldLines,
    gameOrDisplayProcessLines: unexpectedLines.filter((line) => !line.includes('E177_SESSION_BEGIN')).length,
    unexpectedLines,
  };
}

function parseNetstatRows(lines) {
  const rows = [];
  for (const line of lines) {
    const match = line.match(
      /^(tcp|udp)\s+\d+\s+\d+\s+(\S+)\s+(\S+)\s+(LISTEN|ESTABLISHED|TIME_WAIT|CLOSE_WAIT|SYN_SENT)\s+(.+?)\s*$/u,
    );
    if (!match) continue;
    rows.push({
      proto: match[1],
      localAddress: match[2],
      foreignAddress: match[3],
      state: match[4],
      pidProgram: match[5],
    });
  }
  const listeners = rows.filter((row) => row.state === 'LISTEN');
  const established = rows.filter((row) => row.state === 'ESTABLISHED');
  return {
    rows,
    listeners,
    established,
    listenerCount: listeners.length,
    establishedCount: established.length,
  };
}

export function parseSshCapture(text) {
  assertNoSecretPatterns(text, 'ssh-live-runtime-capture.txt');
  const extracted = extractCaptureSections(text, {
    sessionBegin: 'E177_SESSION_BEGIN',
    sessionExit: 'E177_SESSION_EXIT=0',
    sessionEnd: 'E177_SESSION_END',
    preambleLines: 0,
    sectionNames: SSH_SECTION_NAMES,
    requireSectionExit: false,
  });
  const { sections } = extracted;
  const remoteUtcLines = sections.REMOTE_UTC.lines;
  expectCondition(
    remoteUtcLines.length === 2,
    'ssh-parse-invalid',
    `REMOTE_UTC: expected 2 lines, got ${remoteUtcLines.length}`,
  );
  const [remoteUtc, uptimeLine] = remoteUtcLines;
  const uptimeValues = uptimeLine.trim().split(/\s+/u).map(Number);
  expectCondition(
    uptimeValues.length === 2 && uptimeValues.every(Number.isFinite),
    'ssh-parse-invalid',
    `REMOTE_UTC: invalid uptime ${uptimeLine}`,
  );

  const identityLines = sections.IDENTITY.lines;
  expectCondition(
    identityLines.length === 3,
    'ssh-parse-invalid',
    `IDENTITY: expected 3 lines, got ${identityLines.length}`,
  );
  const identityMatch = identityLines[0].match(
    /^uid=(\d+)\(([^)]+)\)\s+gid=(\d+)\(([^)]+)\)\s+groups=(.+)$/u,
  );
  expectCondition(identityMatch, 'ssh-parse-invalid', 'IDENTITY: invalid id line');
  const unameTokens = identityLines[2].split(/\s+/u);
  expectCondition(unameTokens.length >= 5, 'ssh-parse-invalid', 'IDENTITY: invalid uname line');

  const processSummary = classifyProcessRows(sections.PROCESS.lines);
  expectCondition(
    processSummary.unexpectedLines.length === 0,
    'ssh-parse-invalid',
    `PROCESS: unexpected rows ${JSON.stringify(processSummary.unexpectedLines)}`,
  );
  const network = parseNetstatRows(sections.NETSTAT.lines);
  const binaries = parseRemoteExecutableInventory(sections.BINARIES.lines);
  const executablePins = SERVER_FILE_PINS.filter((pin) => !pin.id.startsWith('qst'));
  expectCondition(
    binaries.length === executablePins.length,
    'ssh-parse-invalid',
    `BINARIES: expected ${executablePins.length} rows, got ${binaries.length}`,
  );
  const binaryByPath = Object.fromEntries(binaries.map((entry) => [entry.remotePath, entry]));
  const binaryIdentities = executablePins.map((pin) => {
    const observed = binaryByPath[pin.remotePath];
    expectCondition(
      observed
        && observed.bytes === pin.bytes
        && observed.sha1 === pin.sha1,
      'ssh-binary-identity-mismatch',
      `${pin.id}: expected ${pin.bytes}/${pin.sha1}, got ${JSON.stringify(observed)}`,
    );
    return {
      id: pin.id,
      remotePath: pin.remotePath,
      bytes: observed.bytes,
      sha1: observed.sha1,
      modified: observed.modified,
      matchedOriginalPin: true,
    };
  });

  const qstListingLines = sections.QST_FILES.lines;
  const qstFindEntries = Object.fromEntries(
    qstListingLines
      .map((line) => line.match(/^FIND (.+) (\d+)$/u))
      .filter(Boolean)
      .map((match) => [match[1], Number(match[2])]),
  );
  const qstSha1Entries = parseSha1Listing(qstListingLines);
  const qstPins = SERVER_FILE_PINS.filter((pin) => pin.id.startsWith('qst'));
  const qstFiles = qstPins.map((pin) => {
    const fileName = path.basename(pin.relativePath);
    const sha1Value = qstSha1Entries[pin.remotePath];
    expectCondition(
      qstFindEntries[fileName] === pin.bytes && sha1Value === pin.sha1,
      'ssh-qst-identity-mismatch',
      `${fileName}: expected ${pin.bytes}/${pin.sha1}, got ${qstFindEntries[fileName]}/${sha1Value}`,
    );
    return {
      id: pin.id,
      fileName,
      remotePath: pin.remotePath,
      bytes: pin.bytes,
      sha1: sha1Value,
      matchedOriginalPin: true,
    };
  });
  expectCondition(
    Object.keys(qstFindEntries).length === qstPins.length
      && Object.keys(qstSha1Entries).length === qstPins.length,
    'ssh-qst-identity-mismatch',
    'QST_FILES: unexpected file inventory',
  );

  const compileMakeText = sections.COMPILE_MAKE.text.trim();
  const compileMakeCommand = compileMakeText.split(/\r?\n/u)[0];
  expectCondition(
    compileMakeCommand.includes('-o qsttool compilequest.c'),
    'ssh-compile-make-invalid',
    `unexpected compilequest.make: ${compileMakeCommand}`,
  );
  const compilerSearchPaths = [...sections.COMPILER_SEARCH.lines].sort();
  const configSearchPaths = [...sections.CONFIG_SEARCH.lines].sort();
  const expectedCompilerSearchPaths = [
    '/home/game/newworld/zoned/compilequest.make',
    '/home/game/newworld/zoned/qst_files/100.providing_stone_head.qst',
    '/home/game/newworld/zoned/qst_files/124.ita_errand.qst',
    '/home/game/newworld/zoned/qst_files/125.mito_training.qst',
    '/home/game/newworld/zoned/qst_files/qsttool_manual.txt',
  ].sort();
  expectCondition(
    JSON.stringify(compilerSearchPaths) === JSON.stringify(expectedCompilerSearchPaths),
    'ssh-compiler-search-mismatch',
    `unexpected compiler search result ${JSON.stringify(compilerSearchPaths)}`,
  );
  const compilerPresence = {
    compileQuestMake: true,
    compileQuestSource: compilerSearchPaths.some((entry) => /(?:^|\/)compilequest\.c$/u.test(entry)),
    qstToolBinary: compilerSearchPaths.some((entry) => /(?:^|\/)qsttool$/u.test(entry)),
    qstToolManual: compilerSearchPaths.includes(
      '/home/game/newworld/zoned/qst_files/qsttool_manual.txt',
    ),
    realQuestStepIdMapping: false,
  };
  expectCondition(
    compilerPresence.compileQuestSource === false
      && compilerPresence.qstToolBinary === false,
    'ssh-compiler-search-mismatch',
    'compiler source or binary unexpectedly present',
  );

  const stringArtListing = parseLongListingLine(
    sections.STRING_ART_SORT.lines.find((line) => line.startsWith('-rw')) ?? '',
  );
  expectCondition(
    stringArtListing
      && stringArtListing.bytes === 254417
      && stringArtListing.path === '/home/game/newworld/zoned/lang/936/string_art.sort',
    'ssh-string-art-invalid',
    `unexpected string_art listing ${JSON.stringify(stringArtListing)}`,
  );
  const stringArtPreview = sections.STRING_ART_SORT.lines
    .filter((line) => !line.startsWith('-rw'))
    .slice(0, 5);
  expectCondition(
    stringArtPreview.length === 5
      && stringArtPreview.some((line) => /stringID/u.test(line))
      && stringArtPreview.some((line) => line.startsWith('200006\t')),
    'ssh-string-art-invalid',
    'string_art.sort preview is not the expected localized string table',
  );

  const deviceLines = sections.DEVICE.lines;
  const driCards = deviceLines
    .map((line) => line.match(/\s(card\d+)$/u))
    .filter(Boolean)
    .map((match) => `/dev/dri/${match[1]}`);
  const x11Missing = deviceLines.some((line) => line.includes('/tmp/.X11-unix: No such file or directory'));
  expectCondition(
    driCards.length === 4 && x11Missing,
    'ssh-device-invalid',
    `unexpected device inventory cards=${JSON.stringify(driCards)} x11Missing=${x11Missing}`,
  );
  for (const card of driCards) {
    expectCondition(
      deviceLines.some(
        (line) => /^crw/.test(line) && line.endsWith(path.basename(card)),
      ),
      'ssh-device-invalid',
      `${card}: missing character-device row`,
    );
  }

  const logCounts = sections.LOG_COUNTS.lines
    .map((line) => line.match(/^([^:]+):(\d+)$/u))
    .filter(Boolean)
    .map((match) => ({ path: match[1], count: Number(match[2]) }));
  const logHits = sections.LOG_HITS.lines
    .map((line) => line.match(/^([^:]+):(\d+):(.+)$/u))
    .filter(Boolean)
    .map((match) => ({
      path: match[1],
      lineNumber: Number(match[2]),
      message: match[3],
    }));
  expectCondition(
    logCounts.length === 1
      && logCounts[0].count === 1
      && logHits.length === 1
      && /DoUpChangeTarget\(\): target spawn\(id=2122\) not found/u.test(logHits[0].message),
    'ssh-log-census-invalid',
    `unexpected log census counts=${JSON.stringify(logCounts)} hits=${JSON.stringify(logHits)}`,
  );

  return {
    captureIdentity: {
      bytes: Buffer.byteLength(text, 'utf8'),
      lines: rawLineCount(text),
      sha256: sha256(text),
    },
    remoteTime: {
      utc: remoteUtc,
      uptimeSeconds: uptimeValues[0],
      idleSeconds: uptimeValues[1],
    },
    identity: {
      uid: Number(identityMatch[1]),
      user: identityMatch[2],
      gid: Number(identityMatch[3]),
      group: identityMatch[4],
      groups: identityMatch[5],
      hostname: identityLines[1],
      uname: identityLines[2],
      kernelRelease: unameTokens[2],
      architecture: unameTokens.find((token) => /^i\d86$/u.test(token)) ?? 'unknown',
    },
    processes: processSummary,
    network,
    remotePaths: {
      capturedLineCount: sections.PATHS.lines.length,
      paths: sections.PATHS.lines
        .map(parseLongListingLine)
        .filter(Boolean)
        .map((entry) => entry.path),
    },
    binaries: binaryIdentities,
    qstFiles,
    compileMake: {
      bytes: SERVER_FILE_PINS.find((pin) => pin.id === 'compilequestMake').bytes,
      sha1: SERVER_FILE_PINS.find((pin) => pin.id === 'compilequestMake').sha1,
      command: compileMakeCommand,
    },
    compilerSearch: {
      paths: compilerSearchPaths,
      presence: compilerPresence,
      absentPaths: [
        '/home/game/newworld/zoned/compilequest.c',
        '/home/game/newworld/zoned/qsttool',
        '/home/game/newworld/zoned/qst_files/qsttool',
      ],
    },
    configSearch: {
      paths: configSearchPaths,
      renderConfigFound: false,
    },
    stringArtSort: {
      path: stringArtListing.path,
      bytes: stringArtListing.bytes,
      prefixLineCount: stringArtPreview.length,
      classification: 'localized-string-id-table-not-render-config',
      containsD3dKeywords: /ZEnable|AlphaBlend|Direct3D|D3D8/u.test(
        sections.STRING_ART_SORT.text,
      ),
    },
    devices: {
      driCards,
      x11SocketDirectoryPresent: !x11Missing,
      clientDisplaySessionObserved: false,
      gpuCaptureAvailable: false,
    },
    logs: {
      nonZeroCountEntries: logCounts,
      hits: logHits,
      matchedPatternCensus: {
        DoUpChangeTargetTargetMissing: 1,
        liveDoorStateTransition: 0,
        liveEventExecution: 0,
        liveQuestExecution: 0,
        clientSorterOrD3dTrace: 0,
      },
    },
  };
}

function parseTsvRows(section, expectedColumns = null) {
  const rows = section.lines.map((line) => line.split('\t'));
  if (expectedColumns !== null) {
    for (let index = 0; index < rows.length; index += 1) {
      const fields = rows[index].length > expectedColumns && rows[index].at(-1) === ''
        ? rows[index].slice(0, -1)
        : rows[index];
      expectCondition(
        fields.length === expectedColumns,
        'mysql-parse-invalid',
        `${section.name}: line ${index + 1} expected ${expectedColumns} columns, got ${fields.length}`,
      );
    }
  }
  return rows;
}

function toNumber(raw, label) {
  const value = Number(raw);
  expectCondition(
    raw !== '' && Number.isFinite(value),
    'mysql-parse-invalid',
    `${label}: expected finite number, got ${JSON.stringify(raw)}`,
  );
  return value;
}

function parseShowColumns(section) {
  return section.lines.map((line, index) => {
    const fields = line.endsWith('\t') ? line.slice(0, -1).split('\t') : line.split('\t');
    expectCondition(
      fields.length >= 6,
      'mysql-parse-invalid',
      `${section.name}: line ${index + 1} has ${fields.length} fields`,
    );
    return {
      name: fields[0],
      type: fields[1],
      nullable: fields[3],
      key: fields[4],
      defaultRaw: fields[5],
      extra: fields[6] ?? '',
    };
  });
}

function parseKeyValueSection(section) {
  return Object.fromEntries(
    parseTsvRows(section, 2).map(([key, value]) => [key, value]),
  );
}

function parseNumericRows(section, expectedColumns) {
  return parseTsvRows(section, expectedColumns).map((fields) =>
    fields.map((field, index) => toNumber(field, `${section.name}[${index}]`)),
  );
}

function parseICharQuestRows(section) {
  return parseTsvRows(section, 17).map((fields) => {
    const completeQuest1Raw = fields[1] === 'NULL' ? null : fields[1];
    const completeQuest2Raw = fields[2] === 'NULL' ? null : fields[2];
    const completeQuest1Hex = completeQuest1Raw === null
      ? null
      : completeQuest1Raw === ''
        ? '0'.repeat(256)
        : completeQuest1Raw;
    const completeQuest2Hex = completeQuest2Raw === null
      ? null
      : completeQuest2Raw === ''
        ? '0'.repeat(256)
        : completeQuest2Raw;
    return {
      charId: toNumber(fields[0], `${section.name}.CharID`),
      completeQuest1SqlNull: completeQuest1Raw === null,
      completeQuest2SqlNull: completeQuest2Raw === null,
      completeQuest1RawEmptyString: completeQuest1Raw === '',
      completeQuest2RawEmptyString: completeQuest2Raw === '',
      completeQuest1Hex,
      completeQuest2Hex,
      serverId: toNumber(fields[3], `${section.name}.ServerID`),
      lastModified: fields[4],
      questStepSlots: fields.slice(5).map((field, index) =>
        toNumber(field, `${section.name}.QuestStepID${String(index + 1).padStart(2, '0')}`),
      ),
    };
  });
}

const TABLE_STATUS_COLUMNS = Object.freeze([
  'Name',
  'Engine',
  'Version',
  'Row_format',
  'Rows',
  'Avg_row_length',
  'Data_length',
  'Max_data_length',
  'Index_length',
  'Data_free',
  'Auto_increment',
  'Create_time',
  'Update_time',
  'Check_time',
  'Collation',
  'Checksum',
  'Create_options',
  'Comment',
]);

function parseTableStatus(section) {
  return parseTsvRows(section, TABLE_STATUS_COLUMNS.length).map((fields) => {
    const row = Object.fromEntries(
      TABLE_STATUS_COLUMNS.map((column, index) => [column, fields[index]]),
    );
    return {
      name: row.Name,
      engine: row.Engine,
      version: toNumber(row.Version, `${section.name}.Version`),
      rowFormat: row.Row_format,
      rows: toNumber(row.Rows, `${section.name}.Rows`),
      avgRowLength: toNumber(row.Avg_row_length, `${section.name}.Avg_row_length`),
      dataLength: toNumber(row.Data_length, `${section.name}.Data_length`),
      maxDataLength: toNumber(row.Max_data_length, `${section.name}.Max_data_length`),
      indexLength: toNumber(row.Index_length, `${section.name}.Index_length`),
      dataFree: toNumber(row.Data_free, `${section.name}.Data_free`),
      autoIncrement: row.Auto_increment,
      createTime: row.Create_time,
      updateTime: row.Update_time,
      checkTime: row.Check_time,
      collation: row.Collation,
      checksum: row.Checksum,
      createOptions: row.Create_options,
      comment: row.Comment,
    };
  });
}

function parseDatabaseFiles(section) {
  const listings = section.lines.map(parseLongListingLine).filter(Boolean);
  const hashes = parseSha1Listing(section.lines);
  expectCondition(
    listings.length === 18 && Object.keys(hashes).length === 18,
    'mysql-parse-invalid',
    `DB_FILES: expected 18 files and hashes, got ${listings.length}/${Object.keys(hashes).length}`,
  );
  return listings
    .map((listing) => {
      const relativePath = listing.path.replace(/^\/var\/lib\/mysql\//u, '');
      const [database, fileName] = relativePath.split('/');
      const extension = fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase();
      return {
        database,
        table: fileName.slice(0, fileName.lastIndexOf('.')),
        extension,
        remotePath: listing.path,
        bytes: listing.bytes,
        modified: listing.modified,
        sha1: hashes[listing.path] ?? null,
      };
    })
    .sort((left, right) =>
      left.remotePath < right.remotePath ? -1 : left.remotePath > right.remotePath ? 1 : 0,
    );
}

function parseDoorObjectRows(section) {
  return parseTsvRows(section, 12).map((fields) => ({
    objectId: toNumber(fields[0], `${section.name}.ObjectId`),
    lookcode: toNumber(fields[1], `${section.name}.lookcode`),
    name: toNumber(fields[2], `${section.name}.name`),
    model: toNumber(fields[3], `${section.name}.model`),
    category: fields[4],
    attribute: toNumber(fields[5], `${section.name}.attribute`),
    height: toNumber(fields[6], `${section.name}.height`),
    hp: toNumber(fields[7], `${section.name}.hp`),
    count: toNumber(fields[8], `${section.name}.count`),
    level: toNumber(fields[9], `${section.name}.level`),
    needArtId: toNumber(fields[10], `${section.name}.need_artid`),
    regenRate: toNumber(fields[11], `${section.name}.RegenRate`),
  }));
}

function parseDoorObjectSpawnRows(section) {
  return parseTsvRows(section, 7).map((fields) => ({
    objectSpawnId: toNumber(fields[0], `${section.name}.ObjectSpawnId`),
    spawnGroupId: toNumber(fields[1], `${section.name}.SpawnGroupId`),
    objectId: toNumber(fields[2], `${section.name}.ObjectId`),
    castleId: toNumber(fields[3], `${section.name}.CastleId`),
    zoneId: toNumber(fields[4], `${section.name}.ZoneId`),
    eventId: toNumber(fields[5], `${section.name}.EventId`),
    spawnType: fields[6],
  }));
}

function parseNpcReplayRows(section) {
  return parseTsvRows(section, 8).map((fields) => ({
    npcSpawnId: toNumber(fields[0], `${section.name}.NPCSpawnID`),
    spawnGroupId: toNumber(fields[1], `${section.name}.SpawnGroupID`),
    mobId: toNumber(fields[2], `${section.name}.MobID`),
    questerId: toNumber(fields[3], `${section.name}.QuesterID`),
    questProviderId: toNumber(fields[4], `${section.name}.QuestProviderID`),
    zoneId: toNumber(fields[5], `${section.name}.ZoneID`),
    eventId: toNumber(fields[6], `${section.name}.EventID`),
    spawnType: fields[7],
  }));
}

export function parseMysqlCapture(text) {
  assertNoSecretPatterns(text, 'mysql-qst-event-door-capture.tsv');
  const extracted = extractCaptureSections(text, {
    sessionBegin: 'E177_MYSQL_SESSION_BEGIN',
    sessionExit: 'E177_MYSQL_SESSION_EXIT=0',
    sessionEnd: 'E177_MYSQL_SESSION_END',
    preambleLines: 1,
    sectionNames: MYSQL_SECTION_NAMES,
    requireSectionExit: true,
    sectionExitExclusions: ['DB_FILES'],
  });
  const { lines, sections } = extracted;
  const sessionUtc = lines[1];
  expectCondition(
    /^[A-Z][a-z]{2} [A-Z][a-z]{2} \d{2} \d{2}:\d{2}:\d{2} UTC \d{4}$/u.test(sessionUtc),
    'mysql-parse-invalid',
    `invalid session UTC line ${sessionUtc}`,
  );

  const dbVarsRows = parseTsvRows(sections.DB_VARS).filter((row) => row.length > 1 && row[0] !== '');
  expectCondition(
    dbVarsRows.length === 2 && dbVarsRows[0].length === 4 && dbVarsRows[1].length === 2,
    'mysql-parse-invalid',
    'DB_VARS: unexpected row shape',
  );
  const dbVars = {
    version: dbVarsRows[0][0],
    oldPasswords: toNumber(dbVarsRows[0][1], 'DB_VARS.old_passwords'),
    vmLocalTime: dbVarsRows[0][2],
    unixTimestamp: toNumber(dbVarsRows[0][3], 'DB_VARS.UNIX_TIMESTAMP'),
    datadir: dbVarsRows[1][1],
  };
  expectCondition(
    dbVars.version === '5.0.15-standard'
      && dbVars.oldPasswords === 1
      && dbVars.datadir === '/var/lib/mysql/',
    'mysql-parse-invalid',
    `unexpected DB_VARS ${JSON.stringify(dbVars)}`,
  );

  const nwCountRows = parseTsvRows(sections.NW_COUNTS, 2);
  const nwCounts = Object.fromEntries(
    nwCountRows.map(([name, count]) => [name, toNumber(count, `NW_COUNTS.${name}`)]),
  );
  expectCondition(
    Object.keys(nwCounts).length === 14,
    'mysql-parse-invalid',
    `NW_COUNTS: expected 14 rows, got ${Object.keys(nwCounts).length}`,
  );

  const schemaSections = MYSQL_SECTION_NAMES.filter((name) => name.startsWith('SCHEMA_'));
  const schemas = Object.fromEntries(
    schemaSections.map((sectionName) => {
      const tableName = sectionName.slice('SCHEMA_'.length);
      const columns = parseShowColumns(sections[sectionName]);
      return [
        tableName,
        {
          tableName,
          columnCount: columns.length,
          columnNames: columns.map((column) => column.name),
          columns,
        },
      ];
    }),
  );
  expectCondition(
    schemas.ICharQuest.columnCount === 17
      && schemas.NewQuest.columnCount === 30
      && schemas.NewQuestStep.columnCount === 25
      && schemas.Event.columnCount === 11
      && schemas.Quest.columnCount === 10
      && schemas.QuestItem.columnCount === 16
      && schemas.Quester.columnCount === 4
      && schemas.Object.columnCount === 12
      && schemas.ObjectSpawn.columnCount === 4
      && schemas.SpawnGroup.columnCount === 14
      && schemas.NPCSpawn.columnCount === 19,
    'mysql-schema-count-mismatch',
    'unexpected deployed schema column counts',
  );

  const iCharQuestRows = parseICharQuestRows(sections.ROWS_ICharQuest);
  expectCondition(
    iCharQuestRows.length === 2
      && iCharQuestRows.every((row) =>
        row.serverId === 31
        && row.questStepSlots.length === 12
        && row.questStepSlots.every((slot) => slot === 0)),
    'mysql-icharquest-invalid',
    'ICharQuest must contain two ServerID=31 rows with twelve zero slots',
  );
  expectCondition(
    sections.ROWS_NewQuest.lines.length === 0
      && sections.ROWS_NewQuestStep.lines.length === 0
      && sections.ROWS_Event.lines.length === 0,
    'mysql-empty-quest-table-mismatch',
    'NewQuest, NewQuestStep and Event must be empty',
  );
  const questRows = parseNumericRows(sections.ROWS_Quest, 10);
  const questItemRows = parseNumericRows(sections.ROWS_QuestItem, 16);
  const questerRows = parseNumericRows(sections.ROWS_Quester, 4);
  const questMsgRows = parseNumericRows(sections.ROWS_QuestMsg, 11);
  expectCondition(
    questRows.length === 5
      && questItemRows.length === 2
      && questerRows.length === 6
      && questMsgRows.length === 2
      && sections.QST_QUEST_OVERLAP.lines.length === 0,
    'mysql-quest-row-mismatch',
    'unexpected Quest/QuestItem/Quester/QuestMsg/overlap rows',
  );

  const categoryRows = parseTsvRows(sections.COUNTS_OBJECT_CATEGORY, 2).map(([category, count]) => ({
    category: category === '' ? '(blank)' : category,
    count: toNumber(count, 'COUNTS_OBJECT_CATEGORY.count'),
  }));
  const objectCategoryCounts = Object.fromEntries(
    categoryRows.map((row) => [row.category, row.count]),
  );
  expectCondition(
    categoryRows.reduce((sum, row) => sum + row.count, 0) === 1204
      && objectCategoryCounts.door === 5
      && objectCategoryCounts.barrier === 6,
    'mysql-object-category-mismatch',
    `unexpected object category counts ${JSON.stringify(categoryRows)}`,
  );

  const spawnGroupEventFields = sections.COUNTS_SPAWNGROUP_EVENT.lines[0].split('\t').map(Number);
  expectCondition(
    spawnGroupEventFields.length === 4
      && spawnGroupEventFields[0] === 32069
      && spawnGroupEventFields.slice(1).every((value) => value === 0),
    'mysql-spawngroup-event-mismatch',
    `unexpected SpawnGroup EventID census ${JSON.stringify(spawnGroupEventFields)}`,
  );
  const spawnGroupEventCensus = {
    rows: spawnGroupEventFields[0],
    minEventId: spawnGroupEventFields[1],
    maxEventId: spawnGroupEventFields[2],
    nonZeroEventIdCount: spawnGroupEventFields[3],
  };

  const doorObjects = parseDoorObjectRows(sections.DOOR_OBJECTS);
  const doorObjectSpawns = parseDoorObjectSpawnRows(sections.DOOR_OBJECTSPAWN);
  expectCondition(
    doorObjects.length === 5
      && doorObjects.every((row) => row.category === 'door')
      && doorObjectSpawns.length === 8
      && doorObjectSpawns.every((row) => row.eventId === 0),
    'mysql-door-rows-invalid',
    'unexpected door object/objectspawn rows',
  );
  const doorJoinFields = sections.DOOR_JOIN_COUNTS.lines[0].split('\t').map(Number);
  expectCondition(
    doorJoinFields.length === 3
      && doorJoinFields[0] === 8
      && doorJoinFields[1] === 5
      && doorJoinFields[2] === 0,
    'mysql-door-join-mismatch',
    `unexpected door join counts ${JSON.stringify(doorJoinFields)}`,
  );
  const doorJoinCounts = {
    objectSpawnRows: doorJoinFields[0],
    uniqueDoorObjects: doorJoinFields[1],
    missingSpawnGroupRows: doorJoinFields[2],
  };

  const joinFailRows = parseTsvRows(sections.JOIN_FAIL_OBJ, 5).map((fields) => ({
    objectSpawnId: toNumber(fields[0], 'JOIN_FAIL_OBJ.ObjectSpawnId'),
    spawnGroupId: toNumber(fields[1], 'JOIN_FAIL_OBJ.SpawnGroupId'),
    objectId: toNumber(fields[2], 'JOIN_FAIL_OBJ.ObjectId'),
    matchedObjectId: fields[3] === 'NULL' ? null : toNumber(fields[3], 'JOIN_FAIL_OBJ.matchedObjectId'),
    matchedSpawnGroupId:
      fields[4] === 'NULL' ? null : toNumber(fields[4], 'JOIN_FAIL_OBJ.matchedSpawnGroupId'),
  }));
  const joinFailCountsFields = sections.JOIN_FAIL_COUNTS.lines[0].split('\t').map(Number);
  expectCondition(
    joinFailRows.length === 2
      && joinFailRows[0].objectSpawnId === 520002
      && joinFailRows[0].spawnGroupId === 5200809
      && joinFailRows[0].matchedObjectId === 520002
      && joinFailRows[0].matchedSpawnGroupId === null
      && joinFailRows[1].objectSpawnId === 9900000
      && joinFailRows[1].spawnGroupId === 990000
      && joinFailRows[1].matchedObjectId === null
      && joinFailRows[1].matchedSpawnGroupId === null
      && JSON.stringify(joinFailCountsFields) === JSON.stringify([2378, 1, 2]),
    'mysql-object-join-fail-mismatch',
    'unexpected failed object join rows or counts',
  );
  const objectJoinDiagnostics = {
    checkedObjectSpawnRows: joinFailCountsFields[0],
    missingObjectRows: joinFailCountsFields[1],
    missingSpawnGroupRows: joinFailCountsFields[2],
    missingEdgeCount: joinFailCountsFields[1] + joinFailCountsFields[2],
    failedRows: joinFailRows.map((row) => ({
      ...row,
      diagnostic:
        row.objectSpawnId === 520002
          ? 'upstream-pinned-object-520002-category-12-barrier-model-1007-spawngroup-missing'
          : 'upstream-pinned-object-and-spawngroup-missing',
    })),
  };

  const npcCountFields = sections.NPC_COUNTS.lines[0].split('\t').map(Number);
  expectCondition(
    npcCountFields.length === 5
      && npcCountFields[0] === 107559
      && npcCountFields[1] === 20
      && npcCountFields[2] === 1,
    'mysql-npc-count-mismatch',
    `unexpected NPC counts ${JSON.stringify(npcCountFields)}`,
  );
  const npcReplayRows = parseNpcReplayRows(sections.NPC_REPLAY_ROWS);
  expectCondition(
    npcReplayRows.length === 21
      && npcReplayRows.filter((row) => row.questerId !== 0).length === 20
      && npcReplayRows.filter((row) => row.questProviderId !== 0).length === 1
      && npcReplayRows.every((row) => row.eventId === 0),
    'mysql-npc-replay-mismatch',
    'unexpected NPC replay rows',
  );
  const missingGroupFields = sections.NPC_MISSING_GROUP.lines[0].split('\t').map(Number);
  expectCondition(
    JSON.stringify(missingGroupFields) === JSON.stringify([107559, 2]),
    'mysql-npc-replay-mismatch',
    `unexpected NPC missing-group counts ${JSON.stringify(missingGroupFields)}`,
  );
  const mobReplayRows = sections.MOB_REPLAY_ROWS.lines.map((line) => toNumber(line, 'MOB_REPLAY_ROWS'));

  const tableStatus = parseTableStatus(sections.TABLE_STATUS);
  const tableStatusByName = Object.fromEntries(tableStatus.map((row) => [row.name, row]));
  expectCondition(
    tableStatus.length === 6
      && tableStatusByName.Event.rows === 0
      && tableStatusByName.NewQuest.rows === 0
      && tableStatusByName.NewQuestStep.rows === 0
      && tableStatusByName.Quest.rows === 5
      && tableStatusByName.QuestItem.rows === 2
      && tableStatusByName.ICharQuest.rows === 2
      && tableStatusByName.Event.dataLength === 0
      && tableStatusByName.NewQuest.dataLength === 0
      && tableStatusByName.NewQuestStep.dataLength === 0
      && tableStatusByName.Quest.dataLength === 205
      && tableStatusByName.QuestItem.dataLength === 130
      && tableStatusByName.ICharQuest.dataLength === 628,
    'mysql-table-status-mismatch',
    `unexpected TABLE STATUS ${JSON.stringify(tableStatus)}`,
  );

  const processRows = parseTsvRows(sections.PROCESSLIST, 8).map((fields) => ({
    id: toNumber(fields[0], 'PROCESSLIST.Id'),
    user: fields[1],
    host: fields[2],
    database: fields[3] === 'NULL' ? null : fields[3],
    command: fields[4],
    time: toNumber(fields[5], 'PROCESSLIST.Time'),
    state: fields[6] === 'NULL' ? null : fields[6],
    info: fields[7],
  }));
  expectCondition(
    processRows.length === 1 && processRows[0].info === 'SHOW PROCESSLIST',
    'mysql-processlist-invalid',
    `unexpected PROCESSLIST ${JSON.stringify(processRows)}`,
  );

  const databaseFiles = parseDatabaseFiles(sections.DB_FILES);
  expectCondition(
    databaseFiles.every((file) =>
      file.extension === 'myd'
        ? file.bytes === (file.remotePath.endsWith('/Event.MYD')
          || file.remotePath.endsWith('/NewQuest.MYD')
          || file.remotePath.endsWith('/NewQuestStep.MYD') ? 0 : file.bytes)
        : true),
    'mysql-db-files-invalid',
    'empty MYD expectation mismatch',
  );

  return {
    captureIdentity: {
      bytes: Buffer.byteLength(text, 'utf8'),
      lines: rawLineCount(text),
      sha256: sha256(text),
    },
    sessionTime: {
      utc: sessionUtc,
      vmLocalTime: dbVars.vmLocalTime,
      unixTimestamp: dbVars.unixTimestamp,
    },
    server: dbVars,
    counts: nwCounts,
    schemas,
    rows: {
      ICharQuest: iCharQuestRows,
      NewQuest: [],
      NewQuestStep: [],
      Event: [],
      Quest: questRows,
      QuestItem: questItemRows,
      Quester: questerRows,
      QuestMsg: questMsgRows,
    },
    questOverlap: [],
    objectCensus: {
      totalRows: 1204,
      categories: categoryRows,
      doorObjects,
      doorObjectSpawns,
      doorJoinCounts,
      joinFailCounts: objectJoinDiagnostics,
    },
    spawnGroupEventCensus,
    npcReplay: {
      rawCounts: npcCountFields,
      replayRows: npcReplayRows,
      replayDistinctMobIds: [...new Set(npcReplayRows.map((row) => row.mobId))].sort((a, b) => a - b),
      missingSpawnGroup: {
        totalRows: missingGroupFields[0],
        missingRows: missingGroupFields[1],
      },
      mobReplayRows,
    },
    tableStatus,
    processList: processRows,
    databaseFiles,
  };
}

export function verifyRawCaptures(captureDirectory = DEFAULT_OUTPUT_DIRECTORY) {
  const files = {};
  const rawTexts = {};
  for (const pins of RAW_CAPTURE_PINS) {
    const absolutePath = path.join(captureDirectory, pins.name);
    let stat;
    try {
      stat = fs.lstatSync(absolutePath);
    } catch (error) {
      throw new E177Error('raw-capture-missing', `${pins.name}: ${error.code ?? String(error)}`);
    }
    expectCondition(
      stat.isFile() && !stat.isSymbolicLink(),
      'raw-capture-not-regular-file',
      pins.name,
    );
    const buffer = fs.readFileSync(absolutePath);
    const digest = sha256(buffer);
    const text = buffer.toString('utf8');
    expectCondition(
      buffer.length === pins.bytes && digest === pins.sha256 && rawLineCount(text) === pins.lines,
      'raw-capture-pin-mismatch',
      `${pins.name}: expected ${pins.bytes}/${pins.lines}/${pins.sha256}, got ${buffer.length}/${rawLineCount(text)}/${digest}`,
    );
    files[pins.name] = {
      name: pins.name,
      role: pins.role,
      bytes: buffer.length,
      lines: pins.lines,
      sha256: digest,
      matched: true,
    };
    rawTexts[pins.name] = text;
  }
  const ssh = parseSshCapture(rawTexts['ssh-live-runtime-capture.txt']);
  const mysql = parseMysqlCapture(rawTexts['mysql-qst-event-door-capture.tsv']);
  expectCondition(
    ssh.captureIdentity.sha256 === RAW_CAPTURE_PINS[0].sha256
      && mysql.captureIdentity.sha256 === RAW_CAPTURE_PINS[1].sha256,
    'raw-capture-pin-mismatch',
    'parsed capture identity mismatch',
  );
  return { files, rawTexts, ssh, mysql };
}

export const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E177-REQ-01',
    domain: 'camera-d3d',
    requirement: 'Preserve Z -> Y -> X grouping, final comparator and tail-to-head replay; keep sorter+0x34 and transparent leaf membership open until a client trace proves them.',
    originalLocations: Object.freeze([
      'gayax.bin 0x005ccac0 sorter ctor',
      'gayax.bin 0x005ccba0 sorter_sort',
      'gayax.bin 0x005cd080 final_group_sort',
      'gayax.bin 0x005cd110 final_comparator',
    ]),
    acceptance: Object.freeze([
      'Mode 1 clear and mode 2 bind/vcall+0x2c/traverse/vcall+0x30/restore trace.',
      'Transparent leaf membership and every sorter+0x34 writer/read captured.',
    ]),
  }),
  Object.freeze({
    id: 'E177-REQ-02',
    domain: 'camera-d3d',
    requirement: 'Keep raw ordinals 0x89/0x91/0x93/0x94 and 0x97 numeric with namedEnumAlias=null; require authoritative D3D8 ABI plus live setter/GPU trace before naming or pixel claims.',
    originalLocations: Object.freeze([
      'gayax.bin 0x00613f70 numeric dispatch',
      'gayax.bin 0x00608504/60857c/608a27/608eea raw 0x97 writes',
      'gayax.bin 0x0060850c/608584/608a2f/608ef2 +0xc8 calls',
    ]),
    acceptance: Object.freeze([
      'Authoritative header ABI for each raw ordinal.',
      'Isolated GPU capture recording adapter, caps, setter sequence, draw order and pixels.',
    ]),
  }),
  Object.freeze({
    id: 'E177-REQ-03',
    domain: 'door-event',
    requirement: 'Implement 0x8002 as a 12-byte frame with prefix 0xb38c, length 8, source at +8, target at +10 and conditional unresolved field +6; preserve all four static caller sites.',
    originalLocations: Object.freeze([
      'gayax.bin 0x004502c0 producer',
      'gayax.bin 0x00450301 opcode builder',
      'callers 0x0047c7b7/0x00480da1/0x00480dcc/0x00482632',
    ]),
    acceptance: Object.freeze([
      'Live actor/input trace binds caller, 12 frame bytes and switch-case outcome.',
      'Capture [this+0x14]==0 null-context path and server tolerance of field +6.',
    ]),
  }),
  Object.freeze({
    id: 'E177-REQ-04',
    domain: 'door-event',
    requirement: 'Keep category-11 door transitions 0x100->0x200 with timestamp and strict >9s reset; do not add another 0x200 writer or make category 11 attackable.',
    originalLocations: Object.freeze([
      'zoned 0x0806aea8 DoUpChangeTarget',
      'zoned 0x080f9f88 change_object_status_announce',
      'zoned 0x080620f8 tick_object_door_manage',
      'zoned 0x080bae60 is_attackable_object',
    ]),
    acceptance: Object.freeze([
      'Captured source/target spawn lookup, raw type 0x10 branch, category-11 state changes and timer boundary.',
      'Runtime proof for category 11 exclusion and category 12 world short-circuit.',
    ]),
  }),
  Object.freeze({
    id: 'E177-REQ-05',
    domain: 'door-event',
    requirement: 'Treat live Event rows and SpawnGroup EventID as empty; do not fabricate Event execution or infer runtime fallback from static data.',
    originalLocations: Object.freeze([
      '/var/lib/mysql/NewWorld/Event.*',
      '/var/lib/mysql/NewWorld/SpawnGroup.MYD',
      'E112 type4Scatter and objectJoin contracts',
    ]),
    acceptance: Object.freeze([
      'Authoritative non-empty Event corpus and captured trigger timeline.',
      'Runtime traces for unresolved type4 rows, non-modern records and failed joins.',
    ]),
  }),
  Object.freeze({
    id: 'E177-REQ-06',
    domain: 'quest-db',
    requirement: 'Treat the deployed 17-column ICharQuest schema as authoritative live input while retaining canonical 8-column drift as an explicit migration boundary.',
    originalLocations: Object.freeze([
      '/var/lib/mysql/CharDev/ICharQuest.*',
      'gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql',
    ]),
    acceptance: Object.freeze([
      'Isolated deployed-schema replica executes read/save round-trip and all twelve slot transitions.',
      'Migration history and canonical-to-deployed mapping are proven by captured artifacts.',
    ]),
  }),
  Object.freeze({
    id: 'E177-REQ-07',
    domain: 'quest-db',
    requirement: 'Keep all 22 QST steps at QuestStepID=null and rowsToWrite=[] until compilequest.c/qsttool or an authoritative step-ID formula is recovered.',
    originalLocations: Object.freeze([
      'server/home/game/newworld/zoned/compilequest.make',
      'server/home/game/newworld/zoned/qst_files/*.qst',
      'server/home/game/newworld/zoned/qst_files/qsttool_manual.txt',
    ]),
    acceptance: Object.freeze([
      'Authoritative QuestStepID mapping and one-to-one NewQuest/NewQuestStep row ledger.',
      'Captured compile/write behavior without mutating the frozen live database.',
    ]),
  }),
  Object.freeze({
    id: 'E177-REQ-08',
    domain: 'quest-db',
    requirement: 'Require isolated database read/write and failure-injection replay for save, reward idempotence, rollback, slot bounds and ignored producer failures.',
    originalLocations: Object.freeze([
      'quest engine functions pinned by E114/E149',
      '/var/lib/mysql/CharDev/ICharQuest and NewWorld quest tables',
    ]),
    acceptance: Object.freeze([
      'Hashed before/after database diffs for success and failure injection.',
      'Round-trip of all twelve deployed slots and canonical drift reconciliation.',
    ]),
  }),
  Object.freeze({
    id: 'E177-REQ-09',
    domain: 'runtime-web',
    requirement: 'Keep Web state and pixel parity fail-closed until client, server, GPU and isolated database gates produce one replayable input sequence.',
    originalLocations: Object.freeze([
      'E156 residual-execution-matrix',
      'E149 consumable-matrix rows E149-C01..C10',
    ]),
    acceptance: Object.freeze([
      'Same captured input produces client/server/DB snapshots and Web state/pixel diffs.',
      'No static-only or synthetic replay substitutes for runtime parity evidence.',
    ]),
  }),
]);

export const GATE_DEFINITIONS = Object.freeze([
  Object.freeze({
    id: 'E177-G01',
    gate: 'readonly-ssh-access',
    status: 'closed',
    blockedCode: null,
    requirement: 'Read-only SSH capture reaches the frozen VM and returns exit 0 host identity.',
  }),
  Object.freeze({
    id: 'E177-G02',
    gate: 'deployed-db-readonly-schema-and-rows',
    status: 'closed',
    blockedCode: null,
    requirement: 'A frozen read-only MySQL capture returns deployed schema, table counts and selected rows.',
  }),
  Object.freeze({
    id: 'E177-G03',
    gate: 'original-binary-and-qst-identity',
    status: 'closed',
    blockedCode: null,
    requirement: 'Client, server binaries, compile recipe and QST corpus match pinned local identities and remote SHA-1 values.',
  }),
  Object.freeze({
    id: 'E177-G04',
    gate: 'authoritative-qst-compiler-and-step-mapping',
    status: 'blocked',
    blockedCode: 'RUNTIME-QST-COMPILER-MISSING',
    requirement: 'Recover compilequest.c/qsttool or an authoritative QuestStepID mapping.',
  }),
  Object.freeze({
    id: 'E177-G05',
    gate: 'client-instrumentation-and-capture',
    status: 'blocked',
    blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    requirement: 'Capture original client camera, sorter, D3D, door, Event and QST UI execution.',
  }),
  Object.freeze({
    id: 'E177-G06',
    gate: 'server-actor-door-event-trace',
    status: 'blocked',
    blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    requirement: 'Capture a live actor/input path through DoUpChangeTarget, category-11 state changes and Event execution.',
  }),
  Object.freeze({
    id: 'E177-G07',
    gate: 'gpu-adapter-and-pixel-capture',
    status: 'blocked',
    blockedCode: 'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
    requirement: 'Capture authoritative D3D8 ABI/device dispatch, draw order and pixels.',
  }),
  Object.freeze({
    id: 'E177-G08',
    gate: 'isolated-db-read-write-failure-injection',
    status: 'blocked',
    blockedCode: 'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
    requirement: 'Execute read/save, twelve-slot round-trip, migration and failure-injection cases on an isolated deployed-schema replica.',
  }),
  Object.freeze({
    id: 'E177-G09',
    gate: 'valid-event-world-and-quest-corpus',
    status: 'blocked',
    blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    requirement: 'Provide non-empty Event/quest fixtures plus unresolved type4 and failed-join runtime cases.',
  }),
  Object.freeze({
    id: 'E177-G10',
    gate: 'web-state-and-pixel-parity',
    status: 'blocked',
    blockedCode: 'RUNTIME-WEB-PARITY-UNAVAILABLE',
    requirement: 'Only after runtime gates close may Web claim state or pixel parity.',
  }),
  Object.freeze({
    id: 'E177-G11',
    gate: 'cross-process-client-server-capture',
    status: 'blocked',
    blockedCode: 'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
    requirement: 'Capture one synchronized client/server frame, protocol exchange and process timeline.',
  }),
]);

function scanFilesRecursively(rootDirectory, relativeDirectory = '') {
  const absoluteDirectory = path.join(rootDirectory, relativeDirectory);
  const entries = fs.readdirSync(absoluteDirectory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relativePath = relativeDirectory
      ? `${relativeDirectory}/${entry.name}`
      : entry.name;
    if (entry.isDirectory()) {
      files.push(...scanFilesRecursively(rootDirectory, relativePath));
    } else if (entry.isFile()) {
      files.push(relativePath);
    }
  }
  return files.sort();
}

function parseManualByteLimits(text) {
  const extract = (label) => {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    const match = text.match(new RegExp(`${escaped}\\s*:\\s*(\\d+)\\s+bytes`, 'iu'));
    expectCondition(match, 'qst-manual-invalid', `missing byte limit for ${label}`);
    return Number(match[1]);
  };
  return {
    title: extract('quest title'),
    description: extract('quest description1,2'),
    stepDescription: extract('queststep description'),
    question: extract('queststep question'),
    answer: extract('queststep answer'),
  };
}

export function buildStaticOriginalPosition({
  upstream,
  client,
  serverFiles,
  serverHome,
}) {
  const clientParsed = parsePe32(client.buffer);
  const textStartVa = clientParsed.imageBase + clientParsed.text.virtualAddress;
  const clientCameraSpans = {
    sorterCtor: requireSpanIdentity(client.buffer, clientParsed, 'pe', {
      id: 'client.sorterCtor',
      address: 0x005ccac0,
      bytes: 58,
      sha256: '8d2c50439ced4e102102ac43cd266dc74716ae441a328ee1ef8b579690be9cf8',
    }),
    sorterSort: requireSpanIdentity(client.buffer, clientParsed, 'pe', {
      id: 'client.sorterSort',
      address: 0x005ccba0,
      bytes: 510,
      sha256: '3c1a25f6b6bb228c8e09cde2d0c2fcb6682ebc2e92568cbe979e47db0cc0e06c',
    }),
    finalComparator: requireSpanIdentity(client.buffer, clientParsed, 'pe', {
      id: 'client.finalComparator',
      address: 0x005cd110,
      bytes: 327,
      sha256: '09dd70bfb0563d07f4809bc9034155ea02532ce09d96b3d318426f46b4baa3c0',
    }),
    lightingMaterial: requireSpanIdentity(client.buffer, clientParsed, 'pe', {
      id: 'client.lightingMaterial',
      address: 0x00613f70,
      bytes: 677,
      sha256: '6af58c17fd7857670bd23035c45fcccbb6bdd6d4ecbe9fbf1f543b6d412ccbb0',
    }),
  };
  const clientCameraAnchors = [
    anchor(client.buffer, clientParsed, 'pe', 0x005a9e39, '33ff8d4e1057', 'base ctor passes zero sorter binding'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccacc, '894604', 'sorter ctor stores this+0x04'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccacf, '7403ff4004', 'sorter ctor refcounts nonzero binding'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccaf0, '885e34', 'sorter ctor zero-initializes +0x34'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccc47, '8a46348b4d08894c241c8b550c84c0895424207408c744242000000000', 'sorter sort reads +0x34 and clears projection bound argument'),
    anchor(client.buffer, clientParsed, 'pe', 0x005cd087, '8b4e048b4608', 'final group sort reads sorter+0x04'),
    anchor(client.buffer, clientParsed, 'pe', 0x005cd08d, '81c184000000', 'final group sort adds camera vector +0x84'),
    anchor(client.buffer, clientParsed, 'pe', 0x005cd0b8, '51', 'final group sort pushes camera-vector pointer'),
    anchor(client.buffer, clientParsed, 'pe', 0x005cd1ed, 'd900d8e2d95c2410', 'final comparator reads three camera-vector floats'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccc35, 'c6472000', 'record byte flag +0x20 initialized to zero'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccc24, '6a28', 'sorter record allocation is 40 bytes'),
  ];
  const clientCameraCalls = [
    requireCallAnchor(client.buffer, clientParsed, 'pe', 0x005a9e3f, 0x005ccac0, 'accumulator base ctor constructs embedded sorter'),
    requireCallAnchor(client.buffer, clientParsed, 'pe', 0x005ccc74, 0x005a7be0, 'sorter_sort calls project_aabb'),
    requireCallAnchor(client.buffer, clientParsed, 'pe', 0x005cd0c7, 0x005cd110, 'final group sort calls size-2 comparator'),
    requireCallAnchor(client.buffer, clientParsed, 'pe', 0x005cd0f9, 0x005d83b0, 'final group sort calls library sorter'),
  ];
  const clientSortOrderAnchors = [
    anchor(client.buffer, clientParsed, 'pe', 0x005cccc3, '6840d05c00', 'Z comparator address'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccd11, '6800d05c00', 'Y comparator address'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccd5f, '68c0cf5c00', 'X comparator address'),
    requireCallAnchor(client.buffer, clientParsed, 'pe', 0x005cccee, 0x005ccf30, 'Z overlap grouping'),
    requireCallAnchor(client.buffer, clientParsed, 'pe', 0x005ccd3c, 0x005ccea0, 'Y overlap grouping'),
    requireCallAnchor(client.buffer, clientParsed, 'pe', 0x005ccd8a, 0x005cce10, 'X overlap grouping'),
    requireCallAnchor(client.buffer, clientParsed, 'pe', 0x005ccd91, 0x005cd080, 'final group sort dispatch'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccda0, '8b4108894118c3', 'sorter reset copies count to reverse cursor'),
    anchor(client.buffer, clientParsed, 'pe', 0x005ccdb0, '8b411885c0740d488941188b49108b1481', 'sorter next decrements reverse cursor'),
  ];
  const cameraStringCounts = {
    ZEnable: countAscii(client.buffer, 'ZEnable'),
    ZFunc: countAscii(client.buffer, 'ZFunc'),
    AlphaBlendEnable: countAscii(client.buffer, 'AlphaBlendEnable'),
    AlphaTestEnable: countAscii(client.buffer, 'AlphaTestEnable'),
    SrcBlend: countAscii(client.buffer, 'SrcBlend'),
    DestBlend: countAscii(client.buffer, 'DestBlend'),
  };
  const lightingOrdinalSites = {
    '0x89': countHexPatternInSpan(client.buffer, clientParsed, 'pe', 0x00613f70, 677, '6889000000'),
    '0x91': countHexPatternInSpan(client.buffer, clientParsed, 'pe', 0x00613f70, 677, '6891000000'),
    '0x93': countHexPatternInSpan(client.buffer, clientParsed, 'pe', 0x00613f70, 677, '6893000000'),
    '0x94': countHexPatternInSpan(client.buffer, clientParsed, 'pe', 0x00613f70, 677, '6894000000'),
  };
  const numericVcallSpecs = [
    [0x00613fbe, 'ff91c8000000'],
    [0x0061401c, 'ff92c8000000'],
    [0x00614068, 'ff91c8000000'],
    [0x00614097, 'ff92c8000000'],
    [0x006140ca, 'ff91c8000000'],
    [0x006140fe, 'ff92c8000000'],
    [0x0061412a, 'ff91c8000000'],
    [0x0061415e, 'ff92c8000000'],
    [0x00614181, 'ff91c8000000'],
    [0x006141a4, 'ff92c8000000'],
  ];
  const numericVcallAnchors = numericVcallSpecs.map(([va, bytes], index) =>
    anchor(
      client.buffer,
      clientParsed,
      'pe',
      va,
      bytes,
      `numeric dispatch target +0xc8 call ${index + 1}`,
    ),
  );
  const raw97WriteSpecs = [
    [0x00608504, 'drain-object'],
    [0x0060857c, 'drain-default'],
    [0x00608a27, 'single'],
    [0x00608eea, 'multi-submesh'],
  ];
  const raw97WriteAnchors = raw97WriteSpecs.map(([va, pathName]) =>
    anchor(
      client.buffer,
      clientParsed,
      'pe',
      va,
      '6897000000',
      `raw 0x97 push in ${pathName} path`,
    ),
  );
  const raw97CallSpecs = [
    [0x0060850c, 'ff90c8000000', 'drain-object'],
    [0x00608584, 'ff90c8000000', 'drain-default'],
    [0x00608a2f, 'ff92c8000000', 'single'],
    [0x00608ef2, 'ff90c8000000', 'multi-submesh'],
  ];
  const raw97CallAnchors = raw97CallSpecs.map(([va, bytes, pathName]) =>
    anchor(
      client.buffer,
      clientParsed,
      'pe',
      va,
      bytes,
      `raw 0x97 target +0xc8 call in ${pathName} path`,
    ),
  );

  const clientProducerSpan = requireSpanIdentity(client.buffer, clientParsed, 'pe', {
    id: 'client.doorProducer',
    address: 0x004502c0,
    bytes: 113,
    sha256: '052305063f8757fccbf3cedc1297c45c8f19b851c47f112e968d29d6d61f808a',
  });
  const clientDoorAnchors = [
    anchor(client.buffer, clientParsed, 'pe', 0x004502c6, '837e34647e5e', 'producer guard this+0x34 > 100'),
    anchor(client.buffer, clientParsed, 'pe', 0x004502cc, '8b4614', 'producer reads optional context +0x14'),
    anchor(client.buffer, clientParsed, 'pe', 0x004502cf, '85c0', 'producer tests optional context'),
    anchor(client.buffer, clientParsed, 'pe', 0x004502d1, '66c74424048cb3', 'producer writes prefix 0xb38c'),
    anchor(client.buffer, clientParsed, 'pe', 0x004502d8, '7415', 'producer skips optional field when context is null'),
    anchor(client.buffer, clientParsed, 'pe', 0x004502ea, '668944240a', 'producer stores optional field +6'),
    anchor(client.buffer, clientParsed, 'pe', 0x004502ef, '8b86e4000000', 'producer loads source-spawn pointer'),
    anchor(client.buffer, clientParsed, 'pe', 0x004502f5, '668b542414', 'producer loads caller-supplied target'),
    anchor(client.buffer, clientParsed, 'pe', 0x004502fa, '66c74424060800', 'producer writes length 8'),
    anchor(client.buffer, clientParsed, 'pe', 0x00450301, '66c74424080280', 'unique 0x8002 builder instruction'),
    anchor(client.buffer, clientParsed, 'pe', 0x00450308, '668b08', 'producer reads source spawn u16'),
    anchor(client.buffer, clientParsed, 'pe', 0x0045030e, '66894c240c', 'producer stores source at +8'),
    anchor(client.buffer, clientParsed, 'pe', 0x00450313, '668954240e', 'producer stores target at +10'),
    anchor(client.buffer, clientParsed, 'pe', 0x00450318, '8b88b0370000', 'producer loads sender vtable'),
    anchor(client.buffer, clientParsed, 'pe', 0x00450320, '6a0c8d44240850ff5204', 'producer invokes 12-byte send'),
  ];
  const doorBuilderHits = findPatternInText(
    client.buffer,
    clientParsed,
    'pe',
    Buffer.from('66c74424080280', 'hex'),
  );
  const doorOpcodeU16Hits = findPatternInText(
    client.buffer,
    clientParsed,
    'pe',
    Buffer.from('0280', 'hex'),
  );
  const doorOpcodeU32LeHits = findPatternInText(
    client.buffer,
    clientParsed,
    'pe',
    Buffer.from('02800000', 'hex'),
  );
  const clientProducerCallers = findDirectCallers(
    client.buffer,
    clientParsed,
    'pe',
    0x004502c0,
  ).sort((left, right) => Number.parseInt(left.site, 16) - Number.parseInt(right.site, 16));

  const zoned = serverFiles.zoned;
  const zonedParsed = parseElf32(zoned.buffer);
  const zonedSymbols = parseElfSymbols(zoned.buffer, zonedParsed);
  const doorFunctionSpecs = [
    {
      id: 'interpret_single',
      symbol: 'interpret_single',
      address: 0x08068820,
      bytes: 9544,
      sha256: '25d6e7bc02cb7a855fa7511e8b914d71239b462057404c7e93bec75e93e60198',
    },
    {
      id: 'DoUpChangeTarget',
      symbol: 'DoUpChangeTarget',
      address: 0x0806aea8,
      bytes: 811,
      sha256: '06ab0f40bc330429f1541d5ef76eb1a38f4a1f6e8e4dd2ed35a463ce65e11142',
    },
    {
      id: 'change_object_status_announce',
      symbol: 'change_object_status_announce',
      address: 0x080f9f88,
      bytes: 175,
      sha256: '3d63460a22030529bc3dce455c720a940f15652bf0131cbaf44205b3bf8a93fa',
    },
    {
      id: 'tick_object_door_manage',
      symbol: 'tick_object_door_manage',
      address: 0x080620f8,
      bytes: 446,
      sha256: '1fb98295ab0e812f7f4b5979d7be661fbf63be553076cfa2d90fcbc4118478f9',
    },
    {
      id: 'is_attackable_object',
      symbol: 'is_attackable_object',
      address: 0x080bae60,
      bytes: 243,
      sha256: 'be2c98d2065b0d3c21e014a9f03de9c80d7e4a6d96d8845c6022585504899e9c',
    },
  ];
  const doorFunctions = Object.fromEntries(
    doorFunctionSpecs.map((spec) => {
      const symbol = zonedSymbols.get(spec.symbol);
      expectCondition(
        symbol
          && symbol.value === spec.address
          && symbol.bytes === spec.bytes
          && symbol.binding === 1
          && symbol.type === 2
          && symbol.sectionIndex === 12,
        'elf-symbol-mismatch',
        `${spec.symbol}: unexpected symtab entry ${JSON.stringify(symbol)}`,
      );
      const span = requireSpanIdentity(zoned.buffer, zonedParsed, 'elf', spec);
      return [
        spec.id,
        {
          symbol: spec.symbol,
          ...span,
          symbolBinding: symbol.binding,
          symbolType: symbol.type,
          symbolSectionIndex: symbol.sectionIndex,
        },
      ];
    }),
  );
  const doorAnchors = [
    anchor(zoned.buffer, zonedParsed, 'elf', 0x0806af07, '8b80700100002500020000', 'DoUpChangeTarget reads state170 mask 0x200'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x0806b027, '8b45f0668b400425feff00006683f810750e', 'DoUpChangeTarget target raw type guard 0x10'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080f9fd2, '668378060b', 'change status requires category 11'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080f9fdc, '81b87001000000010000', 'change status compares state 0x100'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080f9feb, 'c7807001000000020000', 'sole static write 0x200'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080fa004, '89422c', 'change status stores timestamp'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080fa00f, 'c7807001000000010000', 'change status alternate write 0x100'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x0806211b, '8078160b', 'tick door manager checks category 11'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x08062143, '81b87001000000020000', 'tick door manager compares state 0x200'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x08062153, '8b45fc8b502c8b450829d0', 'tick door manager computes elapsed timestamp'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x0806215e, '83f8090f8e3f010000', 'tick door manager strict elapsed >9 seconds'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x0806216a, 'c7807001000000010000', 'tick door manager writes state 0x100'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080bae8b, '6683780601', 'attackable category 1'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080bae95, '6683780605', 'attackable category 5'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080bae9f, '6683780606', 'attackable category 6'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080baea9, '668378060a', 'attackable category 10'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080baeb3, '668378060c', 'attackable category 12 first branch'),
    anchor(zoned.buffer, zonedParsed, 'elf', 0x080baed7, '668378060c', 'attackable category 12 second branch'),
  ];
  const doorCallEdges = [
    requireCallAnchor(zoned.buffer, zonedParsed, 'elf', 0x08069971, 0x0806aea8, 'interpret_single dispatches DoUpChangeTarget'),
    requireCallAnchor(zoned.buffer, zonedParsed, 'elf', 0x0806b03f, 0x080f9f88, 'DoUpChangeTarget calls change_object_status_announce'),
    requireCallAnchor(zoned.buffer, zonedParsed, 'elf', 0x080f9fc7, 0x08049dc0, 'change status marks spawn dirty'),
    requireCallAnchor(zoned.buffer, zonedParsed, 'elf', 0x080fa01f, 0x080b4660, 'change status performs hint sync 1'),
    requireCallAnchor(zoned.buffer, zonedParsed, 'elf', 0x080fa02d, 0x080b5680, 'change status performs hint sync 2'),
    requireCallAnchor(zoned.buffer, zonedParsed, 'elf', 0x0806217a, 0x080b4660, 'tick door performs hint sync 1'),
    requireCallAnchor(zoned.buffer, zonedParsed, 'elf', 0x08062188, 0x080b5680, 'tick door performs hint sync 2'),
  ];
  const state200WriteSites = findPatternInText(
    zoned.buffer,
    zonedParsed,
    'elf',
    Buffer.from('c7807001000000020000', 'hex'),
  );
  const state100WriteSites = findPatternInText(
    zoned.buffer,
    zonedParsed,
    'elf',
    Buffer.from('c7807001000000010000', 'hex'),
  );

  const qstEntries = [
    ['qst100', 100],
    ['qst124', 124],
    ['qst125', 125],
  ].map(([id, questId]) => {
    const entry = serverFiles[id];
    const parsed = parseQst(entry.buffer.toString('latin1'), path.basename(entry.logicalPath));
    expectCondition(
      parsed.header.questid === questId,
      'qst-parse-invalid',
      `${id}: expected questid ${questId}, got ${parsed.header.questid}`,
    );
    return {
      id,
      questId,
      logicalPath: entry.logicalPath,
      bytes: entry.bytes,
      sha1: entry.sha1,
      sha256: entry.sha256,
      parsed,
    };
  });
  const manual = serverFiles.qstManual;
  const manualText = manual.buffer.toString('latin1');
  const manualTags = parseQstManualTags(manualText);
  const manualByteLimits = parseManualByteLimits(manualText);
  const laterUseTags = manualTags.filter((tag) => tag.name === 'TAG_LATERUSE1');
  const manualAnchors = [
    ['E177-M01', 'qsttool comp (quest_id) [-w]'],
    ['E177-M02', 'quest title          : 36 bytes'],
    ['E177-M03', 'quest description1,2 : 210 bytes'],
    ['E177-M04', 'queststep description: 254 bytes'],
    ['E177-M05', 'queststep question   : 254 bytes'],
    ['E177-M06', 'queststep answer     : 63 bytes'],
  ].map(([id, phrase]) => {
    expectCondition(
      manualText.includes(phrase),
      'qst-manual-invalid',
      `${id}: missing phrase ${phrase}`,
    );
    return { id, phrase, present: true };
  });
  const staticQstFiles = scanFilesRecursively(serverHome).filter(
    (entry) => /qsttool|compilequest|\.qst$/iu.test(entry),
  );
  expectCondition(
    JSON.stringify(staticQstFiles)
      === JSON.stringify([
        'game/newworld/zoned/compilequest.make',
        'game/newworld/zoned/qst_files/100.providing_stone_head.qst',
        'game/newworld/zoned/qst_files/124.ita_errand.qst',
        'game/newworld/zoned/qst_files/125.mito_training.qst',
        'game/newworld/zoned/qst_files/qsttool_manual.txt',
      ]),
    'qst-compiler-search-mismatch',
    `unexpected local qst/compiler search ${JSON.stringify(staticQstFiles)}`,
  );
  const canonicalICharQuestColumns = parseCanonicalICharQuestColumns(upstream.charDevSql);

  const clientSections = clientParsed.sections.map((section) => ({
    name: section.name,
    virtualSize: section.virtualSize,
    virtualAddress: `0x${hex(section.virtualAddress)}`,
    rawSize: section.rawSize,
    rawOffset: `0x${hex(section.rawOffset)}`,
  }));
  const zonedText = zonedParsed.text;
  const zonedSections = zonedParsed.sections
    .filter((section) => section.name && section.type !== 0)
    .map((section) => ({
      name: section.name,
      type: section.type,
      virtualAddress: `0x${hex(section.virtualAddress)}`,
      rawOffset: `0x${hex(section.rawOffset)}`,
      size: section.size,
    }));
  const allSteps = qstEntries.flatMap((entry) => entry.parsed.steps);
  const inputClasses = [...new Set(allSteps.map((step) => step.inputTypeAlias))].sort();

  return {
    originalLocations: {
      clientBinary: {
        logicalPath: CLIENT_BINARY_PIN.logicalPath,
        bytes: client.bytes,
        sha1: client.sha1,
        sha256: client.sha256,
        format: 'PE32-i386',
        imageBase: `0x${hex(clientParsed.imageBase)}`,
        sectionCount: clientParsed.sectionCount,
        sections: clientSections,
        text: {
          virtualAddress: `0x${hex(textStartVa)}`,
          rawOffset: `0x${hex(clientParsed.text.rawOffset)}`,
          rawSize: clientParsed.text.rawSize,
        },
      },
      serverBinaries: SERVER_FILE_PINS.map((pin) => {
        const observed = serverFiles[pin.id];
        return {
          id: pin.id,
          logicalPath: observed.logicalPath,
          remotePath: pin.remotePath,
          bytes: observed.bytes,
          sha1: observed.sha1,
          sha256: observed.sha256,
          matched: true,
        };
      }),
      zonedElf: {
        format: 'ELF32-EM_386',
        machine: zonedParsed.machine,
        sectionCount: zonedParsed.sectionCount,
        text: {
          virtualAddress: `0x${hex(zonedText.virtualAddress)}`,
          rawOffset: `0x${hex(zonedText.rawOffset)}`,
          size: zonedText.size,
        },
        nonEmptySections: zonedSections,
        symbolCount: zonedSymbols.size,
      },
    },
    cameraD3d: {
      evidenceGrade: {
        bytesAndControlFlow: 'A',
        semanticNames: 'B-or-null',
        liveOcclusionAndGpu: 'C-open',
      },
      functions: clientCameraSpans,
      anchors: {
        accumulatorAndSorter: clientCameraAnchors,
        calls: clientCameraCalls,
        sortOrder: clientSortOrderAnchors,
      },
      sorterContract: {
        recordBytes: 40,
        constructorFlag34Zero: true,
        factoryBindingArgument: 0,
        sortOrder: ['Z', 'Y', 'X', 'final-comparator'],
        replayOrder: 'tail-to-head',
        liveFlag34Writers: 'open',
        liveCameraBinding: 'open',
        transparentOcclusionMembership: 'open',
      },
      numericD3dContract: {
        numericOnly: true,
        namedEnumAlias: null,
        lightingOrdinalPushSites: lightingOrdinalSites,
        numericVcallSites: numericVcallAnchors,
        raw97: {
          state: 151,
          shadowField: 'stateOwner+0x6a4',
          queuePathWriteSites: raw97WriteAnchors,
          queuePathCallSites: raw97CallAnchors,
          wholeTextPushPatternOccurrences: findPatternInText(
            client.buffer,
            clientParsed,
            'pe',
            Buffer.from('6897000000', 'hex'),
          ).length,
        },
        canonicalStateStringCounts: cameraStringCounts,
        boundaryStringCounts: {
          'D3D8.DLL': countAscii(client.buffer, 'D3D8.DLL'),
          Direct3DCreate8: countAscii(client.buffer, 'Direct3DCreate8'),
        },
        liveDeviceStateAndPixels: 'open',
      },
    },
    doorEvent: {
      evidenceGrade: {
        bytesAndControlFlow: 'A',
        semanticNames: 'B',
        liveActorAndEvent: 'C-open',
      },
      clientDoorRequest: {
        producer: clientProducerSpan,
        anchors: clientDoorAnchors,
        frameBytes: 12,
        opcode: '0x8002',
        builderInstructionSites: doorBuilderHits,
        opcodeU16TextHitCount: doorOpcodeU16Hits.length,
        opcodeU32LeTextHitCount: doorOpcodeU32LeHits.length,
        directCallers: clientProducerCallers,
        optionalFieldOffset: 6,
        optionalFieldStatus: 'unresolved-uninitialized-when-context14-null',
      },
      serverDoorState: {
        functions: doorFunctions,
        anchors: doorAnchors,
        callEdges: doorCallEdges,
        state200WriteSites,
        state100WriteSites,
        stateMachine: {
          initialState: '0x100',
          activatedState: '0x200',
          resetState: '0x100',
          resetCondition: 'elapsed > 9 seconds',
          attackableCategories: [1, 5, 6, 10, 12],
          category11Attackable: false,
        },
      },
      eventBoundary: {
        liveEventExecution: 'open',
        validEventCorpusRequired: true,
        staticType4Modern: {
          rawTotal: 1083,
          mapped: 1075,
          unresolved: 8,
          outOfBounds: 0,
          unresolvedZone: 199,
          unresolvedSourceZone: 100,
          unresolvedRecordIndexes: [7, 8, 9, 10, 11, 12, 13, 14],
          unresolvedIds: [107, 106, 105, 104, 103, 102, 101, 100],
        },
        staticType4NonModern: {
          count: 64,
          sourceZones: { 120: 17, 121: 24, 221: 13, 321: 10 },
        },
        staticSpecials: {
          records: 100,
          langTokens: 22,
          lnagTokens: 1,
          missingTokens: 77,
        },
      },
    },
    qstCompiler: {
      evidenceGrade: {
        fileIdentity: 'A',
        normalizedInputParse: 'A',
        realStepIdMapping: 'blocked',
      },
      qstFiles: qstEntries,
      summary: {
        questIds: qstEntries.map((entry) => entry.questId),
        stepCount: allSteps.length,
        inputClasses,
        rawItemAliasSteps: allSteps.filter((step) => step.inputTypeRaw === 'item').length,
        flagCensus: {
          uselast: allSteps.filter((step) => step.flags.uselast).length,
          cancel: allSteps.filter((step) => step.flags.cancel).length,
          done: allSteps.filter((step) => step.flags.done).length,
        },
        questStepId: null,
        rowsToWrite: [],
        databaseMutation: false,
        runtimeEvaluation: 'not-executed',
      },
      manual: {
        logicalPath: manual.logicalPath,
        bytes: manual.bytes,
        sha1: manual.sha1,
        sha256: manual.sha256,
        tagCount: manualTags.length,
        tags: manualTags,
        duplicateLaterUseTags: laterUseTags.map((tag) => tag.name),
        byteLimits: manualByteLimits,
        anchors: manualAnchors,
      },
      compileMake: {
        logicalPath: serverFiles.compilequestMake.logicalPath,
        bytes: serverFiles.compilequestMake.bytes,
        sha1: serverFiles.compilequestMake.sha1,
        sha256: serverFiles.compilequestMake.sha256,
        command: serverFiles.compilequestMake.buffer.toString('latin1').trim(),
      },
      compilerInventory: {
        searchedPaths: staticQstFiles.map((entry) => `server/home/${entry}`),
        compileQuestSourcePresent: false,
        qstToolBinaryPresent: false,
        realQuestStepIdMappingAvailable: false,
      },
      canonicalICharQuestSchema: {
        columnCount: canonicalICharQuestColumns.length,
        columns: canonicalICharQuestColumns,
        deployedColumnCount: 17,
      },
    },
    implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
  };
}

function artifactBase(schemaName, artifactName) {
  return {
    schema: OUTPUT_SCHEMAS[schemaName],
    schemaVersion: SCHEMA_VERSION,
    artifact: artifactName,
    evidenceId: ROUND.evidenceId,
    parentEvidenceId: ROUND.parentEvidenceId,
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    generatedAt: GENERATED_AT,
  };
}

export function buildStaticOriginalPositionDocument({
  upstream,
  client,
  serverFiles,
  serverHome,
}) {
  const position = buildStaticOriginalPosition({
    upstream,
    client,
    serverFiles,
    serverHome,
  });
  return {
    ...artifactBase('static-original-position.json', 'static-original-position'),
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: {
      bytesAndIdentity: 'A',
      staticControlFlow: 'A',
      semanticLabels: 'B-or-null',
      runtime: 'C/D-open',
    },
    purpose: 'Freeze original client/server/QST locations, numeric contracts and implementation requirements before consuming live read-only captures.',
    readonlyBoundary: READONLY_BOUNDARY,
    inputPins: verifyPinnedFiles(UPSTREAM_PINS),
    originalFilePins: {
      client: {
        bytes: client.bytes,
        sha1: client.sha1,
        sha256: client.sha256,
        matched: client.matched,
      },
      serverFiles: SERVER_FILE_PINS.map((pin) => ({
        id: pin.id,
        logicalPath: `server/home/${pin.relativePath}`,
        bytes: pin.bytes,
        sha1: pin.sha1,
        sha256: pin.sha256,
        matched: true,
      })),
    },
    ...position,
    explicitNonClaims: [
      'No live client, server actor, GPU, pixel or Web parity execution is claimed.',
      'No named D3D8 enum alias is assigned to raw 0x89/0x91/0x93/0x94/0x97 ordinals.',
      'No real QuestStepID or Quest database row is derived from the QST sources.',
      'No absence of runtime indirect LinkMob calls is inferred from zero static direct references.',
    ],
  };
}

export function buildLiveSshEvidenceDocument({ raw }) {
  const capture = raw.files['ssh-live-runtime-capture.txt'];
  const ssh = raw.ssh;
  const serviceListenerPatterns = /(?:zoned|gamed|accountd|mux|mux2|netd2|gayax)/iu;
  const gameServiceListeners = ssh.network.listeners.filter((row) =>
    serviceListenerPatterns.test(row.pidProgram));
  return {
    ...artifactBase('live-ssh-evidence.json', 'live-ssh-evidence'),
    staticOnly: true,
    runtimeClaim: false,
    externalReadOnlyCaptureConsumed: true,
    purpose: 'Normalize the frozen external readonly SSH capture without contacting the VM, starting services or reading credentials.',
    readonlyBoundary: READONLY_BOUNDARY,
    rawCapture: capture,
    externalCapture: {
      performedBeforeVerifier: true,
      captureKind: 'readonly-ssh-shell',
      remoteRecordedUtc: ssh.remoteTime.utc,
      credentialsRecorded: false,
      writesPerformedByCapture: false,
      serviceStartStopPerformedByCapture: false,
    },
    host: {
      ...ssh.identity,
      identitySummary: `uid=${ssh.identity.uid}(${ssh.identity.user}) host=${ssh.identity.hostname} kernel=${ssh.identity.kernelRelease} arch=${ssh.identity.architecture}`,
    },
    baseline: {
      uptimeSeconds: ssh.remoteTime.uptimeSeconds,
      idleSeconds: ssh.remoteTime.idleSeconds,
      processes: ssh.processes,
      network: {
        ...ssh.network,
        gameServiceListeners,
        gameServiceListenerCount: gameServiceListeners.length,
      },
      remotePaths: ssh.remotePaths,
    },
    fileIdentity: {
      binaries: ssh.binaries,
      qstFiles: ssh.qstFiles,
      compileMake: ssh.compileMake,
      compilerSearch: ssh.compilerSearch,
      configSearch: ssh.configSearch,
      stringArtSort: ssh.stringArtSort,
    },
    displayAndGpu: ssh.devices,
    logObservation: ssh.logs,
    runtimeInterpretation: {
      sshReadOnlyGate: 'closed',
      mysqldAvailable: ssh.processes.mysqldFamilyLines > 0,
      gameServicesRunning: ssh.processes.gameOrDisplayProcessLines > 0,
      x11SessionObserved: ssh.devices.x11SocketDirectoryPresent,
      clientProcessObserved: false,
      gpuCaptureAvailable: false,
      historicalDoorTargetMissingHitObserved: ssh.logs.hits.length === 1,
      liveDoorStateTransitionObserved: false,
      liveEventOrQuestExecutionObserved: false,
      crossProcessCaptureAvailable: false,
    },
    explicitNonClaims: [
      'The single historical DoUpChangeTarget target-missing line is not a live door transition.',
      'The /dev/dri nodes and absence of X11 sockets do not constitute client or GPU execution evidence.',
      'Remote file identity confirms source pinning only and does not execute any binary.',
      'No credential value is present in the raw capture or normalized artifact.',
    ],
  };
}

export function buildQstDbReplayInputDocument({ raw, staticPosition }) {
  const capture = raw.files['mysql-qst-event-door-capture.tsv'];
  const mysql = raw.mysql;
  const canonical = staticPosition.qstCompiler.canonicalICharQuestSchema.columns;
  const deployed = mysql.schemas.ICharQuest.columnNames;
  const commonColumns = canonical.filter((name) => deployed.includes(name));
  const liveOnlyColumns = deployed.filter((name) => !canonical.includes(name));
  const canonicalOnlyColumns = canonical.filter((name) => !deployed.includes(name));
  const liveFileByPath = Object.fromEntries(
    mysql.databaseFiles.map((file) => [file.remotePath, file]),
  );
  const eventFiles = ['frm', 'myd', 'myi'].flatMap((extension) => {
    const suffix = extension.toUpperCase();
    const file = mysql.databaseFiles.find(
      (entry) => entry.database === 'NewWorld' && entry.table === 'Event' && entry.extension === extension,
    );
    expectCondition(file, 'mysql-parse-invalid', `missing Event.${suffix}`);
    return [{ extension, ...file }];
  });
  return {
    ...artifactBase('qst-db-replay-input.json', 'qst-db-replay-input'),
    staticOnly: true,
    runtimeClaim: false,
    externalReadOnlyCaptureConsumed: true,
    purpose: 'Freeze normalized QST and deployed-schema MySQL read-only inputs for future isolated replay, without executing queries, compiler or writes.',
    readonlyBoundary: READONLY_BOUNDARY,
    rawCapture: capture,
    externalCapture: {
      performedBeforeVerifier: true,
      captureKind: 'readonly-mysql-query',
      sessionRecordedUtc: mysql.sessionTime.utc,
      vmLocalTime: mysql.sessionTime.vmLocalTime,
      unixTimestamp: mysql.sessionTime.unixTimestamp,
      querySessionExitZero: true,
      databaseWritePerformed: false,
      failureInjectionExecuted: false,
      isolatedReplicaExecuted: false,
    },
    server: mysql.server,
    boundary: {
      liveDeployedSchemaReadOnly: true,
      isolatedReplica: false,
      databaseWritePerformed: false,
      saveRoundTripExecuted: false,
      rewardOrRollbackExecuted: false,
      failureInjectionExecuted: false,
      migrationHistoryRecovered: false,
      runtimeQuestEngineExecuted: false,
      qstCompilerExecuted: false,
      questStepIdMappingAvailable: false,
      rowsToWrite: [],
    },
    counts: mysql.counts,
    schemas: mysql.schemas,
    schemaDrift: {
      table: 'CharDev.ICharQuest',
      canonicalColumnCount: canonical.length,
      deployedColumnCount: deployed.length,
      commonColumnCount: commonColumns.length,
      liveOnlyColumnCount: liveOnlyColumns.length,
      canonicalOnlyColumnCount: canonicalOnlyColumns.length,
      commonColumns,
      liveOnlyColumns,
      canonicalOnlyColumns,
      conclusion: 'live-deployed-schema-confirmed-migration-still-open',
    },
    selectedRows: {
      ICharQuest: mysql.rows.ICharQuest,
      Quest: mysql.rows.Quest,
      QuestItem: mysql.rows.QuestItem,
      Quester: mysql.rows.Quester,
      QuestMsg: mysql.rows.QuestMsg,
      emptyTables: ['NewQuest', 'NewQuestStep', 'Event'],
    },
    qstReplayInput: {
      questIds: staticPosition.qstCompiler.summary.questIds,
      stepCount: staticPosition.qstCompiler.summary.stepCount,
      inputClasses: staticPosition.qstCompiler.summary.inputClasses,
      rawItemAliasSteps: staticPosition.qstCompiler.summary.rawItemAliasSteps,
      flagCensus: staticPosition.qstCompiler.summary.flagCensus,
      questStepId: null,
      idProvenance: null,
      rowsToWrite: [],
      compilerInventory: staticPosition.qstCompiler.compilerInventory,
      manualTagCount: staticPosition.qstCompiler.manual.tagCount,
      manualByteLimits: staticPosition.qstCompiler.manual.byteLimits,
      databaseMutation: false,
      runtimeEvaluation: 'not-executed',
    },
    eventAndObjectInputs: {
      event: {
        table: 'NewWorld.Event',
        columns: mysql.schemas.Event.columnNames,
        rowCount: mysql.counts['NewWorld.Event'],
        files: eventFiles,
        liveFileHashesAreSha1: true,
        archivedStaticHashesAreSha256: true,
      },
      spawnGroup: {
        rows: mysql.counts['NewWorld.SpawnGroup'],
        eventIdCensus: mysql.spawnGroupEventCensus,
      },
      questOverlapWithQstIds: mysql.questOverlap,
      objectCensus: mysql.objectCensus,
      npcReplay: mysql.npcReplay,
    },
    tableStatus: mysql.tableStatus,
    databaseFiles: mysql.databaseFiles,
    processList: mysql.processList,
    capabilityDecisions: {
      deployedSchemaAndRowsConfirmedFromLiveReadOnlyCapture: true,
      liveEventTableAndSpawnGroupEventIdsConfirmedEmpty: true,
      liveDoorObjectsAndJoinsConfirmed: true,
      liveFailedObjectJoinRowsConfirmed: true,
      liveICharQuestRowsAndTwelveZeroSlotsConfirmed: true,
      sqlSaveAndSlotRoundTripStillOpen: true,
      migrationHistoryStillOpen: true,
      validEventCorpusStillOpen: true,
      questEngineReplayStillOpen: true,
      residualClosureEligible: false,
    },
    explicitNonClaims: [
      'A read-only SELECT result is not a quest save, reward, rollback or failure-injection replay.',
      'The deployed 17-column ICharQuest table does not close canonical 8-column migration drift.',
      'Zero Event rows and zero SpawnGroup EventIDs do not create a valid Event corpus.',
      'NPC replay rows are normalized read-only inputs and were not executed by the quest engine.',
    ],
  };
}

export function buildGateMatrix({ raw }) {
  const ssh = raw.ssh;
  const mysql = raw.mysql;
  const evidenceByGate = {
    'E177-G01': `Frozen SSH capture reports uid=${ssh.identity.uid}(${ssh.identity.user}) on ${ssh.identity.hostname} at ${ssh.remoteTime.utc} with E177_SESSION_EXIT=0.`,
    'E177-G02': `Frozen MySQL session at ${mysql.sessionTime.utc} returns 11 deployed schemas, 14 counts and selected read-only rows with all section exits 0.`,
    'E177-G03': 'Client PE32, five server-side executable/QST pins and four QST files match pinned bytes/SHA; remote SHA-1 values equal the local original extraction.',
    'E177-G04': 'Live compiler search contains only compilequest.make, three QST files and qsttool_manual.txt; compilequest.c and qsttool remain absent.',
    'E177-G05': 'No original client process, instrumentation session or frame capture exists in the frozen capture.',
    'E177-G06': 'Only mysqld-family and capture-shell processes are present; no live actor/input trace reaches DoUpChangeTarget or Event execution.',
    'E177-G07': 'No X11 session or GPU capture exists; /dev/dri nodes are passive inventory, not runtime evidence.',
    'E177-G08': 'Read-only queries ran on the deployed database; no isolated replica, save/failure-injection run or migration history exists.',
    'E177-G09': `Live read-only capture reconfirms Event=0 rows, NewQuest=0, NewQuestStep=0 and ${mysql.spawnGroupEventCensus.rows} SpawnGroup rows with all EventIDs zero; no valid runtime corpus exists.`,
    'E177-G10': 'Client, server actor, GPU and isolated database replay gates remain incomplete; Web parity has no runtime sequence to consume.',
    'E177-G11': 'No synchronized client/server packet, process timeline or frame capture exists; SSH and MySQL snapshots are separate read-only inputs.',
  };
  const dependencies = {
    'E177-G01': [],
    'E177-G02': ['E177-G01'],
    'E177-G03': [],
    'E177-G04': [],
    'E177-G05': [],
    'E177-G06': [],
    'E177-G07': ['E177-G05'],
    'E177-G08': ['E177-G02'],
    'E177-G09': ['E177-G02'],
    'E177-G10': ['E177-G05', 'E177-G06', 'E177-G07', 'E177-G08'],
    'E177-G11': ['E177-G05', 'E177-G06'],
  };
  return GATE_DEFINITIONS.map((gate) => ({
    ...gate,
    dependsOn: dependencies[gate.id],
    blocking: gate.status !== 'closed',
    evidence: evidenceByGate[gate.id],
  }));
}

const E156_TO_E177_GATE_MAP = Object.freeze({
  'E156-G01': Object.freeze(['E177-G01']),
  'E156-G02': Object.freeze(['E177-G05']),
  'E156-G03': Object.freeze(['E177-G06']),
  'E156-G04': Object.freeze(['E177-G07']),
  'E156-G05': Object.freeze(['E177-G02', 'E177-G08']),
  'E156-G06': Object.freeze(['E177-G04']),
  'E156-G07': Object.freeze(['E177-G09']),
  'E156-G08': Object.freeze(['E177-G10']),
});

const RESIDUAL_BLOCKER_OVERRIDES = Object.freeze({
  'E112-R13': Object.freeze({
    blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    blockedReason: 'Live read-only capture reconfirms Event=0 rows and all 32,069 SpawnGroup EventIDs equal zero; a valid non-empty Event corpus and captured trigger timeline remain unavailable.',
  }),
  'E112-R14': Object.freeze({
    blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    blockedReason: 'The eight modern type4 rows remain unresolved model references (zone 199/source 100 recordIndex 7..14, ids 107..100); read-only SSH/DB evidence supplies no runtime model resolution trace.',
  }),
  'E112-R15': Object.freeze({
    blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    blockedReason: 'The 64 non-modern type4 records remain outside modern scatter, and the read-only capture supplies no runtime layout-selection trace.',
  }),
  'E112-R16': Object.freeze({
    blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    blockedReason: 'Live read-only queries reconfirm the two failed join rows (520002/5200809 missing SpawnGroup; 9900000/990000 missing Object and SpawnGroup), but no runtime fallback execution or specials-token resolution trace exists.',
  }),
  'E112-R17': Object.freeze({
    blockedCode: 'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
    blockedReason: 'Read-only SSH and MySQL snapshots are frozen, but no synchronized client/server packet, process timeline or frame capture exists; the former SSH transport timeout is stale and removed.',
  }),
  'E114-R01': Object.freeze({
    blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    blockedReason: 'Live read-only SQL confirms NewQuest=0 and NewQuestStep=0 rows (Quest=5), so quest loader execution, repeatable lifecycle and a valid runtime corpus remain unobserved.',
  }),
  'E114-R02': Object.freeze({
    blockedCode: 'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
    blockedReason: 'Live read-only capture now confirms the deployed 17-column ICharQuest schema, drift against canonical 8 columns, two rows and twelve zero slots; isolated SQL save, twelve-slot round-trip and migration-history replay remain unavailable.',
  }),
  'E114-R19': Object.freeze({
    blockedCode: 'RUNTIME-QST-COMPILER-MISSING',
    blockedReason: 'Live search reconfirms compilequest.c and qsttool binaries are absent; only compilequest.make, three QST files and the manual exist, so QuestStepID remains null and rowsToWrite remains empty.',
  }),
  'E114-R21': Object.freeze({
    blockedCode: 'RUNTIME-WRITE-REPLAY-UNAVAILABLE',
    blockedReason: 'Live MySQL access is read-only deployed-schema inspection; synchronized client/server quest capture plus isolated save, reward, rollback and failure-injection replay remain unavailable.',
  }),
});

const BLOCKER_REASON_BY_CODE = Object.freeze({
  'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE': 'The frozen SSH/DB captures contain no original client process, instrumentation session, frame trace or client-side input sequence.',
  'RUNTIME-SERVER-CAPTURE-UNAVAILABLE': 'The frozen SSH capture shows no live game-service process and contains only one historical target-missing log; no actor/input/debugger or Event execution trace exists.',
  'RUNTIME-GPU-CAPTURE-UNAVAILABLE': 'No X11 session, live adapter trace, D3D setter sequence, draw stream or pixel capture exists.',
  'RUNTIME-DATABASE-REPLICA-UNAVAILABLE': 'The live deployed database was queried read-only; it is not an isolated replica and no save, rollback or failure-injection replay was executed.',
  'RUNTIME-QST-COMPILER-MISSING': 'Live search reconfirms compilequest.c and qsttool are absent, so no authoritative QuestStepID or row emission can be computed.',
  'RUNTIME-VALID-CORPUS-UNAVAILABLE': 'The read-only live snapshot still lacks a valid non-empty Event/quest/runtime fixture corpus required by this residual.',
  'RUNTIME-WEB-PARITY-UNAVAILABLE': 'Runtime client, server actor, GPU and isolated-database gates remain incomplete, so no Web state or pixel parity can be claimed.',
  'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE': 'No synchronized client/server capture or replayable cross-process timeline exists.',
  'RUNTIME-WRITE-REPLAY-UNAVAILABLE': 'No isolated deployed-schema write, rollback or failure-injection replay exists.',
});

const RESIDUAL_STATIC_REFERENCE_BY_DOMAIN = Object.freeze({
  'camera-d3d': Object.freeze([
    'static-original-position.json#cameraD3d',
    'E119 d3d-state-contract.json',
    'E119 occlusion-camera-contract.json',
  ]),
  'door-event': Object.freeze([
    'static-original-position.json#doorEvent',
    'E112 camera-scene-d3d-door-linkmob/evidence.json',
    'E149 door-event-runtime-gates.json',
  ]),
  'quest-db': Object.freeze([
    'static-original-position.json#qstCompiler',
    'qst-db-replay-input.json',
    'E149 qst-compiler-db-contract.json',
  ]),
  'runtime-web': Object.freeze([
    'static-original-position.json#implementationRequirements',
    'E156 residual-execution-matrix.json',
    'E149 consumable-matrix.json',
  ]),
});

const RESIDUAL_ACCEPTANCE_BY_DOMAIN = Object.freeze({
  'camera-d3d': 'Provide original client mode/accumulator/sorter/camera trace plus authoritative D3D8 ABI and GPU pixels for the named state; fail closed on any missing link.',
  'door-event': 'Capture actor -> caller -> complete frame -> server handler -> state/Event/fallback outcome, with an authoritative corpus where required.',
  'quest-db': 'Provide authoritative QST compiler/step mapping and isolated deployed-schema read/write/failure-injection diffs for the named quest boundary.',
  'runtime-web': 'Replay one synchronized client/server/isolated-DB/GPU input sequence through Web and compare state and pixels; static evidence alone cannot close it.',
});

export function buildResidualClosureMatrix({ upstream, gates }) {
  const source = upstream.documents.e156ResidualMatrix;
  expectCondition(
    source.residuals.length === 39,
    'upstream-residual-set-invalid',
    `expected 39 residuals, got ${source.residuals.length}`,
  );
  const gateById = Object.fromEntries(gates.map((gate) => [gate.id, gate]));
  const rows = source.residuals.map((residual) => {
    const mappedGateIds = [];
    for (const oldGate of residual.gateIds) {
      for (const newGate of E156_TO_E177_GATE_MAP[oldGate] ?? []) {
        if (!mappedGateIds.includes(newGate)) mappedGateIds.push(newGate);
      }
    }
    if (residual.id === 'E112-R17' || residual.id === 'E114-R21') {
      if (!mappedGateIds.includes('E177-G11')) mappedGateIds.push('E177-G11');
    }
    const currentGates = mappedGateIds.map((id) => gateById[id]);
    expectCondition(
      currentGates.every(Boolean),
      'residual-gate-map-invalid',
      `${residual.id}: unmapped gate`,
    );
    const openGateIds = currentGates
      .filter((gate) => gate.status !== 'closed')
      .map((gate) => gate.id);
    const override = RESIDUAL_BLOCKER_OVERRIDES[residual.id];
    const blockedCode = override?.blockedCode ?? residual.blockedCode;
    const blockedReason = override?.blockedReason
      ?? BLOCKER_REASON_BY_CODE[residual.blockedCode]
      ?? residual.blockedReason;
    expectCondition(
      blockedCode !== 'RUNTIME-SSH-TRANSPORT-TIMEOUT',
      'stale-ssh-blocker-present',
      `${residual.id}: stale SSH blocker`,
    );
    return {
      id: residual.id,
      sourceRound: residual.sourceRound,
      grade: residual.grade,
      domain: residual.domain,
      area: residual.area,
      priorDisposition: residual.sourceDisposition,
      status: 'open-runtime-evidence-unavailable',
      priorBlockedCode: residual.blockedCode,
      priorBlockedReason: residual.blockedReason,
      blockedCode,
      blockedReason,
      blockerCodeChanged: blockedCode !== residual.blockedCode,
      priorGateIds: residual.gateIds,
      currentGateIds: mappedGateIds,
      openGateIds,
      openGateBlockedCodes: currentGates
        .filter((gate) => gate.status !== 'closed')
        .map((gate) => gate.blockedCode),
      offlineFixtureIds: residual.offlineFixtureIds,
      e149ConsumableRowIds: residual.e149ConsumableRowIds,
      staticEvidenceRefs: RESIDUAL_STATIC_REFERENCE_BY_DOMAIN[residual.domain],
      liveReadOnlyEvidenceRefs: [
        'live-ssh-evidence.json',
        'qst-db-replay-input.json',
        'event-door-camera-matrix.json',
      ],
      updatedEvidenceSummary:
        residual.domain === 'camera-d3d'
          ? 'Original camera/D3D numeric contract re-verified; frozen SSH/DB capture adds no client or GPU runtime evidence.'
          : residual.domain === 'door-event'
            ? 'Original door/Event contract re-verified; live read-only DB delta is limited to schema/rows/object joins and one historical target-missing log hit.'
            : residual.domain === 'quest-db'
              ? 'QST and deployed-schema MySQL read-only snapshot normalized; no compiler, isolated write, reward or failure replay executed.'
              : 'SSH transport and deployed-schema read access are frozen, but synchronized client/server/DB/GPU execution is absent.',
      acceptanceRequirement: RESIDUAL_ACCEPTANCE_BY_DOMAIN[residual.domain],
      executableNow: false,
      runtimeOpen: true,
      runtimeClosed: false,
      closedByThisRound: false,
    };
  });
  const domainCounts = Object.fromEntries(
    [...new Set(rows.map((row) => row.domain))].map((domain) => [
      domain,
      rows.filter((row) => row.domain === domain).length,
    ]),
  );
  const sourceCounts = Object.fromEntries(
    [...new Set(rows.map((row) => row.sourceRound))].map((sourceRound) => [
      sourceRound,
      rows.filter((row) => row.sourceRound === sourceRound).length,
    ]),
  );
  const blockerCodeCensus = Object.fromEntries(
    [...new Set(rows.map((row) => row.blockedCode))].sort().map((code) => [
      code,
      rows.filter((row) => row.blockedCode === code).length,
    ]),
  );
  return {
    ...artifactBase('residual-closure-matrix.json', 'residual-closure-matrix'),
    staticOnly: true,
    runtimeClaim: false,
    externalReadOnlyCaptureConsumed: true,
    purpose: 'Evaluate all 39 E112/E114 runtime residuals against pinned static facts and frozen read-only SSH/MySQL evidence without closing unexecuted runtime claims.',
    readonlyBoundary: READONLY_BOUNDARY,
    upstreamSource: {
      evidenceId: source.evidenceId,
      schema: source.schema,
      residualCount: source.residuals.length,
    },
    gates,
    accounting: {
      priorResidualCount: 39,
      evaluatedResidualCount: rows.length,
      runtimeOpenCount: rows.filter((row) => row.runtimeOpen).length,
      runtimeClosedCount: rows.filter((row) => row.runtimeClosed).length,
      executableNowCount: rows.filter((row) => row.executableNow).length,
      residualsClosedByThisRound: [],
      sourceCounts,
      domainCounts,
      blockerCodeCensus,
    },
    closureDecision: {
      outcome: 'no-runtime-residual-closed',
      reason: 'Read-only SSH/MySQL capture closes access and input-identity gates only; no client trace, actor/Event execution, GPU pixel capture, QST compiler, isolated write/failure replay or cross-process synchronized capture exists.',
      changedBlockers: rows
        .filter((row) => row.blockerCodeChanged)
        .map((row) => ({
          id: row.id,
          from: row.priorBlockedCode,
          to: row.blockedCode,
        })),
    },
    prohibitedClaims: [
      'No residual is runtime-closed, executable-now or eligible for Web parity.',
      'No live door actor, Event execution, transparent occlusion, D3D state or pixel result is claimed.',
      'No QuestStepID, QST-to-DB row emission, SQL save, reward rollback or failure-injection outcome is claimed.',
      'No runtime indirect LinkMob absence is inferred from static reference counts.',
    ],
    residuals: rows,
  };
}

export function buildEventDoorCameraMatrixDocument({
  staticPosition,
  liveSsh,
  qstDb,
  gates,
  residualClosure,
}) {
  const residualIdsByDomain = Object.fromEntries(
    ['camera-d3d', 'door-event', 'quest-db', 'runtime-web'].map((domain) => [
      domain,
      residualClosure.residuals
        .filter((row) => row.domain === domain)
        .map((row) => row.id),
    ]),
  );
  return {
    ...artifactBase('event-door-camera-matrix.json', 'event-door-camera-matrix'),
    staticOnly: true,
    runtimeClaim: false,
    externalReadOnlyCaptureConsumed: true,
    purpose: 'Cross-domain closure matrix combining original camera/D3D, door/Event, QST/DB positions with readonly live capture gates and 39 residual verdicts.',
    readonlyBoundary: READONLY_BOUNDARY,
    gates,
    gateSummary: {
      total: gates.length,
      closed: gates.filter((gate) => gate.status === 'closed').length,
      blocked: gates.filter((gate) => gate.status === 'blocked').length,
      closedIds: gates.filter((gate) => gate.status === 'closed').map((gate) => gate.id),
      blockedIds: gates.filter((gate) => gate.status === 'blocked').map((gate) => gate.id),
    },
    domainMatrix: [
      {
        domain: 'camera-d3d',
        residualIds: residualIdsByDomain['camera-d3d'],
        residualCount: residualIdsByDomain['camera-d3d'].length,
        staticClosure: 'original functions, numeric ordinals, raw 0x97 paths and sorter ordering anchored',
        liveReadOnlyDelta: 'none; capture observes no original client process, X11 session or GPU execution',
        runtimeVerdict: 'all-open',
        openBlockers: ['RUNTIME-CLIENT-CAPTURE-UNAVAILABLE', 'RUNTIME-GPU-CAPTURE-UNAVAILABLE'],
        originalLocations: [
          '0x005ccac0 sorter ctor',
          '0x005ccba0 sorter_sort',
          '0x005cd110 final comparator',
          '0x00613f70 numeric D3D dispatch',
          'raw 0x97 write/call sites',
        ],
        namedEnumAlias: null,
        acceptance: RESIDUAL_ACCEPTANCE_BY_DOMAIN['camera-d3d'],
      },
      {
        domain: 'door-event',
        residualIds: residualIdsByDomain['door-event'],
        residualCount: residualIdsByDomain['door-event'].length,
        staticClosure: 'client 0x8002 producer/callers and server five-function state machine anchored',
        liveReadOnlyDelta: `deployed records: 5 door objects / 8 objectspawn rows / 0 missing door SpawnGroups; Event rows=${qstDb.counts['NewWorld.Event']}; SpawnGroup nonzero EventIDs=${qstDb.eventAndObjectInputs.spawnGroup.eventIdCensus.nonZeroEventIdCount}; failed joins=2 rows`,
        runtimeVerdict: 'all-open',
        openBlockers: [
          'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
          'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
          'RUNTIME-VALID-CORPUS-UNAVAILABLE',
          'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
        ],
        originalLocations: [
          '0x004502c0 0x8002 producer',
          '0x0806aea8 DoUpChangeTarget',
          '0x080f9f88 change_object_status_announce',
          '0x080620f8 tick_object_door_manage',
          '0x080bae60 is_attackable_object',
        ],
        acceptance: RESIDUAL_ACCEPTANCE_BY_DOMAIN['door-event'],
      },
      {
        domain: 'quest-db',
        residualIds: residualIdsByDomain['quest-db'],
        residualCount: residualIdsByDomain['quest-db'].length,
        staticClosure: 'QST input classes, manual tags/byte limits and absence of compiler/mapping closed at static boundary',
        liveReadOnlyDelta: `live schema confirms ICharQuest ${qstDb.schemaDrift.deployedColumnCount} columns versus canonical ${qstDb.schemaDrift.canonicalColumnCount}, two rows and twelve zero slots; NewQuest/NewQuestStep/Event rows=0`,
        runtimeVerdict: 'all-open',
        openBlockers: [
          'RUNTIME-QST-COMPILER-MISSING',
          'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
          'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
          'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
          'RUNTIME-VALID-CORPUS-UNAVAILABLE',
          'RUNTIME-WRITE-REPLAY-UNAVAILABLE',
        ],
        questStepId: null,
        rowsToWrite: [],
        acceptance: RESIDUAL_ACCEPTANCE_BY_DOMAIN['quest-db'],
      },
      {
        domain: 'runtime-web',
        residualIds: residualIdsByDomain['runtime-web'],
        residualCount: residualIdsByDomain['runtime-web'].length,
        staticClosure: 'upstream runtime/web boundaries retained',
        liveReadOnlyDelta: 'SSH access and deployed-schema reads are available, but no synchronized execution chain exists',
        runtimeVerdict: 'all-open',
        openBlockers: [
          'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
          'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
          'RUNTIME-WEB-PARITY-UNAVAILABLE',
          'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
          'RUNTIME-WRITE-REPLAY-UNAVAILABLE',
        ],
        acceptance: RESIDUAL_ACCEPTANCE_BY_DOMAIN['runtime-web'],
      },
    ],
    evidenceConsumption: {
      positiveFacts: [
        'SSH readonly capture exit 0 confirms target host, binaries, QST files and baseline process/listener state.',
        'MySQL readonly capture exit 0 confirms deployed schemas, row counts, selected rows, door joins and failed joins.',
        'Event and NewQuest/NewQuestStep empty-table state and all SpawnGroup EventID=0 are reconfirmed live.',
        'Static compiler absence and QuestStepID=null are reconfirmed live.',
      ],
      negativeBoundaries: [
        'No original client or game-service process is observed.',
        'No X11 session, adapter trace, draw stream or GPU pixels exist.',
        'One historical target-missing log hit is not a live actor or state transition.',
        'Read-only deployed MySQL is not an isolated write/failure-injection replica.',
        'No cross-process synchronized capture exists.',
      ],
      qstDbInputSummary: {
        rowCounts: qstDb.counts,
        schemaDrift: {
          common: qstDb.schemaDrift.commonColumnCount,
          liveOnly: qstDb.schemaDrift.liveOnlyColumnCount,
          canonicalOnly: qstDb.schemaDrift.canonicalOnlyColumnCount,
        },
        questStepId: qstDb.qstReplayInput.questStepId,
        rowsToWrite: qstDb.qstReplayInput.rowsToWrite,
      },
      sshLiveSummary: {
        remoteRecordedUtc: liveSsh.externalCapture.remoteRecordedUtc,
        host: liveSsh.host.hostname,
        baselineListeners: liveSsh.baseline.network.listenerCount,
        gameServiceProcesses: liveSsh.baseline.processes.gameOrDisplayProcessLines,
        gameServiceListeners: liveSsh.baseline.network.gameServiceListenerCount,
        historicalLogHits: liveSsh.logObservation.hits.length,
      },
      staticContractSummary: {
        cameraFunctions: Object.keys(staticPosition.cameraD3d.functions).length,
        doorFunctions: Object.keys(staticPosition.doorEvent.serverDoorState.functions).length,
        qstSteps: staticPosition.qstCompiler.summary.stepCount,
        implementationRequirements: staticPosition.implementationRequirements.length,
      },
    },
    closureVerdict: {
      totalResiduals: residualClosure.accounting.evaluatedResidualCount,
      runtimeOpen: residualClosure.accounting.runtimeOpenCount,
      runtimeClosed: residualClosure.accounting.runtimeClosedCount,
      residualsClosedByThisRound: [],
      status: 'readonly-evidence-frozen-residuals-open',
    },
  };
}

const sameJson = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export function verifyArtifactInvariants({
  staticPosition,
  liveEvidence,
  qstDbInput,
  eventDoorCamera,
  residualClosure,
}) {
  const records = [];
  const seen = new Set();
  const check = (id, condition, detail) => {
    if (seen.has(id)) {
      throw new E177Error('assertion-id-duplicate', id);
    }
    seen.add(id);
    records.push({
      id,
      passed: Boolean(condition),
      detail,
    });
  };
  const camera = staticPosition.cameraD3d;
  const doorStatic = staticPosition.doorEvent;
  const qstStatic = staticPosition.qstCompiler;
  const mysql = qstDbInput;
  const gaps = residualClosure.residuals;
  const gateById = Object.fromEntries(residualClosure.gates.map((gate) => [gate.id, gate]));
  const rowsById = Object.fromEntries(gaps.map((row) => [row.id, row]));
  const schemaCounts = Object.fromEntries(
    Object.entries(mysql.schemas).map(([name, schema]) => [name, schema.columnCount]),
  );

  check(
    'E177-A001-ssh-raw-pin',
    liveEvidence.rawCapture.name === 'ssh-live-runtime-capture.txt'
      && liveEvidence.rawCapture.bytes === 12541
      && liveEvidence.rawCapture.lines === 111
      && liveEvidence.rawCapture.sha256 === RAW_CAPTURE_PINS[0].sha256
      && liveEvidence.rawCapture.matched === true,
    liveEvidence.rawCapture.sha256,
  );
  check(
    'E177-A002-mysql-raw-pin',
    mysql.rawCapture.name === 'mysql-qst-event-door-capture.tsv'
      && mysql.rawCapture.bytes === 21597
      && mysql.rawCapture.lines === 408
      && mysql.rawCapture.sha256 === RAW_CAPTURE_PINS[1].sha256
      && mysql.rawCapture.matched === true,
    mysql.rawCapture.sha256,
  );
  check(
    'E177-A003-ssh-session-zero',
    liveEvidence.externalReadOnlyCaptureConsumed === true
      && liveEvidence.externalCapture.performedBeforeVerifier === true
      && liveEvidence.externalCapture.writesPerformedByCapture === false
      && liveEvidence.externalCapture.serviceStartStopPerformedByCapture === false,
    'external-readonly-ssh-capture',
  );
  check(
    'E177-A004-mysql-session-zero',
    mysql.externalCapture.querySessionExitZero === true
      && mysql.externalCapture.databaseWritePerformed === false
      && mysql.externalCapture.failureInjectionExecuted === false
      && mysql.externalCapture.isolatedReplicaExecuted === false,
    'external-readonly-mysql-capture',
  );
  check(
    'E177-A005-ssh-host-identity',
    liveEvidence.host.uid === 0
      && liveEvidence.host.user === 'root'
      && liveEvidence.host.hostname === 'test.gayax.com'
      && liveEvidence.host.kernelRelease === '2.4.18-3bigmem'
      && liveEvidence.host.architecture === 'i686',
    liveEvidence.host.identitySummary,
  );
  check(
    'E177-A006-ssh-time',
    liveEvidence.externalCapture.remoteRecordedUtc === 'Fri Dec 18 11:43:10 UTC 2026'
      && liveEvidence.baseline.uptimeSeconds === 73664.71
      && liveEvidence.baseline.idleSeconds === 58013.5,
    `${liveEvidence.externalCapture.remoteRecordedUtc}/${liveEvidence.baseline.uptimeSeconds}`,
  );
  check(
    'E177-A007-ssh-process-census',
    liveEvidence.baseline.processes.totalLines === 13
      && liveEvidence.baseline.processes.captureCommandLines === 2
      && liveEvidence.baseline.processes.mysqldSafeLines === 1
      && liveEvidence.baseline.processes.mysqldLines === 10
      && liveEvidence.baseline.processes.mysqldFamilyLines === 11
      && liveEvidence.baseline.processes.gameOrDisplayProcessLines === 0,
    JSON.stringify(liveEvidence.baseline.processes),
  );
  check(
    'E177-A008-ssh-listeners',
    liveEvidence.baseline.network.listenerCount === 5
      && liveEvidence.baseline.network.establishedCount === 1
      && liveEvidence.baseline.network.gameServiceListenerCount === 0
      && sameJson(
        liveEvidence.baseline.network.listeners.map((row) => row.localAddress),
        ['0.0.0.0:32768', '0.0.0.0:3306', '0.0.0.0:111', '0.0.0.0:22', '127.0.0.1:25'],
      ),
    liveEvidence.baseline.network.listeners.map((row) => row.localAddress).join(','),
  );
  check(
    'E177-A009-ssh-binary-identities',
    liveEvidence.fileIdentity.binaries.length === 5
      && liveEvidence.fileIdentity.binaries.every((entry) => entry.matchedOriginalPin),
    liveEvidence.fileIdentity.binaries.map((entry) => entry.id).join(','),
  );
  check(
    'E177-A010-ssh-qst-identities',
    liveEvidence.fileIdentity.qstFiles.length === 4
      && liveEvidence.fileIdentity.qstFiles.every((entry) => entry.matchedOriginalPin),
    liveEvidence.fileIdentity.qstFiles.map((entry) => entry.fileName).join(','),
  );
  check(
    'E177-A011-compiler-search',
    liveEvidence.fileIdentity.compilerSearch.paths.length === 5
      && liveEvidence.fileIdentity.compilerSearch.presence.compileQuestMake === true
      && liveEvidence.fileIdentity.compilerSearch.presence.compileQuestSource === false
      && liveEvidence.fileIdentity.compilerSearch.presence.qstToolBinary === false
      && liveEvidence.fileIdentity.compilerSearch.presence.realQuestStepIdMapping === false,
    JSON.stringify(liveEvidence.fileIdentity.compilerSearch.presence),
  );
  check(
    'E177-A012-config-and-string-table',
    liveEvidence.fileIdentity.configSearch.paths.length === 1
      && liveEvidence.fileIdentity.configSearch.renderConfigFound === false
      && liveEvidence.fileIdentity.stringArtSort.bytes === 254417
      && liveEvidence.fileIdentity.stringArtSort.containsD3dKeywords === false
      && liveEvidence.fileIdentity.stringArtSort.classification
        === 'localized-string-id-table-not-render-config',
    liveEvidence.fileIdentity.stringArtSort.classification,
  );
  check(
    'E177-A013-display-and-gpu-absent',
    sameJson(
      liveEvidence.displayAndGpu.driCards,
      ['/dev/dri/card0', '/dev/dri/card1', '/dev/dri/card2', '/dev/dri/card3'],
    )
      && liveEvidence.displayAndGpu.x11SocketDirectoryPresent === false
      && liveEvidence.displayAndGpu.clientDisplaySessionObserved === false
      && liveEvidence.displayAndGpu.gpuCaptureAvailable === false,
    liveEvidence.displayAndGpu.driCards.join(','),
  );
  check(
    'E177-A014-log-target-missing',
    liveEvidence.logObservation.nonZeroCountEntries.length === 1
      && liveEvidence.logObservation.hits.length === 1
      && liveEvidence.logObservation.hits[0].lineNumber === 8299
      && /target spawn\(id=2122\) not found/u.test(liveEvidence.logObservation.hits[0].message)
      && liveEvidence.logObservation.matchedPatternCensus.DoUpChangeTargetTargetMissing === 1,
    JSON.stringify(liveEvidence.logObservation.hits),
  );
  check(
    'E177-A015-no-live-runtime-trace',
    liveEvidence.logObservation.matchedPatternCensus.liveDoorStateTransition === 0
      && liveEvidence.logObservation.matchedPatternCensus.liveEventExecution === 0
      && liveEvidence.logObservation.matchedPatternCensus.liveQuestExecution === 0
      && liveEvidence.logObservation.matchedPatternCensus.clientSorterOrD3dTrace === 0
      && liveEvidence.runtimeInterpretation.gameServicesRunning === false
      && liveEvidence.runtimeInterpretation.crossProcessCaptureAvailable === false,
    JSON.stringify(liveEvidence.logObservation.matchedPatternCensus),
  );
  check(
    'E177-A016-client-original-pin',
    staticPosition.originalLocations.clientBinary.bytes === 4337664
      && staticPosition.originalLocations.clientBinary.sha1
        === 'e5e81029c11a989649169da823c21a60c1816fe9'
      && staticPosition.originalLocations.clientBinary.sha256
        === '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a'
      && staticPosition.originalLocations.clientBinary.format === 'PE32-i386'
      && staticPosition.originalLocations.clientBinary.imageBase === '0x00400000'
      && staticPosition.originalLocations.clientBinary.sectionCount === 5,
    staticPosition.originalLocations.clientBinary.sha256,
  );
  check(
    'E177-A017-client-text-and-server-pins',
    staticPosition.originalLocations.clientBinary.text.virtualAddress === '0x00401000'
      && staticPosition.originalLocations.clientBinary.text.rawSize === 2543616
      && staticPosition.originalLocations.serverBinaries.length === 9
      && staticPosition.originalLocations.serverBinaries.every((entry) => entry.matched),
    JSON.stringify(staticPosition.originalLocations.clientBinary.text),
  );
  check(
    'E177-A018-client-camera-spans',
    camera.functions.sorterCtor.bytes === 58
      && camera.functions.sorterCtor.sha256
        === '8d2c50439ced4e102102ac43cd266dc74716ae441a328ee1ef8b579690be9cf8'
      && camera.functions.sorterSort.bytes === 510
      && camera.functions.sorterSort.sha256
        === '3c1a25f6b6bb228c8e09cde2d0c2fcb6682ebc2e92568cbe979e47db0cc0e06c'
      && camera.functions.finalComparator.bytes === 327
      && camera.functions.finalComparator.sha256
        === '09dd70bfb0563d07f4809bc9034155ea02532ce09d96b3d318426f46b4baa3c0'
      && camera.functions.lightingMaterial.bytes === 677
      && camera.functions.lightingMaterial.sha256
        === '6af58c17fd7857670bd23035c45fcccbb6bdd6d4ecbe9fbf1f543b6d412ccbb0',
    Object.keys(camera.functions).join(','),
  );
  check(
    'E177-A019-camera-anchor-counts',
    camera.anchors.accumulatorAndSorter.length === 11
      && camera.anchors.calls.length === 4
      && camera.anchors.sortOrder.length === 9
      && [
        ...camera.anchors.accumulatorAndSorter,
        ...camera.anchors.calls,
        ...camera.anchors.sortOrder,
      ].every((entry) => entry.matched === true),
    `${camera.anchors.accumulatorAndSorter.length}/${camera.anchors.calls.length}/${camera.anchors.sortOrder.length}`,
  );
  check(
    'E177-A020-sorter-order-and-replay',
    sameJson(
      camera.sorterContract.sortOrder,
      ['Z', 'Y', 'X', 'final-comparator'],
    )
      && camera.sorterContract.replayOrder === 'tail-to-head'
      && camera.sorterContract.constructorFlag34Zero === true
      && camera.sorterContract.factoryBindingArgument === 0
      && camera.sorterContract.liveFlag34Writers === 'open'
      && camera.sorterContract.liveCameraBinding === 'open'
      && camera.sorterContract.transparentOcclusionMembership === 'open',
    JSON.stringify(camera.sorterContract),
  );
  check(
    'E177-A021-d3d-numeric-only',
    camera.numericD3dContract.numericOnly === true
      && camera.numericD3dContract.namedEnumAlias === null
      && camera.numericD3dContract.liveDeviceStateAndPixels === 'open',
    String(camera.numericD3dContract.namedEnumAlias),
  );
  check(
    'E177-A022-d3d-light-immediates',
    camera.numericD3dContract.lightingOrdinalPushSites['0x89'].count === 3
      && camera.numericD3dContract.lightingOrdinalPushSites['0x91'].count === 3
      && camera.numericD3dContract.lightingOrdinalPushSites['0x93'].count === 3
      && camera.numericD3dContract.lightingOrdinalPushSites['0x94'].count === 4
      && sameJson(
        camera.numericD3dContract.lightingOrdinalPushSites['0x89'].addresses,
        ['0x00613fb6', '0x006141bc', '0x00614201'],
      ),
    JSON.stringify(
      Object.fromEntries(
        Object.entries(camera.numericD3dContract.lightingOrdinalPushSites).map(
          ([key, value]) => [key, value.count],
        ),
      ),
    ),
  );
  check(
    'E177-A023-d3d-vcall-sites',
    camera.numericD3dContract.numericVcallSites.length === 10
      && camera.numericD3dContract.numericVcallSites.every((entry) => entry.matched),
    String(camera.numericD3dContract.numericVcallSites.length),
  );
  check(
    'E177-A024-raw97-sites',
    camera.numericD3dContract.raw97.state === 151
      && camera.numericD3dContract.raw97.shadowField === 'stateOwner+0x6a4'
      && camera.numericD3dContract.raw97.queuePathWriteSites.length === 4
      && camera.numericD3dContract.raw97.queuePathCallSites.length === 4
      && camera.numericD3dContract.raw97.wholeTextPushPatternOccurrences === 8
      && camera.numericD3dContract.raw97.queuePathWriteSites.every((entry) => entry.matched)
      && camera.numericD3dContract.raw97.queuePathCallSites.every((entry) => entry.matched),
    JSON.stringify(camera.numericD3dContract.raw97.queuePathCallSites.map((entry) => entry.address)),
  );
  check(
    'E177-A025-canonical-d3d-strings',
    Object.values(camera.numericD3dContract.canonicalStateStringCounts).every((count) => count === 0)
      && camera.numericD3dContract.boundaryStringCounts['D3D8.DLL'] === 1
      && camera.numericD3dContract.boundaryStringCounts.Direct3DCreate8 === 1,
    JSON.stringify(camera.numericD3dContract.canonicalStateStringCounts),
  );
  check(
    'E177-A026-client-door-producer',
    doorStatic.clientDoorRequest.producer.bytes === 113
      && doorStatic.clientDoorRequest.producer.sha256
        === '052305063f8757fccbf3cedc1297c45c8f19b851c47f112e968d29d6d61f808a'
      && doorStatic.clientDoorRequest.frameBytes === 12
      && doorStatic.clientDoorRequest.opcode === '0x8002'
      && sameJson(
        doorStatic.clientDoorRequest.builderInstructionSites,
        ['0x00450301'],
      )
      && doorStatic.clientDoorRequest.opcodeU16TextHitCount === 23
      && doorStatic.clientDoorRequest.opcodeU32LeTextHitCount === 0,
    JSON.stringify(doorStatic.clientDoorRequest.builderInstructionSites),
  );
  check(
    'E177-A027-client-door-callers',
    sameJson(
      doorStatic.clientDoorRequest.directCallers.map((entry) => entry.site),
      ['0x0047c7b7', '0x00480da1', '0x00480dcc', '0x00482632'],
    ),
    doorStatic.clientDoorRequest.directCallers.map((entry) => entry.site).join(','),
  );
  check(
    'E177-A028-client-door-anchors',
    doorStatic.clientDoorRequest.anchors.length === 15
      && doorStatic.clientDoorRequest.anchors.every((entry) => entry.matched)
      && doorStatic.clientDoorRequest.optionalFieldOffset === 6
      && doorStatic.clientDoorRequest.optionalFieldStatus
        === 'unresolved-uninitialized-when-context14-null',
    String(doorStatic.clientDoorRequest.anchors.length),
  );
  check(
    'E177-A029-server-door-functions',
    Object.keys(doorStatic.serverDoorState.functions).length === 5
      && Object.values(doorStatic.serverDoorState.functions).every(
        (entry) =>
          entry.symbolBinding === 1
          && entry.symbolType === 2
          && entry.symbolSectionIndex === 12
          && /^[0-9a-f]{32}$/u.test(entry.entryFirst16Hex)
          && /^[0-9a-f]{64}$/u.test(entry.sha256),
      ),
    Object.keys(doorStatic.serverDoorState.functions).join(','),
  );
  check(
    'E177-A030-door-state-writers',
    sameJson(
      doorStatic.serverDoorState.state200WriteSites,
      ['0x080f9feb'],
    )
      && sameJson(
        doorStatic.serverDoorState.state100WriteSites,
        ['0x0806216a', '0x080fa00f'],
      )
      && doorStatic.serverDoorState.anchors.length === 18
      && doorStatic.serverDoorState.anchors.every((entry) => entry.matched),
    JSON.stringify(doorStatic.serverDoorState.state200WriteSites),
  );
  check(
    'E177-A031-door-call-edges',
    doorStatic.serverDoorState.callEdges.length === 7
      && doorStatic.serverDoorState.callEdges.every((entry) => entry.matched)
      && doorStatic.serverDoorState.callEdges[0].site === '0x08069971'
      && doorStatic.serverDoorState.callEdges[0].target === '0x0806aea8'
      && doorStatic.serverDoorState.callEdges[1].site === '0x0806b03f'
      && doorStatic.serverDoorState.callEdges[1].target === '0x080f9f88',
    `${doorStatic.serverDoorState.callEdges.length}`,
  );
  check(
    'E177-A032-door-state-machine',
    doorStatic.serverDoorState.stateMachine.initialState === '0x100'
      && doorStatic.serverDoorState.stateMachine.activatedState === '0x200'
      && doorStatic.serverDoorState.stateMachine.resetState === '0x100'
      && doorStatic.serverDoorState.stateMachine.resetCondition === 'elapsed > 9 seconds'
      && sameJson(
        doorStatic.serverDoorState.stateMachine.attackableCategories,
        [1, 5, 6, 10, 12],
      )
      && doorStatic.serverDoorState.stateMachine.category11Attackable === false,
    JSON.stringify(doorStatic.serverDoorState.stateMachine),
  );
  check(
    'E177-A033-static-type4-boundary',
    doorStatic.eventBoundary.staticType4Modern.rawTotal === 1083
      && doorStatic.eventBoundary.staticType4Modern.mapped === 1075
      && doorStatic.eventBoundary.staticType4Modern.unresolved === 8
      && doorStatic.eventBoundary.staticType4Modern.outOfBounds === 0
      && sameJson(
        doorStatic.eventBoundary.staticType4Modern.unresolvedIds,
        [107, 106, 105, 104, 103, 102, 101, 100],
      )
      && doorStatic.eventBoundary.staticType4NonModern.count === 64
      && doorStatic.eventBoundary.staticType4NonModern.sourceZones[120] === 17
      && doorStatic.eventBoundary.staticType4NonModern.sourceZones[121] === 24
      && doorStatic.eventBoundary.staticType4NonModern.sourceZones[221] === 13
      && doorStatic.eventBoundary.staticType4NonModern.sourceZones[321] === 10,
    JSON.stringify(doorStatic.eventBoundary.staticType4Modern),
  );
  check(
    'E177-A034-static-specials-boundary',
    doorStatic.eventBoundary.staticSpecials.records === 100
      && doorStatic.eventBoundary.staticSpecials.langTokens === 22
      && doorStatic.eventBoundary.staticSpecials.lnagTokens === 1
      && doorStatic.eventBoundary.staticSpecials.missingTokens === 77
      && doorStatic.eventBoundary.liveEventExecution === 'open',
    JSON.stringify(doorStatic.eventBoundary.staticSpecials),
  );
  check(
    'E177-A035-qst-parsed-summary',
    sameJson(qstStatic.summary.questIds, [100, 124, 125])
      && qstStatic.summary.stepCount === 22
      && sameJson(
        qstStatic.summary.inputClasses,
        ['getitem', 'giveitem', 'gotonpc', 'killnpc', 'levelup', 'money', 'qna'],
      )
      && qstStatic.summary.rawItemAliasSteps === 2
      && qstStatic.summary.flagCensus.uselast === 2
      && qstStatic.summary.flagCensus.cancel === 3
      && qstStatic.summary.flagCensus.done === 3,
    JSON.stringify(qstStatic.summary),
  );
  check(
    'E177-A036-qst-no-id-or-writes',
    qstStatic.summary.questStepId === null
      && sameJson(qstStatic.summary.rowsToWrite, [])
      && qstStatic.summary.databaseMutation === false
      && qstStatic.summary.runtimeEvaluation === 'not-executed'
      && qstStatic.compilerInventory.realQuestStepIdMappingAvailable === false
      && qstStatic.compilerInventory.compileQuestSourcePresent === false
      && qstStatic.compilerInventory.qstToolBinaryPresent === false,
    String(qstStatic.summary.questStepId),
  );
  check(
    'E177-A037-qst-manual',
    qstStatic.manual.tagCount === 33
      && sameJson(qstStatic.manual.duplicateLaterUseTags, ['TAG_LATERUSE1', 'TAG_LATERUSE1', 'TAG_LATERUSE1'])
      && qstStatic.manual.byteLimits.title === 36
      && qstStatic.manual.byteLimits.description === 210
      && qstStatic.manual.byteLimits.stepDescription === 254
      && qstStatic.manual.byteLimits.question === 254
      && qstStatic.manual.byteLimits.answer === 63
      && qstStatic.manual.anchors.every((entry) => entry.present),
    JSON.stringify(qstStatic.manual.byteLimits),
  );
  check(
    'E177-A038-canonical-qst-schema',
    qstStatic.canonicalICharQuestSchema.columnCount === 8
      && sameJson(qstStatic.canonicalICharQuestSchema.columns, [
        'CharID',
        'CompleteQuest1',
        'CompleteQuest2',
        'ActiveQuest1Id',
        'ActiveQuest1Step',
        'ActiveQuest2Id',
        'ActiveQuest2Step',
        'ServerID',
      ])
      && qstStatic.canonicalICharQuestSchema.deployedColumnCount === 17,
    qstStatic.canonicalICharQuestSchema.columns.join(','),
  );
  check(
    'E177-A039-mysql-live-schema-counts',
    schemaCounts.ICharQuest === 17
      && schemaCounts.NewQuest === 30
      && schemaCounts.NewQuestStep === 25
      && schemaCounts.Event === 11
      && schemaCounts.Quest === 10
      && schemaCounts.QuestItem === 16
      && schemaCounts.Quester === 4
      && schemaCounts.Object === 12
      && schemaCounts.ObjectSpawn === 4
      && schemaCounts.SpawnGroup === 14
      && schemaCounts.NPCSpawn === 19,
    JSON.stringify(schemaCounts),
  );
  check(
    'E177-A040-mysql-row-counts',
    mysql.counts['CharDev.ICharQuest'] === 2
      && mysql.counts['NewWorld.NewQuest'] === 0
      && mysql.counts['NewWorld.NewQuestStep'] === 0
      && mysql.counts['NewWorld.Event'] === 0
      && mysql.counts['NewWorld.Quest'] === 5
      && mysql.counts['NewWorld.QuestItem'] === 2
      && mysql.counts['NewWorld.Quester'] === 6
      && mysql.counts['NewWorld.QuestMsg'] === 2
      && mysql.counts['NewWorld.Object']
        === 1204
      && mysql.counts['NewWorld.ObjectSpawn'] === 2378
      && mysql.counts['NewWorld.SpawnGroup'] === 32069
      && mysql.counts['NewWorld.NPCSpawn'] === 107559
      && mysql.counts['NewWorld.Mob'] === 4350
      && mysql.counts['NewWorld.ZoneData'] === 55,
    JSON.stringify(mysql.counts),
  );
  check(
    'E177-A041-schema-drift',
    mysql.schemaDrift.canonicalColumnCount === 8
      && mysql.schemaDrift.deployedColumnCount === 17
      && mysql.schemaDrift.commonColumnCount === 4
      && mysql.schemaDrift.liveOnlyColumnCount === 13
      && mysql.schemaDrift.canonicalOnlyColumnCount === 4
      && sameJson(mysql.schemaDrift.liveOnlyColumns, [
        'LastModified',
        'QuestStepID01',
        'QuestStepID02',
        'QuestStepID03',
        'QuestStepID04',
        'QuestStepID05',
        'QuestStepID06',
        'QuestStepID07',
        'QuestStepID08',
        'QuestStepID09',
        'QuestStepID10',
        'QuestStepID11',
        'QuestStepID12',
      ])
      && mysql.schemaDrift.conclusion
        === 'live-deployed-schema-confirmed-migration-still-open',
    JSON.stringify(mysql.schemaDrift),
  );
  check(
    'E177-A042-icharquest-live-rows',
    mysql.selectedRows.ICharQuest.length === 2
      && sameJson(mysql.selectedRows.ICharQuest.map((row) => row.charId), [5, 6])
      && mysql.selectedRows.ICharQuest.every(
        (row) => row.serverId === 31
          && row.questStepSlots.length === 12
          && row.questStepSlots.every((slot) => slot === 0),
      ),
    JSON.stringify(mysql.selectedRows.ICharQuest.map((row) => row.charId)),
  );
  check(
    'E177-A043-icharquest-null-empty-distinction',
    mysql.selectedRows.ICharQuest[0].completeQuest1SqlNull === true
      && mysql.selectedRows.ICharQuest[0].completeQuest2SqlNull === true
      && mysql.selectedRows.ICharQuest[0].completeQuest1Hex === null
      && mysql.selectedRows.ICharQuest[1].completeQuest1SqlNull === false
      && mysql.selectedRows.ICharQuest[1].completeQuest2SqlNull === false
      && mysql.selectedRows.ICharQuest[1].completeQuest1Hex === '0'.repeat(256)
      && mysql.selectedRows.ICharQuest[1].completeQuest2Hex === '0'.repeat(256)
      && mysql.selectedRows.ICharQuest[0].lastModified === '2026-12-16 13:44:29'
      && mysql.selectedRows.ICharQuest[1].lastModified === '2026-12-16 14:31:23',
    JSON.stringify(mysql.selectedRows.ICharQuest.map((row) => [row.completeQuest1SqlNull, row.completeQuest1RawEmptyString])),
  );
  check(
    'E177-A044-mysql-quest-rows',
    sameJson(mysql.selectedRows.Quest.map((row) => row[0]), [1, 2, 5, 129, 2040])
      && sameJson(mysql.selectedRows.QuestItem.map((row) => row[0]), [10, 11])
      && mysql.selectedRows.Quester.length === 6
      && mysql.selectedRows.QuestMsg.length === 2
      && sameJson(mysql.selectedRows.emptyTables, ['NewQuest', 'NewQuestStep', 'Event']),
    mysql.selectedRows.Quest.map((row) => row[0]).join(','),
  );
  check(
    'E177-A045-live-event-empty',
    mysql.eventAndObjectInputs.event.rowCount === 0
      && mysql.eventAndObjectInputs.event.columns.length === 11
      && mysql.eventAndObjectInputs.event.files.length === 3
      && mysql.eventAndObjectInputs.event.files
        .every((file) => file.sha1 && /^[0-9a-f]{40}$/u.test(file.sha1))
      && mysql.eventAndObjectInputs.event.files.find((file) => file.extension === 'myd').bytes === 0
      && mysql.eventAndObjectInputs.event.files.find((file) => file.extension === 'myd').sha1
        === 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
    JSON.stringify(mysql.eventAndObjectInputs.event.files),
  );
  check(
    'E177-A046-live-spawngroup-event-zero',
    mysql.eventAndObjectInputs.spawnGroup.rows === 32069
      && mysql.eventAndObjectInputs.spawnGroup.eventIdCensus.rows === 32069
      && mysql.eventAndObjectInputs.spawnGroup.eventIdCensus.minEventId === 0
      && mysql.eventAndObjectInputs.spawnGroup.eventIdCensus.maxEventId === 0
      && mysql.eventAndObjectInputs.spawnGroup.eventIdCensus.nonZeroEventIdCount === 0
      && mysql.eventAndObjectInputs.questOverlapWithQstIds.length === 0,
    JSON.stringify(mysql.eventAndObjectInputs.spawnGroup.eventIdCensus),
  );
  check(
    'E177-A047-live-object-categories',
    mysql.eventAndObjectInputs.objectCensus.totalRows === 1204
      && mysql.eventAndObjectInputs.objectCensus.categories.reduce(
        (sum, row) => sum + row.count,
        0,
      ) === 1204
      && mysql.eventAndObjectInputs.objectCensus.categories.find((row) => row.category === 'door').count === 5
      && mysql.eventAndObjectInputs.objectCensus.categories.find((row) => row.category === 'barrier').count === 6,
    JSON.stringify(mysql.eventAndObjectInputs.objectCensus.categories),
  );
  check(
    'E177-A048-live-door-objects-joins',
    sameJson(
      mysql.eventAndObjectInputs.objectCensus.doorObjects.map((row) => row.objectId),
      [100000, 100003, 204000, 204001, 204002],
    )
      && mysql.eventAndObjectInputs.objectCensus.doorObjectSpawns.length === 8
      && mysql.eventAndObjectInputs.objectCensus.doorObjectSpawns.every((row) => row.eventId === 0)
      && sameJson(mysql.eventAndObjectInputs.objectCensus.doorJoinCounts, {
        objectSpawnRows: 8,
        uniqueDoorObjects: 5,
        missingSpawnGroupRows: 0,
      }),
    JSON.stringify(mysql.eventAndObjectInputs.objectCensus.doorJoinCounts),
  );
  check(
    'E177-A049-live-failed-joins',
    mysql.eventAndObjectInputs.objectCensus.joinFailCounts.checkedObjectSpawnRows === 2378
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.missingObjectRows === 1
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.missingSpawnGroupRows === 2
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.missingEdgeCount === 3
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows.length === 2
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows[0].objectSpawnId === 520002
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows[0].spawnGroupId === 5200809
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows[0].matchedObjectId === 520002
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows[0].matchedSpawnGroupId === null
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows[1].objectSpawnId === 9900000
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows[1].spawnGroupId === 990000
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows[1].objectId === 101
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows[1].matchedObjectId === null
      && mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows[1].matchedSpawnGroupId === null,
    JSON.stringify(mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows),
  );
  check(
    'E177-A050-live-npc-replay',
    sameJson(mysql.eventAndObjectInputs.npcReplay.rawCounts, [107559, 20, 1, 10, 10])
      && mysql.eventAndObjectInputs.npcReplay.replayRows.length === 21
      && mysql.eventAndObjectInputs.npcReplay.replayRows.filter((row) => row.questerId !== 0).length === 20
      && mysql.eventAndObjectInputs.npcReplay.replayRows.filter((row) => row.questProviderId !== 0).length === 1
      && mysql.eventAndObjectInputs.npcReplay.replayRows.every((row) => row.eventId === 0)
      && sameJson(
        mysql.eventAndObjectInputs.npcReplay.mobReplayRows,
        [50070, 50078, 50096, 50097, 50107, 50108, 50415],
      )
      && mysql.eventAndObjectInputs.npcReplay.missingSpawnGroup.totalRows === 107559
      && mysql.eventAndObjectInputs.npcReplay.missingSpawnGroup.missingRows === 2,
    JSON.stringify(mysql.eventAndObjectInputs.npcReplay.rawCounts),
  );
  check(
    'E177-A051-live-table-status',
    mysql.tableStatus.length === 6
      && mysql.tableStatus.find((row) => row.name === 'Event').rows === 0
      && mysql.tableStatus.find((row) => row.name === 'NewQuest').rows === 0
      && mysql.tableStatus.find((row) => row.name === 'NewQuestStep').rows === 0
      && mysql.tableStatus.find((row) => row.name === 'Quest').rows === 5
      && mysql.tableStatus.find((row) => row.name === 'Quest').dataLength === 205
      && mysql.tableStatus.find((row) => row.name === 'QuestItem').rows === 2
      && mysql.tableStatus.find((row) => row.name === 'QuestItem').dataLength === 130
      && mysql.tableStatus.find((row) => row.name === 'ICharQuest').rows === 2
      && mysql.tableStatus.find((row) => row.name === 'ICharQuest').dataLength === 628,
    mysql.tableStatus.map((row) => `${row.name}:${row.rows}/${row.dataLength}`).join(','),
  );
  check(
    'E177-A052-live-db-files',
    mysql.databaseFiles.length === 18
      && mysql.databaseFiles.every((file) => /^[0-9a-f]{40}$/u.test(file.sha1))
      && mysql.databaseFiles.find((file) => file.remotePath.endsWith('/Event.frm')).sha1
        === '9360aba6deb5dfa63a9657a2d939a7c5bb8528b5'
      && mysql.databaseFiles.find((file) => file.remotePath.endsWith('/Event.MYI')).sha1
        === '72eea3f112306bd925403fc7f1fce64e78014497'
      && mysql.databaseFiles.find((file) => file.remotePath.endsWith('/ICharQuest.frm')).sha1
        === '5f205f04a06a372aafb09e5f03abe666d1051869'
      && mysql.databaseFiles.find((file) => file.remotePath.endsWith('/ICharQuest.MYD')).sha1
        === 'f2638da7bc630df417f388e209a6058cbb140599',
    String(mysql.databaseFiles.length),
  );
  check(
    'E177-A053-live-processlist',
    mysql.processList.length === 1
      && mysql.processList[0].info === 'SHOW PROCESSLIST'
      && mysql.processList[0].command === 'Query',
    JSON.stringify(mysql.processList),
  );
  check(
    'E177-A054-readonly-capability-decisions',
    mysql.capabilityDecisions.deployedSchemaAndRowsConfirmedFromLiveReadOnlyCapture === true
      && mysql.capabilityDecisions.liveEventTableAndSpawnGroupEventIdsConfirmedEmpty === true
      && mysql.capabilityDecisions.liveDoorObjectsAndJoinsConfirmed === true
      && mysql.capabilityDecisions.sqlSaveAndSlotRoundTripStillOpen === true
      && mysql.capabilityDecisions.migrationHistoryStillOpen === true
      && mysql.capabilityDecisions.validEventCorpusStillOpen === true
      && mysql.capabilityDecisions.questEngineReplayStillOpen === true
      && mysql.capabilityDecisions.residualClosureEligible === false,
    JSON.stringify(mysql.capabilityDecisions),
  );
  check(
    'E177-A055-gate-summary',
    residualClosure.gates.length === 11
      && residualClosure.gates.filter((gate) => gate.status === 'closed').length === 3
      && residualClosure.gates.filter((gate) => gate.status === 'blocked').length === 8
      && gateById['E177-G01'].status === 'closed'
      && gateById['E177-G02'].status === 'closed'
      && gateById['E177-G03'].status === 'closed'
      && gateById['E177-G04'].status === 'blocked'
      && gateById['E177-G11'].blockedCode === 'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE',
    JSON.stringify(residualClosure.gates.map((gate) => [gate.id, gate.status])),
  );
  check(
    'E177-A056-residual-accounting',
    residualClosure.accounting.priorResidualCount === 39
      && residualClosure.accounting.evaluatedResidualCount === 39
      && gaps.length === 39
      && residualClosure.accounting.runtimeOpenCount === 39
      && residualClosure.accounting.runtimeClosedCount === 0
      && residualClosure.accounting.executableNowCount === 0
      && sameJson(residualClosure.accounting.residualsClosedByThisRound, []),
    JSON.stringify(residualClosure.accounting),
  );
  check(
    'E177-A057-residual-source-domain-counts',
    sameJson(residualClosure.accounting.sourceCounts, { E112: 18, E114: 21 })
      && residualClosure.accounting.domainCounts['camera-d3d'] === 8
      && residualClosure.accounting.domainCounts['door-event'] === 8
      && residualClosure.accounting.domainCounts['quest-db'] === 19
      && residualClosure.accounting.domainCounts['runtime-web'] === 4,
    JSON.stringify(residualClosure.accounting.domainCounts),
  );
  check(
    'E177-A058-all-residuals-open',
    gaps.every(
      (row) =>
        row.runtimeOpen === true
        && row.runtimeClosed === false
        && row.executableNow === false
        && row.closedByThisRound === false
        && row.openGateIds.length > 0,
    ),
    `${gaps.filter((row) => row.runtimeOpen && !row.runtimeClosed).length}/39`,
  );
  check(
    'E177-A059-all-residual-ids-exact',
    new Set(gaps.map((row) => row.id)).size === 39
      && gaps[0].id === 'E112-R01'
      && gaps[17].id === 'E112-R18'
      && gaps[18].id === 'E114-R01'
      && gaps[38].id === 'E114-R21',
    `${gaps[0].id}..${gaps.at(-1).id}`,
  );
  check(
    'E177-A060-no-stale-ssh-blocker',
    gaps.every(
      (row) =>
        row.priorBlockedCode !== 'RUNTIME-SSH-TRANSPORT-TIMEOUT'
        || row.blockedCode !== 'RUNTIME-SSH-TRANSPORT-TIMEOUT',
    )
      && !gaps.some((row) => row.blockedCode === 'RUNTIME-SSH-TRANSPORT-TIMEOUT')
      && !gaps.some((row) => /Connection timed out/u.test(row.blockedReason)),
    residualClosure.accounting.blockerCodeCensus,
  );
  check(
    'E177-A061-updated-cross-process-blocker',
    rowsById['E112-R17'].priorBlockedCode === 'RUNTIME-SSH-TRANSPORT-TIMEOUT'
      && rowsById['E112-R17'].blockedCode === 'RUNTIME-CROSS-PROCESS-CAPTURE-UNAVAILABLE'
      && rowsById['E112-R17'].blockerCodeChanged === true
      && rowsById['E112-R17'].openGateIds.includes('E177-G11')
      && rowsById['E112-R17'].runtimeOpen === true,
    JSON.stringify(rowsById['E112-R17']),
  );
  check(
    'E177-A062-updated-quest-write-blocker',
    rowsById['E114-R21'].priorBlockedCode === 'RUNTIME-SSH-TRANSPORT-TIMEOUT'
      && rowsById['E114-R21'].blockedCode === 'RUNTIME-WRITE-REPLAY-UNAVAILABLE'
      && rowsById['E114-R21'].blockerCodeChanged === true
      && rowsById['E114-R21'].openGateIds.includes('E177-G08')
      && rowsById['E114-R21'].openGateIds.includes('E177-G11')
      && rowsById['E114-R21'].runtimeOpen === true,
    JSON.stringify(rowsById['E114-R21']),
  );
  check(
    'E177-A063-updated-live-db-blockers',
    rowsById['E114-R02'].blockedCode === 'RUNTIME-DATABASE-REPLICA-UNAVAILABLE'
      && /deployed 17-column ICharQuest/u.test(rowsById['E114-R02'].blockedReason)
      && /twelve zero slots/u.test(rowsById['E114-R02'].blockedReason)
      && rowsById['E112-R13'].blockedCode === 'RUNTIME-VALID-CORPUS-UNAVAILABLE'
      && /Event=0 rows/u.test(rowsById['E112-R13'].blockedReason)
      && rowsById['E114-R19'].blockedCode === 'RUNTIME-QST-COMPILER-MISSING'
      && /QuestStepID remains null/u.test(rowsById['E114-R19'].blockedReason),
    `${rowsById['E114-R02'].blockedReason}|${rowsById['E112-R13'].blockedReason}|${rowsById['E114-R19'].blockedReason}`,
  );
  check(
    'E177-A064-residual-consumable-coverage',
    gaps.every(
      (row) =>
        Array.isArray(row.e149ConsumableRowIds)
        && row.e149ConsumableRowIds.length > 0
        && row.e149ConsumableRowIds.every((id) => /^E149-C\d{2}$/u.test(id)),
    )
      && gaps.every((row) => Array.isArray(row.offlineFixtureIds)),
    residualClosure.accounting.blockerCodeCensus,
  );
  check(
    'E177-A065-closure-decision-empty',
    residualClosure.closureDecision.outcome === 'no-runtime-residual-closed'
      && sameJson(residualClosure.closureDecision.residualsClosedByThisRound ?? [], [])
      && eventDoorCamera.closureVerdict.runtimeOpen === 39
      && eventDoorCamera.closureVerdict.runtimeClosed === 0
      && sameJson(eventDoorCamera.closureVerdict.residualsClosedByThisRound, []),
    residualClosure.closureDecision.outcome,
  );
  check(
    'E177-A066-domain-matrix',
    eventDoorCamera.domainMatrix.length === 4
      && eventDoorCamera.domainMatrix.every((entry) => entry.runtimeVerdict === 'all-open')
      && eventDoorCamera.domainMatrix.reduce((sum, entry) => sum + entry.residualCount, 0) === 39
      && eventDoorCamera.domainMatrix[0].namedEnumAlias === null
      && eventDoorCamera.domainMatrix[2].questStepId === null
      && sameJson(eventDoorCamera.domainMatrix[2].rowsToWrite, []),
    JSON.stringify(eventDoorCamera.domainMatrix.map((entry) => [entry.domain, entry.residualCount])),
  );
  check(
    'E177-A067-event-door-camera-gates',
    eventDoorCamera.gateSummary.total === 11
      && eventDoorCamera.gateSummary.closed === 3
      && eventDoorCamera.gateSummary.blocked === 8
      && sameJson(eventDoorCamera.gateSummary.closedIds, ['E177-G01', 'E177-G02', 'E177-G03'])
      && eventDoorCamera.gates.every((gate) => gate.blocking === (gate.status !== 'closed')),
    JSON.stringify(eventDoorCamera.gateSummary),
  );
  check(
    'E177-A068-implementation-requirements',
    staticPosition.implementationRequirements.length === 9
      && new Set(staticPosition.implementationRequirements.map((entry) => entry.id)).size === 9
      && staticPosition.implementationRequirements.every(
        (entry) =>
          entry.requirement.length > 20
          && entry.originalLocations.length > 0
          && entry.acceptance.length > 0,
      ),
    String(staticPosition.implementationRequirements.length),
  );
  check(
    'E177-A069-readonly-boundary',
    Object.entries(READONLY_BOUNDARY).every(([key, value]) =>
      key === 'verifierStaticOnly'
        || key === 'externalReadOnlyCapturePerformedBeforeVerifier'
        || key === 'liveReadOnlyCapturePresent'
        ? value === true
        : value === false),
    JSON.stringify(READONLY_BOUNDARY),
  );
  check(
    'E177-A070-no-absolute-temp-paths',
    ![staticPosition, liveEvidence, qstDbInput, eventDoorCamera, residualClosure]
      .some((document) => stableJson(document).includes('AppData')),
    'no-temp-absolute-paths',
  );

  const failures = records.filter((record) => !record.passed);
  if (failures.length > 0) {
    throw new E177Error(
      'artifact-invariant-failed',
      JSON.stringify(failures),
    );
  }
  return {
    records,
    assertions: {
      total: records.length,
      passed: records.length,
      failed: 0,
      uniqueIds: seen.size,
    },
    totals: {
      rawCaptures: 2,
      residualCount: gaps.length,
      runtimeOpenCount: gaps.filter((row) => row.runtimeOpen).length,
      runtimeClosedCount: gaps.filter((row) => row.runtimeClosed).length,
      residualsClosedByThisRound: [],
      gateTotal: residualClosure.gates.length,
      gateClosed: residualClosure.gates.filter((gate) => gate.status === 'closed').length,
      gateBlocked: residualClosure.gates.filter((gate) => gate.status === 'blocked').length,
      qstSteps: qstStatic.summary.stepCount,
      qstQuestStepIds: null,
      eventRows: mysql.counts['NewWorld.Event'],
      spawnGroupRows: mysql.counts['NewWorld.SpawnGroup'],
      spawnGroupNonZeroEventIds: mysql.eventAndObjectInputs.spawnGroup.eventIdCensus.nonZeroEventIdCount,
      doorObjects: mysql.eventAndObjectInputs.objectCensus.doorObjects.length,
      failedJoinRows: mysql.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows.length,
      implementationRequirements: staticPosition.implementationRequirements.length,
    },
  };
}

const OUTPUT_LOGICAL_ROOT = 'gayax-web/output/reverse-e177-runtime-residual-a';

function artifactIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  const name = path.posix.basename(relativePath);
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: RAW_CAPTURE_NAMES.includes(name) ? rawLineCount(text) : lineCount(text),
    sha256: sha256(buffer),
  };
}

export function buildManifestDocument({
  files,
  invariants,
  gates,
}) {
  return {
    ...artifactBase('manifest.json', 'manifest'),
    purpose: 'Bind the seven non-manifest E177 artifacts by byte length, physical line count and SHA-256 while excluding the manifest hash from itself.',
    readonlyBoundary: READONLY_BOUNDARY,
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    rawCaptureFiles: [...RAW_CAPTURE_NAMES],
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    files,
    assertions: invariants.assertions,
    totals: invariants.totals,
    gates: {
      total: gates.length,
      closed: gates.filter((gate) => gate.status === 'closed').length,
      blocked: gates.filter((gate) => gate.status === 'blocked').length,
      closedIds: gates.filter((gate) => gate.status === 'closed').map((gate) => gate.id),
      blockedIds: gates.filter((gate) => gate.status === 'blocked').map((gate) => gate.id),
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

export function buildArtifacts({
  rootDirectory = REPO_ROOT,
  captureDirectory = DEFAULT_OUTPUT_DIRECTORY,
  serverHome,
} = {}) {
  const upstream = loadUpstreamDocuments(rootDirectory);
  const client = verifyClientBinary(rootDirectory);
  const resolvedServerHome = serverHome
    ? {
      absolutePath: path.resolve(serverHome),
      resolution: 'argument-override',
    }
    : resolveServerHome(rootDirectory);
  const serverFiles = verifyOriginalServerFiles(resolvedServerHome.absolutePath);
  const resolvedCaptureDirectory = path.resolve(captureDirectory);
  const raw = verifyRawCaptures(resolvedCaptureDirectory);

  const staticPosition = buildStaticOriginalPositionDocument({
    upstream,
    client,
    serverFiles,
    serverHome: resolvedServerHome.absolutePath,
  });
  const liveEvidence = buildLiveSshEvidenceDocument({ raw });
  const qstDbInput = buildQstDbReplayInputDocument({ raw, staticPosition });
  const gates = buildGateMatrix({ raw });
  const residualClosure = buildResidualClosureMatrix({ upstream, gates });
  const eventDoorCamera = buildEventDoorCameraMatrixDocument({
    staticPosition,
    liveSsh: liveEvidence,
    qstDb: qstDbInput,
    gates,
    residualClosure,
  });
  const invariants = verifyArtifactInvariants({
    staticPosition,
    liveEvidence,
    qstDbInput,
    eventDoorCamera,
    residualClosure,
  });

  for (const name of RAW_CAPTURE_NAMES) {
    assertNoSecretPatterns(raw.rawTexts[name], `raw-capture/${name}`);
  }

  const contentDocuments = {
    'static-original-position.json': staticPosition,
    'live-ssh-evidence.json': liveEvidence,
    'qst-db-replay-input.json': qstDbInput,
    'event-door-camera-matrix.json': eventDoorCamera,
    'residual-closure-matrix.json': residualClosure,
  };
  const expectedTexts = {};
  const expectedBuffers = {};
  const nonManifestIdentities = {};

  for (const name of RAW_CAPTURE_NAMES) {
    const buffer = fs.readFileSync(path.join(resolvedCaptureDirectory, name));
    expectedBuffers[name] = buffer;
    expectedTexts[name] = buffer.toString('utf8');
    nonManifestIdentities[name] = {
      kind: 'raw-capture',
      bytes: buffer.length,
      lines: rawLineCount(expectedTexts[name]),
      sha256: sha256(buffer),
    };
  }
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, `output/${name}`);
    const buffer = Buffer.from(text, 'utf8');
    expectedTexts[name] = text;
    expectedBuffers[name] = buffer;
    nonManifestIdentities[name] = {
      kind: 'content-json',
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    };
  }

  const manifestDocument = buildManifestDocument({
    files: nonManifestIdentities,
    invariants,
    gates,
  });
  const manifestText = stableJson(manifestDocument);
  assertNoSecretPatterns(manifestText, 'output/manifest.json');
  const manifestBuffer = Buffer.from(manifestText, 'utf8');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = manifestBuffer;

  return {
    expectedTexts,
    expectedBuffers,
    contentDocuments,
    manifestDocument,
    invariants,
    gates,
    inputPins: upstream.pins,
    raw: {
      files: raw.files,
      ssh: raw.ssh,
      mysql: raw.mysql,
    },
    serverHomeResolution: resolvedServerHome.resolution,
  };
}

export function inspectOutputDirectory(outputDirectory) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: null,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-a-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  const entryNames = directoryEntries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: directoryEntries
      .filter(
        (entry) =>
          OUTPUT_NAMES.includes(entry.name)
          && (entry.isSymbolicLink() || !entry.isFile()),
      )
      .map((entry) => entry.name),
    missingExpectedEntries: OUTPUT_NAMES.filter((name) => !entryNames.includes(name)),
  };
}

export function rejectUnsafeOutputShape(shape) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E177Error(
      shape.directoryError ?? 'output-shape-violation',
      JSON.stringify(shape),
    );
  }
}

export function verifyExpectedOutputs(
  outputDirectory,
  expectedTexts,
  expectedBuffers = null,
) {
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new E177Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E177Error('unexpected-output-entries', JSON.stringify(shape.unexpectedEntries));
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E177Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E177Error('missing-output-entries', JSON.stringify(shape.missingExpectedEntries));
  }
  const entries = OUTPUT_NAMES.map((name) => {
    const buffer = fs.readFileSync(path.join(outputDirectory, name));
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    const expectedBuffer = expectedBuffers?.[name]
      ?? Buffer.from(expectedTexts[name], 'utf8');
    const isJson = JSON_NAMES.has(name);
    let stable = true;
    if (isJson) {
      const parsed = JSON.parse(text);
      stable = stableJson(parsed) === expectedTexts[name];
    }
    return {
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
      matched: buffer.equals(expectedBuffer) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E177Error('output-content-mismatch', JSON.stringify(mismatches));
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
  };
}

const JSON_NAMES = new Set(JSON_OUTPUT_NAMES);

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) return args[0];
  throw new E177Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  const modeArgument = assertSupportedArguments(process.argv.slice(2));
  const writeMode = modeArgument === '--write';
  const outputDirectory = process.env.GAYAX_E177_OUTPUT_DIR
    ? path.resolve(process.env.GAYAX_E177_OUTPUT_DIR)
    : DEFAULT_OUTPUT_DIRECTORY;
  const initialShape = inspectOutputDirectory(outputDirectory);
  rejectUnsafeOutputShape(initialShape);
  if (!writeMode && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)) {
    throw new E177Error('readback-incomplete', JSON.stringify(initialShape));
  }
  const built = buildArtifacts();
  if (writeMode) {
    fs.mkdirSync(outputDirectory, { recursive: true });
    rejectUnsafeOutputShape(inspectOutputDirectory(outputDirectory));
    for (const name of OUTPUT_NAMES) {
      fs.writeFileSync(path.join(outputDirectory, name), built.expectedBuffers[name]);
    }
  }
  const readback = verifyExpectedOutputs(
    outputDirectory,
    built.expectedTexts,
    built.expectedBuffers,
  );
  const outputIdentity = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      artifactIdentity(
        `${OUTPUT_LOGICAL_ROOT}/${name}`,
        built.expectedBuffers[name],
      ),
    ]),
  );
  const manifestIdentity = outputIdentity['manifest.json'];
  const result = {
    mode: writeMode ? 'write' : 'readback',
    evidenceId: ROUND.evidenceId,
    parentEvidenceId: ROUND.parentEvidenceId,
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    assertions: built.invariants.assertions,
    readback: {
      checked: readback.checked,
      matched: readback.matched,
      entries: readback.entries,
      manifestSelfExcluded: true,
    },
    files: outputIdentity,
    manifest: {
      bytes: manifestIdentity.bytes,
      lines: manifestIdentity.lines,
      sha256: manifestIdentity.sha256,
    },
    totals: built.invariants.totals,
    gateSummary: {
      total: built.gates.length,
      closed: built.gates.filter((gate) => gate.status === 'closed').length,
      blocked: built.gates.filter((gate) => gate.status === 'blocked').length,
    },
    gates: built.gates.map((gate) => ({
      id: gate.id,
      gate: gate.gate,
      status: gate.status,
      blocking: gate.blocking,
      blockedCode: gate.blockedCode,
    })),
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
  process.stdout.write(stableJson(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  runMain();
}
