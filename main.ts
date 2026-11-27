// Cirrus Run — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file to /output and writes
// /output/dossier.json with the vendored make.fun game library, so the
// sealed scorer can check the game and the judge can read its dossier.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty (mirrors the gate): only text_max_bytes
// shapes the dossier text; the rest refuse an entry the scorer would refuse.
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(sourceDir, targetDir) {
  if (!existsSync(sourceDir)) {
    throw new Error('missing entry directory: ' + sourceDir);
  }
  mkdirSync(targetDir, { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true });
}

copyEntry(join(REPO_ROOT, 'game'), join(OUT_DIR, 'game'));
copyEntry(join(REPO_ROOT, 'screenshots'), join(OUT_DIR, 'screenshots'));

writeFileSync(join(OUT_DIR, 'dossier.json'), buildDossier(OUT_DIR, DOSSIER_LIMITS));
