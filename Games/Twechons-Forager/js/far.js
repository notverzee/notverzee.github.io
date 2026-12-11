// Twechon's Forager — round 10: the four far lands (Voidland, Grand Jungle, Space, Candyland).
// Their puzzles, the Waystones that link your lands, and the little bits of upkeep they need each frame.

// ---------------- puzzles ----------------
// Each far land has one puzzle, placed the first time you buy a land of that biome.
//  Voidland: five rift plates. Step on each; a plate stays lit for a few seconds. Light all five at once.
//  Grand Jungle: four idol totems. Tapping one turns it and its neighbours. Make them all match the sign.
//  Space: four planet pillars. Tapping one moves its planet and the next one along. Match the star chart.
//  Candyland: four gumball machines. Tapping one changes its colour and nudges the one before it back. Match the sign.
const DIAL_COLS = ['#ffd23f', '#e8455a', '#4fb0ea', '#7bdc69'];
const FAR_PUZ = {
  void: { id: 'plates', title: 'Rift plates', hint: 'Step on all five rift plates before they fade', reward: [['artifact', 'riftCompass'], ['orb', 2]] },
  jungle: { id: 'totem', title: 'Idol totems', hint: 'Turn the totems until they all match the old sign', reward: [['artifact', 'jungleIdol'], ['orb', 2]] },
  space: { id: 'planet', title: 'Planet pillars', hint: 'Line the planets up with the star chart on the sign', reward: [['artifact', 'starMap'], ['orb', 2]] },
  candy: { id: 'gumball', title: 'Gumball machines', hint: 'Make the machines match the colours on the sign', reward: [['artifact', 'candyHeart'], ['orb', 2]] },
};
// what tapping dial j does to the row of four values
function dialOp(pz, v, j) {
  if (pz === 'totem') { for (const k of [j - 1, j, j + 1]) if (k >= 0 && k < 4) v[k] = (v[k] + 1) % 4; }
  else if (pz === 'planet') { v[j] = (v[j] + 1) % 4; if (j < 3) v[j + 1] = (v[j + 1] + 1) % 4; }
  else { v[j] = (v[j] + 1) % 4; if (j > 0) v[j - 1] = (v[j - 1] + 3) % 4; }
}
// returns true when it placed a puzzle (so the land gets nothing else)
function farExtras(i) {
  const b = G.lands[i].b, P = FAR_PUZ[b]; if (!P || G.puz[P.id]) return false;
  const cx = (i % GW) * LS + 6, cy = (i / GW | 0) * LS + 6;
  G.puz[P.id] = 1;
  if (b === 'void') {
    [[0, -3], [3, -1], [2, 3], [-2, 3], [-3, -1]].forEach(([x, y], j) => putStruct('riftPlate', cx + x, cy + y, { pi: j, litT: 0 }));
  } else {
    // start from a random goal, then scramble it with real taps, so it can always be solved
    const goal = [0, 1, 2, 3].map(() => irand(0, 3)), v = goal.slice();
    do { for (let n = 0; n < 7; n++) dialOp(P.id, v, irand(0, 3)); } while (v.every((x, j) => x === goal[j]));
    G.puz[P.id + 'Goal'] = goal;
    putStruct('puzzleSign', cx, cy - 2, { pz: P.id });
    const kind = { totem: 'totem', planet: 'planet', gumball: 'gumball' }[P.id];
    [-3, -1, 1, 3].forEach((x, j) => putStruct(kind, cx + x, cy + 1, { pz: P.id, di: j, v: v[j] }));
  }
  setTimeout(() => banner(P.title, P.hint), 2600);
  return true;
}
function solveFar(pz, list) {
  const P = Object.values(FAR_PUZ).find(p => p.id === pz);
  G.puz[pz] = 2; G.stats.puzzles++;
  const cx = list.reduce((a, s) => a + s.tx, 0) / list.length | 0, cy = list.reduce((a, s) => a + s.ty, 0) / list.length | 0;
  setTimeout(() => { Snd.puzzle(); banner('Puzzle solved', 'A chest appeared'); placeChest(landIdx(list[0].tx / LS | 0, list[0].ty / LS | 0), P.reward, { tx: cx, ty: cy + (pz === 'plates' ? 0 : -1) }); }, 500);
}
function tapDial(s) {
  if (G.puz[s.pz] === 2) { toast('This puzzle is already solved.'); return; }
  const ds = G.structs.filter(x => x.pz === s.pz && x.di !== undefined).sort((a, b) => a.di - b.di), v = ds.map(d => d.v);
  dialOp(s.pz, v, s.di);
  ds.forEach((d, j) => { if (d.v !== v[j]) { d.v = v[j]; d.pop = time; const c = structCenter(d); ring(c.x, c.y - 8, DIAL_COLS[d.v], 9); } });
  Snd.rune();
  const goal = G.puz[s.pz + 'Goal'];
  if (goal && ds.every((d, j) => d.v === goal[j])) solveFar(s.pz, ds);
  save();
}
function readSign(s) {
  const goal = G.puz[s.pz + 'Goal'] || [];
  const what = { totem: 'totem', planet: 'planet', gumball: 'machine' }[s.pz];
  const names = ['yellow', 'red', 'blue', 'green'];
  toast(G.puz[s.pz] === 2 ? 'The sign has faded. You solved it.' : `From left to right, each ${what} should be: ${goal.map(g => names[g]).join(', ')}.`, 6000);
  Snd.click();
}
// ---------------- waystones ----------------
const WAY_COST = 5; // energy
function waystones() { return G.structs.filter(s => s.k === 'waystone'); }
function wayName(s) { const i = landIdx(s.tx / LS | 0, s.ty / LS | 0); return `${BIOMES[G.lands[i].b].name} (${i % GW + 1}, ${(i / GW | 0) + 1})`; }
function travelTo(s) {
  const cost = fx('swiftTravel') ? 0 : WAY_COST;
  if (G.energy < cost) { toast('Too tired to travel. Eat something first.'); Snd.err(); return; }
  G.energy -= cost; closeUI();
  for (let i = 0; i < 16; i++) puff(G.p.x, G.p.y - 10, i % 2 ? '#8fe6fb' : '#ffffff', 50, .6, 2);
  G.p.x = (s.tx + .5) * T; G.p.y = (s.ty + 1.7) * T;
  if (!walkable(G.p.x / T | 0, G.p.y / T | 0)) for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]]) if (walkable(s.tx + dx, s.ty + dy)) { G.p.x = (s.tx + dx + .5) * T; G.p.y = (s.ty + dy + .7) * T; break; }
  walkTo = null; pending = null; snapCam(); Snd.stairs(); ring(G.p.x, G.p.y - 10, '#8fe6fb', 20);
  for (let i = 0; i < 16; i++) puff(G.p.x, G.p.y - 10, i % 2 ? '#8fe6fb' : '#ffffff', 50, .6, 2);
  G.stats.travels = (G.stats.travels || 0) + 1; save();
}
function waystoneHTML(a) {
  const others = waystones().filter(s => s !== a), cost = fx('swiftTravel') ? 'free' : `${WAY_COST} energy`;
  return `<div class="rcard card">${img('s_waystone', 'big')}<div class="ci"><b>${esc(wayName(a))}</b><p class="sub">Travel to another Waystone (${cost}).</p></div></div>`
    + (others.length ? others.map(s => `<div class="rcard card">${img('s_waystone')}<div class="ci"><b>${esc(wayName(s))}</b></div><button class="pbtn y" data-way="${G.structs.indexOf(s)}">Travel</button></div>`).join('') : '<p class="sub">Build another Waystone on a different land to travel between them.</p>')
    + `<button class="link" data-demolish="1">Pick up Waystone (full refund)</button>`;
}

// ---------------- per frame ----------------
function farTick(dt) {
  if (G.dg) return;
  // rift plates light up under your feet
  if (G.puz.plates === 1) {
    const ps = G.structs.filter(s => s.k === 'riftPlate'); if (!ps.length) return;
    const ptx = G.p.x / T | 0, pty = (G.p.y - 2) / T | 0;
    for (const s of ps) {
      if (s.tx === ptx && s.ty === pty) { if (!(s.litT > 0)) { Snd.rune(); const c = structCenter(s); ring(c.x, c.y, '#e07bff', 10); for (let i = 0; i < 6; i++) puff(c.x, c.y, '#e07bff', 30, .5, 1); } s.litT = 6; }
      else if (s.litT > 0) s.litT -= dt;
    }
    if (ps.every(s => s.litT > 0)) { for (const s of ps) s.litT = 1e9; solveFar('plates', ps); save(); }
  }
}
function farInteract(s) {
  const kd = STRUCTS[s.k].kind;
  if (kd === 'dial') { tapDial(s); return true; }
  if (kd === 'sign') { readSign(s); return true; }
  if (kd === 'plate') { toast(G.puz.plates === 2 ? 'The rift is quiet now.' : 'Step on it. Light all five at once.'); return true; }
  if (kd === 'waystone') { openStation('waystone', s); return true; }
  return false;
}
function farSprKey(s) {
  if (s.k === 'riftPlate') return s.litT > 0 ? 'riftPlateOn' : 'riftPlate';
  if (s.k === 'totem' || s.k === 'planet' || s.k === 'gumball') return s.k + (s.v | 0);
  return null;
}
function farExtra(s, bx, by, sp) {
  if (s.k === 'puzzleSign' && G.puz[s.pz] !== 2) { // the target, as four little marks on the sign
    const goal = G.puz[s.pz + 'Goal'] || [];
    goal.forEach((g, j) => { ctx.fillStyle = Art.OUT; ctx.fillRect(bx - 7 + j * 4, by - 14, 3, 3); ctx.fillStyle = DIAL_COLS[g]; ctx.fillRect(bx - 7 + j * 4, by - 14, 2, 2); });
  }
  if (s.k === 'waystone' && Math.random() < .08) parts.push({ x: bx + rand(-4, 4), y: by - rand(8, 20), vx: 0, vy: -10, t: 0, life: .8, col: '#8fe6fb', size: 1, g: -3 });
  if (s.k === 'voidForge' && Math.random() < .06) parts.push({ x: bx + rand(-8, 8), y: by - 26, vx: 0, vy: -8, t: 0, life: .9, col: '#b884ff', size: 1, g: -2 });
  if (s.k === 'riftPlate' && s.litT > 0 && Math.random() < .2) parts.push({ x: bx + rand(-6, 6), y: by - 6, vx: 0, vy: -14, t: 0, life: .6, col: '#e07bff', size: 1, g: -4 });
  if (s.k === 'starLamp' && Math.random() < .04) parts.push({ x: bx + rand(-4, 4), y: by - 18, vx: rand(-4, 4), vy: -6, t: 0, life: .9, col: '#fff4b8', size: 1, g: -1 });
}
