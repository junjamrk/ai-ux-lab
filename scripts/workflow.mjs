#!/usr/bin/env node
/**
 * AI UX Lab — One-Command End-to-End Publishing Workflow
 *
 * Orchestrates:
 *   1. Sync data/*.json -> web/data/
 *   2. Record X-ready 1080p MP4 demo (unless --skip-record)
 *   3. Push to GitHub main -> auto-deploy GitHub Pages (unless --skip-deploy)
 *   4. Launch Zero-Risk X Official Web Intent Quote Composer + highlight MP4 in Finder
 *      (OR pass --api with X_ACCESS_TOKEN for official X API v2 auto-publish)
 *
 * Usage:
 *   node scripts/workflow.mjs
 *   node scripts/workflow.mjs --skip-record --skip-deploy --open
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DISTRIBUTION_PACK, LIVE_URLS } from '../web/content.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const args = new Set(process.argv.slice(2));
const skipRecord = args.has('--skip-record');
const skipDeploy = args.has('--skip-deploy');
const useApi = args.has('--api');
const openUi = args.has('--open');

function run(cmd, cmdArgs, cwd = ROOT) {
  console.log(`\n$ ${cmd} ${cmdArgs.join(' ')}`);
  execFileSync(cmd, cmdArgs, { cwd, stdio: 'inherit' });
}

function main() {
  // Step 1: Sync JSON data into web/data
  console.log('[workflow] 1/4 Syncing structured data into web/data/...');
  const webData = path.join(ROOT, 'web/data');
  fs.mkdirSync(webData, { recursive: true });
  for (const file of ['seed-sources.json', 'cases.json']) {
    fs.copyFileSync(path.join(ROOT, 'data', file), path.join(webData, file));
  }

  // Step 2: Record HD MP4
  const videoPath = path.join(ROOT, LIVE_URLS.demoVideoPath);
  if (!skipRecord) {
    console.log('[workflow] 2/4 Recording 1080p X-ready MP4 demo...');
    run(process.execPath, [path.join(ROOT, 'scripts/record-demo.mjs'), '--out', videoPath]);
  } else {
    console.log(`[workflow] 2/4 Skipped recording (using existing ${videoPath})`);
  }

  // Step 3: Deploy via Git push -> GitHub Pages
  if (!skipDeploy) {
    console.log('[workflow] 3/4 Pushing latest build to GitHub Pages...');
    try {
      run('git', ['add', '-A']);
      const status = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim();
      if (status) {
        run('git', ['commit', '-m', `chore(release): update web lab & demo video (${new Date().toISOString().slice(0, 10)})`]);
      }
      run('git', ['push', '-u', 'origin', 'main']);
    } catch (err) {
      console.warn('[workflow] Git push skipped or failed (check remote origin):', err.message);
    }
  } else {
    console.log('[workflow] 3/4 Skipped deploy.');
  }

  // Step 4: Safe X Publish
  console.log('[workflow] 4/4 Preparing zero-risk X publish...');
  if (useApi) {
    run(process.execPath, [path.join(ROOT, 'scripts/publish-x-api.mjs'), '--execute']);
    return;
  }

  const primaryTweet = DISTRIBUTION_PACK.tweets[0].text;
  const quoteIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(primaryTweet)}&url=${encodeURIComponent(LIVE_URLS.quotedTweet)}`;

  console.log('\n==============================================================');
  console.log('READY FOR 1-CLICK ZERO-RISK PUBLISH (Official X Web Intent)');
  console.log('==============================================================');
  console.log(`Live Web Lab : ${LIVE_URLS.liveLab}`);
  console.log(`GitHub Repo  : ${LIVE_URLS.githubRepo}`);
  console.log(`Demo Video   : ${videoPath}`);
  console.log(`Quote Intent : ${quoteIntentUrl}`);
  console.log('\nReply 1 (发完主推后 1–3 分钟回复，避开外链限流):');
  console.log(DISTRIBUTION_PACK.tweets[1].text);
  console.log('==============================================================\n');

  if (openUi && process.platform === 'darwin') {
    if (fs.existsSync(videoPath)) {
      execFileSync('open', ['-R', videoPath]);
    }
    execFileSync('open', [quoteIntentUrl]);
  }
}

main();
