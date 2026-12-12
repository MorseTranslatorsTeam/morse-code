import { createMorseTiming } from '../src/index.js';

const timing = createMorseTiming('HELLO WORLD', { wpm: 15 });
const spanishTiming = createMorseTiming('Mañana', { profile: 'spanish', wpm: 15 });

console.log(`Speed: ${timing.wpm} WPM`);
console.log(`Total duration: ${timing.totalDurationMs} ms`);
console.log(`Spanish profile duration: ${spanishTiming.totalDurationMs} ms`);
for (const segment of timing.segments) {
  console.log(`${segment.type}: ${segment.units} unit(s), ${segment.durationMs} ms`);
}
