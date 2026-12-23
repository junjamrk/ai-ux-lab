#!/usr/bin/env node
/**
 * AI UX Lab — CLI Trigger (mirrors the Local Workbench 1-Click Pipeline)
 * Reads active case dynamically from cases/active.json.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncPages } from './sync-pages.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const activeCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'cases/active.json'), 'utf8'));
const draft = JSON.parse(fs.readFileSync(path.join(ROOT, activeCfg.activeCaseDir, 'draft.json'), 'utf8'));

const args = new Set(process.argv.slice(2));
const skipRecord = args.has('--skip-record');
const skipDeploy = args.has('--skip-deploy');
const openUi = args.has('--open');

function run(cmd, cmdArgs) {
  execFileSync(cmd, cmdArgs, { cwd: ROOT, stdio: 'inherit' });
}

const videoPath = path.join(ROOT, draft.demoVideoRelPath);
if (!skipRecord) run(process.execPath, [path.join(ROOT, 'scripts/record-demo.mjs'), '--out', videoPath]);
if (!skipDeploy) {
  syncPages();
  run('git', ['add', '-A']);
  const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (dirty) run('git', ['commit', '-m', `chore(release): sync showcase (${new Date().toISOString().slice(0, 16)})`]);
  run('git', ['push', 'origin', 'main']);
}

const quoteIntentUrl = `https://x.com/intent/post?text=${encodeURIComponent(draft.mainTweet)}&url=${encodeURIComponent(draft.quotedTweetUrl)}`;
console.log(`Live URL: ${draft.liveUrl}`);
console.log(`Video   : ${videoPath}`);
console.log(`Intent  : ${quoteIntentUrl}`);

if (openUi && process.platform === 'darwin') {
  if (fs.existsSync(videoPath)) {
    const escaped = videoPath.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    execFileSync('osascript', ['-e', `set the clipboard to (POSIX file "${escaped}")`]);
  }
  execFileSync('open', [quoteIntentUrl]);
}
