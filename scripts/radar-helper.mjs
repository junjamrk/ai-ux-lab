#!/usr/bin/env node
/**
 * AI UX Lab — Topic Radar Helper (Deduplication, Tier 2 GitHub Upstream Fetch & Merge)
 *
 * Used by both:
 *  - The 3-hour scheduled automation (`ai-ux-lab-topic-radar`)
 *  - The local publishing workbench (`http://127.0.0.1:4310/`)
 *
 * Usage:
 *   node scripts/radar-helper.mjs status
 *   node scripts/radar-helper.mjs fetch-tier2
 *   node scripts/radar-helper.mjs merge --file /path/to/new-candidates.json --summary "Scanned Tier 3 X + Tier 2 GitHub"
 *   echo '{"candidates":[...]}' | node scripts/radar-helper.mjs merge --summary "..."
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const RADAR_PATH = path.join(ROOT, 'data/topic-radar.json');
const CASES_PATH = path.join(ROOT, 'data/cases.json');

export function normalizeUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw.trim());
    if (u.hostname === 'twitter.com' || u.hostname === 'www.twitter.com' || u.hostname === 'mobile.twitter.com' || u.hostname === 'mobile.x.com') {
      u.hostname = 'x.com';
    }
    u.search = '';
    u.hash = '';
    return u.toString().replace(/\/+$/, '');
  } catch {
    return raw.trim().replace(/\/+$/, '');
  }
}

export function extractTweetId(url) {
  const m = String(url || '').match(/\/status\/(\d+)/);
  return m ? m[1] : null;
}

export function extractHandle(url) {
  const m = String(url || '').match(/x\.com\/([A-Za-z0-9_]+)\/status\//);
  return m ? `@${m[1]}` : '';
}

export function readRadar() {
  if (!fs.existsSync(RADAR_PATH)) {
    return {
      schemaVersion: '1.0.0',
      lastScannedAt: null,
      lastRunSummary: '',
      scanCount: 0,
      candidates: [],
    };
  }
  return JSON.parse(fs.readFileSync(RADAR_PATH, 'utf8'));
}

export function writeRadar(data) {
  fs.mkdirSync(path.dirname(RADAR_PATH), { recursive: true });
  fs.writeFileSync(RADAR_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  return data;
}

function getKnownCaseUrlsAndIds() {
  const urls = new Set();
  const tweetIds = new Set();
  if (!fs.existsSync(CASES_PATH)) return { urls, tweetIds };
  try {
    const cases = JSON.parse(fs.readFileSync(CASES_PATH, 'utf8'));
    for (const c of cases) {
      for (const raw of [c.originalSource?.url, c.benchmarkRepost?.url]) {
        if (!raw) continue;
        const norm = normalizeUrl(raw);
        urls.add(norm);
        const tid = extractTweetId(norm);
        if (tid) tweetIds.add(tid);
      }
    }
  } catch {}
  return { urls, tweetIds };
}

function sanitizeMetrics(m = {}) {
  const views = Number(m.views) || 0;
  const likes = Number(m.likes) || 0;
  const bookmarks = Number(m.bookmarks) || 0;
  const reposts = Number(m.reposts) || 0;
  let ratio = typeof m.bookmarkToLikeRatio === 'number' && !Number.isNaN(m.bookmarkToLikeRatio)
    ? m.bookmarkToLikeRatio
    : likes > 0 && bookmarks > 0
      ? Number((bookmarks / likes).toFixed(2))
      : null;
  return { views, likes, bookmarks, reposts, bookmarkToLikeRatio: ratio };
}

export function mergeCandidates(incomingList = [], options = {}) {
  const radar = readRadar();
  const known = getKnownCaseUrlsAndIds();
  const now = new Date().toISOString();
  const byKey = new Map();

  for (const item of radar.candidates || []) {
    const norm = normalizeUrl(item.url);
    const key = extractTweetId(norm) || norm || item.id;
    byKey.set(key, item);
  }

  let added = 0;
  let updated = 0;
  let skippedExistingCase = 0;

  for (const raw of incomingList) {
    if (!raw || !raw.url) continue;
    const normUrl = normalizeUrl(raw.url);
    const tid = extractTweetId(normUrl);
    const key = tid || normUrl;

    if (known.urls.has(normUrl) || (tid && known.tweetIds.has(tid))) {
      skippedExistingCase += 1;
      continue;
    }

    const metrics = sanitizeMetrics(raw.metrics);
    const existing = byKey.get(key);
    if (existing) {
      // Preserve picked/archived state; refresh metrics & richer notes if still new
      if (existing.status === 'new') {
        existing.metrics = {
          views: Math.max(existing.metrics?.views || 0, metrics.views),
          likes: Math.max(existing.metrics?.likes || 0, metrics.likes),
          bookmarks: Math.max(existing.metrics?.bookmarks || 0, metrics.bookmarks),
          reposts: Math.max(existing.metrics?.reposts || 0, metrics.reposts),
          bookmarkToLikeRatio: metrics.bookmarkToLikeRatio ?? existing.metrics?.bookmarkToLikeRatio ?? null,
        };
        if (raw.title && (!existing.title || existing.title.startsWith('http'))) existing.title = raw.title;
        if (raw.summary && !existing.summary) existing.summary = raw.summary;
        if (raw.primitiveIdea && !existing.primitiveIdea) existing.primitiveIdea = raw.primitiveIdea;
        if (raw.upgradeAngle && !existing.upgradeAngle) existing.upgradeAngle = raw.upgradeAngle;
        existing.lastSeenAt = now;
        updated += 1;
      }
      continue;
    }

    const handle = raw.authorHandle || extractHandle(normUrl) || '@unknown';
    const entry = {
      id: tid || `radar-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: normUrl,
      authorHandle: handle.startsWith('@') ? handle : `@${handle}`,
      authorName: raw.authorName || handle.replace(/^@/, ''),
      title: raw.title || `AI UX Signal by ${handle}`,
      summary: raw.summary || '',
      sourceTier: raw.sourceTier || 'Tier 3',
      discoveredAt: raw.discoveredAt || now,
      lastSeenAt: now,
      metrics,
      primitiveIdea: raw.primitiveIdea || '',
      upgradeAngle: raw.upgradeAngle || '',
      status: raw.status || 'new',
    };
    byKey.set(key, entry);
    added += 1;
  }

  const statusRank = { new: 0, picked: 1, archived: 2 };
  const mergedList = Array.from(byKey.values()).sort((a, b) => {
    const sr = (statusRank[a.status] ?? 9) - (statusRank[b.status] ?? 9);
    if (sr !== 0) return sr;
    const ra = a.metrics?.bookmarkToLikeRatio ?? -1;
    const rb = b.metrics?.bookmarkToLikeRatio ?? -1;
    if (rb !== ra) return rb - ra;
    return String(b.discoveredAt || '').localeCompare(String(a.discoveredAt || ''));
  });

  // Cap archived items to keep file lean
  const next = {
    schemaVersion: '1.0.0',
    lastScannedAt: options.touchScan !== false ? now : radar.lastScannedAt,
    lastRunSummary: options.summary || radar.lastRunSummary || `新增 ${added} 条，更新 ${updated} 条`,
    scanCount: options.touchScan !== false ? (radar.scanCount || 0) + 1 : (radar.scanCount || 0),
    candidates: mergedList.slice(0, 120),
  };

  writeRadar(next);
  return { added, updated, skippedExistingCase, total: next.candidates.length, radar: next };
}

export async function fetchTier2GithubCandidates() {
  const found = [];
  const errors = [];

  // 1. guanmo-ai/awesome-ai-motion data/cases.json
  try {
    const res = await fetch('https://raw.githubusercontent.com/guanmo-ai/awesome-ai-motion/main/data/cases.json', {
      headers: { 'User-Agent': 'ai-ux-lab-radar/1.0' },
      signal: AbortSignal.timeout(12000),
    });
    if (res.ok) {
      const json = await res.json();
      const items = Array.isArray(json) ? json : Array.isArray(json.cases) ? json.cases : [];
      for (const item of items.slice(0, 30)) {
        const url = item.source?.url || item.sourceUrl || item.tweetUrl || item.url || item.originalUrl || '';
        if (!url || !/(x\.com|twitter\.com)\/.+\/status\/\d+/i.test(url)) continue;
        const authorObj = typeof item.author === 'object' && item.author ? item.author : null;
        const author = authorObj?.handle || (typeof item.author === 'string' ? item.author : '') || item.handle || extractHandle(url);
        const authorName = authorObj?.name || item.authorName || author;
        found.push({
          url,
          authorHandle: author,
          authorName,
          title: item.titleEn || item.title || item.name || item.slug || 'Upstream AI Motion Case',
          summary: item.summary || item.summaryEn || item.description || 'Discovered via Tier 2 upstream awesome-ai-motion; trace primary tweet & comments before reproducing.',
          sourceTier: 'Tier 2',
          metrics: item.metrics || {},
          primitiveIdea: item.pattern || item.category || '',
          upgradeAngle: '穿透回溯原帖评论区痛点，补生产安全/边界修复版 + 3 个丝滑举一反三变体',
        });
      }
    } else {
      errors.push(`awesome-ai-motion HTTP ${res.status}`);
    }
  } catch (e) {
    errors.push(`awesome-ai-motion: ${e.message}`);
  }

  // 2. guanmo-ai/ui-moments README/CREDITS for primary X status links
  try {
    const res = await fetch('https://raw.githubusercontent.com/guanmo-ai/ui-moments/main/CREDITS.md', {
      headers: { 'User-Agent': 'ai-ux-lab-radar/1.0' },
      signal: AbortSignal.timeout(12000),
    });
    if (res.ok) {
      const text = await res.text();
      const matches = text.match(/https?:\/\/(?:x|twitter)\.com\/[A-Za-z0-9_]+\/status\/\d+/g) || [];
      for (const url of Array.from(new Set(matches)).slice(0, 15)) {
        const handle = extractHandle(url);
        found.push({
          url,
          authorHandle: handle,
          title: `UI Moments Reference (${handle})`,
          summary: 'Extracted from guanmo-ai/ui-moments CREDITS.md — inspect primary post metrics & interaction state machine.',
          sourceTier: 'Tier 2',
          upgradeAngle: '核验收藏赞比 ≥ 0.45 后做 1:1 持久化 DOM 复现与跨场景迁移',
        });
      }
    }
  } catch (e) {
    errors.push(`ui-moments: ${e.message}`);
  }

  return { found, errors };
}

async function runCli() {
  const cmd = process.argv[2] || 'status';
  const args = process.argv.slice(3);

  const getFlag = (name) => {
    const idx = args.indexOf(name);
    return idx !== -1 ? args[idx + 1] : null;
  };

  if (cmd === 'status') {
    const r = readRadar();
    const fresh = (r.candidates || []).filter((c) => c.status === 'new');
    console.log(JSON.stringify({
      lastScannedAt: r.lastScannedAt,
      scanCount: r.scanCount,
      lastRunSummary: r.lastRunSummary,
      total: (r.candidates || []).length,
      newCount: fresh.length,
      top5: fresh.slice(0, 5).map((c) => ({
        id: c.id,
        authorHandle: c.authorHandle,
        title: c.title,
        ratio: c.metrics?.bookmarkToLikeRatio,
        url: c.url,
      })),
    }, null, 2));
    return;
  }

  if (cmd === 'fetch-tier2') {
    const res = await fetchTier2GithubCandidates();
    if (args.includes('--merge')) {
      const merged = mergeCandidates(res.found, {
        summary: `Tier 2 GitHub 上游拉取完成：扫描 ${res.found.length} 条，新增 ${res.found.length ? '去重后见列表' : '0 条'}`,
      });
      merged.radar.lastRunSummary = `Tier 2 GitHub 上游扫描：拉取 ${res.found.length} 条，新增 ${merged.added} 条待选，跳过已做案例 ${merged.skippedExistingCase} 条`;
      writeRadar(merged.radar);
      console.log(JSON.stringify({ ok: true, fetched: res.found.length, added: merged.added, updated: merged.updated, skippedExistingCase: merged.skippedExistingCase, errors: res.errors }, null, 2));
    } else {
      console.log(JSON.stringify(res, null, 2));
    }
    return;
  }

  if (cmd === 'merge') {
    const file = getFlag('--file');
    const summary = getFlag('--summary');
    let rawText = '';
    if (file) {
      rawText = fs.readFileSync(path.resolve(file), 'utf8');
    } else {
      rawText = fs.readFileSync(0, 'utf8');
    }
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed) ? parsed : (parsed.candidates || []);
    const result = mergeCandidates(list, {
      summary: summary || parsed.summary || `雷达巡检完成：合入 ${list.length} 条线索`,
    });
    console.log(JSON.stringify({
      ok: true,
      added: result.added,
      updated: result.updated,
      skippedExistingCase: result.skippedExistingCase,
      total: result.total,
      lastScannedAt: result.radar.lastScannedAt,
    }, null, 2));
    return;
  }

  console.error(`Unknown subcommand: ${cmd}`);
  process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  runCli().catch((err) => {
    console.error('[radar-helper] FAILED:', err.message);
    process.exit(1);
  });
}
