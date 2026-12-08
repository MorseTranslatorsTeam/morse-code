import type { MorseSignalOptions, MorseSignalResult, MorseSignalSegment, WavAudioData } from '../types.js';

/** Analyze energy, not frequency: speech and noise can also be classified as tone. */
export function analyzeMorseSignal(audio: WavAudioData, options: MorseSignalOptions = {}): MorseSignalResult {
  if (!audio || typeof audio !== 'object') throw new TypeError('Audio must be a WavAudioData object');
  const { sampleRate, channels, frameCount, samples } = audio;
  if (!Number.isSafeInteger(sampleRate) || sampleRate <= 0) throw new RangeError('Sample rate must be a positive safe integer');
  if (channels !== 1 && channels !== 2) throw new RangeError('Channels must be 1 or 2');
  if (!Number.isSafeInteger(frameCount) || frameCount < 0) throw new RangeError('Frame count must be a nonnegative safe integer');
  if (!(samples instanceof Float32Array)) throw new TypeError('Samples must be a Float32Array');
  if (!Number.isSafeInteger(frameCount * channels) || samples.length !== frameCount * channels) {
    throw new RangeError('Sample length must equal frame count times channels');
  }
  const { windowMs = 5, thresholdRatio = 0.2, maxAnalysisWindows = 1_000_000 } = options;
  if (!Number.isFinite(windowMs) || windowMs <= 0) throw new RangeError('Window duration must be finite and positive');
  if (!Number.isFinite(thresholdRatio) || thresholdRatio <= 0 || thresholdRatio > 1) {
    throw new RangeError('Threshold ratio must be finite and in (0, 1]');
  }
  const windowFrames = Math.max(1, Math.round((windowMs / 1000) * sampleRate));
  if (!Number.isSafeInteger(windowFrames)) throw new RangeError('Window duration exceeds the supported frame range');

  if (!Number.isSafeInteger(maxAnalysisWindows) || maxAnalysisWindows < 1) throw new RangeError('Maximum analysis windows must be a positive safe integer');
  if (Math.ceil(frameCount / windowFrames) > maxAnalysisWindows) throw new RangeError('Audio exceeds the analysis window limit');

  const levels: number[] = [];
  let peakRms = 0;
  for (let start = 0; start < frameCount; start += windowFrames) {
    const end = Math.min(frameCount, start + windowFrames);
    let energy = 0;
    for (let i = start * channels; i < end * channels; i++) {
      const value = samples[i]!;
      if (!Number.isFinite(value) || value < -1 || value > 1) {
        throw new RangeError('Samples must be finite and between -1 and 1');
      }
      energy += value * value;
    }
    const rms = Math.sqrt(energy / ((end - start) * channels));
    levels.push(rms);
    peakRms = Math.max(peakRms, rms);
  }

  const threshold = peakRms * thresholdRatio;
  const segments: MorseSignalSegment[] = [];
  for (let i = 0; i < levels.length; i++) {
    const startSample = i * windowFrames;
    const endSample = Math.min(frameCount, startSample + windowFrames);
    const type = levels[i]! > 0 && levels[i]! >= threshold ? 'tone' : 'silence';
    const previous = segments.at(-1);
    if (previous?.type === type) {
      previous.endSample = endSample;
      previous.endMs = endSample / sampleRate * 1000;
      previous.durationMs = (endSample - previous.startSample) / sampleRate * 1000;
    } else {
      segments.push({ type, startSample, endSample, startMs: startSample / sampleRate * 1000,
        endMs: endSample / sampleRate * 1000, durationMs: (endSample - startSample) / sampleRate * 1000 });
    }
  }
  return { sampleRate, totalDurationMs: frameCount / sampleRate * 1000, peakRms, threshold, segments };
}
