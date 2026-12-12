// Twechon's Forager — controller support: Xbox, DualShock 4, DualSense, Switch Pro (and any pad the browser reports).
// Buttons are read by position, so the bottom face button always mines and the right one always interacts,
// and every on-screen hint swaps to that controller's own button icons while you're using it.

// the browser's standard layout: button number -> role
const PAD_ROLES = ['south', 'east', 'west', 'north', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right', 'home'];
const PAD_NAMES = {
  xbox: { south: 'A', east: 'B', west: 'X', north: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', select: 'View', start: 'Menu', ls: 'Left stick', rs: 'Right stick', lstick: 'Left stick', rstick: 'Right stick', dpad: 'D-pad' },
  ps: { south: 'Cross', east: 'Circle', west: 'Square', north: 'Triangle', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', select: 'Share', start: 'Options', ls: 'L3', rs: 'R3', lstick: 'Left stick', rstick: 'Right stick', dpad: 'D-pad' },
  switch: { south: 'B', east: 'A', west: 'Y', north: 'X', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', select: 'Minus', start: 'Plus', ls: 'Left stick', rs: 'Right stick', lstick: 'Left stick', rstick: 'Right stick', dpad: 'D-pad' },
};
const PAD_MENU_BTN = { bag: 'north', quests: 'lt', build: 'rt', lands: 'select' };
const PAD_FAMS = { xbox: 'Xbox', ps: 'PlayStation', switch: 'Switch' };
const PAD = { on: false, connected: false, id: '', fam: 'xbox', sub: '', prev: {}, keys: new Set(), nav: { dir: '', next: 0 }, focus: null, sig: '', lastC: null, cur: { x: -1, y: -1, show: 0 }, down: null, t: 0, layer: null };
const padAllowed = () => { try { return !document.featurePolicy || document.featurePolicy.allowsFeature('gamepad'); } catch (e) { return true; } };
const padOn = () => PAD.on && SET.padOn !== false;
const padFam = () => SET.padLayout && SET.padLayout !== 'auto' ? SET.padLayout : PAD.fam;
function padFamily(id) {
  const s = (id || '').toLowerCase();
  if (/054c|playstation|dualshock|dualsense|wireless controller|ps4|ps5/.test(s)) return ['ps', /0ce6|0df2|dualsense|ps5/.test(s) ? 'DualSense' : 'DualShock 4'];
  if (/057e|nintendo|pro controller|joy-?con|switch/.test(s)) return ['switch', 'Switch Pro Controller'];
  if (/045e|xbox|xinput|microsoft/.test(s)) return ['xbox', 'Xbox controller'];
  return ['xbox', 'Controller'];
}
const padName = r => { const f = padFam(); if (f === 'ps' && r === 'select') return PAD.sub === 'DualSense' || SET.padLayout === 'ps' && PAD.sub !== 'DualShock 4' ? 'Create' : 'Share'; return PAD_NAMES[f][r] || r; };

// ---------------- the button icons (drawn once per controller family) ----------------
const PAD_FONT = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'], Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  L: ['#..', '#..', '#..', '#..', '###'], R: ['##.', '#.#', '##.', '#.#', '#.#'], T: ['###', '.#.', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'],
  1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'], '+': ['...', '.#.', '###', '.#.', '...'], '-': ['...', '...', '###', '...', '...'],
};
const padCache = {};
function padText(x, txt, cx, cy, s, col) { // s: 1 small, 2 big
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `${s === 1 ? 8 : txt.length > 1 ? 11 : 14}px "Game", monospace`;
  x.fillText(txt === '-' ? '\u2212' : txt, cx, cy + .5);
}
// the game's font may still be loading the first time: redraw the icons once it's ready
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const k in padCache) delete padCache[k]; if (typeof padHud === 'function') { padHud.sig = ''; if (PAD.on) padHud(); } });
function padGlyph(role, fam = padFam()) {
  const key = fam + ':' + role + ':' + (fam === 'ps' && role === 'select' ? padName('select') : '');
  if (padCache[key]) return padCache[key];
  const wide = ['lb', 'rb', 'lt', 'rt', 'select', 'start'].includes(role) && !(fam === 'switch' && (role === 'select' || role === 'start'));
  const c = document.createElement('canvas'), S = 4; c.width = (wide ? 24 : 16) * S; c.height = 16 * S; const x = c.getContext('2d'); x.scale(S, S); // drawn at 4x so it stays sharp at any size
  const W = c.width / S, ink = '#f4eefc', dark = '#2a2433', edge = '#120b18';
  const disc = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
  const pill = (y0, h, col, r = 4) => { x.fillStyle = col; x.beginPath(); x.roundRect ? x.roundRect(1, y0, W - 2, h, r) : x.rect(1, y0, W - 2, h); x.fill(); };
  const face = { south: 0, east: 1, west: 2, north: 3 }[role];
  if (face !== undefined) {
    disc(8, 8, 7.6, edge); disc(8, 8, 6.6, dark); disc(8, 7.4, 6, '#3a3346');
    if (fam === 'ps') {
      const col = ['#8fb4ff', '#ff6b7a', '#ef9ad8', '#4fd6a0'][face]; x.strokeStyle = col; x.lineWidth = 1.6;
      x.beginPath();
      if (face === 0) { x.moveTo(5, 5); x.lineTo(11, 11); x.moveTo(11, 5); x.lineTo(5, 11); }
      else if (face === 1) x.arc(8, 8, 3.2, 0, Math.PI * 2);
      else if (face === 2) x.rect(5, 5, 6, 6);
      else { x.moveTo(8, 4.4); x.lineTo(11.6, 10.6); x.lineTo(4.4, 10.6); x.closePath(); }
      x.stroke();
    } else {
      const letter = PAD_NAMES[fam][role], col = fam === 'xbox' ? { A: '#6fd04c', B: '#ff5b6e', X: '#4ea2ff', Y: '#ffd23f' }[letter] : ink;
      padText(x, letter, 8, 8, 2, col);
    }
  } else if (role === 'lstick' || role === 'rstick' || role === 'ls' || role === 'rs') {
    disc(8, 8, 7.6, edge); disc(8, 8, 6.6, '#4a4358'); disc(8, 8, 4.6, dark); padText(x, role[0] === 'l' ? 'L' : 'R', 8, 8, 1, ink);
  } else if (role === 'dpad') {
    x.fillStyle = edge; x.fillRect(5, 0, 6, 16); x.fillRect(0, 5, 16, 6); x.fillStyle = dark; x.fillRect(6, 1, 4, 14); x.fillRect(1, 6, 14, 4); x.fillStyle = '#4a4358'; x.fillRect(7, 7, 2, 2);
  } else if (fam === 'switch' && (role === 'select' || role === 'start')) {
    disc(8, 8, 6.6, edge); disc(8, 8, 5.6, dark); padText(x, role === 'start' ? '+' : '-', 8, 8, 2, ink);
  } else if (role === 'select' || role === 'start') {
    pill(3, 10, edge, 5); x.fillStyle = dark; x.beginPath(); x.roundRect ? x.roundRect(2, 4, W - 4, 8, 4) : x.rect(2, 4, W - 4, 8); x.fill();
    x.fillStyle = ink;
    if (fam === 'xbox' && role === 'start') for (const y of [5, 7, 9]) x.fillRect(8, y + .5, 8, 1);
    else if (fam === 'xbox') { x.fillRect(8, 5, 5, 4); x.fillStyle = dark; x.fillRect(9, 6, 3, 2); x.fillStyle = ink; x.fillRect(11, 7, 5, 4); x.fillStyle = dark; x.fillRect(12, 8, 3, 2); }
    else if (role === 'start') for (const y of [5, 7, 9]) x.fillRect(9, y + .5, 6, 1);
    else for (const xx of [9, 11, 13]) x.fillRect(xx, 6, 1, 4);
  } else { // shoulders and triggers
    const trig = role === 'lt' || role === 'rt';
    x.fillStyle = edge; x.beginPath(); x.roundRect ? x.roundRect(0, trig ? 0 : 2, W, trig ? 16 : 12, trig ? [7, 7, 3, 3] : 4) : x.rect(0, 0, W, 16); x.fill();
    x.fillStyle = dark; x.beginPath(); x.roundRect ? x.roundRect(1, trig ? 1 : 3, W - 2, trig ? 14 : 10, trig ? [6, 6, 2, 2] : 3) : x.rect(1, 1, W - 2, 14); x.fill();
    padText(x, PAD_NAMES[fam][role], W / 2, 8, 2, ink);
  }
  return (padCache[key] = c);
}
const padUrl = (role, fam) => { const c = padGlyph(role, fam); return c._url || (c._url = c.toDataURL()); };
const padIco = (role, fam) => `<img class="padico${padGlyph(role, fam).width > 64 ? ' w' : ''}" src="${padUrl(role, fam)}" alt="${esc(PAD_NAMES[fam || padFam()][role] || role)}" title="${esc(PAD_NAMES[fam || padFam()][role] || role)}">`;

// the chart shown in Settings and the Help book
const PAD_CHART = [
  [['lstick', 'dpad'], 'Walk'], [['ls'], 'Sprint (click the left stick while walking)'], [['south'], 'Mine, chop, attack, use (hold it)'], [['east'], 'Talk, open, craft: whatever the pop-up shows'],
  [['west'], 'Eat the best food you have'], [['north'], 'Bag'], [['lb', 'rb'], 'Previous and next hotbar slot'],
  [['lt'], 'Quests'], [['rt'], 'Build'], [['select'], 'Lands'], [['start'], 'Menu'],
  [['rstick'], 'Move a pointer to click anything, like placing buildings'],
];
const PAD_MENU_CHART = [[['lstick', 'dpad'], 'Move between buttons'], [['south'], 'Press'], [['east'], 'Back'], [['lb', 'rb'], 'Switch tabs'], [['rstick'], 'Scroll']];
const padChartHTML = (fam = padFam()) => `<div class="padchart">${PAD_CHART.map(([rs, t]) => `<div>${rs.map(r => padIco(r, fam)).join('')}</div><span>${t}</span>`).join('')}</div>
  <h4>In menus</h4><div class="padchart">${PAD_MENU_CHART.map(([rs, t]) => `<div>${rs.map(r => padIco(r, fam)).join('')}</div><span>${t}</span>`).join('')}</div>`;

// the HUD buttons show the matching controller button while a controller is in use
function padHud() {
  const f = padFam(), sig = f + PAD.sub;
  if (padHud.sig === sig) return; padHud.sig = sig;
  for (const [sel, role] of [['[data-menu="quests"]', 'lt'], ['[data-menu="bag"]', 'north'], ['[data-menu="menu"]', 'start']]) {
    const b = document.querySelector('#hud ' + sel) || document.querySelector(sel); if (!b) continue;
    let im = b.querySelector('.padkbd'); if (!im) { im = document.createElement('img'); im.className = 'padkbd'; im.alt = ''; b.appendChild(im); }
    im.src = padUrl(role, f); im.classList.toggle('w', padGlyph(role, f).width > 64);
  }
  const hb = $('hotbar'); if (hb) {
    for (const [cls, role] of [['padl', 'lb'], ['padr', 'rb']]) { let im = hb.parentNode.querySelector('.' + cls); if (!im) { im = document.createElement('img'); im.className = 'padhb ' + cls; im.alt = ''; hb.parentNode.appendChild(im); } im.src = padUrl(role, f); }
  }
}
function padSetActive(on) {
  if (PAD.on === on) return;
  PAD.on = on; document.body.classList.toggle('padmode', on);
  if (on) { padHud(); ptr.down = false; } else { padBlur(); padCursor(false); }
  if (typeof uiDirty === 'function' && running) uiDirty(true);
  if (ui.mode) renderUI();
}
// a real key press, mouse move or touch hands control back to keyboard and mouse
addEventListener('keydown', e => { if (e.isTrusted) padSetActive(false); }, true);
addEventListener('pointerdown', e => { if (e.isTrusted) padSetActive(false); }, true);
addEventListener('pointermove', e => { if (e.isTrusted && (Math.abs(e.movementX) + Math.abs(e.movementY) > 2)) padSetActive(false); }, true);
addEventListener('gamepadconnected', e => { if (SET.padOn === false) return; const [f, sub] = padFamily(e.gamepad.id); PAD.fam = f; PAD.sub = sub; padHud.sig = ''; if (running) toast(`${sub} connected`); });
addEventListener('gamepaddisconnected', () => { padRelease(); PAD.connected = false; if (running) toast('Controller disconnected'); padSetActive(false); });

// ---------------- sending input into the game ----------------
function padKey(key) { dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true })); }
function padHold(set) { // the keys the controller is holding down right now (movement and the action button)
  for (const k of PAD.keys) if (!set.has(k)) keys.delete(k);
  for (const k of set) keys.add(k);
  PAD.keys = set;
}
function padRelease() { padHold(new Set()); if (PAD.down) padUp(); }
function padRumble(strong = .5, weak = .5, ms = 120) {
  if (!padOn() || SET.padRumble === false) return;
  try { const gp = [...navigator.getGamepads()].find(g => g && g.connected); const v = gp && gp.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => { }); } catch (e) { }
}
// the pointer: the right stick moves it, the bottom button clicks with it
function padCursor(show) {
  let el = $('padCur');
  if (!el) { el = document.createElement('div'); el.id = 'padCur'; el.hidden = true; document.body.appendChild(el); }
  if (!show) { el.hidden = true; PAD.cur.show = 0; return; }
  el.hidden = false; el.style.transform = `translate(${Math.round(PAD.cur.x)}px,${Math.round(PAD.cur.y)}px)`;
}
function padCursorAtPlayer() {
  const r = cv.getBoundingClientRect(), f = G.dir || 1;
  PAD.cur.x = r.left + (G.p.x + f * 24 - camX()) * SC / DPR; PAD.cur.y = r.top + (G.p.y - 10 - camY()) * SC / DPR;
}
function padDown() {
  const x = PAD.cur.x, y = PAD.cur.y, el = document.elementFromPoint(x, y); if (!el) return;
  const o = { clientX: x, clientY: y, button: 0, pointerId: 7077, pointerType: 'mouse', isPrimary: true, bubbles: true, cancelable: true };
  if (el === cv) { cv.dispatchEvent(new PointerEvent('pointerdown', o)); PAD.down = 'world'; }
  else { const t = el.closest('button, a, input, [data-tip]') || el; t.dispatchEvent(new PointerEvent('pointerdown', o)); t.click(); PAD.down = 'ui'; }
}
function padUp() {
  dispatchEvent(new PointerEvent('pointerup', { clientX: PAD.cur.x, clientY: PAD.cur.y, button: 0, pointerId: 7077, pointerType: 'mouse', bubbles: true }));
  PAD.down = null;
}

// ---------------- menus: moving a highlight between buttons ----------------
const PAD_SEL = 'button:not([disabled]), input[type=range], a[href]';
function padLayer() {
  if (typeof SPL !== 'undefined' && SPL.on) return null;
  if (pop.open && !$('pop').hidden) return $('pop');
  if (!$('drop').hidden) return $('drop');
  if (!$('over').hidden) return $('over');
  if (!$('win').hidden) return $('win');
  if (!running) return $('title');
  return null;
}
const padVisible = el => { if (el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden'; };
const padItems = layer => [...layer.querySelectorAll(PAD_SEL)].filter(padVisible);
const padSig = el => el.tagName + JSON.stringify(el.dataset) + (el.textContent || '').trim().slice(0, 24);
function padBlur() { if (PAD.focus) PAD.focus.classList.remove('padfocus'); PAD.focus = null; if (typeof hideTip === 'function') hideTip(); }
function padFocus(el, scroll = true) {
  if (PAD.focus && PAD.focus !== el) PAD.focus.classList.remove('padfocus');
  PAD.focus = el; if (!el) return;
  el.classList.add('padfocus'); PAD.sig = padSig(el);
  if (scroll) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const r = el.getBoundingClientRect(); PAD.lastC = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  if (el.dataset.tip && typeof showTip === 'function') showTip(el, r.right, r.top); else if (typeof hideTip === 'function') hideTip();
}
function padKeepFocus(layer) {
  if (PAD.focus && PAD.focus.isConnected && layer.contains(PAD.focus) && padVisible(PAD.focus)) { PAD.focus.classList.add('padfocus'); return; }
  const items = padItems(layer); if (!items.length) { padBlur(); return; }
  // after a redraw, find the same button again, or the one nearest to where the highlight was
  let el = PAD.layer === layer && items.find(i => padSig(i) === PAD.sig);
  if (!el && PAD.layer === layer && PAD.lastC) { let bd = 1e9; for (const i of items) { const r = i.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - PAD.lastC.x, r.top + r.height / 2 - PAD.lastC.y); if (d < bd) { bd = d; el = i; } } }
  if (!el) { // a fresh window: start inside its content, on the highlighted choice if there is one
    const body = layer === $('win') ? items.filter(i => $('wBody').contains(i)) : items;
    el = body.find(i => i.classList.contains('y') && !i.classList.contains('tg')) || body[0] || items[0];
  }
  PAD.layer = layer; padFocus(el, false);
}
function padMove(dx, dy, layer) {
  const cur = PAD.focus; if (!cur) return;
  if (cur.matches('input[type=range]') && dx) { const st = +cur.step || 1; cur.value = Math.max(+cur.min, Math.min(+cur.max, +cur.value + dx * st)); cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); return; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bs = 1e9;
  for (const el of padItems(layer)) {
    if (el === cur) continue;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const along = dx ? (cx - ax) * dx : (cy - ay) * dy; if (along < 6) continue;
    const gap = dx ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right);
    const off = dx ? Math.abs(cy - ay) : Math.abs(cx - ax);
    const s = along + gap * 3 + off * .4; if (s < bs) { bs = s; best = el; }
  }
  if (best) { padFocus(best); Snd.click(); return; }
  // nothing further that way: scroll the list instead
  let sc = cur.parentElement; while (sc && sc !== layer.parentElement && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  if (sc && dy) sc.scrollBy(0, dy * 120);
}
function padTabs(dir, layer) {
  const tabs = [...layer.querySelectorAll('.tab, .hnb')].filter(padVisible); if (tabs.length < 2) return;
  let i = tabs.findIndex(t => t.classList.contains('on')); if (i < 0) i = 0;
  const t = tabs[(i + dir + tabs.length) % tabs.length]; t.click(); Snd.click();
}
function padBack() {
  if (pop.open) closePop();
  else if (!$('drop').hidden) closeDrop();
  else if (ui.mode) closeUI();
  else if (!running && !$('slots').hidden) { $('slots').hidden = true; }
  else padKey('Escape');
}

// ---------------- the loop ----------------
function padPoll(now) {
  requestAnimationFrame(padPoll);
  const dt = Math.min(.1, (now - (PAD.t || now)) / 1000); PAD.t = now;
  if (SET.padOn === false) { if (PAD.on) { padRelease(); padSetActive(false); } return; }
  let gp = null;
  try { for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) if (g && g.connected) { gp = g; break; } } catch (e) { return; }
  if (!gp) { if (PAD.connected) { padRelease(); PAD.connected = false; } return; }
  if (!PAD.connected || PAD.id !== gp.id) { PAD.connected = true; PAD.id = gp.id; [PAD.fam, PAD.sub] = padFamily(gp.id); padHud.sig = ''; }
  const btn = {}; PAD_ROLES.forEach((r, i) => { const b = gp.buttons[i]; btn[r] = !!(b && (b.pressed || b.value > .5)); });
  const ax = gp.axes || [], dz = v => Math.abs(v) < .22 ? 0 : v;
  const lx = dz(ax[0] || 0), ly = dz(ax[1] || 0), rx = dz(ax[2] || 0), ry = dz(ax[3] || 0);
  const any = Object.values(btn).some(Boolean) || lx || ly || rx || ry;
  if (any && !PAD.on) padSetActive(true);
  const was = PAD.prev, hit = r => btn[r] && !was[r], lift = r => !btn[r] && was[r];
  PAD.prev = btn;
  if (!PAD.on) return;
  padHud();
  const cur = PAD.cur;

  // the splash: any button skips it (or starts it, the first time)
  if (typeof SPL !== 'undefined' && SPL.on) { if (PAD_ROLES.some(hit)) padKey('Enter'); return; }

  const layer = padLayer();
  if (layer) {
    padHold(new Set()); if (cur.show > 0) padCursor(false);
    padKeepFocus(layer);
    // the D-pad and left stick move the highlight; holding repeats
    const mx = btn.left ? -1 : btn.right ? 1 : Math.abs(lx) > .5 && Math.abs(lx) >= Math.abs(ly) ? Math.sign(lx) : 0;
    const my = mx ? 0 : btn.up ? -1 : btn.down ? 1 : Math.abs(ly) > .5 ? Math.sign(ly) : 0;
    const dir = mx || my ? mx + ',' + my : '';
    if (dir && (dir !== PAD.nav.dir || now >= PAD.nav.next)) { padMove(mx, my, layer); PAD.nav.next = now + (dir !== PAD.nav.dir ? 340 : 110); }
    PAD.nav.dir = dir;
    if (hit('south') && PAD.focus) { const f = PAD.focus; f.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7077, pointerType: 'mouse' })); f.click(); }
    if (hit('east')) padBack();
    if (hit('lb')) padTabs(-1, layer); if (hit('rb')) padTabs(1, layer);
    if (ry) { const body = layer.querySelector('#wBody, #popB, .slotlist') || layer; body.scrollBy(0, ry * 900 * dt); }
    if (running && G && !G.dead && !pop.open) {
      if (hit('start')) padKey('Escape');
      if (hit('north')) toggleMenu('bag'); if (hit('lt')) toggleMenu('quests'); if (hit('rt')) toggleMenu('build'); if (hit('select')) toggleMenu('lands');
    }
    return;
  }
  padBlur(); PAD.layer = null;
  if (!running || !G) return;

  // ---- playing ----
  const K = SET.keys, hold = new Set();
  const wx = (btn.left ? -1 : 0) + (btn.right ? 1 : 0) || lx, wy = (btn.up ? -1 : 0) + (btn.down ? 1 : 0) || ly;
  if (wx < -.38) hold.add(K.left); if (wx > .38) hold.add(K.right); if (wy < -.38) hold.add(K.up); if (wy > .38) hold.add(K.down);
  // the right stick moves the pointer; it stays up for a few seconds, and always while placing a building
  if (rx || ry) {
    if (cur.show <= 0) padCursorAtPlayer();
    const sp = 900 * dt * Math.min(1, Math.hypot(rx, ry)) ** 1.6;
    cur.x = Math.max(0, Math.min(innerWidth - 2, cur.x + rx * sp)); cur.y = Math.max(0, Math.min(innerHeight - 2, cur.y + ry * sp)); cur.show = 4;
  } else if (buildMode && cur.show <= 0) { padCursorAtPlayer(); cur.show = 4; }
  if (hit('rs')) cur.show = 0;
  if (hit('ls')) sprintOn = !sprintOn; // click the left stick to sprint; it stops when you stop walking
  if (sprintOn && !hold.size) sprintOn = false;
  if (buildMode) cur.show = Math.max(cur.show, .5); else cur.show -= dt;
  const pointing = cur.show > 0;
  if (pointing) { ptr.x = cur.x; ptr.y = cur.y; padCursor(true); if (PAD.down === 'world') dispatchEvent(new PointerEvent('pointermove', { clientX: cur.x, clientY: cur.y, pointerId: 7077, pointerType: 'mouse' })); }
  else { padCursor(false); if (!PAD.down) { ptr.x = -9999; ptr.y = -9999; } }
  // bottom button: mine / fight / use, or click where the pointer is
  if (hit('south') && pointing && !PAD.down) padDown();
  else if (btn.south && !PAD.down) hold.add(K.action);
  if (lift('south') && PAD.down) padUp();
  padHold(hold);
  if (G.dead) { if (hit('south') && !$('overBtn').hidden) respawn(); return; }
  // right button: use what the pop-up shows (talk, open, craft...)
  if (hit('east')) {
    if (buildMode) padKey('Escape');
    else if (ROOM) roomUse();
    else { const n = pickCue(true); if (n && n.npc) pending = { kind: 'npc', id: n.npc }; else if (n && n.s) pending = n.s.k === 'plot' && n.s.crop && n.s.crop.g >= 1 ? { kind: 'harvest', s: n.s } : { kind: 'struct', s: n.s }; }
  }
  if (hit('west')) eatBest();
  if (hit('north')) toggleMenu('bag');
  if (hit('lt')) toggleMenu('quests');
  if (hit('rt')) toggleMenu('build');
  if (hit('select')) toggleMenu('lands');
  if (hit('start')) padKey('Escape');
  if (hit('lb') || hit('rb')) { // step along the hotbar, skipping empty slots
    const d = hit('rb') ? 1 : -1; for (let k = 1; k <= 10; k++) { const i = (G.active + d * k + 10) % 10; if (G.bar[i]) { selectSlot(i); break; } }
  }
}
requestAnimationFrame(padPoll);
