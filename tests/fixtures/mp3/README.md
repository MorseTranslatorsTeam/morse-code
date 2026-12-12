# MP3 test fixtures

These fixtures were generated for this project from its own `generateWav()` output and FFmpeg's synthetic sources; no third-party recordings are included. They are checked in so the automated tests do not require FFmpeg.

From the project root after `npm run build`, the source WAVs can be recreated with Node.js:

```sh
node --input-type=module - <<'JS'
import { generateWav } from './dist/index.js';
import { writeFileSync } from 'node:fs';
writeFileSync('/tmp/morse-normal.wav', generateWav('HELLO WORLD', { wpm: 20, sampleRate: 44100 }));
writeFileSync('/tmp/morse-farnsworth.wav', generateWav('SOS', { wpm: 20, effectiveWpm: 10, sampleRate: 44100 }));
writeFileSync('/tmp/morse-short.wav', generateWav('E', { wpm: 15, sampleRate: 44100 }));
writeFileSync('/tmp/morse-spanish-enye.wav', generateWav('Ñ', { profile: 'spanish', wpm: 20, sampleRate: 44100 }));
JS
ffmpeg -i /tmp/morse-normal.wav -ar 22050 -ac 1 -b:a 64k tests/fixtures/mp3/hello-mono-64.mp3
ffmpeg -i /tmp/morse-normal.wav -ar 44100 -ac 2 -b:a 128k tests/fixtures/mp3/hello-stereo-128.mp3
ffmpeg -i /tmp/morse-farnsworth.wav -ar 48000 -ac 2 -b:a 192k tests/fixtures/mp3/sos-farnsworth-192.mp3
ffmpeg -i /tmp/morse-short.wav -ar 44100 -ac 1 -b:a 128k tests/fixtures/mp3/short-e.mp3
ffmpeg -i /tmp/morse-spanish-enye.wav -ar 44100 -ac 1 -b:a 128k tests/fixtures/mp3/spanish-enye-128.mp3
ffmpeg -i /tmp/morse-normal.wav -f lavfi -i 'anoisesrc=color=white:amplitude=0.01:sample_rate=44100:seed=42' -filter_complex '[0:a][1:a]amix=inputs=2:duration=first:normalize=0' -ac 2 -b:a 96k tests/fixtures/mp3/hello-noisy-96.mp3
ffmpeg -i /tmp/morse-normal.wav -af 'adelay=200:all=1,apad=pad_dur=0.3' -ar 44100 -ac 1 -b:a 96k tests/fixtures/mp3/hello-padded-96.mp3
ffmpeg -f lavfi -i 'anullsrc=r=44100:cl=mono' -t 30 -b:a 32k tests/fixtures/mp3/silence-30s.mp3
```

Encoder versions and metadata can change the resulting bytes. The fixtures test actual MPEG decoding; the clean Morse timing comes from this project's generator, so they do not establish decoder accuracy on independently recorded audio.

`hello-lame-vbr.mp3` is a LAME `-V 3` VBR re-encoding of the existing `hello-stereo-128.mp3` fixture, decoded to PCM with FFmpeg first. It is synthetic test audio, not a field recording.
