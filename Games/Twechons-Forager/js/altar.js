// Twechon's Forager — round 18: the Altar of Hearts gives you things now. Each visit it offers two random gifts;
// give up one heart for good to take one, then it offers two new ones. (The old secret recipes come from quests.)

const GEMS = [['crystal', 8], ['amethyst', 6], ['starShard', 3], ['voidShard', 3], ['goldBar', 8], ['emerald', 4], ['moonstone', 8]];
const ofUse = u => Object.keys(ITEMS).filter(id => ITEMS[id].use === u);
const GIFTS = {
  shape: { w: 3, make: () => { const id = pickOne(Object.keys(SHAPES)); return { id, n: 1 }; } },
  potion: { w: 3, make: () => ({ id: pickOne(ofUse('potion')), n: 3 }) },
  scroll: { w: 2, make: () => ({ id: pickOne(ofUse('scroll')), n: 3 }) },
  book: { w: .8, make: () => { const left = ofUse('book').filter(id => !count(id)); return left.length ? { id: pickOne(left), n: 1 } : null; } },
  gems: { w: 2, make: () => { const [id, n] = pickOne(GEMS); return { id, n }; } },
  coins: { w: 1.5, make: () => ({ id: 'coin', n: Math.max(100, Math.round(landPrice(G.bought) * .6 / 10) * 10) }) },
};
const pickOne = a => a[Math.random() * a.length | 0];
function rollAltar() {
  const out = [], kinds = Object.keys(GIFTS);
  for (let tries = 0; out.length < 2 && tries < 40; tries++) {
    let r = Math.random() * kinds.reduce((a, k) => a + GIFTS[k].w, 0), k = kinds[0];
    for (const kk of kinds) { r -= GIFTS[kk].w; if (r <= 0) { k = kk; break; } }
    if (out.some(o => o.k === k)) continue;
    const g = GIFTS[k].make(); if (g && g.id) out.push({ k, ...g });
  }
  G.altar = out;
}
const giftName = g => g.k === 'shape' ? `${SHAPES[g.id].name} shape` : g.k === 'coins' ? `${g.n} coins` : `${g.n > 1 ? g.n + ' ' : ''}${itemName(g.id)}${g.n > 1 && !/s$/.test(itemName(g.id)) ? 's' : ''}`;
const giftDesc = g => g.k === 'shape' ? SHAPES[g.id].desc : g.k === 'coins' ? 'A pile of coins, bigger the more land you own.' : ITEMS[g.id].desc;
const giftIcon = g => g.k === 'shape' ? 'shape_' + g.id : g.id;
function altarTake(i) {
  const g = (G.altar || [])[i]; if (!g) return;
  if (maxHP() <= 4) { toast('You need at least three hearts to give one away.'); Snd.err(); return; }
  G.heartsGiven++; fxDirty(); G.hp = Math.min(G.hp, maxHP()); G.stats.altarGifts = (G.stats.altarGifts || 0) + 1;
  Snd.roar(); shake(3, .4); for (let k = 0; k < 20; k++) puff(G.p.x, G.p.y - 14, '#ee3f58', 60, .8, 2);
  if (g.k === 'shape') { G.shapes[g.id] = (G.shapes[g.id] || 0) + 1; fxDirty(); notify(`${SHAPES[g.id].name} ${G.shapes[g.id]} joins you`, 'shape_' + g.id); }
  else if (g.k === 'coins') for (let k = 0; k < 8; k++) spawnDrop('coin', Math.ceil(g.n / 8), G.p.x, G.p.y - 24, true);
  else for (let k = 0; k < g.n; k++) spawnDrop(g.id, 1, G.p.x, G.p.y - 24, true);
  banner('The altar accepts', giftName(g));
  rollAltar(); save(); renderUI();
}
function altarHTML(a) {
  if (!G.altar || !G.altar.length) rollAltar();
  const can = maxHP() > 4;
  return `<div class="say card">Give up one heart for good and take one of these gifts. The altar offers two new ones each time. You have ${maxHP() / 2} heart${maxHP() > 2 ? 's' : ''}${can ? '' : ' (you need at least three to give one away)'}.</div>
    <div class="gifts">${G.altar.map((g, i) => `<div class="gift card">${img(giftIcon(g), 'big')}<b>${esc(giftName(g))}</b><p class="sub">${esc(giftDesc(g))}</p><button class="pbtn y" data-altar="${i}" ${can ? '' : 'disabled'}>${img('heart', 'ic')} Give a heart</button></div>`).join('')}</div>
    ${a.found ? '' : `<button class="link" data-demolish="1">Pick up Altar of Hearts (full refund)</button>`}`;
}
