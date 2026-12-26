import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { loadVoiceScript } from '@/platform/audio/voice';
import { forgetTold } from '@/games/kit/again';
import { forgetPresses } from '@/games/kit/strayPress';

// (a loss is told in other words the next time: whether a later test met them hung on how soon their file had come)
// (a press made on one test's own clock can lie ahead of the real one the next test runs by, which then came upon it: a
// panel took the first click for the end of a burst and dropped it, now and then)
afterEach(() => { cleanup(); localStorage.clear(); forgetPresses(); forgetTold(); });

// The voice scripts are dynamic imports in the app (platform/audio/voice.ts); tests read captions synchronously.
await loadVoiceScript('ro');
// The stickers' drawings are a dynamic import started when ui/stickers loads; waiting for it here keeps a test file from
// ending while the chunk is still loading (an unhandled rejection once jsdom is torn down) and lets snapshots see them.
await (await import('@/ui/stickers')).motifsReady;   // English stays unloaded: platform.test.ts checks it arrives on demand

// The cards that end a run well are a dynamic import as well (games/kit/Overlays.tsx).
await (await import('@/games/kit/Overlays')).resultsAsked;

// jsdom lacks these; components only need them to exist.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
// (Motion's useInView, used by the characters to rest off screen, needs one to exist; nothing here ever scrolls)
globalThis.IntersectionObserver ??= class {
  readonly root = null; readonly rootMargin = ''; readonly thresholds = [];
  observe() {} unobserve() {} disconnect() {} takeRecords() { return []; }
} as unknown as typeof IntersectionObserver;
window.matchMedia ??= ((query: string) => ({
  matches: false, media: query, onchange: null,
  addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
})) as typeof window.matchMedia;

// No real audio in unit tests.
vi.mock('howler', () => ({
  Howl: class { play() { return 1; } stop() {} unload() {} volume() {} once() {} on() {} rate() {} fade() {} playing() { return false; } state() { return 'loaded'; } },
  Howler: { mute() {}, volume() {}, autoUnlock: true, ctx: null },
}));
