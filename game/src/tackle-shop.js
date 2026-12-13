// tackle-shop.js — gear that changes the fishing, and the gate-side shop.
// One job: define the three tackle lines (rod = cast reach and reel power,
// lure = depth and bite speed, line = tension forgiveness) and render the
// shop where the creel becomes coins and coins become better casts.

export const GEAR = [
  { id: 'rod', icon: '🎣', label: 'Rod — cast reach & reel power', tiers: [
    { name: 'Hazel Wand', price: 0, blurb: 'A cut hazel switch. Short casts, honest work.' },
    { name: 'Split-Cane Rod', price: 90, blurb: 'Reaches the mid water; winds a third faster.' },
    { name: 'Quarry Long Rod', price: 240, blurb: 'Reaches the deep pit.' },
  ] },
  { id: 'lure', icon: '🪱', label: 'Lure — depth & bite speed', tiers: [
    { name: 'Bread & Worm', price: 0, depth: 'shallow', blurb: 'Floats shallow. Perch and minnows approve.' },
    { name: 'Amber Spoon', price: 70, depth: 'mid', blurb: 'Sinks to the kelp tops; pike and wrasse notice.' },
    { name: 'Sluice Jig', price: 190, depth: 'deep', blurb: 'Dredges the gate current.' },
  ] },
  { id: 'line', icon: '🧵', label: 'Line — tension forgiveness', tiers: [
    { name: 'Twine Line', price: 0, blurb: 'Snaps if you bully a run. Give line or lose fish.' },
    { name: 'Braided Line', price: 80, blurb: 'Forgives the red zone longer.' },
    { name: 'Weir Rope Line', price: 220, blurb: 'Nearly unbreakable. The fish tires before it does.' },
  ] },
];

export function gearOf(state) {
  return {
    rod: state.gear.rod,
    lure: state.gear.lure,
    line: state.gear.line,
    lureDepth: GEAR[1].tiers[state.gear.lure].depth,
  };
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

export function renderShop(body, state, hooks) {
  body.replaceChildren();
  const head = el('div', 'log-head');
  head.append(el('h2', null, 'Tackle shop'));
  head.append(el('span', 'worth', state.purse + 'c purse'));
  body.append(head);

  for (const line of GEAR) {
    const owned = state.gear[line.id];
    const next = line.tiers[owned + 1];
    const card = el('div', 'card');
    const row = el('div', 'gear-row');
    const grow = el('div', 'grow');
    const title = el('h3');
    title.append(el('span', null, line.icon + ' ' + line.tiers[owned].name));
    title.append(el('span', 'pips', '●'.repeat(owned + 1) + '○'.repeat(2 - owned)));
    grow.append(title);
    grow.append(el('p', null, line.label + (next ? '. Next: ' + next.name + ' — ' + next.blurb : '. Best in the shop.')));
    row.append(grow);
    if (next) {
      const buy = el('button', state.purse >= next.price ? 'primary' : null, 'BUY ' + next.price + 'c');
      buy.disabled = state.purse < next.price;
      buy.addEventListener('click', () => hooks.onBuy(line.id));
      row.append(buy);
    }
    card.append(row);
    body.append(card);
  }

  const sellRow = el('div', 'sell-row');
  const sell = el('button', 'primary',
    state.creel.length ? 'SELL CREEL  +' + state.creel.reduce((s, f) => s + f.price, 0) + 'c' : 'CREEL EMPTY');
  sell.disabled = !state.creel.length;
  sell.addEventListener('click', hooks.onSell);
  sellRow.append(sell);
  body.append(sellRow);
}
