// Twechon's Forager — start-up splash: "A Game By" and the Twechon logo over a little living scene.
// The scene is the title world seen differently: night around a campfire, turning to dawn while the cast walks by.
// Click, tap or press any key to skip. Then the scene breaks up into pixel blocks to show the title screen.

const SPL = { on: false, t: 0, exit: -1, stars: [], flies: [], parade: [], parts: [], cells: null, ready: false, gate: false, au: null, hold: false, outT: 0 };
const SPL_SONG = 'waking-in-the-field';      // the splash plays the start of this track, fading in and then out
const splVol = () => SET.music && !SET.muted ? SET.musicVol : 0;
const SPL_LEN = 4.6, SPL_OUT = .7;           // seconds until it leaves on its own, and how long the pixel wipe takes
const mixHex = (a, b, u) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; };
const sky3 = (u, n, d, y) => u < .5 ? mixHex(n, d, u * 2) : mixHex(d, y, (u - .5) * 2); // night -> dawn -> day

function splashStart() {
  const el = $('splash'); if (!el) return;
  SPL.on = true; SPL.t = 0; SPL.exit = -1; el.hidden = false; $('title').classList.add('wait');
  for (let i = 0; i < 90; i++) SPL.stars.push({ x: Math.random(), y: Math.random() * .55, s: Math.random() < .2 ? 2 : 1, ph: Math.random() * 6 });
  for (let i = 0; i < 14; i++) SPL.flies.push({ x: Math.random(), y: .58 + Math.random() * .25, ph: Math.random() * 6, sp: .4 + Math.random() * .6 });
  // the parade: Verzee leads, friends follow, a couple of goos hop behind
  [['verzee', 0], ['sticky', 1.1], ['vortex', 2.1], ['mender', 3.0], ['goo', 3.7], ['goo', 4.2]].forEach(([k, d]) => SPL.parade.push({ k, d, x: -30 - d * 26, z: 0, vz: 0, t: Math.random() }));
  // the music: browsers only allow sound after a click or key press, so if it's blocked we ask for one click first
  SPL.hold = true; SPL.au = new Audio(`music/${SPL_SONG}.mp3`); SPL.au.volume = 0;
  const go = () => { try { Snd.init(); } catch (e) { } SPL.ready = true; SPL.gate = false; $('splash').classList.remove('gate'); };
  SPL.au.play().then(go).catch(() => { SPL.gate = true; $('splash').classList.add('gate'); });
  const skip = e => {
    if (!SPL.on) return; if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    if (SPL.gate) { Snd.init(); SPL.au.play().catch(() => {}); go(); return; } // this click starts the splash, with its music
    if (SPL.ready) splashLeave();
  };
  addEventListener('keydown', skip); $('splash').addEventListener('pointerdown', skip);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) SPL.t = 2.2;
}
function splashLeave() {
  if (SPL.exit >= 0) return;
  SPL.exit = SPL.t; $('splash').classList.add('out');
}
function splashEnd() {
  SPL.on = false; $('splash').hidden = true; $('title').classList.remove('wait');
  // let the song finish fading out over the title screen, then hand over to the title music
  const au = SPL.au, v0 = au ? au.volume : 0, t0 = performance.now();
  const fade = () => { const k = (performance.now() - t0) / 1600; if (!au || k >= 1) { if (au) au.pause(); SPL.hold = false; return; } au.volume = v0 * (1 - k) ** 2; requestAnimationFrame(fade); };
  fade();
}

function splashTick(dt) {
  if (!SPL.on) return;
  if (!SPL.ready) { const c = $('splashBg'), x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); return; } // waiting for the first click
  SPL.t += dt; const t = SPL.t;
  // music volume: a slow fade in, then down again as the splash leaves
  if (SPL.au) { const fin = Math.min(1, t / 1.8), fout = SPL.exit >= 0 ? Math.max(.25, 1 - (t - SPL.exit) / SPL_OUT * .75) : 1; SPL.au.volume = Math.max(0, Math.min(1, splVol() * fin * fin * fout)); }
  if (t > 1.05 && !SPL.blip) { SPL.blip = 1; if (Snd.tone) for (let i = 0; i < 4; i++) setTimeout(() => Snd.tone(180 + Math.random() * 900, .04, 'square', .025), 150 + i * 70); } // the logo's glitch
  if (t > SPL_LEN && SPL.exit < 0) splashLeave();
  const c = $('splashBg'), dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr);
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; SPL.cells = null; }
  const x = c.getContext('2d'), P = Math.max(2, Math.round(ch / 200)), vw = cw / P, vh = ch / P, gy = Math.round(vh * .8);
  const u = Math.max(0, Math.min(1, (t - 1.6) / 2.2)), dark = 1 - u; // 0 = night, 1 = morning
  // labels: "A Game By" appears, then the logo lands with a glitch
  $('splash').classList.toggle('s1', t > .45); $('splash').classList.toggle('s2', t > 1.05); $('splash').classList.toggle('s3', t > 1.5);

  x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.globalAlpha = 1;
  const g = x.createLinearGradient(0, 0, 0, ch);
  g.addColorStop(0, sky3(u, '#0b0820', '#3b2a6e', '#5aa8e6')); g.addColorStop(.75, sky3(u, '#221a48', '#ff9e7a', '#bfe6ff'));
  x.fillStyle = g; x.fillRect(0, 0, cw, ch);
  x.setTransform(P, 0, 0, P, 0, 0);
  // stars twinkle and fade as the sky brightens; the moon sinks, the sun comes up
  for (const s of SPL.stars) { const a = dark * (.5 + .5 * Math.sin(t * 3 + s.ph)); if (a < .05) continue; x.globalAlpha = a; x.fillStyle = '#ffffff'; x.fillRect(Math.round(s.x * vw), Math.round(s.y * vh), s.s, s.s); }
  x.globalAlpha = dark; const my = Math.round(vh * (.14 + u * .5));
  x.fillStyle = '#f4eefc'; x.fillRect(Math.round(vw * .18), my, 14, 14); x.fillStyle = '#d8cff0'; x.fillRect(Math.round(vw * .18) + 8, my + 3, 4, 4); x.fillRect(Math.round(vw * .18) + 3, my + 9, 3, 3);
  x.globalAlpha = Math.min(1, u * 1.6); const sy = Math.round(vh * (.75 - u * .58));
  x.fillStyle = '#fff4b8'; x.fillRect(Math.round(vw * .8), sy, 14, 14); x.fillStyle = '#ffe27a'; x.fillRect(Math.round(vw * .8) + 2, sy + 2, 10, 10);
  x.globalAlpha = 1;
  // a shooting star early on
  if (t > .3 && t < 1.1) { const k = (t - .3) / .8; x.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { x.globalAlpha = (1 - i / 8) * (1 - k); x.fillRect(Math.round(vw * (.55 + k * .3) - i * 3), Math.round(vh * (.08 + k * .12) - i * 1.2), 2, 1); } x.globalAlpha = 1; }
  // hills, coloured for the time of day
  [[.25, ['#1b2a3a', '#5d6aa0', '#8fc9a8'], 16, .62], [.5, ['#16301f', '#4a6a5a', '#5fae6a'], 12, .7]].forEach(([par, cols, amp, base], j) => {
    x.fillStyle = sky3(u, ...cols); for (let sx = 0; sx < vw; sx += 2) { const wx = sx + 400 * par + t * 3 * (j + 1), h = Math.sin(wx * .02) * amp + Math.sin(wx * .053) * amp * .5; x.fillRect(sx, Math.round(vh * base - h), 2, vh); }
  });
  // ground
  for (let sx = 0; sx < vw + 16; sx += 16) for (let yy = gy; yy < vh + 16; yy += 16) x.drawImage(Art.spr['grass' + ((Math.floor(sx / 16) + yy) & 3)], sx, yy);
  x.fillStyle = '#86e070'; x.fillRect(0, gy, vw, 1);
  // a dirt path along the front, where the parade walks
  const lane = Math.min(Math.round(vh) - 4, gy + 20);
  x.fillStyle = '#c9a66b'; x.fillRect(0, lane - 5, vw, 6); x.fillStyle = '#b08850'; x.fillRect(0, lane, vw, 1); x.fillStyle = '#dcc08a'; for (let sx = 0; sx < vw; sx += 7) x.fillRect(sx, lane - 3, 2, 1);
  // trees along the back
  for (let i = 0; i < vw / 40 + 1; i++) { const sp = Art.spr[i % 3 ? 'tree' : 'pine']; x.drawImage(sp, i * 40 + (i % 2) * 9 - 6, gy - sp.height + 2); } // the back row, behind the path
  // the campfire, centre left, with sparks
  const fx0 = Math.round(vw * .3), cf = Art.spr.campfire;
  if (cf) x.drawImage(cf, fx0 - (cf.width >> 1), gy + 6 - cf.height); // the fire sits just off the path, behind it
  const fl = Math.floor(t * 10) % 3;
  x.fillStyle = '#ff7a2e'; x.fillRect(fx0 - 3, gy - 6 - fl, 6, 6 + fl); x.fillStyle = '#ffd23f'; x.fillRect(fx0 - 2, gy - 4 - fl, 4, 4 + fl); x.fillStyle = '#fff3b0'; x.fillRect(fx0 - 1, gy - 2, 2, 2);
  if (Math.random() < dt * 14) SPL.parts.push({ x: fx0 + rand(-2, 2), y: gy - 6, vx: rand(-6, 6), vy: rand(-28, -14), t: 0, life: rand(.5, 1), col: Math.random() < .5 ? '#ffb347' : '#ffd23f' });
  // night darkening over the ground, with warm light around the fire
  if (dark > 0) {
    const sh = x.createLinearGradient(0, gy - 70, 0, gy + 10); sh.addColorStop(0, 'rgba(11,8,32,0)'); sh.addColorStop(1, 'rgba(11,8,32,.6)');
    x.globalAlpha = dark; x.fillStyle = sh; x.fillRect(0, gy - 70, vw, 80); x.fillStyle = 'rgba(11,8,32,.6)'; x.fillRect(0, gy + 10, vw, vh);
    const glow = x.createRadialGradient(fx0, gy - 4, 2, fx0, gy - 4, 46 + Math.sin(t * 9) * 3); glow.addColorStop(0, 'rgba(255,179,71,.45)'); glow.addColorStop(1, 'rgba(255,179,71,0)');
    x.fillStyle = glow; x.fillRect(fx0 - 52, gy - 56, 104, 104);
    x.globalAlpha = 1;
  }
  // the parade walks across once the logo is up, along the path in front of the trees and the fire
  for (const p of SPL.parade) {
    if (t < 1.2 + p.d * .15) continue;
    p.t += dt; p.x += (p.k === 'goo' ? 30 : 34) * dt;
    if (p.k === 'goo') {
      if (p.z <= 0 && p.t > .55) { p.t = 0; p.vz = 60; } p.vz -= 220 * dt; p.z = Math.max(0, p.z + p.vz * dt);
      const sp = Art.spr['goo' + (p.z > 0 ? 1 : 0)]; x.drawImage(sp, Math.round(p.x) - (sp.width >> 1), lane - sp.height - Math.round(p.z));
    } else {
      const fr = Chars.get(p.k, 'front', Math.floor((t + p.d) * 8) % 4), bob = -Math.round(Math.abs(Math.sin((t + p.d) * 12)) * 1.3);
      x.drawImage(fr, Math.round(p.x) - (fr.width >> 1), lane - fr.height + bob);
    }
  }
  // fireflies by night, sparks always
  for (const f of SPL.flies) { const a = dark * (.4 + .6 * Math.sin(t * 2 * f.sp + f.ph)); if (a < .05) continue; const fxp = Math.round((f.x * vw + Math.sin(t * f.sp + f.ph) * 10)), fyp = Math.round(f.y * vh + Math.cos(t * f.sp * 1.3 + f.ph) * 6); x.globalAlpha = a * .35; x.fillStyle = '#e8ff7a'; x.fillRect(fxp - 1, fyp - 1, 3, 3); x.globalAlpha = a; x.fillRect(fxp, fyp, 1, 1); }
  x.globalAlpha = 1;
  for (let i = SPL.parts.length - 1; i >= 0; i--) { const p = SPL.parts[i]; p.t += dt; if (p.t > p.life) { SPL.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = 1 - p.t / p.life; x.fillStyle = p.col; x.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  x.globalAlpha = 1;
  // fade in from black at the start
  if (t < .6) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1 - t / .6; x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch); x.globalAlpha = 1; }
  // leaving: the picture breaks into pixel blocks from the middle out, showing the title screen underneath
  if (SPL.exit >= 0) {
    const k = (t - SPL.exit) / SPL_OUT; x.setTransform(1, 0, 0, 1, 0, 0);
    const B = Math.ceil(Math.max(cw, ch) / 18);
    if (!SPL.cells) { SPL.cells = []; for (let yy = 0; yy < ch; yy += B) for (let xx = 0; xx < cw; xx += B) { const d = Math.hypot((xx + B / 2) / cw - .5, (yy + B / 2) / ch - .5) / .71; SPL.cells.push([xx, yy, d * .75 + Math.random() * .25]); } }
    for (const [xx, yy, th] of SPL.cells) { const q = (k - th * .8) / .2; if (q <= 0) continue; if (q >= 1) { x.clearRect(xx, yy, B, B); continue; } const m = Math.round(B * q / 2); x.clearRect(xx + B / 2 - m, yy + B / 2 - m, m * 2, m * 2); }
    if (k >= 1.05) splashEnd();
  }
}
