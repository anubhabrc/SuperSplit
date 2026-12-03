(() => {
  const config = window.SUPER_SPLIT || {};
  const dialog = document.querySelector('#preview-dialog');
  const openButtons = document.querySelectorAll('[data-open-whatsapp]');
  const ready = typeof config.whatsappUrl === 'string' && /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(config.whatsappUrl);
  if (config.qrImage) document.querySelector('#qr-image').src = config.qrImage;
  if (ready) {
    document.querySelector('#qr-caption').textContent = 'Open your camera. Scan to start.';
    document.querySelector('#qr-image').alt = 'Scan to open Super Split on WhatsApp.';
  }
  openButtons.forEach(button => button.addEventListener('click', () => {
    if (ready) window.open(config.whatsappUrl, '_blank', 'noopener,noreferrer');
    else dialog.showModal();
  }));
  document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => {
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  const chats = {
    trip: { avatar: 'G', title: 'Goa trip', question: 'I paid ₹1,200 for dinner. Split it between the four of us.', answer: 'Got it. Dinner is ₹300 each.', item: 'Dinner', total: '₹1,200', detail: '/ 4 people' },
    home: { avatar: 'F', title: 'Flatmates', question: 'Paid ₹900 for groceries. Split between me, Aarav and Meera.', answer: 'Added to Flatmates. That’s ₹300 each.', item: 'Groceries', total: '₹900', detail: '/ 3 people' },
    personal: { avatar: 'S', title: 'You & Super Split', question: 'How much do I owe from the Goa trip?', answer: 'You owe ₹300 for dinner in the Goa trip.', item: 'Goa trip', total: '₹300', detail: 'your share' }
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
