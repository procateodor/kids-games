import { animate, type MotionValue } from 'motion/react';
import { EASE, SPRING, t } from '@/design/motion-tokens';
import type { TupPose } from '@/engine-kit/characters/CharacterRenderer';
import { play, wait, type DirectorAudio, type FlipRegistry } from '@/engine-kit/stage/play';
import type { Emitted } from '@/engine-kit/types';
import type { PathEvent, PathState } from '../logic/types';
import type { PathConfig } from '../schema';
import { BANK, BY_CARROT, GOAL } from './layout';

export interface TupMotion {
  x: MotionValue<number>; y: MotionValue<number>; lift: MotionValue<number>;
  sx: MotionValue<number>; sy: MotionValue<number>; opacity: MotionValue<number>; face: MotionValue<number>;
}

export interface SirCtx {
  speed: number; reduced: boolean; lowPerf: boolean;
  audio: DirectorAudio;
  config: PathConfig;
  tup: TupMotion;
  flip: FlipRegistry;
  el(id: string): HTMLElement | null;
  all(selector: string): HTMLElement[];
  /** Where Țup's feet go: on stone `at` (fill), or on the landing `value` (jump). */
  feet(e: { at: number; value: number }): { x: number; y: number };
  /** A one-shot pose of Țup on top of his resting pose (null: back to it). */
  pose(p: TupPose | null, ms?: number): void;
  setArcs(n: number): void;
  /** Jump mode: the landing stones shown so far in this jump. */
  setRevealed(values: number[] | ((v: number[]) => number[])): void;
  setOvershoot(next: number | null): void;
  setBitten(on: boolean): void;
  /** Jump mode: the sleepy frog opens its eyes (D-120); it dozes off again when Țup is home. */
  setFrogAwake(on: boolean): void;
  /** A transient effect in stage units: rings on the water, a splash, crumbs, or sparkles. */
  fx(kind: 'ripple' | 'splash' | 'crumbs' | 'sparkle', x: number, y: number): void;
  /** Right stones in a row on a live level (kept by the Scene across events); a „not yet” resets it. */
  combo: { n: number };
}

const once = (el: Element | null | undefined, frames: Keyframe[], ms: number, delay = 0) =>
  el?.animate(frames, { duration: ms, delay, easing: 'ease-out' });
/** A decorative bounce: skipped under reduced motion, where only fades and static highlights of ≤ 160 ms play (doc 08 §9). */
const bounce = (ctx: SirCtx, el: Element | null | undefined, frames: Keyframe[], ms: number, delay = 0) => {
  if (!ctx.reduced) once(el, frames, ms * ctx.speed, delay);
};

/** One hop of Țup to `p` (doc 08 §5.1 in spirit): crouch, fly on an arc, land with a squash. Reduced motion: a fade. */
export async function hopTo(ctx: SirCtx, p: { x: number; y: number }, signal: AbortSignal, o: { arc?: number; ms?: number } = {}) {
  const { tup, speed: k } = ctx;
  const arc = o.arc ?? 90;
  const ms = o.ms ?? 300;
  tup.face.set(p.x < tup.x.get() - 4 ? -1 : 1);
  if (ctx.reduced) {
    await play(signal, animate(tup.opacity, 0, { duration: t(70, k) }));
    tup.x.set(p.x); tup.y.set(p.y);
    await play(signal, animate(tup.opacity, 1, { duration: t(70, k) }));
    return;
  }
  const sq = ctx.lowPerf;
  await play(signal, animate(tup.sx, sq ? 1 : 1.1, { duration: t(80, k), ease: EASE.out }), animate(tup.sy, sq ? 1 : 0.86, { duration: t(80, k), ease: EASE.out }));
  ctx.audio.sfx('hop', { rate: 0.9 + Math.random() * 0.2 });
  const flight = { duration: t(ms, k), times: [0, 0.5, 1], ease: ['easeOut', 'easeIn'] as const };
  await play(signal,
    animate(tup.x, p.x, { duration: t(ms, k), ease: EASE.inOut }),
    animate(tup.y, p.y, { duration: t(ms, k), ease: EASE.inOut }),
    animate(tup.lift, [0, -arc, 0], flight as never),
    animate(tup.sx, sq ? [1, 1, 1] : [1.1, 0.92, 1], flight as never),
    animate(tup.sy, sq ? [1, 1, 1] : [0.86, 1.12, 1], flight as never));
  if (!sq) await play(signal,
    animate(tup.sx, [1, 1.12, 0.97, 1], { duration: t(150, k), times: [0, 0.35, 0.7, 1] }),
    animate(tup.sy, [1, 0.84, 1.03, 1], { duration: t(150, k), times: [0, 0.35, 0.7, 1] }));
}

/** Says a number and lets the hop rhythm wait for it, but never longer than `cap` (a missing voice resolves at once). */
async function say(ctx: SirCtx, value: number, cap: number, signal: AbortSignal) {
  await Promise.race([ctx.audio.voice(`sir.num.${value}`), wait(cap * ctx.speed, signal)]);
}

const stoneEl = (ctx: SirCtx, at: number) => ctx.el(`stone-art:${at}`);

/** One handler per `sir/*` event; each resolves when its animation has finished. */
export async function sirDirector(ctx: SirCtx, e: Emitted<PathState, PathEvent>, signal: AbortSignal): Promise<void> {
  const k = ctx.speed;
  const linear = { duration: t(160, k), ease: 'linear' as const };
  const task = ctx.config.task;
  switch (e.type) {
    case 'sir/place': {
      const fits = task.mode === 'fill' && task.stones[e.at] === e.value;
      // live levels: a streak of right stones climbs in pitch (up to five steps); a wrong one starts over
      const live = task.mode === 'fill' && task.checking === 'live';
      const streak = ctx.combo.n;
      if (live) ctx.combo.n = fits ? streak + 1 : 0;
      ctx.audio.sfx('sfx.pick', live && fits ? { rate: 1 + 0.06 * Math.min(streak, 5) } : undefined);
      await ctx.flip.play(signal, { only: (id) => id.startsWith('tile:'), transition: ctx.reduced ? linear : SPRING.snap });
      const p = ctx.feet({ at: e.at, value: e.value });
      if (!ctx.reduced) {
        ctx.fx('ripple', p.x, p.y + 34);
        once(stoneEl(ctx, e.at), [{ translate: '0 -10px', scale: 1.06 }, { translate: '0 4px', scale: 0.97 }, { translate: '0 0', scale: 1 }], 260 * k);
        if (live && fits && ctx.combo.n >= 3) ctx.fx('sparkle', p.x, p.y - 40);
      }
      if (task.mode === 'fill' && (task.checking === 'on-request' || fits)) void ctx.audio.voice(`sir.num.${e.value}`);
      if (fits && task.checking === 'live') ctx.pose('cheer', 700);
      await wait(200 * k, signal);
      return;
    }
    case 'sir/clear':
      ctx.audio.sfx(e.tile !== null ? 'sfx.return' : 'splash');
      if (e.tile !== null) { await ctx.flip.play(signal, { only: (id) => id.startsWith('tile:'), transition: ctx.reduced ? linear : SPRING.home }); return; }
      // a decoy sinks into the brook; the final commit removes it
      if (!ctx.reduced) { const p = ctx.feet({ at: e.at, value: 0 }); ctx.fx('splash', p.x, p.y + 30); }
      await play(signal, animate(stoneEl(ctx, e.at)!, { y: [0, 40], opacity: [1, 0] }, { duration: t(ctx.reduced ? 160 : 360, k), ease: EASE.in }));
      return;
    case 'sir/start':
      ctx.pose('ready', 60_000);
      if (e.size !== undefined) { ctx.setRevealed([]); ctx.setOvershoot(null); bounce(ctx, ctx.el(`jump-btn:${e.size}`), [{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], 240); }
      await wait(220 * k, signal);
      return;
    case 'sir/hop': {
      const p = ctx.feet(e);
      if (task.mode === 'jump') ctx.setRevealed((v) => (v.includes(e.value) ? v : [...v, e.value]));
      await hopTo(ctx, p, signal, task.mode === 'jump' ? { arc: 70 + 10 * Math.min(6, (p.x - ctx.tup.x.get()) / 60), ms: 320 } : {});
      const el = task.mode === 'fill' ? stoneEl(ctx, e.at) : ctx.el(`landing:${e.value}`);
      if (!ctx.reduced) {
        ctx.fx('ripple', p.x, p.y + 30);
        once(el, [{ translate: '0 0' }, { translate: '0 8px' }, { translate: '0 0' }], 220 * k);
      } else once(el, [{ filter: 'brightness(1.15)' }, { filter: 'brightness(1.15)' }], 160);
      await say(ctx, e.value, 520, signal);
      return;
    }
    case 'sir/wobble': {
      const el = stoneEl(ctx, e.at);
      ctx.pose('look', 1400);
      if (ctx.reduced) {
        el?.setAttribute('data-wobble', 'true');
        await wait(500 * k, signal);
        el?.removeAttribute('data-wobble');
      } else {
        const x0 = ctx.tup.x.get();
        await play(signal, animate(ctx.tup.x, x0 + 26, { duration: t(140, k), ease: EASE.out }));
        ctx.audio.sfx('wobble');
        once(el, [{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '6deg' }, { rotate: '-4deg' }, { rotate: '2deg' }, { rotate: '0deg' }], 520 * k);
        const p = ctx.feet({ at: e.at, value: 0 });
        ctx.fx('ripple', p.x, p.y + 30);
        await play(signal, animate(ctx.tup.x, x0, SPRING.home));
        await wait(300 * k, signal);
      }
      ctx.pose('oops', 900);
      return;
    }
    case 'sir/tile-back':
      await ctx.flip.play(signal, { only: (id) => id.startsWith('tile:'), transition: ctx.reduced ? linear : SPRING.home });
      return;
    case 'sir/empty':
      ctx.pose('look', 1200);
      e.at.forEach((at, i) => (ctx.reduced
        ? once(stoneEl(ctx, at), [{ filter: 'brightness(1.2)' }, { filter: 'brightness(1.2)' }], 160)
        : bounce(ctx, stoneEl(ctx, at), [{ scale: 1 }, { scale: 1.12 }, { scale: 1 }, { scale: 1.08 }, { scale: 1 }], 600, i * 90 * k)));
      await wait(400 * k, signal);
      return;
    case 'sir/arcs': {
      const n = task.mode === 'fill' ? task.stones.length - 1 : 0;
      for (let i = 1; i <= n; i++) {
        ctx.setArcs(i);
        ctx.audio.sfx('sfx.tap', { rate: 0.9 + i * 0.06 });
        await wait((ctx.reduced ? 0 : 140) * k, signal);
      }
      await wait(260 * k, signal);
      return;
    }
    case 'sir/overshoot':
      ctx.pose('look', 1600);
      ctx.setOvershoot(e.next);
      await wait(900 * k, signal);
      ctx.pose('oops', 900);
      return;
    case 'sir/frog': {
      // Țup stops on the stone before the frog: it wakes, hops up and croaks; Țup steps back (no splash, no fall)
      ctx.pose('look', 1600);
      ctx.setFrogAwake(true);
      ctx.audio.sfx('wobble', { rate: 1.4 });
      const frog = ctx.el('frog');
      if (ctx.reduced) once(frog, [{ filter: 'brightness(1.2)' }, { filter: 'brightness(1.2)' }], 160);
      else {
        once(frog, [{ translate: '0 0', scale: '1 1' }, { translate: '0 -26px', scale: '0.94 1.08' }, { translate: '0 0', scale: '1.08 0.92' }, { translate: '0 0', scale: '1 1' }], 420 * k);
        const p = ctx.feet({ at: 0, value: e.at });
        ctx.fx('ripple', p.x, p.y + 30);
        const x0 = ctx.tup.x.get();
        await play(signal, animate(ctx.tup.x, x0 - 18 * Math.sign(p.x - x0 || 1), { duration: t(140, k), ease: EASE.out }));
        await play(signal, animate(ctx.tup.x, x0, SPRING.home));
      }
      await wait(700 * k, signal);
      ctx.pose('oops', 900);
      return;
    }
    case 'sir/return':
      ctx.pose(null);
      await wait(200 * k, signal);
      await hopTo(ctx, BANK, signal, { arc: 180, ms: Math.min(700, 360 + Math.abs(ctx.tup.x.get() - BANK.x) / 4) });
      ctx.tup.face.set(1);
      ctx.setOvershoot(null);
      ctx.setFrogAwake(false);
      return;
    case 'sir/cross': {
      const p = BY_CARROT;
      if (Math.abs(ctx.tup.x.get() - p.x) > 4) await hopTo(ctx, p, signal, { arc: 120, ms: 380 });
      ctx.tup.face.set(1);
      // the crunch: three bites, crumbs, a cheer (the host's celebration follows)
      for (let i = 0; i < 3; i++) {
        ctx.audio.sfx('crunch', { rate: 0.9 + i * 0.1 });
        if (!ctx.reduced) once(ctx.el('carrot'), [{ scale: '1 1' }, { scale: '1.08 0.92' }, { scale: '1 1' }], 160 * k);
        await wait(170 * k, signal);
      }
      ctx.setBitten(true);
      if (!ctx.reduced) { ctx.fx('crumbs', GOAL.x - 20, GOAL.y - 60); ctx.fx('sparkle', GOAL.x - 70, GOAL.y - 160); }
      ctx.pose('cheer', 1600);
      await wait(500 * k, signal);
      return;
    }
    case 'sir/solution-found': {
      ctx.pose('cheer', 900);
      ctx.audio.sfx('sfx.sticker');
      const chip = ctx.el(`chip:${e.index}`);
      if (ctx.reduced) once(chip, [{ opacity: 0 }, { opacity: 1 }], 160);
      else bounce(ctx, chip, [{ scale: 0.4 }, { scale: 1.15 }, { scale: 1 }], 320);
      if (!ctx.reduced && chip) { const p = ctx.feet({ at: 0, value: task.mode === 'jump' ? task.target : 0 }); ctx.fx('sparkle', p.x, p.y - 120); }
      await wait(500 * k, signal);
      return;
    }
    case 'feedback/partial':
      if (task.mode === 'fill' && !ctx.reduced) await play(signal, animate(ctx.tup.lift, [0, -36, 0], { duration: t(320, k), ease: 'easeOut' }));
      return;
    case 'feedback/retry':
      ctx.combo.n = 0;
      ctx.pose('oops', 900);
      return;
    case 'feedback/notice':
      if (e.reason === 'not-yet') ctx.combo.n = 0;
      if (e.reason === 'already-found') {
        ctx.pose('look', 900);
        for (const el of ctx.all('[data-el^="chip:"][data-filled]')) bounce(ctx, el, [{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], 400);
      }
      return;
    default:
      return;
  }
}
