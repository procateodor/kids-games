import type { MouseEvent, PointerEvent } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { PAD_KEY } from '../../kit/TouchPad';

/**
 * The on-screen key for touch screens: one big key (64 px, 72 on a tablet) in the lower right corner of the sky, under
 * the thumb. The whole sky puffs on a tap as well; the key is there for a child who looks for a button, and for a
 * keyboard's Tab. A press acts at once (on pointer down); Enter or Space on the focused key work through the click.
 */
export function PuffKey({ label, onPuff, className }: { label: string; onPuff(): void; className?: string }) {
  const down = (e: PointerEvent<HTMLButtonElement>) => { e.preventDefault(); onPuff(); };
  const click = (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) onPuff(); };
  return (
    <div className={cn('pointer-events-none absolute right-3 bottom-4', className)}>
      <Button type="button" variant="neutral" size="icon-lg" aria-label={label} data-puff-key
        className={cn(PAD_KEY, 'pointer-events-auto touch-none opacity-90')}
        onPointerDown={down} onClick={click} onContextMenu={(e) => e.preventDefault()}>
        <ArrowUp aria-hidden />
      </Button>
    </div>
  );
}
