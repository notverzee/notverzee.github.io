// Twechon's Forager — round 17: Lighthouses (more drops nearby), Power Plants (faster crafting nearby),
// and crafting stations you can upgrade so their recipes cost less.

// ---------------- tuning ----------------
const LIGHT_R = 5, LIGHT_B = .3;  // tiles of reach, x1.3 drops per lighthouse; overlapping ones multiply (2 = x1.69, 3 = x2.2)
const POWER_R = 4, POWER_B = .5;  // tiles of reach, +50% crafting speed per power plant (overlapping ones stack)
const UP_MAX = 3, UP_CUT = [0, .15, .3, .45]; // station level -> how much less each recipe costs
const UP_EXTRA = [{}, { brick: 5 }, { ironBar: 6, glass: 4 }, { goldBar: 4, crystal: 3 }];

// ---------------- where the lighthouses and power plants are ----------------
let lightList = [], plantList = [];
function refreshBoosts() {
  if (!G) return;
  lightList = G.structs.filter(s => s.k === 'lighthouse').map(structCenter);
  plantList = G.structs.filter(s => s.k === 'powerplant');
}
const inReach = (c, x, y, r) => Math.hypot(c.x - x, c.y - y) <= r * T;
const lightBonus = (x, y) => { const n = lightList.reduce((a, c) => a + (inReach(c, x, y, LIGHT_R) ? 1 : 0), 0); return n ? Math.pow(1 + LIGHT_B, n) - 1 : 0; }; // each lighthouse multiplies the last
function powerOf(s) {
  if (!plantList.length) return 0;
  const c = structCenter(s);
  return plantList.reduce((b, p) => b + (p !== s && inReach(structCenter(p), c.x, c.y, POWER_R) ? POWER_B : 0), 0);
}
// more of what you mine, chop, hunt, fight or harvest when a lighthouse is in reach (never crafting)
function boostN(n, x, y) {
  const b = lightBonus(x, y); if (!b || n <= 0) return n;
  const e = n * b, extra = Math.floor(e) + (Math.random() < e % 1 ? 1 : 0);
  if (extra) for (let i = 0; i < 5; i++) puff(x, y - 6, i % 2 ? '#fff3b0' : '#ffd23f', 35, .5, 1);
  return n + extra;
}

// ---------------- station upgrades ----------------
const stLvl = s => (s && s.lvl) || 0;
function recipeIn(rid, s) {
  const r = RECIPES[rid], l = stLvl(s); if (!l) return r.in;
  const o = {}; for (const [id, n] of Object.entries(r.in)) o[id] = Math.max(1, Math.round(n * (1 - UP_CUT[l]))); return o;
}
function upCost(s) {
  const L = stLvl(s) + 1, o = {};
  for (const [id, n] of Object.entries(costOf(s.k))) o[id] = n * (L + 1);
  for (const [id, n] of Object.entries(UP_EXTRA[L] || {})) o[id] = (o[id] || 0) + n;
  if (fx('upDisc')) for (const id in o) o[id] = Math.max(1, Math.ceil(o[id] * (1 - fx('upDisc')))); // Masonry
  return o;
}
function upgradeStation(s) {
  if (stLvl(s) >= UP_MAX) return;
  const c = upCost(s); if (!hasAll(c)) { toast('Not enough materials to upgrade.'); Snd.err(); return; }
  takeAll(c); s.paid = s.paid || {}; for (const [id, n] of Object.entries(c)) s.paid[id] = (s.paid[id] || 0) + n;
  s.lvl = stLvl(s) + 1; s.born = time;
  const p = structCenter(s); ring(p.x, p.y - 8, '#ffd23f', 22); for (let i = 0; i < 18; i++) puff(p.x, p.y - 6, i % 2 ? '#ffd23f' : '#ffffff', 60, .7, 2);
  Snd.level(); banner(`${STRUCTS[s.k].name} level ${s.lvl + 1}`, `Recipes here cost ${Math.round(UP_CUT[s.lvl] * 100)}% less`); save();
}
function stationHead(s) {
  const l = stLvl(s), pw = powerOf(s), cost = l < UP_MAX ? upCost(s) : null;
  return `<div class="uphead card"><div class="upl"><b>Level ${l + 1}<span class="pips">${'<i class="on"></i>'.repeat(l)}${'<i></i>'.repeat(UP_MAX - l)}</span></b>
      <p class="sub">${l ? `Recipes cost ${Math.round(UP_CUT[l] * 100)}% less here.` : 'Upgrade it so its recipes cost less.'}${pw ? ` <span class="ok">Powered: ${Math.round(pw * 100)}% faster.</span>` : ''}</p></div>
    ${cost ? `<div class="upr"><div class="costs">${costHTML(cost)}</div><button class="pbtn y" data-stup="1" ${hasAll(cost) ? '' : 'disabled'}>Upgrade to ${l + 2} (${Math.round(UP_CUT[l + 1] * 100)}% less)</button></div>` : '<span class="ok">Fully upgraded</span>'}</div>`;
}

// ---------------- the lighthouse and power plant windows ----------------
function boostHTML(s) {
  const lh = s.k === 'lighthouse', c = structCenter(s), R = lh ? LIGHT_R : POWER_R;
  let h;
  if (lh) {
    const res = Object.keys(G.res).filter(k => inReach(c, (k % WT + .5) * T, ((k / WT | 0) + .5) * T, R)).length, here = lightBonus(c.x, c.y);
    h = `<div class="say card">Everything you mine, chop, hunt, fight or harvest within ${R} tiles of this lighthouse drops ${Math.round(LIGHT_B * 100)}% more. Crafting isn't affected. Lighthouses whose light overlaps multiply each other (two make x1.69, three x2.2): right here it's <b>x${(1 + here).toFixed(2)}</b>.</div><p class="sub">${res} resource${res === 1 ? '' : 's'} in its light right now. The lit area shows on the ground while this window is open.</p>`;
  } else {
    const near = G.structs.filter(o => STRUCTS[o.k].kind === 'craft' && o !== s && inReach(c, structCenter(o).x, structCenter(o).y, R));
    h = `<div class="say card">Crafting stations within ${R} tiles work ${Math.round(POWER_B * 100)}% faster. Power plants whose reach overlaps add up.</div>
      ${near.length ? `<div class="slots">${near.map(o => `<div class="slot inset" data-tip="s:${o.k}">${img('s_' + o.k)}<b>+${Math.round(powerOf(o) * 100)}%</b></div>`).join('')}</div>` : '<p class="sub">No crafting stations in reach yet. Build some nearby.</p>'}`;
  }
  return h + `<button class="link" data-demolish="1">Pick up ${STRUCTS[s.k].name} (full refund)</button>`;
}

// ---------------- drawing: reach on the ground, level pips, lamp glow, sparks ----------------
function shadeReach(cx, cy, R, col) {
  const t0x = Math.floor(cx / T - R), t1x = Math.ceil(cx / T + R), t0y = Math.floor(cy / T - R), t1y = Math.ceil(cy / T + R);
  ctx.fillStyle = col;
  for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) if (inReach({ x: cx, y: cy }, (tx + .5) * T, (ty + .5) * T, R)) ctx.fillRect(tx * T + 1, ty * T + 1, T - 2, T - 2);
}
function drawBoostReach() {
  const lh = 'rgba(255,236,140,.16)', pw = 'rgba(120,220,255,.16)';
  if (buildMode === 'lighthouse' || buildMode === 'powerplant') {
    const L = buildMode === 'lighthouse', g = ghostPos(), { w, h } = sz(buildMode);
    for (const s of G.structs) if (s.k === buildMode) { const c = structCenter(s); shadeReach(c.x, c.y, L ? LIGHT_R : POWER_R, L ? lh : pw); }
    shadeReach((g.tx + w / 2) * T, (g.ty + h / 2) * T, L ? LIGHT_R : POWER_R, L ? 'rgba(255,236,140,.28)' : 'rgba(120,220,255,.28)');
  }
  if (ui.mode === 'station' && ui.tab === 'boost' && ui.arg) { const s = ui.arg, c = structCenter(s), L = s.k === 'lighthouse'; shadeReach(c.x, c.y, L ? LIGHT_R : POWER_R, L ? lh : pw); }
}
function boostDraw(s, bx, by, sp) {
  const l = stLvl(s);
  if (l) for (let i = 0; i < l; i++) { const x = bx - l * 3 + i * 6 + 1, y = by - 2; ctx.fillStyle = Art.OUT; ctx.fillRect(x - 1, y - 1, 5, 5); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x, y, 3, 3); }
  if (s.k === 'lighthouse') { // the lamp pulses, brighter at night
    const a = (.25 + Math.sin(time * 3 + s.tx) * .15) * (isNight() ? 2 : 1);
    ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = '#fff3b0'; ctx.fillRect(bx - 6, by - sp.height + 6, 12, 7); ctx.globalAlpha = 1;
  }
  if (s.k === 'notice' && anyRequestReady()) { const y = by - sp.height - 8 + Math.round(Math.sin(time * 4) * 1.5); ctx.fillStyle = Art.OUT; ctx.fillRect(bx - 3, y - 1, 7, 12); ctx.fillStyle = '#ffd23f'; ctx.fillRect(bx - 2, y, 5, 10); ctx.fillStyle = Art.OUT; ctx.fillRect(bx - 1, y + 1, 3, 5); ctx.fillRect(bx - 1, y + 7, 3, 2); }
  if (s.k === 'airFryer' && s.q && s.q.length && Math.random() < .12) parts.push({ x: bx + rand(-4, 4), y: by - sp.height + 2, vx: rand(-3, 3), vy: -12, t: 0, life: 1, col: '#e8e8f2', size: 2, g: -3, smoke: 1 }); // steam while it cooks
  if (s.k === 'powerplant' && Math.random() < .08) parts.push({ x: bx + 8 + rand(-1, 1), y: by - sp.height + 2, vx: rand(-4, 4), vy: -14, t: 0, life: 1.8, col: '#d8d8e6', size: 2, g: -3, smoke: 1 });
  if (s.q && s.q.length && plantList.length && Math.random() < .06 && powerOf(s)) parts.push({ x: bx + rand(-8, 8), y: by - rand(6, 20), vx: rand(-10, 10), vy: -20, t: 0, life: .4, col: '#7fe8ff', size: 1, g: 0 });
}
