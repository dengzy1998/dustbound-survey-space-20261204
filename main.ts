// DUSTBOUND SURVEY — main.ts
// The hand-in program for the make.fun competition
// best-space-exploration-game-20261204-1200 (Node 22, standard library only).
//
// What it does, in order:
//   1. Copies this repository's game/ and screenshots/ into the output
//      directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally).
//   2. Writes /output/dossier.json with buildDossier from the vendored
//      make.fun library (vendor/makefun-game.ts, unchanged from the kit).
//   3. Logs a short startup line and a summary line, so a local run shows
//      what went in and how big the dossier came out.
//
// Run it locally like this:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game itself is plain static files under game/ (index.html plus one-job
// ES modules, no build step, no network request). The screenshots in
// screenshots/ are real renders of that game taken in headless Chrome.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const COMP = 'best-space-exploration-game-20261204-1200';
const GAME = 'DUSTBOUND SURVEY';

console.log(`[dustbound] main.ts: handing in ${GAME} for ${COMP}`);

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (from the kit's RULES.txt, gate section): the dossier
// text is capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/ at
// most 993 files and 48 MiB, every path under game/ at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countTree(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) {
        files++;
        bytes += statSync(path).size;
      }
    }
  }
  return { files, bytes };
}

function firstPngOrJpegProblem(shotsDir: string): string | null {
  if (!existsSync(shotsDir)) return 'screenshots/ is missing';
  const names = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (names.length === 0) return 'screenshots/ holds no image';
  if (names.length > 4) return `screenshots/ holds ${names.length} images (max 4)`;
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) return `screenshots/${name}: bad name`;
    const path = join(shotsDir, name);
    if (lstatSync(path).size > 262144) return `screenshots/${name}: over 256 KiB`;
    const head = readFileSync(path).subarray(0, 8);
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) return `screenshots/${name}: neither PNG nor JPEG`;
  }
  return null;
}

try {
  const gameStats = countTree(join(out, 'game'));
  const shotProblem = firstPngOrJpegProblem(join(out, 'screenshots'));
  if (shotProblem) {
    console.error(`[dustbound] main.ts: refusing: ${shotProblem}`);
    process.exitCode = 1;
  } else if (gameStats.files > 993) {
    console.error(`[dustbound] main.ts: refusing: game/ has ${gameStats.files} files (max 993)`);
    process.exitCode = 1;
  } else {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    const indexBytes = statSync(join(out, 'game', 'index.html')).size;
    if (indexBytes > INDEX_HTML_MAX_BYTES) {
      console.error(`[dustbound] main.ts: refusing: game/index.html is ${indexBytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
      process.exitCode = 1;
    } else if (dossier.length > DOSSIER_MAX_BYTES) {
      console.error(`[dustbound] main.ts: refusing: dossier.json is ${dossier.length} bytes (max ${DOSSIER_MAX_BYTES})`);
      process.exitCode = 1;
    } else {
      const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
      console.log(
        `[dustbound] main.ts: wrote ${join(out, 'dossier.json')} (${dossier.length} bytes) ` +
        `from game/ (${gameStats.files} files, ${gameStats.bytes} bytes) ` +
        `and screenshots/ (${shots.length}: ${shots.join(', ')})`,
      );
    }
  }
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`[dustbound] main.ts: buildDossier refused: ${err.message}`);
    console.error(`[dustbound] main.ts: caps are game_path_max_bytes=${GAME_PATH_MAX_BYTES}, max screenshots=${DOSSIER_MAX_IMAGES}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
