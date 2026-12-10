import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => { cleanup(); localStorage.clear(); });

// jsdom lacks these; components only need them to exist.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia ??= ((query: string) => ({
  matches: false, media: query, onchange: null,
  addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
})) as typeof window.matchMedia;

// No real audio in unit tests.
vi.mock('howler', () => ({
  Howl: class { play() { return 1; } stop() {} unload() {} volume() {} once() {} on() {} rate() {} fade() {} playing() { return false; } state() { return 'loaded'; } },
  Howler: { mute() {}, volume() {}, autoUnlock: true, ctx: null },
}));
