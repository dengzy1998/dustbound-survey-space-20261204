[![Bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/dengzy1998/dustbound-survey-space-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/dengzy1998/dustbound-survey-space-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# DUSTBOUND SURVEY

A rover surface-expedition game on planet **Tarnis**, a rust-red desert world 41 light-years out. Entry for the make.fun bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## The game

Drive the survey rover **DUSTBOUND-7** across a 4,800 m traverse of named ground. At each of the **12 named survey sites**, scan to reveal what is buried, then collect the samples. Scanned ground pays **×1.35** — the arithmetic is printed on the panel, not hidden: `40 × 1.35 = 54 SAMPLES`.

- **12 sites** — Landing Flats, Ember Basin, Glass Dunes, Old Riverbed, Broken Teeth, The Whiteout, Mesa of Echoes, Static Sea, The Long Scar, Shroud Ridge, Ice Lens, The Far Gate — each with its own shape and resource, all listed in the in-game **Survey Atlas** census table.
- **12 crews** — eleven rival rovers race the same traverse on their own clock; the full P1–P12 standings table lives in the Atlas too.
- **5 named hazards** with numeric effects: Shroud Storm (speed −30%, visibility −30%), Broken Teeth (−15% speed), Helios Gale (solar recharge −20%), Static Sea (scan range −10%), Whiteout Flats (sample rate −25%).
- **6 named routes**, one of them a shortcut — survey the Old Riverbed and the dry channel opens, cutting 900 m off the march to Ice Lens.
- **Discoveries change the next move**: the riverbed find opens a route, the Whiteout find adds +20% yield at every ice site, and the Far Gate ends the traverse.
- **A discovery log** records every find with a mission timestamp; **power** is the fuel that makes a route a decision — driving drains it, standing still recharges it by solar.

## The rule

> **SCAN 120 m AHEAD → YIELD × 1.35** — e.g. `40 × 1.35 = 54 SAMPLES`

## Controls

- **← → / A D** — drive · **SPACE** — scan · **E** — collect
- **TAB** — Survey Atlas (census + standings) · **Click a flag** — drive there
- **R** — drive the traverse again after completing it

## Play it

No build step, no network. Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# → http://localhost:8080
```

Deterministic screenshots: `?shot=cover|atlas|scan|complete&seed=1` stages a fixed frame; `?selftest=1` runs the in-page self-test suite and reports PASS/FAIL.

## Totals

12 SITES × 6 ROUTES × 12 ROVERS × 5 HAZARDS × 616 SAMPLES (a full scanned traverse)

## Files

- `game/index.html` — the page
- `game/src/data.js` — every named thing: sites, crews, hazards, routes, the rule
- `game/src/world.js` — terrain, site and hazard placement, movement factors
- `game/src/rover.js` — rover physics, power, scan and collect
- `game/src/render.js` — the planet: sky, mesas, dunes, rover, scan pulse
- `game/src/ui.js` — title bar, HUD, log, Atlas, banners
- `game/src/game.js` — state, tick, discoveries, rivals, staged screenshot states
- `game/src/selftest.js` — headless self-test suite (`?selftest=1`)
- `game/src/rng.js` — seeded random numbers (deterministic replays)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` and writes `dossier.json`
- `screenshots/` — real renders of this game from headless Chrome (cover first)

## License

MIT — see [LICENSE](LICENSE).

---

Built with [make.fun](https://make.fun/?ref=01wh7qnm) — enter the bounty yourself: https://make.fun/bounty/best-space-exploration-game-20261204-1200?ref=01wh7qnm
