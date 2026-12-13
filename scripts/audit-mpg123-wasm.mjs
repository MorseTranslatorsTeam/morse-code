import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import * as yenc from 'simple-yenc';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const rebuiltIndex = args.indexOf('--rebuilt');
const rebuiltPath = rebuiltIndex === -1 ? undefined : args[rebuiltIndex + 1];

if (rebuiltIndex !== -1 && !rebuiltPath) {
  throw new Error('--rebuilt requires a path to an upstream EmscriptenWasm.tmp.js file');
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function extractPublishedWasm() {
  const entry = fileURLToPath(import.meta.resolve('mpg123-decoder'));
  const modulePath = join(dirname(entry), 'src', 'EmscriptenWasm.js');
  const { default: EmscriptenWASM } = await import(pathToFileURL(modulePath));
  new EmscriptenWASM({});
  if (typeof EmscriptenWASM.wasm !== 'string') {
    throw new Error('Published EmscriptenWASM.js did not expose a dynEncode payload');
  }
  const compressed = yenc.decode(EmscriptenWASM.wasm);
  return inflateRawSync(compressed);
}

function extractRebuiltWasm(path) {
  const text = readFileSync(path, 'latin1');
  const match = text.match(/Module\["wasm"\] = base64Decode\("([^"]+)"\)/u);
  if (!match) {
    throw new Error(`No base64 WebAssembly payload found in ${path}`);
  }
  return Buffer.from(match[1], 'base64');
}

const published = await extractPublishedWasm();
const report = {
  published: {
    bytes: published.length,
    sha256: sha256(published)
  }
};

if (rebuiltPath) {
  const rebuilt = extractRebuiltWasm(rebuiltPath);
  report.rebuilt = {
    path: resolve(rebuiltPath),
    bytes: rebuilt.length,
    sha256: sha256(rebuilt)
  };
  report.identical = published.equals(rebuilt);
  if (!report.identical) process.exitCode = 1;
}

console.log(JSON.stringify(report, null, 2));
console.log(`published WASM source: mpg123-decoder package under ${root}`);
