import type { PlayOptions, TuneOptions } from '../player';
import { speaking } from '../speaking';
import { CUES, type CueName, type Score } from './cues';
import { between, RATE } from './dsp';
import { render, SOUNDS, type Sound, type SoundName, type Stroke, type Take } from './sounds';

/** The most the sounds of one moment add up to at full volume: over 1 a sum is cut flat and crackles. */
export const ROOM = 0.8;
/** What one sound may take of the room still free: something is always left for the next, so a full moment makes it softer and does not swallow it. */
const SHARE = 0.7;
/** How much of a cue is left while a line is spoken over it: softer, never gone. */
export const UNDER_VOICE = 0.45;
/** The same sound asked for again this soon (two crates broken on one step) is the one already sounding, not a louder one. */
const TWIN_S = 0.02;
/** How often a cue under way looks whether the sound was turned off or its volume changed. */
const LOOK_MS = 50;
/** An ordinary sound's height, as the triangle of the same loudness would have it. */
const PLAIN = 0.07;
/** What all the takes kept may weigh, in samples of four bytes: 4 MB, half a minute. The ones not heard for longest go first. */
const KEEP = 1 << 20;
/** More than this many at once is a blur, whatever they are. */
const MANY = 32;
/** The running sum of all that sounds: so many samples a second, as many as go once round. */
const SUM = 16000, LAP = SUM * 8;
/** It knows a take's waves between two of its samples only nearly, and leaves so much for that. */
const FULL = ROOM * 0.94;
/** How fast a hand stills what rings. */
const HAND_S = 0.02;

/** The Glade's five notes, C D E G A: step 0 is C5, 5 the C above, −1 the A below. */
export const stepHz = (step: number): number => 523.25 * 2 ** (Math.floor(step / 5) + [0, 2, 4, 7, 9][((step % 5) + 5) % 5]! / 12);

/* ---------------- the takes: every sound is played once in idle moments, two or three times over, then only heard ---------------- */

interface Shelf { name: SoundName; stroke: Stroke; hz: number; takes: Take[]; last: number }
/** By name, pitch and strength; the order is the order of use. Shared by all the page's players. */
const shelves = new Map<string, Shelf>();
let kept = 0;

/** The one of a small number of pitches, strengths and lengths that is nearest to what is asked, and its place. */
function shelf(name: SoundName, hz: number, o: PlayOptions): Shelf {
  const s: Sound = SOUNDS[name];
  // a melody's instruments are played on every half-tone, the rest every minor third: between two of them the take runs a little faster
  const grain = s.tuned ? 12 : 4;
  const near = 440 * 2 ** (Math.round(grain * Math.log2(hz / 440)) / grain);
  const strong = Math.round(Math.min(1, Math.max(0, o.strong ?? 0.5)) * 3) / 3;
  const to = s.held ? Math.round(12 * Math.log2(o.to ?? 1)) : 0;
  const long = s.held ? Math.max(0.04, Math.round((o.long ?? s.long) * 25) / 25) : 0;
  const key = `${name} ${Math.round(near)} ${strong} ${to} ${long}`;
  const at = shelves.get(key) ?? { name, stroke: { hz: near, to: near * 2 ** (to / 12), strong, long }, hz: near, takes: [], last: -1 };
  shelves.delete(key);
  shelves.set(key, at);
  return at;
}

function record(at: Shelf) {
  const take = render(at.name, at.stroke);
  at.takes.push(take);
  kept += take.data.length;
  for (const [key, old] of shelves) {
    if (kept <= KEEP) break;
    if (old === at) continue;
    for (const t of old.takes) kept -= t.data.length;
    shelves.delete(key);
  }
}

const chores: Shelf[] = [];
/** How many takes of a sound are kept: a melody's notes differ by themselves, a bite heard ten times over does not. */
const enough = (at: Shelf) => ((SOUNDS[at.name] as Sound).tuned ? 2 : 3);
/** When the next one is due (−∞: none is). */
let due = -Infinity;
const idle = () => {
  due = performance.now() + 12;
  window.setTimeout(() => {
    due = -Infinity;
    const at = chores.shift();
    if (at && at.takes.length < enough(at)) record(at);
    if (chores.length) idle();
  }, 12);
};
/** One more take of it, when there is a moment; first of all if it is being heard. */
const soon = (at: Shelf, first = false) => { if (first) chores.unshift(at); else chores.push(at); if (performance.now() > due + 500) idle(); };

/** Never the same take twice in a row: another one, or the same until a second is there. */
function pick(at: Shelf): Take {
  if (!at.takes.length) record(at);
  const n = at.takes.length;
  at.last = n < 2 ? 0 : at.last < 0 ? Math.floor(between(0, n)) : (at.last + 1 + Math.floor(between(0, n - 1))) % n;
  return at.takes[at.last]!;
}

/* ---------------- one player's desk ---------------- */

interface Note { at: Shelf; gain: number; from: number; to: number }
interface Want { name: SoundName; hz: number; level: number; from: number; o: PlayOptions }

/** Everything one `Player` sounds with, on its context: the sounds under way, the room they share, the volume. */
export class Mixer implements Score {
  private master: GainNode;
  private notes: Note[] = [];
  /** Notes to come whose take is not made yet: made one at a time, well before they are due. */
  private coming: Want[] = [];
  private readonly sum = new Float32Array(LAP);
  private swept = 0;
  private making = 0;
  private look = 0;
  private volume = 0;
  private under = false;
  /** Where a cue under way stands: its own delay and loudness, over those of its notes. */
  private late = 0;
  private soft = 1;

  constructor(private readonly ctx: AudioContext, private readonly level: () => number) {
    this.master = this.newMaster();
    // the cues every game has, while the player counts down
    const learn: Score = { play: (name, o = {}) => this.learn(name, o), tune: (name, steps, o = {}) => { for (const s of steps.flat()) if (s !== null) this.learn(name, { ...o, step: s }); } };
    for (const c of ['count', 'go', 'click', 'win', 'power', 'fade', 'shield', 'crash', 'lose', 'mark'] as const) CUES[c](learn);
  }

  private learn(name: SoundName, o: PlayOptions) { const at = shelf(name, pitchOf(name, o), o); if (!at.takes.length && !chores.includes(at)) soon(at); }

  /** Until when something sounds, on the context's clock. */
  get end(): number { return Math.max(0, ...this.notes.map((n) => n.to), ...this.coming.map((w) => w.from + 1.5)); }

  /** A sound, a cue or a note of the old kind, as the player was asked for it. */
  ask(name: SoundName | CueName, o: PlayOptions) {
    this.follow();
    if (name in CUES) {
      this.late = o.delay ?? 0; this.soft = o.gain ?? 1;
      try { CUES[name as CueName](this); } finally { this.late = 0; this.soft = 1; }
    } else this.play(name as SoundName, o);
  }

  /** A game's own line of notes. */
  line(name: SoundName, steps: readonly (number | null | readonly number[])[], o: TuneOptions = {}) { this.follow(); this.tune(name, steps, o); }

  play(name: SoundName, o: PlayOptions = {}) {
    const strong = o.strong ?? 0.5;
    this.want({ name, hz: pitchOf(name, o), level: PLAIN * SOUNDS[name].loud * (o.gain ?? 1) * this.soft * (0.6 + 0.8 * strong), from: this.ctx.currentTime + this.late + (o.delay ?? 0), o });
  }

  /** As a player would: the first and the last note a little firmer, no two quite even, the last one let ring. */
  tune(name: SoundName, steps: readonly (number | null | readonly number[])[], o: TuneOptions = {}) {
    const every = o.every ?? 0.1, strong = o.strong ?? 0.5, last = steps.length - 1;
    steps.forEach((s, i) => {
      if (s === null) return;
      const chord = typeof s === 'number' ? [s] : s;
      const edge = i === 0 || i === last;
      const at = (o.delay ?? 0) + i * every + (i ? between(-0.045, 0.045) * every : 0) + (i === last && i ? 0.06 * every : 0);
      chord.forEach((step, k) => this.play(name, {
        ...o, step, long: i === last && !(SOUNDS[name] as Sound).held && o.long ? o.long * 1.6 : o.long, delay: at + k * 0.011,
        strong: Math.min(1, strong * (edge ? 1 : 0.86)), gain: (o.gain ?? 1) * (edge ? 1 : 0.88) * (chord.length > 1 ? 0.78 : 1),
      }));
    });
  }

  /** A note of the games written before the band (`tone`): its nearest instrument, as loud as it asked. */
  tone(name: SoundName, hz: number, level: number, o: PlayOptions) {
    this.follow();
    this.want({ name, hz, level, from: this.ctx.currentTime + (o.delay ?? 0), o });
  }

  private want(w: Want) {
    if (!(w.hz > 0)) return; // (a pitch that is no number would stop the game's step)
    // what is due now is played now; the rest of a tune not yet known is made a note at a time, so no frame waits for it
    if (w.from - this.ctx.currentTime < 0.04 || shelf(w.name, w.hz, w.o).takes.length) this.place(w);
    else { this.coming.push(w); this.making ||= window.setTimeout(() => this.next(), 0); }
  }

  private next() {
    this.making = 0;
    const w = this.coming.shift();
    if (w) this.place(w);
    if (this.coming.length) this.making = window.setTimeout(() => this.next(), 0);
  }

  private place({ name, hz, level, from, o }: Want) {
    const { ctx } = this;
    const s: Sound = SOUNDS[name];
    const at = shelf(name, hz, o), now = ctx.currentTime;
    this.notes = this.notes.filter((n) => n.to > now);
    if (this.notes.length >= MANY || this.notes.some((n) => n.at === at && n.gain >= level * 0.8 && Math.abs(n.from - from) < TWIN_S)) return;
    const take = pick(at);
    if (at.takes.length < enough(at)) soon(at, true);
    const rate = (hz / at.hz) * (s.tuned ? between(0.998, 1.002) : between(0.965, 1.035));
    const start = Math.max(from, now), whole = take.seconds / rate;
    // struck and held back by a hand: `long`
    const hand = !s.held && o.long && o.long < whole ? o.long : 0;
    const end = start + (hand ? Math.min(whole, hand + 0.1) : whole);
    const gain = this.fit(take, start, rate, end - start, hand, level * between(0.93, 1.07));
    this.notes.push({ at, from: start, to: end, gain });
    if (!take.buffer) {
      take.buffer = ctx.createBuffer(1, take.data.length, RATE);
      take.buffer.copyToChannel(take.data as Float32Array<ArrayBuffer>, 0);
      take.data = take.buffer.getChannelData(0);
    }
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = take.buffer;
    src.playbackRate.value = rate;
    g.gain.setValueAtTime(gain, start);
    if (hand) g.gain.setTargetAtTime(0, start + hand, HAND_S);
    src.connect(g).connect(this.master);
    src.start(start);
    src.stop(end);
    this.look ||= window.setInterval(() => { this.follow(); if (this.end <= ctx.currentTime) this.rest(); }, LOOK_MS);
  }

  /**
   * The loudest this take may be, up to `level`, so that at no moment it and all that sounds with it come to more than the
   * room there is; and writes it down. The waves themselves are added, as the loudspeaker will: their tops hardly ever meet,
   * so many soft sounds fit where a sum of tops would have turned the last ones away.
   */
  private fit(take: Take, from: number, rate: number, seconds: number, hand: number, level: number): number {
    const { sum } = this, now = Math.floor(this.ctx.currentTime * SUM), at = Math.round(from * SUM);
    // what has been heard makes place for what is to come
    if (now - this.swept >= LAP) sum.fill(0); else for (let i = this.swept; i < now; i++) sum[i % LAP] = 0;
    this.swept = Math.max(now, this.swept);
    const n = Math.min(Math.floor(seconds * SUM), LAP - (at - now)), step = (RATE / SUM) * rate, still = hand ? hand * SUM : n;
    const heard = new Float32Array(Math.max(0, n));
    let most = level;
    for (let i = 0; i < n; i++) {
      const v = heard[i] = (take.data[Math.floor(i * step)] ?? 0) * (i > still ? Math.exp((still - i) / (HAND_S * SUM)) : 1), was = sum[(at + i) % LAP]!;
      const free = v > 0 ? FULL - was : FULL + was;
      if (most * Math.abs(v) > free * SHARE) most = (free * SHARE) / Math.abs(v);
    }
    for (let i = 0; i < n; i++) sum[(at + i) % LAP]! += heard[i]! * most;
    return most;
  }

  /* ---- the volume and the mute ---- */

  private heard(): number { return this.volume * (this.under ? UNDER_VOICE : 1); }

  private newMaster(): GainNode {
    const m = this.ctx.createGain();
    this.volume = this.level();
    this.under = speaking.now;
    m.gain.value = this.heard();
    m.connect(this.ctx.destination);
    return m;
  }

  private follow() {
    const vol = this.level();
    if (vol === this.volume && speaking.now === this.under) return;
    // (a third of the time each: about 60 ms down under a voice, 200 ms up after it)
    const ease = speaking.now === this.under ? 0.01 : speaking.now ? 0.02 : 0.067;
    this.volume = vol;
    this.under = speaking.now;
    if (vol <= 0) this.silence();
    else if (this.notes.length) this.master.gain.setTargetAtTime(this.heard(), this.ctx.currentTime, ease);
    else this.master.gain.setValueAtTime(this.heard(), this.ctx.currentTime);
  }

  /** Silence now, also for the notes still to come. A short fade, so there is no click. */
  silence() {
    const { ctx, master } = this;
    if (ctx.state === 'running') {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
      window.setTimeout(() => master.disconnect(), 80);
    } else master.disconnect();
    this.master = this.newMaster();
    this.notes = [];
    this.coming = [];
    this.sum.fill(0);
  }

  private rest() { window.clearInterval(this.look); this.look = 0; }
  dispose() { this.rest(); window.clearTimeout(this.making); this.coming = []; }
}

function pitchOf(name: SoundName, o: PlayOptions): number {
  return (o.hz ?? (o.step === undefined ? SOUNDS[name].hz : stepHz(o.step) * (name === 'bell' && o.step < 5 ? 2 : 1))) * (o.pitch ?? 1);
}
