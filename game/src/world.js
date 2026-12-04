// DUSTBOUND SURVEY — world.js
// One job: the planet itself. Terrain height, site and hazard placement on the
// traverse, route state, and "what is under the rover right now".

import { SITES, HAZARDS, ROUTES, PLANET } from './data.js';
import { makeNoise1D } from './rng.js';

export const TRAVERSE_METRES = PLANET.traverseMetres;

// World units: 1 metre = 0.32 world pixels on the scrolling map.
export const METRES_TO_PX = 0.32;

// Terrain height in pixels above the baseline, as a function of metres along
// the traverse. Deterministic: same seed, same dunes, every run.
export function makeTerrain(seed) {
  const noise = makeNoise1D(seed, 4);
  return function terrainHeight(metres) {
    const n = noise(metres);
    // Gentle dunes (8-26 px) with a slow rise toward the far end of the traverse.
    return 14 + n * 12 + (metres / TRAVERSE_METRES) * 10;
  };
}

export function siteAt(metres) {
  let best = null;
  let bestDistance = Infinity;
  for (const site of SITES) {
    const d = Math.abs(site.positionMetres - metres);
    if (d < bestDistance) {
      bestDistance = d;
      best = site;
    }
  }
  return bestDistance <= 90 ? best : null;
}

export function nearestSite(metres) {
  let best = SITES[0];
  let bestDistance = Math.abs(SITES[0].positionMetres - metres);
  for (const site of SITES) {
    const d = Math.abs(site.positionMetres - metres);
    if (d < bestDistance) {
      bestDistance = d;
      best = site;
    }
  }
  return { site: best, distanceMetres: bestDistance };
}

export function hazardAt(metres) {
  for (const hazard of HAZARDS) {
    if (metres >= hazard.zone[0] && metres <= hazard.zone[1]) return hazard;
  }
  return null;
}

export function hazardsBetween(fromMetres, toMetres) {
  const lo = Math.min(fromMetres, toMetres);
  const hi = Math.max(fromMetres, toMetres);
  return HAZARDS.filter((h) => h.zone[1] >= lo && h.zone[0] <= hi);
}

export function routeAt(metres, unlockedRoutes) {
  for (const route of ROUTES) {
    if (metres >= route.from && metres < route.to) {
      return { ...route, unlocked: unlockedRoutes.has(route.id) };
    }
  }
  return { ...ROUTES[ROUTES.length - 1], unlocked: unlockedRoutes.has(6) };
}

// Combined movement factors at a position: speed, visibility, recharge, scan, sample.
export function factorsAt(metres) {
  const factors = { speed: 1, visibility: 1, recharge: 1, scan: 1, sample: 1, hazards: [] };
  for (const hazard of HAZARDS) {
    if (metres >= hazard.zone[0] && metres <= hazard.zone[1]) {
      factors.hazards.push(hazard);
      if (hazard.speedFactor) factors.speed *= hazard.speedFactor;
      if (hazard.visibilityFactor) factors.visibility *= hazard.visibilityFactor;
      if (hazard.rechargeFactor) factors.recharge *= hazard.rechargeFactor;
      if (hazard.scanFactor) factors.scan *= hazard.scanFactor;
      if (hazard.sampleFactor) factors.sample *= hazard.sampleFactor;
    }
  }
  return factors;
}

// Distance still to drive, in metres, from a position to a site.
export function distanceToSite(metres, site) {
  return site.positionMetres - metres;
}
