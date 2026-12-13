// render-fish.js — every species drawn as itself.
// One job: given a species record and a length, paint that fish in canvas —
// perch stripes and spiny dorsal, pike snout, eel ribbon, wrasse lips, carp
// plates and barbels, minnow flicker, sturgeon scutes, mullet fork. The same
// painter serves the fight, the day log and the logbook, so a fish looks like
// its species everywhere it appears.

function bodyPath(ctx, len, depth, snout) {
  const h = len * depth;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);                                        // nose
  ctx.quadraticCurveTo(len * (0.5 - snout), -h * 0.62, len * 0.05, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.32, -h * 0.42, -len * 0.42, -h * 0.1);
  ctx.lineTo(-len * 0.42, h * 0.1);
  ctx.quadraticCurveTo(-len * 0.3, h * 0.45, len * 0.02, h * 0.52);
  ctx.quadraticCurveTo(len * 0.34, h * 0.5, len * 0.5, 0);
  ctx.closePath();
}

function tail(ctx, len, depth, fork, colour) {
  const h = len * depth;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-len * 0.4, 0);
  ctx.lineTo(-len * 0.62, -h * (0.55 + fork * 0.35));
  ctx.quadraticCurveTo(-len * (0.56 - fork * 0.1), 0, -len * 0.62, h * (0.55 + fork * 0.35));
  ctx.closePath();
  ctx.fill();
}

function eyeAndGill(ctx, len, depth, dark) {
  ctx.fillStyle = '#fdf6df';
  ctx.beginPath(); ctx.arc(len * 0.34, -len * depth * 0.16, len * 0.033, 0, 7); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(len * 0.35, -len * depth * 0.16, len * 0.019, 0, 7); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.5, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.22, 0, len * depth * 0.42, -1.1, 1.1);
  ctx.stroke();
}

function eelBody(ctx, len, colour, belly, bend) {
  // A ribbon along a sine spine — the eel is all curve, no silhouette block.
  const seg = 26;
  const spine = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    spine.push([len * (0.5 - t), Math.sin(t * 5.2 + bend) * len * 0.09 * t,
      len * 0.072 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 1.5]);
  }
  ctx.fillStyle = colour;
  ctx.beginPath();
  spine.forEach(([x, y, r], i) => (i ? ctx.lineTo(x, y - r) : ctx.moveTo(x, y - r)));
  [...spine].reverse().forEach(([x, y, r]) => ctx.lineTo(x, y + r));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = belly; ctx.lineWidth = Math.max(1.5, len * 0.014);
  ctx.beginPath();
  spine.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + len * 0.02) : ctx.moveTo(x, y + len * 0.02)));
  ctx.stroke();
  const [hx, hy] = spine[0];
  ctx.fillStyle = '#fdf6df';
  ctx.beginPath(); ctx.arc(hx - len * 0.03, hy - len * 0.02, len * 0.028, 0, 7); ctx.fill();
  ctx.fillStyle = '#141c18';
  ctx.beginPath(); ctx.arc(hx - len * 0.025, hy - len * 0.02, len * 0.016, 0, 7); ctx.fill();
}

export function drawFish(ctx, sp, x, y, len, angle = 0, opts = {}) {
  const { silhouette = false, bend = 0, flip = false } = opts;
  const body = silhouette ? '#33463c' : sp.body;
  const belly = silhouette ? '#33463c' : sp.belly;
  const fin = silhouette ? '#26362d' : sp.fin;
  const mark = silhouette ? '#33463c' : sp.mark;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(1, -1);
  ctx.lineJoin = 'round';

  if (sp.shape === 'eel') { eelBody(ctx, len, body, belly, bend); ctx.restore(); return; }

  const depth = { perch: 0.42, pike: 0.2, wrasse: 0.4, carp: 0.46, minnow: 0.26, sturgeon: 0.24, mullet: 0.3 }[sp.shape] || 0.32;
  const snout = sp.shape === 'pike' ? 0.06 : sp.shape === 'sturgeon' ? 0.1 : 0.22;

  if (sp.shape === 'sturgeon') {
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.4, 0);
    ctx.lineTo(-len * 0.68, -len * depth * 1.25);
    ctx.quadraticCurveTo(-len * 0.52, -len * depth * 0.3, -len * 0.56, len * depth * 0.42);
    ctx.closePath(); ctx.fill();
  } else {
    tail(ctx, len, depth, sp.shape === 'mullet' || sp.shape === 'minnow' ? 1 : 0.35, fin);
  }

  // dorsal fin: spiny sail on perch, far-back flag on pike, low ridge elsewhere
  ctx.fillStyle = fin;
  ctx.beginPath();
  if (sp.shape === 'perch') {
    for (let i = 0; i <= 6; i++) {
      const px = len * (0.3 - i * 0.085);
      const py = -len * depth * (0.5 + (i % 2 ? 0.34 : 0.16));
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, -len * depth * 0.42);
    }
    ctx.lineTo(-len * 0.24, -len * depth * 0.4);
  } else if (sp.shape === 'pike') {
    ctx.moveTo(-len * 0.18, -len * depth * 0.44);
    ctx.lineTo(-len * 0.3, -len * depth * 1.15);
    ctx.lineTo(-len * 0.42, -len * depth * 0.3);
  } else {
    ctx.moveTo(len * 0.16, -len * depth * 0.48);
    ctx.quadraticCurveTo(-len * 0.05, -len * depth * 0.95, -len * 0.3, -len * depth * 0.4);
  }
  ctx.closePath(); ctx.fill();

  bodyPath(ctx, len, depth, snout);
  const grad = ctx.createLinearGradient(0, -len * depth / 2, 0, len * depth / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = 'rgba(16,32,28,.55)'; ctx.lineWidth = Math.max(1.2, len * 0.01); ctx.stroke();

  // species marks, clipped to the body
  ctx.save();
  bodyPath(ctx, len, depth, snout); ctx.clip();
  if (sp.shape === 'perch') {
    ctx.fillStyle = mark;
    for (let i = 0; i < 5; i++) {
      const px = len * (0.26 - i * 0.15);
      ctx.beginPath();
      ctx.moveTo(px, -len * depth * 0.55); ctx.lineTo(px - len * 0.05, len * depth * 0.55);
      ctx.lineTo(px - len * 0.11, len * depth * 0.55); ctx.lineTo(px - len * 0.06, -len * depth * 0.55);
      ctx.closePath(); ctx.fill();
    }
  } else if (sp.shape === 'pike') {
    ctx.fillStyle = mark;
    for (let i = 0; i < 26; i++) {
      const px = len * (0.32 - (i % 9) * 0.085);
      const py = len * depth * (-0.3 + Math.floor(i / 9) * 0.3 + ((i * 37) % 10) / 90);
      ctx.beginPath(); ctx.ellipse(px, py, len * 0.028, len * 0.016, 0.4, 0, 7); ctx.fill();
    }
  } else if (sp.shape === 'carp') {
    ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1.4, len * 0.014);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      ctx.beginPath();
      ctx.arc(len * (0.3 - c * 0.1) + (r % 2) * len * 0.05, len * depth * (-0.32 + r * 0.21), len * 0.055, 0.2, 2.9);
      ctx.stroke();
    }
    ctx.fillStyle = mark;   // the mirror plates
    ctx.beginPath(); ctx.ellipse(len * 0.02, -len * depth * 0.18, len * 0.11, len * depth * 0.2, -0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-len * 0.24, len * depth * 0.14, len * 0.08, len * depth * 0.16, 0.3, 0, 7); ctx.fill();
  } else if (sp.shape === 'sturgeon') {
    ctx.fillStyle = mark;
    for (let i = 0; i < 8; i++) {   // armoured diamond scutes along the flank
      const px = len * (0.28 - i * 0.09);
      const py = -len * depth * 0.3;
      const r = len * 0.025;
      ctx.beginPath();
      ctx.moveTo(px, py - r); ctx.lineTo(px + r * 1.5, py); ctx.lineTo(px, py + r); ctx.lineTo(px - r * 1.5, py);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillRect(-len * 0.42, -len * 0.012, len * 0.8, len * 0.024);   // lateral line of plates
  } else if (sp.shape === 'wrasse') {
    ctx.fillStyle = mark;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.3 - (i % 6) * 0.12), len * depth * (-0.34 + Math.floor(i / 6) * 0.34), len * 0.02, 0, 7);
      ctx.fill();
    }
  } else if (sp.shape === 'mullet' || sp.shape === 'minnow') {
    ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1.2, len * 0.012);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(len * 0.36, len * depth * (-0.24 + i * 0.24));
      ctx.lineTo(-len * 0.4, len * depth * (-0.18 + i * 0.18));
      ctx.stroke();
    }
  }
  ctx.restore();

  // pectoral fin, swept with the bend of the fight
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(len * 0.14, len * depth * 0.22);
  ctx.rotate(0.7 + Math.sin(bend) * 0.25);
  ctx.beginPath(); ctx.ellipse(-len * 0.07, 0, len * 0.09, len * 0.035, 0, 0, 7); ctx.fill();
  ctx.restore();

  if (sp.shape === 'wrasse') {          // thick lips
    ctx.fillStyle = silhouette ? fin : '#e88ca0';
    ctx.beginPath(); ctx.ellipse(len * 0.48, len * 0.01, len * 0.045, len * depth * 0.2, 0, 0, 7); ctx.fill();
  }
  if (sp.shape === 'carp') {            // barbels
    ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1.4, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.47, s * len * 0.02);
      ctx.quadraticCurveTo(len * 0.55, s * len * 0.07, len * 0.5, s * len * 0.13); ctx.stroke();
    }
  }
  if (sp.shape === 'sturgeon') {        // pointed snout + whiskers
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(len * 0.42, -len * depth * 0.3);
    ctx.lineTo(len * 0.66, 0); ctx.lineTo(len * 0.42, len * depth * 0.3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1.2, len * 0.01);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.52, s * len * 0.03);
      ctx.quadraticCurveTo(len * 0.58, s * len * 0.09, len * 0.53, s * len * 0.14); ctx.stroke();
    }
  }
  if (sp.shape === 'pike') {            // duckbill jaw
    ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1.4, len * 0.012);
    ctx.beginPath(); ctx.moveTo(len * 0.5, len * 0.005); ctx.lineTo(len * 0.3, len * depth * 0.12); ctx.stroke();
  }
  eyeAndGill(ctx, len, depth, silhouette ? '#22332b' : '#141c18');
  ctx.restore();
}

// A small standalone portrait for log rows and logbook cells.
export function fishPortrait(sp, w = 120, h = 52, silhouette = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  drawFish(ctx, sp, w / 2, h / 2, w * 0.78, 0, { silhouette, bend: 1.2 });
  return c;
}
