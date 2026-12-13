// state.js — one day's game state, the seeded random source, and the
// staged scenes the screenshots render (?shot=cover and friends).
// Everything here is plain data so the renderer can draw any state the
// engine produces — live play and screenshot scenes alike.

import { SPECIES, phaseForHour } from './species.js';

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function emptyLog() {
  const log = {};
  for (const s of SPECIES) log[s.id] = { count: 0, bestKg: 0, coins: 0 };
  return log;
}

export function newGame(seed) {
  return {
    seed: seed || 1,
    rng: makeRng(seed || 1),
    t: 0,                       // seconds of animation time
    day: 1,
    hour: 5.6,                  // the day runs 05:36 -> 21:30
    coins: 25,
    dayCoins: 0,
    lifetimeCoins: 0,
    spotId: 'dock',
    baitId: 'worm',
    ownedBaits: ['worm'],
    rodTier: 0,
    lineTier: 0,
    phase: 'title',             // title|aim|charge|fly|wait|bite|reel|catch|shop|log|dayend
    prevPhase: 'aim',
    showHelp: false,
    muted: false,
    message: '',
    messageUntil: 0,
    // cast + line
    power: 0,
    powerDir: 1,
    castZone: 'near',
    bobber: { x: 0.42, y: 0.62, dip: 0 },
    lure: { x: 0.3, y: 0.4, vx: 0, vy: 0 },
    // waiting / bite
    waitTimer: 0,
    nibblesLeft: 0,
    nibbleAt: 0,
    biteWindow: 0,
    shadowFish: null,           // {speciesId, x, y, approach}
    // reeling
    hooked: null,               // {speciesId, kg, coins, stamina, distance, surge, surgeTimer, leap}
    tension: 0,
    reeling: false,
    // results
    lastCatch: null,            // {speciesId, kg, coins, isRecord}
    log: emptyLog(),
    dayLog: emptyLog(),
    castsToday: 0,
    caughtToday: 0,
    escapedToday: 0,
    bestTodayKg: 0,
    particles: [],
    ripples: [],
    shopIndex: 0,
    flash: 0,
  };
}

export function dayPhase(state) {
  return phaseForHour(state.hour);
}

export function totalCaught(log) {
  let n = 0;
  for (const id of Object.keys(log)) n += log[id].count;
  return n;
}

export function logRows(log) {
  return SPECIES
    .map((s) => ({ species: s, ...log[s.id] }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.coins - a.coins);
}

function seedLog(state, entries) {
  for (const [id, count, bestKg, coins] of entries) {
    state.log[id] = { count, bestKg, coins };
    state.dayLog[id] = { count, bestKg, coins };
  }
}

// Staged, deterministic scenes for screenshots. These are real states run
// through the real renderer — the same draw code a player sees — posed at
// the moments the bounty asks to see: line, fish, counted catch, log/shop.
export function shotState(name) {
  const s = newGame(7);
  s.t = 12.4;
  if (name === 'cover') {
    // Golden hour, a Mist Salmon leaping on a tight line, log panel up.
    s.hour = 17.2;
    s.spotId = 'channel';
    s.phase = 'reel';
    s.coins = 186;
    s.dayCoins = 214;
    s.castsToday = 11;
    s.caughtToday = 6;
    s.bestTodayKg = 3.8;
    s.rodTier = 1;
    s.lineTier = 1;
    s.baitId = 'silver-spoon';
    s.ownedBaits = ['worm', 'glow-grub', 'silver-spoon'];
    s.bobber = { x: 0.58, y: 0.6, dip: 0.4 };
    s.tension = 58;
    s.reeling = true;
    s.hooked = {
      speciesId: 'mist-salmon', kg: 3.8, coins: 160, stamina: 0.42,
      distance: 0.46, surge: 0, surgeTimer: 2.2, leap: 0.62, thrash: 0.8,
    };
    seedLog(s, [
      ['ember-perch', 3, 1.1, 38],
      ['pebble-trout', 2, 1.9, 64],
      ['sunscale-bream', 1, 2.2, 57],
      ['reed-pike', 1, 3.8, 55],
    ]);
    s.message = 'Mist Salmon on the line — ease off when it surges!';
    s.messageUntil = 999;
    return s;
  }
  if (name === 'bite') {
    // Dusk at the rocks: bobber slammed under, "!" bite, eel rising.
    s.hour = 19.1;
    s.spotId = 'rocks';
    s.phase = 'bite';
    s.coins = 243;
    s.dayCoins = 268;
    s.castsToday = 14;
    s.caughtToday = 8;
    s.bestTodayKg = 3.8;
    s.baitId = 'glow-grub';
    s.ownedBaits = ['worm', 'glow-grub'];
    s.bobber = { x: 0.55, y: 0.63, dip: 1 };
    s.biteWindow = 0.7;
    s.shadowFish = { speciesId: 'lantern-eel', x: 0.55, y: 0.72, approach: 1 };
    seedLog(s, [
      ['ember-perch', 3, 1.1, 38],
      ['pebble-trout', 2, 1.9, 64],
      ['sunscale-bream', 1, 2.2, 57],
      ['reed-pike', 1, 3.8, 55],
      ['velvet-catfish', 1, 4.6, 54],
    ]);
    s.message = 'BITE! Press SPACE to set the hook!';
    s.messageUntil = 999;
    return s;
  }
  if (name === 'shop') {
    // The day's worth: logbook left, tackle shop right, lantern night.
    s.hour = 20.4;
    s.spotId = 'dock';
    s.phase = 'shop';
    s.prevPhase = 'aim';
    s.coins = 312;
    s.dayCoins = 428;
    s.castsToday = 17;
    s.caughtToday = 11;
    s.bestTodayKg = 4.6;
    s.rodTier = 1;
    s.lineTier = 1;
    s.baitId = 'silver-spoon';
    s.ownedBaits = ['worm', 'glow-grub', 'silver-spoon'];
    s.shopIndex = 2;
    seedLog(s, [
      ['ember-perch', 3, 1.1, 38],
      ['pebble-trout', 3, 1.9, 92],
      ['sunscale-bream', 2, 2.2, 114],
      ['reed-pike', 1, 3.8, 55],
      ['velvet-catfish', 1, 4.6, 138],
      ['mist-salmon', 1, 3.8, 160],
    ]);
    s.dayCoins = 597;
    return s;
  }
  if (name === 'dawn') {
    // First cast at dawn in the reeds, power charging, pike shadow below.
    s.hour = 6.1;
    s.spotId = 'reeds';
    s.phase = 'charge';
    s.power = 64;
    s.coins = 71;
    s.dayCoins = 46;
    s.castsToday = 3;
    s.caughtToday = 2;
    s.bestTodayKg = 1.4;
    seedLog(s, [
      ['ember-perch', 1, 0.9, 13],
      ['reed-pike', 1, 1.4, 33],
    ]);
    s.shadowFish = { speciesId: 'reed-pike', x: 0.62, y: 0.74, approach: 0.7 };
    s.bobber = { x: 0.62, y: 0.62, dip: 0 };
    s.message = 'Dawn in the Reed Shallows — pike hunt the grass edge.';
    s.messageUntil = 999;
    return s;
  }
  // default: title at golden hour
  s.hour = 17.6;
  s.phase = 'title';
  return s;
}
