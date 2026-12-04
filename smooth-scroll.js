// Plain-JavaScript adaptation of the supplied smooth-scroll component.
const SCROLL_SETTINGS = {
  response: 0.085,
  wheelMultiplier: 0.9,
  maxWheelStep: 180,
  settleThreshold: 0.1
};

const SCROLL_KEYS = new Set([
  'ArrowDown', 'ArrowUp', 'End', 'Home', 'PageDown', 'PageUp', ' ', 'Tab', 'Enter'
]);
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);

export function installSmoothScroll(win = window) {
  const doc = win.document;
  const reducedMotion = win.matchMedia('(prefers-reduced-motion: reduce)');
  let currentPosition = win.scrollY;
  let targetPosition = currentPosition;
  let animationFrame = null;
  let listening = false;

  const maximumScroll = () => Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
  const stopAnimation = () => {
    if (animationFrame !== null) win.cancelAnimationFrame(animationFrame);
    animationFrame = null;
    currentPosition = win.scrollY;
    targetPosition = currentPosition;
  };
  const hasScrollableParent = target => {
    let element = target instanceof win.Element ? target : target?.parentElement;
    while (element && element !== doc.body) {
      const { overflowY } = win.getComputedStyle(element);
      if ((overflowY === 'auto' || overflowY === 'scroll') && element.scrollHeight > element.clientHeight) return true;
      element = element.parentElement;
    }
    return false;
  };
  const animate = () => {
    targetPosition = clamp(targetPosition, 0, maximumScroll());
    const distance = targetPosition - currentPosition;
    if (Math.abs(distance) <= SCROLL_SETTINGS.settleThreshold) {
      currentPosition = targetPosition;
      win.scrollTo(0, currentPosition);
      animationFrame = null;
      return;
    }
    currentPosition += distance * SCROLL_SETTINGS.response;
    win.scrollTo(0, currentPosition);
    animationFrame = win.requestAnimationFrame(animate);
  };
  const handleWheel = event => {
    if (event.defaultPrevented || event.cancelable === false || event.ctrlKey || event.shiftKey || event.deltaY === 0
      || Math.abs(event.deltaX) > Math.abs(event.deltaY) || hasScrollableParent(event.target)) {
      stopAnimation();
      return;
    }
    event.preventDefault();
    if (animationFrame === null) {
      currentPosition = win.scrollY;
      targetPosition = currentPosition;
    }
    const deltaScale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? win.innerHeight : 1;
    const wheelDelta = clamp(event.deltaY * deltaScale * SCROLL_SETTINGS.wheelMultiplier,
      -SCROLL_SETTINGS.maxWheelStep, SCROLL_SETTINGS.maxWheelStep);
    targetPosition = clamp(targetPosition + wheelDelta, 0, maximumScroll());
    if (animationFrame === null) animationFrame = win.requestAnimationFrame(animate);
  };
  const handleScroll = () => {
    if (animationFrame === null) {
      currentPosition = win.scrollY;
      targetPosition = currentPosition;
    }
  };
  const handleKeyDown = event => {
    if (SCROLL_KEYS.has(event.key)) stopAnimation();
  };
  const listeners = [
    ['wheel', handleWheel, { passive: false }],
    ['scroll', handleScroll, { passive: true }],
    ['pointerdown', stopAnimation, { passive: true }],
    ['touchstart', stopAnimation, { passive: true }],
    ['keydown', handleKeyDown],
    ['resize', stopAnimation, { passive: true }],
    ['pagehide', stopAnimation, { passive: true }]
  ];
  const syncPreference = () => {
    stopAnimation();
    const shouldListen = !reducedMotion.matches;
    if (shouldListen === listening) return;
    for (const [type, handler, options] of listeners) {
      if (shouldListen) win.addEventListener(type, handler, options);
      else win.removeEventListener(type, handler);
    }
    listening = shouldListen;
  };
  reducedMotion.addEventListener('change', syncPreference);
  syncPreference();

  return () => {
    stopAnimation();
    for (const [type, handler] of listeners) win.removeEventListener(type, handler);
    reducedMotion.removeEventListener('change', syncPreference);
    listening = false;
  };
}

if (typeof window !== 'undefined') installSmoothScroll();
