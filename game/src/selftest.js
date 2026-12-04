// DUSTBOUND SURVEY — selftest.js
// One job: prove the game works without a human. Runs headless under
// ?selftest=1 and reports PASS/FAIL per check into the page (and the title).
// Each check names the function it exercises.

import { SITES, CREWS, HAZARDS, ROUTES, scannedYield, totalBaseYield, titleTotals } from './data.js';
import { makeTerrain, siteAt, hazardAt, factorsAt, distanceToSite } from './world.js';
import { makeRover, driveRover, startScan, tickScan, collectAt, powerPercent } from './rover.js';
import { makeGame, tick, tryScan, tryCollect, stageShot } from './game.js';
import { mulberry32 } from './rng.js';

export function runSelfTest() {
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: detail || '' });

  // Data: 12 sites, 12 crews, 5 hazards, 6 routes, and the rule arithmetic.
  check('data: 12 sites', SITES.length === 12, `${SITES.length} sites`);
  check('data: 12 crews', CREWS.length === 12, `${CREWS.length} crews`);
  check('data: 5 hazards', HAZARDS.length === 5, `${HAZARDS.length} hazards`);
  check('data: 6 routes', ROUTES.length === 6, `${ROUTES.length} routes`);
  check('data: site names unique', new Set(SITES.map((s) => s.name)).size === 12, 'names unique');
  check('data: sites ordered along traverse', SITES.every((s, i) => i === 0 || s.positionMetres > SITES[i - 1].positionMetres), 'ascending positions');
  check('data: scanned yield arithmetic', scannedYield(SITES[3]) === 48 && scannedYield(SITES[11]) === 81, '36x1.35=48, 60x1.35=81');
  check('data: total base yield', totalBaseYield() === 460, `total ${totalBaseYield()}`);
  check('data: title totals carry samples', titleTotals(310).includes('310 SAMPLES') && titleTotals(310).startsWith('12 SITES × 6 ROUTES × 12 ROVERS × 5 HAZARDS'), titleTotals(310));

  // RNG: same seed, same sequence.
  const a = mulberry32(7);
  const b = mulberry32(7);
  check('rng: deterministic', a() === b() && a() === b(), 'same seed, same stream');
  check('rng: range 0..1', (() => { const r = mulberry32(3); const v = r(); return v >= 0 && v < 1; })(), 'in range');

  // World: terrain is deterministic and sites/hazards resolve.
  const t1 = makeTerrain(1);
  const t2 = makeTerrain(1);
  check('world: terrain deterministic', t1(500) === t2(500), `h(500)=${t1(500).toFixed(2)}`);
  check('world: siteAt finds EMBER BASIN', siteAt(560) && siteAt(560).name === 'EMBER BASIN', 'site 2 at 560 m');
  check('world: siteAt empty ground', siteAt(300) === null, 'no site at 300 m');
  check('world: hazardAt finds SHROUD STORM', hazardAt(3550) && hazardAt(3550).name === 'SHROUD STORM', 'storm at 3550 m');
  check('world: storm slows the rover', factorsAt(3550).speed === 0.7, `speed factor ${factorsAt(3550).speed}`);
  check('world: open ground is clean', factorsAt(100).speed === 1 && factorsAt(100).visibility === 1, 'factors 1.0');
  check('world: distance to site', distanceToSite(100, SITES[1]) === 460, '560-100=460 m');

  // Rover: drives, drains power, recharges standing still, scans, collects.
  const rover = makeRover();
  driveRover(rover, 1, 1, { speed: 1, visibility: 1, recharge: 1, scan: 1, sample: 1 });
  check('rover: drives right', rover.positionMetres > 40 && rover.speed > 0, `pos ${rover.positionMetres.toFixed(1)} m`);
  check('rover: driving drains power', rover.power < 100, `power ${rover.power.toFixed(1)}`);
  const parked = makeRover();
  parked.power = 50;
  driveRover(parked, 0, 2, { speed: 1, visibility: 1, recharge: 1, scan: 1, sample: 1 });
  check('rover: standing still recharges', parked.power > 50, `power ${parked.power.toFixed(1)}`);
  check('rover: power percent', powerPercent(makeRover()) === 100, '100% at start');
  const scanRover = makeRover();
  const scan = startScan(scanRover, SITES[0]);
  check('rover: scan starts and costs power', scan !== null && scanRover.power === 96, `power ${scanRover.power}`);
  let done = false;
  for (let i = 0; i < 40 && !done; i++) done = tickScan(scanRover, 0.1);
  check('rover: scan completes', done && scanRover.scan.progress === 1, 'progress 1.0');
  const broke = makeRover();
  broke.power = 2;
  check('rover: scan refused when power is low', startScan(broke, SITES[0]) === null, 'null scan');
  check('rover: collect returns the yield', collectAt(makeRover(), SITES[0], 32) === 32, '32 samples');

  // Game: full loop — start, drive to a site, scan, collect, log, rivals move.
  const game = makeGame(1);
  game.started = true;
  check('game: starts with 0 samples', game.samples === 0 && game.surveyed.size === 0, 'clean start');
  game.rover.positionMetres = 180; // LANDING FLATS
  tryScan(game);
  check('game: scan begins at a site', game.rover.scan !== null, 'scan active');
  for (let i = 0; i < 120; i++) tick(game, 0.05);
  check('game: site surveyed after scan', game.surveyed.has(1), 'site 1 surveyed');
  check('game: log records the scan', game.log.some((e) => e.text.includes('LANDING FLATS')), 'log entry present');
  tryCollect(game);
  check('game: collect banks samples', game.samples === 32 && game.collected.has(1), `banked ${game.samples}`);
  check('game: next site advances', game.nextSite && game.nextSite.id === 2, `next is site ${game.nextSite && game.nextSite.id}`);
  // Riverbed discovery unlocks the shortcut route.
  game.rover.positionMetres = 1290;
  tryScan(game);
  for (let i = 0; i < 120; i++) tick(game, 0.05);
  check('game: riverbed discovery unlocks route 6', game.unlockedRoutes.has(6), 'RIVERBED CUT open');
  check('game: rivals gain samples over time', game.crews.some((c) => !c.player && c.samples > 0), 'rivals moving');
  tryCollect(game);
  check('game: HUD figures update', game.samples === 32 + 48, `banked ${game.samples}`);

  // Win: surveying all 12 completes the traverse.
  for (const site of SITES) {
    if (!game.surveyed.has(site.id)) {
      game.rover.positionMetres = site.positionMetres;
      tryScan(game);
      for (let i = 0; i < 120; i++) tick(game, 0.05);
    }
  }
  check('game: all 12 surveyed wins', game.complete && game.surveyed.size === 12, 'traverse complete');

  // Staged shots: the cover stages the exact frame the screenshots show.
  const cover = makeGame(1);
  stageShot(cover, 'cover');
  check('shot: cover banks 310 samples', cover.samples === 310, `banked ${cover.samples}`);
  check('shot: cover has 7 sites surveyed', cover.surveyed.size === 7, `${cover.surveyed.size} surveyed`);
  check('shot: cover log is full', cover.log.length === 5, `${cover.log.length} entries`);
  check('shot: cover rover at EMBER BASIN', Math.round(cover.rover.positionMetres) === 560, 'at 560 m');
  const complete = makeGame(1);
  stageShot(complete, 'complete');
  check('shot: complete banks all 12 sites', complete.samples === 616 && complete.complete, `banked ${complete.samples}`);
  check('shot: staged rivals race too', cover.crews.some((c) => !c.player && c.samples > 0), 'rivals have samples');
  const playerRow = complete.crews.find((c) => c.player);
  check('shot: player standings row matches bank', playerRow.samples === 616 && playerRow.sites === 12, `P-row ${playerRow.samples} / ${playerRow.sites}`);
  const sorted = [...complete.crews].sort((a, b) => b.samples - a.samples);
  check('shot: complete player finishes P1', sorted[0].player === true, `P1 is ${sorted[0].crew} (${sorted[0].samples})`);

  const failed = checks.filter((c) => !c.ok).length;
  return { passed: checks.length - failed, failed, total: checks.length, checks };
}
