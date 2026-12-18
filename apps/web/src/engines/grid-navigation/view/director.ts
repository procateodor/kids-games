import { animate, type MotionValue } from 'motion/react';
import { EASE, SPRING, t } from '@/design/motion-tokens';
import { play, wait, type DirectorAudio, type FlipRegistry } from '@/engine-kit/stage/play';
import type { Emitted } from '@/engine-kit/types';
import { parseMap } from '../logic/parseMap';
import { cmdKey, DIRS, type Cell, type NavEvent, type NavState } from '../logic/types';
import type { NavConfig } from '../schema';
import type { TupPose } from '@/engine-kit/characters/CharacterRenderer';
import { feetAt, type NavLayout } from './layout';
import type { FxKind } from './fx';

export interface NavCtx {
  speed: number; reduced: boolean; lowPerf: boolean; speakDirections: boolean;
  audio: DirectorAudio;
  config: NavConfig;
  layout: NavLayout;
  tup: { x: MotionValue<number>; y: MotionValue<number>; face: MotionValue<number>; lift: MotionValue<number>; sx: MotionValue<number>; sy: MotionValue<number>; opacity: MotionValue<number> };
  el(id: string): HTMLElement | null;
  flip: FlipRegistry;
  setActive(i: number | null): void;
  setDone(n: number): void;
  setRunning(on: boolean): void;
  /** Trodden earth under a cell Țup has left (games design P2). */
  addTrail(c: Cell): void;
  /** A one-shot effect at a stage point (fx.ts); resolves when it has finished. */
  fx(kind: FxKind, x: number, y: number): Promise<void>;
  /** The grass of a tile shivers where Țup lands. */
  rustle(c: Cell): void;
  pulse(id: 'palette' | 'run' | 'slots' | 'blocks'): void;
  /** A one-shot or held pose of Țup (doc 08 §4.2); null returns to the loops. */
  pose(p: TupPose | null, ms?: number): void;
}

const HOP_RATE = { up: 1.12, down: 0.89, left: 1, right: 1 } as const;
/** Bumps so far, per level: repeated bumps take turns between three gentle reactions, so they stay funny. */
const bumpCount = new WeakMap<NavConfig, number>();
const dist = (a: Cell, b: Cell) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
const SLIDE = 116;
/** How long a hedgehog takes for one cell (the Scene's transition uses the same). */
export const HOG_MS = 260;

/** One cell of a slide across a puddle (D-120): a smooth glide with a lean, splashes, no lift. */
async function slideTo(ctx: NavCtx, from: Cell, to: Cell, signal: AbortSignal) {
  const { tup, layout, speed: k } = ctx;
  const p = feetAt(layout, to);
  if (ctx.reduced) {
    tup.x.set(p.x); tup.y.set(p.y);
    await wait(160 * k, signal);
    return;
  }
  ctx.audio.sfx('hop', { rate: 0.72 });
  const q = feetAt(layout, from);
  void ctx.fx('splash', q.x, q.y);
  await play(signal,
    animate(tup.x, p.x, { duration: t(230, k), ease: 'linear' }),
    animate(tup.y, p.y, { duration: t(230, k), ease: 'linear' }),
    animate(tup.sx, ctx.lowPerf ? [1, 1] : [1, 1.08, 1], { duration: t(230, k) }),
    animate(tup.sy, ctx.lowPerf ? [1, 1] : [1, 0.93, 1], { duration: t(230, k) }));
  ctx.addTrail(from);
}

async function faceTowards(ctx: NavCtx, dir: string, signal: AbortSignal) {
  const want = dir === 'left' ? -1 : dir === 'right' ? 1 : ctx.tup.face.get();
  if (want === ctx.tup.face.get()) return;
  await play(signal, animate(ctx.tup.face, want, { duration: t(120, ctx.speed), ease: EASE.inOut }));
}

async function hopTo(ctx: NavCtx, to: Cell, dir: string, signal: AbortSignal, arc = 0.28, flightMs = 280) {
  const { tup, layout, speed: k } = ctx;
  const c = layout.cell;
  const p = feetAt(layout, to);
  if (ctx.reduced) {
    await play(signal, animate(tup.opacity, 0, { duration: t(100, k) }));
    tup.x.set(p.x); tup.y.set(p.y);
    await play(signal, animate(tup.opacity, 1, { duration: t(140, k) }));
    return;
  }
  const sq = ctx.lowPerf;
  await play(signal, animate(tup.sx, sq ? 1 : 1.08, { duration: t(90, k), ease: EASE.out }), animate(tup.sy, sq ? 1 : 0.88, { duration: t(90, k), ease: EASE.out }));
  ctx.audio.sfx('hop', { rate: HOP_RATE[dir as keyof typeof HOP_RATE] ?? 1 });
  const flight = { duration: t(flightMs, k), times: [0, 0.5, 1], ease: ['easeOut', 'easeIn'] as const };
  await play(signal,
    animate(tup.x, p.x, { duration: t(flightMs, k), ease: EASE.inOut }),
    animate(tup.y, p.y, { duration: t(flightMs, k), ease: EASE.inOut }),
    animate(tup.lift, [0, -arc * c, 0], flight as never),
    animate(tup.sx, sq ? [1, 1, 1] : [1.08, 0.94, 1], flight as never),
    animate(tup.sy, sq ? [1, 1, 1] : [0.88, 1.1, 1], flight as never));
  ctx.audio.sfx('land');
  ctx.rustle(to);
  void ctx.fx('dust', p.x, p.y);
  if (!sq) await play(signal,
    animate(tup.sx, [1, 1.1, 0.97, 1], { duration: t(150, k), times: [0, 0.35, 0.7, 1] }),
    animate(tup.sy, [1, 0.86, 1.03, 1], { duration: t(150, k), times: [0, 0.35, 0.7, 1] }));
}

/** One handler per `nav/*` event; each resolves when its animation has finished (doc 06 §4.1, doc 08 §5). */
export async function navDirector(ctx: NavCtx, e: Emitted<NavState, NavEvent>, signal: AbortSignal): Promise<void> {
  const k = ctx.speed;
  const c = ctx.layout.cell;
  switch (e.type) {
    case 'nav/hop': {
      ctx.pose(null);
      if (ctx.speakDirections && ctx.config.control.mode === 'direct') void ctx.audio.voice(`nav.dir.${e.dir}`, { priority: 'low' });
      await faceTowards(ctx, e.dir, signal);
      ctx.addTrail(e.from);
      await hopTo(ctx, e.to, e.dir, signal);
      // „warmer”: in direct mode the carrot wiggles when a hop brought Țup closer
      if (ctx.config.control.mode === 'direct' && !ctx.reduced) {
        const goal = parseMap(ctx.config.map).goal;
        if (dist(e.to, goal) < dist(e.from, goal) && dist(e.to, goal) > 0)
          ctx.el('goal')?.animate([{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '6deg' }, { rotate: '-3deg' }, { rotate: '0deg' }], { duration: 250 * k, easing: 'ease-in-out' });
      }
      return;
    }
    case 'nav/bump': {
      const direct = ctx.config.control.mode === 'direct';
      if (ctx.speakDirections && direct) void ctx.audio.voice(`nav.dir.${e.dir}`, { priority: 'low' });
      // a locked gate and a hedgehog say why (D-120); in a plan the retry line says it instead
      if (direct && e.into === 'gate') void ctx.audio.voice('nav.gate-closed', { cooldownMs: 6000 });
      if (direct && e.into === 'hedgehog') void ctx.audio.voice('nav.hedgehog', { cooldownMs: 6000 });
      await faceTowards(ctx, e.dir, signal);
      const [dx, dy] = DIRS[e.dir];
      const target = e.into === 'hedgehog' ? ctx.el(`hedgehog:${e.hog}`) : ctx.el(`obstacle:${e.at.col + dx},${e.at.row + dy}`);
      if (ctx.reduced) {
        target?.animate([{ outline: '6px solid var(--retry-500)' }, { outline: '6px solid transparent' }], { duration: 400 });
        await wait(400 * k, signal);
        return;
      }
      const x0 = ctx.tup.x.get();
      const y0 = ctx.tup.y.get();
      const lunge = (e.into === 'edge' || e.into === 'pond' || e.into === 'void' ? 0.25 : 0.35) * c;
      await play(signal, animate(ctx.tup.x, x0 + dx * lunge, { duration: t(120, k), ease: EASE.out }), animate(ctx.tup.y, y0 + dy * lunge, { duration: t(120, k), ease: EASE.out }));
      ctx.audio.sfx('bump');
      // the rock (or bush) wobbles on its foot; then one of three gentle reactions, in turn
      target?.animate([{ rotate: '0deg', scale: '1 1' }, { rotate: '-6deg', scale: '1.04 0.94' }, { rotate: '5deg', scale: '1 1' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 420 * k, easing: 'ease-out' });
      const n = bumpCount.get(ctx.config) ?? 0;
      bumpCount.set(ctx.config, n + 1);
      const home = [animate(ctx.tup.x, x0, SPRING.home), animate(ctx.tup.y, y0, SPRING.home)];
      if (n % 3 === 1) {
        // a little startled hop back, then a look at the rock
        ctx.pose('look', 1100);
        void ctx.fx('dust', x0, y0);
        await play(signal, animate(ctx.tup.lift, [0, -0.22 * c, 0], { duration: t(300, k) }), ...home);
      } else if (n % 3 === 2) {
        // a wobbly „boing”: Țup stretches tall and thin, then settles
        ctx.pose('oops', 1000);
        await play(signal,
          animate(ctx.tup.sx, [1, 0.86, 1.08, 0.97, 1], { duration: t(420, k), times: [0, 0.25, 0.5, 0.75, 1] }),
          animate(ctx.tup.sy, [1, 1.16, 0.92, 1.03, 1], { duration: t(420, k), times: [0, 0.25, 0.5, 0.75, 1] }), ...home);
      } else {
        // Țup squashes and sees two stars, in the „oops” pose
        ctx.pose('oops', 1100);
        void ctx.fx('stars', x0, y0 - 1.05 * c);
        await play(signal,
          animate(ctx.tup.sx, [1, 1.14, 0.94, 1], { duration: t(260, k), times: [0, 0.3, 0.7, 1] }),
          animate(ctx.tup.sy, [1, 0.84, 1.06, 1], { duration: t(260, k), times: [0, 0.3, 0.7, 1] }), ...home);
      }
      await wait(220 * k, signal);
      return;
    }
    case 'nav/slide': {
      // D-120: the puddle carries him on, feet together, no hop; a splash where he skims (none under reduced motion)
      void ctx.audio.voice('nav.puddle', { cooldownMs: 12000, priority: 'low' });
      await slideTo(ctx, e.from, e.to, signal);
      return;
    }
    case 'nav/key': {
      ctx.audio.sfx('collect', { rate: 1.12 });
      void ctx.audio.voice('nav.key', { cooldownMs: 4000 });
      ctx.pose('cheer', 700);
      const p = feetAt(ctx.layout, e.at);
      void ctx.fx('sparkle', p.x, p.y - 0.4 * c);
      for (const g of e.gates) void ctx.fx('sparkle', feetAt(ctx.layout, g).x, feetAt(ctx.layout, g).y - 0.5 * c);
      if (!ctx.reduced) await play(signal, animate(ctx.tup.lift, [0, -0.2 * c, 0], { duration: t(280, k) }));
      await wait(320 * k, signal);
      return;
    }
    case 'nav/hogs':
      // the scene walks each hedgehog to its new cell from the shown state (Scene `Hedgehog`); wait while it walks
      if (e.moves.some((m) => m.from.col !== m.to.col || m.from.row !== m.to.row)) ctx.audio.sfx('step', { rate: 0.8 });
      await wait((ctx.reduced ? 120 : HOG_MS) * k, signal);
      return;
    case 'nav/collect': {
      ctx.audio.sfx('collect', { rate: e.remaining === 0 && parseMap(ctx.config.map).collectibles.length > 1 ? 1.06 : 1 });
      // a short cheer for each carrot, with a sparkle where it was (fx and the hop skip under reduced motion)
      ctx.pose('cheer', 500);
      const p = feetAt(ctx.layout, e.at);
      void ctx.fx('sparkle', p.x, p.y - 0.4 * c);
      if (!ctx.reduced) await play(signal, animate(ctx.tup.lift, [0, -0.14 * c, 0], { duration: t(240, k) }));
      else await wait(240 * k, signal);
      return;
    }
    case 'nav/burrow-closed':
      void ctx.audio.voice('nav.burrow-closed', { cooldownMs: 6000 });
      ctx.el('goal')?.animate([{ rotate: '0deg' }, { rotate: '-3deg' }, { rotate: '3deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 300 * k });
      await wait(400 * k, signal);
      return;
    case 'nav/arrive': {
      ctx.audio.sfx('arrive');
      const goal = ctx.el('goal');
      if (ctx.reduced) {                                          // doc 08 §9.2: a short fade, nothing travels
        goal?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
        await wait(640 * k, signal);
        return;
      }
      const x0 = ctx.tup.x.get();
      const y0 = ctx.tup.y.get();
      await play(signal, animate(ctx.tup.lift, [0, -0.35 * c, 0], { duration: t(260, k) }));
      if (e.goal === 'carrot') {
        // he munches the carrot: three bites, crumbs, a crunch each (games design P2)
        if (goal) goal.style.zIndex = '40';                       // held up in front of his mouth
        goal?.animate([{ translate: '0 0', scale: '1' }, { translate: `0 ${-0.5 * c}px`, scale: '0.8' }], { duration: 220 * k, fill: 'forwards', easing: 'ease-out' });
        await wait(200 * k, signal);
        for (let i = 0; i < 3; i++) {
          ctx.audio.sfx('collect', { rate: 0.7 + 0.08 * i });
          goal?.animate([{ scale: `${0.8 - 0.22 * i}` }, { scale: `${0.8 - 0.22 * (i + 1)}` }], { duration: 160 * k, fill: 'forwards' });
          void ctx.fx('crumbs', x0, y0 - 0.62 * c);
          await play(signal, animate(ctx.tup.sy, [1, 0.93, 1], { duration: t(170, k) }), animate(ctx.tup.sx, [1, 1.05, 1], { duration: t(170, k) }));
        }
        goal?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 * k, fill: 'forwards' });
      } else {
        goal?.animate([{ scale: '1' }, { scale: '1.12' }, { scale: '1' }], { duration: 300 * k });
      }
      // a happy jump with sparkles; the celebration carries on in the cheer pose while the host's success plays
      ctx.pose('cheer', 1600);
      void ctx.fx('sparkle', x0, y0 - 0.5 * c);
      await play(signal, animate(ctx.tup.lift, [0, -0.5 * c, 0, -0.18 * c, 0], { duration: t(620, k), times: [0, 0.35, 0.65, 0.82, 1] }));
      return;
    }
    case 'nav/program-changed': {
      if (e.change === 'add') {
        ctx.audio.sfx('block-add');
        const id = `block:${e.index}`;
        const slides = later(ctx, e.index + 1, -SLIDE);
        await Promise.all([
          ctx.flip.play(signal, { only: (x) => x === id, from: { [id]: ctx.flip.before(`command:${cmdKey(e.command)}`) },
            transition: ctx.reduced ? { duration: t(160, k), ease: 'linear' } : SPRING.snap }),
          slides(signal),
        ]);
      } else {
        ctx.audio.sfx('block-remove');
        await later(ctx, e.index, SLIDE)(signal);
      }
      return;
    }
    case 'nav/run-start':
      ctx.pose('ready', 60_000);
      ctx.setRunning(true);
      ctx.setDone(0);
      ctx.audio.sfx('run');
      await wait(300 * k, signal);
      return;
    case 'nav/step-start':
      ctx.setActive(e.index);
      ctx.audio.sfx('step');
      await wait(120 * k, signal);
      return;
    case 'nav/step-end':
      ctx.setActive(null);
      ctx.setDone(e.index + 1);
      await wait(280 * k, signal);
      return;
    case 'nav/run-end':
      ctx.setActive(null);
      ctx.setDone(0);
      if (e.outcome === 'won' && e.unusedFrom !== undefined) {
        // he got there early: a look at the extra blocks (greyed by the view), then the celebration goes on
        ctx.pose('look', 900);
        await wait(900 * k, signal);
        ctx.pose('cheer', 1200);
        return;
      }
      if (e.outcome === 'won') { ctx.pulse('blocks'); await wait(300 * k, signal); }
      else if (e.outcome === 'bumped') {
        ctx.el(`block:${e.failedIndex}`)?.animate([{ rotate: '0deg' }, { rotate: '-6deg' }, { rotate: '6deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], { duration: 360 * k });
        await wait(360 * k, signal);
      } else { ctx.pose('look', 1600); ctx.pulse('slots'); await wait(400 * k, signal); }
      if (e.outcome !== 'short') ctx.pose(null);
      return;
    case 'nav/return': {
      const dist = Math.abs(e.from.col - e.to.col) + Math.abs(e.from.row - e.to.row);
      await hopTo(ctx, e.to, e.from.col > e.to.col ? 'left' : 'right', signal, 0.6, Math.min(700, 420 + 40 * dist));
      return;
    }
    case 'nav/reset-collectibles': {
      const n = parseMap(ctx.config.map).collectibles.length;
      await wait((260 + 80 * Math.max(0, n - 1)) * k, signal);
      return;
    }
    case 'feedback/retry':
      ctx.pose('oops', 900);
      return;
    case 'feedback/notice':
      if (e.reason === 'empty-program') ctx.pulse('palette');
      if (e.reason === 'track-full') ctx.pulse('run');
      return;
    default:
      return;
  }
}

/** Blocks at slots from `from` on slide in from `offset` units (doc 08 §5.4). */
function later(ctx: NavCtx, from: number, offset: number) {
  return (signal: AbortSignal) => {
    const anims = [];
    for (let j = from; j < (ctx.config.control.slots ?? 0); j++) {
      const el = ctx.el(`block:${j}`);
      if (!el) continue;
      anims.push(animate(el, { x: [offset, 0] }, ctx.reduced ? { duration: 0.01 } : SPRING.snap));
    }
    return play(signal, ...anims);
  };
}
