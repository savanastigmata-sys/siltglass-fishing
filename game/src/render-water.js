// render-water.js — sky, chalk cliffs, drowned viaduct, sluice and the water.
// One job: paint the place. Woodblock-flat shapes with hard silhouettes: a
// graded sky and low sun, white quarry cliffs, the railway arches standing in
// the flood, kelp shelves under a layered green surface with glint and ripple.
// The spot record decides which landmarks dominate; the hour decides light.

export const W = 880;
export const H = 724;
export const WATER_Y = 392;          // the surface line
export const WEIR = { x: 118, y: 470 };  // where the angler stands

function sky(ctx, pal, hour, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y);
  // sun (or moon) with a print halo
  const sx = W * 0.72, sy = 40 + pal.sunY * (WATER_Y - 120);
  ctx.fillStyle = pal.sun; ctx.globalAlpha = 0.2;
  ctx.beginPath(); ctx.arc(sx, sy, 62, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(sx, sy, 44, 0, 7); ctx.fill();
  if (hour >= 20.5 || hour < 5) {    // night: bite a crescent out of the moon
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(sx + 20, sy - 10, 38, 0, 7); ctx.fill();
    ctx.fillStyle = '#fdf6df';
    for (let i = 0; i < 46; i++) {
      const px = (i * 173) % W, py = (i * 97) % 300;
      ctx.globalAlpha = 0.35 + ((i * 29) % 10) / 16;
      ctx.fillRect(px, py, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }
  // gulls: two-stroke marks drifting
  ctx.strokeStyle = 'rgba(20,32,36,.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const gx = ((i * 211 + t * 9) % (W + 120)) - 60;
    const gy = 66 + i * 34 + Math.sin(t * 0.9 + i * 2) * 6;
    const flap = Math.sin(t * 5 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap); ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
}

function cliffs(ctx, pal) {
  // far chalk wall, then a nearer shoulder with strata lines
  ctx.fillStyle = pal.cliffShade;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y); ctx.lineTo(0, 210); ctx.lineTo(150, 168); ctx.lineTo(330, 196);
  ctx.lineTo(520, 150); ctx.lineTo(720, 188); ctx.lineTo(W, 160); ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.cliff;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y); ctx.lineTo(0, 268); ctx.lineTo(120, 232); ctx.lineTo(300, 262);
  ctx.lineTo(470, 224); ctx.lineTo(660, 258); ctx.lineTo(W, 236); ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(150,128,92,.35)';
  for (const [x, y, w, h] of [[60, 300, 170, 60], [380, 282, 150, 74], [640, 306, 190, 56]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.3, y); ctx.lineTo(x + w, y + h * 0.4); ctx.lineTo(x + w, y + h);
    ctx.closePath(); ctx.fill();
  }
  // scrub pines on the rim
  ctx.fillStyle = '#2c4a38';
  for (let i = 0; i < 9; i++) {
    const px = 60 + i * 96 + (i % 3) * 18, py = 238 - (i % 4) * 9;
    ctx.beginPath();
    ctx.moveTo(px, py - 44); ctx.lineTo(px - 15, py); ctx.lineTo(px + 15, py);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(px - 2.5, py, 5, 12);
  }
}

function viaduct(ctx, pal, strength, t) {
  if (strength <= 0.02) return;
  const baseY = WATER_Y + 46, topY = 252, pierW = 34, archW = 132;
  ctx.fillStyle = strength > 0.6 ? '#4c4238' : 'rgba(76,66,56,.55)';
  ctx.fillRect(120, topY, W - 120, 26);                       // deck
  ctx.fillRect(120, topY - 16, W - 120, 8);                   // parapet
  for (let x = 150; x < W - 40; x += archW + pierW) {
    ctx.fillRect(x, topY + 26, pierW, baseY - topY - 26);     // pier
    ctx.beginPath();                                          // arch ring
    ctx.arc(x + pierW + archW / 2, baseY - 66, archW / 2 + 12, Math.PI, 0);
    ctx.lineTo(x + pierW + archW + 12, baseY);
    ctx.lineTo(x + pierW + archW - 14, baseY);
    ctx.arc(x + pierW + archW / 2, baseY - 66, archW / 2 - 14, 0, Math.PI, true);
    ctx.lineTo(x + pierW - 12, baseY);
    ctx.closePath(); ctx.fill();
  }
  // broken span: one deck end crumbled into the flood
  ctx.fillStyle = pal.cliffShade;
  ctx.beginPath();
  ctx.moveTo(120, topY); ctx.lineTo(196, topY + 4); ctx.lineTo(160, topY + 30); ctx.lineTo(120, topY + 26);
  ctx.closePath(); ctx.fill();
}

function sluiceGate(ctx, strength, t) {
  if (strength <= 0.02) return;
  const gx = W - 196, gy = WATER_Y - 128;
  ctx.fillStyle = '#3c3430';
  ctx.fillRect(gx, gy, 26, 190); ctx.fillRect(gx + 128, gy, 26, 190);   // posts
  ctx.fillRect(gx - 12, gy - 22, 178, 26);                              // lintel
  ctx.fillStyle = '#5c4a36';
  for (let i = 0; i < 5; i++) ctx.fillRect(gx + 30, gy + 14 + i * 30, 94, 22);  // gate boards
  ctx.strokeStyle = '#2c2622'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(gx + 30, gy + 10); ctx.lineTo(gx + 124, gy + 158);
  ctx.moveTo(gx + 124, gy + 10); ctx.lineTo(gx + 30, gy + 158); ctx.stroke();
  // the brackish pour: white water boiling at the gate foot
  ctx.fillStyle = 'rgba(240,250,246,.85)';
  for (let i = 0; i < 22; i++) {
    const px = gx + 16 + ((i * 53) % 130);
    const py = WATER_Y + 26 + ((i * 31 + Math.floor(t * 14)) % 44);
    ctx.beginPath(); ctx.ellipse(px, py, 13 + (i % 4) * 5, 4.5, 0, 0, 7); ctx.fill();
  }
}

function water(ctx, pal, spot, t) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.waterTop); g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // drowned ledges: pale chalk shelves glowing through the green
  ctx.fillStyle = 'rgba(232,223,200,.13)';
  for (const [x, y, w] of [[40, 520, 300], [420, 596, 360], [140, 664, 420], [600, 500, 240]]) {
    ctx.beginPath(); ctx.ellipse(x + w / 2, y, w / 2, 20, 0, 0, 7); ctx.fill();
  }
  // kelp shelves swaying
  const strands = Math.round(spot.kelp * 26);
  for (let i = 0; i < strands; i++) {
    const bx = 190 + ((i * 97) % (W - 240));
    const bh = 90 + ((i * 61) % 130);
    const sway = Math.sin(t * 0.8 + i * 1.3) * 14;
    ctx.strokeStyle = i % 3 ? 'rgba(38,84,48,.9)' : 'rgba(128,96,38,.85)';
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, H - 6);
    ctx.quadraticCurveTo(bx + sway * 0.4, H - bh * 0.55, bx + sway, H - bh);
    ctx.stroke();
    // fronds: alternating leaf blades up the strand, amber at the crown
    for (let j = 1; j <= 4; j++) {
      const ft = j / 4.6;
      const fx = bx + sway * ft * ft + (j % 2 ? 13 : -13);
      const fy = H - bh * ft;
      ctx.fillStyle = j === 4 ? 'rgba(196,144,52,.85)' : 'rgba(52,110,58,.8)';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 17 - j * 1.6, 5.5, (j % 2 ? -0.55 : 0.55) + sway * 0.012, 0, 7);
      ctx.fill();
    }
  }
  // surface glints and ripple rings
  ctx.strokeStyle = pal.glint; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 14 + ((i * 47) % (H - WATER_Y - 40));
    const x = ((i * 167 + Math.floor(t * (6 + i % 5))) % (W + 90)) - 45;
    const len = 16 + (i % 5) * 13 * (0.4 + (y - WATER_Y) / (H - WATER_Y));
    ctx.globalAlpha = 0.16 + ((i * 13) % 10) / 34;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(253,246,223,.9)';
  ctx.fillRect(0, WATER_Y - 2, W, 3.5);          // the bright surface line
}

function weir(ctx, pal) {
  // the salt weir the angler stands on: stone slabs and a mooring post
  ctx.fillStyle = '#6b5c48';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, 452); ctx.lineTo(196, 452); ctx.lineTo(258, 560);
  ctx.lineTo(238, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#857257';
  ctx.beginPath();
  ctx.moveTo(0, 452); ctx.lineTo(196, 452); ctx.lineTo(222, 512); ctx.lineTo(0, 512);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,32,22,.55)'; ctx.lineWidth = 3;
  for (const [x1, y1, x2, y2] of [[0, 482, 208, 482], [64, 452, 74, 512], [140, 452, 156, 512], [0, 560, 248, 560], [0, 640, 240, 640]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.fillStyle = '#4c3a28'; ctx.fillRect(28, 396, 15, 62);        // mooring post
  ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(35, 394, 10, 0, 7); ctx.fill();
  // creel basket waiting for the catch
  ctx.fillStyle = '#8c6a3c';
  ctx.beginPath(); ctx.moveTo(146, 452); ctx.lineTo(202, 452); ctx.lineTo(194, 414); ctx.lineTo(154, 414);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5c4426'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(150, 424 + i * 10); ctx.lineTo(198, 424 + i * 10); ctx.stroke(); }
  ctx.fillStyle = '#3c2c1a'; ctx.fillRect(152, 406, 44, 9);
}

export function drawPlace(ctx, spot, pal, hour, t) {
  sky(ctx, pal, hour, t);
  cliffs(ctx, pal);
  viaduct(ctx, pal, spot.arches, t);
  sluiceGate(ctx, spot.gate, t);
  water(ctx, pal, spot, t);
  weir(ctx, pal);
}

export function splash(ctx, x, y, power, t) {
  ctx.strokeStyle = 'rgba(244,251,248,.95)'; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * (0.12 + (i / 14) * 0.76);
    const r = power * (0.5 + ((i * 29) % 10) / 14) * (0.8 + 0.2 * Math.sin(t * 9 + i));
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r + power * 0.22);
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  for (const r of [power * 0.7, power * 1.15]) {
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.ellipse(x, y + 3, r, r * 0.22, 0, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
