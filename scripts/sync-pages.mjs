#!/usr/bin/env node
/**
 * AI UX Lab — Sync Active Case to Public Root & Static Metadata
 *
 * Ensures:
 * 1. Every published case retains its permanent URL at:
 *      https://junjamrk.github.io/ai-ux-lab/cases/<id>-<slug>/
 * 2. Root https://junjamrk.github.io/ai-ux-lab/ cleanly serves the active case
 *    with zero redirect flash.
 * 3. Public metadata (cases.json, seed-sources.json) syncs to web/data/, while
 *    private ops files (topic-radar.json) NEVER leak to the public site.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WEB_DIR = path.join(ROOT, 'web');
const ACTIVE_CONFIG = path.join(ROOT, 'cases/active.json');

export function syncPages() {
  let relDir = 'cases/002-non-conversational-ui';
  if (fs.existsSync(ACTIVE_CONFIG)) {
    const cfg = JSON.parse(fs.readFileSync(ACTIVE_CONFIG, 'utf8'));
    if (cfg.activeCaseDir) relDir = cfg.activeCaseDir;
  }
  const caseSlugDir = path.basename(relDir);
  const srcCaseWeb = path.join(WEB_DIR, 'cases', caseSlugDir);

  if (!fs.existsSync(srcCaseWeb)) {
    throw new Error(`Active case web folder not found: ${srcCaseWeb}`);
  }

  // Copy active case static showcase files (and subdirectories such as assets/) to web/ root
  for (const entry of fs.readdirSync(srcCaseWeb, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = path.join(srcCaseWeb, entry.name);
    const dstPath = path.join(WEB_DIR, entry.name);
    if (entry.isDirectory()) {
      fs.cpSync(srcPath, dstPath, { recursive: true, force: true });
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }

  // Sync public-safe JSON catalogs only (never topic-radar.json)
  const webData = path.join(WEB_DIR, 'data');
  fs.mkdirSync(webData, { recursive: true });
  for (const f of ['seed-sources.json', 'cases.json']) {
    const src = path.join(ROOT, 'data', f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(webData, f));
  }

  // Ensure GitHub Pages serves raw files directly
  fs.writeFileSync(path.join(WEB_DIR, '.nojekyll'), '', 'utf8');

  return { activeCaseDir: relDir, caseSlugDir, permanentPath: `/cases/${caseSlugDir}/` };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const res = syncPages();
  console.log(`[sync-pages] Synced root web/ <- web/cases/${res.caseSlugDir}/ (permanent: ${res.permanentPath})`);
}
