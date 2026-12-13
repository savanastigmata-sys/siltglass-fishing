// save-day.js — the day, the purse and the records, kept between visits.
// One job: own the persistent state shape and its localStorage round-trip.
// A day holds the clock, the creel (caught, unsold), coins and gear; the
// logbook holds lifetime records per species. Everything else derives.

const KEY = 'siltglass-save-v1';

export function freshState() {
  return {
    day: 1,
    hour: 6.2,
    spotId: 'arch',
    purse: 30,
    creel: [],                    // { speciesId, kg, price, hour, spotId }
    soldToday: 0,
    caughtToday: 0,
    gear: { rod: 0, lure: 0, line: 0 },
    records: {},                  // speciesId -> { count, bestKg }
    bestDayWorth: 0,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    const base = freshState();
    return { ...base, ...parsed, gear: { ...base.gear, ...(parsed.gear || {}) } };
  } catch {
    return freshState();
  }
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ }
}

// What the day is worth right now: fish in the creel plus what already sold.
export function dayWorth(state) {
  return state.soldToday + state.creel.reduce((sum, f) => sum + f.price, 0);
}

export function recordCatch(state, speciesId, kg) {
  const rec = state.records[speciesId] || { count: 0, bestKg: 0 };
  rec.count += 1;
  rec.bestKg = Math.max(rec.bestKg, kg);
  state.records[speciesId] = rec;
  return rec;
}

// End the day: the creel is sold at the gate, the worth is banked as a
// record, and tomorrow starts at dawn with the same gear and purse.
export function endDay(state) {
  const worth = dayWorth(state);
  state.purse += state.creel.reduce((sum, f) => sum + f.price, 0);
  state.bestDayWorth = Math.max(state.bestDayWorth, worth);
  const summary = { day: state.day, caught: state.caughtToday, worth };
  state.day += 1;
  state.hour = 5.4;
  state.creel = [];
  state.soldToday = 0;
  state.caughtToday = 0;
  return summary;
}
