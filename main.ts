// SILTGLASS — a fishing day on a flooded chalk quarry (make.fun best-fishing-game).
// Node 22, standard library only. The playable game is the static game/ folder
// beside this file (desktop browser, keyboard + mouse, no network). This program
// hands the entry in: it copies game/ and screenshots/ to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json,
// the judge's summary, with the vendored make.fun library.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB each, a bounded game tree,
// and a dossier text budget that shapes how much source the judge outline holds.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fail loudly and early, before copying anything, if the entry is incomplete:
// the judge needs a playable index.html and 3-4 screenshots (first by name is
// the cover), each inside the 256 KiB cap.
const indexHtml = join(here, 'game', 'index.html');
if (!existsSync(indexHtml)) {
  console.error('SILTGLASS refused: game/index.html is missing');
  process.exit(1);
}
const shotsDir = join(here, 'screenshots');
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  console.error('SILTGLASS refused: screenshots/ holds ' + shots.length + ' images, needs 3 or 4');
  process.exit(1);
}
for (const shot of shots) {
  const bytes = statSync(join(shotsDir, shot)).size;
  if (bytes > caps.screenshots.max_bytes) {
    console.error('SILTGLASS refused: screenshots/' + shot + ' is ' + bytes + ' bytes, over 256 KiB');
    process.exit(1);
  }
  console.log('screenshot ' + shot + ' (' + bytes + ' bytes)');
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

function countFiles(dir: string): number {
  return readdirSync(dir, { withFileTypes: true }).reduce(
    (sum, entry) => sum + (entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1), 0);
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('SILTGLASS handed in: ' + countFiles(join(out, 'game')) + ' game files, ' +
    shots.length + ' screenshots (cover: ' + shots[0] + '), dossier.json written to ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('dossier refused: ' + err.message);
  process.exitCode = 1;
}
