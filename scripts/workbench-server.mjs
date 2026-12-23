#!/usr/bin/env node
/**
 * AI UX Lab — Local-Only Apple Publishing Workbench Server
 *
 * Runs strictly on localhost (http://127.0.0.1:4310). Never deployed to cloud.
 * Lets the creator preview the cloud showcase, watch the auto-recorded 1080p MP4,
 * edit X copy, re-record, push-deploy to GitHub Pages, and trigger zero-risk
 * 1-click X publishing with ZERO terminal commands.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WORKBENCH_DIR = path.join(ROOT, 'workbench');
const WEB_DIR = path.join(ROOT, 'web');
const ACTIVE_CONFIG = path.join(ROOT, 'cases/active.json');

function getActiveCasePaths() {
  let relDir = 'cases/001-parallel-agent-run';
  if (fs.existsSync(ACTIVE_CONFIG)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(ACTIVE_CONFIG, 'utf8'));
      if (cfg.activeCaseDir) relDir = cfg.activeCaseDir;
    } catch {}
  }
  const caseDir = path.join(ROOT, relDir);
  return {
    draftPath: path.join(caseDir, 'draft.json'),
    threadMdPath: path.join(caseDir, 'X_THREAD.md'),
  };
}

const HOST = '127.0.0.1';
const PORT = Number(process.env.WORKBENCH_PORT || 4310);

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

  // Keep X_THREAD.md synchronized
  const md = [
    `# Case #${merged.caseId} 防风控双线分发包`,
    '',
    `- **在线公网实验室**：${merged.liveUrl}`,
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
    const dirty = execFileSync('git', ['status', '--porcelain', '--', 'web/', 'data/', 'cases/', 'README.md'], {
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
  const fullPath = path.join(ROOT, draft.demoVideoRelPath);
  if (!fs.existsSync(fullPath)) {
    return { exists: false, stale: true, path: fullPath };
  }
  const stat = fs.statSync(fullPath);
  const webLatest = getLatestMtimeMs(WEB_DIR);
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
  const outPath = path.join(ROOT, draft.demoVideoRelPath);
  const previewUrl = `http://${HOST}:${PORT}/preview/?demo=1`;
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
  activeJob = '正在同步并部署云端展示页（GitHub Pages）...';
  try {
    // Sync data files into web/data
    const webData = path.join(ROOT, 'web/data');
    fs.mkdirSync(webData, { recursive: true });
    for (const f of ['seed-sources.json', 'cases.json']) {
      if (fs.existsSync(path.join(ROOT, 'data', f))) {
        fs.copyFileSync(path.join(ROOT, 'data', f), path.join(webData, f));
      }
    }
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

const server = http.createServer(async (req, res) => {
  const parsed = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = parsed.pathname;

  try {
    // API Routes
    if (pathname === '/api/state' && req.method === 'GET') {
      const draft = readDraft();
      return sendJson(res, 200, {
        draft,
        video: getVideoInfo(draft),
        git: getGitStatus(),
        quoteIntentUrl: buildQuoteIntentUrl(draft),
        hasXApiToken: Boolean(loadEnvToken()),
        activeJob,
      });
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

    if (pathname === '/api/publish' && req.method === 'POST') {
      if (activeJob) return sendJson(res, 409, { ok: false, error: activeJob });
      const body = await readJsonBody(req);
      const draft = body.draft ? writeDraft(body.draft) : readDraft();
      const stepsLog = [];

      // 1. Auto-record if stale or missing (when enabled)
      const videoBefore = getVideoInfo(draft);
      if (body.autoRecord && (!videoBefore.exists || videoBefore.stale || body.forceRecord)) {
        await runRecord(draft);
        stepsLog.push('已自动录制最新 1080p MP4 视频');
      }

      // 2. Auto-deploy cloud web showcase if dirty/unpushed (when enabled)
      const gitBefore = getGitStatus();
      if (body.autoDeploy && (gitBefore.dirtyCount > 0 || gitBefore.unpushedCount > 0)) {
        await runDeploy();
        stepsLog.push('已自动推送云端并触发 GitHub Pages 更新');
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

      // Zero-Risk Mode: Copy MP4 to macOS clipboard + open official X Intent in default Chrome
      const videoPath = path.join(ROOT, draft.demoVideoRelPath);
      let videoCopied = false;
      if (fs.existsSync(videoPath)) {
        try {
          videoCopied = await copyFileToClipboardMac(videoPath);
          if (videoCopied) stepsLog.push('已将 demo.mp4 复制到剪贴板（在 X 发帖框按 ⌘V 直接粘贴）');
        } catch {}
      }

      const intentUrl = buildQuoteIntentUrl(draft);
      if (process.platform === 'darwin' && body.openBrowser !== false) {
        try {
          await execAsync('open', [intentUrl]);
          stepsLog.push('已在浏览器打开 X 官方引用转发框（零 DOM 注入，零风控）');
        } catch {}
      }

      return sendJson(res, 200, {
        ok: true,
        mode: 'intent',
        videoCopied,
        intentUrl,
        stepsLog,
        video: getVideoInfo(draft),
        git: getGitStatus(),
      });
    }

    // Static Preview of Public Cloud Showcase (/preview/*)
    if (pathname === '/preview' || pathname === '/preview/') {
      return serveFile(res, path.join(WEB_DIR, 'index.html'), req);
    }
    if (pathname.startsWith('/preview/')) {
      const rel = pathname.slice('/preview/'.length);
      const target = path.normalize(path.join(WEB_DIR, rel));
      if (!target.startsWith(WEB_DIR)) return sendJson(res, 403, { error: 'Forbidden' });
      return serveFile(res, target, req);
    }

    // Stream demo.mp4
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
  console.log(`AI UX Lab Local Workbench running at http://${HOST}:${PORT}`);
});
