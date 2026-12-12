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
const fixture = join(root, 'tests', 'fixtures', 'mp3', 'hello-mono-64.mp3');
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
  copyFileSync(fixture, join(directory, 'hello-mono-64.mp3'));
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

const probe = `import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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

function capture(run) {
  try {
    return { ok: true, value: run() };
  } catch (error) {
    return {
      ok: false,
      name: error instanceof Error ? error.name : typeof error,
      range: error instanceof RangeError,
      message: error instanceof Error ? error.message : String(error)
    };
  }
}

function wav(segments, sampleRate = 8000) {
  let frames = 0;
  for (const [, durationMs] of segments) frames += Math.round((durationMs * sampleRate) / 1000);
  const data = Buffer.alloc(frames * 2);
  let frame = 0;
  for (const [type, durationMs] of segments) {
    const count = Math.round((durationMs * sampleRate) / 1000);
    for (let index = 0; index < count; index++) {
      const sample = type === 'tone'
        ? Math.round(Math.sin((2 * Math.PI * 600 * frame) / sampleRate) * 0.5 * 32767)
        : 0;
      data.writeInt16LE(sample, frame * 2);
      frame++;
    }
  }
  const header = Buffer.alloc(44 + data.length);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  data.copy(header, 44);
  return new Uint8Array(header);
}

const dots = (count, unitMs = 60) =>
  wav(
    [...Array(count)]
      .flatMap((_, index) => index === 0
        ? [['tone', unitMs]]
        : [['silence', unitMs], ['tone', unitMs]])
      .concat([['silence', unitMs * 3]])
  );
const tone = durationMs => wav([['tone', durationMs], ['silence', 300]]);

function legacyCandidate(candidate) {
  return {
    wpm: candidate.wpm,
    unitDurationMs: candidate.unitDurationMs,
    minWpm: candidate.minWpm,
    maxWpm: candidate.maxWpm,
    morse: candidate.morse,
    supported: candidate.supported,
    text: candidate.supported ? candidate.text : undefined
  };
}

function legacyAuto(result) {
  const metadata = {
    status: result.status,
    durationMs: result.durationMs,
    sampleRate: result.sampleRate,
    channels: result.channels,
    ...(result.integrity === undefined ? {} : { integrity: result.integrity })
  };
  if (result.status === 'decoded') {
    return {
      ...metadata,
      text: result.text,
      wpm: result.wpm,
      unitDurationMs: result.unitDurationMs,
      minWpm: result.minWpm,
      maxWpm: result.maxWpm,
      morse: result.morse
    };
  }
  if (result.status === 'ambiguous') {
    return { ...metadata, candidates: result.candidates.map(legacyCandidate) };
  }
  if (result.status === 'unsupported-morse') {
    return { ...metadata, candidate: legacyCandidate(result.candidate) };
  }
  return metadata;
}

const rootModule = await import('morsetranslators');
const mp3Module = await import('morsetranslators/mp3');
const mp3NodeModule = await import('morsetranslators/mp3/node');
const mp3BrowserModule = await import('morsetranslators/mp3/browser');
const { decodeMp3, decodeMp3Auto, decodeMp3Morse } = mp3NodeModule;
const mp3 = new Uint8Array(await readFile('hello-mono-64.mp3'));

const manual = await decodeMp3Morse(mp3, { wpm: 20 });
const automatic = await decodeMp3Auto(mp3);
const pcm = await decodeMp3(mp3);

const shared = {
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
assert.equal(shared.encode, '... --- ...');
assert.equal(shared.decode, 'SOS');

console.log(JSON.stringify({
  exports: {
    root: Object.keys(rootModule).sort(),
    mp3: Object.keys(mp3Module).sort(),
    mp3Node: Object.keys(mp3NodeModule).sort(),
    mp3Browser: Object.keys(mp3BrowserModule).sort()
  },
  shared,
  mp3: {
    manual: {
      text: manual.text,
      morse: manual.morse,
      wpm: manual.wpm,
      unitDurationMs: manual.unitDurationMs,
      durationMs: manual.durationMs,
      sampleRate: manual.sampleRate,
      channels: manual.channels,
      integrity: manual.integrity
    },
    auto: legacyAuto(automatic),
    pcm: {
      channels: pcm.channels,
      sampleRate: pcm.sampleRate,
      bitsPerSample: pcm.bitsPerSample,
      frameCount: pcm.frameCount,
      integrity: pcm.integrity
    }
  },
  errors: {
    unsupportedCharacter: capture(() => encode('😀')),
    invalidMorse: capture(() => decode('........')),
    invalidWav: capture(() => decodeWav(new Uint8Array([1, 2, 3])))
  },
  autoLegacy: {
    decoded: legacyAuto(decodeWavAuto(generateWav('SOS', { wpm: 20, sampleRate: 8000 }), {
      minWpm: 19,
      maxWpm: 21
    })),
    ambiguous: legacyAuto(decodeWavAuto(tone(180))),
    noSignal: legacyAuto(decodeWavAuto(wav([['silence', 500]]))),
    noMatch: legacyAuto(decodeWavAuto(tone(100), { minWpm: 20, maxWpm: 20, tolerance: 0 })),
    unsupportedMorse: legacyAuto(decodeWavAuto(dots(8), { minWpm: 20, maxWpm: 20 }))
  }
}));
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

const legacyMp3Consumer = `import {
  decodeMp3 as decodeMp3Generic,
  decodeMp3Auto as decodeMp3AutoGeneric,
  decodeMp3Morse as decodeMp3MorseGeneric,
  type Mp3AudioData,
  type Mp3Limits
} from 'morsetranslators/mp3';
import {
  decodeMp3 as decodeMp3Node,
  decodeMp3Auto as decodeMp3AutoNode,
  decodeMp3Morse as decodeMp3MorseNode
} from 'morsetranslators/mp3/node';
import {
  decodeMp3 as decodeMp3Browser,
  decodeMp3Auto as decodeMp3AutoBrowser,
  decodeMp3Morse as decodeMp3MorseBrowser
} from 'morsetranslators/mp3/browser';

declare const bytes: Uint8Array;
const limits: Mp3Limits = { maxInputBytes: 1024 };
const genericPcm: Promise<Mp3AudioData> = decodeMp3Generic(bytes, limits);
const nodePcm: Promise<Mp3AudioData> = decodeMp3Node(bytes);
const browserPcm: Promise<Mp3AudioData> = decodeMp3Browser(bytes);
const genericMorse = decodeMp3MorseGeneric(bytes, { wpm: 20 });
const nodeMorse = decodeMp3MorseNode(bytes, { wpm: 20 });
const browserMorse = decodeMp3MorseBrowser(bytes, { wpm: 20 });
const genericAuto = decodeMp3AutoGeneric(bytes);
const nodeAuto = decodeMp3AutoNode(bytes);
const browserAuto = decodeMp3AutoBrowser(bytes);

async function describeLegacy(
  result: Awaited<ReturnType<typeof decodeMp3AutoNode>>
): Promise<string> {
  if (result.status === 'decoded') return result.text;
  if (result.status === 'ambiguous') return String(result.candidates.length);
  if (result.status === 'unsupported-morse') return result.candidate.morse;
  return result.status;
}

void [genericPcm, nodePcm, browserPcm, genericMorse, nodeMorse, browserMorse,
  genericAuto, nodeAuto, browserAuto, describeLegacy];
`;

const candidateProfileConsumer = `import {
  decodeMp3Auto as decodeMp3AutoGeneric,
  decodeMp3Morse as decodeMp3MorseGeneric
} from 'morsetranslators/mp3';
import {
  decodeMp3Auto as decodeMp3AutoNode,
  decodeMp3Morse as decodeMp3MorseNode
} from 'morsetranslators/mp3/node';
import {
  decodeMp3Auto as decodeMp3AutoBrowser,
  decodeMp3Morse as decodeMp3MorseBrowser
} from 'morsetranslators/mp3/browser';

declare const bytes: Uint8Array;
const genericManual = decodeMp3MorseGeneric(bytes, { wpm: 20, profile: 'spanish' });
const nodeManual = decodeMp3MorseNode(bytes, { wpm: 20, profile: 'spanish' });
const browserManual = decodeMp3MorseBrowser(bytes, { wpm: 20, profile: 'spanish' });
const genericAuto = decodeMp3AutoGeneric(bytes, { profile: 'spanish' });
const nodeAuto = decodeMp3AutoNode(bytes, { profile: 'spanish' });
const browserAuto = decodeMp3AutoBrowser(bytes, { profile: 'spanish' });

void [genericManual, nodeManual, browserManual, genericAuto, nodeAuto, browserAuto];
`;

const candidateAutoConsumer = `import type { MorseAutoDecodeCandidate } from 'morsetranslators';
import { decodeMp3Auto as decodeMp3AutoGeneric } from 'morsetranslators/mp3';
import { decodeMp3Auto as decodeMp3AutoNode } from 'morsetranslators/mp3/node';
import { decodeMp3Auto as decodeMp3AutoBrowser } from 'morsetranslators/mp3/browser';

type GenericAuto = Awaited<ReturnType<typeof decodeMp3AutoGeneric>>;
type NodeAuto = Awaited<ReturnType<typeof decodeMp3AutoNode>>;
type BrowserAuto = Awaited<ReturnType<typeof decodeMp3AutoBrowser>>;

function assertNever(value: never): never {
  throw new Error(String(value));
}

function describe(result: GenericAuto | NodeAuto | BrowserAuto): string {
  switch (result.status) {
    case 'decoded':
      return result.text;
    case 'ambiguous':
      return result.candidates.map(describeCandidate).join(', ');
    case 'ambiguous-morse':
      return result.ambiguous.map(entry => entry.characters.join('/')).join(', ');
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

declare const generic: GenericAuto;
declare const node: NodeAuto;
declare const browser: BrowserAuto;
void [describe(generic), describe(node), describe(browser), describeCandidate];
`;

function installBaseline(directory) {
  execFileSync(
    npm,
    [
      'install',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      'morsetranslators@1.0.0',
      'mpg123-decoder@1.0.3'
    ],
    { cwd: directory, stdio: 'inherit' }
  );
}

function installCandidate(directory, tarball) {
  copyFileSync(tarball, join(directory, 'package.tgz'));
  execFileSync(
    npm,
    [
      'install',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      './package.tgz',
      'mpg123-decoder@1.0.3'
    ],
    { cwd: directory, stdio: 'inherit' }
  );
}

function runProbe(directory) {
  return JSON.parse(execFileSync(node, ['probe.mjs'], { cwd: directory, encoding: 'utf8' }));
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
    write(join(directory, 'probe.mjs'), probe);
    write(join(directory, 'default-consumer.ts'), defaultTypedConsumer);
    write(join(directory, 'exhaustive-consumer.ts'), exhaustiveConsumer);
    write(join(directory, 'construction-consumer.ts'), constructionConsumer);
    write(join(directory, 'legacy-mp3-consumer.ts'), legacyMp3Consumer);
    write(join(directory, 'candidate-profile-consumer.ts'), candidateProfileConsumer);
    write(join(directory, 'candidate-auto-consumer.ts'), candidateAutoConsumer);
  }

  installBaseline(baselineDirectory);
  installCandidate(candidateDirectory, tarball);

  const baseline = runProbe(baselineDirectory);
  const candidate = runProbe(candidateDirectory);

  assert.deepEqual(candidate.shared, baseline.shared, 'Default root runtime behavior changed');
  assert.deepEqual(candidate.mp3, baseline.mp3, 'Default Node MP3 behavior changed');
  assert.equal(candidate.mp3.manual.text, 'HELLO WORLD');
  assert.equal(baseline.mp3.auto.status, 'decoded');
  assert.equal(candidate.mp3.auto.status, 'decoded');

  const entryPoints = ['root', 'mp3', 'mp3Node', 'mp3Browser'];
  const exportReport = {};
  for (const entry of entryPoints) {
    const before = baseline.exports[entry];
    const after = candidate.exports[entry];
    const removed = before.filter(name => !after.includes(name));
    const added = after.filter(name => !before.includes(name));
    assert.deepEqual(removed, [], `Removed runtime exports from ${entry}: ${removed.join(', ')}`);
    exportReport[entry] = { removed, added };
  }

  for (const [name, before] of Object.entries(baseline.errors)) {
    const after = candidate.errors[name];
    assert.equal(before.ok, false, `Baseline ${name} unexpectedly succeeded`);
    assert.equal(after.ok, false, `Candidate ${name} unexpectedly succeeded`);
    assert.equal(after.name, before.name, `${name} error type changed`);
    assert.equal(after.range, true, `${name} is not a RangeError`);
    assert.equal(before.range, true, `Baseline ${name} is not a RangeError`);
  }
  for (const name of ['invalidMorse', 'invalidWav']) {
    assert.equal(
      candidate.errors[name].message.startsWith(baseline.errors[name].message),
      true,
      `${name} message no longer preserves the legacy prefix`
    );
  }
  assert.equal(candidate.errors.invalidWav.message, baseline.errors.invalidWav.message);
  assert.match(candidate.errors.invalidMorse.message, /for profile "international"/u);
  assert.match(candidate.errors.unsupportedCharacter.message, /U\+1F600/u);

  assert.deepEqual(candidate.autoLegacy, baseline.autoLegacy, 'Legacy automatic-decode results changed');
  assert.deepEqual(Object.keys(candidate.autoLegacy).sort(), [
    'ambiguous',
    'decoded',
    'noMatch',
    'noSignal',
    'unsupportedMorse'
  ]);
  assert.equal(candidate.autoLegacy.decoded.status, 'decoded');
  assert.equal(candidate.autoLegacy.ambiguous.status, 'ambiguous');
  assert.equal(candidate.autoLegacy.noSignal.status, 'no-signal');
  assert.equal(candidate.autoLegacy.noMatch.status, 'no-match');
  assert.equal(candidate.autoLegacy.unsupportedMorse.status, 'unsupported-morse');
  for (const [name, result] of Object.entries(candidate.autoLegacy)) {
    assert.notEqual(result.status, 'ambiguous-morse', `${name} unexpectedly used ambiguous-morse`);
  }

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
  assert.match(`${candidateConstruction.stdout}${candidateConstruction.stderr}`, /reason/u);

  const baselineLegacyMp3 = compile(baselineDirectory, 'legacy-mp3-consumer.ts');
  const candidateLegacyMp3 = compile(candidateDirectory, 'legacy-mp3-consumer.ts');
  assert.equal(baselineLegacyMp3.status, 0, baselineLegacyMp3.stderr || baselineLegacyMp3.stdout);
  assert.equal(candidateLegacyMp3.status, 0, candidateLegacyMp3.stderr || candidateLegacyMp3.stdout);

  const baselineProfile = compile(baselineDirectory, 'candidate-profile-consumer.ts');
  const candidateProfile = compile(candidateDirectory, 'candidate-profile-consumer.ts');
  assert.notEqual(baselineProfile.status, 0, 'Expected 1.0.0 to reject the profile option');
  assert.match(`${baselineProfile.stdout}${baselineProfile.stderr}`, /profile/u);
  assert.equal(candidateProfile.status, 0, candidateProfile.stderr || candidateProfile.stdout);

  const baselineAuto = compile(baselineDirectory, 'candidate-auto-consumer.ts');
  const candidateAuto = compile(candidateDirectory, 'candidate-auto-consumer.ts');
  assert.notEqual(baselineAuto.status, 0, 'Expected 1.0.0 to reject the new automatic result types');
  assert.match(`${baselineAuto.stdout}${baselineAuto.stderr}`, /ambiguous-morse|reason/u);
  assert.equal(candidateAuto.status, 0, candidateAuto.stderr || candidateAuto.stdout);

  console.log('compatibility matrix');
  console.log(`  published 1.0.0 -> current tarball (${pack.filename})`);
  console.log('  root and MP3 subpath runtime exports: no removals');
  for (const entry of entryPoints) {
    const { added } = exportReport[entry];
    console.log(`    ${entry}: ${added.length ? `added ${added.join(', ')}` : 'no added exports'}`);
  }
  console.log('  default root text/WAV outputs: identical');
  console.log('  default Node MP3 manual/auto decode (hello-mono-64.mp3): identical');
  console.log('  automatic-decode legacy statuses: decoded, ambiguous, unsupported-morse, no-signal, no-match identical');
  console.log('  error contracts: RangeError type preserved; legacy message prefixes kept; diagnostics add profile/code point');
  console.log('  MP3 subpath TypeScript: legacy calls compile on both; Profile and new auto-result consumers fail on 1.0.0 and compile on candidate');
  console.log('  typical non-exhaustive TypeScript consumer: compiles on both');
  console.log('  exhaustive status switch: fails on current tarball (new ambiguous-morse branch)');
  console.log('  literal unsupported candidate construction: fails on current tarball (required reason)');
  console.log('Strict TypeScript source compatibility: breaking; SemVer recommendation: 2.0.0');
} finally {
  rmSync(baselineDirectory, { recursive: true, force: true });
  rmSync(candidateDirectory, { recursive: true, force: true });
  rmSync(packDirectory, { recursive: true, force: true });
}
