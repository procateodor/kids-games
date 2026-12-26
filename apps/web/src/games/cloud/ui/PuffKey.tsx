import type { MouseEvent, PointerEvent } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { KEYS_AT, OVER_KEY, PAD_KEY } from '../../kit/TouchPad';

/**
 * The on-screen key for touch screens: one big key (64 px, 72 on a tablet) in the lower right corner of the sky, under
 * the thumb. The whole sky puffs on a tap as well; the key is there for a child who looks for a button, and for a
 * keyboard's Tab. A press acts at once (on pointer down); Enter or Space on the focused key work through the click.
 * The keys lie over the board: their faces let it show through (`OVER_KEY`), clear of the home bar (D-169).
 * Where two play beside each other (screens/Duo/both) the left child's stands in the outer corner, away from the other's hand.
 */
export function PuffKey({ label, onPuff, className }: { label: string; onPuff(): void; className?: string }) {
  const down = (e: PointerEvent<HTMLButtonElement>) => { e.preventDefault(); onPuff(); };
  const click = (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) onPuff(); };
  return (
    <div className={cn(KEYS_AT, '[[data-duo-both=side]_[data-half=left]_&]:right-auto [[data-duo-both=side]_[data-half=left]_&]:left-[max(12px,env(safe-area-inset-left))]', className)}>
      <Button type="button" variant="neutral" size="icon-lg" aria-label={label} data-puff-key
        className={cn(PAD_KEY, OVER_KEY, 'pointer-events-auto touch-none')}
        onPointerDown={down} onClick={click} onContextMenu={(e) => e.preventDefault()}>
        <ArrowUp aria-hidden />
      </Button>
    </div>
  );
}
