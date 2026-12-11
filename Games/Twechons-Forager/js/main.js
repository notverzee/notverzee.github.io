// Twechon Isles — boot and main loop.
function resize() {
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
    const paused = ui.mode === 'menu' || (G && G.dead); // big menus and the game-over screen pause the world
    if (!paused) { update(dt); render(); }
    uiTick(dt);
    if ((saveClock += dt) > 30) { saveClock = 0; save(); savedBlip(); }
  } else titleTick(dt);
  Music.tick(dt);
}
function savedBlip() { const el = $('saved'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', save);

function start(i, fresh) {
  Snd.init(); slot = i;
  if (fresh || !(G = load(i))) { newGame(); if (slotMode === 'sandbox') setupSandbox(); }
  if (slotMode === 'sandbox') { G.mode = 'sandbox'; G.sbx = G.sbx || { god: 0 }; if (!G.sbxExtras) sandboxExtras(); } else delete G.mode;
  sandboxHud();
  foes.length = 0; shots.length = 0; critters.length = 0; dgObjs.length = 0; fxDirty();
  rebuildOcc(); snapCam();
  $('title').hidden = true; running = true; save();
}

// title screen: a little side-scrolling world where Verzee wanders, mines and fights on his own
const TS = { cam: 0, objs: [], parts: [], drops: [], foes: [], next: 80, t: 0 };
const TS_KINDS = [['tree', 3, 'wood'], ['pine', 3, 'wood'], ['rock', 4, 'stone'], ['iron', 5, 'ironOre'], ['gold', 5, 'goldOre'], ['bush', 1, 'berries'], ['flower0', 1, 'flower'], ['cotton', 1, 'cotton'], ['iron', 5, 'ironOre']];
const TS_CAST = ['verzee', 'vortex', 'mender', 'sticky', 'shadow'];
const hero = { x: 40, state: 'walk', t: 0, swing: 9, skin: 'verzee', hat: null, n: 0 }, buddy = { x: 10, skin: 'sticky' };
function titleTick(dt) {
  const c = $('titleBg'), dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr);
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
  const x = c.getContext('2d'), P = Math.max(2, Math.round(ch / 200)), vw = cw / P, vh = ch / P, gy = Math.round(vh * .8);
  TS.t += dt; hero.t += dt; hero.swing += dt;
  // fill the road ahead with things to do
  while (TS.next < TS.cam + vw + 60) { const k = TS_KINDS[Math.random() * TS_KINDS.length | 0]; TS.objs.push({ k: k[0], hp: k[1], drop: k[2], x: TS.next, flash: 0, sq: 0 }); TS.next += 50 + Math.random() * 90; if (Math.random() < .25) TS.foes.push({ x: TS.next - 20, z: 0, vz: 0, hp: 2, dir: -1, t: Math.random() }); }
  TS.objs = TS.objs.filter(o => o.x > TS.cam - 60); TS.foes = TS.foes.filter(f => f.x > TS.cam - 60 && f.hp > 0);
  // the hero: walk, stop at things, mine or fight them, then carry on
  const ahead = TS.objs.find(o => o.x > hero.x - 2 && o.x - hero.x < 16), foe = TS.foes.find(f => Math.abs(f.x - hero.x) < 18);
  if (foe || ahead) {
    if (hero.swing > .45) {
      hero.swing = 0; hero.n++;
      if (foe) { foe.hp--; foe.x += 10; for (let i = 0; i < 5; i++) TS.parts.push({ x: foe.x, y: gy - 6, vx: rand(-30, 30), vy: rand(-50, -10), t: 0, col: '#9eff8f' }); if (foe.hp <= 0) { for (let i = 0; i < 10; i++) TS.parts.push({ x: foe.x, y: gy - 6, vx: rand(-40, 40), vy: rand(-70, -10), t: 0, col: i % 2 ? '#9eff8f' : '#fff' }); TS.drops.push({ id: 'goo', x: foe.x, y: gy - 6, vx: rand(-20, 20), vy: -60, t: 0 }); } }
      else { ahead.hp--; ahead.flash = .08; ahead.sq = .25; for (let i = 0; i < 4; i++) TS.parts.push({ x: ahead.x, y: gy - 8, vx: rand(-30, 30), vy: rand(-50, -10), t: 0, col: '#ffffff' });
        if (ahead.hp <= 0) { TS.objs.splice(TS.objs.indexOf(ahead), 1); for (let i = 0; i < 10; i++) TS.parts.push({ x: ahead.x, y: gy - 10, vx: rand(-40, 40), vy: rand(-70, -10), t: 0, col: '#e8e0f0' }); for (let i = 0; i < 2; i++) TS.drops.push({ id: ahead.drop, x: ahead.x, y: gy - 8, vx: rand(-25, 25), vy: rand(-80, -50), t: 0 }); } }
    }
  } else hero.x += 30 * dt;
  buddy.x += ((hero.x - 26) - buddy.x) * Math.min(1, dt * 1.5);
  TS.cam += ((hero.x - vw * .38) - TS.cam) * Math.min(1, dt * 2);
  for (const f of TS.foes) { f.t += dt; if (f.z <= 0 && f.t > 1.6) { f.t = 0; f.vz = 70; } const was = f.z; f.vz -= 220 * dt; f.z = Math.max(0, f.z + f.vz * dt); if (f.z > 0) f.x -= 14 * dt; if (was > 0 && f.z <= 0) f.land = .12; f.land = Math.max(0, (f.land || 0) - dt); }
  if (Math.random() < dt * .08) { const cast = TS_CAST.filter(k => k !== buddy.skin); hero.skin = cast[Math.random() * cast.length | 0]; }
  // draw: sky, sun, clouds, two rows of hills, ground, then everything on it
  x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false;
  const sky = x.createLinearGradient(0, 0, 0, ch); sky.addColorStop(0, '#5aa8e6'); sky.addColorStop(.7, '#bfe6ff'); x.fillStyle = sky; x.fillRect(0, 0, cw, ch);
  x.setTransform(P, 0, 0, P, 0, 0);
  x.fillStyle = '#fff4b8'; x.fillRect(Math.round(vw * .8), Math.round(vh * .12), 14, 14); x.fillStyle = '#ffe27a'; x.fillRect(Math.round(vw * .8) + 2, Math.round(vh * .12) + 2, 10, 10);
  x.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 7; i++) { const cx = ((i * 97 - TS.cam * .15 - TS.t * 4) % (vw + 80) + vw + 80) % (vw + 80) - 40, cy = vh * (.12 + (i % 3) * .08); x.fillRect(Math.round(cx), Math.round(cy), 26, 5); x.fillRect(Math.round(cx) + 5, Math.round(cy) - 4, 14, 4); }
  for (const [par, col, amp, base] of [[.25, '#8fc9a8', 16, .62], [.5, '#5fae6a', 12, .7]]) { x.fillStyle = col; for (let sx = 0; sx < vw; sx += 2) { const wx = sx + TS.cam * par, h = Math.sin(wx * .02) * amp + Math.sin(wx * .053) * amp * .5; x.fillRect(sx, Math.round(vh * base - h), 2, vh); } }
  // a row of trees in the background, drifting slower than the ground
  x.globalAlpha = .85;
  for (let i = -1; i < vw / 34 + 2; i++) { const base = Math.floor(TS.cam * .7 / 34) + i, tx = Math.round(base * 34 - TS.cam * .7), h = ((base * 2654435761) >>> 0) % 7; if (h < 2) continue; const sp = Art.spr[h % 3 ? 'tree' : 'pine']; x.drawImage(sp, tx + (h % 3) * 5, gy - sp.height + 4 - (h % 2) * 3); }
  x.globalAlpha = 1; x.fillStyle = 'rgba(95,174,106,.45)'; x.fillRect(0, gy - 26, vw, 26);
  const g0 = Art.spr.grass0, gx0 = -Math.floor(TS.cam % 16) - 16;
  for (let sx = gx0; sx < vw + 16; sx += 16) for (let sy = gy; sy < vh + 16; sy += 16) x.drawImage(Art.spr['grass' + ((Math.floor((sx + TS.cam) / 16) + sy) & 3)], sx, sy);
  x.fillStyle = '#86e070'; x.fillRect(0, gy, vw, 1);
  const wx = v => Math.round(v - TS.cam);
  for (const o of TS.objs) { const sp = Art.spr[o.k]; o.flash -= dt; o.sq *= Math.pow(.02, dt); x.save(); x.translate(wx(o.x), gy + 2); x.scale(1 + o.sq * .3, 1 - o.sq * .3); x.drawImage(o.flash > 0 ? whiteOf(sp) : sp, -(sp.width >> 1), -sp.height); x.restore(); }
  for (const f of TS.foes) { const sp = Art.spr['goo' + (f.land > 0 ? 1 : 0)]; x.save(); x.translate(wx(f.x), gy + 2 - Math.round(f.z)); x.scale(-1, 1); x.drawImage(sp, -(sp.width >> 1), -sp.height); x.restore(); } // goos face left, towards the hero
  const walkF = k => hero.state === 'walk' ? Math.floor(TS.t * 8) % 4 : 0;
  const bs = Chars.get(buddy.skin, 'front', Math.floor(TS.t * 8 + 2) % 4), by = -Math.round(Math.abs(Math.sin(TS.t * 12)) * 1.2);
  x.drawImage(bs, wx(buddy.x) - (bs.width >> 1), gy + 1 - bs.height + by);
  const busy = foe || ahead, swinging = busy && hero.swing < .22, hs = Chars.get(hero.skin, 'front', swinging ? 'swing' : busy ? 0 : Math.floor(TS.t * 8) % 4), hy = busy ? 0 : -Math.round(Math.abs(Math.sin(TS.t * 12)) * 1.4);
  x.drawImage(hs, wx(hero.x) - (hs.width >> 1), gy + 1 - hs.height + hy);
  if (swinging) { const a = hero.swing / .22, ang = (a < .3 ? -2.3 - a : -2.6 + (1 - (1 - (a - .3) / .7) ** 3) * 3.6); x.save(); x.translate(wx(hero.x) + 5, gy - 14); x.rotate(ang); x.drawImage(Art.spr[foe ? 'sword_iron' : 'pick_iron'], -2, -12); x.restore(); }
  for (let i = TS.parts.length - 1; i >= 0; i--) { const p = TS.parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; if (p.t > .6) { TS.parts.splice(i, 1); continue; } x.fillStyle = p.col; x.fillRect(wx(p.x), Math.round(p.y), 2, 2); }
  for (let i = TS.drops.length - 1; i >= 0; i--) { const d = TS.drops[i]; d.t += dt; if (d.t < .5) { d.x += d.vx * dt; d.vy += 240 * dt; d.y = Math.min(gy - 6, d.y + d.vy * dt); } else { d.x += (hero.x - d.x) * Math.min(1, dt * 8); d.y += (gy - 16 - d.y) * Math.min(1, dt * 8); if (Math.abs(d.x - hero.x) < 3) { TS.drops.splice(i, 1); continue; } } x.drawImage(Art.spr['i_' + d.id], wx(d.x) - 7, Math.round(d.y) - 7); }
}

Art.init();
for (const [k, w, h] of [['s', 10, 4], ['m', 16, 5], ['l', 30, 8]]) { const s = Art.mk(w, h); s.ell(w / 2, h / 2, w / 2, h / 2, 'rgba(29,20,36,.28)'); shadows[k] = s.c; }
const root = document.documentElement.style;
for (const f of ['panel', 'card', 'inset', 'btn', 'btn2', 'btnOff', 'tabOn', 'bar', 'gold', 'solid']) root.setProperty('--f-' + f, `url(${Art.urls['f_' + f]})`);
document.querySelectorAll('img[data-i]').forEach(i => i.src = Art.urls[i.dataset.i]);
resize();
// save slots on the title screen
function slotHTML(i) {
  const d = readSlot(i);
  if (!d) return `<div class="sl empty card"><div class="port inset"></div><div><b>Slot ${i + 1}</b><p>Empty</p></div><div class="bt"><button class="pbtn y" data-new="${i}">New game</button></div></div>`;
  const lands = (d.lands || []).filter(l => l.o).length, when = d.saved ? new Date(d.saved).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
  const w = d.ward || { skin: 'verzee' }, skin = Chars.SKINS[w.skin] && !Chars.SKINS[w.skin].npc ? w.skin : 'verzee';
  return `<div class="sl card"><div class="port inset"><img src="${Chars.url(skin, Chars.ACC[w.hat] ? w.hat : null, Chars.ACC[w.face] ? w.face : null, Chars.ACC[w.shirt] ? w.shirt : null, Chars.ACC[w.back] ? w.back : null)}" alt=""></div><div><b>Slot ${i + 1} &middot; Level ${d.lvl || 1}</b><p>Day ${d.day || 1} &middot; ${lands} land${lands === 1 ? '' : 's'} &middot; ${d.coins || 0} coins${when ? ' &middot; ' + when : ''}</p></div>
    <div class="bt"><button class="pbtn y" data-load="${i}">Play</button><button class="pbtn" data-del="${i}" title="Delete this save">Delete</button></div></div>`;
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
  else if (d.del) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure?'; b.classList.add('y'); return; } deleteSlot(+d.del); Snd.click(); showSlots(); }
});
// browsers only allow sound after a click or key press: the title music starts then if it couldn't before
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { Snd.init(); Music.waiting = false; }, { once: true });
muteIcon();
requestAnimationFrame(frame);

// console hook for testing and tuning
window.isles = { get G() { return G; }, get time() { return time; }, foes, shots, critters, start, fx, makeFoe, landExtras, interact, useHot, startDisaster, endDisaster, enterDungeon, exitDungeon, orbApply, useItem, give(id, n = 10) { if (id === 'coin') G.coins += n; else addItem(id, n); uiDirty(); }, xp(n) { addXP(n); }, save, setClock(c) { G.clock = c; }, weather(k) { G.weather = { kind: k, t: 120 }; }, WX };
