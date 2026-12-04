// DUSTBOUND SURVEY — data.js
// One job: every named thing in the game. Sites, crews, hazards, routes and the
// one-line survey rule. No logic here, only the facts the other files read.
// Planet: TARNIS, a rust-red desert world. All names are original.

export const PLANET = {
  name: 'TARNIS',
  tagline: 'a rust-red desert world, 41 light-years out',
  traverseMetres: 4800,
  solLengthSeconds: 240,
};

// The one-line rule, with its arithmetic shown in the game, not hidden:
//   SCAN 120 m AHEAD  ->  base yield x 1.35  ->  e.g. 40 x 1.35 = 54 SAMPLES
export const SCAN_RULE = {
  rangeMetres: 120,
  multiplier: 1.35,
  text: 'SCAN 120 m AHEAD  ->  YIELD x 1.35',
};

// 12 survey sites along the 4800 m traverse. positionMetres is the centre of the
// site on the traverse; shape is what the census table draws; resource is what a
// collected sample is made of; baseYield is the unscanned sample count.
export const SITES = [
  { id: 1,  name: 'LANDING FLATS',   shape: 'flat pan',      resource: 'REGOLITH',   baseYield: 24, positionMetres: 180,  note: 'Touchdown pan. Flat, safe, thin pickings.' },
  { id: 2,  name: 'EMBER BASIN',    shape: 'crater bowl',   resource: 'HEMATITE',   baseYield: 32, positionMetres: 560,  note: 'A rust-red bowl. Hematite nodules in the rim.' },
  { id: 3,  name: 'GLASS DUNES',    shape: 'dune sea',      resource: 'SILICA',     baseYield: 28, positionMetres: 940,  note: 'Wind-polished silica dunes that sing at dusk.' },
  { id: 4,  name: 'OLD RIVERBED',   shape: 'dry channel',   resource: 'CLAY',       baseYield: 36, positionMetres: 1290, note: 'A river that died a billion years ago. Clay holds water history.' },
  { id: 5,  name: 'BROKEN TEETH',   shape: 'crater field',  resource: 'BASALT',     baseYield: 30, positionMetres: 1640, note: 'A field of shattered impact craters. Slow going.' },
  { id: 6,  name: 'THE WHITEOUT',   shape: 'frost flats',   resource: 'WATER ICE',  baseYield: 44, positionMetres: 2010, note: 'Frost pockets under pale dust. Ice is the prize here.' },
  { id: 7,  name: 'MESA OF ECHOES', shape: 'flat mesa',     resource: 'SULPHUR',    baseYield: 38, positionMetres: 2380, note: 'A lone mesa. Sulphur vents whisper in the cracks.' },
  { id: 8,  name: 'STATIC SEA',     shape: 'dune ridges',   resource: 'MAGNETITE',  baseYield: 34, positionMetres: 2760, note: 'Charged dunes. Static kills scan range unless you shield.' },
  { id: 9,  name: 'THE LONG SCAR',  shape: 'canyon',        resource: 'OLIVINE',    baseYield: 42, positionMetres: 3140, note: 'A canyon cut by a quake. Olivine crystals in the walls.' },
  { id: 10, name: 'SHROUD RIDGE',   shape: 'storm ridge',   resource: 'IRON OXIDE', baseYield: 40, positionMetres: 3530, note: 'The dust storm lives here. Visibility drops to nothing.' },
  { id: 11, name: 'ICE LENS',       shape: 'ice dome',      resource: 'WATER ICE',  baseYield: 52, positionMetres: 3960, note: 'A buried ice dome. Locked until the riverbed find opens it.' },
  { id: 12, name: 'THE FAR GATE',   shape: 'stone arch',    resource: 'XENOLITH',   baseYield: 60, positionMetres: 4460, note: 'A natural stone arch at the end of the traverse. The rarest rock on Tarnis.' },
];

// 12 survey crews (P1-P12 standings). The player is crew 7, DUSTBOUND-7.
// Rivals advance on their own clock; the player must out-survey them.
export const CREWS = [
  { rank: 1,  crew: 'VOSTRA-1',   rover: 'KITE',      samples: 0, sites: 0, colour: '#e8b34b' },
  { rank: 2,  crew: 'HALDANE-2',  rover: 'MULE',      samples: 0, sites: 0, colour: '#7fb3e8' },
  { rank: 3,  crew: 'OKONKWO-3', rover: 'BEETLE',    samples: 0, sites: 0, colour: '#9be07f' },
  { rank: 4,  crew: 'MARSH-4',    rover: 'TUMBLE',    samples: 0, sites: 0, colour: '#e07f9b' },
  { rank: 5,  crew: 'IBARRA-5',   rover: 'CONDOR',    samples: 0, sites: 0, colour: '#c99be0' },
  { rank: 6,  crew: 'SOREN-6',    rover: 'BADGER',    samples: 0, sites: 0, colour: '#7fe0d4' },
  { rank: 7,  crew: 'DUSTBOUND-7', rover: 'TARNIS-7', samples: 0, sites: 0, colour: '#ff7a3c', player: true },
  { rank: 8,  crew: 'PETROV-8',   rover: 'WOLF',      samples: 0, sites: 0, colour: '#d8d8d8' },
  { rank: 9,  crew: 'ANAND-9',    rover: 'MONGOOSE',  samples: 0, sites: 0, colour: '#e8e07f' },
  { rank: 10, crew: 'KOVAC-10',   rover: 'OTTER',     samples: 0, sites: 0, colour: '#8fa8e8' },
  { rank: 11, crew: 'DIALLO-11',  rover: 'FOX',       samples: 0, sites: 0, colour: '#e8a17f' },
  { rank: 12, crew: 'LINDQVIST-12', rover: 'HARE',    samples: 0, sites: 0, colour: '#a8e07f' },
];

// 5 named hazards, each with a numeric effect the game shows when you enter it.
export const HAZARDS = [
  { id: 'shroud',  name: 'SHROUD STORM',   zone: [3400, 3720], effect: 'SPEED -30%  ·  VISIBILITY -30%', speedFactor: 0.70, visibilityFactor: 0.70, colour: '#c98a4b' },
  { id: 'teeth',   name: 'BROKEN TEETH',   zone: [1500, 1780], effect: 'SPEED -15%  ·  ROUGH GROUND',   speedFactor: 0.85, visibilityFactor: 1.00, colour: '#b06a3c' },
  { id: 'helios',  name: 'HELIOS GALE',    zone: [2620, 2920], effect: 'SOLAR RECHARGE -20%  ·  STATIC',  speedFactor: 1.00, visibilityFactor: 1.00, rechargeFactor: 0.80, colour: '#e8c95a' },
  { id: 'static',  name: 'STATIC SEA',     zone: [2680, 2900], effect: 'SCAN RANGE -10%  ·  120 m -> 108 m', speedFactor: 1.00, visibilityFactor: 1.00, scanFactor: 0.90, colour: '#7fb3e8' },
  { id: 'frost',   name: 'WHITEOUT FLATS', zone: [1900, 2140], effect: 'SAMPLE RATE -25%  ·  FROST',     speedFactor: 1.00, visibilityFactor: 0.90, sampleFactor: 0.75, colour: '#cfe8f2' },
];

// 6 named routes across the traverse. A route is a named stretch of ground; a
// discovery can unlock a shortcut route (route 6 opens only after the riverbed find).
export const ROUTES = [
  { id: 1, name: 'TOUCHDOWN RUN',   from: 0,    to: 940,  unlocked: true },
  { id: 2, name: 'RIVER ROAD',      from: 940,  to: 2010, unlocked: true },
  { id: 3, name: 'MESA PASS',       from: 2010, to: 3140, unlocked: true },
  { id: 4, name: 'STORM LINE',      from: 3140, to: 3960, unlocked: true },
  { id: 5, name: 'FAR MARCH',       from: 3960, to: 4800, unlocked: true },
  { id: 6, name: 'RIVERBED CUT',    from: 1290, to: 3960, unlocked: false, unlockNote: 'Opens when OLD RIVERBED is surveyed: a dry channel cuts 900 m off the march.' },
];

// Discoveries: a find at one site changes the next move.
export const DISCOVERIES = {
  4:  { text: 'OLD RIVERBED: buried clay holds ancient water. RIVERBED CUT route opens — 900 m saved.', unlockRoute: 6 },
  6:  { text: 'THE WHITEOUT: pure water ice under the frost. +20% yield at every ice site from now on.', iceBonus: true },
  11: { text: 'ICE LENS: a buried ice dome, unlocked by the riverbed find. The richest ice on Tarnis.', },
  12: { text: 'THE FAR GATE: xenolith under the arch. Traverse complete — every site surveyed.', },
};

export function totalBaseYield() {
  return SITES.reduce((sum, site) => sum + site.baseYield, 0);
}

// Scanned yield for a site: base x 1.35, rounded down, shown as arithmetic.
export function scannedYield(site) {
  return Math.floor(site.baseYield * SCAN_RULE.multiplier);
}

export function titleTotals(samples) {
  return `${SITES.length} SITES × ${ROUTES.length} ROUTES × ${CREWS.length} ROVERS × ${HAZARDS.length} HAZARDS × ${samples} SAMPLES`;
}
