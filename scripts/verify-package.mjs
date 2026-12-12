import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const tsc = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
const packDirectory = mkdtempSync(join(tmpdir(), 'morsetranslators-pack-'));
const consumerDirectory = mkdtempSync(join(tmpdir(), 'morsetranslators-consumer-'));

try {
  const output = execFileSync(
    npm,
    ['pack', '--json', '--ignore-scripts', '--pack-destination', packDirectory],
    { cwd: root, encoding: 'utf8' }
  );
  const [pack] = JSON.parse(output.slice(output.indexOf('['), output.lastIndexOf(']') + 1));
  assert(pack, 'npm pack did not return package metadata');

  const paths = new Set(pack.files.map(file => file.path));
  for (const expected of [
    'dist/index.js',
    'dist/index.d.ts',
    'dist/alphabet.js',
    'dist/profiles.js',
    'dist/profiles.d.ts',
    'dist/operational-signals.js',
    'dist/operational-signals.d.ts',
    'dist/prosigns.js',
    'dist/prosigns.d.ts'
  ]) {
    assert(paths.has(expected), `Tarball is missing ${expected}`);
  }
  for (const path of paths) {
    assert(!path.startsWith('tests/'), `Tarball includes tests/${path}`);
    assert(!path.startsWith('docs/'), `Tarball includes docs/${path}`);
    assert(!path.startsWith('review-draft/'), `Tarball includes review-draft/${path}`);
    assert(!path.startsWith('src/'), `Tarball includes src/${path}`);
  }

  copyFileSync(join(packDirectory, pack.filename), join(consumerDirectory, 'package.tgz'));
  writeFileSync(
    join(consumerDirectory, 'package.json'),
    `${JSON.stringify({ name: 'morsetranslators-consumer-check', private: true, type: 'module' }, null, 2)}\n`
  );
  execFileSync(
    npm,
    ['install', '--ignore-scripts', '--no-audit', '--no-fund', './package.tgz'],
    { cwd: consumerDirectory, stdio: 'inherit' }
  );

  writeFileSync(
    join(consumerDirectory, 'consumer.mjs'),
    `import assert from 'node:assert/strict';
import {
  decode,
  decodeCandidates,
  encode,
  encodeOperationalSignal,
  encodeProsign,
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
assert.throws(() => encode('A😀B'), error => error instanceof RangeError && /U\\+1F600/.test(error.message));
assert.equal(getProfile('spanish').alphabet.Ñ, '--.--');
assert.equal(getProfile('international').aliases['×'], 'X');
assert.equal(listProfiles().length, 6);
assert.equal(getAlphabet({ profile: 'spanish' }).Ñ, '--.--');
assert.equal(getMorseCode('ñ', { profile: 'spanish' }), '--.--');
assert.equal(encode('Mañana', { profile: 'spanish' }), '-- .- --.-- .- -. .-');
assert.equal(decode('--.--', { profile: 'spanish' }), 'Ñ');
assert.equal(encode('&', { profile: 'extended-punctuation' }), '.-...');
assert.deepEqual(decodeCandidates('--.--', { profile: 'spanish' })[0].characters, ['Ñ']);
console.log('consumer runtime checks passed');
`
  );
  execFileSync(process.execPath, ['consumer.mjs'], { cwd: consumerDirectory, stdio: 'inherit' });

  assert(existsSync(tsc), `TypeScript executable not found at ${tsc}`);
  writeFileSync(
    join(consumerDirectory, 'consumer.ts'),
    `import {
  decode,
  decodeCandidates,
  encode,
  encodeOperationalSignal,
  encodeProsign,
  getAlphabet,
  getMorseCode,
  getOperationalSignal,
  getProfile,
  getProsign,
  listProfiles,
  type MorseDecodeCandidate,
  type MorseOperationalSignal,
  type MorseProfile,
  type MorseProfileId,
  type MorseProfileOptions,
  type MorseProsign
} from 'morsetranslators';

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
console.log(code, text, prosignCode, signal?.code, prosign?.code, profile?.id, profiles.length, multiplicationAlias, alphabet, characterCode, candidates[0]?.characters);
`
  );
  execFileSync(
    tsc,
    [
      '--strict',
      '--noEmit',
      '--target',
      'ES2022',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      '--skipLibCheck',
      'false',
      'consumer.ts'
    ],
    { cwd: consumerDirectory, stdio: 'inherit' }
  );

  console.log(
    `package verification passed: ${pack.filename}, ${pack.files.length} files, ${pack.size} bytes`
  );
} finally {
  rmSync(packDirectory, { recursive: true, force: true });
  rmSync(consumerDirectory, { recursive: true, force: true });
}
