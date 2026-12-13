// tension-fight.js — the catch itself: reel, give line, read the fish.
// One job: simulate the fight. The fish has stamina and moods — it runs
// (tension spikes, you must give line), sulks deep (steady heavy pull),
// shakes its head (tension stutters), and leaps (slack for a breath: reel
// then, or lose it). Holding reel through a run snaps the line; never
// reeling lets it reach the kelp and snag free. Distance and tension are
// the two numbers that matter, and both are on screen.

export function newFight(species, kg, startX, gear, rng) {
  return {
    species, kg, x: startX, y: 0,           // x: px from the weir, y: leap height
    stamina: 0.55 + species.fight * 0.75 + kg * 0.045,
    tension: 0.35, mood: 'run', moodLeft: 1.1, moodSeed: rng() * 100,
    leap: 0, landed: false, lost: null, time: 0,
    lineStrength: 1 + gear.line * 0.22,     // better line forgives the red zone
    reelPower: 46 + gear.rod * 13,          // px/s of honest winding
    snag: gear.snag,
  };
}

const MOODS = ['run', 'sulk', 'shake', 'cruise', 'leap'];

function nextMood(f, rng) {
  const tired = f.stamina < 0.35;
  const pool = tired ? ['cruise', 'sulk', 'shake', 'cruise']
    : f.species.shape === 'mullet' || f.species.shape === 'sturgeon'
      ? ['run', 'leap', 'shake', 'run', 'sulk']
      : MOODS;
  f.mood = pool[Math.floor(rng() * pool.length)];
  f.moodLeft = f.mood === 'leap' ? 0.85 : 0.9 + rng() * 1.5;
  if (f.mood === 'leap') f.leap = 0.0001;
}

// input: { reel: bool, give: bool } — returns events for sound/banner.
export function tickFight(f, input, dt, rng) {
  const events = [];
  f.time += dt;
  f.moodLeft -= dt;
  if (f.moodLeft <= 0 && f.leap === 0) { nextMood(f, rng); events.push('mood:' + f.mood); }

  // what the fish does to the line
  let pull = 0.22 + f.species.fight * 0.3;
  let swim = 0;                                  // + away, - toward you
  if (f.mood === 'run') { pull += 0.5; swim = 95 + f.species.fight * 80; }
  if (f.mood === 'sulk') { pull += 0.34; swim = 14; }
  if (f.mood === 'shake') { pull += 0.3 + Math.sin(f.time * 17 + f.moodSeed) * 0.24; swim = 26; }
  if (f.mood === 'cruise') { pull += 0.1; swim = 30; }
  if (f.mood === 'leap' || f.leap > 0) {
    f.leap = Math.min(1, f.leap + dt / 0.85);
    pull = 0.06; swim = -24;                     // airborne: the line goes slack
    if (f.leap >= 1) { f.leap = 0; f.mood = 'run'; f.moodLeft = 0.9; events.push('splashdown'); }
  }
  pull *= 0.45 + f.stamina * 0.75;               // a tired fish pulls less

  // what you do about it
  if (input.give) { f.tension -= dt * 1.5; f.x += dt * 66; }
  else if (input.reel) {
    f.tension += dt * (0.52 + pull * 0.48);
    f.x -= dt * f.reelPower * (f.tension > 0.9 ? 0.25 : 1);
    f.stamina -= dt * (0.05 + Math.max(0, 0.75 - Math.abs(f.tension - 0.62)) * 0.16);
  } else {
    f.tension += (pull - f.tension) * dt * 2.1;  // line settles to the fish's pull
    f.x += dt * swim * 0.55;
    f.stamina -= dt * 0.012;
  }
  if (input.reel && f.mood === 'run') f.tension += dt * 0.42;   // winding into a run
  f.tension = Math.max(0.02, Math.min(1.25, f.tension));
  f.x = Math.max(196, Math.min(856, f.x));

  // the ways it ends
  if (f.tension >= f.lineStrength) { f.lost = 'snap'; events.push('snap'); }
  else if (f.x >= 850 && rng() < f.snag * dt * 3) { f.lost = 'snag'; events.push('snag'); }
  else if (f.x <= 212 && f.stamina < 0.62) { f.landed = true; events.push('landed'); }
  else if (f.stamina <= 0 && f.x < 420) { f.landed = true; events.push('landed'); }
  if (f.time > 75) { f.lost = 'tired'; events.push('tired'); }   // it shakes free, eventually
  return events;
}

export function tensionWord(t) {
  if (t < 0.18) return 'slack — reel!';
  if (t < 0.45) return 'easy';
  if (t < 0.72) return 'working';
  if (t < 0.9) return 'heavy!';
  return 'RED — GIVE LINE!';
}

export function moodLine(f) {
  switch (f.mood) {
    case 'run': return 'It runs for the arches — give line, then wind it back!';
    case 'sulk': return 'It sulks deep and heavy. Steady pressure tires it.';
    case 'shake': return 'Head-shakes! Keep the tension even, do not snatch.';
    case 'leap': return 'It leaps! Slack line — reel hard before it lands!';
    default: return 'It cruises. Wind steadily in the green.';
  }
}
