// Twechon's Forager — the Help guidebook. Opens from the title screen (Help) and in-game (menu > Help).
// Everything is read from the game's own data so it stays up to date. Works without a save loaded.
const HELP_SECS = [
  ['controls', 'Controls', 'gear'], ['basics', 'Getting started', 'bag'], ['lands', 'Lands & biomes', 'map'],
  ['building', 'Building', 'hammer'], ['farming', 'Farming & animals', 'wheat'], ['tools', 'Tools & weapons', 'pick_iron'],
  ['combat', 'Enemies & bosses', 'sword_iron'], ['items', 'All items', 'wood'], ['travellers', 'Travellers & homes', 's_tent'],
  ['skills', 'Skill tree', 'star'], ['wardrobe', 'Wardrobe', 'hanger'], ['magic', 'Magic & treasures', 'potHeal'],
  ['dungeons', 'Puzzles & dungeons', 'wand_spark'], ['weather', 'Weather, night & sleep', 'stormCell'],
  ['digging', 'Bugs, jars & digging', 'shovel'], ['saving', 'Saving & game modes', 'scroll'],
];
const hrow = (pic, name, text) => `<div class="hrow">${pic ? `<span class="hic inset">${pic}</span>` : ''}<div><b>${name}</b>${text ? `<p class="sub">${text}</p>` : ''}</div></div>`;
const hsec = (h, body) => `<h3 class="mini-h">${h}</h3>${body}`;
function helpBody(sec) {
  const K = (window.SET && SET.keys) || KEY_DEFAULTS, k = a => `<kbd>${keyName(K[a])}</kbd>`;
  switch (sec) {
    case 'controls': return hsec('Keyboard', `<div class="hkeys">
      <div>${k('up')}${k('left')}${k('down')}${k('right')} or arrows</div><span>Walk</span>
      <div>${k('action')} or click</div><span>Mine, chop, attack, use, talk</span>
      <div>${k('eat')}</div><span>Eat the best food you have</span>
      <div>1 – 0</div><span>Pick a hotbar slot</span>
      <div>${k('bag')} / Tab</div><span>Bag</span><div>${k('build')}</div><span>Build</span><div>${k('quests')}</div><span>Quests</span>
      <div>${k('skills')}</div><span>Skills</span><div>${k('wardrobe')}</div><span>Wardrobe</span><div>${k('lands')}</div><span>Lands map</span>
      <div>${k('treasures')}</div><span>Treasures</span><div>${k('settings')}</div><span>Settings</span>
      <div><kbd>-</kbd> <kbd>=</kbd></div><span>Zoom the camera out / in</span>
      <div><kbd>Esc</kbd></div><span>Close a window, or open the menu</span>
      <div><kbd>\`</kbd></div><span>Cheat console (Sandbox only)</span></div>
      <p class="sub">Change any key in Settings &gt; Controls.</p>`)
      + hsec('Touch and mouse', `<p>Tap or click on something to walk to it and use it. Hold to keep mining. Tap the ground to walk there. While holding a jar, drill or shovel, tap where you want to use it.</p>`);
    case 'basics': return hsec('The loop', `<p>Gather resources, craft them into better things, buy more land, and grow your island. Every action gives XP. Levelling up gives a skill point to spend in the skill tree.</p>`)
      + hsec('Energy and hearts', `<p>Mining, chopping and digging use energy (the yellow bar). Eat food to get it back, or sleep in a bed. Hearts are your health: enemies and disasters take them, food and potions heal them. If you run out you drop a Lost Bag with some of your coins and items. Walk back to it after you respawn to get them back.</p>`)
      + hsec('Coins', `<p>Sell items at a Market, finish quests, mint bars at a Forge, or have the Merchant trade for you once he has a home. Coins buy land, seeds and upgrades.</p>`);
    case 'lands': return hsec('Buying land', `<p>Open the Lands map to buy plots next to land you already own. Each one costs more than the last. New lands bring new resources, and sometimes puzzles, chests or dungeon gates. The Far Lands open after you own ${FAR_NEED} lands.</p>`)
      + hsec('Biomes', Object.entries(BIOMES).map(([id, b]) => hrow('', b.name, `Found here: ${Object.keys(b.weights).filter(r => RES[r]).slice(0, 8).map(r => RES[r].name).join(', ')}.`)).join(''));
    case 'building': return hsec('How to build', `<p>Open Build, pick something, and tap a spot on your land. You keep placing copies until you close the build bar or run out of materials. Tap a building to use it. Pick a building back up from its own window to get its materials back.</p>`)
      + hsec('Upgrading stations', `<p>Every crafting station has an Upgrade button at the top of its window. Each level makes the recipes there cost less: ${UP_CUT.slice(1).map((c, i) => `level ${i + 2} is ${Math.round(c * 100)}% off`).join(', ')}. Gold pips under a station show its level. Picking it up refunds the upgrades too.</p>`)
      + hsec('Lighthouses and Power Plants', `<p>A Lighthouse makes everything you mine, chop, hunt, fight or harvest within ${LIGHT_R} tiles drop ${Math.round(LIGHT_B * 100)}% more. It doesn't affect crafting. A Power Plant makes crafting stations within ${POWER_R} tiles work ${Math.round(POWER_B * 100)}% faster. You can overlap as many as you like and the bonuses add up. While placing one, its reach shows on the ground.</p>`)
      + CATS.map(c => hsec(c.name, Object.entries(STRUCTS).filter(([, s]) => s.cat === c.id && !s.hidden).map(([id, s]) => hrow(img('s_' + id), s.name, s.desc || '')).join('') || '<p class="sub">Nothing here yet.</p>')).join('');
    case 'farming': return hsec('Crops', `<p>Build a Farm Plot, plant seeds from the Market, and water them with rain or Sprinklers. Ripe crops sparkle. Tap them to harvest.</p>`
      + Object.entries(CROPS).map(([id, c]) => hrow(img(c.seed || id), c.name, `Grows in about ${c.t} seconds.`)).join(''))
      + hsec('Animals', `<p>Build a Coop or Barn to keep animals. They make something every so often. With a weapon in hand you can also hunt them for meat. Cook meat at a Campfire or Cooking Pot.</p>` + Object.entries(ANIMALS).map(([id, a]) => hrow('', a.name, `Gives ${itemName(a.product)} about every ${a.cd} seconds.`)).join(''));
    case 'tools': return hsec('Pickaxes', `<p>Better pickaxes hit harder. Tougher rocks and far-land trees also need a good enough pickaxe: with a weaker one you barely scratch them ("Too hard"). Craft pickaxes at the Anvil.</p>` + Object.entries(TOOLS).map(([id, t]) => { const breaks = Object.entries(RES).filter(([, r]) => (r.tier || 0) === t.tier && !r.soft).map(([, r]) => r.name); return hrow(img('pick_' + id), t.name, `Power ${t.dmg}.${breaks.length ? ` ${t.tier ? 'Needed for' : 'Breaks'}: ${t.tier ? breaks.join(', ') : 'trees, rocks, coal and iron'}.` : ''}`); }).join(''))
      + hsec('Swords', Object.entries(SWORDS).filter(([id]) => id !== 'none').map(([id, s]) => hrow(img('sword_' + id), s.name, `Damage ${s.dmg}`)).join(''))
      + hsec('Wands', `<p>Wands fire bolts at range. You get them by clearing dungeons.</p>` + Object.entries(WANDS).map(([id, w]) => hrow(img('wand_' + id), w.name, `${w.desc} Damage ${w.dmg}.`)).join(''))
      + hsec('Held tools', ['jar', 'drill', 'shovel'].filter(id => ITEMS[id]).map(id => hrow(img(id), ITEMS[id].name, ITEMS[id].desc)).join(''));
    case 'combat': return hsec('Fighting', `<p>Equip a sword and tap an enemy to swing, or fire a wand. Some enemies only come out at night. Defensive buildings like turrets help protect your land. Tougher enemies have armor, which takes that much off every hit (a hit always does at least 1). Grey damage numbers mean your weapon is too weak for them.</p>`)
      + hsec('Enemies', Object.entries(ENEMIES).map(([id, e]) => hrow(Art.urls[e.sprite] ? `<img src="${Art.urls[e.sprite]}" alt="">` : '', e.name, `${e.hp} health${e.armor ? `, armor ${e.armor}` : ''}, hits for ${e.dmg / 2} heart${e.dmg === 2 ? '' : 's'}. ${e.where ? 'Lives in: ' + e.where.map(b => BIOMES[b] ? BIOMES[b].name : b).join(', ') + '.' : ''}${e.night ? ' Comes out at night in: ' + e.night.map(b => BIOMES[b] ? BIOMES[b].name : b).join(', ') + '.' : ''}`)).join(''))
      + hsec('Bosses', `<p>Bosses are summoned by making an offering at their shrine. They drop rare hats and treasures.</p>` + Object.entries(BOSSES).map(([id, b]) => hrow('', b.name, `${b.hp} health${b.armor ? `, armor ${b.armor}` : ''}. Offering: ${Object.entries(b.offer).map(([i, n]) => `${n} ${itemName(i)}`).join(', ')}.`)).join(''));
    case 'items': return `<p class="sub">Every item in the game. Hover or tap and hold to read more in your bag.</p>` + Object.entries(ITEMS).filter(([, it]) => !it.hidden).map(([id, it]) => hrow(img(id), it.name, it.desc || '')).join('');
    case 'travellers': return hsec('Travellers', `<p>Travellers turn up on your lands one at a time. Walk up to one to say hello. Each one asks for a few things. Bring them what they ask for to get rewards. After you help them, their next request takes a little while. You'll get a message when it's ready, and they get a <b>!</b> on the Lands map. Finish all of a traveller's requests to unlock their look in the Wardrobe.</p>`)
      + hsec('Tents and houses', `<p>Build a Tent (Build &gt; Home). When you place it, choose who lives there: anyone whose requests you've all finished. They stay nearby and gather things for you based on their speciality. Open the tent to collect what they found. Upgrade a Tent into a House to make them work twice as fast with more storage.</p>`)
      + hsec('Specialities', Object.entries(SPEC).map(([id, s]) => hrow(NPCS[id] ? `<img src="${Chars.url(...NPCS[id].look)}" alt="">` : '', `${NPCS[id] ? NPCS[id].name : id}: ${s.name}`, s.desc[0].toUpperCase() + s.desc.slice(1) + '.')).join(''));
    case 'skills': return hsec('Skill tree', `<p>Each level gives a skill point. Spend points in the Skills window on skills next to ones you already have. Each branch improves a different part of the game. Once every skill is learned, levelling up gives a Spirit Orb instead.</p>`)
      + Object.entries(SKILLS).map(([id, s]) => hrow(img(s.icon), s.name, s.desc)).join('');
    case 'wardrobe': return hsec('Looks', `<p>Change your character, hat and face in the Wardrobe. Most looks unlock by finishing a traveller's requests or by beating the enemies they're based on. Hats also come from bosses, chests and quests. Looks are just for style.</p>`);
    case 'magic': return hsec('Spirit Orbs', `<p>Spirit Orbs come from shrines and from levelling up after every skill is learned. Use one at a Spirit Shrine:</p>` + Object.entries(ORBS).map(([id, o]) => hrow(img(o[1]), o[0], o[2])).join(''))
      + hsec('Altar of Hearts', `<p>Give up a heart for good at an Altar of Hearts to take one of two random gifts: a shape, potions, scrolls, a book, gems or coins. It offers two new gifts each time. You need at least three hearts. Spirit Orbs can win hearts back. One altar waits in your second Volcano land, and you can build more (Build &gt; Magic).</p>`)
      + hsec('Secret recipes', `<p>Extra recipes are learned by finishing quests:</p>` + Object.entries(UNLOCKS).map(([id, u]) => hrow(img(u.icon), u.name, `${u.desc} Quest: ${unlockQuest(id)}.`)).join(''))
      + hsec('Artifacts', `<p>Artifacts are found in chests and given by bosses and quests. They work as soon as you have them.</p>` + Object.entries(ARTIFACTS).map(([id, a]) => hrow(img(a.icon), a.name, a.desc)).join(''))
      + hsec('Secret shapes', Object.entries(SHAPES).map(([id, s]) => hrow(img('shape_' + id), s.name, s.desc)).join(''));
    case 'dungeons': return hsec('Puzzles', `<p>Some lands hide puzzles: rune stones, braziers and more. Solve them to open a treasure chest. Check the Treasures window to see what you're still missing.</p>`)
      + hsec('Dungeons', `<p>Dungeon gates appear on lands you buy, more often the more you own. Fight through to the end to win the dungeon's wand.</p>` + Object.entries(DUNGEONS).map(([b, d]) => hrow(img('wand_' + d.wand), d.name, `${BIOMES[b] ? BIOMES[b].name : b}. Reward: ${WANDS[d.wand].name}.`)).join(''));
    case 'weather': return hsec('Day and night', `<p>A full day lasts about ${Math.round(DATA.DAY_LEN / 60)} minutes. Nights are darker and some enemies come out. Torches and lanterns light things up. Sleep in a bed to skip to morning; you also wake up there if you fall.</p>`)
      + hsec('Weather and disasters', Object.values(DISASTERS).map(d => hrow(img(d.icon), d.name, d.desc)).join(''));
    case 'digging': return hsec('Bugs and jars', `<p>Craft a jar, hold it, and tap a bug to catch it. Fireflies come out at night. Bugs in jars make nice decorations and some can be sold.</p>`)
      + hsec('The Shovel', `<p>Craft a Shovel at the Anvil. Hold it and tap a bare patch of your land to dig. Each tile can be dug once a day. What you find depends on where you dig:</p>` + Object.entries(DIG).map(([b, t]) => hrow('', BIOMES[b] ? BIOMES[b].name : b, t.map(d => itemName(d[0])).join(', '))).join(''))
      + hsec('The Drill', `<p>The Drill fills in water to make new land. Hold it and tap the water next to your island.</p>`);
    case 'saving': return hsec('Saving', `<p>The game saves by itself as you play. There are ${SLOT_KEYS.length} Survival slots and ${SBX_KEYS.length} Sandbox slots. Saves are kept in this browser.</p>`)
      + hsec('Survival', `<p>The normal game. Start with one land and work your way up.</p>`)
      + hsec('Sandbox', `<p>Every land is unlocked and ready, coins and materials never run out, and there's a cheat console and a summon box. Press <kbd>\`</kbd> or the Console button. Commands:</p>` + `<div class="hcmds">${Object.keys(CMDS).map(c => `<code>${c}</code>`).join(' ')}</div><p class="sub">Type <code>help</code> in the console for details.</p>`);
  }
  return '';
}
function helpHTML() {
  const cur = ui.helpSec || 'controls';
  return `<div class="helpbook"><nav class="hnav">${HELP_SECS.map(([id, name, ic]) => `<button class="hnb${id === cur ? ' on' : ''}" data-help="${id}">${img(ic)}<span>${name}</span></button>`).join('')}</nav><div class="hpage">${helpBody(cur)}</div></div>`;
}
