#!/usr/bin/env node
/**
 * AI UX Lab — Local-Only Apple Publishing Workbench Server (v2 Multi-Case + Topic Radar)
 *
 * Runs strictly on localhost (http://127.0.0.1:4310). Never deployed to cloud.
 * Supports:
 * - Permanent multi-case URLs (/cases/<id>-<slug>/) + instant case switching
 * - Live Apple showcase preview & 1080p MP4 audit
 * - Topic Radar pool synced with the 3-hour scheduled automation (data/topic-radar.json)
 * - Auto-record, auto-sync GitHub Pages deploy, and zero-risk 1-click X publishing
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { syncPages } from './sync-pages.mjs';
import {
  readRadar,
  writeRadar,
  mergeCandidates,
  fetchTier2GithubCandidates,
} from './radar-helper.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WORKBENCH_DIR = path.join(ROOT, 'workbench');
const WEB_DIR = path.join(ROOT, 'web');
const CASES_DIR = path.join(ROOT, 'cases');
const ACTIVE_CONFIG = path.join(CASES_DIR, 'active.json');

const HOST = '127.0.0.1';
const PORT = Number(process.env.WORKBENCH_PORT || 4310);

function getAntigravityEnv() {
  return {
    lsAddr: process.env.ANTIGRAVITY_LS_ADDRESS || '',
    csrf: process.env.ANTIGRAVITY_CSRF_TOKEN || '',
    projectId: process.env.ANTIGRAVITY_PROJECT_ID || '',
  };
}

async function callConversationService(method, body) {
  const { lsAddr, csrf } = getAntigravityEnv();
  if (!lsAddr || !csrf) {
    throw new Error('未检测到 Antigravity 会话服务环境变量（请由 Antigravity 启动工作台）');
  }
  const res = await fetch(`http://${lsAddr}/product.v1.ConversationService/${method}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Connect-Protocol-Version': '1',
      'x-antigravity-csrf-token': csrf,
    },
    body: JSON.stringify(body || {}),
    signal: AbortSignal.timeout(12000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`ConversationService.${method} HTTP ${res.status}: ${text}`);
  return JSON.parse(text);
}

function buildCasePromptForCandidate(c) {
  return [
    `请严格按仓库 /Users/bytedance/.gemini/antigravity/scratch/ai-ux-lab 里的 AGENTS.md、docs/QUALITY.md 和 .agents/skills/ux-case-pipeline/SKILL.md 全自动完成这个已采纳选题的深度复刻与举一反三，并上线独立永久链接：`,
    '',
    `- 原帖链接：${c.url}`,
    `- 原作者：${c.authorHandle} (${c.authorName || ''})`,
    `- 选题标题：${c.title}`,
    c.summary ? `- 线索摘要：${c.summary}` : '',
    c.primitiveIdea ? `- 抽象原语方向：${c.primitiveIdea}` : '',
    c.upgradeAngle ? `- 增深度切入建议：${c.upgradeAngle}` : '',
    '',
    `必须严格遵守以下交付标准：`,
    `1. 用 chrome-devtools 后台只读标签页打开原帖，逐帧截取视频关键帧并抓取真实数据与评论区痛点，完成后立即关闭你打开的临时标签页。`,
    `2. 读取 /Users/bytedance/.gemini/antigravity/scratch/ai-ux-lab/data/cases.json 计算下一个顺序编号（如 004-<slug>），把所有纯英文苹果极简前端代码写入 web/cases/<id>-<slug>/（只使用相对 ./ 路径，严禁任何中文字符，顶栏仅保留 [Logo] AI UX Lab + Reproduction | Variations）。`,
    `3. 严禁交互时 innerHTML 暴力重绘；Reproduction 与 3 个 Variations 全部保持持久化 DOM + 60fps 丝滑动画与原版同级手感，并实现 window.__playDemoDirector() 支持 ?demo=1 自动导演录屏。`,
    `4. 写完 cases/<id>-<slug>/TEARDOWN.md、draft.json（liveUrl 使用永久路径 https://junjamrk.github.io/ai-ux-lab/cases/<id>-<slug>/，主推零外链，首评放永久链接）与 X_THREAD.md，更新 data/cases.json、cases/active.json 并运行 node scripts/sync-pages.mjs。`,
    `5. 调用 http://127.0.0.1:4310/api/record（或 scripts/record-demo.mjs）自动录制 1080p demo.mp4 并用 read_file 抽帧视觉质检；如有瑕疵立即修复重录。`,
    `6. 提交并推送至 GitHub origin/main 触发永久链接部署，验证新永久链接返回 HTTP 200，同时在 data/topic-radar.json 中把 id="${c.id}" 的记录更新为 buildState="DONE"、builtCaseId="<id>"、builtLiveUrl="https://junjamrk.github.io/ai-ux-lab/cases/<id>-<slug>/"。`,
  ].filter(Boolean).join('\n');
}

async function startCandidateConversationNow(radar, target) {
  const { projectId } = getAntigravityEnv();
  const payload = {
    title: `AI UX Lab 自动复刻：${target.authorHandle} — ${target.title}`,
    model: 'pro',
    tags: ['ai-ux-lab', 'auto-build'],
    prompt: [{ text: buildCasePromptForCandidate(target) }],
  };
  if (projectId) payload.projectId = projectId;

  const created = await callConversationService('CreateConversation', payload);
  const convId = created?.conversation?.id || '';

  target.status = 'picked';
  target.buildConversationId = convId;
  target.buildStartedAt = new Date().toISOString();
  target.buildState = 'RUN_STATE_RUNNING';
  target.buildError = '';
  writeRadar(radar);
  return convId;
}

async function refreshRadarBuildStates(radar) {
  const { lsAddr, csrf } = getAntigravityEnv();
  if (!lsAddr || !csrf) return radar;
  let changed = false;
  let anyRunning = false;

  for (const c of radar.candidates || []) {
    if (!c.buildConversationId) continue;
    if (c.buildState === 'DONE') continue;
    if (c.buildState !== 'RUN_STATE_RUNNING') continue;
    try {
      const info = await callConversationService('GetConversation', { conversationId: c.buildConversationId });
      const rs = info?.state?.runState || info?.conversation?.state?.runState || '';
      if (rs && rs !== c.buildState) {
        c.buildState = rs === 'RUN_STATE_IDLE' ? 'DONE' : rs;
        if (c.buildState === 'DONE') c.buildFinishedAt = new Date().toISOString();
        changed = true;
      }
      if (c.buildState === 'RUN_STATE_RUNNING') anyRunning = true;
    } catch {
      anyRunning = true;
    }
  }
  if (changed) writeRadar(radar);

  // Auto-advance sequential queue if nothing is currently running
  if (!anyRunning) {
    const nextQueued = (radar.candidates || []).find((c) => c.buildState === 'QUEUED');
    if (nextQueued) {
      try {
        await startCandidateConversationNow(radar, nextQueued);
      } catch (err) {
        nextQueued.buildState = 'ERROR';
        nextQueued.buildError = err.message;
        writeRadar(radar);
      }
    }
  }
  return radar;
}

async function launchBuildForCandidate(candidateId) {
  const radar = await refreshRadarBuildStates(readRadar());
  const target = (radar.candidates || []).find((c) => c.id === candidateId);
  if (!target) throw new Error('未找到对应选题');
  if (target.buildState === 'RUN_STATE_RUNNING' && target.buildConversationId) {
    return { alreadyRunning: true, candidate: target, radar };
  }
  if (target.buildState === 'QUEUED') {
    return { queued: true, candidate: target, radar };
  }

  const busy = (radar.candidates || []).some((c) => c.buildState === 'RUN_STATE_RUNNING');
  if (busy) {
    target.status = 'picked';
    target.buildState = 'QUEUED';
    target.buildQueuedAt = new Date().toISOString();
    writeRadar(radar);
    return { queued: true, candidate: target, radar };
  }

  const convId = await startCandidateConversationNow(radar, target);
  return { launched: true, conversationId: convId, candidate: target, radar };
}

// Background sequential queue pump every 12s (runs even when browser tab is closed)
setInterval(() => {
  const radar = readRadar();
  const needsCheck = (radar.candidates || []).some(
    (c) => c.buildState === 'RUN_STATE_RUNNING' || c.buildState === 'QUEUED'
  );
  if (needsCheck) {
    refreshRadarBuildStates(radar).catch(() => {});
  }
}, 12000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
};

let activeJob = null;

function listAllCases() {
  if (!fs.existsSync(CASES_DIR)) return [];
  const out = [];
  for (const entry of fs.readdirSync(CASES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const draftPath = path.join(CASES_DIR, entry.name, 'draft.json');
    if (!fs.existsSync(draftPath)) continue;
    try {
      const d = JSON.parse(fs.readFileSync(draftPath, 'utf8'));
      const webExists = fs.existsSync(path.join(WEB_DIR, 'cases', entry.name, 'index.html'));
      out.push({
        dirName: entry.name,
        relDir: `cases/${entry.name}`,
        caseId: d.caseId || entry.name.slice(0, 3),
        slug: d.slug || entry.name,
        title: d.title || entry.name,
        quotedAuthor: d.quotedAuthor || '',
        liveUrl: d.liveUrl || `https://junjamrk.github.io/ai-ux-lab/cases/${entry.name}/`,
        hasWebDir: webExists,
      });
    } catch {}
  }
  return out.sort((a, b) => String(b.caseId).localeCompare(String(a.caseId)));
}

function getActiveCasePaths() {
  let relDir = 'cases/002-non-conversational-ui';
  if (fs.existsSync(ACTIVE_CONFIG)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(ACTIVE_CONFIG, 'utf8'));
      if (cfg.activeCaseDir) relDir = cfg.activeCaseDir;
    } catch {}
  }
  const dirName = path.basename(relDir);
  const caseDir = path.join(ROOT, relDir);
  const caseWebDir = path.join(WEB_DIR, 'cases', dirName);
  return {
    relDir,
    dirName,
    caseDir,
    caseWebDir: fs.existsSync(caseWebDir) ? caseWebDir : WEB_DIR,
    draftPath: path.join(caseDir, 'draft.json'),
    threadMdPath: path.join(caseDir, 'X_THREAD.md'),
  };
}

function setActiveCase(relDir) {
  const dirName = path.basename(relDir);
  const normalized = `cases/${dirName}`;
  const draftPath = path.join(ROOT, normalized, 'draft.json');
  if (!fs.existsSync(draftPath)) {
    throw new Error(`Case not found: ${normalized}`);
  }
  fs.writeFileSync(ACTIVE_CONFIG, JSON.stringify({ activeCaseDir: normalized }, null, 2) + '\n', 'utf8');
  if (fs.existsSync(path.join(WEB_DIR, 'cases', dirName, 'index.html'))) {
    syncPages();
  }
  return getActiveCasePaths();
}

function readDraft() {
  const { draftPath } = getActiveCasePaths();
  return JSON.parse(fs.readFileSync(draftPath, 'utf8'));
}

function writeDraft(next) {
  const { draftPath, threadMdPath } = getActiveCasePaths();
  const current = readDraft();
  const merged = {
    ...current,
    mainTweet: typeof next.mainTweet === 'string' ? next.mainTweet : current.mainTweet,
    replies: Array.isArray(next.replies) ? next.replies : current.replies,
    quotedTweetUrl: typeof next.quotedTweetUrl === 'string' ? next.quotedTweetUrl : current.quotedTweetUrl,
  };
  fs.writeFileSync(draftPath, JSON.stringify(merged, null, 2) + '\n', 'utf8');

  const md = [
    `# Case #${merged.caseId} 防风控双线分发包`,
    '',
    `- **在线公网永久链接**：${merged.liveUrl}`,
    `- **GitHub 仓库**：${merged.githubRepo}`,
    `- **自动录制高清 MP4**：\`${merged.demoVideoRelPath}\``,
    `- **引用原帖**：${merged.quotedTweetUrl}`,
    '',
    '---',
    '',
    '## Tweet 1 · 主推（零外链防限流 + 原生 MP4）',
    '',
    merged.mainTweet,
    '',
    ...merged.replies.flatMap((rep, idx) => [
      '---',
      '',
      `## Reply ${idx + 1}`,
      '',
      rep,
      '',
    ]),
  ].join('\n');
  fs.writeFileSync(threadMdPath, md, 'utf8');
  return merged;
}

function getLatestMtimeMs(dir) {
  let latest = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'data') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      latest = Math.max(latest, getLatestMtimeMs(full));
    } else {
      latest = Math.max(latest, fs.statSync(full).mtimeMs);
    }
  }
  return latest;
}

function getGitStatus() {
  try {
    const dirty = execFileSync('git', ['status', '--porcelain', '--', 'web/', 'data/cases.json', 'data/seed-sources.json', 'cases/', 'README.md'], {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim();
    const unpushed = execFileSync('git', ['rev-list', '--count', 'origin/main..HEAD'], {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim();
    const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim();
    return {
      dirtyCount: dirty ? dirty.split('\n').length : 0,
      unpushedCount: Number(unpushed) || 0,
      head,
    };
  } catch {
    return { dirtyCount: 0, unpushedCount: 0, head: 'unknown' };
  }
}

function getVideoInfo(draft) {
  const { caseWebDir } = getActiveCasePaths();
  const fullPath = path.join(ROOT, draft.demoVideoRelPath);
  if (!fs.existsSync(fullPath)) {
    return { exists: false, stale: true, path: fullPath };
  }
  const stat = fs.statSync(fullPath);
  const webLatest = getLatestMtimeMs(caseWebDir);
  let duration = null;
  let resolution = '1920x1080';
  try {
    const raw = execFileSync(
      'ffprobe',
      ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', fullPath],
      { encoding: 'utf8' }
    );
    const parsed = JSON.parse(raw);
    const s = parsed.streams?.[0];
    if (s?.width && s?.height) resolution = `${s.width}×${s.height}`;
    if (parsed.format?.duration) duration = Number(parsed.format.duration).toFixed(1);
  } catch {}
  return {
    exists: true,
    stale: webLatest > stat.mtimeMs + 1500,
    path: fullPath,
    sizeMB: (stat.size / 1024 / 1024).toFixed(2),
    updatedAt: stat.mtime.toISOString(),
    mtimeMs: Math.round(stat.mtimeMs),
    duration,
    resolution,
  };
}

function buildQuoteIntentUrl(draft) {
  return `https://x.com/intent/post?text=${encodeURIComponent(draft.mainTweet)}&url=${encodeURIComponent(draft.quotedTweetUrl)}`;
}

function loadEnvToken() {
  if (process.env.X_ACCESS_TOKEN) return process.env.X_ACCESS_TOKEN;
  const envFile = path.join(ROOT, '.env');
  if (!fs.existsSync(envFile)) return null;
  const text = fs.readFileSync(envFile, 'utf8');
  const m = text.match(/^X_ACCESS_TOKEN\s*=\s*(.+)$/m);
  return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : null;
}

function execAsync(cmd, args, envExtra = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      { cwd: ROOT, env: { ...process.env, ...envExtra }, maxBuffer: 10 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) reject(new Error(stderr?.trim() || stdout?.trim() || err.message));
        else resolve({ stdout: stdout.trim(), stderr: stderr.trim() });
      }
    );
  });
}

async function runRecord(draft) {
  const { dirName } = getActiveCasePaths();
  const outPath = path.join(ROOT, draft.demoVideoRelPath);
  const previewUrl = `http://${HOST}:${PORT}/cases/${dirName}/?demo=1`;
  activeJob = '正在自动录制 1080p 高清视频（约 25 秒）...';
  try {
    const res = await execAsync(process.execPath, [
      path.join(ROOT, 'scripts/record-demo.mjs'),
      '--url',
      previewUrl,
      '--out',
      outPath,
    ]);
    return res;
  } finally {
    activeJob = null;
  }
}

async function runDeploy() {
  activeJob = '正在同步永久链接并部署云端展示页（GitHub Pages）...';
  try {
    syncPages();
    await execAsync('git', ['add', '-A']);
    const status = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim();
    if (status) {
      await execAsync('git', ['commit', '-m', `chore(workbench): publish showcase update (${new Date().toISOString().slice(0, 16)})`]);
    }
    const pushRes = await execAsync('git', ['push', 'origin', 'main']);
    return { pushed: true, detail: pushRes.stderr || pushRes.stdout || 'Pushed to origin/main' };
  } finally {
    activeJob = null;
  }
}

async function copyFileToClipboardMac(filePath) {
  if (process.platform !== 'darwin') return false;
  const escaped = filePath.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  await execAsync('osascript', ['-e', `set the clipboard to (POSIX file "${escaped}")`]);
  return true;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function serveFile(res, filePath, req) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';

    if (ext === '.mp4' && req.headers.range) {
      const range = req.headers.range;
      const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
      const start = parseInt(startStr, 10);
      const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

function buildStatePayload() {
  const active = getActiveCasePaths();
  const draft = readDraft();
  const radar = readRadar();
  const radarNewCount = (radar.candidates || []).filter((c) => c.status === 'new').length;
  return {
    activeCaseDir: active.relDir,
    activeDirName: active.dirName,
    cases: listAllCases(),
    draft,
    video: getVideoInfo(draft),
    git: getGitStatus(),
    quoteIntentUrl: buildQuoteIntentUrl(draft),
    hasXApiToken: Boolean(loadEnvToken()),
    radarNewCount,
    radarLastScannedAt: radar.lastScannedAt,
    activeJob,
  };
}

const server = http.createServer(async (req, res) => {
  const parsed = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = parsed.pathname;

  try {
    // Core Workbench API
    if (pathname === '/api/state' && req.method === 'GET') {
      return sendJson(res, 200, buildStatePayload());
    }

    if (pathname === '/api/active-case' && req.method === 'POST') {
      if (activeJob) return sendJson(res, 409, { ok: false, error: activeJob });
      const body = await readJsonBody(req);
      if (!body.activeCaseDir) return sendJson(res, 400, { ok: false, error: 'Missing activeCaseDir' });
      setActiveCase(body.activeCaseDir);
      return sendJson(res, 200, { ok: true, state: buildStatePayload() });
    }

    if (pathname === '/api/draft' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const saved = writeDraft(body);
      return sendJson(res, 200, {
        ok: true,
        draft: saved,
        quoteIntentUrl: buildQuoteIntentUrl(saved),
      });
    }

    if (pathname === '/api/record' && req.method === 'POST') {
      if (activeJob) return sendJson(res, 409, { ok: false, error: activeJob });
      const draft = readDraft();
      await runRecord(draft);
      return sendJson(res, 200, { ok: true, video: getVideoInfo(draft) });
    }

    if (pathname === '/api/deploy' && req.method === 'POST') {
      if (activeJob) return sendJson(res, 409, { ok: false, error: activeJob });
      const result = await runDeploy();
      return sendJson(res, 200, { ok: true, result, git: getGitStatus() });
    }

    if (pathname === '/api/copy-video' && req.method === 'POST') {
      const draft = readDraft();
      const videoPath = path.join(ROOT, draft.demoVideoRelPath);
      if (!fs.existsSync(videoPath)) return sendJson(res, 404, { ok: false, error: '视频文件不存在，请先录制' });
      await copyFileToClipboardMac(videoPath);
      return sendJson(res, 200, { ok: true, message: '视频文件已复制到系统剪贴板，在 X 发帖框按 ⌘V 即可粘贴' });
    }

    if (pathname === '/api/open-finder' && req.method === 'POST') {
      const draft = readDraft();
      const videoPath = path.join(ROOT, draft.demoVideoRelPath);
      if (process.platform === 'darwin' && fs.existsSync(videoPath)) {
        await execAsync('open', ['-R', videoPath]);
      }
      return sendJson(res, 200, { ok: true });
    }

    // Topic Radar Pool API
    if (pathname === '/api/radar' && req.method === 'GET') {
      const radar = await refreshRadarBuildStates(readRadar());
      const { lsAddr, csrf } = getAntigravityEnv();
      return sendJson(res, 200, {
        ...radar,
        autoBuildAvailable: Boolean(lsAddr && csrf),
      });
    }

    if (pathname === '/api/radar/build' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body.id) return sendJson(res, 400, { ok: false, error: 'Missing candidate id' });
      const resLaunch = await launchBuildForCandidate(body.id);
      return sendJson(res, 200, { ok: true, ...resLaunch });
    }

    if (pathname === '/api/radar/build-all-picked' && req.method === 'POST') {
      const radar = readRadar();
      const pending = (radar.candidates || []).filter(
        (c) => c.status === 'picked' && !c.buildConversationId && c.buildState !== 'DONE'
      );
      const launched = [];
      for (const item of pending) {
        const r = await launchBuildForCandidate(item.id);
        launched.push({ id: item.id, title: item.title, conversationId: r.conversationId });
      }
      return sendJson(res, 200, { ok: true, count: launched.length, launched, radar: readRadar() });
    }

    if (pathname === '/api/radar/add' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body.url || !String(body.url).trim()) {
        return sendJson(res, 400, { ok: false, error: '请输入有效的 X 帖子链接' });
      }
      const resMerge = mergeCandidates(
        [
          {
            url: body.url,
            title: body.title || undefined,
            summary: body.note || '手动丢进选题池的 X 线索，待 AI 深度拆解与复现。',
            sourceTier: 'Manual',
            status: 'new',
          },
        ],
        { touchScan: false }
      );
      return sendJson(res, 200, { ok: true, ...resMerge });
    }

    if (pathname === '/api/radar/status' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const radar = readRadar();
      const target = (radar.candidates || []).find((c) => c.id === body.id);
      if (!target) return sendJson(res, 404, { ok: false, error: 'Candidate not found' });
      if (['new', 'picked', 'archived'].includes(body.status)) {
        target.status = body.status;
      }
      writeRadar(radar);
      return sendJson(res, 200, { ok: true, radar });
    }

    if (pathname === '/api/radar/delete' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const radar = readRadar();
      radar.candidates = (radar.candidates || []).filter((c) => c.id !== body.id);
      writeRadar(radar);
      return sendJson(res, 200, { ok: true, radar });
    }

    if (pathname === '/api/radar/scan-github' && req.method === 'POST') {
      const resFetch = await fetchTier2GithubCandidates();
      const merged = mergeCandidates(resFetch.found, {
        summary: `手动拉取 Tier 2 上游库：发现 ${resFetch.found.length} 条线索`,
      });
      merged.radar.lastRunSummary = `Tier 2 上游库扫描：共扫描 ${resFetch.found.length} 条，新增 ${merged.added} 条待选（已跳过已做案例 ${merged.skippedExistingCase} 条）`;
      writeRadar(merged.radar);
      return sendJson(res, 200, {
        ok: true,
        fetched: resFetch.found.length,
        added: merged.added,
        updated: merged.updated,
        errors: resFetch.errors,
        radar: merged.radar,
      });
    }

    if (pathname === '/api/publish' && req.method === 'POST') {
      if (activeJob) return sendJson(res, 409, { ok: false, error: activeJob });
      const body = await readJsonBody(req);
      const draft = body.draft ? writeDraft(body.draft) : readDraft();
      const stepsLog = [];

      const videoBefore = getVideoInfo(draft);
      if (body.autoRecord && (!videoBefore.exists || videoBefore.stale || body.forceRecord)) {
        await runRecord(draft);
        stepsLog.push('已自动录制最新 1080p MP4 视频');
      }

      const gitBefore = getGitStatus();
      if (body.autoDeploy && (gitBefore.dirtyCount > 0 || gitBefore.unpushedCount > 0)) {
        await runDeploy();
        stepsLog.push('已自动推送云端并更新永久链接与主页');
      }

      const token = loadEnvToken();
      if (body.mode === 'api') {
        if (!token) {
          return sendJson(res, 400, { ok: false, error: '未检测到本地 .env 中的 X_ACCESS_TOKEN，请使用零风控官方转发框模式。' });
        }
        activeJob = '正在通过官方 X API v2 安全发布（含视频分片上传）...';
        try {
          const out = await execAsync(process.execPath, [path.join(ROOT, 'scripts/publish-x-api.mjs'), '--execute'], {
            X_ACCESS_TOKEN: token,
          });
          stepsLog.push('已通过官方 X API v2 发布完成');
          return sendJson(res, 200, { ok: true, mode: 'api', stepsLog, output: out.stdout });
        } finally {
          activeJob = null;
        }
      }

      const videoPath = path.join(ROOT, draft.demoVideoRelPath);
      const intentUrl = buildQuoteIntentUrl(draft);
      let videoAttached = false;
      let videoCopied = false;

      // Primary Mode (Option C): Open official X Quote Composer in running Chrome + attach MP4 into native file input (never auto-clicks Post)
      if (body.openBrowser !== false && fs.existsSync(videoPath)) {
        try {
          activeJob = '正在打开 X 官方转发框并自动挂载 1080p MP4（不自动点发送）...';
          const attachRes = await execAsync(process.execPath, [
            path.join(ROOT, 'scripts/attach-x-video.mjs'),
            '--url',
            intentUrl,
            '--video',
            videoPath,
          ]);
          const parsedAttach = JSON.parse(attachRes.stdout.trim().split('\n').pop() || '{}');
          videoAttached = Boolean(parsedAttach.ok);
          stepsLog.push(
            parsedAttach.attached
              ? '已在你的 Chrome 打开 X 官方转发框并自动挂载 demo.mp4（确认预览后点 Post 即可）'
              : '已在你的 Chrome 打开 X 官方转发框并注入 demo.mp4，正在等待 X 转码预览（确认后点 Post）'
          );
        } catch (attachErr) {
          // Graceful fallback: open intent + reveal MP4 in Finder + copy to clipboard
          if (process.platform === 'darwin') {
            try {
              videoCopied = await copyFileToClipboardMac(videoPath);
            } catch {}
            try {
              await execAsync('open', [intentUrl]);
              await execAsync('open', ['-R', videoPath]);
            } catch {}
          }
          stepsLog.push(`Chrome 自动挂视频未连通（${attachErr.message}），已自动回退为打开 X 发帖框 + 弹出 Finder 高亮 demo.mp4，拖入即可`);
        } finally {
          activeJob = null;
        }
      } else if (process.platform === 'darwin' && body.openBrowser !== false) {
        try {
          await execAsync('open', [intentUrl]);
          stepsLog.push('已在浏览器打开 X 官方引用转发框');
        } catch {}
      }

      return sendJson(res, 200, {
        ok: true,
        mode: videoAttached ? 'chrome-attach' : 'intent',
        videoAttached,
        videoCopied,
        intentUrl,
        stepsLog,
        video: getVideoInfo(draft),
        git: getGitStatus(),
      });
    }

    // Serve Any Permanent Case Folder Locally (/cases/<slug>/*)
    if (pathname.startsWith('/cases/')) {
      const rel = pathname.slice('/cases/'.length);
      const cleanRel = rel.endsWith('/') ? `${rel}index.html` : rel;
      const target = path.normalize(path.join(WEB_DIR, 'cases', cleanRel));
      if (!target.startsWith(path.join(WEB_DIR, 'cases'))) return sendJson(res, 403, { error: 'Forbidden' });
      if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
        return serveFile(res, path.join(target, 'index.html'), req);
      }
      return serveFile(res, target, req);
    }

    // Static Preview of Currently Active Case (/preview/*)
    if (pathname === '/preview' || pathname === '/preview/') {
      const { caseWebDir } = getActiveCasePaths();
      return serveFile(res, path.join(caseWebDir, 'index.html'), req);
    }
    if (pathname.startsWith('/preview/')) {
      const { caseWebDir } = getActiveCasePaths();
      const rel = pathname.slice('/preview/'.length);
      const target = path.normalize(path.join(caseWebDir, rel));
      if (!target.startsWith(caseWebDir)) return sendJson(res, 403, { error: 'Forbidden' });
      return serveFile(res, target, req);
    }

    // Stream demo.mp4 of active case
    if (pathname === '/media/demo.mp4') {
      const draft = readDraft();
      return serveFile(res, path.join(ROOT, draft.demoVideoRelPath), req);
    }

    // Local Workbench Static UI
    const relWb = pathname === '/' ? 'index.html' : pathname.slice(1);
    const targetWb = path.normalize(path.join(WORKBENCH_DIR, relWb));
    if (!targetWb.startsWith(WORKBENCH_DIR)) return sendJson(res, 403, { error: 'Forbidden' });
    return serveFile(res, targetWb, req);
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`AI UX Lab Local Workbench v2 running at http://${HOST}:${PORT}`);
});
