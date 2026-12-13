// shots.mjs — renders the game's own draw code headlessly for screenshots.
// NOT shipped in game/ and never imported by main.ts; it only poses real
// game states (state.js shotState) through the real renderer (render.js)
// onto an @napi-rs/canvas surface and writes JPEGs into screenshots/.
//
//   node tools/shots.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const require = createRequire(import.meta.url);

// @napi-rs/canvas lives in the shared make.fun tools install.
const { createCanvas } = require(join(root, '..', '..', 'tools', 'node_modules', '@napi-rs', 'canvas'));

const { shotState } = await import(join(root, 'game', 'src', 'state.js'));
const { drawScene } = await import(join(root, 'game', 'src', 'render.js'));

const SCENES = [
  ['1-cover.jpg', 'cover'],
  ['2-bite.jpg', 'bite'],
  ['3-shop-log.jpg', 'shop'],
  ['4-dawn-reeds.jpg', 'dawn'],
];

mkdirSync(join(root, 'screenshots'), { recursive: true });
for (const [file, scene] of SCENES) {
  const canvas = createCanvas(1280, 720);
  const ctx = canvas.getContext('2d');
  drawScene(ctx, shotState(scene), 1280, 720);
  const jpeg = canvas.toBuffer('image/jpeg', 86);
  writeFileSync(join(root, 'screenshots', file), jpeg);
  console.log(file, jpeg.length, 'bytes');
}
