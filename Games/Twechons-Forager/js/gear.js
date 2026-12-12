// Twechon's Forager — gear: shovels and bows in tiers (like pickaxes and swords), arrows, the Bowyer's Bench,
// enchanting with rare late-game ores, the drill moving things around, new skills, and traveller levels.
// Loaded right after data.js: the data tables below are added to DATA before the rest of the game reads them.

// ---------------- the tables ----------------
// shovels: miss = chance a dig finds nothing, extra = chance of a second find, energy = cost per dig
const SHOVELS = {
  none: { name: 'No shovel', tier: 0 },
  iron: { name: 'Iron Shovel', tier: 1, miss: .35, extra: 0, energy: 2 },
  gold: { name: 'Gold Shovel', tier: 2, miss: .28, extra: .15, energy: 1.8 },
  crystal: { name: 'Crystal Shovel', tier: 3, miss: .22, extra: .3, energy: 1.6 },
  void: { name: 'Void Shovel', tier: 4, miss: .16, extra: .45, energy: 1.4 },
  cosmic: { name: 'Cosmic Shovel', tier: 5, miss: .1, extra: .6, energy: 1.2 },
};
// bows: dmg per arrow (before the arrow's own bonus), cd = seconds between shots
const BOWS = {
  none: { name: 'No bow', tier: 0, dmg: 0 },
  wood: { name: 'Wooden Bow', tier: 1, dmg: 3, cd: .6 },
  iron: { name: 'Iron Bow', tier: 2, dmg: 5, cd: .55 },
  gold: { name: 'Gold Bow', tier: 3, dmg: 7, cd: .5 },
  crystal: { name: 'Crystal Bow', tier: 4, dmg: 10, cd: .45 },
  void: { name: 'Void Bow', tier: 5, dmg: 14, cd: .42 },
};
// magnets: passive gear (like shields) that pull items in from farther away; r = extra reach on top of the base tile
const MAGNETS = {
  none: { name: 'No magnet', tier: 0, r: 0 },
  iron: { name: 'Iron Magnet', tier: 1, r: .5 },
  gold: { name: 'Gold Magnet', tier: 2, r: 1 },
  crystal: { name: 'Crystal Magnet', tier: 3, r: 1.6 },
  void: { name: 'Void Magnet', tier: 4, r: 2.4 },
};
const DRILLS = { none: { name: 'No drill', tier: 0 }, basic: { name: 'Drill', tier: 1 } };
const GEAR_TABLES = { bow: BOWS, shovel: SHOVELS, magnet: MAGNETS, drill: DRILLS };
const ARROWS = ['voidArrow', 'ironArrow', 'arrow']; // best first: bows always fire the best you have
// enchanting ores, weakest to strongest; each unlocks a tier of enchantments
const ENCH_ORES = ['glimmerOre', 'runeOre', 'aetherOre', 'celestium'];
const ENCH_COINS = [400, 1200, 3000, 8000], ENCH_ORE_N = [3, 3, 3, 2];
const ROMAN = ['I', 'II', 'III', 'IV'];
// one enchantment per piece of gear; tier 1 needs Glimmer Ore ... tier 4 needs Celestium
const ENCH = {
  pick: { name: 'Pickaxe', list: [
    ['swift', 'Swift', 1, 'Mine 30% faster.', { mine: .3 }],
    ['fortune', 'Fortune', 2, 'Breaking things drops double 20% of the time.', { dbl: .2 }],
    ['prospector', 'Prospector', 3, 'Ores drop an extra piece half the time, and 3% of breaks spill coins.', { oreBonus: .5, jackpot: .03 }],
    ['midas', 'Midas Touch', 4, 'Coins drop twice as often from everything you break.', { coinDrop: 1 }]] },
  sword: { name: 'Sword', list: [
    ['keen', 'Keen Edge', 1, 'Your sword hits 3 harder.', { swordDmg: 3 }],
    ['vampiric', 'Vampiric', 2, 'Defeating an enemy heals half a heart 20% more often.', { lifesteal: .2 }],
    ['slayer', 'Slayer', 3, 'Deal 50% more damage to bosses and dungeon guardians.', { bossBane: .5 }],
    ['sweeping', 'Sweeping Edge', 4, 'Each swing also hits every enemy close to your target for half damage.', { sweep: 1 }]] },
  bow: { name: 'Bow', list: [
    ['power', 'Power', 1, 'Arrows hit 3 harder.', { bowDmg: 3 }],
    ['thrifty', 'Thrifty', 2, '40% chance a shot uses no arrow.', { arrowSave: .4 }],
    ['volley', 'Volley', 3, 'Every shot fires three arrows in a fan.', { bowMulti: 2 }],
    ['seeking', 'Seeking', 4, 'Arrows curve towards the nearest enemy.', { bowHoming: 1 }]] },
  shovel: { name: 'Shovel', list: [
    ['lucky', 'Lucky Dig', 1, 'Digging finds nothing half as often.', { digLuck: .5 }],
    ['treasure', 'Treasure Hunter', 2, '15% chance to also dig up a gem or gold ore.', { digGem: .15 }],
    ['delver', 'Deep Delver', 3, '6% chance to dig up Glimmer Ore (and now and then Rune Ore).', { digOre: .06 }],
    ['excavator', 'Excavator', 4, 'Each dig also digs the eight spots around it.', { digWide: 1 }]] },
  shield: { name: 'Shield', list: [
    ['thorny', 'Thorns', 1, 'Enemies that hit you take 3 damage.', { thorns: 3 }],
    ['evasion', 'Evasion', 2, '8% chance to dodge a hit.', { dodge: .08 }],
    ['bulwark', 'Bulwark', 3, 'Take 15% less damage.', { defense: .15 }],
    ['laststand', 'Last Stand', 4, 'Once a day, a hit that would make you faint leaves you with one heart.', { revive: 1 }]] },
  wand: { name: 'Wands', list: [
    ['potency', 'Potency', 1, 'Wand bolts hit 25% harder.', { wand: .25 }],
    ['quickcast', 'Quickcast', 2, 'Wands recharge 25% faster.', { wandCd: .25 }],
    ['echo', 'Echo', 3, 'Wands cast twice 30% of the time.', { wandMulti: .3 }],
    ['overcharge', 'Overcharge', 4, '15% chance a bolt hits three times as hard.', { wandCrit: .15 }]] },
};
const GEAR_HAS = { pick: () => true, sword: () => G.sword !== 'none', bow: () => G.bow !== 'none', shovel: () => G.shovel !== 'none', shield: () => G.shield !== 'none', wand: () => G.wands.length > 0 };
const GEAR_NOW = { pick: () => TOOLS[G.tool].name, sword: () => SWORDS[G.sword].name, bow: () => BOWS[G.bow].name, shovel: () => SHOVELS[G.shovel].name, shield: () => SHIELDS[G.shield].name, wand: () => `${G.wands.length} wand${G.wands.length === 1 ? '' : 's'}` };
const GEAR_ICON = { pick: () => 'pick_' + G.tool, sword: () => 'sword_' + (G.sword === 'none' ? 'iron' : G.sword), bow: () => 'bow_' + (G.bow === 'none' ? 'wood' : G.bow), shovel: () => 'shovel_' + (G.shovel === 'none' ? 'iron' : G.shovel), shield: () => 'shield_' + (G.shield === 'none' ? 'wood' : G.shield), wand: () => 'wand_' + (G.wand || 'spark') };
const enchOf = g => { const id = G.ench && G.ench[g]; return id ? ENCH[g].list.find(e => e[0] === id) : null; };
// the effects of every enchantment on gear you own (added into fx() alongside skills and artifacts)
function enchFxs() { const o = []; for (const g in G.ench || {}) { const e = enchOf(g); if (e && GEAR_HAS[g]()) o.push(e[4]); } return o; }

(() => {
  const { ITEMS, RECIPES, STRUCTS, RES, BIOMES, SKILLS, NPCS } = DATA;
  // the shovel is a tool now, in tiers; the old shovel item becomes an Iron Shovel when a save loads
  delete ITEMS.shovel; delete RECIPES.shovel;
  const gr = (gear, tier, inp, t) => ({ out: gear + '_' + tier, special: 'gear', gear, tier, in: inp, t, label: GEAR_TABLES[gear][tier].name });
  Object.assign(RECIPES, {
    ironShovel: gr('shovel', 'iron', { ironBar: 2, wood: 6 }, 6),
    goldShovel: gr('shovel', 'gold', { goldBar: 3, ironBar: 2 }, 8),
    crystalShovel: gr('shovel', 'crystal', { crystal: 3, goldBar: 2 }, 10),
    voidShovel: gr('shovel', 'void', { voidBar: 3, obsidian: 3 }, 12),
    cosmicShovel: gr('shovel', 'cosmic', { voidIngot: 2, starAlloy: 2 }, 14),
    woodBow: gr('bow', 'wood', { wood: 15, thread: 4 }, 6),
    ironBow: gr('bow', 'iron', { ironBar: 4, wood: 6, thread: 6 }, 8),
    goldBow: gr('bow', 'gold', { goldBar: 4, thread: 6 }, 9.6),
    crystalBow: gr('bow', 'crystal', { crystal: 4, silverBar: 3, thread: 8 }, 12.8),
    voidBow: gr('bow', 'void', { voidBar: 4, shadowEssence: 8, thread: 10 }, 16),
    ironMagnet: gr('magnet', 'iron', { ironBar: 4, copperBar: 2 }, 6),
    goldMagnet: gr('magnet', 'gold', { goldBar: 4, ironBar: 3 }, 8),
    crystalMagnet: gr('magnet', 'crystal', { crystal: 4, silverBar: 3 }, 10),
    voidMagnet: gr('magnet', 'void', { voidBar: 3, voidShard: 4 }, 12),
    magTower: { out: 'magTower', n: 1, in: {}, t: 1 },
    arrow: { out: 'arrow', n: 10, in: { wood: 2, stone: 1 }, t: 3 },
    ironArrow: { out: 'ironArrow', n: 10, in: { ironBar: 1, wood: 2 }, t: 4 },
    voidArrow: { out: 'voidArrow', n: 8, in: { voidShard: 1, ironBar: 1, wood: 2 }, t: 5 },
  });
  Object.assign(ITEMS, {
    arrow: { name: 'Arrow', desc: 'Ammo for bows. Bows fire your best arrows first.', sell: 1, ammo: 0 },
    ironArrow: { name: 'Iron Arrow', desc: 'Hits 2 harder than a plain arrow.', sell: 3, ammo: 2 },
    voidArrow: { name: 'Void Arrow', desc: 'Hits 5 harder and passes through every enemy in a line.', sell: 8, ammo: 5, pierce: 1 },
    glimmerOre: { name: 'Glimmer Ore', desc: 'A rare ore that hums softly. Powers tier I enchantments.', sell: 60 },
    runeOre: { name: 'Rune Ore', desc: 'Ore etched with glowing marks. Powers tier II enchantments.', sell: 120 },
    aetherOre: { name: 'Aether Ore', desc: 'Light as air and cold to the touch. Powers tier III enchantments.', sell: 220 },
    celestium: { name: 'Celestium', desc: 'A shard of a fallen star. Powers tier IV enchantments.', sell: 400 },
  });
  // the drill is a tool (like the shovel), not an item: old drills in bags become the tool when a save loads
  delete ITEMS.drill; RECIPES.drill = gr('drill', 'basic', RECIPES.drill.in, RECIPES.drill.t);
  const anvil = STRUCTS.anvil;
  anvil.recipes = anvil.recipes.filter(r => r !== 'shovel').concat(['ironShovel', 'goldShovel', 'crystalShovel', 'voidShovel', 'cosmicShovel', 'ironMagnet', 'goldMagnet', 'crystalMagnet', 'voidMagnet']);
  delete RECIPES.magTower;
  anvil.desc = 'Forges stronger pickaxes, swords, shields and shovels, and the drill.';
  Object.assign(STRUCTS, {
    bowyer: { cat: 'make', name: "Bowyer's Bench", w: 2, h: 2, kind: 'craft', cost: { wood: 20, thread: 6, ironBar: 2 }, desc: 'Makes bows and arrows.', recipes: ['woodBow', 'ironBow', 'goldBow', 'crystalBow', 'voidBow', 'arrow', 'ironArrow', 'voidArrow'] },
    magTower: { cat: 'auto', name: 'Magnet Tower', w: 1, h: 2, kind: 'magtower', cost: { ironBar: 6, copperBar: 4, stone: 10 }, desc: 'Pulls in loose items within 4 tiles and keeps them until you collect.' },
    enchanter: { cat: 'make', name: 'Enchanting Table', w: 2, h: 2, kind: 'enchant', cost: { obsidian: 12, amethyst: 6, crystal: 8, silverBar: 6 }, skill: 'enchanter', desc: 'Enchants your gear with rare ores. Better ores allow stronger enchantments.' },
  });
  // the enchanting ores: rare veins that only appear once you own many lands, and need a strong pickaxe
  Object.assign(RES, {
    glimmerRock: { name: 'Glimmer Vein', hp: 24, xp: 30, unlock: 14, tier: 3, drops: [['glimmerOre', 1, 1], ['stone', 1, 2]], coin: .6, coinN: [2, 4], glow: '255,236,140' },
    runeRock: { name: 'Rune Vein', hp: 32, xp: 45, unlock: 20, tier: 4, drops: [['runeOre', 1, 1], ['stone', 1, 2]], coin: .7, coinN: [2, 5], glow: '95,212,255' },
    aetherRock: { name: 'Aether Vein', hp: 40, xp: 60, unlock: 26, tier: 4, drops: [['aetherOre', 1, 1]], coin: .8, coinN: [3, 6], glow: '200,246,255' },
    celestRock: { name: 'Celestium Vein', hp: 52, xp: 90, unlock: 32, tier: 5, drops: [['celestium', 1, 1]], coin: 1, coinN: [4, 8], glow: '255,190,255' },
  });
  const W = (b, k, n) => { if (BIOMES[b]) BIOMES[b].weights[k] = n; };
  W('winter', 'glimmerRock', 2); W('gloom', 'glimmerRock', 2); W('jungle', 'glimmerRock', 1.5);
  W('volcano', 'runeRock', 1.6); W('desert', 'runeRock', 1.2);
  W('space', 'aetherRock', 1.6);
  W('void', 'celestRock', 1.2);
  // new skills, in the empty spots around the edge of the tree
  const S = (name, pos, icon, desc, fx = {}) => ({ name, pos, icon, desc, fx });
  Object.assign(SKILLS, {
    enchanter: S('Enchanter', [6, 0], 's_enchanter', 'Unlocks the Enchanting Table.'),
    arcane: S('Arcane Thrift', [7, 0], 'glimmerOre', 'Enchanting needs one less ore.', { enchOre: 1 }),
    runeLore: S('Rune Lore', [8, 0], 'runeOre', 'Enchanting ores drop double 25% of the time.', { enchOreDbl: .25 }),
    host: S('Host', [8, 1], 's_tent', 'Travellers in your homes gather 30% faster.', { homeFast: .3 }),
    landlord: S('Good Landlord', [8, 2], 's_house', 'Homes hold 50% more, and residents find an extra item 25% of the time.', { homeCap: .5, homeYield: .25 }),
    regular: S('Regular Customer', [8, 6], 'coin', 'Traveller shops and Market Stalls are 20% cheaper.', { shopCheap: .2 }),
    wholesale: S('Wholesale', [8, 7], 's_shop', 'Traveller shops and Market Stalls stock 50% more.', { shopMore: .5 }),
    archer: S('Archery', [0, 6], 'bow_wood', 'Arrows hit 2 harder.', { bowDmg: 2 }),
    quiver: S('Deep Quiver', [0, 7], 'arrow', '25% chance a shot uses no arrow.', { arrowSave: .25 }),
    digger: S('Digger', [0, 2], 'shovel_iron', 'Digging finds something 30% more often.', { digLuck: .3 }),
    tunneler: S('Tunneler', [0, 1], 'shovel_gold', 'Digging costs no energy.', { digFree: 1 }),
    mechanic: S('Mechanic', [6, 8], 's_rodIron', 'Auto-miners work 25% faster.', { rod: .25 }),
    masonry: S('Masonry', [2, 8], 'brick', 'Upgrading stations costs 25% less.', { upDisc: .25 }),
  });
  // wand power: skills, artifacts and a potion that add damage, reach, blast radius and extra bolts
  Object.assign(SKILLS, {
    arcanePower: S('Arcane Power', [1, 8], 'wand_ember', 'Wand bolts hit 20% harder.', { wand: .2 }),
    longReach: S('Long Reach', [0, 8], 'wand_frost', 'Wand bolts fly 50% farther, and wands aim at enemies from farther away.', { wandRange: .5 }),
    splitBolt: S('Split Bolt', [7, 8], 'wand_thorn', 'Wands fire one extra bolt.', { wandBolts: 1 }),
    blastRadius: S('Blast Radius', [8, 8], 'a_blast', 'Bolts burst where they land, hitting enemies within a tile and a half (fireballs burst even wider).', { wandSplash: 20 }),
    manaFlow: S('Mana Flow', [2, 0], 'wand_spark', 'Wands recharge 20% faster.', { wandCd: .2 }),
  });
  Object.assign(DATA.ARTIFACTS, {
    focusLens: { name: 'Focus Lens', icon: 'a_focus', desc: 'Wand bolts fly 40% farther.', fx: { wandRange: .4 } },
    prismCore: { name: 'Prism Core', icon: 'a_prism', desc: 'Wands fire one extra bolt.', fx: { wandBolts: 1 } },
    blastRune: { name: 'Blast Rune', icon: 'a_blast', desc: 'Bolts burst where they land, hitting enemies around them.', fx: { wandSplash: 16 } },
  });
  Object.assign(RECIPES, {
    focusLens: { out: 'focusLens', special: 'artifact', art: 'focusLens', in: { glass: 6, crystal: 4, silverBar: 2 }, t: 10, label: 'Focus Lens' },
    prismCore: { out: 'prismCore', special: 'artifact', art: 'prismCore', in: { amethyst: 6, crystal: 6, goldBar: 4 }, t: 12, label: 'Prism Core' },
    blastRune: { out: 'blastRune', special: 'artifact', art: 'blastRune', in: { ember: 10, magma: 6, obsidian: 6 }, t: 12, label: 'Blast Rune' },
    potArcane: { out: 'potArcane', n: 1, in: { glass: 1, amethyst: 2, glowcap: 2 }, t: 9.6 },
  });
  ITEMS.potArcane = { name: 'Arcane Potion', desc: 'Wand bolts hit 50% harder and wands fire an extra bolt for 120s.', use: 'potion', buff: 'arcane', dur: 120, sell: 50 };
  STRUCTS.cauldron.recipes.push('potArcane', 'focusLens', 'prismCore', 'blastRune');
  STRUCTS.cauldron.desc += ' Also makes wand charms.';
  // new requests for some travellers, about the new gear
  const Q = (id, q) => { if (NPCS[id]) NPCS[id].quests.push(q); };
  Q('clint', { need: { wood: 120, thread: 8 }, say: "A good bow starts with good wood. Bring me plenty and I'll carve you one.", reward: ['gear', 'bow', 'wood'] });
  Q('sandyStick', { need: { fossil: 3, clay: 40, bones: 20 }, say: 'I dug up a fine old shovel in the dunes. Swap you for some finds.', reward: ['gear', 'shovel', 'gold'] });
  Q('tinkerer', { need: { ironBar: 25, copperBar: 20, goldBar: 8 }, say: "I rebuilt my drill so it lifts whole buildings. Help me with the metal and it's yours.", reward: ['gear', 'drill', 'basic'] });
  Q('levity', { need: { flower: 50, cotton: 30 }, say: 'Arrows fly truer with flower-dyed feathers. Trust me on this.', reward: ['item', 'ironArrow', 60] });
  Q('ravity', { need: { obsidian: 25, magma: 20, ember: 15 }, say: 'Volcano glass makes the finest bow. Bring me the makings.', reward: ['gear', 'bow', 'gold'] });
  Q('hermit', { need: { crystal: 30, silverBar: 15, obsidian: 10 }, say: 'Ice and crystal make a shovel that never dulls. Fetch the makings.', reward: ['gear', 'shovel', 'crystal'] });
  Q('neoVortex', { need: { voidShard: 25, nullDust: 40, obsidian: 15 }, say: 'The void leaves glittering scraps behind. They hum. You can have them.', reward: ['item', 'glimmerOre', 3] });
})();

// ---------------- save data ----------------
function gearEnsure(g) {
  g.drill = DRILLS[g.drill] ? g.drill : 'none';
  if (Array.isArray(g.inv)) { const di = g.inv.findIndex(s => s && s.id === 'drill'); if (di >= 0) { g.inv.splice(di, 1); g.drill = 'basic'; } }
  for (const s of g.structs || []) if (s.store && s.store.drill) { delete s.store.drill; g.drill = 'basic'; }
  g.wandLvl = g.wandLvl || {};
  if (g.drill === 'none' && Array.isArray(g.bar)) g.bar = g.bar.map(v => v === 'drill' ? null : v);
  g.shovel = SHOVELS[g.shovel] ? g.shovel : 'none'; g.bow = BOWS[g.bow] ? g.bow : 'none'; g.magnet = MAGNETS[g.magnet] ? g.magnet : 'none'; g.ench = g.ench || {};
  if (Array.isArray(g.inv)) { const i = g.inv.findIndex(s => s && s.id === 'shovel'); if (i >= 0) { g.inv.splice(i, 1); if (g.shovel === 'none') g.shovel = 'iron'; } }
  if (g.shovel === 'none' && Array.isArray(g.bar)) g.bar = g.bar.map(v => v === 'shovel' ? null : v);
  if (g.bow === 'none' && Array.isArray(g.bar)) g.bar = g.bar.map(v => v === 'bow' ? null : v);
  for (const k in g.shopStock || {}) { const it = g.shopStock[k].items || {}; for (const id in it) if (!DATA.ITEMS[id]) delete it[id]; }
}
// a traveller's level: one more for every request you've finished for them
const tLvl = id => 1 + ((G.npcs[id] && G.npcs[id].stage) || 0);
const tMaxLvl = id => 1 + NPCS[id].quests.length;
const canMoveIn = id => G.npcs[id] && G.npcs[id].stage >= Math.min(2, NPCS[id].quests.length);

// ---------------- crafting gear ----------------
function gearBlock(r) {
  const T_ = GEAR_TABLES[r.gear], cur = T_[G[r.gear]].tier, tier = T_[r.tier].tier;
  if (cur >= tier) return 'Owned';
  if (tier > cur + 1) return `Needs ${Object.values(T_).find(t => t.tier === tier - 1).name}`;
  if (G.structs.some(s => s.q.some(q => RECIPES[q].special === 'gear' && RECIPES[q].gear === r.gear))) return 'In progress';
  return null;
}
function gearGive(kind, tier) {
  const T_ = GEAR_TABLES[kind]; if (T_[G[kind]].tier >= T_[tier].tier) return false;
  G[kind] = tier; if (kind !== 'magnet') autoSlot(kind); fxDirty();
  if (kind === 'drill') { reveal('tool', 'drill', 'Drill', 'Select it on your hotbar: aim at a building, tree or rock to move it, or at landfill to drill it out.'); return true; }
  if (kind === 'magnet') { reveal('gear', 'magnet_' + tier, T_[tier].name, `You pick things up from ${Math.round((1 + MAGNETS[tier].r) * 100)}% as far away. It works from your bag.`); return true; }
  reveal('tool', kind + '_' + tier, T_[tier].name, kind === 'bow' ? `Shoots for ${BOWS[tier].dmg}. Make arrows at the Bowyer's Bench, then select it on your hotbar.` : 'Select it on your hotbar and use it on bare ground to dig.');
  return true;
}

// ---------------- bows ----------------
let bowCD = 0, digCD = 0, outOfArrowsT = 0, wandDir = { x: 1, y: 0 };
// where a wand fires when nothing is close: the way you last walked (or are facing)
function wandAim() { return { x: G.p.x + wandDir.x * 140, y: G.p.y - 8 + wandDir.y * 140, res: 1 }; }
const bestArrow = () => ARROWS.find(id => count(id) > 0) || null;
function shootBow(f) {
  if (bowCD > 0 || G.bow === 'none') return;
  const a = bestArrow();
  if (!a) { if (time > outOfArrowsT) { toast("Out of arrows. Make some at the Bowyer's Bench."); outOfArrowsT = time + 4; } return; }
  const B = BOWS[G.bow]; bowCD = B.cd * (1 - Math.min(.5, fx('swingFast')));
  if (Math.random() >= fx('arrowSave')) take(a, 1);
  G.energy = Math.max(0, G.energy - .6 * Math.max(.3, 1 - fx('thrift')));
  faceToward(f.x, f.y - 8); swingT = 0; swingWep = 'bow';
  const sx = G.p.x + G.dir * 6, sy = G.p.y - 14, ang = Math.atan2(f.y - 8 - sy, f.x - sx), crit = Math.random() < fx('crit');
  const n = 1 + Math.round(fx('bowMulti')), sp = 270, it = ITEMS[a];
  const d = Math.round((B.dmg + (it.ammo || 0) + fx('bowDmg') + fx('dmg') + emberDmg()) * (crit ? 2 : 1) * 100) / 100;
  for (let j = 0; j < n; j++) {
    const aa = ang + (n > 1 ? (j - (n - 1) / 2) * .2 : 0);
    shots.push({ x: sx, y: sy, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, t: 0, life: .9, dmg: d, col: a === 'voidArrow' ? '#b884ff' : '#e8d8b0', arrow: a, pierce: it.pierce ? 1 : 0, hit: [], homing: fx('bowHoming') ? 1 : 0 });
  }
  Snd.swish(); uiDirty(true);
}
function drawArrowShot(p) {
  const a = Math.atan2(p.vy, p.vx), x = Math.round(p.x), y = Math.round(p.y);
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = '#1d1424'; ctx.fillRect(-7, -1, 12, 3);
  ctx.fillStyle = p.arrow === 'voidArrow' ? '#4a2a8a' : '#a0673a'; ctx.fillRect(-6, 0, 9, 1);
  ctx.fillStyle = p.arrow === 'voidArrow' ? '#b884ff' : p.arrow === 'ironArrow' ? '#eef0f6' : '#aeb3c2'; ctx.fillRect(3, -1, 3, 3); ctx.fillRect(6, 0, 1, 1);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-7, -2, 2, 1); ctx.fillRect(-7, 2, 2, 1);
  ctx.restore();
}

// ---------------- shovels ----------------
function digTry() {
  if (digCD > 0) return;
  if (G.shovel === 'none') { toast('You need a shovel. Forge one at the Anvil.'); Snd.err(); return; }
  digCD = .45; dig();
}

// ---------------- the drill moves things ----------------
let gCarry = null; // { s, from: {tx, ty} } for a building, or { res, from: k } for a tree or rock
let drillCD = 0;
// the landfill tile nearest a point (within r pixels) that nothing stands on
function fillNear(w, r) {
  let best = null, bd = r; const tx0 = Math.floor(w.x / T), ty0 = Math.floor(w.y / T);
  for (let y = ty0 - 2; y <= ty0 + 2; y++) for (let x = tx0 - 2; x <= tx0 + 2; x++) {
    const k = y * WT + x; if (!G.fill[k] || occAt(x, y)) continue;
    const d = Math.hypot((x + .5) * T - w.x, (y + .5) * T - w.y); if (d < bd) { bd = d; best = k; }
  }
  return best;
}
function drillUse() {
  if (gCarry || drillCD > 0) return; drillCD = .35;
  const tapped = !!heldAt, w = heldAt || { x: G.p.x + (G.dir || 1) * 14, y: G.p.y - 4 };
  const tx = Math.floor(w.x / T), ty = Math.floor(w.y / T), k = ty * WT + tx;
  const far = Math.hypot(w.x - G.p.x, w.y - (G.p.y - 6)) > 80;
  const s = far ? null : structAtPoint(w.x, w.y) || (occAt(tx, ty) > 0 ? G.structs[occAt(tx, ty) - 1] : null);
  const res = far ? null : G.res[k] ? k : null;
  // landfill first if that's what you aimed at (or nothing else is there), searched around the spot so it isn't fussy
  const fk = fillNear(w, tapped ? 14 : 18) ?? (!s && res === null ? fillNear({ x: G.p.x, y: G.p.y - 4 }, 34) : null);
  if (fk !== null && fk !== undefined && !(s && STRUCTS[s.k].kind !== 'fill' && fk !== k)) { const keep = heldAt; heldAt = { x: (fk % WT + .5) * T, y: ((fk / WT | 0) + .5) * T }; drillFill(); heldAt = keep; swingT = 0; swingWep = 'drill'; return; }
  if (far) { toast('Get closer to what you want to move.'); Snd.err(); return; }
  if (G.energy < 2) { toast('Too tired to drill. Eat something.'); Snd.err(); return; }
  if (s && STRUCTS[s.k].kind !== 'fill') {
    const i = G.structs.indexOf(s); G.structs.splice(i, 1); rebuildOcc();
    gCarry = { s, from: { tx: s.tx, ty: s.ty } }; buildMode = s.k; updateBuildBar();
    G.energy -= 2; swingT = 0; swingWep = 'drill'; carryFx(structCenter(s)); toast(`Picked up the ${STRUCTS[s.k].name}. Tap where it should go. Esc puts it back.`);
    return;
  }
  if (res !== null) {
    const r = G.res[k]; delete G.res[k]; rebuildOcc();
    gCarry = { res: r, from: k }; G.energy -= 2; swingT = 0; swingWep = 'drill'; carryFx({ x: (tx + .5) * T, y: (ty + .5) * T });
    toast(`Picked up the ${RES[r.t].name}. Tap an empty spot to set it down. Esc puts it back.`);
    return;
  }
  toast('Aim at a building, tree, rock or landfill tile.'); Snd.err();
}
function carryFx(c) { for (let i = 0; i < 14; i++) puff(c.x, c.y, i % 2 ? '#e8e0f0' : '#ffd23f', 50, .6, 2); shake(1.2, .12); Snd.swish(); }
// called by placeStruct while a building is being carried
function dropCarry(tx, ty) {
  const s = gCarry.s;
  if (!canPlace(s.k, tx, ty)) { Snd.err(); return false; }
  const dx = tx - s.tx, dy = ty - s.ty; s.tx = tx; s.ty = ty; G.structs.push(s); rebuildOcc();
  if (s.who && G.npcs[s.who] && STRUCTS[s.k].kind === 'home') { const n = G.npcs[s.who], b = structBase(s); n.hx = b.x; n.hy = b.y + 10; }
  if (G.bed && G.bed.tx === gCarry.from.tx && G.bed.ty === gCarry.from.ty) { G.bed.tx += dx; G.bed.ty += dy; }
  gCarry = null; buildMode = null; updateBuildBar(); carryFx(structCenter(s)); Snd.place(); save();
  return true;
}
function carryBack() {
  if (!gCarry) return;
  if (gCarry.s) { G.structs.push(gCarry.s); }
  else if (!occ[gCarry.from] && !G.res[gCarry.from]) G.res[gCarry.from] = gCarry.res;
  else spawnDrop(RES[gCarry.res.t].drops[0][0], 1, G.p.x, G.p.y - 10, true);
  gCarry = null; rebuildOcc(); Snd.click(); save();
}
const carryTile = w => { const tx = Math.floor(w.x / T), ty = Math.floor(w.y / T); return { tx, ty, k: ty * WT + tx, ok: owned(tx, ty) && !occAt(tx, ty) && !G.res[ty * WT + tx] && !(Math.floor(G.p.x / T) === tx && Math.floor((G.p.y - 2) / T) === ty) }; };
// a tap while carrying a tree or rock sets it down there
function carryClick(w) {
  if (!gCarry || !gCarry.res) return false;
  const c = carryTile(w); if (!c.ok) { Snd.err(); return true; }
  G.res[c.k] = Object.assign(gCarry.res, { born: time, sq: 0, sv: 0 }); gCarry = null; rebuildOcc();
  carryFx({ x: (c.tx + .5) * T, y: (c.ty + .5) * T }); Snd.place(); save(); return true;
}
function drawCarry() {
  if (!gCarry || !gCarry.res) return;
  const w = ptr.x > -999 ? toWorld(ptr.x, ptr.y) : { x: G.p.x + G.dir * 18, y: G.p.y }, c = carryTile(w), sp = sprOf(gCarry.res);
  ctx.fillStyle = c.ok ? 'rgba(123,220,105,.35)' : 'rgba(232,69,90,.4)'; ctx.fillRect(c.tx * T, c.ty * T, T, T);
  if (sp) { ctx.globalAlpha = .75; ctx.drawImage(sp, Math.round((c.tx + .5) * T - sp.width / 2), (c.ty + 1) * T - sp.height + 2); ctx.globalAlpha = 1; }
}

// ---------------- every frame ----------------
// sprinting: hold the sprint key (Shift), click the left stick on a controller, or tap Run on touch screens; it costs energy
let sprintOn = false, sprintTap = false, sprintMsgT = 0;
const sprinting = () => (sprintOn || sprintTap || !!(SET.keys.sprint && keys.has(SET.keys.sprint))) && G.energy > 0;
const SPRINT_SPEED = .6, SPRINT_COST = 2.5; // 60% faster, energy per second
function magTowerTick(dt) {
  for (const s of G.structs) {
    if (STRUCTS[s.k].kind !== 'magtower') continue;
    const c = structCenter(s), R = 64; s.store = s.store || {};
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; if (d.t < .8 || d.own) continue;
      const dx = c.x - d.x, dy = c.y - 6 - d.y, dist = Math.hypot(dx, dy); if (dist > R) continue;
      if (dist < 8) { s.store[d.id] = (s.store[d.id] || 0) + d.n; drops.splice(i, 1); if (Math.random() < .3) puff(c.x, c.y - 10, '#8fe6fb', 20, .3, 1); continue; }
      const a = Math.min(1, 200 / (dist + 30)) * 7; d.vx += dx / dist * a; d.vy += dy / dist * a;
    }
  }
}
function collectTower(s) {
  const st = s.store || {}, ids = Object.keys(st);
  if (!ids.length) { toast('Nothing yet. It pulls in loose items within 4 tiles.'); Snd.click(); return; }
  for (const id of ids) { if (id === 'coin') { const c = gainCoins(st[id]); feedAdd('coin', c); delete st[id]; continue; } const left = addItem(id, st[id]); if (st[id] - left) feedAdd(id, st[id] - left); if (left) st[id] = left; else delete st[id]; }
  if (Object.keys(st).length) toast('Your bag is full. The rest stays in the tower.');
  Snd.pick(4); save();
}
function gearTick(dt) {
  bowCD -= dt; digCD -= dt; drillCD -= dt; magTowerTick(dt); bombTick(dt);
  if (sprinting() && moving) { G.energy = Math.max(0, G.energy - SPRINT_COST * Math.max(.3, 1 - fx('thrift')) * dt); if (Math.random() < dt * 14) puff(G.p.x - G.dir * 4, G.p.y, '#e8e0d0', 18, .35, 1); if (G.energy <= 0 && time > sprintMsgT) { toast('Too tired to sprint. Eat something.'); sprintMsgT = time + 5; } }
  const K = SET.keys, h = k => keys.has(k);
  const ax = (h(K.right) || h('arrowright') ? 1 : 0) - (h(K.left) || h('arrowleft') ? 1 : 0), ay = (h(K.down) || h('arrowdown') ? 1 : 0) - (h(K.up) || h('arrowup') ? 1 : 0);
  if (ax || ay) { const l = Math.hypot(ax, ay); wandDir = { x: ax / l, y: ay / l }; } else if (!wandDir.y && Math.sign(wandDir.x) !== (G.dir || 1)) wandDir.x = G.dir || 1;
  if (gCarry && gCarry.s && buildMode !== gCarry.s.k) carryBack(); // build mode was cancelled: put it back
  // the action key with a tree or rock in hand sets it down in front of you
  if (gCarry && gCarry.res && keys.has(SET.keys.action) && !(typeof ptr !== 'undefined' && ptr.down)) carryClick({ x: G.p.x + (G.dir || 1) * 18, y: G.p.y - 2 });
}
addEventListener('keydown', e => { if (e.key === 'Escape' && gCarry && gCarry.res) carryBack(); });

// ---------------- the Enchanting Table ----------------
let enchTab = 'pick';
function enchCost(tier) {
  const ore = ENCH_ORES[tier - 1], n = Math.max(1, ENCH_ORE_N[tier - 1] - fx('enchOre'));
  return { [ore]: n, coin: ENCH_COINS[tier - 1] };
}
const enchCan = c => Object.entries(c).every(([id, n]) => id === 'coin' ? G.coins >= n : count(id) >= n);
function enchantHTML() {
  const g = enchTab, E = ENCH[g], has = GEAR_HAS[g](), cur = enchOf(g);
  let h = `<div class="subtabs">${Object.keys(ENCH).map(k => `<button class="tab sm${k === g ? ' on' : ''}" data-egear="${k}">${img(GEAR_ICON[k]())}<span>${ENCH[k].name}</span></button>`).join('')}</div>`;
  h += `<div class="detail card">${img(GEAR_ICON[g](), 'hpic')}<div><b>${has ? GEAR_NOW[g]() : `No ${E.name.toLowerCase()} yet`}</b><p class="does">${cur ? `Enchanted with <b class="ok">${cur[1]} ${ROMAN[cur[2] - 1]}</b>: ${cur[3]}` : has ? 'Not enchanted. Each piece of gear holds one enchantment; a new one replaces the old.' : `Get a ${E.name.toLowerCase()} first.`}</p>${cur ? '<p class="sub">Enchantments stay when you upgrade to a better one.</p>' : ''}</div></div>`;
  h += `<div class="list">${E.list.map(([id, name, tier, desc]) => {
    const c = enchCost(tier), on = cur && cur[0] === id;
    return `<div class="rcard card${on ? ' on' : ''}">${img(ENCH_ORES[tier - 1], 'big')}<div class="ci"><b>${name} ${ROMAN[tier - 1]}</b><p class="sub">${desc}</p><div class="costs">${Object.entries(c).map(([id2, n]) => `<span class="cost ${(id2 === 'coin' ? G.coins : count(id2)) >= n ? 'ok' : 'no'}" ${id2 === 'coin' ? '' : `data-tip="i:${id2}"`}>${img(id2)}${id2 === 'coin' ? fmtN(n) : `${count(id2)}/${n}`}</span>`).join('')}</div></div>
      <button class="pbtn y" data-ench="${g}:${id}" ${has && !on && enchCan(c) ? '' : 'disabled'}>${on ? 'Active' : 'Enchant'}</button></div>`;
  }).join('')}</div><p class="sub">Glimmer Ore comes from rare veins once you own 14 lands; Rune, Aether and Celestium need even more lands, far lands and the strongest pickaxes.</p>`;
  return h;
}
function enchantDo(g, id) {
  const e = ENCH[g].list.find(x => x[0] === id); if (!e || !GEAR_HAS[g]()) return;
  const c = enchCost(e[2]); if (!enchCan(c)) { toast('Not enough ore or coins.'); Snd.err(); return; }
  for (const [k, n] of Object.entries(c)) { if (k === 'coin') G.coins -= n; else take(k, n); }
  G.ench[g] = id; fxDirty(); Snd.level(); ring(G.p.x, G.p.y - 14, '#b884ff', 22);
  for (let i = 0; i < 24; i++) puff(G.p.x, G.p.y - 14, i % 2 ? '#e7d4ff' : '#b884ff', 60, .8, 2, -20);
  reveal('upgrade', GEAR_ICON[g] ? GEAR_ICON[g]() : 'glimmerOre', `${e[1]} ${ROMAN[e[2] - 1]}`, `${GEAR_NOW[g]()}: ${e[3]}`, '#b884ff'); renderUI(); save();
}

// ---------------- the pictures ----------------
function gearArt() {
  const { mk, outline, spr, urls } = Art;
  const reg = (name, s, icon = true) => { outline(s); spr[name] = s.c; if (icon) { spr['i_' + name] = s.c; urls[name] = s.c.toDataURL(); } return s.c; };
  const SH = { iron: ['#d9dce6', '#9aa0b3'], gold: ['#ffd23f', '#d1931a'], crystal: ['#8fe6fb', '#3aa8cf'], void: ['#b884ff', '#4a2a8a'], cosmic: ['#fff4b8', '#2fbf62'] };
  for (const [k, [hi, lo]] of Object.entries(SH)) {
    const c = mk(14, 14, 0); c.line(3, 2, 8, 7, '#7a4a28'); c.line(4, 2, 9, 7, '#a0673a'); c.r(2, 1, 3, 1, '#7a4a28');
    c.poly([[8, 6], [12, 9], [11, 13], [7, 12], [6, 8]], lo); c.poly([[8, 6], [12, 9], [9, 10]], hi); c.p(9, 11, hi); reg('shovel_' + k, c);
  }
  urls.shovel = urls.shovel_iron; // older pages still ask for the plain shovel picture
  if (spr.i_drill) { spr.drill = spr.i_drill; spr.drill_basic = spr.i_drill; urls.drill_basic = urls.drill; } // the drill in your hand
  const BW = { wood: ['#c4844d', '#7a4a28'], iron: ['#d9dce6', '#7f8296'], gold: ['#ffd23f', '#b07a12'], crystal: ['#8fe6fb', '#2f8ab0'], void: ['#b884ff', '#3a1f70'] };
  for (const [k, [hi, lo]] of Object.entries(BW)) {
    const c = mk(14, 14, 0);
    c.line(4, 1, 4, 13, '#f0e6d2');
    for (let i = 0; i <= 24; i++) { const t = i / 24, x = 4 + 6 * Math.sin(Math.PI * t), y = 1 + 12 * t; c.p(x, y, lo); c.p(x - 1, y, i % 6 < 3 ? hi : lo); }
    c.r(9, 6, 2, 3, '#5c3520'); c.p(4, 1, hi); c.p(4, 13, hi); reg('bow_' + k, c);
  }
  const AR = { arrow: ['#a0673a', '#aeb3c2'], ironArrow: ['#a0673a', '#eef0f6'], voidArrow: ['#4a2a8a', '#b884ff'] };
  for (const [k, [shaft, head]] of Object.entries(AR)) {
    const c = mk(14, 14, 0); c.line(2, 12, 10, 4, shaft); c.poly([[9, 3], [13, 1], [11, 5]], head); c.p(12, 2, '#ffffff');
    c.r(1, 10, 2, 2, '#ffffff'); c.r(3, 12, 2, 1, k === 'voidArrow' ? '#b884ff' : '#e8455a'); c.p(2, 13, '#e8455a'); reg(k, c);
  }
  // ores and their veins
  const ORE = { glimmerOre: [['#8a8494', '#5e5868', '#b0aab8'], '#fff3a0', '#ffd23f'], runeOre: [['#3e4a5e', '#262f40', '#5a6a82'], '#5fd4ff', '#2a9ad6'], aetherOre: [['#d6eef8', '#9cc4d6', '#ffffff'], '#ffffff', '#8fe6fb'], celestium: [['#3a2a5e', '#221838', '#5a4a86'], '#ffd9ff', '#ff9ae6'] };
  for (const [k, [pal, a, b]] of Object.entries(ORE)) {
    const c = mk(14, 14, 0); c.ell(7, 7.5, 5.5, 4.5, pal[1]); c.ell(6.5, 6.8, 4.6, 3.6, pal[0]); c.p(5, 5, pal[2]);
    for (const [x, y] of [[5, 8], [8, 5], [9, 9]]) { c.r(x, y, 2, 2, b); c.p(x, y, a); }
    reg(k, c);
    const v = mk(18, 15, 2); v.ell(9, 9, 7.5, 5.6, pal[1]); v.ell(8.5, 8, 6.6, 4.8, pal[0]); v.ell(6.5, 6.2, 2.6, 1.6, pal[2]);
    for (const [x, y] of [[5, 8], [10, 5], [12, 10], [8, 11], [13, 7], [7, 5]]) { v.r(x, y, 2, 2, b); v.p(x, y, a); }
    if (k === 'runeOre') { v.line(6, 8, 9, 8, a); v.line(8, 7, 8, 10, a); }
    if (k === 'celestium') { v.p(9, 2, '#ffffff'); v.p(8, 3, a); v.p(10, 3, a); v.p(9, 4, a); }
    reg({ glimmerOre: 'glimmerRock', runeOre: 'runeRock', aetherOre: 'aetherRock', celestium: 'celestRock' }[k], v, false);
  }
  { const c = mk(14, 14, 0); c.r(6, 1, 2, 3, '#c9b08a'); c.r(5, 3, 4, 2, '#c8f1fb'); c.disc(7, 9, 4.4, '#c8f1fb'); c.disc(7, 9.4, 3.4, '#9b5cf0'); c.r(4, 8, 6, 1, '#dcc2ff'); c.p(5, 7, '#ffffff'); c.p(8, 10, '#ffd23f'); reg('potArcane', c); }
  { const c = mk(14, 14, 0); c.disc(7, 7, 5.5, '#7a4a28'); c.disc(7, 7, 4.4, '#8fe6fb'); c.disc(6, 6, 2, '#e6fbff'); c.p(5, 5, '#ffffff'); c.r(10, 10, 3, 3, '#a0673a'); reg('a_focus', c); }
  { const c = mk(14, 14, 0); c.poly([[7, 1], [12, 7], [7, 13], [2, 7]], '#9b5cf0'); c.poly([[7, 1], [7, 13], [2, 7]], '#dcc2ff'); c.line(7, 4, 7, 10, '#ffffff'); c.p(10, 6, '#ffd23f'); c.p(4, 8, '#5fd4ff'); reg('a_prism', c); }
  { const c = mk(14, 14, 0); c.r(2, 2, 10, 10, '#4a3a60'); c.r(3, 3, 8, 8, '#2a2236'); c.disc(7, 7, 3, '#ff7a2e'); c.disc(7, 7, 1.6, '#ffd23f'); for (const [x, y] of [[7, 3], [7, 11], [3, 7], [11, 7]]) c.p(x, y, '#ff7a2e'); reg('a_blast', c); }
  const MG_ = { iron: ['#aeb3c2', '#7f8296'], gold: ['#ffd23f', '#d1931a'], crystal: ['#8fe6fb', '#3aa8cf'], void: ['#b884ff', '#4a2a8a'] };
  for (const [k, [hi, lo]] of Object.entries(MG_)) {
    const c = mk(14, 14, 0); c.r(2, 2, 3, 8, lo); c.r(9, 2, 3, 8, lo); c.r(2, 9, 10, 3, lo); c.r(3, 2, 1, 8, hi); c.r(10, 2, 1, 8, hi); c.r(3, 10, 8, 1, hi);
    c.r(2, 1, 3, 2, '#e8455a'); c.r(9, 1, 3, 2, '#eef0f6'); reg('magnet_' + k, c);
  }
  { const s = mk(16, 34, 2); s.r(5, 10, 6, 24, '#7f8296'); s.r(5, 10, 2, 24, '#aeb3c2'); s.r(2, 30, 12, 4, '#4a4d5e');
    s.r(1, 0, 4, 9, '#e8455a'); s.r(11, 0, 4, 9, '#eef0f6'); s.r(1, 7, 14, 4, '#7f8296'); s.r(1, 7, 14, 1, '#aeb3c2'); s.disc(8, 20, 2, '#8fe6fb'); s.p(7, 19, '#ffffff');
    reg('magTower', s, false); urls.s_magTower = s.c.toDataURL(); }
  // the Bowyer's Bench and the Enchanting Table
  { const s = mk(32, 26, 2);
    s.r(1, 10, 30, 6, '#a0673a'); s.r(1, 10, 30, 2, '#c4844d'); s.r(3, 16, 3, 10, '#7a4a28'); s.r(26, 16, 3, 10, '#7a4a28'); s.r(3, 20, 26, 2, '#7a4a28');
    for (let i = 0; i <= 20; i++) { const t = i / 20; s.p(6 + 18 * t, 8 - Math.sin(Math.PI * t) * 7, '#5c3520'); s.p(6 + 18 * t, 9 - Math.sin(Math.PI * t) * 7, '#8a5a30'); }
    s.line(6, 8, 24, 8, '#f0e6d2');
    for (const x of [23, 25, 27]) { s.line(x, 22, x + 2, 12, '#c4844d'); s.p(x + 2, 11, '#aeb3c2'); s.p(x, 23, '#e8455a'); }
    s.r(8, 12, 5, 2, '#f0e6d2'); s.r(14, 12, 4, 2, '#e8455a');
    reg('bowyer', s, false); urls.s_bowyer = s.c.toDataURL(); }
  { const s = mk(32, 30, 2);
    s.poly([[4, 30], [6, 14], [26, 14], [28, 30]], '#3a2a4e'); s.poly([[6, 14], [26, 14], [25, 18], [7, 18]], '#5a4a7a');
    s.r(4, 12, 24, 4, '#6a3ac0'); s.r(4, 12, 24, 1, '#9b5cf0'); s.r(6, 16, 3, 6, '#6a3ac0'); s.r(23, 16, 3, 6, '#6a3ac0');
    s.r(9, 8, 7, 5, '#f0e6d2'); s.r(16, 8, 7, 5, '#e6dcc4'); s.r(15, 8, 2, 5, '#a0673a'); for (const y of [9, 11]) { s.r(10, y, 5, 1, '#b884ff'); s.r(17, y, 5, 1, '#b884ff'); }
    s.poly([[16, 0], [19, 3], [16, 6], [13, 3]], '#5fd4ff'); s.poly([[16, 0], [16, 6], [13, 3]], '#c8f6ff'); s.p(15, 2, '#ffffff');
    for (const [x, y] of [[8, 24], [22, 22], [15, 26]]) { s.r(x, y, 2, 2, '#b884ff'); s.p(x, y, '#e7d4ff'); }
    reg('enchanter', s, false); urls.s_enchanter = s.c.toDataURL(); }
}
function gearInit() {
  gearArt(); bombArt();
  Object.assign(CHIP, { glimmerRock: '#fff3a0', runeRock: '#5fd4ff', aetherRock: '#c8f6ff', celestRock: '#ff9ae6' });
  Object.assign(BUFFS, { arcane: { wand: .5, wandBolts: 1 } }); BUFF_ICON.arcane = 'potArcane';
  const click = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.egear) { enchTab = d.egear; Snd.click(); renderUI(); }
    else if (d.ench) { const [g, id] = d.ench.split(':'); enchantDo(g, id); }
    else if (d.wandup) wandUpgrade(d.wandup);
  };
  $('win').addEventListener('click', click);
}

// ---------------- wand upgrades (the Wand Altar), explosions, and bombs ----------------
(() => {
  const { ITEMS, RECIPES, STRUCTS } = DATA;
  STRUCTS.wandAltar = { cat: 'make', name: 'Wand Altar', w: 2, h: 2, kind: 'wandup', cost: { stone: 20, amethyst: 4, crystal: 4, goldBar: 3 }, desc: 'Upgrades your wands: more power, and each wand gains its own extra (chains, frost bursts, bigger blasts, more thorns...).' };
  Object.assign(ITEMS, {
    bomb: { name: 'Bomb', desc: 'Throw it from your hotbar: it blows up after a moment, breaking rocks and trees and hurting enemies nearby. Stand back!', use: 'bomb', sell: 8, boom: [30, 14] },
    megaBomb: { name: 'Mega Bomb', desc: 'A much bigger bang. Clears everything in a wide circle.', use: 'bomb', sell: 40, boom: [50, 34] },
  });
  Object.assign(RECIPES, {
    bomb: { out: 'bomb', n: 3, in: { coal: 2, sand: 2, ironBar: 1 }, t: 5 },
    megaBomb: { out: 'megaBomb', n: 1, in: { bomb: 3, ember: 2, obsidian: 1 }, t: 8 },
  });
  STRUCTS.furnace.recipes.push('bomb', 'megaBomb');
})();
// levels 0-4 (shown as I-V). Each level: +20% damage, plus the wand's own extra
const WAND_MAX = 4;
const WAND_UP_COST = [
  { glass: 4, amethyst: 2, coin: 300 }, { crystal: 4, silverBar: 3, coin: 900 },
  { goldBar: 4, voidShard: 3, coin: 2500 }, { starShard: 3, voidBar: 2, coin: 6000 },
];
const WAND_PERK = {
  spark: L => L ? `Lightning chains to ${L} more enem${L === 1 ? 'y' : 'ies'} (and nearby rocks) for half damage` : 'Upgrade to make lightning chain to nearby enemies',
  frost: L => `Slows for ${(2.5 + L * .5).toFixed(1)}s${L ? `, and freezes everything within ${Math.round((14 + L * 6) / 16 * 10) / 10} tiles of the hit` : ''}`,
  ember: L => `Fireballs burst ${Math.round((22 + L * 7) / 16 * 10) / 10} tiles wide, burning enemies and breaking trees and rocks in the blast`,
  void: L => `Pierces everything${L ? `, flies ${L * 15}% farther and chips every rock it passes` : ''}`,
  rift: L => `Pierces and blasts enemies back${L >= 2 ? `, tearing open a rift ${Math.round((16 + L * 5) / 16 * 10) / 10} tiles wide where it ends` : ''}`,
  thorn: L => `Fires ${3 + Math.floor(L / 2) * 2} thorns in a fan`,
  star: L => `Homing stars${L >= 2 ? ` that split into ${L >= 4 ? 3 : 2} smaller stars on a hit` : ''}`,
  sugar: L => `Bounces on to ${2 + L} more enemies`,
};
const wandLvl = k => (G.wandLvl && G.wandLvl[k]) || 0;
const wandUpCost = L => Object.fromEntries(Object.entries(WAND_UP_COST[L]).map(([id, n]) => [id, Math.max(1, Math.ceil(n * (1 - fx('wandUpDisc'))))])); // Wandwright
// a wand's numbers after upgrades (used by castWand)
function wandStats(k) {
  const W = Object.assign({}, WANDS[k]), L = wandLvl(k);
  W.dmg = W.dmg * (1 + .2 * L); W.lvl = L; W.range = 1;
  if (k === 'spark') W.chain = L;
  if (k === 'frost') { W.slow = 2.5 + L * .5; W.freezeR = L ? 14 + L * 6 : 0; }
  if (k === 'ember') W.splash = 22 + L * 7;
  if (k === 'void') W.range = 1 + L * .15;
  if (k === 'rift') W.burstR = L >= 2 ? 16 + L * 5 : 0;
  if (k === 'thorn') W.spread = 3 + Math.floor(L / 2) * 2;
  if (k === 'star') W.split = L >= 4 ? 3 : L >= 2 ? 2 : 0;
  if (k === 'sugar') W.bounce = 2 + L;
  return W;
}
function wandUpHTML() {
  if (!G.wands.length) return '<div class="say card">Find or win a wand first, then bring it here to make it stronger.</div>';
  return `<div class="say card">Each upgrade makes a wand 20% stronger and boosts its own special power.</div><div class="list">${G.wands.map(k => {
    const L = wandLvl(k), max = L >= WAND_MAX, c = max ? {} : wandUpCost(L);
    return `<div class="rcard card">${img('wand_' + k, 'big')}<div class="ci"><b>${WANDS[k].name} <span class="have">level ${ROMAN[L] || 'V'}${L === WAND_MAX ? '' : ''}</span></b><p class="sub">Now: ${WAND_PERK[k](L)}.</p>${max ? '<p class="ok">Fully upgraded</p>' : `<p class="sub">Next: +20% damage. ${WAND_PERK[k](L + 1)}.</p><div class="costs">${Object.entries(c).map(([id, n]) => `<span class="cost ${(id === 'coin' ? G.coins : count(id)) >= n ? 'ok' : 'no'}" ${id === 'coin' ? '' : `data-tip="i:${id}"`}>${img(id)}${id === 'coin' ? fmtN(n) : `${count(id)}/${n}`}</span>`).join('')}</div>`}</div>
      ${max ? '' : `<button class="pbtn y" data-wandup="${k}" ${enchCan(c) ? '' : 'disabled'}>Upgrade</button>`}</div>`;
  }).join('')}</div>`;
}
function wandUpgrade(k) {
  const L = wandLvl(k); if (L >= WAND_MAX || !G.wands.includes(k)) return;
  const c = wandUpCost(L); if (!enchCan(c)) { toast('Not enough materials.'); Snd.err(); return; }
  for (const [id, n] of Object.entries(c)) { if (id === 'coin') G.coins -= n; else take(id, n); }
  G.wandLvl = G.wandLvl || {}; G.wandLvl[k] = L + 1; Snd.level();
  for (let i = 0; i < 20; i++) puff(G.p.x, G.p.y - 14, i % 2 ? WANDS[k].col : '#ffffff', 55, .7, 2, -20);
  reveal('upgrade', 'wand_' + k, `${WANDS[k].name} ${ROMAN[L + 1] || 'V'}`, WAND_PERK[k](L + 1), WANDS[k].col); renderUI(); save();
}

// one explosion: hurts enemies (and you, if asked), and breaks trees and rocks in the circle
function explodeAt(x, y, r, dmg, o = {}) {
  ring(x, y, o.col || '#ff7a2e', r); ring(x, y, '#ffd23f', r * .6);
  for (let i = 0; i < Math.round(10 + r / 2); i++) { const a = Math.random() * 6.28, d = Math.random() * r * .8; puff(x + Math.cos(a) * d, y + Math.sin(a) * d, ['#ff7a2e', '#ffd23f', '#5a4f66', '#e8455a'][i % 4], 50, .6, 2, -20); }
  shake(Math.min(4, 1 + r / 20), .2); if (o.loud) { Snd.brk && Snd.brk('rock'); Snd.zap && Snd.zap(); }
  for (const g of foes) if (g.dying === undefined && Math.hypot(g.x - x, g.y - 8 - y) < r + g.r) hitFoe(g, dmg, x, y, 1.6);
  if (o.hurt && Math.hypot(G.p.x - x, G.p.y - 8 - y) < r * .7) hurtPlayer(o.hurt, x, y);
  if (G.dg || !o.res) return;
  const n = Math.ceil(r / T);
  for (let ty = Math.floor(y / T) - n; ty <= Math.floor(y / T) + n; ty++) for (let tx = Math.floor(x / T) - n; tx <= Math.floor(x / T) + n; tx++) {
    const k = ty * WT + tx; if (!inWorld(tx, ty) || !G.res[k]) continue;
    if (Math.hypot((tx + .5) * T - x, (ty + .5) * T - y) > r + 6) continue;
    resBlast(k, dmg * o.res);
  }
}
// damage a tree or rock from a blast or bolt; only the enchanting veins still need the right pickaxe
function resBlast(k, d) {
  const r = G.res[k]; if (!r) return;
  const cx = (k % WT + .5) * T, cy = ((k / WT | 0) + .5) * T, def = RES[r.t];
  if (ENCH_ORES.some(o => def.drops[0][0] === o) && (def.tier || 0) > TOOLS[G.tool].tier) {
    if (time > (resBlast.told || 0)) { float(`Needs a stronger pickaxe`, cx, cy - 26, '#b9a9d4'); resBlast.told = time + 2; }
    return;
  }
  r.hp -= d; r.sv = (r.sv || 0) - 5; r.flash = .06; r.showHp = 1.6; r.lean = Math.sign(cx - G.p.x) || 1;
  for (let i = 0; i < 4; i++) puff(cx, cy, CHIP[r.t] || '#fff', 35, .35, 1);
  Snd.hit(r.t); if (r.hp <= 0) breakRes(k);
}
// what a wand bolt does after it hits an enemy (or reaches the end of its flight)
function boltAfter(p, f, x, y) {
  if (p.chain > 0) { // Spark: lightning hops on
    let from = f || { x, y: y + 8 }; const hit = new Set(f ? [f] : []);
    for (let c = 0; c < p.chain; c++) {
      const g = foes.filter(g => g.dying === undefined && !hit.has(g) && Math.hypot(g.x - from.x, g.y - from.y) < 70).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
      if (!g) break; hit.add(g); beams.push({ x1: from.x, y1: from.y - 8, x2: g.x, y2: g.y - 8, t: 0, c: '#ffe27a' }); hitFoe(g, p.dmg * .5, from.x, from.y); from = g;
    }
  }
  if (p.freezeR) { for (const g of foes) if (g.dying === undefined && Math.hypot(g.x - x, g.y - 8 - y) < p.freezeR + g.r) g.slowT = Math.max(g.slowT || 0, p.slow || 2.5); ring(x, y, '#c8f6ff', p.freezeR); for (let i = 0; i < 10; i++) puff(x, y, '#e6fbff', 40, .6, 2); }
  if (p.split && f) for (let j = 0; j < p.split; j++) { const a = Math.atan2(p.vy, p.vx) + (j - (p.split - 1) / 2) * .7 + Math.PI * .15; shots.push({ x, y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, t: 0, life: .8, dmg: p.dmg * .5, col: p.col, homing: 1, hit: [f] }); }
}
function boltEnd(p) { // fireballs and rifts go off where they stop, even with nothing in the way
  if (p.splash) explodeAt(p.x, p.y, p.splash, p.dmg, { res: WAND_MINE, col: '#ff7a2e' });
  if (p.burstR) explodeAt(p.x, p.y, p.burstR, p.dmg * .6, { res: WAND_MINE, col: '#e07bff' });
}

// ---------------- bombs ----------------
const bombs = [];
function throwBomb(id) {
  if (!count(id)) return;
  const w = heldAt || { x: G.p.x + wandDir.x * 46, y: G.p.y - 4 + wandDir.y * 46 };
  let dx = w.x - G.p.x, dy = w.y - G.p.y; const d = Math.hypot(dx, dy) || 1, far = Math.min(d, 90); dx = dx / d * far; dy = dy / d * far;
  take(id, 1); faceToward(G.p.x + dx, G.p.y + dy); swingT = 0; swingWep = false;
  bombs.push({ id, x: G.p.x, y: G.p.y - 10, sx: G.p.x, sy: G.p.y - 10, tx: G.p.x + dx, ty: G.p.y + dy, t: 0, fuse: 1.5 });
  Snd.swish(); uiDirty(true);
}
function bombTick(dt) {
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i]; b.t += dt; const f = Math.min(1, b.t / .45);
    b.x = b.sx + (b.tx - b.sx) * f; b.y = b.sy + (b.ty - b.sy) * f - Math.sin(f * Math.PI) * 18;
    if (f >= 1 && Math.random() < dt * 20) puff(b.x + 3, b.y - 7, '#ffd23f', 12, .25, 1);
    if (b.t >= b.fuse) { const [r, dmg] = ITEMS[b.id].boom; explodeAt(b.x, b.y, r * (1 + fx('bombSize')), dmg, { res: 1, hurt: fx('bombSafe') ? 0 : 2, loud: 1 }); bombs.splice(i, 1); }
  }
}
function drawBombs() {
  for (const b of bombs) {
    const sp = Art.spr['i_' + b.id]; if (!sp) continue; const blink = b.t > b.fuse - .5 && Math.floor(b.t * 16) % 2;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(Math.round(b.x) - 4, Math.round(Math.min(b.y, b.ty)) + 2, 8, 2);
    if (blink) ctx.filter = 'brightness(2)'; ctx.drawImage(sp, Math.round(b.x - sp.width / 2), Math.round(b.y - sp.height)); ctx.filter = 'none';
  }
}
function bombArt() {
  const { mk, outline, spr, urls } = Art;
  for (const [k, body, size] of [['bomb', '#2a2433', 4.4], ['megaBomb', '#4a1f2a', 5.6]]) {
    const c = mk(14, 14, 0); c.disc(6.5, 8.5, size, body); c.disc(5, 7, 1.4, '#6a6080'); c.r(8, 2, 2, 3, '#a0673a'); c.p(10, 1, '#ffd23f'); c.p(11, 0, '#ff7a2e');
    if (k === 'megaBomb') { c.r(2, 8, 9, 1, '#e8455a'); }
    outline(c); spr['i_' + k] = c.c; urls[k] = c.c.toDataURL();
  }
  const s = mk(32, 28, 2); s.r(3, 14, 26, 14, '#5a4a7a'); s.r(3, 14, 26, 3, '#7a6aa0'); s.r(6, 10, 20, 5, '#3a2a4e');
  s.poly([[16, 0], [20, 6], [16, 12], [12, 6]], '#b884ff'); s.poly([[16, 0], [16, 12], [12, 6]], '#e7d4ff'); s.p(15, 3, '#ffffff');
  for (const [x, c] of [[8, '#ffe27a'], [14, '#8fe6fb'], [20, '#ff7a2e'], [25, '#7bdc69']]) { s.r(x, 18, 2, 7, '#c4844d'); s.p(x, 17, c); s.p(x + 1, 17, c); }
  outline(s); spr.wandAltar = s.c; urls.s_wandAltar = s.c.toDataURL();
}
