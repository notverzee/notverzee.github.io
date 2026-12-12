// Twechon's Forager — a fairer map and more to do in the Grassland.
// The middle Grassland is smaller now so the other biomes get more lands, and grass lands gain Honey Trees,
// Beehives and Wishing Wells. Loaded after data.js, before the game reads the tables.

(() => {
  const D = DATA, { ITEMS, RECIPES, STRUCTS, RES, BIOMES } = D;
  // the new layout of the 9x9 map: far lands round the edge as before; inside, Grassland keeps the middle 3x3
  // and the Frozen North, Volcano, Gloom Marsh and Desert each reach further in.
  const old = D.biomeAt, GW = D.GW, GH = D.GH;
  D.biomeAt = (x, y) => {
    if (y === 0 || y === GH - 1 || x === 0 || x === GW - 1) return old(x, y); // the far-land ring stays put
    if (x >= 3 && x <= 5 && y >= 3 && y <= 5) return 'grass';
    if (y <= 1 || (y === 2 && x >= 2 && x <= 5)) return 'winter';
    if (y >= GH - 2 || (y === GH - 3 && x >= 3 && x <= 6)) return 'volcano';
    if (x <= 2) return 'gloom';
    return 'desert';
  };
  // Grassland extras
  Object.assign(ITEMS, {
    honey: { name: 'Honey', desc: 'Sweet and sticky. Restores energy and half a heart.', food: 12, heal: 1, sweet: 1, sell: 6 },
    beeswax: { name: 'Beeswax', desc: 'Used to build Beehives. Sells well.', sell: 5 },
    honeyCake: { name: 'Honey Cake', desc: 'A golden cake. Restores lots of energy and two hearts.', food: 40, heal: 4, sweet: 1, sell: 22 },
  });
  RES.honeyTree = { name: 'Honey Tree', hp: 6, xp: 4, drops: [['wood', 1, 2], ['honey', 1, 2, .7], ['beeswax', 1, 1, .35]], coin: .12 };
  BIOMES.grass.weights.honeyTree = 7;
  RECIPES.honeyCake = { out: 'honeyCake', n: 1, in: { honey: 2, wheat: 2 }, t: 5 };
  STRUCTS.furnace.recipes.push('honeyCake');
  // the economy pass: rare finds and late-game materials were worth too little to sell and too cheap to buy.
  // Values roughly follow how hard each one is to get (rock strength, how late it appears, what goes into it).
  const PRICE = {
    goldOre: 8, goldBar: 18, silverOre: 10, silverBar: 26, crystal: 35, amethyst: 45, obsidian: 20, shadeShard: 35, frostShard: 22,
    voidOre: 55, voidBar: 150, shadowEssence: 20, emerald: 80, moonstone: 45, starShard: 110, stardust: 25, meteorite: 60,
    voidShard: 70, nullDust: 35, voidEssence: 45, alienGoo: 40, stormCell: 60, fossil: 150, truffle: 30,
    voidIngot: 380, starAlloy: 330, spiritOrb: 250, greaterOrb: 1500,
    glimmerOre: 400, runeOre: 900, aetherOre: 1800, celestium: 4000,
  };
  for (const [id, v] of Object.entries(PRICE)) if (ITEMS[id] && (ITEMS[id].sell || 0) < v) ITEMS[id].sell = v;
  // minting at the Forge stays a little better than selling the bars
  if (RECIPES.coinsIron) RECIPES.coinsIron.n = 12, RECIPES.coinsIron.label = '12 Coins';
  if (RECIPES.coinsGold) RECIPES.coinsGold.n = 22, RECIPES.coinsGold.label = '22 Coins';
  if (RECIPES.coinsSilver) RECIPES.coinsSilver.n = 32, RECIPES.coinsSilver.label = '32 Coins';
  Object.assign(STRUCTS, {
    beehive: { cat: 'farm', name: 'Beehive', w: 1, h: 1, kind: 'beehive', cost: { wood: 12, beeswax: 3 }, desc: 'Bees make Honey (and now and then Beeswax). Flowers nearby make them faster.' },
    well: { cat: 'none', name: 'Wishing Well', w: 2, h: 2, kind: 'well', hidden: 1, cost: {}, desc: 'Toss in a coin once a day and make a wish.' },
    picnic: { cat: 'none', name: 'Picnic Blanket', w: 2, h: 1, kind: 'picnic', hidden: 1, cost: {}, desc: 'Someone left their lunch behind.' },
    oldCart: { cat: 'none', name: 'Abandoned Cart', w: 2, h: 1, kind: 'cart', hidden: 1, cost: {}, desc: 'A broken cart. Something might still be inside.' },
    fairyRing: { cat: 'none', name: 'Fairy Ring', w: 2, h: 2, kind: 'fairy', hidden: 1, walk: 1, cost: {}, desc: 'A ring of mushrooms that glows at night. Visit it after dark for a blessing.' },
    wildHive: { cat: 'none', name: 'Wild Beehive', w: 1, h: 1, kind: 'beehive', hidden: 1, cost: {}, desc: 'A hive of wild bees. They make honey you can collect.' },
  });
})();

// every new save turns or mirrors the map at random, so the biomes sit in different places each time
function mapSym(s, x, y) { const c = (DATA.GW - 1) / 2; let dx = x - c, dy = y - c; if (s & 4) dx = -dx; for (let r = 0; r < (s & 3); r++) [dx, dy] = [-dy, dx]; return [dx + c, dy + c]; }
// older saves keep the lands they own, but the lands they haven't bought follow the new map
function meadowEnsure(g) {
  if (!Array.isArray(g.lands)) return;
  if (!g.layout2) { g.lands.forEach((l, i) => { if (!l.o) l.b = DATA.biomeAt(i % DATA.GW, i / DATA.GW | 0); }); g.layout2 = 1; }
  if (g.mapSym === undefined) {
    const fresh = g.lands.filter(l => l.o).length <= 1;
    g.mapSym = fresh ? Math.floor(Math.random() * 8) : 0;
    if (g.mapSym) g.lands.forEach((l, i) => { if (!l.o) { const [x, y] = mapSym(g.mapSym, i % DATA.GW, i / DATA.GW | 0); l.b = DATA.biomeAt(x, y); } });
  }
}

// ---------------- Beehives ----------------
const HIVE_RATE = 70, HIVE_CAP = 8;
function hiveTick(dt) {
  for (const s of G.structs) {
    if (STRUCTS[s.k].kind !== 'beehive') continue;
    s.store = s.store || {}; const n = (s.store.honey || 0) + (s.store.beeswax || 0); if (n >= HIVE_CAP) continue;
    // flowers and flowerpots within 3 tiles speed the bees up
    let fl = 0; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const k = (s.ty + y) * WT + s.tx + x, r = G.res[k]; if (r && r.t === 'flower') fl++; const o = occAt(s.tx + x, s.ty + y); if (o > 0 && G.structs[o - 1].k === 'flowerpot') fl++; }
    s.wt = (s.wt || 0) + dt * (1 + Math.min(1.5, fl * .25) + fx('hiveFast'));
    if (s.wt < HIVE_RATE) continue; s.wt = 0;
    const id = Math.random() < fx('jelly') ? 'royalJelly' : Math.random() < .2 ? 'beeswax' : 'honey'; s.store[id] = (s.store[id] || 0) + 1;
    const c = structCenter(s); for (let i = 0; i < 5; i++) puff(c.x, c.y - 10, '#ffd23f', 20, .5, 1);
  }
}
function collectHive(s) {
  const st = s.store || {}, ids = Object.keys(st).filter(k => st[k]);
  if (!ids.length) { toast('The bees are still busy. Flowers nearby help them.'); Snd.click(); return; }
  for (const id of ids) { const left = addItem(id, st[id]); if (st[id] - left) feedAdd(id, st[id] - left); if (left) st[id] = left; else delete st[id]; }
  Snd.pick(5); save();
}

// ---------------- Wishing Wells ----------------
const wishCost = () => Math.max(20, Math.round(landPrice(G.bought) * .05 / 5) * 5);
const WISHES = [
  [30, () => ({ coins: wishCost() * 3 }), 'Coins rain up from the water!'],
  [16, () => ({ items: { [['amethyst', 'emerald', 'crystal'][irand(0, 2)]]: 2 } }), 'Something glints in the bucket.'],
  [14, () => ({ items: { [['potSwift', 'potLuck', 'potStrength', 'potIron'][irand(0, 3)]]: 1 } }), 'A little bottle floats up.'],
  [14, () => ({ items: { honey: 3, flower: 4 } }), 'The well smells of summer.'],
  [12, () => ({ items: { goldBar: 2, silverBar: 2 } }), 'Old treasure from the bottom!'],
  [10, () => ({ coins: wishCost() }), 'Your coin comes back to you. Lucky!'],
  [4, () => ({ items: { spiritOrb: 1 } }), 'A Spirit Orb rises from the well!'],
];
function wishAt(s) {
  if (s.wished === G.day) { toast('You already made a wish here today. Come back tomorrow.'); Snd.click(); return; }
  const c = wishCost(); if (G.coins < c) { toast(`A wish costs ${c} coins.`); Snd.err(); return; }
  G.coins -= c; s.wished = G.day;
  const tot = WISHES.reduce((a, w) => a + w[0], 0); let r = Math.random() * tot, w = WISHES[0];
  for (const x of WISHES) { r -= x[0]; if (r <= 0) { w = x; break; } }
  const p = w[1](), cc = structCenter(s), parts = [];
  for (let i = 0; i < 16; i++) puff(cc.x, cc.y - 8, i % 2 ? '#8fe6fb' : '#ffffff', 50, .7, 2, -20);
  if (p.coins) { const g = gainCoins(p.coins); feedAdd('coin', g); parts.push(`${fmtN(g)} coins`); Snd.coin(); }
  for (const [id, n] of Object.entries(p.items || {})) { const left = addItem(id, n); for (let i = 0; i < left; i++) spawnDrop(id, 1, cc.x, cc.y - 10, true); feedAdd(id, n - left); parts.push(`${n} ${ITEMS[id].name}`); }
  Snd.quest(); banner(w[2], parts.join(', ')); save();
}
// a new grass land may come with something to find: the first one always does, later ones about half the time
const GRASS_FINDS = [['well', 16], ['picnic', 24], ['oldCart', 24], ['fairyRing', 18], ['wildHive', 18]];
function placeGrassFind(i) {
  if (G.puz.grassFound && Math.random() > .7) return false;
  const opts = GRASS_FINDS.filter(([k]) => !(k === 'well' && G.structs.filter(s => s.k === 'well').length >= 2) && !(k === 'fairyRing' && G.structs.some(s => s.k === 'fairyRing')));
  const tot = opts.reduce((a, o) => a + o[1], 0); let r = Math.random() * tot, k = opts[0][0];
  for (const [kk, w] of opts) { r -= w; if (r <= 0) { k = kk; break; } }
  if (k === 'well') return placeWell(i, true);
  const cx = (i % GW) * LS + 5, cy = (i / GW | 0) * LS + 5;
  for (const [x, y] of [[0, 0], [2, -2], [-2, 2], [3, 1], [-3, -1]]) {
    const s = putStruct(k, cx + x, cy + y, { found: 1, store: k === 'wildHive' ? { honey: 3 } : undefined });
    if (s) { G.puz.grassFound = 1; setTimeout(() => banner(`A ${STRUCTS[k].name}`, STRUCTS[k].desc), 2600); return true; }
  }
  return false;
}
function placeWell(i, forced) {
  if (!forced) return placeGrassFind(i);
  const cx = (i % GW) * LS + 5, cy = (i / GW | 0) * LS + 5;
  for (const [x, y] of [[0, 0], [2, -2], [-2, 2], [3, 1], [-3, -1]]) {
    const s = putStruct('well', cx + x, cy + y, { found: 1 });
    if (s) { G.puz.well = (G.puz.well || 0) + 1; G.puz.grassFound = 1; setTimeout(() => banner('A Wishing Well', `Toss in ${wishCost()} coins once a day and make a wish`), 2600); return true; }
  }
  return false;
}
// one-time finds and the Fairy Ring's nightly blessing
function lootFind(s, title, items, coins) {
  if (s.looted) { toast('Nothing left here.'); Snd.click(); return; }
  s.looted = 1; const c = structCenter(s), parts = [];
  if (fx('findBonus')) { items = Object.fromEntries(Object.entries(items).map(([id, n]) => [id, Math.round(n * (1 + fx('findBonus')))])); coins = Math.round((coins || 0) * (1 + fx('findBonus'))); } // Antiquarian
  for (const [id, n] of Object.entries(items)) { const left = addItem(id, n); for (let i = 0; i < left; i++) spawnDrop(id, 1, c.x, c.y - 8, true); feedAdd(id, n - left); parts.push(`${n} ${ITEMS[id].name}`); }
  if (coins) { const g = gainCoins(coins); feedAdd('coin', g); parts.push(`${fmtN(g)} coins`); }
  for (let i = 0; i < 10; i++) puff(c.x, c.y - 6, '#ffd23f', 40, .5, 2); Snd.chest(); banner(title, parts.join(', ')); save();
}
function fairyBless(s) {
  if (!isNight() && !fx('fairy')) { toast('The ring is quiet. Come back after dark.'); Snd.click(); return; }
  if (s.day === G.day) { toast('The fairies already blessed you tonight.'); Snd.click(); return; }
  s.day = G.day; const b = ['swift', 'luck', 'strength', 'iron', 'stargaze'][irand(0, 4)]; addBuff(b, fx('fairy') ? 360 : 180);
  const c = structCenter(s); for (let i = 0; i < 24; i++) puff(c.x + rand(-14, 14), c.y - 4, i % 2 ? '#b884ff' : '#8fe6fb', 50, .9, 2, -30);
  Snd.quest(); banner('A fairy blessing', `${ITEMS[BUFF_ICON[b]] ? ITEMS[BUFF_ICON[b]].name.replace(' Potion', '') : b} for ${fx('fairy') ? 6 : 3} minutes`);
}
function meadowInteract(s, kd) {
  if (kd === 'picnic') { lootFind(s, 'Picnic leftovers', { bread: 2, honey: 2, [['cake', 'pumpkinSoup', 'bakedBerries'][irand(0, 2)]]: 1 }); return true; }
  if (kd === 'cart') { lootFind(s, 'Cart salvage', { wood: irand(8, 14), ironBar: irand(2, 4), [['copperBar', 'goldBar', 'cloth'][irand(0, 2)]]: 2 }, Math.round(landPrice(G.bought) * .08)); return true; }
  if (kd === 'fairy') { fairyBless(s); return true; }
  if (kd === 'beehive') { collectHive(s); return true; }
  if (kd === 'well') { wishAt(s); return true; }
  return false;
}

// ---------------- pictures ----------------
function meadowArt() {
  const { mk, outline, spr, urls } = Art;
  CHIP.honeyTree = '#7a4a28';
  const reg = (name, s, icon) => { outline(s); spr[name] = s.c; if (icon) { spr['i_' + name] = s.c; urls[name] = s.c.toDataURL(); } };
  { const c = mk(14, 14, 0); c.ell(7, 9, 5, 4, '#e0a800'); c.ell(6.5, 8.4, 4, 3, '#ffd23f'); c.r(5, 2, 4, 3, '#c98a12'); c.r(4, 4, 6, 2, '#e0a800'); c.p(5, 7, '#fff3b0'); reg('honey', c, 1); }
  { const c = mk(14, 14, 0); for (const [x, y] of [[3, 4], [7, 4], [5, 8], [9, 8], [3, 8], [7, 12]]) { c.r(x, y - 2, 3, 3, '#e8c060'); c.p(x + 1, y - 1, '#c99a30'); } reg('beeswax', c, 1); }
  { const c = mk(14, 14, 0); c.r(2, 7, 10, 5, '#c98a4a'); c.r(2, 7, 10, 2, '#ffd23f'); c.r(3, 5, 8, 2, '#fff3b0'); c.p(4, 9, '#e0a800'); c.p(9, 10, '#e0a800'); c.r(6, 3, 2, 2, '#e8455a'); reg('honeyCake', c, 1); }
  // Honey Tree: the normal tree with a hive hanging from it
  if (spr.tree) { const t = spr.tree, c = document.createElement('canvas'); c.width = t.width; c.height = t.height; const x = c.getContext('2d'); x.drawImage(t, 0, 0);
    const hx = Math.round(t.width * .64), hy = Math.round(t.height * .5);
    x.fillStyle = '#1d1424'; x.fillRect(hx - 3, hy - 1, 8, 9); x.fillStyle = '#c98a12'; x.fillRect(hx - 2, hy, 6, 7); x.fillStyle = '#ffd23f'; x.fillRect(hx - 2, hy + 1, 6, 1); x.fillRect(hx - 2, hy + 4, 6, 1); x.fillStyle = '#1d1424'; x.fillRect(hx, hy + 5, 2, 2);
    spr.honeyTree = c; }
  { const s = mk(16, 20, 2); s.r(2, 16, 12, 4, '#7a4a28'); s.r(4, 18, 2, 2, '#5c3520'); s.r(10, 18, 2, 2, '#5c3520');
    s.r(2, 4, 12, 12, '#e0a800'); for (const y of [6, 9, 12]) s.r(2, y, 12, 1, '#c98a12'); s.r(1, 2, 14, 3, '#a0673a'); s.r(1, 2, 14, 1, '#c4844d'); s.r(6, 13, 4, 3, '#1d1424'); s.p(12, 7, '#fff3b0');
    reg('beehive', s); urls.s_beehive = s.c.toDataURL(); }
  { const s = mk(32, 18, 2); s.poly([[2, 6], [30, 4], [31, 16], [1, 17]], '#e8455a'); for (let x = 4; x < 30; x += 6) s.r(x, 5, 3, 12, '#fefefe'); s.r(4, 9, 25, 2, '#fefefe');
    s.r(18, 2, 9, 6, '#c4844d'); s.r(18, 2, 9, 2, '#a0673a'); s.line(19, 2, 26, 2, '#7a4a28'); s.disc(9, 10, 2.5, '#ffd23f'); s.r(12, 11, 4, 3, '#c98a4a'); reg('picnic', s); urls.s_picnic = s.c.toDataURL(); }
  { const s = mk(32, 20, 2); s.r(3, 4, 22, 9, '#8a5a30'); s.r(3, 4, 22, 2, '#a0673a'); for (let x = 6; x < 24; x += 5) s.r(x, 6, 1, 7, '#6b4129'); s.line(25, 10, 31, 6, '#7a4a28');
    s.disc(8, 15, 4, '#5c3520'); s.disc(8, 15, 2, '#8a5a30'); s.poly([[20, 12], [25, 17], [22, 19], [18, 14]], '#5c3520'); s.r(9, 1, 4, 3, '#c4844d'); s.r(14, 2, 5, 2, '#aeb3c2'); reg('oldCart', s); urls.s_oldCart = s.c.toDataURL(); }
  { const s = mk(32, 26, 2); s.ell(16, 15, 13, 8, '#3f9a3c');
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, x = 16 + Math.cos(a) * 12, y = 15 + Math.sin(a) * 7; s.r(x - 1, y - 1, 2, 3, '#f0e6d2'); s.ell(x, y - 2, 2.6, 1.6, i % 2 ? '#e8455a' : '#b884ff'); s.p(x - 1, y - 3, '#ffffff'); }
    s.p(15, 12, '#8fe6fb'); s.p(18, 16, '#dcc2ff'); reg('fairyRing', s); urls.s_fairyRing = s.c.toDataURL(); }
  { const s = mk(16, 20, 2); s.line(8, 0, 8, 4, '#7a4a28'); s.ell(8, 11, 6, 7, '#c98a12'); for (const y of [7, 10, 13]) s.r(3, y, 10, 1, '#e0a800'); s.r(6, 14, 4, 3, '#1d1424'); s.p(10, 8, '#fff3b0');
    reg('wildHive', s); urls.s_wildHive = s.c.toDataURL(); }
  { const s = mk(32, 30, 2); s.r(3, 14, 26, 14, '#8a8494'); for (let y = 16; y < 28; y += 4) for (let x = 3 + (y / 4 % 2) * 3; x < 28; x += 6) s.r(x, y, 5, 3, '#a9a3b3');
    s.ell(16, 14, 13, 4, '#5e5868'); s.ell(16, 14, 10, 2.6, '#2f8ccc'); s.ell(14, 13.4, 4, 1, '#8fe6fb');
    s.r(4, 2, 3, 13, '#7a4a28'); s.r(25, 2, 3, 13, '#7a4a28'); s.poly([[1, 4], [16, -2], [31, 4], [31, 6], [1, 6]], '#c4844d'); s.r(7, 6, 18, 1, '#5c3520'); s.r(15, 6, 2, 5, '#aeb3c2'); s.r(13, 10, 6, 3, '#7a4a28');
    reg('well', s); urls.s_well = s.c.toDataURL(); }
}
