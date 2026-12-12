// Gooby's Museum: a big building that turns up in the Grasslands. Donate a few of almost everything in the game,
// wing by wing. Each finished wing pays a prize; finishing them all completes "The Grand Collection" quest
// (Gooby skin + the Curator's Lens artifact), and Gooby stays on as a traveller who can live in a house.
(() => {
  const { ITEMS, STRUCTS, QUESTS, ARTIFACTS, NPCS } = DATA;
  Object.assign(STRUCTS, {
    museum: { cat: 'none', name: "Gooby's Museum", w: 4, h: 3, kind: 'museum', hidden: 1, cost: {}, desc: 'A grand museum run by Gooby. Donate a few of almost everything you find, wing by wing, for prizes.' },
  });
  Object.assign(ARTIFACTS, {
    curatorLens: { name: "Curator's Lens", icon: 'a_lens', desc: 'Finds and chests give 50% more, and you earn 10% more coins.', fx: { findBonus: .5, coins: .1 } },
  });
  NPCS.gooby = {
    name: 'Gooby', look: ['gooby', null, null], traveller: 1, quests: [],
    when: G => !!(G.museum && G.museum.done), arrive: 'Gooby locked up the museum and came out to look around.',
    intro: "The collection is complete! I think I'll stick around. Your islands keep turning up things worth looking at.",
    chat: ['Every rock has a story. Most of them are boring, but still.', "I've labelled everything in the museum. Twice.", 'If you find something odd, bring it to me first!', 'A good curator never stops collecting.'],
  };
})();

// ---------------- the wings ----------------
// prize: coins, Spirit Orbs and items. Item lists skip anything that isn't in the game.
const MUSEUM_WINGS = [
  { id: 'nature', name: 'Nature Hall', icon: 'wood', items: ['wood', 'stone', 'sand', 'clay', 'coal', 'flower', 'cotton', 'vine', 'bones', 'beeswax', 'sugar', 'candyCane', 'wheat', 'wool', 'egg', 'milk', 'berries', 'cactusFruit', 'mushroom', 'glowcap', 'pumpkin', 'mango', 'moonberry', 'honey'], prize: { coins: 800, items: { fertilizer: 10, royalJelly: 2 } } },
  { id: 'ores', name: 'Ores and Metals', icon: 'goldOre', items: ['copperOre', 'ironOre', 'goldOre', 'silverOre', 'obsidian', 'voidOre', 'glimmerOre', 'runeOre', 'aetherOre', 'celestium', 'copperBar', 'ironBar', 'goldBar', 'silverBar', 'voidBar', 'voidIngot', 'starAlloy'], prize: { coins: 1500, items: { megaBomb: 5, starAlloy: 1 } } },
  { id: 'gems', name: 'Gems and Treasures', icon: 'emerald', items: ['crystal', 'amethyst', 'emerald', 'moonstone', 'frostShard', 'shadeShard', 'voidShard', 'stardust', 'starShard', 'meteorite', 'fossil', 'truffle'], prize: { orbs: 2, items: { emerald: 3 } } },
  { id: 'bugs', name: 'Bug Room', icon: 'jarButterfly', items: ['jarButterfly', 'jarBeetle', 'jarWasp', 'jarFirefly'], prize: { coins: 600, items: { jar: 10, lureSweet: 5 } } },
  { id: 'monsters', name: 'Monster Parts', icon: 'goo', items: ['goo', 'ember', 'acid', 'magma', 'shadowEssence', 'voidEssence', 'nullDust', 'alienGoo', 'gummy', 'seedPod', 'stormCell'], prize: { coins: 1000, items: { potStrength: 3, potIron: 3 } } },
  { id: 'kitchen', name: 'Kitchen', icon: 'cake', items: ['bakedBerries', 'bread', 'pumpkinSoup', 'butter', 'cheese', 'omelette', 'cake', 'truffleStew', 'steak', 'wings', 'nuggets', 'pumpkinFries', 'crispyShrooms', 'cheeseSticks', 'cottonCandy', 'candyCake', 'jungleStew', 'honeyCake', 'chocolate', 'gumdrop', 'lollipop', 'royalJelly'], prize: { coins: 1000, items: { candyCake: 3, truffleStew: 3 } } },
  { id: 'crafts', name: 'Crafts', icon: 'pottery', items: ['brick', 'glass', 'thread', 'cloth', 'yarn', 'rope', 'paper', 'ink', 'pottery', 'flour', 'jar', 'fertilizer', 'arrow', 'bomb'], prize: { coins: 800, items: { rope: 10, cloth: 10 } } },
  { id: 'potions', name: 'Potions', icon: 'potHeal', items: ['potHeal', 'potSwift', 'potStrength', 'potIron', 'potLuck', 'potGrowth', 'potArcane', 'potStar', 'potSugar'], prize: { orbs: 1, items: { potLuck: 3, potArcane: 2 } } },
  { id: 'library', name: 'Library', icon: 'bkForest', items: ['scForest', 'scOre', 'scMonster', 'scHarvest', 'scRecall', 'scClear', 'bkForest', 'bkOre', 'bkMonster', 'bkHarvest', 'bkRecall', 'bkClear'], prize: { orbs: 2, items: { bkRecall: 1 } } },
];
for (const w of MUSEUM_WINGS) w.items = w.items.filter(id => DATA.ITEMS[id]);
// "a few": more of cheap things, one of the priciest
const museumNeed = id => { const v = DATA.ITEMS[id].sell || 1; return v <= 3 ? 10 : v <= 10 ? 5 : v <= 40 ? 3 : v <= 150 ? 2 : 1; };
const MUSEUM_LAND_MIN = 5; // the museum turns up once you own this many lands, on one of your Grassland islands
const mus = () => G.museum;
const museumHave = (id, g = G) => Math.min(museumNeed(id), (g.museum && g.museum.d[id]) || 0);
const museumWingDone = (w, g = G) => w.items.every(id => museumHave(id, g) >= museumNeed(id));
const museumWingsDone = (g = G) => MUSEUM_WINGS.filter(w => museumWingDone(w, g)).length;
const museumPiecesTotal = () => MUSEUM_WINGS.reduce((a, w) => a + w.items.length, 0);
const museumPiecesDone = (g = G) => MUSEUM_WINGS.reduce((a, w) => a + w.items.filter(id => museumHave(id, g) >= museumNeed(id)).length, 0);
const museumStruct = () => G.structs.find(s => s.k === 'museum');
DATA.QUESTS.push({ id: 'museum', name: 'The Grand Collection', goals: [['Complete museum wings', G => museumWingsDone(G), MUSEUM_WINGS.length], ['Donate museum pieces', G => museumPiecesDone(G), museumPiecesTotal()]], reward: ['skin', 'gooby'] });
function museumEnsure(g) {
  g.museum = g.museum || { d: {}, wings: {}, done: 0 };
  g.museum.d = g.museum.d || {}; g.museum.wings = g.museum.wings || {};
}

// ---------------- the museum turns up ----------------
let museumClock = 0;
function museumTick(dt) {
  if ((museumClock += dt) < 3) return; museumClock = 0;
  if (G.dg || museumStruct() || landsOwned() < MUSEUM_LAND_MIN) return;
  museumPlace();
}
function museumPlace() {
  const start = landIdx(...START);
  const grass = G.lands.map((l, i) => l.o && l.b === 'grass' ? i : -1).filter(i => i >= 0).sort((a, b) => (a === start) - (b === start) || Math.random() - .5); // try other islands before your first one
  for (const i of grass) {
    const lx = (i % GW) * LS, ly = (i / GW | 0) * LS, spots = [];
    for (let y = 1; y <= LS - 5; y++) for (let x = 1; x <= LS - 6; x++) spots.push([x, y]);
    spots.sort((a, b) => Math.hypot(a[0] - 4, a[1] - 4) - Math.hypot(b[0] - 4, b[1] - 4));
    const ptx = Math.floor(G.p.x / T), pty = Math.floor(G.p.y / T);
    for (const [x, y] of spots) {
      if (ptx >= lx + x - 1 && ptx <= lx + x + 4 && pty >= ly + y - 1 && pty <= ly + y + 3) continue; // never drop it on top of you
      const s = putStruct('museum', lx + x, ly + y, { found: 1 });
      if (s) { setTimeout(() => banner("Gooby's Museum", 'A museum has opened on one of your Grassland islands!'), 1200); notify("Gooby's Museum opened in the Grasslands", 'quest'); save(); return true; }
    }
  }
  return false;
}

// ---------------- donating ----------------
function museumDonate(id) {
  const need = museumNeed(id), have = museumHave(id), n = Math.min(count(id), need - have);
  if (n <= 0) { Snd.err(); return 0; }
  take(id, n); mus().d[id] = have + n; G.stats.museum = (G.stats.museum || 0) + n;
  return n;
}
function museumAfter(gave) {
  if (!gave) { Snd.err(); return; }
  Snd.click(); const s = museumStruct();
  if (s) { const c = structCenter(s); for (let i = 0; i < 10; i++) puff(c.x + rand(-20, 20), c.y - 20, '#abff78', 30, .6, 2, -20); }
  for (const w of MUSEUM_WINGS) if (museumWingDone(w) && !mus().wings[w.id]) museumPrize(w);
  if (!mus().done && museumWingsDone() === MUSEUM_WINGS.length) museumFinish();
  save(); hud(); museumRefresh();
}
function museumPrize(w) {
  mus().wings[w.id] = 1; const p = w.prize, s = museumStruct(), c = s ? structCenter(s) : { x: G.p.x, y: G.p.y }, parts = [];
  if (p.coins) { const g = gainCoins(p.coins); feedAdd('coin', g); parts.push(`${fmtN(g)} coins`); }
  if (p.orbs) { spawnDrop('spiritOrb', p.orbs, G.p.x, G.p.y - 24, true); parts.push(`${p.orbs} Spirit Orb${p.orbs > 1 ? 's' : ''}`); }
  for (const [id, n] of Object.entries(p.items || {})) { const left = addItem(id, n); for (let i = 0; i < left; i++) spawnDrop(id, 1, c.x, c.y - 8, true); if (n - left) feedAdd(id, n - left); parts.push(`${n} ${ITEMS[id].name}`); }
  reveal('wing', w.icon, `${w.name} complete`, parts.join(', '));
}
function museumFinish() {
  mus().done = 1;
  if (!G.npcs.gooby) { arrive('gooby'); const n = G.npcs.gooby, s = museumStruct(); if (n && s) { const b = structBase(s); n.x = n.hx = n.tx = b.x + 30; n.y = n.hy = n.ty = b.y + 6; } }
  banner('The collection is complete!', 'Claim "The Grand Collection" in your Quests (Q)');
}

// ---------------- the window ----------------
const MUS_LINES = ["Welcome, welcome! Every wing needs a few of each thing. Bring me what you find!", "Careful, the floors are freshly polished.", "I like to think of every island as a little exhibit.", "Some of these pieces will take a while to find. That's what makes them special!"];
function museumHTML() {
  const m = mus(), wi = Math.max(0, MUSEUM_WINGS.findIndex(w => w.id === ui.mwing)), W = MUSEUM_WINGS[wi];
  const total = museumPiecesTotal(), done = museumPiecesDone(), wd = museumWingsDone();
  const line = m.done ? (G.quests.museum ? 'The whole collection, all in one place. Thank you! Come visit me out on your islands any time.' : 'You did it! Every wing is full. Go claim "The Grand Collection" in your Quests!') : MUS_LINES[(G.day || 0) % MUS_LINES.length];
  let h = '';
  h += `<div class="goal mus-total"><span>${wd} of ${MUSEUM_WINGS.length} wings · ${done} of ${total} pieces</span><div class="pbar inset"><i style="width:${done / total * 100}%"></i></div></div>`;
  h += `<div class="mus-wings">${MUSEUM_WINGS.map((w, i) => { const n = w.items.filter(id => museumHave(id) >= museumNeed(id)).length; return `<button class="pbtn mus-tab${i === wi ? ' y' : ''}${m.wings[w.id] ? ' done' : ''}" data-mwing="${w.id}">${img(w.icon)}<span>${w.name}</span><em>${n}/${w.items.length}</em></button>`; }).join('')}</div>`;
  const ready = W.items.filter(id => museumHave(id) < museumNeed(id) && count(id) > 0).length;
  const pz = W.prize, prize = [pz.coins ? `${img('coin')}${fmtN(pz.coins)}` : '', pz.orbs ? `${img('spiritOrb')}${pz.orbs}` : '', ...Object.entries(pz.items || {}).map(([id, n]) => `${img(id)}${n}`)].filter(Boolean).join(' ');
  h += `<div class="mus-head"><h3 class="mini-h">${W.name}</h3><span class="sub mus-prize">${m.wings[W.id] ? 'Prize claimed' : 'Prize:'} ${prize}</span><button class="pbtn y" data-mdon="wing" ${ready ? '' : 'disabled'}>Donate all I can (${ready})</button></div>`;
  h += `<div class="mus-grid">${W.items.map(id => {
    const need = museumNeed(id), have = museumHave(id), full = have >= need, known = itemAvail(id) || have > 0, c = count(id);
    return `<div class="mus-slot card${full ? ' full' : c ? ' can' : ''}" data-tip="${known ? 'i:' + id : ''}">${known ? img(id, 'big') : img(id, 'big lockimg')}<b>${known ? ITEMS[id].name : '???'}</b><div class="pbar inset"><i style="width:${have / need * 100}%"></i></div><em>${have}/${need}</em>${full ? '<span class="mus-done">Donated</span>' : `<button class="pbtn" data-mdon="${id}" ${c && known ? '' : 'disabled'}>Donate${c ? ` (${Math.min(c, need - have)})` : ''}</button>`}</div>`;
  }).join('')}</div>`;
  return h;
}
function museumArt() {
  const { mk, outline, spr, urls } = Art;
  // a stone museum with columns, a pediment with Gooby's leaf, and wide steps
  const s = mk(64, 58, 2);
  s.r(0, 50, 64, 8, '#9aa0b4'); s.r(2, 46, 60, 4, '#c3c7d6'); s.r(0, 54, 64, 1, '#80869c');
  s.r(4, 20, 56, 26, '#e6e8f0'); s.r(4, 20, 56, 2, '#c3c7d6');
  for (const x of [6, 14, 46, 54]) { s.r(x, 22, 4, 24, '#ffffff'); s.r(x + 3, 22, 1, 24, '#c3c7d6'); s.r(x - 1, 22, 6, 2, '#c3c7d6'); s.r(x - 1, 44, 6, 2, '#c3c7d6'); }
  for (const x of [21, 39]) { s.r(x, 28, 4, 9, '#5fd4ff'); s.r(x, 28, 4, 2, '#a8ecff'); s.r(x - 1, 37, 6, 1, '#9aa0b4'); }
  s.r(27, 30, 10, 16, '#8a5a32'); s.ell(32, 30, 5, 3, '#8a5a32'); s.r(28, 31, 8, 15, '#5a3a24'); s.r(31, 31, 1, 15, '#3e2616'); s.p(29, 38, '#ffd23f'); s.p(34, 38, '#ffd23f');
  s.poly([[0, 20], [32, 3], [64, 20]], '#c3c7d6'); s.poly([[7, 18], [32, 7], [57, 18]], '#e6e8f0'); s.r(0, 18, 64, 3, '#9aa0b4');
  s.ell(32, 13, 3.5, 2.5, '#abff78'); s.p(31, 12, '#c3ff9e'); s.p(32, 10, '#120b18'); s.p(33, 9, '#120b18'); s.r(30, 15, 5, 1, '#97ee61');
  for (const x of [2, 61]) { s.r(x, 6, 1, 13, '#5e3a1e'); s.poly([[x + 1, 6], [x + (x < 30 ? 7 : -5), 8], [x + 1, 10]], '#7bdc69'); }
  outline(s); spr.museum = s.c; urls.s_museum = s.c.toDataURL();
  // Curator's Lens: a gold monocle on a chain
  const c = mk(14, 14, 0); c.disc(6, 6, 5, '#ffd23f'); c.disc(6, 6, 3.6, '#bfeaff'); c.p(4, 4, '#ffffff'); c.p(5, 4, '#ffffff'); c.p(4, 5, '#ffffff');
  for (const [x, y] of [[10, 9], [11, 10], [11, 11], [12, 12], [13, 13]]) c.p(x, y, '#e0a800');
  outline(c); spr.i_a_lens = c.c; urls.a_lens = c.c.toDataURL();
}
function museumInit() {
  museumArt();
  if (typeof RV_KIND !== 'undefined') RV_KIND.wing = ['WING COMPLETE', '#7bdc69'];
  if (typeof JINGLES !== 'undefined') JINGLES.wing = JINGLES.upgrade;
  if (typeof SPEC !== 'undefined') SPEC.gooby = { name: 'Curating', desc: 'works 50% faster than other residents, bringing back coins, fossils, gems, star shards, and now and then a Spirit Orb', fast: 1.5,
    drops: [['coin', 25, 50, 3], ['fossil', 1, 1, 1], ['emerald', 1, 1, 1], ['amethyst', 1, 2, 1.5], ['starShard', 1, 1, .6], ['truffle', 1, 2, 1], ['spiritOrb', 1, 1, .25]] };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-mwing],[data-mdon],[data-mopen]'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.mopen) { museumPop(d.mopen === '1' ? null : d.mopen); return; }
    if (d.mwing) { ui.mwing = d.mwing; Snd.click(); museumRefresh(); }
    else if (d.mdon === 'wing') { const W = MUSEUM_WINGS.find(w => w.id === ui.mwing) || MUSEUM_WINGS[0]; let n = 0; for (const id of W.items) if (itemAvail(id) || museumHave(id)) n += museumDonate(id); museumAfter(n); }
    else if (d.mdon) museumAfter(museumDonate(d.mdon));
  });
  // the quest hands over the Curator's Lens along with the skin
  const claim = claimQuest;
  claimQuest = function (id) { const was = G.quests[id]; claim(id); if (id === 'museum' && !was && G.quests.museum) grantReward(['artifact', 'curatorLens']); };
}

// ---------------- inside the museum (uses the shop room: walk around, Space/tap to use things, out the door to leave) ----------------
// nine display cases, one per wing, and the Grand Collection pedestal; Gooby keeps the front desk
function museumCases() {
  const xs = [[1.9, 5.5], [3.3, 5.5], [4.7, 5.5], [8.3, 5.5], [9.7, 5.5], [11.1, 5.5], [2.2, 7.6], [3.8, 7.6], [9.2, 7.6]];
  const out = MUSEUM_WINGS.map((w, i) => ({ kind: 'case', wing: w.id, x: xs[i][0] * T, y: xs[i][1] * T }));
  out.push({ kind: 'trophy', x: 10.8 * T, y: 7.9 * T });
  return out;
}
function enterMuseum(s) {
  ROOM = { s, mus: 1, keep: 'gooby', stands: museumCases(), vis: [], p: { x: 6.5 * T, y: 8.4 * T, dir: -1, face: 'back', walk: 0 }, says: {}, t: 0, near: null };
  closeUI(); keys.clear(); Snd.door ? Snd.door() : Snd.click();
  $('room').hidden = false; document.body.classList.add('inroom'); if ($('roomLeave')) $('roomLeave').textContent = 'Leave museum';
  roomSay('gooby', mus().done ? 'Welcome back!' : ['Welcome to my museum!', 'Ooh, a visitor!', 'Mind the exhibits!'][Math.random() * 3 | 0]);
}
const museumWingOf = id => MUSEUM_WINGS.find(w => w.id === id);
const museumWord = t => t.kind === 'trophy' ? 'The Grand Collection' : `See the ${museumWingOf(t.wing).name}`;
function museumUse(t) {
  if (t.kind === 'keep') return museumTalk();
  if (t.kind === 'case') return museumPop(t.wing);
  if (t.kind === 'trophy') return museumPop(null);
}
function museumTalkLines() {
  const m = mus(), left = MUSEUM_WINGS.filter(w => !museumWingDone(w)), out = [];
  if (m.done) out.push(G.quests.museum ? 'The whole collection, all in one place. Thank you!' : 'Every wing is full! Go claim "The Grand Collection" in your Quests!', 'Come and see me out on your islands too. I like a walk between exhibits.');
  else {
    out.push(MUS_LINES[0], `${museumWingsDone()} of ${MUSEUM_WINGS.length} wings done. ${left.length === 1 ? 'Just the ' + left[0].name + ' to go!' : 'Keep them coming!'}`);
    const can = MUSEUM_WINGS.flatMap(w => w.items).filter(id => museumHave(id) < museumNeed(id) && count(id) > 0).length;
    out.push(can ? `Oh! You're carrying ${can} thing${can === 1 ? '' : 's'} I still need. Have a look at the cases!` : "Nothing new in your bag for me today. Keep exploring!");
  }
  return out.concat(MUS_LINES.slice(1));
}
function museumTalk() { talkPop('Gooby', Chars.url('gooby'), museumTalkLines(), 'mus:gooby'); }
function museumPop(wing) {
  if (wing) ui.mwing = wing; else if (!ui.mwing) ui.mwing = (MUSEUM_WINGS.find(w => !museumWingDone(w)) || MUSEUM_WINGS[0]).id;
  openPop("Gooby's Museum", museumHTML(), 'mus');
}
function museumRefresh() {
  if (pop.open && pop.kind === 'mus') { const b = $('popB'), st = b.querySelector('.mus-grid') ? b.scrollTop : 0; b.innerHTML = museumHTML(); b.scrollTop = st; }
  else if (ui.mode) renderUI();
}
function museumRoomRender() {
  const R = ROOM, cv = $('room'); if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
  const x = cv.getContext('2d'), S = roomScale(), ox = Math.round((cv.width - RW * T * S) / 2), oy = Math.round((cv.height - RH * T * S) / 2) + 10;
  R.S = S; R.ox = ox; R.oy = oy;
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#120b18'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = false;
  x.setTransform(S, 0, 0, S, ox, oy);
  const f = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  // stone walls with pillars, green banners, framed pictures and the museum sign
  f('#e6e8f0', 0, 0, RW * T, 3.2 * T); for (let i = 0; i < RW; i += 2) f('rgba(0,0,0,.04)', i * T, 0, T, 3.2 * T);
  f('#9aa0b4', 0, 0, RW * T, 3); f('#c3c7d6', 0, 3.2 * T - 5, RW * T, 5); f('#9aa0b4', 0, 3.2 * T - 1, RW * T, 1);
  for (const px of [.3, 12.3]) { f('#ffffff', px * T, 3, 6, 3.2 * T - 8); f('#c3c7d6', px * T + 5, 3, 1, 3.2 * T - 8); }
  for (const bx of [1.3, 11.1]) { f('#5e3a1e', bx * T, 4, 12, 2); f('#7bdc69', bx * T + 1, 6, 10, 22); f('#97ee61', bx * T + 1, 6, 3, 22); x.beginPath(); x.moveTo(bx * T + 1, 28); x.lineTo(bx * T + 6, 24); x.lineTo(bx * T + 11, 28); x.fillStyle = '#e6e8f0'; x.fill(); f('#abff78', bx * T + 4, 12, 4, 4); f('#120b18', bx * T + 6, 10, 1, 2); }
  const pic = (px, py, w, h, sky, land, sun) => { f('#c99a1a', px - 2, py - 2, w + 4, h + 4); f('#ffd23f', px - 2, py - 2, w + 4, 1); f(sky, px, py, w, h); f(land, px, py + h * .6, w, h * .4); if (sun) f(sun, px + w - 7, py + 3, 4, 4); };
  pic(2.6 * T, 9, 22, 16, '#8fe6fb', '#4fb547', '#ffd23f'); pic(8.8 * T, 9, 22, 16, '#2a1a50', '#6a3ac0', '#ffffff');
  f('#5c3820', 4.6 * T, 6, 3.8 * T, 14); f('#c9a070', 4.6 * T + 2, 8, 3.8 * T - 4, 10);
  x.fillStyle = '#2a1a3e'; x.font = '8px "Game", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText("Gooby's Museum", 6.5 * T, 13.5);
  // polished checkered marble floor, a long green runner to the door
  x.save(); x.beginPath(); x.rect(0, 3.2 * T, RW * T, RH * T - 3.2 * T); x.clip();
  for (let yy = 3.2 * T; yy < RH * T; yy += 8) for (let xx = 0; xx < RW * T; xx += 8) f(((xx + yy - 3.2 * T) / 8) % 2 ? '#d6d9e4' : '#eef0f6', xx, yy, 8, 8);
  x.restore();
  f('#3f8f4e', 5.6 * T, 4.4 * T, 1.8 * T, RH * T - 4.4 * T); f('#5fb86a', 5.6 * T + 2, 4.4 * T, 1.8 * T - 4, RH * T - 4.4 * T); f('#ffd23f', 5.6 * T + 3, 4.4 * T, 1, RH * T - 4.4 * T); f('#ffd23f', 7.4 * T - 4, 4.4 * T, 1, RH * T - 4.4 * T);
  f('#120b18', 5.5 * T, RH * T - 4, 2 * T, 4); f('#ffd23f', 5.5 * T, RH * T - 5, 2 * T, 1);
  f('#9aa0b4', 0, 3.2 * T, 3, RH * T); f('#9aa0b4', RW * T - 3, 3.2 * T, 3, RH * T);
  const objs = [];
  // Gooby behind the front desk
  objs.push({ y: 3.6 * T, d: () => { const sp = Chars.get('gooby', 'front', Math.floor(R.t * 2) % 2 ? 0 : 2); x.drawImage(sp, Math.round(6.5 * T - sp.width / 2), Math.round(3.9 * T - sp.height)); } });
  objs.push({ y: 4 * T, d: () => { f('#5c3820', 4.5 * T, 3.6 * T, 4 * T, .9 * T); f('#8a5a3c', 4.5 * T, 3.6 * T, 4 * T, 4); f('#c4844d', 4.5 * T, 3.6 * T, 4 * T, 1); f('#fff3c4', 5 * T, 3.6 * T - 3, 7, 3); f('#ffd23f', 7.6 * T, 3.6 * T - 4, 5, 4); f('#e0a800', 7.6 * T, 3.6 * T - 1, 5, 1); } });
  for (const st of R.stands) objs.push({ y: st.y, d: () => {
    if (st.kind === 'trophy') { // the Grand Collection pedestal: a gold Gooby statue once the collection is done
      const done = mus().done; f('#9aa0b4', st.x - 7, st.y - 8, 14, 9); f('#c3c7d6', st.x - 7, st.y - 8, 14, 2); f('#80869c', st.x - 8, st.y, 16, 2);
      if (done) { const sp = Chars.get('gooby', 'front', 0); x.save(); x.filter = 'sepia(1) saturate(4) hue-rotate(5deg) brightness(1.15)'; x.drawImage(sp, Math.round(st.x - sp.width * .3), Math.round(st.y - 8 - sp.height * .6 + 1), Math.round(sp.width * .6), Math.round(sp.height * .6)); x.restore(); if (Math.floor(R.t * 3) % 4 === 0) f('#ffffff', st.x + 4, st.y - 22, 1, 1); }
      else { x.globalAlpha = .45; f('#ffffff', st.x - 4, st.y - 22, 8, 14); x.globalAlpha = 1; x.fillStyle = '#5a5f74'; x.font = '6px "Game", monospace'; x.fillText('?', st.x, st.y - 15); }
      f('#f4eefc', st.x - 8, st.y + 2, 16, 5); x.fillStyle = '#2a1a3e'; x.font = '5px "Game", monospace'; x.fillText(`${museumWingsDone()}/${MUSEUM_WINGS.length}`, st.x, st.y + 4.6); return;
    }
    const w = museumWingOf(st.wing), n = w.items.filter(id => museumHave(id) >= museumNeed(id)).length, full = n === w.items.length;
    f('#5c3820', st.x - 7, st.y - 6, 14, 7); f('#8a5a3c', st.x - 7, st.y - 6, 14, 2); // the stand
    x.globalAlpha = .55; f(full ? '#fff3c4' : '#bfeaff', st.x - 6, st.y - 21, 12, 15); x.globalAlpha = 1; // glass case
    f('#ffffff', st.x - 6, st.y - 21, 12, 1); f('#ffffff', st.x - 5, st.y - 19, 1, 4); f(full ? '#ffd23f' : '#9aa0b4', st.x - 6, st.y - 22, 12, 1);
    const ic = Art.spr['i_' + w.icon]; if (ic) { x.globalAlpha = n ? 1 : .25; x.drawImage(ic, Math.round(st.x - 7), Math.round(st.y - 20 + Math.sin(R.t * 2 + st.x) * .8)); x.globalAlpha = 1; }
    if (full && Math.floor(R.t * 3 + st.x) % 5 === 0) f('#ffffff', st.x + 3, st.y - 18, 1, 1);
    f(full ? '#ffd23f' : '#f4eefc', st.x - 7, st.y + 1, 14, 5); x.fillStyle = '#2a1a3e'; x.font = '5px "Game", monospace'; x.fillText(`${n}/${w.items.length}`, st.x, st.y + 3.6);
  } });
  objs.push({ y: R.p.y, d: () => { const w = G.ward, fr = R.p.walk ? Math.floor(R.p.walk / .13) % 4 : 0, sp = Chars.get(w.skin, R.p.face, fr, w.hat, w.face, w.shirt, w.back);
    x.save(); x.translate(Math.round(R.p.x), Math.round(R.p.y)); if (R.p.dir < 0 && R.p.face !== 'back') x.scale(-1, 1); x.drawImage(sp, -(sp.width >> 1), -sp.height + 2); x.restore(); } });
  objs.sort((a, b) => a.y - b.y).forEach(o => o.d());
  x.setTransform(1, 0, 0, 1, 0, 0);
  const at = (wx, wy) => [ox + wx * S, oy + wy * S];
  const bubble = (wx, wy, text, gold) => {
    const fs = Math.max(14, S * 5), [sx, sy] = at(wx, wy); x.font = `${fs}px "Game", monospace`; const w = x.measureText(text).width + 16, h = fs + 10;
    x.fillStyle = '#120b18'; x.fillRect(sx - w / 2 - 2, sy - h - 2, w + 4, h + 4); x.fillStyle = gold ? '#1d1430' : '#f4eefc'; x.fillRect(sx - w / 2, sy - h, w, h);
    x.fillStyle = gold ? '#ffd23f' : '#2a1a3e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, sx, sy - h / 2 + 1);
  };
  if (R.says.gooby) bubble(6.5 * T, 1.7 * T, R.says.gooby.text);
  if (R.near && !pop.open) { const n = R.near; bubble(n.x, n.kind === 'keep' ? 1.7 * T + 18 : n.y - 24, `${isTouch || touchOn() ? 'Tap' : 'Click'}: ${n.kind === 'keep' ? 'Talk to Gooby' : museumWord(n)}`, true); }
}
