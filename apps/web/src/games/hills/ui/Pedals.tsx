import type { KeyboardEvent, PointerEvent } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { OVER_KEY, PAD_KEY } from '../../kit/TouchPad';
import type { HillsStrings } from '../strings';

export type Pedal = 'gas' | 'brake';

/**
 * The on-screen pedals for touch screens: a big key (64 px, 72 on a tablet) in each lower corner of the board, one under each
 * thumb: the brake on the left, the gas on the right. A pedal works for as long as it is held. With a keyboard, Space
 * or Enter on a focused key holds it the same way.
 * The keys lie over the board: their faces let it show through (`OVER_KEY`), clear of the home bar (D-169).
 */
export function Pedals({ t, held, ease = null, onHold, className }: {
  t: HillsStrings; held: -1 | 0 | 1; onHold(pedal: Pedal, on: boolean): void; className?: string;
  /** The pedal to let go of, while the car stands on its tail (or its nose) because of it: it shakes under the thumb. */
  ease?: Pedal | null;
}) {
  const key = (pedal: Pedal) => {
    const on = pedal === 'gas' ? held > 0 : held < 0;
    const down = (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
      onHold(pedal, true);
    };
    const up = () => onHold(pedal, false);
    const keyDown = (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onHold(pedal, true); } };
    const keyUp = (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onHold(pedal, false); } };
    const Icon = pedal === 'gas' ? ChevronsRight : ChevronsLeft;
    return (
      <Button type="button" variant="neutral" size="icon-lg" aria-label={t.pedals[pedal]} aria-pressed={on} data-pedal={pedal}
        className={cn(PAD_KEY, OVER_KEY, 'pointer-events-auto touch-none', on && (pedal === ease ? 'animate-shake text-red-500 [animation-iteration-count:infinite]' : pedal === 'gas' ? 'text-green-600' : 'text-red-500'))}
        onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onKeyDown={keyDown} onKeyUp={keyUp} onBlur={up}
        onContextMenu={(e) => e.preventDefault()}>
        <Icon aria-hidden />
      </Button>
    );
  };
  return (
    <div role="group" aria-label={t.pedals.label} className={cn('pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] flex items-end justify-between', className)}>
      {key('brake')}
      {key('gas')}
    </div>
  );
}
