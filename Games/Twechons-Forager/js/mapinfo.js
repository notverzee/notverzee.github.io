// Twechon's Forager — the Lands window: a tidier side panel with a grouped legend, and hover info on the map.

const NEAR_B = ['grass', 'winter', 'desert', 'gloom', 'volcano'], FAR_B = ['space', 'candy', 'jungle', 'void'];
const swatch = b => (MINI_GROUND[BIOMES[b].ground] || ['#888'])[0];
// little marker pictures drawn the same way as on the map
const MARKS = {
  you: ['You', '<i class="mk you"></i>'],
  build: ['Your buildings', '<i class="mk" style="background:#5b34c4"></i>'],
  plot: ['Farm plots', '<i class="mk" style="background:#8a5a3c"></i>'],
  chest: ['Treasure chests', '<i class="mk" style="background:#ffd23f"></i>'],
  task: ['Traveller with a task', '<i class="mk task">!</i>'],
  npc: ['Traveller', '<i class="mk dot"></i>'],
  res: ['Resources', '<i class="mk res"></i>'],
  sale: ['Land for sale', '<i class="mk sale"></i>'],
  lost: ['Your Lost Bag', '<i class="mk lost"></i>'],
};
function landsSideHTML(sel) {
  const n = landsOwned(), price = priceNow(), nx = Object.values(RES).filter(r => r.unlock > n).sort((a, b) => a.unlock - b.unlock)[0];
  const info = sel !== null ? `<div class="detail card">${img('map')}<div><b>${BIOMES[G.lands[sel].b].name}</b><p>Costs ${price} coins. You have ${G.coins}.</p></div><button class="pbtn y" data-buyland="${sel}" ${G.coins >= price ? '' : 'disabled'}>Buy</button></div>`
    : `<div class="detail card"><p class="sub">Tap a glowing land next to your islands to buy it. Hover over the map to see what's where.</p></div>`;
  const stat = (v, l) => `<div class="lstat inset"><b>${v}</b><span>${l}</span></div>`;
  const marks = ['you', 'build', 'plot', 'chest', 'task', 'npc', 'res', 'sale'].concat(G.lost ? ['lost'] : []);
  const biomeRow = b => `<span><i style="background:${swatch(b)}"></i>${BIOMES[b].name}</span>`;
  return `${info}
    <div class="lstats">${stat(`${n}<small>/${G.lands.length}</small>`, 'Lands owned')}${stat(`${img('coin')}${price}`, 'Next land')}${stat(G.structs.filter(s => s.k !== 'bridge' && !s.found && CATS.some(c => c.id === STRUCTS[s.k].cat)).length, 'Buildings')}</div>
    <p class="sub">${nx ? `Next discovery: <b>${nx.name}</b> starts appearing once you own ${nx.unlock} lands.` : 'Every resource has been discovered.'}</p>
    <div class="lgrp card"><h4>Lands</h4><div class="legend">${NEAR_B.map(biomeRow).join('')}</div>
      <h4>Far lands${n < FAR_NEED ? ` <em>open at ${FAR_NEED} lands</em>` : ''}</h4><div class="legend">${FAR_B.map(biomeRow).join('')}</div>
      <h4>On the map</h4><div class="legend marks">${marks.map(k => `<span>${MARKS[k][1]}${MARKS[k][0]}</span>`).join('')}</div></div>
    <details class="lgrp card"><summary>Where everything is</summary><div class="compass">
      <span></span><span>North: Frozen North<br><small>then Space</small></span><span></span>
      <span>West: Gloom Marsh<br><small>then Grand Jungle</small></span><span class="mid">You start in the Grassland</span><span>East: Desert<br><small>then Candyland</small></span>
      <span></span><span>South: Volcano<br><small>then Voidland</small></span><span></span></div>
      <p class="sub">New lands start surrounded by water: bridge or fill the gaps to walk in.</p></details>`;
}

// ---------------- hover info ----------------
function mapInfoAt(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= WT || ty >= HT) return null;
  const li = landIdx(tx / LS | 0, ty / LS | 0), l = G.lands[li], B = BIOMES[l.b], k = ty * WT + tx;
  if (!l.o) {
    if (landBuyable(li)) return `<b>${B.name}</b><p>For sale: ${priceNow()} coins. Tap to buy.</p>`;
    if (farLocked(li)) return `<b>Far land</b><p>Opens once you own ${FAR_NEED} lands.</p>`;
    return `<b>Unexplored</b><p>Buy the lands next to it first.</p>`;
  }
  const wx = (tx + .5) * T, wy = (ty + .5) * T, lines = [];
  if (Math.hypot(G.p.x - wx, G.p.y - wy) < T * 1.2) lines.push('<span class="ok">You are here</span>');
  for (const id in G.npcs) { const n = G.npcs[id]; if (n.here && Math.hypot(n.x - wx, n.y - wy) < T * 1.5) lines.push(`${NPCS[id].name}${npcQuest(id) ? ' <span class="gold">has a task for you</span>' : SPEC[id] && homeOf(id) ? ` (${SPEC[id].name.toLowerCase()})` : ''}`); }
  if (G.lost && Math.hypot(G.lost.x - wx, G.lost.y - wy) < T * 1.5) lines.push('<span class="gold">Your Lost Bag</span>');
  const o = occAt(tx, ty);
  if (o > 0) {
    const s = G.structs[o - 1], d = STRUCTS[s.k];
    let t = s.k === 'plot' ? (s.crop ? `Farm plot: ${CROPS[s.crop.c].name}${s.crop.g >= 1 ? ' (ready)' : ` (${Math.round(s.crop.g * 100)}% grown)`}` : 'Farm plot (empty)') : s.k === 'chest' ? (s.opened ? 'Opened chest' : 'Treasure chest') : d.name;
    if (s.k === 'shop' && s.who) t = `${NPCS[s.who].name}'s ${shopName(s)}`;
    if (s.lvl) t += ` (level ${s.lvl + 1})`;
    if (s.who && NPCS[s.who]) t += `: ${NPCS[s.who].name} lives here`;
    if (s.q && s.q.length) t += ` · making ${itemName(RECIPES[s.q[0]].out)}${s.q.length > 1 ? ` (+${s.q.length - 1})` : ''}`;
    lines.push(t);
  } else if (G.res[k]) {
    const R = RES[G.res[k].t], need = R.tier && R.tier > TOOLS[G.tool].tier ? ` <span class="bad">needs a ${Object.values(TOOLS).find(t => t.tier === R.tier).name}</span>` : '';
    lines.push(`${R.name}${need}`);
  }
  const res = Object.keys(G.res).filter(kk => landIdx((kk % WT) / LS | 0, (kk / WT | 0) / LS | 0) === li).length;
  const bs = G.structs.filter(s => s.k !== 'bridge' && landIdx(s.tx / LS | 0, s.ty / LS | 0) === li).length;
  return `<b>${B.name}</b>${lines.length ? `<p>${lines.join('<br>')}</p>` : ''}<p class="sub">This land: ${res} resource${res === 1 ? '' : 's'}, ${bs} building${bs === 1 ? '' : 's'}</p>`;
}
function mapHover(e) {
  const mini = e.target.closest && e.target.closest('.mini'), tip = document.getElementById('mapTip');
  if (!mini || !G) { if (tip) tip.hidden = true; return; }
  const cv = document.getElementById('miniCv'); if (!cv || !tip) return;
  const r = cv.getBoundingClientRect(), tx = Math.floor((e.clientX - r.left) / r.width * WT), ty = Math.floor((e.clientY - r.top) / r.height * HT);
  const html = mapInfoAt(tx, ty); if (!html) { tip.hidden = true; return; }
  if (tip.dataset.k !== tx + ',' + ty) { tip.innerHTML = html; tip.dataset.k = tx + ',' + ty; }
  tip.hidden = false;
  // screen pixels -> the window's own (UI-scaled) pixels, measured from inside the map box's border
  const m0 = mini.getBoundingClientRect(), m = { left: m0.left + mini.clientLeft * UIZ, top: m0.top + mini.clientTop * UIZ, width: mini.clientWidth, height: mini.clientHeight }, x = (e.clientX - m.left) / UIZ, y = (e.clientY - m.top) / UIZ;
  tip.style.left = Math.min(x + 14, m.width - tip.offsetWidth - 4) + 'px';
  tip.style.top = (y + 16 + tip.offsetHeight > m.height ? y - tip.offsetHeight - 10 : y + 16) + 'px';
  // highlight the tile under the pointer
  const hl = document.getElementById('mapHl');
  if (hl) { hl.hidden = false; hl.style.left = (r.left - m.left + tx / WT * r.width) / UIZ + 'px'; hl.style.top = (r.top - m.top + ty / HT * r.height) / UIZ + 'px'; hl.style.width = hl.style.height = (r.width / WT / UIZ) + 'px'; }
}
$('win').addEventListener('pointermove', mapHover);
$('win').addEventListener('pointerleave', () => { const t = document.getElementById('mapTip'); if (t) t.hidden = true; });
$('win').addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('.mini') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.mini'))) { const t = document.getElementById('mapTip'), h = document.getElementById('mapHl'); if (t) t.hidden = true; if (h) h.hidden = true; } });

// ---------------- zooming and dragging the map ----------------
// ui.mapView = { z, x, y }: zoom level and the offset of the zoomed layer, in screen pixels of the map box
const MAP_ZMAX = 6;
function clampMapView() {
  const v = ui.mapView, box = document.querySelector('.mview'); if (!v || !box) return;
  const w = box.clientWidth, h = box.clientHeight;
  v.z = Math.max(1, Math.min(MAP_ZMAX, v.z));
  v.x = Math.min(0, Math.max(w - w * v.z, v.x)); v.y = Math.min(0, Math.max(h - h * v.z, v.y));
}
function applyMapView() {
  const el = document.getElementById('mZoom'); if (!el) return;
  ui.mapView = ui.mapView || { z: 1, x: 0, y: 0 }; clampMapView();
  const v = ui.mapView; el.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.z})`;
  const mini = el.closest('.mini'); if (mini) mini.classList.toggle('zoomed', v.z > 1);
}
// zoom around a point (px, py inside the map box); with no point, around you
function mapZoomTo(z, px, py) {
  const box = document.querySelector('.mview'); if (!box) return;
  const v = ui.mapView = ui.mapView || { z: 1, x: 0, y: 0 };
  z = Math.max(1, Math.min(MAP_ZMAX, z)); if (Math.abs(z - v.z) < 1e-6) return; // already as far as it goes: don't move the view
  if (px === undefined) { px = box.clientWidth / 2; py = box.clientHeight / 2; if (z > v.z) { const ax = G.p.x / (WT * T) * box.clientWidth * v.z + v.x, ay = G.p.y / (HT * T) * box.clientHeight * v.z + v.y; v.x += px - ax; v.y += py - ay; } }
  const wx = (px - v.x) / v.z, wy = (py - v.y) / v.z; v.z = z; v.x = px - wx * z; v.y = py - wy * z;
  applyMapView(); const t = document.getElementById('mapTip'); if (t) t.hidden = true;
}
function mapZoomBy(d) { Snd.click(); if (!d) { ui.mapView = { z: 1, x: 0, y: 0 }; applyMapView(); return; } mapZoomTo((ui.mapView?.z || 1) * (d > 0 ? 1.6 : 1 / 1.6)); }
$('win').addEventListener('wheel', e => {
  const box = e.target.closest && e.target.closest('.mview'); if (!box) return;
  e.preventDefault(); const r = box.getBoundingClientRect();
  mapZoomTo((ui.mapView?.z || 1) * (e.deltaY < 0 ? 1.25 : 1 / 1.25), (e.clientX - r.left) / UIZ, (e.clientY - r.top) / UIZ);
}, { passive: false });
let mapDrag = null;
$('win').addEventListener('pointerdown', e => {
  const box = e.target.closest && e.target.closest('.mview'); if (!box || !ui.mapView || ui.mapView.z <= 1) return;
  mapDrag = { x: e.clientX, y: e.clientY, vx: ui.mapView.x, vy: ui.mapView.y, moved: false, id: e.pointerId };
});
addEventListener('pointermove', e => {
  if (!mapDrag) return;
  const dx = (e.clientX - mapDrag.x) / UIZ, dy = (e.clientY - mapDrag.y) / UIZ;
  if (!mapDrag.moved && Math.hypot(dx, dy) < 5) return;
  mapDrag.moved = true; ui.mapView.x = mapDrag.vx + dx; ui.mapView.y = mapDrag.vy + dy; applyMapView();
  const box = document.querySelector('.mview'); if (box) box.classList.add('dragging');
});
addEventListener('pointerup', () => {
  if (!mapDrag) return;
  const moved = mapDrag.moved; mapDrag = null;
  const box = document.querySelector('.mview'); if (box) box.classList.remove('dragging');
  if (moved) addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); // a drag isn't a tap on a land
});
