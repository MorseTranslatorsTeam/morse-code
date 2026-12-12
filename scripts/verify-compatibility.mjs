import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const node = process.execPath;
const tsc = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
const baselineDirectory = mkdtempSync(join(tmpdir(), 'morsetranslators-baseline-'));
const candidateDirectory = mkdtempSync(join(tmpdir(), 'morsetranslators-candidate-'));
const packDirectory = mkdtempSync(join(tmpdir(), 'morsetranslators-compat-pack-'));

function write(path, contents) {
  writeFileSync(path, contents.endsWith('\n') ? contents : `${contents}\n`);
}

function prepare(directory) {
  write(
    join(directory, 'package.json'),
    JSON.stringify(
      { name: 'morsetranslators-compat-check', private: true, type: 'module' },
      null,
      2
    )
  );
}

function compile(directory, file) {
  return spawnSync(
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
      file
    ],
    { cwd: directory, encoding: 'utf8' }
  );
}

const runtimeConsumer = `import assert from 'node:assert/strict';
import {
  createMorseTiming,
  decode,
  decodeWav,
  decodeWavAuto,
  encode,
  generateWav,
  getAlphabet,
  getMorseCode,
  isValidMorse,
  normalizeMorse,
  normalizeText,
  parseWav
} from 'morsetranslators';

const output = {
  encode: encode('SOS'),
  decode: decode('... --- ...'),
  normalizeText: normalizeText('  Hello\\tworld  '),
  normalizeMorse: normalizeMorse(' ...---... '),
  valid: isValidMorse('... --- ...'),
  lookup: getMorseCode('A'),
  alphabetA: getAlphabet().A,
  timingSegments: createMorseTiming('E', { wpm: 20 }).segments.length,
  wavBytes: generateWav('E', { wpm: 20, sampleRate: 8000 }).length,
  parsedFrames: parseWav(generateWav('E', { wpm: 20, sampleRate: 8000 })).frameCount,
  wavText: decodeWav(generateWav('SOS', { wpm: 20, sampleRate: 8000 }), { wpm: 20 }).text
};
const automatic = decodeWavAuto(generateWav('SOS', { wpm: 20, sampleRate: 8000 }), {
  minWpm: 19,
  maxWpm: 21
});
output.autoStatus = automatic.status;
output.autoText = automatic.status === 'decoded' ? automatic.text : undefined;
assert.equal(output.encode, '... --- ...');
assert.equal(output.decode, 'SOS');
assert.equal(output.autoText, 'SOS');
console.log(JSON.stringify(output));
`;

const defaultTypedConsumer = `import type {
  MorseAutoDecodeCandidate,
  MorseAutoDecodeResult,
  MorseWpmCandidate
} from 'morsetranslators';

declare const result: MorseAutoDecodeResult;
declare const candidate: MorseAutoDecodeCandidate;
declare const timing: MorseWpmCandidate;

function describe(value: MorseAutoDecodeResult): string {
  switch (value.status) {
    case 'decoded':
      return value.text;
    case 'ambiguous':
      return String(value.candidates.length);
    case 'unsupported-morse':
      return value.candidate.morse;
    default:
      return value.status;
  }
}

const outcome: string = candidate.supported ? candidate.text : 'unsupported';
const timingCopy: MorseWpmCandidate = { ...timing };
void [describe(result), outcome, timingCopy];
`;

const exhaustiveConsumer = `import type { MorseAutoDecodeResult } from 'morsetranslators';

declare const result: MorseAutoDecodeResult;

function assertNever(value: never): never {
  throw new Error(String(value));
}

function describe(value: MorseAutoDecodeResult): string {
  switch (value.status) {
    case 'decoded':
      return value.text;
    case 'ambiguous':
      return String(value.candidates.length);
    case 'unsupported-morse':
      return value.candidate.morse;
    case 'no-signal':
    case 'no-match':
      return value.status;
    default:
      return assertNever(value);
  }
}

void describe(result);
`;

const constructionConsumer = `import type {
  MorseAutoDecodeCandidate,
  MorseWpmCandidate
} from 'morsetranslators';

declare const timing: MorseWpmCandidate;
const candidate: MorseAutoDecodeCandidate = { ...timing, supported: false };
void candidate;
`;

function installBaseline(directory) {
  execFileSync(
    npm,
    ['install', '--ignore-scripts', '--no-audit', '--no-fund', 'morsetranslators@1.0.0'],
    { cwd: directory, stdio: 'inherit' }
  );
}

function installCandidate(directory, tarball) {
  copyFileSync(tarball, join(directory, 'package.tgz'));
  execFileSync(
    npm,
    ['install', '--ignore-scripts', '--no-audit', '--no-fund', './package.tgz'],
    { cwd: directory, stdio: 'inherit' }
  );
}

function runRuntime(directory) {
  return JSON.parse(
    execFileSync(node, ['runtime.mjs'], { cwd: directory, encoding: 'utf8' }).trim()
  );
}

try {
  const packOutput = execFileSync(
    npm,
    ['pack', '--json', '--ignore-scripts', '--pack-destination', packDirectory],
    { cwd: root, encoding: 'utf8' }
  );
  const [pack] = JSON.parse(
    packOutput.slice(packOutput.indexOf('['), packOutput.lastIndexOf(']') + 1)
  );
  const tarball = join(packDirectory, pack.filename);

  for (const directory of [baselineDirectory, candidateDirectory]) {
    prepare(directory);
    write(join(directory, 'runtime.mjs'), runtimeConsumer);
    write(join(directory, 'default-consumer.ts'), defaultTypedConsumer);
    write(join(directory, 'exhaustive-consumer.ts'), exhaustiveConsumer);
    write(join(directory, 'construction-consumer.ts'), constructionConsumer);
  }

  installBaseline(baselineDirectory);
  installCandidate(candidateDirectory, tarball);

  const baselineRuntime = runRuntime(baselineDirectory);
  const candidateRuntime = runRuntime(candidateDirectory);
  assert.deepEqual(candidateRuntime, baselineRuntime, 'Default runtime behavior changed');

  const baselineDefault = compile(baselineDirectory, 'default-consumer.ts');
  const candidateDefault = compile(candidateDirectory, 'default-consumer.ts');
  assert.equal(baselineDefault.status, 0, baselineDefault.stderr || baselineDefault.stdout);
  assert.equal(candidateDefault.status, 0, candidateDefault.stderr || candidateDefault.stdout);

  const baselineExhaustive = compile(baselineDirectory, 'exhaustive-consumer.ts');
  const candidateExhaustive = compile(candidateDirectory, 'exhaustive-consumer.ts');
  assert.equal(baselineExhaustive.status, 0, baselineExhaustive.stderr || baselineExhaustive.stdout);
  assert.notEqual(candidateExhaustive.status, 0, 'Expected exhaustive switch to require the new status');
  assert.match(
    `${candidateExhaustive.stdout}${candidateExhaustive.stderr}`,
    /not assignable to parameter of type 'never'|not assignable to type 'never'/u
  );

  const baselineConstruction = compile(baselineDirectory, 'construction-consumer.ts');
  const candidateConstruction = compile(candidateDirectory, 'construction-consumer.ts');
  assert.equal(
    baselineConstruction.status,
    0,
    baselineConstruction.stderr || baselineConstruction.stdout
  );
  assert.notEqual(candidateConstruction.status, 0, 'Expected candidate construction to require reason');
  assert.match(
    `${candidateConstruction.stdout}${candidateConstruction.stderr}`,
    /reason/u
  );

  const candidateExports = execFileSync(
    node,
    ['--input-type=module', '--eval', "import('morsetranslators').then(module => console.log(Object.keys(module).sort().join('\\n')))"],
    { cwd: candidateDirectory, encoding: 'utf8' }
  )
    .trim()
    .split('\n');
  const baselineExports = execFileSync(
    node,
    ['--input-type=module', '--eval', "import('morsetranslators').then(module => console.log(Object.keys(module).sort().join('\\n')))"],
    { cwd: baselineDirectory, encoding: 'utf8' }
  )
    .trim()
    .split('\n');
  const addedExports = candidateExports.filter(name => !baselineExports.includes(name));
  const removedExports = baselineExports.filter(name => !candidateExports.includes(name));
  assert.deepEqual(removedExports, [], `Removed runtime exports: ${removedExports.join(', ')}`);

  console.log('compatibility matrix');
  console.log(`  published 1.0.0 -> current tarball (${pack.filename})`);
  console.log('  default runtime outputs: identical');
  console.log('  typical non-exhaustive TypeScript consumer: compiles on both');
  console.log('  exhaustive status switch: fails on current tarball (new ambiguous-morse branch)');
  console.log('  literal unsupported candidate construction: fails on current tarball (required reason)');
  console.log(`  added runtime exports: ${addedExports.join(', ')}`);
  console.log('Strict TypeScript source compatibility: breaking; SemVer recommendation: 2.0.0');
} finally {
  rmSync(baselineDirectory, { recursive: true, force: true });
  rmSync(candidateDirectory, { recursive: true, force: true });
  rmSync(packDirectory, { recursive: true, force: true });
}
