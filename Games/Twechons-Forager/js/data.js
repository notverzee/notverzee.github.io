// Twechon Isles — game content. Everything balance-related lives here so it can be tuned without touching the engine.
const DATA = (() => {
  // sell = coins per item at the Market
  const ITEMS = {
    wood: { name: 'Wood', desc: 'Chopped from trees. Builds and fuels almost everything.', sell: 1 },
    stone: { name: 'Stone', desc: 'Basic building block, mined from rocks.', sell: 1 },
    coal: { name: 'Coal', desc: 'Fuel for smelting bars and lighting torches.', sell: 2 },
    ironOre: { name: 'Iron Ore', desc: 'Smelt with coal in a Furnace to make Iron Bars.', sell: 2 },
    goldOre: { name: 'Gold Ore', desc: 'Smelt with coal in a Furnace to make Gold Bars.', sell: 4 },
    sand: { name: 'Sand', desc: 'Found in desert rocks. Melts into Glass.', sell: 1 },
    ironBar: { name: 'Iron Bar', desc: 'Used for tools and structures, or minted into coins.', sell: 5 },
    goldBar: { name: 'Gold Bar', desc: 'Mint it into a stack of coins at the Forge.', sell: 10 },
    brick: { name: 'Brick', desc: 'Sturdy building material.', sell: 3 },
    glass: { name: 'Glass', desc: 'Clear and fragile. Lanterns and sprinklers need it.', sell: 3 },
    berries: { name: 'Berries', desc: 'Restores a little energy.', food: 4, sweet: 1, sell: 1 },
    bakedBerries: { name: 'Berry Bake', desc: 'A warm bake. Restores lots of energy and half a heart.', food: 22, heal: 1, sell: 5 },
    cactusFruit: { name: 'Cactus Fruit', desc: 'Juicy desert snack.', food: 7, sell: 2 },
    flower: { name: 'Flower', desc: 'Pretty. Used for flower pots and market stalls.', sell: 1 },
    cotton: { name: 'Cotton', desc: 'Spin it into Thread at a Sewing Station.', sell: 1 },
    thread: { name: 'Thread', desc: 'Woven into Cloth.', sell: 3 },
    cloth: { name: 'Cloth', desc: 'Used for backpacks, banners and scarecrows.', sell: 9 },
    crystal: { name: 'Crystal', desc: 'A rare glowing shard from the frozen north.', sell: 15 },
    wheat: { name: 'Wheat', desc: 'Grind it into Flour at a Windmill.', sell: 2 },
    flour: { name: 'Flour', desc: 'Bake it into Bread at a Campfire.', sell: 5 },
    bread: { name: 'Bread', desc: 'Filling and warm. Heals a heart.', food: 30, heal: 2, sell: 9 },
    pumpkin: { name: 'Pumpkin', desc: 'Big and round. Edible raw, better as soup.', food: 12, sell: 6 },
    pumpkinSoup: { name: 'Pumpkin Soup', desc: 'Restores a huge amount of energy and two hearts.', food: 45, heal: 4, sell: 14 },
    seedWheat: { name: 'Wheat Seeds', desc: 'Plant in a Farm Plot.', sell: 1, seed: 'wheat' },
    seedCotton: { name: 'Cotton Seeds', desc: 'Plant in a Farm Plot.', sell: 1, seed: 'cotton' },
    seedPumpkin: { name: 'Pumpkin Seeds', desc: 'Plant in a Farm Plot. Slow but valuable.', sell: 2, seed: 'pumpkin' },
    // later-game materials (their resources appear as you own more lands)
    clay: { name: 'Clay', desc: 'Soft and earthy. Fired in a Kiln.', sell: 2 },
    pottery: { name: 'Pottery', desc: 'A fine glazed pot. Collectors pay well.', sell: 14 },
    mushroom: { name: 'Mushroom', desc: 'A plump wild mushroom.', food: 10, sell: 3 },
    copperOre: { name: 'Copper Ore', desc: 'Smelt with coal to make Copper Bars.', sell: 3 },
    copperBar: { name: 'Copper Bar', desc: 'Used for quest boards, sprinklers and townsfolk requests.', sell: 8 },
    silverOre: { name: 'Silver Ore', desc: 'Smelt with coal to make Silver Bars.', sell: 6 },
    silverBar: { name: 'Silver Bar', desc: 'Precious metal for shrines, lamps and minting.', sell: 15 },
    amethyst: { name: 'Amethyst', desc: 'A glowing purple gem from desert geodes.', sell: 22 },
    obsidian: { name: 'Obsidian', desc: 'Volcanic glass, hard as anything.', sell: 12 },
    voidOre: { name: 'Void Ore', desc: 'A chunk of something that should not exist.', sell: 28 },
    voidBar: { name: 'Void Bar', desc: 'The strongest metal on the isles.', sell: 70 },
    bones: { name: 'Bones', desc: 'Old bones from the marsh and the desert.', sell: 3 },
    shadeShard: { name: 'Shade Shard', desc: 'A splinter of solid shadow from the Gloom Marsh.', sell: 18 },
    glowcap: { name: 'Glowcap', desc: 'A softly glowing marsh mushroom.', food: 14, heal: 1, sell: 4 },
    ember: { name: 'Ember', desc: 'A coal that never cools, found in the volcano.', sell: 9 },
    goo: { name: 'Goo', desc: 'Sticky stuff left behind by goos.', sell: 2 },
    shadowEssence: { name: 'Shadow Essence', desc: 'What remains of a shadow clone.', sell: 12 },
    // round 6
    spiritOrb: { name: 'Spirit Orb', desc: 'Use it from your Bag for a level, a heart, more stamina or more damage.', sell: 40, orb: 1 },
    greaterOrb: { name: 'Greater Spirit Orb', desc: 'Five orbs fused into one. Counts as six orbs when used.', sell: 240, orb: 6 },
    egg: { name: 'Egg', desc: 'Fresh from a chicken.', food: 6, sell: 4 },
    milk: { name: 'Milk', desc: 'From a friendly cow.', food: 8, sell: 5 },
    wool: { name: 'Wool', desc: 'Soft wool from a sheep.', sell: 5 },
    truffle: { name: 'Truffle', desc: 'A pig dug this up. Very fancy.', sell: 18 },
    butter: { name: 'Butter', desc: 'Churned from milk.', food: 10, sell: 10 },
    cheese: { name: 'Cheese', desc: 'Filling. Heals half a heart.', food: 25, heal: 1, sell: 16 },
    omelette: { name: 'Omelette', desc: 'Eggs and mushrooms. Heals a heart.', food: 32, heal: 2, sell: 18 },
    cake: { name: 'Berry Cake', desc: 'A big treat. Heals two hearts.', food: 55, heal: 4, sell: 40 },
    truffleStew: { name: 'Truffle Stew', desc: 'Heals three hearts.', food: 60, heal: 6, sell: 60 },
    yarn: { name: 'Yarn', desc: 'Spun wool.', sell: 9 },
    paper: { name: 'Paper', desc: 'For writing scrolls.', sell: 3 },
    ink: { name: 'Ink', desc: 'For writing scrolls.', sell: 4 },
    stormCell: { name: 'Storm Cell', desc: 'Lightning caught by a Lightning Rod.', sell: 30 },
    stardust: { name: 'Stardust', desc: 'Left behind by falling stars. Fuse it into Spirit Orbs.', sell: 15 },
    meteorite: { name: 'Meteorite Chunk', desc: 'Space rock from an asteroid shower.', sell: 25 },
    acid: { name: 'Acid', desc: 'Collected under a Canopy during acid rain.', sell: 12 },
    frostShard: { name: 'Frost Shard', desc: 'Left behind by a blizzard.', sell: 14 },
    // round 16: the shovel and what it digs up
    shovel: { name: 'Shovel', desc: 'Hold it and tap bare ground to dig. What you find depends on the land.', use: 'shovel', sell: 30 },
    fossil: { name: 'Fossil', desc: 'An ancient shell set in stone. Dug up in the Desert and Gloom Marsh.', sell: 80 },
    magma: { name: 'Magma Glob', desc: 'Still warm. Dug up in the Volcano.', sell: 24 },
    // round 12: bugs and jars, meat, the drill
    jar: { name: 'Jar', desc: 'Hold it and tap a butterfly, wasp, beetle or firefly to catch it.', use: 'jar', sell: 4 },
    jarButterfly: { name: 'Butterfly in a Jar', desc: 'A caught butterfly. Sell it, or show it off in a Butterfly Display.', sell: 25 },
    jarWasp: { name: 'Wasp in a Jar', desc: 'A very cross wasp. Sell it, or use it in a Bug Terrarium.', sell: 30 },
    jarBeetle: { name: 'Beetle in a Jar', desc: 'A shiny beetle. Sell it, or use it in a Bug Terrarium.', sell: 20 },
    jarFirefly: { name: 'Firefly in a Jar', desc: 'Glows softly. Build a Firefly Lantern with it.', sell: 35 },
    meat: { name: 'Raw Meat', desc: 'From cows, sheep and pigs. Cook it at a Campfire or an Air Fryer.', food: 6, sell: 8 },
    steak: { name: 'Steak', desc: 'Cooked meat. Heals a heart.', food: 35, heal: 2, sell: 30 },
    // round 19: the Air Fryer and what it makes
    lureFeed: { name: 'Feed Lure', desc: 'Set it down and farm animals within 8 tiles wander over to it. Lasts a few minutes.', use: 'lure', sell: 6 },
    lureSweet: { name: 'Sweet Lure', desc: 'Set it down and butterflies, beetles and wasps within 8 tiles flock to it. Lasts a few minutes.', use: 'lure', sell: 8 },
    lureStink: { name: 'Stink Lure', desc: 'Set it down and enemies within 8 tiles go after the smell instead of you (unless you get close). Lasts a few minutes.', use: 'lure', sell: 10 },
    rawChicken: { name: 'Raw Chicken', desc: 'From hunting chickens. Air fry it into wings or nuggets.', food: 4, sell: 6 },
    wings: { name: 'Chicken Wings', desc: 'Crispy and saucy. Heals a heart.', food: 28, heal: 2, sell: 22 },
    nuggets: { name: 'Chicken Nuggets', desc: 'Bite-sized and golden. Heals half a heart.', food: 14, heal: 1, sell: 10 },
    pumpkinFries: { name: 'Pumpkin Fries', desc: 'Crunchy orange fries.', food: 14, sell: 7 },
    crispyShrooms: { name: 'Crispy Mushrooms', desc: 'Golden fried mushrooms. Heals half a heart.', food: 24, heal: 1, sell: 14 },
    cheeseSticks: { name: 'Cheese Sticks', desc: 'Melty in the middle. Heals a heart.', food: 30, heal: 2, sell: 26 },
    drill: { name: 'Landfill Drill', desc: 'Hold it and tap a landfill tile to dig it back out. You get the stone and clay back.', use: 'drill', sell: 60 },
    // round 10: the four far biomes
    voidShard: { name: 'Void Shard', desc: 'A sliver of nothing, cold to the touch. From the Voidland.', sell: 30 },
    nullDust: { name: 'Null Dust', desc: 'Grey dust that drifts upward. From rift rocks in the Voidland.', sell: 18 },
    voidEssence: { name: 'Void Essence', desc: 'What a voidling leaves behind.', sell: 26 },
    vine: { name: 'Vine', desc: 'Long, tough jungle vine.', sell: 6 },
    emerald: { name: 'Emerald', desc: 'A green gem from Grand Jungle rocks.', sell: 40 },
    mango: { name: 'Mango', desc: 'Sweet jungle fruit.', food: 18, heal: 1, sweet: 1, sell: 9 },
    seedPod: { name: 'Seed Pod', desc: 'Spat out by snappers.', sell: 14 },
    moonstone: { name: 'Moonstone', desc: 'Pale rock from the moon lands of Space.', sell: 22 },
    starShard: { name: 'Star Shard', desc: 'A piece of a fallen star. From star crystals in Space.', sell: 38 },
    moonberry: { name: 'Moonberry', desc: 'A glowing berry grown in low gravity.', food: 16, heal: 1, sweet: 1, sell: 10 },
    alienGoo: { name: 'Alien Goo', desc: 'Dropped by aliens. It hums.', sell: 24 },
    sugar: { name: 'Sugar', desc: 'From candy trees in Candyland.', sell: 4 },
    candyCane: { name: 'Candy Cane', desc: 'Peppermint-striped wood.', sell: 10 },
    gumdrop: { name: 'Gumdrop', desc: 'Chewy and bright.', food: 10, sweet: 1, sell: 6 },
    chocolate: { name: 'Chocolate', desc: 'Mined from chocolate rocks. Yes, really.', food: 14, heal: 1, sweet: 1, sell: 12 },
    lollipop: { name: 'Lollipop', desc: 'Picked from a lollipop plant.', food: 12, sweet: 1, sell: 8 },
    gummy: { name: 'Gummy', desc: 'Dropped by gummy bears.', sell: 16 },
    voidIngot: { name: 'Void Ingot', desc: 'Void shards and null dust pressed into metal.', sell: 160 },
    rope: { name: 'Rope', desc: 'Braided from jungle vines.', sell: 22 },
    starAlloy: { name: 'Star Alloy', desc: 'Star shards fused with silver and moonstone.', sell: 150 },
    cottonCandy: { name: 'Cotton Candy', desc: 'Mostly air. Restores energy fast.', food: 40, sweet: 1, sell: 30 },
    candyCake: { name: 'Candy Cake', desc: 'Heals three hearts.', food: 60, heal: 6, sweet: 1, sell: 80 },
    jungleStew: { name: 'Jungle Stew', desc: 'Mango, mushroom and vine. Heals two hearts.', food: 45, heal: 4, sell: 50 },
    potStar: { name: 'Stargazer Potion', desc: '+40% XP for 120s.', use: 'potion', buff: 'stargaze', dur: 120, sell: 60 },
    potSugar: { name: 'Sugar Rush Potion', desc: 'Move 60% faster and swing 30% faster for 60s.', use: 'potion', buff: 'rush', dur: 60, sell: 60 },
    // potions (use from the Bag or hotbar)
    potHeal: { name: 'Healing Potion', desc: 'Heals three hearts at once.', use: 'potion', heal: 6, sell: 20 },
    potSwift: { name: 'Swiftness Potion', desc: 'Move 40% faster for 90s.', use: 'potion', buff: 'swift', dur: 90, sell: 25 },
    potStrength: { name: 'Strength Potion', desc: '+4 damage to everything for 90s.', use: 'potion', buff: 'strength', dur: 90, sell: 35 },
    potIron: { name: 'Ironskin Potion', desc: 'Take half damage for 90s.', use: 'potion', buff: 'iron', dur: 90, sell: 35 },
    potLuck: { name: 'Luck Potion', desc: 'Double drops and more coins for 90s.', use: 'potion', buff: 'luck', dur: 90, sell: 45 },
    potGrowth: { name: 'Growth Potion', desc: 'Crops grow three times faster for 120s.', use: 'potion', buff: 'growth', dur: 120, sell: 30 },
    // scrolls (single use) and books (forever, with a cooldown)
    scForest: { name: 'Scroll of Forests', desc: 'Grows trees around you.', use: 'scroll', spell: 'forest', sell: 15 },
    scOre: { name: 'Scroll of Ores', desc: 'Raises ore rocks around you.', use: 'scroll', spell: 'ore', sell: 30 },
    scMonster: { name: 'Scroll of Monsters', desc: 'Summons enemies to fight, for their loot.', use: 'scroll', spell: 'monster', sell: 25 },
    scHarvest: { name: 'Scroll of Harvest', desc: 'Every crop nearby ripens at once.', use: 'scroll', spell: 'harvest', sell: 25 },
    scRecall: { name: 'Scroll of Recall', desc: 'Takes you straight home.', use: 'scroll', spell: 'recall', sell: 15 },
    scClear: { name: 'Scroll of Clear Skies', desc: 'Ends bad weather and any natural disaster.', use: 'scroll', spell: 'clear', sell: 40 },
    bkForest: { name: 'Book of Forests', desc: 'A Scroll of Forests you never use up (90s cooldown).', use: 'book', spell: 'forest', sell: 200 },
    bkOre: { name: 'Book of Ores', desc: 'A Scroll of Ores you never use up (90s cooldown).', use: 'book', spell: 'ore', sell: 300 },
    bkMonster: { name: 'Book of Monsters', desc: 'A Scroll of Monsters you never use up (90s cooldown).', use: 'book', spell: 'monster', sell: 260 },
    bkHarvest: { name: 'Book of Harvest', desc: 'A Scroll of Harvest you never use up (90s cooldown).', use: 'book', spell: 'harvest', sell: 260 },
    bkRecall: { name: 'Book of Recall', desc: 'A Scroll of Recall you never use up (90s cooldown).', use: 'book', spell: 'recall', sell: 200 },
    bkClear: { name: 'Book of Clear Skies', desc: 'A Scroll of Clear Skies you never use up (90s cooldown).', use: 'book', spell: 'clear', sell: 400 },
  };
  // artifacts: permanent passive bonuses earned from townsfolk and the shrine
  // fx keys are shared with skills and shapes (see fx() in the engine)
  const ARTIFACTS = {
    beeVeil: { name: "Beekeeper's Veil", icon: 'beeVeil', desc: 'Wasps keep their distance and never sting you.', fx: { veil: 1 } },
    boots: { name: "Traveler's Boots", icon: 'a_boots', desc: 'Move 15% faster.', fx: { speed: .15 } },
    luckycoin: { name: 'Lucky Coin', icon: 'a_coin', desc: '50% more coin drops.', fx: { coinDrop: .5 } },
    heart: { name: 'Heart of the Isles', icon: 'a_heart', desc: '+40 max energy.', fx: { energy: 40 } },
    lamp: { name: "Miner's Lamp", icon: 'a_lamp', desc: 'Your light reaches 60% farther and swings cost 15% less energy.', fx: { light: .6, thrift: .15 } },
    compass: { name: 'Void Compass', icon: 'a_compass', desc: 'Lands cost 10% less.', fx: { land: .1 } },
    magnet: { name: 'Lodestone Charm', icon: 'a_magnet', desc: 'Pick up items from 60% farther away.', fx: { magnet: .6 } },
    glove: { name: "Titan's Glove", icon: 'a_glove', desc: '+1 damage on every swing.', fx: { dmg: 1 } },
    frostCharm: { name: 'Frost Charm', icon: 'a_frost', desc: 'Blizzards cannot slow you or drain your energy.', fx: { frostproof: 1 } },
    sunCharm: { name: 'Sun Charm', icon: 'a_sun', desc: 'Acid rain cannot hurt you.', fx: { acidproof: 1 } },
    riftCompass: { name: 'Rift Compass', icon: 'a_rift', desc: 'Waystones cost nothing, and you move 10% faster.', fx: { swiftTravel: 1, speed: .1 } },
    jungleIdol: { name: 'Jungle Idol', icon: 'a_idol', desc: 'Plants, fruit and flowers drop double 30% of the time.', fx: { softDbl: .3 } },
    starMap: { name: 'Star Map', icon: 'a_starmap', desc: '+15% XP, and treasure chests show on the Lands map.', fx: { xp: .15, treasureMap: 1 } },
    candyHeart: { name: 'Candy Heart', icon: 'a_candy', desc: 'Food restores 50% more energy and heals half a heart.', fx: { foodBonus: .5, foodHeal: 1 } },
    stormHeart: { name: 'Storm Heart', icon: 'a_storm', desc: 'Lightning never strikes you, and you move 10% faster.', fx: { stormproof: 1, speed: .1 } },
    runeRing: { name: 'Rune Ring', icon: 'a_ring', desc: '+10% XP from everything.', fx: { xp: .1 } },
    emberHeart: { name: 'Ember Heart', icon: 'a_ember', desc: '+2 hearts. When your hearts drop to 30% or less you burn hot: +3 damage to everything, your pickaxe included.', fx: { hp: 4, ember: 1 } },
    kingsJelly: { name: "King's Jelly", icon: 'a_jelly', desc: 'Hearts regenerate twice as fast.', fx: { regen: 1 } },
    hollowEye: { name: 'Hollow Eye', icon: 'a_eye', desc: '+2 weapon damage and take 15% less damage.', fx: { swordDmg: 2, defense: .15 } },
    slimeguard: { name: 'Slimeguard', icon: 'a_shield', desc: 'Take 10% less damage.', fx: { defense: .1 } },
  };
  // Shapes: crafted helpers that float around you (the stand-in for droids). Up to 5 of each, effects stack.
  const SHAPES = {
    cube: { name: 'Cube', desc: 'Stations craft 12% faster and mining rods dig 10% faster (each).', fx: { craft: .12, rod: .1 }, color: '#4fb0ea' },
    pyramid: { name: 'Pyramid', desc: 'Pick up items from 15% farther away (each).', fx: { magnet: .15 }, color: '#ffd23f' },
    sphere: { name: 'Sphere', desc: 'Slowly restores energy (each).', fx: { energyRegen: .25 }, color: '#ff7ab8' },
    star: { name: 'Star', desc: '+6% XP (each).', fx: { xp: .06 }, color: '#b884ff' },
    prism: { name: 'Prism', desc: 'Wands and sentries hit 8% harder (each).', fx: { wand: .08 }, color: '#8fe6fb', unlock: 'shapes2' },
    torus: { name: 'Torus', desc: '+4% coins from everything (each).', fx: { coins: .04 }, color: '#ffb347', unlock: 'shapes2' },
  };
  // Shapes have no cap, but each one past the fifth counts for a little less (see shapeCount in the engine)
  // Spirit orb choices, and what one orb gives
  const ORBS = { lvl: ['Level up', 'star', '+1 level (and a skill point)'], hp: ['Heart', 'heart', '+1 heart'], en: ['Stamina', 'bolt', '+10 max energy'], dmg: ['Damage', 'sword_iron', '+0.25 damage to everything'] };
  // secret recipes, each learned by finishing a quest (see QUESTS)
  const UNLOCKS = {
    potions2: { name: "Brewer's Secrets", icon: 'potStrength', desc: 'Strength and Ironskin potions at the Cauldron.' },
    potions3: { name: "Witch's Secrets", icon: 'potLuck', desc: 'Luck and Growth potions at the Cauldron.' },
    summon: { name: 'Summoning', icon: 'scOre', desc: 'Scrolls of Ores and of Monsters at the Scriptorium.' },
    nature: { name: 'Nature Lore', icon: 'scHarvest', desc: 'Scrolls of Harvest and of Clear Skies at the Scriptorium.' },
    books: { name: 'Bookbinding', icon: 'bkForest', desc: 'Books: scrolls you never use up. They cost a lot.' },
    shapes2: { name: 'Sacred Geometry', icon: 'shape_prism', desc: 'Prism and Torus shapes at the Shape Lab.' },
  };
  // wands come from dungeons; cast at enemies out of sword reach
  const WANDS = {
    spark: { name: 'Spark Wand', dmg: 6, speed: 230, cd: .4, col: '#ffe27a', desc: 'Quick bolts of lightning.' },
    frost: { name: 'Frost Wand', dmg: 5, speed: 200, cd: .5, col: '#8fe6fb', slow: 2.5, desc: 'Slows whatever it hits.' },
    ember: { name: 'Ember Wand', dmg: 9, speed: 180, cd: .7, col: '#ff7a2e', splash: 22, desc: 'Fireballs that burst on impact.' },
    void: { name: 'Void Wand', dmg: 12, speed: 260, cd: .6, col: '#b884ff', pierce: 1, desc: 'Bolts that pass through every enemy in a line.' },
    rift: { name: 'Rift Wand', dmg: 16, speed: 240, cd: .7, col: '#e07bff', pierce: 1, knock: 1, desc: 'Pierces everything and blasts enemies far back.' },
    thorn: { name: 'Thorn Wand', dmg: 7, speed: 210, cd: .55, col: '#7bdc69', spread: 3, desc: 'Fires three thorns in a fan.' },
    star: { name: 'Star Wand', dmg: 11, speed: 170, cd: .5, col: '#ffe27a', homing: 1, desc: 'Stars that curve towards the nearest enemy.' },
    sugar: { name: 'Sugar Wand', dmg: 10, speed: 220, cd: .55, col: '#ff7ab8', bounce: 2, desc: 'Candy that bounces on to two more enemies.' },
  };
  // dungeon themes by biome
  const DUNGEONS = {
    grass: { name: 'Mossy Crypt', wand: 'spark', foes: ['goo', 'sandyStick'], floor: ['#4a5a48', '#3e4c3c'], wall: '#2c3a2a' },
    desert: { name: 'Sunken Tomb', wand: 'spark', foes: ['sandyStick', 'goo'], floor: ['#8a6a48', '#7a5c3e'], wall: '#5c4430' },
    winter: { name: 'Ice Cavern', wand: 'frost', foes: ['goo', 'shadow'], floor: ['#7a8cb0', '#6a7ca0'], wall: '#3e4c6e' },
    gloom: { name: 'Shadow Vault', wand: 'void', foes: ['shadow', 'goo'], floor: ['#3a3050', '#2e2642'], wall: '#1c1630' },
    volcano: { name: 'Magma Forge', wand: 'ember', foes: ['magmaGoo', 'shadow'], floor: ['#4a3432', '#3e2a28'], wall: '#241818' },
    void: { name: 'Rift Depths', wand: 'rift', foes: ['voidling', 'shadow'], floor: ['#221a36', '#1a1430'], wall: '#0c0818' },
    jungle: { name: 'Overgrown Temple', wand: 'thorn', foes: ['gummy', 'goo'], floor: ['#3e5a34', '#34502c'], wall: '#1e3418' },
    space: { name: 'Crashed Saucer', wand: 'star', foes: ['alien', 'voidling'], floor: ['#5a6078', '#4e546c'], wall: '#262a3a' },
    candy: { name: 'Sugar Vault', wand: 'sugar', foes: ['gummy', 'goo'], floor: ['#e8a0c0', '#dc90b4'], wall: '#8a3a64' },
  };
  // rare natural disasters
  const DISASTERS = {
    thunder: { name: 'Thunderstorm', icon: 'a_storm', dur: 75, desc: 'Lightning strikes the ground. Lightning Rods pull strikes in and turn them into Storm Cells.' },
    blizzard: { name: 'Blizzard', icon: 'snow', dur: 80, desc: 'Freezing winds slow you and drain energy. Stand near a Hearth to stay warm.' },
    meteor: { name: 'Asteroid Shower', icon: 'stardust', dur: 60, desc: 'Rocks fall from the sky. A Star Dish catches them as stardust.' },
    acid: { name: 'Acid Rain', icon: 'acid', dur: 75, desc: 'The rain stings. Shelter under a Canopy, which also collects Acid.' },
  };
  // wildlife: tap an animal when it sparkles to collect from it
  const ANIMALS = {
    chicken: { name: 'Chicken', product: 'egg', cd: 35, speed: 20, hp: 3, meat: 1, meatId: 'rawChicken' },
    cow: { name: 'Cow', product: 'milk', cd: 55, speed: 12, hp: 9, meat: 3 },
    sheep: { name: 'Sheep', product: 'wool', cd: 50, speed: 14, hp: 6, meat: 2 },
    pig: { name: 'Pig', product: 'truffle', cd: 80, speed: 16, hp: 7, meat: 2 },
  };
  // wallet and bag tiers, crafted in order at the Sewing Station
  const WALLETS = [5, 15, 30, 60, 100, 200]; // % more coins
  const BAGS = [4, 4, 6, 8]; // extra slots per tier
  // shields: def takes that share off every hit you take; block is the chance to stop a hit completely
  const SHIELDS = { none: { name: 'No shield', def: 0, block: 0, tier: 0 }, wood: { name: 'Wooden Shield', def: .1, block: .06, tier: 1 }, iron: { name: 'Iron Shield', def: .18, block: .1, tier: 2 }, gold: { name: 'Gold Shield', def: .25, block: .14, tier: 3 }, crystal: { name: 'Crystal Shield', def: .32, block: .18, tier: 4 }, void: { name: 'Void Shield', def: .4, block: .22, tier: 5 } };
  const SWORDS = { none: { name: 'No weapon', dmg: 0, tier: 0 }, iron: { name: 'Iron Sword', dmg: 3, tier: 1 }, gold: { name: 'Gold Sword', dmg: 5, tier: 2 }, shade: { name: 'Shade Blade', dmg: 8, tier: 3 }, void: { name: 'Void Blade', dmg: 12, tier: 4 }, rift: { name: 'Rift Saber', dmg: 18, tier: 5 } };

  // drops: [item, min, max, chance=1]
  const RES = {
    tree: { name: 'Tree', hp: 4, xp: 2, drops: [['wood', 1, 3]], coin: .08 },
    pine: { name: 'Snow Pine', hp: 5, xp: 3, drops: [['wood', 2, 3]], coin: .1 },
    // round 15: coal ore and more kinds of tree (the big ones give much more wood)
    coalRock: { name: 'Coal Rock', hp: 7, xp: 5, drops: [['coal', 2, 3], ['stone', 1, 1]], coin: .3 },
    birch: { name: 'Birch', hp: 5, xp: 3, drops: [['wood', 2, 3]], coin: .1 },
    cherry: { name: 'Cherry Tree', hp: 5, xp: 4, drops: [['wood', 1, 3], ['berries', 1, 2, .5], ['flower', 1, 1, .3]], coin: .15 },
    bigOak: { name: 'Great Oak', hp: 16, xp: 12, drops: [['wood', 6, 9]], coin: .4, coinN: [1, 3] },
    giantPine: { name: 'Giant Pine', hp: 18, xp: 13, drops: [['wood', 6, 10]], coin: .4, coinN: [1, 3] },
    palm: { name: 'Palm Tree', hp: 5, xp: 4, drops: [['wood', 2, 3], ['cactusFruit', 1, 1, .3]], coin: .15 },
    willow: { name: 'Gloom Willow', hp: 8, xp: 6, drops: [['wood', 3, 5], ['glowcap', 1, 1, .25]], coin: .25 },
    ashTree: { name: 'Charred Tree', hp: 6, xp: 5, drops: [['wood', 2, 3], ['coal', 1, 2]], coin: .2 },
    rock: { name: 'Rock', hp: 5, xp: 3, drops: [['stone', 1, 2], ['coal', 1, 1, .35]], coin: .3 },
    sandRock: { name: 'Sandstone', hp: 5, xp: 3, drops: [['sand', 1, 2], ['stone', 1, 1], ['coal', 1, 1, .25]], coin: .3 },
    iron: { name: 'Iron Rock', hp: 9, xp: 6, drops: [['ironOre', 1, 2], ['stone', 1, 1, .5]], coin: .5, coinN: [1, 2] },
    gold: { name: 'Gold Rock', hp: 12, xp: 9, drops: [['goldOre', 1, 2]], coin: 1, coinN: [2, 4] },
    crystal: { name: 'Crystal', hp: 14, xp: 12, drops: [['crystal', 1, 1]], coin: .6, coinN: [2, 3], glow: 1 },
    bush: { name: 'Berry Bush', hp: 1, xp: 1, drops: [['berries', 1, 2], ['seedWheat', 1, 1, .25]], soft: true, coin: .05 },
    flower: { name: 'Flower', hp: 1, xp: 1, drops: [['flower', 1, 1]], soft: true, coin: .05 },
    cotton: { name: 'Cotton', hp: 1, xp: 1, drops: [['cotton', 1, 2], ['seedCotton', 1, 1, .3]], soft: true },
    cactus: { name: 'Cactus', hp: 3, xp: 2, drops: [['cactusFruit', 1, 1], ['wood', 1, 1, .4]], coin: .1 },
    // unlock = how many lands you must own before it starts appearing
    clayMound: { name: 'Clay Mound', hp: 3, xp: 3, unlock: 2, drops: [['clay', 1, 3]], soft: true, coin: .1 },
    copper: { name: 'Copper Rock', hp: 10, xp: 7, unlock: 3, drops: [['copperOre', 1, 2], ['stone', 1, 1, .5]], coin: .4, coinN: [1, 2] },
    mushroom: { name: 'Mushroom', hp: 1, xp: 2, unlock: 4, drops: [['mushroom', 1, 2]], soft: true, coin: .05 },
    silver: { name: 'Silver Rock', hp: 14, xp: 11, unlock: 5, drops: [['silverOre', 1, 2]], coin: .6, coinN: [1, 3] },
    geode: { name: 'Amethyst Geode', hp: 16, xp: 15, unlock: 7, drops: [['amethyst', 1, 1], ['stone', 1, 2]], coin: .7, coinN: [2, 4], glow: '190,120,255' },
    obsidian: { name: 'Obsidian', hp: 20, xp: 18, unlock: 9, drops: [['obsidian', 1, 2]], coin: .5, coinN: [2, 4] },
    deadTree: { name: 'Dead Tree', hp: 6, xp: 4, drops: [['wood', 1, 3], ['bones', 1, 1, .3]], coin: .1 },
    shadeRock: { name: 'Shade Rock', hp: 18, xp: 16, unlock: 6, drops: [['shadeShard', 1, 1], ['stone', 1, 1]], coin: .6, coinN: [1, 3], glow: '170,90,240' },
    bonePile: { name: 'Bone Pile', hp: 3, xp: 3, drops: [['bones', 1, 3]], soft: true, coin: .1 },
    glowcap: { name: 'Glowcap', hp: 1, xp: 3, drops: [['glowcap', 1, 2]], soft: true, glow: '120,255,200' },
    lavaRock: { name: 'Lava Rock', hp: 12, xp: 10, drops: [['stone', 1, 2], ['ember', 1, 1, .6], ['obsidian', 1, 1, .2]], coin: .4, coinN: [1, 2], glow: '255,120,40' },
    emberBloom: { name: 'Ember Bloom', hp: 2, xp: 5, drops: [['ember', 1, 1]], soft: true, glow: '255,160,60' },
    voidCrystal: { name: 'Void Crystal', hp: 26, xp: 24, drops: [['voidShard', 1, 2]], coin: .8, coinN: [2, 4], glow: '184,132,255' },
    riftRock: { name: 'Rift Rock', hp: 30, xp: 26, drops: [['nullDust', 1, 2], ['voidOre', 1, 1, .5]], coin: .8, coinN: [2, 4] },
    voidTree: { name: 'Void Tree', hp: 14, xp: 12, drops: [['wood', 2, 3], ['nullDust', 1, 1, .4]], coin: .2 },
    jungleTree: { name: 'Jungle Tree', hp: 14, xp: 12, drops: [['wood', 2, 4], ['vine', 1, 1], ['mango', 1, 1, .35]], coin: .2 },
    vineBush: { name: 'Vine Bush', hp: 3, xp: 5, drops: [['vine', 1, 2]], soft: true },
    emeraldRock: { name: 'Emerald Rock', hp: 24, xp: 22, drops: [['emerald', 1, 1], ['stone', 1, 2]], coin: .7, coinN: [2, 4], glow: '90,230,140' },
    moonRock: { name: 'Moon Rock', hp: 22, xp: 18, drops: [['moonstone', 1, 2]], coin: .6, coinN: [2, 4] },
    starCrystal: { name: 'Star Crystal', hp: 28, xp: 26, drops: [['starShard', 1, 2], ['stardust', 1, 2, .4]], coin: .8, coinN: [2, 4], glow: '255,230,140' },
    alienPlant: { name: 'Alien Plant', hp: 3, xp: 6, drops: [['moonberry', 1, 2]], soft: true, glow: '140,255,200' },
    candyTree: { name: 'Candy Tree', hp: 10, xp: 10, drops: [['sugar', 1, 3], ['candyCane', 1, 1, .5]], coin: .3 },
    lollipopPlant: { name: 'Lollipop Plant', hp: 2, xp: 5, drops: [['lollipop', 1, 1]], soft: true },
    gumdropRock: { name: 'Gumdrop Rock', hp: 14, xp: 12, drops: [['gumdrop', 1, 3], ['sugar', 1, 1]], coin: .4, coinN: [1, 3] },
    chocoRock: { name: 'Chocolate Rock', hp: 18, xp: 16, drops: [['chocolate', 1, 2]], coin: .5, coinN: [1, 3] },
    meteoriteRock: { name: 'Meteorite', hp: 24, xp: 22, drops: [['meteorite', 1, 2], ['stardust', 1, 3], ['ironOre', 1, 2, .5]], coin: 1, coinN: [2, 5], glow: '255,180,120' },
    frostCrystal: { name: 'Frost Crystal', hp: 8, xp: 8, drops: [['frostShard', 1, 2]], glow: '160,220,255' },
    voidRock: { name: 'Void Rock', hp: 28, xp: 30, unlock: 12, drops: [['voidOre', 1, 1]], coin: 1, coinN: [3, 6], glow: '160,90,255' },
  };

  const BIOMES = {
    grass: { name: 'Grassland', ground: 'grass', color: '#4fb547', weights: { birch: 10, cherry: 7, bigOak: 4, coalRock: 8, tree: 32, rock: 24, bush: 12, flower: 9, cotton: 9, iron: 9, gold: 2, clayMound: 8, copper: 7, mushroom: 6, obsidian: 3, voidRock: 2 } },
    desert: { name: 'Desert', ground: 'sand', color: '#e6c271', weights: { palm: 12, coalRock: 6, cactus: 24, sandRock: 30, gold: 14, iron: 12, flower: 3, copper: 9, silver: 6, geode: 9, obsidian: 5, voidRock: 3 } },
    gloom: { name: 'Gloom Marsh', ground: 'gloom', color: '#4a3a66', weights: { willow: 12, coalRock: 8, deadTree: 28, bonePile: 14, glowcap: 12, rock: 14, shadeRock: 10, iron: 8, mushroom: 6, obsidian: 3, voidRock: 3 } },
    volcano: { name: 'Volcano', ground: 'ash', color: '#7a4a3a', weights: { ashTree: 10, coalRock: 14, lavaRock: 30, emberBloom: 14, rock: 14, obsidian: 14, gold: 10, iron: 8, voidRock: 5 } },
    void: { name: 'Voidland', ground: 'voidg', color: '#2a2040', sea: 'void', weights: { voidCrystal: 18, riftRock: 22, voidTree: 22, voidRock: 16, obsidian: 10, shadeRock: 8 } },
    jungle: { name: 'Grand Jungle', ground: 'jung', color: '#2f8a3a', weights: { jungleTree: 34, vineBush: 18, emeraldRock: 12, flower: 8, mushroom: 8, rock: 10, gold: 6 } },
    space: { name: 'Space', ground: 'moon', color: '#9aa0b3', sea: 'space', weights: { moonRock: 30, starCrystal: 16, alienPlant: 16, meteoriteRock: 8, silver: 12, crystal: 10 } },
    candy: { name: 'Candyland', ground: 'candy', color: '#ffc2dc', weights: { candyTree: 30, lollipopPlant: 18, gumdropRock: 22, chocoRock: 18, flower: 6 } },
    winter: { name: 'Frozen North', ground: 'snow', color: '#d6e4f5', weights: { giantPine: 6, birch: 8, coalRock: 8, pine: 30, rock: 20, iron: 22, crystal: 10, bush: 8, mushroom: 6, silver: 12, obsidian: 6, voidRock: 3 } },
  };
  // round 12: mining any ore rock always gives some stone too
  for (const r of Object.values(RES)) if (r.drops.some(d => /Ore$/.test(d[0]))) { const st = r.drops.find(d => d[0] === 'stone'); if (st) { st[3] = 1; st[1] = Math.max(1, st[1]); } else r.drops.push(['stone', 1, 1]); }
  // how good a pickaxe each resource needs (TOOLS tier). A weaker pickaxe still works, just much more slowly.
  // 0 Old, 1 Iron, 2 Gold, 3 Crystal, 4 Void, 5 Cosmic. Anything not listed is 0.
  const RES_TIER = { gold: 1, copper: 1, lavaRock: 1, frostCrystal: 1, crystal: 2, silver: 2, geode: 2, obsidian: 2, shadeRock: 2,
    jungleTree: 2, voidTree: 2, candyTree: 2, voidRock: 3, voidCrystal: 3, emeraldRock: 3, moonRock: 3, gumdropRock: 3, chocoRock: 3,
    starCrystal: 4, meteoriteRock: 4, riftRock: 4 };
  for (const [k, t] of Object.entries(RES_TIER)) if (RES[k]) RES[k].tier = t;
  const GW = 9, GH = 9, START = [4, 4];
  // outer ring: Space above, the Voidland below, the Grand Jungle west, Candyland east.
  // inner ring: Frozen North, Volcano, Gloom Marsh and Desert; grassland in the middle
  const biomeAt = (x, y) => y === 0 ? 'space' : y === GH - 1 ? 'void' : x === 0 ? 'jungle' : x === GW - 1 ? 'candy'
    : y === 1 ? 'winter' : y === GH - 2 ? 'volcano' : x === GW - 2 ? 'desert' : x === 1 ? 'gloom' : 'grass';

  const RECIPES = {
    coal: { out: 'coal', n: 1, in: { wood: 2 }, t: 3.2 },
    brick: { out: 'brick', n: 1, in: { stone: 2 }, t: 3.2 },
    ironBar: { out: 'ironBar', n: 1, in: { ironOre: 1, coal: 1 }, t: 4.8 },
    goldBar: { out: 'goldBar', n: 1, in: { goldOre: 1, coal: 1 }, t: 6.4 },
    glass: { out: 'glass', n: 1, in: { sand: 2 }, t: 3.2 },
    bakedBerries: { out: 'bakedBerries', n: 1, in: { berries: 3 }, t: 4.8 },
    coinsGold: { out: 'coin', n: 12, in: { goldBar: 1 }, t: 4.8, label: '12 Coins' },
    coinsIron: { out: 'coin', n: 4, in: { ironBar: 2 }, t: 4.8, label: '4 Coins' },
    thread: { out: 'thread', n: 1, in: { cotton: 2 }, t: 3.2 },
    cloth: { out: 'cloth', n: 1, in: { thread: 3 }, t: 4.8 },
    bag1: { out: 'bag', special: 'bag', lvl: 1, in: { cloth: 3, thread: 2 }, t: 8, label: 'Pouch (+4 slots)' },
    bag2: { out: 'bag', special: 'bag', lvl: 2, in: { cloth: 8, copperBar: 4 }, t: 9.6, label: 'Satchel (+4 slots)' },
    bag3: { out: 'bag', special: 'bag', lvl: 3, in: { cloth: 15, silverBar: 6, goo: 10 }, t: 12.8, label: 'Rucksack (+6 slots)' },
    bag4: { out: 'bag', special: 'bag', lvl: 4, in: { cloth: 25, voidBar: 3, shadowEssence: 10 }, t: 16, label: "Explorer's Pack (+8 slots)" },
    wallet1: { out: 'wallet', special: 'wallet', lvl: 1, in: { cloth: 4, copperBar: 2 }, t: 8, label: 'Coin Purse (+5% coins)' },
    wallet2: { out: 'wallet', special: 'wallet', lvl: 2, in: { cloth: 8, silverBar: 3 }, t: 9.6, label: 'Leather Wallet (+15%)' },
    wallet3: { out: 'wallet', special: 'wallet', lvl: 3, in: { goldBar: 8, silverBar: 6, cloth: 10 }, t: 11.2, label: 'Gilded Wallet (+30%)' },
    wallet4: { out: 'wallet', special: 'wallet', lvl: 4, in: { amethyst: 6, goldBar: 12 }, t: 12.8, label: 'Gem Wallet (+60%)' },
    wallet5: { out: 'wallet', special: 'wallet', lvl: 5, in: { voidBar: 4, shadowEssence: 20 }, t: 14.4, label: 'Void Wallet (+100%)' },
    wallet6: { out: 'wallet', special: 'wallet', lvl: 6, in: { voidBar: 12, amethyst: 15, shadeShard: 20 }, t: 19.2, label: 'Royal Treasury (+200%)' },
    ironSword: { out: 'sword_iron', special: 'sword', sword: 'iron', in: { ironBar: 5, wood: 5 }, t: 8, label: 'Iron Sword' },
    goldSword: { out: 'sword_gold', special: 'sword', sword: 'gold', in: { goldBar: 5, ironBar: 3 }, t: 9.6, label: 'Gold Sword' },
    shadeSword: { out: 'sword_shade', special: 'sword', sword: 'shade', in: { shadeShard: 8, bones: 10, silverBar: 4 }, t: 12.8, label: 'Shade Blade' },
    voidSword: { out: 'sword_void', special: 'sword', sword: 'void', in: { voidBar: 5, shadowEssence: 15, obsidian: 6 }, t: 16, label: 'Void Blade' },
    jar: { out: 'jar', n: 2, in: { glass: 2 }, t: 3 },
    shovel: { out: 'shovel', n: 1, in: { ironBar: 2, wood: 6 }, t: 6 },
    drill: { out: 'drill', n: 1, in: { ironBar: 6, goldBar: 2, copperBar: 3 }, t: 10 },
    steak: { out: 'steak', n: 1, in: { meat: 1, coal: 1 }, t: 4 },
    lureFeed: { out: 'lureFeed', n: 2, in: { wheat: 4, berries: 4 }, t: 3 },
    lureSweet: { out: 'lureSweet', n: 2, in: { berries: 6, flower: 2 }, t: 3 },
    lureStink: { out: 'lureStink', n: 2, in: { meat: 1, bones: 2, mushroom: 1 }, t: 4 },
    afWings: { out: 'wings', n: 2, in: { rawChicken: 2 }, t: 5 },
    afNuggets: { out: 'nuggets', n: 4, in: { rawChicken: 1, bread: 1 }, t: 5 },
    afSteak: { out: 'steak', n: 1, in: { meat: 1 }, t: 3 },
    afFries: { out: 'pumpkinFries', n: 3, in: { pumpkin: 1 }, t: 4 },
    afShrooms: { out: 'crispyShrooms', n: 1, in: { mushroom: 3 }, t: 3 },
    afCheese: { out: 'cheeseSticks', n: 2, in: { cheese: 1, bread: 1 }, t: 4 },
    cosmicPick: { out: 'pick_cosmic', special: 'tool', tool: 'cosmic', in: { voidIngot: 3, starAlloy: 3, emerald: 2 }, t: 16, label: 'Cosmic Pickaxe' },
    woodShield: { out: 'shield_wood', special: 'shield', shield: 'wood', in: { wood: 20, ironBar: 1 }, t: 6, label: 'Wooden Shield' },
    ironShield: { out: 'shield_iron', special: 'shield', shield: 'iron', in: { ironBar: 8, wood: 6 }, t: 8, label: 'Iron Shield' },
    goldShield: { out: 'shield_gold', special: 'shield', shield: 'gold', in: { goldBar: 6, ironBar: 4 }, t: 9.6, label: 'Gold Shield' },
    crystalShield: { out: 'shield_crystal', special: 'shield', shield: 'crystal', in: { crystal: 8, goldBar: 4, silverBar: 3 }, t: 12.8, label: 'Crystal Shield' },
    voidShield: { out: 'shield_void', special: 'shield', shield: 'void', in: { voidBar: 5, obsidian: 8, voidShard: 4 }, t: 16, label: 'Void Shield' },
    beeVeil: { out: 'beeVeil', special: 'artifact', art: 'beeVeil', in: { cloth: 4, thread: 6, wood: 2 }, t: 6, label: "Beekeeper's Veil" },
    riftSword: { out: 'sword_rift', special: 'sword', sword: 'rift', in: { voidIngot: 4, starAlloy: 2, candyCane: 6 }, t: 16, label: 'Rift Saber' },
    voidIngot: { out: 'voidIngot', n: 1, in: { voidShard: 2, nullDust: 2, voidBar: 1 }, t: 10 },
    rope: { out: 'rope', n: 1, in: { vine: 4 }, t: 4 },
    jungleStew: { out: 'jungleStew', n: 1, in: { mango: 2, mushroom: 1, vine: 1 }, t: 6 },
    starAlloy: { out: 'starAlloy', n: 1, in: { starShard: 2, moonstone: 2, silverBar: 1 }, t: 10 },
    potStar: { out: 'potStar', n: 1, in: { glass: 1, starShard: 1, moonberry: 3 }, t: 8 },
    cottonCandy: { out: 'cottonCandy', n: 1, in: { sugar: 5 }, t: 4 },
    candyCake: { out: 'candyCake', n: 1, in: { chocolate: 2, sugar: 3, egg: 1 }, t: 8 },
    potSugar: { out: 'potSugar', n: 1, in: { glass: 1, sugar: 4, gumdrop: 2 }, t: 8 },
    shapePrism: { out: 'shape_prism', special: 'shape', shape: 'prism', in: { crystal: 4, stormCell: 1, glass: 4 }, t: 14.4, label: 'Prism', unlock: 'shapes2' },
    shapeTorus: { out: 'shape_torus', special: 'shape', shape: 'torus', in: { goldBar: 6, stardust: 3 }, t: 14.4, label: 'Torus', unlock: 'shapes2' },
    // cauldron
    potHeal: { out: 'potHeal', n: 1, in: { glass: 1, berries: 4, glowcap: 1 }, t: 9.6 },
    potSwift: { out: 'potSwift', n: 1, in: { glass: 1, flower: 3, frostShard: 1 }, t: 9.6 },
    potStrength: { out: 'potStrength', n: 1, in: { glass: 1, ember: 2, bones: 3 }, t: 12.8, unlock: 'potions2' },
    potIron: { out: 'potIron', n: 1, in: { glass: 1, obsidian: 2, goo: 4 }, t: 12.8, unlock: 'potions2' },
    potLuck: { out: 'potLuck', n: 1, in: { glass: 1, truffle: 1, acid: 1, amethyst: 1 }, t: 16, unlock: 'potions3' },
    potGrowth: { out: 'potGrowth', n: 1, in: { glass: 1, wheat: 4, acid: 1 }, t: 12.8, unlock: 'potions3' },
    // scriptorium
    paper: { out: 'paper', n: 2, in: { wood: 3 }, t: 4.8 },
    ink: { out: 'ink', n: 2, in: { coal: 1, berries: 2 }, t: 4.8 },
    scForest: { out: 'scForest', n: 1, in: { paper: 2, ink: 1, wood: 10 }, t: 8 },
    scRecall: { out: 'scRecall', n: 1, in: { paper: 2, ink: 1, egg: 1 }, t: 8 },
    scOre: { out: 'scOre', n: 1, in: { paper: 3, ink: 2, ironBar: 2 }, t: 9.6, unlock: 'summon' },
    scMonster: { out: 'scMonster', n: 1, in: { paper: 3, ink: 2, shadowEssence: 2 }, t: 9.6, unlock: 'summon' },
    scHarvest: { out: 'scHarvest', n: 1, in: { paper: 3, ink: 2, wheat: 6 }, t: 9.6, unlock: 'nature' },
    scClear: { out: 'scClear', n: 1, in: { paper: 3, ink: 2, stormCell: 1 }, t: 12.8, unlock: 'nature' },
    bkForest: { out: 'bkForest', n: 1, in: { scForest: 10, cloth: 10, goldBar: 10 }, t: 32, unlock: 'books' },
    bkRecall: { out: 'bkRecall', n: 1, in: { scRecall: 10, cloth: 10, goldBar: 10 }, t: 32, unlock: 'books' },
    bkOre: { out: 'bkOre', n: 1, in: { scOre: 12, cloth: 15, voidBar: 3 }, t: 40, unlock: 'books' },
    bkMonster: { out: 'bkMonster', n: 1, in: { scMonster: 12, cloth: 15, shadowEssence: 20 }, t: 40, unlock: 'books' },
    bkHarvest: { out: 'bkHarvest', n: 1, in: { scHarvest: 12, cloth: 15, truffle: 5 }, t: 40, unlock: 'books' },
    bkClear: { out: 'bkClear', n: 1, in: { scClear: 12, cloth: 20, stormCell: 10 }, t: 48, unlock: 'books' },
    // farm buildings
    butter: { out: 'butter', n: 1, in: { milk: 2 }, t: 6.4 },
    cheese: { out: 'cheese', n: 1, in: { milk: 3 }, t: 9.6 },
    yarn: { out: 'yarn', n: 1, in: { wool: 2 }, t: 4.8 },
    woolCloth: { out: 'cloth', n: 2, in: { wool: 3 }, t: 6.4 },
    omelette: { out: 'omelette', n: 1, in: { egg: 2, mushroom: 1, butter: 1 }, t: 8 },
    cake: { out: 'cake', n: 1, in: { egg: 2, milk: 1, wheat: 3, berries: 4 }, t: 12.8 },
    truffleStew: { out: 'truffleStew', n: 1, in: { truffle: 2, mushroom: 2, cheese: 1 }, t: 12.8 },
    // spirit fuser
    orbFromDust: { out: 'spiritOrb', n: 1, in: { stardust: 20, amethyst: 3 }, t: 24, label: 'Spirit Orb' },
    greaterOrb: { out: 'greaterOrb', n: 1, in: { spiritOrb: 5 }, t: 16, label: 'Greater Spirit Orb' },
    shapeCube: { out: 'shape_cube', special: 'shape', shape: 'cube', in: { glass: 6, copperBar: 4 }, t: 12.8, label: 'Cube' },
    shapePyramid: { out: 'shape_pyramid', special: 'shape', shape: 'pyramid', in: { goldBar: 4, sand: 10 }, t: 12.8, label: 'Pyramid' },
    shapeSphere: { out: 'shape_sphere', special: 'shape', shape: 'sphere', in: { pottery: 3, glowcap: 6 }, t: 12.8, label: 'Sphere' },
    shapeStar: { out: 'shape_star', special: 'shape', shape: 'star', in: { amethyst: 3, ember: 6 }, t: 12.8, label: 'Star' },
    ironPick: { out: 'pick_iron', special: 'tool', tool: 'iron', in: { ironBar: 4, wood: 6 }, t: 8, label: 'Iron Pickaxe' },
    goldPick: { out: 'pick_gold', special: 'tool', tool: 'gold', in: { goldBar: 4, ironBar: 2 }, t: 9.6, label: 'Gold Pickaxe' },
    crystalPick: { out: 'pick_crystal', special: 'tool', tool: 'crystal', in: { crystal: 3, goldBar: 3 }, t: 12.8, label: 'Crystal Pickaxe' },
    flour: { out: 'flour', n: 1, in: { wheat: 3 }, t: 6.4 },
    bread: { out: 'bread', n: 1, in: { flour: 2 }, t: 6.4 },
    pumpkinSoup: { out: 'pumpkinSoup', n: 1, in: { pumpkin: 1, berries: 2 }, t: 8 },
    campBerries: { out: 'bakedBerries', n: 1, in: { berries: 3 }, t: 4.8 },
    copperBar: { out: 'copperBar', n: 1, in: { copperOre: 1, coal: 1 }, t: 4.8 },
    silverBar: { out: 'silverBar', n: 1, in: { silverOre: 1, coal: 2 }, t: 6.4 },
    voidBar: { out: 'voidBar', n: 1, in: { voidOre: 2, obsidian: 1, coal: 3 }, t: 12.8 },
    coinsSilver: { out: 'coin', n: 20, in: { silverBar: 1 }, t: 4.8, label: '20 Coins' },
    kilnBrick: { out: 'brick', n: 2, in: { clay: 2 }, t: 3.2 },
    pottery: { out: 'pottery', n: 1, in: { clay: 3 }, t: 6.4 },
    mushroomStew: { out: 'pumpkinSoup', n: 1, in: { mushroom: 3, berries: 1 }, t: 6.4, label: 'Hearty Stew (as Soup)' },
    voidPick: { out: 'pick_void', special: 'tool', tool: 'void', in: { voidBar: 3, obsidian: 4, crystal: 2 }, t: 16, label: 'Void Pickaxe' },
  };

  const TOOLS = { basic: { name: 'Old Pickaxe', dmg: 1, tier: 0 }, iron: { name: 'Iron Pickaxe', dmg: 2, tier: 1 }, gold: { name: 'Gold Pickaxe', dmg: 3, tier: 2 }, crystal: { name: 'Crystal Pickaxe', dmg: 5, tier: 3 }, void: { name: 'Void Pickaxe', dmg: 8, tier: 4 }, cosmic: { name: 'Cosmic Pickaxe', dmg: 12, tier: 5 } };

  // kind: craft | plot | market | decor.  w,h: footprint in tiles.  walk: can be walked over.
  // light: [radius, colour] — lights up the night.  lit: 'active' = only while crafting.
  const CATS = [
    { id: 'make', name: 'Production', icon: 'hammer' },
    { id: 'farm', name: 'Farming', icon: 'wheat' },
    { id: 'trade', name: 'Trade', icon: 'coin' },
    { id: 'deco', name: 'Decorations', icon: 'lantern' },
    { id: 'auto', name: 'Automation', icon: 'rod' },
    { id: 'defense', name: 'Defense', icon: 'sword_iron' },
    { id: 'magic', name: 'Magic', icon: 'potHeal' },
    { id: 'weather', name: 'Weather', icon: 'stormCell' },
    { id: 'home', name: 'Home', icon: 's_bed' },
    { id: 'far', name: 'Far Lands', icon: 'starShard' },
    { id: 'special', name: 'Wonders', icon: 'amethyst' },
  ];
  const STRUCTS = {
    furnace: { cat: 'make', name: 'Furnace', w: 2, h: 2, kind: 'craft', cost: { stone: 8 }, desc: 'Smelts ore into bars and bakes food.', recipes: ['coal', 'brick', 'ironBar', 'goldBar', 'copperBar', 'silverBar', 'voidBar', 'glass', 'bakedBerries'], light: [46, '#ff8a3a'], lit: 'active' },
    forge: { cat: 'make', name: 'Forge', w: 2, h: 2, kind: 'craft', cost: { stone: 12, brick: 4, ironBar: 2 }, skill: 'industry', desc: 'Mints metal bars into coins.', recipes: ['coinsGold', 'coinsSilver', 'coinsIron'], light: [46, '#ff8a3a'], lit: 'active' },
    anvil: { cat: 'make', name: 'Anvil', w: 2, h: 2, kind: 'craft', cost: { stone: 10, ironBar: 3, wood: 5 }, skill: 'toolsmith', desc: 'Forges stronger pickaxes, swords and shields, and the Landfill Drill.', recipes: ['ironPick', 'goldPick', 'crystalPick', 'voidPick', 'cosmicPick', 'ironSword', 'goldSword', 'shadeSword', 'voidSword', 'riftSword', 'woodShield', 'ironShield', 'goldShield', 'crystalShield', 'voidShield', 'drill', 'shovel'] },
    sewing: { cat: 'make', name: 'Sewing Station', w: 2, h: 2, kind: 'craft', cost: { wood: 10, cotton: 4 }, skill: 'sewing', desc: 'Spins cotton, weaves cloth, stitches bags and wallets.', recipes: ['thread', 'cloth', 'bag1', 'bag2', 'bag3', 'bag4', 'beeVeil', 'wallet1', 'wallet2', 'wallet3', 'wallet4', 'wallet5', 'wallet6'] },
    airFryer: { cat: 'make', name: 'Air Fryer', w: 1, h: 1, kind: 'craft', cost: { ironBar: 4, copperBar: 2, glass: 2, coal: 4 }, desc: 'Crisps up wings, nuggets, steak, fries and more. No coal needed, and quicker than a fire.', recipes: ['afWings', 'afNuggets', 'afSteak', 'afFries', 'afShrooms', 'afCheese'] },
    campfire: { cat: 'make', name: 'Campfire', w: 1, h: 1, kind: 'craft', cost: { wood: 5, stone: 3 }, desc: 'Cooks bread, soup and bakes, and mixes up lures. Lights the night.', recipes: ['bread', 'pumpkinSoup', 'mushroomStew', 'campBerries', 'steak', 'lureFeed', 'lureSweet', 'lureStink'], light: [70, '#ff9a48'], flicker: 1 },
    windmill: { cat: 'make', name: 'Windmill', w: 2, h: 2, kind: 'craft', cost: { wood: 20, brick: 6, cloth: 2 }, skill: 'agriculture', desc: 'Grinds wheat into flour.', recipes: ['flour'] },
    plot: { cat: 'farm', name: 'Farm Plot', w: 1, h: 1, kind: 'plot', walk: 1, cost: { wood: 2, stone: 1 }, desc: 'Plant seeds here. Rain and sprinklers water it.' },
    sprinkler: { cat: 'farm', name: 'Sprinkler', w: 1, h: 1, kind: 'decor', cost: { ironBar: 2, glass: 1 }, skill: 'agriculture', desc: 'Keeps plots within 2 tiles watered (crops grow 80% faster).' },
    scarecrow: { cat: 'farm', name: 'Scarecrow', w: 1, h: 1, kind: 'decor', cost: { wood: 4, cloth: 1, wheat: 3 }, desc: 'Plots within 3 tiles have a 50% chance of a bonus crop.' },
    market: { cat: 'trade', name: 'Market', w: 2, h: 2, kind: 'market', cost: { wood: 15, stone: 10, flower: 3 }, desc: 'Sell items for coins and buy seeds.' },
    torch: { cat: 'deco', name: 'Torch', w: 1, h: 1, kind: 'decor', cost: { wood: 2, coal: 1 }, desc: 'A small warm light for the night.', light: [52, '#ffa04a'], flicker: 1 },
    lantern: { cat: 'deco', name: 'Lantern', w: 1, h: 1, kind: 'decor', cost: { ironBar: 1, glass: 1, coal: 1 }, desc: 'A bright, steady light.', light: [88, '#ffe2a0'] },
    flowerpot: { cat: 'deco', name: 'Flower Pot', w: 1, h: 1, kind: 'decor', cost: { brick: 2, flower: 2 }, desc: 'Decoration.' },
    bench: { cat: 'deco', name: 'Bench', w: 2, h: 1, kind: 'decor', cost: { wood: 6 }, desc: 'A spot to watch the sunset.' },
    banner: { cat: 'deco', name: 'Twechon Banner', w: 1, h: 1, kind: 'decor', cost: { wood: 3, cloth: 2 }, desc: 'Fly the flag.' },
    amethystLamp: { cat: 'deco', name: 'Amethyst Lamp', w: 1, h: 1, kind: 'decor', cost: { amethyst: 2, silverBar: 1 }, desc: 'A glowing purple lamp.', light: [80, '#b884ff'] },
    kiln: { cat: 'make', name: 'Kiln', w: 2, h: 2, kind: 'craft', cost: { stone: 15, clay: 10 }, desc: 'Fires clay into bricks and pottery.', recipes: ['kilnBrick', 'pottery', 'jar'], light: [40, '#ff8a3a'], lit: 'active' },
    board: { cat: 'trade', name: 'Quest Board', w: 2, h: 1, kind: 'board', cost: { wood: 30, copperBar: 4, cloth: 2 }, desc: 'Posts delivery bounties for coins and XP. New ones every morning.' },
    bridge: { cat: 'deco', name: 'Bridge', w: 1, h: 1, kind: 'bridge', walk: 1, water: 1, cost: { wood: 3 }, desc: 'A plank walkway over the water between islands. Cheap, but you cannot build on it.' },
    landfill: { cat: 'deco', name: 'Landfill', w: 1, h: 1, kind: 'fill', water: 1, cost: { stone: 4, clay: 1 }, desc: 'Fills a water gap with solid ground for good. You can build on it.' },
    rodStone: { cat: 'auto', name: 'Stone Mining Rod', w: 1, h: 1, kind: 'rod', rate: 20, cost: { stone: 20, ironBar: 2 }, skill: 'engineering', desc: 'Every 20s it breaks a resource within 4 tiles and stores what drops.' },
    rodIron: { cat: 'auto', name: 'Iron Mining Rod', w: 1, h: 1, kind: 'rod', rate: 9, cost: { ironBar: 8, copperBar: 6, crystal: 2 }, skill: 'engineering', desc: 'Breaks a resource every 9s.' },
    rodVoid: { cat: 'auto', name: 'Void Mining Rod', w: 1, h: 1, kind: 'rod', rate: 3.5, cost: { voidBar: 3, silverBar: 6, amethyst: 2 }, skill: 'engineering', desc: 'Breaks a resource every 3.5s.' },
    lab: { cat: 'auto', name: 'Shape Lab', w: 2, h: 2, kind: 'craft', cost: { glass: 10, silverBar: 4, crystal: 3 }, skill: 'shapes', desc: 'Crafts Shapes: floating helpers that boost you.', recipes: ['shapeCube', 'shapePyramid', 'shapeSphere', 'shapeStar', 'shapePrism', 'shapeTorus'], light: [40, '#8fe6fb'], lit: 'active' },
    sentry: { cat: 'defense', name: 'Sentry Lamp', w: 1, h: 1, kind: 'decor', cost: { ironBar: 4, crystal: 2, glass: 2 }, skill: 'guardian', desc: 'Shoots bolts of light at enemies within 4 tiles.', light: [60, '#c8f0ff'] },
    ward: { cat: 'defense', name: 'Ward Stone', w: 1, h: 1, kind: 'decor', cost: { shadeShard: 4, stone: 20 }, skill: 'warding', desc: 'Enemies cannot appear within 6 tiles of it.', light: [44, '#b884ff'] },
    gooAltar: { cat: 'special', name: 'Goo Altar', w: 2, h: 2, kind: 'altar', boss: 'gooKing', cost: { goo: 20, stone: 25, goldBar: 4 }, desc: 'Offer goo to summon the Goo King.' },
    shadowAltar: { cat: 'special', name: 'Shadow Altar', w: 2, h: 2, kind: 'altar', boss: 'hollow', cost: { shadeShard: 10, obsidian: 10, shadowEssence: 10 }, desc: 'Offer shadow essence to summon The Hollow.' },
    // ranch
    feeder: { cat: 'farm', name: 'Feed Trough', w: 2, h: 1, kind: 'decor', cost: { wood: 12, wheat: 6 }, desc: 'Animals on this land make things twice as fast, and two more animals can live here.' },
    churn: { cat: 'farm', name: 'Butter Churn', w: 1, h: 1, kind: 'craft', cost: { wood: 15, ironBar: 2 }, desc: 'Turns milk into butter and cheese.', recipes: ['butter', 'cheese'] },
    loom: { cat: 'farm', name: 'Loom', w: 2, h: 2, kind: 'craft', cost: { wood: 20, ironBar: 3 }, desc: 'Spins wool into yarn and cloth.', recipes: ['yarn', 'woolCloth'] },
    kitchen: { cat: 'farm', name: 'Kitchen', w: 2, h: 2, kind: 'craft', cost: { brick: 12, ironBar: 4, clay: 10 }, desc: 'Cooks big meals that heal hearts.', recipes: ['omelette', 'cake', 'truffleStew'], light: [36, '#ffb347'], lit: 'active' },
    // magic
    cauldron: { cat: 'magic', name: 'Cauldron', w: 2, h: 2, kind: 'craft', cost: { ironBar: 8, coal: 10, glowcap: 5 }, desc: 'Brews potions. More recipes come from quests.', recipes: ['potHeal', 'potSwift', 'potStrength', 'potIron', 'potLuck', 'potGrowth'], light: [40, '#7bdc69'], lit: 'active' },
    scriptorium: { cat: 'magic', name: 'Scriptorium', w: 2, h: 2, kind: 'craft', cost: { wood: 30, brick: 10, cloth: 6 }, desc: 'Writes scrolls (used once) and binds books (used forever).', recipes: ['paper', 'ink', 'scForest', 'scRecall', 'scOre', 'scMonster', 'scHarvest', 'scClear', 'bkForest', 'bkRecall', 'bkOre', 'bkMonster', 'bkHarvest', 'bkClear'] },
    fuser: { cat: 'magic', name: 'Spirit Fuser', w: 2, h: 2, kind: 'fuser', cost: { amethyst: 6, goldBar: 8, crystal: 6 }, desc: 'Pours many spirit orbs into you at once, fuses five into a Greater Orb, and turns stardust into orbs.', recipes: ['orbFromDust', 'greaterOrb'], light: [44, '#9be7ff'] },
    heartAltar: { cat: 'magic', name: 'Altar of Hearts', w: 2, h: 2, kind: 'heartAltar', cost: { obsidian: 20, ember: 15, goldBar: 10, spiritOrb: 1 }, desc: 'Give up a heart for good to take one of two random gifts: shapes, potions, scrolls, gems and more. One also waits somewhere in the Volcano.', light: [48, '#ff4a6a'] },
    // weather
    lightningRod: { cat: 'weather', name: 'Lightning Rod', w: 1, h: 1, kind: 'decor', cost: { copperBar: 6, ironBar: 4 }, desc: 'During a thunderstorm, strikes within 6 tiles hit this instead and leave Storm Cells.' },
    hearth: { cat: 'weather', name: 'Hearth', w: 2, h: 1, kind: 'decor', cost: { brick: 15, coal: 10 }, desc: 'Keeps you warm within 5 tiles during a blizzard.', light: [56, '#ff9a48'], flicker: 1 },
    starDish: { cat: 'weather', name: 'Star Dish', w: 2, h: 2, kind: 'decor', cost: { silverBar: 6, glass: 8, crystal: 4 }, desc: 'Catches falling asteroids within 6 tiles and turns them into stardust.' },
    canopy: { cat: 'weather', name: 'Canopy', w: 2, h: 2, kind: 'decor', walk: 1, cost: { cloth: 10, wood: 12 }, desc: 'Shelters you within 3 tiles from acid rain, and collects Acid while it pours. You can walk under it.' },
    observatory: { cat: 'weather', name: 'Observatory', w: 2, h: 2, kind: 'decor', cost: { glass: 12, silverBar: 4, brick: 15 }, desc: 'Watches the sky: shows when the next natural disaster will hit.' },
    // round 12: home
    bed: { cat: 'home', name: 'Bed', w: 1, h: 2, kind: 'bed', cost: { wood: 12, cloth: 3, wool: 2 }, desc: 'Sleep through the night until morning. You wake up here after fainting.' },
    lighthouse: { cat: 'auto', name: 'Lighthouse', w: 1, h: 1, kind: 'beacon', cost: { stone: 30, brick: 12, glass: 4, ironBar: 2 }, light: [70, '#fff3b0'], desc: 'Mining, chopping, hunting, fighting and harvesting within 5 tiles drop 30% more (not crafting). Overlapping lighthouses multiply each other.' },
    powerplant: { cat: 'auto', name: 'Power Plant', w: 2, h: 2, kind: 'power', cost: { brick: 20, ironBar: 8, copperBar: 6, coal: 15 }, desc: 'Crafting stations within 4 tiles work 50% faster. Overlapping power plants stack.' },
    shop: { cat: 'home', name: 'Traveller Shop', w: 2, h: 2, kind: 'shop', cost: { wood: 30, brick: 15, glass: 4, cloth: 4 }, desc: 'A shop run by a traveller you have helped. Its stock is everyday goods that change every morning. (Travellers\' own shops, which open on new land, sell their speciality.)' },
    notice: { cat: 'trade', name: 'Notice Board', w: 2, h: 1, kind: 'notice', cost: { wood: 12, cloth: 1 }, desc: 'Shows when each traveller\'s next request starts, who might turn up next, and when the next shop opens.' },
    tent: { cat: 'home', name: 'Tent', w: 2, h: 2, kind: 'home', rate: 80, cap: 30, cost: { wood: 20, cloth: 4 }, desc: 'A home for a traveller whose requests you have finished. They gather things for you while they live here. Upgrade it to a House later.' },
    house: { cat: 'none', name: 'House', w: 2, h: 2, kind: 'home', rate: 40, cap: 90, hidden: 1, cost: { wood: 60, cloth: 4, brick: 20, glass: 6, ironBar: 4 }, up: { wood: 40, brick: 20, glass: 6, ironBar: 4 }, desc: 'A proper house. Its resident gathers twice as fast and stores more.' },
    crate: { cat: 'home', name: 'Storage Crate', w: 1, h: 1, kind: 'storage', slots: 6, cost: { wood: 16, ironBar: 1 }, desc: 'Holds 6 kinds of items, as many of each as you like. Tap it to put things in or take them out.' },
    vault: { cat: 'home', name: 'Vault', w: 2, h: 2, kind: 'storage', slots: 18, cost: { ironBar: 10, goldBar: 4, brick: 12 }, desc: 'A big safe that holds 18 kinds of items, as many of each as you like.' },
    fireflyJar: { cat: 'home', name: 'Firefly Lantern', w: 1, h: 1, kind: 'decor', cost: { jarFirefly: 1, ironBar: 1 }, desc: 'A firefly in a jar on a post. Glows all night.', light: [56, '#d2ff8c'] },
    butterflyJar: { cat: 'home', name: 'Butterfly Display', w: 1, h: 1, kind: 'decor', cost: { jarButterfly: 2, wood: 4 }, desc: 'Two butterflies in a glass case.' },
    terrarium: { cat: 'home', name: 'Bug Terrarium', w: 2, h: 1, kind: 'decor', cost: { jarBeetle: 2, jarWasp: 1, glass: 4, wood: 6 }, desc: 'Beetles and a wasp in a little glass world.' },
    // the far lands
    voidForge: { cat: 'far', name: 'Void Forge', w: 2, h: 2, kind: 'craft', cost: { obsidian: 20, voidShard: 6, voidBar: 2 }, desc: 'Presses void shards and null dust into Void Ingots.', recipes: ['voidIngot'], light: [44, '#b884ff'], lit: 'active' },
    junglehut: { cat: 'far', name: 'Jungle Hut', w: 2, h: 2, kind: 'craft', cost: { wood: 40, vine: 12 }, desc: 'Braids rope and cooks jungle stew.', recipes: ['rope', 'jungleStew'] },
    moonLab: { cat: 'far', name: 'Moon Lab', w: 2, h: 2, kind: 'craft', cost: { moonstone: 15, glass: 10, silverBar: 4 }, desc: 'Makes Star Alloy and Stargazer potions.', recipes: ['starAlloy', 'potStar'], light: [40, '#fff0a0'], lit: 'active' },
    candyKitchen: { cat: 'far', name: 'Candy Kitchen', w: 2, h: 2, kind: 'craft', cost: { candyCane: 10, sugar: 20, brick: 10 }, desc: 'Cotton candy, candy cake and Sugar Rush potions.', recipes: ['cottonCandy', 'candyCake', 'potSugar'] },
    waystone: { cat: 'far', name: 'Waystone', w: 1, h: 1, kind: 'waystone', cost: { stone: 30, moonstone: 4, voidShard: 2 }, desc: 'Tap one to travel to any other Waystone you have built.', light: [36, '#8fe6fb'] },
    tikiTorch: { cat: 'deco', name: 'Tiki Torch', w: 1, h: 1, kind: 'decor', cost: { wood: 4, vine: 2, coal: 1 }, desc: 'A jungle torch.', light: [64, '#ffb347'], flicker: 1 },
    starLamp: { cat: 'deco', name: 'Star Lamp', w: 1, h: 1, kind: 'decor', cost: { starShard: 1, silverBar: 1 }, desc: 'A lamp with a star inside.', light: [80, '#fff4b8'] },
    candyLamp: { cat: 'deco', name: 'Lollipop Lamp', w: 1, h: 1, kind: 'decor', cost: { lollipop: 3, sugar: 4 }, desc: 'A glowing lollipop.', light: [60, '#ff9ad0'] },
    voidObelisk: { cat: 'defense', name: 'Void Obelisk', w: 1, h: 1, kind: 'decor', cost: { voidIngot: 1, obsidian: 10 }, skill: 'warding', desc: 'A stronger Ward Stone: no enemies appear within 10 tiles.', light: [50, '#b884ff'] },
    // found in the world, not buildable
    riftPlate: { cat: 'none', name: 'Rift Plate', w: 1, h: 1, kind: 'plate', walk: 1, hidden: 1, cost: {}, desc: 'Step on it. It stays lit for a few seconds.' },
    totem: { cat: 'none', name: 'Idol Totem', w: 1, h: 1, kind: 'dial', hidden: 1, cost: {}, desc: 'Tap to turn it (and the ones beside it).' },
    planet: { cat: 'none', name: 'Planet Pillar', w: 1, h: 1, kind: 'dial', hidden: 1, cost: {}, desc: 'Tap to move its planet.' },
    gumball: { cat: 'none', name: 'Gumball Machine', w: 1, h: 1, kind: 'dial', hidden: 1, cost: {}, desc: 'Tap to change its colour.' },
    puzzleSign: { cat: 'none', name: 'Old Sign', w: 1, h: 1, kind: 'sign', hidden: 1, cost: {}, desc: 'Shows the pattern to match.' },
    witchHut: { cat: 'none', name: "Witch's Hut", w: 3, h: 2, kind: 'witch', hidden: 1, cost: {}, desc: 'A witch lives here.', light: [50, '#7bdc69'] },
    dungeon: { cat: 'none', name: 'Dungeon Gate', w: 2, h: 2, kind: 'dungeon', hidden: 1, cost: {}, desc: 'Stairs lead down into the dark.', light: [40, '#b884ff'] },
    statue: { cat: 'none', name: 'Frozen Statue', w: 1, h: 1, kind: 'statue', hidden: 1, cost: {}, desc: 'Tap to turn it. Make all four face the middle.' },
    bell: { cat: 'none', name: 'Singing Bell', w: 1, h: 1, kind: 'bell', hidden: 1, cost: {}, desc: 'Rings a note.' },
    tablet: { cat: 'none', name: 'Old Tablet', w: 1, h: 1, kind: 'tablet', hidden: 1, cost: {}, desc: 'Plays the tune to copy on the bells.' },
    rune: { cat: 'none', name: 'Rune Stone', w: 1, h: 1, kind: 'rune', hidden: 1, cost: {}, desc: 'Part of an old puzzle. Touching it flips it and its neighbours.' },
    brazier: { cat: 'none', name: 'Brazier', w: 1, h: 1, kind: 'brazier', hidden: 1, cost: {}, desc: 'Light it with 2 coal. Light all four at once.', light: [50, '#ff9a48'], lit: 'on' },
    chest: { cat: 'none', name: 'Treasure Chest', w: 1, h: 1, kind: 'chest', hidden: 1, cost: {}, desc: 'Open it!' },
    shrine: { cat: 'special', name: 'Ancient Shrine', w: 2, h: 2, kind: 'shrine', cost: { obsidian: 10, amethyst: 5, silverBar: 4 }, desc: 'Accepts great offerings in exchange for relics.', light: [60, '#b884ff'] },
  };

  const CROPS = {
    wheat: { name: 'Wheat', seed: 'seedWheat', out: 'wheat', n: [2, 3], t: 50, seedBack: .6 },
    cotton: { name: 'Cotton', seed: 'seedCotton', out: 'cotton', n: [2, 3], t: 60, seedBack: .5 },
    pumpkin: { name: 'Pumpkin', seed: 'seedPumpkin', out: 'pumpkin', n: [1, 2], t: 100, seedBack: .4 },
  };
  const SHOP = [{ id: 'seedWheat', price: 3 }, { id: 'seedCotton', price: 4 }, { id: 'seedPumpkin', price: 9 }];

  // Skill tree: 9x9 grid, one point per level. You only see skills you own or can learn next (touching one you own).
  // Skills do things treasures, shapes, potions and orbs can't. fx: effects summed by the engine.
  const S = (name, pos, icon, desc, fx = {}) => ({ name, pos, icon, desc, fx });
  const SKILLS = {
    origin: S('Spark', [4, 4], 'star', 'Where every island adventure begins.'),
    // up: making things
    industry: S('Industry', [4, 3], 'goldBar', 'Unlocks the Forge: mint bars into coins.'),
    toolsmith: S('Toolsmith', [4, 2], 'pick_iron', 'Unlocks the Anvil: pickaxes and swords.'),
    engineering: S('Engineering', [4, 1], 'rod', 'Unlocks Mining Rods that dig for you.'),
    sewing: S('Sewing', [3, 3], 'thread', 'Unlocks the Sewing Station: bags and wallets.'),
    kilnwork: S('Kilnwork', [3, 2], 'pottery', 'Crafting gives 50% more XP.', { craftXp: .5 }),
    quickhands: S('Quick Hands', [3, 1], 'hammer', 'Crafting has a 12% chance to make double.', { craftDbl: .12 }),
    prospector: S('Prospector', [5, 3], 'ironOre', 'Ore rocks have a 25% chance to drop an extra ore.', { oreBonus: .25 }),
    quarryman: S('Quarryman', [5, 2], 'stone', 'Rocks have a 30% chance to drop an extra stone.', { stoneBonus: .3 }),
    shapes: S('Shape Theory', [5, 1], 'shape_cube', 'Unlocks the Shape Lab.'),
    // left: land, farm and ranch
    lumberjack: S('Lumberjack', [3, 4], 'wood', 'Trees drop one extra wood.', { woodBonus: 1 }),
    bounty: S('Bounty', [2, 4], 'berries', 'Resources grow back 40% faster.', { respawn: .4 }),
    abundance: S('Abundance', [1, 4], 'tree_i', 'Each land holds 4 more resources.', { cap: 4 }),
    agriculture: S('Agriculture', [2, 3], 'wheat', 'Unlocks the Windmill and Sprinkler.'),
    seedsaver: S('Seed Saver', [1, 3], 'seedWheat', 'Planting has a 25% chance to not use up the seed.', { seedSave: .25 }),
    harvester: S('Harvester', [2, 2], 'pumpkin', '30% chance of an extra crop.', { cropYield: .3 }),
    fertile: S('Fertile Soil', [1, 2], 'seedPumpkin', 'Harvests drop an extra seed 35% of the time.', { seedBonus: .35 }),
    rancher: S('Rancher', [2, 1], 'egg', 'Animals give double 25% of the time.', { animalDbl: .25 }),
    tamer: S('Tamer', [1, 1], 'wool', 'Two more animals can live on each land.', { animalCap: 2 }),
    // right: coins and finds
    trade: S('Haggler', [5, 4], 'coin', 'The Market pays 20% more.', { sell: .2 }),
    merchant: S("Merchant's Eye", [6, 4], 'seedWheat', 'Market prices are 20% lower.', { shopDisc: .2 }),
    jackpot: S('Jackpot', [7, 4], 'coin', 'Breaking anything has a 3% chance to spill a pile of coins.', { jackpot: .03 }),
    collector: S('Collector', [6, 3], 'chest_i', 'Treasure chests hold 50% more.', { chest: .5 }),
    sense: S('Treasure Sense', [7, 3], 'map', 'Chests turn up on new lands twice as often.', { chestFind: 1 }),
    banker: S('Banker', [6, 2], 'scroll', 'Bounties pay 50% more.', { bounty: .5 }),
    architect: S('Architect', [7, 2], 'hammer', 'Buildings cost 15% less.', { buildDisc: .15 }),
    bookworm: S('Bookworm', [6, 1], 'bkForest', 'Books recharge twice as fast.', { bookCd: .5 }),
    brewer: S('Brewer', [7, 1], 'potHeal', 'Potions last 50% longer.', { potDur: .5 }),
    // down: survival and fighting
    hearty: S('Hearty Meals', [4, 5], 'bread', 'Food restores 30% more energy.', { foodBonus: .3 }),
    cook: S('Comfort Food', [4, 6], 'pumpkinSoup', 'Any food also heals half a heart.', { foodHeal: 1 }),
    secondchance: S('Second Chance', [4, 7], 'heart', 'Once a day, fainting is stopped and you keep one heart.', { revive: 1 }),
    toolcare: S('Tool Care', [3, 5], 'pick_gold', 'Swings have a 20% chance to cost no energy.', { freeSwing: .2 }),
    builder: S('Builder', [3, 6], 'plank', 'Bridges and landfill cost half.', { bridge: .5 }),
    bridgewright: S('Bridgewright', [3, 7], 'plank', 'Bridges and landfill cost another 25% less.', { bridge: .25 }),
    starseeker: S('Stargazer', [2, 5], 'stardust', 'Stardust drops are doubled half the time.', { dustBonus: .5 }),
    stormwalker: S('Storm Walker', [2, 6], 'a_storm', 'Natural disasters end 30% sooner.', { disShort: .3 }),
    affinity: S('Orb Affinity', [2, 7], 'spiritOrb', 'Enemies have a 2% chance to drop a Spirit Orb.', { orbDrop: .02 }),
    delver: S('Delver', [1, 5], 'dungeon_i', 'Dungeon chests hold an extra orb and 50% more coins.', { dgLoot: 1 }),
    sharpshooter: S('Sharpshooter', [1, 6], 'wand_spark', 'Wand bolts fly 40% faster and farther.', { wandSpeed: .4 }),
    scavenger: S('Scavenger', [1, 7], 'bones', 'Enemies drop extra loot 30% of the time.', { lootBonus: .3 }),
    critical: S('Critical Hit', [5, 5], 'sword_iron', '12% chance to hit twice as hard (mining too).', { crit: .12 }),
    thorns: S('Thorns', [5, 6], 'a_shield', 'Enemies that touch you take 3 damage.', { thorns: 3 }),
    guardian: S('Guardian', [5, 7], 'sentry_i', 'Unlocks the Sentry Lamp.'),
    dodge: S('Dodge', [6, 5], 'boot', '10% chance to dodge a hit.', { dodge: .1 }),
    lifesteal: S('Lifesteal', [6, 6], 'heart', 'Defeating an enemy heals half a heart 20% of the time.', { lifesteal: .2 }),
    warding: S('Warding', [6, 7], 'ward_i', 'Unlocks the Ward Stone.'),
    nighthunter: S('Night Hunter', [7, 5], 'moon', 'Weapons hit 50% harder at night.', { nightDmg: .5 }),
    tracker: S('Tracker', [7, 6], 'goo', 'Enemies show on the Lands map, and you see them coming from farther.', { tracker: 1 }),
    // the outer ring: far-land skills
    landRes: S('Pathfinder', [3, 0], 'map', 'New lands start with three more resources.', { landRes: 3 }),
    swiftTravel: S('Swift Travel', [4, 0], 'starShard', 'Waystones cost nothing to use.', { swiftTravel: 1 }),
    treasureMap: S('Treasure Map', [5, 0], 'chest_i', 'Treasure chests show on the Lands map.', { treasureMap: 1 }),
    biomeBonus: S('Far Forager', [0, 3], 'vine', 'Far-land resources drop one extra item 30% of the time.', { biomeBonus: .3 }),
    nightCrop: S('Harvest Moon', [0, 4], 'moon', 'Crops grow 40% faster at night.', { nightCrop: .4 }),
    sweet: S('Sweet Tooth', [0, 5], 'lollipop', 'Candy and fruit heal an extra half heart.', { sweet: 1 }),
    astro: S('Astronaut', [8, 3], 'moonstone', 'Move 20% faster on Space and Voidland lands.', { astro: .2 }),
    orbMine: S('Spirit Miner', [8, 4], 'spiritOrb', 'Breaking anything has a 0.5% chance to drop a Spirit Orb.', { orbMine: .005 }),
    voidResist: S('Void Ward', [8, 5], 'voidShard', 'Far-land enemies deal 30% less damage.', { voidResist: .3 }),
    wandMulti: S('Double Cast', [3, 8], 'wand_star', 'Wands have a 15% chance to cast twice.', { wandMulti: .15 }),
    sentryRate: S('Watchtower', [4, 8], 'sentry_i', 'Sentry Lamps fire 40% faster.', { sentryRate: .4 }),
    bossBane: S('Bane', [5, 8], 'sword_rift', 'Deal 50% more damage to bosses and dungeon guardians.', { bossBane: .5 }),
    quickdraw: S('Quick Draw', [7, 7], 'sword_gold', 'Sword swings recover 20% faster.', { swingFast: .2 }),
  };


  // Quests unlock wardrobe items. Each goal: [label, progress(G), target]. req = quest that must be claimed first.
  const owned = G => G.lands.filter(l => l.o).length, made = (G, ...ids) => ids.reduce((a, id) => a + (G.stats.made[id] || 0), 0);
  const QUESTS = [
    { id: 'swing', name: 'First Swings', goals: [['Mine resources', G => G.stats.mined, 50]], reward: ['hat', 'cap'] },
    { id: 'furnace', name: 'Fired Up', goals: [['Build a Furnace', G => G.stats.built.furnace || 0, 1], ['Smelt bars', G => made(G, 'ironBar', 'goldBar', 'copperBar', 'silverBar'), 10]], reward: ['hat', 'bandana'] },
    { id: 'bars', name: 'Bar None', req: 'furnace', goals: [['Smelt bars', G => made(G, 'ironBar', 'goldBar', 'copperBar', 'silverBar'), 60]], reward: ['hat', 'headphones'] },
    { id: 'lands3', name: 'Landlord', goals: [['Own lands', owned, 4]], reward: ['hat', 'tophat'] },
    { id: 'north', name: 'Cold Feet', goals: [['Own Frozen North lands', G => G.lands.filter(l => l.o && l.b === 'winter').length, 2]], reward: ['hat', 'beanie'] },
    { id: 'desert', name: 'Sun Seeker', goals: [['Own Desert lands', G => G.lands.filter(l => l.o && l.b === 'desert').length, 2]], reward: ['face', 'sunglasses'] },
    { id: 'flowers', name: 'Petal Picker', goals: [['Pick flowers', G => G.stats.minedType.flower || 0, 40]], reward: ['hat', 'flowercrown'] },
    { id: 'cloth', name: 'Cozy', goals: [['Weave cloth', G => made(G, 'cloth'), 15]], reward: ['face', 'scarf'] },
    { id: 'cook', name: 'Head Chef', goals: [['Cook meals', G => made(G, 'bread', 'pumpkinSoup', 'bakedBerries'), 40]], reward: ['hat', 'chef'] },
    { id: 'sell', name: 'Pom Pom', goals: [['Sell items at a Market', G => G.stats.sold, 300]], reward: ['hat', 'pom'] },
    { id: 'rain', name: 'Singing in the Rain', goals: [['Seconds out in the rain', G => Math.floor(G.stats.rainTime), 240]], reward: ['hat', 'rainhat'] },
    { id: 'shrooms', name: 'Forager', goals: [['Pick mushrooms', G => G.stats.minedType.mushroom || 0, 50]], reward: ['hat', 'catears'] },
    { id: 'bounties', name: 'Odd Jobs', goals: [['Finish Quest Board bounties', G => G.stats.bounties, 15]], reward: ['hat', 'propeller'] },
    { id: 'rich', name: 'Tycoon', goals: [['Coins earned in total', G => G.stats.earned, 5000]], reward: ['artifact', 'luckycoin'] },
    { id: 'obsidian', name: 'Volcanic', goals: [['Mine obsidian', G => G.stats.minedType.obsidian || 0, 40]], reward: ['hat', 'viking'] },
    { id: 'lvl5', name: 'Party Time', goals: [['Reach level', G => G.lvl, 8]], reward: ['hat', 'partyhat'] },
    { id: 'lvl12', name: 'Island Royalty', req: 'lvl5', goals: [['Reach level', G => G.lvl, 18], ['Own lands', owned, 15]], reward: ['hat', 'crown'] },
    { id: 'goo', name: 'Goo Buster', goals: [['Defeat goos', G => (G.stats.kills.goo || 0) + (G.stats.kills.magmaGoo || 0), 60]], reward: ['artifact', 'slimeguard'] },
    { id: 'bridges', name: 'Island Hopper', goals: [['Build bridges or landfill', G => (G.stats.built.bridge || 0) + (G.stats.built.landfill || 0), 30]], reward: ['face', 'bowtie'] },
    { id: 'chests', name: 'Treasure Hunter', goals: [['Open treasure chests', G => G.stats.chests, 8], ['Solve puzzles', G => G.stats.puzzles, 2]], reward: ['face', 'mustache'] },
    // round 6: shirts, backs and more
    { id: 'tee', name: 'Fresh Start', goals: [['Own lands', owned, 3], ['Craft items', G => G.stats.crafted, 15]], reward: ['shirt', 'tee'] },
    { id: 'hoodie', name: 'Night Owl', goals: [['Survive nights', G => G.stats.nights, 12]], reward: ['shirt', 'hoodie'] },
    { id: 'rancher', name: 'Rancher', goals: [['Collect eggs', G => G.stats.prod.egg || 0, 20], ['Collect milk', G => G.stats.prod.milk || 0, 15]], reward: ['shirt', 'overalls'] },
    { id: 'shepherd', name: 'Shepherd', goals: [['Shear wool', G => G.stats.prod.wool || 0, 30]], reward: ['shirt', 'sweater'] },
    { id: 'truffles', name: 'Truffle Hunter', goals: [['Dig up truffles', G => G.stats.prod.truffle || 0, 15]], reward: ['back', 'backpack'] },
    { id: 'alchemist', name: 'Alchemist', goals: [['Brew potions', G => G.stats.brewed, 15]], reward: ['shirt', 'labcoat'] },
    { id: 'scribe', name: 'Scribe', goals: [['Write scrolls', G => G.stats.scrolls, 12]], reward: ['hat', 'wizard'] },
    { id: 'delver', name: 'Dungeon Delver', goals: [['Clear dungeons', G => G.stats.dungeons, 2]], reward: ['shirt', 'armor'] },
    { id: 'champion', name: 'Champion', goals: [['Defeat The Goo King', G => G.stats.bosses.gooKing || 0, 1], ['Defeat The Hollow', G => G.stats.bosses.hollow || 0, 1]], reward: ['back', 'cape'] },
    { id: 'stormchaser', name: 'Storm Chaser', goals: [['Survive natural disasters', G => G.stats.disasters, 3]], reward: ['back', 'angelwings'] },
    { id: 'stargazer', name: 'Stargazer', goals: [['Collect stardust', G => G.stats.got.stardust || 0, 40]], reward: ['back', 'jetpack'] },
    { id: 'shadowbane', name: 'Shadow Bane', goals: [['Defeat shadow clones', G => G.stats.kills.shadow || 0, 80]], reward: ['back', 'batwings'] },
    { id: 'puzzler', name: 'Puzzle Master', goals: [['Solve puzzles', G => G.stats.puzzles, 4]], reward: ['back', 'banner'] },
    // round 14: humanoid enemies you can play as
    { id: 'dusty', name: 'Dust to Dust', goals: [['Defeat Dust Sticks', G => G.stats.kills.sandyStick || 0, 40]], reward: ['skin', 'dustStick'] },
    { id: 'aliens', name: 'Close Encounters', goals: [['Defeat aliens', G => G.stats.kills.alien || 0, 30], ['Own Space lands', G => G.lands.filter(l => l.o && l.b === 'space').length, 2]], reward: ['skin', 'alien'] },
    { id: 'shadowV', name: 'Shadow Verzee', goals: [['Defeat shadow clones', G => G.stats.kills.shadow || 0, 80], ['Survive nights', G => G.stats.nights, 20]], reward: ['skin', 'shadowVerzee'] },
    { id: 'shadowM', name: 'Shadow Mender', goals: [['Defeat shadow clones', G => G.stats.kills.shadow || 0, 120], ['Clear dungeons', G => G.stats.dungeons, 6]], reward: ['skin', 'shadowMender'] },
    { id: 'shadowS', name: 'Shadow Sticky', goals: [['Defeat The Hollow', G => G.stats.bosses.hollow || 0, 3], ['Defeat shadow clones', G => G.stats.kills.shadow || 0, 160]], reward: ['skin', 'shadowSticky'] },
    { id: 'bugs', name: 'Bug Collector', goals: [['Catch butterflies', G => G.stats.caught?.butterfly || 0, 8], ['Catch beetles', G => G.stats.caught?.beetle || 0, 8], ['Catch wasps', G => G.stats.caught?.wasp || 0, 5], ['Catch fireflies', G => G.stats.caught?.firefly || 0, 8]], reward: ['orb', 3] },
    { id: 'farvoid', name: 'Into the Void', goals: [['Own Voidland lands', G => G.lands.filter(l => l.o && l.b === 'void').length, 2], ['Defeat voidlings', G => G.stats.kills.voidling || 0, 30]], reward: ['hat', 'voidCrown'] },
    { id: 'farjungle', name: 'Jungle Fever', goals: [['Chop jungle trees', G => G.stats.minedType.jungleTree || 0, 60], ['Defeat snappers', G => G.stats.kills.snapper || 0, 20]], reward: ['shirt', 'jungleVest'] },
    { id: 'farspace', name: 'One Small Step', goals: [['Own Space lands', G => G.lands.filter(l => l.o && l.b === 'space').length, 2], ['Mine star crystals', G => G.stats.minedType.starCrystal || 0, 25]], reward: ['face', 'visor'] },
    { id: 'farcandy', name: 'Sweet Tooth', goals: [['Collect sugar', G => G.stats.got.sugar || 0, 120], ['Defeat gummy bears', G => G.stats.kills.gummy || 0, 40]], reward: ['back', 'lollipopPack'] },
    { id: 'wanderer', name: 'Wanderer', goals: [['Own a land in all four far biomes', G => ['void', 'jungle', 'space', 'candy'].filter(b => G.lands.some(l => l.o && l.b === b)).length, 4], ['Build Waystones', G => G.stats.built.waystone || 0, 3]], reward: ['hat', 'antenna'] },
    { id: 'shadowself', name: 'Shadow Self', req: 'vortex', goals: [['Defeat shadow clones', G => G.stats.kills.shadow || 0, 60], ['Clear dungeons', G => G.stats.dungeons, 3]], reward: ['skin', 'shadow'] },
    // the old Altar of Hearts secrets: learned by doing, not by giving up hearts
    { id: 'brewer', name: "Brewer's Apprentice", goals: [['Build a Cauldron', G => G.stats.built.cauldron || 0, 1], ['Brew potions', G => G.stats.brewed, 10]], reward: ['unlock', 'potions2'] },
    { id: 'witchcraft', name: 'Witchcraft', req: 'brewer', goals: [['Brew potions', G => G.stats.brewed, 30], ['Pick glowcaps', G => G.stats.got.glowcap || 0, 40]], reward: ['unlock', 'potions3'] },
    { id: 'summoner', name: 'Summoner', goals: [['Write scrolls', G => G.stats.scrolls, 8], ['Clear dungeons', G => G.stats.dungeons, 2]], reward: ['unlock', 'summon'] },
    { id: 'naturelore', name: 'Green Thumb', goals: [['Harvest crops', G => G.stats.harvested, 80], ['Write scrolls', G => G.stats.scrolls, 5]], reward: ['unlock', 'nature'] },
    { id: 'bookworm', name: 'Bookworm', req: 'summoner', goals: [['Write scrolls', G => G.stats.scrolls, 30], ['Weave cloth', G => G.stats.made.cloth || 0, 40]], reward: ['unlock', 'books'] },
    { id: 'geometry', name: 'Sacred Geometry', goals: [['Own shapes', G => ['cube', 'pyramid', 'sphere', 'star'].reduce((a, k) => a + (G.shapes[k] || 0), 0), 10], ['Own lands', owned, 15]], reward: ['unlock', 'shapes2'] },
    // the cast: the hardest unlocks, deep into the game
    { id: 'sticky', name: 'Old Friend', req: 'lands3', goals: [['Reach level', G => G.lvl, 12], ['Own lands', owned, 8], ['Craft items', G => G.stats.crafted, 150]], reward: ['skin', 'sticky'] },
    { id: 'vortex', name: 'Into the Dark', req: 'sticky', goals: [['Survive nights', G => G.stats.nights, 15], ['Defeat shadow clones', G => G.stats.kills.shadow || 0, 40], ['Defeat The Hollow', G => G.stats.bosses.hollow || 0, 1]], reward: ['skin', 'vortex'] },
    { id: 'mender', name: 'Mended', req: 'vortex', goals: [['Forge the Void Pickaxe', G => G.tool === 'void' ? 1 : 0, 1], ['Complete shrine offerings', G => G.shrine || 0, 3], ['Own lands', owned, 45]], reward: ['skin', 'mender'] },
  ];

  // Enemies. where: biome list; night: only spawns at night; nightAll: also anywhere at night once you own `after` lands
  const ENEMIES = {
    goo: { name: 'Goo', hp: 3, dmg: 1, armor: 0, speed: 20, xp: 4, hop: 1, spawn: .2, hitGap: 1.8, sprite: 'goo', where: ['gloom'], night: ['grass'], drops: [['goo', 1, 2]], coin: .3 },
    magmaGoo: { name: 'Magma Goo', hp: 9, dmg: 2, armor: 1, speed: 22, spawn: .6, hitGap: 1.8, xp: 9, hop: 1, sprite: 'magmaGoo', where: ['volcano'], drops: [['ember', 1, 1], ['goo', 1, 1]], coin: .5 },
    sandyStick: { name: 'Dust Stick', hp: 8, dmg: 1, armor: 0, speed: 42, xp: 7, look: 'dustStick', where: ['desert'], drops: [['sand', 1, 3], ['bones', 1, 1, .5]], coin: .4 },
    voidling: { name: 'Voidling', hp: 40, dmg: 3, armor: 3, speed: 30, xp: 34, sprite: 'voidling', blink: 1, where: ['void'], drops: [['voidEssence', 1, 1], ['nullDust', 1, 1, .4]], coin: .8 },
    snapper: { name: 'Snapper', hp: 36, dmg: 3, armor: 2, speed: 0, xp: 28, sprite: 'snapper', still: 1, shoot: { every: 2.2, speed: 90, dmg: 3, col: '#7bdc69' }, where: ['jungle'], drops: [['seedPod', 1, 1], ['vine', 1, 2]], coin: .6 },
    alien: { name: 'Alien', hp: 38, dmg: 3, armor: 3, speed: 26, xp: 30, look: 'alien', hat: 'antenna', keep: 70, shoot: { every: 2.6, speed: 110, dmg: 3, col: '#9eff8f' }, where: ['space'], drops: [['alienGoo', 1, 1], ['moonstone', 1, 1, .5]], coin: .8 },
    gummy: { name: 'Gummy Bear', hp: 32, dmg: 3, armor: 2, speed: 32, xp: 24, sprite: 'gummy', split: 1, where: ['candy'], drops: [['gummy', 1, 1], ['sugar', 1, 2]], coin: .6 },
    shadow: { name: 'Shadow Clone', hp: 14, dmg: 2, armor: 0, speed: 34, xp: 12, look: 'shadow', where: ['gloom'], nightAll: 4, drops: [['shadowEssence', 1, 1]], coin: .6 },
  };
  const BOSSES = {
    gooKing: { name: 'The Goo King', hp: 160, dmg: 2, armor: 1, speed: 30, xp: 450, offer: { goo: 30 }, reward: [['hat', 'gooCrown'], ['artifact', 'kingsJelly']], coins: 250 },
    hollow: { name: 'The Hollow', hp: 300, dmg: 3, armor: 2, speed: 24, xp: 900, offer: { shadowEssence: 25 }, reward: [['hat', 'hornedhood'], ['artifact', 'hollowEye']], coins: 500 },
  };

  // Townsfolk: arrive as you progress, each with a chain of requests and special rewards.
  // reward: [type, id] with type skin | hat | face | artifact
  const NPCS = {
    merchant: { intro: "Oh, a customer! Welcome, welcome. I buy, I sell, and I have a long list of things I need.", chat: ["Business is good on these islands.", "Coins don't grow on trees. Well, sometimes they do, out of rocks.", "If you see something shiny, I'm interested."], name: 'Merchant', look: ['merchant', 'tophat', null], when: G => G.lands.filter(l => l.o).length >= 2, arrive: 'A Merchant has set up on your island.',
      quests: [
        { need: { wood: 60, stone: 40 }, say: 'Building supplies are scarce out here. Bring me some and I will part with my old boots.', reward: ['artifact', 'boots'] },
        { need: { copperBar: 15, clay: 25 }, say: 'Copper and clay sell well on the mainland. Take this charm for your trouble.', reward: ['artifact', 'magnet'] },
        { need: { pottery: 10, silverBar: 10, goldBar: 10 }, say: 'One last big order. My old gauntlet is yours.', reward: ['artifact', 'glove'] },
      ] },
    fisher: { intro: "Ahoy! Lovely water round your islands. Mind if I stay a while?", chat: ["The fish are biting today. Or they would be, if there were fish.", "Nothing beats a quiet morning by the water.", "Rain's good for fishing. Bad for my hat."], name: 'Fisher', look: ['fisher', 'bucket', null], when: G => G.lands.filter(l => l.o).length >= 4, arrive: 'A Fisher has rowed up to your shore.',
      quests: [
        { need: { bread: 8, berries: 30 }, say: 'Long days on the water. Some bread and berries would go a long way.', reward: ['hat', 'bucket'] },
        { need: { pumpkinSoup: 10, mushroom: 20 }, say: 'Warm soup and mushrooms for the cold nights, and you can have this.', reward: ['artifact', 'heart'] },
      ] },
    hermit: { intro: "Hm. I came down from the snow for some quiet. You'll do.", chat: ["The cold keeps the mind sharp.", "I've seen many winters. This one's not bad.", "Don't tell anyone I'm friendly."], name: 'Hermit', look: ['hermit', 'wizard', null], when: G => G.lands.some(l => l.o && l.b === 'winter') && G.lands.filter(l => l.o).length >= 6, arrive: 'A Hermit has wandered down from the frozen north.',
      quests: [
        { need: { crystal: 15, silverBar: 8 }, say: 'Crystals hum when the moon is out. Fetch me some and take my lamp.', reward: ['artifact', 'lamp'] },
        { need: { amethyst: 12, obsidian: 15, pottery: 5 }, say: 'Purple stone, black glass and a few pots for my rituals. My spare hat is yours.', reward: ['hat', 'wizard'] },
      ] },
    tinkerer: { intro: "Ooh, are those spare parts? No? Well, I'll find some.", chat: ["I'm building something. I'm not sure what yet.", "Every gear has a purpose. Most of them.", "If it's broken, I can fix it. If it isn't, I can improve it."], name: 'Tinkerer', look: ['tinkerer', null, 'goggles'], when: G => G.lands.filter(l => l.o).length >= 9, arrive: 'A Tinkerer has arrived, looking for parts.',
      quests: [
        { need: { copperBar: 30, ironBar: 30, glass: 15 }, say: 'Gears, pipes, lenses! Bring me parts and I will give you my second-best goggles.', reward: ['face', 'goggles'] },
        { need: { voidBar: 6, obsidian: 20, silverBar: 10 }, say: 'Void metal bends space itself. Help me finish this compass.', reward: ['artifact', 'compass'] },
      ] },
    // travellers: Liam's characters. Finish both requests to play as them.
    neoVortex: { intro: "...You can see me? Most people only see the void.", chat: ["The Voidland hums at night.", "I like it quiet. And dark.", "Don't stare into the rift too long."], name: 'Neo-Vortex', look: ['neoVortex', null, null], traveller: 1, home: 'void', when: G => G.lands.some(l => l.o && l.b === 'void'), arrive: 'Neo-Vortex drifted in from the Voidland.',
      quests: [
        { need: { voidShard: 10, nullDust: 15 }, say: "The void hums louder out here. Bring me shards and dust and I'll lend you my cloak.", reward: ['shirt', 'riftCloak'] },
        { need: { voidEssence: 15, voidIngot: 2 }, say: "Essence and ingots, and you can walk the void as me for a while.", reward: ['skin', 'neoVortex'] },
      ] },
    mended: { intro: "I'm... mostly in one piece. Space is rough.", chat: ["Don't ask about the teeth.", "The stars are louder up here.", "I've been patched up more times than I can count."], name: 'Mended', look: ['mended', null, null], traveller: 1, home: 'space', when: G => G.lands.some(l => l.o && l.b === 'space'), arrive: 'Mended has touched down in Space.',
      quests: [
        { need: { moonstone: 20, moonberry: 12 }, say: "Moon rocks and moonberries, please. My spare helmet's yours.", reward: ['hat', 'spaceHelmet'] },
        { need: { starAlloy: 3, alienGoo: 10 }, say: "Star alloy and alien goo to fix my suit. Then you can be me.", reward: ['skin', 'mended'] },
      ] },
    kirb: { intro: "Hiii! Do you like candy? I LOVE candy.", chat: ["Want to see my hat? It's a very good hat.", "Everything here smells like sugar!", "I'm not short, the hat is just tall."], name: 'Kirb', look: ['kirb', null, null], traveller: 1, home: 'candy', when: G => G.lands.some(l => l.o && l.b === 'candy'), arrive: 'Kirb hopped into Candyland.',
      quests: [
        { need: { sugar: 40, chocolate: 12 }, say: "Sugar and chocolate! Lots! You can have my spare crown.", reward: ['hat', 'candyCrown'] },
        { need: { cottonCandy: 6, gummy: 12 }, say: "Cotton candy and gummies, and I'll lend you my look. Hat included.", reward: ['skin', 'kirb'] },
      ] },
    blub: { intro: "Blub! Sorry, I mean, hello! It's a bit cold for a bubble.", chat: ["Don't poke me.", "I float when I'm happy.", "Snow is just frozen bubbles, I think."], name: 'Blub', look: ['blub', null, null], traveller: 1, home: 'winter', when: G => G.lands.some(l => l.o && l.b === 'winter'), arrive: 'Blub bubbled up in the Frozen North.',
      quests: [
        { need: { frostShard: 8, wool: 10 }, say: "It's chilly even for a bubble. Frost shards and wool, please.", reward: ['orb', 2] },
        { need: { silverBar: 6, crystal: 8 }, say: "Silver and crystal to keep me shiny. Then you can float around as me.", reward: ['skin', 'blub'] },
      ] },
    sandyStick: { intro: "You. Yes, you. Got any sand?", chat: ["The desert is fine. It's fine.", "Sand gets everywhere. I like that.", "Don't look at me like that."], name: 'Sandy Stick', look: ['sandyStick', null, null], traveller: 1, home: 'desert', when: G => G.lands.some(l => l.o && l.b === 'desert'), arrive: 'Sandy Stick wandered out of the Desert.',
      quests: [
        { need: { sand: 40, cactusFruit: 10 }, say: "Sand. Cactus fruit. Don't ask.", reward: ['hat', 'explorerHat'] },
        { need: { goldBar: 6, glass: 10 }, say: "Gold and glass for my collection, and you can be me.", reward: ['skin', 'sandyStick'] },
      ] },
    apple: { intro: "Oh! Hi. I'm Apple. Please don't eat me.", chat: ["I'm not a snack.", "The orchards here look nice. Too nice.", "Keep the pie talk to a minimum, please."], name: 'Apple', look: ['apple', null, null], traveller: 1, when: G => G.lands.filter(l => l.o).length >= 3, arrive: 'Apple rolled in to visit.',
      quests: [
        { need: { berries: 20, wheat: 15 }, say: "Berries and wheat. I'm, uh, not eating them. They're for a friend.", reward: ['back', 'leafWings'] },
        { need: { pumpkin: 8, bread: 6 }, say: "Pumpkins and bread for a picnic, and you can be me.", reward: ['skin', 'apple'] },
      ] },
    evilSticky: { intro: "Heh. So this is your little kingdom.", chat: ["I'm not plotting anything. Probably.", "Every hero needs a rival.", "Nice islands. Be a shame if... never mind."], name: 'Evil Sticky', look: ['evilSticky', null, null], traveller: 1, when: G => G.lands.filter(l => l.o).length >= 4, arrive: 'Evil Sticky showed up. Keep an eye on him.',
      quests: [
        { need: { bones: 12, coal: 20 }, say: "Bones and coal. For reasons.", reward: ['back', 'voidWings'] },
        { need: { shadowEssence: 10, shadeShard: 8 }, say: "Shadow essence and shade shards, and I'll let you wear my face.", reward: ['skin', 'evilSticky'] },
      ] },
    clint: { intro: "Hey there! I'm Clint. Got any work that needs doing?", chat: ["Nothing like an honest day's work.", "I could build a whole town here.", "You've got a good eye for building."], name: 'Clint', look: ['clint', null, null], traveller: 1, when: G => G.lands.filter(l => l.o).length >= 5, arrive: 'Clint strolled into town.',
      quests: [
        { need: { ironBar: 8, wood: 40 }, say: "Iron and wood for a fixer-upper. Here, have my old suit.", reward: ['shirt', 'spaceSuit'] },
        { need: { brick: 20, goldBar: 4 }, say: "Bricks and gold to finish the job, and you can be me.", reward: ['skin', 'clint'] },
      ] },
    levity: { intro: "Hello! I flew all this way. My wings are tired!", chat: ["Flowers here are lovely.", "I like the breeze on high ground.", "Bzzz. Sorry, habit."], name: 'Levity', look: ['levity', null, null], traveller: 1, when: G => G.lands.filter(l => l.o).length >= 6, arrive: 'Levity fluttered over to your islands.',
      quests: [
        { need: { flower: 15, cotton: 10 }, say: "Flowers and cotton for my nest. You can have my spare wings.", reward: ['back', 'levityWings'] },
        { need: { glass: 8, egg: 6 }, say: "Glass and eggs, and you can fly around as me.", reward: ['skin', 'levity'] },
      ] },
    crt: { intro: "*bzzt* Signal found. Hello!", chat: ["Picture's a bit fuzzy today.", "Have you tried turning me off and on again?", "I get great reception out here."], name: 'CRT', look: ['crt', null, null], traveller: 1, when: G => G.lands.filter(l => l.o).length >= 7, arrive: 'CRT tuned in to your islands.',
      quests: [
        { need: { copperBar: 8, glass: 6 }, say: "Copper and glass to fix my picture.", reward: ['orb', 2] },
        { need: { silverBar: 4, stormCell: 3 }, say: "Silver and storm cells for a better signal, and you can be me.", reward: ['skin', 'crt'] },
      ] },
    bally: { intro: "Boing! Hi! I'm Bally!", chat: ["I roll everywhere. It's faster.", "Round is the best shape.", "Everything's better when it bounces."], name: 'Bally', look: ['bally', null, null], traveller: 1, when: G => G.lands.filter(l => l.o).length >= 8, arrive: 'Bally bounced in.',
      quests: [
        { need: { clay: 20, pottery: 4 }, say: "Clay and pottery for my collection.", reward: ['orb', 3] },
        { need: { milk: 6, cheese: 4 }, say: "Milk and cheese, and you can bounce around as me.", reward: ['skin', 'bally'] },
      ] },
    ravity: { intro: "Hmph. Don't get in my way.", chat: ["I'm not angry. This is my face.", "Lava's warm. I like warm.", "Keep busy. I'm busy."], name: 'Ravity', look: ['ravity', null, null], traveller: 1, when: G => G.lands.filter(l => l.o).length >= 10, arrive: 'Ravity stomped onto your islands.',
      quests: [
        { need: { obsidian: 10, ember: 8 }, say: "Obsidian and embers. Now.", reward: ['orb', 2] },
        { need: { voidBar: 3, amethyst: 6 }, say: "Void bars and amethyst, and I'll let you be me.", reward: ['skin', 'ravity'] },
      ] },
    sarah: { intro: "Oh. Hi.", chat: ["...", "It's nice here, I guess.", "I'm drawing. Don't look."], name: 'Sarah', look: ['sarah', null, null], traveller: 1, when: G => G.lands.filter(l => l.o).length >= 12, arrive: 'Sarah walked in.',
      quests: [
        { need: { cloth: 6, yarn: 6 }, say: "Cloth and yarn. Here's a shirt I won't wear.", reward: ['shirt', 'candyStripes'] },
        { need: { ink: 6, paper: 10 }, say: "Ink and paper for my sketches, and you can be me.", reward: ['skin', 'sarah'] },
      ] },
  };
  // the Ancient Shrine's offerings, in order
  // the Witch lives in a hut in the Gloom Marsh: three requests, and a little shop
  const WITCH = {
    look: ['witch', 'witchhat', null],
    quests: [
      { need: { goo: 30, glowcap: 15, bones: 20 }, say: 'Fresh goo and glowcaps, dearie. My cauldron is hungry. You may have my spare hat.', reward: ['hat', 'witchhat'] },
      { need: { shadowEssence: 15, egg: 10, mushroom: 20 }, say: 'Bring me shadow and eggs, and I will teach you my secret brews.', reward: ['unlock', 'potions3'] },
      { need: { stardust: 10, amethyst: 8, wool: 15 }, say: 'Starlight, gems and wool, for the finest robe in the marsh.', reward: ['shirt', 'robe'] },
    ],
    shop: [['potHeal', 45], ['scRecall', 60], ['potSwift', 70], ['spiritOrb', 600]],
  };
  const SHRINE = [
    { need: { amethyst: 8, crystal: 8, goldBar: 5 }, reward: ['face', 'goggles'] },
    { need: { voidBar: 4, obsidian: 20, silverBar: 10 }, reward: ['hat', 'chef'] },
    { need: { voidBar: 12, amethyst: 20, pottery: 10 }, reward: ['hat', 'halo'] },
  ];
  // items the Quest Board may ask for, with the number of lands you need before it can appear
  const BOUNTY = [['wood', 0, 20, 50], ['stone', 0, 20, 45], ['coal', 0, 8, 20], ['ironBar', 0, 5, 12], ['brick', 0, 6, 15], ['bread', 0, 3, 8], ['cloth', 0, 3, 6], ['goldBar', 2, 3, 8], ['clay', 2, 10, 25], ['copperBar', 3, 5, 12], ['mushroom', 4, 6, 15], ['silverBar', 5, 3, 8], ['pottery', 5, 2, 5], ['amethyst', 7, 2, 5], ['obsidian', 9, 4, 10], ['voidBar', 12, 1, 3], ['bones', 2, 6, 15], ['goo', 2, 8, 20], ['ember', 4, 3, 8], ['shadeShard', 6, 2, 5], ['shadowEssence', 6, 2, 6]];

  // Soundtrack (Liam's own tracks). moods: title, day, night, winter, storm. Swap or add files in /music.
  const MUSIC = [
    { id: 'greetings', name: 'Greetings', moods: ['title'] },
    { id: 'waking-in-the-field', name: 'Waking in the Field', moods: ['day'] },
    { id: 'endless-stroll', name: 'Endless Stroll', moods: ['day'] },
    { id: 'breezy', name: 'Breezy', moods: ['day'] },
    { id: 'blissful', name: 'Blissful', moods: ['day'] },
    { id: 'simplistic', name: 'Simplistic', moods: ['day'] },
    { id: 'stickin-together', name: "Stickin' Together", moods: ['day'] },
    { id: 'familiar-face', name: 'Familiar Face', moods: ['day'] },
    { id: 'freezing-cold', name: 'Freezing Cold', moods: ['night', 'winter'] },
    { id: 'fragile', name: 'Fragile', moods: ['night'] },
    { id: 'sanctuary', name: 'Sanctuary', moods: ['night'] },
    { id: 'fight-or-flight', name: 'Fight or Flight', moods: ['storm'] },
    { id: 'run-before-its-too-late', name: "Run Before It's Too Late", moods: ['storm'] },
  ];
  // seconds of quiet between tracks for each "music frequency" setting
  const MUSIC_FREQ = [['always', 'Back to back', 2], ['often', 'Often', 25], ['sometimes', 'Sometimes', 70], ['rarely', 'Rarely', 160]];

  const landPrice = n => Math.round((25 + 32 * n + 7 * n * n) / 5) * 5;
  const xpToNext = lvl => Math.round(30 * Math.pow(1.16, lvl - 1) + 20 * lvl);
  const DAY_LEN = 420; // seconds for a full day/night

  return { ITEMS, RES, BIOMES, GW, GH, START, biomeAt, RECIPES, TOOLS, CATS, STRUCTS, CROPS, SHOP, SKILLS, QUESTS, ARTIFACTS, SHAPES, FAR: ['void', 'jungle', 'space', 'candy'], WALLETS, BAGS, SWORDS, SHIELDS, ENEMIES, BOSSES, NPCS, SHRINE, BOUNTY, ORBS, UNLOCKS, WANDS, DUNGEONS, DISASTERS, ANIMALS, WITCH, MUSIC, MUSIC_FREQ, landPrice, xpToNext, DAY_LEN };
})();
