import { useLayoutEffect, useRef } from 'react';
import { Flag, Waves } from 'lucide-react';
import { cn } from '@poiana/ui';
import { OVER_KEY } from '../../kit/TouchPad';
import type { TrayKey } from '../ui/MoveTray';
import { PointHand } from '../ui/PointHand';

/**
 * The key of the child's own move (D-285): beside its medal on the lily pad (own/pad.ts draws that, in the picture under
 * it), over the tray and larger than a key of it. It slides out from the medal as that has come. The whole place takes the press.
 */
export function OwnKey({ k, waiting, byKeys, fine, still, hand, sure, low, onPick }: { k: TrayKey; waiting: boolean; byKeys: boolean; fine: boolean; still: boolean; hand: boolean; sure: string; low: 0 | 1 | 2; onPick(): void }) {
  const face = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!still) face.current?.animate?.([{ transform: 'scaleX(.1)', opacity: 0 }, { transform: 'scaleX(1.03)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: 130, easing: 'ease-out', fill: 'backwards' });
  }, [still]);
  const off = waiting || k.why !== null;
  return (
    <button type="button" data-nav="" data-move="own" aria-disabled={off || undefined} aria-label={k.label} aria-keyshortcuts="0"
      className={cn('pointer-events-auto absolute inset-0 flex w-full items-center rounded-full transition-[scale] duration-150 ease-(--ease-spring) active:scale-95 active:duration-75', byKeys && 'focus:shadow-[0_0_0_3px_var(--color-background),0_0_0_7px_var(--color-ring)]')} onClick={onPick}>
      <span ref={face} className={cn(OVER_KEY, 'flex min-w-0 flex-1 origin-left flex-col items-start justify-center rounded-2xl border-2 text-left leading-tight', low > 1 ? 'px-2' : 'px-3', off ? 'border-border' : 'border-gold-500')}
        // (it may be pressed: raised, on its lip; not now: flat, a dashed line about it)
        style={{ ...(off ? { borderStyle: 'dashed', scale: '.94' } : { boxShadow: '0 4px 0 var(--color-gold-600)', translate: '0 -2px' }), height: low ? '100%' : '78%', marginLeft: low === 1 ? '21%' : low ? '28%' : 'min(72px, 28%)' }}>
        <span className={cn('max-w-full truncate font-extrabold text-heading', low ? 'text-caption leading-tight' : 'text-small')}>{k.name}</span>
        <span className="flex items-center gap-1.5 leading-none">
          <span className={cn('font-black text-success-text', low ? 'text-small leading-none' : 'text-body')}>{k.why ?? sure}</span>
          {k.cost > 0 && <span className="inline-flex items-center gap-0.5 text-caption font-extrabold text-info-text tabular-nums"><span className="inline-block size-2 rounded-xs bg-blue-500" />{k.cost}</span>}
        </span>
      </span>
      {k.ends && !off && <span data-ends={k.ends} className="absolute -top-1 right-1 grid size-7 place-items-center rounded-full bg-success-soft text-success-text [&_svg]:size-4 [&_svg]:stroke-[2.6]">{k.ends === 'flag' ? <Flag aria-hidden /> : <Waves aria-hidden />}</span>}
      {fine && <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-extrabold text-muted-foreground">0</span>}
      {hand && !off && <PointHand move="own" known={false} still={still} className="top-1/2 left-[80%]" />}
    </button>
  );
}
