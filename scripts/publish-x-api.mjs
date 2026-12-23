#!/usr/bin/env node
/**
 * AI UX Lab — Official X API v2 Safe Publisher (Optional Full-Auto Mode)
 *
 * Implements the 2026 X API v2 compliant flow:
 *   1. Chunked Media Upload: POST https://api.x.com/2/media/upload (INIT -> APPEND -> FINALIZE -> STATUS)
 *   2. Main Quote Post (ZERO external link to avoid throttling & $0.20 URL fee):
 *      POST https://api.x.com/2/tweets with quote_tweet_id + media_ids
 *   3. Human-like jitter wait (90–150s randomized)
 *   4. Self-reply Thread with the real public live URL & teardown points
 *
 * Default is --dry-run (prints exact payloads without hitting X).
 * To execute live, export X_ACCESS_TOKEN (OAuth 2.0 User Context with tweet.write + media.write)
 * and pass --execute.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DISTRIBUTION_PACK, LIVE_URLS } from '../web/content.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const execute = args.includes('--execute');
const videoPath = path.join(ROOT, LIVE_URLS.demoVideoPath);
const quotedTweetId = LIVE_URLS.quotedTweet.split('/').pop();

function randomJitterMs(minSec = 90, maxSec = 150) {
  return Math.round((minSec + Math.random() * (maxSec - minSec)) * 1000);
}

async function xFetch(url, options, token) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(`HTTP 403 Forbidden — STOP IMMEDIATELY to protect account safety: ${text}`);
    }
    throw new Error(`X API error ${res.status}: ${text}`);
  }
  return json;
}

async function uploadVideoV2(filePath, token) {
  const bytes = fs.readFileSync(filePath);
  const totalBytes = bytes.length;
  console.log(`[x-api] INIT upload (${(totalBytes / 1024 / 1024).toFixed(2)} MB)...`);

  const init = await xFetch(
    'https://api.x.com/2/media/upload',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        command: 'INIT',
        media_type: 'video/mp4',
        media_category: 'tweet_video',
        total_bytes: totalBytes,
      }),
    },
    token
  );
  const mediaId = init?.data?.id || init?.media_id_string;
  if (!mediaId) throw new Error(`Missing media_id in INIT response: ${JSON.stringify(init)}`);

  const chunkSize = 4 * 1024 * 1024;
  for (let offset = 0, seg = 0; offset < totalBytes; offset += chunkSize, seg++) {
    const chunk = bytes.subarray(offset, Math.min(offset + chunkSize, totalBytes));
    const form = new FormData();
    form.append('command', 'APPEND');
    form.append('media_id', mediaId);
    form.append('segment_index', String(seg));
    form.append('media', new Blob([chunk], { type: 'video/mp4' }), 'demo.mp4');
    await xFetch('https://api.x.com/2/media/upload', { method: 'POST', body: form }, token);
    console.log(`[x-api] APPEND segment ${seg} uploaded.`);
  }

  let fin = await xFetch(
    'https://api.x.com/2/media/upload',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: 'FINALIZE', media_id: mediaId }),
    },
    token
  );

  let info = fin?.data?.processing_info || fin?.processing_info;
  while (info && (info.state === 'pending' || info.state === 'in_progress')) {
    const waitSec = Math.max(2, info.check_after_secs || 3);
    console.log(`[x-api] Video processing (${info.state})... polling in ${waitSec}s`);
    await new Promise((r) => setTimeout(r, waitSec * 1000));
    const st = await xFetch(
      `https://api.x.com/2/media/upload?command=STATUS&media_id=${encodeURIComponent(mediaId)}`,
      { method: 'GET' },
      token
    );
    info = st?.data?.processing_info || st?.processing_info;
    if (info?.state === 'failed') {
      throw new Error(`Video processing failed: ${JSON.stringify(info)}`);
    }
  }

  console.log(`[x-api] Video ready -> media_id=${mediaId}`);
  return mediaId;
}

async function main() {
  if (!fs.existsSync(videoPath)) {
    throw new Error(`Missing recorded video at ${videoPath}. Run: node scripts/record-demo.mjs`);
  }

  const primary = DISTRIBUTION_PACK.tweets[0];
  const replies = DISTRIBUTION_PACK.tweets.slice(1);

  if (!execute) {
    console.log('=== DRY RUN (Official X API v2 Anti-Risk-Control Plan) ===');
    console.log(`Video: ${videoPath} (${(fs.statSync(videoPath).size / 1024 / 1024).toFixed(2)} MB)`);
    console.log(`1. Quote Tweet (0 external links) -> quote_tweet_id=${quotedTweetId}`);
    console.log(primary.text);
    console.log('\n2. Wait 90–150s randomized human jitter, then post Reply Thread:');
    replies.forEach((r, idx) => {
      console.log(`\n--- ${r.label} ---\n${r.text}`);
    });
    console.log('\nRun with X_ACCESS_TOKEN=... node scripts/publish-x-api.mjs --execute to publish live via official API.');
    return;
  }

  const token = process.env.X_ACCESS_TOKEN;
  if (!token) {
    throw new Error('Missing X_ACCESS_TOKEN environment variable (OAuth 2.0 User Context).');
  }

  const mediaId = await uploadVideoV2(videoPath, token);
  const mainPost = await xFetch(
    'https://api.x.com/2/tweets',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: primary.text,
        quote_tweet_id: quotedTweetId,
        media: { media_ids: [mediaId] },
      }),
    },
    token
  );
  let lastTweetId = mainPost?.data?.id;
  console.log(`[x-api] Published main Quote Tweet: https://x.com/i/status/${lastTweetId}`);

  // Wait randomized 90-150s before dropping link in Reply 1
  const jitter = randomJitterMs(90, 150);
  console.log(`[x-api] Waiting ${(jitter / 1000).toFixed(0)}s (anti-spam jitter) before posting Reply 1 with public link...`);
  await new Promise((r) => setTimeout(r, jitter));

  for (let i = 0; i < replies.length; i++) {
    const rep = await xFetch(
      'https://api.x.com/2/tweets',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: replies[i].text,
          reply: { in_reply_to_tweet_id: lastTweetId },
        }),
      },
      token
    );
    lastTweetId = rep?.data?.id;
    console.log(`[x-api] Posted Reply ${i + 1}: https://x.com/i/status/${lastTweetId}`);
    if (i < replies.length - 1) {
      await new Promise((r) => setTimeout(r, randomJitterMs(12, 28)));
    }
  }
}

main().catch((err) => {
  console.error('[x-api] Error:', err.message);
  process.exit(1);
});
