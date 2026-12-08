import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ mode: 'success', created: 0, terminated: 0, freed: 0 }));
vi.mock('mpg123-decoder', () => ({
  MPEGDecoderWebWorker: class {
    ready: Promise<void>;
    constructor() { state.created++; this.ready = state.mode === 'init-error' ? Promise.reject(new Error('init failed')) : state.mode === 'hang' ? new Promise(() => {}) : Promise.resolve(); }
    addEventListener() {}
    async decode() {
      if (state.mode === 'decode-error') throw new Error('decode failed');
      return { channelData: [Float32Array.of(.1, .2, .3), Float32Array.of(.1, .2, .3)], samplesDecoded: 3, sampleRate: 8000, errors: [] };
    }
    async free() { state.freed++; if (state.mode === 'close-error') throw new Error('free failed'); }
    terminate() { state.terminated++; }
  }
}));
import { decodeMp3, decodeMp3Morse, decodeMp3Auto } from '../src/adapters/mp3/browser.js';

// Header accepted by validation; decoder implementation is a lifecycle test double.
const fake = new Uint8Array(417);
fake.set([0xff, 0xfb, 0x90, 0]);
describe('browser worker lifecycle', () => {
  beforeEach(() => { state.mode='success'; state.created=state.terminated=state.freed=0; vi.stubGlobal('Worker', class {}); });
  afterEach(() => vi.unstubAllGlobals());
  it('frees a successfully completed worker', async () => {
    expect((await decodeMp3(fake)).frameCount).toBe(3);
    expect(state.created).toBe(1); expect(state.freed).toBe(1);
  });
  it.each(['init-error','decode-error'])('terminates on %s', async mode => {
    state.mode=mode;
    await expect(decodeMp3(fake)).rejects.toThrow();
    expect(state.terminated).toBe(1); expect(state.freed).toBe(0);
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
  it('rejects a stricter incoming limit even if the first call allows more', async () => {
    state.mode = 'hang'; vi.useFakeTimers();
    try {
      const first = expect(decodeMp3(fake, { maxConcurrent: 2 })).rejects.toThrow('timed out');
      await expect(decodeMp3(fake, { maxConcurrent: 1 })).rejects.toThrow('concurrency limit');
      await vi.advanceTimersByTimeAsync(30001); await first;
    } finally { vi.useRealTimers(); }
  });

});
