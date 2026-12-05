(() => {
  const favicon = document.querySelector('#site-favicon');
  const lightModeFavicon = favicon.getAttribute('href');
  const darkMode = matchMedia('(prefers-color-scheme: dark)');
  const updateFavicon = () => {
    favicon.href = darkMode.matches ? favicon.dataset.darkModeHref : lightModeFavicon;
  };
  updateFavicon();
  darkMode.addEventListener('change', updateFavicon);

  const config = window.SUPER_SPLIT || {};
  const panel = document.querySelector('.pond-panel');
  const target = document.querySelector('#qr-target');
  const scanBlock = document.querySelector('.scan-block');
  const guidance = document.querySelector('#scan-guidance');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let resetTimer;
  let pulseFrame;
  const ready = typeof config.whatsappUrl === 'string' && /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(config.whatsappUrl);
  if (config.qrImage) document.querySelector('#qr-image').src = config.qrImage;
  if (ready) {
    document.querySelector('#qr-image').alt = 'Scan to open SuperSplit on WhatsApp.';
  }

  document.querySelectorAll('[data-scan-qr]').forEach(button => {
    button.addEventListener('click', () => {
      clearTimeout(resetTimer);
      cancelAnimationFrame(pulseFrame);
      const needsScroll = getComputedStyle(panel).position !== 'fixed';
      if (needsScroll) {
        panel.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
      }
      target.focus({ preventScroll: true });
      guidance.textContent = 'Scan with your phone camera';
      scanBlock.classList.remove('is-scanning');
      // Restart on repeat clicks. On phones, wait until the QR is visible so
      // the short shake is not spent while the page is still scrolling.
      const startCue = () => {
        pulseFrame = requestAnimationFrame(() => {
          pulseFrame = requestAnimationFrame(() => {
            scanBlock.classList.add('is-scanning');
            resetTimer = setTimeout(() => {
              scanBlock.classList.remove('is-scanning');
            }, 7600);
          });
        });
      };
      if (needsScroll && !reducedMotion.matches) {
        const deadline = performance.now() + 1400;
        const waitForQR = () => {
          const box = target.getBoundingClientRect();
          if ((box.top >= 24 && box.bottom <= innerHeight - 24) || performance.now() >= deadline) startCue();
          else pulseFrame = requestAnimationFrame(waitForQR);
        };
        pulseFrame = requestAnimationFrame(waitForQR);
      } else startCue();
    });
  });

  if (matchMedia('(pointer: coarse)').matches) {
    document.querySelector('#pond-hint').innerHTML = 'A little room to swim.<br>Touch the water. Watch them wander.';
  }
})();
