// Twechon's Forager — traveller shops you can walk into.
// Build a Traveller Shop, pick who runs it, then tap it to go inside: browse the stands, buy what's in stock
// (it restocks every morning), chat to the shopkeeper, and say hi to whoever else has dropped by,
// sometimes even a friendly goo. Walk out of the door (or press Esc) to leave.
// Shop names, stock and every line here are placeholders for Liam to replace.

const SHOPS = {
  merchant: { name: 'General Store', a: '#e8455a', b: '#fefefe', wall: '#e8d4a8', stock: ['seedWheat', 'seedPumpkin', 'bread', 'jar', 'lureFeed', 'cloth', 'ironBar', 'glass'] },
  fisher: { name: 'Bait & Tackle', a: '#2f8ccc', b: '#fefefe', wall: '#b8d8e8', stock: ['lureFeed', 'lureSweet', 'lureStink', 'jar', 'berries', 'egg', 'bread'] },
  hermit: { name: 'Rock Shop', a: '#7f8296', b: '#c9ccd8', wall: '#cfc8bc', stock: ['stone', 'coal', 'ironOre', 'goldOre', 'crystal', 'clay', 'sand'] },
  tinkerer: { name: 'Workshop', a: '#c99a1a', b: '#3e3a4c', wall: '#d8cbb0', stock: ['ironBar', 'copperBar', 'goldBar', 'glass', 'coal', 'arrow'] },
  kirb: { name: 'Bakery', a: '#ff7ab8', b: '#fefefe', wall: '#ffe0ee', stock: ['bread', 'cake', 'cottonCandy', 'nuggets', 'pumpkinFries', 'cheeseSticks'] },
  sarah: { name: 'Tailor', a: '#8a5cf6', b: '#fefefe', wall: '#e4dcf4', stock: ['cloth', 'thread', 'yarn', 'wool', 'cotton'] },
  bally: { name: 'Pottery Studio', a: '#c4844d', b: '#f0e0c8', wall: '#ecd8c0', stock: ['clay', 'brick', 'pottery', 'sand'] },
  levity: { name: 'Flower Shop', a: '#7bdc69', b: '#fefefe', wall: '#e0f4d8', stock: ['flower', 'seedWheat', 'seedPumpkin', 'cotton', 'berries'] },
  ravity: { name: 'Forge Goods', a: '#e8451a', b: '#2a1d20', wall: '#d8b8a8', stock: ['obsidian', 'ember', 'magma', 'coal', 'ironBar'] },
  crt: { name: 'Electronics', a: '#4fb0ea', b: '#2a2438', wall: '#c8d4e0', stock: ['glass', 'copperBar', 'stormCell', 'ironBar'] },
  mended: { name: 'Star Gazer', a: '#2a1a50', b: '#ffd23f', wall: '#c8c0e0', stock: ['stardust', 'moonstone', 'starShard'] },
  neoVortex: { name: 'Void Exchange', a: '#6a3ac0', b: '#1d1430', wall: '#b8a8d8', stock: ['voidShard', 'nullDust', 'obsidian'] },
  apple: { name: 'Fruit Stand', a: '#e8455a', b: '#7bdc69', wall: '#f4e4c8', stock: ['berries', 'mango', 'pumpkin', 'cactusFruit'] },
  clint: { name: 'Lumber Yard', a: '#5c3820', b: '#c4844d', wall: '#dcc8a8', stock: ['wood', 'seedWheat', 'bench'] },
};
// friendly foes who sometimes hang around in shops
const FRIENDS = [
  { name: 'Gloop', spr: 'goo0', lines: ["Blorp! Don't worry, I'm one of the nice ones.", "I just like the warm floor in here.", "My cousins can be a bit rude. Sorry about them."] },
  { name: 'Gummy', spr: 'gummy0', lines: ["I came for the candy. I stayed for the company.", "Sweet place, right? Get it? Sweet?"] },
  { name: 'Shade', skin: 'shadowSticky', lines: ["Not every shadow bites.", "It's nice to be indoors where the light can't find me.", "Shh. I'm on a break."] },
  { name: 'Zib', skin: 'alien', lines: ["Greetings, Earth... island... person.", "Your coins are very shiny. We have none on my planet.", "I am only here to look. Mostly."] },
];
const SHOP_PRICE = id => Math.max(2, Math.round((ITEMS[id].sell || 1) * 2.2 * (1 - Math.min(.5, fx('shopCheap')))));

// ---------------- the building: picking a keeper, recoloured awnings ----------------
const shopOf = id => G.structs.find(s => s.k === 'shop' && s.who === id && s.found);       // their own shop, opened on new land
const builtShopOf = id => G.structs.find(s => s.k === 'shop' && s.who === id && !s.found); // one you built for them
const shopName = s => s.found ? SHOPS[s.who].name : 'Market Stall';
const shopKeepers = () => Object.keys(SHOPS).filter(id => NPCS[id] && G.npcs[id] && canMoveIn(id) && !builtShopOf(id));
function shopSprite(id) {
  const key = 'shop_' + id; if (Art.spr[key]) return key;
  const base = Art.spr.shop, S = SHOPS[id]; if (!base || !S) return 'shop';
  const c = document.createElement('canvas'); c.width = base.width; c.height = base.height; const x = c.getContext('2d'); x.drawImage(base, 0, 0);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(S.a), B = h(S.b);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] === 0xe8 && d[i + 1] === 0x45 && d[i + 2] === 0x5a) { d[i] = A[0]; d[i + 1] = A[1]; d[i + 2] = A[2]; }
    else if (d[i] === 0xfe && d[i + 1] === 0xfe && d[i + 2] === 0xfe) { d[i] = B[0]; d[i + 1] = B[1]; d[i + 2] = B[2]; }
  }
  x.putImageData(im, 0, 0); Art.spr[key] = c; return key;
}
function shopPickHTML(s) {
  const K = shopKeepers();
  return `<div class="say card">Who will run this shop? Anyone you've finished two requests for can open one.</div>` + (K.length
    ? `<div class="list">${K.map(id => `<div class="rcard card"><div class="port inset"><img src="${Chars.url(...NPCS[id].look)}" alt=""></div><div class="ci"><b>${NPCS[id].name}'s Market Stall</b><p class="sub">Everyday goods, different every morning</p></div><button class="pbtn y" data-shopkeep="${id}">Open shop</button></div>`).join('')}</div>`
    : `<p class="sub">Nobody can open a shop yet. Finish all of a traveller's requests first.</p>`) + `<button class="link" data-demolish="1">Pick up Traveller Shop (full refund)</button>`;
}
// a new shop opens on some of the lands you buy: never two in a row, and at least one every few lands
const SHOP_EVERY = 3;
const shopsLeft = () => Object.keys(SHOPS).filter(id => NPCS[id] && !shopOf(id));
const shopDue = () => G.bought >= 2 && shopsLeft().length > 0 && (G.bought - (G.lastShop || 0) >= SHOP_EVERY || (G.bought - (G.lastShop || 0) >= 2 && Math.random() < .35));
// sandbox worlds start with every land, so every traveller's shop is placed at once: on a land of their home biome when they have one
const shopShuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function sandboxShops() {
  const hasShop = new Set(G.structs.filter(x => x.k === 'shop').map(x => landIdx(x.tx / LS | 0, x.ty / LS | 0)));
  for (const id of shopShuffle(shopsLeft())) {
    const home = NPCS[id].home, idx = G.lands.map((l, i) => i).filter(i => G.lands[i].o && !hasShop.has(i));
    const lands = shopShuffle(idx.filter(i => G.lands[i].b === home)).concat(shopShuffle(idx.filter(i => G.lands[i].b !== home)));
    found: for (const i of lands) {
      const x0 = (i % GW) * LS, y0 = (i / GW | 0) * LS;
      for (let y = 2; y < LS - 3; y += 2) for (let x = 2; x < LS - 3; x += 2) {
        if (putStruct('shop', x0 + x, y0 + y, { who: id, found: 1 })) { hasShop.add(i); break found; }
      }
    }
  }
  G.sbxShops = 1;
}
function spawnShop(i, cx, cy) {
  const b = G.lands[i].b, left = shopsLeft(), local = left.filter(id => NPCS[id].home === b);
  const pool = local.length ? local : left.filter(id => !NPCS[id].home || G.npcs[id]).length ? left.filter(id => !NPCS[id].home || G.npcs[id]) : left;
  const id = pool[Math.random() * pool.length | 0];
  for (const [dx, dy] of [[-1, -1], [1, -2], [-3, 0], [2, 1], [-2, 2], [0, -4]]) {
    const s = putStruct('shop', cx + dx, cy + dy, { who: id, found: 1 });
    if (s) { G.lastShop = G.bought; for (let j = 0; j < 16; j++) puff((s.tx + 1) * T, (s.ty + 1) * T, '#ffd23f', 50, .7, 2); setTimeout(() => banner(`${NPCS[id].name}'s ${SHOPS[id].name} opened!`, 'A new shop to explore on your new land'), 2600); return s; }
  }
  return null;
}
function setKeeper(s, id) { s.who = id; Snd.quest(); banner(`${NPCS[id].name}'s Market Stall`, 'Open for business. New stock every morning.'); save(); closeUI(); }

// ---------------- the notice board: what's coming up ----------------
const fmtWait = sec => sec <= 0 ? 'now' : sec < 60 ? `in ${Math.ceil(sec)}s` : `in ${Math.floor(sec / 60)}m ${String(Math.ceil(sec % 60)).padStart(2, '0')}s`;
const qWaitSec = id => { const n = G.npcs[id]; return n && n.qwait ? (n.qwait - nowDays()) * DATA.DAY_LEN : 0; };
const anyRequestReady = () => Object.keys(G.npcs).some(id => G.npcs[id].here && npcQuest(id));
function noticeHTML() {
  const met = Object.keys(G.npcs).filter(id => NPCS[id]);
  const rows = met.map(id => {
    const N = NPCS[id], st = G.npcs[id], done = st.stage >= N.quests.length, q = npcQuest(id), w = qWaitSec(id);
    const what = done ? '<span class="sub">All requests done</span>' : q ? '<span class="ok">Has a request for you now</span>' : `<span class="gold" data-eta="${id}">Next request ${fmtWait(w)}</span>`;
    return { sort: done ? 3 : q ? 0 : 1 + w / 1e5, html: `<div class="rcard card${q ? ' on' : ''}"><div class="port inset"><img src="${Chars.url(...N.look)}" alt=""></div><div class="ci"><b>${N.name}</b><p>${what}${!done ? ` <span class="sub">(${st.stage + (q ? 1 : 0)}/${N.quests.length})</span>` : ''}</p></div></div>` };
  }).sort((a, b) => a.sort - b.sort).map(r => r.html).join('');
  const due = Object.keys(NPCS).filter(id => NPCS[id].traveller && !G.npcs[id]);
  const soon = due.filter(id => NPCS[id].when(G)), lands = Math.max(1, SHOP_EVERY - (G.bought - (G.lastShop || 0)));
  const shops = G.structs.filter(s => s.k === 'shop' && s.who && s.found);
  const hasRes = Object.keys(G.npcs).some(id => homeOf(id));
  return `<div class="say card">Pinned notes from around your islands.</div>${hasRes ? '<button class="pbtn wide" data-hwhistleall="1">Whistle everyone home</button>' : ''}
    <h3 class="mini-h">Travellers' requests</h3>${rows || '<p class="sub">No travellers yet. Keep exploring!</p>'}
    <h3 class="mini-h">Who's next</h3><p>${soon.length ? `A new traveller is on the way: <span class="gold" data-eta="_arrive">arriving ${fmtWait(Math.max(0, -npcClock))}</span>` : due.length ? `${due.length} more traveller${due.length > 1 ? 's' : ''} out there. Keep growing your islands and they'll turn up.` : 'Every traveller has visited.'}</p>
    <h3 class="mini-h">Shops</h3><p>${shops.length ? 'Open: ' + shops.map(s => `${NPCS[s.who].name}'s ${SHOPS[s.who].name}`).join(', ') + '.' : 'No shops yet.'} ${shopsLeft().length ? `The next shop opens within the next <b class="gold">${lands} land${lands > 1 ? 's' : ''}</b> you buy.` : 'Every shop is open.'}</p>`;
}
// keep the countdowns ticking while the board is open
setInterval(() => {
  if (!G || ui.tab !== 'notice' || !ui.mode) return;
  document.querySelectorAll('[data-eta]').forEach(el => { const id = el.dataset.eta; if (id === '_arrive') el.textContent = `arriving ${fmtWait(Math.max(0, -npcClock))}`; else { const w = qWaitSec(id); if (w <= 0) uiDirty(); else el.textContent = `Next request ${fmtWait(w)}`; } });
}, 1000);
// one board stands in your first land from the start
function ensureNotice() {
  if (!G || G.dg || G.noticeSet) return; G.noticeSet = 1;
  if (G.structs.some(s => s.k === 'notice')) return;
  const cx = (START[0]) * LS + 6, cy = START[1] * LS + 6;
  for (const [dx, dy] of [[2, -3], [-4, -3], [3, 2], [-4, 2], [0, -5]]) if (putStruct('notice', cx + dx, cy + dy, { found: 1 })) return;
}

// ---------------- stock: restocks every morning ----------------
const EVERYDAY = ['wood', 'stone', 'coal', 'ironOre', 'clay', 'sand', 'berries', 'bread', 'egg', 'wheat', 'seedWheat', 'seedPumpkin', 'flower', 'cotton', 'thread', 'cloth', 'glass', 'brick', 'mushroom', 'pumpkin', 'jar', 'arrow', 'lureFeed', 'lureSweet', 'ironBar', 'copperBar'];
function shopStock(s) {
  G.shopStock = G.shopStock || {};
  if (!s.uid) s.uid = Math.random().toString(36).slice(2, 9);
  const key = s.found ? s.who : 'stall_' + s.uid; let st = G.shopStock[key];
  if (!st || st.day !== G.day) {
    st = G.shopStock[key] = { day: G.day, items: {} };
    const list = s.found ? SHOPS[s.who].stock : EVERYDAY.filter(i => ITEMS[i]).sort(() => Math.random() - .5).slice(0, 6);
    for (const it of list) if (ITEMS[it]) { const v = ITEMS[it].sell || 1; st.items[it] = Math.max(1, Math.round((v >= 100 ? irand(1, 2) : v >= 40 ? irand(1, 4) : v >= 15 ? irand(3, 8) : irand(4, 16)) * (1 + fx('shopMore')))); } // rare things come in ones and twos
  }
  return st.items;
}
function roomBuy(id, it, n) {
  const items = shopStock(ROOM.s), price = SHOP_PRICE(it); n = Math.min(n, items[it] || 0, Math.floor(G.coins / price));
  if (n <= 0) { toast(items[it] ? 'Not enough coins.' : 'Sold out until tomorrow.'); Snd.err(); return; }
  if (!canAdd(it)) { toast('Your bag is full.'); Snd.err(); return; }
  G.coins -= price * n; items[it] -= n; addItem(it, n); feedAdd(it, n); Snd.sell(); save(); renderUI();
  roomSay(ROOM.keep, ['Thank you!', 'Pleasure doing business.', 'Enjoy!', 'Come again!'][Math.random() * 4 | 0]);
}

// ---------------- inside ----------------
let ROOM = null;
const RW = 13, RH = 9; // room size in tiles
function enterShop(s) {
  if (!s.who) { openStation('shop', s); return; }
  const id = s.who, items = shopStock(s), goods = Object.keys(items);
  const stands = goods.slice(0, 8).map((it, i) => ({ kind: 'buy', it, x: (2.5 + i * 1.15 + (i >= 4 ? 1.2 : 0)) * T, y: 6.2 * T }));
  // visitors: other travellers on your islands, and now and then a friendly foe
  const others = Object.keys(G.npcs).filter(o => o !== id && G.npcs[o].here).sort(() => Math.random() - .5).slice(0, irand(1, 2));
  const vis = others.map((o, i) => ({ kind: 'npc', id: o, x: (i ? 11.5 : 1.5) * T, y: (i ? 5.6 : 5.4) * T, ph: Math.random() * 6 }));
  if (Math.random() < .55) { const f = FRIENDS[Math.random() * FRIENDS.length | 0]; vis.push({ kind: 'friend', f, x: 9.4 * T, y: 7.6 * T, ph: Math.random() * 6 }); }
  ROOM = { s, keep: id, stands, vis, p: { x: 6.5 * T, y: 8.4 * T, dir: -1, face: 'back', walk: 0 }, says: {}, t: 0, near: null };
  closeUI(); keys.clear(); Snd.door ? Snd.door() : Snd.click();
  $('room').hidden = false; document.body.classList.add('inroom'); if ($('roomLeave')) $('roomLeave').textContent = 'Leave shop';
  roomSay(id, ['Welcome in!', `Welcome to my ${shopName(s)}!`, s.found ? 'Oh, a customer!' : 'Fresh stock today!'][Math.random() * 3 | 0]);
}
function leaveRoom() {
  if (!ROOM) return; const s = ROOM.s; ROOM = null; $('room').hidden = true; document.body.classList.remove('inroom'); keys.clear(); closePop();
  const b = structBase(s); G.p.x = b.x; G.p.y = b.y + 14; G.face = 'front'; Snd.click();
}
const roomSay = (who, text) => { if (ROOM) ROOM.says[who] = { text, t: 3 }; };
// everything you can use in the room: the keeper (across the counter), the stands, the visitors, the door
function roomThings() {
  const R = ROOM, out = [{ kind: 'keep', id: R.keep, x: 6.5 * T, y: 3.6 * T, reach: 26 }];
  for (const st of R.stands) out.push({ ...st, ref: st, reach: 13 });
  for (const v of R.vis) out.push({ ...v, ref: v, reach: 18 });
  return out;
}
function roomNear() {
  if (!ROOM) return null; const p = ROOM.p; let best = null, bd = 1e9;
  for (const t of roomThings()) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < t.reach && d < bd) { bd = d; best = t; } }
  return best;
}
const roomWord = t => !t ? '' : ROOM && ROOM.mus ? (t.kind === 'keep' ? 'Talk to Gooby' : museumWord(t)) : t.kind === 'buy' ? `Buy ${itemName(t.it)}` : 'Talk';
function roomUse(t) {
  t = t || roomNear(); if (!t || pop.open) return;
  if (ROOM.mus) return museumUse(t); // Gooby's Museum
  if (t.kind === 'buy') return buyPop(t.it);
  if (t.kind === 'keep') return talkPop(NPCS[t.id].name, Chars.url(...NPCS[t.id].look), talkLines(t.id), 'keep:' + t.id);
  if (t.kind === 'npc') return talkPop(NPCS[t.id].name, Chars.url(...NPCS[t.id].look), [barkLine(t.id), ...talkLines(t.id)], 'npc:' + t.id);
  if (t.kind === 'friend') return talkPop(t.f.name, t.f.skin ? Chars.url(t.f.skin) : Art.urls[t.f.spr] || (Art.spr[t.f.spr] && Art.spr[t.f.spr].toDataURL()), t.f.lines, 'friend');
}
let talkState = null;
function talkPop(name, pic, lines, who) {
  talkState = { name, pic, lines, n: Math.random() * lines.length | 0, who }; Snd.talk(); renderTalk();
}
function renderTalk() {
  const T_ = talkState; if (!T_) return;
  openPop(T_.name, `<div class="npcwrap"><div class="port inset big"><img src="${T_.pic}" alt=""></div><div class="say card">${esc(T_.lines[T_.n % T_.lines.length])}</div></div>
    <div class="talkbt"><button class="pbtn" data-rtalk="1">Keep chatting</button>${T_.who.startsWith('keep:') ? '<button class="pbtn" data-rbrowse="1">What do you sell?</button>' : ''}${T_.who.startsWith('mus:') ? '<button class="pbtn" data-mopen="1">Show me the collection</button>' : ''}<button class="pbtn y" data-popclose="1">Bye!</button></div>`, 'talk');
}
function buyPop(it) {
  const items = shopStock(ROOM.s), left = items[it] || 0, price = SHOP_PRICE(it), can = Math.min(left, Math.floor(G.coins / price));
  openPop(`Buy ${itemName(it)}`, `<div class="detail card">${img(it, 'hpic')}<div><b>${esc(itemName(it))}${haveTag(it)}</b><p class="does">${esc(ITEMS[it].desc || '')}</p>${ITEMS[it].food ? `<p>${foodLine(it)}</p>` : ''}<p>${img('coin', 'ic')} ${price} each &middot; ${left} in stock &middot; you have ${G.coins}</p></div></div>
    <div class="talkbt">${[1, 5, 10].filter(n => n === 1 || left >= n).map(n => `<button class="pbtn${n === 1 ? ' y' : ''}" data-rbuy="${it}:${n}" ${can >= n ? '' : 'disabled'}>Buy ${n} (${price * n})</button>`).join('')}<button class="pbtn" data-popclose="1">Not now</button></div>
    ${left ? '' : '<p class="sub">Sold out. New stock arrives tomorrow morning.</p>'}`, 'buy');
}
function browsePop() {
  const items = shopStock(ROOM.s);
  openPop(shopName(ROOM.s), `<p class="sub">Today's stock. Walk up to a stand to buy. New stock every morning.</p><div class="list">${Object.entries(items).map(([it, n]) => `<div class="rcard card">${img(it, 'big')}<div class="ci"><b>${esc(itemName(it))}${haveTag(it)}</b><p class="sub">${img('coin', 'ic')} ${SHOP_PRICE(it)} each &middot; ${n} left</p></div><button class="pbtn sm" data-rbuyp="${it}">Buy...</button></div>`).join('')}</div>`, 'browse');
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-rtalk],[data-rbuy],[data-rbrowse],[data-rbuyp],[data-shopkeep]'); if (!b) return;
  const d = b.dataset;
  if (d.rtalk && talkState) { talkState.n++; Snd.talk(); renderTalk(); }
  else if (d.rbrowse) browsePop();
  else if (d.rbuyp) buyPop(d.rbuyp);
  else if (d.rbuy) { const [it, n] = d.rbuy.split(':'); roomBuy(ROOM.keep, it, +n); if (ROOM) buyPop(it); }
  else if (d.shopkeep && ui.arg) setKeeper(ui.arg, d.shopkeep);
});
// Esc leaves (unless a pop-up is open: then it closes that first)
addEventListener('keydown', e => { if (!ROOM) return; if (!e.repeat && !pop.open && e.key.toLowerCase() === String(SET.keys.action).toLowerCase() && ROOM.near) { e.preventDefault(); roomUse(ROOM.near); ROOM.act = true; return; } if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (pop.open) closePop(); else leaveRoom(); } }, true);

function roomTick(dt) {
  const R = ROOM; if (!R) return; R.t += dt;
  // the same walking as outside: same keys (arrows too), same speed, sprinting included
  const K = SET.keys, p = R.p, h = k => keys.has(k), sp = 64 * (1 + fx('speed') + (sprinting() ? SPRINT_SPEED : 0)) * dt;
  let mx = (h(K.right) || h('arrowright') ? 1 : 0) - (h(K.left) || h('arrowleft') ? 1 : 0), my = (h(K.down) || h('arrowdown') ? 1 : 0) - (h(K.up) || h('arrowup') ? 1 : 0);
  if (pop.open) mx = my = 0;
  if (!mx && !my && R.walkTo) { const dx = R.walkTo.x - p.x, dy = R.walkTo.y - p.y, d = Math.hypot(dx, dy); if (d < 3) { const u = R.walkTo.use; R.walkTo = null; if (u) roomUse(u); } else { mx = dx / d; my = dy / d; } }
  else if (mx || my) R.walkTo = null;
  if (mx || my) {
    const l = Math.hypot(mx, my); mx /= l; my /= l;
    const nx = p.x + mx * sp, ny = p.y + my * sp;
    if (roomFree(nx, p.y)) p.x = nx; if (roomFree(p.x, ny)) p.y = ny;
    p.walk += dt; if (Math.abs(mx) > .3) p.dir = Math.sign(mx); p.face = my < -.5 && Math.abs(mx) < .5 ? 'back' : 'front';
    if (p.y > 8.75 * T && Math.abs(p.x - 6.5 * T) < 1.2 * T) { leaveRoom(); return; } // out the door
  } else p.walk = 0;
  for (const k in R.says) { R.says[k].t -= dt; if (R.says[k].t <= 0) delete R.says[k]; }
  for (const v of R.vis) { if (Math.random() < dt * .05 && !R.says[v.id || v.f.name]) roomSay(v.id || v.f.name, v.kind === 'npc' ? barkLine(v.id) : v.f.lines[0]); }
  R.near = roomNear();
  const act = keys.has(K.action); if (act && !R.act && R.near && !pop.open) roomUse(R.near); R.act = act; // Space uses what's in front of you
}
// the floor is everything below the counter, inside the walls; stands and visitors are in the way
function roomFree(x, y) {
  if (x < 1.1 * T || x > (RW - 1.1) * T || y < 4.3 * T || y > 8.6 * T) return y > 8.6 * T && Math.abs(x - 6.5 * T) < 1.2 * T && y < 9.4 * T;
  for (const st of ROOM.stands) if (Math.abs(x - st.x) < 7 && y > st.y - 6 && y < st.y + 3) return false;
  for (const v of ROOM.vis) if (Math.abs(x - v.x) < 7 && Math.abs(y - v.y) < 4) return false;
  return true;
}
// the same zoom as outside (one step closer), so steps cover the same ground on screen
function roomScale() { const cv = $('room'), fit = Math.max(2, Math.floor(Math.min(cv.width / (RW * T), (cv.height - 40) / (RH * T)))); return Math.max(2, Math.min(fit, Math.round(SC / DPR) + 1)); }
function roomRender() {
  const R = ROOM; if (!R) return;
  if (R.mus) return museumRoomRender();
  const cv = $('room'), dpr = 1; if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
  const x = cv.getContext('2d'), S = roomScale(), ox = Math.round((cv.width - RW * T * S) / 2), oy = Math.round((cv.height - RH * T * S) / 2) + 10;
  R.S = S; R.ox = ox; R.oy = oy; const SH = SHOPS[R.keep];
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#120b18'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = false;
  x.setTransform(S, 0, 0, S, ox, oy);
  // walls, wallpaper stripes, window, and the shop's name on a sign
  x.fillStyle = SH.wall; x.fillRect(0, 0, RW * T, 3.2 * T); x.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < RW * 2; i += 2) x.fillRect(i * 8, 0, 8, 3.2 * T);
  x.fillStyle = SH.a; x.fillRect(0, 3 * T, RW * T, 4); x.fillStyle = '#7a4a28'; x.fillRect(0, 0, RW * T, 3);
  x.fillStyle = '#7a4a28'; x.fillRect(9.4 * T, 10, 2.6 * T, 22); x.fillStyle = '#8fe6fb'; x.fillRect(9.4 * T + 2, 12, 2.6 * T - 4, 18); x.fillStyle = '#c8f4ff'; x.fillRect(9.4 * T + 2, 12, 2.6 * T - 4, 3); x.fillStyle = '#7a4a28'; x.fillRect(10.7 * T - 1, 12, 2, 18);
  x.fillStyle = '#5c3820'; x.fillRect(1 * T, 10, 4.2 * T, 16); x.fillStyle = '#c9a070'; x.fillRect(1 * T + 2, 12, 4.2 * T - 4, 12);
  x.fillStyle = '#2a1a3e'; x.font = '10px "Game", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(shopName(R.s), 3.1 * T, 18.5);
  // floor: wooden planks, a rug, the door
  x.save(); x.beginPath(); x.rect(0, 3.2 * T, RW * T, RH * T - 3.2 * T); x.clip();
  for (let yy = 3.2 * T; yy < RH * T; yy += 8) for (let xx = 0; xx < RW * T + 16; xx += 16) { const o = ((yy / 8) % 2) * 8; x.fillStyle = (xx / 16 + yy / 8) % 3 ? '#a0673a' : '#8a5a30'; x.fillRect(xx - o, yy, 16, 8); x.fillStyle = '#6b4129'; x.fillRect(xx - o, yy, 1, 8); x.fillRect(xx - o, yy + 7, 16, 1); }
  x.restore();
  x.fillStyle = SH.a; x.fillRect(4 * T, 6.9 * T, 5 * T, 1.6 * T); x.fillStyle = SH.b; x.fillRect(4 * T + 3, 6.9 * T + 3, 5 * T - 6, 1.6 * T - 6); x.fillStyle = SH.a; x.fillRect(4 * T + 6, 6.9 * T + 6, 5 * T - 12, 1.6 * T - 12);
  x.fillStyle = '#120b18'; x.fillRect(5.5 * T, RH * T - 4, 2 * T, 4); x.fillStyle = '#ffd23f'; x.fillRect(5.5 * T, RH * T - 5, 2 * T, 1);
  x.fillStyle = '#4a2f1e'; x.fillRect(0, 3.2 * T, 3, RH * T); x.fillRect(RW * T - 3, 3.2 * T, 3, RH * T);
  // sortable things: the keeper behind the counter, stands, visitors, you
  const objs = [];
  objs.push({ y: 3.6 * T, d: () => { const sp = Chars.get(...NPCS[R.keep].look.slice(0, 1), 'front', Math.floor(R.t * 2) % 2 ? 0 : 2, NPCS[R.keep].look[1], NPCS[R.keep].look[2]); x.drawImage(sp, Math.round(6.5 * T - sp.width / 2), Math.round(3.9 * T - sp.height)); } });
  objs.push({ y: 4 * T, d: () => { x.fillStyle = '#5c3820'; x.fillRect(2 * T, 3.6 * T, 9 * T, 0.9 * T); x.fillStyle = '#8a5a3c'; x.fillRect(2 * T, 3.6 * T, 9 * T, 4); x.fillStyle = '#c4844d'; x.fillRect(2 * T, 3.6 * T, 9 * T, 1); x.fillStyle = '#ffd23f'; x.fillRect(8.4 * T, 3.6 * T - 5, 8, 5); x.fillStyle = '#c99a1a'; x.fillRect(8.4 * T + 2, 3.6 * T - 7, 4, 2); } });
  const items = shopStock(R.s);
  for (const st of R.stands) objs.push({ y: st.y, d: () => {
    x.fillStyle = '#5c3820'; x.fillRect(st.x - 7, st.y - 6, 14, 7); x.fillStyle = '#8a5a3c'; x.fillRect(st.x - 7, st.y - 6, 14, 2);
    const ic = Art.spr['i_' + st.it]; if (ic) { x.globalAlpha = items[st.it] ? 1 : .3; x.drawImage(ic, Math.round(st.x - 7), Math.round(st.y - 19 + Math.sin(R.t * 2 + st.x) * 1)); x.globalAlpha = 1; }
    x.fillStyle = '#f4eefc'; x.fillRect(st.x - 6, st.y + 1, 12, 5); x.fillStyle = '#2a1a3e'; x.font = '6px "Game", monospace'; x.fillText(items[st.it] ? String(SHOP_PRICE(st.it)) : 'out', st.x, st.y + 3.6);
  } });
  for (const v of R.vis) objs.push({ y: v.y, d: () => {
    const bob = Math.round(Math.sin(R.t * 2 + v.ph) * .8);
    if (v.kind === 'npc') { const N = NPCS[v.id], sp = Chars.get(N.look[0], 'front', 0, N.look[1], N.look[2]); x.drawImage(sp, Math.round(v.x - sp.width / 2), Math.round(v.y - sp.height + bob)); }
    else if (v.f.skin) { const sp = Chars.get(v.f.skin, 'front', 0); x.drawImage(sp, Math.round(v.x - sp.width / 2), Math.round(v.y - sp.height + bob)); }
    else { const sp = Art.spr[v.f.spr + (Math.floor(R.t * 2 + v.ph) % 2)] || Art.spr[v.f.spr]; if (sp) x.drawImage(sp, Math.round(v.x - sp.width / 2), Math.round(v.y - sp.height + bob)); }
  } });
  objs.push({ y: R.p.y, d: () => { const w = G.ward, f = R.p.walk ? Math.floor(R.p.walk / .13) % 4 : 0, sp = Chars.get(w.skin, R.p.face, f, w.hat, w.face, w.shirt, w.back);
    x.save(); x.translate(Math.round(R.p.x), Math.round(R.p.y)); if (R.p.dir < 0 && R.p.face !== 'back') x.scale(-1, 1); x.drawImage(sp, -(sp.width >> 1), -sp.height + 2); x.restore(); } });
  objs.sort((a, b) => a.y - b.y).forEach(o => o.d());
  // speech bubbles, and what you can do with the nearest thing
  x.setTransform(1, 0, 0, 1, 0, 0);
  const at = (wx, wy) => [ox + wx * S, oy + wy * S];
  const bubble = (wx, wy, text, gold) => {
    const fs = Math.max(14, S * 5), [sx, sy] = at(wx, wy); x.font = `${fs}px "Game", monospace`; const w = x.measureText(text).width + 16, h = fs + 10;
    x.fillStyle = '#120b18'; x.fillRect(sx - w / 2 - 2, sy - h - 2, w + 4, h + 4); x.fillStyle = gold ? '#1d1430' : '#f4eefc'; x.fillRect(sx - w / 2, sy - h, w, h);
    x.fillStyle = gold ? '#ffd23f' : '#2a1a3e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, sx, sy - h / 2 + 1);
  };
  for (const [who, s] of Object.entries(R.says)) {
    const pos = who === R.keep ? [6.5 * T, 1.7 * T] : (() => { const v = R.vis.find(v => (v.id || v.f.name) === who); return v ? [v.x, v.y - 30] : null; })();
    if (pos) bubble(pos[0], pos[1], s.text);
  }
  if (R.near && !pop.open) { const n = R.near; bubble(n.x, n.kind === 'buy' ? n.y - 21 : n.kind === 'keep' ? 1.7 * T + 18 : n.y - 30, `${isTouch || touchOn() ? 'Tap' : 'Click'}: ${roomWord(n)}${n.kind === 'buy' ? ` (${SHOP_PRICE(n.it)})` : ''}`, true); }
}
// clicking inside: on something to walk over and use it, on the floor to walk there
function roomClick(e) {
  if (!ROOM || pop.open) return; const R = ROOM, S = R.S, wx = (e.clientX - R.ox) / S, wy = (e.clientY - R.oy) / S;
  const hit = roomThings().find(t => Math.abs(t.x - wx) < 9 && wy > t.y - 26 && wy < t.y + 6);
  if (hit) { if (Math.hypot(hit.x - R.p.x, hit.y - R.p.y) < hit.reach) roomUse(hit); else R.walkTo = { x: hit.x, y: Math.max(4.6 * T, Math.min(8.4 * T, hit.kind === 'keep' ? 4.6 * T : hit.y + 8)), use: hit }; return; }
  R.walkTo = { x: Math.max(1.3 * T, Math.min((RW - 1.3) * T, wx)), y: Math.max(4.5 * T, Math.min(9.2 * T, wy)) };
}
(function buildRoom() {
  const c = document.createElement('canvas'); c.id = 'room'; c.hidden = true; c.setAttribute('aria-label', 'Inside the shop');
  document.body.insertBefore(c, document.getElementById('hud'));
  c.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); roomClick(e); });
  const leave = document.createElement('button'); leave.id = 'roomLeave'; leave.className = 'pbtn'; leave.textContent = 'Leave shop'; leave.addEventListener('click', leaveRoom);
  document.body.appendChild(leave);
})();
