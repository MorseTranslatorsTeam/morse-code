import { decodePcm } from '../../audio/decoder/audio-decoder.js';
import { decodePcmAuto } from '../../audio/decoder/auto-decoder.js';
import { rejectTextProfileOption } from '../../audio/profile-boundary.js';
import { decodeMp3WithEngine, mergeMp3Limits } from './common.js';
import type { Mp3Limits } from './common.js';
import type { MorseAudioDecodeOptions, MorseAutoDecodeOptions } from '../../audio/types.js';
export type { Mp3Limits, Mp3Integrity, Mp3AudioData } from './common.js';

/** Browser MP3 adapter; the WASM decoder runs in a dedicated Web Worker. */
export async function decodeMp3(input: Uint8Array, limits: Mp3Limits = {}) {
  return decodeMp3WithEngine(input, limits, async () => {
    if (typeof Worker === 'undefined') throw new Error('MP3 browser adapter requires Web Worker support');
    // Probe the minimal valid module before the upstream constructor starts an
    // unobservable asynchronous WASM compilation. No Worker exists yet.
    try {
      const module = new WebAssembly.Module(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0));
      new WebAssembly.Instance(module);
    } catch (error) {
      if (error instanceof Error && /content.security.policy|\bcsp\b|wasm-eval/i.test(error.message)) {
        throw new Error('MP3 decoding was blocked by Content Security Policy. Check script-src wasm-unsafe-eval and worker-src blob.', { cause: error });
      }
      throw error;
    }
    const { MPEGDecoderWebWorker } = await import('mpg123-decoder');
    const decoder = new MPEGDecoderWebWorker();
    const worker = decoder as unknown as Worker;
    let rejectFailure!: (error: Error) => void;
    const failure = new Promise<never>((_, reject) => { rejectFailure = reject; });
    void failure.catch(() => {});
    const onError = (event: ErrorEvent) => rejectFailure(new Error(`MP3 worker failed: ${event.message}`));
    const onMessageError = () => rejectFailure(new Error('MP3 worker message failed'));
    worker.addEventListener('error', onError);
    worker.addEventListener('messageerror', onMessageError);
    const removeListeners = () => {
      worker.removeEventListener('error', onError);
      worker.removeEventListener('messageerror', onMessageError);
    };
    const guarded = async <T>(promise: Promise<T>): Promise<T> => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try { return await Promise.race([promise, failure, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('MP3 worker timed out')), 30000); })]); }
      finally { if (timer !== undefined) clearTimeout(timer); }
    };
    return { ready: guarded(decoder.ready), decode: data => guarded(decoder.decode(data)),
      close: async () => { try { await guarded(decoder.free()); } finally { removeListeners(); } },
      abort: () => { removeListeners(); worker.terminate(); } };
  }, true);
}
export async function decodeMp3Morse(input: Uint8Array, options: MorseAudioDecodeOptions, limits?: Mp3Limits) {
  rejectTextProfileOption(options);
  const audio = await decodeMp3(input, mergeMp3Limits(options, limits));
  return { ...decodePcm(audio, options), integrity: audio.integrity };
}
export async function decodeMp3Auto(input: Uint8Array, options: MorseAutoDecodeOptions = {}, limits?: Mp3Limits) {
  rejectTextProfileOption(options);
  const audio = await decodeMp3(input, mergeMp3Limits(options, limits));
  return { ...decodePcmAuto(audio, options), integrity: audio.integrity };
}
