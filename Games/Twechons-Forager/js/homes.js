// Twechon's Forager — round 16: homes for travellers (Tent, then House), each traveller's speciality,
// the Shovel, quests that take time to come back, dialogue, and camera zoom keys.

// ---------------- what each resident gathers ----------------
// drops: [item, min, max, weight]. 'coin' goes straight to your coins when you collect.
const SPEC = {
  merchant: { name: 'Trading', desc: 'sells odds and ends for coins', drops: [['coin', 4, 10, 1]] },
  fisher: { name: 'Food gathering', desc: 'gathers berries, mushrooms, wheat and eggs', drops: [['berries', 2, 4, 3], ['mushroom', 1, 2, 2], ['wheat', 2, 3, 2], ['egg', 1, 1, 1]] },
  hermit: { name: 'Mining', desc: 'mines stone, coal, iron ore and the odd crystal', drops: [['stone', 3, 6, 4], ['coal', 1, 3, 3], ['ironOre', 1, 2, 2], ['crystal', 1, 1, .5]] },
  tinkerer: { name: 'Smithing', desc: 'smelts iron, copper and gold bars', drops: [['ironBar', 1, 2, 3], ['copperBar', 1, 2, 2], ['goldBar', 1, 1, 1]] },
  neoVortex: { name: 'Void mining', desc: 'brings back void shards, null dust and obsidian', drops: [['voidShard', 1, 2, 2], ['nullDust', 1, 3, 3], ['obsidian', 1, 2, 2]] },
  mended: { name: 'Stargazing', desc: 'collects star shards, moonstone and stardust', drops: [['starShard', 1, 1, 1], ['moonstone', 1, 3, 3], ['stardust', 1, 3, 2]] },
  kirb: { name: 'Baking', desc: 'bakes bread, cotton candy and the occasional cake', drops: [['bread', 1, 2, 3], ['cottonCandy', 1, 1, 2], ['candyCake', 1, 1, .6]] },
  blub: { name: 'Frost gathering', desc: 'gathers frost shards, crystal and wool', drops: [['frostShard', 1, 2, 3], ['crystal', 1, 1, 1], ['wool', 1, 2, 2]] },
  sandyStick: { name: 'Digging', desc: 'digs up sand, clay, bones and fossils', drops: [['sand', 3, 6, 4], ['clay', 2, 4, 3], ['bones', 1, 2, 2], ['fossil', 1, 1, .4]] },
  apple: { name: 'Foraging', desc: 'forages berries, pumpkins, flowers and mangoes', drops: [['berries', 2, 4, 3], ['pumpkin', 1, 1, 2], ['flower', 1, 3, 2], ['mango', 1, 1, 1]] },
  evilSticky: { name: 'Hunting', desc: 'hunts for meat, bones and shadow essence', drops: [['meat', 1, 3, 4], ['bones', 1, 2, 2], ['shadowEssence', 1, 1, 1]] },
  clint: { name: 'Tree chopping', desc: 'chops wood, lots of it', drops: [['wood', 5, 10, 1]] },
  levity: { name: 'Gardening', desc: 'gathers flowers, cotton and seeds', drops: [['flower', 2, 4, 3], ['cotton', 2, 3, 3], ['seedWheat', 1, 2, 1], ['seedPumpkin', 1, 1, 1]] },
  crt: { name: 'Tinkering', desc: 'makes glass and copper bars, and catches storm cells', drops: [['glass', 1, 3, 3], ['copperBar', 1, 2, 2], ['stormCell', 1, 1, .6]] },
  bally: { name: 'Pottery', desc: 'makes clay, bricks and pottery', drops: [['clay', 2, 4, 3], ['brick', 1, 3, 3], ['pottery', 1, 1, 1]] },
  ravity: { name: 'Volcano mining', desc: 'brings back obsidian, embers, magma and coal', drops: [['obsidian', 1, 2, 2], ['ember', 1, 2, 2], ['magma', 1, 2, 2], ['coal', 2, 4, 2]] },
  sarah: { name: 'Weaving', desc: 'spins thread, cloth and yarn', drops: [['thread', 2, 3, 3], ['cloth', 1, 2, 2], ['yarn', 1, 2, 2]] },
};
const homeOf = id => G.structs.find(s => s.who === id);
const residents = () => Object.keys(NPCS).filter(id => SPEC[id] && G.npcs[id] && G.npcs[id].stage >= NPCS[id].quests.length && !homeOf(id));
const homeStore = s => Object.values(s.store || {}).reduce((a, b) => a + b, 0);
function homeTick(dt) {
  for (const s of G.structs) {
    if (STRUCTS[s.k].kind !== 'home' || !s.who || !SPEC[s.who]) continue;
    const def = STRUCTS[s.k]; s.store = s.store || {};
    if (homeStore(s) >= def.cap) continue;
    s.wt = (s.wt || 0) + dt;
    if (s.wt < def.rate) continue;
    s.wt = 0;
    const D = SPEC[s.who].drops, tot = D.reduce((a, d) => a + d[3], 0); let r = Math.random() * tot, pick = D[0];
    for (const d of D) { r -= d[3]; if (r <= 0) { pick = d; break; } }
    s.store[pick[0]] = (s.store[pick[0]] || 0) + irand(pick[1], pick[2]);
    const c = structCenter(s); for (let i = 0; i < 6; i++) puff(c.x, c.y - 10, '#ffd23f', 25, .5, 1);
    if (ui.mode === 'station' && ui.arg === s) uiDirty();
  }
}
function moveIn(s, id) {
  if (!residents().includes(id)) return;
  s.who = id; s.wt = 0; s.store = s.store || {};
  const n = G.npcs[id], b = structBase(s); n.hx = b.x; n.hy = b.y + 10; n.tx = n.hx; n.ty = n.hy;
  Snd.quest(); notify(`${NPCS[id].name} moved into the ${STRUCTS[s.k].name}.`, 'quest'); save();
}
function moveOut(s) { s.who = null; Snd.click(); save(); }
function collectHome(s) {
  let got = 0;
  for (const [id, n] of Object.entries(s.store || {})) {
    if (id === 'coin') { const c = gainCoins(n); if (c) feedAdd('coin', c); delete s.store[id]; got++; continue; }
    const left = addItem(id, n), k = n - left; if (k) { feedAdd(id, k); got++; }
    if (left) s.store[id] = left; else delete s.store[id];
  }
  if (got) Snd.pop(); else toast('Nothing to collect yet.');
  save();
}
function upgradeHome(s) {
  const up = STRUCTS.house.up;
  if (!hasAll(up)) { toast('Not enough materials for a House.'); Snd.err(); return; }
  takeAll(up); s.k = 'house'; s.born = time; rebuildOcc();
  const c = structCenter(s); for (let i = 0; i < 20; i++) puff(c.x, c.y, i % 2 ? '#ffd23f' : '#ffffff', 60, .8, 2);
  Snd.level(); banner('House built', s.who ? `${NPCS[s.who].name} gathers twice as fast now` : 'Choose someone to live here'); save();
}
function homeHTML(s) {
  const def = STRUCTS[s.k], tent = s.k === 'tent', R = residents();
  let h = '';
  if (!s.who) {
    h += `<div class="say card">Who will live in this ${def.name.toLowerCase()}? Only travellers and townsfolk whose requests you've all finished can move in.</div>`;
    h += R.length ? `<div class="list">${R.map(id => `<div class="rcard card"><div class="port inset"><img src="${Chars.url(...NPCS[id].look)}" alt=""></div><div class="ci"><b>${NPCS[id].name}</b><p class="sub">${SPEC[id].name}: ${SPEC[id].desc}</p></div><button class="pbtn y" data-movein="${id}">Move in</button></div>`).join('')}</div>`
      : `<p class="sub">Nobody can move in yet. Finish all of a traveller's requests first.</p>`;
  } else {
    const sp = SPEC[s.who], used = homeStore(s), pct = Math.min(100, (s.wt || 0) / def.rate * 100);
    h += `<div class="npcwrap"><div class="port inset big"><img src="${Chars.url(...NPCS[s.who].look)}" alt=""></div><div class="say card">${NPCS[s.who].name} lives here. ${sp.name}: ${sp.desc}. They find something about every ${Math.round(def.rate)} seconds.</div></div>
      <div class="pbar inset"><i style="width:${used >= def.cap ? 100 : pct.toFixed(0)}%"></i></div><p class="sub">${used >= def.cap ? 'Full! Collect to make room.' : 'Gathering...'} ${used}/${def.cap} stored</p>
      ${used ? `<div class="slots">${Object.entries(s.store).map(([id, n]) => `<div class="slot inset" data-tip="${id === 'coin' ? '' : id}">${img(id)}<b>${n}</b></div>`).join('')}</div>` : ''}
      <button class="pbtn y wide" data-hcollect="1" ${used ? '' : 'disabled'}>Collect all</button>`;
  }
  if (tent) h += `<h3 class="mini-h">Upgrade to a House</h3><p class="sub">Twice as fast and three times the storage.</p><div class="costs big">${costHTML(STRUCTS.house.up)}</div><button class="pbtn wide" data-hupgrade="1" ${hasAll(STRUCTS.house.up) ? '' : 'disabled'}>Upgrade</button>`;
  if (s.who) h += `<button class="link" data-moveout="1">Ask ${NPCS[s.who].name} to move out</button>`;
  h += `<button class="link" data-demolish="1">Pick up ${def.name} (stored items drop out)</button>`;
  return h;
}

// ---------------- the shovel ----------------
// what you can dig up in each land: [item, weight, min, max]; the rest of the time you find nothing
const DIG = {
  grass: [['clay', 5, 1, 2], ['stone', 3, 1, 2], ['seedWheat', 1, 1, 1], ['bones', 1, 1, 1]],
  desert: [['sand', 6, 2, 3], ['bones', 2, 1, 2], ['fossil', 1, 1, 1], ['clay', 1, 1, 1]],
  gloom: [['clay', 4, 1, 2], ['bones', 3, 1, 2], ['glowcap', 1, 1, 1], ['fossil', .6, 1, 1]],
  volcano: [['magma', 4, 1, 2], ['ember', 3, 1, 1], ['coal', 2, 1, 2], ['obsidian', 1, 1, 1]],
  winter: [['frostShard', 2, 1, 1], ['stone', 3, 1, 2], ['clay', 2, 1, 1]],
  jungle: [['clay', 4, 1, 2], ['vine', 2, 1, 2], ['emerald', .5, 1, 1], ['fossil', .5, 1, 1]],
  space: [['moonstone', 4, 1, 2], ['stardust', 3, 1, 2]],
  void: [['nullDust', 4, 1, 2], ['voidShard', 1, 1, 1]],
  candy: [['sugar', 5, 2, 3], ['chocolate', 2, 1, 1], ['gumdrop', 2, 1, 2]],
};
const holes = [];
function dig() {
  const ok = k => { const tx = k % WT, ty = k / WT | 0; return owned(tx, ty) && !G.res[k] && !occAt(tx, ty) && reachOf(k) < 40; };
  let k = null;
  if (heldAt) { const kk = Math.floor(heldAt.y / T) * WT + Math.floor(heldAt.x / T); if (ok(kk)) k = kk; }
  if (k === null) { const tx = Math.floor((G.p.x + (G.dir || 1) * 12) / T), ty = Math.floor((G.p.y - 2) / T), kk = ty * WT + tx; if (ok(kk)) k = kk; }
  if (k === null) { toast('Tap a bare patch of ground near you to dig.'); Snd.err(); return; }
  G.dug = G.dug || {};
  if (G.dug[k] === G.day) { toast('You already dug here today.'); Snd.err(); return; }
  if (G.energy < 2) { toast('Too tired to dig. Eat something.'); Snd.err(); return; }
  G.energy -= 2; G.dug[k] = G.day;
  for (const kk in G.dug) if (G.dug[kk] !== G.day) delete G.dug[kk];
  const tx = k % WT, ty = k / WT | 0, x = (tx + .5) * T, y = (ty + .6) * T, b = landOfTile(tx, ty).b;
  faceToward(x, y); swingT = 0; swingWep = false; holes.push({ x, y, t: time });
  for (let i = 0; i < 10; i++) puff(x, y, ['#8a5a3c', '#a0673a', '#6b4129'][i % 3], 40, .5, 2);
  Snd.brk && Snd.brk('rock');
  const T_ = DIG[b] || DIG.grass, tot = T_.reduce((a, d) => a + d[1], 0);
  if (Math.random() < .35) { float('Nothing here', x, y - 16, '#b9a9d4'); return; }
  let r = Math.random() * tot, pick = T_[0]; for (const d of T_) { r -= d[1]; if (r <= 0) { pick = d; break; } }
  const n = boostN(irand(pick[2], pick[3]), x, y); for (let i = 0; i < n; i++) spawnDrop(pick[0], 1, x, y - 4);
  G.stats.dug = (G.stats.dug || 0) + 1; addXP(2, x, y);
  if (pick[0] === 'fossil') { banner('Fossil!', 'An ancient find'); Snd.chest(); }
}
function drawHoles() {
  for (let i = holes.length - 1; i >= 0; i--) {
    const h = holes[i], a = 1 - (time - h.t) / 40; if (a <= 0) { holes.splice(i, 1); continue; }
    ctx.globalAlpha = Math.min(1, a * 2) * .9; ctx.fillStyle = '#4a2f1e'; ctx.fillRect(Math.round(h.x) - 4, Math.round(h.y) - 1, 8, 3); ctx.fillRect(Math.round(h.x) - 3, Math.round(h.y) - 2, 6, 5);
    ctx.fillStyle = '#2e1c12'; ctx.fillRect(Math.round(h.x) - 2, Math.round(h.y) - 1, 4, 3); ctx.globalAlpha = 1;
  }
}

// ---------------- travellers: new requests take a while to come back ----------------
const QUEST_GAP = .35; // in days (about two and a half minutes)
function npcWaitTick() {
  for (const id in G.npcs) {
    const n = G.npcs[id]; if (!n.qwait || nowDays() < n.qwait) continue;
    n.qwait = 0; n.fresh = 1;
    notify(`${NPCS[id].name} has a new task for you!`, 'quest'); Snd.quest();
  }
}

// ---------------- dialogue: lines type themselves out ----------------
let typedText = '', typeTimer = 0;
function typeSay(el) {
  const full = el.textContent; if (full === typedText) return;
  typedText = full; clearInterval(typeTimer); el.textContent = ''; let i = 0;
  typeTimer = setInterval(() => {
    if (!el.isConnected) { clearInterval(typeTimer); return; }
    i += 2; el.textContent = full.slice(0, i);
    if (i % 6 === 0) Snd.tone(420 + Math.random() * 180, .03, 'square', .012);
    if (i >= full.length) { el.textContent = full; clearInterval(typeTimer); }
  }, 22);
}
const chatLine = (id, pick) => { const c = NPCS[id].chat || ["Nice day, isn't it?"]; return c[Math.floor((pick || 0) * c.length) % c.length]; };

// ---------------- camera zoom keys ----------------
addEventListener('keydown', e => {
  if (!running || e.repeat || e.target.tagName === 'INPUT') return;
  if (e.key === '-' || e.key === '_') { SET.zoom = Math.max(-2, (SET.zoom || 0) - 1); saveSettings(); resize(); }
  if (e.key === '=' || e.key === '+') { SET.zoom = Math.min(3, (SET.zoom || 0) + 1); saveSettings(); resize(); }
});
