// Twechon Isles — procedural pixel art. Every sprite is drawn here in code (no external assets),
// then given a 1px dark outline so everything shares one look.
const Art = (() => {
  const OUT = '#1d1424';
  const spr = {}, urls = {};

  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }

  // World sprites get a little spare room on the left, right and top (pad) so nothing that pokes past the
  // nominal box gets cut off, and the outline always has room. Bottom stays flush: that is where sprites stand.
  let PAD = 0;
  function mk(w, h, pad = PAD) {
    const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad; c.pad = pad;
    const x = c.getContext('2d'); x.translate(pad, pad);
    const s = {
      c, x, w, h, cw: c.width, ch: c.height,
      p(px, py, col) { px = Math.floor(px); py = Math.floor(py); if (px < -pad || py < -pad || px >= w + pad || py >= h) return; x.fillStyle = col; x.fillRect(px, py, 1, 1); },
      r(px, py, rw, rh, col) { x.fillStyle = col; x.fillRect(Math.round(px), Math.round(py), Math.round(rw), Math.round(rh)); },
      ell(cx, cy, rx, ry, col) {
        x.fillStyle = col;
        for (let yy = Math.floor(cy - ry); yy <= Math.ceil(cy + ry); yy++)
          for (let xx = Math.floor(cx - rx); xx <= Math.ceil(cx + rx); xx++) {
            const dx = (xx + .5 - cx) / rx, dy = (yy + .5 - cy) / ry;
            if (dx * dx + dy * dy <= 1) x.fillRect(xx, yy, 1, 1);
          }
      },
      disc(cx, cy, rad, col) { s.ell(cx, cy, rad, rad, col); },
      poly(pts, col) {
        x.fillStyle = col;
        const ys = pts.map(p => p[1]);
        for (let yy = Math.floor(Math.min(...ys)); yy < Math.ceil(Math.max(...ys)); yy++) {
          const sy = yy + .5, xs = [];
          for (let i = 0; i < pts.length; i++) {
            const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
            if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) xs.push(x1 + (sy - y1) / (y2 - y1) * (x2 - x1));
          }
          xs.sort((a, b) => a - b);
          for (let k = 0; k + 1 < xs.length; k += 2) {
            const a = Math.round(xs[k]), b = Math.round(xs[k + 1]);
            if (b > a) x.fillRect(a, yy, b - a, 1);
          }
        }
      },
      line(x0, y0, x1, y1, col) {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
        for (let i = 0; i <= n; i++) s.p(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), col);
      },
      // shaded ball: dark base, mid body shifted up-left, small highlight
      ball(cx, cy, rad, base, dark, light) {
        s.disc(cx, cy, rad, dark);
        s.disc(cx - .5, cy - .8, rad - .9, base);
        if (light) s.disc(cx - rad * .38, cy - rad * .42, Math.max(1, rad * .32), light);
      }
    };
    return s;
  }

  function outline(s, col = OUT) {
    const cw = s.c.width, ch = s.c.height;
    const d = s.x.getImageData(0, 0, cw, ch), a = d.data, o = new Uint8ClampedArray(a), [R, G, B] = hex(col);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4; if (a[i + 3]) continue;
      let n = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < cw && ny < ch && a[(ny * cw + nx) * 4 + 3] > 0) { n = true; break; }
      }
      if (n) { o[i] = R; o[i + 1] = G; o[i + 2] = B; o[i + 3] = 255; }
    }
    d.data.set(o); s.x.putImageData(d, 0, 0);
    return s;
  }

  function reg(name, s, line = true) { if (line) outline(s); spr[name] = s.c; return s.c; }

  // seeded rng for tile variants
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---------- palettes ----------
  const C = {
    grass: ['#62cc55', '#4fb547', '#3c9a3e', '#86e070'],
    voidg: ['#2a2040', '#221a36', '#3a2c58', '#b884ff'],
    jung: ['#2a7a36', '#226a2e', '#3c9a44', '#7bdc69'],
    moon: ['#9aa0b3', '#8a90a3', '#b4bccc', '#6a6e82'],
    candy: ['#ffc2dc', '#ffb0d0', '#ffe0ee', '#7bdcff'],
    sand: ['#f3d68e', '#e6c271', '#d1a756', '#fbe7b0'],
    snow: ['#eef5ff', '#d6e4f5', '#b8cbe6', '#ffffff'],
    gloom: ['#4a3d66', '#3d3257', '#2f2645', '#6a5a8a'],
    ash: ['#5e5052', '#4f4244', '#3e3335', '#ff7a2e'],
    cliff: { gloom: ['#3a2d52', '#2a2040', '#1c1530'], ash: ['#4a3a38', '#36292a', '#241b1c'], grass: ['#9a6440', '#7a4a2c', '#5c3520'], sand: ['#cf8f4f', '#ad7036', '#8a5526'], snow: ['#8fb1d6', '#6e90bb', '#56739b'], voidg: ['#1c1530', '#140e24', '#0c0818'], jung: ['#6b4129', '#4a2a18', '#36200f'], moon: ['#6a6e82', '#4e5266', '#383b4c'], candy: ['#7a4a2c', '#5c3520', '#3a2010'] },
    stone: ['#a9abbd', '#7f8296', '#d4d6e2'],
    wood: ['#a0673a', '#7a4a28', '#c4844d'],
  };

  // ---------- ground tiles ----------
  function groundTiles() {
    for (const [name, pal] of [['grass', C.grass], ['sand', C.sand], ['snow', C.snow], ['gloom', C.gloom], ['ash', C.ash], ['voidg', C.voidg], ['jung', C.jung], ['moon', C.moon], ['candy', C.candy]]) {
      for (let v = 0; v < 4; v++) {
        const s = mk(16, 16); s.r(0, 0, 16, 16, pal[0]);
        for (let i = 0; i < 7; i++) { const x = rnd() * 16 | 0, y = rnd() * 16 | 0; s.p(x, y, pal[1]); }
        if (v > 0) for (let i = 0; i < 2 + v; i++) {
          const x = 1 + rnd() * 13 | 0, y = 2 + rnd() * 12 | 0;
          if (name === 'grass') { s.p(x, y, pal[2]); s.p(x + 1, y - 1, pal[2]); s.p(x + 2, y, pal[2]); s.p(x + 1, y - 2, pal[3]); }
          else if (name === 'sand') { s.p(x, y, pal[2]); s.p(x + 1, y, pal[3]); }
          else if (name === 'jung') { s.p(x, y, pal[1]); s.p(x + 1, y - 1, pal[1]); s.p(x + 2, y, pal[1]); s.p(x - 1, y - 1, pal[2]); s.p(x + 3, y - 1, pal[2]); s.p(x + 1, y - 2, pal[3]); if (i === 0 && v > 1) s.p(x + 1, y + 1, ['#ffb347', '#ff7ab8'][v & 1]); }
          else if (name === 'moon') { s.disc(x + 1, y, 1.2, pal[1]); s.p(x, y - 1, pal[3]); s.p(x + 1, y + 1, pal[2]); }
          else if (name === 'candy') { s.r(x, y, 2, 1, ['#7bdcff', '#ffd23f', '#7bdc69', '#ffffff'][(x + y) % 4]); }
          else if (name === 'voidg') { s.p(x, y, pal[2]); if (i === 0 && v > 1) s.p(x + 1, y - 1, pal[3]); }
          else { s.p(x, y, pal[3]); s.p(x + 1, y, pal[2]); }
        }
        spr[name + v] = s.c;
      }
      const cp = C.cliff[name], cl = mk(16, 6);
      cl.r(0, 0, 16, 6, cp[0]); cl.r(0, 3, 16, 3, cp[1]); cl.r(0, 5, 16, 1, cp[2]);
      for (let i = 0; i < 5; i++) cl.p(rnd() * 16 | 0, 1 + rnd() * 3 | 0, cp[1]);
      spr['cliff_' + name] = cl.c;
    }
  }

  // ---------- resources (world) ----------
  function resources() {
    let s = mk(20, 26); // tree
    s.r(8, 16, 4, 9, C.wood[1]); s.r(8, 16, 2, 9, C.wood[0]); s.p(7, 24, C.wood[1]); s.p(12, 24, C.wood[1]);
    for (const [x, y, r] of [[10, 9, 7.5], [5, 13, 4.6], [15, 13, 4.6]]) s.disc(x, y, r, '#2f8a3a');
    for (const [x, y, r] of [[9.5, 8.2, 6.6], [4.6, 12.2, 3.8], [14.6, 12.2, 3.8]]) s.disc(x, y, r, '#46b24a');
    s.disc(7, 5.5, 2.4, '#7bdc69'); s.disc(3.6, 10.8, 1.3, '#7bdc69');
    reg('tree', s);

    s = mk(18, 26); // snowy pine
    s.r(7, 20, 4, 5, C.wood[1]);
    for (const [y, w] of [[2, 4], [7, 6], [12, 8]]) {
      s.poly([[9, y], [9 + w, y + 9], [9 - w, y + 9]], '#2c7a5c');
      s.poly([[9, y + 1], [9 + w - 1.5, y + 8], [9 - w + 1, y + 8]], '#3d9a72');
      s.poly([[9, y], [9 + w * .45, y + 4], [9 - w * .45, y + 4]], '#ffffff');
    }
    reg('pine', s);

    // round 15: more trees and coal
    s = mk(18, 26); // birch
    s.r(7, 12, 3, 13, '#f0e6d2'); s.r(7, 12, 1, 13, '#ffffff'); for (const y of [14, 17, 21]) { s.r(8, y, 2, 1, '#2a2433'); } s.p(7, 19, '#2a2433');
    for (const [x, y, r] of [[9, 8, 6.4], [4, 11, 3.6], [14, 10, 3.6]]) s.disc(x, y, r, '#5fae3a'); for (const [x, y, r] of [[8.6, 7.2, 5.4], [4, 10.4, 2.8], [13.6, 9.4, 2.8]]) s.disc(x, y, r, '#8fd04a'); s.disc(7, 5, 1.8, '#c8f06a');
    reg('birch', s);
    s = mk(20, 26); // cherry blossom
    s.r(8, 16, 4, 9, C.wood[1]); s.r(8, 16, 2, 9, C.wood[0]); s.line(9, 17, 5, 13, C.wood[1]); s.line(11, 17, 15, 13, C.wood[1]);
    for (const [x, y, r] of [[10, 9, 7.5], [4, 12, 4.4], [16, 12, 4.4]]) s.disc(x, y, r, '#e8709a'); for (const [x, y, r] of [[9.5, 8.2, 6.4], [4, 11.4, 3.4], [15.6, 11.4, 3.4]]) s.disc(x, y, r, '#ff9ac0'); for (const [x, y] of [[7, 5], [12, 7], [4, 11], [15, 10], [10, 11], [6, 9]]) s.p(x, y, '#ffe0ee');
    reg('cherry', s);
    s = mk(32, 38); // great oak: big and wide
    s.r(13, 22, 7, 15, C.wood[1]); s.r(13, 22, 3, 15, C.wood[0]); s.line(13, 36, 10, 37, C.wood[1]); s.line(19, 36, 23, 37, C.wood[1]); s.line(16, 24, 9, 17, C.wood[1]); s.line(17, 24, 24, 16, C.wood[1]); s.r(15, 28, 2, 3, '#5a3a20');
    for (const [x, y, r] of [[16, 12, 11], [7, 17, 6.6], [25, 17, 6.6], [16, 4, 6.4]]) s.disc(x, y, r, '#2a7a30'); for (const [x, y, r] of [[15.5, 11, 9.6], [6.6, 16.4, 5.4], [24.6, 16.4, 5.4], [15.5, 4, 5]]) s.disc(x, y, r, '#3e9e3e'); for (const [x, y, r] of [[12, 7, 3.4], [21, 10, 2.4], [6, 14, 2], [17, 3, 2]]) s.disc(x, y, r, '#62cc55');
    reg('bigOak', s);
    s = mk(26, 40); // giant snowy pine
    s.r(11, 32, 5, 7, C.wood[1]); s.r(11, 32, 2, 7, C.wood[0]);
    for (const [y, w] of [[1, 5], [7, 7], [13, 9], [20, 12]]) { s.poly([[13, y], [13 + w, y + 12], [13 - w, y + 12]], '#2c7a5c'); s.poly([[13, y + 1], [13 + w - 2, y + 11], [13 - w + 1.5, y + 11]], '#3d9a72'); s.poly([[13, y], [13 + w * .45, y + 5], [13 - w * .45, y + 5]], '#ffffff'); }
    reg('giantPine', s);
    s = mk(22, 30); // palm
    for (let i = 0; i < 18; i++) { const x = 11 + Math.round(Math.sin(i / 6) * 2), y = 29 - i; s.r(x, y, 3, 1, i % 3 ? '#c99a58' : '#a07a40'); }
    for (const [dx, dy] of [[-9, 4], [9, 4], [-7, -2], [7, -2], [0, -4]]) s.poly([[12, 11], [12 + dx, 11 + dy], [12 + dx * .6, 11 + dy + 2]], '#3fa84a');
    for (const [dx, dy] of [[-9, 4], [9, 4], [-7, -2], [7, -2], [0, -4]]) s.line(12, 11, 12 + dx * .8, 11 + dy * .8, '#287a32');
    s.disc(10, 13, 1.6, '#7a4a28'); s.disc(13, 13.4, 1.6, '#7a4a28');
    reg('palm', s);
    s = mk(24, 30); // gloom willow: drooping purple strands
    s.r(10, 16, 4, 13, '#3e3048'); s.r(10, 16, 2, 13, '#5a4a66');
    s.ell(12, 9, 10, 7, '#3c2a5a'); s.ell(11.5, 8, 8.6, 5.6, '#5a3e84');
    for (let x = 3; x <= 21; x += 3) { const len = 8 + (x * 7) % 6; s.r(x, 12, 1, len, '#4a3466'); s.p(x, 12 + len, '#8fe6c0'); }
    s.p(8, 6, '#8fe6c0'); s.p(15, 7, '#8fe6c0');
    reg('willow', s);
    s = mk(20, 26); // charred tree
    s.r(8, 10, 4, 15, '#3a2d2e'); s.r(8, 10, 2, 15, '#5a4644'); s.line(10, 14, 4, 7, '#3a2d2e'); s.line(4, 7, 3, 4, '#3a2d2e'); s.line(11, 12, 16, 6, '#3a2d2e'); s.line(16, 6, 17, 3, '#3a2d2e');
    for (const [x, y] of [[9, 16], [10, 20], [4, 6], [16, 5]]) s.p(x, y, '#ff7a2e'); s.p(9, 12, '#ffd23f');
    reg('ashTree', s);

    const blob = (name, pal, specks) => {
      const b = mk(18, 15);
      b.ell(9, 9, 7.5, 5.6, pal[1]); b.ell(8.5, 8, 6.6, 4.8, pal[0]); b.ell(6.5, 6.2, 2.6, 1.6, pal[2]);
      b.p(11, 10, pal[1]); b.p(12, 9, pal[1]); b.p(5, 10, pal[1]);
      if (specks) for (const [x, y] of [[5, 8], [10, 6], [12, 10], [8, 11], [13, 7]]) { if (specks[2]) { b.p(x, y + 2, specks[2]); b.p(x + 2, y + 1, specks[2]); } b.r(x, y, 2, 2, specks[0]); b.p(x, y, specks[1]); }
      reg(name, b);
    };
    blob('rock', C.stone);
    blob('sandRock', ['#d9b07a', '#b48654', '#f0cf9e'], [['#c98f52'][0], '#e9b77a']);
    blob('iron', C.stone, ['#dfe4ee', '#ffffff', '#5e6074']);
    blob('coalRock', C.stone, ['#2a2433', '#4a4458']);
    blob('gold', C.stone, ['#f5b82e', '#fff08a']);

    s = mk(16, 20); // crystal
    s.poly([[8, 1], [11, 8], [8, 18], [5, 8]], '#4cc9e8'); s.poly([[8, 1], [8, 18], [5, 8]], '#8fe6fb');
    s.poly([[3, 8], [6, 12], [4, 18], [1, 13]], '#3aa8cf'); s.poly([[13, 7], [15, 12], [13, 18], [11, 12]], '#3aa8cf');
    s.p(7, 5, '#ffffff'); s.p(7, 6, '#ffffff');
    reg('crystal', s);

    s = mk(20, 18); // berry bush: a lumpy clump of leaves on short stems, so it never reads as a rock
    s.r(6, 14, 1, 4, '#5c3520'); s.r(13, 14, 1, 4, '#5c3520'); s.r(9, 15, 2, 3, '#7a4a28');
    for (const [x, y, r] of [[5, 11, 4.4], [15, 11, 4.4], [10, 9, 5.4], [7, 6, 3.6], [13, 6, 3.6]]) s.disc(x, y, r, '#2a7a34');
    for (const [x, y, r] of [[5, 10.4, 3.6], [15, 10.4, 3.6], [10, 8.4, 4.6], [7, 5.4, 2.8], [13, 5.4, 2.8]]) s.disc(x, y, r, '#4cbc4e');
    for (const [x, y] of [[4, 8], [6, 3], [12, 3], [9, 5], [14, 8], [3, 11]]) { s.p(x, y, '#9eeb7c'); s.p(x + 1, y, '#7bdc69'); }
    for (const [x, y] of [[8, 11], [13, 12], [16, 9], [5, 12], [11, 6]]) s.p(x, y, '#2a7a34'); // leaf texture
    for (const [x, y] of [[4, 9], [10, 11], [15, 7], [7, 6], [12, 9]]) { s.disc(x + .5, y + .5, 1.6, '#c22f45'); s.p(x, y, '#ff6b7e'); s.p(x - 1, y - 1, '#ffd0d6'); }
    reg('bush', s);

    for (const [i, col] of [['#ff7ab8', '#ffc2de'], ['#ffd23f', '#fff29a'], ['#9b7bff', '#cbbcff']].entries()) {
      s = mk(12, 14); s.r(5, 7, 2, 6, '#3c9a3e'); s.p(3, 10, '#46b24a'); s.p(4, 10, '#46b24a'); s.p(7, 9, '#46b24a'); s.p(8, 9, '#46b24a');
      for (const [x, y] of [[6, 2], [3, 5], [9, 5], [6, 8]]) s.disc(x, y, 2.1, col[0]);
      s.disc(6, 5, 1.8, '#ffef7a'); s.p(5, 2, col[1]);
      reg('flower' + i, s);
    }

    s = mk(14, 15); // cotton plant
    s.r(6, 6, 2, 8, '#6f8f3a'); s.line(7, 10, 3, 7, '#6f8f3a'); s.line(7, 9, 11, 6, '#6f8f3a');
    for (const [x, y] of [[7, 4], [3, 6], [11, 5]]) { s.disc(x, y, 2.6, '#e8e3f0'); s.disc(x - .5, y - .6, 1.8, '#ffffff'); }
    reg('cotton', s);

    s = mk(16, 22); // cactus
    s.r(6, 3, 5, 18, '#2f8f4a'); s.r(6, 3, 3, 18, '#47b862'); s.r(7, 2, 3, 1, '#47b862');
    s.r(2, 8, 3, 7, '#2f8f4a'); s.r(2, 13, 5, 2, '#2f8f4a'); s.r(2, 8, 2, 6, '#47b862');
    s.r(12, 6, 3, 6, '#2f8f4a'); s.r(10, 10, 5, 2, '#2f8f4a'); s.r(12, 6, 2, 5, '#47b862');
    s.disc(8.5, 2.5, 1.7, '#e2457f');
    for (const [x, y] of [[7, 7], [9, 12], [7, 16], [3, 10], [13, 8]]) s.p(x, y, '#c8f2c2');
    reg('cactus', s);
  }

  // ---------- player (restylable) ----------
  // Stand-in character: swap the palette (or this function) to match the real Twechon character.
  const PLAYER_PAL = { body: '#8a5cf6', dark: '#6237c9', light: '#b79bff', feet: '#3a2366', eye: '#ffffff', pupil: '#1d1424', accent: '#ffd23f' };
  function player(pal = PLAYER_PAL) {
    for (const facing of ['front', 'back']) {
      for (let f = 0; f < 2; f++) {
        const s = mk(16, 18);
        const fy = f ? 1 : 0;
        s.ell(5, 15.5, 2.4, 1.6, pal.feet); s.ell(11, 15.5 - fy, 2.4, 1.6, pal.feet);
        s.disc(8, 9, 6.6, pal.dark); s.disc(7.6, 8.3, 5.8, pal.body); s.disc(5.4, 6, 1.8, pal.light);
        // little sprout antenna (accent)
        s.r(8, 1, 1, 2, pal.dark); s.disc(9.5, 1.5, 1.3, pal.accent);
        if (facing === 'front') {
          s.r(5, 8, 2, 3, pal.eye); s.r(9, 8, 2, 3, pal.eye);
          s.r(6, 9, 1, 2, pal.pupil); s.r(10, 9, 1, 2, pal.pupil);
          s.p(4, 11, '#ff8fb8'); s.p(12, 11, '#ff8fb8');
        } else {
          s.r(6, 11, 4, 1, pal.dark);
        }
        reg(`player_${facing}${f}`, s);
      }
    }
  }

  // ---------- tools ----------
  const PICKS = { basic: ['#a9abbd', '#7f8296'], iron: ['#d9dce6', '#9aa0b3'], gold: ['#ffd23f', '#d1931a'], crystal: ['#8fe6fb', '#3aa8cf'], void: ['#b884ff', '#4a2a8a'], cosmic: ['#fff4b8', '#2fbf62'] };
  function picks() {
    for (const [k, [hi, lo]] of Object.entries(PICKS)) {
      const s = mk(14, 14);
      s.line(3, 12, 10, 3, C.wood[1]); s.line(2, 11, 9, 2, C.wood[0]);
      s.poly([[4, 2], [9, 0], [13, 4], [12, 7], [9, 3]], lo);
      s.poly([[4, 2], [9, 0], [12, 4], [9, 2]], hi);
      reg('pick_' + k, s);
    }
  }

  // ---------- structures (32 wide, footprint 2x2 tiles) ----------
  function structures() {
    let s = mk(34, 38); // furnace
    s.ell(17, 22, 15, 14, '#7f8296'); s.ell(16.5, 21, 14, 13, '#a9abbd');
    for (let y = 12; y < 34; y += 5) for (let x = 5 + (y % 2) * 4; x < 30; x += 8) s.r(x, y, 5, 1, '#8d90a4');
    s.ell(12, 13, 4, 2.5, '#d4d6e2');
    s.poly([[11, 34], [11, 24], [17, 19], [23, 24], [23, 34]], '#2a1d33');
    s.r(13, 29, 8, 4, '#ff7a2e'); s.r(14, 27, 6, 2, '#ffb347'); s.r(16, 26, 2, 1, '#ffe27a');
    s.r(24, 4, 5, 9, '#7f8296'); s.r(24, 4, 3, 9, '#a9abbd'); s.r(23, 3, 7, 2, '#5f6276');
    reg('furnace', s);

    s = mk(34, 40); // forge (mint)
    s.r(3, 14, 28, 22, '#9c3f2d'); s.r(3, 14, 28, 3, '#c4553c');
    for (let y = 18; y < 36; y += 4) { s.r(3, y, 28, 1, '#7a2e20'); for (let x = 3 + (y % 8 ? 0 : 5); x < 31; x += 10) s.r(x, y - 3, 1, 3, '#7a2e20'); }
    s.r(23, 2, 6, 13, '#7a2e20'); s.r(23, 2, 4, 13, '#9c3f2d'); s.r(22, 1, 8, 2, '#5a2016');
    s.r(8, 24, 12, 10, '#2a1d33'); s.r(9, 28, 10, 5, '#ff7a2e'); s.r(10, 27, 8, 2, '#ffb347');
    s.disc(13, 19, 3.2, '#c98a12'); s.disc(12.6, 18.6, 2.5, '#ffd23f'); s.p(12, 17, '#fff29a');
    reg('forge', s);

    s = mk(34, 34); // sewing station
    s.r(3, 14, 28, 6, C.wood[1]); s.r(3, 13, 28, 4, C.wood[0]); s.r(3, 13, 28, 1, C.wood[2]);
    s.r(5, 20, 3, 12, C.wood[1]); s.r(26, 20, 3, 12, C.wood[1]);
    s.r(5, 9, 11, 5, '#e8e0f0'); s.r(5, 9, 11, 1, '#ffffff'); s.r(5, 11, 11, 1, '#ff7ab8');
    s.r(19, 4, 7, 2, C.wood[2]); s.r(19, 12, 7, 2, C.wood[2]); s.r(20, 6, 5, 6, '#ff7ab8'); s.r(20, 6, 2, 6, '#ffb3d6');
    s.line(28, 3, 29, 12, '#d4d6e2');
    reg('sewing', s);

    s = mk(34, 32); // anvil on stump
    s.ell(17, 25, 11, 5, C.wood[1]); s.r(6, 17, 22, 8, C.wood[0]); s.ell(17, 17, 11, 4, '#e0b07a'); s.ell(17, 17, 7, 2.4, C.wood[2]);
    s.poly([[6, 8], [28, 8], [28, 11], [23, 12], [22, 15], [12, 15], [11, 12], [4, 10]], '#4a4d5e');
    s.poly([[6, 8], [28, 8], [28, 9], [6, 9]], '#8d90a4');
    reg('anvil', s);
  }

  // ---------- item icons (12x12) ----------
  function items() {
    const I = (name, fn) => { const s = mk(14, 14, 0); fn(s); reg('i_' + name, s); };
    I('wood', s => { s.r(3, 5, 9, 5, C.wood[0]); s.r(3, 9, 9, 1, C.wood[1]); s.r(4, 5, 8, 1, C.wood[2]); s.disc(3.5, 7.5, 2.6, '#e0b07a'); s.p(3, 7, C.wood[1]); });
    const stoneLike = (s, pal, sp) => { s.ell(7, 7.5, 5.5, 4.5, pal[1]); s.ell(6.5, 6.8, 4.6, 3.6, pal[0]); s.p(5, 5, pal[2]); s.p(4, 6, pal[2]); if (sp) for (const [x, y] of [[5, 8], [8, 6], [9, 9]]) s.p(x, y, sp); };
    I('stone', s => stoneLike(s, C.stone));
    I('coal', s => stoneLike(s, ['#3b3b46', '#26262e', '#6a6a7a']));
    I('ironOre', s => { stoneLike(s, C.stone, '#ffffff'); for (const [x, y] of [[6, 8], [9, 7], [10, 10]]) s.p(x, y, '#e6e9f2'); s.p(5, 9, '#5e6074'); s.p(8, 7, '#5e6074'); });
    I('goldOre', s => stoneLike(s, C.stone, '#f5b82e'));
    I('sand', s => { s.ell(7, 9, 5.5, 3.2, '#d1a756'); s.ell(7, 8.4, 4.5, 2.6, '#f3d68e'); s.p(6, 7, '#fbe7b0'); });
    const bar = (s, a, b, c) => { s.poly([[2, 11], [4, 5], [10, 5], [12, 11]], b); s.poly([[4, 5], [10, 5], [9, 7], [5, 7]], a); s.r(2, 10, 10, 1, c); };
    I('ironBar', s => bar(s, '#eef0f6', '#aeb3c2', '#7d8394'));
    I('goldBar', s => bar(s, '#fff08a', '#f5b82e', '#c98a12'));
    I('brick', s => { s.r(2, 4, 10, 7, '#c4553c'); s.r(2, 4, 10, 1, '#e07a5e'); s.r(2, 7, 10, 1, '#8c3524'); s.r(6, 4, 1, 3, '#8c3524'); s.r(9, 8, 1, 3, '#8c3524'); s.r(4, 8, 1, 3, '#8c3524'); });
    I('glass', s => { s.r(3, 2, 8, 10, '#9fe2f5'); s.r(4, 3, 6, 8, '#c8f1fb'); s.line(5, 9, 8, 4, '#ffffff'); });
    I('berries', s => { s.disc(5, 8, 2.4, '#e8455a'); s.disc(9, 8, 2.4, '#d63a4e'); s.disc(7, 5, 2.4, '#f0566a'); s.p(6, 4, '#ffb3bd'); s.r(7, 1, 3, 2, '#46b24a'); });
    I('bakedBerries', s => { s.ell(7, 8, 5.5, 3.5, '#b8783e'); s.ell(7, 7.5, 4.6, 2.8, '#e0a865'); s.ell(7, 7.2, 3, 1.7, '#d63a4e'); s.p(5, 7, '#ff9aa6'); });
    I('cactusFruit', s => { s.ell(7, 7.5, 4, 4.8, '#c7336a'); s.ell(6.6, 7, 3.2, 4, '#e2457f'); s.r(6, 2, 2, 1, '#47b862'); s.p(5, 6, '#ffc2d6'); s.p(8, 9, '#ffd23f'); s.p(6, 10, '#ffd23f'); });
    I('flower', s => { s.r(6, 7, 2, 6, '#3c9a3e'); for (const [x, y] of [[7, 2], [4, 5], [10, 5], [7, 7]]) s.disc(x, y, 2, '#ff7ab8'); s.disc(7, 5, 1.6, '#ffef7a'); });
    I('cotton', s => { for (const [x, y] of [[7, 5], [4, 8], [10, 8]]) { s.disc(x, y, 2.8, '#e8e3f0'); s.disc(x - .4, y - .5, 1.9, '#ffffff'); } });
    I('thread', s => { s.r(3, 2, 8, 2, C.wood[2]); s.r(3, 10, 8, 2, C.wood[2]); s.r(4, 4, 6, 6, '#ff7ab8'); s.r(4, 4, 2, 6, '#ffb3d6'); s.r(4, 6, 6, 1, '#d1508f'); });
    I('cloth', s => { s.poly([[2, 4], [11, 3], [12, 10], [3, 11]], '#d9d0ea'); s.poly([[2, 4], [11, 3], [11, 5], [2, 6]], '#ffffff'); s.line(3, 8, 11, 7, '#ff7ab8'); });
    I('crystal', s => { s.poly([[7, 1], [10, 6], [7, 13], [4, 6]], '#4cc9e8'); s.poly([[7, 1], [7, 13], [4, 6]], '#8fe6fb'); s.p(6, 4, '#ffffff'); });
    I('coin', s => { s.disc(7, 7, 5, '#c98a12'); s.disc(6.6, 6.6, 4.2, '#ffd23f'); s.r(6, 4, 1, 5, '#c98a12'); s.p(5, 4, '#fff29a'); });
    // UI / skill icons
    I('star', s => { s.poly([[7, 1], [9, 5], [13, 5], [10, 8], [11, 12], [7, 10], [3, 12], [4, 8], [1, 5], [5, 5]], '#ffd23f'); s.p(6, 4, '#fff29a'); });
    I('clover', s => { for (const [x, y] of [[5, 5], [9, 5], [5, 9], [9, 9]]) s.disc(x, y, 2.5, '#46b24a'); s.disc(7, 7, 1.5, '#7bdc69'); s.line(8, 9, 11, 12, '#2f8a3a'); });
    I('magnet', s => { s.r(2, 3, 3, 8, '#e8455a'); s.r(9, 3, 3, 8, '#e8455a'); s.r(2, 9, 10, 3, '#e8455a'); s.r(2, 3, 3, 2, '#eef0f6'); s.r(9, 3, 3, 2, '#eef0f6'); });
    I('bolt', s => { s.poly([[8, 1], [3, 8], [7, 8], [5, 13], [11, 5], [7, 5]], '#ffd23f'); });
    I('boot', s => { s.r(4, 2, 4, 7, '#8a5a3c'); s.r(4, 8, 8, 4, '#8a5a3c'); s.r(4, 11, 8, 1, '#5c3520'); s.r(5, 2, 2, 6, '#b07a52'); });
    I('bag', s => { s.ell(7, 8.5, 5, 4, '#8a5a3c'); s.ell(6.6, 8, 4, 3.2, '#b07a52'); s.r(5, 2, 4, 3, '#8a5a3c'); s.r(6, 3, 2, 1, '#2a1d33'); s.r(6, 8, 2, 2, '#ffd23f'); });
    const HEART = ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...'];
    const heart = (name, fill, half) => {
      const c = mk(14, 14);
      HEART.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '#') return; const left = x < 4; let col = half && !left ? '#3a2a4e' : fill; c.r(3 + x, 3 + y, 1, 1, col); }));
      HEART.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '#') return; const left = x < 4; if (half && !left) return; if (fill !== '#3a2a4e' && (y === 6 || x === 7 || (y >= 4 && x >= 5))) c.p(3 + x, 3 + y, '#b8263e'); }));
      if (fill !== '#3a2a4e') { c.p(4, 4, '#ffffff'); c.p(5, 4, '#ffc2ca'); c.p(4, 5, '#ffc2ca'); }
      reg('i_' + name, c);
    };
    heart('heart', '#ee3f58'); heart('heartHalf', '#ee3f58', 1); heart('heartEmpty', '#3a2a4e');
    I('lock', s => { s.r(3, 6, 8, 6, '#f5b82e'); s.r(4, 2, 1, 4, '#aeb3c2'); s.r(9, 2, 1, 4, '#aeb3c2'); s.r(4, 2, 6, 1, '#aeb3c2'); s.r(6, 8, 2, 2, '#2a1d33'); });
    I('furnace', s => { s.ell(7, 8, 5.5, 5, '#7f8296'); s.ell(6.6, 7.5, 4.8, 4.4, '#a9abbd'); s.r(5, 8, 4, 4, '#2a1d33'); s.r(6, 10, 2, 2, '#ff7a2e'); });
    for (const k of Object.keys(PICKS)) { const s = mk(14, 14); s.x.drawImage(spr['pick_' + k], 0, 0); spr['i_pick_' + k] = s.c; }
  }

  // ---------- round 2: farming, trade, light and decor structures ----------
  function structures2() {
    let s = mk(18, 14); // campfire base (flames are drawn live)
    for (const [x, y] of [[3, 9], [6, 11], [10, 11], [14, 9], [9, 7]]) { s.ell(x, y, 2.2, 1.8, '#7f8296'); s.p(x - 1, y - 1, '#d4d6e2'); }
    s.line(4, 10, 14, 6, C.wood[1]); s.line(4, 6, 14, 10, C.wood[0]); s.line(4, 7, 13, 11, C.wood[1]);
    reg('campfire', s);
    for (let f = 0; f < 3; f++) { // flame frames
      const fl = mk(12, 14), w = [0, 1, -1][f];
      fl.poly([[6 + w, 0], [11, 9], [9, 13], [3, 13], [1, 9]], '#ff7a2e'); fl.poly([[6 - w, 4], [9, 10], [8, 13], [4, 13], [3, 10]], '#ffb347'); fl.poly([[6, 8], [7.5, 11], [7, 13], [5, 13], [4.5, 11]], '#fff08a');
      spr['flame' + f] = fl.c;
      const sm = mk(6, 8), v = [0, 1, -1][f]; sm.poly([[3 + v, 0], [6, 5], [5, 8], [1, 8], [0, 5]], '#ff9a3e'); sm.poly([[3, 3], [4.5, 6], [4, 8], [2, 8], [1.5, 6]], '#fff08a'); spr['flameS' + f] = sm.c;
    }

    s = mk(34, 50); // windmill tower (blades drawn live)
    s.poly([[8, 49], [11, 14], [23, 14], [26, 49]], '#c9b08a'); s.poly([[8, 49], [11, 14], [15, 14], [13, 49]], '#e0cba6');
    for (let y = 20; y < 48; y += 6) s.r(10, y, 15, 1, '#a88f6a');
    s.poly([[9, 15], [17, 6], [25, 15]], '#9c3f2d'); s.poly([[9, 15], [17, 6], [17, 15]], '#c4553c');
    s.r(14, 39, 6, 10, '#5c3520'); s.r(15, 40, 4, 9, '#7a4a28'); s.r(15, 25, 4, 4, '#2a1d33'); s.r(16, 26, 2, 2, '#ffd23f');
    reg('windmill', s);
    for (let f = 0; f < 2; f++) {
      const b = mk(34, 34), a0 = f ? Math.PI / 4 : 0;
      for (let i = 0; i < 4; i++) {
        const a = a0 + i * Math.PI / 2, cx = 17, cy = 17, ex = cx + Math.cos(a) * 15, ey = cy + Math.sin(a) * 15;
        const px = -Math.sin(a) * 3, py = Math.cos(a) * 3;
        b.poly([[cx + Math.cos(a) * 4, cy + Math.sin(a) * 4], [ex, ey], [ex + px, ey + py], [cx + Math.cos(a) * 4 + px, cy + Math.sin(a) * 4 + py]], '#f0e6d2');
        b.line(Math.round(cx), Math.round(cy), Math.round(ex), Math.round(ey), C.wood[1]);
      }
      b.disc(17, 17, 2.4, C.wood[1]);
      reg('blades' + f, b);
    }

    s = mk(16, 16, 0); s.r(0, 0, 16, 16, '#8a5a3c'); for (let y = 2; y < 16; y += 4) s.r(1, y, 14, 1, '#6b4129'); s.r(0, 0, 16, 1, '#a87452'); spr.soil = s.c;
    s = mk(16, 16, 0); s.r(0, 0, 16, 16, '#5c3a26'); for (let y = 2; y < 16; y += 4) s.r(1, y, 14, 1, '#462a1a'); s.r(0, 0, 16, 1, '#7a4e34'); s.p(4, 5, '#8fc7e8'); s.p(11, 10, '#8fc7e8'); spr.soilWet = s.c;
    const crop = (name, stage, fn) => { const c = mk(16, 20); fn(c); reg(`crop_${name}_${stage}`, c); };
    for (let st = 0; st < 4; st++) {
      crop('wheat', st, c => {
        const h = [3, 6, 10, 13][st], col = st === 3 ? '#e8c04a' : '#7bc85a';
        for (const x of [4, 8, 12]) { c.r(x, 19 - h, 1, h, col === '#e8c04a' ? '#b8913a' : '#4f9a3c'); if (st >= 2) c.ell(x + .5, 19 - h + 1, 1.4, 2.4, col); }
        if (st < 2) for (const x of [4, 8, 12]) c.p(x + 1, 19 - h, '#9be07a');
      });
      crop('cotton', st, c => {
        c.r(7, 19 - [3, 6, 9, 10][st], 2, [3, 6, 9, 10][st], '#6f8f3a');
        if (st >= 1) { c.line(8, 15, 4, 12, '#6f8f3a'); c.line(8, 14, 12, 11, '#6f8f3a'); }
        if (st === 2) for (const [x, y] of [[4, 11], [12, 10], [8, 9]]) c.disc(x, y, 1.4, '#9be07a');
        if (st === 3) for (const [x, y] of [[4, 11], [12, 10], [8, 8]]) { c.disc(x, y, 2.4, '#e8e3f0'); c.disc(x - .4, y - .5, 1.6, '#ffffff'); }
      });
      crop('pumpkin', st, c => {
        c.line(2, 17, 14, 16, '#4f9a3c');
        if (st >= 1) { c.ell(5, 14, 2.4, 1.6, '#5fb84a'); c.ell(12, 14, 2.2, 1.4, '#5fb84a'); }
        if (st === 2) c.disc(8, 15, 2.4, '#9fd15a');
        if (st === 3) { c.ell(8.5, 14, 5.5, 4.2, '#d9731e'); c.ell(8, 13.4, 4.6, 3.4, '#f59a3a'); c.r(8, 10, 1, 7, '#d9731e'); c.r(8, 8, 2, 2, '#4f9a3c'); c.p(6, 12, '#ffc07a'); }
      });
    }

    s = mk(16, 16); // sprinkler: a short brass pipe, a spinning head and two arcs of water
    s.ell(8, 15, 5, 1.4, '#3f8a3a'); s.r(7, 9, 2, 6, '#c99a1a'); s.r(7, 9, 1, 6, '#ffd23f'); s.r(5, 13, 6, 2, '#8a6410');
    s.r(4, 7, 8, 2, '#c99a1a'); s.r(4, 7, 8, 1, '#fff08a'); s.r(7, 5, 2, 2, '#8a6410');
    for (const [x, y] of [[3, 6], [2, 4], [1, 3], [13, 6], [14, 4], [15, 3], [6, 3], [10, 3], [8, 1]]) s.p(x, y, '#4cc9e8'); s.p(2, 4, '#c8f0ff'); s.p(14, 4, '#c8f0ff');
    reg('sprinkler', s);
    s = mk(20, 28); // scarecrow
    s.r(9, 10, 2, 17, C.wood[1]); s.r(2, 12, 16, 2, C.wood[0]);
    s.poly([[5, 14], [15, 14], [14, 22], [6, 22]], '#7a52e6'); s.r(6, 17, 8, 1, '#5b34c4');
    s.disc(10, 8, 4, '#e8c04a'); s.p(8, 8, '#14101a'); s.p(11, 8, '#14101a'); s.r(8, 10, 4, 1, '#14101a');
    s.poly([[4, 6], [16, 6], [13, 3], [10, 0], [7, 3]], '#8a5a3c'); s.r(3, 5, 14, 2, '#6b4129');
    s.p(3, 14, '#e8c04a'); s.p(17, 14, '#e8c04a'); s.p(2, 13, '#e8c04a'); s.p(18, 13, '#e8c04a');
    reg('scarecrow', s);
    s = mk(34, 38); // market stall
    s.r(3, 18, 28, 17, C.wood[1]); s.r(3, 18, 28, 3, C.wood[2]); s.r(4, 22, 26, 1, C.wood[0]);
    s.r(4, 8, 2, 12, C.wood[0]); s.r(28, 8, 2, 12, C.wood[0]);
    for (let i = 0; i < 7; i++) s.poly([[1 + i * 4.6, 3], [5.6 + i * 4.6, 3], [5.6 + i * 4.6, 11], [1 + i * 4.6, 11]], i % 2 ? '#ffffff' : '#7a52e6');
    for (let i = 0; i < 7; i++) s.disc(3.3 + i * 4.6, 11, 2.3, i % 2 ? '#ffffff' : '#7a52e6');
    s.r(1, 2, 32, 1, '#5b34c4');
    s.disc(9, 17, 2.4, '#e8455a'); s.disc(13, 17, 2.4, '#ffd23f'); s.disc(21, 17, 2.4, '#f59a3a'); s.disc(25, 17, 2.4, '#7bdc69');
    s.disc(17, 27, 3.4, '#c98a12'); s.disc(16.6, 26.6, 2.6, '#ffd23f');
    reg('market', s);
    s = mk(8, 22); s.r(3, 7, 2, 14, C.wood[1]); s.r(3, 7, 1, 14, C.wood[0]); s.r(2, 5, 4, 3, '#5c3520'); reg('torch', s);
    s = mk(14, 28); // lantern post
    s.r(6, 10, 2, 17, '#4a4d5e'); s.r(6, 10, 1, 17, '#7f8296'); s.ell(7, 27, 4, 1.4, '#4a4d5e');
    s.r(3, 2, 8, 9, '#4a4d5e'); s.r(4, 4, 6, 6, '#ffe9a8'); s.r(4, 4, 2, 6, '#fff7d6'); s.r(2, 1, 10, 2, '#2f3140'); s.r(6, 0, 2, 1, '#2f3140');
    reg('lantern', s);
    s = mk(14, 18); // flower pot
    s.poly([[2, 10], [12, 10], [10, 17], [4, 17]], '#c4553c'); s.r(2, 10, 10, 2, '#e07a5e');
    for (const [x, y, c] of [[4, 5, '#ff7ab8'], [7, 3, '#ffd23f'], [10, 5, '#9b7bff']]) { s.line(x, y + 2, 7, 10, '#3c9a3e'); s.disc(x, y, 1.8, c); s.p(x, y, '#fff29a'); }
    reg('flowerpot', s);
    s = mk(32, 18); // bench
    s.r(2, 5, 28, 3, C.wood[0]); s.r(2, 5, 28, 1, C.wood[2]); s.r(2, 10, 28, 3, C.wood[0]); s.r(2, 10, 28, 1, C.wood[2]);
    for (const x of [4, 26]) s.r(x, 8, 2, 9, '#4a4d5e');
    reg('bench', s);
    s = mk(18, 32); // twechon banner
    s.r(2, 2, 2, 29, C.wood[1]); s.disc(3, 2, 1.6, '#ffd23f');
    s.poly([[4, 4], [17, 4], [17, 20], [10.5, 16], [4, 20]], '#5b34c4'); s.poly([[4, 4], [17, 4], [17, 6], [4, 6]], '#7a52e6');
    s.poly([[10.5, 7], [12, 10], [15, 10.4], [12.8, 12.4], [13.4, 15.4], [10.5, 14], [7.6, 15.4], [8.2, 12.4], [6, 10.4], [9, 10]], '#ffd23f');
    reg('banner', s);
  }

  function items2() {
    const I = (name, fn) => { const s = mk(14, 14, 0); fn(s); reg('i_' + name, s); };
    I('wheat', s => { for (const x of [4, 7, 10]) { s.line(x, 12, 7, 6, '#b8913a'); s.ell(x, 4, 1.4, 2.8, '#e8c04a'); } s.r(5, 9, 4, 2, '#c98a12'); });
    I('flour', s => { s.ell(7, 8, 5, 5, '#d8cfc0'); s.ell(6.6, 7.6, 4.2, 4.2, '#f4ede0'); s.r(5, 2, 4, 2, '#d8cfc0'); s.r(5, 7, 4, 1, '#c4553c'); });
    I('bread', s => { s.ell(7, 8, 6, 4, '#a8642e'); s.ell(6.6, 7.4, 5.2, 3.2, '#d99a52'); for (const x of [4, 7, 10]) s.line(x, 6, x + 1, 9, '#a8642e'); });
    I('pumpkin', s => { s.ell(7, 8, 6, 4.6, '#d9731e'); s.ell(6.6, 7.6, 5, 3.8, '#f59a3a'); s.r(7, 4, 1, 8, '#d9731e'); s.r(6, 1, 2, 3, '#4f9a3c'); s.p(4, 6, '#ffc07a'); });
    I('pumpkinSoup', s => { s.ell(7, 9, 6, 3.4, '#8a5a3c'); s.ell(7, 8, 5.4, 2.4, '#f59a3a'); s.p(5, 7, '#ffc07a'); s.r(5, 2, 1, 3, '#ffffff99'); s.r(8, 1, 1, 3, '#ffffff99'); });
    const seed = (n, c) => I(n, s => { s.poly([[3, 4], [11, 4], [12, 12], [2, 12]], '#c4a77a'); s.r(3, 4, 8, 2, '#e0cba6'); s.r(4, 2, 6, 2, '#a88f6a'); s.disc(7, 9, 2, c); });
    seed('seedWheat', '#e8c04a'); seed('seedCotton', '#ffffff'); seed('seedPumpkin', '#f59a3a');
    // HUD / menu icons
    I('hammer', s => { s.line(3, 12, 9, 6, C.wood[1]); s.line(2, 11, 8, 5, C.wood[0]); s.poly([[6, 2], [11, 1], [13, 5], [10, 8]], '#7f8296'); s.poly([[6, 2], [11, 1], [12, 3], [8, 4]], '#d4d6e2'); });
    I('scroll', s => { s.r(3, 2, 8, 10, '#f0e2c0'); s.r(2, 1, 10, 2, '#c9b08a'); s.r(2, 11, 10, 2, '#c9b08a'); for (const y of [4, 6, 8]) s.r(4, y, 6, 1, '#a88f6a'); });
    I('hanger', s => { s.line(7, 1, 8, 2, '#aeb3c2'); s.p(7, 3, '#aeb3c2'); s.poly([[7, 4], [13, 9], [1, 9]], '#5b34c4'); s.r(1, 9, 13, 3, '#7a52e6'); s.r(5, 9, 4, 3, '#ffd23f'); });
    I('map', s => { s.poly([[1, 3], [5, 1], [9, 3], [13, 1], [13, 11], [9, 13], [5, 11], [1, 13]], '#f0e2c0'); s.line(5, 1, 5, 11, '#c9b08a'); s.line(9, 3, 9, 13, '#c9b08a'); s.disc(7, 7, 1.6, '#e8455a'); s.ell(3, 5, 1.4, 1, '#7bdc69'); });
    I('apple', s => { s.disc(5, 8, 3.6, '#e8455a'); s.disc(9, 8, 3.6, '#e8455a'); s.disc(7, 10, 3.6, '#d63a4e'); s.p(4, 6, '#ff9aa6'); s.r(7, 2, 1, 3, '#7a4a28'); s.ell(9.5, 3, 2, 1, '#46b24a'); });
    I('speaker', s => { s.r(2, 5, 3, 4, '#d4d6e2'); s.poly([[5, 5], [9, 1], [9, 13], [5, 9]], '#d4d6e2'); s.line(11, 4, 11, 10, '#d4d6e2'); s.p(12, 6, '#d4d6e2'); s.p(12, 8, '#d4d6e2'); });
    I('mute', s => { s.r(2, 5, 3, 4, '#8f80a8'); s.poly([[5, 5], [9, 1], [9, 13], [5, 9]], '#8f80a8'); s.line(10, 5, 13, 9, '#e8455a'); s.line(13, 5, 10, 9, '#e8455a'); });
    I('sun', s => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s.r(Math.round(7 + Math.cos(a) * 5.6), Math.round(7 + Math.sin(a) * 5.6), 1, 1, '#ffd23f'); } s.disc(7, 7, 3.6, '#ffb347'); s.disc(6.6, 6.6, 2.8, '#ffd23f'); });
    I('moon', s => { s.disc(7, 7, 5, '#e3d8f5'); s.disc(9.5, 5.4, 4, 'rgba(0,0,0,0)'); s.x.globalCompositeOperation = 'destination-out'; s.disc(9.6, 5.2, 4, '#000'); s.x.globalCompositeOperation = 'source-over'; s.p(4, 8, '#b9a9d4'); });
    I('rain', s => { s.ell(7, 5, 5.4, 3, '#aeb3c2'); s.ell(6.4, 4.4, 4.4, 2.2, '#d4d6e2'); for (const x of [4, 7, 10]) s.line(x, 9, x - 1, 12, '#4fb0ea'); });
    I('cloud', s => { s.ell(7, 8, 5.6, 3.4, '#aeb3c2'); s.ell(6.4, 7.2, 4.6, 2.6, '#eef0f6'); s.disc(5, 6, 2.4, '#eef0f6'); });
    I('snow', s => { s.ell(7, 5, 5.4, 3, '#aeb3c2'); s.ell(6.4, 4.4, 4.4, 2.2, '#eef0f6'); for (const [x, y] of [[4, 10], [8, 11], [11, 9]]) { s.p(x, y, '#ffffff'); s.p(x - 1, y, '#d6e4f5'); s.p(x + 1, y, '#d6e4f5'); } });
    I('quest', s => { s.r(5, 1, 4, 8, '#ffd23f'); s.r(5, 11, 4, 2, '#ffd23f'); s.r(5, 1, 1, 8, '#fff08a'); });
    I('gear', s => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s.r(Math.round(7 + Math.cos(a) * 5) - 1, Math.round(7 + Math.sin(a) * 5) - 1, 2, 2, '#aeb3c2'); } s.disc(7, 7, 4.2, '#aeb3c2'); s.disc(6.6, 6.6, 3.4, '#d4d6e2'); s.disc(7, 7, 1.6, '#35244f'); });
    I('note', s => { s.r(9, 1, 2, 9, '#ffd23f'); s.r(10, 1, 3, 2, '#ffd23f'); s.ell(7, 10.5, 3, 2.2, '#ffd23f'); s.p(6, 10, '#fff08a'); });
    I('check', s => { s.line(2, 7, 5, 10, '#7bdc69'); s.line(5, 10, 11, 3, '#7bdc69'); s.line(2, 8, 5, 11, '#4f9a3c'); s.line(5, 11, 11, 4, '#4f9a3c'); });
  }

  // ---------- 9-slice pixel frames for the interface (scaled 3x with image-rendering:pixelated) ----------
  function frames() {
    const F = (name, fill, hi, lo, opt = {}) => {
      const s = mk(9, 9), o = opt.edge || '#120b18';
      s.r(1, 0, 7, 1, o); s.r(1, 8, 7, 1, o); s.r(0, 1, 1, 7, o); s.r(8, 1, 1, 7, o);
      s.r(1, 1, 7, 7, fill);
      s.r(1, 1, 7, 1, hi); s.r(1, 1, 1, 7, hi);
      s.r(1, 7, 7, 1, lo); s.r(7, 1, 1, 7, lo);
      if (opt.lo2) s.r(1, 6, 7, 1, lo);
      urls['f_' + name] = s.c.toDataURL();
    };
    F('panel', 'rgba(46,31,70,.9)', 'rgba(94,69,136,.95)', 'rgba(26,17,42,.95)');
    F('card', 'rgba(36,24,56,.82)', 'rgba(61,43,92,.88)', 'rgba(22,14,36,.88)');
    F('inset', 'rgba(22,14,36,.8)', 'rgba(14,9,24,.85)', 'rgba(58,42,85,.85)');
    F('solid', '#2a1c40', '#4e3a72', '#1a1128');
    F('btn', '#ffd23f', '#fff08a', '#c98a12', { lo2: 1 });
    F('btn2', '#5a3f86', '#7d5fb0', '#3a2758', { lo2: 1 });
    F('btnOff', '#3f3352', '#4d4063', '#2c2340', { lo2: 1 });
    F('tabOn', '#35244f', '#5e4588', '#35244f');
    F('bar', '#1a1128', '#120b18', '#2c1f40');
    F('gold', '#5b3f12', '#8a6420', '#3a280a');
  }

  // ---------- round 3: later-game ores, materials, wonders and artifacts ----------
  function round3() {
    const blob = (name, pal, specks, w = 18, h = 15) => {
      const b = mk(w, h);
      b.ell(9, 9, 7.5, 5.6, pal[1]); b.ell(8.5, 8, 6.6, 4.8, pal[0]); b.ell(6.5, 6.2, 2.6, 1.6, pal[2]);
      b.p(11, 10, pal[1]); b.p(12, 9, pal[1]); b.p(5, 10, pal[1]);
      if (specks) for (const [x, y] of [[5, 8], [10, 6], [12, 10], [8, 11], [13, 7]]) { b.r(x, y, 2, 2, specks[0]); b.p(x, y, specks[1]); }
      return b;
    };
    reg('copper', blob('copper', C.stone, ['#d9733a', '#ffae72']));
    reg('silver', blob('silver', ['#8f93a8', '#6a6e82', '#c3c7d6'], ['#eef3ff', '#ffffff']));
    let s = blob('obsidian', ['#3a2a4e', '#221833', '#6a5a8a']); s.line(6, 6, 9, 9, '#8a7ab0'); s.p(11, 7, '#8a7ab0'); reg('obsidian', s);
    s = blob('voidRock', ['#2a2236', '#17121f', '#4a3a60'], ['#b884ff', '#e7d4ff']); reg('voidRock', s);
    s = blob('geode', C.stone); // amethyst crystals poking out
    s.poly([[6, 2], [8, 7], [4, 7]], '#9b5cf0'); s.poly([[10, 0], [13, 7], [8, 7]], '#b884ff'); s.poly([[10, 0], [10, 7], [8, 7]], '#dcc2ff'); s.poly([[13, 3], [15, 8], [12, 8]], '#9b5cf0');
    reg('geode', s);
    s = mk(18, 13); s.ell(9, 8, 7.5, 4.6, '#8a5a3c'); s.ell(8.5, 7.2, 6.4, 3.6, '#b07a52'); s.ell(6.5, 5.8, 2.4, 1.2, '#d09a6e'); s.p(11, 8, '#8a5a3c'); s.p(5, 9, '#8a5a3c'); reg('clayMound', s);
    s = mk(14, 14); s.r(6, 7, 3, 6, '#efe6d8'); s.r(6, 7, 1, 6, '#ffffff'); s.ell(7, 6, 6, 3.6, '#c22f45'); s.ell(6.6, 5.4, 5, 2.6, '#e8455a'); for (const [x, y] of [[4, 5], [8, 4], [10, 6]]) s.p(x, y, '#ffffff'); reg('mushroom', s);
    // structures
    s = mk(12, 26); s.r(5, 9, 2, 16, '#4a4d5e'); s.r(5, 9, 1, 16, '#7f8296'); s.ell(6, 25, 4, 1.4, '#4a4d5e');
    s.poly([[6, 0], [10, 6], [6, 10], [2, 6]], '#9b5cf0'); s.poly([[6, 0], [6, 10], [2, 6]], '#dcc2ff'); reg('amethystLamp', s);
    s = mk(34, 34); // kiln: clay dome
    s.ell(17, 21, 15, 12, '#8a5a3c'); s.ell(16.5, 20, 14, 11, '#b07a52'); s.ell(11, 13, 4, 2, '#d09a6e');
    for (let y = 14; y < 31; y += 5) s.r(4, y, 26, 1, '#9a6a48');
    s.poly([[12, 32], [12, 24], [17, 20], [22, 24], [22, 32]], '#2a1d33'); s.r(14, 27, 6, 4, '#ff7a2e'); s.r(15, 26, 4, 1, '#ffb347');
    s.r(25, 3, 5, 9, '#8a5a3c'); s.r(25, 3, 3, 9, '#b07a52'); reg('kiln', s);
    s = mk(34, 30); // quest board
    s.r(4, 10, 3, 19, C.wood[1]); s.r(27, 10, 3, 19, C.wood[1]);
    s.r(2, 4, 30, 18, C.wood[0]); s.r(2, 4, 30, 2, C.wood[2]); s.r(4, 7, 26, 13, '#d9b88a');
    for (const [x, y, c] of [[6, 9, '#f0e2c0'], [15, 8, '#fff7d6'], [23, 10, '#f0e2c0']]) { s.r(x, y, 7, 9, c); s.r(x + 3, y, 1, 1, '#e8455a'); for (let k = 3; k < 8; k += 2) s.r(x + 1, y + k, 5, 1, '#a88f6a'); }
    s.r(2, 1, 30, 3, '#9c3f2d'); s.r(2, 1, 30, 1, '#c4553c'); reg('board', s);
    s = mk(34, 40); // ancient shrine
    s.r(3, 30, 28, 8, '#4a4458'); s.r(3, 30, 28, 2, '#6a6478'); s.r(6, 24, 22, 7, '#5a5468'); s.r(6, 24, 22, 1, '#7a7488');
    s.r(8, 6, 4, 18, '#5a5468'); s.r(22, 6, 4, 18, '#5a5468'); s.r(8, 6, 1, 18, '#7a7488'); s.r(22, 6, 1, 18, '#7a7488');
    s.r(5, 2, 24, 5, '#4a4458'); s.r(5, 2, 24, 1, '#7a7488');
    s.poly([[17, 9], [21, 15], [17, 22], [13, 15]], '#9b5cf0'); s.poly([[17, 9], [17, 22], [13, 15]], '#dcc2ff'); s.p(16, 13, '#ffffff');
    reg('shrine', s);
    // items
    const I = (name, fn) => { const c = mk(14, 14, 0); fn(c); reg('i_' + name, c); };
    const st = (c, pal, sp) => { c.ell(7, 7.5, 5.5, 4.5, pal[1]); c.ell(6.5, 6.8, 4.6, 3.6, pal[0]); c.p(5, 5, pal[2]); c.p(4, 6, pal[2]); if (sp) for (const [x, y] of [[5, 8], [8, 6], [9, 9]]) c.p(x, y, sp); };
    const bar = (c, a, b, d) => { c.poly([[2, 11], [4, 5], [10, 5], [12, 11]], b); c.poly([[4, 5], [10, 5], [9, 7], [5, 7]], a); c.r(2, 10, 10, 1, d); };
    I('clay', c => { c.ell(7, 8, 5.5, 4, '#8a5a3c'); c.ell(6.6, 7.4, 4.6, 3.2, '#b07a52'); c.p(5, 6, '#d09a6e'); });
    I('pottery', c => { c.ell(7, 8.5, 5, 4.5, '#2f6ea6'); c.ell(6.6, 8, 4.2, 3.8, '#4f9ad6'); c.r(5, 2, 4, 3, '#2f6ea6'); c.r(4, 2, 6, 1, '#1f4e7a'); c.r(3, 8, 8, 1, '#ffd23f'); });
    I('mushroom', c => { c.r(6, 7, 3, 5, '#efe6d8'); c.ell(7, 6, 5.4, 3.4, '#c22f45'); c.ell(6.6, 5.4, 4.4, 2.4, '#e8455a'); c.p(5, 5, '#ffffff'); c.p(9, 4, '#ffffff'); });
    I('copperOre', c => st(c, C.stone, '#d9733a'));
    I('silverOre', c => st(c, ['#8f93a8', '#6a6e82', '#c3c7d6'], '#ffffff'));
    I('voidOre', c => st(c, ['#2a2236', '#17121f', '#4a3a60'], '#b884ff'));
    I('obsidian', c => { c.poly([[3, 11], [5, 3], [10, 2], [12, 9], [8, 12]], '#221833'); c.poly([[5, 3], [10, 2], [8, 7]], '#4a3a60'); c.p(7, 4, '#8a7ab0'); });
    I('amethyst', c => { c.poly([[7, 1], [11, 6], [7, 13], [3, 6]], '#9b5cf0'); c.poly([[7, 1], [7, 13], [3, 6]], '#dcc2ff'); c.p(6, 4, '#ffffff'); });
    I('copperBar', c => bar(c, '#ffc08a', '#d9733a', '#a04a20'));
    I('silverBar', c => bar(c, '#ffffff', '#c3c7d6', '#8f93a8'));
    I('voidBar', c => bar(c, '#dcc2ff', '#6a3ac0', '#2a1a50'));
    // artifacts
    I('a_boots', c => { c.r(4, 2, 4, 7, '#8a5cf6'); c.r(4, 8, 8, 4, '#8a5cf6'); c.r(4, 11, 8, 1, '#3a2366'); c.r(5, 2, 2, 6, '#b79bff'); c.poly([[1, 4], [4, 3], [4, 7]], '#ffffff'); c.poly([[0, 7], [4, 6], [4, 9]], '#eef0f6'); });
    I('a_coin', c => { c.disc(7, 7, 5, '#2f8a3a'); c.disc(6.6, 6.6, 4.2, '#46b24a'); for (const [x, y] of [[6, 5], [8, 5], [6, 7], [8, 7]]) c.p(x, y, '#9be07a'); c.p(7, 9, '#2f8a3a'); c.p(5, 4, '#c9f5b0'); });
    I('a_heart', c => { c.disc(4.5, 5, 3, '#4cc9e8'); c.disc(9.5, 5, 3, '#4cc9e8'); c.poly([[1.6, 6], [12.4, 6], [7, 12.5]], '#4cc9e8'); c.p(4, 4, '#ffffff'); c.p(5, 4, '#8fe6fb'); c.line(7, 4, 7, 9, '#2f8ccc'); });
    I('a_lamp', c => { c.r(3, 6, 8, 6, '#c98a12'); c.r(3, 6, 8, 1, '#ffd23f'); c.r(5, 3, 4, 3, '#7f8296'); c.r(6, 8, 2, 2, '#fff7d6'); c.p(11, 8, '#fff08a'); c.p(12, 7, '#fff08a'); });
    I('a_compass', c => { c.disc(7, 7, 5.4, '#4a2a8a'); c.disc(7, 7, 4.2, '#17121f'); c.poly([[7, 3], [8.4, 7], [7, 11], [5.6, 7]], '#b884ff'); c.poly([[7, 3], [8.4, 7], [5.6, 7]], '#ffffff'); });
    I('a_magnet', c => { c.r(2, 3, 3, 8, '#7f8296'); c.r(9, 3, 3, 8, '#7f8296'); c.r(2, 9, 10, 3, '#7f8296'); c.r(2, 3, 3, 2, '#4cc9e8'); c.r(9, 3, 3, 2, '#4cc9e8'); c.disc(7, 10, 1.6, '#b884ff'); });
    I('a_glove', c => { c.r(3, 5, 8, 7, '#c98a12'); c.r(3, 3, 2, 4, '#ffd23f'); c.r(5, 2, 2, 4, '#ffd23f'); c.r(7, 2, 2, 4, '#ffd23f'); c.r(9, 3, 2, 4, '#ffd23f'); c.r(3, 10, 8, 2, '#7f8296'); });
  }

  // ---------- round 5: new biomes, enemies, defences, automation, puzzles, gear ----------
  function round5() {
    let s;
    // gloom marsh
    s = mk(20, 26); s.r(9, 10, 3, 15, '#4a3a3a'); s.r(9, 10, 1, 15, '#6a5a5a');
    s.line(10, 12, 4, 6, '#4a3a3a'); s.line(4, 6, 3, 3, '#4a3a3a'); s.line(10, 9, 15, 4, '#4a3a3a'); s.line(15, 4, 17, 5, '#4a3a3a'); s.line(10, 14, 15, 11, '#4a3a3a'); s.p(6, 8, '#6a5a5a');
    reg('deadTree', s);
    s = mk(18, 18); s.ell(9, 12, 7.5, 5, '#2a2036'); s.ell(8.5, 11, 6.4, 4, '#3d3052');
    s.poly([[6, 4], [8, 11], [4, 11]], '#6a3ac0'); s.poly([[11, 1], [14, 11], [9, 11]], '#9b5cf0'); s.poly([[11, 1], [11, 11], [9, 11]], '#c9a2ff'); reg('shadeRock', s);
    s = mk(18, 12); s.ell(9, 8, 7, 3.4, '#c9bfa8'); s.ell(8.4, 7.4, 6, 2.6, '#efe6d2'); s.r(3, 5, 6, 1, '#d9cfb8'); s.disc(13, 5, 2, '#efe6d2'); s.p(12, 5, '#3a2d2a'); s.p(14, 5, '#3a2d2a'); reg('bonePile', s);
    s = mk(14, 14); s.r(6, 7, 2, 6, '#d6f5e6'); s.ell(7, 6, 5, 3.2, '#2fae86'); s.ell(6.6, 5.4, 4, 2.4, '#5fe0b0'); s.p(5, 5, '#d6fff0'); s.p(9, 5, '#d6fff0'); reg('glowcap', s);
    // volcano
    s = mk(18, 15); s.ell(9, 9, 7.5, 5.6, '#3a2d2e'); s.ell(8.5, 8, 6.6, 4.8, '#544244'); s.ell(6.5, 6.2, 2.6, 1.6, '#6e5a5c');
    s.line(5, 9, 9, 7, '#ff7a2e'); s.line(9, 7, 12, 10, '#ff7a2e'); s.p(9, 7, '#ffe27a'); reg('lavaRock', s);
    s = mk(14, 16); s.r(6, 8, 2, 7, '#5a3a2a'); for (const [x, y] of [[7, 3], [4, 6], [10, 6]]) { s.disc(x, y, 2.4, '#ff7a2e'); s.disc(x - .4, y - .5, 1.4, '#ffd23f'); } reg('emberBloom', s);
    // goos (two squash frames each)
    const goo = (name, a, b, c, eye = '#14101a') => {
      for (let f = 0; f < 2; f++) {
        const g = mk(18, 15), sq = f ? 1 : 0;
        g.ell(9, 10 + sq * .5, 7.5 + sq, 4.6 - sq * .6, b); g.ell(8.6, 9.4 + sq * .5, 6.6 + sq, 3.8 - sq * .6, a); g.ell(6, 7.6, 2.2, 1.2, c);
        g.r(10, 8 + sq, 2, 3, eye); g.r(13, 8 + sq, 2, 3, eye); g.p(10, 8 + sq, '#ffffff');
        reg(name + f, g);
      }
    };
    goo('goo', '#7bdc69', '#3f9a50', '#d6ffcf'); goo('magmaGoo', '#ff7a2e', '#b83a1a', '#ffe27a');
    for (let f = 0; f < 2; f++) { // the Goo King
      const g = mk(38, 32), sq = f ? 1.5 : 0;
      g.ell(19, 22 + sq, 17 + sq, 9 - sq, '#3f9a50'); g.ell(18.4, 21 + sq, 15.6 + sq, 7.8 - sq, '#7bdc69'); g.ell(12, 17, 4, 2, '#d6ffcf');
      g.r(20, 18 + sq, 3, 5, '#14101a'); g.r(27, 18 + sq, 3, 5, '#14101a'); g.p(20, 18 + sq, '#ffffff'); g.r(21, 26 + sq, 7, 1, '#14101a');
      g.poly([[11, 13 + sq], [11, 5 + sq], [15, 9 + sq], [19, 3 + sq], [23, 9 + sq], [27, 5 + sq], [27, 13 + sq]], '#ffd23f'); g.r(11, 11 + sq, 16, 2, '#e0a800'); g.p(19, 8 + sq, '#e8455a');
      reg('gooKing' + f, g);
    }
    // paths, automation, defence, altars, puzzles, chests
    s = mk(16, 16, 0); s.r(0, 2, 16, 12, '#a0673a'); for (let x = 0; x < 16; x += 4) { s.r(x, 2, 1, 12, '#7a4a28'); s.r(x + 1, 3, 2, 1, '#c4844d'); } s.r(0, 2, 16, 1, '#5c3520'); s.r(0, 13, 16, 1, '#5c3520'); spr.bridge = s.c;
    // auto-miners, each its own machine: a stone hammer post, an iron drill rig, a floating void crystal
    { const c = mk(16, 24); // Stone Miner: a stacked-stone post with a swinging stone hammer
      c.r(4, 16, 8, 7, '#6e6a7c'); c.r(4, 16, 8, 1, '#8a8698'); c.r(5, 19, 2, 1, '#5a5468'); c.r(9, 21, 2, 1, '#5a5468');
      c.r(6, 6, 4, 10, '#7a4a28'); c.r(6, 6, 1, 10, '#a0673a'); c.r(5, 9, 6, 1, '#5c3520');
      c.r(1, 1, 14, 6, '#7f8296'); c.r(1, 1, 14, 1, '#d4d6e2'); c.r(1, 6, 14, 1, '#5c5f70'); c.r(2, 3, 2, 2, '#a9abbd'); c.r(12, 3, 2, 2, '#5c5f70');
      c.ell(8, 23, 6, 1.4, '#4a4458'); reg('rodStone', c); }
    { const c = mk(18, 26); // Iron Miner: a tripod rig with a spiral drill bit and a little engine
      c.line(2, 25, 8, 6, '#5c5f70'); c.line(16, 25, 10, 6, '#5c5f70'); c.line(9, 25, 9, 8, '#7f8296');
      c.r(5, 3, 8, 6, '#aeb3c2'); c.r(5, 3, 8, 1, '#ffffff'); c.r(6, 5, 2, 2, '#e8455a'); c.r(10, 5, 2, 1, '#7bdc69');
      c.r(11, 1, 2, 3, '#5c5f70'); c.poly([[7, 14], [11, 14], [9, 22]], '#9aa0b3'); for (let y = 15; y < 21; y += 2) c.line(7 + (y - 14) * .25, y, 11 - (y - 14) * .25, y + 1, '#5c5f70');
      c.r(8, 9, 2, 5, '#d4d6e2'); c.ell(9, 25, 7, 1.2, '#4a4d5e'); reg('rodIron', c); }
    { const c = mk(16, 26); // Void Miner: an obsidian plinth with a floating void crystal and orbiting shards
      c.poly([[3, 25], [4, 18], [12, 18], [13, 25]], '#2a1a3e'); c.r(4, 18, 8, 1, '#4a2a80'); c.p(8, 21, '#b884ff');
      c.poly([[8, 2], [12, 8], [8, 15], [4, 8]], '#6a3ac0'); c.poly([[8, 2], [8, 15], [4, 8]], '#8a5cf6'); c.line(8, 4, 8, 12, '#dcc2ff'); c.p(6, 7, '#ffffff');
      c.r(1, 6, 2, 2, '#b884ff'); c.r(13, 10, 2, 2, '#b884ff'); c.p(12, 3, '#dcc2ff'); reg('rodVoid', c); }
    s = mk(34, 30); s.r(3, 12, 28, 16, '#4a4d5e'); s.r(3, 12, 28, 2, '#7f8296'); s.r(6, 16, 22, 8, '#1a2a3a');
    s.r(9, 18, 4, 4, '#4fb0ea'); s.poly([[17, 22], [21, 17], [25, 22]], '#ffd23f'); s.disc(14, 6, 3, '#ff7ab8'); s.r(20, 3, 6, 6, '#b884ff'); reg('lab', s);
    s = mk(18, 22); // sentry: a stone turret with a crystal lens and a little barrel
    s.poly([[2, 21], [4, 13], [14, 13], [16, 21]], '#5a5468'); s.poly([[2, 21], [4, 13], [9, 13], [9, 21]], '#6e687c'); s.r(4, 13, 10, 1, '#8a8698'); s.r(6, 17, 6, 1, '#4a4458');
    s.ell(9, 9, 6, 5, '#3e3a4c'); s.ell(8.4, 8.4, 4.4, 3.6, '#4f4a5e'); s.r(13, 7, 5, 3, '#2f3140'); s.r(13, 7, 5, 1, '#5c5f70');
    s.disc(8, 9, 2.6, '#4fb0ea'); s.disc(8, 9, 1.6, '#c8f0ff'); s.p(7, 8, '#ffffff'); s.r(8, 2, 2, 3, '#ffd23f'); reg('sentry', s);
    s = mk(14, 22); s.poly([[2, 21], [3, 4], [7, 1], [11, 4], [12, 21]], '#4a4458'); s.poly([[3, 21], [3, 4], [7, 1], [7, 21]], '#5e586e'); s.poly([[7, 7], [9, 11], [7, 15], [5, 11]], '#b884ff'); s.p(6, 10, '#ffffff'); reg('ward', s);
    const altar = (name, top, glow) => { const c = mk(34, 28); c.r(2, 16, 30, 10, '#4a4458'); c.r(2, 16, 30, 2, '#6a6478'); c.r(6, 10, 22, 7, '#5a5468'); c.r(6, 10, 22, 1, '#7a7488'); c.ell(17, 8, 7, 4, top); c.ell(16, 7, 4, 2, glow); reg(name, c); };
    { const c = mk(34, 28); // Goo Altar: a mossy stone slab drowning in slime, with a bubbling pool on top
      c.r(2, 17, 30, 9, '#4a5a48'); c.r(2, 17, 30, 2, '#6a7a64'); c.r(5, 11, 24, 7, '#5a6a58'); c.r(5, 11, 24, 1, '#7a8a74');
      for (const [x, h] of [[6, 7], [11, 4], [17, 9], [23, 5], [28, 6]]) { c.r(x, 15, 3, h, '#3f9a50'); c.r(x, 15, 1, h, '#5fd06a'); c.disc(x + 1.5, 15 + h, 1.6, '#3f9a50'); }
      c.ell(17, 9, 10, 4, '#3f9a50'); c.ell(17, 8, 8, 2.6, '#7bdc69'); c.disc(13, 7, 1.4, '#c8ffbc'); c.disc(20, 6, 1, '#c8ffbc'); c.disc(22, 8, 1.6, '#9eff8f'); reg('gooAltar', c); }
    { const c = mk(34, 32); // Shadow Altar: black spires around a floating purple eye
      c.r(2, 22, 30, 8, '#2a1a3e'); c.r(2, 22, 30, 1, '#4a2a80'); c.r(6, 18, 22, 5, '#1d1430'); c.r(6, 18, 22, 1, '#3a2a55');
      for (const [x, h] of [[4, 14], [9, 20], [25, 20], [30, 14]]) c.poly([[x - 2, 22], [x, 22 - h], [x + 2, 22]], '#1d1430');
      c.poly([[7, 22], [9, 2], [11, 22]], '#2a1a3e'); c.poly([[23, 22], [25, 2], [27, 22]], '#2a1a3e');
      c.ell(17, 10, 6, 4, '#b884ff'); c.ell(17, 10, 4.4, 2.8, '#ffffff'); c.disc(17, 10, 2, '#4a1a80'); c.p(16, 9, '#ffffff'); reg('shadowAltar', c); }
    for (const [n, on] of [['rune', 0], ['runeOn', 1]]) { const c = mk(14, 20); c.poly([[2, 19], [3, 3], [7, 0], [11, 3], [12, 19]], '#5a5468'); c.poly([[3, 19], [3, 3], [7, 0], [7, 19]], '#6e687c'); c.r(5, 6, 4, 1, on ? '#9eff8f' : '#2a2433'); c.r(6, 7, 2, 6, on ? '#9eff8f' : '#2a2433'); c.r(5, 12, 4, 1, on ? '#9eff8f' : '#2a2433'); reg(n, c); }
    s = mk(14, 18); s.poly([[2, 5], [12, 5], [10, 11], [4, 11]], '#7a4a28'); s.r(2, 5, 10, 2, '#a0673a'); s.r(6, 11, 2, 6, '#4a4d5e'); s.ell(7, 17, 4, 1.2, '#4a4d5e'); reg('brazier', s);
    for (const [n, open] of [['chest', 0], ['chestOpen', 1]]) {
      const c = mk(18, 16); c.r(2, 7, 14, 8, '#8a5a3c'); c.r(2, 7, 14, 1, '#b07a52'); c.r(2, 10, 14, 1, '#5c3520');
      if (open) { c.r(2, 2, 14, 4, '#5c3520'); c.r(4, 6, 10, 2, '#ffd23f'); c.p(6, 6, '#fff7d6'); } else { c.r(2, 3, 14, 4, '#a0673a'); c.r(2, 3, 14, 1, '#c4844d'); }
      c.r(8, 6, 2, 4, '#ffd23f'); c.r(2, 3, 1, 12, '#ffd23f'); c.r(15, 3, 1, 12, '#ffd23f'); reg(n, c);
    }
    // swords (world sprite + icon) and gear icons
    const SW = { iron: ['#eef0f6', '#aeb3c2'], gold: ['#fff08a', '#e0a800'], shade: ['#dcc2ff', '#6a3ac0'], void: ['#b884ff', '#2a1a50'], rift: ['#f2c2ff', '#a02ad6'] };
    for (const [k, [hi, lo]] of Object.entries(SW)) {
      const c = mk(14, 14, 0); c.line(2, 12, 4, 10, C.wood[1]); c.r(3, 9, 3, 1, '#c98a12'); c.r(5, 8, 1, 3, '#c98a12');
      c.poly([[5, 8], [12, 1], [13, 2], [6, 9]], lo); c.line(6, 8, 12, 2, hi); reg('sword_' + k, c);
      spr['i_sword_' + k] = c.c;
    }
    const I = (name, fn) => { const c = mk(14, 14, 0); fn(c); reg('i_' + name, c); };
    I('bones', c => { c.r(3, 6, 8, 2, '#efe6d2'); c.disc(3, 6, 1.6, '#efe6d2'); c.disc(3, 8, 1.6, '#efe6d2'); c.disc(11, 6, 1.6, '#efe6d2'); c.disc(11, 8, 1.6, '#efe6d2'); c.r(4, 7, 6, 1, '#c9bfa8'); });
    I('shadeShard', c => { c.poly([[7, 1], [11, 7], [7, 13], [3, 7]], '#6a3ac0'); c.poly([[7, 1], [7, 13], [3, 7]], '#9b5cf0'); c.p(6, 4, '#dcc2ff'); });
    I('glowcap', c => { c.r(6, 7, 2, 5, '#d6f5e6'); c.ell(7, 6, 5, 3.2, '#2fae86'); c.ell(6.6, 5.4, 4, 2.4, '#5fe0b0'); c.p(5, 5, '#ffffff'); });
    I('ember', c => { c.ell(7, 8, 5, 4, '#7a2e20'); c.ell(6.6, 7.4, 4, 3.2, '#ff7a2e'); c.ell(6, 6.6, 2, 1.4, '#ffe27a'); });
    I('goo', c => { c.ell(7, 8.5, 5.5, 4, '#3f9a50'); c.ell(6.6, 8, 4.6, 3.2, '#7bdc69'); c.p(5, 6, '#d6ffcf'); c.p(6, 6, '#d6ffcf'); });
    I('shadowEssence', c => { c.disc(7, 7, 5, '#2a1a3e'); c.disc(6.6, 6.6, 4, '#4a2a6a'); c.disc(6, 6, 2, '#b884ff'); c.p(5, 5, '#ffffff'); });
    I('wallet', c => { c.r(2, 4, 10, 8, '#8a5a3c'); c.r(2, 4, 10, 2, '#b07a52'); c.r(8, 7, 4, 3, '#5c3520'); c.p(9, 8, '#ffd23f'); });
    I('plank', c => { c.r(1, 4, 12, 6, '#a0673a'); c.r(1, 4, 12, 1, '#c4844d'); for (const x of [4, 8]) c.r(x, 4, 1, 6, '#7a4a28'); });
    I('rod', c => { c.r(6, 5, 2, 8, '#7f8296'); c.poly([[3, 1], [11, 1], [7, 6]], '#aeb3c2'); c.p(5, 2, '#ffffff'); });
    I('menu', c => { for (const y of [3, 6, 9]) c.r(2, y, 10, 2, '#e3d8f5'); });
    I('rune_i', c => { c.poly([[3, 13], [4, 3], [7, 1], [10, 3], [11, 13]], '#6e687c'); c.r(5, 5, 4, 1, '#9eff8f'); c.r(6, 6, 2, 4, '#9eff8f'); c.r(5, 10, 4, 1, '#9eff8f'); });
    I('trophy', c => { c.r(4, 2, 6, 5, '#ffd23f'); c.r(2, 2, 2, 3, '#e0a800'); c.r(10, 2, 2, 3, '#e0a800'); c.r(6, 7, 2, 3, '#e0a800'); c.r(4, 10, 6, 2, '#c98a12'); c.p(5, 3, '#fff08a'); });
    I('tree_i', c => { c.r(6, 8, 2, 5, C.wood[1]); c.disc(7, 6, 4.4, '#46b24a'); c.p(5, 4, '#7bdc69'); });
    I('chest_i', c => { c.r(2, 5, 10, 7, '#8a5a3c'); c.r(2, 3, 10, 3, '#a0673a'); c.r(6, 5, 2, 3, '#ffd23f'); });
    I('sentry_i', c => { c.r(6, 7, 2, 6, '#7f8296'); c.disc(7, 5, 4, '#2f3140'); c.disc(7, 5, 2.6, '#c8f0ff'); });
    I('ward_i', c => { c.poly([[3, 13], [4, 3], [7, 1], [10, 3], [11, 13]], '#5e586e'); c.poly([[7, 5], [9, 8], [7, 11], [5, 8]], '#b884ff'); });
    I('a_ring', c => { c.disc(7, 8, 4.6, '#ffd23f'); c.disc(7, 8, 2.8, 'rgba(0,0,0,0)'); c.x.globalCompositeOperation = 'destination-out'; c.disc(7, 8, 2.6, '#000'); c.x.globalCompositeOperation = 'source-over'; c.poly([[7, 1], [9, 4], [7, 5], [5, 4]], '#9eff8f'); });
    I('a_ember', c => { c.disc(4.5, 5, 3, '#ff7a2e'); c.disc(9.5, 5, 3, '#ff7a2e'); c.poly([[1.6, 6], [12.4, 6], [7, 12.5]], '#ff7a2e'); c.p(4, 4, '#ffe27a'); c.p(7, 7, '#ffe27a'); });
    I('a_jelly', c => { c.ell(7, 9, 5, 3.6, '#3f9a50'); c.ell(6.6, 8.4, 4.2, 3, '#9eff8f'); c.r(4, 2, 6, 3, '#ffd23f'); c.p(5, 7, '#ffffff'); });
    I('a_eye', c => { c.ell(7, 7, 6, 4, '#2a1a3e'); c.disc(7, 7, 2.6, '#e07bff'); c.disc(7, 7, 1.2, '#14101a'); c.p(6, 6, '#ffffff'); });
    I('a_shield', c => { c.poly([[2, 2], [12, 2], [12, 7], [7, 13], [2, 7]], '#4fb0ea'); c.poly([[2, 2], [7, 2], [7, 13], [2, 7]], '#8fd8ff'); c.r(6, 4, 2, 6, '#ffffff'); });
    const shp = { cube: '#4fb0ea', pyramid: '#ffd23f', sphere: '#ff7ab8', star: '#b884ff' };
    for (const [k, col] of Object.entries(shp)) {
      const c = mk(12, 12, 0);
      if (k === 'cube') { c.r(2, 3, 8, 7, col); c.r(2, 3, 8, 2, '#ffffff'); c.r(8, 3, 2, 7, '#2f6ea6'); }
      if (k === 'pyramid') { c.poly([[6, 1], [11, 10], [1, 10]], col); c.poly([[6, 1], [6, 10], [1, 10]], '#fff08a'); }
      if (k === 'sphere') { c.disc(6, 6, 4.4, col); c.disc(4.6, 4.6, 1.6, '#ffd6ea'); }
      if (k === 'star') { c.poly([[6, 1], [7.5, 4.5], [11, 4.8], [8.4, 7], [9.2, 10.6], [6, 8.8], [2.8, 10.6], [3.6, 7], [1, 4.8], [4.5, 4.5]], col); c.p(5, 4, '#ffffff'); }
      reg('shape_' + k, c); spr['i_shape_' + k] = c.c;
      const m = mk(7, 7, 0);
      if (k === 'cube') { m.r(1, 1, 5, 5, col); m.r(1, 1, 5, 1, '#ffffff'); m.r(5, 1, 1, 5, '#2f6ea6'); }
      if (k === 'pyramid') { m.poly([[3.5, 0], [7, 6.5], [0, 6.5]], col); m.r(3, 1, 1, 5, '#fff08a'); }
      if (k === 'sphere') { m.disc(3.5, 3.5, 3, col); m.p(2, 2, '#ffffff'); }
      if (k === 'star') { m.r(3, 0, 1, 7, col); m.r(0, 3, 7, 1, col); m.r(2, 2, 3, 3, col); m.p(3, 3, '#ffffff'); }
      reg('shapeS_' + k, m);
    }
  }

  // ---------- round 6: spirit orbs, potions, scrolls, wildlife, weather gear, dungeons, puzzles ----------
  function round6() {
    const I = (name, fn) => { const c = mk(14, 14, 0); fn(c); reg('i_' + name, c); };
    let s;
    // icons
    I('spiritOrb', c => { c.disc(7, 7, 5.4, '#3a8fd6'); c.disc(6.6, 6.6, 4.4, '#7fd0ff'); c.disc(6, 6, 2.6, '#d6f3ff'); c.p(5, 4, '#ffffff'); c.p(10, 2, '#d6f3ff'); c.p(2, 9, '#d6f3ff'); });
    I('greaterOrb', c => { c.disc(7, 7, 5.6, '#7a3ad6'); c.disc(6.6, 6.6, 4.6, '#b884ff'); c.disc(6, 6, 2.8, '#ffd23f'); c.p(5, 4, '#ffffff'); c.p(11, 2, '#ffd23f'); c.p(2, 10, '#ffd23f'); c.p(12, 11, '#ffffff'); });
    I('egg', c => { c.ell(7, 8, 4, 5, '#f5ecd8'); c.ell(6.4, 7, 2.6, 3.4, '#fffaf0'); c.p(5, 5, '#ffffff'); });
    I('milk', c => { c.r(4, 4, 6, 9, '#ffffff'); c.r(5, 2, 4, 2, '#d4d6e2'); c.r(4, 7, 6, 3, '#4fb0ea'); c.r(4, 4, 1, 9, '#e6e1ee'); });
    I('wool', c => { for (const [x, y] of [[5, 6], [9, 6], [7, 4], [7, 8], [4, 9], [10, 9]]) c.disc(x, y, 2.6, '#f0e6d2'); c.p(6, 4, '#ffffff'); c.p(9, 5, '#ffffff'); });
    I('truffle', c => { c.ell(7, 8, 5, 4, '#4a3428'); c.ell(6.5, 7.4, 4, 3, '#6b4a38'); for (const [x, y] of [[5, 7], [8, 6], [9, 9], [6, 10]]) c.p(x, y, '#3a2820'); c.p(5, 6, '#8a6a52'); });
    I('butter', c => { c.poly([[2, 8], [9, 5], [12, 7], [5, 11]], '#ffe27a'); c.poly([[2, 8], [5, 11], [5, 12], [2, 9]], '#e0b830'); c.r(6, 6, 2, 1, '#fff7c2'); });
    I('cheese', c => { c.poly([[2, 11], [12, 11], [12, 5], [2, 9]], '#ffd23f'); c.poly([[2, 9], [12, 5], [12, 4], [2, 8]], '#fff08a'); c.disc(6, 9.5, 1, '#e0a800'); c.disc(10, 8, .9, '#e0a800'); });
    I('omelette', c => { c.ell(7, 9, 6, 3, '#d4d6e2'); c.ell(7, 8, 5, 2.4, '#ffd23f'); c.p(5, 7, '#7bdc69'); c.p(9, 8, '#e8455a'); });
    I('cake', c => { c.r(2, 6, 10, 6, '#f5d6c0'); c.r(2, 6, 10, 2, '#ff9aa6'); c.r(2, 9, 10, 1, '#e8455a'); c.disc(7, 4.5, 1.6, '#e8455a'); c.p(6, 4, '#ffd0d6'); });
    I('truffleStew', c => { c.ell(7, 9, 6, 3.4, '#7a4a28'); c.ell(7, 8, 5, 2.2, '#a0673a'); c.p(5, 8, '#4a3428'); c.p(9, 7, '#4a3428'); c.p(7, 8, '#7bdc69'); c.r(6, 2, 1, 3, '#d4d6e2'); c.r(8, 3, 1, 2, '#d4d6e2'); });
    I('yarn', c => { c.disc(7, 7, 5, '#e8455a'); c.line(3, 5, 10, 11, '#ff9aa6'); c.line(4, 10, 11, 4, '#ff9aa6'); c.line(2, 8, 9, 2, '#b8263e'); });
    I('paper', c => { c.r(3, 2, 8, 10, '#fffaf0'); c.r(3, 2, 8, 1, '#ffffff'); for (const y of [5, 7, 9]) c.r(4, y, 6, 1, '#d4d6e2'); });
    I('ink', c => { c.r(4, 6, 6, 6, '#2a2433'); c.r(5, 4, 4, 2, '#4a4458'); c.r(5, 7, 1, 3, '#5b34c4'); c.r(3, 3, 8, 1, '#7a4a28'); });
    I('stormCell', c => { c.r(4, 2, 6, 10, '#4a4d5e'); c.r(5, 1, 4, 1, '#7f8296'); c.r(5, 3, 4, 8, '#2a3050'); c.poly([[8, 3], [5, 7], [7, 7], [6, 11], [9, 6], [7, 6]], '#ffe27a'); });
    I('stardust', c => { for (const [x, y, r] of [[5, 6, 2], [9, 5, 1.6], [7, 9, 2.2], [10, 10, 1.4], [3, 10, 1.2]]) c.disc(x, y, r, '#ffd23f'); c.p(5, 5, '#ffffff'); c.p(7, 8, '#fff7d6'); c.p(11, 3, '#ffffff'); });
    I('meteorite', c => { c.poly([[2, 8], [5, 3], [10, 2], [12, 7], [9, 12], [4, 12]], '#4a3a38'); c.poly([[5, 3], [10, 2], [8, 6], [4, 7]], '#6e5a56'); c.p(8, 8, '#ff7a2e'); c.p(5, 9, '#ffd23f'); });
    I('acid', c => { c.ell(7, 9, 4.6, 4, '#3f9a2a'); c.poly([[7, 1], [10, 7], [4, 7]], '#3f9a2a'); c.ell(6.5, 8.4, 3.4, 3, '#9eff4a'); c.p(5, 7, '#eaffc2'); });
    I('frostShard', c => { c.poly([[7, 1], [10, 7], [7, 13], [4, 7]], '#4fb0ea'); c.poly([[7, 1], [7, 13], [4, 7]], '#c8f0ff'); c.p(6, 4, '#ffffff'); });
    const POT = { potHeal: '#e8455a', potSwift: '#4fe0ea', potStrength: '#ff7a2e', potIron: '#9aa0b3', potLuck: '#7bdc69', potGrowth: '#c4e04a' };
    for (const [k, col] of Object.entries(POT)) I(k, c => { c.r(6, 1, 2, 3, '#c9b08a'); c.r(5, 3, 4, 2, '#c8f1fb'); c.disc(7, 9, 4.4, '#c8f1fb'); c.disc(7, 9.4, 3.4, col); c.r(4, 8, 6, 1, col); c.p(5, 8, '#ffffff'); c.p(5, 9, '#ffffff'); });
    const SC = { Forest: '#46b24a', Ore: '#aeb3c2', Monster: '#b884ff', Harvest: '#ffd23f', Recall: '#4fb0ea', Clear: '#ffffff' };
    for (const [k, col] of Object.entries(SC)) {
      I('sc' + k, c => { c.r(3, 3, 8, 8, '#f0e2c0'); c.r(2, 2, 10, 2, '#c9b08a'); c.r(2, 10, 10, 2, '#c9b08a'); c.r(3, 2, 8, 1, '#fffaf0'); c.disc(7, 7, 1.8, col); c.p(7, 9, '#e8455a'); });
      I('bk' + k, c => { c.r(3, 2, 9, 11, '#5c3520'); c.r(4, 2, 8, 10, col === '#ffffff' ? '#8fd8ff' : col); c.r(4, 11, 8, 1, '#fffaf0'); c.r(3, 2, 1, 11, '#3a2010'); c.r(6, 5, 4, 3, '#fffaf0'); c.p(8, 6, '#e8455a'); });
    }
    const WC = { spark: ['#ffe27a', '#e0a800'], frost: ['#c8f0ff', '#4fb0ea'], ember: ['#ffb347', '#ff4a1a'], void: ['#dcc2ff', '#7a3ad6'] };
    for (const [k, [a, b]] of Object.entries(WC)) I('wand_' + k, c => { c.line(3, 12, 9, 6, '#7a4a28'); c.line(4, 12, 10, 6, '#a0673a'); c.disc(10.5, 3.5, 2.6, b); c.disc(10, 3, 1.6, a); c.p(12, 1, '#ffffff'); c.p(13, 5, a); });
    I('a_frost', c => { c.poly([[7, 0], [9, 5], [14, 7], [9, 9], [7, 14], [5, 9], [0, 7], [5, 5]], '#8fe6fb'); c.disc(7, 7, 2, '#ffffff'); });
    I('a_sun', c => { c.disc(7, 7, 4, '#ffd23f'); for (const [x, y] of [[7, 0], [7, 13], [0, 7], [13, 7], [2, 2], [12, 2], [2, 12], [12, 12]]) c.p(x, y, '#ffb347'); c.disc(6, 6, 1.6, '#fff7c2'); });
    I('a_storm', c => { c.ell(7, 4, 6, 3, '#7f8296'); c.ell(6, 3, 4, 2, '#aeb3c2'); c.poly([[8, 6], [4, 10], [7, 10], [5, 14], [10, 8], [7, 8]], '#ffe27a'); });
    I('heartAltar_i', c => { c.r(1, 9, 12, 5, '#3a2a30'); c.disc(4.5, 4.5, 2.6, '#ee3f58'); c.disc(9.5, 4.5, 2.6, '#ee3f58'); c.poly([[2, 5], [12, 5], [7, 10]], '#ee3f58'); });
    I('dungeon_i', c => { c.r(1, 3, 12, 11, '#5a5468'); c.r(4, 6, 6, 8, '#120b18'); for (let i = 0; i < 3; i++) c.r(5 + i, 12 - i * 2, 4 - i * 2 + 2, 1, '#3a3448'); c.p(7, 4, '#b884ff'); });
    I('fuse', c => { c.disc(4, 5, 2.4, '#7fd0ff'); c.disc(10, 5, 2.4, '#7fd0ff'); c.disc(7, 10, 3, '#b884ff'); c.p(7, 4, '#ffffff'); });
    // shapes 5 and 6
    for (const [k, col] of [['prism', '#8fe6fb'], ['torus', '#ffb347']]) {
      const c = mk(12, 12, 0);
      if (k === 'prism') { c.poly([[6, 1], [11, 6], [6, 11], [1, 6]], col); c.poly([[6, 1], [6, 11], [1, 6]], '#e6fbff'); }
      else { c.disc(6, 6, 5, col); c.x.globalCompositeOperation = 'destination-out'; c.disc(6, 6, 2, '#000'); c.x.globalCompositeOperation = 'source-over'; c.p(3, 4, '#fff0d6'); }
      reg('shape_' + k, c); spr['i_shape_' + k] = c.c;
      const m = mk(7, 7, 0);
      if (k === 'prism') { m.poly([[3.5, 0], [7, 3.5], [3.5, 7], [0, 3.5]], col); m.p(3, 2, '#ffffff'); } else { m.disc(3.5, 3.5, 3.2, col); m.p(3, 3, 'rgba(0,0,0,0)'); m.x.clearRect(3, 3, 1, 1); }
      reg('shapeS_' + k, m);
    }
    // animals (facing right; two walk frames)
    const animal = (name, fn) => { for (let f = 0; f < 2; f++) { const a = mk(20, 16); fn(a, f); reg(name + f, a); } };
    animal('chicken', (a, f) => { a.r(8, 12, 1, 3 - f, '#e0a800'); a.r(11, 12, 1, 2 + f, '#e0a800'); a.ell(10, 9, 5, 4, '#ffffff'); a.ell(9, 10, 3.6, 2.6, '#e6e1ee'); a.disc(14, 5, 2.6, '#ffffff'); a.r(13, 2, 2, 2, '#e8455a'); a.r(16, 5, 2, 1, '#ffb347'); a.p(15, 4, '#14101a'); a.r(5, 6, 2, 3, '#ffffff'); });
    animal('cow', (a, f) => {
      for (const [x, d] of [[4, 0], [7, 1], [12, 0], [15, 1]]) { const h = 4 - (d === f ? 1 : 0); a.r(x, 11, 2, h, '#ffffff'); a.r(x, 10 + h, 2, 1, '#2a2433'); }
      a.line(3, 6, 1, 10, '#2a2433'); a.r(0, 10, 2, 2, '#2a2433');
      a.ell(9.5, 8, 7.4, 4.4, '#ffffff'); a.ell(9.5, 10, 6.4, 2.2, '#e6e1ee');
      a.ell(6, 6.6, 2.4, 1.8, '#2a2433'); a.ell(12, 6, 1.6, 1.2, '#2a2433'); a.ell(9.6, 10, 1.6, 1, '#2a2433'); a.r(8, 12, 3, 1, '#ffb3c6');
      a.ell(16.4, 5, 2.8, 3, '#ffffff'); a.ell(17.4, 7.2, 2.4, 1.6, '#ffb3c6'); a.p(16, 7, '#c25a76'); a.p(18, 7, '#c25a76'); a.p(16, 4, '#14101a'); a.p(18, 4, '#14101a');
      a.r(14, 1, 1, 2, '#f0e6d2'); a.r(18, 1, 1, 2, '#f0e6d2'); a.r(12, 3, 2, 1, '#ffffff'); a.p(12, 3, '#e6e1ee');
    });
    const sheep = (bare) => (a, f) => { for (const [x, d] of [[6, 0], [9, 1], [12, 0], [15, 1]]) a.r(x, 11, 1, 4 - (d === f ? 1 : 0), '#2a2433'); if (bare) a.ell(11, 9, 6, 3.6, '#f5d6c0'); else { for (const [x, y] of [[6, 8], [9, 6], [12, 6], [15, 8], [8, 10], [13, 10], [10, 9]]) a.disc(x, y, 3, '#f0e6d2'); a.disc(9, 6, 1.4, '#ffffff'); } a.ell(17, 6, 2.4, 2.8, '#2a2433'); a.p(18, 5, '#ffffff'); };
    animal('sheep', sheep(false)); animal('sheepBare', sheep(true));
    animal('pig', (a, f) => { for (const [x, d] of [[6, 0], [9, 1], [12, 0], [14, 1]]) a.r(x, 11, 2, 3 - (d === f ? 1 : 0), '#e07a96'); a.ell(10, 8, 7, 4.4, '#ffb3c6'); a.ell(9, 7, 5, 3, '#ffc9d6'); a.r(16, 6, 3, 3, '#ff9ab4'); a.p(17, 7, '#c25a76'); a.p(15, 5, '#14101a'); a.poly([[12, 4], [14, 1], [15, 4]], '#ff9ab4'); a.line(3, 6, 2, 4, '#e07a96'); });
    // resources from disasters
    s = mk(20, 16); s.ell(10, 10, 8.4, 5.6, '#3a2d2e'); s.ell(9.5, 9, 7.4, 4.8, '#5a4644'); s.ell(7, 7, 2.6, 1.6, '#7a6460'); for (const [x, y] of [[6, 10], [12, 8], [14, 11]]) { s.r(x, y, 2, 2, '#ff7a2e'); s.p(x, y, '#ffe27a'); } reg('meteoriteRock', s);
    s = mk(14, 18); s.poly([[2, 17], [3, 8], [6, 2], [8, 10]], '#4fb0ea'); s.poly([[6, 17], [8, 4], [10, 1], [12, 17]], '#8fe6fb'); s.poly([[8, 4], [10, 1], [10, 17], [8, 17]], '#e6fbff'); reg('frostCrystal', s);
    // weather gear
    s = mk(12, 34); s.r(5, 4, 2, 29, '#d9733a'); s.r(5, 4, 1, 29, '#ffae72'); s.poly([[6, 0], [8, 5], [4, 5]], '#eef3ff'); s.ell(6, 33, 4, 1.4, '#4a4d5e'); s.r(3, 12, 6, 1, '#7f8296'); reg('lightningRod', s);
    s = mk(32, 22); s.r(1, 6, 30, 16, '#8a4a32'); for (let y = 8; y < 22; y += 4) for (let x = (y / 4 % 2) * 3 + 1; x < 27; x += 6) s.r(x, y, 5, 3, '#a85a3c'); s.r(9, 10, 14, 12, '#2a1a1a'); s.r(0, 4, 32, 3, '#6b3a28'); s.r(11, 18, 10, 3, '#5c3520'); reg('hearth', s);
    s = mk(32, 30); s.r(14, 16, 4, 13, '#7f8296'); s.ell(16, 29, 8, 1.6, '#4a4d5e'); s.ell(16, 10, 14, 8, '#aeb3c2'); s.ell(16, 9, 12, 6, '#eef3ff'); s.ell(15, 8, 8, 3.4, '#ffffff'); s.r(15, 2, 2, 7, '#7f8296'); s.disc(16, 2, 2, '#ffd23f'); reg('starDish', s);
    s = mk(32, 30); for (const x of [2, 28]) s.r(x, 8, 2, 22, '#7a4a28'); s.poly([[0, 10], [16, 0], [32, 10], [32, 13], [0, 13]], '#e8455a'); for (let x = 0; x < 32; x += 8) s.poly([[x, 13], [x + 4, 13], [x + 4, 10], [x + 2, 6]], '#ffffff'); s.r(0, 13, 32, 1, '#b8263e'); reg('canopy', s);
    s = mk(32, 40); s.r(4, 18, 24, 22, '#c9b08a'); s.r(4, 18, 24, 2, '#e0cba6'); s.r(13, 30, 6, 10, '#5c3520'); s.ell(16, 16, 13, 10, '#4a4d5e'); s.ell(16, 15, 11, 8, '#7f8296'); s.r(12, 4, 14, 6, '#2a2433'); s.poly([[18, 4], [28, 0], [29, 3], [19, 8]], '#aeb3c2'); s.disc(28, 1.5, 1.6, '#8fe6fb'); reg('observatory', s);
    // ranch
    s = mk(32, 16); s.r(1, 4, 30, 10, '#a0673a'); s.r(1, 4, 30, 2, '#c4844d'); s.r(3, 6, 26, 4, '#e0c060'); for (const x of [5, 11, 18, 24]) s.r(x, 6, 2, 1, '#fff08a'); s.r(2, 13, 3, 3, '#7a4a28'); s.r(27, 13, 3, 3, '#7a4a28'); reg('feeder', s);
    s = mk(16, 26); s.poly([[2, 25], [4, 8], [12, 8], [14, 25]], '#a0673a'); s.poly([[2, 25], [4, 8], [7, 8], [6, 25]], '#c4844d'); for (const y of [12, 20]) s.r(3, y, 10, 2, '#7f8296'); s.r(7, 0, 2, 9, '#7a4a28'); s.r(5, 0, 6, 2, '#5c3520'); reg('churn', s);
    s = mk(32, 32); s.r(2, 6, 3, 26, '#7a4a28'); s.r(27, 6, 3, 26, '#7a4a28'); s.r(2, 6, 28, 3, '#a0673a'); s.r(5, 12, 22, 12, '#f0e6d2'); for (let x = 6; x < 27; x += 3) s.r(x, 12, 1, 12, '#d9cfb8'); s.r(5, 24, 22, 3, '#7a4a28'); s.disc(16, 30, 2, '#e8455a'); reg('loom', s);
    s = mk(32, 34); s.r(2, 10, 28, 24, '#c9b08a'); s.r(2, 10, 28, 2, '#e0cba6'); s.r(5, 16, 12, 10, '#2a2433'); s.r(6, 17, 10, 8, '#ff7a2e'); s.r(7, 19, 8, 4, '#ffd23f'); s.r(20, 16, 7, 18, '#7a4a28'); s.r(22, 0, 5, 11, '#8a4a32'); s.r(22, 0, 5, 2, '#6b3a28'); reg('kitchen', s);
    // magic
    s = mk(32, 28); s.r(6, 24, 3, 4, '#2a2433'); s.r(23, 24, 3, 4, '#2a2433'); s.ell(16, 18, 14, 9, '#2a2433'); s.ell(16, 17, 13, 8, '#3e3a4e'); s.ell(16, 11, 13, 3, '#4a4458'); s.ell(16, 11, 11, 2.2, '#7bdc69'); s.disc(12, 10, 1.4, '#c8ff9a'); s.disc(19, 11, 1, '#c8ff9a'); s.r(4, 18, 24, 1, '#5a5468'); s.r(10, 26, 12, 2, '#ff7a2e'); reg('cauldron', s);
    s = mk(32, 36); s.r(3, 12, 26, 24, '#8a6a4a'); s.r(3, 12, 26, 2, '#a88a68'); s.poly([[1, 13], [16, 2], [31, 13]], '#5b34c4'); s.poly([[1, 13], [16, 2], [16, 13]], '#7a52e6'); s.r(12, 24, 8, 12, '#5c3520'); s.r(6, 17, 6, 5, '#ffe27a'); s.r(20, 17, 6, 5, '#ffe27a'); s.r(14, 16, 4, 5, '#fffaf0'); s.p(15, 18, '#2a2433'); reg('scriptorium', s);
    s = mk(32, 32); s.poly([[4, 31], [8, 18], [24, 18], [28, 31]], '#4a4458'); s.poly([[4, 31], [8, 18], [14, 18], [12, 31]], '#5e586e'); s.r(10, 14, 12, 4, '#6e687c'); s.disc(10, 7, 4, '#3a8fd6'); s.disc(22, 7, 4, '#3a8fd6'); s.disc(16, 9, 5, '#7a3ad6'); s.disc(16, 8.4, 3.4, '#b884ff'); s.disc(9.4, 6.4, 2.4, '#7fd0ff'); s.disc(21.4, 6.4, 2.4, '#7fd0ff'); s.p(15, 7, '#ffffff'); reg('fuser', s);
    s = mk(32, 30); s.r(2, 18, 28, 12, '#3a2a30'); s.r(2, 18, 28, 2, '#5a4248'); s.r(6, 10, 20, 9, '#4a3438'); s.r(6, 10, 20, 1, '#6a5056'); s.disc(12, 7, 3.4, '#ee3f58'); s.disc(20, 7, 3.4, '#ee3f58'); s.poly([[8.6, 8], [23.4, 8], [16, 16]], '#ee3f58'); s.p(11, 5, '#ffc2ca'); s.r(14, 22, 4, 6, '#ee3f58'); reg('heartAltar', s);
    // found: witch hut and dungeon gate
    s = mk(48, 40); s.r(5, 18, 38, 22, '#4a3a2a'); s.r(5, 18, 38, 2, '#6a5a44'); for (let y = 22; y < 40; y += 5) s.r(5, y, 38, 1, '#3a2c20'); s.poly([[0, 20], [22, 0], [30, 2], [48, 20]], '#2a3a22'); s.poly([[0, 20], [22, 0], [24, 20]], '#3e5530'); s.r(19, 26, 10, 14, '#2a1a1a'); s.disc(24, 26, 5, '#2a1a1a'); s.r(9, 24, 6, 6, '#9eff8f'); s.r(33, 24, 6, 6, '#9eff8f'); s.r(31, 0, 4, 8, '#4a3a3a'); s.disc(33, 1, 2, '#9a9aa8'); reg('witchHut', s);
    s = mk(32, 30); s.r(2, 6, 6, 24, '#5a5468'); s.r(24, 6, 6, 24, '#5a5468'); s.r(2, 4, 28, 6, '#6e687c'); s.r(2, 4, 28, 1, '#8a84a0'); s.r(8, 10, 16, 20, '#120b18'); for (let i = 0; i < 4; i++) s.r(9 + i, 26 - i * 4, 14 - i * 2, 2, '#3a3448'); s.disc(16, 7, 2, '#b884ff'); s.p(4, 14, '#7bdc69'); s.p(27, 20, '#7bdc69'); reg('dungeon', s);
    // puzzles: statues facing 4 ways, bells, tablet
    ['down', 'right', 'up', 'left'].forEach((d, i) => {
      const c = mk(14, 24); c.r(1, 18, 12, 6, '#8a94a8'); c.r(1, 18, 12, 1, '#b4bccc'); c.disc(7, 11, 6, '#c8d4e6'); c.disc(6.5, 10.5, 5, '#e6eef8');
      if (d === 'down') { c.r(4, 10, 2, 2, '#4a5468'); c.r(8, 10, 2, 2, '#4a5468'); c.r(5, 14, 4, 1, '#4a5468'); }
      if (d === 'right') { c.r(9, 10, 2, 2, '#4a5468'); c.r(9, 14, 3, 1, '#4a5468'); c.p(12, 11, '#8fe6fb'); }
      if (d === 'left') { c.r(3, 10, 2, 2, '#4a5468'); c.r(2, 14, 3, 1, '#4a5468'); c.p(1, 11, '#8fe6fb'); }
      if (d === 'up') { c.r(4, 8, 6, 1, '#b4bccc'); }
      for (const [x, y] of [[3, 6], [11, 8]]) c.p(x, y, '#ffffff');
      reg('statue' + i, c);
    });
    for (const [n, on] of [['bell', 0], ['bellOn', 1]]) { const c = mk(14, 22); c.r(2, 2, 10, 2, '#7a4a28'); c.r(2, 2, 1, 20, '#7a4a28'); c.r(11, 2, 1, 20, '#7a4a28'); c.poly([[7, 4], [11, 13], [3, 13]], on ? '#fff08a' : '#e0a800'); c.disc(7, 7, 3, on ? '#fff08a' : '#e0a800'); c.r(3, 12, 9, 2, on ? '#ffd23f' : '#c98a12'); c.disc(7, 15, 1.2, '#7a4a28'); reg(n, c); }
    s = mk(14, 18); s.poly([[1, 17], [2, 3], [7, 0], [12, 3], [13, 17]], '#c9a070'); s.poly([[2, 17], [2, 3], [7, 0], [7, 17]], '#e0bc8a'); for (const y of [5, 8, 11, 14]) s.r(4, y, 6, 1, '#8a6a48'); reg('tablet', s);
    // falling meteor
    s = mk(12, 12, 0); s.disc(6, 6, 5, '#ff7a2e'); s.disc(5.4, 5.4, 3.6, '#ffd23f'); s.disc(5, 5, 1.6, '#ffffff'); reg('meteor', s, false);
  }

  // ---------- round 10: the four far lands ----------
  function round10() {
    const I = (name, fn) => { const c = mk(14, 14, 0); fn(c); reg('i_' + name, c); };
    let s;
    // --- resources ---
    s = mk(16, 22); s.poly([[3, 21], [5, 8], [8, 1], [11, 8], [13, 21]], '#5b34c4'); s.poly([[8, 1], [11, 8], [13, 21], [8, 21]], '#3f2470'); s.poly([[6, 9], [8, 3], [8, 18], [6, 18]], '#b884ff'); s.p(7, 6, '#ffffff'); s.poly([[0, 21], [2, 14], [4, 21]], '#7a52e6'); s.poly([[12, 21], [15, 15], [16, 21]], '#7a52e6'); reg('voidCrystal', s);
    s = mk(18, 15); s.ell(9, 9, 8, 5.6, '#221a36'); s.ell(8.5, 8, 7, 4.8, '#3a2c58'); s.ell(6.5, 6.2, 2.6, 1.6, '#4f3c78'); s.line(4, 9, 8, 7, '#e07bff'); s.line(8, 7, 11, 10, '#e07bff'); s.line(11, 10, 14, 8, '#e07bff'); s.p(8, 6, '#ffffff'); reg('riftRock', s);
    s = mk(20, 26); s.r(9, 13, 3, 12, '#2a2040'); s.r(9, 13, 1, 12, '#4f3c78'); s.line(10, 15, 5, 10, '#2a2040'); s.line(11, 15, 16, 9, '#2a2040');
    for (const [x, y, r] of [[10, 8, 6.5], [4, 10, 3.6], [16, 9, 3.6]]) s.disc(x, y, r, '#3f2470'); for (const [x, y, r] of [[9.5, 7.2, 5.4], [3.6, 9.2, 2.8], [15.6, 8.2, 2.8]]) s.disc(x, y, r, '#6a3ac0'); for (const [x, y] of [[7, 5], [12, 8], [3, 9], [16, 7], [10, 10]]) s.p(x, y, '#e07bff'); reg('voidTree', s);
    s = mk(24, 30); s.r(10, 14, 4, 15, '#6b4129'); s.r(10, 14, 2, 15, '#8a5a3c'); s.line(9, 18, 6, 28, '#3c9a3e'); s.line(14, 16, 17, 27, '#3c9a3e');
    for (const [x, y, r] of [[12, 9, 8.5], [4, 13, 5], [20, 13, 5], [12, 3, 4]]) s.disc(x, y, r, '#1f6a2c'); for (const [x, y, r] of [[11.5, 8.2, 7.4], [3.6, 12.2, 4], [19.6, 12.2, 4], [11.5, 2.6, 3]]) s.disc(x, y, r, '#2f8a3a'); s.disc(9, 6, 2.6, '#46b24a'); s.disc(18, 11, 1.4, '#46b24a'); s.disc(15, 12, 1.6, '#ffb347'); s.p(15, 11, '#ffd23f'); reg('jungleTree', s);
    s = mk(18, 16); for (const [x, y, r] of [[5, 10, 4.4], [12, 10, 4.4], [9, 7, 4.8]]) s.disc(x, y, r, '#287a32'); for (const [x, y, r] of [[5, 9.4, 3.4], [12, 9.4, 3.4], [8.6, 6.4, 3.8]]) s.disc(x, y, r, '#3fa84a'); s.line(3, 14, 1, 16, '#287a32'); s.line(14, 14, 16, 16, '#287a32'); s.line(8, 5, 6, 1, '#3fa84a'); s.line(6, 1, 4, 2, '#3fa84a'); s.p(9, 4, '#7bdc69'); reg('vineBush', s);
    const blob = (name, pal, fn) => { const b = mk(18, 15); b.ell(9, 9, 7.5, 5.6, pal[1]); b.ell(8.5, 8, 6.6, 4.8, pal[0]); b.ell(6.5, 6.2, 2.6, 1.6, pal[2]); b.p(11, 10, pal[1]); b.p(5, 10, pal[1]); if (fn) fn(b); reg(name, b); };
    blob('emeraldRock', ['#7f8296', '#5e6074', '#a9abbd'], b => { for (const [x, y] of [[5, 8], [10, 6], [12, 10]]) { b.poly([[x, y - 2], [x + 2, y], [x, y + 2], [x - 2, y]], '#2fbf62'); b.p(x, y - 1, '#a6ffc8'); } });
    blob('moonRock', ['#b4bccc', '#8a90a3', '#dde2ec'], b => { for (const [x, y, r] of [[6, 8, 1.6], [11, 9, 1.2], [9, 6, 1]]) { b.disc(x, y, r, '#8a90a3'); b.p(x - 1, y - 1, '#6a6e82'); } });
    s = mk(16, 20); s.ell(8, 18, 7, 2, '#6a6e82'); s.poly([[3, 18], [5, 6], [8, 0], [11, 6], [13, 18]], '#ffd23f'); s.poly([[8, 0], [11, 6], [13, 18], [8, 18]], '#e0a800'); s.poly([[6, 8], [8, 2], [8, 15], [6, 15]], '#fff7c2'); s.p(7, 5, '#ffffff'); s.p(1, 6, '#fff08a'); s.p(14, 3, '#fff08a'); reg('starCrystal', s);
    s = mk(16, 18); s.r(7, 8, 2, 9, '#3a8a6a'); s.line(8, 12, 3, 8, '#3a8a6a'); s.line(8, 11, 13, 7, '#3a8a6a'); for (const [x, y, r] of [[8, 5, 3.4], [3, 7, 2.2], [13, 6, 2.2]]) { s.disc(x, y, r, '#2fd6a0'); s.disc(x - .5, y - .5, r * .55, '#c8fff0'); } s.p(8, 3, '#ffffff'); reg('alienPlant', s);
    s = mk(20, 26); s.r(8, 13, 4, 12, '#ffffff'); for (let y = 14; y < 25; y += 3) s.line(8, y, 11, y - 2, '#e8455a'); for (const [x, y, r] of [[10, 8, 7], [4, 11, 4], [16, 11, 4]]) s.disc(x, y, r, '#ff7ab8'); for (const [x, y, r] of [[9.5, 7.2, 6], [3.6, 10.2, 3.2], [15.6, 10.2, 3.2]]) s.disc(x, y, r, '#ffa6d0'); for (const [x, y, c] of [[7, 5, '#fff7d6'], [12, 9, '#7bdcff'], [5, 11, '#fff08a'], [15, 8, '#7bdc69'], [10, 11, '#fff7d6']]) s.r(x, y, 2, 1, c); reg('candyTree', s);
    s = mk(12, 22); s.r(5, 9, 2, 12, '#ffffff'); s.r(5, 9, 1, 12, '#e6e1ee'); s.disc(6, 6, 5.4, '#e8455a'); s.disc(6, 6, 4, '#ff7ab8'); s.line(3, 4, 8, 9, '#ffffff'); s.line(3, 8, 8, 3, '#ffffff'); s.p(4, 4, '#ffffff'); reg('lollipopPlant', s);
    s = mk(20, 15); for (const [x, y, c, d] of [[6, 9, '#7bdc69', '#46b24a'], [14, 9, '#ff7ab8', '#e05596'], [10, 6, '#ffd23f', '#e0a800']]) { s.ell(x, y, 4.6, 4.2, d); s.ell(x - .4, y - .6, 3.8, 3.4, c); s.p(x - 2, y - 2, '#ffffff'); s.p(x + 1, y + 1, '#ffffff'); } reg('gumdropRock', s);
    blob('chocoRock', ['#7a4a2c', '#5c3520', '#9a6440'], b => { for (let x = 4; x < 14; x += 4) b.r(x, 4, 1, 9, '#5c3520'); b.r(3, 8, 12, 1, '#5c3520'); b.p(6, 5, '#c4844d'); b.p(10, 6, '#c4844d'); });
    // --- enemies (facing right; two frames) ---
    for (let f = 0; f < 2; f++) {
      s = mk(16, 18); const y0 = f ? 1 : 0;
      s.poly([[3, 15], [2, 6 + y0], [8, 1 + y0], [14, 6 + y0], [13, 15], [11, 13], [8, 16], [5, 13]], '#2a1a3e'); s.poly([[4, 13], [3, 7 + y0], [8, 3 + y0], [8, 14], [5, 12]], '#3d2a5a');
      s.r(6, 7 + y0, 2, 2, '#e07bff'); s.r(10, 7 + y0, 2, 2, '#e07bff'); s.p(6, 7 + y0, '#ffffff'); s.p(10, 7 + y0, '#ffffff'); s.r(7, 11 + y0, 4, 1, '#e07bff');
      reg('voidling' + f, s);
      s = mk(18, 20); s.r(8, 12, 2, 7, '#287a32'); s.line(9, 16, 3, 14, '#3fa84a'); s.line(9, 17, 15, 15, '#3fa84a'); s.ell(4, 14, 2.4, 1.2, '#3fa84a'); s.ell(14, 15, 2.4, 1.2, '#3fa84a');
      if (f) { s.ell(10, 7, 7, 6, '#c22f45'); s.ell(10, 7, 5.6, 3.6, '#ff9aa6'); s.r(5, 6, 10, 1, '#ffffff'); for (let x = 5; x < 15; x += 2) { s.p(x, 4, '#ffffff'); s.p(x + 1, 10, '#ffffff'); } }
      else { s.ell(10, 7, 7, 6, '#c22f45'); s.ell(9.4, 6, 5.8, 4.6, '#e8455a'); s.line(4, 7, 16, 7, '#7a1a2a'); for (const [x, y] of [[6, 4], [12, 3], [8, 9]]) s.p(x, y, '#ffffff'); }
      s.p(13, 4, '#14101a'); reg('snapper' + f, s);
      s = mk(16, 18); const b = f ? 1 : 0;
      s.r(4, 15 - b, 3, 3, '#c22f45'); s.r(9, 15, 3, 3, '#c22f45'); s.ell(8, 11, 6, 5.4, '#e8455a'); s.ell(7.4, 10, 4.8, 4.2, '#ff7a8c'); s.disc(8, 5, 4.6, '#e8455a'); s.disc(7.6, 4.6, 3.6, '#ff7a8c'); s.disc(4.4, 1.6, 1.6, '#e8455a'); s.disc(11.6, 1.6, 1.6, '#e8455a');
      s.p(6, 4, '#14101a'); s.p(10, 4, '#14101a'); s.r(7, 6, 3, 1, '#c22f45'); s.p(5, 9, '#ffd0d6'); s.p(6, 3, '#ffd0d6'); s.r(2, 10, 2, 3, '#e8455a'); s.r(12, 10, 2, 3, '#e8455a');
      reg('gummy' + f, s);
    }
    // --- item icons ---
    I('voidShard', c => { c.poly([[7, 1], [11, 6], [8, 13], [3, 7]], '#5b34c4'); c.poly([[7, 1], [8, 13], [3, 7]], '#b884ff'); c.p(6, 4, '#ffffff'); });
    I('nullDust', c => { for (const [x, y, r] of [[5, 8, 2.4], [9, 7, 2], [7, 10, 2.2], [10, 10, 1.6]]) c.disc(x, y, r, '#8a84a0'); c.p(4, 7, '#d4d6e2'); c.p(9, 6, '#d4d6e2'); c.p(6, 3, '#b4bccc'); c.p(10, 2, '#b4bccc'); });
    I('voidEssence', c => { c.disc(7, 8, 4.6, '#2a1a3e'); c.disc(6.6, 7.6, 3.4, '#3d2a5a'); c.r(5, 7, 1, 1, '#e07bff'); c.r(8, 7, 1, 1, '#e07bff'); c.poly([[7, 1], [9, 4], [5, 4]], '#3d2a5a'); c.p(6, 6, '#b884ff'); });
    I('vine', c => { c.line(2, 12, 6, 6, '#287a32'); c.line(6, 6, 9, 9, '#287a32'); c.line(9, 9, 12, 2, '#287a32'); for (const [x, y] of [[4, 8], [8, 7], [11, 5]]) { c.ell(x, y, 1.6, 1, '#3fa84a'); } c.p(12, 2, '#7bdc69'); });
    I('emerald', c => { c.poly([[4, 2], [10, 2], [13, 6], [7, 13], [1, 6]], '#1f9a4a'); c.poly([[4, 2], [10, 2], [11, 5], [3, 5]], '#5fe08a'); c.poly([[3, 5], [7, 13], [6, 5]], '#2fbf62'); c.p(5, 3, '#d6ffe6'); });
    I('mango', c => { c.ell(7, 8, 5, 4.4, '#ff9a2e'); c.ell(6, 7, 3.6, 3, '#ffc24a'); c.ell(9.6, 9.6, 2, 1.6, '#e8455a'); c.r(7, 2, 1, 3, '#6b4129'); c.ell(9, 3, 2, 1, '#3fa84a'); c.p(5, 6, '#fff08a'); });
    I('seedPod', c => { c.ell(7, 8, 4, 5, '#3c9a3e'); c.ell(6.4, 7.4, 2.8, 3.8, '#62cc55'); c.line(7, 3, 7, 13, '#287a32'); c.p(6, 5, '#c8ff9a'); c.r(6, 1, 2, 2, '#6b4129'); });
    I('moonstone', c => { c.ell(7, 8, 5, 4.4, '#8a90a3'); c.ell(6.4, 7.4, 4, 3.4, '#dde2ec'); c.disc(5, 7, 1, '#b4bccc'); c.disc(9, 9, 1.2, '#b4bccc'); c.p(5, 6, '#ffffff'); });
    I('starShard', c => { c.poly([[7, 0], [9, 5], [14, 6], [10, 9], [11, 14], [7, 11], [3, 14], [4, 9], [0, 6], [5, 5]], '#ffd23f'); c.poly([[7, 0], [9, 5], [7, 8], [5, 5]], '#fff7c2'); c.p(7, 3, '#ffffff'); });
    I('moonberry', c => { for (const [x, y] of [[5, 8], [9, 8], [7, 5]]) { c.disc(x, y, 2.6, '#2fd6a0'); c.p(x - 1, y - 1, '#c8fff0'); } c.r(7, 1, 1, 2, '#3a8a6a'); });
    I('alienGoo', c => { c.ell(7, 9, 5, 3.6, '#3fae5a'); c.ell(6.6, 8.4, 4, 2.8, '#9eff8f'); c.disc(7, 5, 2.6, '#9eff8f'); c.p(6, 4, '#ffffff'); c.p(9, 9, '#ffffff'); c.p(4, 9, '#3fae5a'); });
    I('sugar', c => { c.poly([[2, 12], [7, 4], [12, 12]], '#f0e6d2'); c.poly([[3, 12], [7, 6], [8, 12]], '#ffffff'); for (const [x, y] of [[5, 10], [8, 9], [10, 11], [7, 7]]) c.p(x, y, '#d4d6e2'); });
    I('candyCane', c => { c.line(9, 13, 9, 5, '#ffffff'); c.line(10, 13, 10, 5, '#ffffff'); c.ell(7, 4, 3, 2.6, '#ffffff'); c.x.clearRect(5, 4, 3, 3); c.r(4, 5, 2, 3, '#ffffff'); for (const y of [6, 9, 12]) c.r(9, y, 2, 1, '#e8455a'); c.p(6, 2, '#e8455a'); c.p(4, 6, '#e8455a'); });
    I('gumdrop', c => { c.ell(7, 9, 5, 4.4, '#46b24a'); c.ell(7, 8, 4.2, 3.8, '#7bdc69'); c.p(5, 6, '#ffffff'); c.p(8, 10, '#ffffff'); c.p(10, 7, '#ffffff'); });
    I('chocolate', c => { c.r(2, 3, 10, 9, '#5c3520'); c.r(2, 3, 10, 1, '#7a4a2c'); for (const x of [5, 8]) c.r(x, 3, 1, 9, '#3a2010'); c.r(2, 7, 10, 1, '#3a2010'); c.r(3, 4, 2, 1, '#9a6440'); c.r(9, 9, 3, 3, '#e8455a'); });
    I('lollipop', c => { c.line(4, 13, 7, 8, '#ffffff'); c.disc(8.5, 5.5, 4.2, '#e8455a'); c.disc(8.5, 5.5, 3, '#ff7ab8'); c.line(6, 4, 11, 7, '#ffffff'); c.p(7, 3, '#ffffff'); });
    I('gummy', c => { c.disc(7, 9, 4, '#ffb347'); c.disc(7, 4.6, 3, '#ffb347'); c.disc(4.6, 2.4, 1.2, '#ffb347'); c.disc(9.4, 2.4, 1.2, '#ffb347'); c.p(6, 4, '#7a4a28'); c.p(8, 4, '#7a4a28'); c.p(5, 8, '#fff08a'); });
    I('voidIngot', c => { c.poly([[1, 10], [4, 5], [13, 5], [10, 10]], '#5b34c4'); c.poly([[4, 5], [13, 5], [12, 6], [5, 6]], '#b884ff'); c.r(1, 10, 9, 2, '#3f2470'); c.poly([[10, 10], [13, 5], [13, 7], [10, 12]], '#2a1a50'); c.p(6, 5, '#ffffff'); });
    I('rope', c => { c.ell(7, 8, 5, 4.4, '#a0673a'); c.ell(7, 8, 3, 2.4, '#00000000'); c.x.clearRect(5, 7, 5, 3); c.line(3, 6, 10, 11, '#c4844d'); c.line(4, 10, 11, 5, '#7a4a28'); c.line(11, 9, 13, 13, '#a0673a'); });
    I('starAlloy', c => { c.poly([[1, 10], [4, 5], [13, 5], [10, 10]], '#d4d6e2'); c.poly([[4, 5], [13, 5], [12, 6], [5, 6]], '#ffffff'); c.r(1, 10, 9, 2, '#9aa0b3'); c.poly([[10, 10], [13, 5], [13, 7], [10, 12]], '#7f8296'); c.p(6, 7, '#ffd23f'); c.p(9, 8, '#ffd23f'); c.p(7, 9, '#fff08a'); });
    I('cottonCandy', c => { c.line(7, 13, 7, 8, '#f0e6d2'); for (const [x, y, r] of [[5, 6, 3], [9, 6, 3], [7, 3.6, 3], [7, 7, 2.6]]) c.disc(x, y, r, '#ffa6d0'); c.disc(6, 4, 1.4, '#ffe0ee'); c.p(9, 5, '#ffe0ee'); });
    I('candyCake', c => { c.r(2, 6, 10, 6, '#7a4a2c'); c.r(2, 6, 10, 2, '#ffa6d0'); c.r(2, 9, 10, 1, '#5c3520'); c.r(6, 2, 1, 4, '#ffffff'); c.r(6, 2, 1, 1, '#e8455a'); for (const [x, c2] of [[3, '#7bdcff'], [9, '#ffd23f'], [11, '#7bdc69']]) c.p(x, 7, c2); });
    I('jungleStew', c => { c.ell(7, 9, 6, 3.4, '#3a6a2a'); c.ell(7, 8, 5, 2.2, '#c4844d'); c.p(5, 8, '#ff9a2e'); c.p(9, 7, '#e8455a'); c.p(7, 8, '#3fa84a'); c.r(6, 2, 1, 3, '#d4d6e2'); c.r(8, 3, 1, 2, '#d4d6e2'); });
    for (const [k, col] of [['potStar', '#ffd23f'], ['potSugar', '#ff7ab8']]) I(k, c => { c.r(6, 1, 2, 3, '#c9b08a'); c.r(5, 3, 4, 2, '#c8f1fb'); c.disc(7, 9, 4.4, '#c8f1fb'); c.disc(7, 9.4, 3.4, col); c.r(4, 8, 6, 1, col); c.p(5, 8, '#ffffff'); c.p(5, 9, '#ffffff'); c.p(8, 10, '#ffffff'); });
    // --- artifacts ---
    I('a_rift', c => { c.disc(7, 7, 6, '#c98a12'); c.disc(7, 7, 4.8, '#2a1a3e'); c.poly([[7, 2], [8.5, 7], [7, 12], [5.5, 7]], '#e07bff'); c.disc(7, 7, 1, '#ffffff'); });
    I('a_idol', c => { c.r(3, 2, 8, 11, '#2fbf62'); c.r(3, 2, 8, 2, '#5fe08a'); c.r(4, 5, 2, 2, '#14101a'); c.r(8, 5, 2, 2, '#14101a'); c.r(5, 9, 4, 1, '#14101a'); c.r(1, 4, 2, 5, '#1f9a4a'); c.r(11, 4, 2, 5, '#1f9a4a'); c.p(4, 5, '#ffd23f'); c.p(8, 5, '#ffd23f'); });
    I('a_starmap', c => { c.r(1, 2, 12, 10, '#1d2050'); c.r(1, 2, 12, 1, '#c9b08a'); c.r(1, 11, 12, 1, '#c9b08a'); c.line(3, 9, 6, 5, '#8a93c8'); c.line(6, 5, 10, 7, '#8a93c8'); for (const [x, y] of [[3, 9], [6, 5], [10, 7], [9, 4]]) c.p(x, y, '#ffd23f'); });
    I('a_candy', c => { c.disc(4.5, 5, 3, '#ff7ab8'); c.disc(9.5, 5, 3, '#ff7ab8'); c.poly([[1.6, 6], [12.4, 6], [7, 12]], '#ff7ab8'); c.line(3, 4, 6, 10, '#ffffff'); c.line(8, 3, 11, 7, '#ffffff'); c.p(4, 3, '#ffffff'); });
    // --- wands ---
    for (const [k, a, b] of [['rift', '#f2c2ff', '#a02ad6'], ['thorn', '#c8ff9a', '#3c9a3e'], ['star', '#fff7c2', '#ffd23f'], ['sugar', '#ffe0ee', '#ff7ab8']]) I('wand_' + k, c => { c.line(3, 12, 9, 6, '#7a4a28'); c.line(4, 12, 10, 6, '#a0673a'); if (k === 'star') { c.poly([[10.5, 0], [12, 3], [14, 3.6], [12.4, 5.4], [13, 8], [10.5, 6.6], [8, 8], [8.6, 5.4], [7, 3.6], [9, 3]], b); c.p(10, 3, a); } else { c.disc(10.5, 3.5, 2.6, b); c.disc(10, 3, 1.6, a); } c.p(12, 1, '#ffffff'); c.p(13, 5, a); if (k === 'thorn') { c.p(6, 8, '#3c9a3e'); c.p(8, 10, '#3c9a3e'); } if (k === 'sugar') { c.p(5, 11, '#e8455a'); c.p(7, 9, '#e8455a'); } });
    // --- structures ---
    // Void Forge
    s = mk(32, 34); s.r(2, 14, 28, 20, '#221a36'); s.r(2, 14, 28, 2, '#3a2c58'); for (let y = 18; y < 34; y += 5) for (let x = (y % 2) * 3 + 2; x < 28; x += 7) s.r(x, y, 6, 3, '#2a2040'); s.r(9, 20, 14, 10, '#0c0818'); s.r(10, 22, 12, 7, '#6a3ac0'); s.r(12, 24, 8, 4, '#e07bff'); s.r(14, 25, 4, 2, '#ffffff'); s.poly([[4, 14], [9, 3], [12, 14]], '#3f2470'); s.poly([[20, 14], [24, 1], [28, 14]], '#3f2470'); s.poly([[9, 3], [12, 14], [10, 14]], '#5b34c4'); s.poly([[24, 1], [28, 14], [26, 14]], '#5b34c4'); s.p(9, 6, '#e07bff'); s.p(24, 4, '#e07bff'); reg('voidForge', s);
    // Jungle Hut
    s = mk(32, 34); for (const x of [4, 26]) s.r(x, 22, 3, 12, '#6b4129'); s.r(4, 16, 25, 14, '#a0673a'); for (let x = 5; x < 29; x += 3) s.r(x, 16, 1, 14, '#8a5a3c'); s.r(13, 22, 7, 8, '#3a2010'); s.poly([[0, 18], [16, 2], [32, 18]], '#c9a040'); s.poly([[0, 18], [16, 2], [16, 18]], '#e0c060'); for (let x = 2; x < 32; x += 4) s.r(x, 17, 2, 3, '#a08030'); s.line(4, 18, 4, 25, '#3fa84a'); s.line(28, 18, 29, 24, '#3fa84a'); s.ell(5, 24, 1.6, 1, '#3fa84a'); s.r(22, 22, 4, 4, '#ffd23f'); s.r(22, 23, 4, 1, '#6b4129'); reg('junglehut', s);
    // Moon Lab
    s = mk(32, 34); s.r(3, 16, 26, 18, '#9aa0b3'); s.r(3, 16, 26, 2, '#b4bccc'); s.ell(16, 16, 13, 12, '#dde2ec'); s.ell(15, 14, 10, 9, '#eef3ff'); s.r(3, 16, 26, 1, '#6a6e82'); s.r(12, 24, 8, 10, '#4a4d5e'); s.r(13, 25, 6, 9, '#8fe6fb'); s.r(5, 20, 5, 5, '#ffe27a'); s.r(22, 20, 5, 5, '#ffe27a'); s.r(15, 1, 2, 6, '#7f8296'); s.disc(16, 1, 1.6, '#e8455a'); s.disc(10, 9, 1.4, '#ffffff'); reg('moonLab', s);
    // Candy Kitchen
    s = mk(32, 36); s.r(3, 14, 26, 22, '#7a4a2c'); for (let y = 16; y < 36; y += 4) s.r(3, y, 26, 1, '#5c3520'); s.poly([[0, 16], [16, 2], [32, 16]], '#ffa6d0'); s.poly([[0, 16], [16, 2], [16, 16]], '#ffc2dc'); for (let x = 2; x < 32; x += 6) { s.disc(x, 16, 2, '#ffffff'); } s.r(12, 24, 8, 12, '#ff7ab8'); s.r(13, 25, 6, 11, '#e8455a'); s.disc(16, 9, 3, '#e8455a'); s.disc(16, 9, 2, '#ffd0d6'); s.r(5, 20, 5, 5, '#7bdcff'); s.r(22, 20, 5, 5, '#7bdcff'); s.r(5, 22, 5, 1, '#ffffff'); s.r(22, 22, 5, 1, '#ffffff'); s.r(24, 0, 4, 8, '#ffffff'); for (const y of [1, 4, 7]) s.r(24, y, 4, 1, '#e8455a'); reg('candyKitchen', s);
    // Waystone
    s = mk(16, 28); s.ell(8, 26, 7, 2, '#4a4d5e'); s.poly([[3, 26], [4, 5], [8, 1], [12, 5], [13, 26]], '#7f8296'); s.poly([[4, 26], [4, 5], [8, 1], [8, 26]], '#a9abbd'); s.poly([[8, 7], [10, 11], [8, 15], [6, 11]], '#4fb0ea'); s.poly([[8, 8], [9, 11], [8, 14], [7, 11]], '#8fe6fb'); for (const y of [18, 21]) s.r(5, y, 6, 1, '#5e6074'); s.p(8, 11, '#ffffff'); reg('waystone', s);
    // lights
    s = mk(10, 26); s.r(4, 8, 2, 17, '#6b4129'); s.r(4, 8, 1, 17, '#8a5a3c'); s.r(2, 3, 6, 6, '#c9a040'); s.r(2, 3, 6, 1, '#e0c060'); s.line(2, 6, 7, 6, '#7a4a28'); s.r(3, 0, 4, 3, '#ffb347'); s.r(4, -1, 2, 2, '#fff08a'); reg('tikiTorch', s);
    s = mk(12, 24); s.r(5, 10, 2, 13, '#7f8296'); s.ell(6, 23, 4, 1.4, '#4a4d5e'); s.r(2, 2, 8, 9, '#4a4d5e'); s.r(3, 3, 6, 7, '#fff4b8'); s.poly([[6, 3.6], [7, 6], [9, 6.4], [7.4, 7.6], [8, 9.6], [6, 8.4], [4, 9.6], [4.6, 7.6], [3, 6.4], [5, 6]], '#ffd23f'); s.r(1, 1, 10, 1, '#6a6e82'); reg('starLamp', s);
    s = mk(12, 24); s.r(5, 10, 2, 13, '#ffffff'); s.r(5, 10, 1, 13, '#e6e1ee'); s.disc(6, 6, 5.4, '#e8455a'); s.disc(6, 6, 4.2, '#ff9ad0'); s.line(3, 4, 9, 8, '#ffffff'); s.line(3, 8, 9, 4, '#ffffff'); s.p(4, 4, '#ffffff'); reg('candyLamp', s);
    s = mk(14, 30); s.ell(7, 28, 6, 1.6, '#221a36'); s.poly([[2, 28], [4, 6], [7, 0], [10, 6], [12, 28]], '#2a2040'); s.poly([[3, 28], [4, 6], [7, 0], [7, 28]], '#3f2470'); for (const y of [9, 15, 21]) { s.r(6, y, 2, 3, '#b884ff'); s.p(6, y, '#ffffff'); } reg('voidObelisk', s);
    // puzzle pieces
    for (const [n, on] of [['riftPlate', 0], ['riftPlateOn', 1]]) { const c = mk(16, 10); c.ell(8, 6, 7.4, 3.6, '#221a36'); c.ell(8, 5, 6.4, 3, on ? '#a02ad6' : '#3a2c58'); c.ell(8, 5, 3.6, 1.6, on ? '#f2c2ff' : '#4f3c78'); if (on) { c.p(4, 4, '#ffffff'); c.p(11, 6, '#ffffff'); } reg(n, c); }
    const COL = ['#ffd23f', '#e8455a', '#4fb0ea', '#7bdc69'], DK = ['#c98a12', '#a82a3c', '#2f6ea6', '#3c9a3e'];
    COL.forEach((col, v) => {
      let c = mk(14, 26); c.r(2, 4, 10, 21, '#6b4129'); c.r(2, 4, 3, 21, '#8a5a3c'); c.r(1, 2, 12, 3, '#4a2a18'); c.r(3, 7, 8, 7, col); c.r(4, 9, 2, 2, '#14101a'); c.r(8, 9, 2, 2, '#14101a'); c.r(5, 12, 4, 1, '#14101a'); c.r(3, 16, 8, 2, DK[v]); c.r(3, 20, 8, 1, DK[v]); c.p(4, 8, '#ffffff'); reg('totem' + v, c);
      c = mk(14, 26); c.r(3, 12, 8, 13, '#9aa0b3'); c.r(3, 12, 3, 13, '#b4bccc'); c.r(2, 10, 10, 2, '#6a6e82'); c.ell(7, 25, 6, 1.4, '#6a6e82'); c.disc(7, 5, 4.4, DK[v]); c.disc(6.6, 4.6, 3.4, col); c.p(5, 3, '#ffffff'); if (v === 2) c.ell(7, 5, 6.6, 1.2, '#dde2ec'); reg('planet' + v, c);
      c = mk(14, 26); c.r(4, 16, 6, 9, '#e8455a'); c.r(4, 16, 2, 9, '#ff7a8c'); c.r(6, 20, 2, 2, '#7a1a2a'); c.r(3, 24, 8, 2, '#a82a3c'); c.disc(7, 9, 5.4, '#c8f1fb'); c.disc(7, 9, 4.4, '#e6fbff'); for (const [x, y] of [[5, 8], [8, 7], [7, 11], [9, 10], [5, 11]]) c.disc(x, y, 1.2, col); c.p(4, 6, '#ffffff'); c.r(5, 3, 4, 1, '#a82a3c'); reg('gumball' + v, c);
    });
    s = mk(16, 22); s.r(7, 10, 2, 12, '#6b4129'); s.r(1, 2, 14, 10, '#a0673a'); s.r(1, 2, 14, 1, '#c4844d'); s.r(2, 3, 12, 8, '#c9a070'); s.r(1, 11, 14, 1, '#6b4129'); reg('puzzleSign', s);
  }

  // ---------- round 12: bugs and jars, home, drill, meat ----------
  function round12() {
    const I = (name, fn) => { const c = mk(14, 14, 0); fn(c); reg('i_' + name, c); };
    const K = '#14101a';
    // bugs (tiny, two frames)
    const BF = { pink: ['#ff7ab8', '#ffc2dc'], blue: ['#4fb0ea', '#b8ecff'], gold: ['#ffb347', '#ffe27a'] };
    for (const [n, [a, b]] of Object.entries(BF)) for (let f = 0; f < 2; f++) {
      const c = mk(10, 8, 0);
      if (f) { c.r(1, 2, 3, 3, a); c.r(6, 2, 3, 3, a); c.p(2, 3, b); c.p(7, 3, b); } else { c.r(0, 0, 4, 4, a); c.r(6, 0, 4, 4, a); c.r(1, 4, 3, 2, b); c.r(6, 4, 3, 2, b); c.p(1, 1, b); c.p(8, 1, b); }
      c.r(4, 1, 2, 5, K); c.p(4, 0, K); c.p(5, 0, K); reg(`bfly_${n}${f}`, c);
    }
    for (let f = 0; f < 2; f++) {
      let c = mk(10, 8, 0);
      c.ell(5, 5, 3.4, 2, '#ffd23f'); c.r(4, 3, 1, 4, K); c.r(6, 3, 1, 4, K); c.disc(8.4, 4.4, 1.4, K); c.p(1, 5, K);
      if (f) { c.ell(4, 1.6, 2, 1.2, 'rgba(220,240,255,.9)'); c.ell(6.5, 1.6, 2, 1.2, 'rgba(220,240,255,.9)'); } else { c.ell(4, 2.4, 2.4, 1, 'rgba(220,240,255,.9)'); }
      reg('wasp' + f, c);
      c = mk(9, 7, 0);
      for (const x of [1, 3, 5]) { c.p(x, f ? 6 : 5, K); c.p(x + 2, f ? 5 : 6, K); }
      c.ell(4.5, 3.4, 3.4, 2.6, '#2f6ea6'); c.ell(4.2, 2.8, 2.2, 1.6, '#4fb0ea'); c.line(4, 1, 4, 6, '#1c3a5e'); c.disc(8, 3.4, 1.2, K); c.p(3, 2, '#c8f0ff');
      reg('beetle' + f, c);
    }
    // jars
    const jar = (c, fill) => { c.r(4, 1, 6, 2, '#a0673a'); c.r(3, 3, 8, 10, '#bfe9f5'); c.r(4, 4, 6, 8, '#e6f8fd'); if (fill) fill(c); c.r(4, 4, 1, 6, '#ffffff'); c.r(3, 12, 8, 1, '#8fcfe2'); };
    I('jar', c => jar(c));
    I('jarButterfly', c => jar(c, c => { c.r(5, 6, 2, 3, '#ff7ab8'); c.r(8, 6, 2, 3, '#ff7ab8'); c.r(7, 6, 1, 4, K); }));
    I('jarWasp', c => jar(c, c => { c.ell(7, 8, 2.4, 1.4, '#ffd23f'); c.p(6, 7, K); c.p(8, 7, K); c.ell(7, 6, 1.6, .8, '#ffffff'); }));
    I('jarBeetle', c => jar(c, c => { c.ell(7, 9, 2.4, 1.8, '#2f6ea6'); c.p(7, 8, '#4fb0ea'); c.p(7, 11, K); }));
    I('jarFirefly', c => jar(c, c => { c.disc(7, 8, 2.4, '#e8ffb0'); c.disc(7, 8, 1.2, '#ffffff'); c.p(5, 6, '#d2ff8c'); c.p(9, 10, '#d2ff8c'); }));
    I('meat', c => { c.ell(7, 8, 5, 3.6, '#e05a6a'); c.ell(6.4, 7.4, 3.6, 2.4, '#ff8a96'); c.r(10, 4, 3, 2, '#f0e6d2'); c.disc(12, 4, 1.2, '#f0e6d2'); c.p(5, 7, '#ffffff'); });
    I('lureFeed', c => { c.poly([[3, 6], [11, 6], [12, 13], [2, 13]], '#c4a46a'); c.poly([[3, 6], [7, 6], [7, 13], [2, 13]], '#d8bc84'); c.r(4, 4, 6, 2, '#a07a3a'); c.r(5, 2, 4, 2, '#ffd23f'); c.p(6, 1, '#fff08a'); c.p(8, 2, '#e8c050'); c.r(6, 9, 3, 2, '#8a6a30'); });
    I('lureSweet', c => { c.ell(7, 9, 5, 4.4, '#ff9ad8'); c.ell(6.4, 8.4, 3.6, 3, '#ffc8ec'); c.r(4, 3, 6, 2, '#c97ab0'); c.r(5, 2, 4, 1, '#ffd23f'); c.p(5, 7, '#ffffff'); c.r(9, 4, 1, 3, '#ffd23f'); c.p(10, 7, '#ffd23f'); });
    I('lureStink', c => { c.ell(7, 9, 5.4, 4, '#6a7a3a'); c.ell(6.4, 8.4, 4, 2.8, '#8a9a4a'); c.r(5, 4, 4, 2, '#4a5a28'); c.p(6, 3, '#4a5a28'); for (const [x, y] of [[2, 3], [11, 2], [12, 5]]) c.p(x, y, '#120b18'); c.line(3, 1, 4, 4, '#9eff8f'); c.line(10, 0, 9, 3, '#9eff8f'); });
    I('rawChicken', c => { c.ell(6.6, 8, 5, 4, '#f2b8a0'); c.ell(6, 7.4, 3.6, 2.6, '#ffd8c8'); c.r(10, 4, 3, 2, '#f0e6d2'); c.disc(12.4, 3.6, 1.3, '#f0e6d2'); c.p(4, 7, '#ffffff'); });
    I('wings', c => { for (const [x, y] of [[4, 8], [9, 6]]) { c.ell(x, y, 3.4, 2.4, '#a0562e'); c.ell(x - .4, y - .4, 2.4, 1.6, '#d8743a'); c.r(x + 2, y - 3, 2, 2, '#f0e6d2'); } c.p(3, 7, '#ffb347'); c.p(8, 5, '#ffb347'); });
    I('nuggets', c => { for (const [x, y] of [[4, 9], [9, 9], [6.5, 5]]) { c.ell(x, y, 2.8, 2.2, '#c98a12'); c.ell(x - .3, y - .4, 2, 1.4, '#ffd23f'); c.p(x - 1, y - 1, '#fff08a'); } });
    I('pumpkinFries', c => { c.poly([[3, 7], [11, 7], [10, 13], [4, 13]], '#e8455a'); c.r(4, 8, 6, 1, '#ff7a8c'); for (const [x, h] of [[4, 5], [6, 6], [8, 4], [10, 5]]) c.r(x, 7 - h, 1, h, '#ff9a3a'); for (const x of [5, 7, 9]) c.r(x, 2, 1, 5, '#ffb347'); });
    I('crispyShrooms', c => { for (const [x, y] of [[4, 8], [9, 9], [7, 5]]) { c.ell(x, y, 2.8, 2, '#b8782a'); c.ell(x, y - .5, 2, 1.2, '#e0a84a'); c.r(x - .5, y + 1, 1, 2, '#f0e6d2'); } });
    I('cheeseSticks', c => { for (const [x, y] of [[2, 4], [4, 7], [6, 10]]) { c.r(x, y, 8, 3, '#b8782a'); c.r(x, y, 8, 1, '#e0a84a'); c.r(x + 7, y, 2, 3, '#ffd23f'); c.p(x + 8, y + 1, '#fff08a'); } });
    I('steak', c => { c.ell(7, 8, 5.4, 3.8, '#7a3a1e'); c.ell(6.8, 7.6, 4.2, 2.8, '#a0562e'); c.line(4, 7, 9, 9, '#5c2a14'); c.line(5, 9, 10, 7, '#5c2a14'); c.p(5, 6, '#d88a54'); });
    I('drill', c => { c.r(1, 5, 6, 5, '#e0a800'); c.r(1, 5, 6, 1, '#ffd23f'); c.r(2, 9, 3, 4, '#5e6074'); c.poly([[7, 5], [13, 7.5], [7, 10]], '#c3c7d6'); c.line(8, 6, 10, 9, '#7f8296'); c.line(10, 6, 12, 8, '#7f8296'); c.p(3, 7, '#14101a'); });
    // bed (1x2, headboard at the top)
    let s = mk(16, 34);
    s.r(1, 0, 14, 5, '#7a4a28'); s.r(2, 1, 12, 3, '#a0673a'); s.r(1, 4, 14, 28, '#7a4a28'); s.r(2, 5, 12, 26, '#f0e6d2');
    s.r(3, 6, 10, 5, '#ffffff'); s.r(3, 10, 10, 1, '#dcd6e8'); s.r(2, 13, 12, 18, '#5b34c4'); s.r(2, 13, 12, 2, '#7a52e6'); for (let y = 17; y < 31; y += 4) s.r(2, y, 12, 1, '#4a28a8'); s.r(1, 31, 2, 3, '#5c3520'); s.r(13, 31, 2, 3, '#5c3520');
    reg('bed', s);
    // storage crate and vault
    s = mk(16, 18); s.r(1, 3, 14, 14, '#a0673a'); s.r(1, 3, 14, 2, '#c4844d'); s.r(1, 9, 14, 1, '#7a4a28'); s.line(2, 5, 14, 16, '#7a4a28'); s.line(14, 5, 2, 16, '#7a4a28'); for (const [x, y] of [[1, 3], [14, 3], [1, 16], [14, 16]]) s.r(x, y, 1, 1, '#7f8296'); s.r(6, 8, 4, 3, '#7f8296'); s.p(7, 9, '#14101a'); reg('crate', s);
    s = mk(32, 30); s.r(2, 4, 28, 26, '#5e6074'); s.r(2, 4, 28, 3, '#7f8296'); s.r(4, 8, 24, 20, '#4a4d5e'); s.r(4, 8, 24, 1, '#6a6e82'); s.disc(16, 18, 6, '#7f8296'); s.disc(16, 18, 4.6, '#c3c7d6'); s.disc(16, 18, 1.6, '#4a4d5e'); for (let a = 0; a < 6; a++) s.p(Math.round(16 + Math.cos(a) * 4), Math.round(18 + Math.sin(a) * 4), '#4a4d5e'); s.r(25, 13, 2, 10, '#ffd23f'); s.r(25, 13, 1, 10, '#fff08a'); s.r(3, 28, 4, 2, '#383b4c'); s.r(25, 28, 4, 2, '#383b4c'); reg('vault', s);
    // bug decor
    s = mk(12, 24); s.r(5, 11, 2, 12, '#5c3520'); s.ell(6, 23, 4, 1.2, '#3a2010'); s.r(2, 2, 8, 10, '#bfe9f5'); s.r(3, 3, 6, 8, '#eafff0'); s.disc(6, 7, 2.6, '#e8ffb0'); s.disc(6, 7, 1.2, '#ffffff'); s.r(2, 0, 8, 2, '#7f8296'); s.r(3, 3, 1, 6, '#ffffff'); reg('fireflyJar', s);
    s = mk(16, 18); s.r(1, 14, 14, 3, '#7a4a28'); s.r(2, 3, 12, 11, '#bfe9f5'); s.r(3, 4, 10, 9, '#f4fcff'); s.r(1, 2, 14, 1, '#7a4a28'); for (const [x, y, c2] of [[4, 6, '#ff7ab8'], [9, 8, '#4fb0ea']]) { s.r(x, y, 2, 2, c2); s.r(x + 3, y, 2, 2, c2); s.r(x + 2, y, 1, 3, K); } s.r(3, 4, 1, 8, '#ffffff'); reg('butterflyJar', s);
    s = mk(32, 18); s.r(1, 13, 30, 4, '#7a4a28'); s.r(2, 3, 28, 10, '#bfe9f5'); s.r(3, 4, 26, 8, '#e6f8fd'); s.r(3, 10, 26, 2, '#8a5a3c'); s.r(6, 7, 1, 3, '#3fa84a'); s.r(5, 6, 3, 1, '#62cc55'); s.r(22, 6, 1, 4, '#3fa84a'); s.r(21, 7, 3, 1, '#62cc55');
    for (const [x, y] of [[11, 9], [16, 10]]) { s.ell(x, y, 1.8, 1.2, '#2f6ea6'); s.p(x, y - 1, '#4fb0ea'); } s.ell(25, 6, 1.6, 1, '#ffd23f'); s.p(24, 6, K); s.r(3, 4, 1, 6, '#ffffff'); s.r(1, 2, 30, 1, '#7a4a28'); reg('terrarium', s);
    // round 16: homes for travellers, the shovel, and what it digs up
    s = mk(32, 28); // tent
    s.poly([[2, 27], [16, 3], [30, 27]], '#e8455a'); s.poly([[2, 27], [16, 3], [16, 27]], '#ff7a8c'); s.poly([[10, 27], [16, 12], [22, 27]], '#5c1a2a'); s.poly([[13, 27], [16, 16], [16, 27]], '#7a2a3a');
    s.line(16, 3, 16, 0, '#7a4a28'); s.r(16, 0, 4, 2, '#ffd23f'); s.line(2, 27, 0, 27, '#7a4a28'); s.line(30, 27, 32, 27, '#7a4a28'); for (const x of [6, 26]) s.r(x, 24, 1, 3, '#ffffff');
    reg('tent', s);
    s = mk(32, 36); // house
    s.r(3, 16, 26, 20, '#f0e6d2'); s.r(3, 16, 26, 2, '#dcd2be'); for (let y = 20; y < 36; y += 4) s.r(3, y, 26, 1, '#e2d6c0');
    s.poly([[0, 17], [16, 2], [32, 17]], '#c22f45'); s.poly([[0, 17], [16, 2], [16, 17]], '#e8455a'); for (let i = 0; i < 4; i++) s.line(3 + i * 4, 15 - i * 3, 29 - i * 4, 15 - i * 3, '#a82a3c');
    s.r(13, 25, 7, 11, '#7a4a28'); s.r(14, 26, 5, 10, '#a0673a'); s.p(18, 31, '#ffd23f');
    for (const x of [5, 22]) { s.r(x, 21, 6, 6, '#7a4a28'); s.r(x + 1, 22, 4, 4, '#8fe6fb'); s.p(x + 1, 22, '#ffffff'); s.r(x + 3, 22, 1, 4, '#7a4a28'); }
    s.r(23, 4, 4, 9, '#7f8296'); s.r(23, 4, 4, 1, '#a9abbd');
    reg('house', s);
    // round 17: lighthouse and power plant
    s = mk(20, 46); // lighthouse
    s.r(1, 40, 18, 6, '#7f8296'); s.r(1, 40, 18, 1, '#a9abbd'); s.r(3, 42, 3, 2, '#6b6e80'); s.r(12, 43, 4, 2, '#6b6e80');
    for (let y = 15; y < 40; y++) { const half = Math.round(5 + (y - 15) / 25 * 2), band = Math.floor((y - 15) / 6) % 2; s.r(10 - half, y, half * 2, 1, band ? '#ffffff' : '#e8455a'); s.r(10 - half, y, 2, 1, band ? '#dcdce6' : '#c22f45'); }
    s.r(8, 33, 4, 7, '#4a2f1e'); s.p(9, 33, '#6b4129');
    s.r(7, 22, 2, 3, '#2a1a3e'); s.r(11, 28, 2, 3, '#2a1a3e');
    s.r(2, 13, 16, 2, '#3e3a4c'); s.r(3, 11, 1, 2, '#3e3a4c'); s.r(16, 11, 1, 2, '#3e3a4c');
    s.r(5, 5, 10, 8, '#3e3a4c'); s.r(6, 6, 8, 6, '#fff3b0'); s.r(9, 6, 2, 6, '#ffd23f'); s.p(6, 6, '#ffffff');
    s.poly([[4, 5], [10, 0], [16, 5]], '#c22f45'); s.poly([[4, 5], [10, 0], [10, 5]], '#e8455a'); s.p(10, 0, '#ffd23f');
    reg('lighthouse', s);
    s = mk(34, 38); // a traveller's shop: a little storefront with a striped awning and a hanging sign
    s.r(2, 14, 30, 24, '#e8dcc4'); s.r(2, 14, 30, 2, '#d0c4ac'); for (let y = 18; y < 38; y += 4) s.r(2, y, 30, 1, '#ddd0b8');
    s.poly([[0, 15], [4, 4], [30, 4], [34, 15]], '#5c3820'); s.r(4, 3, 26, 2, '#7a4a28');
    for (let i = 0; i < 6; i++) s.poly([[1 + i * 5.5, 22], [3 + i * 5.5, 15], [8.5 + i * 5.5, 15], [6.5 + i * 5.5, 22]], i % 2 ? '#fefefe' : '#e8455a');
    s.r(1, 15, 32, 1, '#5c3820'); for (let i = 0; i < 6; i++) s.disc(3.8 + i * 5.5, 22, 2.2, i % 2 ? '#fefefe' : '#e8455a');
    s.r(4, 25, 13, 9, '#7a4a28'); s.r(5, 26, 11, 7, '#8fe6fb'); s.r(5, 26, 11, 1, '#ffffff'); s.r(10, 26, 1, 7, '#7a4a28'); s.r(5, 29, 11, 1, '#7a4a28');
    s.r(20, 24, 9, 14, '#6b4129'); s.r(21, 25, 7, 13, '#8a5a3c'); s.p(26, 31, '#ffd23f'); s.r(19, 37, 11, 1, '#5c3820');
    s.r(11, 0, 12, 7, '#7a4a28'); s.r(12, 1, 10, 5, '#c9a070'); s.r(13, 0, 1, 1, '#5c3820'); s.r(20, 0, 1, 1, '#5c3820');
    reg('shop', s);
    s = mk(34, 30); // notice board: a little roofed corkboard on two posts, covered in pinned notes
    s.r(4, 12, 3, 18, '#6b4129'); s.r(27, 12, 3, 18, '#6b4129'); s.poly([[1, 9], [17, 1], [33, 9]], '#c22f45'); s.poly([[1, 9], [17, 1], [17, 9]], '#e8455a'); s.r(1, 9, 32, 2, '#7a4a28');
    s.r(3, 11, 28, 13, '#7a4a28'); s.r(4, 12, 26, 11, '#c4844d'); for (const [x, y] of [[6, 13], [12, 15], [19, 13], [25, 14], [9, 18], [22, 18]]) { s.r(x, y, 5, 4, ['#f4eefc', '#fff08a', '#c8f0ff', '#ffc8ec'][(x + y) % 4]); s.p(x + 2, y, '#e8455a'); s.r(x + 1, y + 2, 3, 1, '#9a8aa8'); }
    reg('notice', s);
    s = mk(18, 22); // air fryer: a rounded black box, a basket drawer with a handle, a dial and a little screen
    s.r(2, 3, 14, 18, '#2a2438'); s.r(1, 5, 16, 14, '#2a2438'); s.r(3, 2, 12, 2, '#3e3a4c'); s.r(3, 4, 12, 1, '#4f4a5e');
    s.r(4, 6, 10, 4, '#14101a'); s.r(5, 7, 4, 2, '#7fe8ff'); s.p(11, 8, '#ff5a2e'); s.p(13, 8, '#7bdc69');
    s.r(3, 11, 12, 8, '#3e3a4c'); s.r(3, 11, 12, 1, '#5c566e'); s.r(6, 13, 6, 2, '#14101a'); s.r(7, 13, 4, 1, '#9aa0b3'); s.r(4, 18, 10, 1, '#14101a');
    s.r(2, 21, 3, 1, '#14101a'); s.r(13, 21, 3, 1, '#14101a');
    reg('airFryer', s);
    s = mk(32, 34); // power plant
    s.r(23, 1, 6, 16, '#8a8fa3'); s.r(23, 1, 6, 1, '#a9abbd'); s.r(23, 5, 6, 2, '#e8455a'); s.r(27, 2, 2, 15, '#6b6f80');
    s.r(2, 13, 28, 21, '#6b6f80'); s.r(2, 13, 28, 2, '#8a8fa3'); for (let y = 17; y < 34; y += 4) for (let x = 2 + (y % 8 ? 0 : 3); x < 30; x += 6) s.r(x, y, 5, 1, '#5c5f70');
    s.r(4, 18, 8, 7, '#2a2438'); s.poly([[9, 18], [5, 22], [8, 22], [6, 25], [11, 20], [8, 20], [10, 18]], '#ffd23f');
    s.r(20, 19, 7, 4, '#2a2438'); s.r(21, 20, 5, 2, '#7fe8ff'); s.r(14, 26, 6, 8, '#3e3a4c'); s.r(15, 27, 4, 7, '#4f4a5e');
    s.r(3, 9, 2, 4, '#9aa0b3'); s.r(7, 9, 2, 4, '#9aa0b3'); s.r(2, 8, 8, 1, '#c9ccd8');
    reg('powerplant', s);
    // shields: a heater shape with a rim, a face colour and a boss in the middle
    const SH = { wood: ['#8a5a3c', '#c4844d', '#ffd23f', '#5c3820'], iron: ['#7f8296', '#c9ccd8', '#ffffff', '#5c5f70'], gold: ['#c99a1a', '#ffd23f', '#fff08a', '#8a6410'], crystal: ['#4fb0ea', '#8fe6fb', '#ffffff', '#2f6ea6'], void: ['#4a2a80', '#8a5cf6', '#e8d9ff', '#2a1a50'] };
    for (const [k, [rim, face, boss, dark]] of Object.entries(SH)) I('shield_' + k, c => {
      c.poly([[2, 1], [12, 1], [12, 7], [7, 13], [2, 7]], rim);
      c.poly([[3, 2], [11, 2], [11, 7], [7, 11.5], [3, 7]], face);
      c.poly([[7, 2], [11, 2], [11, 7], [7, 11.5]], dark); c.poly([[7, 2], [11, 2], [11, 7], [7, 11.5]], face); c.line(7, 2, 7, 11, dark);
      if (k === 'wood') { c.line(5, 2, 5, 9, dark); c.line(9, 2, 9, 9, dark); }
      c.r(6, 5, 3, 3, boss); c.p(6, 5, '#ffffff'); c.p(3, 2, '#ffffff');
    });
    I('beeVeil', c => { c.ell(7, 5, 6, 2.2, '#e8d9b0'); c.ell(7, 4.4, 4, 2.4, '#f4ead0'); c.r(2, 6, 11, 6, '#ffffff'); for (let y = 7; y < 12; y += 2) c.r(2, y, 11, 1, '#d8d8e6'); for (let x = 3; x < 13; x += 2) c.r(x, 6, 1, 6, '#e8e8f2'); c.r(5, 9, 5, 1, '#ffd23f'); c.p(10, 3, '#ffd23f'); });
    I('shovel', c => { c.line(3, 2, 8, 7, '#7a4a28'); c.line(4, 2, 9, 7, '#a0673a'); c.r(2, 1, 3, 1, '#7a4a28'); c.poly([[8, 6], [12, 9], [11, 13], [7, 12], [6, 8]], '#9aa0b3'); c.poly([[8, 6], [12, 9], [9, 10]], '#dde2ec'); });
    I('fossil', c => { c.ell(7, 7.5, 5.6, 5, '#c9b08a'); c.ell(6.6, 7, 4.6, 4, '#e0caa0'); for (let a = 0; a < 6.3; a += .7) c.p(Math.round(7 + Math.cos(a) * (1 + a * .45)), Math.round(7 + Math.sin(a) * (1 + a * .45)), '#7a6a4a'); });
    I('magma', c => { c.ell(7, 8, 5, 4.4, '#7a1a0a'); c.ell(6.6, 7.4, 4, 3.4, '#e8451a'); c.disc(6, 6.4, 1.6, '#ffb347'); c.p(5, 6, '#fff08a'); c.p(9, 9, '#ffb347'); });
  }

  // ---------------- found structures look different in every land ----------------
  // each puzzle piece is redrawn in the land's own material, with a touch of that land (snow, sand, moss, lava...)
  const MATS = {
    grass: ['#3e4a3a', '#5a6a52', '#7a8a6e', '#a4b494'], desert: ['#7a5a34', '#a07a48', '#c89c64', '#ecd2a0'], winter: ['#3e5a7a', '#6a9ac0', '#9ac8e8', '#dcf2ff'],
    gloom: ['#241e2e', '#3a3046', '#54465e', '#766884'], volcano: ['#1d1418', '#35262a', '#4e322e', '#6e4436'], jungle: ['#34442a', '#52623a', '#72824a', '#9aa66a'],
    space: ['#363e52', '#58627a', '#8690a8', '#c4ccdc'], void: ['#1a1230', '#2c1d48', '#46297a', '#6a4ab0'], candy: ['#b86a9e', '#e08ac4', '#ffb4e0', '#ffe4f4'],
  };
  const hex3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function landSkin(src, b) {
    const pad = 3, w = src.width, h = src.height + pad, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(src, 0, pad);
    const im = x.getImageData(0, 0, w, h), d = im.data, ramp = MATS[b].map(hex3), out = hex3(OUT), top = new Array(w).fill(-1), bot = new Array(w).fill(-1);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const i = (yy * w + xx) * 4; if (d[i + 3] < 20) continue;
      if (top[xx] < 0) top[xx] = yy; bot[xx] = yy;
      const r = d[i], g = d[i + 1], bl = d[i + 2], mx = Math.max(r, g, bl), mn = Math.min(r, g, bl);
      if (Math.abs(r - out[0]) + Math.abs(g - out[1]) + Math.abs(bl - out[2]) < 30) continue; // keep the outline
      if (mx - mn > 46) continue;                                                             // keep coloured bits (glows, gems, wood)
      const L = (r * .3 + g * .59 + bl * .11) / 255, k = Math.min(3, Math.floor(L * 4.2)), col = ramp[k];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2];
    }
    x.putImageData(im, 0, 0);
    const P = (px, py, col) => { if (px >= 0 && px < w && py >= 0 && py < h) { x.fillStyle = col; x.fillRect(px, py, 1, 1); } };
    for (let xx = 1; xx < w - 1; xx++) {
      const t = top[xx], bt = bot[xx]; if (t < 0) continue; const n = (xx * 7919) % 11;
      if (b === 'winter') { P(xx, t, '#ffffff'); P(xx, t - 1, '#f4faff'); if (n < 3) P(xx, t + 1, '#ffffff'); if (n === 5) { P(xx, t + 2, '#c8f0ff'); P(xx, t + 3, '#c8f0ff'); } }
      if (b === 'grass' && n < 6) { P(xx, t, '#5fae4a'); if (n < 2) P(xx, t + 1, '#3f8a3a'); }
      if (b === 'jungle' && n < 3) for (let k = 0; k < 2 + n * 2; k++) P(xx, t + k, k % 2 ? '#3f8a3a' : '#5fae4a');
      if (b === 'gloom' && n < 2) { P(xx, t, '#5a8a4a'); if (n === 0) P(xx, t + 3, '#9eff8f'); }
      if (b === 'desert' && bt > 0) { P(xx, bt, '#ecd2a0'); if (n < 5) P(xx, bt - 1, '#e0c088'); }
      if (b === 'volcano' && n === 3) { P(xx, t + 3, '#ff7a2e'); P(xx, t + 4, '#ffd23f'); P(xx + 1, t + 5, '#ff7a2e'); }
      if (b === 'space' && n === 4) P(xx, t + 2, '#7fe8ff');
      if (b === 'void' && n === 2) { P(xx, t - 1, '#dcc2ff'); P(xx, t + 4, '#b884ff'); }
      if (b === 'candy' && n < 4) P(xx, t + 1 + (n % 3), ['#7fe8ff', '#ffd23f', '#7bdc69', '#ffffff'][n]);
    }
    return c;
  }
  // dungeon gates: a different doorway for each land
  function gates() {
    const G_ = (b, fn) => { const s = mk(34, 34); fn(s); reg('dungeon_' + b, s); };
    const steps = (s, x, y, w, col) => { for (let i = 0; i < 4; i++) s.r(x + i, y - i * 4, w - i * 2, 2, col); };
    G_('grass', s => { // a mossy stone arch with ivy
      s.r(3, 10, 7, 24, '#5a6a52'); s.r(24, 10, 7, 24, '#5a6a52'); s.ell(17, 11, 14, 8, '#6a7a62'); s.ell(17, 13, 8, 6, '#120b18'); s.r(9, 13, 16, 21, '#120b18'); steps(s, 10, 32, 14, '#2a2433');
      for (const [x, y] of [[4, 12], [5, 18], [4, 24], [29, 14], [28, 22], [10, 5], [23, 4], [17, 3]]) { s.r(x, y, 2, 3, '#3f8a3a'); s.p(x + 1, y + 1, '#7bdc69'); } s.disc(17, 7, 1.6, '#b884ff'); });
    G_('desert', s => { // a sandstone pyramid door with a sun disc
      s.poly([[0, 34], [17, 2], [34, 34]], '#c89c64'); s.poly([[0, 34], [17, 2], [17, 34]], '#e0b87c'); for (const y of [12, 20, 28]) s.r(17 - (y - 2) * .5, y, (y - 2), 1, '#a07a48');
      s.poly([[11, 34], [11, 20], [17, 15], [23, 20], [23, 34]], '#120b18'); s.disc(17, 10, 2.4, '#ffd23f'); s.p(17, 10, '#fff08a'); for (const x of [8, 26]) s.r(x, 22, 1, 6, '#7a5a34'); });
    G_('winter', s => { // an ice cave mouth with icicles
      s.ell(17, 22, 17, 13, '#9ac8e8'); s.ell(15, 20, 14, 11, '#c8e8f8'); s.ell(17, 25, 9, 9, '#120b18'); s.r(8, 25, 18, 9, '#120b18');
      for (const x of [10, 13, 16, 19, 22, 25]) s.poly([[x, 16], [x + 2, 16], [x + 1, 20 + (x % 3)]], '#ffffff'); s.r(2, 9, 30, 2, '#ffffff'); s.disc(17, 14, 1.4, '#b884ff'); });
    G_('gloom', s => { // a doorway in a twisted dead tree
      s.poly([[4, 34], [6, 12], [2, 2], [10, 8], [17, 0], [24, 8], [32, 2], [28, 12], [30, 34]], '#3a3046'); s.poly([[4, 34], [6, 12], [2, 2], [10, 8], [17, 0], [17, 34]], '#4a3e58');
      s.ell(17, 22, 7, 10, '#120b18'); s.r(10, 22, 14, 12, '#120b18'); for (const [x, y] of [[7, 26], [27, 20], [9, 16]]) { s.p(x, y, '#9eff8f'); s.p(x + 1, y, '#5a8a4a'); } s.disc(14, 18, .8, '#ffd23f'); s.disc(20, 18, .8, '#ffd23f'); });
    G_('volcano', s => { // an obsidian gate with horns and lava light
      s.r(4, 8, 26, 26, '#2a1d20'); s.r(4, 8, 26, 2, '#4e322e'); s.poly([[4, 10], [0, 0], [8, 8]], '#1d1418'); s.poly([[30, 10], [34, 0], [26, 8]], '#1d1418');
      s.r(10, 14, 14, 20, '#120b18'); s.r(11, 30, 12, 4, '#ff7a2e'); s.r(12, 31, 10, 2, '#ffd23f'); for (const [x, y] of [[6, 16], [7, 22], [27, 18], [26, 26]]) { s.p(x, y, '#ff7a2e'); s.p(x, y + 1, '#ffd23f'); } s.disc(17, 11, 1.8, '#ff5a2e'); });
    G_('jungle', s => { // a stepped temple with a stone face
      s.r(1, 26, 32, 8, '#52623a'); s.r(4, 18, 26, 9, '#62724a'); s.r(8, 10, 18, 9, '#72824a'); s.r(11, 4, 12, 7, '#82925a');
      s.r(13, 6, 2, 2, '#120b18'); s.r(19, 6, 2, 2, '#120b18'); s.r(15, 9, 4, 1, '#120b18'); s.r(12, 22, 10, 12, '#120b18'); for (const x of [2, 31]) for (let y = 20; y < 34; y += 3) s.p(x, y, '#3f8a3a'); s.r(5, 18, 2, 8, '#3f8a3a'); s.r(27, 10, 2, 9, '#3f8a3a'); });
    G_('space', s => { // a round metal hatch with blinking lights
      s.ell(17, 20, 15, 13, '#58627a'); s.ell(16, 19, 13, 11, '#8690a8'); s.ell(17, 21, 9, 9, '#363e52'); s.ell(17, 21, 7, 7, '#120b18');
      for (let a = 0; a < 6.28; a += .785) s.p(Math.round(17 + Math.cos(a) * 12), Math.round(20 + Math.sin(a) * 10), '#7fe8ff'); s.r(15, 6, 4, 3, '#c4ccdc'); s.p(16, 7, '#ff5a2e'); s.r(2, 31, 30, 3, '#363e52'); });
    G_('void', s => { // a cracked frame around a swirling rift
      s.poly([[6, 34], [4, 6], [17, 1], [30, 6], [28, 34]], '#2c1d48'); s.poly([[9, 34], [8, 9], [17, 5], [26, 9], [25, 34]], '#120b18');
      for (let r = 2; r < 9; r += 2) s.ell(17, 19, r, r * 1.4, r % 4 ? '#46297a' : '#6a4ab0'); s.disc(17, 19, 1.4, '#dcc2ff'); for (const [x, y] of [[3, 14], [31, 20], [6, 30], [29, 4]]) s.p(x, y, '#b884ff'); });
    G_('candy', s => { // a gingerbread door with icing and gumdrops
      s.r(3, 10, 28, 24, '#a0673a'); s.poly([[1, 12], [17, 0], [33, 12]], '#8a5a30'); for (let x = 2; x < 32; x += 3) s.r(x, 11, 2, 2 + (x % 2), '#ffffff');
      s.ell(17, 22, 7, 6, '#120b18'); s.r(10, 22, 14, 12, '#120b18'); for (const [x, y, c] of [[6, 16, '#e8455a'], [27, 16, '#7bdc69'], [6, 26, '#4fb0ea'], [27, 26, '#ffd23f'], [17, 5, '#ff7ab8']]) s.disc(x, y, 1.6, c); });
  }
  function biomeVariants() {
    gates();
    const names = ['rune', 'runeOn', 'statue0', 'statue1', 'statue2', 'statue3', 'bell', 'bellOn', 'tablet', 'brazier', 'chest', 'chestOpen', 'puzzleSign'];
    for (const n of names) if (spr[n]) for (const b of Object.keys(MATS)) spr[n + '_' + b] = landSkin(spr[n], b);
  }

  function init() {
    const padded = fn => { PAD = 2; try { fn(); } finally { PAD = 0; } };
    groundTiles(); padded(resources); player(); picks(); padded(structures); items(); padded(structures2); items2(); padded(round3); padded(round5); padded(round6); padded(round10); padded(round12); frames();
    padded(biomeVariants);
    for (const [k, c] of Object.entries(spr)) if (k.startsWith('i_')) urls[k.slice(2)] = c.toDataURL();
    for (const k of ['furnace', 'forge', 'sewing', 'anvil', 'tree', 'rock', 'campfire', 'windmill', 'sprinkler', 'scarecrow', 'market', 'torch', 'lantern', 'flowerpot', 'bench', 'banner', 'amethystLamp', 'kiln', 'board', 'shrine', 'bridge', 'rodStone', 'rodIron', 'rodVoid', 'lab', 'sentry', 'ward', 'gooAltar', 'shadowAltar', 'rune', 'brazier', 'chest', 'feeder', 'churn', 'loom', 'kitchen', 'cauldron', 'scriptorium', 'fuser', 'heartAltar', 'lightningRod', 'hearth', 'starDish', 'canopy', 'observatory', 'witchHut', 'dungeon', 'tablet', 'bell', 'voidForge', 'junglehut', 'moonLab', 'candyKitchen', 'waystone', 'tikiTorch', 'starLamp', 'candyLamp', 'voidObelisk', 'riftPlate', 'totem0', 'planet0', 'gumball0', 'puzzleSign', 'bed', 'crate', 'vault', 'fireflyJar', 'butterflyJar', 'terrarium', 'tent', 'house', 'lighthouse', 'powerplant', 'airFryer', 'shop', 'notice']) urls['s_' + k] = spr[k].toDataURL();
    // composite icons for structures whose look is partly drawn live
    // base plus a part that is drawn live (flame, blades), laid out exactly like the game does
    const comp = (k, base, att, dy) => {
      const bw = base.width, bh = base.height, aw = att.width, minX = Math.min(-(bw >> 1), -(aw >> 1)), maxX = Math.max(bw - (bw >> 1), aw - (aw >> 1)), minY = Math.min(-bh, -bh - dy);
      const c = document.createElement('canvas'); c.width = maxX - minX; c.height = -minY; const x = c.getContext('2d');
      x.drawImage(base, -(bw >> 1) - minX, -bh - minY); x.drawImage(att, -(aw >> 1) - minX, -bh - dy - minY); urls['s_' + k] = c.toDataURL();
    };
    comp('campfire', spr.campfire, spr.flame0, 8); comp('windmill', spr.windmill, spr.blades0, 10); comp('torch', spr.torch, spr.flameS0, 3);
    urls.s_landfill = spr.grass1.toDataURL();
    for (const k of ['iron', 'gold', 'shade', 'void', 'rift']) urls['sword_' + k] = spr['sword_' + k].toDataURL();
    for (const k of ['cube', 'pyramid', 'sphere', 'star', 'prism', 'torus']) urls['shape_' + k] = spr['shape_' + k].toDataURL();
    { const c = document.createElement('canvas'), cr = spr.crop_wheat_2; c.width = cr.width; c.height = cr.height + 2; const x = c.getContext('2d'); x.drawImage(spr.soil, (cr.width - 16) >> 1, c.height - 16); x.drawImage(cr, 0, 0); urls.s_plot = c.toDataURL(); }
  }

  return { init, spr, urls, mk, outline, PLAYER_PAL, OUT };
})();
