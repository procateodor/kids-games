import type { CueOptions, PlayOptions, TuneOptions } from '../player';
import { speaking } from '../speaking';
import { CUES, type CueName, type Score } from './cues';
import { between, RATE } from './dsp';
import { KINDS, phrase, rung, type Kind } from './kinds';
import { oldTone, type OldNote } from './oldTone';
import { PLAIN, render, SOUNDS, type Sound, type SoundName, type Stroke, type Take } from './sounds';

/** The most the sounds of one moment add up to at full volume: over 1 a sum is cut flat and crackles. */
export const ROOM = 0.8;
/** What one sound may take of the room still free: something is always left for the next, so a full moment makes it softer and does not swallow it. */
const SHARE = 0.7;
/** How much of a cue is left while a line is spoken over it: softer, never gone. */
export const UNDER_VOICE = 0.45;
/** The same sound asked for again this soon (two crates broken on one step) is the one already sounding, not a louder one; a whole cue, a little later still. */
const TWIN_S = 0.02, TWIN_CUE_S = 0.06;
/** What is asked for this close together belongs to one moment of the game. */
const STEP_S = 0.012;
/** From one phrase to the next, at least; and how long the next will wait for that. */
const APART_S = 0.25, WAIT_S = 0.18;
/** What is left of a cue beside something much bigger. */
const BESIDE = 0.4;
/** This many cues at once, and no more; of each of two players, so many. */
const CUES_AT_ONCE = 6, OF_TWO = 4;
/** How often a cue under way looks whether the sound was turned off or its volume changed. */
const LOOK_MS = 50;
/** What all the takes kept may weigh, in samples of four bytes: 5 MB, forty seconds. Second takes of what was not heard for longest go first, so the first is still there when it is asked for. */
const KEEP = 1_310_000;
/** More than this many at once is a blur, whatever they are. */
const MANY = 32;
/** The running sum of all that sounds: so many samples a second, as many as go once round. */
const SUM = 16000, LAP = SUM * 5;
/** It knows a take's waves between two of its samples only nearly, and leaves so much for that. */
const FULL = ROOM * 0.94;
/** How fast a hand stills what rings. */
const HAND_S = 0.02;

/** The Glade's five notes, C D E G A: step 0 is C5, 5 the C above, −1 the A below. */
export const stepHz = (step: number): number => 523.25 * 2 ** (Math.floor(step / 5) + [0, 2, 4, 7, 9][((step % 5) + 5) % 5]! / 12);

/* ---------------- the takes: every sound is played once in idle moments, two or three times over, then only heard ---------------- */

interface Shelf { key: string; name: SoundName; stroke: Stroke; hz: number; takes: Take[]; last: number }
/** By name, pitch and strength; the order is the order of use. Shared by all the page's players. */
const shelves = new Map<string, Shelf>();
let kept = 0;

/** The one of a small number of pitches, strengths and lengths that is nearest to what is asked, and its place. */
function shelf(name: SoundName, hz: number, o: PlayOptions): Shelf {
  const s: Sound = SOUNDS[name];
  // one take serves the half-tones beside it, running a little faster or slower
  const near = 440 * 2 ** (Math.round(4 * Math.log2(hz / 440)) / 4);
  const strong = Math.round(Math.min(1, Math.max(0, o.strong ?? 0.5)) * 2) / 2;
  const to = s.held ? Math.round(12 * Math.log2(o.to ?? 1)) : 0;
  const long = s.held ? Math.max(0.04, Math.round((o.long ?? s.long) * 25) / 25) : 0;
  const key = `${name} ${Math.round(near)} ${strong} ${to} ${long}`;
  const at = shelves.get(key) ?? { key, name, stroke: { hz: near, to: near * 2 ** (to / 12), strong, long }, hz: near, takes: [], last: -1 };
  shelves.delete(key);
  shelves.set(key, at);
  return at;
}

function record(at: Shelf) {
  const take = render(at.name, at.stroke);
  at.takes.push(take);
  kept += take.data.length;
  // (what is being heard now keeps its two or three)
  const now = new Set([...shelves.keys()].slice(-12));
  for (const least of [1, 0]) for (const [key, old] of shelves) {
    if (old === at || now.has(key)) continue;
    while (kept > KEEP && old.takes.length > least) { kept -= old.takes.pop()!.data.length; if (!old.takes.length) shelves.delete(key); }
  }
}

const chores: Shelf[] = [];
/** How many takes of a sound are kept: a melody's notes differ by themselves, a bite heard ten times over does not. */
const enough = (at: Shelf) => ((SOUNDS[at.name] as Sound).tuned ? 2 : 3);
/** When the next one is due (−∞: none is). */
let due = -Infinity;
const idle = () => {
  if (typeof window === 'undefined') return; // (the page went while a chore waited)
  const calm = 'requestIdleCallback' in window; // (Safari has none)
  due = performance.now() + (calm ? 250 : 12);
  const some = (left?: IdleDeadline) => {
    due = -Infinity;
    // (as many as the pause has room for: one takes 1 to 3 ms, on a slow processor some 10)
    do {
      const at = chores.shift();
      if (at && shelves.get(at.key) === at && at.takes.length < enough(at)) record(at);
    } while (chores.length && left && left.timeRemaining() > 14);
    if (chores.length) idle();
  };
  if (calm) window.requestIdleCallback(some, { timeout: 250 }); else setTimeout(some, 12);
};
/** One more take of it, when there is a moment; first of all if it is being heard. */
const soon = (at: Shelf, first = false) => {
  const was = chores.indexOf(at);
  if (was >= 0) chores.splice(was, 1);
  if (first) chores.unshift(at); else chores.push(at);
  if (Math.abs(performance.now() - due) > 500) idle();
};

/** What nearly every run has. */
const GAME: readonly CueName[] = ['count', 'go', 'click', 'power', 'fade', 'shield', 'crash', 'golden', 'cleared', 'win', 'lose', 'star1', 'star2', 'star3'];

/** Makes ready what these cues are played with, a take at a time in idle moments, so the first of them is heard as quickly as the tenth. */
export function prepare(cues: readonly CueName[] | 'game') {
  const learn = (name: SoundName, o: PlayOptions) => { const at = shelf(name, pitchOf(name, o), o); if (!at.takes.length && !chores.includes(at)) soon(at); };
  const score: Score = {
    play: (name, o = {}) => { if (name in CUES) CUES[name as CueName][2](score); else learn(name as SoundName, o); },
    tune: (name, steps, o = {}) => { for (const s of steps.flat()) if (s !== null) learn(name, { ...o, step: s, strong: Math.min(1, (o.strong ?? 0.5) * 0.86) }); },
  };
  for (const c of cues === 'game' ? GAME : cues) CUES[c][2](score);
}

/** Never the same take twice in a row: another one, or the same until a second is there. */
function pick(at: Shelf): Take {
  if (!at.takes.length) record(at);
  const n = at.takes.length;
  at.last = n < 2 ? 0 : at.last < 0 ? Math.floor(between(0, n)) : (at.last + 1 + Math.floor(between(0, n - 1))) % n;
  return at.takes[at.last]!;
}

/* ---------------- one player's desk ---------------- */

/** One cue under way: what of it can still be softened or stopped, all together. `to`: when it is as good as over. */
interface Cue { seat: number; kind?: Kind; rank: number; same: string; from: number; to: number; out: GainNode }
interface Note { at: Shelf; hz: number; gain: number; from: number; to: number; cue: Cue }
interface Want { name: SoundName; hz: number; level: number; from: number; o: PlayOptions; cue?: Cue }

const lift = (db: number) => 10 ** (db / 20);
/** A bar, a tine, a string, a pipe: what sings, not what happens. */
const sings = (w: Want) => ['marimba', 'kalimba', 'bell', 'harp', 'pipe', 'sparkle'].includes(w.name);

/** How loud these notes will be together: each one's loudness is known, and near enough how it dies away. Strongest 200 ms. */
function together(notes: readonly Want[]): number {
  const W = 0.2;
  let most = 1e-9;
  for (const { from: t } of notes) {
    let sum = 0;
    for (const n of notes) {
      const s: Sound = SOUNDS[n.name], d = n.from - t, e = 10 ** ((PLAIN + 20 * Math.log10(n.level)) / 10);
      if (d >= W) continue;
      if (s.held) { const long = Math.min(W, n.o.long ?? s.long), l = n.o.long ?? s.long; sum += e * Math.max(0, Math.min(1, (Math.min(t + W, n.from + l) - Math.max(t, n.from)) / long)); }
      else { const fall = s.tuned ? 0.15 : 0.04; sum += e * (d < 0 ? Math.exp(d / fall) : (1 - Math.exp((d - W) / fall)) / (1 - Math.exp(-W / fall))); }
    }
    most = Math.max(most, sum);
  }
  return 10 * Math.log10(most);
}

/** Everything one `Player` sounds with, on its context: the sounds under way, the room they share, the volume. */
export class Mixer implements Score {
  private master: GainNode;
  /** Who is asking, by where they sit: −1 left to 1 right, 0 for who plays alone. Set before each ask. */
  seat = 0;
  /** How long ago what is asked for now should have been, in seconds: it waited for the band. Set before each ask. */
  behind = 0;
  /** The way out from each seat. */
  private readonly ways = new Map<number, AudioNode>();
  private notes: Note[] = [];
  private cues: Cue[] = [];
  /** The cue being written down, before any of it sounds. */
  private book: Want[] | null = null;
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
  }

  /** Until when something sounds, on the context's clock. */
  get end(): number { return Math.max(0, ...this.notes.map((n) => n.to), ...this.coming.map((w) => w.from + 1.5)); }

  /**
   * One cue: written down first, then brought as a whole to the loudness of its kind, and let in beside what sounds already.
   * Without a kind it is as loud as its sounds are by nature, and only gives way to a win.
   */
  cue(kind: Kind | undefined, write: (b: Score) => void, { strong = 0.5, delay = 0, gain = 1 }: CueOptions = {}) {
    delay -= this.behind;
    this.follow();
    const book: Want[] = this.book = [];
    try { write(this); } finally { this.book = null; }
    let notes = book.filter((n) => n.hz > 0); // (a pitch that is no number would stop the game's step)
    if (!notes.length) return;
    const now = this.ctx.currentTime, rank = kind ? KINDS[kind].rank : 3, live = this.cues = this.cues.filter((c) => c.to > now), mine = live.filter((c) => c.seat === this.seat);
    const same = notes.map((n) => `${n.name}${Math.round(n.hz)}`).join();
    // (a landing asked for now and heard later belongs to the moment it is heard in)
    const at = now + delay;
    let level = gain;
    if (kind) {
      const twin = live.find((c) => c.kind === kind && c.same === same && Math.abs(c.from - at) < TWIN_CUE_S);
      if (twin) {
        // (both players' at once: one, from the middle)
        if (twin.seat !== this.seat) { twin.out.connect(this.way()); twin.out.gain.setTargetAtTime(Math.SQRT1_2, at, 0.014); }
        return;
      }
      const beside = mine.filter((c) => c.kind && Math.abs(c.from - at) < STEP_S), top = Math.max(-1, ...beside.map((c) => c.rank));
      // in one moment the bigger is heard whole: the child's own touch is left out, of a gain only the thing stays, not its note
      if (rank < 2 && top > 2) return;
      if (rank < 4 && top > 3) { const things = notes.filter((n) => !sings(n)); if (things.length) notes = things; else level *= BESIDE; }
      for (const c of beside) if (c.rank < 2 && rank > 2) this.fade(c, 0, at); else if (c.rank < 4 && rank > 3) this.fade(c, BESIDE, at);
      const sounding = mine.filter((c) => c.kind && c.from <= at && c.to > at && this.cues.includes(c));
      if (sounding.length >= (this.ways.size > 1 ? OF_TWO : CUES_AT_ONCE)) {
        const least = sounding.reduce((a, b) => (b.rank < a.rank ? b : a));
        if (least.rank > rank) return;
        this.fade(least, 0, at);
      }
      level *= lift(KINDS[kind].from + (KINDS[kind].to - KINDS[kind].from) * strong - together(notes)) * between(0.93, 1.07);
    }
    // two phrases are never sung at once: the next waits a little, and takes the word from the one before
    const phrases = phrase(kind) ? this.cues.filter((c) => c.seat === this.seat && phrase(c.kind)) : [];
    const last = phrases.filter((c) => c.from <= at).at(-1), next = phrases.find((c) => c.from > at);
    if (last && last.rank <= rank) { delay += Math.max(0, Math.min(rank > 4 ? 0 : WAIT_S, last.from + APART_S - at)); this.fade(last, 0, now + delay); }
    const from = now + delay, to = Math.max(...notes.map((n) => n.from + (n.o.long ?? 0.1))) + delay + 0.25;
    if (this.cues.some((c) => c.seat === this.seat && c.rank > 6 && c.rank > rank && c.from <= from && c.to > from)) level *= BESIDE;
    if (rank > 6) for (const c of this.cues) if (c.seat === this.seat && c.rank < rank) this.fade(c, BESIDE, from);
    const cue: Cue = { seat: this.seat, kind, rank, same, from, to, out: this.ctx.createGain() };
    cue.out.connect(this.way());
    this.cues.push(cue);
    for (const n of notes) this.want({ ...n, level: n.level * level, from: n.from + delay, cue });
    if (next) this.fade(cue, 0, next.from);
  }

  /**
   * From the seat to the master. A pan of ±0.35 gives one ear 0.87 of a sound and the other 0.49, so two games as loud as each
   * other come to what one alone would be in the middle.
   */
  private way(): AudioNode {
    let w = this.ways.get(this.seat);
    if (!w) {
      w = this.master;
      if (this.seat && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = this.seat; p.connect(this.master); w = p; }
      this.ways.set(this.seat, w);
    }
    return w;
  }

  /** A cue under way made softer, or (`to` 0) stopped, the notes still to come with it. */
  private fade(c: Cue, to: number, at: number) {
    c.out.gain.setTargetAtTime(to, at, 0.014);
    if (to) return;
    this.cues = this.cues.filter((x) => x !== c);
    this.coming = this.coming.filter((w) => w.cue !== c || w.from < at);
    // (what nobody hears any more keeps no place from what comes next)
    for (const n of this.notes) if (n.cue === c) n.to = Math.min(n.to, at + 0.08);
  }

  /** What a game asks for by one name: a sound, or a cue every game shares. */
  ask(name: SoundName | CueName, o: PlayOptions) {
    // (a power of the game's own is the roll they all share)
    if (!(name in CUES || name in SOUNDS) && name.startsWith('power')) name = 'power';
    if (name in CUES) { const [kind, strong, write] = CUES[name as CueName]; this.cue(o.as ?? kind, write, { strong: o.strong ?? strong, delay: o.delay, gain: o.gain }); }
    else if (o.as) this.cue(o.as, (b) => b.play(name, { ...o, gain: 1, delay: 0 }), { strong: o.strong, delay: o.delay, gain: o.gain });
    else this.cue(undefined, (b) => b.play(name, o));
  }

  /** A game's own line of notes. */
  line(name: SoundName, steps: readonly (number | null | readonly number[])[], o: TuneOptions = {}) {
    if (o.as) this.cue(o.as, (b) => b.tune(name, steps, { ...o, gain: 1, delay: 0 }), { strong: o.strong, delay: o.delay, gain: o.gain });
    else this.cue(undefined, (b) => b.tune(name, steps, o));
  }

  /** (into the book: only `cue` has it sound) */
  play(asked: SoundName | CueName, o: PlayOptions = {}) {
    if (asked in CUES) { // a shared cue within another: the power's roll, and then the power's own thing
      const { late, soft } = this;
      this.late += o.delay ?? 0; this.soft *= o.gain ?? 1;
      try { CUES[asked as CueName][2](this); } finally { this.late = late; this.soft = soft; }
      return;
    }
    const name = asked as SoundName, strong = o.strong ?? 0.5;
    this.book?.push({ name, hz: pitchOf(name, o), level: lift(SOUNDS[name].loud - PLAIN) * (o.gain ?? 1) * this.soft * (0.6 + 0.8 * strong), from: this.ctx.currentTime + this.late + (o.delay ?? 0), o });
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
  tone(freq: number, dur: number, note?: OldNote) {
    const { o, ...n } = oldTone(freq, dur, note);
    this.cue(undefined, () => { this.book?.push({ ...n, from: this.ctx.currentTime + (o.delay ?? 0), o }); });
  }

  private want(w: Want) {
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

  private place({ name, hz, level, from, o, cue }: Want) {
    const { ctx } = this;
    const s: Sound = SOUNDS[name];
    const at = shelf(name, hz, o), now = ctx.currentTime;
    this.notes = this.notes.filter((n) => n.to > now);
    if (this.notes.length >= (cue!.rank > 3 ? 2 : 1) * MANY || this.notes.some((n) => n.at === at && Math.abs(n.hz - hz) < hz * 0.01 && n.cue !== cue && n.gain >= level * 0.8 && Math.abs(n.from - from) < TWIN_S)) return;
    const take = pick(at);
    if (at.takes.length < enough(at)) soon(at, true);
    const rate = (hz / at.hz) * (s.tuned ? between(0.9975, 1.0025) : between(0.955, 1.045));
    const start = Math.max(from, now), whole = take.seconds / rate;
    // struck and held back by a hand: `long`
    const hand = !s.held && o.long && o.long < whole ? o.long : 0;
    const end = start + (hand ? Math.min(whole, hand + 0.1) : whole);
    const gain = this.fit(take, start, rate, end - start, hand, level * between(0.93, 1.07));
    this.notes.push({ at, hz, from: start, to: end, gain, cue: cue! });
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
    src.connect(g).connect(cue!.out);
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
    this.ways.clear();
    this.notes = [];
    this.cues = [];
    this.coming = [];
    this.sum.fill(0);
  }

  private rest() { window.clearInterval(this.look); this.look = 0; }
  dispose() { this.rest(); window.clearTimeout(this.making); this.coming = []; }
}

function pitchOf(name: SoundName, o: PlayOptions): number {
  const step = o.combo === undefined ? o.step : rung(o.combo);
  // (the small bells begin an octave higher than the rest)
  return (o.hz ?? (step === undefined ? SOUNDS[name].hz : stepHz(step) * (name === 'bell' && step < 5 ? 2 : 1))) * (o.pitch ?? 1);
}
