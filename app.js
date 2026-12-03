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

  // Both diagrams tell the same illustrative story. The named payer is
  // someone other than the visitor, so the personal balance stays consistent.
  const examples = {
    trip: { group: 'Goa trip', item: 'Dinner', payer: 'Aarav', total: 1200, people: 4, peopleWord: 'four', question: 'What do I owe for the Goa trip?' },
    home: { group: 'Flatmates', item: 'Groceries', payer: 'Meera', total: 900, people: 3, peopleWord: 'three', question: 'What do I owe my flatmates?' },
    dinner: { group: 'Dinner plans', item: 'Dinner', payer: 'Aarav', total: 1500, people: 3, peopleWord: 'three', question: 'What do I owe for dinner?' }
  };
  const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const exampleButtons = document.querySelectorAll('[data-example]');
  const renderExample = key => {
    const example = examples[key];
    if (!example) return;
    const total = currency.format(example.total);
    const share = currency.format(example.total / example.people);
    const item = example.item.toLowerCase();
    exampleButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.example === key)));
    document.querySelector('#expense-example').setAttribute('aria-label', `Example expense in ${example.group}`);
    document.querySelector('#balance-example').setAttribute('aria-label', `Example personal balance query about ${example.group}`);
    document.querySelector('#expense-group').textContent = example.group;
    document.querySelector('#expense-message').textContent = `${example.payer} paid ${total} for ${item}. Split it between the ${example.peopleWord} of us.`;
    document.querySelector('#expense-item').textContent = example.item;
    document.querySelector('#expense-payer').textContent = `Paid by ${example.payer}`;
    document.querySelector('#expense-calculation').textContent = `${total} ÷ ${example.people} people`;
    document.querySelector('#expense-share').textContent = share;
    document.querySelector('#balance-question').textContent = example.question;
    const amount = document.createElement('strong');
    amount.textContent = share;
    document.querySelector('#balance-answer').replaceChildren(`You owe ${example.payer} `, amount, ` for ${item}.`);
    document.querySelector('#balance-group').textContent = example.group;
    document.querySelector('#example-status').textContent = `${example.group} example selected. ${total} divided between ${example.people} people is ${share} each.`;
  };
  exampleButtons.forEach(button => {
    button.addEventListener('click', () => renderExample(button.dataset.example));
  });

  if (matchMedia('(pointer: coarse)').matches) {
    document.querySelector('#pond-hint').innerHTML = 'A little room to swim.<br>Touch the water. Watch them wander.';
  }
})();
