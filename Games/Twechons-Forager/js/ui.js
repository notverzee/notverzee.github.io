// Twechon Isles — interface: HUD, pickup feed, menu tabs, station windows, wardrobe, quests.
const ui = { mode: null, tab: 'bag', arg: null, cat: 'make', mtab: 'sell', sel: null, dirty: false, soft: false, lastTap: null, lastRender: 0, held: false };
let isTouch = matchMedia('(hover: none)').matches;
addEventListener('touchstart', () => { isTouch = true; }, { passive: true, once: true });

const nowS = () => performance.now() / 1000; // real time: the game clock stops while menus are open
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = (k, cls = '') => `<img class="${cls}" src="${Art.urls[k] || Art.urls['s_' + k] || ''}" alt="">`;
const costHTML = req => Object.entries(req).map(([id, n]) => !G || itemAvail(id) ? `<span class="cost ${count(id) >= n ? 'ok' : 'no'}" data-tip="i:${id}">${img(id)}${count(id)}/${n}</span>` : `<span class="cost no unk" data-tip="i:${id}">${img(id, 'lockimg')}???</span>`).join('');
// ---------------- what you can get yet: a material is ??? until a skill, a land or a secret makes it possible ----------------
let availCache = null;
function lockReason(id) {
  if (!availCache) availCache = {};
  if (id in availCache) return availCache[id];
  availCache[id] = null; // guards loops; settled below
  const n = landsOwned(), biomes = new Set(G.lands.filter(l => l.o).map(l => l.b)), reasons = [];
  let src = false;
  const ok = () => { availCache[id] = null; return null; };
  if (SHOP.some(x => x.id === id) || Object.values(ANIMALS).some(a => a.product === id)) return ok();
  for (const [rk, r] of Object.entries(RES)) {
    if (!r.drops.some(d => d[0] === id)) continue; src = true;
    const bs = Object.keys(BIOMES).filter(b => BIOMES[b].weights[rk]);
    if (!bs.length && n >= 3) return ok(); // disaster rocks
    if (bs.some(b => biomes.has(b)) && (r.unlock || 0) <= n) return ok();
    reasons.push((r.unlock || 0) > n ? `Own ${r.unlock} lands` : `Own a ${bs.map(b => BIOMES[b].name).join(' or ')} land`);
  }
  for (const e of Object.values(ENEMIES)) { if (!e.drops.some(d => d[0] === id)) continue; src = true; if (e.where.some(b => biomes.has(b)) || e.night || (e.nightAll && n >= e.nightAll)) return ok(); reasons.push(`Own a ${e.where.map(b => BIOMES[b].name).join(' or ')} land`); }
  for (const [rid, r] of Object.entries(RECIPES)) {
    if (r.out !== id) continue; src = true;
    const st = Object.values(STRUCTS).find(d => d.recipes && d.recipes.includes(rid)); if (!st) continue;
    const skillOk = !st.skill || G.skills[st.skill], unl = !r.unlock || G.unlocks[r.unlock];
    if (skillOk && unl) return ok();
    reasons.push(!skillOk ? `Learn the ${SKILLS[st.skill].name} skill` : `Finish the "${unlockQuest(r.unlock)}" quest`);
  }
  if (['stormCell', 'stardust', 'acid', 'frostShard', 'meteorite'].includes(id)) { src = true; if (n >= 3) return ok(); reasons.push('Own 3 lands (natural disasters)'); }
  if (!src) return ok();
  return (availCache[id] = reasons[0] || 'Keep exploring');
}
const itemAvail = id => SBX() || !lockReason(id); // sandbox: everything is known
// where each reward comes from, for locked wardrobe items
function rewardSource(type, id) {
  if (type === 'skin' && SKIN_FROM[id]) return SKIN_FROM[id];
  const q = QUESTS.find(q => q.reward[0] === type && q.reward[1] === id); if (q) return `Quest: ${q.name}`;
  for (const [nid, n] of Object.entries(NPCS)) if (n.quests.some(x => x.reward[0] === type && x.reward[1] === id)) return `Help the ${n.name}`;
  if (WITCH.quests.some(x => x.reward[0] === type && x.reward[1] === id)) return 'Help the Witch in the Gloom Marsh';
  if (id === 'frostCharm') return 'Solve the statue puzzle in the Frozen North';
  if (id === 'sunCharm') return 'Solve the bell puzzle in the Desert';
  if (id === 'stormHeart') return 'Survive every kind of natural disaster';
  if (SHRINE.some(o => o.reward[0] === type && o.reward[1] === id)) return 'An offering at the Ancient Shrine';
  for (const [, b] of Object.entries(BOSSES)) if (b.reward.some(r => r[0] === type && r[1] === id)) return `Defeat ${b.name}`;
  if (id === 'runeRing') return 'Solve the rune puzzle in the Gloom Marsh';
  if (id === 'emberband' || id === 'emberHeart') return 'Solve the brazier puzzle in the Volcano';
  return '';
}
const itemName = id => id === 'coin' ? 'Coins' : ITEMS[id]?.name || id;

// ---------------- toasts, banner, feed ----------------
let toastTimer = 0;
function toast(msg, ms = 2600) { const el = $('toast'); el.textContent = msg; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), ms); }
function notify(msg, icon) { const el = $('toast'); el.innerHTML = `${icon ? img(icon) : ''}<span>${esc(msg)}</span>`; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3200); }
let bannerQuietUntil = 0;
function banner(big, small) { if (performance.now() < bannerQuietUntil) return; const el = $('banner'); el.innerHTML = `<b>${esc(big)}</b><span>${esc(small)}</span>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
const feed = new Map();
function feedAdd(id, n) {
  if (!SET.feed) return;
  const box = $('feed'); let f = feed.get(id);
  if (!f) {
    const el = document.createElement('div'); el.className = 'frow';
    el.innerHTML = `${img(id)}<b></b><span>${esc(itemName(id))}</span>`;
    box.prepend(el); f = { el, n: 0, timer: 0 }; feed.set(id, f);
    while (box.children.length > 5) { const last = box.lastElementChild; for (const [k, v] of feed) if (v.el === last) feed.delete(k); last.remove(); }
  }
  f.n += n; f.el.querySelector('b').textContent = '+' + f.n;
  f.el.classList.remove('bump'); void f.el.offsetWidth; f.el.classList.add('bump');
  clearTimeout(f.timer);
  f.timer = setTimeout(() => { f.el.classList.add('out'); setTimeout(() => { f.el.remove(); if (feed.get(id) === f) feed.delete(id); }, 300); }, 2600);
}

// menu pieces that rise in one by one when a tab opens
const STAGGER = '.grid2>*,.slots>*,.qlist>*,.tstats>*,.list>*,.wgrid>*,.tree>*,.subtabs>*,.say,.detail,.rcard,.npcwrap,.tslots>*,.gear>*,.setcol>*';
function flashCls(el, c) { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }

// ---------------- HUD ----------------
const hudCache = {}; let coinShown = 0;
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function setHTML(id, v) { if (hudCache['h' + id] !== v) { hudCache['h' + id] = v; $(id).innerHTML = v; } }
function hud(dt = 0) { // called with no time step from windows: just redraw, no coin animation step
  const nH = maxHP() / 2, CAP = 80, shown = Math.min(nH, CAP), hearts = [];
  const hi = i => img(G.hp >= i * 2 + 2 ? 'heart' : G.hp === i * 2 + 1 ? 'heartHalf' : 'heartEmpty');
  for (let i = 0; i < shown; i++) hearts.push(nH > CAP && i === CAP - 1 ? `<span class="hmore">${hi(i)}<b>+${nH - CAP + 1}</b></span>` : hi(i));
  setHTML('hearts', hearts.join(''));
  $('hearts').classList.toggle('low', G.hp <= 2);
  const me = maxEnergy();
  $('enFill').style.width = (G.energy / me * 100).toFixed(1) + '%';
  $('enFill').classList.toggle('low', G.energy < me * .2);
  setText('enTxt', `${Math.ceil(G.energy)}/${me}`);
  setText('lvl', String(G.lvl));
  $('xpFill').style.width = (G.xp / xpToNext(G.lvl) * 100).toFixed(1) + '%';
  setText('xpTxt', `${G.xp}/${xpToNext(G.lvl)}`);
  if (!Number.isFinite(coinShown)) coinShown = G.coins;
  coinShown += (G.coins - coinShown) * Math.min(1, dt * 12); if (Math.abs(G.coins - coinShown) < .5) coinShown = G.coins;
  setText('coins', String(Math.round(coinShown)));
  // little reactions: hearts shake when hurt and pop when healed, coins and the level badge bounce
  if (hudCache._hp !== undefined && G.hp !== hudCache._hp) {
    if (G.hp < hudCache._hp) { flashCls($('hearts'), 'hit'); if (typeof padRumble === 'function') padRumble(.7, .4, 160); }
    else { const im = $('hearts').querySelectorAll('img'); for (let i = hudCache._hp >> 1; i < Math.ceil(G.hp / 2) && i < im.length; i++) im[i].classList.add('gain'); } // only the hearts that filled up pop
  }
  hudCache._hp = G.hp;
  if (hudCache._cn !== undefined && G.coins > hudCache._cn) flashCls($('coins').parentElement, 'up'); hudCache._cn = G.coins;
  if (hudCache._lv !== undefined && G.lvl > hudCache._lv) flashCls($('lvl'), 'up'); hudCache._lv = G.lvl;
  if (hudCache._en !== undefined && G.energy > hudCache._en + 3) flashCls($('enFill').parentElement, 'up'); hudCache._en = G.energy;
  const wk = raining() ? (playerBiome() === 'winter' ? 'snow' : 'rain') : isNight() ? 'moon' : WX.cloud > .6 ? 'cloud' : 'sun';
  setHTML('clockIcon', img(wk)); setText('dayTxt', `Day ${G.day}`);
  $('clockBar').style.width = (G.clock * 100).toFixed(1) + '%';
  const qn = QUESTS.filter(questReady).length;
  setBadge('bSkills', G.sp); setBadge('bQuests', qn);
  hotbar(); buffHud();
  if (hudCache._act !== G.active) { hudCache._act = G.active; flashCls(document.querySelector('.hs.sel'), 'jump'); }
  const ph = pinsHTML(); if (hudCache.hpins !== ph) { hudCache.hpins = ph; $('pins').innerHTML = ph; }
}
// the hotbar: 10 slots you fill from the Bag; the gold one is what's in your hand
const HOTKEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
function hotbar() {
  setHTML('hotbar', G.bar.map((v, i) => {
    const sel = G.active === i, n = v && !isToolId(v) && ITEMS[v].use !== 'book' ? count(v) : '';
    const tip = v ? `${toolName(v)}${sel ? ' (in hand)' : ''}` : 'Empty slot: fill it from Bag > Hotbar';
    return `<button class="hs${v ? '' : ' off'}${v && n === 0 ? ' dim' : ''}${sel ? ' sel' : ''}" data-hot="${i}" title="${esc(tip)}"><kbd>${HOTKEYS[i]}</kbd>${v ? img(toolIcon(v)) : ''}${n !== '' ? `<b>${fmtN(n)}</b>` : ''}</button>`;
  }).join(''));
}
function setBadge(id, n) { const el = $(id); el.hidden = !n; setText(id, String(n)); }

// ---------------- hints ----------------
const HINTS = [
  [() => true, () => typeof padOn === 'function' && padOn() ? `Hold ${padName('south')} next to a tree or rock to mine it with your pickaxe. Walk with the left stick.` : isTouch ? 'Hold your finger on a tree or rock to mine it with your pickaxe (slot 1). Tap the ground to walk.' : 'Hold click (or Space) on a tree or rock to mine it with your pickaxe (slot 1). Move with WASD.'],
  [() => G.stats.mined >= 6, () => 'Open Build (B) and place a Furnace. It costs 8 Stone.'],
  [() => G.structs.length > 0, () => 'Open Lands (M) to buy new islands with coins.'],
  [() => G.lvl >= 2, () => 'You have a skill point. Open Skills (K).'],
  [() => G.stats.mined >= 15 || QUESTS.some(questReady), () => 'Finish Quests (Q) to unlock outfits for your Wardrobe (C).'],
  [() => isNight(), () => 'Night is falling. Torches, lanterns and campfires light up your island.'],
  [() => G.bought > 0, () => 'Each land has water at its edges. Build > Paths has Bridges (cheap) and Landfill (permanent).'],
  [() => foes.length > 0, () => typeof padOn === 'function' && padOn() ? `Enemies! Forge a sword at the Anvil, pick it with ${padName('lb')} or ${padName('rb')}, then hold ${padName('south')} next to them.` : 'Enemies! Forge a sword at the Anvil, select it on your hotbar, then hold click on them (or Space).'],
  [() => G.lvl >= 4, () => 'Put food, potions or scrolls on your hotbar from the Bag. Select one and click to use it.'],
  [() => critters.length > 0, () => 'Animals! Tap one when it sparkles to collect eggs, milk, wool or truffles.'],
  [() => orbUnits() > 0, () => 'You found a Spirit Orb. Open your Bag and pick a level, a heart, stamina or damage.'],
];
let hintClock = 0;
function hints(dt) {
  if (!SET.hints) return;
  if ((hintClock -= dt) > 0) return;
  if (G.hint < HINTS.length && HINTS[G.hint][0]()) { toast(HINTS[G.hint][1](), 6000); G.hint++; hintClock = 7; }
}

// ---------------- window: menu tabs and station windows ----------------
// Bag and Quests are menus of their own; everything else lives in the main Menu
const MENUS = { bag: ['Bag', 'bag'], quests: ['Quests', 'scroll'], build: ['Build', 'hammer'], skills: ['Skills', 'star'], wardrobe: ['Wardrobe', 'hanger'], lands: ['Lands', 'map'], treasures: ['Treasures', 'trophy'], settings: ['Settings', 'gear'], help: ['Help', 'paper'] };
const DROP = ['build', 'skills', 'wardrobe', 'lands', 'treasures', 'settings', 'help'];
// how many of an item you already have, shown beside its name in stations and shops
const haveTag = id => ITEMS[id] ? `<span class="have">you have ${fmtN(count(id))}</span>` : id === 'coin' ? `<span class="have">you have ${fmtN(G.coins)}</span>` : '';
const keyName = k => !k ? '' : k === ' ' ? 'Space' : k.startsWith('arrow') ? k.slice(5) : k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1);
const keyAct = k => Object.keys(SET.keys).find(a => SET.keys[a] === k);
function openMenu(tab) { closeDrop(); if (ui.mode !== 'menu') Snd.open(); else Snd.click(); ui.mode = 'menu'; ui.tab = tab; ui.arg = null; ui.sel = null; keys.clear(); ptr.down = false; $('win').hidden = false; $('win').classList.remove('pop'); void $('win').offsetWidth; $('win').classList.add('pop'); renderUI(); }
function toggleMenu(tab) {
  if (tab === 'menu') { toggleDrop(); return; }
  if (ui.mode === 'menu' && ui.tab === tab) closeUI(); else openMenu(tab);
}
// the Menu button opens a small dropdown of icons
function toggleDrop() { if (!$('drop').hidden) { closeDrop(); return; } if (ui.mode) closeUI(); renderDrop(); $('drop').hidden = false; Snd.open(); }
function closeDrop() { $('drop').hidden = true; }
function renderDrop() { $('drop').innerHTML = DROP.map(id => `<button class="dbtn" data-open="${id}" title="${MENUS[id][0]}${SET.keys[id] ? ` (${keyName(SET.keys[id])})` : ''}">${img(MENUS[id][1])}<span>${MENUS[id][0]}</span><kbd>${keyName(SET.keys[id])}</kbd>${id === 'skills' && G && G.sp ? `<i class="badge">${G.sp}</i>` : ''}</button>`).join(''); }
// small pop-up windows on top of everything (quantities, the soundtrack, how to get something)
const pop = { open: false };
function openPop(title, html, kind) { $('pop').dataset.kind = kind || ''; $('popT').textContent = title; $('popB').innerHTML = html; $('pop').hidden = false; $('popVeil').hidden = false; pop.open = true; pop.kind = kind; Snd.click(); }
function closePop() { $('pop').hidden = true; $('popVeil').hidden = true; pop.open = false; pop.kind = null; }
function openStation(kind, arg) { ui.mode = 'station'; ui.tab = kind; ui.arg = arg; ui.sel = null; $('win').hidden = false; $('win').classList.remove('pop'); void $('win').offsetWidth; $('win').classList.add('pop'); Snd.click(); renderUI(); }
function closeUI() { hideTip(); closePop(); if (ui.mode) Snd.close(); ui.mode = null; ui.dirty = false; ui.arg = null; $('win').hidden = true; $('veil').hidden = true; $('win').classList.remove('menu'); }
const stationFor = s => STRUCTS[s.k].kind;
function uiDirty(soft) { if (!ui.mode) return; if (soft && !['bag', 'craft', 'market', 'plot', 'build', 'npc', 'board', 'shrine', 'rod', 'altar', 'fuser', 'witch', 'heartAltar', 'storage', 'home', 'boost', 'notice'].includes(ui.tab)) return; ui.dirty = true; }

// ---------------- the Bag (laid out like Forager's inventory: one grid of slots, locked slots shown, info panel on the side) ----------------
const KIND_ORDER = ['Spirit Orb', 'Tool', 'Food', 'Potion', 'Book', 'Usable', 'Crafted', 'Resource'];
function itemKind(id) {
  const it = ITEMS[id];
  if (it.orb || id === 'spiritOrb') return ['Spirit Orb', '#7fd0ff'];
  if (isToolItem(id)) return ['Tool', '#ffd23f'];
  if (it.food) return ['Food', '#7bdc69'];
  if (it.use === 'potion') return ['Potion', '#ff7ad9'];
  if (['scroll', 'book'].includes(it.use)) return ['Book', '#ffb347'];
  if (it.use) return ['Usable', '#ffd23f'];
  if (RECIPES[id] && RECIPES[id].out === id) return ['Crafted', '#8fe6fb'];
  return ['Resource', '#c3c7d6'];
}
const bagMax = () => 16 + BAGS.reduce((a, b) => a + b, 0) + fx('slots');
// everything you carry that isn't an item: [key, icon or null, name, stat line, what it does]
function gearList() {
  const n = (has, a) => has ? a : null;
  const L = [
    ['pick', 'pick_' + G.tool, TOOLS[G.tool].name, `${dmg()} damage`, 'Mines rocks and chops trees. Better pickaxes are forged at the Anvil.'],
    ['sword', n(G.sword !== 'none', 'sword_' + G.sword), G.sword === 'none' ? 'No sword' : SWORDS[G.sword].name, G.sword === 'none' ? 'Forge one at the Anvil' : `${weaponDmg()} damage`, 'Fights enemies. Select it on your hotbar.'],
    ['shield', n(G.shield !== 'none', 'shield_' + G.shield), G.shield === 'none' ? 'No shield' : SHIELDS[G.shield].name, G.shield === 'none' ? 'Forge one at the Anvil' : `-${Math.round(SHIELDS[G.shield].def * 100)}% damage, ${Math.round(SHIELDS[G.shield].block * 100)}% block`, 'Always on: softens every hit and sometimes blocks one.'],
    ['bow', n(G.bow !== 'none', 'bow_' + G.bow), G.bow === 'none' ? 'No bow' : BOWS[G.bow].name, G.bow === 'none' ? "Make one at the Bowyer's Bench" : `${BOWS[G.bow].dmg + fx('bowDmg')} damage · ${ARROWS.reduce((a, id) => a + count(id), 0)} arrows`, 'Shoots arrows. Select it on your hotbar.'],
    ['shovel', n(G.shovel !== 'none', 'shovel_' + G.shovel), G.shovel === 'none' ? 'No shovel' : SHOVELS[G.shovel].name, G.shovel === 'none' ? 'Forge one at the Anvil' : `finds something ${Math.round((1 - SHOVELS[G.shovel].miss * (1 - Math.min(.9, fx('digLuck')))) * 100)}% of the time`, 'Digs bare ground for buried finds.'],
    ['drill', n(G.drill !== 'none', 'drill'), G.drill === 'none' ? 'No drill' : 'Drill', G.drill === 'none' ? 'Made at the Anvil' : 'moves things', 'Picks up buildings, trees and rocks to move them, and drills out landfill.'],
    ['magnet', n(G.magnet !== 'none', 'magnet_' + G.magnet), G.magnet === 'none' ? 'No magnet' : MAGNETS[G.magnet].name, `${Math.round(magnetR() / 16 * 10) / 10} tile pickup reach`, 'Always on: pulls drops toward you from farther away.'],
    ['wallet', n(G.wallet, 'wallet'), G.wallet ? DATA.RECIPES['wallet' + G.wallet].label.split(' (')[0] : 'No wallet', `+${Math.round(coinBonus() * 100)}% coins`, 'Always on: more coins from everything. Stitched at the Sewing Station.'],
  ];
  for (const w of G.wands) L.push(['wand:' + w, 'wand_' + w, WANDS[w].name + (wandLvl(w) ? ` ${ROMAN[wandLvl(w)] || 'V'}` : ''), `${Math.round((WANDS[w].dmg * (1 + .2 * wandLvl(w)) + fx('dmg')) * (1 + fx('wand')) * 100) / 100} damage`, WANDS[w].desc]);
  if (!G.wands.length) L.push(['wand', null, 'No wand', 'Clear a dungeon to find one', 'Wands fire magic bolts.']);
  return L;
}
function bagSort() {
  const rank = id => KIND_ORDER.indexOf(itemKind(id)[0]);
  G.inv.sort((a, b) => rank(a.id) - rank(b.id) || ITEMS[a.id].name.localeCompare(ITEMS[b.id].name));
  Snd.click(); renderUI(); save();
}
function bagHTML() {
  const bagInv = G.inv.filter(s => !isToolItem(s.id)), toolInv = G.inv.filter(s => isToolItem(s.id)), max = Math.max(bagMax(), G.slots);
  const bagName = G.bagLvl ? DATA.RECIPES['bag' + G.bagLvl].label.split(' (')[0] : 'Starter bag', nextBag = G.bagLvl < BAGS.length ? DATA.RECIPES['bag' + (G.bagLvl + 1)].label.split(' (')[0] : '';
  const cells = [];
  for (let i = 0; i < max; i++) {
    const s = bagInv[i], st = `style="--i:${i}"`;
    if (i >= G.slots) cells.push(`<div class="fslot locked" ${st} title="Locked: a bigger bag opens this slot">${img('lock')}</div>`);
    else cells.push(s ? `<button class="fslot${ui.sel === s.id ? ' sel' : ''}" ${st} data-item="${s.id}" data-tip="i:${s.id}">${img(s.id)}<b>${fmtN(s.n)}</b></button>` : `<div class="fslot empty" ${st}></div>`);
  }
  const gear = gearList();
  const eq = gear.map(([k, ic, name], i) => `<button class="fslot gear${ic ? '' : ' none'}${ui.sel === 'g:' + k ? ' sel' : ''}" style="--i:${i}" data-item="g:${k}" title="${esc(name)}">${img(ic || 'lock')}</button>`).join('')
    + toolInv.map((s, i) => `<button class="fslot${ui.sel === s.id ? ' sel' : ''}" style="--i:${gear.length + i}" data-item="${s.id}" data-tip="i:${s.id}">${img(s.id)}${s.n > 1 ? `<b>${fmtN(s.n)}</b>` : ''}</button>`).join('');
  const used = bagInv.length, pct = Math.round(used / G.slots * 100);
  return `<div class="fbag"><div class="fb-main">
    <div class="fb-head"><span class="fb-name">${img('bag')} ${bagName} <b class="baglvl">Lv ${G.bagLvl + 1}/${BAGS.length + 1}</b></span>
      <span class="fb-cap" title="${used} of ${G.slots} slots used"><i style="width:${pct}%" class="${pct >= 100 ? 'full' : pct >= 80 ? 'near' : ''}"></i><em>${used}/${G.slots}</em></span>
      <span class="grow"></span><span class="fb-coins">${img('coin')} ${fmtN(G.coins)}</span><button class="pbtn sm" data-bagsort="1" title="Sort by type">Sort</button></div>
    <div class="fb-grid">${cells.join('')}</div>
    <p class="sub fb-note">${nextBag ? `Locked slots open with a bigger bag: next is the ${nextBag} at the Sewing Station.` : 'This is the biggest bag.'}</p>
    <h3 class="mini-h">Equipment <span class="sub">tools don't take bag space</span></h3>
    <div class="fb-grid eq">${eq}</div>
  </div><div class="side">
    ${bagInfoHTML()}
    <h3 class="mini-h">Hotbar <span class="sub">tap a slot to choose what goes in it</span></h3>
    <div class="tslots">${G.bar.map((t, i) => `<button class="slot tslot${G.active === i ? ' sel' : ''}" data-tslot="${i}" title="${t ? toolName(t) : 'Empty'}: tap to change">${t ? img(toolIcon(t)) : '<span class="sub">+</span>'}<b>${HOTKEYS[i]}</b></button>`).join('')}</div>
    ${Object.keys(G.buffs).length ? `<div class="fb-buffs">${Object.entries(G.buffs).map(([k, t]) => `<span class="chip">${img(BUFF_ICON[k])}${ITEMS[BUFF_ICON[k]].name.replace(' Potion', '')} ${Math.ceil(t)}s</span>`).join('')}</div>` : ''}
    <p class="sub">The selected hotbar slot is what's in your hand. Press 1 to 0 or scroll to switch. F eats your best food. Artifacts, chests and feats are in Menu &gt; Treasures.</p>
  </div></div>`;
}
function bagInfoHTML() {
  const sel = ui.sel;
  if (sel && sel.startsWith('g:')) {
    const g = gearList().find(x => x[0] === sel.slice(2)); if (!g) return bagInfoHTML.empty();
    const [k, ic, name, stat, does] = g, ek = k.startsWith('wand') ? 'wand' : k, e = GEAR_HAS[ek] && GEAR_HAS[ek]() && enchOf(ek);
    return `<div class="fb-info card" style="--kc:${ic ? '#ffd23f' : '#6a6080'}"><div class="fb-icon">${img(ic || 'lock')}</div><b class="fb-title">${esc(name)}</b><span class="fb-tag">${ic ? 'Equipment' : 'Not yet'}</span>
      <p class="fb-stat">${esc(stat)}</p><p>${esc(does)}</p>${e ? `<p class="ok">${img('glimmerOre')} ${e[1]} ${ROMAN[e[2] - 1]}: ${esc(e[3])}</p>` : ''}</div>`;
  }
  const it = sel && ITEMS[sel]; if (!it) return bagInfoHTML.empty();
  const [kind, col] = itemKind(sel), usable = it.food || it.use, have = count(sel);
  return `<div class="fb-info card" style="--kc:${col}"><div class="fb-icon">${img(sel)}</div><b class="fb-title">${esc(it.name)}</b><span class="fb-tag">${kind}</span>
    <p>${esc(it.desc)}</p>${it.food ? `<p class="ok">${foodLine(sel)}</p>` : ''}
    <p class="fb-sell">You have <b>${fmtN(have)}</b> · sells for ${img('coin')}<b>${fmtN(sellPrice(sel))}</b> each</p>
    ${usable ? `<div class="bt"><button class="pbtn y" data-${it.use ? 'use' : 'eat'}="${sel}">${it.use === 'potion' ? 'Drink' : ['scroll', 'book'].includes(it.use) ? 'Read' : it.use ? 'Use' : 'Eat'}</button><button class="pbtn" data-pin="${sel}">${G.bar.includes(sel) ? 'Off hotbar' : 'On hotbar'}</button></div>` : ''}
    ${it.orb ? `<div class="orbs">${Object.entries(ORBS).map(([k, [n, ic, d]]) => `<button class="pbtn orbb" data-orb="${k}" data-oid="${sel}" ${k === 'lvl' && spEnough() ? 'disabled title="You have enough points for every skill"' : ''}>${img(ic)}<span>${n}</span><em>${d}</em></button>`).join('')}</div>` : ''}
    ${!isToolItem(sel) && have ? `<div class="bt dropbt"><span class="sub">Drop</span><button class="pbtn sm" data-drop="1">1</button>${have > 10 ? '<button class="pbtn sm" data-drop="10">10</button>' : ''}<button class="pbtn sm" data-drop="all">All</button></div>` : ''}</div>`;
}
bagInfoHTML.empty = () => '<div class="fb-info card empty"><div class="fb-icon">' + img('bag') + '</div><p class="sub">Tap an item or a piece of equipment to see what it does.</p></div>';
// ---------------- the Build menu: a few big groups instead of eleven tabs, plus search, filters and sorting ----------------
const BGROUPS = [
  { id: 'all', name: 'All', icon: 'hammer', cats: null },
  { id: 'craft', name: 'Crafting', icon: 's_furnace', cats: ['make', 'auto'] },
  { id: 'farm', name: 'Farming', icon: 'wheat', cats: ['farm', 'weather'] },
  { id: 'town', name: 'Town', icon: 'coin', cats: ['trade', 'home'] },
  { id: 'fight', name: 'Magic & Defense', icon: 'sword_iron', cats: ['defense', 'magic'] },
  { id: 'wonder', name: 'Wonders', icon: 'amethyst', cats: ['special', 'far'] },
  { id: 'deco', name: 'Decor', icon: 'lantern', cats: ['deco'] },
];
const bview = () => (ui.bv = ui.bv || { g: 'all', q: '', afford: false, locked: false, sort: 'group' });
function buildList() {
  const v = bview(), g = BGROUPS.find(x => x.id === v.g) || BGROUPS[0], q = v.q.trim().toLowerCase();
  const order = CATS.map(c => c.id);
  let list = Object.entries(STRUCTS).filter(([, d]) => !d.hidden && order.includes(d.cat));
  if (q) list = list.filter(([k, d]) => !(d.skill && !G.skills[d.skill]) && (d.name + ' ' + d.desc + ' ' + (CATS.find(c => c.id === d.cat) || {}).name).toLowerCase().includes(q)); // a search looks through every group
  else if (g.cats) list = list.filter(([, d]) => g.cats.includes(d.cat));
  if (v.locked) list = list.filter(([, d]) => !(d.skill && !G.skills[d.skill]));
  if (v.afford) list = list.filter(([k, d]) => !(d.skill && !G.skills[d.skill]) && hasAll(costOf(k)));
  const price = k => Object.entries(costOf(k)).reduce((a, [id, n]) => a + n * (ITEMS[id] ? ITEMS[id].sell || 1 : 1), 0);
  if (v.sort === 'az') list.sort((a, b) => a[1].name.localeCompare(b[1].name));
  else if (v.sort === 'cheap') list.sort((a, b) => price(a[0]) - price(b[0]));
  else list.sort((a, b) => order.indexOf(a[1].cat) - order.indexOf(b[1].cat));
  return list;
}
function buildListHTML() {
  const list = buildList();
  if (!list.length) return `<p class="sub bempty">Nothing matches. ${bview().q ? 'Try another word, or clear the search.' : 'Try turning off a filter.'}</p>`;
  return list.map(([k, d]) => {
    const locked = d.skill && !G.skills[d.skill];
    if (locked) return `<div class="brow card locked"><div class="thumb">${img('s_' + k)}</div><div class="bi"><b>???</b><span class="need">${img('lock')} ${SKILLS[d.skill].name} skill</span></div></div>`;
    const can = hasAll(costOf(k)), pin = G.pins.includes('s:' + k);
    return `<div class="brow card${can ? ' can' : ''}"><div class="thumb" data-tip="s:${k}">${img('s_' + k)}</div><div class="bi"><b data-tip="s:${k}">${d.name}</b><div class="costs">${costHTML(costOf(k))}</div></div>
      <div class="bbt"><button class="pbtn y sm" data-build="${k}" ${can ? '' : 'disabled'}>Place</button><button class="pbtn sm${pin ? ' y' : ''}" data-bpin="s:${k}" title="Show what it needs on screen">${pin ? 'Pinned' : 'Pin'}</button></div></div>`;
  }).join('');
}
function buildHTML() {
  const v = bview(), count = gid => { const g = BGROUPS.find(x => x.id === gid); return Object.values(STRUCTS).filter(d => !d.hidden && CATS.some(c => c.id === d.cat) && (!g.cats || g.cats.includes(d.cat))).length; };
  return `<div class="btools"><input type="search" id="bSearch" placeholder="Search buildings..." value="${esc(v.q)}" autocomplete="off" aria-label="Search buildings">
      <button class="pbtn sm${v.afford ? ' y' : ''}" data-bfilt="afford" title="Only show what you can build right now">Can build</button>
      <button class="pbtn sm${v.locked ? ' y' : ''}" data-bfilt="locked" title="Hide buildings you haven't unlocked">Hide locked</button>
      <select id="bSort" aria-label="Sort"><option value="group"${v.sort === 'group' ? ' selected' : ''}>By type</option><option value="az"${v.sort === 'az' ? ' selected' : ''}>A to Z</option><option value="cheap"${v.sort === 'cheap' ? ' selected' : ''}>Cheapest</option></select></div>
    <div class="subtabs bgroups">${BGROUPS.map(g => `<button class="tab sm${v.g === g.id && !v.q ? ' on' : ''}" data-bgroup="${g.id}">${img(g.icon)}<span>${g.name}</span><em>${count(g.id)}</em></button>`).join('')}</div>
    <div class="blist" id="bList">${buildListHTML()}</div>`;
}
function renderUI() {
  ui.dirty = false; ui.lastRender = nowS(); availCache = null; if (tipFor && !tipFor.isConnected) hideTip();
  const tabKey = ui.mode + ui.tab + (ui.tab === 'build' ? (ui.bv ? ui.bv.g : '') : '');
  const fresh = ui.lastTab !== tabKey;
  if (fresh) { ui.lastTab = tabKey; requestAnimationFrame(() => { $('wBody').scrollTop = 0; }); }
  const body = $('wBody'); let title = '', h = '';
  $('tabs').innerHTML = ui.mode === 'menu' && MENUS[ui.tab] ? `<div class="solo">${img(MENUS[ui.tab][1])}${typeof padOn === 'function' && padOn() && PAD_MENU_BTN[ui.tab] ? padIco(PAD_MENU_BTN[ui.tab]) : SET.keys[ui.tab] ? `<kbd>${keyName(SET.keys[ui.tab])}</kbd>` : ''}</div>` : '';
  $('win').classList.toggle('station', ui.mode === 'station'); $('win').classList.toggle('menu', ui.mode === 'menu'); $('veil').hidden = ui.mode !== 'menu';
  const t = ui.tab, a = ui.arg;
  if (t === 'bag') {
    title = 'Bag';
    h = bagHTML();
  } else if (t === 'build') {
    title = 'Build';
    h = buildHTML();
  } else if (t === 'skills') {
    title = 'Skills';
    const left = Object.keys(SKILLS).filter(k => k !== 'origin' && !G.skills[k]).length;
    // every skill in one 10x10 square, like Forager: the four categories fill the four corners and their first skills
    // meet in the middle around the Spark. Each corner is mirrored so it grows outward (neighbours stay neighbours).
    const N = 10, H = 5, big = [...Array(N)].map(() => Array(N).fill(null)), QUAD = { craft: [0, 0], nature: [0, 1], trade: [1, 0], combat: [1, 1] };
    for (const [cid, C] of Object.entries(SKILL_TREE)) {
      const [qy, qx] = QUAD[cid] || [0, 0];
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
        const k = C.grid[y] && C.grid[y][x]; if (!k || !SKILLS[k]) continue;
        big[qy ? H + y : H - 1 - y][qx ? H + x : H - 1 - x] = { k, cid }; // the first skill lands on the middle
      }
    }
    const at = (r, c) => big[r] && big[r][c], own = k => G.skills[k];
    const cells = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const cell = at(r, c); if (!cell) continue;
      const { k, cid } = cell, s = SKILLS[k], mine = own(k), avail = !mine && skillAvail(k), root = k === SKILL_TREE[cid].grid[0][0];
      const same = (rr, cc) => { const o = at(rr, cc); return mine && o && o.cid === cid && own(o.k); };
      cells.push(`<button class="node${mine ? ' own' : avail ? ' avail' : ' far'}${same(r, c + 1) ? ' lr' : ''}${same(r + 1, c) ? ' ld' : ''}${root ? ' root' : ''}" style="grid-row:${r + 1};grid-column:${c + 1};--cat:${SKILL_TREE[cid].col}" data-skill="${k}" data-tip="k:${k}">${img(s.icon)}</button>`);
    }
    const qbg = Object.entries(QUAD).map(([cid, [qy, qx]]) => `<div class="quad q${qy}${qx}" style="grid-area:${qy ? H + 1 : 1}/${qx ? H + 1 : 1}/${qy ? N + 1 : H + 1}/${qx ? N + 1 : H + 1};--cat:${SKILL_TREE[cid].col}"></div>`).join('')
      + `<div class="spark" data-tip="k:origin">${img(SKILLS.origin.icon)}</div>`;
    const lab = cid => { const C = SKILL_TREE[cid], ks = C.grid.flat().filter(k => k && SKILLS[k]), got = ks.filter(k => G.skills[k]).length; return `<span class="qlab" style="--cat:${C.col}">${img(C.icon)}<b>${C.name}</b><em>${got}/${ks.length}</em></span>`; };
    const learned = Object.keys(G.skills).filter(k => SKILLS[k]).length - 1;
    h = `<div class="skwrap"><div class="skhead"><span class="pts">${img('star')} <b>${G.sp}</b> skill point${G.sp === 1 ? '' : 's'}</span>
      <span class="sub">${learned} of ${Object.keys(SKILLS).length - 1} learned &middot; ${spEnough() ? (left ? 'enough points for every skill left: new levels give a Spirit Orb' : 'every skill learned!') : `next point in ${xpToNext(G.lvl) - G.xp} XP`}</span>
      <span class="skorigin">${isTouch ? 'Tap a skill to read it, press and hold to learn it' : 'Hover a skill to read it, hold click to learn it'}. Each corner grows out from the middle.</span></div>
      <div class="bigwrap"><div class="qlabs">${lab('craft')}${lab('nature')}</div><div class="bigtree">${qbg}${cells.join('')}</div><div class="qlabs">${lab('trade')}${lab('combat')}</div></div></div>`;
  } else if (t === 'quests') {
    title = 'Quests';
    const close = SET.qsort === 'close', qProg = q => q.goals.reduce((a, [, f, n]) => a + Math.min(1, f(G) / n), 0) / q.goals.length;
    const order = close ? q => G.quests[q.id] ? 10 : !qOpen(q) ? 9 : 1 - qProg(q) : q => G.quests[q.id] ? 3 : questReady(q) ? 0 : qOpen(q) ? 1 : 2;
    h = `<div class="qlist">${[...QUESTS].sort((a, b) => order(a) - order(b)).map(q => {
      const done = G.quests[q.id], ready = questReady(q), open = qOpen(q), rw = q.reward, rname = rewardName(rw);
      if (!open) return `<div class="quest card done"><div class="port inset"><img class="lockimg" src="${rewardImg(rw)}" alt=""></div><div class="qi"><b>???</b><p>Finish "${QUESTS.find(x => x.id === q.req).name}" to reveal this quest.</p></div></div>`;
      const goals = q.goals.map(([label, f, n]) => { const v = Math.min(n, f(G)); return `<div class="goal"><span>${label}</span><div class="pbar inset"><i style="width:${v / n * 100}%"></i></div><em>${v}/${n}</em></div>`; }).join('');
      return `<div class="quest card${done ? ' done' : ''}${ready ? ' ready' : ''}${rw[0] === 'skin' ? ' star' : ''}${ui.focus === q.id ? ' focus' : ''}" data-q="${q.id}"><div class="port inset"><img src="${rewardImg(rw)}" alt=""></div>
        <div class="qi"><b>${q.name}${done ? '' : `<em class="qpct">${Math.floor(qProg(q) * 100)}%</em>`}</b>${done ? `<p class="ok">${img('check')} ${rname} unlocked</p>` : `${goals}<p class="sub">Reward: ${rname}${rw[0] === 'skin' ? ' (character)' : ''}</p>`}</div>
        ${ready ? `<button class="pbtn y" data-claim="${q.id}">Claim</button>` : ''}</div>`;
    }).join('')}</div>`;
    const fProg = id => { const st = G.npcs[id], q = st && npcQuest(id); if (!q) return st ? (st.stage >= NPCS[id].quests.length ? -2 : -1) : -3; const e = Object.entries(q.need); return e.reduce((a, [i, n]) => a + Math.min(1, count(i) / n), 0) / e.length; };
    const folkIds = Object.keys(NPCS); if (close) folkIds.sort((a, b) => fProg(b) - fProg(a));
    const folk = folkIds.map(id => [id, NPCS[id]]).map(([id, N]) => {
      const st = G.npcs[id], q = st && npcQuest(id), [sk, ht, fc] = N.look, later = st && !q && st.stage < N.quests.length;
      if (!st) return `<div class="quest card done"><div class="port inset"><img class="lockimg" src="${Chars.url(sk, ht, fc)}" alt=""></div><div class="qi"><b>???</b><p>Someone new may visit as your islands grow.</p></div></div>`;
      return `<div class="quest card${q ? (hasAll(q.need) ? ' ready' : '') : later ? '' : ' done'}"><div class="port inset"><img src="${Chars.url(sk, ht, fc)}" alt=""></div><div class="qi"><b>${N.name}${q ? `<em class="qpct">${Math.floor(fProg(id) * 100)}%</em>` : ''}</b>${q ? `<div class="costs">${costHTML(q.need)}</div><p class="sub">Reward: ${rewardName(q.reward)} &middot; request ${st.stage + 1} of ${N.quests.length}${st.here ? '' : ' &middot; away right now'}</p>` : later ? `<p class="sub">Thinking up their next request (${st.stage + 1} of ${N.quests.length}). You'll get a message when it's ready.</p>` : `<p class="ok">${img('check')} Every request done${SPEC[id] ? ` &middot; ${homeOf(id) ? 'lives in your ' + STRUCTS[homeOf(id).k].name : 'can move into a Tent'}` : ''}</p>`}</div></div>`;
    }).join('');
    h = `<div class="qsort"><span class="sub">Sort</span><div class="seg"><button class="pbtn${close ? '' : ' y'}" data-qsort="def">Default</button><button class="pbtn${close ? ' y' : ''}" data-qsort="close">Closest to finishing</button></div></div>
      <div class="qcols"><section><h3 class="mini-h">Feats</h3>${h}</section><section><h3 class="mini-h">Townsfolk requests</h3><div class="qlist">${folk}</div><p class="sub">Walk up to a townsperson and tap them to hand things over.</p></section></div>`;
  } else if (t === 'wardrobe') {
    title = 'Wardrobe';
    const W_ = G.ward;
    const skinBtns = Object.entries(Chars.SKINS).filter(([, s]) => !s.npc).map(([id, s]) => {
      const has = W_.skins.includes(id);
      return `<button class="wcell inset${W_.skin === id ? ' on' : ''}${has ? '' : ' lock'}" data-skin="${id}" title="${has ? s.name : esc(rewardSource('skin', id))}"><img src="${Chars.url(id)}" alt=""><span>${has ? s.name : '?'}</span></button>`;
    }).join('');
    const accBtns = slot => `<button class="wcell inset${!W_[slot] ? ' on' : ''}" data-acc="" data-slot="${slot}"><img src="${Chars.url(W_.skin)}" alt=""><span>None</span></button>` +
      Object.entries(Chars.ACC).filter(([, a]) => a.slot === slot).map(([id, ac]) => {
        const has = W_.items.includes(id);
        return `<button class="wcell inset${W_[slot] === id ? ' on' : ''}${has ? '' : ' lock'}" data-acc="${id}" data-slot="${slot}" title="${has ? ac.name : esc(rewardSource(slot, id))}"><img src="${Chars.url(W_.skin, slot === 'hat' ? id : null, slot === 'face' ? id : null, slot === 'shirt' ? id : null, slot === 'back' ? id : null)}" alt=""><span>${has ? ac.name : '?'}</span></button>`;
      }).join('');
    const info = `<p class="sub">${W_.skins.length}/${Object.values(Chars.SKINS).filter(s => !s.npc).length} characters, ${W_.items.length}/${Object.keys(Chars.ACC).length} cosmetics. Locked items come from quests, townsfolk, the Witch, bosses, puzzles and the Ancient Shrine. Tap one to see where.</p>`;
    h = `<div class="ward"><div class="stage inset"><canvas id="wardCv" width="168" height="252"></canvas><b>${Chars.SKINS[W_.skin].name}</b></div>
      <div class="wsec"><h3>Characters</h3><div class="wgrid">${skinBtns}</div><h3>Hats</h3><div class="wgrid">${accBtns('hat')}</div><h3>Face and neck</h3><div class="wgrid">${accBtns('face')}</div><h3>Shirts</h3><div class="wgrid">${accBtns('shirt')}</div><h3>Backs</h3><div class="wgrid">${accBtns('back')}</div>${info}</div></div>`;
  } else if (t === 'lands') {
    title = 'Lands';
    const sel = typeof ui.sel === 'number' ? ui.sel : null;
    const cells = G.lands.map((l, i) => { const buy = landBuyable(i);
      return buy ? `<button class="mcell buy${sel === i ? ' sel' : ''}" data-pick="${i}" title="${BIOMES[l.b].name}"><span>${img('coin')}${priceNow()}</span></button>` : `<div class="mcell${l.o ? '' : ' fog'}">${l.o ? '' : '<span>?</span>'}</div>`; }).join('');
    h = `<div class="wrap2 lw"><div class="mini inset"><div class="mview"><div class="mzoom" id="mZoom"><canvas id="miniCv"></canvas><div class="mgrid" style="grid-template-columns:repeat(${GW},1fr);grid-template-rows:repeat(${GH},1fr)">${cells}</div></div></div><div class="mzbtns"><button class="pbtn sm" data-mapz="1" title="Zoom in (or scroll)">+</button><button class="pbtn sm" data-mapz="-1" title="Zoom out">-</button><button class="pbtn sm" data-mapz="0" title="Show everything">${img('map')}</button></div><div id="mapHl" hidden></div><div id="mapTip" class="maptip" hidden></div></div>
      <div class="side">${landsSideHTML(sel)}</div></div>`;
  } else if (t === 'help') {
    title = 'Help'; h = helpHTML();
  } else if (t === 'settings') {
    title = 'Settings';
    const np = Music.cur ? `Now playing: <b>${esc(Music.cur.name)}</b>` : SET.music ? 'Quiet for a moment. The next track is on its way.' : 'Music is off.';
    const slider = (k, label) => `<div class="trow"><span>${label}</span><input type="range" min="0" max="100" step="5" value="${Math.round(SET[k] * 100)}" data-vol="${k}" aria-label="${label}"><b id="v_${k}">${Math.round(SET[k] * 100)}%</b></div>`;
    const tog = (k, on) => `<button class="pbtn ${on ? 'y' : ''} tg" data-set="${k}">${on ? 'On' : 'Off'}</button>`;
    const TOGS = [['useStore', 'Build and craft with items in storage'], ['shake', 'Screen shake'], ['weather', 'Rain and snow'], ['flash', 'Lightning flashes'], ['particles', 'Particles and dust'], ['nums', 'Damage and XP numbers'], ['feed', 'Pickup list'], ['hints', 'Tips for new players'], ['cues', 'How-to pop-ups above things'], ['clickMove', 'Click or tap the ground to walk']];
    const ACTS = [['up', 'Move up'], ['down', 'Move down'], ['left', 'Move left'], ['right', 'Move right'], ['sprint', 'Sprint (hold)'], ['action', 'Mine, fight, use'], ['eat', 'Eat'], ['bag', 'Bag'], ['quests', 'Quests'], ['build', 'Build'], ['skills', 'Skills'], ['wardrobe', 'Wardrobe'], ['lands', 'Lands'], ['treasures', 'Treasures'], ['settings', 'Settings']];
    const sound = `<section class="card"><h3>${img('speaker')} Sound and music</h3>
        <div class="trow"><span>All sound</span>${tog('muted', !SET.muted)}</div>${slider('sfxVol', 'Sound effects')}${slider('ambVol', 'Ambience (birds, waves, rain)')}
        <div class="trow"><span>Music</span>${tog('music', SET.music)}</div>${slider('musicVol', 'Music volume')}
        <div class="trow wrapr"><span>How often music plays</span><div class="seg">${DATA.MUSIC_FREQ.map(([id, name]) => `<button class="pbtn ${SET.freq === id ? 'y' : ''}" data-freq="${id}">${name}</button>`).join('')}</div></div>
        <div class="trow np"><span>${np}</span><button class="pbtn" data-skip="1" ${SET.music ? '' : 'disabled'}>Next track</button></div>
        <button class="pbtn wide" data-tracks="1">${img('note', 'ic')} Soundtrack (${DATA.MUSIC.length - Object.values(SET.off).filter(Boolean).length} of ${DATA.MUSIC.length} on)</button></section>`;
    const game = running ? `<section class="card"><h3>${img('check')} Game</h3>
        <p class="sub">The game is paused while a menu is open. Progress saves automatically in this browser. To play on another device, export the save and import it there from the title screen.</p>
        <div class="svrow"><button class="pbtn y" data-savenow="1">Save now</button><button class="pbtn" data-exportnow="1">Export this save</button><button class="pbtn" data-title="1">Save and quit to title</button></div></section>` : '';
    const comfort = `<section class="card"><h3>${img('gear')} Comfort</h3>
        <div class="trow wrapr"><span>Touch controls<br><small class="sub">joystick and buttons on screen${SET.touchCtl === 'auto' ? (isTouch ? ' (on: touch screen found)' : ' (off: no touch screen)') : ''}</small></span><div class="seg">${[['auto', 'Auto'], ['on', 'On'], ['off', 'Off']].map(([v, l]) => `<button class="pbtn${SET.touchCtl === v ? ' y' : ''}" data-touchctl="${v}">${l}</button>`).join('')}</div></div>
        ${TOGS.map(([k, l]) => `<div class="trow"><span>${l}</span>${tog(k, SET[k])}</div>`).join('')}
        <div class="trow"><span>Menu and HUD size<br><small class="sub">auto-fits the screen; nudge it bigger or smaller</small></span><input type="range" min="0.7" max="1.3" step="0.1" value="${SET.uiSize || 1}" data-uisize="1" aria-label="Menu and HUD size"><b id="v_uisize">${Math.round((SET.uiSize || 1) * 100)}%</b></div>
        <div class="trow"><span>Camera zoom (- and = keys)</span><input type="range" min="-2" max="3" step="1" value="${SET.zoom || 0}" data-zoom="1" aria-label="Camera zoom"><b id="v_zoom">${ZOOM_NAMES[(SET.zoom || 0) + 2]}</b></div></section>`;
    const controls = `<section class="card setkeys"><h3>${img('hammer')} Controls</h3><p class="sub">Tap a key to change it. Arrow keys always move, 1 to 0 use the hotbar, the mouse wheel swaps tools, and Esc opens the menu.</p>
        <div class="keys2">${ACTS.map(([a, l]) => `<div class="trow"><span>${l}</span><button class="pbtn key${rebinding === a ? ' y' : ''}" data-rebind="${a}">${rebinding === a ? 'Press a key...' : keyName(SET.keys[a])}</button></div>`).join('')}</div>
        <button class="link" data-keyreset="1">Reset to the default keys</button></section>`;
    const pf = padFam(), padStat = !padAllowed() ? 'Controllers are blocked in this viewer. They work in the downloaded and Windows versions of the game.'
      : PAD.connected ? `<b class="ok">${esc(PAD.sub || 'Controller')} connected.</b>` : 'No controller found. Plug one in or pair it, then press any button on it.';
    const padSec = `<section class="card"><h3>${padIco('south', pf)} Controller</h3><p class="sub">${padStat}</p>
        <div class="trow"><span>Use a controller</span>${tog('padOn', SET.padOn !== false)}</div>
        <div class="trow wrapr"><span>Button icons</span><div class="seg">${[['auto', 'Auto'], ['xbox', 'Xbox'], ['ps', 'PlayStation'], ['switch', 'Switch']].map(([v, l]) => `<button class="pbtn${(SET.padLayout || 'auto') === v ? ' y' : ''}" data-padlayout="${v}">${l}</button>`).join('')}</div></div>
        <div class="trow"><span>Vibration</span>${tog('padRumble', SET.padRumble !== false)}</div>
        ${padChartHTML(pf)}</section>`;
    h = `<div class="setlay"><div class="setcol">${game}${sound}</div><div class="setcol">${comfort}</div>${controls}${padSec}</div>`;
  } else if (t === 'craft' || t === 'fuser') {
    const d = STRUCTS[a.k]; title = d.name;
    h = t === 'fuser' ? `<div class="say card"><span>You have <b>${count('spiritOrb')}</b> spirit orb${count('spiritOrb') === 1 ? '' : 's'} and <b>${count('greaterOrb')}</b> greater orb${count('greaterOrb') === 1 ? '' : 's'} (${orbUnits()} in all). Pour them into yourself:</span></div>
      <div class="list">${Object.entries(ORBS).map(([k, [n, ic, desc]]) => `<div class="rcard card">${img(ic, 'big')}<div class="ci"><b>${n}</b><p class="sub">${desc} each &middot; used ${G.orbs[k] || 0} so far</p></div><div class="bt row3">${k === 'lvl' && allSkills() ? '<span class="sub">Every skill learned</span>' : `<button class="pbtn y" data-pour="${k}" data-n="1" ${count('spiritOrb') ? '' : 'disabled'}>+1</button><button class="pbtn" data-pour="${k}" data-n="5" ${count('spiritOrb') >= 5 ? '' : 'disabled'}>+5</button><button class="pbtn" data-pour="${k}" data-n="all" ${orbUnits() ? '' : 'disabled'}>All ${orbUnits()}</button>`}</div></div>`).join('')}</div>
      <h3 class="mini-h">Fuse</h3>` : '';
    if (t === 'craft') h += stationHead(a);
    const spd = 1 + fx('craft') + powerOf(a);
    h += `<div class="list">${d.recipes.map(rid => {
      const r = RECIPES[rid], need = recipeIn(rid, a), blk = recipeBlock(rid), can = !blk && hasAll(need), name = r.label || itemName(r.out);
      if (r.unlock && !G.unlocks[r.unlock]) return `<div class="rcard card dim">${img(r.out, 'big lockimg')}<div class="ci"><b>???</b><p class="sub">Finish the "${unlockQuest(r.unlock)}" quest to learn this</p></div></div>`;
      return `<div class="rcard card">${img(r.out, 'big')}<div class="ci"><b>${name}${r.n > 1 && !r.label ? ' x' + r.n : ''}${haveTag(r.out)}</b><div class="costs">${costHTML(need)}</div>${ITEMS[r.out]?.food ? `<p class="fd">${foodLine(r.out)}</p>` : ''}<p class="sub">${Math.round(r.t / spd * 10) / 10}s${blk ? ' &middot; ' + blk : ''}</p></div>
        <div class="bt"><button class="pbtn y" data-craft="${rid}" ${can ? '' : 'disabled'}>Craft</button>${r.special ? '' : `<button class="pbtn" data-qty="${rid}" ${can ? '' : 'disabled'}>More...</button>`}<button class="pbtn sm${G.pins.includes('r:' + rid) ? ' y' : ''}" data-bpin="r:${rid}">${G.pins.includes('r:' + rid) ? 'Pinned' : 'Pin'}</button></div></div>`;
    }).join('')}</div>
      <div class="queue inset">${a.q.length ? a.q.map((q, i) => `<span class="qi2">${img(RECIPES[q].out)}${i === 0 ? `<i style="width:${Math.round(a.t / RECIPES[q].t * 100)}%"></i>` : ''}</span>`).join('') : '<span class="sub">Queue is empty</span>'}</div>
      <button class="link" data-demolish="1">Pick up ${d.name} (full refund)</button>`;
  } else if (t === 'plot') {
    title = 'Farm Plot';
    if (!a.crop) {
      h = `<p class="sub">Choose seeds to plant. Buy more at a Market.</p><div class="list">${Object.entries(CROPS).map(([cid, c]) => {
        const n = count(c.seed), empty = G.structs.filter(s => s.k === 'plot' && !s.crop).length;
        return `<div class="rcard card">${img(c.seed, 'big')}<div class="ci"><b>${c.name}</b><p class="sub">You have ${n} &middot; grows in ~${c.t}s (faster when watered)</p></div>
          <div class="bt"><button class="pbtn y" data-plant="${cid}" ${n ? '' : 'disabled'}>Plant</button><button class="pbtn" data-plantall="${cid}" ${n && empty > 1 ? '' : 'disabled'}>All ${Math.min(n, empty)}</button></div></div>`;
      }).join('')}</div>`;
    } else {
      const c = CROPS[a.crop.c], p = Math.floor(a.crop.g * 100);
      h = `<div class="rcard card">${img(c.out, 'big')}<div class="ci"><b>${c.name}</b><div class="pbar inset"><i style="width:${p}%"></i></div><p class="sub">${p}% grown &middot; ${a.wet ? 'watered' : 'dry: rain or a sprinkler doubles speed'}</p></div></div>`;
    }
    h += `<button class="link" data-demolish="1">Pick up plot</button>`;
  } else if (t === 'market') {
    title = 'Market';
    const bonus = fx('sell') ? ` (+${Math.round(fx('sell') * 100)}% from skills)` : '';
    h = `<div class="subtabs"><button class="tab sm${ui.mtab === 'sell' ? ' on' : ''}" data-mtab="sell">${img('coin')}<span>Sell</span></button><button class="tab sm${ui.mtab === 'buy' ? ' on' : ''}" data-mtab="buy">${img('seedWheat')}<span>Buy</span></button></div>`;
    if (ui.mtab === 'sell') {
      const ids = [...new Set(G.inv.map(s => s.id))];
      h += ids.length ? `<p class="sub">Prices per item${bonus}.</p><div class="list">${ids.map(id => `<div class="rcard card">${img(id, 'big')}<div class="ci"><b>${ITEMS[id].name}</b><p class="sub">x${bagCount(id)} &middot; ${img('coin', 'ic')}${sellPrice(id)} each</p>${ITEMS[id].food ? `<p class="fd">${foodLine(id)}</p>` : ''}</div><div class="bt"><button class="pbtn y" data-sell="${id}" data-n="1">Sell 1</button><button class="pbtn" data-sell="${id}" data-n="all">All ${sellPrice(id) * bagCount(id)}</button></div></div>`).join('')}</div>` : '<p class="sub">Your bag is empty.</p>';
    } else {
      h += `<div class="list">${SHOP.map(s => `<div class="rcard card">${img(s.id, 'big')}<div class="ci"><b>${ITEMS[s.id].name}</b><p class="sub">${img('coin', 'ic')}${s.price} each &middot; you have ${count(s.id)}</p></div><div class="bt"><button class="pbtn y" data-shop="${s.id}" data-n="1" ${G.coins >= s.price ? '' : 'disabled'}>Buy 1</button><button class="pbtn" data-shop="${s.id}" data-n="5" ${G.coins >= s.price * 5 ? '' : 'disabled'}>Buy 5</button></div></div>`).join('')}</div>`;
    }
  } else if (t === 'npc') {
    const N = NPCS[a], st = G.npcs[a], q = npcQuest(a); title = N.name;
    const [skin, hat, face] = N.look, D = ui.dlg && ui.dlg.id === a ? ui.dlg : null, intro = D && D.step === 'intro';
    const chat = D && D.step === 'chat', lines = chat ? talkLines(a) : null;
    const line = intro ? (N.intro || `Hi! I'm ${N.name}.`) : D && D.step === 'thanks' ? D.line : chat ? lines[D.n % lines.length] : q ? q.say : chatLine(a, D ? D.pick : 0);
    h = `<div class="npcwrap"><div class="port inset big"><img src="${Chars.url(skin, hat, face)}" alt=""></div><div class="say card" data-type="1">${esc(line)}</div></div>`;
    const done = st.stage >= N.quests.length, home = SPEC[a] && homeOf(a), live = SPEC[a] && canMoveIn(a);
    h += `<p class="sub tlvl">Level ${tLvl(a)} of ${tMaxLvl(a)} &middot; ${st.stage} of ${N.quests.length} request${N.quests.length === 1 ? '' : 's'} done</p>`;
    if (intro) h += `<button class="pbtn y wide" data-dlgnext="1">Continue</button>`;
    else if (!q && !done) h += `<p class="sub">${N.name} will have another request for you soon. You'll get a message when they do.</p>`;
    if (live && !intro && home) h += `<button class="pbtn wide" data-hwhistle="${a}">Whistle ${N.name} home</button>`;
    if (live && !intro) h += `<p class="sub">${home ? `${N.name} lives in your ${STRUCTS[home.k].name} and does ${SPEC[a].name.toLowerCase()} for you.` : `Build a Tent (Build &gt; Home) and ${N.name} can move in. Their speciality is ${SPEC[a].name.toLowerCase()}: ${SPEC[a].desc}.`}</p>`;
    if (!intro) h += `<div class="talkbt"><button class="pbtn" data-chat="${a}">${chat ? 'Keep chatting' : 'Chat'}</button>${(chat || (D && D.step === 'thanks')) && q ? `<button class="pbtn" data-dlgnext="1">About that request...</button>` : ''}</div>`;
    if (q && !intro) h += `<h3 class="mini-h">They need</h3><div class="costs big">${costHTML(q.need)}</div>
      <h3 class="mini-h">You get</h3><div class="detail card"><img src="${rewardImg(q.reward)}" alt=""><div><b>${rewardName(q.reward)}</b><p>${rewardDesc(q.reward)}</p></div><button class="pbtn y" data-give="${a}" ${hasAll(q.need) ? '' : 'disabled'}>Give</button></div>
      <p class="sub">Request ${st.stage + 1} of ${N.quests.length}</p>`;
  } else if (t === 'board') {
    title = 'Quest Board'; boardEnsure();
    h = `<p class="sub">Fresh bounties are posted every morning (day ${G.day}). Deliver the items for coins and XP.</p><div class="list">${G.board.list.map((b, i) => `<div class="rcard card${b.done ? ' done' : ''}">${img(b.id, 'big')}<div class="ci"><b>${b.n} ${ITEMS[b.id].name}</b><div class="costs">${costHTML({ [b.id]: b.n })}</div><p class="sub">${img('coin', 'ic')}${b.coins} coins &middot; ${b.xp} XP</p></div>${b.done ? `<span class="ok">${img('check')} Done</span>` : `<button class="pbtn y" data-bounty="${i}" ${count(b.id) >= b.n ? '' : 'disabled'}>Deliver</button>`}</div>`).join('')}</div>
      <button class="link" data-demolish="1">Pick up Quest Board (full refund)</button>`;
  } else if (t === 'shrine') {
    title = 'Ancient Shrine';
    const f = ui.shf || 'all', SLOT = { hat: 'Hats', face: 'Faces', shirt: 'Shirts', back: 'Backs' };
    const got = SHRINE.filter(shrineHas).length, list = SHRINE.map((o, i) => [o, i]).filter(([o]) => f === 'all' || (f === 'ready' ? !shrineHas(o) && hasAll(o.need) : f === 'new' ? !shrineHas(o) : o.reward[0] === f));
    h = `<div class="say card">The shrine hums. Choose a relic and make its offering. You have ${got} of ${SHRINE.length} relics.</div>
      <div class="subtabs">${[['all', 'All'], ['new', 'Not yet'], ['ready', 'Can offer'], ...Object.entries(SLOT)].map(([k, n]) => `<button class="tab sm${f === k ? ' on' : ''}" data-shf="${k}">${n}</button>`).join('')}</div>
      <div class="list">${list.map(([o, i]) => { const has = shrineHas(o); return `<div class="rcard card${has ? ' done' : ''}"><img class="big" src="${rewardImg(o.reward)}" alt=""><div class="ci"><b>${rewardName(o.reward)} <span class="have">${SLOT[o.reward[0]].slice(0, -1)}</span></b>${has ? '<p class="ok">In your Wardrobe</p>' : `<div class="costs">${costHTML(o.need)}</div>`}</div>${has ? '' : `<button class="pbtn y" data-offer="${i}" ${hasAll(o.need) ? '' : 'disabled'}>Offer</button>`}</div>`; }).join('') || '<p class="sub">Nothing here right now.</p>'}</div>`;
    h += `<button class="link" data-demolish="1">Pick up Ancient Shrine (full refund)</button>`;
  } else if (t === 'treasures') {
    title = 'Treasures'; const sub = ui.tsub || 'treasures';
    const stat = (icon, label, v) => `<div class="tstat inset">${img(icon)}<b>${v}</b><span>${label}</span></div>`;
    const kills = Object.values(G.stats.kills).reduce((a, b) => a + b, 0), feats = Object.keys(G.quests).length;
    h = `<div class="subtabs"><button class="tab sm${sub === 'treasures' ? ' on' : ''}" data-tsub="treasures">${img('trophy')}<span>Treasures</span></button><button class="tab sm${sub === 'stats' ? ' on' : ''}" data-tsub="stats">${img('scroll')}<span>Stats</span></button></div>`;
    if (sub === 'stats') {
      h += `<h3 class="mini-h">Progress</h3><div class="tstats">${stat('chest_i', 'Chests opened', G.stats.chests)}${stat('scroll', 'Feats unlocked', `${feats}/${QUESTS.length}`)}${stat('quest', 'Townsfolk met', `${G.stats.talked}/${Object.keys(NPCS).length}`)}${stat('check', 'Requests done', G.stats.npcDone)}${stat('sword_iron', 'Enemies defeated', kills)}${stat('rune_i', 'Puzzles solved', `${G.stats.puzzles}/8`)}${stat('coin', 'Coins earned', G.stats.earned)}${stat('heart', 'Times fainted', G.stats.deaths)}${stat('pick_basic', 'Things mined', G.stats.mined)}${stat('hammer', 'Things crafted', G.stats.crafted)}</div>
      <h3 class="mini-h">Spirit</h3><div class="tstats">${Object.entries(ORBS).map(([k, [n, ic]]) => stat(ic, n + ' orbs', G.orbs[k] || 0)).join('')}${stat('heart', 'Hearts', maxHP() / 2)}${stat('heartAltar_i', 'Hearts given', G.heartsGiven)}${stat('bolt', 'Max energy', maxEnergy())}${stat('sword_iron', 'Bonus damage', fx('dmg'))}</div>
      <h3 class="mini-h">Adventures</h3><div class="tstats">${stat('dungeon_i', 'Dungeons cleared', G.stats.dungeons)}${stat('potHeal', 'Potions brewed', G.stats.brewed)}${stat('scForest', 'Scrolls written', G.stats.scrolls)}${Object.entries(UNLOCKS).map(([k, u]) => stat(G.unlocks[k] ? u.icon : 'lock', 'Secret', G.unlocks[k] ? u.name : '???')).join('')}</div>
      <h3 class="mini-h">Ranch</h3><div class="tstats">${Object.values(ANIMALS).map(a => stat(a.product, ITEMS[a.product].name + ' collected', G.stats.prod[a.product] || 0)).join('')}</div>
      <h3 class="mini-h">Natural disasters</h3><div class="tstats">${Object.entries(DISASTERS).map(([k, d]) => stat(G.stats.disType[k] ? d.icon : 'lock', d.name, `${G.stats.disType[k] || 0} survived`)).join('')}${G.structs.some(s => s.k === 'observatory') ? stat('a_storm', 'Next disaster', `day ${Math.floor(G.disAt)}`) : ''}</div>`;
    } else {
      // one card shape for everything: picture, name, what it does, and (if you don't have it) how to get it
      const troph = (own, how, pic, name, does, extra = '') => own
        ? `<div class="trophy card own"><span class="ico inset"><img src="${pic}" alt=""></span><div><b>${name}</b><p class="does">${does}</p>${extra}</div></div>`
        : `<button class="trophy card lock" data-how="${how}"><span class="ico inset"><img src="${pic}" alt=""></span><div><b>${name}</b><p class="does">${does}</p><p class="get">${img('lock', 'ic')} ${esc(howShort(...how.split(':')))}</p></div></button>`;
      const shapes = Object.entries(SHAPES).map(([k, d]) => troph(G.shapes[k] > 0, 'shape:' + k, Art.urls['shape_' + k], `${d.name}${G.shapes[k] ? ` x${G.shapes[k]}` : ''}`, d.desc, (G.shapes[k] || 0) > 5 ? `<p class="sub">Counting as ${shapeEff(G.shapes[k]).toFixed(1)}.</p>` : '')).join('');
      const arts = Object.entries(ARTIFACTS).map(([id, d]) => troph(G.arts.includes(id), 'artifact:' + id, Art.urls[d.icon], d.name, d.desc)).join('');
      const bosses = Object.entries(BOSSES).map(([k, b]) => `<button class="trophy card ${G.stats.bosses[k] ? 'own' : 'lock'}" data-how="boss:${k}"><span class="ico inset"><img src="${Art.urls[k === 'gooKing' ? 'a_jelly' : 'a_eye']}" alt=""></span><div><b>${b.name}</b><p class="does">${G.stats.bosses[k] ? `Defeated ${G.stats.bosses[k]} time${G.stats.bosses[k] > 1 ? 's' : ''}.` : `Summon it at the ${k === 'gooKing' ? 'Goo' : 'Shadow'} Altar (Build &gt; Wonders).`}</p></div></button>`).join('');
      const wands = Object.entries(WANDS).map(([k, w]) => troph(G.wands.includes(k), 'wand:' + k, Art.urls['wand_' + k], w.name, `${w.desc} ${w.dmg} damage.`)).join('');
      h += `<div class="tstats">${stat('pick_' + G.tool, 'Pickaxe', TOOLS[G.tool].name)}${stat(G.sword === 'none' ? 'lock' : 'sword_' + G.sword, 'Sword', SWORDS[G.sword].name)}${stat('bag', 'Bag level', `${G.bagLvl}/${BAGS.length}`)}${stat('wallet', 'Wallet', G.wallet ? `+${WALLETS[G.wallet - 1]}%` : 'None')}</div>
      <h3 class="mini-h">Artifacts <em>${G.arts.length}/${Object.keys(ARTIFACTS).length}</em><span class="sub">tap a locked one to see how to get it</span></h3><div class="grid2 tg">${arts}</div>
      <h3 class="mini-h">Wands <em>${G.wands.length}/${Object.keys(WANDS).length}</em></h3><div class="grid2 tg">${wands}</div>
      <h3 class="mini-h">Shapes <em>${Object.keys(SHAPES).filter(k => G.shapes[k] > 0).length}/${Object.keys(SHAPES).length}</em></h3><div class="grid2 tg">${shapes}</div><p class="sub">Shapes are made at the Shape Lab (needs the Shape Theory skill). There is no limit, but past five of a kind each one counts for a little less.</p>
      <h3 class="mini-h">Bosses <em>${Object.keys(BOSSES).filter(k => G.stats.bosses[k]).length}/${Object.keys(BOSSES).length}</em></h3><div class="grid2 tg">${bosses}</div>`;
    }
  } else if (t === 'rod') {
    const d = STRUCTS[a.k], st = a.store || {}, n = storeCount(a); title = d.name;
    h = `<div class="rcard card">${img('s_' + a.k, 'big')}<div class="ci"><p>${d.desc}</p><div class="pbar inset"><i id="rodBar" style="width:${Math.round((a.rt || 0) / rodRate(a) * 100)}%"></i></div><p class="sub">One every ${rodRate(a).toFixed(1)}s &middot; holds up to 150 items</p></div></div>
      <h3 class="mini-h">Collected (${n}/150)</h3><div class="costs big">${Object.entries(st).map(([id, k]) => `<span class="cost ok" data-tip="i:${id}">${img(id)}${k}</span>`).join('') || '<span class="sub">Nothing yet. Make sure there are resources within 4 tiles.</span>'}</div>
      <button class="pbtn y wide" data-collect="1" ${n ? '' : 'disabled'}>Collect all</button>
      <button class="link" data-demolish="1">Pick up ${d.name} (full refund)</button>`;
  } else if (t === 'altar') {
    const d = STRUCTS[a.k], B = BOSSES[d.boss], awake = foes.some(f => f.boss); title = d.name;
    h = `<div class="say card">${d.boss === 'gooKing' ? 'The altar bubbles. Something big and wobbly sleeps beneath it.' : 'The altar is cold to the touch. A shadow watches you from inside it.'}</div>
      <div class="detail card">${img(d.boss === 'gooKing' ? 'a_jelly' : 'a_eye')}<div><b>${B.name}</b><p>${B.hp} health &middot; hits for ${B.dmg / 2} heart${B.dmg > 2 ? 's' : ''}. ${G.stats.bosses[d.boss] ? `Defeated ${G.stats.bosses[d.boss]}x.` : `First win: ${B.reward.map(rewardName).join(' and ')}.`}</p></div></div>
      <h3 class="mini-h">Offering</h3><div class="costs big">${costHTML(bossOffer(d.boss))}</div>
      <button class="pbtn y wide" data-summon="1" ${hasAll(bossOffer(d.boss)) && !awake ? '' : 'disabled'}>${awake ? 'A boss is awake' : 'Summon'}</button>
      <p class="sub">Bring a strong sword, food that heals, and some Sentry Lamps.</p>
      <button class="link" data-demolish="1">Pick up ${d.name} (full refund)</button>`;
  } else if (t === 'heartAltar') {
    title = 'Altar of Hearts'; h = altarHTML(a);
  } else if (t === 'witch') {
    const q = WITCH.quests[G.witch.stage], [sk, ht, fc] = WITCH.look; title = 'The Witch';
    h = `<div class="npcwrap"><div class="port inset big"><img src="${Chars.url(sk, ht, fc)}" alt=""></div><div class="say card">${q ? esc(q.say) : 'You have been a great help, dearie. My shop is always open.'}</div></div>`;
    if (q) h += `<h3 class="mini-h">She needs</h3><div class="costs big">${costHTML(q.need)}</div>
      <div class="detail card"><img src="${rewardImg(q.reward)}" alt=""><div><b>${rewardName(q.reward)}</b><p>${rewardDesc(q.reward)}</p></div><button class="pbtn y" data-witchgive="1" ${hasAll(q.need) ? '' : 'disabled'}>Give</button></div>`;
    h += `<h3 class="mini-h">Shop</h3><div class="list">${WITCH.shop.map(([id, base], i) => { const price = id === 'spiritOrb' ? base + (G.witch.orbs || 0) * 300 : base; return `<div class="rcard card">${img(id, 'big')}<div class="ci"><b>${ITEMS[id].name}${haveTag(id)}</b><p class="sub">${esc(ITEMS[id].desc)}</p></div><button class="pbtn y" data-witchbuy="${i}" ${G.coins >= price ? '' : 'disabled'}>${img('coin', 'ic')} ${price}</button></div>`; }).join('')}</div>`;
  } else if (t === 'dungeon') {
    const D = DUNGEONS[G.lands[landIdx(a.tx / LS | 0, a.ty / LS | 0)].b] || DUNGEONS.grass; title = D.name;
    h = `<div class="say card">Stairs lead down into the dark. Inside: three waves of enemies and a guardian. You can't leave until it's over (or you faint).</div>
      <div class="detail card">${img('wand_' + D.wand)}<div><b>${G.wands.includes(D.wand) ? 'Reward: spirit orbs and coins' : 'Reward: ' + WANDS[D.wand].name}</b><p>${G.wands.includes(D.wand) ? 'You already have this wand.' : WANDS[D.wand].desc}</p></div></div>
      <p class="sub">${a.done ? `Cleared ${a.done} time${a.done > 1 ? 's' : ''}.` : 'Not cleared yet.'} Bring food that heals and a good sword.</p>
      <button class="pbtn y wide" data-enter="1">Go down</button>`;
  } else if (t === 'notice') {
    title = 'Notice Board'; h = noticeHTML();
  } else if (t === 'enchant') {
    title = 'Enchanting Table'; h = enchantHTML();
  } else if (MORE_UI[t]) {
    title = MORE_UI[t][0]; h = MORE_UI[t][1]();
  } else if (t === 'wandup') {
    title = 'Wand Altar'; h = wandUpHTML();
  } else if (t === 'arcade') {
    title = 'Game Corner'; h = arcadeHTML();
  } else if (t === 'shop') {
    title = 'Traveller Shop'; h = shopPickHTML(a);
  } else if (t === 'boost') {
    title = STRUCTS[a.k].name; h = boostHTML(a);
  } else if (t === 'home') {
    title = STRUCTS[a.k].name; h = homeHTML(a);
  } else if (t === 'storage') {
    title = STRUCTS[a.k].name; h = storageHTML(a);
  } else if (t === 'waystone') {
    title = 'Waystone'; h = waystoneHTML(a);
  } else if (t === 'decor') {
    const d = STRUCTS[a.k]; title = d.name;
    h = `<div class="rcard card">${img('s_' + a.k, 'big')}<div class="ci"><p>${d.desc}</p></div></div><button class="link" data-demolish="1">Pick up ${d.name} (full refund)</button>`;
  } else if (t === 'buy') {
    const l = G.lands[a], p = priceNow(); title = 'Buy land';
    h = `<div class="rcard card">${img('map', 'big')}<div class="ci"><b>${BIOMES[l.b].name}</b><p class="sub">${farLocked(a) ? `A far land. It opens once you own ${FAR_NEED} lands (you own ${landsOwned()}).` : `Costs ${p} coins. You have ${G.coins}.`}</p></div><button class="pbtn y" data-buyland="${a}" ${G.coins >= p && !farLocked(a) ? '' : 'disabled'}>Buy</button></div>`;
  }
  $('wTitle').textContent = title; body.innerHTML = h;
  { const sy = body.querySelector('.say[data-type]'); if (sy) typeSay(sy); }
  body.classList.toggle('fresh', fresh && SET.particles !== false);
  if (fresh) { let n = 0; for (const el of body.querySelectorAll(STAGGER)) el.style.animationDelay = Math.min(n++, 28) * 14 + 'ms'; $('wTitle').classList.remove('tin'); void $('wTitle').offsetWidth; $('wTitle').classList.add('tin'); }
  $('paused').hidden = ui.mode !== 'menu' || !running; if (tipFor && !tipFor.isConnected) hideTip();
  if (t === 'wardrobe') wardPreview(true);
  if (t === 'lands') { drawMinimap(); applyMapView(); }
}
const skillNear = k => false; // (the tree shows every skill now)
// ---------------- how to get something ----------------
function howTo(type, id) {
  const need = o => Object.entries(o).map(([k, v]) => `${v} ${itemAvail(k) ? ITEMS[k].name : '???'}`).join(', ');
  if (type === 'skin' && SKIN_FROM[id]) return { text: `${SKIN_FROM[id]}.${id === 'witch' ? ' Her hut is in your second Gloom Marsh land.' : NPCS[id] && !G.npcs[id] ? ` The ${NPCS[id].name} has not visited yet: they come as your islands grow.` : ''}` };
  if (type === 'artifact') { const rk = Object.keys(RECIPES).find(k => RECIPES[k].special === 'artifact' && RECIPES[k].art === id); if (rk) { const st = Object.values(STRUCTS).find(s => (s.recipes || []).includes(rk)); return { text: `Make it at the ${st ? st.name : 'workshop'} from ${need(RECIPES[rk].in)}.` }; } }
  const q = QUESTS.find(q => q.reward[0] === type && q.reward[1] === id);
  if (q) return { quest: q, text: `Finish the feat "${q.name}": ${q.goals.map(g => `${g[0].toLowerCase()} (${Math.min(g[2], g[1](G))}/${g[2]})`).join(', ')}.${q.req && !G.quests[q.req] ? ` It appears after "${QUESTS.find(x => x.id === q.req).name}".` : ''}` };
  for (const [nid, n] of Object.entries(NPCS)) { const i = n.quests.findIndex(x => x.reward[0] === type && x.reward[1] === id); if (i >= 0) return { text: `${G.npcs[nid] ? '' : `The ${n.name} has not visited yet: they come as your islands grow. `}Help the ${n.name}. It is their request ${i + 1} of ${n.quests.length}: bring ${need(n.quests[i].need)}.` }; }
  { const i = WITCH.quests.findIndex(x => x.reward[0] === type && x.reward[1] === id); if (i >= 0) return { text: `Help the Witch. Her hut is in your second Gloom Marsh land (west of the middle). Request ${i + 1} of 3: bring ${need(WITCH.quests[i].need)}.` }; }
  { const i = SHRINE.findIndex(x => x.reward[0] === type && x.reward[1] === id); if (i >= 0) return { text: `Offer it at the Ancient Shrine (Build > Wonders): ${need(SHRINE[i].need)}.` }; }
  for (const [bk, b] of Object.entries(BOSSES)) if (type === 'boss' ? bk === id : b.reward.some(r => r[0] === type && r[1] === id)) return { text: `Defeat ${b.name}. Build the ${bk === 'gooKing' ? 'Goo Altar' : 'Shadow Altar'} (Build > Wonders) and offer ${need(bossOffer(bk))} to wake it.` };
  const PUZ = { runeRing: 'Solve the rune puzzle. Five rune stones appear in the first Gloom Marsh land you buy (west of the middle). Tapping one flips it and its neighbours: light all five.', emberHeart: 'Solve the brazier puzzle. Four braziers appear in the first Volcano land you buy (south of the middle). Light all four at once with 2 coal each.', frostCharm: 'Solve the statue puzzle. Four statues appear in the first Frozen North land you buy (north of the middle). Turn each one to face the middle.', sunCharm: 'Solve the bell puzzle. A tablet and four bells appear in the first Desert land you buy (east of the middle). Read the tablet, then ring the bells in the same order.', riftCompass: 'Solve the rift plate puzzle. Five plates appear in the first Voidland land you buy (the far south). Each lights up for a few seconds when you step on it: light all five at once.', jungleIdol: 'Solve the totem puzzle. Four totems and a sign appear in the first Grand Jungle land you buy (the far west). Tapping a totem turns it and its neighbours: match the colours on the sign.', starMap: 'Solve the planet puzzle. Four pillars and a star chart appear in the first Space land you buy (the far north). Tapping a pillar moves its planet and the next one: match the chart.', candyHeart: 'Solve the gumball puzzle. Four machines and a sign appear in the first Candyland land you buy (the far east). Tapping a machine changes it and nudges the one before it: match the sign.', stormHeart: `Survive every kind of natural disaster (they start once you own 3 lands): ${Object.entries(DISASTERS).map(([k, d]) => d.name + (G.stats.disType[k] ? ' (done)' : '')).join(', ')}.` };
  if (PUZ[id]) return { text: PUZ[id] };
  if (type === 'shape') {
    const d = SHAPES[id], r = Object.values(RECIPES).find(r => r.special === 'shape' && r.shape === id);
    const make = r ? `craft it at the Shape Lab from ${need(r.in)}` : 'craft it at the Shape Lab';
    const Make = make[0].toUpperCase() + make.slice(1);
    return { text: d.unlock && !G.unlocks[d.unlock] ? `${Make}, once you finish the "${unlockQuest(d.unlock)}" quest.` : `${Make} (needs the Shape Theory skill).` };
  }
  if (type === 'wand') return { text: `Clear a dungeon in the ${Object.entries(DUNGEONS).filter(([, d]) => d.wand === id).map(([b]) => BIOMES[b].name).join(' or ')}. Dungeon gates turn up on lands you buy, more often the more you own.` };
  if (type === 'unlock') return { text: `Finish the "${unlockQuest(id)}" quest (see Quests).` };
  return { text: 'Somewhere on the isles. Keep exploring.' };
}
const howShort = (type, id) => { const t = howTo(type, id).text; return t.length > 80 ? t.slice(0, t.indexOf('.') + 1 || 80) : t; };
function showHow(type, id) {
  const r = howTo(type, id);
  if (r.quest && QUESTS.find(q => q.id === r.quest.id)) { ui.focus = r.quest.id; openMenu('quests'); requestAnimationFrame(() => { const el = document.querySelector(`[data-q="${r.quest.id}"]`); if (el) el.scrollIntoView({ block: 'center' }); }); setTimeout(() => { ui.focus = null; }, 2500); return; }
  const name = type === 'boss' ? BOSSES[id].name : type === 'wand' ? WANDS[id].name : type === 'unlock' ? UNLOCKS[id].name : type === 'shape' ? SHAPES[id].name : rewardName([type, id]);
  const pic = type === 'boss' ? Art.urls[id === 'gooKing' ? 'a_jelly' : 'a_eye'] : type === 'wand' ? Art.urls['wand_' + id] : type === 'shape' ? Art.urls['shape_' + id] : rewardImg([type, id]);
  const does = type === 'artifact' ? ARTIFACTS[id].desc : type === 'wand' ? WANDS[id].desc : type === 'shape' ? SHAPES[id].desc : type === 'unlock' ? UNLOCKS[id].desc : '';
  openPop('How to get it', `<div class="detail card"><img src="${pic}" alt="" class="hpic"><div><b>${esc(name)}</b>${does ? `<p class="does">${esc(does)}</p>` : ''}<p>${esc(r.text)}</p></div></div><button class="pbtn y wide" data-popclose="1">Got it</button>`, 'how');
}
// how many to craft
function qtyMax(rid) { let m = 8 - ui.arg.q.length; for (const [id, n] of Object.entries(recipeIn(rid, ui.arg))) m = Math.min(m, Math.floor(count(id) / n)); return Math.max(0, m); }
function openQty(rid) {
  const r = RECIPES[rid], m = qtyMax(rid); pop.rid = rid; pop.n = Math.max(1, Math.min(5, m));
  openPop(`Craft ${r.label || itemName(r.out)}`, `<div class="qtyhead">${img(r.out, 'big')}<div><b class="qn">${pop.n}</b><span class="sub"> of up to ${m} (the queue holds 8)</span></div></div>
    <div class="qtyrow"><button class="pbtn" data-qd="-1">-</button><input type="range" min="1" max="${Math.max(1, m)}" value="${pop.n}" data-qr="1" aria-label="How many"><button class="pbtn" data-qd="1">+</button></div>
    <div class="seg"><button class="pbtn" data-qs="1">1</button><button class="pbtn" data-qs="5">5</button><button class="pbtn" data-qs="${m}">All ${m}</button></div>
    <div class="costs big" id="qcost"></div><p class="sub" id="qtime"></p><button class="pbtn y wide" data-qgo="1" ${m ? '' : 'disabled'}>Craft</button>`, 'qty');
  updQty();
}
function updQty() {
  const r = RECIPES[pop.rid], m = qtyMax(pop.rid); pop.n = Math.max(1, Math.min(m || 1, pop.n));
  const need = {}; for (const [id, k] of Object.entries(recipeIn(pop.rid, ui.arg))) need[id] = k * pop.n;
  document.querySelector('#pop .qn').textContent = pop.n; const rg = document.querySelector('#pop [data-qr]'); if (rg) rg.value = pop.n;
  $('qcost').innerHTML = costHTML(need); $('qtime').textContent = `${Math.round(r.t * pop.n / (1 + fx('craft') + powerOf(ui.arg)))}s in all`;
  document.querySelector('#pop [data-qgo]').textContent = `Craft ${pop.n}`;
}
function showTracks() {
  openPop('Soundtrack', `<p class="sub">Tap a track to leave it out of the rotation.</p><div class="tracks">${DATA.MUSIC.map(t => `<button class="track inset${SET.off[t.id] ? ' off' : ''}${Music.cur && Music.cur.id === t.id ? ' now' : ''}" data-track="${t.id}"><i>${SET.off[t.id] ? '' : img('check')}</i><span>${esc(t.name)}</span><em>${t.moods.join(', ')}</em></button>`).join('')}</div>`, 'tracks');
}
// pinned buildings and recipes: shown on screen with what they need
function togglePin(p) { const i = G.pins.indexOf(p); if (i >= 0) G.pins.splice(i, 1); else { G.pins.push(p); if (G.pins.length > 4) G.pins.shift(); } Snd.click(); save(); hudCache.hpins = null; renderUI(); }
function pinsHTML() {
  return G.pins.map(p => {
    const [t, k] = p.split(':'), st = t === 's', name = st ? STRUCTS[k].name : RECIPES[k].label || itemName(RECIPES[k].out), cost = st ? costOf(k) : RECIPES[k].in, ready = hasAll(cost);
    return `<div class="pin${ready ? ' ready' : ''}"><button class="pinb" data-pinuse="${p}" title="${st ? 'Place it' : 'Pinned recipe'}">${img(st ? 's_' + k : RECIPES[k].out)}<b>${esc(name)}</b>${ready ? '<em>Ready</em>' : ''}</button><button class="pinx" data-unpin="${p}" title="Unpin">x</button><div class="costs">${costHTML(cost)}</div></div>`;
  }).join('');
}
let rebinding = null;
addEventListener('keydown', e => {
  if (!rebinding) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const k = e.key.toLowerCase();
  if (k !== 'escape' && !/^[0-9]$/.test(k)) { for (const a in SET.keys) if (SET.keys[a] === k) SET.keys[a] = SET.keys[rebinding]; SET.keys[rebinding] = k; saveSettings(); }
  rebinding = null; renderUI();
}, true);
// the four branches of the skill tree: a 5x5 grid each; the top-middle skill is where the branch starts
// each category's first skill is its top-left cell; on screen the four corners turn to meet in the middle
const SKILL_TREE = {
  craft: { name: 'Crafting & Building', icon: 'hammer', col: '#ffd23f', grid: [
    ['industry', 'engineering', 'architect', 'quickhands', 'shapes'],
    ['sewing', 'kilnwork', 'quarryman', 'prospector', 'enchanter'],
    ['toolsmith', 'toolcare', 'digger', 'tunneler', 'wandwright'],
    ['mechanic', 'assembly', 'demolition', 'recycler', 'overclock'],
    ['builder', 'bridgewright', 'masonry', 'arcane', 'runeLore']] },
  nature: { name: 'Nature & Farming', icon: 'wheat', col: '#7bdc69', grid: [
    ['lumberjack', 'bounty', 'tamer', 'seedsaver', 'harvester'],
    ['rancher', 'agriculture', 'biomeBonus', 'astro', 'stormwalker'],
    ['nightCrop', 'sweet', 'starseeker', 'florist', 'animalFriend'],
    ['abundance', 'landRes', 'rainDance', 'composting', 'greenThumb'],
    ['hearty', 'cook', 'fertile', 'beekeeper', 'fairyFriend']] },
  trade: { name: 'Trade & Treasure', icon: 'coin', col: '#4fb0ea', grid: [
    ['trade', 'merchant', 'bookworm', 'sense', 'treasureMap'],
    ['banker', 'collector', 'swiftTravel', 'caravan', 'bargainer'],
    ['host', 'landlord', 'regular', 'wholesale', 'tycoon'],
    ['jackpot', 'orbMine', 'courier', 'goldTouch', 'investor'],
    ['brewer', 'affinity', 'delver', 'antiquarian', 'luckyCharm']] },
  combat: { name: 'Combat & Magic', icon: 'sword_iron', col: '#ff5b6e', grid: [
    ['critical', 'thorns', 'nighthunter', 'quiver', 'scavenger'],
    ['quickdraw', 'archer', 'dodge', 'warding', 'voidResist'],
    ['sharpshooter', 'arcanePower', 'longReach', 'manaFlow', 'wandMulti'],
    ['guardian', 'sentryRate', 'secondchance', 'challenger', 'berserker'],
    ['bossBane', 'lifesteal', 'tracker', 'splitBolt', 'blastRadius']] },
};
const SKILL_AT = {}; for (const [c, C] of Object.entries(SKILL_TREE)) C.grid.forEach((row, y) => row.forEach((k, x) => { if (k) SKILL_AT[k] = { c, x, y }; }));
const skillCat = k => SKILL_AT[k] && SKILL_AT[k].c;
// a skill can be learned if it starts its branch, or touches a learned skill in the same branch
function skillAvail(k) {
  const p = SKILL_AT[k]; if (!p) return false;
  if (p.y === 0 && p.x === 0) return !!G.skills.origin;
  const g = SKILL_TREE[p.c].grid; return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const o = g[p.y + dy] && g[p.y + dy][p.x + dx]; return o && G.skills[o]; });
}
function learn(k) {
  if (!G.sp || G.skills[k] || !skillAvail(k)) { Snd.err(); return; }
  G.sp--; G.skills[k] = 1; fxDirty(); recalcSlots();
  if (SKILLS[k].fx.energy) G.energy += SKILLS[k].fx.energy;
  if (SKILLS[k].fx.hp) G.hp += SKILLS[k].fx.hp;
  Snd.level(); notify(`Learned ${SKILLS[k].name}`, SKILLS[k].icon); save(); renderUI();
}
function sell(id, n) {
  const k = n === 'all' ? bagCount(id) : Math.min(1, bagCount(id)); if (!k) return; // the Market only buys what's in your bag, never what you've stored
  const keep = SET.useStore; SET.useStore = false; take(id, k); SET.useStore = keep; const c = gainCoins(sellPrice(id) * k); G.stats.sold += k; feedAdd('coin', c); Snd.sell(); save(); renderUI();
}
function shopBuy(id, n) {
  const s = SHOP.find(s => s.id === id); if (G.coins < s.price * n) { Snd.err(); return; }
  if (addItem(id, n) === n) { toast('Your bag is full.'); Snd.err(); return; }
  G.coins -= s.price * n; feedAdd(id, n); Snd.pick(3); save(); renderUI();
}
let wardF = 0, wardT = 0;
function wardPreview(force) {
  const c = document.getElementById('wardCv'); if (!c) return;
  if (!force && (wardT += 1 / 60) < .12) return; wardT = 0; wardF = (wardF + 1) % 8;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 168, 252);
  const w = G.ward; x.drawImage(Chars.get(w.skin, 'front', wardF < 4 ? 0 : wardF - 4, w.hat, w.face, w.shirt, w.back), 0, 30, 168, 216);
}

$('wBody').addEventListener('pointerdown', () => { ui.held = true; });
addEventListener('pointerup', () => { ui.held = false; });
function winClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  Snd.init(); const d = b.dataset;
  if (d.popclose) { closePop(); return; }
  if (d.tslot) {
    const i = +d.tslot, items = [...new Set(G.inv.map(s => s.id))].filter(id => ITEMS[id].food || ITEMS[id].use);
    const row = (v, desc) => `<button class="rcard card${G.bar[i] === v ? ' on' : ''}" data-tpick="${i}|${v}">${img(toolIcon(v), 'big')}<div class="ci"><b>${toolName(v)}</b><p class="sub">${desc}${G.bar.includes(v) && G.bar[i] !== v ? ` &middot; now in slot ${HOTKEYS[G.bar.indexOf(v)]}` : ''}</p></div></button>`;
    openPop(`Hotbar slot ${HOTKEYS[i]}`, `<h3 class="mini-h">Tools</h3><div class="list">${ownedTools().map(t => row(t, t === 'pick' ? `Mines rocks and trees (${dmg()} damage)` : t === 'sword' ? `Fights up close (${weaponDmg()} damage)` : t === 'bow' ? `Shoots arrows from afar (${BOWS[G.bow].dmg + fx('bowDmg')} damage)` : t === 'shovel' ? 'Digs bare ground for buried finds' : t === 'drill' ? 'Moves buildings, trees and rocks, and drills out landfill' : WANDS[t.slice(5)].desc)).join('')}</div>
      <h3 class="mini-h">Food, potions and scrolls</h3><div class="list">${items.map(id => row(id, `You have ${count(id)}${ITEMS[id].food ? ` &middot; +${ITEMS[id].food} energy` : ''}`)).join('') || '<p class="sub">Nothing to eat or use in your bag right now.</p>'}</div>
      <button class="rcard card" data-tpick="${i}|">${img('lock', 'big')}<div class="ci"><b>Empty slot</b><p class="sub">Your hands are free</p></div></button>`, 'tools'); return;
  }
  if (d.tpick !== undefined) { const [i, t] = d.tpick.split('|'); setSlot(+i, t || null); return; }
  if (d.tsub) { ui.tsub = d.tsub; Snd.click(); renderUI(); return; }
  if (d.how) { const [ty, id] = d.how.split(':'); showHow(ty, id); return; }
  if (d.bpin) { togglePin(d.bpin); return; }
  if (d.qty) { openQty(d.qty); return; }
  if (d.qd) { pop.n += +d.qd; updQty(); Snd.click(); return; }
  if (d.qs) { pop.n = +d.qs; updQty(); Snd.click(); return; }
  if (d.qgo) { const rid = pop.rid; closePop(); enqueue(ui.arg, rid, pop.n); return; }
  if (d.tracks) { showTracks(); return; }
  if (d.rebind) { rebinding = d.rebind; Snd.click(); renderUI(); return; }
  if (d.keyreset) { SET.keys = Object.assign({}, KEY_DEFAULTS); saveSettings(); Snd.click(); renderUI(); return; }
  if (d.tab) { ui.tab = d.tab; ui.sel = null; Snd.click(); renderUI(); return; }
  if (d.pick) { ui.sel = +d.pick; Snd.click(); renderUI(); return; }
  if (d.exportnow) { openExport(slot); return; }
  if (d.padlayout) { SET.padLayout = d.padlayout; saveSettings(); padHud.sig = ''; Snd.click(); renderUI(); return; }
  if (d.set) { if (d.set === 'muted') SET.muted = !SET.muted; else SET[d.set] = !SET[d.set]; saveSettings(); muteIcon(); Snd.click(); renderUI(); return; }
  if (d.freq) { SET.freq = d.freq; saveSettings(); if (Music.state === 'gap') Music.gap = Math.min(Music.gap, Music.gapLen()); Snd.click(); renderUI(); return; }
  if (d.skip) { Music.skip(); Snd.click(); return; }
  if (d.track) { SET.off[d.track] = !SET.off[d.track]; saveSettings(); if (SET.off[d.track] && Music.cur && Music.cur.id === d.track) Music.skip(); Snd.click(); renderUI(); showTracks(); return; }
  if (d.savenow) { save(); notify('Game saved', 'check'); return; }
  if (d.title) { save(); location.reload(); return; }
  if (b.id === 'wClose') { closeUI(); return; }
  if (d.cat) { ui.cat = d.cat; Snd.click(); renderUI(); return; }
  if (d.bgroup) { const v = bview(); v.g = d.bgroup; v.q = ''; Snd.click(); renderUI(); return; }
  if (d.bfilt) { const v = bview(); v[d.bfilt] = !v[d.bfilt]; Snd.click(); renderUI(); return; }
  if (d.mtab) { ui.mtab = d.mtab; Snd.click(); renderUI(); return; }
  if (d.build) { buildMode = d.build; closeUI(); updateBuildBar(); return; }
  if (d.craft) { enqueue(ui.arg, d.craft, +(d.x || 1)); return; }
  if (d.demolish) { demolish(ui.arg); return; }
  if (d.skill) return; // skills are learned by holding (see skillHold)
  if (d.learn) { learn(d.learn); return; }
  if (d.claim) { claimQuest(d.claim); return; }
  if (d.give) { npcGive(d.give); return; }
  if (d.bounty) { deliverBounty(+d.bounty); return; }
  if (d.offer) { shrineOffer(+d.offer); return; }
  if (d.shf) { ui.shf = d.shf; Snd.click(); renderUI(); return; }
  if (d.buyland) { buyLand(+d.buyland); if (ui.tab === 'buy') closeUI(); else { ui.sel = null; renderUI(); } return; }
  if (d.bagsort) { bagSort(); return; }
  if (d.pin) { pinHot(d.pin); return; }
  if (d.use) { if (useItem(d.use)) renderUI(); return; }
  if (d.orb) { useOrb(d.oid, d.orb); if (!count(d.oid)) ui.sel = null; renderUI(); return; }
  if (d.pour) { pourOrbs(d.pour, d.n === 'all' ? 'all' : +d.n); renderUI(); return; }
  if (d.altar) { altarTake(+d.altar); return; }
  if (d.witchgive) { witchGive(); return; }
  if (d.witchbuy) { witchBuy(+d.witchbuy); return; }
  if (d.enter) { enterDungeon(ui.arg); return; }
  if (d.drop) { dropItem(ui.sel, d.drop === 'all' ? count(ui.sel) : +d.drop); return; }
  if (d.touchctl) { SET.touchCtl = d.touchctl; saveSettings(); Snd.click(); renderUI(); return; }
  if (d.qsort) { SET.qsort = d.qsort; saveSettings(); Snd.click(); renderUI(); $('wBody').scrollTop = 0; return; }
  if (d.mapz) { mapZoomBy(+d.mapz); return; }
  if (d.stup) { upgradeStation(ui.arg); renderUI(); return; }
  if (d.movein) { moveIn(ui.arg, d.movein); renderUI(); return; }
  if (d.moveout) { moveOut(ui.arg); renderUI(); return; }
  if (d.hcollect) { collectHome(ui.arg); renderUI(); return; }
  if (d.hwhistle) { whistleHome(d.hwhistle); return; }
  if (d.hwhistleall) { whistleAll(); return; }
  if (d.hupgrade) { upgradeHome(ui.arg); renderUI(); return; }
  if (d.chat) { const D = ui.dlg && ui.dlg.id === d.chat ? ui.dlg : (ui.dlg = { id: d.chat, step: 'chat', n: -1 }); if (D.step !== 'chat') { D.step = 'chat'; D.n = Math.random() * 20 | 0; } else D.n++; Snd.talk(); renderUI(); return; }
  if (d.dlgnext) { ui.dlg = null; Snd.click(); renderUI(); return; }
  if (d.help) { ui.helpSec = d.help; Snd.click(); renderUI(); $('wBody').scrollTop = 0; return; }
  if (d.stget) { storeTake(ui.arg, d.stget); save(); renderUI(); return; }
  if (d.stput) { if (storePut(ui.arg, d.stput)) Snd.pop(); save(); renderUI(); return; }
  if (d.stall) { storeAll(ui.arg); save(); renderUI(); return; }
  if (d.way !== undefined) { const s = G.structs[+d.way]; if (s && s.k === 'waystone') travelTo(s); return; }
  if (d.collect) { collectRod(ui.arg); return; }
  if (d.summon) { summonBoss(ui.arg); return; }
  if (d.item) { ui.sel = d.item; Snd.click(); renderUI(); return; }
  if (d.eat) { if (eat(d.eat)) renderUI(); return; }
  if (d.plant) { plant(ui.arg, d.plant); closeUI(); return; }
  if (d.plantall) { const n = plantAll(d.plantall); notify(`Planted ${n} ${CROPS[d.plantall].name}`, CROPS[d.plantall].seed); closeUI(); return; }
  if (d.sell) { sell(d.sell, d.n); return; }
  if (d.shop) { shopBuy(d.shop, +d.n); return; }
  if (d.skin !== undefined) { if (!G.ward.skins.includes(d.skin)) { showHow('skin', d.skin); return; } G.ward.skin = d.skin; Snd.click(); save(); renderUI(); return; }
  if (d.acc !== undefined) {
    if (d.acc && !G.ward.items.includes(d.acc)) { showHow(d.slot, d.acc); return; }
    G.ward[d.slot] = d.acc || null; Snd.click(); save(); renderUI(); return;
  }
}
$('win').addEventListener('click', winClick);
$('pop').addEventListener('click', winClick);
$('popVeil').addEventListener('click', closePop);
$('pop').addEventListener('input', e => { if (e.target.dataset.qr) { pop.n = +e.target.value; updQty(); } });
$('drop').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) { Snd.init(); openMenu(b.dataset.open); } });
addEventListener('pointerdown', e => { if (!$('drop').hidden && !e.target.closest('#drop, [data-menu="menu"]')) closeDrop(); });
$('pins').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; Snd.init();
  if (b.dataset.unpin) { togglePin(b.dataset.unpin); return; }
  const [t, k] = b.dataset.pinuse.split(':');
  if (t === 's') { if (ui.mode) closeUI(); buildMode = k; updateBuildBar(); Snd.click(); }
  else toast('Craft it at the right station. The pin shows what you still need.');
});
document.querySelectorAll('[data-menu]').forEach(b => b.addEventListener('click', () => { Snd.init(); toggleMenu(b.dataset.menu); }));
$('hotbar').addEventListener('click', e => { const b = e.target.closest('[data-hot]'); if (b) { Snd.init(); useHot(+b.dataset.hot); } });
function muteIcon() { }
function updateBuildBar() { $('buildbar').hidden = !buildMode; if (buildMode) $('bName').textContent = STRUCTS[buildMode].name; }
$('bCancel').addEventListener('click', () => { buildMode = null; updateBuildBar(); });

function uiTick(dt) {
  hud(dt);
  if (ui.dirty && ui.mode && !ui.held && nowS() - ui.lastRender > .15) renderUI();
  if (ui.mode === 'station' && (ui.tab === 'craft' || ui.tab === 'fuser') && ui.arg.q.length) { const bar = document.querySelector('.qi2 i'); if (bar) bar.style.width = Math.round(ui.arg.t / RECIPES[ui.arg.q[0]].t * 100) + '%'; }
  if (ui.mode === 'station' && ui.tab === 'plot' && ui.arg.crop) { const bar = document.querySelector('.pbar i'); if (bar) bar.style.width = Math.floor(ui.arg.crop.g * 100) + '%'; }
  if (ui.mode === 'menu' && ui.tab === 'wardrobe') wardPreview(false);
  if (ui.mode === 'station' && ui.tab === 'rod') { const bar = $('rodBar'); if (bar) bar.style.width = Math.min(100, Math.round((ui.arg.rt || 0) / rodRate(ui.arg) * 100)) + '%'; }
}

// live volume sliders (no re-render while dragging)
const ZOOM_NAMES = ['Far out', 'Wide', 'Normal', 'Close', 'Closer', 'Very close'];
$('win').addEventListener('input', e => {
  if (e.target.dataset.uisize) { SET.uiSize = +e.target.value; $('v_uisize').textContent = Math.round(SET.uiSize * 100) + '%'; saveSettings(); applyUiScale(); return; }
  if (e.target.dataset.zoom) { SET.zoom = +e.target.value; $('v_zoom').textContent = ZOOM_NAMES[SET.zoom + 2]; saveSettings(); resize(); return; }
  const k = e.target.dataset.vol; if (!k) return;
  SET[k] = e.target.value / 100; $('v_' + k).textContent = e.target.value + '%'; saveSettings();
});

// pixel minimap for the Lands tab: 4px per tile
const MINI_GROUND = { grass: ['#5fc955', '#52b84a'], sand: ['#f3d68e', '#e9c779'], snow: ['#eef5ff', '#dbe8f6'], gloom: ['#4a3d66', '#3d3257'], ash: ['#5e5052', '#4f4244'], voidg: ['#2a2040', '#221a36'], jung: ['#2a7a36', '#226a2e'], moon: ['#9aa0b3', '#8a90a3'], candy: ['#ffc2dc', '#ffb0d0'] };
function drawMinimap() {
  const c = document.getElementById('miniCv'); if (!c) return;
  const P = 4, x = c.getContext('2d'); c.width = WT * P; c.height = HT * P;
  x.fillStyle = '#2f8ccc'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#4fb0ea'; for (let ty = 0; ty < HT; ty++) for (let tx = 0; tx < WT; tx++) { const h = hash(tx, ty); if (h % 11 === 0) x.fillRect(tx * P + (h >> 4) % 3, ty * P + 1, 2, 1); }
  G.lands.forEach((l, i) => { const sea = BIOMES[l.b].sea; if (!sea) return; x.fillStyle = sea === 'space' ? '#0e1233' : '#1d1236'; x.fillRect((i % GW) * LS * P, (i / GW | 0) * LS * P, LS * P, LS * P); x.fillStyle = sea === 'space' ? '#8a93c8' : '#7a4ab0'; for (let n = 0; n < 6; n++) { const h = hash(i, n); x.fillRect((i % GW) * LS * P + h % (LS * P), (i / GW | 0) * LS * P + (h >> 6) % (LS * P), 1, 1); } });
  for (let ty = 0; ty < HT; ty++) for (let tx = 0; tx < WT; tx++) {
    if (!owned(tx, ty)) { const o = occAt(tx, ty); if (o > 0 && G.structs[o - 1].k === 'bridge') { x.fillStyle = '#a0673a'; x.fillRect(tx * P, ty * P, P, P); } continue; }
    x.fillStyle = MINI_GROUND[BIOMES[landOfTile(tx, ty).b].ground][hash(tx, ty) % 2]; x.fillRect(tx * P, ty * P, P, P);
    if (!owned(tx, ty + 1)) { x.fillStyle = '#7a4a28'; x.fillRect(tx * P, (ty + 1) * P, P, 2); }
  }
  for (const k in G.res) { x.fillStyle = CHIP[G.res[k].t] || '#fff'; x.fillRect((k % WT) * P + 1, (k / WT | 0) * P + 1, 2, 2); }
  if (fx('treasureMap')) for (const s of G.structs) if (s.k === 'chest' && !s.opened) { x.fillStyle = '#14101a'; x.fillRect(s.tx * P - 2, s.ty * P - 2, 8, 8); x.fillStyle = '#ffd23f'; x.fillRect(s.tx * P - 1, s.ty * P - 1, 6, 6); }
  if (G.lost) { const lx = G.lost.x / T * P, ly = G.lost.y / T * P; x.fillStyle = '#14101a'; x.fillRect(lx - 4, ly - 4, 8, 8); x.fillStyle = '#ffd23f'; x.fillRect(lx - 3, ly - 3, 6, 6); }
  if (fx('tracker')) for (const f of foes) { x.fillStyle = '#14101a'; x.fillRect(f.x / T * P - 3, f.y / T * P - 3, 6, 6); x.fillStyle = '#e8455a'; x.fillRect(f.x / T * P - 2, f.y / T * P - 2, 4, 4); }
  for (const s of G.structs) { if (s.k === 'bridge') continue; const { w, h } = sz(s.k); x.fillStyle = s.k === 'plot' ? '#8a5a3c' : s.k === 'chest' ? '#ffd23f' : '#5b34c4'; x.fillRect(s.tx * P, s.ty * P, w * P, h * P); }
  G.lands.forEach((l, i) => {
    const lx = (i % GW) * LS * P, ly = (i / GW | 0) * LS * P, S = LS * P;
    if (!l.o && !landBuyable(i)) { x.fillStyle = 'rgba(18,11,24,.45)'; x.fillRect(lx, ly, S, S); }
    if (landBuyable(i)) { x.fillStyle = 'rgba(255,255,255,.7)'; for (let p = 2; p < S - 2; p += 6) { x.fillRect(lx + p, ly + 2, 3, 1); x.fillRect(lx + p, ly + S - 3, 3, 1); x.fillRect(lx + 2, ly + p, 1, 3); x.fillRect(lx + S - 3, ly + p, 1, 3); } }
  });
  // travellers: a yellow "!" when they have a request for you, a small dot otherwise
  for (const id in G.npcs) {
    const n = G.npcs[id]; if (!n.here) continue; const nx = Math.round(n.x / T * P), ny = Math.round(n.y / T * P);
    if (npcQuest(id)) { x.fillStyle = '#100c16'; x.fillRect(nx - 4, ny - 13, 9, 13); x.fillStyle = '#ffd23f'; x.fillRect(nx - 3, ny - 12, 7, 11); x.fillStyle = '#100c16'; x.fillRect(nx - 1, ny - 11, 3, 5); x.fillRect(nx - 1, ny - 5, 3, 2); }
    else { x.fillStyle = '#100c16'; x.fillRect(nx - 3, ny - 3, 6, 6); x.fillStyle = '#e8d9ff'; x.fillRect(nx - 2, ny - 2, 4, 4); }
  }
  const px = Math.round(G.p.x / T * P), py = Math.round(G.p.y / T * P);
  x.fillStyle = '#100c16'; x.fillRect(px - 3, py - 6, 6, 7); x.fillStyle = '#ffffff'; x.fillRect(px - 2, py - 5, 4, 5); x.fillStyle = '#bfe2f4'; x.fillRect(px - 2, py - 2, 1, 2);
}

// ---------------- tooltips: hover (or tap) an item or building to see what it is and how to get it ----------------
function tipHTML(key) {
  const [kind, id] = key.split(':');
  if (kind === 'g') return typeof gearTip === 'function' ? gearTip(id) : '';
  if (kind === 'k') {
    const sk = SKILLS[id]; if (!sk) return '';
    const own = G.skills[id], av = !own && skillAvail(id), cat = skillCat(id);
    return `<b>${img(sk.icon)}${esc(sk.name)}</b>${cat ? `<p style="color:${SKILL_TREE[cat].col}">${SKILL_TREE[cat].name}</p>` : ''}<p>${esc(sk.desc)}</p>${own ? '<p class="ok">Learned</p>' : av ? (G.sp ? `<p class="ok">${isTouch ? 'Press and hold' : 'Hold click'} to learn (1 point)</p>` : '<p class="bad">You need a skill point. Level up to get one.</p>') : '<p class="sub">Learn a skill next to this one first.</p>'}`;
  }
  if (kind === 'i') {
    const it = ITEMS[id]; if (!it) return '';
    if (G && !itemAvail(id)) return `<b>${img('lock')}???</b><p>You can't get this yet.</p><p class="ok">${esc(lockReason(id))}</p>`;
    const how = howToGet(id);
    return `<b>${img(id)}${esc(it.name)}</b><p>${esc(it.desc)}</p>${it.use ? `<p class="ok">${it.use === 'book' ? 'Never runs out' : 'Use it from your Bag or hotbar'}</p>` : ''}${it.food ? `<p class="ok">${foodLine(id)}</p>` : ''}<p class="sub">You have ${count(id)}${useStore() && storedOf(id) ? ` (${storedOf(id)} in storage)` : ''} &middot; sells for ${sellPrice(id)}</p>${how.length ? `<h4>How to get</h4><ul>${how.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
  }
  if (kind === 's') {
    const d = STRUCTS[id]; if (!d) return '';
    return `<b>${esc(d.name)}</b><p>${esc(d.desc)}</p><p class="sub">Size ${d.w}x${d.h}${d.skill ? ` &middot; needs the ${SKILLS[d.skill].name} skill` : ''}</p><h4>Materials</h4><ul>${Object.entries(costOf(id)).map(([i, n]) => `<li>${n} ${ITEMS[i].name}: ${esc(howToGet(i)[0] || '')}</li>`).join('')}</ul>`;
  }
  return '';
}
const tipEl = $('tip'); let tipFor = null, tipTimer = 0;
function showTip(el, x, y) {
  if (skHold) return; // no tooltip while you're holding a skill
  const html = tipHTML(el.dataset.tip); if (!html) return;
  if (tipFor !== el) { tipEl.innerHTML = html; tipFor = el; }
  tipEl.hidden = false;
  const r = tipEl.getBoundingClientRect(), px = Math.min(x + 16, innerWidth - r.width - 8), py = y + 18 + r.height > innerHeight ? y - r.height - 12 : y + 18;
  tipEl.style.left = Math.max(8, px) / UIZ + 'px'; tipEl.style.top = Math.max(8, py) / UIZ + 'px'; // the tooltip is drawn at the UI scale
}
function hideTip() { tipEl.hidden = true; tipFor = null; }
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest && e.target.closest('[data-tip]');
  if (el) showTip(el, e.clientX, e.clientY); else if (tipFor) hideTip();
});
$('win').addEventListener('click', e => {
  const el = e.target.closest('[data-tip]'); if (!el || !isTouch || e.target.closest('button[data-item]') && false) return;
  const r = el.getBoundingClientRect(); showTip(el, r.left, r.bottom); clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 3500);
}, true);

// ---------------- learning a skill: press and hold on it ----------------
const SKILL_HOLD = 1.5; // seconds
let skHold = null; // { el, k, t, raf, pad, tick }
function skillHoldStart(el, pad) {
  const k = el.dataset.skill;
  if (!G.sp || G.skills[k] || !skillAvail(k)) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); Snd.err(); return; }
  skillHoldStop();
  const ring = document.createElement('i'); ring.className = 'skring'; el.appendChild(ring);
  el.classList.add('holding'); hideTip();
  skHold = { el, k, t: 0, last: performance.now(), pad, tick: 0, ring };
  skHold.raf = requestAnimationFrame(skillHoldTick);
}
function skillHoldTick(now) {
  const h = skHold; if (!h) return;
  const dt = Math.min(.05, (now - h.last) / 1000); h.last = now;
  // a controller's A button: keep going only while it's held
  if (h.pad && !(navigator.getGamepads ? [...navigator.getGamepads()] : []).some(g => g && g.buttons[0] && g.buttons[0].pressed)) { skillHoldStop(); return; }
  if (!h.el.isConnected) { skillHoldStop(); return; }
  h.t += dt; const p = Math.min(1, h.t / SKILL_HOLD);
  h.el.style.setProperty('--hp', p.toFixed(3));
  if ((h.tick -= dt) <= 0) { h.tick = .16 - p * .08; try { Snd.pick(Math.round(p * 11)); } catch (e) { } }
  if (Math.random() < p * .6) skSpark(h.el, p);
  if (p >= 1) { const { el, k } = h; skHold = null; skillBurst(el); learn(k); return; }
  h.raf = requestAnimationFrame(skillHoldTick);
}
function skillHoldStop() {
  const h = skHold; if (!h) return; skHold = null; cancelAnimationFrame(h.raf);
  h.el.classList.remove('holding'); h.el.style.removeProperty('--hp'); h.ring.remove();
}
// little sparks that rise off the skill while you hold, then a burst when it's learned (drawn on the page so they outlive the redraw)
function skSpark(el, p) {
  const r = el.getBoundingClientRect(), s = document.createElement('i'); s.className = 'skspark';
  s.style.cssText = `left:${r.left + Math.random() * r.width}px;top:${r.top + r.height * (.4 + Math.random() * .5)}px;--c:${getComputedStyle(el).getPropertyValue('--cat') || '#ffd23f'};--s:${(2 + p * 3).toFixed(1)}px`;
  document.body.appendChild(s); setTimeout(() => s.remove(), 700);
}
function skillBurst(el) {
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, col = getComputedStyle(el).getPropertyValue('--cat') || '#ffd23f';
  const b = document.createElement('div'); b.className = 'skburst'; b.style.cssText = `left:${cx}px;top:${cy}px;--c:${col}`;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, d = 40 + Math.random() * 40; b.insertAdjacentHTML('beforeend', `<i style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d)}px"></i>`); }
  b.insertAdjacentHTML('beforeend', `<img src="${Art.urls[SKILLS[el.dataset.skill].icon] || Art.urls['s_' + SKILLS[el.dataset.skill].icon] || ''}" alt="">`);
  document.body.appendChild(b); setTimeout(() => b.remove(), 900);
}
$('win').addEventListener('pointerdown', e => {
  const el = e.target.closest('.node[data-skill]'); if (!el || e.button > 0) return;
  e.preventDefault(); skillHoldStart(el, e.pointerId === 7077 && !e.clientX && !e.clientY);
});
addEventListener('pointerup', () => { if (skHold && !skHold.pad) skillHoldStop(); });
addEventListener('pointercancel', () => skillHoldStop());
$('win').addEventListener('pointerout', e => { if (skHold && !skHold.pad && e.target.closest && e.target.closest('.node') === skHold.el && !skHold.el.contains(e.relatedTarget)) skillHoldStop(); });
$('win').addEventListener('contextmenu', e => { if (e.target.closest('.node[data-skill]')) e.preventDefault(); });
// keyboard: hold Enter or Space on a highlighted skill
addEventListener('keydown', e => {
  if (e.repeat || !(e.key === 'Enter' || e.key === ' ')) return;
  const el = document.activeElement && document.activeElement.closest && document.activeElement.closest('.node[data-skill]');
  if (el) { e.preventDefault(); skillHoldStart(el, false); skHold && (skHold.key = e.key); }
});
addEventListener('keyup', e => { if (skHold && skHold.key === e.key) skillHoldStop(); });

// ---------------- skill icons: every skill gets its own badge (a picture plus a little sign for what it does) ----------------
const SK_ICON = {
  // crafting & building
  industry: ['s_forge', 'key'], toolsmith: ['s_anvil', 'key'], engineering: ['s_rodIron', 'key'], sewing: ['s_sewing', 'key'], kilnwork: ['s_kiln', 'star'],
  quickhands: ['s_bench', 'x2'], prospector: ['ironOre', 'plus'], quarryman: ['stone', 'plus'], shapes: ['shape_cube', 'key'], architect: ['hammer', 'down'],
  toolcare: ['pick_gold', 'bolt'], builder: ['s_bridge', 'down'], bridgewright: ['plank', 'down'], enchanter: ['s_enchanter', 'key'], arcane: ['glimmerOre', 'down'],
  runeLore: ['runeOre', 'x2'], digger: ['shovel_iron', 'plus'], tunneler: ['shovel_gold', 'bolt'], mechanic: ['s_rodStone', 'fast'], masonry: ['brick', 'down'],
  overclock: ['s_furnace', 'fast'], assembly: ['gear', 'up'], recycler: ['s_recycler', 'key'], demolition: ['bomb', 'up'], wandwright: ['s_wandAltar', 'down'],
  // nature & farming
  lumberjack: ['wood', 'plus'], bounty: ['s_tree', 'clock'], abundance: ['tree_i', 'up'], agriculture: ['s_windmill', 'key'], seedsaver: ['seedWheat', 'free'],
  harvester: ['pumpkin', 'plus'], fertile: ['seedPumpkin', 'plus'], rancher: ['milk', 'x2'], tamer: ['wool', 'up'], hearty: ['bread', 'bolt'],
  cook: ['pumpkinSoup', 'heart'], starseeker: ['stardust', 'x2'], stormwalker: ['a_storm', 'clock'], landRes: ['map', 'up'], biomeBonus: ['vine', 'plus'],
  nightCrop: ['seedPod', 'moon'], sweet: ['lollipop', 'heart'], astro: ['moonstone', 'fast'], florist: ['flower', 'plus'], beekeeper: ['s_beehive', 'fast'],
  greenThumb: ['wheat', 'fast'], composting: ['s_compost', 'key'], rainDance: ['s_rainTotem', 'key'], animalFriend: ['egg', 'clock'], fairyFriend: ['s_fairyRing', 'up'],
  // trade & treasure
  trade: ['coin', 'up'], merchant: ['s_market', 'down'], jackpot: ['trophy', 'coin'], collector: ['chest_i', 'up'], sense: ['a_compass', 'x2'],
  banker: ['s_notice', 'coin'], bookworm: ['bkForest', 'fast'], brewer: ['potHeal', 'clock'], affinity: ['bones', 'orb'], delver: ['dungeon_i', 'orb'],
  swiftTravel: ['s_waystone', 'free'], treasureMap: ['map', 'eye'], orbMine: ['pick_basic', 'orb'], host: ['s_tent', 'fast'], landlord: ['s_house', 'up'],
  regular: ['s_shop', 'down'], wholesale: ['s_crate', 'up'], caravan: ['quest', 'clock'], bargainer: ['wallet', 'down'], antiquarian: ['s_picnic', 'x2'],
  investor: ['s_bank', 'key'], goldTouch: ['a_coin', 'plus'], courier: ['s_orderBoard', 'key'], tycoon: ['goldBar', 'coin'], luckyCharm: ['clover', 'plus'],
  // combat & magic
  secondchance: ['heartHalf', 'shield'], sharpshooter: ['wand_spark', 'fast'], scavenger: ['bones', 'plus'], critical: ['sword_iron', 'x2'], thorns: ['a_shield', 'up'],
  guardian: ['s_sentry', 'key'], dodge: ['wings', 'shield'], lifesteal: ['heart', 'plus'], warding: ['s_ward', 'key'], nighthunter: ['sword_shade', 'moon'],
  tracker: ['goo', 'eye'], voidResist: ['voidShard', 'shield'], wandMulti: ['wand_star', 'x2'], sentryRate: ['sentry_i', 'fast'], bossBane: ['sword_rift', 'up'],
  quickdraw: ['sword_gold', 'fast'], archer: ['bow_wood', 'up'], quiver: ['arrow', 'free'], arcanePower: ['wand_ember', 'up'], longReach: ['wand_frost', 'eye'],
  splitBolt: ['wand_thorn', 'x2'], blastRadius: ['a_blast', 'up'], manaFlow: ['wand_void', 'clock'], berserker: ['sword_void', 'heart'], challenger: ['s_trial', 'key'],
};
// 5x5 signs, drawn dark on a coin in the category's colour
const SK_SIGN = {
  plus: '..#..|..#..|#####|..#..|..#..', x2: '###..|..#..|###..|#....|###..', up: '..#..|.###.|#####|..#..|..#..', down: '..#..|..#..|#####|.###.|..#..',
  fast: '#.#..|.#.#.|..#.#|.#.#.|#.#..', clock: '.###.|#.#.#|#.###|#...#|.###.', key: '..#..|.###.|#####|.###.|..#..', star: '#.#.#|.###.|#####|.###.|#.#.#',
  bolt: '..##.|.##..|####.|..##.|.##..', heart: '.#.#.|#####|#####|.###.|..#..', coin: '.###.|##...|.###.|...##|.###.', eye: '.....|.###.|##.##|.###.|.....',
  shield: '#####|#####|#####|.###.|..#..', orb: '.###.|#..##|#...#|#...#|.###.', moon: '.###.|##...|##...|##...|.###.', free: '.###.|#..##|#.#.#|##..#|.###.',
};
function skillIconsInit() {
  const spr = Art.spr, find = k => spr[k] || spr['i_' + k] || spr[k.replace(/^s_/, '')];
  const SZ = 22, BOX = 17;
  for (const [k, [base, sign]] of Object.entries(SK_ICON)) {
    if (!SKILLS[k]) continue;
    const src = find(base); if (!src) continue;
    const c = document.createElement('canvas'); c.width = c.height = SZ; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const sc = Math.min(1, BOX / src.width, BOX / src.height), w = Math.round(src.width * sc), h = Math.round(src.height * sc);
    x.drawImage(src, Math.round((BOX - w) / 2), Math.round((BOX - h) / 2) + 1, w, h);
    // the sign: a 9x9 coin with a dark outline, bottom right
    const cat = skillCat(k), col = cat ? SKILL_TREE[cat].col : '#ffd23f', ox = SZ - 10, oy = SZ - 10;
    const disc = (r, fill) => { x.fillStyle = fill; for (let yy = 0; yy < 10; yy++) for (let xx = 0; xx < 10; xx++) if (Math.hypot(xx - 4.5, yy - 4.5) <= r) x.fillRect(ox + xx, oy + yy, 1, 1); };
    disc(5.1, '#120b18'); disc(4.1, col);
    SK_SIGN[sign].split('|').forEach((row, yy) => [...row].forEach((ch, xx) => { if (ch === '#') { x.fillStyle = '#1a1226'; x.fillRect(ox + 2 + xx + .5 | 0, oy + 2 + yy + .5 | 0, 1, 1); } }));
    const key = 'sk_' + k; spr[key] = c; Art.urls[key] = c.toDataURL(); SKILLS[k].icon = key;
  }
}

// typing in the Build search only redraws the list, so the box keeps focus
$('win').addEventListener('input', e => {
  if (e.target.id === 'bSearch') { bview().q = e.target.value; $('bList').innerHTML = buildListHTML(); document.querySelectorAll('.bgroups .tab').forEach(b => b.classList.toggle('on', !bview().q && b.dataset.bgroup === bview().g)); }
});
$('win').addEventListener('change', e => { if (e.target.id === 'bSort') { bview().sort = e.target.value; $('bList').innerHTML = buildListHTML(); } });
