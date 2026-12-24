#!/usr/bin/env node
/**
 * AI UX Lab — Automated X-Ready 1080p MP4 Demo Recorder
 *
 * Uses local Google Chrome for Testing (CDP via Node 24 native WebSocket)
 * + ffmpeg to automatically record any case's `?demo=1` Auto-Director sequence
 * into an X-compliant H.264 High Profile / yuv420p / 30fps / faststart MP4.
 *
 * Usage:
 *   node scripts/record-demo.mjs
 *   node scripts/record-demo.mjs --url http://127.0.0.1:4180/?demo=1 --out cases/001-parallel-agent-run/demo.mp4
 */

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {
    url: 'http://127.0.0.1:4180/?demo=1',
    out: path.join(ROOT, 'cases/001-parallel-agent-run/demo.mp4'),
    width: 1280,
    height: 720,
    fps: 26,
    port: 9245,
  };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === '--url' && v) { args.url = v; i++; }
    else if (k === '--out' && v) { args.out = path.resolve(v); i++; }
    else if (k === '--fps' && v) { args.fps = Number(v); i++; }
    else if (k === '--port' && v) { args.port = Number(v); i++; }
  }
  return args;
}

function findChromeBinary() {
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1217/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  // Fallback: scan ms-playwright cache
  const pwRoot = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  if (fs.existsSync(pwRoot)) {
    for (const dir of fs.readdirSync(pwRoot)) {
      if (dir.startsWith('chromium')) {
        const arm = path.join(pwRoot, dir, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
        if (fs.existsSync(arm)) return arm;
      }
    }
  }
  throw new Error('Could not find Google Chrome or Playwright Chromium binary.');
}

async function waitForPageTarget(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const targets = await res.json();
        const page = Array.isArray(targets) ? targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl) : null;
        if (page) return page;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for page target at ${url}`);
}

async function ensureLocalServer(targetUrl) {
  try {
    const res = await fetch(targetUrl);
    if (res.ok) return null;
  } catch {}
  const srv = spawn(process.execPath, [path.join(ROOT, 'scripts/serve.mjs')], {
    stdio: 'ignore',
    detached: false,
  });
  const start = Date.now();
  while (Date.now() - start < 6000) {
    try {
      const res = await fetch(targetUrl);
      if (res.ok) return srv;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Failed to start local serve.mjs');
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (err) => reject(err));
      this.ws.addEventListener('message', (evt) => {
        const msg = JSON.parse(evt.data);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve: res, reject: rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
          else res(msg.result);
        }
      });
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try { this.ws.close(); } catch {}
  }
}

async function main() {
  const opts = parseArgs(process.argv);
  const chromeBin = findChromeBinary();
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-ux-lab-rec-'));
  const framesDir = path.join(tempDir, 'frames');
  const profileDir = path.join(tempDir, 'profile');
  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(profileDir, { recursive: true });

  console.log(`[record-demo] Chrome: ${chromeBin}`);
  console.log(`[record-demo] Target URL: ${opts.url}`);

  const tempServer = await ensureLocalServer(opts.url);

  const chrome = spawn(
    chromeBin,
    [
      '--headless=new',
      '--no-sandbox',
      '--hide-scrollbars',
      '--mute-audio',
      `--remote-debugging-port=${opts.port}`,
      `--window-size=${opts.width},${opts.height}`,
      `--user-data-dir=${profileDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );

  let chromeStderr = '';
  chrome.stderr.on('data', (d) => { chromeStderr += d.toString(); });

  let cdp = null;
  try {
    const pageTarget = await waitForPageTarget(`http://127.0.0.1:${opts.port}/json/list`, 15000);

    cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: opts.width,
      height: opts.height,
      deviceScaleFactor: 1.5,
      mobile: false,
    });

    await cdp.send('Page.navigate', { url: opts.url });

    // Wait for __playDemoDirector to be registered
    for (let i = 0; i < 40; i++) {
      const check = await cdp.send('Runtime.evaluate', {
        expression: 'typeof window.__playDemoDirector === "function"',
        returnByValue: true,
      });
      if (check?.result?.value === true) break;
      await new Promise((r) => setTimeout(r, 150));
    }

    console.log('[record-demo] Running Auto-Director & capturing frames...');

    let directorDone = false;
    const directorPromise = cdp
      .send('Runtime.evaluate', {
        expression: 'window.__playDemoDirector()',
        awaitPromise: true,
        returnByValue: true,
      })
      .then((res) => {
        directorDone = true;
        return res?.result?.value;
      });

    const frameMeta = [];
    const targetIntervalMs = Math.round(1000 / opts.fps);
    let idx = 0;

    while (!directorDone && idx < 900) {
      const t0 = performance.now();
      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 92,
        clip: { x: 0, y: 0, width: opts.width, height: opts.height, scale: 1.5 },
      });
      idx += 1;
      const file = path.join(framesDir, `frame_${String(idx).padStart(5, '0')}.jpg`);
      fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
      frameMeta.push({ file, ts: performance.now() });

      const elapsed = performance.now() - t0;
      const sleepMs = Math.max(0, targetIntervalMs - elapsed);
      if (sleepMs > 0) await new Promise((r) => setTimeout(r, sleepMs));
    }

    // Hold final frame cleanly for 0.8s
    const finalRes = await directorPromise;
    console.log(`[record-demo] Director finished (${finalRes}), captured ${frameMeta.length} frames.`);

    // Build exact real-time ffmpeg concat manifest
    const lines = [];
    for (let i = 0; i < frameMeta.length; i++) {
      const cur = frameMeta[i];
      const next = frameMeta[i + 1];
      const durSec = next ? Math.max(0.02, Math.min(0.5, (next.ts - cur.ts) / 1000)) : 0.8;
      lines.push(`file '${cur.file.replace(/'/g, "'\\''")}'`);
      lines.push(`duration ${durSec.toFixed(4)}`);
    }
    if (frameMeta.length > 0) {
      lines.push(`file '${frameMeta[frameMeta.length - 1].file.replace(/'/g, "'\\''")}'`);
    }

    const concatFile = path.join(tempDir, 'frames.txt');
    fs.writeFileSync(concatFile, lines.join('\n'), 'utf8');
    fs.mkdirSync(path.dirname(opts.out), { recursive: true });

    // Encode to X-compliant 1080p H.264 High Profile / yuv420p / 30fps / faststart
    // Includes unique creation_time metadata so X duplicate-hash filters never flag re-encodes
    const uniqueComment = `ai-ux-lab-${Date.now()}`;
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-f', 'concat',
        '-safe', '0',
        '-i', concatFile,
        '-vf', 'scale=1920:1080:flags=lanczos:in_range=full:out_range=tv,format=yuv420p,fps=30',
        '-c:v', 'libx264',
        '-profile:v', 'high',
        '-level', '4.1',
        '-pix_fmt', 'yuv420p',
        '-color_range', 'tv',
        '-crf', '18',
        '-preset', 'medium',
        '-movflags', '+faststart',
        '-metadata', `comment=${uniqueComment}`,
        opts.out,
      ],
      { stdio: 'pipe' }
    );

    const stat = fs.statSync(opts.out);
    const probe = execFileSync(
      'ffprobe',
      [
        '-v', 'error',
        '-select_streams', 'v:0',
        '-show_entries', 'stream=width,height,codec_name,pix_fmt,r_frame_rate:format=duration,size',
        '-of', 'json',
        opts.out,
      ],
      { encoding: 'utf8' }
    );
    console.log(`[record-demo] SUCCESS -> ${opts.out} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);
    console.log(probe.trim());
  } finally {
    cdp?.close();
    try { chrome.kill('SIGKILL'); } catch {}
    if (tempServer) {
      try { tempServer.kill('SIGTERM'); } catch {}
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('[record-demo] FAILED:', err);
  process.exit(1);
});
