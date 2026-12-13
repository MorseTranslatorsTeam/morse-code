# Migrating from 1.x to 2.0

`morsetranslators@2.0.0` keeps the existing default International Morse runtime
behavior. The major version is required by two TypeScript declaration changes in the
automatic audio-decoding result types. JavaScript consumers that only read decoded
text are not required to change their runtime calls.

## Change summary

| Area | 1.0.0 | 2.0.0 | Migration required |
| --- | --- | --- | --- |
| Default `encode()` / `decode()` | International Morse | Unchanged | No |
| Text and WAV APIs | Existing behavior | Unchanged | No |
| `decodeWavAuto()` statuses | Five statuses | Five legacy statuses plus `ambiguous-morse` | Yes, for exhaustive TypeScript switches |
| Unsupported automatic candidates | `{ supported: false }` | `{ supported: false, reason, ... }` | Yes, for TypeScript construction or direct narrowing |
| Text profiles | Not available | Optional `profile` option | No, unless adopting profiles |
| MP3 entry points | `/mp3`, `/mp3/node`, `/mp3/browser` | Unchanged | No |
| Package format | ESM, Node.js >=22 | Unchanged | No |

## 1. Handle `ambiguous-morse` in exhaustive switches

1.x consumers sometimes use an `assertNever` fallback to prove that every automatic
decode status is handled:

```ts
import type { MorseAutoDecodeResult } from 'morsetranslators';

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
function describe(result: MorseAutoDecodeResult): string {
  switch (result.status) {
    case 'decoded':
      return result.text;
    case 'ambiguous':
      return result.candidates.map(describeCandidate).join(', ');
    case 'ambiguous-morse':
      return result.ambiguous
        .map(candidate => candidate.characters.join(' / '))
        .join(', ');
    case 'unsupported-morse':
      return result.candidate.morse;
    case 'no-signal':
    case 'no-match':
      return result.status;
  }
}
```

For forward-compatible code, keep a default branch instead of `assertNever`:

```ts
default:
  return `Unhandled decode status: ${String(result)}`;
```

The default branch lets a future additive status compile without changing every
consumer immediately.

## 2. Handle candidate `reason` for unsupported results

The `supported: false` branch now includes a required discriminator:

```ts
type MorseAutoDecodeCandidate = MorseWpmCandidate & (
  | { supported: true; text: string }
  | { supported: false; reason: 'unsupported-morse' }
  | {
      supported: false;
      reason: 'ambiguous-morse';
      ambiguous: MorseDecodeCandidate[];
    }
);
```

Consumers that construct a candidate literal must add `reason`:

```ts
const candidate: MorseAutoDecodeCandidate = {
  ...timingCandidate,
  supported: false,
  reason: 'unsupported-morse'
};
```

Consumers that only read the value can narrow it:

```ts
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
encode('Mañana');                    // RangeError in international
encode('Mañana', { profile: 'spanish' });
```

The following additive APIs are available if needed:

- `listProfiles()` and `getProfile()`.
- `decodeCandidates()` for token-level character candidates.
- Operational-signal and prosign lookup/encoding helpers.
- `ambiguous-morse` and candidate `reason` metadata from automatic decoding.

No migration is required to keep using the 1.x default behavior.

## 4. Entry points and the optional MP3 peer

The public entry points are unchanged:

```ts
import { encode, decode } from 'morsetranslators';
import { decodeMp3 } from 'morsetranslators/mp3';
import { decodeMp3 } from 'morsetranslators/mp3/node';
import { decodeMp3 } from 'morsetranslators/mp3/browser';
```

MP3 support still requires the separately installed optional peer:

```sh
npm install morsetranslators@2.0.0
npm install mpg123-decoder@1.0.3
```

The core package does not bundle the MP3 decoder or its WASM. Review the third-party
notices and licensing evidence before distributing a bundled application.

## 5. Verification after upgrading

Recommended checks:

```sh
npm test
npm run build
npm run typecheck:examples
npm run verify:package
npm run verify:compatibility
```

`verify:compatibility` installs published `1.0.0` and the current candidate tarball,
compares runtime behavior and declarations, and reports the deliberate TypeScript
source breaks described above. It is a compatibility aid, not legal advice.
