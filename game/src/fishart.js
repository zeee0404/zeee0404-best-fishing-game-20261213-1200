// fishart.js — every fish drawn from code, species by species.
// One entry point: drawFish(ctx, species, x, y, length, dir, opts).
// Shapes differ (round perch, eel ribbon, flat bream, spiky thornback,
// armoured sturgeon) and so do patterns (stripes, spots, glow, scales),
// so a catch reads as its species at a glance, even shrunk.

function bodyPath(ctx, shape, L, H) {
  ctx.beginPath();
  if (shape === 'eel') {
    // A long ribbon with a gentle S.
    ctx.moveTo(-L * 0.5, 0);
    ctx.bezierCurveTo(-L * 0.25, -H * 0.9, L * 0.1, H * 0.7, L * 0.5, -H * 0.15);
    ctx.bezierCurveTo(L * 0.2, H * 0.75, -L * 0.2, -H * 0.2, -L * 0.5, H * 0.35);
    ctx.closePath();
  } else if (shape === 'flat') {
    ctx.moveTo(-L * 0.5, 0);
    ctx.bezierCurveTo(-L * 0.3, -H * 0.85, L * 0.25, -H * 0.8, L * 0.5, 0);
    ctx.bezierCurveTo(L * 0.25, H * 0.8, -L * 0.3, H * 0.85, -L * 0.5, 0);
    ctx.closePath();
  } else if (shape === 'round') {
    ctx.moveTo(-L * 0.5, 0);
    ctx.bezierCurveTo(-L * 0.35, -H * 0.62, L * 0.2, -H * 0.58, L * 0.5, -H * 0.05);
    ctx.bezierCurveTo(L * 0.2, H * 0.55, -L * 0.35, H * 0.6, -L * 0.5, 0);
    ctx.closePath();
  } else if (shape === 'sturgeon') {
    ctx.moveTo(-L * 0.52, H * 0.05);
    ctx.bezierCurveTo(-L * 0.3, -H * 0.5, L * 0.15, -H * 0.55, L * 0.42, -H * 0.18);
    ctx.lineTo(L * 0.55, H * 0.02);
    ctx.bezierCurveTo(L * 0.2, H * 0.42, -L * 0.3, H * 0.45, -L * 0.52, H * 0.05);
    ctx.closePath();
  } else {
    // long / spiky: a torpedo.
    ctx.moveTo(-L * 0.5, 0);
    ctx.bezierCurveTo(-L * 0.28, -H * 0.5, L * 0.22, -H * 0.42, L * 0.52, 0);
    ctx.bezierCurveTo(L * 0.22, H * 0.42, -L * 0.28, H * 0.5, -L * 0.5, 0);
    ctx.closePath();
  }
}

function heightFor(shape, L) {
  return { round: 0.52, flat: 0.78, long: 0.34, eel: 0.3, spiky: 0.44, sturgeon: 0.4 }[shape] * L;
}

function drawTail(ctx, species, L, H, wag) {
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const tx = -L * 0.48;
  const sway = wag * H * 0.35;
  if (species.shape === 'eel') {
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - L * 0.22, -H * 0.5 + sway, tx - L * 0.3, sway);
    ctx.quadraticCurveTo(tx - L * 0.22, H * 0.5 + sway, tx, H * 0.2);
  } else if (species.shape === 'sturgeon') {
    // Shark-like tail: big upper lobe.
    ctx.moveTo(tx, -H * 0.1);
    ctx.quadraticCurveTo(tx - L * 0.3, -H * 0.95 + sway, tx - L * 0.34, -H * 0.9 + sway);
    ctx.quadraticCurveTo(tx - L * 0.18, -H * 0.05, tx - L * 0.2, H * 0.55 + sway);
    ctx.quadraticCurveTo(tx - L * 0.08, H * 0.2, tx, H * 0.15);
  } else {
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - L * 0.26, -H * 0.62 + sway, tx - L * 0.3, -H * 0.58 + sway);
    ctx.quadraticCurveTo(tx - L * 0.16, sway * 0.4, tx - L * 0.3, H * 0.58 + sway);
    ctx.quadraticCurveTo(tx - L * 0.26, H * 0.62 + sway, tx, 0);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFins(ctx, species, L, H, wag) {
  ctx.fillStyle = species.fin;
  // Dorsal fin — spiky species get a saw of thorns instead.
  if (species.shape === 'spiky') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const x = -L * 0.32 + i * L * 0.13;
      const top = -H * (0.42 + Math.sin(i * 1.1) * 0.1);
      ctx.moveTo(x, top + H * 0.18);
      ctx.lineTo(x + L * 0.05, top - H * 0.42);
      ctx.lineTo(x + L * 0.11, top + H * 0.18);
    }
    ctx.fill();
  } else if (species.shape !== 'eel') {
    ctx.beginPath();
    ctx.moveTo(-L * 0.18, -H * 0.42);
    ctx.quadraticCurveTo(L * 0.02, -H * 0.95, L * 0.2, -H * 0.4);
    ctx.quadraticCurveTo(0, -H * 0.3, -L * 0.18, -H * 0.42);
    ctx.fill();
  }
  // Pectoral fin, paddling with the wag.
  ctx.save();
  ctx.translate(L * 0.18, H * 0.16);
  ctx.rotate(0.65 + wag * 0.35);
  ctx.beginPath();
  ctx.ellipse(0, H * 0.16, L * 0.055, H * 0.2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPattern(ctx, species, L, H) {
  ctx.save();
  bodyPath(ctx, species.shape, L, H);
  ctx.clip();
  if (species.pattern === 'stripes' || species.pattern === 'bands') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha = 0.55;
    const n = species.pattern === 'stripes' ? 5 : 7;
    for (let i = 0; i < n; i++) {
      const x = -L * 0.42 + (i / n) * L * 0.85;
      ctx.save();
      ctx.translate(x, 0);
      ctx.rotate(0.22);
      ctx.fillRect(-L * 0.035, -H * 0.7, L * 0.07, H * 1.4);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = species.accent;
    const spots = [
      [-0.34, -0.1, 0.07], [-0.18, 0.14, 0.055], [-0.05, -0.18, 0.08],
      [0.1, 0.1, 0.05], [0.24, -0.12, 0.065], [-0.26, 0.22, 0.045],
      [0.02, 0.24, 0.04], [0.34, 0.08, 0.045],
    ];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.arc(sx * L, sy * L, sr * L * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = species.accent;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1, L * 0.012);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = -L * 0.4 + col * L * 0.13 + (row % 2) * L * 0.06;
        const y = -H * 0.32 + row * H * 0.22;
        ctx.beginPath();
        ctx.arc(x, y, L * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // A bright lateral stripe sells salmon / bream / sturgeon.
    ctx.fillStyle = species.accent;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(-L * 0.48, -H * 0.06, L * 0.95, H * 0.12);
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'glow') {
    // Lantern dots along the flank, with a soft halo.
    for (let i = 0; i < 6; i++) {
      const x = -L * 0.4 + i * L * 0.16;
      const y = Math.sin(i * 1.3) * H * 0.18;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, L * 0.09);
      grad.addColorStop(0, 'rgba(255,233,138,0.95)');
      grad.addColorStop(1, 'rgba(255,233,138,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, L * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.arc(x, y, L * 0.022, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Belly light from below.
  const belly = ctx.createLinearGradient(0, -H * 0.5, 0, H * 0.55);
  belly.addColorStop(0, 'rgba(255,255,255,0)');
  belly.addColorStop(1, species.belly);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = belly;
  ctx.fillRect(-L * 0.55, -H * 0.6, L * 1.15, H * 1.25);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawFish(ctx, species, x, y, length, dir, opts) {
  const o = opts || {};
  const wag = o.wag || 0;
  const L = length;
  const H = heightFor(species.shape, L);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir || 1, 1);
  if (o.tilt) ctx.rotate(o.tilt);
  if (o.shadow) {
    // Underwater silhouette: one dark translucent shape, no detail.
    ctx.globalAlpha = o.alpha == null ? 0.4 : o.alpha;
    ctx.fillStyle = o.shadowColor || '#0a2436';
    drawTail(ctx, { ...species, fin: o.shadowColor || '#0a2436' }, L, H, wag);
    bodyPath(ctx, species.shape, L, H);
    ctx.fill();
    ctx.restore();
    return;
  }
  drawTail(ctx, species, L, H, wag);
  const grad = ctx.createLinearGradient(0, -H * 0.55, 0, H * 0.55);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.75, species.body);
  grad.addColorStop(1, species.belly);
  bodyPath(ctx, species.shape, L, H);
  ctx.fillStyle = grad;
  ctx.fill();
  drawPattern(ctx, species, L, H);
  drawFins(ctx, species, L, H, wag);
  // Gill curve.
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = Math.max(1.2, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.34, -1.1, 1.1);
  ctx.stroke();
  // Mouth — open when hooked or biting.
  ctx.strokeStyle = 'rgba(30,16,8,0.85)';
  ctx.lineWidth = Math.max(1.4, L * 0.016);
  ctx.beginPath();
  if (o.mouthOpen) {
    ctx.ellipse(L * 0.48, H * 0.08, L * 0.028, H * 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#5a2430';
    ctx.fill();
  } else {
    ctx.moveTo(L * 0.52, H * 0.05);
    ctx.quadraticCurveTo(L * 0.42, H * 0.14, L * 0.36, H * 0.1);
    ctx.stroke();
  }
  // Catfish whiskers / sturgeon barbels.
  if (species.id === 'velvet-catfish' || species.shape === 'sturgeon') {
    ctx.strokeStyle = species.accent;
    ctx.lineWidth = Math.max(1.2, L * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.48, H * 0.12);
      ctx.quadraticCurveTo(L * 0.62, H * (0.12 + s * 0.22), L * 0.7, H * (0.05 + s * 0.34));
      ctx.stroke();
    }
  }
  // Eye with a highlight — the fish is looking at you.
  const eyeX = L * 0.36;
  const eyeY = -H * 0.14;
  const eyeR = Math.max(2.2, L * 0.032);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR * 1.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.5, eyeY - eyeR * 0.3, eyeR * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
