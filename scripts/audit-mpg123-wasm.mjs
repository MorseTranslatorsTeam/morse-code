import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import * as yenc from 'simple-yenc';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const EXPECTED_AUDIT = Object.freeze({
  packageName: 'mpg123-decoder',
  version: '1.0.3',
  bytes: 99479,
  sha256: 'f0e9e8848367320ccb757e4092f0d6809668cfe38f43139d47b447151d7dff6b',
  wasmHeaderHex: '0061736d01000000'
});

export function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function readWasmHeaderHex(bytes) {
  return Buffer.from(bytes.subarray(0, 8)).toString('hex');
}

export async function extractPublishedWasm() {
  const entry = fileURLToPath(import.meta.resolve('mpg123-decoder'));
  const packageDir = dirname(entry);
  const pkg = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
  const modulePath = join(packageDir, 'src', 'EmscriptenWasm.js');
  const { default: EmscriptenWASM } = await import(pathToFileURL(modulePath));
  new EmscriptenWASM({});
  if (typeof EmscriptenWASM.wasm !== 'string') {
    throw new Error('Published EmscriptenWASM.js did not expose a dynEncode payload');
  }
  const compressed = yenc.decode(EmscriptenWASM.wasm);
  return {
    version: pkg.version,
    wasm: inflateRawSync(compressed)
  };
}

export function extractRebuiltWasm(path) {
  const text = readFileSync(path, 'latin1');
  const match = text.match(/Module\["wasm"\] = base64Decode\("([^"]+)"\)/u);
  if (!match) {
    throw new Error(`No base64 WebAssembly payload found in ${path}`);
  }
  return Buffer.from(match[1], 'base64');
}

export function verifyPublishedWasm({ version, wasm }, expected = EXPECTED_AUDIT) {
  const bytes = Buffer.isBuffer(wasm) ? wasm : Buffer.from(wasm);
  const actualSha256 = sha256(bytes);
  const actualHeaderHex = readWasmHeaderHex(bytes);
  const failures = [];

  if (version !== expected.version) {
    failures.push(`Expected ${expected.packageName} version ${expected.version}, got ${version}`);
  }
  if (bytes.length < 8 || actualHeaderHex !== expected.wasmHeaderHex) {
    failures.push(
      `Invalid WASM magic/version header: expected ${expected.wasmHeaderHex}, got ${actualHeaderHex}`
    );
  }
  if (bytes.length !== expected.bytes) {
    failures.push(`Expected WASM size ${expected.bytes} bytes, got ${bytes.length}`);
  }
  if (actualSha256 !== expected.sha256) {
    failures.push(`Expected WASM SHA-256 ${expected.sha256}, got ${actualSha256}`);
  }

  return {
    ok: failures.length === 0,
    failures,
    published: {
      version,
      bytes: bytes.length,
      sha256: actualSha256,
      wasmHeaderHex: actualHeaderHex
    }
  };
}

export async function runAudit({ rebuiltPath, expected = EXPECTED_AUDIT, published } = {}) {
  const resolvedPublished = published ?? (await extractPublishedWasm());
  const verification = verifyPublishedWasm(resolvedPublished, expected);
  const failures = [...verification.failures];
  const report = {
    expected: {
      version: expected.version,
      bytes: expected.bytes,
      sha256: expected.sha256,
      wasmHeaderHex: expected.wasmHeaderHex
    },
    published: verification.published,
    verified: verification.ok
  };

  if (rebuiltPath) {
    const rebuilt = extractRebuiltWasm(rebuiltPath);
    const publishedBuffer = Buffer.isBuffer(resolvedPublished.wasm)
      ? resolvedPublished.wasm
      : Buffer.from(resolvedPublished.wasm);
    report.rebuilt = {
      path: resolve(rebuiltPath),
      bytes: rebuilt.length,
      sha256: sha256(rebuilt)
    };
    report.identical = publishedBuffer.equals(rebuilt);
    if (!report.identical) {
      failures.push(
        `Rebuilt WASM (${report.rebuilt.sha256}) does not match published WASM (${report.published.sha256})`
      );
    }
  }

  if (failures.length > 0) {
    report.failures = failures;
  }

  return {
    ok: failures.length === 0,
    report
  };
}

async function main() {
  const args = process.argv.slice(2);
  const rebuiltIndex = args.indexOf('--rebuilt');
  const rebuiltPath = rebuiltIndex === -1 ? undefined : args[rebuiltIndex + 1];

  if (rebuiltIndex !== -1 && !rebuiltPath) {
    throw new Error('--rebuilt requires a path to an upstream EmscriptenWasm.tmp.js file');
  }

  const { ok, report } = await runAudit({ rebuiltPath });
  console.log(JSON.stringify(report, null, 2));
  console.log(`published WASM source: mpg123-decoder@${report.published.version} under ${root}`);

  if (!ok) {
    for (const failure of report.failures ?? []) {
      console.error(`FAIL: ${failure}`);
    }
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
