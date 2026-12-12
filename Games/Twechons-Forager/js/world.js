// Twechon Isles — round 5: enemies, bosses and combat, defences, mining rods, shapes, puzzles, treasure chests and the hotbar.
const foes = [], shots = [], beams = [];
let foeClock = 0, regenT = 0, combatT = 99, bossLanding = 0;
const SHADOW_SKINS = ['shadowVerzee', 'shadowMender', 'shadowSticky'];
const defOf = f => f.boss ? BOSSES[f.k] : ENEMIES[f.k];

// ---------------- spawning ----------------
function foeKinds(b) {
  const night = isNight(), n = landsOwned(), out = [];
  for (const [k, e] of Object.entries(ENEMIES)) {
    if (e.where.includes(b)) out.push(k);
    else if (night && e.night && e.night.includes(b)) out.push(k);
    else if (!night && e.night && e.night.includes(b) && n >= 2 && Math.random() < .35) out.push(k); // the odd goo by day too
    else if (night && e.nightAll && n >= e.nightAll && b !== 'winter') out.push(k);
  }
  return out;
}
const warded = (x, y) => G.structs.some(s => (s.k === 'ward' || s.k === 'voidObelisk') && Math.hypot((s.tx + .5) * T - x, (s.ty + .5) * T - y) < (s.k === 'ward' ? 6 : 10) * T);
// far-land enemies hit softer with the Void Ward skill
const foeDmg = (e, n) => e.where && e.where.some(b => FAR.includes(b)) ? Math.max(1, Math.round(n * (1 - fx('voidResist')))) : n;
function spawnFoes() {
  if (G.dg) return;
  const cap = Math.min(12, 2 + landsOwned());
  if (foes.filter(f => !f.boss).length >= cap) return;
  const plx = G.p.x / (LS * T) | 0, ply = G.p.y / (LS * T) | 0, cand = [];
  G.lands.forEach((l, i) => {
    if (!l.o) return; const lx = i % GW, ly = i / GW | 0;
    if (Math.abs(lx - plx) > 1 || Math.abs(ly - ply) > 1) return;
    const ks = foeKinds(l.b); if (ks.length) cand.push([i, ks]);
  });
  if (!cand.length) return;
  const [i, ks] = cand[irand(0, cand.length - 1)];
  if (foes.filter(f => !f.boss && f.land === i).length >= (G.lands[i].b === 'gloom' ? 3 : 2)) return;
  const lx = i % GW, ly = i / GW | 0;
  for (let tries = 0; tries < 12; tries++) {
    const tx = lx * LS + irand(1, LS - 2), ty = ly * LS + irand(1, LS - 2), x = (tx + .5) * T, y = (ty + .7) * T;
    if (!walkable(tx, ty) || Math.hypot(x - G.p.x, y - G.p.y) < 110 || warded(x, y)) continue;
    const k = ks[irand(0, ks.length - 1)];
    if (Math.random() > (ENEMIES[k].spawn ?? 1)) return; // some enemies (goos) only turn up some of the time
    makeFoe(k, x, y, i); return;
  }
}
function makeFoe(k, x, y, land, boss) {
  const e = boss ? BOSSES[k] : ENEMIES[k];
  const f = { k, x, y, hp: e.hp, max: e.hp, land, boss: !!boss, t: 0, cd: 1, kbx: 0, kby: 0, dir: 1, hopT: rand(.2, 1), air: 0, z: 0, born: time, flash: 0, wander: rand(0, 6), r: boss ? 12 : 0, act: 2 };
  if (!boss) { f.skin = e.look === 'shadow' ? SHADOW_SKINS[irand(0, 2)] : e.look; f.night = !e.where.includes(G.lands[land]?.b) && isNight(); } // only night-time spawns melt away at dawn (the odd goo that turns up by day stays)
  foes.push(f);
  for (let i = 0; i < 10; i++) puff(x, y - 6, f.k === 'shadow' || f.k === 'hollow' ? '#b884ff' : f.k === 'magmaGoo' ? '#ff7a2e' : '#9eff8f', 30, .5, 2);
  return f;
}

// ---------------- moving ----------------
function foeMove(f, dx, dy) {
  const ok = (x, y) => walkable(Math.floor(x / T), Math.floor(y / T));
  let moved = false;
  if (ok(f.x + dx, f.y)) { f.x += dx; moved = true; }
  if (ok(f.x, f.y + dy)) { f.y += dy; moved = true; }
  return moved;
}
function foeTick(f, dt) {
  const e = defOf(f);
  f.t += dt; f.flash -= dt; f.cd -= dt; f.slowT = (f.slowT || 0) - dt;
  const sm = f.slowT > 0 ? .45 : 1; // frost wand
  if (Math.abs(f.kbx) + Math.abs(f.kby) > 2) { foeMove(f, f.kbx * dt, f.kby * dt); f.kbx *= Math.pow(.002, dt); f.kby *= Math.pow(.002, dt); }
  if (f.dying !== undefined) { f.dying += dt; return; }
  if (f.night && !isNight() && f.t > 1) { f.dying = 0; for (let i = 0; i < 8; i++) puff(f.x, f.y - 8, '#b884ff', 26, .6, 2); return; }
  const pdx = G.p.x - f.x, pdy = G.p.y - f.y, pd = Math.hypot(pdx, pdy) || 1;
  const lu = !f.boss && !G.dg && pd > 40 ? lureNear('monster', f.x, f.y) : null; // a Stink Lure pulls it away, unless you're right next to it
  const dx = lu ? lu.x - f.x : pdx, dy = lu ? lu.y - f.y : pdy, d = lu ? Math.hypot(dx, dy) || 1 : pd;
  const chase = lu ? d > 12 : d < (f.boss ? 400 : 120);
  if (f.boss) bossAI(f, dt, dx, dy, d);
  else if (e.hop) { // goos hop in short bursts
    f.hopT -= dt;
    if (f.hopT <= 0 && f.air <= 0) {
      f.hopT = rand(1.5, 2.2); f.air = .38; // full-speed hops, with longer rests between them
      const a = chase ? Math.atan2(dy, dx) + rand(-.3, .3) : rand(0, Math.PI * 2);
      f.hx = Math.cos(a); f.hy = Math.sin(a); if (Math.abs(f.hx) > .2) f.dir = Math.sign(f.hx);
      if (chase && d < 140) Snd.squish();
    }
    if (f.air > 0) { f.air -= dt; const s = e.speed * 2.4 * dt * sm; foeMove(f, f.hx * s, f.hy * s); f.z = Math.sin(Math.max(0, f.air) / .38 * Math.PI) * 6; if (f.air <= 0) { f.z = 0; f.land2 = time; } }
  } else if (e.still) { f.walking = false; if (Math.abs(dx) > 2) f.dir = Math.sign(dx); } // snappers stay rooted
  else { // walkers: chase, or amble about
    let mx = 0, my = 0;
    if (f.detour > 0) { f.detour -= dt; mx = f.wx; my = f.wy; } // walking round a tree or a rock
    else if (chase && e.keep && d < e.keep) { mx = -dx / d; my = -dy / d; } // aliens keep their distance and shoot
    else if (chase && e.keep && d < e.keep + 20) { mx = -dy / d * .6; my = dx / d * .6; }
    else if (chase) { mx = dx / d; my = dy / d; }
    else { f.wander -= dt; if (f.wander <= 0) { f.wander = rand(1.5, 3); const a = rand(0, Math.PI * 2); f.wx = Math.random() < .35 ? 0 : Math.cos(a); f.wy = Math.random() < .35 ? 0 : Math.sin(a); } mx = f.wx || 0; my = f.wy || 0; }
    const s = e.speed * (chase ? 1 : .45) * dt * sm;
    const ox = f.x, oy = f.y; foeMove(f, mx * s, my * s);
    f.walking = Math.hypot(f.x - ox, f.y - oy) > s * .3;
    if (chase && !f.walking && !(f.detour > 0)) { f.stuck = (f.stuck || 0) + dt; if (f.stuck > .3) { f.stuck = 0; f.detour = .7; const side = Math.random() < .5 ? 1 : -1; f.wx = -my * side; f.wy = mx * side; } } else if (f.walking) f.stuck = 0;
    if (Math.abs(mx) > .2) f.dir = Math.sign(mx);
  }
  // voidlings blink next to you
  if (e.blink && chase && !lu && f.dying === undefined) {
    f.bk = (f.bk ?? rand(2, 4)) - dt;
    if (f.bk <= 0) {
      f.bk = rand(3.5, 5.5);
      for (let t = 0; t < 10; t++) { const a = rand(0, Math.PI * 2), nx = G.p.x + Math.cos(a) * 34, ny = G.p.y + Math.sin(a) * 26; if (G.dg ? dgWalk(Math.floor(nx / T), Math.floor(ny / T)) : walkable(Math.floor(nx / T), Math.floor(ny / T))) { for (let i = 0; i < 8; i++) puff(f.x, f.y - 8, '#2a1a3e', 36, .5, 2); f.x = nx; f.y = ny; f.cd = Math.max(f.cd, .5); for (let i = 0; i < 8; i++) puff(f.x, f.y - 8, '#e07bff', 36, .5, 2); Snd.orb(); break; } }
    }
  }
  // snappers and aliens shoot
  if (e.shoot && pd < 140 && f.dying === undefined) {
    f.sh = (f.sh ?? rand(1, 2)) - dt;
    if (f.sh <= 0) {
      f.sh = e.shoot.every * rand(.85, 1.15); const a = Math.atan2(G.p.y - 10 - (f.y - 10), pdx);
      shots.push({ x: f.x + f.dir * 4, y: f.y - 10, vx: Math.cos(a) * e.shoot.speed, vy: Math.sin(a) * e.shoot.speed, t: 0, life: 2, dmg: foeDmg(e, e.shoot.dmg), foe: 1, col: e.shoot.col });
      Snd.zap();
    }
  }
  // touching the player hurts
  if (pd < 11 + f.r && f.cd <= 0 && f.z < 3) { const hp0 = G.hp; hurtPlayer(f.boss ? e.dmg : foeDmg(e, e.dmg), f.x, f.y); f.cd = e.hitGap || 1; if (G.hp < hp0 && fx('thorns') && f.dying === undefined) hitFoe(f, fx('thorns'), G.p.x, G.p.y); }
}

// ---------------- bosses ----------------
function bossAI(f, dt, dx, dy, d) {
  const e = BOSSES[f.k], sm = f.slowT > 0 ? .45 : 1;
  if (f.k === 'gooKing') {
    f.hopT -= dt;
    if (f.hopT <= 0 && f.air <= 0) { f.hopT = 1.25; f.air = .6; const a = Math.atan2(dy, dx); f.hx = Math.cos(a); f.hy = Math.sin(a); f.dir = Math.sign(f.hx) || 1; }
    if (f.air > 0) {
      f.air -= dt; const s = e.speed * 2.6 * dt * sm; foeMove(f, f.hx * s, f.hy * s); f.z = Math.sin(Math.max(0, f.air) / .6 * Math.PI) * 16;
      if (f.air <= 0) { // landing: shockwave, and sometimes a few little goos
        f.z = 0; shake(3, .2); Snd.boom(); ring(f.x, f.y, '#9eff8f', 36); ring(f.x, f.y, '#ffffff', 24);
        for (let i = 0; i < 12; i++) puff(f.x, f.y, '#7bdc69', 60, .5, 2);
        if (d < 40) hurtPlayer(2, f.x, f.y);
        if (++bossLanding % 3 === 0 && foes.filter(g => g.k === 'goo').length < 6) for (let i = 0; i < 2; i++) makeFoe('goo', f.x + rand(-20, 20), f.y + rand(-10, 10), f.land);
      }
    }
  } else { // The Hollow: drifts, blinks next to you, sprays orbs
    if (d > 30) foeMove(f, dx / d * e.speed * dt * sm, dy / d * e.speed * dt * sm);
    f.dir = Math.sign(dx) || 1;
    f.tp = (f.tp ?? 5) - dt; f.orb = (f.orb ?? 3) - dt;
    if (f.tp <= 0) {
      f.tp = rand(4, 6);
      for (let i = 0; i < 10; i++) puff(f.x, f.y - 16, '#2a1a3e', 40, .6, 3);
      for (let t = 0; t < 10; t++) { const a = rand(0, Math.PI * 2), nx = G.p.x + Math.cos(a) * 64, ny = G.p.y + Math.sin(a) * 50; if (walkable(Math.floor(nx / T), Math.floor(ny / T))) { f.x = nx; f.y = ny; break; } }
      for (let i = 0; i < 10; i++) puff(f.x, f.y - 16, '#e07bff', 40, .6, 2);
      Snd.orb();
    }
    if (f.orb <= 0) {
      f.orb = f.hp < f.max / 2 ? 2.2 : 3.2; const n = f.hp < f.max / 2 ? 14 : 10, off = rand(0, 1);
      for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2; shots.push({ x: f.x, y: f.y - 18, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, t: 0, life: 3, dmg: 2, foe: 1 }); }
      Snd.orb();
    }
  }
}
// each time you beat a boss, its next offering costs half again as much (so bosses can't be farmed for cheap)
const bossOffer = k => { const o = {}, m = 1 + .5 * (G.stats.bosses[k] || 0); for (const [i, n] of Object.entries(BOSSES[k].offer)) o[i] = Math.ceil(n * m); return o; };
function summonBoss(s) {
  const B = BOSSES[STRUCTS[s.k].boss];
  if (foes.some(f => f.boss)) { toast('A boss is already awake!'); Snd.err(); return; }
  const offer = bossOffer(STRUCTS[s.k].boss);
  if (!hasAll(offer)) { Snd.err(); return; }
  takeAll(offer); closeUI();
  const c = structBase(s), land = landIdx(s.tx / LS | 0, s.ty / LS | 0);
  Snd.roar(); shake(4, .8); banner(B.name, 'has awoken!');
  for (let i = 0; i < 30; i++) puff(c.x, c.y - 10, s.k === 'gooAltar' ? '#9eff8f' : '#b884ff', 80, 1, 3);
  setTimeout(() => { const f = makeFoe(STRUCTS[s.k].boss, c.x, c.y + 26, land, true); f.cd = 1.5; }, 900);
}

// ---------------- fighting ----------------
function foeAt(wx, wy) {
  let best = null;
  for (const f of foes) { if (f.dying !== undefined) continue; const h = f.boss ? 40 : 24; if (Math.abs(wx - f.x) < 10 + f.r && wy > f.y - h - f.z && wy < f.y + 5) best = f; }
  return best;
}
function nearestFoe(r) {
  let best = null, bd = r;
  for (const f of foes) { if (f.dying !== undefined) continue; const d = Math.hypot(f.x - G.p.x, f.y - G.p.y) - f.r; if (d < bd) { bd = d; best = f; } }
  return best;
}
function attack(f) {
  if (swingCD > 0) return;
  swingCD = .42 * (1 - Math.min(.5, fx('swingFast'))); swingT = 0; swingWep = toolKind() === 'pick' ? false : true; faceToward(f.x, f.y - 8); Snd.swish();
  G.energy = Math.max(0, G.energy - .5 * Math.max(.3, 1 - fx('thrift')));
  const crit = Math.random() < fx('crit'); if (crit) float('Crit!', f.x, f.y - 30, '#ffd23f');
  hitFoe(f, weaponDmg() * (crit ? 2 : 1), G.p.x, G.p.y);
  if (fx('sweep') && toolKind() === 'sword') for (const g of foes) if (g !== f && g.dying === undefined && Math.hypot(g.x - f.x, g.y - f.y) < 30) hitFoe(g, weaponDmg() * .5, G.p.x, G.p.y); // Sweeping Edge
  if (toolKind() === 'pick' && !G.hint5) { G.hint5 = 1; toast('Pickaxes are weak in a fight. Forge a sword at the Anvil.'); }
}
let armorMsgT = 0;
function hitFoe(f, d, sx, sy, knock = 1) {
  if (f.dying !== undefined) return;
  if ((f.boss || f.guard) && fx('bossBane')) d = Math.round(d * (1 + fx('bossBane')));
  if (fx('rage') && G.hp <= 4) d = Math.round(d * (1 + fx('rage')) * 100) / 100; // Berserker
  const ar = defOf(f)?.armor || 0, raw = d; if (ar) d = Math.max(1, d - ar); // armor takes a flat bite out of every hit
  if (ar && d <= raw / 2 && armorMsgT <= time) { armorMsgT = time + 8; toast(`${defOf(f).name} is armored (${ar}). A stronger weapon cuts through.`); }
  f.hp -= d; f.flash = .1; combatT = 0;
  const a = Math.atan2(f.y - sy, f.x - sx), kb = (f.boss ? 25 : e0(f).still ? 0 : 150) * knock; f.kbx = Math.cos(a) * kb; f.kby = Math.sin(a) * kb;
  float(String(+d.toFixed(2)), f.x + rand(-4, 4), f.y - (f.boss ? 44 : 24), ar && d <= raw / 2 ? '#9aa0b3' : d >= 8 ? '#ffd23f' : '#ffffff');
  for (let i = 0; i < 5; i++) puff(f.x, f.y - 8, f.k.includes('oo') ? '#9eff8f' : f.k === 'sandyStick' ? '#e6c271' : '#b884ff', 40, .4, 1);
  Snd.hitFoe(); shake(.9, .05);
  if (f.hp <= 0) killFoe(f);
}
const e0 = defOf;
function killFoe(f) {
  const i = foes.indexOf(f); if (i >= 0) foes.splice(i, 1);
  const e = defOf(f);
  // gummy bears split into two little ones
  if (!f.boss && e.split && !f.mini) for (const s of [-1, 1]) { const m = makeFoe(f.k, f.x + s * 7, f.y, f.land); m.mini = 1; m.scale = .65; m.hp = m.max = Math.ceil(f.max / 3); m.night = f.night; m.dg = f.dg; m.cd = .8; }
  for (let j = 0; j < (f.boss ? 40 : 14); j++) puff(f.x, f.y - 10, ['#ffffff', f.k === 'magmaGoo' ? '#ff7a2e' : f.k.includes('oo') || f.k === 'gooKing' ? '#7bdc69' : '#b884ff'][j % 2], f.boss ? 90 : 55, .7, 2);
  ring(f.x, f.y - 6, '#ffffff', f.boss ? 40 : 14); Snd.foeDie();
  G.stats.kills[f.k] = (G.stats.kills[f.k] || 0) + 1;
  addXP(e.xp, f.x, f.y);
  if (!f.boss) {
    if (f.mini && Math.random() < .5) return;
    for (const [id, a, b, ch = 1] of e.drops) if (Math.random() < ch) for (let n = boostN(irand(a, b), f.x, f.y - 6); n > 0; n--) spawnDrop(id, 1, f.x, f.y - 6);
    if (Math.random() < e.coin * COIN_LUCK * (1 + fx('coinDrop'))) spawnDrop('coin', irand(1, 3), f.x, f.y - 6);
    if (Math.random() < fx('lootBonus') && e.drops[0]) spawnDrop(e.drops[0][0], 1, f.x, f.y - 6);
    if (Math.random() < fx('orbDrop')) spawnDrop('spiritOrb', 1, f.x, f.y - 6);
    if (Math.random() < fx('lifesteal') && G.hp < maxHP()) { G.hp++; float('+0.5 heart', G.p.x, G.p.y - 40, '#ff9aa6'); }
    return;
  }
  // boss: crowns, artifacts, spirit orbs and a shower of coins
  shake(5, .6); G.stats.bosses[f.k] = (G.stats.bosses[f.k] || 0) + 1;
  for (let n = G.stats.bosses[f.k] === 1 ? 3 : Math.random() < .35 ? 1 : 0; n > 0; n--) spawnDrop('spiritOrb', 1, f.x, f.y - 10, true);
  for (let n = 0; n < 12; n++) spawnDrop('coin', Math.ceil(e.coins / 12), f.x, f.y - 10, true);
  const first = G.stats.bosses[f.k] === 1;
  setTimeout(() => { if (first) e.reward.forEach((rw, j) => setTimeout(() => grantReward(rw), j * 2600)); else banner(`${e.name} defeated`, 'Its treasure was already yours. Take the coins.'); }, 600);
  for (const g of foes) if (g.k === 'goo' && !g.night) g.dying = 0;
  save();
}
function hurtPlayer(d, sx, sy) {
  if (G.iT > 0 || G.hp <= 0 || (SBX() && G.sbx && G.sbx.god)) return;
  if (Math.random() < fx('dodge')) { G.iT = .4; float('Dodge!', G.p.x, G.p.y - 40, '#8fe6fb'); return; }
  const S = SHIELDS[G.shield] || SHIELDS.none;
  if (S.block && Math.random() < S.block) { G.iT = .5; float('Blocked!', G.p.x, G.p.y - 40, '#dde2ec'); Snd.tone(900, .05, 'square', .05, -.4); Snd.tone(420, .08, 'triangle', .05); for (let i = 0; i < 6; i++) puff(G.p.x - (G.dir || 1) * 6, G.p.y - 10, '#ffffff', 40, .3, 1); return; }
  const n = Math.max(1, Math.round(d * (1 - Math.min(.6, fx('defense'))) * (1 - S.def)));
  G.hp -= n; G.iT = .9; G.hurtT = .12; combatT = 0; regenT = 0;
  const a = Math.atan2(G.p.y - sy, G.p.x - sx); moveBy(Math.cos(a) * 9, Math.sin(a) * 9);
  shake(2.6, .16); Snd.hurt(); float(`-${n / 2}`, G.p.x, G.p.y - 40, '#ff6a7a');
  const v = $('hurtFx'); v.classList.remove('on'); void v.offsetWidth; v.classList.add('on');
  if (G.hp <= 0 && fx('revive') && G.reviveDay !== G.day) { G.hp = 2; G.reviveDay = G.day; G.iT = 2; banner('Second Chance', 'You held on with one heart'); Snd.level(); return; }
  if (G.hp <= 0) die();
}
// fainting drops a tenth of your coins and about a third of every stack in a Lost Bag where you fell
function die() {
  const loss = Math.floor(G.coins * .1), items = {};
  for (const s of G.inv) { if (isToolItem(s.id)) continue; const n = Math.floor(s.n * .3); if (n) items[s.id] = (items[s.id] || 0) + n; } // tools stay with you
  for (const [id, n] of Object.entries(items)) take(id, n);
  const at = G.dg ? { x: (G.dg.tx + 1) * T, y: (G.dg.ty + 2) * T + 6 } : { x: G.p.x, y: G.p.y };
  const lostBefore = !!G.lost;
  G.lost = (loss || Object.keys(items).length) ? { x: at.x, y: at.y, coins: loss, items, day: G.day, armed: 0 } : null;
  G.coins -= loss; G.stats.deaths++; G.dead = { loss };
  closeUI(); keys.clear(); ptr.down = false; Snd.death(); save();
  const stacks = Object.keys(items).length;
  $('overLoss').textContent = G.lost ? `You dropped ${loss ? `${loss} coin${loss > 1 ? 's' : ''}` : ''}${loss && stacks ? ' and ' : ''}${stacks ? `some of ${stacks} item${stacks > 1 ? 's' : ''}` : ''}. They wait in a Lost Bag where you fell.${lostBefore ? ' (Your older Lost Bag is gone.)' : ''}` : 'You had nothing to drop.';
  $('overDay').textContent = `Day ${G.day} · Level ${G.lvl} · fainted ${G.stats.deaths} time${G.stats.deaths > 1 ? 's' : ''}`;
  $('overBtn').hidden = true; $('over').hidden = false; $('over').classList.remove('on'); void $('over').offsetWidth; $('over').classList.add('on');
  setTimeout(() => { $('overBtn').hidden = false; $('overBtn').focus(); }, 3000);
}
function respawn() {
  if (!G.dead) return;
  $('over').hidden = true; G.dead = null;
  foes.length = 0; shots.length = 0;
  G.dg = null; dgObjs.length = 0;
  const bed = bedSpot(); // wake up in your bed if you have one
  if (bed) { G.p.x = bed.x; G.p.y = bed.y; } else { G.p.x = (START[0] * LS + LS / 2) * T; G.p.y = (START[1] * LS + LS / 2) * T + 4; }
  G.hp = maxHP(); G.energy = Math.max(G.energy, maxEnergy() / 2); G.iT = 2;
  pending = null; walkTo = null; keys.clear(); ptr.down = false;
  if (G.lost) { delete G.lost.shown; G.lost.armed = 0; }
  snapCam(); Snd.level(); toast((bed ? 'You woke up in bed.' : 'You woke up at home.') + (G.lost ? ' Your Lost Bag waits where you fainted.' : ''));
  save();
}
$('overBtn').addEventListener('click', respawn);

// ---------------- puzzles, chests ----------------
function clearTile(tx, ty) { const k = ty * WT + tx; if (G.res[k]) { delete G.res[k]; occ[k] = 0; } }
function putStruct(k, tx, ty, extra) {
  const { w, h } = sz(k);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!owned(tx + x, ty + y) || occAt(tx + x, ty + y) > 0) return null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) clearTile(tx + x, ty + y); const s = Object.assign({ k, tx, ty, q: [], t: 0, born: time }, extra);
  G.structs.push(s); rebuildOcc(); return s;
}
// what a newly bought land might hold: puzzles first, then the witch, the Altar of Hearts, dungeons and chests
function landExtras(i) {
  const b = G.lands[i].b, cx = (i % GW) * LS + 6, cy = (i / GW | 0) * LS + 6;
  const say = (t, m) => setTimeout(() => banner(t, m), 2600);
  if (farExtras(i)) return;
  if (b === 'gloom' && !G.puz.rune) {
    G.puz.rune = 1;
    const pts = [[0, -3], [3, -1], [2, 3], [-2, 3], [-3, -1]];
    let ons = pts.map(() => Math.random() < .5); if (ons.every(Boolean)) ons[0] = false;
    pts.forEach(([x, y], j) => putStruct('rune', cx + x, cy + y, { ri: j, on: ons[j] }));
    say('Strange runes', 'Light all five rune stones in the marsh');
  } else if (b === 'volcano' && !G.puz.brazier) {
    G.puz.brazier = 1;
    for (const [x, y] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) putStruct('brazier', cx + x, cy + y, { litT: 0 });
    say('Cold braziers', 'Light all four braziers at once (2 coal each)');
  } else if (b === 'winter' && !G.puz.statue) {
    G.puz.statue = 1; G.puz.sx = cx; G.puz.sy = cy;
    let dirs; do { dirs = STATUE_GOAL.map(() => irand(0, 3)); } while (dirs.every((d, j) => d === STATUE_GOAL[j][2]));
    STATUE_GOAL.forEach(([x, y, goal], j) => putStruct('statue', cx + x, cy + y, { dir: dirs[j], goal }));
    say('Frozen statues', 'Turn all four statues to face the middle');
  } else if (b === 'desert' && !G.puz.bell) {
    G.puz.bell = 1;
    putStruct('tablet', cx, cy - 1);
    [[-3, 2], [-1, 3], [1, 3], [3, 2]].forEach(([x, y], j) => putStruct('bell', cx + x, cy + y, { bi: j }));
    say('Singing bells', 'Read the old tablet, then ring the bells in the same order');
  } else if (b === 'gloom' && !G.puz.witch) {
    G.puz.witch = 1; putStruct('witchHut', cx - 1, cy - 1);
    say("A witch's hut", 'Someone in the marsh wants to trade');
  } else if (b === 'volcano' && !G.puz.heartAltar) {
    G.puz.heartAltar = 1; putStruct('heartAltar', cx, cy, { found: 1 });
    say('Altar of Hearts', 'Give up a heart for a gift');
  } else if (b === 'grass' && placeGrassFind(i)) {
    // a Wishing Well, picnic, cart, fairy ring or wild hive (see meadow.js)
  } else if (shopDue() && spawnShop(i, cx, cy)) {
    // a traveller opened a shop here (see shops.js)
  } else if (b !== 'grass' && G.bought >= 3 && Math.random() < .35 || G.bought % 5 === 0 && G.bought >= 5) {
    if (putStruct('dungeon', cx, cy)) say('Dungeon gate', 'Stairs lead down into the dark');
  } else if (Math.random() < Math.min(.85, .35 * (1 + fx('chestFind')))) placeChest(i);
}
function placeChest(i, loot, near) {
  const lx = (i % GW) * LS, ly = (i / GW | 0) * LS;
  for (let t = 0; t < 30; t++) {
    const tx = near ? near.tx + irand(-1, 1) : lx + irand(2, LS - 3), ty = near ? near.ty + irand(-1, 1) : ly + irand(2, LS - 3);
    const s = putStruct('chest', tx, ty, { loot: loot || null }); if (s) { for (let j = 0; j < 12; j++) puff((tx + .5) * T, (ty + .5) * T, '#ffd23f', 40, .6, 2); return s; }
  }
  return null;
}
const CHEST_POOL = [['wood', 6, 14, 0], ['stone', 6, 14, 0], ['coal', 3, 8, 0], ['ironBar', 2, 4, 1], ['copperBar', 2, 4, 2], ['goldBar', 1, 3, 3], ['crystal', 1, 3, 4], ['silverBar', 2, 3, 5], ['amethyst', 1, 2, 6], ['bones', 4, 8, 3], ['ember', 2, 4, 6], ['shadeShard', 1, 3, 6]];
function openChest(s) {
  if (s.opened) return;
  s.opened = time; const c = structCenter(s);
  Snd.chest(); shake(1.5, .1); ring(c.x, c.y, '#ffd23f', 18); G.stats.chests++;
  for (let j = 0; j < 16; j++) puff(c.x, c.y - 4, ['#ffd23f', '#ffffff'][j % 2], 60, .7, 2);
  const coins = Math.round(landPrice(G.bought) * .12 * (1 + fx('chest')));
  for (let n = 0; n < 6; n++) spawnDrop('coin', Math.ceil(coins / 6), c.x, c.y - 4, true);
  if (Math.random() < .12) spawnDrop('spiritOrb', 1, c.x, c.y - 4, true);
  const pool = CHEST_POOL.filter(p => p[3] <= landsOwned());
  for (let n = irand(2, 3); n > 0; n--) { const [id, a, b] = pool[irand(0, pool.length - 1)]; for (let k = Math.round(irand(a, b) * (1 + fx('chest'))); k > 0; k--) spawnDrop(id, 1, c.x, c.y - 4, true); }
  if (s.loot) s.loot.forEach((rw, j) => setTimeout(() => grantReward(rw), 700 + j * 2600));
  save();
}
function flipRune(s) {
  if (G.puz.rune === 2) { toast('The runes are already awake.'); return; }
  const rs = G.structs.filter(x => x.k === 'rune'), n = rs.length;
  for (const r of rs) if (r.ri === s.ri || r.ri === (s.ri + 1) % n || r.ri === (s.ri + n - 1) % n) { r.on = !r.on; r.pop = time; const c = structCenter(r); ring(c.x, c.y - 6, r.on ? '#9eff8f' : '#5a5468', 10); }
  Snd.rune();
  if (rs.every(r => r.on)) {
    G.puz.rune = 2; G.stats.puzzles++;
    setTimeout(() => { Snd.puzzle(); banner('Puzzle solved', 'Something appeared in the middle of the runes'); const m = rs[0], cx = rs.reduce((a, r) => a + r.tx, 0) / n | 0, cy = rs.reduce((a, r) => a + r.ty, 0) / n | 0; placeChest(landIdx(m.tx / LS | 0, m.ty / LS | 0), [['artifact', 'runeRing'], ['orb', 2]], { tx: cx, ty: cy }); }, 500);
  }
  save();
}
function lightBrazier(s) {
  if (G.puz.brazier === 2) { toast('The braziers burn forever now.'); return; }
  if (s.litT > 0) { toast(`Still burning (${Math.ceil(s.litT)}s).`); return; }
  if (count('coal') < 2) { toast('A brazier needs 2 Coal.'); Snd.err(); return; }
  take('coal', 2); s.litT = 25; Snd.ignite(); const c = structCenter(s); for (let i = 0; i < 10; i++) puff(c.x, c.y - 10, '#ff9a48', 30, .5, 2);
  const bs = G.structs.filter(x => x.k === 'brazier');
  if (bs.every(b => b.litT > 0)) {
    G.puz.brazier = 2; G.stats.puzzles++; for (const b of bs) b.litT = 1e9;
    setTimeout(() => { Snd.puzzle(); banner('Puzzle solved', 'The volcano rumbles, and a chest appears'); const cx = bs.reduce((a, b) => a + b.tx, 0) / 4 | 0, cy = bs.reduce((a, b) => a + b.ty, 0) / 4 | 0; placeChest(landIdx(bs[0].tx / LS | 0, bs[0].ty / LS | 0), [['hat', 'emberband'], ['artifact', 'emberHeart'], ['orb', 2]], { tx: cx, ty: cy }); }, 500);
  }
  uiDirty(); save();
}
// what tapping a building does
function interact(s) {
  if (interact2(s)) return;
  const kd = STRUCTS[s.k].kind;
  if (kd === 'rune') return flipRune(s);
  if (kd === 'brazier') return lightBrazier(s);
  if (kd === 'chest') return openChest(s);
  openStation(stationFor(s), s);
}

// ---------------- mining rods ----------------
const rodRate = s => STRUCTS[s.k].rate / (1 + fx('rod'));
const storeCount = s => Object.values(s.store || {}).reduce((a, b) => a + b, 0);
function rodTick(s, dt) {
  s.store = s.store || {};
  if (storeCount(s) >= 150) return;
  s.rt = (s.rt || 0) + dt;
  if (s.rt < rodRate(s)) return;
  const near = [];
  for (let y = s.ty - 4; y <= s.ty + 4; y++) for (let x = s.tx - 4; x <= s.tx + 4; x++) if (inWorld(x, y) && G.res[y * WT + x]) near.push(y * WT + x);
  if (!near.length) { s.rt = rodRate(s) * .8; return; }
  s.rt = 0;
  const k = near[irand(0, near.length - 1)], b = structBase(s);
  beams.push({ x1: b.x, y1: b.y - 24, x2: (k % WT + .5) * T, y2: ((k / WT | 0) + .5) * T, t: 0, c: s.k === 'rodVoid' ? '#dcc2ff' : '#ffffff' });
  const r = G.res[k]; r.flash = .08; r.sv = -6;
  breakRes(k, s.store);
  if (ui.mode === 'station' && ui.arg === s) uiDirty();
}
function collectRod(s) {
  let left = 0;
  for (const [id, n] of Object.entries(s.store || {})) {
    if (id === 'coin') { const got = gainCoins(n); if (got) feedAdd('coin', got); delete s.store[id]; continue; }
    const rest = addItem(id, n); if (n - rest) feedAdd(id, n - rest);
    if (rest) { s.store[id] = rest; left += rest; } else delete s.store[id];
  }
  left ? toast('Your bag is full. Some items stayed in the rod.') : Snd.pick(6);
  renderUI(); save();
}

// ---------------- hotbar ----------------
// 10 slots you fill yourself from the Bag: tools ('pick', 'sword', 'wand:spark'), or food, potions and scrolls.
// Whatever slot is selected is what's in your hand: a pickaxe mines, a sword or wand fights, food is eaten on click.
const isToolId = v => v === 'pick' || v === 'sword' || v === 'shovel' || v === 'bow' || v === 'drill' || (v && v.startsWith('wand:'));
const toolOf = () => { const v = G.bar[G.active]; return isToolId(v) ? v : null; };
const toolKind = () => (toolOf() || '').split(':')[0] || null;
const heldItem = () => { const v = G.bar[G.active]; return v && !isToolId(v) && ITEMS[v] ? v : null; };
const toolIcon = t => !t ? null : t === 'pick' ? 'pick_' + G.tool : t === 'sword' ? 'sword_' + G.sword : t === 'shovel' ? 'shovel_' + G.shovel : t === 'bow' ? 'bow_' + G.bow : t === 'drill' ? 'drill' : t.startsWith('wand:') ? 'wand_' + t.slice(5) : t;
const toolName = t => !t ? 'Empty' : t === 'pick' ? TOOLS[G.tool].name : t === 'sword' ? SWORDS[G.sword].name : t === 'shovel' ? SHOVELS[G.shovel].name : t === 'bow' ? BOWS[G.bow].name : t === 'drill' ? 'Drill' : t.startsWith('wand:') ? WANDS[t.slice(5)].name : itemName(t);
// every tool you own, for the Bag's hotbar picker
const ownedTools = () => ['pick', ...(G.sword !== 'none' ? ['sword'] : []), ...(G.bow !== 'none' ? ['bow'] : []), ...(G.shovel !== 'none' ? ['shovel'] : []), ...(G.drill !== 'none' ? ['drill'] : []), ...G.wands.map(w => 'wand:' + w)];
let needToolT = 0;
function needTool(what, verb) { if (time < needToolT) return; needToolT = time + 3; const slot = G.bar.findIndex(t => isToolId(t) && (what.includes('pickaxe') ? t === 'pick' : t !== 'pick')); toast(slot >= 0 ? `Select ${what} to ${verb}: press ${(slot + 1) % 10}.` : `Put ${what} on your hotbar to ${verb} (Bag > Hotbar).`); }
// a new tool goes into the first empty slot, if there is one
function autoSlot(v) {
  if (G.bar.includes(v)) return;
  const e = G.bar.indexOf(null);
  if (e >= 0) G.bar[e] = v; else setTimeout(() => toast(`Your hotbar is full. Add the ${toolName(v)} from Bag > Hotbar.`, 4500), 2800); // after the item's banner
  if (typeof hotbar === 'function' && running) hotbar(); uiDirty(true);
}
function selectSlot(i) {
  G.active = i; const v = G.bar[i];
  if (v && v.startsWith('wand:')) G.wand = v.slice(5);
  Snd.click(); if (v) float(toolName(v), G.p.x, G.p.y - 46, '#ffffff'); uiDirty(true);
}
const useHot = i => { if (G) selectSlot(i); };
// eat, drink or read whatever is in your hand
let holdUseT = 0;
function useHeld() {
  const v = heldItem(); if (!v || time < holdUseT) return false;
  holdUseT = time + .35;
  if (!count(v)) { toast(`No ${itemName(v)} left.`); Snd.err(); return true; }
  if (ITEMS[v].use) useItem(v); else if (ITEMS[v].food) eat(v); else toast(`${itemName(v)} can't be used like that.`);
  uiDirty(); return true;
}
function setSlot(i, v) {
  const at = G.bar.indexOf(v); if (v && at >= 0 && at !== i) G.bar[at] = G.bar[i]; // swap if it was already somewhere else
  G.bar[i] = v; Snd.click(); save(); closePop(); renderUI();
}
function pinHot(v) {
  const at = G.bar.indexOf(v);
  if (at >= 0) { G.bar[at] = null; toast('Taken off the hotbar.'); }
  else { const j = G.bar.indexOf(null); if (j < 0) { toast('Your hotbar is full. Clear a slot in Bag > Hotbar.'); Snd.err(); return; } G.bar[j] = v; notify(`Put on hotbar slot ${(j + 1) % 10}`, v); }
  Snd.click(); save(); renderUI();
}
// the mouse wheel moves along the hotbar, empty slots included
addEventListener('wheel', e => {
  if (!running || !G || ui.mode || G.dead) return;
  selectSlot((G.active + (e.deltaY > 0 ? 1 : 9)) % 10);
}, { passive: true });

// ---------------- per-frame ----------------
function worldTick(dt) {
  if (G.iT > 0) G.iT -= dt; if (G.hurtT > 0) G.hurtT -= dt; if (G.slowT > 0) G.slowT -= dt;
  combatT += dt;
  if (combatT > 6 && G.hp < maxHP()) { regenT += dt * (1 + fx('regen')); if (regenT > 7) { regenT = 0; G.hp++; ring(G.p.x, G.p.y - 14, '#ff9aa6', 10); } }
  if (fx('energyRegen')) G.energy = Math.min(maxEnergy(), G.energy + fx('energyRegen') * dt);
  if ((foeClock += dt) > 2) { foeClock = 0; spawnFoes(); }
  for (let i = 0; i < foes.length; i++) for (let j = i + 1; j < foes.length; j++) { // keep enemies from stacking up
    const a = foes[i], c = foes[j], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || .1, min = 10 + a.r + c.r;
    if (d < min) { const push = (min - d) * .5 * Math.min(1, dt * 10) / d; if (!a.boss) foeMove(a, -dx * push, -dy * push); if (!c.boss) foeMove(c, dx * push, dy * push); }
  }
  for (let i = foes.length - 1; i >= 0; i--) {
    const f = foes[i]; foeTick(f, dt);
    if (f.dying !== undefined && f.dying > .5) foes.splice(i, 1);
    else if (!f.boss && Math.hypot(f.x - G.p.x, f.y - G.p.y) > 520) foes.splice(i, 1); // wandered off-screen far away
  }
  for (let i = shots.length - 1; i >= 0; i--) {
    const p = shots[i];
    if (p.homing && !p.foe) { const g = foes.filter(f => f.dying === undefined && !(p.hit && p.hit.includes(f))).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (g && Math.hypot(g.x - p.x, g.y - p.y) < 120) { const sp = Math.hypot(p.vx, p.vy), want = Math.atan2(g.y - 8 - p.y, g.x - p.x), cur = Math.atan2(p.vy, p.vx); let da = want - cur; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; const na = cur + Math.max(-5 * dt, Math.min(5 * dt, da)); p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp; } }
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.t > p.life) { if (!p.foe) boltEnd(p); shots.splice(i, 1); continue; }
    if (p.foe) { if (Math.hypot(p.x - G.p.x, p.y - (G.p.y - 10)) < 8) { hurtPlayer(p.dmg, p.x, p.y); shots.splice(i, 1); } }
    else {
      const f = foes.find(f => f.dying === undefined && !(p.hit && p.hit.includes(f)) && Math.hypot(p.x - f.x, p.y - (f.y - 8)) < 9 + f.r * (f.scale || 1));
      if (!f) { // no enemy here: a bolt that reaches a tree or rock chips at it
        const tx = Math.floor(p.x / T), ty = Math.floor((p.y + 4) / T), k = ty * WT + tx;
        if (p.mine && !G.dg && p.t > .05 && inWorld(tx, ty) && G.res[k] && !(p.rhit && p.rhit.includes(k))) {
          wandHitRes(k, p.dmg);
          if (p.pierce) (p.rhit = p.rhit || []).push(k); else { boltAfter(p, null, p.x, p.y); boltEnd(p); shots.splice(i, 1); }
        }
        continue;
      }
      if (p.splash) { boltEnd(p); p.splash = 0; p.burstR = 0; } // fireballs explode: enemies and trees/rocks in the blast all take damage
      else hitFoe(f, p.dmg, p.x - p.vx, p.y - p.vy, p.knock ? 2.6 : 1);
      boltAfter(p, f, p.x, p.y);
      if (p.slow) f.slowT = p.slow;
      if (p.bounce > 0) { // sugar candy hops on to the next enemy
        p.hit.push(f); p.bounce--;
        const g = foes.filter(g => g.dying === undefined && !p.hit.includes(g) && Math.hypot(g.x - f.x, g.y - f.y) < 90).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
        if (g) { const sp = Math.hypot(p.vx, p.vy), a = Math.atan2(g.y - 8 - p.y, g.x - p.x); p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; p.t = 0; ring(p.x, p.y, p.col, 6); } else shots.splice(i, 1);
      } else if (p.pierce) p.hit.push(f); else shots.splice(i, 1);
    }
  }
  for (let i = beams.length - 1; i >= 0; i--) if ((beams[i].t += dt) > .25) beams.splice(i, 1);
  for (let i = G.structs.length - 1; i >= 0; i--) {
    const s = G.structs[i], kd = STRUCTS[s.k].kind;
    if (kd === 'rod') rodTick(s, dt);
    else if (s.k === 'sentry') {
      s.st = (s.st || 0) + dt; if (s.st < 1.1 / (1 + fx('sentryRate'))) continue;
      const b = structBase(s), f = foes.filter(f => f.dying === undefined).sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))[0];
      if (!f || Math.hypot(f.x - b.x, f.y - b.y) > 72) { s.st = .8; continue; }
      s.st = 0; const a = Math.atan2(f.y - 8 - (b.y - 18), f.x - b.x);
      shots.push({ x: b.x, y: b.y - 18, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, t: 0, life: .6, dmg: Math.round((3 + Math.floor(fx('swordDmg') / 2)) * (1 + fx('wand'))) }); Snd.zap();
    } else if (s.k === 'brazier' && s.litT > 0 && s.litT < 1e8) { s.litT -= dt; if (s.litT <= 0) { s.litT = 0; const c = structCenter(s); for (let j = 0; j < 6; j++) puff(c.x, c.y - 12, '#9a9aa8', 14, .8, 2, -10); } }
    else if (kd === 'chest' && s.opened && time - s.opened > 1.6) { const c = structCenter(s); for (let j = 0; j < 10; j++) puff(c.x, c.y, '#ffffff', 30, .5, 2); G.structs.splice(i, 1); rebuildOcc(); }
  }
  bossHud();
  // walk over your Lost Bag to get everything back
  // a fresh Lost Bag can't be picked up until you've walked away from it once (so it never vanishes the moment you faint)
  if (G.lost && !G.dg && !G.dead && !G.lost.armed && Math.hypot(G.lost.x - G.p.x, G.lost.y - G.p.y) > 22) G.lost.armed = 1;
  if (G.lost && G.lost.armed && !G.dg && !G.dead && Math.hypot(G.lost.x - G.p.x, G.lost.y - G.p.y) < 14) {
    const L = G.lost; G.coins += L.coins; if (L.coins) feedAdd('coin', L.coins); L.coins = 0;
    for (const [id, n] of Object.entries(L.items)) { const left = addItem(id, n); if (n - left) feedAdd(id, n - left); if (left) L.items[id] = left; else delete L.items[id]; }
    if (!Object.keys(L.items).length) { G.lost = null; Snd.chest(); notify('You got your things back', 'bag'); for (let i = 0; i < 12; i++) puff(L.x, L.y - 6, '#ffd23f', 40, .6, 2); }
    else if (!L.told) { L.told = 1; toast('Your bag is full. Some things are still in the Lost Bag.'); }
    save(); uiDirty(true);
  }
}
function drawLost() {
  const L = G.lost; if (!L || G.dead) return; // it only appears once you're back on your feet
  if (L.shown === undefined) { L.shown = time; for (let i = 0; i < 12; i++) puff(L.x, L.y - 8, i % 2 ? '#ffd23f' : '#ffffff', 40, .6, 2); }
  const k = Math.min(1, (time - L.shown) / .4), drop = Math.round((1 - k) * (1 - k) * -26);
  const sp = Art.spr.i_bag, b = k < 1 ? 0 : Math.round(Math.sin(time * 3) * 1.5), x = Math.round(L.x), y = Math.round(L.y);
  ctx.drawImage(shadows.s, x - 5, y - 2); ctx.drawImage(sp, x - 7, y - 16 + b + drop);
  if (Math.floor(time * 3) % 2) { ctx.fillStyle = '#fff29a'; ctx.fillRect(x + 6, y - 18 + b, 1, 1); ctx.fillRect(x - 7, y - 11 + b, 1, 1); }
}
let bossShown = null;
function bossHud() {
  const f = foes.find(f => f.boss), el = $('bossbar');
  if (!f) { if (bossShown) { el.hidden = true; bossShown = null; } return; }
  if (bossShown !== f) { bossShown = f; el.hidden = false; $('bossName').textContent = BOSSES[f.k].name; }
  $('bossFill').style.width = Math.max(0, f.hp / f.max * 100).toFixed(1) + '%';
}

// ---------------- drawing ----------------
function drawFoe(f) {
  const e = defOf(f), fx_ = Math.round(f.x), fy = Math.round(f.y);
  let a = Math.min(1, (time - f.born) / .4); if (f.dying !== undefined) a *= 1 - f.dying / .5;
  ctx.globalAlpha = a;
  let sp, w, h, sc = 1, ox = 0;
  if (f.k === 'goo' || f.k === 'magmaGoo' || f.k === 'gooKing') {
    const squash = f.land2 && time - f.land2 < .12 || f.air > 0 && f.air < .1;
    sp = Art.spr[(f.k === 'gooKing' ? 'gooKing' : e.sprite) + (squash || (!f.air && Math.floor(time * 3 + f.born) % 2) ? 1 : 0)];
  } else if (f.k === 'hollow') { sp = Chars.get('shadowVerzee', 'front', Math.floor(time * 6) % 4, 'hornedhood'); sc = 2; }
  else if (!f.skin && e.sprite) { sp = Art.spr[e.sprite + (f.flash > 0 || (f.sh !== undefined && f.sh < .3) ? 1 : Math.floor(time * 4 + f.born) % 2)]; sc = f.scale || 1; if (e.blink) ox = 0; }
  else if (f.scale) { sp = Chars.get(f.skin, 'front', f.walking ? Math.floor(time * 8) % 4 : 0, e.hat); sc = f.scale; }
  else sp = Chars.get(f.skin, 'front', f.walking ? Math.floor(time * 8) % 4 : 0, e.hat);
  w = sp.width; h = sp.height;
  const bob = f.walking && f.skin ? -Math.round(Math.abs(Math.sin(time * 12 + f.born)) * 1.4) : 0;
  ctx.save(); ctx.translate(fx_, fy - Math.round(f.z) + bob); if (f.walking && f.skin) ctx.transform(1, 0, -f.dir * .07, 1, 0, 0); ctx.scale(f.dir * sc, sc);
  if (f.k === 'hollow' || f.k === 'shadow') { ctx.globalAlpha = a * .35; ctx.drawImage(whiteOf(sp), -w / 2 - 1, -h); ctx.globalAlpha = a; }
  ctx.drawImage(f.flash > 0 ? whiteOf(sp) : sp, -Math.floor(w / 2) + ox, -h + 1);
  ctx.restore();
  if ((f.k === 'shadow' || f.k === 'hollow') && Math.random() < .2) parts.push({ x: f.x + rand(-5, 5) * sc, y: f.y - rand(4, 26) * sc, vx: 0, vy: -10, t: 0, life: .7, col: Math.random() < .5 ? '#2a1a3e' : '#b884ff', size: f.boss ? 2 : 1, g: -4 });
  if (f.k === 'voidling' && Math.random() < .15) parts.push({ x: f.x + rand(-5, 5), y: f.y - rand(4, 14), vx: 0, vy: -8, t: 0, life: .6, col: Math.random() < .5 ? '#2a1a3e' : '#e07bff', size: 1, g: -4 });
  if (f.k === 'magmaGoo' && Math.random() < .08) parts.push({ x: f.x + rand(-4, 4), y: f.y - 8, vx: 0, vy: -16, t: 0, life: .6, col: '#ffb347', size: 1, g: -4 });
  if (!f.boss && f.hp < f.max) {
    const bw = f.scale > 1 ? 26 : 14, p = Math.max(0, f.hp / f.max), top = fy - h * sc - 6 - Math.round(f.z);
    ctx.fillStyle = Art.OUT; ctx.fillRect(fx_ - bw / 2 - 1, top - 1, bw + 2, 4);
    ctx.fillStyle = '#4a3a5a'; ctx.fillRect(fx_ - bw / 2, top, bw, 2);
    ctx.fillStyle = '#e8455a'; ctx.fillRect(fx_ - bw / 2, top, Math.ceil(bw * p), 2);
  }
  ctx.globalAlpha = 1;
}
function drawShots() {
  for (const p of shots) {
    if (p.arrow) { drawArrowShot(p); continue; }
    const x = Math.round(p.x), y = Math.round(p.y);
    ctx.fillStyle = p.foe ? '#2a1a3e' : '#1d1424'; ctx.fillRect(x - 2, y - 2, 5, 5);
    ctx.fillStyle = p.foe ? p.col || '#e07bff' : p.col || '#c8f0ff'; ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y - 1, 1, 1);
    if (Math.random() < .5) parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, t: 0, life: .25, col: p.foe ? p.col || '#b884ff' : p.col || '#8fe6fb', size: 1, g: 0 });
  }
  for (const b of beams) {
    const a = 1 - b.t / .25, n = Math.max(2, Math.round(Math.hypot(b.x2 - b.x1, b.y2 - b.y1) / 3));
    ctx.globalAlpha = a; ctx.fillStyle = b.c;
    for (let i = 0; i <= n; i++) { const t = i / n; ctx.fillRect(Math.round(b.x1 + (b.x2 - b.x1) * t + Math.sin(t * 9 + time * 40)), Math.round(b.y1 + (b.y2 - b.y1) * t), 1, 1); }
    ctx.globalAlpha = 1;
  }
}
// shapes float around you like little moons
// back: the half of the orbit behind the player
function drawShapes(back) {
  // at most one of each kind is drawn (six at most), however many you own, so big stacks never clutter the screen
  const list = Object.keys(SHAPES).filter(k => G.shapes[k] > 0);
  const n = list.length; if (!n) return;
  list.forEach((k, i) => {
    const a = time * .8 + i / n * Math.PI * 2, s = Math.sin(a);
    if ((s < 0) !== back) return;
    const x = Math.round(G.p.x + Math.cos(a) * 19), y = Math.round(G.p.y - 13 + s * 6 + Math.sin(time * 2.5 + i * 1.7) * 1.5);
    const sp = Art.spr['shapeS_' + k]; ctx.globalAlpha = back ? .75 : 1; ctx.drawImage(sp, x - 3, y - 3); ctx.globalAlpha = 1;
  });
}
