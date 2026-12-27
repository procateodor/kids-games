import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Flag, Waves } from 'lucide-react';
import { cn } from '@poiana/ui';
import { OVER_KEY } from '../../kit/TouchPad';
import { chanceOf, endsBy, whyNot } from '../engine/game';
import { specOf } from '../engine/data';
import type { GameState, MoveId } from '../engine/types';
import type { ArenaStrings } from '../strings';
import { Art } from '../ui/Art';
import { PointHand } from '../ui/PointHand';
import type { Locale } from '../../kit/types';
import { flower } from './pad';
import { OWN_WORDS } from './words';

/**
 * Which key the hand shows while the medal lies there: the medal's on the match that teaches it (`stage` 8) and, on the
 * next one, once the crowd's first (a cheer is sure now and leaves a flower open), unless the own move ends the match as it is.
 */
export function lesson(s: GameState, stage: number, known: ReadonlySet<MoveId>): 'own' | 'cheer' | null {
  if (stage > 9 || known.has('own')) return null;
  return stage < 9 ? 'own' : !known.has('cheer') && !s.side[0].pumped && !whyNot(s, 0, 'cheer') && !endsBy(s, 0, 'own') ? 'cheer' : 'own';
}

/** The open flower that a cheer keeps: on the cheer's key while the medal lies there, and once the crowd has cheered on the medal's own. */
export const CheerFlower = (): ReactNode => (
  <span data-cheer-flower className="absolute -top-3.5 -right-1"><Art size={26} draw={(ctx, size, pal) => flower(ctx, 0, size * 0.36, size * 0.86, 1, pal)} /></span>
);

/**
 * The key of the child's own move (D-285): beside its medal on the lily pad (own/pad.ts draws that, in the picture under
 * it), over the tray and larger than a key of it. It slides out from the medal as that has come. The whole place takes the press.
 */
export function OwnKey({ s, t, locale, waiting, byKeys, fine, still, hand, low, onPick }: { s: GameState; t: ArenaStrings; locale: Locale; waiting: boolean; byKeys: boolean; fine: boolean; still: boolean; hand: boolean; low: 0 | 1 | 2; onPick(): void }) {
  const { animal } = s.cfg.player.look;
  const words = OWN_WORDS[animal]!;
  const why = whyNot(s, 0, 'own');
  const reason = why && why !== 'none' ? t.why[why] : null;
  const ends = why || waiting ? null : endsBy(s, 0, 'own');
  const { cost } = specOf('own', -1, animal);
  const label = `${t.keyLabel(words.name[locale], chanceOf(s, 0, 'own'), cost, reason)}. ${ends ? t.ends[ends] : words.about[locale]}`;
  const face = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!still) face.current?.animate?.([{ transform: 'scaleX(.1)', opacity: 0 }, { transform: 'scaleX(1.03)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: 130, easing: 'ease-out', fill: 'backwards' });
  }, [still]);
  const off = waiting || reason !== null;
  return (
    <button type="button" data-nav="" data-move="own" aria-disabled={off || undefined} aria-label={label} aria-keyshortcuts="0"
      className={cn('pointer-events-auto absolute inset-0 flex w-full items-center rounded-full transition-[scale] duration-150 ease-(--ease-spring) active:scale-95 active:duration-75', byKeys && 'focus:shadow-[0_0_0_3px_var(--color-background),0_0_0_7px_var(--color-ring)]')} onClick={onPick}>
      <span ref={face} className={cn(OVER_KEY, 'flex min-w-0 flex-1 origin-left flex-col items-start justify-center rounded-2xl border-2 text-left leading-tight', low > 1 ? 'px-2' : 'px-3', off ? 'border-border' : 'border-gold-500')}
        // (it may be pressed: raised, on its lip; not now: flat, a dashed line about it)
        style={{ ...(off ? { borderStyle: 'dashed', scale: '.94' } : { boxShadow: '0 4px 0 var(--color-gold-600)', translate: '0 -2px' }), height: low ? '100%' : '78%', marginLeft: low === 1 ? '21%' : low ? '28%' : 'min(72px, 28%)' }}>
        <span className={cn('max-w-full truncate font-extrabold text-heading', low ? 'text-caption leading-tight' : 'text-small')}>{words.name[locale]}</span>
        <span className="flex items-center gap-1.5 leading-none">
          <span className={cn('font-black text-success-text', low ? 'text-small leading-none' : 'text-body')}>{reason ?? t.sure}</span>
          {cost > 0 && <span className="inline-flex items-center gap-0.5 text-caption font-extrabold text-info-text tabular-nums"><span className="inline-block size-2 rounded-xs bg-blue-500" />{cost}</span>}
        </span>
      </span>
      {s.side[0].pumped && !ends && <CheerFlower />}
      {ends && !off && <span data-ends={ends} className={cn('absolute grid place-items-center rounded-full bg-success-soft text-success-text [&_svg]:size-4 [&_svg]:stroke-[2.6]', low > 1 ? '-top-3 -right-1 size-6' : '-top-1 right-1 size-7')}>{ends === 'flag' ? <Flag aria-hidden /> : <Waves aria-hidden />}</span>}
      {fine && <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-extrabold text-muted-foreground">0</span>}
      {hand && !off && <PointHand move="own" known={false} still={still} className="top-1/2 left-[80%]" />}
    </button>
  );
}
