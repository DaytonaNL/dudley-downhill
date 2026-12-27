// All tunable game data lives here: worlds, objects, upgrades and skins.

// tough: impact needed to break it (see rockPower in economy.js). Infinity = always deflects.
// r: collision radius, h: height, value: base coins.
export const OBJECTS = {
  sign:    { tough: 0.3, r: 0.7, h: 2.2, value: 1, mat: 'wood', colors: [0xf2c063, 0xa8703c] },
  hay:     { tough: 0.45, r: 1.0, h: 1.6, value: 2, mat: 'soft', colors: [0xf5d35c, 0xe0b53c] },
  crate:   { tough: 0.6, r: 1.0, h: 1.7, value: 2, mat: 'wood', colors: [0xd9924e, 0xf0b673] },
  fence:   { tough: 0.7, r: 1.5, h: 1.5, value: 2, mat: 'wood', colors: [0xfff3dc, 0xe6cfa6] },
  sapling: { tough: 1.15, r: 0.9, h: 3.6, value: 4, mat: 'leaf', colors: [0x58b947, 0x8a5a35] },
  cairn:   { tough: 2.1, r: 1.3, h: 2.4, value: 8, mat: 'stone', colors: [0xb9b2c4, 0x938ca3] },
  shed:    { tough: 3.6, r: 2.3, h: 4, value: 20, mat: 'wood', colors: [0xe2574c, 0xfff3dc] },
  pot:     { tough: 1.3, r: 0.9, h: 1.7, value: 2, mat: 'stone', colors: [0xe07a3f, 0x5fc7c0] },
  cactus:  { tough: 2.2, r: 0.9, h: 3.4, value: 4, mat: 'leaf', colors: [0x3fa66a, 0xff7fa5] },
  hoodoo:  { tough: 4.8, r: 1.5, h: 4.4, value: 8, mat: 'stone', colors: [0xf0a35e, 0xc9603a] },
  wagon:   { tough: 7, r: 2.0, h: 3, value: 16, mat: 'wood', colors: [0xb87440, 0xfff3dc] },
  tower:   { tough: 10, r: 2.1, h: 7, value: 26, mat: 'wood', colors: [0x9a5f38, 0x5fb4d6] },
  sled:    { tough: 3, r: 1.1, h: 1.3, value: 2, mat: 'wood', colors: [0xd94a4a, 0xf0b673] },
  snowman: { tough: 4.2, r: 1.0, h: 2.9, value: 4, mat: 'soft', colors: [0xffffff, 0xff8b3d] },
  pine:    { tough: 7, r: 1.1, h: 4.6, value: 6, mat: 'leaf', colors: [0x2f8f83, 0xffffff] },
  ice:     { tough: 12, r: 1.5, h: 3, value: 11, mat: 'glass', colors: [0x9be8ff, 0xe4fbff] },
  cabin:   { tough: 19, r: 2.7, h: 4.6, value: 30, mat: 'wood', colors: [0x9a5f38, 0xffffff] },
  // People: they walk across the path, tumble when bumped, then pop back up and wave
  hiker:   { tough: 0.2, r: 0.8, h: 2.3, value: 5, mat: 'person', person: true, colors: [0x2f9d8f, 0xffc94f] },
  tourist: { tough: 0.2, r: 0.8, h: 2.3, value: 5, mat: 'person', person: true, colors: [0x3f7fe0, 0xfff3dc] },
  skier:   { tough: 0.2, r: 0.8, h: 2.3, value: 5, mat: 'person', person: true, colors: [0xe2574c, 0xffd23f] },
  tycoon:  { tough: 0.2, r: 1.0, h: 3.5, value: 40, mat: 'person', person: true, colors: [0x1f45e0, 0x1c2a63] },
  bumper:  { tough: Infinity, r: 1.7, h: 2.8, value: 0, mat: 'hard', colors: [0x4a4560, 0xffd23f] },
  // Goals and progress codes refer to objects by position in this list, so only add new ones at the end.
  beehive:   { tough: 0.4, r: 0.8, h: 1.9, value: 2, mat: 'soft', colors: [0xf5b93c, 0x8a5a35] },
  barrel:    { tough: 0.8, r: 0.9, h: 1.7, value: 2, mat: 'wood', colors: [0xb06a3a, 0x5d5670] },
  scarecrow: { tough: 1.3, r: 0.9, h: 3, value: 4, mat: 'soft', colors: [0x4c7fd0, 0xf5d35c] },
  windmill:  { tough: 3.2, r: 1.9, h: 6.5, value: 18, mat: 'wood', colors: [0xfff3dc, 0xe2574c] },
  minecart:  { tough: 3.2, r: 1.4, h: 2.2, value: 6, mat: 'stone', colors: [0x6d6580, 0xffc928] },
  saloon:    { tough: 8.5, r: 2.7, h: 5, value: 22, mat: 'wood', colors: [0xc98a4e, 0x7f3f2c] },
  skirack:   { tough: 3.4, r: 1.2, h: 2.2, value: 3, mat: 'wood', colors: [0xff7a2f, 0x19c7c1] },
  igloo:     { tough: 15, r: 2.4, h: 2.7, value: 22, mat: 'glass', colors: [0xf2faff, 0xb5dcf5] },
  mailbox:   { tough: 8, r: 0.8, h: 2, value: 2, mat: 'stone', colors: [0xf2622e, 0xfff3dc] },
  bike:      { tough: 9, r: 1.2, h: 1.9, value: 3, mat: 'stone', colors: [0x2f7fd8, 0x33265c] },
  flowercart:{ tough: 10, r: 1.4, h: 2, value: 3, mat: 'wood', colors: [0x4fae4a, 0xff6fa0] },
  lamppost:  { tough: 22, r: 0.7, h: 5, value: 5, mat: 'glass', colors: [0x2f4a48, 0xffe08a] },
  stall:     { tough: 27, r: 2, h: 3.4, value: 8, mat: 'wood', colors: [0xe2574c, 0xffffff] },
  column:    { tough: 31, r: 1.1, h: 4, value: 8, mat: 'stone', colors: [0x3f8f6a, 0xffd23f] },
  van:       { tough: 46, r: 2, h: 3, value: 14, mat: 'stone', colors: [0xffffff, 0x3f7fe0] },
  kiosk:     { tough: 56, r: 2, h: 4.4, value: 19, mat: 'glass', colors: [0x2f9d8f, 0xffe6a6] },
  tram:      { tough: 68, r: 2.6, h: 4, value: 30, mat: 'glass', colors: [0xffc928, 0x33265c] },
  cone:      { tough: 18, r: 0.8, h: 1.7, value: 2, mat: 'soft', colors: [0xff7a2f, 0xffffff] },
  bin:       { tough: 20, r: 0.8, h: 1.8, value: 2, mat: 'stone', colors: [0x3fd08a, 0x274060] },
  scooter:   { tough: 24, r: 1.1, h: 2, value: 3, mat: 'stone', colors: [0xff4fa0, 0x2a1f4d] },
  vending:   { tough: 58, r: 1.1, h: 3, value: 6, mat: 'glass', colors: [0xe8355a, 0x9be8ff] },
  neonsign:  { tough: 68, r: 1.3, h: 4.2, value: 9, mat: 'glass', colors: [0x2a1f4d, 0x3df5e6] },
  taxi:      { tough: 110, r: 2, h: 2.4, value: 14, mat: 'stone', colors: [0xffc928, 0x2a1f4d] },
  foodtruck: { tough: 132, r: 2.4, h: 3.9, value: 20, mat: 'glass', colors: [0x3fc9d8, 0xff4f7b] },
  billboard: { tough: 158, r: 2.4, h: 5.6, value: 30, mat: 'wood', colors: [0x3b2f63, 0xffe04f] },
  lollipop:  { tough: 38, r: 0.9, h: 3.4, value: 2, mat: 'glass', colors: [0xff5c9a, 0xffffff] },
  gumdrop:   { tough: 42, r: 1, h: 1.7, value: 2, mat: 'soft', colors: [0x8fdc5a, 0xffffff] },
  candycane: { tough: 49, r: 0.8, h: 3.2, value: 3, mat: 'glass', colors: [0xffffff, 0xe8355a] },
  cupcake:   { tough: 104, r: 1.3, h: 2.7, value: 6, mat: 'soft', colors: [0x7fd6e8, 0xff9cc8] },
  donut:     { tough: 121, r: 1.4, h: 2.9, value: 8, mat: 'soft', colors: [0xe0a860, 0xff6fb0] },
  gumball:   { tough: 132, r: 1.2, h: 3.6, value: 9, mat: 'glass', colors: [0xe8355a, 0xd8f3ff] },
  cake:      { tough: 225, r: 2.2, h: 3.9, value: 16, mat: 'soft', colors: [0xfff3dc, 0xff6fa0] },
  gingerhouse: { tough: 268, r: 2.5, h: 4.4, value: 22, mat: 'wood', colors: [0xb8733c, 0xffffff] },
  icecream:  { tough: 310, r: 1.9, h: 5.6, value: 30, mat: 'soft', colors: [0xe0a860, 0xffb8d8] },
  brazier:   { tough: 72, r: 0.9, h: 2.2, value: 2, mat: 'stone', colors: [0x57485e, 0xff8a1f] },
  totem:     { tough: 84, r: 0.9, h: 3.4, value: 3, mat: 'wood', colors: [0xb0623a, 0x3fc9a8] },
  obsidian:  { tough: 94, r: 1.2, h: 2.4, value: 3, mat: 'glass', colors: [0x3a2f55, 0x7a68b0] },
  crystal:   { tough: 198, r: 1.3, h: 3.4, value: 7, mat: 'glass', colors: [0xff4f7b, 0xffb03f] },
  idol:      { tough: 227, r: 1.3, h: 3.6, value: 9, mat: 'stone', colors: [0x9a8f9f, 0x5f5670] },
  dragonegg: { tough: 241, r: 1.4, h: 3, value: 10, mat: 'stone', colors: [0x3fc9a8, 0xffd23f] },
  golem:     { tough: 439, r: 2, h: 5, value: 17, mat: 'stone', colors: [0x6a5b70, 0xff7a1f] },
  gateway:   { tough: 511, r: 2.5, h: 5, value: 23, mat: 'stone', colors: [0xb98f6a, 0xe2574c] },
  temple:    { tough: 598, r: 2.8, h: 5.4, value: 32, mat: 'stone', colors: [0xd8b080, 0x8a4a3a] },
  shopper:   { tough: 0.2, r: 0.8, h: 2.3, value: 5, mat: 'person', person: true, colors: [0x8a5fd0, 0xffd23f] },
  raver:     { tough: 0.2, r: 0.8, h: 2.3, value: 5, mat: 'person', person: true, colors: [0x2a1f4d, 0x3df5e6] },
  baker:     { tough: 0.2, r: 0.8, h: 2.3, value: 5, mat: 'person', person: true, colors: [0xffffff, 0xff6fa0] },
  explorer:  { tough: 0.2, r: 0.8, h: 2.3, value: 5, mat: 'person', person: true, colors: [0xc9a05a, 0x6b4a2f] },
  // Slides from side to side; like the bumper, only Kimia power can break it
  slider:    { tough: Infinity, r: 1.7, h: 2.4, value: 0, mat: 'hard', colors: [0xe2384f, 0xffffff] },
};

export const WORLDS = [
  {
    id: 'clover', name: 'Clover Hill', length: 1200, seed: 11, coinMul: 1, drag: 1,
    slope: 0.08, wave: 0.033, curve: 13, finishBonus: 250,
    person: 'hiker', easy: ['crate', 'hay', 'fence', 'sign', 'beehive', 'barrel'], mid: ['sapling', 'scarecrow', 'crate', 'cairn'], big: ['cairn', 'shed', 'windmill'],
    sky: [0x4fb6f2, 0xd8f3ff], fog: 0xcdeeff, ground: 0x7ccb4b, ground2: 0x6abb41, path: 0xe9cf8d, path2: 0xdfc079,
    hill: [0x8fd3a0, 0x79c3b0], sun: 0xfff2d0, decor: ['roundtree', 'bush', 'flower'], patch: 0x8a5e3b,
    landmarks: ['kimia', 'bridge', 'cow', 'stadium', 'tower', 'horse', 'glass', 'mona', 'flats', 'theatre', 'skyline'],
  },
  {
    id: 'copper', name: 'Copper Canyon', length: 1800, seed: 29, coinMul: 2.4, drag: 1.12,
    slope: 0.08, wave: 0.04, curve: 18, finishBonus: 1500,
    person: 'tourist', easy: ['pot', 'crate', 'barrel', 'fence'], mid: ['cactus', 'pot', 'minecart', 'hoodoo'], big: ['hoodoo', 'wagon', 'saloon', 'tower'],
    sky: [0x7ccfe6, 0xffe3bd], fog: 0xffdcb4, ground: 0xe08a4c, ground2: 0xd27a40, path: 0xf9d49a, path2: 0xf0c384,
    hill: [0xe09a6d, 0xcb7f6a], sun: 0xffe2b8, decor: ['mesa', 'scrub', 'pebble'], patch: 0xb0552f,
    landmarks: ['kimia', 'stadium', 'horse', 'bridge', 'mona', 'glass', 'tower', 'theatre', 'cow', 'skyline', 'flats'],
  },
  {
    id: 'frost', name: 'Frostbite Pass', length: 2400, seed: 47, coinMul: 5.5, drag: 1.2,
    slope: 0.08, wave: 0.046, curve: 22, finishBonus: 8000,
    person: 'skier', easy: ['sled', 'skirack', 'fence', 'snowman'], mid: ['snowman', 'pine', 'sled'], big: ['ice', 'pine', 'igloo', 'cabin'],
    sky: [0x5a8fe0, 0xe6f1ff], fog: 0xdbe9ff, ground: 0xf3f8ff, ground2: 0xdfeafa, path: 0xb5d3f2, path2: 0xa6c8ec,
    hill: [0xb4c9ec, 0x9db3e0], sun: 0xfff6ea, decor: ['snowtree', 'snowbush', 'pebble'], patch: 0x93a9c6,
    landmarks: ['kimia', 'glass', 'mona', 'bridge', 'flats', 'horse', 'stadium', 'tower', 'cow', 'skyline', 'theatre'], weather: { color: 0xffffff, size: 0.24, fall: 5 },
  },
  // hard: 0..1, more bumpers and tighter gates. extra: patterns that only show up on the later slopes.
  {
    id: 'town', name: 'Tower Town', length: 2800, seed: 63, coinMul: 20, drag: 1.22, hard: 0.3, extra: ['sliders'],
    slope: 0.08, wave: 0.046, curve: 24, finishBonus: 30000,
    person: 'shopper', easy: ['mailbox', 'bike', 'flowercart'], mid: ['lamppost', 'stall', 'column'], big: ['van', 'kiosk', 'tram'],
    sky: [0x6aa8e8, 0xffe9c9], fog: 0xffdfc0, ground: 0x8fbf5a, ground2: 0x81b04e, path: 0xd9a48c, path2: 0xcc937b,
    hill: [0xa9b98a, 0x9aa6b0], sun: 0xffe6c0, decor: ['house', 'planter', 'bush'], patch: 0x7a6a5c,
    landmarks: ['kimia', 'tower', 'bridge', 'flats', 'cow', 'stadium', 'theatre', 'horse', 'glass', 'mona', 'skyline'],
  },
  {
    id: 'neon', name: 'Neon Heights', length: 3200, seed: 82, coinMul: 48, drag: 1.2, hard: 0.55, extra: ['sliders', 'chicane'],
    slope: 0.08, wave: 0.048, curve: 26, finishBonus: 100000,
    person: 'raver', easy: ['cone', 'bin', 'scooter'], mid: ['vending', 'neonsign', 'cone'], big: ['taxi', 'foodtruck', 'billboard'],
    sky: [0x1c1a52, 0xc9b8ff], fog: 0x7a57b8, ground: 0x4b3f8a, ground2: 0x43387d, path: 0x8f86c9, path2: 0x8278bd,
    hill: [0x4a3a94, 0x5d459f], sun: 0xe6d8ff, decor: ['block', 'glowpost', 'planter'], patch: 0x2f2a55, night: true,
    landmarks: ['kimia', 'skyline', 'glass', 'mona', 'stadium', 'bridge', 'flats', 'tower', 'theatre', 'horse', 'cow'],
  },
  {
    id: 'candy', name: 'Candy Cliffs', length: 3500, seed: 95, coinMul: 105, drag: 1.14, hard: 0.65, extra: ['sliders', 'chicane', 'sliders'],
    slope: 0.08, wave: 0.05, curve: 28, finishBonus: 350000,
    person: 'baker', easy: ['lollipop', 'gumdrop', 'candycane'], mid: ['cupcake', 'donut', 'gumball'], big: ['cake', 'gingerhouse', 'icecream'],
    sky: [0x7fc8ff, 0xffe3f2], fog: 0xffd3ea, ground: 0xa8e6c4, ground2: 0x98dcb6, path: 0xffeef6, path2: 0xffdcec,
    hill: [0xffb8d8, 0xd3b8f5], sun: 0xfff2ea, decor: ['candytree', 'gumbush', 'sprinkles'], patch: 0x8a4f35,
    landmarks: ['kimia', 'mona', 'stadium', 'cow', 'bridge', 'theatre', 'horse', 'glass', 'tower', 'flats', 'skyline'], weather: { color: 0xff9cc8, size: 0.16, fall: 3 },
  },
  {
    id: 'ember', name: 'Ember Peak', length: 3800, seed: 118, coinMul: 220, drag: 1.17, hard: 0.9, extra: ['sliders', 'chicane', 'sliders', 'chicane'],
    slope: 0.08, wave: 0.052, curve: 30, finishBonus: 1500000,
    person: 'explorer', easy: ['brazier', 'totem', 'obsidian'], mid: ['crystal', 'idol', 'dragonegg'], big: ['golem', 'gateway', 'temple'],
    sky: [0x5a2a4a, 0xffc9a0], fog: 0xe08a62, ground: 0x6f5260, ground2: 0x644855, path: 0xc9a08f, path2: 0xbc9180,
    hill: [0x7a4458, 0x8f5560], sun: 0xffd0a0, decor: ['deadtree', 'lavarock', 'pebble'], patch: 0xff6a1f, lava: true,
    landmarks: ['kimia', 'horse', 'bridge', 'tower', 'stadium', 'mona', 'skyline', 'cow', 'glass', 'theatre', 'flats'], weather: { color: 0xffb03f, size: 0.2, fall: -4 },
  },
];

// Picture scenery (src/scenery). It stands beside the path and can never be hit or smashed.
// h: height in metres, ratio: width / height of the picture.
export const LANDMARKS = {
  kimia: { h: 9, ratio: 2.424 }, cow: { h: 14, ratio: 0.813 }, horse: { h: 14, ratio: 0.943 }, mona: { h: 18, ratio: 0.689 },
  tower: { h: 46, ratio: 0.401 }, theatre: { h: 19, ratio: 2.192 }, flats: { h: 23, ratio: 2.099 }, skyline: { h: 34, ratio: 1.994 },
  glass: { h: 19, ratio: 3.103 }, bridge: { h: 30, ratio: 0.855 }, stadium: { h: 28, ratio: 2.169 },
};

export const MAX_LEVEL = 60;

export const UPGRADES = {
  launcher: { name: 'Launcher', base: 14, growth: 1.3 },
  rock:     { name: 'Rock', base: 18, growth: 1.31 },
  earnings: { name: 'Earnings', base: 16, growth: 1.34 },
};

// Cosmetic only.
export const SKINS = [
  { id: 'granite', name: 'Granite', price: 0 },
  { id: 'mossy', name: 'Mossy', price: 150 },
  { id: 'bubblegum', name: 'Bubblegum', price: 250 },
  { id: 'melon', name: 'Melon', price: 400 },
  { id: 'cookie', name: 'Cookie', price: 900 },
  { id: 'lava', name: 'Lava', price: 2500 },
  { id: 'glacier', name: 'Glacier', price: 6000 },
  { id: 'galaxy', name: 'Galaxy', price: 20000 },
  { id: 'gold', name: 'Gold', price: 60000 },
];
