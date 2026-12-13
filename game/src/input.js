// input.js — keyboard and mouse, translated into engine verbs.
// SPACE (or mouse hold) is the one context button: charge / cast /
// hook / reel. Everything else is a named shortcut. Click zones come
// from render.js so what you see is exactly what you can click.

import { SPOTS } from './species.js';
import {
  beginCharge, buyShopItem, chooseSpot, closePanel, cycleBait,
  openPanel, pressAction, releaseCast, say, shopItems,
} from './engine.js';
import { clickZones, STAGE_H, STAGE_W } from './render.js';
import { ensureAudio, setMuted, sfx } from './audio.js';

export function attachInput(canvas, state, onEvent) {
  let held = false;
  let lastPhase = state.phase;

  function emit(kind) {
    if (onEvent) onEvent(kind, state);
  }

  function pressDown() {
    ensureAudio(state);
    if (held) return;
    held = true;
    const before = state.phase;
    if (state.phase === 'reel') {
      state.reeling = true;
      emit('reel-start');
      return;
    }
    if (state.phase === 'aim') {
      beginCharge(state);
      emit('charge');
      return;
    }
    const result = pressAction(state);
    if (result) emit(result);
    if (before === 'bite' && state.phase === 'reel') sfx.hook();
    if (before === 'wait') sfx.splash();
  }

  function pressUp() {
    if (!held) return;
    held = false;
    if (state.phase === 'charge') {
      releaseCast(state);
      sfx.cast();
      emit('cast');
    }
    if (state.phase === 'reel') {
      state.reeling = false;
      emit('reel-stop');
    }
  }

  function toStage(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE_W,
      y: ((event.clientY - rect.top) / rect.height) * STAGE_H,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio(state);
    const p = toStage(event);
    for (const zone of clickZones(state)) {
      if (p.x >= zone.x && p.x <= zone.x + zone.w && p.y >= zone.y && p.y <= zone.y + zone.h) {
        handleZone(zone.id);
        return;
      }
    }
    pressDown();
  });
  window.addEventListener('pointerup', pressUp);
  canvas.addEventListener('pointerleave', () => { if (state.phase === 'reel') pressUp(); });

  function handleZone(id) {
    sfx.ui();
    if (id.startsWith('spot:')) chooseSpot(state, id.slice(5));
    else if (id === 'bait') cycleBait(state);
    else if (id === 'shop') openPanel(state, 'shop');
    else if (id === 'close') closePanel(state);
    else if (id.startsWith('buy:')) {
      const index = Number(id.slice(4));
      state.shopIndex = index;
      if (buyShopItem(state, index)) sfx.buy(); else sfx.denied();
    }
    emit('zone:' + id);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat && event.code !== 'Space') return;
    ensureAudio(state);
    const key = event.key.toLowerCase();
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      if (state.phase === 'shop' && event.code === 'Enter') {
        if (buyShopItem(state, state.shopIndex)) sfx.buy(); else sfx.denied();
        return;
      }
      if (!event.repeat) pressDown();
      return;
    }
    if (key >= '1' && key <= '4') {
      const spot = SPOTS[Number(key) - 1];
      if (spot) { chooseSpot(state, spot.id); sfx.ui(); }
    } else if (key === 'arrowleft' || key === 'arrowright') {
      const i = SPOTS.findIndex((s) => s.id === state.spotId);
      const next = SPOTS[(i + (key === 'arrowright' ? 1 : SPOTS.length - 1)) % SPOTS.length];
      chooseSpot(state, next.id);
      sfx.ui();
    } else if (key === 'q') {
      cycleBait(state); sfx.ui();
    } else if (key === 'b') {
      if (state.phase === 'shop') closePanel(state); else openPanel(state, 'shop');
      sfx.ui();
    } else if (key === 'l') {
      if (state.phase === 'log') closePanel(state); else openPanel(state, 'log');
      sfx.ui();
    } else if (key === 'h') {
      state.showHelp = !state.showHelp;
      sfx.ui();
    } else if (key === 'm') {
      state.muted = !state.muted;
      setMuted(state.muted);
      say(state, state.muted ? 'Sound off.' : 'Sound on.', 1.6);
    } else if (key === 'escape') {
      if (state.showHelp) state.showHelp = false;
      else if (['shop', 'log'].includes(state.phase)) closePanel(state);
    } else if (key === 'arrowup' || key === 'arrowdown') {
      if (state.phase === 'shop') {
        event.preventDefault();
        const n = shopItems(state).length;
        state.shopIndex = (state.shopIndex + (key === 'arrowdown' ? 1 : n - 1)) % n;
        sfx.ui();
      }
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') pressUp();
  });

  // Phase-change sound cues the engine itself stays silent about.
  return function pollPhaseSounds() {
    if (state.phase !== lastPhase) {
      if (state.phase === 'bite') sfx.bite();
      if (state.phase === 'wait' && lastPhase === 'fly') sfx.plip();
      if (state.phase === 'catch') {
        sfx.splash();
        sfx.catchJingle(state.lastCatch ? 3 : 1);
        sfx.coin();
      }
      if (lastPhase === 'reel' && state.phase === 'aim') sfx.snap();
      lastPhase = state.phase;
    }
    if (state.phase === 'reel' && state.reeling && Math.random() < 0.35) sfx.reelClick();
    if (state.phase === 'reel' && state.tension > 55 && Math.random() < 0.12) sfx.creak(state.tension);
    if (state.phase === 'reel' && state.hooked && state.hooked.surge > 0.85 && Math.random() < 0.2) sfx.surge();
  };
}
