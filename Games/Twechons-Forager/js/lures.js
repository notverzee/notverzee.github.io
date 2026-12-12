// Twechon's Forager — lures: set one down and its smell pulls animals, bugs or enemies in from nearby.
// Feed Lure (animals), Sweet Lure (bugs), Stink Lure (enemies). Each lasts a few minutes, then it's used up.

const LURES = {
  lureFeed: { kind: 'animal', col: '#ffd23f', label: 'animals' },
  lureSweet: { kind: 'bug', col: '#ff9ad8', label: 'bugs' },
  lureStink: { kind: 'monster', col: '#9eff8f', label: 'enemies' },
};
const LURE_R = 8 * 16, LURE_LIFE = 150, LURE_MAX = 6; // reach in pixels (8 tiles), seconds it lasts, how many at once

// the nearest working lure of a kind within reach of a point
function lureNear(kind, x, y) {
  if (!G.lures || !G.lures.length) return null;
  let best = null, bd = LURE_R;
  for (const l of G.lures) { if (LURES[l.id].kind !== kind) continue; const d = Math.hypot(l.x - x, l.y - y); if (d < bd) { bd = d; best = l; } }
  return best;
}
function placeLure(id) {
  G.lures = G.lures || [];
  if (G.dg) { toast('The smell would never get out of a dungeon.'); Snd.err(); return; }
  if (G.lures.length >= LURE_MAX) { toast(`You can only have ${LURE_MAX} lures out at once.`); Snd.err(); return; }
  let x = G.p.x + (G.dir || 1) * 12, y = G.p.y;
  if (heldAt && Math.hypot(heldAt.x - G.p.x, heldAt.y - G.p.y) < 40) { x = heldAt.x; y = heldAt.y; }
  if (!owned(Math.floor(x / T), Math.floor(y / T))) { toast('Set it down on your own land.'); Snd.err(); return; }
  take(id, 1); G.lures.push({ id, x, y, t: LURE_LIFE, born: time });
  ring(x, y - 4, LURES[id].col, 30); Snd.pop();
  toast(`Lure set. It draws in ${LURES[id].label} within 8 tiles for the next few minutes.`); save();
}
function lureTick(dt) {
  if (!G.lures || !G.lures.length) return;
  for (let i = G.lures.length - 1; i >= 0; i--) {
    const l = G.lures[i]; l.t -= dt;
    if (l.t <= 0) { for (let k = 0; k < 6; k++) puff(l.x, l.y - 4, '#b9a9d4', 20, .4, 1); G.lures.splice(i, 1); continue; }
    if (Math.random() < dt * 3) parts.push({ x: l.x + rand(-3, 3), y: l.y - 6, vx: rand(-4, 4), vy: -10, t: 0, life: 1.4, col: LURES[l.id].col, size: 1, g: -2 }); // the smell, rising
  }
}
// animals and bugs head for their lure (called from their own movement code)
function lurePullCritter(c) {
  const l = !G.dg && lureNear('animal', c.x, c.y); if (!l || c.scared > 0) return false;
  const dx = l.x - c.x, dy = l.y - c.y, d = Math.hypot(dx, dy);
  if (d < 14) { c.wx = 0; c.wy = 0; c.wander = .6; return true; } // there: stand and sniff
  c.wx = dx / d; c.wy = dy / d * .8; c.dir = Math.sign(dx) || c.dir; c.wander = .5; return true;
}
function lurePullBug(g) {
  const l = !G.dg && lureNear('bug', g.x, g.y); if (!l) return;
  const dx = l.x - g.x, dy = l.y - g.y, d = Math.hypot(dx, dy) || 1, k = d > 18 ? 26 : -8; // fly in, then circle it
  g.vx += dx / d * k + (-dy / d) * 10; g.vy += dy / d * k * .8 + (dx / d) * 8;
}
function drawLures() {
  if (!G.lures || G.dg) return;
  for (const l of G.lures) {
    const sp = Art.spr['i_' + l.id]; if (!sp) continue;
    const pop = time < (l.born || 0) ? 1 : Math.min(1, (time - (l.born || 0)) / .3), a = l.t < 10 ? .4 + .6 * (Math.floor(l.t * 4) % 2) : 1; // blinks when it's nearly used up
    ctx.globalAlpha = a; ctx.drawImage(sp, Math.round(l.x - 7), Math.round(l.y - 12 * pop - 2), 14, 14 * pop); ctx.globalAlpha = 1;
  }
}
