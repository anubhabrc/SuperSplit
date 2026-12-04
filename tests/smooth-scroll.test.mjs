import test from 'node:test';
import assert from 'node:assert/strict';
import { installSmoothScroll } from '../smooth-scroll.js';

function browser({ reduced = false, position = 0 } = {}) {
  const listeners = new Map();
  const frames = new Map();
  const preferenceListeners = new Set();
  let frameId = 0;
  class Element {
    constructor(parentElement = null, options = {}) {
      this.parentElement = parentElement;
      this.overflowY = options.overflowY || 'visible';
      this.scrollHeight = options.scrollHeight || 0;
      this.clientHeight = options.clientHeight || 0;
    }
  }
  const body = new Element();
  const preference = {
    matches: reduced,
    addEventListener: (_type, handler) => preferenceListeners.add(handler),
    removeEventListener: (_type, handler) => preferenceListeners.delete(handler)
  };
  const win = {
    Element, body, scrollY: position, innerHeight: 800,
    document: { body, documentElement: { scrollHeight: 2600 } },
    matchMedia: () => preference,
    getComputedStyle: element => ({ overflowY: element.overflowY }),
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
    },
    removeEventListener: (type, handler) => listeners.get(type)?.delete(handler),
    dispatch: (type, event = {}) => listeners.get(type)?.forEach(handler => handler(event)),
    requestAnimationFrame(handler) { frames.set(++frameId, handler); return frameId; },
    cancelAnimationFrame: id => frames.delete(id),
    scrollTo(_x, y) { this.scrollY = y; this.dispatch('scroll'); },
    flush(count = 200) {
      for (let i = 0; frames.size && i < count; i++) {
        const pending = [...frames.values()];
        frames.clear();
        pending.forEach(handler => handler());
      }
    },
    wheel(options = {}) {
      const event = {
        target: body, deltaX: 0, deltaY: 100, deltaMode: 0,
        defaultPrevented: false, cancelable: true,
        preventDefault() { this.defaultPrevented = true; },
        ...options
      };
      this.dispatch('wheel', event);
      return event;
    },
    setReducedMotion(value) { preference.matches = value; preferenceListeners.forEach(handler => handler()); },
    pendingFrames: () => frames.size
  };
  return win;
}

test('wheel scrolling glides toward its target and settles without an immediate jump', () => {
  const win = browser();
  installSmoothScroll(win);
  assert.equal(win.wheel().defaultPrevented, true);
  assert.equal(win.scrollY, 0);
  win.flush(1);
  assert.ok(win.scrollY > 0 && win.scrollY < 90);
  win.flush();
  assert.equal(win.scrollY, 90);
  assert.equal(win.pendingFrames(), 0);
});

test('wheel units are normalized, large deltas are capped, and document edges are respected', () => {
  const win = browser();
  installSmoothScroll(win);
  win.wheel({ deltaY: 3, deltaMode: 1 });
  win.flush();
  assert.ok(Math.abs(win.scrollY - 43.2) < 0.01);
  win.wheel({ deltaY: 1, deltaMode: 2 });
  win.flush();
  assert.ok(Math.abs(win.scrollY - 223.2) < 0.01);
  win.scrollTo(0, 1790);
  win.wheel({ deltaY: 10000 });
  win.flush();
  assert.equal(win.scrollY, 1800);
  win.scrollTo(0, 10);
  win.wheel({ deltaY: -10000 });
  win.flush();
  assert.equal(win.scrollY, 0);
});

test('nested scrolling, horizontal gestures, pinch zoom and non-cancelable events remain native', () => {
  const win = browser();
  installSmoothScroll(win);
  const nested = new win.Element(win.body, { overflowY: 'auto', scrollHeight: 600, clientHeight: 100 });
  const child = new win.Element(nested);
  for (const options of [
    { target: child }, { deltaX: 200 }, { ctrlKey: true },
    { shiftKey: true }, { cancelable: false }
  ]) {
    win.wheel();
    win.flush(1);
    const position = win.scrollY;
    assert.equal(win.wheel(options).defaultPrevented, false);
    win.flush();
    assert.equal(win.scrollY, position);
    assert.equal(win.pendingFrames(), 0);
  }
});

test('keyboard, touch and pointer input stop wheel momentum without preventing native input', () => {
  const win = browser();
  installSmoothScroll(win);
  for (const [type, event] of [['keydown', { key: 'PageDown' }], ['pointerdown', {}], ['touchstart', {}]]) {
    win.wheel();
    win.flush(1);
    const position = win.scrollY;
    win.dispatch(type, event);
    win.flush();
    assert.equal(win.scrollY, position);
    assert.equal(win.pendingFrames(), 0);
  }
  // Native scrolling becomes the origin of the next wheel movement.
  win.scrollTo(0, 500);
  win.wheel({ deltaY: 50 });
  win.flush();
  assert.equal(win.scrollY, 545);
});

test('reduced-motion changes switch back to native scrolling and cleanup removes the interceptor', () => {
  const win = browser({ reduced: true });
  const cleanup = installSmoothScroll(win);
  assert.equal(win.wheel().defaultPrevented, false);
  win.setReducedMotion(false);
  assert.equal(win.wheel().defaultPrevented, true);
  win.flush(1);
  const position = win.scrollY;
  win.setReducedMotion(true);
  win.flush();
  assert.equal(win.scrollY, position);
  assert.equal(win.wheel().defaultPrevented, false);
  win.setReducedMotion(false);
  win.wheel();
  cleanup();
  win.flush();
  assert.equal(win.scrollY, position);
  assert.equal(win.wheel().defaultPrevented, false);
});
