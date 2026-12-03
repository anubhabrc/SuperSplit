import { FishSchool } from './school.js';

// Pixel artwork, continuous positions: the sprites keep their blocky silhouettes
// while the native-resolution canvas lets them glide and rotate between pixels.
const panel = document.querySelector('.pond-panel');
const canvas = document.querySelector('#pond');
const button = document.querySelector('#motion-toggle');
const ctx = canvas.getContext('2d', { alpha: false });
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const STEP = 1 / 120;
const ART_PIXEL = 1.65;
const FRAME_COUNT = 32;
const TAU = Math.PI * 2;
let width = 1, height = 1, resolution = 1;
let school, water, frame = 0, previousTime = null, accumulator = 0;
let paused = motionQuery.matches, inView = true;
const ripples = [];

function makeSprite(phase) {
  const sprite = document.createElement('canvas');
  sprite.width = 24; sprite.height = 14;
  const spriteCtx = sprite.getContext('2d');
  for (let py = 0; py < sprite.height; py++) {
    for (let px = 0; px < sprite.width; px++) {
      const x = px - 12, y = py - 7;
      const bend = Math.sin(phase + x * .32) * Math.max(0, (3 - x) / 11) ** 2 * .9;
      const dy = y - bend;
      const half = x > 3 ? (7 - x) * .37 : x < -2 ? Math.max(.25, (x + 7) * .3) : 1.45;
      const body = x >= -6 && x <= 7 && Math.abs(dy) <= half;
      const tail = x < -5 && x >= -9 && Math.abs(dy) <= (-5 - x) * .7 + .3
        && Math.abs(dy) >= Math.max(0, (-7 - x) * .8);
      const fin = x > -2 && x < 1 && Math.abs(dy) < 2.1;
      if (!body && !tail && !fin) continue;
      spriteCtx.globalAlpha = body || tail ? 1 : .38;
      spriteCtx.fillStyle = dy > .6 ? '#bfdfeb' : '#f0f6ef';
      spriteCtx.fillRect(px, py, 1, 1);
    }
  }
  return sprite;
}
const sprites = Array.from({ length: FRAME_COUNT }, (_, i) => makeSprite(i / FRAME_COUNT * TAU));

function makeWater() {
  water = document.createElement('canvas');
  water.width = Math.ceil(width / 2.15);
  water.height = Math.ceil(height / 2.15);
  const waterCtx = water.getContext('2d');
  const image = waterCtx.createImageData(water.width, water.height);
  let seed = 2811;
  for (let y = 0; y < water.height; y++) {
    for (let x = 0; x < water.width; x++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const grain = (seed / 4294967296 - .5) * 8;
      const wave = Math.sin(x / 53 + y / 72) * 1.7 + Math.sin(x / 31 - y / 49) * 1.2;
      const light = Math.max(0, 1 - Math.hypot((x - water.width * .7) / water.width, (y - water.height * .2) / water.height)) * 8;
      const i = (y * water.width + x) * 4;
      image.data[i] = 7 + wave + grain * .35;
      image.data[i + 1] = 103 + wave + grain + light;
      image.data[i + 2] = 180 + wave + grain + light;
      image.data[i + 3] = 255;
    }
  }
  waterCtx.putImageData(image, 0, 0);
}

function measure() {
  const bounds = panel.getBoundingClientRect();
  const nextWidth = Math.max(1, bounds.width), nextHeight = Math.max(1, bounds.height);
  const nextResolution = Math.min(devicePixelRatio || 1, 2);
  if (school && width === nextWidth && height === nextHeight && resolution === nextResolution) return;
  width = nextWidth; height = nextHeight; resolution = nextResolution;
  canvas.width = Math.round(width * resolution);
  canvas.height = Math.round(height * resolution);
  if (school) school.resize(width, height);
  else school = new FishSchool(width, height);
  makeWater();
  draw(accumulator / STEP);
}

function draw(alpha) {
  if (!school || !water) return;
  ctx.setTransform(resolution, 0, 0, resolution, 0, 0);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(water, 0, 0, width, height);
  const time = school.time + accumulator;
  ctx.fillStyle = '#c0e5f0';
  ctx.globalAlpha = .055;
  for (let i = 0; i < 42; i++) {
    const x = ((i * 153.3 + Math.sin(time * .12 + i) * 15) % width + width) % width;
    const y = ((i * 94.3 + time) % height + height) % height;
    ctx.fillRect(x, y, i % 3 + 1.5, 1);
  }
  for (const f of school.fish) {
    const x = f.previousX + (f.x - f.previousX) * alpha;
    const y = f.previousY + (f.y - f.previousY) * alpha;
    const turn = Math.atan2(Math.sin(f.heading - f.previousHeading), Math.cos(f.heading - f.previousHeading));
    const heading = f.previousHeading + turn * alpha;
    const phase = f.previousSwimPhase + (f.swimPhase - f.previousSwimPhase) * alpha;
    const pose = ((phase / TAU * FRAME_COUNT) % FRAME_COUNT + FRAME_COUNT) % FRAME_COUNT;
    const first = Math.floor(pose), mix = pose - first;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.scale(ART_PIXEL * f.size, ART_PIXEL * f.size);
    // Blend adjacent tail poses instead of popping between animation frames.
    ctx.globalAlpha = f.opacity * (1 - mix) / (1 - f.opacity * mix);
    ctx.drawImage(sprites[first], -12, -7);
    ctx.globalAlpha = f.opacity * mix;
    ctx.drawImage(sprites[(first + 1) % FRAME_COUNT], -12, -7);
    ctx.restore();
  }
  ctx.strokeStyle = '#d4edf2';
  ctx.lineWidth = .8;
  for (const ripple of ripples) {
    const radius = 6 + ripple.age * 32;
    ctx.globalAlpha = Math.max(0, .16 * (1 - ripple.age / 2.5));
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, radius, radius * .88, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function animate(now) {
  frame = 0;
  if (paused || document.hidden || !inView) { previousTime = null; return; }
  const elapsed = previousTime === null ? 0 : Math.min((now - previousTime) / 1000, .08);
  previousTime = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    school.step(STEP);
    accumulator -= STEP;
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    ripples[i].age += elapsed;
    if (ripples[i].age > 2.5) ripples.splice(i, 1);
  }
  // Interpolation decouples smooth display motion from simulation steps.
  draw(accumulator / STEP);
  frame = requestAnimationFrame(animate);
}

function syncMotion() {
  button.setAttribute('aria-pressed', String(paused));
  button.setAttribute('aria-label', paused ? 'Play fish animation' : 'Pause fish animation');
  button.querySelector('.sr-only').textContent = paused ? 'Play animation' : 'Pause animation';
  panel.dataset.motion = paused ? 'paused' : 'playing';
  if (frame) cancelAnimationFrame(frame);
  frame = 0; previousTime = null;
  if (!paused && !document.hidden && inView) frame = requestAnimationFrame(animate);
}

function locatePointer(event) {
  const bounds = panel.getBoundingClientRect();
  const point = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  if (!paused) school.setPointer(point.x, point.y);
  return point;
}
panel.addEventListener('pointermove', locatePointer, { passive: true });
panel.addEventListener('pointerdown', event => {
  if (event.target.closest('button') || paused) return;
  const point = locatePointer(event);
  ripples.push({ ...point, age: 0 });
  if (ripples.length > 6) ripples.shift();
}, { passive: true });
panel.addEventListener('pointerleave', () => school.clearPointer());
panel.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') school.clearPointer(); });
panel.addEventListener('pointercancel', () => school.clearPointer());
button.addEventListener('click', () => { paused = !paused; school.clearPointer(); syncMotion(); });
motionQuery.addEventListener('change', event => { paused = event.matches; syncMotion(); });
document.addEventListener('visibilitychange', syncMotion);
new ResizeObserver(measure).observe(panel);
new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; syncMotion(); }).observe(panel);
measure();
syncMotion();
