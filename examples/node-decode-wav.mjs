import { readFile } from 'node:fs/promises';
import { decodeWav, decodeWavAuto } from '../dist/index.js';

const [path, mode, ...args] = process.argv.slice(2);
const usage = 'Usage:\n  node examples/node-decode-wav.mjs <input.wav> <wpm> [windowMs] [thresholdRatio] [tolerance]\n  node examples/node-decode-wav.mjs <input.wav> auto [minWpm] [maxWpm] [windowMs] [thresholdRatio] [tolerance]';
if (!path || !mode || args.length > (mode === 'auto' ? 5 : 3)) {
  console.error(usage);
  process.exitCode = 1;
} else {
  try {
    const wav = await readFile(path);
    if (mode === 'auto') {
      const options = {};
      ['minWpm', 'maxWpm', 'windowMs', 'thresholdRatio', 'tolerance'].forEach((key, i) => {
        if (args[i] !== undefined) options[key] = Number(args[i]);
      });
      const result = decodeWavAuto(wav, options);
      console.log(`Status: ${result.status}\nDuration: ${result.durationMs} ms\nSample rate: ${result.sampleRate} Hz\nChannels: ${result.channels}`);
      if (result.status === 'decoded') {
        console.log(`Text: ${result.text}\nMorse: ${result.morse}\nWPM: ${result.wpm}\nFeasible WPM: ${result.minWpm}–${result.maxWpm}`);
      } else if (result.status === 'ambiguous') {
        for (const candidate of result.candidates) console.log(`Candidate: ${candidate.wpm} WPM (${candidate.minWpm}–${candidate.maxWpm}) ${candidate.morse} ${candidate.supported ? candidate.text : '[unsupported Morse]'}`);
        console.log('Retry with a candidate WPM in manual mode.');
        process.exitCode = 2;
      } else if (result.status === 'unsupported-morse') {
        console.log(`Unsupported Morse: ${result.candidate.morse}, ${result.candidate.wpm} WPM (${result.candidate.minWpm}–${result.candidate.maxWpm})`);
        process.exitCode = 2;
      } else {
        console.log(result.status === 'no-signal' ? 'No signal detected.' : 'No matching timing found.');
        process.exitCode = 2;
      }
    } else {
      const options = { wpm: Number(mode) };
      ['windowMs', 'thresholdRatio', 'tolerance'].forEach((key, i) => { if (args[i] !== undefined) options[key] = Number(args[i]); });
      const result = decodeWav(wav, options);
      console.log(`Text: ${result.text}\nMorse: ${result.morse}\nWPM: ${result.wpm}\nDuration: ${result.durationMs} ms\nSample rate: ${result.sampleRate} Hz\nChannels: ${result.channels}`);
    }
  } catch (error) {
    console.error(`Could not decode WAV: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
