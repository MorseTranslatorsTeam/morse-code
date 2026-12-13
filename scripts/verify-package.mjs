import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const node = process.execPath;
const tsc = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
const fixture = join(root, 'tests', 'fixtures', 'mp3', 'spanish-enye-128.mp3');
const packDirectory = mkdtempSync(join(tmpdir(), 'morsetranslators-pack-'));
const baseDirectory = mkdtempSync(join(tmpdir(), 'morsetranslators-base-'));
const peerDirectory = mkdtempSync(join(tmpdir(), 'morsetranslators-peer-'));

function write(path, contents) {
  writeFileSync(path, contents.endsWith('\n') ? contents : `${contents}\n`);
}

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function createConsumer(directory) {
  write(
    join(directory, 'package.json'),
    JSON.stringify(
      { name: 'morsetranslators-consumer-check', private: true, type: 'module' },
      null,
      2
    )
  );
}

function installTarball(directory, tarball, extra = []) {
  copyFileSync(tarball, join(directory, 'package.tgz'));
  run(
    npm,
    ['install', '--ignore-scripts', '--no-audit', '--no-fund', './package.tgz', ...extra],
    directory
  );
}

function typecheck(directory, file, moduleResolution) {
  const common = [
    '--strict',
    '--noEmit',
    '--target',
    'ES2022',
    '--moduleResolution',
    moduleResolution,
    '--skipLibCheck',
    'false',
    file
  ];
  const args =
    moduleResolution === 'Bundler'
      ? ['--module', 'ESNext', ...common]
      : ['--module', 'NodeNext', ...common];
  execFileSync(tsc, args, { cwd: directory, stdio: 'inherit' });
}

try {
  const output = execFileSync(
    npm,
    ['pack', '--json', '--ignore-scripts', '--pack-destination', packDirectory],
    { cwd: root, encoding: 'utf8' }
  );
  const [pack] = JSON.parse(output.slice(output.indexOf('['), output.lastIndexOf(']') + 1));
  assert(pack, 'npm pack did not return package metadata');
  assert.equal(pack.version, '2.0.0', 'Packed tarball version must be 2.0.0');
  const tarball = join(packDirectory, pack.filename);
  const paths = new Set(pack.files.map(file => file.path));

  for (const expected of [
    'package.json',
    'README.md',
    'LICENSE',
    'CHANGELOG.md',
    'THIRD_PARTY_NOTICES.md',
    'third-party/mpg123-COPYING.txt',
    'docs/migration-2.0.md',
    'docs/phase-6-5-licensing-evidence.md',
    'docs/phase-6-6-lgpl-wasm-audit.md',
    'dist/index.js',
    'dist/index.d.ts',
    'dist/alphabet.js',
    'dist/profiles.js',
    'dist/profiles.d.ts',
    'dist/operational-signals.js',
    'dist/operational-signals.d.ts',
    'dist/prosigns.js',
    'dist/prosigns.d.ts',
    'dist/audio/types.d.ts',
    'dist/audio/timing.d.ts',
    'dist/audio/wav.d.ts',
    'dist/audio/decoder/audio-decoder.d.ts',
    'dist/audio/decoder/auto-decoder.d.ts',
    'dist/adapters/mp3/index.d.ts',
    'dist/adapters/mp3/index.js',
    'dist/adapters/mp3/browser.d.ts',
    'dist/adapters/mp3/browser.js',
    'dist/adapters/mp3/common.d.ts'
  ]) {
    assert(paths.has(expected), `Tarball is missing ${expected}`);
  }
  for (const path of paths) {
    for (const forbidden of ['tests/', 'review-draft/', 'src/', 'examples/', 'scripts/']) {
      assert(!path.startsWith(forbidden), `Tarball includes ${path}`);
    }
    if (path.startsWith('docs/')) {
      assert(
        path === 'docs/migration-2.0.md' ||
          path === 'docs/phase-6-5-licensing-evidence.md' ||
          path === 'docs/phase-6-6-lgpl-wasm-audit.md',
        `Tarball includes unexpected documentation: ${path}`
      );
    }
    assert(!path.endsWith('.wasm'), `Tarball bundles unexpected WASM: ${path}`);
  }
  for (const file of pack.files) {
    if (!file.path.startsWith('dist/') || !file.path.endsWith('.js')) continue;
    assert(
      paths.has(file.path.replace(/\.js$/u, '.d.ts')),
      `Tarball is missing the declaration for ${file.path}`
    );
  }

  const packedPackage = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(packedPackage.version, '2.0.0', 'Candidate package version must be 2.0.0');
  assert.deepEqual(Object.keys(packedPackage.exports), [
    '.',
    './mp3',
    './mp3/node',
    './mp3/browser'
  ]);

  createConsumer(baseDirectory);
  installTarball(baseDirectory, tarball);
  assert(
    !existsSync(join(baseDirectory, 'node_modules', 'mpg123-decoder')),
    'Optional MP3 peer must not be installed automatically'
  );
  copyFileSync(fixture, join(baseDirectory, 'spanish-enye-128.mp3'));

  write(
    join(baseDirectory, 'resolution.mjs'),
    `import assert from 'node:assert/strict';

const mp3 = import.meta.resolve('morsetranslators/mp3');
const nodeEntry = import.meta.resolve('morsetranslators/mp3/node');
const browserEntry = import.meta.resolve('morsetranslators/mp3/browser');
assert.match(mp3, /dist\\/adapters\\/mp3\\/index\\.js$/u);
assert.match(nodeEntry, /dist\\/adapters\\/mp3\\/index\\.js$/u);
assert.match(browserEntry, /dist\\/adapters\\/mp3\\/browser\\.js$/u);
console.log('default resolution:', mp3);
`
  );
  write(
    join(baseDirectory, 'browser-resolution.mjs'),
    `import assert from 'node:assert/strict';

const mp3 = import.meta.resolve('morsetranslators/mp3');
assert.match(mp3, /dist\\/adapters\\/mp3\\/browser\\.js$/u);
console.log('browser condition resolution:', mp3);
`
  );
  run(node, ['resolution.mjs'], baseDirectory);
  run(node, ['--conditions=browser', 'browser-resolution.mjs'], baseDirectory);

  write(
    join(baseDirectory, 'consumer.mjs'),
    `import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  createMorseTiming,
  decode,
  decodeCandidates,
  decodeWav,
  decodeWavAuto,
  encode,
  encodeOperationalSignal,
  encodeProsign,
  generateWav,
  getAlphabet,
  getMorseCode,
  getOperationalSignal,
  getProfile,
  getProsign,
  listProfiles,
  normalizeText
} from 'morsetranslators';

assert.equal(normalizeText('  Cafe\\u0301  '), 'Café');
assert.equal(encode('Cafe\\u0301'), '-.-. .- ..-. ..-..');
assert.equal(decode(encode('SOS')), 'SOS');
assert.equal(encodeOperationalSignal('Invitation to transmit'), '-.-');
assert.equal(getOperationalSignal('end of transmission'), undefined);
assert.equal(getOperationalSignal('cross').code, '.-.-.');
assert.equal(encodeProsign('AR'), '.-.-.');
assert.equal(getProsign('SK').code, '...-.-');
assert.equal(
  getProsign('HH').meaning,
  'Error in sending; repeat the word where the error occurred, then continue.'
);
assert.equal(getMorseCode('e\\u0301'), '..-..');
assert.throws(() => encode('A😀B'), error => error instanceof RangeError && /U\\+1F600/u.test(error.message));
assert.equal(getProfile('spanish').alphabet.Ñ, '--.--');
assert.equal(getProfile('international').aliases['×'], 'X');
assert.equal(listProfiles().length, 6);
assert.equal(getAlphabet({ profile: 'spanish' }).Ñ, '--.--');
assert.equal(getMorseCode('ñ', { profile: 'spanish' }), '--.--');
assert.equal(encode('Mañana', { profile: 'spanish' }), '-- .- --.-- .- -. .-');
assert.equal(decode('--.--', { profile: 'spanish' }), 'Ñ');
assert.equal(encode('&', { profile: 'extended-punctuation' }), '.-...');
assert.deepEqual(decodeCandidates('--.--', { profile: 'spanish' })[0].characters, ['Ñ']);
assert.equal(createMorseTiming('Ñ', { profile: 'spanish', wpm: 20 }).segments.length, 9);
const profileWav = generateWav('Mañana', { profile: 'spanish', wpm: 20, sampleRate: 8000 });
assert.equal(decodeWav(profileWav, { profile: 'spanish', wpm: 20 }).text, 'MAÑANA');
const automatic = decodeWavAuto(profileWav, { profile: 'spanish', minWpm: 19, maxWpm: 21 });
assert.equal(automatic.status, 'decoded');
assert.equal(automatic.text, 'MAÑANA');

const { decodeMp3 } = await import('morsetranslators/mp3');
const { decodeMp3: decodeMp3Node } = await import('morsetranslators/mp3/node');
const { decodeMp3: decodeMp3Browser } = await import('morsetranslators/mp3/browser');
const mp3 = new Uint8Array(await readFile('spanish-enye-128.mp3'));
const missingPeer = /MP3 support requires the optional mpg123-decoder package/u;
await assert.rejects(decodeMp3(mp3), missingPeer);
await assert.rejects(decodeMp3Node(mp3), missingPeer);
await assert.rejects(decodeMp3Browser(mp3), /MP3 browser adapter requires Web Worker support/u);
console.log('no-peer runtime checks passed');
`
  );
  run(node, ['consumer.mjs'], baseDirectory);

  write(
    join(baseDirectory, 'consumer.ts'),
    `import {
  createMorseTiming,
  decode,
  decodeCandidates,
  decodeWav,
  decodeWavAuto,
  encode,
  encodeOperationalSignal,
  encodeProsign,
  generateWav,
  getAlphabet,
  getMorseCode,
  getOperationalSignal,
  getProfile,
  getProsign,
  listProfiles,
  type MorseAutoDecodeResult,
  type MorseDecodeCandidate,
  type MorseOperationalSignal,
  type MorseProfile,
  type MorseProfileId,
  type MorseProfileOptions,
  type MorseProsign,
  type MorseTimingOptions,
  type MorseTimingResult,
  type MorseWavOptions
} from 'morsetranslators';
import {
  decodeMp3,
  decodeMp3Auto,
  decodeMp3Morse,
  type Mp3AudioData,
  type Mp3Integrity,
  type Mp3Limits
} from 'morsetranslators/mp3';
import { decodeMp3 as decodeMp3Node } from 'morsetranslators/mp3/node';
import { decodeMp3 as decodeMp3Browser } from 'morsetranslators/mp3/browser';

const code: string = encodeOperationalSignal('Wait');
const text: string = decode(encode('Hello'));
const prosignCode: string = encodeProsign('SK');
const signal: MorseOperationalSignal | undefined = getOperationalSignal('Error');
const prosign: MorseProsign | undefined = getProsign('AR');
const profileId: MorseProfileId = 'spanish';
const profileOptions: MorseProfileOptions = { profile: profileId };
const profile: MorseProfile | undefined = getProfile(profileId);
const profiles: MorseProfile[] = listProfiles();
const multiplicationAlias: string | undefined = getProfile('international')?.aliases['×'];
const alphabet: string | undefined = getAlphabet(profileOptions).Ñ;
const characterCode: string | undefined = getMorseCode('ñ', profileOptions);
const candidates: MorseDecodeCandidate[] = decodeCandidates('--.--', profileOptions);
const timingOptions: MorseTimingOptions = { profile: profileId, wpm: 20 };
const timing: MorseTimingResult = createMorseTiming('Ñ', timingOptions);
const wavOptions: MorseWavOptions = { profile: profileId, wpm: 20, sampleRate: 8000 };
const wav: Uint8Array = generateWav('Ñ', wavOptions);
const manualText: string = decodeWav(wav, { profile: profileId, wpm: 20 }).text;
const autoResult: MorseAutoDecodeResult = decodeWavAuto(wav, { profile: profileId, minWpm: 19, maxWpm: 21 });
const limits: Mp3Limits = { maxInputBytes: 1024, maxConcurrent: 1 };
const bytes: Uint8Array = new Uint8Array();
const pcm: Promise<Mp3AudioData> = decodeMp3(bytes, limits);
const nodePcm: Promise<Mp3AudioData> = decodeMp3Node(bytes);
const browserPcm: Promise<Mp3AudioData> = decodeMp3Browser(bytes);
const integrity: Mp3Integrity | undefined = undefined;
const manual: Promise<{ text: string }> = decodeMp3Morse(bytes, { wpm: 20, profile: profileId });
const automatic: ReturnType<typeof decodeMp3Auto> = decodeMp3Auto(bytes, { profile: profileId });
void [code, text, prosignCode, signal, prosign, profile, profiles, multiplicationAlias, alphabet,
  characterCode, candidates, timing, manualText, autoResult, pcm, nodePcm, browserPcm, integrity,
  manual, automatic];
`
  );
  typecheck(baseDirectory, 'consumer.ts', 'NodeNext');
  typecheck(baseDirectory, 'consumer.ts', 'Bundler');

  createConsumer(peerDirectory);
  installTarball(peerDirectory, tarball, ['mpg123-decoder@1.0.3']);
  assert(
    existsSync(join(peerDirectory, 'node_modules', 'mpg123-decoder')),
    'Reviewed MP3 peer dependency was not installed'
  );
  copyFileSync(fixture, join(peerDirectory, 'spanish-enye-128.mp3'));

  write(
    join(peerDirectory, 'consumer.mjs'),
    `import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { decodeMp3, decodeMp3Auto, decodeMp3Morse } from 'morsetranslators/mp3';
import { decodeMp3Auto as decodeMp3AutoNode } from 'morsetranslators/mp3/node';

const mp3 = new Uint8Array(await readFile('spanish-enye-128.mp3'));
const pcm = await decodeMp3(mp3);
assert.equal(pcm.channels, 2);
assert.equal(pcm.sampleRate, 44100);
assert.equal(pcm.bitsPerSample, 32);
assert.equal(pcm.integrity, 'declared-length-verified');
assert(pcm.frameCount > 0);

const manual = await decodeMp3Morse(mp3, { wpm: 20, profile: 'spanish' });
assert.equal(manual.text, 'Ñ');
assert.equal(manual.morse, '--.--');
assert.equal(manual.wpm, 20);
assert.equal(manual.integrity, 'declared-length-verified');

const automatic = await decodeMp3Auto(mp3, { profile: 'spanish' });
assert.equal(automatic.status, 'decoded');
assert.equal(automatic.text, 'Ñ');
assert.equal(automatic.morse, '--.--');
const nodeAutomatic = await decodeMp3AutoNode(mp3, { profile: 'spanish' });
assert.equal(nodeAutomatic.status, 'decoded');
assert.equal(nodeAutomatic.text, 'Ñ');

await assert.rejects(
  decodeMp3Morse(mp3, { wpm: 20, profile: 'international' }),
  /Invalid Morse code: "--.--" for profile "international"/u
);
const international = await decodeMp3Auto(mp3, { profile: 'international' });
assert.equal(international.status, 'unsupported-morse');
assert.equal(international.candidate.morse, '--.--');

await assert.rejects(
  decodeMp3Morse(new Uint8Array(), { wpm: 20, profile: 'bogus' }),
  /Unknown Morse profile: "bogus"/u
);
await assert.rejects(decodeMp3(mp3, { maxInputBytes: 10 }), /exceeds the input limit/u);
await assert.rejects(decodeMp3('not bytes'), TypeError);
console.log('peer runtime checks passed');
`
  );
  run(node, ['consumer.mjs'], peerDirectory);

  write(
    join(peerDirectory, 'consumer.ts'),
    `import {
  decodeMp3,
  decodeMp3Auto,
  decodeMp3Morse,
  type Mp3AudioData,
  type Mp3Limits
} from 'morsetranslators/mp3';
import {
  decodeMp3Auto as decodeMp3AutoBrowser
} from 'morsetranslators/mp3/browser';
import type {
  MorseAutoDecodeCandidate,
  MorseAutoDecodeResult,
  MorseWpmCandidate
} from 'morsetranslators';

declare const bytes: Uint8Array;
declare const timing: MorseWpmCandidate;
const limits: Mp3Limits = { maxInputBytes: 1024 };
const pcm: Promise<Mp3AudioData> = decodeMp3(bytes, limits);
const manual = decodeMp3Morse(bytes, { wpm: 20, profile: 'spanish' });
const automatic: ReturnType<typeof decodeMp3Auto> = decodeMp3Auto(bytes, { profile: 'spanish' });
const browserAutomatic: ReturnType<typeof decodeMp3AutoBrowser> = decodeMp3AutoBrowser(bytes);

function assertNever(value: never): never {
  throw new Error(String(value));
}

function describe(result: MorseAutoDecodeResult): string {
  switch (result.status) {
    case 'decoded':
      return result.text;
    case 'ambiguous':
      return result.candidates.map(describeCandidate).join(', ');
    case 'ambiguous-morse':
      return result.ambiguous.map(candidate => candidate.characters.join('/')).join(', ');
    case 'unsupported-morse':
      return result.candidate.morse;
    case 'no-signal':
    case 'no-match':
      return result.status;
    default:
      return assertNever(result);
  }
}

function describeCandidate(candidate: MorseAutoDecodeCandidate): string {
  if (candidate.supported) return candidate.text;
  if (candidate.reason === 'ambiguous-morse') {
    return candidate.ambiguous.map(entry => entry.characters.join('/')).join(', ');
  }
  return 'unsupported-morse';
}

const constructed: MorseAutoDecodeCandidate = { ...timing, supported: false, reason: 'unsupported-morse' };
void [pcm, manual, automatic, browserAutomatic, describe, constructed];
`
  );
  typecheck(peerDirectory, 'consumer.ts', 'NodeNext');
  typecheck(peerDirectory, 'consumer.ts', 'Bundler');

  console.log(
    `package verification passed: ${pack.filename}, ${pack.files.length} files, ${pack.size} bytes`
  );
  console.log('verified root entry, declared subpaths, Node/browser conditions, no-peer fallback, and real Ñ MP3 decoding');
} finally {
  rmSync(packDirectory, { recursive: true, force: true });
  rmSync(baseDirectory, { recursive: true, force: true });
  rmSync(peerDirectory, { recursive: true, force: true });
}
