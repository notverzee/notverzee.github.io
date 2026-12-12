// Twechon Isles — characters, townsfolk and enemy looks, placed pixel by pixel from Liam's model sheets.
// One shared 14px round head, one shading crescent (lower-left), thin 1px limbs, small feet and hands.
// Sprite canvas: 28 x 36. The body is laid out on an 18 x 34 grid shifted by (OX, OY), which leaves
// room on every side so wide hats, capes and wings never get cut off. Head top-left: (2, 9) on that grid.
const Chars = (() => {
  const W = 28, H = 36, OX = 5, OY = 2, HX = 2, HY = 9;
  const K = '#14101a';
  const HEAD = [
    '....kkkkkk....',
    '..kkwwwwwwkk..',
    '.kswwwwwwwwwk.',
    '.kswwwwwwwwwk.',
    'kswwwwwwwwwwwk',
    'kswwwwwwwwwwwk',
    'kswwwwwwwwwwwk',
    'ksswwwwwwwwwwk',
    'ksswwwwwwwwwwk',
    'kssswwwwwwwwwk',
    '.kssswwwwwwwk.',
    '.kssssswwwssk.',
    '..kksssssskk..',
    '....kkkkkk....',
  ];
  const TORSO = ['.kwwk.', 'kswwwk', 'ksswwk', '.kssk.', '..kk..']; // top-left at canvas (6, 23)
  const EYES = [], SMILE = [[4, 9], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 9]];
  for (const ex of [7, 11]) for (let y = 5; y <= 7; y++) EYES.push([ex, y], [ex + 1, y]); // eyes sit a row lower, nearer the middle

  const SKINS = {
    verzee: { name: 'Verzee', w: '#ffffff', s: '#bcdcf2', face: 'verzee', torso: true, hands: true, feet: true },
    vortex: { name: 'Vortex', w: '#231f2e', s: '#343d63', face: 'vortex', torso: true, hands: true, feet: true },
    mender: { name: 'Mender', w: '#ffffff', s: '#bcdcf2', face: 'mender', torso: true, hands: true, feet: true },
    sticky: { name: 'Sticky', w: '#ffffff', s: '#bcdcf2', face: 'sticky', torso: false, hands: false, feet: false },
    shadow: { name: 'Shadow Clone', w: '#33224a', s: '#21152f', face: 'clone', torso: true, hands: true, feet: true, drip: 1,
      over(s) { s.poly([[2, 3], [-1, -3], [5, 1]], '#4a3266'); s.poly([[9, 1], [14, -3], [12, 3]], '#4a3266'); s.p(0, -2, '#7a5aa8'); s.p(13, -2, '#7a5aa8'); } }, // horns, so it isn't mistaken for Shadow Verzee
    // townsfolk (not wearable)
    // a moustache, a red vest with gold buttons and a white collar
    merchant: { name: 'Merchant', w: '#f6d2a8', s: '#dba57a', tw: '#8a2a3a', ts: '#6a1a2a', face: 'verzee', torso: true, hands: true, feet: true,
      dots: [[5, 9, '#7a4a28'], [6, 8, '#7a4a28'], [7, 8, '#7a4a28'], [8, 8, '#7a4a28'], [9, 8, '#7a4a28'], [10, 8, '#7a4a28'], [11, 8, '#7a4a28'], [12, 9, '#7a4a28']],
      bdots: [[8, 23, '#ffffff'], [9, 24, '#ffd23f'], [9, 26, '#ffd23f']] },
    // a yellow raincoat and a stubbly beard
    fisher: { name: 'Fisher', w: '#d6ecff', s: '#93b8de', tw: '#ffd23f', ts: '#e0a800', face: 'verzee', torso: true, hands: true, feet: true,
      dots: [[3, 11, '#a0673a'], [4, 11, '#a0673a'], [4, 12, '#a0673a'], [5, 12, '#a0673a'], [6, 12, '#a0673a'], [7, 12, '#a0673a'], [8, 12, '#a0673a'], [9, 12, '#a0673a'], [10, 11, '#a0673a'], [11, 11, '#a0673a']],
      bdots: [[9, 24, '#a07800'], [9, 26, '#a07800'], [7, 23, '#ffe27a']] },
    // bushy brows, a long white beard and a grey robe
    hermit: { name: 'Hermit', w: '#e2dcef', s: '#a79fc0', tw: '#6a5a8a', ts: '#4f4268', face: 'sticky', torso: true, hands: true, feet: true,
      dots: [[5, 4, '#8a82a0'], [6, 4, '#8a82a0'], [7, 5, '#8a82a0'], [10, 5, '#8a82a0'], [11, 4, '#8a82a0'], [12, 4, '#8a82a0']],
      over: { body: 1, draw(s, back) { if (!back) { s.poly([[5, 19], [13, 19], [12, 25], [9, 29], [6, 25]], '#f4f0f8'); s.line(9, 21, 9, 27, '#dcd6e8'); s.line(7, 22, 7, 25, '#dcd6e8'); s.line(11, 22, 11, 25, '#dcd6e8'); } } } },
    // goggles pushed up on the forehead, blue overalls with straps, a smudge of soot
    tinkerer: { name: 'Tinkerer', w: '#ffd3a1', s: '#e09a5a', tw: '#4f7ab8', ts: '#3a5a8a', face: 'verzee', torso: true, hands: true, feet: true,
      dots: [[1, 3, '#6b4129'], [2, 3, '#6b4129'], [3, 3, '#6b4129'], [12, 3, '#6b4129'], [7, 3, '#6b4129'], [8, 3, '#6b4129'], [4, 2, '#14101a'], [5, 2, '#8fe6fb'], [6, 2, '#8fe6fb'], [4, 3, '#14101a'], [5, 3, '#c8f6ff'], [6, 3, '#8fe6fb'], [9, 2, '#8fe6fb'], [10, 2, '#8fe6fb'], [11, 2, '#14101a'], [9, 3, '#8fe6fb'], [10, 3, '#c8f6ff'], [11, 3, '#14101a'], [3, 9, '#7a6460'], [4, 10, '#7a6460']],
      bdots: [[7, 23, '#ffd3a1'], [10, 23, '#ffd3a1'], [8, 25, '#ffd23f'], [9, 25, '#ffd23f']] },
    // green skin, a pointed nose with a wart, and a purple robe with a star
    witch: { name: 'Witch', w: '#cfe8b8', s: '#93b87a', tw: '#5b34c4', ts: '#4a28a8', face: 'sticky', torso: true, hands: true, feet: true,
      dots: [[13, 6, '#14101a'], [14, 7, '#14101a'], [13, 8, '#14101a'], [13, 7, '#cfe8b8'], [12, 7, '#cfe8b8'], [9, 9, '#6a8a4a'], [0, 5, '#2a1a3e'], [0, 6, '#2a1a3e'], [0, 7, '#2a1a3e'], [0, 8, '#2a1a3e']],
      bdots: [[9, 25, '#ffd23f'], [8, 24, '#7a52e6']] },
    // enemies: the cast infected by Vortex's shadow, and a desert Sticky
    shadowVerzee: { name: 'Shadow Verzee', w: '#33224a', s: '#21152f', face: 'shadow', torso: true, hands: true, feet: true, drip: 1 },
    shadowMender: { name: 'Shadow Mender', w: '#33224a', s: '#21152f', face: 'shadowMender', torso: true, hands: true, feet: true, drip: 1 },
    shadowSticky: { name: 'Shadow Sticky', w: '#33224a', s: '#21152f', face: 'sticky', faceCol: '#e07bff', torso: false, hands: false, feet: false, drip: 1 },
    // round 10: the alien enemy, and the desert's Dust Stick (the old Sandy Stick look)
    alien: { name: 'Alien', w: '#9eff8f', s: '#4fbf5a', face: 'alien', torso: true, hands: true, feet: true },
    dustStick: { name: 'Dust Stick', w: '#ecca8a', s: '#c99a58', face: 'angry', torso: false, hands: false, feet: false, grit: 1 },
    // round 12: Liam's travellers, playable once you finish their requests
    mended: { name: 'Mended', w: '#ffffff', s: '#bcdcf2', face: 'mended', torso: false, hands: false, feet: false,
      // half a head; the other half is an open wound with three teeth poking out
      over(s, back) {
        s.poly([[8, 0], [13, 2], [14, 7], [13, 11], [10, 13], [8, 10], [8, 4]], '#4a0000'); s.poly([[8, 0], [10, 1], [10, 12], [8, 10], [8, 4]], '#2a0000'); if (back) return;
        for (const [a, b, c] of [[[9, 1], [17, 1], [10, 4]], [[9, 5], [18, 5], [10, 8]], [[10, 9], [17, 10], [11, 12]]]) { s.poly([a, b, c], '#ffffff'); s.poly([[a[0], a[1] + 1.4], [b[0] - 1, b[1] + .6], c], '#bcdcf2'); } } },
    evilSticky: { name: 'Evil Sticky', w: '#ffffff', s: '#bcdcf2', face: 'sticky', brows: '#14101a', eyeCol: '#ff1a1a', torso: false, hands: false, feet: false },
    neoVortex: { name: 'Neo-Vortex', w: '#4a0e68', s: '#360a4d', face: 'neo', torso: true, hands: true, feet: true },
    apple: { name: 'Apple', w: '#c8000a', s: '#a00008', face: 'none', noHead: 1, blob: 1, legY: 29, hatDY: 5, torso: false, hands: true, feet: true, sh: [[3, 23], [14, 23]], hand: [[1, 25], [16, 25]],
      over: { body: 1, draw(s, back) {
        s.ell(8.5, 23, 6.6, 5.4, '#c8000a'); s.disc(5.6, 20, 3.6, '#c8000a'); s.disc(11.4, 20, 3.6, '#c8000a'); s.disc(5.4, 19.6, 2.4, '#e01020');
        s.poly([[7.5, 14], [10, 14], [9.2, 17.6], [8.4, 17.6]], '#6b3a1e');
        if (back) return;
        for (const ex of [3, 9]) { s.r(ex + 1, 19, 3, 1, '#14101a'); s.r(ex, 20, 1, 3, '#14101a'); s.r(ex + 4, 20, 1, 3, '#14101a'); s.r(ex + 1, 23, 3, 1, '#14101a'); s.r(ex + 1, 20, 3, 3, '#ffffff'); s.r(ex + 3, 21, 1, 2, '#14101a'); }
        s.line(8, 25, 10, 24, '#14101a'); } } },
    clint: { name: 'Clint', w: '#6b3a1e', s: '#552c14', tw: '#3a8aff', ts: '#2a6ad6', face: 'verzee', torso: true, hands: true, feet: true, hips: 1,
      hair: [[2, -2, 10, 1], [1, -1, 12, 3], [0, 1, 2, 4], [12, 1, 2, 2]] },
    gooby: { name: 'Gooby', w: '#abff78', s: '#97ee61', face: 'none', noHead: 1, noLimbs: 1, blob: 1, feet: true, // drawn straight from Liam's sprite sheet
      bmp: { pal: { l: '#c3ff9e', g: '#abff78', s: '#97ee61' }, front: [
        '.....k..........', '....klk.........', '...klgk.........', '...kgk.kkkk.....', '..kkk.klllgkk...', '.klk.kgggggglk..', '.kkk.kgkkkggkk..',
        '....kgkgggggglk.', '.kkkggkgkkggkkk.', '.ksgggkgkkggkkk.', '.ksggkkgkkggkkk.', '.ksgggggggggglk.', '.ksggkgggggkglk.', '..ksggkkkkkggk..',
        '..ksgggggggggk..', '...kksssssskk...', '.....kkkkkk.....', '......kggk......', '.....ksgglk.....', '....kksgglkkk...', '...k..kglk...kk.',
        '.kk....kk....kk.', '.kk.............'],
        back: [ // Liam's back view
        '.....k..........', '....klk.........', '...klgk.........', '...kgk.kkkk.....', '..kkk.klllgkk...', '.klk.kgggggglk..', '.kkk.kgggggglk..',
        '....kgggggggglk.', '.kkkggggggggglk.', '.ksgggggggggglk.', '.ksgggggggggglk.', '.ksgggggggggglk.', '.ksgggggggggglk.', '..ksgggggggggk..',
        '..ksgggggggggk..', '...kksssssskk...', '.....kkkkkk.....', '......kggk......', '.....ksgglk.....', '....kksgglkkk...', '...k..kglk...kk.',
        '.kk....kk....kk.', '.kk.............'] } },
    kirb: { name: 'Kirb', w: '#f07cf0', s: '#d65ed6', face: 'none', noHead: 1, noLimbs: 1, noLegs: 1, torso: false, hatDY: 0,
      over: { body: 1, draw(s, back, f) { const b = [0, 1, 0, -1][f % 4] || 0;
        s.r(5, 19, 8, 8, '#f07cf0'); s.r(5, 25, 8, 2, '#d65ed6'); if (!back) { s.r(6, 20, 2, 4, '#14101a'); s.r(10, 20, 2, 4, '#14101a'); s.p(7, 20, '#ffffff'); s.p(11, 20, '#ffffff'); }
        s.r(5, 10, 8, 7, '#f8c0fa'); s.r(5, 15, 8, 1, '#fff2ff'); s.r(3, 16, 12, 2, '#f8c0fa');
        for (const [x, y] of [[1, 22 + b], [15, 22 - b]]) { s.r(x, y, 2, 2, '#ffe8fa'); s.p(x, y, '#fffaff'); } s.ell(5 + b, 31, 1.7, 1, '#b05a26'); s.ell(13 - b, 31, 1.7, 1, '#b05a26'); } } },
    levity: { name: 'Levity', w: '#ffe4a8', s: '#f0c878', face: 'levity', torso: true, hands: true, feet: true, antennae: '#ffd060' },
    crt: { name: 'CRT', w: '#ffffff', s: '#dfe3ee', face: 'none', noHead: 1, torso: false, hands: false, feet: false, tvAntenna: 1,
      over(s, back) {
        s.r(-1, 1, 16, 12, '#ffffff'); s.r(5, -1, 4, 2, '#ffffff');
        s.r(-1, 5, 2, 8, '#bcdcf2'); s.r(1, 11, 7, 2, '#bcdcf2'); s.r(-1, 3, 1, 2, '#bcdcf2'); s.r(5, 0, 1, 1, '#bcdcf2');
        if (back) { s.r(1, 3, 12, 8, '#e6e9f2'); s.r(1, 8, 4, 3, '#bcdcf2'); return; }
        s.r(0, 2, 14, 10, '#14101a'); s.r(1, 3, 12, 8, '#e8f4f0'); s.r(1, 7, 2, 4, '#cfe3dc'); s.r(3, 9, 3, 2, '#cfe3dc');
        for (const [x, y] of [[6, 6], [11, 6], [3, 8], [4, 9], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 9], [11, 8]]) s.p(x, y, '#14101a'); } },
    bally: { name: 'Bally', w: '#ffffff', s: '#bcdcf2', face: 'verzee', headDY: 5, hatDY: 5, blob: 1, legY: 28, torso: false, hands: true, feet: true, sh: [[2, 22], [15, 22]], hand: [[0, 25], [17, 25]] },
    ravity: { name: 'Ravity', w: '#9c2a1a', s: '#7a1f12', face: 'ravity', torso: true, hands: true, feet: true, seam: 1 },
    blub: { name: 'Blub', w: 'rgba(110,175,255,.7)', s: 'rgba(55,130,235,.75)', face: 'verzee', torso: true, hands: true, feet: true, shine: 1 },
    sarah: { name: 'Sarah', w: '#ffffff', s: '#bcdcf2', face: 'sarah', torso: false, hands: false, feet: false, hairBack: 1,
      behind: { draw(s) { s.poly([[6, 0], [3, -2], [1, -1.5], [-1, 0.5], [-2.3, 3.3], [-2.6, 6], [-3, 11], [-4.5, 17], [0, 15], [2.3, 13.3]], '#ffffff'); s.poly([[-1.6, 5], [-2.6, 6], [-3, 11], [-4.5, 17], [0, 15], [-1, 12], [-1.2, 8]], '#bcdcf2'); s.poly([[3, -2], [1, -1.5], [-1, 0.5], [0, 1], [2, 0]], '#bcdcf2'); } } },
    sandyStick: { name: 'Sandy Stick', w: '#f5c594', s: '#ecba86', k: '#a36f3c', face: 'sticky', brows: '#a36f3c', faceCol: '#a36f3c', wavy: 1, torso: false, hands: false, feet: false },
  };

  for (const k of ['merchant', 'fisher', 'hermit', 'tinkerer', 'witch', 'shadowVerzee', 'shadowMender', 'shadowSticky', 'alien', 'dustStick']) { const v = SKINS[k]; delete SKINS[k]; SKINS[k] = v; }

  // ---------- accessories ----------
  // Hats are drawn in a 16-wide head space and nudged 1px left, so brims overhang this 14px head evenly.
  // Face items use this head's own coordinates (eyes at x 7-8 and 11-12, rows 5-7; neck at row 14).
  // Shirts and backs use the body grid (torso at x 6-11, rows 23-27). Backs are drawn behind the body from
  // the front, and on top of it from behind.
  const ACC = {
    cap: { name: 'Twechon Cap', slot: 'hat', draw(s, back) { s.ell(8, 2, 8, 3.6, '#5b34c4'); s.ell(7, 1, 6, 2.4, '#7a52e6'); s.r(0, 3, 16, 1, '#4a28a8'); if (!back) { s.r(13, 3, 6, 2, '#5b34c4'); s.r(13, 3, 6, 1, '#7a52e6'); } s.r(6, -1, 2, 2, '#ffd23f'); } },
    bandana: { name: 'Bandana', slot: 'hat', draw(s) { s.r(0, 2, 16, 2, '#e8455a'); s.r(1, 2, 14, 1, '#ff7a8c'); s.r(-2, 3, 2, 1, '#e8455a'); s.r(-3, 4, 2, 1, '#c22f45'); s.p(4, 2, '#ffffff'); s.p(9, 3, '#ffffff'); s.p(13, 2, '#ffffff'); } },
    headphones: { name: 'Headphones', slot: 'hat', draw(s) { s.r(3, -2, 10, 1, '#3a2366'); s.r(2, -1, 1, 1, '#3a2366'); s.r(13, -1, 1, 1, '#3a2366'); s.r(1, 0, 1, 3, '#3a2366'); s.r(14, 0, 1, 3, '#3a2366'); s.r(-1, 4, 3, 5, '#8a5cf6'); s.r(14, 4, 3, 5, '#8a5cf6'); s.r(-1, 4, 1, 5, '#b79bff'); s.r(14, 4, 1, 5, '#b79bff'); } },
    tophat: { name: 'Top Hat', slot: 'hat', draw(s) { s.r(-1, 0, 18, 2, '#2a2433'); s.r(2, -8, 12, 8, '#2a2433'); s.r(3, -8, 2, 8, '#433a52'); s.r(2, -3, 12, 2, '#e8455a'); } },
    beanie: { name: 'Beanie', slot: 'hat', draw(s) { s.ell(8, 2, 8.4, 4.4, '#2f8ccc'); s.ell(7, 1, 6, 2.6, '#4fb0ea'); s.r(-1, 2, 18, 2, '#1f6ea6'); for (let x = 0; x < 16; x += 2) s.p(x, 3, '#2f8ccc'); s.disc(8, -3, 2.2, '#ffffff'); } },
    sunglasses: { name: 'Sunglasses', slot: 'face', front: true, own: 1, draw(s) { s.r(5, 5, 9, 1, K); s.r(6, 5, 4, 3, K); s.r(10, 5, 4, 3, K); s.p(7, 6, '#7a7a96'); s.p(11, 6, '#7a7a96'); } },
    flowercrown: { name: 'Flower Crown', slot: 'hat', draw(s) { s.r(0, 1, 16, 1, '#3c9a3e'); for (const [x, c] of [[1, '#ff7ab8'], [5, '#ffd23f'], [8, '#9b7bff'], [11, '#ff7ab8'], [15, '#ffd23f']]) { s.disc(x + .5, .5, 1.6, c); s.p(x, 0, '#fff7d6'); } } },
    partyhat: { name: 'Party Hat', slot: 'hat', draw(s) { s.poly([[4, 2], [12, 2], [8, -7]], '#ff7ab8'); s.r(5, -1, 6, 1, '#ffd23f'); s.r(7, -4, 2, 1, '#7bdc69'); s.disc(8, -7, 1.8, '#ffd23f'); } },
    scarf: { name: 'Scarf', slot: 'face', own: 1, draw(s) { s.r(3, 14, 8, 2, '#ff7ab8'); s.r(3, 14, 8, 1, '#ffb3d6'); s.r(8, 15, 2, 4, '#e05596'); s.p(8, 18, '#ffb3d6'); } },
    pom: { name: "Sticky's Pom", slot: 'hat', draw(s) { s.disc(3.5, 1.5, 2.8, '#ffffff'); s.r(1, 1, 6, 1, K); s.r(1, 2, 5, 1, '#bcdcf2'); s.p(0, 2, K); s.p(-1, 1, K); s.p(-1, 3, K); } },
    rainhat: { name: 'Rain Hat', slot: 'hat', draw(s) { s.ell(8, 3, 10, 2, '#e0a800'); s.ell(8, 2, 9.6, 1.6, '#ffd23f'); s.ell(8, 0, 6, 3, '#ffd23f'); s.ell(7, -1, 3, 1.2, '#fff08a'); } },
    wizard: { name: 'Wizard Hat', slot: 'hat', draw(s) { s.ell(8, 2, 9.4, 1.8, '#3f2470'); s.poly([[3, 2], [13, 2], [11, -8]], '#5b34c4'); s.poly([[3, 2], [8, 2], [11, -8]], '#7a52e6'); s.r(4, 1, 9, 1, '#ffd23f'); s.p(8, -2, '#fff08a'); s.p(10, -5, '#fff08a'); } },
    bucket: { name: "Fisher's Hat", slot: 'hat', draw(s) { s.ell(8, 2.5, 10, 2, '#5f6a2e'); s.r(3, -3, 10, 5, '#8a9a4a'); s.r(3, -3, 3, 5, '#a3b45e'); s.r(3, 0, 10, 1, '#4f5a2a'); s.p(11, -1, '#ff7a2e'); s.p(12, -2, '#ff7a2e'); } },
    goggles: { name: 'Goggles', slot: 'face', front: true, own: 1, draw(s) { s.r(0, 6, 14, 1, '#6b4129'); for (const x of [7.5, 11.5]) { s.disc(x, 6.5, 2.2, '#c98a12'); s.disc(x, 6.5, 1.3, '#8fe6fb'); s.p(Math.floor(x) - 1, 5, '#ffffff'); } } },
    halo: { name: 'Halo', slot: 'hat', draw(s) { s.ell(8, -4, 6.4, 1.8, '#ffe27a'); s.x.globalCompositeOperation = 'destination-out'; s.ell(8, -4, 4.4, .9, '#000'); s.x.globalCompositeOperation = 'source-over'; } },
    viking: { name: 'Viking Helmet', slot: 'hat', draw(s) { s.poly([[1, 1], [-3, -6], [-1, -5], [3, 0]], '#f0e6d2'); s.poly([[15, 1], [19, -6], [17, -5], [13, 0]], '#f0e6d2'); s.ell(8, 2, 8.2, 4.4, '#9aa0b3'); s.ell(7, 0, 5, 2.4, '#d4d6e2'); s.r(0, 2, 16, 2, '#c98a12'); s.p(4, 2, '#fff08a'); s.p(12, 2, '#fff08a'); } },
    chef: { name: "Chef's Hat", slot: 'hat', draw(s) { for (const [x, y, r] of [[4, -3, 3.2], [8, -5, 3.6], [12, -3, 3.2]]) s.disc(x, y, r, '#ffffff'); s.r(2, -3, 12, 5, '#ffffff'); s.r(2, 1, 12, 1, '#e6e1ee'); s.p(6, -5, '#e6e1ee'); s.p(10, -4, '#e6e1ee'); } },
    catears: { name: 'Cat Ears', slot: 'hat', draw(s) { s.poly([[1, 3], [2, -4], [7, 1]], '#2a2433'); s.poly([[2, 2], [2.6, -2], [5.6, 1]], '#ff9aa6'); s.poly([[15, 3], [14, -4], [9, 1]], '#2a2433'); s.poly([[14, 2], [13.4, -2], [10.4, 1]], '#ff9aa6'); } },
    propeller: { name: 'Propeller Cap', slot: 'hat', draw(s) { s.ell(8, 2, 8, 3.6, '#e8455a'); s.poly([[8, -2], [16, 2], [8, 3]], '#ffd23f'); s.r(0, 3, 16, 1, '#c22f45'); s.r(7, -4, 2, 3, '#7f8296'); s.r(2, -5, 12, 1, '#4fb0ea'); s.p(8, -5, '#ffffff'); } },
    bowtie: { name: 'Bow Tie', slot: 'face', own: 1, draw(s) { s.poly([[2, 13.6], [6.5, 15], [2, 16.6]], '#e8455a'); s.poly([[11, 13.6], [6.5, 15], [11, 16.6]], '#e8455a'); s.r(6, 14, 2, 2, '#c22f45'); } },
    mustache: { name: 'Mustache', slot: 'face', front: true, own: 1, draw(s) { s.r(6, 8, 6, 1, '#3a2433'); s.r(5, 9, 2, 1, '#3a2433'); s.r(11, 9, 2, 1, '#3a2433'); } },
    crown: { name: 'Crown', slot: 'hat', draw(s) { s.poly([[2, 3], [2, -3], [5, 0], [8, -4], [11, 0], [14, -3], [14, 3]], '#ffd23f'); s.r(2, 1, 12, 2, '#e0a800'); s.p(4, 1, '#e8455a'); s.p(8, 1, '#4cc9e8'); s.p(11, 1, '#e8455a'); s.p(8, -2, '#fff08a'); } },
    hornedhood: { name: 'Shadow Hood', slot: 'hat', draw(s) { s.ell(8, 2, 8.4, 4.6, '#2a1a3e'); s.ell(7, 1, 6, 2.6, '#3d2a5a'); s.poly([[2, 0], [0, -6], [5, -1]], '#2a1a3e'); s.poly([[14, 0], [16, -6], [11, -1]], '#2a1a3e'); s.p(4, 2, '#d06bff'); s.p(12, 2, '#d06bff'); } },
    gooCrown: { name: 'Goo Crown', slot: 'hat', draw(s) { s.poly([[2, 3], [2, -2], [5, 0], [8, -3], [11, 0], [14, -2], [14, 3]], '#7bdc69'); s.r(2, 1, 12, 2, '#46b24a'); s.p(5, 3, '#9eff8f'); s.p(10, 4, '#9eff8f'); s.p(8, -1, '#d6ffcf'); } },
    witchhat: { name: 'Witch Hat', slot: 'hat', draw(s) { s.ell(8, 2.5, 10, 1.8, '#2a1a3e'); s.poly([[3, 2], [13, 2], [12, -5], [16, -9], [9, -6]], '#3d2a5a'); s.poly([[3, 2], [8, 2], [9, -6], [12, -5]], '#4f3a72'); s.r(3, 0, 10, 2, '#7bdc69'); s.p(8, 0, '#ffd23f'); } },
    // round 10: far-land hats and faces
    explorerHat: { name: 'Explorer Hat', slot: 'hat', draw(s) { s.ell(8, 2.5, 10.4, 2, '#a07a40'); s.ell(8, 0, 6.4, 3.4, '#c9a060'); s.ell(7, -1, 4, 1.6, '#e0c080'); s.r(2, 1, 12, 1, '#6b4129'); } },
    spaceHelmet: { name: 'Space Helmet', slot: 'hat', draw(s, back) { s.x.globalAlpha = .45; s.disc(8, 7, 9.6, '#c8f1fb'); s.x.globalAlpha = 1; s.r(-1, 14, 18, 2, '#d4d6e2'); s.r(-1, 15, 18, 1, '#9aa0b3'); if (!back) { s.p(2, 2, '#ffffff'); s.p(3, 1, '#ffffff'); s.p(1, 4, '#ffffff'); } s.r(14, -2, 1, 4, '#9aa0b3'); s.p(14, -3, '#e8455a'); } },
    voidCrown: { name: 'Void Crown', slot: 'hat', draw(s) { s.poly([[2, 3], [1, -4], [5, 0], [8, -6], [11, 0], [15, -4], [14, 3]], '#3f2470'); s.r(2, 1, 12, 2, '#2a1a50'); s.p(8, 1, '#e07bff'); s.p(4, 1, '#b884ff'); s.p(12, 1, '#b884ff'); s.p(8, -4, '#e07bff'); } },
    candyCrown: { name: 'Candy Crown', slot: 'hat', draw(s) { s.r(2, -1, 12, 4, '#ff7ab8'); s.r(2, -1, 12, 1, '#ffc2dc'); for (const [x, c] of [[3, '#7bdcff'], [8, '#ffd23f'], [13, '#7bdc69']]) { s.disc(x, -3, 1.8, c); s.p(x - 1, -4, '#ffffff'); } s.r(4, 1, 2, 1, '#ffffff'); s.r(10, 1, 2, 1, '#ffffff'); } },
    antenna: { name: 'Antennae', slot: 'hat', draw(s) { s.line(5, 1, 3, -5, '#4fbf5a'); s.line(11, 1, 13, -5, '#4fbf5a'); s.disc(3, -6, 1.6, '#9eff8f'); s.disc(13, -6, 1.6, '#9eff8f'); s.p(3, -7, '#ffffff'); s.p(13, -7, '#ffffff'); } },
    visor: { name: 'Star Visor', slot: 'face', front: true, own: 1, draw(s) { s.r(4, 4, 11, 4, '#4fb0ea'); s.r(4, 4, 11, 1, '#8fe6fb'); s.r(3, 5, 1, 2, '#9aa0b3'); s.p(6, 5, '#ffffff'); s.p(12, 6, '#ffd23f'); } },
    // shirts
    tee: { name: 'Twechon Tee', slot: 'shirt', draw(s) { shirt(s, '#e8455a', '#b8263e'); s.p(9, 24, '#ffffff'); } },
    hoodie: { name: 'Night Hoodie', slot: 'shirt', draw(s, back) { shirt(s, '#5b34c4', '#3f2470', true); if (!back) { s.p(8, 23, '#d4d6e2'); s.p(10, 23, '#d4d6e2'); s.r(8, 26, 3, 1, '#3f2470'); } } },
    sweater: { name: 'Wool Sweater', slot: 'shirt', draw(s) { shirt(s, '#f0e6d2', '#c9bfa8', true); s.r(6, 25, 6, 1, '#e8455a'); } },
    overalls: { name: 'Overalls', slot: 'shirt', draw(s, back) { shirt(s, '#4fb0ea', '#2f6ea6'); if (!back) { s.r(7, 23, 1, 2, '#ffd23f'); s.r(10, 23, 1, 2, '#ffd23f'); s.r(8, 25, 2, 1, '#2f6ea6'); } } },
    labcoat: { name: 'Lab Coat', slot: 'shirt', draw(s, back) { shirt(s, '#ffffff', '#c3c7d6', true); if (!back) { s.r(9, 23, 1, 5, '#c3c7d6'); s.p(7, 25, '#4fb0ea'); } } },
    armor: { name: 'Dungeon Armor', slot: 'shirt', draw(s) { shirt(s, '#aeb3c2', '#6a6e82', true); s.r(6, 23, 1, 1, '#ffd23f'); s.r(11, 23, 1, 1, '#ffd23f'); s.r(8, 25, 2, 1, '#eef0f6'); } },
    robe: { name: 'Star Robe', slot: 'shirt', draw(s) { shirt(s, '#3d2a5a', '#2a1a3e', true); s.r(6, 28, 6, 2, '#3d2a5a'); s.p(7, 24, '#ffd23f'); s.p(10, 26, '#ffd23f'); s.p(8, 28, '#ffd23f'); } },
    jungleVest: { name: 'Jungle Vest', slot: 'shirt', draw(s, back) { shirt(s, '#8a9a4a', '#5f6a2e'); if (!back) { s.r(7, 24, 1, 2, '#6b4129'); s.r(10, 24, 1, 2, '#6b4129'); s.p(8, 26, '#ffd23f'); } } },
    spaceSuit: { name: 'Space Suit', slot: 'shirt', draw(s, back) { shirt(s, '#eef0f6', '#aeb3c2', true); s.r(6, 27, 6, 1, '#aeb3c2'); if (!back) { s.r(8, 24, 2, 2, '#4fb0ea'); s.p(10, 24, '#e8455a'); } } },
    riftCloak: { name: 'Rift Cloak', slot: 'shirt', draw(s) { shirt(s, '#2a1a3e', '#1c1030', true); s.r(6, 28, 6, 2, '#2a1a3e'); s.p(7, 25, '#e07bff'); s.p(10, 27, '#e07bff'); s.p(9, 29, '#b884ff'); } },
    candyStripes: { name: 'Candy Stripes', slot: 'shirt', draw(s) { shirt(s, '#ffffff', '#e6e1ee'); s.r(6, 24, 6, 1, '#e8455a'); s.r(6, 26, 6, 1, '#e8455a'); s.p(5, 25, '#e8455a'); s.p(12, 25, '#e8455a'); } },
    // backs
    leafWings: { name: 'Leaf Wings', slot: 'back', draw(s) { for (const d of [-1, 1]) { const cx = d < 0 ? 5 : 12; s.poly([[cx, 24], [cx + d * 7, 18], [cx + d * 6, 25]], '#3fa84a'); s.line(cx, 24, cx + d * 6, 19, '#287a32'); s.poly([[cx, 25], [cx + d * 5, 27], [cx + d * 2, 29]], '#7bdc69'); } } },
    voidWings: { name: 'Void Wings', slot: 'back', draw(s) { for (const d of [-1, 1]) { const cx = d < 0 ? 5 : 12; s.poly([[cx, 23], [cx + d * 8, 17], [cx + d * 7, 22], [cx + d * 8, 27], [cx + d * 3, 26]], '#2a1a3e'); s.line(cx, 23, cx + d * 7, 18, '#6a3ac0'); s.p(cx + d * 5, 21, '#e07bff'); s.p(cx + d * 6, 25, '#e07bff'); } } },
    lollipopPack: { name: 'Giant Lollipop', slot: 'back', draw(s) { s.r(13, 14, 1, 16, '#ffffff'); s.disc(14, 11, 4.6, '#e8455a'); s.disc(14, 11, 3.4, '#ff9ad0'); s.line(11, 9, 17, 13, '#ffffff'); s.p(12, 9, '#ffffff'); } },
    levityWings: { name: "Levity's Wings", slot: 'back', draw(s) { for (const d of [-1, 1]) { const cx = d < 0 ? 5 : 12; s.poly([[cx, 22], [cx + d * 8, 16], [cx + d * 9, 19], [cx + d * 3, 24]], '#fff3c8'); s.poly([[cx, 24], [cx + d * 6, 27], [cx + d * 3, 29]], '#fff3c8'); s.p(cx + d * 6, 18, '#ffe08a'); } } },
    // backs
    cape: { name: 'Hero Cape', slot: 'back', draw(s, back) { if (back) { s.poly([[6, 23], [12, 23], [15, 33], [3, 33]], '#c22f45'); s.poly([[6, 23], [9, 23], [8, 33], [3, 33]], '#e8455a'); s.r(6, 23, 6, 1, '#ffd23f'); } else { s.poly([[5, 23], [13, 23], [15, 31], [3, 31]], '#7a1a2a'); s.r(4, 24, 1, 6, '#a82a3c'); s.r(13, 24, 1, 6, '#a82a3c'); } } },
    backpack: { name: 'Explorer Pack', slot: 'back', draw(s, back) { if (back) { s.r(5, 22, 8, 8, '#8a5a3c'); s.r(5, 22, 8, 2, '#b07a52'); s.r(7, 25, 4, 2, '#6b4129'); s.p(9, 26, '#ffd23f'); } else { s.r(4, 23, 2, 5, '#8a5a3c'); s.r(12, 23, 2, 5, '#8a5a3c'); } } },
    angelwings: { name: 'Angel Wings', slot: 'back', draw(s) { for (const d of [-1, 1]) { const cx = d < 0 ? 4 : 13; s.poly([[cx, 24], [cx + d * 6, 18], [cx + d * 7, 22], [cx + d * 5, 27]], '#ffffff'); s.poly([[cx, 25], [cx + d * 5, 22], [cx + d * 4, 27]], '#dbe8f6'); } } },
    batwings: { name: 'Bat Wings', slot: 'back', draw(s) { for (const d of [-1, 1]) { const cx = d < 0 ? 5 : 12; s.poly([[cx, 23], [cx + d * 7, 19], [cx + d * 6, 23], [cx + d * 7, 26], [cx + d * 3, 25]], '#3d2a5a'); s.line(cx, 23, cx + d * 6, 20, '#6a4a9a'); } } },
    jetpack: { name: 'Meteor Jetpack', slot: 'back', draw(s, back) { const xs = back ? [5, 10] : [3, 13]; for (const x of xs) { s.r(x, 22, 3, 7, '#aeb3c2'); s.r(x, 22, 3, 1, '#eef0f6'); s.r(x, 29, 3, 1, '#4a4d5e'); s.p(x + 1, 30, '#ff7a2e'); s.p(x + 1, 31, '#ffd23f'); } } },
    banner: { name: 'Twechon Flag', slot: 'back', draw(s) { s.r(13, 10, 1, 20, '#7a4a28'); s.r(14, 10, 6, 5, '#5b34c4'); s.r(14, 10, 6, 1, '#7a52e6'); s.p(16, 12, '#ffd23f'); } },
    // the Ancient Shrine's relics
    strawHat: { name: 'Straw Hat', slot: 'hat', draw(s) { s.ell(8, 2.5, 10.6, 2, '#c99a3e'); s.ell(8, 2, 10, 1.6, '#e8c26a'); s.ell(8, 0, 6, 3, '#e8c26a'); s.ell(7, -1, 3.4, 1.2, '#f6dc96'); s.r(2, 1, 12, 1, '#e8455a'); } },
    pirateHat: { name: 'Pirate Hat', slot: 'hat', draw(s) { s.poly([[-2, 2], [18, 2], [14, -3], [8, -1], [2, -3]], '#2a2433'); s.r(0, 1, 16, 1, '#ffd23f'); s.disc(8, -1, 1.6, '#ffffff'); s.p(7, -1, '#2a2433'); s.p(9, -1, '#2a2433'); } },
    mushroomCap: { name: 'Mushroom Cap', slot: 'hat', draw(s) { s.ell(8, 1, 10, 5, '#e8455a'); s.ell(7, -1, 6, 2.4, '#ff7a8c'); s.r(-1, 2, 18, 2, '#f0e6d2'); for (const [x, y] of [[3, -1], [8, -3], [13, 0], [6, 1]]) s.disc(x, y, 1.2, '#ffffff'); } },
    frogHat: { name: 'Frog Hat', slot: 'hat', draw(s) { s.ell(8, 2, 8.6, 4.6, '#4fbf5a'); s.ell(7, 1, 6, 2.6, '#7bdc69'); for (const x of [3, 13]) { s.disc(x, -3, 2.6, '#4fbf5a'); s.disc(x, -3, 1.6, '#ffffff'); s.p(x, -3, '#1a1226'); } s.r(5, 3, 6, 1, '#e8455a'); } },
    knightHelm: { name: 'Knight Helm', slot: 'hat', draw(s, back) { s.ell(8, 3, 8.6, 6, '#9aa0b3'); s.ell(7, 1, 5, 3, '#c3c7d6'); if (!back) { s.r(3, 5, 11, 1, '#4a4d5e'); s.r(3, 7, 11, 1, '#4a4d5e'); } s.poly([[8, -3], [11, -9], [13, -5]], '#e8455a'); s.poly([[8, -3], [10, -8], [11, -4]], '#ff7a8c'); } },
    frostHat: { name: 'Frosty Hat', slot: 'hat', draw(s) { s.poly([[1, 2], [15, 2], [12, -6], [17, -4]], '#e8455a'); s.poly([[1, 2], [8, 2], [11, -5]], '#ff5b6e'); s.r(0, 1, 16, 3, '#ffffff'); s.disc(17, -4, 2, '#ffffff'); } },
    beret: { name: 'Painter Beret', slot: 'hat', draw(s) { s.ell(7, 1, 9, 3.4, '#8a2a4a'); s.ell(6, 0, 6, 2, '#b84a6e'); s.r(7, -3, 1, 2, '#8a2a4a'); s.r(0, 3, 15, 1, '#5e1a32'); } },
    crystalTiara: { name: 'Crystal Tiara', slot: 'hat', draw(s) { s.r(1, 2, 14, 1, '#c3c7d6'); for (const [x, h, c] of [[3, 3, '#8fe6fb'], [8, 6, '#b884ff'], [13, 3, '#8fe6fb'], [5, 2, '#ff9ad0'], [11, 2, '#ff9ad0']]) { s.poly([[x - 1.5, 2], [x + 1.5, 2], [x, 2 - h]], c); s.p(x, 1 - Math.floor(h / 2), '#ffffff'); } } },
    sprout: { name: 'Little Sprout', slot: 'hat', draw(s) { s.r(8, -4, 1, 6, '#3c9a3e'); s.poly([[8, -3], [3, -7], [4, -3]], '#7bdc69'); s.poly([[9, -4], [14, -8], [13, -4]], '#5fae6a'); s.p(5, -5, '#b8f0a8'); } },
    // faces
    eyepatch: { name: 'Eye Patch', slot: 'face', front: true, own: 1, draw(s) { s.line(2, 3, 14, 8, '#2a2433'); s.r(9, 5, 4, 3, '#2a2433'); s.p(10, 5, '#4a4458'); } },
    monocle: { name: 'Monocle', slot: 'face', front: true, own: 1, draw(s) { s.disc(11.5, 6.5, 2.3, '#ffd23f'); s.disc(11.5, 6.5, 1.4, '#c8f1fb'); s.p(11, 6, '#ffffff'); s.r(13, 8, 1, 6, '#ffd23f'); } },
    blush: { name: 'Rosy Cheeks', slot: 'face', front: true, own: 1, draw(s) { s.x.globalAlpha = .75; s.r(4, 9, 3, 1, '#ff7a9a'); s.r(12, 9, 3, 1, '#ff7a9a'); s.x.globalAlpha = 1; } },
    clownNose: { name: 'Clown Nose', slot: 'face', front: true, own: 1, draw(s) { s.disc(10, 8, 1.8, '#e8455a'); s.p(9, 7, '#ff9aa6'); } },
    heroMask: { name: 'Hero Mask', slot: 'face', front: true, own: 1, draw(s) { s.r(4, 5, 12, 3, '#2a1a50'); s.r(4, 5, 12, 1, '#5b34c4'); s.r(7, 6, 2, 1, '#ffffff'); s.r(11, 6, 2, 1, '#ffffff'); s.p(3, 6, '#2a1a50'); s.p(2, 7, '#2a1a50'); } },
    // shirts
    flannel: { name: 'Flannel Shirt', slot: 'shirt', draw(s) { shirt(s, '#c22f45', '#8a1a2a', true); s.r(6, 25, 6, 1, '#2a2433'); s.r(8, 23, 1, 5, '#2a2433'); s.p(11, 24, '#2a2433'); } },
    tuxedo: { name: 'Tuxedo', slot: 'shirt', draw(s, back) { shirt(s, '#2a2433', '#1a1226', true); if (!back) { s.r(8, 23, 2, 4, '#ffffff'); s.r(8, 23, 2, 1, '#e8455a'); s.p(9, 25, '#2a2433'); } } },
    raincoat: { name: 'Raincoat', slot: 'shirt', draw(s, back) { shirt(s, '#ffd23f', '#e0a800', true); s.r(6, 27, 6, 1, '#ffd23f'); if (!back) { s.p(9, 24, '#6b4129'); s.p(9, 26, '#6b4129'); } } },
    goldArmor: { name: 'Golden Armor', slot: 'shirt', draw(s) { shirt(s, '#ffd23f', '#c98a12', true); s.r(7, 24, 4, 1, '#fff08a'); s.p(9, 26, '#e8455a'); s.r(6, 27, 6, 1, '#c98a12'); } },
    pajamas: { name: 'Star Pajamas', slot: 'shirt', draw(s) { shirt(s, '#4f7ad8', '#2f4ea6', true); s.p(7, 24, '#ffd23f'); s.p(10, 26, '#ffd23f'); s.p(11, 24, '#ffffff'); s.p(6, 26, '#ffffff'); } },
    // backs
    butterflyWings: { name: 'Butterfly Wings', slot: 'back', draw(s) { for (const d of [-1, 1]) { const cx = d < 0 ? 5 : 12; s.poly([[cx, 23], [cx + d * 7, 17], [cx + d * 8, 22]], '#ff9ad0'); s.poly([[cx, 25], [cx + d * 6, 26], [cx + d * 3, 30]], '#9b7bff'); s.p(cx + d * 5, 20, '#ffffff'); s.p(cx + d * 4, 27, '#ffd23f'); } } },
    dragonWings: { name: 'Dragon Wings', slot: 'back', draw(s) { for (const d of [-1, 1]) { const cx = d < 0 ? 5 : 12; s.poly([[cx, 23], [cx + d * 9, 15], [cx + d * 8, 21], [cx + d * 9, 26], [cx + d * 4, 26]], '#c0402a'); s.line(cx, 23, cx + d * 9, 15, '#7a2418'); s.line(cx + d * 4, 21, cx + d * 8, 21, '#7a2418'); s.p(cx + d * 9, 15, '#ffd23f'); } } },
    guitar: { name: 'Guitar', slot: 'back', draw(s) { s.line(4, 16, 13, 30, '#6b4129'); s.ell(13, 28, 3.6, 3, '#e07a2e'); s.ell(12, 26, 2.6, 2.2, '#e07a2e'); s.disc(12.5, 27, 1, '#3a2433'); s.r(3, 14, 3, 3, '#3a2433'); } },
    turtleShell: { name: 'Turtle Shell', slot: 'back', draw(s, back) { if (back) { s.ell(9, 26, 6.4, 5, '#3c9a3e'); s.ell(9, 25, 4.4, 3.4, '#5fae6a'); s.r(7, 24, 4, 3, '#3c9a3e'); s.p(9, 23, '#7bdc69'); } else { s.r(3, 23, 2, 6, '#3c9a3e'); s.r(13, 23, 2, 6, '#3c9a3e'); } } },
    quiverBack: { name: 'Archer Quiver', slot: 'back', draw(s, back) { const x = back ? 7 : 12; s.r(x, 19, 4, 10, '#8a5a3c'); s.r(x, 19, 4, 1, '#b07a52'); for (const [dx, c] of [[0, '#e8455a'], [2, '#ffd23f'], [3, '#4fb0ea']]) { s.r(x + dx, 15, 1, 4, '#c4844d'); s.p(x + dx, 14, c); } } },
    emberband: { name: 'Ember Circlet', slot: 'hat', draw(s) { s.r(0, 2, 16, 2, '#7a2e20'); s.r(0, 2, 16, 1, '#c4553c'); for (const x of [3, 8, 13]) { s.poly([[x - 1.5, 2], [x + 1.5, 2], [x, -2]], '#ff7a2e'); s.p(x, 0, '#ffe27a'); } } },
  };

  // ---------- helpers ----------
  // a shirt covers the torso and the top of each arm (sleeves); long adds sleeves down to the elbows
  function shirt(s, c, d, long) {
    s.r(7, 23, 4, 1, c); s.r(6, 24, 6, 3, c); s.r(7, 27, 4, 1, c); s.r(6, 26, 2, 1, d); s.r(7, 27, 2, 1, d);
    s.p(5, 25, c); s.p(12, 25, c); if (long) { s.p(4, 26, c); s.p(13, 25, c); }
  }
  const grid = (s, rows, ox, oy, pal) => rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.' && pal[c]) s.p(ox + x, oy + y, pal[c]); }));
  function line(s, x0, y0, x1, y1, col) { // integer Bresenham: crisp single-pixel lines
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
    for (; ;) { s.p(x0, y0, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  // thin legs: x per row (4 rows from canvas row 28); upA/upB lift that foot one row
  const LEGS = [
    { a: [7, 7, 7, 7], b: [10, 10, 10, 10] },
    { a: [7, 7, 6, 5], b: [10, 10, 11, 12], upA: 1 },
    { a: [7, 7, 7, 7], b: [10, 10, 10, 10] },
    { a: [7, 7, 8, 8], b: [10, 10, 9, 9], upB: 1 },
  ];

  function build(id, facing, frame, hat, face, shirt_, back_) {
    const S = SKINS[id] || SKINS.verzee, back = facing === 'back', sw = frame === 'swing';
    const L = LEGS[sw ? 0 : frame % 4] || LEGS[0];
    const KK = S.k || K, A = Art.mk(W, H, 0), pal = { k: KK, w: S.w, s: S.s };
    const layer = (it, ox, oy) => { const Lr = Art.mk(W, H, 0); Lr.x.translate(OX + ox, OY + oy); it.draw(Lr, back, sw ? 0 : frame); Art.outline(Lr, K); A.x.drawImage(Lr.c, 0, 0); };
    const own = it => !it ? null : typeof it === 'function' ? { draw: it } : it; // a skin's own extra parts, head-space unless body: 1
    const ownLayer = it => { it = own(it); if (it) { A.x.setTransform(1, 0, 0, 1, 0, 0); layer(it, it.body ? 0 : HX, it.body ? 0 : HY); A.x.setTransform(1, 0, 0, 1, OX, OY); } };
    if (ACC[back_] && !back) layer(ACC[back_], 0, 0); // seen from the front, a back item peeks out behind the body
    A.x.translate(OX, OY);
    ownLayer(S.behind);
    const LY = S.legY || 28;
    const leg = (xs, up) => { const n = up ? 3 : 4; for (let i = 0; i < n; i++) A.p(xs[i], LY + i, KK); if (S.feet) A.r(xs[n - 1], LY + n, 2, 1, KK); };
    // body
    if (S.noLegs) { /* floats */ }
    else if (S.torso) { leg(L.a, L.upA); leg(L.b, L.upB); grid(A, TORSO, 6, 23, { k: KK, w: S.tw || S.w, s: S.ts || S.s }); }
    else if (S.blob) { leg(L.a, L.upA); leg(L.b, L.upB); }
    else {
      line(A, 8, 23, 8, 27, KK);
      line(A, 8, 27, L.a[3] - 1, 31 - (L.upA ? 1 : 0), KK); line(A, 9, 27, L.b[3] + 1, 31 - (L.upB ? 1 : 0), KK);
    }
    if (S.bmp) grid(A, back ? S.bmp.back : S.bmp.front, 1, 6, Object.assign({ k: KK }, S.bmp.pal)); // a whole sprite from a drawing (head, arms and hands); the legs still walk
    if (!S.noHead) grid(A, HEAD, HX, HY + (S.headDY || 0), pal);
    if (S.seam) line(A, 9, 23, 8, 27, K);
    if (S.hair) for (const [x, y, w, h] of S.hair) A.r(HX + x, HY + y, w, h, K);
    if (S.shine) { A.p(7, 24, '#ffffff'); for (const [x, y] of [[4, 1], [5, 1], [6, 2], [5, 3], [4, 4], [3, 5], [2, 5], [1, 4], [2, 3], [3, 2]]) A.p(HX + x, HY + y, K); for (const [x, y] of [[4, 2], [5, 2], [3, 3], [4, 3], [2, 4], [3, 4]]) A.p(HX + x, HY + y, '#ffffff'); }
    // arms
    const sway = sw ? 0 : [0, 1, 0, -1][frame % 4] || 0;
    const sh = S.sh || (S.torso ? [[6, 24], [11, 24]] : [[8, 24], [8, 24]]);
    const H0 = S.hand || [[3, 27], [14, 26]];
    const hl = sw ? [3, 25] : [H0[0][0] + sway, H0[0][1]], hr = sw ? [14, 19] : [H0[1][0] - sway, H0[1][1]];
    if (S.noLimbs) { /* floating hands are part of the skin */ }
    else if (S.hips && !sw) { line(A, 6, 24, 3, 26, KK); line(A, 3, 26, 5, 27, KK); line(A, 11, 24, 14, 26, KK); line(A, 14, 26, 12, 27, KK); A.r(4, 27, 2, 2, KK); A.r(12, 27, 2, 2, KK); }
    else {
      line(A, sh[0][0], sh[0][1], hl[0], hl[1], KK); line(A, sh[1][0], sh[1][1], hr[0], hr[1], KK);
      if (S.hands) { A.r(hl[0] - 1, hl[1], 2, 2, KK); A.r(hr[0], hr[1], 2, 2, KK); }
    }
    if (S.antennae) { line(A, HX + 4, HY, HX + 2, HY - 4, K); line(A, HX + 2, HY - 4, HX + 4, HY - 6, K); line(A, HX + 10, HY, HX + 11, HY - 4, K); line(A, HX + 11, HY - 4, HX + 13, HY - 5, K); for (const [x, y] of [[HX + 5, HY - 7], [HX + 14, HY - 6]]) { A.r(x - 1, y - 1, 3, 3, K); A.p(x, y, S.antennae); } }
    if (S.tvAntenna) { line(A, HX + 6, HY - 1, HX + 4, HY - 5, K); line(A, HX + 8, HY - 1, HX + 11, HY - 6, K); A.r(HX + 3, HY - 6, 2, 2, K); A.r(HX + 11, HY - 7, 2, 2, K); }
    // face
    const hp = (x, y, c = K) => A.p(HX + x, HY + (S.headDY || 0) + y, c);
    if (!back) {
      const f = S.face;
      if (f === 'verzee') { EYES.forEach(([x, y]) => hp(x, y)); SMILE.forEach(([x, y]) => hp(x, y)); }
      if (f === 'vortex') EYES.forEach(([x, y]) => hp(x, y, '#ffffff'));
      if (f === 'sticky') {
        const fc = S.faceCol || K, ec = S.eyeCol || fc;
        const eyeRows = [6];
        for (const y of eyeRows) { hp(6, y, ec); hp(11, y, ec); }
        const mouth = S.wavy ? [[3, 8], [4, 9], [5, 10], [6, 10], [7, 9], [8, 9], [9, 10], [10, 10], [11, 9], [12, 8]] : [[3, 8], [4, 9], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 9], [11, 8]];
        for (const [x, y] of mouth) hp(x, y, fc);
        if (S.brows) for (const [x, y] of [[2, 2], [3, 2], [4, 3], [5, 3], [6, 4], [7, 4], [15, 2], [14, 2], [13, 3], [12, 3], [11, 4], [10, 4]]) hp(x, y, S.brows);
      }
      if (f === 'angry') { hp(5, 4); hp(6, 4); hp(12, 4); hp(11, 4); A.r(HX + 6, HY + 5, 2, 2, K); A.r(HX + 10, HY + 5, 2, 2, K); for (const [x, y] of [[5, 10], [6, 9], [7, 9], [8, 9], [9, 9], [10, 10]]) hp(x, y); }
      if (f === 'mender' || f === 'shadowMender') {
        const pp = { k: K, p: f === 'mender' ? '#b000ff' : '#e07bff', P: f === 'mender' ? '#dc9cff' : '#ffffff' };
        grid(A, ['kk....', 'kPkk..', 'kppkkk', 'kppppk', '.kpppk', '..kkk.'], HX + 2, HY + 4, pp);
        grid(A, ['..kk', 'kkPk', 'kppk', 'kppk', '.kk.'], HX + 9, HY + 5, pp);
        for (const [x, y] of [[4, 11], [5, 10], [6, 10], [7, 10], [8, 10], [9, 11]]) hp(x, y, f === 'shadowMender' ? '#e07bff' : undefined); // the shadow's mouth glows purple like the others
      }
      // faces below were measured off Liam's drawings, scaled onto the 14px head (x 0-13, y 0-13)
      const px = (pts, c) => { for (const [x, y] of pts) hp(x, y, c); };
      if (f === 'mended') { // one big red eye under a black lid; the other half of the head is a wound (drawn in .over)
        px([[1, 5], [2, 5], [3, 6], [4, 6], [5, 6], [6, 7], [7, 7]]);
        for (const [y, a, b] of [[6, 1, 2], [7, 1, 5], [8, 1, 6], [9, 1, 6], [10, 2, 5]]) for (let x = a; x <= b; x++) hp(x, y, '#ff1010');
        px([[7, 8], [7, 9], [6, 10], [5, 11], [4, 11], [3, 11], [2, 11], [1, 10]]);
      }
      if (f === 'evil') { // long brows that run past the head, red eyes under their inner ends, a lopsided grin
        px([[-1, 3], [0, 4], [1, 4], [2, 5], [3, 5], [4, 6], [5, 7], [14, 3], [13, 4], [12, 4], [11, 5], [10, 6], [9, 7]]);
        A.r(HX + 5, HY + 8, 2, 2, '#ff1a1a'); A.r(HX + 10, HY + 8, 2, 2, '#ff1a1a');
        px([[2, 10], [3, 11], [4, 11], [5, 12], [6, 12], [7, 11], [8, 11], [9, 10], [10, 10]]);
      }
      if (f === 'neo') { // two big pink eyes looking to the side; the far one is cut off by the edge of the head
        const pp = { k: K, p: '#ff00c8' };
        grid(A, ['.kkkk.', 'kppppk', 'kppppk', 'kppppk', 'kppppk', '.kkkk.'], HX + 2, HY + 4, pp);
        grid(A, ['.kkkk', 'kpppk', 'kpppk', 'kpppk', 'kpppk', '.kkkk'], HX + 9, HY + 4, pp);
      }
      if (f === 'clint') { px([[5, 4], [6, 4], [5, 5], [6, 5], [5, 6], [6, 6], [5, 7], [6, 7], [5, 8], [6, 8], [9, 4], [10, 4], [9, 5], [10, 5], [9, 6], [10, 6], [9, 7], [10, 7], [9, 8], [10, 8], [3, 10], [4, 11], [5, 11], [6, 11], [7, 11], [8, 10]]); }
      if (f === 'levity') { // big plain white eyes looking to the side
        const pw = { k: K, w: '#ffffff' };
        grid(A, ['.kkkk.', 'kwwwwk', 'kwwwwk', 'kwwwwk', 'kwwwwk', '.kkkk.'], HX + 2, HY + 4, pw);
        grid(A, ['.kkkk', 'kwwwk', 'kwwwk', 'kwwwk', 'kwwwk', '.kkkk'], HX + 9, HY + 4, pw);
      }
      if (f === 'ravity') { // a seam down the middle that splits near the chin, and angry white eyes
        for (let y = 0; y <= 8; y++) hp(8, y);
        px([[7, 9], [7, 10], [6, 11], [6, 12], [9, 9], [9, 10], [10, 11], [10, 12]]);
        px([[2, 6], [3, 6], [4, 7], [5, 7], [6, 7], [7, 8], [3, 9], [4, 9], [5, 9], [12, 6], [11, 7], [10, 7], [9, 8], [10, 9], [11, 9]]);
        px([[3, 7], [3, 8], [4, 8], [5, 8], [6, 8], [12, 7], [10, 8], [11, 8], [12, 8]], '#ffffff');
      }
      if (f === 'blub') { // tall eyes, a smile low on the left, and a big outlined shine
        px([[5, 5], [5, 6], [5, 7], [5, 8], [5, 9], [10, 5], [10, 6], [10, 7], [10, 8], [10, 9], [3, 11], [4, 12], [5, 12], [6, 12], [7, 12], [8, 11]]);
        px([[4, 1], [5, 1], [6, 2], [5, 3], [4, 4], [3, 5], [2, 5], [1, 4], [2, 3], [3, 2]]);
        px([[4, 2], [5, 2], [3, 3], [4, 3], [2, 4], [3, 4]], '#ffffff');
      }
      if (f === 'sarah') { // hair covers the top and left of the head down to the fringe line (Liam's hair sheet); one 1x2 eye, a straight mouth
        const edge = [11.5, 11.5, 11.5, 11.5, 11.5, 11, 10, 9, 7, 4.5, 5.5, 6, 6, 5.5]; // the fringe line's height at each column
        for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) if (HEAD[y][x] !== '.' && HEAD[y][x] !== 'k' && y < edge[x]) hp(x, y, (x + y) % 3 ? '#eceef5' : '#d6dae6');
        px([[9, 4], [10, 5], [11, 6], [12, 6], [9, 5], [9, 6], [8, 7], [8, 8], [7, 9], [6, 10], [5, 11], [4, 11], [3, 11], [2, 11]]);
        px([[10, 8], [10, 9], [7, 11], [8, 11], [9, 11]]);
      }
      if (f === 'sandy') { // brown brows (the right one runs past the head), dot eyes, a wavy grin
        const B = KK;
        px([[1, 5], [2, 5], [3, 6], [4, 6], [5, 6], [6, 7], [14, 5], [13, 5], [12, 6], [11, 7], [4, 8], [12, 8]], B);
        px([[2, 9], [3, 10], [4, 10], [5, 11], [6, 11], [7, 10], [8, 11], [9, 11], [10, 10], [11, 9]], B);
      }
      if (f === 'alien') { for (const ex of [5, 10]) { A.r(HX + ex, HY + 4, 3, 4, K); hp(ex + 1, 5, '#ffffff'); } for (const [x, y] of [[6, 10], [7, 10], [8, 10]]) hp(x, y); }
      if (f === 'clone') { for (const ex of [6, 10]) for (let y = 4; y <= 7; y++) for (let x = ex; x < ex + 3; x++) hp(x, y, '#e07bff'); hp(6, 4, '#ffffff'); hp(10, 4, '#ffffff'); }
      if (f === 'shadow') { for (const ex of [7, 11]) for (let y = 5; y <= 7; y++) { hp(ex, y, '#e07bff'); hp(ex + 1, y, '#e07bff'); } hp(7, 5, '#ffffff'); hp(11, 5, '#ffffff'); for (const [x, y] of [[5, 10], [6, 9], [7, 10], [8, 9], [9, 10]]) hp(x, y, '#e07bff'); }
    }
    if (back && S.seam) for (let y = 0; y <= 13; y++) hp(8, y);
    if (back && S.hairBack) for (const [x, y] of [[1, 9], [2, 9], [3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [11, 9], [12, 9]]) hp(x, y);
    if (!back && S.dots) for (const [x, y, c] of S.dots) hp(x, y, c);
    if (S.bdots) for (const [x, y, c] of S.bdots) A.p(x, y, c);
    if (S.drip) { hp(3, 13, '#7a3aa8'); hp(3, 14, '#7a3aa8'); hp(9, 13, '#7a3aa8'); hp(9, 14, '#7a3aa8'); hp(9, 15, '#7a3aa8'); }
    if (S.grit) for (const [x, y] of [[4, 3], [9, 2], [3, 7], [10, 11], [5, 12]]) hp(x, y, '#b08040');
    ownLayer(S.over);
    // clothes and accessories, each outlined on its own layer
    A.x.setTransform(1, 0, 0, 1, 0, 0);
    if (ACC[shirt_]) layer(ACC[shirt_], 0, 0);
    if (ACC[back_] && back) layer(ACC[back_], 0, 0);
    for (const k of [face, hat]) {
      const it = ACC[k]; if (!it || (it.front && back)) continue;
      layer(it, HX - (it.own ? 0 : 1), HY + (S.hatDY || 0));
    }
    return A.c;
  }

  const cache = new Map();
  function get(skin, facing, frame, hat, face, shirt_, back_) {
    const k = `${skin}|${facing}|${frame}|${hat || ''}|${face || ''}|${shirt_ || ''}|${back_ || ''}`;
    if (!cache.has(k)) cache.set(k, build(skin, facing, frame, hat, face, shirt_, back_));
    return cache.get(k);
  }
  const urlCache = new Map();
  function url(skin, hat, face, shirt_, back_) { const k = `${skin}|${hat || ''}|${face || ''}|${shirt_ || ''}|${back_ || ''}`; if (!urlCache.has(k)) urlCache.set(k, get(skin, 'front', 0, hat, face, shirt_, back_).toDataURL()); return urlCache.get(k); }
  // one item on its own, for wardrobe buttons and rewards
  const wearUrl = id => { const a = ACC[id]; return url('verzee', a.slot === 'hat' ? id : null, a.slot === 'face' ? id : null, a.slot === 'shirt' ? id : null, a.slot === 'back' ? id : null); };
  return { SKINS, ACC, get, url, wearUrl, W, H };
})();
