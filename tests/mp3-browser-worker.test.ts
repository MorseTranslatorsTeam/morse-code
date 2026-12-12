import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  mode: 'success',
  created: 0,
  terminated: 0,
  freed: 0,
  removed: 0,
  left: null as Float32Array | null,
  right: null as Float32Array | null,
  sampleRate: 8000
}));
vi.mock('mpg123-decoder', () => ({
  MPEGDecoderWebWorker: class {
    ready: Promise<void>;
    constructor() { state.created++; this.ready = state.mode === 'init-error' ? Promise.reject(new Error('init failed')) : state.mode === 'hang' ? new Promise(() => {}) : Promise.resolve(); }
    addEventListener() {}
    removeEventListener() { state.removed++; }
    async decode() {
      if (state.mode === 'decode-error') throw new Error('decode failed');
      if (state.left !== null && state.right !== null) {
        return { channelData: [state.left, state.right], samplesDecoded: state.left.length, sampleRate: state.sampleRate, errors: [] };
      }
      return { channelData: [Float32Array.of(.1, .2, .3), Float32Array.of(.1, .2, .3)], samplesDecoded: 3, sampleRate: 8000, errors: [] };
    }
    async free() { state.freed++; if (state.mode === 'close-error') throw new Error('free failed'); }
    terminate() { state.terminated++; }
  }
}));
import { decodeMp3, decodeMp3Morse, decodeMp3Auto } from '../src/adapters/mp3/browser.js';
import type { MorseAudioDecodeOptions, MorseAutoDecodeOptions } from '../src/audio/types.js';
import type { MorseProfileId } from '../src/profiles.js';
import { generateWav, parseWav } from '../src/index.js';

// Header accepted by validation; decoder implementation is a lifecycle test double.
const fake = new Uint8Array(417);
fake.set([0xff, 0xfb, 0x90, 0]);
describe('browser worker lifecycle', () => {
  beforeEach(() => {
    state.mode='success';
    state.created=state.terminated=state.freed=state.removed=0;
    state.left=state.right=null;
    state.sampleRate=8000;
    vi.stubGlobal('Worker', class {});
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  it('frees a successfully completed worker', async () => {
    expect((await decodeMp3(fake)).frameCount).toBe(3);
    expect(state.created).toBe(1); expect(state.freed).toBe(1); expect(state.removed).toBe(2);
  });
  it.each(['init-error','decode-error'])('terminates on %s', async mode => {
    state.mode=mode;
    await expect(decodeMp3(fake)).rejects.toThrow();
    expect(state.terminated).toBe(1); expect(state.freed).toBe(0); expect(state.removed).toBe(2);
  });
  it('terminates if worker cleanup fails', async () => {
    state.mode='close-error'; await expect(decodeMp3(fake)).rejects.toThrow('free failed');
    expect(state.freed).toBe(1); expect(state.terminated).toBe(1);
  });
  it('times out and terminates a worker that never becomes ready', async () => {
    state.mode='hang'; vi.useFakeTimers();
    try { const pending=expect(decodeMp3(fake)).rejects.toThrow('timed out'); await vi.advanceTimersByTimeAsync(30001); await pending; expect(state.terminated).toBe(1); }
    finally { vi.useRealTimers(); }
  });
  it('rejects environments without Web Worker support', async () => {
    vi.stubGlobal('Worker', undefined); await expect(decodeMp3(fake)).rejects.toThrow('Web Worker');
  });
  it('terminates when decoded frame limit is exceeded', async () => {
    await expect(decodeMp3(fake, { maxFrames: 1 })).rejects.toThrow(RangeError);
    expect(state.terminated).toBe(1);
  });
  it('limits simultaneous decodes and releases the limit on failure', async () => {
    state.mode = 'hang';
    vi.useFakeTimers();
    try {
      const first = expect(decodeMp3(fake, { maxConcurrent: 1 })).rejects.toThrow('timed out');
      await expect(decodeMp3(fake, { maxConcurrent: 1 })).rejects.toThrow('concurrency limit');
      await vi.advanceTimersByTimeAsync(30001);
      await first;
      state.mode = 'success';
      await expect(decodeMp3(fake, { maxConcurrent: 1 })).resolves.toHaveProperty('frameCount', 3);
    } finally { vi.useRealTimers(); }
  });

  it('honors the strictest concurrent limit when calls disagree', async () => {
    state.mode = 'hang'; vi.useFakeTimers();
    try {
      const first = expect(decodeMp3(fake, { maxConcurrent: 1 })).rejects.toThrow('timed out');
      await expect(decodeMp3(fake, { maxConcurrent: 2 })).rejects.toThrow('concurrency limit');
      await vi.advanceTimersByTimeAsync(30001); await first;
      state.mode = 'success'; await expect(decodeMp3(fake)).resolves.toHaveProperty('frameCount', 3);
    } finally { vi.useRealTimers(); }
  });

  it('enforces options and third-argument limits for both browser decode APIs', async () => {
    await expect(decodeMp3Morse(fake, { wpm: 20, maxInputBytes: 1 })).rejects.toThrow(RangeError);
    await expect(decodeMp3Auto(fake, { maxInputBytes: 1 }, { maxInputBytes: 1000 })).rejects.toThrow(RangeError);
  });
  it('rejects unknown profiles before creating the MP3 worker', async () => {
    const profile = { wpm: 20, profile: 'missing' as MorseProfileId } as MorseAudioDecodeOptions;
    const autoProfile = { profile: 'missing' as MorseProfileId } as MorseAutoDecodeOptions;
    await expect(decodeMp3Morse(fake, profile)).rejects.toThrow(/Unknown Morse profile/);
    await expect(decodeMp3Auto(fake, autoProfile)).rejects.toThrow(/Unknown Morse profile/);
    expect(state.created).toBe(0);
  });

  it('passes the selected profile through MP3 PCM decoding', async () => {
    const audio = parseWav(generateWav('Ñ', { profile: 'spanish', wpm: 20, sampleRate: 8000 }));
    state.left = Float32Array.from(audio.samples);
    state.right = state.left.slice();
    state.sampleRate = audio.sampleRate;
    const known = await decodeMp3Morse(fake, { wpm: 20, profile: 'spanish' });
    expect(known.text).toBe('Ñ');
    const automatic = await decodeMp3Auto(fake, { profile: 'spanish', minWpm: 19, maxWpm: 21 });
    expect(automatic.status).toBe('decoded');
    if (automatic.status === 'decoded') expect(automatic.text).toBe('Ñ');
    expect(state.created).toBe(2);
  });
  it('rejects a stricter incoming limit even if the first call allows more', async () => {
    state.mode = 'hang'; vi.useFakeTimers();
    try {
      const first = expect(decodeMp3(fake, { maxConcurrent: 2 })).rejects.toThrow('timed out');
      await expect(decodeMp3(fake, { maxConcurrent: 1 })).rejects.toThrow('concurrency limit');
      await vi.advanceTimersByTimeAsync(30001); await first;
    } finally { vi.useRealTimers(); }
  });

  it('reports WASM CSP restrictions without creating a worker and releases its reservation', async () => {
    const compile = vi.spyOn(WebAssembly, 'Module').mockImplementationOnce(() => { throw new WebAssembly.CompileError('Content Security Policy blocks wasm-eval'); });
    await expect(decodeMp3(fake, { maxConcurrent: 1 })).rejects.toThrow('Content Security Policy');
    expect(state.created).toBe(0);
    compile.mockRestore();
    await expect(decodeMp3(fake, { maxConcurrent: 1 })).resolves.toHaveProperty('frameCount', 3);
  });
  it('preserves unrelated WASM errors', async () => {
    vi.spyOn(WebAssembly, 'Module').mockImplementationOnce(() => { throw new Error('unexpected failure'); });
    await expect(decodeMp3(fake)).rejects.toThrow('unexpected failure');
    expect(state.created).toBe(0);
  });

  it('reports Safari-style CSP instance failures before Worker creation and releases its reservation', async () => {
    const original = new WebAssembly.CompileError("Refused to create a WebAssembly object because 'unsafe-eval' or 'wasm-unsafe-eval' is not an allowed source of script in the following Content Security Policy directive: script-src");
    const instance = vi.spyOn(WebAssembly, 'Instance').mockImplementationOnce(function () { throw original; });
    const failure = await decodeMp3(fake, { maxConcurrent: 1 }).catch(error => error);
    expect(failure).toBeInstanceOf(Error);
    expect(failure.message).toContain('Content Security Policy');
    expect(failure.cause).toBe(original);
    expect(state.created).toBe(0);
    instance.mockRestore();
    await expect(decodeMp3(fake, { maxConcurrent: 1 })).resolves.toHaveProperty('frameCount', 3);
  });
  it('preserves unrelated instance exceptions and does not create a Worker', async () => {
    const original = new Error('instance initialization failed');
    vi.spyOn(WebAssembly, 'Instance').mockImplementationOnce(function () { throw original; });
    await expect(decodeMp3(fake)).rejects.toBe(original);
    expect(state.created).toBe(0);
  });

});
