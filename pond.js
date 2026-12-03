/* The pond is drawn locally, one tiny square at a time. No images or video.
   Change PIXEL_SIZE, FISH_COUNT, or the palette to art-direct the scene. */
(() => {
  const panel = document.querySelector('.pond-panel');
  const canvas = document.querySelector('#pond');
  const card = document.querySelector('.qr-card');
  const button = document.querySelector('#motion-toggle');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) { button.hidden = true; return; }

  const PIXEL_SIZE = 2.15;
  const FISH_COUNT = 112;
  const TAU = Math.PI * 2;
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motionQuery.matches;
  let width = 1, height = 1, centerX = 0, centerY = 0;
  let time = 0, previousTime = 0, frame = 0;
  let water;
  const pointer = { x: -10000, y: -10000, active: false };
  const ripples = [];
  let seed = 2049;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const fish = Array.from({ length: FISH_COUNT }, (_, i) => ({
    phase: random() * TAU,
    lane: .79 + random() * .35,
    speed: .065 + random() * .055,
    size: .66 + random() * .66,
    opacity: .28 + random() * .64,
    flick: random() * TAU,
    wander: i % 9 === 0,
    offsetX: 0, offsetY: 0, forceX: 0, forceY: 0,
    x: null, y: null, heading: 0
  }));

  function makeWater() {
    water = document.createElement('canvas');
    water.width = width; water.height = height;
    const waterCtx = water.getContext('2d');
    const image = waterCtx.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const wave = Math.sin(x / 53 + y / 72) * 1.7 + Math.sin(x / 31 - y / 49) * 1.2;
        const grain = (random() - .5) * 8;
        const light = Math.max(0, 1 - Math.hypot((x - width * .7) / width, (y - height * .2) / height)) * 8;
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
    width = Math.max(1, Math.round(bounds.width / PIXEL_SIZE));
    height = Math.max(1, Math.round(bounds.height / PIXEL_SIZE));
    canvas.width = width; canvas.height = height;
    ctx.imageSmoothingEnabled = false;
    const qr = card.getBoundingClientRect();
    const sx = width / bounds.width, sy = height / bounds.height;
    centerX = (qr.left + qr.width / 2 - bounds.left) * sx;
    centerY = (qr.top + qr.height / 2 - bounds.top) * sy;
    fish.forEach(f => { f.x = null; f.y = null; f.offsetX = 0; f.offsetY = 0; });
    makeWater();
    if (paused) draw(0);
  }

  function drawFish(f) {
    // Inverse-map each square into the fish's curved body. Rasterising after
    // rotation makes a solid, tapered silhouette rather than scattered pixels.
    const cosine = Math.cos(f.heading), sine = Math.sin(f.heading);
    const extent = Math.ceil(9 * f.size);
    const cx = Math.round(f.x), cy = Math.round(f.y);
    for (let dy = -extent; dy <= extent; dy++) {
      for (let dx = -extent; dx <= extent; dx++) {
        const x = (dx * cosine + dy * sine) / f.size;
        if (x < -8 || x > 6) continue;
        const y = (-dx * sine + dy * cosine) / f.size;
        const bend = Math.sin(time * 5.5 + f.flick + x * .47) * Math.max(0, (2 - x) / 8) * .8;
        const localY = y - bend;
        const half = x > 3 ? (6 - x) * .43 : x < -2 ? Math.max(.3, (x + 6) * .33) : 1.5;
        const body = x >= -5.8 && Math.abs(localY) <= half;
        const tailWidth = (-5 - x) * .78 + .3;
        const tail = x < -5 && Math.abs(localY) <= tailWidth && Math.abs(localY) >= Math.max(0, (-6.2 - x) * .8);
        const fin = x > -1.8 && x < .3 && Math.abs(localY) < 2.2;
        if (!body && !tail && !fin) continue;
        ctx.globalAlpha = f.opacity * (body || tail ? 1 : .4);
        ctx.fillStyle = localY > .6 ? '#bfdfeb' : '#f0f6ef';
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }
  }

  function updateFish(f, dt) {
    const a = f.phase + time * f.speed;
    const lane = f.lane + Math.sin(a * 2 + f.flick) * .035;
    const rx = width * (f.wander ? .455 : .405);
    const ry = height * (f.wander ? .405 : .355);
    const baseX = centerX + (f.wander ? Math.sin(time * .07 + f.phase) * rx : Math.cos(a) * rx * lane) + Math.sin(time * .13 + f.flick) * 3;
    const baseY = centerY + (f.wander ? Math.cos(time * .095 + f.phase) * ry : Math.sin(a) * ry * lane) + Math.cos(time * .11 + f.flick) * 4;
    if (f.x === null) {
      f.x = baseX; f.y = baseY;
      f.heading = Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx);
    }
    if (pointer.active && dt) {
      const dx = f.x - pointer.x, dy = f.y - pointer.y;
      const distance = Math.hypot(dx, dy);
      const radius = 47;
      if (distance < radius && distance > .01) {
        const force = (1 - distance / radius) * 120;
        f.forceX += dx / distance * force * dt;
        f.forceY += dy / distance * force * dt;
      }
    }
    if (dt) {
      f.forceX -= f.offsetX * .55 * dt; f.forceY -= f.offsetY * .55 * dt;
      const damping = Math.exp(-1.8 * dt);
      f.forceX *= damping; f.forceY *= damping;
      f.offsetX += f.forceX * dt; f.offsetY += f.forceY * dt;
    }
    let x = baseX + f.offsetX, y = baseY + f.offsetY;
    // Fish can pass naturally behind the opaque QR card.
    const dx = x - f.x, dy = y - f.y;
    if (dt && Math.hypot(dx, dy) > .01) {
      const target = Math.atan2(dy, dx);
      let angle = target - f.heading;
      angle = Math.atan2(Math.sin(angle), Math.cos(angle));
      f.heading += angle * Math.min(1, dt * 6);
    }
    f.x = x; f.y = y;
  }

  function draw(dt) {
    if (!water) return;
    ctx.globalAlpha = 1;
    ctx.drawImage(water, 0, 0);
    // Sparse water glints, kept subtle so the white fish remain the focus.
    ctx.fillStyle = '#c0e5f0';
    ctx.globalAlpha = .07;
    for (let i = 0; i < 42; i++) {
      const x = ((i * 71.3 + Math.sin(time * .12 + i) * 7) % width + width) % width;
      const y = ((i * 43.7 + time * .45) % height + height) % height;
      ctx.fillRect(Math.floor(x), Math.floor(y), i % 3 + 1, 1);
    }
    fish.forEach(f => { updateFish(f, dt); drawFish(f); });
    for (let i = ripples.length - 1; i >= 0; i--) {
      const ripple = ripples[i];
      ripple.age += dt;
      const radius = 3 + ripple.age * 16;
      ctx.globalAlpha = Math.max(0, .2 * (1 - ripple.age / 2.5));
      ctx.fillStyle = '#d4edf2';
      for (let n = 0; n < 80; n++) {
        const a = n / 80 * TAU;
        ctx.fillRect(Math.round(ripple.x + Math.cos(a) * radius), Math.round(ripple.y + Math.sin(a) * radius), 1, 1);
      }
      if (ripple.age > 2.5) ripples.splice(i, 1);
    }
    ctx.globalAlpha = 1;
  }

  function animate(now) {
    frame = 0;
    if (paused || document.hidden) { previousTime = 0; return; }
    const dt = previousTime ? Math.min((now - previousTime) / 1000, .04) : 0;
    previousTime = now;
    time += dt;
    draw(dt);
    frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    button.setAttribute('aria-pressed', String(paused));
    button.setAttribute('aria-label', paused ? 'Play fish animation' : 'Pause fish animation');
    button.querySelector('.sr-only').textContent = paused ? 'Play animation' : 'Pause animation';
    panel.dataset.motion = paused ? 'paused' : 'playing';
    if (frame) cancelAnimationFrame(frame);
    frame = 0; previousTime = 0;
    if (!paused && !document.hidden) frame = requestAnimationFrame(animate);
  }

  function locatePointer(event) {
    const bounds = panel.getBoundingClientRect();
    pointer.x = (event.clientX - bounds.left) / bounds.width * width;
    pointer.y = (event.clientY - bounds.top) / bounds.height * height;
    pointer.active = !paused;
  }
  panel.addEventListener('pointermove', locatePointer, { passive: true });
  panel.addEventListener('pointerdown', event => {
    if (event.target.closest('button') || paused) return;
    locatePointer(event);
    ripples.push({ x: pointer.x, y: pointer.y, age: 0 });
    if (ripples.length > 6) ripples.shift();
  }, { passive: true });
  panel.addEventListener('pointerleave', () => { pointer.active = false; });
  panel.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') pointer.active = false; });
  panel.addEventListener('pointercancel', () => { pointer.active = false; });
  button.addEventListener('click', () => { paused = !paused; pointer.active = false; syncMotion(); });
  motionQuery.addEventListener('change', event => { paused = event.matches; syncMotion(); draw(0); });
  document.addEventListener('visibilitychange', syncMotion);
  new ResizeObserver(measure).observe(panel);
  measure();
  draw(0);
  syncMotion();
})();
