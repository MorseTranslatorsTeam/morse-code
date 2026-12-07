import { writeFile } from 'node:fs/promises';
import { generateWav } from '../dist/index.js';

// Run from the repository root after npm run build.
// Optional arguments: output path, text, WPM, frequency (Hz), volume (0–1).
const [output = 'morse-example.wav', text = 'HELLO WORLD', wpm = '20', frequency = '600', volume = '0.5'] = process.argv.slice(2);

try {
  const wav = generateWav(text, {
    wpm: Number(wpm),
    frequency: Number(frequency),
    volume: Number(volume),
    sampleRate: 44100
  });
  // Fail if the destination already exists instead of overwriting it.
  await writeFile(output, wav, { flag: 'wx' });
  console.log(`Saved ${wav.length} bytes to ${output}`);
} catch (error) {
  console.error(`Could not create WAV: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
