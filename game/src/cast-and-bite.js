// cast-and-bite.js — throwing the lure and reading what touches it.
// One job: cast power/angle become a landing point and a depth; then the
// bobber tells the truth in stages — idle drift, false nibbles that dip and
// recover, and the one true bite that pulls under. Strike on a nibble and
// you scare the fish; strike late on the bite and it is gone. Reading, not
// mashing, is the whole skill.

import { WATER_Y } from './render-water.js';

export const CAST_MIN_X = 300;
export const CAST_MAX_X = 842;

export function depthAt(x) {
  if (x < 470) return 'shallow';
  if (x < 680) return 'mid';
  return 'deep';
}

// Charge oscillates while held; where you release is the skill. Gear extends
// the reachable water (rod) and sweetens the landing (lure balance).
export function castLanding(power, aim, rodTier) {
  const reach = 0.72 + rodTier * 0.14;
  const x = CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * Math.min(1, power * reach);
  const sweet = 1 - Math.abs(power - 0.78) * 1.5;      // 0.78 is the clean throw
  return { x, y: WATER_Y + 8, depth: depthAt(x), quality: Math.max(0, Math.min(1, sweet)) };
}

export function newBiteWatch(species, lureTier, rng) {
  // Bigger, warier fish nibble more and wait longer; a better lure shortens it.
  const wait = (2.2 + rng() * 3.4 + species.fight * 1.6) / (1 + lureTier * 0.22);
  const nibbles = Math.round(rng() * 2 + species.fight * 2);
  const events = [];
  let at = wait * 0.45;
  for (let i = 0; i < nibbles; i++) {
    events.push({ at, kind: 'nibble' });
    at += 0.7 + rng() * 1.1;
  }
  events.push({ at: Math.max(at, wait), kind: 'bite' });
  return { events, index: 0, biteAt: events[events.length - 1].at, window: 0.85 - species.fight * 0.3 };
}

// Advance the watch; returns 'nibble' | 'bite' | 'gone' | null for this tick,
// plus how far the bobber is pulled under (0..1) for the renderer.
export function tickBiteWatch(watch, elapsed) {
  let signal = null;
  while (watch.index < watch.events.length && elapsed >= watch.events[watch.index].at) {
    signal = watch.events[watch.index].kind;
    watch.index++;
  }
  const biteStart = watch.biteAt;
  let dip = 0;
  for (const e of watch.events) {
    const dt = elapsed - e.at;
    if (e.kind === 'nibble' && dt >= 0 && dt < 0.55) dip = Math.max(dip, Math.sin(dt / 0.55 * Math.PI) * 0.45);
    if (e.kind === 'bite' && dt >= 0) dip = Math.min(1, dt * 3.2);
  }
  if (elapsed > biteStart + watch.window) return { signal: 'gone', dip: 0.15 };
  return { signal, dip };
}

export function strikeVerdict(watch, elapsed) {
  if (elapsed < watch.biteAt - 0.05) return 'early';       // struck at a nibble
  if (elapsed <= watch.biteAt + watch.window) return 'hooked';
  return 'late';
}
