// render.js — draws Glowfin Hollow. One pure entry point,
// drawScene(ctx, state, w, h), used identically by the browser canvas
// and by the headless screenshot tool, so screenshots are the game.
// Logical stage is 1280x720; everything scales from there.

import { BAITS, LINES, RODS, SPOTS, formatClock, rarityStars, speciesById, spotById } from './species.js';
import { dayPhase, logRows, totalCaught } from './state.js';
import { bait, line, rod, shopItems } from './engine.js';
import { drawFish } from './fishart.js';

export const STAGE_W = 1280;
export const STAGE_H = 720;
const WATER_Y = 0.625; // fraction of stage height

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill || 'rgba(13,32,44,0.88)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,217,160,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align, weight, font) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px ' + (font || 'Verdana, Geneva, sans-serif');
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align) {
  ctx.font = 'bold ' + size + 'px Georgia, serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size / 7;
  ctx.strokeStyle = 'rgba(10,24,36,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// ---------------------------------------------------------------- scenery

function drawSky(ctx, state) {
  const phase = dayPhase(state);
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H * WATER_Y);
  grad.addColorStop(0, phase.sky[0]);
  grad.addColorStop(0.62, phase.sky[1]);
  grad.addColorStop(1, phase.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H * WATER_Y + 2);

  const night = phase.id === 'night' || phase.id === 'dusk';
  if (night) {
    // Stars fade in; deterministic pseudo-random placement.
    ctx.fillStyle = 'rgba(255,255,240,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = ((i * 173) % 1280) + Math.sin(i * 7.3) * 8;
      const y = ((i * 97) % 300) + 12;
      const r = (i % 3) * 0.7 + 0.8;
      ctx.globalAlpha = 0.35 + ((i * 31) % 60) / 100;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (phase.sun >= 0) {
    const sunX = 180 + ((state.hour - 5.5) / 15) * 920;
    const sunY = STAGE_H * WATER_Y - 40 - phase.sun * 300;
    const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,236,180,0.9)');
    glow.addColorStop(0.25, 'rgba(255,205,120,0.45)');
    glow.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();
  } else {
    // Moon with a bite taken out of it.
    const mx = 1050, my = 118;
    const glow = ctx.createRadialGradient(mx, my, 0, mx, my, 150);
    glow.addColorStop(0, 'rgba(220,232,255,0.55)');
    glow.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 160, my - 160, 320, 320);
    ctx.fillStyle = '#f4f1e2';
    ctx.beginPath(); ctx.arc(mx, my, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = phase.sky[0];
    ctx.beginPath(); ctx.arc(mx + 18, my - 8, 30, 0, Math.PI * 2); ctx.fill();
  }

  // Drifting clouds, tinted by the hour.
  ctx.fillStyle = night ? 'rgba(40,48,80,0.75)' : 'rgba(255,252,246,0.88)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 331 + state.t * (4 + i)) % 1450) - 90;
    const cy = 66 + (i % 3) * 52;
    const s = 0.8 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 44 * s, cy + 6, 46 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 48 * s, cy + 5, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Birds heading home at golden hour and dusk.
  if (phase.id === 'golden' || phase.id === 'dusk' || phase.id === 'dawn') {
    ctx.strokeStyle = 'rgba(24,32,48,0.8)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const bx = 240 + i * 64 + Math.sin(state.t * 0.7 + i) * 10;
      const by = 128 + (i % 3) * 26 + Math.cos(state.t + i * 2) * 4;
      const flap = Math.sin(state.t * 6 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, state) {
  const phase = dayPhase(state);
  const dark = phase.id === 'night' ? 0.45 : phase.id === 'dusk' ? 0.7 : 1;
  const layers = [
    { base: 392, amp: 74, color: shade('#5a7fa8', dark), seed: 1.7 },
    { base: 428, amp: 56, color: shade('#3f6e5e', dark), seed: 4.2 },
    { base: 452, amp: 34, color: shade('#2c5747', dark), seed: 8.9 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, STAGE_H * WATER_Y);
    for (let x = 0; x <= STAGE_W; x += 32) {
      const y = layer.base - Math.abs(Math.sin(x * 0.004 + layer.seed)) * layer.amp
        - Math.sin(x * 0.013 + layer.seed * 2) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(STAGE_W, STAGE_H * WATER_Y);
    ctx.closePath();
    ctx.fill();
  }
  // Pine silhouettes along the near shore.
  ctx.fillStyle = shade('#1e4034', dark);
  for (let i = 0; i < 26; i++) {
    const x = 330 + i * 38 + Math.sin(i * 12.9) * 9;
    const h = 34 + ((i * 53) % 30);
    const y = STAGE_H * WATER_Y + 2;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x - h * 0.32, y);
    ctx.lineTo(x + h * 0.32, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 2, y - 6, 4, 8);
  }
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function drawWater(ctx, state) {
  const phase = dayPhase(state);
  const y0 = STAGE_H * WATER_Y;
  const grad = ctx.createLinearGradient(0, y0, 0, STAGE_H);
  if (phase.id === 'night') {
    grad.addColorStop(0, '#1c3a5c'); grad.addColorStop(0.4, '#12283f'); grad.addColorStop(1, '#081826');
  } else if (phase.id === 'dusk' || phase.id === 'dawn') {
    grad.addColorStop(0, '#7a5a7e'); grad.addColorStop(0.35, '#3c5a80'); grad.addColorStop(1, '#16324a');
  } else if (phase.id === 'golden') {
    grad.addColorStop(0, '#c98a4e'); grad.addColorStop(0.3, '#4a7d96'); grad.addColorStop(1, '#1a4258');
  } else {
    grad.addColorStop(0, '#6fc3d8'); grad.addColorStop(0.35, '#2f86ad'); grad.addColorStop(1, '#14486b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, y0, STAGE_W, STAGE_H - y0);

  // Sun / moon glitter path.
  const glitterX = phase.sun >= 0 ? 180 + ((state.hour - 5.5) / 15) * 920 : 1050;
  for (let i = 0; i < 70; i++) {
    const row = i % 14;
    const y = y0 + 8 + row * 17;
    const spread = 26 + row * 13;
    const x = glitterX + Math.sin(i * 39.7 + state.t * 1.6) * spread;
    const w = 12 + ((i * 29) % 34) + row * 1.6;
    ctx.fillStyle = phase.id === 'night' ? 'rgba(210,228,255,0.5)' : 'rgba(255,238,190,0.55)';
    ctx.globalAlpha = 0.25 + ((i * 17) % 50) / 100;
    rr(ctx, x - w / 2, y, w, 3.2, 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Gentle wave strokes across the surface.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = y0 + 14 + (i % 9) * 26;
    const x = ((i * 211 + state.t * (10 + (i % 5) * 4)) % 1360) - 40;
    const w = 34 + (i % 4) * 16;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
    ctx.stroke();
  }

  // Underwater light rays + drifting motes.
  ctx.fillStyle = 'rgba(255,255,230,0.05)';
  for (let i = 0; i < 4; i++) {
    const x = 420 + i * 190 + Math.sin(state.t * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x + 70, y0);
    ctx.lineTo(x + 150, STAGE_H);
    ctx.lineTo(x + 30, STAGE_H);
    ctx.closePath();
    ctx.fill();
  }

  // Ripples the engine spawned (casts, nibbles, splashes).
  for (const r of state.ripples) {
    ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, r.a).toFixed(3) + ')';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x * STAGE_W, r.y * STAGE_H, r.r * STAGE_W, r.r * STAGE_W * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSpotScenery(ctx, state) {
  const y0 = STAGE_H * WATER_Y;
  if (state.spotId === 'reeds' || state.spotId === 'dock') {
    // Reed beds + lily pads on the right shallows.
    for (let i = 0; i < 34; i++) {
      const x = 800 + (i * 47) % 300 + Math.sin(i * 8.1) * 8;
      const h = 66 + ((i * 61) % 74);
      const sway = Math.sin(state.t * 1.3 + i * 1.9) * 5;
      ctx.strokeStyle = i % 3 ? '#3f7d3a' : '#5d9c46';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y0 + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, y0 - h * 0.6, x + sway, y0 - h);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#7a4a26';
        rr(ctx, x + sway - 4, y0 - h - 16, 8, 26, 4);
        ctx.fill();
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = 660 + (i * 83) % 300;
      const y = y0 + 42 + (i % 3) * 34;
      ctx.fillStyle = '#3e8a4e';
      ctx.beginPath();
      ctx.ellipse(x, y, 30, 10, 0, 0.3, Math.PI * 2 - 0.3);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = '#f2a8c0';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 7, y - 6 + Math.sin(a) * 3, 7, 4, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd94a';
        ctx.beginPath(); ctx.arc(x, y - 6, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (state.spotId === 'rocks') {
    // Stone shelves with lanterns, right side.
    const rocks = [[800, 470, 150, 66], [920, 496, 170, 80], [690, 502, 110, 48]];
    for (const [x, y, w, h] of rocks) {
      ctx.fillStyle = '#5c6470';
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y + h * 0.4);
      ctx.lineTo(x - w * 0.3, y - h * 0.5);
      ctx.lineTo(x + w * 0.18, y - h * 0.62);
      ctx.lineTo(x + w / 2, y - h * 0.1);
      ctx.lineTo(x + w * 0.42, y + h * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.3, y - h * 0.5);
      ctx.lineTo(x + w * 0.18, y - h * 0.62);
      ctx.lineTo(x + w * 0.3, y - h * 0.28);
      ctx.lineTo(x - w * 0.12, y - h * 0.2);
      ctx.closePath();
      ctx.fill();
    }
    drawLantern(ctx, state, 920, 414, 1.15);
    drawLantern(ctx, state, 800, 424, 0.9);
  }
  if (state.spotId === 'channel') {
    // Channel buoys marking the deep water.
    for (const [x, c] of [[700, '#d84a3a'], [880, '#e8b93a']]) {
      const bob = Math.sin(state.t * 2 + x) * 4;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - 17, y0 + 18 + bob);
      ctx.lineTo(x, y0 - 26 + bob);
      ctx.lineTo(x + 17, y0 + 18 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 11, y0 + 2 + bob, 22, 7);
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.ellipse(x, y0 + 24 + bob, 30, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawLantern(ctx, state, x, y, scale) {
  const flicker = 0.85 + Math.sin(state.t * 9 + x) * 0.08 + Math.sin(state.t * 23 + x) * 0.05;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 74 * scale);
  glow.addColorStop(0, 'rgba(255,214,130,' + (0.75 * flicker).toFixed(3) + ')');
  glow.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 80 * scale, y - 80 * scale, 160 * scale, 160 * scale);
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(x - 3 * scale, y + 16 * scale, 6 * scale, 44 * scale);
  rr(ctx, x - 15 * scale, y - 20 * scale, 30 * scale, 38 * scale, 6 * scale);
  ctx.fillStyle = '#ffe9b0';
  ctx.fill();
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 3 * scale;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 19 * scale, y - 20 * scale);
  ctx.lineTo(x, y - 34 * scale);
  ctx.lineTo(x + 19 * scale, y - 20 * scale);
  ctx.closePath();
  ctx.fillStyle = '#3a2c1c';
  ctx.fill();
}

// ---------------------------------------------------------------- angler

function rodTip(state) {
  // Rod bends with charge power and with line tension.
  const bend = state.phase === 'charge' ? state.power / 100 * 0.5
    : state.phase === 'reel' ? Math.min(1, state.tension / 95) * 0.85
    : state.phase === 'bite' ? 0.55 : 0.12;
  return { x: 372 - bend * 66, y: 268 + bend * 74, bend };
}

function drawDockAndAngler(ctx, state) {
  const y0 = STAGE_H * WATER_Y;
  // Willow tree behind the dock.
  ctx.strokeStyle = '#4a3620';
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.moveTo(58, y0 + 6);
  ctx.quadraticCurveTo(76, 330, 128, 238);
  ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(112, 272);
  ctx.quadraticCurveTo(190, 214, 262, 226);
  ctx.stroke();
  // Leafy canopy mass so the hanging strands read as a willow, not rain.
  for (let i = 0; i < 16; i++) {
    const cx = 44 + (i * 61) % 300;
    const cy = 178 + ((i * 43) % 66);
    ctx.fillStyle = i % 3 ? 'rgba(62,128,66,0.9)' : 'rgba(96,166,84,0.9)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 30, Math.sin(i * 3.1) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 64; i++) {
    const x = 40 + (i * 29) % 300;
    const top = 196 + ((i * 53) % 70);
    const len = 96 + ((i * 71) % 110);
    const sway = Math.sin(state.t * 1.1 + i * 2.3) * 7;
    ctx.strokeStyle = i % 3 ? 'rgba(74,140,74,0.85)' : 'rgba(110,176,92,0.85)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.quadraticCurveTo(x + sway * 0.3, top + len * 0.6, x + sway, top + len);
    ctx.stroke();
  }

  // Dock planks + posts.
  ctx.fillStyle = '#6e4c2c';
  ctx.fillRect(0, y0 - 16, 330, 18);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7d5834' : '#654628';
    ctx.fillRect(i * 38, y0 - 16, 34, 18);
  }
  ctx.fillStyle = '#4c3319';
  for (const x of [26, 150, 288]) ctx.fillRect(x, y0, 18, 92);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (const x of [35, 159, 297]) {
    ctx.beginPath();
    ctx.ellipse(x, y0 + 34, 30, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawLantern(ctx, state, 312, y0 - 74, 0.95);

  // Bucket with the day's catch peeking out, crate, coiled rope.
  ctx.fillStyle = '#8a4a2c';
  ctx.beginPath();
  ctx.moveTo(88, y0 - 52); ctx.lineTo(142, y0 - 52); ctx.lineTo(134, y0 - 14); ctx.lineTo(96, y0 - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a85c36';
  ctx.fillRect(84, y0 - 58, 62, 9);
  if (state.caughtToday > 0) {
    drawFish(ctx, speciesById('ember-perch'), 116, y0 - 62, 52, 1, { tilt: -0.7, wag: Math.sin(state.t * 7) * 0.5 });
  }
  ctx.fillStyle = '#7d5834';
  ctx.fillRect(158, y0 - 48, 52, 34);
  ctx.strokeStyle = '#54391e';
  ctx.lineWidth = 3;
  ctx.strokeRect(158, y0 - 48, 52, 34);
  ctx.beginPath(); ctx.moveTo(158, y0 - 48); ctx.lineTo(210, y0 - 14); ctx.stroke();
  ctx.strokeStyle = '#c8a86a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(248, y0 - 22, 24, 8, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(248, y0 - 28, 18, 6, 0, 0, Math.PI * 2); ctx.stroke();

  drawAngler(ctx, state);
}

function drawAngler(ctx, state) {
  const x = 238;
  const feetY = STAGE_H * WATER_Y - 16;
  const lean = state.phase === 'reel' ? -0.1 - Math.min(0.12, state.tension / 700)
    : state.phase === 'charge' ? 0.08 : 0.02;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(lean);
  // Legs + boots.
  ctx.strokeStyle = '#3c4a5c';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(-14, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -78); ctx.lineTo(20, -8); ctx.stroke();
  ctx.fillStyle = '#2c2016';
  rr(ctx, -30, -14, 30, 13, 5); ctx.fill();
  rr(ctx, 8, -14, 32, 13, 5); ctx.fill();
  // Torso: teal jacket, cream shirt, orange scarf.
  ctx.fillStyle = '#1f7a72';
  rr(ctx, -27, -152, 56, 82, 18); ctx.fill();
  ctx.fillStyle = '#f2e6cc';
  ctx.beginPath();
  ctx.moveTo(-8, -150); ctx.lineTo(16, -150); ctx.lineTo(8, -96); ctx.lineTo(-4, -96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8842c';
  rr(ctx, -20, -158, 44, 15, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -146); ctx.lineTo(-30, -104 + Math.sin(state.t * 3) * 4); ctx.lineTo(-8, -108);
  ctx.closePath(); ctx.fill();
  // Head, hair, wide-brim hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(4, -176, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2c18';
  ctx.beginPath(); ctx.arc(-4, -184, 22, Math.PI * 0.9, Math.PI * 1.9); ctx.fill();
  ctx.fillStyle = '#d8a94e';
  ctx.beginPath(); ctx.ellipse(4, -192, 42, 10, -0.06, 0, Math.PI * 2); ctx.fill();
  rr(ctx, -20, -218, 48, 28, 10); ctx.fill();
  ctx.fillStyle = '#b34a12';
  ctx.fillRect(-20, -198, 48, 8);
  // Face: eye + grin (strained while reeling hard).
  ctx.fillStyle = '#241812';
  ctx.beginPath(); ctx.arc(16, -176, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5636';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (state.phase === 'reel' && state.tension > 55) {
    ctx.moveTo(12, -160); ctx.lineTo(24, -162);
  } else {
    ctx.arc(14, -166, 8, 0.15 * Math.PI, 0.75 * Math.PI);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,120,90,0.55)';
  ctx.beginPath(); ctx.arc(8, -166, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Arms + rod (drawn unrotated so the tip math stays honest).
  const tip = rodTip(state);
  const handX = x + 34, handY = feetY - 118;
  ctx.strokeStyle = '#1f7a72';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 16, feetY - 138); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 12, feetY - 132); ctx.lineTo(handX - 22, handY + 22); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(handX, handY, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(handX - 22, handY + 22, 8.5, 0, Math.PI * 2); ctx.fill();
  // Rod: cork handle, then a bending blank to the tip.
  ctx.strokeStyle = '#8a5a30';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(handX - 34, handY + 34); ctx.lineTo(handX + 8, handY - 6); ctx.stroke();
  const rodColor = ['#a8763e', '#7d4c26', '#2c3440', '#5a3a72'][state.rodTier];
  ctx.strokeStyle = rodColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(handX + 84, handY - 96 - tip.bend * 30, tip.x, tip.y);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(handX + 52, handY - 58 - tip.bend * 16);
  ctx.quadraticCurveTo(handX + 100, handY - 104 - tip.bend * 34, tip.x, tip.y);
  ctx.stroke();
  // Reel drum.
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath(); ctx.arc(handX - 8, handY + 16, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c6470';
  ctx.beginPath(); ctx.arc(handX - 8, handY + 16, 5, 0, Math.PI * 2); ctx.fill();
}

// ---------------------------------------------------------------- line/fish

function hookedFishPos(state) {
  const h = state.hooked;
  const x = (0.3 + h.distance * 0.44) * STAGE_W;
  const leapArc = Math.sin(Math.min(1, h.leap) * Math.PI);
  const y = STAGE_H * WATER_Y + 66 - leapArc * 168 - h.thrash * 26;
  return { x, y, leapArc };
}

function drawLineAndFish(ctx, state) {
  const tip = rodTip(state);
  const y0 = STAGE_H * WATER_Y;

  // The approaching shadow while waiting / biting.
  if (state.shadowFish && ['wait', 'bite'].includes(state.phase)) {
    const sf = state.shadowFish;
    const species = speciesById(sf.speciesId);
    const wag = Math.sin(state.t * 6) * 0.7;
    drawFish(ctx, species, sf.x * STAGE_W, sf.y * STAGE_H, 150, sf.x < state.bobber.x ? 1 : -1,
      { shadow: true, alpha: 0.34 + sf.approach * 0.3, wag });
    if (state.phase === 'bite') {
      // The fish breaks the surface at the bobber, mouth open.
      drawFish(ctx, species, state.bobber.x * STAGE_W + 44, y0 - 14, 216, -1,
        { tilt: 0.42, wag, mouthOpen: true });
      splash(ctx, state, state.bobber.x * STAGE_W, y0 + 4, 1.3);
    }
  }

  let end = null;
  if (state.phase === 'fly') {
    end = { x: state.lure.x * STAGE_W, y: state.lure.y * STAGE_H };
  } else if (['wait', 'bite'].includes(state.phase)) {
    end = { x: state.bobber.x * STAGE_W, y: y0 + state.bobber.dip * 16 + Math.sin(state.t * 2.4) * 3 };
  } else if (state.phase === 'reel' && state.hooked) {
    const pos = hookedFishPos(state);
    end = { x: pos.x + 58, y: pos.y - 6 };
  }

  if (end) {
    // Line: taut and straight under tension, sagging when slack.
    const taut = state.phase === 'reel' ? Math.min(1, state.tension / 80) : 0.25;
    const sag = (1 - taut) * 90;
    ctx.strokeStyle = state.phase === 'reel' && state.tension > line(state).tensionCap * 0.82
      ? 'rgba(255,90,70,0.95)' : 'rgba(245,250,255,0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag * 0.4, end.x, end.y);
    ctx.stroke();
  }

  if (state.phase === 'fly') {
    ctx.fillStyle = '#d84a3a';
    ctx.beginPath(); ctx.arc(end.x, end.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(end.x, end.y - 4, 5, 0, Math.PI * 2); ctx.fill();
  }

  if (['wait', 'bite'].includes(state.phase)) {
    // Bobber: red/white, dipping with nibbles, slammed under on the bite.
    const bx = state.bobber.x * STAGE_W;
    const by = y0 + state.bobber.dip * 16 + Math.sin(state.t * 2.4) * 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(bx, y0 + 6, 30 + state.bobber.dip * 22, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d84a3a';
    ctx.beginPath(); ctx.arc(bx, by, 13, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(bx - 2.5, by - 30, 5, 20);
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.arc(bx, by - 33, 6, 0, Math.PI * 2); ctx.fill();
    if (state.phase === 'bite') {
      // The read: a huge "!" the player must answer.
      const pulse = 1 + Math.sin(state.t * 14) * 0.12;
      ctx.save();
      ctx.translate(bx, by - 108);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd94a';
      ctx.strokeStyle = '#7a2d08';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      outlinedText(ctx, '!', 0, 4, 64, '#c22e12');
      ctx.restore();
    }
  }

  if (state.phase === 'reel' && state.hooked) {
    const h = state.hooked;
    const species = speciesById(h.speciesId);
    const pos = hookedFishPos(state);
    const size = 150 + h.kg * 26;
    const wag = Math.sin(state.t * (h.surge > 0 ? 16 : 9)) * (0.5 + h.thrash * 0.6);
    if (pos.leapArc > 0.25) {
      splash(ctx, state, pos.x, y0 + 6, 1.5);
      // Droplet trail under the leaping fish.
      ctx.fillStyle = 'rgba(220,242,255,0.85)';
      for (let i = 0; i < 16; i++) {
        const dx = Math.sin(i * 47.3) * 66;
        const dy = ((i * 31) % 90) + Math.sin(state.t * 8 + i) * 5;
        ctx.beginPath();
        ctx.arc(pos.x + dx, pos.y + 40 + dy, 2.6 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(pos.x, y0 + 8, size * 0.42, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFish(ctx, species, pos.x, pos.y, size, -1,
      { tilt: -0.32 * pos.leapArc + h.thrash * 0.14, wag, mouthOpen: true });
    // Nameplate over the fight.
    const label = species.name + ' · ' + h.kg.toFixed(1) + ' kg';
    ctx.font = 'bold 23px Verdana, sans-serif';
    const tw = ctx.measureText(label).width + 34;
    panel(ctx, pos.x - tw / 2, pos.y - size * 0.42 - 62, tw, 42, 'rgba(13,32,44,0.82)');
    text(ctx, label, pos.x, pos.y - size * 0.42 - 40, 23, '#ffe9b0', 'center');
  }

  // Particles (splash bursts, catch confetti).
  for (const p of state.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 1.6);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x * STAGE_W, p.y * STAGE_H, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function splash(ctx, state, x, y, scale) {
  ctx.fillStyle = 'rgba(230,248,255,0.9)';
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI - Math.PI;
    const r = (26 + ((i * 37) % 44)) * scale;
    const px = x + Math.cos(a) * r * 1.5;
    const py = y + Math.sin(a) * r * 0.72 - Math.abs(Math.sin(state.t * 7 + i)) * 9;
    ctx.beginPath();
    ctx.arc(px, py, 2.4 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 76 * scale, 15 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// ---------------------------------------------------------------- HUD

function drawHud(ctx, state) {
  panel(ctx, 12, 10, STAGE_W - 24, 54, 'rgba(10,26,38,0.86)');
  const phase = dayPhase(state);
  text(ctx, 'GLOWFIN HOLLOW', 30, 37, 24, '#ffd98a', 'left', 'bold', 'Georgia, serif');
  text(ctx, 'Day ' + state.day + '  ·  ' + formatClock(state.hour) + ' ' + phase.label, 308, 37, 21, '#eaf4fa');
  text(ctx, spotById(state.spotId).name, 640, 37, 21, '#a8dcb8');
  text(ctx, 'Caught ' + state.caughtToday, 846, 37, 22, '#eaf4fa');
  // Coin purse.
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.arc(1012, 37, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.beginPath(); ctx.arc(1012, 37, 9, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'c', 1012, 38, 13, '#ffe98a', 'center');
  text(ctx, String(state.coins), 1034, 37, 24, '#ffe98a');
  text(ctx, 'Day worth ' + state.dayCoins + 'c', 1252, 37, 21, '#ffd98a', 'right');
}

function drawLogPanel(ctx, state) {
  const x = 992, y = 76, w = 276, h = 512;
  panel(ctx, x, y, w, h);
  text(ctx, 'DAY LOG', x + 20, y + 34, 25, '#ffd98a', 'left', 'bold', 'Georgia, serif');
  text(ctx, state.caughtToday + ' fish', x + w - 18, y + 34, 20, '#a8dcb8', 'right');
  ctx.strokeStyle = 'rgba(255,217,160,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 18, y + 56); ctx.lineTo(x + w - 18, y + 56); ctx.stroke();

  const rows = logRows(state.dayLog);
  if (rows.length === 0) {
    text(ctx, 'Nothing logged yet.', x + 20, y + 92, 19, '#c8d8e2');
    text(ctx, 'First cast sets the day.', x + 20, y + 120, 17, '#8fa8b8', 'left', 'normal');
  }
  rows.slice(0, 7).forEach((row, i) => {
    const ry = y + 92 + i * 52;
    drawFish(ctx, row.species, x + 48, ry, 54, 1, {});
    text(ctx, row.species.name, x + 84, ry - 11, 16.5, '#f2f7fa');
    text(ctx, '×' + row.count + '  best ' + row.bestKg.toFixed(1) + 'kg', x + 84, ry + 13, 14.5, '#9fc0d0', 'left', 'normal');
    text(ctx, row.coins + 'c', x + w - 16, ry, 19, '#ffe98a', 'right');
  });

  const fy = y + h - 108;
  ctx.beginPath(); ctx.moveTo(x + 18, fy); ctx.lineTo(x + w - 18, fy); ctx.stroke();
  text(ctx, 'Day worth', x + 20, fy + 30, 20, '#c8d8e2');
  text(ctx, state.dayCoins + ' coins', x + w - 18, fy + 30, 23, '#ffe98a', 'right');
  text(ctx, 'Best fish', x + 20, fy + 64, 18, '#c8d8e2');
  text(ctx, state.bestTodayKg ? state.bestTodayKg.toFixed(1) + ' kg' : '—', x + w - 18, fy + 64, 20, '#eaf4fa', 'right');
  text(ctx, rod(state).name + ' · ' + line(state).name, x + 20, fy + 94, 15, '#8fa8b8', 'left', 'normal');
}

function drawPromptBar(ctx, state) {
  panel(ctx, 12, STAGE_H - 72, STAGE_W - 24, 60, 'rgba(10,26,38,0.9)');
  const prompts = {
    title: 'SPACE / click — start the day',
    aim: 'Hold SPACE to charge the cast · 1–4 spot · Q bait · B shop · L log',
    charge: 'Release SPACE to cast — far water holds heavier fish',
    fly: '…',
    wait: 'Watch the bobber. Nibbles lie — strike only on the "!"',
    bite: 'BITE! SPACE now!',
    reel: state.hooked && state.hooked.surge > 0
      ? 'SURGE! Release to ease off — tension snaps the line'
      : 'Hold SPACE to reel · release to ease tension',
    catch: 'SPACE — log it and cast again · B shop',
    shop: '↑↓ choose · ENTER buy/equip · ESC back to the water',
    log: 'ESC — back to the water',
    dayend: 'SPACE — sleep, then fish a new day',
  };
  text(ctx, prompts[state.phase] || '', 34, STAGE_H - 42, 23, '#f2f7fa');
  text(ctx, bait(state).name, STAGE_W - 34, STAGE_H - 42, 20, '#a8dcb8', 'right');
}

function drawMeter(ctx, x, y, w, label, value, cap, zones) {
  panel(ctx, x, y, w, 64, 'rgba(10,26,38,0.88)');
  text(ctx, label, x + 18, y + 20, 18, '#ffd98a');
  const bx = x + 18, bw = w - 36, by = y + 36, bh = 16;
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(bx + (from / 120) * bw, by, ((to - from) / 120) * bw, bh);
  }
  if (cap) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx + (cap / 120) * bw - 2, by - 5, 4, bh + 10);
    text(ctx, 'snap', bx + (cap / 120) * bw, y + 20, 14, '#ff9a8a', 'center');
  }
  const nx = bx + Math.min(120, value) / 120 * bw;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, by - 7); ctx.lineTo(nx - 8, by - 18); ctx.lineTo(nx + 8, by - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, by - 4, 4, bh + 8);
}

function drawSpotChips(ctx, state) {
  SPOTS.forEach((spot, i) => {
    const x = 16 + i * 196, y = STAGE_H - 136, w = 184, h = 50;
    const active = state.spotId === spot.id;
    panel(ctx, x, y, w, h, active ? 'rgba(31,122,114,0.94)' : 'rgba(10,26,38,0.82)');
    text(ctx, (i + 1) + ' ' + spot.name, x + w / 2, y + 18, 18, active ? '#ffffff' : '#c8d8e2', 'center');
    text(ctx, spot.depth + ' water', x + w / 2, y + 38, 14, active ? '#c8f0e2' : '#7d97a8', 'center', 'normal');
  });
  // Bait + shop + log chips on the right of the spot row.
  const chips = [
    { label: 'Q ' + bait(state).name, x: 812 },
    { label: 'B Tackle shop', x: 1000 },
  ];
  for (const chip of chips) {
    panel(ctx, chip.x, STAGE_H - 136, 180, 50, 'rgba(10,26,38,0.82)');
    text(ctx, chip.label, chip.x + 90, STAGE_H - 111, 17, '#ffe9b0', 'center');
  }
}

export function clickZones(state) {
  const zones = [];
  if (['aim', 'charge'].includes(state.phase)) {
    SPOTS.forEach((spot, i) => {
      zones.push({ id: 'spot:' + spot.id, x: 16 + i * 196, y: STAGE_H - 136, w: 184, h: 50 });
    });
    zones.push({ id: 'bait', x: 812, y: STAGE_H - 136, w: 180, h: 50 });
    zones.push({ id: 'shop', x: 1000, y: STAGE_H - 136, w: 180, h: 50 });
  }
  if (state.phase === 'shop') {
    shopItems(state).forEach((item, i) => {
      zones.push({ id: 'buy:' + i, x: 668, y: 168 + i * 62, w: 548, h: 56 });
    });
    zones.push({ id: 'close', x: 1076, y: 96, w: 140, h: 48 });
  }
  if (state.phase === 'log' || state.phase === 'dayend') {
    zones.push({ id: 'close', x: 1076, y: 96, w: 140, h: 48 });
  }
  return zones;
}

// ---------------------------------------------------------------- overlays

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,20,32,0.34)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  outlinedText(ctx, 'GLOWFIN HOLLOW', STAGE_W / 2, 168, 92, '#ffe9b0');
  outlinedText(ctx, 'one day · four spots · ten fish · a line that can snap', STAGE_W / 2, 232, 30, '#eaf4fa');
  panel(ctx, STAGE_W / 2 - 400, 286, 800, 238);
  const lines = [
    ['Hold SPACE', 'charge the cast — far water, heavier fish'],
    ['Wait for the "!"', 'nibbles lie; strike only on the real bite'],
    ['Hold / release', 'reel in, but ease off when the fish surges'],
    ['Sell the day', 'log every catch, buy better rod, line and bait'],
  ];
  lines.forEach(([a, b], i) => {
    text(ctx, a, STAGE_W / 2 - 360, 332 + i * 48, 24, '#ffd98a');
    text(ctx, b, STAGE_W / 2 - 92, 332 + i * 48, 22, '#eaf4fa', 'left', 'normal');
  });
  const pulse = 0.75 + Math.sin(state.t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'Press SPACE to start fishing', STAGE_W / 2, 588, 38, '#ffffff');
  ctx.globalAlpha = 1;
}

function drawCatchCard(ctx, state) {
  const c = state.lastCatch;
  if (!c) return;
  const species = speciesById(c.speciesId);
  ctx.fillStyle = 'rgba(8,20,32,0.42)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const x = STAGE_W / 2 - 330, y = 118, w = 660, h = 452;
  panel(ctx, x, y, w, h, 'rgba(16,42,56,0.96)');
  text(ctx, c.isRecord ? 'NEW RECORD CATCH!' : 'CAUGHT!', STAGE_W / 2, y + 46, 34, '#ffd94a', 'center', 'bold', 'Georgia, serif');
  // Sunburst behind the fish.
  ctx.save();
  ctx.translate(STAGE_W / 2, y + 196);
  ctx.fillStyle = 'rgba(255,217,138,0.16)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(210, -26); ctx.lineTo(210, 26);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawFish(ctx, species, STAGE_W / 2, y + 196, 380, 1, { wag: Math.sin(state.t * 6) * 0.5, mouthOpen: true });
  outlinedText(ctx, species.name, STAGE_W / 2, y + 316, 46, '#ffffff');
  text(ctx, rarityStars(species.rarity) + '   ' + c.kg.toFixed(1) + ' kg   ·   +' + c.coins + ' coins',
    STAGE_W / 2, y + 360, 27, '#ffe98a', 'center');
  text(ctx, species.note, STAGE_W / 2, y + 400, 19, '#c8d8e2', 'center', 'normal');
  text(ctx, 'Logged: ' + state.log[c.speciesId].count + ' × ' + species.name + ' all-time · day worth ' + state.dayCoins + 'c',
    STAGE_W / 2, y + 432, 18, '#a8dcb8', 'center');
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(8,20,32,0.55)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  // Left: the logbook — what the day was worth.
  panel(ctx, 44, 84, 576, 552, 'rgba(16,42,56,0.96)');
  text(ctx, 'LOGBOOK — DAY ' + state.day, 76, 126, 30, '#ffd98a', 'left', 'bold', 'Georgia, serif');
  const rows = logRows(state.dayLog);
  if (rows.length === 0) text(ctx, 'No fish yet today.', 76, 180, 21, '#c8d8e2');
  rows.slice(0, 8).forEach((row, i) => {
    const ry = 182 + i * 50;
    drawFish(ctx, row.species, 122, ry, 78, 1, {});
    text(ctx, row.species.name, 176, ry - 11, 21, '#f2f7fa');
    text(ctx, '×' + row.count + ' · best ' + row.bestKg.toFixed(1) + ' kg · ' + rarityStars(row.species.rarity),
      176, ry + 14, 16, '#9fc0d0', 'left', 'normal');
    text(ctx, row.coins + 'c', 588, ry, 22, '#ffe98a', 'right');
  });
  ctx.strokeStyle = 'rgba(255,217,160,0.4)';
  ctx.beginPath(); ctx.moveTo(76, 580); ctx.lineTo(588, 580); ctx.stroke();
  text(ctx, 'Day worth', 76, 608, 23, '#c8d8e2');
  text(ctx, state.dayCoins + ' coins · ' + state.caughtToday + ' fish · best ' + state.bestTodayKg.toFixed(1) + ' kg',
    588, 608, 23, '#ffe98a', 'right');

  // Right: tackle shop.
  panel(ctx, 648, 84, 588, 552, 'rgba(24,36,52,0.96)');
  text(ctx, 'TACKLE SHOP', 680, 126, 30, '#ffd98a', 'left', 'bold', 'Georgia, serif');
  text(ctx, state.coins + ' coins', 1204, 126, 24, '#ffe98a', 'right');
  shopItems(state).forEach((item, i) => {
    const y = 168 + i * 62;
    const selected = state.shopIndex === i;
    panel(ctx, 668, y, 548, 56, selected ? 'rgba(31,122,114,0.95)' : 'rgba(255,255,255,0.07)');
    text(ctx, item.name, 692, y + 20, 21, item.owned ? '#a8dcb8' : '#ffffff');
    text(ctx, item.blurb, 692, y + 42, 15, '#b8ccd8', 'left', 'normal');
    text(ctx, item.owned ? (item.kind === 'bait' && state.baitId === item.id ? 'IN USE' : 'OWNED') : item.cost + 'c',
      1192, y + 28, 21, item.owned ? '#a8dcb8' : (state.coins >= item.cost ? '#ffe98a' : '#ff9a8a'), 'right');
  });
  text(ctx, 'Gear changes the cast: rod = reach + reel speed,', 680, 600, 17, '#9fc0d0', 'left', 'normal');
  text(ctx, 'line = tension cap, bait = bite speed + rare fish.', 680, 622, 17, '#9fc0d0', 'left', 'normal');
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(6,14,26,0.62)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  panel(ctx, STAGE_W / 2 - 380, 96, 760, 500, 'rgba(16,42,56,0.97)');
  outlinedText(ctx, 'Lanterns out — day ' + state.day + ' done', STAGE_W / 2, 152, 40, '#ffe9b0');
  const rows = logRows(state.dayLog);
  rows.slice(0, 6).forEach((row, i) => {
    const ry = 216 + i * 48;
    drawFish(ctx, row.species, STAGE_W / 2 - 270, ry, 76, 1, {});
    text(ctx, row.species.name + ' ×' + row.count, STAGE_W / 2 - 216, ry, 22, '#f2f7fa');
    text(ctx, row.coins + 'c', STAGE_W / 2 + 300, ry, 22, '#ffe98a', 'right');
  });
  if (rows.length === 0) text(ctx, 'An empty creel. The fish keep their secrets.', STAGE_W / 2, 240, 23, '#c8d8e2', 'center');
  ctx.strokeStyle = 'rgba(255,217,160,0.4)';
  ctx.beginPath(); ctx.moveTo(STAGE_W / 2 - 320, 512); ctx.lineTo(STAGE_W / 2 + 320, 512); ctx.stroke();
  text(ctx, 'Day worth ' + state.dayCoins + ' coins · ' + state.caughtToday + ' caught · '
    + state.escapedToday + ' escaped · purse ' + state.coins + 'c',
    STAGE_W / 2, 542, 23, '#ffe98a', 'center');
  text(ctx, 'All-time: ' + totalCaught(state.log) + ' fish · ' + state.lifetimeCoins + ' coins earned',
    STAGE_W / 2, 574, 19, '#9fc0d0', 'center', 'normal');
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(8,20,32,0.6)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  panel(ctx, STAGE_W / 2 - 420, 92, 840, 520, 'rgba(16,42,56,0.97)');
  text(ctx, 'HOW TO FISH GLOWFIN HOLLOW', STAGE_W / 2, 140, 32, '#ffd98a', 'center', 'bold', 'Georgia, serif');
  const lines = [
    'Spots and hours matter: dawn pike in the reeds, night eels',
    'at the rocks, the Crown Sturgeon deep at first and last light.',
    '',
    'SPACE / mouse hold — charge, cast, hook, reel (context button)',
    '1–4 or ←→ — choose spot      Q — change bait',
    'B — tackle shop      L — logbook      H — this help      M — mute',
    '',
    'Nibbles dip the bobber a little. The real bite slams it under',
    'with a "!". Strike then, never before.',
    '',
    'Reeling builds tension. Fish surge — release through the surge',
    'or the line snaps at the white mark. Better gear, bigger fish.',
  ];
  lines.forEach((l, i) => {
    text(ctx, l, STAGE_W / 2, 192 + i * 36, 21, '#eaf4fa', 'center', 'normal');
  });
}

// ---------------------------------------------------------------- main

export function drawScene(ctx, state, w, h) {
  ctx.save();
  ctx.scale(w / STAGE_W, h / STAGE_H);
  drawSky(ctx, state);
  drawHills(ctx, state);
  drawWater(ctx, state);
  drawSpotScenery(ctx, state);
  drawDockAndAngler(ctx, state);
  drawLineAndFish(ctx, state);

  if (state.flash > 0) {
    ctx.fillStyle = 'rgba(255,246,210,' + (state.flash * 0.35).toFixed(3) + ')';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }

  if (state.phase === 'title') {
    drawTitle(ctx, state);
  } else {
    drawHud(ctx, state);
    if (!['shop', 'log', 'dayend', 'catch'].includes(state.phase)) drawLogPanel(ctx, state);
    if (['aim', 'charge'].includes(state.phase)) drawSpotChips(ctx, state);
    if (state.phase === 'charge') {
      drawMeter(ctx, 16, STAGE_H - 216, 560, 'CAST POWER — ' + 'near · mid · far', state.power * 1.2, 0,
        [[0, 50, '#3f9c6e'], [50, 94, '#e8b93a'], [94, 120, '#d84a3a']]);
    }
    if (state.phase === 'reel' && state.hooked) {
      const cap = line(state).tensionCap;
      drawMeter(ctx, 16, STAGE_H - 216, 640,
        'LINE TENSION' + (state.hooked.surge > 0 ? ' — SURGE! EASE OFF!' : ''),
        state.tension, cap,
        [[0, cap * 0.55, '#3f9c6e'], [cap * 0.55, cap * 0.85, '#e8b93a'], [cap * 0.85, 120, '#d84a3a']]);
      // Fish stamina under the tension meter.
      panel(ctx, 16, STAGE_H - 216 + 72, 640, 40, 'rgba(10,26,38,0.85)');
      text(ctx, 'FISH STAMINA', 34, STAGE_H - 216 + 92, 16, '#a8dcb8');
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(190, STAGE_H - 216 + 84, 440, 15);
      ctx.fillStyle = '#7fd8a8';
      ctx.fillRect(190, STAGE_H - 216 + 84, 440 * Math.max(0, state.hooked.stamina), 15);
    }
    if (state.phase === 'bite') {
      // Shrinking bite-window bar.
      const bw = 420 * Math.max(0, state.biteWindow / 0.95);
      panel(ctx, STAGE_W / 2 - 240, STAGE_H - 210, 480, 52, 'rgba(90,26,10,0.92)');
      text(ctx, 'HOOK IT!', STAGE_W / 2, STAGE_H - 192, 24, '#ffd94a', 'center');
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(STAGE_W / 2 - 210, STAGE_H - 176, bw, 10);
    }
    if (state.message && state.t < state.messageUntil && !['shop', 'log', 'dayend'].includes(state.phase)) {
      ctx.font = 'bold 25px Verdana, sans-serif';
      const tw = Math.min(920, ctx.measureText(state.message).width + 48);
      panel(ctx, 480 - tw / 2, 76, tw, 52, 'rgba(10,26,38,0.88)');
      text(ctx, state.message, 480, 103, 25, '#ffe9b0', 'center');
    }
    if (state.phase === 'catch') drawCatchCard(ctx, state);
    if (state.phase === 'shop' || state.phase === 'log') drawShop(ctx, state);
    if (state.phase === 'dayend') drawDayEnd(ctx, state);
    if (state.showHelp) drawHelp(ctx, state);
    drawPromptBar(ctx, state);
  }
  ctx.restore();
}
