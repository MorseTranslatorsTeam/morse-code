import { decodePcm } from '../../audio/decoder/audio-decoder.js';
import { decodePcmAuto } from '../../audio/decoder/auto-decoder.js';
import { rejectTextProfileOption } from '../../audio/profile-boundary.js';
import { decodeMp3WithEngine, mergeMp3Limits } from './common.js';
import type { Mp3Limits } from './common.js';
import type { MorseAudioDecodeOptions, MorseAutoDecodeOptions } from '../../audio/types.js';
export type { Mp3Limits, Mp3Integrity, Mp3AudioData } from './common.js';

/** Node.js MP3 adapter, backed by an optional WASM decoder. */
export async function decodeMp3(input: Uint8Array, limits: Mp3Limits = {}) {
  return decodeMp3WithEngine(input, limits, async () => {
    let mod: typeof import('mpg123-decoder');
    try { mod = await import('mpg123-decoder'); }
    catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ERR_MODULE_NOT_FOUND' && error.message.includes('mpg123-decoder')) throw new Error('MP3 support requires the optional mpg123-decoder package');
      throw error;
    }
    const decoder = new mod.MPEGDecoder();
    let ready = false;
    return { ready: decoder.ready.then(() => { ready = true; }), decode: (data) => decoder.decode(data),
      close: () => decoder.free(), abort: () => { if (ready) decoder.free(); } };
  });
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
