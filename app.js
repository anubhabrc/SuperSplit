(() => {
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

  // The group picker changes only the expense illustration. The personal
  // chat below shows separate, whole-group balance examples.
  const examples = {
    trip: { group: 'Goa trip', item: 'Dinner', total: 1200, with: ['Aarav', 'Meera', 'Dev'] },
    home: { group: 'Flatmates', item: 'Groceries', total: 900, with: ['Aarav', 'Meera'] },
    dinner: { group: 'Dinner plans', item: 'Dinner', total: 1500, with: ['Aarav', 'Meera'] }
  };
  const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const names = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' });
  const exampleButtons = document.querySelectorAll('[data-example]');
  const confirmButton = document.querySelector('#demo-confirm');
  const secondaryButton = document.querySelector('#demo-secondary');
  const confirmation = document.querySelector('#demo-confirmation');
  const confirmationCopy = document.querySelector('#demo-confirmation-copy');
  const splitState = document.querySelector('#split-state');
  const exampleStatus = document.querySelector('#example-status');
  let selectedExample = 'trip';
  let demoState = 'review';
  const renderExample = key => {
    const example = examples[key];
    if (!example) return;
    selectedExample = key;
    demoState = 'review';
    const people = example.with.length + 1;
    const total = currency.format(example.total);
    const share = currency.format(example.total / people);
    const item = example.item.toLowerCase();
    exampleButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.example === key)));
    document.querySelector('#expense-example').setAttribute('aria-label', `Example expense in ${example.group}`);
    document.querySelector('#expense-group').textContent = example.group;
    document.querySelector('#expense-message').textContent = `${example.group}: paid ${total} for ${item}. Split with ${names.format(example.with)}.`;
    document.querySelector('#expense-item').textContent = example.item;
    document.querySelector('#expense-calculation').textContent = `${total} ÷ ${people} people`;
    document.querySelector('#expense-share').textContent = share;
    splitState.textContent = 'Review split';
    confirmButton.textContent = 'Confirm split';
    confirmButton.disabled = false;
    secondaryButton.textContent = 'Cancel';
    confirmation.hidden = true;
    confirmationCopy.textContent = '';
    exampleStatus.textContent = `${example.group} example selected. Review a ${total} split between ${people} people at ${share} each.`;
  };
  const finishExample = confirmed => {
    if (demoState !== 'review') return;
    const example = examples[selectedExample];
    demoState = confirmed ? 'confirmed' : 'cancelled';
    splitState.textContent = confirmed ? 'Confirmed' : 'Cancelled';
    confirmButton.textContent = confirmed ? 'Confirmed' : 'Cancelled';
    confirmButton.disabled = true;
    secondaryButton.textContent = 'Try again';
    confirmationCopy.textContent = confirmed
      ? `Added to ${example.group}. ${currency.format(example.total / (example.with.length + 1))} each.`
      : 'Cancelled. Nothing was added.';
    confirmation.hidden = false;
    exampleStatus.textContent = confirmationCopy.textContent;
  };
  exampleButtons.forEach(button => {
    button.addEventListener('click', () => renderExample(button.dataset.example));
  });
  confirmButton.addEventListener('click', () => finishExample(true));
  secondaryButton.addEventListener('click', () => {
    if (demoState === 'review') finishExample(false);
    else renderExample(selectedExample);
  });

  if (matchMedia('(pointer: coarse)').matches) {
    document.querySelector('#pond-hint').innerHTML = 'A little room to swim.<br>Touch the water. Watch them wander.';
  }
})();
