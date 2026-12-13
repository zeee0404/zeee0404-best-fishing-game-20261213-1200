// species.js — the living catalogue of Glowfin Hollow: fish, spots, bait, gear.
// Pure data plus tiny lookup helpers. No DOM, no canvas: the engine, the
// renderer and the screenshot tool all read the same tables.

export const SPOTS = [
  {
    id: 'dock', name: 'Willow Dock', short: 'Dock',
    blurb: 'Shaded planks, easy fish, lantern light at dusk.',
    depth: 'shallow', hue: '#2e7d6b',
  },
  {
    id: 'reeds', name: 'Reed Shallows', short: 'Reeds',
    blurb: 'Warm grass water. Ambush fish hide between stems.',
    depth: 'shallow', hue: '#5d9c46',
  },
  {
    id: 'channel', name: 'Deep Channel', short: 'Channel',
    blurb: 'Cold dark water under the current. Heavy fish.',
    depth: 'deep', hue: '#2456a6',
  },
  {
    id: 'rocks', name: 'Lantern Rocks', short: 'Rocks',
    blurb: 'Stone shelves where rare fish rise after dark.',
    depth: 'deep', hue: '#7a4fa3',
  },
];

// shape: round | long | eel | flat | spiky | sturgeon
// pattern: stripes | spots | glow | scales | plain | bands
// times: which day phases the species feeds in (dawn/morning/noon/golden/dusk/night)
// zone: cast distance it prefers — near | mid | far (any = everywhere)
export const SPECIES = [
  {
    id: 'ember-perch', name: 'Ember Perch', shape: 'round', pattern: 'stripes',
    body: '#e8842c', belly: '#ffd9a0', fin: '#b34a12', accent: '#7a2d08',
    minKg: 0.3, maxKg: 1.6, coinsPerKg: 14, fight: 0.35, rarity: 1,
    spots: ['dock', 'reeds'], times: ['dawn', 'morning', 'noon', 'golden'], zone: 'near',
    note: 'Bold at first light, nibbles twice before it commits.',
  },
  {
    id: 'pebble-trout', name: 'Pebble Trout', shape: 'long', pattern: 'spots',
    body: '#8a9a7b', belly: '#e8ecd8', fin: '#5c6e4e', accent: '#3d4a33',
    minKg: 0.4, maxKg: 2.4, coinsPerKg: 20, fight: 0.5, rarity: 1,
    spots: ['dock', 'channel'], times: ['morning', 'noon'], zone: 'mid',
    note: 'Speckled like river stones. Runs sideways, not away.',
  },
  {
    id: 'reed-pike', name: 'Reed Pike', shape: 'long', pattern: 'bands',
    body: '#4e7d3a', belly: '#cfe3a8', fin: '#2f5222', accent: '#1e3a15',
    minKg: 0.8, maxKg: 4.5, coinsPerKg: 24, fight: 0.75, rarity: 2,
    spots: ['reeds'], times: ['dawn', 'morning', 'golden', 'dusk'], zone: 'mid',
    note: 'A green arrow in the grass. One violent surge, then tires.',
  },
  {
    id: 'sunscale-bream', name: 'Sunscale Bream', shape: 'flat', pattern: 'scales',
    body: '#e8b93a', belly: '#fff0b8', fin: '#c78d16', accent: '#8a5f08',
    minKg: 0.5, maxKg: 2.8, coinsPerKg: 26, fight: 0.45, rarity: 2,
    spots: ['dock', 'reeds'], times: ['noon', 'golden'], zone: 'near',
    note: 'Turns broadside to the sun and flashes like a coin.',
  },
  {
    id: 'velvet-catfish', name: 'Velvet Catfish', shape: 'round', pattern: 'plain',
    body: '#4a4458', belly: '#9a92ad', fin: '#332e42', accent: '#d8cfe8',
    minKg: 1.2, maxKg: 6.5, coinsPerKg: 30, fight: 0.85, rarity: 2,
    spots: ['channel', 'rocks'], times: ['golden', 'dusk', 'night'], zone: 'far',
    note: 'Whiskers first. Pulls down and simply refuses.',
  },
  {
    id: 'mist-salmon', name: 'Mist Salmon', shape: 'long', pattern: 'scales',
    body: '#b8c8d8', belly: '#f2f6fa', fin: '#7d94ab', accent: '#e88aa0',
    minKg: 1.0, maxKg: 5.2, coinsPerKg: 42, fight: 0.95, rarity: 3,
    spots: ['channel'], times: ['dawn', 'morning'], zone: 'far',
    note: 'Leaps clear of the water when the line goes tight.',
  },
  {
    id: 'thornback', name: 'Thornback', shape: 'spiky', pattern: 'bands',
    body: '#8a5a3a', belly: '#e0c8a8', fin: '#5f3c22', accent: '#2e1c0e',
    minKg: 0.6, maxKg: 3.0, coinsPerKg: 48, fight: 0.7, rarity: 3,
    spots: ['rocks'], times: ['noon', 'golden', 'dusk'], zone: 'mid',
    note: 'Armoured spines. Ease off or the line saws through.',
  },
  {
    id: 'lantern-eel', name: 'Lantern Eel', shape: 'eel', pattern: 'glow',
    body: '#2c4a6e', belly: '#7fb8d8', fin: '#1a3049', accent: '#ffe98a',
    minKg: 0.5, maxKg: 3.4, coinsPerKg: 64, fight: 0.8, rarity: 4,
    spots: ['rocks', 'channel'], times: ['dusk', 'night'], zone: 'far',
    note: 'Carries its own light down the dark shelves.',
  },
  {
    id: 'moon-koi', name: 'Moon Koi', shape: 'round', pattern: 'spots',
    body: '#f2ede2', belly: '#ffffff', fin: '#e0d4bc', accent: '#d84a3a',
    minKg: 0.8, maxKg: 4.0, coinsPerKg: 88, fight: 0.65, rarity: 4,
    spots: ['dock', 'rocks'], times: ['dusk', 'night'], zone: 'near',
    note: 'White as the moon it feeds under. A dock legend.',
  },
  {
    id: 'crown-sturgeon', name: 'Crown Sturgeon', shape: 'sturgeon', pattern: 'scales',
    body: '#5a6e8a', belly: '#c8d4e2', fin: '#3c4c63', accent: '#e8c85a',
    minKg: 4.0, maxKg: 14.0, coinsPerKg: 120, fight: 1.25, rarity: 5,
    spots: ['channel'], times: ['dawn', 'dusk'], zone: 'far',
    note: 'The king of the channel. Bring strong line and patience.',
  },
];

export const BAITS = [
  {
    id: 'worm', name: 'Garden Worm', cost: 0, unlock: 0,
    blurb: 'Honest bait. Everything nibbles, nothing rushes.',
    biteSpeed: 1.0, rareBoost: 0, fakeNibbles: 2,
  },
  {
    id: 'glow-grub', name: 'Glow Grub', cost: 60, unlock: 60,
    blurb: 'Pale light in dark water. Night fish come closer.',
    biteSpeed: 1.25, rareBoost: 1.2, fakeNibbles: 1,
  },
  {
    id: 'silver-spoon', name: 'Silver Spoon', cost: 140, unlock: 140,
    blurb: 'A flashing lure. Predators strike fast and hard.',
    biteSpeed: 1.5, rareBoost: 1.6, fakeNibbles: 0,
  },
  {
    id: 'royal-fly', name: 'Royal Ember Fly', cost: 320, unlock: 320,
    blurb: 'Hand-tied, ember-dyed. Legends rise for it.',
    biteSpeed: 1.35, rareBoost: 2.6, fakeNibbles: 1,
  },
];

export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', cost: 0, castBonus: 0, reelSpeed: 1.0, blurb: 'Your grandfather\u2019s. Casts true, reels slow.' },
  { id: 'cedar', name: 'Cedar Rod', cost: 90, castBonus: 0.12, reelSpeed: 1.25, blurb: 'Longer casts reach the far zone sooner.' },
  { id: 'carbon', name: 'Carbon Rod', cost: 240, castBonus: 0.22, reelSpeed: 1.55, blurb: 'Feather light, whip fast. Big fish feel smaller.' },
  { id: 'lanternwood', name: 'Lanternwood Rod', cost: 520, castBonus: 0.32, reelSpeed: 1.9, blurb: 'Carved from dock lantern posts. It hums at dusk.' },
];

export const LINES = [
  { id: 'twine', name: 'Hemp Twine', cost: 0, tensionCap: 62, blurb: 'Snaps if you bully a big fish.' },
  { id: 'silk', name: 'River Silk', cost: 80, tensionCap: 78, blurb: 'Forgives one hard surge.' },
  { id: 'braid', name: 'Ember Braid', cost: 210, tensionCap: 95, blurb: 'Hold through almost anything.' },
];

export const DAY_PHASES = [
  { id: 'dawn', label: 'Dawn', from: 5.5, sky: ['#2c3e63', '#e88a5a', '#ffd9a0'], sun: 0.12 },
  { id: 'morning', label: 'Morning', from: 8, sky: ['#4a90c8', '#9fd0e8', '#e8f4f8'], sun: 0.45 },
  { id: 'noon', label: 'Midday', from: 11.5, sky: ['#2f7fd0', '#7ec3ee', '#dff2fb'], sun: 0.85 },
  { id: 'golden', label: 'Golden hour', from: 16, sky: ['#3a5a9c', '#e8a04a', '#ffe0a8'], sun: 0.3 },
  { id: 'dusk', label: 'Dusk', from: 18.5, sky: ['#2a2a55', '#c85a6e', '#ffb27a'], sun: 0.06 },
  { id: 'night', label: 'Lantern night', from: 20, sky: ['#0c1226', '#1c2a4a', '#33456e'], sun: -1 },
];

export function phaseForHour(hour) {
  let current = DAY_PHASES[0];
  for (const phase of DAY_PHASES) if (hour >= phase.from) current = phase;
  return current;
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

export function rarityStars(rarity) {
  return '\u2605'.repeat(rarity) + '\u2606'.repeat(5 - rarity);
}

export function formatClock(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
