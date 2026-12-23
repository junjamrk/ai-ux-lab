#!/usr/bin/env node
/**
 * AI UX Lab — Attach Local MP4 to Official X Composer via Running Chrome (CDP)
 *
 * Strictly opens X's official `/intent/post` URL in the user's logged-in Chrome
 * and attaches the local MP4 file via standard `DOM.setFileInputFiles`.
 * NEVER clicks Post, NEVER simulates typing, NEVER modifies account state.
 *
 * Usage:
 *   node scripts/attach-x-video.mjs --url "https://x.com/intent/post?..." --video "/abs/path/demo.mp4"
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function parseArgs(argv) {
  const out = { url: '', video: '', timeoutMs: 25000 };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--url' && argv[i + 1]) { out.url = argv[++i]; }
    else if (argv[i] === '--video' && argv[i + 1]) { out.video = path.resolve(argv[++i]); }
    else if (argv[i] === '--timeout' && argv[i + 1]) { out.timeoutMs = Number(argv[++i]); }
  }
  return out;
}

function resolveBrowserWsUrl() {
  if (process.env.CHROME_CDP_WS_URL) return process.env.CHROME_CDP_WS_URL;
  const candidates = [
    path.join(os.homedir(), 'Library/Application Support/Google/Chrome/DevToolsActivePort'),
    path.join(os.homedir(), 'Library/Application Support/Google/Chrome Beta/DevToolsActivePort'),
    path.join(os.homedir(), 'Library/Application Support/Chromium/DevToolsActivePort'),
  ];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/).filter(Boolean);
    if (lines.length >= 2) {
      return `ws://127.0.0.1:${lines[0].trim()}${lines[1].trim()}`;
    }
  }
  throw new Error('Could not find Chrome DevToolsActivePort file. Ensure Google Chrome is running with remote debugging enabled.');
}

class BrowserCDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
  }

  connect(timeoutMs = 5000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out connecting to Chrome DevTools')), timeoutMs);
      this.ws.addEventListener('open', () => { clearTimeout(timer); resolve(); });
      this.ws.addEventListener('error', (err) => { clearTimeout(timer); reject(new Error(err?.message || 'Chrome WebSocket connection failed')); });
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

  send(method, params = {}, sessionId = undefined) {
    const id = ++this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    try { this.ws.close(); } catch {}
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const opts = parseArgs(process.argv);
  if (!opts.url) throw new Error('Missing --url');
  if (!opts.video || !fs.existsSync(opts.video)) throw new Error(`Video file not found: ${opts.video}`);

  const wsUrl = resolveBrowserWsUrl();
  const cdp = new BrowserCDP(wsUrl);
  await cdp.connect();

  try {
    // 1. Open X official intent URL in a new tab of user's logged-in Chrome
    const { targetId } = await cdp.send('Target.createTarget', { url: opts.url });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('DOM.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);

    // 2. Wait for X composer's native media <input type="file"> to mount
    const deadline = Date.now() + opts.timeoutMs;
    let fileInputObjectId = null;

    while (Date.now() < deadline) {
      const evalRes = await cdp.send(
        'Runtime.evaluate',
        {
          expression: `(() => {
            const dialog = document.querySelector('[role="dialog"]') || document;
            const candidates = [
              dialog.querySelector('input[data-testid="fileInput"]'),
              dialog.querySelector('input[type="file"][accept*="video"]'),
              document.querySelector('input[data-testid="fileInput"]'),
              document.querySelector('input[type="file"][accept*="video"]'),
              dialog.querySelector('input[type="file"]'),
            ].filter(Boolean);
            return candidates[0] || null;
          })()`,
          returnByValue: false,
        },
        sessionId
      );

      if (evalRes?.result?.objectId && evalRes.result.subtype !== 'null') {
        fileInputObjectId = evalRes.result.objectId;
        break;
      }
      await sleep(450);
    }

    if (!fileInputObjectId) {
      throw new Error('X composer file input did not appear in time (please verify you are signed into x.com in Chrome)');
    }

    // 3. Attach MP4 cleanly via native CDP DOM.setFileInputFiles (no fake clicks, no auto-post)
    await cdp.send('DOM.getDocument', { depth: 1 }, sessionId);
    const { nodeId } = await cdp.send('DOM.requestNode', { objectId: fileInputObjectId }, sessionId);
    await cdp.send('DOM.setFileInputFiles', { nodeId, files: [opts.video] }, sessionId);

    // 4. Wait briefly to verify X recognized the media attachment
    let attached = false;
    const verifyDeadline = Date.now() + 8000;
    while (Date.now() < verifyDeadline) {
      await sleep(500);
      const check = await cdp.send(
        'Runtime.evaluate',
        {
          expression: `(() => {
            const dialog = document.querySelector('[role="dialog"]') || document;
            const hasAttach = Boolean(
              dialog.querySelector('[data-testid="attachments"]') ||
              dialog.querySelector('[data-testid="removeMedia"]') ||
              dialog.querySelector('[aria-label*="Remove media"]') ||
              dialog.querySelector('[aria-label*="移除媒体"]') ||
              dialog.querySelector('[aria-label*="Edit video"]') ||
              dialog.querySelector('video')
            );
            return hasAttach;
          })()`,
          returnByValue: true,
        },
        sessionId
      );
      if (check?.result?.value === true) {
        attached = true;
        break;
      }
    }

    // 5. Bring Chrome & the composer tab to front so user only reviews & clicks Post
    await cdp.send('Target.activateTarget', { targetId });
    await cdp.send('Page.bringToFront', {}, sessionId);
    if (process.platform === 'darwin') {
      try { execFileSync('open', ['-a', 'Google Chrome']); } catch {}
    }

    console.log(JSON.stringify({
      ok: true,
      targetId,
      attached,
      video: opts.video,
      url: opts.url,
    }));
  } finally {
    cdp.close();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
