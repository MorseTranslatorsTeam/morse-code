import {
  createMorseTiming,
  decodeWav,
  decodeWavAuto,
  generateWav,
  type MorseAutoDecodeResult
} from '../src/index.js';

const timing = createMorseTiming('Mañana', { profile: 'spanish', wpm: 15 });
console.log(timing.totalDurationMs);

const wav = generateWav('Mañana', {
  profile: 'spanish',
  wpm: 20,
  sampleRate: 8000,
  frequency: 600
});

const manual = decodeWav(wav, { profile: 'spanish', wpm: 20 });
console.log(manual.text); // MAÑANA
console.log(manual.morse); // -- .- --.-- .- -. .-

const automatic: MorseAutoDecodeResult = decodeWavAuto(wav, {
  profile: 'spanish',
  minWpm: 18,
  maxWpm: 22
});
if (automatic.status === 'decoded') console.log(automatic.text);
else if (automatic.status === 'ambiguous-morse') console.log(automatic.ambiguous);
else console.log(automatic.status);
