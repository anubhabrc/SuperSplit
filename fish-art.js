// Top-down silver fish. Fine pixel geometry is kept separate from swimming
// dynamics so anatomy can be refined without changing the school's movement.
export const FISH_ART = Object.freeze({ width: 96, height: 48, originX: 49, originY: 24, scale: .58 });

const profile = [
  [-25, 1.4], [-22, 2.1], [-17, 3.8], [-11, 5.7], [-4, 7.2],
  [3, 7.8], [10, 7.2], [17, 6.1], [23, 4.8], [27, 3.5]
];

function bodyWidth(x) {
  if (x < -25 || x > 32) return 0;
  // An elliptical end cap gives the snout a short, rounded face.
  if (x >= 27) return 3.5 * Math.sqrt(Math.max(0, 1 - ((x - 27) / 5) ** 2));
  for (let i = 1; i < profile.length; i++) {
    const [right, wide] = profile[i];
    if (x <= right) {
      const [left, narrow] = profile[i - 1];
      const t = (x - left) / (right - left);
      return narrow + (wide - narrow) * t;
    }
  }
  return 0;
}

function inside(x, y, points) {
  let result = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) result = !result;
  }
  return result;
}

export function renderFishPixels(phase) {
  const { width, height, originX, originY } = FISH_ART;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const tail = [[-24, -1.4], [-29, -3.5], [-41, -10.5], [-39, -4.5], [-35.5, 0], [-39, 4.5], [-41, 10.5], [-29, 3.5], [-24, 1.4]];
  const finSpread = 1 + Math.sin(phase + .5) * .07;
  const pectoral = [[17, 4.4], [12, 7.8 * finSpread], [5, 10.7 * finSpread], [7.5, 7.1], [12, 4.6]];
  const pelvic = [[-5, 5.2], [-12, 8.1], [-14, 7], [-11, 4.5]];

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const x = px + .5 - originX;
      if (x < -42 || x > 32) continue;
      const wave = Math.max(0, Math.min(1, (18 - x) / 60));
      const bend = Math.sin(phase - x * .075) * wave * wave * 4.5;
      const y = py + .5 - originY - bend;
      const ay = Math.abs(y);
      let r = 0, g = 0, b = 0, alpha = 0;

      // Broad, forked caudal membrane, with fine rays from its narrow root.
      if (inside(x, y, tail)) {
        const ray = Math.cos(Math.atan2(y, -x - 23) * 31);
        const edge = Math.min(1, Math.abs(y) / 10);
        r = 188 + ray * 9 + edge * 13;
        g = 216 + ray * 6 + edge * 9;
        b = 224 + ray * 4;
        alpha = 158 + ray * 24 - edge * 17;
      }

      // Paired fins sit behind the gills, swept back close to the body.
      if (inside(x, ay, pectoral) || inside(x, ay, pelvic)) {
        const ray = Math.cos(Math.atan2(ay - 4.5, 17 - x) * 32);
        r = 184 + ray * 10; g = 214 + ray * 7; b = 222 + ray * 4;
        alpha = 105 + ray * 27;
      }

      const half = bodyWidth(x);
      if (half > 0 && ay <= half) {
        const edge = Math.pow(ay / half, 1.55);
        const lowerSide = Math.max(0, y / half);
        const highlight = Math.exp(-(((y / half + .25) / .4) ** 2)) * 8;
        const headWarmth = Math.max(0, (x - 15) / 18);
        r = 237 - edge * 38 - lowerSide * 9 + highlight + headWarmth * 3;
        g = 245 - edge * 25 - lowerSide * 5 + highlight * .6;
        b = 237 - edge * 10 + lowerSide * 7 + highlight * .3 - headWarmth * 5;
        alpha = 250;

        // Quiet overlapping scale arcs, following the body's flanks.
        if (x > -18 && x < 15 && ay > 1.1) {
          const row = Math.floor(ay / 1.7);
          const scallop = ((x + row % 2 * 1.5 + 80) % 3.1) / 3.1;
          const scaleEdge = scallop > .76 ? 5 : scallop < .16 ? -3 : 0;
          r -= scaleEdge; g -= scaleEdge * .8; b -= scaleEdge * .5;
        }

        // A slim dorsal ridge and subtle lateral lines give the torso depth.
        if (x > -12 && x < 9 && ay < .65) { r -= 14; g -= 9; b -= 3; }
        if (x > -18 && x < 17 && Math.abs(ay - half * .66) < .3) { r -= 8; g -= 5; }

        // Curved operculum behind each eye; no decorative mouth whiskers.
        const gillX = 16.3 - (ay / Math.max(half, 1)) ** 2 * 2.2;
        if (ay > 1.7 && Math.abs(x - gillX) < .5) { r -= 32; g -= 22; b -= 9; }

        // Small lateral eyes embedded in the head, with a restrained glint.
        const eye = ((x - 24.2) / 1.05) ** 2 + ((ay - 3.2) / .83) ** 2;
        if (eye < 1) { r = 65; g = 96; b = 106; }
        if (eye < .42 && x > 24.2 && y < 0) { r = 165; g = 193; b = 192; }
        // A single muted cleft on the blunt tip, rather than a pointed beak.
        if (x > 30.8 && ay < .62) { r = 145; g = 173; b = 172; }
      }

      const i = (py * width + px) * 4;
      pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b; pixels[i + 3] = alpha;
    }
  }
  return pixels;
}

export function createFishSprites(frameCount) {
  return Array.from({ length: frameCount }, (_, i) => {
    const sprite = document.createElement('canvas');
    sprite.width = FISH_ART.width; sprite.height = FISH_ART.height;
    const spriteCtx = sprite.getContext('2d');
    const image = spriteCtx.createImageData(sprite.width, sprite.height);
    image.data.set(renderFishPixels(i / frameCount * Math.PI * 2));
    spriteCtx.putImageData(image, 0, 0);
    return sprite;
  });
}
