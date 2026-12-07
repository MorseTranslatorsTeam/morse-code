import { readFile } from 'node:fs/promises';
import { decodeWav } from '../dist/index.js';

const [path, wpm, windowMs, thresholdRatio, tolerance, ...extra] = process.argv.slice(2);
if (!path || !wpm || extra.length) {
  console.error('Usage: node examples/node-decode-wav.mjs <input.wav> <wpm> [windowMs] [thresholdRatio] [tolerance]');
  process.exitCode = 1;
} else {
  try {
    const options = { wpm: Number(wpm) };
    if (windowMs !== undefined) options.windowMs = Number(windowMs);
    if (thresholdRatio !== undefined) options.thresholdRatio = Number(thresholdRatio);
    if (tolerance !== undefined) options.tolerance = Number(tolerance);
    const result = decodeWav(await readFile(path), options);
    console.log(`Text: ${result.text}\nMorse: ${result.morse}\nWPM: ${result.wpm}\nDuration: ${result.durationMs} ms\nSample rate: ${result.sampleRate} Hz\nChannels: ${result.channels}`);
  } catch (error) {
    console.error(`Could not decode WAV: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
