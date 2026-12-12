import {
  internationalEntries,
  internationalTextAliases
} from './alphabet.js';
import { normalizeMorse } from './normalize.js';
import type { MorseAlphabet } from './types.js';

export type MorseProfileId =
  | 'international'
  | 'extended-punctuation'
  | 'spanish'
  | 'german'
  | 'french'
  | 'portuguese';

export interface MorseProfileOptions {
  readonly profile?: MorseProfileId;
}

export interface MorseProfileSource {
  readonly title: string;
  readonly url: string;
  readonly edition?: string;
  readonly scope: 'itu' | 'national' | 'historical' | 'community' | 'secondary';
}

export interface MorseReverseCollision {
  readonly code: string;
  readonly characters: readonly string[];
}

export interface MorseProfile {
  readonly id: MorseProfileId;
  readonly displayName: string;
  readonly description: string;
  readonly normalization: 'NFC';
  readonly casePolicy: 'explicit-case-aliases';
  readonly alphabet: MorseAlphabet;
  readonly aliases: Readonly<Record<string, string>>;
  readonly ambiguousCodes: readonly MorseReverseCollision[];
  readonly sources: readonly MorseProfileSource[];
}

export interface MorseDecodeCandidate {
  readonly wordIndex: number;
  readonly code: string;
  readonly characters: readonly string[];
}

interface ProfileDefinition {
  readonly id: MorseProfileId;
  readonly displayName: string;
  readonly description: string;
  readonly entries: readonly (readonly [string, string])[];
  readonly extraAliases?: Readonly<Record<string, string>>;
  readonly sources: readonly MorseProfileSource[];
}

/** @internal */
export interface InternalProfile {
  readonly id: MorseProfileId;
  readonly displayName: string;
  readonly description: string;
  readonly normalization: 'NFC';
  readonly casePolicy: 'explicit-case-aliases';
  readonly alphabet: Readonly<Record<string, string>>;
  readonly aliases: Readonly<Record<string, string>>;
  readonly reverse: Readonly<Record<string, readonly string[]>>;
  readonly ambiguousCodes: readonly MorseReverseCollision[];
  readonly sources: readonly MorseProfileSource[];
}

const ituMorseStandard = {
  title: 'ITU-R M.1677-1, International Morse code',
  url: 'https://www.itu.int/rec/R-REC-M.1677-1-200910-I/en',
  edition: '10/2009',
  scope: 'itu' as const
};

const itu1949TelegraphRegulations = {
  title: 'ITU Telegraph Regulations (Paris, 1949), Article 34, section 262',
  url: 'https://search.itu.int/history/HistoryDigitalCollectionDocLibrary/1.36.48.en.100.pdf',
  edition: '1949, page 44',
  scope: 'historical' as const
};

const morseCodeWorldChart = {
  title: 'Morse Code World, International Morse Code character chart',
  url: 'https://morsecode.world/international/morse2.html',
  scope: 'secondary' as const
};

const frenchReferenceTable = {
  title: 'Code Morse international, Tables d’encodage (French Wikipedia)',
  url: 'https://fr.wikipedia.org/wiki/Code_Morse_international',
  scope: 'community' as const
};

const tooleemFrenchReferenceTable = {
  title: 'Tooleem, Convertisseur de code Morse, French character table',
  url: 'https://tooleem.com/fr/tools/morse-code-converter',
  scope: 'secondary' as const
};

const portugueseReferenceTable = {
  title: 'Código Morse, Outros caracteres (Portuguese Wikipedia)',
  url: 'https://pt.wikipedia.org/wiki/C%C3%B3digo_Morse',
  scope: 'community' as const
};

const tooleemPortugueseReferenceTable = {
  title: 'Tooleem, Conversor de código Morse, Portuguese character table',
  url: 'https://tooleem.com/pt-br/tools/morse-code-converter',
  scope: 'secondary' as const
};

function extraEntries(
  ...entries: readonly (readonly [string, string])[]
): readonly (readonly [string, string])[] {
  return Object.freeze([...internationalEntries, ...entries]);
}

const definitions: readonly ProfileDefinition[] = Object.freeze([
  {
    id: 'international',
    displayName: 'International Morse',
    description: 'The ITU-R M.1677-1 character set and the Phase 6.1 normalization behavior.',
    entries: internationalEntries,
    sources: [ituMorseStandard]
  },
  {
    id: 'extended-punctuation',
    displayName: 'International Morse with extended punctuation',
    description: 'The international character set plus non-ITU punctuation with common usage.',
    entries: extraEntries(
      ['!', '-.-.--'],
      [';', '-.-.-.'],
      ['&', '.-...'],
      ['_', '..--.-'],
      ['$', '...-..-']
    ),
    sources: [ituMorseStandard, morseCodeWorldChart, frenchReferenceTable]
  },
  {
    id: 'spanish',
    displayName: 'Spanish Morse extensions',
    description: 'The international character set plus historically recognized Spanish extensions.',
    entries: extraEntries(
      ['Á', '.--.-'],
      ['Ñ', '--.--'],
      ['Ü', '..--']
    ),
    sources: [ituMorseStandard, itu1949TelegraphRegulations, morseCodeWorldChart]
  },
  {
    id: 'german',
    displayName: 'German Morse extensions',
    description: 'The international character set plus the German extensions in the 1949 ITU table.',
    entries: extraEntries(
      ['Ä', '.-.-'],
      ['Ö', '---.'],
      ['Ü', '..--']
    ),
    sources: [ituMorseStandard, itu1949TelegraphRegulations, morseCodeWorldChart]
  },
  {
    id: 'french',
    displayName: 'French Morse community extensions',
    description:
      'The international character set plus a limited French accent subset documented by community tables; this is not a claim of official national coverage.',
    entries: extraEntries(
      ['À', '.--.-'],
      ['Ç', '-.-..'],
      ['È', '.-..-']
    ),
    sources: [
      ituMorseStandard,
      morseCodeWorldChart,
      frenchReferenceTable,
      tooleemFrenchReferenceTable
    ]
  },
  {
    id: 'portuguese',
    displayName: 'Portuguese Morse community extensions',
    description:
      'The international character set plus a limited Portuguese accent subset documented by community tables; this is not a claim of official national coverage.',
    entries: extraEntries(
      ['À', '.--.-'],
      ['Ç', '-.-..']
    ),
    sources: [
      ituMorseStandard,
      morseCodeWorldChart,
      portugueseReferenceTable,
      tooleemPortugueseReferenceTable
    ]
  }
]);

function fail(message: string): never {
  throw new RangeError(message);
}

function createProfile(definition: ProfileDefinition): InternalProfile {
  const alphabet = Object.create(null) as Record<string, string>;
  const normalizedKeys = new Set<string>();
  const reverse: Record<string, string[]> = Object.create(null);

  for (const [character, code] of definition.entries) {
    const normalized = character.normalize('NFC');
    if (normalized !== character) {
      fail(`Profile "${definition.id}" contains a non-NFC key: ${JSON.stringify(character)}`);
    }
    if (Array.from(normalized).length !== 1) {
      fail(`Profile "${definition.id}" contains a multi-character key: ${JSON.stringify(character)}`);
    }
    if (!/^[.-]+$/u.test(code)) {
      fail(`Profile "${definition.id}" contains an invalid Morse code for ${JSON.stringify(character)}`);
    }
    if (Object.hasOwn(alphabet, character) || normalizedKeys.has(normalized)) {
      fail(`Profile "${definition.id}" contains a duplicate character: ${JSON.stringify(character)}`);
    }
    alphabet[character] = code;
    normalizedKeys.add(normalized);
    const characters = Object.hasOwn(reverse, code) ? reverse[code] : undefined;
    if (characters === undefined) reverse[code] = [character];
    else characters.push(character);
  }

  const aliases = Object.create(null) as Record<string, string>;
  function addAlias(alias: string, target: string): void {
    const normalizedAlias = alias.normalize('NFC');
    if (normalizedAlias !== alias) {
      fail(`Profile "${definition.id}" contains a non-NFC alias: ${JSON.stringify(alias)}`);
    }
    if (Array.from(normalizedAlias).length !== 1) {
      fail(`Profile "${definition.id}" contains a multi-character alias: ${JSON.stringify(alias)}`);
    }
    if (Object.hasOwn(alphabet, normalizedAlias)) {
      fail(`Profile "${definition.id}" alias collides with a canonical character: ${JSON.stringify(alias)}`);
    }
    if (Object.hasOwn(aliases, normalizedAlias)) {
      fail(`Profile "${definition.id}" contains a duplicate alias: ${JSON.stringify(alias)}`);
    }
    if (!Object.hasOwn(alphabet, target)) {
      fail(`Profile "${definition.id}" alias targets an unknown character: ${JSON.stringify(target)}`);
    }
    aliases[normalizedAlias] = target;
  }

  for (const [alias, target] of Object.entries(internationalTextAliases)) addAlias(alias, target);
  for (const [alias, target] of Object.entries(definition.extraAliases ?? {})) addAlias(alias, target);
  for (const character of normalizedKeys) {
    const lower = character.toLowerCase();
    if (lower !== character && Array.from(lower).length === 1 && lower.toUpperCase() === character) {
      addAlias(lower, character);
    }
  }

  const reverseEntries = Object.entries(reverse);
  const ambiguousCodes = reverseEntries
    .filter(([, characters]) => characters.length > 1)
    .map(([code, characters]) => ({ code, characters: Object.freeze([...characters]) }))
    .sort((left, right) => left.code.localeCompare(right.code));
  const frozenReverse: Record<string, readonly string[]> = Object.create(null);
  for (const [code, characters] of reverseEntries) frozenReverse[code] = Object.freeze([...characters]);

  return Object.freeze({
    id: definition.id,
    displayName: definition.displayName,
    description: definition.description,
    normalization: 'NFC',
    casePolicy: 'explicit-case-aliases',
    alphabet: Object.freeze(alphabet),
    aliases: Object.freeze(aliases),
    reverse: Object.freeze(frozenReverse),
    ambiguousCodes: Object.freeze(ambiguousCodes),
    sources: Object.freeze(definition.sources.map(source => Object.freeze({ ...source })))
  });
}

const profiles: readonly InternalProfile[] = Object.freeze(definitions.map(createProfile));
const profilesById: Readonly<Record<string, InternalProfile>> = Object.freeze(
  Object.assign(
    Object.create(null) as Record<string, InternalProfile>,
    Object.fromEntries(profiles.map(profile => [profile.id, profile]))
  )
);

function copyRecord(record: Readonly<Record<string, string>>): Record<string, string> {
  return Object.assign(Object.create(null) as Record<string, string>, record);
}

function copyProfile(profile: InternalProfile): MorseProfile {
  return {
    id: profile.id,
    displayName: profile.displayName,
    description: profile.description,
    normalization: profile.normalization,
    casePolicy: profile.casePolicy,
    alphabet: Object.assign(Object.create(null) as MorseAlphabet, profile.alphabet),
    aliases: copyRecord(profile.aliases),
    ambiguousCodes: profile.ambiguousCodes.map(collision => ({
      code: collision.code,
      characters: [...collision.characters]
    })),
    sources: profile.sources.map(source => ({ ...source }))
  };
}

/** Return independent copies of all built-in profiles. */
export function listProfiles(): MorseProfile[] {
  return profiles.map(copyProfile);
}

/** Return an independent copy of one profile, or undefined for an unknown id. */
export function getProfile(id: string): MorseProfile | undefined {
  const key = typeof id === 'string' ? id.trim().toLowerCase() : '';
  const profile = Object.hasOwn(profilesById, key) ? profilesById[key] : undefined;
  return profile === undefined ? undefined : copyProfile(profile);
}

/** @internal Resolve a profile id and throw an explicit error for unknown ids. */
export function resolveProfile(id: string | undefined): InternalProfile {
  const key = id === undefined ? 'international' : typeof id === 'string' ? id.trim().toLowerCase() : '';
  const profile = Object.hasOwn(profilesById, key) ? profilesById[key] : undefined;
  if (profile === undefined) fail(`Unknown Morse profile: ${JSON.stringify(id)}`);
  return profile;
}

/** @internal Resolve the active profile and look up one normalized character. */
export function lookupMorseCode(profile: InternalProfile, character: string): string | undefined {
  const normalized = character.normalize('NFC');
  if (Object.hasOwn(profile.alphabet, normalized)) return profile.alphabet[normalized];
  if (Object.hasOwn(profile.aliases, normalized)) {
    return profile.alphabet[profile.aliases[normalized]!];
  }
  return undefined;
}

/** @internal Return all canonical characters for a Morse token. */
export function getCodeCandidates(profile: InternalProfile, code: string): readonly string[] {
  return Object.hasOwn(profile.reverse, code) ? profile.reverse[code]! : [];
}

/** Look up one supported character after NFC normalization in the selected profile. */
export function getMorseCode(character: string, options: MorseProfileOptions = {}): string | undefined {
  return lookupMorseCode(resolveProfile(options.profile), character);
}

/** Return an independent, null-prototype copy of a profile's canonical mapping. */
export function getAlphabet(options: MorseProfileOptions = {}): MorseAlphabet {
  return Object.assign(Object.create(null) as MorseAlphabet, resolveProfile(options.profile).alphabet);
}

/** Return token-level decode candidates without expanding a whole message. */
export function decodeCandidates(
  morse: string,
  options: MorseProfileOptions = {}
): MorseDecodeCandidate[] {
  return decodeCandidatesWithProfile(morse, resolveProfile(options.profile));
}

/** @internal */
export function decodeCandidatesWithProfile(
  morse: string,
  profile: InternalProfile
): MorseDecodeCandidate[] {
  const normalized = normalizeMorse(morse);
  if (!normalized) return [];
  const words = normalized.split(' / ');
  if (words.some(word => !word)) throw new RangeError('Malformed Morse word separator');
  const candidates: MorseDecodeCandidate[] = [];
  words.forEach((word, wordIndex) => {
    for (const code of word.split(' ')) {
      const characters = getCodeCandidates(profile, code);
      if (characters.length === 0) {
        throw new RangeError(`Invalid Morse code: ${JSON.stringify(code)} for profile "${profile.id}"`);
      }
      candidates.push({ wordIndex, code, characters: Object.freeze([...characters]) });
    }
  });
  return candidates;
}

/** @internal Create a synthetic profile for collision tests only. */
export function createProfileForTesting(
  extra: readonly (readonly [string, string])[],
  options: { readonly aliases?: Readonly<Record<string, string>> } = {}
): InternalProfile {
  return createProfile({
    id: 'international',
    displayName: 'Synthetic test profile',
    description: 'Internal profile used to exercise reverse-collision handling.',
    entries: extraEntries(...extra),
    extraAliases: options.aliases,
    sources: []
  });
}

