#!/usr/bin/env node

import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  RF_W073_ARTIFACT_NAMES,
  RF_W073_GENERATED_AT,
  RF_W073_OUTPUT_RELATIVE_PATH,
  RF_W073_WORK_ITEM,
  buildRfW073QaArtifacts,
  loadRfW073HttpBaseline,
  loadRfW073InputPins,
  sha256,
  verifyRfW073Directory,
  writeRfW073ArtifactsAtomically,
} from '../src/rf-w073-zone-selector-runtime-authority-qa.js';
import { createApplication } from '../src/server.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.dirname(webRoot);

export const RF_W073_QA_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/qa-rf-w073-zone-selector-runtime-authority.mjs';
export const RF_W073_DEFAULT_OUTPUT_DIRECTORY = path.join(
  repoRoot,
  ...RF_W073_OUTPUT_RELATIVE_PATH.split('/'),
);

async function httpRequest(baseUrl, route, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const buffer = Buffer.from(await response.arrayBuffer());
  let data = null;
  if (buffer.length > 0) {
    try {
      data = JSON.parse(buffer.toString('utf8'));
    } catch (error) {
      throw new Error(`RF-W073 HTTP response is not JSON: ${route}: ${error.message}`);
    }
  }
  return { status: response.status, rawBytes: buffer, data };
}

export async function captureLiveRfW073Responses() {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const username = `w073qa_${randomBytes(5).toString('hex')}`;
  const password = randomBytes(18).toString('base64url');
  try {
    const registration = await httpRequest(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username,
        displayName: 'RF-W073 loopback QA',
        password,
      },
    });
    if (registration.status !== 201 || typeof registration.data?.token !== 'string') {
      throw new Error(
        `RF-W073 loopback registration failed: status=${registration.status}`,
      );
    }
    const token = registration.data.token;
    const [clientMap, worlds] = await Promise.all([
      httpRequest(baseUrl, '/api/client-map', { token }),
      httpRequest(baseUrl, '/api/worlds', { token }),
    ]);
    if (clientMap.status !== 200 || worlds.status !== 200) {
      throw new Error(
        `RF-W073 HTTP capture failed: clientMap=${clientMap.status}, worlds=${worlds.status}`,
      );
    }
    return {
      clientMap: {
        status: clientMap.status,
        rawBytes: clientMap.rawBytes,
        data: clientMap.data,
      },
      worlds: {
        status: worlds.status,
        rawBytes: worlds.rawBytes,
        data: worlds.data,
      },
      boundary: {
        dbPath: ':memory:',
        bindHost: '127.0.0.1',
        credentialsPersisted: false,
        tokenPersisted: false,
      },
    };
  } finally {
    await app.close();
  }
}

function parseGeneratedAt(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error('--generated-at requires an ISO timestamp');
  }
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    throw new Error(`invalid --generated-at timestamp: ${value}`);
  }
  return new Date(timestamp).toISOString();
}

export function parseRfW073CliArgs(
  argv,
  {
    cwd = process.cwd(),
    defaultOutputDirectory = RF_W073_DEFAULT_OUTPUT_DIRECTORY,
  } = {},
) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  if (argv.length === 1 && (argv[0] === '--help' || argv[0] === '-h')) {
    return {
      mode: 'help',
      outputDirectory: path.resolve(defaultOutputDirectory),
      generatedAt: RF_W073_GENERATED_AT,
    };
  }
  let mode = null;
  let generatedAt = RF_W073_GENERATED_AT;
  let outputDirectory = null;
  let seenGeneratedAt = false;
  let seenOutput = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      throw new Error('--help cannot be combined with other arguments');
    }
    if (argument === '--write' || argument === '--verify') {
      if (mode !== null) throw new Error('multiple execution modes are not allowed');
      mode = argument === '--write' ? 'write' : 'verify';
      continue;
    }
    if (argument === '--generated-at') {
      if (seenGeneratedAt) throw new Error('duplicate --generated-at');
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('--generated-at requires a value');
      }
      generatedAt = parseGeneratedAt(value);
      seenGeneratedAt = true;
      index += 1;
      continue;
    }
    if (argument === '--output') {
      if (seenOutput) throw new Error('duplicate --output');
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('--output requires a directory');
      }
      outputDirectory = path.resolve(cwd, value);
      seenOutput = true;
      index += 1;
      continue;
    }
    throw new Error(`unsupported argument: ${argument}`);
  }
  return {
    mode: mode ?? 'verify',
    outputDirectory: outputDirectory ?? path.resolve(defaultOutputDirectory),
    generatedAt,
  };
}

export function rfW073HelpText() {
  return [
    'RF-W073 map selector/runtime-authority recomputable QA',
    '',
    `Usage:`,
    `  node ${RF_W073_QA_SCRIPT_RELATIVE_PATH} --write [--output <dir>] [--generated-at <iso>]`,
    `  node ${RF_W073_QA_SCRIPT_RELATIVE_PATH} --verify [--output <dir>] [--generated-at <iso>]`,
    `  node ${RF_W073_QA_SCRIPT_RELATIVE_PATH} --help`,
    '',
    'Options:',
    '  --write                 Recompute loopback HTTP comparison and atomically write the 4-file exact-set',
    '  --verify                Recompute and byte-verify the 4-file exact-set without writing',
    '  --output <dir>          Override output directory',
    '  --generated-at <iso>    Override deterministic generatedAt timestamp',
    '  --help, -h              Show help',
    '',
    `Exact-set: ${RF_W073_ARTIFACT_NAMES.join(', ')}`,
    '',
  ].join('\n');
}

export async function runRfW073QaCli(argv, io = {}) {
  const options = parseRfW073CliArgs(argv, {
    cwd: io.cwd ?? process.cwd(),
    defaultOutputDirectory:
      io.defaultOutputDirectory ?? RF_W073_DEFAULT_OUTPUT_DIRECTORY,
  });
  if (options.mode === 'help') {
    return {
      exitCode: 0,
      stdout: rfW073HelpText(),
      stderr: '',
      result: { mode: 'help' },
    };
  }
  try {
    const inputPins = loadRfW073InputPins();
    const { baseline } = loadRfW073HttpBaseline();
    const live = await captureLiveRfW073Responses();
    const built = buildRfW073QaArtifacts({
      generatedAt: options.generatedAt,
      newClientMap: live.clientMap.data,
      newWorlds: live.worlds.data,
      newClientMapRawBytes: live.clientMap.rawBytes,
      newWorldsRawBytes: live.worlds.rawBytes,
      inputPins,
      baseline,
    });
    if (options.mode === 'write') {
      writeRfW073ArtifactsAtomically(
        options.outputDirectory,
        built.buffers,
      );
    }
    const mismatches = verifyRfW073Directory(
      options.outputDirectory,
      built.buffers,
    );
    if (mismatches.length > 0) {
      return {
        exitCode: 1,
        stdout: '',
        stderr: `RF-W073 artifact verification failed: ${JSON.stringify(mismatches)}\n`,
        result: null,
      };
    }
    const manifestBuffer = built.buffers['manifest.json'];
    const result = {
      workItem: RF_W073_WORK_ITEM,
      mode: options.mode,
      generatedAt: options.generatedAt,
      outputDirectory: options.outputDirectory,
      exactSet: [...RF_W073_ARTIFACT_NAMES],
      assertions: built.report.assertions,
      httpComparison: {
        clientMapOldCanonicalSha256:
          built.comparison.fieldComparison.clientMap.oldCanonicalSha256,
        clientMapStrippedNewCanonicalSha256:
          built.comparison.fieldComparison.clientMap.strippedNewCanonicalSha256,
        worldsOldCanonicalSha256:
          built.comparison.fieldComparison.worlds.oldCanonicalSha256,
        worldsStrippedNewCanonicalSha256:
          built.comparison.fieldComparison.worlds.strippedNewCanonicalSha256,
        conclusion: built.comparison.fieldComparison.conclusion,
      },
      manifest: {
        bytes: manifestBuffer.length,
        sha256: sha256(manifestBuffer),
      },
    };
    return {
      exitCode: 0,
      stdout: `${JSON.stringify(result, null, 2)}\n`,
      stderr: '',
      result,
    };
  } catch (error) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `${error?.name ?? 'Error'}: ${error?.message ?? String(error)}\n`,
      result: null,
    };
  }
}

async function main() {
  const outcome = await runRfW073QaCli(process.argv.slice(2));
  if (outcome.stdout) process.stdout.write(outcome.stdout);
  if (outcome.stderr) process.stderr.write(outcome.stderr);
  process.exitCode = outcome.exitCode;
}

const isDirectExecution = process.argv[1]
  && path.resolve(process.argv[1]).toLowerCase() === path.resolve(scriptPath).toLowerCase();
if (isDirectExecution) {
  main();
}
