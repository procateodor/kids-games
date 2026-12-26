import type { ReactNode } from 'react';
import { Rabbit, RotateCcw, Snail, Zap } from 'lucide-react';
import type { Locale } from '@poiana/shared';
import { ComboIcon, StarIcon, TrophyIcon, cn } from '@poiana/ui';
import { ART, GIFT, THINGS } from './art';
import { PACES, type StickerDef } from './stickers';
import './album.css';

/** A sticker, cut out with its white edge; or its place in the album while it is not there yet: its shape, in one tone. */
export function Sticker({ id, empty = false, className }: { id: string; empty?: boolean; className?: string }) {
  const art = ART[id];
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('overflow-visible', !empty && 'drop-shadow-[0_1.5px_1px_rgb(0_0_0/0.28)]', className)}>
      <g className={empty ? 'sticker-gone' : 'sticker-cut'}>{art}</g>
      {!empty && art}
    </svg>
  );
}

const small = (node: ReactNode) => <svg viewBox="-14 -14 28 28" aria-hidden>{node}</svg>;
const PACE_SIGN = { calm: Snail, classic: Rabbit, turbo: Zap } as const;

/**
 * What a sticker asks, for a child who cannot read: the cup of a unit's last level with the unit's number, the three
 * stars, the snail, the rabbit and the bolt of the paces (lit once played), or what is gathered and how many.
 */
export function Sign({ sticker, played, locale }: { sticker: StickerDef; /** The paces already played. */ played: (pace: (typeof PACES)[number]) => boolean; locale: Locale }) {
  const { rule, game } = sticker;
  const n = (count: number) => <b className="text-caption leading-none font-black tabular-nums">{count.toLocaleString(locale === 'ro' ? 'ro-RO' : 'en-GB')}</b>;
  const times = (count: number) => <><span className="text-caption leading-none font-black">×</span>{n(count)}</>;
  const Pace = rule.kind === 'points' ? PACE_SIGN[rule.pace] : Snail;
  return (
    <span aria-hidden data-sign={rule.kind} className={cn('min-h-6 items-center justify-center gap-0.5 text-heading',
      // (three signs share one row however narrow the place is: the third went under the two and made that place taller than its neighbours)
      rule.kind === 'full' || rule.kind === 'paces' ? 'grid w-full max-w-16 grid-cols-3 [&_svg]:h-auto [&_svg]:w-full' : 'inline-flex max-w-full flex-wrap [&_svg]:size-5 [&_svg]:shrink-0')}>
      {rule.kind === 'boss' ? <><TrophyIcon />{n(rule.unit)}</>
        : rule.kind === 'full' ? <><StarIcon /><StarIcon /><StarIcon /></>
          : rule.kind === 'again' ? <><RotateCcw strokeWidth={3} /><StarIcon /></>
            : rule.kind === 'paces' ? PACES.map((p) => { const Is = PACE_SIGN[p]; return <Is key={p} strokeWidth={2.5} data-played={played(p) || undefined} className={played(p) ? 'text-success-text' : 'text-muted-foreground'} />; })
              : rule.kind === 'points' ? <><Pace strokeWidth={2.5} />{n(rule.n)}</>
                : rule.kind === 'row' ? <><ComboIcon />{times(rule.n)}</>
                  : rule.kind === 'gifts' ? <>{small(GIFT)}{times(rule.n)}</>
                    // (the baskets are counted by what lies in them, four in each)
                    : <>{small(THINGS[game])}{times(game === 'cosurile' ? rule.n / 4 : rule.n)}</>}
    </span>
  );
}
