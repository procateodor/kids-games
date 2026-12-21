import type { KeyboardEvent, PointerEvent } from 'react';
import { Flame } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { OVER_KEY, PAD_KEY } from '../../kit/TouchPad';
import type { JetStrings } from '../strings';

export type Side = 'left' | 'right';

/**
 * The on-screen thrusters for touch screens (the Rocket's, D-145): a big key (64 px, 72 on a tablet) in each lower
 * corner of the board, one under each thumb. A key fires for as long as it is held, and each has its own finger, so
 * both can be held at once. With a keyboard, Space or Enter on a focused key holds it the same way.
 * The keys lie over the board: their faces let it show through (`OVER_KEY`), clear of the home bar (D-169).
 */
export function Thrusters({ t, firing, onHold, className }: { t: JetStrings; firing: { left: boolean; right: boolean }; onHold(side: Side, on: boolean): void; className?: string }) {
  const key = (side: Side) => {
    const down = (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
      onHold(side, true);
    };
    const up = () => onHold(side, false);
    const keyDown = (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onHold(side, true); } };
    const keyUp = (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onHold(side, false); } };
    return (
      <Button type="button" variant="neutral" size="icon-lg" aria-label={t.thrusters[side]} aria-pressed={firing[side]} data-thruster={side}
        className={cn(PAD_KEY, OVER_KEY, 'pointer-events-auto touch-none', firing[side] && 'text-orange-500')}
        onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onKeyDown={keyDown} onKeyUp={keyUp} onBlur={up}
        onContextMenu={(e) => e.preventDefault()}>
        <Flame aria-hidden />
      </Button>
    );
  };
  return (
    <div role="group" aria-label={t.thrusters.label} className={cn('pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] flex items-end justify-between', className)}>
      {key('left')}
      {key('right')}
    </div>
  );
}
