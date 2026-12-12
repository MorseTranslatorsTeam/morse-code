import { createMorseTiming } from './timing.js';
import { renderTone } from './waveform.js';
import { resolveProfile } from '../profiles.js';
import type { MorseWavOptions } from './types.js';

const HEADER_BYTES = 44;
const MAX_SAMPLES = Math.floor((0xffffffff - 36) / 2);

/**
 * Generate mono 16-bit PCM WAV bytes from text, with no leading or trailing silence.
 * Defaults: 20 WPM, 600 Hz, volume 0.5, 44100 Hz. Invalid parameters,
 * unrepresentable durations and segments too short to render throw RangeError.
 */
export function generateWav(text: string, options: MorseWavOptions = {}): Uint8Array {
  resolveProfile(options.profile);
  const { frequency = 600, volume = 0.5, sampleRate = 44100 } = options;
  if (!Number.isInteger(sampleRate) || sampleRate <= 0 || sampleRate > Math.floor(0xffffffff / 2)) {
    throw new RangeError('Sample rate must be a positive integer representable in a PCM WAV header');
  }
  if (!Number.isFinite(frequency) || frequency <= 0 || frequency >= sampleRate / 2) {
    throw new RangeError('Frequency must be finite, positive, and below half the sample rate');
  }
  if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
    throw new RangeError('Volume must be finite and between 0 and 1');
  }

  const timing = createMorseTiming(text, {
    wpm: options.wpm,
    effectiveWpm: options.effectiveWpm,
    timingMode: options.timingMode,
    profile: options.profile
  });
  const samplesPerUnit = timing.unitDurationMs / 1000 * sampleRate;
  let units = 0;
  let elapsedMs = 0;
  const standardTiming = options.effectiveWpm === undefined || options.effectiveWpm === timing.wpm;
  let previous = 0;
  const boundaries: number[] = [];
  for (const segment of timing.segments) {
    units += segment.units;
    elapsedMs += segment.durationMs;
    const end = standardTiming ? Math.round(units * samplesPerUnit) : Math.round(elapsedMs / 1000 * sampleRate);
    if (!Number.isSafeInteger(end) || end > MAX_SAMPLES) {
      throw new RangeError('WAV data exceeds the RIFF size limit');
    }
    if (end - previous < (segment.type === 'tone' ? 3 : 1)) {
      throw new RangeError('WPM is too fast for the selected sample rate');
    }
    boundaries.push(end);
    previous = end;
  }

  const byteLength = previous * 2;
  const bytes = new Uint8Array(HEADER_BYTES + byteLength);
  const view = new DataView(bytes.buffer);
  function writeTag(offset: number, tag: string): void {
    for (let i = 0; i < tag.length; i++) view.setUint8(offset + i, tag.charCodeAt(i));
  }
  writeTag(0, 'RIFF');
  view.setUint32(4, 36 + byteLength, true);
  writeTag(8, 'WAVE');
  writeTag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeTag(36, 'data');
  view.setUint32(40, byteLength, true);

  let start = 0;
  timing.segments.forEach((segment, index) => {
    const end = boundaries[index]!;
    if (segment.type === 'tone') renderTone(view, start, end, sampleRate, frequency, volume);
    start = end;
  });
  return bytes;
}
