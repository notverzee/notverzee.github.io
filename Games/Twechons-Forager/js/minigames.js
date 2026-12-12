// Twechon's Forager — the Game Corner: minigames that pay out coins and valuables.
// Whack-a-Goo, Memory Match and a daily Lucky Wheel. The first few rounds each day win prizes; after that it's just for fun.
// Loaded after data.js: the building is added to DATA before the rest of the game reads it.

DATA.STRUCTS.arcade = { cat: 'trade', name: 'Game Corner', w: 2, h: 2, kind: 'arcade', cost: { wood: 30, glass: 6, copperBar: 6 }, desc: 'Minigames that pay out coins and valuables. Prize rounds reset every morning.' };

const MG_PRIZE_ROUNDS = 3; // prize rounds per game per day
const MG = { game: null, result: null, spin: null };
const mgState = () => { const m = G.mini = G.mini || {}; if (m.day !== G.day) { m.day = G.day; m.plays = {}; } m.plays = m.plays || {}; return m; };
const mgRounds = () => MG_PRIZE_ROUNDS + fx('mgRounds'); // Lucky Charm adds one
const mgLeft = k => Math.max(0, mgRounds() - (mgState().plays[k] || 0));
// a prize round is used up when it starts, so leaving early doesn't save it
const mgUse = k => { if (!mgLeft(k)) return false; mgState().plays[k] = (mgState().plays[k] || 0) + 1; save(); return true; };
const mgScale = () => Math.max(150, landPrice(Math.max(1, landsOwned()))) * (1 + fx('mgPrize')); // prizes grow with your islands
const MG_GAMES = {
  whack: { name: 'Whack-a-Goo', icon: 'goo', desc: 'Goos pop out of the holes for 20 seconds. Tap them before they hide. Golden goos are worth 3.' },
  memory: { name: 'Memory Match', icon: 'chest_i', desc: 'Flip cards to find the 8 pairs. Fewer flips, bigger prize, and a perfect round keeps what you matched.' },
  wheel: { name: 'Lucky Wheel', icon: 'coin', desc: 'One free spin every day for coins, metal, gems or even a Spirit Orb.' },
};
// the wheel: [label, weight, colour, give(): what you win]
const WHEEL = [
  ['Coins', 30, '#ffd23f', () => ({ coins: Math.round(mgScale() * .1) })],
  ['Gold', 14, '#e0a800', () => ({ items: { goldBar: 3 } })],
  ['Big coins', 16, '#ff9a3c', () => ({ coins: Math.round(mgScale() * .25) })],
  ['Gems', 12, '#9b5cf0', () => ({ items: { amethyst: 2, crystal: 2 } })],
  ['Potion', 12, '#7bdc69', () => ({ items: { [['potSwift', 'potStrength', 'potLuck', 'potIron'][irand(0, 3)]]: 1 } })],
  ['Silver', 10, '#c3c7d6', () => ({ items: { silverBar: 4 } })],
  ['Jackpot', 6, '#ff5b6e', () => ({ coins: Math.round(mgScale() * .6) })],
  ['Spirit Orb', 4, '#8fe6fb', () => ({ items: { spiritOrb: 1 } })],
];

// ---------------- giving prizes ----------------
function mgGive(p, title) {
  const parts = [];
  if (p.coins) { const c = gainCoins(p.coins); feedAdd('coin', c); parts.push(`${fmtN(c)} coins`); Snd.coin(); }
  for (const [id, n] of Object.entries(p.items || {})) { if (!ITEMS[id]) continue; const left = addItem(id, n); for (let i = 0; i < left; i++) spawnDrop(id, 1, G.p.x, G.p.y - 20, true); if (n - left) feedAdd(id, n - left); parts.push(`${n} ${ITEMS[id].name}`); }
  if (parts.length) { banner(title, parts.join(', ')); Snd.quest(); }
  save(); return parts;
}

// ---------------- the window ----------------
function arcadeHTML() {
  if (MG.game && MG.game.kind === 'whack') return whackHTML();
  if (MG.game && MG.game.kind === 'memory') return memoryHTML();
  if (MG.spin || MG.result && MG.result.kind === 'wheel') return wheelHTML();
  let h = '';
  if (MG.result) h += `<div class="detail card mgres">${img(MG_GAMES[MG.result.kind].icon, 'hpic')}<div><b>${esc(MG.result.title)}</b><p class="does">${esc(MG.result.text)}</p></div></div>`;
  h += `<p class="sub">Each game pays out prizes for its first ${mgRounds()} rounds every day. Prizes grow as you buy more land.</p><div class="list">`;
  for (const [k, g] of Object.entries(MG_GAMES)) {
    const wheelDone = k === 'wheel' && mgState().wheel === G.day;
    h += `<div class="rcard card">${img(g.icon, 'big')}<div class="ci"><b>${g.name}</b><p class="sub">${g.desc}</p><p class="sub">${k === 'wheel' ? (wheelDone ? 'Spun today. Come back tomorrow.' : 'Free spin ready!') : mgLeft(k) ? `${mgLeft(k)} prize round${mgLeft(k) === 1 ? '' : 's'} left today` : 'No prizes left today, just for fun'}</p></div>
      <button class="pbtn y" data-mgplay="${k}" ${wheelDone ? 'disabled' : ''}>${k === 'wheel' ? 'Spin' : 'Play'}</button></div>`;
  }
  return h + '</div>';
}

// ---------------- Whack-a-Goo ----------------
const WHACK_LEN = 20;
function whackStart() {
  MG.result = null; MG.game = { kind: 'whack', t0: performance.now(), holes: Array(9).fill(null), hits: 0, next: 0, prize: mgUse('whack') };
  renderUI(); requestAnimationFrame(whackLoop);
}
function whackHTML() {
  const g = MG.game, left = Math.max(0, WHACK_LEN - (performance.now() - g.t0) / 1000);
  return `<div class="mgbar"><b>Score <span id="mgScore">${g.hits}</span></b><span class="sub">${g.prize ? 'Prize round' : 'Just for fun'}</span><b><span id="mgTime">${Math.ceil(left)}</span>s</b></div>
    <div class="whack">${g.holes.map((o, i) => `<button class="hole${o ? ' on' : ''}${o && o.gold ? ' gold' : ''}" data-mgh="${i}" aria-label="Hole ${i + 1}">${img('goo', 'goo')}</button>`).join('')}</div>
    <button class="link" data-mgquit="1">Stop</button>`;
}
function whackLoop(now) {
  const g = MG.game; if (!g || g.kind !== 'whack') return;
  if (ui.mode !== 'station' || ui.tab !== 'arcade') { MG.game = null; return; } // window closed: the round is lost
  const el = (now - g.t0) / 1000;
  if (el >= WHACK_LEN) { whackEnd(); return; }
  for (let i = 0; i < 9; i++) if (g.holes[i] && now > g.holes[i].until) g.holes[i] = null;
  if (now > g.next) { // pop out faster as time goes on
    const free = g.holes.map((o, i) => o ? -1 : i).filter(i => i >= 0);
    if (free.length) { const i = free[irand(0, free.length - 1)], stay = Math.max(520, 1050 - el * 28); g.holes[i] = { until: now + stay, gold: Math.random() < .12 }; }
    g.next = now + Math.max(330, 780 - el * 24);
  }
  document.querySelectorAll('[data-mgh]').forEach(b => { const o = g.holes[+b.dataset.mgh]; b.classList.toggle('on', !!o); b.classList.toggle('gold', !!(o && o.gold)); });
  const t = $('mgTime'); if (t) t.textContent = Math.ceil(WHACK_LEN - el);
  requestAnimationFrame(whackLoop);
}
function whackHit(i) {
  const g = MG.game; if (!g || !g.holes[i]) return;
  g.hits += g.holes[i].gold ? 3 : 1; g.holes[i] = null; Snd.hit && Snd.hit('bush');
  const s = $('mgScore'); if (s) s.textContent = g.hits;
  const b = document.querySelector(`[data-mgh="${i}"]`); if (b) { b.classList.remove('on', 'gold'); b.classList.add('bonk'); setTimeout(() => b.classList.remove('bonk'), 160); }
}
function whackEnd() {
  const g = MG.game; MG.game = null;
  let text = `You whacked ${g.hits} goo${g.hits === 1 ? '' : 's'}.`;
  if (g.prize) {
    const p = { coins: Math.round(g.hits * mgScale() * .012), items: {} };
    if (g.hits >= 15) p.items[Math.random() < .5 ? 'amethyst' : 'emerald'] = 1;
    if (g.hits >= 25 && Math.random() < .3) p.items.spiritOrb = 1;
    const got = mgGive(p, 'Whack-a-Goo');
    text += got.length ? ` You won ${got.join(', ')}.` : ' Better luck next time.';
  } else text += ' (No prizes left today.)';
  MG.result = { kind: 'whack', title: 'Time!', text }; renderUI();
}

// ---------------- Memory Match ----------------
const MEM_POOL = ['goldBar', 'silverBar', 'crystal', 'amethyst', 'emerald', 'glass', 'brick', 'cloth', 'copperBar', 'ironBar', 'pottery', 'obsidian'];
function memoryStart() {
  const ids = MEM_POOL.filter(id => ITEMS[id]).sort(() => Math.random() - .5).slice(0, 8);
  MG.result = null; MG.game = { kind: 'memory', cards: [...ids, ...ids].sort(() => Math.random() - .5), up: [], done: [], flips: 0, lock: false, prize: mgUse('memory') };
  renderUI();
}
function memoryHTML() {
  const g = MG.game;
  return `<div class="mgbar"><b>Flips <span id="mgScore">${g.flips}</span></b><span class="sub">${g.prize ? 'Prize round' : 'Just for fun'}</span><b>${g.done.length / 2}/8 pairs</b></div>
    <div class="memory">${g.cards.map((id, i) => { const shown = g.up.includes(i) || g.done.includes(i); return `<button class="mcard${shown ? ' up' : ''}${g.done.includes(i) ? ' done' : ''}" data-mgc="${i}" aria-label="Card ${i + 1}">${shown ? img(id) : '<span>?</span>'}</button>`; }).join('')}</div>
    <button class="link" data-mgquit="1">Stop</button>`;
}
function memoryFlip(i) {
  const g = MG.game; if (!g || g.lock || g.up.includes(i) || g.done.includes(i)) return;
  g.up.push(i); Snd.click();
  if (g.up.length === 2) {
    g.flips++;
    const [a, b] = g.up;
    if (g.cards[a] === g.cards[b]) { g.done.push(a, b); g.up = []; Snd.coin(); if (g.done.length === 16) { renderUI(); setTimeout(memoryEnd, 500); return; } }
    else { g.lock = true; setTimeout(() => { if (MG.game !== g) return; g.up = []; g.lock = false; if (ui.tab === 'arcade') renderUI(); }, 750); }
  }
  renderUI();
}
function memoryEnd() {
  const g = MG.game; if (!g) return; MG.game = null;
  let text = `You found every pair in ${g.flips} flips.`;
  if (g.prize) {
    const p = { coins: Math.round(mgScale() * .25 * Math.max(.2, 1 - (g.flips - 8) / 24)), items: {} };
    if (g.flips <= 14) for (const id of new Set(g.cards)) p.items[id] = 1; // a sharp memory keeps what it matched
    const got = mgGive(p, 'Memory Match');
    text += ` You won ${got.join(', ')}.${g.flips <= 14 ? '' : ' Finish in 14 flips or fewer to keep the items too.'}`;
  } else text += ' (No prizes left today.)';
  MG.result = { kind: 'memory', title: g.flips <= 12 ? 'Perfect memory!' : 'All matched!', text }; renderUI();
}

// ---------------- Lucky Wheel ----------------
function wheelHTML() {
  const tot = WHEEL.reduce((a, w) => a + w[1], 0); let acc = 0;
  const stops = WHEEL.map(w => { const a0 = acc / tot * 360; acc += w[1]; return `${w[2]} ${a0}deg ${acc / tot * 360}deg`; }).join(',');
  acc = 0;
  const labels = WHEEL.map(w => { const mid = (acc + w[1] / 2) / tot * 360; acc += w[1]; return `<span style="transform:${mid <= 180 ? `rotate(${mid - 90}deg) translateX(58px)` : `rotate(${mid + 90}deg) translateX(-58px)`}">${w[0]}</span>`; }).join('');
  const rot = MG.spin ? wheelAngle() : MG.lastRot || 0; // mid-spin redraws pick up where the wheel is now
  return `<div class="wheelwrap"><div class="wpin"></div><div class="wheel" id="mgWheel" style="background:conic-gradient(${stops});transform:rotate(${rot}deg)">${labels}</div></div>
    ${MG.result && MG.result.kind === 'wheel' ? `<div class="detail card mgres">${img('coin', 'hpic')}<div><b>${esc(MG.result.title)}</b><p class="does">${esc(MG.result.text)}</p></div></div><button class="pbtn wide" data-mgback="1">Back to the games</button>` : '<p class="sub">Spinning...</p>'}`;
}
function wheelSpin() {
  const m = mgState(); if (m.wheel === G.day || MG.spin) return;
  m.wheel = G.day; save();
  const tot = WHEEL.reduce((a, w) => a + w[1], 0); let r = Math.random() * tot, idx = 0;
  for (let i = 0; i < WHEEL.length; i++) { r -= WHEEL[i][1]; if (r <= 0) { idx = i; break; } }
  let a0 = 0; for (let i = 0; i < idx; i++) a0 += WHEEL[i][1];
  const mid = (a0 + WHEEL[idx][1] * (.2 + Math.random() * .6)) / tot * 360; // somewhere inside the winning slice
  const from = MG.lastRot || 0;
  MG.result = null; MG.spin = { from, rot: from - (from % 360) + 360 * 5 + (360 - mid), idx, t0: performance.now(), dur: 3200 };
  renderUI(); requestAnimationFrame(wheelAnim);
  const tick = setInterval(() => { if (MG.spin) Snd.click(); }, 160);
  setTimeout(() => {
    clearInterval(tick); const s = MG.spin; MG.spin = null; if (!s) return; MG.lastRot = s.rot;
    const W_ = WHEEL[s.idx], got = mgGive(W_[3](), 'Lucky Wheel');
    MG.result = { kind: 'wheel', title: W_[0] === 'Jackpot' ? 'JACKPOT!' : `It landed on ${W_[0]}!`, text: `You won ${got.join(', ')}. See you tomorrow for another spin.` };
    if (ui.mode === 'station' && ui.tab === 'arcade') renderUI();
  }, 3400);
}

// the spin is driven frame by frame (a CSS transition never ran: the wheel was drawn already at its end angle)
function wheelAngle() { const s = MG.spin, p = Math.min(1, (performance.now() - s.t0) / s.dur); return s.from + (s.rot - s.from) * (1 - Math.pow(1 - p, 4)); }
function wheelAnim() { if (!MG.spin) return; const w = $('mgWheel'); if (w) w.style.transform = `rotate(${wheelAngle()}deg)`; requestAnimationFrame(wheelAnim); }

// ---------------- the building's picture, and clicks ----------------
function mgInit() {
  const { mk, outline, spr, urls } = Art;
  const s = mk(32, 34, 2);
  s.r(4, 4, 24, 30, '#5b34c4'); s.r(4, 4, 24, 2, '#8a6ae6'); s.r(2, 0, 28, 6, '#e8455a'); s.r(2, 0, 28, 2, '#ff7a8a');
  for (let x = 4; x < 28; x += 6) s.r(x, 2, 3, 2, '#ffd23f');
  s.r(7, 8, 18, 12, '#120b18'); s.r(8, 9, 16, 10, '#1f6e8a'); s.disc(13, 14, 2.4, '#7bdc69'); s.p(12, 13, '#d6ffcf'); s.r(17, 12, 4, 4, '#ffd23f'); s.p(18, 11, '#ffe27a');
  s.r(6, 21, 20, 5, '#3a2758'); s.disc(11, 23.5, 1.6, '#e8455a'); s.disc(16, 23.5, 1.6, '#ffd23f'); s.r(20, 22, 2, 4, '#c3c7d6'); s.disc(21, 21.5, 1.4, '#e8455a');
  s.r(13, 28, 6, 3, '#120b18'); s.r(14, 29, 4, 1, '#ffd23f');
  outline(s); spr.arcade = s.c; urls.s_arcade = s.c.toDataURL();
  $('win').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.mgplay) { Snd.click(); if (d.mgplay === 'whack') whackStart(); else if (d.mgplay === 'memory') memoryStart(); else wheelSpin(); }
    else if (d.mgh !== undefined) whackHit(+d.mgh);
    else if (d.mgc !== undefined) memoryFlip(+d.mgc);
    else if (d.mgquit) { const k = MG.game ? MG.game.kind : 'whack'; MG.game = null; MG.result = { kind: k, title: 'Stopped', text: 'No prize for a round you stop early.' }; Snd.click(); renderUI(); }
    else if (d.mgback) { MG.result = null; Snd.click(); renderUI(); }
  });
}
