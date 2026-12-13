// smoke.mjs — plays Glowfin Hollow headlessly through the real engine:
// title -> cast -> wait -> bite -> hook -> tension duel -> catch/log,
// plus a shop purchase. Run: node tools/smoke.mjs

import { newGame } from '../game/src/state.js';
import {
  beginCharge, buyShopItem, pressAction, releaseCast, shopItems, tick,
} from '../game/src/engine.js';

function assert(cond, label) {
  if (!cond) throw new Error('FAIL: ' + label);
  console.log('ok -', label);
}

const state = newGame(42);
assert(state.phase === 'title', 'starts on title');
pressAction(state);
assert(state.phase === 'aim', 'space starts the day');

let catches = 0;
let snaps = 0;
for (let cast = 0; cast < 40 && state.hour < 21.4; cast++) {
  beginCharge(state);
  for (let i = 0; i < 70; i++) tick(state, 1 / 60); // charge ~74 power
  releaseCast(state);
  let guard = 0;
  while (state.phase === 'fly' && guard++ < 600) tick(state, 1 / 60);
  assert(state.phase === 'wait', 'lure lands and waits (cast ' + cast + ')');
  guard = 0;
  while (state.phase === 'wait' && guard++ < 60 * 30) tick(state, 1 / 60);
  assert(state.phase === 'bite', 'a real bite arrives');
  pressAction(state);
  assert(state.phase === 'reel' && state.hooked, 'hook sets');
  guard = 0;
  while (state.phase === 'reel' && guard++ < 60 * 90) {
    // A competent angler: reel unless surging or tension is near the cap.
    state.reeling = state.hooked.surge <= 0 && state.tension < 48;
    tick(state, 1 / 60);
  }
  if (state.phase === 'catch') {
    catches += 1;
    assert(state.lastCatch && state.lastCatch.coins > 0, 'catch counted with coins');
    pressAction(state); // dismiss -> aim or dayend
  } else {
    snaps += 1;
  }
  if (state.phase === 'dayend') break;
  assert(state.phase === 'aim', 'back to aiming after cast ' + cast);
}

console.log('casts', state.castsToday, 'caught', state.caughtToday, 'escaped', state.escapedToday,
  'dayCoins', state.dayCoins, 'purse', state.coins, 'hour', state.hour.toFixed(2));
assert(catches >= 3, 'a competent angler lands several fish in a day');
assert(state.dayCoins > 0, 'the day was worth something');

// Shop: give the purse a boost and buy the next rod.
state.coins += 500;
const before = state.rodTier;
const rodIndex = shopItems(state).findIndex((i) => i.kind === 'rod');
assert(buyShopItem(state, rodIndex), 'rod purchase succeeds');
assert(state.rodTier === before + 1, 'rod tier upgraded');
console.log('SMOKE PASS');
