import { SPRING, t } from '@/design/motion-tokens';
import type { MartinelPose } from '@/engine-kit/characters/CharacterRenderer';
import { wait, type DirectorAudio, type FlipRegistry } from '@/engine-kit/stage/play';
import type { Emitted } from '@/engine-kit/types';
import { HELP_VOICE } from '../logic/tokens';
import type { ModEvent, ModState } from '../logic/types';

export interface ModCtx {
  speed: number; reduced: boolean;
  audio: DirectorAudio;
  /** The element marked `data-el="<id>"` in the scene. */
  el(id: string): HTMLElement | null;
  flip: FlipRegistry;
  /** Cord positions, for the wave. */
  count: number;
  /** Centre of a cord position in stage units (sparkles). */
  centre(at: number): { x: number; y: number };
  /** A one-shot pose of Martinel on top of his resting pose. */
  pose(p: MartinelPose | null, ms?: number): void;
  /** Right beads in a row (kept by the Scene across events); a „not yet” resets it. */
  combo: { n: number };
}

type Frames = Keyframe[];
const run = (el: Element | null | undefined, frames: Frames, ms: number, delay = 0, easing = 'ease-out', fill: FillMode = 'none') =>
  el?.animate(frames, { duration: ms, delay, easing, fill }) ?? null;
const done = (a: Animation | null, signal: AbortSignal) => new Promise<void>((resolve) => {
  if (!a || signal.aborted) { a?.finish(); resolve(); return; }
  const stop = () => { a.finish(); resolve(); };
  signal.addEventListener('abort', stop, { once: true });
  a.finished.then(() => { signal.removeEventListener('abort', stop); resolve(); }, () => resolve());
});

const WOBBLE: Frames = [{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '8deg' }, { rotate: '-6deg' }, { rotate: '4deg' }, { rotate: '0deg' }];

/** The cord sways where a bead landed: neighbours dip less the farther they are (the „string wave”). */
function ripple(ctx: ModCtx, at: number) {
  for (let d = 1; d <= 3; d++) for (const i of [at - d, at + d]) {
    if (i < 0 || i >= ctx.count) continue;
    run(ctx.el(`at:${i}`), [{ translate: '0 0' }, { translate: `0 ${(4 - d) * 3}px` }, { translate: '0 0' }], 300 * ctx.speed, d * 45 * ctx.speed);
  }
}

function sparkle(ctx: ModCtx, at: number, big = false) {
  const s = ctx.el('sparkle');
  if (!s || ctx.reduced) return;
  const c = ctx.centre(at);
  const g = big ? 1.3 : 1;
  s.style.left = `${c.x - 90}px`;
  s.style.top = `${c.y - 90}px`;
  run(s, [{ opacity: 0, scale: 0.4 * g }, { opacity: 1, scale: g, offset: 0.35 }, { opacity: 0, scale: 1.25 * g }], 560 * ctx.speed);
}

/** One handler per `mod/*` event; each resolves when its animation has finished (doc 08 §2.3). */
export async function modDirector(ctx: ModCtx, e: Emitted<ModState, ModEvent>, signal: AbortSignal): Promise<void> {
  const k = ctx.speed;
  const r = ctx.reduced;
  switch (e.type) {
    case 'mod/place': {
      // a streak of right beads climbs in pitch (up to five steps); a wrong one starts over
      const streak = ctx.combo.n;
      ctx.combo.n = e.ok === true ? streak + 1 : e.ok === false ? 0 : streak;
      ctx.audio.sfx('snap', e.ok === true ? { rate: 1 + 0.06 * Math.min(streak, 5) } : undefined);
      await ctx.flip.play(signal, { only: (id) => id === `bead:t${e.tile}`, transition: r ? { duration: t(140, k), ease: 'linear' } : SPRING.snap });
      const bead = ctx.el(`at:${e.at}`);
      if (!r) {
        run(bead, [{ scale: 1 }, { scale: 1.14 }, { scale: 0.94 }, { scale: 1 }], 240 * k);
        ripple(ctx, e.at);
      }
      if (e.ok === true) { sparkle(ctx, e.at, ctx.combo.n >= 3); ctx.pose('clap', 700); await wait(200 * k, signal); return; }
      if (e.ok === false) {
        ctx.pose('think', 1100);
        await wait(120 * k, signal);
        await done(r ? run(bead, [{ opacity: 1 }, { opacity: 0.45 }, { opacity: 1 }], 280) : run(bead, WOBBLE, 460 * k), signal);
        return;
      }
      await wait(160 * k, signal);
      return;
    }
    case 'mod/slide-back':
      ctx.audio.sfx('sfx.return');
      await ctx.flip.play(signal, { only: (id) => id === `bead:t${e.tile}`, transition: r ? { duration: t(140, k), ease: 'linear' } : SPRING.home });
      return;
    case 'mod/pop': {
      ctx.audio.sfx('sfx.return');
      ctx.pose('whoa', 700);
      const bead = ctx.el(`at:${e.at}`);
      await done(r
        ? run(bead, [{ opacity: 1 }, { opacity: 0 }], 140, 0, 'linear', 'forwards')
        : run(bead, [
          { translate: '0 0', rotate: '0deg', opacity: 1 },
          { translate: '0 -22px', rotate: '-10deg', opacity: 1, offset: 0.3 },
          { translate: '0 180px', rotate: '38deg', opacity: 0 },
        ], 560 * k, 0, 'cubic-bezier(0.5, 0, 0.75, 0.4)', 'forwards'), signal);
      return;
    }
    case 'mod/stays':
      await done(r ? run(ctx.el(`at:${e.at}`), [{ opacity: 1 }, { opacity: 0.6 }, { opacity: 1 }], 280) : run(ctx.el(`at:${e.at}`), [{ translate: '0 0' }, { translate: '0 -10px' }, { translate: '0 0' }], 320 * k), signal);
      return;
    case 'mod/rhythm': {
      if (r) return;
      let last: Animation | null = null;
      for (let i = 0; i < e.to; i++) last = run(ctx.el(`at:${i}`), [{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], 260 * k, i * 120 * k);
      await done(last, signal);
      return;
    }
    case 'mod/partner': {
      // a mirror cord (D-120): the bead across the mirror and the place it answers bounce together, twice
      const pulse: Frames = r ? [{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }]
        : [{ scale: 1 }, { scale: 1.16, translate: '0 -8px' }, { scale: 1 }, { scale: 1.16, translate: '0 -8px' }, { scale: 1 }];
      const ms = r ? 520 : 760 * k;
      run(ctx.el(`at:${e.at}`) ?? ctx.el(`ghost:${e.at}`), pulse, ms);
      await done(run(ctx.el(`at:${e.partner}`), pulse, ms, r ? 0 : 90 * k), signal);
      return;
    }
    case 'mod/empty': {
      let last: Animation | null = null;
      for (const i of e.slots) last = run(ctx.el(`ghost:${i}`), r ? [{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }] : [{ scale: 1 }, { scale: 1.16 }, { scale: 1 }, { scale: 1.1 }, { scale: 1 }], r ? 300 : 620 * k);
      await done(last, signal);
      return;
    }
    case 'mod/wave': {
      let last: Animation | null = null;
      for (let i = 0; i <= e.to; i++) {
        last = r
          ? run(ctx.el(`at:${i}`), [{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }], 140, i * 40)
          : run(ctx.el(`at:${i}`), [{ translate: '0 0' }, { translate: '0 -18px' }, { translate: '0 3px' }, { translate: '0 0' }], 320 * k, i * 75 * k, 'ease-in-out');
        if (i % 2 === 0) setTimeout(() => { if (!signal.aborted) ctx.audio.sfx('wave', { rate: 0.9 + i * 0.04 }); }, (r ? i * 40 : i * 75 * k));
      }
      await done(last, signal);
      return;
    }
    case 'mod/miss':
      ctx.combo.n = 0;
      ctx.pose('think', 1400);
      await done(r ? run(ctx.el(`at:${e.at}`), [{ opacity: 1 }, { opacity: 0.45 }, { opacity: 1 }], 280) : run(ctx.el(`at:${e.at}`), WOBBLE, 460 * k), signal);
      return;
    case 'mod/unit': {
      const u = ctx.el('unit');
      const a = run(u, r ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, scale: '0.92 0.8' }, { opacity: 1, scale: '1 1' }], r ? 140 : 380 * k);
      if (e.say) { ctx.pose('talk', 1800); await Promise.all([done(a, signal), Promise.race([ctx.audio.voice(HELP_VOICE[e.help]), wait(2600 * k, signal)])]); }
      else await done(a, signal);
      return;
    }
    case 'feedback/retry':
    case 'feedback/notice':
      if (e.type === 'feedback/notice' && e.reason !== 'not-yet') return;
      // „Hopa!”: after his thinking frown Martinel gives a small shrug (brows up, head tilted)
      ctx.combo.n = 0;
      ctx.pose('oops', 900);
      return;
    case 'mod/tied': {
      ctx.audio.sfx('knot');
      const bow = ctx.el('bow');
      const a = run(bow, r ? [{ opacity: 0 }, { opacity: 1 }] : [{ scale: 0, rotate: '-30deg' }, { scale: 1.25, rotate: '6deg', offset: 0.6 }, { scale: 1, rotate: '0deg' }], r ? 140 : 480 * k);
      if (!r) {
        for (let i = 0; i < ctx.count; i++) run(ctx.el(`at:${i}`), [{ translate: '0 0' }, { translate: '0 -12px' }, { translate: '0 0' }], 300 * k, 200 * k);
        run(ctx.el('pin'), [{ scale: 0, rotate: '-40deg' }, { scale: 1.2, rotate: '8deg', offset: 0.6 }, { scale: 1, rotate: '0deg' }], 420 * k, 260 * k);
      }
      await done(a, signal);
      await wait(260 * k, signal);
      return;
    }
  }
}
