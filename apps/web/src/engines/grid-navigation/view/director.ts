import { animate, type MotionValue } from 'motion/react';
import { EASE, SPRING, t } from '@/design/motion-tokens';
import { play, wait, type DirectorAudio, type FlipRegistry } from '@/engine-kit/stage/play';
import type { Emitted } from '@/engine-kit/types';
import { parseMap } from '../logic/parseMap';
import { cmdKey, DIRS, type Cell, type NavEvent, type NavState } from '../logic/types';
import type { NavConfig } from '../schema';
import type { TupPose } from '@/engine-kit/characters/CharacterRenderer';
import { feetAt, type NavLayout } from './layout';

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
  addPaw(c: Cell): void;
  pulse(id: 'palette' | 'run' | 'slots' | 'blocks'): void;
  /** A one-shot or held pose of Țup (doc 08 §4.2); null returns to the loops. */
  pose(p: TupPose | null, ms?: number): void;
}

const HOP_RATE = { up: 1.12, down: 0.89, left: 1, right: 1 } as const;
const SLIDE = 116;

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
      ctx.addPaw(e.from);
      await hopTo(ctx, e.to, e.dir, signal);
      return;
    }
    case 'nav/bump': {
      if (ctx.speakDirections && ctx.config.control.mode === 'direct') void ctx.audio.voice(`nav.dir.${e.dir}`, { priority: 'low' });
      await faceTowards(ctx, e.dir, signal);
      const [dx, dy] = DIRS[e.dir];
      const target = ctx.el(`obstacle:${e.at.col + dx},${e.at.row + dy}`);
      if (ctx.reduced) {
        target?.animate([{ outline: '6px solid var(--retry-500)' }, { outline: '6px solid transparent' }], { duration: 400 });
        await wait(400 * k, signal);
        return;
      }
      const x0 = ctx.tup.x.get();
      const y0 = ctx.tup.y.get();
      const lunge = (e.into === 'rock' || e.into === 'bush' ? 0.35 : 0.25) * c;
      await play(signal, animate(ctx.tup.x, x0 + dx * lunge, { duration: t(120, k), ease: EASE.out }), animate(ctx.tup.y, y0 + dy * lunge, { duration: t(120, k), ease: EASE.out }));
      ctx.audio.sfx('bump');
      target?.animate([{ rotate: '0deg' }, { rotate: '-4deg' }, { rotate: '4deg' }, { rotate: '0deg' }], { duration: 240 * k });
      await play(signal, animate(ctx.tup.x, x0, SPRING.home), animate(ctx.tup.y, y0, SPRING.home));
      return;
    }
    case 'nav/collect':
      ctx.audio.sfx('collect', { rate: e.remaining === 0 && parseMap(ctx.config.map).collectibles.length > 1 ? 1.06 : 1 });
      await wait(240 * k, signal);
      return;
    case 'nav/burrow-closed':
      void ctx.audio.voice('nav.burrow-closed', { cooldownMs: 6000 });
      ctx.el('goal')?.animate([{ rotate: '0deg' }, { rotate: '-3deg' }, { rotate: '3deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 300 * k });
      await wait(400 * k, signal);
      return;
    case 'nav/arrive':
      ctx.audio.sfx('arrive');
      if (!ctx.reduced) await play(signal, animate(ctx.tup.lift, [0, -0.35 * c, 0], { duration: t(260, k) }));
      ctx.el('goal')?.animate([{ translate: '0 0' }, { translate: `0 ${-0.5 * c}px`, scale: '1.15' }], { duration: 300 * k, fill: 'forwards' });
      await wait(640 * k, signal);
      return;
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
