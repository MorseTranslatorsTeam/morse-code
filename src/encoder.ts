import { lookupMorseCode, resolveProfile, type MorseProfileOptions } from './profiles.js';
import { normalizeText } from './normalize.js';

function codePointLabel(character: string): string {
  return `U+${character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** Encode text using spaces between characters and ` / ` between words.
 * Text is normalized to NFC and whitespace is collapsed. Unsupported
 * characters cause a RangeError whose offset counts UTF-16 code units in the
 * normalized text.
 */
export function encode(text: string, options: MorseProfileOptions = {}): string {
  const profile = resolveProfile(options.profile);
  const normalized = normalizeText(text);
  if (!normalized) return '';
  const words: string[] = [];
  let word: string[] = [];
  let offset = 0;
  for (const character of normalized) {
    if (character === ' ') {
      words.push(word.join(' '));
      word = [];
      offset += character.length;
      continue;
    }
    const code = lookupMorseCode(profile, character);
    if (code === undefined) {
      throw new RangeError(
        `Unsupported character ${JSON.stringify(character)} (${codePointLabel(character)}) ` +
        `at UTF-16 offset ${offset} in normalized text for profile "${profile.id}"`
      );
    }
    word.push(code);
    offset += character.length;
  }
  words.push(word.join(' '));
  return words.join(' / ');
}
