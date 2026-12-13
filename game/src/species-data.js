// species-data.js — the eight fish of the flooded quarry.
// One job: what lives where, when it feeds, how hard it fights, what it is
// worth, and the shape vocabulary render-fish.js draws it with. No logic here
// beyond picking a fish for a spot, an hour and a cast depth.

export const SPECIES = [
  { id: 'perch', name: 'Chalk Perch', shape: 'perch', body: '#3f7d4e', belly: '#e8e3b8',
    fin: '#c8502e', mark: '#22332b', minKg: 0.4, maxKg: 1.6, fight: 0.35, coinsPerKg: 14,
    spots: ['shelf', 'kelp'], hours: [5, 19], depth: 'shallow',
    note: 'Striped shelf hunter. Bites boldly at first light.' },
  { id: 'pike', name: 'Viaduct Pike', shape: 'pike', body: '#4a6b3a', belly: '#d8dcb0',
    fin: '#33482a', mark: '#e9e4b8', minKg: 1.8, maxKg: 6.5, fight: 0.8, coinsPerKg: 22,
    spots: ['arch', 'kelp'], hours: [6, 20], depth: 'mid',
    note: 'Long ambush fish under the drowned arches. Runs hard, then sulks.' },
  { id: 'eel', name: 'Sluice Eel', shape: 'eel', body: '#3c4a3f', belly: '#9aa583',
    fin: '#2a362c', mark: '#c9cfa4', minKg: 0.8, maxKg: 3.2, fight: 0.65, coinsPerKg: 26,
    spots: ['sluice', 'arch'], hours: [17, 5], depth: 'deep',
    note: 'Serpent of the brackish gate. Feeds after dark, twists on the line.' },
  { id: 'wrasse', name: 'Kelp Wrasse', shape: 'wrasse', body: '#7a4a8c', belly: '#e0b8d8',
    fin: '#4a2c5c', mark: '#ffc95e', minKg: 0.6, maxKg: 2.4, fight: 0.5, coinsPerKg: 30,
    spots: ['kelp', 'shelf'], hours: [8, 18], depth: 'mid',
    note: 'Thick-lipped and gaudy among the kelp shelves.' },
  { id: 'carp', name: 'Mirror Carp', shape: 'carp', body: '#a8763a', belly: '#ecd9a8',
    fin: '#7c5526', mark: '#5c3f1c', minKg: 2.5, maxKg: 9.0, fight: 0.9, coinsPerKg: 18,
    spots: ['shelf', 'sluice'], hours: [4, 22], depth: 'deep',
    note: 'Round, plated, patient. A slow heavyweight that tests the line.' },
  { id: 'minnow', name: 'Glass Minnow', shape: 'minnow', body: '#b8d4d8', belly: '#f4fbfc',
    fin: '#7fa8b0', mark: '#3c6b74', minKg: 0.05, maxKg: 0.3, fight: 0.12, coinsPerKg: 40,
    spots: ['shelf', 'arch', 'sluice', 'kelp'], hours: [5, 21], depth: 'shallow',
    note: 'A silver flicker. Small, quick, and everywhere.' },
  { id: 'sturgeon', name: 'Quarry Sturgeon', shape: 'sturgeon', body: '#5c6b72', belly: '#d8dcd2',
    fin: '#3c484e', mark: '#b9c2b2', minKg: 6.0, maxKg: 18.0, fight: 1.0, coinsPerKg: 34,
    spots: ['arch', 'sluice'], hours: [16, 6], depth: 'deep',
    note: 'Armoured relic of the deep pit. The fish the day is remembered by.' },
  { id: 'mullet', name: 'Dusk Mullet', shape: 'mullet', body: '#6b7d8c', belly: '#eef2f0',
    fin: '#44545e', mark: '#2c3a42', minKg: 1.0, maxKg: 3.8, fight: 0.7, coinsPerKg: 20,
    spots: ['sluice', 'shelf'], hours: [15, 21], depth: 'shallow',
    note: 'Torpedo of the evening tide. Leaps clear of the water when hooked.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

function hourInWindow(hour, [from, to]) {
  return from <= to ? hour >= from && hour <= to : hour >= from || hour <= to;
}

// Which fish answers this cast: spot, hour and depth all filter the water,
// and a lure that matches the depth pulls the pool toward bigger fish.
export function pickSpecies(spotId, hour, depth, lureDepth, rng) {
  const pool = SPECIES.filter((s) => s.spots.includes(spotId) && hourInWindow(hour, s.hours));
  const water = pool.length ? pool : SPECIES.filter((s) => s.spots.includes(spotId));
  const weighted = [];
  for (const s of water) {
    let w = 10 - s.fight * 6;                       // common fish first
    if (s.depth === depth) w *= 2.2;                // cast where it lives
    if (s.depth === lureDepth) w *= 1.8;            // lure it wants
    if (s.id === 'minnow') w *= 0.55;               // not every cast is a minnow
    weighted.push([s, Math.max(w, 0.4)]);
  }
  let roll = rng() * weighted.reduce((a, [, w]) => a + w, 0);
  for (const [s, w] of weighted) { roll -= w; if (roll <= 0) return s; }
  return weighted[weighted.length - 1][0];
}

export function rollWeight(species, castQuality, rng) {
  const t = Math.min(1, Math.max(0, rng() * 0.75 + castQuality * 0.35));
  return +(species.minKg + (species.maxKg - species.minKg) * t * t).toFixed(2);
}

export function priceOf(species, kg) {
  return Math.max(1, Math.round(kg * species.coinsPerKg));
}
