// DUSTBOUND SURVEY — rng.js
// One job: a small seeded random number generator so screenshots and replays are
// deterministic. Same seed, same terrain, same dust, same rival pace.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A deterministic 1-D value-noise helper built on the seeded rng: smooth bumps
// for the terrain height function.
export function makeNoise1D(seed, octaves) {
  const rng = mulberry32(seed);
  const grids = [];
  for (let o = 0; o < octaves; o++) {
    const step = 90 * Math.pow(2, o);
    const count = Math.ceil(5200 / step) + 2;
    const values = [];
    for (let i = 0; i < count; i++) values.push(rng() * 2 - 1);
    grids.push({ step, values });
  }
  return function noise(x) {
    let sum = 0;
    let amp = 1;
    let total = 0;
    for (const grid of grids) {
      const pos = x / grid.step;
      const i = Math.floor(pos);
      const frac = pos - i;
      const smooth = frac * frac * (3 - 2 * frac);
      const v = grid.values[i] * (1 - smooth) + grid.values[i + 1] * smooth;
      sum += v * amp;
      total += amp;
      amp *= 0.5;
    }
    return sum / total;
  };
}

// Pick a deterministic element from an array with the seeded rng.
export function pick(rng, array) {
  return array[Math.floor(rng() * array.length)];
}
