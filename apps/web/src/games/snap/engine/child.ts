import { nextLine, offered, tick, createGame } from './game';
import type { GameConfig, GameState, Rule, Thing, Way } from './types';

/**
 * Children for the tests (never in the app): each reads the sign (or misreads it), has a finger with a speed, a tremor and
 * a time to react, takes the wrong end now and then, and learns from a slip. A level's rules are only as patient as these
 * children need them to be (fair.test.ts).
 */
interface Child {
  /** How often a sign is not minded and the thing simply bent, and the wrong end taken. */
  heedless: number; wrong: number;
  /** How uneven its paces are, how long it takes to react (seconds), its tremor, how often it is impatient. */
  uneven: number; react: number; tremor: number; hasty: number;
  /** How often the finger goes back without letting go, how fast it is, how often it stops short of a springy thing. */
  back: number; pace: number; short: number;
}
export const CHILDREN = {
  small: { heedless: 0.24, wrong: 0.14, uneven: 0.5, react: 0.45, tremor: 0.045, hasty: 0.14, back: 0.25, pace: 0.95, short: 0.3 },
  average: { heedless: 0.08, wrong: 0.05, uneven: 0.33, react: 0.32, tremor: 0.025, hasty: 0.06, back: 0.2, pace: 1, short: 0.14 },
  older: { heedless: 0.03, wrong: 0.02, uneven: 0.22, react: 0.26, tremor: 0.015, hasty: 0.03, back: 0.15, pace: 1.05, short: 0.06 },
} as const satisfies Record<string, Child>;

const DT = 1 / 60;
/** What the hand is about to do: the rule it goes by, how fast and how far. */
interface Plan {
  rule: Rule; side: -1 | 1; dir: -1 | 1; way: Way; v: number; to: number;
  /** hold: since the mark was last looked at, and whether it goes past it at first. */
  look: number; over: boolean; off: number; letGo: boolean; low: number;
  /** beat, heave: seconds since the light (or the pull) was seen, how late the hand is, when it can wait no more, whether it goes. */
  seen: number; late: number; until: number; go: boolean | null; rest: number;
  /** fro: how long a swing is. */
  half: number; quit: number; warned: number | null; still: number; stays: boolean;
  tap: number; on: number; gap: number; down: number;
}

/** Plays a whole game as that child would, with a finger or with the one key; returns how it ended. */
export function childPlays(cfg: GameConfig, child: Child, hand: 'drag' | 'key', seed: number, most = 400): GameState {
  let q = (seed * 2654435761) >>> 0;
  const rnd = () => { q = (q + 0x6d2b79f5) >>> 0; let t = q; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const normal = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const about = (m: number, spread: number) => m * Math.exp(spread * normal());
  const s = createGame(cfg); const i = s.input; const known: Record<string, number> = {};
  let mode = 'look' as 'look' | 'act' | 'react' | 'home'; let wait = 0.6; let t = 0; let raw = 0; let tremor = 0; let id = '';
  let p = {} as Plan; let light = NaN;
  const to = (next: typeof mode, pause = wait) => { mode = next; t = 0; wait = pause; };

  const plan = (th: Thing) => {
    const at = nextLine(th); const line = th.lines[at]!; const key = line.rule + line.way;
    const told = th.slips > 0 ? 0.35 : 1;
    const calm = line.rule === 'plain' || line.rule === 'pile' ? 0 : child.heedless * told * ((known[key] ?? 0) > 1 ? 0.6 : 1.3);
    const rule = rnd() < calm ? 'plain' : line.rule;
    const open = th.lines.flatMap((l, k) => (l.done ? [] : [k]));
    const right = open.length < 2 ? (rnd() < 0.7 ? 1 : -1) : open[0] === at ? -1 : 1;
    // a length is harder to see than a dot, and dots that are gone harder still
    const doubt = child.wrong * told * (th.veiled ? 2.6 : th.spec.sizes ? 1.7 : 1);
    p = {
      rule, side: open.length > 1 && rnd() < doubt ? (-right as -1 | 1) : right, dir: rnd() < 0.88 ? 1 : -1, way: line.way, v: about(2.2, 0.4), to: 1.25 + rnd() * 0.5,
      look: 0, over: false, off: 0, letGo: false, low: 0, seen: NaN, late: 0, until: 99, go: null, rest: 0, half: 0, quit: rnd() < child.hasty ? 0.15 + rnd() * 0.3 : 99, warned: null, still: 0, stays: rnd() < 0.6,
      tap: 0, on: Math.max(2, Math.round(5 + normal() * 6 * child.uneven)), gap: Math.max(4, Math.round(16 + normal() * 24 * child.uneven)), down: 0,
    };
    const u = child.uneven;
    if (rule === 'brisk') p.v = about(4.6, u);
    if (rule === 'gentle') { p.v = about(0.8, u); p.to = 1.3; }
    if (rule === 'hold') { p.v = about(1.7, u); p.off = normal() * u * 0.4; p.to = th.mark + p.off; p.over = rnd() < child.hasty; }
    if (rule === 'beat') { p.v = about(5, u); p.rest = rnd() * 0.5; p.late = line.way === 2 ? about(child.react, 0.22) : Math.max(-0.25, 0.1 + normal() * child.react * 0.55); p.until = rnd() < child.hasty ? 0.4 + rnd() * 1.5 : 99; }
    if (rule === 'heave') { p.v = about(3, u); p.late = about(child.react, 0.3) * 0.6; }
    if (rule === 'fro') { p.to = about(1.05, u * 0.6); p.half = about(0.34, 0.25); }
    if (rule === 'spring') { p.v = about(3.6, u); p.to = rnd() < child.short ? 0.8 + rnd() * 0.45 : 1.62 + normal() * 0.14; }
  };
  const ease = (goal: number, v: number) => { raw += Math.sign(goal - raw) * Math.min(Math.abs(goal - raw), v * DT); };
  /** A firefly on its way is seen coming: seconds until it is over the line, when that is soon (a hop cannot be foreseen). */
  const soon = (th: Thing): number | null => {
    const v = (th.light - light) / DT; light = th.light;
    if (th.lit || th.way === 2 || !v || Number.isNaN(v) || Math.sign(th.light) === Math.sign(v) || Math.abs(v) > 5) return null;
    const left = Math.abs(th.light / v) - 0.35;
    return left > 0 && left < 0.3 ? left : null;
  };
  const watch = (th: Thing) => { const n = soon(th); if (Number.isNaN(p.seen)) { if (n !== null) p.seen = -n; else if (th.lit) p.seen = 0; } if (!Number.isNaN(p.seen)) p.seen += DT; };
  const forget = () => { p.seen = NaN; p.go = null; };

  const drag = (th: Thing) => {
    i.grip = true;
    if (p.warned !== null && p.warned >= 0) { p.warned += DT; if (p.warned > child.react) { p.v *= p.rule === 'gentle' ? 0.5 : 1.8; p.warned = -1; } }
    switch (p.rule) {
      case 'hold': {
        p.look += DT;
        if (p.look > child.react + 0.15) { p.look = 0; p.to = (p.over && t < 1 ? 1.5 : th.mark) + normal() * child.uneven * 0.3; }
        ease(p.dir * p.to, p.way && t > 0.8 ? 1 : p.v); break;
      }
      case 'beat': {
        watch(th);
        const go = p.seen > p.late || t > p.until;
        if (go && p.go === null) p.go = th.lit || !(p.seen > 0.3) || t > p.until || rnd() >= 0.5;
        ease(p.dir * (p.go ? 1.5 : p.rest), p.v);
        if (p.go === false && !th.lit) forget();
        if (p.go && Math.abs(raw) > 1.45 && !th.lit && rnd() < 0.1) { forget(); p.until = 99; }
        break;
      }
      case 'heave': {
        // pulled along with the friend, a little late; or simply held on to
        p.seen = th.wind > 0 ? (Number.isNaN(p.seen) ? 0 : p.seen + DT) : NaN;
        ease(p.stays || p.seen > p.late ? p.dir * p.to : 0, p.v); break;
      }
      case 'fro': { raw += (p.dir * p.to * (Math.floor(t / p.half) % 2 ? -1 : 1) - raw) * Math.min(1, DT * 9); if (t > 2) p.to += 0.2 * DT; break; }
      case 'spring': {
        ease(p.dir * p.to, p.v);
        if (Math.abs(raw) >= p.to) { p.still += DT; if (p.still > child.react) { if (p.stays) p.to = 1.75; else { to('look', 0.5); i.grip = false; } } }
        break;
      }
      default: {
        raw = p.dir * Math.min(p.to, Math.abs(raw) + p.v * (1 + 0.3 * Math.sin((s.timeMs / 1000) * 5.1 + seed)) * child.pace * DT);
        if (Math.abs(raw) >= p.to) { if (p.rule === 'gentle') p.to += 0.3; else if (th.rule === 'pile') { p.still += DT; if (p.still > child.react) { to('look', 0.3); i.grip = false; } } }
      }
    }
    if (mode === 'act') i.raw = raw + tremor;
  };
  const press = (th: Thing): boolean => {
    const a = Math.abs(th.drive);
    switch (p.rule) {
      case 'spring': if (p.to < 1.25 && a > p.to) { to('look', 0.6); return false; } return true;
      case 'gentle': return p.tap++ % (p.on + p.gap) < p.on;
      case 'hold': {
        const goal = p.over ? 1.45 : th.mark + p.off * 1.3;
        if (!p.letGo) { p.letGo = a >= goal - 0.02; return !p.letGo; }
        if (a < th.mark - 0.22 && th.stay < 1) { p.low += DT; if (p.low > child.react) { p.letGo = false; p.low = 0; p.off = normal() * child.uneven * 0.3; p.over = false; } }
        return false;
      }
      case 'beat': {
        watch(th);
        if (!(p.seen > p.late || t > p.until)) return false;
        p.go ??= th.lit || t > p.until || p.seen < 0.3 || rnd() < 0.5;
        if (!p.go) { if (!th.lit) forget(); return false; }
        p.down += DT; if (p.down > 0.55 + rnd() * 0.2) { p.down = 0; forget(); p.until = 99; }
        return true;
      }
      case 'heave': p.seen = th.wind > 0 ? (Number.isNaN(p.seen) ? 0 : p.seen + DT) : NaN; return p.stays || p.seen > p.late;
      case 'fro': p.down += DT; return p.down % (p.half * 1.8) < p.half;
      default: return true;
    }
  };

  for (let n = 0; s.status === 'playing' && n < most * 60; n++) {
    t += DT; i.take = -1;
    const th = s.thing;
    tremor = tremor * 0.86 + normal() * child.tremor * 0.3;
    if (s.phase === 'pick') { i.grip = false; i.push = 0; i.raw = raw = 0; to('look', 0.5); if (rnd() < 0.02) i.take = s.wish >= 0 && rnd() < 0.5 ? s.wish : Math.floor(rnd() * offered(s).length); } else if (s.phase === 'work') {
      const now = `${s.index}/${th.lines.filter((l) => l.done).length}`;
      if (now !== id) { id = now; if (mode === 'act') to('react'); }
      if (mode === 'look') { i.grip = false; i.push = 0; raw = 0; if (t > wait) { plan(th); to('act'); } } else if (mode === 'react') {
        // the hand goes on until it is felt
        if (hand === 'drag') { raw += (p.v ?? 0) * p.dir * child.pace * DT * (Math.abs(raw) < 1.9 ? 1 : 0); i.raw = raw + tremor; }
        if (t > child.react * 0.75) { if (hand === 'drag' && rnd() < child.back) to('home'); else to('look', 0.35 + rnd() * 0.5); }
      } else if (mode === 'home') { ease(0, 3 + rnd()); i.raw = raw + tremor; if (raw === 0 && t > 0.6) { plan(th); to('act'); } } else {
        i.side = hand === 'key' ? 0 : p.side;
        if (p.rule !== 'beat' && p.rule !== 'fro' && t > p.quit && rnd() < 0.5) { to('look', 0.5); i.grip = false; i.push = 0; } else if (t > (p.rule === 'heave' ? 8 : 5) && p.rule !== 'beat') to('look', 0.4); else if (hand === 'drag') drag(th); else i.push = press(th) ? 1 : 0;
      }
    } else if (mode === 'act') to('react'); else if (mode === 'react') { if (t > child.react * 0.75) { if (rnd() > child.back) { to('look', 0.35 + rnd() * 0.6); i.grip = false; raw = 0; } else to('home'); } i.push = 0; } else if (mode === 'home') { ease(0, 3.5); i.raw = raw; i.grip = true; if (raw === 0) to('look', 0.4); } else { t = Math.min(t, 0.2); i.push = 0; i.grip = false; }
    const was = th.lines[nextLine(th)] ?? th.lines[0]!; const key = was.rule + was.way;
    for (const e of tick(s)) {
      if (e.type === 'warn' && p.rule !== 'plain' && p.warned === null && rnd() < 0.75) p.warned = 0;
      if (e.type === 'slip' && mode === 'act') to('react');
      if (e.type === 'snap' || e.type === 'line') known[key] = (known[key] ?? 0) + 1;
    }
  }
  return s;
}
