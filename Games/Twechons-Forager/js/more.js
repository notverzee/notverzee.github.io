// More skills (every skill-tree card holds 25), plus the buildings and items they unlock:
// Recycler, Compost Bin + Fertilizer, Rain Totem, Bank, Order Board (daily orders), Challenge Shrine (wave fights), Royal Jelly.
(() => {
  const { ITEMS, RECIPES, STRUCTS, SKILLS } = DATA;
  const S = (name, icon, desc, fx = {}) => ({ name, pos: [0, 0], icon, desc, fx });
  Object.assign(SKILLS, {
    // crafting & building
    overclock: S('Overclock', 's_furnace', 'Stations work 20% faster.', { craft: .2 }),
    assembly: S('Assembly Line', 'hammer', 'Station queues hold 4 more crafts (12 in all).', { queue: 4 }),
    recycler: S('Recycling', 's_recycler', 'Unlocks the Recycler: turn things you made back into half their materials.'),
    demolition: S('Demolition', 'bomb', 'Bomb blasts are 40% bigger, and your own bombs never hurt you.', { bombSize: .4, bombSafe: 1 }),
    wandwright: S('Wandwright', 's_wandAltar', 'Wand Altar upgrades cost 30% less.', { wandUpDisc: .3 }),
    // nature & farming
    florist: S('Florist', 'flower', 'Flowers, bushes, cotton and cacti drop an extra item 40% of the time.', { plantBonus: .4 }),
    beekeeper: S('Beekeeper', 'honey', 'Beehives work 50% faster, and now and then make Royal Jelly.', { hiveFast: .5, jelly: .1 }),
    greenThumb: S('Green Thumb', 'seedWheat', 'Crops grow 25% faster.', { crop: .25 }),
    composting: S('Composting', 's_compost', 'Unlocks the Compost Bin: turn spare crops into Fertilizer that finishes a crop instantly.'),
    rainDance: S('Rain Dance', 's_rainTotem', 'Unlocks the Rain Totem: plots around it are always watered and grow faster.'),
    animalFriend: S('Animal Friend', 'egg', 'Animals are ready to collect from 30% sooner.', { animalFast: .3 }),
    fairyFriend: S('Fairy Friend', 's_fairyRing', 'Fairy Rings bless you by day too, and blessings last twice as long.', { fairy: 1 }),
    // trade & treasure
    caravan: S('Caravan', 's_tent', "Travellers' next requests come 30% sooner.", { questFast: .3 }),
    bargainer: S('Bargainer', 'map', 'New land costs 10% less.', { land: .1 }),
    antiquarian: S('Antiquarian', 'chest_i', 'Picnics and old carts hold twice as much, and digging finds something 15% more often.', { findBonus: 1, digLuck: .15 }),
    investor: S('Investor', 's_bank', 'Unlocks the Bank: coins you save there earn interest every day.'),
    goldTouch: S('Golden Touch', 'coin', 'Earn 10% more coins from everything.', { coins: .1 }),
    courier: S('Courier', 's_orderBoard', 'Unlocks the Order Board: three new delivery orders every day.'),
    tycoon: S('Tycoon', 's_forge', 'The Forge mints 25% more coins.', { mint: .25 }),
    luckyCharm: S('Lucky Charm', 's_arcade', 'Game Corner games pay out one more prize round a day, and prizes are worth 25% more.', { mgRounds: 1, mgPrize: .25 }),
    // combat & magic
    berserker: S('Berserker', 'heart', 'At 2 hearts or less, everything you hit takes 50% more damage.', { rage: .5 }),
    challenger: S('Challenger', 's_trial', 'Unlocks the Challenge Shrine: fight three waves of enemies once a day for a prize.'),
  });
  Object.assign(STRUCTS, {
    recycler: { cat: 'make', name: 'Recycler', w: 2, h: 2, kind: 'recycle', skill: 'recycler', cost: { ironBar: 6, copperBar: 4, stone: 20 }, desc: 'Feed it things you made and get half their materials back.' },
    compost: { cat: 'farm', name: 'Compost Bin', w: 1, h: 1, kind: 'craft', skill: 'composting', cost: { wood: 15, clay: 6 }, desc: 'Turns spare crops and berries into Fertilizer.', recipes: ['fertilizer', 'fertilizerB'] },
    rainTotem: { cat: 'farm', name: 'Rain Totem', w: 1, h: 2, kind: 'totem', skill: 'rainDance', cost: { wood: 20, crystal: 2, cotton: 6 }, desc: 'Plots within 4 tiles are always watered and grow 25% faster.' },
    bank: { cat: 'trade', name: 'Bank', w: 2, h: 2, kind: 'bank', skill: 'investor', cost: { brick: 20, goldBar: 5, glass: 4 }, desc: 'Save coins here. Each new day they earn 3% interest (up to 5,000 coins a day).' },
    orderBoard: { cat: 'trade', name: 'Order Board', w: 2, h: 1, kind: 'orders', skill: 'courier', cost: { wood: 25, thread: 4 }, desc: 'Three delivery orders a day. Fill them for coins, XP and sometimes a Spirit Orb.' },
    trial: { cat: 'defense', name: 'Challenge Shrine', w: 2, h: 2, kind: 'trial', skill: 'challenger', cost: { stone: 30, obsidian: 4, ironBar: 4 }, desc: 'Once a day, fight three waves of enemies around it for a prize chest.' },
  });
  Object.assign(ITEMS, {
    fertilizer: { name: 'Fertilizer', desc: 'Use it from your hotbar next to a growing crop to finish it instantly.', use: 'fertilizer', sell: 6 },
    royalJelly: { name: 'Royal Jelly', desc: 'A rare treat from well-kept hives. Restores lots of energy and two hearts.', food: 60, heal: 4, sweet: 1, sell: 45 },
  });
  Object.assign(RECIPES, {
    fertilizer: { out: 'fertilizer', n: 2, in: { berries: 6, wheat: 2 }, t: 12 },
    fertilizerB: { out: 'fertilizer', n: 3, in: { pumpkin: 1, flower: 2 }, t: 12 },
  });
})();

// ---------------- Recycler ----------------
const recipeFor = id => { const r = RECIPES[id]; return r && r.out === id && !r.special && r.in && Object.keys(r.in).length ? r : null; };
function recycleBack(id, k) { const r = recipeFor(id), o = {}; for (const [m, n] of Object.entries(r.in)) { const g = Math.floor(n * k * .5 / (r.n || 1)); if (g > 0 && ITEMS[m]) o[m] = g; } return o; }
function recycleHTML() {
  const ids = [...new Set(G.inv.map(s => s.id))].filter(id => recipeFor(id));
  if (!ids.length) return '<div class="say card">Nothing in your bag can be recycled. Things you craft (bars, glass, food, potions...) can go in here.</div>';
  return `<div class="say card">Put in something you made and get back half of what it took. Small batches round down, so recycle in bulk.</div><div class="list">${ids.map(id => {
    const n = bagCount(id), one = recycleBack(id, 1), all = recycleBack(id, n), show = o => Object.entries(o).map(([m, c]) => `<span class="cost ok" data-tip="i:${m}">${img(m)}${c}</span>`).join('') || '<span class="sub">too few</span>';
    return `<div class="rcard card">${img(id, 'big')}<div class="ci"><b>${ITEMS[id].name} <span class="have">x${n}</span></b><p class="sub">One gives:</p><div class="costs">${show(one)}</div><p class="sub">All ${n} give:</p><div class="costs">${show(all)}</div></div>
      <div class="btns"><button class="pbtn" data-recy="${id}:1" ${Object.keys(one).length ? '' : 'disabled'}>Recycle 1</button><button class="pbtn y" data-recy="${id}:all" ${Object.keys(all).length ? '' : 'disabled'}>All</button></div></div>`;
  }).join('')}</div>`;
}
function recycleDo(id, which) {
  const n = which === 'all' ? bagCount(id) : 1, o = recycleBack(id, n); if (!Object.keys(o).length) { Snd.err(); return; }
  take(id, n); const s = ui.arg, c = s ? structCenter(s) : { x: G.p.x, y: G.p.y };
  for (const [m, k] of Object.entries(o)) { const left = addItem(m, k); for (let i = 0; i < left; i++) spawnDrop(m, 1, c.x, c.y - 8, true); feedAdd(m, k); }
  for (let i = 0; i < 10; i++) puff(c.x, c.y - 10, i % 2 ? '#7bdc69' : '#c3c7d6', 35, .5, 2); Snd.craft(); renderUI(); save();
}

// ---------------- Fertilizer ----------------
function useFertilizer(id) {
  const w = heldAt || { x: G.p.x + (G.dir || 1) * 12, y: G.p.y };
  let best = null, bd = 44;
  for (const s of G.structs) if (s.k === 'plot' && s.crop && s.crop.g < 1) { const d = Math.hypot((s.tx + .5) * T - w.x, (s.ty + .5) * T - w.y); if (d < bd) { bd = d; best = s; } }
  if (!best) { toast('Stand next to a growing crop to use Fertilizer.'); Snd.err(); return; }
  take(id, 1); best.crop.g = 1; best.pop = time; const x = (best.tx + .5) * T, y = (best.ty + .5) * T;
  for (let i = 0; i < 12; i++) puff(x, y, i % 2 ? '#7bdc69' : '#c4844d', 30, .6, 2, -20); Snd.pop(); uiDirty(true);
}
// plots near a Rain Totem (used by the crop code)
const totemNear = s => G.structs.some(t => t.k === 'rainTotem' && Math.abs(t.tx - s.tx) <= 4 && Math.abs(t.ty + 1 - s.ty) <= 4);

// ---------------- Bank ----------------
const BANK_RATE = .03, BANK_CAP = 5000;
function bankTick() {
  const b = G.bank; if (!b) return;
  if (b.day === undefined) b.day = G.day;
  if (G.day > b.day) {
    const days = Math.min(7, G.day - b.day); let got = 0;
    for (let i = 0; i < days; i++) { const n = Math.min(BANK_CAP, Math.floor(b.c * BANK_RATE)); b.c += n; got += n; }
    b.day = G.day; b.last = got;
    if (got > 0 && G.structs.some(s => s.k === 'bank')) notify(`The Bank paid ${fmtN(got)} coins of interest`, 'coin');
  }
}
function bankHTML() {
  const b = G.bank, next = Math.min(BANK_CAP, Math.floor(b.c * BANK_RATE));
  return `<div class="say card">Coins in the Bank earn ${BANK_RATE * 100}% interest every new day (up to ${fmtN(BANK_CAP)} a day). You can take them out any time.</div>
    <div class="rcard card">${img('coin', 'big')}<div class="ci"><b>Saved: ${fmtN(b.c)} coins</b><p class="sub">Tomorrow's interest: <span class="gold">+${fmtN(next)}</span>${b.last ? ` · last paid ${fmtN(b.last)}` : ''}</p><p class="sub">In your wallet: ${fmtN(G.coins)}</p></div></div>
    <h3 class="mini-h">Put in</h3><div class="btns">${[100, 1000, 10000].map(n => `<button class="pbtn" data-bank="in:${n}" ${G.coins >= n ? '' : 'disabled'}>${fmtN(n)}</button>`).join('')}<button class="pbtn y" data-bank="in:half" ${G.coins > 1 ? '' : 'disabled'}>Half</button><button class="pbtn y" data-bank="in:all" ${G.coins ? '' : 'disabled'}>All</button></div>
    <h3 class="mini-h">Take out</h3><div class="btns">${[100, 1000, 10000].map(n => `<button class="pbtn" data-bank="out:${n}" ${b.c >= n ? '' : 'disabled'}>${fmtN(n)}</button>`).join('')}<button class="pbtn y" data-bank="out:all" ${b.c ? '' : 'disabled'}>All</button></div>`;
}
function bankDo(arg) {
  const [dir, v] = arg.split(':'), b = G.bank, have = dir === 'in' ? G.coins : b.c;
  const n = v === 'all' ? have : v === 'half' ? Math.floor(have / 2) : Math.min(have, +v); if (n <= 0) { Snd.err(); return; }
  if (dir === 'in') { G.coins -= n; b.c += n; } else { b.c -= n; G.coins += n; }
  Snd.coin(); renderUI(); hud(); save();
}

// ---------------- Order Board (daily delivery orders) ----------------
function orderPool() {
  const ids = new Set([...Object.keys(G.stats.made || {}), ...Object.keys(G.stats.prod || {})]);
  for (const t of Object.keys(G.stats.minedType || {})) if (RES[t]) for (const [id] of RES[t].drops) ids.add(id);
  return [...ids].filter(id => ITEMS[id] && ITEMS[id].sell && !['coin', 'spiritOrb'].includes(id) && !ITEMS[id].use);
}
function ordersFresh() {
  const o = G.orders; if (o.day === G.day && o.list.length) return;
  const pool = orderPool(); o.day = G.day; o.list = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const id = pool.splice(irand(0, pool.length - 1), 1)[0], sp = ITEMS[id].sell;
    const n = Math.max(2, Math.min(40, Math.round((i === 2 ? 220 : 90) / sp)));
    o.list.push({ id, n, coins: Math.round(n * sp * (i === 2 ? 3 : 2.2) + 20), xp: 10 + Math.round(n * sp / 8), orb: i === 2 ? .35 : 0, done: 0 });
  }
}
function ordersHTML() {
  ordersFresh(); const o = G.orders;
  if (!o.list.length) return '<div class="say card">No orders yet. Gather and make a few things first, then check back.</div>';
  return `<div class="say card">New orders every morning. The last one is a big order with a chance of a Spirit Orb.</div><div class="list">${o.list.map((q, i) => {
    const have = count(q.id);
    return `<div class="rcard card${q.done ? ' done' : ''}">${img(q.id, 'big')}<div class="ci"><b>${q.n} ${ITEMS[q.id].name}${i === 2 ? ' <span class="have">big order</span>' : ''}</b><p class="sub">You have ${have}/${q.n}</p><div class="costs"><span class="cost ok">${img('coin')}${fmtN(q.coins)}</span><span class="cost ok">+${q.xp} XP</span>${q.orb ? `<span class="cost ok" data-tip="i:spiritOrb">${img('spiritOrb')}${Math.round(q.orb * 100)}%</span>` : ''}</div></div>
      ${q.done ? '<p class="ok">Delivered</p>' : `<button class="pbtn y" data-order="${i}" ${have >= q.n ? '' : 'disabled'}>Deliver</button>`}</div>`;
  }).join('')}</div>`;
}
function orderDo(i) {
  const q = G.orders.list[i]; if (!q || q.done || count(q.id) < q.n) { Snd.err(); return; }
  take(q.id, q.n); q.done = 1; G.stats.orders = (G.stats.orders || 0) + 1;
  const g = gainCoins(q.coins); feedAdd('coin', g); addXP(q.xp, G.p.x, G.p.y - 20);
  let extra = ''; if (q.orb && Math.random() < q.orb) { addItem('spiritOrb', 1) || spawnDrop('spiritOrb', 1, G.p.x, G.p.y - 10, true); extra = ' and a Spirit Orb!'; }
  Snd.quest(); banner('Order delivered', `${fmtN(g)} coins${extra}`); renderUI(); hud(); save();
}

// ---------------- Challenge Shrine (three waves, once a day) ----------------
const TRIAL_WAVES = [3, 5, 7], TRIAL_TIME = 120;
let trial = null; // { s, wave, t }
function trialHTML() {
  const s = ui.arg, won = s.won === G.day;
  const kinds = trialKinds(s).map(k => ENEMIES[k].name).join(', ');
  return `<div class="say card">Ring the shrine to call ${TRIAL_WAVES.length} waves of enemies (${TRIAL_WAVES.join(', then ')}). Beat them all within ${TRIAL_TIME / 60} minutes without leaving the shrine's land to win a prize chest. One win a day.</div>
    <p class="sub">Enemies here: ${kinds}</p><p class="sub">Prize: coins, a Spirit Orb, bombs and a rare find.</p>
    ${won ? '<p class="ok">You won today. Come back tomorrow.</p>' : trial ? '<p class="gold">A challenge is already running!</p>' : '<button class="pbtn y wide" data-trial="1">Start the challenge</button>'}`;
}
const trialLand = s => (Math.floor(s.ty / LS)) * GW + Math.floor(s.tx / LS);
function trialKinds(s) {
  const b = G.lands[trialLand(s)].b, ks = Object.keys(ENEMIES).filter(k => ENEMIES[k].where.includes(b) || (ENEMIES[k].night || []).includes(b));
  return ks.length ? ks : ['goo', 'shadow'];
}
function trialStart() {
  const s = ui.arg; if (trial || s.won === G.day) return;
  if (G.dg) { toast('Not in a dungeon.'); return; }
  trial = { s, wave: 0, t: TRIAL_TIME }; closeUI(); trialWave();
}
function trialWave() {
  const s = trial.s, c = structCenter(s), ks = trialKinds(s), land = trialLand(s), n = TRIAL_WAVES[trial.wave];
  banner(`Wave ${trial.wave + 1} of ${TRIAL_WAVES.length}`, `${n} enemies. ${Math.ceil(trial.t)} seconds left.`); Snd.roar && Snd.roar();
  for (let i = 0, tries = 0; i < n && tries < 80; tries++) {
    const a = Math.random() * 6.28, d = rand(40, 80), x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d, tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (!walkable(tx, ty)) continue;
    const f = makeFoe(ks[irand(0, ks.length - 1)], x, y, land); f.night = false; f.trial = 1; f.act = 9; i++;
  }
}
function trialTick(dt) {
  if (!trial) return; const s = trial.s; trial.t -= dt;
  const alive = foes.filter(f => f.trial && f.dying === undefined), c = structCenter(s);
  const away = !G.structs.includes(s) || G.dg || Math.hypot(G.p.x - c.x, G.p.y - c.y) > LS * T * .9;
  if (trial.t <= 0 || away || G.hp <= 0) {
    for (const f of alive) { for (let j = 0; j < 8; j++) puff(f.x, f.y - 6, '#b884ff', 30, .5, 2); foes.splice(foes.indexOf(f), 1); }
    trial = null; banner('Challenge failed', away ? 'You left the shrine behind.' : "Time's up. Try again!"); Snd.err(); return;
  }
  if (Math.floor(trial.t) !== Math.floor(trial.t + dt) && trial.t < 30) float(`${Math.ceil(trial.t)}`, c.x, c.y - 34, '#ff5b6e');
  if (alive.length) return;
  trial.wave++;
  if (trial.wave < TRIAL_WAVES.length) { trialWave(); return; }
  s.won = G.day; G.stats.trials = (G.stats.trials || 0) + 1; trial = null;
  const coins = Math.round(Math.max(150, landPrice(Math.max(1, landsOwned()))) * .5), rare = ['crystal', 'starShard', 'amethyst', 'moonstone'].filter(id => ITEMS[id]);
  const prize = { spiritOrb: 1, bomb: 3 }; prize[rare[irand(0, rare.length - 1)]] = 2;
  for (const [id, n] of Object.entries(prize)) { const left = addItem(id, n); for (let i = 0; i < left; i++) spawnDrop(id, 1, c.x, c.y - 8, true); feedAdd(id, n); }
  const g = gainCoins(coins); feedAdd('coin', g); addXP(60, c.x, c.y - 20);
  for (let i = 0; i < 30; i++) puff(c.x + rand(-16, 16), c.y - 10, ['#ffd23f', '#ff5b6e', '#ffffff'][i % 3], 60, .9, 2, -30);
  Snd.quest(); banner('Challenge won!', `${fmtN(g)} coins, a Spirit Orb, bombs and more`); save();
}

// ---------------- shared hooks ----------------
const MORE_UI = { recycle: ['Recycler', recycleHTML], bank: ['Bank', bankHTML], orders: ['Order Board', ordersHTML], trial: ['Challenge Shrine', trialHTML] };
function moreEnsure(g) {
  g.bank = g.bank || { c: 0 }; g.orders = g.orders || { day: -1, list: [] }; if (typeof museumEnsure === 'function') museumEnsure(g);
}
function moreTick(dt) { bankTick(); trialTick(dt); if (typeof museumTick === 'function') museumTick(dt); }
function moreArt() {
  const { mk, outline, spr, urls } = Art;
  const reg = (k, s, icon) => { outline(s); spr[k] = s.c; urls['s_' + k] = s.c.toDataURL(); if (icon) { spr['i_' + k] = s.c; urls[k] = urls['s_' + k]; } };
  // Recycler: a green bin with arrows
  let s = mk(32, 30, 2); s.r(4, 8, 24, 20, '#3f8f4e'); s.r(4, 8, 24, 3, '#5fb86a'); s.r(2, 5, 28, 4, '#2f6b3a'); s.r(13, 0, 6, 6, '#6a6f80');
  for (const [x1, y1, x2, y2] of [[16, 12, 11, 20], [11, 21, 21, 21], [21, 20, 16, 12]]) s.line(x1, y1, x2, y2, '#d9f7d0'); s.poly([[14, 11], [18, 11], [16, 14]], '#d9f7d0'); s.poly([[9, 19], [12, 23], [9, 23]], '#d9f7d0'); s.poly([[23, 19], [23, 23], [20, 23]], '#d9f7d0'); s.r(8, 22, 16, 2, '#2f6b3a'); s.r(26, 12, 2, 10, '#c3c7d6'); reg('recycler', s);
  // Compost Bin: wooden slats with greens peeking out
  s = mk(18, 18, 1); s.r(2, 6, 14, 12, '#8a5a32'); for (const x of [2, 7, 12]) s.r(x, 6, 4, 12, x === 7 ? '#a0673a' : '#8a5a32'); s.r(2, 10, 14, 1, '#5e3a1e');
  s.ell(9, 6, 6, 2.5, '#5a3a24'); s.p(6, 4, '#7bdc69'); s.p(10, 3, '#7bdc69'); s.p(12, 5, '#ffd23f'); reg('compost', s);
  // Rain Totem: a carved pole with a little cloud
  s = mk(18, 36, 1); s.r(7, 12, 5, 24, '#a0673a'); s.r(7, 12, 2, 24, '#c4844d'); s.r(5, 20, 9, 3, '#5e3a1e'); s.p(8, 16, '#2a1a3e'); s.p(10, 16, '#2a1a3e');
  s.ell(9, 6, 7, 4, '#e6eef8'); s.ell(5, 7, 3.5, 3, '#ffffff'); s.ell(13, 7, 3.5, 3, '#ffffff'); for (const x of [5, 9, 13]) s.r(x, 11, 1, 2, '#5fd4ff'); reg('rainTotem', s);
  // Bank: stone front with columns and a gold coin sign
  s = mk(32, 32, 2); s.poly([[2, 10], [16, 2], [30, 10]], '#c3c7d6'); s.r(2, 10, 28, 3, '#9aa0b4'); for (const x of [5, 12, 19, 26]) s.r(x, 13, 3, 15, '#e6e8f0'); s.r(2, 27, 28, 4, '#9aa0b4');
  s.disc(16, 7, 2.5, '#ffd23f'); s.p(16, 7, '#e0a800'); s.r(14, 19, 4, 8, '#5a3a24'); reg('bank', s);
  // Order Board: a wide board with crates
  s = mk(32, 22, 1); s.r(3, 14, 2, 8, '#5e3a1e'); s.r(27, 14, 2, 8, '#5e3a1e'); s.r(1, 2, 30, 13, '#a0673a'); s.r(1, 2, 30, 2, '#c4844d');
  for (const [x, c] of [[4, '#fff3c4'], [12, '#ffd6e0'], [20, '#d0f0ff']]) { s.r(x, 5, 7, 8, c); s.r(x + 1, 7, 5, 1, '#8a8aa0'); s.r(x + 1, 9, 4, 1, '#8a8aa0'); s.p(x + 3, 5, '#e8455a'); } reg('orderBoard', s);
  // Challenge Shrine: dark stone arch with a red flame
  s = mk(32, 34, 2); s.r(4, 12, 6, 20, '#4a4458'); s.r(22, 12, 6, 20, '#4a4458'); s.r(2, 8, 28, 5, '#5a5468'); s.r(2, 8, 28, 1, '#7a7488'); s.r(1, 30, 30, 4, '#3a3448');
  s.r(13, 18, 6, 12, '#2a2433'); s.poly([[16, 14], [20, 22], [16, 26], [12, 22]], '#ff5b6e'); s.poly([[16, 17], [18, 22], [16, 24], [14, 22]], '#ffd23f');
  for (const x of [6, 25]) s.p(x, 16, '#ff5b6e'); reg('trial', s);
  // items
  let c = mk(14, 14, 0); c.r(3, 4, 8, 9, '#c4844d'); c.r(3, 4, 8, 2, '#e0a86a'); c.ell(7, 4, 4, 1.5, '#5a3a24'); c.p(5, 2, '#7bdc69'); c.p(8, 1, '#7bdc69'); c.r(5, 8, 4, 2, '#7bdc69'); outline(c); spr.i_fertilizer = c.c; urls.fertilizer = c.c.toDataURL();
  c = mk(14, 14, 0); c.r(4, 3, 6, 2, '#c3c7d6'); c.r(3, 5, 8, 8, '#fff3c4'); c.r(3, 9, 8, 4, '#ffd23f'); c.p(5, 7, '#ffffff'); c.r(4, 2, 6, 1, '#e8455a'); outline(c); spr.i_royalJelly = c.c; urls.royalJelly = c.c.toDataURL();
}
function moreInit() {
  moreArt(); if (typeof skillIconsInit === 'function') skillIconsInit(); if (typeof museumInit === 'function') museumInit();
  $('win').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.recy) { const [id, w] = d.recy.split(':'); recycleDo(id, w); }
    else if (d.bank) bankDo(d.bank);
    else if (d.order) orderDo(+d.order);
    else if (d.trial) trialStart();
  });
}
