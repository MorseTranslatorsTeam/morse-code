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
import { decodeMp3 } from '../src/adapters/mp3/browser.js';

// Header accepted by validation; decoder implementation is a lifecycle test double.
const fake = Uint8Array.of(0xff,0xfb,0x90,0);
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
});
