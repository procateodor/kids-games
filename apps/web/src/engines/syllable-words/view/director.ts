import { SPRING, t } from '@/design/motion-tokens';
import { wait, type DirectorAudio, type FlipRegistry } from '@/engine-kit/stage/play';
import type { Emitted } from '@/engine-kit/types';
import type { SilEvent, SilState } from '../logic/types';
import { syllableVoice, wordVoice } from '../logic/words';

export interface SilCtx {
  speed: number; reduced: boolean;
  audio: DirectorAudio;
  /** The element marked `data-el="<id>"` in the scene. */
  el(id: string): HTMLElement | null;
  flip: FlipRegistry;
  /** A one-shot pose of Ilinca on top of her resting pose. */
  pose(p: string | null, ms?: number): void;
  /** Centre of segment (or piece) i, and of the whole body, in stage units. */
  centre(i: number): { x: number; y: number };
  body(): { x: number; y: number };
  /** „Citește!” is pressed by the child (on-request build, split): Ilinca says „Hai să citim!” first. */
  onRequest: boolean;
  /** A word as Ilinca says it, with its syllables shown: ME-RE. */
  wordText(id: string): string;
  /** Right leaves in a row (kept by the Scene across events); a „not yet” resets it. */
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
/** A line, but never longer than `ms`: the play goes on when there is no voice file and no system voice. */
const say = (ctx: SilCtx, id: string, ms: number, signal: AbortSignal) => Promise.race([ctx.audio.voice(id), wait(ms * ctx.speed, signal)]);

const WOBBLE: Frames = [{ rotate: '0deg' }, { rotate: '-8deg' }, { rotate: '7deg' }, { rotate: '-5deg' }, { rotate: '3deg' }, { rotate: '0deg' }];
/** Ilinca's „hopa” (a wrong leaf): a little shrug, her head lifts and tilts one way, then the other, and settles. */
const SHRUG: Frames = [
  { translate: '0 0', rotate: '0deg' }, { translate: '0 -12px', rotate: '-7deg', offset: 0.3 },
  { translate: '0 -8px', rotate: '6deg', offset: 0.62 }, { translate: '0 0', rotate: '0deg' },
];
/** Her shrug, or under reduced motion only the still pose (brows up, antennae drooping) that `pose('think')` shows. */
const shrug = (ctx: SilCtx) => { if (!ctx.reduced) run(ctx.el('head'), SHRUG, 560 * ctx.speed, 0, 'ease-in-out'); };
const FADE: Frames = [{ opacity: 1 }, { opacity: 0.45 }, { opacity: 1 }];

function sparkle(ctx: SilCtx, at: { x: number; y: number }, big = false) {
  const s = ctx.el('sparkle');
  if (!s || ctx.reduced) return;
  const g = big ? 1.3 : 1;
  s.style.left = `${at.x - 90}px`;
  s.style.top = `${at.y - 90}px`;
  run(s, [{ opacity: 0, scale: 0.4 * g }, { opacity: 1, scale: g, offset: 0.35 }, { opacity: 0, scale: 1.25 * g }], 560 * ctx.speed);
}

/** Segment i lights up while Ilinca reads it: it lifts, its leaf glows, its feet clap. */
function light(ctx: SilCtx, i: number, ok: boolean) {
  const seg = ctx.el(`seg:${i}`);
  const leaf = ctx.el(`at:${i}`);
  const k = ctx.speed;
  if (ctx.reduced) {
    run(seg, FADE, 140);
    if (leaf && !seg?.contains(leaf)) run(leaf, FADE, 140);
    return;
  }
  const lift: Frames = [{ translate: '0 0', scale: 1 }, { translate: '0 -18px', scale: 1.08, offset: 0.4 }, { translate: '0 0', scale: 1 }];
  run(seg, lift, 380 * k);
  if (leaf && !seg?.contains(leaf)) run(leaf, lift, 380 * k);
  run(seg?.querySelector('[data-foot]'), [{ translate: '0 0' }, { translate: '0 -8px' }, { translate: '0 0' }, { translate: '0 -8px' }, { translate: '0 0' }], 380 * k);
  if (ok) sparkle(ctx, ctx.centre(i));
}

/** One handler per `sil/*` event; each resolves when its animation has finished (doc 08 §2.3). */
export async function silDirector(ctx: SilCtx, e: Emitted<SilState, SilEvent>, signal: AbortSignal): Promise<void> {
  const k = ctx.speed;
  const r = ctx.reduced;
  switch (e.type) {
    case 'sil/choose': {
      const c = ctx.el(`choice:${e.index}`);
      if (e.ok) {
        ctx.audio.sfx('sfx.pick');
        await done(r ? run(c, FADE, 140) : run(c, [{ translate: '0 0' }, { translate: '0 -30px' }, { translate: '0 0' }], 360 * k, 0, 'ease-in-out'), signal);
        return;
      }
      ctx.audio.sfx('sfx.return');
      ctx.pose('think', 1200);
      shrug(ctx);
      await done(r ? run(c, FADE, 140) : run(c, WOBBLE, 480 * k), signal);
      return;
    }
    case 'sil/clap': {
      // One clap per syllable: a bubble pops in the clap row with the syllable, the clap sounds, Ilinca's antennae bounce.
      const slow = e.slow ? 1.5 : 1;
      ctx.pose('clap', 900 * e.syllables.length * slow);
      const shown: HTMLElement[] = [];
      // odd: the card of the word being clapped lifts (or, under reduced motion, glows once) while she claps it
      const card = e.card === undefined ? null : ctx.el(`choice:${e.card}`);
      const lifted = card && !r ? run(card, [{ translate: '0 0' }, { translate: '0 -22px' }], 220 * k, 0, 'ease-out', 'forwards') : null;
      if (card && r) run(card, FADE, 140);
      for (let i = 0; i < e.syllables.length && !signal.aborted; i++) {
        const b = ctx.el(`bubble:${i}`);
        if (b) { b.textContent = e.syllables[i]!; b.style.opacity = '1'; shown.push(b); }
        if (!r) run(b, [{ scale: 0.3 }, { scale: 1.15, offset: 0.5 }, { scale: 1 }], 300 * k, 0, 'ease-out');
        ctx.audio.sfx('clap');
        // first: the segment that holds the syllable (the last one, when the word must end with it) lifts
        if (ctx.el('seg:0') && e.syllables.length === 1) { let n = 0; while (ctx.el(`seg:${n + 1}`)) n++; light(ctx, n, false); }
        await Promise.all([say(ctx, syllableVoice(e.syllables[i]!), 700 * slow, signal), wait(560 * k * slow, signal)]);
      }
      await wait((card ? 500 : 900) * k, signal);
      for (const b of shown) b.style.opacity = '0';
      lifted?.cancel();
      return;
    }
    case 'sil/grow': {
      ctx.pose('cheer', 1200);
      let last: Animation | null = null;
      for (let i = 0; i < e.syllables.length; i++) {
        ctx.audio.sfx('grow', { rate: 0.9 + i * 0.12 });
        last = r ? run(ctx.el(`seg:${i}`), [{ opacity: 0 }, { opacity: 1 }], 140, i * 60, 'linear', 'backwards')
          : run(ctx.el(`seg:${i}`), [{ scale: 0.2, opacity: 0 }, { scale: 1.12, opacity: 1, offset: 0.6 }, { scale: 1, opacity: 1 }], 380 * k, i * 180 * k, 'ease-out', 'backwards');
      }
      // the chosen picture flies to Ilinca's mouth (first)
      await Promise.all([done(last, signal), ctx.flip.play(signal, { only: (id) => id.startsWith('card:'), transition: r ? { duration: t(140, k), ease: 'linear' } : SPRING.snap })]);
      return;
    }
    case 'sil/place': {
      // a streak of right leaves climbs in pitch (up to five steps); a wrong one starts over
      const streak = ctx.combo.n;
      ctx.combo.n = e.ok === true ? streak + 1 : e.ok === false ? 0 : streak;
      ctx.audio.sfx('sfx.pick', e.ok === true ? { rate: 1 + 0.06 * Math.min(streak, 5) } : undefined);
      await ctx.flip.play(signal, { only: (id) => id === `leaf:t${e.tile}`, transition: r ? { duration: t(140, k), ease: 'linear' } : SPRING.snap });
      const leaf = ctx.el(`at:${e.at}`);
      if (!r) run(ctx.el(`seg:${e.at}`), [{ scale: 1 }, { scale: 0.94, translate: '0 6px' }, { scale: 1 }], 260 * k);
      if (e.ok === true) { sparkle(ctx, ctx.centre(e.at), ctx.combo.n >= 3); ctx.pose('clap', 700); await wait(160 * k, signal); return; }
      if (e.ok === false) {
        // she wonders at once; her shrug comes with the „not yet” that follows (feedback/notice)
        ctx.pose('think', 1400);
        await wait(120 * k, signal);
        await done(r ? run(leaf, FADE, 140) : run(leaf, WOBBLE, 460 * k), signal);
        return;
      }
      await wait(120 * k, signal);
      return;
    }
    case 'sil/slide-back':
      ctx.audio.sfx('sfx.return');
      await ctx.flip.play(signal, { only: (id) => id === `leaf:t${e.tile}`, transition: r ? { duration: t(140, k), ease: 'linear' } : SPRING.home });
      return;
    case 'sil/return':
      ctx.audio.sfx('sfx.return');
      await ctx.flip.play(signal, {
        only: (id) => e.tiles.some((x) => id === `leaf:t${x}`), transition: r ? { duration: t(140, k), ease: 'linear' } : SPRING.home,
        stagger: r ? undefined : (_, n) => n * 70 * k,
      });
      return;
    case 'sil/empty': {
      let last: Animation | null = null;
      for (const i of e.slots) last = run(ctx.el(`ghost:${i}`), r ? FADE : [{ scale: 1 }, { scale: 1.16 }, { scale: 1 }, { scale: 1.1 }, { scale: 1 }], r ? 140 : 620 * k);
      await done(last, signal);
      return;
    }
    case 'sil/read': {
      ctx.pose('talk', 600 * (e.upto + 2));
      if (ctx.onRequest) await say(ctx, 'sil.read', 1000, signal);
      for (let i = 0; i <= e.upto && !signal.aborted; i++) {
        light(ctx, i, e.ok);
        ctx.audio.sfx('sfx.tap', { rate: 0.95 + i * 0.08 });
        await Promise.all([say(ctx, syllableVoice(e.syllables[i]!), 700, signal), wait((r ? 200 : 460) * k, signal)]);
      }
      return;
    }
    case 'sil/wiggle':
    case 'sil/gap-miss': {
      ctx.pose('think', 1500);
      const at = e.type === 'sil/wiggle' ? e.at : null;
      let last: Animation | null = null;
      for (let i = 0; ctx.el(`seg:${i}`); i++) {
        last = r ? run(ctx.el(`seg:${i}`), FADE, 140) : run(ctx.el(`seg:${i}`), WOBBLE, 460 * k, i * 40 * k);
        if (i === at && !r) run(ctx.el(`at:${i}`), WOBBLE, 460 * k, i * 40 * k);
      }
      await done(last, signal);
      return;
    }
    case 'sil/word': {
      const s = ctx.el('say');
      const b = ctx.body();
      if (s) {
        s.textContent = ctx.wordText(e.word);
        s.style.left = `${b.x}px`;
        s.style.top = `${b.y - 40}px`;
        s.style.opacity = '1';
      }
      ctx.pose('talk', 1400);
      if (!r) run(s, [{ scale: 0.4, translate: '-50% 0' }, { scale: 1.1, translate: '-50% 0', offset: 0.6 }, { scale: 1, translate: '-50% 0' }], 320 * k);
      await Promise.all([say(ctx, wordVoice(e.word), 1600, signal), wait(1100 * k, signal)]);
      if (s) s.style.opacity = '0';
      return;
    }
    case 'sil/found': {
      ctx.audio.sfx('sfx.sticker');
      ctx.pose('cheer', 1000);
      const badge = ctx.el(`badge:${e.word}`);
      await done(r ? run(badge, [{ opacity: 0 }, { opacity: 1 }], 140) : run(badge, [{ scale: 0, rotate: '-30deg' }, { scale: 1.25, rotate: '8deg', offset: 0.6 }, { scale: 1, rotate: '0deg' }], 460 * k), signal);
      return;
    }
    case 'sil/chain': {
      // the last leaf of the word just made slides to Ilinca's first segment: the next word starts with it
      ctx.audio.sfx('grow');
      ctx.pose('cheer', 900);
      await ctx.flip.play(signal, { only: (id) => id === `leaf:t${e.tile}`, transition: r ? { duration: t(140, k), ease: 'linear' } : SPRING.home });
      if (!r) run(ctx.el('seg:0'), [{ scale: 1 }, { scale: 1.1, offset: 0.4 }, { scale: 1 }], 320 * k);
      sparkle(ctx, ctx.centre(0));
      await wait(220 * k, signal);
      return;
    }
    case 'sil/cut': {
      ctx.audio.sfx(e.on ? 'snip' : 'sfx.return');
      await ctx.flip.play(signal, { only: (id) => id.startsWith('ltr:'), transition: r ? { duration: t(140, k), ease: 'linear' } : SPRING.snap });
      return;
    }
    case 'feedback/retry':
    case 'feedback/notice': {
      if (e.type === 'feedback/notice' && e.reason !== 'not-yet') return;
      // „Hopa!”: Ilinca wonders (brows up, head tilted, antennae drooping) and gives a little shrug
      ctx.combo.n = 0;
      ctx.pose('think', 1200);
      shrug(ctx);
      return;
    }
    case 'sil/nibble': {
      // She stretches to the picture and nibbles it: bites appear, crumbs sparkle; on the last level she becomes a butterfly.
      // The bite and the wings are drawn from the won state; they are held hidden until their moment.
      ctx.pose('nibble', 1500);
      const head = ctx.el('head');
      const pic = ctx.el(`picture:${e.picture}`);
      // (under reduced motion they simply appear: no hold, no unfolding)
      const hide = (x: HTMLElement | null) => (r ? null : x?.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 4000 * k }) ?? null);
      const bite = hide(ctx.el(`bite:${e.picture}`));
      const wings = ctx.el('wings');
      const hold = hide(wings);
      if (!r) run(head, [{ translate: '0 0' }, { translate: '34px -6px', offset: 0.3 }, { translate: '34px -6px', offset: 0.75 }, { translate: '0 0' }], 1200 * k, 0, 'ease-in-out');
      await wait((r ? 100 : 360) * k, signal);
      for (let i = 0; i < 3 && !signal.aborted; i++) {
        ctx.audio.sfx('nibble', { rate: 1 + i * 0.1 });
        if (!r) run(pic, [{ scale: 1 }, { scale: 0.96, rotate: '-2deg' }, { scale: 1 }], 160 * k);
        await wait((r ? 80 : 200) * k, signal);
      }
      bite?.cancel();
      if (pic) sparkle(ctx, { x: pic.offsetLeft + pic.offsetWidth, y: pic.offsetTop + pic.offsetHeight * 0.4 });
      if (wings && !r) {
        hold?.cancel();
        ctx.audio.sfx('sfx.sticker');
        await done(run(wings, [{ opacity: 0, scale: 0.1 }, { opacity: 1, scale: 1.1, offset: 0.7 }, { opacity: 1, scale: 1 }], 700 * k), signal);
      }
      if (signal.aborted) { bite?.cancel(); hold?.cancel(); }
      await wait(260 * k, signal);
      return;
    }
  }
}
