// Twechon Isles — round 6: spirit orbs, potions and buffs, scrolls and books, the Altar of Hearts, the Witch,
// wildlife, dungeons and wands, more puzzles, and rare natural disasters.
const { ORBS, UNLOCKS, WANDS, DUNGEONS, DISASTERS, ANIMALS, WITCH } = DATA;
const BUFFS = { swift: { speed: .4 }, strength: { dmg: 4 }, iron: { defense: .5 }, luck: { dbl: .5, softDbl: .3, coinDrop: 1 }, growth: { crop: 2 }, stargaze: { xp: .4 }, rush: { speed: .6, mine: .3, swingFast: .3 } };
const BUFF_ICON = { swift: 'potSwift', strength: 'potStrength', iron: 'potIron', luck: 'potLuck', growth: 'potGrowth', stargaze: 'potStar', rush: 'potSugar' };
// shapes have no cap; past five, each extra one counts for less, so huge stacks stay fun and fair
const shapeEff = n => n <= 5 ? n : 5 + 2 * Math.log2(1 + (n - 5) / 2);
const cdUntil = {};
let wandCD = 0;

// ---------------- spirit orbs ----------------
const orbUnits = () => count('spiritOrb') + count('greaterOrb') * 6;
function orbApply(stat, units) {
  for (let i = 0; i < units; i++) {
    G.orbs[stat] = (G.orbs[stat] || 0) + 1; G.stats.orbsUsed++;
    if (stat === 'lvl') { G.lvl++; G.sp++; G.xp = Math.min(G.xp, xpToNext(G.lvl) - 1); }
  }
  fxDirty();
  if (stat === 'hp') G.hp = Math.min(maxHP(), G.hp + units * 2);
  if (stat === 'en') G.energy = Math.min(maxEnergy(), G.energy + units * 10);
  ring(G.p.x, G.p.y - 14, '#7fd0ff', 20); for (let i = 0; i < 16; i++) puff(G.p.x, G.p.y - 14, ['#7fd0ff', '#ffffff', '#b884ff'][i % 3], 60, .8, 2);
  Snd.level(); banner(ORBS[stat][0] + (units > 1 ? ` x${units}` : ''), stat === 'lvl' ? `Level ${G.lvl}. +${units} skill point${units > 1 ? 's' : ''}` : ORBS[stat][2].replace('+1', '+' + (stat === 'en' ? units * 10 : units)).replace('+10', '+' + units * 10));
  save(); uiDirty();
}
// use one orb item (a greater orb counts as six)
function useOrb(id, stat) { if (!count(id)) { Snd.err(); return; } if (stat === 'lvl' && spEnough()) { toast('You already have enough points for every skill: spirit orbs can no longer buy levels.'); Snd.err(); return; } take(id, 1); orbApply(stat, ITEMS[id].orb); }
// pour in many at once (the Spirit Fuser): n orbs, or 'all' (greater orbs count as six)
function pourOrbs(stat, n) {
  if (stat === 'lvl' && spEnough()) { toast('You already have enough points for every skill: spirit orbs can no longer buy levels.'); Snd.err(); return; }
  let units = 0;
  if (n === 'all') { units = orbUnits(); take('spiritOrb', count('spiritOrb')); take('greaterOrb', count('greaterOrb')); }
  else { while (units < n && count('spiritOrb')) { take('spiritOrb', 1); units++; } }
  if (!units) { Snd.err(); toast('No spirit orbs.'); return; }
  orbApply(stat, units);
}

// ---------------- potions, buffs, scrolls, books ----------------
function addBuff(k, dur) { G.buffs[k] = Math.max(G.buffs[k] || 0, dur * (1 + fx('potDur'))); fxDirty(); }
function buffTick(dt) {
  let changed = false;
  for (const k in G.buffs) { G.buffs[k] -= dt; if (G.buffs[k] <= 0) { delete G.buffs[k]; changed = true; toast(`${ITEMS[BUFF_ICON[k]].name.replace(' Potion', '')} wore off.`); } }
  if (changed) fxDirty();
}
function useItem(id) {
  const it = ITEMS[id]; if (!it || !count(id)) { Snd.err(); return false; }
  if (lifeUse(id)) { uiDirty(); return true; }
  if (it.use === 'potion') {
    if (it.heal) { if (G.hp >= maxHP()) { toast('Your hearts are already full.'); return false; } G.hp = Math.min(maxHP(), G.hp + it.heal); float(`+${it.heal / 2} hearts`, G.p.x, G.p.y - 40, '#ff9aa6'); }
    if (it.buff) { addBuff(it.buff, it.dur); notify(`${it.name}: ${it.desc}`, id); }
    take(id, 1); Snd.drink(); ring(G.p.x, G.p.y - 14, '#9eff8f', 14);
    for (let i = 0; i < 10; i++) puff(G.p.x, G.p.y - 14, '#c8ff9a', 30, .6, 1, -20);
    uiDirty(); return true;
  }
  if (it.use === 'scroll' || it.use === 'book') {
    if (it.use === 'book' && (cdUntil[it.spell] || 0) > time) { toast(`The book is recharging (${Math.ceil(cdUntil[it.spell] - time)}s).`); Snd.err(); return false; }
    if (!castSpell(it.spell)) return false;
    if (it.use === 'scroll') take(id, 1); else cdUntil[it.spell] = time + 90 * (1 - Math.min(.75, fx('bookCd')));
    uiDirty(); return true;
  }
  return false;
}
function freeNear(r, n, onGap) {
  const out = [], tx0 = Math.floor(G.p.x / T), ty0 = Math.floor(G.p.y / T);
  for (let t = 0; t < 80 && out.length < n; t++) {
    const tx = tx0 + irand(-r, r), ty = ty0 + irand(-r, r), k = ty * WT + tx;
    if (!owned(tx, ty) || occ[k] || out.includes(k) || Math.hypot((tx + .5) * T - G.p.x, (ty + .5) * T - G.p.y) < 20) continue;
    out.push(k);
  }
  return out;
}
function growRes(k, t) { G.res[k] = { t, hp: RES[t].hp, v: irand(0, 2), born: time, sq: 0, sv: 0 }; occ[k] = -1; const x = (k % WT + .5) * T, y = ((k / WT | 0) + .8) * T; for (let i = 0; i < 6; i++) puff(x, y, '#ffffff', 20, .5, 1); }
function castSpell(sp) {
  if (G.dg && sp !== 'recall') { toast('That magic does not work down here.'); Snd.err(); return false; }
  const b = playerBiome(), w = BIOMES[b].weights, here = Object.keys(w), n = landsOwned();
  Snd.spell(); ring(G.p.x, G.p.y - 10, '#ffe27a', 26);
  if (sp === 'forest') { const kinds = here.filter(k => ['tree', 'pine', 'cactus', 'deadTree'].includes(k)); freeNear(4, 6).forEach(k => growRes(k, kinds[irand(0, Math.max(0, kinds.length - 1))] || 'tree')); }
  else if (sp === 'ore') { const ores = here.filter(k => !RES[k].soft && !['tree', 'pine', 'cactus', 'deadTree', 'bonePile'].includes(k) && (RES[k].unlock || 0) <= n); freeNear(4, 5).forEach(k => growRes(k, ores[irand(0, ores.length - 1)] || 'rock')); }
  else if (sp === 'monster') { const ks = Object.keys(ENEMIES).filter(k => ENEMIES[k].where.includes(b)); const pick = ks.length ? ks : ['goo']; for (let i = 0; i < 4; i++) { const a = rand(0, 6.28), f = makeFoe(pick[irand(0, pick.length - 1)], G.p.x + Math.cos(a) * 60, G.p.y + Math.sin(a) * 40, landIdx(G.p.x / (LS * T) | 0, G.p.y / (LS * T) | 0)); f.night = false; } }
  else if (sp === 'harvest') { let c = 0; for (const s of G.structs) if (s.k === 'plot' && s.crop && s.crop.g < 1 && Math.hypot((s.tx + .5) * T - G.p.x, (s.ty + .5) * T - G.p.y) < 7 * T) { s.crop.g = 1; s.pop = time; c++; } toast(c ? `${c} crop${c > 1 ? 's' : ''} ripened.` : 'No growing crops nearby.'); }
  else if (sp === 'recall') { if (G.dg) exitDungeon(); G.p.x = (START[0] * LS + LS / 2) * T; G.p.y = (START[1] * LS + LS / 2) * T + 4; snapCam(); for (let i = 0; i < 16; i++) puff(G.p.x, G.p.y - 10, '#4fb0ea', 50, .7, 2); }
  else if (sp === 'clear') { if (G.dis) endDisaster(false); G.weather = { kind: 'clear', t: 150 }; toast('The sky clears.'); }
  G.stats.spells++; return true;
}

// the Altar of Hearts lives in altar.js now

// ---------------- the Witch ----------------
function witchGive() {
  const q = WITCH.quests[G.witch.stage]; if (!q || !hasAll(q.need)) { Snd.err(); return; }
  takeAll(q.need); G.witch.stage++; G.stats.npcDone++; grantReward(q.reward);
  if (G.witch.stage >= WITCH.quests.length && !G.ward.skins.includes('witch')) setTimeout(() => grantReward(['skin', 'witch']), 2700);
  save(); renderUI();
}
function witchBuy(i) {
  const [id, base] = WITCH.shop[i], price = id === 'spiritOrb' ? base + (G.witch.orbs || 0) * 300 : base;
  if (G.coins < price) { Snd.err(); toast(`You need ${price - G.coins} more coins.`); return; }
  if (addItem(id, 1) === 1) { toast('Your bag is full.'); Snd.err(); return; }
  G.coins -= price; if (id === 'spiritOrb') G.witch.orbs = (G.witch.orbs || 0) + 1; feedAdd(id, 1); Snd.sell(); save(); renderUI();
}

// ---------------- wildlife ----------------
const critters = [];
let critterClock = 0;
function critterTick(dt) {
  if ((critterClock += dt) > 4 && !G.dg) {
    critterClock = 0;
    const plx = G.p.x / (LS * T) | 0, ply = G.p.y / (LS * T) | 0;
    G.lands.forEach((l, i) => {
      if (!l.o || (l.b !== 'grass' && l.b !== 'winter')) return;
      const lx = i % GW, ly = i / GW | 0; if (Math.abs(lx - plx) > 1 || Math.abs(ly - ply) > 1) return;
      const feeders = G.structs.filter(s => s.k === 'feeder' && landIdx(s.tx / LS | 0, s.ty / LS | 0) === i).length;
      if (critters.filter(c => c.land === i).length >= 2 + feeders * 2 + fx('animalCap') || Math.random() < .5) return;
      const kinds = l.b === 'winter' ? ['sheep', 'sheep', 'cow'] : ['chicken', 'chicken', 'cow', 'sheep', 'pig'];
      for (let t = 0; t < 10; t++) {
        const tx = lx * LS + irand(2, LS - 3), ty = ly * LS + irand(2, LS - 3), x = (tx + .5) * T, y = (ty + .7) * T;
        if (!walkable(tx, ty) || Math.hypot(x - G.p.x, y - G.p.y) < 90) continue;
        const k = kinds[irand(0, kinds.length - 1)];
        critters.push({ k, x, y, land: i, dir: Math.random() < .5 ? -1 : 1, wander: 0, ready: rand(0, ANIMALS[k].cd * .6), born: time, hop: 0 });
        break;
      }
    });
  }
  for (let i = critters.length - 1; i >= 0; i--) {
    const c = critters[i], A = ANIMALS[c.k];
    if (Math.hypot(c.x - G.p.x, c.y - G.p.y) > 600) { critters.splice(i, 1); continue; }
    const fed = G.structs.some(s => s.k === 'feeder' && landIdx(s.tx / LS | 0, s.ty / LS | 0) === c.land);
    c.ready -= dt * (fed ? 2 : 1); c.hop = Math.max(0, c.hop - dt);
    c.wander -= dt; if (c.scared > 0) c.scared -= dt;
    if (lurePullCritter(c)) { /* following a Feed Lure */ }
    else if (c.wander <= 0) { c.wander = rand(1.5, 4); const a = rand(0, 6.28); c.wx = Math.random() < .4 ? 0 : Math.cos(a); c.wy = Math.random() < .4 ? 0 : Math.sin(a) * .6; if (c.wx) c.dir = Math.sign(c.wx); }
    const s = A.speed * dt * (c.scared > 0 ? 3.5 : 1), ox = c.x, oy = c.y;
    if (c.wx || c.wy) foeMove(c, c.wx * s, c.wy * s);
    c.walking = Math.hypot(c.x - ox, c.y - oy) > s * .3;
    if ((c.wx || c.wy) && !c.walking) c.wander = 0;
    if (c.land !== landIdx(c.x / (LS * T) | 0, c.y / (LS * T) | 0)) c.land = landIdx(c.x / (LS * T) | 0, c.y / (LS * T) | 0);
  }
}
const critterAt = (wx, wy) => critters.find(c => Math.abs(wx - c.x) < 11 && wy > c.y - 16 && wy < c.y + 4);
function nearestCritter(r) { let best = null, bd = r; for (const c of critters) { if (c.ready > 0) continue; const d = Math.hypot(c.x - G.p.x, c.y - G.p.y); if (d < bd) { bd = d; best = c; } } return best; }
function collectCritter(c) {
  faceToward(c.x, c.y - 6); c.hop = .3;
  for (let i = 0; i < 4; i++) parts.push({ x: c.x + rand(-4, 4), y: c.y - 14, vx: rand(-6, 6), vy: -20, t: 0, life: .8, col: '#ff7ab8', size: 2, g: -2 });
  Snd.animal(c.k);
  if (c.ready > 0) { toast(`The ${ANIMALS[c.k].name.toLowerCase()} enjoyed that. Come back later.`); return; }
  const id = ANIMALS[c.k].product, n = boostN(Math.random() < fx('animalDbl') ? 2 : 1, c.x, c.y - 6); for (let i = 0; i < n; i++) spawnDrop(id, 1, c.x, c.y - 6, true);
  G.stats.prod[id] = (G.stats.prod[id] || 0) + n; c.ready = ANIMALS[c.k].cd / (1 + fx('animalFast')); addXP(4, c.x, c.y - 10);
}
function drawCritter(c) {
  const k = c.k === 'sheep' && c.ready > 0 ? 'sheepBare' : c.k, sp = Art.spr[k + (c.walking ? Math.floor(time * 6 + c.born) % 2 : 0)];
  const a = Math.min(1, (time - c.born) / .5), hop = c.hop > 0 ? Math.round(Math.sin(c.hop / .3 * Math.PI) * 3) : 0;
  const ph = time * (c.k === 'chicken' ? 16 : 10) + c.born, step = c.walking ? Math.abs(Math.sin(ph)) : 0, sq = c.walking ? Math.cos(ph * 2) * .04 : Math.sin(time * 2 + c.born) * .015;
  ctx.globalAlpha = a; ctx.save(); ctx.translate(Math.round(c.x), Math.round(c.y) - hop - Math.round(step * 1.5)); ctx.scale(c.dir * (1 + sq), 1 - sq); ctx.drawImage(sp, -(sp.width >> 1), -sp.height + 1); ctx.restore(); ctx.globalAlpha = 1;
  if (c.ready <= 0 && Math.floor(time * 3 + c.born) % 3 === 0) { ctx.fillStyle = '#fff29a'; ctx.fillRect(Math.round(c.x) + 5, Math.round(c.y) - 18, 1, 1); ctx.fillRect(Math.round(c.x) - 6, Math.round(c.y) - 13, 1, 1); }
}

// ---------------- wands ----------------
function castWand(f) {
  const t = toolOf(); if (t && t.startsWith('wand:')) G.wand = t.slice(5);
  if (wandCD > 0 || !G.wand) return;
  const W_ = wandStats(G.wand); wandCD = W_.cd * (1 - Math.min(.5, fx('wandCd')));
  G.energy = Math.max(0, G.energy - 1.2 * Math.max(.3, 1 - fx('thrift')));
  faceToward(f.x, f.y - 8); swingT = 0; swingWep = 'wand';
  const sx = G.p.x + G.dir * 6, sy = G.p.y - 16, a = Math.atan2(f.y - 8 - sy, f.x - sx);
  const sp = W_.speed * (1 + fx('wandSpeed')), crit = Math.random() < fx('crit'), over = Math.random() < fx('wandCrit'); // Overcharge: three times as hard
  const volley = () => {
    const n = (W_.spread || 1) + Math.round(fx('wandBolts')), fan = W_.spread ? .26 : .16; // extra bolts from skills, artifacts and potions fan out
    for (let j = 0; j < n; j++) {
      const aa = a + (n > 1 ? (j - (n - 1) / 2) * fan : 0);
      shots.push({ mine: f.res ? 1 : 0, x: sx, y: sy, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, t: 0, life: (W_.homing ? 1.6 : 1) * (1 + fx('wandRange')) * W_.range, dmg: Math.round((W_.dmg + fx('dmg') + emberDmg()) * (1 + fx('wand')) * (crit ? 2 : 1) * (over ? 3 : 1) * 100) / 100, col: W_.col, slow: W_.slow, splash: (W_.splash || 0) + fx('wandSplash') || undefined, pierce: W_.pierce, knock: W_.knock, homing: W_.homing, bounce: W_.bounce || 0, chain: W_.chain, freezeR: W_.freezeR, burstR: W_.burstR, split: W_.split, hit: [] });
    }
  };
  volley(); Snd.cast(G.wand);
  if (Math.random() < fx('wandMulti')) setTimeout(() => { if (running && !G.dead) { volley(); Snd.cast(G.wand); } }, 130);
}

// ---------------- dungeons ----------------
// A dungeon is a room built off the edge of the map; entering moves you there until you leave or faint.
const DG = { x0: WT + 8, y0: 6, w: 15, h: 11 };
const PILLARS = [[3, 4], [11, 4], [3, 7], [11, 7]];
const dgObjs = [];
function dgWalk(tx, ty) {
  const x = tx - DG.x0, y = ty - DG.y0;
  if (x < 1 || y < 2 || x > DG.w - 2 || y > DG.h - 2) return false;
  return !PILLARS.some(([px, py]) => px === x && py === y);
}
const dgCenter = () => ({ x: (DG.x0 + DG.w / 2) * T, y: (DG.y0 + DG.h / 2) * T });
function enterDungeon(s) {
  if (s.readyDay && G.day < s.readyDay) { toast('The dungeon is still settling. Come back tomorrow.'); Snd.err(); return; }
  const b = G.lands[landIdx(s.tx / LS | 0, s.ty / LS | 0)].b, D = DUNGEONS[b] || DUNGEONS.grass;
  closeUI(); foes.length = 0; shots.length = 0; dgObjs.length = 0;
  G.dg = { tx: s.tx, ty: s.ty, theme: b, wave: 0, state: 'intro', t: 0, back: { x: G.p.x, y: G.p.y } };
  const c = dgCenter(); G.p.x = c.x; G.p.y = (DG.y0 + DG.h - 2.5) * T; snapCam();
  Snd.stairs(); banner(D.name, s.done ? 'Back for more? The guardian has returned.' : 'Survive three waves and beat the guardian');
}
function exitDungeon() {
  if (!G.dg) return;
  const b = G.dg.back; G.dg = null; foes.length = 0; shots.length = 0; dgObjs.length = 0;
  G.p.x = b.x; G.p.y = b.y; snapCam(); Snd.stairs(); save();
}
function dgTick(dt) {
  const g = G.dg; g.t += dt;
  const D = DUNGEONS[g.theme] || DUNGEONS.grass, alive = foes.filter(f => f.dying === undefined).length, c = dgCenter();
  const scale = 1 + landsOwned() * .06;
  const spawn = (k, big) => {
    for (let t = 0; t < 20; t++) {
      const tx = DG.x0 + irand(2, DG.w - 3), ty = DG.y0 + irand(2, 5), x = (tx + .5) * T, y = (ty + .7) * T;
      if (!dgWalk(tx, ty) || Math.hypot(x - G.p.x, y - G.p.y) < 60) continue;
      const f = makeFoe(k, x, y, -1); f.night = false; f.dg = 1; f.hp = f.max = Math.round(f.max * scale * (big ? 6 : 1));
      if (big) { f.guard = 1; f.scale = 2; f.r = 6; }
      return f;
    }
  };
  if (g.state === 'intro' && g.t > 1.8) { g.state = 'fight'; g.wave = 1; for (let i = 0; i < 3; i++) spawn(D.foes[i % 2]); toast('Wave 1 of 3'); }
  else if (g.state === 'fight' && !alive) {
    if (g.wave < 3) { g.wave++; g.state = 'pause'; g.t = 0; }
    else { g.state = 'guard'; g.t = 0; }
  } else if (g.state === 'pause' && g.t > 1.4) { g.state = 'fight'; for (let i = 0; i < 2 + g.wave; i++) spawn(D.foes[i % 2]); toast(`Wave ${g.wave} of 3`); }
  else if (g.state === 'guard' && g.t > 1.4 && !g.guard) { g.guard = 1; spawn(D.foes[0], true); Snd.roar(); banner('Guardian', 'The dungeon keeper wakes'); }
  else if (g.state === 'guard' && g.guard && g.t > 2 && !alive) {
    g.state = 'clear'; Snd.puzzle(); banner('Dungeon cleared', 'A chest and the way out have appeared');
    dgObjs.push({ k: 'chest', x: c.x - 12, y: c.y + 2 }, { k: 'portal', x: c.x + 14, y: c.y + 2 });
    const s = G.structs.find(s => s.k === 'dungeon' && s.tx === g.tx && s.ty === g.ty); if (s) { s.done = (s.done || 0) + 1; s.readyDay = G.day + 1; } g.first = s && s.done === 1;
    G.stats.dungeons++; save();
  }
}
function dgOpenChest(o) {
  if (o.opened) return; o.opened = time;
  const D = DUNGEONS[G.dg.theme] || DUNGEONS.grass;
  Snd.chest(); shake(1.5, .1); for (let j = 0; j < 16; j++) puff(o.x, o.y - 6, ['#ffd23f', '#ffffff'][j % 2], 60, .7, 2);
  for (let n = 0; n < 6; n++) spawnDrop('coin', Math.ceil(landPrice(G.bought) * .03 * (1 + fx('dgLoot') * .5)), o.x, o.y - 6, true);
  for (let n = (G.dg.first ? 2 : 1) + fx('dgLoot'); n > 0; n--) spawnDrop('spiritOrb', 1, o.x, o.y - 6, true);
  if (!G.wands.includes(D.wand)) { G.wands.push(D.wand); if (!G.wand) G.wand = D.wand; autoSlot('wand:' + D.wand); setTimeout(() => reveal('wand', 'wand_' + D.wand, WANDS[D.wand].name, `${WANDS[D.wand].desc} Select it on your hotbar and aim at enemies.`, WANDS[D.wand].col), 600); }
  save();
}
function dgNear(r) { let best = null, bd = r; for (const o of dgObjs) { const d = Math.hypot(o.x - G.p.x, o.y - G.p.y); if (d < bd) { bd = d; best = o; } } return best; }
function dgUse(o) { if (o.k === 'chest') dgOpenChest(o); else exitDungeon(); }
function drawDungeon(x0, y0, x1, y1) {
  const D = DUNGEONS[G.dg.theme] || DUNGEONS.grass;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const rx = x - DG.x0, ry = y - DG.y0;
    if (rx < 0 || ry < 0 || rx >= DG.w || ry >= DG.h) continue;
    if (rx === 0 || rx === DG.w - 1 || ry >= DG.h - 1 || ry < 2) { ctx.fillStyle = D.wall; ctx.fillRect(x * T, y * T, T, T); if (ry === 1 && rx > 0 && rx < DG.w - 1) { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x * T, y * T + 12, T, 4); ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 16; i += 8) ctx.fillRect(x * T + i + (y % 2) * 4, y * T + 4, 1, 8); } continue; }
    ctx.fillStyle = D.floor[(x + y) % 2]; ctx.fillRect(x * T, y * T, T, T);
    const h = hash(x, y); if (h % 7 === 0) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x * T + (h >> 4) % 12, y * T + (h >> 8) % 12, 3, 2); }
  }
  for (const [px, py] of PILLARS) { const x = (DG.x0 + px) * T, y = (DG.y0 + py) * T; ctx.fillStyle = '#14101a'; ctx.fillRect(x + 1, y - 14, 14, 30); ctx.fillStyle = D.wall; ctx.fillRect(x + 2, y - 13, 12, 28); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x + 2, y - 13, 3, 28); }
}
function drawDgObj(o) {
  if (o.k === 'chest') { const sp = Art.spr[o.opened ? 'chestOpen' : 'chest']; ctx.drawImage(sp, Math.round(o.x) - (sp.width >> 1), Math.round(o.y) - sp.height); }
  else { const r = 9 + Math.sin(time * 4) * 1.5; ctx.fillStyle = '#14101a'; ctx.beginPath(); ctx.ellipse(o.x, o.y - 8, r + 1, r * 1.3 + 1, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#7a3ad6'; ctx.beginPath(); ctx.ellipse(o.x, o.y - 8, r, r * 1.3, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#dcc2ff'; ctx.beginPath(); ctx.ellipse(o.x, o.y - 8, r * .5, r * .7, 0, 0, 7); ctx.fill(); if (Math.random() < .3) parts.push({ x: o.x + rand(-8, 8), y: o.y - 8 + rand(-10, 10), vx: 0, vy: -12, t: 0, life: .6, col: '#dcc2ff', size: 1, g: -4 }); }
}

// ---------------- more puzzles ----------------
const STATUE_GOAL = [[0, -3, 0], [3, 0, 3], [0, 3, 2], [-3, 0, 1]]; // offset from the middle, and the way that faces the middle
function turnStatue(s) {
  if (G.puz.statue === 2) { toast('The statues are at peace.'); return; }
  s.dir = (s.dir + 1) % 4; s.pop = time; Snd.stone();
  const ss = G.structs.filter(x => x.k === 'statue');
  if (ss.every(x => x.dir === x.goal)) {
    G.puz.statue = 2; G.stats.puzzles++;
    setTimeout(() => { Snd.puzzle(); banner('Puzzle solved', 'The statues look inward, and the ice gives up a chest'); placeChest(landIdx(ss[0].tx / LS | 0, ss[0].ty / LS | 0), [['artifact', 'frostCharm'], ['orb', 2]], { tx: G.puz.sx, ty: G.puz.sy }); }, 500);
  }
  save();
}
const BELL_NOTES = [523, 659, 784, 988];
let bellPlay = null;
function playTablet() {
  if (G.puz.bell === 2) { toast('The bells already sang their song.'); return; }
  if (!G.puz.seq) G.puz.seq = Array.from({ length: 5 }, () => irand(0, 3));
  G.puz.prog = 0; bellPlay = { i: 0, t: .6 }; toast('Listen to the tune, then ring the bells in the same order.');
}
function ringBell(s, auto) {
  s.ringT = time + .35; Snd.tone(BELL_NOTES[s.bi], .5, 'sine', .08); Snd.tone(BELL_NOTES[s.bi] * 2, .3, 'sine', .02);
  const c = structCenter(s); ring(c.x, c.y - 10, '#fff08a', 12);
  if (auto || G.puz.bell === 2) return;
  if (!G.puz.seq) { toast('Read the old tablet first.'); return; }
  if (G.puz.seq[G.puz.prog || 0] === s.bi) {
    G.puz.prog = (G.puz.prog || 0) + 1;
    if (G.puz.prog >= G.puz.seq.length) {
      G.puz.bell = 2; G.stats.puzzles++;
      const t = G.structs.find(x => x.k === 'tablet');
      setTimeout(() => { Snd.puzzle(); banner('Puzzle solved', 'The sand shifts and a chest rises'); placeChest(landIdx(t.tx / LS | 0, t.ty / LS | 0), [['artifact', 'sunCharm'], ['orb', 2]], { tx: t.tx, ty: t.ty + 1 }); }, 600);
    }
  } else { G.puz.prog = 0; setTimeout(() => { Snd.err(); toast('Wrong note. Start the tune again from the top.'); }, 300); }
  save();
}
function bellTick(dt) {
  if (!bellPlay) return;
  if ((bellPlay.t -= dt) > 0) return;
  const bells = G.structs.filter(s => s.k === 'bell');
  if (bellPlay.i >= G.puz.seq.length || !bells.length) { bellPlay = null; return; }
  const b = bells.find(s => s.bi === G.puz.seq[bellPlay.i]); if (b) ringBell(b, true);
  bellPlay.i++; bellPlay.t = .7;
}

// ---------------- natural disasters ----------------
const bolts = [], meteors = [];
const nowDays = () => G.day + G.clock;
function rollDisaster() { let d = 2; while (Math.random() > .22 && d < 9) d++; G.disAt = Math.floor(nowDays()) + d + rand(.3, .7); }
const disK = k => G && G.dis && G.dis.k === k;
const nearStruct = (k, x, y, r) => G.structs.find(s => s.k === k && Math.hypot(structCenter(s).x - x, structCenter(s).y - y) <= r * T);
function startDisaster(k) {
  const D = DISASTERS[k];
  G.dis = { k, t: D.dur * (1 - Math.min(.6, fx('disShort'))), a: 1, b: .5 }; G.disWarned = 0;
  G.weather = { kind: k === 'meteor' ? 'cloudy' : k === 'acid' ? 'rain' : 'storm', t: D.dur + 4 };
  Snd.siren(); shake(2, .4); banner(D.name, D.desc);
}
function endDisaster(survived) {
  const k = G.dis.k; G.dis = null; rollDisaster(); G.weather = { kind: 'clear', t: 120 };
  if (survived) {
    G.stats.disasters++; const first = !G.stats.disType[k]; G.stats.disType[k] = (G.stats.disType[k] || 0) + 1;
    banner(`You survived the ${DISASTERS[k].name}`, first ? 'A spirit orb drifts down from the sky' : 'The sky calms down');
    if (first) spawnDrop('spiritOrb', 1, G.p.x, G.p.y - 30, true);
    if (Object.keys(DISASTERS).every(d => G.stats.disType[d]) && !G.arts.includes('stormHeart')) setTimeout(() => grantReward(['artifact', 'stormHeart']), 2800);
    if (k === 'blizzard') freeNear(6, irand(4, 7)).forEach(c => growRes(c, 'frostCrystal'));
  }
  save();
}
function randomOwnedNear(r) {
  for (let t = 0; t < 30; t++) { const x = G.p.x + rand(-r, r) * T, y = G.p.y + rand(-r, r) * T; if (owned(Math.floor(x / T), Math.floor(y / T))) return { x, y }; }
  return null;
}
function disasterTick(dt) {
  if (!G.disAt) rollDisaster();
  if (G.dg) return;
  if (!G.dis) {
    if (nowDays() >= G.disAt) { if (landsOwned() >= 3 && G.day >= 3) startDisaster(Object.keys(DISASTERS)[irand(0, 3)]); else rollDisaster(); }
    else if (G.structs.some(s => s.k === 'observatory') && G.disAt - nowDays() < .08 && !G.disWarned) { G.disWarned = 1; notify('The Observatory warns: a natural disaster is coming soon!', 'a_storm'); Snd.siren(); }
    return;
  }
  const d = G.dis; d.t -= dt; d.a -= dt; d.b -= dt;
  if (d.k === 'thunder' && d.a <= 0) {
    d.a = rand(1.8, 3.2);
    let p = randomOwnedNear(8); if (!p) return;
    const rod = nearStruct('lightningRod', p.x, p.y, 6);
    if (rod) { const b = structBase(rod); p = { x: b.x, y: b.y - 32 }; spawnDrop('stormCell', 1, b.x, b.y - 10, true); }
    bolts.push({ x: p.x, y: p.y, t: 0, seed: Math.random() * 1000 }); WX.flash = 1; Snd.thunder(); Snd.boom();
    for (let i = 0; i < 10; i++) puff(p.x, p.y, i % 2 ? '#ffe27a' : '#ffffff', 60, .5, 2);
    if (!rod) {
      const k = Math.floor(p.y / T) * WT + Math.floor(p.x / T); if (G.res[k]) breakRes(k);
      if (Math.hypot(p.x - G.p.x, p.y - G.p.y) < 20 && !fx('stormproof')) hurtPlayer(2, p.x, p.y);
    }
  }
  if (d.k === 'blizzard') {
    const warm = fx('frostproof') || nearStruct('hearth', G.p.x, G.p.y, 5);
    if (!warm) { G.slowT = .2; G.energy = Math.max(0, G.energy - 1.2 * dt); if (!d.told) { d.told = 1; toast('Freezing! Build a Hearth and stand near it.'); } }
  }
  if (d.k === 'meteor' && d.a <= 0) { d.a = rand(.9, 1.8); const p = randomOwnedNear(7); if (p) meteors.push({ x: p.x, y: p.y, t: 0 }); }
  if (d.k === 'acid') {
    const dry = fx('acidproof') || nearStruct('canopy', G.p.x, G.p.y, 3);
    if (!dry && d.b <= 0) { d.b = 5; hurtPlayer(1, G.p.x, G.p.y - 20); if (!d.told) { d.told = 1; toast('The rain burns! Shelter under a Canopy.'); } }
    if ((d.c = (d.c || 0) + dt) > 8) { d.c = 0; for (const s of G.structs) if (s.k === 'canopy') { const b = structBase(s); spawnDrop('acid', 1, b.x, b.y - 4); } }
  }
  if (d.t <= 0) endDisaster(true);
}
function meteorTick(dt) {
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i]; m.t += dt; if (m.t < 1.3) continue;
    meteors.splice(i, 1);
    const dish = nearStruct('starDish', m.x, m.y, 6);
    if (dish) { const b = structBase(dish); beams.push({ x1: b.x, y1: b.y - 24, x2: b.x, y2: b.y - 80, t: 0, c: '#ffd23f' }); spawnDrop('stardust', Math.random() < fx('dustBonus') ? 4 : 2, b.x, b.y - 8, true); Snd.zap(); continue; }
    shake(3, .2); Snd.boom(); ring(m.x, m.y, '#ff7a2e', 24); ring(m.x, m.y, '#ffffff', 14);
    for (let j = 0; j < 18; j++) puff(m.x, m.y, ['#ff7a2e', '#ffd23f', '#4a3a38'][j % 3], 80, .6, 2);
    if (Math.hypot(m.x - G.p.x, m.y - G.p.y) < 22) hurtPlayer(2, m.x, m.y);
    const tx = Math.floor(m.x / T), ty = Math.floor(m.y / T), k = ty * WT + tx;
    if (G.res[k]) breakRes(k);
    if (!occ[k] && owned(tx, ty) && Math.random() < .4) growRes(k, 'meteoriteRock'); else spawnDrop('stardust', 1, m.x, m.y);
  }
  for (let i = bolts.length - 1; i >= 0; i--) if ((bolts[i].t += dt) > .35) bolts.splice(i, 1);
}
function drawDisaster() {
  for (const m of meteors) {
    const p = Math.min(1, m.t / 1.3), r = Math.round(3 + p * 7);
    ctx.fillStyle = `rgba(29,20,36,${.2 + p * .35})`; ctx.beginPath(); ctx.ellipse(m.x, m.y, r, r * .5, 0, 0, 7); ctx.fill();
    const mx = m.x - (1 - p) * 110, my = m.y - (1 - p) * 170;
    ctx.fillStyle = 'rgba(255,180,90,.5)'; for (let i = 1; i < 6; i++) ctx.fillRect(Math.round(mx - i * 4), Math.round(my - i * 6), 3, 3);
    ctx.drawImage(Art.spr.meteor, Math.round(mx) - 6, Math.round(my) - 6);
  }
}
function drawBolts() {
  for (const b of bolts) {
    const a = 1 - b.t / .35; ctx.globalAlpha = a;
    let x = b.x, y = b.y - 200, s = b.seed;
    while (y < b.y) { const ny = Math.min(b.y, y + 12), nx = b.x + Math.sin(s += 1.7) * 8 * (1 - (ny - (b.y - 200)) / 200); ctx.fillStyle = '#ffffff'; for (let i = 0; i <= 6; i++) ctx.fillRect(Math.round(x + (nx - x) * i / 6) - 1, Math.round(y + (ny - y) * i / 6), 3, 2); ctx.fillStyle = '#ffe27a'; for (let i = 0; i <= 6; i++) ctx.fillRect(Math.round(x + (nx - x) * i / 6), Math.round(y + (ny - y) * i / 6), 1, 2); x = nx; y = ny; }
    ctx.globalAlpha = 1;
  }
}
function disasterOverlay() {
  if (!G.dis) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (G.dis.k === 'blizzard') { ctx.fillStyle = `rgba(230,240,255,${.22 + Math.sin(time * .7) * .05})`; ctx.fillRect(0, 0, W, H); }
  if (G.dis.k === 'acid') { ctx.fillStyle = 'rgba(120,200,40,.1)'; ctx.fillRect(0, 0, W, H); }
  if (G.dis.k === 'meteor') { ctx.fillStyle = 'rgba(255,110,60,.08)'; ctx.fillRect(0, 0, W, H); }
}

// ---------------- what tapping new buildings does, and how they look ----------------
function interact2(s) {
  const kd = STRUCTS[s.k].kind;
  if (farInteract(s)) return true;
  if (lifeInteract(s)) return true;
  if (kd === 'statue') { turnStatue(s); return true; }
  if (kd === 'bell') { ringBell(s); return true; }
  if (kd === 'tablet') { playTablet(); return true; }
  if (kd === 'dungeon') { openStation('dungeon', s); return true; }
  return false;
}
function sprKey(s) {
  const fk = farSprKey(s); if (fk) return fk;
  if (s.k === 'rune') return s.on ? 'runeOn' : 'rune';
  if (s.k === 'chest') return s.opened ? 'chestOpen' : 'chest';
  if (s.k === 'statue') return 'statue' + s.dir;
  if (s.k === 'bell') return s.ringT > time ? 'bellOn' : 'bell';
  return s.k;
}
// found structures (dungeons and puzzles) take on the look of the land they're in
const _baseSprKey = sprKey;
sprKey = function (s) {
  if (s.k === 'shop') return s.who ? shopSprite(s.who) : 'shop';
  const k = _baseSprKey(s);
  if (!s.found && !['dungeon', 'rune', 'statue', 'bell', 'tablet', 'brazier', 'chest', 'puzzleSign'].includes(s.k)) return k;
  const b = s.bk || (s.bk = landOfTile(s.tx, s.ty).b), v = k + '_' + b;
  return Art.spr[v] ? v : k;
};
function structExtra(s, bx, by, sp) {
  farExtra(s, bx, by, sp);
  if (s.k === 'witchHut') { const w = Chars.get('witch', 'front', Math.floor(time * 2) % 2 ? 0 : 2, 'witchhat'); ctx.drawImage(w, bx + 22, by - w.height + 2); if (Math.random() < .05) parts.push({ x: bx - 9, y: by - sp.height + 2, vx: rand(-3, 3), vy: -14, t: 0, life: 1.6, col: '#9eff8f', size: 2, g: -3, smoke: 1 }); }
  if (s.k === 'cauldron' && Math.random() < .12) parts.push({ x: bx + rand(-8, 8), y: by - 18, vx: 0, vy: -14, t: 0, life: .9, col: Math.random() < .5 ? '#9eff8f' : '#c8ff9a', size: 2, g: -4 });
  if (s.k === 'dungeon' && Math.random() < .08) parts.push({ x: bx + rand(-6, 6), y: by - 10, vx: 0, vy: -10, t: 0, life: .8, col: '#b884ff', size: 1, g: -3 });
  if (s.k === 'fuser' && Math.random() < .1) parts.push({ x: bx + rand(-10, 10), y: by - 24, vx: 0, vy: -8, t: 0, life: .8, col: '#7fd0ff', size: 1, g: -2 });
  if (s.k === 'hearth' && Math.random() < .2) parts.push({ x: bx + rand(-5, 5), y: by - 6, vx: rand(-4, 4), vy: -18, t: 0, life: .6, col: '#ffb347', size: 1, g: -6 });
}

// ---------------- per frame ----------------
function extraTick(dt) {
  wandCD -= dt;
  buffTick(dt); critterTick(dt); bellTick(dt); meteorTick(dt); disasterTick(dt); farTick(dt); lifeTick(dt);
  if (G.dg) dgTick(dt);
  // where a land spawns something special (called from landExtras)
}
// buff chips under the energy bar
function buffHud() {
  const html = Object.entries(G.buffs || {}).map(([k, t]) => `<span class="buff">${img(BUFF_ICON[k])}<b>${Math.ceil(t)}</b></span>`).join('');
  setHTML('buffs', html);
  let d = '';
  if (G.dis) d = `<span class="dis on">${img(DISASTERS[G.dis.k].icon)}${DISASTERS[G.dis.k].name} <b>${Math.ceil(G.dis.t)}s</b></span>`;
  else if (G.structs.some(s => s.k === 'observatory') && G.disAt) { const days = G.disAt - nowDays(); d = `<span class="dis">${img('a_storm')}Next disaster ${days < 1 ? `in ${Math.ceil(days * DATA.DAY_LEN / 60)} min` : `in ${Math.floor(days)} day${Math.floor(days) > 1 ? 's' : ''}`}</span>`; }
  setHTML('disChip', d);
}
