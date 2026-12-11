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
  give: { use: 'give <item> [amount]', desc: 'Put items in your bag ("give all" for one stack of everything)', run: ([q, n]) => {
    if (q === 'all') { let k = 0; for (const id in ITEMS) if (!addItem(id, 99)) k++; recalcSlots(); return `Gave ${k} stacks (the bag holds what fits).`; }
    const id = findId(q, Object.keys(ITEMS)); if (!id) return `No item "${q}".`; const left = addItem(id, +n || 99); return `Gave ${(+n || 99) - left} ${ITEMS[id].name}.`; } },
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
    else if (d.sbx === 'close') toggleSandboxPanel(false);
    else if (d.cmd) runCmd(d.cmd);
  });
  $('bConsole').addEventListener('click', () => toggleSandboxPanel());
  addEventListener('keydown', e => { if (e.key === '`' && running && SBX() && !e.repeat) { e.preventDefault(); toggleSandboxPanel(); } });
})();
