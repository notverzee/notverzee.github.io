// Twechon's Forager — Sandbox mode: every land owned and ready, endless coins, items and energy,
// a cheat console, and a separate box of summon buttons.

let slotMode = 'survival'; // which set of save slots the title screen is showing
const SBX_KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => 'twechon-forager-sandbox-' + n);
const keyOf = i => (slotMode === 'sandbox' ? SBX_KEYS : SLOT_KEYS)[i];
const SBX = () => !!(G && G.mode === 'sandbox');

// a fresh sandbox world: all 81 lands bought, the water gaps filled in, and every land stocked with resources
function setupSandbox() {
  G.mode = 'sandbox';
  G.lands.forEach(l => { l.o = 1; });
  G.bought = G.lands.length;
  for (let ty = 0; ty < HT; ty++) for (let tx = 0; tx < WT; tx++) if (isGap(tx, ty)) G.fill[ty * WT + tx] = 1;
  G.lands.forEach((l, i) => { const lx = i % GW, ly = i / GW | 0; for (let n = 0; n < 10; n++) spawnRes(lx, ly, true); });
  sandboxExtras();
  G.coins = 999999999; G.energy = maxEnergy(); G.sbx = { god: 0 }; G.bagLvl = BAGS.length; recalcSlots();
  rebuildOcc();
}
// every land gets what buying it would have placed: puzzles, chests, dungeons, the Witch's hut and so on
function sandboxExtras() {
  bannerQuietUntil = performance.now() + 6000;
  G.lands.forEach((l, i) => { try { landExtras(i); } catch (e) { } });
  try { sandboxShops(); } catch (e) { }
  G.sbxExtras = 1; rebuildOcc();
}
function sbxTick() {
  if (!SBX()) return;
  if (G.coins < 999999999) G.coins = 999999999;
  G.energy = maxEnergy();
}

// ---------------- the console ----------------
const sbxLog = [];
function drawLog() { const el = $('sbxLog'); el.innerHTML = sbxLog.map(l => `<p class="${l.kind}">${esc(l.msg)}</p>`).join(''); el.scrollTop = el.scrollHeight; }
function sbxSay(msg, kind = '') { sbxLog.push({ msg, kind }); while (sbxLog.length > 80) sbxLog.shift(); drawLog(); }
const near = () => ({ x: G.p.x + rand(-50, 50), y: G.p.y + rand(-40, 30) });
const findId = (q, list) => { q = (q || '').toLowerCase(); return list.find(k => k.toLowerCase() === q) || list.find(k => k.toLowerCase().startsWith(q)) || list.find(k => k.toLowerCase().includes(q)); };
const SUMMON = {
  Enemies: () => Object.keys(ENEMIES),
  Bosses: () => Object.keys(BOSSES),
  Animals: () => Object.keys(ANIMALS),
  Bugs: () => ['butterfly', 'wasp', 'beetle'],
  Travellers: () => Object.keys(NPCS),
};
function summon(id, n = 1) {
  if (G.dg) return 'Leave the dungeon first.';
  const here = landIdx(G.p.x / (LS * T) | 0, G.p.y / (LS * T) | 0);
  let made = 0;
  for (let i = 0; i < n; i++) {
    const p = near();
    if (ENEMIES[id]) { const f = makeFoe(id, p.x, p.y, here); f.night = false; made++; }
    else if (BOSSES[id]) { makeFoe(id, G.p.x + 70, G.p.y, here, true); Snd.roar(); made++; break; }
    else if (ANIMALS[id]) { critters.push({ k: id, x: p.x, y: p.y, land: here, dir: 1, wander: 0, ready: 0, born: time, hop: 0 }); made++; }
    else if (['butterfly', 'wasp', 'beetle'].includes(id)) { bugs.push({ k: id, x: p.x, y: p.y, h: id === 'beetle' ? 0 : 12, vx: 0, vy: 0, t: 0, ph: Math.random() * 6, col: ['pink', 'blue', 'gold'][irand(0, 2)], dir: 1, fade: 0, sting: 0 }); made++; }
    else if (NPCS[id]) { if (!G.npcs[id]) arrive(id); const m = G.npcs[id]; if (m) { m.x = G.p.x + 30; m.y = G.p.y; m.tx = m.x; m.ty = m.y; m.here = 1; } made++; break; }
  }
  if (!made) return `Nothing called "${id}".`;
  for (let i = 0; i < 10; i++) puff(G.p.x, G.p.y - 10, '#e07bff', 50, .6, 2);
  return `Summoned ${made > 1 ? made + ' x ' : ''}${id}.`;
}
const CMDS = {
  help: { use: 'help', desc: 'List the commands', run: () => Object.entries(CMDS).map(([k, c]) => `${c.use} - ${c.desc}`).join('\n') },
  give: { use: 'give <item> [amount]', desc: 'Put items in your bag. "give" or "give list" shows every item to pick from, "give all" gives 99 of everything', run: args => {
    if (!args.length || args[0] === 'list') { openItemList(args.slice(1).join(' ')); return `Showing all ${Object.keys(ITEMS).length + GEAR().length} items, gear and artifacts. Tap one to get it.`; }
    if (args[0] === 'all') { let k = 0; for (const id in ITEMS) if (!addItem(id, 99)) k++; recalcSlots(); return `Gave 99 of ${k} items (the bag holds what fits).`; }
    const n = args.length > 1 && /^\d+$/.test(args[args.length - 1]) ? +args.pop() : 99, q = args.join(' ');
    const id = findItem(q);
    if (!id || squash(ITEMS[id].name) !== squash(q)) { const gk = squash(q), g = GEAR().find(x => squash(x.name) === gk) || (!id && GEAR().find(x => squash(x.name).includes(gk))); if (g) { giveGear(g.key); return ''; } }
    if (!id) { openItemList(''); return `No item called "${q}". Pick one from the list.`; }
    const left = addItem(id, n); return `Gave ${n - left} ${ITEMS[id].name}.`; } },
  items: { use: 'items [search]', desc: 'Show every item to pick from', run: args => { openItemList(args.join(' ')); return ''; } },
  clearbag: { use: 'clearbag', desc: 'Empty your bag', run: () => { G.inv.length = 0; return 'Bag emptied.'; } },
  xp: { use: 'xp <amount>', desc: 'Gain experience', run: ([n]) => { addXP(+n || 100); return `+${+n || 100} XP.`; } },
  level: { use: 'level <n>', desc: 'Jump to a level (and get its skill points)', run: ([n]) => { n = Math.max(1, Math.min(200, +n || 10)); while (G.lvl < n) addXP(xpToNext(G.lvl) - G.xp); return `Level ${G.lvl}.`; } },
  skills: { use: 'skills', desc: 'Learn every skill', run: () => { for (const k in SKILLS) G.skills[k] = 1; fxDirty(); recalcSlots(); return 'Every skill learned.'; } },
  unlock: { use: 'unlock', desc: 'Every character, costume, artifact, secret and wand', run: () => {
    for (const id in Chars.SKINS) if (!Chars.SKINS[id].npc && !G.ward.skins.includes(id)) G.ward.skins.push(id);
    for (const id in Chars.ACC) if (!G.ward.items.includes(id)) G.ward.items.push(id);
    for (const id in ARTIFACTS) if (!G.arts.includes(id)) G.arts.push(id);
    for (const id in UNLOCKS) G.unlocks[id] = 1;
    for (const id in WANDS) if (!G.wands.includes(id)) G.wands.push(id);
    fxDirty(); recalcSlots(); return 'Everything unlocked.'; } },
  tool: { use: 'tool <tier>', desc: 'Set your pickaxe (' + Object.keys(TOOLS).join(', ') + ')', run: ([q]) => { const t = findId(q || 'cosmic', Object.keys(TOOLS)); if (!t) return 'No such pickaxe.'; G.tool = t; return `Pickaxe: ${TOOLS[t].name}.`; } },
  sword: { use: 'sword <tier>', desc: 'Set your sword (' + Object.keys(SWORDS).filter(k => k !== 'none').join(', ') + ')', run: ([q]) => { const t = findId(q || 'rift', Object.keys(SWORDS)); if (!t) return 'No such sword.'; G.sword = t; autoSlot('sword'); return `Sword: ${SWORDS[t].name}.`; } },
  wand: { use: 'wand <name>', desc: 'Get a wand and put it on your hotbar', run: ([q]) => { const w = findId(q, Object.keys(WANDS)); if (!w) return 'No such wand.'; if (!G.wands.includes(w)) G.wands.push(w); autoSlot('wand:' + w); return `${WANDS[w].name} on your hotbar.`; } },
  heal: { use: 'heal', desc: 'Full hearts', run: () => { G.hp = maxHP(); return 'Healed.'; } },
  god: { use: 'god', desc: 'Toggle taking no damage', run: () => { G.sbx = G.sbx || {}; G.sbx.god = !G.sbx.god; return `God mode ${G.sbx.god ? 'on' : 'off'}.`; } },
  time: { use: 'time <day|dusk|night|dawn|0-1>', desc: 'Set the time of day', run: ([q]) => { const t = { day: .45, dusk: .78, night: .95, dawn: .24, morning: .3, noon: .5 }[q] ?? Math.max(0, Math.min(.999, +q)); if (isNaN(t)) return 'Try day, dusk, night or dawn.'; G.clock = t; return `Time set.`; } },
  weather: { use: 'weather <' + Object.keys(WEATHER).join('|') + '>', desc: 'Change the weather', run: ([q]) => { const k = findId(q, Object.keys(WEATHER)); if (!k) return 'No such weather.'; G.weather = { kind: k, t: 180 }; return `Weather: ${k}.`; } },
  disaster: { use: 'disaster <' + Object.keys(DISASTERS).join('|') + '|stop>', desc: 'Start or stop a natural disaster', run: ([q]) => { if (q === 'stop') { if (G.dis) endDisaster(false); return 'Disaster stopped.'; } const k = findId(q, Object.keys(DISASTERS)); if (!k) return 'No such disaster.'; startDisaster(k); return `${DISASTERS[k].name}!`; } },
  summon: { use: 'summon <name> [amount]', desc: 'Summon an enemy, boss, animal, bug or traveller', run: ([q, n]) => { const all = Object.values(SUMMON).flatMap(f => f()); const id = findId(q, all); return id ? summon(id, Math.min(30, +n || 1)) : `Nothing called "${q}".`; } },
  kill: { use: 'kill', desc: 'Remove every enemy nearby', run: () => { const n = foes.length; foes.length = 0; shots.length = 0; return `Removed ${n} enemies.`; } },
  tp: { use: 'tp <x> <y>', desc: 'Go to a land (1-9 across, 1-9 down)', run: ([x, y]) => { x = Math.max(1, Math.min(GW, +x || 5)) - 1; y = Math.max(1, Math.min(GH, +y || 5)) - 1; G.p.x = (x * LS + LS / 2) * T; G.p.y = (y * LS + LS / 2) * T; walkTo = null; pending = null; snapCam(); return `Went to land ${x + 1}, ${y + 1} (${BIOMES[G.lands[landIdx(x, y)].b].name}).`; } },
  regrow: { use: 'regrow', desc: 'Restock every land with resources', run: () => { G.lands.forEach((l, i) => { if (l.o) for (let n = 0; n < 10; n++) spawnRes(i % GW, i / GW | 0, true); }); return 'Resources regrown.'; } },
};
function runCmd(line) {
  line = line.trim(); if (!line) return;
  sbxSay('> ' + line, 'cmd');
  const [c, ...args] = line.split(/\s+/), cmd = CMDS[c.toLowerCase().replace(/^\//, '')];
  if (!cmd) { sbxSay(`Unknown command "${c}". Type help.`, 'bad'); return; }
  try { const out = cmd.run(args); if (out) out.split('\n').forEach(l => sbxSay(l)); } catch (e) { sbxSay('That did not work: ' + e.message, 'bad'); }
  uiDirty(); save();
}

// ---------------- the item list: every item, tap to get it ----------------
const squash = t => (t || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function findItem(q) {
  const k = squash(q); if (!k) return null; const ids = Object.keys(ITEMS);
  return ids.find(id => squash(id) === k) || ids.find(id => squash(ITEMS[id].name) === k)
    || ids.find(id => squash(ITEMS[id].name).startsWith(k)) || ids.find(id => squash(id).startsWith(k))
    || ids.find(id => squash(ITEMS[id].name).includes(k)) || ids.find(id => squash(id).includes(k));
}
const ITEM_CATS = {
  All: () => true,
  Food: (id, d) => d.food > 0,
  Seeds: (id, d) => !!d.seed,
  Useful: (id, d) => !!d.use || isToolItem(id),
  Materials: (id, d) => !(d.food > 0) && !d.seed && !d.use && !isToolItem(id),
  Gear: () => false,
  Artifacts: () => false,
};
// gear and artifacts aren't bag items: pickaxes, swords and shields are equipped, wands go on the hotbar, artifacts and shapes are kept
const GEAR = () => [
  ...Object.keys(TOOLS).map(k => ({ key: 'pick-' + k, cat: 'Gear', name: TOOLS[k].name, icon: 'pick_' + k, desc: `Pickaxe. Swing damage ${TOOLS[k].dmg}.`, has: () => G.tool === k, give: () => { G.tool = k; autoSlot('pick'); } })),
  ...Object.keys(SWORDS).filter(k => k !== 'none').map(k => ({ key: 'sword-' + k, cat: 'Gear', name: SWORDS[k].name, icon: 'sword_' + k, desc: `Sword. Hits for ${SWORDS[k].dmg}.`, has: () => G.sword === k, give: () => { G.sword = k; autoSlot('sword'); } })),
  ...Object.keys(SHIELDS).filter(k => k !== 'none').map(k => ({ key: 'shield-' + k, cat: 'Gear', name: SHIELDS[k].name, icon: 'shield_' + k, desc: `Shield. Takes ${Math.round(SHIELDS[k].def * 100)}% off hits and blocks ${Math.round(SHIELDS[k].block * 100)}%.`, has: () => G.shield === k, give: () => { G.shield = k; } })),
  ...Object.keys(BOWS).filter(k => k !== 'none').map(k => ({ key: 'bow-' + k, cat: 'Gear', name: BOWS[k].name, icon: 'bow_' + k, desc: `Bow. Shoots for ${BOWS[k].dmg}.`, has: () => G.bow === k, give: () => { G.bow = k; autoSlot('bow'); } })),
  { key: 'drill-basic', cat: 'Gear', name: 'Drill', icon: 'drill', desc: 'Moves buildings, trees and rocks, and drills out landfill.', has: () => G.drill !== 'none', give: () => { G.drill = 'basic'; autoSlot('drill'); } },
  ...Object.keys(MAGNETS).filter(k => k !== 'none').map(k => ({ key: 'magnet-' + k, cat: 'Gear', name: MAGNETS[k].name, icon: 'magnet_' + k, desc: `Magnet. Pick things up from ${Math.round((1 + MAGNETS[k].r) * 100)}% as far away.`, has: () => G.magnet === k, give: () => { G.magnet = k; } })),
  ...Object.keys(SHOVELS).filter(k => k !== 'none').map(k => ({ key: 'shovel-' + k, cat: 'Gear', name: SHOVELS[k].name, icon: 'shovel_' + k, desc: 'Shovel. Digs bare ground for buried finds.', has: () => G.shovel === k, give: () => { G.shovel = k; autoSlot('shovel'); } })),
  ...Object.keys(WANDS).map(k => ({ key: 'wand-' + k, cat: 'Gear', name: WANDS[k].name, icon: 'wand_' + k, desc: `${WANDS[k].desc} ${WANDS[k].dmg} damage.`, has: () => G.wands.includes(k), give: () => { if (!G.wands.includes(k)) G.wands.push(k); autoSlot('wand:' + k); } })),
  ...Object.keys(ARTIFACTS).map(k => ({ key: 'art-' + k, cat: 'Artifacts', name: ARTIFACTS[k].name, icon: ARTIFACTS[k].icon, desc: ARTIFACTS[k].desc, has: () => G.arts.includes(k), give: () => { if (!G.arts.includes(k)) G.arts.push(k); } })),
  ...Object.keys(SHAPES).map(k => ({ key: 'shape-' + k, cat: 'Artifacts', name: SHAPES[k].name, icon: 'shape_' + k, desc: SHAPES[k].desc + ' Each tap adds one more.', has: () => G.shapes[k] > 0, give: () => { G.shapes[k] = (G.shapes[k] || 0) + 1; } })),
];
const gearOf = key => GEAR().find(g => g.key === key);
function gearTip(key) {
  const g = gearOf(key); if (!g) return '';
  const n = key.startsWith('shape-') ? G.shapes[key.slice(6)] || 0 : 0;
  return `<b><img src="${Art.urls[g.icon] || ''}" alt="">${esc(g.name)}</b><p>${esc(g.desc)}</p><p class="${g.has() ? 'ok' : 'sub'}">${g.has() ? (n ? `You have ${n}.` : key.startsWith('art-') || key.startsWith('wand-') ? 'You have this.' : 'Equipped.') : 'Tap to get it.'}</p>`;
}
function giveGear(key) {
  const g = gearOf(key); if (!g) return;
  g.give(); fxDirty(); recalcSlots(); uiDirty(true); save(); Snd.click();
  sbxSay(key.startsWith('art-') || key.startsWith('shape-') ? `${g.name} is yours.` : key.startsWith('wand-') ? `${g.name} is on your hotbar.` : `Equipped ${g.name}.`, 'ok');
  renderItemGrid();
}
const itl = { q: '', cat: 'All', amt: 99 };
function itemMatches() {
  const k = squash(itl.q);
  return Object.keys(ITEMS).filter(id => ITEM_CATS[itl.cat](id, ITEMS[id]) && (!k || squash(ITEMS[id].name).includes(k) || squash(id).includes(k)))
    .sort((a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name));
}
function renderItemGrid() {
  const g = $('sbxItemGrid'); if (!g) return; const list = itemMatches(), k = squash(itl.q);
  const gear = GEAR().filter(x => (itl.cat === 'All' || itl.cat === x.cat) && (!k || squash(x.name).includes(k)));
  const cells = gear.map(x => `<button class="sbxs inset it${x.has() ? ' own' : ''}" data-givegear="${x.key}" data-tip="g:${x.key}"><img src="${Art.urls[x.icon] || ''}" alt=""><span>${esc(x.name)}</span></button>`)
    .concat(list.map(id => `<button class="sbxs inset it" data-giveitem="${id}" data-tip="i:${id}"><img src="${Art.urls[id] || ''}" alt=""><span>${esc(ITEMS[id].name)}</span></button>`));
  g.innerHTML = cells.length ? cells.join('') : '<p class="sub">Nothing matches.</p>';
  $('sbxItemCount').textContent = `${cells.length} of ${Object.keys(ITEMS).length + GEAR().length}`;
}
function renderItemList() {
  const b = $('sbxItems'); if (!b) return;
  b.innerHTML = `<input class="sbxsearch" id="sbxItemQ" type="text" spellcheck="false" autocomplete="off" placeholder="Search items" value="${esc(itl.q)}" aria-label="Search items">
    <div class="sbxtabs">${Object.keys(ITEM_CATS).map(k => `<button class="tab sm${k === itl.cat ? ' on' : ''}" data-itcat="${k}"><span>${k}</span></button>`).join('')}</div>
    <div class="sbxamt"><span class="sub">Amount</span>${[1, 10, 99, 999].map(n => `<button class="pbtn sm${itl.amt === n ? ' y' : ''}" data-itamt="${n}">${n}</button>`).join('')}<span class="sub" id="sbxItemCount" style="margin-left:auto"></span></div>
    <div class="sbxgrid" id="sbxItemGrid"></div>`;
  const q = $('sbxItemQ');
  q.addEventListener('input', () => { itl.q = q.value; renderItemGrid(); });
  for (const ev of ['keydown', 'keyup']) q.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Escape') { e.preventDefault(); $('sbxItemBox').hidden = true; } });
  renderItemGrid();
}
function openItemList(q = '') {
  itl.q = q; if (q) itl.cat = 'All';
  $('sbx').hidden = false; $('sbxItemBox').hidden = false; renderItemList(); renderSummons();
  setTimeout(() => { const el = $('sbxItemQ'); if (el) { el.focus(); el.select(); } }, 0);
}
function giveFromList(id) {
  const left = addItem(id, itl.amt); recalcSlots(); uiDirty(); save();
  sbxSay(`Gave ${itl.amt - left} ${ITEMS[id].name}.`, itl.amt - left ? 'ok' : 'bad'); Snd.click();
}

// ---------------- the panel: console box and summon box ----------------
let sbxTab = 'Enemies';
const sbxName = (cat, id) => cat === 'Enemies' ? ENEMIES[id].name : cat === 'Bosses' ? BOSSES[id].name : cat === 'Animals' ? ANIMALS[id].name : cat === 'Travellers' ? NPCS[id].name : id[0].toUpperCase() + id.slice(1);
const sbxPic = (cat, id) => {
  if (cat === 'Travellers') return Chars.url(NPCS[id].look[0], NPCS[id].look[1], NPCS[id].look[2]);
  if (cat === 'Animals') return (Art.spr[id + '0'] || Art.spr.i_bag).toDataURL();
  if (cat === 'Bugs') return (Art.spr[id === 'butterfly' ? 'bfly_pink0' : id + '0']).toDataURL();
  const e = cat === 'Bosses' ? BOSSES[id] : ENEMIES[id];
  if (e.look) return Chars.url(e.look, e.hat || null);
  const sp = Art.spr[(e.sprite || id) + '0'] || Art.spr[e.sprite || id]; return sp ? sp.toDataURL() : Art.urls.lock;
};
function renderSummons() {
  const b = $('sbxSum'); if (!b) return;
  b.innerHTML = `<div class="sbxtabs">${Object.keys(SUMMON).map(k => `<button class="tab sm${k === sbxTab ? ' on' : ''}" data-sbtab="${k}"><span>${k}</span></button>`).join('')}</div>
    <div class="sbxgrid">${SUMMON[sbxTab]().map(id => `<button class="sbxs inset" data-summon="${id}" title="summon ${id}"><img src="${sbxPic(sbxTab, id)}" alt=""><span>${esc(sbxName(sbxTab, id))}</span></button>`).join('')}</div>`;
}
function toggleSandboxPanel(force) {
  const p = $('sbx'), open = force ?? p.hidden;
  p.hidden = !open; Snd.click();
  if (open) { renderSummons(); if (!sbxLog.length) sbxSay('Sandbox console. Type help for the commands, or press a button below.', 'ok'); drawLog(); setTimeout(() => $('sbxIn').focus(), 0); }
}
function sandboxHud() {
  $('bConsole').hidden = !SBX();
  if (!SBX()) $('sbx').hidden = true;
}
(() => {
  const inp = $('sbxIn'), hist = []; let hi = 0;
  inp.addEventListener('keydown', e => {
    e.stopPropagation(); // typing here never moves the player or opens menus
    if (e.key === 'Enter') { runCmd(inp.value); if (inp.value.trim()) hist.push(inp.value); hi = hist.length; inp.value = ''; }
    else if (e.key === 'ArrowUp' && hist.length) { hi = Math.max(0, hi - 1); inp.value = hist[hi]; e.preventDefault(); }
    else if (e.key === 'ArrowDown' && hist.length) { hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; e.preventDefault(); }
    else if (e.key === 'Escape' || e.key === '`') { e.preventDefault(); toggleSandboxPanel(false); }
  });
  inp.addEventListener('keyup', e => e.stopPropagation());
  $('sbx').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.sbtab) { sbxTab = d.sbtab; Snd.click(); renderSummons(); }
    else if (d.summon) { sbxSay(summon(d.summon, e.shiftKey ? 5 : 1), 'ok'); }
    else if (d.giveitem) giveFromList(d.giveitem);
    else if (d.givegear) giveGear(d.givegear);
    else if (d.itcat) { itl.cat = d.itcat; Snd.click(); renderItemList(); }
    else if (d.itamt) { itl.amt = +d.itamt; Snd.click(); renderItemList(); }
    else if (d.sbx === 'items') { const box = $('sbxItemBox'); if (box.hidden) openItemList(); else box.hidden = true; Snd.click(); }
    else if (d.sbx === 'close') toggleSandboxPanel(false);
    else if (d.sbx === 'itemsclose') { $('sbxItemBox').hidden = true; Snd.click(); }
    else if (d.cmd) runCmd(d.cmd);
  });
  $('bConsole').addEventListener('click', () => toggleSandboxPanel());
  addEventListener('keydown', e => { if (e.key === '`' && running && SBX() && !e.repeat) { e.preventDefault(); toggleSandboxPanel(); } });
})();
