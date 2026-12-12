// Twechon Isles — townsfolk, the Quest Board, the Ancient Shrine and special rewards.

const unlockQuest = id => (QUESTS.find(q => q.reward[0] === 'unlock' && q.reward[1] === id) || { name: '?' }).name;
const rewardName = ([t, id, n]) => t === 'item' ? `${n > 1 ? n + ' x ' : ''}${ITEMS[id].name}` : t === 'gear' ? GEAR_TABLES[id][n].name : t === 'skin' ? Chars.SKINS[id].name : t === 'artifact' ? ARTIFACTS[id].name : t === 'unlock' ? UNLOCKS[id].name : t === 'orb' ? `${id} Spirit Orb${id > 1 ? 's' : ''}` : Chars.ACC[id].name;
const rewardImg = ([t, id, n]) => t === 'item' ? Art.urls[id] : t === 'gear' ? Art.urls[id + '_' + n] : t === 'artifact' ? Art.urls[ARTIFACTS[id].icon] : t === 'skin' ? Chars.url(id) : t === 'unlock' ? Art.urls[UNLOCKS[id].icon] : t === 'orb' ? Art.urls.spiritOrb : Chars.wearUrl(id);
const rewardDesc = ([t, id, n]) => t === 'item' ? ITEMS[id].desc : t === 'gear' ? id === 'drill' ? 'A drill that moves buildings, trees and rocks, and drills out landfill.' : (id === 'bow' ? `A bow that shoots for ${BOWS[n].dmg}. Needs arrows.` : 'A better shovel: finds more, more often.') : t === 'artifact' ? ARTIFACTS[id].desc : t === 'skin' ? 'A new playable character.' : t === 'unlock' ? UNLOCKS[id].desc : t === 'orb' ? 'Use them from your Bag for levels, hearts, stamina or damage.' : 'A cosmetic for your Wardrobe.';
function grantReward(rw) {
  const [type, id] = rw;
  if (type === 'item') { for (let i = 0; i < Math.min(rw[2], 12); i++) spawnDrop(id, i === 0 ? rw[2] - Math.min(rw[2], 12) + 1 : 1, G.p.x, G.p.y - 24, true); Snd.quest(); banner(rewardName(rw), ITEMS[id].desc); return; }
  if (type === 'gear') { if (!gearGive(id, rw[2])) toast('You already have one as good or better.'); Snd.quest(); return; }
  if (type === 'skin') { if (!G.ward.skins.includes(id)) G.ward.skins.push(id); }
  else if (type === 'artifact') { if (!G.arts.includes(id)) G.arts.push(id); if (id === 'heart') G.energy = maxEnergy(); }
  else if (type === 'unlock') G.unlocks[id] = 1;
  else if (type === 'orb') { spawnDrop('spiritOrb', id, G.p.x, G.p.y - 24, true); Snd.quest(); return; }
  else if (!G.ward.items.includes(id)) G.ward.items.push(id);
  fxDirty(); recalcSlots(); Snd.quest();
  if (type === 'artifact') reveal('artifact', ARTIFACTS[id].icon, rewardName(rw), ARTIFACTS[id].desc);
  else if (type === 'unlock') reveal('secret', UNLOCKS[id].icon, rewardName(rw), UNLOCKS[id].desc);
  else reveal('outfit', rewardImg(rw), rewardName(rw), 'It is in your Wardrobe.');
}
Snd.talk = function () { for (let i = 0; i < 4; i++) this.tone(300 + Math.random() * 260, .05, 'square', .02, 0, i * .07); };

// ---------------- townsfolk ----------------
let npcClock = 0;
function npcTick(dt) {
  if ((npcClock += dt) > 1) {
    npcClock = 0;
    const ready = Object.keys(NPCS).filter(id => !G.npcs[id] && NPCS[id].when(G));
    for (const id of ready) if (!NPCS[id].traveller) arrive(id); // townsfolk move in as soon as they can
    const tr = ready.filter(id => NPCS[id].traveller);
    if (tr.length) { arrive(tr[Math.floor(Math.random() * tr.length)]); npcClock = -20; } // travellers turn up one at a time, in a different order each save
  }
  for (const id in G.npcs) {
    const n = G.npcs[id]; if (!n.here) continue;
    n.walking = false;
    if (n.talk > 0) { n.talk -= dt; n.dir = Math.sign(G.p.x - n.x) || n.dir; continue; }
    if ((n.wait -= dt) > 0) continue;
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    if (d < 2) { n.wait = 2 + Math.random() * 4; pickWander(n); continue; }
    const sp = 20 * dt, nx = n.x + dx / d * sp, ny = n.y + dy / d * sp;
    if (!walkable(Math.floor(nx / T), Math.floor(ny / T))) { pickWander(n); n.wait = 1; continue; }
    n.x = nx; n.y = ny; n.dir = Math.sign(dx) || n.dir; n.walking = true; n.anim = (n.anim || 0) + dt;
  }
}
function pickWander(n) {
  for (let i = 0; i < 10; i++) {
    const x = n.hx + rand(-44, 44), y = n.hy + rand(-30, 30);
    if (walkable(Math.floor(x / T), Math.floor(y / T))) { n.tx = x; n.ty = y; return; }
  }
  n.tx = n.hx; n.ty = n.hy;
}
function arrive(id) {
  const lands = G.lands.map((l, i) => l.o ? i : -1).filter(i => i >= 0);
  const home = NPCS[id].home ? lands.filter(i => G.lands[i].b === NPCS[id].home) : [];
  const li = id === 'merchant' ? landIdx(...START) : home.length ? home[Math.random() * home.length | 0] : lands[Math.random() * lands.length | 0];
  const lx = li % GW, ly = li / GW | 0;
  for (let t = 0; t < 60; t++) {
    const tx = lx * LS + irand(2, LS - 3), ty = ly * LS + irand(2, LS - 3);
    if (walkable(tx, ty) && walkable(tx, ty - 1)) {
      const x = (tx + .5) * T, y = (ty + .8) * T;
      G.npcs[id] = { stage: 0, x, y, hx: x, hy: y, tx: x, ty: y, wait: 2, here: 1, dir: -1 };
      notify(NPCS[id].arrive, 'quest'); Snd.talk();
      for (let i = 0; i < 12; i++) puff(x, y - 10, '#ffffff', 30, .6, 2);
      save(); return;
    }
  }
}
function npcAt(wx, wy) {
  for (const id in G.npcs) { const n = G.npcs[id]; if (n.here && Math.abs(wx - n.x) < 9 && wy > n.y - 28 && wy < n.y + 3) return id; }
  return null;
}
const npcQuest = id => { const n = G.npcs[id]; if (n.qwait && nowDays() < n.qwait) return null; return NPCS[id].quests[n.stage]; };
function drawNpc(id) {
  const n = G.npcs[id], [skin, hat, face] = NPCS[id].look;
  const f = n.walking ? Math.floor(n.anim / .16) % 4 : 0;
  const sp = Chars.get(skin, 'front', f, hat, face), px = Math.round(n.x), py = Math.round(n.y);
  const b = n.walking ? 0 : Math.sin(time * 2.2 + px) * .02;
  ctx.drawImage(shadows.m, px - 8, py - 3);
  const bob = n.walking ? -Math.round(Math.abs(Math.sin(n.anim / .16 * Math.PI / 2)) * 1.4) : 0;
  ctx.save(); ctx.translate(px, py + 1 + bob); if (n.walking) ctx.transform(1, 0, -(n.dir || 1) * .05, 1, 0, 0); ctx.scale((n.dir || 1) * (1 - b), 1 + b); ctx.drawImage(sp, -(sp.width >> 1), -sp.height + 1); ctx.restore();
  // speech bubble: "!" when you can hand in, "..." while they still need things
  const q = npcQuest(id); if (!q) return;
  const ready = hasAll(q.need), by = py - 46 + Math.round(Math.sin(time * 4) * (ready ? 2 : 1));
  ctx.fillStyle = Art.OUT; ctx.fillRect(px - 5, by - 1, 11, 11); ctx.fillRect(px - 1, by + 10, 3, 2);
  ctx.fillStyle = ready ? '#ffd23f' : '#ffffff'; ctx.fillRect(px - 4, by, 9, 9);
  ctx.fillStyle = Art.OUT;
  if (ready) { ctx.fillRect(px, by + 1, 1, 5); ctx.fillRect(px, by + 7, 1, 1); }
  else { ctx.fillRect(px - 2, by + 6, 1, 1); ctx.fillRect(px, by + 6, 1, 1); ctx.fillRect(px + 2, by + 6, 1, 1); }
}
// the original townsfolk become playable once you've done everything they asked
const SKIN_FROM = { merchant: "Finish all of the Merchant's requests", fisher: "Finish all of the Fisher's requests", hermit: "Finish all of the Hermit's requests", tinkerer: "Finish all of the Tinkerer's requests", witch: "Finish all of the Witch's requests" };
function npcGive(id) {
  const q = npcQuest(id); if (!q || !hasAll(q.need)) { Snd.err(); return; }
  takeAll(q.need); G.npcs[id].stage++; G.stats.npcDone++;
  if (G.npcs[id].stage < NPCS[id].quests.length) G.npcs[id].qwait = nowDays() + QUEST_GAP * (1 - fx('questFast')); // their next request takes a while
  grantReward(q.reward); ui.dlg = { id, step: 'thanks', line: thanksLine(id), pick: Math.random() };
  if (SKIN_FROM[id] && G.npcs[id].stage >= NPCS[id].quests.length && !G.ward.skins.includes(id)) setTimeout(() => grantReward(['skin', id]), 2700);
  save(); renderUI();
}

// ---------------- quest board ----------------
function boardEnsure() {
  if (G.board && G.board.day === G.day) return;
  G.board = { day: G.day, list: [newBounty(), newBounty(), newBounty()] };
}
function newBounty() {
  const n = landsOwned(), pool = BOUNTY.filter(b => b[1] <= n);
  const [id, , lo, hi] = pool[Math.random() * pool.length | 0], k = irand(lo, hi), v = ITEMS[id].sell || 1;
  return { id, n: k, coins: Math.round(k * v * 1.7 + 8), xp: Math.round(k * v * .5 + 6), done: 0 };
}
function deliverBounty(i) {
  const b = G.board.list[i]; if (!b || b.done || count(b.id) < b.n) { Snd.err(); return; }
  take(b.id, b.n); b.done = 1; const got = gainCoins(Math.round(b.coins * (1 + fx('bounty')))); G.stats.bounties++;
  feedAdd('coin', got); addXP(b.xp); Snd.sell(); save(); renderUI();
}

// ---------------- shrine ----------------
// any relic you don't have yet can be chosen; G.shrine counts how many offerings you've made
const shrineHas = o => G.ward.items.includes(o.reward[1]);
function shrineOffer(i) {
  const o = SHRINE[i]; if (!o || shrineHas(o) || !hasAll(o.need)) { Snd.err(); return; }
  takeAll(o.need); G.shrine = (G.shrine || 0) + 1; shake(3, .3);
  const s = ui.arg; if (s) { const c = structCenter(s); for (let k = 0; k < 18; k++) puff(c.x, c.y - 14, k % 2 ? '#b884ff' : '#ffe27a', 50, .8, 2, -30); }
  grantReward(o.reward); save(); renderUI();
}

// ---------------- "how to get" text for tooltips ----------------
function howToGet(id) {
  const out = [];
  for (const [rk, r] of Object.entries(RES)) if (r.drops.some(d => d[0] === id)) {
    const biomes = Object.values(BIOMES).filter(b => b.weights[rk]).map(b => b.name);
    out.push(`Mine ${r.name} (${biomes.join(', ')})${r.unlock ? ` once you own ${r.unlock} lands` : ''}`);
  }
  for (const [sk, sd] of Object.entries(STRUCTS)) for (const rid of sd.recipes || []) {
    const r = RECIPES[rid]; if (r.out !== id) continue;
    out.push(`Craft at a ${sd.name} from ${Object.entries(r.in).map(([i, n]) => `${n} ${ITEMS[i].name}`).join(' + ')}`);
  }
  for (const c of Object.values(CROPS)) if (c.out === id) out.push(`Grow from ${ITEMS[c.seed].name} in a Farm Plot`);
  for (const sh of SHOP) if (sh.id === id) out.push(`Buy at a Market for ${sh.price} coins`);
  if (id === 'coin') out.push('Mine rocks, sell at a Market, mint bars at a Forge');
  return out;
}
