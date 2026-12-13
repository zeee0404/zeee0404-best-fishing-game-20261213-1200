// engine.js — the rules of Glowfin Hollow. Pure state transitions:
// cast power, which fish answers, the bite window, the tension duel,
// the catch, the shop, and the turning of the day. Rendering and input
// live elsewhere; every function here takes (state, ...) and mutates it.

import { BAITS, LINES, RODS, SPECIES, speciesById, spotById } from './species.js';
import { dayPhase, emptyLog } from './state.js';

export const DAY_END_HOUR = 21.5;
const CAST_TIME_COST = 0.7; // hours of daylight one cast uses up

export function rod(state) { return RODS[state.rodTier]; }
export function line(state) { return LINES[state.lineTier]; }
export function bait(state) { return BAITS.find((b) => b.id === state.baitId) || BAITS[0]; }

export function say(state, text, seconds) {
  state.message = text;
  state.messageUntil = state.t + (seconds || 3.2);
}

export function startDay(state) {
  state.hour = 5.6;
  state.dayCoins = 0;
  state.dayLog = emptyLog();
  state.castsToday = 0;
  state.caughtToday = 0;
  state.escapedToday = 0;
  state.bestTodayKg = 0;
  state.phase = 'aim';
  say(state, 'Day ' + state.day + ' at Glowfin Hollow. Pick a spot, hold SPACE to cast.', 4);
}

export function chooseSpot(state, spotId) {
  if (state.phase !== 'aim') return;
  state.spotId = spotId;
  const spot = spotById(spotId);
  say(state, spot.name + ' — ' + spot.blurb, 3);
}

export function cycleBait(state) {
  if (state.phase !== 'aim') return;
  const owned = BAITS.filter((b) => state.ownedBaits.includes(b.id));
  const i = owned.findIndex((b) => b.id === state.baitId);
  const next = owned[(i + 1) % owned.length];
  state.baitId = next.id;
  say(state, 'Bait: ' + next.name + ' — ' + next.blurb, 3);
}

export function beginCharge(state) {
  if (state.phase !== 'aim') return;
  state.phase = 'charge';
  state.power = 0;
  state.powerDir = 1;
}

export function zoneForPower(state, power) {
  const reach = power / 100 + rod(state).castBonus;
  if (reach < 0.42) return 'near';
  if (reach < 0.78) return 'mid';
  return 'far';
}

export function releaseCast(state) {
  if (state.phase !== 'charge') return;
  state.castZone = zoneForPower(state, state.power);
  state.phase = 'fly';
  state.lure = { x: 0.24, y: 0.34, vx: 0.35 + state.power / 130, vy: -0.55 - state.power / 220 };
  state.castsToday += 1;
  state.hour = Math.min(DAY_END_HOUR, state.hour + CAST_TIME_COST);
}

function landLure(state) {
  const zoneX = { near: 0.44, mid: 0.58, far: 0.72 }[state.castZone];
  state.bobber = { x: zoneX + (state.rng() - 0.5) * 0.04, y: 0.625, dip: 0 };
  state.phase = 'wait';
  const b = bait(state);
  state.nibblesLeft = Math.max(0, b.fakeNibbles + (state.rng() < 0.4 ? 1 : 0) - (state.rng() < 0.3 ? 1 : 0));
  state.waitTimer = (2.2 + state.rng() * 3.4) / b.biteSpeed;
  state.nibbleAt = state.waitTimer * (0.35 + state.rng() * 0.3);
  state.shadowFish = pickFish(state);
  addRipple(state, state.bobber.x, state.bobber.y, 1);
  say(state, 'Cast to the ' + state.castZone + ' water. Watch the bobber…', 2.6);
}

// Which fish answers this cast: spot + time of day + cast zone + bait.
export function pickFish(state) {
  const phase = dayPhase(state).id;
  const b = bait(state);
  const pool = [];
  for (const s of SPECIES) {
    let w = 0;
    if (s.spots.includes(state.spotId)) w += 3;
    if (s.times.includes(phase)) w += 3;
    if (s.zone === state.castZone) w += 2.2;
    if (w === 0) continue;
    // Rarity is a real gate: common fish dominate unless bait/place/time align.
    w *= Math.pow(0.42, s.rarity - 1);
    if (s.rarity >= 3) w *= b.rareBoost;
    if (s.spots.includes(state.spotId) && s.times.includes(phase)) w *= 1.8;
    pool.push({ s, w });
  }
  let total = 0;
  for (const p of pool) total += p.w;
  let roll = state.rng() * total;
  for (const p of pool) {
    roll -= p.w;
    if (roll <= 0) return shadowFor(state, p.s);
  }
  return shadowFor(state, pool[pool.length - 1].s);
}

function shadowFor(state, species) {
  const side = state.rng() < 0.5 ? -1 : 1;
  return {
    speciesId: species.id,
    x: state.bobber.x + side * 0.22,
    y: 0.74 + state.rng() * 0.1,
    approach: 0,
  };
}

export function pressAction(state) {
  // One button (SPACE / click) means different things per phase.
  if (state.phase === 'title') { startDay(state); return 'start'; }
  if (state.phase === 'aim') { beginCharge(state); return 'charge'; }
  if (state.phase === 'wait') {
    // Striking at a nibble scares the fish off.
    state.phase = 'aim';
    state.shadowFish = null;
    state.escapedToday += 1;
    say(state, 'Too soon! That was only a nibble — the fish bolted.', 3);
    return 'scared';
  }
  if (state.phase === 'bite') { hookFish(state); return 'hooked'; }
  if (state.phase === 'catch') { dismissCatch(state); return 'dismiss'; }
  if (state.phase === 'dayend') { state.day += 1; startDay(state); return 'newday'; }
  return '';
}

export function hookFish(state) {
  const species = speciesById(state.shadowFish ? state.shadowFish.speciesId : 'ember-perch');
  const kg = Math.round((species.minKg + Math.pow(state.rng(), 1.6) * (species.maxKg - species.minKg)) * 10) / 10;
  state.hooked = {
    speciesId: species.id,
    kg,
    coins: Math.max(2, Math.round(kg * species.coinsPerKg)),
    stamina: 1,
    distance: 0.55 + kg / 22,
    surge: 0,
    surgeTimer: 1.4 + state.rng() * 1.6,
    leap: 0,
    thrash: 0,
  };
  state.tension = 30;
  state.phase = 'reel';
  say(state, species.name + ' hooked! Hold to reel — ease off when it surges!', 3.4);
}

function landCatch(state) {
  const h = state.hooked;
  const species = speciesById(h.speciesId);
  const isRecord = h.kg > state.log[h.speciesId].bestKg;
  for (const log of [state.log, state.dayLog]) {
    log[h.speciesId].count += 1;
    log[h.speciesId].coins += h.coins;
    log[h.speciesId].bestKg = Math.max(log[h.speciesId].bestKg, h.kg);
  }
  state.coins += h.coins;
  state.dayCoins += h.coins;
  state.lifetimeCoins += h.coins;
  state.caughtToday += 1;
  state.bestTodayKg = Math.max(state.bestTodayKg, h.kg);
  state.lastCatch = { speciesId: h.speciesId, kg: h.kg, coins: h.coins, isRecord };
  state.hooked = null;
  state.shadowFish = null;
  state.phase = 'catch';
  state.flash = 1;
  burst(state, 0.3, 0.52, species.accent, 26);
  say(state, 'Caught! ' + species.name + ' · ' + h.kg.toFixed(1) + ' kg · +' + h.coins + ' coins', 4);
}

function loseFish(state, why) {
  state.hooked = null;
  state.shadowFish = null;
  state.escapedToday += 1;
  state.phase = 'aim';
  say(state, why, 3.4);
}

export function dismissCatch(state) {
  state.lastCatch = null;
  if (state.hour >= DAY_END_HOUR) {
    state.phase = 'dayend';
  } else {
    state.phase = 'aim';
    say(state, 'Logged. ' + dayPhase(state).label + ' on the water — cast again, or B for the shop.', 3);
  }
}

// ---- shop ---------------------------------------------------------------

export function shopItems(state) {
  const items = [];
  const nextRod = RODS[state.rodTier + 1];
  items.push(nextRod
    ? { kind: 'rod', name: nextRod.name, cost: nextRod.cost, blurb: nextRod.blurb, owned: false }
    : { kind: 'rod', name: RODS[state.rodTier].name, cost: 0, blurb: 'Best rod owned.', owned: true });
  const nextLine = LINES[state.lineTier + 1];
  items.push(nextLine
    ? { kind: 'line', name: nextLine.name, cost: nextLine.cost, blurb: nextLine.blurb, owned: false }
    : { kind: 'line', name: LINES[state.lineTier].name, cost: 0, blurb: 'Strongest line owned.', owned: true });
  for (const b of BAITS) {
    items.push({
      kind: 'bait', id: b.id, name: b.name, cost: b.cost, blurb: b.blurb,
      owned: state.ownedBaits.includes(b.id),
    });
  }
  return items;
}

export function buyShopItem(state, index) {
  const item = shopItems(state)[index];
  if (!item || item.owned) {
    if (item && item.kind === 'bait') { state.baitId = item.id; say(state, 'Bait set: ' + item.name, 2.4); }
    return false;
  }
  if (state.coins < item.cost) {
    say(state, 'Not enough coins for ' + item.name + ' (' + item.cost + ').', 2.6);
    return false;
  }
  state.coins -= item.cost;
  if (item.kind === 'rod') state.rodTier += 1;
  if (item.kind === 'line') state.lineTier += 1;
  if (item.kind === 'bait') { state.ownedBaits.push(item.id); state.baitId = item.id; }
  say(state, 'Bought ' + item.name + '! Gear changes the cast from now on.', 3);
  return true;
}

export function openPanel(state, phase) {
  if (['aim', 'catch'].includes(state.phase)) {
    state.prevPhase = state.phase === 'catch' ? 'aim' : state.phase;
    state.phase = phase;
  }
}

export function closePanel(state) {
  state.phase = state.hour >= DAY_END_HOUR ? 'dayend' : 'aim';
}

// ---- particles / ripples (visual state the renderer reads) ---------------

export function addRipple(state, x, y, strength) {
  state.ripples.push({ x, y, r: 0.004, a: 0.55 * (strength || 1) });
  if (state.ripples.length > 40) state.ripples.shift();
}

export function burst(state, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const ang = state.rng() * Math.PI * 2;
    const sp = 0.05 + state.rng() * 0.16;
    state.particles.push({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 0.12,
      life: 0.7 + state.rng() * 0.6, color, size: 2 + state.rng() * 4,
    });
  }
  if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
}

// ---- the per-frame update ------------------------------------------------

export function tick(state, dt) {
  state.t += dt;
  state.flash = Math.max(0, state.flash - dt * 1.6);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.55 * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const r of state.ripples) { r.r += dt * 0.05; r.a -= dt * 0.35; }
  state.ripples = state.ripples.filter((r) => r.a > 0);

  if (state.phase === 'charge') {
    state.power += state.powerDir * dt * 95;
    if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  }

  if (state.phase === 'fly') {
    const l = state.lure;
    l.x += l.vx * dt; l.y += l.vy * dt; l.vy += 1.5 * dt;
    if (l.y >= 0.625 && l.vy > 0) landLure(state);
  }

  if (state.phase === 'wait') {
    state.waitTimer -= dt;
    const sf = state.shadowFish;
    if (sf) {
      sf.approach = Math.min(1, sf.approach + dt * 0.35);
      sf.x += (state.bobber.x - sf.x) * dt * 0.55;
      sf.y += (0.7 - sf.y) * dt * 0.4;
    }
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 3);
    if (state.nibblesLeft > 0 && state.waitTimer <= state.nibbleAt) {
      state.nibblesLeft -= 1;
      state.nibbleAt = state.waitTimer * 0.45;
      state.bobber.dip = 0.45;
      addRipple(state, state.bobber.x, state.bobber.y, 0.6);
      say(state, 'Nibble… wait for the real bite.', 1.6);
    }
    if (state.waitTimer <= 0) {
      state.phase = 'bite';
      state.biteWindow = 0.95;
      state.bobber.dip = 1;
      addRipple(state, state.bobber.x, state.bobber.y, 1.4);
      say(state, 'BITE! Press SPACE to set the hook!', 1.2);
    }
  }

  if (state.phase === 'bite') {
    state.biteWindow -= dt;
    state.bobber.dip = 1;
    if (state.biteWindow <= 0) {
      state.phase = 'aim';
      state.shadowFish = null;
      state.escapedToday += 1;
      say(state, 'It spat the hook. The window is short — watch for the "!".', 3);
    }
  }

  if (state.phase === 'reel' && state.hooked) tickReel(state, dt);
}

function tickReel(state, dt) {
  const h = state.hooked;
  const species = speciesById(h.speciesId);
  const cap = line(state).tensionCap;

  h.surgeTimer -= dt;
  if (h.surgeTimer <= 0 && h.surge <= 0) {
    h.surge = 0.9 + state.rng() * 0.7;
    h.surgeTimer = 2.4 + state.rng() * 2.2;
    say(state, species.name + ' SURGES — ease off the reel!', 1.6);
  }
  h.surge = Math.max(0, h.surge - dt);
  h.thrash = h.surge > 0 ? 1 : Math.max(0, h.thrash - dt * 2);
  if (species.shape === 'long' && state.rng() < dt * 0.35) h.leap = 1;
  h.leap = Math.max(0, h.leap - dt * 1.4);

  const fightPull = species.fight * (0.55 + h.kg / 9) * (h.surge > 0 ? 2.1 : 1);
  if (state.reeling) {
    state.tension += (30 + fightPull * 40) * dt;
    const gain = 0.135 * rod(state).reelSpeed * (state.tension < cap * 0.72 ? 1 : 0.45);
    h.distance -= gain * dt * (h.surge > 0 ? 0.25 : 1);
    h.stamina -= dt * 0.115 * (state.tension > 25 && state.tension < cap * 0.8 ? 1.5 : 0.7);
  } else {
    state.tension -= 46 * dt;
    h.distance += dt * 0.045 * fightPull; // it takes line back
    h.stamina = Math.min(1, h.stamina + dt * 0.03);
  }
  state.tension = Math.max(0, Math.min(120, state.tension));
  h.distance = Math.max(0, Math.min(1, h.distance));

  if (state.tension >= cap) {
    burst(state, state.bobber.x, state.bobber.y, '#ffffff', 14);
    loseFish(state, 'SNAP! Tension beat your ' + line(state).name + '. Ease off during surges.');
    return;
  }
  if (h.distance <= 0.02 || h.stamina <= 0) {
    landCatch(state);
  }
}
