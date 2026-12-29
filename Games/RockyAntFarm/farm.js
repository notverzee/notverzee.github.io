{
'use strict';
/* ---------- Your files. Swap a path to change a picture; add a path to use your own sound. ---------- */
const PICS = {
  body:  'assets/7.webp',   // worker, mouth closed
  barf:  'assets/6.webp',   // worker, mouth open
  leg:   'assets/1.webp',   // standing leg
  legs:  'assets/2.webp',   // sheet: standing leg and lifted leg
  eye:   'assets/4.webp',
  smile: 'assets/3.webp',
  queen: 'assets/5.webp'
};
const SOUNDS = { barf:'', munch:'', birth:'', pop:'', reborn:'', find:'' }; // e.g. 'assets/barf.mp3'; empty uses the built-in sound

/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id);
const C = 10, INK = '#2b1533', TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function seeded(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mix(a, b, t) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})`; }
function sheet(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

const NAMES = 'Blip Mopsy Tuggle Dabble Fennel Ozzle Pim Quill Rumpus Sprocket Tater Wobbles Yams Zuzu Biscuit Clump Doodad Fidget Gravy Hiccup Jigs Kipper Lumpy Mumble Noodle Oats Pickle Quibble Ramble Scoot Tofu Umber Vim Waddle Crumbs Bobbin Cricket Dumpling Figgy Gizmo Hobnob Inky Jumble Kettle Lentil Mango Nib Olive Pocket Radish Sprig Turnip Truffle Velcro Whisk Yodel Zippy Button Mittens Parsnip'.split(' ');
const LAYERS = [
  { name: 'Toast sand', col: '#e8a35c', hard: 1 }, { name: 'Brick clay', col: '#d1694a', hard: 2 },
  { name: 'Mulberry silt', col: '#a14a70', hard: 3 }, { name: 'Violet marl', col: '#614a94', hard: 4 },
  { name: 'Midnight grit', col: '#2f4a7d', hard: 5 }];
const CUTS = [0, .2, .42, .64, .84];
const SNACKS = {
  toast:  { name: 'Toast',  n: 6,  col: '#e3a04f' },
  berry:  { name: 'Berry',  n: 9,  col: '#e8324f' },
  cookie: { name: 'Cookie', n: 14, col: '#b8743a' },
  drop:   { name: 'Fizz drop', n: 5, col: '#3fc6d8' } };
const FINDS = [['button', 'Coat button'], ['marble', 'Glass marble'], ['shell', 'Spiral shell'], ['key', 'Lost key'], ['gem', 'Pink gem'], ['cog', 'Brass cog'], ['cup', 'Doll teacup'], ['cap', 'Bottle cap']];
const HUES = ['#fff0a8', '#c9f5d6', '#ffd0dc', '#d9d4ff', '#ffd9b0', '#c8ecff'];

/* ---------- World ---------- */
let G = null, snackKind = 'toast', speed = 1, auto = true, soundOn = true, cast = 'mine', sel = null, follow = false;
const S = 2; // soil canvas pixels per unit
let soil, soilX, back;
const at = (x, y) => y * G.cols + x;
const isOpen = (x, y) => x >= 0 && x < G.cols && y >= 0 && y < G.rows && (y < G.surf || G.open[at(x, y)] === 1);
const canWalk = (x, y) => x >= 0 && x < G.cols && y < G.rows && (y === G.surf - 1 || (y >= G.surf && G.open[at(x, y)] === 1));
const cellAt = (x, y) => [clamp(Math.floor(x / C), 0, G.cols - 1), clamp(Math.floor(y / C), 0, G.rows - 1)];
const bandY = (k, x) => k ? G.top + CUTS[k] * (G.H - G.top) + Math.sin(x * .012 + k * 2) * 9 + Math.sin(x * .031 + k) * 4 : G.top + Math.sin(x * .03) * 1.5;
const hardAt = cy => { const f = (cy - G.surf) / (G.rows - G.surf); let k = 0; while (k < 4 && f >= CUTS[k + 1]) k++; return LAYERS[k].hard; };

function build(cols, rows, seed, empty) {
  const r = seeded(seed), surf = Math.max(11, Math.round(rows * .22));
  G = { cols, rows, seed, surf, W: cols * C, H: rows * C, top: surf * C, open: new Uint8Array(cols * rows), openN: 0, carves: [], crew: [], eggs: [], wisps: [], food: [], pantry: [], jobs: [], parts: [], foam: [], brew: 20, line: [], t: 0, feedT: 3, planT: 1, born: 0, reborn: 0, deep: 0, full: false };
  const qx = Math.round(cols * .58), qy = surf + clamp(Math.round(rows * .22), 10, 16);
  G.q = { x: qx * C, y: qy * C, floor: (qy + 5.2) * C, cx: qx, cy: qy, busy: 0, dur: 1, job: null, gulp: 0, steam: 0 };
  const px = qx - 19, py = qy + 6;
  G.pan = { cx: px, cy: py, floor: (py + 3) * C };
  G.rocks = []; G.finds = []; G.pockets = [];
  const clear = (x, y, m) => Math.hypot((x - qx) * .7, y - qy) > 12 + m && Math.hypot(x - px, y - py) > 7 + m && G.rocks.every(k => Math.hypot(k.x - x, k.y - y) > k.r + 3 + m) && G.finds.concat(G.pockets).every(k => Math.hypot(k.x - x, k.y - y) > 6);
  const place = (m, y0) => { for (let i = 0; i < 80; i++) { const x = 5 + r() * (cols - 10), y = surf + 5 + (y0 + r() * (1 - y0)) * (rows - surf - 10); if (clear(x, y, m)) return { x, y }; } return null; };
  for (let i = 0; i < Math.round(cols * rows / 900); i++) { const p = place(3, .1); if (p) G.rocks.push({ ...p, r: 1.6 + r() * 1.7, a: r() * 6, pts: Array.from({ length: 9 }, () => .82 + r() * .3) }); }
  FINDS.forEach(([k], i) => { const p = place(1, i / 12); if (p) G.finds.push({ ...p, k, a: r() - .5, got: false }); });
  for (let i = 0; i < 4; i++) { const p = place(1, .15); if (p) G.pockets.push({ ...p, got: false }); }
  G.tufts = Array.from({ length: Math.round(cols / 7) }, () => ({ x: r() * G.W, h: 9 + r() * 15, k: r() }));
  paintSoil(r);
  if (empty) return;
  const line = (x0, y0, x1, y1, w) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .6); for (let i = 0; i <= n; i++) { const t = i / n; carve(x0 + (x1 - x0) * t + Math.sin(t * 7) * .5 * Math.sin(t * Math.PI), y0 + (y1 - y0) * t, w); } };
  for (let i = -6; i <= 6; i++) carve(qx + i, qy, 5.2);
  for (let i = -3; i <= 3; i++) carve(px + i, py, 3);
  line(qx - 15, surf, qx - 9, qy + 3, 1.6); line(qx - 9, qy + 3.4, px + 2, py + 1, 1.6); line(qx + 9, qy + 3.4, qx + 15, qy + 9, 1.5);
  for (let i = 0; i < 7; i++) { const b = hatch({ name: newName(), hue: i % HUES.length, lives: 1 }, (qx - 7 + i) * C, G.q.floor - 9); b.grow = 1; b.age = rnd(0, 90); }
  for (let i = 0; i < 10; i++) G.pantry.push(pick(['toast', 'berry', 'cookie']));
  dropSnack('cookie', G.W * .3); dropSnack('berry', G.W * .72);
}
function newName() { const used = new Set([...G.crew, ...G.eggs, ...G.line, ...G.wisps].map(c => c.name)); const free = NAMES.filter(n => !used.has(n)); return free.length ? pick(free) : pick(NAMES) + ' ' + (2 + Math.floor(rnd(97))); }

function paintBands(x, r) {
  LAYERS.forEach((l, k) => { x.fillStyle = l.col; x.beginPath(); x.moveTo(0, G.H); for (let i = 0; i <= G.W; i += 6) x.lineTo(i, bandY(k, i)); x.lineTo(G.W, G.H); x.fill(); });
  for (let i = 0; i < G.W * G.H / 420; i++) { const px = r() * G.W, py = G.top + 8 + r() * (G.H - G.top); x.fillStyle = r() < .5 ? 'rgba(255,245,220,.20)' : 'rgba(43,21,51,.16)'; x.beginPath(); x.ellipse(px, py, .8 + r() * 2.6, .7 + r() * 1.5, r() * 3, 0, TAU); x.fill(); }
  for (let k = 1; k < 5; k++) { x.strokeStyle = 'rgba(255,240,210,.32)'; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i <= G.W; i += 6) x.lineTo(i, bandY(k, i)); x.stroke(); }
}
function paintSoil(r) {
  soil = sheet(G.W * S, G.H * S); soilX = soil.getContext('2d'); soilX.scale(S, S); paintBands(soilX, r);
  soilX.fillStyle = '#6fae45'; soilX.beginPath(); soilX.moveTo(0, G.top + 5); for (let i = 0; i <= G.W; i += 5) soilX.lineTo(i, bandY(0, i) - 1); for (let i = G.W; i >= 0; i -= 5) soilX.lineTo(i, G.top + 5 + Math.sin(i * .21) * 2.4); soilX.fill();
  back = sheet(G.W * S, G.H * S); const b = back.getContext('2d'); b.scale(S, S); paintBands(b, r);
  b.fillStyle = 'rgba(36,14,48,.60)'; b.fillRect(0, G.top - 4, G.W, G.H);
  for (const f of G.finds) { b.save(); b.translate(f.x * C, f.y * C); b.rotate(f.a); drawFind(b, f.k); b.restore(); }
}
function bite(x, y, r) {
  soilX.globalCompositeOperation = 'source-atop'; soilX.fillStyle = INK; soilX.beginPath(); soilX.arc(x, y, r + 2.2, 0, TAU); soilX.fill();
  soilX.globalCompositeOperation = 'destination-out'; soilX.beginPath(); soilX.arc(x, y, r, 0, TAU); soilX.fill(); soilX.globalCompositeOperation = 'source-over';
}
function carve(x, y, r, log = true) {
  bite(x * C, y * C, r * C); if (log) G.carves.push([+x.toFixed(2), +y.toFixed(2), +r.toFixed(2)]);
  const R = r - .15;
  for (let cy = Math.max(G.surf, Math.floor(y - r)); cy <= Math.min(G.rows - 2, y + r); cy++) for (let cx = Math.max(1, Math.floor(x - r)); cx <= Math.min(G.cols - 2, x + r); cx++)
    if (Math.hypot(cx + .5 - x, cy + .5 - y) <= R && !G.open[at(cx, cy)]) { G.open[at(cx, cy)] = 1; G.openN++; }
  G.deep = Math.max(G.deep, y - G.surf);
}
const beds = () => Math.min(60, 8 + Math.floor(G.openN / 38));

/* ---------- Finding a way ---------- */
let prev = new Int32Array(0), que = new Int32Array(0);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function footing(px, py) { const [x, y] = cellAt(px, py); if (canWalk(x, y)) return at(x, y); for (let r = 1; r < 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && canWalk(x + dx, y + dy)) return at(x + dx, y + dy); return at(G.q.cx, G.q.cy); }
function route(px, py, goal) {
  const n = G.cols * G.rows, from = footing(px, py); if (prev.length !== n) { prev = new Int32Array(n); que = new Int32Array(n); }
  prev.fill(-1); let a = 0, b = 0; que[b++] = from; prev[from] = from;
  while (a < b) {
    const i = que[a++], x = i % G.cols, y = (i / G.cols) | 0;
    if (goal(x, y)) { const p = []; for (let k = i; k !== from; k = prev[k]) p.push(k); return p.reverse(); }
    for (const [dx, dy] of DIRS) { const u = x + dx, v = y + dy; if (!canWalk(u, v)) continue; if (dx && dy && !(canWalk(u, y) && canWalk(x, v))) continue; const j = at(u, v); if (prev[j] < 0) { prev[j] = i; que[b++] = j; } }
  }
  return null;
}
const nearQueen = (x, y) => Math.abs(x - (G.q.cx - 7)) <= 1 && y >= G.q.cy + 3;
const inPantry = (x, y) => Math.abs(x - G.pan.cx) <= 3 && Math.abs(y - G.pan.cy) <= 2;

/* ---------- Workers ---------- */
function hatch(d, x, y) { const b = { ...d, x, y, th: 0, flip: 1, off: 0, ph: rnd(9), jx: rnd(-2, 2), jy: rnd(-2, 2), age: 0, span: rnd(210, 380), belly: 80, starve: 0, grow: .45, act: 'idle', wait: rnd(.2, 1), next: null, path: null, pi: 0, job: '', carry: null, sup: 0, glow: d.lives > 1 ? 8 : 0 }; G.crew.push(b); return b; }
function goTo(c, goal, next, job) { const p = route(c.x, c.y, goal); if (!p) return false; c.path = p; c.pi = 0; c.act = 'walk'; c.next = next; c.job = job; c.wait = 0; c.face = null; return true; }
function hold(c, act, sec, next) { c.path = null; c.act = act; c.wait = sec; c.next = next || null; }
function think(c) {
  c.job = '';
  if (c.belly < 34) { if (c.carry) return munch(c, c.carry, () => { c.carry = null; }); if (eatOut(c)) return; }
  if (c.carry) return deliver(c);
  const n = G.crew.length, on = j => G.crew.filter(b => b.job === j).length;
  const low = G.brew < 10 || G.pantry.length < 6, room = G.pantry.length < 44 || G.brew < 50;
  const food = room && G.food.some(f => f.n > 0), wantF = Math.ceil(n * (low ? .65 : .42));
  const job = G.jobs.filter(p => p.crew(p) < 3).sort((a, b) => (b.flag ? 1 : 0) - (a.flag ? 1 : 0))[0];
  if (food && on('forage') < wantF && forage(c)) return;
  if (job && c.belly > 45 && on('dig') < Math.max(2, Math.ceil(n * .5))) { c.proj = job; return dig(c, job); }
  if (food && rnd() < .5 && forage(c)) return;
  if (c.belly < 60 && G.pantry.length > 8 && eatOut(c)) return;
  if (rnd() < (night() > .5 ? .7 : .3)) { c.job = 'nap'; return hold(c, 'nap', rnd(4, 9)); }
  const k = pick(G.carves), tx = Math.floor(k[0]), ty = Math.floor(k[1]);
  if (!goTo(c, (x, y) => Math.abs(x - tx) < 2 && Math.abs(y - ty) < 2, () => hold(c, 'idle', rnd(.5, 2)), 'wander')) hold(c, 'idle', 1);
}
function eatOut(c) {
  if (G.pantry.length) { const tx = G.pan.cx + Math.round(rnd(-3, 3)); return goTo(c, (x, y) => inPantry(x, y) && Math.abs(x - tx) <= 1, () => { const k = G.pantry.pop(); if (!k) return think(c); munch(c, k); }, 'eat'); }
  const f = G.food.filter(f => f.n > 0)[0]; if (!f) return false;
  return goTo(c, byFood(f), () => { if (f.n > 0) { f.n--; munch(c, f.k); } else think(c); }, 'eat');
}
function munch(c, k, done) { c.job = 'eat'; sfx('munch', c.x, .5); hold(c, 'munch', 1.1, () => { c.belly = Math.min(100, c.belly + 48); if (k === 'drop') c.sup = 25; if (done) done(); c.belly < 70 && G.pantry.length ? eatOut(c) || think(c) : think(c); }); }
const byFood = f => (x, y) => Math.abs(x + .5 - f.x / C) <= 1.6 && Math.abs(y + .5 - (f.buried ? f.y / C : G.surf - .5)) <= (f.buried ? 1.6 : .6);
function forage(c) {
  const list = G.food.filter(f => f.n > 0 && f.rest && G.crew.filter(b => b.tf === f && b.job === 'forage').length < f.n); if (!list.length) return false;
  const f = list.sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[rnd() < .75 ? 0 : list.length - 1];
  const ok = goTo(c, byFood(f), () => { c.face = [f.x, f.y]; hold(c, 'grab', .5, () => { if (f.n > 0) { f.n--; c.carry = f.k; sfx('munch', c.x, .25); deliver(c); } else think(c); }); }, 'forage');
  if (ok) c.tf = f; return ok;
}
function deliver(c) {
  c.tf = null; const queen = G.brew < 14 || (G.brew < 56 && (G.pantry.length > 14 || rnd() < .5));
  if (queen) return goTo(c, nearQueen, () => { c.face = [G.q.x, c.y]; hold(c, 'grab', .4, () => { G.brew = Math.min(60, G.brew + (c.carry === 'drop' ? 6 : 4)); c.carry = null; G.q.gulp = 1; think(c); }); }, 'haul') || hold(c, 'idle', 1);
  goTo(c, (x, y) => inPantry(x, y) && Math.abs(x - G.pan.cx - c.jx) <= 1.5, () => { if (G.pantry.length < 60) G.pantry.push(c.carry); c.carry = null; hold(c, 'idle', .3); }, 'haul') || hold(c, 'idle', 1);
}
function dig(c, p) {
  if (p.done || c.belly < 26) return think(c);
  c.job = 'dig'; c.proj = p; const s = p.pts[p.i], tx = s.x * C, ty = s.y * C;
  if (Math.hypot(c.x - tx, c.y - ty) > (s.r + 2.7) * C) {
    const reach = s.r + 1.9 + rnd(.3);
    if (!goTo(c, (x, y) => Math.hypot(x + .5 - s.x, y + .5 - s.y) <= reach, () => dig(c, p), 'dig')) { if (++p.fail > 8) p.done = true; hold(c, 'idle', .6); }
    return;
  }
  c.face = [tx, ty];
  hold(c, 'wind', .4, () => { sfx('barf', c.x, .6); hold(c, 'barf', .8, () => {
    c.belly = Math.max(0, c.belly - 3.6); G.barfs = (G.barfs || 0) + 1; if (!p.done) hit(p, c.sup > 0 ? 2 : 1); hold(c, 'idle', rnd(.2, .6), () => dig(c, p)); }); });
}
function hit(p, dmg) {
  const s = p.pts[p.i]; s.hp -= dmg;
  G.foam.push({ x: s.x * C + rnd(-6, 6), y: s.y * C + rnd(-6, 6), r: rnd(6, 10), t: 1 });
  if (s.hp > 0) { const [a, b] = p.i ? [p.pts[p.i - 1].x, p.pts[p.i - 1].y] : [s.x, s.y]; bite((s.x + a) / 2 * C + rnd(-5, 5), (s.y + b) / 2 * C + rnd(-5, 5), rnd(4, 8)); return; }
  carve(s.x, s.y, s.r); for (let i = 0; i < 5; i++) spark(s.x * C, s.y * C, LAYERS[hardAt(s.y) - 1].col, 1.8);
  for (const f of G.finds) if (!f.got && Math.hypot(f.x - s.x, f.y - s.y) < s.r + 1.8) { f.got = true; carve(f.x, f.y, 2); say(`They dug up a ${FINDS.find(k => k[0] === f.k)[1].toLowerCase()}.`); sfx('find', f.x * C, 1); }
  for (const f of G.pockets) if (!f.got && Math.hypot(f.x - s.x, f.y - s.y) < s.r + 1.8) { f.got = true; carve(f.x, f.y, 2); G.food.push({ k: 'drop', n: 8, max: 8, x: f.x * C, y: f.y * C + 6, vy: 0, vx: 0, a: 0, rest: true, buried: true }); say('They broke into a sugar pocket. Free food.'); sfx('find', f.x * C, 1); }
  if (++p.i >= p.pts.length) { p.done = true; if (p.flag) say('Your dig flag is reached.'); else if (p.room) say(`New chamber finished. The farm now has ${beds()} beds.`); }
}
function pop(c, why) {
  if (!G.crew.includes(c)) return; G.crew.splice(G.crew.indexOf(c), 1); sfx('pop', c.x, 1);
  for (let i = 0; i < 14; i++) spark(c.x, c.y - 4, i % 2 ? '#fff' : HUES[c.hue], 2.6);
  if (c.carry) G.pantry.push(c.carry);
  G.wisps.push({ name: c.name, hue: c.hue, lives: c.lives, x: c.x, y: c.y, path: route(c.x, c.y, nearQueen) || [], pi: 0, t: 0 });
  say(`${c.name} ${why}. The queen will remake them.`); if (sel === c) pickOne(null);
}
function step(dt) {
  G.t += dt; G.brew = Math.min(60, G.brew + .1 * dt);
  for (const c of [...G.crew]) {
    c.age += dt; c.grow = Math.min(1, c.grow + dt / 16); c.sup = Math.max(0, c.sup - dt); c.glow = Math.max(0, c.glow - dt); c.belly = Math.max(0, c.belly - (c.act === 'nap' ? .12 : .3) * dt);
    c.starve = c.belly <= 0 ? c.starve + dt : 0;
    if (c.age > c.span) { pop(c, 'popped of old age'); continue; } if (c.starve > 30) { pop(c, 'popped from hunger'); continue; }
    if (c.path) {
      if (c.pi >= c.path.length) { const n = c.next; c.path = null; c.next = null; c.act = 'idle'; n ? n() : think(c); continue; }
      const i = c.path[c.pi], tx = (i % G.cols + .5) * C + c.jx, ty = (((i / G.cols) | 0) + .5) * C + (((i / G.cols) | 0) === G.surf - 1 ? 0 : c.jy), dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), v = (c.carry ? 48 : 58) * (.7 + .3 * c.grow) * dt;
      if (d <= v + 1) { c.x = tx; c.y = ty; c.pi++; } else { c.x += dx / d * v; c.y += dy / d * v; }
      c.ph += dt * 13; if (d > 2) aim(c, Math.atan2(dy, dx), dt);
    } else {
      if (c.face) aim(c, Math.atan2(c.face[1] - c.y, c.face[0] - c.x), dt); else aim(c, Math.cos(c.th) >= 0 ? 0 : Math.PI, dt);
      if (c.act === 'barf' && c.face && G.parts.length < 420 && rnd() < dt * 32) { const a = Math.atan2(c.face[1] - c.y, c.face[0] - c.x) + rnd(-.22, .22), s = rnd(70, 120); G.parts.push({ x: c.x + Math.cos(a) * 11, y: c.y + Math.sin(a) * 11, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 120, r: rnd(1.4, 3.4), t: rnd(.2, .4), col: c.sup > 0 ? '#ffd3f0' : rnd() < .5 ? '#fff' : '#a8f0ea' }); }
      if ((c.wait -= dt) <= 0) { const n = c.next; c.next = null; n ? n() : think(c); }
    }
  }
  for (const w of G.wisps) { w.t += dt; if (w.pi < w.path.length) { const i = w.path[w.pi], dx = (i % G.cols + .5) * C - w.x, dy = (((i / G.cols) | 0) + .5) * C - w.y, d = Math.hypot(dx, dy), v = 75 * dt; if (d <= v + 1) w.pi++; else { w.x += dx / d * v; w.y += dy / d * v; } } else { w.gone = true; G.line.push({ name: w.name, hue: w.hue, lives: w.lives + 1 }); G.q.gulp = 1; } }
  G.wisps = G.wisps.filter(w => !w.gone);
  const q = G.q; q.gulp = Math.max(0, q.gulp - dt * 2.5);
  if (q.busy > 0) {
    q.busy -= dt; if (rnd() < dt * 9 && G.parts.length < 420) G.parts.push({ x: q.x + rnd(-6, 26), y: q.floor - 92, vx: rnd(-8, 8), vy: rnd(-34, -18), g: -8, r: rnd(3, 6), t: rnd(.5, 1), col: 'rgba(255,255,255,.55)' });
    if (q.busy <= 0) { G.eggs.push({ ...q.job, x: q.x + 72, y: q.floor - 24, vx: rnd(4, 20), vy: 0, t: 6 }); sfx(q.job.lives > 1 ? 'reborn' : 'birth', q.x, .8); q.job = null; }
  } else if (G.line.length && G.brew >= 4) { G.brew -= 4; q.job = G.line.shift(); q.busy = q.dur = 3.4; }
  else if (G.crew.length + G.eggs.length + G.line.length + G.wisps.length < beds() && G.brew >= 16) { G.brew -= 12; q.job = { name: newName(), hue: Math.floor(rnd(HUES.length)), lives: 1 }; q.busy = q.dur = 4.6; }
  for (const e of G.eggs) { e.t -= dt; e.vy += 260 * dt; e.y += e.vy * dt; if (e.y > q.floor - 6) { e.y = q.floor - 6; e.vy *= -.35; e.vx *= .97; } e.x = Math.min(e.x + e.vx * dt, q.x + 98); if (e.t <= 0) { const b = hatch({ name: e.name, hue: e.hue, lives: e.lives }, e.x, e.y - 3); b.act = 'idle'; for (let i = 0; i < 8; i++) spark(e.x, e.y, '#fff6df', 2); if (e.lives > 1) { G.reborn++; say(`${e.name} is back for life ${e.lives}.`); } else { G.born++; say(`${e.name} hatched.`); } sfx('birth', e.x, .5); } }
  G.eggs = G.eggs.filter(e => e.t > 0);
  for (const f of G.food) if (!f.rest) { f.vy += 420 * dt; f.y += f.vy * dt; f.x = clamp(f.x + f.vx * dt, 20, G.W - 20); f.a += f.vx * .03 * dt; if (f.y >= G.top) { f.y = G.top; if (f.vy > 90) { f.vy *= -.35; f.vx *= .5; sfx('plop', f.x, .5); } else { f.rest = true; f.a *= .3; } } }
  G.food = G.food.filter(f => f.n > 0 || G.crew.some(b => b.tf === f && b.act === 'grab'));
  if (auto && (G.feedT -= dt) <= 0) { G.feedT = clamp(13 - G.crew.length * .2, 4, 12) * rnd(.8, 1.2); if (G.food.filter(f => !f.buried).length < 7) dropSnack(pick(['toast', 'berry', 'cookie', 'toast', 'berry', 'drop']), G.W * .5, rnd(-1, 1) * G.W * .9); }
  G.jobs = G.jobs.filter(p => !p.done); if ((G.planT -= dt) <= 0) { G.planT = 2.5; plan(); }
  for (const p of G.parts) { p.t -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } G.parts = G.parts.filter(p => p.t > 0);
  for (const f of G.foam) f.t -= dt * .4; G.foam = G.foam.filter(f => f.t > 0);
}
function aim(c, a, dt) { const d = wrap(a - c.th); c.th = Math.abs(d) > 2.1 ? a : wrap(c.th + d * Math.min(1, dt * 11)); const k = Math.cos(c.th); if (k > .15) c.flip = 1; else if (k < -.15) c.flip = -1; }
function spark(x, y, col, r) { if (G.parts.length < 420) G.parts.push({ x, y, vx: rnd(-60, 60), vy: rnd(-80, 10), g: 200, r: rnd(r * .5, r), t: rnd(.3, .7), col }); }
function dropSnack(k, x, vx = 0) { G.food.push({ k, n: SNACKS[k].n, max: SNACKS[k].n, x: clamp(x, 20, G.W - 20), y: 14, vx, vy: 0, a: 0, rest: false }); }
const night = () => { const d = (G.t / 150) % 1; return clamp((Math.abs(d - .75) < .5 ? 1 - Math.abs(d - .75) / .22 : 0) * 1.6, 0, 1); };

/* ---------- Where to dig next ---------- */
const crewOf = p => G.crew.filter(b => b.proj === p && b.job === 'dig').length;
const free = (x, y) => x > 3 && x < G.cols - 3 && y > G.surf + 2 && y < G.rows - 3 && G.rocks.every(k => Math.hypot(k.x - x, k.y - y) > k.r + 2);
function job(pts, more) { for (const p of pts) p.hp = Math.ceil(hardAt(p.y) * (p.r > 2 ? 1.8 : 1)); G.jobs.push({ pts, i: 0, done: false, fail: 0, crew: crewOf, ...more }); }
function room(x, y, pts) { const r = rnd(2.3, 3.1), a = rnd(TAU); if (!free(x, y)) return false; pts.push({ x, y, r }); for (const s of [1, -1, 2, -2]) { const u = x + Math.cos(a) * s * 1.5, v = y + Math.sin(a) * .35 * s * 1.5; if (free(u, v)) pts.push({ x: u, y: v, r }); } return true; }
function plan() {
  if (G.openN > .4 * G.cols * (G.rows - G.surf)) { if (!G.full) { G.full = true; say('The farm is dug right through. Start a new farm for fresh soil.'); } return; }
  if (G.jobs.filter(p => !p.flag).length >= Math.min(5, 1 + Math.floor(G.crew.length / 7))) return;
  for (let k = 0; k < 16; k++) {
    let s = pick(G.carves); for (let i = 0; i < 2; i++) { const o = pick(G.carves); if (o[1] > s[1]) s = o; }
    let [x, y] = s, a = Math.PI / 2 + rnd(-1.4, 1.4); if (y > G.rows * .85) a = rnd() < .5 ? rnd(-.4, .4) : Math.PI + rnd(-.4, .4);
    const pts = [], len = Math.round(rnd(10, 24)); let fresh = 0;
    for (let i = 0; i < len; i++) { a += rnd(-.24, .24); x += Math.cos(a); y += Math.sin(a); if (!free(x, y)) break; const o = isOpen(Math.floor(x), Math.floor(y)); if (o && fresh > 3) break; if (!o) fresh++; pts.push({ x, y, r: rnd(1.42, 1.62) }); }
    const solid = pts.filter(p => !isOpen(Math.floor(p.x), Math.floor(p.y)));
    if (fresh < 7 || fresh < pts.length * .65 || !solid.length) continue;
    const isRoom = rnd() < .5 && room(x, y, solid); return job(solid, { room: isRoom });
  }
}
function flag(ux, uy) {
  const tx = ux / C, ty = uy / C; if (!free(tx, ty)) return say(tx > 3 && tx < G.cols - 3 && ty > G.surf + 2 && ty < G.rows - 3 ? 'That is solid rock. Try beside it.' : 'Too close to the glass. Try further in.');
  if (G.jobs.filter(p => p.flag).length >= 3) return say('Three flags is the limit. Wait for one to be reached.');
  let best = [tx, G.surf - .5], bd = ty - G.surf + .5;
  for (let y = G.surf; y < G.rows; y++) for (let x = 0; x < G.cols; x++) if (G.open[at(x, y)]) { const d = Math.hypot(x + .5 - tx, y + .5 - ty); if (d < bd) { bd = d; best = [x + .5, y + .5]; } }
  const pts = [], n = Math.max(1, Math.ceil(bd));
  for (let i = 1; i <= n; i++) { const t = i / n; let x = best[0] + (tx - best[0]) * t + Math.sin(t * 6) * Math.sin(t * Math.PI) * 1.2, y = best[1] + (ty - best[1]) * t; for (const k of G.rocks) { const d = Math.hypot(x - k.x, y - k.y), m = k.r + 2; if (d < m) { x = k.x + (x - k.x) / (d || 1) * m; y = k.y + (y - k.y) / (d || 1) * m; } } pts.push({ x: clamp(x, 3, G.cols - 3), y: clamp(y, G.surf, G.rows - 3), r: 1.55 }); }
  room(tx, ty, pts); job(pts, { flag: [ux, uy] }); sfx('plop', ux, .6); say('Dig flag planted. The next free diggers will head there.');
}

/* ---------- Drawing: the pictures you supplied, plus original props ---------- */
const pic = {}, small = {};
let ready = 0;
for (const [k, src] of Object.entries(PICS)) { const im = new Image(); im.onload = () => { pic[k] = im; if (++ready === Object.keys(PICS).length) shrink(); }; im.onerror = () => say(`Could not load ${src}, so the farm's own cast is playing.`); im.src = src; }
function crop(im, x, y, w, h, tw) { const s = tw * 10 / w, c = sheet(w * s, h * s), k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(im, x, y, w, h, 0, 0, c.width, c.height); return { c, w: tw, h: tw * h / w }; }
function shrink() { small.leg = crop(pic.leg, 0, 0, 1000, 1696, 5); small.up = crop(pic.legs, 484, 125, 236, 226, 6.6); small.eye = crop(pic.eye, 0, 0, 383, 843, 1.9); small.smile = crop(pic.smile, 0, 0, 1000, 480, 5.6); small.ok = true; }
const put = (x, s, u, v, w = s.w, h = s.h) => x.drawImage(s.c, u, v, w, h);
function dot(x, u, v, r, col, line) { x.beginPath(); x.arc(u, v, r, 0, TAU); x.fillStyle = col; x.fill(); if (line) x.stroke(); }
function worker(x, o) { // faces right, feet at y = 9
  x.lineJoin = x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = 1.5;
  if (cast === 'mine' && small.ok) {
    const w = Math.sin(o.ph);
    for (const [hx, s] of [[-5.5, w], [2.5, -w]]) { x.save(); x.translate(hx, .6); if (o.walk && s > .25) { x.rotate(s * .25); put(x, small.up, -small.up.w, 0); } else { x.rotate(o.walk ? -s * .3 : 0); put(x, small.leg, -.5, 0); } x.restore(); }
    x.save(); const sq = 1 + o.puff * .1; x.translate(0, 2.4 - (o.walk ? Math.abs(w) * .9 : 0)); x.scale(sq, 2 - sq + (o.breathe || 0));
    if (o.mouth) x.drawImage(pic.barf, -13, -15.3, 26, 15.3); else x.drawImage(pic.body, -13, -15.9, 26, 15.9);
    const e = small.eye, eh = o.shut ? .5 : e.h, ex = o.mouth ? 0 : 2.2, ey = o.mouth ? -11.2 : -8.6; put(x, e, ex, ey - eh / 2, e.w, eh); put(x, e, ex + 3.9, ey - eh / 2 + .2, e.w, eh);
    if (!o.mouth) put(x, small.smile, 2.2, -4.9); x.restore(); return;
  }
  const col = HUES[o.hue]; x.lineWidth = 1.7;
  for (const i of [-8, -3, 2, 6]) { const a = o.walk ? Math.sin(o.ph + i) * 2.4 : 0; x.beginPath(); x.moveTo(i, 2); x.lineTo(i + a, 9); x.stroke(); }
  for (const s of [0, 3.5]) { x.beginPath(); x.moveTo(6 + s, -9); x.quadraticCurveTo(7 + s, -16, 11 + s, -15 + Math.sin(o.ph * .5 + s)); x.stroke(); dot(x, 11.5 + s, -15, 1.5, '#ff6b81', 1); }
  x.fillStyle = col; x.beginPath(); x.ellipse(-5, -2, 8.6, 7.4, 0, 0, TAU); x.fill(); x.stroke();
  x.strokeStyle = '#e2382e'; x.lineWidth = 1.6; for (let k = 0; k < Math.min(4, o.lives - 1); k++) { x.beginPath(); x.ellipse(-3.5 - k * 2.6, -2, 1.4, 5.8 - k * .7, 0, 1.7, 4.6); x.stroke(); } x.strokeStyle = INK; x.lineWidth = 1.7;
  dot(x, 6, -3.5, 7, col, 1); dot(x, 7, -.5, 2.2 + o.puff * 3.4, '#ffb3bd', o.puff > .3);
  if (o.shut) { x.beginPath(); x.moveTo(4, -5); x.lineTo(6.4, -5); x.moveTo(8.6, -5); x.lineTo(11, -5); x.stroke(); } else { dot(x, 5.6, -5.4, 1.5, INK); dot(x, 9.8, -5.4, 1.5, INK); }
  if (o.mouth) { x.beginPath(); x.ellipse(11.5, -.8, 2.2, 3.2, 0, 0, TAU); x.fillStyle = '#7b1f3f'; x.fill(); x.stroke(); }
}
function queen(x, t) { // origin: floor, centre
  const q = G.q, on = q.busy > 0, sh = on && !still ? Math.sin(t * 38) * .9 : 0, g = q.gulp, mine = cast === 'mine' && pic.queen;
  x.save(); x.translate(q.x + sh, q.floor); x.strokeStyle = INK; x.lineJoin = x.lineCap = 'round';
  for (const s of [-44, -14, 16, 44]) { x.lineWidth = 7; x.beginPath(); x.moveTo(s * .8, -16); x.quadraticCurveTo(s * 1.15, -13, s * 1.1, -2); x.stroke(); x.lineWidth = 3.4; x.strokeStyle = '#d98a45'; x.stroke(); x.strokeStyle = INK; }
  // egg chute
  x.lineWidth = 13; x.beginPath(); x.moveTo(48, -40); x.quadraticCurveTo(72, -42, 72, -26); x.stroke(); x.lineWidth = 9; x.strokeStyle = '#d98a45'; x.stroke(); x.strokeStyle = INK;
  if (mine) {
    for (const s of [-1, 1]) { x.lineWidth = 3; x.beginPath(); x.moveTo(s * 12 - 20, -86); x.quadraticCurveTo(s * 16 - 20, -100, s * 27 - 20, -97 + (still ? 0 : Math.sin(t * 2 + s) * 1.5)); x.stroke(); x.lineWidth = 1.6; dot(x, s * 27 - 20, -97, 3.4, '#ff6b81', 1); }
    const k = 1 + g * .04; x.scale(1 / k, k); x.drawImage(pic.queen, 94, 12, 476, 343, -56, -90, 112, 80.7); x.scale(k, 1 / k);
  } else {
    const gr = x.createLinearGradient(0, -86, 0, -10); gr.addColorStop(0, '#f8b472'); gr.addColorStop(1, '#b1522d'); x.lineWidth = 3; x.fillStyle = gr; x.beginPath(); x.ellipse(16, -45, 42 + g * 2, 35, 0, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = '#d98a45'; x.beginPath(); x.rect(26, -91, 14, 13); x.fill(); x.stroke();
    x.save(); x.beginPath(); x.arc(20, -45, 21, 0, TAU); x.fillStyle = '#3f1c4d'; x.fill(); x.clip(); x.fillStyle = '#ff7eb0'; const h = 42 * G.brew / 60; x.fillRect(-4, -24 - h, 48, h); for (let i = 0; i < 6; i++) dot(x, 6 + i * 6, -24 - ((t * (on ? 30 : 8) + i * 13) % Math.max(h, 4)), 1.8, '#ffd3e4'); x.restore(); x.lineWidth = 3.5; x.beginPath(); x.arc(20, -45, 21, 0, TAU); x.stroke();
    x.lineWidth = 2.6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(-42 + s * 5, -60); x.quadraticCurveTo(-46 + s * 6, -82, -50 + s * 12, -80); x.stroke(); dot(x, -50 + s * 12, -80, 3, '#ff6b81', 1); }
    dot(x, -42, -42, 19, '#f3a868', 1); dot(x, -49, -46, 2.8, INK); dot(x, -38, -46, 2.8, INK); x.beginPath(); x.ellipse(-46, -35, 4, 1.6 + g * 4, 0, 0, TAU); x.fillStyle = '#7b1f3f'; x.fill();
  }
  x.lineWidth = 2; x.fillStyle = '#ffd23f'; const cx = mine ? -20 : -42, cy = mine ? -86 : -58; x.beginPath(); x.moveTo(cx - 10, cy); x.lineTo(cx - 12, cy - 11); x.lineTo(cx - 5, cy - 6); x.lineTo(cx, cy - 13); x.lineTo(cx + 5, cy - 6); x.lineTo(cx + 12, cy - 11); x.lineTo(cx + 10, cy); x.closePath(); x.fill(); x.stroke();
  // brew tube
  x.lineWidth = 2.4; x.fillStyle = '#3f1c4d'; x.beginPath(); x.roundRect(-76, -62, 11, 54, 5.5); x.fill(); x.save(); x.clip(); x.fillStyle = '#ff7eb0'; const f = 54 * G.brew / 60; x.fillRect(-76, -8 - f, 11, f); x.restore(); x.stroke();
  if (on) { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(58, -58, 28, 6, 3); x.fill(); x.fillStyle = '#e2382e'; x.beginPath(); x.roundRect(58, -58, 28 * (1 - q.busy / q.dur), 6, 3); x.fill(); x.lineWidth = 1.4; x.beginPath(); x.roundRect(58, -58, 28, 6, 3); x.stroke(); }
  x.restore();
}
function snack(x, k, s) { // origin: bottom centre
  x.save(); x.scale(s, s); x.strokeStyle = INK; x.lineWidth = 1.8; x.lineJoin = 'round';
  if (k === 'toast') { x.fillStyle = '#b8692c'; x.beginPath(); x.roundRect(-12, -22, 24, 22, [9, 9, 3, 3]); x.fill(); x.stroke(); x.fillStyle = '#ffdc94'; x.beginPath(); x.roundRect(-8.5, -18.5, 17, 15.5, [6, 6, 2, 2]); x.fill(); x.fillStyle = '#ffee6b'; x.beginPath(); x.rect(-4, -14, 7, 6); x.fill(); }
  else if (k === 'berry') { x.fillStyle = '#e8324f'; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-17, -9, -13, -22, 0, -18); x.bezierCurveTo(13, -22, 17, -9, 0, 0); x.fill(); x.stroke(); x.fillStyle = '#ffd98a'; for (const [u, v] of [[-5, -12], [4, -13], [0, -7], [-3, -4.5], [7, -9]]) x.fillRect(u, v, 1.4, 2); x.fillStyle = '#5fa83c'; x.beginPath(); x.moveTo(-8, -20); x.lineTo(0, -16); x.lineTo(8, -20); x.lineTo(1, -23); x.closePath(); x.fill(); x.stroke(); }
  else if (k === 'cookie') { dot(x, 0, -12, 12, '#d9985a', 1); for (const [u, v] of [[-5, -16], [4, -18], [6, -9], [-3, -7], [0, -13]]) dot(x, u, v, 1.9, '#5a2c1c'); }
  else { x.fillStyle = '#3fc6d8'; x.beginPath(); x.moveTo(0, -23); x.bezierCurveTo(4, -15, 10, -12, 9, -7); x.bezierCurveTo(8, 1, -8, 1, -9, -7); x.bezierCurveTo(-10, -12, -4, -15, 0, -23); x.fill(); x.stroke(); dot(x, -3, -8, 2.2, '#d6fbff'); }
  x.restore();
}
function drawFind(x, k) {
  x.strokeStyle = INK; x.lineWidth = 1.8; x.lineJoin = x.lineCap = 'round';
  if (k === 'button') { dot(x, 0, 0, 12, '#ff8a5c', 1); x.beginPath(); x.arc(0, 0, 8.5, 0, TAU); x.stroke(); for (const [u, v] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) dot(x, u, v, 1.7, INK); }
  else if (k === 'marble') { dot(x, 0, 0, 12, '#8fe3ff', 1); x.strokeStyle = '#e2382e'; x.lineWidth = 4; x.beginPath(); x.moveTo(-7, 6); x.bezierCurveTo(-6, -8, 6, 8, 7, -6); x.stroke(); dot(x, -4, -6, 2.2, '#fff'); }
  else if (k === 'shell') { dot(x, 0, 0, 12, '#ffe0b5', 1); x.beginPath(); for (let a = 0; a < 15; a += .3) x.lineTo(Math.cos(a) * (12 - a * .8), Math.sin(a) * (12 - a * .8)); x.stroke(); }
  else if (k === 'key') { x.lineWidth = 6; x.beginPath(); x.arc(-8, 0, 5, 0, TAU); x.moveTo(-3, 0); x.lineTo(13, 0); x.moveTo(9, 0); x.lineTo(9, 5); x.moveTo(13, 0); x.lineTo(13, 5); x.stroke(); x.strokeStyle = '#ffd23f'; x.lineWidth = 2.8; x.stroke(); }
  else if (k === 'gem') { x.fillStyle = '#ff6fae'; x.beginPath(); x.moveTo(-12, -4); x.lineTo(-6, -11); x.lineTo(6, -11); x.lineTo(12, -4); x.lineTo(0, 12); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-12, -4); x.lineTo(12, -4); x.moveTo(-4, -4); x.lineTo(0, 12); x.lineTo(4, -4); x.stroke(); }
  else if (k === 'cog') { x.fillStyle = '#e8b13f'; x.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, r = i % 4 < 2 ? 12.5 : 9; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); dot(x, 0, 0, 4, '#4a2a4a', 1); }
  else if (k === 'cup') { x.lineWidth = 2.4; x.beginPath(); x.arc(10, -2, 4.5, 0, TAU); x.stroke(); x.lineWidth = 1.8; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-11, -8); x.lineTo(9, -8); x.quadraticCurveTo(9, 9, -1, 9); x.quadraticCurveTo(-11, 9, -11, -8); x.fill(); x.stroke(); dot(x, -1, 0, 2.6, '#4b8be0'); }
  else { x.fillStyle = '#4fae8a'; x.beginPath(); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, r = i % 2 ? 12.6 : 10.8; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); dot(x, 0, 0, 7.5, '#fff6df'); x.fillStyle = '#e2382e'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - 1.57, r = i % 2 ? 2.4 : 5.6; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }
}

/* ---------- View ---------- */
const cv = $('c'), X = cv.getContext('2d'); let vw = 0, vh = 0, dpr = 1;
const cam = { z: 1, x: 0, y: 0 }; let view = { s: 1, ox: 0, oy: 0 };
function size() { const r = $('stage').getBoundingClientRect(); vw = r.width; vh = r.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = vw * dpr; cv.height = vh * dpr; }
function place() {
  const fit = Math.min((vw - 16) / (G.W + 44), (vh - 6) / (G.H + 22 + 40)), s = fit * cam.z;
  const span = (len, a, b, v, c, rest) => { const full = (len + a + b) * s; return full <= v + 1 ? rest(full) : clamp(v / 2 - c * s, v - (len + b) * s, a * s); };
  view = { s, ox: span(G.W, 22, 22, vw, cam.x, f => (vw - f) / 2 + 22 * s), oy: span(G.H, 22, 40, vh, cam.y, f => vh - f + 22 * s) };
}
const toWorld = (px, py) => [(px - view.ox) / view.s, (py - view.oy) / view.s];
const skyPts = Array.from({ length: 26 }, (_, i) => [((i * 73) % 100) / 100, ((i * 37) % 100) / 130, .6 + (i % 3) * .5]);
function draw(t) {
  place(); const x = X, { s, ox, oy } = view; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = '#ffc64a'; x.fillRect(0, 0, vw, vh); x.fillStyle = '#ffd56e'; x.beginPath(); x.moveTo(vw * .1, 0); x.lineTo(vw * .42, 0); x.lineTo(vw * .22, vh); x.lineTo(-vw * .1, vh); x.fill(); x.beginPath(); x.moveTo(vw * .5, 0); x.lineTo(vw * .62, 0); x.lineTo(vw * .42, vh); x.lineTo(vw * .3, vh); x.fill();
  x.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
  const { W, H, top } = G;
  // feet and frame
  x.strokeStyle = INK; x.lineWidth = 4; x.fillStyle = '#a81f28'; for (const u of [W * .12, W * .88]) { x.beginPath(); x.roundRect(u - 46, H + 8, 92, 32, [4, 4, 10, 10]); x.fill(); x.stroke(); }
  x.fillStyle = '#e2382e'; x.beginPath(); x.roundRect(-20, -20, W + 40, H + 40, 20); x.fill(); x.stroke(); x.strokeStyle = '#ff7a66'; x.lineWidth = 3; x.beginPath(); x.roundRect(-14, -14, W + 28, H + 28, 15); x.stroke();
  x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
  // sky
  const n = night(), g = x.createLinearGradient(0, 0, 0, top); g.addColorStop(0, mix('#5cc4e0', '#231a52', n)); g.addColorStop(1, mix('#d5f3e6', '#6b4a8f', n)); x.fillStyle = g; x.fillRect(0, 0, W, top + 6);
  if (n > .1) { x.fillStyle = `rgba(255,246,223,${n})`; for (const [u, v, r] of skyPts) { x.beginPath(); x.arc(u * W, v * top, r, 0, TAU); x.fill(); } }
  const d = (G.t / 150) % 1, sun = (d * 2) % 1; dot(x, W * (.05 + sun * .9), top * (.75 - Math.sin(sun * Math.PI) * .5), 15, d < .5 ? '#ffe066' : '#f1ecff');
  x.fillStyle = mix('#ffffff', '#53468a', n * .9); for (let i = 0; i < 3; i++) { const u = ((i * .37 + G.t * .0016) % 1.2 - .1) * W, v = top * (.2 + i * .14); for (const [a, b, r] of [[-14, 2, 8], [0, -3, 11], [13, 2, 8]]) { x.beginPath(); x.arc(u + a, v + b, r, 0, TAU); x.fill(); } x.fillRect(u - 14, v + 2, 27, 8); }
  for (const [c1, c2, h, f, p] of [['#a5dcc3', '#4b3c7c', .4, .009, 1], ['#7cc79c', '#3b2f69', .22, .014, 3]]) { x.fillStyle = mix(c1, c2, n); x.beginPath(); x.moveTo(0, top + 6); for (let i = 0; i <= W; i += 12) x.lineTo(i, top - top * h * (.6 + .4 * Math.sin(i * f + p))); x.lineTo(W, top + 6); x.fill(); }
  // soil
  x.drawImage(back, 0, (top + 3) * S, W * S, (H - top - 3) * S, 0, top + 3, W, H - top - 3);
  for (const p of G.pockets) if (!p.got) for (let i = 0; i < 5; i++) { x.fillStyle = '#ffe9f2'; x.strokeStyle = INK; x.lineWidth = 1; x.beginPath(); x.rect(p.x * C - 12 + i * 5, p.y * C - 3 + (i % 2) * 5, 5, 5); x.fill(); x.stroke(); }
  x.drawImage(soil, 0, 0, W, H);
  for (const k of G.rocks) { x.beginPath(); k.pts.forEach((p, i) => { const a = k.a + i / 9 * TAU; x.lineTo((k.x + Math.cos(a) * k.r * p) * C, (k.y + Math.sin(a) * k.r * p * .85) * C); }); x.closePath(); x.fillStyle = '#cbbfd4'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); x.strokeStyle = '#f3ecf7'; x.beginPath(); x.arc(k.x * C, k.y * C, k.r * C * .55, 3.5, 4.8); x.stroke(); }
  for (const u of G.tufts) { x.strokeStyle = mix('#4c9438', '#2c4a52', n * .7); x.lineWidth = 2.4; x.lineCap = 'round'; const sw = still ? 0 : Math.sin(t * 1.3 + u.x) * 2; for (const a of [-5, 0, 5]) { x.beginPath(); x.moveTo(u.x, top + 1); x.quadraticCurveTo(u.x + a * .3, top - u.h * .6, u.x + a + sw, top - u.h * (a ? .75 : 1)); x.stroke(); } if (u.k > .7) dot(x, u.x + sw, top - u.h - 1, 3.6, u.k > .85 ? '#ff6b81' : '#fff'); }
  if (auto) { x.fillStyle = '#e2382e'; x.strokeStyle = INK; x.lineWidth = 2.4; x.beginPath(); x.moveTo(W / 2 - 26, -4); x.lineTo(W / 2 + 26, -4); x.lineTo(W / 2 + 15, 14); x.lineTo(W / 2 - 15, 14); x.closePath(); x.fill(); x.stroke(); }
  // pantry pile
  G.pantry.slice(0, 60).forEach((k, i) => { let r = 0, left = i, w = 15; while (left >= w) { left -= w; w -= 2; r++; if (w < 3) w = 3; } dot2(x, G.pan.cx * C + (left - (w - 1) / 2) * 5.6, G.pan.floor - 3 - r * 4.8, SNACKS[k].col); });
  queen(x, t);
  for (const e of G.eggs) { x.save(); x.translate(e.x, e.y); if (!still && e.t < 2) x.rotate(Math.sin(t * 24) * .2); x.beginPath(); x.ellipse(0, 0, 5.6, 7, 0, 0, TAU); x.fillStyle = '#fff6df'; x.fill(); x.strokeStyle = INK; x.lineWidth = 1.7; x.stroke(); dot(x, -1, 1, 1.5, e.lives > 1 ? '#e2382e' : '#8fe3ff'); x.restore(); }
  for (const f of G.food) if (f.n > 0) { x.save(); x.translate(f.x, f.y); x.rotate(f.a); snack(x, f.k, .55 + .75 * f.n / f.max); x.restore(); }
  for (const f of G.foam) { x.globalAlpha = Math.min(1, f.t * 1.4); for (const [a, b, r] of [[0, 0, .6], [.6, .2, .42], [-.55, .25, .4], [.1, -.5, .36]]) dot(x, f.x + a * f.r, f.y + b * f.r, r * f.r, '#d9fbf6'); } x.globalAlpha = 1;
  for (const p of G.jobs) if (p.flag) { const [u, v] = p.flag; x.strokeStyle = INK; x.lineWidth = 2.6; x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(u, v - 24); x.lineTo(u + 17, v - 18); x.lineTo(u, v - 11); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(u, v); x.lineTo(u, v - 25); x.stroke(); }
  for (const c of G.crew) bug(x, c, t);
  for (const w of G.wisps) { const y = w.y + (still ? 0 : Math.sin(w.t * 5) * 3); dot(x, w.x, y, 9, 'rgba(255,255,255,.28)'); x.strokeStyle = INK; x.lineWidth = 1.4; dot(x, w.x, y, 5.6, '#fffbe6', 1); dot(x, w.x - 1.8, y - .6, .9, INK); dot(x, w.x + 1.8, y - .6, .9, INK); }
  for (const p of G.parts) { x.globalAlpha = Math.min(1, p.t * 4); dot(x, p.x, p.y, p.r, p.col); } x.globalAlpha = 1;
  if (n > 0) { x.fillStyle = `rgba(35,20,80,${n * .16})`; x.fillRect(0, 0, W, H); }
  x.fillStyle = 'rgba(255,255,255,.07)'; for (const [a, w] of [[.08, .09], [.2, .03], [.74, .06]]) { x.beginPath(); x.moveTo(W * a + H * .3, 0); x.lineTo(W * (a + w) + H * .3, 0); x.lineTo(W * (a + w) - H * .1, H); x.lineTo(W * a - H * .1, H); x.fill(); }
  x.restore(); x.strokeStyle = INK; x.lineWidth = 4; x.strokeRect(-1, -1, W + 2, H + 2);
  // depth marks on the frame
  x.fillStyle = '#fff'; x.font = '700 10px "Hanken Grotesk",sans-serif'; x.textAlign = 'center'; for (let y = top; y < H - 10; y += 50) { const cm = (y - top) / 50 * 5; x.fillRect(W + 3, y - 1, cm % 10 ? 5 : 9, 2); if (cm % 10 === 0 && cm) x.fillText(cm, W + 10, y + 11); }
}
const dot2 = (x, u, v, col) => { x.strokeStyle = INK; x.lineWidth = 1.2; dot(x, u, v, 3.2, col, 1); };
function bug(x, c, t) {
  const fx = -Math.sin(c.th) * c.flip, fy = Math.cos(c.th) * c.flip; let want = 0;
  for (let d = 2; d <= 18; d += 2) { const [a, b] = cellAt(c.x + fx * d, c.y + fy * d); if (!isOpen(a, b)) { want = d - 9; break; } }
  if (c.y < G.top) want = Math.max(0, G.top - 9 - c.y); c.off += (want - c.off) * .2; const k = .55 + .45 * c.grow;
  if (sel === c) { x.strokeStyle = '#ffd23f'; x.lineWidth = 3; x.beginPath(); x.arc(c.x, c.y, 19, 0, TAU); x.stroke(); }
  if (c.glow > 0) dot(x, c.x, c.y, 17, `rgba(255,246,170,${Math.min(.45, c.glow * .1)})`);
  x.save(); x.translate(c.x + fx * (c.off + 9 * (1 - k)), c.y + fy * (c.off + 9 * (1 - k))); x.rotate(c.th); x.scale(k, c.flip * k);
  const puff = c.act === 'wind' ? 1 - c.wait / .4 : c.act === 'barf' ? .4 + Math.sin(t * 40) * .2 : c.act === 'munch' ? Math.max(0, Math.sin(t * 16)) * .5 : 0;
  worker(x, { ph: c.ph, walk: !!c.path, puff, mouth: c.act === 'barf', shut: c.act === 'nap' || (t * .7 + c.jx * 9) % 4 < .12, hue: c.hue, lives: c.lives, breathe: c.path || still ? 0 : Math.sin(t * 3 + c.jx * 5) * .03 });
  if (c.carry) { x.translate(cast === 'mine' ? -1 : 1, cast === 'mine' ? -12 : -9); snack(x, c.carry, .42); } x.restore();
  if (c.act === 'nap') { x.fillStyle = '#fff'; x.font = '700 9px "Hanken Grotesk",sans-serif'; const z = (t * .6 + c.jx) % 1; x.globalAlpha = 1 - Math.abs(z); x.fillText('z', c.x + 9, c.y - 12 - Math.abs(z) * 9); x.globalAlpha = 1; }
  else if (c.belly < 18) { x.strokeStyle = INK; x.lineWidth = 1.4; dot(x, c.x + 12, c.y - 20, 8, '#fff', 1); x.save(); x.translate(c.x + 12, c.y - 15); snack(x, 'toast', .42); x.restore(); }
}

/* ---------- Sound: made in the browser unless SOUNDS names a file ---------- */
let A = null, out = null, hiss = null; const last = {}, tape = {};
function wake() { if (A) { if (A.state === 'suspended') A.resume(); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K(); out = A.createGain(); out.gain.value = .5; out.connect(A.destination); hiss = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; for (const [k, s] of Object.entries(SOUNDS)) if (s) tape[k] = s; }
function sfx(k, wx = 0, vol = 1) {
  if (!A || !soundOn || A.state !== 'running') return; const now = A.currentTime, gap = { barf: .16, munch: .12, plop: .08 }[k] || .05; if (now - (last[k] || 0) < gap) return; last[k] = now;
  if (tape[k]) { const a = new Audio(tape[k]); a.volume = clamp(vol * .7, 0, 1); a.play().catch(() => {}); return; }
  const pan = A.createStereoPanner(); pan.pan.value = clamp(wx / G.W * 1.6 - .8, -.8, .8); pan.connect(out);
  const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const tone = (type, f0, f1, t, d, v) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, now + t); o.frequency.exponentialRampToValueAtTime(f1, now + t + d); env(g, now + t, .01, d, v); o.connect(g).connect(pan); o.start(now + t); o.stop(now + t + d + .05); return o; };
  const noise = (f0, f1, q, t, d, v) => { const n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); n.buffer = hiss; n.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, now + t); f.frequency.exponentialRampToValueAtTime(f1, now + t + d); env(g, now + t, .02, d, v); n.connect(f).connect(g).connect(pan); n.start(now + t, Math.random() * .5); n.stop(now + t + d + .05); };
  if (k === 'barf') { const p = rnd(.85, 1.25); const o = tone('sawtooth', 190 * p, 75 * p, 0, .5, .09), l = A.createOscillator(), m = A.createGain(); l.frequency.value = 23; m.gain.value = 45; l.connect(m).connect(o.frequency); l.start(now); l.stop(now + .6); noise(1100 * p, 320, 2.5, .03, .55, .28); noise(5200, 3000, 1, .3, .5, .05); }
  else if (k === 'munch') for (let i = 0; i < 3; i++) noise(rnd(1400, 2200), 600, 2, i * .13, .06, .22);
  else if (k === 'pop') { tone('sine', 420, 1500, 0, .09, .35); noise(2400, 900, 1, 0, .08, .2); tone('sine', 900, 500, .14, .5, .06); }
  else if (k === 'birth') [523, 659, 880].forEach((f, i) => tone('triangle', f, f * 1.01, i * .08, .25, .16));
  else if (k === 'reborn') { noise(3000, 6000, 1, 0, .5, .08); [392, 523, 659, 1046].forEach((f, i) => tone('triangle', f, f * 1.01, .1 + i * .09, .32, .16)); }
  else if (k === 'find') [659, 784, 988, 1318, 1568].forEach((f, i) => tone('square', f, f, i * .07, .16, .045));
  else if (k === 'plop') tone('sine', 260, 120, 0, .12, .25);
}

/* ---------- Controls ---------- */
let newsT = 9; function say(m) { $('news').textContent = m; $('news').style.opacity = 1; newsT = 5; }
const DO = { forage: 'Heading out for food', haul: 'Carrying food home', dig: 'Barfing a tunnel open', eat: 'Eating', nap: 'Napping', wander: 'Having a look around', '': 'Deciding what to do' };
function pickOne(c) { sel = c; if (!c || c === 'queen') setFollow(false); $('card').hidden = !c; panel(); }
function setFollow(v) { follow = v; $('cFollow').setAttribute('aria-pressed', v); if (v) cam.z = Math.max(cam.z, 2.6); }
function panel() {
  $('sPop').textContent = `${G.crew.length} of ${beds()} beds`; $('sPan').textContent = G.pantry.length; $('sBrew').textContent = Math.floor(G.brew); $('sDeep').textContent = Math.round(G.deep) + ' cm'; $('sRe').textContent = G.reborn;
  if (!sel) return; const qn = sel === 'queen'; $('cBtns').hidden = qn; $('cBtns').style.display = qn ? 'none' : '';
  $('cL1').textContent = qn ? 'Brew' : 'Belly'; $('cL2').textContent = qn ? 'Making' : 'Age';
  if (qn) { const q = G.q; $('cName').textContent = 'The queen'; $('cDo').textContent = q.job ? (q.job.lives > 1 ? `Remaking ${q.job.name} for life ${q.job.lives}` : `Making a new worker called ${q.job.name}`) : G.line.length ? 'Waiting for food to remake a worker' : G.crew.length >= beds() ? 'Every bed is taken, so she is resting' : 'Saving up brew'; $('cBelly').style.width = G.brew / .6 + '%'; $('cAge').style.width = q.job ? 100 * (1 - q.busy / q.dur) + '%' : 0; }
  else { $('cName').textContent = sel.name; $('cDo').textContent = `${DO[sel.job]}. Life ${sel.lives}.`; $('cBelly').style.width = sel.belly + '%'; $('cAge').style.width = Math.min(100, sel.age / sel.span * 100) + '%'; }
}
function tap(px, py) {
  const [x, y] = toWorld(px, py); if (x < 0 || y < 0 || x > G.W || y > G.H) return pickOne(null);
  const reach = Math.max(15, 20 / view.s); let b = null, bd = reach; for (const c of G.crew) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; b = c; } } if (b) return pickOne(b);
  if (Math.abs(x - G.q.x) < 80 && y < G.q.floor && y > G.q.floor - 100) return pickOne('queen');
  if (y < G.top) { dropSnack(snackKind, x); G.food[G.food.length - 1].y = Math.max(10, y); return; }
  const [cx, cy] = cellAt(x, y); if (!isOpen(cx, cy)) flag(x, y); else pickOne(null);
}
function zoomAt(f, px = vw / 2, py = vh / 2) { const [wx, wy] = toWorld(px, py), z = clamp(cam.z * f, 1, 5), s = view.s * z / cam.z; cam.z = z; cam.x = wx - (px - vw / 2) / s; cam.y = wy - (py - vh / 2) / s; }
const ptr = new Map(); let moved = 0, gap = 0;
cv.addEventListener('pointerdown', e => { wake(); cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.offsetX, e.offsetY]); if (ptr.size === 1) moved = 0; gap = 0; });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.offsetX - p[0], dy = e.offsetY - p[1]; moved += Math.hypot(dx, dy); ptr.set(e.pointerId, [e.offsetX, e.offsetY]); if (ptr.size === 1) { if (moved > 6 && cam.z > 1) { setFollow(false); const [a, b] = toWorld(vw / 2, vh / 2); cam.x = a - dx / view.s; cam.y = b - dy / view.s; } } else { moved = 99; const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoomAt(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; } });
const lift = e => { if (ptr.delete(e.pointerId) && e.type === 'pointerup' && moved <= 6 && !ptr.size) tap(e.offsetX, e.offsetY); gap = 0; };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY); }, { passive: false });
cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]; if (d) { e.preventDefault(); const [a, b] = toWorld(vw / 2, vh / 2); cam.x = a + d[0]; cam.y = b + d[1]; } else if (e.key === '+' || e.key === '=') zoomAt(1.3); else if (e.key === '-') zoomAt(1 / 1.3); });
document.addEventListener('click', wake);
$('zIn').onclick = () => zoomAt(1.5); $('zOut').onclick = () => { setFollow(false); zoomAt(1 / 1.5); };
$('cX').onclick = () => pickOne(null); $('cFollow').onclick = () => setFollow(!follow);
$('cFeed').onclick = () => { if (sel && sel !== 'queen') { sel.belly = 100; sfx('munch', sel.x, .6); panel(); } }; $('cPop').onclick = () => { if (sel && sel !== 'queen') pop(sel, 'was popped'); };
$('meet').onclick = () => { if (G.crew.length) { pickOne(pick(G.crew)); setFollow(true); } };
$('snacks').innerHTML = Object.entries(SNACKS).map(([k, s]) => `<button class="snack" data-k="${k}" aria-label="Drop ${s.name}"><canvas width="72" height="72"></canvas><span>${s.name}</span></button>`).join('');
for (const b of $('snacks').children) { const x = b.firstChild.getContext('2d'); x.translate(36, 62); snack(x, b.dataset.k, 2.2); b.onclick = () => { snackKind = b.dataset.k; dropSnack(snackKind, rnd(G.W * .1, G.W * .9)); marks(); }; }
for (const b of $('speed').children) b.onclick = () => { speed = +b.dataset.s; marks(); };
$('auto').onclick = () => { auto = !auto; marks(); }; $('snd').onclick = () => { soundOn = !soundOn; marks(); };
function marks() { for (const b of $('snacks').children) b.setAttribute('aria-pressed', b.dataset.k === snackKind); for (const b of $('speed').children) b.setAttribute('aria-pressed', +b.dataset.s === speed); $('auto').setAttribute('aria-pressed', auto); $('snd').setAttribute('aria-pressed', soundOn); $('castMine').setAttribute('aria-pressed', cast === 'mine'); $('castOwn').setAttribute('aria-pressed', cast !== 'mine'); }
let sure = 0; $('fresh').onclick = () => { if (Date.now() - sure > 3500) { sure = Date.now(); $('fresh').textContent = 'Tap again to restart'; setTimeout(() => { $('fresh').textContent = 'New farm'; }, 3500); return; } sure = 0; $('fresh').textContent = 'New farm'; pickOne(null); fresh(); say('Fresh soil, new colony.'); save(); };
$('castMine').onclick = () => { cast = 'mine'; marks(); }; $('castOwn').onclick = () => { cast = 'own'; marks(); };
$('bookBtn').onclick = () => { $('finds').innerHTML = G.finds.map(f => `<div><canvas width="128" height="128"></canvas>${f.got ? FINDS.find(k => k[0] === f.k)[1] : 'Still buried'}</div>`).join(''); [...$('finds').children].forEach((d, i) => { const x = d.firstChild.getContext('2d'); x.translate(64, 64); x.scale(3.6, 3.6); if (G.finds[i].got) drawFind(x, G.finds[i].k); else { x.globalAlpha = .25; dot(x, 0, 0, 11, INK); } }); $('book').showModal(); };
$('bookX').onclick = () => $('book').close();

/* ---------- Saving and running ---------- */
const KEY = 'fizzfarm1';
function save() { try { const { cols, rows, seed, carves, pantry, brew, t, born, reborn, barfs } = G; const who = c => ({ name: c.name, hue: c.hue, lives: c.lives }); localStorage.setItem(KEY, JSON.stringify({ cols, rows, seed, carves, pantry, brew, t, born, reborn, barfs, auto, soundOn, cast, crew: G.crew.map(c => ({ ...who(c), x: c.x, y: c.y, age: c.age, span: c.span, belly: c.belly })), line: [...G.line, ...G.eggs.map(who), ...(G.q.job ? [G.q.job] : []), ...G.wisps.map(w => ({ ...who(w), lives: w.lives + 1 }))], food: G.food.map(({ k, n, max, x, y, buried }) => ({ k, n, max, x, y, buried })), got: G.finds.map(f => f.got), pk: G.pockets.map(f => f.got) })); } catch (e) {} }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)); if (!d || !d.carves || !d.crew) return false; build(d.cols, d.rows, d.seed, true); for (const c of d.carves) carve(...c);
    Object.assign(G, { pantry: d.pantry, brew: d.brew, t: d.t, born: d.born, reborn: d.reborn, barfs: d.barfs || 0, line: d.line }); G.finds.forEach((f, i) => { f.got = !!d.got[i]; }); G.pockets.forEach((f, i) => { f.got = !!d.pk[i]; });
    for (const c of d.crew) Object.assign(hatch({ name: c.name, hue: c.hue, lives: c.lives }, c.x, c.y), { age: c.age, span: c.span, belly: c.belly, grow: 1, glow: 0 });
    G.food = d.food.map(f => ({ ...f, vx: 0, vy: 0, a: 0, rest: !!f.buried })); auto = d.auto; soundOn = d.soundOn; cast = d.cast; return true;
  } catch (e) { return false; }
}
function fresh() { const px = clamp(Math.sqrt(vw * vh) / 90, 8, 14); cam.z = 1; build(clamp(Math.round((vw - 40) / px), 48, 150), clamp(Math.round((vh - 40) / px) - 6, 44, 110), Math.floor(Math.random() * 1e9)); }
let then = 0, slow = 0, saveT = 0;
function frame(ms) {
  requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - then || 0); then = t;
  let left = $('book').open ? 0 : dt * speed; while (left > 0) { const k = Math.min(left, 1 / 30); step(k); left -= k; }
  if (follow && sel && sel !== 'queen') { cam.x += (sel.x - cam.x) * .1; cam.y += (sel.y - cam.y) * .1; }
  if ((newsT -= dt) < 0) $('news').style.opacity = 0; if ((slow -= dt) < 0) { slow = .25; panel(); } if ((saveT += dt) > 10) { saveT = 0; save(); }
  draw(t);
}
size(); if (!load()) fresh(); marks();
const ro = new ResizeObserver(size); ro.observe($('stage')); addEventListener('pagehide', save);
window.farm = { get G() { return G; }, step, look(c) { pickOne(c); setFollow(true); cam.z = 4.5; cam.x = c.x; cam.y = c.y; }, speed(v) { speed = v; marks(); }, run(sec) { for (let i = 0; i < sec * 30; i++) step(1 / 30); return stats(); } };
function stats() { return { t: Math.round(G.t), pop: G.crew.length, beds: beds(), pantry: G.pantry.length, brew: Math.round(G.brew), food: G.food.length, open: G.openN, deep: Math.round(G.deep), rows: G.rows - G.surf, born: G.born, reborn: G.reborn, waiting: G.line.length, finds: G.finds.filter(f => f.got).length + '/' + G.finds.length, jobs: G.jobs.length, hungry: G.crew.filter(c => c.belly < 10).length, doing: G.crew.reduce((o, c) => (o[c.job || 'idle'] = (o[c.job || 'idle'] || 0) + 1, o), {}) }; }
requestAnimationFrame(frame);
}
