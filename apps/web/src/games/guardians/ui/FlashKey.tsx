import type { MouseEvent, PointerEvent } from 'react';
import { Lightbulb } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { OVER_KEY, PAD_KEY } from '../../kit/TouchPad';

/**
 * The sun flash under the right thumb (D-200): a key over the picture, in its lower right corner, its face
 * see-through, with the flashes left on a small badge. The field ends above it (renderer.ts), so the rocket never
 * flies under it. A file apart, fetched only on a touch screen: with a mouse or keys there is no such key.
 */
export function FlashKey({ label, count, onFlash }: { label: string; count: number; onFlash(): void }) {
  // it acts at the press, not at the lift; a click with no pointer (a switch, a screen reader) acts too
  const down = (e: PointerEvent<HTMLButtonElement>) => { e.preventDefault(); e.stopPropagation(); onFlash(); };
  const click = (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) onFlash(); };
  return (
    <div className="pointer-events-none absolute right-[max(--spacing(3),env(safe-area-inset-right))] bottom-[max(--spacing(4),env(safe-area-inset-bottom))]">
      <Button type="button" variant="neutral" size="icon-lg" aria-label={`${label}: ${count}`} data-flash-key disabled={count <= 0}
        className={cn(PAD_KEY, OVER_KEY, 'pointer-events-auto relative touch-none text-orange-600 disabled:opacity-45')}
        onPointerDown={down} onClick={click} onContextMenu={(e) => e.preventDefault()}>
        <Lightbulb aria-hidden />
        <span aria-hidden className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-card text-caption font-black tabular-nums text-heading shadow-[0_0_0_2px_var(--color-border-strong)]">{count}</span>
      </Button>
    </div>
  );
}
