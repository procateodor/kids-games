import type { Locale } from '@poiana/shared';
import { speaking } from './speaking';
import { phrases, spoken, type Phrase } from './spoken';
import { SPEECH_FALLBACK, systemVoices } from './voice';
import { kindOf, ranked } from './voiceRank';

/**
 * The one mouth of the app (D-260): whatever the games, the hub or a profile say goes through here, a breath at a time
 * (spoken.ts), with the device's best voice (voiceRank.ts). A browser's speech is not to be trusted: voices come late,
 * `start` and `end` go missing, a line said right after `cancel` is dropped, a paused page stays paused. So every wait
 * here has an end of its own, and `speaking.now`, which softens the effects, always comes back to false. Fetched when
 * there is first something to say.
 */

/** How fast and how high each kind of voice speaks to a small child; a word or a number by itself is said at its own pace. */
const MANNER = { natural: { rate: 0.94, pitch: 1 }, standard: { rate: 0.9, pitch: 1 }, robot: { rate: 0.8, pitch: 1.1 } } as const;
/** Between `cancel` and the next `speak`: said at once, the next line is dropped by some browsers (Chrome, on Android most of all). */
const SETTLE = 80;
/** A voice that has not begun by now is asked once more, then the next one is. */
const NO_START = 2500;
/** What is nearly said is let out before the next line; the rest is cut after the word it is at, or by this time. */
const NEARLY = 900;
const WORD = 400;
/** The same line by itself, with nothing said in between, is not told again so soon: a child who tries on is not nagged. */
const AGAIN = 6000;
/** An end that never comes: the longest a stretch may take, over what it should. */
const lasts = (text: string, rate: number): number => (350 + text.length * 68) / rate;

interface Line { words: string; parts: Phrase[]; at: number; locale: Locale; volume: number; voice: number; tries: number }
type Timer = ReturnType<typeof setTimeout>;

const voices: Partial<Record<Locale, SpeechSynthesisVoice[]>> = {};
let line: Line | null = null;
/** The next line, waiting for the word to end: one place, the newest has it. */
let next: Line | null = null;
/** What is being said now, kept whole: a browser lets go of one nobody holds, and its `end` with it. */
let now: { u: SpeechSynthesisUtterance; began: number; cut?: boolean } | null = null;
/** The last line told to its end, and when. */
let told = { words: '', at: 0 };
/** When the voice was last cut off. */
let cutAt = -SETTLE;
const timers = new Set<Timer>();

const after = (ms: number, f: () => void): void => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
const clear = (): void => { timers.forEach(clearTimeout); timers.clear(); };

/** Silences the device. True where it was saying something, and needs a moment before it speaks again. */
function silence(): boolean {
  const at = performance.now();
  const synth = window.speechSynthesis as SpeechSynthesis | undefined;
  if (now && (synth?.speaking || synth?.pending)) cutAt = at;
  if (now) { now.u.onstart = now.u.onend = now.u.onerror = now.u.onboundary = null; now = null; }
  clear();
  synth?.cancel();
  return at - cutAt < SETTLE;
}

/** The line is over (`heard`: said to its end), and the one that waits begins. */
function finish(heard = false): void {
  if (line && heard) told = { words: line.words, at: performance.now() };
  now = null; line = null;
  clear();
  if (next) { const n = next; next = null; begin(n, false); return; }
  speaking.now = false;
}

function begin(l: Line, settle: boolean): void {
  line = l; next = null;
  if (settle) after(SETTLE, utter); else utter();
}

/** The stretch the line has come to. */
function utter(): void {
  const l = line;
  const part = l?.parts[l.at];
  const voice = l && voices[l.locale]?.[l.voice];
  if (!l || !part || !voice || document.hidden) { finish(); return; }
  const manner = MANNER[kindOf(voice)];
  const u = new SpeechSynthesisUtterance(part.text);
  const me = { u, began: 0, cut: false };
  const mine = (f: () => void) => () => { if (now === me) f(); };
  u.voice = voice;
  u.lang = voice.lang.replace('_', '-');
  u.rate = manner.rate < 0.9 || part.text.split(' ').length > 2 ? manner.rate : 1;
  u.pitch = manner.pitch;
  u.volume = l.volume;
  const most = lasts(part.text, u.rate) * 2 + 3000;

  const started = mine(() => {
    if (me.began) return;
    me.began = performance.now() || 1;
    speaking.now = true;
    clear();
    // (the voice may end without saying so)
    let quiet = 0;
    const watch = () => after(250, mine(() => {
      quiet = speechSynthesis.speaking === false && !speechSynthesis.pending ? quiet + 1 : 0;
      if (quiet > 1) ended(); else if (performance.now() - me.began > most) { silence(); step(); } else watch();
    }));
    watch();
  });
  const ended = mine(() => { now = null; clear(); step(); });
  u.onstart = started;
  u.onend = ended;
  u.onboundary = mine(() => { started(); if (me.cut) turn(); });
  u.onerror = (e) => { if (now !== me) return; if (/^(?:canceled|interrupted|not-allowed)$/.test(e.error)) { now = null; next = null; finish(); } else another(true); };
  now = me;
  // (a page put away and brought back may find the voice paused, and nothing it is given is said)
  if (speechSynthesis.paused) speechSynthesis.resume();
  speechSynthesis.speak(u);
  after(NO_START, mine(() => { if (speechSynthesis.speaking) started(); else another(false); }));
}

/** What was said is said: a breath, and the next stretch, or the line that waits. */
function step(): void {
  const l = line;
  if (!l || next || l.at + 1 >= l.parts.length) { finish(true); return; }
  const { rest } = l.parts[l.at++]!;
  l.tries = 0;
  after(rest, utter);
}

/** A voice that did not begin is asked once more; one that failed, or did so twice, gives way to the next best of the language. */
function another(failed: boolean): void {
  const l = line;
  const settle = silence();
  if (!l) { finish(); return; }
  if (next) { finish(); return; }
  if (failed || l.tries > 0) { l.voice++; l.tries = 0; } else l.tries++;
  // (no voice left, or three that would not: the line stays on the screen, and the next one tries again from the best)
  if (l.voice > 2 || !voices[l.locale]?.[l.voice]) { finish(); return; }
  after(settle ? SETTLE : 0, utter);
}

/** The waiting line takes over. */
function turn(): void { const n = next; const settle = silence(); if (n) begin(n, settle); else finish(); }

/** Lets the word, or a stretch nearly said, come to its end before the waiting line. */
function handOver(): void {
  const me = now;
  if (!me || !line) { turn(); return; }
  const text = line.parts[line.at]?.text ?? '';
  const left = lasts(text, me.u.rate) - (performance.now() - me.began);
  if (left > NEARLY) me.cut = true;
  after(left > NEARLY ? WORD : NEARLY + 300, () => { if (now === me && next) turn(); });
}

/**
 * Says a line as a person would. One that comes by itself (`soft`) lets the word before it end, and is not said over
 * itself; one a child asked for takes the voice at once.
 */
export function say(words: string, locale: Locale, volume: number, soft = false): void {
  const text = spoken(words, locale);
  const parts = phrases(text);
  if (!parts.length || volume <= 0 || document.hidden || !voices[locale]?.length) return;
  if (soft && ((next ?? line)?.words === text || (!line && /\s.*\s/.test(text) && told.words === text && performance.now() - told.at < AGAIN))) return;
  const l: Line = { words: text, parts, at: 0, locale, volume, voice: 0, tries: 0 };
  if (soft && now?.began) { const waits = next; next = l; if (!waits) handOver(); return; }
  begin(l, silence());
}

/** Stops in the middle of a word: a pause, the way out, the sound turned off. */
export function hush(): void {
  if (line || now || next) { next = null; line = null; silence(); }
  told.words = '';
  speaking.now = false;
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  window.addEventListener('pagehide', hush);
}

/**
 * Looks for a voice of the language and says whether there is one, now and each time the device's list changes (Android
 * and Chrome fill it late, and a better voice may be downloaded meanwhile). Returns what stops the looking.
 */
export function watchVoices(locale: Locale, tell: (can: boolean) => void): () => void {
  if (!SPEECH_FALLBACK || !('speechSynthesis' in window)) { tell(false); return () => {}; }
  let live = true;
  const look = () => void systemVoices(locale).then((all) => { if (live) tell((voices[locale] = ranked(all, locale)).length > 0); });
  look();
  speechSynthesis.addEventListener?.('voiceschanged', look);
  return () => { live = false; window.speechSynthesis?.removeEventListener?.('voiceschanged', look); };
}
