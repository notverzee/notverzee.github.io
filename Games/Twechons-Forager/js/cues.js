// Twechon's Forager — interaction cues: a small pop-up above the building or person you're next to (or pointing at)
// that shows how to use it, e.g. a mouse with the left button lit and "Craft".

const CUE_WORDS = {
  craft: 'Craft', fuser: 'Fuse', market: 'Trade', storage: 'Open', home: 'Visit', beacon: 'Check', power: 'Check',
  heartAltar: 'Offer a heart', altar: 'Make an offering', shrine: 'Use an orb', rod: 'Collect', bed: 'Sleep', chest: 'Open',
  shop: 'Go inside', notice: 'Read', enchant: 'Enchant', wandup: 'Upgrade', recycle: 'Recycle', bank: 'Bank', orders: 'Orders', trial: 'Challenge', arcade: 'Play', rune: 'Flip', brazier: 'Light', statue: 'Turn', bell: 'Ring', tablet: 'Play', dungeon: 'Enter', waystone: 'Travel',
  witch: 'Visit', board: 'Read', sign: 'Read', dial: 'Turn', decor: 'Look', museum: 'Go inside',
};
function cueWord(s) {
  const kd = STRUCTS[s.k].kind;
  if (s.k === 'plot') return s.crop ? (s.crop.g >= 1 ? 'Harvest' : null) : 'Plant';
  if (kd === 'chest' && s.opened) return null;
  if (kd === 'beehive') return Object.keys(s.store || {}).length ? 'Collect honey' : null;
  if (kd === 'well') return s.wished === G.day ? null : 'Make a wish';
  if (kd === 'picnic' || kd === 'cart') return s.looted ? null : 'Search';
  if (kd === 'fairy') return isNight() && s.day !== G.day ? 'Step in' : null;
  if (kd === 'magtower') return Object.keys(s.store || {}).length ? 'Collect' : null;
  if (kd === 'rod') return Object.keys(s.store || {}).length ? 'Collect' : 'Check';
  if (kd === 'home' && !s.who) return 'Choose who lives here';
  if (kd === 'shop') return s.who ? `Enter ${shopName(s)}` : 'Choose a shopkeeper';
  if (kd === 'home' && s.store && Object.keys(s.store).length) return 'Collect';
  return CUE_WORDS[kd] || null;
}
// how far you are from a building's nearest edge, in pixels
function structGap(s) { const { w, h } = sz(s.k), x0 = s.tx * T, x1 = (s.tx + w) * T, y0 = s.ty * T, y1 = (s.ty + h) * T, px = G.p.x, py = G.p.y - 4; return Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1)); }
const structNear = s => structGap(s) < 30;
// the same reach the click prompt uses (pointing at it, or it being the nearest thing)
function cueReach(s) { const { w, h } = sz(s.k), cx = (s.tx + w / 2) * T, by = (s.ty + h) * T; return structNear(s) || Math.hypot(cx - G.p.x, Math.max(0, G.p.y - by, by - h * T - G.p.y)) < 44; }
const cueTop = s => { const { h } = sz(s.k), base = (s.ty + h) * T; return base - Math.max(h * T, STALL[s.k] || Art.spr[sprKey(s)]?.height || h * T); };
function pickCue(nearOnly) {
  if (!G || G.dg || buildMode || ui.mode || (!SET.cues && !nearOnly)) return null;
  // what's under the pointer comes first (mouse only), then the nearest thing within reach
  if (!nearOnly && !isTouch && !touchOn()) {
    const w = toWorld(ptr.x, ptr.y), id = npcAt(w.x, w.y);
    // pointing at something only shows its pop-up once you're close enough to use it
    if (id && Math.hypot(G.npcs[id].x - G.p.x, G.npcs[id].y - G.p.y) < 44) return { npc: id, x: G.npcs[id].x, y: G.npcs[id].y - 34, word: npcQuest(id) ? 'Talk (new request)' : 'Talk', near: true };
    const s = structAtPoint(w.x, w.y), word = s && cueWord(s);
    if (word && structNear(s)) { const c = structCenter(s); return { s, x: c.x, y: cueTop(s) - 4, word, near: true }; }
  }
  let best = null, bd = 44;
  for (const id in G.npcs) { const n = G.npcs[id]; if (!n.here) continue; const d = Math.hypot(n.x - G.p.x, n.y - G.p.y); if (d < bd) { bd = d; best = { npc: id, x: n.x, y: n.y - 34, word: npcQuest(id) ? 'Talk (new request)' : 'Talk', near: true }; } }
  for (const s of G.structs) {
    const { w, h } = sz(s.k); if (Math.abs(s.tx * T - G.p.x) > 80 || Math.abs(s.ty * T - G.p.y) > 80) continue;
    const word = cueWord(s); if (!word || STRUCTS[s.k].kind === 'decor') continue; // decorations only show a cue when you point at them
    const cx = (s.tx + w / 2) * T, by = (s.ty + h) * T, d = Math.hypot(cx - G.p.x, Math.max(0, G.p.y - by, by - h * T - G.p.y));
    if (d < bd) { bd = d; best = { s, x: cx, y: cueTop(s) - 4, word, near: true }; }
  }
  return best;
}
// a little pixel mouse (left button lit), or a tapping finger on touch screens
const MOUSE = ['.kkkkk.', 'kyykwwk', 'kyykwwk', 'kyykwwk', 'kkkkkkk', 'kwwwwwk', 'kwwwwwk', 'kwwwwwk', '.kwwwk.', '..kkk..'];
const TAP = ['..kk...', '.kwwk..', '.kwwk..', '.kwwkkk', 'kkwwwwk', 'kwwwwwk', 'kwwwwwk', '.kwwwk.', '..kwk..', '..kkk..'];
let cueA = 0, cueLast = null, cueT = 0;
function drawCue() {
  const now = performance.now(), dt = Math.min(.1, (now - (cueT || now)) / 1000); cueT = now;
  const c = pickCue();
  if (c) { cueLast = c; cueA = Math.min(1, cueA + dt * 6); } else cueA = Math.max(0, cueA - dt * 8);
  if (cueA <= 0 || !cueLast) return;
  const q = cueLast, bob = Math.round(Math.sin(time * 4) * 1.5);
  const sx = Math.round((q.x - rcam.x) * SC), sy = Math.round((q.y - rcam.y + bob - (1 - cueA) * 4) * SC);
  const px = Math.max(2, Math.round(SC * .9)), fs = Math.round(Math.max(16, SC * 7)), pad = px * 2;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = cueA * (q.near ? 1 : .6);
  ctx.font = `${fs}px "Game", monospace`;
  const usePad = typeof padOn === 'function' && padOn(), tw = Math.ceil(ctx.measureText(q.word).width), iw = (usePad ? 11 : 7) * px, w = pad * 3 + iw + tw, h = Math.max(10 * px, fs) + pad * 2;
  const x0 = sx - Math.round(w / 2), y0 = sy - h;
  // the box: dark fill, purple frame, dark outline, and a little tail pointing down
  ctx.fillStyle = '#120b18'; ctx.fillRect(x0 - px, y0 - px, w + px * 2, h + px * 2);
  ctx.fillStyle = '#5b34c4'; ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#1d1430'; ctx.fillRect(x0 + px, y0 + px, w - px * 2, h - px * 2);
  ctx.fillStyle = '#120b18'; ctx.fillRect(sx - px * 2, y0 + h + px, px * 4, px); ctx.fillRect(sx - px, y0 + h + px * 2, px * 2, px);
  ctx.fillStyle = '#5b34c4'; ctx.fillRect(sx - px, y0 + h, px * 2, px);
  // the icon, with its lit button blinking now and then
  const pic = isTouch || touchOn() ? TAP : MOUSE, ix = x0 + pad, iy = y0 + Math.round((h - 10 * px) / 2), lit = Math.floor(time * 2) % 3 !== 2;
  if (usePad) { ctx.imageSmoothingEnabled = true; ctx.drawImage(padGlyph('east'), ix, iy - px / 2, 11 * px, 11 * px); ctx.imageSmoothingEnabled = false; }
  else pic.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    ctx.fillStyle = ch === 'k' ? '#120b18' : ch === 'y' ? (lit ? '#ffd23f' : '#fff3b0') : '#f4eefc';
    ctx.fillRect(ix + i * px, iy + j * px, px, px);
  }));
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd23f';
  ctx.fillText(q.word, ix + iw + pad, y0 + h / 2 + 1);
  ctx.restore();
}

// use whatever the cue is pointing at (Enter, or a click on empty ground): walks over if needed, then talks/opens/enters
function useCue() {
  const c = pickCue(true); if (!c) return false;
  if (c.npc) pending = { kind: 'npc', id: c.npc };
  else if (c.s.k === 'plot' && c.s.crop && c.s.crop.g >= 1) pending = { kind: 'harvest', s: c.s };
  else pending = { kind: 'struct', s: c.s };
  walkTo = null; return true;
}
