// Big "you got something!" moment for new tools, gear, wands, artifacts, spirit orbs, outfits and upgrades.
// Rays, a burst, sparks and the item dropping in. Click, tap or press any key/button to skip. Several in a row queue up;
// the same thing twice in a row (like a handful of spirit orbs) just counts up instead of showing again.
const REVEAL = { q: [], on: null, timer: 0, closing: false, t0: 0, pad: null };
const RV_KIND = {
  tool: ['NEW TOOL', '#ffd23f'], gear: ['NEW GEAR', '#ffd23f'], bag: ['BIGGER BAG', '#ffb347'], wand: ['NEW WAND', '#8fe6fb'],
  artifact: ['ARTIFACT FOUND', '#b884ff'], orb: ['SPIRIT ORB', '#7fd0ff'], upgrade: ['UPGRADED', '#7bdc69'],
  outfit: ['NEW LOOK', '#ff7ad9'], secret: ['SECRET LEARNED', '#ffb347'],
};
const rvSrc = k => !k ? Art.urls.lock : /^(data:|blob:|https?:|\.?\/)/.test(k) ? k : Art.urls[k] || Art.urls['s_' + k] || Art.urls.lock;
function reveal(kind, icon, name, sub, col) {
  if (!running || !G) return;
  const tail = REVEAL.q.length ? REVEAL.q[REVEAL.q.length - 1] : REVEAL.on;
  if (tail && tail.kind === kind && tail.name === name) { tail.n++; if (tail === REVEAL.on) { const e = $('reveal').querySelector('.rv-name'); if (e) e.innerHTML = rvName(tail); } return; }
  REVEAL.q.push({ kind, icon, name, sub: sub || '', col, n: 1 });
  // a short pause before the first one, so a handful picked up together shows once as "x3"
  if (!REVEAL.on && !REVEAL.closing && !REVEAL.wait) REVEAL.wait = setTimeout(() => { REVEAL.wait = 0; if (!REVEAL.on && !REVEAL.closing) revealNext(); }, 350);
}
const rvName = o => `${esc(o.name)}${o.n > 1 ? ` <em>x${o.n}</em>` : ''}`;
function revealNext() {
  const el = $('reveal'), o = REVEAL.q.shift();
  clearTimeout(REVEAL.timer);
  if (!o) { REVEAL.on = null; el.hidden = true; el.innerHTML = ''; return; }
  REVEAL.on = o; REVEAL.t0 = performance.now();
  const [tag, kc] = RV_KIND[o.kind] || RV_KIND.tool, col = o.col || kc;
  let sparks = '';
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
    sparks += `<i class="rv-spark" style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d)}px;--d:${(.7 + Math.random() * .7).toFixed(2)}s;--w:${(.25 + Math.random() * .2).toFixed(2)}s;--sc:${['#fff', col, '#ffd23f'][i % 3]}"></i>`;
  }
  el.style.setProperty('--rc', col);
  el.innerHTML = `<div class="rv-rays"></div><div class="rv-glow"></div><div class="rv-burst"></div>${sparks}
    <div class="rv-card"><span class="rv-tag">${tag}</span><div class="rv-item"><img src="${rvSrc(o.icon)}" alt=""></div><b class="rv-name">${rvName(o)}</b>${o.sub ? `<p class="rv-sub">${esc(o.sub)}</p>` : ''}<p class="rv-hint">${isTouch ? 'Tap' : 'Click'} to continue</p></div>`;
  el.classList.remove('out'); el.hidden = false;
  try { revealJingle(o.kind); } catch (e) { }
  REVEAL.pad = padButtons();
  REVEAL.timer = setTimeout(revealSkip, 4200); // goes on by itself too
  requestAnimationFrame(revealPadPoll);
}
function revealSkip() {
  if (!REVEAL.on || REVEAL.closing) return;
  if (performance.now() - REVEAL.t0 < 180) return; // the same click that earned it shouldn't skip it
  REVEAL.closing = true; clearTimeout(REVEAL.timer);
  $('reveal').classList.add('out');
  setTimeout(() => { REVEAL.closing = false; REVEAL.on = null; revealNext(); }, 200);
}
// controllers: any button that wasn't already held when it appeared skips it
function padButtons() {
  const out = new Set();
  for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) if (g) g.buttons.forEach((b, i) => b.pressed && out.add(g.index + ':' + i));
  return out;
}
function revealPadPoll() {
  if (!REVEAL.on) return;
  const now = padButtons();
  for (const k of now) if (!REVEAL.pad.has(k)) { REVEAL.pad = now; revealSkip(); break; }
  REVEAL.pad = now; requestAnimationFrame(revealPadPoll);
}
$('reveal').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); revealSkip(); });
addEventListener('keydown', e => {
  if (!REVEAL.on) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (!e.repeat) revealSkip();
}, true);

// ---------------- the jingles: a short fanfare made on the fly, a little different for each kind of find ----------------
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI note number -> Hz
let RV_VOL = 1; // how loud the current jingle is (tools and gear are softer)
function rvNote(f, t, d, type = 'square', v = .04, echo = true) {
  const ac = Snd.ac; if (!ac || SET.muted) return;
  const play = (at, vol) => {
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, s);
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .012); g.gain.setValueAtTime(vol, s + d * .6); g.gain.exponentialRampToValueAtTime(.0001, s + d);
    o.connect(g).connect(Snd.sfx); o.start(s); o.stop(s + d + .05);
  };
  v *= RV_VOL; play(t, v); if (echo) { play(t + .16, v * .35); play(t + .32, v * .14); }
}
function rvRiser(d = .35, v = .05) { // a quick whoosh up as the screen darkens
  const ac = Snd.ac; if (!ac || SET.muted) return;
  const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (i / n);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(5000, t + d);
  g.gain.value = v * RV_VOL; src.buffer = b; src.connect(f).connect(g).connect(Snd.sfx); src.start(t);
}
function rvSparkle(t0, n = 8, lo = 84, hi = 100) { for (let i = 0; i < n; i++) rvNote(NOTE(lo + Math.random() * (hi - lo) | 0), t0 + i * .06 + Math.random() * .03, .18, 'sine', .022, false); }
const JINGLES = {
  // [melody notes (MIDI, 0 = rest)], step, final chord, wave, bass
  tool: [[72, 76, 79, 84], .09, [84, 88, 91], 'square', 48],
  gear: [[72, 76, 79, 84], .09, [84, 88, 91], 'square', 48],
  bag: [[67, 72, 76, 79], .09, [79, 84, 88], 'square', 43],
  upgrade: [[72, 74, 76, 79, 84], .07, [84, 88, 91, 96], 'square', 48],
  wand: [[74, 78, 81, 86, 90], .07, [86, 90, 93], 'triangle', 50],
  artifact: [[62, 66, 69, 73, 76, 81], .085, [81, 85, 88, 93], 'triangle', 38],
  orb: [[84, 88, 91, 96, 91, 96], .07, [96, 100, 103], 'sine', 48],
  outfit: [[76, 79, 81, 84, 81, 88], .08, [88, 91, 95], 'square', 52],
  secret: [[69, 72, 76, 81], .1, [81, 84, 88], 'triangle', 45],
};
function revealJingle(kind) {
  if (!Snd.ac || SET.muted) return;
  const [mel, step, chord, wave, bass] = JINGLES[kind] || JINGLES.tool, t0 = .22;
  RV_VOL = ['tool', 'gear', 'bag', 'upgrade'].includes(kind) ? .45 : .7; // the square-wave fanfares for tools were the loudest
  rvRiser();
  Snd.noise(.5, .05 * RV_VOL, 6000, 'highpass', t0 - .02); // the burst
  mel.forEach((n, i) => n && rvNote(NOTE(n), t0 + i * step, step * 1.6, wave, .035));
  const tc = t0 + mel.length * step + .02;
  chord.forEach((n, i) => { rvNote(NOTE(n), tc + i * .015, 1.1, wave, .028); rvNote(NOTE(n) * 1.005, tc, 1.1, 'triangle', .02, false); });
  rvNote(NOTE(bass), tc, 1.2, 'triangle', .06, false); rvNote(NOTE(bass - 12), tc, 1.2, 'sine', .05, false);
  rvSparkle(tc + .1, kind === 'orb' || kind === 'artifact' ? 14 : 8, chord[0] + 7, chord[0] + 24);
  Music.duckFor(2.2);
}
// the background music dips while a jingle plays
Music.duck = 0; Music.duckUntil = 0;
Music.duckFor = function (sec) { this.duckUntil = performance.now() + sec * 1000; };
{
  const base = Music.applyVolume.bind(Music);
  Music.applyVolume = function () {
    const want = performance.now() < this.duckUntil ? .85 : 0; this.duck += (want - this.duck) * .15;
    base(); if (this.el && this.duck > .01) this.el.volume = Math.max(0, this.el.volume * (1 - this.duck));
  };
}
