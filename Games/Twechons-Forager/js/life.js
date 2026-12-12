// Twechon's Forager — round 12: bugs and jars, hunting, beds, storage, and the Landfill Drill.

let heldAt = null; // where the player tapped while holding an item (null for the action key)

// ---------------- bugs ----------------
// Butterflies flutter by day over grass, jungle and candy lands; wasps buzz over grass, desert, jungle and volcano
// lands by day (and sting if you hang around); beetles crawl about anywhere, day or night. Fireflies come out at night.
const bugs = [];
let bugClock = 0;
const BUG_LANDS = { butterfly: ['grass', 'jungle', 'candy', 'winter'], wasp: ['grass', 'desert', 'jungle', 'volcano'], beetle: ['grass', 'desert', 'gloom', 'jungle', 'winter', 'volcano', 'space', 'void', 'candy'] };
const BUG_NAME = { butterfly: 'butterfly', wasp: 'wasp', beetle: 'beetle', firefly: 'firefly' };
const BUG_JAR = { butterfly: 'jarButterfly', wasp: 'jarWasp', beetle: 'jarBeetle', firefly: 'jarFirefly' };
function bugTick(dt) {
  if (G.dg) { bugs.length = 0; return; }
  const vw = W / SC, vh = H / SC;
  if ((bugClock -= dt) <= 0) {
    bugClock = rand(1.2, 2.6);
    if (bugs.length < 7) {
      const x = cam.x + rand(10, vw - 10), y = cam.y + rand(10, vh - 10), tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (owned(tx, ty) && Math.hypot(x - G.p.x, y - G.p.y) > 60) {
        const b = landOfTile(tx, ty).b, day = !isNight();
        const kinds = Object.keys(BUG_LANDS).filter(k => BUG_LANDS[k].includes(b) && (k === 'beetle' || (day && !raining())));
        if (kinds.length) {
          let k = kinds[irand(0, kinds.length - 1)];
          if (k === 'wasp' && (Math.random() < .6 || bugs.filter(g => g.k === 'wasp').length >= 2)) k = kinds.find(j => j !== 'wasp') || null; // wasps are rarer, and never more than 2 about
          if (k)
          bugs.push({ k, x, y, h: k === 'beetle' ? 0 : rand(10, 18), vx: 0, vy: 0, t: 0, ph: Math.random() * 6, col: ['pink', 'blue', 'gold'][irand(0, 2)], dir: 1, fade: 0, sting: 0 });
        }
      }
    }
  }
  for (let i = bugs.length - 1; i >= 0; i--) {
    const g = bugs[i]; g.t += dt;
    const dx = g.x - G.p.x, dy = g.y - G.p.y, d = Math.hypot(dx, dy);
    // leave when off screen for a while, at night (except beetles) or when it rains
    const gone = g.x < cam.x - 60 || g.x > cam.x + vw + 60 || g.y < cam.y - 60 || g.y > cam.y + vh + 60;
    if (gone || (g.k !== 'beetle' && (isNight() || raining()))) { g.fade -= dt * 1.5; if (g.fade <= 0 || gone) { bugs.splice(i, 1); continue; } }
    else g.fade = Math.min(1, g.fade + dt * 1.5);
    let sp = 0;
    if (g.k === 'butterfly') {
      sp = 16; g.vx = Math.cos(g.t * .7 + g.ph) * sp; g.vy = Math.sin(g.t * 1.1 + g.ph * 2) * sp * .7;
      if (d < 26) { g.vx += dx / d * 26; g.vy += dy / d * 18; } // drifts away from you
      g.h = 12 + Math.sin(g.t * 5 + g.ph) * 3;
    } else if (g.k === 'wasp') {
      sp = 30; g.vx = Math.cos(g.t * 2.3 + g.ph) * sp; g.vy = Math.sin(g.t * 3.1 + g.ph) * sp * .8;
      const veil = G.arts.includes('beeVeil'); // the Beekeeper's Veil artifact: they keep their distance and never sting
      if (g.leave) { g.vx = dx / d * 50; g.vy = dy / d * 40; g.fade -= dt * 2.5; if (g.fade <= 0) { bugs.splice(i, 1); continue; } } // stung once, now heading off
      else if (d < 34 && !G.dead && !veil) { g.vx -= dx / d * 22; g.vy -= dy / d * 18; } // curious about you
      if (d < 30 && veil) { g.vx += dx / d * 20; g.vy += dy / d * 16; }
      g.sting -= dt;
      if (!veil && !g.leave && d < 9 && g.sting <= 0 && G.iT <= 0 && !G.dead) { g.sting = 8; g.leave = 1; hurtPlayer(1, g.x, g.y); float('Ow!', G.p.x, G.p.y - 40, '#ffd23f'); g.vx = dx / d * 120; g.vy = dy / d * 120; }
      g.h = 12 + Math.sin(g.t * 9 + g.ph) * 2;
    } else {
      sp = 8; if (Math.random() < dt * .6) g.ph = Math.random() * 6; g.vx = Math.cos(g.ph) * sp; g.vy = Math.sin(g.ph) * sp * .6;
      if (d < 18) { g.vx += dx / d * 14; g.vy += dy / d * 10; }
    }
    lurePullBug(g);
    const nx = g.x + g.vx * dt, ny = g.y + g.vy * dt;
    if (g.k !== 'beetle' || owned(Math.floor(nx / T), Math.floor(ny / T))) { g.x = nx; g.y = ny; } else g.ph += Math.PI;
    if (Math.abs(g.vx) > 1) g.dir = Math.sign(g.vx);
  }
}
// flying bugs draw on top of everything; bugs on the ground (beetles) are sorted in with trees and buildings
const groundBug = g => g.k === 'beetle';
function drawBugs() {
  if (G.dg) return;
  for (const g of bugs) if (!groundBug(g)) drawBug(g);
}
function drawBug(g) {
  {
    const f = Math.floor(g.t * (g.k === 'butterfly' ? 8 : g.k === 'wasp' ? 18 : 6)) % 2;
    const sp = Art.spr[g.k === 'butterfly' ? `bfly_${g.col}${f}` : g.k + f]; if (!sp) return;
    const x = Math.round(g.x), y = Math.round(g.y - g.h);
    ctx.globalAlpha = Math.max(0, g.fade);
    if (g.h > 2) { ctx.fillStyle = 'rgba(20,16,26,.18)'; ctx.fillRect(x - 2, Math.round(g.y), 4, 1); }
    ctx.save(); ctx.translate(x, y); ctx.scale(g.dir, 1); ctx.drawImage(sp, -(sp.width >> 1), -sp.height + 2); ctx.restore();
    ctx.globalAlpha = 1;
  }
}
// try to catch the bug nearest your tap (or nearest you)
function catchBug() {
  const near = (x, y, r) => {
    let best = null, bd = r;
    for (const g of bugs) { const d = Math.hypot(g.x - x, g.y - g.h - y); if (d < bd && Math.hypot(g.x - G.p.x, g.y - G.p.y) < 44) { bd = d; best = { g }; } }
    for (const f of WX.flies) { if (f.out) continue; const d = Math.hypot(f.x - x, f.y - y); if (d < bd && Math.hypot(f.x - G.p.x, f.y - G.p.y) < 44) { bd = d; best = { f }; } }
    return best;
  };
  const hit = (heldAt && near(heldAt.x, heldAt.y, 18)) || near(G.p.x, G.p.y - 10, 32);
  if (!hit) { toast('No bug close enough. Get near one and tap it.'); Snd.err(); return; }
  const k = hit.g ? hit.g.k : 'firefly', x = hit.g ? hit.g.x : hit.f.x, y = hit.g ? hit.g.y - hit.g.h : hit.f.y;
  faceToward(x, y);
  // butterflies and wasps sometimes slip away
  if (k !== 'beetle' && Math.random() < (k === 'wasp' ? .35 : .2)) { if (hit.g) { hit.g.vx *= 3; hit.g.ph += 2; } toast(`The ${BUG_NAME[k]} got away!`); Snd.swish(); return; }
  if (hit.g) bugs.splice(bugs.indexOf(hit.g), 1); else hit.f.dead = 1;
  take('jar', 1);
  const id = BUG_JAR[k];
  if (addItem(id, 1)) { spawnDrop(id, 1, G.p.x, G.p.y - 10, true); } else feedAdd(id, 1);
  G.stats.caught[k] = (G.stats.caught[k] || 0) + 1;
  for (let i = 0; i < 8; i++) puff(x, y, k === 'firefly' ? '#e8ffb0' : '#ffffff', 30, .5, 1);
  ring(x, y, '#c8f1fb', 10); Snd.pop(); addXP(3, x, y); save();
}

// ---------------- hunting ----------------
// With a sword in hand, tapping an animal attacks it instead of collecting from it.
function huntCritter(c) {
  if (swingCD > 0) return;
  pending.hits = (pending.hits || 0) + 1;
  swingCD = .42 * (1 - Math.min(.5, fx('swingFast'))); swingT = 0; swingWep = true; faceToward(c.x, c.y - 6); Snd.swish();
  const A = ANIMALS[c.k]; c.hp = c.hp ?? A.hp;
  const d = weaponDmg(); c.hp -= d; c.hop = .3; c.flash = .1;
  float(String(d), c.x, c.y - 20, '#ffffff'); Snd.hitFoe();
  for (let i = 0; i < 4; i++) puff(c.x, c.y - 8, '#ffffff', 30, .4, 1);
  // it runs away from you
  const a = Math.atan2(c.y - G.p.y, c.x - G.p.x); c.wx = Math.cos(a); c.wy = Math.sin(a) * .6; c.wander = 2.5; c.dir = Math.sign(c.wx) || 1; c.scared = 2.5;
  if (c.hp > 0) return;
  critters.splice(critters.indexOf(c), 1);
  for (let i = 0; i < 12; i++) puff(c.x, c.y - 8, i % 2 ? '#ffffff' : '#e8455a', 45, .6, 2);
  ring(c.x, c.y - 6, '#ffffff', 12); Snd.animal(c.k);
  for (let i = boostN(A.meat, c.x, c.y - 6); i > 0; i--) spawnDrop(A.meatId || 'meat', 1, c.x, c.y - 6, true);
  if (c.k === 'sheep' && !(c.ready > 0)) spawnDrop('wool', 1, c.x, c.y - 6, true);
  if (c.k === 'chicken' && Math.random() < .5) spawnDrop('egg', 1, c.x, c.y - 6, true);
  G.stats.hunted = (G.stats.hunted || 0) + 1; addXP(5, c.x, c.y);
}

// ---------------- the Landfill Drill ----------------
function drillFill() {
  const ok = k => G.fill[k] && !occAt(k % WT, k / WT | 0);
  let k = null;
  if (heldAt) { const tx = Math.floor(heldAt.x / T), ty = Math.floor(heldAt.y / T), kk = ty * WT + tx; if (ok(kk) && reachOf(kk) < 44) k = kk; }
  if (k === null) { let bd = 30; for (const kk in G.fill) { const d = reachOf(+kk); if (d < bd && ok(+kk)) { bd = d; k = +kk; } } }
  if (k === null) { toast('Tap a landfill tile close to you to drill it out.'); Snd.err(); return; }
  const tx = k % WT, ty = k / WT | 0, cx = (tx + .5) * T, cy = (ty + .5) * T;
  if (Math.floor(G.p.x / T) === tx && Math.floor((G.p.y - 2) / T) === ty) { toast("You're standing on it. Step off first."); Snd.err(); return; }
  faceToward(cx, cy);
  delete G.fill[k]; rebuildOcc();
  for (const [id, n] of Object.entries(STRUCTS.landfill.cost)) for (let j = 0; j < n; j++) spawnDrop(id, 1, cx, cy, true);
  for (let i = 0; i < 14; i++) puff(cx, cy, i % 2 ? '#8a5a3c' : '#b9e6ff', 50, .6, 2);
  shake(1.5, .15); Snd.swish(); Snd.splash(); save();
}

// called by useItem: returns true when it handled the item
function lifeUse(id) {
  const u = ITEMS[id].use;
  if (u === 'jar') { catchBug(); return true; }
  if (u === 'bomb') { throwBomb(id); return true; }
  if (u === 'fertilizer') { useFertilizer(id); return true; }
  if (u === 'lure') { placeLure(id); return true; }
  if (u === 'shovel') { dig(); return true; }
  return false;
}

// ---------------- beds ----------------
function sleepIn(s) {
  if (!isNight()) { G.bed = { tx: s.tx, ty: s.ty }; toast("It's daytime. You can sleep once night falls. You'll wake up here if you faint."); Snd.click(); save(); return; }
  if (foes.some(f => !f.dg && Math.hypot(f.x - G.p.x, f.y - G.p.y) < 140)) { toast("You can't sleep with enemies nearby."); Snd.err(); return; }
  G.bed = { tx: s.tx, ty: s.ty }; closeUI();
  const el = $('sleepFx'); el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  running = false; Snd.sleep();
  setTimeout(() => {
    // skip to morning: crops keep growing while you sleep
    const skip = ((G.clock > .5 ? 1.25 - G.clock : .25 - G.clock) + 1) % 1 * DATA.DAY_LEN;
    for (const p of G.structs) if (p.k === 'plot' && p.crop && CROPS[p.crop.c]) p.crop.g = Math.min(1, p.crop.g + skip / CROPS[p.crop.c].t * (1 + fx('crop')));
    if (G.clock > .5) G.day++;
    G.clock = .25; G.stats.nights++; G.stats.slept = (G.stats.slept || 0) + 1;
    G.energy = maxEnergy(); G.hp = Math.min(maxHP(), G.hp + 2);
    for (let i = foes.length - 1; i >= 0; i--) if (foes[i].night) foes.splice(i, 1);
    G.p.x = (s.tx + .5) * T; G.p.y = (s.ty + 2) * T + 6; snapCam();
    save(); running = true;
  }, 1400);
  setTimeout(() => { el.hidden = true; toast(`Day ${G.day}. You slept until morning.`); }, 2600);
}
// where you wake up after fainting
function bedSpot() {
  if (!G.bed) return null;
  const s = G.structs.find(s => s.k === 'bed' && s.tx === G.bed.tx && s.ty === G.bed.ty);
  return s ? { x: (s.tx + .5) * T, y: (s.ty + 2) * T + 6 } : null;
}

// ---------------- storage crates and vaults ----------------
// each kind of item takes one slot, with no limit on how many (like the bag); crates and vaults have half the slots they used to
const stacksOf = store => Object.values(store).filter(n => n > 0).length;
function storePut(s, id, n) {
  s.store = s.store || {};
  const cap = STRUCTS[s.k].slots, have = count(id); n = Math.min(n ?? have, have);
  const cur = s.store[id] || 0;
  if (!cur && stacksOf(s.store) >= cap) { toast(`The ${STRUCTS[s.k].name} is full.`); Snd.err(); return 0; }
  if (n <= 0) return 0;
  take(id, n); s.store[id] = cur + n; return n;
}
function storeTake(s, id) {
  const have = (s.store || {})[id] || 0; if (!have) return;
  const left = addItem(id, have), got = have - left;
  if (!got) { toast('Your bag is full.'); Snd.err(); return; }
  if (left) s.store[id] = left; else delete s.store[id];
  feedAdd(id, got); Snd.pop();
}
function storeAll(s) {
  let n = 0; const keep = new Set(G.bar.filter(v => v && !isToolId(v)));
  for (const st of [...G.inv]) if (!keep.has(st.id) && !isToolItem(st.id)) n += storePut(s, st.id, st.n);
  if (n) { Snd.pop(); toast(`Stored ${n} items. Hotbar items and tools stay with you.`); }
}
function storageHTML(s) {
  const cap = STRUCTS[s.k].slots, used = stacksOf(s.store || {});
  const stored = Object.entries(s.store || {}).sort((a, b) => b[1] - a[1]);
  const slot = (id, n, attr) => `<button class="slot inset" ${attr}="${id}" data-tip="${id}">${img(id)}<b>${fmtN(n)}</b></button>`;
  return `<div class="baghead"><span>${img(s.k === 'vault' ? 's_vault' : 's_crate')} <b>${STRUCTS[s.k].name}</b></span><span class="sub">${used}/${cap} slots</span></div>
    <div class="pbar inset"><i style="width:${(used / cap * 100).toFixed(0)}%"></i></div>
    <h3 class="mini-h">Stored <span class="sub">tap to take</span></h3>
    ${stored.length ? `<div class="slots">${stored.map(([id, n]) => slot(id, n, 'data-stget')).join('')}</div>` : '<p class="sub">Empty.</p>'}
    <h3 class="mini-h">Your bag <span class="sub">tap to store all of that item</span></h3>
    ${G.inv.length ? `<div class="slots">${G.inv.map(st => slot(st.id, st.n, 'data-stput')).join('')}</div>` : '<p class="sub">Your bag is empty.</p>'}
    <button class="pbtn y wide" data-stall="1">Store everything (keeps hotbar items)</button>
    <button class="link" data-demolish="1">Pick up ${STRUCTS[s.k].name} (contents drop out)</button>`;
}

// ---------------- hooks ----------------
function lifeInteract(s) {
  const kd = STRUCTS[s.k].kind;
  if (kd === 'bed') { sleepIn(s); return true; }
  if (kd === 'storage') { openStation('storage', s); return true; }
  if (kd === 'home') { openStation('home', s); return true; }
  if (kd === 'beacon' || kd === 'power') { openStation('boost', s); return true; }
  if (kd === 'shop') { enterShop(s); return true; }
  if (kd === 'notice') { openStation('notice', s); return true; }
  if (kd === 'enchant') { openStation('enchant', s); return true; }
  if (kd === 'arcade') { openStation('arcade', s); return true; }
  if (kd === 'wandup') { openStation('wandup', s); return true; }
  if (kd === 'museum') { enterMuseum(s); return true; }
  if (MORE_UI[kd]) { openStation(kd, s); return true; }
  if (kd === 'totem') { toast('The Rain Totem keeps nearby plots watered.'); return true; }
  if (kd === 'magtower') { collectTower(s); return true; }
  if (meadowInteract(s, kd)) return true;
  return false;
}
function lifeTick(dt) {
  bugTick(dt); sbxTick(dt); homeTick(dt); gearTick(dt); moreTick(dt); hiveTick(dt); npcWaitTick(); lureTick(dt); barkTick(dt); ensureNotice();
  if (emberHot() && Math.random() < dt * 8) parts.push({ x: G.p.x + rand(-6, 6), y: G.p.y - rand(4, 22), vx: rand(-5, 5), vy: -rand(14, 26), t: 0, life: .7, col: Math.random() < .5 ? '#ffb347' : '#ff5a2e', size: 1, g: -4 });
}
// a little "pop" for jars and storage, and a sleepy lullaby
Snd.pop = function () { this.tone(660, .05, 'square', .03, 300); this.tone(990, .05, 'square', .02, 0, .05); };
Snd.sleep = function () { [523, 440, 392, 330].forEach((f, i) => this.tone(f, .25, 'triangle', .03, 0, i * .22)); };
