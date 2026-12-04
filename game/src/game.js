// DUSTBOUND SURVEY — game.js
// One job: the game itself. State, the tick, scan/collect/discovery rules, the
// rival crews' race, and the staged states the screenshots are taken from.
// Nothing here draws; render.js draws, ui.js writes the panels.

import { SITES, CREWS, ROUTES, DISCOVERIES, SCAN_RULE, scannedYield } from './data.js';
import { makeTerrain, siteAt, nearestSite, factorsAt, hazardAt, routeAt } from './world.js';
import { makeRover, driveRover, startScan, tickScan, collectAt } from './rover.js';
import { mulberry32 } from './rng.js';
import * as ui from './ui.js';

export function makeGame(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng(), y: rng(), size: rng() < 0.85 ? 1 : 2, twinkle: rng(), rate: 0.5 + rng() * 2, phase: rng() * 6.28 });
  }
  return {
    seed,
    terrain: makeTerrain(seed),
    rngStars: stars,
    rover: makeRover(),
    samples: 0,
    surveyed: new Set(),
    collected: new Set(),
    log: [],
    crews: CREWS.map((c) => ({ ...c })),
    unlockedRoutes: new Set([1, 2, 3, 4, 5]),
    iceBonus: false,
    elapsedSec: 0,
    sol: 1,
    timeSec: 0,
    started: false,
    complete: false,
    nextSite: SITES[0],
    atlasOpen: false,
    // Rival pace: each rival gains samples on its own clock (samples per second).
    rivalRates: CREWS.map((c) => (c.player ? 0 : 0.35 + rng() * 0.55)),
    rivalAccum: CREWS.map(() => 0),
    input: { left: false, right: false },
    autoTarget: null,
    bannerQueue: [],
  };
}

export function logFind(game, text) {
  const stamp = `T+${String(Math.floor(game.elapsedSec / 60)).padStart(2, '0')}:${String(Math.floor(game.elapsedSec % 60)).padStart(2, '0')}`;
  game.log.push({ time: stamp, text });
  ui.renderLog(game.log);
}

export function currentSite(game) {
  return siteAt(game.rover.positionMetres);
}

export function updateNextSite(game) {
  const next = SITES.find((s) => !game.surveyed.has(s.id));
  game.nextSite = next || null;
}

// One tick. dt in seconds. Drives the rover, advances scans, moves rivals,
// updates the clock and every panel.
export function tick(game, dt) {
  if (!game.started || game.complete) return;
  game.timeSec += dt;
  game.elapsedSec += dt;
  game.sol = 1 + Math.floor(game.elapsedSec / 240);

  const factors = factorsAt(game.rover.positionMetres);

  // Mouse autodrive: steer toward the clicked site, stop on arrival.
  let input = 0;
  if (game.input.left) input -= 1;
  if (game.input.right) input += 1;
  if (input === 0 && game.autoTarget !== null) {
    const d = game.autoTarget - game.rover.positionMetres;
    if (Math.abs(d) < 6) {
      game.autoTarget = null;
    } else {
      input = d > 0 ? 1 : -1;
    }
  }
  driveRover(game.rover, input, dt, factors);

  // Scan progress: finishing a scan surveys the site and reveals the yield.
  if (game.rover.scan && tickScan(game.rover, dt)) {
    const site = SITES.find((s) => s.id === game.rover.scan.siteId);
    const scanned = scannedYield(site);
    const finalYield = game.iceBonus && site.resource === 'WATER ICE' ? Math.floor(scanned * 1.2) : scanned;
    game.rover.scan.revealedYield = finalYield;
    game.surveyed.add(site.id);
    const bonus = game.iceBonus && site.resource === 'WATER ICE' ? ' (+20% ICE BONUS)' : '';
    logFind(game, `SCAN ${site.name}: ${site.baseYield} × 1.35 = ${scanned}${bonus} → ${finalYield} SAMPLES buried here.`);
    ui.showScanline(`SCAN COMPLETE — ${site.name}: ${site.baseYield} × 1.35 = ${finalYield} SAMPLES`);
    const discovery = DISCOVERIES[site.id];
    if (discovery) applyDiscovery(game, site, discovery);
    game.rover.scan = null;
    updateNextSite(game);
    refreshPanels(game);
  }

  // Rivals: each rival banks samples on its own clock and surveys sites over time.
  for (let i = 0; i < game.crews.length; i++) {
    const crew = game.crews[i];
    if (crew.player) continue;
    game.rivalAccum[i] += game.rivalRates[i] * dt;
    if (game.rivalAccum[i] >= 1) {
      const whole = Math.floor(game.rivalAccum[i]);
      game.rivalAccum[i] -= whole;
      crew.samples += whole;
    }
    // A rival surveys a new site roughly every 55 seconds of race time.
    const expectedSites = Math.min(12, Math.floor(game.elapsedSec / 55) + (i % 3 === 0 ? 1 : 0));
    if (crew.sites < expectedSites) crew.sites = expectedSites;
  }
  const playerCrew = game.crews.find((c) => c.player);
  playerCrew.samples = game.samples;
  playerCrew.sites = game.surveyed.size;

  // Win: every site surveyed. (Collecting is optional; surveying wins the traverse.)
  if (game.surveyed.size === 12 && !game.complete) {
    game.complete = true;
    logFind(game, 'TRAVERSE COMPLETE — all 12 sites surveyed. DUSTBOUND-7, bring it home.');
    ui.showComplete(game);
  }

  refreshPanels(game);
}

export function refreshPanels(game) {
  const site = currentSite(game);
  // The player's own standings row always matches the banked figures.
  const playerCrew = game.crews.find((c) => c.player);
  playerCrew.samples = game.samples;
  playerCrew.sites = game.surveyed.size;
  ui.renderHud(game);
  ui.renderTotals(game.samples);
  ui.renderRule(site);
  ui.renderSiteCard(site, game);
  ui.renderRouteDots(game);
  ui.renderHazardNow(hazardAt(game.rover.positionMetres));
  if (game.atlasOpen) ui.renderAtlas(game);
}

function applyDiscovery(game, site, discovery) {
  logFind(game, `DISCOVERY — ${discovery.text}`);
  if (discovery.unlockRoute) {
    game.unlockedRoutes.add(discovery.unlockRoute);
    const route = ROUTES.find((r) => r.id === discovery.unlockRoute);
    ui.showBanner(`NEW ROUTE OPEN: ${route.name} — 900 m saved on the march to ICE LENS.`);
  }
  if (discovery.iceBonus) {
    game.iceBonus = true;
    ui.showBanner('ICE BONUS: +20% yield at every WATER ICE site from now on.');
  }
  if (site.id === 12) {
    ui.showBanner('THE FAR GATE — xenolith found. Traverse complete.');
  }
}

// Player actions, wired to keys and buttons.
export function tryScan(game) {
  if (!game.started || game.complete) return;
  const site = currentSite(game);
  if (!site) {
    ui.showBanner('No site within 90 m — drive to a flag first.');
    return;
  }
  if (game.surveyed.has(site.id)) {
    ui.showBanner(`${site.name} already surveyed — collect it (E) or drive on.`);
    return;
  }
  if (game.rover.scan) return;
  const factors = factorsAt(game.rover.positionMetres);
  const range = Math.round(SCAN_RULE.rangeMetres * factors.scan);
  const scan = startScan(game.rover, site);
  if (!scan) {
    ui.showBanner('POWER TOO LOW to scan — stand still and let the sun recharge you.');
    return;
  }
  ui.showScanline(`SCANNING ${site.name}… ${range} m ahead · yield × 1.35 when it lands`);
}

export function tryCollect(game) {
  if (!game.started || game.complete) return;
  const site = currentSite(game);
  if (!site) {
    ui.showBanner('No site within 90 m — drive to a flag first.');
    return;
  }
  if (!game.surveyed.has(site.id)) {
    ui.showBanner(`${site.name} is unsurveyed — scan it first (SPACE).`);
    return;
  }
  if (game.collected.has(site.id)) {
    ui.showBanner(`${site.name} already collected.`);
    return;
  }
  const factors = factorsAt(game.rover.positionMetres);
  let yieldCount = game.rover.scan ? game.rover.scan.revealedYield : scannedYield(site);
  if (game.iceBonus && site.resource === 'WATER ICE') yieldCount = Math.floor(yieldCount * 1.2);
  yieldCount = Math.floor(yieldCount * factors.sample);
  const got = collectAt(game.rover, site, yieldCount);
  if (got === 0) {
    ui.showBanner('POWER TOO LOW to collect — stand still and recharge.');
    return;
  }
  game.collected.add(site.id);
  game.samples += got;
  logFind(game, `COLLECTED ${site.name}: +${got} ${site.resource} SAMPLES (banked ${game.samples}).`);
  ui.showBanner(`+${got} SAMPLES — ${site.name} collected. Banked: ${game.samples}.`);
  refreshPanels(game);
}

export function driveToSite(game, site) {
  game.autoTarget = site.positionMetres;
}

// Rivals in a staged shot: same pace formula as live tick(), so the Atlas and
// the complete screen show a real race, not eleven crews at zero.
function stageRivals(game) {
  for (let i = 0; i < game.crews.length; i++) {
    const crew = game.crews[i];
    if (crew.player) continue;
    crew.samples = Math.round(game.elapsedSec * game.rivalRates[i]);
    crew.sites = Math.min(12, Math.floor(game.elapsedSec / 55) + (i % 3 === 0 ? 1 : 0));
  }
}

// --- Staged states for screenshots (?shot=cover|atlas|scan|complete) ---
// Deterministic: the same seed always stages the same frame.
export function stageShot(game, shot) {
  game.started = true;
  ui.hideBrief();
  if (shot === 'cover') {
    // Mid-traverse, busiest frame: 7 sites surveyed, rover at EMBER BASIN,
    // a storm brewing on SHROUD RIDGE, log full, scan arithmetic on screen.
    const done = [1, 2, 3, 4, 5, 6, 7];
    let samples = 0;
    for (const id of done) {
      const site = SITES.find((s) => s.id === id);
      game.surveyed.add(id);
      game.collected.add(id);
      samples += scannedYield(site);
    }
    game.samples = samples; // scanned yields 32+43+37+48+40+59+51 = 310 (see selftest)
    game.rover.positionMetres = 560; // EMBER BASIN
    game.rover.power = 78;
    game.elapsedSec = 342;
    game.timeSec = 342;
    game.unlockedRoutes.add(6);
    game.iceBonus = true;
    logFind(game, 'SCAN OLD RIVERBED: 36 × 1.35 = 48 SAMPLES buried here.');
    logFind(game, 'DISCOVERY — OLD RIVERBED: buried clay holds ancient water. RIVERBED CUT route opens — 900 m saved.');
    logFind(game, 'SCAN THE WHITEOUT: 44 × 1.35 = 59 SAMPLES buried here.');
    logFind(game, 'DISCOVERY — THE WHITEOUT: pure water ice under the frost. +20% yield at every ice site from now on.');
    logFind(game, 'COLLECTED MESA OF ECHOES: +51 SULPHUR SAMPLES (banked 310).');
    updateNextSite(game);
    ui.showScanline('SCAN COMPLETE — MESA OF ECHOES: 38 × 1.35 = 51 SAMPLES');
    ui.showBanner('RIVERBED CUT OPEN — 900 m saved on the march to ICE LENS.');
  } else if (shot === 'atlas') {
    const done = [1, 2, 3, 4];
    let samples = 0;
    for (const id of done) {
      const site = SITES.find((s) => s.id === id);
      game.surveyed.add(id);
      game.collected.add(id);
      samples += scannedYield(site);
    }
    game.samples = samples;
    game.rover.positionMetres = 1290;
    game.rover.power = 86;
    game.elapsedSec = 198;
    game.timeSec = 198;
    game.unlockedRoutes.add(6);
    logFind(game, 'SCAN OLD RIVERBED: 36 × 1.35 = 48 SAMPLES buried here.');
    logFind(game, 'DISCOVERY — OLD RIVERBED: buried clay holds ancient water. RIVERBED CUT route opens — 900 m saved.');
    updateNextSite(game);
    game.atlasOpen = true;
    ui.toggleAtlas(true, game);
  } else if (shot === 'scan') {
    const done = [1, 2, 3];
    let samples = 0;
    for (const id of done) {
      const site = SITES.find((s) => s.id === id);
      game.surveyed.add(id);
      game.collected.add(id);
      samples += scannedYield(site);
    }
    game.samples = samples;
    game.rover.positionMetres = 1290; // OLD RIVERBED
    game.rover.power = 91;
    game.elapsedSec = 171;
    game.timeSec = 171;
    game.rover.scan = { siteId: 4, progress: 0.55, revealedYield: null };
    logFind(game, 'SCAN GLASS DUNES: 28 × 1.35 = 37 SAMPLES buried here.');
    logFind(game, 'COLLECTED GLASS DUNES: +37 SILICA SAMPLES (banked 112).');
    updateNextSite(game);
    ui.showScanline('SCANNING OLD RIVERBED… 120 m ahead · yield × 1.35 when it lands');
  } else if (shot === 'complete') {
    let samples = 0;
    for (const site of SITES) {
      game.surveyed.add(site.id);
      game.collected.add(site.id);
      samples += scannedYield(site);
    }
    game.samples = samples;
    game.rover.positionMetres = 4460; // THE FAR GATE
    game.rover.power = 64;
    game.elapsedSec = 612;
    game.timeSec = 612;
    game.unlockedRoutes.add(6);
    game.iceBonus = true;
    logFind(game, 'SCAN ICE LENS: 52 × 1.35 = 70 SAMPLES buried here.');
    logFind(game, 'DISCOVERY — ICE LENS: a buried ice dome, unlocked by the riverbed find.');
    logFind(game, 'SCAN THE FAR GATE: 60 × 1.35 = 81 SAMPLES buried here.');
    logFind(game, 'DISCOVERY — THE FAR GATE: xenolith under the arch. Traverse complete.');
    logFind(game, 'TRAVERSE COMPLETE — all 12 sites surveyed. DUSTBOUND-7, bring it home.');
    game.complete = true;
    updateNextSite(game);
    ui.showComplete(game);
  }
  // Stage the rival race now that elapsedSec is final, then re-render any
  // open overlay: the atlas and the complete screen both read the crews.
  stageRivals(game);
  refreshPanels(game);
  if (game.atlasOpen) ui.toggleAtlas(true, game);
  if (game.complete) ui.showComplete(game);
  return game;
}
