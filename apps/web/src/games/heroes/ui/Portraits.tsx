import { useEffect, useState, type RefObject } from 'react';
import { Button, cn } from '@poiana/ui';
import { HAND } from '../../kit/firstKeys';
import { useMeltAway } from '../../kit/Overlays';
import { OVER_KEY } from '../../kit/TouchPad';
import type { Locale } from '../../kit/types';
import { HEROES } from '../engine/data';
import { HERO_NAMES, SPECIAL_NAMES } from '../engine/names';
import type { HeroId } from '../engine/types';
import type { HeroesStrings } from '../strings';
import { HeroArt } from './Art';
import { FamSign } from './Family';

/** One portrait as the play screen works it out from the match: who, its spark and pep (in percent), and what it is up to. */
export interface Slot {
  hero: HeroId; spark: number; pep: number; state: 'ready' | 'filling' | 'resting' | 'dazed';
  /** With a full spark: `good` when its special would be well caught right now, `weak` when it would go into nothing. */
  moment: 'good' | 'weak' | '';
}

/** How long a child who knows the press is left alone with a glowing face before the hand comes back. */
const AGAIN_MS = 6000;
const RING = 'focus:shadow-[0_0_0_3px_var(--color-background),0_0_0_7px_var(--color-ring)]';

/**
 * The team's five portraits (D-197), over the picture's lower part: each a real key with the hero's face, its pep
 * (the green line), its spark filling (the gold one) and, with a keyboard, its number. A portrait whose spark is full
 * glows, and a press releases the special: the one thing the child times in a match. When the moment is a good one
 * (a Grump is telling its move, or one has just landed) the little „Gata!” sign turns into a green „Acum!”; when the
 * special would go into nothing it is grey and still. Beside them the two switches:
 * „auto” (the specials release themselves) and the pace. The keys' faces let the picture show through; the field
 * keeps clear of them (the renderer's `setRooms`).
 */
export function Portraits({ t, locale, slots, auto, speed, row, big, fine, byKeys, still, point, boxRef, onRelease, onAuto, onSpeed }: {
  t: HeroesStrings; locale: Locale; slots: readonly Slot[]; auto: boolean; speed: 1 | 2;
  /** One row with a switch at each end (a screen wider than tall); otherwise the switches stand in a row under the portraits. */
  row: boolean;
  /** Room for 64 px keys (a screen 360 px wide or more): 56 px otherwise. */
  big: boolean;
  /** A mouse and a keyboard: each portrait shows its number. */
  fine: boolean;
  /** The focus is being moved with the arrows or a gamepad: the key in focus wears a ring. */
  byKeys: boolean;
  still: boolean;
  /** The first stage: a hand on the first face that glows, until one has been pressed; after that only when one glows and waits. */
  point: boolean;
  boxRef: RefObject<HTMLDivElement | null>;
  onRelease(slot: number): void; onAuto(): void; onSpeed(): void;
}) {
  // (over with the match, they melt away as they stand: they went between two frames)
  useMeltAway(boxRef);
  const key = big ? 64 : 56;
  const glows = slots.findIndex((p) => p.state === 'ready');
  const idle = point && glows >= 0;
  const [knows, setKnows] = useState(false);
  const [waits, setWaits] = useState(false);
  useEffect(() => {
    setWaits(false);
    if (!idle || !knows) return;
    const id = window.setTimeout(() => setWaits(true), AGAIN_MS);
    return () => window.clearTimeout(id);
  }, [idle, knows]);
  const autoKey = (
    <Button type="button" variant={auto ? 'primary' : 'neutral'} data-nav data-auto aria-pressed={auto} aria-label={auto ? t.match.autoOn : t.match.autoOff} aria-keyshortcuts="A"
      className={cn(!auto && OVER_KEY, 'pointer-events-auto h-11 min-w-16 rounded-2xl px-3 text-small tracking-normal normal-case', byKeys && RING)} onClick={onAuto}>
      {t.match.auto}
    </Button>
  );
  const speedKey = (
    <Button type="button" variant={speed === 2 ? 'primary' : 'neutral'} data-nav data-speed aria-pressed={speed === 2} aria-label={t.match.speedOf(speed)} aria-keyshortcuts="S"
      className={cn(speed !== 2 && OVER_KEY, 'pointer-events-auto h-11 min-w-16 rounded-2xl px-3 text-body font-black tabular-nums', byKeys && RING)} onClick={onSpeed}>
      ×{speed}
    </Button>
  );
  return (
    <div ref={boxRef} data-portraits={row ? 'row' : 'stack'}
      className="pointer-events-none absolute right-0 bottom-0 left-0 flex justify-center pt-1.5 pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))]">
      <div className={cn('flex w-full max-w-lg gap-2 short:max-w-2xl', row ? 'items-end' : 'flex-col items-center')}>
      {row && autoKey}
      <div role="group" aria-label={t.match.portraits} className={cn('flex justify-center', big ? 'gap-2' : 'gap-1.5', row && 'mx-auto')}>
        {slots.map((p, i) => {
          const ready = p.state === 'ready';
          const resting = p.state === 'resting';
          const good = ready && p.moment === 'good';
          const weak = ready && p.moment === 'weak';
          return (
            <Button key={p.hero} type="button" variant="neutral" data-nav={i === 0 ? 'first' : ''} data-portrait={i} data-ready={ready || undefined} data-moment={(ready && p.moment) || undefined} aria-disabled={!ready || undefined} aria-keyshortcuts={String(i + 1)}
              aria-label={t.match.portrait(HERO_NAMES[p.hero][locale], SPECIAL_NAMES[p.hero][locale], p.spark, p.state, p.moment)}
              style={{ width: key, height: key }}
              className={cn(OVER_KEY, 'pointer-events-auto relative shrink-0 overflow-visible rounded-2xl p-0', resting && 'opacity-60', ready && (good ? 'outline-4 outline-green-500' : weak ? 'outline-2 outline-gold-500/60' : 'outline-4 outline-gold-500'), byKeys && RING)}
              onClick={() => { if (ready) setKnows(true); onRelease(i); }}>
              <HeroArt id={p.hero} size={key - 18} resting={resting} className="absolute top-0.5 left-1/2 -translate-x-1/2" />
              <FamSign fam={HEROES[p.hero].fam} className="absolute top-0.5 right-0.5 size-3.5" />
              {fine && <span aria-hidden className="absolute top-0.5 left-1 text-caption leading-none font-black text-muted-foreground tabular-nums">{i + 1}</span>}
              {/* its pep, then its spark */}
              <span aria-hidden className="absolute right-1.5 bottom-[0.6rem] left-1.5 h-1 overflow-hidden rounded-full bg-foreground/20">
                <span className={cn('block h-full rounded-full', p.pep < 35 ? 'bg-orange-500' : 'bg-green-500')} style={{ width: `${p.pep}%` }} />
              </span>
              <span aria-hidden className="absolute right-1.5 bottom-1 left-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/20">
                <span className="block h-full rounded-full bg-gold-500" style={{ width: `${p.spark}%` }} />
              </span>
              {ready && (
                <span aria-hidden data-bright-surface
                  className={cn('absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full px-1.5 text-caption leading-tight font-black whitespace-nowrap',
                    good ? 'bg-green-500 text-night-900' : weak ? 'bg-muted text-muted-foreground' : 'bg-gold-500 text-night-900', !still && !weak && 'motion-safe:animate-bounce')}>
                  {good ? t.match.now : t.match.ready}
                </span>
              )}
              {point && i === glows && (!knows || waits) && (
                <svg data-point={i} viewBox="0 0 48 48" aria-hidden className={cn('pointer-events-none absolute top-1/2 left-1/3 z-10 size-12! overflow-visible drop-shadow-md', !still && 'motion-safe:animate-bounce')}>
                  <path d={HAND} fill="#ffb900" stroke="#fff" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke" />
                </svg>
              )}
              {resting && <span aria-hidden className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-muted px-1.5 text-caption leading-tight font-extrabold whitespace-nowrap text-muted-foreground">{t.match.resting}</span>}
            </Button>
          );
        })}
      </div>
      {row ? speedKey : <div className="flex justify-center gap-2">{autoKey}{speedKey}</div>}
      </div>
    </div>
  );
}
