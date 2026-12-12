// Twechon Isles — boot and main loop.
// how big the menus and HUD are drawn: full size on big screens, smaller on phones and small windows so everything fits
let UIZ = 1;
function applyUiScale() {
  const auto = Math.min(1, innerWidth / 1100, innerHeight / 600);
  UIZ = Math.round(Math.max(.45, Math.min(1.5, auto * (SET.uiSize || 1))) * 1000) / 1000;
  document.documentElement.style.setProperty('--uiz', UIZ);
}
function resize() {
  applyUiScale();
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  W = cv.width = Math.round(innerWidth * DPR); H = cv.height = Math.round(innerHeight * DPR);
  const base = Math.max(2, Math.round(Math.min(H / (T * 15), W / (T * 16))));
  SC = Math.max(Math.min(2, base), Math.min(base * 2, base + (SET.zoom || 0))); // the camera zoom setting: a few steps out or in, never too far
  if (G) snapCam();
}
function snapCam() { cam.x = G.p.x - W / SC / 2; cam.y = G.p.y - 12 - H / SC / 2; }
addEventListener('resize', resize);
let last = 0, saveClock = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  requestAnimationFrame(frame); // scheduled first, so one bad frame can never freeze the game
  if (running) {
    const paused = ui.mode === 'menu' || (G && G.dead) || ROOM || REVEAL.on; // big menus, the game-over screen and being inside a shop pause the world
    if (ROOM) { roomTick(dt); roomRender(); }
    else if (!paused) { update(dt); render(); }
    uiTick(dt);
    if ((saveClock += dt) > 30) { saveClock = 0; save(); savedBlip(); }
  } else titleTick(dt);
  if (SPL.on) splashTick(dt);
  touchTick();
  if (!SPL.hold) Music.tick(dt); // the splash plays its own song first
}
function savedBlip() { const el = $('saved'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', save);

function start(i, fresh) {
  Snd.init(); slot = i;
  if (fresh || !(G = load(i))) { newGame(); if (slotMode === 'sandbox') setupSandbox(); }
  if (slotMode === 'sandbox') { G.mode = 'sandbox'; G.sbx = G.sbx || { god: 0 }; if (!G.sbxExtras) sandboxExtras(); else if (!G.sbxShops) { try { sandboxShops(); } catch (e) { } } } else delete G.mode;
  sandboxHud();
  foes.length = 0; shots.length = 0; critters.length = 0; dgObjs.length = 0; fxDirty();
  rebuildOcc(); snapCam();
  $('title').hidden = true; running = true; save();
}

// title screen: a little side-scrolling world where Verzee wanders, mines and fights on his own.
// The road runs through one biome after another: the ground, sky, time of day, weather, trees, rocks, enemies,
// tools and outfits all change as he walks across each border.
const TB = [
  { b: 'grass', logo: '#3f8a4a', ui: -150, name: 'Grassland', ground: 'grass', edge: '#86e070', strip: '95,174,106', sky: ['#5aa8e6', '#bfe6ff'], hills: ['#8fc9a8', '#5fae6a'], night: 0, mul: '#ffffff', sun: 'sun',
    bg: ['tree', 'birch', 'cherry'], res: [['tree', 3, 'wood'], ['birch', 3, 'wood'], ['rock', 4, 'stone'], ['iron', 5, 'ironOre'], ['bush', 1, 'berries'], ['flower0', 1, 'flower'], ['cotton', 1, 'cotton']],
    foes: [{ s: 'goo', col: '#9eff8f', drop: 'goo' }], cast: ['verzee', 'vortex', 'mender'], buddy: ['sticky', 'apple'], hat: [null, 'cap', 'flowercrown'], face: [null], shirt: [null, 'tee', 'overalls'], back: [null, 'backpack'], tool: 'pick_iron', wep: 'sword_iron', wx: 'leaf' },
  { b: 'desert', logo: '#c07a2a', ui: 140, name: 'Desert', ground: 'sand', edge: '#f6dc96', strip: '214,180,104', sky: ['#4d9ee8', '#ffe9b0'], hills: ['#e8c88a', '#d4a85e'], night: 0, mul: '#fff4e0', sun: 'sun',
    bg: ['palm', 'cactus'], res: [['sandRock', 4, 'sand'], ['cactus', 2, 'cactusFruit'], ['palm', 3, 'wood'], ['gold', 5, 'goldOre'], ['coalRock', 4, 'coal']],
    foes: [{ c: 'dustStick', col: '#e6c271', drop: 'sand' }], cast: ['verzee', 'sticky', 'clint'], buddy: ['sandyStick', 'mender'], hat: ['explorerHat', 'bucket', 'cap'], face: [null, 'sunglasses'], shirt: [null, 'tee'], back: [null, 'backpack'], tool: 'pick_gold', wep: 'sword_gold', wx: 'dust' },
  { b: 'winter', logo: '#5a7ab8', ui: -55, name: 'Frozen North', ground: 'snow', edge: '#ffffff', strip: '200,220,240', sky: ['#5a6fb8', '#f2c6c0'], hills: ['#c9d8ee', '#a8bedc'], night: .25, mul: '#e8e4ff', sun: 'low',
    bg: ['pine', 'giantPine'], res: [['pine', 3, 'wood'], ['rock', 4, 'stone'], ['frostCrystal', 5, 'frostShard'], ['iron', 5, 'ironOre'], ['coalRock', 4, 'coal']],
    foes: [{ s: 'goo', col: '#bfeaff', drop: 'snow', hue: 160 }], cast: ['verzee', 'vortex', 'mended'], buddy: ['sticky', 'kirb'], hat: ['beanie', 'pom', 'viking'], face: ['scarf', null], shirt: ['sweater', 'hoodie'], back: [null, 'cape'], tool: 'pick_crystal', wep: 'sword_iron', wx: 'snow' },
  { b: 'gloom', logo: '#7a5aa8', ui: 0, name: 'Gloom Marsh', ground: 'gloom', edge: '#7a5aa8', strip: '70,50,100', sky: ['#120e2a', '#3a2a5e'], hills: ['#3a2c55', '#2a1f40'], night: 1, mul: '#8a7ac8', moon: 1,
    bg: ['willow', 'deadTree'], res: [['deadTree', 3, 'wood'], ['bonePile', 2, 'bones'], ['glowcap', 1, 'glowcap'], ['shadeRock', 6, 'shadeShard'], ['willow', 3, 'wood']],
    foes: [{ c: 'shadow', col: '#b884ff', drop: 'shadowEssence' }, { s: 'goo', col: '#9eff8f', drop: 'goo' }], cast: ['shadowVerzee', 'verzee', 'evilSticky'], buddy: ['shadowSticky', 'shadowMender'], hat: ['witchhat', 'wizard', 'hornedhood'], face: [null], shirt: ['robe', null], back: ['batwings', 'cape'], tool: 'pick_gold', wep: 'sword_shade', wx: 'firefly' },
  { b: 'volcano', logo: '#c0402a', ui: 110, name: 'Volcano', ground: 'ash', edge: '#b0563a', strip: '120,70,58', sky: ['#3a1428', '#ff7a4a'], hills: ['#6a3a3a', '#4a2a2a'], night: .45, mul: '#ffc0a0', sun: 'red',
    bg: ['ashTree'], res: [['lavaRock', 5, 'stone'], ['emberBloom', 1, 'ember'], ['obsidian', 6, 'obsidian'], ['coalRock', 4, 'coal'], ['ashTree', 3, 'wood']],
    foes: [{ s: 'magmaGoo', col: '#ff7a2e', drop: 'ember' }], cast: ['verzee', 'neoVortex', 'mender'], buddy: ['sticky', 'crt'], hat: ['viking', 'emberband', null], face: ['goggles', null], shirt: ['armor', 'overalls'], back: [null, 'cape'], tool: 'pick_crystal', wep: 'sword_rift', wx: 'ash' },
  { b: 'jungle', logo: '#2a7a3c', ui: -130, name: 'Grand Jungle', ground: 'jung', edge: '#5fd06a', strip: '47,138,58', sky: ['#4a8ac0', '#c8f0c0'], hills: ['#3f9a52', '#2a7a3c'], night: .1, mul: '#e0ffe8', sun: 'sun',
    bg: ['jungleTree', 'palm'], res: [['jungleTree', 4, 'wood'], ['vineBush', 2, 'vine'], ['emeraldRock', 6, 'emerald'], ['flower1', 1, 'flower'], ['mushroom', 1, 'mushroom']],
    foes: [{ s: 'snapper', col: '#7bdc69', drop: 'vine' }], cast: ['verzee', 'vortex', 'levity'], buddy: ['sticky', 'blub'], hat: ['explorerHat', 'bandana', 'catears'], face: [null], shirt: ['jungleVest', null], back: ['leafWings', 'backpack'], tool: 'pick_crystal', wep: 'sword_gold', wx: 'rain' },
  { b: 'space', logo: '#6a7ad8', ui: -35, name: 'Space', ground: 'moon', edge: '#d0d4e0', strip: '154,160,179', sky: ['#02020c', '#1a1440'], hills: ['#3a3c50', '#2a2c3c'], night: 1, mul: '#c8ccff', planet: 1,
    bg: ['alienPlant', 'starCrystal'], res: [['moonRock', 5, 'moonstone'], ['starCrystal', 5, 'stardust'], ['alienPlant', 2, 'alienGoo'], ['meteoriteRock', 7, 'meteorite']],
    foes: [{ c: 'alien', hat: 'antenna', col: '#9eff8f', drop: 'alienGoo' }], cast: ['verzee', 'vortex', 'ravity'], buddy: ['sticky', 'bally'], hat: ['spaceHelmet'], face: [null, 'visor'], shirt: ['spaceSuit'], back: ['jetpack'], tool: 'pick_void', wep: 'sword_void', wx: 'star' },
  { b: 'void', logo: '#9a5ae0', ui: 15, name: 'Voidland', ground: 'voidg', edge: '#a07ae0', strip: '42,32,64', sky: ['#0a0418', '#4a2470'], hills: ['#2e1c4a', '#20123a'], night: .8, mul: '#c8a8ff', moon: 1,
    bg: ['voidTree', 'voidCrystal'], res: [['voidCrystal', 5, 'voidShard'], ['riftRock', 6, 'nullDust'], ['voidTree', 3, 'wood']],
    foes: [{ s: 'voidling', col: '#b884ff', drop: 'voidShard' }], cast: ['neoVortex', 'verzee', 'mended'], buddy: ['sticky', 'sarah'], hat: ['voidCrown', 'halo'], face: [null], shirt: ['riftCloak'], back: ['voidWings', 'angelwings'], tool: 'pick_void', wep: 'sword_rift', wx: 'mote' },
  { b: 'candy', logo: '#e05a9a', ui: 65, name: 'Candyland', ground: 'candy', edge: '#ffe0ef', strip: '255,194,220', sky: ['#ff9ad0', '#fff0c8'], hills: ['#ffb8d8', '#f090c0'], night: 0, mul: '#fff0f8', sun: 'sun',
    bg: ['candyTree', 'lollipopPlant'], res: [['candyTree', 3, 'candyCane'], ['lollipopPlant', 2, 'lollipop'], ['gumdropRock', 4, 'gumdrop'], ['chocoRock', 5, 'chocolate']],
    foes: [{ s: 'gummy', col: '#ff7ad9', drop: 'gummy' }], cast: ['verzee', 'apple', 'kirb'], buddy: ['sticky', 'levity'], hat: ['candyCrown', 'partyhat', 'propeller'], face: [null, 'bowtie'], shirt: ['candyStripes', null], back: ['lollipopPack', null], tool: 'pick_cosmic', wep: 'sword_gold', wx: 'sprinkle' },
];
const TS = { cam: 0, objs: [], parts: [], drops: [], foes: [], fx: [], far: [], pals: [], next: 80, t: 0, zones: [{ x: -9999, i: 0 }], order: [], label: { i: 0, t: 0 }, palT: 6, uiH: null };
// friends who sometimes tag along for a while, then wander off
const TS_FRIENDS = ['merchant', 'fisher', 'hermit', 'tinkerer', 'witch', 'levity', 'clint', 'kirb', 'blub', 'sarah', 'apple', 'crt', 'bally', 'ravity', 'mended'];
const TS_ZONE = 560; // how long each biome lasts on the road
// settings for the scene (the Wallpaper Engine version changes these from its properties panel)
const TSO = Object.assign({ biome: -1, speed: 1, label: true, far: true, pals: true, scale: 0, sfx: .55 }, window.WALLPAPER || {});
// sounds from the scene play quietly through their own volume knob, and only once the browser allows sound
function tsSnd(fn) {
  if (!Snd.ac || SET.muted || TSO.sfx <= 0) return;
  if (!TS.bus) { TS.bus = Snd.ac.createGain(); TS.bus.connect(Snd.sfx); }
  TS.bus.gain.value = TSO.sfx;
  const keep = Snd.sfx, keepA = Snd.amb; Snd.sfx = TS.bus; Snd.amb = TS.bus;
  try { fn(Snd); } catch (e) { } finally { Snd.sfx = keep; Snd.amb = keepA; }
}
const tsMat = k => k.replace(/\d+$/, '');
const hero = { x: 40, state: 'walk', t: 0, swing: 9, skin: 'verzee', hat: null, face: null, shirt: null, back: null, n: 0, zone: -1 }, buddy = { x: 10, skin: 'sticky' };
const pickOf = a => a[Math.random() * a.length | 0];
function tsNextBiome() {
  if (TSO.biome >= 0) return TSO.biome;
  if (!TS.order.length) { TS.order = TB.map((_, i) => i).filter(i => i !== TS.zones[TS.zones.length - 1].i).sort(() => Math.random() - .5); }
  return TS.order.shift();
}
function tsZoneAt(x) { let z = TS.zones[0]; for (const q of TS.zones) if (q.x <= x) z = q; return z; }
const tsHash = n => ((n * 2654435761) >>> 0);
function tsDress(B, now) {
  const pals = TS.pals.filter(p => !p.leaving).map(p => p.skin), castOk = B.cast.filter(k => !pals.includes(k));
  const look = { skin: pickOf(castOk.length ? castOk : B.cast), hat: pickOf(B.hat), face: pickOf(B.face), shirt: pickOf(B.shirt), back: pickOf(B.back) };
  const budOk = B.buddy.filter(k => k !== look.skin && !pals.includes(k));
  const bud = { skin: pickOf(budOk.length ? budOk : B.buddy.filter(k => k !== look.skin)) || 'sticky' };
  for (const p of TS.pals) if (p.skin === look.skin || p.skin === bud.skin) p.stay = 0; // a friend who'd be a twin heads off
  if (now) { Object.assign(hero, look); Object.assign(buddy, bud); return; }
  tsMorph(hero, look); setTimeout(() => tsMorph(buddy, bud), 180);
}
// before changing, a character crouches, springs up twice, and changes in a puff at the top of the second hop
function tsMorph(who, look) { if (who.morph) Object.assign(who.morph.look, look); else who.morph = { t: 0, look, done: false }; }
const MORPH_T = .75;
function tsMorphTick(who, dt, gy) {
  const m = who.morph; if (!m) { who.hopY = 0; who.sx = 1; who.sy = 1; return; }
  m.t += dt; const t = m.t;
  // crouch (0-.12), hop (.12-.38), small crouch, big hop (.43-.75)
  if (t < .12) { const a = t / .12; who.sx = 1 + .25 * a; who.sy = 1 - .25 * a; who.hopY = 0; if (!m.hop1) { m.hop1 = 1; } }
  if (t >= .12 && !m.s1) { m.s1 = 1; tsSnd(S => S.tone(330, .1, 'square', .02, 1.6)); }
  if (t >= .43 && !m.s2) { m.s2 = 1; tsSnd(S => S.tone(392, .14, 'square', .022, 1.8)); }
  else if (t < .38) { const a = (t - .12) / .26; who.sx = .9; who.sy = 1.12; who.hopY = Math.sin(a * Math.PI) * 7; }
  else if (t < .43) { who.sx = 1.2; who.sy = .82; who.hopY = 0; }
  else if (t < MORPH_T) { const a = (t - .43) / (MORPH_T - .43); who.sx = .88; who.sy = 1.15; who.hopY = Math.sin(a * Math.PI) * 12;
    if (!m.done && a > .45) { m.done = true; Object.assign(who, m.look); tsSnd(S => { S.noise(.18, .07, 3000, 'bandpass', 0, null, .8); [660, 880, 1175].forEach((f, i) => S.tone(f, .08, 'square', .02, 0, i * .05)); }); for (let i = 0; i < 16; i++) TS.parts.push({ x: who.x + rand(-7, 7), y: gy - 10 - who.hopY + rand(-8, 8), vx: rand(-40, 40), vy: rand(-50, 10), t: 0, col: pickOf(['#ffffff', '#ffd23f', '#e8e0f0']) }); } }
  else if (t < MORPH_T + .12) { const a = (t - MORPH_T) / .12; who.sx = 1.2 - .2 * a; who.sy = .82 + .18 * a; who.hopY = 0; }
  else { who.morph = null; who.sx = who.sy = 1; who.hopY = 0; }
}
const tsRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tsMix = (a, b, t) => { const A = tsRgb(a), B = tsRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const mixRgb = (a, b, t) => { const A = a.split(',').map(Number), B = b.split(',').map(Number); return A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(','); };
function titleTick(dt) {
  const c = $('titleBg'), dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr);
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
  const x = c.getContext('2d'), P = TSO.scale || Math.max(2, Math.round(ch / 200)), vw = cw / P, vh = ch / P, gy = Math.round(vh * .8);
  TS.t += dt; hero.t += dt; hero.swing += dt;
  // lay out biomes ahead of the camera
  while (TS.zones[TS.zones.length - 1].x < TS.cam + vw + 200) { const last = TS.zones[TS.zones.length - 1]; TS.zones.push({ x: Math.max(last.x, 0) + TS_ZONE + (last.x < 0 ? 200 : 0), i: tsNextBiome() }); }
  TS.zones = TS.zones.filter((z, k) => k === TS.zones.length - 1 || TS.zones[k + 1].x > TS.cam - 200);
  // fill the road ahead with things to do, from whichever biome that stretch of road is in
  while (TS.next < TS.cam + vw + 60) {
    const B = TB[tsZoneAt(TS.next).i], k = pickOf(B.res);
    TS.objs.push({ k: k[0], hp: k[1], drop: k[2], x: TS.next, flash: 0, sq: 0 }); TS.next += 50 + Math.random() * 90;
    if (Math.random() < .25) { const F = pickOf(B.foes); TS.foes.push({ x: TS.next - 20, z: 0, vz: 0, hp: 2, dir: -1, t: Math.random(), F }); }
  }
  TS.objs = TS.objs.filter(o => o.x > TS.cam - 60); TS.foes = TS.foes.filter(f => f.x > TS.cam - 60 && f.hp > 0);
  // crossing into a new biome: new outfit, new friend, and a puff of smoke
  const hz = tsZoneAt(hero.x), HB = TB[hz.i];
  if (hero.zone !== hz.x) {
    const first = hero.zone === -1; hero.zone = hz.x; tsDress(HB, first); TS.label = { i: hz.i, t: 0 };
  }
  TS.label.t += dt;
  // the hero: walk, stop at things, mine or fight them, then carry on
  const ahead = TS.objs.find(o => o.x > hero.x - 2 && o.x - hero.x < 16), foe = TS.foes.find(f => Math.abs(f.x - hero.x) < 18);
  if (foe || ahead) {
    if (hero.swing > .45) {
      hero.swing = 0; hero.n++; tsSnd(S => S.swish());
      if (foe) { foe.hp--; foe.x += 10; tsSnd(S => foe.hp <= 0 ? S.foeDie() : S.hitFoe()); for (let i = 0; i < 5; i++) TS.parts.push({ x: foe.x, y: gy - 6, vx: rand(-30, 30), vy: rand(-50, -10), t: 0, col: foe.F.col }); if (foe.hp <= 0) { for (let i = 0; i < 10; i++) TS.parts.push({ x: foe.x, y: gy - 6, vx: rand(-40, 40), vy: rand(-70, -10), t: 0, col: i % 2 ? foe.F.col : '#fff' }); TS.drops.push({ id: foe.F.drop, x: foe.x, y: gy - 6, vx: rand(-20, 20), vy: -60, t: 0 }); } }
      else { ahead.hp--; ahead.flash = .08; ahead.sq = .25; tsSnd(S => ahead.hp <= 0 ? S.brk(tsMat(ahead.k)) : S.hit(tsMat(ahead.k))); for (let i = 0; i < 4; i++) TS.parts.push({ x: ahead.x, y: gy - 8, vx: rand(-30, 30), vy: rand(-50, -10), t: 0, col: '#ffffff' });
        if (ahead.hp <= 0) { TS.objs.splice(TS.objs.indexOf(ahead), 1); for (let i = 0; i < 10; i++) TS.parts.push({ x: ahead.x, y: gy - 10, vx: rand(-40, 40), vy: rand(-70, -10), t: 0, col: '#e8e0f0' }); for (let i = 0; i < 2; i++) TS.drops.push({ id: ahead.drop, x: ahead.x, y: gy - 8, vx: rand(-25, 25), vy: rand(-80, -50), t: 0 }); } }
    }
  } else if (!hero.morph) {
    hero.x += 30 * TSO.speed * dt;
    if ((TS.stepT = (TS.stepT || 0) - dt * TSO.speed) <= 0) { TS.stepT = .3; TS.stepAlt = !TS.stepAlt; tsSnd(S => S.step(HB.b, TS.stepAlt)); }
  }
  if ((TS.ppT = (TS.ppT || 0) - dt) <= 0) TS.pp = 0;
  if (Math.random() < dt * .12) tsSnd(S => HB.night >= .8 ? (Math.random() < .3 ? S.owl() : S.cricket()) : HB.b === 'space' || HB.b === 'void' ? S.orb() : S.bird());
  buddy.x += ((hero.x - 26) - buddy.x) * Math.min(1, dt * 1.5);
  TS.cam += ((hero.x - vw * .38) - TS.cam) * Math.min(1, dt * 2);
  for (const f of TS.foes) {
    f.t += dt;
    if (f.F.c) { f.x -= 10 * dt; continue; } // walkers stroll towards the hero
    if (f.z <= 0 && f.t > 1.6) { f.t = 0; f.vz = 70; } const was = f.z; f.vz -= 220 * dt; f.z = Math.max(0, f.z + f.vz * dt); if (f.z > 0) f.x -= 14 * dt; if (was > 0 && f.z <= 0) { f.land = .12; if (Math.abs(f.x - hero.x) < 160) tsSnd(S => S.tone(260 + Math.random() * 40, .06, 'sine', .03, .6)); } f.land = Math.max(0, (f.land || 0) - dt);
  }
  if (Math.random() < dt * .06 && !hero.morph) { const cast = HB.cast.filter(k => k !== buddy.skin && k !== hero.skin && !TS.pals.some(p => p.skin === k)); if (cast.length) tsMorph(hero, { skin: pickOf(cast) }); }
  tsMorphTick(hero, dt, gy); tsMorphTick(buddy, dt, gy);
  tsPalsTick(dt, HB, gy);
  // how far the view is through the border: everything in the sky blends smoothly between the two biomes
  const mid = TS.cam + vw / 2, za = tsZoneAt(mid), zi = TS.zones.indexOf(za), zb = TS.zones[zi + 1];
  let A = TB[za.i], Bn = A, bl = 0;
  if (zb) { const d = zb.x - mid; if (d < 90) { Bn = TB[zb.i]; bl = Math.min(1, Math.max(0, (90 - d) / 180)); } }
  if (zi > 0) { const d = mid - za.x; if (d < 90) { const pv = TB[TS.zones[zi - 1].i]; Bn = A; A = pv; bl = .5 + d / 180; } }
  const sm = bl * bl * (3 - 2 * bl), mixS = (k, j) => tsMix(A[k][j], Bn[k][j], sm), night = A.night + (Bn.night - A.night) * sm;
  // draw: sky, sun or moon, stars, clouds, two rows of hills, trees, ground, then everything on it
  x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false;
  const sky = x.createLinearGradient(0, 0, 0, ch); sky.addColorStop(0, mixS('sky', 0)); sky.addColorStop(.7, mixS('sky', 1)); x.fillStyle = sky; x.fillRect(0, 0, cw, ch);
  x.setTransform(P, 0, 0, P, 0, 0);
  if (night > .05) { x.fillStyle = `rgba(255,255,255,${night})`; for (let i = 0; i < 60; i++) { const h = tsHash(i + 7), sx = (h % 997) / 997 * vw, sy = ((h >> 10) % 991) / 991 * vh * .6, tw = .5 + .5 * Math.sin(TS.t * 2 + i); if (tw > .3) x.fillRect(Math.round(sx), Math.round(sy), 1, 1); } }
  const sunA = 1 - sm, celestial = (B, a) => {
    if (a <= .02) return; x.globalAlpha = a; const sx = Math.round(vw * .8), sy = Math.round(vh * (B.sun === 'low' ? .3 : B.sun === 'red' ? .26 : .12));
    if (B.moon) { x.fillStyle = '#f0ecff'; for (let yy = 0; yy < 14; yy++) for (let xx = 0; xx < 14; xx++) if (Math.hypot(xx - 6.5, yy - 6.5) < 6.6 && Math.hypot(xx - 10, yy - 4.5) > 5.6) x.fillRect(sx + xx, sy + yy, 1, 1); } // a pixel crescent
    else if (B.planet) { x.fillStyle = '#7a8ad8'; x.fillRect(sx, sy, 18, 18); x.fillStyle = '#a8b8ff'; x.fillRect(sx + 2, sy + 2, 8, 6); x.fillStyle = '#e8c88a'; x.fillRect(sx - 6, sy + 8, 30, 2); }
    else { x.fillStyle = B.sun === 'red' ? '#ffb08a' : '#fff4b8'; x.fillRect(sx, sy, 14, 14); x.fillStyle = B.sun === 'red' ? '#ff6a3a' : B.sun === 'low' ? '#ffc8a0' : '#ffe27a'; x.fillRect(sx + 2, sy + 2, 10, 10); }
    x.globalAlpha = 1;
  };
  celestial(A, sunA); celestial(Bn, sm);
  const cloudA = 1 - night * .92; if (cloudA > .05) { x.fillStyle = `rgba(255,255,255,${.9 * cloudA})`; for (let i = 0; i < 7; i++) { const cx = ((i * 97 - TS.cam * .15 - TS.t * 4) % (vw + 80) + vw + 80) % (vw + 80) - 40, cy = vh * (.12 + (i % 3) * .08); x.fillRect(Math.round(cx), Math.round(cy), 26, 5); x.fillRect(Math.round(cx) + 5, Math.round(cy) - 4, 14, 4); } }
  [[.25, 16, .62, 0], [.5, 12, .7, 1]].forEach(([par, amp, base, j]) => { x.fillStyle = mixS('hills', j); for (let sx = 0; sx < vw; sx += 2) { const wxp = sx + TS.cam * par, h = Math.sin(wxp * .02) * amp + Math.sin(wxp * .053) * amp * .5; x.fillRect(sx, Math.round(vh * base - h), 2, vh); } });
  // a row of background trees, drifting slower than the ground; each one belongs to the biome under it
  x.globalAlpha = .85;
  for (let i = -1; i < vw / 34 + 2; i++) {
    const base = Math.floor(TS.cam * .7 / 34) + i, tx = Math.round(base * 34 - TS.cam * .7), h = tsHash(base) % 7; if (h < 2) continue;
    const B = TB[tsZoneAt(tx + TS.cam + (h % 3) * 5).i], sp = Art.spr[B.bg[h % B.bg.length]]; if (!sp) continue;
    x.drawImage(sp, tx + (h % 3) * 5, gy - sp.height + 4 - (h % 2) * 3);
  }
  tsFarTick(x, dt, vw, gy);
  x.globalAlpha = 1; x.fillStyle = `rgba(${mixRgb(A.strip, Bn.strip, sm)},.45)`; x.fillRect(0, gy - 26, vw, 26);
  // ground tiles: the border between biomes is ragged, one row at a time
  const gx0 = -Math.floor(TS.cam % 16) - 16;
  for (let sx = gx0; sx < vw + 16; sx += 16) for (let sy = gy; sy < vh + 16; sy += 16) {
    const wxp = sx + TS.cam, row = (sy - gy) / 16 | 0, jag = ((tsHash(row * 31 + Math.floor(wxp / 400)) % 3) - 1) * 16;
    const B = TB[tsZoneAt(wxp + 8 + jag).i]; x.drawImage(Art.spr[B.ground + ((Math.floor(wxp / 16) + sy) & 3)] || Art.spr.grass0, sx, sy);
  }
  for (let sx = 0; sx < vw; sx += 4) { x.fillStyle = TB[tsZoneAt(sx + TS.cam).i].edge; x.fillRect(sx, gy, 4, 1); }
  const wx = v => Math.round(v - TS.cam);
  for (const o of TS.objs) { const sp = Art.spr[o.k]; if (!sp) continue; o.flash -= dt; o.sq *= Math.pow(.02, dt); x.save(); x.translate(wx(o.x), gy + 2); x.scale(1 + o.sq * .3, 1 - o.sq * .3); x.drawImage(o.flash > 0 ? whiteOf(sp) : sp, -(sp.width >> 1), -sp.height); x.restore(); }
  for (const f of TS.foes) {
    let sp;
    if (f.F.c) sp = Chars.get(f.F.c, 'front', Math.floor(TS.t * 6) % 4, f.F.hat || null);
    else sp = Art.spr[f.F.s + (f.land > 0 ? 1 : 0)] || Art.spr[f.F.s + '0'];
    if (!sp) continue;
    x.save(); x.translate(wx(f.x), gy + 2 - Math.round(f.z || 0)); x.scale(-1, 1); if (f.F.hue) x.filter = `hue-rotate(${f.F.hue}deg) brightness(1.2)`; x.drawImage(sp, -(sp.width >> 1), -sp.height); x.restore();
  }
  for (const f of TS.pals) { const ps = Chars.get(f.skin, 'front', f.moving ? Math.floor(TS.t * 8 + f.ph) % 4 : 0), py = f.moving ? -Math.round(Math.abs(Math.sin(TS.t * 12 + f.ph)) * 1.2) : 0; x.save(); x.translate(wx(f.x), gy + 1 + py); if (f.dir < 0) x.scale(-1, 1); x.globalAlpha = Math.min(1, f.a); x.drawImage(ps, -(ps.width >> 1), -ps.height); x.restore(); }
  x.globalAlpha = 1;
  const drawWho = (who, sp, yy) => { x.save(); x.translate(wx(who.x), gy + 1 + yy - Math.round(who.hopY || 0)); x.scale(who.sx || 1, who.sy || 1); x.drawImage(sp, -(sp.width >> 1), -sp.height); x.restore(); };
  const bs = Chars.get(buddy.skin, 'front', buddy.morph ? 0 : Math.floor(TS.t * 8 + 2) % 4), by = buddy.morph ? 0 : -Math.round(Math.abs(Math.sin(TS.t * 12)) * 1.2);
  drawWho(buddy, bs, by);
  const busy = foe || ahead, swinging = busy && hero.swing < .22, hs = Chars.get(hero.skin, 'front', swinging ? 'swing' : busy ? 0 : Math.floor(TS.t * 8) % 4, hero.hat, hero.face, hero.shirt, hero.back), hy = busy ? 0 : -Math.round(Math.abs(Math.sin(TS.t * 12)) * 1.4);
  drawWho(hero, hs, hero.morph ? 0 : hy);
  if (swinging) { const a = hero.swing / .22, ang = (a < .3 ? -2.3 - a : -2.6 + (1 - (1 - (a - .3) / .7) ** 3) * 3.6); x.save(); x.translate(wx(hero.x) + 5, gy - 14); x.rotate(ang); x.drawImage(Art.spr[foe ? HB.wep : HB.tool] || Art.spr.pick_iron, -2, -12); x.restore(); }
  for (let i = TS.parts.length - 1; i >= 0; i--) { const p = TS.parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; if (p.t > .6) { TS.parts.splice(i, 1); continue; } x.fillStyle = p.col; x.fillRect(wx(p.x), Math.round(p.y), 2, 2); }
  for (let i = TS.drops.length - 1; i >= 0; i--) { const d = TS.drops[i]; d.t += dt; if (d.t < .5) { d.x += d.vx * dt; d.vy += 240 * dt; d.y = Math.min(gy - 6, d.y + d.vy * dt); } else { d.x += (hero.x - d.x) * Math.min(1, dt * 8); d.y += (gy - 16 - d.y) * Math.min(1, dt * 8); if (Math.abs(d.x - hero.x) < 3) { TS.drops.splice(i, 1); TS.pp = Math.min(12, (TS.pp || 0) + 1); TS.ppT = .5; tsSnd(S => S.pick(TS.pp)); continue; } } const sp = Art.spr['i_' + d.id]; if (sp) x.drawImage(sp, wx(d.x) - 7, Math.round(d.y) - 7); }
  // the hour: tint everything (dusk is warm, night is blue), then weather and glowing bits on top
  x.globalCompositeOperation = 'multiply'; x.fillStyle = tsMix(A.mul, Bn.mul, sm); x.fillRect(0, 0, vw, vh); x.globalCompositeOperation = 'source-over';
  tsWeather(x, dt, vw, vh, gy, A.wx, (1 - sm)); tsWeather(x, dt, vw, vh, gy, Bn.wx, sm);
  for (let i = TS.fx.length - 1; i >= 0; i--) { const p = TS.fx[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.wob) p.x += Math.sin(TS.t * 3 + p.ph) * p.wob * dt; if (p.t > p.life || p.y > vh + 4) { TS.fx.splice(i, 1); continue; }
    const a = Math.min(1, p.t * 3, (p.life - p.t) * 2) * (p.glow ? .6 + .4 * Math.sin(TS.t * 5 + p.ph) : 1); x.globalAlpha = Math.max(0, a); x.fillStyle = p.col; x.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s * (p.tall || 1)); }
  x.globalAlpha = 1;
  // the menu buttons and save cards take on the scene's colours
  let dh = Bn.ui - A.ui; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
  const uh = Math.round(A.ui + dh * sm), ttl = $('title');
  if (TS.uiH !== uh) { TS.uiH = uh; ttl.style.setProperty('--th', uh + 'deg'); ttl.style.setProperty('--tlogo', tsMix(A.logo, Bn.logo, sm)); ttl.style.setProperty('--tcard', tsMix(tsMix(A.logo, Bn.logo, sm).replace(/rgb\((\d+),(\d+),(\d+)\)/, (m, r, g, b) => '#' + [r, g, b].map(v => (+v).toString(16).padStart(2, '0')).join('')), '#120b18', .62)); ttl.style.setProperty('--tglow', `rgba(255,255,255,${(night * .55).toFixed(2)})`); ttl.style.setProperty('--tsky', tsMix(A.sky[0], Bn.sky[0], sm)); }
  // the biome's name fades in as you enter it
  const L = TS.label, la = TSO.label ? Math.min(1, L.t / .8, Math.max(0, (4 - L.t) / .8)) : 0;
  if (la > 0) { x.save(); x.globalAlpha = la * .85; x.font = '12px Game, monospace'; x.textBaseline = 'top'; x.fillStyle = '#120b18'; x.fillText(TB[L.i].name, 7, 7); x.fillStyle = '#ffffff'; x.fillText(TB[L.i].name, 6, 6); x.restore(); }
}
// far away: little figures and monsters wandering about in the distance, dimmer and slower than the road
function tsFarTick(x, dt, vw, gy) {
  const PAR = .7, F = TS.far;
  if (TSO.far && F.length < 5 && Math.random() < dt * .5) {
    const fromRight = Math.random() < .5, px = TS.cam * PAR + (fromRight ? vw + 20 : -20), B = TB[tsZoneAt(px / PAR + (fromRight ? 0 : vw * .3)).i];
    const foe = Math.random() < .45, Fd = foe ? pickOf(B.foes) : null;
    F.push({ px, dir: fromRight ? -1 : 1, sp: rand(6, 14), foe: Fd, skin: foe ? null : pickOf([...B.cast, ...B.buddy, ...TS_FRIENDS]), y: -irand(0, 3), t: rand(0, 3), stop: 0 });
  }
  for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i]; f.t += dt;
    if (f.stop > 0) f.stop -= dt; else { f.px += f.dir * f.sp * dt; if (Math.random() < dt * .15) f.stop = rand(.6, 2); }
    const sx = Math.round(f.px - TS.cam * PAR); if (sx < -40 || sx > vw + 40) { F.splice(i, 1); continue; }
    let sp;
    if (f.foe) sp = f.foe.c ? Chars.get(f.foe.c, 'front', f.stop > 0 ? 0 : Math.floor(f.t * 6) % 4, f.foe.hat || null) : Art.spr[f.foe.s + (Math.floor(f.t * 3) % 2)] || Art.spr[f.foe.s + '0'];
    else sp = Chars.get(f.skin, 'front', f.stop > 0 ? 0 : Math.floor(f.t * 7) % 4);
    if (!sp) continue;
    const hop = f.foe && !f.foe.c ? Math.round(Math.abs(Math.sin(f.t * 4)) * 3) : f.stop > 0 ? 0 : Math.round(Math.abs(Math.sin(f.t * 10)) * 1);
    // they stand on the same line as the background trees, solid but a little darker so they read as far away
    x.save(); x.translate(sx, gy + 2 + f.y - hop); if (f.dir < 0 && f.foe && !f.foe.c) x.scale(-1, 1); x.filter = `${f.foe && f.foe.hue ? `hue-rotate(${f.foe.hue}deg) ` : ''}brightness(.72) saturate(.8)`;
    x.drawImage(sp, -(sp.width >> 1), -sp.height); x.restore();
  }
}
// friends who join the walk for a while: they jog in, follow along, then wave and head off
function tsPalsTick(dt, B, gy) {
  TS.palT -= dt;
  if (!TSO.pals) for (const p of TS.pals) p.stay = Math.min(p.stay, 0);
  if (TSO.pals && TS.palT <= 0 && TS.pals.filter(p => !p.leaving).length < 2) {
    TS.palT = rand(10, 22);
    const taken = new Set([hero.skin, buddy.skin, ...TS.pals.map(p => p.skin)]), opts = [...B.cast, ...B.buddy, ...TS_FRIENDS].filter(k => !taken.has(k) && Chars.SKINS[k]);
    if (opts.length) { tsSnd(S => [523, 784].forEach((f, i) => S.tone(f, .07, 'triangle', .03, 0, i * .08))); const fromBack = Math.random() < .6; const used = TS.pals.filter(p => !p.leaving).map(p => p.slot), slot = [-48, -70, -92].find(v => !used.includes(v)) || -92;
      TS.pals.push({ skin: pickOf(opts), x: fromBack ? TS.cam - 20 : TS.cam + 420, slot, stay: rand(14, 26), a: 0, dir: 1, ph: rand(0, 4), leaving: false, moving: true }); }
  } else if (TS.palT <= 0) TS.palT = 5;
  for (let i = TS.pals.length - 1; i >= 0; i--) {
    const p = TS.pals[i]; p.a = Math.min(1, p.a + dt * 2); p.stay -= dt;
    if (p.stay <= 0 && !p.leaving) { p.leaving = true; tsSnd(S => [784, 523].forEach((f, i) => S.tone(f, .07, 'triangle', .03, 0, i * .08))); for (let k = 0; k < 6; k++) TS.parts.push({ x: p.x, y: gy - 22, vx: rand(-15, 15), vy: rand(-40, -20), t: 0, col: '#ffd23f' }); }
    const target = p.leaving ? p.x - 60 : hero.x + p.slot, d = target - p.x;
    p.moving = Math.abs(d) > 3; p.dir = d < 0 ? -1 : 1;
    p.x += Math.sign(d) * Math.min(Math.abs(d), (p.leaving ? 34 : Math.abs(d) > 30 ? 60 : 32) * dt);
    if (p.leaving && p.x < TS.cam - 40) TS.pals.splice(i, 1);
  }
}
// weather for one biome, spawned at a rate scaled by how much of the view that biome covers
function tsWeather(x, dt, vw, vh, gy, kind, w) {
  if (!kind || w < .02) return;
  const rate = { leaf: 1.2, dust: 6, snow: 14, firefly: 3, ash: 10, rain: 40, star: .6, mote: 5, sprinkle: 5 }[kind] * w;
  let n = rate * dt; while (n > 0) { if (Math.random() < n) {
    const P = TS.fx;
    if (kind === 'snow') P.push({ x: rand(0, vw + 40), y: -4, vx: rand(-12, -4), vy: rand(14, 26), s: Math.random() < .3 ? 2 : 1, col: '#ffffff', t: 0, life: 12, wob: 8, ph: rand(0, 6) });
    else if (kind === 'ash') P.push({ x: rand(0, vw + 40), y: -4, vx: rand(-10, 4), vy: rand(10, 20), s: 1, col: Math.random() < .3 ? '#ff8a4a' : '#5a4a50', t: 0, life: 12, wob: 6, ph: rand(0, 6), glow: 0 });
    else if (kind === 'rain') P.push({ x: rand(0, vw + 60), y: -6, vx: -30, vy: 160, s: 1, tall: 4, col: 'rgba(200,230,255,.6)', t: 0, life: 3 });
    else if (kind === 'leaf') P.push({ x: vw + 4, y: rand(0, gy - 20), vx: rand(-30, -16), vy: rand(4, 12), s: 2, col: pickOf(['#7bdc69', '#ffb8d0', '#5fae6a']), t: 0, life: 14, wob: 14, ph: rand(0, 6) });
    else if (kind === 'dust') P.push({ x: vw + 4, y: rand(gy - 40, gy), vx: rand(-60, -30), vy: rand(-3, 3), s: 1, col: 'rgba(240,220,170,.7)', t: 0, life: 8 });
    else if (kind === 'firefly') P.push({ x: rand(0, vw), y: rand(gy - 60, gy - 4), vx: rand(-6, 6), vy: rand(-4, 2), s: 1, col: '#e8ff7a', t: 0, life: rand(3, 6), wob: 10, ph: rand(0, 6), glow: 1 });
    else if (kind === 'mote') P.push({ x: rand(0, vw), y: rand(10, gy), vx: rand(-4, 4), vy: rand(-10, -4), s: 1, col: pickOf(['#b884ff', '#e07bff', '#ffffff']), t: 0, life: rand(3, 6), glow: 1, ph: rand(0, 6) });
    else if (kind === 'sprinkle') P.push({ x: rand(0, vw + 40), y: -4, vx: rand(-8, 0), vy: rand(18, 30), s: 2, col: pickOf(['#ff7ad9', '#7fd0ff', '#ffd23f', '#7bdc69', '#ffffff']), t: 0, life: 12, wob: 4, ph: rand(0, 6) });
    else if (kind === 'star') P.push({ x: rand(vw * .3, vw + 40), y: rand(0, vh * .3), vx: -160, vy: 60, s: 1, tall: 1, col: '#ffffff', t: 0, life: .8 });
  } n -= 1; }
}

Art.init(); gearInit(); mgInit(); meadowArt(); moreInit();
for (const [k, w, h] of [['s', 10, 4], ['m', 16, 5], ['l', 30, 8]]) { const s = Art.mk(w, h); s.ell(w / 2, h / 2, w / 2, h / 2, 'rgba(29,20,36,.28)'); shadows[k] = s.c; }
const root = document.documentElement.style;
for (const f of ['panel', 'card', 'inset', 'btn', 'btn2', 'btnOff', 'tabOn', 'bar', 'gold', 'solid']) root.setProperty('--f-' + f, `url(${Art.urls['f_' + f]})`);
document.querySelectorAll('img[data-i]').forEach(i => i.src = Art.urls[i.dataset.i]);
resize();
// save slots on the title screen
function slotHTML(i) {
  const d = readSlot(i);
  if (!d) return `<div class="sl empty card"><div class="port inset"></div><div><b>Slot ${i + 1}</b><p>Empty</p></div><div class="bt"><button class="pbtn y" data-new="${i}">New game</button><button class="pbtn" data-import="${i}" title="Bring in a save from another device">Import</button></div></div>`;
  const lands = (d.lands || []).filter(l => l.o).length, when = d.saved ? new Date(d.saved).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
  const w = d.ward || { skin: 'verzee' }, skin = Chars.SKINS[w.skin] && !Chars.SKINS[w.skin].npc ? w.skin : 'verzee';
  return `<div class="sl card"><div class="port inset"><img src="${Chars.url(skin, Chars.ACC[w.hat] ? w.hat : null, Chars.ACC[w.face] ? w.face : null, Chars.ACC[w.shirt] ? w.shirt : null, Chars.ACC[w.back] ? w.back : null)}" alt=""></div><div><b>Slot ${i + 1} &middot; Level ${d.lvl || 1}</b><p>Day ${d.day || 1} &middot; ${lands} land${lands === 1 ? '' : 's'} &middot; ${d.coins || 0} coins${when ? ' &middot; ' + when : ''}</p></div>
    <div class="bt"><button class="pbtn y" data-load="${i}">Play</button><button class="pbtn" data-export="${i}" title="Move this save to another device">Export</button><button class="pbtn" data-del="${i}" title="Delete this save">Delete</button></div></div>`;
}
function showSlots() {
  $('slots').innerHTML = `<h2 class="slothead">${slotMode === 'sandbox' ? 'Sandbox saves <span>every land, endless coins and items, cheat console</span>' : 'Survival saves'}</h2>` + SLOT_KEYS.map((_, i) => slotHTML(i)).join('');
  $('slots').hidden = false; $('btnPlay').classList.toggle('y', slotMode === 'survival'); $('btnSandbox').classList.toggle('y', slotMode === 'sandbox');
}
$('btnPlay').addEventListener('click', () => { Snd.init(); Snd.click(); slotMode = 'survival'; showSlots(); });
$('btnSandbox').addEventListener('click', () => { Snd.init(); Snd.click(); slotMode = 'sandbox'; showSlots(); });
$('btnSettings').addEventListener('click', () => { Snd.init(); openMenu('settings'); });
$('btnHelp').addEventListener('click', () => { Snd.init(); openMenu('help'); });
$('slots').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.load) start(+d.load, false);
  else if (d.new) start(+d.new, true);
  else if (d.export) openExport(+d.export);
  else if (d.import) openImport(+d.import);
  else if (d.del) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure?'; b.classList.add('y'); return; } deleteSlot(+d.del); Snd.click(); showSlots(); }
});
// browsers only allow sound after a click or key press: the title music starts then if it couldn't before
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { Snd.init(); Music.waiting = false; }, { once: true });
muteIcon();
if (window.WALLPAPER) wallStart(); else splashStart();
requestAnimationFrame(frame);

// ---------------- Wallpaper Engine: only the walking scene, no menus, with settings from the wallpaper's properties panel ----------------
function wallStart() {
  document.body.classList.add('wall'); if ($('splash')) $('splash').hidden = true; $('title').classList.remove('wait');
  SET.music = false; SET.muted = false; // just for this page, never saved
  Snd.init(); wallApply();
}
function wallApply() { $('title').classList.toggle('wlogo', !!TSO.logo); }
window.wallpaperPropertyListener = {
  applyUserProperties(p) {
    const has = k => p[k] && p[k].value !== undefined, v = k => p[k].value;
    if (has('biome')) {
      TSO.biome = TB.findIndex(b => b.b === v('biome')); TS.order = [];
      // the new biome starts a few steps ahead
      const at = hero.x + 140; TS.zones = TS.zones.filter(z => z.x <= hero.x); TS.zones.push({ x: at, i: tsNextBiome() });
      TS.objs = TS.objs.filter(o => o.x < at); TS.foes = TS.foes.filter(f => f.x < at); TS.next = Math.max(TS.next > at ? at + 20 : TS.next, hero.x + 30);
    }
    if (has('speed')) TSO.speed = +v('speed');
    if (has('showname')) TSO.label = !!v('showname');
    if (has('wanderers')) TSO.far = !!v('wanderers');
    if (has('friends')) TSO.pals = !!v('friends');
    if (has('logo')) TSO.logo = !!v('logo');
    if (has('sfx')) TSO.sfx = Math.max(0, Math.min(100, +v('sfx'))) / 100;
    if (has('pixelsize')) TSO.scale = +v('pixelsize') || 0;
    wallApply();
  },
};

// console hook for testing and tuning
window.isles = { get G() { return G; }, get time() { return time; }, foes, shots, critters, start, fx, makeFoe, landExtras, interact, useHot, startDisaster, endDisaster, enterDungeon, exitDungeon, orbApply, useItem, give(id, n = 10) { if (id === 'coin') G.coins += n; else addItem(id, n); uiDirty(); }, xp(n) { addXP(n); }, save, setClock(c) { G.clock = c; }, weather(k) { G.weather = { kind: k, t: 120 }; }, WX };
