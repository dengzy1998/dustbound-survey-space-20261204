// DUSTBOUND SURVEY — main.js
// One job: start the game. Read the URL (?shot= / ?seed= / ?selftest=), wire
// keyboard and mouse, run the loop, hand each frame to render.js.

import { buildUi, hideBrief, hideComplete, toggleAtlas } from './ui.js';
import { drawScene } from './render.js';
import { makeGame, tick, tryScan, tryCollect, driveToSite, stageShot, currentSite } from './game.js';
import { siteAt, nearestSite, factorsAt } from './world.js';
import { SITES } from './data.js';
import { runSelfTest } from './selftest.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

buildUi();

const game = makeGame(seed);
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

let lastNow = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  tick(game, dt);
  const visibility = factorsAt(game.rover.positionMetres).visibility;
  drawScene(ctx, { width: canvas.width, height: canvas.height }, {
    terrain: game.terrain,
    rover: game.rover,
    rngStars: game.rngStars,
    timeSec: game.timeSec,
    visibility,
    surveyed: game.surveyed,
    collected: game.collected,
    nextSite: game.nextSite,
  });
  requestAnimationFrame(frame);
}

function startPlaying() {
  if (game.started) return;
  game.started = true;
  hideBrief();
}

function restart() {
  const fresh = makeGame(seed);
  Object.assign(game, fresh);
  hideComplete();
  game.started = true;
  hideBrief();
}

// --- Input: keyboard ---
window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') game.input.left = true;
  if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') game.input.right = true;
  if (event.key === ' ') {
    event.preventDefault();
    startPlaying();
    tryScan(game);
  }
  if (event.key === 'e' || event.key === 'E') {
    startPlaying();
    tryCollect(game);
  }
  if (event.key === 'Tab') {
    event.preventDefault();
    game.atlasOpen = !game.atlasOpen;
    toggleAtlas(game.atlasOpen, game);
  }
  if (event.key === 'r' || event.key === 'R') {
    if (game.complete) restart();
  }
  if (event.key === 'Enter') startPlaying();
});

window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') game.input.left = false;
  if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') game.input.right = false;
});

// --- Input: mouse ---
// Click a site flag on the canvas to autodrive there; click the canvas
// elsewhere to drive toward that point.
canvas.addEventListener('click', (event) => {
  startPlaying();
  const rect = canvas.getBoundingClientRect();
  const clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
  // The rover sits at 38% of the canvas; the camera scrolls with it.
  const camX = Math.max(0, game.rover.positionMetres * 0.32 - canvas.width * 0.38);
  const clickedMetres = (camX + clickX) / 0.32;
  const site = siteAt(clickedMetres);
  if (site) {
    driveToSite(game, site);
  } else {
    game.autoTarget = Math.max(0, Math.min(4800, clickedMetres));
  }
});

document.getElementById('btn-start').addEventListener('click', startPlaying);
document.getElementById('btn-scan').addEventListener('click', () => { startPlaying(); tryScan(game); });
document.getElementById('btn-collect').addEventListener('click', () => { startPlaying(); tryCollect(game); });
document.getElementById('btn-atlas').addEventListener('click', () => {
  game.atlasOpen = !game.atlasOpen;
  toggleAtlas(game.atlasOpen, game);
});
document.getElementById('btn-close-atlas').addEventListener('click', () => {
  game.atlasOpen = false;
  toggleAtlas(false, game);
});
document.getElementById('btn-again').addEventListener('click', restart);

// --- Shot staging / self-test mode ---
if (selftest) {
  const results = runSelfTest();
  const pre = document.createElement('pre');
  pre.id = 'selftest-results';
  pre.textContent = JSON.stringify(results, null, 2);
  document.body.appendChild(pre);
  document.title = results.failed === 0 ? 'SELFTEST PASS' : `SELFTEST FAIL ${results.failed}`;
} else if (shot) {
  window.__dustboundShot = true;
  stageShot(game, shot);
  // Freeze the staged frame: no ticking, so the screenshot is deterministic.
  // Draw one frame now; the loop keeps redrawing the same frozen state.
  drawScene(ctx, { width: canvas.width, height: canvas.height }, {
    terrain: game.terrain,
    rover: game.rover,
    rngStars: game.rngStars,
    timeSec: game.timeSec,
    visibility: 1,
    surveyed: game.surveyed,
    collected: game.collected,
    nextSite: game.nextSite,
  });
  // Keep the loop alive for the scan pulse animation, but never advance game time.
  const frozen = game;
  let last = performance.now();
  (function frozenFrame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (frozen.rover.scan) frozen.rover.scan.progress = 0.55 + 0.2 * Math.sin(now / 500);
    drawScene(ctx, { width: canvas.width, height: canvas.height }, {
      terrain: frozen.terrain,
      rover: frozen.rover,
      rngStars: frozen.rngStars,
      timeSec: frozen.timeSec + now / 1000,
      visibility: 1,
      surveyed: frozen.surveyed,
      collected: frozen.collected,
      nextSite: frozen.nextSite,
    });
    requestAnimationFrame(frozenFrame);
  })(last);
} else {
  requestAnimationFrame(frame);
}

// Expose the game for the headless play-test driver.
window.__dustbound = { game, SITES, nearestSite };
