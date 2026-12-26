import { about, air, between, drip, grains, pipe, push, ring, rnd, room, string, wave, RATE, type Wave } from './dsp';

/** What is asked of an instrument: a pitch (sliding to `to`), how hard (0..1) and, of what is blown or rubbed, how long. */
export interface Stroke { hz: number; to: number; strong: number; long: number }
export interface Sound {
  /** Its own pitch, played when none is asked for. */
  hz: number;
  /** How loud an ordinary stroke is, in LUFS through a phone (band/kinds.ts): a thing heard often is low. */
  loud: number;
  /** Seconds it may ring; of a `held` one, how long it is when nothing is said. */
  long: number;
  /** Blown, rubbed or poured: as long as is asked, and its pitch may slide. The rest is struck, and rings by itself. */
  held?: true;
  /** Plays a melody: its pitch is kept exactly. Of the rest, no two are quite the same size. */
  tuned?: true;
  /** How much of the room is round it. */
  wet?: number;
  make(out: Wave, s: Stroke): void;
}

/** The lower a bar, the longer it rings. */
const slow = (hz: number, by: number) => (523 / hz) ** by;

/** The Glade's band: struck wood, thumbed tines, small bells, a plucked string, a clay pipe, skins and seeds, and the things of the meadow. */
export const SOUNDS = {
  /* ---- tuned: `step` or `hz` ---- */

  /** Wooden bars under a soft mallet, tuned 1 : 3.9 : 9.2; warm and round. C4 to C6. The band's first voice: gains, right answers. */
  marimba: { hz: 523.25, loud: -30, long: 0.9, tuned: true, make(out, { hz, strong }) {
    const t = 0.85 * slow(hz, 0.6);
    // the note, the same bar's other face a hair away (they beat, slowly), and the two the bar is tuned to
    ring(out, [[hz, t, 0.8], [about(hz * 1.0022, 0.0008), t * 0.75, 0.28], [about(3.93 * hz, 0.006), t * 0.24, 0.5], [about(9.24 * hz, 0.01), t * 0.08, 0.3]], push((0.52 - 0.28 * strong) * slow(hz, 0.45)));
    ring(out, [[about(410, 0.05), 0.035, 0.14], [about(980, 0.08), 0.014, 0.1]], push(0.5));
    air(out, { dur: 0.014, hz: 1500, q: 0.7, amp: 0.05 + 0.08 * strong, up: 0.2 });
  } },
  /** Steel tines on a wooden box, plucked by a thumb: small, sweet, close. C4 to C6. Soft things: a hint, a turn, a wish. */
  kalimba: { hz: 523.25, loud: -31.5, long: 1, tuned: true, make(out, { hz, strong }) {
    const t = 0.95 * slow(hz, 0.45);
    ring(out, [[hz, t, 1], [about(hz * 1.004, 0.001), t * 0.7, 0.25], [about(5.42 * hz, 0.01), 0.13, 0.34 + 0.2 * strong]], push((0.32 - 0.15 * strong) * slow(hz, 0.3)));
    ring(out, [[about(290, 0.04), 0.07, 0.16], [about(615, 0.04), 0.045, 0.12]], push(0.7));
    // the thumb slides off the tine: skin first, then the nail
    air(out, { dur: between(0.014, 0.024), hz: between(1200, 1700), q: 0.6, amp: between(1.5, 2.2) + 0.5 * strong, up: 0.35, dull: 2.2 });
  } },
  /** A small glockenspiel, 1 : 2.76 : 5.4, held short of shrill. C6 to C7. A light on top: gold, a star, a mark. */
  bell: { hz: 1046.5, loud: -33, long: 1.1, tuned: true, make(out, { hz, strong }) {
    const t = 1.25 * (1047 / hz) ** 0.5;
    ring(out, [[hz, t, 1], [about(2.756 * hz, 0.003), t * 0.3, 0.3 + 0.2 * strong], [about(5.404 * hz, 0.005), t * 0.1, 0.12 + 0.1 * strong], [about(hz * 1.0017, 0.0006), t * 0.8, 0.22]], push(0.34 - 0.16 * strong));
    air(out, { dur: 0.009, hz: 3000, q: 0.7, amp: 0.2 + 0.08 * strong, up: 0.2 });
  } },
  /** One string of a small harp, plucked by a finger. G3 to C6. Runs up and down, a thing that opens. */
  harp: { hz: 392, loud: -31, long: 1, tuned: true, make(out, { hz, strong }) {
    string(out, hz, 1.05 * slow(hz, 0.4), 0.2 + 0.34 * strong, 1);
    ring(out, [[about(235, 0.03), 0.1, 0.2], [about(455, 0.03), 0.07, 0.16], [about(1100, 0.05), 0.02, 0.1]], push(0.8));
  } },
  /** An ocarina, a little breath round it; slides `to` another pitch. C5 to C6. A call, a question, a friend. Never long. */
  pipe: { hz: 659.25, loud: -32, long: 0.22, held: true, tuned: true, make(out, { hz, to, strong, long }) { pipe(out, { hz, to, dur: long, amp: 1, air: 0.2 + 0.14 * strong }); } },
  /** A hollow wooden block, 500 to 1400: a tick, a count. It has a height, not a note. */
  block: { hz: 784, loud: -34, long: 0.14, wet: 0.8, make(out, { hz, strong }) {
    ring(out, [[about(hz, 0.015), between(0.065, 0.095), 1], [about(1.51 * hz, 0.06), between(0.035, 0.06), between(0.3, 0.95)], [about(2.74 * hz, 0.08), between(0.02, 0.035), between(0.25, 0.75) + 0.2 * strong]], push(between(0.35, 0.6) - 0.2 * strong));
    air(out, { dur: between(0.009, 0.017), hz: between(1700, 2900), q: 0.5, amp: between(0.25, 0.55) + 0.2 * strong, up: 0.12 });
  } },

  /* ---- skins and seeds ---- */

  /** A small hand drum, the skin a little higher as it is struck. */
  drum: { hz: 210, loud: -34, long: 0.34, make(out, { hz, strong }) {
    drip(out, { hz: hz * 1.28, to: hz, t60: 0.3, amp: 0.8, soft: 0.002 });
    ring(out, [[1.594 * hz, 0.17, 0.6], [2.136 * hz, 0.13, 0.55], [2.65 * hz, 0.1, 0.4], [3.6 * hz, 0.06, 0.3]].map(([f, t, a]) => [about(f!, 0.015), t!, a!] as const), push(1.6 - 0.8 * strong));
    air(out, { dur: 0.02, hz: 1500, q: 0.7, amp: 0.1 + 0.18 * strong, up: 0.12 });
  } },
  /** Seeds in a gourd, one shake. */
  shaker: { hz: 3700, loud: -40, long: 0.1, wet: 0.5, make(out, { hz, strong }) {
    air(out, { dur: 0.085, hz, q: 1.1, amp: 0.6, up: 0.55 - 0.25 * strong, bow: 1.6, grain: 0.35 });
    grains(out, { at: 0.03, dur: 0.045, n: 12, hz: [hz * 0.7, hz * 1.25], t60: [0.004, 0.009], amp: 0.9 });
  } },

  /* ---- the meadow: `pitch` 1 is its natural size, less is bigger ---- */

  /** A bite into an apple or a carrot: a burst of small breaks, then the chewing of it. */
  crunch: { hz: 1500, loud: -32, long: 0.2, wet: 0.5, make(out, { hz, strong }) {
    ring(out, [[hz * 0.27, 0.035, 0.5], [hz * 0.5, 0.028, 0.5]], push(1.2));
    air(out, { dur: 0.03, hz, q: 0.6, amp: 0.4 + 0.2 * strong, up: 0.08 });
    grains(out, { dur: 0.035, n: 22, hz: [hz * 0.6, hz * 2.5], t60: [0.003, 0.012], amp: 1.3, bow: 1.4 });
    grains(out, { at: about(0.055, 0.15), dur: 0.09, n: 14 + Math.round(12 * strong), hz: [hz * 0.5, hz * 2], t60: [0.003, 0.01], amp: 0.75, bow: 1.3 });
  } },
  /** A cork out of a small bottle, a seed pod, a bubble: „poc”. */
  pop: { hz: 480, loud: -33, long: 0.14, wet: 0.7, make(out, { hz, strong }) {
    drip(out, { hz, to: hz * 1.75, t60: 0.085, amp: 1, soft: 0.0009 });
    ring(out, [[hz * 2.9, 0.016, 0.3]], push(0.4));
    air(out, { dur: 0.009, hz: hz * 3.6, q: 0.7, amp: 0.16 + 0.2 * strong, up: 0.12 });
  } },
  /** A drop into still water: „plic”, and the small one it throws up. */
  drop: { hz: 820, loud: -33, long: 0.26, make(out, { hz, strong }) {
    air(out, { dur: 0.004, hz: 3000, q: 0.8, amp: 0.1, up: 0.3 });
    drip(out, { at: 0.006, hz, to: hz * 1.5, t60: 0.13, amp: 1, soft: 0.003, late: 1.3 });
    drip(out, { at: about(0.085, 0.2), hz: about(hz * 1.55, 0.06), to: hz * 2.2, t60: 0.06, amp: 0.2 + 0.2 * strong, soft: 0.002 });
  } },
  /** Something falls into the pond: the water thrown up, and the bubbles after it. */
  splash: { hz: 1500, loud: -31, long: 0.5, make(out, { hz, strong }) {
    air(out, { dur: 0.4, hz: hz * 1.5, to: hz * 0.75, q: 0.5, amp: 0.7, up: 0.06, bow: 3, grain: 0.35 });
    drip(out, { hz: hz * 0.24, to: hz * 0.36, t60: 0.14, amp: 0.6, soft: 0.004 });
    for (let i = 0, n = 9 + Math.round(6 * strong); i < n; i++) { const f = hz * between(0.4, 1.3); drip(out, { at: 0.03 + 0.33 * rnd(), hz: f, to: f * 1.5, t60: between(0.04, 0.09), amp: between(0.1, 0.42), soft: 0.002 }); }
  } },
  /** Air moved by something quick; slides `to` where it goes. */
  whoosh: { hz: 520, loud: -37, long: 0.26, held: true, wet: 0.6, make(out, { hz, to, strong, long }) {
    air(out, { dur: long, hz, to: to === hz ? hz * 0.85 : to, top: Math.max(hz, to) * (1.7 + 0.6 * strong), q: 1.5, amp: 1, up: 0.42, bow: 1.7, dull: 1.6 });
    air(out, { dur: long, hz: Math.max(hz, to) * 2.4, q: 0.7, amp: 0.06 + 0.12 * strong, up: 0.45, bow: 2.4, dull: 1.5 });
  } },
  /** Leaves, a page, a card on the cloth. */
  rustle: { hz: 2300, loud: -39, long: 0.17, held: true, wet: 0.4, make(out, { hz, strong, long }) {
    air(out, { dur: long, hz, to: hz * 1.2, q: 0.6, amp: 0.7, up: 0.3, bow: 1.5, grain: 0.6, dull: 1.4 });
    grains(out, { dur: long * 0.8, n: 8 + Math.round(12 * strong), hz: [hz * 0.5, hz * 1.6], t60: [0.003, 0.008], amp: 0.7 });
  } },
  /** A knuckle on a wooden box. */
  knock: { hz: 520, loud: -34, long: 0.16, make(out, { hz, strong }) {
    ring(out, [[hz * 0.62, 0.06, 0.35], [hz, 0.075, 1], [hz * 1.71, 0.045, 0.6], [hz * 2.83, 0.025, 0.4]].map(([f, t, a]) => [about(f!, 0.02), t!, a!] as const), push(0.9 - 0.45 * strong));
    air(out, { dur: 0.007, hz: 1900, q: 0.7, amp: 0.08 + 0.1 * strong, up: 0.2 });
  } },
  /** Something soft and round comes down on the grass. */
  thud: { hz: 230, loud: -33, long: 0.26, wet: 0.7, make(out, { hz, strong }) {
    drip(out, { hz: hz * 1.5, to: hz * 0.85, t60: 0.17, amp: 0.8, soft: 0.004 });
    ring(out, [[hz * 2.1, 0.07, 0.8], [hz * 3.3, 0.045, 0.45 + 0.3 * strong]], push(1.3 - 0.5 * strong));
    air(out, { dur: 0.07, hz: 900, to: 600, q: 0.6, amp: 0.2 + 0.2 * strong, up: 0.1, grain: 0.4 });
  } },
  /** Old wood that bends or a gate that opens: it sticks and slips. Up `to` a pitch as it is strained. */
  creak: { hz: 700, loud: -37, long: 0.26, held: true, wet: 0.5, make(out, { hz, to, strong, long }) {
    let t = 0.004;
    for (let p = 0; p < 0.94; p = t / long) {
      const f = hz * (to / hz) ** p, e = Math.sin(Math.PI * Math.min(1, p + 0.08)) ** 0.7;
      ring(out, [[about(f, 0.015), 0.026, 1], [about(f * 1.83, 0.02), 0.018, 0.6], [f * 3.1, 0.01, 0.3]], push(0.5), t, e * between(0.5, 1));
      t += about(0.0125 - 0.005 * strong - 0.003 * p, 0.22);
    }
  } },
  /** A rubber ball, a mushroom, a spring of moss: „boing”, but short. */
  bounce: { hz: 300, loud: -32, long: 0.3, make(out, { hz, strong }) {
    drip(out, { hz, to: hz * (1.5 + 0.35 * strong), t60: 0.24, amp: 1, soft: 0.002, late: 0.8 });
    drip(out, { hz: hz * 2, to: hz * (3 + 0.7 * strong), t60: 0.13, amp: 0.4, soft: 0.002, late: 0.8 });
    air(out, { dur: 0.012, hz: 1300, q: 0.7, amp: 0.1 + 0.1 * strong, up: 0.15 });
  } },
  /** One step on grass and earth, heel and toe. Heard hundreds of times. */
  step: { hz: 900, loud: -43, long: 0.13, wet: 0.3, make(out, { hz, strong }) {
    ring(out, [[hz * 0.3, 0.04, 0.6], [hz * 0.52, 0.03, 0.4]], push(1.8 - 0.8 * strong));
    grains(out, { dur: 0.03, n: 12, hz: [hz * 0.7, hz * 2.6], t60: [0.002, 0.006], amp: 0.5 });
    grains(out, { at: about(0.055, 0.1), dur: 0.035, n: 10, hz: [hz * 0.8, hz * 3], t60: [0.002, 0.006], amp: 0.35 });
  } },
  /** Light on dew: a handful of tiny bells, no two showers alike. */
  sparkle: { hz: 1046.5, loud: -36, long: 0.75, make(out, { hz, strong }) {
    const n = 6 + Math.round(4 * strong);
    for (let i = 0; i < n; i++) { const f = hz * [1.1225, 1.26, 1.4983, 1.6818, 2, 2.2449][Math.floor(rnd() * 6)]!; ring(out, [[f, 0.4, 1], [f * 2.756, 0.08, 0.12]], push(0.3), 0.36 * ((i + rnd() * 0.7) / n) ** 1.2, between(0.35, 1) * (1 - 0.5 * i / n)); }
  } },
  /** Two hands, once. */
  clap: { hz: 1250, loud: -34, long: 0.13, make(out, { hz, strong }) {
    // the palms never meet all at once: three small claps in one, the last the fullest
    for (const [t, a] of [[0, 0.5], [about(0.007, 0.25), 0.6], [about(0.015, 0.2), 1]] as const) air(out, { at: t, dur: 0.05, hz: about(hz, 0.06), to: hz * 0.8, top: hz * (2 + strong), q: 1.1, amp: a, up: 0.04, bow: 4 });
    ring(out, [[about(hz * 0.62, 0.05), 0.03, 0.4], [about(hz * 1.4, 0.05), 0.016, 0.3]], push(0.4), 0.015);
  } },
  /** A cushion, moss, straw, foam: what is soft takes the knock. „Pof”. */
  pof: { hz: 420, loud: -35, long: 0.2, wet: 0.4, make(out, { hz, strong }) {
    air(out, { dur: 0.13, hz: hz * 1.5, to: hz, q: 0.8, amp: 1, up: 0.09, bow: 2.4, grain: 0.25 });
    ring(out, [[hz * 0.55, 0.05, 0.4], [hz * 1.1, 0.035, 0.35]], push(2.2 - 0.8 * strong));
    air(out, { at: 0.012, dur: 0.12, hz: hz * 4, q: 0.6, amp: 0.1 + 0.12 * strong, up: 0.2, bow: 2, grain: 0.5 });
  } },
  /** Cloth, a sponge, a brush, wool: one soft stroke. */
  cloth: { hz: 1100, loud: -39, long: 0.14, held: true, wet: 0.3, make(out, { hz, to, long }) {
    air(out, { dur: long, hz, to: to === hz ? hz * 1.25 : to, top: hz * 1.5, q: 0.7, amp: 1, up: 0.4, bow: 1.5, grain: 0.45, dull: 1.2 });
  } },
  /** A clay pot, a jar, a cup set down: hollow, short, a little glassy. */
  pot: { hz: 620, loud: -34, long: 0.24, make(out, { hz, strong }) {
    ring(out, [[hz, 0.11, 1], [about(1.72 * hz, 0.02), 0.09, 0.55], [about(2.9 * hz, 0.02), 0.05, 0.35 + 0.2 * strong], [about(4.3 * hz, 0.03), 0.025, 0.2]], push(0.5 - 0.2 * strong));
    air(out, { dur: 0.006, hz: 2400, q: 0.7, amp: 0.1, up: 0.2 });
  } },
  /** A dry twig in two hands. */
  crack: { hz: 1700, loud: -32, long: 0.12, wet: 0.7, make(out, { hz, strong }) {
    ring(out, [[hz * 0.42, 0.03, 0.8], [hz, 0.018, 0.8], [hz * 1.75, 0.01, 0.5]], push(0.35));
    grains(out, { dur: 0.012, n: 12, hz: [hz * 0.6, hz * 2.4], t60: [0.002, 0.007], amp: 1.2 });
    grains(out, { at: 0.02, dur: 0.06, n: 5 + Math.round(6 * strong), hz: [hz * 0.7, hz * 2.4], t60: [0.002, 0.006], amp: 0.6, bow: 1.4 });
  } },
  /** Glass or ice touched. */
  clink: { hz: 1650, loud: -34, long: 0.45, tuned: true, make(out, { hz, strong }) {
    ring(out, [[hz, 0.42, 1], [about(2.32 * hz, 0.01), 0.22, 0.32], [about(4.25 * hz, 0.01), 0.08, 0.1 + 0.1 * strong]], push(0.3 - 0.12 * strong));
  } },
  /** Two pebbles. */
  clack: { hz: 1250, loud: -36, long: 0.08, wet: 0.7, make(out, { hz, strong }) {
    ring(out, [[hz, 0.032, 1], [about(1.56 * hz, 0.03), 0.024, 0.7], [about(2.6 * hz, 0.03), 0.012, 0.2 + 0.2 * strong]], push(0.45 - 0.15 * strong));
  } },
  /** A rubber duck. */
  squeak: { hz: 820, loud: -35, long: 0.12, held: true, wet: 0.5, make(out, { hz, to, long }) {
    const end = to === hz ? hz * 1.4 : to;
    pipe(out, { hz, to: end, dur: long, amp: 1, air: 0.25 });
    pipe(out, { hz: hz * 2, to: end * 2, dur: long, amp: 0.3, air: 0.1 });
  } },
  /** The rubber bulb and small reed of a toy car's horn: a hoot, G4 to C6. A friendly one, 0.07 to 0.25 s. */
  horn: { hz: 523.25, loud: -33, long: 0.09, held: true, tuned: true, wet: 0.6, make(out, { hz, to, strong, long }) {
    // the reed's six partials, each as loud as the bell of the horn lets it be: most round 900 Hz, a little round 1900
    const n = Math.round(long * RATE), bell = (f: number) => 1 / (1 + ((f - 900) / 330) ** 2) + 0.3 / (1 + ((f - 1900) / 420) ** 2) + 0.05;
    const amps = [1, 2, 3, 4, 5, 6].map((k) => bell(k * hz) * k ** -0.35 * (k > 2 ? 0.6 + 0.6 * strong : 1) * about(1, 0.12)), up = 0.013 * RATE, down = Math.min(0.03 * RATE, n * 0.35);
    let phase = rnd() * 6;
    for (let i = 0; i < n; i++) {
      const t = i / RATE, p = i / n, cents = -60 * Math.exp(-t / 0.011) - 40 * p * p;
      phase += (2 * Math.PI * hz * (to / hz) ** p * 2 ** (cents / 1200)) / RATE;
      let v = 0;
      for (let k = 0; k < 6; k++) v += amps[k]! * Math.sin((k + 1) * phase + k * k * 0.7);
      out[i]! += 0.5 * v * Math.min(1, i / up) ** 1.3 * Math.min(1, (n - i) / down) * (1 - 0.25 * p);
    }
    air(out, { dur: 0.03, hz: 1300, q: 0.8, amp: 0.3 + 0.15 * strong, up: 0.3 });
    air(out, { at: long * 0.75, dur: Math.max(0.03, long * 0.25), hz: 1000, to: 700, q: 0.8, amp: 0.14, up: 0.3 });
  } },
  /** A small bird, two quick calls. */
  chirp: { hz: 2100, loud: -37, long: 0.2, make(out, { hz }) {
    pipe(out, { hz: hz * 1.12, to: hz * 0.9, dur: 0.06, amp: 0.8, air: 0.06 });
    pipe(out, { at: about(0.085, 0.1), hz: hz * 0.95, to: hz * 1.3, dur: 0.075, amp: 1, air: 0.06 });
  } },
  /** Small wings. */
  flutter: { hz: 850, loud: -38, long: 0.3, held: true, wet: 0.4, make(out, { hz, long }) {
    for (let t = 0, i = 0; t < long - 0.03; t += about(0.055, 0.12), i++) air(out, { at: t, dur: 0.05, hz: about(hz, 0.08), top: hz * 1.6, q: 1.1, amp: (i % 2 ? 0.7 : 1) * (1 - 0.6 * t / long), up: 0.35, bow: 1.4 });
  } },
  /** Wheels or feet over small stones. */
  gravel: { hz: 1500, loud: -40, long: 0.25, held: true, wet: 0.3, make(out, { hz, strong, long }) {
    grains(out, { dur: long * 0.95, n: Math.round(long * (110 + 110 * strong)), hz: [hz * 0.5, hz * 2.1], t60: [0.002, 0.007], amp: 1, fade: 0.5 });
    air(out, { dur: long, hz: hz * 0.5, q: 0.8, amp: 0.25, up: 0.2, bow: 1.2, grain: 0.5 });
  } },
  /** A watering can, a hose: water through small holes. */
  spray: { hz: 2800, loud: -41, long: 0.2, held: true, wet: 0.3, make(out, { hz, long }) { air(out, { dur: long, hz, to: hz * 0.85, q: 0.6, amp: 1, up: 0.2, bow: 1.2, grain: 0.25 }); } },
  /** A few drops of rain, on leaves and in the water. */
  rain: { hz: 1300, loud: -37, long: 0.55, held: true, make(out, { hz, strong, long }) {
    for (let i = 0, n = Math.round(long * (14 + 14 * strong)); i < n; i++) { const f = hz * between(0.6, 1.6); drip(out, { at: (long * 0.85 * (i + rnd())) / n, hz: f, to: f * 1.4, t60: between(0.03, 0.08), amp: between(0.25, 1), soft: 0.0015 }); }
    air(out, { dur: long, hz: 3400, q: 0.5, amp: 0.07, up: 0.3, bow: 1, grain: 0.4 });
  } },
  /** One beat of a small engine, a wooden toy's: played again and again while it runs. */
  putt: { hz: 260, loud: -46, long: 0.12, wet: 0.2, make(out, { hz, strong }) {
    drip(out, { hz: hz * 1.15, to: hz * 0.9, t60: 0.09, amp: 1, soft: 0.004 });
    ring(out, [[hz * 2.02, 0.04, 0.5], [hz * 3.1, 0.025, 0.25 + 0.2 * strong]], push(1.6));
    air(out, { dur: 0.05, hz: hz * 3, q: 0.8, amp: 0.25, up: 0.2 });
  } },
} satisfies Record<string, Sound>;

export type SoundName = keyof typeof SOUNDS;

/** The loudness every take is brought to; the mixer turns it up or down from here. */
export const PLAIN = -30;
/** The effects volume the numbers are meant at. */
const AT = 0.8;
/** Loudness in LUFS (ITU-R BS.1770) of the strongest 200 ms, as a phone's small loudspeaker leaves it: nothing much under 500 Hz. */
export function loudness(x: Wave, rate = RATE): number {
  const k = Math.tan((Math.PI * 500) / rate), a0 = 1 + Math.SQRT2 * k + k * k, b = 1 / a0, a1 = (2 * (k * k - 1)) / a0, a2 = (1 - Math.SQRT2 * k + k * k) / a0;
  // (the ear's lift of 4 dB over some 1.7 kHz, a gentle slope)
  const lift = 1 - Math.exp((-2 * Math.PI * 1700) / rate), w = Math.round(0.2 * rate), y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, low = 0, sum = 0, top = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!, h = b * (v - 2 * x1 + x2) - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = h;
    low += (h - low) * lift;
    const e = y[i] = (1.585 * h - 0.585 * low) ** 2;
    sum += e - (i >= w ? y[i - w]! : 0);
    if (sum > top) top = sum;
  }
  return -0.691 + 10 * Math.log10(top / w + 1e-12);
}

/** One playing of a sound, kept; `data` is the buffer's own memory once there is a buffer. */
export interface Take { data: Wave; seconds: number; buffer?: AudioBuffer }

/** One stroke, played in the room, made as loud as every other (`PLAIN`) and cut where it is no longer heard. */
export function render(name: SoundName, stroke: Stroke): Take {
  const s: Sound = SOUNDS[name];
  const dry = wave((s.held ? stroke.long : s.long) + 0.01);
  s.make(dry, stroke);
  const x = room(dry, s.wet ?? 1);
  let top = 0;
  for (const v of x) if (v > top) top = v; else if (-v > top) top = -v;
  // (no higher than is safe: a very short knock is let off, not blown up)
  const gain = Math.min(10 ** ((PLAIN - loudness(x)) / 20) / AT, 0.75 / (top || 1));
  let n = x.length;
  while (n > 1 && Math.abs(x[n - 1]!) < top * 0.003) n--;
  const data = x.slice(0, Math.min(x.length, n + 160)), fade = Math.min(320, data.length >> 1);
  for (let i = 0; i < data.length; i++) data[i]! *= gain * Math.min(1, (data.length - 1 - i) / fade);
  return { data, seconds: data.length / RATE };
}
