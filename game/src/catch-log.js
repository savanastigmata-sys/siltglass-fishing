// catch-log.js — the counted catch, shown two ways.
// One job: render the day log (every fish in the creel with its weight and
// price, the running day worth, and the sell button) and the species
// logbook (all eight fish as portraits or silhouettes, with lifetime counts
// and best weights). If it was caught, it is counted here.

import { SPECIES, speciesById } from './species-data.js';
import { fishPortrait } from './render-fish.js';
import { dayWorth } from './save-day.js';
import { GEAR } from './tackle-shop.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

export function renderDayLog(body, state, hooks) {
  body.replaceChildren();
  const head = el('div', 'log-head');
  head.append(el('h2', null, 'Day ' + state.day + ' — the creel'));
  head.append(el('span', 'worth', dayWorth(state) + ' coins'));
  body.append(head);

  if (!state.creel.length) {
    body.append(el('div', 'log-empty',
      state.caughtToday ? 'Creel sold. The water still owes you fish.'
        : 'Nothing yet. The first cast of the day is the honest one.'));
  }
  for (const fish of [...state.creel].reverse().slice(0, 6)) {
    const sp = speciesById(fish.speciesId);
    const row = el('div', 'log-row');
    row.append(fishPortrait(sp, 96, 38));
    row.append(el('span', 'nm', sp.name));
    row.append(el('span', 'wt', fish.kg.toFixed(2) + ' kg'));
    row.append(el('span', 'pr', fish.price + 'c'));
    body.append(row);
  }
  if (state.creel.length > 6) {
    body.append(el('div', 'log-empty', '…and ' + (state.creel.length - 6) + ' more in the creel.'));
  }

  const sellRow = el('div', 'sell-row');
  const sell = el('button', 'primary',
    state.creel.length ? 'SELL CREEL  +' + state.creel.reduce((s, f) => s + f.price, 0) + 'c' : 'SELL CREEL');
  sell.disabled = !state.creel.length;
  sell.addEventListener('click', hooks.onSell);
  const end = el('button', null, 'END DAY →');
  end.addEventListener('click', hooks.onEndDay);
  sellRow.append(sell, end);
  body.append(sellRow);

  // the shop strip: current tackle at a glance, so gear is always visible
  const strip = el('div', 'shop-strip');
  const title = el('div', 'panel-title');
  title.append(el('span', null, 'TACKLE SHOP — YOUR GEAR'), el('span', null, state.purse + 'c purse'));
  strip.append(title);
  const line = el('div', 'gear-line');
  line.innerHTML = GEAR.map((g) =>
    '<b>' + g.tiers[state.gear[g.id]].name.replace(/ (Rod|Line)$/, '') + '</b>').join(' &nbsp;·&nbsp; ');
  strip.append(line);
  body.append(strip);
}

export function renderLogbook(body, state) {
  body.replaceChildren();
  const seen = SPECIES.filter((s) => state.records[s.id]).length;
  const head = el('div', 'log-head');
  head.append(el('h2', null, 'Species logbook'));
  head.append(el('span', 'worth', seen + ' / ' + SPECIES.length + ' found'));
  body.append(head);

  const grid = el('div', 'book-grid');
  for (const sp of SPECIES) {
    const rec = state.records[sp.id];
    const cell = el('div', 'book-cell' + (rec ? '' : ' locked'));
    cell.append(fishPortrait(sp, 132, 40, !rec));
    cell.append(el('div', 'bn', rec ? sp.name : '???'));
    cell.append(el('div', 'bd', rec
      ? rec.count + ' caught · best ' + rec.bestKg.toFixed(2) + ' kg'
      : sp.note));
    grid.append(cell);
  }
  body.append(grid);
}
