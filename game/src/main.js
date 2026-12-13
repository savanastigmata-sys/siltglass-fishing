// main.js — SILTGLASS: one fishing day on the flooded chalk quarry.
// One job: hold the game state and the loop, wire keyboard/mouse/buttons to
// the cast, the bite and the fight, and keep the top bar honest — spot, time,
// the counted catch, and what the day is worth. The drawing, the fish, the
// shop and the log each live in their own file; this one conducts.

import { SPECIES, speciesById, pickSpecies, rollWeight, priceOf } from './species-data.js';
import { SPOTS, spotById, paletteFor, clockLabel, DAY_END } from './spots-and-times.js';
import { castLanding, newBiteWatch, tickBiteWatch, strikeVerdict } from './cast-and-bite.js';
import { newFight, tickFight, tensionWord, moodLine } from './tension-fight.js';
import { drawPlace, splash, W, H, WATER_Y } from './render-water.js';
import { drawAngler, drawLine, drawBobber, HAND } from './render-angler.js';
import { drawFish } from './render-fish.js';
import { renderDayLog, renderLogbook } from './catch-log.js';
import { GEAR, gearOf, renderShop } from './tackle-shop.js';
import { loadState, saveState, dayWorth, recordCatch, endDay } from './save-day.js';
import { wakeAudio, sfx } from './audio-synth.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const scene = params.get('scene');

// Deterministic staging for screenshots (?scene=cover|spots|logbook|shop):
// a seeded day, frozen mid-moment, rendered by exactly the game's own code.
let seed = 20261213;
const rng = scene
  ? () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
  : Math.random;

const state = loadState();
let mode = 'aim';              // aim | casting | waiting | fight | caught | summary
let tab = 'day';
let aimAngle = -0.72;
let charging = false, power = 0, powerDir = 1;
let castAnim = null;           // { from, to, t, landing }
let bobber = null;             // { x, y, dip }
let watch = null, watchT = 0, hooked = null;
let fight = null;
let caughtFish = null, caughtT = 0;
let bannerTimer = 0;
let reelHeld = false, giveHeld = false;
let clock = 0;                 // render clock, seconds
let lastCreak = 0, lastClick = 0;

function spot() { return spotById(state.spotId); }
function persist() { if (!scene) saveState(state); }

function banner(title, sub = '', ms = 2400) {
  const b = $('banner');
  b.innerHTML = '';
  b.append(document.createTextNode(title));
  if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); }
  b.hidden = false;
  clearTimeout(bannerTimer);
  if (ms) bannerTimer = setTimeout(() => { b.hidden = true; }, ms);
}

function hint(text) { $('hint').innerHTML = text; }
function fightLine(text) { $('fight-line').textContent = text; }

function refreshTop() {
  $('spot-name').textContent = spot().name;
  $('time-name').textContent = clockLabel(state.hour);
  $('catch-count').textContent = state.caughtToday;
  $('day-worth').textContent = dayWorth(state);
  $('purse').textContent = state.purse;
  $('status').textContent = spot().name + ', ' + clockLabel(state.hour) + ', ' +
    state.caughtToday + ' fish caught, day worth ' + dayWorth(state) + ' coins.';
}

function renderTab() {
  document.querySelectorAll('#tabs button').forEach((b) =>
    b.classList.toggle('on', b.dataset.tab === tab));
  const body = $('tab-body');
  if (tab === 'day') renderDayLog(body, state, hooks);
  else if (tab === 'book') renderLogbook(body, state);
  else if (tab === 'shop') renderShop(body, state, hooks);
  else renderSpots(body);
}

function renderSpots(body) {
  body.replaceChildren();
  const head = document.createElement('div'); head.className = 'log-head';
  head.innerHTML = '<h2>Marks on the quarry</h2><span class="worth">' + clockLabel(state.hour) + '</span>';
  body.append(head);
  SPOTS.forEach((s, i) => {
    const here = s.id === state.spotId;
    const card = document.createElement('div');
    card.className = 'card' + (here ? ' on' : '');
    const fish = SPECIES.filter((sp) => sp.spots.includes(s.id)).map((sp) => sp.name).join(' · ');
    card.innerHTML = '<h3><span>' + (i + 1) + '. ' + s.name + '</span>' +
      '<span class="tag">' + s.depth.toUpperCase() + ' WATER</span></h3>' +
      (here ? '<p>' + s.blurb + '</p>' : '') +
      '<p class="tag">' + fish + '</p>';
    if (!here) {
      const btn = document.createElement('button');
      btn.textContent = 'WALK HERE';
      btn.disabled = mode !== 'aim';
      btn.style.cssText = 'float:right;margin:-6px 0 4px 8px';
      btn.addEventListener('click', () => chooseSpot(s.id));
      card.prepend(btn);
    }
    body.append(card);
  });
  const wait = document.createElement('div'); wait.className = 'log-empty';
  wait.textContent = 'Press T to wait an hour — dawn and dusk fish differently to noon.';
  body.append(wait);
}

const hooks = {
  onSell() {
    const sum = state.creel.reduce((s, f) => s + f.price, 0);
    if (!sum) return;
    state.purse += sum; state.soldToday += sum; state.creel = [];
    sfx.coin(); banner('+' + sum + ' coins', 'The gate buyer weighs them twice, pays once.');
    refreshTop(); renderTab(); persist();
  },
  onBuy(id) {
    const line = GEAR.find((g) => g.id === id);
    const next = line.tiers[state.gear[id] + 1];
    if (!next || state.purse < next.price) return;
    state.purse -= next.price; state.gear[id] += 1;
    sfx.buy(); banner(next.name, next.blurb);
    refreshTop(); renderTab(); persist();
  },
  onEndDay() { finishDay(); },
};

function chooseSpot(id) {
  if (mode !== 'aim') return;
  state.spotId = id;
  banner(spot().name, spot().blurb, 1900);
  hint('Move mouse to aim &middot; hold <b>SPACE</b> / mouse to charge the cast, release to throw');
  refreshTop(); renderTab(); persist();
}

function advanceTime(hours) {
  state.hour += hours;
  if (state.hour >= DAY_END && mode === 'aim') finishDay();
  refreshTop();
}

function finishDay() {
  const s = endDay(state);
  mode = 'summary';
  banner('Day ' + s.day + ' worth ' + s.worth + ' coins',
    s.caught + ' fish caught. Best day so far: ' + state.bestDayWorth + 'c. Dawn breaks on day ' + state.day + '.', 5200);
  hint('A new dawn. Hold <b>SPACE</b> to make the first cast of day ' + state.day + '.');
  mode = 'aim';
  refreshTop(); renderTab(); persist();
}

// ---- the cast ----
function startCharge() {
  if (mode !== 'aim') return;
  wakeAudio();
  charging = true; power = 0; powerDir = 1;
}
function releaseCast() {
  if (!charging || mode !== 'aim') return;
  charging = false;
  const gear = gearOf(state);
  const landing = castLanding(power, aimAngle, gear.rod);
  castAnim = { t: 0, landing, from: { x: HAND.x + 150, y: HAND.y - 130 } };
  mode = 'casting';
  sfx.cast();
  hint('The lure flies over the ' + landing.depth + ' water…');
}

function landCast() {
  const { landing } = castAnim;
  castAnim = null;
  bobber = { x: landing.x, y: WATER_Y + 2, dip: 0 };
  const species = pickSpecies(state.spotId, state.hour, landing.depth, gearOf(state).lureDepth, rng);
  const kg = rollWeight(species, landing.quality, rng);
  hooked = { species, kg, landing };
  watch = newBiteWatch(species, state.gear.lure, rng);
  watchT = 0;
  mode = 'waiting';
  sfx.plip();
  fightLine('Bobber down in the ' + landing.depth + ' water. Watch it — nibbles lie, the bite pulls under.');
  hint('Wait for the true bite: bobber pulled <b>under</b>. Then <b>SPACE</b> to strike. Nibbles are lies.');
  advanceTime(0.32);
}

function strike() {
  if (mode !== 'waiting') return;
  wakeAudio(); sfx.strike();
  const verdict = strikeVerdict(watch, watchT);
  if (verdict === 'hooked') {
    const gear = gearOf(state);
    fight = newFight(hooked.species, hooked.kg, bobber.x, { ...gear, snag: spot().snag }, rng);
    mode = 'fight';
    banner('HOOKED!', 'Something heavy turns in the green…', 1500);
    hint('Hold <b>R</b> to reel in the green &middot; <b>G</b> give line on a run &middot; red tension snaps the line');
    sfx.splash(1.2);
  } else {
    banner(verdict === 'early' ? 'Struck at a nibble!' : 'Too late — it is gone',
      verdict === 'early' ? 'The fish was only tasting. Wait for the pull-under.' : 'The bobber pops back up, innocent.', 2100);
    sfx.lost();
    resetToAim();
  }
}

function resetToAim() {
  mode = 'aim'; bobber = null; watch = null; fight = null; hooked = null;
  $('tension-fill').style.width = '0%';
  $('tension-word').textContent = 'slack';
  fightLine('No fish on. Cast into the green water.');
  hint('Move mouse to aim &middot; hold <b>SPACE</b> / mouse to charge the cast, release to throw');
  refreshTop(); renderTab(); persist();
}

function landFish() {
  const sp = fight.species, kg = fight.kg;
  const price = priceOf(sp, kg);
  state.creel.push({ speciesId: sp.id, kg, price, hour: state.hour, spotId: state.spotId });
  state.caughtToday += 1;
  const rec = recordCatch(state, sp.id, kg);
  caughtFish = { species: sp, kg, price };
  caughtT = 0;
  mode = 'caught';
  banner(sp.name + ' — ' + kg.toFixed(2) + ' kg!',
    'Fish #' + state.caughtToday + ' today · worth ' + price + 'c · day worth ' + dayWorth(state) + 'c' +
    (rec.count === 1 ? ' · NEW SPECIES in the logbook!' : ' · best ' + rec.bestKg.toFixed(2) + ' kg'), 3400);
  fightLine('Landed! ' + sp.name + ', ' + kg.toFixed(2) + ' kg of quarry silver.');
  hint('In the creel it goes. Sell at the shop, or cast again while the light holds.');
  sfx.landed(); sfx.splash(0.8);
  fight = null; bobber = null;
  advanceTime(0.22);
  refreshTop(); renderTab(); persist();
}

function loseFish(reason) {
  const words = {
    snap: ['LINE SNAPPED!', 'It ran and you held on. Give line in the red — or buy stronger line.'],
    snag: ['Snagged in the kelp!', 'It reached the beds and shook free. Keep big fish out of the far water.'],
    tired: ['It shook free…', 'Too long a fight. Tire it in the green, land it sooner.'],
  }[reason] || ['Lost', ''];
  banner(words[0], words[1], 2600);
  if (reason === 'snap') sfx.snap(); else sfx.lost();
  advanceTime(0.18);
  resetToAim();
}

// ---- per-frame logic ----
function tick(dt) {
  if (charging) {
    power += powerDir * dt / 0.95;
    if (power >= 1) { power = 1; powerDir = -1; }
    if (power <= 0) { power = 0; powerDir = 1; }
  }
  if (mode === 'casting' && castAnim) {
    castAnim.t += dt / 0.72;
    if (castAnim.t >= 1) landCast();
  }
  if (mode === 'waiting' && watch) {
    watchT += dt;
    const { signal, dip } = tickBiteWatch(watch, watchT);
    bobber.dip = dip;
    if (signal === 'nibble') { sfx.nibble(); fightLine('A nibble… the bobber dips and recovers. Not yet.'); }
    if (signal === 'bite') { sfx.bite(); fightLine('THE BITE — it pulls under! STRIKE NOW!'); }
    if (signal === 'gone') {
      banner('It slipped away', 'The window closed. The next one will test you again.', 2000);
      sfx.lost(); resetToAim();
    }
  }
  if (mode === 'fight' && fight) {
    const events = tickFight(fight, { reel: reelHeld, give: giveHeld }, dt, rng);
    for (const e of events) {
      if (e === 'splashdown') sfx.splash(1.1);
      if (e.startsWith('mood:')) fightLine(moodLine(fight));
    }
    if (reelHeld && clock - lastClick > 0.09) { sfx.reelClick(); lastClick = clock; }
    if (fight.tension > 0.72 && clock - lastCreak > 0.34) { sfx.creak(fight.tension); lastCreak = clock; }
    $('tension-fill').style.width = Math.min(100, fight.tension * 100) + '%';
    $('tension-fill').style.background = fight.tension > 0.85 ? '#c0392b' : fight.tension > 0.62 ? '#e9a13b' : '#7fb069';
    $('tension-word').textContent = tensionWord(fight.tension);
    if (fight.landed) landFish();
    else if (fight.lost) loseFish(fight.lost);
  }
  if (mode === 'caught') {
    caughtT += dt;
    if (caughtT > 3.1) { caughtFish = null; resetToAim(); }
  }
}

// ---- drawing the moment ----
function fishLength(kg) { return Math.min(330, 92 + kg * 15); }

function draw() {
  const pal = paletteFor(state.hour);
  drawPlace(ctx, spot(), pal, state.hour, clock);
  const bend = mode === 'fight' && fight ? Math.min(1, fight.tension) * 0.85
    : charging ? power * 0.35 : mode === 'caught' ? 0.3 : 0.06;
  const pose = mode === 'fight' ? 'fight' : charging || mode === 'casting' ? 'cast' : 'aim';
  const tip = drawAngler(ctx, pose, aimAngle, bend, clock);

  if (mode === 'aim') drawAimGuides();
  if (charging) drawPowerMeter();
  if (mode === 'casting' && castAnim) {
    const t = castAnim.t;
    const x = castAnim.from.x + (castAnim.landing.x - castAnim.from.x) * t;
    const y = castAnim.from.y + (castAnim.landing.y - castAnim.from.y) * t - Math.sin(t * Math.PI) * 190;
    drawLine(ctx, tip, { x, y }, 0.12, clock);
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
  }
  if (mode === 'waiting' && bobber) {
    // the interested fish, a shadow rising under the bobber as the bite nears
    if (hooked) {
      const near = Math.min(1, watchT / watch.biteAt);
      ctx.globalAlpha = 0.16 + near * 0.3;
      drawFish(ctx, hooked.species, bobber.x - 66 + near * 40, WATER_Y + 74 - near * 30,
        fishLength(hooked.kg) * 0.82, -0.08, { silhouette: true, bend: clock * 2 });
      ctx.globalAlpha = 1;
    }
    const top = drawBobber(ctx, bobber.x, bobber.y, bobber.dip, clock);
    drawLine(ctx, tip, top, 0.16 + bobber.dip * 0.5, clock);
    if (bobber.dip > 0.72) {
      ctx.fillStyle = '#fdf6df'; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('STRIKE!', bobber.x, WATER_Y - 58);
    }
  }
  if (mode === 'fight' && fight) drawFight(tip);
  if (mode === 'caught' && caughtFish) {
    const sway = Math.sin(clock * 2.2) * 0.09;
    const fx = 330, fy = 318 + Math.sin(clock * 3) * 5;
    drawLine(ctx, tip, { x: fx + fishLength(caughtFish.kg) * 0.42, y: fy - 8 }, 0.62, clock);
    drawFish(ctx, caughtFish.species, fx, fy, fishLength(caughtFish.kg), 0.5 + sway, { bend: clock * 3 });
    splash(ctx, fx - 30, WATER_Y + 16, 42, clock);
    ctx.fillStyle = '#fdf6df'; ctx.font = 'bold 27px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(caughtFish.kg.toFixed(2) + ' kg', fx, fy + fishLength(caughtFish.kg) * 0.32 + 34);
  }
}

function drawFight(tip) {
  const f = fight;
  const leapArc = f.leap > 0 ? Math.sin(f.leap * Math.PI) : 0;
  const fx = f.x;
  const fy = WATER_Y + 30 - leapArc * 196;
  const angle = f.leap > 0 ? -0.85 + f.leap * 1.55 : Math.sin(clock * 3.4) * 0.13;
  if (leapArc > 0.04 || f.mood === 'shake') splash(ctx, fx, WATER_Y + 14, 52 + leapArc * 46, clock);
  if (leapArc <= 0.04) {   // bow wave + tail thrash at the surface
    ctx.strokeStyle = 'rgba(244,251,248,.85)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(fx, WATER_Y + 12, fishLength(f.kg) * 0.52, 13, 0, 0, 7); ctx.stroke();
  }
  drawLine(ctx, tip, { x: fx + Math.cos(angle) * fishLength(f.kg) * 0.44, y: fy + Math.sin(angle) * fishLength(f.kg) * 0.44 },
    Math.min(1, f.tension), clock);
  drawFish(ctx, f.species, fx, fy, fishLength(f.kg), angle, { bend: clock * 5 });
  // distance-to-weir readout under the fish
  ctx.fillStyle = 'rgba(8,24,21,.78)';
  const label = f.species.name + ' · ' + f.kg.toFixed(1) + ' kg';
  ctx.font = 'bold 21px Georgia';
  const w = ctx.measureText(label).width + 26;
  ctx.beginPath(); ctx.roundRect(fx - w / 2, Math.min(fy + fishLength(f.kg) * 0.3 + 16, H - 96), w, 34, 8); ctx.fill();
  ctx.fillStyle = '#fdf6df'; ctx.textAlign = 'center';
  ctx.fillText(label, fx, Math.min(fy + fishLength(f.kg) * 0.3 + 40, H - 72));
}

function drawAimGuides() {
  // depth zones on the surface, so cast length is a readable choice
  ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center';
  const zones = [['SHALLOW', 300, 470], ['MID WATER', 470, 680], ['DEEP PIT', 680, 856]];
  for (const [name, x1, x2] of zones) {
    ctx.fillStyle = 'rgba(8,24,21,.42)';
    ctx.fillRect(x1, WATER_Y + 26, x2 - x1 - 4, 25);
    ctx.fillStyle = '#e9f0d8';
    ctx.fillText(name, (x1 + x2) / 2, WATER_Y + 44);
  }
  const gear = gearOf(state);
  const preview = castLanding(charging ? power : 0.78, aimAngle, gear.rod);
  ctx.strokeStyle = 'rgba(255,201,94,.95)'; ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.ellipse(preview.x, WATER_Y + 12, 34, 9, 0, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
}

function drawPowerMeter() {
  const x = 238, y = 332, h = 158;
  ctx.fillStyle = 'rgba(8,24,21,.8)';
  ctx.beginPath(); ctx.roundRect(x - 12, y - 38, 68, h + 58, 10); ctx.fill();
  ctx.fillStyle = '#fdf6df'; ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('CAST', x + 22, y - 15);
  ctx.fillStyle = '#33463c'; ctx.fillRect(x, y, 44, h);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#7fb069'); grad.addColorStop(0.72, '#e9c46a'); grad.addColorStop(1, '#c0392b');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y + h * (1 - power), 44, h * power);
  ctx.fillStyle = '#fdf6df';
  ctx.fillRect(x - 5, y + h * (1 - 0.78) - 2, 54, 4);   // the sweet spot
  ctx.font = 'bold 14px Georgia';
  ctx.fillText('sweet', x + 22, y + h * (1 - 0.78) - 9);
}

// ---- input ----
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * (W / r.width);
  const my = (e.clientY - r.top) * (H / r.height);
  aimAngle = Math.max(-1.25, Math.min(-0.08, Math.atan2(my - HAND.y, Math.max(60, mx - HAND.x))));
});
canvas.addEventListener('mousedown', () => {
  wakeAudio();
  if (mode === 'aim') startCharge();
  else if (mode === 'waiting') strike();
  else if (mode === 'fight') reelHeld = true;
});
window.addEventListener('mouseup', () => { releaseCast(); reelHeld = false; });

function holdButton(id, on, off) {
  const b = $(id);
  b.addEventListener('mousedown', (e) => { e.preventDefault(); wakeAudio(); on(); b.classList.add('held'); });
  for (const ev of ['mouseup', 'mouseleave']) b.addEventListener(ev, () => { off(); b.classList.remove('held'); });
}
holdButton('btn-cast', startCharge, releaseCast);
holdButton('btn-reel', () => { reelHeld = true; }, () => { reelHeld = false; });
holdButton('btn-give', () => { giveHeld = true; }, () => { giveHeld = false; });
$('btn-strike').addEventListener('click', strike);
document.querySelectorAll('#tabs button').forEach((b) =>
  b.addEventListener('click', () => { tab = b.dataset.tab; renderTab(); }));

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  wakeAudio();
  const k = e.key.toLowerCase();
  if (k === ' ') {
    e.preventDefault();
    if (mode === 'aim') startCharge();
    else if (mode === 'waiting') strike();
    else if (mode === 'fight') reelHeld = true;
  }
  if (k === 'r') reelHeld = true;
  if (k === 'g') giveHeld = true;
  if (k >= '1' && k <= '4') chooseSpot(SPOTS[Number(k) - 1].id);
  if (k === 't' && mode === 'aim') { advanceTime(1); banner(clockLabel(state.hour), 'You watch the water change its mind.', 1500); renderTab(); }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') { releaseCast(); reelHeld = false; }
  if (k === 'r') reelHeld = false;
  if (k === 'g') giveHeld = false;
});

// ---- staged screenshots: rich mid-game moments, frozen for the camera ----
function stage(name) {
  const put = (speciesId, kg, hour, spotId) => {
    const sp = speciesById(speciesId);
    state.creel.push({ speciesId, kg, price: priceOf(sp, kg), hour, spotId });
    recordCatch(state, speciesId, kg);
  };
  if (name === 'cover') {
    state.spotId = 'arch'; state.hour = 18.67; state.purse = 142;
    state.gear = { rod: 1, lure: 1, line: 1 };
    put('perch', 1.24, 17.9, 'arch'); put('wrasse', 1.86, 18.1, 'kelp');
    put('mullet', 2.94, 18.3, 'arch'); put('pike', 4.62, 18.5, 'arch');
    state.soldToday = 96; state.caughtToday = 7;
    const sp = speciesById('sturgeon');
    fight = newFight(sp, 13.8, 618, { rod: 1, lure: 1, line: 1, snag: 0.12 }, rng);
    fight.mood = 'leap'; fight.leap = 0.42; fight.tension = 0.9; fight.stamina = 0.58;
    mode = 'fight'; tab = 'day';
    $('tension-fill').style.width = '90%';
    $('tension-fill').style.background = '#c0392b';
    $('tension-word').textContent = tensionWord(0.9);
    fightLine('It leaps! Slack line — reel hard before it lands!');
    hint('Hold <b>R</b> to reel in the green &middot; <b>G</b> give line on a run &middot; red tension snaps the line');
  } else if (name === 'spots') {
    state.spotId = 'shelf'; state.hour = 6.35; state.purse = 58;
    put('perch', 0.92, 6.1, 'shelf'); state.caughtToday = 1;
    mode = 'aim'; tab = 'spots'; charging = true; power = 0.78;
    banner('Chalk Shelf at dawn', 'Perch hunt the white ledges. Cast shallow, strike on the pull-under.', 0);
  } else if (name === 'logbook') {
    state.spotId = 'kelp'; state.hour = 12.4; state.purse = 211;
    state.gear = { rod: 1, lure: 2, line: 1 };
    for (const [id, kg, n] of [['perch', 1.44, 9], ['pike', 5.81, 4], ['eel', 2.67, 3],
      ['wrasse', 2.21, 6], ['carp', 7.94, 2], ['minnow', 0.26, 14], ['sturgeon', 13.8, 1], ['mullet', 3.42, 5]]) {
      state.records[id] = { count: n, bestKg: kg };
    }
    put('wrasse', 1.72, 12.1, 'kelp'); put('perch', 1.05, 12.2, 'kelp');
    state.caughtToday = 5; state.soldToday = 118;
    mode = 'aim'; tab = 'book';
  } else if (name === 'shop') {
    state.spotId = 'sluice'; state.hour = 19.15; state.purse = 286;
    state.gear = { rod: 1, lure: 1, line: 0 };
    put('eel', 2.31, 18.6, 'sluice'); put('mullet', 3.18, 18.9, 'sluice');
    put('carp', 6.44, 19.0, 'sluice');
    state.caughtToday = 6; state.soldToday = 74;
    mode = 'aim'; tab = 'shop';
  }
  refreshTop(); renderTab();
}

if (scene) stage(scene);
else { refreshTop(); renderTab(); }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  if (!scene) tick(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
