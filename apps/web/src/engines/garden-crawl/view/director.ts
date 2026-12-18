import type { Emitted } from '@/engine-kit/types';
import { wait, type DirectorAudio } from '@/engine-kit/stage/play';
import type { CrawlEvent, CrawlState, Power } from '../logic/types';

export interface CrawlCtx {
  audio: DirectorAudio;
  speed: number; reduced: boolean;
  /** One-shot moods and effects drawn by the Scene. */
  mood(m: 'oops' | 'cheer' | null, ms?: number): void;
  burst(kind: 'munch' | 'power' | 'gift' | 'burrow', col: number, row: number): void;
  toast(power: Power, fromGift: boolean): void;
  /** A bud opened (D-120). */
  bloom(): void;
  cheer(label: string): void;
  shake(): void;
}

/**
 * „Grădina Ilincăi” on screen (doc 05 §6.4). The garden's clock ticks every few hundred ms, so a plain step resolves at
 * once (CSS glides the segments) and a munch or a power-up only starts its sparkle: nothing holds the next step. A bump
 * and the curl back to the start do hold it a moment, so the child sees what happened.
 */
export async function crawlDirector(ctx: CrawlCtx, e: Emitted<CrawlState, CrawlEvent>, signal: AbortSignal): Promise<void> {
  const k = ctx.speed;
  switch (e.type) {
    case 'crawl/eat':
      ctx.audio.sfx('munch', { rate: 0.9 + 0.04 * Math.min(6, e.index) });
      ctx.burst('munch', e.at.col, e.at.row);
      return;
    case 'crawl/gift':
      ctx.audio.sfx('gift');
      ctx.burst('gift', e.at.col, e.at.row);
      return;
    case 'crawl/power':
      ctx.audio.sfx('power');
      if (!e.fromGift) ctx.burst('power', e.at.col, e.at.row);
      ctx.toast(e.kind, e.fromGift);
      if (e.kind === 'heart' || e.fromGift) void ctx.audio.voice('grd.power', { cooldownMs: 8000, priority: 'low' });
      return;
    case 'crawl/milestone':
      // every ten leaves of the endless garden: a burst on her head, a line, and on she goes
      ctx.audio.sfx('gift');
      ctx.burst('gift', e.at.col, e.at.row);
      ctx.mood('cheer', 1200);
      ctx.cheer(e.label);
      void ctx.audio.voice('grd.milestone', { cooldownMs: 20000, priority: 'low' });
      return;
    case 'crawl/burrow':
      // down one hole and up the other: a puff of earth at both, nothing holds the next step
      ctx.audio.sfx('curl', { rate: 1.3 });
      ctx.burst('burrow', e.from.col, e.from.row);
      ctx.burst('burrow', e.to.col, e.to.row);
      void ctx.audio.voice('grd.burrow', { cooldownMs: 20000, priority: 'low' });
      return;
    case 'crawl/bloom':
      ctx.audio.sfx('power', { rate: 1.15 });
      ctx.burst('power', e.at.col, e.at.row);
      ctx.bloom();
      void ctx.audio.voice('grd.bloom', { cooldownMs: 8000, priority: 'low' });
      return;
    case 'crawl/bump':
      ctx.audio.sfx('bump');
      ctx.mood('oops', 900);
      if (!ctx.reduced) ctx.shake();
      await wait(e.shielded ? 380 * k : 260 * k, signal);
      return;
    case 'crawl/curl':
      ctx.audio.sfx('curl');
      await wait(ctx.reduced ? 120 : 420 * k, signal);
      return;
    case 'crawl/finish':
      ctx.mood('cheer', 2400);
      await wait(600 * k, signal);
      return;
    default:
      return;
  }
}
