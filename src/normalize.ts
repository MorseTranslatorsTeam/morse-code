/** Normalize plain text to NFC, collapse whitespace, and remove its ends. */
export function normalizeText(input: string): string {
  return input.normalize('NFC').trim().replace(/\s+/gu, ' ');
}

/** Normalize common Morse symbols and whitespace; slash separators remain intact. */
export function normalizeMorse(input: string): string {
  return input.replace(/[·•]/gu, '.').replace(/[−–—]/gu, '-')
    .replace(/\s+/gu, ' ').trim().replace(/\s*\/\s*/gu, ' / ');
}
