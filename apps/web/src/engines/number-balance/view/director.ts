import { animate, type MotionValue } from 'motion/react';
import { DUR, EASE, SPRING, t } from '@/design/motion-tokens';
import { play, wait, type DirectorAudio, type FlipRegistry } from '@/engine-kit/stage/play';
import type { Emitted } from '@/engine-kit/types';
import { angleFor, type BalanceEvent, type BalanceState } from '../logic';
import type { BalanceConfig } from '../schema';

import type { MartinelPose } from '@/engine-kit/characters/CharacterRenderer';
export type { MartinelPose };

export interface BalCtx {
  speed: number; reduced: boolean; lowPerf: boolean;
  audio: DirectorAudio;
  config: BalanceConfig;
  el(id: string): HTMLElement | null;
  all(selector: string): HTMLElement[];
  flip: FlipRegistry;
  target: MotionValue<number>;
  hold: MotionValue<number>;
  angle: MotionValue<number>;
  /** True on a live level. */
  live: boolean;
  /** A one-shot pose of Martinel on top of his resting pose (doc 08 §5.6). */
  pose(p: MartinelPose | null, ms?: number, lean?: number): void;
  setWeighing(on: boolean): void;
  reveal(itemId: string): void;
  /** Throttle for the „mai greu” lines on live levels without a ribbon (doc 08 §5.5). */
  heavierSpokenAt: { current: number };
}

/** Resolves when the beam has come to rest (or the cap passes, or on abort) (doc 08 §5.5). */
export function settled(angle: MotionValue<number>, to: number, signal: AbortSignal, capMs: number): Promise<void> {
  return new Promise<void>((resolve) => {
    const t0 = performance.now();
    const tick = () => {
      const rest = Math.abs(angle.get() - to) < 0.4 && Math.abs(angle.getVelocity()) < 2;
      if (signal.aborted || rest || performance.now() - t0 > capMs) resolve(); else requestAnimationFrame(tick);
    };
    tick();
  });
}

const once = (el: Element | null | undefined, frames: Keyframe[], ms: number, delay = 0) =>
  el?.animate(frames, { duration: ms, delay, easing: 'ease-out' });

/** The three events that drive the mechanism (doc 08 §5.5, verbatim in substance). */
async function playMechanism(ctx: BalCtx, e: Extract<BalanceEvent, { type: 'bal/release' | 'bal/tilt' | 'bal/hold' }>, signal: AbortSignal): Promise<void> {
  const k = ctx.speed;
  switch (e.type) {
    case 'bal/release':
      ctx.setWeighing(true);
      ctx.pose('peek', 4000);
      ctx.audio.sfx('weigh');
      await play(signal, animate(ctx.hold, 0, { duration: t(ctx.reduced ? 160 : 260, k), ease: EASE.in }));
      if (!ctx.reduced) for (const side of ['left', 'right']) once(ctx.el(`pan-load:${side}`), [{ translate: '0 0' }, { translate: '0 8px' }, { translate: '0 0' }], 200 * k);
      return;
    case 'bal/tilt': {
      if (e.from === 0 && e.to === 0 && !ctx.reduced) { ctx.target.set(2); await wait(120 * k, signal); }
      ctx.target.set(angleFor(e.to));
      if (Math.abs(angleFor(e.to) - angleFor(e.from)) >= 5) ctx.audio.sfx('creak', { rate: e.to > e.from ? 0.94 : 1.06, throttleMs: 400 });
      if (ctx.live && e.flipped) ctx.pose('whoa', 600);
      if (ctx.live) {
        await wait(450 * k, signal);
        if (ctx.config.display.equation === 'none' && e.to !== 0 && performance.now() - ctx.heavierSpokenAt.current > 10_000) {
          ctx.heavierSpokenAt.current = performance.now();
          void settled(ctx.angle, angleFor(e.to), signal, 1100 * k).then(() => {
            if (signal.aborted) return;
            ctx.pose('talk', 1600);
            void ctx.audio.voice(e.to > 0 ? 'bal.heavier.right' : 'bal.heavier.left', { priority: 'low' });
          });
        }
      } else { await settled(ctx.angle, angleFor(e.to), signal, 1100 * k); ctx.pose(null); }
      return;
    }
    case 'bal/hold':
      ctx.audio.sfx('creak', { rate: 0.8 });
      ctx.target.set(0);
      await play(signal, animate(ctx.hold, 1, { duration: t(ctx.reduced ? 160 : DUR.slow, k), ease: EASE.out }));
      ctx.setWeighing(false);
      ctx.pose(null);
      return;
  }
}

/** One handler per `bal/*` event; each resolves when its animation has finished (doc 08 §5.5–§5.6). */
export async function balDirector(ctx: BalCtx, e: Emitted<BalanceState, BalanceEvent>, signal: AbortSignal): Promise<void> {
  const k = ctx.speed;
  const snap = ctx.reduced ? { duration: t(160, k), ease: 'linear' as const } : SPRING.snap;
  switch (e.type) {
    case 'bal/release': case 'bal/tilt': case 'bal/hold':
      return playMechanism(ctx, e, signal);
    case 'bal/move': {
      const value = ctx.config.items.find((i) => i.id === e.itemId)?.value ?? 1;
      if (e.to === 'tray') ctx.audio.sfx('sfx.return');
      else ctx.audio.sfx('drop', { rate: Math.max(0.8, 1.1 - 0.02 * value) });            // heavier blocks sound lower (doc 09 §2.5)
      if (e.to !== 'tray' && value >= 5 && !ctx.reduced)                                     // orchard canopies wobble (doc 08 §8)
        for (const c of document.querySelectorAll('[data-canopy]')) c.animate([{ rotate: '0deg' }, { rotate: '2deg' }, { rotate: '-1deg' }, { rotate: '0deg' }], { duration: 400 });
      const flip = ctx.flip.play(signal, { only: (id) => id.startsWith('item:'), transition: e.to === 'tray' ? (ctx.reduced ? snap : SPRING.home) : snap });
      if (ctx.reduced) { /* doc 08 §9.2: the flip alone, linear, no pop and no dip */ }
      else if (e.to !== 'tray') {
        const item = ctx.config.items.find((i) => i.id === e.itemId);
        const art = ctx.el(`item:${e.itemId}`);
        // an apple lands with a settle-wobble on its foot; a block with pips lights them one by one, tying the numeral
        // to the quantity (games design P2)
        if (item?.kind === 'unit') once(art, [{ scale: '1 1', rotate: '0deg' }, { scale: '1.1 0.88', rotate: '0deg' }, { scale: '0.96 1.04', rotate: '-7deg' }, { scale: '1 1', rotate: '5deg' }, { rotate: '-2deg' }, { scale: '1 1', rotate: '0deg' }], 460 * k, 180 * k);
        else once(art, [{ scale: 1 }, { scale: 1.08 }, { scale: 0.94 }, { scale: 1 }], 160 * k, 200 * k);
        if (item?.kind === 'block' && ctx.config.display.pips)
          art?.querySelectorAll('[data-pip]').forEach((pip, i) => pip.animate([{ opacity: 0.25, scale: 0.5 }, { opacity: 1, scale: 1.35 }, { opacity: 1, scale: 1 }],
            { duration: 240 * k, delay: (340 + i * 110) * k, easing: 'ease-out', fill: 'backwards' }));
        if (ctx.live) once(ctx.el(`pan-load:${e.to}`), [{ translate: '0 0' }, { translate: '0 10px' }, { translate: '0 0' }], 280 * k);
        else once(ctx.el(`stump:${e.to}`), [{ scale: '1 1' }, { scale: '1 0.96' }, { scale: '1 1' }], 160 * k);
      } else if (ctx.live && e.from !== 'tray') once(ctx.el(`pan-load:${e.from}`), [{ translate: '0 0' }, { translate: '0 -6px' }, { translate: '0 0' }], 200 * k);
      await Promise.all([flip, wait((e.to === 'tray' ? 200 : 220) * k, signal)]);
      return;
    }
    case 'bal/poke':
      if (ctx.reduced) { once(ctx.el(`item:${e.itemId}`), [{ outline: '6px solid var(--ink-300)' }, { outline: '6px solid var(--ink-300)' }], 300); return; }
      once(ctx.el(`item:${e.itemId}`), [{ rotate: '0deg' }, { rotate: '-4deg' }, { rotate: '4deg' }, { rotate: '0deg' }], 240 * k);
      return;
    case 'bal/rejected': {
      // never the head-shake: he leans (and looks) towards the pan that does take it, or wonders where it could go
      {
        const others = ctx.config.rules.dropTargets.filter((p) => p !== e.to);
        const toward = e.to === 'tray' ? null : others.length === 1 ? others[0]! : null;
        if (toward) ctx.pose('lean', 900, toward === 'left' ? -6 : 6); else ctx.pose('think', 900);
      }
      setTimeout(() => { if (!signal.aborted) ctx.audio.sfx('reject'); }, 120);
      if (ctx.reduced && e.to !== 'tray') once(ctx.el(`miss:${e.to}`), [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], 400);
      else if (e.reason === 'not-a-target' && e.to !== 'tray') once(ctx.el(`pan-load:${e.to}`), [{ translate: '0 0' }, { translate: '-8px 0' }, { translate: '8px 0' }, { translate: '0 0' }], 280 * k);
      else if (e.to !== 'tray') once(ctx.el(`pan-items:${e.to}`), [{ scale: '1 1' }, { scale: '1.03 1' }, { scale: '1 1' }], 240 * k);
      await wait(200 * k, signal);
      return;
    }
    case 'bal/balanced': {
      await settled(ctx.angle, 0, signal, 1100 * k);
      ctx.audio.sfx('balanced');
      ctx.pose('clap', 900);
      if (ctx.reduced) {                                           // §9.2: a static outline for 600, not an animation
        const glows = ctx.all('[data-glow]');
        glows.forEach((el) => { el.style.opacity = '0.8'; });
        setTimeout(() => glows.forEach((el) => { el.style.opacity = ''; }), 600 * k);
      }
      else {
        once(ctx.el('hub'), [{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], 300 * k);
        for (const el of ctx.all('[data-glow]')) once(el, [{ opacity: 0, scale: 1 }, { opacity: 0.8, scale: 1.05 }, { opacity: 0, scale: 1.1 }], 600 * k);
      }
      // a level line of sparkles runs out from the hub along the beam, then Martinel hugs himself with joy (the cheer)
      if (!ctx.reduced && !ctx.lowPerf) for (const el of ctx.all('[data-sparkle]')) once(el, [{ opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1.2, offset: 0.35 }, { opacity: 0, scale: 0.6, translate: '0 -24px' }], 620 * k, 80 + Number(el.dataset.sparkle) * 70);
      await wait(600 * k, signal);
      ctx.pose('cheer', 1400);
      return;
    }
    case 'bal/compared': {
      // a heavier / lighter goal met (D-120): the beam rests tilted the way the goal asked, the goal pan glows and its
      // flag hops; then the same joy as a balance, without the level line of sparkles (the beam is not level)
      const goalSide = ctx.config.goal.side ?? e.heavier;
      await settled(ctx.angle, angleFor(e.right - e.left), signal, 1100 * k);
      ctx.audio.sfx('balanced');
      ctx.pose('clap', 900);
      const glow = ctx.el(`glow:${goalSide}`);
      if (ctx.reduced) {
        if (glow) { glow.style.opacity = '0.8'; setTimeout(() => { glow.style.opacity = ''; }, 600 * k); }
      } else {
        once(glow, [{ opacity: 0, scale: 1 }, { opacity: 0.8, scale: 1.05 }, { opacity: 0, scale: 1.1 }], 600 * k);
        once(ctx.el(`goal:${goalSide}`), [{ translate: '0 0' }, { translate: '0 -14px' }, { translate: '0 0' }], 420 * k);
      }
      await wait(600 * k, signal);
      ctx.pose('cheer', 1400);
      return;
    }
    case 'bal/solution-found': {
      ctx.pose('clap', 900);
      const label = ctx.el(`chip-label:${e.index}`);
      const ribbon = ctx.el('sign');
      if (label && ribbon && !ctx.reduced) {
        label.style.opacity = '0';
        const a = ribbon.getBoundingClientRect();
        const b = label.getBoundingClientRect();
        const copy = label.cloneNode(true) as HTMLElement;
        const host = label.closest('[data-el="chip:' + e.index + '"]') as HTMLElement | null;
        copy.style.opacity = '1';
        copy.style.position = 'absolute';
        copy.setAttribute('aria-hidden', 'true');
        host?.appendChild(copy);
        const scale = b.width ? (b.width / (label.offsetWidth || 1)) : 1;
        const dx = (a.left + a.width / 2 - (b.left + b.width / 2)) / scale;
        const dy = (a.top + a.height / 2 - (b.top + b.height / 2)) / scale;
        await play(signal, animate(copy, { x: [dx, dx / 2, 0], y: [dy, dy / 2 - 60, 0], scale: [0, 1, 1] }, { duration: t(480, k), ease: EASE.inOut }));
        copy.remove();
        label.style.opacity = '1';
        once(label, [{ scale: 1 }, { scale: 1.08 }, { scale: 0.94 }, { scale: 1 }], 160 * k);
      } else once(label, [{ opacity: 0 }, { opacity: 1 }], 160 * k);
      ctx.audio.sfx('found');
      await wait(220 * k, signal);
      return;
    }
    case 'feedback/partial':
      ctx.pose('clap', 800);
      for (const [i, el] of ctx.all('[data-el^="chip:"]:not([data-filled])').entries()) once(el, [{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], 400 * k, i * 40);
      void ctx.audio.voice('bal.found.more');
      await wait(800 * k, signal);
      return;
    case 'bal/return-free': {
      e.itemIds.forEach((_, i) => setTimeout(() => ctx.audio.sfx('sfx.return'), i * 90 * k));
      const order = new Map(e.itemIds.map((id, i) => [`item:${id}`, i]));
      await ctx.flip.play(signal, { only: (id) => order.has(id), transition: ctx.reduced ? snap : SPRING.home, stagger: (id) => (order.get(id) ?? 0) * 90 * k });
      for (const el of ctx.all('[data-ghost]')) once(el, [{ opacity: 0 }, { opacity: 1 }], 200 * k);
      return;
    }
    case 'bal/reveal': {
      ctx.audio.sfx('reveal');
      const sack = ctx.el(`item:${e.itemId}`);
      if (ctx.reduced) { ctx.reveal(e.itemId); await wait(300 * k, signal); return; }
      once(sack?.querySelector('[data-part="rope"]'), [{ rotate: '0deg', opacity: 1 }, { rotate: '25deg', opacity: 0 }], 160 * k);
      once(sack, [{ scale: '1 1' }, { scale: '1.1 0.9' }, { scale: '1 1' }], 240 * k);
      ctx.reveal(e.itemId);
      await wait(Math.min(900, 240 + 70 * (e.value - 1)) * k, signal);
      return;
    }
    case 'feedback/retry':
      ctx.pose('oops', 900);
      if (e.reason === 'not-balanced') {
        const lower = ctx.angle.get() > 0 ? 'right' : 'left';
        once(ctx.el(`miss:${lower}`), [{ opacity: 0 }, { opacity: 0.8 }, { opacity: 0 }], 700 * k);
      } else if (e.reason === 'level-not-goal') {
        // level, but a heavier / lighter goal (D-120): the goal pan is the one to change
        once(ctx.el(`miss:${ctx.config.goal.side ?? 'right'}`), [{ opacity: 0 }, { opacity: 0.8 }, { opacity: 0 }], 700 * k);
      } else for (const el of ctx.all('[data-ghost]')) once(el, [{ borderColor: 'var(--ink-300)' }, { borderColor: 'var(--retry-500)' }, { borderColor: 'var(--ink-300)' }], 700 * k);
      return;
    case 'feedback/notice':
      if (e.reason === 'nothing-to-weigh') {
        once(ctx.el('weigh'), [{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '0 0' }], 240 * k);
        for (const [i, el] of ctx.all('[data-place="tray"]').entries()) once(el, [{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], 200 * k, i * 40);
      } else if (e.reason === 'level-not-goal' && !ctx.reduced) {
        // level on the way to heavier / lighter (D-120): Martinel wonders, the goal flag nods „more this way”
        ctx.pose('think', 900);
        once(ctx.el(`goal:${ctx.config.goal.side ?? 'right'}`), [{ rotate: '0deg' }, { rotate: '-8deg' }, { rotate: '8deg' }, { rotate: '0deg' }], 360 * k);
      }
      return;
    default:
      return;
  }
}
