// Twechon Isles — core: world, player, mining, drops, structures, farming, lands, quests, saving, update and render.
const { ITEMS, RES, BIOMES, GW, GH, START, biomeAt, RECIPES, TOOLS, CATS, STRUCTS, CROPS, SHOP, SKILLS, QUESTS, ARTIFACTS, SHAPES, FAR, WALLETS, BAGS, SWORDS, SHIELDS, ENEMIES, BOSSES, NPCS, SHRINE, BOUNTY, landPrice, xpToNext } = DATA;
const T = 16, LS = 12, WT = GW * LS, HT = GH * LS, STACK = Infinity; // bag stacks have no limit: one slot per kind of item
// three save slots; slot 1 keeps the original key so older saves still load
const SLOT_KEYS = ['twechon-isles-save-v1', 'twechon-isles-save-slot2', 'twechon-isles-save-slot3', ...[4, 5, 6, 7, 8, 9, 10].map(n => 'twechon-isles-save-slot' + n)];
let slot = 0;
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, SC = 3;
let G = null, running = false, time = 0;
const cam = { x: 0, y: 0 }; let shakeT = 0, shakeA = 0;
const drops = [], parts = [], floats = [];
const keys = new Set();
const ptr = { down: false, x: 0, y: 0, t0: 0 };
let occ = new Int16Array(WT * HT);
let buildMode = null, pending = null, walkTo = null;
let swingWep = false, swingCD = 0, swingT = 9, walkAnim = 0, moving = false, pickPitch = 0, pickPitchT = 0, tiredMsgT = 0, stepT = 0, idleT = 0;
const rand = (a, b) => a + Math.random() * (b - a), irand = (a, b) => Math.floor(rand(a, b + 1));
const ease = { out: t => 1 - (1 - t) ** 3, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, bounce(t) { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; } };

// ---------------- state helpers ----------------
const landIdx = (lx, ly) => ly * GW + lx;
const landOfTile = (tx, ty) => G.lands[landIdx(tx / LS | 0, ty / LS | 0)];
const inWorld = (tx, ty) => tx >= 0 && ty >= 0 && tx < WT && ty < HT;
// every land has a one-tile ring of water at its edge: cross it with bridges, or fill it with landfill
const isGap = (tx, ty) => { const x = tx % LS, y = ty % LS; return x === 0 || y === 0 || x === LS - 1 || y === LS - 1; };
const landOwned = (tx, ty) => inWorld(tx, ty) && !!landOfTile(tx, ty).o;
const owned = (tx, ty) => landOwned(tx, ty) && (!isGap(tx, ty) || !!G.fill[ty * WT + tx]); // solid ground
const occAt = (tx, ty) => occ[ty * WT + tx];
const walkable = (tx, ty) => { if (G.dg) return dgWalk(tx, ty); if (!inWorld(tx, ty)) return false; const o = occAt(tx, ty); if (o > 0 && STRUCTS[G.structs[o - 1].k].walk) return true; return owned(tx, ty) && o === 0; };
const hasArt = id => G.arts.includes(id);
const landsOwned = () => G.lands.filter(l => l.o).length;
// sum of one effect from skills, artifacts and shapes
let fxCache = null;
function fx(key) {
  if (!fxCache) {
    fxCache = {};
    const add = (o, n = 1) => { for (const k in o || {}) fxCache[k] = (fxCache[k] || 0) + o[k] * n; };
    for (const k in G.skills) add(SKILLS[k]?.fx);
    for (const a of G.arts) add(ARTIFACTS[a]?.fx);
    for (const k in G.shapes) add(SHAPES[k]?.fx, shapeEff(G.shapes[k]));
    const o = G.orbs || {}; add({ hp: 2 * (o.hp || 0), energy: 10 * (o.en || 0), dmg: .25 * (o.dmg || 0) }); // a damage orb is worth a quarter of a point
    for (const b in G.buffs || {}) add(BUFFS[b]);
    for (const e of enchFxs()) add(e); // enchantments on your gear
  }
  return fxCache[key] || 0;
}
const fxDirty = () => { fxCache = null; };
const maxEnergy = () => 100 + fx('energy');
const maxHP = () => Math.max(2, 6 + fx('hp') - 2 * (G.heartsGiven || 0)); // in half hearts
const magnetR = () => 22 * (1 + fx('magnet') + MAGNETS[G.magnet || 'none'].r); // base reach is about a tile: magnets and pyramids really matter
const emberHot = () => !!fx('ember') && G.hp > 0 && G.hp <= maxHP() * .3; // the Ember Heart: burns hot when your hearts run low (30% or less)
const emberDmg = () => emberHot() ? 3 : 0;
const dmg = () => TOOLS[G.tool].dmg + fx('dmg') + emberDmg();
const pickFight = () => 1 + Math.floor(dmg() / 2); // hitting enemies with a pickaxe
const weaponDmg = () => Math.round(100 * (G.sword !== 'none' && toolKind() !== 'pick' ? SWORDS[G.sword].dmg + fx('swordDmg') + fx('dmg') + emberDmg() : pickFight()) * (fx('nightDmg') && isNight() ? 1 + fx('nightDmg') : 1)) / 100;
const resCap = () => 8 + fx('cap');
const priceNow = () => Math.round(landPrice(G.bought) * Math.max(.5, 1 - fx('land')) / 5) * 5;
const sellPrice = id => Math.max(1, Math.round((ITEMS[id].sell || 1) * (1 + fx('sell'))));
const coinBonus = () => (G.wallet ? WALLETS[G.wallet - 1] / 100 : 0) + fx('coins');
// how much likelier coins are to drop from breaking things and beating enemies (1 = the original chances)
const COIN_LUCK = 1.3;
// all coin income goes through here so the wallet and skills apply
function gainCoins(n) {
  G.cfrac = (G.cfrac || 0) + n * (1 + coinBonus());
  const whole = Math.floor(G.cfrac); G.cfrac -= whole; G.coins += whole; G.stats.earned += whole;
  return whole;
}
function recalcSlots() { G.slots = 16 + BAGS.slice(0, G.bagLvl).reduce((a, b) => a + b, 0) + fx('slots'); }
const costOf = k => { const c = Object.assign({}, STRUCTS[k].cost), m = STRUCTS[k].water ? Math.max(.25, 1 - fx('bridge')) : 1 - fx('buildDisc'); if (m < 1) for (const i in c) c[i] = Math.max(1, Math.ceil(c[i] * m)); return c; };
const sz = k => ({ w: STRUCTS[k].w, h: STRUCTS[k].h });

function newGame() {
  G = { bar: ['pick', null, null, null, null, null, null, null, null, null], active: 0, lands: [], res: {}, structs: [], inv: [], slots: 16, coins: 0, xp: 0, lvl: 1, sp: 0, skills: { origin: 1 }, tool: 'basic', energy: 100, hp: 6, p: { x: 0, y: 0 }, bought: 0, v: 3, fill: {} };
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) G.lands.push({ b: biomeAt(x, y), o: 0 });
  G.lands[landIdx(...START)].o = 1;
  G.p.x = (START[0] * LS + LS / 2) * T; G.p.y = (START[1] * LS + LS / 2) * T + 4;
  ensureState(G); rebuildOcc();
  for (let i = 0; i < 8; i++) spawnRes(START[0], START[1], true);
}
// fills in anything missing — also upgrades round-1 saves
function ensureState(g) {
  moreEnsure(g); meadowEnsure(g); // unbought lands follow the newer, fairer map
  gearEnsure(g); // shovels, bows and enchantments (and the old shovel item becoming a tool)
  // older saves split big amounts into stacks of 99: merge them into one stack per item
  if (Array.isArray(g.inv)) { const m = new Map(); for (const s of g.inv) { if (!s || !s.n) continue; if (m.has(s.id)) m.get(s.id).n += s.n; else m.set(s.id, { id: s.id, n: s.n }); } g.inv = [...m.values()]; }
  const st = g.stats || {};
  const builtWasCount = typeof st.built === 'number';
  g.stats = Object.assign({ mined: 0, crafted: 0, harvested: 0, sold: 0, rainTime: 0, nights: 0 }, st);
  if (builtWasCount || !g.stats.built) { g.stats.built = {}; for (const s of g.structs || []) g.stats.built[s.k] = (g.stats.built[s.k] || 0) + 1; }
  g.stats.made = g.stats.made || {}; g.stats.minedType = g.stats.minedType || {};
  g.quests = g.quests || {}; g.qSeen = g.qSeen || {};
  for (const k of ['earned', 'bounties', 'npcDone']) g.stats[k] = g.stats[k] || 0;
  g.arts = g.arts || []; g.npcs = g.npcs || {}; g.board = g.board || null; g.shrine = g.shrine || 0;
  g.ward = g.ward || { skins: ['verzee'], items: [], skin: 'verzee', hat: null, face: null };
  if (g.clock === undefined) g.clock = .36;
  g.day = g.day || 1;
  g.weather = g.weather || { kind: 'clear', t: 120 };
  g.hint = (g.v || 0) >= 2 ? (g.hint || 0) : Math.min(g.hint || 0, 3); // only very old saves rewind the tips (this used to catch every save, so tips came back on each load)
  for (const s of g.structs || []) { s.q = s.q || []; s.t = s.t || 0; }
  g.structs = g.structs || [];
  g.dir = g.dir || 1; g.face = g.face || 'front';
  // round 6: the map grew from 5x5 to 7x7 lands; old saves move one land in from each side
  // round 10: and from 7x7 to 9x9, for the four far lands
  if (g.lands.length < GW * GH) migrateGrid(g, Math.round(Math.sqrt(g.lands.length)));
  // round 5: gaps, combat, gear tiers, shapes, hotbar
  const G0 = G; G = g; fxDirty();
  if (!g.fill) { g.fill = {}; if (g.v < 3) g.lands.forEach((l, i) => { if (!l.o) return; const lx = i % GW, ly = i / GW | 0; for (let y = 0; y < LS; y++) for (let x = 0; x < LS; x++) if (isGap(x, y)) g.fill[(ly * LS + y) * WT + lx * LS + x] = 1; }); }
  g.lands.forEach((l, i) => { if (!l.o) l.b = biomeAt(i % GW, i / GW | 0); });
  for (const k of ['chests', 'puzzles', 'deaths', 'talked']) g.stats[k] = g.stats[k] || 0;
  g.stats.kills = g.stats.kills || {}; g.stats.bosses = g.stats.bosses || {};
  if (Array.isArray(g.inv) && g.inv.some(s => s.id === 'beeVeil')) { g.inv = g.inv.filter(s => s.id !== 'beeVeil'); g.arts = g.arts || []; if (!g.arts.includes('beeVeil')) g.arts.push('beeVeil'); } // the veil used to be an item
  g.sword = g.sword || 'none'; g.shield = SHIELDS[g.shield] ? g.shield : 'none'; g.wallet = g.wallet || 0; g.shapes = g.shapes || {}; g.puz = g.puz || {};
  g.pins = g.pins || []; for (const v of g.hot || []) if (v && v.startsWith('s:') && !g.pins.includes(v)) g.pins.push(v);
  g.hot = (g.hot || []).map(v => v && v.startsWith('s:') ? null : v).concat([null, null, null, null, null]).slice(0, 5);
  // round 9: one 10-slot hotbar you fill yourself (older saves keep their tools in 1-4 and pins in 6-0)
  if (!g.bar) { const t = g.tools || ['pick', g.sword && g.sword !== 'none' ? 'sword' : null, g.wands && g.wands[0] ? 'wand:' + g.wands[0] : null, null]; g.bar = [...t.slice(0, 4), null, ...(g.hot || []).slice(0, 5)]; while (g.bar.length < 10) g.bar.push(null); }
  delete g.tools; g.active = Math.min(9, g.active || 0); g.dead = null;
  // round 6
  g.orbs = g.orbs || {}; g.buffs = g.buffs || {}; g.unlocks = g.unlocks || {}; g.heartsGiven = g.heartsGiven || 0;
  g.witch = g.witch || { stage: 0 }; g.wands = g.wands || []; g.wand = g.wand || g.wands[0] || null;
  for (const k of ['prod', 'disType', 'got']) g.stats[k] = g.stats[k] || {};
  for (const k of ['brewed', 'scrolls', 'dungeons', 'disasters', 'orbsUsed', 'spells']) g.stats[k] = g.stats[k] || 0;
  g.ward.shirt = g.ward.shirt || null; g.ward.back = g.ward.back || null;
  if (g.dg) { g.p.x = g.dg.back.x; g.p.y = g.dg.back.y; g.dg = null; } // never load into a dungeon
  g.dis = null;
  if (g.bagLvl === undefined) { g.bagLvl = Math.min(g.backpacks || 0, BAGS.length); delete g.backpacks; }
  // drop removed skills (refund the points) and Gooby
  for (const k in g.skills) if (!SKILLS[k]) { delete g.skills[k]; g.sp++; }
  g.skills.origin = 1;
  g.ward.skins = g.ward.skins.filter(s => Chars.SKINS[s] && !Chars.SKINS[s].npc); if (!g.ward.skins.includes(g.ward.skin)) g.ward.skin = 'verzee';
  g.ward.items = g.ward.items.filter(i => Chars.ACC[i]); delete g.quests.gooby;
  // round 12: the placeholder far-land travellers made way for Liam's characters
  for (const id in g.npcs || {}) if (!NPCS[id]) delete g.npcs[id];
  for (const id of ['merchant', 'fisher', 'hermit', 'tinkerer']) if (g.npcs && g.npcs[id] && g.npcs[id].stage >= NPCS[id].quests.length && !g.ward.skins.includes(id)) g.ward.skins.push(id);
  if (g.witch && g.witch.stage >= DATA.WITCH.quests.length && !g.ward.skins.includes('witch')) g.ward.skins.push('witch');
  g.stats.caught = g.stats.caught || {};
  if (g.v < 3) g.hp = 6;
  recalcSlots(); g.hp = Math.min(g.hp, maxHP());
  G = G0; fxCache = null;
  g.v = 3;
}
// older, smaller maps (5x5 or 7x7) move into the middle of the current one
function migrateGrid(g, OW) {
  const ol = (GW - OW) / 2, OWT = OW * LS, off = ol * LS, nk = k => ((k / OWT | 0) + off) * WT + (k % OWT) + off;
  const lands = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) lands.push({ b: biomeAt(x, y), o: 0 });
  g.lands.forEach((l, i) => { const j = ((i / OW | 0) + ol) * GW + (i % OW) + ol; lands[j] = { b: l.o ? l.b : lands[j].b, o: l.o }; });
  g.lands = lands;
  if (Array.isArray(g.res)) g.res = g.res.map(r => [nk(r[0]), ...r.slice(1)]); else { const res = {}; for (const k in g.res) res[nk(+k)] = g.res[k]; g.res = res; }
  if (g.fill) { const f = {}; for (const k in g.fill) f[nk(+k)] = 1; g.fill = f; }
  for (const s of g.structs || []) { s.tx += off; s.ty += off; }
  if (g.dg) { g.p.x = g.dg.back.x; g.p.y = g.dg.back.y; g.dg = null; }
  const px = off * T; g.p.x += px; g.p.y += px;
  if (g.lost) { g.lost.x += px; g.lost.y += px; }
  if (g.puz && typeof g.puz.sx === 'number') { g.puz.sx += off; g.puz.sy += off; }
  for (const id in g.npcs || {}) { const n = g.npcs[id]; for (const k of ['x', 'y', 'hx', 'hy', 'tx', 'ty']) if (typeof n[k] === 'number') n[k] += px; }
}
function rebuildOcc() {
  occ = new Int16Array(WT * HT);
  for (const k in G.res) occ[k] = -1;
  G.structs.forEach((s, i) => { const { w, h } = sz(s.k); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) occ[(s.ty + y) * WT + s.tx + x] = i + 1; });
  if (typeof refreshBoosts === 'function') refreshBoosts();
}
function save() {
  if (!G) return;
  G.saved = Date.now();
  try { localStorage.setItem(keyOf(slot), JSON.stringify(Object.assign({}, G, { res: Object.entries(G.res).map(([k, r]) => [+k, r.t, r.hp, r.v | 0]) }))); } catch (e) { }
}
function readSlot(i) { try { const d = JSON.parse(localStorage.getItem(keyOf(i)) || 'null'); return d && d.v >= 1 && d.v <= 3 ? d : null; } catch (e) { return null; } }
function load(i = slot) {
  try {
    const d = readSlot(i); if (!d) return null;
    const res = {}; for (const [k, t, hp, v] of d.res) if (RES[t]) res[k] = { t, hp, v, born: -9 };
    d.res = res; d.structs = (d.structs || []).filter(s => STRUCTS[s.k]);
    // 'born' times are from the session the save was made in; the clock starts again at 0, so an old one could sit far in
    // the 'future' and throw the build-bounce off the screen (the building was there but invisible). Clear them.
    for (const s of d.structs) s.born = 0;
    for (const l of d.lures || []) l.born = -9;
    ensureState(d); return d;
  } catch (e) { return null; }
}
const hasSave = (i = slot) => !!readSlot(i);
function deleteSlot(i) { try { localStorage.removeItem(keyOf(i)); } catch (e) { } }

// ---------------- inventory ----------------
// what's in your bag, plus (unless turned off in Settings) what's in your Storage Crates and Vaults, so building and crafting can use it
const bagCount = id => G.inv.reduce((a, s) => a + (s.id === id ? s.n : 0), 0);
const useStore = () => SET.useStore !== false;
const storedOf = id => { let n = 0; for (const s of G.structs) if (s.store && STRUCTS[s.k].kind === 'storage') n += s.store[id] || 0; return n; };
const count = id => { const n = bagCount(id) + (useStore() ? storedOf(id) : 0); return SBX() && ITEMS[id] ? Math.max(999, n) : n; };
// tools you hold (shovel, drill) and books you keep reusing don't take bag space: they have their own section
const TOOL_ITEMS = new Set(Object.keys(ITEMS).filter(id => ['shovel', 'drill', 'book'].includes(ITEMS[id].use)));
const isToolItem = id => TOOL_ITEMS.has(id);
const bagUsed = () => G.inv.reduce((a, s) => a + (isToolItem(s.id) ? 0 : 1), 0);
const canAdd = id => isToolItem(id) || G.inv.some(s => s.id === id && s.n < STACK) || bagUsed() < G.slots;
function addItem(id, n) {
  for (const s of G.inv) if (s.id === id && s.n < STACK) { const k = Math.min(n, STACK - s.n); s.n += k; n -= k; if (!n) return 0; }
  while (n > 0 && (isToolItem(id) || bagUsed() < G.slots)) { const k = Math.min(n, STACK); G.inv.push({ id, n: k }); n -= k; }
  return n;
}
const fmtN = n => n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace(/\.0$/, '') + 'm' : n >= 1e4 ? (n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace(/\.0$/, '') + 'k' : String(n); // 12345 -> 12.3k
function take(id, n) {
  if (SBX()) return;
  for (let i = G.inv.length - 1; i >= 0 && n > 0; i--) { const s = G.inv[i]; if (s.id !== id) continue; const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) G.inv.splice(i, 1); }
  if (n > 0 && useStore()) for (const s of G.structs) { // the bag first, then storage
    if (n <= 0) break; if (!s.store || STRUCTS[s.k].kind !== 'storage' || !s.store[id]) continue;
    const k = Math.min(n, s.store[id]); s.store[id] -= k; n -= k; if (!s.store[id]) delete s.store[id];
  }
}
const hasAll = req => Object.entries(req).every(([id, n]) => count(id) >= n);
const takeAll = req => Object.entries(req).forEach(([id, n]) => take(id, n));

// ---------------- world gen ----------------
function pickWeighted(w) { let tot = 0; for (const k in w) tot += w[k]; let r = Math.random() * tot; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; }
function spawnRes(lx, ly, instant) {
  const b = BIOMES[G.lands[landIdx(lx, ly)].b];
  for (let tries = 0; tries < 14; tries++) {
    const tx = lx * LS + irand(0, LS - 1), ty = ly * LS + irand(0, LS - 1), k = ty * WT + tx;
    if (occ[k] || !owned(tx, ty)) continue;
    if (Math.hypot((tx + .5) * T - G.p.x, (ty + .5) * T - G.p.y) < 22) continue;
    const n = G.lands.filter(l => l.o).length, w = {};
    for (const k in b.weights) if ((RES[k].unlock || 0) <= n) w[k] = b.weights[k];
    const t = pickWeighted(w);
    G.res[k] = { t, hp: RES[t].hp, v: irand(0, 2), born: instant ? -9 : time, sq: 0, sv: 0 };
    occ[k] = -1;
    if (!instant) for (let i = 0; i < 4; i++) puff((tx + .5) * T, (ty + .8) * T, '#ffffff', 16, .4, 1);
    return true;
  }
  return false;
}
let spawnClock = 0;
function spawnTick(dt) {
  spawnClock += dt; if (spawnClock < 1) return; spawnClock -= 1;
  const counts = new Array(GW * GH).fill(0);
  for (const k in G.res) counts[landIdx((k % WT) / LS | 0, (k / WT | 0) / LS | 0)]++;
  const ch = .1 * (1 + fx('respawn')); // slow regrowth: a land refills over a few minutes
  G.lands.forEach((l, i) => { if (l.o && counts[i] < resCap() && Math.random() < ch) spawnRes(i % GW, i / GW | 0); });
}

// ---------------- effects ----------------
function puff(x, y, col, spd = 40, life = .5, size = 2, g = 60) { if (!SET.particles && Math.random() < .6) return; parts.push({ x, y, vx: rand(-spd, spd), vy: rand(-spd, spd * .4) - spd * .4, t: 0, life: rand(life * .6, life), col, size, g }); }
function ring(x, y, col, r = 10) { parts.push({ x, y, t: 0, life: .3, col, ring: r }); }
function float(text, x, y, col = '#ffffff') { floats.push({ text, x, y, t: 0, col }); }
function shake(a = 1.5, t = .1) { if (!SET.shake) return; shakeA = Math.max(shakeA, a); shakeT = Math.max(shakeT, t); }
const CHIP = { deadTree: '#6a5a5a', shadeRock: '#9b5cf0', bonePile: '#efe6d2', glowcap: '#5fe0b0', lavaRock: '#ff7a2e', emberBloom: '#ffd23f', tree: '#7a4a28', pine: '#2c7a5c', rock: '#a9abbd', sandRock: '#d9b07a', iron: '#eef1f8', coalRock: '#2a2433', birch: '#f0e6d2', cherry: '#ff9ad0', bigOak: '#5a3a20', giantPine: '#2c7a5c', palm: '#c99a58', willow: '#6a5a7a', ashTree: '#3a2d2e', gold: '#ffd23f', crystal: '#8fe6fb', bush: '#46b24a', flower: '#ff7ab8', cotton: '#ffffff', cactus: '#47b862', clayMound: '#b07a52', copper: '#d9733a', mushroom: '#e8455a', silver: '#eef3ff', geode: '#b884ff', obsidian: '#4a3a60', voidRock: '#b884ff', voidCrystal: '#b884ff', riftRock: '#e07bff', voidTree: '#6a3ac0', jungleTree: '#6b4129', vineBush: '#3fa84a', emeraldRock: '#2fbf62', moonRock: '#dde2ec', starCrystal: '#ffd23f', alienPlant: '#2fd6a0', candyTree: '#ff7ab8', lollipopPlant: '#e8455a', gumdropRock: '#7bdc69', chocoRock: '#7a4a2c' };

// ---------------- drops / xp ----------------
// drop items from your bag onto the ground in front of you (not tools)
function dropItem(id, n) {
  if (!id || isToolItem(id)) return; n = Math.min(n, count(id)); if (n <= 0) return;
  take(id, n); if (!count(id)) ui.sel = null;
  const x = G.p.x + (G.dir || 1) * 14, y = G.p.y - 2, piles = Math.min(n, 6);
  for (let i = 0; i < piles; i++) { const k = Math.floor(n / piles) + (i < n % piles ? 1 : 0); drops.push({ id, n: k, x, y, z: 6, vx: rand(-18, 18) + (G.dir || 1) * 20, vy: rand(-14, 14), vz: rand(50, 80), t: 0, ph: Math.random() * 6, own: 1 }); }
  Snd.pop(); toast(`Dropped ${n} ${itemName(id)}. Walk away and back over it to pick it up.`); renderUI(); hotbar(); save();
}
function spawnDrop(id, n, x, y, far) { drops.push({ id, n, x, y, z: 4, vx: rand(-34, 34), vy: rand(-22, 22), vz: rand(70, 105), t: 0, ph: Math.random() * 6, far }); }
const allSkills = () => Object.keys(SKILLS).every(k => G.skills[k]);
// enough points saved up to learn every skill still left: levels then give a Spirit Orb instead
const spEnough = () => G.sp >= Object.keys(SKILLS).filter(k => !G.skills[k]).length;
function addXP(n, x, y) {
  n = Math.max(1, Math.round(n * (1 + fx('xp'))));
  G.xp += n;
  if (x !== undefined) float(`+${n}`, x, y - 14, '#cbbcff');
  while (G.xp >= xpToNext(G.lvl)) {
    const maxed = spEnough();
    G.xp -= xpToNext(G.lvl); G.lvl++; if (maxed) spawnDrop('spiritOrb', 1, G.p.x, G.p.y - 20, true); else G.sp++; G.energy = maxEnergy(); G.hp = maxHP();
    Snd.level(); shake(2, .2); ring(G.p.x, G.p.y - 12, '#ffd23f', 26);
    for (let i = 0; i < 20; i++) puff(G.p.x, G.p.y - 12, ['#ffd23f', '#cbbcff', '#ffffff'][i % 3], 70, .9, 2);
    banner(`Level ${G.lvl}`, maxed ? '+1 Spirit Orb (you have enough points for every skill). Energy and hearts refilled' : '+1 skill point. Energy and hearts refilled'); save();
  }
}
const FAR_RES = new Set(FAR.flatMap(b => Object.keys(BIOMES[b].weights)).filter(k => RES[k] && !['rock', 'gold', 'silver', 'crystal', 'flower', 'mushroom', 'obsidian', 'shadeRock', 'voidRock', 'meteoriteRock'].includes(k)));
// store: a mining rod's storage — drops go straight into it instead of onto the ground
function breakRes(k, store) {
  const r = G.res[k], def = RES[r.t], tx = k % WT, ty = k / WT | 0, cx = (tx + .5) * T, cy = (ty + .6) * T;
  delete G.res[k]; occ[k] = 0;
  const dbl = Math.random() < fx('dbl') + (def.soft ? fx('softDbl') : 0);
  const out = (id, n) => { if (store) store[id] = (store[id] || 0) + n; else for (let i = 0; i < n; i++) spawnDrop(id, 1, cx, cy); };
  for (const [id, a, b, ch = 1] of def.drops) if (Math.random() < ch) {
    let n = irand(a, b) * (dbl ? 2 : 1);
    n = boostN(n, cx, cy);
    if (id === 'wood') n += fx('woodBonus');
    if (id === 'stone' && Math.random() < fx('stoneBonus')) n++;
    if (id.endsWith('Ore') && Math.random() < fx('oreBonus')) n++;
    if (ENCH_ORES.includes(id) && Math.random() < fx('enchOreDbl')) n++;
    if (FAR_RES.has(r.t) && Math.random() < fx('biomeBonus')) n++;
    if (['flower', 'bush', 'cotton', 'cactus'].includes(r.t) && Math.random() < fx('plantBonus')) n++;
    out(id, n);
  }
  if (Math.random() < fx('orbMine')) { out('spiritOrb', 1); float('Spirit Orb!', cx, cy - 30, '#7fd0ff'); }
  if (Math.random() < fx('jackpot')) { out('coin', irand(5, 12)); float('Jackpot!', cx, cy - 30, '#ffd23f'); }
  if (Math.random() < (def.coin || 0) * COIN_LUCK * (1 + fx('coinDrop'))) { const [a, b] = def.coinN || [1, 1]; out('coin', irand(a, b)); }
  if (dbl) float('Double!', cx, cy - 22, '#ffd23f');
  addXP(store ? Math.ceil(def.xp / 2) : def.xp, cx, cy);
  G.stats.mined++; G.stats.minedType[r.t] = (G.stats.minedType[r.t] || 0) + 1;
  breakFx.push({ spr: sprOf(r), x: cx, y: (ty + 1) * T + 1, t: 0 });
  for (let i = 0; i < 10; i++) puff(cx, cy - 4, CHIP[r.t] || '#fff', 55, .6, 2);
  ring(cx, cy, '#ffffff', 9);
  if (store) { Snd.rod(); return; }
  Snd.brk(r.t); shake(1.6, .08);
}
const breakFx = [];
function swing(k) {
  if (swingCD > 0) return;
  swingWep = false;
  const r = G.res[k]; if (!r) return;
  const cx = (k % WT + .5) * T, cy = ((k / WT | 0) + .5) * T;
  const tired = G.energy <= 0;
  swingCD = (tired ? .8 : .42) / (1 + fx('mine')); swingT = 0; // slow at first; gloves and potions speed it up
  faceToward(cx, cy);
  const def = RES[r.t];
  const crit = Math.random() < fx('crit'); if (crit) float('Crit!', cx, cy - 18, '#ffd23f');
  const gap = (def.tier || 0) - TOOLS[G.tool].tier, weak = gap > 0 ? Math.pow(.35, gap) : 1; // a pickaxe below what the rock needs barely scratches it
  if (gap > 0) { float('Too hard', cx, cy - 26, '#b9a9d4'); if (tiredMsgT <= 0) { toast(`Too hard for your pickaxe. A ${Object.values(TOOLS).find(t => t.tier === def.tier).name} breaks this properly.`); tiredMsgT = 6; } }
  r.hp -= dmg() * (crit ? 2 : 1) * weak; r.sv = (r.sv || 0) - 7; r.flash = .06; r.showHp = 1.6; r.lean = Math.sign(cx - G.p.x) || 1;
  if (Math.random() >= fx('freeSwing')) G.energy = Math.max(0, G.energy - (def.soft ? .4 : 1) * Math.max(.3, 1 - fx('thrift')));
  for (let i = 0; i < 4; i++) puff(cx, cy, CHIP[r.t] || '#fff', 35, .35, 1);
  Snd.hit(r.t); shake(def.soft ? .4 : .9, .05);
  if (tired && tiredMsgT <= 0) { toast('Out of energy! Eat food (F) to swing at full speed.'); tiredMsgT = 5; }
  if (r.hp <= 0) breakRes(k);
}
// wand bolts chip at trees and rocks too: half their damage, and rocks too hard for your pickaxe still shrug them off
const WAND_MINE = .5;
function wandHitRes(k, d) {
  resBlast(k, d * WAND_MINE); // wands chip anything now (no more "Too hard"); only enchanting veins still need the pickaxe
}
const resAim = k => ({ x: (k % WT + .5) * T, y: ((k / WT | 0) + .5) * T + 8, res: 1 }); // bolts aimed at a tree or rock stop at the first one they reach; bolts at enemies fly over them
// the nearest tree or rock a wand can reach, preferring the way you're facing
function resInRange(R) {
  let best = null, bd = R; const n = Math.ceil(R / T), tx0 = Math.floor(G.p.x / T), ty0 = Math.floor(G.p.y / T);
  for (let y = ty0 - n; y <= ty0 + n; y++) for (let x = tx0 - n; x <= tx0 + n; x++) {
    if (!inWorld(x, y) || !G.res[y * WT + x]) continue;
    let d = Math.hypot((x + .5) * T - G.p.x, (y + .5) * T - (G.p.y - 4)); const f = Math.sign((x + .5) * T - G.p.x); if (f && f !== G.dir) d += 24;
    if (d < bd) { bd = d; best = y * WT + x; }
  }
  return best;
}
function faceToward(x, y) { const dx = x - G.p.x, dy = y - (G.p.y - 8); if (Math.abs(dx) > 2) G.dir = Math.sign(dx); G.face = dy < -8 && Math.abs(dy) > Math.abs(dx) * .8 ? 'back' : 'front'; }
const halfH = n => n === 1 ? '\u00bd heart' : `${n / 2 % 1 ? (n / 2).toFixed(1).replace('.5', '\u00bd').replace(/^0/, '') : n / 2} heart${n > 2 ? 's' : ''}`;
function foodFx(id) {
  const it = ITEMS[id]; if (!it || !it.food) return null;
  return { en: Math.round(it.food * (1 + fx('foodBonus'))), hp: (it.heal || 0) + fx('foodHeal') + (it.sweet ? fx('sweet') : 0) };
}
// "+28 energy · heals 1 heart" (html); pass true for plain text
function foodLine(id, plain) {
  const f = foodFx(id); if (!f) return '';
  const t = `+${f.en} energy${f.hp ? ` \u00b7 heals ${halfH(f.hp)}` : ' \u00b7 no healing'}`;
  return plain ? t : `<span class="foodl">${img('bolt', 'ic')}+${f.en} energy${f.hp ? ` ${img('heart', 'ic')}heals ${halfH(f.hp)}` : ''}</span>`;
}
function eat(id) {
  const it = ITEMS[id], f = it?.food; if (!f || !count(id)) return false;
  const sw = it.sweet ? fx('sweet') : 0, heal = (it.heal || fx('foodHeal') || sw) && G.hp < maxHP();
  if (G.energy >= maxEnergy() - .5 && !heal) { toast('Already full of energy.'); return false; }
  const { en: fe, hp: fh } = foodFx(id);
  take(id, 1); G.energy = Math.min(maxEnergy(), G.energy + fe);
  if (fh && G.hp < maxHP()) { G.hp = Math.min(maxHP(), G.hp + fh); float(`+${halfH(fh)}`, G.p.x, G.p.y - 44, '#ff9aa6'); }
  float(`+${fe} energy`, G.p.x, G.p.y - 36, '#ffd23f'); Snd.eat(); ring(G.p.x, G.p.y - 14, '#ffd23f', 12);
  return true;
}
function eatBest() {
  const foods = Object.keys(ITEMS).filter(id => ITEMS[id].food && count(id)).sort((a, b) => ITEMS[a].food - ITEMS[b].food);
  if (!foods.length) { toast('No food. Pick berries, grow pumpkins, or bake bread.'); Snd.err(); return; }
  if (G.hp < maxHP() - 1) { const h = foods.filter(f => ITEMS[f].heal).pop(); if (h) { eat(h); uiDirty(); return; } }
  const need = maxEnergy() - G.energy;
  eat(foods.filter(f => ITEMS[f].food <= need + 2).pop() || foods[0]); uiDirty();
}

// ---------------- structures ----------------
const structAtTile = (tx, ty) => inWorld(tx, ty) && occAt(tx, ty) > 0 ? G.structs[occAt(tx, ty) - 1] : null;
const structBase = s => { const { w, h } = sz(s.k); return { x: (s.tx + w / 2) * T, y: (s.ty + h) * T + 1 }; };
const structCenter = s => { const { w, h } = sz(s.k); return { x: (s.tx + w / 2) * T, y: (s.ty + h / 2) * T }; };
const STALL = { lighthouse: 46, campfire: 20, torch: 26, lantern: 28, scarecrow: 28, banner: 32, flowerpot: 18, sprinkler: 16, windmill: 56 };
function structAtPoint(wx, wy) {
  for (let i = G.structs.length - 1; i >= 0; i--) {
    if (G.structs[i].k === 'bridge') continue; // you walk over bridges, so clicks pass through
    const s = G.structs[i], { w, h } = sz(s.k), top = (s.ty + h) * T - Math.max(h * T, STALL[s.k] || Art.spr[s.k]?.height || h * T);
    if (wx >= s.tx * T && wx < (s.tx + w) * T && wy >= top && wy < (s.ty + h) * T) return s;
  }
  return null;
}
function canPlace(k, tx, ty) {
  const { w, h } = sz(k);
  if (STRUCTS[k].water) { // bridges and landfill go on the water ring of your own lands; landfill can replace a bridge
    if (!landOwned(tx, ty) || owned(tx, ty)) return false;
    const o = occAt(tx, ty); return !o || (k === 'landfill' && o > 0 && G.structs[o - 1].k === 'bridge');
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!owned(tx + x, ty + y) || occAt(tx + x, ty + y)) return false;
  if (!STRUCTS[k].walk && G.p.x > tx * T - 4 && G.p.x < (tx + w) * T + 4 && G.p.y > ty * T - 2 && G.p.y < (ty + h) * T + 3) return false;
  return true;
}
function placeStruct(k, tx, ty) {
  if (gCarry && gCarry.s && gCarry.s.k === k) return dropCarry(tx, ty); // a building moved with the drill costs nothing to set down
  const def = STRUCTS[k], cost = costOf(k);
  if (!hasAll(cost)) { toast(`Not enough materials for a ${def.name}.`); Snd.err(); buildMode = null; updateBuildBar(); return false; }
  if (!canPlace(k, tx, ty)) { Snd.err(); if (def.water) toast('Bridges and landfill go on the water at the edge of land you own.'); return false; }
  takeAll(cost);
  const cx = (tx + .5) * T, cy = (ty + .5) * T;
  if (def.kind === 'fill') {
    const o = occAt(tx, ty); if (o > 0) G.structs.splice(o - 1, 1);
    G.fill[ty * WT + tx] = 1; rebuildOcc();
    for (let i = 0; i < 10; i++) puff(cx, cy, i % 2 ? '#8a5a3c' : '#b9e6ff', 40, .5, 2);
    Snd.splash();
  } else {
    G.structs.push({ k, tx, ty, q: [], t: 0, born: time }); rebuildOcc();
    if (def.kind === 'home' || def.kind === 'shop') { const ns = G.structs[G.structs.length - 1]; setTimeout(() => openStation(def.kind, ns), 60); }
    if (def.kind === 'bridge') { Snd.bridge(); for (let i = 0; i < 6; i++) puff(cx, cy + 4, '#b9e6ff', 30, .4, 1); } else Snd.place();
  }
  G.stats.built[k] = (G.stats.built[k] || 0) + 1;
  save();
  // keep placing bridges / plots / torches / small decor while you still can afford them
  if (def.kind === 'home' || def.kind === 'shop') buildMode = null;
  else if (!hasAll(costOf(k))) { buildMode = null; toast(`Out of materials for another ${def.name}.`); }
  updateBuildBar(); uiDirty();
  return true;
}
function demolish(s) {
  const i = G.structs.indexOf(s); if (i < 0) return;
  const c = structCenter(s);
  for (const [id, n] of Object.entries(costOf(s.k))) for (let j = 0; j < n; j++) spawnDrop(id, 1, c.x, c.y, true);
  if (s.paid) for (const [id, n] of Object.entries(s.paid)) for (let j = 0; j < n; j++) spawnDrop(id, 1, c.x, c.y, true); // upgrades come back too
  if (s.store) for (const [id, n] of Object.entries(s.store)) for (let j = 0; j < n; j++) spawnDrop(id, 1, c.x, c.y, true);
  if (s.crop && CROPS[s.crop.c]) spawnDrop(CROPS[s.crop.c].seed, 1, c.x, c.y, true);
  G.structs.splice(i, 1); rebuildOcc();
  for (let j = 0; j < 14; j++) puff(c.x, c.y, '#e8e0f0', 50, .6, 2);
  Snd.place(); closeUI(); save();
}
const queued = rid => G.structs.reduce((n, s) => n + s.q.filter(q => q === rid).length, 0);
function recipeBlock(rid) {
  const r = RECIPES[rid];
  if (r.special === 'gear') return gearBlock(r);
  if (r.special === 'tool') {
    const tier = TOOLS[r.tool].tier, cur = TOOLS[G.tool].tier;
    if (cur >= tier) return 'Owned';
    if (tier > cur + 1) return `Needs ${Object.values(TOOLS).find(t => t.tier === tier - 1).name}`;
    if (G.structs.some(s => s.q.some(q => RECIPES[q].special === 'tool'))) return 'In progress';
  }
  const inQ = sp => G.structs.some(s => s.q.some(q => RECIPES[q].special === sp));
  if (r.special === 'bag' || r.special === 'wallet') {
    const cur = r.special === 'bag' ? G.bagLvl : G.wallet;
    if (cur >= r.lvl) return 'Owned';
    if (r.lvl > cur + 1) return 'Needs the one before';
    if (inQ(r.special)) return 'In progress';
  }
  if (r.special === 'artifact') { if (G.arts.includes(r.art)) return 'Owned'; if (inQ('artifact')) return 'In progress'; }
  if (r.special === 'shield') {
    const tier = SHIELDS[r.shield].tier, cur = SHIELDS[G.shield].tier;
    if (cur >= tier) return 'Owned';
    if (tier > cur + 1) return `Needs ${Object.values(SHIELDS).find(t => t.tier === tier - 1).name}`;
    if (inQ('shield')) return 'In progress';
  }
  if (r.special === 'sword') {
    const tier = SWORDS[r.sword].tier, cur = SWORDS[G.sword].tier;
    if (cur >= tier) return 'Owned';
    if (tier > cur + 1) return `Needs ${Object.values(SWORDS).find(t => t.tier === tier - 1).name}`;
    if (inQ('sword')) return 'In progress';
  }
  if (r.unlock && !G.unlocks[r.unlock]) return `Finish the "${unlockQuest(r.unlock)}" quest`;
  return null;
}
function enqueue(s, rid, times = 1) {
  const r = RECIPES[rid]; let done = 0;
  for (let i = 0; i < times; i++) {
    const qMax = 8 + fx('queue'); if (s.q.length >= qMax) { toast(`Queue is full (${qMax}).`); break; }
    const need = recipeIn(rid, s);
    if (recipeBlock(rid) || !hasAll(need)) break;
    takeAll(need); s.q.push(rid); done++;
  }
  done ? Snd.craftStart() : Snd.err(); uiDirty();
}
function structTick(dt) {
  for (const s of G.structs) {
    if (!s.q.length) { s.t = 0; continue; }
    let r = RECIPES[s.q[0]]; s.t += dt * (1 + fx('craft') + powerOf(s));
    const b = structBase(s);
    if ((s.k === 'furnace' || s.k === 'forge') && Math.random() < dt * 5) parts.push({ x: b.x + 9, y: b.y - 36, vx: rand(-4, 4), vy: -16, t: 0, life: 1.6, col: '#d8d8e6', size: 2, g: -3, smoke: 1 });
    if (s.t >= r.t) {
      s.t = 0; s.q.shift(); G.stats.crafted++;
      if (r.out === 'coin' && fx('mint') && !r.special) r = Object.assign({}, r, { n: Math.round(r.n * (1 + fx('mint'))) }); // Tycoon
      const out = r.special ? r.special : r.out; G.stats.made[r.out] = (G.stats.made[r.out] || 0) + (r.n || 1);
      const c = structCenter(s);
      if (r.special === 'tool') { G.tool = r.tool; autoSlot('pick'); reveal('tool', 'pick_' + r.tool, TOOLS[r.tool].name, `Swing damage ${dmg()}`); }
      else if (r.special === 'bag') { G.bagLvl = r.lvl; recalcSlots(); reveal('bag', 'bag', r.label.split(' (')[0], `Your bag now holds ${G.slots} kinds of items`); }
      else if (r.special === 'wallet') { G.wallet = r.lvl; reveal('gear', 'wallet', r.label.split(' (')[0], `+${WALLETS[r.lvl - 1]}% coins from everything`); }
      else if (r.special === 'sword') { G.sword = r.sword; autoSlot('sword'); reveal('tool', 'sword_' + r.sword, SWORDS[r.sword].name, `Hits enemies for ${weaponDmg()}. Select it on your hotbar to fight.`); }
      else if (r.special === 'artifact') grantReward(['artifact', r.art]);
      else if (r.special === 'gear') gearGive(r.gear, r.tier);
      else if (r.special === 'shield') { G.shield = r.shield; const S = SHIELDS[r.shield]; reveal('gear', 'shield_' + r.shield, S.name, `Takes ${Math.round(S.def * 100)}% off every hit, and blocks ${Math.round(S.block * 100)}% of hits completely`); }
      else if (r.special === 'shape') { G.shapes[r.shape] = (G.shapes[r.shape] || 0) + 1; fxDirty(); notify(`${SHAPES[r.shape].name} ${G.shapes[r.shape]}/5 joins you`, 'shape_' + r.shape); }
      else { const twice = r.out !== 'coin' && Math.random() < fx('craftDbl'); if (twice) float('Double!', c.x, c.y - 26, '#ffd23f'); for (let k = twice ? 2 : 1; k > 0; k--) for (let i = 0; i < (r.out === 'coin' ? Math.min(r.n, 6) : r.n); i++) spawnDrop(r.out, r.out === 'coin' ? (i === 0 ? r.n - Math.min(r.n, 6) + 1 : 1) : 1, c.x, c.y, true); }
      addXP(Math.ceil(r.t * 1.2 * (1 + fx('craftXp'))), c.x, c.y - 10);
      const use = ITEMS[r.out]?.use; if (use === 'potion') G.stats.brewed++; if (use === 'scroll' || use === 'book') G.stats.scrolls++;
      ring(c.x, c.y - 8, '#ffd23f', 12); Snd.craft(); uiDirty(); save();
    }
  }
}

// ---------------- farming ----------------
let wetSet = new Set(), crowSet = new Set();
function farmTick(dt) {
  wetSet = new Set(); crowSet = new Set();
  for (const s of G.structs) {
    if (s.k === 'sprinkler') for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) wetSet.add((s.ty + y) * WT + s.tx + x);
    if (s.k === 'scarecrow') for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) crowSet.add((s.ty + y) * WT + s.tx + x);
  }
  const rain = raining();
  for (const s of G.structs) {
    if (s.k !== 'plot') continue;
    const k = s.ty * WT + s.tx, biome = landOfTile(s.tx, s.ty).b;
    const tot = totemNear(s); s.wet = tot || wetSet.has(k) || (rain && biome !== 'desert');
    if (s.crop && s.crop.g < 1) {
      const c = CROPS[s.crop.c];
      s.crop.g = Math.min(1, s.crop.g + dt / c.t * (s.wet ? 1.8 : 1) * (1 + fx('crop') + (tot ? .25 : 0) + (isNight() ? fx('nightCrop') : 0)));
      if (s.crop.g >= 1) { s.pop = time; }
    }
  }
  for (const s of G.structs) if (s.k === 'sprinkler' && Math.random() < dt * 14) {
    const b = structBase(s), a = Math.random() * Math.PI * 2;
    parts.push({ x: b.x, y: b.y - 12, vx: Math.cos(a) * 26, vy: Math.sin(a) * 12 - 18, t: 0, life: .55, col: '#8fd8ff', size: 1, g: 90 });
  }
}
const cropStage = s => !s.crop ? -1 : s.crop.g >= 1 ? 3 : s.crop.g >= .5 ? 2 : s.crop.g >= .18 ? 1 : 0;
function plant(s, cid) {
  const c = CROPS[cid]; if (!c || s.crop || !count(c.seed)) return false;
  if (Math.random() >= fx('seedSave')) take(c.seed, 1); s.crop = { c: cid, g: 0 }; s.pop = time;
  const b = structBase(s); for (let i = 0; i < 5; i++) puff(b.x, b.y - 6, '#8a5a3c', 20, .4, 1);
  Snd.plant(); return true;
}
function plantAll(cid) {
  let n = 0;
  for (const s of G.structs) if (s.k === 'plot' && !s.crop && count(CROPS[cid].seed)) { plant(s, cid); n++; }
  return n;
}
function harvest(s) {
  if (!s.crop || s.crop.g < 1) return false;
  const c = CROPS[s.crop.c], b = structBase(s), k = s.ty * WT + s.tx;
  let n = irand(...c.n); if (crowSet.has(k) && Math.random() < .5) n++; if (Math.random() < fx('cropYield')) n++;
  n = boostN(n, b.x, b.y - 8);
  for (let i = 0; i < n; i++) spawnDrop(c.out, 1, b.x, b.y - 8);
  if (Math.random() < c.seedBack) spawnDrop(c.seed, 1, b.x, b.y - 8);
  if (Math.random() < .5) spawnDrop(c.seed, 1, b.x, b.y - 8);
  if (Math.random() < fx('seedBonus')) spawnDrop(c.seed, 1, b.x, b.y - 8);
  s.crop = null; G.stats.harvested++; addXP(3, b.x, b.y - 8);
  for (let i = 0; i < 6; i++) puff(b.x, b.y - 8, '#7bdc69', 35, .5, 1);
  Snd.harvest(); swingT = 0; faceToward(b.x, b.y - 8);
  return true;
}

// ---------------- lands ----------------
function landBuyable(i) {
  if (G.lands[i].o) return false;
  const x = i % GW, y = i / GW | 0;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < GW && ny < GH && G.lands[landIdx(nx, ny)].o; });
}
function buyLand(i) {
  const p = priceNow();
  if (!landBuyable(i)) return;
  if (farLocked(i)) { toast(`The far lands open once you own ${FAR_NEED} lands.`); Snd.err(); return; }
  if (G.coins < p) { toast(`You need ${p - G.coins} more coins.`); Snd.err(); return; }
  G.coins -= p; G.lands[i].o = 1; G.bought++;
  const lx = i % GW, ly = i / GW | 0;
  for (let n = 0; n < 6 + fx('landRes'); n++) spawnRes(lx, ly, true);
  landReveal.push({ i, t: 0 });
  Snd.buy(); shake(3, .25); discoveries(); landExtras(i);
  banner('New land', BIOMES[G.lands[i].b].name); uiDirty(); save();
  if (!G.stats.built.bridge && !G.stats.built.landfill) setTimeout(() => toast('Water surrounds every land. Build Bridges or Landfill (Build > Paths) to cross.', 7000), 2600);
}
const FAR_NEED = 12, farLocked = i => FAR.includes(G.lands[i].b) && landsOwned() < FAR_NEED;
const landReveal = [];
const signRect = i => { const lx = i % GW, ly = i / GW | 0; return { x: (lx * LS + LS / 2) * T - 18, y: (ly * LS + LS / 2) * T - 10, w: 36, h: 16 }; };
const showLands = () => ui.mode === 'menu' && ui.tab === 'lands';
function signAt(wx, wy) {
  if (!showLands()) return -1;
  for (let i = 0; i < G.lands.length; i++) if (landBuyable(i)) { const r = signRect(i); if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h + 12) return i; }
  return -1;
}

// ---------------- quests ----------------
const qOpen = q => !q.req || G.quests[q.req];
const qDone = q => q.goals.every(([, f, n]) => f(G) >= n);
const questReady = q => !G.quests[q.id] && qOpen(q) && qDone(q);
function claimQuest(id) {
  const q = QUESTS.find(q => q.id === id); if (!q || !questReady(q)) return;
  G.quests[id] = 1; G.qSeen[id] = 1; grantReward(q.reward); save();
  // redraw straight away: the quest list, the Quests badge, and any 'quest done' note about it
  if (ui.focus === id) ui.focus = null;
  const t = $('toast'); if (t && t.textContent.includes(q.name)) t.classList.remove('on');
  if (ui.mode) renderUI(); hud();
}
// tell the player when owning more land makes new resources start appearing
function discoveries() {
  const n = landsOwned(), found = Object.entries(RES).filter(([, r]) => r.unlock === n).map(([, r]) => r.name);
  if (found.length) setTimeout(() => banner('New resources', found.join(', ') + ' can now appear'), 2400);
}
let questClock = 0;
function questTick(dt) {
  if ((questClock += dt) < .5) return; questClock = 0;
  for (const q of QUESTS) if (questReady(q) && !G.qSeen[q.id]) { G.qSeen[q.id] = 1; notify(`Quest done: ${q.name}`, 'quest'); Snd.quest(); }
}

// ---------------- input ----------------
const camX = () => Math.round(cam.x), camY = () => Math.round(cam.y);
function toWorld(cx, cy) { const r = cv.getBoundingClientRect(); return { x: camX() + (cx - r.left) * DPR / SC, y: camY() + (cy - r.top) * DPR / SC }; }
const TALL = { tree: 26, pine: 26, cactus: 22, crystal: 20, birch: 26, cherry: 26, bigOak: 38, giantPine: 40, palm: 30, willow: 30, ashTree: 26 };
function resAt(wx, wy) {
  const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
  if (inWorld(tx, ty) && G.res[ty * WT + tx]) return ty * WT + tx;
  const k2 = (ty + 1) * WT + tx, r2 = inWorld(tx, ty + 1) && G.res[k2];
  if (r2 && TALL[r2.t] && wy > (ty + 2) * T - TALL[r2.t]) return k2;
  return null;
}
function nearestRes() {
  let best = null, bd = 30;
  const tx0 = Math.floor(G.p.x / T), ty0 = Math.floor(G.p.y / T);
  for (let y = ty0 - 2; y <= ty0 + 2; y++) for (let x = tx0 - 2; x <= tx0 + 2; x++) {
    if (!inWorld(x, y) || !G.res[y * WT + x]) continue;
    let d = Math.hypot((x + .5) * T - G.p.x, (y + .5) * T - (G.p.y - 4));
    const fx = Math.sign((x + .5) * T - G.p.x); if (fx && fx !== G.dir) d += 6;
    if (d < bd) { bd = d; best = y * WT + x; }
  }
  return best;
}
function nearestRipe() {
  let best = null, bd = 28;
  for (const s of G.structs) if (s.k === 'plot' && s.crop && s.crop.g >= 1) { const b = structBase(s), d = Math.hypot(b.x - G.p.x, b.y - 8 - (G.p.y - 4)); if (d < bd) { bd = d; best = s; } }
  return best;
}
const reachOf = k => Math.hypot((k % WT + .5) * T - G.p.x, ((k / WT | 0) + .5) * T - (G.p.y - 4));

cv.addEventListener('pointerdown', e => {
  if (!running) return;
  Snd.init(); e.preventDefault(); try { cv.setPointerCapture?.(e.pointerId); } catch (_) { } // the controller's pointer has no real pointer to capture
  ptr.down = true; ptr.mouse = e.pointerType === 'mouse'; ptr.x = e.clientX; ptr.y = e.clientY; ptr.t0 = performance.now(); pending = null; walkTo = null;
  const w = toWorld(e.clientX, e.clientY);
  if (e.button === 2) { buildMode = null; updateBuildBar(); ptr.down = false; return; }
  if (carryClick(w)) { ptr.down = false; return; } // setting down a tree or rock moved with the drill
  if (buildMode) { const g = ghostPos(); placeStruct(buildMode, g.tx, g.ty); ptr.down = false; return; }
  const onThing = signAt(w.x, w.y) >= 0 || npcAt(w.x, w.y) || structAtPoint(w.x, w.y) || critterAt(w.x, w.y) || (G.dg && dgObjs.some(o => Math.abs(w.x - o.x) < 12 && w.y > o.y - 22 && w.y < o.y + 4));
  // standing next to something with a cue: a click on empty ground uses it (tools that act on the ground or aim at the pointer keep their click)
  if (!onThing && !G.dg && !foeAt(w.x, w.y) && resAt(w.x, w.y) === null && !heldItem() && !['shovel', 'drill', 'wand'].includes(toolKind()) && useCue()) { ptr.down = false; return; }
  if (toolKind() === 'shovel' && !onThing && !foeAt(w.x, w.y)) { heldAt = w; digTry(); heldAt = null; ptr.down = false; return; }
  if (toolKind() === 'drill' && !foeAt(w.x, w.y)) { heldAt = w; drillUse(); heldAt = null; ptr.down = false; return; } // the drill acts on whatever you tap, buildings included
  if (heldItem() && !onThing) { heldAt = w; useHeld(); heldAt = null; ptr.down = false; return; } // food, potions and scrolls in hand are used on click
  const li = signAt(w.x, w.y); if (li >= 0) { openStation('buy', li); ptr.down = false; return; }
  const nid = npcAt(w.x, w.y); if (nid) { pending = { kind: 'npc', id: nid }; ptr.down = false; return; }
  if (foeAt(w.x, w.y)) return; // hold to attack (handled in update)
  if (G.dg) { const o = dgObjs.find(o => Math.abs(w.x - o.x) < 12 && w.y > o.y - 22 && w.y < o.y + 4); if (o) { pending = { kind: 'dg', o }; ptr.down = false; } return; }
  const an = critterAt(w.x, w.y); if (an) { pending = { kind: 'animal', a: an, hunt: toolKind() === 'sword' }; ptr.down = false; return; }
  const s = structAtPoint(w.x, w.y);
  if (s) {
    if (s.k === 'plot' && s.crop && s.crop.g >= 1) { pending = { kind: 'harvest', s }; ptr.down = false; return; }
    pending = { kind: 'struct', s }; ptr.down = false; return;
  }
});
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; });
addEventListener('pointerup', () => {
  if (ptr.down && SET.clickMove && performance.now() - ptr.t0 < 220 && G && !(ptr.mouse && toolKind() === 'wand')) { const w = toWorld(ptr.x, ptr.y); if (resAt(w.x, w.y) === null) walkTo = { x: w.x, y: w.y }; }
  ptr.down = false;
});
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (!running) return;
  // typing in a text box (like the Build search) shouldn't walk you around or open menus
  const tg = e.target; if (tg && (tg.tagName === 'TEXTAREA' || (tg.tagName === 'INPUT' && /^(text|search|number)$/.test(tg.type)))) { if (e.key === 'Escape') tg.blur(); return; }
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
  keys.add(k); Snd.init();
  if (e.repeat) return;
  if (rebinding) return;
  if (G && G.dead) { if ((k === 'enter' || k === ' ') && !$('overBtn').hidden) respawn(); return; }
  const act = keyAct(k);
  if (k === 'escape') { if (pop.open) closePop(); else if (buildMode) { buildMode = null; updateBuildBar(); } else if (ui.mode) closeUI(); else toggleDrop(); }
  else if (k === 'enter' && !ui.mode && !pop.open && !buildMode) useCue(); // Enter uses whatever the cue is showing
  else if (k >= '0' && k <= '9' && k.length === 1) useHot((+k + 9) % 10);
  else if (act === 'settings' || act === 'treasures' || act === 'bag' || act === 'build' || act === 'skills' || act === 'quests' || act === 'wardrobe' || act === 'lands') toggleMenu(act);
  else if (k === 'tab' || k === 'i') toggleMenu('bag');
  else if (act === 'eat') eatBest();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); ptr.down = false; });

// ---------------- update ----------------
function blockedAt(px, py) {
  for (const [ox, oy] of [[-4, -3], [4, -3], [-4, 2], [4, 2]]) if (!walkable(Math.floor((px + ox) / T), Math.floor((py + oy) / T))) return true;
  return false;
}
// slide around corners: when blocked, look up to 7px to each side for a gap (lines you up with 1-tile bridges)
function moveBy(dx, dy) {
  if (!blockedAt(G.p.x + dx, G.p.y)) G.p.x += dx;
  else if (dy === 0) for (let k = 1; k <= 7; k++) { if (!blockedAt(G.p.x + dx, G.p.y - k)) { G.p.y -= Math.min(k, Math.abs(dx)); break; } if (!blockedAt(G.p.x + dx, G.p.y + k)) { G.p.y += Math.min(k, Math.abs(dx)); break; } }
  if (!blockedAt(G.p.x, G.p.y + dy)) G.p.y += dy;
  else if (dx === 0) for (let k = 1; k <= 7; k++) { if (!blockedAt(G.p.x - k, G.p.y + dy)) { G.p.x -= Math.min(k, Math.abs(dy)); break; } if (!blockedAt(G.p.x + k, G.p.y + dy)) { G.p.x += Math.min(k, Math.abs(dy)); break; } }
}
function update(dt) {
  time += dt; swingCD -= dt; swingT += dt; tiredMsgT -= dt; pickPitchT -= dt; if (pickPitchT <= 0) pickPitch = 0;
  if (shakeT > 0) shakeT -= dt;
  let mx = 0, my = 0;
  const K = SET.keys;
  if (keys.has(K.left) || keys.has('arrowleft')) mx--; if (keys.has(K.right) || keys.has('arrowright')) mx++;
  if (keys.has(K.up) || keys.has('arrowup')) my--; if (keys.has(K.down) || keys.has('arrowdown')) my++;
  if (mx || my) { pending = null; walkTo = null; }
  let target = null, ripe = null;
  let foe = null;
  const tool = toolKind(), cm = SET.clickMove;
  if (ptr.down && !buildMode && foeAt(toWorld(ptr.x, ptr.y).x, toWorld(ptr.x, ptr.y).y)) {
    const w = toWorld(ptr.x, ptr.y), f = foeAt(w.x, w.y);
    const d = Math.hypot(f.x - G.p.x, f.y - G.p.y);
    if (tool === 'wand' && d < 150 * (1 + fx('wandRange') * .6)) castWand(f);
    else if (tool === 'bow' && d < 200) shootBow(f);
    else if ((tool === 'sword' || tool === 'pick') && d <= 26 + (f.r || 0)) foe = f; // a pickaxe fights too, just weakly
    else if (!tool) needTool('a tool', 'fight');
    else if (cm) { mx = f.x - G.p.x; my = f.y - G.p.y; }
  } else if (ptr.down && !buildMode) {
    const w = toWorld(ptr.x, ptr.y), k = resAt(w.x, w.y);
    if (k !== null) { if (tool === 'wand') castWand(resAim(k)); else if (tool !== 'pick') needTool('your pickaxe', 'mine'); else if (reachOf(k) <= 27) target = k; else if (cm) { mx = w.x - G.p.x; my = w.y - G.p.y; } }
    else if (tool === 'wand' && ptr.mouse) castWand({ x: w.x, y: w.y + 8, res: 1 }); // with a wand, a mouse click fires at the pointer
    else if (cm && Math.hypot(w.x - G.p.x, w.y - G.p.y) > 6) { mx = w.x - G.p.x; my = w.y - G.p.y; }
  } else if (pending && pending.kind === 'npc') {
    const n = G.npcs[pending.id], d = Math.hypot(n.x - G.p.x, n.y - G.p.y);
    if (d < 44 || (d < 90 && (pending.stuck || 0) > .3)) { ui.dlg = { id: pending.id, step: n.met ? 'talk' : 'intro', pick: Math.random() }; n.fresh = 0; n.met = 1; openStation('npc', pending.id); faceToward(n.x, n.y - 10); n.talk = 2; if (!n.met) { n.met = 1; G.stats.talked++; } pending = null; }
    else if ((pending.stuck || 0) > .6 || !cm) { toast(cm ? 'Can\'t reach them from here. Walk closer.' : 'Walk closer first.'); pending = null; }
    else { mx = n.x - G.p.x; my = n.y + 4 - G.p.y; }
  } else if (pending && (pending.kind === 'animal' || pending.kind === 'dg')) {
    const o = pending.a || pending.o, d = Math.hypot(o.x - G.p.x, o.y - G.p.y);
    if (d < 22 || (d < 70 && (pending.stuck || 0) > .3)) { if (pending.a && pending.hunt) { huntCritter(o); if (!critters.includes(o) || !ptr.down && (pending.hits || 0) > 6) pending = null; } else { if (pending.a) collectCritter(o); else dgUse(o); pending = null; } }
    else if ((pending.stuck || 0) > .6 || !cm) { toast(cm ? 'Can\'t reach it from here.' : 'Walk closer first.'); pending = null; }
    else { mx = o.x - G.p.x; my = o.y + 4 - G.p.y; }
  } else if (pending) {
    const s = pending.s, c = structCenter(s), { h } = sz(s.k);
    const goal = { x: c.x, y: (s.ty + h) * T + 8 };
    const dd = Math.hypot(goal.x - G.p.x, goal.y - G.p.y), near = Math.hypot(c.x - G.p.x, c.y - G.p.y) < (STRUCTS[s.k].walk ? 24 : 30) + h * 8 || cueReach(s); // if its click prompt is showing, you're close enough
    if (near || dd < 6 || (dd < 100 && (pending.stuck || 0) > .3)) {
      if (pending.kind === 'harvest') harvest(s); else interact(s);
      faceToward(c.x, c.y); pending = null;
    } else if ((pending.stuck || 0) > .6 || !cm) { toast(cm ? 'Can\'t reach it from here. Walk closer.' : 'Walk closer first.'); pending = null; }
    else { mx = goal.x - G.p.x; my = goal.y - G.p.y; }
  } else if (walkTo) {
    mx = walkTo.x - G.p.x; my = walkTo.y - G.p.y;
    if (Math.hypot(mx, my) < 4) { walkTo = null; mx = my = 0; }
  }
  if ((keys.has(K.action) || keys.has('j')) && heldItem()) useHeld();
  else if (keys.has(K.action) || keys.has('j')) {
    // what Space does depends on the tool in your hand; crops, animals and chests work with anything
    let wk = null; const k = G.dg ? null : nearestRes(), rp = G.dg ? null : nearestRipe(), nf = (tool === 'sword' || tool === 'pick') && nearestFoe(30), far = tool === 'wand' && nearestFoe(140 * (1 + fx('wandRange') * .6)), bf = tool === 'bow' && nearestFoe(190), dgo = G.dg && dgNear(24), an = !G.dg && nearestCritter(24);
    if (nf) foe = nf; else if (far) castWand(far); else if (bf) shootBow(bf); else if (dgo) { if (swingCD <= 0) { dgUse(dgo); swingCD = .4; } }
    else if (an) { if (swingCD <= 0) { collectCritter(an); swingCD = .4; } }
    else if (rp) ripe = rp; else if (tool === 'shovel') digTry(); else if (tool === 'drill') { heldAt = null; drillUse(); } else if (tool === 'wand' && !G.dg && (wk = resInRange(110)) !== null) castWand(resAim(wk)); else if (tool === 'wand') castWand(wandAim()); else if (k !== null) { if (tool === 'pick') target = k; else if (!nearestFoe(40)) needTool('your pickaxe', 'mine'); }
  }
  if (foe) attack(foe);
  else if (target !== null) swing(target);
  else if (ripe && swingCD <= 0) { harvest(ripe); swingCD = .25; }

  moving = false;
  if (mx || my) {
    const len = Math.hypot(mx, my), spd = 64 * (1 + (sprinting() && !walkTo && !pending ? SPRINT_SPEED : 0) + fx('speed') + (fx('astro') && !G.dg && ['space', 'void'].includes(landOfTile(G.p.x / T | 0, G.p.y / T | 0)?.b) ? fx('astro') : 0)) * (G.slowT > 0 ? .6 : 1) * dt, ox = G.p.x, oy = G.p.y;
    moveBy(mx / len * spd, my / len * spd);
    const prog = Math.hypot(G.p.x - ox, G.p.y - oy) < spd * .2;
    if (walkTo && prog) walkTo = null;
    if (pending) pending.stuck = prog ? (pending.stuck || 0) + dt : 0;
    if (swingT > .3) { if (Math.abs(mx) > .5) G.dir = Math.sign(mx); G.face = my < 0 && Math.abs(my) > Math.abs(mx) ? 'back' : 'front'; }
    if (!prog) { moving = true; walkAnim += dt; idleT = 0; if ((stepT -= dt) <= 0) { stepT = .28; dust(); } }
  }
  if (!moving) idleT += dt;

  // drops
  const mr = magnetR();
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.t += dt;
    if (d.z > 0 || d.vz > 0) { d.z += d.vz * dt; d.vz -= 280 * dt; if (d.z <= 0) { d.z = 0; d.vz = Math.abs(d.vz) > 30 ? -d.vz * .35 : 0; } }
    d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= .9; d.vy *= .9;
    if (d.t < .5) continue;
    const dx = G.p.x - d.x, dy = G.p.y - 8 - d.y, dist = Math.hypot(dx, dy);
    if (d.own) { if (d.own === 1) { if (dist > 24) d.own = 2; continue; } if (dist > 20) continue; d.own = 0; } // dropped by you: walk away, then come back to it
    const room = d.id === 'coin' || canAdd(d.id);
    if (room && dist < mr) { const a = Math.min(1, 260 / (dist + 30)) * 9; d.vx += dx / dist * a; d.vy += dy / dist * a; }
    if (room && dist < 7) {
      drops.splice(i, 1); pickPitch = Math.min(pickPitch + 1, 12); pickPitchT = .5;
      let n = d.n;
      if (d.id === 'coin') { n = gainCoins(d.n); Snd.coin(); } else { addItem(d.id, d.n); Snd.pick(pickPitch); G.stats.got[d.id] = (G.stats.got[d.id] || 0) + d.n; if (d.id === 'spiritOrb') for (let o = 0; o < d.n; o++) reveal('orb', 'spiritOrb', 'Spirit Orb', 'Open your bag and use it to level up, or for more hearts, energy or speed.'); }
      if (n) feedAdd(d.id, n); uiDirty(true);
    }
  }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; } if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= .95; } }
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; if (f.t > 1) floats.splice(i, 1); }
  for (let i = breakFx.length - 1; i >= 0; i--) if ((breakFx[i].t += dt) > .16) breakFx.splice(i, 1);
  for (let i = landReveal.length - 1; i >= 0; i--) if ((landReveal[i].t += dt) > 1.2) landReveal.splice(i, 1);
  for (const k in G.res) { // damped spring squash
    const r = G.res[k]; if (!r.sv && !r.sq) continue;
    r.sv += (-320 * (r.sq || 0) - 16 * r.sv) * dt; r.sq = (r.sq || 0) + r.sv * dt;
    if (Math.abs(r.sq) < .002 && Math.abs(r.sv) < .02) { r.sq = 0; r.sv = 0; }
    if (r.flash > 0) r.flash -= dt; if (r.showHp > 0) r.showHp -= dt;
  }
  spawnTick(dt); structTick(dt); farmTick(dt); fxTick(dt); questTick(dt); ambienceTick(dt); npcTick(dt); worldTick(dt); extraTick(dt);
  if (ui.mode === 'station' && ui.arg && ui.arg.k && Math.hypot(structCenter(ui.arg).x - G.p.x, structCenter(ui.arg).y - G.p.y) > 80) closeUI();
  if (ui.mode === 'station' && ui.tab === 'npc' && G.npcs[ui.arg] && Math.hypot(G.npcs[ui.arg].x - G.p.x, G.npcs[ui.arg].y - G.p.y) > 80) closeUI();
  hints(dt);
}
let stepAlt = false;
function dust() {
  const b = playerBiome(), col = b === 'snow' || b === 'winter' ? '#ffffff' : b === 'desert' ? '#f3d68e' : b === 'gloom' ? '#8a7aaa' : b === 'volcano' ? '#7a6a6a' : '#9be07a';
  stepAlt = !stepAlt; Snd.step(b, stepAlt);
  parts.push({ x: G.p.x - G.dir * 3, y: G.p.y, vx: -G.dir * 8, vy: -6, t: 0, life: .35, col, size: 1, g: 10 });
}

// ---------------- render ----------------
const shadows = {};
const white = new Map();
function whiteOf(c) {
  if (white.has(c)) return white.get(c);
  const w = document.createElement('canvas'); w.width = c.width; w.height = c.height; const x = w.getContext('2d');
  x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#fff'; x.fillRect(0, 0, w.width, w.height);
  white.set(c, w); return w;
}
const sprOf = r => Art.spr[r.t === 'flower' ? 'flower' + (r.v % 3) : r.t];
const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
let hoverK = null;

// text is drawn at screen resolution so numbers stay crisp at any zoom (the world itself is scaled up)
const rcam = { x: 0, y: 0 };
function wtext(text, wx, wy, col, align = 'center', k = 1) {
  const sx = Math.round((wx - rcam.x) * SC), sy = Math.round((wy - rcam.y) * SC), fs = Math.round(Math.max(11, SC * 6.5) * k);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `${fs}px "Game", monospace`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, Math.round(SC * 1.4)); ctx.strokeStyle = Art.OUT; ctx.strokeText(text, sx, sy); ctx.fillStyle = col; ctx.fillText(text, sx, sy);
  ctx.restore();
}
function render() {
  const vw = W / SC, vh = H / SC;
  const lead = moving ? 10 : 0;
  const tx = G.p.x + G.dir * lead - vw / 2, ty = G.p.y - 12 - vh / 2;
  cam.x += (tx - cam.x) * .1; cam.y += (ty - cam.y) * .1;
  let sx = 0, sy = 0; if (shakeT > 0) { sx = rand(-shakeA, shakeA); sy = rand(-shakeA, shakeA); } else shakeA = 0;
  const cx = camX() + Math.round(sx), cy = camY() + Math.round(sy); rcam.x = cx; rcam.y = cy;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = G.dg ? '#0c0812' : '#3a9fd8'; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(SC, 0, 0, SC, -cx * SC, -cy * SC);
  const x0 = Math.floor(cx / T) - 1, y0 = Math.floor(cy / T) - 1, x1 = Math.ceil((cx + vw) / T) + 1, y1 = Math.ceil((cy + vh) / T) + 2;

  if (G.dg) drawDungeon(x0, y0, x1, y1);
  else {
  // water: slow pixel waves (they catch orange light at sunrise and sunset)
  const ft = Math.floor(time * 1.5), tw = twilight(G.clock), waveCol = tw > .35 ? '#ffb87a' : '#5cb8ec';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (owned(x, y)) continue;
    const h = hash(x, y), ph = (h >> 3) % 8, k = (ft + ph) % 8;
    // the far lands float in space and in the void, not in the sea
    const sea = BIOMES[G.lands[landIdx(Math.max(0, Math.min(GW - 1, Math.floor(x / LS))), Math.max(0, Math.min(GH - 1, Math.floor(y / LS))))].b].sea;
    if (sea) {
      ctx.fillStyle = sea === 'space' ? '#0e1233' : '#1d1236'; ctx.fillRect(x * T, y * T, T, T);
      if (h % 4 === 0) { const tw = (Math.floor(time * 2) + h) % 9; ctx.fillStyle = sea === 'space' ? (tw < 2 ? '#ffffff' : '#8a93c8') : (tw < 2 ? '#e07bff' : '#5a3a8a'); ctx.fillRect(x * T + (h >> 5) % 15, y * T + (h >> 9) % 15, 1, 1); }
      if (sea === 'void' && h % 23 === 0) { ctx.fillStyle = 'rgba(184,132,255,.25)'; ctx.fillRect(x * T + (h >> 7) % 10, y * T + (h >> 11) % 12 + Math.round(Math.sin(time + h) * 2), 4, 1); }
      continue;
    }
    if (h % 5 === 0 && k < 5) { ctx.fillStyle = waveCol; ctx.fillRect(x * T + (h >> 6) % 10 + (k > 2 ? 1 : 0), y * T + (h >> 9) % 13, k < 3 ? 3 : 4, 1); }
    if (h % 31 === 0 && k === 0) { ctx.fillStyle = '#c9ecff'; ctx.fillRect(x * T + (h >> 11) % 14, y * T + (h >> 13) % 14, 1, 1); }
  }
  // ground + edges
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!owned(x, y)) continue;
    ctx.drawImage(Art.spr[BIOMES[landOfTile(x, y).b].ground + (hash(x, y) % 4)], x * T, y * T);
  }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!owned(x, y)) continue;
    const g = BIOMES[landOfTile(x, y).b].ground, s = !owned(x, y + 1);
    if (s) {
      ctx.drawImage(Art.spr['cliff_' + g], x * T, (y + 1) * T);
      const fo = (Math.floor(time * 2) + x) % 4;
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x * T + fo * 2, (y + 1) * T + 6, T - fo * 3, 1);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x * T, (y + 1) * T + 7, T, 1);
    }
    ctx.fillStyle = Art.OUT;
    if (!owned(x, y - 1)) ctx.fillRect(x * T, y * T - 1, T, 1);
    if (!owned(x - 1, y)) ctx.fillRect(x * T - 1, y * T, 1, T + (s ? 6 : 0));
    if (!owned(x + 1, y)) ctx.fillRect((x + 1) * T, y * T, 1, T + (s ? 6 : 0));
  }
  // soil under plots, and bridges over the water
  for (const s of G.structs) if (s.k === 'plot') ctx.drawImage(s.wet ? Art.spr.soilWet : Art.spr.soil, s.tx * T, s.ty * T);
  for (const s of G.structs) if (s.k === 'bridge') {
    const by = s.born && time >= s.born && time - s.born < .3 ? Math.round((1 - ease.out((time - s.born) / .3)) * -6) : 0;
    ctx.drawImage(Art.spr.bridge, s.tx * T, s.ty * T + by);
    if (!walkable(s.tx, s.ty - 1)) { ctx.fillStyle = '#5c3520'; ctx.fillRect(s.tx * T, s.ty * T + 2, T, 1); }
  }
  // land reveal sweep
  for (const r of landReveal) {
    const lx = (r.i % GW) * LS * T, ly = (r.i / GW | 0) * LS * T, S = LS * T, a = ease.out(Math.min(1, r.t / 1.2));
    ctx.fillStyle = `rgba(255,255,255,${(1 - a) * .7})`; ctx.fillRect(lx, ly, S, S);
  }
  // buyable land outlines (only while the Lands tab is open)
  if (showLands()) for (let i = 0; i < G.lands.length; i++) {
    if (!landBuyable(i)) continue;
    const lx = (i % GW) * LS * T, ly = (i / GW | 0) * LS * T, S = LS * T, off = Math.floor(time * 8) % 8;
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let p = off; p < S; p += 8) { ctx.fillRect(lx + p, ly + 2, 4, 1); ctx.fillRect(lx + p, ly + S - 3, 4, 1); ctx.fillRect(lx + 2, ly + p, 1, 4); ctx.fillRect(lx + S - 3, ly + p, 1, 4); }
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(lx + 3, ly + 3, S - 6, S - 6);
  }
  }

  if (!G.dg) { drawHoles(); drawLures(); }
  // sortable objects
  const objs = [];
  if (!G.dg) {
  for (const k in G.res) { const x = k % WT, y = k / WT | 0; if (x < x0 || x > x1 || y < y0 || y > y1) continue; objs.push({ y: (y + 1) * T - 2, k: 'r', id: +k, x, ty: y }); }
  for (const s of G.structs) if (s.k !== 'bridge') objs.push({ y: (s.ty + sz(s.k).h) * T - (s.k === 'plot' ? 6 : 1), k: 's', s });
  }
  for (const f of foes) objs.push({ y: f.y, k: 'f', f });
  for (const c of critters) objs.push({ y: c.y, k: 'c', c });
  if (!G.dg) for (const g of bugs) if (groundBug(g)) objs.push({ y: g.y, k: 'b', g });
  for (const o of dgObjs) objs.push({ y: o.y, k: 'o', o });
  for (const d of drops) objs.push({ y: d.y, k: 'd', d });
  objs.push({ y: G.p.y, k: 'p' });
  if (!G.dg) for (const id in G.npcs) if (G.npcs[id].here) objs.push({ y: G.npcs[id].y, k: 'n', id });
  if (!G.dg && showLands()) for (let i = 0; i < G.lands.length; i++) if (landBuyable(i)) objs.push({ y: signRect(i).y + 30, k: 'sign', i });
  objs.sort((a, b) => a.y - b.y);

  // directional shadows (sun moves across the sky)
  const sunX = G.clock > .25 && G.clock < .78 ? -Math.cos((G.clock - .25) / .53 * Math.PI) : 0;
  const so = Math.round(sunX * 5), stretch = 1 + Math.abs(sunX) * 1.1;
  ctx.globalAlpha = isNight() ? .5 : 1;
  for (const o of objs) {
    if (o.k === 'r') { const r = G.res[o.id], big = TALL[r.t] || !RES[r.t].soft, sh = shadows[big ? 'm' : 's'], w = Math.round(sh.width * (big ? stretch : 1)); ctx.drawImage(sh, o.x * T + 8 - w / 2 - so, (o.ty + 1) * T - sh.height + 1, w, sh.height); }
    else if (o.k === 's' && o.s.k !== 'plot') { const b = structBase(o.s), sw = sz(o.s.k).w, sh = shadows[sw > 1 ? 'l' : 's'], w = Math.round(sh.width * stretch); ctx.drawImage(sh, b.x - w / 2 - so, b.y - sh.height + 1, w, sh.height); }
    else if (o.k === 'd') ctx.drawImage(shadows.s, Math.round(o.d.x) - 5, Math.round(o.d.y) + 2);
    else if (o.k === 'c') ctx.drawImage(shadows.m, Math.round(o.c.x) - 8, Math.round(o.c.y) - 3);
    else if (o.k === 'f') { const w = Math.round((o.f.boss ? 30 : 14) * stretch); ctx.drawImage(shadows[o.f.boss ? 'l' : 'm'], Math.round(o.f.x) - w / 2 - so, Math.round(o.f.y) - 3, w, o.f.boss ? 8 : 5); }
    else if (o.k === 'p') { const w = Math.round(14 * stretch); ctx.drawImage(shadows.m, Math.round(G.p.x) - w / 2 - so, Math.round(G.p.y) - 3, w, 5); }
  }
  ctx.globalAlpha = 1;
  hoverK = !buildMode && !isTouch ? resAt(toWorld(ptr.x, ptr.y).x, toWorld(ptr.x, ptr.y).y) : null;
  for (const o of objs) {
    if (o.k === 'r') drawRes(o.id);
    else if (o.k === 's') drawStruct(o.s);
    else if (o.k === 'd') { const d = o.d, bob = d.z ? 0 : Math.round(Math.sin(time * 4 + d.ph) * 1.2); Art.spr['i_' + d.id] && ctx.drawImage(Art.spr['i_' + d.id], Math.round(d.x) - 7, Math.round(d.y - d.z) - 9 + bob); }
    else if (o.k === 'p') drawPlayer();
    else if (o.k === 'sign') drawSign(o.i);
    else if (o.k === 'n') drawNpc(o.id);
    else if (o.k === 'f') drawFoe(o.f);
    else if (o.k === 'c') drawCritter(o.c);
    else if (o.k === 'b') drawBug(o.g);
    else if (o.k === 'o') drawDgObj(o.o);
  }
  drawShots(); drawBombs(); drawDisaster(); if (!G.dg) drawLost(); drawBugs();
  for (const b of breakFx) { const a = b.t / .16, sc = 1 + a * .25; ctx.save(); ctx.globalAlpha = 1 - a; ctx.translate(b.x, b.y); ctx.scale(sc, sc); ctx.drawImage(whiteOf(b.spr), -Math.floor(b.spr.width / 2), -b.spr.height); ctx.restore(); }
  for (const p of parts) {
    const a = Math.max(0, 1 - p.t / p.life);
    if (p.ring) { const r = Math.round(p.ring * ease.out(p.t / p.life)); ctx.globalAlpha = a; ctx.fillStyle = p.col; for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; ctx.fillRect(Math.round(p.x + Math.cos(an) * r), Math.round(p.y + Math.sin(an) * r * .6), 1, 1); } continue; }
    ctx.globalAlpha = p.smoke ? a * .7 : a; ctx.fillStyle = p.col; const s = p.smoke ? p.size + Math.floor(p.t * 2) : p.size;
    ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
  }
  ctx.globalAlpha = 1;
  if (!G.dg) drawBoostReach();
  if (buildMode) drawGhost();
  drawCarry();

  // lighting, then weather on top, then UI-ish marks
  const L = applyLighting(cx, cy);
  drawBolts();
  if (!G.dg) drawWeather();
  const hk = hoverK ?? (keys.size ? nearestRes() : null);
  if (hk !== null && G.res[hk] && reachOf(hk) <= 27) brackets(hk, '#ffffff'); // only once it's in reach
  for (const f of floats) {
    if (!SET.nums && /^[+-]?\d/.test(f.text)) continue;
    const a = f.t < .7 ? 1 : 1 - (f.t - .7) / .3, p = ease.out(Math.min(1, f.t / .6)), pop = f.t < .12 ? 1 + (1 - f.t / .12) * .4 : 1;
    ctx.globalAlpha = a; wtext(f.text, f.x, f.y - p * 12, f.col, 'center', pop);
  }
  ctx.globalAlpha = 1;
  drawCue(); drawBarks();
  disasterOverlay();
  if (WX.flash > .7 && SET.flash) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(0, 0, W, H); }
}

function drawRes(k) {
  const r = G.res[k], s = sprOf(r), x = k % WT, y = k / WT | 0;
  let sc = 1;
  if (r.born > 0) { const a = (time - r.born) / .4; if (a < 1) sc = Math.max(.05, ease.back(a)); }
  const sq = r.sq || 0, bx = x * T + 8, by = (y + 1) * T + 1;
  const sway = TALL[r.t] ? Math.sin(time * 1.6 + x * .7 + y * .3) * (.02 + WX.rain * .05) : 0;
  ctx.save(); ctx.translate(bx + Math.round(sq * 6 * (r.lean || 1)), by);
  ctx.transform(1, 0, sway, 1, 0, 0);
  ctx.scale(sc * (1 - sq), sc * (1 + sq));
  ctx.drawImage(r.flash > 0 ? whiteOf(s) : s, -Math.floor(s.width / 2), -s.height);
  ctx.restore();
  if (r.showHp > 0 && r.hp < RES[r.t].hp) {
    const w = 14, f = Math.max(0, r.hp / RES[r.t].hp), top = by - s.height - 5;
    ctx.globalAlpha = Math.min(1, r.showHp * 3);
    ctx.fillStyle = Art.OUT; ctx.fillRect(bx - w / 2 - 1, top - 1, w + 2, 4);
    ctx.fillStyle = '#4a3a5a'; ctx.fillRect(bx - w / 2, top, w, 2);
    ctx.fillStyle = f > .5 ? '#7bdc69' : f > .25 ? '#ffd23f' : '#e8455a'; ctx.fillRect(bx - w / 2, top, Math.ceil(w * f), 2);
    ctx.globalAlpha = 1;
  }
}
// a plain crate the size of the building, used only if its picture is somehow missing
const standIns = {};
function structStandIn(s) {
  const d = sz(s.k), k = d.w + 'x' + d.h; if (standIns[k]) return standIns[k];
  const c = Art.mk(d.w * T, d.h * T + 4); c.r(1, 4, d.w * T - 2, d.h * T, '#8a5a32'); c.r(1, 4, d.w * T - 2, 3, '#a0673a'); c.r(3, 9, d.w * T - 6, 2, '#5e3a1e'); Art.outline(c);
  return (standIns[k] = c.c);
}
function drawStruct(s) {
  const b = structBase(s), bx = b.x, by = b.y;
  let dy = 0, sq = 0;
  if (s.born && time >= s.born && time - s.born < .45) { const a = (time - s.born) / .45; dy = -Math.round((1 - ease.bounce(a)) * 14); if (a > .5 && a < .75) sq = .08; }
  if (s.k === 'plot') {
    const st = cropStage(s); if (st < 0) return;
    const sp = Art.spr[`crop_${s.crop.c}_${st}`];
    let pop = 1; if (s.pop && time - s.pop < .3) pop = ease.back((time - s.pop) / .3);
    const sway = Math.sin(time * 2 + s.tx) * .03 * (1 + WX.rain * 2);
    ctx.save(); ctx.translate(bx, by - 2); ctx.transform(1, 0, sway, 1, 0, 0); ctx.scale(pop, pop); ctx.drawImage(sp, -(sp.width >> 1), -sp.height); ctx.restore();
    if (st === 3) { const blink = Math.floor(time * 3) % 2; if (blink) { ctx.fillStyle = '#fff29a'; ctx.fillRect(bx + 5, by - 20, 1, 1); ctx.fillRect(bx - 6, by - 14, 1, 1); } }
    return;
  }
  const working = s.q && s.q.length;
  if (working) sq += Math.sin(time * 10) * .015;
  const sp = Art.spr[sprKey(s)] || Art.spr[s.k] || structStandIn(s); // never let one missing picture stop the rest being drawn
  if (s.k === 'rune' && s.pop && time - s.pop < .25) sq -= .12 * (1 - (time - s.pop) / .25);
  if (s.k === 'chest' && !s.opened) sq += Math.max(0, Math.sin(time * 5 + s.tx)) * .04;
  ctx.save(); ctx.translate(bx, by + dy);
  if (s.k === 'banner') ctx.transform(1, 0, Math.sin(time * 2.4 + s.tx) * .04, 1, 0, 0);
  ctx.scale(1 + sq, 1 - sq); ctx.drawImage(sp, -Math.floor(sp.width / 2), -sp.height);
  const fr = Math.floor(time * 9 + s.tx) % 3;
  const att = (a, dy) => ctx.drawImage(a, -(a.width >> 1), -sp.height - dy); // flames and blades sit on top, centred
  if (s.k === 'campfire') att(Art.spr['flame' + fr], 8);
  if (s.k === 'torch') att(Art.spr['flameS' + fr], 3);
  if (s.k === 'brazier' && s.litT > 0) att(Art.spr['flame' + fr], 2);
  if (s.k === 'sentry' || s.k === 'ward') { ctx.globalAlpha = .35 + Math.sin(time * 3 + s.tx) * .2; ctx.drawImage(whiteOf(sp), -Math.floor(sp.width / 2), -sp.height); ctx.globalAlpha = 1; }
  if (s.k === 'windmill') att(Art.spr['blades' + (Math.floor(time * (working ? 8 : 2.5)) % 2)], 10);
  ctx.restore();
  if (s.k === 'campfire' && Math.random() < .15) parts.push({ x: bx + rand(-3, 3), y: by - 14, vx: rand(-6, 6), vy: -22, t: 0, life: .7, col: '#ffb347', size: 1, g: -6 });
  structExtra(s, bx, by, sp); boostDraw(s, bx, by, sp);
  if (STRUCTS[s.k].kind === 'rod' && s.store && storeCount(s)) { // a little bubble shows the rod has loot to collect
    const id = Object.keys(s.store)[0], top = by - sp.height - 18 + Math.round(Math.sin(time * 3 + s.tx) * 1.5);
    ctx.fillStyle = Art.OUT; ctx.fillRect(bx - 9, top - 1, 18, 17); ctx.fillStyle = '#fff7e8'; ctx.fillRect(bx - 8, top, 16, 15); ctx.fillRect(bx - 1, top + 15, 3, 2);
    ctx.drawImage(Art.spr['i_' + id], bx - 7, top);
  }
  if (working) {
    const r = RECIPES[s.q[0]], icon = Art.spr['i_' + r.out], top = by - sp.height - 20;
    ctx.drawImage(icon, bx - 7, top + Math.round(Math.sin(time * 3) * 1.5));
    ctx.fillStyle = Art.OUT; ctx.fillRect(bx - 11, top + 15, 22, 4);
    ctx.fillStyle = '#4a3a5a'; ctx.fillRect(bx - 10, top + 16, 20, 2);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(bx - 10, top + 16, Math.round(20 * Math.min(1, s.t / r.t)), 2);
    if (s.q.length > 1) wtext('x' + s.q.length, bx + 9, top + 7, '#ffffff', 'left', .8);
  }
}
function drawPlayer() {
  const w = G.ward, f = moving ? Math.floor(walkAnim / .13) % 4 : 0;
  const swinging = swingT < .22;
  const sp = Chars.get(w.skin, G.face || 'front', swinging ? 'swing' : f, w.hat, w.face, w.shirt, w.back);
  const px = Math.round(G.p.x), py = Math.round(G.p.y);
  // squash & stretch: idle breath, walk bounce, swing punch
  let sx = 1, sy = 1, oy = 0;
  if (swinging) { const a = swingT / .22, k = a < .3 ? -a / .3 : Math.sin((a - .3) / .7 * Math.PI); sx = 1 + k * .08; sy = 1 - k * .08; }
  else if (moving) { const ph = walkAnim / .13 * Math.PI; oy = -Math.round(Math.abs(Math.sin(ph)) * 1.4); const st = Math.abs(Math.cos(ph)); sx = 1 + st * .03; sy = 1 - st * .03; }
  else { const b = Math.sin(idleT * 2.6) * .025; sx = 1 - b; sy = 1 + b; }
  const dir = G.dir || 1, back = G.face === 'back';
  const pick = () => {
    if (!swinging) return;
    const a = swingT / .22;
    if (swingWep === 'bow') { const b = Art.spr['bow_' + G.bow]; ctx.save(); ctx.translate(px + dir * 7, py - 13); if (dir < 0) ctx.scale(-1, 1); ctx.drawImage(b, -4, -7); ctx.restore(); return; } // a bow is held out, not swung
    const ang = (a < .3 ? -2.3 - a * 1 : -2.6 + ease.out((a - .3) / .7) * 3.6) * dir;
    const wep = swingWep === 'bow' ? Art.spr['bow_' + G.bow] : swingWep === 'shovel' ? Art.spr['shovel_' + G.shovel] : swingWep === 'drill' ? Art.spr.drill : swingWep === 'wand' ? Art.spr['i_wand_' + G.wand] : swingWep && G.sword !== 'none' ? Art.spr['sword_' + G.sword] : Art.spr['pick_' + G.tool];
    ctx.save(); ctx.translate(px + dir * 5, py - 15); ctx.rotate(ang); if (dir < 0) ctx.scale(-1, 1);
    ctx.drawImage(wep, -2, -12); ctx.restore();
    if (swingWep === true && a > .3 && a < .8) { ctx.globalAlpha = .5 * (1 - a); ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const an = (-1.6 + i * .45) * dir; ctx.fillRect(Math.round(px + dir * 3 + Math.cos(an - Math.PI / 2 * dir) * 16), Math.round(py - 13 + Math.sin(an - Math.PI / 2 * dir) * 12), 2, 2); } ctx.globalAlpha = 1; }
  };
  const blink = G.iT > 0 && Math.floor(G.iT * 14) % 2;
  drawShapes(true);
  const shp = G.shield !== 'none' && Art.spr['i_shield_' + G.shield];
  if (shp && !back) { ctx.save(); ctx.translate(px - dir * 5, py - 8 + oy); if (dir < 0) ctx.scale(-1, 1); ctx.drawImage(shp, -7, -7); ctx.restore(); } // on the far arm, behind you
  if (back) pick();
  const held = !swinging && toolIcon(toolOf()), heldSp = held && Art.spr[held.startsWith('wand_') ? 'i_' + held : held];
  // facing away: the held item is drawn first, sticking up over your shoulder from behind
  if (heldSp && back) { ctx.save(); ctx.translate(px + dir * 6, py - 12 + oy); ctx.rotate(-.35 * dir); if (dir < 0) ctx.scale(-1, 1); ctx.drawImage(heldSp, -3, -12); ctx.restore(); }
  ctx.save(); ctx.translate(px, py + 1 + oy); if (moving && !swinging) ctx.transform(1, 0, -dir * .06, 1, 0, 0); ctx.scale(dir * sx, sy);
  if (!blink) ctx.drawImage(G.hurtT > 0 ? whiteOf(sp) : sp, -(sp.width >> 1), -sp.height + 1); ctx.restore();
  if (!back) pick();
  if (shp && back) { ctx.save(); ctx.translate(px, py - 10 + oy); ctx.drawImage(shp, -7, -7); ctx.restore(); } // slung on your back
  if (heldSp && !back) { const sp2 = heldSp; ctx.save(); ctx.translate(px + dir * 6, py - 10 + oy); ctx.rotate(-.5 * dir); if (dir < 0) ctx.scale(-1, 1); ctx.drawImage(sp2, -3, -11); ctx.restore(); }
  drawShapes(false);
}
function drawSign(i) {
  const r = signRect(i), p = priceNow(), ok = G.coins >= p, bob = Math.round(Math.sin(time * 3 + i) * 1.5);
  const y = r.y + bob;
  ctx.fillStyle = '#7a4a28'; ctx.fillRect(r.x + 17, y + 14, 3, 14);
  ctx.fillStyle = Art.OUT; ctx.fillRect(r.x, y, r.w, r.h); ctx.fillRect(r.x - 1, y + 1, r.w + 2, r.h - 2);
  ctx.fillStyle = ok ? '#ffd23f' : '#c4844d'; ctx.fillRect(r.x + 1, y + 1, r.w - 2, r.h - 2);
  ctx.fillStyle = ok ? '#fff08a' : '#e0b07a'; ctx.fillRect(r.x + 1, y + 1, r.w - 2, 1);
  ctx.drawImage(Art.spr.i_coin, r.x + 1, y + 1);
  wtext(String(p), r.x + 15, y + 8, '#ffffff', 'left', .85); if (0) ctx.fillText(String(p), r.x + 15, y + 11);
}
function brackets(k, col) {
  const s = sprOf(G.res[k]), x = (k % WT) * T + 8, by = ((k / WT | 0) + 1) * T + 1;
  const pd = s.pad || 0, sw = s.width - pd * 2, shh = s.height - pd;
  const p = Math.round((Math.sin(time * 6) + 1) * .8), l = x - Math.floor(sw / 2) - p - 1, r = x + Math.ceil(sw / 2) + p, t = by - shh - p - 1, b = by + p;
  ctx.fillStyle = col;
  for (const [cx, cy, dx, dy] of [[l, t, 1, 1], [r, t, -1, 1], [l, b, 1, -1], [r, b, -1, -1]]) { ctx.fillRect(Math.min(cx, cx + dx * 3), cy, 4, 1); ctx.fillRect(cx, Math.min(cy, cy + dy * 3), 1, 4); }
}
function ghostPos() { const w = toWorld(ptr.x, ptr.y), { w: sw, h: sh } = sz(buildMode); return { tx: Math.round(w.x / T - sw / 2), ty: Math.round(w.y / T - sh / 2) }; }
function drawGhost() {
  const g = ghostPos(), { w, h } = sz(buildMode), ok = canPlace(buildMode, g.tx, g.ty) && (gCarry || hasAll(costOf(buildMode)));
  const sp = Art.spr[buildMode === 'plot' ? 'soil' : buildMode === 'landfill' ? 'grass0' : buildMode];
  if (STRUCTS[buildMode].water) { // show where the water ring is
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (let y = g.ty - 4; y <= g.ty + 4; y++) for (let x = g.tx - 4; x <= g.tx + 4; x++) if (landOwned(x, y) && !owned(x, y) && !occAt(x, y)) ctx.fillRect(x * T + 6, y * T + 6, 4, 4);
  }
  ctx.fillStyle = ok ? 'rgba(123,220,105,.35)' : 'rgba(232,69,90,.4)'; ctx.fillRect(g.tx * T, g.ty * T, w * T, h * T);
  ctx.fillStyle = ok ? '#7bdc69' : '#e8455a';
  ctx.fillRect(g.tx * T, g.ty * T, w * T, 1); ctx.fillRect(g.tx * T, (g.ty + h) * T - 1, w * T, 1); ctx.fillRect(g.tx * T, g.ty * T, 1, h * T); ctx.fillRect((g.tx + w) * T - 1, g.ty * T, 1, h * T);
  ctx.globalAlpha = .7 + Math.sin(time * 6) * .1;
  ctx.drawImage(sp, (g.tx + w / 2) * T - Math.floor(sp.width / 2), (g.ty + h) * T + (['plot', 'bridge', 'landfill'].includes(buildMode) ? 0 : 1) - sp.height);
  ctx.globalAlpha = 1;
}
