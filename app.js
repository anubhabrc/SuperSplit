(() => {
  const config = window.SUPER_SPLIT || {};
  const panel = document.querySelector('.pond-panel');
  const target = document.querySelector('#qr-target');
  const scanBlock = document.querySelector('.scan-block');
  const guidance = document.querySelector('#scan-guidance');
  const subtitle = document.querySelector('#qr-subtitle');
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
      subtitle.textContent = 'Point your camera at the code above.';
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

  const chats = {
    trip: { avatar: 'G', title: 'Goa trip', question: 'I paid ₹1,200 for dinner. Split it between the four of us.', answer: 'Got it. Dinner is ₹300 each.', item: 'Dinner', total: '₹1,200', detail: '/ 4 people' },
    home: { avatar: 'F', title: 'Flatmates', question: 'Paid ₹900 for groceries. Split between me, Aarav and Meera.', answer: 'Added to Flatmates. That’s ₹300 each.', item: 'Groceries', total: '₹900', detail: '/ 3 people' },
    personal: { avatar: 'S', title: 'You & SuperSplit', question: 'How much do I owe from the Goa trip?', answer: 'You owe ₹300 for dinner in the Goa trip.', item: 'Goa trip', total: '₹300', detail: 'your share' }
  };
  document.querySelectorAll('[data-chat]').forEach(button => {
    button.addEventListener('click', () => {
      const chat = chats[button.dataset.chat];
      document.querySelectorAll('[data-chat]').forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
      document.querySelector('#chat-avatar').textContent = chat.avatar;
      document.querySelector('#chat-title').textContent = chat.title;
      document.querySelector('#chat-question').textContent = chat.question;
      document.querySelector('#chat-answer').textContent = chat.answer;
      const item = document.createElement('span'); item.textContent = chat.item;
      const total = document.createElement('strong'); total.textContent = chat.total + ' ';
      const detail = document.createElement('span'); detail.textContent = chat.detail;
      total.append(detail);
      document.querySelector('#chat-summary').replaceChildren(item, total);
    });
  });

  if (matchMedia('(pointer: coarse)').matches) {
    document.querySelector('#pond-hint').innerHTML = 'A little room to swim.<br>Touch the water. Watch them wander.';
  }
})();
