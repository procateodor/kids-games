import type * as Speaker from '../speaker';
import type { speaking as Speaking } from '../speaking';

/** A browser's speech as it should be, and in the ways it is not. */
interface U { text: string; voice: { name: string }; rate: number; pitch: number; lang: string; volume: number; onstart?: () => void; onend?: () => void; onerror?: (e: { error: string }) => void; onboundary?: () => void }
type Fault = 'none' | 'silent' | 'no-start' | 'no-end' | 'fails';
let fault: Record<string, Fault>;
let took: number;
let list: Array<{ name: string; lang: string; localService: boolean; default: boolean }>;
let changed: Array<() => void>;
const said: Array<{ text: string; voice: string; at: number }> = [];
let cur: U | null = null;
let hold: Array<ReturnType<typeof setTimeout>> = [];
let cancelledAt = -1000;
const synth = {
  paused: false,
  get speaking() { return cur !== null; },
  pending: false,
  getVoices: () => list,
  addEventListener: (_: string, f: () => void) => { changed.push(f); },
  removeEventListener: (_: string, f: () => void) => { changed = changed.filter((x) => x !== f); },
  resume: vi.fn(() => { synth.paused = false; }),
  cancel: vi.fn(() => { if (cur) cancelledAt = Date.now(); hold.forEach(clearTimeout); hold = []; cur = null; }),
  speak: (u: U) => {
    const how = fault[u.voice.name] ?? 'none';
    // (as Chrome does: what comes right behind a `cancel` is lost)
    if (Date.now() - cancelledAt < 50 || synth.paused || how === 'silent') return;
    if (how === 'fails') { hold.push(setTimeout(() => u.onerror?.({ error: 'synthesis-failed' }), 20)); return; }
    said.push({ text: u.text, voice: u.voice.name, at: Date.now() });
    cur = u;
    if (how !== 'no-start') hold.push(setTimeout(() => u.onstart?.(), 20));
    hold.push(setTimeout(() => u.onboundary?.(), 220));
    hold.push(setTimeout(() => { if (cur === u) cur = null; if (how !== 'no-end') u.onend?.(); }, took));
  },
};
let speaker: typeof Speaker;
let speaking: typeof Speaking;
const texts = () => said.map((s) => s.text);
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const voice = (name: string, more = {}) => ({ name, lang: 'ro-RO', localService: true, default: false, ...more });
let hidden = false;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
  fault = {}; took = 600; changed = []; said.length = 0; cur = null; hold = []; cancelledAt = -1000; hidden = false; synth.paused = false;
  list = [voice('Andrei'), voice('Ioana')];
  synth.cancel.mockClear(); synth.resume.mockClear();
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  vi.resetModules();
  ({ speaking } = await import('../speaking'));
  speaker = await import('../speaker');
  await import('../voiceRank');
});
afterEach(() => { speaker.hush(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const ready = async () => { const can = vi.fn(); const stop = speaker.watchVoices('ro', can); await wait(0); return { can, stop }; };

test('a line is said a breath at a time, with a pause between, and the effects stay soft until it is over', async () => {
  await ready();
  speaker.say('Câte mere sunt? A: 2. B: 3.', 'ro', 0.7);
  expect(texts()).toEqual(['Câte mere sunt?']);
  expect(cur).toMatchObject({ lang: 'ro-RO', volume: 0.7, pitch: 1 });
  await wait(30);
  expect(speaking.now).toBe(true);
  await wait(700);
  expect([texts().length, speaking.now]).toEqual([1, true]);
  await wait(3000);
  expect(texts()).toEqual(['Câte mere sunt?', 'A: doi.', 'be: trei.']);
  expect(said[1]!.at - said[0]!.at).toBeGreaterThanOrEqual(took + 300);
  expect([said[0]!.voice, speaking.now]).toEqual(['Ioana', false]);
});

test('a line that comes by itself lets what is nearly said end, and is not said over itself', async () => {
  await ready();
  speaker.say('Unu', 'ro', 1, true);
  await wait(100);
  speaker.say('Unu', 'ro', 1, true);
  speaker.say('2', 'ro', 1, true);
  speaker.say('3', 'ro', 1, true);
  expect(synth.cancel).toHaveBeenCalledTimes(1);
  await wait(2000);
  expect(texts()).toEqual(['Unu', 'trei']);
  expect(said[1]!.at - said[0]!.at).toBeGreaterThanOrEqual(took);
});

test('the same words by themselves are not told over and over; asked for, or after a pause, they are', async () => {
  await ready();
  const nag = 'Nu cu asta. Aici îți trebuie buretele.';
  for (let i = 0; i < 3; i++) { speaker.say(nag, 'ro', 1, true); await wait(2000); }
  expect(texts()).toHaveLength(1);
  speaker.say(nag, 'ro', 1); await wait(2000);
  expect(texts()).toHaveLength(2);
  speaker.hush(); speaker.say(nag, 'ro', 1, true); await wait(9000);
  expect(texts()).toHaveLength(3);
  speaker.say(nag, 'ro', 1, true); await wait(2000);
  expect(texts()).toHaveLength(4);
  for (let i = 0; i < 2; i++) { speaker.say('Unu', 'ro', 1, true); await wait(1000); }
  expect(texts().slice(4)).toEqual(['Unu', 'Unu']);
});

test('a long stretch is left after the word it is at, not after the whole of it', async () => {
  await ready();
  took = 6000;
  speaker.say('Fiecare stă lângă perechea lui și vezi dacă rămâne unul singur la urmă de tot', 'ro', 1, true);
  await wait(100);
  speaker.say('Bravo!', 'ro', 1, true);
  await wait(60);
  expect(texts()).toHaveLength(1);
  await wait(500);
  expect(texts()[1]).toBe('Bravo!');
  expect(said[1]!.at - said[0]!.at).toBeLessThan(500);
});

test('a line asked for is said at once, once the browser can take it', async () => {
  await ready();
  took = 6000;
  speaker.say('Atinge și numără merele din coș.', 'ro', 1);
  await wait(100);
  speaker.say('Atinge și numără merele din coș.', 'ro', 1);
  await wait(100);
  expect(texts()).toHaveLength(2);
});

test('a pause, or the page put away, stops it in the middle, and nothing of it comes after', async () => {
  await ready();
  for (const stop of [() => speaker.hush(), () => { hidden = true; document.dispatchEvent(new Event('visibilitychange')); }, () => window.dispatchEvent(new Event('pagehide'))]) {
    said.length = 0; hidden = false;
    for (const at of [100, took + 50]) {
      speaker.say('Bună, prieten drag. Ce frumos e astăzi aici în poiană la noi!', 'ro', 1);
      await wait(at);
      stop();
      expect([cur, speaking.now]).toEqual([null, false]);
      const n = said.length;
      await wait(9000);
      expect(said).toHaveLength(n);
      hidden = false;
    }
  }
});

test('nothing is said to a hidden page, at no volume, or of a line without a word', async () => {
  await ready();
  speaker.say('Unu', 'ro', 0); speaker.say('…', 'ro', 1); speaker.say('Unu', 'en', 1);
  hidden = true; speaker.say('Unu', 'ro', 1);
  await wait(3000);
  expect([texts(), speaking.now]).toEqual([[], false]);
});

test.each(['no-start', 'no-end'] as const)('a voice with %s is still heard to its end, and the effects come back', async (how) => {
  fault = { Ioana: how };
  await ready();
  took = how === 'no-start' ? 3500 : 600;
  speaker.say('Ce frumos e astăzi aici în poiană! Ce frumos e astăzi aici în poiană!', 'ro', 1);
  await wait(15_000);
  expect([texts().length, speaking.now]).toEqual([2, false]);
});

test('a voice that says nothing is asked twice, then the next one speaks; where none does, all is quiet', async () => {
  fault = { Ioana: 'silent' };
  await ready();
  speaker.say('Bravo!', 'ro', 1);
  await wait(5500);
  expect(said.map((s) => s.voice)).toEqual(['Andrei']);
  await wait(3000);
  fault = { Ioana: 'fails', Andrei: 'fails' };
  said.length = 0;
  speaker.say('Bravo!', 'ro', 1);
  await wait(9000);
  expect([said, speaking.now]).toEqual([[], false]);
});

test('a voice that never ends is cut, and does not keep the effects soft', async () => {
  fault = { Ioana: 'no-end' };
  await ready();
  took = 600_000;
  speaker.say('Bravo!', 'ro', 1);
  await wait(6000);
  expect([cur, speaking.now]).toEqual([null, false]);
});

test('a speech stopped by another part of the app, or refused before a press, ends the line', async () => {
  await ready();
  for (const error of ['canceled', 'interrupted', 'not-allowed']) {
    said.length = 0;
    speaker.say('Bună, prieten drag. Ce frumos e astăzi aici în poiană la noi!', 'ro', 1);
    await wait(100);
    const u = cur!; cur = null; hold.forEach(clearTimeout); u.onerror!({ error });
    await wait(5000);
    expect([texts().length, speaking.now]).toEqual([1, false]);
    // (it was not heard, so it may come again)
    speaker.say('Bună, prieten drag. Ce frumos e astăzi aici în poiană la noi!', 'ro', 1, true);
    expect(texts()).toHaveLength(2);
    speaker.hush();
  }
});

test('a paused browser is woken before a line', async () => {
  await ready();
  synth.paused = true;
  speaker.say('Bravo!', 'ro', 1);
  expect(synth.resume).toHaveBeenCalled();
  expect(texts()).toEqual(['Bravo!']);
});

test('a voice that comes late is found, a better one takes over, and none is looked for once left', async () => {
  list = [];
  const { can, stop } = await ready();
  await wait(1600);
  expect(can).toHaveBeenLastCalledWith(false);
  list = [voice('Andrei')];
  changed.forEach((f) => f());
  await wait(0);
  expect(can).toHaveBeenLastCalledWith(true);
  list = [voice('Andrei'), voice('Ioana')];
  changed.forEach((f) => f());
  await wait(0);
  speaker.say('Bravo!', 'ro', 1);
  expect(said[0]!.voice).toBe('Ioana');
  stop();
  expect(changed).toEqual([]);
});
