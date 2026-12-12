// Twechon Isles — settings, sound effects, ambience, music, day/night, weather and lighting.
// Loaded before core.js; everything here runs only after the game has started.

// ---------------- settings (saved separately from the game save) ----------------
const SET_KEY = 'twechon-isles-settings';
// keys: rebindable actions (arrow keys always move too). shake/weather/nums/feed/hints/particles: comfort options
const KEY_DEFAULTS = { up: 'w', down: 's', left: 'a', right: 'd', sprint: 'shift', action: ' ', eat: 'f', bag: 'e', quests: 'q', build: 'b', skills: 'k', wardrobe: 'c', lands: 'm', treasures: 't', settings: 'p' };
const SET = Object.assign({ music: true, musicVol: .35, freq: 'often', sfxVol: 1, ambVol: .6, muted: false, off: {}, shake: true, weather: true, nums: true, feed: true, hints: true, cues: true, touchCtl: 'auto', useStore: true, padOn: true, padRumble: true, padLayout: 'auto', particles: true, flash: true, clickMove: true }, (() => { try { return JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch (e) { return {}; } })());
// round 5: music was too loud next to the sound effects, so older settings get quieter music once
SET.keys = Object.assign({}, KEY_DEFAULTS, SET.keys || {});
if (!SET.v5) { SET.v5 = 1; SET.musicVol = Math.min(SET.musicVol, .35); SET.sfxVol = Math.max(SET.sfxVol, .9); try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) { } }
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) { } Snd.applyVolumes(); Music.applyVolume(); }

// ---------------- sound effects + ambience (Web Audio, all synthesised) ----------------
const Snd = {
  ac: null, sfx: null, amb: null, rainGain: null, waveGain: null,
  get on() { return !SET.muted; },
  init() {
    if (!this.ac) try {
      this.ac = new (window.AudioContext || window.webkitAudioContext)();
      this.sfx = this.ac.createGain(); this.sfx.connect(this.ac.destination);
      this.amb = this.ac.createGain(); this.amb.connect(this.ac.destination);
      this.applyVolumes(); this.startLoops();
    } catch (e) { }
    if (this.ac && this.ac.state === 'suspended') this.ac.resume().catch(() => { });
  },
  applyVolumes() { if (!this.ac) return; const m = SET.muted ? 0 : 1; this.sfx.gain.value = SET.sfxVol * m * 2.2; /* sound effects sit well above the music */ this.amb.gain.value = SET.ambVol * m; },
  tone(f, d, type = 'square', v = .04, slide = 0, delay = 0, bus) {
    if (!this.ac || SET.muted) return;
    const t = this.ac.currentTime + delay, o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(bus || this.sfx); o.start(t); o.stop(t + d + .03);
  },
  noise(d, v = .06, freq = 1200, type = 'bandpass', delay = 0, bus, q = 1) {
    if (!this.ac || SET.muted) return;
    const n = Math.max(1, this.ac.sampleRate * d | 0), b = this.ac.createBuffer(1, n, this.ac.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = v; s.buffer = b;
    s.connect(f).connect(g).connect(bus || this.sfx); s.start(this.ac.currentTime + delay);
  },
  loop(freq, type) {
    const ac = this.ac, n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), ch = b.getChannelData(0);
    let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = type === 'brown' ? (last + .02 * w) / 1.02 : w; ch[i] = type === 'brown' ? last * 3.5 : w; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = 0;
    s.connect(f).connect(g).connect(this.amb); s.start(); return g;
  },
  startLoops() { this.rainGain = this.loop(1400); this.waveGain = this.loop(500, 'brown'); },
  setRain(v) { if (this.rainGain) this.rainGain.gain.setTargetAtTime(v * .05, this.ac.currentTime, .5); },
  setWaves(v) { if (this.waveGain) this.waveGain.gain.setTargetAtTime(v, this.ac.currentTime, .8); },
  // material-aware hits and breaks
  hit(t) {
    const m = MAT[t] || 'stone';
    if (m === 'soft') this.noise(.06, .06, 2600, 'bandpass', 0, null, .7);
    else if (m === 'wood') { this.tone(260 + Math.random() * 40, .07, 'triangle', .07, .6); this.noise(.05, .05, 700); }
    else if (m === 'crystal') { this.tone(1500 + Math.random() * 200, .12, 'sine', .04); this.noise(.04, .05, 3000); }
    else { this.noise(.06, .09, 1600, 'bandpass', 0, null, 2); this.tone(520 + Math.random() * 60, .04, 'square', .025, .5); }
  },
  brk(t) {
    const m = MAT[t] || 'stone';
    if (m === 'soft') { this.noise(.18, .08, 2200, 'bandpass', 0, null, .5); this.tone(600, .08, 'sine', .03, 1.6); }
    else if (m === 'wood') { this.tone(150, .25, 'triangle', .08, .5); this.noise(.3, .07, 900, 'bandpass', .02, null, .6); this.noise(.25, .05, 3000, 'bandpass', .12, null, .5); }
    else if (m === 'crystal') { [1568, 2093, 2637].forEach((f, i) => this.tone(f, .3, 'sine', .035, 0, i * .05)); this.noise(.15, .06, 4000); }
    else { this.noise(.22, .12, 800, 'bandpass', 0, null, 1.2); this.noise(.12, .06, 2400, 'bandpass', .05); this.tone(240, .14, 'square', .025, .4); }
  },
  step(biome, alt) {
    const v = .5 + Math.random() * .5;
    if (biome === 'winter') { this.noise(.07, .05 * v, 1800, 'bandpass', 0, null, .8); this.noise(.05, .03 * v, 3500, 'highpass', .03); }
    else if (biome === 'desert') this.noise(.08, .035 * v, 3200, 'highpass');
    else this.noise(.05, .045 * v, alt ? 700 : 850, 'lowpass');
  },
  pick(p) { this.tone(620 + p * 45, .05, 'square', .022); },
  coin() { this.tone(988, .05, 'square', .022); this.tone(1318, .09, 'square', .022, 0, .05); },
  craft() { this.tone(520, .07, 'triangle', .05); this.tone(780, .1, 'triangle', .05, 0, .07); },
  craftStart() { this.tone(330, .05, 'triangle', .04); this.noise(.05, .04, 1500); },
  place() { this.noise(.14, .1, 300, 'lowpass'); this.tone(180, .12, 'triangle', .07, .6); this.noise(.08, .05, 1200, 'bandpass', .1); },
  level() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .14, 'square', .035, 0, i * .09)); },
  quest() { [659, 784, 988, 1318, 1568].forEach((f, i) => this.tone(f, .12, 'triangle', .05, 0, i * .07)); },
  buy() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, .1, 'triangle', .05, 0, i * .07)); },
  err() { this.tone(140, .12, 'square', .04); },
  eat() { for (let i = 0; i < 3; i++) this.noise(.05, .07, 1800 - i * 300, 'bandpass', i * .09, null, 1.5); this.tone(300, .1, 'triangle', .04, 1.8, .28); },
  click() { this.tone(880, .03, 'square', .018); },
  open() { this.tone(440, .05, 'square', .025); this.tone(660, .07, 'square', .025, 0, .05); },
  close() { this.tone(660, .05, 'square', .022); this.tone(440, .07, 'square', .022, 0, .05); },
  plant() { this.noise(.1, .07, 500, 'lowpass'); this.tone(440, .06, 'triangle', .04, 1.4, .05); },
  harvest() { this.noise(.1, .06, 2400, 'bandpass', 0, null, .6); this.tone(600, .1, 'sine', .05, 1.5); },
  sell() { this.tone(1318, .05, 'square', .025); this.tone(1760, .08, 'square', .025, 0, .05); },
  splash() { this.noise(.25, .08, 900, 'bandpass', 0, null, .5); this.tone(260, .14, 'sine', .04, .5, .03); this.noise(.3, .04, 2600, 'bandpass', .1, null, .6); },
  bridge() { [0, .07, .14].forEach((d, i) => { this.tone(210 - i * 20, .07, 'triangle', .06, .7, d); this.noise(.05, .05, 900, 'bandpass', d); }); },
  rod() { this.tone(900, .05, 'sine', .018, 1.5); this.noise(.06, .025, 2400, 'bandpass', .03); },
  swish() { this.noise(.12, .06, 2200, 'bandpass', 0, null, 1.4); this.tone(500, .08, 'sine', .015, 2); },
  hitFoe() { this.noise(.07, .1, 900, 'bandpass', 0, null, 1); this.tone(190, .09, 'square', .05, .5); },
  squish() { this.noise(.1, .08, 600, 'lowpass'); this.tone(320, .1, 'sine', .05, .4); },
  foeDie() { this.tone(420, .22, 'square', .045, .25); this.noise(.25, .08, 1400, 'bandpass', .05, null, .7); [880, 1175].forEach((f, i) => this.tone(f, .07, 'square', .02, 0, .2 + i * .06)); },
  hurt() { this.tone(330, .16, 'square', .07, .45); this.noise(.12, .09, 700, 'bandpass'); },
  death() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, .3, 'triangle', .07, .9, i * .2)); },
  chest() { this.tone(220, .1, 'triangle', .06, 1.4); [659, 784, 988, 1318].forEach((f, i) => this.tone(f, .14, 'square', .03, 0, .14 + i * .08)); this.noise(.3, .04, 5000, 'highpass', .14); },
  rune() { this.tone(660, .2, 'sine', .05, 1.5); this.tone(990, .2, 'sine', .03, 1.5, .04); },
  puzzle() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, .2, 'sine', .05, 0, i * .08)); },
  ignite() { this.noise(.4, .1, 1800, 'bandpass', 0, null, .5); this.tone(120, .3, 'sawtooth', .03, 2); },
  roar() { this.tone(90, 1.1, 'sawtooth', .09, .6); this.tone(120, 1, 'square', .05, .5, .05); this.noise(1.2, .12, 400, 'lowpass', 0); },
  zap() { this.tone(1600, .09, 'square', .02, .4); this.noise(.05, .03, 4000, 'highpass'); },
  boom() { this.noise(.4, .14, 200, 'lowpass'); this.tone(80, .35, 'sine', .1, .5); },
  orb() { this.tone(700, .2, 'sine', .03, .5); },
  drink() { for (let i = 0; i < 3; i++) this.tone(420 + i * 90, .07, 'sine', .05, 1.3, i * .08); this.noise(.12, .04, 2400, 'bandpass', .2); },
  spell() { [784, 988, 1175, 1568, 1976].forEach((f, i) => this.tone(f, .16, 'sine', .04, 0, i * .05)); this.noise(.4, .05, 5000, 'highpass'); },
  cast(k) { const f = { spark: 1400, frost: 1100, ember: 500, void: 300, rift: 240, thorn: 800, star: 1700, sugar: 1200 }[k] || 900; this.tone(f, .14, k === 'ember' ? 'sawtooth' : 'square', .03, .5); this.noise(.1, .04, 3000, 'bandpass'); },
  stairs() { for (let i = 0; i < 4; i++) this.noise(.06, .08, 500 - i * 60, 'lowpass', i * .12); },
  stone() { this.noise(.15, .1, 400, 'lowpass'); this.tone(110, .15, 'triangle', .06, .8); },
  siren() { for (let i = 0; i < 3; i++) { this.tone(440, .25, 'square', .04, 1.5, i * .5); this.tone(660, .25, 'square', .04, .66, i * .5 + .25); } },
  animal(k) {
    if (k === 'chicken') for (let i = 0; i < 3; i++) this.tone(900 + i * 140, .05, 'square', .03, 1.2, i * .07);
    else if (k === 'cow') this.tone(160, .6, 'sawtooth', .05, .8);
    else if (k === 'sheep') { for (let i = 0; i < 5; i++) this.tone(380, .06, 'sawtooth', .035, 1.05, i * .06); }
    else { this.tone(240, .12, 'square', .04, .6); this.tone(200, .14, 'square', .04, .6, .14); }
  },
  thunder() { // a sharp crack, then a long rolling rumble (on the sound-effects channel so it is always heard)
    this.noise(.12, .3, 2400, 'highpass', 0); this.noise(.35, .32, 700, 'lowpass', .02);
    this.noise(2.4, .34, 110, 'lowpass', .1); this.noise(1.6, .22, 70, 'lowpass', .7); this.noise(1.2, .12, 220, 'bandpass', 1.1);
  },
  // ambience voices
  bird() { const b = 2200 + Math.random() * 900, n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) this.tone(b + i * 120, .07, 'sine', .018, 1.35, i * .1, this.amb); },
  cricket() { const f = 4300 + Math.random() * 300; for (let i = 0; i < 4; i++) this.tone(f, .025, 'square', .006, 0, i * .055, this.amb); },
  owl() { this.tone(390, .28, 'sine', .03, .92, 0, this.amb); this.tone(330, .4, 'sine', .03, .9, .38, this.amb); },
  crackle(v) { this.noise(.02, .06 * v, 2500 + Math.random() * 2000, 'highpass', 0, this.amb); },
};
const MAT = { deadTree: 'wood', shadeRock: 'crystal', bonePile: 'soft', glowcap: 'soft', lavaRock: 'stone', emberBloom: 'soft', tree: 'wood', pine: 'wood', cactus: 'wood', rock: 'stone', sandRock: 'stone', iron: 'stone', gold: 'stone', crystal: 'crystal', bush: 'soft', flower: 'soft', cotton: 'soft', clayMound: 'soft', mushroom: 'soft', copper: 'stone', silver: 'stone', geode: 'crystal', obsidian: 'crystal', voidRock: 'crystal' };

// ambient life: birds by day, crickets and owls at night, crackling fires, waves near the shore
let ambBird = 3, ambCricket = 1, ambOwl = 20, ambFire = 0;
function ambienceTick(dt) {
  if (!Snd.ac) return;
  const night = isNight(), wet = raining();
  if (!night && !wet && playerBiome() !== 'desert' && (ambBird -= dt) <= 0) { ambBird = 2.5 + Math.random() * 6; Snd.bird(); }
  if (night && !wet && (ambCricket -= dt) <= 0) { ambCricket = .4 + Math.random() * 1.6; Snd.cricket(); }
  if (night && (ambOwl -= dt) <= 0) { ambOwl = 25 + Math.random() * 40; Snd.owl(); }
  let fire = 0;
  for (const s of G.structs) if (s.k === 'campfire' || s.k === 'torch') { const b = structBase(s), d = Math.hypot(b.x - G.p.x, b.y - G.p.y); if (d < 90) fire = Math.max(fire, 1 - d / 90); }
  if (fire > 0 && (ambFire -= dt) <= 0) { ambFire = .05 + Math.random() * .25; Snd.crackle(fire); }
  // waves get louder the closer you stand to open water
  const tx = Math.floor(G.p.x / T), ty = Math.floor(G.p.y / T); let near = 6;
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (!owned(tx + x, ty + y)) near = Math.min(near, Math.hypot(x, y));
  Snd.setWaves(.035 * Math.max(0, 1 - near / 6) + .006);
}

// ---------------- music ----------------
const Music = {
  el: null, cur: null, last: null, gap: 0, fade: 0, target: 0, state: 'idle',
  ensure() { if (!this.el) { this.el = new Audio(); this.el.preload = 'auto'; this.el.addEventListener('ended', () => { this.state = 'gap'; this.gap = this.gapLen(); this.cur = null; uiDirty(); }); } },
  gapLen() { const f = DATA.MUSIC_FREQ.find(f => f[0] === SET.freq) || DATA.MUSIC_FREQ[1]; return f[2] * (.7 + Math.random() * .6); },
  mood() {
    if (!running || !G) return 'title';
    if (G.weather.kind === 'storm' && WX.rain > .5) return 'storm';
    if (isNight()) return 'night';
    if (playerBiome() === 'winter' && Math.random() < .5) return 'winter';
    return 'day';
  },
  pick(mood) {
    const ok = DATA.MUSIC.filter(t => !SET.off[t.id]);
    let list = ok.filter(t => t.moods.includes(mood) && t.id !== this.last);
    if (!list.length) list = ok.filter(t => t.moods.includes(mood));
    if (!list.length && mood !== 'title') list = ok.filter(t => !t.moods.includes('title') && t.id !== this.last);
    return list[Math.random() * list.length | 0];
  },
  play(t) {
    if (!t) return; this.ensure();
    this.cur = t; this.last = t.id; this.state = 'playing'; this.fade = 0; this.target = 1;
    this.el.src = `music/${t.id}.mp3`; this.el.volume = 0; this.el.loop = t.moods.includes('title');
    this.el.play().catch(() => { this.state = 'idle'; this.cur = null; this.waiting = true; }); // blocked until the first click
    if (running && !document.querySelector('#toast.on')) notify(`Now playing: ${t.name}`, 'note');
    uiDirty();
  },
  skip() { if (this.cur) { this.target = 0; this.state = 'skipping'; } else { this.gap = 0; this.state = 'gap'; } },
  stop() { this.target = 0; this.state = 'stopping'; },
  applyVolume() { if (this.el) this.el.volume = Math.max(0, Math.min(1, this.fade * SET.musicVol * (SET.muted ? 0 : 1))); },
  tick(dt) {
    if (!SET.music) { if (this.cur) this.stop(); }
    if (this.state === 'gap' && SET.music) { this.gap -= dt; if (this.gap <= 0) this.play(this.pick(this.mood())); }
    if (this.state === 'idle' && SET.music && !this.waiting) this.play(this.pick(this.mood()));
    // leaving the title screen, or the title track loops forever: move on to in-game music
    if (running && this.cur && this.cur.moods.includes('title') && this.state === 'playing') this.skip();
    this.fade += (this.target - this.fade) * Math.min(1, dt * (this.target ? .6 : 1.6));
    if ((this.state === 'skipping' || this.state === 'stopping') && this.fade < .02) {
      this.el.pause(); this.cur = null; this.fade = 0;
      if (this.state === 'skipping' && SET.music) { this.state = 'gap'; this.gap = .5; } else this.state = 'off';
      uiDirty();
    }
    if (this.state === 'off' && SET.music) { this.state = 'gap'; this.gap = .5; }
    this.applyVolume();
  },
};

// ---------------- day / night ----------------
const AMB = [[0, [44, 42, 104]], [.2, [44, 42, 104]], [.23, [86, 58, 140]], [.265, [190, 110, 175]], [.3, [255, 160, 112]], [.34, [255, 222, 186]], [.38, [255, 255, 255]], [.66, [255, 255, 255]], [.7, [255, 214, 160]], [.745, [255, 150, 92]], [.785, [212, 100, 162]], [.82, [120, 64, 150]], [.86, [44, 42, 104]], [1, [44, 42, 104]]];
// how strongly sunrise or sunset is happening (0..1)
const twilight = c => Math.max(0, 1 - Math.abs(c - .285) / .075, 1 - Math.abs(c - .765) / .075);
function ambientAt(c) {
  for (let i = 0; i < AMB.length - 1; i++) {
    const [a, ca] = AMB[i], [b, cb] = AMB[i + 1];
    if (c >= a && c <= b) { const t = (c - a) / (b - a); return ca.map((v, j) => v + (cb[j] - v) * t); }
  }
  return AMB[0][1];
}
const isNight = () => G.clock < .24 || G.clock > .8;

// ---------------- weather ----------------
const WX = { rain: 0, cloud: .2, flash: 0, thunderT: 10, drops: [], splashes: [], clouds: [], flies: [] };
const WEATHER = { clear: { rain: 0, cloud: .2, w: 50, d: [90, 180] }, cloudy: { rain: 0, cloud: .8, w: 24, d: [60, 120] }, rain: { rain: .7, cloud: 1, w: 18, d: [60, 120] }, storm: { rain: 1, cloud: 1, w: 8, d: [45, 80] } };
function nextWeather() {
  let tot = 0; for (const k in WEATHER) tot += WEATHER[k].w;
  let r = Math.random() * tot, pick = 'clear';
  for (const k in WEATHER) { r -= WEATHER[k].w; if (r <= 0) { pick = k; break; } }
  if (pick === G.weather.kind && pick !== 'clear') pick = 'clear';
  const [a, b] = WEATHER[pick].d;
  G.weather = { kind: pick, t: a + Math.random() * (b - a) };
}
const raining = () => WX.rain > .15;

function fxTick(dt) {
  // clock
  const prev = G.clock;
  G.clock += dt / DATA.DAY_LEN;
  if (G.clock >= 1) { G.clock -= 1; G.day++; }
  if (prev < .25 && G.clock >= .25) { G.stats.nights++; toast(`Day ${G.day}. Good morning!`); }
  // weather
  G.weather.t -= dt; if (G.weather.t <= 0) nextWeather();
  const tw = WEATHER[G.weather.kind];
  WX.rain += (tw.rain - WX.rain) * Math.min(1, dt * .25);
  WX.cloud += (tw.cloud - WX.cloud) * Math.min(1, dt * .2);
  Snd.setRain(G.dg ? 0 : WX.rain * (playerBiome() === 'winter' ? .3 : 1));
  if (raining() && playerBiome() !== 'desert') G.stats.rainTime += dt;
  if (G.weather.kind === 'storm' && WX.rain > .6) {
    WX.thunderT -= dt;
    if (WX.thunderT <= 0) { WX.thunderT = 7 + Math.random() * 14; WX.flash = 1; Snd.thunder(); }
  }
  WX.flash = Math.max(0, WX.flash - dt * 2.2);
  // rain / snow particles live in world space around the camera
  const vw = W / SC, vh = H / SC, want = SET.weather ? Math.round(240 * WX.rain) : 0;
  while (WX.drops.length < want) WX.drops.push(newDrop(vw, vh, true));
  if (WX.drops.length > want) WX.drops.length = want;
  for (const d of WX.drops) {
    if (d.snow) { d.h -= 34 * dt; d.x += Math.sin(time * 2 + d.ph) * 10 * dt + 6 * dt; }
    else { d.h -= 240 * dt; d.x -= 40 * dt; }
    if (d.h <= 0) {
      if (!d.snow && WX.splashes.length < 80) WX.splashes.push({ x: d.x, y: d.y, t: 0, water: !owned(Math.floor(d.x / T), Math.floor(d.y / T)) });
      Object.assign(d, newDrop(vw, vh, false));
    }
  }
  for (let i = WX.splashes.length - 1; i >= 0; i--) if ((WX.splashes[i].t += dt) > .25) WX.splashes.splice(i, 1);
  // drifting cloud shadows
  while (WX.clouds.length < 7) WX.clouds.push({ x: cam.x + Math.random() * vw * 1.6 - vw * .3, y: cam.y + Math.random() * vh, s: 30 + Math.random() * 40, ph: Math.random() * 6 });
  for (const c of WX.clouds) {
    c.x += (8 + WX.rain * 10) * dt;
    if (c.x - c.s * 2 > cam.x + vw + 40 || c.x + c.s * 2 < cam.x - 120 || c.y < cam.y - 120 || c.y > cam.y + vh + 120) { c.x = cam.x - c.s * 2 - 20; c.y = cam.y + Math.random() * vh; }
  }
  // fireflies over grass at night
  // fireflies come out one at a time and fade in slowly; at dawn they fade away
  const want2 = isNight() && !raining() ? 14 : 0, live = WX.flies.filter(f => !f.out);
  WX.flyT = (WX.flyT || 0) - dt;
  if (live.length < want2 && WX.flyT <= 0) for (let tries = 0; tries < 20; tries++) { const x = cam.x + Math.random() * vw, y = cam.y + Math.random() * vh; if (owned(Math.floor(x / T), Math.floor(y / T))) { WX.flies.push({ x, y, ph: Math.random() * 6, t: 0, fa: 0 }); WX.flyT = .25 + Math.random() * .6; break; } }
  for (let i = want2; i < live.length; i++) live[i].out = 1;
  WX.flies = WX.flies.filter(f => !f.dead && !(f.out && f.fa <= 0));
  for (const f of WX.flies) {
    f.fa = f.out ? (f.fa ?? 1) - dt / 1.6 : Math.min(1, (f.fa ?? 1) + dt / 2.5);
    f.t += dt; f.x += Math.cos(time * .7 + f.ph * 3) * 9 * dt; f.y += Math.sin(time * .9 + f.ph) * 7 * dt;
    if (f.x < cam.x - 20 || f.x > cam.x + vw + 20 || f.y < cam.y - 20 || f.y > cam.y + vh + 20 || !owned(Math.floor(f.x / T), Math.floor(f.y / T))) f.dead = 1;
  }
}
function newDrop(vw, vh, any) {
  const x = cam.x - 20 + Math.random() * (vw + 80), y = cam.y - 10 + Math.random() * (vh + 30);
  const tx = Math.floor(x / T), ty = Math.floor(y / T);
  const b = inWorld(tx, ty) ? landOfTile(tx, ty).b : ty < LS ? 'winter' : 'grass';
  return { x, y, h: any ? Math.random() * 160 : 90 + Math.random() * 90, snow: b === 'winter' || disK('blizzard'), ph: Math.random() * 6 };
}
function playerBiome() { const tx = Math.floor(G.p.x / T), ty = Math.floor(G.p.y / T); return inWorld(tx, ty) ? landOfTile(tx, ty).b : 'grass'; }

function drawWeather() {
  // after lighting: rain and snow catch a little ambient tint by alpha only
  const night = isNight();
  for (const d of WX.drops) {
    const x = Math.round(d.x), y = Math.round(d.y - d.h);
    if (d.snow) { ctx.fillStyle = night ? 'rgba(200,210,255,.75)' : '#ffffff'; ctx.fillRect(x, y, d.ph > 3 ? 2 : 1, d.ph > 3 ? 2 : 1); }
    else { ctx.fillStyle = disK('acid') ? 'rgba(170,255,80,.7)' : night ? 'rgba(140,160,230,.55)' : 'rgba(200,225,255,.6)'; ctx.fillRect(x, y, 1, 4); ctx.fillRect(x + 1, y - 3, 1, 3); }
  }
  for (const s of WX.splashes) {
    const k = s.t / .25; ctx.fillStyle = `rgba(220,240,255,${.7 * (1 - k)})`;
    const r = 1 + Math.round(k * 3);
    ctx.fillRect(Math.round(s.x) - r, Math.round(s.y), 1, 1); ctx.fillRect(Math.round(s.x) + r, Math.round(s.y), 1, 1);
    if (!s.water) { ctx.fillRect(Math.round(s.x), Math.round(s.y) - 1 - Math.round(k * 2), 1, 1); }
  }
}

// ---------------- lighting ----------------
// A light map is built at world-pixel resolution: ambient colour, cloud shadows, then additive coloured lights
// with hard-stepped falloff (pixel-art banding). The scene is multiplied by it.
const lm = document.createElement('canvas'), lx = lm.getContext('2d');
const rgbOf = h => { const n = parseInt(h.slice(1), 16); return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; };
function stepLight(x, y, r, rgb, a) {
  const g = lx.createRadialGradient(x, y, 0, x, y, r), c = al => `rgba(${rgb},${al})`;
  g.addColorStop(0, c(a)); g.addColorStop(.28, c(a)); g.addColorStop(.29, c(a * .72)); g.addColorStop(.52, c(a * .72));
  g.addColorStop(.53, c(a * .44)); g.addColorStop(.76, c(a * .44)); g.addColorStop(.77, c(a * .18)); g.addColorStop(.99, c(a * .18)); g.addColorStop(1, c(0));
  lx.fillStyle = g; lx.fillRect(x - r, y - r, r * 2, r * 2);
}
function collectLights() {
  const L = [];
  const nl = 1 + fx('light');
  L.push({ x: G.p.x, y: G.p.y - 12, r: 34 * nl, c: '255,238,214', a: .5 });
  for (const s of G.structs) {
    const d = STRUCTS[s.k]; if (!d.light) continue;
    if (d.lit === 'active' && !s.q.length) continue;
    if (d.lit === 'on' && !(s.litT > 0)) continue;
    const f = d.flicker ? (Math.floor(time * 8 + s.tx) % 3) * 2 : 0;
    const b = structBase(s);
    L.push({ x: b.x, y: b.y - (s.k === 'lantern' || s.k === 'amethystLamp' ? 22 : s.k === 'torch' ? 20 : s.k === 'shrine' ? 26 : s.k === 'sentry' ? 18 : s.k === 'ward' ? 12 : s.k === 'brazier' ? 14 : s.k === 'tikiTorch' ? 20 : s.k === 'starLamp' || s.k === 'candyLamp' ? 20 : s.k === 'waystone' ? 16 : 10), r: d.light[0] + f, c: rgbOf(d.light[1]), a: .85, glow: s.k !== 'lantern' });
  }
  for (const k in G.res) { const gl = RES[G.res[k].t].glow; if (gl) { const x = (k % WT + .5) * T, y = ((k / WT | 0) + .4) * T; if (x > cam.x - 40 && x < cam.x + W / SC + 40 && y > cam.y - 40 && y < cam.y + H / SC + 40) L.push({ x, y, r: 22, c: typeof gl === 'string' ? gl : '120,230,255', a: .55 }); } }
  if (G.dg) { for (const [px, py] of PILLARS) L.push({ x: (DG.x0 + px + .5) * T, y: (DG.y0 + py) * T - 10, r: 44, c: '255,170,90', a: .7, glow: 1 }); for (const o of dgObjs) L.push({ x: o.x, y: o.y - 8, r: 40, c: o.k === 'portal' ? '200,140,255' : '255,220,120', a: .8 }); }
  if (!G.dg) for (const m of meteors) L.push({ x: m.x - (1 - Math.min(1, m.t / 1.3)) * 110, y: m.y - (1 - Math.min(1, m.t / 1.3)) * 170, r: 30, c: '255,170,80', a: .9 });
  for (const f of foes) { const c = f.k === 'magmaGoo' ? '255,140,60' : f.k === 'shadow' || f.k === 'hollow' ? '200,110,255' : null; if (c) L.push({ x: f.x, y: f.y - 10, r: f.boss ? 60 : 18, c, a: .6 }); }
  for (const p of shots) L.push({ x: p.x, y: p.y, r: 14, c: p.foe ? '224,123,255' : p.col ? rgbOf(p.col) : '200,240,255', a: .7 });
  for (const f of WX.flies) { const fa = Math.max(0, f.fa ?? 1), b = (Math.sin(f.t * 3 + f.ph * 5) + 1) / 2 * fa; L.push({ x: f.x, y: f.y, r: 7, c: '210,255,140', a: (.4 + b * .5) * fa, fly: b }); }
  return L;
}
function applyLighting(cx, cy) {
  const vw = Math.ceil(W / SC) + 2, vh = Math.ceil(H / SC) + 2;
  if (lm.width !== vw || lm.height !== vh) { lm.width = vw; lm.height = vh; }
  let amb = G.dg ? [100, 86, 128] : ambientAt(G.clock);
  if (!G.dg && G.dis) { const tint = { acid: [.92, 1, .84], blizzard: [.92, .96, 1.05], meteor: [1, .82, .75], thunder: [.8, .82, .95] }[G.dis.k]; amb = amb.map((v, i) => Math.min(255, v * tint[i])); }
  const dim = G.dg ? 1 : 1 - WX.cloud * .08 - WX.rain * .26;
  amb = amb.map((v, i) => v * (i === 2 ? Math.min(1, dim + .08) : dim));
  if (WX.flash > 0 && SET.flash) { const f = WX.flash > .7 || (WX.flash > .35 && WX.flash < .5) ? 1 : WX.flash * .6; amb = amb.map(v => v + (255 - v) * f); }
  const lum = (amb[0] * .3 + amb[1] * .59 + amb[2] * .11) / 255, dark = 1 - lum;
  if (lum > .995 && WX.cloud < .05) return { dark: 0 };
  lx.globalCompositeOperation = 'source-over';
  lx.fillStyle = `rgb(${amb.map(Math.round).join(',')})`; lx.fillRect(0, 0, vw, vh);
  // cloud shadows (daytime mostly)
  lx.globalCompositeOperation = 'multiply';
  const ca = .03 + WX.cloud * .12;
  for (const c of WX.clouds) {
    lx.fillStyle = `rgba(40,40,80,${ca})`;
    for (const [ox, oy, k] of [[0, 0, 1], [c.s * .7, c.s * .2, .7], [-c.s * .6, c.s * .25, .6]]) {
      lx.beginPath(); lx.ellipse(Math.round(c.x + ox - cx), Math.round(c.y + oy - cy), c.s * k, c.s * k * .55, 0, 0, Math.PI * 2); lx.fill();
    }
  }
  // lights
  const lights = collectLights();
  lx.globalCompositeOperation = 'lighter';
  if (dark > .05) for (const l of lights) stepLight(Math.round(l.x - cx), Math.round(l.y - cy), l.r, l.c, l.a * Math.min(1, dark * 1.4));
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(lm, cx, cy); ctx.restore();
  // sunrise / sunset: warm orange sky light from above fading into violet below
  const tw = twilight(G.clock) * (1 - WX.rain * .6);
  if (tw > .02) {
    ctx.save(); ctx.globalCompositeOperation = 'soft-light';
    const g = ctx.createLinearGradient(0, cy, 0, cy + vh);
    g.addColorStop(0, `rgba(255,150,60,${tw * .75})`); g.addColorStop(.55, `rgba(255,96,140,${tw * .5})`); g.addColorStop(1, `rgba(120,60,210,${tw * .7})`);
    ctx.fillStyle = g; ctx.fillRect(cx, cy, vw, vh); ctx.restore();
  }
  // warm bloom on flames / fireflies (screen-ish)
  if (dark > .25) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) if (l.glow || l.fly !== undefined) {
      const r = l.fly !== undefined ? 3 : 12, a = (l.fly !== undefined ? l.fly * .9 : .22) * dark;
      const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r); g.addColorStop(0, `rgba(${l.c},${a})`); g.addColorStop(1, `rgba(${l.c},0)`);
      ctx.fillStyle = g; ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2);
      if (l.fly !== undefined && l.a > .05) { ctx.fillStyle = `rgba(230,255,170,${Math.min(l.a * 1.4, .4 + l.fly * .6)})`; ctx.fillRect(Math.round(l.x), Math.round(l.y), 1, 1); }
    }
    ctx.restore();
  }
  return { dark };
}
