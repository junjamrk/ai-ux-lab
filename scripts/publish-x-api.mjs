#!/usr/bin/env node
/**
 * AI UX Lab — Official X API v2 Safe Publisher (Optional Full-Auto Mode)
 * Reads editable copy & metadata dynamically from cases/active.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const activeCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'cases/active.json'), 'utf8'));
const draft = JSON.parse(fs.readFileSync(path.join(ROOT, activeCfg.activeCaseDir, 'draft.json'), 'utf8'));
const execute = process.argv.includes('--execute');
const videoPath = path.join(ROOT, draft.demoVideoRelPath);
const quotedTweetId = draft.quotedTweetUrl.split('/').pop();

function randomJitterMs(minSec = 90, maxSec = 150) {
  return Math.round((minSec + Math.random() * (maxSec - minSec)) * 1000);
}

async function xFetch(url, options, token) {
  const res = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) },
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) {
    if (res.status === 403) throw new Error(`HTTP 403 Forbidden — STOP IMMEDIATELY: ${text}`);
    throw new Error(`X API error ${res.status}: ${text}`);
  }
  return json;
}

async function uploadVideoV2(filePath, token) {
  const bytes = fs.readFileSync(filePath);
  const init = await xFetch(
    'https://api.x.com/2/media/upload',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: 'INIT', media_type: 'video/mp4', media_category: 'tweet_video', total_bytes: bytes.length }),
    },
    token
  );
  const mediaId = init?.data?.id || init?.media_id_string;
  const chunkSize = 4 * 1024 * 1024;
  for (let offset = 0, seg = 0; offset < bytes.length; offset += chunkSize, seg++) {
    const form = new FormData();
    form.append('command', 'APPEND');
    form.append('media_id', mediaId);
    form.append('segment_index', String(seg));
    form.append('media', new Blob([bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length))], { type: 'video/mp4' }), 'demo.mp4');
    await xFetch('https://api.x.com/2/media/upload', { method: 'POST', body: form }, token);
  }
  let fin = await xFetch(
    'https://api.x.com/2/media/upload',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ command: 'FINALIZE', media_id: mediaId }) },
    token
  );
  let info = fin?.data?.processing_info || fin?.processing_info;
  while (info && (info.state === 'pending' || info.state === 'in_progress')) {
    await new Promise((r) => setTimeout(r, Math.max(2, info.check_after_secs || 3) * 1000));
    const st = await xFetch(`https://api.x.com/2/media/upload?command=STATUS&media_id=${encodeURIComponent(mediaId)}`, { method: 'GET' }, token);
    info = st?.data?.processing_info || st?.processing_info;
    if (info?.state === 'failed') throw new Error(`Video processing failed: ${JSON.stringify(info)}`);
  }
  return mediaId;
}

async function main() {
  if (!fs.existsSync(videoPath)) throw new Error(`Missing video: ${videoPath}`);
  if (!execute) {
    console.log('=== DRY RUN (Official X API v2) ===');
    console.log(`Video: ${videoPath}`);
    console.log(`Quote ID: ${quotedTweetId}`);
    console.log(`Main Tweet (0 external links):\n${draft.mainTweet}`);
    console.log(`\nReplies (${draft.replies.length}):\n${draft.replies[0]}`);
    return;
  }
  const token = process.env.X_ACCESS_TOKEN;
  if (!token) throw new Error('Missing X_ACCESS_TOKEN');

  const mediaId = await uploadVideoV2(videoPath, token);
  const mainPost = await xFetch(
    'https://api.x.com/2/tweets',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: draft.mainTweet, quote_tweet_id: quotedTweetId, media: { media_ids: [mediaId] } }),
    },
    token
  );
  let lastId = mainPost?.data?.id;
  await new Promise((r) => setTimeout(r, randomJitterMs(90, 150)));
  for (let i = 0; i < draft.replies.length; i++) {
    const rep = await xFetch(
      'https://api.x.com/2/tweets',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: draft.replies[i], reply: { in_reply_to_tweet_id: lastId } }) },
      token
    );
    lastId = rep?.data?.id;
    if (i < draft.replies.length - 1) await new Promise((r) => setTimeout(r, randomJitterMs(12, 28)));
  }
}

main().catch((err) => { console.error(err.message); process.exit(1); });
