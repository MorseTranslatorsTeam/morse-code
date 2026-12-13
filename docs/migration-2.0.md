# Migrating from 1.x to 2.0

`morsetranslators@2.0.0` keeps the existing supported International Morse mappings
and the default text and audio results for valid input. The major version is required
by two TypeScript declaration changes in the automatic audio-decoding result types.
JavaScript consumers that only read decoded text do not need to change their runtime
calls.

The 2.0 line also includes intentional input-handling improvements that landed after
published `1.0.0`: NFC normalization, typographic aliases, richer unsupported-character
diagnostics, optional text profiles, and additive operational-signal/prosign APIs.
Most consumers are unaffected, but code that depends on exact error strings or on
accented input being rejected should review those changes.

## Change summary

| Area | 1.0.0 | 2.0.0 | Migration required |
| --- | --- | --- | --- |
| Default `encode()` / `decode()` | International Morse | Unchanged | No |
| Text and WAV APIs | Existing behavior | Unchanged | No |
| Input normalization | No NFC normalization | NFC canonical equivalence | Review invalid-input assumptions |
| Typographic aliases | Limited | `’`, `–`, `−`, `“`, `”`, and `×` accepted as input aliases | Only if exact accepted-input behavior matters |
| Unsupported-character errors | Basic message | Adds normalized character, code point, and UTF-16 offset | Yes, if matching exact error strings |
| Invalid Morse errors | Basic message | Keeps `RangeError` but adds the selected profile name | Yes, if matching exact error strings |
| `decodeWavAuto()` statuses | Five statuses | Five legacy statuses plus `ambiguous-morse` | Yes, for exhaustive TypeScript switches |
| Unsupported automatic candidates | `{ supported: false }` | `{ supported: false, reason, ... }` | Yes, for TypeScript construction or direct narrowing |
| Text profiles | Not available | Optional `profile` option | No, unless adopting profiles |
| Operational signals and prosigns | Not available | Additive lookup and encoding helpers | No |
| MP3 entry points | `/mp3`, `/mp3/node`, `/mp3/browser` | Unchanged | No |
| Package format | ESM, Node.js >=22 | Unchanged | No |

The typographic aliases only affect input. Decoded output still uses the canonical
ASCII characters, and `×` still encodes as `X`.

Invalid Morse input remains a `RangeError`, but the message now identifies the profile.
For example, `decode('........')` reports:

```text
Invalid Morse code: "........" for profile "international"
```

## 1. Handle `ambiguous-morse` in exhaustive switches

1.x consumers sometimes use an `assertNever` fallback to prove that every automatic
decode status is handled:

```ts
import type { MorseAutoDecodeResult } from 'morsetranslators';

function assertNever(value: never): never {
  throw new Error(String(value));
}

function describe(result: MorseAutoDecodeResult): string {
  switch (result.status) {
    case 'decoded':
      return result.text;
    case 'ambiguous':
      return String(result.candidates.length);
    case 'unsupported-morse':
      return result.candidate.morse;
    case 'no-signal':
    case 'no-match':
      return result.status;
    default:
      return assertNever(result);
  }
}
```

This no longer compiles because 2.0 adds `ambiguous-morse`. The two ambiguity states
mean different things:

- `ambiguous`: the WPM/timing interpretation is not unique.
- `ambiguous-morse`: one timing interpretation was found, but a Morse token maps to
  multiple characters in the selected profile.

Add explicit handling:

```ts
import type { MorseAutoDecodeResult } from 'morsetranslators';

function describe(result: MorseAutoDecodeResult): string {
  switch (result.status) {
    case 'decoded':
      return result.text;
    case 'ambiguous':
      return result.candidates.map(candidate => candidate.morse).join(', ');
    case 'ambiguous-morse':
      return result.ambiguous
        .map(candidate => candidate.characters.join(' / '))
        .join(', ');
    case 'unsupported-morse':
      return result.candidate.morse;
    case 'no-signal':
    case 'no-match':
      return result.status;
    default:
      return `Unhandled decode status: ${String(result)}`;
  }
}
```

Keep the default branch in forward-compatible code. It lets a future additive status
compile without changing every consumer immediately. If the switch is intentionally
exhaustive, leave out the default branch and handle every current status explicitly.

## 2. Handle candidate `reason` for unsupported results

The `supported: false` branch now includes a required discriminator:

```ts
import type {
  MorseDecodeCandidate,
  MorseWpmCandidate
} from 'morsetranslators';

type CandidateShape = MorseWpmCandidate & (
  | { supported: true; text: string }
  | { supported: false; reason: 'unsupported-morse' }
  | {
      supported: false;
      reason: 'ambiguous-morse';
      ambiguous: MorseDecodeCandidate[];
    }
);
```

The package exports this shape as `MorseAutoDecodeCandidate`.

Consumers that construct a candidate literal must add `reason`:

```ts
import type {
  MorseAutoDecodeCandidate,
  MorseWpmCandidate
} from 'morsetranslators';

declare const timingCandidate: MorseWpmCandidate;

const candidate: MorseAutoDecodeCandidate = {
  ...timingCandidate,
  supported: false,
  reason: 'unsupported-morse'
};
```

Consumers that only read the value can narrow it:

```ts
import type { MorseAutoDecodeCandidate } from 'morsetranslators';

function describeCandidate(candidate: MorseAutoDecodeCandidate): string {
  if (candidate.supported) return candidate.text;

  if (candidate.reason === 'ambiguous-morse') {
    return candidate.ambiguous
      .map(entry => entry.characters.join(' / '))
      .join(', ');
  }

  return 'unsupported Morse';
}
```

Code that only reads `candidate.supported` and `candidate.text` continues to work
without changes.

## 3. Optional profile and audio APIs

Profiles remain opt-in. Omitting `profile` keeps every text, timing, WAV, and MP3 API
on the default `international` character set:

```ts
import { encode } from 'morsetranslators';

encode('Mañana');                    // RangeError in international
encode('Mañana', { profile: 'spanish' });
```

The following additive APIs are available if needed:

- `listProfiles()` and `getProfile()`.
- `decodeCandidates()` for token-level character candidates.
- Operational-signal and prosign lookup/encoding helpers.
- `ambiguous-morse` and candidate `reason` metadata from automatic decoding.

No API migration is required to keep using the default `international` profile, but
review the input-normalization, alias, and error-message changes described above.

## 4. Entry points and the optional MP3 peer

The public entry points are unchanged:

```ts
import { encode, decode } from 'morsetranslators';
import { decodeMp3 } from 'morsetranslators/mp3';
import { decodeMp3 as decodeMp3Node } from 'morsetranslators/mp3/node';
import { decodeMp3 as decodeMp3Browser } from 'morsetranslators/mp3/browser';

void [encode, decode, decodeMp3, decodeMp3Node, decodeMp3Browser];
```

MP3 support still requires the separately installed optional peer. The `2.0.0`
installation command becomes valid only after the package is published:

```sh
npm install morsetranslators@2.0.0   # after publication
npm install mpg123-decoder@1.0.3
```

Until publication, install the reviewed candidate tarball or continue using the
published `1.0.0`.

The core package does not bundle the MP3 decoder or its WASM. Review the third-party
notices and licensing evidence before distributing a bundled application.

## 5. Maintainer verification (repository only)

The following commands are maintenance scripts for this repository. They are not
published npm scripts and are not expected to exist in a consumer application:

```sh
npm test
npm run build
npm run typecheck:examples
npm run verify:package
npm run verify:compatibility
```

After upgrading an application, run that application's own test and build pipeline.
There is no consumer-side `verify:package` or `verify:compatibility` command.

`verify:compatibility` installs published `1.0.0` and the current candidate tarball,
compares runtime behavior and declarations, and reports the deliberate TypeScript
source breaks described above. It is a compatibility aid, not legal advice.
