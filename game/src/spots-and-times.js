// spots-and-times.js — where you stand and when you fish.
// One job: the four marks on the quarry coast and the day's light. Each spot
// favours a depth and a mood; each hour changes the sky palette the renderer
// paints and which species are feeding (see species-data.js).

export const SPOTS = [
  { id: 'shelf', name: 'Chalk Shelf', depth: 'shallow', snag: 0.05,
    blurb: 'White ledges under clear green water; perch cruise the drop-off.',
    skyline: 'cliffs', kelp: 0.25, arches: 0.15, gate: 0 },
  { id: 'arch', name: 'Viaduct Arch', depth: 'mid', snag: 0.12,
    blurb: 'The drowned railway arches. Pike wait in the shadow; sturgeon pass at dusk.',
    skyline: 'viaduct', kelp: 0.35, arches: 1, gate: 0 },
  { id: 'sluice', name: 'Sluice Gate', depth: 'deep', snag: 0.18,
    blurb: 'Brackish current through the old gate. Eels and mullet ride the evening tide.',
    skyline: 'gate', kelp: 0.2, arches: 0.3, gate: 1 },
  { id: 'kelp', name: 'Kelp Beds', depth: 'mid', snag: 0.22,
    blurb: 'Amber kelp shelves sway over the pit. Wrasse glow; lines snag if you bully them.',
    skyline: 'cliffs', kelp: 1, arches: 0.2, gate: 0 },
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[1];
}

// The fishing day runs 05:00 to 22:00. Each cast and each deliberate wait
// moves the clock; the light follows.
export const DAY_START = 5;
export const DAY_END = 22;

export function phaseName(hour) {
  if (hour < 7) return 'Dawn';
  if (hour < 11) return 'Morning';
  if (hour < 15) return 'Noon';
  if (hour < 18) return 'Afternoon';
  if (hour < 20.5) return 'Dusk';
  return 'Night';
}

export function clockLabel(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return phaseName(hour) + ' ' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

// Sky/water palettes per light, woodblock-flat with one amber accent.
const PALETTES = [
  { until: 7,    skyTop: '#7d94b8', skyLow: '#f2c48d', sun: '#ffd9a0', sunY: 0.62,
    cliff: '#e8dfc8', cliffShade: '#b8a888', waterTop: '#3d7d74', waterDeep: '#173f3c', glint: '#ffd9a0' },
  { until: 11,   skyTop: '#6fb3c9', skyLow: '#d9ecd2', sun: '#fff3c4', sunY: 0.3,
    cliff: '#f4ecd6', cliffShade: '#c4b494', waterTop: '#2e8b74', waterDeep: '#14423c', glint: '#eaffea' },
  { until: 15,   skyTop: '#4f9fc4', skyLow: '#cfe8d8', sun: '#fff8d8', sunY: 0.16,
    cliff: '#faf2dc', cliffShade: '#cbb894', waterTop: '#1f8a6e', waterDeep: '#0f3d38', glint: '#ffffff' },
  { until: 18,   skyTop: '#7d9cc0', skyLow: '#f0d9a8', sun: '#ffe3a8', sunY: 0.42,
    cliff: '#efe2c4', cliffShade: '#bfa87e', waterTop: '#2a7d6b', waterDeep: '#123c36', glint: '#ffe3a8' },
  { until: 20.5, skyTop: '#4a4a7d', skyLow: '#f0913c', sun: '#ffb347', sunY: 0.68,
    cliff: '#e6d3ae', cliffShade: '#9c7f56', waterTop: '#1f6b5e', waterDeep: '#0c2f30', glint: '#ffb347' },
  { until: 24,   skyTop: '#141c38', skyLow: '#2c3a5c', sun: '#e8ecf4', sunY: 0.24,
    cliff: '#8c94a4', cliffShade: '#565e70', waterTop: '#14424a', waterDeep: '#081e28', glint: '#cfe0f4' },
];

export function paletteFor(hour) {
  return PALETTES.find((p) => hour < p.until) || PALETTES[PALETTES.length - 1];
}
