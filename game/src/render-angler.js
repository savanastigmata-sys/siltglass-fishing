// render-angler.js — the fisher, the rod, and the line between them and the fish.
// One job: draw the angler on the weir in the pose the moment demands (aiming,
// casting, striking, leaning into a fight), bend the rod by tension, and run
// the line — slack curve, tight straight, or singing diagonal to a leaping fish.

import { WEIR, WATER_Y } from './render-water.js';

export const HAND = { x: WEIR.x + 26, y: WEIR.y - 96 };

export function rodTip(aimAngle, bend) {
  const len = 236;
  const a = aimAngle + bend * 0.55;              // tension pulls the tip down-water
  return { x: HAND.x + Math.cos(a) * len, y: HAND.y + Math.sin(a) * len, angle: a, len };
}

export function drawAngler(ctx, pose, aimAngle, bend, t) {
  const { x, y } = WEIR;                          // feet on the weir slabs
  const lean = pose === 'fight' ? 0.16 + bend * 0.2 : pose === 'cast' ? -0.12 : 0.04;
  const hip = { x: x + Math.sin(lean) * 52, y: y - 58 };
  const shoulder = { x: hip.x + Math.sin(lean) * 44, y: hip.y - 52 };
  ctx.lineCap = 'round';

  // legs in waders, braced
  ctx.strokeStyle = '#33463c'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(x - 16, y - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(x + 34, y - 2); ctx.stroke();
  ctx.fillStyle = '#22332b';
  ctx.fillRect(x - 30, y - 8, 30, 9); ctx.fillRect(x + 22, y - 7, 32, 9);   // boots

  // oilskin coat, amber against the green
  ctx.fillStyle = '#d9822e';
  ctx.beginPath();
  ctx.moveTo(shoulder.x - 21, shoulder.y - 8);
  ctx.lineTo(shoulder.x + 23, shoulder.y - 4);
  ctx.lineTo(hip.x + 27, hip.y + 30);
  ctx.lineTo(hip.x - 25, hip.y + 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#a85c1c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(shoulder.x + 2, shoulder.y); ctx.lineTo(hip.x + 2, hip.y + 28); ctx.stroke();
  ctx.fillStyle = '#f2c48d'; ctx.fillRect(hip.x - 24, hip.y + 16, 50, 8);    // belt

  // head, sou'wester hat, beard
  const head = { x: shoulder.x + 4, y: shoulder.y - 26 };
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(head.x, head.y, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.beginPath(); ctx.arc(head.x + 6, head.y + 9, 12, 0.1, Math.PI * 0.95); ctx.fill();
  ctx.fillStyle = '#c8502e';
  ctx.beginPath(); ctx.ellipse(head.x, head.y - 12, 27, 8, -0.12, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(head.x - 2, head.y - 14, 16, Math.PI, 0); ctx.fill();

  // arms to the rod grip; the far arm works the reel in a fight
  const grip = { x: HAND.x, y: HAND.y };
  ctx.strokeStyle = '#c26a24'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(shoulder.x + 8, shoulder.y + 6); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  const reelHand = pose === 'fight'
    ? { x: grip.x - 8 + Math.cos(t * 11) * 11, y: grip.y + 20 + Math.sin(t * 11) * 11 }
    : { x: grip.x - 20, y: grip.y + 24 };
  ctx.beginPath(); ctx.moveTo(shoulder.x + 2, shoulder.y + 12); ctx.lineTo(reelHand.x, reelHand.y); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 8, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(reelHand.x, reelHand.y, 7.5, 0, 7); ctx.fill();

  // the rod itself, bending through three segments toward the tip
  const tip = rodTip(aimAngle, bend);
  const mid1 = { x: grip.x + Math.cos(aimAngle) * 92, y: grip.y + Math.sin(aimAngle) * 92 };
  const mid2 = { x: (mid1.x + tip.x) / 2 + Math.cos(aimAngle + 1.2) * bend * 26,
                 y: (mid1.y + tip.y) / 2 + Math.sin(aimAngle + 1.2) * bend * 26 };
  ctx.strokeStyle = '#4c3421'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(grip.x - Math.cos(aimAngle) * 34, grip.y - Math.sin(aimAngle) * 34);
  ctx.lineTo(mid1.x, mid1.y); ctx.stroke();
  ctx.lineWidth = 4.6;
  ctx.beginPath(); ctx.moveTo(mid1.x, mid1.y); ctx.quadraticCurveTo(mid2.x, mid2.y, tip.x, tip.y); ctx.stroke();
  // reel drum
  ctx.fillStyle = '#22332b';
  ctx.beginPath(); ctx.arc(grip.x - 6, grip.y + 17, 13, 0, 7); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(grip.x - 6, grip.y + 17, 8.5, 0, 7); ctx.stroke();
  return tip;
}

// The line from rod tip to its far end. Slack sags; tension straightens it
// and, at the red end, it shivers.
export function drawLine(ctx, tip, end, tension, t) {
  const sag = (1 - Math.min(1, tension)) * 74;
  const mx = (tip.x + end.x) / 2, my = Math.max(tip.y, end.y) + sag - 16;
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    if (tension > 0.55) {
      const shiver = tension > 0.85 ? Math.sin(t * 46) * 2.4 : 0;
      ctx.lineTo(mx + shiver, (tip.y + end.y) / 2 + sag * 0.25);
      ctx.lineTo(end.x, end.y);
    } else {
      ctx.quadraticCurveTo(mx, my, end.x, end.y);
    }
  };
  ctx.strokeStyle = 'rgba(18,34,30,.75)';
  ctx.lineWidth = tension > 0.5 ? 5 : 4.2;
  trace(); ctx.stroke();
  ctx.strokeStyle = tension > 0.82 ? '#ffe9ad' : 'rgba(253,246,223,.95)';
  ctx.lineWidth = tension > 0.5 ? 2.8 : 2.1;
  trace(); ctx.stroke();
  // guide rings along the rod catch the light
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.arc(tip.x, tip.y, 3.6, 0, 7); ctx.fill();
}

export function drawBobber(ctx, x, y, dip, t) {
  const bob = Math.sin(t * 2.6 + x * 0.02) * 2.4 + dip * 15;
  ctx.strokeStyle = 'rgba(244,251,248,.8)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(x, WATER_Y + 4, 17 + dip * 13, 4.6, 0, 0, 7); ctx.stroke();
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(dip * 0.5);
  ctx.fillStyle = '#fdf6df';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
  ctx.fillRect(-1.8, -26, 3.6, 18);
  ctx.fillStyle = '#ffc95e';
  ctx.beginPath(); ctx.arc(0, -29, 5, 0, 7); ctx.fill();
  ctx.restore();
  return { x, y: y + bob - 26 };
}
