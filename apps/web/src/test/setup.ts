import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { loadVoiceScript } from '@/platform/audio/voice';

afterEach(() => { cleanup(); localStorage.clear(); });

// The voice scripts are dynamic imports in the app (platform/audio/voice.ts); tests read captions synchronously.
await loadVoiceScript('ro');
// the level titles load with the screens behind the landing in the app (D-121); tests read them synchronously
await (await import('@/platform/catalog/catalog')).loadLevelTitles();
// The stickers' drawings are a dynamic import started when ui/stickers loads; waiting for it here keeps a test file from
// ending while the chunk is still loading (an unhandled rejection once jsdom is torn down) and lets snapshots see them.
await (await import('@/ui/stickers')).motifsReady;   // English stays unloaded: platform.test.ts checks it arrives on demand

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
