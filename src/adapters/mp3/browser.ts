import { decodePcm } from '../../audio/decoder/audio-decoder.js';
import { decodePcmAuto } from '../../audio/decoder/auto-decoder.js';
import { decodeMp3WithEngine, mergeMp3Limits } from './common.js';
import type { Mp3Limits } from './common.js';
import type { MorseAudioDecodeOptions, MorseAutoDecodeOptions } from '../../audio/types.js';
export type { Mp3Limits, Mp3Integrity, Mp3AudioData } from './common.js';

/** Browser MP3 adapter; the WASM decoder runs in a dedicated Web Worker. */
export async function decodeMp3(input: Uint8Array, limits: Mp3Limits = {}) {
  return decodeMp3WithEngine(input, limits, async () => {
    if (typeof Worker === 'undefined') throw new Error('MP3 browser adapter requires Web Worker support');
    const { MPEGDecoderWebWorker } = await import('mpg123-decoder');
    const decoder = new MPEGDecoderWebWorker();
    const worker = decoder as unknown as Worker;
    let rejectFailure!: (error: Error) => void;
    const failure = new Promise<never>((_, reject) => { rejectFailure = reject; });
    void failure.catch(() => {});
    worker.addEventListener('error', event => rejectFailure(new Error(`MP3 worker failed: ${event.message}`)));
    worker.addEventListener('messageerror', () => rejectFailure(new Error('MP3 worker message failed')));
    const guarded = async <T>(promise: Promise<T>): Promise<T> => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try { return await Promise.race([promise, failure, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('MP3 worker timed out')), 30000); })]); }
      finally { if (timer !== undefined) clearTimeout(timer); }
    };
    return { ready: guarded(decoder.ready), decode: data => guarded(decoder.decode(data)),
      close: async () => { await guarded(decoder.free()); },
      abort: () => worker.terminate() };
  }, true);
}
export async function decodeMp3Morse(input: Uint8Array, options: MorseAudioDecodeOptions, limits?: Mp3Limits) { const audio = await decodeMp3(input, mergeMp3Limits(options, limits)); return { ...decodePcm(audio, options), integrity: audio.integrity }; }
export async function decodeMp3Auto(input: Uint8Array, options: MorseAutoDecodeOptions = {}, limits?: Mp3Limits) { const audio = await decodeMp3(input, mergeMp3Limits(options, limits)); return { ...decodePcmAuto(audio, options), integrity: audio.integrity }; }
