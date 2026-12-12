import { readFile, stat } from 'node:fs/promises';
import { decodeMp3Morse } from '../dist/adapters/mp3/index.js';

const [path, wpmText = '20', effectiveText, profile] = process.argv.slice(2);
if (!path) { console.error('Usage: node examples/node-mp3.mjs input.mp3 [wpm] [effectiveWpm] [profile]'); process.exitCode = 1; }
else {
  try {
    const maxInputBytes = 16 * 1024 * 1024;
    if ((await stat(path)).size > maxInputBytes) throw new RangeError('MP3 input exceeds 16 MiB');
    const bytes = new Uint8Array(await readFile(path));
    const options = effectiveText === undefined ? { wpm: Number(wpmText) } : { wpm: Number(wpmText), effectiveWpm: Number(effectiveText) };
    if (profile !== undefined) options.profile = profile;
    const result = await decodeMp3Morse(bytes, options, { maxInputBytes });
    console.log(result.text);
    console.log(result.morse);
  } catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
}
