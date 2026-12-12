import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome =
  process.env.CHROME_PATH ??
  ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']
    .find(existsSync);

if (!chrome) {
  console.log('SKIPPED (not verified): Chrome/Chromium was not found. Set CHROME_PATH to run the browser smoke test.');
  process.exit(0);
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm'
};

const cspPage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>CSP probe</title>
  <script type="importmap">
  {"imports":{"mpg123-decoder":"/node_modules/mpg123-decoder/index.js","@wasm-audio-decoders/common":"/node_modules/@wasm-audio-decoders/common/index.js","@eshaz/web-worker":"/node_modules/@eshaz/web-worker/browser.js","simple-yenc":"/node_modules/simple-yenc/dist/esm.js"}}
  </script>
</head>
<body>
  <script type="module">
    import { decodeMp3 } from '/dist/adapters/mp3/browser.js';
    try {
      const bytes = new Uint8Array(await (await fetch('/tests/fixtures/mp3/spanish-enye-128.mp3')).arrayBuffer());
      await decodeMp3(bytes);
      window.__cspResult = { blocked: false, message: '' };
    } catch (error) {
      window.__cspResult = { blocked: true, message: error instanceof Error ? error.message : String(error) };
    }
  </script>
</body>
</html>`;

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  if (url.pathname === '/__csp_probe.html') {
    response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'self'; worker-src 'self' blob:"
    });
    response.end(cspPage);
    return;
  }
  const path = resolve(root, `.${decodeURIComponent(url.pathname)}`);
  if (!path.startsWith(root)) {
    response.writeHead(403).end();
    return;
  }
  try {
    const body = readFileSync(path);
    response.writeHead(200, {
      'content-type': mime[extname(path)] ?? 'application/octet-stream',
      'cache-control': 'no-store'
    });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});

const profileDirectory = mkdtempSync(join(tmpdir(), 'morsetranslators-chrome-'));
let browser;

function delay(ms) {
  return new Promise(resolveDelay => setTimeout(resolveDelay, ms));
}

async function waitForDevToolsPort() {
  const file = join(profileDirectory, 'DevToolsActivePort');
  for (let attempt = 0; attempt < 100; attempt++) {
    if (existsSync(file)) {
      const [port] = readFileSync(file, 'utf8').split('\n');
      if (port) return Number(port);
    }
    await delay(100);
  }
  throw new Error('Chrome did not expose a DevTools port');
}

class Cdp {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id !== undefined) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result);
        return;
      }
      for (const listener of this.listeners.get(message.method) ?? []) listener(message.params);
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolveSend, reject) => {
      this.pending.set(id, { resolve: resolveSend, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  once(method) {
    return new Promise(resolveEvent => {
      const listener = params => {
        this.listeners.set(
          method,
          (this.listeners.get(method) ?? []).filter(entry => entry !== listener)
        );
        resolveEvent(params);
      };
      this.listeners.set(method, [...(this.listeners.get(method) ?? []), listener]);
    });
  }
}

async function openTarget(port, url) {
  const response = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, {
    method: 'PUT'
  });
  if (!response.ok) throw new Error(`Could not create Chrome target: ${response.status}`);
  return response.json();
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  }
  return result.result.value;
}

async function navigate(cdp, url) {
  const loaded = cdp.once('Page.loadEventFired');
  await cdp.send('Page.navigate', { url });
  await loaded;
}

try {
  await new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
  const { port: serverPort } = server.address();
  const origin = `http://127.0.0.1:${serverPort}`;

  browser = spawn(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      '--remote-allow-origins=*',
      `--user-data-dir=${profileDirectory}`,
      'about:blank'
    ],
    { stdio: ['ignore', 'ignore', 'ignore'] }
  );

  const devToolsPort = await waitForDevToolsPort();
  const version = await (
    await fetch(`http://127.0.0.1:${devToolsPort}/json/version`)
  ).json();
  const target = await openTarget(devToolsPort, 'about:blank');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolveOpen, rejectOpen) => {
    socket.addEventListener('open', resolveOpen, { once: true });
    socket.addEventListener('error', rejectOpen, { once: true });
  });
  const cdp = new Cdp(socket);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');

  await navigate(cdp, `${origin}/examples/browser-mp3.html`);
  const mp3 = await evaluate(
    cdp,
    `(async () => {
      const { decodeMp3, decodeMp3Morse, decodeMp3Auto } = await import('/dist/adapters/mp3/browser.js');
      const bytes = new Uint8Array(await (await fetch('/tests/fixtures/mp3/spanish-enye-128.mp3')).arrayBuffer());
      const manual = await decodeMp3Morse(bytes, { wpm: 20, profile: 'spanish' });
      const automatic = await decodeMp3Auto(bytes, { profile: 'spanish' });
      let internationalError = '';
      try { await decodeMp3Morse(bytes, { wpm: 20, profile: 'international' }); }
      catch (error) { internationalError = error.message; }
      const internationalAuto = await decodeMp3Auto(bytes, { profile: 'international' });
      let unknownProfileError = '';
      try { await decodeMp3Morse(new Uint8Array(), { wpm: 20, profile: 'bogus' }); }
      catch (error) { unknownProfileError = error.message; }
      let limitError = '';
      try { await decodeMp3(bytes, { maxInputBytes: 10 }); }
      catch (error) { limitError = error.message; }
      return {
        manual: { text: manual.text, morse: manual.morse, integrity: manual.integrity },
        automatic: { status: automatic.status, text: automatic.text },
        internationalError,
        internationalAuto: { status: internationalAuto.status, morse: internationalAuto.candidate?.morse },
        unknownProfileError,
        limitError
      };
    })()`
  );
  assert.deepEqual(mp3.manual, { text: 'Ñ', morse: '--.--', integrity: 'declared-length-verified' });
  assert.deepEqual(mp3.automatic, { status: 'decoded', text: 'Ñ' });
  assert.match(mp3.internationalError, /Invalid Morse code: "--.--"/u);
  assert.deepEqual(mp3.internationalAuto, { status: 'unsupported-morse', morse: '--.--' });
  assert.match(mp3.unknownProfileError, /Unknown Morse profile: "bogus"/u);
  assert.match(mp3.limitError, /exceeds the input limit/u);

  const wav = await evaluate(
    cdp,
    `(async () => {
      const { generateWav, decodeWav, decodeWavAuto } = await import('/dist/index.js');
      const bytes = generateWav('Mañana', { profile: 'spanish', wpm: 20, sampleRate: 8000 });
      const manual = decodeWav(bytes, { profile: 'spanish', wpm: 20 });
      const automatic = decodeWavAuto(bytes, { profile: 'spanish', minWpm: 19, maxWpm: 21 });
      const defaultManual = decodeWav(generateWav('SOS', { wpm: 20, sampleRate: 8000 }), { wpm: 20 });
      let unknownProfileError = '';
      try { generateWav('A', { profile: 'bogus' }); }
      catch (error) { unknownProfileError = error.message; }
      let defaultAccentError = '';
      try { generateWav('Ñ', { wpm: 20 }); }
      catch (error) { defaultAccentError = error.message; }
      return {
        manual: manual.text,
        automatic: { status: automatic.status, text: automatic.text },
        defaultManual: defaultManual.text,
        unknownProfileError,
        defaultAccentError
      };
    })()`
  );
  assert.equal(wav.manual, 'MAÑANA');
  assert.deepEqual(wav.automatic, { status: 'decoded', text: 'MAÑANA' });
  assert.equal(wav.defaultManual, 'SOS');
  assert.match(wav.unknownProfileError, /Unknown Morse profile: "bogus"/u);
  assert.match(wav.defaultAccentError, /Unsupported character "Ñ"/u);

  const invalidation = await evaluate(
    cdp,
    `(() => {
      const result = document.querySelector('#result');
      result.textContent = 'stale result';
      const profile = document.querySelector('#profile');
      profile.value = 'spanish';
      profile.dispatchEvent(new Event('input', { bubbles: true }));
      profile.dispatchEvent(new Event('change', { bubbles: true }));
      return result.textContent;
    })()`
  );
  assert.equal(invalidation, '', 'Changing the profile must clear stale MP3 results');

  const inFlight = await evaluate(
    cdp,
    `(async () => {
      const result = document.querySelector('#result');
      const profile = document.querySelector('#profile');
      const button = document.querySelector('#decode');
      const bytes = await (await fetch('/tests/fixtures/mp3/spanish-enye-128.mp3')).arrayBuffer();
      const transfer = new DataTransfer();
      transfer.items.add(new File([bytes], 'spanish-enye-128.mp3', { type: 'audio/mpeg' }));
      document.querySelector('#file').files = transfer.files;
      profile.value = 'spanish';
      document.querySelector('#wpm').value = '20';
      result.textContent = '';
      button.click();
      await new Promise(resolveWait => setTimeout(resolveWait, 0));
      profile.value = 'german';
      profile.dispatchEvent(new Event('change', { bubbles: true }));
      for (let attempt = 0; attempt < 400 && button.disabled; attempt++) {
        await new Promise(resolveWait => setTimeout(resolveWait, 50));
      }
      await new Promise(resolveWait => setTimeout(resolveWait, 250));
      return result.textContent;
    })()`
  );
  assert.equal(inFlight, '', 'Switching profiles during an MP3 request must discard the stale result');

  await navigate(cdp, `${origin}/__csp_probe.html`);
  const csp = await evaluate(
    cdp,
    `new Promise((resolveResult, reject) => {
      const started = Date.now();
      const poll = () => {
        if (window.__cspResult) return resolveResult(window.__cspResult);
        if (Date.now() - started > 20000) return reject(new Error('CSP probe timed out'));
        setTimeout(poll, 100);
      };
      poll();
    })`
  );
  assert.equal(csp.blocked, true, 'CSP without wasm-unsafe-eval should block WASM compilation');
  assert.match(csp.message, /Content Security Policy|wasm/iu);

  console.log(`browser smoke passed: ${version.Browser}`);
  console.log(`  Browser MP3 Spanish Ñ manual/auto: ${mp3.manual.text} / ${mp3.automatic.text}`);
  console.log(`  Browser MP3 default International rejection: ${mp3.internationalAuto.status}`);
  console.log(`  Profile-aware WAV manual/auto: ${wav.manual} / ${wav.automatic.text}`);
  console.log(`  Default International WAV: ${wav.defaultManual}; accented text rejected`);
  console.log('  Unknown profile and input limit rejected before Worker creation');
  console.log(`  Profile change clears stale results: "${invalidation}"`);
  console.log(`  Profile change during an in-flight request discards the result: "${inFlight}"`);
  console.log(`  CSP blocked WASM as expected: ${csp.message}`);
  socket.close();
} finally {
  if (browser) {
    browser.kill('SIGTERM');
    await delay(500);
    if (browser.exitCode === null) browser.kill('SIGKILL');
  }
  await new Promise(resolveClose => server.close(resolveClose));
  rmSync(profileDirectory, { recursive: true, force: true });
}
