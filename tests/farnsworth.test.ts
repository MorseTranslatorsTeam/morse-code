import { describe, expect, it } from 'vitest';
import { analyzeMorseSignal, createMorseTiming, decodeWav, detectMorseCode, generateWav, parseWav } from '../src/index.js';
import { farnsworthTiming } from '../src/audio/timing/farnsworth-timing.js';

// Fixtures use literal Morse and independently calculated PARIS spacing.
function independentWav(morse: string, c: number, e: number, rate: number, channels: 1 | 2 = 1, jitter = 0): Uint8Array {
  const dot = 1200 / c, spacing = (60000 / e - 31 * dot) / 19;
  const runs: Array<{ tone: boolean; ms: number }> = [];
  let seed = 71;
  const add = (tone: boolean, ms: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    runs.push({ tone, ms: ms * (1 + (seed / 0x100000000 * 2 - 1) * jitter) });
  };
  add(false, 80);
  const words = morse.split(' / ');
  words.forEach((word, wi) => {
    if (wi) add(false, 7 * spacing);
    word.split(' ').forEach((character, ci) => {
      if (ci) add(false, 3 * spacing);
      Array.from(character).forEach((symbol, si) => {
        if (si) add(false, dot);
        add(true, symbol === '.' ? dot : 3 * dot);
      });
    });
  });
  add(false, 80);
  const ends: number[] = []; let ms = 0;
  for (const run of runs) { ms += run.ms; ends.push(Math.round(ms * rate / 1000)); }
  const frames = ends.at(-1)!, data = frames * channels * 2;
  const bytes = new Uint8Array(44 + data), view = new DataView(bytes.buffer);
  function tag(offset: number, value: string) { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); }
  tag(0, 'RIFF'); view.setUint32(4, 36 + data, true); tag(8, 'WAVE'); tag(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); tag(36, 'data'); view.setUint32(40, data, true);
  let start = 0;
  runs.forEach((run, index) => {
    const end = ends[index]!;
    for (let f = start; f < end; f++) for (let ch = 0; ch < channels; ch++) {
      const value = run.tone ? Math.round(10000 * Math.sin(2 * Math.PI * 600 * f / rate)) * (ch ? -1 : 1) : 0;
      view.setInt16(44 + (f * channels + ch) * 2, value, true);
    }
    start = end;
  });
  return bytes;
}
const fixtures = [['SOS', '... --- ...'], ['HELLO WORLD', '.... . .-.. .-.. --- / .-- --- .-. .-.. -..'],
  ['PARIS', '.--. .- .-. .. ...'], ['123?', '.---- ..--- ...-- ..--..']] as const;

describe('Farnsworth timing', () => {
  it.each([[20,20],[20,15],[20,10],[25,15],[30,20],[40,10]])('calculates PARIS reference at %i/%i WPM', (c,e) => {
    const p = farnsworthTiming(c,e), dot = 1200/c, gap = (60000/e-31*dot)/19;
    expect(p.dotDurationMs).toBeCloseTo(dot, 10);
    expect(p.gapUnitMs).toBeCloseTo(gap, 10);
    expect(p.dashDurationMs).toBeCloseTo(3*dot, 10);
    expect(p.intraCharacterGapMs).toBeCloseTo(dot, 10);
    expect(p.interCharacterGapMs).toBeCloseTo(3*gap, 10);
    expect(p.interWordGapMs).toBeCloseTo(7*gap, 10);
    expect(p.spacingMultiplier).toBeCloseTo(gap/dot, 10);
    expect(31 * p.dotDurationMs + 19 * p.gapUnitMs).toBeCloseTo(60000/e, 8);
    const paris = createMorseTiming('PARIS', { wpm:c, effectiveWpm:e });
    expect(paris.totalDurationMs).toBeCloseTo(31*dot+12*gap, 8);
  });
  it('preserves existing standard timing and byte-for-byte WAV output', () => {
    for (const wpm of [7, 20, 27.3, 40]) {
      expect(createMorseTiming('HELLO WORLD', {wpm, effectiveWpm:wpm})).toEqual(createMorseTiming('HELLO WORLD', {wpm}));
      expect(generateWav('SOS', {wpm, effectiveWpm:wpm})).toEqual(generateWav('SOS', {wpm}));
    }
  });
  it('extends only character and word gaps', () => {
    const x=createMorseTiming('A B', {wpm:20,effectiveWpm:10});
    expect(x.segments.map(s=>s.units)).toEqual([1,1,3,7,3,1,1,1,1,1,1]);
    expect(x.segments[0]!.durationMs).toBe(60); expect(x.segments[1]!.durationMs).toBe(60);
    expect(x.segments[2]!.durationMs).toBe(180);
    expect(x.segments[3]!.durationMs).toBeCloseTo(7*(6000-31*60)/19,8);
  });
  it.each([[20,0],[20,21],[20,NaN],[20,Infinity],[0,10],[Infinity,10]])('rejects invalid speed pair %s/%s', (wpm,effectiveWpm)=>{
    expect(()=>createMorseTiming('',{wpm,effectiveWpm})).toThrow(RangeError);
  });
  it('rejects invalid modes and missing or conflicting parameters', () => {
    expect(()=>createMorseTiming('',{wpm:20,timingMode:'farnsworth'})).toThrow(RangeError);
    expect(()=>createMorseTiming('',{wpm:20,effectiveWpm:10,timingMode:'standard'})).toThrow(RangeError);
    expect(()=>createMorseTiming('',{wpm:20,timingMode:'invalid' as never})).toThrow(RangeError);
    expect(()=>decodeWav(independentWav('.',20,10,8000),{wpm:20,effectiveWpm:30})).toThrow(RangeError);
  });
  it.each(fixtures.flatMap(([text,morse])=>[[20,15],[20,10],[25,15],[30,20]].map(([c,e])=>({text,morse,c:c!,e:e!}))))('decodes independently synthesized $text at $c/$e', ({text,morse,c,e})=>{
    for (const rate of [8000,16000]) for (const channels of [1,2] as const) {
      const bytes=independentWav(morse,c,e,rate,channels,.02);
      expect(decodeWav(bytes,{wpm:c,effectiveWpm:e,timingMode:'farnsworth'}).text).toBe(text);
    }
  });
  it.each(fixtures)('decodes generated %s with explicit Farnsworth speeds', (text)=>{
    const bytes=generateWav(text,{wpm:20,effectiveWpm:10,sampleRate:8000});
    expect(decodeWav(bytes,{wpm:20,effectiveWpm:10}).text).toBe(text);
    const timing=createMorseTiming(text,{wpm:20,effectiveWpm:10});
    const audio=parseWav(bytes);
    expect(Math.abs(audio.frameCount/8-timing.totalDurationMs)).toBeLessThanOrEqual(.0625);
  });
  it('rejects a mismatched gap rather than guessing', () => {
    const signal=analyzeMorseSignal(parseWav(independentWav('. .',20,10,8000)));
    expect(()=>detectMorseCode(signal.segments,{wpm:20,effectiveWpm:15})).toThrow(RangeError);
  });
});

it.each([[20,15],[20,10],[25,15],[30,20]])('generated A A signal uses independent %i/%i timing', (wpm,effectiveWpm)=>{
  const bytes=generateWav('A A',{wpm,effectiveWpm,sampleRate:8000});
  const analysis=analyzeMorseSignal(parseWav(bytes),{windowMs:2});
  const dot=1200/wpm, gap=(60000/effectiveWpm-31*dot)/19;
  const expected=[dot,dot,3*dot,7*gap,dot,dot,3*dot];
  const observed=analysis.segments.slice();
  if (observed[0]?.type === 'silence') expect(observed.shift()!.durationMs).toBeLessThanOrEqual(4);
  if (observed.at(-1)?.type === 'silence') expect(observed.pop()!.durationMs).toBeLessThanOrEqual(4);
  expect(observed.map(s=>s.type)).toEqual(['tone','silence','tone','silence','tone','silence','tone']);
  expected.forEach((duration,i)=>expect(Math.abs(observed[i]!.durationMs-duration)).toBeLessThanOrEqual(4));
  expect(Math.abs(parseWav(bytes).frameCount/8-expected.reduce((a,b)=>a+b,0))).toBeLessThanOrEqual(.0625);
});
